package io.github.sharkv96.kitchentimer.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import io.github.sharkv96.kitchentimer.data.TimerItem
import io.github.sharkv96.kitchentimer.data.TimerState
import io.github.sharkv96.kitchentimer.ui.MainActivity

/**
 * Планирует сигнал через AlarmManager.setAlarmClock: такой будильник срабатывает
 * в режиме Doze и при выключенном экране, приложение может быть закрыто.
 */
object AlarmScheduler {
    const val EXTRA_ID = "timer_id"

    fun sync(context: Context, timers: List<TimerItem>) {
        val am = context.getSystemService(AlarmManager::class.java) ?: return
        val prefs = context.getSharedPreferences("alarms", Context.MODE_PRIVATE)
        val scheduledBefore = prefs.getStringSet("ids", emptySet())!!.mapNotNull { it.toLongOrNull() }.toSet()
        val running = timers.filter { it.state == TimerState.RUNNING }

        for (id in scheduledBefore - running.map { it.id }.toSet()) {
            am.cancel(alarmIntent(context, id))
        }
        for (t in running) {
            val pi = alarmIntent(context, t.id)
            if (canScheduleExact(am)) {
                val show = PendingIntent.getActivity(
                    context, t.id.toInt(), Intent(context, MainActivity::class.java)
                        .putExtra(EXTRA_ID, t.id),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
                )
                am.setAlarmClock(AlarmManager.AlarmClockInfo(t.endAt, show), pi)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.endAt, pi)
            }
        }
        prefs.edit().putStringSet("ids", running.map { it.id.toString() }.toSet()).apply()
    }

    fun canScheduleExact(am: AlarmManager): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()

    private fun alarmIntent(context: Context, id: Long): PendingIntent =
        PendingIntent.getBroadcast(
            context, id.toInt(),
            Intent(context, AlarmReceiver::class.java).putExtra(EXTRA_ID, id),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
}
