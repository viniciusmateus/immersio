import type { Concept, LessonMode, Screen } from '../types';

/** Small seeded RNG so a lesson's order is stable between reloads (progress keeps its meaning). */
export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Target + distractors. Prefers concepts already seen; tops up with unseen ones (learners solve those by elimination). */
function options(target: string, seen: string[], all: string[], n: number, rand: () => number): string[] {
  const pool = shuffle(seen.filter((id) => id !== target), rand);
  const extra = shuffle(all.filter((id) => id !== target && !seen.includes(id)), rand);
  const picked = [...pool, ...extra].slice(0, n - 1);
  return shuffle([target, ...picked], rand);
}

/**
 * Builds the screens of one lesson. Main mode follows the immersion pattern:
 * introduce 2 new pictures -> repeat them -> pick each among known ones; then a mixed review.
 */
export function buildPlan(lessonId: string, concepts: Concept[], mode: LessonMode, speech: boolean): Screen[] {
  const rand = rng(`${lessonId}:${mode}`);
  const ids = concepts.map((c) => c.id);
  const out: Screen[] = [];

  if (mode === 'listen') {
    for (const t of shuffle([...ids, ...ids], rand)) out.push({ kind: 'pick-image', target: t, options: options(t, ids, ids, 4, rand), hideText: true });
    return out;
  }
  if (mode === 'read') {
    for (const t of shuffle(ids, rand)) out.push({ kind: 'pick-text', target: t, options: options(t, ids, ids, 4, rand) });
    for (const t of shuffle(ids, rand)) out.push({ kind: 'pick-image', target: t, options: options(t, ids, ids, 4, rand) });
    return out;
  }
  if (mode === 'speak') {
    for (const t of ids) out.push({ kind: 'speak', target: t });
    for (const t of shuffle(ids, rand).slice(0, 6)) out.push({ kind: 'speak', target: t });
    return out;
  }

  const seen: string[] = [];
  for (let i = 0; i < ids.length; i += 2) {
    const group = ids.slice(i, i + 2);
    seen.push(...group);
    out.push({ kind: 'intro', items: group });
    if (speech) for (const t of group) out.push({ kind: 'speak', target: t });
    for (const t of shuffle(group, rand)) {
      out.push({ kind: 'pick-image', target: t, options: options(t, seen, seen, Math.min(4, Math.max(2, seen.length)), rand) });
    }
  }
  // Mixed review: listening without text, reading, speaking.
  const review = shuffle(ids, rand);
  review.slice(0, 4).forEach((t) => out.push({ kind: 'pick-image', target: t, options: options(t, ids, ids, 4, rand), hideText: true }));
  review.slice(4, 8).forEach((t) => out.push({ kind: 'pick-text', target: t, options: options(t, ids, ids, 4, rand) }));
  if (speech) shuffle(ids, rand).slice(0, 3).forEach((t) => out.push({ kind: 'speak', target: t }));
  return out;
}

export const MODES: { id: LessonMode; label: string; hint: string; needsMic?: boolean }[] = [
  { id: 'main', label: 'Lição principal', hint: 'Ver, ouvir e falar' },
  { id: 'listen', label: 'Escutar', hint: 'Só áudio, sem texto' },
  { id: 'read', label: 'Ler', hint: 'Ligar frase e imagem' },
  { id: 'speak', label: 'Pronúncia', hint: 'Fale cada frase', needsMic: true },
];
