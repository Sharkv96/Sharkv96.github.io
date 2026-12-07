package io.github.sharkv96.kitchentimer.ui

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.sharkv96.kitchentimer.data.TimerState
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToLong
import kotlin.math.sin

private const val MS_PER_DEGREE = 10_000.0 // 60 минут на полный оборот
private const val SNAP_MS = 30_000L

/**
 * Циферблат на 60 минут. Оранжевый сектор показывает оставшееся время.
 * Время задаётся вращением пальцем по кругу (можно крутить больше одного оборота).
 * В центре кнопка старт/пауза/стоп.
 */
@Composable
fun Dial(
    remainingMs: Long,
    state: TimerState,
    onDragValue: (Long?) -> Unit,
    onDragCommit: (Long) -> Unit,
    onCenterClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val p = LocalPalette.current
    val haptic = LocalHapticFeedback.current
    val measurer = rememberTextMeasurer()
    val current by rememberUpdatedState(remainingMs)
    var dragValue by remember { mutableStateOf<Long?>(null) }
    val shown = dragValue ?: remainingMs

    // мигание только во время сигнала, иначе анимация зря будит экран
    val blink = if (state == TimerState.RINGING) {
        val pulse = rememberInfiniteTransition(label = "pulse")
        pulse.animateFloat(1f, 0.35f, infiniteRepeatable(tween(450), RepeatMode.Reverse), label = "blink").value
    } else 1f

    BoxWithConstraints(modifier.aspectRatio(1f), contentAlignment = Alignment.Center) {
        val centerBtn = maxWidth * 0.36f
        var raw by remember { mutableFloatStateOf(0f) }
        var lastAngle by remember { mutableFloatStateOf(0f) }

        Canvas(
            Modifier
                .fillMaxSize()
                .pointerInput(Unit) {
                    detectDragGestures(
                        onDragStart = { o ->
                            val c = Offset(size.width / 2f, size.height / 2f)
                            val d = hypot(o.x - c.x, o.y - c.y)
                            if (d < size.width * 0.18f) return@detectDragGestures
                            raw = current.toFloat()
                            lastAngle = angleOf(o, c)
                            dragValue = current
                            onDragValue(current)
                        },
                        onDrag = { change, _ ->
                            if (dragValue == null) return@detectDragGestures
                            change.consume()
                            val c = Offset(size.width / 2f, size.height / 2f)
                            val a = angleOf(change.position, c)
                            var delta = a - lastAngle
                            if (delta > 180) delta -= 360
                            if (delta < -180) delta += 360
                            lastAngle = a
                            raw = (raw + delta * MS_PER_DEGREE.toFloat()).coerceIn(0f, 86_399_000f)
                            val snapped = ((raw / SNAP_MS).roundToLong() * SNAP_MS)
                            if (snapped / 60_000 != (dragValue ?: 0) / 60_000) {
                                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            }
                            dragValue = snapped
                            onDragValue(snapped)
                        },
                        onDragEnd = {
                            dragValue?.let(onDragCommit)
                            dragValue = null
                            onDragValue(null)
                        },
                        onDragCancel = {
                            dragValue = null
                            onDragValue(null)
                        },
                    )
                }
        ) {
            val c = center
            val R = size.minDimension / 2f * 0.94f
            val face = R * 0.66f

            // корпус
            drawCircle(p.shadowDark, R * 1.01f, c + Offset(R * .035f, R * .05f))
            drawCircle(p.shadowLight, R * 1.0f, c - Offset(R * .025f, R * .03f))
            drawCircle(
                Brush.linearGradient(
                    listOf(p.surface, p.face),
                    start = c - Offset(R, R), end = c + Offset(R, R)
                ), R, c
            )
            // утопленная лицевая часть
            drawCircle(p.shadowDark.copy(alpha = p.shadowDark.alpha * .7f), face * 1.03f, c - Offset(face * .02f, face * .02f))
            drawCircle(p.face, face, c)

            // сектор остатка
            val minutes = shown / 60_000.0
            val laps = (minutes / 60).toInt()
            val within = (minutes % 60).toFloat()
            val ringing = state == TimerState.RINGING
            val col = if (ringing) p.ringing.copy(alpha = blink) else p.accent
            if (laps > 0) drawCircle(p.accentSoft, face * .97f, c)
            if (within > 0 || laps == 0) {
                drawArc(
                    col.copy(alpha = col.alpha * if (state == TimerState.PAUSED) .55f else .9f),
                    startAngle = -90f, sweepAngle = within * 6f, useCenter = true,
                    topLeft = c - Offset(face * .97f, face * .97f), size = Size(face * 1.94f, face * 1.94f)
                )
            }
            if (ringing) drawCircle(col.copy(alpha = .25f * blink), face * .97f, c)

            // деления и цифры
            val tickOuter = R * 0.92f
            for (i in 0 until 60) {
                val major = i % 5 == 0
                val len = if (major) R * 0.11f else R * 0.055f
                rotate(i * 6f, c) {
                    drawLine(
                        p.tick.copy(alpha = if (major) .9f else .45f),
                        Offset(c.x, c.y - tickOuter), Offset(c.x, c.y - tickOuter + len),
                        strokeWidth = if (major) R * 0.014f else R * 0.008f,
                    )
                }
            }
            val numStyle = TextStyle(color = p.tick, fontSize = (R * 0.085f / density).sp, fontWeight = FontWeight.Medium)
            for (i in 0 until 12) {
                val label = (i * 5).toString()
                val ang = Math.toRadians(i * 30.0 - 90)
                val rr = R * 0.73f
                val layout = measurer.measure(label, numStyle)
                val pos = Offset(c.x + (rr * cos(ang)).toFloat(), c.y + (rr * sin(ang)).toFloat())
                drawText(layout, topLeft = pos - Offset(layout.size.width / 2f, layout.size.height / 2f))
            }

            // указатель на кромке сектора
            val pa = Math.toRadians(within * 6.0 - 90)
            val pr = face * .97f
            val knob = Offset(c.x + (pr * cos(pa)).toFloat(), c.y + (pr * sin(pa)).toFloat())
            drawLine(col, c, knob, strokeWidth = R * 0.02f)
            // В стиле "стекло" под центральной кнопкой матовая подложка, чтобы сектор и стрелка не просвечивали
            if (p.glass) drawCircle(p.dialog.copy(alpha = if (p.dark) .9f else .8f), size.minDimension * 0.18f, c)
            drawCircle(p.shadowDark, R * 0.055f, knob + Offset(R * .01f, R * .015f))
            drawCircle(if (ringing) col else p.accent, R * 0.05f, knob)
            drawCircle(if (p.glass) androidx.compose.ui.graphics.Color.White else p.surface, R * 0.02f, knob)
            drawCircle(p.tick.copy(alpha = .15f), R, c, style = Stroke(R * 0.006f))
        }

        // центральная кнопка
        val interaction = remember { MutableInteractionSource() }
        val pressed by interaction.collectIsPressedAsState()
        Box(
            Modifier
                .size(centerBtn)
                .neu(p, centerBtn / 2, elevation = 7.dp, pressed = pressed)
                .clip(CircleShape)
                .clickable(interaction, indication = null, onClick = onCenterClick),
            contentAlignment = Alignment.Center,
        ) {
            val (icon, tint) = when (state) {
                TimerState.RUNNING -> KIcons.Pause to p.text
                TimerState.RINGING -> KIcons.Stop to p.ringing
                else -> KIcons.Play to if (remainingMs > 0) p.accent else p.sub.copy(alpha = .5f)
            }
            Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(centerBtn * 0.45f))
        }
    }
}

private fun angleOf(o: Offset, c: Offset): Float {
    val a = Math.toDegrees(atan2((o.x - c.x).toDouble(), (c.y - o.y).toDouble())).toFloat()
    return if (a < 0) a + 360 else a
}
