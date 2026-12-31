import { ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { fontFamily, radii, typography, type ResolvedThemeId } from '../../theme/tokens.ts';
import { useAppTheme } from '../../theme/useAppTheme.ts';
import { months, twoDigits, weekdays } from '../../utils/calendarGrid.ts';
import { SeasonalSpineDecoration } from '../seasonal/SeasonalEnvironment.tsx';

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

  if (themeId === 'mint-dark') {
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

  if (themeId === 'spring-light') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Path d="M16 58 Q30 46 42 30 Q49 21 56 17" stroke="#8C5D68" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Path d="M29 45 Q17 44 16 33 Q28 33 29 45 Z" fill="#82A88A" />
        {[0, 72, 144, 216, 288].map((angle) => (
          <Path
            key={angle}
            d="M36 27 C29 20 27 11 33 8 C34.8 7.3 35.6 9.8 36 11 C36.4 9.8 37.2 7.3 39 8 C45 11 43 20 36 27 Z"
            transform={`rotate(${angle}, 36, 27)`}
            fill="#FFEAF2"
            stroke="#EA9BB6"
            strokeWidth={0.85}
          />
        ))}
        <Circle cx={36} cy={27} r={4.6} fill="#F5A4BE" />
        <Circle cx={36} cy={27} r={2.2} fill="#FFF2B8" />
        <Ellipse cx={53} cy={18} rx={4.5} ry={3.2} rotation={-30} origin="53,18" fill="#F29EB9" />
        <Ellipse cx={18} cy={18} rx={3.6} ry={2.1} rotation={24} origin="18,18" fill="#F7C2D5" opacity={0.9} />
      </Svg>
    );
  }

  if (themeId === 'spring-dark') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Defs>
          <RadialGradient id="springHalo" cx="53%" cy="40%" r="48%">
            <Stop offset="0" stopColor="#FFA8C8" stopOpacity="0.52" />
            <Stop offset="0.55" stopColor="#D96B93" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#D96B93" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="springPetalGlow" cx="50%" cy="74%" r="74%">
            <Stop offset="0" stopColor="#FFF5F9" stopOpacity="0.98" />
            <Stop offset="0.6" stopColor="#F9B8CF" stopOpacity="0.94" />
            <Stop offset="1" stopColor="#EE8AAE" stopOpacity="0.88" />
          </RadialGradient>
        </Defs>
        <Circle cx={36} cy={27} r={25} fill="url(#springHalo)" />
        <Path d="M16 58 Q30 46 42 30 Q49 21 56 17" stroke="#A67683" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Path d="M29 45 Q17 44 16 33 Q28 33 29 45 Z" fill="#699177" />
        {[0, 72, 144, 216, 288].map((angle) => (
          <Path
            key={angle}
            d="M36 27 C29 20 27 11 33 8 C34.8 7.3 35.6 9.8 36 11 C36.4 9.8 37.2 7.3 39 8 C45 11 43 20 36 27 Z"
            transform={`rotate(${angle}, 36, 27)`}
            fill="url(#springPetalGlow)"
          />
        ))}
        <Circle cx={36} cy={27} r={4.6} fill="#FFF2C2" />
        <Ellipse cx={53} cy={18} rx={4.5} ry={3.2} rotation={-30} origin="53,18" fill="#F9B8CF" />
        <Circle cx={15} cy={16} r={1.6} fill="#FFE2EE" opacity={0.9} />
        <Circle cx={55} cy={31} r={1.3} fill="#FFA8C8" opacity={0.85} />
      </Svg>
    );
  }

  if (themeId === 'summer-light') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Path d="M31 62 Q38 49 34 27" stroke="#3D8A70" strokeWidth={2.3} strokeLinecap="round" fill="none" />
        <Path d="M33 52 Q15 53 14 38 Q29 38 33 52 Z" fill="#3D8A70" />
        <Path d="M35 45 Q47 32 57 38 Q52 50 35 45 Z" fill="#5BA68D" />
        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((angle) => (
          <Ellipse
            key={angle}
            cx={34}
            cy={13.8}
            rx={3.4}
            ry={9.2}
            rotation={angle}
            origin="34,25"
            fill={angle % 72 === 0 ? '#FFD365' : '#FFE494'}
            stroke="#E5A93B"
            strokeWidth={0.65}
          />
        ))}
        <Circle cx={34} cy={25} r={6.4} fill="#C87E2A" />
        <Circle cx={34} cy={25} r={3.6} fill="#E6A13C" />
      </Svg>
    );
  }

  if (themeId === 'summer-dark') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Defs>
          <RadialGradient id="summerHalo" cx="50%" cy="38%" r="48%">
            <Stop offset="0" stopColor="#7EE0FF" stopOpacity="0.46" />
            <Stop offset="0.55" stopColor="#4AA8CE" stopOpacity="0.18" />
            <Stop offset="1" stopColor="#4AA8CE" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="summerCore" cx="50%" cy="50%" r="55%">
            <Stop offset="0" stopColor="#FFFAD1" />
            <Stop offset="0.6" stopColor="#FFE17D" />
            <Stop offset="1" stopColor="#F0B14C" />
          </RadialGradient>
        </Defs>
        <Circle cx={34} cy={25} r={25} fill="url(#summerHalo)" />
        <Path d="M31 62 Q38 49 34 27" stroke="#539E8B" strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <Path d="M33 52 Q15 53 14 38 Q29 38 33 52 Z" fill="#468C7D" />
        <Path d="M35 45 Q47 32 57 38 Q52 50 35 45 Z" fill="#63AD9D" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <Ellipse
            key={angle}
            cx={34}
            cy={14.5}
            rx={4.1}
            ry={9.5}
            rotation={angle}
            origin="34,25"
            fill={angle % 90 === 0 ? '#D8F5FF' : '#96DCF5'}
            opacity={0.92}
          />
        ))}
        <Circle cx={34} cy={25} r={5.8} fill="url(#summerCore)" />
        <Circle cx={14} cy={14} r={2.2} fill="#FFE885" opacity={0.95} />
        <Circle cx={54} cy={15} r={1.8} fill="#FFE885" opacity={0.9} />
        <Circle cx={53} cy={32} r={1.4} fill="#8EE8FF" opacity={0.86} />
      </Svg>
    );
  }

  if (themeId === 'autumn-light') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Path d="M32 62 Q36 50 34 38" stroke="#7D4A2A" strokeWidth={2.3} strokeLinecap="round" fill="none" />
        {/* Golden ginkgo leaf behind */}
        <Path d="M36 44 C46 42 57 32 55 21 C49 24 44 28 41 33 C40 27 38 23 34 21 C32 30 33 38 36 44 Z" fill="#E3A83F" stroke="#C48526" strokeWidth={0.8} />
        {/* Japanese maple leaf */}
        <Path
          d="M32 10 L35.8 22.5 L47.5 18 L41.5 29.2 L53 33.2 L40.5 39.2 L43 47.5 L33.5 43.2 L32 49 L30.5 43.2 L21 47.5 L23.5 39.2 L11 33.2 L22.5 29.2 L16.5 18 L28.2 22.5 Z"
          fill="#C9582A"
          stroke="#9E3C18"
          strokeWidth={0.85}
        />
        <Path d="M32 42 L32 18 M32 34 L21 28 M32 34 L43 28" stroke="#F6C892" strokeWidth={1} strokeLinecap="round" opacity={0.75} />
      </Svg>
    );
  }

  if (themeId === 'autumn-dark') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Defs>
          <RadialGradient id="autumnHalo" cx="48%" cy="44%" r="48%">
            <Stop offset="0" stopColor="#FFA559" stopOpacity="0.52" />
            <Stop offset="0.55" stopColor="#D6622B" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#D6622B" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="mapleGlow" cx="50%" cy="56%" r="60%">
            <Stop offset="0" stopColor="#FFE19C" />
            <Stop offset="0.55" stopColor="#F0944D" />
            <Stop offset="1" stopColor="#D45B2A" />
          </RadialGradient>
        </Defs>
        <Circle cx={33} cy={30} r={26} fill="url(#autumnHalo)" />
        <Path d="M32 62 Q36 50 34 38" stroke="#A66A43" strokeWidth={2.3} strokeLinecap="round" fill="none" />
        <Path d="M36 44 C46 42 57 32 55 21 C49 24 44 28 41 33 C40 27 38 23 34 21 C32 30 33 38 36 44 Z" fill="#F2BE5A" />
        <Path
          d="M32 10 L35.8 22.5 L47.5 18 L41.5 29.2 L53 33.2 L40.5 39.2 L43 47.5 L33.5 43.2 L32 49 L30.5 43.2 L21 47.5 L23.5 39.2 L11 33.2 L22.5 29.2 L16.5 18 L28.2 22.5 Z"
          fill="url(#mapleGlow)"
        />
        <Circle cx={14} cy={14} r={1.6} fill="#FFE19C" opacity={0.92} />
        <Circle cx={55} cy={13} r={1.4} fill="#FFA559" opacity={0.86} />
        <Circle cx={54} cy={46} r={1.2} fill="#F2BE5A" opacity={0.82} />
      </Svg>
    );
  }

  if (themeId === 'winter-light') {
    return (
      <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
        <Path d="M31 62 Q38 49 34 27" stroke="#4D7868" strokeWidth={2.2} strokeLinecap="round" fill="none" />
        {/* Evergreen frosted leaves */}
        <Path d="M33 52 Q15 53 14 38 Q29 38 33 52 Z" fill="#4D7D6D" />
        <Path d="M35 45 Q47 32 57 38 Q52 50 35 45 Z" fill="#649483" />
        {/* Frost petals */}
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <Ellipse
            key={angle}
            cx={34}
            cy={15}
            rx={5.2}
            ry={9.8}
            rotation={angle}
            origin="34,26"
            fill="#F4F9FF"
            stroke="#AEC9E6"
            strokeWidth={0.9}
          />
        ))}
        <Circle cx={34} cy={26} r={5.4} fill="#93BCE6" stroke="#5A89BD" strokeWidth={1} />
        <Circle cx={34} cy={26} r={2.3} fill="#FFFFFF" />
        {/* Snow caps resting on top petals & left leaf */}
        <Path d="M23 17 C25 11 31 9 35 12 C38 9 44 11 45 17 C41 15 37 16 34 15 C30 16 26 15 23 17 Z" fill="#FFFFFF" stroke="#D3E4F7" strokeWidth={0.8} />
        <Path d="M15 39 C18 35 24 36 28 40 C24 41 19 40 15 39 Z" fill="#FFFFFF" />
        {/* Falling snow specks */}
        <Circle cx={15} cy={14} r={1.8} fill="#FFFFFF" stroke="#B6D1EE" strokeWidth={0.6} />
        <Circle cx={54} cy={16} r={1.5} fill="#FFFFFF" stroke="#B6D1EE" strokeWidth={0.6} />
        <Circle cx={52} cy={30} r={1.2} fill="#FFFFFF" />
      </Svg>
    );
  }

  // winter-dark: Glowing frosted snow-blossom with aurora-ice halo
  return (
    <Svg width={64} height={64} viewBox="0 0 68 68" accessible={false}>
      <Defs>
        <RadialGradient id="winterHalo" cx="50%" cy="38%" r="48%">
          <Stop offset="0" stopColor="#9ED2FF" stopOpacity="0.54" />
          <Stop offset="0.55" stopColor="#5694D6" stopOpacity="0.22" />
          <Stop offset="1" stopColor="#5694D6" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="winterPetalGlow" cx="50%" cy="72%" r="74%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.98" />
          <Stop offset="0.58" stopColor="#C8E3FF" stopOpacity="0.94" />
          <Stop offset="1" stopColor="#89BCEB" stopOpacity="0.88" />
        </RadialGradient>
      </Defs>
      <Circle cx={34} cy={26} r={25} fill="url(#winterHalo)" />
      <Path d="M31 62 Q38 49 34 27" stroke="#629B8A" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d="M33 52 Q15 53 14 38 Q29 38 33 52 Z" fill="#4C8272" />
      <Path d="M35 45 Q47 32 57 38 Q52 50 35 45 Z" fill="#639E8C" />
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <Ellipse
          key={angle}
          cx={34}
          cy={15}
          rx={5.2}
          ry={9.8}
          rotation={angle}
          origin="34,26"
          fill="url(#winterPetalGlow)"
        />
      ))}
      <Circle cx={34} cy={26} r={5.4} fill="#E6F4FF" />
      <Circle cx={34} cy={26} r={2.5} fill="#FFFFFF" />
      {/* Luminous snow caps on petals & leaf */}
      <Path d="M23 17 C25 11 31 9 35 12 C38 9 44 11 45 17 C41 15 37 16 34 15 C30 16 26 15 23 17 Z" fill="#FFFFFF" />
      <Path d="M15 39 C18 35 24 36 28 40 C24 41 19 40 15 39 Z" fill="#EBF5FF" />
      {/* Twinkling frost stars */}
      <Circle cx={14} cy={14} r={1.8} fill="#FFFFFF" opacity={0.95} />
      <Circle cx={53} cy={13} r={1.5} fill="#B8DCFF" opacity={0.9} />
      <Circle cx={55} cy={29} r={1.2} fill="#FFFFFF" opacity={0.85} />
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
  const { id, colors, season, isDark } = useAppTheme();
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
              {count === 0
                ? today
                  ? 'Today · clear so far'
                  : `${month} · open page`
                : `${today ? 'Today' : month} · ${count} ${count === 1 ? 'note' : 'notes'} waiting`}
            </Text>
          </View>
          {today ? <ThemeFlower themeId={id} /> : null}
        </View>

        <View style={[styles.actions, { borderTopColor: colors.inputBorderIdle + '44' }]}>
          {past ? (
            hasTasks ? (
              <Pressable onPress={onOpen} style={styles.pastAction} accessibilityRole="button">
                <Text style={[styles.actionItalic, { color: colors.textPrimary }]}>
                  Look back on {month.slice(0, 3)} {date.getDate()}
                </Text>
              </Pressable>
            ) : (
              <View style={styles.pastAction}>
                <Text style={[styles.pastNotice, { color: colors.textSecondary }]}>
                  A quiet page — nothing was pinned on {month.slice(0, 3)} {date.getDate()}
                </Text>
              </View>
            )
          ) : (
            <>
              <Pressable onPress={onOpen} style={styles.actionPrompt} accessibilityRole="button">
                <Text style={[styles.actionItalic, { color: colors.textPrimary }]}>
                  {hasTasks
                    ? today
                      ? "Tend to today's notes"
                      : `Tend to notes on ${month.slice(0, 3)} ${date.getDate()}`
                    : today
                      ? 'Leave a note for today'
                      : `Leave a note for ${month.slice(0, 3)} ${date.getDate()}`}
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
        <SeasonalSpineDecoration season={season} isDark={isDark} />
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
    fontFamily: fontFamily.editorialItalic,
    fontSize: 14.5,
    lineHeight: 20,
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
