// Service Worker für die Web-Version (PWA).
// - Programmteile (/_expo/, /assets/, /icons/) haben eindeutige Namen: einmal laden, dann aus dem Speicher.
// - Seiten: zuerst aus dem Internet, ohne Verbindung die gespeicherte Startseite.
// - Daten von Supabase werden NIE gespeichert (immer frisch, persönliche Daten bleiben nicht liegen).
const CACHE = 'motoallabout-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add('/')).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  if (/^\/(_expo|assets|icons)\//.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});

// ---------------------------------------------------------------------
// Erinnerungen per Web-Push (WS5). Der Server schickt {title, body, url, tag}.
// ---------------------------------------------------------------------
function safePath(url) {
  // nur Pfade innerhalb der App öffnen
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') ? url : '/home';
}

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'MotoAllAbout', {
      body: data.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: data.tag || undefined,
      data: { url: safePath(data.url) },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(safePath(event.notification.data && event.notification.data.url), self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(self.location.origin));
      if (open) {
        return open.focus().then((c) => (c && 'navigate' in c ? c.navigate(target).catch(() => c) : c));
      }
      return self.clients.openWindow(target);
    }),
  );
});
