import { useSyncExternalStore } from 'react';
import { profileKey } from './profiles';
import { LEVELS, type Difficulty } from './score';

export interface Settings {
  /** How strict pronunciation grading is. */
  difficulty: Difficulty;
  /** After the native speaker finishes, start listening on its own (and again after a miss). */
  autoMic: boolean;
}

const DEFAULTS: Settings = { difficulty: 'normal', autoMic: true };

function load(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(profileKey('settings')) || '{}') };
    if (!(s.difficulty in LEVELS)) s.difficulty = DEFAULTS.difficulty;
    return s;
  } catch {
    return DEFAULTS;
  }
}

let current = load();

/** Re-read after switching profile. */
export function reloadSettings() {
  current = load();
  listeners.forEach((l) => l());
}
const listeners = new Set<() => void>();

export const getSettings = () => current;

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  localStorage.setItem(profileKey('settings'), JSON.stringify(current));
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    getSettings,
  );
}
