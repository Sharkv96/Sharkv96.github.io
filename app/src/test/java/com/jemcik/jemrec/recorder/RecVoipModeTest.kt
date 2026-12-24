// Added for RecVoIP.
package com.jemcik.jemrec.recorder

import com.jemcik.jemrec.Prefs
import com.jemcik.jemrec.capture.PhoneCallsSetting
import com.jemcik.jemrec.capture.RecordingMode
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.ConscryptMode

/**
 * The mode RecVoIP sends its recorder, for each of its three switches: the
 * recorder's own switch, Phone calls (JemRec's since 1.24, RecVoIP's Record
 * regular calls before), and Automatic recording (off is Ask first). Off
 * until switched on in RecVoIP, and what was chosen in the old switch kept.
 */
@RunWith(RobolectricTestRunner::class)
@ConscryptMode(ConscryptMode.Mode.OFF)
@Config(sdk = [36])
class RecVoipModeTest {

    private val context = RuntimeEnvironment.getApplication()

    private var testDefault: String? = null

    @Before fun fresh() {
        Prefs.of(context).edit().clear().commit()
        // RecVoIP's own default, not the one the other tests are given.
        testDefault = System.clearProperty("recvoip.phoneCallsOn")
    }

    @org.junit.After fun back() {
        testDefault?.let { System.setProperty("recvoip.phoneCallsOn", it) }
    }

    private fun mode(on: Boolean, regular: Boolean, askFirst: Boolean): Int {
        RecorderSwitch.set(context, on)
        PhoneCallsSetting.set(context, regular)
        RecordingMode.set(context, if (askFirst) RecordingMode.ON_DEMAND else RecordingMode.AUTOMATIC)
        return DaemonClient.currentMode(context)
    }

    @Test fun regularCallsOffIsMessengersOnlyAtOnceOrAsking() {
        assertEquals(DaemonClient.MODE_AUTOMATIC_APPS, mode(on = true, regular = false, askFirst = false))
        assertEquals(DaemonClient.MODE_ON_DEMAND_APPS, mode(on = true, regular = false, askFirst = true))
    }

    @Test fun regularCallsOnIsJemRecsModes() {
        assertEquals(DaemonClient.MODE_AUTOMATIC, mode(on = true, regular = true, askFirst = false))
        assertEquals(DaemonClient.MODE_ON_DEMAND, mode(on = true, regular = true, askFirst = true))
    }

    @Test fun offIsOffWhateverElseIsSet() {
        for (regular in listOf(false, true)) for (ask in listOf(false, true)) {
            assertEquals(DaemonClient.MODE_OFF, mode(on = false, regular = regular, askFirst = ask))
        }
    }

    @Test fun aFreshInstallRecordsMessengersAtOnce() {
        RecorderSwitch.set(context, true)
        assertEquals(DaemonClient.MODE_AUTOMATIC_APPS, DaemonClient.currentMode(context))
    }

    @Test fun theOldSwitchIsKeptUntilTheNewOneIsSet() {
        assertFalse(PhoneCallsSetting.of(context))
        Prefs.of(context).edit().putBoolean("record_regular_calls", true).commit()
        assertTrue(PhoneCallsSetting.of(context))
        PhoneCallsSetting.set(context, false)
        assertFalse(PhoneCallsSetting.of(context))
    }
}
