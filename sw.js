// Pulse Rest service worker: caches the app shell so it opens offline.
// Pulse (the fitness app) lives on the same site, so only caches named pulse-rest-N are ever touched here.
const CACHE = 'pulse-rest-6';
// Keep the ?v= numbers in step with the tags in index.html, and bump CACHE when they change.
const V = '?v=6';
const SCRIPTS = ['kit/core', 'kit/family', 'rest', 'kit/ux', 'kit/fx', 'store', 'onboarding', 'today', 'trends', 'you', 'app'];
const FONTS = ['outfit-latin-500', 'outfit-latin-600', 'outfit-latin-700', 'outfit-latin-800', 'inter-latin-400', 'inter-latin-500', 'inter-latin-600'];
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './css/kit.css' + V, './css/app.css' + V, ...SCRIPTS.map(n => './js/' + n + '.js' + V), ...FONTS.map(n => './fonts/' + n + '-normal.woff2')];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k.startsWith('pulse-rest-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Network first for the page (so updates arrive), cache first for everything else.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
