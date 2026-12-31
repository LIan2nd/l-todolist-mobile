export type NoteColor = 'yellow' | 'mint' | 'blue' | 'pink';
export type UrgencyLevel = 'normal' | 'high' | 'urgent';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export type ConcreteThemeFamily = 'peach' | 'mint' | SeasonId;
export type ThemeFamily = ConcreteThemeFamily | 'seasonal';
export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemePreference = `${ThemeFamily}-${ThemeMode}`;

export interface TodoItem {
  id: string;
  title: string;
  urgency: UrgencyLevel;
  noteColor?: NoteColor | null;
  dueAt: number | null;
  isCompleted: boolean;
  completedAt: number | null;
  orderKey: number;
  createdAt: number;
  updatedAt: number;
}

export interface CreateTodoInput {
  title: string;
  urgency?: UrgencyLevel;
  noteColor?: NoteColor | null;
  dueAt?: number | null;
}

export interface UpdateTodoInput {
  title?: string;
  urgency?: UrgencyLevel;
  noteColor?: NoteColor | null;
  dueAt?: number | null;
}
