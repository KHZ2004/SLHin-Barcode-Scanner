/* global SHELL_VERSION, SHELL_ASSETS */
const scope = new URL(self.registration.scope);
const scopedPath = file => new URL(file, scope).pathname;
const cachePrefix = 'slh-stock-shell-' + encodeURIComponent(scope.pathname) + '-';
const cacheName = cachePrefix + SHELL_VERSION;
const shellAssets = SHELL_ASSETS.map(scopedPath);
const navigationPaths = ['', 'index.html', 'scanner', 'settings', 'barcode-test'].map(scopedPath);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shellAssets)));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(names => Promise.all(names.filter(name => name !== cacheName && (
      name.startsWith(cachePrefix) || (scope.pathname === '/' && /^slh-stock-shell-[a-f0-9]{16}$/.test(name))
    )).map(name => caches.delete(name)))),
    self.clients.claim(),
  ]));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate' && navigationPaths.includes(url.pathname)) {
    event.respondWith(fetch(event.request).catch(async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(scopedPath('index.html'))) ?? Response.error();
    }));
    return;
  }
  if (!url.search && shellAssets.includes(url.pathname)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(url.pathname)) ?? fetch(event.request)));
  }
});
