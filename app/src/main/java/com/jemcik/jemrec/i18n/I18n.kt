// Added for RecVoIP: the interface in Russian, by a switch in Settings.
package com.jemcik.jemrec.i18n

import android.app.Notification
import android.content.Context
import android.text.Spanned
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import com.jemcik.jemrec.Prefs
import java.io.File
import java.util.concurrent.ConcurrentHashMap

/**
 * RecVoIP's translation: JemRec's English, said in Russian where the user
 * chose it (Settings, Look, Language).
 *
 * JemRec writes its words in the code, not in Android's string resources, so
 * they are translated as they are shown: every text the app draws passes
 * through [tr] - the screens' Text (i18n/Text.kt, imported in place of
 * Material's), and the notifications' words where they are built. A text is
 * looked up whole, then by template (a number or a name inside it), then
 * line by line and sentence by sentence; what the dictionary does not have
 * stays in English. The dictionary is an asset, recvoip-ru.tsv: an update of
 * JemRec changes the code, and the words it adds wait there for theirs.
 */
object I18n {

    private const val KEY = "recvoip_language"
    const val ASSET = "recvoip-ru.tsv"

    /** Russian chosen: a state, so a screen drawn is drawn again on a switch. */
    var russian: Boolean by mutableStateOf(false)
        private set

    @Volatile private var dict: Dictionary? = null
    private val cache = ConcurrentHashMap<String, String>()

    init {
        // recvoip.russian: the screen tests drawn in Russian, to look at
        // (`-PrussianScreens=true -PrecordScreens=true`). Nothing in the app.
        if (System.getProperty("recvoip.russian") == "true") {
            listOf("src/main/assets/$ASSET", "app/src/main/assets/$ASSET").map(::File).firstOrNull { it.exists() }?.let {
                dict = Dictionary.parse(it.readText())
                russian = true
            }
        }
    }

    /** At the app's start: the choice, and the dictionary if it is wanted. */
    fun load(context: Context) {
        val on = Prefs.of(context).getBoolean(KEY, false)
        if (on) ensureDictionary(context)
        russian = on
    }

    fun set(context: Context, on: Boolean) {
        Prefs.of(context).edit { putBoolean(KEY, on) }
        if (on) ensureDictionary(context)
        russian = on
    }

    fun chosen(context: Context): Boolean = Prefs.of(context).getBoolean(KEY, false)

    private fun ensureDictionary(context: Context) {
        if (dict != null) return
        val text = runCatching {
            context.assets.open(ASSET).use { it.readBytes().toString(Charsets.UTF_8) }
        }.getOrDefault("")
        use(Dictionary.parse(text))
    }

    /** For the tests: a dictionary given, and Russian on or off. */
    internal fun use(dictionary: Dictionary?, on: Boolean = russian) {
        dict = dictionary
        cache.clear()
        russian = on
    }

    /** [text] in the language chosen. */
    fun tr(text: String): String {
        Harvest.note(text)
        if (!russian || text.isBlank()) return text
        val d = dict ?: return text
        return cache.getOrPut(text) { d.translate(text) }
    }
}

/** [text] in the language chosen (I18n). */
fun tr(text: String): String = I18n.tr(text)

/** A notification's words in the language chosen: its title, text and
 *  buttons, as Android draws them from these. Given back the same. */
fun localized(n: Notification): Notification {
    val e = n.extras
    for (key in KEYS) {
        e.getCharSequence(key)?.let { if (it !is Spanned) e.putCharSequence(key, tr(it.toString())) }
    }
    n.actions?.forEach { a -> a.title?.let { if (it !is Spanned) a.title = tr(it.toString()) } }
    return n
}

private val KEYS = listOf(
    Notification.EXTRA_TITLE, Notification.EXTRA_TITLE_BIG, Notification.EXTRA_TEXT,
    Notification.EXTRA_BIG_TEXT, Notification.EXTRA_SUB_TEXT, Notification.EXTRA_SUMMARY_TEXT,
)

/**
 * English to Russian. Lines of the asset: the English, a tab, the Russian;
 * "\n" for a line break inside one. An English with {0}, {1}... is a
 * template: what stands there is a number or a name, carried over, itself
 * translated where the dictionary has it.
 */
