import type { LessonMode, Screen, ScreenResult } from '../types';
import { profileKey } from './profiles';
import { fits, planSig } from './runsig';

export { fits, planSig };


export interface Run {
  results: (ScreenResult | null)[];
  updated: number;
  ms?: number; // active time spent so far
  plan?: string; // planSig() of the plan it was played on
}
type Store = Record<string, Run>; // key: `${lessonId}:${mode}`

const read = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(profileKey('progress')) || '{}');
  } catch {
    return {};
  }
};

export const runKey = (lessonId: string, mode: LessonMode) => `${lessonId}:${mode}`;

export function loadRun(key: string, plan: Screen[]): Run | null {
  const r = read()[key];
  return r && fits(r, plan) ? r : null; // plan changed -> start over
}

export function saveRun(key: string, results: (ScreenResult | null)[], ms = 0, plan?: Screen[]) {
  const s = read();
  s[key] = { results, updated: Date.now(), ms, plan: plan && planSig(plan) };
  localStorage.setItem(profileKey('progress'), JSON.stringify(s));
}

export function clearRun(key: string) {
  const s = read();
  delete s[key];
  localStorage.setItem(profileKey('progress'), JSON.stringify(s));
}

export function summary(key: string) {
  const r = read()[key];
  if (!r) return { pct: 0, correct: 0, wrong: 0, started: false, done: false };
  const done = r.results.filter(Boolean).length;
  const correct = r.results.reduce((n, x) => n + (x && !x.skipped && x.wrong === 0 ? 1 : 0), 0);
  const wrong = r.results.reduce((n, x) => n + (x && (x.wrong > 0 || x.skipped) ? 1 : 0), 0);
  return { pct: Math.round((done / r.results.length) * 100), correct, wrong, started: done > 0, done: done === r.results.length };
}

/* ---------- attempts: one entry per finished run, kept even when the lesson is redone ---------- */

export interface Attempt { at: number; pct: number; wrong: number; ms: number }
const HISTORY = 'history';
const readHistory = (): Record<string, Attempt[]> => {
  try {
    return JSON.parse(localStorage.getItem(profileKey(HISTORY)) || '{}');
  } catch {
    return {};
  }
};

export const attempts = (lessonId: string, mode: LessonMode): Attempt[] => readHistory()[runKey(lessonId, mode)] ?? [];

/** Records a finished run. `graded` excludes intro screens. */
export function addAttempt(lessonId: string, mode: LessonMode, results: (ScreenResult | null)[], graded: boolean[], ms: number) {
  const rs = results.filter((r, i) => r && graded[i]) as ScreenResult[];
  const ok = rs.filter((r) => !r.skipped && r.wrong === 0).length;
  const h = readHistory();
  const k = runKey(lessonId, mode);
  h[k] = [...(h[k] ?? []), { at: Date.now(), pct: Math.round((ok / Math.max(1, rs.length)) * 100), wrong: rs.length - ok, ms }].slice(-20);
  localStorage.setItem(profileKey(HISTORY), JSON.stringify(h));
}

/** Erases this learner's progress and attempt history (settings and profile stay). */
export function resetProgress() {
  localStorage.removeItem(profileKey('progress'));
  localStorage.removeItem(profileKey(HISTORY));
}

/** Steps finished since midnight, across every lesson: progress toward the daily goal. */
export function doneToday(): number {
  const start = new Date().setHours(0, 0, 0, 0);
  return Object.values(readHistory()).reduce((n, list) => n + list.filter((a) => a.at >= start).length, 0);
}
