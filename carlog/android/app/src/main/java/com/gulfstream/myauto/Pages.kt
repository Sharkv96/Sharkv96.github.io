package com.gulfstream.myauto

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.LocalDate
import kotlin.math.roundToLong

@Composable
fun PageHost(p: Page, nav: Nav) = when (p) {
    is Page.RecEdit -> RecEditPage(p, nav)
    is Page.RecView -> RecViewPage(p, nav)
    is Page.CarEdit -> CarEditPage(p, nav)
    is Page.ItemEdit -> ItemEditPage(p, nav)
    is Page.VisitEdit -> VisitEditPage(p, nav)
    Page.About -> AboutPage(nav)
    is Page.Print -> PrintPage(p, nav)
    Page.Diag -> DiagPage(nav)
}

@Composable
fun PageScaffold(title: String, nav: Nav, onSave: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val ctx = LocalCtx()
    Column(Modifier.fillMaxSize().background(pal.bg)) {
        TopBar(title, onBack = { nav.pop() }) {
            if (onSave != null) Button(onSave, shape = RoundedCornerShape(12.dp), colors = ButtonDefaults.buttonColors(containerColor = pal.acc, contentColor = Color.White)) {
                Text(ctx.getString(R.string.save), fontWeight = FontWeight.Bold) }
        }
        Column(Modifier.fillMaxSize().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).navigationBarsPadding().padding(bottom = 40.dp), content = content)
    }
}

private fun r2(x: Double): String { val y = (x * 100).roundToLong() / 100.0; return if (y == y.toLong().toDouble()) y.toLong().toString() else y.toString() }

/**
 * Labour goes inside the line when the record has one line, and as one sum after the list
 * when it has several (or none). Moves the amount between the two places when that changes.
 */
fun RecDraft.norm(): RecDraft = if (lines.size == 1) {
    if (mode == "item") this
    else copy(mode = "item", laborSum = "", lines = listOf(lines[0].copy(labor = laborSum.ifBlank { lines[0].labor })))
} else {
    if (mode == "sum") this
    else {
        val sum = lines.sumOf { num(it.labor) }
        copy(mode = "sum", laborSum = if (sum > 0) r2(sum) else laborSum, lines = lines.map { it.copy(labor = "") })
    }
}

fun Line.edit(k: String, v: String): Line = when (k) {
    "price" -> copy(price = v, unit = "")
    "qty" -> copy(qty = v)
    "part" -> copy(part = v)
    "labor" -> copy(labor = v)
    else -> this
}

/* ---------------- record edit ---------------- */

