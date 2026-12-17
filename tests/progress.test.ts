// Saved runs: a run is resumed only for the exact plan it was played on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fits, planSig, runKey } from '../src/lib/runsig.ts';
import type { Screen } from '../src/types.ts';

const a: Screen[] = [{ kind: 'pick-image', target: 'gatto', options: ['gatto', 'cane', 'uomo', 'donna'] }, { kind: 'speak', target: 'gatto' }];
const b: Screen[] = [{ kind: 'pick-image', target: 'cane', options: ['cane', 'gatto', 'uomo', 'donna'] }, { kind: 'speak', target: 'cane' }];

test('progress: a saved run of another plan with the same length is not resumed', () => {
  const run = { results: [{ correct: 1, wrong: 0 }, null], updated: 0, plan: planSig(a) };
  assert.equal(fits(run, a), true);
  assert.equal(fits(run, b), false, 'same length, different screens');
  assert.equal(fits({ ...run, plan: undefined }, a), false, 'runs saved before plans were signed start over');
  assert.equal(fits({ ...run, results: [null] }, a), false, 'length differs');
});

test('progress: the same key is read and written, and only plans that depend on speech get their own', async () => {
  assert.equal(runKey('l1', 'main', true), 'l1:main');
  assert.equal(runKey('l1', 'main', false), 'l1:main:nomic');
  assert.equal(runKey('l1', 'read', false), 'l1:read', 'read plays the same plan without a mic: its progress must stay visible');
  assert.equal(runKey('l1', 'main'), 'l1:main', 'history keys do not depend on speech');
});
