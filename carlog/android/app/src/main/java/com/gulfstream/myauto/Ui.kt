package com.gulfstream.myauto

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.ui.text.TextStyle
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class Pal(
    val bg: Color, val sf: Color, val sf2: Color, val ink: Color, val mut: Color, val line: Color,
    val red: Color, val amb: Color, val grn: Color, val acc: Color = Color(0xFFFF5A1F),
    /** Date and mileage in lists: a muted warm tone that stands out from grey text. */
    val meta: Color = Color.Unspecified,
)

val LightPal = Pal(Color(0xFFF1F2F4), Color.White, Color(0xFFE7E9EC), Color(0xFF15171A), Color(0xFF5A606A), Color(0xFFDCDFE3),
    Color(0xFFD4321F), Color(0xFFB87800), Color(0xFF1D8A3C), meta = Color(0xFFA4532E))
val DarkPal = Pal(Color(0xFF111214), Color(0xFF1B1D20), Color(0xFF25282C), Color(0xFFECEEF1), Color(0xFF9BA2AC), Color(0xFF2E3136),
    Color(0xFFFF6B57), Color(0xFFF2B33D), Color(0xFF4CC46F), meta = Color(0xFFE2A684))

val LocalPal = staticCompositionLocalOf { LightPal }
val pal: Pal @Composable get() = LocalPal.current

@Composable
fun AppTheme(dark: Boolean, content: @Composable () -> Unit) {
    val p = if (dark) DarkPal else LightPal
    val scheme = (if (dark) darkColorScheme() else lightColorScheme()).copy(
        primary = p.acc, onPrimary = Color.White, secondary = p.acc, onSecondary = Color.White,
        background = p.bg, onBackground = p.ink, surface = p.sf, onSurface = p.ink,
        surfaceVariant = p.sf2, onSurfaceVariant = p.mut, outline = p.line, outlineVariant = p.line,
        surfaceContainer = p.sf, surfaceContainerHigh = p.sf, surfaceContainerHighest = p.sf2, surfaceContainerLow = p.sf,
        surfaceContainerLowest = p.sf, secondaryContainer = p.sf2, onSecondaryContainer = p.ink, error = p.red,
        inverseSurface = p.ink, inverseOnSurface = p.bg, inversePrimary = p.acc,
    )
    MaterialTheme(colorScheme = scheme) { CompositionLocalProvider(LocalPal provides p, LocalContentColor provides p.ink, content = content) }
}

fun stColor(p: Pal, s: St) = when (s) { St.OVER -> p.red; St.SOON -> p.amb; St.OK -> p.grn; St.NONE -> p.mut }

@Composable
fun Ic(id: Int, desc: String?, tint: Color = LocalContentColor.current, size: Dp = 24.dp) =
    Icon(painterResource(id), desc, Modifier.size(size), tint = tint)

@Composable
fun H2(text: String, top: Dp = 26.dp) =
    Text(text, fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(top = top, bottom = 10.dp))

@Composable
fun Mut(text: String, size: Int = 14) = Text(text, color = pal.mut, fontSize = size.sp)

@Composable
fun Box1(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val m = modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(pal.sf)
        .border(1.dp, pal.line, RoundedCornerShape(16.dp))
        .let { if (onClick != null) it.clickable(onClick = onClick) else it }
        .padding(horizontal = 14.dp, vertical = 12.dp)
    Column(m, content = content)
}

@Composable
fun StChip(s: St) {
    val c = stColor(pal, s)
    Text(LocalCtx().stName(s), color = if (s == St.NONE) pal.mut else c, fontSize = 12.sp, fontWeight = FontWeight.ExtraBold,
        modifier = Modifier.clip(CircleShape).background(if (s == St.NONE) pal.sf2 else c.copy(alpha = .16f)).padding(horizontal = 9.dp, vertical = 3.dp))
}

@Composable
fun Meter(frac: Float, color: Color) {
    Box(Modifier.fillMaxWidth().padding(vertical = 8.dp).height(6.dp).clip(RoundedCornerShape(3.dp)).background(pal.sf2)) {
        Box(Modifier.fillMaxWidth(frac.coerceIn(0f, 1f)).fillMaxHeight().clip(RoundedCornerShape(3.dp)).background(color))
    }
}

@Composable
fun Field(
    value: String, onChange: (String) -> Unit, label: String, modifier: Modifier = Modifier,
    numeric: Boolean = false, placeholder: String? = null, single: Boolean = true,
) = OutlinedTextField(
    value, onChange, modifier.fillMaxWidth().padding(top = 8.dp), label = { Text(label) },
    placeholder = placeholder?.let { { Text(it, color = pal.mut) } }, singleLine = single, minLines = if (single) 1 else 3,
    keyboardOptions = if (numeric) KeyboardOptions(keyboardType = KeyboardType.Decimal) else KeyboardOptions.Default,
    shape = RoundedCornerShape(12.dp),
)

