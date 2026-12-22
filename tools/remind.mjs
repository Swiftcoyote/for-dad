// Runs on GitHub every day. On a reminder day it wakes up each phone, and the phone decides what to say.
// Usage: node tools/remind.mjs [test], with the codes the phones emailed in DADS_PHONE and MY_PHONE.
// Never print a code or an address: this log is public.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { isNudgeDay, readPhoneCode } from '../nudge.js';

const LAST = new URL('../data/last-reminder.txt', import.meta.url), SITE = 'https://swiftcoyote.github.io/for-dad/';
const b64 = s => Buffer.from(s).toString('base64url');

export function pushHeaders({ endpoint, key }, now = Date.now()) {
  const head = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), body = b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: SITE }));
  const signer = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', ...key }, format: 'jwk' });
  const seal = sign('sha256', Buffer.from(`${head}.${body}`), { key: signer, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  const open = Buffer.concat([Buffer.from([4]), Buffer.from(key.x, 'base64url'), Buffer.from(key.y, 'base64url')]).toString('base64url');
  // A phone that is off or offline still gets it within five days.
  return { Authorization: `vapid t=${head}.${body}.${seal}, k=${open}`, TTL: String(5 * 86400), Urgency: 'high' };
}

async function send(name, code) {
  let phone;
  try { phone = readPhoneCode(code); } catch { console.log(`${name}: that isn't a whole code. Copy all of it from the email and save it again.`); return false; }
  for (const wait of [5, 20, 60, 0]) {
    let status = 0;
    try { status = (await fetch(phone.endpoint, { method: 'POST', headers: pushHeaders(phone), signal: AbortSignal.timeout(20000) })).status; } catch { /* no answer */ }
    if (status >= 200 && status < 300) { console.log(`${name}: sent.`); return true; }
    if ([400, 401, 403, 404, 410].includes(status)) { console.log(`${name}: refused (${status}). Reminders were turned off on that phone, or it has a newer code.`); return false; }
    if (!wait) console.log(`${name}: no luck after four tries (${status || 'no answer'}).`);
    await new Promise(r => setTimeout(r, wait * 1000));
  }
  return false;
}

async function main() {
  const test = process.argv[2] === 'test', now = new Date(), today = now.toLocaleDateString('en-CA');
  const config = JSON.parse(readFileSync(new URL('../data/vouchers.json', import.meta.url)));
  if (!test && !isNudgeDay(config, now)) return console.log(`${today} is not a reminder day.`);
  if (!test && readFileSync(LAST, 'utf8').trim() === today) return console.log(`Already sent today, ${today}.`);
  const phones = ['MY_PHONE', 'DADS_PHONE'].filter(n => process.env[n]?.trim());
  if (!phones.length) { console.log('No phone is set up yet.'); process.exitCode = test ? 1 : 0; return; }
  const sent = await Promise.all(phones.map(n => send(n, process.env[n])));
  if (!test && sent.at(-1)) writeFileSync(LAST, `${today}\n`);
  if (sent.includes(false)) process.exitCode = 1; // GitHub emails the owner
}
if (process.argv[1]?.endsWith('tools/remind.mjs')) await main();
