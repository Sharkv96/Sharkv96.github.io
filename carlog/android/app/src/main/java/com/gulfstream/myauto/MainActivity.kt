@file:OptIn(ExperimentalMaterial3Api::class)

package com.gulfstream.myauto

import android.Manifest
import android.app.LocaleManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.LocaleList
import android.provider.CalendarContract
import android.provider.Settings as AndroidSettings
import android.widget.Toast
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeStyle
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect
import dev.chrisbanes.haze.hazeSource
import androidx.core.app.NotificationManagerCompat
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.text.BasicText
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.draw.shadow
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.time.LocalDate
import java.time.ZoneId

class MainActivity : ComponentActivity() {
    /** Car id whose mileage to ask for ("" = the selected car), or null. */
    private val askOdo = mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Repo.init(this)
        Notif.setup(this)
        askOdo.value = odoExtra(intent)
        setContent {
            val theme = Repo.data.s.theme
            val dark = when (theme) { "dark" -> true; "light" -> false; else -> isSystemInDarkTheme() }
            DisposableEffect(dark) {
                val t = android.graphics.Color.TRANSPARENT
                enableEdgeToEdge(SystemBarStyle.auto(t, t) { dark }, SystemBarStyle.auto(t, t) { dark })
                onDispose {}
            }
            AppTheme(dark) { App(askOdo) }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        odoExtra(intent)?.let { askOdo.value = it }
    }

    @Suppress("DEPRECATION")
    private fun odoExtra(i: Intent): String? = when (val v = i.extras?.get("askOdo")) {
        is String -> v
        true -> ""
        else -> null
    }
}

/* ---------------- navigation ---------------- */

data class RecDraft(
    val id: String?, val carId: String, val date: String, val odo: String, val title: String, val place: String,
    val cur: String, val mode: String, val laborSum: String, val lines: List<Line>, val photos: List<String>, val note: String, val vt: String?,
)
data class CarDraft(val id: String?, val make: String, val model: String, val year: String, val engine: String, val unit: String, val odo: String, val photo: String?, val photoSrc: String? = null)
data class ItemDraft(val id: String?, val name: String, val label: String, val opts: String, val km: String, val mo: String, val on: Boolean, val eng: List<String>)
data class VisitDraft(val id: String?, val name: String, val items: List<String>)

sealed interface Page {
    class RecEdit(init: RecDraft) : Page { var d by mutableStateOf(init) }
    class RecView(val id: String) : Page
    class CarEdit(init: CarDraft) : Page { var d by mutableStateOf(init) }
    class ItemEdit(init: ItemDraft, val onCreated: ((String) -> Unit)? = null) : Page { var d by mutableStateOf(init) }
    class VisitEdit(init: VisitDraft) : Page { var d by mutableStateOf(init) }
    object About : Page
    object Diag : Page
    class Print(val carId: String) : Page {
        var year by mutableStateOf("all"); var off by mutableStateOf(setOf<String>()); var o by mutableStateOf(PrintOpts())
    }
}

class Nav(val snack: SnackbarHostState, val scope: CoroutineScope) {
    var tab by mutableStateOf("home")
    val stack = mutableStateListOf<Page>()
    var remSheet by mutableStateOf<String?>(null)
    var odoDialog by mutableStateOf(false)
    var viewer by mutableStateOf<String?>(null)
    var confirm by mutableStateOf<Pair<String, () -> Unit>?>(null)
    var crop by mutableStateOf<CropReq?>(null)
    var intHint by mutableStateOf<String?>(null)

    fun push(p: Page) { stack.add(p) }
    fun pop() { if (stack.isNotEmpty()) stack.removeAt(stack.lastIndex) }
    fun toast(msg: String, action: String? = null, onAction: () -> Unit = {}) {
        scope.launch {
            snack.currentSnackbarData?.dismiss()
            // With an action the bar stays 5 s (Long would be 10 s).
            val timer = if (action != null) scope.launch { kotlinx.coroutines.delay(5000); snack.currentSnackbarData?.dismiss() } else null
            val r = snack.showSnackbar(msg, action, duration = if (action != null) SnackbarDuration.Indefinite else SnackbarDuration.Short)
            timer?.cancel()
            if (r == SnackbarResult.ActionPerformed) onAction()
        }
    }
}

fun newLine(tid: String, oi: Int = 0) = Line(tid, qu = if (tid == "oil" || tid == "gear") "l" else "pcs", oi = oi)

fun newRecDraft(d: AppData, c: Car) = RecDraft(null, c.id, today(), carOdo(d, c).toString(), "", "", d.s.cur, "item", "", emptyList(), emptyList(), "", null)

