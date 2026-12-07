package io.github.sharkv96.kitchentimer

import android.app.Application
import io.github.sharkv96.kitchentimer.alarm.Notifications
import io.github.sharkv96.kitchentimer.data.TimerRepository

class KitchenTimerApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Notifications.createChannels(this)
        TimerRepository.get(this).recover()
    }
}