@Composable
fun RecEditPage(p: Page.RecEdit, nav: Nav) {
    val ctx = LocalCtx()
    val data = Repo.data
    val d = p.d
    val c = data.cars.firstOrNull { it.id == d.carId } ?: data.car() ?: return
    val sym = CUR_SYM[d.cur] ?: d.cur
    val camUri = remember { Photos.cameraUri(ctx) }
    val cam = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        if (ok) nav.scope.launch { withContext(Dispatchers.IO) { Photos.import(ctx, camUri) }?.let { p.d = p.d.copy(photos = p.d.photos + it) } }
    }
    val gal = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(10)) { uris ->
        if (uris.isNotEmpty()) nav.scope.launch {
            val ns = withContext(Dispatchers.IO) { uris.mapNotNull { Photos.import(ctx, it) } }
            p.d = p.d.copy(photos = p.d.photos + ns)
        }
    }
    fun setLine(i: Int, f: (Line) -> Line) { p.d = p.d.copy(lines = p.d.lines.toMutableList().also { it[i] = f(it[i]) }) }

    val save = { saveRec(ctx, nav, p.d.norm()) }
    LaunchedEffect(p.d.lines.size) { p.d = p.d.norm() }
    PageScaffold(ctx.getString(if (d.id == null) R.string.new_rec else R.string.edit_rec), nav, onSave = save) {
        Text(ctx.getString(R.string.tpl), color = pal.mut, fontSize = 13.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 4.dp, bottom = 6.dp))
        Chips {
            data.visits.forEach { v -> Chip(ctx.visitName(v), d.vt == v.id) { p.d = ctx.applyVisit(p.d, v.id, data) } }
            Chip(ctx.getString(R.string.custom), d.vt == "c") { p.d = ctx.applyVisit(p.d, "c", data) }
        }
        Field(d.title, { p.d = p.d.copy(title = it) }, ctx.getString(R.string.title), placeholder = ctx.getString(R.string.title_ph))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            DateField(d.date, { p.d = p.d.copy(date = it) }, Modifier.weight(1f))
            Field(d.odo, { s -> p.d = p.d.copy(odo = s.filter { it.isDigit() }) }, ctx.getString(R.string.odo) + ", " + ctx.unitName(c), Modifier.weight(1f), numeric = true)
        }
        Field(d.place, { p.d = p.d.copy(place = it) }, ctx.getString(R.string.place), placeholder = ctx.getString(R.string.place_ph))
        Label(ctx.getString(R.string.currency))
        Seg(CURRENCIES.map { it to "${CUR_SYM[it]} $it" }, d.cur) { p.d = p.d.copy(cur = it) }
        H2(ctx.getString(R.string.items), 20.dp)
        val avail = data.items.filter { c.engine in it.eng || d.lines.any { l -> l.tid == it.id } }
        d.lines.forEachIndexed { i, l ->
            val it = data.item(l.tid)
            val os = ctx.itemOpts(it)
            Box1(Modifier.padding(bottom = 10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    ItemPicker(avail, l.tid, Modifier.weight(1f), onNew = { nav.push(newItemPage { id -> setLine(i) { old -> old.copy(tid = id, oi = 0) } }) }) { tid -> setLine(i) { old -> old.copy(tid = tid, oi = 0) } }
                    IconButton({ p.d = p.d.copy(lines = p.d.lines.filterIndexed { j, _ -> j != i }) }) { Ic(R.drawable.ic_close, ctx.getString(R.string.delete)) }
                }
                if (os.isNotEmpty()) { Spacer(Modifier.height(8.dp)); Seg(os.indices.map { k -> k to os[k] }, l.oi) { k -> setLine(i) { o -> o.copy(oi = k) } } }
                Field(l.part, { v -> setLine(i) { o -> o.edit("part", v) } }, ctx.itemLabel(it).ifBlank { ctx.getString(R.string.name) })
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Bottom) {
                    Field(l.qty, { v -> setLine(i) { o -> o.edit("qty", v) } }, ctx.getString(R.string.qty), Modifier.weight(1f), numeric = true)
                    Seg(listOf("pcs" to ctx.getString(R.string.pcs), "l" to ctx.getString(R.string.ltr)), l.qu, Modifier.weight(1f)) { u -> setLine(i) { o -> o.copy(qu = u) } }
                }
                Field(l.price, { v -> setLine(i) { o -> o.edit("price", v) } }, ctx.getString(R.string.price) + ", " + sym, numeric = true)
                if (d.lines.size == 1) Field(l.labor, { v -> setLine(i) { o -> o.edit("labor", v) } }, ctx.getString(R.string.labor_cost) + ", " + sym, numeric = true)
                if (it != null && (it.km > 0 || it.mo > 0)) Text(ctx.getString(R.string.recommend, ctx.recText(it, c)), color = pal.mut, fontSize = 13.sp, modifier = Modifier.padding(top = 8.dp))
            }
        }
        Btn("+ " + ctx.getString(R.string.add_item), Modifier.fillMaxWidth()) {
            val f = data.items.firstOrNull { c.engine in it.eng && p.d.lines.none { l -> l.tid == it.id } } ?: data.items.firstOrNull()
            if (f != null) p.d = p.d.copy(lines = p.d.lines + newLine(f.id))
        }
        if (d.lines.size != 1) Field(d.laborSum, { p.d = p.d.copy(laborSum = it) }, ctx.getString(R.string.labor_cost) + ", " + sym, numeric = true)
        TotCard(Rec("", "", "", 0, "", "", d.cur, d.mode, d.laborSum, d.lines, emptyList(), "").sums(), d.cur)
        H2(ctx.getString(R.string.photos))
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            d.photos.forEach { ph ->
                Box(Modifier.size(96.dp).clip(RoundedCornerShape(12.dp))) {
                    PhotoImg(ph, Modifier.fillMaxSize().clickable { nav.viewer = ph })
                    Box(Modifier.align(Alignment.TopEnd).padding(4.dp).size(30.dp).clip(CircleShape).background(Color.Black.copy(alpha = .6f))
                        .clickable { p.d = p.d.copy(photos = p.d.photos - ph) }, contentAlignment = Alignment.Center) {
                        Ic(R.drawable.ic_close, ctx.getString(R.string.delete), tint = Color.White, size = 16.dp) }
                }
            }
            AddTile(R.drawable.ic_image, ctx.getString(R.string.gallery)) { gal.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
            AddTile(R.drawable.ic_camera, ctx.getString(R.string.camera)) { cam.launch(camUri) }
        }
        Field(d.note, { p.d = p.d.copy(note = it) }, ctx.getString(R.string.note), single = false)
        SaveBtn(save)
        if (d.id != null) {
            Spacer(Modifier.height(10.dp))
            Btn(ctx.getString(R.string.delete), Modifier.fillMaxWidth(), danger = true) { nav.pop(); deleteRec(ctx, nav, d.id) }
        }
    }
}

