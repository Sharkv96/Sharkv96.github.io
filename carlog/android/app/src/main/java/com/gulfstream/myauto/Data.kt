package com.gulfstream.myauto

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.LocalDate
import java.util.UUID

data class Car(
    val id: String, val make: String, val model: String, val year: String,
    val engine: String, val unit: String, val odo: Long, val odoDate: String, val photo: String? = null,
    /** Uncropped original of [photo], kept so the crop can be changed later. */
    val photoSrc: String? = null,
)

/** A part or job. Built-in ones have a [key]; null name/label/opts mean "use the translated default". */
data class ItemTpl(
    val id: String, val key: String? = null, val name: String? = null, val label: String? = null,
    val opts: String? = null, val km: Int = 0, val mo: Int = 0, val eng: List<String> = ENGINES, val on: Boolean = true,
)

data class VisitTpl(val id: String, val key: String? = null, val name: String? = null, val items: List<String> = emptyList())

data class Line(
    val tid: String, val part: String = "", val qty: String = "1", val qu: String = "pcs",
    val unit: String = "", val price: String = "", val labor: String = "", val oi: Int = 0,
)

data class Rec(
    val id: String, val carId: String, val date: String, val odo: Long, val title: String, val place: String,
    val cur: String, val mode: String, val laborSum: String, val lines: List<Line>, val photos: List<String>, val note: String,
)

data class Settings(
    val cur: String = "UAH", val theme: String = "system", val ask: String = "w1", val push: Boolean = true,
    val lastAsk: Long = 0, val notified: Map<String, String> = emptyMap(),
    /** "glass" or "solid" bottom bar. */
    val bar: String = "glass",
    /** Time of day for notifications, in minutes after midnight. */
    val time: Int = 19 * 60,
    /** Mileage requests per car: "yyyy-mm-dd|count" of the last unanswered request. */
    val odoAsk: Map<String, String> = emptyMap(),
)

data class AppData(
    val cars: List<Car> = emptyList(), val carId: String? = null,
    val items: List<ItemTpl> = defaultItems(), val visits: List<VisitTpl> = defaultVisits(),
    val recs: List<Rec> = emptyList(), val s: Settings = Settings(),
) {
    fun car(): Car? = cars.firstOrNull { it.id == carId } ?: cars.firstOrNull()
    fun item(id: String) = items.firstOrNull { it.id == id }
}

val ENGINES = listOf("petrol", "diesel", "hybrid", "ev")
val CURRENCIES = listOf("UAH", "USD", "EUR")
val CUR_SYM = mapOf("UAH" to "₴", "USD" to "$", "EUR" to "€")

fun uid(): String = UUID.randomUUID().toString().replace("-", "").take(10)
fun today(): String = LocalDate.now().toString()

/**
 * Default intervals: a base for Nissan Qashqai J10 1.6 (HR16DE, timing chain) with CVT.
 * There is no official Nissan schedule behind them; they come from third-party service sites
 * and the user edits them in Templates.
 */
fun defaultItems(): List<ItemTpl> {
    val all = ENGINES
    val ice = listOf("petrol", "diesel", "hybrid")
    return listOf(
        ItemTpl("oil", "oil", km = 10000, mo = 12, eng = ice),
        ItemTpl("oilf", "oilf", km = 10000, mo = 12, eng = ice),
        ItemTpl("airf", "airf", km = 15000, mo = 12, eng = ice),
        ItemTpl("cabf", "cabf", km = 15000, mo = 12, eng = all),
        ItemTpl("fuelf", "fuelf", km = 30000, mo = 24, eng = listOf("diesel")),
        ItemTpl("plugs", "plugs", km = 30000, mo = 36, eng = listOf("petrol", "hybrid")),
        ItemTpl("pads", "pads", km = 30000, mo = 0, eng = all),
        ItemTpl("bfl", "bfl", km = 30000, mo = 24, eng = all),
        ItemTpl("cool", "cool", km = 60000, mo = 48, eng = all),
        ItemTpl("belt", "belt", km = 90000, mo = 60, eng = ice, on = false),
        ItemTpl("gear", "gear", km = 60000, mo = 0, eng = ice),
        ItemTpl("susp", "susp", eng = all, on = false),
        ItemTpl("other", "other", eng = all, on = false),
    )
}

