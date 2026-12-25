import * as L from './logic.js';
import { picture } from './pictures.js';
import { playIntro, letterHTML } from './intro.js';
import { tapChimney, openEgg } from './egg.js';
import { play, tapped } from './surprises.js';
import { exchange, forget } from './mail.js';
import { leaveCopy, nudgeFor, isNudgeDay, phoneCode, show, signOff, signUp } from './nudge.js';
import { KEY_STORE, keyFrom, unlock, unlockBytes } from './lock.js';
import { EDITION, VERSION, BUILD } from './version.js';

const $ = q => document.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const params = new URLSearchParams(location.search);
// Preview mode: nothing is saved, nothing is emailed, and the date can be changed.
const PREVIEW = !!window.PREVIEW || params.has('preview');
const KEY = 'for-dad', CONF = 'for-dad-list', BIG = 'for-dad-big', NUDGE = 'for-dad-reminders';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
let previewDate = PREVIEW ? new Date(2026, 11, 25, 10) : null;
const now = () => previewDate ? new Date(previewDate) : new Date();
let config, letter = null, voice = null, player = null, state, tab = 'home', fresh = new Set(), busy = false, again = false, tries = 0, retry, tearing = false;
// What to call them, set in data/vouchers.json, so the word can change without touching the code.
const one = () => esc(config.words.one), many = () => esc(config.words.many);
const cap = s => s[0].toUpperCase() + s.slice(1);
const count = n => `${n} ${n === 1 ? one() : many()}`;

const save = () => { if (PREVIEW) return true; leaveCopy(state).catch(() => {}); return store.set(KEY, state); };
const long = t => new Date(t).toLocaleDateString('en-CA', { day: 'numeric', month: 'long', year: 'numeric' });
const monthName = t => new Date(t).toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
const colour = c => L.COLOURS.includes(c.colour) ? c.colour : 'berry';

const savedKey = () => { try { return localStorage.getItem(KEY_STORE) || ''; } catch { return ''; } };
const keepKey = k => { try { localStorage.setItem(KEY_STORE, k); } catch { /* asked again next time */ } };

// The letter read out loud. The times say when each word is spoken. It gives null if there is no recording or it can't be read.
async function loadVoice() {
  if (!config?.voice) return null;
  try {
    const r = await fetch('data/voice.bin'); if (!r.ok) return null;
    return { bytes: await unlockBytes(new Uint8Array(await r.arrayBuffer()), savedKey()), times: config.voice.times };
  } catch { return null; }
}
const getVoice = async () => await (voice ||= loadVoice()) || (voice = null);
function hush() { if (!player) return; player.pause(); URL.revokeObjectURL(player.src); player = null; const b = $('[data-do=hear]'); if (b) b.textContent = 'Hear me read it'; }
async function hear(b) {
  if (player) return hush();
  const v = await getVoice(); if (!v) return toast("I can't play it right now. Try again in a minute.");
  if (!sheet.open || player) return;
  player = new Audio(URL.createObjectURL(new Blob([v.bytes], { type: 'audio/mpeg' })));
  player.onended = hush; b.textContent = 'Stop'; player.play().catch(hush);
}

async function loadConfig() {
  if (window.CONFIG) return window.CONFIG;
  if (params.get('preview') === 'draft') { try { const d = JSON.parse(localStorage.getItem('for-dad-draft')); if (d) return d; } catch { /* use the saved list */ } }
  try {
    const r = await fetch('data/vouchers.json', { cache: 'no-cache' });
    const c = await r.json();
    if (r.ok && !L.problems(c).length) { if (!PREVIEW) store.set(CONF, c); return c; }
  } catch { /* offline, or a typo in the file: keep the last good list */ }
  return config || store.get(CONF);
}

/* ---------- sending ---------- */
// While the app is on the screen it keeps trying, because a phone says it is online a little before the internet works.
const WAITS = [2, 3, 5, 10, 20, 30, 60]; // seconds between tries
async function flush() {
  if (PREVIEW || !config?.emailKey) return;
  if (busy) { again = true; return; }
  clearTimeout(retry); busy = true; again = false;
  let told = 0, changed = false;
  try {
    // Each waiting tap is one email. Gifts that used themselves share one.
    const newAuto = Math.random().toString(36).slice(2, 10), groups = new Map();
    for (const e of state.events.filter(e => !e.sent)) {
      e.mail ||= e.kind === 'dad' ? e.id : newAuto;
      groups.set(e.mail, [...(groups.get(e.mail) || []), e]);
    }
    if (!groups.size) return;
    save();
    // Without the private link's key there is no phrase, but the email still goes.
    const phrase = config.phrase?.locked ? await unlock(config.phrase, savedKey()) : '';
    const mails = [...groups].map(([id, ev]) => ({ id, body: { access_key: config.emailKey, from_name: 'Gifts for Dad', ...L.emailFor(ev, state, config, `${EDITION}\nVersion ${VERSION}, build ${BUILD}`, phrase) } }));
    const sent = await exchange(mails);
    for (const id of sent) for (const e of groups.get(id) || []) { e.sent = changed = true; if (e.kind === 'dad') told++; }
    if (sent.length && save()) await forget(sent);
    // Android sends the rest when the signal is back, even with the app closed.
    if (sent.length < groups.size) (await navigator.serviceWorker?.ready)?.sync?.register('mail').catch(() => {});
  } catch { /* still queued, and tried again next time */ } finally { busy = false; }
  if (told) { if (!tearing) toast('Sent. I know about it now.'); const s = $('#sent'); if (s) s.textContent = 'Sent. I know about it now.'; }
  if (changed) render();
  if (!state.events.some(e => !e.sent)) tries = 0;
  else if (again || state.events.some(e => !e.sent && !e.mail)) flush();
  else if (!document.hidden) retry = setTimeout(flush, WAITS[Math.min(tries++, WAITS.length - 1)] * 1000);
}

