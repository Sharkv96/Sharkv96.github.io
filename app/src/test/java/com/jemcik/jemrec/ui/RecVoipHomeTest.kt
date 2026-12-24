// Added for RecVoIP.
package com.jemcik.jemrec.ui

import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * RecVoIP's home screen with phone calls off: no Calls tab (the call log
 * has no messenger calls in it).
 */
class RecVoipHomeTest {

    @Test fun regularCallsOffLeavesTheRecordingsTabAlone() {
        val off = UiState(phoneCalls = false)
        assertEquals(listOf(HomeTab.RECORDINGS), off.homeTabs)
        // A Calls tab chosen before, or opened by a notification, shows Recordings.
        assertEquals(HomeTab.RECORDINGS, off.copy(homeTab = HomeTab.CALLS).shownTab)
    }

    @Test fun regularCallsOnHasBothTabsAsInJemRec() {
        val on = UiState(phoneCalls = true)
        assertEquals(HomeTab.entries, on.homeTabs)
        assertEquals(HomeTab.CALLS, on.copy(homeTab = HomeTab.CALLS).shownTab)
        assertEquals(HomeTab.RECORDINGS, on.shownTab)
    }
}
