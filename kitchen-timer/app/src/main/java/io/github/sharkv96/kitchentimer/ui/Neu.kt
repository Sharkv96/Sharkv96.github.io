package io.github.sharkv96.kitchentimer.ui

import android.graphics.BlurMaskFilter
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
 * Мягкая "объёмная" подложка: тёмная тень снизу справа и светлый блик сверху слева.
 * [corner] – радиус скругления; для круга передайте половину размера.
 */
fun Modifier.neu(p: Palette, corner: Dp, elevation: Dp = 6.dp, pressed: Boolean = false): Modifier =
    drawBehind {
        val e = elevation.toPx() * if (pressed) 0.35f else 1f
        val r = corner.toPx().coerceAtMost(size.minDimension / 2)
        if (p.glass) {
            drawGlass(p, r, e)
            return@drawBehind
        }
        drawIntoCanvas { canvas ->
            val paint = Paint()
            val fp = paint.asFrameworkPaint()
            fp.isAntiAlias = true
            fp.maskFilter = BlurMaskFilter(e * 1.6f, BlurMaskFilter.Blur.NORMAL)
            fp.color = p.shadowDark.toArgb()
            canvas.nativeCanvas.drawRoundRect(e * .7f, e * .9f, size.width + e * .7f, size.height + e * .9f, r, r, fp)
            fp.color = p.shadowLight.toArgb()
            canvas.nativeCanvas.drawRoundRect(-e * .6f, -e * .6f, size.width - e * .6f, size.height - e * .6f, r, r, fp)
            fp.maskFilter = null
            fp.color = p.surface.toArgb()
            canvas.nativeCanvas.drawRoundRect(0f, 0f, size.width, size.height, r, r, fp)
        }
    }

/** Стеклянная панель: мягкая тень, полупрозрачная заливка с бликом сверху и светлая кромка. */
private fun DrawScope.drawGlass(p: Palette, r: Float, e: Float) {
    drawIntoCanvas { canvas ->
        val nc = canvas.nativeCanvas
        val fp = Paint().asFrameworkPaint()
        fp.isAntiAlias = true
        // тень только снаружи панели, иначе она просвечивает сквозь стекло
        val shape = android.graphics.Path().apply {
            addRoundRect(0f, 0f, size.width, size.height, r, r, android.graphics.Path.Direction.CW)
        }
        nc.save()
        nc.clipOutPath(shape)
        fp.maskFilter = BlurMaskFilter(e * 2f, BlurMaskFilter.Blur.NORMAL)
        fp.color = p.shadowDark.toArgb()
        nc.drawRoundRect(e * .2f, e * 1.2f, size.width + e * .2f, size.height + e * 1.2f, r, r, fp)
        fp.maskFilter = null
        nc.restore()
        val top = p.surface.copy(alpha = (p.surface.alpha * 1.5f).coerceAtMost(1f))
        val bottom = p.surface.copy(alpha = p.surface.alpha * .45f)
        fp.shader = LinearGradient(0f, 0f, size.width * .3f, size.height, top.toArgb(), bottom.toArgb(), Shader.TileMode.CLAMP)
        nc.drawRoundRect(0f, 0f, size.width, size.height, r, r, fp)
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
