// روحًا — Service Worker: يشتغل بدون نت بعد أول فتحة
const VERSION = 'ruhan-web-1.1.0';
const SHELL = [
  './', 'index.html', 'privacy.html', 'manifest.webmanifest', 'app.css',
  'app.js', 'core.js', 'i18n.js', 'data.js', 'ornament.js', 'prayer.js', 'audio.js',
  'khatma.js', 'mushaf.js', 'hifz.js', 'adhkar.js', 'screens.js',
  'meta.json', 'mushaf.json', 'adhkar.json', 'quran-uthmani.json',
  'amiri-regular.woff', 'amiri-bold.woff', 'sura_names.woff', 'uthmanic-hafs.woff2',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon-32.png',
];
const FONTS = 'ruhan-qcf-v2';      // خطوط صفحات المصحف (بتنحفظ أول ما تنفتح الصفحة)
const CONTENT = 'ruhan-content-v1'; // ترجمات وتفسير (data.js بيحفظها كمان)

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ruhan-web-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // الصوت: من النت مباشرة (كبير، وSafari بيطلب Range)
  if (/\.(mp3|m4a)$/i.test(url.pathname)) return;
  // خطوط المصحف: من المخزن أولًا
  if (url.hostname === 'verses.quran.foundation' || (url.hostname === 'raw.githubusercontent.com' && url.pathname.includes('/qpc-fonts/'))) {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
    }));
    return;
  }
  if (url.hostname === 'api.alquran.cloud') {
    e.respondWith(caches.open(CONTENT).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // ملفات الموقع: من المخزن، وبنفس الوقت منحدّثها من النت
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    return r || (req.mode === 'navigate' ? c.match('index.html') : Response.error());
  }));
});
