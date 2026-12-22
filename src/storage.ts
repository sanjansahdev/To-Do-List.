import type { Priority, Task, TaskList, ThemeMode } from './types';

export const TASKS_STORAGE_KEY = 'daylist.tasks.v1';
export const LISTS_STORAGE_KEY = 'daylist.lists.v1';
export const THEME_STORAGE_KEY = 'daylist.theme.v1';

export const PRIORITY_LABELS: Record<Priority, string> = {
  none: 'None',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getLocalDateString(offsetDays = 0): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatLocalDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getShortDayLabel(offsetDays: number): { dateKey: string; label: string; fullLabel: string } {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const label =
    offsetDays === 0
      ? 'Today'
      : date.toLocaleDateString(undefined, { weekday: 'short' });
  const fullLabel = date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return { dateKey, label, fullLabel };
}

export function normalizeTaskOrders(tasks: Task[]): Task[] {
  const sorted = [...tasks].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  return sorted.map((t, idx) => (t.order === idx ? t : { ...t, order: idx }));
}

export function isValidDateString(value: string | null | undefined): value is string {
  if (!value || typeof value !== 'string') return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export interface DueMeta {
  label: string;
  isOverdue: boolean;
  isToday: boolean;
  isTomorrow: boolean;
}

export function getDueMeta(dueDate: string | null, completed: boolean): DueMeta | null {
  if (!isValidDateString(dueDate)) return null;

  const today = getLocalDateString(0);
  const tomorrow = getLocalDateString(1);
  const yesterday = getLocalDateString(-1);

  if (dueDate === today) {
    return { label: 'Today', isOverdue: false, isToday: true, isTomorrow: false };
  }
  if (dueDate === tomorrow) {
    return { label: 'Tomorrow', isOverdue: false, isToday: false, isTomorrow: true };
  }
  if (dueDate === yesterday) {
    return {
      label: completed ? 'Yesterday' : 'Yesterday (overdue)',
      isOverdue: !completed,
      isToday: false,
      isTomorrow: false,
    };
  }

  const [y, m, d] = dueDate.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  const nowYear = new Date().getFullYear();
  const formatted = parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(y !== nowYear ? { year: 'numeric' } : {}),
  });

  const isOverdue = !completed && dueDate < today;
  return {
    label: isOverdue ? `${formatted} (overdue)` : formatted,
    isOverdue,
    isToday: false,
    isTomorrow: false,
  };
}

export const DEFAULT_LISTS: TaskList[] = [
  { id: 'list_personal', name: 'Personal', createdAt: 1 },
  { id: 'list_work', name: 'Work', createdAt: 2 },
  { id: 'list_errands', name: 'Errands', createdAt: 3 },
  { id: 'list_reading', name: 'Reading', createdAt: 4 },
];

