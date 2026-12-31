import { memo, useEffect, useMemo, useState } from 'react';
import { Animated as NativeAnimated, Easing as NativeEasing, StyleSheet, Text, View, useAnimatedValue, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { fontFamily, radii, seasonLabels, type ThemeColors } from '../../theme/tokens.ts';
import type { SeasonId } from '../../types/todo.ts';
import type { PinTopperVariant } from '../../utils/calendarGrid.ts';

interface ParticleSpec {
  id: number;
  xRatio: number;
  phase: number;
  speed: number;
  size: number;
  sway: number;
  spin: number;
  opacity: number;
  variant: 0 | 1 | 2;
}

const PARTICLES: readonly ParticleSpec[] = [
  { id: 0, xRatio: 0.1, phase: 0.04, speed: 1.0, size: 7, sway: 16, spin: 120, opacity: 0.62, variant: 0 },
  { id: 1, xRatio: 0.23, phase: 0.43, speed: 1.2, size: 5, sway: 12, spin: -95, opacity: 0.46, variant: 1 },
  { id: 2, xRatio: 0.37, phase: 0.74, speed: 0.92, size: 8, sway: 20, spin: 150, opacity: 0.56, variant: 2 },
  { id: 3, xRatio: 0.51, phase: 0.21, speed: 1.12, size: 6, sway: 15, spin: -130, opacity: 0.52, variant: 0 },
  { id: 4, xRatio: 0.64, phase: 0.58, speed: 1.0, size: 7.5, sway: 18, spin: 110, opacity: 0.58, variant: 1 },
  { id: 5, xRatio: 0.76, phase: 0.87, speed: 1.25, size: 5.5, sway: 13, spin: -115, opacity: 0.45, variant: 2 },
  { id: 6, xRatio: 0.88, phase: 0.3, speed: 0.96, size: 8, sway: 19, spin: 140, opacity: 0.54, variant: 0 },
  { id: 7, xRatio: 0.44, phase: 0.91, speed: 1.08, size: 6, sway: 14, spin: -105, opacity: 0.48, variant: 1 },
];

const BURST_ANGLES = [0, 60, 120, 180, 240, 300] as const;

const TEAR_DROPS = [
  { xPct: 10, dx: -16, dy: 58, rot: -65, size: 7, delay: 0 },
  { xPct: 22, dx: -10, dy: 70, rot: 48, size: 8.5, delay: 0.04 },
  { xPct: 35, dx: -12, dy: 64, rot: -80, size: 6.5, delay: 0.02 },
  { xPct: 48, dx: 4, dy: 76, rot: 60, size: 8, delay: 0.05 },
  { xPct: 60, dx: 10, dy: 68, rot: -55, size: 9, delay: 0.03 },
  { xPct: 72, dx: 14, dy: 74, rot: 72, size: 7, delay: 0.05 },
  { xPct: 83, dx: 14, dy: 60, rot: -64, size: 8, delay: 0.02 },
  { xPct: 92, dx: 16, dy: 52, rot: 54, size: 6.5, delay: 0.01 },
] as const;

export const SeasonGlyph = memo(function SeasonGlyph({
  season,
  size = 16,
  color,
}: {
  season: SeasonId;
  size?: number;
  color: string;
}) {
  if (season === 'winter') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        <Path
          d="M12 2.5V21.5 M3.8 7.25L20.2 16.75 M20.2 7.25L3.8 16.75 M9.5 5L12 7.2L14.5 5 M9.5 19L12 16.8L14.5 19 M5.2 10.2L7.7 9.5L7.1 7 M18.8 13.8L16.3 14.5L16.9 17 M18.8 10.2L16.3 9.5L16.9 7 M5.2 13.8L7.7 14.5L7.1 17"
          stroke={color}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    );
  }
  if (season === 'spring') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        {[0, 72, 144, 216, 288].map((angle) => (
          <Path
            key={angle}
            d="M12 11.8 C9.8 9.2 8.9 5.5 11.1 4.2 C11.7 3.9 11.9 4.8 12 5.3 C12.1 4.8 12.3 3.9 12.9 4.2 C15.1 5.5 14.2 9.2 12 11.8 Z"
            transform={`rotate(${angle}, 12, 12)`}
            fill={color}
            opacity={0.86}
          />
        ))}
        <Circle cx={12} cy={12} r={2.1} fill="#FFF5E1" />
      </Svg>
    );
  }
  if (season === 'summer') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        <Circle cx={12} cy={12} r={4.5} fill={color} />
        <Path
          d="M12 2.5V5.2 M12 18.8V21.5 M2.5 12H5.2 M18.8 12H21.5 M5.3 5.3L7.2 7.2 M16.8 16.8L18.7 18.7 M18.7 5.3L16.8 7.2 M7.2 16.8L5.3 18.7"
          stroke={color}
          strokeWidth={1.85}
          strokeLinecap="round"
        />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d="M12 2.8 L13.8 7.6 L18.4 5.9 L16.2 10.6 L20.8 12.1 L15.6 14.8 L16.8 18.2 L12.7 16.6 L12.7 21.2 L11.3 21.2 L11.3 16.6 L7.2 18.2 L8.4 14.8 L3.2 12.1 L7.8 10.6 L5.6 5.9 L10.2 7.6 Z"
        fill={color}
      />
    </Svg>
  );
});

