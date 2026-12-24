import { ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { fontFamily, radii, typography, type ResolvedThemeId } from '../../theme/tokens.ts';
import { useAppTheme } from '../../theme/useAppTheme.ts';
import { months, twoDigits, weekdays } from '../../utils/calendarGrid.ts';

interface HeaderProps {
  date: Date;
  today: boolean;
  past: boolean;
  count: number;
  hasTasks: boolean;
  onToday(): void;
  onOpen(): void;
  onAdd(): void;
  onPrevMonth(): void;
  onNextMonth(): void;
}

function ThemeFlower({ themeId }: { themeId: ResolvedThemeId }) {
  if (themeId === 'peach-light') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Path d="M31 62 Q38 49 34 27" stroke="#B86B58" strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <Path d="M33 52 Q16 53 14 39 Q28 38 33 52 Z" fill="#869E7B" />
        <Path d="M35 46 Q46 33 57 39 Q52 50 35 46 Z" fill="#9BB18E" />
        {[0, 72, 144, 216, 288].map((angle) => (
          <Path
            key={angle}
            d="M34 25 C28 19 25 11 31 8 C32.8 7.2 33.6 9.5 34 10.6 C34.4 9.5 35.2 7.2 37 8 C43 11 40 19 34 25 Z"
            transform={`rotate(${angle}, 34, 25)`}
            fill="#FFF8F3"
            stroke="#F2C2B0"
            strokeWidth={0.8}
          />
        ))}
        {[0, 72, 144, 216, 288].map((angle) => (
          <Ellipse
            key={`tint-${angle}`}
            cx={34}
            cy={18.5}
            rx={3.2}
            ry={4.8}
            rotation={angle}
            origin="34,25"
            fill="#F4BAA8"
            opacity={0.48}
          />
        ))}
        <Circle cx={34} cy={25} r={5.4} fill="#F7D188" stroke="#D98A3C" strokeWidth={1.1} />
        <Circle cx={34} cy={25} r={2.2} fill="#D98A3C" opacity={0.65} />
      </Svg>
    );
  }

  if (themeId === 'peach-dark') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Defs>
          <RadialGradient id="peachHalo" cx="50%" cy="38%" r="48%">
            <Stop offset="0" stopColor="#FFAE8F" stopOpacity="0.52" />
            <Stop offset="0.55" stopColor="#F08A68" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#F08A68" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="peachPetalGlow" cx="50%" cy="72%" r="72%">
            <Stop offset="0" stopColor="#FFF3E6" stopOpacity="0.98" />
            <Stop offset="0.6" stopColor="#F8C2AE" stopOpacity="0.92" />
            <Stop offset="1" stopColor="#F4A992" stopOpacity="0.88" />
          </RadialGradient>
          <RadialGradient id="peachCoreGlow" cx="50%" cy="50%" r="55%">
            <Stop offset="0" stopColor="#FFFDF2" />
            <Stop offset="0.65" stopColor="#FFE5A3" />
            <Stop offset="1" stopColor="#F5B46B" />
          </RadialGradient>
        </Defs>
        <Circle cx={34} cy={25} r={25} fill="url(#peachHalo)" />
        <Path d="M31 62 Q38 49 34 27" stroke="#C98270" strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <Path d="M33 52 Q16 53 14 39 Q28 38 33 52 Z" fill="#6E8F7B" />
        <Path d="M35 46 Q46 33 57 39 Q52 50 35 46 Z" fill="#7EA08B" />
        {[30, 90, 150, 210, 270, 330].map((angle) => (
          <Ellipse
            key={`outer-${angle}`}
            cx={34}
            cy={14.5}
            rx={5.2}
            ry={10.2}
            rotation={angle}
            origin="34,25"
            fill="#F4A992"
            opacity={0.78}
          />
        ))}
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <Ellipse
            key={`inner-${angle}`}
            cx={34}
            cy={15.5}
            rx={4.6}
            ry={9.2}
            rotation={angle}
            origin="34,25"
            fill="url(#peachPetalGlow)"
          />
        ))}
        <Circle cx={34} cy={25} r={5.6} fill="url(#peachCoreGlow)" />
        <Circle cx={15} cy={14} r={1.6} fill="#FFE5A3" opacity={0.92} />
        <Circle cx={53} cy={12} r={1.4} fill="#FFF3E6" opacity={0.86} />
        <Circle cx={55} cy={28} r={1.15} fill="#FFAE8F" opacity={0.82} />
      </Svg>
    );
  }

  if (themeId === 'mint-light') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Path d="M30 62 Q39 49 34 27" stroke="#4D8B68" strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <Path d="M33 52 Q15 53 14 38 Q29 38 33 52 Z" fill="#4D8B68" />
        <Path d="M35 45 Q46 31 57 38 Q52 49 35 45 Z" fill="#6BA484" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <Ellipse
            key={angle}
            cx={34}
            cy={14.5}
            rx={3.9}
            ry={9.8}
            rotation={angle + 12}
            origin="34,25"
            fill="#FFFFFF"
            stroke="#CBE7D6"
            strokeWidth={0.85}
          />
        ))}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <Ellipse
            key={`base-${angle}`}
            cx={34}
            cy={19.5}
            rx={2}
            ry={4}
            rotation={angle + 12}
            origin="34,25"
            fill="#CBE7D6"
            opacity={0.62}
          />
        ))}
        <Circle cx={34} cy={25} r={5.8} fill="#E6B35A" stroke="#C8872E" strokeWidth={1.1} />
        <Circle cx={32.4} cy={23.6} r={1.8} fill="#F9E3A6" opacity={0.75} />
      </Svg>
    );
  }

  return (
    <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
      <Defs>
        <RadialGradient id="mintHalo" cx="50%" cy="38%" r="48%">
          <Stop offset="0" stopColor="#8AF0B8" stopOpacity="0.48" />
          <Stop offset="0.55" stopColor="#4AC789" stopOpacity="0.2" />
          <Stop offset="1" stopColor="#4AC789" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="mintPetalGlow" cx="50%" cy="76%" r="76%">
          <Stop offset="0" stopColor="#EEFFF5" stopOpacity="0.98" />
          <Stop offset="0.58" stopColor="#A9F0C8" stopOpacity="0.92" />
          <Stop offset="1" stopColor="#8CE2B2" stopOpacity="0.86" />
        </RadialGradient>
        <RadialGradient id="mintCoreGlow" cx="50%" cy="50%" r="55%">
          <Stop offset="0" stopColor="#FFF8CC" />
          <Stop offset="0.6" stopColor="#FFF3B0" />
          <Stop offset="1" stopColor="#DFFFE9" />
        </RadialGradient>
      </Defs>
      <Circle cx={34} cy={25} r={25} fill="url(#mintHalo)" />
      <Path d="M30 62 Q39 49 34 27" stroke="#529E77" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d="M33 52 Q15 53 14 38 Q29 38 33 52 Z" fill="#529E77" />
      <Path d="M35 45 Q46 31 57 38 Q52 49 35 45 Z" fill="#7AD4A3" />
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <Path
          key={angle}
          d="M34 25 C28 20 28 11 34 5 C40 11 40 20 34 25 Z"
          transform={`rotate(${angle}, 34, 25)`}
          fill="url(#mintPetalGlow)"
        />
      ))}
      <Circle cx={34} cy={25} r={5.4} fill="url(#mintCoreGlow)" />
      <Circle cx={14} cy={14} r={1.6} fill="#DFFFE9" opacity={0.94} />
      <Circle cx={53} cy={13} r={1.4} fill="#8AF0B8" opacity={0.88} />
      <Circle cx={55} cy={29} r={1.15} fill="#FFF3B0" opacity={0.84} />
    </Svg>
  );
}

