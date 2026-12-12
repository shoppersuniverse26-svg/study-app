// StudyTrack service worker: শুধু স্থির ফাইল জমা রাখে, ব্যক্তিগত ডেটা (/api) কখনো জমা রাখে না
const V = 'studytrack-v10';
const ASSETS = ['/login.html', '/logo.png', '/emblem.png', '/icon-192.png', '/icon-64.png', '/icon-512.png', '/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok && !res.redirected) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match('/login.html')))
  );
});

// ---------- পুশ নোটিফিকেশন ----------
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'StudyTrack', body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'StudyTrack';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      const vis = cs.filter(c => c.visibilityState === 'visible');
      if (vis.length && d.tag !== 'pomo') {
        // অ্যাপ খোলা: পেজের ভেতরে শব্দসহ দেখানো হবে
        vis.forEach(c => c.postMessage({ type: 'push', title, body: d.body || '', tag: d.tag || '' }));
        return;
      }
      return self.registration.showNotification(title, {
        body: d.body || '',
        icon: '/icon-192.png',
        badge: '/icon-64.png',
        tag: d.tag || 'st',
        renotify: true,
        vibrate: [200, 100, 200],
        data: { url: d.url || '/' }
      });
    })
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      for (const c of cs) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow(url);
    })
  );
});