/** Pure-View seasonal particle (zero native SVG bitmap overhead). */
const ParticleView = memo(function ParticleView({
  season,
  isDark,
  size,
  variant,
}: {
  season: SeasonId;
  isDark: boolean;
  size: number;
  variant: 0 | 1 | 2;
}) {
  if (season === 'winter') {
    const tone = isDark ? (variant === 0 ? '#EDF6FF' : '#B7D7F7') : variant === 0 ? '#FFFFFF' : '#AFCBE8';
    if (variant === 2) {
      // Soft diamond frost crystal
      return (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: 1.5,
            backgroundColor: tone,
            transform: [{ rotate: '45deg' }],
          }}
        />
      );
    }
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tone,
        }}
      />
    );
  }

  if (season === 'spring') {
    const tone = isDark
      ? variant === 0 ? '#F9C4D6' : variant === 1 ? '#F29AB8' : '#FFE4EE'
      : variant === 0 ? '#F29EB9' : variant === 1 ? '#E67B9E' : '#F8C4D5';
    return (
      <View
        style={{
          width: size * 1.15,
          height: size * 0.82,
          backgroundColor: tone,
          borderTopLeftRadius: size,
          borderBottomRightRadius: size,
          borderTopRightRadius: size * 0.28,
          borderBottomLeftRadius: size * 0.28,
        }}
      />
    );
  }

  if (season === 'autumn') {
    const tone = isDark
      ? variant === 0 ? '#F09D62' : variant === 1 ? '#E6B85C' : '#DF6E52'
      : variant === 0 ? '#C9662E' : variant === 1 ? '#D69432' : '#B54B34';
    return (
      <View
        style={{
          width: size * 1.25,
          height: size * 0.78,
          backgroundColor: tone,
          borderTopLeftRadius: size,
          borderBottomRightRadius: size,
          borderTopRightRadius: 2,
          borderBottomLeftRadius: 2,
        }}
      />
    );
  }

  // Summer: sunlit motes in Light, double-layered firefly glow in Dark
  const core = isDark ? (variant === 1 ? '#8EE8FF' : '#FFE885') : variant === 1 ? '#6EC3E6' : '#E7A83B';
  if (isDark) {
    const halo = size * 2.1;
    return (
      <View
        style={{
          width: halo,
          height: halo,
          borderRadius: halo / 2,
          backgroundColor: core + '3A',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: size * 0.62,
            height: size * 0.62,
            borderRadius: size * 0.31,
            backgroundColor: core,
          }}
        />
      </View>
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: core,
      }}
    />
  );
});

// Sample only the nonlinear curves. The native driver interpolates between
// samples, while travel, rotation and wrapping stay continuous at display rate.
const PHASES = Array.from({ length: 101 }, (_, index) => index / 100);

