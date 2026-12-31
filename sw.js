// Keeps the app's own files on the iPad so it opens with no signal.
// Bump VERSION whenever index.html changes so the iPad picks up the update.
const VERSION = 'v15';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'usb-camera/index.html', 'usb-camera/icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^v\d+$/.test(k) && k !== VERSION)   // leave the USB Camera app's own files alone
    .map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// no-cache: always ask the site for changes; GitHub Pages otherwise lets the iPad reuse a copy for 10 minutes
// network first (so updates show up when there is signal), cached copy when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // the USB camera screen opens from the saved copy at once, also on a weak signal
  if (new URL(e.request.url).pathname.includes('/usb-camera/index.html')) {
    e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