function createSeedTasks(): Task[] {
  const now = Date.now();
  const dayMs = 1000 * 60 * 60 * 24;
  const today = getLocalDateString(0);
  const tomorrow = getLocalDateString(1);
  const inTwoDays = getLocalDateString(2);
  const nextThree = getLocalDateString(3);
  const nextFive = getLocalDateString(5);
  const yesterday = getLocalDateString(-1);

  return [
    {
      id: createId('task'),
      title: 'Review quarterly budget draft and highlight variance notes',
      notes: 'Double-check software renewals and travel line items before Friday sync.',
      completed: false,
      priority: 'high',
      listId: 'list_work',
      dueDate: today,
      createdAt: now - 1000 * 60 * 180,
      updatedAt: now - 1000 * 60 * 180,
      completedAt: null,
      order: 0,
    },
    {
      id: createId('task'),
      title: 'Pick up prescription and coffee beans on the way home',
      notes: '',
      completed: false,
      priority: 'medium',
      listId: 'list_errands',
      dueDate: today,
      createdAt: now - 1000 * 60 * 140,
      updatedAt: now - 1000 * 60 * 140,
      completedAt: null,
      order: 1,
    },
    {
      id: createId('task'),
      title: 'Schedule dentist cleaning appointment',
      notes: 'Prefer an early morning slot next Tuesday or Thursday.',
      completed: false,
      priority: 'low',
      listId: 'list_personal',
      dueDate: tomorrow,
      createdAt: now - 1000 * 60 * 110,
      updatedAt: now - 1000 * 60 * 110,
      completedAt: null,
      order: 2,
    },
    {
      id: createId('task'),
      title: 'Submit signed lease renewal addendum',
      notes: 'Send PDF confirmation email to building management.',
      completed: false,
      priority: 'high',
      listId: 'list_personal',
      dueDate: yesterday,
      createdAt: now - dayMs * 1.1,
      updatedAt: now - dayMs * 1.1,
      completedAt: null,
      order: 3,
    },
    {
      id: createId('task'),
      title: 'Prepare outline for Monday design review',
      notes: 'Collect screenshots and note open accessibility items.',
      completed: false,
      priority: 'medium',
      listId: 'list_work',
      dueDate: inTwoDays,
      createdAt: now - 1000 * 60 * 320,
      updatedAt: now - 1000 * 60 * 320,
      completedAt: null,
      order: 4,
    },
    {
      id: createId('task'),
      title: 'Finish chapter 4 of The Design of Everyday Things',
      notes: 'Take brief notes on affordances and signifiers.',
      completed: false,
      priority: 'none',
      listId: 'list_reading',
      dueDate: nextThree,
      createdAt: now - 1000 * 60 * 60 * 5,
      updatedAt: now - 1000 * 60 * 60 * 5,
      completedAt: null,
      order: 5,
    },
    {
      id: createId('task'),
      title: 'Order replacement filter for kitchen pitcher',
      notes: '',
      completed: false,
      priority: 'low',
      listId: 'list_errands',
      dueDate: nextFive,
      createdAt: now - 1000 * 60 * 60 * 6,
      updatedAt: now - 1000 * 60 * 60 * 6,
      completedAt: null,
      order: 6,
    },
    {
      id: createId('task'),
      title: 'Send weekly project status update to team',
      notes: 'Shared links and next sprint priorities.',
      completed: true,
      priority: 'medium',
      listId: 'list_work',
      dueDate: today,
      createdAt: now - 1000 * 60 * 60 * 8,
      updatedAt: now - 1000 * 60 * 45,
      completedAt: now - 1000 * 60 * 45,
      order: 7,
    },
    {
      id: createId('task'),
      title: 'Back up laptop photos to external drive',
      notes: '',
      completed: true,
      priority: 'low',
      listId: 'list_personal',
      dueDate: null,
      createdAt: now - dayMs * 1.3,
      updatedAt: now - dayMs * 1,
      completedAt: now - dayMs * 1,
      order: 8,
    },
    {
      id: createId('task'),
      title: 'Read essay on calm software interfaces',
      notes: 'Bookmarked two typography references.',
      completed: true,
      priority: 'none',
      listId: 'list_reading',
      dueDate: null,
      createdAt: now - dayMs * 2.5,
      updatedAt: now - dayMs * 2,
      completedAt: now - dayMs * 2,
      order: 9,
    },
    {
      id: createId('task'),
      title: 'Restock pantry staples and oat milk',
      notes: '',
      completed: true,
      priority: 'medium',
      listId: 'list_errands',
      dueDate: null,
      createdAt: now - dayMs * 4.2,
      updatedAt: now - dayMs * 4,
      completedAt: now - dayMs * 4,
      order: 10,
    },
  ];
}

function sanitizePriority(val: unknown): Priority {
  if (val === 'low' || val === 'medium' || val === 'high' || val === 'none') {
    return val;
  }
  return 'none';
}

