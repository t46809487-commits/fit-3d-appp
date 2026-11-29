import type { SessionItem } from '../data/wrestlingPrograms';
import { itemWorkSeconds } from '../data/wrestlingPrograms';

// ---------------------------------------------------------------------------
// The workout runner as a small state machine, written as pure functions so the timer logic
// can be tested without a screen. ready -> work -> rest -> work ... -> done
// ---------------------------------------------------------------------------

export type Phase = 'ready' | 'work' | 'rest' | 'done';

export interface SessionState {
  phase: Phase;
  /** index of the current exercise */
  i: number;
  /** current set (1-based) */
  set: number;
  /** seconds left in the current phase */
  left: number;
  /** total seconds the person has trained (work + rest, not while paused) */
  elapsed: number;
  completed: string[];
  skipped: string[];
  /** where to go when a rest ends */
  next?: { i: number; set: number };
}

export const READY_SECONDS = 5;

export function initSession(items: SessionItem[]): SessionState {
  return { phase: items.length ? 'ready' : 'done', i: 0, set: 1, left: READY_SECONDS, elapsed: 0, completed: [], skipped: [] };
}

const startWork = (s: SessionState, items: SessionItem[], i: number, set: number): SessionState => ({
  ...s, phase: 'work', i, set, left: itemWorkSeconds(items[i]), next: undefined,
});

/** End of the current phase (timer reached 0, or the user pressed "done / skip"). */
export function advance(s: SessionState, items: SessionItem[]): SessionState {
  if (s.phase === 'done') return s;
  if (s.phase === 'ready') return startWork(s, items, 0, 1);

  if (s.phase === 'rest') {
    const n = s.next ?? { i: s.i, set: s.set };
    return startWork(s, items, n.i, n.set);
  }

  // phase === 'work': a set is finished
  const item = items[s.i];
  if (s.set < item.sets) {
    const target = { i: s.i, set: s.set + 1 };
    return item.rest > 0
      ? { ...s, phase: 'rest', left: item.rest, next: target }
      : startWork(s, items, target.i, target.set);
  }
  // exercise finished
  const completed = s.completed.includes(item.exercise.id) ? s.completed : [...s.completed, item.exercise.id];
  const done = { ...s, completed, skipped: s.skipped.filter((x) => x !== item.exercise.id) };
  if (s.i >= items.length - 1) return { ...done, phase: 'done', left: 0, next: undefined };
  const target = { i: s.i + 1, set: 1 };
  return item.rest > 0
    ? { ...done, phase: 'rest', left: item.rest, next: target }
    : startWork(done, items, target.i, target.set);
}

/** One second passes (call only while running, not paused). */
export function tick(s: SessionState, items: SessionItem[]): SessionState {
  if (s.phase === 'done') return s;
  const t = { ...s, left: s.left - 1, elapsed: s.phase === 'ready' ? s.elapsed : s.elapsed + 1 };
  return t.left <= 0 ? advance(t, items) : t;
}

/** +N seconds on the current timer (rest or work) */
export const addTime = (s: SessionState, n: number): SessionState =>
  s.phase === 'done' ? s : { ...s, left: Math.max(1, s.left + n) };

/** Leave the current exercise without finishing it. */
export function skipExercise(s: SessionState, items: SessionItem[]): SessionState {
  if (s.phase === 'done') return s;
  const id = items[s.i].exercise.id;
  const skipped = s.completed.includes(id) || s.skipped.includes(id) ? s.skipped : [...s.skipped, id];
  const base = { ...s, skipped, next: undefined };
  if (s.i >= items.length - 1) return { ...base, phase: 'done', left: 0 };
  return startWork(base, items, s.i + 1, 1);
}

/** Go back to the start of the previous exercise. */
export function previousExercise(s: SessionState, items: SessionItem[]): SessionState {
  if (s.phase === 'done' || s.i === 0) return s;
  return startWork({ ...s, next: undefined }, items, s.i - 1, 1);
}

/** The checkbox next to an exercise: manual complete / un-complete. */
export function toggleCompleted(s: SessionState, id: string): SessionState {
  const has = s.completed.includes(id);
  return {
    ...s,
    completed: has ? s.completed.filter((x) => x !== id) : [...s.completed, id],
    skipped: s.skipped.filter((x) => x !== id),
  };
}

export const finishNow = (s: SessionState): SessionState => ({ ...s, phase: 'done', left: 0, next: undefined });

/** Which exercise's demonstration to show (during a rest: the one coming next). */
export function displayIndex(s: SessionState): number {
  return s.phase === 'rest' && s.next ? s.next.i : s.i;
}
