import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../logic.js';
const config = () => JSON.parse(readFileSync(new URL('../data/vouchers.json', import.meta.url)));
const rent = c => c.vouchers[0];
const D = (y, m, d) => new Date(y, m - 1, d, 12);

test('the gift file is valid', () => assert.deepEqual(L.problems(config()), []));

test('nothing uses itself until Christmas Day 2027', () => {
  const s = L.emptyState();
  assert.equal(L.catchUp(s, config(), new Date(2027, 11, 24, 23, 59)).length, 0);
  assert.equal(L.daysToSneaky(config(), D(2027, 12, 24)), 1);
  const made = L.catchUp(s, config(), new Date(2027, 11, 25, 0, 1));
  assert.deepEqual(made.map(e => [e.item, L.monthOf(new Date(e.at))]), [['free-rent', '2028-01'], ['half-rogers-bill', '2028-01']]);
});

test('twelve untouched rents go one a month through 2028, then stop', () => {
  const s = L.emptyState(), c = config();
  c.vouchers = [{ ...rent(c), count: 12 }];
  for (let m = 1; m <= 12; m++) {
    assert.equal(L.catchUp(s, c, D(2028, m, 3)).length, 1);
    assert.equal(L.catchUp(s, c, D(2028, m, 20)).length, 0);
    assert.equal(L.leftOf(s, rent(c)), 12 - m);
  }
  assert.equal(L.catchUp(s, c, D(2029, 5, 1)).length, 0);
});

test('a phone left closed for months catches up', () => {
  const s = L.emptyState(), c = config();
  c.vouchers = [{ ...rent(c), count: 12 }];
  L.redeem(s, rent(c), D(2027, 3, 1)); L.redeem(s, rent(c), D(2027, 4, 1));
  assert.deepEqual(L.catchUp(s, c, D(2028, 3, 9)).map(e => L.monthOf(new Date(e.at))), ['2028-01', '2028-02', '2028-03']);
  assert.equal(L.leftOf(s, rent(c)), 7);
});

test('Dad cannot use more than he has', () => {
  const s = L.emptyState(), c = config(); rent(c).count = 1;
  assert.ok(L.redeem(s, rent(c), D(2027, 1, 1)));
  assert.equal(L.redeem(s, rent(c), D(2027, 1, 2)), null);
});

test('gifts added in 2028 are not used for months before they existed', () => {
  const s = L.emptyState(), c = config();
  c.vouchers = [{ ...rent(c), id: 'new', count: 5, added: '2028-06-10' }];
  assert.equal(L.catchUp(s, c, D(2028, 6, 20)).length, 0);
  assert.equal(L.catchUp(s, c, D(2028, 7, 1)).length, 1);
});

test('topping up an empty gift does not use up past months', () => {
  const s = L.emptyState(), c = config();
  c.vouchers = [{ ...rent(c), count: 1 }];
  L.catchUp(s, c, D(2028, 6, 1));
  rent(c).count = 4;
  assert.equal(L.catchUp(s, c, D(2028, 6, 15)).length, 0);
  assert.equal(L.catchUp(s, c, D(2028, 7, 2)).length, 1);
});

test('the forecast matches what really happens', () => {
  const s = L.emptyState(), c = config();
  const plan = L.schedule(s, c, D(2026, 12, 25)).map(r => r.month + r.item.id).sort();
  const real = L.catchUp(s, c, D(2030, 1, 1)).map(e => L.monthOf(new Date(e.at)) + e.item).sort();
  assert.deepEqual(plan, real);
});

test('a backup code restores used gifts, accents and emoji included', () => {
  const s = L.emptyState(), c = config();
  L.redeem(s, rent(c), D(2027, 2, 1), 'février 🎄');
  const r = L.fromBackup(L.backupCode(s));
  assert.equal(L.leftOf(r, rent(c)), rent(c).count - 1);
  assert.equal(r.events[0].note, 'février 🎄');
  assert.equal(L.outbox(r).length, 0);
  assert.throws(() => L.fromBackup('nonsense'));
});

