import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, notePaper, peachLightColors, type ThemeColors } from '../../theme/tokens.ts';
import type { TodoItem } from '../../types/todo.ts';
import { colorFor, dateKey, twoDigits } from '../../utils/calendarGrid.ts';

interface CellProps {
  date: Date;
  today: boolean;
  selected: boolean;
  muted: boolean;
  past?: boolean;
  colors: ThemeColors;
  todos: TodoItem[];
  onPress(date: Date): void;
}

export function CalendarDayCell({
  date,
  today,
  selected,
  muted,
  past = false,
  colors,
  todos,
  onPress,
}: CellProps) {
  const first = todos[0];
  const count = todos.filter((task) => !task.isCompleted).length;
  const stacked = count > 1;
  const dayLabel = twoDigits(date.getDate());

  if (!first) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${dateKey(date)}, 0 pinned`}
        accessibilityState={{ selected }}
        onPress={() => onPress(date)}
        style={({ pressed }) => [
          styles.emptyCell,
          { opacity: pressed ? 0.55 : muted && !today ? 0.34 : 1 },
        ]}
      >
        <View
          style={[
            styles.circle,
            selected && !today && {
              borderColor: colors.accent,
              backgroundColor: colors.accentSoft + '50',
            },
            today && {
              backgroundColor: colors.accent,
              borderColor: colors.accent,
              boxShadow: `0px 2px 6px ${colors.accent}44`,
            },
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.2}
            style={[
              styles.text,
              today && styles.todayText,
              {
                color: today
                  ? colors.bgSurface
                  : past && !muted
                    ? colors.textSecondary
                    : colors.textPrimary,
              },
            ]}
          >
            {dayLabel}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dateKey(date)}, ${count} pinned`}
      accessibilityState={{ selected }}
      onPress={() => onPress(date)}
      style={({ pressed }) => [
        styles.pinnedCell,
        { opacity: pressed ? 0.6 : muted && !today ? 0.45 : 1 },
      ]}
    >
      <View
        style={[
          styles.cornerBadge,
          today && { backgroundColor: colors.accent },
          selected && !today && { borderColor: colors.accent, borderWidth: 1.2 },
        ]}
      >
        <Text
          maxFontSizeMultiplier={1.1}
          style={[
            styles.cornerText,
            {
              color: today
                ? colors.bgSurface
                : selected
                  ? colors.accent
                  : past && !muted
                    ? colors.textSecondary
                    : colors.textPrimary,
            },
          ]}
        >
          {dayLabel}
        </Text>
      </View>

      <View
        style={[
          styles.note,
          {
            opacity: count ? 1 : 0.68,
            transform: [{ rotate: date.getDate() % 2 ? '-3.5deg' : '3.5deg' }],
          },
        ]}
      >
        {stacked ? <View style={styles.stack} /> : null}
        <View style={[styles.paper, { backgroundColor: notePaper[colorFor(first)] }]}>
          <View style={styles.pin} />
          <Text style={styles.title} numberOfLines={2} maxFontSizeMultiplier={1.05}>
            {count ? first.title : `✓ ${first.title}`}
          </Text>
        </View>
        {stacked ? (
          <Text style={styles.badge} maxFontSizeMultiplier={1.05}>
            +{count - 1}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  emptyCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 30,
    width: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  text: {
    fontFamily: fontFamily.sansMedium,
    fontSize: 15,
    includeFontPadding: false,
  },
  todayText: {
    fontFamily: fontFamily.sansSemiBold,
  },
  pinnedCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 1,
  },
  cornerBadge: {
    alignSelf: 'flex-start',
    marginLeft: 3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  cornerText: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 10.5,
    includeFontPadding: false,
  },
  note: {
    width: 34,
    height: 29,
    marginTop: -2,
    marginLeft: 6,
  },
  stack: {
    ...StyleSheet.absoluteFill,
    borderRadius: 3,
    backgroundColor: notePaper.yellow,
    transform: [{ rotate: '8deg' }, { translateX: 2.5 }],
  },
  paper: {
    flex: 1,
    borderRadius: 3,
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.11)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    paddingTop: 3,
  },
  pin: {
    position: 'absolute',
    top: -2,
    backgroundColor: peachLightColors.urgencyUrgent,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.18)',
  },
  title: {
    fontFamily: fontFamily.sansMedium,
    fontSize: 8.5,
    lineHeight: 10,
    textAlign: 'center',
    color: peachLightColors.textPrimary,
  },
  badge: {
    position: 'absolute',
    right: -5,
    bottom: -3,
    fontSize: 8.5,
    color: '#FFFFFF',
    backgroundColor: peachLightColors.textSecondary,
    paddingHorizontal: 3.5,
    paddingVertical: 0.5,
    borderRadius: 7,
    overflow: 'hidden',
    boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.18)',
    fontFamily: fontFamily.sansSemiBold,
  },
});
