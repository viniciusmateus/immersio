import type { Concept } from '../types';

/**
 * When can two phrases NOT be options of the same question? When one picture could fit both:
 * "un fiore" vs "un fiore giallo" (the yellow flower is also "a flower"), "un uomo" vs "L'uomo beve".
 *
 * Automatic rule: they talk about the same thing (same noun, singular or plural) and are not a clean
 * contrast. A clean contrast differs in exactly one word: "un cane grande" / "un cane piccolo",
 * "L'uomo beve" / "L'uomo legge" — those teach the difference and stay allowed.
 * Pictures that look alike without sharing words ("l'inverno" / "Nevica.") are listed by hand in the
 * course file ("confusable" groups).
 */

/** Words after which comes the thing the picture shows: "il gatto", "molti fiori", "sul tavolo". */
const BEFORE_NOUN = new Set(
  ('il lo la l i gli le un uno una del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle ' +
    'nel nello nella nei negli nelle sul sullo sulla sui sugli sulle di da in con su per tra fra molti molte due tre quattro cinque').split(' '),
);
/** Plurals that don't follow the o/i, a/e, e/i pattern. */
const IRREGULAR: Record<string, string> = { uova: 'uovo', uomini: 'uomo', dita: 'dito', mani: 'mano', braccia: 'braccio' };

export const tokens = (t: string): string[] =>
  t.toLowerCase().replace(/[’']/g, ' ').normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z]+/g) ?? [];

export function nouns(text: string): string[] {
  const w = tokens(text);
  return w.filter((x, i) => i > 0 && BEFORE_NOUN.has(w[i - 1]) && !BEFORE_NOUN.has(x)).map((x) => IRREGULAR[x] ?? x);
}

/** gatto/gatti, mela/mele, fiore/fiori are the same noun; ragazzo/ragazza are not. */
function sameNoun(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 4 || a.length !== b.length || a.slice(0, -1) !== b.slice(0, -1)) return false;
  const pair = [a[a.length - 1], b[b.length - 1]].sort().join('');
  return pair === 'io' || pair === 'ae' || pair === 'ei';
}

/** Same thing in both sentences ("Il cane salta." / "un cane grande"). */
export function shareNoun(a: Concept, b: Concept) {
  const nb = nouns(base(b));
  return nouns(base(a)).some((x) => nb.some((y) => sameNoun(x, y)));
}

/** The reference (Italian) phrase: the rules read Italian, and the pictures (what may clash) are the same in every language. */
const base = (c: Concept) => c.ref ?? c.text;

const ARTICLES = new Set('il lo la l i gli le un uno una'.split(' '));
const NUMBERS: Record<string, number> = { due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 };
const MANY = new Set(['molti', 'molte', 'tanti', 'tante']);

/**
 * Can one picture show both words? "molte mele" / "quattro mele": four apples are also many apples.
 * "le mele" / "quattro mele": an article says nothing a picture could contradict.
 */
function overlap(x: string, y: string) {
  if (ARTICLES.has(x) || ARTICLES.has(y)) return true;
  const [m, n] = MANY.has(x) ? [x, y] : [y, x];
  return MANY.has(m) && (NUMBERS[n] ?? 0) >= 3;
}

/** Differ in exactly one word, and the two words can't both fit one picture: a clean contrast ("un cane grande" / "un cane piccolo"). */
function minimalPair(a: string, b: string) {
  const x = tokens(a), y = tokens(b);
  if (x.length !== y.length) return false;
  const diff = x.flatMap((w, i) => (w !== y[i] ? [[w, y[i]] as const] : []));
  return diff.length === 1 && !overlap(diff[0][0], diff[0][1]);
}

export type Conflict = (a: Concept, b: Concept) => boolean;

/** The rule used to pick options: automatic noun rule + the hand-made groups of look-alike pictures. */
export function conflictRule(groups: string[][] = []): Conflict {
  const inGroups = new Map<string, number[]>();
  groups.forEach((g, i) => g.forEach((id) => inGroups.set(id, [...(inGroups.get(id) ?? []), i])));
  return (a, b) => {
    if (a.id === b.id) return true;
    const ga = inGroups.get(a.id), gb = inGroups.get(b.id);
    if (ga && gb && ga.some((i) => gb.includes(i))) return true;
    return shareNoun(a, b) && !minimalPair(base(a), base(b));
  };
}