fun Context.applyVisit(dr: RecDraft, vid: String, d: AppData): RecDraft {
    val prev = d.visits.firstOrNull { it.id == dr.vt }
    var title = if (dr.title.isBlank() || (prev != null && dr.title == visitName(prev))) "" else dr.title
    if (vid == "c") return dr.copy(vt = "c", title = title)
    val v = d.visits.firstOrNull { it.id == vid } ?: return dr
    if (title.isBlank()) title = visitName(v)
    val keep = dr.lines.filter { it.part.isNotBlank() || it.price.isNotBlank() || it.labor.isNotBlank() }
    return dr.copy(vt = vid, title = title, lines = v.items.filter { d.item(it) != null }.map { id -> keep.firstOrNull { it.tid == id } ?: newLine(id) })
}

fun Rec.toDraft() = RecDraft(id, carId, date, odo.toString(), title, place, cur, mode, laborSum, lines, photos, note, "c")

fun Context.addToCalendar(title: String, date: LocalDate) {
    val ms = date.atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()
    val i = Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI)
        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, ms).putExtra(CalendarContract.EXTRA_EVENT_END_TIME, ms + 86_400_000L)
        .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, true).putExtra(CalendarContract.Events.TITLE, title)
    try { startActivity(i) } catch (_: ActivityNotFoundException) { Toast.makeText(this, R.string.no_calendar, Toast.LENGTH_SHORT).show() }
}

fun Context.appLang(): String = getSystemService(LocaleManager::class.java).applicationLocales.let { if (it.isEmpty) "" else it[0].language }
fun Context.setAppLang(tag: String) {
    getSystemService(LocaleManager::class.java).applicationLocales = if (tag.isEmpty()) LocaleList.getEmptyLocaleList() else LocaleList.forLanguageTags(tag)
}

/* ---------------- root ---------------- */

@Composable
fun App(askOdo: MutableState<String?>) {
    val ctx = LocalCtx()
    val snack = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val nav = remember { Nav(snack, scope) }
    val perm = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
    LaunchedEffect(Unit) { if (!Notif.allowed(ctx)) perm.launch(Manifest.permission.POST_NOTIFICATIONS) }
    LaunchedEffect(askOdo.value) {
        val id = askOdo.value ?: return@LaunchedEffect
        if (id.isNotEmpty() && Repo.data.cars.any { it.id == id }) Repo.update { it.copy(carId = id) }
        if (Repo.data.car() != null) { nav.stack.clear(); nav.tab = "home"; nav.odoDialog = true }
        askOdo.value = null
    }
    BackHandler(nav.stack.isNotEmpty()) { nav.pop() }
    BackHandler(nav.stack.isEmpty() && nav.tab != "home") { nav.tab = "home" }

    Box(Modifier.fillMaxSize().background(pal.bg)) {
        val top = nav.stack.lastOrNull()
        if (top == null) Tabs(nav) else key(top) { PageHost(top, nav) }
        SnackbarHost(snack, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = if (top == null) 96.dp else 16.dp))
    }
    if (nav.odoDialog) OdoDialog(nav)
    nav.viewer?.let { PhotoViewer(it) { nav.viewer = null } }
    nav.confirm?.let { (msg, act) ->
        AlertDialog(onDismissRequest = { nav.confirm = null },
            title = { Text(ctx.getString(R.string.sure)) }, text = { Text(msg) },
            confirmButton = { TextButton({ nav.confirm = null; act() }) { Text(ctx.getString(R.string.delete), color = pal.red) } },
            dismissButton = { TextButton({ nav.confirm = null }) { Text(ctx.getString(R.string.cancel)) } })
    }
    nav.intHint?.let { _ ->
        AlertDialog(onDismissRequest = { nav.intHint = null },
            title = { Text(ctx.getString(R.string.int_hint_title)) }, text = { Text(ctx.getString(R.string.int_hint)) },
            confirmButton = { TextButton({ nav.intHint = null; nav.stack.clear(); nav.tab = "templates" }) { Text(ctx.getString(R.string.open_tpls), color = pal.acc) } },
            dismissButton = { TextButton({ nav.intHint = null }) { Text(ctx.getString(R.string.later)) } })
    }
    nav.crop?.let { CropScreen(it, nav) }
}

