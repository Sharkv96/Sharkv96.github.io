package com.gulfstream.myauto

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.core.app.ApplicationProvider
import androidx.work.testing.WorkManagerTestInitHelper
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.time.LocalDate

/** Main screens on a small phone with large text and on a tablet: nothing may be cut off or overlap. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SizesTest {
    private val wm = object : org.junit.rules.ExternalResource() {
        override fun before() { WorkManagerTestInitHelper.initializeTestWorkManager(ApplicationProvider.getApplicationContext()) }
    }
    val rule = createAndroidComposeRule<MainActivity>()
    @get:Rule val chain: org.junit.rules.RuleChain = org.junit.rules.RuleChain.outerRule(wm).around(rule)

    private fun seed() {
        val c = Car(uid(), "Nissan", "Qashqai", "2011", "petrol", "km", 142350, LocalDate.now().toString())
        fun rec(daysAgo: Long, odo: Long, title: String, place: String, note: String, vararg l: Line) =
            Rec(uid(), c.id, LocalDate.now().minusDays(daysAgo).toString(), odo, title, place, "UAH", "item", "", l.toList(), emptyList(), note)
        Repo.update { d -> d.copy(cars = listOf(c), carId = c.id, recs = listOf(
            rec(1600, 95000, "Тормозные колодки", "СТО, Одесса", "", Line("pads", "", "2", "pcs", "", "500", "500", oi = 1)),
            rec(900, 118900, "Тормозные колодки", "", "Диски в норме, толщина 26 мм", Line("pads", "TRW GDB3467", "4", "pcs", "", "1300", "450", oi = 0)),
            rec(300, 131500, "Замена свечей зажигания и проверка катушек", "", "", Line("plugs", "NGK LKR6E", "4", "pcs", "", "1200", "400")),
        )) }
        rule.waitForIdle()
    }

    private fun walk(prefix: String) {
        seed()
        val out = "build/screens/sizes/$prefix-"
        fun shot(n: String) { rule.waitForIdle(); rule.onRoot().captureRoboImage(out + n + ".png") }
        shot("home")
        rule.onAllNodesWithText("История")[0].performClick(); shot("history")
        rule.onNodeWithContentDescription("Печать и PDF").performClick(); shot("print")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        rule.onAllNodesWithText("Настройки")[0].performClick(); shot("settings")
    }

    @Test @Config(sdk = [35], qualifiers = "ru-w320dp-h640dp-xhdpi", fontScale = 1.3f)
    fun smallPhoneLargeText() = walk("small")

    @Test @Config(sdk = [35], qualifiers = "ru-w800dp-h1280dp-xhdpi")
    fun tablet() = walk("tablet")
}
