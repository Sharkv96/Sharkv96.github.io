package io.github.sharkv96.kitchentimer

import android.app.Application
import android.widget.FrameLayout
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.github.takahirom.roborazzi.captureRoboImage
import com.github.takahirom.roborazzi.captureScreenRoboImage
import io.github.sharkv96.kitchentimer.alarm.RingScreen
import io.github.sharkv96.kitchentimer.data.AppSettings
import io.github.sharkv96.kitchentimer.data.ThemeMode
import io.github.sharkv96.kitchentimer.data.TimerRepository
import io.github.sharkv96.kitchentimer.data.TimerRepository.Companion.MIN
import io.github.sharkv96.kitchentimer.ui.DialogKind
import io.github.sharkv96.kitchentimer.ui.KitchenTheme
import io.github.sharkv96.kitchentimer.ui.MainScreen
import io.github.sharkv96.kitchentimer.ui.Reliability
import io.github.sharkv96.kitchentimer.ui.SettingsActions
import io.github.sharkv96.kitchentimer.ui.SettingsScreen
import io.github.sharkv96.kitchentimer.widget.TimerWidget
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(AndroidJUnit4::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w393dp-h852dp-xxhdpi")
class ScreenshotTest {
    @get:Rule val compose = createComposeRule()
    private lateinit var repo: TimerRepository
    private val now = 1_700_000_000_000L
    private val dir = System.getProperty("user.dir") + "/../screenshots"

    @Before
    fun setUp() {
        TimerRepository.resetForTests()
        repo = TimerRepository.get(ApplicationProvider.getApplicationContext<Application>())
        repo.clock = { now }
        repo.setRemaining(1, 10 * MIN)
        repo.addTimer()
    }

    private fun main(name: String, theme: ThemeMode = ThemeMode.LIGHT, dialog: DialogKind? = null, menu: Boolean = false, glass: Boolean = false) {
        compose.setContent {
            KitchenTheme(theme, glass) {
                MainScreen(
                    repo = repo, timers = repo.timers.value, settings = repo.settings.value, now = now,
                    darkNow = theme == ThemeMode.DARK, focusTimerId = null, onFocusConsumed = {},
                    onOpenSettings = {}, onPickRingtone = {}, onPickFile = {},
                    initialDialog = dialog, initialMenuOpen = menu,
                )
            }
        }
        compose.waitForIdle()
        if (dialog != null || menu) captureScreenRoboImage("$dir/$name.png")
        else compose.onRoot().captureRoboImage("$dir/$name.png")
    }

    private fun running() {
        repo.rename(1, "Макароны")
        repo.setRemaining(1, 24 * MIN + 37_000)
        repo.start(1)
        repo.rename(2, "Яйца")
        repo.setRemaining(2, 9 * MIN)
        repo.start(2)
    }

    @Test fun s01_idle() = main("01_idle")

    @Test fun s02_running() { running(); main("02_running") }

    @Test fun s03_ringing() {
        repo.rename(1, "Макароны")
        repo.start(1)
        repo.onAlarm(1)
        main("03_ringing")
    }

    @Test fun s04_dark() { running(); main("04_dark", ThemeMode.DARK) }

    // Robolectric зависает на поле ввода в диалоге при ширине > 320dp, поэтому диалоги снимаются на узком экране
    @Test @Config(qualifiers = "w320dp-h700dp-xxhdpi") fun s05_keyboard() = main("05_keyboard", dialog = DialogKind.KEYBOARD)

    @Test @Config(qualifiers = "w320dp-h700dp-xxhdpi") fun s06_timer_settings() { repo.rename(1, "Макароны"); main("06_timer_settings", dialog = DialogKind.TIMER_SETTINGS) }

    @Test fun s07_menu() = main("07_menu", menu = true)

    @Test fun s08_settings() {
        compose.setContent {
            KitchenTheme(ThemeMode.LIGHT, glass = true) {
                SettingsScreen(
                    AppSettings(), Reliability(true, true, true, false), "1.0",
                    SettingsActions({}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}),
                )
            }
        }
        compose.onRoot().captureRoboImage("$dir/08_settings.png")
    }

    @Test fun s09_ring_screen() {
        repo.rename(1, "Макароны")
        repo.start(1)
        repo.onAlarm(1)
        repo.setRemaining(2, 99_000); repo.start(2)
        val id3 = repo.addTimer(); repo.setRemaining(id3, 224_000); repo.start(id3)
        val id4 = repo.addTimer(); repo.setRemaining(id4, 120_000); repo.start(id4); repo.pause(id4)
        compose.setContent {
            val ts = repo.timers.value
            KitchenTheme(ThemeMode.DARK, glass = true) {
                RingScreen(ts.filter { it.id == 1L }, others = ts.filter { it.id != 1L }, now = now, onStop = {}, onAddMinute = {})
            }
        }
        compose.onRoot().captureRoboImage("$dir/09_ring_screen.png")
    }

    @Test fun s11_glass() { running(); main("11_glass", glass = true) }

    @Test fun s12_glass_dark() { running(); main("12_glass_dark", ThemeMode.DARK, glass = true) }

    @Test fun s13_glass_ringing() {
        repo.rename(1, "Макароны")
        repo.start(1)
        repo.onAlarm(1)
        main("13_glass_ringing", glass = true)
    }

    @Test @Config(qualifiers = "w320dp-h700dp-xxhdpi") fun s14_glass_dialog() {
        repo.rename(1, "Макароны"); main("14_glass_dialog", dialog = DialogKind.TIMER_SETTINGS, glass = true)
    }

    @Test fun s15_reset_buttons() {
        running()
        repo.pause(1)
        main("15_reset_buttons", ThemeMode.DARK, glass = true)
    }

    @Test fun s16_menu_glass() { main("16_menu_glass", glass = true, menu = true) }

    @Test @Config(qualifiers = "w320dp-h700dp-xxhdpi") fun s17_reset_all_confirm() {
        running()
        main("17_reset_all_confirm", ThemeMode.DARK, dialog = DialogKind.RESET_ALL, glass = true)
    }

    @Test @Config(qualifiers = "w320dp-h700dp-xxhdpi") fun s18_reset_buttons_narrow() {
        running()
        repo.pause(1)
        main("18_reset_buttons_narrow", ThemeMode.LIGHT, glass = true)
    }

    @Test fun s19_left_handed() {
        repo.updateSettings { it.copy(leftHanded = true) }
        running()
        repo.pause(1)
        main("19_left_handed", ThemeMode.DARK, glass = true)
    }

    @Test fun s20_menu_left_handed() {
        repo.updateSettings { it.copy(leftHanded = true) }
        main("20_menu_left_handed", ThemeMode.DARK, glass = true, menu = true)
    }

    @Test fun s21_switcher() {
        running()
        repo.addTimer()
        main("21_switcher", ThemeMode.DARK, glass = true)
    }

    @Test fun s22_switcher_light() {
        running()
        repo.addTimer()
        repo.updateSettings { it.copy(leftHanded = true) }
        main("22_switcher_light_left", ThemeMode.LIGHT, glass = true)
    }

    /** 1.5: при первом запуске один таймер; "+" добавляет таймер на 00:00. */
    private fun fresh(name: String, pressPlus: Boolean) {
        repo.delete(2)
        repo.setRemaining(1, 0) // как при чистой установке
        compose.setContent {
            val ts by repo.timers.collectAsState()
            val st by repo.settings.collectAsState()
            KitchenTheme(ThemeMode.LIGHT, true) {
                MainScreen(
                    repo = repo, timers = ts, settings = st, now = now,
                    darkNow = false, focusTimerId = null, onFocusConsumed = {},
                    onOpenSettings = {}, onPickRingtone = {}, onPickFile = {},
                )
            }
        }
        compose.waitForIdle()
        if (pressPlus) {
            compose.onNodeWithContentDescription("Добавить таймер").performClick()
            compose.waitForIdle()
            compose.mainClock.advanceTimeBy(1000)
            compose.waitForIdle()
        }
        compose.onRoot().captureRoboImage("$dir/$name.png")
    }

    @Test fun s23_fresh_one_timer() = fresh("23_fresh_one_timer", false)

    @Test fun s24_added_timer_zero() = fresh("24_added_timer_zero", true)

    /** 1.6: карточки других таймеров – время под названием. */
    @Test fun s25_other_timers() {
        repo.setRemaining(2, 99_000); repo.start(2)
        val id3 = repo.addTimer(); repo.setRemaining(id3, 224_000); repo.start(id3)
        val id4 = repo.addTimer(); repo.setRemaining(id4, 120_000); repo.start(id4); repo.pause(id4)
        main("25_other_timers", glass = true)
    }

    /** 1.10: сверху все запущенные таймеры (и открытый тоже), внизу −30s. */
    @Test fun s26_all_running_chips() {
        repo.setRemaining(1, 48_000); repo.start(1)
        repo.setRemaining(2, 114_000); repo.start(2)
        live("26_all_running_chips", page = 1)
    }

    @Test @Config(qualifiers = "w320dp-h640dp-xxhdpi")
    fun s27_narrow_minus30() {
        repo.setRemaining(1, 48_000); repo.start(1)
        repo.setRemaining(2, 114_000); repo.start(2)
        live("27_narrow_minus30", page = 1)
    }

    /** Галочка "Под левую руку" в меню переставляет кнопки и снимается обратно. */
    @Test fun s28_left_handed_toggle() {
        live(null, page = 0)
        fun x(desc: String) = compose.onAllNodesWithContentDescription(desc)[0].fetchSemanticsNode().boundsInRoot.center.x // [0] – видимая страница
        fun xs() = listOf(x("Изменить таймер"), x("Звук"), x("Настройки таймера"), x("Ввести время"))
        // обычный режим: частые кнопки (звук, клавиатура) справа, редкие (карандаш, настройки) слева
        val right = xs()
        org.junit.Assert.assertTrue("звук справа от карандаша", right[1] > right[0])
        org.junit.Assert.assertTrue("клавиатура справа от настроек", right[3] > right[2])
        compose.onNodeWithContentDescription("Меню").performClick()
        compose.onNodeWithText("Под левую руку").performClick()
        compose.waitForIdle()
        org.junit.Assert.assertTrue(repo.settings.value.leftHanded)
        // под левую руку: звук и клавиатура слева
        val left = xs()
        org.junit.Assert.assertTrue("звук слева от карандаша", left[1] < left[0])
        org.junit.Assert.assertTrue("клавиатура слева от настроек", left[3] < left[2])
        compose.onRoot().captureRoboImage("$dir/28_left_handed_on.png")
        compose.onNodeWithText("Под левую руку").performClick() // меню ещё открыто
        compose.waitForIdle()
        org.junit.Assert.assertFalse(repo.settings.value.leftHanded)
        val back = xs()
        org.junit.Assert.assertTrue(back[1] > back[0] && back[3] > back[2])
    }

    /** Экран, который следит за состоянием репозитория (как в приложении). */
    private fun live(name: String?, page: Int) {
        compose.setContent {
            val ts by repo.timers.collectAsState()
            val st by repo.settings.collectAsState()
            KitchenTheme(ThemeMode.LIGHT, st.glass) {
                MainScreen(
                    repo = repo, timers = ts, settings = st, now = now,
                    darkNow = false, focusTimerId = ts.getOrNull(page)?.id, onFocusConsumed = {},
                    onOpenSettings = {}, onPickRingtone = {}, onPickFile = {},
                )
            }
        }
        compose.waitForIdle()
        if (name != null) compose.onRoot().captureRoboImage("$dir/$name.png")
    }

    @Test fun s10_widget() {
        repo.updateSettings { it.copy(glass = true) }
        running()
        repo.addTimer()
        val ctx = ApplicationProvider.getApplicationContext<Application>()
        val views = TimerWidget.build(ctx, repo.timers.value, now)
        val parent = FrameLayout(ctx)
        val v = views.apply(ctx, parent)
        val w = (300 * ctx.resources.displayMetrics.density).toInt()
        val h = (190 * ctx.resources.displayMetrics.density).toInt()
        v.measure(
            android.view.View.MeasureSpec.makeMeasureSpec(w, android.view.View.MeasureSpec.EXACTLY),
            android.view.View.MeasureSpec.makeMeasureSpec(h, android.view.View.MeasureSpec.EXACTLY),
        )
        v.layout(0, 0, w, h)
        val pad = (24 * ctx.resources.displayMetrics.density).toInt()
        val bmp = android.graphics.Bitmap.createBitmap(w + pad * 2, h + pad * 2, android.graphics.Bitmap.Config.ARGB_8888)
        val canvas = android.graphics.Canvas(bmp)
        // условные обои
        canvas.drawPaint(android.graphics.Paint().apply {
            shader = android.graphics.LinearGradient(0f, 0f, bmp.width.toFloat(), bmp.height.toFloat(),
                0xFF3E5F8A.toInt(), 0xFFB0627A.toInt(), android.graphics.Shader.TileMode.CLAMP)
        })
        canvas.translate(pad.toFloat(), pad.toFloat())
        v.draw(canvas)
        java.io.File(dir).mkdirs()
        java.io.File("$dir/10_widget.png").outputStream().use { bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
    }
}
