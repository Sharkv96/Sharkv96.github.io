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
import com.jemcik.jemrec.calls.VoipApps
import com.jemcik.jemrec.calls.VoipCallNotes
import com.jemcik.jemrec.capture.DebugNotificationCleaner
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
            !state.enabled -> Check("recorder", "Recording", CheckLevel.BAD, "RecVoIP is switched off", CheckFix.SETTINGS)
            state.daemonRunning -> Check("recorder", "Recording", CheckLevel.OK, "On, and the recorder is running")
            else -> Check("recorder", "Recording", CheckLevel.BAD, "The recorder is not running", CheckFix.START_RECORDER)
        },
    )
    add(
        when {
            state.batteryRestricted == true ->
                Check("battery", "Battery", CheckLevel.BAD, "Restricted: Android stops RecVoIP in the background", CheckFix.APP_INFO)
            state.batteryUnrestricted == true -> Check("battery", "Battery", CheckLevel.OK, "Unrestricted")
            state.batteryUnrestricted == false ->
                Check("battery", "Battery", CheckLevel.WARN, "Optimised: set it to Unrestricted, so Android does not stop RecVoIP", CheckFix.APP_INFO)
            else -> Check("battery", "Battery", CheckLevel.OFF, "Not read yet")
        },
    )
    val n = state.notificationSwitches
    add(
        when {
            n == null -> Check("notifications", "Notifications", CheckLevel.OFF, "Not read yet")
            n.all -> Check("notifications", "Notifications", CheckLevel.BAD, "Off for RecVoIP", CheckFix.NOTIFICATIONS)
            n.askFirst && !state.automatic ->
                Check("notifications", "Notifications", CheckLevel.BAD, "Ask first's question is off: no call can be asked about", CheckFix.NOTIFICATIONS)
            n.askFirst || n.problems || (n.askFirstQuiet && !state.automatic) ->
                Check("notifications", "Notifications", CheckLevel.WARN, "Some of RecVoIP's notifications are off or quiet", CheckFix.NOTIFICATIONS)
            else -> Check("notifications", "Notifications", CheckLevel.OK, "Allowed")
        },
    )
    add(
        when {
            !state.callButton -> Check("overlay", "Display over other apps", CheckLevel.OFF, "Not needed: Record button over calls is off")
            state.overlayAllowed == true -> Check("overlay", "Display over other apps", CheckLevel.OK, "Allowed, for the button over calls")
            state.overlayAllowed == false ->
                Check("overlay", "Display over other apps", CheckLevel.BAD, "Not allowed: the button over calls cannot show", CheckFix.OVERLAY)
            else -> Check("overlay", "Display over other apps", CheckLevel.OFF, "Not read yet")
        },
    )
    add(
        if (state.folderLost) {
            Check("folder", "Recordings folder", CheckLevel.BAD, "The chosen folder can no longer be reached", CheckFix.SETTINGS)
        } else {
            Check("folder", "Recordings folder", CheckLevel.OK, state.folder.ifEmpty { "Reachable" })
        },
    )
    add(
        if (state.canReadAudio) {
            Check("audio", "Music and audio", CheckLevel.OK, "Allowed: older recordings are listed")
        } else {
            Check("audio", "Music and audio", CheckLevel.WARN, "Not allowed: recordings from before a reinstall are not listed", CheckFix.APP_INFO)
        },
    )
    add(
        when {
            !state.voipNames -> Check("names", "Who called", CheckLevel.OFF, "Show who called is off: messenger calls are not named", CheckFix.MESSENGER_CALLS)
            state.namesListening == true -> Check("names", "Who called", CheckLevel.OK, "Reading the messengers' call notifications")
            state.namesListening == false ->
                Check("names", "Who called", CheckLevel.BAD, "On, but Android is not passing RecVoIP the notifications: tap to reconnect", CheckFix.RECONNECT_NAMES)
            else -> Check("names", "Who called", CheckLevel.OFF, "Not read yet")
        },
    )
    val installed = state.voipInstalled.map { it.pkg }.toSet()
    val on = VoipApps.KNOWN.filter { it.pkg in state.voipEnabled && it.pkg in installed }
    add(
        if (on.isEmpty()) {
            Check("messengers", "Messengers", CheckLevel.BAD, "No messenger switched on is installed", CheckFix.MESSENGER_CALLS)
        } else {
            Check("messengers", "Messengers", CheckLevel.OK, on.joinToString(", ") { it.settingsName })
        },
    )
    val left = RecVoipChecks.daysLeft(state.pairedAt, state.pairingDays, now)
    add(
        when {
            state.pairingKept -> Check("pairing", "Pairing", CheckLevel.OK, "Kept: Android does not forget it")
            left == null ->
                Check("pairing", "Pairing", CheckLevel.WARN, "Android forgets it ${state.pairingDays} days after it is made. Turn on Keep RecVoIP paired", CheckFix.SETTINGS)
            left <= 1 ->
                Check("pairing", "Pairing", CheckLevel.BAD, "Android forgets it within a day. Turn on Keep RecVoIP paired", CheckFix.SETTINGS)
            else ->
                Check("pairing", "Pairing", CheckLevel.WARN, "Android forgets it in $left days. Turn on Keep RecVoIP paired", CheckFix.SETTINGS)
        },
    )
    if (state.regularCalls) {
        add(
            if (state.canReadCallLog && state.canReadContacts) {
                Check("calllog", "Call log and contacts", CheckLevel.OK, "Allowed")
            } else {
                Check("calllog", "Call log and contacts", CheckLevel.WARN, "Not allowed: regular calls are not named", CheckFix.WHOSE_CALLS)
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
        title = if (bad.size == 1) "Something is switched off" else "${bad.size} things are switched off",
        text = bad.joinToString("\n") { "${it.title}: ${it.detail}" } +
            "\n\nCalls may go unrecorded until they are put right.",
        action = "Open checks",
        onAction = onOpen,
        onNotNow = onNotNow,
    )
}

/** Diagnostics' list of checks: a row each, tapping one that can be put
 *  right goes where it is. */
@Composable
internal fun RecVoipChecksGroup(state: UiState, vm: MainViewModel, modifier: Modifier = Modifier) {
    Column(modifier) {
        SettingsGroup("Checks") {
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
