/** Pure text-matching used to grade spoken answers. No DOM, so it's unit-testable in Node. */

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // accents: recognizers are inconsistent with them
    .replace(/['’]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

export const similarity = (a: string, b: string) => {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
};

export interface WordMark { word: string; ok: boolean }
export interface Grade { score: number; heard: string; words: WordMark[]; pass: boolean }

export const PASS = 0.75;

/** Grades the best of the recognizer's alternatives against the target phrase. */
export function grade(target: string, alternatives: string[]): Grade {
  const shown = target.replace(/[.!?¡¿]/g, '').split(/\s+/).filter(Boolean);
  const tNorm = normalize(target);
  let best = { score: 0, heard: '' };
  for (const alt of alternatives) {
    const s = similarity(tNorm, normalize(alt));
    if (s > best.score) best = { score: s, heard: alt };
  }
  const heardWords = normalize(best.heard).split(' ').filter(Boolean);
  const words = shown.map((w) => {
    const parts = normalize(w).split(' '); // "L'uomo" -> ["l", "uomo"]
    const ok = parts.every((p) => heardWords.some((h) => similarity(p, h) >= (p.length <= 2 ? 1 : 0.7)));
    return { word: w, ok };
  });
  return { score: best.score, heard: best.heard, words, pass: best.score >= PASS };
}
