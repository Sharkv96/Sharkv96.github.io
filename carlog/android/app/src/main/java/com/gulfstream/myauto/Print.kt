package com.gulfstream.myauto

import android.annotation.SuppressLint
import android.content.Context
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.foundation.selection.toggleable
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.LocalDate

/** What goes on the printed sheet. */
data class PrintOpts(
    val price: Boolean = true, val part: Boolean = true, val place: Boolean = true,
    val note: Boolean = true, val tot: Boolean = true,
)

private fun esc(s: String) = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;")

/** Service history of one car as an A4 HTML page; [list] is printed in the given order. */
fun Context.historyHtml(d: AppData, c: Car, list: List<Rec>, o: PrintOpts, yearLabel: String, today: LocalDate = LocalDate.now()): String {
    val pr = o.price
    val g = { id: Int -> esc(getString(id)) }
    val rows = list.joinToString("") { r ->
        val s = r.sums()
        val one = r.lines.size == 1
        val names = r.lines.joinToString(", ") { lineName(r, it, d) }
        val lines = r.lines.joinToString("") { l ->
            val rest = listOfNotNull(
                l.part.trim().takeIf { o.part && it.isNotEmpty() }?.let(::esc),
                if (num(l.qty) > 0) fmtQty(l.qty) + " " + g(if (l.qu == "l") R.string.ltr else R.string.pcs) else null,
            ).joinToString(" · ")
            val first = if (one) "" else esc(lineName(r, l, d))
            val price = if (pr && !one && num(l.price) > 0) "<span>${esc(fmtMoney(num(l.price), r.cur))}</span>" else ""
            if (first.isEmpty() && rest.isEmpty() && price.isEmpty()) ""
            else "<div class=\"l\"><span>$first${if (first.isNotEmpty() && rest.isNotEmpty()) " · " else ""}<span class=\"p\">$rest</span></span>$price</div>"
        }
        val place = if (o.place && r.place.isNotBlank()) "<div class=\"meta\">${esc(r.place)}</div>" else ""
        val note = if (o.note && r.note.isNotBlank()) "<div class=\"note\">${esc(r.note)}</div>" else ""
        val money = if (pr) "<td class=\"n\">${esc(fmtMoney(s.parts, r.cur))}</td><td class=\"n\">${esc(fmtMoney(s.labor, r.cur))}</td><td class=\"n sum\">${esc(fmtMoney(s.total, r.cur))}</td>" else ""
        "<tr><td class=\"d\"><b>${dmy(r.date)}</b><span>${esc(fmtDist(r.odo, c))}</span></td>" +
            "<td><div class=\"t\">${esc(recTitle(r, d).ifBlank { names })}</div>$lines$place$note</td>$money</tr>"
    }
    val tot = if (pr && o.tot && list.isNotEmpty()) "<div class=\"tot\">" + sumByCurrency(list).joinToString("") { (cur, s) ->
        "<div><div class=\"k\">${g(R.string.total)}, $cur</div><div class=\"big\">${esc(fmtMoney(s.total, cur))}</div>" +
            "<div class=\"k\">${g(R.string.parts)} ${esc(fmtMoney(s.parts, cur))} · ${g(R.string.labor)} ${esc(fmtMoney(s.labor, cur))}</div></div>"
    } + "</div>" else ""
    val dates = list.map { it.date }.sorted()
    val period = esc(yearLabel) + if (dates.isEmpty()) "" else ", " + esc(getString(R.string.from_to, dmy(dates.first()), dmy(dates.last())))
    val head = if (pr) "<th class=\"n\">${g(R.string.parts)}</th><th class=\"n\">${g(R.string.labor)}</th><th class=\"n\">${g(R.string.col_sum)}</th>" else ""
    val body = if (list.isEmpty()) "<div class=\"empty\">${g(R.string.none_sel)}</div>" else
        "<table><thead><tr><th>${g(R.string.col_date)}</th><th>${g(R.string.col_work)}</th>$head</tr></thead><tbody>$rows</tbody></table>$tot"
    val kv = { k: Int, v: String -> "<div><div class=\"k\">${g(k)}</div><div class=\"v\">${esc(v)}</div></div>" }
    return """<!DOCTYPE html><html lang="${locale().language}"><head><meta charset="utf-8"><title>${g(R.string.pdf_title)}</title><style>$PRINT_CSS</style></head><body>
<div class="hd"><div><div class="app">My Auto</div><h1>${g(R.string.pdf_title)}</h1></div><div class="gen">${esc(getString(R.string.created, dmy(today)))}<br>${esc(getString(R.string.period_v, ""))}$period</div></div>
<div class="car">${kv(R.string.car, carName(c))}${kv(R.string.engine, res(c.engine))}${kv(R.string.odo, fmtDist(carOdo(d, c), c))}${kv(R.string.recs_n, list.size.toString())}</div>
$body
<div class="foot">My Auto · ${esc(getString(R.string.author, AUTHOR))}</div>
</body></html>"""
}

