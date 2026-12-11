import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade, LEVELS, normalize } from '../src/lib/score.ts';
import { buildPlan } from '../src/lib/plan.ts';

test('normalize drops case, accents and apostrophes', () => {
  assert.equal(normalize("L'uomo BEVE, perché!"), 'l uomo beve perche');
});

test('exact and near matches pass, wrong phrase fails', () => {
  assert.ok(grade("L'uomo beve.", ["l'uomo beve"]).pass);
  assert.ok(grade('La ragazza legge.', ['la ragazza leggi']).pass);
  assert.ok(!grade('La ragazza legge.', ['il ragazzo corre']).pass);
});

test('best alternative is used and words are marked', () => {
  const g = grade('Il ragazzo corre.', ['il ragazzo cosa', 'il ragazzo corre']);
  assert.equal(g.heard, 'il ragazzo corre');
  assert.deepEqual(g.words.map((w) => w.ok), [true, true, true]);
  const bad = grade('La donna mangia.', ['la donna manda']);
  assert.deepEqual(bad.words.map((w) => w.ok), [true, true, false]);
});

test('difficulty levels: easy forgives, perfect demands every word', () => {
  // "la ragazza leggi": one wrong letter
  assert.ok(grade('La ragazza legge.', ['la ragazza leggi'], LEVELS.easy).pass);
  assert.ok(grade('La ragazza legge.', ['la ragazza leggi'], LEVELS.normal).pass);
  assert.ok(!grade('La ragazza legge.', ['la ragazza leggi'], LEVELS.perfect).pass);
  assert.ok(grade('La ragazza legge.', ['la ragazza legge'], LEVELS.perfect).pass);
  // missing article: forgiven only on easy
  const g = grade('La donna mangia.', ['donna mangia'], LEVELS.easy);
  assert.ok(g.pass && g.words.every((w) => w.ok));
  assert.ok(!grade('La donna mangia.', ['donna mangia'], LEVELS.hard).pass);
  // way off fails everywhere
  for (const l of Object.values(LEVELS)) assert.ok(!grade('Il ragazzo corre.', ['buongiorno'], l).pass);
});

const concepts = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id, text: id, pt: id }));

test('main plan introduces before testing and options always contain the target', () => {
  const plan = buildPlan('L', concepts, 'main', true);
  const introduced = new Set<string>();
  for (const s of plan) {
    if (s.kind === 'intro') s.items.forEach((i) => introduced.add(i));
    if (s.kind === 'pick-image' || s.kind === 'pick-text') {
      assert.ok(introduced.has(s.target), `${s.target} tested before intro`);
      assert.ok(s.options.includes(s.target));
      assert.equal(new Set(s.options).size, s.options.length);
      assert.ok(s.options.length >= 2 && s.options.length <= 4);
    }
    if (s.kind === 'speak') assert.ok(introduced.has(s.target));
  }
  assert.ok(introduced.size === concepts.length);
});

test('plans are deterministic per lesson+mode', () => {
  assert.deepEqual(buildPlan('L', concepts, 'listen', true), buildPlan('L', concepts, 'listen', true));
  assert.ok(buildPlan('L', concepts, 'listen', true).every((s) => s.kind === 'pick-image' && s.hideText));
});
