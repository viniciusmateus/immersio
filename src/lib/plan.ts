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
  const order = (items: string[]) => spaced(items, asked, near, (a, b) => shareNoun(byId.get(a)!, byId.get(b)!));

  if (mode === 'listen') {
    // Every phrase heard twice, each time a different exercise: hear -> picture, then hear -> written phrase.
    for (const t of order(shuffle(ids, rand))) ask({ kind: 'pick-image', target: t, options: options(t, [], ids), hideText: true });
    for (const t of order(shuffle(ids, rand))) ask({ kind: 'pick-text', target: t, options: options(t, [], ids), listen: true });
    return out;
  }
  if (mode === 'read') {
    for (const t of order(shuffle(ids, rand))) ask({ kind: 'pick-text', target: t, options: options(t, [], ids) });
    for (const t of order(shuffle(ids, rand))) ask({ kind: 'pick-image', target: t, options: options(t, [], ids), silent: true });
    return out;
  }
  if (mode === 'write') return writePlan(shuffle(ids, rand).slice(0, 8), rand, near); // 8 phrases x 4 stages = 32 screens
  if (mode === 'speak') {
    // First repeat after the native speaker, then say some of them again from the picture alone.
    for (const t of ids) ask({ kind: 'speak', target: t });
    for (const t of order(shuffle(ids, rand)).slice(0, 6)) ask({ kind: 'speak', target: t, free: true });
    return out;
  }

  /*
   * Main lesson: every phrase climbs a ladder, one question per step, never the same kind twice:
   * 1 recognise (hear -> picture), 2 read (picture -> phrase, or phrase -> picture in silence),
   * 3 produce (say it from the picture with no model; without a mic: write it from the picture).
   * Blocks of 4 new phrases: present 2 + 2, recognise each; then 2 earlier phrases climb one step.
   * At the end, every phrase climbs whatever steps it still has.
   */
  const blocks = chunk(ids, 4);
  if (blocks.length > 1 && blocks[blocks.length - 1].length === 1) blocks[blocks.length - 2].push(...blocks.pop()!);
  const seen: string[] = [];
  const level = new Map<string, number>();
  let reading = 0;
  const climb = (t: string) => {
    const n = (level.get(t) ?? 0) + 1;
    level.set(t, n);
    if (n === 1) return ask({ kind: 'pick-image', target: t, options: options(t, seen.slice(-4), seen) });
    if (n === 2)
      return reading++ % 2
        ? ask({ kind: 'pick-image', target: t, options: options(t, [], seen), silent: true })
        : ask({ kind: 'pick-text', target: t, options: options(t, [], seen) });
    return ask(speech ? { kind: 'speak', target: t, free: true } : { kind: 'write', target: t, stage: 'see' });
  };
  /** Earlier phrases climb while new ones come in: the oldest go first, so the lesson ends with fewer steps left. */
  const toClimb = (pool: string[]) => pool.filter((t) => (level.get(t) ?? 0) < 3).sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
  for (const block of blocks) {
    for (const pair of chunk(block, 2)) out.push({ kind: 'intro', items: pair });
    const earlier = [...seen];
    seen.push(...block);
    for (const t of order(shuffle(block, rand))) climb(t);
    for (const t of order(toClimb(earlier).slice(0, 4))) climb(t);
  }
  // The steps left, one at a time: never a phrase just asked, never two questions about the same thing in a row,
  // a different kind of exercise from the last one when possible, the phrase with the most steps left first.
  // A greedy pass can corner itself at the end (one phrase left with two steps): try a few tie-breaks, keep the best.
  const tail = (jitter: () => number) => {
    const lv = new Map(level);
    const seq = [...asked];
    let lastPick = [...out].reverse().find((x) => x.kind === 'pick-image' || x.kind === 'pick-text')?.target ?? '';
    let lastKind = '';
    /** Picture/phrase questions so far: a speaking turn in between doesn't make a repeat feel far away. */
    const picks = out.filter((x) => x.kind === 'pick-image' || x.kind === 'pick-text').map((x) => (x as { target: string }).target);
    let faults = 0;
    const order: string[] = [];
    const kindOf = (t: string) => ((lv.get(t) ?? 0) + 1 === 3 ? 'produce' : 'other');
    const cost = (t: string) => {
      const pick = kindOf(t) !== 'produce';
      return (seq.slice(-2).includes(t) || (pick && picks.slice(-2).includes(t)) ? 1000 : 0) + (near(seq[seq.length - 1] ?? '', t) || (pick && !!lastPick && shareNoun(byId.get(lastPick)!, byId.get(t)!)) ? 100 : 0);
    };
    for (let left = ids.filter((t) => (lv.get(t) ?? 0) < 3); left.length; left = ids.filter((t) => (lv.get(t) ?? 0) < 3)) {
      const score = (t: string) => cost(t) + (kindOf(t) === lastKind ? 10 : 0) - 30 * (3 - (lv.get(t) ?? 0)) + jitter();
      const t = left.map((x) => [x, score(x)] as const).sort((p, q) => p[1] - q[1])[0][0];
      faults += cost(t);
      lastKind = kindOf(t);
      if (lastKind !== 'produce') (lastPick = t), picks.push(t);
      lv.set(t, (lv.get(t) ?? 0) + 1);
      seq.push(t);
      order.push(t);
    }
    return { order, faults };
  };
  let best = tail(() => 0);
  for (let k = 0; k < 60 && best.faults; k++) {
    const next = tail(() => rand() * 40);
    if (next.faults < best.faults) best = next;
  }
  for (const t of best.order) climb(t);
  return out;
}

