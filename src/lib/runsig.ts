import type { Screen } from '../types';

/** Short fingerprint of a plan: a run saved on another plan (a new deploy, same length) must not be resumed. */
export function planSig(plan: Screen[]): string {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(plan)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return `${plan.length}.${h.toString(36)}`;
}

export const fits = (run: { results: unknown[]; plan?: string }, plan: Screen[]) => run.results.length === plan.length && run.plan === planSig(plan);
