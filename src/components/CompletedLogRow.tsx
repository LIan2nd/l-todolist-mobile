import { Check, Trash2 } from 'lucide-react-native';
import { memo, useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import * as Haptics from 'expo-haptics';
import { fontFamily, touchTargetMin, type ThemeColors } from '../theme/tokens.ts';
import type { TodoItem } from '../types/todo.ts';

interface Props { todo: TodoItem; colors: ThemeColors; onDelete(id: string): void; onRestore(id: string): void }
export const CompletedLogRow = memo(function CompletedLogRow({ todo, colors, onDelete, onRestore }: Props) {
  const styles = useMemo(() => createStyles(colors), [colors]);
  const swipeRef = useRef<React.ElementRef<typeof ReanimatedSwipeable>>(null);
  const remove = useCallback(() => { swipeRef.current?.close(); onDelete(todo.id); void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }, [onDelete, todo.id]);
  const restore = useCallback(() => { onRestore(todo.id); void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }, [onRestore, todo.id]);
  return <ReanimatedSwipeable ref={swipeRef} friction={2} rightThreshold={70} overshootRight={false} renderRightActions={() => <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${todo.title}`} onPress={remove} style={styles.deleteAction}><Trash2 color={colors.bgSurface} size={18} /></Pressable>} onSwipeableOpen={remove}>
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Restore ${todo.title} to list`} onPress={restore} style={styles.checkbox}><View style={styles.mark}><Check color={colors.bgSurface} size={13} strokeWidth={2.2} /></View></Pressable>
      <Text numberOfLines={3} style={styles.title}>{todo.title}</Text>
    </View>
  </ReanimatedSwipeable>;
});
function createStyles(colors: ThemeColors) { return StyleSheet.create({
  row: { alignItems: 'center', borderBottomColor: colors.borderHairline, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', minHeight: 64, paddingVertical: 10 },
  checkbox: { alignItems: 'center', justifyContent: 'center', height: touchTargetMin, width: touchTargetMin, marginRight: 8 },
  mark: { alignItems: 'center', justifyContent: 'center', height: 20, width: 20, borderRadius: 10, backgroundColor: colors.checkboxDone },
  title: { color: colors.textSecondary, flex: 1, fontFamily: fontFamily.sansRegular, fontSize: 16, lineHeight: 23, textDecorationLine: 'line-through' },
  deleteAction: { alignItems: 'center', justifyContent: 'center', width: 74, backgroundColor: colors.urgencyUrgent },
}); }
