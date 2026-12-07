package io.github.sharkv96.kitchentimer.data

import android.content.Context
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import io.github.sharkv96.kitchentimer.R

/**
 * Источники звука:
 *  asset:имя.mp3   – мелодии из assets/sounds (встроены в приложение)
 *  builtin:beep    – синтезированная пищалка
 *  system:alarm    – будильник телефона
 *  system:ringtone – рингтон телефона
 *  content://…     – мелодия телефона или файл, выбранные пользователем
 */
object Sounds {
    const val BELL = "asset:bell.mp3"
    const val LEGACY_BELL = "builtin:bell"
    const val BEEP = "builtin:beep"
    const val SYSTEM_ALARM = "system:alarm"
    const val SYSTEM_RINGTONE = "system:ringtone"
    const val BELL_TITLE = "Колокольчик"

    private val titles = mapOf(
        "bell" to BELL_TITLE,
        "bell_high" to "Высокий колокольчик",
        "alarm_clock_ringing" to "Механический будильник",
        "boiling_whistling" to "Свисток чайника",
        "burning" to "Пригорает",
        "church_bell" to "Церковный колокол",
        "garden_chimes" to "Музыка ветра",
        "mlg_horns" to "Горны",
        "police_siren" to "Полицейская сирена",
        "prometheus" to "Прометей",
        "siren" to "Сирена",
        "train" to "Поезд",
        "wine_glass" to "Бокал",
    )

    fun titleOf(file: String): String {
        val base = file.substringBeforeLast('.')
        return titles[base] ?: base.replace('_', ' ').replaceFirstChar { it.uppercase() }
    }

    /** Встроенные мелодии: колокольчик первым, остальные по алфавиту названий. */
    fun builtIn(context: Context): List<Pair<String, String>> {
        val files = context.assets.list("sounds").orEmpty().filter { it.endsWith(".mp3") || it.endsWith(".ogg") || it.endsWith(".wav") }
        val list = files.map { "asset:$it" to titleOf(it) }.sortedBy { it.second }
        val (bell, rest) = list.partition { it.first == BELL }
        return bell + rest + listOf(BEEP to "Пищалка", SYSTEM_ALARM to "Будильник телефона")
    }

    fun isBuiltIn(uri: String) = uri.startsWith("asset:") || uri == BEEP || uri == SYSTEM_ALARM || uri == SYSTEM_RINGTONE

    /** Задаёт источник для MediaPlayer. Бросает исключение, если звук недоступен. */
    fun setSource(mp: MediaPlayer, context: Context, uri: String) {
        when {
            uri.startsWith("asset:") -> context.assets.openFd("sounds/" + uri.removePrefix("asset:")).use {
                mp.setDataSource(it.fileDescriptor, it.startOffset, it.length)
            }
            uri == BEEP -> mp.setDataSource(context, Uri.parse("android.resource://${context.packageName}/${R.raw.beep}"))
            uri == SYSTEM_ALARM -> mp.setDataSource(
                context,
                RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: error("нет мелодии будильника"),
            )
            uri == SYSTEM_RINGTONE -> mp.setDataSource(
                context, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE) ?: error("нет рингтона"),
            )
            else -> mp.setDataSource(context, Uri.parse(uri))
        }
    }
}
