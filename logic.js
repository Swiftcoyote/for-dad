// The rules of the gift book. No screen code in here, so it can be tested on its own.

export const COLOURS = ['berry', 'pine', 'night', 'plum', 'rust', 'teal'];
export const PICTURES = ['house', 'phone', 'tv', 'bell', 'bulb', 'car', 'fork', 'umbrella', 'popcorn', 'parcel', 'gift'];

export const monthOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const addMonths = (ym, n) => {
  const [y, m] = ym.split('-').map(Number);
  return monthOf(new Date(y, m - 1 + n, 1));
};
export const firstOf = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1); };

// Leftovers for a month use themselves this many days before it starts, so its rent is covered before it is due.
const lead = config => config.leadDays || 0;
export const useDay = (config, ym) => { const d = firstOf(ym); return new Date(d.getFullYear(), d.getMonth(), 1 - lead(config)); };
// The newest month whose leftovers have used themselves by now. With 7 days, December 25 already counts as January.
export const coveredMonth = (config, now) => monthOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + lead(config)));

export const emptyState = () => ({ v: 1, opened: false, toured: false, events: [], cursor: '', known: null, autoSeen: 0, found: [], scrollSeen: false });

// The hunt: these pictures each hide a surprise. Dad finds Santa in the house first, then the others in any order,
// and finding them all opens Santa's scroll. A gift with any other picture doesn't count.
export const HIDING = ['house', 'umbrella', 'tv', 'phone', 'popcorn', 'parcel'];
export function hunt(state, config) {
  const all = [...new Set(config.vouchers.map(c => c.picture))].filter(p => HIDING.includes(p));
  const missing = all.filter(p => !state.found.includes(p));
  return { total: all.length, found: all.length - missing.length, next: missing.includes('house') ? 'house' : missing[0], done: all.length > 0 && !missing.length };
}
// Returns true if tapping this picture may start its surprise.
export const canPlay = (state, config, picture) => HIDING.includes(picture) && (picture === 'house' || hunt(state, config).next !== 'house');
export function find(state, picture) { if (!state.found.includes(picture)) state.found = [...state.found, picture]; }

