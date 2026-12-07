package io.github.sharkv96.kitchentimer.data

import org.json.JSONObject

enum class TimerState { IDLE, RUNNING, PAUSED, RINGING }

data class TimerItem(
    val id: Long,
    val name: String,
    /** Заданное время, к нему таймер возвращается после сброса и после сигнала. */
    val durationMs: Long,
    /** Остаток для IDLE и PAUSED. */
    val remainingMs: Long,
    /** Момент окончания (System.currentTimeMillis) для RUNNING. */
    val endAt: Long = 0L,
    val state: TimerState = TimerState.IDLE,
    val sound: Boolean = true,
    val vibrate: Boolean = true,
    val soundUri: String = Sounds.BELL,
    val soundTitle: String = Sounds.BELL_TITLE,
    /** Когда начал звонить (для автоотключения). */
    val ringingSince: Long = 0L,
) {
    fun remainingAt(now: Long): Long = when (state) {
        TimerState.RUNNING -> (endAt - now).coerceAtLeast(0)
        TimerState.RINGING -> 0
        else -> remainingMs
    }

    fun toJson(): JSONObject = JSONObject()
        .put("id", id).put("name", name).put("duration", durationMs)
        .put("remaining", remainingMs).put("endAt", endAt).put("state", state.name)
        .put("sound", sound).put("vibrate", vibrate)
        .put("soundUri", soundUri).put("soundTitle", soundTitle)
        .put("ringingSince", ringingSince)

    companion object {
        fun fromJson(o: JSONObject) = TimerItem(
            id = o.getLong("id"),
            name = o.optString("name", "Таймер"),
            durationMs = o.optLong("duration"),
            remainingMs = o.optLong("remaining"),
            endAt = o.optLong("endAt"),
            state = runCatching { TimerState.valueOf(o.optString("state")) }.getOrDefault(TimerState.IDLE),
            sound = o.optBoolean("sound", true),
            vibrate = o.optBoolean("vibrate", true),
            soundUri = o.optString("soundUri", Sounds.BELL).let { if (it == Sounds.LEGACY_BELL) Sounds.BELL else it },
            soundTitle = o.optString("soundUri").let {
                if (it == Sounds.LEGACY_BELL) Sounds.BELL_TITLE else o.optString("soundTitle", Sounds.BELL_TITLE)
            },
            ringingSince = o.optLong("ringingSince"),
        )
    }
}

enum class ThemeMode { SYSTEM, LIGHT, DARK }

data class AppSettings(
    val theme: ThemeMode = ThemeMode.SYSTEM,
    val keepScreenOn: Boolean = false,
    /** Сколько минут звонить, если никто не нажал "Стоп". */
    val ringMinutes: Int = 3,
    /** Стиль "стекло" (по умолчанию) или "объёмный". */
    val glass: Boolean = true,
    /** Режим под левую руку: кнопки зеркально переставлены. */
    val leftHanded: Boolean = false,
)

fun formatTime(ms: Long, forceHours: Boolean = false): String {
    val total = (ms + 999) / 1000
    val h = total / 3600
    val m = (total % 3600) / 60
    val s = total % 60
    return if (h > 0 || forceHours) "%d:%02d:%02d".format(h, m, s) else "%02d:%02d".format(m, s)
}
