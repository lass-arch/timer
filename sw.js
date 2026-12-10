'use strict';

const CACHE = 'vacations-offline-v14';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll([
      new Request('./', { cache: 'reload' }),
      new Request('./index.html', { cache: 'reload' }),
      new Request('./manifest.json', { cache: 'reload' })
    ]))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      if (e.request.mode === 'navigate') {
        return caches.match('./index.html').then(idx => idx || fetch(e.request));
      }
      return fetch(e.request).then(resp => {
        if (resp && resp.status === 200 && url.pathname.endsWith('/logo.png')) {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => new Response('', { status: 503 }));
    })
  );
});
