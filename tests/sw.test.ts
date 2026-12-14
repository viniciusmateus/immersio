// The offline service worker (public/sw.js), run in Node against an in-memory cache and a fake network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SCOPE = 'https://x.github.io/immersio/';
const code = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

function load(files: Record<string, string>) {
  const stores = new Map<string, Map<string, Response>>();
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      match: async (u: string) => m.get(u)?.clone(),
      put: async (u: string, r: Response) => void m.set(u, r),
      add: async (u: string) => void m.set(u, new Response(files[u])),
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
    const body = net.files[req.url];
    if (body === undefined) throw new TypeError('offline');
    return new Response(body, { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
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
  return { request, fetched, open, net, settle: () => new Promise((r) => setTimeout(r, 10)) };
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