@Composable
fun Tabs(nav: Nav) {
    val ctx = LocalCtx()
    val d = Repo.data
    val c = d.car()
    val haze = remember { HazeState() }
    Column(Modifier.fillMaxSize()) {
        TopBar(if (nav.tab == "home") ctx.getString(R.string.app_name) else ctx.res("nav_" + nav.tab)) {
            if (nav.tab == "home" || nav.tab == "settings") IconButton({ nav.push(Page.About) }) { Ic(R.drawable.ic_info, ctx.getString(R.string.about)) }
            if (nav.tab == "history" && c != null) IconButton({ nav.push(Page.Print(c.id)) }) { Ic(R.drawable.ic_print, ctx.getString(R.string.print_title)) }
            if (c != null) CarChip(nav, c)
        }
        Box(Modifier.weight(1f)) {
            val pager = rememberPagerState(TABS.indexOfFirst { it.first == nav.tab }.coerceAtLeast(0)) { TABS.size }
            // tab tap -> scroll the pager; swipe -> update the tab
            LaunchedEffect(nav.tab) {
                val i = TABS.indexOfFirst { it.first == nav.tab }
                if (i >= 0 && i != pager.currentPage) pager.animateScrollToPage(i)
            }
            LaunchedEffect(pager.settledPage) {
                val k = TABS[pager.settledPage].first
                if (k != nav.tab) { nav.remSheet = null; nav.tab = k }
            }
            HorizontalPager(pager, Modifier.fillMaxSize().background(pal.bg).hazeSource(haze), key = { TABS[it].first }) { i ->
                val tab = TABS[i].first
                Box(Modifier.fillMaxSize()) {
                    when {
                        c == null && tab != "settings" && tab != "templates" -> StartScreen(nav)
                        tab == "home" -> HomeScreen(nav, c!!)
                        tab == "history" -> HistoryScreen(nav, c!!)
                        tab == "reminders" -> RemindersScreen(nav, c!!)
                        tab == "templates" -> TemplatesScreen(nav)
                        else -> SettingsScreen(nav)
                    }
                }
            }
            if (c != null && (nav.tab == "home" || nav.tab == "history")) {
                FloatingActionButton({ nav.push(Page.RecEdit(ctx.applyVisit(newRecDraft(d, c), d.visits.firstOrNull()?.id ?: "c", d))) },
                    Modifier.align(Alignment.BottomEnd).navigationBarsPadding().padding(end = 16.dp, bottom = 96.dp),
                    shape = RoundedCornerShape(18.dp), containerColor = pal.acc, contentColor = Color.White) {
                    Ic(R.drawable.ic_plus, ctx.getString(R.string.new_rec), size = 28.dp)
                }
            }
            BottomBar(nav, haze, d.s.bar == "glass", Modifier.align(Alignment.BottomCenter))
        }
    }
}

val TABS = listOf("home" to R.drawable.ic_home, "history" to R.drawable.ic_history, "reminders" to R.drawable.ic_bell,
    "templates" to R.drawable.ic_tools, "settings" to R.drawable.ic_settings)

/** Floating rounded bar; in "glass" mode it blurs the content scrolling under it. */
@Composable
fun BottomBar(nav: Nav, haze: HazeState, glass: Boolean, modifier: Modifier) {
    val ctx = LocalCtx()
    val shape = RoundedCornerShape(30.dp)
    val surface = if (glass) Modifier.hazeEffect(haze, HazeStyle(backgroundColor = pal.bg, tint = HazeTint(pal.sf.copy(alpha = .55f)), blurRadius = 22.dp))
        else Modifier.background(pal.sf)
    Row(modifier.navigationBarsPadding().padding(horizontal = 12.dp, vertical = 10.dp).fillMaxWidth().height(66.dp)
        .shadow(10.dp, shape, ambientColor = Color.Black.copy(alpha = .3f), spotColor = Color.Black.copy(alpha = .3f))
        .clip(shape).then(surface).border(1.dp, pal.line.copy(alpha = if (glass) .7f else 1f), shape).padding(horizontal = 2.dp),
        verticalAlignment = Alignment.CenterVertically) {
        TABS.forEach { (k, ic) ->
            val sel = nav.tab == k
            Column(Modifier.weight(1f).fillMaxHeight().padding(vertical = 6.dp).clip(RoundedCornerShape(22.dp))
                .background(if (sel) pal.acc.copy(alpha = .16f) else Color.Transparent)
                .clickable { nav.remSheet = null; nav.tab = k },
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                Ic(ic, null, tint = if (sel) pal.acc else pal.mut, size = 22.dp)
                BasicText(ctx.res("nav_$k"), Modifier.padding(horizontal = 2.dp), maxLines = 1,
                    style = TextStyle(fontWeight = if (sel) FontWeight.Bold else FontWeight.SemiBold, color = if (sel) pal.ink else pal.mut, lineHeight = 12.sp),
                    autoSize = TextAutoSize.StepBased(minFontSize = 5.5.sp, maxFontSize = 10.5.sp, stepSize = 0.25.sp))
            }
        }
    }
}