let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3500); }

async function sendAsText(e) {
  const text = `I just used a ${config.words.one}: ${e.title}.${e.note ? ` ${e.note}` : ''}`;
  if (navigator.share) { try { await navigator.share({ text }); } catch { /* closed */ } }
  else location.href = `sms:?&body=${encodeURIComponent(text)}`;
}

/* ---------- reminders ---------- */
// store NUDGE: { on, endpoint, key, mailed }. It stays when the present is wrapped again, so the code on GitHub keeps working.
const canNudge = () => !PREVIEW && standalone() && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const nudgesOn = () => !!store.get(NUDGE)?.on && Notification.permission === 'granted';

// Signs up if needed, and emails the code GitHub needs whenever it is new. Safe to call at every start.
let signing = null; // one at a time, so a phone never makes two codes
const keepNudging = () => signing ||= signUpAndMail().finally(() => { signing = null; });
async function signUpAndMail() {
  if (!canNudge() || !config.emailKey || !nudgesOn()) return;
  if (!L.totalLeft(state, config)) return signOff(await navigator.serviceWorker.ready);
  let n = store.get(NUDGE);
  const mine = await signUp(await navigator.serviceWorker.ready, n.endpoint ? n : null);
  if (mine !== n) store.set(NUDGE, n = { on: true, ...mine, mailed: '' });
  if (n.mailed === 'sent') return;
  if (!n.mailed) store.set(NUDGE, n = { ...n, mailed: `nudge-${Math.random().toString(36).slice(2, 10)}` });
  const phrase = config.phrase?.locked ? await unlock(config.phrase, savedKey()) : '';
  const message = L.withPhrase(phrase, `Reminders were just turned on in a phone. They start once GitHub has this code:\n\n${phoneCode(n)}\n\n1. Copy the whole code.\n2. Open https://github.com/Swiftcoyote/for-dad/settings/secrets/actions/new\n3. For Name, type DADS_PHONE if this is Dad's phone, or MY_PHONE if it's yours.\n4. Paste the code under Secret, then tap Add secret.\n\nIf that name is already there, open https://github.com/Swiftcoyote/for-dad/settings/secrets/actions and edit it instead.\n\nKeep the code private. Anyone who has it could make that phone pop up a reminder.`);
  const sent = await exchange([{ id: n.mailed, body: { access_key: config.emailKey, from_name: 'Gifts for Dad', subject: 'Reminders are on: one code to paste', message } }]);
  if (!sent.includes(n.mailed)) return (await navigator.serviceWorker.ready).sync?.register('mail').catch(() => {});
  if (store.set(NUDGE, { ...n, mailed: 'sent' })) await forget(sent);
}