test('emails: one per tap, one for a batch that used itself', () => {
  const s = L.emptyState(), c = config();
  L.redeem(s, rent(c), D(2027, 2, 1), 'March please'); L.redeem(s, c.vouchers[1], D(2027, 2, 2));
  L.catchUp(s, c, D(2028, 1, 2));
  const box = L.outbox(s);
  assert.equal(box.length, 3); assert.equal(box[2].length, 2);
  assert.match(L.emailFor(box[0], s, c).message, /March please/);
});

test('the secret phrase comes first, and is left out when there is none', () => {
  const s = L.emptyState(), c = config(); L.redeem(s, rent(c), D(2027, 2, 1));
  assert.match(L.emailFor(s.events, s, c, '', 'Red socks').message, /^Secret phrase: Red socks\n\nDad just cashed in/);
  assert.match(L.emailFor(s.events, s, c, '', null).message, /^Dad just cashed in/);
});
test('the phrase in the file is locked', () => { const p = config().phrase; if (p !== undefined) assert.deepEqual(Object.keys(p), ['locked']); });

test('broken files are caught', () => {
  assert.ok(L.problems(null).length);
  const c = config(); c.vouchers[1].id = c.vouchers[0].id; c.vouchers[0].count = 1.5;
  assert.equal(L.problems(c).length, 2);
});

const months = (s, c, id) => L.schedule(s, c, D(2027, 12, 24)).filter(r => r.item.id === id).map(r => r.month);
test('2028 plan: rent every month, bills in their own months, sharing only December', () => {
  const s = L.emptyState(), c = config();
  assert.equal(months(s, c, 'free-rent').length, 12);
  assert.equal(months(s, c, 'free-rent').at(-1), '2028-12');
  const bell = months(s, c, 'half-bell-bill'), rogers = months(s, c, 'half-rogers-bill');
  assert.deepEqual(bell, ['2028-03', '2028-06', '2028-09', '2028-12']);
  assert.deepEqual(rogers, ['2028-01', '2028-04', '2028-08', '2028-12']);
  assert.deepEqual(bell.filter(m => rogers.includes(m)), ['2028-12']);
});
test('2028 plan: Netflix and Prime, sharing only December with each other', () => {
  const s = L.emptyState(), c = config();
  assert.deepEqual(months(s, c, 'free-netflix'), ['2028-02', '2028-05', '2028-10', '2028-12']);
  assert.deepEqual(months(s, c, 'free-prime'), ['2028-03', '2028-07', '2028-11', '2028-12']);
});
test('bills he already used come off the front, so December always has one', () => {
  const s = L.emptyState(), c = config(), bell = c.vouchers.find(x => x.id === 'half-bell-bill');
  L.redeem(s, bell, D(2027, 5, 1)); L.redeem(s, bell, D(2027, 6, 1));
  assert.deepEqual(months(s, c, 'half-bell-bill'), ['2028-09', '2028-12']);
  L.redeem(s, bell, D(2027, 7, 1));
  assert.deepEqual(months(s, c, 'half-bell-bill'), ['2028-12']);
  L.catchUp(s, c, D(2028, 11, 23)); assert.equal(L.leftOf(s, bell), 1);
  L.catchUp(s, c, D(2028, 11, 24)); assert.equal(L.leftOf(s, bell), 0);
});
test('the insurance gift uses itself once, in its renewal month', () => {
  const s = L.emptyState(), c = config();
  assert.deepEqual(months(s, c, 'tenant-insurance'), ['2028-09']);
  L.redeem(s, c.vouchers.find(x => x.id === 'tenant-insurance'), D(2027, 9, 1));
  assert.deepEqual(months(s, c, 'tenant-insurance'), []);
});
test('spreading evenly always ends in December', () => {
  assert.deepEqual(L.spread(4), [3, 6, 9, 12]); assert.deepEqual(L.spread(1), [12]); assert.deepEqual(L.spread(2), [6, 12]);
});
test('the letter opens only with the right key', async () => {
  const { newKey, lock, unlock, keyFrom } = await import('../lock.js');
  const k = newKey(), letter = { greeting: 'Hi', paragraphs: ['été 🎄'] }, shut = await lock(letter, k);
  assert.deepEqual(await unlock(shut, k), letter);
  assert.equal(await unlock(shut, newKey()), null);
  assert.equal(await unlock(shut, ''), null);
  assert.equal(keyFrom(`https://example.com/for-dad/#k=${k}`), k);
});
test('the letter in the file is locked', () => { const l = config().letter; assert.deepEqual(Object.keys(l), ['locked']); });

