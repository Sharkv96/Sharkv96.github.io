// Added for RecVoIP: the Russian dictionary's lookups (i18n/I18n.kt).
package com.jemcik.jemrec.i18n

import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class DictionaryTest {

    private val dict = Dictionary.parse(
        """
        # a comment
        Settings	Настройки
        Theme	Тема
        Calls	Звонки
        Two lines\nhere	Две строки\nтут
        Auto-delete in {0} days	Автоудаление через {0} дн.
        {0} days	{0} дн.
        Recorded {0} from {1}	Записано: {0}, от {1}
        WhatsApp call	Звонок WhatsApp
        It is on.	Включено.
        Tap to stop.	Нажмите, чтобы остановить.
        """.trimIndent(),
    )

    @After fun off() = I18n.use(null, on = false)

    @Test fun aWholeTextIsFound() = assertEquals("Настройки", dict.translate("Settings"))

    @Test fun aTextNotThereStaysEnglish() = assertEquals("Nothing like it", dict.translate("Nothing like it"))

    @Test fun capitalsAreFoundAsCapitals() = assertEquals("ЗВОНКИ", dict.translate("CALLS"))

    @Test fun spacesAroundAreKept() = assertEquals(" Тема ", dict.translate(" Theme "))

    @Test fun aLineBreakInTheAssetIsOne() = assertEquals("Две строки\nтут", dict.translate("Two lines\nhere"))

    @Test fun theLongestTemplateWins() = assertEquals("Автоудаление через 30 дн.", dict.translate("Auto-delete in 30 days"))

    @Test fun whatATemplateCarriesIsTranslatedToo() =
        assertEquals("Записано: Звонок WhatsApp, от Anna", dict.translate("Recorded WhatsApp call from Anna"))

    @Test fun aTextOfLinesIsTranslatedLineByLine() =
        assertEquals("Настройки\nТема", dict.translate("Settings\nTheme"))

    @Test fun aTextOfSentencesIsTranslatedSentenceBySentence() =
        assertEquals("Включено. Нажмите, чтобы остановить.", dict.translate("It is on. Tap to stop."))

    @Test fun trSaysEnglishUntilRussianIsChosen() {
        I18n.use(dict, on = false)
        assertEquals("Settings", tr("Settings"))
        I18n.use(dict, on = true)
        assertEquals("Настройки", tr("Settings"))
    }

    /** The asset the app ships: every line an English, a tab and a Russian,
     *  and no English twice. */
    @Test fun theShippedDictionaryIsWellFormed() {
        val file = listOf("src/main/assets/${I18n.ASSET}", "app/src/main/assets/${I18n.ASSET}")
            .map(::File).first { it.exists() }
        val seen = HashSet<String>()
        file.readLines().forEachIndexed { i, line ->
            if (line.isBlank() || line.startsWith("#")) return@forEachIndexed
            val parts = line.split('\t')
            assertEquals("line ${i + 1}: $line", 2, parts.size)
            assertTrue("line ${i + 1} twice: ${parts[0]}", seen.add(parts[0]))
            assertTrue("line ${i + 1} empty", parts[1].isNotBlank())
        }
        assertTrue(Dictionary.parse(file.readText()).size > 500)
    }

    /** RecVoIP: the way to add the tile by hand, said when the phone did not
     *  offer it, and the off reminder (1.21) are said in Russian. */
    @Test fun theTileHintAndTheOffReminderAreInRussian() {
        val file = listOf("src/main/assets/${I18n.ASSET}", "app/src/main/assets/${I18n.ASSET}")
            .map(::File).first { it.exists() }
        val shipped = Dictionary.parse(file.readText())
        assertTrue(shipped.translate(com.jemcik.jemrec.ui.TILE_BY_HAND).startsWith("Телефон не предложил"))
        assertEquals("RecVoIP всё ещё выключен", shipped.translate(com.jemcik.jemrec.recorder.OffReminder.TITLE))
        assertEquals(
            "Звонки не записываются. Автоответчик тоже выключен.",
            shipped.translate(com.jemcik.jemrec.recorder.OffReminder.words(answeringMachine = true, needsWifi = false)),
        )
    }
}