export function loadLists(): TaskList[] {
  try {
    const raw = localStorage.getItem(LISTS_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(LISTS_STORAGE_KEY, JSON.stringify(DEFAULT_LISTS));
      return DEFAULT_LISTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_LISTS;

    const valid = parsed
      .filter(
        (item): item is TaskList =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          item.id.trim().length > 0 &&
          typeof item.name === 'string' &&
          item.name.trim().length > 0,
      )
      .map((item, idx) => ({
        id: item.id,
        name: item.name.trim(),
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : idx,
      }));

    return valid.length > 0 ? valid : DEFAULT_LISTS;
  } catch {
    return DEFAULT_LISTS;
  }
}

export function saveLists(lists: TaskList[]): void {
  try {
    localStorage.setItem(LISTS_STORAGE_KEY, JSON.stringify(lists));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function loadTasks(validListIds: Set<string>, fallbackListId: string): Task[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (raw === null) {
      const seeds = createSeedTasks();
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const loaded = parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object' && typeof item.title === 'string',
      )
      .map((item, idx) => {
        const listId =
          typeof item.listId === 'string' && validListIds.has(item.listId)
            ? item.listId
            : fallbackListId;
        const completed = Boolean(item.completed);
        const createdAt =
          typeof item.createdAt === 'number' ? item.createdAt : Date.now() - idx * 1000;
        return {
          id: typeof item.id === 'string' && item.id ? item.id : createId('task'),
          title: String(item.title).trim(),
          notes: typeof item.notes === 'string' ? item.notes : '',
          completed,
          priority: sanitizePriority(item.priority),
          listId,
          dueDate: isValidDateString(item.dueDate as string | null)
            ? (item.dueDate as string)
            : null,
          createdAt,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : createdAt,
          completedAt:
            completed && typeof item.completedAt === 'number'
              ? item.completedAt
              : completed
                ? Date.now()
                : null,
          order: typeof item.order === 'number' ? item.order : idx,
        };
      })
      .filter((t) => t.title.length > 0);
    return normalizeTaskOrders(loaded);
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'paper' || raw === 'swiss' || raw === 'night') return raw;
    if (raw === 'dark') return 'night';
    if (raw === 'light') return 'paper';
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'night';
    }
  } catch {
    // Default to paper
  }
  return 'paper';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}

export function exportWorkspaceAsJson(tasks: Task[], lists: TaskList[]): void {
  const payload = {
    app: 'Daylist',
    exportedAt: new Date().toISOString(),
    lists,
    tasks,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `daylist-backup-${getLocalDateString(0)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedWorkspace(
  jsonText: string,
): { tasks: Task[]; lists: TaskList[] } | null {
  try {
    const parsed = JSON.parse(jsonText);
    const rawLists: unknown[] = Array.isArray(parsed?.lists) ? parsed.lists : [];
    const rawTasks: unknown[] = Array.isArray(parsed?.tasks)
      ? parsed.tasks
      : Array.isArray(parsed)
        ? parsed
        : [];

    if (rawTasks.length === 0 && rawLists.length === 0) return null;

    const lists: TaskList[] =
      rawLists.length > 0
        ? rawLists
            .filter(
              (item): item is Record<string, unknown> =>
                Boolean(item) &&
                typeof item === 'object' &&
                typeof (item as Record<string, unknown>).id === 'string' &&
                typeof (item as Record<string, unknown>).name === 'string',
            )
            .map((item, idx) => ({
              id: String(item.id),
              name: String(item.name).trim(),
              createdAt: typeof item.createdAt === 'number' ? item.createdAt : idx,
            }))
            .filter((l) => l.name.length > 0)
        : DEFAULT_LISTS;

    const safeLists = lists.length > 0 ? lists : DEFAULT_LISTS;
    const validListIds = new Set(safeLists.map((l) => l.id));
    const fallbackListId = safeLists[0].id;

    const tasks: Task[] = rawTasks
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Record<string, unknown>).title === 'string',
      )
      .map((item, idx) => {
        const completed = Boolean(item.completed);
        const createdAt = typeof item.createdAt === 'number' ? item.createdAt : Date.now() + idx;
        return {
          id: typeof item.id === 'string' && item.id ? item.id : createId('task'),
          title: String(item.title).trim(),
          notes: typeof item.notes === 'string' ? item.notes : '',
          completed,
          priority: sanitizePriority(item.priority),
          listId:
            typeof item.listId === 'string' && validListIds.has(item.listId)
              ? item.listId
              : fallbackListId,
          dueDate: isValidDateString(item.dueDate as string | null) ? (item.dueDate as string) : null,
          createdAt,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : createdAt,
          completedAt:
            completed && typeof item.completedAt === 'number'
              ? item.completedAt
              : completed
                ? Date.now()
                : null,
          order: typeof item.order === 'number' ? item.order : idx,
        };
      })
      .filter((t) => t.title.length > 0);

    return { lists: safeLists, tasks: normalizeTaskOrders(tasks) };
  } catch {
    return null;
  }
}
