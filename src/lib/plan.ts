import type { Concept, LessonMode, Screen, WriteScreen, WriteStage } from '../types';
import { conflictRule, shareNoun, type Conflict } from './similar.ts';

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

/** What a plan needs besides the lesson's own concepts. */
export interface PlanContext {
  /** True when two concepts must never be options of the same question (one picture could fit both). */
  conflicts?: Conflict;
  /** Distractors to borrow when the lesson alone has fewer than 3 that fit: nearest lessons first. */
  reserve?: Concept[];
}

/**
 * Builds the screens of one lesson. Main mode follows the immersion pattern:
 * blocks of 4: introduce 2 + 2 pictures -> repeat them -> pick EACH of the 4; then a review of the least practised.
 * Every question has 4 options, none of which could also fit the picture or phrase asked.
 */
export function buildPlan(lessonId: string, concepts: Concept[], mode: LessonMode, speech: boolean, ctx: PlanContext = {}): Screen[] {
  return spreadAnswers(planScreens(lessonId, concepts, mode, speech, ctx), rng(`${lessonId}:${mode}:pos`));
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

function planScreens(lessonId: string, concepts: Concept[], mode: LessonMode, speech: boolean, ctx: PlanContext): Screen[] {
  const rand = rng(`${lessonId}:${mode}`);
  const ids = concepts.map((c) => c.id);
  const byId = new Map([...(ctx.reserve ?? []), ...concepts].map((c) => [c.id, c]));
  const conflicts = ctx.conflicts ?? conflictRule();
  const clash = (a: string, b: string) => conflicts(byId.get(a)!, byId.get(b)!);
  const near = (a: string, b: string) => clash(a, b) || shareNoun(byId.get(a)!, byId.get(b)!);
  const reserve = (ctx.reserve ?? []).map((c) => c.id).filter((id) => !ids.includes(id));

  /**
   * Target + 3 distractors, never one that could also fit. Taken from the first group that has them:
   * `first` (the block just taught) -> concepts already seen -> the rest of the lesson -> borrowed ones.
   */
  const options = (t: string, first: string[], seen: string[]): string[] => {
    const picked: string[] = [];
    for (const tier of [shuffle(first, rand), shuffle(seen, rand), shuffle(ids, rand), reserve])
      for (const id of tier) if (picked.length < 3 && id !== t && !picked.includes(id) && !clash(t, id)) picked.push(id);
    return shuffle([t, ...picked], rand);
  };

  /** Questions asked so far, to keep repeats apart. */
  const asked: string[] = [];
  const out: Screen[] = [];
  const ask = (s: Screen & { target: string }) => (out.push(s), asked.push(s.target));
  /** Puts `items` in an order where nothing comes back too soon (see `spaced`) after what was already asked. */
  const order = (items: string[]) => spaced(items, asked, near);

  if (mode === 'listen') {
    // Two rounds: every phrase once, then every phrase once more, in another order.
    for (let round = 0; round < 2; round++) for (const t of order(shuffle(ids, rand))) ask({ kind: 'pick-image', target: t, options: options(t, [], ids), hideText: true });
    return out;
  }
  if (mode === 'read') {
    for (const t of order(shuffle(ids, rand))) ask({ kind: 'pick-text', target: t, options: options(t, [], ids) });
    for (const t of order(shuffle(ids, rand))) ask({ kind: 'pick-image', target: t, options: options(t, [], ids), silent: true });
    return out;
  }
  if (mode === 'write') return writePlan(shuffle(ids, rand).slice(0, 8), rand); // 8 phrases x 4 stages = 32 screens
  if (mode === 'speak') {
    for (const t of ids) ask({ kind: 'speak', target: t });
    for (const t of order(shuffle(ids, rand)).slice(0, 6)) ask({ kind: 'speak', target: t });
    return out;
  }

  // Blocks of up to 4 new concepts: present them 2 by 2, repeat them, then quiz EVERY one of the block.
  const blocks = chunk(ids, 4);
  if (blocks.length > 1 && blocks[blocks.length - 1].length === 1) blocks[blocks.length - 2].push(...blocks.pop()!);
  const seen: string[] = [];
  /** How often each concept was asked, and when last: the review goes to the least practised. */
  const times = (id: string) => asked.filter((x) => x === id).length;
  const lastAsked = (id: string) => asked.lastIndexOf(id);
  const leastPractised = (pool: string[]) => [...pool].sort((a, b) => times(a) - times(b) || lastAsked(a) - lastAsked(b));
  for (const block of blocks) {
    for (const pair of chunk(block, 2)) {
      out.push({ kind: 'intro', items: pair });
      if (speech) for (const t of pair) out.push({ kind: 'speak', target: t });
    }
    const earlier = [...seen];
    seen.push(...block);
    for (const t of order(shuffle(block, rand))) ask({ kind: 'pick-image', target: t, options: options(t, block, seen) });
    // Bring back the 2 earlier concepts that went longest without a question, so earlier blocks aren't forgotten.
    for (const t of order(leastPractised(earlier).slice(0, 2))) ask({ kind: 'pick-image', target: t, options: options(t, [], seen) });
  }
  // Review, least practised first: listening without text, reading, writing, speaking.
  for (const t of order(leastPractised(ids).slice(0, 4))) ask({ kind: 'pick-image', target: t, options: options(t, [], ids), hideText: true });
  for (const t of order(leastPractised(ids).slice(0, 4))) ask({ kind: 'pick-text', target: t, options: options(t, [], ids) });
  for (const t of order(leastPractised(ids).slice(0, 2))) ask({ kind: 'write', target: t, stage: 'fill' });
  if (speech) for (const t of order(leastPractised(ids).slice(0, 3))) ask({ kind: 'speak', target: t });
  return out;
}

/**
 * Orders `items` (preferred order) so that, after the `before` sequence: the same phrase never comes back
 * within 3 questions, and phrases about the same thing ("un cane grande", "Il cane salta.") are not back to back.
 * Stays as close as it can to the preferred order; looks ahead so the last ones aren't left with no good place.
 * Rules are relaxed one by one only when a lesson leaves no choice.
 */
export function spaced(items: string[], before: string[], near: (a: string, b: string) => boolean): string[] {
  type Rule = (t: string, seq: string[]) => boolean;
  const rules: Rule[] = [
    (t, seq) => !seq.slice(-3).includes(t) && !seq.slice(-2).some((x) => near(x, t)),
    (t, seq) => !seq.slice(-3).includes(t) && !seq.slice(-1).some((x) => near(x, t)),
    (t, seq) => !seq.slice(-2).includes(t),
  ];
  for (const ok of rules) {
    let budget = 5000; // lessons have ~8 phrases: the search is tiny, the cap only guards against odd input
    const seq = [...before];
    const go = (left: string[]): string[] | null => {
      if (!left.length) return [];
      for (let i = 0; i < left.length && budget-- > 0; i++) {
        const t = left[i];
        if (!ok(t, seq)) continue;
        seq.push(t);
        const rest = go([...left.slice(0, i), ...left.slice(i + 1)]);
        seq.pop();
        if (rest) return [t, ...rest];
      }
      return null;
    };
    const found = go(items);
    if (found) return found;
  }
  return items;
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
