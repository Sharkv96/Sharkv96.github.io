package io.github.sharkv96.kitchentimer.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import io.github.sharkv96.kitchentimer.data.TimerRepository

/** Срабатывание будильника: таймер закончился. */
class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getLongExtra(AlarmScheduler.EXTRA_ID, -1)
        TimerRepository.get(context).onAlarm(id)
    }
}

/** Кнопки в уведомлениях и виджете. */
class ActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val repo = TimerRepository.get(context)
        val id = intent.getLongExtra(AlarmScheduler.EXTRA_ID, -1)
        when (intent.action) {
            ACTION_TOGGLE -> repo.toggle(id)
            ACTION_PAUSE -> repo.pause(id)
            ACTION_START -> repo.start(id)
            ACTION_RESET -> repo.reset(id)
            ACTION_ADD_MIN -> repo.add(id, TimerRepository.MIN)
            ACTION_STOP -> repo.stopRinging(id)
            ACTION_STOP_ALL -> repo.stopAllRinging()
        }
    }

    companion object {
        const val ACTION_TOGGLE = "kt.TOGGLE"
        const val ACTION_PAUSE = "kt.PAUSE"
        const val ACTION_START = "kt.START"
        const val ACTION_RESET = "kt.RESET"
        const val ACTION_ADD_MIN = "kt.ADD_MIN"
        const val ACTION_STOP = "kt.STOP"
        const val ACTION_STOP_ALL = "kt.STOP_ALL"
    }
}

/** После перезагрузки, обновления приложения или смены часов будильники нужно поставить заново. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        TimerRepository.get(context).recover()
    }
}