@Composable
fun <T> Seg(opts: List<Pair<T, String>>, cur: T, modifier: Modifier = Modifier, on: (T) -> Unit) {
    Row(modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(pal.sf2).padding(3.dp), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
        opts.forEach { (v, l) ->
            val sel = v == cur
            Box(Modifier.weight(1f).heightIn(min = 42.dp).clip(RoundedCornerShape(10.dp))
                .background(if (sel) pal.sf else Color.Transparent)
                .then(if (sel) Modifier.border(2.dp, pal.acc, RoundedCornerShape(10.dp)) else Modifier)
                .clickable { on(v) }.padding(horizontal = 4.dp), contentAlignment = Alignment.Center) {
                BasicText(l, style = TextStyle(fontWeight = FontWeight.Bold, color = if (sel) pal.ink else pal.mut), maxLines = 1,
                    overflow = TextOverflow.Ellipsis, autoSize = TextAutoSize.StepBased(minFontSize = 10.sp, maxFontSize = 14.sp, stepSize = 0.5.sp))
            }
        }
    }
}

@Composable
fun Chips(content: @Composable RowScope.() -> Unit) =
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(vertical = 2.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), content = content)

@Composable
fun Chip(text: String, selected: Boolean, onClick: () -> Unit) = Surface(
    onClick = onClick, shape = CircleShape, color = if (selected) pal.ink else pal.sf,
    border = BorderStroke(1.dp, if (selected) pal.ink else pal.line),
) { Text(text, Modifier.padding(horizontal = 14.dp, vertical = 9.dp), fontWeight = FontWeight.Bold, fontSize = 14.sp, color = if (selected) pal.bg else pal.ink, maxLines = 1) }

@Composable
fun Btn(text: String, modifier: Modifier = Modifier, accent: Boolean = false, danger: Boolean = false, onClick: () -> Unit) = Button(
    onClick, modifier.heightIn(min = 46.dp), shape = RoundedCornerShape(14.dp),
    colors = ButtonDefaults.buttonColors(
        containerColor = if (accent) pal.acc else if (danger) Color.Transparent else pal.sf2,
        contentColor = if (accent) Color.White else if (danger) pal.red else pal.ink),
    border = if (danger) BorderStroke(1.dp, pal.line) else null,
) { Text(text, fontWeight = FontWeight.Bold, fontSize = 15.sp) }

@Composable
fun PhotoImg(name: String, modifier: Modifier, maxSide: Int = 400, scale: ContentScale = ContentScale.Crop) {
    val bmp by produceState<ImageBitmap?>(null, name, maxSide) {
        value = withContext(Dispatchers.IO) { Photos.load(name, maxSide)?.asImageBitmap() }
    }
    val b = bmp
    if (b != null) Image(b, null, modifier, contentScale = scale) else Box(modifier.background(pal.sf2))
}

@Composable
fun TopBar(title: String, onBack: (() -> Unit)? = null, actions: @Composable RowScope.() -> Unit = {}) {
    Row(Modifier.fillMaxWidth().background(pal.bg).statusBarsPadding().heightIn(min = 60.dp).padding(start = if (onBack == null) 16.dp else 4.dp, end = 8.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        if (onBack != null) IconButton(onBack) { Ic(R.drawable.ic_back, null) }
        // Shrinks instead of cutting the title on narrow screens or with large system text.
        BasicText(title, Modifier.weight(1f), style = TextStyle(fontWeight = FontWeight.ExtraBold, color = pal.ink), maxLines = 1,
            overflow = TextOverflow.Ellipsis, autoSize = TextAutoSize.StepBased(minFontSize = 13.sp, maxFontSize = 20.sp, stepSize = 0.5.sp))
        actions()
    }
}

@Composable
fun TotCard(s: Sums, cur: String) {
    val ctx = LocalCtx()
    Column(Modifier.fillMaxWidth().padding(top = 16.dp).clip(RoundedCornerShape(18.dp)).background(pal.sf)
        .border(1.dp, pal.line, RoundedCornerShape(18.dp)).padding(horizontal = 16.dp, vertical = 14.dp)) {
        Row { Text(ctx.getString(R.string.parts), Modifier.weight(1f)); Text(ctx.fmtMoney(s.parts, cur)) }
        Row(Modifier.padding(top = 4.dp)) { Text(ctx.getString(R.string.labor), Modifier.weight(1f)); Text(ctx.fmtMoney(s.labor, cur)) }
        HorizontalDivider(Modifier.padding(vertical = 8.dp), color = pal.line)
        Row { Text(ctx.getString(R.string.total), Modifier.weight(1f), fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
            Text(ctx.fmtMoney(s.total, cur), fontSize = 20.sp, fontWeight = FontWeight.ExtraBold) }
    }
}

@Composable
fun MoneyCards(list: List<Rec>) {
    val ctx = LocalCtx()
    val e = sumByCurrency(list)
    if (e.isEmpty()) { Mut("–"); return }
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        e.forEach { (c, s) ->
            Column(Modifier.widthIn(min = 150.dp).clip(RoundedCornerShape(16.dp)).background(pal.sf).border(1.dp, pal.line, RoundedCornerShape(16.dp)).padding(14.dp)) {
                Text(ctx.fmtMoney(s.total, c), fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                Mut(ctx.getString(R.string.parts) + " " + ctx.fmtMoney(s.parts, c))
                Mut(ctx.getString(R.string.labor) + " " + ctx.fmtMoney(s.labor, c))
            }
        }
    }
}

@Composable
fun LocalCtx() = androidx.compose.ui.platform.LocalContext.current
