import { useCallback, useEffect, useMemo, useState } from 'react';
import type { WLevel } from '../data/wrestlingExercises';

// ---------------------------------------------------------------------------
// Wrestling progress, saved on this device (localStorage) separately for every logged-in user.
// The data is small and plain JSON, so it can be moved to the app database later without
// changing the screens: only load() and save() below touch storage.
// ---------------------------------------------------------------------------

export interface WSessionLog {
  id: string;
  /** local day, YYYY-MM-DD */
  dayKey: string;
  finishedAt: string;
  title: string;
  level: WLevel;
  programId?: string;
  week?: number;
  seconds: number;
  plannedIds: string[];
  completedIds: string[];
  kcal: number;
}

export interface WState {
  v: 1;
  level: WLevel;
  week: number;
  startedOn: string;
  favourites: string[];
  /** how many times each exercise was completed */
  counts: Record<string, number>;
  /** day -> exercises ticked off (checklist) */
  checks: Record<string, string[]>;
  history: WSessionLog[];
}

const PREFIX = 'fit3d.wrestling.v1.';
const MAX_HISTORY = 300;

export const dayKeyOf = (d: Date = new Date()): string => {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export const defaultState = (): WState => ({
  v: 1, level: 'Beginner', week: 1, startedOn: dayKeyOf(), favourites: [], counts: {}, checks: {}, history: [],
});

/** Makes sure whatever was stored has the right shape. */
export function sanitize(raw: unknown): WState {
  const d = defaultState();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<WState>;
  const levels: WLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
  return {
    v: 1,
    level: levels.includes(r.level as WLevel) ? (r.level as WLevel) : d.level,
    week: typeof r.week === 'number' && r.week >= 1 && r.week <= 4 ? Math.round(r.week) : 1,
    startedOn: typeof r.startedOn === 'string' ? r.startedOn : d.startedOn,
    favourites: Array.isArray(r.favourites) ? r.favourites.filter((x) => typeof x === 'string') : [],
    counts: r.counts && typeof r.counts === 'object' ? (r.counts as Record<string, number>) : {},
    checks: r.checks && typeof r.checks === 'object' ? (r.checks as Record<string, string[]>) : {},
    history: Array.isArray(r.history) ? (r.history as WSessionLog[]).slice(0, MAX_HISTORY) : [],
  };
}

export function load(userKey: string): WState {
  try {
    const txt = localStorage.getItem(PREFIX + userKey);
    return txt ? sanitize(JSON.parse(txt)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function save(userKey: string, state: WState): boolean {
  try {
    localStorage.setItem(PREFIX + userKey, JSON.stringify(state));
    return true;
  } catch {
    return false; // storage full or blocked: the app keeps working in memory
  }
}

// ------------------------------------------------------------------ pure helpers (tested)

export const totalCompleted = (s: WState): number =>
  Object.values(s.counts).reduce((a, n) => a + (Number(n) || 0), 0);

export const distinctCompleted = (s: WState): number =>
  Object.values(s.counts).filter((n) => Number(n) > 0).length;

export const totalSeconds = (s: WState): number => s.history.reduce((a, h) => a + h.seconds, 0);

/** Monday of the week that contains `d` */
export function mondayOf(d: Date = new Date()): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (x.getDay() + 6) % 7; // Mon = 0
  x.setDate(x.getDate() - wd);
  return x;
}

export function weekDays(d: Date = new Date()): Array<{ key: string; weekday: number; date: Date }> {
  const mon = mondayOf(d);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(mon);
    day.setDate(mon.getDate() + i);
    return { key: dayKeyOf(day), weekday: i, date: day };
  });
}

/** seconds trained on each day of the current week */
export function weekSeconds(s: WState, d: Date = new Date()): number[] {
  const days = weekDays(d);
  return days.map((day) => s.history.filter((h) => h.dayKey === day.key).reduce((a, h) => a + h.seconds, 0));
}

/** consecutive days (ending today or yesterday) with at least one finished session */
export function streak(s: WState, today: Date = new Date()): number {
  const done = new Set(s.history.filter((h) => h.completedIds.length > 0).map((h) => h.dayKey));
  const cur = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!done.has(dayKeyOf(cur))) cur.setDate(cur.getDate() - 1);
  let n = 0;
  while (done.has(dayKeyOf(cur))) { n++; cur.setDate(cur.getDate() - 1); }
  return n;
}

export function applySession(s: WState, log: WSessionLog): WState {
  const counts = { ...s.counts };
  log.completedIds.forEach((id) => { counts[id] = (counts[id] ?? 0) + 1; });
  return { ...s, counts, history: [log, ...s.history].slice(0, MAX_HISTORY) };
}

// ------------------------------------------------------------------ React hook

export function useWrestlingStore(userKey: string) {
  const [state, setState] = useState<WState>(() => load(userKey));

  // another user logged in: load their data
  useEffect(() => { setState(load(userKey)); }, [userKey]);

  const update = useCallback((fn: (s: WState) => WState) => {
    setState((prev) => {
      const next = fn(prev);
      save(userKey, next);
      return next;
    });
  }, [userKey]);

  return useMemo(() => ({
    state,
    setLevel: (level: WLevel) => update((s) => ({ ...s, level, week: 1, startedOn: dayKeyOf() })),
    setWeek: (week: number) => update((s) => ({ ...s, week: Math.max(1, Math.min(4, week)) })),
    toggleFavourite: (id: string) => update((s) => ({
      ...s, favourites: s.favourites.includes(id) ? s.favourites.filter((x) => x !== id) : [...s.favourites, id],
    })),
    toggleCheck: (id: string, key: string = dayKeyOf()) => update((s) => {
      const cur = s.checks[key] ?? [];
      const nextList = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      const counts = { ...s.counts };
      // a manual tick counts as one completion; un-ticking takes it back
      counts[id] = Math.max(0, (counts[id] ?? 0) + (cur.includes(id) ? -1 : 1));
      return { ...s, checks: { ...s.checks, [key]: nextList }, counts };
    }),
    logSession: (log: WSessionLog) => update((s) => applySession(s, log)),
    reset: () => update(() => defaultState()),
  }), [state, update]);
}
