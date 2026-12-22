import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Download,
  Inbox,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ActiveNav, SmartView, TaskList, ThemeMode } from '../types';

interface SidebarProps {
  activeNav: ActiveNav;
  onSelectNav: (nav: ActiveNav) => void;
  viewCounts: Record<SmartView, number>;
  lists: TaskList[];
  listCounts: Record<string, number>;
  onAddList: (name: string, options?: { navigate?: boolean }) => string | null;
  onRenameList: (listId: string, newName: string) => void;
  onDeleteList: (listId: string) => void;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SMART_VIEWS: {
  id: SmartView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  showCount: boolean;
}[] = [
  { id: 'all', label: 'All Tasks', icon: Inbox, showCount: true },
  { id: 'today', label: 'Today', icon: Calendar, showCount: true },
  { id: 'upcoming', label: 'Upcoming', icon: CalendarClock, showCount: true },
  { id: 'completed', label: 'Completed', icon: CheckCircle2, showCount: true },
  { id: 'insights', label: 'Insights', icon: BarChart3, showCount: false },
];

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  swatchClass: string;
}[] = [
  {
    id: 'paper',
    label: 'Paper',
    swatchClass: 'bg-[#1e5c43] ring-[#cfd9ce]',
  },
  {
    id: 'swiss',
    label: 'Swiss',
    swatchClass: 'bg-[#b83b2a] ring-[#d1d1cc]',
  },
  {
    id: 'night',
    label: 'Night',
    swatchClass: 'bg-[#151e1a] ring-[#5cb88e]',
  },
];

export function Sidebar({
  activeNav,
  onSelectNav,
  viewCounts,
  lists,
  listCounts,
  onAddList,
  onRenameList,
  onDeleteList,
  theme,
  onSelectTheme,
  onExport,
  onImportFile,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmitNewList = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    onAddList(trimmed, { navigate: true });
    setNewListName('');
    setAddingList(false);
    onCloseMobile();
  };

  const handleSubmitRename = (e: React.FormEvent, listId: string) => {
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    onRenameList(listId, trimmed);
    setRenamingId(null);
    setRenameValue('');
  };

  const handleSelect = (nav: ActiveNav) => {
    onSelectNav(nav);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="theme-transition flex h-full flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)]">
      {/* Wordmark */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <button
          type="button"
          onClick={() => handleSelect({ kind: 'view', id: 'all' })}
          className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
        >
          Daylist
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Task views and categories" className="flex-1 overflow-y-auto px-3 pb-4">
        <div className="space-y-0.5">
          {SMART_VIEWS.map(({ id, label, icon: Icon, showCount }) => {
            const isActive = activeNav.kind === 'view' && activeNav.id === id;
            const count = viewCounts[id] ?? 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect({ kind: 'view', id })}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full min-h-[40px] items-center justify-between rounded-md px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-control)]/70 hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap">{label}</span>
                </span>
                {showCount && (
                  <span
                    className={`ml-2 font-mono text-xs tabular-nums ${
                      isActive ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Hairline Divider */}
        <div className="my-5 border-t border-[var(--border-hairline)]" />

        {/* Custom Categories */}
        <div className="mb-1.5 flex items-center justify-between px-3">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Categories</span>
          <button
            type="button"
            onClick={() => {
              setAddingList((prev) => !prev);
              setConfirmDeleteId(null);
              setRenamingId(null);
            }}
            aria-label="Add new category"
            title="Add new category"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-0.5">
          {lists.map((list) => {
            const isActive = activeNav.kind === 'list' && activeNav.id === list.id;
            const count = listCounts[list.id] ?? 0;
            const canDelete = lists.length > 1;
            const isConfirming = confirmDeleteId === list.id;
            const isRenaming = renamingId === list.id;

            if (isRenaming) {
              return (
                <form
                  key={list.id}
                  onSubmit={(e) => handleSubmitRename(e, list.id)}
                  className="animate-panel-enter rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2"
                >
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    autoFocus
                    maxLength={32}
                    aria-label="Rename category"
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setRenamingId(null);
                        setRenameValue('');
                      }
                    }}
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="mt-1.5 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(null);
                        setRenameValue('');
                      }}
                      className="rounded px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-control)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!renameValue.trim()}
                      className="rounded bg-[var(--accent)] px-2 py-1 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-40"
                    >
                      Save
                    </button>
                  </div>
                </form>
              );
            }

            if (isConfirming) {
              return (
                <div
                  key={list.id}
                  className="animate-panel-enter rounded-md border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3 py-2"
                >
                  <p className="text-xs text-[var(--danger)]">
                    Delete “{list.name}”? Its tasks will move to another category.
                  </p>
                  <div className="mt-2 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteList(list.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded bg-[var(--danger)] px-2 py-1 text-xs font-medium text-white hover:opacity-90"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={list.id}
                className={`group flex min-h-[40px] items-center justify-between rounded-md transition-colors duration-150 ${
                  isActive
                    ? 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                    : 'border border-transparent hover:bg-[var(--bg-control)]/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelect({ kind: 'list', id: list.id })}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-w-0 flex-1 items-center justify-between rounded-md px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isActive
                      ? 'font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="truncate whitespace-nowrap">{list.name}</span>
                  <span
                    className={`ml-2 font-mono text-xs tabular-nums ${
                      isActive ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
                <div className="mr-1 flex shrink-0 items-center gap-0.5 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(list.id);
                      setRenameValue(list.name);
                      setConfirmDeleteId(null);
                      setAddingList(false);
                    }}
                    aria-label={`Rename category ${list.name}`}
                    title={`Rename ${list.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(list.id);
                        setRenamingId(null);
                        setAddingList(false);
                      }}
                      aria-label={`Delete category ${list.name}`}
                      title={`Delete ${list.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-control)] hover:text-[var(--danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Always-accessible inline "Add category" control */}
        {addingList ? (
          <form onSubmit={handleSubmitNewList} className="animate-panel-enter mt-2 px-1">
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="New category name..."
              autoFocus
              maxLength={32}
              aria-label="New category name"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setAddingList(false);
                  setNewListName('');
                }
              }}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
            />
            <div className="mt-1.5 flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAddingList(false);
                  setNewListName('');
                }}
                className="rounded px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-control)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newListName.trim()}
                className="rounded bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-40"
              >
                Add
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAddingList(true);
              setRenamingId(null);
              setConfirmDeleteId(null);
            }}
            className="mt-1.5 flex w-full min-h-[38px] items-center gap-2 rounded-md border border-dashed border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            New category
          </button>
        )}
      </nav>

      {/* Bottom Theme Switcher & Backup Controls */}
      <div className="shrink-0 border-t border-[var(--border-hairline)] p-3 space-y-2.5">
        <div>
          <p className="mb-1.5 px-1 text-xs font-medium text-[var(--text-muted)]">Theme</p>
          <div
            role="radiogroup"
            aria-label="Choose color theme"
            className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-control)] p-1"
          >
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectTheme(opt.id)}
                  className={`flex h-8 items-center justify-center gap-1.5 rounded text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ring-1 ${opt.swatchClass}`}
                    aria-hidden="true"
                  />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportFile(file);
              e.target.value = '';
            }
          }}
        />
        <div className="flex items-center gap-1 border-t border-[var(--border-hairline)] pt-2">
          <button
            type="button"
            onClick={onExport}
            className="flex flex-1 min-h-[36px] items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            Export
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-1 min-h-[36px] items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            Import
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-64 lg:flex-col">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="animate-backdrop-enter fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="animate-drawer-enter fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
