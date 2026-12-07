package io.github.sharkv96.kitchentimer.ui

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationManager
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.OpenableColumns
import android.provider.Settings
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.sharkv96.kitchentimer.alarm.AlarmScheduler
import io.github.sharkv96.kitchentimer.data.ThemeMode
import io.github.sharkv96.kitchentimer.data.TimerRepository
import io.github.sharkv96.kitchentimer.data.TimerState
import io.github.sharkv96.kitchentimer.widget.TimerWidget
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {

    private val repo by lazy { TimerRepository.get(this) }
    private var focusId by mutableStateOf<Long?>(null)
    private var showSettings by mutableStateOf(false)
    private var reliability by mutableStateOf(Reliability(true, null, null, true))
    private var pickingFor = -1L

    private val notifPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        refreshReliability()
    }

    private val ringtonePicker = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        @Suppress("DEPRECATION")
        val uri: Uri? = r.data?.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
        if (uri != null && pickingFor >= 0) {
            val title = runCatching { RingtoneManager.getRingtone(this, uri).getTitle(this) }.getOrNull() ?: "Мелодия"
            repo.setSoundSource(pickingFor, uri.toString(), title)
        }
    }

    private val filePicker = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null && pickingFor >= 0) {
            runCatching { contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION) }
            val name = contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
                if (it.moveToFirst()) it.getString(0) else null
            } ?: "Свой файл"
            repo.setSoundSource(pickingFor, uri.toString(), name.substringBeforeLast('.'))
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleIntent(intent)
        if (savedInstanceState == null && Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) notifPermission.launch(Manifest.permission.POST_NOTIFICATIONS)

        setContent {
            val timers by repo.timers.collectAsStateWithLifecycle()
            val settings by repo.settings.collectAsStateWithLifecycle()
            var now by androidx.compose.runtime.remember { mutableLongStateOf(System.currentTimeMillis()) }
            val anyRunning = timers.any { it.state == TimerState.RUNNING || it.state == TimerState.RINGING }
            LaunchedEffect(anyRunning) {
                while (true) {
                    now = System.currentTimeMillis()
                    if (!anyRunning) break
                    delay(200)
                }
            }
            LaunchedEffect(timers) { now = System.currentTimeMillis() }
            LaunchedEffect(settings.keepScreenOn) {
                if (settings.keepScreenOn) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
            val dark = when (settings.theme) {
                ThemeMode.SYSTEM -> isSystemInDarkTheme()
                ThemeMode.LIGHT -> false
                ThemeMode.DARK -> true
            }
            androidx.compose.runtime.DisposableEffect(dark) {
                // Цвет значков строки состояния под выбранную тему, а не под системную
                val style = if (dark) androidx.activity.SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
                else androidx.activity.SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT)
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
                onDispose {}
            }
            KitchenTheme(settings.theme, settings.glass) {
                if (showSettings) {
                    BackHandler { showSettings = false }
                    SettingsScreen(settings, reliability, versionName(), settingsActions())
                } else {
                    MainScreen(
                        repo = repo, timers = timers, settings = settings, now = now, darkNow = dark,
                        focusTimerId = focusId, onFocusConsumed = { focusId = null },
                        onOpenSettings = { refreshReliability(); showSettings = true },
                        onPickRingtone = { id ->
                            pickingFor = id
                            ringtonePicker.launch(Intent(RingtoneManager.ACTION_RINGTONE_PICKER)
                                .putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALARM or RingtoneManager.TYPE_RINGTONE or RingtoneManager.TYPE_NOTIFICATION)
                                .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false)
                                .putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Мелодия таймера"))
                        },
                        onPickFile = { id -> pickingFor = id; filePicker.launch(arrayOf("audio/*")) },
                    )
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        refreshReliability()
        // Если открыли приложение, а таймер звонит, показываем именно его
        repo.timers.value.firstOrNull { it.state == TimerState.RINGING }?.let { focusId = it.id }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIntent(intent)
    }

    private fun handleIntent(intent: Intent?) {
        val id = intent?.getLongExtra(AlarmScheduler.EXTRA_ID, -1) ?: -1
        if (id >= 0) focusId = id
    }

    private fun versionName(): String =
        runCatching { packageManager.getPackageInfo(packageName, 0).versionName }.getOrNull() ?: "?"

    private fun refreshReliability() {
        val nm = getSystemService(NotificationManager::class.java)
        val am = getSystemService(AlarmManager::class.java)
        val pm = getSystemService(PowerManager::class.java)
        reliability = Reliability(
            notifications = nm.areNotificationsEnabled(),
            exactAlarms = if (Build.VERSION.SDK_INT >= 31) AlarmScheduler.canScheduleExact(am) else null,
            fullScreen = if (Build.VERSION.SDK_INT >= 34) nm.canUseFullScreenIntent() else null,
            batteryUnrestricted = pm.isIgnoringBatteryOptimizations(packageName),
            alarmVolumeOn = getSystemService(android.media.AudioManager::class.java)
                .getStreamVolume(android.media.AudioManager.STREAM_ALARM) > 0,
        )
    }

    private fun pkgUri() = Uri.parse("package:$packageName")

    private fun open(intent: Intent) {
        runCatching { startActivity(intent) }.onFailure {
            startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkgUri()))
        }
    }

    private fun settingsActions() = SettingsActions(
        setTheme = { m -> repo.updateSettings { it.copy(theme = m) } },
        setGlass = { g -> repo.updateSettings { it.copy(glass = g) } },
        setLeftHanded = { v -> repo.updateSettings { it.copy(leftHanded = v) } },
        setKeepScreenOn = { v -> repo.updateSettings { it.copy(keepScreenOn = v) } },
        setRingMinutes = { v -> repo.updateSettings { it.copy(ringMinutes = v) } },
        fixNotifications = {
            if (Build.VERSION.SDK_INT >= 33 &&
                ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) notifPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
            else open(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
        },
        fixExactAlarms = {
            if (Build.VERSION.SDK_INT >= 31) open(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkgUri()))
        },
        fixFullScreen = {
            if (Build.VERSION.SDK_INT >= 34) open(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkgUri()))
        },
        fixBattery = {
            @Suppress("BatteryLife")
            open(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, pkgUri()))
        },
        openAppInfo = { open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkgUri())) },
        fixVolume = {
            // Показывает системный ползунок громкости будильника
            getSystemService(android.media.AudioManager::class.java).adjustStreamVolume(
                android.media.AudioManager.STREAM_ALARM, android.media.AudioManager.ADJUST_RAISE,
                android.media.AudioManager.FLAG_SHOW_UI,
            )
            refreshReliability()
        },
        addWidget = getSystemService(AppWidgetManager::class.java)
            ?.takeIf { it.isRequestPinAppWidgetSupported }
            ?.let { awm -> { awm.requestPinAppWidget(ComponentName(this, TimerWidget::class.java), null, null); Unit } },
        back = { showSettings = false },
    )
}