/** Digits only; "16122026" becomes 2026-12-16. Null when the date does not exist or is in the future. */
fun parseDmy(digits: String): LocalDate? {
    if (digits.length != 8) return null
    val d = runCatching { LocalDate.of(digits.substring(4).toInt(), digits.substring(2, 4).toInt(), digits.substring(0, 2).toInt()) }.getOrNull() ?: return null
    return d.takeIf { it.year >= 1950 && !it.isAfter(LocalDate.now()) }
}

/** Date typed on the number pad as dd.mm.yyyy; the record gets "" until the date is valid. */
@Composable
fun DateField(iso: String, onChange: (String) -> Unit, modifier: Modifier) {
    val ctx = LocalCtx()
    var t by remember { mutableStateOf(runCatching { LocalDate.parse(iso) }.getOrNull()?.let { "%02d%02d%04d".format(it.dayOfMonth, it.monthValue, it.year) } ?: "") }
    val ok = parseDmy(t)
    val err = when {
        t.length < 8 || ok != null -> null
        runCatching { LocalDate.of(t.substring(4).toInt(), t.substring(2, 4).toInt(), t.substring(0, 2).toInt()) }.getOrNull()?.isAfter(LocalDate.now()) == true ->
            ctx.getString(R.string.date_future)
        else -> ctx.getString(R.string.date_bad)
    }
    OutlinedTextField(t, { v -> t = v.filter { it.isDigit() }.take(8); onChange(parseDmy(t)?.toString() ?: "") },
        modifier.padding(top = 8.dp), label = { Text(ctx.getString(R.string.date)) }, placeholder = { Text("01.01.2026", color = pal.mut) },
        singleLine = true, isError = err != null,
        supportingText = err?.let { { Text(it) } }, visualTransformation = DateMask,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(12.dp))
}

/** Shows up to 8 digits as dd.mm.yyyy. */
object DateMask : VisualTransformation {
    override fun filter(text: AnnotatedString): TransformedText {
        val s = text.text
        val out = buildString { s.forEachIndexed { i, ch -> if (i == 2 || i == 4) append('.'); append(ch) } }
        val n = s.length
        val map = object : OffsetMapping {
            override fun originalToTransformed(offset: Int) = when { offset <= 2 -> offset; offset <= 4 -> offset + 1; else -> offset + 2 }.coerceAtMost(out.length)
            override fun transformedToOriginal(offset: Int) = when { offset <= 2 -> offset; offset <= 5 -> offset - 1; else -> offset - 2 }.coerceIn(0, n)
        }
        return TransformedText(AnnotatedString(out), map)
    }
}

@Composable
fun SaveBtn(onSave: () -> Unit) {
    val ctx = LocalCtx()
    Spacer(Modifier.height(20.dp))
    Btn(ctx.getString(R.string.save), Modifier.fillMaxWidth(), accent = true, onClick = onSave)
}

@Composable
fun Label(t: String) = Text(t, color = pal.mut, fontSize = 13.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 14.dp, bottom = 6.dp))

