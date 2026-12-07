package io.github.sharkv96.kitchentimer.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.sharkv96.kitchentimer.data.AppSettings
import io.github.sharkv96.kitchentimer.data.ThemeMode

/** Состояние разрешений, от которых зависит надёжный сигнал. null – на этой версии Android не нужно. */
data class Reliability(
    val notifications: Boolean,
    val exactAlarms: Boolean?,
    val fullScreen: Boolean?,
    val batteryUnrestricted: Boolean,
    val alarmVolumeOn: Boolean = true,
)

data class SettingsActions(
    val setTheme: (ThemeMode) -> Unit,
    val setGlass: (Boolean) -> Unit,
    val setLeftHanded: (Boolean) -> Unit,
    val setKeepScreenOn: (Boolean) -> Unit,
    val setRingMinutes: (Int) -> Unit,
    val fixNotifications: () -> Unit,
    val fixExactAlarms: () -> Unit,
    val fixFullScreen: () -> Unit,
    val fixBattery: () -> Unit,
    val openAppInfo: () -> Unit,
    val addWidget: (() -> Unit)?,
    val back: () -> Unit,
    val fixVolume: () -> Unit = {},
)

@Composable
fun SettingsScreen(settings: AppSettings, rel: Reliability, version: String, a: SettingsActions) {
    val p = LocalPalette.current
    Column(Modifier.fillMaxSize().screenBackground(p).safeDrawingPadding()) {
        Row(Modifier.fillMaxWidth().padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = a.back) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Назад", tint = p.text) }
            Text("Настройки", color = p.text, fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
        }
        Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)) {
            Section("Внешний вид")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 6.dp)) {
                Segment("Как в системе", settings.theme == ThemeMode.SYSTEM, Modifier.weight(1.3f)) { a.setTheme(ThemeMode.SYSTEM) }
                Segment("Светлая", settings.theme == ThemeMode.LIGHT, Modifier.weight(1f)) { a.setTheme(ThemeMode.LIGHT) }
                Segment("Тёмная", settings.theme == ThemeMode.DARK, Modifier.weight(1f)) { a.setTheme(ThemeMode.DARK) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 6.dp)) {
                Segment("Стекло", settings.glass, Modifier.weight(1f)) { a.setGlass(true) }
                Segment("Обычный", !settings.glass, Modifier.weight(1f)) { a.setGlass(false) }
            }
            SwitchRow("Под левую руку", settings.leftHanded, "Ввод времени, звук и вибрация слева – под большой палец") { a.setLeftHanded(it) }
            SwitchRow("Не гасить экран", settings.keepScreenOn, "Пока приложение открыто") { a.setKeepScreenOn(it) }

            Section("Сигнал")
            Text("Звонить, пока не нажата «Стоп», но не дольше:", color = p.text, fontSize = 15.sp)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 8.dp)) {
                for (m in listOf(1, 3, 5, 10)) {
                    Segment("$m мин", settings.ringMinutes == m, Modifier.weight(1f)) { a.setRingMinutes(m) }
                }
            }
            Text(
                "Сигнал идёт через канал будильника: его громкость регулируется ползунком «Будильник» в настройках звука телефона, а беззвучный режим его не глушит.",
                color = p.sub, fontSize = 13.sp,
            )

            Section("Работа в фоне")
            Text(
                "Чтобы таймер звонил при выключенном экране и закрытом приложении, все пункты должны быть зелёными.",
                color = p.sub, fontSize = 13.sp,
            )
            Spacer(Modifier.height(6.dp))
            CheckRow("Громкость будильника не на нуле", rel.alarmVolumeOn, a.fixVolume)
            CheckRow("Уведомления", rel.notifications, a.fixNotifications)
            rel.exactAlarms?.let { CheckRow("Точные будильники", it, a.fixExactAlarms) }
            rel.fullScreen?.let { CheckRow("Сигнал поверх экрана блокировки", it, a.fixFullScreen) }
            CheckRow("Без ограничений батареи", rel.batteryUnrestricted, a.fixBattery)
            TextButton(onClick = a.openAppInfo) { Text("Открыть сведения о приложении") }
            Text(
                "На Samsung дополнительно: Настройки → Приложения → Кухонный таймер → Батарея → «Не ограничено».",
                color = p.sub, fontSize = 13.sp,
            )

            if (a.addWidget != null) {
                Section("Виджет")
                TextButton(onClick = a.addWidget) { Text("Добавить виджет на главный экран") }
            }

            Section("О приложении")
            Text("Версия $version", color = p.sub, fontSize = 14.sp)
            Spacer(Modifier.height(32.dp))
        }
    }
}

@Composable
private fun Section(title: String) {
    val p = LocalPalette.current
    Text(
        title, color = p.accent, fontSize = 14.sp, fontWeight = FontWeight.SemiBold,
        modifier = Modifier.padding(top = 22.dp, bottom = 6.dp),
    )
}

@Composable
private fun Segment(label: String, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val p = LocalPalette.current
    Box(
        modifier
            .height(40.dp)
            .clip(RoundedCornerShape(20.dp))
            .background(if (selected) p.accent else p.surface)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(label, color = if (selected) Color.White else p.text, fontSize = 13.sp, maxLines = 1)
    }
}

@Composable
private fun CheckRow(title: String, ok: Boolean, fix: () -> Unit) {
    val p = LocalPalette.current
    Row(
        Modifier.fillMaxWidth().padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(12.dp).clip(CircleShape)
                .background(if (ok) Color(0xFF3FA556) else p.ringing)
        )
        Text(title, color = p.text, fontSize = 15.sp, modifier = Modifier.weight(1f).padding(start = 10.dp))
        if (!ok) TextButton(onClick = fix) { Text("Исправить") } else Text("ок", color = p.sub, fontSize = 13.sp)
    }
}
