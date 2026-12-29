// Added for RecVoIP from JemRec 1.25 (UkrainianScreenshots).
package com.jemcik.jemrec.ui.screens

import com.jemcik.jemrec.answering.AnswerDiagnostics
import com.jemcik.jemrec.recordings.Waveforms
import com.jemcik.jemrec.setup.SetupStep
import com.jemcik.jemrec.system.GlobalSettings
import com.jemcik.jemrec.ui.AnswerUi
import com.jemcik.jemrec.ui.AppScaffold
import com.jemcik.jemrec.ui.HomeTab
import com.jemcik.jemrec.ui.Screen
import com.jemcik.jemrec.ui.UiState
import com.jemcik.jemrec.ui.theme.Look
import com.jemcik.jemrec.ui.theme.LookChoice
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.ConscryptMode
import org.robolectric.annotation.GraphicsMode

/**
 * RecVoIP: UkrainianScreenshots, in Russian.
 *
 * The app on a phone in Russian, a few screens in each look: the letters
 * the looks' own faces do not have (LookFonts), longer words in the same
 * places, and the dates. Every other screen is read in Russian as well, and
 * held to its lines, without a picture of it (ScreenTest.readInOtherLanguages).
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@ConscryptMode(ConscryptMode.Mode.OFF)
@Config(sdk = [36], qualifiers = "ru-rRU-${ScreenTest.PHONE}")
class RussianScreenshots : ScreenTest() {
    private val memo = LookChoice()
    private val deck = LookChoice(Look.DECK)
    private val multitrack = LookChoice(Look.MULTITRACK)

    @Before fun rowWaveforms() {
        Waveforms.override = { name -> Fixtures.waveform(name.hashCode().toLong()) }
    }

    @After fun noRowWaveforms() {
        Waveforms.override = null
    }

    private fun drawn(state: UiState, look: LookChoice, answer: AnswerUi = AnswerUi(enabled = true)) =
        show(look = look) { AppScaffold(state, viewModel(state, answer)) }

    @Test fun home() {
        drawn(Fixtures.playing(), memo)
        snap("ru-home")
    }

    @Test fun homeDeck() {
        drawn(Fixtures.playing(), deck)
        snap("ru-deck")
    }

    @Config(qualifiers = "+night")
    @Test fun homeMultitrackDark() {
        drawn(Fixtures.playing(), multitrack)
        snap("ru-multitrack-dark")
    }

    /** The recorder down: the header's longest words, in each look. */
    private val down = Fixtures.ready().copy(daemonRunning = false, homeTab = HomeTab.CALLS)

    @Test fun calls() {
        drawn(down, memo)
        snap("ru-calls")
    }

    @Config(qualifiers = "+night")
    @Test fun callsDeckDark() {
        drawn(down, deck)
        snap("ru-deck-calls-dark")
    }

    @Test fun callsMultitrack() {
        drawn(down, multitrack)
        snap("ru-multitrack-calls")
    }

    @Config(qualifiers = "+h2900dp")
    @Test fun settings() {
        drawn(Fixtures.ready().copy(screen = Screen.SETTINGS), memo)
        snap("ru-settings")
    }

    @Config(qualifiers = "+h2900dp")
    @Test fun settingsDeck() {
        drawn(Fixtures.ready().copy(screen = Screen.SETTINGS), deck)
        snap("ru-settings-deck")
    }

    @Config(qualifiers = "+h2900dp-night")
    @Test fun settingsMultitrackDark() {
        drawn(Fixtures.ready().copy(screen = Screen.SETTINGS), multitrack)
        snap("ru-settings-multitrack-dark")
    }

    @Config(qualifiers = "+h2050dp")
    @Test fun answering() {
        drawn(
            Fixtures.ready().copy(screen = Screen.ANSWERING_MACHINE), memo,
            AnswerUi(
                enabled = true,
                stageOne = AnswerDiagnostics.StageOne(
                    permissions = true, inCallMusic = true, screening = true, describe = "HONOR BKQ-N49 (SM8850) Android API 37",
                ),
                greetingSeconds = 6.4,
                results = mapOf("2G" to AnswerDiagnostics.Verdict.WORKS),
                carrier = "off 0",
            ),
        )
        snap("ru-answering")
    }

    @Config(qualifiers = "+h1100dp")
    @Test fun pairing() {
        drawn(
            Fixtures.ready().copy(
                step = SetupStep.NEEDS_PAIRING, usbDebugging = GlobalSettings.Reading.OFF, wirelessDebugging = GlobalSettings.Reading.OFF,
            ),
            memo,
        )
        snap("ru-setup-pairing")
    }
}