fun defaultVisits() = listOf(
    VisitTpl("v_oil", "oil", items = listOf("oil", "oilf")),
    VisitTpl("v_to", "to", items = listOf("oil", "oilf", "airf", "cabf")),
    VisitTpl("v_susp", "susp", items = listOf("susp", "pads")),
    VisitTpl("v_pads", "pads", items = listOf("pads")),
)

/* ---------------- JSON ---------------- */

private fun JSONObject.str(k: String, d: String = ""): String = if (has(k) && !isNull(k)) getString(k) else d
private fun JSONObject.strN(k: String): String? = if (has(k) && !isNull(k)) getString(k) else null
private fun strs(a: JSONArray?): List<String> = if (a == null) emptyList() else List(a.length()) { a.getString(it) }
private fun <T> objs(a: JSONArray?, f: (JSONObject) -> T): List<T> = if (a == null) emptyList() else List(a.length()) { f(a.getJSONObject(it)) }
private fun Any?.orNull(): Any = this ?: JSONObject.NULL

fun AppData.toJson(): JSONObject = JSONObject().apply {
    put("v", 2)
    put("carId", carId.orNull())
    put("cars", JSONArray(cars.map {
        JSONObject().put("id", it.id).put("make", it.make).put("model", it.model).put("year", it.year)
            .put("engine", it.engine).put("unit", it.unit).put("odo", it.odo).put("odoDate", it.odoDate).put("photo", it.photo.orNull()).put("photoSrc", it.photoSrc.orNull())
    }))
    put("items", JSONArray(items.map {
        JSONObject().put("id", it.id).put("key", it.key.orNull()).put("name", it.name.orNull()).put("label", it.label.orNull())
            .put("opts", it.opts.orNull()).put("km", it.km).put("mo", it.mo).put("eng", JSONArray(it.eng)).put("on", it.on)
    }))
    put("visits", JSONArray(visits.map {
        JSONObject().put("id", it.id).put("key", it.key.orNull()).put("name", it.name.orNull()).put("items", JSONArray(it.items))
    }))
    put("recs", JSONArray(recs.map { r ->
        JSONObject().put("id", r.id).put("carId", r.carId).put("date", r.date).put("odo", r.odo).put("title", r.title)
            .put("place", r.place).put("cur", r.cur).put("mode", r.mode).put("laborSum", r.laborSum).put("note", r.note)
            .put("photos", JSONArray(r.photos))
            .put("lines", JSONArray(r.lines.map {
                JSONObject().put("tid", it.tid).put("part", it.part).put("qty", it.qty).put("qu", it.qu).put("unit", it.unit)
                    .put("price", it.price).put("labor", it.labor).put("oi", it.oi)
            }))
    }))
    put("s", JSONObject().put("cur", s.cur).put("theme", s.theme).put("ask", s.ask).put("push", s.push)
        .put("lastAsk", s.lastAsk).put("notified", JSONObject(s.notified))
        .put("bar", s.bar).put("time", s.time).put("odoAsk", JSONObject(s.odoAsk)))
}

/** v1 -> v2: move built-in items that still have the old defaults to the Qashqai J10 base. */
private fun migrateV2(items: List<ItemTpl>) = items.map {
    when {
        it.key == "airf" && it.km == 20000 && it.mo == 24 -> it.copy(km = 15000, mo = 12)
        it.key == "bfl" && it.km == 0 && it.mo == 24 -> it.copy(km = 30000)
        it.key == "belt" && it.km == 90000 && it.mo == 60 -> it.copy(on = false)
        else -> it
    }
}

fun parseData(j: JSONObject): AppData {
    val d = parseV(j)
    return if (j.optInt("v", 1) < 2) d.copy(items = migrateV2(d.items)) else d
}

