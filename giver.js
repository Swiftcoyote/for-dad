import * as L from './logic.js';
import { KEY_STORE, keyFrom, lock, unlock } from './lock.js';
const $ = q => document.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const FILE = 'data/vouchers.json';
let c, plain = null, key = '', phrase = '', sure = false;

const NAMES = { berry: 'Red', pine: 'Green', night: 'Blue', plum: 'Purple', rust: 'Orange', teal: 'Teal', house: 'House', phone: 'Phone', tv: 'TV', bell: 'Bell', bulb: 'Lights', car: 'Car', fork: 'Dinner', umbrella: 'Umbrella', popcorn: 'Popcorn', parcel: 'Parcel', gift: 'Present' };
const pick = (list, v) => list.map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${NAMES[x]}</option>`).join('');

const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const monthsHTML = k => MON.map((n, j) => `<button data-m="${j + 1}" aria-pressed="${!k.autoMonths || k.autoMonths.includes(j + 1)}">${n}</button>`).join('');
function list() {
  $('#list').innerHTML = c.vouchers.map((k, i) => `<div class="edit" data-i="${i}">
    <label for="t${i}">Title</label><input type="text" id="t${i}" data-f="title" value="${esc(k.title)}">
    <label for="d${i}">What it says</label><input type="text" id="d${i}" data-f="description" value="${esc(k.description)}">
    <label for="n${i}">How many</label><div class="step"><button data-n="-1" aria-label="One fewer">−</button><input type="number" id="n${i}" data-f="count" min="0" max="60" value="${k.count}"><button data-n="1" aria-label="One more">+</button></div>
    <div class="two"><label>Colour<select data-f="colour" id="c${i}">${pick(L.COLOURS, k.colour)}</select></label><label>Picture<select data-f="picture" id="p${i}">${pick(L.PICTURES, k.picture)}</select></label></div>
    <div><b>Leftovers use themselves for</b><div class="months">${monthsHTML(k)}</div><button class="link" data-spread>Spread evenly, ending in December</button></div>
    <button class="link del" data-del>Remove this gift</button></div>`).join('');
}
const today = () => { const d = new Date(); return `${L.monthOf(d)}-${String(d.getDate()).padStart(2, '0')}`; };

function past() { const v = $('#code').value.trim(); if (!v) return L.emptyState(); try { return L.fromBackup(v); } catch { return null; } }
function plan() {
  const s = past(); if (!s) return null;
  const by = new Map();
  L.schedule(s, c, new Date()).forEach(r => by.set(r.month, [...(by.get(r.month) || []), r.item.title]));
  return [...by];
}
const monthName = m => L.firstOf(m).toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });

// Scrambles the letter and the phrase again before anything is saved.
async function relock() {
  if (!key) return;
  c.letter = await lock(plain, key);
  const p = phrase.trim();
  if (p) c.phrase = await lock(p, key); else delete c.phrase;
}
async function check() {
  await relock();
  const p = L.problems(c), bad = p.length > 0;
  $('#bad').innerHTML = bad ? `<div class="bad">${p.map(esc).join('<br>')}</div>` : '';
  $('#save').disabled = bad;
  if (!bad) {
    const rows = plan();
    $('#plan').innerHTML = !rows ? "<li>That code didn't work. Copy all of it from the email.</li>" : rows.map(([m, t]) => `<li><b>${L.useDay(c, m).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}</b><span>For ${monthName(m)}: ${t.map(esc).join(' + ')}</span></li>`).join('') || '<li>Nothing left over.</li>';
    try { localStorage.setItem('for-dad-draft', JSON.stringify(c)); } catch { /* preview shows the saved list */ }
  }
}

const text = () => JSON.stringify(c, null, 2) + '\n';
function editUrl() {
  const m = location.hostname.match(/^([^.]+)\.github\.io$/), repo = location.pathname.split('/')[1];
  return m && repo ? `https://github.com/${m[1]}/${repo}/edit/main/${FILE}` : '';
}
async function openLetter(k, asked) {
  plain = await unlock(c.letter, k); key = plain && c.letter.locked ? k : '';
  $('#openletter').hidden = !plain; $('#lockedletter').hidden = !!plain;
  $('#openphrase').hidden = !key; $('#lockedphrase').hidden = !!key;
  if (!plain) { if (asked) say("That link didn't work. Copy all of it and try again."); return; }
  if (key) { localStorage.setItem(KEY_STORE, key); phrase = c.phrase?.locked ? await unlock(c.phrase, key) || '' : ''; $('#phrase').value = phrase; }
  for (const f of ['greeting', 'closing', 'signature']) $(`#${f}`).value = plain[f] || '';
  $('#paras').value = plain.paragraphs.join('\n\n');
}
function say(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 3000); }

