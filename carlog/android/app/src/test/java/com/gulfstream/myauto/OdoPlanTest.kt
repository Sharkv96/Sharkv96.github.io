package com.gulfstream.myauto

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class OdoPlanTest {
    private val day = LocalDate.of(2026, 12, 20)
    private fun car(id: String, odoDate: LocalDate) = Car(id, "M", id, "", "petrol", "km", 1000, odoDate.toString())

    @Test fun asksEveryStaleCarAndRepeatsThreeTimes() {
        var d = AppData(cars = listOf(car("a", day.minusDays(8)), car("b", day.minusDays(2))), s = Settings(ask = "w1"))
        // day 0: only "a" is a week old
        var p = Notif.odoPlan(d, day)
        assertEquals(listOf("a"), p.send)
        d = d.copy(s = d.s.copy(odoAsk = p.state))
        // same day again: nothing new
        assertEquals(emptyList<String>(), Notif.odoPlan(d, day).send)
        // next two days: repeats 2 and 3
        for (i in 1..2) {
            p = Notif.odoPlan(d, day.plusDays(i.toLong())); assertEquals(listOf("a"), p.send); d = d.copy(s = d.s.copy(odoAsk = p.state))
        }
        assertEquals("${day.plusDays(2)}|3", d.s.odoAsk["a"])
        // after 3 unanswered requests, quiet until a period after the last one
        assertEquals(emptyList<String>(), Notif.odoPlan(d, day.plusDays(3)).send.filter { it == "a" })
        assertEquals(listOf("a"), Notif.odoPlan(d, day.plusDays(9)).send.filter { it == "a" })
        // answered: mileage date is fresh, entry dropped
        d = d.copy(cars = d.cars.map { if (it.id == "a") it.copy(odoDate = day.plusDays(3).toString()) else it })
        assertEquals(null, Notif.odoPlan(d, day.plusDays(4)).state["a"])
        // off
        assertEquals(emptyList<String>(), Notif.odoPlan(d.copy(s = d.s.copy(ask = "off")), day.plusDays(30)).send)
    }
}
