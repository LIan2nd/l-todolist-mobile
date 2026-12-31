import { X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontFamily, spacing, touchTargetMin, type ThemeColors } from '../theme/tokens.ts';
import type { SeasonId, TodoItem } from '../types/todo.ts';
import { countCompletedToday, groupCompletedByDate } from '../utils/groupCompletedByDate.ts';
import { CompletedLogRow } from './CompletedLogRow.tsx';
import { SeasonalAtmosphere, SeasonalHeaderBadge } from './seasonal/SeasonalEnvironment.tsx';

interface Props {
  colors: ThemeColors;
  season?: SeasonId | null;
  isDark?: boolean;
  isOpen?: boolean;
  todos: TodoItem[];
  onClose(): void;
  onDelete(id: string): void;
  onClearAll(): void;
  onRestore(id: string): void;
}
export function CompletedDrawer({ colors, season = null, isDark = false, isOpen = false, todos, onClose, onDelete, onClearAll, onRestore }: Props) {
  const insets = useSafeAreaInsets();
  const [now] = useState(() => new Date());
  const sections = useMemo(() => groupCompletedByDate(todos, now), [todos, now]);
  const styles = useMemo(() => createStyles(colors), [colors]);
  const clearAll = () => Alert.alert('Clear all accomplished entries?', `${todos.length} entries will be removed from the archive.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear', style: 'destructive', onPress: onClearAll },
  ]);
  return <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
    <SeasonalAtmosphere season={season} isDark={isDark} colors={colors} subtle active={isOpen} />
    <View style={styles.header}><View><View style={styles.titleRow}><Text style={styles.title}>Accomplished</Text><SeasonalHeaderBadge season={season} colors={colors} compact /></View><Text style={styles.summary}>{countCompletedToday(todos, now)} concluded today · {todos.length} in archive</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close accomplished archive" onPress={onClose} style={styles.close}><X color={colors.textPrimary} size={20} /></Pressable></View>
    <SectionList sections={sections} keyExtractor={(item) => item.id} renderItem={({ item }) => <CompletedLogRow todo={item} colors={colors} onDelete={onDelete} onRestore={onRestore} />} renderSectionHeader={({ section }) => <View style={styles.section}><Text style={styles.sectionLabel}>{section.label}</Text><Text style={[styles.sectionCount, section.label === 'Today' && { color: colors.checkboxDone }]}>{section.data.length}</Text></View>} ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyText}>Nothing concluded as yet.</Text></View>} ListFooterComponent={todos.length > 0 ? <Pressable accessibilityRole="button" onPress={clearAll} style={styles.clear}><Text style={styles.clearText}>Clear archive</Text></Pressable> : null} contentContainerStyle={todos.length === 0 ? styles.emptyContent : styles.listContent} showsVerticalScrollIndicator={false} />
  </View>;
}
function createStyles(colors: ThemeColors) { return StyleSheet.create({
  container: { backgroundColor: colors.bgSurface, flex: 1, paddingHorizontal: spacing.xl, overflow: 'hidden' },
  header: { borderBottomColor: colors.borderHairline, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 78 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  title: { color: colors.textPrimary, fontFamily: fontFamily.editorialMedium, fontSize: 22, lineHeight: 29 },
  summary: { color: colors.textSecondary, fontFamily: fontFamily.sansRegular, fontSize: 12, marginTop: 2 },
  close: { alignItems: 'center', justifyContent: 'center', width: touchTargetMin, height: touchTargetMin },
  section: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 25, marginBottom: 5 },
  sectionLabel: { color: colors.textSecondary, fontFamily: fontFamily.sansMedium, fontSize: 12 },
  sectionCount: { color: colors.textSecondary, fontFamily: fontFamily.sansMedium, fontSize: 12 },
  listContent: { paddingBottom: spacing.xxl }, emptyContent: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: colors.textSecondary, fontFamily: fontFamily.editorialItalic, fontSize: 19 },
  clear: { alignSelf: 'center', padding: 16, marginTop: 20 },
  clearText: { color: colors.textSecondary, fontFamily: fontFamily.sansMedium, fontSize: 13 },
}); }