test('the hunt: Santa first, then any order, and all of them opens the scroll', () => {
  const s = L.emptyState(), c = config();
  assert.deepEqual(L.hunt(s, c), { total: c.vouchers.length, found: 0, next: 'house', done: false });
  assert.equal(L.canPlay(s, c, 'house'), true);
  assert.equal(L.canPlay(s, c, 'tv'), false);
  L.find(s, 'house'); L.find(s, 'house');
  assert.equal(L.hunt(s, c).found, 1);
  assert.equal(L.canPlay(s, c, 'phone'), true);
  assert.equal(L.canPlay(s, c, 'fork'), false);
  L.find(s, 'phone'); L.find(s, 'tv');
  assert.deepEqual(L.hunt(s, c), { total: 6, found: 3, next: 'umbrella', done: false });
  L.find(s, 'umbrella'); assert.equal(L.hunt(s, c).next, 'popcorn');
  L.find(s, 'popcorn'); L.find(s, 'parcel');
  assert.equal(L.hunt(s, c).done, true);
});

test('a gift with no surprise does not count in the hunt', () => {
  const c = config(); c.vouchers.push({ ...rent(c), id: 'x', picture: 'fork' }, { ...rent(c), id: 'y' });
  assert.equal(L.hunt(L.emptyState(), c).total, 6);
});

test('rent asks for a month: next month, or this one on the 1st, and never one that is covered', () => {
  const s = L.emptyState(), c = config(), r = rent(c), ask = (y, m, d) => L.monthChoices(s, r, D(y, m, d));
  assert.deepEqual(ask(2026, 12, 25), { months: ['2026-12', '2027-01'], pick: '2027-01' });
  assert.equal(ask(2027, 2, 1).pick, '2027-02');
  L.redeem(s, r, D(2026, 12, 25), '', '2027-01');
  assert.deepEqual(ask(2026, 12, 26), { months: ['2026-12', '2027-02'], pick: '2027-02' });
  assert.deepEqual(ask(2027, 1, 5), { months: ['2027-02', '2027-03'], pick: '2027-02' });
});
test('a month Dad covered himself is skipped, and the plan agrees', () => {
  const s = L.emptyState(), c = config(), r = rent(c);
  L.redeem(s, r, D(2027, 12, 20), '', '2028-01');
  const plan = months(s, c, 'free-rent'); assert.equal(plan.length, 11); assert.equal(plan[0], '2028-02'); assert.equal(plan.at(-1), '2028-12');
  assert.deepEqual(L.catchUp(s, c, D(2027, 12, 25)).map(e => e.item), ['half-rogers-bill']);
  assert.match(L.emailFor([s.events[0]], s, c).message, /\nFor: January 2028\n/);
  assert.equal(L.fromBackup(L.backupCode(s)).events[0].month, '2028-01');
});
test('a code adds to a phone and never takes anything away', () => {
  const s = L.emptyState(), c = config(), r = rent(c), left = x => L.leftOf(x, r);
  for (let i = 0; i < 5; i++) L.redeem(s, r, D(2027, 1 + i, 2));
  const code = L.backupCode(s);
  L.redeem(s, r, D(2027, 8, 2)); assert.equal(L.restore(s, code), s); assert.equal(left(s), 6); // an older code, same phone
  const n = { ...L.emptyState(), found: ['house'] }; L.redeem(n, r, D(2027, 8, 3)); // a new phone, one used before pasting
  const m = L.restore(n, code); assert.equal(left(m), 6); assert.equal(m.events.at(-1).sent, false); assert.equal(m.events.at(-1).number, 6); assert.deepEqual(m.found, ['house']);
  assert.equal(m.autoSeen, 0); assert.equal(L.catchUp(m, c, D(2027, 12, 25)).length, 2); // so the first Sneaky page still shows
  const late = L.emptyState(); L.catchUp(late, c, D(2028, 3, 1)); // a new phone in 2028 guessed before it had the code
  L.catchUp(s, c, D(2028, 3, 1)); const back = L.restore(late, L.backupCode(s)); L.catchUp(back, c, D(2028, 3, 1));
  assert.equal(L.totalLeft(back, c), L.totalLeft(s, c));
});
