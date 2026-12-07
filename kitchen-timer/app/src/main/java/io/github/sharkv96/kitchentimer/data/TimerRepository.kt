package io.github.sharkv96.kitchentimer.data

import android.content.Context
import io.github.sharkv96.kitchentimer.alarm.AlarmScheduler
import io.github.sharkv96.kitchentimer.alarm.Notifications
import io.github.sharkv96.kitchentimer.alarm.RingService
import io.github.sharkv96.kitchentimer.widget.TimerWidget
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import org.json.JSONArray
import org.json.JSONObject

/**
 * Единственный источник правды: список таймеров и настройки.
 * Каждое изменение сохраняется, перепланирует будильники и обновляет уведомления и виджет.
 */
class TimerRepository private constructor(private val context: Context) {

    private val prefs = context.getSharedPreferences("timers", Context.MODE_PRIVATE)
    private val _timers = MutableStateFlow(load())
    val timers: StateFlow<List<TimerItem>> = _timers
    private val _settings = MutableStateFlow(loadSettings())
    val settings: StateFlow<AppSettings> = _settings

    /** Время, используемое для расчётов. Подменяется в тестах. */
    var clock: () -> Long = System::currentTimeMillis

    fun get(id: Long) = _timers.value.firstOrNull { it.id == id }

    // ---------- операции с таймерами ----------

    fun start(id: Long) = update(id) {
        if (it.state == TimerState.RUNNING || it.remainingMs <= 0) it
        else it.copy(state = TimerState.RUNNING, endAt = clock() + it.remainingMs)
    }

    fun pause(id: Long) = update(id) {
        if (it.state != TimerState.RUNNING) it
        else it.copy(state = TimerState.PAUSED, remainingMs = it.remainingAt(clock()))
    }

    fun toggle(id: Long) {
        when (get(id)?.state) {
            TimerState.RUNNING -> pause(id)
            TimerState.RINGING -> stopRinging(id)
            else -> start(id)
        }
    }

    fun reset(id: Long) = update(id) {
        it.copy(state = TimerState.IDLE, remainingMs = 0, durationMs = 0, endAt = 0, ringingSince = 0)
    }

    /**
     * Добавить или убавить время (−30 с, +30 с, +1 мин, +5 мин). Звонящий таймер перезапускается на это время.
     * Убавить ниже нуля нельзя: идущий таймер останавливается на 00:00 без сигнала.
     */
    fun add(id: Long, deltaMs: Long) = update(id) {
        val now = clock()
        when (it.state) {
            TimerState.RUNNING -> {
                val end = it.endAt + deltaMs
                if (end <= now) it.copy(state = TimerState.IDLE, remainingMs = 0, durationMs = 0, endAt = 0)
                else it.copy(endAt = minOf(end, now + MAX_MS))
            }
            TimerState.RINGING -> if (deltaMs <= 0) it
                else it.copy(state = TimerState.RUNNING, endAt = now + deltaMs, ringingSince = 0)
            TimerState.PAUSED -> {
                val v = (it.remainingMs + deltaMs).coerceIn(0, MAX_MS)
                if (v == 0L) it.copy(state = TimerState.IDLE, remainingMs = 0, durationMs = 0) else it.copy(remainingMs = v)
            }
            TimerState.IDLE -> {
                val v = (it.remainingMs + deltaMs).coerceIn(0, MAX_MS)
                it.copy(remainingMs = v, durationMs = v)
            }
        }
    }

    /** Установить остаток (циферблат или ввод с клавиатуры). */
    fun setRemaining(id: Long, ms: Long) = update(id) {
        val v = ms.coerceIn(0, MAX_MS)
        when (it.state) {
            TimerState.RUNNING -> if (v == 0L) it.copy(state = TimerState.IDLE, remainingMs = 0, endAt = 0)
            else it.copy(endAt = clock() + v)
            TimerState.PAUSED -> it.copy(remainingMs = v)
            TimerState.RINGING -> it.copy(state = TimerState.IDLE, remainingMs = v, durationMs = v, ringingSince = 0)
            TimerState.IDLE -> it.copy(remainingMs = v, durationMs = v)
        }
    }

    fun rename(id: Long, name: String) = update(id) { it.copy(name = name.ifBlank { it.name }) }

    fun setSound(id: Long, enabled: Boolean) = update(id) { it.copy(sound = enabled) }
    fun setVibrate(id: Long, enabled: Boolean) = update(id) { it.copy(vibrate = enabled) }
    fun setSoundSource(id: Long, uri: String, title: String) =
        update(id) { it.copy(soundUri = uri, soundTitle = title, sound = true) }

    fun addTimer(): Long {
        val id = (_timers.value.maxOfOrNull { it.id } ?: 0) + 1
        // номер в названии совпадает с позицией таймера (если имя свободно)
        val number = generateSequence(_timers.value.size + 1) { it + 1 }
            .first { n -> _timers.value.none { t -> t.name == "Таймер $n" } }
        commit(_timers.value + TimerItem(id, "Таймер $number", 0, 0)) // новый таймер – с нуля
        return id
    }

    fun delete(id: Long) {
        if (_timers.value.size <= 1) return
        commit(_timers.value.filterNot { it.id == id })
        Notifications.cancelTimer(context, id)
    }