document.addEventListener('input', e => {
  const f = e.target.dataset?.f, id = e.target.id;
  if (f) { const k = c.vouchers[e.target.closest('.edit').dataset.i]; k[f] = f === 'count' ? (e.target.value === '' ? NaN : Number(e.target.value)) : e.target.value; }
  else if (id === 'paras') plain.paragraphs = e.target.value.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
  else if (['greeting', 'closing', 'signature'].includes(id)) plain[id] = e.target.value;
  else if (id === 'phrase') phrase = e.target.value;
  else if (id === 'emailKey') c.emailKey = e.target.value.trim();
  else if (id === 'one' || id === 'many') c.words[id] = e.target.value.trim();
  else if (id === 'sneakyFrom') c.sneakyFrom = e.target.value;
  check();
});

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const box = b.closest('.edit'), k = box && c.vouchers[box.dataset.i];
  if (b.dataset.n) { k.count = Math.min(60, Math.max(0, (k.count || 0) + Number(b.dataset.n))); box.querySelector('[data-f=count]').value = k.count; check(); }
  else if (b.dataset.m || 'spread' in b.dataset) {
    const m = Number(b.dataset.m), on = new Set(k.autoMonths || MON.map((_, j) => j + 1));
    if (m) on.has(m) ? on.delete(m) : on.add(m);
    k.autoMonths = m ? [...on].sort((x, y) => x - y) : L.spread(k.count || 1);
    if (k.autoMonths.length === 12) delete k.autoMonths;
    box.querySelector('.months').innerHTML = monthsHTML(k); check();
  }
  else if ('del' in b.dataset) { const i = Number(box.dataset.i); c.vouchers.splice(i, 1); list(); check(); say(`Removed "${k.title}." Reload the page to undo.`); }
  else if (b.id === 'add') {
    c.vouchers.push({ id: `gift-${Date.now().toString(36)}`, title: 'New gift', description: "It's on me.", count: 1, colour: 'plum', picture: 'gift', added: today() });
    list(); check(); const t = $(`#t${c.vouchers.length - 1}`); t.focus(); t.select();
  }
  else if (b.id === 'test') {
    const s = $('#testsay');
    if (!c.emailKey) { s.textContent = 'Paste your key first.'; return; }
    s.textContent = 'Sending…';
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: c.emailKey, from_name: "Gifts for Dad", subject: 'Test: Dad used a gift', message: L.withPhrase(phrase.trim(), "It works. This is where you'll hear about it when Dad uses a gift.") }) });
      const d = await r.json();
      s.textContent = r.ok && d.success ? "Sent. Check your inbox and your spam folder." : `It was refused: ${d.message || d.body?.message || 'Check the key.'}`;
    } catch { s.textContent = "Couldn't reach the email service. Check your internet and try again."; }
  }
  else if (b.id === 'cal') {
    const rows = plan(); if (!rows?.length) return say('There are no dates to add.');
    const ics = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const ev = (d, t) => { const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), f = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`;
      return ['BEGIN:VEVENT', `UID:for-dad-${f(d)}`, `DTSTAMP:${f(new Date())}T000000Z`, `DTSTART;VALUE=DATE:${f(d)}`, `DTEND;VALUE=DATE:${f(n)}`, `SUMMARY:${ics(t)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT']; };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gift workshop//EN', ...ev(L.firstOf(L.monthOf(L.useDay(c, rows[0][0]))), "Dad's leftover gifts start using themselves this month"), ...rows.flatMap(([m, t]) => ev(L.useDay(c, m), `Dad's gifts use themselves today: ${t.join(' + ')}, for ${monthName(m)}`)), 'END:VCALENDAR'];
    // Calendar files want lines of 75 bytes or less, with the rest on lines that start with a space.
    const fold = s => { let out = '', n = 0; for (const ch of s) { const w = new TextEncoder().encode(ch).length; if (n + w > 74) { out += '\r\n '; n = 1; } out += ch; n += w; } return out; };
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type: 'text/calendar' })), download: 'for-dad.ics' });
    a.click(); say('Open the downloaded file to add the dates.');
  }
  else if (b.id === 'unlock') openLetter(keyFrom($('#link').value), true);
  else if (b.id === 'again') {
    if (!sure) { sure = true; b.textContent = 'Tap again to start over'; setTimeout(() => { sure = false; b.textContent = 'Start over on this phone'; }, 4000); return; }
    localStorage.removeItem('for-dad'); await caches.delete('for-dad-mail'); await caches.delete('for-dad-nudge'); say('Done. Open the app to unwrap it again.');
  }
  else if (b.id === 'save') {
    await relock();
    let copied = true; try { await navigator.clipboard.writeText(text()); } catch { copied = false; }
    const url = editUrl(), d = $('#sheet');
    d.innerHTML = `<div class="in"><h2>${copied ? 'Copied. Now paste it on GitHub.' : 'Copy this, then paste it on GitHub.'}</h2>
      <ol class="how" style="margin-top:1rem"><li><span><b>Open the file</b>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Open it on GitHub</a>` : `Open <i>${FILE}</i> in your repository and tap the pencil.`}</span></li>
      <li><span><b>Replace everything</b>Select all the text there and paste over it.</span></li>
      <li><span><b>Tap "Commit changes"</b>Dad's app picks it up in a few minutes, the next time he opens it with internet.</span></li></ol>
      <div class="stack"><textarea rows="5" readonly aria-label="The new file">${esc(text())}</textarea><button class="btn quiet" id="shut">Close</button></div></div>`;
    d.showModal();
  }
  else if (b.id === 'shut') $('#sheet').close();
});

const r = await fetch(FILE, { cache: 'no-store' }).catch(() => null);
c = r?.ok ? await r.json().catch(() => null) : null;
if (!c) $('#bad').innerHTML = `<div class="bad">Couldn't read ${FILE}. Check your internet, or look for a typo in the file.</div>`;
else {
  list();
  await openLetter(keyFrom(location.hash) || localStorage.getItem(KEY_STORE) || '');
  $('#emailKey').value = c.emailKey; $('#sneakyFrom').value = c.sneakyFrom; $('#one').value = c.words.one; $('#many').value = c.words.many;
  check();
}
