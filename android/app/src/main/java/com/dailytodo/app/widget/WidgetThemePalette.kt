package com.dailytodo.app.widget

import android.content.Context
import android.os.Build
import android.widget.RemoteViews
import androidx.annotation.ColorRes
import androidx.annotation.DrawableRes
import androidx.core.content.ContextCompat
import com.dailytodo.app.R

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
  @ColorRes val textPrimary: Int,
  @ColorRes val textSecondary: Int,
  @ColorRes val textMuted: Int,
  @ColorRes val accentColor: Int,
  @ColorRes val urgencyNormalColor: Int,
  @ColorRes val urgencyHighColor: Int,
  @ColorRes val urgencyUrgentColor: Int,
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
    textPrimary = R.color.widget_mint_dark_text_primary,
    textSecondary = R.color.widget_mint_dark_text_secondary,
    textMuted = R.color.widget_mint_dark_text_muted,
    accentColor = R.color.widget_mint_dark_accent,
    urgencyNormalColor = R.color.widget_mint_dark_urgency_normal,
    urgencyHighColor = R.color.widget_mint_dark_urgency_high,
    urgencyUrgentColor = R.color.widget_mint_dark_urgency_urgent,
  )

  fun forPreference(preference: WidgetThemePreference): WidgetThemeResources {
    return when (preference) {
      WidgetThemePreference.PEACH_SYSTEM -> PEACH_SYSTEM
      WidgetThemePreference.PEACH_LIGHT -> PEACH_LIGHT
      WidgetThemePreference.PEACH_DARK -> PEACH_DARK
      WidgetThemePreference.MINT_SYSTEM -> MINT_SYSTEM
      WidgetThemePreference.MINT_LIGHT -> MINT_LIGHT
      WidgetThemePreference.MINT_DARK -> MINT_DARK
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
