package io.github.sharkv96.kitchentimer

import android.app.AlarmManager
import android.app.Application
import android.content.Intent
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.sharkv96.kitchentimer.alarm.AlarmReceiver
import io.github.sharkv96.kitchentimer.alarm.AlarmScheduler
import io.github.sharkv96.kitchentimer.alarm.RingService
import io.github.sharkv96.kitchentimer.data.TimerRepository
import io.github.sharkv96.kitchentimer.data.TimerRepository.Companion.MIN
import io.github.sharkv96.kitchentimer.data.TimerState
import io.github.sharkv96.kitchentimer.data.formatTime
import io.github.sharkv96.kitchentimer.widget.TimerWidget
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class LogicTest {
    private lateinit var app: Application
    private lateinit var repo: TimerRepository
    private var now = 1_000_000_000L

    @Before
    fun setUp() {
        app = ApplicationProvider.getApplicationContext()
        TimerRepository.resetForTests()
        repo = TimerRepository.get(app)
        repo.clock = { now }
        repo.setRemaining(1, 10 * MIN) // базовое время для проверок
        repo.addTimer() // "Таймер 2" для проверок с двумя таймерами
    }

    private fun alarms() = shadowOf(app.getSystemService(AlarmManager::class.java))

    @Test
    fun defaultTimers() {
        val d = TimerRepository.defaultTimers()
        assertEquals(1, d.size)
        assertEquals(0L, d[0].remainingMs)
    }

    @Test
    fun startSchedulesExactAlarmAtEnd() {
        repo.start(1)
        val t = repo.get(1)!!
        assertEquals(TimerState.RUNNING, t.state)
        assertEquals(now + 10 * MIN, t.endAt)
        val next = alarms().peekNextScheduledAlarm()
        assertNotNull(next)
        assertEquals(now + 10 * MIN, next!!.triggerAtTime)
    }

    @Test
    fun pauseKeepsRemainingAndCancelsAlarm() {
        repo.start(1)
        now += 3 * MIN
        repo.pause(1)
        val t = repo.get(1)!!
        assertEquals(TimerState.PAUSED, t.state)
        assertEquals(7 * MIN, t.remainingMs)
        assertNull(alarms().peekNextScheduledAlarm())
        now += 60 * MIN
        repo.start(1)
        assertEquals(now + 7 * MIN, repo.get(1)!!.endAt)
    }

    @Test
    fun addTimeWhileRunningMovesAlarm() {
        repo.start(1)
        repo.add(1, 5 * MIN)
        assertEquals(now + 15 * MIN, alarms().peekNextScheduledAlarm()!!.triggerAtTime)
        assertEquals(1, alarms().scheduledAlarms.size)
    }

    @Test
    fun newTimerStartsAtZero() {
        val t = repo.get(repo.addTimer())!!
        assertEquals(0L, t.remainingMs)
        assertEquals(0L, t.durationMs)
    }

    @Test
    fun oldIdleExtraTimersAreRemovedOnceAfterUpdate() {
        val prefs = app.getSharedPreferences("timers", android.content.Context.MODE_PRIVATE)
        val old = listOf(
            io.github.sharkv96.kitchentimer.data.TimerItem(1, "Таймер 1", 30_000, 30_000),
            io.github.sharkv96.kitchentimer.data.TimerItem(2, "Таймер 2", 150_000, 150_000),
            io.github.sharkv96.kitchentimer.data.TimerItem(3, "Таймер 3", 270_000, 270_000),
        )
        prefs.edit().clear().putString("list", org.json.JSONArray(old.map { it.toJson() }).toString()).commit()
        TimerRepository.resetForTests()
        val r = TimerRepository.get(app)
        assertEquals(1, r.timers.value.size)
        assertEquals(0L, r.timers.value[0].remainingMs) // 1.9: сохранённое время остановленного таймера обнулено
        // второй раз чистка не срабатывает: добавленные пользователем таймеры остаются
        r.addTimer()
        TimerRepository.resetForTests()
        assertEquals(2, TimerRepository.get(app).timers.value.size)
    }

    @Test
    fun addTimeWhenIdleChangesPreset() {
        repo.add(2, 30_000)
        assertEquals(30_000L, repo.get(2)!!.durationMs)
    }

    @Test
    fun alarmReceiverMakesTimerRingAndStartsService() {
        repo.start(1)
        now += 10 * MIN
        AlarmReceiver().onReceive(app, Intent().putExtra(AlarmScheduler.EXTRA_ID, 1L))
        assertEquals(TimerState.RINGING, repo.get(1)!!.state)
        val started = shadowOf(app).nextStartedService
        assertEquals(RingService::class.java.name, started.component!!.className)
    }

    @Test
    fun stopRingingReturnsToZero() {
        repo.start(1)
        repo.onAlarm(1)
        repo.stopRinging(1)
        val t = repo.get(1)!!
        assertEquals(TimerState.IDLE, t.state)
        assertEquals(0L, t.remainingMs)
    }

    @Test
    fun plusMinuteOnRingingTimerSnoozes() {
        repo.start(1)
        repo.onAlarm(1)
        repo.add(1, MIN)
        val t = repo.get(1)!!
        assertEquals(TimerState.RUNNING, t.state)
        assertEquals(now + MIN, t.endAt)
    }

    @Test
    fun recoverRingsExpiredTimersAfterReboot() {
        repo.start(1)
        now += 11 * MIN
        repo.recover()
        assertEquals(TimerState.RINGING, repo.get(1)!!.state)
    }

    @Test
    fun stateIsPersisted() {
        repo.rename(1, "Макароны")
        repo.setRemaining(1, 8 * MIN)
        repo.start(1)
        TimerRepository.resetForTests()
        val again = TimerRepository.get(app)
        val t = again.get(1)!!
        assertEquals("Макароны", t.name)
        assertEquals(TimerState.RUNNING, t.state)
        assertEquals(now + 8 * MIN, t.endAt)
    }

    @Test
    fun addAndDeleteTimers() {
        val id = repo.addTimer()
        assertEquals("Таймер 3", repo.get(id)!!.name)
        repo.delete(id)
        assertEquals(2, repo.timers.value.size)
        repo.delete(1)
        repo.delete(2) // последний не удаляется
        assertEquals(1, repo.timers.value.size)
    }

    @Test
    fun widgetShowsRunningFirst() {
        repo.add(2, MIN); repo.start(2)
        val order = TimerWidget.ordered(repo.timers.value).map { it.id }
        assertEquals(listOf(2L, 1L), order)
        TimerWidget.build(app, repo.timers.value, now) // не падает
    }

    @Test
    fun bellIsDefaultAndListedFirst() {
        assertEquals(io.github.sharkv96.kitchentimer.data.Sounds.BELL, repo.get(1)!!.soundUri)
        assertEquals(io.github.sharkv96.kitchentimer.data.Sounds.BELL, repo.get(2)!!.soundUri)
        val list = io.github.sharkv96.kitchentimer.data.Sounds.builtIn(app)
        assertEquals("Колокольчик", list.first().second)
        assertEquals(15, list.size) // 13 мелодий + пищалка + будильник телефона
    }

    @Test
    fun oldBuiltinBellMigratesToNewBell() {
        val t = io.github.sharkv96.kitchentimer.data.TimerItem.fromJson(
            org.json.JSONObject().put("id", 5).put("soundUri", "builtin:bell").put("soundTitle", "Колокольчик")
        )
        assertEquals(io.github.sharkv96.kitchentimer.data.Sounds.BELL, t.soundUri)
    }

    @Test
    fun minus30() {
        repo.add(1, -30_000)
        assertEquals(10 * MIN - 30_000, repo.get(1)!!.remainingMs)
        repo.start(1)
        repo.add(1, -30_000)
        assertEquals(now + 10 * MIN - 60_000, repo.get(1)!!.endAt)
        assertEquals(now + 10 * MIN - 60_000, alarms().peekNextScheduledAlarm()!!.triggerAtTime)
        // ниже нуля нельзя: идущий таймер останавливается на 00:00
        now += 10 * MIN - 70_000
        repo.add(1, -30_000)
        assertEquals(TimerState.IDLE, repo.get(1)!!.state)
        assertEquals(0L, repo.get(1)!!.remainingMs)
        assertNull(alarms().peekNextScheduledAlarm())
        // у таймера на нуле −30 ничего не делает
        repo.add(1, -30_000)
        assertEquals(0L, repo.get(1)!!.remainingMs)
    }

    @Test
    fun resetReturnsToZero() {
        repo.start(1)
        now += MIN
        repo.reset(1)
        assertEquals(0L, repo.get(1)!!.remainingMs)
        assertEquals(TimerState.IDLE, repo.get(1)!!.state)
    }

    @Test
    fun resetAllKeepsFirstTimerAndDeletesAdded() {
        repo.rename(1, "Макароны")
        repo.setSoundSource(1, io.github.sharkv96.kitchentimer.data.Sounds.BEEP, "Пищалка")
        repo.addTimer()
        repo.start(1)
        repo.add(2, MIN); repo.start(2)
        repo.onAlarm(2)
        repo.resetAll()
        val list = repo.timers.value
        assertEquals(1, list.size)
        assertEquals("Макароны", list[0].name)
        assertEquals(io.github.sharkv96.kitchentimer.data.Sounds.BEEP, list[0].soundUri)
        assertEquals(TimerState.IDLE, list[0].state)
        assertEquals(0L, list[0].remainingMs)
        assertNull(alarms().peekNextScheduledAlarm())
        // новый таймер после сброса снова получает номер 2
        assertEquals("Таймер 2", repo.get(repo.addTimer())!!.name)
    }

    @Test
    fun timeFormat() {
        assertEquals("24:37", formatTime(24 * MIN + 37_000))
        assertEquals("1:05:00", formatTime(65 * MIN))
        assertEquals("00:01", formatTime(1))
    }
}
