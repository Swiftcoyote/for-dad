// The reminders. The rules at the top are shared by the app, the service worker and the daily sender on GitHub.
import * as L from './logic.js';

const DAY = 864e5, midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Two a month: the 1st (a bill), and leadDays before the next 1st (rent). Once leftovers use themselves, only the
// second one is left, on the day they do. They stop after the first year of that.
export function isNudgeDay(config, now) {
  const next = L.addMonths(L.monthOf(now), 1), first = L.useDay(config, config.sneakyFrom), today = midnight(now);
  if (next > L.addMonths(config.sneakyFrom, 11)) return false;
  return +today === +L.useDay(config, next) || (now.getDate() === 1 && today < first);
}

// What the pop-up says on this phone today. A push has to show something, so this always returns something.
export function nudgeFor(config, state, now) {
  const month = L.monthOf(now), next = L.addMonths(month, 1), days = Math.round((L.firstOf(next) - midnight(now)) / DAY);
  const have = config.vouchers.filter(c => L.leftOf(state, c)), turn = now.getFullYear() * 12 + now.getMonth();
  const pick = (list, n) => list?.length ? list[n % list.length] : null;
  if (midnight(now) >= L.useDay(config, config.sneakyFrom)) {
    const christmas = month.endsWith('-12') && now.getDate() >= 24;
    if (!have.some(c => c.dueFirst)) return { title: christmas ? 'Merry Christmas, Dad!' : 'Psst, Dad', body: 'Tap to see what your gifts are up to.', item: '' };
    return { title: christmas ? 'Merry Christmas, Dad!' : 'Something sneaky happened, Dad', body: `Rent for ${L.firstOf(next).toLocaleDateString('en-CA', { month: 'long' })} just took care of itself. Tap to see.`, item: '' };
  }
  const recent = c => state.events.some(e => e.item === c.id && now - e.at < 14 * DAY && now - e.at > -DAY);
  const rent = have.find(c => c.dueFirst && !recent(c)), bills = config.vouchers.filter(c => !c.dueFirst);
  const say = (c, set = c.nudges) => { const [title, body] = pick(set, turn) || ['A gift is waiting, Dad', `This could be the day for "${c.title}."`]; return { title, body, item: c.id }; };
  if (rent && days <= 10) {
    const n = say(rent), when = days === 1 ? 'tomorrow' : days === 7 ? 'in a week' : `in ${days} days`;
    if (month.endsWith('-12') && now.getDate() === 25) n.title = 'Merry Christmas, Dad!';
    return { ...n, body: `Rent is due ${when}. ${n.body}` };
  }
  // A once-a-year gift gets the month before its own. The others take turns.
  const yearly = c => c.count === 1 && c.autoMonths?.length === 1, open = c => have.includes(c) && !recent(c);
  const due = bills.find(c => yearly(c) && open(c) && c.autoMonths[0] === Number(next.slice(5)));
  const queue = bills.filter(c => !yearly(c)), start = queue.length && turn % queue.length;
  const c = due || [...queue.slice(start), ...queue.slice(0, start)].find(open) || bills.find(open);
  if (c) { const n = say(c); if (month.endsWith('-01') && now.getDate() === 1) n.title = 'Happy New Year, Dad!'; return n; }
  return { title: 'Hi, Dad', body: have.length ? 'Your gifts are here whenever you want one.' : 'You used every last gift. Well done!', item: '' };
}

/* ---------- on the phone ---------- */
// The service worker can't read what the app saves, so the app leaves it a copy here.
const BOX = 'for-dad-nudge', SPOT = () => new URL('nudge/state', self.location.origin).href;
export const leaveCopy = async state => { await (await caches.open(BOX)).put(SPOT(), new Response(JSON.stringify(state))); };
export const readCopy = async () => { const r = await (await caches.open(BOX)).match(SPOT()); return r ? r.json() : null; };

export const show = (reg, n) => reg.showNotification(n.title, { body: n.body, icon: 'icons/icon-192.png', badge: 'icons/badge.png', tag: 'nudge', renotify: true, data: { item: n.item } });

const to64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// Signs this phone up, or finds that it still is. saved is what this returned last time. Each phone makes its own key,
// so the code it emails is all that GitHub needs.
export async function signUp(reg, saved) {
  const sub = await reg.pushManager.getSubscription();
  if (sub && saved?.endpoint === sub.endpoint) return saved;
  if (sub) await sub.unsubscribe();
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const { x, y, d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const { endpoint } = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)) });
  return { endpoint, key: { x, y, d } };
}
export const signOff = async reg => { await (await reg.pushManager.getSubscription())?.unsubscribe(); };

export const phoneCode = s => to64(new TextEncoder().encode(JSON.stringify([1, s.endpoint, s.key.x, s.key.y, s.key.d])));
export function readPhoneCode(code) {
  const [v, endpoint, x, y, d] = JSON.parse(new TextDecoder().decode(from64(code.replace(/\s/g, ''))));
  if (v !== 1 || !/^https:\/\//.test(endpoint) || !x || !y || !d) throw new Error('bad code');
  return { endpoint, key: { x, y, d } };
}
