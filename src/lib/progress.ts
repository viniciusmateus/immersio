import type { LessonMode, ScreenResult } from '../types';
import { profileKey } from './profiles';


export interface Run {
  results: (ScreenResult | null)[];
  updated: number;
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

export function loadRun(key: string, length: number): Run | null {
  const r = read()[key];
  return r && r.results.length === length ? r : null; // plan changed -> start over
}

export function saveRun(key: string, results: (ScreenResult | null)[]) {
  const s = read();
  s[key] = { results, updated: Date.now() };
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