const val AUTHOR = "Volodymyr Dyachenko"

private const val PRINT_CSS = """
@page{size:A4;margin:14mm 12mm 16mm 12mm}
*{box-sizing:border-box}
body{margin:0;font-family:Roboto,"Noto Sans",sans-serif;font-size:9.5pt;line-height:1.4;color:#16181d}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #ff5a1f;padding-bottom:8px}
.hd h1{font-size:17pt;margin:0;font-weight:800}
.app{color:#ff5a1f;font-weight:800;font-size:10pt}
.gen{color:#6b7280;font-size:8.5pt;text-align:right}
.car{display:flex;flex-wrap:wrap;gap:4px 24px;margin:10px 0 12px}
.k{color:#6b7280;font-size:8pt}.v{font-weight:700;font-size:10.5pt}
table{width:100%;border-collapse:collapse}
th{white-space:nowrap;text-align:left;font-size:8pt;color:#6b7280;font-weight:600;border-bottom:1px solid #d6d9de;padding:4px 6px}
.n{text-align:right;white-space:nowrap}
tr{break-inside:avoid;page-break-inside:avoid}
td{padding:7px 6px;vertical-align:top;border-bottom:1px solid #e6e8eb}
td.d{white-space:nowrap;width:22mm}td.d b{display:block}td.d span{color:#a4532e;font-weight:600}
.t{font-weight:700;font-size:10pt;margin-bottom:2px}
.l{display:flex;justify-content:space-between;gap:10px}.p{color:#6b7280}
.meta{color:#6b7280;font-size:8.5pt;margin-top:3px}
.note{font-style:italic;color:#4b5563;font-size:8.5pt;margin-top:2px}
.sum{font-weight:800}
.tot{margin-top:12px;display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;break-inside:avoid;page-break-inside:avoid}
.tot>div{border:1px solid #d6d9de;border-radius:8px;padding:8px 12px;min-width:52mm}
.big{font-size:13pt;font-weight:800}
.empty{color:#6b7280;padding:30px 0;text-align:center}
.foot{color:#9ca3af;font-size:7.5pt;margin-top:14px;text-align:center}
"""

/** Keeps the WebView alive until the print framework has taken its adapter. */
private object PrintHolder { var web: WebView? = null }

/** Opens the system print dialog (printer or "Save as PDF") for [html]. Needs an Activity context. */
@SuppressLint("SetJavaScriptEnabled")
fun Context.printHtml(html: String, job: String) {
    val wv = WebView(this)
    wv.webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView, url: String?) {
            if (PrintHolder.web !== view) return
            PrintHolder.web = null
            val attrs = PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()
            getSystemService(PrintManager::class.java).print(job, view.createPrintDocumentAdapter(job), attrs)
        }
    }
    PrintHolder.web = wv
    wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
}

/* ---------------- screen ---------------- */