// The question comes once, after the walkthrough. Help has a button for later.
function askToNudge() {
  if (!canNudge() || state.nudgeAsked || nudgesOn() || Notification.permission === 'denied' || !L.totalLeft(state, config) || sheet.open || $('#egg').open || !$('#tour').hidden) return;
  open(`<div class="in"><h2 tabindex="-1" autofocus>Can I send you a nudge?</h2><p>Now and then your phone will pop up a little reminder from me to use a ${one()}. Two a month, at most.</p>
    <p>Tap the button, then tap <b>Allow</b>.</p><div class="stack"><button class="btn" data-do="nudge">Yes, remind me</button><button class="btn quiet" data-do="nonudge">Not now</button></div></div>`);
}
// Stays up until he closes it, so there is time to read it.
function showBlocked() {
  open(`<div class="in"><h2 tabindex="-1" autofocus>Your phone is blocking them</h2><ol class="how" style="margin-top:1rem">
    <li><span><b>Find the app's settings</b>On your Home screen, press and hold Gifts for Dad. Then tap App info.</span></li>
    <li><span><b>Turn on Notifications</b></span></li>
    <li><span><b>Come back here</b>Tap Help, then "Turn on reminders."</span></li></ol><button class="btn" data-close>Okay</button></div>`);
}
async function startNudging() {
  if (sheet.open) sheet.close();
  if (await Notification.requestPermission() !== 'granted') return Notification.permission === 'denied' ? showBlocked() : toast('No problem. You can turn them on under Help.');
  store.set(NUDGE, { ...store.get(NUDGE), on: true });
  $('#v-help').innerHTML = ''; render();
  // The first one comes right away, so he knows what they look like.
  const t = now(), reg = await navigator.serviceWorker.ready;
  await show(reg, isNudgeDay(config, t) ? nudgeFor(config, state, t) : { title: 'It works, Dad!', body: "This is what my reminders look like.", item: '' }).catch(() => {});
  await keepNudging().catch(() => toast("Reminders need the internet to start. They'll finish by themselves next time you open this."));
}
async function stopNudging() {
  store.set(NUDGE, { ...store.get(NUDGE), on: false });
  $('#v-help').innerHTML = ''; render(); toast('Reminders are off.');
  await signOff(await navigator.serviceWorker.ready).catch(() => {});
}
// A tap on a reminder goes to that gift.
async function goToGift(id) {
  if (!state?.toured || sheet.open || !$('#tour').hidden || $('#egg').open) return;
  go('home');
  await Promise.all(['20px Alfa', '20px Atkinson', 'bold 20px Atkinson'].map(x => document.fonts.load(x))).catch(() => {}); // the letters change how tall the tickets are
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); // and the list is laid out again with them
  const el = id && $(`#tickets [data-id="${CSS.escape(id)}"]`);
  if (el) scrollTo(0, scrollY + el.getBoundingClientRect().top - 90);
}

/* ---------- screens ---------- */
function useBy(c) {
  const start = L.autoStart(config, c), last = new Date(L.useDay(config, start) - 864e5);
  if (L.coveredMonth(config, now()) < start) return `Use by ${long(last)}`;
  return `${c.count === 1 ? 'It' : 'The next one'} uses itself for ${monthName(L.firstOf(L.schedule(state, config, now()).find(r => r.item === c).month))}`;
}

function notes() {
  const out = [], waiting = state.events.filter(e => !e.sent && e.kind === 'dad').length, left = L.totalLeft(state, config), days = L.daysToSneaky(config, now());
  if (waiting && !PREVIEW) out.push(`<b>${count(waiting)} waiting to be sent</b>${navigator.onLine ? `I'll hear about ${waiting === 1 ? 'it' : 'them'} soon. Your phone keeps trying by itself.` : `You're offline. ${waiting === 1 ? 'It will send itself' : 'They will send themselves'} when your phone is back online.`}`);
  if (fresh.size) out.push(`<b>You have new ${many()}</b>Look for the yellow New tag below.`);
  if (left && days > 0 && days <= 92) out.push(`<b>${count(left)} left to use</b>${days === 1 ? 'Today is the last day' : `You have ${days} days`} before something sneaky happens.`);
  return out.map(n => `<div class="note">${n}</div>`).join('');
}

// A ragged line across a ticket, a little different at every step, for both sides of the tear.
const RAGS = [2, 6, 3, 7, 4, 1, 5, 3, 7, 2, 5, 1, 6, 4, 7, 3, 5, 2, 6, 1, 4, 7, 2, 5, 3, 6, 1, 5, 2, 7, 4, 2, 6, 3, 5, 1, 7, 4, 6, 2];
const rag = y => RAGS.map((n, i) => `${(i / (RAGS.length - 1) * 100).toFixed(1)}% ${y(n)}`).join(',');
const TORN_TOP = `clip-path:polygon(${rag(n => `calc(100% - ${n}px)`)},100% 0,0 0)`, TORN_STUB = `clip-path:polygon(${rag(n => `${n}px`)},100% 100%,0 100%)`;

function ticketHTML(c) {
  const left = L.leftOf(state, c), panel = `<div class="panel">${picture(c.picture)}${fresh.has(c.id) ? '<span class="new">New</span>' : ''}</div>`;
  // The last one leaves its top piece behind.
  if (!left) return `<article class="ticket ${colour(c)} done" data-id="${esc(c.id)}">
    <div class="top" style="${TORN_TOP}">${panel}<div class="words"><h2>${esc(c.title)}</h2><p class="gone"><b>All used up!</b><span class="stamp" aria-hidden="true">USED</span></p></div></div></article>`;
  return `<article class="ticket ${colour(c)}" data-id="${esc(c.id)}">
    <div class="top">${panel}<div class="words"><h2>${esc(c.title)}</h2><p>${esc(c.description)}</p></div></div>
    <div class="stub"><div class="left"><b>${left}</b><span>left to use<small>${useBy(c)}</small></span></div>
    <div class="pips" aria-hidden="true">${Array.from({ length: c.count }, (_, i) => `<i${i < left ? '' : ' class="gone"'}></i>`).join('')}</div>
    <button class="btn" data-use="${esc(c.id)}">${c.count === 1 ? 'Use it' : 'Use one'}</button></div>${'<div class="under"></div>'.repeat(Math.min(left - 1, 2))}</article>`;
}

