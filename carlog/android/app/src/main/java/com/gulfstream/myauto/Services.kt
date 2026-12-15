package com.gulfstream.myauto

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.RemoteInput
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream
import kotlin.math.max
import kotlin.math.min

/* ---------------- photos ---------------- */

object Photos {
    /** Copies a picked or captured image into app storage as a JPEG no larger than [maxSide]. Returns the file name. */
    fun import(ctx: Context, uri: Uri, maxSide: Int = 1600): String? = runCatching {
        val bmp = ImageDecoder.decodeBitmap(ImageDecoder.createSource(ctx.contentResolver, uri)) { dec, info, _ ->
            val w = info.size.width; val h = info.size.height
            val k = min(1.0, maxSide.toDouble() / max(w, h))
            dec.setTargetSize(max(1, (w * k).toInt()), max(1, (h * k).toInt()))
            dec.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        }
        val name = uid() + ".jpg"
        File(Repo.photoDir, name).outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 82, it) }
        name
    }.getOrNull()

    fun load(name: String, maxSide: Int): Bitmap? = runCatching {
        val f = File(Repo.photoDir, name)
        if (!f.exists()) return null
        ImageDecoder.decodeBitmap(ImageDecoder.createSource(f)) { dec, info, _ ->
            val w = info.size.width; val h = info.size.height
            val k = min(1.0, maxSide.toDouble() / max(w, h))
            dec.setTargetSize(max(1, (w * k).toInt()), max(1, (h * k).toInt()))
        }
    }.getOrNull()

    /** Cuts a square around ([cx], [cy]) with side [side] (all as fractions of the bitmap; side of its shorter edge) and saves it. */
    fun crop(src: String, cx: Float, cy: Float, side: Float, out: Int = 600): String? = runCatching {
        val b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(File(Repo.photoDir, src))) { dec, _, _ -> dec.allocator = ImageDecoder.ALLOCATOR_SOFTWARE }
        val s = side * min(b.width, b.height)
        val l = cx * b.width - s / 2; val t = cy * b.height - s / 2
        val r = android.graphics.Rect(l.toInt().coerceAtLeast(0), t.toInt().coerceAtLeast(0),
            (l + s).toInt().coerceAtMost(b.width), (t + s).toInt().coerceAtMost(b.height))
        val o = min(out, r.width())
        val dst = Bitmap.createBitmap(o, o, Bitmap.Config.ARGB_8888)
        android.graphics.Canvas(dst).drawBitmap(b, r, android.graphics.Rect(0, 0, o, o), android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG))
        val name = uid() + ".jpg"
        File(Repo.photoDir, name).outputStream().use { dst.compress(Bitmap.CompressFormat.JPEG, 88, it) }
        name
    }.getOrNull()

    fun cameraUri(ctx: Context): Uri {
        val dir = File(ctx.cacheDir, "cam").apply { mkdirs() }
        val f = File(dir, "shot.jpg")
        return FileProvider.getUriForFile(ctx, ctx.packageName + ".files", f)
    }
}

/* ---------------- backup ---------------- */

object Backup {
    fun export(ctx: Context, uri: Uri): Boolean = runCatching {
        val d = Repo.data
        ctx.contentResolver.openOutputStream(uri)!!.use { os ->
            ZipOutputStream(os).use { z ->
                z.putNextEntry(ZipEntry("data.json")); z.write(d.toJson().toString(1).toByteArray()); z.closeEntry()
                val names = (d.recs.flatMap { it.photos } + d.cars.flatMap { listOfNotNull(it.photo, it.photoSrc) }).toSet()
                for (n in names) {
                    val f = File(Repo.photoDir, n)
                    if (!f.exists()) continue
                    z.putNextEntry(ZipEntry("photos/$n")); f.inputStream().use { it.copyTo(z) }; z.closeEntry()
                }
            }
        }
        true
    }.getOrDefault(false)

    /** Reads and checks a backup; nothing is changed until [apply] is called. */
    fun read(ctx: Context, uri: Uri): Pair<AppData, File>? = runCatching {
        val tmp = File(ctx.cacheDir, "restore").apply { deleteRecursively(); mkdirs() }
        var data: AppData? = null
        ctx.contentResolver.openInputStream(uri)!!.use { ins ->
            ZipInputStream(ins).use { z ->
                while (true) {
                    val e = z.nextEntry ?: break
                    val base = File(e.name).name
                    when {
                        e.isDirectory -> {}
                        e.name == "data.json" -> data = parseData(JSONObject(z.readBytes().toString(Charsets.UTF_8)))
                        e.name.startsWith("photos/") && base.isNotEmpty() -> File(tmp, base).outputStream().use { z.copyTo(it) }
                    }
                }
            }
        }
        data?.let { it to tmp }
    }.getOrNull()

    fun apply(d: AppData, photos: File) {
        photos.listFiles()?.forEach { it.copyTo(File(Repo.photoDir, it.name), overwrite = true) }
        photos.deleteRecursively()
        Repo.replace(d.copy(s = d.s.copy(notified = emptyMap(), lastAsk = System.currentTimeMillis())))
    }
}

/* ---------------- notifications ---------------- */

object Notif {
    private const val CH_REM = "rem"
    private const val CH_ODO = "odo"
    const val ID_ODO = 1000