private fun parseV(j: JSONObject): AppData {
    val s = j.optJSONObject("s") ?: JSONObject()
    val nt = s.optJSONObject("notified")
    return AppData(
        cars = objs(j.optJSONArray("cars")) {
            Car(it.str("id"), it.str("make"), it.str("model"), it.str("year"), it.str("engine", "petrol"),
                it.str("unit", "km"), it.optLong("odo"), it.str("odoDate", today()), it.strN("photo"), it.strN("photoSrc"))
        },
        carId = j.strN("carId"),
        items = if (j.has("items")) objs(j.optJSONArray("items")) {
            ItemTpl(it.str("id"), it.strN("key"), it.strN("name"), it.strN("label"), it.strN("opts"),
                it.optInt("km"), it.optInt("mo"), strs(it.optJSONArray("eng")), it.optBoolean("on", true))
        } else defaultItems(),
        visits = if (j.has("visits")) objs(j.optJSONArray("visits")) {
            VisitTpl(it.str("id"), it.strN("key"), it.strN("name"), strs(it.optJSONArray("items")))
        } else defaultVisits(),
        recs = objs(j.optJSONArray("recs")) { r ->
            Rec(r.str("id"), r.str("carId"), r.str("date"), r.optLong("odo"), r.str("title"), r.str("place"),
                r.str("cur", "UAH"), r.str("mode", "item"), r.str("laborSum"),
                objs(r.optJSONArray("lines")) {
                    Line(it.str("tid"), it.str("part"), it.str("qty", "1"), it.str("qu", "pcs"), it.str("unit"),
                        it.str("price"), it.str("labor"), it.optInt("oi"))
                },
                strs(r.optJSONArray("photos")), r.str("note"))
        },
        s = Settings(
            s.str("cur", "UAH"), s.str("theme", "system"), s.str("ask", "w1"), s.optBoolean("push", true), s.optLong("lastAsk"),
            nt?.keys()?.asSequence()?.associateWith { nt.getString(it) } ?: emptyMap(),
            s.str("bar", "glass"), s.optInt("time", 19 * 60),
            s.optJSONObject("odoAsk")?.let { o -> o.keys().asSequence().associateWith { o.getString(it) } } ?: emptyMap(),
        ),
    )
}

/* ---------------- storage ---------------- */

object Repo {
    var data by mutableStateOf(AppData())
        private set
    lateinit var photoDir: File
        private set
    private lateinit var file: File
    private var ready = false

    @Synchronized
    fun init(ctx: Context) {
        if (ready) return
        val dir = ctx.applicationContext.filesDir
        file = File(dir, "data.json")
        photoDir = File(dir, "photos").apply { mkdirs() }
        data = if (file.exists()) {
            runCatching { parseData(JSONObject(file.readText())) }.getOrElse {
                // Keep the unreadable file instead of overwriting it later.
                file.copyTo(File(dir, "data.bad-${System.currentTimeMillis()}.json"), overwrite = true)
                AppData()
            }
        } else AppData()
        if (data.s.lastAsk == 0L) data = data.copy(s = data.s.copy(lastAsk = System.currentTimeMillis()))
        ready = true
    }

    @Synchronized
    fun update(f: (AppData) -> AppData) {
        data = f(data)
        write()
    }

    @Synchronized
    fun replace(d: AppData) {
        data = d
        write()
    }

    private fun write() {
        val tmp = File(file.parentFile, "data.json.tmp")
        tmp.writeText(data.toJson().toString())
        if (!tmp.renameTo(file)) { file.writeText(tmp.readText()); tmp.delete() }
    }

    /** Removes photo files that no record or car refers to. */
    fun cleanPhotos() {
        val used = data.recs.flatMap { it.photos }.toMutableSet().apply { addAll(data.cars.flatMap { listOfNotNull(it.photo, it.photoSrc) }) }
        val old = System.currentTimeMillis() - 24 * 3600_000L
        photoDir.listFiles()?.forEach { if (it.name !in used && it.lastModified() < old) it.delete() }
    }
}
