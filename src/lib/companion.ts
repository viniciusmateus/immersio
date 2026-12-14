/** Audio companion: pure helpers (no DOM, no Vite), unit-testable in Node. */
import type { Unit } from '../types.ts';

export interface Mark { id: string; start: number }

/** Index of the phrase playing at `t` seconds (the last one that has started), -1 if none. */
export function markAt(marks: Mark[], t: number): number {
  let lo = 0, hi = marks.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (marks[mid].start <= t) (found = mid), (lo = mid + 1);
    else hi = mid - 1;
  }
  return found;
}

/** Everything the companion of a unit needs without a connection: the track, its timings, every picture. */
export function offlineUrls(unit: Unit, base: string, lang: string): string[] {
  return [
    `${base}audio/${lang}/unit-${unit.id}.mp3`,
    `${base}audio/${lang}/unit-${unit.id}.json`,
    ...unit.lessons.flatMap((l) => l.concepts.map((c) => `${base}img/${lang}/${c.id}.jpg`)),
  ];
}

/** Cache the service worker serves media from (see public/sw.js). */
export const MEDIA_CACHE = 'immersio-media';
