// Modified for RecVoIP from JemRec 1.27.
package com.jemcik.jemrec.text

import android.content.res.Configuration
import android.os.LocaleList
import com.jemcik.jemrec.R
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.ConscryptMode
import java.util.TimeZone

/** Which of JemRec's languages a phone gets, by its own language and country,
 *  and that the counts and the dates come in that same one. Android picks it:
 *  another country's Spanish or Portuguese is still that language, and Chinese
 *  goes by its script, so Taiwan's is not Simplified. */
@RunWith(RobolectricTestRunner::class)
@ConscryptMode(ConscryptMode.Mode.OFF)
@Config(sdk = [33, 36])
class PhoneLanguagesTest {
    private val zone = TimeZone.getDefault()

    /** 23 December 2026, 16:02 UTC. */
    private val at = 1_798_041_720_000L

    @Before fun utc() = TimeZone.setDefault(TimeZone.getTimeZone("UTC"))

    @After fun restore() = TimeZone.setDefault(zone)

    private fun check(phone: String, language: String, date: String, vararg calls: String) {
        RuntimeEnvironment.setQualifiers(phone)
        assertEquals(phone, language, words(R.string.language))
        assertEquals(phone, date, Dates.dayAndTime(at))
        assertEquals(phone, calls.toList(), listOf(0, 1, 2, 21).map { counted(R.plurals.list_calls, it) })
    }

    // RecVoIP: its languages are English, Ukrainian and Russian; JemRec's
    // other ones are left out, and a phone in one of them gets English.
    @Test fun russian() {
        for (phone in listOf("+ru-rRU", "+ru-rUA", "+ru-rKZ")) {
            check(phone, "ru", "23 дек., 16:02", "0 звонков", "1 звонок", "2 звонка", "21 звонок")
        }
    }

    @Test fun ukrainian() = check("+uk-rUA", "uk", "23\u00A0груд., 16:02", "0 викликів", "1 виклик", "2 виклики", "21 виклик")

    @Test fun jemRecsOtherLanguagesAreEnglish() {
        for (phone in listOf("+es-rES", "+pt-rBR", "+it-rIT", "+ja-rJP", "+zh-rCN", "+tr-rTR", "+de-rDE", "+fr-rFR", "+hi-rIN", "+in-rID", "+iw-rIL")) {
            check(phone, "en", "23 Dec, 16:02", "0 calls", "1 call", "2 calls", "21 calls")
        }
    }

    /** Arabic and Persian are read from the right, and RecVoIP has
     *  neither: English. */
    @Test fun arabicIsEnglish() {
        for (phone in listOf("+ar-rEG", "+fa-rIR", "+ur-rPK")) {
            check(phone, "en", "23 Dec, 16:02", "0 calls", "1 call", "2 calls", "21 calls")
            assertFalse(phone, Words.rightToLeft())
        }
    }

    /** The next of the phone's languages, where RecVoIP has none of the first. */
    @Test fun theNextOfThePhonesLanguages() {
        for ((phone, language) in listOf("pl-PL,ru-RU" to "ru", "pl-PL,uk-UA,en-US" to "uk", "pl-PL,de-DE" to "en")) {
            val app = RuntimeEnvironment.getApplication()
            @Suppress("DEPRECATION") // As the phone changes them, under the app.
            app.resources.updateConfiguration(
                Configuration(app.resources.configuration).apply { setLocales(LocaleList.forLanguageTags(phone)) },
                app.resources.displayMetrics,
            )
            assertEquals(phone, language, words(R.string.language))
        }
    }

    @Test fun traditionalChineseIsEnglish() {
        for (phone in listOf("+zh-rTW", "+zh-rHK", "+b+zh+Hant+TW")) {
            check(phone, "en", "23 Dec, 16:02", "0 calls", "1 call", "2 calls", "21 calls")
        }
    }
}
