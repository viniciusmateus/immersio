import { imageUrl } from './course';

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

/** Pictures a screen shows. */
export function screenImages(s: { kind: string; target?: string; options?: string[]; items?: string[] } | undefined): string[] {
  if (!s) return [];
  if (s.kind === 'write' && (s as { stage?: string }).stage === 'hear') return [];
  return [...(s.items ?? []), ...(s.options ?? []), ...(s.target ? [s.target] : [])];
}
