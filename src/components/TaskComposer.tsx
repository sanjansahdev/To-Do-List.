import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { getLocalDateString } from '../storage';
import type { Priority, TaskList } from '../types';

const CREATE_NEW_CATEGORY_VALUE = '__create_new_category__';

export interface NewTaskDraft {
  title: string;
  notes: string;
  listId: string;
  priority: Priority;
  dueDate: string | null;
}

interface TaskComposerProps {
  lists: TaskList[];
  defaultListId: string;
  defaultDueDate: string | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onAdd: (draft: NewTaskDraft) => void;
  onAddList: (name: string, options?: { navigate?: boolean }) => string | null;
}

export function TaskComposer({
  lists,
  defaultListId,
  defaultDueDate,
  inputRef,
  onAdd,
  onAddList,
}: TaskComposerProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [listId, setListId] = useState(defaultListId);
  const [priority, setPriority] = useState<Priority>('none');
  const [dueDate, setDueDate] = useState<string>(defaultDueDate ?? '');
  const [showOptions, setShowOptions] = useState(false);

  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    setListId(defaultListId);
  }, [defaultListId]);

  useEffect(() => {
    if (!lists.some((l) => l.id === listId) && lists[0]) {
      setListId(lists[0].id);
    }
  }, [lists, listId]);

  useEffect(() => {
    setDueDate(defaultDueDate ?? '');
  }, [defaultDueDate]);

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

  const submitDraft = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }

    let resolvedListId = listId;
    if (creatingCategory && newCategoryName.trim()) {
      const createdId = onAddList(newCategoryName.trim(), { navigate: false });
      if (createdId) resolvedListId = createdId;
      setNewCategoryName('');
      setCreatingCategory(false);
    }

    onAdd({
      title: trimmed,
      notes: notes.trim(),
      listId:
        lists.some((l) => l.id === resolvedListId) || resolvedListId !== listId
          ? resolvedListId
          : lists[0]?.id ?? 'list_personal',
      priority,
      dueDate: dueDate || null,
    });

    setTitle('');
    setNotes('');
    setPriority('none');
    setDueDate(defaultDueDate ?? '');
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitDraft();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="paper-sheet rounded-lg transition-shadow duration-150 focus-within:border-[var(--accent)]"
    >
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 sm:px-4">
        <Plus className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.shiftKey) {
              e.preventDefault();
              setShowOptions(true);
            } else if (e.key === 'Escape' && showOptions) {
              setShowOptions(false);
            }
          }}
          placeholder="Write a new task and press Enter..."
          aria-label="New task title"
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShowOptions((prev) => !prev)}
          aria-expanded={showOptions}
          aria-label={showOptions ? 'Hide task details' : 'More task options'}
          className="flex h-9 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="hidden sm:inline">Details</span>
          {showOptions ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>
        <button
          type="submit"
          disabled={!title.trim()}
          className="h-9 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-ink)] transition-all duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]"
        >
          Add task
        </button>
      </div>

      {showOptions && (
        <div className="animate-panel-enter border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-3 sm:px-4 space-y-3 rounded-b-lg">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && title.trim()) {
                e.preventDefault();
                submitDraft();
              }
            }}
            placeholder="Add notes (optional)..."
            aria-label="Task notes"
            className="w-full resize-none rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
          />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              <label htmlFor="composer-category">Category</label>
              {creatingCategory ? (
                <div className="flex items-center gap-1.5">
                  <input
                    id="composer-category"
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
                  id="composer-category"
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
              <label htmlFor="composer-due-date">Due</label>
              <input
                id="composer-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
              />
              <button
                type="button"
                onClick={() => setDueDate(getLocalDateString(0))}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)] whitespace-nowrap"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDueDate(getLocalDateString(1))}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)] whitespace-nowrap"
              >
                Tomorrow
              </button>
              {dueDate && (
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
