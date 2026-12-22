// The outbox. Used by the app and by the service worker, so Android can send a waiting email
// when the signal comes back, even if the app is closed.
const BOX = 'for-dad-mail', url = (kind, id) => new URL(`mail/${kind}/${id}`, self.location.origin).href;
const locked = fn => navigator.locks ? navigator.locks.request('for-dad-mail', fn) : fn();

// mails: [{ id, body }]. Returns the ids that have been sent. Only one place sends at a time, so nothing goes twice.
export const exchange = mails => locked(async () => {
  const box = await caches.open(BOX), sent = [];
  for (const m of mails) {
    if (await box.match(url('sent', m.id))) sent.push(m.id);
    else await box.put(url('waiting', m.id), new Response(JSON.stringify(m)));
  }
  await deliver(box, sent);
  return sent;
});
export const forget = ids => locked(async () => { const box = await caches.open(BOX); for (const id of ids) await box.delete(url('sent', id)); });

// Sends everything waiting. Throws if something is still waiting, so Android tries again later.
export const sendWaiting = () => locked(async () => {
  const box = await caches.open(BOX); await deliver(box, []);
  if ((await box.keys()).some(r => r.url.includes('/mail/waiting/'))) throw new Error('still waiting');
});

async function deliver(box, sent) {
  for (const req of await box.keys()) {
    if (!req.url.includes('/mail/waiting/')) continue;
    const m = await (await box.match(req)).json(), stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', signal: stop.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(m.body) });
      if (!r.ok || !(await r.json()).success) return;
    } catch { return; } finally { clearTimeout(t); }
    await box.put(url('sent', m.id), new Response('')); await box.delete(req); sent.push(m.id);
  }
}
