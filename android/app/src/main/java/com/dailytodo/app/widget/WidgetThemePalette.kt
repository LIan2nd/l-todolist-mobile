package com.dailytodo.app.widget

import android.content.Context
import android.os.Build
import android.widget.RemoteViews
import androidx.annotation.ColorRes
import androidx.annotation.DrawableRes
import androidx.core.content.ContextCompat
import com.dailytodo.app.R
import java.util.Calendar

data class WidgetThemeResources(
  @DrawableRes val rootBackground: Int,
  @DrawableRes val inputBorderIdle: Int,
  @DrawableRes val inputBorderFocus: Int,
  @DrawableRes val divider: Int,
  @DrawableRes val checkbox: Int,
  @DrawableRes val urgencyHighDot: Int,
  @DrawableRes val urgencyUrgentDot: Int,
  @ColorRes val bgCanvas: Int,
  @ColorRes val bgSubtle: Int,
  @ColorRes val hairlineColor: Int,
  @ColorRes val inputBorderIdleColor: Int,
  @ColorRes val textPrimary: Int,
  @ColorRes val textSecondary: Int,
  @ColorRes val textMuted: Int,
  @ColorRes val accentColor: Int,
  @ColorRes val urgencyNormalColor: Int,
  @ColorRes val urgencyHighColor: Int,
  @ColorRes val urgencyUrgentColor: Int,
  val season: WidgetSeason? = null,
)

