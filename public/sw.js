// Offline support: the app opens without a connection, and pictures/audio already seen (or downloaded for the
// audio companion) play from the cache. Pages: network first (always the latest version when online).
const APP = 'immersio-app';
const MEDIA = 'immersio-media'; // same name as MEDIA_CACHE in src/lib/companion.ts
const SCOPE = new URL(self.registration.scope);

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      // The page and the files it loads, so the app opens offline even if it was only visited once.
      const c = await caches.open(APP);
      const res = await fetch(SCOPE.href, { cache: 'no-cache' });
      const html = await res.clone().text();
      await c.put(SCOPE.href, res);
      const assets = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], SCOPE).href);
      await Promise.all(assets.map((a) => c.add(a).catch(() => {})));
    })().then(() => self.skipWaiting()),
  );
});

/** Build files (hashed names under /assets/) that the current page no longer loads: drop them, so the cache doesn't grow every deploy. */
async function prune() {
  const c = await caches.open(APP);
  const page = await c.match(SCOPE.href);
  if (!page) return;
  const html = await page.text();
  const live = new Set([...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], SCOPE).href));
  for (const req of await c.keys()) {
    const u = new URL(req.url);
    if (u.origin === SCOPE.origin && u.pathname.startsWith(SCOPE.pathname + 'assets/') && !live.has(req.url)) await c.delete(req);
  }
}

self.addEventListener('activate', (e) => e.waitUntil(Promise.all([self.clients.claim(), prune().catch(() => {})])));

/** <audio> asks for byte ranges; a cached file answers them itself (Safari won't play a plain 200 here). */
async function ranged(req, res) {
  const range = req.headers.get('range');
  if (!range || res.status !== 200) return res;
  const buf = await res.arrayBuffer();
  const [, a, b] = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const start = a ? Number(a) : Math.max(0, buf.byteLength - Number(b));
  if (start >= buf.byteLength) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${buf.byteLength}` } });
  }
  const end = a && b ? Math.min(Number(b), buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          // Only the app's own page becomes the offline app (never a 404, a server error or a legal page).
          const app = url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html';
          if (res.ok && app) {
            const copy = res.clone();
            caches.open(APP).then((c) => c.put(SCOPE.href, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(SCOPE.href)),
    );
    return;
  }

  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  const ours = url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
  if (!fonts && !ours) return;
  const media = ours && /\/(img|audio)\//.test(url.pathname);
  const keep = (name, key, res) => caches.open(name).then((c) => c.put(key, res)).catch(() => {});

  // Companion timings: always the latest when online (they must match the track), the last copy offline.
  if (ours && url.pathname.endsWith('.json')) {
    e.respondWith(
      fetch(req.url, { cache: 'no-cache' })
        .then((res) => (res.ok && keep(MEDIA, req.url, res.clone()), res))
        .catch(() => caches.match(req.url)),
    );
    return;
  }

  // A unit track not downloaded: straight from the network (a few MB, it streams); downloaded ones come from the cache.
  const track = media && /\/unit-[^/]+\.mp3$/.test(url.pathname);

  e.respondWith(
    (async () => {
      const hit = await caches.match(req.url, { ignoreVary: true });
      if (hit) {
        // Photos and phrase audio can be replaced in a deploy: show the copy now, refresh it for next time.
        // (Versioned tracks, ?v=..., never change.)
        if (media && !url.search) {
          const refresh = fetch(req.url, { cache: 'no-cache' }).then((r) => r.ok && keep(MEDIA, req.url, r)).catch(() => {});
          e.waitUntil?.(refresh);
        }
        return ranged(req, hit);
      }
      if (track) return fetch(req);
      // Not cached: fetch the WHOLE file (an <audio> asks for a range, and a piece can't be kept), keep it, answer the range.
      // Fonts keep the page's own request mode: a stylesheet <link> without crossorigin gets an opaque answer, which is still worth keeping.
      const res = fonts ? await fetch(req) : await fetch(req.url, req.headers.get('range') ? {} : undefined);
      const usable = (res.ok && res.status === 200) || (fonts && res.type === 'opaque');
      if (usable && (fonts || media || url.pathname.includes('/assets/'))) keep(media ? MEDIA : APP, req.url, res.clone());
      return ranged(req, res);
    })(),
  );
});
