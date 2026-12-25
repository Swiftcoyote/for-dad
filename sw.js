// Keeps the whole app on the phone so it opens with no internet, and picks up changes from GitHub when there is some.
import { BUILD } from './version.js';
import { sendWaiting } from './mail.js';
import { emptyState } from './logic.js';
import { nudgeFor, readCopy, show } from './nudge.js';
const CACHE = `for-dad-build-${BUILD}`;
const FILES = ['./', 'styles.css', 'app.js', 'logic.js', 'pictures.js', 'intro.js', 'egg.js', 'surprises.js', 'data/vouchers.json', 'data/voice.bin', 'mail.js', 'nudge.js', 'version.js', 'lock.js', 'manifest.webmanifest',
  'fonts/alfa.woff2', 'fonts/atkinson.woff2', 'fonts/atkinson-bold.woff2', 'fonts/kalam.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('for-dad-build-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || u.pathname.includes('/giver')) return;
  const key = e.request.mode === 'navigate' ? self.registration.scope : u.origin + u.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(key);
    if (saved && /\/(fonts|icons)\//.test(key)) return saved;
    const live = fetch(key, { cache: 'no-cache' }).then(async r => { if (r.ok) await cache.put(key, r.clone()); return r; });
    live.catch(() => {});
    if (!saved) return live;
    // Good signal: newest version. Weak or no signal: the saved copy after three seconds.
    const slow = new Promise(r => setTimeout(r, 3000, null));
    e.waitUntil(live.catch(() => {}));
    const r = await Promise.race([live.catch(() => null), slow]);
    return r && r.ok ? r : saved;
  })());
});
// Android wakes this when the signal is back, often a little before the internet works. After a failure Android
// waits minutes before asking again, so try a few times now. Then tell the app, if it is open.
async function mail() {
  for (const s of [3, 7, 15, 30, 0]) {
    try { await sendWaiting(); break; } catch (err) { if (!s) throw err; }
    await new Promise(r => setTimeout(r, s * 1000));
  }
  for (const c of await self.clients.matchAll()) c.postMessage('mail');
}
self.addEventListener('sync', e => { if (e.tag === 'mail') e.waitUntil(mail()); });
// A reminder. GitHub only wakes the phone up; the words are picked here, from the gifts he still has.
async function nudge() {
  let n = { title: 'Hi, Dad', body: 'Your gifts are here whenever you want one.', item: '' };
  try {
    const list = await (await caches.open(CACHE)).match(new URL('data/vouchers.json', self.registration.scope));
    n = nudgeFor(await list.json(), { ...emptyState(), ...await readCopy() }, new Date());
  } catch { /* a push has to show something */ }
  await show(self.registration, n);
}
self.addEventListener('push', e => e.waitUntil(nudge()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const item = e.notification.data?.item || '';
  e.waitUntil((async () => {
    const app = (await self.clients.matchAll({ type: 'window' })).find(c => !c.url.includes('/giver'));
    if (!app) return self.clients.openWindow(`./#gift=${encodeURIComponent(item)}`);
    await app.focus().catch(() => {}); app.postMessage({ gift: item });
  })());
});
