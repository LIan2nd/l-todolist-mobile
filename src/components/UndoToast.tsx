import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFamily, radii, type ThemeColors } from '../theme/tokens.ts';

interface UndoToastProps {
  visible: boolean;
  colors: ThemeColors;
  onUndo(): void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const TOAST_ENTER = FadeInDown.duration(280).easing(EASE_OUT).reduceMotion(ReduceMotion.System);
const TOAST_EXIT = FadeOutDown.duration(220).easing(EASE_OUT).reduceMotion(ReduceMotion.System);

export function UndoToast({ visible, colors, onUndo }: UndoToastProps) {
  const insets = useSafeAreaInsets();
  if (!visible) return null;

  return (
    <Animated.View
      entering={TOAST_ENTER}
      exiting={TOAST_EXIT}
      style={[styles.toast, { backgroundColor: colors.toastBg, bottom: insets.bottom + 20 }]}
    >
      <Text style={[styles.message, { color: colors.toastText }]}>Entry removed.</Text>
      <View style={styles.spacer} />
      <Pressable accessibilityRole="button" onPress={onUndo} hitSlop={10}>
        <Text style={[styles.undo, { color: colors.toastText }]}>Restore</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: radii.pill,
    flexDirection: 'row',
    left: 24,
    maxWidth: 360,
    minHeight: 48,
    paddingHorizontal: 18,
    position: 'absolute',
    right: 24,
  },
  message: { fontFamily: fontFamily.sansRegular, fontSize: 14 },
  spacer: { flex: 1 },
  undo: { fontFamily: fontFamily.sansSemiBold, fontSize: 14 },
});
