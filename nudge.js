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

// Once leftovers use themselves, the pop-up only says which ones are being used, and for which month.
function usedToday(config, state, now) {
  const covered = L.coveredMonth(config, now), month = L.firstOf(covered).toLocaleDateString('en-CA', { month: 'long' });
  // The app may not have been opened yet today, so this catches up on a copy.
  const s = structuredClone(state); L.catchUp(s, config, now);
  const gifts = s.events.filter(e => e.kind === 'auto' && L.monthOf(new Date(e.at)) === covered).map(e => e.title), left = L.totalLeft(s, config);
  const title = now.getMonth() === 11 && now.getDate() === 25 ? 'Merry Christmas, Dad!' : 'Just a reminder, Dad';
  const body = gifts.length ? `${gifts.length === 1 ? 'This gift is' : 'These gifts are'} being used for ${month}: ${new Intl.ListFormat('en-CA').format(gifts)}.`
    : left ? `No gifts are being used for ${month}. You still have ${left} left.` : 'You used every last gift. Well done!';
  return { title, body, item: '' };
}

// What the pop-up says on this phone today. A push has to show something, so this always returns something.
export function nudgeFor(config, state, now) {
  const month = L.monthOf(now), next = L.addMonths(month, 1), days = Math.round((L.firstOf(next) - midnight(now)) / DAY);
  const have = config.vouchers.filter(c => L.leftOf(state, c)), turn = now.getFullYear() * 12 + now.getMonth();
  // An even number of messages needs a slower count, or a gift whose turn is every fourth month always gets the same one.
  const pick = (list, n) => list?.length ? list[(list.length % 2 ? n : n >> 3) % list.length] : null;
  if (midnight(now) >= L.useDay(config, config.sneakyFrom)) return usedToday(config, state, now);
  const recent = c => state.events.some(e => e.item === c.id && now - e.at < 14 * DAY && now - e.at > -DAY);
  const rent = have.find(c => c.dueFirst && !recent(c) && !L.covered(state, c.id, next)), bills = config.vouchers.filter(c => !c.dueFirst);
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
  const c = due || [...queue.slice(start), ...queue.slice(0, start)].find(open);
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