export function CalendarHeaderCard({
  date,
  today,
  past,
  count,
  hasTasks,
  onToday,
  onOpen,
  onAdd,
  onPrevMonth,
  onNextMonth,
}: HeaderProps) {
  const { id, colors } = useAppTheme();
  const month = months[date.getMonth()]!;

  return (
    <>
      <View style={[styles.banner, { backgroundColor: colors.bgSubtle }]}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="binding" x1="0%" y1="0%" x2="100%" y2="70%">
                <Stop offset="0" stopColor={colors.bgSubtle} />
                <Stop offset="1" stopColor={colors.accentSoft} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#binding)" />
          </Svg>
        </View>

        <View style={styles.topMetaRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {month.slice(0, 3).toUpperCase()} {date.getFullYear()}
          </Text>
          {!today ? (
            <Pressable
              onPress={onToday}
              hitSlop={8}
              style={({ pressed }) => [
                styles.todayPill,
                { backgroundColor: colors.bgSurface },
                pressed && { opacity: 0.78 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Return to today"
            >
              <Text style={[styles.todayLabel, { color: colors.textPrimary }]}>Today</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.heroRow}>
          <Text maxFontSizeMultiplier={1.1} style={[styles.number, { color: colors.textPrimary }]}>
            {twoDigits(date.getDate())}
          </Text>
          <View style={styles.heroMeta}>
            <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.day, { color: colors.textPrimary }]}>
              {weekdays[date.getDay()]}
            </Text>
            <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.summary, { color: colors.textSecondary }]}>
              {today ? 'Today' : month} · {count} pinned
            </Text>
          </View>
          {today ? <ThemeFlower themeId={id} /> : null}
        </View>

        <View style={[styles.actions, { borderTopColor: colors.inputBorderIdle + '44' }]}>
          {past ? (
            hasTasks ? (
              <Pressable onPress={onOpen} style={styles.pastAction} accessibilityRole="button">
                <Text style={[styles.actionItalic, { color: colors.textPrimary }]}>
                  Review tasks on {month.slice(0, 3)} {date.getDate()}
                </Text>
              </Pressable>
            ) : (
              <View style={styles.pastAction}>
                <Text style={[styles.pastNotice, { color: colors.textSecondary }]}>
                  {month.slice(0, 3)} {date.getDate()} has passed · No tasks
                </Text>
              </View>
            )
          ) : (
            <>
              <Pressable onPress={onOpen} style={styles.actionPrompt} accessibilityRole="button">
                <Text style={[styles.actionItalic, { color: colors.textPrimary }]}>
                  {hasTasks ? 'Edit tasks' : 'Pin a task'} on {month.slice(0, 3)} {date.getDate()}
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.add,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.inputBorderIdle + '66',
                  },
                  pressed && { opacity: 0.78 },
                ]}
                onPress={onAdd}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Pin a task"
              >
                <Plus size={18} strokeWidth={1.9} color={colors.textPrimary} />
              </Pressable>
            </>
          )}
        </View>
      </View>

      <View
        style={[
          styles.spine,
          {
            backgroundColor: colors.accentSoft,
            borderColor: colors.borderHairline,
          },
        ]}
      >
        <Pressable
          onPress={onPrevMonth}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={({ pressed }) => [
            styles.spineNav,
            { backgroundColor: colors.bgSurface + 'B8' },
            pressed && { opacity: 0.7 },
          ]}
        >
          <ChevronLeft size={15} strokeWidth={2} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.rivetGroup} accessible={false}>
          {[0, 1].map((index) => (
            <View
              key={index}
              style={[
                styles.rivet,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.inputBorderIdle + '88',
                },
              ]}
            >
              <View style={[styles.rivetSheen, { backgroundColor: colors.bgCanvas }]} />
            </View>
          ))}
        </View>

        <Pressable
          onPress={onNextMonth}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={({ pressed }) => [
            styles.spineNav,
            { backgroundColor: colors.bgSurface + 'B8' },
            pressed && { opacity: 0.7 },
          ]}
        >
          <ChevronRight size={15} strokeWidth={2} color={colors.textPrimary} />
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: radii.sheet,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 11,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 26,
  },
  label: {
    ...typography.deadlineMeta,
    letterSpacing: 1.8,
  },
  todayPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  todayLabel: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginTop: 2,
  },
  number: {
    fontSize: 58,
    lineHeight: 68,
    fontFamily: fontFamily.editorialMedium,
    letterSpacing: -2,
    includeFontPadding: false,
  },
  heroMeta: {
    flex: 1,
  },
  day: {
    ...typography.sheetTitle,
    fontSize: 21,
  },
  summary: {
    ...typography.controlLabel,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 9,
    marginTop: 6,
  },
  actionPrompt: {
    flex: 1,
    minHeight: 34,
    justifyContent: 'center',
  },
  actionItalic: {
    fontFamily: fontFamily.editorialItalic,
    fontSize: 15.5,
    lineHeight: 21,
  },
  pastAction: {
    flex: 1,
    minHeight: 34,
    justifyContent: 'center',
  },
  pastNotice: {
    fontFamily: fontFamily.sansMedium,
    fontSize: 13.5,
  },
  add: {
    borderRadius: 17,
    borderWidth: 1,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spine: {
    marginTop: 10,
    height: 36,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingHorizontal: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spineNav: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rivetGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 36,
  },
  rivet: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 1,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.16)',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    paddingTop: 1.5,
    paddingLeft: 1.5,
  },
  rivetSheen: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    opacity: 0.85,
  },
});