@Composable
fun PrintPage(p: Page.Print, nav: Nav) {
    val ctx = LocalCtx()
    val d = Repo.data
    val c = d.cars.firstOrNull { it.id == p.carId } ?: run { PageScaffold("", nav) {}; return }
    val all = recsOf(d, c) // newest first
    val years = all.map { it.date.take(4) }.distinct()
    val vis = all.filter { p.year == "all" || it.date.startsWith(p.year) }
    val chosen = vis.filter { it.id !in p.off }
    val o = p.o
    PageScaffold(ctx.getString(R.string.print_title), nav) {
        H2(ctx.getString(R.string.period), top = 8.dp)
        Chips { (listOf("all") + years).forEach { y -> Chip(if (y == "all") ctx.getString(R.string.all) else y, p.year == y) { p.year = y } } }
        H2(ctx.getString(R.string.p_recs))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(ctx.getString(R.string.check_all), Modifier.weight(1f)) { p.off = p.off - vis.map { it.id }.toSet() }
            Btn(ctx.getString(R.string.uncheck_all), Modifier.weight(1f)) { p.off = p.off + vis.map { it.id } }
        }
        if (vis.isEmpty()) Mut(ctx.getString(R.string.no_recs))
        vis.forEach { r ->
            val on = r.id !in p.off
            Row(Modifier.fillMaxWidth().toggleable(on, role = Role.Checkbox) { p.off = if (it) p.off - r.id else p.off + r.id }.padding(vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically) {
                Checkbox(on, null, colors = CheckboxDefaults.colors(checkedColor = pal.acc))
                Spacer(Modifier.width(8.dp))
                Column(Modifier.weight(1f)) {
                    Text(ctx.recTitle(r, d).ifBlank { r.lines.joinToString(", ") { ctx.lineName(r, it, d) } }, fontWeight = FontWeight.SemiBold)
                    Text(dmy(r.date) + " · " + ctx.fmtDist(r.odo, c), color = pal.meta, fontSize = 13.sp)
                }
            }
        }
        H2(ctx.getString(R.string.include))
        Btn(ctx.getString(R.string.for_sale), Modifier.fillMaxWidth()) {
            p.o = o.copy(price = false, tot = false); nav.toast(ctx.getString(R.string.for_sale_ok))
        }
        Opt(ctx.getString(R.string.o_price), ctx.getString(R.string.o_price_sub), o.price) { p.o = o.copy(price = it) }
        Opt(ctx.getString(R.string.o_part), null, o.part) { p.o = o.copy(part = it) }
        Opt(ctx.getString(R.string.place), null, o.place) { p.o = o.copy(place = it) }
        Opt(ctx.getString(R.string.o_note), null, o.note) { p.o = o.copy(note = it) }
        Opt(ctx.getString(R.string.o_tot), null, o.tot && o.price, enabled = o.price) { p.o = o.copy(tot = it) }
        Spacer(Modifier.height(18.dp))
        Btn(ctx.getString(R.string.print_btn) + if (chosen.isNotEmpty()) " (${chosen.size})" else "", Modifier.fillMaxWidth(), accent = true) {
            if (chosen.isEmpty()) { nav.toast(ctx.getString(R.string.none_sel)); return@Btn }
            val label = if (p.year == "all") ctx.getString(R.string.all).lowercase() else p.year
            ctx.printHtml(ctx.historyHtml(d, c, chosen, o, label), "MyAuto " + carName(c) + " " + today())
        }
        Mut(ctx.getString(R.string.print_hint), size = 13)
    }
}

@Composable
private fun Opt(title: String, sub: String?, on: Boolean, enabled: Boolean = true, set: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().toggleable(on, enabled, Role.Switch, onValueChange = set).padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, fontSize = 16.sp, color = if (enabled) pal.ink else pal.mut)
            if (sub != null) Text(sub, color = pal.mut, fontSize = 13.sp)
        }
        Switch(on, null, enabled = enabled, colors = SwitchDefaults.colors(checkedTrackColor = pal.acc, checkedThumbColor = Color.White))
    }
}
