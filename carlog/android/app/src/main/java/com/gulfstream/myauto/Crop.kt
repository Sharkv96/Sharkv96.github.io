package com.gulfstream.myauto

import android.graphics.Bitmap
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.min

/** A request to crop photo file [src] to a circle; [onDone] gets the new cropped file name. */
class CropReq(val src: String, val onDone: (String) -> Unit)

/** Position of the image under the crop circle, in screen pixels. */
private class CropGeo(w: Float, h: Float, bw: Int, bh: Int, scale: Float) {
    val d = min(w, h) * 0.82f                       // circle diameter
    val k = d / min(bw, bh) * scale                 // bitmap px -> screen px
    val dw = bw * k; val dh = bh * k
    // The photo may be smaller than the circle and may leave it partly; keep at least a part of it inside.
    val maxX = kotlin.math.abs(dw - d) / 2 + d * 0.4f; val maxY = kotlin.math.abs(dh - d) / 2 + d * 0.4f
    fun clamp(o: Offset) = Offset(o.x.coerceIn(-maxX, maxX), o.y.coerceIn(-maxY, maxY))
}

/** Picks a photo, keeps the original and opens the crop screen for it. */
fun Nav.pickAndCrop(ctx: android.content.Context, uri: Uri, onDone: (photo: String, src: String) -> Unit) {
    scope.launch {
        val src = withContext(Dispatchers.IO) { Photos.import(ctx, uri, 1600) }
        if (src == null) toast(ctx.getString(R.string.failed)) else crop = CropReq(src) { onDone(it, src) }
    }
}

@Composable
fun CropScreen(req: CropReq, nav: Nav) {
    val ctx = LocalCtx()
    val bmp by produceState<Bitmap?>(null, req.src) { value = withContext(Dispatchers.IO) { Photos.load(req.src, 1600) } }
    var scale by remember { mutableFloatStateOf(1f) }
    var off by remember { mutableStateOf(Offset.Zero) }
    var size by remember { mutableStateOf(IntSize.Zero) }
    var busy by remember { mutableStateOf(false) }
    BackHandler { nav.crop = null }

    Column(Modifier.fillMaxSize().background(Color.Black).statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().heightIn(min = 60.dp).padding(start = 4.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton({ nav.crop = null }) { Ic(R.drawable.ic_close, ctx.getString(R.string.cancel), tint = Color.White) }
            Text(ctx.getString(R.string.crop_title), color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.weight(1f))
            Button({
                val b = bmp ?: return@Button
                if (busy || size == IntSize.Zero) return@Button
                busy = true
                val g = CropGeo(size.width.toFloat(), size.height.toFloat(), b.width, b.height, scale)
                // photo rectangle relative to the circle's bounding square, in circle diameters
                val x = ((g.d - g.dw) / 2 + off.x) / g.d
                val y = ((g.d - g.dh) / 2 + off.y) / g.d
                val bg = android.graphics.Color.rgb(17, 19, 24)
                nav.scope.launch {
                    val n = withContext(Dispatchers.IO) { Photos.crop(req.src, x, y, g.dw / g.d, g.dh / g.d, bg) }
                    busy = false
                    if (n == null) nav.toast(ctx.getString(R.string.failed)) else { req.onDone(n); nav.crop = null }
                }
            }, shape = RoundedCornerShape(12.dp), colors = ButtonDefaults.buttonColors(containerColor = pal.acc, contentColor = Color.White)) {
                Text(ctx.getString(R.string.done), fontWeight = FontWeight.Bold)
            }
        }
        Box(Modifier.weight(1f).fillMaxWidth().onSizeChanged { size = it }
            .pointerInput(bmp, size) {
                val b = bmp ?: return@pointerInput
                detectTransformGestures { _, pan, zoom, _ ->
                    val ns = (scale * zoom).coerceIn(0.3f, 6f)
                    val g = CropGeo(size.width.toFloat(), size.height.toFloat(), b.width, b.height, ns)
                    off = g.clamp(off * (ns / scale) + pan)
                    scale = ns
                }
            }) {
            val b = bmp
            if (b != null && size != IntSize.Zero) {
                val img = remember(b) { b.asImageBitmap() }
                val ring = pal.acc
                Canvas(Modifier.fillMaxSize()) {
                    val g = CropGeo(this.size.width, this.size.height, b.width, b.height, scale)
                    val c = center
                    drawCircle(Color(0xFF111318), g.d / 2, c)
                    drawImage(img, dstOffset = IntOffset((c.x - g.dw / 2 + off.x).toInt(), (c.y - g.dh / 2 + off.y).toInt()),
                        dstSize = IntSize(g.dw.toInt(), g.dh.toInt()), filterQuality = FilterQuality.Medium)
                    val hole = Path().apply {
                        fillType = PathFillType.EvenOdd
                        addRect(Rect(Offset.Zero, this@Canvas.size))
                        addOval(Rect(c, g.d / 2))
                    }
                    drawPath(hole, Color.Black.copy(alpha = .62f))
                    drawCircle(ring, g.d / 2, c, style = Stroke(2.dp.toPx()))
                }
            }
        }
        Text(ctx.getString(R.string.crop_hint), color = Color.White.copy(alpha = .75f), fontSize = 14.sp, textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().padding(16.dp))
    }
}

