// Retire only the former Google Sheets root app cache.
// The existing Supabase subfolder service worker and its push subscriptions stay intact.
const ROOT = new URL('./', self.location.href);
const OLD_PREFIX = 'student-portal-' + ROOT.pathname + '-';
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(OLD_PREFIX)) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.mode !== 'navigate' || url.origin !== ROOT.origin) return;
  if ([ROOT.pathname, new URL('index.html',ROOT).pathname, new URL('dashboard.html',ROOT).pathname].includes(url.pathname)) {
    event.respondWith(Response.redirect(new URL('supabase-portal-preview/', ROOT).href, 302));
  }
});