// Tears the bottom off a ticket that was just used, showing the next one. It is only for show: the gift is already saved.
async function tear(c) {
  const old = $(`#tickets [data-id="${CSS.escape(c.id)}"]`), stub = old?.querySelector('.stub');
  if (!stub || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  tearing = true; $('#app').inert = true;
  stub.scrollIntoView({ block: 'nearest' });
  const top = stub.offsetTop, tall = old.offsetHeight, box = document.createElement('div');
  box.innerHTML = ticketHTML(c);
  const next = box.firstElementChild, piece = document.createElement('div');
  piece.className = 'piece'; piece.style.top = `${top}px`; piece.setAttribute('aria-hidden', 'true');
  stub.style.cssText = TORN_STUB;
  piece.append(stub); next.append(piece);
  next.classList.add('tearing'); next.style.height = `${tall}px`; // so the tickets below don't jump
  old.replaceWith(next);
  await new Promise(done => setTimeout(done, 2100));
  tearing = false; $('#app').inert = false;
}

function usedHTML() {
  const ev = [...state.events].sort((a, b) => b.at - a.at);
  if (!ev.length) return `<p class="empty">Nothing used yet. Go on, pick one. That's what they're for.</p>`;
  return `<div class="sheetlike"><h2>${cap(many())} you've used</h2><ul class="log">${ev.map(e => `<li><b>${esc(e.title)}</b><span>${e.kind === 'auto' ? `Used itself for ${monthName(e.at)}` : long(e.at)}</span>${e.note ? `<span>Your note: ${esc(e.note)}</span>` : ''}${e.kind === 'dad' && !PREVIEW ? (e.sent ? '<span class="ok">Sent</span>' : `<span class="wait">Waiting to send</span><button class="link" data-text="${esc(e.id)}">Send it as a text message instead</button>`) : ''}</li>`).join('')}</ul></div>`;
}

// The bottom of Help has a clue to the next surprise.
const RIDDLES = {
  house: "A jolly old fellow is trying to hide. Knock five times on the chimney to see who's inside.",
  umbrella: "It's dark under the umbrella. Could someone get the light?",
  tv: "There's something good on TV tonight. Who has the remote?",
  phone: "Santa's helpers have news. Better stay close to the phone.",
  popcorn: "Something's popping. Is it movie time already?",
  parcel: "There's a parcel at the door. What could be inside?"
};

function helpHTML() {
  const sneaky = L.daysToSneaky(config, now()) <= 0;
  const last = long(L.useDay(config, config.sneakyFrom) - 864e5);
  return `<div class="sheetlike"><h2>How to use a ${one()}</h2><ol class="how">
    <li><span><b>Pick a ${one()}</b>Tap ${cap(many())} at the bottom and scroll through them.</span></li>
    <li><span><b>Tap "Use one" or "Use&nbsp;it"</b>You can add a note, like how much the bill is.</span></li>
    <li><span><b>Tap "Yes, use it"</b>I get an email right away.</span></li>
    <li><span><b>That's it</b>I'll take care of the rest. If it's for a bill, show it to me or text me a picture.</span></li></ol>
    <button class="btn pine" data-do="tour">Show me around</button></div>
  <div class="sheetlike"><h2>Questions</h2>
    <details><summary>Do I need the internet?</summary><p>Only to cash one in. You can look at your ${many()} anywhere. If you use one while you're offline, the email waits and sends itself when your phone is back online.</p></details>
    <details><summary>How many can I use in a month?</summary><p>One of each kind. So you can use a rent, a Bell and a Netflix all in the same month, but not two rents. On the 1st, you can use one of each again.</p></details>
    <details><summary>Do they run out of time?</summary><p>${sneaky ? `You can't lose them. Through the year, a week before each month starts, the leftovers take turns using themselves until they're all gone. You can still use them yourself any time.` : `Each one says "Use by ${last}." Only Santa knows what happens after that. Find his hidden secrets and he might tell you.`}</p></details>
    <details><summary>What if I tapped one by mistake?</summary><p>Nothing is used until you tap "Yes, use it." If you did that too, just tell me, and I'll add it back.</p></details>
    <details><summary>Will I get more?</summary><p>Maybe. New ones show up on the ${cap(many())} page by themselves with a yellow New tag.</p></details>
    <details><summary>How do I know you got it?</summary><p>Look on the Used page.</p><ul><li>It says <b>Sent</b> when an email is on its way</li><li>It says <b>Waiting to send</b> if your phone is offline</li></ul></details>
    <details><summary>I have a new phone</summary><p>Ask me for the link and the newest code. Open the link first, then paste the code here.</p><div class="stack"><textarea id="code" rows="3" aria-label="Code from the email" autocomplete="off"></textarea><button class="btn quiet" data-do="restore">Mark the ones I've used</button></div></details></div>
  <div class="sheetlike stack"><h2>More</h2>
    <button class="btn quiet" data-do="big">${document.documentElement.classList.contains('bigger') ? 'Make the words smaller' : 'Make the words bigger'}</button>
    ${canNudge() ? `<button class="btn quiet" data-do="${nudgesOn() ? 'stopnudge' : 'nudge'}">${nudgesOn() ? 'Turn off reminders' : 'Turn on reminders'}</button>` : ''}
    ${letter ? '<button class="btn quiet" data-do="letter">Read my letter</button><button class="btn quiet" data-do="intro">Open the present again</button>' : ''}</div>
  <p class="riddle">${RIDDLES[L.hunt(state, config).next] || "You found every surprise. Knock on the chimney five times whenever you'd like to see Santa again."}</p>
  <p class="ver"><b>${EDITION}</b>Version ${VERSION}, build ${BUILD}</p>`;
}

function render() {
  if (!state || !config) return;
  const left = L.totalLeft(state, config);
  $('header h1').textContent = `Dad's ${cap(config.words.one)} Book`;
  $('nav [data-tab=home] span').textContent = cap(config.words.many);
  $('#total').textContent = left ? `${count(left)} left to use` : 'All used up. Well done!';
  // Nothing on the list may move while a ticket tears.
  if (!tearing) $('#notes').innerHTML = notes();
  if (!tearing) $('#tickets').innerHTML = [...config.vouchers].sort((a, b) => !L.leftOf(state, a) - !L.leftOf(state, b)).map(ticketHTML).join('') || '<p class="empty">Nothing here yet.</p>';
  $('#v-used').innerHTML = usedHTML();
  // Leave Help alone while it is open, so a half-pasted code isn't wiped.
  if (tab !== 'help' || !$('#v-help').innerHTML) $('#v-help').innerHTML = helpHTML();
  for (const v of ['home', 'used', 'help']) $(`#v-${v}`).hidden = v !== tab;
  document.querySelectorAll('nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
function go(t) { tab = t; $('#v-help').innerHTML = ''; render(); scrollTo(0, 0); finale(); }

/* ---------- using a gift ---------- */
const sheet = $('#sheet');
function open(html, cls = '') { sheet.className = cls; sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }

function askToUse(id) {
  const c = config.vouchers.find(x => x.id === id); if (!c) return;
  open(`<div class="in"><h2 tabindex="-1" autofocus>Use "${esc(c.title)}"?</h2><p>${c.count === 1 ? "There's just one of these. I'll get an email that you've used it." : `You have ${L.leftOf(state, c)} left. I'll get an email that you've used one.`}</p>
    <div class="stack"><label for="note">Add a note <small>(only if you want to)</small></label><textarea id="note" rows="2" maxlength="300" placeholder="For example, $80"></textarea>
    <button class="btn" id="yes">Yes, use it</button><button class="btn quiet" data-close>Not yet</button></div></div>`, colour(c));
  $('#yes').onclick = async () => {
    refresh();
    const e = L.redeem(state, c, now(), $('#note').value);
    if (!e) { sheet.close(); return render(); }
    const kept = save();
    const torn = tear(c);
    sheet.close(); render(); flush();
    await torn;
    const how = PREVIEW ? 'This is a preview, so no email was sent.' : !kept ? "This phone couldn't save it, so please tell me yourself." : e.sent ? 'Sent. I know about it now.' : navigator.onLine ? 'Sending me an email now…' : "You're offline, so it will send itself when your phone is back online.";
    open(`<div class="stampbox"><div class="panel">${picture(c.picture)}</div><div class="stamp">USED</div></div>
      <div class="in"><h2>Done. Enjoy it, Dad.</h2><p>${esc(c.title)}.${c.count === 1 ? '' : ` You have ${L.leftOf(state, c)} left.`}</p><p id="sent" role="status"><b>${how}</b></p>
      <div class="stack">${PREVIEW ? '' : '<button class="btn quiet text">Send me a text too</button>'}<button class="btn" data-close>Back to my ${many()}</button></div></div>`, colour(c));
    const t = sheet.querySelector('.text'); if (t) t.onclick = () => sendAsText(e);
    render();
  };
}

function reveal() {
  const autos = state.events.filter(e => e.kind === 'auto'), news = autos.slice(state.autoSeen);
  if (!news.length || sheet.open || tearing) return;
  const first = !state.autoSeen, left = L.totalLeft(state, config), counts = {};
  news.forEach(e => { (counts[e.title] ||= []).push(e); });
  open(`<div class="stampbox"><div class="panel">${picture('gift')}</div><div class="stamp">SNEAKY!</div></div><div class="in">
    <h2>${first ? "You didn't think I'd let you skip these, did you?" : news.length === 1 ? `Another ${one()} used itself` : `More ${many()} used themselves`}</h2>
    <p>${first ? `Your ${many()} never go to waste. When you leave them, they use themselves.` : 'Whether you like it or not.'} This time:</p>
    <ul class="log">${Object.entries(counts).map(([t, es]) => `<li><b>${esc(t)}</b><span>${es.length === 1 ? `Used for ${monthName(es[0].at)}` : `Used ${es.length} times for you`}</span></li>`).join('')}</ul>
    <p>${left ? `You still have ${left} left. The next one uses itself for ${monthName(L.firstOf(L.schedule(state, config, now())[0].month))}, unless you get there first.` : "That's every last one. I love you, Dad."}</p>
    <button class="btn" data-close>${first ? 'You got me' : 'Okay'}</button></div>`, 'berry');
  state.autoSeen = autos.length; save();
}

/* ---------- the hidden surprises ---------- */
const found = p => { L.find(state, p); save(); return L.hunt(state, config); };
function santa(finale) {
  const h = L.hunt(state, config);
  // Once the scroll has been opened, a gift added later doesn't tie it up again.
  // The 2028 months of the gifts he still has, one entry for each.
  const months = [];
  for (const { month, item } of L.schedule(state, config, now())) {
    const name = monthName(L.firstOf(month));
    if (months.at(-1)?.name !== name) months.push({ name, gifts: [] });
    months.at(-1).gifts.push({ title: esc(item.title), colour: colour(item) });
  }
  openEgg($('#egg'), { ...h, months, done: h.done || state.scrollSeen, finale, lastDay: long(L.useDay(config, config.sneakyFrom) - 864e5), starts: monthName(L.firstOf(config.sneakyFrom)) });
}
// The first time every surprise is found, Santa comes by himself, as soon as nothing else is open.
function finale() {
  if (state.scrollSeen || !L.hunt(state, config).done || tab !== 'home' || tearing || sheet.open || $('#egg').open || !$('#tour').hidden) return;
  state.scrollSeen = true; save(); santa(true);
}
async function surprise(spot) {
  const svg = spot.closest('.pic'), p = svg.dataset.pic;
  if (tapped(svg, spot) || !L.canPlay(state, config, p)) return;
  await play(svg, p, () => found(p));
  finale();
}

/* ---------- walkthrough ---------- */
const steps = [
  ['.ticket', 'These are yours', 'Each one is a thank-you from me.'],
  ['.ticket .left', 'How many you have', 'The big number is how many are left. It goes down by one each time you use one.'],
  ['.ticket .btn', 'Use one of each a month', 'Tap this button, then tap "Yes, use it." I get an email, and I do the rest. Next month, you can use one of each again.'],
  ['nav', 'Find your way', 'The Used page shows what you\'ve cashed in. The Help page explains it all again and has my letter.']
];
function tour() {
  go('home');
  const box = $('#tour'); let i = 0;
  const finish = () => { box.hidden = true; box.innerHTML = ''; removeEventListener('resize', place); document.body.style.overflow = ''; state.toured = true; save(); scrollTo(0, 0); reveal(); askToNudge(); };
  const place = () => {
    const el = $(steps[i][0]); if (!el) return next(1);
    if (steps[i][0] !== 'nav') scrollTo(0, scrollY + el.getBoundingClientRect().top - 130);
    const o = box.getBoundingClientRect(), r = el.getBoundingClientRect(), hole = box.querySelector('.hole'), say = box.querySelector('.say');
    // Show less of a tall gift when the words are big, so the box always fits under it.
    const room = steps[i][0] === 'nav' ? r.height : o.bottom - r.top - say.offsetHeight - 32;
    const h = Math.min(r.height, o.height * .5, Math.max(60, room));
    Object.assign(hole.style, { left: `${r.left - 5}px`, top: `${r.top - o.top - 5}px`, width: `${r.width + 10}px`, height: `${h + 10}px` });
    const below = r.top - o.top + h + 20;
    if (below + say.offsetHeight < o.height - 10) Object.assign(say.style, { top: `${below}px`, bottom: 'auto' });
    // On a very small phone it may not fit above either. Then it sits at the bottom and may cover a little of the gift.
    else Object.assign(say.style, { top: 'auto', bottom: `${Math.max(12, r.top - o.top > say.offsetHeight + 30 ? o.bottom - r.top + 18 : 0)}px` });
  };
  const next = d => { i += d; if (i >= steps.length) return finish(); draw(); };
  const draw = () => {
    box.querySelector('.say').innerHTML = `<h2>${steps[i][1]}</h2><p>${steps[i][2]}</p><div class="row"><button class="btn quiet" data-t="skip">Skip</button><button class="btn" data-t="next">${i === steps.length - 1 ? 'Got it' : 'Next'}</button></div>`;
    box.querySelector('[data-t=skip]').onclick = finish; box.querySelector('[data-t=next]').onclick = () => next(1);
    place(); box.querySelector('[data-t=next]').focus({ preventScroll: true });
  };
  box.innerHTML = '<div class="hole"></div><div class="say" role="dialog" aria-label="Walkthrough"></div>';
  box.hidden = false; document.body.style.overflow = 'hidden';
  addEventListener('resize', place); draw();
}

/* ---------- clicks ---------- */
document.addEventListener('click', async ev => {
  const roof = ev.target.closest('#tickets .chimney');
  if (roof) {
    if (tapChimney(roof)) { const last = found('house').done && !state.scrollSeen; if (last) finale(); else santa(); }
    return;
  }
  const spot = ev.target.closest('#tickets .hot');
  if (spot) return surprise(spot);
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.tab) go(d.tab);
  else if (d.use) askToUse(d.use);
  else if ('close' in d) { sheet.close(); render(); }
  else if (d.text) sendAsText(state.events.find(e => e.id === d.text));
  else if (d.do === 'nudge') { state.nudgeAsked = true; save(); startNudging(); }
  else if (d.do === 'nonudge') { state.nudgeAsked = true; save(); sheet.close(); }
  else if (d.do === 'stopnudge') stopNudging();
  else if (d.do === 'tour') tour();
  else if (d.do === 'big') { document.documentElement.classList.toggle('bigger'); if (!PREVIEW) store.set(BIG, document.documentElement.classList.contains('bigger')); $('#v-help').innerHTML = ''; render(); }
  else if (d.do === 'letter') open(`<div class="in"><div class="paper" style="padding:0 0 .5rem">${letterHTML(letter, esc)}</div><div class="stack">${config.voice ? '<button class="btn pine" data-do="hear">Hear me read it</button>' : ''}<button class="btn" data-close>Close</button></div></div>`);
  else if (d.do === 'hear') hear(b);
  else if (d.do === 'intro') { await playIntro($('#intro'), letter, esc, config.vouchers.map(colour), getVoice()); scrollTo(0, 0); }
  else if (d.do === 'restore') {
    try { state = L.restore(state, $('#code').value); save(); refresh(); go('home'); flush(); toast("Done. This phone knows which ones you've used."); }
    catch { toast("That code didn't work. Copy all of it and try again."); }
  }
});
sheet.addEventListener('close', () => { hush(); render(); finale(); });

/* ---------- starting up ---------- */
function refresh() { if (L.catchUp(state, config, now()).length) save(); }
function noticeNew() {
  const seen = state.known;
  if (seen) config.vouchers.forEach(c => { if (!(c.id in seen) || c.count > seen[c.id]) fresh.add(c.id); });
  state.known = Object.fromEntries(config.vouchers.map(c => [c.id, c.count])); save();
}
async function wake() {
  if (!state?.opened) return;
  if (!store.get(KEY)) return location.reload(); // started over from the workshop
  config = await loadConfig();
  letter = await unlock(config.letter, savedKey());
  refresh(); noticeNew(); render();
  if (state.toured) { reveal(); finale(); }
  flush(); keepNudging().catch(() => {});
}

const standalone = () => matchMedia('(display-mode: standalone)').matches;
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; showInstall(); });