// Returns a list of plain-English problems. An empty list means the file is good.
export function problems(c) {
  const out = [];
  if (!c || typeof c !== 'object') return ['The file is not readable.'];
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(c.sneakyFrom || '')) out.push('The month gifts start using themselves should look like 2028-01.');
  if (c.leadDays !== undefined && !(Number.isInteger(c.leadDays) && c.leadDays >= 0 && c.leadDays <= 27)) out.push('The days before the month should be a whole number from 0 to 27.');
  if (!c.words?.one || !c.words?.many) out.push('What to call them is missing.');
  if (typeof c.letter?.locked !== 'string' && (typeof c.letter?.greeting !== 'string' || !Array.isArray(c.letter.paragraphs))) out.push('The letter is missing.');
  if (!Array.isArray(c.vouchers)) return [...out, 'The gift list is missing.'];
  const ids = new Set();
  c.vouchers.forEach((k, i) => {
    const n = k?.title || `Gift ${i + 1}`;
    if (!k || !k.id) return out.push(`${n} has no ID.`);
    if (ids.has(k.id)) out.push(`Two gifts share the ID ${k.id}.`);
    ids.add(k.id);
    if (!k.title) out.push(`Gift ${i + 1} needs a title.`);
    if (!Number.isInteger(k.count) || k.count < 0 || k.count > 60) out.push(`${n} needs a whole number between 0 and 60.`);
    if (k.autoMonths !== undefined && !(Array.isArray(k.autoMonths) && k.autoMonths.length && k.autoMonths.every(m => Number.isInteger(m) && m >= 1 && m <= 12))) out.push(`${n} needs at least one month to use itself in.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k.added || '')) out.push(`${n} needs an added date.`);
  });
  return out;
}

export const usedOf = (state, id) => state.events.filter(e => e.item === id).length;
export const leftOf = (state, c) => Math.max(0, c.count - usedOf(state, c.id));
export const totalLeft = (state, config) => config.vouchers.reduce((n, c) => n + leftOf(state, c), 0);

// The first month this gift may use itself for: the sneaky month, or the next one still to come when it was added.
export function autoStart(config, c) {
  const [y, m, d] = c.added.split('-').map(Number), next = addMonths(coveredMonth(config, new Date(y, m - 1, d)), 1);
  return next > config.sneakyFrom ? next : config.sneakyFrom;
}

const uid = () => Math.random().toString(36).slice(2, 10);

// The month an event covers. Only rent asks Dad for one, because it is due on the 1st.
const monthFor = e => e.kind === 'auto' ? monthOf(new Date(e.at)) : e.month || '';
export const covered = (state, id, month) => state.events.some(e => e.item === id && monthFor(e) === month);
// The two months Dad can pick from: the first ones from this month on that aren't covered yet. pick is the likely one:
// this month on the 1st, and next month after that.
export function monthChoices(state, c, now) {
  const months = [], start = monthOf(now);
  for (let m = start; months.length < 2; m = addMonths(m, 1)) if (!covered(state, c.id, m)) months.push(m);
  return { months, pick: months[0] === start && now.getDate() > 1 ? months[1] : months[0] };
}

export function redeem(state, c, now, note = '', month = '') {
  if (leftOf(state, c) < 1) return null;
  const e = { id: uid(), item: c.id, title: c.title, number: usedOf(state, c.id) + 1, at: now.getTime(), kind: 'dad', note: note.trim().slice(0, 300), sent: false, ...(month && { month }) };
  state.events.push(e);
  return e;
}

// Which gifts use themselves for month m.
// No autoMonths: one every month until they are gone. With autoMonths (such as 3, 6, 9, 12): one in each of those
// months, and if fewer are left than months to come this year, the early months are skipped so the last one is kept.
// A month Dad already used a rent gift for is skipped.
function picks(state, config, m, left) {
  const month = Number(m.slice(5));
  return config.vouchers.filter(c => {
    const n = left(c);
    if (autoStart(config, c) > m || n < 1 || covered(state, c.id, m)) return false;
    return !c.autoMonths || (c.autoMonths.includes(month) && n >= c.autoMonths.filter(x => x >= month).length);
  });
}
// Months spread evenly over the year, ending in December: 4 gives 3, 6, 9, 12.
export const spread = n => Array.from({ length: Math.min(12, Math.max(1, n)) }, (_, i) => Math.round(12 * (i + 1) / Math.min(12, Math.max(1, n))));

// From the sneaky month on, leftover gifts use themselves for each month, on its useDay. An event's date is the month it is for.
// The app may have been closed for months, so this catches up on every month it missed, and each month only once.
export function catchUp(state, config, now) {
  const current = coveredMonth(config, now), made = [];
  let m = state.cursor ? addMonths(state.cursor, 1) : config.sneakyFrom;
  if (m < config.sneakyFrom) m = config.sneakyFrom;
  for (; m <= current; m = addMonths(m, 1)) {
    for (const c of picks(state, config, m, c => leftOf(state, c))) {
      const e = { id: uid(), item: c.id, title: c.title, number: usedOf(state, c.id) + 1, at: firstOf(m).getTime(), kind: 'auto', note: '', sent: false };
      state.events.push(e); made.push(e);
    }
    state.cursor = m;
  }
  return made;
}

// The months for which the gifts still left would use themselves.
export function schedule(state, config, now) {
  const rows = [], left = new Map(config.vouchers.map(c => [c, leftOf(state, c)]));
  let m = addMonths(coveredMonth(config, now), 1);
  if (m < config.sneakyFrom) m = config.sneakyFrom;
  for (; [...left.values()].some(n => n > 0); m = addMonths(m, 1))
    for (const c of picks(state, config, m, c => left.get(c))) { left.set(c, left.get(c) - 1); rows.push({ month: m, item: c }); }
  return rows;
}

// Whole days until the first leftover gift uses itself.
export function daysToSneaky(config, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((useDay(config, config.sneakyFrom) - today) / 864e5);
}

const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));

// A short code in every email. Pasting it into a new phone puts the used gifts back.
export const backupCode = state => b64(JSON.stringify([1, state.cursor, state.events.map(e => [e.id, e.item, e.title, e.number, e.at, e.kind === 'auto' ? 1 : 0, e.note, ...(e.month ? [e.month] : [])])]));
export function fromBackup(code) {
  const [v, cursor, events] = JSON.parse(unb64(code.replace(/\s/g, '')));
  if (v !== 1 || !Array.isArray(events) || typeof cursor !== 'string') throw new Error('bad code');
  return { ...emptyState(), opened: true, toured: true, cursor, autoSeen: events.filter(e => e[5]).length,
    events: events.map(([id, item, title, number, at, auto, note, month]) => ({ id, item, title, number, at, kind: auto ? 'auto' : 'dad', note: note || '', sent: true, ...(month && { month }) })) };
}
// Adds a code to what this phone already knows, so nothing used here is forgotten. An older code from the same phone
// changes nothing. On a new phone, leftovers are counted again from the code, because it didn't know what was used.
export function restore(state, code) {
  const old = fromBackup(code), has = (s, e) => s.events.some(x => x.id === e.id);
  if (old.events.every(e => has(state, e))) return state;
  const mine = state.events.filter(e => e.kind === 'dad' && !has(old, e));
  for (const e of mine) old.events.push({ ...e, number: usedOf(old, e.item) + 1 });
  return { ...state, cursor: old.cursor, autoSeen: old.autoSeen, events: old.events };
}

const day = t => new Date(t).toLocaleDateString('en-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const monthName = t => new Date(t).toLocaleDateString('en-CA', { year: 'numeric', month: 'long' });

// Builds one email for one tap by Dad, or one email for a batch that used themselves.
// The secret phrase goes first, so you can tell a real email from a fake.
export const withPhrase = (phrase, message) => phrase ? `Secret phrase: ${phrase}\n\n${message}` : message;
export function emailFor(events, state, config, version = '', phrase = '') {
  const { one, many } = config.words;
  const dad = events[0].kind === 'dad', e = events[0];
  const left = config.vouchers.map(c => `${c.title}: ${leftOf(state, c)} of ${c.count} left`).join('\n');
  const subject = dad ? `Dad used a ${one}: ${e.title}` : `${events.length} of Dad's ${many} used ${events.length === 1 ? 'itself' : 'themselves'}`;
  const what = dad
    ? `Dad just cashed in "${e.title}" (number ${e.number}).\nWhen: ${day(e.at)}${e.month ? `\nFor: ${monthName(firstOf(e.month))}` : ''}${e.note ? `\nHis note: ${e.note}` : ''}`
    : `These were left over, so they used themselves:\n${events.map(x => `- ${x.title}, for ${monthName(x.at)}`).join('\n')}`;
  return { subject, message: withPhrase(phrase, `${what}\n\nWhat's left:\n${left}\n\nReference: ${events.map(x => x.id).join(', ')}\n\nKeep this in case Dad changes phones. Paste it under Help, "I have a new phone":\n${backupCode(state)}${version ? `\n\n${version}` : ''}`) };
}

// Unsent events, grouped into the emails they should go out in.
export function outbox(state) {
  const u = state.events.filter(e => !e.sent), auto = u.filter(e => e.kind === 'auto');
  return [...u.filter(e => e.kind === 'dad').map(e => [e]), ...(auto.length ? [auto] : [])];
}
