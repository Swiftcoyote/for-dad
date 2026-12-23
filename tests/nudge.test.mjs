import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPublicKey, verify, webcrypto } from 'node:crypto';
import * as L from '../logic.js';
import { isNudgeDay, nudgeFor, phoneCode, readPhoneCode } from '../nudge.js';
import { pushHeaders } from '../tools/remind.mjs';
const config = () => JSON.parse(readFileSync(new URL('../data/vouchers.json', import.meta.url)));
const D = (y, m, d, h = 10) => new Date(y, m - 1, d, h), of = (c, id) => c.vouchers.find(x => x.id === id);

test('two reminder days a month in 2027, one in 2028, then none', () => {
  const c = config(), days = [];
  for (const d = D(2026, 12, 26); d < D(2030, 1, 1); d.setDate(d.getDate() + 1)) if (isNudgeDay(c, d)) days.push(d.toLocaleDateString('en-CA'));
  assert.deepEqual(days.slice(0, 5), ['2027-01-01', '2027-01-25', '2027-02-01', '2027-02-22', '2027-03-01']);
  assert.equal(days.filter(d => d.startsWith('2027')).length, 24);
  assert.equal(days.filter(d => d.startsWith('2028')).length, 11);
  assert.ok(days.includes('2027-12-25') && !days.includes('2028-01-01')); assert.equal(days.at(-1), '2028-11-24');
});
test('rent a week ahead, bills on the 1st taking turns, insurance in August', () => {
  const c = config(), s = L.emptyState(), on = (m, d) => nudgeFor(c, s, D(2027, m, d)).item;
  for (let m = 1; m <= 11; m++) assert.equal(nudgeFor(c, s, L.useDay(c, L.addMonths('2027-01', m))).item, 'free-rent');
  assert.deepEqual([1, 2, 3, 4, 8].map(m => on(m, 1)), ['half-bell-bill', 'half-rogers-bill', 'free-netflix', 'free-prime', 'tenant-insurance']);
  assert.match(nudgeFor(c, s, D(2027, 1, 25)).body, /^Rent is due in a week\./);
  assert.match(nudgeFor(c, s, D(2027, 1, 28)).body, /^Rent is due in 4 days\./); // it was off or offline
});
test('never a gift he just used or ran out of', () => {
  const c = config(), s = L.emptyState();
  L.redeem(s, of(c, 'free-rent'), D(2027, 1, 20)); assert.notEqual(nudgeFor(c, s, D(2027, 1, 25)).item, 'free-rent');
  assert.equal(nudgeFor(c, s, D(2027, 2, 22)).item, 'free-rent');
  for (let i = 0; i < 4; i++) L.redeem(s, of(c, 'half-rogers-bill'), D(2026, 12, 26));
  assert.equal(nudgeFor(c, s, D(2027, 2, 1)).item, 'free-netflix');
  const all = L.emptyState(); for (const v of c.vouchers) for (let i = 0; i < v.count; i++) L.redeem(all, v, D(2027, 1, 2));
  assert.ok(nudgeFor(c, all, D(2027, 3, 1)).body);
});
test('from Christmas Day 2027 it only says which gifts are being used, and for which month', () => {
  const c = config(), s = L.emptyState(), on = (y, m, d) => nudgeFor(c, s, D(y, m, d));
  assert.doesNotMatch(on(2027, 12, 24).body, /being used/);
  assert.deepEqual(on(2027, 12, 25), { title: 'Merry Christmas, Dad!', body: 'These gifts are being used for January: One Month of Free Rent and 50% Off Your Rogers Bill.', item: '' });
  assert.equal(s.events.length, 0); // it only looks
  assert.match(on(2028, 1, 3).body, /for January: .*Rogers/); // the phone was off for days
  const feb = on(2028, 1, 25); assert.match(feb.body, /^These gifts are being used for February: .*Netflix\.$/);
  L.catchUp(s, c, D(2028, 1, 25)); assert.deepEqual(on(2028, 1, 25), feb); // the app was opened first
  assert.match(on(2028, 11, 24).body, /for December: .*Rent.*Bell.*Rogers.*Netflix.*Prime/);
});
test('in 2028 it has words for one gift, a month with none, and nothing left', () => {
  const c = config(), s = L.emptyState(); c.vouchers = [of(c, 'half-bell-bill')];
  assert.equal(nudgeFor(c, s, D(2028, 2, 23)).body, 'This gift is being used for March: 50% Off Your Bell Bill.');
  assert.equal(nudgeFor(c, s, D(2028, 1, 25)).body, 'No gifts are being used for February. You still have 4 left.');
  for (let i = 0; i < 4; i++) L.redeem(s, c.vouchers[0], D(2027, 5, 1));
  assert.match(nudgeFor(c, s, D(2028, 1, 25)).body, /every last gift/);
});
test('a gift added in the workshop has words too', () => {
  const c = config(); c.vouchers = [{ id: 'x', title: 'Dinner Out', count: 2, added: '2027-01-01' }];
  assert.match(nudgeFor(c, L.emptyState(), D(2027, 2, 1)).body, /Dinner Out/);
});
test('the code survives an email, and the push is signed with the phone\'s own key', async () => {
  const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), { x, y, d } = await webcrypto.subtle.exportKey('jwk', pair.privateKey);
  const phone = { endpoint: 'https://push.example.com/abc', key: { x, y, d } };
  assert.deepEqual(readPhoneCode(phoneCode(phone).replace(/(.{70})/g, '$1\n ')), phone);
  assert.throws(() => readPhoneCode(phoneCode(phone).slice(0, 90)));
  const [, t, k] = pushHeaders(phone).Authorization.match(/^vapid t=(.+), k=(.+)$/), [h, b, sig] = t.split('.');
  assert.equal(JSON.parse(Buffer.from(b, 'base64url')).aud, 'https://push.example.com'); assert.equal(Buffer.from(k, 'base64url').length, 65);
  assert.ok(verify('sha256', Buffer.from(`${h}.${b}`), { key: createPublicKey({ key: { kty: 'EC', crv: 'P-256', x, y }, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')));
});
test('insurance only the month before its own, no rent already covered, and both Prime messages', () => {
  const c = config(), s = L.emptyState(); for (const v of c.vouchers) if (v.id !== 'tenant-insurance') for (let i = 0; i < v.count; i++) L.redeem(s, v, D(2027, 1, 2));
  assert.equal(nudgeFor(c, s, D(2027, 3, 1)).item, ''); assert.equal(nudgeFor(c, s, D(2027, 8, 1)).item, 'tenant-insurance');
  const t = L.emptyState(); L.redeem(t, of(c, 'free-rent'), D(2027, 1, 5), '', '2027-02'); assert.notEqual(nudgeFor(c, t, D(2027, 1, 25)).item, 'free-rent');
  const e = L.emptyState(), said = [4, 12].map(m => nudgeFor(c, e, D(2027, m, 1))); assert.ok(said.every(n => n.item === 'free-prime')); assert.notEqual(said[0].title, said[1].title);
});