// With the button, the steps fold away under it. Without it, they stay open.
function showInstall() { const b = $('#install'); if (!b || !installer) return; b.hidden = false; $('#byhand').open = false; $('#byhand summary').textContent = 'No luck? Add it yourself'; }

// In a browser tab, ask for the Home Screen first, so the present stays wrapped until it opens as an app.
function gate() {
  return new Promise(go => {
    const g = $('#gate');
    const how = ['Open this page in Chrome|If you\'re in another browser, copy the address at the top and paste it in Chrome.', 'Tap the three dots|They\'re at the top right.', 'Tap "Add to Home screen"|It may say "Install app" instead. Then tap Install.', 'Open it from your Home screen|Close this page and tap Gifts for Dad.'];
    g.innerHTML = `<div>${picture('gift')}<h1>Dad, there's a present in here</h1><p id="first">Put it on your phone first. Then open it from your Home screen.</p>
      <button class="btn" id="install" hidden>Add it to this phone</button>
      <details id="byhand" open><summary>How to add it</summary><ol class="how">${how.map(h => { const [a, b] = h.split('|'); return `<li><span><b>${a}</b>${b}</span></li>`; }).join('')}</ol></details>
      <button class="link" id="stay">Open it here in the browser instead</button></div>`;
    g.hidden = false; showInstall();
    $('#install').onclick = async () => {
      const ask = installer; installer = null; if (!ask) return;
      $('#install').hidden = true; await ask.prompt();
      if ((await ask.userChoice)?.outcome === 'accepted') $('#first').innerHTML = '<b>Good. Now close this page and tap Gifts for Dad on your Home screen.</b> It can take a minute to show up.';
      else $('#byhand').open = true;
    };
    $('#stay').onclick = () => { g.hidden = true; g.innerHTML = ''; go(); };
  });
}

