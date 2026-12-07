package io.github.sharkv96.kitchentimer.ui

import android.media.AudioAttributes
import android.media.MediaPlayer
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.sharkv96.kitchentimer.data.Sounds
import io.github.sharkv96.kitchentimer.data.TimerItem
import io.github.sharkv96.kitchentimer.data.TimerRepository

@Composable
fun KeyboardDialog(initialMs: Long, onDismiss: () -> Unit, onSet: (Long, Boolean) -> Unit) {
    val p = LocalPalette.current
    val total = initialMs / 1000
    var h by remember { mutableStateOf(if (total >= 3600) (total / 3600).toString() else "") }
    var m by remember { mutableStateOf(if (total == 0L) "" else ((total % 3600) / 60).toString()) }
    var s by remember { mutableStateOf((total % 60).let { if (it == 0L) "" else it.toString() }) }
    val ms = ((h.toLongOrNull() ?: 0) * 3600 + (m.toLongOrNull() ?: 0) * 60 + (s.toLongOrNull() ?: 0)) * 1000
    val valid = ms in 1000..TimerRepository.MAX_MS

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = p.dialog,
        title = { Text("Ввести время", color = p.text) },
        text = {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                NumField(h, { h = it }, "ч", Modifier.weight(1f))
                // поле минут сразу в фокусе – клавиатура открывается без лишнего нажатия
                val focus = remember { androidx.compose.ui.focus.FocusRequester() }
                NumField(m, { m = it }, "мин", Modifier.weight(1f).focusRequester(focus))
                androidx.compose.runtime.LaunchedEffect(Unit) { runCatching { focus.requestFocus() } }
                NumField(s, { s = it }, "сек", Modifier.weight(1f))
            }
        },
        confirmButton = {
            Row {
                TextButton(enabled = valid, onClick = { onSet(ms, false) }) { Text("Установить") }
                TextButton(enabled = valid, onClick = { onSet(ms, true) }) { Text("Старт", fontWeight = FontWeight.Bold) }
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Отмена") } },
    )
}

@Composable
private fun NumField(v: String, onChange: (String) -> Unit, label: String, modifier: Modifier) {
    OutlinedTextField(
        value = v,
        onValueChange = { n -> onChange(n.filter(Char::isDigit).take(if (label == "ч") 2 else 3)) },
        label = { Text(label) },
        singleLine = true,
        textStyle = androidx.compose.ui.text.TextStyle(fontSize = 24.sp, textAlign = TextAlign.Center),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        modifier = modifier,
    )
}

@Composable
fun TimerSettingsDialog(
    t: TimerItem,
    canDelete: Boolean,
    repo: TimerRepository,
    onPickRingtone: () -> Unit,
    onPickFile: () -> Unit,
    onDismiss: () -> Unit,
) {
    val p = LocalPalette.current
    val context = LocalContext.current
    var name by remember(t.id) { mutableStateOf(t.name) }
    var player by remember { mutableStateOf<MediaPlayer?>(null) }
    DisposableEffect(Unit) { onDispose { player?.release() } }

    fun playNow(uri: String) {
        player?.release()
        player = runCatching {
            MediaPlayer().apply {
                setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
                Sounds.setSource(this, context, uri)
                prepare()
                start()
            }
        }.getOrNull()
    }

    fun preview() = playNow(t.soundUri)

    fun close() {
        if (name.isNotBlank() && name != t.name) repo.rename(t.id, name.trim())
        onDismiss()
    }

    AlertDialog(
        onDismissRequest = ::close,
        containerColor = p.dialog,
        title = { Text("Настройки таймера", color = p.text) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                OutlinedTextField(
                    name, { name = it.take(30) }, label = { Text("Название") }, singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(8.dp))
                SwitchRow("Звук", t.sound) { repo.setSound(t.id, it) }
                SwitchRow("Вибрация", t.vibrate) { repo.setVibrate(t.id, it) }
                Spacer(Modifier.height(4.dp))
                Text("Мелодия", color = p.sub, fontSize = 13.sp)
                val builtIn = remember { Sounds.builtIn(context) }
                val custom = !Sounds.isBuiltIn(t.soundUri)
                for ((uri, title) in builtIn) {
                    // при выборе мелодия сразу проигрывается
                    SoundRow(title, t.soundUri == uri) { repo.setSoundSource(t.id, uri, title); playNow(uri) }
                }
                if (custom) SoundRow(t.soundTitle, true) {}
                Row {
                    TextButton(onClick = onPickRingtone) { Text("Мелодии телефона…") }
                    TextButton(onClick = onPickFile) { Text("Файл…") }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    TextButton(onClick = ::preview) { Text("Прослушать") }
                    TextButton(onClick = { player?.release(); player = null }) { Text("Стоп") }
                }
                if (canDelete) {
                    TextButton(onClick = { repo.delete(t.id); onDismiss() }) {
                        Icon(Icons.Filled.Delete, null, tint = p.ringing, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Удалить таймер", color = p.ringing)
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = ::close) { Text("Готово") } },
    )
}

@Composable
fun SwitchRow(title: String, checked: Boolean, subtitle: String? = null, onChange: (Boolean) -> Unit) {
    val p = LocalPalette.current
    Row(
        Modifier.fillMaxWidth().clickable { onChange(!checked) }.padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, color = p.text, fontSize = 16.sp)
            if (subtitle != null) Text(subtitle, color = p.sub, fontSize = 13.sp)
        }
        Switch(
            checked, onChange,
            colors = SwitchDefaults.colors(checkedTrackColor = p.accent, checkedThumbColor = androidx.compose.ui.graphics.Color.White),
        )
    }
}

@Composable
private fun SoundRow(title: String, selected: Boolean, onClick: () -> Unit) {
    val p = LocalPalette.current
    Row(
        Modifier.fillMaxWidth().clickable(onClick = onClick).padding(vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        RadioButton(selected, onClick)
        Text(title, color = p.text, fontSize = 15.sp, maxLines = 1)
    }
}
