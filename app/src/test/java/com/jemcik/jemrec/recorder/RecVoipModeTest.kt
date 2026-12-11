// Added for RecVoIP.
package com.jemcik.jemrec.recorder

import com.jemcik.jemrec.Prefs
import com.jemcik.jemrec.capture.RecordingMode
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
 * recorder's own switch, Record regular calls, and Automatic recording (off is
 * Ask first). Ask first covers messenger calls too, as in JemRec; with
 * regular calls off, phone calls are left alone either way.
 */
@RunWith(RobolectricTestRunner::class)
@ConscryptMode(ConscryptMode.Mode.OFF)
@Config(sdk = [36])
class RecVoipModeTest {

    private val context = RuntimeEnvironment.getApplication()

    @Before fun fresh() {
        Prefs.of(context).edit().clear().commit()
    }

    private fun mode(on: Boolean, regular: Boolean, askFirst: Boolean): Int {
        RecorderSwitch.set(context, on)
        RecordingMode.setRegularCalls(context, regular)
        RecordingMode.set(context, if (askFirst) RecordingMode.ON_DEMAND else RecordingMode.AUTOMATIC)
        return DaemonClient.currentMode(context)
    }

    @Test fun regularCallsOffIsMessengersOnlyAtOnceOrAsking() {
        assertEquals(DaemonClient.MODE_MESSENGERS, mode(on = true, regular = false, askFirst = false))
        assertEquals(DaemonClient.MODE_MESSENGERS_ASK, mode(on = true, regular = false, askFirst = true))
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
        assertEquals(DaemonClient.MODE_MESSENGERS, DaemonClient.currentMode(context))
    }
}