const DriftingParticle = memo(function DriftingParticle({
  spec,
  clock,
  width,
  height,
  season,
  isDark,
}: {
  spec: ParticleSpec;
  clock: NativeAnimated.Value;
  width: number;
  height: number;
  season: SeasonId;
  isDark: boolean;
}) {
  const style = useMemo(() => {
    const phase = NativeAnimated.modulo(
      NativeAnimated.add(NativeAnimated.multiply(clock, spec.speed), spec.phase),
      1,
    );
    const wind = season === 'autumn' ? 46 : season === 'spring' ? 34 : 0;
    const frequency = season === 'winter' ? 1.5 : 2;
    const drift = phase.interpolate({
      inputRange: PHASES,
      outputRange: PHASES.map((p) =>
        spec.xRatio * width + p * wind + Math.sin(p * Math.PI * 2 * frequency + spec.id) * spec.sway,
      ),
    });
    const opacity = phase.interpolate({
      inputRange: PHASES,
      outputRange: PHASES.map((p) => {
        const edgeFade = Math.min(1, p / 0.08, (1 - p) / 0.12);
        const pulse = season === 'summer' && isDark
          ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p * Math.PI * 6 + spec.id * 1.7))
          : 1;
        return spec.opacity * edgeFade * pulse;
      }),
    });
    const translateY = phase.interpolate({
      inputRange: [0, 1],
      outputRange: season === 'summer' ? [height * 1.02, -height * 0.06] : [-24, height + 24],
    });
    const translateX = NativeAnimated.subtract(NativeAnimated.modulo(drift, width + 24), 12);
    const rotateZ = phase.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${spec.spin}deg`] });
    return { opacity, transform: [{ translateX }, { translateY }, { rotateZ }] };
  }, [clock, height, isDark, season, spec, width]);

  return (
    <NativeAnimated.View style={[styles.particle, style]}>
      <ParticleView season={season} isDark={isDark} size={spec.size} variant={spec.variant} />
    </NativeAnimated.View>
  );
});

export const SeasonalAtmosphere = memo(function SeasonalAtmosphere({
  season,
  isDark,
  colors,
  subtle = false,
  active = true,
}: {
  season: SeasonId | null;
  isDark: boolean;
  colors: ThemeColors;
  subtle?: boolean;
  active?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  // Keep the infinite loop outside Reanimated's draw-pass updates. When a
  // screen unmounts, SVG layout events can otherwise replay stale view tags.
  const clock = useAnimatedValue(0);

  useEffect(() => {
    if (!season || reduced || !active) return;
    clock.setValue(0);
    const loop = NativeAnimated.loop(
      NativeAnimated.timing(clock, {
        toValue: 1,
        duration: season === 'winter' ? 17500 : 15500,
        easing: NativeEasing.linear,
        isInteraction: false,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [active, clock, reduced, season]);

  if (!season) return null;

  const auraColor =
    season === 'winter'
      ? isDark ? '#7AB6F0' : '#B9D6F2'
      : season === 'spring'
        ? isDark ? '#F097B5' : '#F6C6D8'
        : season === 'summer'
          ? isDark ? '#6EC3E6' : '#F4D89C'
          : isDark ? '#E88D55' : '#E8B788';

  const items = subtle ? PARTICLES.slice(0, 4) : PARTICLES;

  return (
    <View
      style={[StyleSheet.absoluteFill, !active && styles.hidden]}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
    >
      {/* Retain the static gradient so returning from the calendar does not
          dispatch fresh SVG layout events while its sheets are detaching. */}
      <Svg width="100%" height={124} style={styles.topAura}>
        <Defs>
          <LinearGradient id={`aura-${season}-${isDark ? 'd' : 'l'}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={auraColor} stopOpacity={isDark ? (subtle ? '0.14' : '0.20') : subtle ? '0.16' : '0.24'} />
            <Stop offset="1" stopColor={auraColor} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height={124} fill={`url(#aura-${season}-${isDark ? 'd' : 'l'})`} />
      </Svg>

      {!active ? null : reduced ? (
        <View style={styles.staticWatermark}>
          <SeasonGlyph season={season} size={40} color={colors.accent + '2E'} />
        </View>
      ) : (
        items.map((spec) => (
          <DriftingParticle
            key={spec.id}
            spec={spec}
            clock={clock}
            width={width}
            height={height}
            season={season}
            isDark={isDark}
          />
        ))
      )}
    </View>
  );
});