// The present can't be opened without the letter, so ask for the private link.
function askForLink() {
  return new Promise(go => {
    const g = $('#gate');
    g.innerHTML = `<div>${picture('gift')}<h1>This present is locked</h1><p>Scan the square on your golden ticket again, or ask me for the link and paste it here.</p>
      <div class="stack"><textarea id="link" rows="3" aria-label="Private link" autocomplete="off"></textarea><button class="btn" id="unlock">Unlock</button></div></div>`;
    g.hidden = false;
    $('#unlock').onclick = async () => {
      const k = keyFrom($('#link').value); letter = k ? await unlock(config.letter, k) : null;
      if (!letter) return toast("That link didn't work. Copy all of it and try again.");
      keepKey(k); g.hidden = true; g.innerHTML = ''; go();
    };
  });
}

function previewBar() {
  const p = $('#prebar'), days = [['Christmas 2026', 2026, 12, 25], ['Late 2027', 2027, 11, 20], ['January 2028', 2028, 1, 3], ['May 2028', 2028, 5, 3]];
  p.hidden = false; document.documentElement.classList.add('pre');
  p.innerHTML = `<span>Preview. Pretend it's</span>${days.map((d, i) => `<button data-day="${i}" aria-pressed="${!i}">${d[0]}</button>`).join('')}<button data-again>Replay the opening</button>`;
  document.documentElement.style.setProperty('--bar', `${p.offsetHeight}px`);
  p.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('again' in b.dataset) { if (sheet.open) sheet.close(); return first(true); }
    if (!state.opened) return toast('Open the present first.');
    p.querySelectorAll('[data-day]').forEach(x => x.setAttribute('aria-pressed', x === b));
    const [, y, m, d] = days[b.dataset.day]; previewDate = new Date(y, m - 1, d, 10);
    // Start the sneaky part over, so the dates can be tried in any order.
    state.events = state.events.filter(x => x.kind === 'dad' && x.at <= previewDate); state.cursor = ''; state.autoSeen = 0;
    if (sheet.open) sheet.close();
    refresh(); go('home'); reveal();
  };
}

