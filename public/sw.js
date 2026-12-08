const CACHE_NAME = 'fluckero-shell-v2';
const CORE_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icons/android-chrome-192x192.png',
  '/icons/android-chrome-512x512.png',
  '/icons/favicon-96x96.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never cache Supabase or external API calls
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('/') || Response.error())
    );
    return;
  }

  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
      )
    );
  }
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Fluckero',
    body: 'Nouvelle activité sur votre cercle professionnel anonyme.',
    route: 'home',
    targetId: undefined,
    tag: 'fluckero-activity',
    renotify: false,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const route = payload.route || 'home';
  const targetUrl = payload.targetId
    ? `/?route=${encodeURIComponent(route)}&targetId=${encodeURIComponent(payload.targetId)}`
    : `/?route=${encodeURIComponent(route)}`;

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/android-chrome-192x192.png',
      badge: '/icons/favicon-96x96.png',
      tag: payload.tag || 'fluckero-activity',
      renotify: Boolean(payload.renotify),
      vibrate: [120, 40, 120],
      data: {
        route,
        targetId: payload.targetId,
        url: targetUrl,
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const route = data.route || 'home';
  const targetId = data.targetId;
  const targetUrl =
    data.url ||
    (targetId
      ? `/?route=${encodeURIComponent(route)}&targetId=${encodeURIComponent(targetId)}`
      : `/?route=${encodeURIComponent(route)}`);

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          return client.focus().then(() => {
            client.postMessage({
              type: 'FLUCKERO_NAVIGATE',
              route,
              targetId,
            });
          });
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
