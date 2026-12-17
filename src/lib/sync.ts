import type { Session } from '@supabase/supabase-js';
import { supabase } from './cloud';
import { onLocalChange } from './changes';
import { isLanguage } from './languages';
import { mergeBlock, same } from './merge';
import { COLORS, listProfiles, profileData, removeLocalProfile, saveProfile, saveProfileData, type Profile } from './profiles';
import { reloadSettings } from './settings';

/**
 * Cloud copy of the profiles (tables in supabase/migrations). Every device keeps working on its own copy in localStorage;
 * a sync merges both ways: runs by their last save, attempts as a union, settings by their last change.
 * A profile missing in the cloud is new when this device never synced it, and deleted elsewhere when it did.
 */

const RELOADED = 'immersio.cloud.reloaded';
const knownKey = (uid: string) => `immersio.cloud.${uid}`;
const readKnown = (uid: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(knownKey(uid)) || '[]');
  } catch {
    return [];
  }
};

const parse = (s: string | undefined): unknown => {
  try {
    return s === undefined ? undefined : JSON.parse(s);
  } catch {
    return undefined;
  }
};

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

let running: Promise<boolean> | null = null;

/** Syncs now. Resolves true when this device's data changed (a screen already open may show old numbers). */
export function syncNow(): Promise<boolean> {
  return (running ??= run().finally(() => (running = null)));
}

async function run(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return false;
  const uid = session.user.id;
  const [remoteProfiles, remoteRows] = await Promise.all([supabase.from('profiles').select('id,name,color,lang,created_at'), supabase.from('profile_data').select('profile_id,key,value')]);
  fail(remoteProfiles.error);
  fail(remoteRows.error);

  let changed = false;
  const known = new Set(readKnown(uid));
  const remote = new Map((remoteProfiles.data ?? []).map((p) => [p.id as string, p]));

  for (const r of remote.values()) {
    if (listProfiles().some((p) => p.id === r.id)) continue;
    const profile: Profile = { id: r.id, name: r.name, color: COLORS.includes(r.color) ? r.color : COLORS[0], created: Date.parse(r.created_at) || Date.now(), ...(isLanguage(r.lang) ? { lang: r.lang } : {}) };
    saveProfile(profile);
    changed = true;
  }
  const toUpload: Profile[] = [];
  for (const p of listProfiles()) {
    if (remote.has(p.id)) continue;
    if (known.has(p.id)) (removeLocalProfile(p.id), (changed = true));
    else toUpload.push(p);
  }
  if (toUpload.length) fail((await supabase.from('profiles').upsert(toUpload.map((p) => ({ user_id: uid, id: p.id, name: p.name, color: p.color, lang: p.lang ?? 'it', created_at: new Date(p.created).toISOString() })))).error);

  const rows = new Map<string, Map<string, unknown>>();
  for (const r of remoteRows.data ?? []) {
    if (!rows.has(r.profile_id)) rows.set(r.profile_id, new Map());
    rows.get(r.profile_id)!.set(r.key, r.value);
  }
  const push: { user_id: string; profile_id: string; key: string; value: unknown; updated_at: string }[] = [];
  for (const p of listProfiles()) {
    const local = profileData(p.id);
    const cloud = rows.get(p.id) ?? new Map<string, unknown>();
    for (const key of new Set([...Object.keys(local), ...cloud.keys()])) {
      const mine = parse(local[key]);
      const theirs = cloud.get(key);
      const merged = mergeBlock(key, mine, theirs);
      if (merged === undefined) continue;
      if (!same(merged, mine)) (saveProfileData(p.id, key, JSON.stringify(merged)), (changed = true));
      if (!same(merged, theirs)) push.push({ user_id: uid, profile_id: p.id, key, value: merged, updated_at: new Date().toISOString() });
    }
  }
  if (push.length) fail((await supabase.from('profile_data').upsert(push)).error);

  localStorage.setItem(knownKey(uid), JSON.stringify(listProfiles().map((p) => p.id)));
  if (changed) reloadSettings();
  return changed;
}

/** Deletes a profile's cloud copy (the learner deleted it on this device). */
async function forget(uid: string, id: string) {
  fail((await supabase.from('profiles').delete().eq('id', id)).error);
  localStorage.setItem(knownKey(uid), JSON.stringify(readKnown(uid).filter((x) => x !== id)));
}

let timer: ReturnType<typeof setTimeout> | undefined;
let session: Session | null = null;

/** Starts the background sync: once the session is known, again a few seconds after something is saved, and when the connection returns. */
export function startSync() {
  let first = true;
  const later = () => {
    clearTimeout(timer);
    if (session && navigator.onLine) timer = setTimeout(sync, 4000);
  };
  const sync = () =>
    syncNow()
      .then((changed) => {
        // The first sync of a page load brings in profiles from other devices: reload to show them (never mid-lesson, and not in a loop).
        const recent = Date.now() - Number(sessionStorage.getItem(RELOADED) || 0) < 60000;
        if (changed && first && !recent && !location.hash.startsWith('#/lesson')) (sessionStorage.setItem(RELOADED, String(Date.now())), location.reload());
        first = false;
      })
      .catch(() => {});
  supabase.auth.onAuthStateChange((_event, s) => {
    session = s;
    if (s) later();
  });
  onLocalChange(async () => {
    if (!session) return;
    // a profile deleted on this device: remove its cloud copy first, or the sync would bring it back
    const gone = readKnown(session.user.id).filter((id) => !listProfiles().some((p) => p.id === id));
    for (const id of gone) await forget(session.user.id, id).catch(() => {});
    later();
  });
  addEventListener('online', later);
}
