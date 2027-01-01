const CACHE = 'dracarys-v2';
const JS = ['01-core','02-products','03-sales','04-suppliers-purchases','05-records-customers','06-mobile',
  '07-expenses-cash-reports','08-accounts-settings','09-sales-return','10-tools',
  '11-purchase-edit-reports','12-theme-login','13-reorder-start'].map(n => `js/${n}.js`);
const FILES = ['./', 'css/base.css', 'manifest.json', 'icon.svg', ...JS];
const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !CDN.includes(u.hostname))) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});