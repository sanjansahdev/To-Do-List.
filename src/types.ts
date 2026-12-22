export type Priority = 'none' | 'low' | 'medium' | 'high';

export type StatusFilter = 'all' | 'active' | 'completed';

export type SortOption = 'manual' | 'dueDate' | 'priority' | 'newest';

export type SmartView = 'all' | 'today' | 'upcoming' | 'completed' | 'insights';

export type ActiveNav =
  | { kind: 'view'; id: SmartView }
  | { kind: 'list'; id: string };

export interface TaskList {
  id: string;
  name: string;
  createdAt: number;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
  priority: Priority;
  listId: string;
  dueDate: string | null; // Local calendar date YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
  order: number;
}

export type ThemeMode = 'paper' | 'swiss' | 'night';

export interface UndoToastState {
  id: string;
  message: string;
  restoreTasks: Task[];
  restoreLists?: TaskList[];
  restoreNav?: ActiveNav;
}
