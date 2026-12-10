// The preview has moved into the main app. This replacement worker retires the old preview on any phone that
// still has it: it removes only the preview's own files from the offline cache (the main app shares the cache
// name, so its files are left alone), unregisters itself, and sends any open preview page to the main app.

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (!name.startsWith('vocal-practice-')) continue;
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        if (new URL(request.url).pathname.includes('/preview/')) await cache.delete(request);
      }
    }
    // Take over any open preview page (a worker can only redirect pages it controls), send it to the main app,
    // then step aside for good.
    await self.clients.claim();
    const mainApp = new URL('../', self.registration.scope).href;
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await Promise.all(pages.map((client) => client.navigate(mainApp).catch(() => {})));
    await self.registration.unregister();
  })());
});
