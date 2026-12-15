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
        shot("03-home-empty")

        // New record from the default template.
        rule.onNodeWithContentDescription("Новая запись").performClick()
        field("Марка и вязкость").performTextInput("Mobil 1 5W-40")
        field("Кол-во").performTextReplacement("4")
        field("Цена за ед.").performTextInput("525")
        field("Цена работы").performTextInput("300")
        rule.onAllNodes(hasSetTextAction() and hasText("Сумма", substring = true))[0].assert(hasText("2100", substring = true))
        shot("04-record-top")
        field("Цена работы").performScrollTo()
        shot("05-record-items")
        click("Сохранить")
        rule.waitForIdle()
        val r = Repo.data.recs.single()
        assertEquals(2400.0, r.sums().total, 0.01)
        assertEquals("4", r.lines[0].qty)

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
        rule.onNodeWithText("Салонный фильтр").performClick()
        shot("07-reminder")
        rule.runOnUiThread { }

        click("История"); shot("08-history")
        rule.onAllNodesWithText("Ремень ГРМ")[0].performClick(); shot("09-record-view")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        click("Шаблоны"); shot("10-templates")
        click("Настройки"); shot("11-settings")
        click("Главная")
        rule.onNodeWithContentDescription("О приложении").performClick(); shot("12-about")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }

        Repo.update { it.copy(s = it.s.copy(theme = "dark")) }
        shot("13-home-dark")
        rule.onNodeWithContentDescription("Новая запись").performClick()
        shot("14-record-dark")
    }
}
