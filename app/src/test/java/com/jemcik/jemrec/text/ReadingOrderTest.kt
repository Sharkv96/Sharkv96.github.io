// Modified for RecVoIP from JemRec 1.29.2: tests of the app in Hebrew left out; RecVoIP has no Hebrew.
package com.jemcik.jemrec.text

import android.content.res.Configuration
import android.net.Uri
import com.jemcik.jemrec.R
import com.jemcik.jemrec.calls.CallRules
import com.jemcik.jemrec.playback.PlaybackTitles
import com.jemcik.jemrec.recordings.FileNames
import com.jemcik.jemrec.recordings.Recording
import com.jemcik.jemrec.ui.RecordingsNarrowing
import com.jemcik.jemrec.ui.SettingsFile
import com.jemcik.jemrec.ui.filterRecordings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.ConscryptMode
import java.text.Bidi
import java.util.Locale

/**
 * What stands where in a line of Hebrew and Latin letters (ReadingOrder.kt),
 * by Unicode's own rules as Java has them. Drawn, it is measured on every
 * screen (DrawnOrder).
 */
@RunWith(RobolectricTestRunner::class)
@ConscryptMode(ConscryptMode.Mode.OFF)
@Config(sdk = [36])
class ReadingOrderTest {
    private val marks = "\u2066\u2067\u2068\u2069\u200F\u200E\u061C"

    /** [text] as it stands on a screen of JemRec's in Hebrew ([rtl]) or in any
     *  other language, from its left edge to its right. */
    private fun seen(text: String, rtl: Boolean): String = seen(text, if (rtl) Bidi.DIRECTION_RIGHT_TO_LEFT else Bidi.DIRECTION_LEFT_TO_RIGHT)

    /** ...and in a notification: by its first letter, and where it has none by
     *  the phone's own language. */
    private fun inNotice(text: String, phoneRtl: Boolean): String =
        seen(text, if (phoneRtl) Bidi.DIRECTION_DEFAULT_RIGHT_TO_LEFT else Bidi.DIRECTION_DEFAULT_LEFT_TO_RIGHT)

    private fun seen(text: String, direction: Int): String {
        val bidi = Bidi(text, direction)
        val order = text.indices.map { it as Any }.toTypedArray()
        Bidi.reorderVisually(ByteArray(text.length) { bidi.getLevelAt(it).toByte() }, 0, order, 0, text.length)
        return order.map { text[it as Int] }.filter { it !in marks }.joinToString("").replace('\u00A0', ' ')
    }

    private fun hebrew() = RuntimeEnvironment.setQualifiers("+iw-rIL")

    /** JemRec in [jemRec] on a phone in [phone]: Android 13 and later let the
     *  two differ. */
    @Suppress("DEPRECATION") // The app's own resources alone, as Android changes them for its own language.
    private fun languages(phone: String, jemRec: String) {
        val app = RuntimeEnvironment.getApplication()
        RuntimeEnvironment.setQualifiers("+$phone")
        app.resources.updateConfiguration(Configuration(app.resources.configuration).apply { setLocale(Locale.forLanguageTag(jemRec)) }, null)
        Words.from(app)
        assertEquals(jemRec, Words.language)
        assertEquals(phone, phone.take(2) in setOf("iw", "ar", "fa", "ur"), Words.phoneRightToLeft())
    }





    /** Two sentences, the first with a Latin word at its end and the second
     *  with a number at its start: "2 Wi-Fi." otherwise. */
    @Test fun sentencesKeepTheirOrder() {
        hebrew()
        assertEquals(".תוקד 2 .Wi-Fi הנד", seen(sentences("דנה Wi-Fi.", "2 דקות."), rtl = true))
    }


    /** ...and in English on a phone in Arabic or Hebrew: a caller's number
     *  alone was "900461 7700 44+" there, long before 1.28. */
    @Test fun aNoticeInEnglishOnAPhoneReadFromTheRight() {
        for (phone in listOf("ar-rEG", "iw-rIL", "fa-rIR")) {
            languages(phone, jemRec = "en")
            assertEquals("+44 7700 900461", inNotice(titled("+44 7700 900461"), phoneRtl = true))
            assertEquals("+44 7700 900461, 16:02, 3:12", inNotice(clauses("+44 7700 900461", "16:02", "3:12"), phoneRtl = true))
            assertEquals("יול הנד, 16:02", inNotice(clauses("דנה לוי", "16:02"), phoneRtl = true))
            assertEquals("a report has no marks", "16:02, 3:12", Words.inEnglish { clauses("16:02", "3:12") })
        }
        languages("en-rGB", jemRec = "en")
        assertEquals("+44 7700 900461, 16:02", clauses("+44 7700 900461", "16:02"))
    }