@Composable
fun AddTile(icon: Int, text: String, onClick: () -> Unit) =
    Column(Modifier.size(96.dp).clip(RoundedCornerShape(12.dp)).border(2.dp, pal.line, RoundedCornerShape(12.dp)).clickable(onClick = onClick),
        verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Ic(icon, null, tint = pal.mut); Text(text, color = pal.mut, fontSize = 13.sp, fontWeight = FontWeight.Bold)
    }

@Composable
fun ItemPicker(avail: List<ItemTpl>, cur: String, modifier: Modifier, onNew: () -> Unit, on: (String) -> Unit) {
    val ctx = LocalCtx()
    var open by remember { mutableStateOf(false) }
    Box(modifier) {
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).border(1.dp, pal.line, RoundedCornerShape(12.dp)).clickable { open = true }
            .padding(horizontal = 12.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(ctx.itemName(Repo.data.item(cur)), fontWeight = FontWeight.Bold, fontSize = 16.sp, modifier = Modifier.weight(1f))
            Ic(R.drawable.ic_down, null, size = 18.dp)
        }
        DropdownMenu(open, { open = false }) {
            avail.forEach { i -> DropdownMenuItem(text = { Text(ctx.itemName(i)) }, onClick = { open = false; on(i.id) }) }
            HorizontalDivider()
            DropdownMenuItem(text = { Text("+ " + ctx.getString(R.string.new_item), color = pal.acc, fontWeight = FontWeight.Bold) }, onClick = { open = false; onNew() })
        }
    }
}

fun saveRec(ctx: android.content.Context, nav: Nav, d: RecDraft) {
    val odo = d.odo.toLongOrNull()
    if (d.date.isBlank()) { nav.toast(ctx.getString(R.string.date_bad)); return }
    if (odo == null) { nav.toast(ctx.getString(R.string.need_odo)); return }
    if (d.title.isBlank() && d.lines.isEmpty()) { nav.toast(ctx.getString(R.string.need_what)); return }
    val r = Rec(d.id ?: uid(), d.carId, d.date, odo, d.title.trim(), d.place.trim(), d.cur, d.mode, d.laborSum, d.lines, d.photos, d.note.trim())
    Repo.update { a ->
        val recs = if (a.recs.any { it.id == r.id }) a.recs.map { if (it.id == r.id) r else it } else a.recs + r
        val cars = a.cars.map { if (it.id == r.carId && r.odo > it.odo) it.copy(odo = r.odo, odoDate = maxOf(it.odoDate, r.date)) else it }
        a.copy(recs = recs, cars = cars)
    }
    nav.pop()
}

fun deleteRec(ctx: android.content.Context, nav: Nav, id: String) {
    val a = Repo.data
    val i = a.recs.indexOfFirst { it.id == id }
    if (i < 0) return
    val r = a.recs[i]
    Repo.update { it.copy(recs = it.recs.filter { x -> x.id != id }) }
    nav.toast(ctx.getString(R.string.deleted), ctx.getString(R.string.undo)) {
        Repo.update { it.copy(recs = it.recs.toMutableList().apply { add(i.coerceAtMost(size), r) }) }
    }
}

/* ---------------- record view ---------------- */

