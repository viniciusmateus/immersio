import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeBlock, same } from '../src/lib/merge.ts';

const run = (updated: number, n = 1) => ({ results: Array(n).fill({ correct: 1, wrong: 0 }), updated });

test('sync: for every run, the one saved last wins; runs only one side has are kept', () => {
  const merged = mergeBlock('progress', { a: run(5), b: run(9) }, { a: run(7, 2), c: run(1) }) as Record<string, { updated: number }>;
  assert.deepEqual(Object.keys(merged).sort(), ['a', 'b', 'c']);
  assert.equal(merged.a.updated, 7);
  assert.equal(merged.b.updated, 9);
});

test('sync: attempts of both sides are kept once, oldest first, at most 20', () => {
  const at = (n: number) => ({ at: n, pct: 50, wrong: 1, ms: 1 });
  const merged = mergeBlock('history.fr', { x: [at(1), at(2)] }, { x: [at(2), at(3)], y: [at(1)] }) as Record<string, { at: number }[]>;
  assert.deepEqual(merged.x.map((a) => a.at), [1, 2, 3]);
  assert.equal(merged.y.length, 1);
  const many = mergeBlock('history', { x: Array.from({ length: 15 }, (_, i) => at(i)) }, { x: Array.from({ length: 15 }, (_, i) => at(100 + i)) }) as Record<string, { at: number }[]>;
  assert.equal(many.x.length, 20);
  assert.equal(many.x[19].at, 114);
});

test('sync: the settings changed last win, and a device keeps its own on a tie', () => {
  assert.deepEqual(mergeBlock('settings', { studyGoal: 3, at: 1 }, { studyGoal: 10, at: 2 }), { studyGoal: 10, at: 2 });
  assert.deepEqual(mergeBlock('settings', { studyGoal: 3, at: 2 }, { studyGoal: 10, at: 1 }), { studyGoal: 3, at: 2 });
  assert.deepEqual(mergeBlock('settings', { studyGoal: 3 }, { studyGoal: 10 }), { studyGoal: 3 });
});

test('sync: a block only one side has is taken whole, and equal data is not "different"', () => {
  assert.deepEqual(mergeBlock('progress', undefined, { a: run(1) }), { a: run(1) });
  assert.deepEqual(mergeBlock('progress', { a: run(1) }, undefined), { a: run(1) });
  assert.equal(same({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 }), true);
  assert.equal(same({ a: 1 }, { a: 2 }), false);
});
