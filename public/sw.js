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

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** <audio> asks for byte ranges; a cached file answers them itself (Safari won't play a plain 200 here). */
async function ranged(req, res) {
  const range = req.headers.get('range');
  if (!range || res.status !== 200) return res;
  const buf = await res.arrayBuffer();
  const [, a, b] = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const start = a ? Number(a) : Math.max(0, buf.byteLength - Number(b));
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
          const copy = res.clone();
          caches.open(APP).then((c) => c.put(SCOPE.href, copy));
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
  const cacheName = media ? MEDIA : APP;

  e.respondWith(
    (async () => {
      const hit = await caches.match(req.url, { ignoreVary: true });
      if (hit) return ranged(req, hit);
      // Not cached: from the network. Whole files are kept for next time (a range is only a piece).
      const res = await fetch(req);
      if (res.ok && res.status === 200 && !req.headers.get('range') && (fonts || media || url.pathname.includes('/assets/'))) {
        const copy = res.clone();
        caches.open(cacheName).then((c) => c.put(req.url, copy)).catch(() => {});
      }
      return res;
    })(),
  );
});
