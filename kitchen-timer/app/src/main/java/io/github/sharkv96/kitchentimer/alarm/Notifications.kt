package io.github.sharkv96.kitchentimer.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import io.github.sharkv96.kitchentimer.R
import io.github.sharkv96.kitchentimer.data.TimerItem
import io.github.sharkv96.kitchentimer.data.TimerState
import io.github.sharkv96.kitchentimer.data.formatTime
import io.github.sharkv96.kitchentimer.ui.MainActivity

object Notifications {
    const val CH_RUNNING = "running"
    const val CH_ALARM = "alarm"
    const val RING_ID = 999_999

    fun createChannels(context: Context) {
        val nm = context.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CH_RUNNING, "Идущие таймеры", NotificationManager.IMPORTANCE_LOW).apply {
                description = "Обратный отсчёт в шторке"
                setShowBadge(false)
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CH_ALARM, "Сигнал таймера", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Таймер закончился"
                setSound(null, null) // звук проигрывает RingService
                enableVibration(false)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                setBypassDnd(true)
            }
        )
    }

    fun openApp(context: Context, id: Long): PendingIntent = PendingIntent.getActivity(
        context, id.toInt(),
        Intent(context, MainActivity::class.java).putExtra(AlarmScheduler.EXTRA_ID, id)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    fun action(context: Context, action: String, id: Long): PendingIntent = PendingIntent.getBroadcast(
        context, (action.hashCode() * 31 + id).toInt(),
        Intent(context, ActionReceiver::class.java).setAction(action).putExtra(AlarmScheduler.EXTRA_ID, id),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    /** Уведомление с обратным отсчётом для каждого идущего или поставленного на паузу таймера. */
    fun syncRunning(context: Context, timers: List<TimerItem>) {
        val nm = context.getSystemService(NotificationManager::class.java)
        for (t in timers) {
            when (t.state) {
                TimerState.RUNNING, TimerState.PAUSED -> runCatching { nm.notify(t.id.toInt(), running(context, t)) }
                else -> nm.cancel(t.id.toInt())
            }
        }
    }

    fun cancelTimer(context: Context, id: Long) {
        context.getSystemService(NotificationManager::class.java).cancel(id.toInt())
    }

    private fun running(context: Context, t: TimerItem): Notification {
        val b = Notification.Builder(context, CH_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_timer)
            .setContentTitle(t.name)
            .setContentIntent(openApp(context, t.id))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_STOPWATCH)
            .setGroup("timers")
        if (t.state == TimerState.RUNNING) {
            b.setWhen(t.endAt).setShowWhen(true).setUsesChronometer(true)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) b.setChronometerCountDown(true)
            b.setContentText("Идёт")
            b.addAction(Notification.Action.Builder(null, "Пауза", action(context, ActionReceiver.ACTION_PAUSE, t.id)).build())
            b.addAction(Notification.Action.Builder(null, "+1 мин", action(context, ActionReceiver.ACTION_ADD_MIN, t.id)).build())
        } else {
            b.setShowWhen(false).setContentText("Пауза · осталось ${formatTime(t.remainingMs)}")
            b.addAction(Notification.Action.Builder(null, "Продолжить", action(context, ActionReceiver.ACTION_START, t.id)).build())
            b.addAction(Notification.Action.Builder(null, "Сброс", action(context, ActionReceiver.ACTION_RESET, t.id)).build())
        }
        return b.build()
    }

    fun ringing(context: Context, ringing: List<TimerItem>): Notification {
        val first = ringing.first()
        val title = if (ringing.size == 1) "${first.name}: время вышло" else "Время вышло: ${ringing.joinToString { it.name }}"
        val full = PendingIntent.getActivity(
            context, RING_ID, Intent(context, RingActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val b = Notification.Builder(context, CH_ALARM)
            .setSmallIcon(R.drawable.ic_stat_timer)
            .setContentTitle(title)
            .setContentText("Нажмите, чтобы открыть")
            .setCategory(Notification.CATEGORY_ALARM)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setFullScreenIntent(full, true)
            .setContentIntent(full)
            .setDeleteIntent(action(context, ActionReceiver.ACTION_STOP_ALL, 0))
            .addAction(Notification.Action.Builder(null, "Стоп", action(context, ActionReceiver.ACTION_STOP_ALL, 0)).build())
        if (ringing.size == 1) {
            b.addAction(Notification.Action.Builder(null, "+1 мин", action(context, ActionReceiver.ACTION_ADD_MIN, first.id)).build())
        }
        return b.build()
    }
}