export const SeasonalHeaderBadge = memo(function SeasonalHeaderBadge({
  season,
  isAutoSeason = false,
  colors,
  compact = false,
}: {
  season: SeasonId | null;
  isAutoSeason?: boolean;
  colors: ThemeColors;
  compact?: boolean;
}) {
  if (!season) return null;
  if (compact) {
    return (
      <View style={styles.compactBadge} pointerEvents="none">
        <SeasonGlyph season={season} size={16} color={colors.accent} />
      </View>
    );
  }
  return (
    <View
      pointerEvents="none"
      style={[
        styles.headerPill,
        { backgroundColor: colors.accentSoft + 'CC', borderColor: colors.borderHairline },
      ]}
    >
      <SeasonGlyph season={season} size={13} color={colors.accent} />
      <Text numberOfLines={1} style={[styles.headerPillText, { color: colors.textSecondary }]}>
        {isAutoSeason ? `${seasonLabels[season].label} · live` : seasonLabels[season].label}
      </Text>
    </View>
  );
});

export const SeasonalSpineDecoration = memo(function SeasonalSpineDecoration({
  season,
  isDark,
}: {
  season: SeasonId | null;
  isDark: boolean;
}) {
  if (!season) return null;
  if (season === 'winter') {
    const snowFill = isDark ? '#DCEBFF' : '#FFFFFF';
    const snowShade = isDark ? '#98BEE8' : '#D5E5F6';
    return (
      <View style={styles.spineTrim} pointerEvents="none">
        <Svg width="100%" height={12} viewBox="0 0 320 12" preserveAspectRatio="none">
          <Path
            d="M20 12 C28 3 44 2 58 6 C68 9 78 4 92 7 C100 9 106 11 112 12 Z"
            fill={snowFill}
            opacity={isDark ? 0.82 : 0.94}
          />
          <Path
            d="M210 12 C218 5 232 3 246 7 C258 10 272 2 288 6 C296 8 302 10 306 12 Z"
            fill={snowFill}
            opacity={isDark ? 0.82 : 0.94}
          />
          <Ellipse cx={54} cy={9.5} rx={16} ry={1.8} fill={snowShade} opacity={0.45} />
          <Ellipse cx={268} cy={9.5} rx={18} ry={1.8} fill={snowShade} opacity={0.45} />
        </Svg>
      </View>
    );
  }
  if (season === 'spring') {
    return (
      <View style={styles.spineTrim} pointerEvents="none">
        <Svg width="100%" height={12} viewBox="0 0 320 12" preserveAspectRatio="none">
          <Ellipse cx={64} cy={7} rx={6} ry={3.2} rotation={-18} origin="64,7" fill={isDark ? '#F7B5CD' : '#F4A6C0'} opacity={0.85} />
          <Ellipse cx={256} cy={6.5} rx={5.5} ry={3} rotation={22} origin="256,6.5" fill={isDark ? '#FDE0EB' : '#F8C4D5'} opacity={0.85} />
        </Svg>
      </View>
    );
  }
  if (season === 'autumn') {
    return (
      <View style={styles.spineTrim} pointerEvents="none">
        <Svg width="100%" height={12} viewBox="0 0 320 12" preserveAspectRatio="none">
          <Ellipse cx={62} cy={7} rx={6.5} ry={3.2} rotation={-14} origin="62,7" fill={isDark ? '#E88D55' : '#C8642D'} opacity={0.82} />
          <Ellipse cx={258} cy={7} rx={6} ry={3} rotation={18} origin="258,7" fill={isDark ? '#F0B65B' : '#D99432'} opacity={0.82} />
        </Svg>
      </View>
    );
  }
  return (
    <View style={styles.spineTrim} pointerEvents="none">
      <Svg width="100%" height={12} viewBox="0 0 320 12" preserveAspectRatio="none">
        <Circle cx={68} cy={6} r={2.3} fill={isDark ? '#FFE885' : '#F2C14E'} opacity={0.8} />
        <Circle cx={252} cy={6} r={2} fill={isDark ? '#8EE8FF' : '#6EC3E6'} opacity={0.8} />
      </Svg>
    </View>
  );
});

/**
 * Pure-View deterministic organic seasonal topper perched on top of a pinned sticky note & pushpin.
 * Zero SVGs, zero animations — costs virtually 0ms even across dozens of calendar cells.
 */
