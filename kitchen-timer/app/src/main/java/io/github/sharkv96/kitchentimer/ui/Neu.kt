package io.github.sharkv96.kitchentimer.ui

import android.graphics.LinearGradient
import android.graphics.Shader
import androidx.compose.foundation.background
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Подложка кнопок и панелей. Тени убраны (1.9): плоская заливка с тонкой кромкой или стекло.
 * [corner] – радиус скругления; для круга передайте половину размера.
 */
fun Modifier.neu(p: Palette, corner: Dp, elevation: Dp = 6.dp, pressed: Boolean = false): Modifier =
    drawBehind {
        val r = corner.toPx().coerceAtMost(size.minDimension / 2)
        if (p.glass) {
            drawGlass(p, r, if (pressed) 1f else 0f)
            return@drawBehind
        }
        // плоская подложка без теней: заливка и тонкая кромка
        drawRoundRect(p.surface, cornerRadius = androidx.compose.ui.geometry.CornerRadius(r, r))
        if (pressed) drawRoundRect(p.tick.copy(alpha = .06f), cornerRadius = androidx.compose.ui.geometry.CornerRadius(r, r))
        val sw = 1f * density
        drawRoundRect(
            p.tick.copy(alpha = if (p.dark) .22f else .12f),
            topLeft = Offset(sw / 2, sw / 2),
            size = androidx.compose.ui.geometry.Size(size.width - sw, size.height - sw),
            cornerRadius = androidx.compose.ui.geometry.CornerRadius(r - sw / 2, r - sw / 2),
            style = androidx.compose.ui.graphics.drawscope.Stroke(sw),
        )
    }

/** Стеклянная панель (без теней): полупрозрачная заливка с бликом сверху и светлая кромка. */
private fun DrawScope.drawGlass(p: Palette, r: Float, pressedK: Float) {
    drawIntoCanvas { canvas ->
        val nc = canvas.nativeCanvas
        val fp = Paint().asFrameworkPaint()
        fp.isAntiAlias = true
        val top = p.surface.copy(alpha = (p.surface.alpha * 1.5f).coerceAtMost(1f))
        val bottom = p.surface.copy(alpha = p.surface.alpha * .45f)
        fp.shader = LinearGradient(0f, 0f, size.width * .3f, size.height, top.toArgb(), bottom.toArgb(), Shader.TileMode.CLAMP)
        nc.drawRoundRect(0f, 0f, size.width, size.height, r, r, fp)
        fp.shader = null
        if (pressedK > 0f) {
            fp.color = p.tick.copy(alpha = .08f).toArgb()
            nc.drawRoundRect(0f, 0f, size.width, size.height, r, r, fp)
        }
        val stroke = 1.2f * density
        fp.style = android.graphics.Paint.Style.STROKE
        fp.strokeWidth = stroke
        val edge = if (p.dark) 0.30f else 0.85f
        fp.shader = LinearGradient(
            0f, 0f, size.width, size.height,
            androidx.compose.ui.graphics.Color.White.copy(alpha = edge).toArgb(),
            androidx.compose.ui.graphics.Color.White.copy(alpha = edge * .15f).toArgb(),
            Shader.TileMode.CLAMP,
        )
        val h = stroke / 2
        nc.drawRoundRect(h, h, size.width - h, size.height - h, r - h, r - h, fp)
    }
}

/** Фон экрана: сплошной цвет или, в стиле "стекло", градиент с размытыми цветными пятнами. */
fun Modifier.screenBackground(p: Palette): Modifier =
    if (!p.glass) background(p.bg) else drawBehind {
        val b = p.backdrop
        drawRect(Brush.linearGradient(listOf(b[0], b[1]), Offset.Zero, Offset(size.width, size.height)))
        fun blob(c: androidx.compose.ui.graphics.Color, x: Float, y: Float, rad: Float) {
            val center = Offset(size.width * x, size.height * y)
            val radius = size.minDimension * rad
            drawCircle(Brush.radialGradient(listOf(c, c.copy(alpha = 0f)), center, radius), radius, center)
        }
        blob(b[2], 0.95f, 0.12f, 0.95f)
        blob(b[3], 0.0f, 0.55f, 0.85f)
        blob(b[4], 0.85f, 0.95f, 0.9f)
    }
