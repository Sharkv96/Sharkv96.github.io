package com.gulfstream.myauto

import android.content.Context
import java.text.NumberFormat
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import kotlin.math.max
import kotlin.math.roundToLong

fun num(s: String?): Double = s?.replace(',', '.')?.replace(" ", "")?.replace(" ", "")?.toDoubleOrNull() ?: 0.0

data class Sums(val parts: Double, val labor: Double) {
    val total get() = parts + labor
}

fun Rec.sums() = Sums(lines.sumOf { num(it.price) }, if (mode == "sum") num(laborSum) else lines.sumOf { num(it.labor) })

fun sumByCurrency(list: List<Rec>): List<Pair<String, Sums>> =
    list.groupBy { it.cur }.map { (c, rs) -> c to rs.map { it.sums() }.fold(Sums(0.0, 0.0)) { a, b -> Sums(a.parts + b.parts, a.labor + b.labor) } }

fun carOdo(d: AppData, c: Car): Long = max(c.odo, d.recs.filter { it.carId == c.id }.maxOfOrNull { it.odo } ?: 0L)
fun lastRecOdo(d: AppData, c: Car): Long = d.recs.filter { it.carId == c.id }.maxOfOrNull { it.odo } ?: 0L

/** Interval stored in km, converted to the car's units. */
fun intU(km: Int, c: Car?): Long = if (c?.unit == "mi") (km / 1.609344 / 100).roundToLong() * 100 else km.toLong()

fun recsOf(d: AppData, c: Car) = d.recs.filter { it.carId == c.id }.sortedWith(compareByDescending<Rec> { it.date }.thenByDescending { it.odo })

/* ---------------- names ---------------- */

fun Context.res(name: String): String {
    @Suppress("DiscouragedApi")
    val id = resources.getIdentifier(name, "string", packageName)
    return if (id != 0) getString(id) else name
}

fun Context.itemName(i: ItemTpl?): String = i?.name ?: i?.key?.let { res("it_$it") } ?: ""
fun Context.defLabel(i: ItemTpl): String = when (i.key) {
    "oil" -> res("lb_oil"); "pads" -> res("lb_pads"); "gear" -> res("lb_gear"); "susp" -> res("lb_susp")
    "other" -> res("lb_other"); null -> ""; else -> res("lb_brand")
}
fun Context.itemLabel(i: ItemTpl?): String = if (i == null) "" else i.label ?: defLabel(i)
fun Context.defOpts(i: ItemTpl): String = if (i.key == "pads") res("op_pads") else ""
fun Context.itemOpts(i: ItemTpl?): List<String> =
    (if (i == null) "" else i.opts ?: defOpts(i)).split(',').map { it.trim() }.filter { it.isNotEmpty() }
fun Context.visitName(v: VisitTpl): String = v.name ?: v.key?.let { res("vt_$it") } ?: ""
fun Context.unitName(c: Car?): String = getString(if (c?.unit == "mi") R.string.mi else R.string.km)
fun carName(c: Car?): String = if (c == null) "" else listOf(c.make, c.model, c.year).filter { it.isNotBlank() }.joinToString(" ")
fun Context.lineName(r: Rec, l: Line, d: AppData): String {
    val it = d.item(l.tid)
    val os = itemOpts(it)
    return itemName(it) + (os.getOrNull(l.oi)?.let { " – " + it.lowercase() } ?: "")
}

/** Record title; with a single line that has a variant (front/rear…), the variant is added so the list shows which one. */
fun Context.recTitle(r: Rec, d: AppData): String {
    val l = r.lines.singleOrNull() ?: return r.title
    val v = itemOpts(d.item(l.tid)).getOrNull(l.oi)?.lowercase() ?: return r.title
    if (r.title.isBlank()) return lineName(r, l, d)
    return if (r.title.lowercase().contains(v)) r.title else r.title + " – " + v
}

/* ---------------- formatting ---------------- */

fun Context.locale() = resources.configuration.locales[0]
fun Context.fmtN(n: Long): String = NumberFormat.getIntegerInstance(locale()).format(n)
fun Context.fmtMoney(v: Double, cur: String): String =
    NumberFormat.getNumberInstance(locale()).apply { maximumFractionDigits = 2 }.format(v) + " " + (CUR_SYM[cur] ?: cur)
