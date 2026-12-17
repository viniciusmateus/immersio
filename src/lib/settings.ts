import { useSyncExternalStore } from 'react';
import { notifyLocalChange } from './changes';
import { profileKey } from './profiles';
import { LEVELS, type Difficulty } from './score';

export interface Settings {
  /** How strict pronunciation grading is. */
  difficulty: Difficulty;
  /** After the native speaker finishes, start listening on its own (and again after a miss). */
  autoMic: boolean;
  /** Lesson steps per day suggested on the Estudar screen. */
  studyGoal: number;
  /** When these settings were last changed (the cloud sync keeps the newest). */
  at?: number;
}

/** Seconds to wait after a correct answer before moving on by itself (a miss always waits for "Continuar"). */
export const ADVANCE_DELAY = 0.5;

export const STUDY_GOALS = [
  { steps: 3, label: 'Leve', hint: '3 passos · cerca de 30 min' },
  { steps: 6, label: 'Normal', hint: '6 passos · cerca de 1 h' },
  { steps: 10, label: 'Intenso', hint: '10 passos · cerca de 1h40' },
  { steps: 16, label: 'Maratona', hint: '16 passos · cerca de 2h40' },
];

const DEFAULTS: Settings = { difficulty: 'normal', autoMic: true, studyGoal: 6 };

function load(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(profileKey('settings')) || '{}') };
    if (!(s.difficulty in LEVELS)) s.difficulty = DEFAULTS.difficulty;
    if (!STUDY_GOALS.some((g) => g.steps === s.studyGoal)) s.studyGoal = DEFAULTS.studyGoal;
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
  current = { ...current, ...patch, at: Date.now() };
  localStorage.setItem(profileKey('settings'), JSON.stringify(current));
  listeners.forEach((l) => l());
  notifyLocalChange();
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    getSettings,
  );
}
