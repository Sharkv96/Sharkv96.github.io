package io.github.sharkv96.kitchentimer.ui

import android.graphics.BlurMaskFilter
import androidx.compose.ui.Modifier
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
