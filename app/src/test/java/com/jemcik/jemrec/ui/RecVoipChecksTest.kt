// Added for RecVoIP.
package com.jemcik.jemrec.ui

import com.jemcik.jemrec.calls.NotificationHealth
import com.jemcik.jemrec.calls.VoipApps
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import com.jemcik.jemrec.text.EnglishText
import org.junit.Rule
import org.junit.Test

/** RecVoIP's checklist (RecVoipChecks): what is green, amber and red. */
class RecVoipChecksTest {
    @get:Rule val english = EnglishText()

    private val whatsApp = VoipApps.KNOWN.first { it.pkg == "com.whatsapp" }
    private val day = 86_400_000L
    private val now = 100 * day

    /** Everything as it should be. */
    private val fine = UiState(
        phoneCalls = false,
        enabled = true,
        daemonRunning = true,
        batteryRestricted = false,
        batteryUnrestricted = true,
        notificationSwitches = NotificationHealth.Switches(all = false, askFirst = false, problems = false),
        callButton = true,
        overlayAllowed = true,
        folder = "Recordings/RecVoIP",
        canReadAudio = true,
        voipNames = true,
        namesListening = true,
        voipInstalled = listOf(whatsApp),
        voipEnabled = setOf("com.whatsapp", "org.telegram.plus"),
        pairingKept = true,
    )

    private fun of(state: UiState, key: String) = recvoipChecks(state, now).first { it.key == key }

    @Test fun allAsItShouldBeIsGreen() {
        val checks = recvoipChecks(fine, now)
        assertEquals(checks.joinToString { "${it.key}=${it.level}" }, emptyList<Check>(), checks.filter { it.level != CheckLevel.OK })
        assertEquals("WhatsApp", of(fine, "messengers").detail)
    }

    @Test fun aRecorderDownIsRedAndStartsIt() {
        val down = of(fine.copy(daemonRunning = false), "recorder")
        assertEquals(CheckLevel.BAD, down.level)
        assertEquals(CheckFix.START_RECORDER, down.fix)
        assertEquals(CheckLevel.BAD, of(fine.copy(enabled = false), "recorder").level)
    }

    @Test fun theBatteryRestrictedIsRedOptimisedAmber() {
        assertEquals(CheckLevel.BAD, of(fine.copy(batteryRestricted = true), "battery").level)
        assertEquals(CheckLevel.WARN, of(fine.copy(batteryUnrestricted = false), "battery").level)
    }

    @Test fun notificationsOffAreRedAndAskFirstsQuestionTooInAskFirst() {
        val off = NotificationHealth.Switches(all = true, askFirst = false, problems = false)
        assertEquals(CheckLevel.BAD, of(fine.copy(notificationSwitches = off), "notifications").level)
        val question = NotificationHealth.Switches(all = false, askFirst = true, problems = false)
        assertEquals(CheckLevel.BAD, of(fine.copy(notificationSwitches = question, automatic = false), "notifications").level)
        assertEquals(CheckLevel.WARN, of(fine.copy(notificationSwitches = question), "notifications").level)
    }

    @Test fun theOverlayMattersOnlyWithTheButton() {
        assertEquals(CheckLevel.BAD, of(fine.copy(overlayAllowed = false), "overlay").level)
        assertEquals(CheckLevel.OFF, of(fine.copy(callButton = false, overlayAllowed = false), "overlay").level)
    }

    @Test fun namesOnButNotListeningIsRedAndReconnects() {
        val dropped = of(fine.copy(namesListening = false), "names")
        assertEquals(CheckLevel.BAD, dropped.level)
        assertEquals(CheckFix.RECONNECT_NAMES, dropped.fix)
        assertEquals(CheckLevel.OFF, of(fine.copy(voipNames = false, namesListening = null), "names").level)
    }

    @Test fun noMessengerOnAndInstalledIsRed() {
        assertEquals(CheckLevel.BAD, of(fine.copy(voipInstalled = emptyList()), "messengers").level)
        assertEquals(CheckLevel.BAD, of(fine.copy(voipEnabled = setOf("org.telegram.plus")), "messengers").level)
    }

    @Test fun thePairingCountsItsDays() {
        assertEquals(7, RecVoipChecks.daysLeft(now, 7, now))
        assertEquals(2, RecVoipChecks.daysLeft(now - 5 * day - 1, 7, now))
        assertEquals(0, RecVoipChecks.daysLeft(now - 8 * day, 7, now))
        assertNull(RecVoipChecks.daysLeft(0L, 7, now))
        val notKept = fine.copy(pairingKept = false, pairingDays = 7)
        assertEquals(CheckLevel.WARN, of(notKept, "pairing").level)
        assertTrue(of(notKept.copy(pairedAt = now - 2 * day), "pairing").detail.contains("in 5 days"))
        assertEquals(CheckLevel.BAD, of(notKept.copy(pairedAt = now - 7 * day + 1000), "pairing").level)
    }

    @Test fun theCallLogIsCheckedOnlyWithRegularCalls() {
        assertFalse(recvoipChecks(fine, now).any { it.key == "calllog" })
        assertEquals(CheckLevel.WARN, of(fine.copy(phoneCalls = true), "calllog").level)
        assertEquals(CheckLevel.OK, of(fine.copy(phoneCalls = true, canReadCallLog = true, canReadContacts = true), "calllog").level)
    }

    @Test fun homesCardIsForRedChecksNotPutAway() {
        val checks = recvoipChecks(fine.copy(daemonRunning = false, folderLost = true), now)
        assertEquals(listOf("recorder", "folder"), newBadChecks(checks, emptySet()).map { it.key })
        assertEquals(listOf("folder"), newBadChecks(checks, setOf("recorder")).map { it.key })
        assertFalse(checksRead(UiState()))
        assertTrue(checksRead(fine))
    }
}
