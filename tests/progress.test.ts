// Saved runs: a run is resumed only for the exact plan it was played on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fits, planSig } from '../src/lib/runsig.ts';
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