/**
 * Orders `items` (preferred order) so that, after the `before` sequence: the same phrase never comes back
 * within 3 questions, and phrases about the same thing ("un cane grande", "Il cane salta.") are not back to back.
 * Stays as close as it can to the preferred order; looks ahead so the last ones aren't left with no good place.
 * Rules are relaxed one by one only when a lesson leaves no choice.
 */
export function spaced(
  items: string[],
  before: string[],
  near: (a: string, b: string) => boolean,
  /** The closest kind of "near" (same noun): when the lesson is too alike to avoid every near pair, at least never these. */
  same: (a: string, b: string) => boolean = near,
): string[] {
  type Rule = (t: string, seq: string[]) => boolean;
  const rules: Rule[] = [
    (t, seq) => !seq.slice(-3).includes(t) && !seq.slice(-2).some((x) => near(x, t)),
    (t, seq) => !seq.slice(-3).includes(t) && !seq.slice(-1).some((x) => near(x, t)),
    (t, seq) => !seq.slice(-3).includes(t) && !seq.slice(-1).some((x) => same(x, t)),
    (t, seq) => !seq.slice(-2).includes(t) && !seq.slice(-1).some((x) => same(x, t)),
    (t, seq) => !seq.slice(-2).includes(t),
  ];
  for (const ok of rules) {
    let budget = 5000; // lessons have ~8 phrases: the search is tiny, the cap only guards against odd input
    const seq = [...before];
    const go = (left: string[]): string[] | null => {
      if (!left.length) return [];
      for (let i = 0; i < left.length && budget-- > 0; i++) {
        const t = left[i];
        if (left.indexOf(t) < i || !ok(t, seq)) continue; // same phrase twice in `left`: one try is enough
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
 * Writing practice: every phrase climbs fill -> see+hear -> see -> hear, but the phrases take turns
 * so the same one never comes back soon (no "un topo, un gatto, un topo, un gatto..." at the start or end):
 * a phrase returns only after most of the others have had a turn, phrases about the same thing are not
 * back to back, and the stages mix instead of running in blocks. Tries a few orders, keeps the most spread out.
 */
export function writePlan(ids: string[], rand: () => number, near: (a: string, b: string) => boolean = () => false): Screen[] {
  const S = WRITE_STAGES.length;
  const total = ids.length * S;
  const build = (jitter: () => number) => {
    const done = new Map<string, number>();
    const lastAt = new Map<string, number>();
    const out: WriteScreen[] = [];
    for (let step = 0; step < total; step++) {
      const left = ids.filter((t) => (done.get(t) ?? 0) < S);
      const low = Math.min(...left.map((t) => done.get(t) ?? 0));
      // nobody runs more than 2 stages ahead of the slowest: the end isn't left to one or two phrases
      const fair = left.filter((t) => (done.get(t) ?? 0) - low <= 1);
      const prev = out[out.length - 1];
      const score = (t: string) => {
        const gap = step - (lastAt.get(t) ?? -99);
        const stage = WRITE_STAGES[done.get(t) ?? 0];
        return 10 * Math.min(gap, 5) - 12 * ((done.get(t) ?? 0) - low) - (prev && near(prev.target, t) ? 40 : 0) - (prev?.stage === stage ? 4 : 0) + jitter();
      };
      const t = (fair.length ? fair : left).map((x) => [x, score(x)] as const).sort((a, b) => b[1] - a[1])[0][0];
      out.push({ kind: 'write', target: t, stage: WRITE_STAGES[done.get(t) ?? 0] });
      done.set(t, (done.get(t) ?? 0) + 1);
      lastAt.set(t, step);
    }
    return out;
  };
  /**
   * Better = no phrase back within 5 screens, then: no pair of phrases in the same order as before (each pass
   * feels different, not the same cycle 4 times), no near pairs back to back, the stages change often.
   */
  const quality = (plan: WriteScreen[]) => {
    const gaps = plan.map((s, i) => i - plan.slice(0, i).map((x) => x.target).lastIndexOf(s.target)).filter((g, i) => g <= i);
    const pairs = plan.slice(1).map((s, i) => `${plan[i].target}>${s.target}`);
    const repeats = pairs.length - new Set(pairs).size;
    const nears = plan.filter((s, i) => i > 0 && near(plan[i - 1].target, s.target)).length;
    const changes = plan.filter((s, i) => i > 0 && plan[i - 1].stage !== s.stage).length;
    return Math.min(5, ...gaps) * 1000 - gaps.filter((g) => g < 5).length * 100 - nears * 50 - repeats * 20 + changes * 3;
  };
  let best = build(() => 0);
  for (let k = 0; k < 80; k++) {
    const next = build(() => rand() * 30);
    if (quality(next) > quality(best)) best = next;
  }
  return best;
}

const chunk = <T,>(a: T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export const MODES: { id: LessonMode; label: string; hint: string; needsMic?: boolean }[] = [
  { id: 'main', label: 'Lição principal', hint: 'Ver, ouvir e falar' },
  { id: 'listen', label: 'Escutar', hint: 'Só áudio, sem texto' },
  { id: 'read', label: 'Ler', hint: 'Ligar frase e imagem' },
  { id: 'write', label: 'Escrita', hint: 'Completar, ver, ouvir e escrever' },
  { id: 'speak', label: 'Pronúncia', hint: 'Fale cada frase', needsMic: true },
];

/** The plan a lesson actually plays: built for the microphone it has (no mic: produce = write from the picture), never a speaking screen without one. */
export function lessonPlan(lessonId: string, concepts: Concept[], mode: LessonMode, speech: boolean, ctx: PlanContext = {}): Screen[] {
  const plan = buildPlan(lessonId, concepts, mode, speech, ctx);
  return speech ? plan : plan.filter((s) => s.kind !== 'speak');
}