async function first(replay) {
  getVoice(); // so it is ready by the time he opens the present
  await playIntro($('#intro'), letter, esc, config.vouchers.map(colour), getVoice());
  $('#app').hidden = false; state.opened = true; save();
  if (!replay) refresh();
  noticeNew(); render(); tour();
}

async function start() {
  // Big words are the default. Only a tap on "Make the words smaller" turns them off.
  if (PREVIEW || store.get(BIG) !== false) document.documentElement.classList.add('bigger');
  if (PREVIEW) previewBar();
  else if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { type: 'module', updateViaCache: 'none' }).catch(() => {});
  state = { ...L.emptyState(), ...((!PREVIEW && store.get(KEY)) || {}) };
  config = await loadConfig();
  if (!config) {
    $('#gate').hidden = false;
    $('#gate').innerHTML = '<div><h1>Almost there</h1><p>This needs the internet the very first time. Connect, then try again.</p><button class="btn" onclick="location.reload()">Try again</button></div>';
    return;
  }
  const tapped = location.hash.match(/^#gift=(.*)$/);
  if (tapped) history.replaceState(null, '', location.pathname + location.search);
  const linkKey = keyFrom(location.hash);
  if (linkKey) { if (await unlock(config.letter, linkKey)) keepKey(linkKey); }
  // The key stays in the address until the present is opened, so the address still works if he moves it to Chrome.
  const tidy = () => { if (linkKey) history.replaceState(null, '', location.pathname + location.search); };
  letter = await unlock(config.letter, savedKey());
  if (!letter && !state.opened) await askForLink();
  if (!PREVIEW && !standalone() && !state.opened) await gate();
  tidy();
  if (!PREVIEW) navigator.storage?.persist?.().catch(() => {});
  if (!state.opened) return first();
  $('#app').hidden = false; refresh(); noticeNew(); render();
  if (state.toured) { reveal(); finale(); askToNudge(); if (tapped) goToGift(decodeURIComponent(tapped[1])); } else tour();
  flush(); keepNudging().catch(() => {});
}
const sendNow = () => { tries = 0; flush(); };
addEventListener('online', () => { render(); sendNow(); if (state?.opened) keepNudging().catch(() => {}); });
// Android sent one in the background: mark it as sent here too.
navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'mail' && state) sendNow(); if (e.data?.gift !== undefined) goToGift(e.data.gift); });
addEventListener('offline', render);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(retry); else if (!PREVIEW) { tries = 0; wake(); } });
start();
