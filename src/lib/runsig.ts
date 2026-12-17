import type { LessonMode, Screen } from '../types';

/**
 * Where a run is saved. Without speech the plan of the main lesson (and of Pronúncia) is another one, so it gets its own
 * saved run; the other modes play the same plan either way. History is keyed without `speech`: it follows the step, not the plan.
 */
export const runKey = (lessonId: string, mode: LessonMode, speech = true) =>
  `${lessonId}:${mode}${speech || (mode !== 'main' && mode !== 'speak') ? '' : ':nomic'}`;

/** Short fingerprint of a plan: a run saved on another plan (a new deploy, same length) must not be resumed. */
export function planSig(plan: Screen[]): string {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(plan)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return `${plan.length}.${h.toString(36)}`;
}

export const fits = (run: { results: unknown[]; plan?: string }, plan: Screen[]) => run.results.length === plan.length && run.plan === planSig(plan);
