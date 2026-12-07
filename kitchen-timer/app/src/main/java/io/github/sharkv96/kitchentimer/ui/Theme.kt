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

val LocalPalette = staticCompositionLocalOf { LightPalette }

@Composable
fun KitchenTheme(mode: ThemeMode, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }
    val p = if (dark) DarkPalette else LightPalette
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
