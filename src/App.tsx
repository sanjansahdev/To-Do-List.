import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Check, Menu, RotateCcw, X } from 'lucide-react';
import { FilterBar } from './components/FilterBar';
import { InsightsView } from './components/InsightsView';
import { Sidebar } from './components/Sidebar';
import { TaskComposer, type NewTaskDraft } from './components/TaskComposer';
import { TaskRow, type TaskUpdatePatch } from './components/TaskRow';
import {
  createId,
  exportWorkspaceAsJson,
  getLocalDateString,
  loadLists,
  loadTasks,
  loadTheme,
  normalizeTaskOrders,
  parseImportedWorkspace,
  PRIORITY_WEIGHT,
  saveLists,
  saveTasks,
  saveTheme,
} from './storage';
import type {
  ActiveNav,
  Priority,
  SmartView,
  SortOption,
  StatusFilter,
  Task,
  TaskList,
  ThemeMode,
  UndoToastState,
} from './types';

function initializeWorkspace(): { lists: TaskList[]; tasks: Task[] } {
  const lists = loadLists();
  const validIds = new Set(lists.map((l) => l.id));
  const tasks = loadTasks(validIds, lists[0].id);
  return { lists, tasks };
}

export default function App() {
  const [initial] = useState(initializeWorkspace);
  const [lists, setLists] = useState<TaskList[]>(initial.lists);
  const [tasks, setTasks] = useState<Task[]>(initial.tasks);
  const [theme, setTheme] = useState<ThemeMode>(loadTheme);

  const [activeNav, setActiveNav] = useState<ActiveNav>({ kind: 'view', id: 'all' });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('manual');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const composerInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const undoTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const isInsightsView = activeNav.kind === 'view' && activeNav.id === 'insights';
  const isCompletedView = activeNav.kind === 'view' && activeNav.id === 'completed';

  // Persist lists, tasks, and theme to localStorage
  useEffect(() => {
    saveLists(lists);
  }, [lists]);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveTheme(theme);
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts: '/' for search, 'n' for new task, 'Escape' closes mobile menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (mobileMenuOpen) setMobileMenuOpen(false);
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        if (isInsightsView || isCompletedView) {
          setActiveNav({ kind: 'view', id: 'all' });
          setStatusFilter('all');
          window.setTimeout(() => searchInputRef.current?.focus(), 0);
        } else {
          searchInputRef.current?.focus();
        }
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (isInsightsView || isCompletedView) {
          setActiveNav({ kind: 'view', id: 'all' });
          setStatusFilter('all');
          window.setTimeout(() => composerInputRef.current?.focus(), 0);
        } else {
          composerInputRef.current?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, isInsightsView, isCompletedView]);

  const showNotice = (kind: 'info' | 'error', text: string) => {
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    setNotice({ kind, text });
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  };

  const triggerUndoToast = (
    message: string,
    restoreTasks: Task[],
    extra?: { restoreLists?: TaskList[]; restoreNav?: ActiveNav },
  ) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast({
      id: createId('toast'),
      message,
      restoreTasks,
      restoreLists: extra?.restoreLists,
      restoreNav: extra?.restoreNav,
    });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
    }, 5500);
  };

  const handleUndo = () => {
    if (!undoToast) return;
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    if (undoToast.restoreLists) {
      setLists(undoToast.restoreLists);
    }
    setTasks(undoToast.restoreTasks);
    if (undoToast.restoreNav) {
      setActiveNav(undoToast.restoreNav);
    }
    setUndoToast(null);
  };

  const [todayStr, setTodayStr] = useState(() => getLocalDateString(0));

  // Refresh current local date if the tab stays open past midnight
  useEffect(() => {
    const syncToday = () => {
      const next = getLocalDateString(0);
      setTodayStr((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('focus', syncToday);
    document.addEventListener('visibilitychange', syncToday);
    return () => {
      window.removeEventListener('focus', syncToday);
      document.removeEventListener('visibilitychange', syncToday);
    };
  }, []);

  const listMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const list of lists) map.set(list.id, list.name);
    return map;
  }, [lists]);

  // Sidebar live counts
  const viewCounts = useMemo<Record<SmartView, number>>(() => {
    let activeTotal = 0;
    let todayCount = 0;
    let upcomingCount = 0;
    let completedCount = 0;

    for (const task of tasks) {
      if (task.completed) {
        completedCount += 1;
      } else {
        activeTotal += 1;
        if (task.dueDate && task.dueDate <= todayStr) todayCount += 1;
        if (task.dueDate && task.dueDate > todayStr) upcomingCount += 1;
      }
    }

    return {
      all: activeTotal,
      today: todayCount,
      upcoming: upcomingCount,
      completed: completedCount,
      insights: 0,
    };
  }, [tasks, todayStr]);

  const listCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const list of lists) counts[list.id] = 0;
    for (const task of tasks) {
      if (!task.completed) {
        counts[task.listId] = (counts[task.listId] ?? 0) + 1;
      }
    }
    return counts;
  }, [lists, tasks]);

  // Tasks scoped to current sidebar view/category (before status/priority/search filters)
  const scopedTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (activeNav.kind === 'list') {
        return task.listId === activeNav.id;
      }
      if (activeNav.id === 'today') {
        return Boolean(task.dueDate && task.dueDate <= todayStr);
      }
      if (activeNav.id === 'upcoming') {
        return Boolean(task.dueDate && task.dueDate > todayStr);
      }
      if (activeNav.id === 'completed') {
        return task.completed;
      }
      return true;
    });
  }, [tasks, activeNav, todayStr]);

  const scopedStats = useMemo(() => {
    const total = scopedTasks.length;
    const completed = scopedTasks.filter((t) => t.completed).length;
    const active = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, active, percent };
  }, [scopedTasks]);

  // Final filtered & sorted task list
  const visibleTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = scopedTasks.filter((task) => {
      if (!isCompletedView) {
        if (statusFilter === 'active' && task.completed) return false;
        if (statusFilter === 'completed' && !task.completed) return false;
      }
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return false;
      }
      if (query) {
        const listName = (listMap.get(task.listId) ?? '').toLowerCase();
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesNotes = task.notes.toLowerCase().includes(query);
        const matchesList = listName.includes(query);
        if (!matchesTitle && !matchesNotes && !matchesList) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (!isCompletedView && a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }

      if (sortBy === 'dueDate') {
        const aDate = a.dueDate ?? '9999-99-99';
        const bDate = b.dueDate ?? '9999-99-99';
        if (aDate !== bDate) return aDate.localeCompare(bDate);
        return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      }

      if (sortBy === 'priority') {
        const diff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (diff !== 0) return diff;
        const aDate = a.dueDate ?? '9999-99-99';
        const bDate = b.dueDate ?? '9999-99-99';
        return aDate.localeCompare(bDate);
      }

      if (sortBy === 'newest') {
        return b.createdAt - a.createdAt;
      }

      return a.order - b.order;
    });

    return sorted;
  }, [scopedTasks, isCompletedView, statusFilter, priorityFilter, searchQuery, sortBy, listMap]);

  const hasActiveFilters =
    (!isCompletedView && statusFilter !== 'all') ||
    priorityFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const currentHeading = useMemo(() => {
    if (activeNav.kind === 'list') {
      return listMap.get(activeNav.id) ?? 'Category';
    }
    switch (activeNav.id) {
      case 'today':
        return 'Today';
      case 'upcoming':
        return 'Upcoming';
      case 'completed':
        return 'Completed';
      case 'insights':
        return 'Insights';
      default:
        return 'All Tasks';
    }
  }, [activeNav, listMap]);

  const todayLabel = useMemo(() => {
    const [y, m, d] = todayStr.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }, [todayStr]);

  const currentSubtitle = useMemo(() => {
    if (isInsightsView) {
      return `${tasks.length} total ${tasks.length === 1 ? 'task' : 'tasks'} across ${lists.length} ${lists.length === 1 ? 'category' : 'categories'}`;
    }
    if (activeNav.kind === 'view' && activeNav.id === 'today') {
      return `${scopedStats.active} remaining today`;
    }
    if (activeNav.kind === 'view' && activeNav.id === 'upcoming') {
      return 'Scheduled after today';
    }
    if (activeNav.kind === 'view' && activeNav.id === 'completed') {
      return 'Archive of finished tasks';
    }
    return `${scopedStats.active} active · ${scopedStats.completed} completed`;
  }, [activeNav, isInsightsView, scopedStats, tasks.length, lists.length]);

  // Task CRUD Handlers
  const handleAddTask = (draft: NewTaskDraft) => {
    const now = Date.now();
    setTasks((prev) => {
      const minOrder = prev.reduce((min, t) => Math.min(min, t.order), 0);
      const newTask: Task = {
        id: createId('task'),
        title: draft.title,
        notes: draft.notes,
        completed: false,
        priority: draft.priority,
        listId: draft.listId,
        dueDate: draft.dueDate,
        createdAt: now,
        updatedAt: now,
        completedAt: null,
        order: minOrder - 1,
      };
      return normalizeTaskOrders([newTask, ...prev]);
    });

    if (isCompletedView || isInsightsView) {
      setActiveNav({ kind: 'view', id: 'all' });
      setStatusFilter('all');
      return;
    }

    // Notify user if a task was filed outside the currently visible view/filter
    const outsideToday =
      activeNav.kind === 'view' &&
      activeNav.id === 'today' &&
      (!draft.dueDate || draft.dueDate > todayStr);
    const outsideUpcoming =
      activeNav.kind === 'view' &&
      activeNav.id === 'upcoming' &&
      (!draft.dueDate || draft.dueDate <= todayStr);
    const outsideCategory = activeNav.kind === 'list' && activeNav.id !== draft.listId;
    const onlyCompletedShown = statusFilter === 'completed';

    if (outsideCategory) {
      const catName = listMap.get(draft.listId) ?? 'another category';
      showNotice('info', `Task added to “${catName}”.`);
    } else if (outsideToday || outsideUpcoming) {
      showNotice(
        'info',
        draft.dueDate ? 'Task added to All Tasks.' : 'Unscheduled task added to All Tasks.',
      );
    } else if (onlyCompletedShown) {
      setStatusFilter('all');
    }
  };

  const handleToggleComplete = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;

    const snapshot = tasks;
    const now = Date.now();
    const nextCompleted = !target.completed;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              completed: nextCompleted,
              completedAt: nextCompleted ? now : null,
              updatedAt: now,
            }
          : task,
      ),
    );

    if (editingId === id && nextCompleted) {
      setEditingId(null);
    }

    // Give immediate Undo feedback when toggling hides the task from the current filtered view
    const willHide =
      (isCompletedView && !nextCompleted) ||
      (statusFilter === 'active' && nextCompleted) ||
      (statusFilter === 'completed' && !nextCompleted);

    if (willHide) {
      const shortTitle =
        target.title.length > 34 ? `${target.title.slice(0, 34)}…` : target.title;
      triggerUndoToast(
        nextCompleted ? `Completed “${shortTitle}”` : `Moved “${shortTitle}” back to active`,
        snapshot,
      );
    }
  };

  const handleSaveEdit = (id: string, patch: TaskUpdatePatch) => {
    const now = Date.now();
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              title: patch.title,
              notes: patch.notes,
              listId: patch.listId,
              priority: patch.priority,
              dueDate: patch.dueDate,
              updatedAt: now,
            }
          : task,
      ),
    );
    setEditingId(null);
  };

  const handleDeleteTask = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    const snapshot = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (editingId === id) setEditingId(null);
    const shortTitle =
      target.title.length > 36 ? `${target.title.slice(0, 36)}…` : target.title;
    triggerUndoToast(`Deleted “${shortTitle}”`, snapshot);
  };

  const handleClearCompleted = () => {
    const scopedCompletedIds = new Set(
      scopedTasks.filter((t) => t.completed).map((t) => t.id),
    );
    if (scopedCompletedIds.size === 0) return;

    const snapshot = tasks;
    const count = scopedCompletedIds.size;
    setTasks((prev) => prev.filter((t) => !scopedCompletedIds.has(t.id)));
    triggerUndoToast(
      `Cleared ${count} completed ${count === 1 ? 'task' : 'tasks'}`,
      snapshot,
    );
  };

  // Category (List) CRUD Handlers
  const handleAddList = (
    name: string,
    options?: { navigate?: boolean },
  ): string | null => {
    const trimmed = name.trim();
    if (!trimmed) return null;

    const existing = lists.find((l) => l.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      if (options?.navigate) {
        setActiveNav({ kind: 'list', id: existing.id });
      }
      showNotice('info', `Using existing category “${existing.name}”.`);
      return existing.id;
    }

    const newList: TaskList = {
      id: createId('list'),
      name: trimmed,
      createdAt: Date.now(),
    };
    setLists((prev) => [...prev, newList]);
    if (options?.navigate) {
      setActiveNav({ kind: 'list', id: newList.id });
    }
    showNotice('info', `Added category “${newList.name}”.`);
    return newList.id;
  };

  const handleRenameList = (listId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const conflict = lists.find(
      (l) => l.id !== listId && l.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (conflict) {
      showNotice('error', `A category named “${conflict.name}” already exists.`);
      return;
    }
    setLists((prev) =>
      prev.map((l) => (l.id === listId ? { ...l, name: trimmed } : l)),
    );
  };

  const handleDeleteList = (listId: string) => {
    if (lists.length <= 1) return;
    const target = lists.find((l) => l.id === listId);
    const fallback = lists.find((l) => l.id !== listId)!;
    if (!target) return;

    const prevLists = lists;
    const prevTasks = tasks;
    const prevNav = activeNav;

    setLists((prev) => prev.filter((l) => l.id !== listId));
    setTasks((prev) =>
      prev.map((t) => (t.listId === listId ? { ...t, listId: fallback.id } : t)),
    );
    if (activeNav.kind === 'list' && activeNav.id === listId) {
      setActiveNav({ kind: 'view', id: 'all' });
    }
    triggerUndoToast(
      `Deleted “${target.name}” (tasks moved to ${fallback.name})`,
      prevTasks,
      { restoreLists: prevLists, restoreNav: prevNav },
    );
  };

  // Drag-and-drop manual reordering (guaranteed unique order assignment)
  const draggableEnabled =
    sortBy === 'manual' && !searchQuery.trim() && editingId === null && !isInsightsView;

  const handleDragStart = (id: string) => {
    if (!draggableEnabled) return;
    setDraggingId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    if (!draggableEnabled || !draggingId || draggingId === id) return;
    e.preventDefault();
    if (dragOverId !== id) setDragOverId(id);
  };

  const handleDrop = (targetId: string) => {
    if (!draggableEnabled || !draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }

    const draggedTask = tasks.find((t) => t.id === draggingId);
    const targetTask = tasks.find((t) => t.id === targetId);
    if (!draggedTask || !targetTask || draggedTask.completed !== targetTask.completed) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }

    const ids = visibleTasks.map((t) => t.id);
    const fromIdx = ids.indexOf(draggingId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }

    const reorderedIds = [...ids];
    const [moved] = reorderedIds.splice(fromIdx, 1);
    reorderedIds.splice(toIdx, 0, moved);

    // Replace visible slots inside the full normalized task ordering
    setTasks((prev) => {
      const normalized = normalizeTaskOrders(prev);
      const visibleSlotIndices: number[] = [];
      const visibleIdSet = new Set(reorderedIds);
      normalized.forEach((task, idx) => {
        if (visibleIdSet.has(task.id)) visibleSlotIndices.push(idx);
      });

      const taskById = new Map(normalized.map((t) => [t.id, t]));
      const next = [...normalized];
      visibleSlotIndices.forEach((slotIdx, i) => {
        const replacement = taskById.get(reorderedIds[i]);
        if (replacement) {
          next[slotIdx] = { ...replacement, order: slotIdx };
        }
      });
      return next.map((t, idx) => (t.order === idx ? t : { ...t, order: idx }));
    });

    setDraggingId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  // Export & Import JSON backup (undo restores both tasks and lists!)
  const handleExport = () => {
    exportWorkspaceAsJson(tasks, lists);
    showNotice('info', 'Exported tasks backup as JSON.');
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const imported = parseImportedWorkspace(content);
      if (!imported) {
        showNotice('error', 'Could not read that file. Please choose a valid Daylist JSON backup.');
        return;
      }
      const prevTasks = tasks;
      const prevLists = lists;
      const prevNav = activeNav;
      setLists(imported.lists);
      setTasks(imported.tasks);
      setActiveNav({ kind: 'view', id: 'all' });
      triggerUndoToast(
        `Imported ${imported.tasks.length} ${imported.tasks.length === 1 ? 'task' : 'tasks'}`,
        prevTasks,
        { restoreLists: prevLists, restoreNav: prevNav },
      );
    };
    reader.onerror = () => {
      showNotice('error', 'Failed to read the selected file.');
    };
    reader.readAsText(file);
  };

  const handleResetFilters = () => {
    setStatusFilter(isCompletedView ? 'completed' : 'all');
    setPriorityFilter('all');
    setSearchQuery('');
  };

  const defaultComposerListId =
    activeNav.kind === 'list' ? activeNav.id : lists[0]?.id ?? 'list_personal';
  const defaultComposerDueDate =
    activeNav.kind === 'view' && activeNav.id === 'today'
      ? todayStr
      : activeNav.kind === 'view' && activeNav.id === 'upcoming'
        ? getLocalDateString(1)
        : null;

  const activeViewKey = `${activeNav.kind}:${activeNav.id}`;

  return (
    <div className="paper-canvas min-h-screen text-[var(--text-primary)]">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          setEditingId(null);
          if (nav.kind === 'view' && nav.id === 'completed') {
            setStatusFilter('completed');
          } else if (isCompletedView || isInsightsView) {
            setStatusFilter('all');
          }
        }}
        viewCounts={viewCounts}
        lists={lists}
        listCounts={listCounts}
        onAddList={handleAddList}
        onRenameList={handleRenameList}
        onDeleteList={handleDeleteList}
        theme={theme}
        onSelectTheme={setTheme}
        onExport={handleExport}
        onImportFile={handleImportFile}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Workspace Canvas */}
      <div className="lg:pl-64 flex min-h-screen flex-col">
        {/* Solid mobile top bar */}
        <div className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 lg:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="-ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
              Daylist
            </span>
          </div>
          {!isInsightsView && scopedStats.completed > 0 && (
            <button
              type="button"
              onClick={handleClearCompleted}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              Clear done
            </button>
          )}
        </div>

        {/* Main Editorial Content Lane */}
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-7 sm:px-8 lg:max-w-4xl lg:py-12">
          {/* Editorial Page Header */}
          <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
            <div key={activeViewKey} className="animate-view-enter min-w-0">
              <p className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {todayLabel}
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {currentHeading}
              </h1>
              <p className="mt-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
                {currentSubtitle}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {!isInsightsView && (
                <button
                  type="button"
                  onClick={() => setActiveNav({ kind: 'view', id: 'insights' })}
                  className="flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Insights
                </button>
              )}
              {isInsightsView && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav({ kind: 'view', id: 'all' });
                    setStatusFilter('all');
                  }}
                  className="rounded-md bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  Back to tasks
                </button>
              )}
              {!isInsightsView && scopedStats.completed > 0 && (
                <button
                  type="button"
                  onClick={handleClearCompleted}
                  className="hidden sm:inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  Clear completed
                </button>
              )}
            </div>
          </header>

          {/* Notice Banner (export/import/category feedback) */}
          {notice && (
            <div
              role="status"
              className={`animate-panel-enter flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-xs font-medium ${
                notice.kind === 'error'
                  ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="text-current opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {isInsightsView ? (
            <InsightsView
              tasks={tasks}
              lists={lists}
              theme={theme}
              onSelectCategory={(listId) => {
                setActiveNav({ kind: 'list', id: listId });
                setStatusFilter('all');
              }}
              onAddFirstTask={() => {
                setActiveNav({ kind: 'view', id: 'all' });
                setStatusFilter('all');
                window.setTimeout(() => composerInputRef.current?.focus(), 0);
              }}
            />
          ) : (
            <>
              {/* Task Composer */}
              {!isCompletedView && (
                <TaskComposer
                  lists={lists}
                  defaultListId={defaultComposerListId}
                  defaultDueDate={defaultComposerDueDate}
                  inputRef={composerInputRef}
                  onAdd={handleAddTask}
                  onAddList={handleAddList}
                />
              )}

              {/* Filter Toolbar */}
              <FilterBar
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                hideStatusTabs={isCompletedView}
                priorityFilter={priorityFilter}
                onPriorityFilterChange={setPriorityFilter}
                sortBy={sortBy}
                onSortChange={setSortBy}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                searchInputRef={searchInputRef}
              />

              {/* Matte Stationery Task Sheet */}
              <section
                key={activeViewKey}
                aria-label="Task list"
                className="animate-view-enter paper-sheet overflow-hidden rounded-lg"
              >
                {/* Slim solid completion hairline + crisp label */}
                {scopedStats.total > 0 && !isCompletedView && (
                  <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">Progress</span>
                      <span className="font-mono text-[var(--text-primary)] tabular-nums">
                        {scopedStats.completed}/{scopedStats.total} done ({scopedStats.percent}%)
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-control)]"
                      role="progressbar"
                      aria-valuenow={scopedStats.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${scopedStats.completed} of ${scopedStats.total} tasks completed`}
                    >
                      <div
                        className="h-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: `${scopedStats.percent}%` }}
                      />
                    </div>
                  </div>
                )}

                {visibleTasks.length > 0 ? (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {visibleTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        lists={lists}
                        listName={listMap.get(task.listId) ?? ''}
                        showListName={activeNav.kind !== 'list'}
                        isEditing={editingId === task.id}
                        draggableEnabled={draggableEnabled}
                        isDragTarget={dragOverId === task.id && draggingId !== task.id}
                        onToggleComplete={handleToggleComplete}
                        onStartEdit={(id) => setEditingId(id)}
                        onCancelEdit={() => setEditingId(null)}
                        onSaveEdit={handleSaveEdit}
                        onAddList={handleAddList}
                        onDelete={handleDeleteTask}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onDragEnd={handleDragEnd}
                      />
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--accent)]">
                      <Check className="h-5 w-5" />
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {hasActiveFilters
                        ? 'No matching tasks'
                        : isCompletedView
                          ? 'No completed tasks yet'
                          : activeNav.kind === 'view' && activeNav.id === 'today'
                            ? 'All clear for today'
                            : 'A blank sheet'}
                    </h2>
                    <p className="mt-1 max-w-sm text-sm text-[var(--text-secondary)]">
                      {hasActiveFilters
                        ? 'Try adjusting your search or filter selections to see more tasks.'
                        : isCompletedView
                          ? 'Completed tasks appear here so you can review or clear them anytime.'
                          : 'Write a task above to start organizing what matters today.'}
                    </p>
                    {hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                      >
                        Reset filters
                      </button>
                    ) : !isCompletedView ? (
                      <button
                        type="button"
                        onClick={() => composerInputRef.current?.focus()}
                        className="mt-5 rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        Add your first task
                      </button>
                    ) : null}
                  </div>
                )}
              </section>

              {/* Quiet Summary Footer */}
              <footer className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--text-muted)]">
                <span className="tabular-nums">
                  {visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'} shown
                </span>
                <span>Saved locally in your browser</span>
              </footer>
            </>
          )}
        </main>
      </div>

      {/* Solid Matte Undo Toast */}
      {undoToast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
          <div
            key={undoToast.id}
            role="status"
            aria-live="polite"
            className="pointer-events-auto animate-toast-enter flex items-center gap-4 rounded-md bg-[var(--toast-bg)] px-4 py-2.5 text-sm text-[var(--toast-ink)] shadow-lg"
          >
            <span className="max-w-[60vw] truncate text-xs font-medium">{undoToast.message}</span>
            <button
              type="button"
              onClick={handleUndo}
              className="flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[var(--toast-accent)] transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => setUndoToast(null)}
              aria-label="Dismiss message"
              className="opacity-65 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
