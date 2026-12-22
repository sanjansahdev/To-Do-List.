import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatLocalDateKey, getLocalDateString, getShortDayLabel } from '../storage';
import type { Task, TaskList, ThemeMode } from '../types';

interface InsightsViewProps {
  tasks: Task[];
  lists: TaskList[];
  theme: ThemeMode;
  onSelectCategory: (listId: string) => void;
  onAddFirstTask: () => void;
}

interface ThemeChartPalette {
  accent: string;
  accentMuted: string;
  secondaryBar: string;
  danger: string;
  warn: string;
  low: string;
  none: string;
  grid: string;
  tick: string;
}

const CHART_PALETTES: Record<ThemeMode, ThemeChartPalette> = {
  paper: {
    accent: '#1e5c43',
    accentMuted: '#99b8a9',
    secondaryBar: '#c8d6c7',
    danger: '#b4322b',
    warn: '#b87214',
    low: '#5a7d6c',
    none: '#b9c6ba',
    grid: '#e1e8e0',
    tick: '#5c7365',
  },
  swiss: {
    accent: '#b83b2a',
    accentMuted: '#dfa59c',
    secondaryBar: '#c9c9c2',
    danger: '#b83b2a',
    warn: '#b87214',
    low: '#52565e',
    none: '#c9c9c2',
    grid: '#e5e5e0',
    tick: '#5f646d',
  },
  night: {
    accent: '#5cb88e',
    accentMuted: '#2b5944',
    secondaryBar: '#34473f',
    danger: '#ef7c74',
    warn: '#e5b259',
    low: '#7aa692',
    none: '#34473f',
    grid: '#212e28',
    tick: '#82988d',
  },
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    payload?: { fullLabel?: string; name?: string; label?: string };
  }>;
  label?: string;
}

function MatteTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const heading =
    payload[0]?.payload?.fullLabel ||
    payload[0]?.payload?.name ||
    label ||
    payload[0]?.payload?.label ||
    '';

  return (
    <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-md">
      {heading && (
        <p className="mb-1 font-semibold text-[var(--text-primary)]">{heading}</p>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={`${entry.name ?? idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InsightsView({
  tasks,
  lists,
  theme,
  onSelectCategory,
  onAddFirstTask,
}: InsightsViewProps) {
  const palette = CHART_PALETTES[theme];
  const todayStr = getLocalDateString(0);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const active = total - completed;
    const overdue = tasks.filter(
      (t) => !t.completed && t.dueDate && t.dueDate < todayStr,
    ).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const sevenDaysAgoKey = getLocalDateString(-6);
    const completedThisWeek = tasks.filter(
      (t) => t.completed && t.completedAt && formatLocalDateKey(t.completedAt) >= sevenDaysAgoKey,
    ).length;

    return { total, completed, active, overdue, completionRate, completedThisWeek };
  }, [tasks, todayStr]);

  // Chart 1: Completed tasks per day over the last 7 days
  const weeklyCompletedData = useMemo(() => {
    const countByDate = new Map<string, number>();
    for (const task of tasks) {
      if (task.completed && task.completedAt) {
        const key = formatLocalDateKey(task.completedAt);
        countByDate.set(key, (countByDate.get(key) ?? 0) + 1);
      }
    }

    return Array.from({ length: 7 }, (_, i) => {
      const offset = i - 6;
      const { dateKey, label, fullLabel } = getShortDayLabel(offset);
      return {
        label,
        fullLabel,
        Completed: countByDate.get(dateKey) ?? 0,
      };
    });
  }, [tasks]);

  // Chart 2: Upcoming 7-day due workload (active tasks)
  const upcomingDueData = useMemo(() => {
    const countByDue = new Map<string, number>();
    for (const task of tasks) {
      if (!task.completed && task.dueDate) {
        countByDue.set(task.dueDate, (countByDue.get(task.dueDate) ?? 0) + 1);
      }
    }

    return Array.from({ length: 7 }, (_, i) => {
      const { dateKey, label, fullLabel } = getShortDayLabel(i);
      return {
        label,
        fullLabel,
        Due: countByDue.get(dateKey) ?? 0,
      };
    });
  }, [tasks]);

  // Chart 3: Tasks by category (active vs completed)
  const categoryData = useMemo(() => {
    return lists.map((list) => {
      let active = 0;
      let completed = 0;
      for (const task of tasks) {
        if (task.listId === list.id) {
          if (task.completed) completed += 1;
          else active += 1;
        }
      }
      return {
        id: list.id,
        name: list.name,
        Active: active,
        Completed: completed,
        total: active + completed,
      };
    });
  }, [lists, tasks]);

  // Chart 4: Active priority distribution
  const priorityData = useMemo(() => {
    const counts = { high: 0, medium: 0, low: 0, none: 0 };
    for (const task of tasks) {
      if (!task.completed) {
        counts[task.priority] += 1;
      }
    }
    const items = [
      { name: 'High priority', value: counts.high, color: palette.danger },
      { name: 'Medium priority', value: counts.medium, color: palette.warn },
      { name: 'Low priority', value: counts.low, color: palette.low },
      { name: 'No priority', value: counts.none, color: palette.none },
    ];
    return {
      all: items,
      nonZero: items.filter((i) => i.value > 0),
    };
  }, [tasks, palette]);

  if (tasks.length === 0) {
    return (
      <section className="paper-sheet rounded-lg px-6 py-16 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--accent)]">
          <BarChart3 className="h-5 w-5" />
        </div>
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          No activity to chart yet
        </h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--text-secondary)]">
          Add a few tasks and check them off to see your weekly momentum, workload, and category breakdown here.
        </p>
        <button
          type="button"
          onClick={onAddFirstTask}
          className="mt-5 rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          Add a task
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Flat Summary Strip (single elevation, hairline dividers) */}
      <section
        aria-label="Task summary"
        className="animate-view-enter stagger-1 paper-sheet grid grid-cols-2 divide-y divide-[var(--border-subtle)] rounded-lg sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        <div className="px-5 py-4 border-r border-[var(--border-subtle)] sm:border-r-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">Active tasks</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {stats.active}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Completed (7d)</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {stats.completedThisWeek}
          </p>
        </div>
        <div className="px-5 py-4 border-r border-[var(--border-subtle)] sm:border-r-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">Completion rate</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {stats.completionRate}%
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Overdue</p>
          <p
            className={`mt-1 font-display text-2xl font-semibold tabular-nums ${
              stats.overdue > 0 ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.overdue}
          </p>
        </div>
      </section>

      {/* Row 1: Weekly Completions & Upcoming 7-Day Workload */}
      <div className="animate-view-enter stagger-2 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="paper-sheet rounded-lg p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Completed this week
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tasks finished over the last 7 days
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyCompletedData}
                margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: palette.tick }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: palette.tick }}
                />
                <Tooltip content={<MatteTooltip />} cursor={{ fill: palette.grid, opacity: 0.4 }} />
                <Bar dataKey="Completed" fill={palette.accent} radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="paper-sheet rounded-lg p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Upcoming schedule
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Active tasks due over the next 7 days
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={upcomingDueData}
                margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: palette.tick }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: palette.tick }}
                />
                <Tooltip content={<MatteTooltip />} cursor={{ fill: palette.grid, opacity: 0.4 }} />
                <Bar dataKey="Due" fill={palette.accentMuted} radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Row 2: Tasks by Category & Active Priority Mix */}
      <div className="animate-view-enter stagger-3 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="paper-sheet rounded-lg p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Tasks by category
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Click a category below to open its tasks
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] shrink-0">
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: palette.accent }}
                  aria-hidden="true"
                />
                Active
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: palette.secondaryBar }}
                  aria-hidden="true"
                />
                Done
              </span>
            </div>
          </div>

          <div
            className="w-full"
            style={{ height: `${Math.max(190, categoryData.length * 42)}px` }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid horizontal={false} stroke={palette.grid} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: palette.tick }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={92}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: palette.tick }}
                />
                <Tooltip content={<MatteTooltip />} cursor={{ fill: palette.grid, opacity: 0.4 }} />
                <Bar
                  dataKey="Active"
                  stackId="a"
                  fill={palette.accent}
                  radius={[0, 0, 0, 0]}
                  barSize={18}
                  className="cursor-pointer"
                  onClick={(_entry, index) => {
                    const cat = categoryData[index];
                    if (cat) onSelectCategory(cat.id);
                  }}
                />
                <Bar
                  dataKey="Completed"
                  stackId="a"
                  fill={palette.secondaryBar}
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                  className="cursor-pointer"
                  onClick={(_entry, index) => {
                    const cat = categoryData[index];
                    if (cat) onSelectCategory(cat.id);
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Unboxed interactive category quick-jump list */}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-[var(--border-subtle)] pt-3 text-xs">
            {categoryData.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)] tabular-nums"
              >
                {cat.name} ({cat.Active})
              </button>
            ))}
          </div>
        </section>

        <section className="paper-sheet flex flex-col rounded-lg p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Priority breakdown
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Distribution across {stats.active} active {stats.active === 1 ? 'task' : 'tasks'}
            </p>
          </div>

          {priorityData.nonZero.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                All active tasks are finished
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Add new tasks to see how priorities are balanced.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 sm:flex-row">
              <div className="h-48 w-48 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityData.nonZero}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {priorityData.nonZero.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<MatteTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="w-full space-y-2.5 text-xs sm:flex-1">
                {priorityData.all.map((item) => {
                  const pct =
                    stats.active > 0 ? Math.round((item.value / stats.active) * 100) : 0;
                  return (
                    <li key={item.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {item.name}
                      </span>
                      <span className="font-mono text-[var(--text-primary)] tabular-nums">
                        {item.value}{' '}
                        <span className="text-[var(--text-muted)]">({pct}%)</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
