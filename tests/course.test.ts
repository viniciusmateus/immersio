// Checks over the WHOLE course (every lesson, every mode): what a learner could otherwise only find by playing it all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildPlan } from '../src/lib/plan.ts';
import { conflictRule, shareNoun } from '../src/lib/similar.ts';
import type { Concept, Course, LessonMode, Screen } from '../src/types.ts';

const course: Course = JSON.parse(readFileSync(new URL('../content/it.json', import.meta.url), 'utf8'));
const lessons = course.units.flatMap((u) => u.lessons);
const conflicts = conflictRule(course.confusable);
const byId = new Map(lessons.flatMap((l) => l.concepts).map((c) => [c.id, c]));
const c = (id: string) => byId.get(id)!;
// same as planContext() in src/lib/course.ts (which needs Vite to load)
const ctx = (i: number) => ({ conflicts, reserve: [...lessons.slice(0, i).reverse(), ...lessons.slice(i + 1)].flatMap((l) => l.concepts) });
const MODES: LessonMode[] = ['main', 'listen', 'read', 'speak'];
const plans = lessons.flatMap((l, i) => MODES.map((mode) => ({ l, mode, plan: buildPlan(l.id, l.concepts, mode, true, ctx(i)) })));
type Pick = Extract<Screen, { options: string[] }>;
const picks = (plan: Screen[]) => plan.filter((s): s is Pick => 'options' in s);

test('every picture/phrase question has exactly 4 options', () => {
  const bad = plans.flatMap(({ l, mode, plan }) => picks(plan).filter((s) => s.options.length !== 4).map((s) => `${l.id} ${mode} ${s.target}: ${s.options.length}`));
  assert.deepEqual(bad, []);
});

test('no option could also fit the picture or phrase asked (un fiore / un fiore giallo)', () => {
  const bad = new Set<string>();
  for (const { l, mode, plan } of plans)
    for (const s of picks(plan))
      for (const o of s.options) if (o !== s.target && conflicts(c(s.target), c(o))) bad.add(`${l.id} ${mode}: ${s.target} x ${o}`);
  assert.deepEqual([...bad], []);
});

test('the automatic rule catches same-noun look-alikes and keeps clean contrasts', () => {
  const k = (a: string, b: string) => conflicts(c(a), c(b));
  assert.ok(k('un-fiore', 'fiore-giallo'));
  assert.ok(k('macchina', 'macchina-rossa'));
  assert.ok(k('uomo', 'uomo-beve'));
  assert.ok(k('cane', 'due-cani'));
  assert.ok(k('cane-grande', 'cane-salta'));
  assert.ok(!k('cane-grande', 'cane-piccolo'));
  assert.ok(!k('uomo-beve', 'uomo-legge'));
  assert.ok(!k('ragazzo', 'ragazza'));
  assert.ok(!k('gatto', 'cane'));
});

test('the same question never comes back within 3 questions', () => {
  const bad: string[] = [];
  for (const { l, mode, plan } of plans) {
    const qs = picks(plan).map((s) => s.target);
    qs.forEach((t, i) => i > 0 && qs.slice(Math.max(0, i - 2), i).includes(t) && bad.push(`${l.id} ${mode} #${i} ${t}`));
  }
  assert.deepEqual(bad, []);
});

test('questions about the same thing ("un cane grande", "Il cane salta.") are not back to back', () => {
  const bad: string[] = [];
  for (const { l, mode, plan } of plans) {
    const qs = picks(plan).map((s) => s.target);
    qs.forEach((t, i) => i > 0 && shareNoun(c(qs[i - 1]), c(t)) && bad.push(`${l.id} ${mode} #${i} ${qs[i - 1]} -> ${t}`));
  }
  assert.deepEqual(bad, []);
});

test('each concept is asked about evenly in listening and reading', () => {
  for (const { l, mode, plan } of plans) {
    if (mode !== 'listen' && mode !== 'read') continue;
    const n = new Map<string, number>();
    for (const s of picks(plan)) n.set(s.target, (n.get(s.target) ?? 0) + 1);
    assert.deepEqual(new Set(n.values()), new Set([2]), `${l.id} ${mode}`);
    assert.equal(n.size, l.concepts.length);
  }
});

test('every concept has its own photo and audio (no photo used for two phrases)', () => {
  const seen = new Map<string, string>();
  const dup: string[] = [];
  for (const id of byId.keys()) {
    const h = createHash('sha1').update(readFileSync(new URL(`../public/img/${course.language}/${id}.jpg`, import.meta.url))).digest('hex');
    if (seen.has(h)) dup.push(`${seen.get(h)} = ${id}`);
    else seen.set(h, id);
    for (const s of ['', '.slow']) readFileSync(new URL(`../public/audio/${course.language}/${id}${s}.mp3`, import.meta.url));
  }
  assert.deepEqual(dup, []);
});

test('confusable groups and photo focus points are valid', () => {
  for (const g of course.confusable ?? []) for (const id of g) assert.ok(byId.has(id), `unknown id in confusable: ${id}`);
  for (const x of byId.values() as Iterable<Concept>) if (x.focus !== undefined) assert.ok(x.focus >= 0 && x.focus <= 1, x.id);
});