@Composable
fun RecViewPage(p: Page.RecView, nav: Nav) {
    val ctx = LocalCtx()
    val data = Repo.data
    val r = data.recs.firstOrNull { it.id == p.id } ?: run { PageScaffold("", nav) {}; return }
    val c = data.cars.firstOrNull { it.id == r.carId }
    val s = r.sums()
    PageScaffold(ctx.recTitle(r, data).ifBlank { ctx.getString(R.string.details) }, nav) {
        Box1(Modifier.padding(top = 4.dp)) {
            KV(ctx.getString(R.string.date), dmy(r.date))
            KV(ctx.getString(R.string.odo), ctx.fmtDist(r.odo, c))
            if (r.place.isNotBlank()) KV(ctx.getString(R.string.place), r.place)
            KV(ctx.getString(R.string.car), carName(c))
        }
        H2(ctx.getString(R.string.items))
        Box1 {
            if (r.lines.isEmpty()) Mut(ctx.getString(R.string.items0))
            r.lines.forEachIndexed { i, l ->
                if (i > 0) HorizontalDivider(Modifier.padding(vertical = 8.dp), color = pal.line)
                Row {
                    Column(Modifier.weight(1f)) {
                        Text(ctx.lineName(r, l, data), fontWeight = FontWeight.Bold)
                        if (l.part.isNotBlank()) Mut(ctx.itemLabel(data.item(l.tid)) + ": " + l.part)
                        if (num(l.qty) > 0) Mut(fmtQty(l.qty) + " " + ctx.getString(if (l.qu == "l") R.string.ltr else R.string.pcs) +
                            if (num(l.unit) > 0) " × " + ctx.fmtMoney(num(l.unit), r.cur) else "")
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(ctx.fmtMoney(num(l.price), r.cur))
                        if (r.mode == "item" && num(l.labor) > 0) Mut(ctx.getString(R.string.labor) + " " + ctx.fmtMoney(num(l.labor), r.cur))
                    }
                }
            }
        }
        TotCard(s, r.cur)
        if (r.photos.isNotEmpty()) {
            H2(ctx.getString(R.string.photos))
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                r.photos.forEach { ph -> PhotoImg(ph, Modifier.size(110.dp).clip(RoundedCornerShape(12.dp)).clickable { nav.viewer = ph }) }
            }
        }
        if (r.note.isNotBlank()) { H2(ctx.getString(R.string.note)); Text(r.note) }
        Row(Modifier.padding(top = 22.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(ctx.getString(R.string.edit_rec), Modifier.weight(1f)) { nav.push(Page.RecEdit(r.toDraft())) }
            Btn(ctx.getString(R.string.delete), Modifier.weight(1f), danger = true) {
                nav.confirm = ctx.getString(R.string.del_rec_msg) to { nav.pop(); deleteRec(ctx, nav, r.id) } }
        }
    }
}

/* ---------------- car edit ---------------- */

@Composable
fun CarEditPage(p: Page.CarEdit, nav: Nav) {
    val ctx = LocalCtx()
    val d = p.d
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) nav.pickAndCrop(ctx, uri) { ph, src -> p.d = p.d.copy(photo = ph, photoSrc = src) }
    }
    val save: () -> Unit = save@{
        val x = p.d
        if (x.make.isBlank() && x.model.isBlank()) { nav.toast(ctx.getString(R.string.need_car)); return@save }
        val old = Repo.data.cars.firstOrNull { it.id == x.id }
        val odo = x.odo.toLongOrNull() ?: 0L
        val c = Car(x.id ?: uid(), x.make.trim(), x.model.trim(), x.year.trim(), x.engine, x.unit, odo,
            if (old == null || old.odo != odo) today() else old.odoDate, x.photo, x.photoSrc)
        Repo.update { a -> if (old != null) a.copy(cars = a.cars.map { if (it.id == c.id) c else it }) else a.copy(cars = a.cars + c, carId = c.id) }
        nav.pop()
        if (old == null) nav.intHint = carName(c)
    }
    PageScaffold(ctx.getString(if (d.id == null) R.string.add_car else R.string.car), nav, onSave = save) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Field(d.make, { p.d = p.d.copy(make = it) }, ctx.getString(R.string.make), Modifier.weight(1f), placeholder = "Toyota")
            Field(d.model, { p.d = p.d.copy(model = it) }, ctx.getString(R.string.model), Modifier.weight(1f), placeholder = "Corolla 1.6")
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Field(d.year, { s -> p.d = p.d.copy(year = s.filter { it.isDigit() }.take(4)) }, ctx.getString(R.string.year), Modifier.weight(1f), numeric = true)
            Field(d.odo, { s -> p.d = p.d.copy(odo = s.filter { it.isDigit() }) }, ctx.getString(R.string.cur_odo), Modifier.weight(1f), numeric = true)
        }
        Label(ctx.getString(R.string.engine))
        Seg(ENGINES.map { it to ctx.res(it) }, d.engine) { p.d = p.d.copy(engine = it) }
        Label(ctx.getString(R.string.unit_dist))
        Seg(listOf("km" to ctx.getString(R.string.km), "mi" to ctx.getString(R.string.mi)), d.unit) { p.d = p.d.copy(unit = it) }
        Label(ctx.getString(R.string.car_photo))
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.size(96.dp).clip(CircleShape).background(pal.sf2).border(2.dp, pal.acc, CircleShape)
                .clickable { pick.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }, contentAlignment = Alignment.Center) {
                val ph = d.photo
                if (ph != null) PhotoImg(ph, Modifier.fillMaxSize().clip(CircleShape), 300) else Ic(R.drawable.ic_camera, null, tint = pal.mut)
            }
            if (d.photo != null) Column {
                TextButton({ val src = p.d.photoSrc ?: p.d.photo ?: return@TextButton
                    nav.crop = CropReq(src) { n -> p.d = p.d.copy(photo = n, photoSrc = src) } }) { Text(ctx.getString(R.string.adjust_photo), color = pal.acc) }
                TextButton({ p.d = p.d.copy(photo = null, photoSrc = null) }) { Text(ctx.getString(R.string.remove_photo), color = pal.red) }
            }
        }
        SaveBtn(save)
        if (d.id != null) {
            Spacer(Modifier.height(10.dp))
            Btn(ctx.getString(R.string.delete), Modifier.fillMaxWidth(), danger = true) {
                nav.confirm = ctx.getString(R.string.del_car_msg) to {
                    val id = d.id
                    Repo.update { a ->
                        val cars = a.cars.filter { it.id != id }
                        a.copy(cars = cars, recs = a.recs.filter { it.carId != id }, carId = if (a.carId == id) cars.firstOrNull()?.id else a.carId)
                    }
                    nav.pop()
                }
            }
        }
    }
}

