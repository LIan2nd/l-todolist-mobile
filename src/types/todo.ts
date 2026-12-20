export type UrgencyLevel = 'normal' | 'high' | 'urgent';

export type ThemeFamily = 'peach' | 'mint';
export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemePreference = `${ThemeFamily}-${ThemeMode}`;

export interface TodoItem {
  id: string;
  title: string;
  urgency: UrgencyLevel;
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
  dueAt?: number | null;
}

export interface UpdateTodoInput {
  title?: string;
  urgency?: UrgencyLevel;
  dueAt?: number | null;
}
