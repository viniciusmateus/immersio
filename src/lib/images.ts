import { imageUrl } from './course';
import type { Screen } from '../types';

/** Decoded pictures, kept so the browser doesn't drop them: a screen shows up with its photos already there. */
const cache = new Map<string, Promise<void>>();
const decoded = new Set<string>();
export const isDecoded = (id: string) => decoded.has(id);

export function loadImage(id: string): Promise<void> {
  let p = cache.get(id);
  if (!p) {
    const img = new Image();
    img.src = imageUrl(id);
    p = img.decode().catch(() => {}).then(() => void decoded.add(id)); // a broken photo must not block the lesson
    cache.set(id, p);
  }
  return p;
}

/** Resolves when all are ready, or after `max` ms at most (slow network: go on and let them fade in). */
export function imagesReady(ids: string[], max = 2500): Promise<void> {
  return Promise.race([Promise.all(ids.map(loadImage)).then(() => {}), new Promise<void>((r) => setTimeout(r, max))]);
}

export function screenImages(s: Screen | undefined): string[] {
  if (!s || (s.kind === 'write' && s.stage === 'hear')) return [];
  return [...('items' in s ? s.items : []), ...('options' in s ? s.options : []), ...('target' in s ? [s.target] : [])];
}