    /** A folder and a file inside a sentence, as by themselves. */
    @Test fun aPathInASentence() {
        for (rtl in listOf(false, true)) {
            if (rtl) hebrew()
            val lost = seen(words(R.string.home_folder_lost_named, leftToRight("הקלטות/2026")), rtl)
            assertTrue(lost, "תוטלקה/2026" in lost)
            val file = seen(words(R.string.trash_could_not_restore, leftToRight("דנה@+972501234567_20261227160203.ogg"), "x"), rtl)
            assertTrue(file, "הנד@+972501234567_20261227160203.ogg" in file)
        }
    }

    @Test fun inEnglishOnlyAHebrewOrArabicNameHasMarks() {
        for (value in listOf("Olivia Bennett", "+44 7700 900461", "16:02", "Żółć 5", "山田", "दाना")) assertEquals(value, whole(value))
        assertEquals("a/Dana.ogg", leftToRight("a/Dana.ogg"))
        assertEquals("a/הנד/2026", seen(leftToRight("a/דנה/2026"), rtl = false))
        assertEquals("יול הנד · 16:02 · 4:12", seen(dotted(listOf("דנה לוי", "16:02", "4:12")), rtl = false))
        assertEquals("دمحأ · 16:02", seen(dotted(listOf("أحمد", "16:02")), rtl = false))
        val title = words(R.string.calls_message_title_from, "דנה")
        assertEquals("Message from הנד", inNotice(title, phoneRtl = false))
        assertEquals("no mark for the English text round it", 2, title.count { it in marks })
    }

    /** Every text of JemRec's that begins with a Latin word, filled as the app
     *  fills it, is read from the right by whoever goes by its first letter. */
    @Test fun everyHebrewTextReadsFromTheRight() {
        hebrew()
        val res = RuntimeEnvironment.getApplication().resources
        val ids = R.string::class.java.fields.filter { it.name in TextFiles.english.texts && it.name !in TextFiles.english.fixed && "date_" !in it.name }
        // Hebrew, or nothing but what is put in: not a name alone, "JemRec".
        fun wrong(text: String, places: Int) =
            (outside(text).any { it in 'א'..'ת' } || outside(text).none(Char::isLetterOrDigit) && places > 0) && Bidi(text, Bidi.DIRECTION_DEFAULT_LEFT_TO_RIGHT).baseIsLeftToRight()
        val wrong = ids.mapNotNull { field ->
            val id = field.getInt(null)
            val places = Regex("%\\d").findAll(res.getString(id)).toSet().size
            val text = words(id, *Array(places) { "Olivia 16:02" })
            field.name.takeIf { wrong(text, places) }
        } + R.plurals::class.java.fields.filter { it.name in TextFiles.english.counts }.flatMap { field ->
            listOf(1, 2, 21).filter { n -> wrong(counted(field.getInt(null), n, *Array(6) { "Olivia 16:02" }), 1) }.map { n -> "${field.name} $n" }
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** [text] without what its isolates hold, which the first letter is not looked for in. */
    private fun outside(text: String): String {
        var inside = 0
        return text.filter { c ->
            when (c) {
                in '\u2066'..'\u2068' -> { inside++; false }
                '\u2069' -> { inside--; false }
                else -> inside == 0
            }
        }
    }



    /** What leaves the screen has none of them. */
    @Test fun noMarksInAFile() {
        hebrew()
        val app = RuntimeEnvironment.getApplication()
        CallRules.setContacts(app, CallRules.Contacts.ONLY)
        val settings = SettingsFile.write(app, "1.28", listOf(listOf("דנה +44 7700 900461", "+44 7700 900461")))
        assertTrue(settings, "דנה" in settings && settings.none { it in marks })
        for (format in FileNames.Format.entries) {
            val name = FileNames.build(format, 1_798_041_720_000L, true, FileNames.Party("+44 7700 900461", "דנה Levi"))
            assertTrue(name, name.none { it in marks })
        }
    }
}