object WidgetThemePalette {
  private val PEACH_SYSTEM = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_peach_system,
    inputBorderIdle = R.drawable.widget_input_border_peach_system,
    inputBorderFocus = R.drawable.widget_input_border_focus_peach_system,
    divider = R.drawable.widget_divider_peach_system,
    checkbox = R.drawable.widget_checkbox_peach_system,
    urgencyHighDot = R.drawable.widget_dot_peach_system_high,
    urgencyUrgentDot = R.drawable.widget_dot_peach_system_urgent,
    bgCanvas = R.color.widget_peach_system_bg_canvas,
    bgSubtle = R.color.widget_peach_system_bg_subtle,
    hairlineColor = R.color.widget_peach_system_hairline,
    inputBorderIdleColor = R.color.widget_peach_system_input_border_idle,
    textPrimary = R.color.widget_peach_system_text_primary,
    textSecondary = R.color.widget_peach_system_text_secondary,
    textMuted = R.color.widget_peach_system_text_muted,
    accentColor = R.color.widget_peach_system_accent,
    urgencyNormalColor = R.color.widget_peach_system_urgency_normal,
    urgencyHighColor = R.color.widget_peach_system_urgency_high,
    urgencyUrgentColor = R.color.widget_peach_system_urgency_urgent,
  )

  private val PEACH_LIGHT = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_peach_light,
    inputBorderIdle = R.drawable.widget_input_border_peach_light,
    inputBorderFocus = R.drawable.widget_input_border_focus_peach_light,
    divider = R.drawable.widget_divider_peach_light,
    checkbox = R.drawable.widget_checkbox_peach_light,
    urgencyHighDot = R.drawable.widget_dot_peach_light_high,
    urgencyUrgentDot = R.drawable.widget_dot_peach_light_urgent,
    bgCanvas = R.color.widget_peach_light_bg_canvas,
    bgSubtle = R.color.widget_peach_light_bg_subtle,
    hairlineColor = R.color.widget_peach_light_hairline,
    inputBorderIdleColor = R.color.widget_peach_light_input_border_idle,
    textPrimary = R.color.widget_peach_light_text_primary,
    textSecondary = R.color.widget_peach_light_text_secondary,
    textMuted = R.color.widget_peach_light_text_muted,
    accentColor = R.color.widget_peach_light_accent,
    urgencyNormalColor = R.color.widget_peach_light_urgency_normal,
    urgencyHighColor = R.color.widget_peach_light_urgency_high,
    urgencyUrgentColor = R.color.widget_peach_light_urgency_urgent,
  )

  private val PEACH_DARK = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_peach_dark,
    inputBorderIdle = R.drawable.widget_input_border_peach_dark,
    inputBorderFocus = R.drawable.widget_input_border_focus_peach_dark,
    divider = R.drawable.widget_divider_peach_dark,
    checkbox = R.drawable.widget_checkbox_peach_dark,
    urgencyHighDot = R.drawable.widget_dot_peach_dark_high,
    urgencyUrgentDot = R.drawable.widget_dot_peach_dark_urgent,
    bgCanvas = R.color.widget_peach_dark_bg_canvas,
    bgSubtle = R.color.widget_peach_dark_bg_subtle,
    hairlineColor = R.color.widget_peach_dark_hairline,
    inputBorderIdleColor = R.color.widget_peach_dark_input_border_idle,
    textPrimary = R.color.widget_peach_dark_text_primary,
    textSecondary = R.color.widget_peach_dark_text_secondary,
    textMuted = R.color.widget_peach_dark_text_muted,
    accentColor = R.color.widget_peach_dark_accent,
    urgencyNormalColor = R.color.widget_peach_dark_urgency_normal,
    urgencyHighColor = R.color.widget_peach_dark_urgency_high,
    urgencyUrgentColor = R.color.widget_peach_dark_urgency_urgent,
  )

  private val MINT_SYSTEM = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_mint_system,
    inputBorderIdle = R.drawable.widget_input_border_mint_system,
    inputBorderFocus = R.drawable.widget_input_border_focus_mint_system,
    divider = R.drawable.widget_divider_mint_system,
    checkbox = R.drawable.widget_checkbox_mint_system,
    urgencyHighDot = R.drawable.widget_dot_mint_system_high,
    urgencyUrgentDot = R.drawable.widget_dot_mint_system_urgent,
    bgCanvas = R.color.widget_mint_system_bg_canvas,
    bgSubtle = R.color.widget_mint_system_bg_subtle,
    hairlineColor = R.color.widget_mint_system_hairline,
    inputBorderIdleColor = R.color.widget_mint_system_input_border_idle,
    textPrimary = R.color.widget_mint_system_text_primary,
    textSecondary = R.color.widget_mint_system_text_secondary,
    textMuted = R.color.widget_mint_system_text_muted,
    accentColor = R.color.widget_mint_system_accent,
    urgencyNormalColor = R.color.widget_mint_system_urgency_normal,
    urgencyHighColor = R.color.widget_mint_system_urgency_high,
    urgencyUrgentColor = R.color.widget_mint_system_urgency_urgent,
  )

  private val MINT_LIGHT = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_mint_light,
    inputBorderIdle = R.drawable.widget_input_border_mint_light,
    inputBorderFocus = R.drawable.widget_input_border_focus_mint_light,
    divider = R.drawable.widget_divider_mint_light,
    checkbox = R.drawable.widget_checkbox_mint_light,
    urgencyHighDot = R.drawable.widget_dot_mint_light_high,
    urgencyUrgentDot = R.drawable.widget_dot_mint_light_urgent,
    bgCanvas = R.color.widget_mint_light_bg_canvas,
    bgSubtle = R.color.widget_mint_light_bg_subtle,
    hairlineColor = R.color.widget_mint_light_hairline,
    inputBorderIdleColor = R.color.widget_mint_light_input_border_idle,
    textPrimary = R.color.widget_mint_light_text_primary,
    textSecondary = R.color.widget_mint_light_text_secondary,
    textMuted = R.color.widget_mint_light_text_muted,
    accentColor = R.color.widget_mint_light_accent,
    urgencyNormalColor = R.color.widget_mint_light_urgency_normal,
    urgencyHighColor = R.color.widget_mint_light_urgency_high,
    urgencyUrgentColor = R.color.widget_mint_light_urgency_urgent,
  )

  private val MINT_DARK = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_mint_dark,
    inputBorderIdle = R.drawable.widget_input_border_mint_dark,
    inputBorderFocus = R.drawable.widget_input_border_focus_mint_dark,
    divider = R.drawable.widget_divider_mint_dark,
    checkbox = R.drawable.widget_checkbox_mint_dark,
    urgencyHighDot = R.drawable.widget_dot_mint_dark_high,
    urgencyUrgentDot = R.drawable.widget_dot_mint_dark_urgent,
    bgCanvas = R.color.widget_mint_dark_bg_canvas,
    bgSubtle = R.color.widget_mint_dark_bg_subtle,
    hairlineColor = R.color.widget_mint_dark_hairline,
    inputBorderIdleColor = R.color.widget_mint_dark_input_border_idle,
    textPrimary = R.color.widget_mint_dark_text_primary,
    textSecondary = R.color.widget_mint_dark_text_secondary,
    textMuted = R.color.widget_mint_dark_text_muted,
    accentColor = R.color.widget_mint_dark_accent,
    urgencyNormalColor = R.color.widget_mint_dark_urgency_normal,
    urgencyHighColor = R.color.widget_mint_dark_urgency_high,
    urgencyUrgentColor = R.color.widget_mint_dark_urgency_urgent,
  )

  private val SPRING_SYSTEM = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_spring_system,
    inputBorderIdle = R.drawable.widget_input_border_spring_system,
    inputBorderFocus = R.drawable.widget_input_border_focus_spring_system,
    divider = R.drawable.widget_divider_spring_system,
    checkbox = R.drawable.widget_checkbox_spring_system,
    urgencyHighDot = R.drawable.widget_dot_spring_system_high,
    urgencyUrgentDot = R.drawable.widget_dot_spring_system_urgent,
    bgCanvas = R.color.widget_spring_system_bg_canvas,
    bgSubtle = R.color.widget_spring_system_bg_subtle,
    hairlineColor = R.color.widget_spring_system_hairline,
    inputBorderIdleColor = R.color.widget_spring_system_input_border_idle,
    textPrimary = R.color.widget_spring_system_text_primary,
    textSecondary = R.color.widget_spring_system_text_secondary,
    textMuted = R.color.widget_spring_system_text_muted,
    accentColor = R.color.widget_spring_system_accent,
    urgencyNormalColor = R.color.widget_spring_system_urgency_normal,
    urgencyHighColor = R.color.widget_spring_system_urgency_high,
    urgencyUrgentColor = R.color.widget_spring_system_urgency_urgent,
    season = WidgetSeason.SPRING,
  )

  private val SPRING_LIGHT = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_spring_light,
    inputBorderIdle = R.drawable.widget_input_border_spring_light,
    inputBorderFocus = R.drawable.widget_input_border_focus_spring_light,
    divider = R.drawable.widget_divider_spring_light,
    checkbox = R.drawable.widget_checkbox_spring_light,
    urgencyHighDot = R.drawable.widget_dot_spring_light_high,
    urgencyUrgentDot = R.drawable.widget_dot_spring_light_urgent,
    bgCanvas = R.color.widget_spring_light_bg_canvas,
    bgSubtle = R.color.widget_spring_light_bg_subtle,
    hairlineColor = R.color.widget_spring_light_hairline,
    inputBorderIdleColor = R.color.widget_spring_light_input_border_idle,
    textPrimary = R.color.widget_spring_light_text_primary,
    textSecondary = R.color.widget_spring_light_text_secondary,
    textMuted = R.color.widget_spring_light_text_muted,
    accentColor = R.color.widget_spring_light_accent,
    urgencyNormalColor = R.color.widget_spring_light_urgency_normal,
    urgencyHighColor = R.color.widget_spring_light_urgency_high,
    urgencyUrgentColor = R.color.widget_spring_light_urgency_urgent,
    season = WidgetSeason.SPRING,
  )

  private val SPRING_DARK = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_spring_dark,
    inputBorderIdle = R.drawable.widget_input_border_spring_dark,
    inputBorderFocus = R.drawable.widget_input_border_focus_spring_dark,
    divider = R.drawable.widget_divider_spring_dark,
    checkbox = R.drawable.widget_checkbox_spring_dark,
    urgencyHighDot = R.drawable.widget_dot_spring_dark_high,
    urgencyUrgentDot = R.drawable.widget_dot_spring_dark_urgent,
    bgCanvas = R.color.widget_spring_dark_bg_canvas,
    bgSubtle = R.color.widget_spring_dark_bg_subtle,
    hairlineColor = R.color.widget_spring_dark_hairline,
    inputBorderIdleColor = R.color.widget_spring_dark_input_border_idle,
    textPrimary = R.color.widget_spring_dark_text_primary,
    textSecondary = R.color.widget_spring_dark_text_secondary,
    textMuted = R.color.widget_spring_dark_text_muted,
    accentColor = R.color.widget_spring_dark_accent,
    urgencyNormalColor = R.color.widget_spring_dark_urgency_normal,
    urgencyHighColor = R.color.widget_spring_dark_urgency_high,
    urgencyUrgentColor = R.color.widget_spring_dark_urgency_urgent,
    season = WidgetSeason.SPRING,
  )

  private val SUMMER_SYSTEM = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_summer_system,
    inputBorderIdle = R.drawable.widget_input_border_summer_system,
    inputBorderFocus = R.drawable.widget_input_border_focus_summer_system,
    divider = R.drawable.widget_divider_summer_system,
    checkbox = R.drawable.widget_checkbox_summer_system,
    urgencyHighDot = R.drawable.widget_dot_summer_system_high,
    urgencyUrgentDot = R.drawable.widget_dot_summer_system_urgent,
    bgCanvas = R.color.widget_summer_system_bg_canvas,
    bgSubtle = R.color.widget_summer_system_bg_subtle,
    hairlineColor = R.color.widget_summer_system_hairline,
    inputBorderIdleColor = R.color.widget_summer_system_input_border_idle,
    textPrimary = R.color.widget_summer_system_text_primary,
    textSecondary = R.color.widget_summer_system_text_secondary,
    textMuted = R.color.widget_summer_system_text_muted,
    accentColor = R.color.widget_summer_system_accent,
    urgencyNormalColor = R.color.widget_summer_system_urgency_normal,
    urgencyHighColor = R.color.widget_summer_system_urgency_high,
    urgencyUrgentColor = R.color.widget_summer_system_urgency_urgent,
    season = WidgetSeason.SUMMER,
  )

  private val SUMMER_LIGHT = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_summer_light,
    inputBorderIdle = R.drawable.widget_input_border_summer_light,
    inputBorderFocus = R.drawable.widget_input_border_focus_summer_light,
    divider = R.drawable.widget_divider_summer_light,
    checkbox = R.drawable.widget_checkbox_summer_light,
    urgencyHighDot = R.drawable.widget_dot_summer_light_high,
    urgencyUrgentDot = R.drawable.widget_dot_summer_light_urgent,
    bgCanvas = R.color.widget_summer_light_bg_canvas,
    bgSubtle = R.color.widget_summer_light_bg_subtle,
    hairlineColor = R.color.widget_summer_light_hairline,
    inputBorderIdleColor = R.color.widget_summer_light_input_border_idle,
    textPrimary = R.color.widget_summer_light_text_primary,
    textSecondary = R.color.widget_summer_light_text_secondary,
    textMuted = R.color.widget_summer_light_text_muted,
    accentColor = R.color.widget_summer_light_accent,
    urgencyNormalColor = R.color.widget_summer_light_urgency_normal,
    urgencyHighColor = R.color.widget_summer_light_urgency_high,
    urgencyUrgentColor = R.color.widget_summer_light_urgency_urgent,
    season = WidgetSeason.SUMMER,
  )

  private val SUMMER_DARK = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_summer_dark,
    inputBorderIdle = R.drawable.widget_input_border_summer_dark,
    inputBorderFocus = R.drawable.widget_input_border_focus_summer_dark,
    divider = R.drawable.widget_divider_summer_dark,
    checkbox = R.drawable.widget_checkbox_summer_dark,
    urgencyHighDot = R.drawable.widget_dot_summer_dark_high,
    urgencyUrgentDot = R.drawable.widget_dot_summer_dark_urgent,
    bgCanvas = R.color.widget_summer_dark_bg_canvas,
    bgSubtle = R.color.widget_summer_dark_bg_subtle,
    hairlineColor = R.color.widget_summer_dark_hairline,
    inputBorderIdleColor = R.color.widget_summer_dark_input_border_idle,
    textPrimary = R.color.widget_summer_dark_text_primary,
    textSecondary = R.color.widget_summer_dark_text_secondary,
    textMuted = R.color.widget_summer_dark_text_muted,
    accentColor = R.color.widget_summer_dark_accent,
    urgencyNormalColor = R.color.widget_summer_dark_urgency_normal,
    urgencyHighColor = R.color.widget_summer_dark_urgency_high,
    urgencyUrgentColor = R.color.widget_summer_dark_urgency_urgent,
    season = WidgetSeason.SUMMER,
  )

  private val AUTUMN_SYSTEM = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_autumn_system,
    inputBorderIdle = R.drawable.widget_input_border_autumn_system,
    inputBorderFocus = R.drawable.widget_input_border_focus_autumn_system,
    divider = R.drawable.widget_divider_autumn_system,
    checkbox = R.drawable.widget_checkbox_autumn_system,
    urgencyHighDot = R.drawable.widget_dot_autumn_system_high,
    urgencyUrgentDot = R.drawable.widget_dot_autumn_system_urgent,
    bgCanvas = R.color.widget_autumn_system_bg_canvas,
    bgSubtle = R.color.widget_autumn_system_bg_subtle,
    hairlineColor = R.color.widget_autumn_system_hairline,
    inputBorderIdleColor = R.color.widget_autumn_system_input_border_idle,
    textPrimary = R.color.widget_autumn_system_text_primary,
    textSecondary = R.color.widget_autumn_system_text_secondary,
    textMuted = R.color.widget_autumn_system_text_muted,
    accentColor = R.color.widget_autumn_system_accent,
    urgencyNormalColor = R.color.widget_autumn_system_urgency_normal,
    urgencyHighColor = R.color.widget_autumn_system_urgency_high,
    urgencyUrgentColor = R.color.widget_autumn_system_urgency_urgent,
    season = WidgetSeason.AUTUMN,
  )

  private val AUTUMN_LIGHT = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_autumn_light,
    inputBorderIdle = R.drawable.widget_input_border_autumn_light,
    inputBorderFocus = R.drawable.widget_input_border_focus_autumn_light,
    divider = R.drawable.widget_divider_autumn_light,
    checkbox = R.drawable.widget_checkbox_autumn_light,
    urgencyHighDot = R.drawable.widget_dot_autumn_light_high,
    urgencyUrgentDot = R.drawable.widget_dot_autumn_light_urgent,
    bgCanvas = R.color.widget_autumn_light_bg_canvas,
    bgSubtle = R.color.widget_autumn_light_bg_subtle,
    hairlineColor = R.color.widget_autumn_light_hairline,
    inputBorderIdleColor = R.color.widget_autumn_light_input_border_idle,
    textPrimary = R.color.widget_autumn_light_text_primary,
    textSecondary = R.color.widget_autumn_light_text_secondary,
    textMuted = R.color.widget_autumn_light_text_muted,
    accentColor = R.color.widget_autumn_light_accent,
    urgencyNormalColor = R.color.widget_autumn_light_urgency_normal,
    urgencyHighColor = R.color.widget_autumn_light_urgency_high,
    urgencyUrgentColor = R.color.widget_autumn_light_urgency_urgent,
    season = WidgetSeason.AUTUMN,
  )

  private val AUTUMN_DARK = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_autumn_dark,
    inputBorderIdle = R.drawable.widget_input_border_autumn_dark,
    inputBorderFocus = R.drawable.widget_input_border_focus_autumn_dark,
    divider = R.drawable.widget_divider_autumn_dark,
    checkbox = R.drawable.widget_checkbox_autumn_dark,
    urgencyHighDot = R.drawable.widget_dot_autumn_dark_high,
    urgencyUrgentDot = R.drawable.widget_dot_autumn_dark_urgent,
    bgCanvas = R.color.widget_autumn_dark_bg_canvas,
    bgSubtle = R.color.widget_autumn_dark_bg_subtle,
    hairlineColor = R.color.widget_autumn_dark_hairline,
    inputBorderIdleColor = R.color.widget_autumn_dark_input_border_idle,
    textPrimary = R.color.widget_autumn_dark_text_primary,
    textSecondary = R.color.widget_autumn_dark_text_secondary,
    textMuted = R.color.widget_autumn_dark_text_muted,
    accentColor = R.color.widget_autumn_dark_accent,
    urgencyNormalColor = R.color.widget_autumn_dark_urgency_normal,
    urgencyHighColor = R.color.widget_autumn_dark_urgency_high,
    urgencyUrgentColor = R.color.widget_autumn_dark_urgency_urgent,
    season = WidgetSeason.AUTUMN,
  )

  private val WINTER_SYSTEM = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_winter_system,
    inputBorderIdle = R.drawable.widget_input_border_winter_system,
    inputBorderFocus = R.drawable.widget_input_border_focus_winter_system,
    divider = R.drawable.widget_divider_winter_system,
    checkbox = R.drawable.widget_checkbox_winter_system,
    urgencyHighDot = R.drawable.widget_dot_winter_system_high,
    urgencyUrgentDot = R.drawable.widget_dot_winter_system_urgent,
    bgCanvas = R.color.widget_winter_system_bg_canvas,
    bgSubtle = R.color.widget_winter_system_bg_subtle,
    hairlineColor = R.color.widget_winter_system_hairline,
    inputBorderIdleColor = R.color.widget_winter_system_input_border_idle,
    textPrimary = R.color.widget_winter_system_text_primary,
    textSecondary = R.color.widget_winter_system_text_secondary,
    textMuted = R.color.widget_winter_system_text_muted,
    accentColor = R.color.widget_winter_system_accent,
    urgencyNormalColor = R.color.widget_winter_system_urgency_normal,
    urgencyHighColor = R.color.widget_winter_system_urgency_high,
    urgencyUrgentColor = R.color.widget_winter_system_urgency_urgent,
    season = WidgetSeason.WINTER,
  )

  private val WINTER_LIGHT = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_winter_light,
    inputBorderIdle = R.drawable.widget_input_border_winter_light,
    inputBorderFocus = R.drawable.widget_input_border_focus_winter_light,
    divider = R.drawable.widget_divider_winter_light,
    checkbox = R.drawable.widget_checkbox_winter_light,
    urgencyHighDot = R.drawable.widget_dot_winter_light_high,
    urgencyUrgentDot = R.drawable.widget_dot_winter_light_urgent,
    bgCanvas = R.color.widget_winter_light_bg_canvas,
    bgSubtle = R.color.widget_winter_light_bg_subtle,
    hairlineColor = R.color.widget_winter_light_hairline,
    inputBorderIdleColor = R.color.widget_winter_light_input_border_idle,
    textPrimary = R.color.widget_winter_light_text_primary,
    textSecondary = R.color.widget_winter_light_text_secondary,
    textMuted = R.color.widget_winter_light_text_muted,
    accentColor = R.color.widget_winter_light_accent,
    urgencyNormalColor = R.color.widget_winter_light_urgency_normal,
    urgencyHighColor = R.color.widget_winter_light_urgency_high,
    urgencyUrgentColor = R.color.widget_winter_light_urgency_urgent,
    season = WidgetSeason.WINTER,
  )

  private val WINTER_DARK = WidgetThemeResources(
    rootBackground = R.drawable.widget_bg_winter_dark,
    inputBorderIdle = R.drawable.widget_input_border_winter_dark,
    inputBorderFocus = R.drawable.widget_input_border_focus_winter_dark,
    divider = R.drawable.widget_divider_winter_dark,
    checkbox = R.drawable.widget_checkbox_winter_dark,
    urgencyHighDot = R.drawable.widget_dot_winter_dark_high,
    urgencyUrgentDot = R.drawable.widget_dot_winter_dark_urgent,
    bgCanvas = R.color.widget_winter_dark_bg_canvas,
    bgSubtle = R.color.widget_winter_dark_bg_subtle,
    hairlineColor = R.color.widget_winter_dark_hairline,
    inputBorderIdleColor = R.color.widget_winter_dark_input_border_idle,
    textPrimary = R.color.widget_winter_dark_text_primary,
    textSecondary = R.color.widget_winter_dark_text_secondary,
    textMuted = R.color.widget_winter_dark_text_muted,
    accentColor = R.color.widget_winter_dark_accent,
    urgencyNormalColor = R.color.widget_winter_dark_urgency_normal,
    urgencyHighColor = R.color.widget_winter_dark_urgency_high,
    urgencyUrgentColor = R.color.widget_winter_dark_urgency_urgent,
    season = WidgetSeason.WINTER,
  )

  fun forPreference(
    preference: WidgetThemePreference,
    calendar: Calendar = Calendar.getInstance(),
  ): WidgetThemeResources {
    return when (preference.resolvedConcrete(calendar)) {
      WidgetThemePreference.PEACH_SYSTEM -> PEACH_SYSTEM
      WidgetThemePreference.PEACH_LIGHT -> PEACH_LIGHT
      WidgetThemePreference.PEACH_DARK -> PEACH_DARK
      WidgetThemePreference.MINT_SYSTEM -> MINT_SYSTEM
      WidgetThemePreference.MINT_LIGHT -> MINT_LIGHT
      WidgetThemePreference.MINT_DARK -> MINT_DARK
      WidgetThemePreference.SPRING_SYSTEM -> SPRING_SYSTEM
      WidgetThemePreference.SPRING_LIGHT -> SPRING_LIGHT
      WidgetThemePreference.SPRING_DARK -> SPRING_DARK
      WidgetThemePreference.SUMMER_SYSTEM -> SUMMER_SYSTEM
      WidgetThemePreference.SUMMER_LIGHT -> SUMMER_LIGHT
      WidgetThemePreference.SUMMER_DARK -> SUMMER_DARK
      WidgetThemePreference.AUTUMN_SYSTEM -> AUTUMN_SYSTEM
      WidgetThemePreference.AUTUMN_LIGHT -> AUTUMN_LIGHT
      WidgetThemePreference.AUTUMN_DARK -> AUTUMN_DARK
      WidgetThemePreference.WINTER_SYSTEM -> WINTER_SYSTEM
      WidgetThemePreference.WINTER_LIGHT -> WINTER_LIGHT
      WidgetThemePreference.WINTER_DARK -> WINTER_DARK
      else -> PEACH_SYSTEM
    }
  }

  fun applyTextColor(
    views: RemoteViews,
    context: Context,
    viewId: Int,
    @ColorRes colorRes: Int,
  ) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      views.setColorStateList(viewId, "setTextColor", colorRes)
    } else {
      views.setTextColor(viewId, ContextCompat.getColor(context, colorRes))
    }
  }
}
