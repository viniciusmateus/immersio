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

/** Where a play starts: the beginning of a random phrase, so each session begins somewhere new. */
export function randomStart(marks: Mark[], rnd: () => number = Math.random): number {
  if (!marks.length) return 0;
  return marks[Math.min(marks.length - 1, Math.floor(rnd() * marks.length))].start;
}

export const marksUrl = (base: string, lang: string, unitId: string) => `${base}audio/${lang}/unit-${unitId}.json`;

/**
 * The unit track, versioned by its timings: when phrases are added or changed the timings change, so the URL does,
 * and a track kept in the cache (or downloaded for offline) is never played against newer timings.
 */
export function trackUrl(base: string, lang: string, unitId: string, marks: Mark[]): string {
  let h = 2166136261; // FNV-1a over the timings
  for (const ch of JSON.stringify(marks)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return `${base}audio/${lang}/unit-${unitId}.mp3?v=${h.toString(36)}`;
}

/** Everything the companion of a unit needs without a connection: the track, its timings, every picture. */
export function offlineUrls(unit: Unit, base: string, lang: string, marks: Mark[] = [], image = (id: string) => `${base}img/${lang}/${id}.jpg`): string[] {
  return [
    trackUrl(base, lang, unit.id, marks),
    marksUrl(base, lang, unit.id),
    ...unit.lessons.flatMap((l) => l.concepts.map((c) => image(c.id))),
  ];
}

/** Cache the service worker serves media from (see public/sw.js). */
export const MEDIA_CACHE = 'immersio-media';
