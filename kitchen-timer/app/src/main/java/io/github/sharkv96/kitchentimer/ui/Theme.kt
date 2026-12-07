package io.github.sharkv96.kitchentimer.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import io.github.sharkv96.kitchentimer.data.ThemeMode

@Immutable
data class Palette(
    val dark: Boolean,
    val bg: Color,
    val surface: Color,
    val shadowDark: Color,
    val shadowLight: Color,
    val text: Color,
    val sub: Color,
    val accent: Color,
    val accentSoft: Color,
    val ringing: Color,
    val tick: Color,
    /** Стиль "стекло": полупрозрачные панели на цветном фоне. */
    val glass: Boolean = false,
    /** Лицевая часть циферблата. */
    val face: Color = bg,
    /** Фон диалогов (должен быть почти непрозрачным, чтобы текст читался). */
    val dialog: Color = surface,
    /** Цвета фона в стиле "стекло": две краски градиента и три пятна. */
    val backdrop: List<Color> = emptyList(),
)

val LightPalette = Palette(
    dark = false,
    bg = Color(0xFFE9E7EE), surface = Color(0xFFF1EFF4),
    shadowDark = Color(0x55878198), shadowLight = Color(0xFFFFFFFF),
    text = Color(0xFF2A2830), sub = Color(0xFF6C6876),
    accent = Color(0xFFE8742F), accentSoft = Color(0x55E8742F),
    ringing = Color(0xFFD9412F), tick = Color(0xFF3A3742),
)

val DarkPalette = Palette(
    dark = true,
    bg = Color(0xFF1E1D22), surface = Color(0xFF25242A),
    shadowDark = Color(0xAA08080A), shadowLight = Color(0x22FFFFFF),
    text = Color(0xFFF0EEF4), sub = Color(0xFFA6A2AE),
    accent = Color(0xFFF08A4B), accentSoft = Color(0x55F08A4B),
    ringing = Color(0xFFFF5A47), tick = Color(0xFFCFCBD6),
)

val GlassLightPalette = Palette(
    dark = false, glass = true,
    bg = Color(0xFFF3E6E4), surface = Color(0x59FFFFFF), face = Color(0x26FFFFFF),
    dialog = Color(0xF2F7F3F6),
    shadowDark = Color(0x2A5A4A70), shadowLight = Color(0x00FFFFFF),
    text = Color(0xFF221F2A), sub = Color(0xFF5E5868),
    accent = Color(0xFFE8742F), accentSoft = Color(0x55E8742F),
    ringing = Color(0xFFD9412F), tick = Color(0xFF2E2A36),
    backdrop = listOf(Color(0xFFFFE3D3), Color(0xFFD9E0FF), Color(0xFFFFB98C), Color(0xFFF5A8CB), Color(0xFF9FBBFF)),
)

val GlassDarkPalette = Palette(
    dark = true, glass = true,
    bg = Color(0xFF141022), surface = Color(0x24FFFFFF), face = Color(0x0FFFFFFF),
    dialog = Color(0xF2231E33),
    shadowDark = Color(0x66000000), shadowLight = Color(0x00FFFFFF),
    text = Color(0xFFF4F1FA), sub = Color(0xFFB4AEC2),
    accent = Color(0xFFF08A4B), accentSoft = Color(0x55F08A4B),
    ringing = Color(0xFFFF5A47), tick = Color(0xFFE6E1F0),
    backdrop = listOf(Color(0xFF1B1433), Color(0xFF0C1A2A), Color(0xB3E8742F), Color(0x997B4DFF), Color(0x8C1FA6A0)),
)

val LocalPalette = staticCompositionLocalOf { LightPalette }

@Composable
fun KitchenTheme(mode: ThemeMode, glass: Boolean = false, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }
    val p = when {
        glass && dark -> GlassDarkPalette
        glass -> GlassLightPalette
        dark -> DarkPalette
        else -> LightPalette
    }
    val scheme = if (dark) darkColorScheme(
        primary = p.accent, background = p.bg, surface = p.surface, onSurface = p.text,
        onBackground = p.text, surfaceContainerHigh = p.surface, surfaceContainer = p.surface,
        onSurfaceVariant = p.sub, error = p.ringing,
    ) else lightColorScheme(
        primary = p.accent, background = p.bg, surface = p.surface, onSurface = p.text,
        onBackground = p.text, surfaceContainerHigh = p.surface, surfaceContainer = p.surface,
        onSurfaceVariant = p.sub, error = p.ringing,
    )
    androidx.compose.runtime.CompositionLocalProvider(LocalPalette provides p) {
        MaterialTheme(colorScheme = scheme, content = content)
    }
}
