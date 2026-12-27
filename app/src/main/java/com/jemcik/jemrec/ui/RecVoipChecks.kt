// RecVoIP: the checklist in Diagnostics, and home's card when a check fails.
package com.jemcik.jemrec.ui

import android.content.Context
import android.os.PowerManager
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.material3.MaterialTheme
import androidx.core.content.edit
import com.jemcik.jemrec.Prefs
import com.jemcik.jemrec.R
import com.jemcik.jemrec.calls.VoipApps
import com.jemcik.jemrec.calls.VoipCallNotes
import com.jemcik.jemrec.capture.DebugNotificationCleaner
import com.jemcik.jemrec.text.counted
import com.jemcik.jemrec.text.listed
import com.jemcik.jemrec.text.words
import com.jemcik.jemrec.ui.theme.JemRecColors

/**
 * RecVoIP's checklist: everything this app needs from Android, each green,
 * amber or red, with where to put it right. Shown in Diagnostics; a red one
 * puts a card on home, until the user puts it away - and again when another
 * check goes red, so what an update or a restart switched off is seen.
 */
internal object RecVoipChecks {

    private const val KEY_PAIRED_AT = "recvoip_paired_at"
    private const val KEY_SEEN_BAD = "recvoip_checks_seen_bad"
    private const val DAY_MS = 86_400_000L

    /** Pairing accepted: from then Android counts its days. */
    fun markPaired(context: Context) {
        Prefs.of(context).edit { putLong(KEY_PAIRED_AT, System.currentTimeMillis()) }
    }

    /** When this app was last paired, as it saw it; 0 if not since 1.17.3. */
    fun pairedAt(context: Context): Long = Prefs.of(context).getLong(KEY_PAIRED_AT, 0L)

    /** Battery set to Unrestricted: Android's battery optimisation skips it. */
    fun batteryUnrestricted(context: Context): Boolean =
        context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)

    /** Show who called on: whether its listener is bound now - access alone
     *  is not that (a listener Android dropped keeps it). Null with it off. */
    fun namesListening(context: Context): Boolean? =
        if (!VoipCallNotes.enabled(context)) null
        else DebugNotificationCleaner.accessGranted(context) && DebugNotificationCleaner.listening()

    /** The failing checks the user put home's card away over. */
    fun seenBad(context: Context): Set<String> =
        Prefs.of(context).getStringSet(KEY_SEEN_BAD, emptySet()).orEmpty()

    fun setSeenBad(context: Context, keys: Set<String>) {
        Prefs.of(context).edit { putStringSet(KEY_SEEN_BAD, keys) }
    }

    /** Days left before Android forgets the pairing, or null where unknown
     *  or kept. Pure. */
    internal fun daysLeft(pairedAt: Long, days: Int, now: Long): Int? {
        if (pairedAt <= 0L || pairedAt > now) return null
        val left = days * DAY_MS - (now - pairedAt)
        return if (left <= 0) 0 else ((left + DAY_MS - 1) / DAY_MS).toInt()
    }
}

internal enum class CheckLevel { OK, WARN, BAD, OFF }

internal enum class CheckFix { START_RECORDER, APP_INFO, NOTIFICATIONS, OVERLAY, SETTINGS, MESSENGER_CALLS, RECONNECT_NAMES, WHOSE_CALLS }

internal data class Check(
    val key: String,
    val title: String,
    val level: CheckLevel,
    val detail: String,
    val fix: CheckFix? = null,
)

