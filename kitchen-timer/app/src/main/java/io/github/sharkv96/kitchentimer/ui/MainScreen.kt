package io.github.sharkv96.kitchentimer.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.sharkv96.kitchentimer.data.AppSettings
import io.github.sharkv96.kitchentimer.data.ThemeMode
import io.github.sharkv96.kitchentimer.data.TimerItem
import io.github.sharkv96.kitchentimer.data.TimerRepository
import io.github.sharkv96.kitchentimer.data.TimerRepository.Companion.MIN
import io.github.sharkv96.kitchentimer.data.TimerState
import io.github.sharkv96.kitchentimer.data.formatTime
import kotlinx.coroutines.launch

enum class DialogKind { KEYBOARD, TIMER_SETTINGS, RESET_ALL }

@Composable
fun MainScreen(
    repo: TimerRepository,
    timers: List<TimerItem>,
    settings: AppSettings,
    now: Long,
    darkNow: Boolean,
    focusTimerId: Long?,
    onFocusConsumed: () -> Unit,
    onOpenSettings: () -> Unit,
    onPickRingtone: (Long) -> Unit,
    onPickFile: (Long) -> Unit,
    initialDialog: DialogKind? = null,
    initialMenuOpen: Boolean = false,
) {
    val p = LocalPalette.current
    val pager = rememberPagerState { timers.size }
    val scope = rememberCoroutineScope()
    var dialog by remember { mutableStateOf(initialDialog) }
    var menuOpen by remember { mutableStateOf(initialMenuOpen) }
    var dragPreview by remember { mutableStateOf<Long?>(null) }

    LaunchedEffect(focusTimerId, timers.size) {
        val idx = timers.indexOfFirst { it.id == focusTimerId }
        if (focusTimerId != null && idx >= 0) {
            pager.scrollToPage(idx)
            onFocusConsumed()
        }
    }
    val current = timers.getOrNull(pager.currentPage.coerceAtMost(timers.lastIndex)) ?: return

    Column(
        Modifier
            .fillMaxSize()
            .screenBackground(p)
            .safeDrawingPadding()
    ) {
        // ---- верхняя панель ----
        Row(
            Modifier.fillMaxWidth().padding(start = 20.dp, end = 4.dp, top = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                "Кухонный таймер", color = p.text, fontSize = 22.sp, fontWeight = FontWeight.SemiBold,
                modifier = Modifier.weight(1f),
            )
            Box {
                IconButton(onClick = { menuOpen = true }) {
                    Icon(Icons.Filled.MoreVert, "Меню", tint = p.text)
                }
                DropdownMenu(
                    menuOpen, onDismissRequest = { menuOpen = false },
                    // меню всегда непрозрачное и с тенью, чтобы перекрывать экран в любом стиле
                    containerColor = p.dialog.copy(alpha = 1f),
                    shape = RoundedCornerShape(16.dp),
                    shadowElevation = 12.dp,
                ) {
                    DropdownMenuItem(
                        text = { Text("Не гасить экран") },
                        trailingIcon = { Checkbox(settings.keepScreenOn, null) },
                        onClick = { repo.updateSettings { it.copy(keepScreenOn = !it.keepScreenOn) } },
                    )
                    DropdownMenuItem(
                        text = { Text("Под левую руку") },
                        trailingIcon = { Checkbox(settings.leftHanded, null) },
                        onClick = { repo.updateSettings { it.copy(leftHanded = !it.leftHanded) } },
                    )
                    DropdownMenuItem(
                        text = { Text("Тёмная тема") },
                        trailingIcon = { Checkbox(darkNow, null) },
                        onClick = {
                            repo.updateSettings { it.copy(theme = if (darkNow) ThemeMode.LIGHT else ThemeMode.DARK) }
                        },
                    )
                    DropdownMenuItem(
                        text = { Text("Добавить таймер") },
                        leadingIcon = { Icon(Icons.Filled.Add, null) },
                        onClick = {
                            menuOpen = false
                            repo.addTimer()
                            scope.launch { pager.animateScrollToPage(timers.size) }
                        },
                    )
                    DropdownMenuItem(
                        text = { Text("Настройки") },
                        leadingIcon = { Icon(Icons.Filled.Settings, null) },
                        onClick = { menuOpen = false; onOpenSettings() },
                    )
                }
            }
        }

        // ---- другие запущенные таймеры ----
        val others = timers.withIndex().filter { (_, t) -> t.id != current.id && t.state != TimerState.IDLE }
        if (others.isNotEmpty()) {
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                for ((i, t) in others) {
                    val color = when (t.state) {
                        TimerState.RINGING -> p.ringing
                        TimerState.RUNNING -> p.accent
                        else -> p.sub
                    }
                    Row(
                        Modifier
                            .clip(RoundedCornerShape(50))
                            .background(color.copy(alpha = .14f))
                            .clickable { scope.launch { pager.animateScrollToPage(i) } }
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(t.name, color = p.text, fontSize = 13.sp, maxLines = 1)
                        Spacer(Modifier.width(6.dp))
                        Text(
                            if (t.state == TimerState.RINGING) "готово" else formatTime(t.remainingAt(now)),
                            color = color, fontSize = 13.sp, fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }
        }

        // ---- страницы таймеров ----
        HorizontalPager(pager, Modifier.weight(1f).fillMaxWidth(), beyondViewportPageCount = 1) { page ->
            val t = timers.getOrNull(page) ?: return@HorizontalPager
            TimerPage(
                t = t, now = now,
                preview = if (t.id == current.id) dragPreview else null,
                onEdit = { dialog = DialogKind.TIMER_SETTINGS },
                onReset = { repo.reset(t.id) },
                anyActive = timers.size > 1 || timers.any { it.state != TimerState.IDLE },
                onResetAll = { dialog = DialogKind.RESET_ALL },
                leftHanded = settings.leftHanded,
                onDragValue = { dragPreview = it },
                onDragCommit = { repo.setRemaining(t.id, it) },
                onCenter = { repo.toggle(t.id) },
            )
        }

        // ---- переключатель таймеров ----
        TimerSwitcher(
            timers = timers,
            current = pager.currentPage,
            onSelect = { i -> scope.launch { pager.animateScrollToPage(i) } },
            onAdd = {
                repo.addTimer()
                scope.launch { pager.animateScrollToPage(timers.size) }
            },
        )

        // ---- нижняя панель ----
        Row(
            Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 6.dp, bottom = 18.dp),
            verticalAlignment = Alignment.Bottom,
        ) {
            val keyboard: @Composable () -> Unit = {
                RoundButton(KIcons.Keyboard, "Ввести время") { dialog = DialogKind.KEYBOARD }
            }
            val controls: @Composable () -> Unit = {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    SmallToggle(
                        if (current.sound) KIcons.VolumeOn else KIcons.VolumeOff, current.sound, "Звук"
                    ) { repo.setSound(current.id, !current.sound) }
                    SmallToggle(
                        if (current.vibrate) KIcons.Vibration else KIcons.Phone, current.vibrate, "Вибрация"
                    ) { repo.setVibrate(current.id, !current.vibrate) }
                    Spacer(Modifier.height(6.dp))
                    RoundButton(Icons.Filled.Settings, "Настройки таймера") { dialog = DialogKind.TIMER_SETTINGS }
                }
            }
            // Под левую руку настройки таймера слева, клавиатура справа
            if (settings.leftHanded) controls() else keyboard()
            Spacer(Modifier.width(12.dp))
            Row(
                Modifier
                    .weight(1f)
                    .height(56.dp)
                    .neu(p, 28.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                AddChip("+30s", Modifier.weight(1f)) { repo.add(current.id, 30_000) }
                Divider(p)
                AddChip("+1m", Modifier.weight(1f)) { repo.add(current.id, MIN) }
                Divider(p)
                AddChip("+5m", Modifier.weight(1f)) { repo.add(current.id, 5 * MIN) }
            }
            Spacer(Modifier.width(12.dp))
            if (settings.leftHanded) keyboard() else controls()
        }
    }

    when (dialog) {
        DialogKind.KEYBOARD -> KeyboardDialog(
            initialMs = current.remainingAt(now).let { if (it == 0L) current.durationMs else it },
            onDismiss = { dialog = null },
            onSet = { ms, start ->
                repo.setRemaining(current.id, ms)
                if (start) repo.start(current.id)
                dialog = null
            },
        )
        DialogKind.TIMER_SETTINGS -> TimerSettingsDialog(
            t = current,
            canDelete = timers.size > 1,
            repo = repo,
            onPickRingtone = { onPickRingtone(current.id) },
            onPickFile = { onPickFile(current.id) },
            onDismiss = { dialog = null },
        )
        DialogKind.RESET_ALL -> androidx.compose.material3.AlertDialog(
            onDismissRequest = { dialog = null },
            containerColor = p.dialog,
            title = { Text("Сбросить все таймеры?", color = p.text) },
            text = {
                val extra = timers.size - 1
                val first = timers.first().name
                Text(
                    if (extra > 0) "«$first» вернётся к заданному времени, добавленные таймеры будут удалены: $extra шт."
                    else "«$first» вернётся к заданному времени.",
                    color = p.sub,
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    repo.resetAll()
                    dialog = null
                    scope.launch { pager.scrollToPage(0) }
                }) { Text("Сбросить все", fontWeight = FontWeight.Bold) }
            },
            dismissButton = { TextButton(onClick = { dialog = null }) { Text("Отмена") } },
        )
        null -> Unit
    }
}

