package io.github.sharkv96.kitchentimer.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import io.github.sharkv96.kitchentimer.R
import io.github.sharkv96.kitchentimer.alarm.ActionReceiver
import io.github.sharkv96.kitchentimer.alarm.Notifications
import io.github.sharkv96.kitchentimer.data.TimerItem
import io.github.sharkv96.kitchentimer.data.TimerRepository
import io.github.sharkv96.kitchentimer.data.TimerState
import io.github.sharkv96.kitchentimer.data.formatTime

/**
 * Виджет на главный экран: до четырёх таймеров с обратным отсчётом и кнопкой старт/пауза.
 * Отсчёт идёт системным Chronometer, поэтому виджет не нужно обновлять каждую секунду.
 */
class TimerWidget : AppWidgetProvider() {

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val views = build(context, TimerRepository.get(context).timers.value, System.currentTimeMillis())
        ids.forEach { manager.updateAppWidget(it, views) }
    }

    companion object {
        private val ROWS = intArrayOf(R.id.row0, R.id.row1, R.id.row2, R.id.row3)
        private val NAMES = intArrayOf(R.id.name0, R.id.name1, R.id.name2, R.id.name3)
        private val CHRONOS = intArrayOf(R.id.chrono0, R.id.chrono1, R.id.chrono2, R.id.chrono3)
        private val TIMES = intArrayOf(R.id.time0, R.id.time1, R.id.time2, R.id.time3)
        private val BTNS = intArrayOf(R.id.btn0, R.id.btn1, R.id.btn2, R.id.btn3)

        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = manager.getAppWidgetIds(ComponentName(context, TimerWidget::class.java))
            if (ids.isEmpty()) return
            val views = build(context, TimerRepository.get(context).timers.value, System.currentTimeMillis())
            ids.forEach { manager.updateAppWidget(it, views) }
        }

        /** Сначала звонящие и идущие таймеры, потом остальные. */
        fun ordered(timers: List<TimerItem>): List<TimerItem> =
            timers.sortedBy {
                when (it.state) {
                    TimerState.RINGING -> 0
                    TimerState.RUNNING -> 1
                    TimerState.PAUSED -> 2
                    TimerState.IDLE -> 3
                }
            }.take(4)

        fun build(context: Context, timers: List<TimerItem>, now: Long): RemoteViews {
            val v = RemoteViews(context.packageName, R.layout.widget_timers)
            v.setOnClickPendingIntent(R.id.widget_root, Notifications.openApp(context, -1))
            val glass = TimerRepository.get(context).settings.value.glass
            v.setInt(R.id.widget_root, "setBackgroundResource", if (glass) R.drawable.widget_bg_glass else R.drawable.widget_bg)
            if (glass) {
                // Обои могут быть любыми, поэтому на стекле текст всегда белый с тенью-подложкой
                v.setTextColor(R.id.empty, 0xDDFFFFFF.toInt())
            }
            val list = ordered(timers)
            v.setViewVisibility(R.id.empty, if (list.isEmpty()) View.VISIBLE else View.GONE)
            for (i in 0 until 4) {
                val t = list.getOrNull(i)
                if (t == null) {
                    v.setViewVisibility(ROWS[i], View.GONE)
                    continue
                }
                v.setViewVisibility(ROWS[i], View.VISIBLE)
                v.setTextViewText(NAMES[i], t.name)
                v.setOnClickPendingIntent(ROWS[i], Notifications.openApp(context, t.id))
                if (t.state == TimerState.RUNNING) {
                    val base = SystemClock.elapsedRealtime() + (t.endAt - now)
                    v.setChronometer(CHRONOS[i], base, null, true)
                    v.setChronometerCountDown(CHRONOS[i], true)
                    v.setViewVisibility(CHRONOS[i], View.VISIBLE)
                    v.setViewVisibility(TIMES[i], View.GONE)
                } else {
                    v.setChronometer(CHRONOS[i], SystemClock.elapsedRealtime(), null, false)
                    v.setViewVisibility(CHRONOS[i], View.GONE)
                    v.setViewVisibility(TIMES[i], View.VISIBLE)
                    v.setTextViewText(
                        TIMES[i],
                        if (t.state == TimerState.RINGING) "Готово!" else formatTime(t.remainingMs),
                    )
                }
                val (icon, action) = when (t.state) {
                    TimerState.RUNNING -> R.drawable.ic_w_pause to ActionReceiver.ACTION_TOGGLE
                    TimerState.RINGING -> R.drawable.ic_w_stop to ActionReceiver.ACTION_STOP
                    else -> R.drawable.ic_w_play to ActionReceiver.ACTION_TOGGLE
                }
                v.setImageViewResource(BTNS[i], icon)
                if (glass) {
                    v.setTextColor(NAMES[i], 0xCCFFFFFF.toInt())
                    v.setTextColor(CHRONOS[i], 0xFFFFFFFF.toInt())
                    v.setTextColor(TIMES[i], 0xFFFFFFFF.toInt())
                    if (t.state != TimerState.RINGING) v.setInt(BTNS[i], "setColorFilter", 0xFFFFFFFF.toInt())
                    else v.setInt(BTNS[i], "setColorFilter", 0)
                }
                v.setOnClickPendingIntent(BTNS[i], Notifications.action(context, action, t.id))
            }
            return v
        }
    }
}