export const SeasonalPinTopper = memo(function SeasonalPinTopper({
  season,
  isDark,
  variant,
  scale = 1,
}: {
  season: SeasonId | null;
  isDark: boolean;
  variant: PinTopperVariant;
  scale?: number;
}) {
  if (!season || variant === 0) return null;

  if (season === 'winter') {
    const snow = '#FFFFFF';
    const rim = isDark ? '#B7D5F5' : '#D4E4F7';
    return (
      <View
        pointerEvents="none"
        style={[
          styles.pinTopperWrap,
          scale !== 1 && { transform: [{ scale }] },
        ]}
      >
        {variant === 1 ? (
          <>
            <View style={[styles.snowMoundWide, { backgroundColor: snow, borderColor: rim }]} />
            <View style={[styles.snowMoundPeak, { backgroundColor: snow }]} />
          </>
        ) : variant === 2 ? (
          <>
            <View style={[styles.snowDriftLeft, { backgroundColor: snow, borderColor: rim }]} />
            <View style={[styles.snowPuffSmall, { left: 10, backgroundColor: snow }]} />
          </>
        ) : (
          <>
            <View style={[styles.snowDriftRight, { backgroundColor: snow, borderColor: rim }]} />
            <View style={[styles.frostDrop, { backgroundColor: isDark ? '#DCEBFF' : '#EAF4FF' }]} />
          </>
        )}
      </View>
    );
  }

  if (season === 'spring') {
    const petalA = isDark ? '#FAD0DF' : '#F4A6C0';
    const petalB = isDark ? '#FFE6F0' : '#FAD0DF';
    return (
      <View
        pointerEvents="none"
        style={[styles.pinTopperWrap, scale !== 1 && { transform: [{ scale }] }]}
      >
        {variant === 1 ? (
          <View style={[styles.petalCenter, { backgroundColor: petalA }]} />
        ) : variant === 2 ? (
          <>
            <View style={[styles.petalLeftA, { backgroundColor: petalA }]} />
            <View style={[styles.petalLeftB, { backgroundColor: petalB }]} />
          </>
        ) : (
          <View style={[styles.petalRight, { backgroundColor: petalA }]} />
        )}
      </View>
    );
  }

  if (season === 'autumn') {
    const leafA = isDark ? '#ED9355' : '#CA622B';
    const leafB = isDark ? '#F2BE5A' : '#DF9E34';
    return (
      <View
        pointerEvents="none"
        style={[styles.pinTopperWrap, scale !== 1 && { transform: [{ scale }] }]}
      >
        {variant === 1 ? (
          <View style={[styles.leafCenter, { backgroundColor: leafA }]} />
        ) : variant === 2 ? (
          <>
            <View style={[styles.leafRightA, { backgroundColor: leafB }]} />
            <View style={[styles.leafRightB, { backgroundColor: leafA }]} />
          </>
        ) : (
          <View style={[styles.leafLeft, { backgroundColor: leafA }]} />
        )}
      </View>
    );
  }

  // Summer: morning dewdrop in Light, glowing firefly bead in Dark
  const orb = isDark ? '#FFE885' : '#D6F3FF';
  const glint = isDark ? '#FFF8CC' : '#FFFFFF';
  return (
    <View
      pointerEvents="none"
      style={[styles.pinTopperWrap, scale !== 1 && { transform: [{ scale }] }]}
    >
      {variant === 1 ? (
        <View style={[styles.dewCenter, { backgroundColor: orb }]}>
          <View style={[styles.dewGlint, { backgroundColor: glint }]} />
        </View>
      ) : variant === 2 ? (
        <>
          <View style={[styles.dewRightA, { backgroundColor: orb }]} />
          <View style={[styles.dewRightB, { backgroundColor: glint }]} />
        </>
      ) : (
        <View style={[styles.dewLeft, { backgroundColor: orb }]} />
      )}
    </View>
  );
});

