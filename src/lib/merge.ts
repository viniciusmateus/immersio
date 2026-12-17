/** Merging what a device has with what the cloud has, per saved block. Pure: unit-testable in Node. */

type Json = unknown;
type Obj = Record<string, any>;

const isObj = (x: Json): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);

/** Same value, whatever the order of the keys. */
export function same(a: Json, b: Json): boolean {
  const norm = (x: Json): Json => (Array.isArray(x) ? x.map(norm) : isObj(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, norm(x[k])])) : x);
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

/** progress: for every run, the one saved last. */
function progress(a: Obj, b: Obj): Obj {
  const out: Obj = { ...a };
  for (const [k, run] of Object.entries(b)) if (!out[k] || (run?.updated ?? 0) > (out[k]?.updated ?? 0)) out[k] = run;
  return out;
}

/** history: every finished attempt of either side, once, oldest first; the app keeps the last 20. */
function history(a: Obj, b: Obj): Obj {
  const out: Obj = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const all = new Map<number, Obj>();
    for (const at of [...(a[k] ?? []), ...(b[k] ?? [])]) all.set(at.at, at);
    out[k] = [...all.values()].sort((x, y) => x.at - y.at).slice(-20);
  }
  return out;
}

/** settings: the whole object saved last (`at`); on a tie the device keeps its own. */
const settings = (a: Obj, b: Obj): Obj => ((b.at ?? 0) > (a.at ?? 0) ? b : a);

/** Merges one block of a profile. `name` is its storage name: progress, history or settings, plus ".<lang>". */
export function mergeBlock(name: string, local: Json, remote: Json): Json {
  if (!isObj(local)) return remote ?? local;
  if (!isObj(remote)) return local;
  const kind = name.split('.')[0];
  return kind === 'progress' ? progress(local, remote) : kind === 'history' ? history(local, remote) : kind === 'settings' ? settings(local, remote) : local;
}
