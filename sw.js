/* Serve a app a partir da cache (offline). As atualizações são feitas por app.js. */
const CACHE = 'sopa-app';
self.addEventListener('install', e => e.waitUntil((async () => {
  const info = await (await fetch('version.json', {cache: 'reload'})).json();
  const c = await caches.open(CACHE);
  await c.addAll(['version.json', ...info.ficheiros].map(u => new Request(u, {cache: 'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('net')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const r = await c.match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true});
    return r || fetch(e.request);
  })());
});