class Dictionary private constructor(
    private val exact: Map<String, String>,
    private val templates: List<Pair<Regex, String>>,
) {
    /** The looks that draw a heading in capitals: their words found so too. */
    private val upper: Map<String, String> = exact.entries.associate { (en, ru) -> en.uppercase() to ru.uppercase() }

    val size: Int get() = exact.size + templates.size

    fun translate(text: String): String {
        whole(text)?.let { return it }
        // Line by line, then sentence by sentence: a text the code puts
        // together from parts, its parts in the dictionary.
        if ('\n' in text) return text.split('\n').joinToString("\n") { translate(it) }
        val sentences = SENTENCE.split(text)
        if (sentences.size > 1) return bySentences(sentences)
        return parts(text)
    }

    /** The most sentences from the start that the dictionary has as one, then
     *  the rest the same way: a text of two parts of three sentences each. */
    private fun bySentences(sentences: List<String>): String {
        val out = ArrayList<String>()
        var from = 0
        while (from < sentences.size) {
            var found: String? = null
            var to = sentences.size
            while (to > from + 1) {
                found = whole(sentences.subList(from, to).joinToString(" "))
                if (found != null) break
                to--
            }
            if (found == null) found = whole(sentences[from]) ?: parts(sentences[from])
            out += found
            from = to
        }
        return out.joinToString(" ")
    }

    /** A line of parts - "Works on 2G; Does not work on VoLTE", "Deck ·
     *  dark", "Recording: The recorder is not running" - part by part. */
    private fun parts(text: String): String {
        if (!PARTS.containsMatchIn(text)) return text
        val out = StringBuilder()
        var at = 0
        for (sep in PARTS.findAll(text)) {
            val part = text.substring(at, sep.range.first)
            out.append(whole(part) ?: part).append(sep.value)
            at = sep.range.last + 1
        }
        val last = text.substring(at)
        return out.append(whole(last) ?: last).toString()
    }

    private fun whole(text: String): String? {
        exact[text]?.let { return it }
        if (text.any { it.isLetter() } && text == text.uppercase()) upper[text]?.let { return it }
        val trimmed = text.trim()
        if (trimmed != text) exact[trimmed]?.let { return text.replace(trimmed, it) }
        for ((regex, ru) in templates) {
            val m = regex.matchEntire(text) ?: continue
            // What a slot holds is a number or a name: not a line, not a
            // sentence ("Incoming call, {0}." is not a whole paragraph).
            if (m.groupValues.drop(1).any { '\n' in it || "; " in it || " · " in it || SENTENCE.containsMatchIn(it) }) continue
            var out = ru
            m.groupValues.drop(1).forEachIndexed { i, value ->
                out = out.replace("{$i}", if (value.isBlank()) value else exact[value] ?: whole(value) ?: value)
            }
            return out
        }
        // The action log says its notices with a capital first: "restored
        // {0}" shown as "Restored 3".
        if (text.isNotEmpty() && text[0].isUpperCase()) {
            val lower = text[0].lowercaseChar() + text.substring(1)
            if (lower != text) whole(lower)?.let { ru -> return ru.replaceFirstChar { it.uppercaseChar() } }
        }
        return null
    }

    companion object {
        private val SENTENCE = Regex("(?<=[.!?])\\s+(?=[A-Z0-9\"(])")
        private val SLOT = Regex("\\{(\\d)\\}")
        private val PARTS = Regex("; | · |: ")

        /** A template's pattern. One with hardly a word of its own ("{0} of
         *  {1}", "{0} s") takes numbers only, not words. */
        private fun template(en: String): Regex {
            val words = SLOT.replace(en, "").count { it.isLetter() } >= 3
            val slot = if (words) "(.*?)" else "([^\\p{L}]*?)"
            return Regex(SLOT.split(en).joinToString(slot) { Regex.escape(it) }, RegexOption.DOT_MATCHES_ALL)
        }

        fun parse(text: String): Dictionary {
            val exact = HashMap<String, String>()
            val templates = ArrayList<Pair<Regex, String>>()
            for (raw in text.lineSequence()) {
                if (raw.isBlank() || raw.startsWith("#")) continue
                val tab = raw.indexOf('\t')
                if (tab <= 0) continue
                val en = raw.substring(0, tab).replace("\\n", "\n")
                val ru = raw.substring(tab + 1).replace("\\n", "\n")
                if (ru.isEmpty()) continue
                if (SLOT.containsMatchIn(en)) {
                    // A template of slots alone would take any text.
                    if (SLOT.replace(en, "").none { it.isLetter() }) continue
                    templates += template(en) to ru
                    if (en.trim() != en) templates += template(en.trim()) to ru.trim()
                } else {
                    exact[en] = ru
                }
            }
            // A part the code puts before or after another, its space with
            // it (" Tap Allow."), found on its own too.
            for ((en, ru) in exact.entries.toList()) {
                val t = en.trim()
                if (t != en && t.isNotEmpty()) exact.putIfAbsent(t, ru.trim())
            }
            // The longest first: "{0} days" is not taken for "Auto-delete in {0} days".
            templates.sortByDescending { it.first.pattern.length }
            return Dictionary(exact, templates)
        }
    }
}

/** For translating: every text shown in the tests, written to the file the
 *  system property recvoip.harvest names. Nothing in the app. */
internal object Harvest {
    private val file: File? = System.getProperty("recvoip.harvest")?.let(::File)
    private val seen = ConcurrentHashMap.newKeySet<String>()

    fun note(text: String) {
        val f = file ?: return
        if (text.isBlank() || !seen.add(text)) return
        synchronized(this) { f.appendText(text.replace("\n", "\\n") + "\n") }
    }
}