/* ---------------- item & visit templates ---------------- */

@Composable
fun ItemEditPage(p: Page.ItemEdit, nav: Nav) {
    val ctx = LocalCtx()
    val d = p.d
    val save: () -> Unit = save@{
        val x = p.d
        if (x.name.isBlank()) { nav.toast(ctx.getString(R.string.need_name)); return@save }
        val old = Repo.data.items.firstOrNull { it.id == x.id }
        if (Repo.data.items.any { o -> o.id != x.id && ctx.itemName(o).trim().equals(x.name.trim(), ignoreCase = true) }) {
            nav.toast(ctx.getString(R.string.name_dup)); return@save }
        fun keep(v: String, def: String?) = v.trim().takeIf { it != def }
        val it = ItemTpl(
            id = x.id ?: uid(), key = old?.key,
            name = keep(x.name, old?.key?.let { ctx.res("it_$it") }),
            label = keep(x.label, old?.let { ctx.defLabel(it) }),
            opts = keep(x.opts, old?.let { o -> ctx.defOpts(o).split(',').map { it.trim() }.joinToString(", ") }),
            km = x.km.toIntOrNull() ?: 0, mo = x.mo.toIntOrNull() ?: 0, eng = x.eng, on = x.on,
        )
        Repo.update { a -> if (old != null) a.copy(items = a.items.map { o -> if (o.id == it.id) it else o }) else a.copy(items = a.items + it) }
        nav.pop()
        if (old == null) p.onCreated?.invoke(it.id)
    }
    PageScaffold(ctx.getString(R.string.edit_item), nav, onSave = save) {
        Field(d.name, { p.d = p.d.copy(name = it) }, ctx.getString(R.string.name))
        Field(d.label, { p.d = p.d.copy(label = it) }, ctx.getString(R.string.field_label), placeholder = ctx.getString(R.string.field_ph))
        Field(d.opts, { p.d = p.d.copy(opts = it) }, ctx.getString(R.string.opts), placeholder = ctx.getString(R.string.opts_ph))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Field(d.km, { s -> p.d = p.d.copy(km = s.filter { it.isDigit() }) }, ctx.getString(R.string.int_km), Modifier.weight(1f), numeric = true, placeholder = "10000")
            Field(d.mo, { s -> p.d = p.d.copy(mo = s.filter { it.isDigit() }) }, ctx.getString(R.string.int_mo), Modifier.weight(1f), numeric = true, placeholder = "12")
        }
        Box1(Modifier.padding(top = 14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(ctx.getString(R.string.remind_on), Modifier.weight(1f)); Switch(d.on, { p.d = p.d.copy(on = it) })
            }
        }
        Label(ctx.getString(R.string.for_eng))
        Box1 {
            ENGINES.forEach { e ->
                Row(Modifier.fillMaxWidth().clickable { p.d = p.d.copy(eng = if (e in p.d.eng) p.d.eng - e else ENGINES.filter { it in p.d.eng || it == e }) },
                    verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(e in d.eng, null); Text(ctx.res(e))
                }
            }
        }
        Text(ctx.getString(R.string.disclaimer), color = pal.mut, fontSize = 13.sp, modifier = Modifier.padding(top = 10.dp))
        SaveBtn(save)
        if (d.id != null) {
            Spacer(Modifier.height(10.dp))
            Btn(ctx.getString(R.string.delete), Modifier.fillMaxWidth(), danger = true) {
                val id = d.id
                Repo.update { a -> a.copy(items = a.items.filter { it.id != id }, visits = a.visits.map { v -> v.copy(items = v.items - id) }) }
                nav.pop()
            }
        }
    }
}