const BurstShard = memo(function BurstShard({
  angle,
  progress,
  radius,
  season,
  isDark,
  index,
}: {
  angle: number;
  progress: SharedValue<number>;
  radius: number;
  season: SeasonId;
  isDark: boolean;
  index: number;
}) {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad) * radius;
  const dy = Math.sin(rad) * radius;
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    if (p <= 0 || p >= 1) return { opacity: 0, transform: [{ scale: 0.2 }] };
    const ease = 1 - (1 - p) * (1 - p);
    const fade = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
    const scale = 0.65 + ease * 0.45;
    return {
      opacity: fade * 0.92,
      transform: [
        { translateX: dx * ease },
        { translateY: dy * ease + (season === 'winter' || season === 'autumn' ? ease * 4 : -ease * 3) },
        { scale },
        { rotateZ: `${ease * (index % 2 === 0 ? 75 : -75)}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.burstShard, style]}>
      <ParticleView season={season} isDark={isDark} size={5.5} variant={(index % 3) as 0 | 1 | 2} />
    </Animated.View>
  );
});

/** Self-unmounting burst: mounts 0 views and 0 worklets while idle. */
export const SeasonalBurst = memo(function SeasonalBurst({
  season,
  isDark,
  trigger,
  radius = 22,
}: {
  season: SeasonId | null;
  isDark: boolean;
  trigger: number;
  radius?: number;
}) {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!season || reduced || trigger <= 0) return undefined;
    setVisible(true);
    progress.set(0);
    progress.set(withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }));
    const timer = setTimeout(() => setVisible(false), 410);
    return () => clearTimeout(timer);
  }, [progress, reduced, season, trigger]);

  if (!season || reduced || !visible) return null;

  return (
    <View style={styles.burstAnchor} pointerEvents="none">
      {BURST_ANGLES.map((angle, index) => (
        <BurstShard
          key={angle}
          angle={angle + (index % 2 === 0 ? 12 : -8)}
          progress={progress}
          radius={radius}
          season={season}
          isDark={isDark}
          index={index}
        />
      ))}
    </View>
  );
});

const TearDrop = memo(function TearDrop({
  drop,
  progress,
  season,
  isDark,
  index,
}: {
  drop: (typeof TEAR_DROPS)[number];
  progress: SharedValue<number>;
  season: SeasonId;
  isDark: boolean;
  index: number;
}) {
  const style = useAnimatedStyle(() => {
    const raw = (progress.get() - drop.delay) / (1 - drop.delay);
    if (raw <= 0 || raw >= 1) return { opacity: 0 };
    const ease = 1 - (1 - raw) * (1 - raw);
    const fade = raw < 0.15 ? raw / 0.15 : 1 - (raw - 0.15) / 0.85;
    return {
      opacity: fade * 0.9,
      transform: [
        { translateX: drop.dx * ease },
        { translateY: drop.dy * ease },
        { rotateZ: `${drop.rot * ease}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.tearDrop, { left: `${drop.xPct}%` }, style]}>
      <ParticleView season={season} isDark={isDark} size={drop.size} variant={(index % 3) as 0 | 1 | 2} />
    </Animated.View>
  );
});

