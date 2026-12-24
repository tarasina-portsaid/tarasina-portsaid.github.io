/* التراسينة — service worker
   بيخزّن صفحات الموقع وأصوله بعد أول زيارة عشان يفتح أوفلاين.
   الإصدار في V: لو غيّرت الاستراتيجية زوّد الرقم عشان الكاش القديم يتمسح. */
const V = 'ts-v11';
const CORE = 'ts-core-' + V;
const PAGES = 'ts-pages-' + V;
const IMG = 'ts-img-' + V;
const KEEP = [CORE, PAGES, IMG];

const PRE = [
  './',
  'index.html',
  'app/index.html',
  'app-index.json',
  'manifest.webmanifest',
  'search/index.html',
  'sources/index.html',
  'submit/index.html',
  'about/index.html',
  'privacy/index.html',
  'heritage/index.html',
  'gallery/index.html',
  'radio/index.html',
  'assets/style.css',
  'assets/app.js',
  'assets/pwa-app.js',
  'assets/img/brand-official-800.webp',
  'assets/img/cover.jpg',
  'assets/img/paper-mobile.webp',
  'assets/img/paper-desktop.webp',
  'assets/img/icons/icon-192.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CORE).then((c) =>
      Promise.all(PRE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('ts-') === 0 && KEEP.indexOf(k) < 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function prune(name, max) {
  caches.open(name).then((c) => c.keys().then((keys) => {
    if (keys.length <= max) return;
    return Promise.all(keys.slice(0, keys.length - max).map((k) => c.delete(k)));
  })).catch(() => null);
}

async function networkFirst(req, name) {
  const c = await caches.open(name);
  try {
    const res = await fetch(req);
    if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()).catch(() => null);
    return res;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const home = await caches.match('index.html');
    if (home) return home;
    return new Response('<h1>مفيش اتصال</h1><p>الصفحة دي ما اتفتحتش قبل كده وأنت أوفلاين.</p>', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }
}

async function cacheFirst(req, name, max) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) { c.put(req, res.clone()).catch(() => null); if (max) prune(name, max); }
  return res;
}

async function staleWhileRevalidate(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = fetch(req).then((res) => {
    if (res && res.ok) c.put(req, res.clone()).catch(() => null);
    return res;
  }).catch(() => null);
  return hit || (await net) || new Response('', { status: 504 });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com') {
      e.respondWith(staleWhileRevalidate(req, CORE));
    }
    return; // التحليلات وأي حاجة تانية تسيبها للمتصفح
  }
  if (url.pathname.indexOf('/assets/audio/') >= 0) return; // الصوت بيتحمّل من الشبكة وقت الطلب

  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req, PAGES));
    return;
  }
  if (req.destination === 'image') {
    e.respondWith(cacheFirst(req, IMG, 120));
    return;
  }
  e.respondWith(staleWhileRevalidate(req, CORE));
});

self.addEventListener('message', (e) => {
  if (e.data === 'version') e.source && e.source.postMessage({ version: V });
});
