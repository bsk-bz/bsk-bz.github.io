const VERSION = "afa9d3334342";

const PREFIX = 'learn:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'SAVE') return;
  event.waitUntil((async () => {
    try {
      const urls = event.data.urls;
      if (!Array.isArray(urls) || !urls.length) throw new Error('No offline pages supplied');
      const scope = self.registration.scope;
      if (urls.some(url => typeof url !== 'string' || !url.startsWith(scope)))
        throw new Error('Offline files must be inside this site');
      const cache = await caches.open(CACHE);
      for (const url of urls) {
        const response = await fetch(url, {cache: 'reload'});
        if (!response.ok) throw new Error('Could not save ' + url);
        await cache.put(url, response);
      }
      event.ports[0].postMessage({ok: true});
    } catch (error) { event.ports[0].postMessage({ok: false, error: String(error)}); }
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    try { return await fetch(event.request); }
    catch (error) {
      const cache = await caches.open(CACHE);
      const url = new URL(event.request.url);
      if (url.pathname.endsWith('/')) url.pathname += 'index.html';
      let saved = await cache.match(event.request) || await cache.match(url.href);
      if (!saved) {
        const previous = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE).reverse();
        for (const key of previous) {
          const snapshot = await caches.open(key);
          saved = await snapshot.match(event.request) || await snapshot.match(url.href);
          if (saved) break;
        }
      }
      return saved || new Response('This page has not been saved offline.', {status: 503});
    }
  })());
});
