// Logbook: offline use and updates.
// Every file is stored on the phone under one version and served from there, with or without signal.
// Change V whenever any file changes: that's how phones know there's an update.
const V = 'logbook-e673bdf957';
const FILES = ['./', 'LICENSE-Inter.txt', 'LICENSE-RussoOne.txt', 'app.js', 'backup.js', 'data.js', 'fonts.css', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'index.html', 'inter-latin-400-normal.woff2', 'inter-latin-500-normal.woff2', 'inter-latin-600-normal.woff2', 'inter-latin-700-normal.woff2', 'manifest.webmanifest', 'progress.js', 'russo-one-latin-400-normal.woff2', 'style.css', 'wellness.js'];
// 'reload' skips the browser's own cache, so a new version never picks up an old file.
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
// A new version waits until the app says it's a good moment, so it can't interrupt a workout.
self.addEventListener('message', e => { if (e.data === 'update-now') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('logbook-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, base = new URL('./', self.location); if (r.method !== 'GET' || !r.url.startsWith(base.href)) return;
  e.respondWith(caches.open(V).then(c => c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })).then(hit => hit || fetch(r)));
});
