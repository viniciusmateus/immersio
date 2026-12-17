import { BASE_LANGUAGE, deviceLanguage, isLanguage, setDeviceLanguage, type LanguageId } from './languages';

/**
 * Learner profiles. Everything a learner owns (progress, settings) lives under `immersio.p.<id>.*`
 * in localStorage. The site is static (GitHub Pages), so profiles stay in this browser; export/import
 * moves them between devices. To sync through a server later, replace the functions in this file.
 */

export interface Profile {
  id: string;
  name: string;
  color: string;
  created: number;
  /** Course being studied (default: Italian, the first course). Progress is kept apart for each language. */
  lang?: LanguageId;
}

const LIST = 'immersio.profiles';
const CURRENT = 'immersio.profile';
export const COLORS = ['#1f3a34', '#E07A5F', '#3D8FB3', '#81B29A', '#9C6ADE', '#F4A261', '#E5989B', '#577590'];

const readList = (): Profile[] => {
  try {
    return JSON.parse(localStorage.getItem(LIST) || '[]');
  } catch {
    return [];
  }
};
const writeList = (l: Profile[]) => localStorage.setItem(LIST, JSON.stringify(l));

export const listProfiles = readList;

export function currentProfile(): Profile | null {
  const id = localStorage.getItem(CURRENT);
  return readList().find((p) => p.id === id) ?? null;
}

/** Storage key that belongs to the current learner. */
export function profileKey(name: string): string {
  const id = localStorage.getItem(CURRENT) || 'guest';
  return `immersio.p.${id}.${name}`;
}

/** Language being studied: the current profile's, or (no profile yet) the one chosen on this device. */
export const currentLanguage = (): LanguageId => {
  const p = currentProfile();
  if (p) return isLanguage(p.lang) ? p.lang : BASE_LANGUAGE;
  return deviceLanguage() ?? BASE_LANGUAGE;
};

/** Storage key for what belongs to the current learner's course (progress, history): one set per language. */
export function courseKey(name: string): string {
  const lang = currentLanguage();
  return profileKey(lang === BASE_LANGUAGE ? name : `${name}.${lang}`); // Italian keeps the keys saved before languages existed
}

/** Changes the course a profile studies (the app reloads to load it). */
export function setProfileLanguage(id: string, lang: LanguageId) {
  writeList(readList().map((p) => (p.id === id ? { ...p, lang } : p)));
  setDeviceLanguage(lang);
}

/** Lessons a profile has played in a language (the language screen shows it). */
export function lessonsStarted(id: string, lang: LanguageId): number {
  const key = `immersio.p.${id}.progress${lang === BASE_LANGUAGE ? '' : '.' + lang}`;
  try {
    return new Set(Object.keys(JSON.parse(localStorage.getItem(key) || '{}')).map((k) => k.split(':')[0])).size;
  } catch {
    return 0;
  }
}

/** Languages a profile has started (some progress saved), for the language screen. */
export function startedLanguages(id: string): LanguageId[] {
  const pre = `immersio.p.${id}.progress`;
  return Object.keys(localStorage).filter((k) => k === pre || k.startsWith(pre + '.')).map((k) => (k === pre ? BASE_LANGUAGE : k.slice(pre.length + 1))).filter(isLanguage);
}

/** Data saved before profiles existed: handed to the first profile created. */
const LEGACY: Record<string, string> = { 'immersio.progress.v1': 'progress', 'immersio.settings.v1': 'settings' };

export function createProfile(name: string, color: string, lang: LanguageId = deviceLanguage() ?? BASE_LANGUAGE): Profile {
  const list = readList();
  const p: Profile = { id: Math.random().toString(36).slice(2, 10), name: name.trim().slice(0, 30), color, created: Date.now(), lang };
  if (!list.length) {
    for (const [old, key] of Object.entries(LEGACY)) {
      const v = localStorage.getItem(old);
      if (v) localStorage.setItem(`immersio.p.${p.id}.${key}`, v), localStorage.removeItem(old);
    }
  }
  writeList([...list, p]);
  localStorage.setItem(CURRENT, p.id);
  return p;
}

export function switchProfile(id: string | null) {
  if (id) localStorage.setItem(CURRENT, id);
  else localStorage.removeItem(CURRENT);
}

const keysOf = (id: string) => Object.keys(localStorage).filter((k) => k.startsWith(`immersio.p.${id}.`));

export function deleteProfile(id: string) {
  keysOf(id).forEach((k) => localStorage.removeItem(k));
  writeList(readList().filter((p) => p.id !== id));
  if (localStorage.getItem(CURRENT) === id) localStorage.removeItem(CURRENT);
}

/* ---------- backup ---------- */

interface Backup { app: 'immersio'; version: 1; profile: Profile; data: Record<string, string> }

export function exportProfile(id: string): Blob {
  const profile = readList().find((p) => p.id === id)!;
  const prefix = `immersio.p.${id}.`;
  const data: Record<string, string> = {};
  for (const k of keysOf(id)) data[k.slice(prefix.length)] = localStorage.getItem(k)!;
  const b: Backup = { app: 'immersio', version: 1, profile, data };
  return new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' });
}

/** Restores a backup as a profile (replacing the one with the same id) and makes it current. */
export function importProfile(json: string): Profile {
  const b = JSON.parse(json) as Backup;
  if (b?.app !== 'immersio' || !b.profile?.id || typeof b.data !== 'object') throw new Error('Arquivo não é um backup do Immersio.');
  const id = String(b.profile.id).replace(/[^a-z0-9]/gi, '').slice(0, 20) || Math.random().toString(36).slice(2, 10);
  const profile: Profile = { id, name: String(b.profile.name || 'Aluno').slice(0, 30), color: COLORS.includes(b.profile.color) ? b.profile.color : COLORS[0], created: Number(b.profile.created) || Date.now(), ...(isLanguage(b.profile.lang) ? { lang: b.profile.lang } : {}) };
  keysOf(id).forEach((k) => localStorage.removeItem(k));
  for (const [k, v] of Object.entries(b.data)) if (/^[a-z0-9.]+$/i.test(k) && typeof v === 'string') localStorage.setItem(`immersio.p.${id}.${k}`, v);
  writeList([...readList().filter((p) => p.id !== id), profile]);
  localStorage.setItem(CURRENT, id);
  return profile;
}
