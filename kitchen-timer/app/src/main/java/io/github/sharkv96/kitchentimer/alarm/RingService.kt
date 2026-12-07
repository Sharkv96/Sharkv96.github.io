package io.github.sharkv96.kitchentimer.alarm

import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import io.github.sharkv96.kitchentimer.R
import io.github.sharkv96.kitchentimer.data.Sounds
import io.github.sharkv96.kitchentimer.data.TimerItem
import io.github.sharkv96.kitchentimer.data.TimerRepository
import io.github.sharkv96.kitchentimer.data.TimerState

/** Служба переднего плана: пока хоть один таймер звонит, играет звук и вибрирует. */
class RingService : Service() {

    private var player: MediaPlayer? = null
    private var playingUri: String? = null
    private var vibrating = false
    private var wakeLock: PowerManager.WakeLock? = null
    private var focus: AudioFocusRequest? = null
    private val handler = Handler(Looper.getMainLooper())
    private val autoStop = Runnable { TimerRepository.get(this).stopAllRinging() }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val repo = TimerRepository.get(this)
        val ringing = repo.timers.value.filter { it.state == TimerState.RINGING }
        if (ringing.isEmpty()) {
            // startForeground обязателен после startForegroundService, даже если звонить уже нечего
            startInForeground(listOf(TimerItem(0, "Таймер", 0, 0)))
            shutdown()
            return START_NOT_STICKY
        }
        startInForeground(ringing)
        isRunning = true

        if (wakeLock == null) {
            wakeLock = getSystemService(PowerManager::class.java)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "KitchenTimer:ring")
                .apply { acquire(15 * 60_000L) }
        }

        val soundTimer = ringing.firstOrNull { it.sound }
        if (soundTimer == null) stopSound() else if (soundTimer.soundUri != playingUri) play(soundTimer.soundUri)
        if (ringing.any { it.vibrate }) startVibration() else stopVibration()

        val since = ringing.minOf { it.ringingSince }.takeIf { it > 0 } ?: System.currentTimeMillis()
        val stopAt = since + repo.settings.value.ringMinutes * 60_000L
        handler.removeCallbacks(autoStop)
        handler.postDelayed(autoStop, (stopAt - System.currentTimeMillis()).coerceAtLeast(1000))
        return START_NOT_STICKY
    }

    private fun startInForeground(ringing: List<TimerItem>) {
        val n = Notifications.ringing(this, ringing)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(Notifications.RING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        } else {
            startForeground(Notifications.RING_ID, n)
        }
    }

    private fun play(uriString: String) {
        stopSound()
        val uri = resolve(uriString)
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val am = getSystemService(AudioManager::class.java)
        focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attrs).build().also { am.requestAudioFocus(it) }
        // Выбранный звук → колокольчик → будильник телефона → рингтон: тишины быть не должно
        val candidates = listOf(uri, resolve(Sounds.BELL), resolve(Sounds.SYSTEM_ALARM),
            RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)).distinct()
        for (u in candidates) {
            player = try {
                MediaPlayer().apply {
                    setAudioAttributes(attrs)
                    setDataSource(this@RingService, u)
                    isLooping = true
                    prepare()
                    start()
                }
            } catch (e: Exception) {
                Log.w("RingService", "Не удалось воспроизвести $u", e)
                null
            }
            if (player != null) break
        }
        playingUri = uriString
    }

    private fun resolve(s: String): Uri = when (s) {
        Sounds.BELL -> Uri.parse("android.resource://$packageName/${R.raw.bell}")
        Sounds.BEEP -> Uri.parse("android.resource://$packageName/${R.raw.beep}")
        Sounds.SYSTEM_ALARM -> RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: Uri.parse("android.resource://$packageName/${R.raw.bell}")
        else -> Uri.parse(s)
    }

    private fun stopSound() {
        player?.runCatching { stop(); release() }
        player = null
        playingUri = null
        focus?.let { getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) }
        focus = null
    }

    @Suppress("DEPRECATION")
    private fun startVibration() {
        if (vibrating) return
        val v = getSystemService(Vibrator::class.java) ?: return
        val attrs = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
        v.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 600, 400), 0), attrs)
        vibrating = true
    }

    private fun stopVibration() {
        if (!vibrating) return
        getSystemService(Vibrator::class.java)?.cancel()
        vibrating = false
    }

    private fun shutdown() {
        handler.removeCallbacks(autoStop)
        stopSound()
        stopVibration()
        wakeLock?.runCatching { if (isHeld) release() }
        wakeLock = null
        isRunning = false
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        handler.removeCallbacks(autoStop)
        stopSound()
        stopVibration()
        wakeLock?.runCatching { if (isHeld) release() }
        isRunning = false
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }

    companion object {
        @Volatile var isRunning = false
            private set

        fun sync(context: Context, timers: List<TimerItem>) {
            val ringing = timers.filter { it.state == TimerState.RINGING }
            if (ringing.isEmpty()) {
                context.getSystemService(NotificationManager::class.java).cancel(Notifications.RING_ID)
                if (isRunning) context.stopService(Intent(context, RingService::class.java))
                isRunning = false
                return
            }
            try {
                context.startForegroundService(Intent(context, RingService::class.java))
            } catch (e: Exception) {
                // Android может запретить запуск службы (например, сразу после перезагрузки).
                // Тогда хотя бы показываем уведомление.
                Log.w("RingService", "Служба сигнала не запущена", e)
                if (ringing.isNotEmpty()) runCatching {
                    context.getSystemService(NotificationManager::class.java)
                        .notify(Notifications.RING_ID, Notifications.ringing(context, ringing))
                }
            }
        }
    }
}
