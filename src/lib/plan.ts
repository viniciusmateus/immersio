import type { Concept, LessonMode, Screen, WriteScreen, WriteStage } from '../types';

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
 * blocks of 4: introduce 2 + 2 pictures -> repeat them -> pick EACH of the 4; then a mixed review.
 */
export function buildPlan(lessonId: string, concepts: Concept[], mode: LessonMode, speech: boolean): Screen[] {
  return spreadAnswers(planScreens(lessonId, concepts, mode, speech), rng(`${lessonId}:${mode}:pos`));
}

/**
 * Moves each right answer to a position drawn from a shuffled bag (all positions once before any repeats),
 * never the same as the previous screen's: no "it's always the second one".
 */
export function spreadAnswers(screens: Screen[], rand: () => number): Screen[] {
  const bags = new Map<number, number[]>();
  const last = new Map<number, number>();
  return screens.map((s) => {
    if (!('options' in s) || s.options.length < 2) return s;
    const n = s.options.length;
    let bag = bags.get(n) ?? [];
    if (!bag.length) bag = shuffle([...Array(n).keys()], rand);
    let k = bag.findIndex((p) => p !== last.get(n));
    if (k < 0) k = 0;
    const pos = bag.splice(k, 1)[0];
    bags.set(n, bag);
    last.set(n, pos);
    const rest = s.options.filter((o) => o !== s.target);
    return { ...s, options: [...rest.slice(0, pos), s.target, ...rest.slice(pos)] };
  });
}

function planScreens(lessonId: string, concepts: Concept[], mode: LessonMode, speech: boolean): Screen[] {
  const rand = rng(`${lessonId}:${mode}`);
  const ids = concepts.map((c) => c.id);
  const out: Screen[] = [];

  if (mode === 'listen') {
    for (const t of shuffle([...ids, ...ids], rand)) out.push({ kind: 'pick-image', target: t, options: options(t, ids, ids, 4, rand), hideText: true });
    return out;
  }
  if (mode === 'read') {
    for (const t of shuffle(ids, rand)) out.push({ kind: 'pick-text', target: t, options: options(t, ids, ids, 4, rand) });
    for (const t of shuffle(ids, rand)) out.push({ kind: 'pick-image', target: t, options: options(t, ids, ids, 4, rand), silent: true });
    return out;
  }
  if (mode === 'write') return writePlan(shuffle(ids, rand).slice(0, 8), rand); // 8 phrases x 4 stages = 32 screens
  if (mode === 'speak') {
    for (const t of ids) out.push({ kind: 'speak', target: t });
    for (const t of shuffle(ids, rand).slice(0, 6)) out.push({ kind: 'speak', target: t });
    return out;
  }

  // Blocks of up to 4 new concepts: present them 2 by 2, repeat them, then quiz EVERY one of the block.
  const blocks = chunk(ids, 4);
  if (blocks.length > 1 && blocks[blocks.length - 1].length === 1) blocks[blocks.length - 2].push(...blocks.pop()!);
  const seen: string[] = [];
  for (const block of blocks) {
    for (const pair of chunk(block, 2)) {
      out.push({ kind: 'intro', items: pair });
      if (speech) for (const t of pair) out.push({ kind: 'speak', target: t });
    }
    const earlier = [...seen];
    seen.push(...block);
    for (const t of shuffle(block, rand)) {
      out.push({ kind: 'pick-image', target: t, options: block.length >= 2 ? shuffle(block.slice(0, 4), rand) : options(t, seen, seen, Math.min(4, seen.length), rand) });
    }
    // Mix in what came before, so earlier blocks aren't forgotten.
    for (const t of shuffle(earlier, rand).slice(0, 2)) out.push({ kind: 'pick-image', target: t, options: options(t, seen, seen, 4, rand) });
  }
  // Mixed review: listening without text, reading, writing, speaking.
  const review = shuffle(ids, rand);
  review.slice(0, 4).forEach((t) => out.push({ kind: 'pick-image', target: t, options: options(t, ids, ids, 4, rand), hideText: true }));
  review.slice(4, 8).forEach((t) => out.push({ kind: 'pick-text', target: t, options: options(t, ids, ids, 4, rand) }));
  shuffle(ids, rand).slice(0, 2).forEach((t) => out.push({ kind: 'write', target: t, stage: 'fill' }));
  if (speech) shuffle(ids, rand).slice(0, 3).forEach((t) => out.push({ kind: 'speak', target: t }));
  return out;
}

export const WRITE_STAGES: WriteStage[] = ['fill', 'see-hear', 'see', 'hear'];

/**
 * Writing practice as a "staircase": in round r, concept i does stage r - i. Every concept climbs
 * fill -> see+hear -> see -> hear, and each round mixes different concepts at different stages.
 */
export function writePlan(ids: string[], rand: () => number): Screen[] {
  const order = shuffle(ids, rand);
  const S = WRITE_STAGES.length;
  const rounds: WriteScreen[][] = [];
  for (let r = 0; r < order.length + S - 1; r++) {
    const round: WriteScreen[] = [];
    for (let i = 0; i < order.length; i++) {
      const s = r - i;
      if (s >= 0 && s < S) round.push({ kind: 'write', target: order[i], stage: WRITE_STAGES[s] });
    }
    rounds.push(shuffle(round, rand));
  }
  // Take them in staircase order, but never the same phrase twice in a row (stage order per phrase is kept).
  const pending = rounds.flat();
  const done = new Map<string, number>();
  const out: Screen[] = [];
  let last = '';
  while (pending.length) {
    const ready = (w: WriteScreen) => WRITE_STAGES.indexOf(w.stage) === (done.get(w.target) ?? 0);
    // Staircase order first; but if one phrase holds more than half of what's left, take it now
    // (otherwise it ends up alone at the end, repeated back to back).
    const left = (t: string) => S - (done.get(t) ?? 0);
    const urgent = pending.find((w) => ready(w) && w.target !== last && left(w.target) * 2 > pending.length);
    let i = urgent ? pending.indexOf(urgent) : pending.findIndex((w) => ready(w) && w.target !== last);
    if (i < 0) i = pending.findIndex(ready);
    const [w] = pending.splice(i, 1);
    done.set(w.target, (done.get(w.target) ?? 0) + 1);
    out.push(w);
    last = w.target;
  }
  return out;
}

const chunk = <T,>(a: T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export const MODES: { id: LessonMode; label: string; hint: string; needsMic?: boolean }[] = [
  { id: 'main', label: 'Lição principal', hint: 'Ver, ouvir e falar' },
  { id: 'listen', label: 'Escutar', hint: 'Só áudio, sem texto' },
  { id: 'read', label: 'Ler', hint: 'Ligar frase e imagem' },
  { id: 'write', label: 'Escrita', hint: 'Completar, ver, ouvir e escrever' },
  { id: 'speak', label: 'Pronúncia', hint: 'Fale cada frase', needsMic: true },
];
