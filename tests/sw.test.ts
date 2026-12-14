// The offline service worker (public/sw.js), run in Node against an in-memory cache and a fake network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SCOPE = 'https://x.github.io/immersio/';
const code = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

type Net = string | { body: string; status?: number; opaque?: boolean };

function load(files: Record<string, Net>) {
  const stores = new Map<string, Map<string, Response>>();
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      match: async (u: string) => m.get(u)?.clone(),
      put: async (u: string, r: Response) => void m.set(u, r),
      add: async (u: string) => void m.set(u, new Response(String(files[u]))),
      keys: async () => [...m.keys()].map((u) => new Request(u)),
      delete: async (u: string | Request) => m.delete(typeof u === 'string' ? u : u.url),
      has: (u: string) => m.has(u),
    };
  };
  const caches = {
    open,
    match: async (u: string) => {
      for (const m of stores.values()) if (m.has(u)) return m.get(u)!.clone();
    },
  };
  const fetched: { url: string; range: string | null; cache?: string }[] = [];
  const net = { files };
  const fetchFn = async (input: Request | string, init?: RequestInit) => {
    const req = typeof input === 'string' ? new Request(input, init) : input;
    fetched.push({ url: req.url, range: req.headers.get('range'), cache: init?.cache });
    const f = net.files[req.url];
    if (f === undefined) throw new TypeError('offline');
    const { body, status = 200, opaque = false } = typeof f === 'string' ? { body: f } : f;
    const res = new Response(body, { status: opaque ? 200 : status, headers: { 'Content-Type': 'audio/mpeg' } });
    if (opaque) for (const [k, v] of Object.entries({ type: 'opaque', status: 0, ok: false })) Object.defineProperty(res, k, { value: v });
    return res;
  };
  const handlers: Record<string, (e: unknown) => void> = {};
  const self = { registration: { scope: SCOPE }, addEventListener: (t: string, h: (e: unknown) => void) => (handlers[t] = h), skipWaiting: () => {}, clients: { claim: () => {} } };
  new Function('self', 'caches', 'fetch', code)(self, caches, fetchFn);
  const request = async (url: string, headers: Record<string, string> = {}, mode = 'no-cors') => {
    let out: Promise<Response> | undefined;
    const req = new Request(url, { headers });
    Object.defineProperty(req, 'mode', { value: mode });
    handlers.fetch({ request: req, respondWith: (p: Promise<Response>) => (out = Promise.resolve(p)) });
    return out;
  };
  const activate = async () => {
    let done: Promise<unknown> = Promise.resolve();
    handlers.activate({ waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
  };
  return { request, activate, fetched, open, net, settle: () => new Promise((r) => setTimeout(r, 10)) };
}

test('sw: lesson audio heard once plays again offline (a ranged request fetches and keeps the whole file)', async () => {
  const url = `${SCOPE}audio/it/gatto.mp3`;
  const sw = load({ [url]: '0123456789' });
  const first = await sw.request(url, { range: 'bytes=0-' });
  assert.equal(first!.status, 206);
  assert.equal(await first!.text(), '0123456789');
  await sw.settle();
  sw.net.files = {}; // offline
  const again = await sw.request(url, { range: 'bytes=2-4' });
  assert.equal(again!.status, 206);
  assert.equal(await again!.text(), '234');
});

test('sw: the companion timings come from the network when online (never a stale copy)', async () => {
  const url = `${SCOPE}audio/it/unit-u1.json`;
  const sw = load({ [url]: '[1]' });
  await (await sw.request(url))!.text();
  await sw.settle();
  sw.net.files = { [url]: '[2]' };
  assert.equal(await (await sw.request(url))!.text(), '[2]');
  sw.net.files = {};
  assert.equal(await (await sw.request(url))!.text(), '[2]', 'offline: the last copy');
});

test('sw: a cached photo is shown at once and refreshed in the background (photos replaced in a deploy)', async () => {
  const url = `${SCOPE}img/it/porta.jpg`;
  const sw = load({ [url]: 'old' });
  await (await sw.request(url))!.text();
  await sw.settle();
  sw.net.files = { [url]: 'new' };
  assert.equal(await (await sw.request(url))!.text(), 'old');
  await sw.settle();
  assert.equal(await (await sw.request(url))!.text(), 'new');
});

test('sw: an error page is never kept as the offline app (a 404 navigation keeps the last good page)', async () => {
  const sw = load({ [SCOPE]: '<html>good</html>' });
  await (await sw.request(SCOPE, {}, 'navigate'))!.text();
  await sw.settle();
  sw.net.files = { [SCOPE]: { body: 'not found', status: 404 } };
  await (await sw.request(SCOPE, {}, 'navigate'))!.text();
  await sw.settle();
  sw.net.files = {};
  assert.equal(await (await sw.request(SCOPE, {}, 'navigate'))!.text(), '<html>good</html>');
});

test('sw: a range past the end of a cached file is answered 416, not a broken 206', async () => {
  const url = `${SCOPE}audio/it/gatto.mp3`;
  const sw = load({ [url]: '0123456789' });
  await (await sw.request(url))!.text();
  await sw.settle();
  const res = await sw.request(url, { range: 'bytes=20-' });
  assert.equal(res!.status, 416);
  assert.equal(res!.headers.get('Content-Range'), 'bytes */10');
});

test('sw: the Google Fonts stylesheet (an opaque response) is kept for offline use', async () => {
  const url = 'https://fonts.googleapis.com/css2?family=Inter';
  const sw = load({ [url]: { body: 'css', opaque: true } });
  await sw.request(url);
  await sw.settle();
  sw.net.files = {};
  const res = await sw.request(url);
  assert.ok(res, 'served from the cache offline');
});

test('sw: activating a new version drops the old build files from the app cache', async () => {
  const shell = `<script src="/immersio/assets/index-new.js"></script>`;
  const sw = load({});
  const app = await sw.open('immersio-app');
  await app.put(SCOPE, new Response(shell));
  await app.put(`${SCOPE}assets/index-new.js`, new Response('new'));
  await app.put(`${SCOPE}assets/index-old.js`, new Response('old'));
  await app.put('https://fonts.gstatic.com/x.woff2', new Response('font'));
  await sw.activate();
  assert.ok(app.has(`${SCOPE}assets/index-new.js`));
  assert.ok(!app.has(`${SCOPE}assets/index-old.js`), 'old build file pruned');
  assert.ok(app.has('https://fonts.gstatic.com/x.woff2'), 'fonts kept');
  assert.ok(app.has(SCOPE), 'page kept');
});
