package com.gulfstream.myauto

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.OutOfQuotaPolicy
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import kotlinx.coroutines.delay
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/** Facts the background work records about itself, kept out of data.json and its backups. */
object Diag {
    private fun p(ctx: Context) = ctx.getSharedPreferences("diag", Context.MODE_PRIVATE)
    fun markRun(ctx: Context) = p(ctx).edit().putLong("run", System.currentTimeMillis()).apply()
    fun lastRun(ctx: Context) = p(ctx).getLong("run", 0L)
    fun markTest(ctx: Context) = p(ctx).edit().putLong("test", System.currentTimeMillis()).apply()
    fun lastTest(ctx: Context) = p(ctx).getLong("test", 0L)
    const val TEST_ID = 999

    /** Runs a background job now; it only posts a test notification. */
    fun test(ctx: Context) {
        WorkManager.getInstance(ctx).enqueue(OneTimeWorkRequestBuilder<TestWorker>()
            .setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST).build())
    }
}

class TestWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        val ctx = applicationContext
        Diag.markTest(ctx)
        if (Notif.allowed(ctx)) {
            @SuppressLint("MissingPermission")
            NotificationManagerCompat.from(ctx).notify(Diag.TEST_ID, NotificationCompat.Builder(ctx, Notif.CH_REM)
                .setSmallIcon(R.drawable.ic_notif).setContentTitle(ctx.getString(R.string.dg_test_title))
                .setContentText(ctx.getString(R.string.dg_test_text)).setAutoCancel(true).setTimeoutAfter(60_000).build())
        }
        return Result.success()
    }
}

enum class Lvl { OK, WARN, BAD, MANUAL }

class Check(val title: String, val state: String, val lvl: Lvl, val open: (() -> Unit)?)

private fun hm(ms: Long): String {
    val t = LocalDateTime.ofInstant(Instant.ofEpochMilli(ms), ZoneId.systemDefault())
    return dmy(t.toLocalDate()) + " " + t.format(DateTimeFormatter.ofPattern("HH:mm"))
}

fun Context.diagChecks(): List<Check> {
    val g = { id: Int -> getString(id) }
    fun go(i: Intent): () -> Unit = { runCatching { startActivity(i) }.onFailure { startActivity(appInfo()) } }
    val appNotif = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
    val nmc = NotificationManagerCompat.from(this)
    val on = Notif.allowed(this) && nmc.areNotificationsEnabled()
    val out = mutableListOf<Check>()
    out += Check(g(R.string.dg_notif), g(if (on) R.string.dg_allowed else R.string.dg_blocked), if (on) Lvl.OK else Lvl.BAD, go(appNotif))
    val nm = getSystemService(NotificationManager::class.java)
    for ((id, name) in listOf(Notif.CH_REM to R.string.ch_rem, Notif.CH_ODO to R.string.ch_odo)) {
        val ch = nm.getNotificationChannel(id)
        val chOn = ch == null || ch.importance != NotificationManager.IMPORTANCE_NONE
        out += Check(getString(R.string.dg_channel, g(name)), g(if (!on) R.string.dg_blocked_all else if (chOn) R.string.dg_allowed else R.string.dg_blocked),
            if (!on || !chOn) Lvl.BAD else Lvl.OK,
            go(Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName).putExtra(Settings.EXTRA_CHANNEL_ID, id)))
    }
    val free = getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)
    @SuppressLint("BatteryLife")
    val battery = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))
    out += Check(g(R.string.dg_battery), g(if (free) R.string.dg_battery_free else R.string.dg_battery_opt), if (free) Lvl.OK else Lvl.WARN,
        go(if (free) Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS) else battery))
    val restricted = getSystemService(ActivityManager::class.java).isBackgroundRestricted
    out += Check(g(R.string.dg_bg), g(if (restricted) R.string.dg_bg_bad else R.string.dg_bg_ok), if (restricted) Lvl.BAD else Lvl.OK, go(appInfo()))
    out += Check(g(R.string.dg_autostart), g(R.string.dg_autostart_note), Lvl.MANUAL, go(appInfo()))
    val run = Diag.lastRun(this)
    val hours = if (run == 0L) -1 else (System.currentTimeMillis() - run) / 3_600_000
    out += Check(g(R.string.dg_last), when {
        run == 0L -> g(R.string.dg_last_none)
        hours > 48 -> getString(R.string.dg_last_old, hm(run))
        else -> getString(R.string.dg_last_ok, hm(run))
    }, when { run == 0L -> Lvl.MANUAL; hours > 48 -> Lvl.BAD; else -> Lvl.OK }, null)
    return out
}

fun Context.appInfo() = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))

@Composable
fun DiagPage(nav: Nav) {
    val ctx = LocalCtx()
    var tick by remember { mutableIntStateOf(0) }
    // Re-check whenever the user comes back from a system settings screen.
    DisposableEffect(ctx) {
        val lc = (ctx as? ComponentActivity)?.lifecycle
        val obs = LifecycleEventObserver { _, e -> if (e == Lifecycle.Event.ON_RESUME) tick++ }
        lc?.addObserver(obs)
        onDispose { lc?.removeObserver(obs) }
    }
    val checks = remember(tick) { ctx.diagChecks() }
    var testing by remember { mutableStateOf(false) }
    var since by remember { mutableLongStateOf(0L) } // taken before the job is queued: a fast job may finish first
    var result by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(testing) {
        if (!testing) return@LaunchedEffect
        val nm = ctx.getSystemService(NotificationManager::class.java)
        var r: String = ctx.getString(R.string.dg_test_none)
        for (i in 0 until 40) {
            delay(500)
            if (Diag.lastTest(ctx) >= since) {
                r = if (nm.activeNotifications.any { it.id == Diag.TEST_ID }) ctx.getString(R.string.dg_test_ok)
                    else ctx.getString(R.string.dg_test_hidden)
                break
            }
        }
        result = r; testing = false; tick++
    }
    PageScaffold(ctx.getString(R.string.diag), nav) {
        Mut(ctx.getString(R.string.dg_intro))
        H2(ctx.getString(R.string.dg_checks), top = 16.dp)
        Box1 {
            checks.forEachIndexed { i, c ->
                if (i > 0) HorizontalDivider(color = pal.line)
                Row(Modifier.fillMaxWidth().then(if (c.open != null) Modifier.clickable { c.open.invoke() } else Modifier).padding(vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.padding(start = 4.dp, end = 16.dp).size(12.dp).background(when (c.lvl) {
                        Lvl.OK -> Color(0xFF34C77B); Lvl.WARN -> Color(0xFFF0A020); Lvl.BAD -> pal.red; Lvl.MANUAL -> pal.mut }, CircleShape))
                    Column(Modifier.weight(1f)) {
                        Text(c.title, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                        Text(c.state, color = pal.mut, fontSize = 14.sp)
                    }
                    if (c.open != null) Text("›", color = pal.mut, fontSize = 22.sp, modifier = Modifier.padding(start = 8.dp))
                }
            }
        }
        Spacer(Modifier.height(16.dp))
        Btn(ctx.getString(if (testing) R.string.dg_testing else R.string.dg_test), Modifier.fillMaxWidth(), accent = true) {
            if (!testing) { result = null; since = System.currentTimeMillis(); testing = true; Diag.test(ctx) }
        }
        result?.let { Text(it, Modifier.padding(top = 10.dp), fontSize = 14.sp) }
        Mut(ctx.getString(R.string.dg_test_note), 13)
    }
}
