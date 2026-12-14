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

export type Difficulty = 'easy' | 'normal' | 'hard' | 'perfect';

export interface Level {
  label: string;
  hint: string;
  /** Whole-phrase similarity needed to pass. */
  pass: number;
  /** Per-word similarity for a word to turn green. */
  word: number;
  /** Short words (articles like "il", "la"): exact match required? Otherwise they're forgiven. */
  strictShort: boolean;
  /** Every word must be green to pass. */
  allWords: boolean;
  tries: number;
}

export const LEVELS: Record<Difficulty, Level> = {
  easy: { label: 'Fácil', hint: 'Aceita a ideia geral; artigos curtos não contam. 5 tentativas.', pass: 0.6, word: 0.55, strictShort: false, allWords: false, tries: 5 },
  normal: { label: 'Normal', hint: 'Pequenos deslizes passam. 3 tentativas.', pass: 0.75, word: 0.7, strictShort: true, allWords: false, tries: 3 },
  hard: { label: 'Difícil', hint: 'Todas as palavras precisam estar certas. 3 tentativas.', pass: 0.85, word: 0.8, strictShort: true, allWords: true, tries: 3 },
  perfect: { label: 'Perfeccionista', hint: 'Praticamente idêntico ao nativo. 3 tentativas.', pass: 0.95, word: 0.9, strictShort: true, allWords: true, tries: 3 },
};

export const PASS = LEVELS.normal.pass;

/** Grades the best of the recognizer's alternatives against the target phrase. */
export function grade(target: string, alternatives: string[], level: Level = LEVELS.normal): Grade {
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
    const ok = parts.every((p) =>
      p.length <= 2
        ? !level.strictShort || heardWords.includes(p)
        : heardWords.some((h) => similarity(p, h) >= level.word),
    );
    return { word: w, ok };
  });
  const pass = best.score >= level.pass && (!level.allWords || words.every((w) => w.ok));
  return { score: best.score, heard: best.heard, words, pass };
}

/* ---------- writing ---------- */

/** Lowercase, straight apostrophes, no punctuation, single spaces. Keeps accents. */
export const tidy = (s: string) =>
  s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.,!?¡¿;:"«»]/g, ' ').replace(/\s*'\s*/g, "'").replace(/\s+/g, ' ').trim();
export const stripAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export type WriteStatus = 'ok' | 'accents' | 'wrong';
export interface WriteCheck { status: WriteStatus; words: WordMark[] }

/**
 * Checks a typed answer. Case and punctuation never matter; a missing/wrong accent is "accents"
 * (shown as a warning) unless `strictAccents`, then it is wrong. Words of the target are marked.
 */
export function checkWritten(target: string, typed: string, strictAccents = false): WriteCheck {
  const t = tidy(target), y = tidy(typed);
  const shown = target.replace(/[.!?¡¿]/g, '').split(/\s+/).filter(Boolean);
  const typedWords = y.split(' ');
  const words = shown.map((w, i) => {
    const a = tidy(w), b = typedWords[i] ?? '';
    return { word: w, ok: strictAccents ? a === b : stripAccents(a) === stripAccents(b) };
  });
  const status: WriteStatus = t === y ? 'ok' : !strictAccents && stripAccents(t) === stripAccents(y) ? 'accents' : 'wrong';
  return { status, words: status === 'wrong' ? words : words.map((w) => ({ ...w, ok: true })) };
}

/** Same letter, accents optional unless strict. */
export const sameLetter = (a: string, b: string, strict = false) =>
  strict ? a.toLowerCase() === b.toLowerCase() : stripAccents(a.toLowerCase()) === stripAccents(b.toLowerCase());

/** "62% → 85% · 1 min mais rápido": the last three attempts, and the time change since the one before. */
export function attemptsText(list: { pct: number; ms: number }[]): string {
  if (!list.length) return '';
  const last = list.slice(-3);
  let t = last.map((a) => `${a.pct}%`).join(' → ');
  if (list.length > 1) {
    const d = Math.round((list[list.length - 2].ms - list[list.length - 1].ms) / 60000);
    if (d !== 0) t += ` · ${Math.abs(d)} min ${d > 0 ? 'mais rápido' : 'mais devagar'}`;
  }
  return t;
}

/** How a speaking screen counts: retries are mistakes, and asking for the hint means it wasn't said from memory. */
export function speakResult(passed: boolean, tries: number, hinted: boolean) {
  const wrong = passed ? Math.max(0, tries - 1) : tries;
  return { correct: passed ? 1 : 0, wrong: hinted ? Math.max(1, wrong) : wrong, skipped: false };
}
