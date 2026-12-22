// The rules of the voucher book. No screen code in here, so it can be tested on its own.

export const COLOURS = ['berry', 'pine', 'night', 'plum'];
export const PICTURES = ['house', 'phone', 'bell', 'bulb', 'car', 'fork', 'gift'];

export const monthOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const addMonths = (ym, n) => {
  const [y, m] = ym.split('-').map(Number);
  return monthOf(new Date(y, m - 1 + n, 1));
};
export const firstOf = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1); };

export const emptyState = () => ({ v: 1, opened: false, toured: false, events: [], cursor: '', known: null, autoSeen: 0 });

// Returns a list of plain-English problems. An empty list means the file is good.
export function problems(c) {
  const out = [];
  if (!c || typeof c !== 'object') return ['The file is not readable.'];
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(c.sneakyFrom || '')) out.push('The month vouchers start using themselves should look like 2028-01.');
  if (!c.words?.one || !c.words?.many) out.push('What to call them is missing.');
  if (typeof c.letter?.locked !== 'string' && (typeof c.letter?.greeting !== 'string' || !Array.isArray(c.letter.paragraphs))) out.push('The letter is missing.');
  if (!Array.isArray(c.vouchers)) return [...out, 'The voucher list is missing.'];
  const ids = new Set();
  c.vouchers.forEach((k, i) => {
    const n = k?.title || `Voucher ${i + 1}`;
    if (!k || !k.id) return out.push(`${n} has no id.`);
    if (ids.has(k.id)) out.push(`Two vouchers share the id ${k.id}.`);
    ids.add(k.id);
    if (!k.title) out.push(`Voucher ${i + 1} needs a title.`);
    if (!Number.isInteger(k.count) || k.count < 0 || k.count > 60) out.push(`${n} needs a whole number between 0 and 60.`);
    if (k.autoMonths !== undefined && !(Array.isArray(k.autoMonths) && k.autoMonths.length && k.autoMonths.every(m => Number.isInteger(m) && m >= 1 && m <= 12))) out.push(`${n} needs at least one month to use itself in.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k.added || '')) out.push(`${n} needs an added date.`);
  });
  return out;
}

export const usedOf = (state, id) => state.events.filter(e => e.item === id).length;
export const leftOf = (state, c) => Math.max(0, c.count - usedOf(state, c.id));
export const totalLeft = (state, config) => config.vouchers.reduce((n, c) => n + leftOf(state, c), 0);

// The first month this voucher may use itself: the sneaky month, or the month after it was added if that is later.
export function autoStart(config, c) {
  const next = addMonths(c.added.slice(0, 7), 1);
  return next > config.sneakyFrom ? next : config.sneakyFrom;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export function redeem(state, c, now, note = '') {
  if (leftOf(state, c) < 1) return null;
  const e = { id: uid(), item: c.id, title: c.title, number: usedOf(state, c.id) + 1, at: now.getTime(), kind: 'dad', note: note.trim().slice(0, 300), sent: false };
  state.events.push(e);
  return e;
}

// Which vouchers use themselves in month m.
// No autoMonths: one every month until they are gone. With autoMonths (such as 3, 6, 9, 12): one in each of those
// months, and if fewer are left than months to come this year, the early months are skipped so the last one is kept.
function picks(config, m, left) {
  const month = Number(m.slice(5));
  return config.vouchers.filter(c => {
    const n = left(c);
    if (autoStart(config, c) > m || n < 1) return false;
    return !c.autoMonths || (c.autoMonths.includes(month) && n >= c.autoMonths.filter(x => x >= month).length);
  });
}
// Months spread evenly over the year, ending in December: 4 gives 3, 6, 9, 12.
export const spread = n => Array.from({ length: Math.min(12, Math.max(1, n)) }, (_, i) => Math.round(12 * (i + 1) / Math.min(12, Math.max(1, n))));

// On the 1st of each month from the sneaky month on, leftover vouchers use themselves.
// The app may have been closed for months, so this catches up on every month it missed, and each month only once.
export function catchUp(state, config, now) {
  const current = monthOf(now), made = [];
  let m = state.cursor ? addMonths(state.cursor, 1) : config.sneakyFrom;
  if (m < config.sneakyFrom) m = config.sneakyFrom;
  for (; m <= current; m = addMonths(m, 1)) {
    for (const c of picks(config, m, c => leftOf(state, c))) {
      const e = { id: uid(), item: c.id, title: c.title, number: usedOf(state, c.id) + 1, at: firstOf(m).getTime(), kind: 'auto', note: '', sent: false };
      state.events.push(e); made.push(e);
    }
    state.cursor = m;
  }
  return made;
}

// The months in which the vouchers still left would use themselves.
export function schedule(state, config, now) {
  const rows = [], left = new Map(config.vouchers.map(c => [c, leftOf(state, c)]));
  let m = addMonths(monthOf(now), 1);
  if (m < config.sneakyFrom) m = config.sneakyFrom;
  for (; [...left.values()].some(n => n > 0); m = addMonths(m, 1))
    for (const c of picks(config, m, c => left.get(c))) { left.set(c, left.get(c) - 1); rows.push({ month: m, item: c }); }
  return rows;
}

// Whole days until the first leftover voucher uses itself.
export function daysToSneaky(config, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((firstOf(config.sneakyFrom) - today) / 864e5);
}

const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));

// A short code in every email. Pasting it into a new phone puts the used vouchers back.
export const backupCode = state => b64(JSON.stringify([1, state.cursor, state.events.map(e => [e.id, e.item, e.title, e.number, e.at, e.kind === 'auto' ? 1 : 0, e.note])]));
export function fromBackup(code) {
  const [v, cursor, events] = JSON.parse(unb64(code.replace(/\s/g, '')));
  if (v !== 1 || !Array.isArray(events) || typeof cursor !== 'string') throw new Error('bad code');
  return { ...emptyState(), opened: true, toured: true, cursor, autoSeen: events.length,
    events: events.map(([id, item, title, number, at, auto, note]) => ({ id, item, title, number, at, kind: auto ? 'auto' : 'dad', note: note || '', sent: true })) };
}

const day = t => new Date(t).toLocaleDateString('en-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const monthName = t => new Date(t).toLocaleDateString('en-CA', { year: 'numeric', month: 'long' });

// Builds one email for one tap by Dad, or one email for a batch that used themselves.
export function emailFor(events, state, config, version = '') {
  const { one, many } = config.words;
  const dad = events[0].kind === 'dad', e = events[0];
  const left = config.vouchers.map(c => `${c.title}: ${leftOf(state, c)} of ${c.count} left`).join('\n');
  const subject = dad ? `Dad used a ${one}: ${e.title}` : `${events.length} of Dad's ${many} used ${events.length === 1 ? 'itself' : 'themselves'}`;
  const what = dad
    ? `Dad just cashed in "${e.title}" (number ${e.number}).\nWhen: ${day(e.at)}${e.note ? `\nHis note: ${e.note}` : ''}`
    : `These were left over, so they used themselves:\n${events.map(x => `- ${x.title}, for ${monthName(x.at)}`).join('\n')}`;
  return { subject, message: `${what}\n\nWhat's left\n${left}\n\nReference: ${events.map(x => x.id).join(', ')}\n\nKeep this in case Dad changes phones. Paste it under Help, "I have a new phone":\n${backupCode(state)}${version ? `\n\n${version}` : ''}` };
}

// Unsent events, grouped into the emails they should go out in.
export function outbox(state) {
  const u = state.events.filter(e => !e.sent), auto = u.filter(e => e.kind === 'auto');
  return [...u.filter(e => e.kind === 'dad').map(e => [e]), ...(auto.length ? [auto] : [])];
}