/** Self-unmounting tear-line cascade: mounts 0 views while idle. */
export const SeasonalTearCascade = memo(function SeasonalTearCascade({
  season,
  isDark,
  trigger,
}: {
  season: SeasonId | null;
  isDark: boolean;
  trigger: number;
}) {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!season || reduced || trigger <= 0) return undefined;
    setVisible(true);
    progress.set(0);
    progress.set(withTiming(1, { duration: 460, easing: Easing.out(Easing.quad) }));
    const timer = setTimeout(() => setVisible(false), 490);
    return () => clearTimeout(timer);
  }, [progress, reduced, season, trigger]);

  if (!season || reduced || !visible) return null;

  return (
    <View style={styles.tearCascade} pointerEvents="none">
      {TEAR_DROPS.map((drop, index) => (
        <TearDrop
          key={drop.xPct}
          drop={drop}
          progress={progress}
          season={season}
          isDark={isDark}
          index={index}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  topAura: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  staticWatermark: {
    position: 'absolute',
    top: 12,
    right: 16,
  },
  particle: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  compactBadge: {
    marginLeft: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  headerPillText: {
    fontFamily: fontFamily.sansMedium,
    fontSize: 11,
    lineHeight: 14,
  },
  spineTrim: {
    position: 'absolute',
    top: -6,
    left: 0,
    right: 0,
    height: 12,
  },
  pinTopperWrap: {
    position: 'absolute',
    top: -4,
    left: 0,
    right: 0,
    height: 10,
    zIndex: 4,
  },
  // Winter snowdrifts piled over pin & top edge
  snowMoundWide: {
    position: 'absolute',
    top: 1,
    left: 3,
    right: 3,
    height: 5.5,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomLeftRadius: 2.5,
    borderBottomRightRadius: 2.5,
    borderBottomWidth: 0.8,
  },
  snowMoundPeak: {
    position: 'absolute',
    top: -1.5,
    alignSelf: 'center',
    width: 13,
    height: 5.5,
    borderRadius: 4,
  },
  snowDriftLeft: {
    position: 'absolute',
    top: 0.5,
    left: 1,
    width: 19,
    height: 5.5,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 3,
    borderBottomWidth: 0.8,
  },
  snowPuffSmall: {
    position: 'absolute',
    top: -1,
    width: 9,
    height: 4.5,
    borderRadius: 3,
  },
  snowDriftRight: {
    position: 'absolute',
    top: 0.5,
    right: 1,
    width: 18,
    height: 5.5,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 2,
    borderBottomWidth: 0.8,
  },
  frostDrop: {
    position: 'absolute',
    top: 5.5,
    right: 3,
    width: 3,
    height: 4.5,
    borderRadius: 1.5,
  },
  // Spring petals resting on top edge/pin
  petalCenter: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 9,
    height: 5.5,
    borderTopLeftRadius: 7,
    borderBottomRightRadius: 7,
    borderTopRightRadius: 2,
    borderBottomLeftRadius: 2,
    transform: [{ translateX: 4 }, { rotate: '-22deg' }],
  },
  petalLeftA: {
    position: 'absolute',
    top: 1,
    left: 3,
    width: 8,
    height: 5,
    borderTopLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderTopRightRadius: 2,
    borderBottomLeftRadius: 2,
    transform: [{ rotate: '-18deg' }],
  },
  petalLeftB: {
    position: 'absolute',
    top: 2.5,
    left: 8,
    width: 6.5,
    height: 4,
    borderTopLeftRadius: 5,
    borderBottomRightRadius: 5,
    borderTopRightRadius: 1.5,
    borderBottomLeftRadius: 1.5,
    transform: [{ rotate: '24deg' }],
  },
  petalRight: {
    position: 'absolute',
    top: 1,
    right: 3,
    width: 8.5,
    height: 5,
    borderTopLeftRadius: 7,
    borderBottomRightRadius: 7,
    borderTopRightRadius: 2,
    borderBottomLeftRadius: 2,
    transform: [{ rotate: '20deg' }],
  },
  // Autumn leaves resting on top edge/pin
  leafCenter: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 9.5,
    height: 5.5,
    borderTopLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderTopRightRadius: 1.5,
    borderBottomLeftRadius: 1.5,
    transform: [{ translateX: -3 }, { rotate: '18deg' }],
  },
  leafRightA: {
    position: 'absolute',
    top: 1,
    right: 3,
    width: 8.5,
    height: 5,
    borderTopLeftRadius: 7,
    borderBottomRightRadius: 7,
    borderTopRightRadius: 1.5,
    borderBottomLeftRadius: 1.5,
    transform: [{ rotate: '-16deg' }],
  },
  leafRightB: {
    position: 'absolute',
    top: 2.5,
    right: 9,
    width: 5.5,
    height: 3.5,
    borderTopLeftRadius: 5,
    borderBottomRightRadius: 5,
    transform: [{ rotate: '28deg' }],
  },
  leafLeft: {
    position: 'absolute',
    top: 1,
    left: 3,
    width: 9,
    height: 5,
    borderTopLeftRadius: 7,
    borderBottomRightRadius: 7,
    borderTopRightRadius: 1.5,
    borderBottomLeftRadius: 1.5,
    transform: [{ rotate: '22deg' }],
  },
  // Summer dewdrops / firefly beads
  dewCenter: {
    position: 'absolute',
    top: 1,
    alignSelf: 'center',
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
    transform: [{ translateX: 5 }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  dewGlint: {
    width: 2,
    height: 2,
    borderRadius: 1,
    marginTop: -1,
    marginLeft: -1,
  },
  dewRightA: {
    position: 'absolute',
    top: 1.5,
    right: 4,
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  dewRightB: {
    position: 'absolute',
    top: 3,
    right: 10,
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  dewLeft: {
    position: 'absolute',
    top: 1.5,
    left: 5,
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  burstAnchor: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  burstShard: {
    position: 'absolute',
  },
  tearCascade: {
    position: 'absolute',
    top: 4,
    left: 0,
    right: 0,
    height: 92,
    zIndex: 10,
  },
  tearDrop: {
    position: 'absolute',
    top: 0,
  },
});
