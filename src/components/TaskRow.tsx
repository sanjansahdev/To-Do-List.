import React, { useEffect, useState } from 'react';
import { Check, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { getDueMeta, getLocalDateString, PRIORITY_LABELS } from '../storage';
import type { Priority, Task, TaskList } from '../types';

const CREATE_NEW_CATEGORY_VALUE = '__create_new_category__';

export interface TaskUpdatePatch {
  title: string;
  notes: string;
  listId: string;
  priority: Priority;
  dueDate: string | null;
}

interface TaskRowProps {
  task: Task;
  lists: TaskList[];
  listName: string;
  showListName: boolean;
  isEditing: boolean;
  draggableEnabled: boolean;
  isDragTarget: boolean;
  onToggleComplete: (id: string) => void;
  onStartEdit: (id: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (id: string, patch: TaskUpdatePatch) => void;
  onAddList: (name: string, options?: { navigate?: boolean }) => string | null;
  onDelete: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDrop: (id: string) => void;
  onDragEnd: () => void;
}

const PRIORITY_TEXT_CLASS: Record<Priority, string> = {
  high: 'text-[var(--danger)] font-medium',
  medium: 'text-[var(--warn)] font-medium',
  low: 'text-[var(--text-secondary)]',
  none: 'text-[var(--text-muted)]',
};

export function TaskRow({
  task,
  lists,
  listName,
  showListName,
  isEditing,
  draggableEnabled,
  isDragTarget,
  onToggleComplete,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onAddList,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: TaskRowProps) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [listId, setListId] = useState(task.listId);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [dueDate, setDueDate] = useState(task.dueDate ?? '');

  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    if (isEditing) {
      setTitle(task.title);
      setNotes(task.notes);
      setListId(task.listId);
      setPriority(task.priority);
      setDueDate(task.dueDate ?? '');
      setCreatingCategory(false);
      setNewCategoryName('');
    }
  }, [isEditing, task]);

  useEffect(() => {
    if (isEditing && !lists.some((l) => l.id === listId) && lists[0]) {
      setListId(lists[0].id);
    }
  }, [isEditing, lists, listId]);

  const dueMeta = getDueMeta(task.dueDate, task.completed);

  const handleConfirmNewCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const createdId = onAddList(trimmed, { navigate: false });
    if (createdId) {
      setListId(createdId);
    }
    setNewCategoryName('');
    setCreatingCategory(false);
  };

  const commitSave = () => {
    const trimmed = title.trim();
    if (!trimmed) return;

    let resolvedListId = listId;
    if (creatingCategory && newCategoryName.trim()) {
      const createdId = onAddList(newCategoryName.trim(), { navigate: false });
      if (createdId) resolvedListId = createdId;
    }

    onSaveEdit(task.id, {
      title: trimmed,
      notes: notes.trim(),
      listId:
        lists.some((l) => l.id === resolvedListId) || resolvedListId !== listId
          ? resolvedListId
          : lists[0]?.id ?? 'list_personal',
      priority,
      dueDate: dueDate || null,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    commitSave();
  };

  if (isEditing) {
    return (
      <li className="animate-panel-enter bg-[var(--bg-surface-muted)] px-4 py-4">
        <form onSubmit={handleSave} className="space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Escape') onCancelEdit();
            }}
            aria-label="Edit task title"
            placeholder="Task title"
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[15px] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
          />

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onCancelEdit();
              } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && title.trim()) {
                e.preventDefault();
                commitSave();
              }
            }}
            aria-label="Edit task notes"
            placeholder="Add notes (optional)..."
            className="w-full resize-none rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <label htmlFor={`edit-category-${task.id}`}>Category</label>
                {creatingCategory ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`edit-category-${task.id}`}
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Category name..."
                      autoFocus
                      maxLength={32}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleConfirmNewCategory();
                        } else if (e.key === 'Escape') {
                          e.stopPropagation();
                          setCreatingCategory(false);
                          setNewCategoryName('');
                        }
                      }}
                      className="h-8 w-36 rounded-md border border-[var(--accent)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmNewCategory}
                      disabled={!newCategoryName.trim()}
                      className="h-8 rounded-md bg-[var(--accent)] px-2.5 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-40"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingCategory(false);
                        setNewCategoryName('');
                      }}
                      className="h-8 rounded-md px-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <select
                    id={`edit-category-${task.id}`}
                    value={listId}
                    onChange={(e) => {
                      if (e.target.value === CREATE_NEW_CATEGORY_VALUE) {
                        setCreatingCategory(true);
                      } else {
                        setListId(e.target.value);
                      }
                    }}
                    className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                  >
                    {lists.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                    <option value={CREATE_NEW_CATEGORY_VALUE}>+ Add new category...</option>
                  </select>
                )}
              </div>

              <label className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span>Priority</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                >
                  <option value="none">None</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>

              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <label htmlFor={`edit-due-${task.id}`}>Due</label>
                <input
                  id={`edit-due-${task.id}`}
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                />
                <button
                  type="button"
                  onClick={() => setDueDate(getLocalDateString(0))}
                  className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
                >
                  Today
                </button>
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => setDueDate('')}
                    className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancelEdit}
                className="h-8 rounded-md px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-control)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim()}
                className="h-8 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-ink)] transition-all duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:opacity-40"
              >
                Save changes
              </button>
            </div>
          </div>
        </form>
      </li>
    );
  }

  // Quiet unboxed metadata with typographic separators
  const metaItems: { key: string; content: React.ReactNode }[] = [];
  if (showListName && listName) {
    metaItems.push({
      key: 'list',
      content: <span>{listName}</span>,
    });
  }
  if (dueMeta) {
    metaItems.push({
      key: 'due',
      content: (
        <span
          className={`tabular-nums ${
            dueMeta.isOverdue
              ? 'font-medium text-[var(--danger)]'
              : dueMeta.isToday
                ? 'font-medium text-[var(--accent)]'
                : 'text-[var(--text-muted)]'
          }`}
        >
          {dueMeta.label}
        </span>
      ),
    });
  }
  if (task.priority !== 'none') {
    metaItems.push({
      key: 'priority',
      content: (
        <span className={PRIORITY_TEXT_CLASS[task.priority]}>
          {PRIORITY_LABELS[task.priority]} priority
        </span>
      ),
    });
  }

  return (
    <li
      draggable={draggableEnabled}
      onDragStart={() => onDragStart(task.id)}
      onDragOver={(e) => onDragOver(e, task.id)}
      onDrop={() => onDrop(task.id)}
      onDragEnd={onDragEnd}
      className={`animate-task-enter group relative flex items-start gap-1 px-2 py-2.5 sm:px-3.5 transition-colors duration-150 hover:bg-[var(--bg-surface-muted)] ${
        isDragTarget ? 'border-t-2 border-t-[var(--accent)]' : ''
      }`}
    >
      {draggableEnabled && (
        <span
          className="hidden sm:flex h-10 w-5 shrink-0 cursor-grab items-center justify-center text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-70 active:cursor-grabbing"
          aria-hidden="true"
          title="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </span>
      )}

      {/* Tactile checkbox (>= 40px touch target) */}
      <button
        type="button"
        onClick={() => onToggleComplete(task.id)}
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.completed ? `Mark "${task.title}" as active` : `Mark "${task.title}" as complete`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] transition-all duration-150 ${
            task.completed
              ? 'animate-check-pop border-[var(--done)] bg-[var(--done)] text-[var(--accent-ink)]'
              : task.priority === 'high'
                ? 'border-[var(--danger)] hover:bg-[var(--danger-soft)] hover:scale-105'
                : task.priority === 'medium'
                  ? 'border-[var(--warn)] hover:bg-[var(--bg-control)] hover:scale-105'
                  : 'border-[var(--border-hairline)] hover:border-[var(--accent)] hover:scale-105'
          }`}
        >
          {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
        </span>
      </button>

      {/* Main text body — click to inline edit */}
      <div className="min-w-0 flex-1 py-2 pr-1">
        <button
          type="button"
          onClick={() => onStartEdit(task.id)}
          className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
        >
          <p
            className={`text-[15px] leading-snug break-words transition-colors ${
              task.completed
                ? 'line-through text-[var(--text-muted)]'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {task.title}
          </p>
          {task.notes && (
            <p
              className={`mt-0.5 line-clamp-1 text-xs leading-relaxed ${
                task.completed
                  ? 'text-[var(--text-muted)] opacity-70'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {task.notes}
            </p>
          )}
        </button>

        {metaItems.length > 0 && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
            {metaItems.map((item, idx) => (
              <React.Fragment key={item.key}>
                {idx > 0 && (
                  <span aria-hidden="true" className="opacity-45">
                    ·
                  </span>
                )}
                {item.content}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Row actions — visible on touch, hover-reveal on desktop */}
      <div className="flex shrink-0 items-center gap-0.5 pt-0.5 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onStartEdit(task.id)}
          aria-label={`Edit "${task.title}"`}
          title="Edit task"
          className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-control)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          aria-label={`Delete "${task.title}"`}
          title="Delete task"
          className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}
