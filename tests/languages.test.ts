// Every course in another language: complete, each phrase its own, audio present, and the same lessons as Italian.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildPlan } from '../src/lib/plan.ts';
import { conflictRule } from '../src/lib/similar.ts';
import { translateCourse } from '../src/lib/translate.ts';
import { LANGUAGES } from '../src/lib/languages.ts';
import type { Course, Translation } from '../src/types.ts';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../content/${f}.json`, import.meta.url), 'utf8'));
const it: Course = read('it');
const ids = it.units.flatMap((u) => u.lessons.flatMap((l) => l.concepts.map((c) => c.id)));

for (const { id: lang } of LANGUAGES.filter((l) => l.id !== 'it')) {
  test(`${lang}: every phrase translated, each one different`, () => {
    const t: Translation = read(lang);
    assert.equal(t.language, lang);
    assert.deepEqual(ids.filter((id) => !t.texts[id]?.trim()), []);
    const seen = new Map<string, string>();
    const dup: string[] = [];
    for (const id of ids) {
      const k = t.texts[id].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      if (seen.has(k)) dup.push(`${seen.get(k)} = ${id}: ${t.texts[id]}`);
      else seen.set(k, id);
    }
    assert.deepEqual(dup, []);
  });

  test(`${lang}: native audio for every phrase`, () => {
    const missing = ids.flatMap((id) => ['', '.slow'].filter((s) => !existsSync(new URL(`../public/audio/${lang}/${id}${s}.mp3`, import.meta.url))).map((s) => id + s));
    assert.deepEqual(missing.slice(0, 10), []);
  });

  test(`${lang}: same lessons and same questions as Italian (options are decided on the pictures)`, () => {
    const c = translateCourse(it, read(lang));
    assert.equal(c.images, 'it');
    const ls = (x: Course) => x.units.flatMap((u) => u.lessons);
    const [a, b] = [ls(it), ls(c)];
    for (const i of [0, 5, 40, a.length - 1]) {
      const ctx = (x: Course) => ({ conflicts: conflictRule(x.confusable), reserve: ls(x).filter((_, j) => j !== i).flatMap((l) => l.concepts) });
      assert.deepEqual(buildPlan(b[i].id, b[i].concepts, 'main', true, ctx(c)), buildPlan(a[i].id, a[i].concepts, 'main', true, ctx(it)));
    }
  });
}
