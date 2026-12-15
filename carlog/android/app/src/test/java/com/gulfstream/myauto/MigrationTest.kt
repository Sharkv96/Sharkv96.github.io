package com.gulfstream.myauto

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class MigrationTest {
    @Test fun v1DefaultsMoveToQashqaiBase() {
        val old = AppData().toJson().put("v", 1)
        val items = old.getJSONArray("items")
        for (i in 0 until items.length()) {
            val it = items.getJSONObject(i)
            when (it.getString("key")) {
                "airf" -> it.put("km", 20000).put("mo", 24)
                "bfl" -> it.put("km", 0)
                "belt" -> it.put("on", true)
                "cabf" -> it.put("km", 12345)   // user-edited: must stay
            }
        }
        val d = parseData(JSONObject(old.toString()))
        fun k(key: String) = d.items.single { it.key == key }
        assertEquals(15000, k("airf").km); assertEquals(12, k("airf").mo)
        assertEquals(30000, k("bfl").km)
        assertEquals(false, k("belt").on)
        assertEquals(12345, k("cabf").km)
        // v2 data is left alone
        val v2 = parseData(JSONObject(d.toJson().toString()).also { j ->
            val a = j.getJSONArray("items"); for (i in 0 until a.length()) if (a.getJSONObject(i).getString("key") == "belt") a.getJSONObject(i).put("on", true) })
        assertEquals(true, v2.items.single { it.key == "belt" }.on)
    }
}