    fun setup(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_REM, ctx.getString(R.string.ch_rem), NotificationManager.IMPORTANCE_DEFAULT))
        nm.createNotificationChannel(NotificationChannel(CH_ODO, ctx.getString(R.string.ch_odo), NotificationManager.IMPORTANCE_DEFAULT))
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(
            "daily", ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<DailyWorker>(1, TimeUnit.DAYS).build(),
        )
    }

    fun allowed(ctx: Context) = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun openApp(ctx: Context, code: Int, odo: Boolean = false): PendingIntent =
        PendingIntent.getActivity(ctx, code, Intent(ctx, MainActivity::class.java).putExtra("askOdo", odo)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    fun run(ctx: Context) {
        val d = Repo.data
        if (!allowed(ctx)) return
        val nm = NotificationManagerCompat.from(ctx)
        // Reminders: notify when an item becomes "soon" or "overdue", once per state and record.
        val seen = mutableMapOf<String, String>()
        var newState = false
        for (c in d.cars) {
            val rs = ctx.reminders(d, c).filter { it.st == St.OVER || it.st == St.SOON }
            var fresh = false
            for (r in rs) {
                val k = c.id + "|" + r.key
                val sig = r.st.name + "|" + r.last?.id
                seen[k] = sig
                if (d.s.notified[k] != sig) fresh = true
            }
            if (fresh && d.s.push) {
                val over = rs.filter { it.st == St.OVER }.joinToString(", ") { it.name }
                val soon = rs.filter { it.st == St.SOON }.joinToString(", ") { it.name }
                val text = listOfNotNull(
                    over.takeIf { it.isNotEmpty() }?.let { ctx.getString(R.string.n_over, it) },
                    soon.takeIf { it.isNotEmpty() }?.let { ctx.getString(R.string.n_soon, it) },
                ).joinToString("\n")
                @Suppress("MissingPermission")
                nm.notify(c.id.hashCode(), NotificationCompat.Builder(ctx, CH_REM)
                    .setSmallIcon(R.drawable.ic_notif)
                    .setContentTitle(ctx.getString(R.string.n_rem_title, carName(c)))
                    .setContentText(text).setStyle(NotificationCompat.BigTextStyle().bigText(text))
                    .setContentIntent(openApp(ctx, 1)).setAutoCancel(true).build())
            }
            if (fresh) newState = true
        }
        if (newState || seen != d.s.notified) Repo.update { it.copy(s = it.s.copy(notified = seen)) }

        // Mileage request.
        val days = when (d.s.ask) { "w1" -> 7; "w2" -> 14; "m1" -> 30; else -> 0 }
        val c = d.car()
        if (days > 0 && c != null && System.currentTimeMillis() - d.s.lastAsk >= days * 86_400_000L - 3_600_000L) {
            askOdo(ctx, c)
            Repo.update { it.copy(s = it.s.copy(lastAsk = System.currentTimeMillis())) }
        }
    }

    fun askOdo(ctx: Context, c: Car) {
        if (!allowed(ctx)) return
        val input = RemoteInput.Builder(OdoReceiver.KEY).setLabel(ctx.getString(R.string.odo)).build()
        val pi = PendingIntent.getBroadcast(ctx, 7, Intent(ctx, OdoReceiver::class.java).putExtra("car", c.id),
            PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val action = NotificationCompat.Action.Builder(R.drawable.ic_notif, ctx.getString(R.string.odo), pi)
            .addRemoteInput(input).setAllowGeneratedReplies(false).build()
        @Suppress("MissingPermission")
        NotificationManagerCompat.from(ctx).notify(ID_ODO, NotificationCompat.Builder(ctx, CH_ODO)
            .setSmallIcon(R.drawable.ic_notif)
            .setContentTitle(ctx.getString(R.string.n_odo_title))
            .setContentText(ctx.getString(R.string.n_odo_text, carName(c), ctx.fmtDist(carOdo(Repo.data, c), c)))
            .setContentIntent(openApp(ctx, 2, odo = true)).addAction(action).setAutoCancel(true).build())
    }

    fun odoDone(ctx: Context, text: String) {
        if (!allowed(ctx)) return
        @Suppress("MissingPermission")
        NotificationManagerCompat.from(ctx).notify(ID_ODO, NotificationCompat.Builder(ctx, CH_ODO)
            .setSmallIcon(R.drawable.ic_notif).setContentTitle(text).setTimeoutAfter(5000).build())
    }
}

class DailyWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        Repo.init(applicationContext)
        Notif.run(applicationContext)
        Repo.cleanPhotos()
        return Result.success()
    }
}

class OdoReceiver : BroadcastReceiver() {
    companion object { const val KEY = "odo" }

    override fun onReceive(ctx: Context, intent: Intent) {
        Repo.init(ctx)
        val v = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(KEY)?.toString()?.filter { it.isDigit() }?.toLongOrNull()
        val c = Repo.data.cars.firstOrNull { it.id == intent.getStringExtra("car") } ?: return
        if (v == null || v < lastRecOdo(Repo.data, c)) {
            Notif.odoDone(ctx, ctx.getString(R.string.n_odo_bad, ctx.getString(R.string.odo_less)))
            return
        }
        Repo.update { d -> d.copy(cars = d.cars.map { if (it.id == c.id) it.copy(odo = v, odoDate = today()) else it }) }
        Notif.odoDone(ctx, ctx.getString(R.string.n_odo_saved, ctx.fmtDist(v, c)))
    }
}