fun Context.fmtDist(n: Long, c: Car?) = fmtN(n) + " " + unitName(c)
private val DMY = DateTimeFormatter.ofPattern("dd.MM.yyyy")
fun dmy(s: String): String = runCatching { LocalDate.parse(s).format(DMY) }.getOrDefault(s)
fun dmy(d: LocalDate): String = d.format(DMY)
fun fmtQty(s: String): String { val v = num(s); return if (v == v.toLong().toDouble()) v.toLong().toString() else v.toString() }

fun Context.recText(i: ItemTpl, c: Car?): String {
    val k = if (i.km > 0) getString(R.string.every_dist, fmtDist(intU(i.km, c), c)) else ""
    val m = when {
        i.mo <= 0 -> ""
        i.mo == 12 -> getString(R.string.yearly)
        i.mo % 12 == 0 -> resources.getQuantityString(R.plurals.once_years, i.mo / 12, i.mo / 12)
        else -> getString(R.string.once_months, i.mo)
    }
    return when {
        k.isNotEmpty() && m.isNotEmpty() -> "$k ${getString(R.string.word_or)} $m"
        k.isNotEmpty() -> k
        m.isNotEmpty() -> m
        else -> getString(R.string.no_interval)
    }
}

/* ---------------- reminders ---------------- */

enum class St { OVER, SOON, OK, NONE }

data class Rem(
    val item: ItemTpl, val oi: Int?, val name: String, val last: Rec?, val st: St,
    val left: Long?, val due: LocalDate?, val daysLeft: Long?, val frac: Float,
) {
    val key get() = item.id + "|" + (oi ?: -1)
}

fun Context.reminders(d: AppData, c: Car, today: LocalDate = LocalDate.now()): List<Rem> {
    val odo = carOdo(d, c)
    val out = mutableListOf<Rem>()
    for (it in d.items) {
        if (!it.on || (it.km <= 0 && it.mo <= 0) || c.engine !in it.eng) continue
        val os = itemOpts(it)
        val variants: List<Int?> = if (os.isEmpty()) listOf(null) else os.indices.toList()
        for (oi in variants) {
            val name = itemName(it) + (oi?.let { " – " + os[it].lowercase() } ?: "")
            val last = d.recs.filter { r -> r.carId == c.id && r.lines.any { l -> l.tid == it.id && (oi == null || l.oi == oi) } }
                .maxWithOrNull(compareBy<Rec> { r -> r.date }.thenBy { r -> r.odo })
            if (last == null) { out += Rem(it, oi, name, null, St.NONE, null, null, null, 0f); continue }
            var frac = 0f; var over = false; var soon = false
            var left: Long? = null; var due: LocalDate? = null; var daysLeft: Long? = null
            if (it.km > 0) {
                val iv = intU(it.km, c)
                left = last.odo + iv - odo
                frac = max(frac, (odo - last.odo).toFloat() / iv)
                if (left < 0) over = true else if (left <= max(intU(1000, c), iv / 10)) soon = true
            }
            if (it.mo > 0) {
                val from = LocalDate.parse(last.date)
                due = from.plusMonths(it.mo.toLong())
                daysLeft = ChronoUnit.DAYS.between(today, due)
                val total = ChronoUnit.DAYS.between(from, due).coerceAtLeast(1)
                frac = max(frac, ChronoUnit.DAYS.between(from, today).toFloat() / total)
                if (daysLeft < 0) over = true else if (daysLeft <= 30) soon = true
            }
            out += Rem(it, oi, name, last, if (over) St.OVER else if (soon) St.SOON else St.OK, left, due, daysLeft, frac)
        }
    }
    return out.sortedWith(compareBy<Rem> { it.st.ordinal }.thenByDescending { it.frac })
}

fun Context.remLine(r: Rem, c: Car): String {
    if (r.st == St.NONE) return getString(R.string.st_none_long)
    val p = mutableListOf<String>()
    r.left?.let { p += if (it >= 0) getString(R.string.rem_left, fmtDist(it, c)) else getString(R.string.rem_over, fmtDist(-it, c)) }
    r.due?.let { p += if ((r.daysLeft ?: 0) >= 0) getString(R.string.rem_until, dmy(it)) else getString(R.string.rem_due_was, dmy(it)) }
    return p.joinToString(" · ").replaceFirstChar { it.uppercase() }
}

fun Context.stName(s: St) = getString(when (s) { St.OVER -> R.string.st_over; St.SOON -> R.string.st_soon; St.OK -> R.string.st_ok; St.NONE -> R.string.st_none })