/** Every check, as [state] has them read. Pure. */
internal fun recvoipChecks(state: UiState, now: Long = System.currentTimeMillis()): List<Check> = buildList {
    add(
        when {
            !state.enabled -> Check("recorder", words(R.string.recvoip_check_recording), CheckLevel.BAD, words(R.string.recvoip_check_recorder_off), CheckFix.SETTINGS)
            state.daemonRunning -> Check("recorder", words(R.string.recvoip_check_recording), CheckLevel.OK, words(R.string.recvoip_check_recorder_running))
            else -> Check("recorder", words(R.string.recvoip_check_recording), CheckLevel.BAD, words(R.string.recvoip_check_recorder_down), CheckFix.START_RECORDER)
        },
    )
    add(
        when {
            state.batteryRestricted == true ->
                Check("battery", words(R.string.recvoip_check_battery), CheckLevel.BAD, words(R.string.recvoip_check_battery_restricted), CheckFix.APP_INFO)
            state.batteryUnrestricted == true -> Check("battery", words(R.string.recvoip_check_battery), CheckLevel.OK, words(R.string.recvoip_check_battery_unrestricted))
            state.batteryUnrestricted == false ->
                Check("battery", words(R.string.recvoip_check_battery), CheckLevel.WARN, words(R.string.recvoip_check_battery_optimised), CheckFix.APP_INFO)
            else -> Check("battery", words(R.string.recvoip_check_battery), CheckLevel.OFF, words(R.string.recvoip_check_not_read))
        },
    )
    val n = state.notificationSwitches
    add(
        when {
            n == null -> Check("notifications", words(R.string.recvoip_check_notifications), CheckLevel.OFF, words(R.string.recvoip_check_not_read))
            n.all -> Check("notifications", words(R.string.recvoip_check_notifications), CheckLevel.BAD, words(R.string.recvoip_check_notifications_off), CheckFix.NOTIFICATIONS)
            n.askFirst && !state.automatic ->
                Check("notifications", words(R.string.recvoip_check_notifications), CheckLevel.BAD, words(R.string.recvoip_check_notifications_question_off), CheckFix.NOTIFICATIONS)
            n.askFirst || n.problems || (n.askFirstQuiet && !state.automatic) ->
                Check("notifications", words(R.string.recvoip_check_notifications), CheckLevel.WARN, words(R.string.recvoip_check_notifications_some_off), CheckFix.NOTIFICATIONS)
            else -> Check("notifications", words(R.string.recvoip_check_notifications), CheckLevel.OK, words(R.string.recvoip_check_allowed))
        },
    )
    add(
        when {
            !state.callButton -> Check("overlay", words(R.string.recvoip_check_overlay), CheckLevel.OFF, words(R.string.recvoip_check_overlay_not_needed))
            state.overlayAllowed == true -> Check("overlay", words(R.string.recvoip_check_overlay), CheckLevel.OK, words(R.string.recvoip_check_overlay_allowed))
            state.overlayAllowed == false ->
                Check("overlay", words(R.string.recvoip_check_overlay), CheckLevel.BAD, words(R.string.recvoip_check_overlay_not_allowed), CheckFix.OVERLAY)
            else -> Check("overlay", words(R.string.recvoip_check_overlay), CheckLevel.OFF, words(R.string.recvoip_check_not_read))
        },
    )
    add(
        if (state.folderLost) {
            Check("folder", words(R.string.recvoip_check_folder), CheckLevel.BAD, words(R.string.recvoip_check_folder_lost), CheckFix.SETTINGS)
        } else {
            Check("folder", words(R.string.recvoip_check_folder), CheckLevel.OK, state.folder.ifEmpty { words(R.string.recvoip_check_folder_reachable) })
        },
    )
    add(
        if (state.canReadAudio) {
            Check("audio", words(R.string.recvoip_check_audio), CheckLevel.OK, words(R.string.recvoip_check_audio_allowed))
        } else {
            Check("audio", words(R.string.recvoip_check_audio), CheckLevel.WARN, words(R.string.recvoip_check_audio_not_allowed), CheckFix.APP_INFO)
        },
    )
    add(
        when {
            !state.voipNames -> Check("names", words(R.string.recvoip_check_names), CheckLevel.OFF, words(R.string.recvoip_check_names_off), CheckFix.MESSENGER_CALLS)
            state.namesListening == true -> Check("names", words(R.string.recvoip_check_names), CheckLevel.OK, words(R.string.recvoip_check_names_listening))
            state.namesListening == false ->
                Check("names", words(R.string.recvoip_check_names), CheckLevel.BAD, words(R.string.recvoip_check_names_dropped), CheckFix.RECONNECT_NAMES)
            else -> Check("names", words(R.string.recvoip_check_names), CheckLevel.OFF, words(R.string.recvoip_check_not_read))
        },
    )
    val installed = state.voipInstalled.map { it.pkg }.toSet()
    val on = VoipApps.KNOWN.filter { it.pkg in state.voipEnabled && it.pkg in installed }
    add(
        if (on.isEmpty()) {
            Check("messengers", words(R.string.recvoip_check_messengers), CheckLevel.BAD, words(R.string.recvoip_check_messengers_none), CheckFix.MESSENGER_CALLS)
        } else {
            Check("messengers", words(R.string.recvoip_check_messengers), CheckLevel.OK, listed(on.map { it.settingsName }))
        },
    )
    val left = RecVoipChecks.daysLeft(state.pairedAt, state.pairingDays, now)
    add(
        when {
            state.pairingKept -> Check("pairing", words(R.string.recvoip_check_pairing), CheckLevel.OK, words(R.string.recvoip_check_pairing_kept))
            left == null ->
                Check("pairing", words(R.string.recvoip_check_pairing), CheckLevel.WARN, counted(R.plurals.recvoip_check_pairing_days, state.pairingDays), CheckFix.SETTINGS)
            left <= 1 ->
                Check("pairing", words(R.string.recvoip_check_pairing), CheckLevel.BAD, words(R.string.recvoip_check_pairing_within_day), CheckFix.SETTINGS)
            else ->
                Check("pairing", words(R.string.recvoip_check_pairing), CheckLevel.WARN, counted(R.plurals.recvoip_check_pairing_left, left), CheckFix.SETTINGS)
        },
    )
    if (state.phoneCalls) {
        add(
            if (state.canReadCallLog && state.canReadContacts) {
                Check("calllog", words(R.string.recvoip_check_calllog), CheckLevel.OK, words(R.string.recvoip_check_allowed))
            } else {
                Check("calllog", words(R.string.recvoip_check_calllog), CheckLevel.WARN, words(R.string.recvoip_check_calllog_not_allowed), CheckFix.WHOSE_CALLS)
            },
        )
    }
}