@Composable
private fun TimerPage(
    t: TimerItem,
    now: Long,
    preview: Long?,
    onEdit: () -> Unit,
    onReset: () -> Unit,
    anyActive: Boolean,
    onResetAll: () -> Unit,
    leftHanded: Boolean,
    onDragValue: (Long?) -> Unit,
    onDragCommit: (Long) -> Unit,
    onCenter: () -> Unit,
) {
    val p = LocalPalette.current
    val remaining = t.remainingAt(now)
    val shown = preview ?: remaining
    val canReset = t.state == TimerState.RUNNING || t.state == TimerState.PAUSED
    Column(
        Modifier.fillMaxSize().padding(horizontal = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        // Шапка: название и время по центру, отдельная круглая кнопка "изменить" справа
        Box(Modifier.fillMaxWidth()) {
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                Spacer(Modifier.height(8.dp))
                Text(
                    t.name, color = p.text, fontSize = 20.sp, fontWeight = FontWeight.Medium,
                    maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.widthIn(max = 200.dp),
                )
                val timeColor = when (t.state) {
                    TimerState.RINGING -> p.ringing
                    TimerState.PAUSED -> p.sub
                    else -> p.text
                }
                Text(
                    if (t.state == TimerState.RINGING) "Время вышло!" else formatTime(shown),
                    color = timeColor, fontSize = if (t.state == TimerState.RINGING) 40.sp else 52.sp,
                    fontWeight = FontWeight.Bold, maxLines = 1,
                    textAlign = TextAlign.Center, letterSpacing = 1.sp,
                )
                val sub = when (t.state) {
                    TimerState.RUNNING -> "до ${clockTime(t.endAt)}"
                    TimerState.PAUSED -> "на паузе"
                    else -> ""
                }
                Box(Modifier.height(28.dp), contentAlignment = Alignment.Center) {
                    if (sub.isNotEmpty()) Text(sub, color = p.sub, fontSize = 15.sp)
                }
                // Сверху – сброс этого таймера (место занято всегда, чтобы циферблат не прыгал)
                Box(Modifier.height(56.dp), contentAlignment = Alignment.Center) {
                    if (canReset) PillButton("Сброс", Icons.Filled.Refresh, onReset)
                }
            }
            Box(Modifier.align(if (leftHanded) Alignment.TopStart else Alignment.TopEnd).padding(top = 20.dp)) {
                RoundButton(Icons.Filled.Edit, "Изменить таймер", size = 50.dp, onClick = onEdit)
            }
        }
        androidx.compose.foundation.layout.BoxWithConstraints(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
            // циферблат вписывается и по ширине, и по высоте (на низких экранах не наезжает на текст)
            val side = minOf(maxWidth, maxHeight, 420.dp)
            Dial(
                remainingMs = remaining,
                state = t.state,
                onDragValue = onDragValue,
                onDragCommit = onDragCommit,
                onCenterClick = onCenter,
                modifier = Modifier.size(side),
            )
        }
        Box(Modifier.fillMaxWidth().height(64.dp), contentAlignment = Alignment.Center) {
            // Снизу – сброс всех таймеров
            if (anyActive) PillButton("Сбросить все", Icons.Filled.Refresh, onResetAll)
        }
    }
}

