package io.github.sharkv96.kitchentimer.alarm

import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.sharkv96.kitchentimer.data.TimerItem
import io.github.sharkv96.kitchentimer.data.TimerRepository
import io.github.sharkv96.kitchentimer.data.TimerState
import io.github.sharkv96.kitchentimer.ui.KIcons
import io.github.sharkv96.kitchentimer.ui.KitchenTheme
import io.github.sharkv96.kitchentimer.ui.LocalPalette
import io.github.sharkv96.kitchentimer.ui.screenBackground

/** Полноэкранный сигнал, в том числе поверх экрана блокировки. */
class RingActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val repo = TimerRepository.get(this)
        setContent {
            val timers by repo.timers.collectAsStateWithLifecycle()
            val settings by repo.settings.collectAsStateWithLifecycle()
            val ringing = timers.filter { it.state == TimerState.RINGING }
            val others = timers.filter { it.state == TimerState.RUNNING || it.state == TimerState.PAUSED }
            var now by androidx.compose.runtime.remember { androidx.compose.runtime.mutableLongStateOf(System.currentTimeMillis()) }
            LaunchedEffect(Unit) { while (true) { kotlinx.coroutines.delay(500); now = System.currentTimeMillis() } }
            LaunchedEffect(ringing.isEmpty()) { if (ringing.isEmpty()) finish() }
            KitchenTheme(settings.theme, settings.glass) {
                RingScreen(
                    ringing,
                    others = others, now = now,
                    onStop = { repo.stopAllRinging() },
                    onAddMinute = { repo.add(it, TimerRepository.MIN) },
                )
            }
        }
    }
}

@Composable
fun RingScreen(ringing: List<TimerItem>, others: List<TimerItem> = emptyList(), now: Long = 0, onStop: () -> Unit, onAddMinute: (Long) -> Unit) {
    val p = LocalPalette.current
    Column(
        Modifier.fillMaxSize().screenBackground(p).padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Время вышло", color = p.ringing, fontSize = 34.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(12.dp))
        for (t in ringing) {
            Text(t.name, color = p.text, fontSize = 24.sp, textAlign = TextAlign.Center)
            TextButton(onClick = { onAddMinute(t.id) }) { Text("+1 минута", fontSize = 18.sp) }
        }
        Spacer(Modifier.height(40.dp))
        Box(
            Modifier.size(150.dp).clip(CircleShape).background(p.ringing).clickable(onClick = onStop),
            contentAlignment = Alignment.Center,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(KIcons.Stop, null, tint = Color.White, modifier = Modifier.size(48.dp))
                Text("Стоп", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
            }
        }
        if (others.isNotEmpty()) {
            // остальные таймеры продолжают идти – видно, сколько им осталось
            Spacer(Modifier.height(40.dp))
            Text("Ещё идут", color = p.sub, fontSize = 15.sp)
            Spacer(Modifier.height(6.dp))
            for (t in others) {
                androidx.compose.foundation.layout.Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(t.name, color = p.text, fontSize = 18.sp)
                    Spacer(Modifier.size(12.dp))
                    if (t.state == TimerState.PAUSED) Icon(KIcons.Pause, "на паузе", tint = p.sub, modifier = Modifier.size(18.dp))
                    Text(
                        io.github.sharkv96.kitchentimer.data.formatTime(t.remainingAt(now)),
                        color = if (t.state == TimerState.PAUSED) p.sub else p.accent,
                        fontSize = 20.sp, fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}