/** Whether [state] holds a reading's answers yet: before one, the recorder
 *  reads as not running and the rest as not known. */
internal fun checksRead(state: UiState): Boolean = state.notificationSwitches != null && !state.starting

/** The red checks home's card is about: none put away yet. Pure. */
internal fun newBadChecks(checks: List<Check>, seen: Set<String>): List<Check> =
    checks.filter { it.level == CheckLevel.BAD && it.key !in seen }

@Composable
internal fun checkColor(level: CheckLevel): Color = when (level) {
    CheckLevel.OK -> JemRecColors.play
    CheckLevel.WARN -> Color(0xFFE0A030)
    CheckLevel.BAD -> MaterialTheme.colorScheme.error
    CheckLevel.OFF -> MaterialTheme.colorScheme.outline
}

/** Home's card: the red checks not put away, and the way to Diagnostics. */
@Composable
internal fun FailedChecksCard(bad: List<Check>, onOpen: () -> Unit, onNotNow: () -> Unit) {
    NoticeCard(
        title = counted(R.plurals.recvoip_checks_off, bad.size),
        text = bad.joinToString("\n") { words(R.string.recvoip_check_line, it.title, it.detail) } +
            "\n\n" + words(R.string.recvoip_checks_off_text),
        action = words(R.string.recvoip_checks_open),
        onAction = onOpen,
        onNotNow = onNotNow,
    )
}

/** Diagnostics' list of checks: a row each, tapping one that can be put
 *  right goes where it is. */
@Composable
internal fun RecVoipChecksGroup(state: UiState, vm: MainViewModel, modifier: Modifier = Modifier) {
    Column(modifier) {
        SettingsGroup(words(R.string.recvoip_checks_title)) {
            for (check in recvoipChecks(state)) {
                row {
                    SettingsRow(
                        title = check.title,
                        summary = check.detail,
                        summaryColor = if (check.level == CheckLevel.BAD) {
                            MaterialTheme.colorScheme.error
                        } else {
                            MaterialTheme.colorScheme.onSurfaceVariant
                        },
                        leading = { StatusDot(checkColor(check.level)) },
                        onClick = check.fix?.let { fix -> { vm.fixCheck(fix) } },
                    )
                }
            }
        }
    }
}
