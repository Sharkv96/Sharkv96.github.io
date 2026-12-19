package com.gulfstream.myauto

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.core.app.ApplicationProvider
import androidx.work.testing.WorkManagerTestInitHelper
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.time.LocalDate

/** Walks through the main flow and saves a screenshot of each screen to build/screens. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "ru-w400dp-h860dp-xxhdpi")
class ScreensTest {
    private val wm = object : org.junit.rules.ExternalResource() {
        override fun before() { WorkManagerTestInitHelper.initializeTestWorkManager(ApplicationProvider.getApplicationContext()) }
    }
    val rule = createAndroidComposeRule<MainActivity>()
    @get:Rule val chain: org.junit.rules.RuleChain = org.junit.rules.RuleChain.outerRule(wm).around(rule)

    private val out = "build/screens/"
    private fun shot(name: String) { rule.waitForIdle(); rule.onRoot().captureRoboImage(out + name + ".png") }
    private fun field(label: String, i: Int = 0) = rule.onAllNodes(hasSetTextAction() and hasText(label, substring = true))[i]
    private fun click(text: String) = rule.onAllNodesWithText(text)[0].performClick()

    @Test fun flow() {
        shot("01-start")
        click("Добавить автомобиль")
        field("Марка").performTextInput("Skoda")
        field("Модель").performTextInput("Octavia 1.4 TSI")
        field("Год").performTextInput("2017")
        field("Текущий пробег").performTextInput("142350")
        shot("02-car-edit")
        click("Сохранить")
        rule.waitForIdle()
        assertEquals(1, Repo.data.cars.size)
        shot("03a-interval-hint")
        click("Позже")
        shot("03-home-empty")

        // New record from the default template.
        rule.onNodeWithContentDescription("Новая запись").performClick()
        // Typed date: 31.02 does not exist.
        field("Дата").performTextReplacement("31022026")
        rule.onNodeWithText("Такой даты нет", substring = true).assertExists()
        shot("04b-date-error")
        val t = LocalDate.now()
        field("Дата").performTextReplacement("%02d%02d%04d".format(t.dayOfMonth, t.monthValue, t.year))
        rule.onAllNodesWithText("Такой даты нет", substring = true).assertCountEquals(0)
        field("Марка и вязкость").performTextInput("Mobil 1 5W-40")
        field("Кол-во").performTextReplacement("4")
        field("Цена, ").performTextInput("2100")
        field("Цена работы").performTextInput("300")
        shot("04-record-top")
        field("Цена работы").performScrollTo()
        shot("05-record-items")
        click("Сохранить")
        rule.waitForIdle()
        val r = Repo.data.recs.single()
        assertEquals(2400.0, r.sums().total, 0.01)
        assertEquals("4", r.lines[0].qty)
        // Two lines: labour is one sum after the list.
        assertEquals(2, r.lines.size)
        assertEquals("sum", r.mode)
        assertEquals("300", r.laborSum)

        // Older history so that reminders have something to show.
        val c = Repo.data.cars[0]
        val today = LocalDate.now()
        fun rec(daysAgo: Long, odo: Long, title: String, cur: String, vararg l: Line) =
            Rec(uid(), c.id, today.minusDays(daysAgo).toString(), odo, title, "", cur, "item", "", l.toList(), emptyList(), "")
        Repo.update { d -> d.copy(recs = d.recs + listOf(
            rec(900, 105000, "Замена свечей", "UAH", Line("plugs", "NGK ILKAR7B11", "4", "pcs", "400", "1600", "400")),
            rec(640, 120400, "ТО по маслу", "UAH", Line("airf", "Filtron AP 139/2", price = "450"), Line("cabf", "Bosch", price = "380")),
            rec(450, 131900, "Колодки", "UAH", Line("pads", "TRW GDB1550", price = "1850", labor = "500", oi = 0)),
            rec(300, 133800, "Ремень ГРМ", "EUR", Line("belt", "Gates K015569XS", price = "180", labor = "120")),
        )) }
        rule.waitForIdle()
        shot("06-home")
        // A focused text field blinks its cursor forever, so drive the clock by hand here.
        rule.mainClock.autoAdvance = false
        click("Обновить пробег")
        rule.mainClock.advanceTimeBy(600)
        rule.onRoot().captureRoboImage(out + "18-odo-dialog.png")
        click("Отмена")
        rule.mainClock.advanceTimeBy(600)
        rule.mainClock.autoAdvance = true
        rule.onNodeWithText("Салонный фильтр").performClick()
        shot("07-reminder")
        rule.runOnUiThread { }

        click("История"); shot("08-history")
        rule.onAllNodesWithText("Ремень ГРМ")[0].performClick(); shot("09-record-view")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        // Print screen: sheet content follows the switches.
        rule.onNodeWithContentDescription("Печать и PDF").performClick(); shot("21-print")
        rule.activityRule.scenario.onActivity { a ->
            val d = Repo.data; val c = d.cars[0]; val list = recsOf(d, c)
            val full = a.historyHtml(d, c, list, PrintOpts(), "все")
            java.io.File(out + "print-full.html").writeText(full)
            assert("Gates K015569XS" in full && "Общая сумма, UAH" in full && "Работа" in full)
            val sale = a.historyHtml(d, c, list, PrintOpts(price = false, tot = false), "все")
            java.io.File(out + "print-sale.html").writeText(sale)
            assert("₴" !in sale && "€" !in sale && "Gates K015569XS" in sale)
            val bare = a.historyHtml(d, c, list, PrintOpts(part = false), "все")
            assert("Gates" !in bare)
        }
        click("Для продажи: без цен"); shot("21b-print-sale")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        // swipe from History to the next tab (Reminders)
        rule.onNodeWithText("Ремень ГРМ").performTouchInput { swipeLeft() }
        rule.waitForIdle()
        rule.onNodeWithText("Поиск").assertDoesNotExist()
        shot("08b-swiped")
        click("Шаблоны"); shot("10-templates")
        // Visit template: add a brand-new item right from the template screen.
        click("ТО ходовой")
        click("+ Новая позиция")
        field("Название").performTextInput("Стойки стабилизатора")
        click("Сохранить")
        rule.waitForIdle()
        val stab = Repo.data.items.single { it.name == "Стойки стабилизатора" }
        rule.onNodeWithText("Стойки стабилизатора").assertExists()
        shot("15-visit-new-item")
        click("Сохранить")
        rule.waitForIdle()
        assert(stab.id in Repo.data.visits.single { it.key == "susp" }.items)
        click("Настройки"); shot("11-settings")
        rule.onNodeWithText("Время уведомлений").performScrollTo(); shot("20-settings-notif")
        // Diagnostics: the test button runs a background job and reports what happened.
        rule.onNodeWithText("Удалить все данные").performScrollTo() // brings the button above the floating bar
        rule.onNodeWithText("Диагностика", substring = true).performClick(); shot("22-diag")
        org.robolectric.Shadows.shadowOf(ApplicationProvider.getApplicationContext<android.app.Application>())
            .grantPermissions(android.Manifest.permission.POST_NOTIFICATIONS)
        rule.onNodeWithText("Проверить сейчас").performScrollTo().performClick()
        // The result is polled with delay(), which runs on the test clock: move it on by hand.
        repeat(50) { rule.mainClock.advanceTimeBy(500); org.robolectric.shadows.ShadowLooper.idleMainLooper(500, java.util.concurrent.TimeUnit.MILLISECONDS) }
        rule.waitForIdle()
        rule.onNodeWithText("Проверка сразу запускает", substring = true).performScrollTo(); shot("22b-diag-test")
        rule.onNodeWithText("Готово: фоновая задача выполнилась, тестовое уведомление показано.").assertExists()
        assert(Diag.lastTest(ApplicationProvider.getApplicationContext()) > 0)
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        rule.onAllNodesWithText("Напоминания").onLast().performClick(); shot("19-reminders")
        click("Главная")
        rule.onNodeWithContentDescription("О приложении").performClick(); shot("12-about")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }

        // Car photo: crop an existing (uncropped) photo.
        val img = android.graphics.Bitmap.createBitmap(1200, 800, android.graphics.Bitmap.Config.ARGB_8888)
        android.graphics.Canvas(img).apply {
            drawColor(0xFF3A6EA5.toInt())
            drawCircle(900f, 400f, 250f, android.graphics.Paint().apply { color = 0xFFFF5A1F.toInt() })
        }
        java.io.File(Repo.photoDir, "car.jpg").outputStream().use { img.compress(android.graphics.Bitmap.CompressFormat.JPEG, 90, it) }
        Repo.update { d -> d.copy(cars = d.cars.map { it.copy(photo = "car.jpg") }) }
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Фото автомобиля").performClick()
        click("Центровать")
        rule.waitForIdle()
        shot("16-crop")
        rule.onNodeWithText("Готово").performClick()
        rule.waitUntil(5000) { Repo.data.cars[0].photo != "car.jpg" }
        assertEquals("car.jpg", Repo.data.cars[0].photoSrc)
        shot("17-home-cropped")

        Repo.update { it.copy(s = it.s.copy(theme = "dark")) }
        shot("13-home-dark")
        rule.onNodeWithContentDescription("Новая запись").performClick()
        shot("14-record-dark")
    }
}