    /** Вызывается будильником: таймер закончился. */
    fun onAlarm(id: Long) {
        val t = get(id) ?: return
        if (t.state != TimerState.RUNNING) return
        update(id) { it.copy(state = TimerState.RINGING, remainingMs = 0, endAt = 0, ringingSince = clock()) }
    }

    fun stopRinging(id: Long) = update(id) {
        if (it.state != TimerState.RINGING) it
        else it.copy(state = TimerState.IDLE, remainingMs = 0, durationMs = 0, ringingSince = 0)
    }

    /**
     * Сбросить всё: первый (стандартный) таймер возвращается на 00:00
     * с сохранением названия и мелодии, все добавленные таймеры удаляются.
     */
    fun resetAll() {
        val list = _timers.value
        val first = list.firstOrNull() ?: return
        val removed = list.drop(1)
        commit(listOf(first.copy(state = TimerState.IDLE, remainingMs = 0, durationMs = 0, endAt = 0, ringingSince = 0)))
        removed.forEach { Notifications.cancelTimer(context, it.id) }
    }

    fun stopAllRinging() {
        _timers.value.filter { it.state == TimerState.RINGING }.forEach { stopRinging(it.id) }
    }

    /** После перезагрузки или смены времени: просроченные таймеры звонят, остальные перепланируются. */
    fun recover() {
        val now = clock()
        _timers.value.filter { it.state == TimerState.RUNNING && it.endAt <= now }.forEach { onAlarm(it.id) }
        sideEffects(_timers.value)
    }

    // ---------- настройки ----------

    fun updateSettings(transform: (AppSettings) -> AppSettings) {
        val s = transform(_settings.value)
        _settings.value = s
        TimerWidget.updateAll(context)
        prefs.edit().putString("settings", JSONObject()
            .put("theme", s.theme.name).put("keepScreenOn", s.keepScreenOn)
            .put("ringMinutes", s.ringMinutes).put("glass", s.glass).put("leftHanded", s.leftHanded).toString()).apply()
    }

    // ---------- внутреннее ----------

    private fun update(id: Long, transform: (TimerItem) -> TimerItem) {
        commit(_timers.value.map { if (it.id == id) transform(it) else it })
    }

    private fun commit(list: List<TimerItem>) {
        val old = _timers.value
        _timers.value = list
        prefs.edit().putString("list", JSONArray(list.map { it.toJson() }).toString()).apply()
        if (old != list) sideEffects(list)
    }

    private fun sideEffects(list: List<TimerItem>) {
        AlarmScheduler.sync(context, list)
        Notifications.syncRunning(context, list)
        RingService.sync(context, list)
        TimerWidget.updateAll(context)
    }

    private fun load(): List<TimerItem> {
        val raw = prefs.getString("list", null)
        var list = raw?.let {
            runCatching {
                val arr = JSONArray(it)
                List(arr.length()) { i -> TimerItem.fromJson(arr.getJSONObject(i)) }
            }.getOrNull()
        }
        if (list.isNullOrEmpty()) {
            prefs.edit().putBoolean(CLEANUP_V15, true).putBoolean(ZERO_V19, true).apply()
            return defaultTimers()
        }
        // 1.5: однократно убрать лишние таймеры, оставшиеся от старых версий (если ни один не идёт)
        if (!prefs.getBoolean(CLEANUP_V15, false)) {
            val cleaned = if (list.size > 1 && list.all { it.state == TimerState.IDLE }) list.take(1) else list
            prefs.edit().putBoolean(CLEANUP_V15, true)
                .putString("list", JSONArray(cleaned.map { it.toJson() }).toString()).apply()
            list = cleaned
        }
        // 1.9: остановленные таймеры стоят на 00:00 – однократно обнулить сохранённое время
        if (!prefs.getBoolean(ZERO_V19, false)) {
            val zeroed = list.map { if (it.state == TimerState.IDLE) it.copy(remainingMs = 0, durationMs = 0) else it }
            prefs.edit().putBoolean(ZERO_V19, true)
                .putString("list", JSONArray(zeroed.map { it.toJson() }).toString()).apply()
            return zeroed
        }
        return list
    }

    private fun loadSettings(): AppSettings {
        val o = prefs.getString("settings", null)?.let { runCatching { JSONObject(it) }.getOrNull() }
            ?: return AppSettings()
        return AppSettings(
            theme = runCatching { ThemeMode.valueOf(o.optString("theme")) }.getOrDefault(ThemeMode.SYSTEM),
            keepScreenOn = o.optBoolean("keepScreenOn", false),
            ringMinutes = o.optInt("ringMinutes", 3),
            glass = o.optBoolean("glass", true),
            leftHanded = o.optBoolean("leftHanded", false),
        )
    }

    companion object {
        const val MIN = 60_000L
        const val MAX_MS = 24 * 60 * MIN - 1000

        /** Стандартный таймер один; остальные добавляются кнопкой "+" и удаляются "Сбросить все". */
        private const val CLEANUP_V15 = "cleanup_v15"
        private const val ZERO_V19 = "zero_v19"

        fun defaultTimers() = listOf(TimerItem(1, "Таймер 1", 0, 0))

        @Volatile private var instance: TimerRepository? = null

        fun get(context: Context): TimerRepository = instance ?: synchronized(this) {
            instance ?: TimerRepository(context.applicationContext).also { instance = it }
        }

        /** Для тестов. */
        fun resetForTests() { instance = null }
    }
}
