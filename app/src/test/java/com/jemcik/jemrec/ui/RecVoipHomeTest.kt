// Added for RecVoIP.
package com.jemcik.jemrec.ui

import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * RecVoIP's home screen with regular calls off: no Calls tab (the call log
 * has no messenger calls in it), and the header's mode said of messengers.
 */
class RecVoipHomeTest {

    @Test fun regularCallsOffLeavesTheRecordingsTabAlone() {
        val off = UiState(regularCalls = false)
        assertEquals(listOf(HomeTab.RECORDINGS), off.homeTabs)
        // A Calls tab chosen before, or opened by a notification, shows Recordings.
        assertEquals(HomeTab.RECORDINGS, off.copy(homeTab = HomeTab.CALLS).shownTab)
    }

    @Test fun regularCallsOnHasBothTabsAsInJemRec() {
        val on = UiState(regularCalls = true)
        assertEquals(HomeTab.entries, on.homeTabs)
        assertEquals(HomeTab.CALLS, on.copy(homeTab = HomeTab.CALLS).shownTab)
        assertEquals(HomeTab.RECORDINGS, on.shownTab)
    }

    @Test fun theHeaderSaysWhatIsRecorded() {
        fun words(regular: Boolean, automatic: Boolean) =
            modeWords(Marks(automatic = automatic, answering = false, messengers = true, autoDeleteDays = 0, regularCalls = regular))
        assertEquals("Messengers", words(regular = false, automatic = true))
        assertEquals("Messengers, ask first", words(regular = false, automatic = false))
        assertEquals("Every call", words(regular = true, automatic = true))
        assertEquals("Asks each call", words(regular = true, automatic = false))
    }
}