@Composable
fun PillButton(label: String, icon: ImageVector?, onClick: () -> Unit) {
    val p = LocalPalette.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    Row(
        Modifier
            .height(48.dp)
            .neu(p, 24.dp, pressed = pressed)
            .clip(RoundedCornerShape(24.dp))
            .clickable(interaction, indication = null, onClick = onClick)
            .padding(horizontal = 18.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, null, tint = p.accent, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(8.dp))
        }
        Text(label, color = p.text, fontSize = 16.sp, fontWeight = FontWeight.Medium, maxLines = 1)
    }
}

private fun clockTime(ms: Long): String =
    java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(java.util.Date(ms))

@Composable
fun RoundButton(icon: ImageVector, description: String, size: Dp = 56.dp, onClick: () -> Unit) {
    val p = LocalPalette.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    Box(
        Modifier
            .size(size)
            .neu(p, size / 2, pressed = pressed)
            .clip(CircleShape)
            .clickable(interaction, indication = null, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { Icon(icon, description, tint = p.text, modifier = Modifier.size(size * .45f)) }
}

@Composable
private fun SmallToggle(icon: ImageVector, on: Boolean, description: String, onClick: () -> Unit) {
    val p = LocalPalette.current
    Box(
        Modifier.size(34.dp).clip(CircleShape).clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, description, tint = if (on) p.text else p.sub.copy(alpha = .45f), modifier = Modifier.size(20.dp))
    }
}

@Composable
private fun AddChip(label: String, modifier: Modifier, onClick: () -> Unit) {
    val p = LocalPalette.current
    Box(
        modifier.fillMaxSize().clip(RoundedCornerShape(28.dp)).clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { Text(label, color = p.text, fontSize = 19.sp, fontWeight = FontWeight.Medium) }
}

@Composable
private fun Divider(p: Palette) {
    Box(Modifier.width(1.dp).height(30.dp).background(p.sub.copy(alpha = .3f)))
}


/** Вид переключателя таймеров (прототип для выбора). */
enum class SwitcherStyle { DOTS, NUMBERS, ARROWS }
var switcherStyle = SwitcherStyle.DOTS

@Composable
private fun TimerSwitcher(timers: List<TimerItem>, current: Int, onSelect: (Int) -> Unit, onAdd: () -> Unit) {
    val p = LocalPalette.current
    fun stateColor(t: TimerItem): androidx.compose.ui.graphics.Color? = when (t.state) {
        TimerState.RINGING -> p.ringing
        TimerState.RUNNING -> p.accent
        TimerState.PAUSED -> p.sub
        else -> null
    }
    when (switcherStyle) {
        SwitcherStyle.DOTS -> Row(
            Modifier.fillMaxWidth().padding(vertical = 6.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            timers.forEachIndexed { i, t ->
                val sel = i == current
                Box(
                    Modifier.padding(horizontal = 4.dp).size(if (sel) 10.dp else 7.dp).clip(CircleShape)
                        .background(stateColor(t) ?: p.sub.copy(alpha = if (sel) .9f else .35f))
                        .clickable { onSelect(i) }
                )
            }
            Spacer(Modifier.width(8.dp))
            Box(Modifier.size(26.dp).clip(CircleShape).clickable(onClick = onAdd), contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.Add, "Добавить таймер", tint = p.sub, modifier = Modifier.size(18.dp))
            }
        }

        // Круглые кнопки с номерами: крупные, попадать легко даже мокрым пальцем
        SwitcherStyle.NUMBERS -> Row(
            Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            timers.forEachIndexed { i, t ->
                val sel = i == current
                val ring = stateColor(t)
                Box(
                    Modifier
                        .size(48.dp)
                        .neu(p, 24.dp, elevation = if (sel) 2.dp else 5.dp, pressed = sel)
                        .then(if (sel) Modifier.clip(CircleShape).background(p.accent) else Modifier)
                        .then(if (ring != null && !sel) Modifier.border(2.dp, ring, CircleShape) else Modifier)
                        .clip(CircleShape)
                        .clickable { onSelect(i) },
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        "${i + 1}", fontSize = 19.sp, fontWeight = FontWeight.Bold,
                        color = if (sel) androidx.compose.ui.graphics.Color.White else p.text,
                    )
                }
            }
            RoundButton(Icons.Filled.Add, "Добавить таймер", size = 48.dp, onClick = onAdd)
        }

        // Стрелки ‹ › по краям и название текущего таймера
        SwitcherStyle.ARROWS -> Row(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            RoundButton(KIcons.ChevronLeft, "Предыдущий таймер", size = 48.dp) {
                onSelect((current - 1).coerceAtLeast(0))
            }
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                val t = timers.getOrNull(current)
                Text(t?.name ?: "", color = p.text, fontSize = 16.sp, fontWeight = FontWeight.Medium, maxLines = 1,
                    overflow = TextOverflow.Ellipsis)
                Text("${current + 1} из ${timers.size}", color = p.sub, fontSize = 13.sp)
            }
            RoundButton(KIcons.ChevronRight, "Следующий таймер", size = 48.dp) {
                onSelect((current + 1).coerceAtMost(timers.lastIndex))
            }
            RoundButton(Icons.Filled.Add, "Добавить таймер", size = 48.dp, onClick = onAdd)
        }
    }
}