@Composable
fun CarChip(nav: Nav, c: Car) {
    val ctx = LocalCtx()
    var open by remember { mutableStateOf(false) }
    Box {
        Surface(onClick = { open = true }, shape = CircleShape, color = pal.sf, border = BorderStroke(1.dp, pal.line)) {
            Row(Modifier.padding(horizontal = 14.dp, vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(listOf(c.make, c.model).filter { it.isNotBlank() }.joinToString(" "), fontWeight = FontWeight.Bold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.widthIn(max = (LocalConfiguration.current.screenWidthDp * 0.3f).coerceAtMost(150f).dp))
                Spacer(Modifier.width(4.dp)); Ic(R.drawable.ic_down, null, size = 16.dp)
            }
        }
        DropdownMenu(open, { open = false }) {
            Repo.data.cars.forEach { car ->
                DropdownMenuItem(text = { Text(carName(car), fontWeight = if (car.id == c.id) FontWeight.Bold else FontWeight.Normal) },
                    onClick = { open = false; Repo.update { it.copy(carId = car.id) } })
            }
            HorizontalDivider()
            DropdownMenuItem(text = { Text("+ " + ctx.getString(R.string.add_car)) }, onClick = { open = false; nav.push(carEditPage(null)) })
        }
    }
}

fun carEditPage(c: Car?) = Page.CarEdit(
    if (c == null) CarDraft(null, "", "", "", "petrol", "km", "", null)
    else CarDraft(c.id, c.make, c.model, c.year, c.engine, c.unit, c.odo.toString(), c.photo, c.photoSrc))

@Composable
fun StartScreen(nav: Nav) {
    val ctx = LocalCtx()
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(ctx.getString(R.string.start), fontSize = 18.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(16.dp))
        Btn(ctx.getString(R.string.add_car), accent = true) { nav.push(carEditPage(null)) }
    }
}

/* ---------------- home ---------------- */

@Composable
fun HomeScreen(nav: Nav, c: Car) {
    val ctx = LocalCtx()
    val d = Repo.data
    val rems = remember(d, c) { ctx.reminders(d, c) }
    val recs = remember(d, c) { recsOf(d, c) }
    val year = LocalDate.now().year.toString()
    val urgent = rems.take(4) // already sorted: overdue, soon, ok, no data
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = barSpace())) {
        item { OdoCard(nav, c) }
        item { H2(ctx.getString(R.string.remind)) }
        if (urgent.isEmpty()) item { Mut(ctx.getString(R.string.all_ok)) }
        items(urgent, key = { it.key }) { r -> RemCard(nav, r, c) }
        item {
            TextButton({ nav.remSheet = null; nav.tab = "reminders" }, contentPadding = PaddingValues(horizontal = 4.dp)) {
                Text(ctx.getString(R.string.all_rem) + "  ›", color = pal.acc, fontWeight = FontWeight.Bold) }
        }
        item { H2(ctx.getString(R.string.spent_year, year)) }
        item { recs.filter { it.date.startsWith(year) }.let { y -> if (y.isEmpty()) Mut(ctx.getString(R.string.no_year_recs)) else MoneyCards(y) } }
    }
    RemSheet(nav, c)
}

@Composable
fun RemCard(nav: Nav, r: Rem, c: Car) {
    val ctx = LocalCtx()
    Box1(Modifier.padding(bottom = 8.dp), onClick = { nav.remSheet = r.key }) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(r.name, fontWeight = FontWeight.Bold, fontSize = 16.sp, modifier = Modifier.weight(1f)); StChip(r.st)
        }
        if (r.st != St.NONE) Meter(r.frac, stColor(pal, r.st)) else Spacer(Modifier.height(6.dp))
        Mut(ctx.remLine(r, c))
        Mut(ctx.getString(R.string.recommend, ctx.recText(r.item, c)))
    }
}

@Composable
fun RemindersScreen(nav: Nav, c: Car) {
    val ctx = LocalCtx()
    val d = Repo.data
    val rems = remember(d, c) { ctx.reminders(d, c) }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = barSpace())) {
        items(rems, key = { it.key }) { r -> RemCard(nav, r, c) }
        item { Text(ctx.getString(R.string.disclaimer), color = pal.mut, fontSize = 13.sp, modifier = Modifier.padding(4.dp)) }
    }
    RemSheet(nav, c)
}

/** Room at the end of a tab's list so its last item can scroll above the floating bar and the + button. */
@Composable
fun barSpace() = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding() + 170.dp

