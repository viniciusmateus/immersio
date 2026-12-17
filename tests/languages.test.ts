// Every language the app offers: a phrase for every picture, each one its own, native audio, same questions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { buildPlan } from '../src/lib/plan.ts';
import { conflictRule } from '../src/lib/similar.ts';
import { LANGUAGES } from '../src/lib/languages.ts';
import type { Course } from '../src/types.ts';
import { loadCourse, phrases, structure } from './load.ts';

const ids = structure().units.flatMap((u) => u.lessons.flatMap((l) => l.concepts.map((c) => c.id)));
const lessonsOf = (c: Course) => c.units.flatMap((u) => u.lessons);
const it = loadCourse('it');

for (const { id: lang } of LANGUAGES) {
  test(`${lang}: a phrase for every picture, each one different`, () => {
    const p = phrases(lang);
    assert.equal(p.language, lang);
    assert.ok(p.voices.length >= 2 && p.voices.length % 2 === 0, 'voices: female, male, ... (pairs)');
    assert.deepEqual(ids.filter((id) => !p.phrases[id]?.trim()), []);
    assert.deepEqual(Object.keys(p.phrases).filter((id) => !ids.includes(id)), [], 'phrases for concepts that do not exist');
    const seen = new Map<string, string>();
    const dup: string[] = [];
    for (const id of ids) {
      const k = p.phrases[id].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      if (seen.has(k)) dup.push(`${seen.get(k)} = ${id}: ${p.phrases[id]}`);
      else seen.set(k, id);
    }
    assert.deepEqual(dup, []);
  });

  test(`${lang}: native audio for every phrase`, () => {
    const missing = ids.flatMap((id) => ['', '.slow'].filter((s) => !existsSync(new URL(`../public/audio/${lang}/${id}${s}.mp3`, import.meta.url))).map((s) => id + s));
    assert.deepEqual(missing.slice(0, 10), []);
  });

  test(`${lang}: the same questions as every other language (options are decided on the pictures)`, () => {
    const c = loadCourse(lang);
    const [a, b] = [lessonsOf(it), lessonsOf(c)];
    for (const i of [0, 7, 40, a.length - 1]) {
      const ctx = (x: Course) => ({ conflicts: conflictRule(x.confusable), reserve: lessonsOf(x).filter((_, j) => j !== i).flatMap((l) => l.concepts) });
      assert.deepEqual(buildPlan(b[i].id, b[i].concepts, 'main', true, ctx(c)), buildPlan(a[i].id, a[i].concepts, 'main', true, ctx(it)));
    }
  });
}