@Composable
fun VisitEditPage(p: Page.VisitEdit, nav: Nav) {
    val ctx = LocalCtx()
    val d = p.d
    val data = Repo.data
    val save: () -> Unit = save@{
        val x = p.d
        if (x.name.isBlank()) { nav.toast(ctx.getString(R.string.need_name)); return@save }
        val old = data.visits.firstOrNull { it.id == x.id }
        val v = VisitTpl(x.id ?: uid(), old?.key, x.name.trim().takeIf { n -> old?.key == null || n != ctx.res("vt_" + old.key) },
            data.items.map { it.id }.filter { it in x.items })
        Repo.update { a -> if (old != null) a.copy(visits = a.visits.map { o -> if (o.id == v.id) v else o }) else a.copy(visits = a.visits + v) }
        nav.pop()
    }
    PageScaffold(ctx.getString(R.string.edit_tpl), nav, onSave = save) {
        Field(d.name, { p.d = p.d.copy(name = it) }, ctx.getString(R.string.name), placeholder = ctx.getString(R.string.title_ph))
        Label(ctx.getString(R.string.in_items))
        Box1 {
            data.items.forEach { i ->
                Row(Modifier.fillMaxWidth().clickable { p.d = p.d.copy(items = if (i.id in p.d.items) p.d.items - i.id else p.d.items + i.id) },
                    verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(i.id in d.items, null); Text(ctx.itemName(i))
                }
            }
        }
        Btn("+ " + ctx.getString(R.string.new_item), Modifier.fillMaxWidth().padding(top = 10.dp)) {
            nav.push(newItemPage { id -> p.d = p.d.copy(items = p.d.items + id) })
        }
        SaveBtn(save)
        if (d.id != null) {
            Spacer(Modifier.height(10.dp))
            Btn(ctx.getString(R.string.delete), Modifier.fillMaxWidth(), danger = true) {
                Repo.update { a -> a.copy(visits = a.visits.filter { it.id != d.id }) }; nav.pop()
            }
        }
    }
}

/* ---------------- about ---------------- */

@Composable
fun AboutPage(nav: Nav) {
    val ctx = LocalCtx()
    val ver = remember { runCatching { ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName }.getOrNull() ?: "" }
    PageScaffold(ctx.getString(R.string.about), nav) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Image(painterResource(R.drawable.robot), AUTHOR, Modifier.size(120.dp).padding(top = 6.dp))
            Text(ctx.getString(R.string.app_name), fontSize = 26.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(top = 6.dp))
            Mut(ctx.getString(R.string.version, ver))
            Text(ctx.getString(R.string.author, AUTHOR), fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 6.dp, bottom = 14.dp))
        }
        Text(ctx.getString(R.string.about_text))
        Spacer(Modifier.height(8.dp))
        ctx.resources.getStringArray(R.array.feats).forEach { Text("•  $it", modifier = Modifier.padding(vertical = 4.dp)) }
        Box(Modifier.fillMaxWidth().padding(top = 12.dp).clip(RoundedCornerShape(14.dp)).background(pal.acc.copy(alpha = .1f))
            .border(1.dp, pal.acc.copy(alpha = .35f), RoundedCornerShape(14.dp)).padding(12.dp)) {
            Text(ctx.getString(R.string.offline), fontSize = 14.sp, textAlign = TextAlign.Start)
        }
    }
}