@Composable
fun OdoCard(nav: Nav, c: Car) {
    val ctx = LocalCtx()
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) nav.pickAndCrop(ctx, uri) { ph, src ->
            Repo.update { d -> d.copy(cars = d.cars.map { if (it.id == c.id) it.copy(photo = ph, photoSrc = src) else it }) }
        }
    }
    var menu by remember { mutableStateOf(false) }
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(pal.sf).border(1.dp, pal.line, RoundedCornerShape(22.dp)).padding(18.dp)) {
        Column {
            Mut(ctx.getString(R.string.odo), 13)
            // Room on the right for the photo circle; the number shrinks rather than running under it.
            Row(Modifier.padding(end = 78.dp), verticalAlignment = Alignment.Bottom) {
                BasicText(ctx.fmtN(carOdo(Repo.data, c)), Modifier.weight(1f, fill = false), maxLines = 1,
                    style = TextStyle(fontWeight = FontWeight.ExtraBold, color = pal.ink, lineHeight = 48.sp),
                    autoSize = TextAutoSize.StepBased(minFontSize = 24.sp, maxFontSize = 44.sp, stepSize = 1.sp))
                Text(" " + ctx.unitName(c), fontSize = 20.sp, color = pal.mut, fontWeight = FontWeight.Bold, maxLines = 1, modifier = Modifier.padding(bottom = 6.dp))
            }
            // The button moves under the date when both do not fit on one line.
            FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.SpaceBetween,
                verticalArrangement = Arrangement.spacedBy(8.dp), itemVerticalAlignment = Alignment.CenterVertically) {
                Mut(ctx.getString(R.string.updated, dmy(c.odoDate)), 13)
                Btn(ctx.getString(R.string.upd_odo), accent = true) { nav.odoDialog = true }
            }
        }
        Box(Modifier.align(Alignment.TopEnd).size(70.dp).clip(CircleShape).background(pal.sf2).border(2.dp, pal.acc, CircleShape)
            .semantics { contentDescription = ctx.getString(R.string.car_photo) }
            .clickable { if (c.photo != null) menu = true else pick.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) },
            contentAlignment = Alignment.Center) {
            val ph = c.photo
            DropdownMenu(menu, { menu = false }) {
                DropdownMenuItem(text = { Text(ctx.getString(R.string.adjust_photo)) }, onClick = {
                    menu = false
                    val src = c.photoSrc ?: ph ?: return@DropdownMenuItem
                    nav.crop = CropReq(src) { n -> Repo.update { d -> d.copy(cars = d.cars.map { if (it.id == c.id) it.copy(photo = n, photoSrc = src) else it }) } }
                })
                DropdownMenuItem(text = { Text(ctx.getString(R.string.change_photo)) }, onClick = {
                    menu = false; pick.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) })
            }
            if (ph != null) PhotoImg(ph, Modifier.fillMaxSize().clip(CircleShape), 300)
            else Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Ic(R.drawable.ic_camera, ctx.getString(R.string.car_photo), tint = pal.mut)
                Text(ctx.getString(R.string.photo_short), fontSize = 11.sp, color = pal.mut, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
fun RecRow(nav: Nav, r: Rec, c: Car) {
    val ctx = LocalCtx()
    val names = r.lines.joinToString(", ") { ctx.itemName(Repo.data.item(it.tid)) }.trim(',', ' ')
    val sm = r.sums()
    Box1(Modifier.padding(bottom = 8.dp), onClick = { nav.push(Page.RecView(r.id)) }) {
        Row { Text(ctx.recTitle(r, Repo.data).ifBlank { names }, fontWeight = FontWeight.Bold, fontSize = 16.sp, modifier = Modifier.weight(1f))
            Text(ctx.fmtMoney(sm.total, r.cur), fontWeight = FontWeight.ExtraBold) }
        Text(dmy(r.date) + " · " + ctx.fmtDist(r.odo, c) + if (r.photos.isNotEmpty()) " · " + r.photos.size + " " + ctx.getString(R.string.photos).lowercase() else "",
            color = pal.meta, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
        Mut(ctx.getString(R.string.parts) + " " + ctx.fmtMoney(sm.parts, r.cur) + " · " + ctx.getString(R.string.labor) + " " + ctx.fmtMoney(sm.labor, r.cur))
        if (r.note.isNotBlank()) Text(r.note, color = pal.mut, fontSize = 14.sp, fontStyle = FontStyle.Italic, maxLines = 2, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
fun RemSheet(nav: Nav, c: Car) {
    val ctx = LocalCtx()
    val key = nav.remSheet ?: return
    val r = ctx.reminders(Repo.data, c).firstOrNull { it.key == key } ?: return
    ModalBottomSheet(onDismissRequest = { nav.remSheet = null }, containerColor = pal.sf) {
        Column(Modifier.padding(horizontal = 16.dp).padding(bottom = 24.dp).navigationBarsPadding()) {
            Row(verticalAlignment = Alignment.CenterVertically) { Text(r.name, fontSize = 19.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.weight(1f)); StChip(r.st) }
            Spacer(Modifier.height(12.dp))
            KV(ctx.getString(R.string.recommend_lbl), ctx.recText(r.item, c))
            r.last?.let { last ->
                KV(ctx.getString(R.string.last_done), dmy(last.date) + " · " + ctx.fmtDist(last.odo, c))
                val nxt = listOfNotNull(if (r.item.km > 0) ctx.fmtDist(last.odo + intU(r.item.km, c), c) else null, r.due?.let { dmy(it) })
                KV(ctx.getString(R.string.next), nxt.joinToString(" " + ctx.getString(R.string.word_or) + " "))
                Spacer(Modifier.height(6.dp)); Mut(ctx.remLine(r, c))
            }
            Row(Modifier.padding(top = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                r.due?.let { due -> Btn(ctx.getString(R.string.to_cal), Modifier.weight(1f)) { ctx.addToCalendar("${r.name} – ${carName(c)}", due) } }
                Btn(ctx.getString(if (r.last != null) R.string.log_it else R.string.log_first), Modifier.weight(1f), accent = true) {
                    nav.remSheet = null
                    nav.push(Page.RecEdit(newRecDraft(Repo.data, c).copy(vt = "c", title = ctx.itemName(r.item), lines = listOf(newLine(r.item.id, r.oi ?: 0)))))
                }
            }
        }
    }
}

@Composable
fun KV(k: String, v: String) = Row(Modifier.fillMaxWidth().padding(vertical = 3.dp)) {
    Text(k, color = pal.mut, modifier = Modifier.padding(end = 12.dp)); Text(v, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f), textAlign = androidx.compose.ui.text.style.TextAlign.End)
}

@Composable
fun OdoDialog(nav: Nav) {
    val ctx = LocalCtx()
    val c = Repo.data.car() ?: run { nav.odoDialog = false; return }
    var tv by remember { carOdo(Repo.data, c).toString().let { mutableStateOf(TextFieldValue(it, TextRange(0, it.length))) } }
    val focus = remember { FocusRequester() }
    LaunchedEffect(Unit) { focus.requestFocus() }
    AlertDialog(onDismissRequest = { nav.odoDialog = false }, title = { Text(ctx.getString(R.string.upd_odo)) },
        text = { Column {
            Mut(carName(c))
            OutlinedTextField(tv, { t -> tv = t.copy(text = t.text.filter { it.isDigit() }.take(8)) },
                Modifier.fillMaxWidth().padding(top = 10.dp).focusRequester(focus),
                label = { Text(ctx.getString(R.string.odo) + ", " + ctx.unitName(c)) }, singleLine = true,
                textStyle = LocalTextStyle.current.copy(fontSize = 34.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center),
                visualTransformation = DigitGroups,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(14.dp))
        } },
        confirmButton = { TextButton({
            val n = tv.text.toLongOrNull()
            if (n == null || n < lastRecOdo(Repo.data, c)) { nav.toast(ctx.getString(R.string.odo_less)); return@TextButton }
            Repo.update { d -> d.copy(cars = d.cars.map { if (it.id == c.id) it.copy(odo = n, odoDate = today()) else it }, s = d.s.copy(odoAsk = d.s.odoAsk - c.id)) }
            NotificationManagerCompat.from(ctx).cancel(Notif.odoId(c))
            nav.odoDialog = false
        }) { Text(ctx.getString(R.string.save)) } },
        dismissButton = { TextButton({ nav.odoDialog = false }) { Text(ctx.getString(R.string.cancel)) } })
}

/** Shows 112193 as "112 193" while the stored text stays digits only. */
object DigitGroups : VisualTransformation {
    override fun filter(text: AnnotatedString): TransformedText {
        val n = text.length
        val sb = StringBuilder()
        for (i in 0 until n) { if (i > 0 && (n - i) % 3 == 0) sb.append('\u00A0'); sb.append(text[i]) }
        fun o2t(o: Int) = o + (1..minOf(o, n - 1)).count { (n - it) % 3 == 0 }
        val map = object : OffsetMapping {
            override fun originalToTransformed(offset: Int) = o2t(offset)
            override fun transformedToOriginal(offset: Int) = (0..n).last { o2t(it) <= offset }
        }
        return TransformedText(AnnotatedString(sb.toString()), map)
    }
}

@Composable
fun PhotoViewer(name: String, close: () -> Unit) {
    Dialog(close, DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().background(Color.Black).clickable(onClick = close)) {
            PhotoImg(name, Modifier.fillMaxSize(), 2400, ContentScale.Fit)
            IconButton(close, Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(8.dp)) { Ic(R.drawable.ic_close, null, tint = Color.White) }
        }
    }
}

/* ---------------- history ---------------- */

@Composable
fun HistoryScreen(nav: Nav, c: Car) {
    val ctx = LocalCtx()
    val d = Repo.data
    var q by rememberSaveable { mutableStateOf("") }
    var yr by rememberSaveable { mutableStateOf("all") }
    var newFirst by rememberSaveable { mutableStateOf(true) }
    val all = remember(d, c, newFirst) { recsOf(d, c).let { if (newFirst) it else it.reversed() } }
    val years = all.map { it.date.take(4) }.distinct()
    val ql = q.trim().lowercase()
    val list = all.filter { r ->
        (yr == "all" || r.date.startsWith(yr)) && (ql.isEmpty() ||
            (listOf(r.title, r.place, r.note) + r.lines.flatMap { listOf(it.part, ctx.itemName(d.item(it.tid))) }).joinToString(" ").lowercase().contains(ql))
    }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = barSpace())) {
        item {
            Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(q, { q = it }, Modifier.weight(1f).height(56.dp), singleLine = true, shape = RoundedCornerShape(12.dp),
                    placeholder = { Text(ctx.getString(R.string.search), color = pal.mut) })
                Surface(onClick = { newFirst = !newFirst }, Modifier.height(56.dp), shape = RoundedCornerShape(12.dp),
                    color = pal.sf, border = BorderStroke(1.dp, pal.line)) {
                    Row(Modifier.padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(if (newFirst) "↓" else "↑", color = pal.acc, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                        Spacer(Modifier.width(6.dp))
                        Text(ctx.getString(if (newFirst) R.string.sort_new else R.string.sort_old), fontWeight = FontWeight.SemiBold, fontSize = 13.sp, lineHeight = 15.sp,
                            modifier = Modifier.widthIn(max = 78.dp))
                    }
                }
            }
        }
        item {
            Box(Modifier.padding(vertical = 10.dp)) {
                Chips { (listOf("all") + years).forEach { y -> Chip(if (y == "all") ctx.getString(R.string.all) else y, yr == y) { yr = y } } }
            }
        }
        item { Box(Modifier.padding(bottom = 12.dp)) { MoneyCards(list) } }
        if (list.isEmpty()) item { Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) { Mut(ctx.getString(if (all.isEmpty()) R.string.no_recs else R.string.nothing)) } }
        items(list, key = { it.id }) { RecRow(nav, it, c) }
    }
}

/* ---------------- templates ---------------- */

@Composable
fun TemplatesScreen(nav: Nav) {
    val ctx = LocalCtx()
    val d = Repo.data
    val c = d.car()
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = barSpace())) {
        item { H2(ctx.getString(R.string.visit_tpls), 6.dp) }
        items(d.visits, key = { "v" + it.id }) { v ->
            Box1(Modifier.padding(bottom = 8.dp), onClick = { nav.push(Page.VisitEdit(VisitDraft(v.id, ctx.visitName(v), v.items))) }) {
                Text(ctx.visitName(v), fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Mut(v.items.mapNotNull { d.item(it) }.joinToString(", ") { ctx.itemName(it) }.ifBlank { ctx.getString(R.string.items0) })
            }
        }
        item { Btn("+ " + ctx.getString(R.string.new_tpl), Modifier.fillMaxWidth()) { nav.push(Page.VisitEdit(VisitDraft(null, "", emptyList()))) } }
        item { H2(ctx.getString(R.string.item_tpls)) }
        item { Text(ctx.getString(R.string.disclaimer), color = pal.mut, fontSize = 13.sp, modifier = Modifier.padding(bottom = 10.dp)) }
        items(d.items, key = { "i" + it.id }) { i ->
            Box1(Modifier.padding(bottom = 8.dp), onClick = { nav.push(itemEditPage(ctx, i)) }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(ctx.itemName(i), fontWeight = FontWeight.Bold, fontSize = 16.sp, modifier = Modifier.weight(1f))
                    if (!i.on || (i.km <= 0 && i.mo <= 0)) Text(ctx.getString(R.string.off), color = pal.mut, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
                Mut(ctx.recText(i, c))
            }
        }
        item { Btn("+ " + ctx.getString(R.string.new_item), Modifier.fillMaxWidth()) {
            nav.push(newItemPage()) } }
    }
}

fun newItemPage(onCreated: ((String) -> Unit)? = null) = Page.ItemEdit(ItemDraft(null, "", "", "", "", "", true, ENGINES), onCreated)

fun itemEditPage(ctx: Context, i: ItemTpl) = Page.ItemEdit(ItemDraft(i.id, ctx.itemName(i), ctx.itemLabel(i), ctx.itemOpts(i).joinToString(", "),
    if (i.km > 0) i.km.toString() else "", if (i.mo > 0) i.mo.toString() else "", i.on, i.eng))

/* ---------------- settings ---------------- */

@Composable
fun SettingsScreen(nav: Nav) {
    val ctx = LocalCtx()
    val d = Repo.data
    var pending by remember { mutableStateOf<Pair<AppData, File>?>(null) }
    val exp = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { uri ->
        if (uri != null) nav.scope.launch {
            val ok = withContext(Dispatchers.IO) { Backup.export(ctx, uri) }
            nav.toast(ctx.getString(if (ok) R.string.export_ok else R.string.failed))
        }
    }
    val imp = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) nav.scope.launch {
            val r = withContext(Dispatchers.IO) { Backup.read(ctx, uri) }
            if (r == null) nav.toast(ctx.getString(R.string.import_bad)) else pending = r
        }
    }
    val lang = remember { ctx.appLang() }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(bottom = barSpace())) {
        H2(ctx.getString(R.string.lang), 6.dp)
        Chips { listOf("" to ctx.getString(R.string.lang_system), "ru" to "Русский", "uk" to "Українська", "en" to "English").forEach { (k, l) ->
            Chip(l, lang == k) { ctx.setAppLang(k) } } }
        H2(ctx.getString(R.string.theme))
        Seg(listOf("system" to ctx.getString(R.string.th_sys), "light" to ctx.getString(R.string.th_light), "dark" to ctx.getString(R.string.th_dark)), d.s.theme) { t ->
            Repo.update { it.copy(s = it.s.copy(theme = t)) } }
        H2(ctx.getString(R.string.bar))
        Seg(listOf("glass" to ctx.getString(R.string.bar_glass), "solid" to ctx.getString(R.string.bar_solid)), d.s.bar) { b ->
            Repo.update { it.copy(s = it.s.copy(bar = b)) } }
        H2(ctx.getString(R.string.def_cur))
        Seg(CURRENCIES.map { it to "${CUR_SYM[it]} $it" }, d.s.cur) { cur -> Repo.update { it.copy(s = it.s.copy(cur = cur)) } }
        H2(ctx.getString(R.string.cars))
        d.cars.forEach { c ->
            Box1(Modifier.padding(bottom = 8.dp), onClick = { nav.push(carEditPage(c)) }) {
                Text(carName(c), fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Mut(ctx.res(c.engine) + " · " + ctx.fmtDist(carOdo(d, c), c))
            }
        }
        Btn("+ " + ctx.getString(R.string.add_car), Modifier.fillMaxWidth()) { nav.push(carEditPage(null)) }
        H2(ctx.getString(R.string.notif))
        Box1 {
            Text(ctx.getString(R.string.ask_odo), fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(8.dp))
            Chips { listOf("off", "w1", "w2", "m1").forEach { k -> Chip(ctx.res(k), d.s.ask == k) { Repo.update { it.copy(s = it.s.copy(ask = k, odoAsk = emptyMap())) } } } }
            Text(ctx.getString(R.string.ask_note), color = pal.mut, fontSize = 13.sp, modifier = Modifier.padding(top = 6.dp))
            Row(Modifier.fillMaxWidth().padding(top = 10.dp).clip(RoundedCornerShape(10.dp)).clickable {
                android.app.TimePickerDialog(ctx, { _, h, m ->
                    Repo.update { it.copy(s = it.s.copy(time = h * 60 + m)) }
                    Notif.schedule(ctx, replace = true)
                }, d.s.time / 60, d.s.time % 60, true).show()
            }.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(ctx.getString(R.string.notif_time), Modifier.weight(1f))
                Text("%02d:%02d".format(d.s.time / 60, d.s.time % 60), color = pal.acc, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
            }
            Text(ctx.getString(R.string.notif_time_note), color = pal.mut, fontSize = 13.sp)
            Row(Modifier.fillMaxWidth().padding(top = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(ctx.getString(R.string.push_rem), Modifier.weight(1f))
                Switch(d.s.push, { p -> Repo.update { it.copy(s = it.s.copy(push = p)) } })
            }
        }
        if (!Notif.allowed(ctx)) {
            Box1(Modifier.padding(top = 8.dp)) {
                Text(ctx.getString(R.string.notif_denied), fontSize = 14.sp)
                TextButton({ ctx.startActivity(Intent(AndroidSettings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(AndroidSettings.EXTRA_APP_PACKAGE, ctx.packageName)) }) {
                    Text(ctx.getString(R.string.open_settings), color = pal.acc) }
            }
        }
        Btn(ctx.getString(R.string.diag) + "  ›", Modifier.fillMaxWidth().padding(top = 8.dp)) { nav.push(Page.Diag) }
        H2(ctx.getString(R.string.backup))
        Mut(ctx.getString(R.string.backup_note))
        Row(Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(ctx.getString(R.string.export), Modifier.weight(1f)) { exp.launch("MyAuto-${today()}.zip") }
            Btn(ctx.getString(R.string.import_btn), Modifier.weight(1f)) { imp.launch(arrayOf("application/zip", "application/octet-stream", "*/*")) }
        }
        Spacer(Modifier.height(26.dp))
        Btn(ctx.getString(R.string.clear_all), Modifier.fillMaxWidth(), danger = true) {
            nav.confirm = ctx.getString(R.string.clear_msg) to {
                Repo.replace(AppData(s = Settings(cur = d.s.cur, theme = d.s.theme, lastAsk = System.currentTimeMillis())))
                Repo.photoDir.listFiles()?.forEach { it.delete() }
            }
        }
    }
    pending?.let { (data, dir) ->
        AlertDialog(onDismissRequest = { pending = null; dir.deleteRecursively() },
            title = { Text(ctx.getString(R.string.import_btn)) }, text = { Text(ctx.getString(R.string.import_confirm)) },
            confirmButton = { TextButton({ pending = null; Backup.apply(data, dir); nav.toast(ctx.getString(R.string.import_ok)) }) { Text(ctx.getString(R.string.replace)) } },
            dismissButton = { TextButton({ pending = null; dir.deleteRecursively() }) { Text(ctx.getString(R.string.cancel)) } })
    }
}
