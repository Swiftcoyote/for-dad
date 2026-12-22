// The surprises hidden in every picture but the house. Santa, in the house, is in egg.js.
// Each one plays inside its own picture, shows the count on a gold tag, and then puts the picture back.
import { room, lamp, half, tvSet, remote, tag, hot, corn, popcorn, doorstep, parcel, openParcel } from './pictures.js';

const drop = (h, x, y, r = -3) => `<g transform="translate(${x} ${y}) rotate(${r})"><g class="drop">${tag(h.found, h.total)}</g></g>`;

/* ---------- the pictures ---------- */
const deer = (cls, h) => `<g class="deer ${cls}"><g transform="translate(-20 0)">
<path d="M262 98h7v13h-7zM276 98h7v13h-7zM306 98h7v13h-7zM318 98h7v13h-7z" fill="#6b3a17"/><path d="M262 107h7v4h-7zM276 107h7v4h-7zM306 107h7v4h-7zM318 107h7v4h-7z" fill="#2c1508"/>
<path d="M258 62c4 14 2 18 2 30 0 8 6 11 14 11h44c10 0 14-8 14-18s-8-17-20-17h-22c-6 0-8-8-10-16z" fill="#a8662f"/><path d="M262 96c14 5 40 5 58 0-2 5-6 7-10 7h-36c-6 0-10-2-12-7z" fill="#d79a5e"/>
<path d="M262 46c-6-6-7-14-4-22M259 36c-5-1-9-5-10-10M268 45c2-8 8-12 9-21M273 36c5 0 9-3 11-8" stroke="#e8c890" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<path d="M274 48c8-4 13-2 15 2-4 6-10 7-15 4z" fill="#8a4f20"/>
<path d="M256 44c10-4 22 1 24 12 1 9-4 16-12 17-6 5-20 11-28 8-7-3-7-11-1-16 7-6 8-17 17-21z" fill="#b97539"/><path d="M233 72c3-5 10-6 15-3 3 6-4 12-11 12-5 0-7-4-4-9z" fill="#d79a5e"/>
<circle cx="256" cy="57" r="2.6" fill="#1c0d05"/><circle cx="255.2" cy="56.2" r=".8" fill="#fff"/><path d="M237 78c4 1 7 0 9-2" stroke="#6b3a17" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M261 76c7 2 15-1 20-7l3 6c-6 6-14 9-22 7z" fill="#175c47"/>${h ? drop(h, 281, 95, 3) : ''}
${h ? '<g class="nose"><circle cx="233" cy="72" r="26" fill="#ff3b4a" opacity=".22"/><circle cx="233" cy="72" r="14" fill="#ff3b4a" opacity=".35"/></g>' : ''}<circle cx="233" cy="72" r="5.5" fill="#ff3b4a"/><circle cx="231.5" cy="70.3" r="1.5" fill="#fff" opacity=".8"/></g></g>`;
const dark = '<path d="M0 0h320v120H0z" fill="#12041a" opacity=".62"/>';

const lights = [[70, 25, 0], [79, 31, 1], [62, 34, 2], [84, 37, 0], [53, 41, 1], [94, 44, 2], [45, 53, 0], [101, 54, 1], [36, 63, 2], [108, 63, 0], [30, 68, 1], [116, 69, 2], [52, 68, 0], [92, 68, 1], [72, 43, 2]];
const bulbs = ['#ffd257', '#ff5a68', '#6fc3ff'];
const flakes = (list, r) => `<g fill="#fff">${list.map(([x, y]) => `<circle class="flake" style="transform:translateY(${y}px);animation-delay:-${(y / 20).toFixed(1)}s" cx="${x}" cy="0" r="${r}"/>`).join('')}</g>`;
const tree = `<g class="picture-on"><path d="M0 0h144v78H0z" fill="#3b2b7a"/><path d="M0 64c40-12 100-12 144 0v14H0z" fill="#fff"/>${flakes([[12, 14], [24, 64], [8, 88], [40, 30], [104, 24], [122, 70], [134, 40], [94, 90], [112, 54], [32, 98]], 1.7)}
<circle cx="72" cy="11" r="15" fill="#ffd257" opacity=".25"/><circle cx="72" cy="11" r="9" fill="#ffd257" opacity=".35"/><path d="M67 70h10v8H67z" fill="#5a2e12"/><path d="M72 13l21 22H82l25 19H94l28 18H22l28-18H37l25-19H51z" fill="#175c47"/><path d="M72 13l21 22H82l25 19H94l28 18H72z" fill="#0f4635"/><path d="M72 2l2.7 6 6.3.6-4.8 4.2 1.5 6.2-5.7-3.3-5.7 3.3 1.5-6.2-4.8-4.2 6.3-.6z" fill="#ffe27a"/>
${lights.map(([x, y, c], i) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${bulbs[c]}" opacity=".35"/><g class="blink${i % 2 ? ' b' : ''}"><circle cx="${x}" cy="${y}" r="5" fill="${bulbs[c]}" opacity=".35"/><circle cx="${x}" cy="${y}" r="2.5" fill="${bulbs[c]}"/></g>`).join('')}<g class="slot"></g></g>`;

// Head and shoulders. flip is -1 to face the other way.
const elf = (x, y, k, flip, coat, cap, hair, arm = '') => `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">${arm}<path d="M-13 50c-2-18 2-28 13-28s15 10 13 28z" fill="${coat}"/><path d="M-13 41h26v5h-26z" fill="#12211c"/><path d="M-3 40h6v7h-6z" fill="#ffd257"/><path d="M-12 26l5 6 3-5 4 6 4-6 3 5 5-6-6-5h-12z" fill="#ffd257"/>
<path d="M-13 6l-12-7c0 9 5 14 13 14zM13 6l12-7c0 9-5 14-13 14z" fill="#f2b48c"/><path d="M-14 4c0-10 28-10 28 0 1 13-5 20-14 20S-15 17-14 4z" fill="#ffd3b0"/><path d="M-14 6c0-6 4-8 14-8s14 2 14 8c-4-4-8-5-14-5s-10 1-14 5z" fill="${hair}"/>
<path d="M-16 1c0-12 6-22 18-28 4 8 12 16 14 28z" fill="${cap}"/><circle cx="2" cy="-27" r="4" fill="#ffd257"/><rect x="-17" y="-2" width="34" height="6" rx="3" fill="#fff"/>
<circle cx="-5" cy="10" r="1.9" fill="#1c2a4d"/><circle cx="5" cy="10" r="1.9" fill="#1c2a4d"/><circle cx="-9" cy="14" r="2.5" fill="#f29a80" opacity=".7"/><circle cx="9" cy="14" r="2.5" fill="#f29a80" opacity=".7"/><path d="M-5 15c2 5 8 5 10 0z" fill="#8c1c28"/></g>`;
const RED = '#c3202f', GREEN = '#175c47';
const wave = c => `<g class="wave"><path d="M-9 32c-9-2-13-9-15-17" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="-24.5" cy="12" r="4.5" fill="#ffd257"/></g>`;
const reach = c => `<g class="reach"><path d="M9 34c14-3 21-16 23-34" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="32" cy="-1" r="4.5" fill="#ffd257"/></g>`;

const floor = '<path d="M0 104h320v16H0z" fill="#0a2c22"/>';
const phone = ringing => `${floor}<g class="${ringing ? 'ring' : ''}"><g transform="rotate(-6 66 64)"><rect x="34" y="8" width="64" height="112" rx="11" fill="#07130f"/><rect x="39" y="14" width="54" height="100" rx="7" fill="#eafff5"/>${elf(66, 58, 1.1, 1, RED, GREEN, '#a8541f')}<rect x="57" y="17" width="18" height="4" rx="2" fill="#07130f"/></g></g>${ringing ? '<path d="M22 40c-5 8-5 24 0 32M110 40c5 8 5 24 0 32" fill="none" stroke="#ffd257" stroke-width="5" stroke-linecap="round"/>' : ''}`;
const receiver = 'M-10-4c5-6 15-6 20 0v5l-6 1-1-4h-6l-1 4-6-1z';
const bubble = inside => `<path d="M126 80l-13 12 17 2z" fill="#fff"/><rect x="122" y="12" width="176" height="94" rx="12" fill="#fff"/>${inside}`;
const words = (y, t) => `<text x="210" y="${y}" text-anchor="middle" font-family="Atkinson" font-weight="700" font-size="15.5" fill="#12211c">${t}</text>`;
const calling = phone(true) + bubble(`${words(40, 'The elves are calling')}<circle cx="177" cy="73" r="20" fill="#14644c"/><circle cx="243" cy="73" r="20" fill="${RED}"/><path d="${receiver}" fill="#fff" transform="translate(177 73) rotate(-45)"/><path d="${receiver}" fill="#fff" transform="translate(243 74)"/>${hot(122, 46, 88, 60, 'yes')}${hot(210, 46, 88, 60, 'no')}`);
const again = phone(false) + bubble(words(64, 'Calling right back'));
const snowman = `<path d="M72 56l-15-9M122 56l15-9" stroke="#5a2e12" stroke-width="3" stroke-linecap="round"/><circle cx="97" cy="74" r="28" fill="#fff"/><path d="M97 46a28 28 0 0 1 0 56z" fill="#dfe8fa"/><circle cx="97" cy="35" r="16" fill="#fff"/><path d="M97 19a16 16 0 0 1 0 32z" fill="#eaf0fd"/><circle cx="91" cy="32" r="2" fill="#12211c"/><circle cx="103" cy="32" r="2" fill="#12211c"/><path d="M96 35l-13 4 13 1z" fill="#ff8a2a"/><path d="M91 43c4 3 8 3 12-1" stroke="#12211c" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M84 48c8 5 18 5 26 0l2 6c-10 5-20 5-30 0z" fill="${RED}"/><circle cx="97" cy="64" r="2.5" fill="#12211c"/><circle cx="97" cy="75" r="2.5" fill="#12211c"/>`;
const hat = '<g transform="translate(97 20) rotate(-6)"><g class="hat-on"><path d="M-10-16h20V0h-20z" fill="#12211c"/><path d="M-10-5h20v4h-20z" fill="#c3202f"/><rect x="-16" y="-1" width="32" height="4" rx="2" fill="#12211c"/></g></g>';
const call = `${floor}<rect x="54" y="3" width="212" height="112" rx="13" fill="#07130f"/><svg x="62" y="9" width="196" height="100" viewBox="0 0 196 100"><path d="M0 0h196v100H0z" fill="#2b4a8f"/><path d="M0 78c50-14 146-14 196 0v22H0z" fill="#cfdcf6"/><path d="M14 80l12-34 12 34zM160 78l11-30 11 30z" fill="#1d3a78" opacity=".6"/>${flakes([[12, 16], [52, 62], [66, 34], [130, 84], [184, 20], [146, 50], [8, 90], [188, 74]], 2)}
${snowman}${elf(36, 52, 1, 1, RED, GREEN, '#a8541f', wave(RED))}${elf(160, 51, 1, -1, GREEN, RED, '#e0a030', reach(GREEN) + `<g class="arm">${wave(GREEN)}</g>`)}${hat}<g class="slot"></g></svg>`;

// Popcorn, then a gingerbread man who comes up out of the bucket. The nested svg hides whatever is still inside.
const popping = [[104, 40, .9, 20], [92, 16, .8, 70], [122, 20, 1, -30], [146, 12, .9, 10], [176, 16, 1, 50], [200, 30, .9, 0], [222, 12, .8, 100], [216, 40, .8, 45], [70, 34, .7, 0], [160, 26, 1, 30]];
const landed = [[112, 113, .7, 10], [218, 114, .7, 70], [84, 114, .6, 30]];
const pops = popping.map((a, i) => `<g class="kernel" style="animation-delay:-${(i * .37 % 1.1).toFixed(2)}s">${corn(...a)}</g>`).join('');
const spilled = `<g class="spill">${landed.map(a => corn(...a)).join('')}</g>`;
const ginger = () => `<path d="M136 66c-4-18-2-30 8-32h32c10 2 12 14 8 32z" fill="#d08a45"/><circle cx="160" cy="20" r="17" fill="#e0a05c"/><circle cx="153.5" cy="17" r="2.3" fill="#2c1508"/><circle cx="166.5" cy="17" r="2.3" fill="#2c1508"/><circle cx="149" cy="23" r="2.5" fill="#f2806a"/><circle cx="171" cy="23" r="2.5" fill="#f2806a"/><path d="M154 24c3 5 9 5 12 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M147 9c3 3 5-2 8 0s5-2 8 0 6 1 9 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M160 38l-10-5v10zM160 38l10-5v10z" fill="#d3283a"/><circle cx="160" cy="38" r="2.5" fill="#961422"/>`;
const arms = '<path d="M142 41c-14 1-20 12-17 30M178 41c14 1 20 12 17 30" stroke="#e0a05c" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M119 63l9-1M201 63l-9-1" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>';
const upFrom = (y, cls, who) => `<svg width="320" height="${y}"><g class="${cls}">${who}</g></svg>`;
// The parcel's penguin, on a spring.
const penguin = h => `<path d="M149 78c0-5 22-2 22-7s-22-2-22-7 22-2 22-7M149 78c0 5 22 2 22 7s-22 2-22 7" stroke="#e6efea" stroke-width="3.5" fill="none" stroke-linecap="round"/><g transform="translate(0 2)"><path d="M137 56c-4-26 4-50 23-50s27 24 23 50c-10 5-36 5-46 0z" fill="#16243a"/><path d="M144 55c-3-20 4-29 16-29s19 9 16 29c-8 3-24 3-32 0z" fill="#fff"/><path d="M147 22c0-8 9-9 13-4 4-5 13-4 13 4 0 9-6 13-13 13s-13-4-13-13z" fill="#fff"/><circle cx="154" cy="21" r="2.3" fill="#16243a"/><circle cx="166" cy="21" r="2.3" fill="#16243a"/><circle cx="149.5" cy="26" r="2.3" fill="#f29a80"/><circle cx="170.5" cy="26" r="2.3" fill="#f29a80"/><path d="M155 25h10l-5 6z" fill="#ff9a2a"/>
<path d="M141 14c2-9 9-14 20-14 9 0 16 4 21 13l-7 0c-2 1-3 1-5 1z" fill="#c3202f"/><circle cx="185" cy="14" r="4" fill="#fff"/><rect x="139" y="10.5" width="40" height="6" rx="3" fill="#fff"/>
<g transform="translate(160 47)">${tag(h.found, h.total)}</g><path d="M138 31c-12 4-18 13-15 25 5 1 9-1 10-5-1-6 1-9 6-12zM182 31c12 4 18 13 15 25-5 1-9-1-10-5 1-6-1-9-6-12z" fill="#16243a"/></g>`;

/* ---------- playing them ---------- */
const playing = new WeakMap(); // the picture, and what to do with a tap while it plays
const gone = Symbol('gone');

const scenes = {
  async umbrella({ show, wait, find }) {
    show(room + lamp(true) + deer(''));
    await wait(2700);
    show(room + lamp(false) + dark + deer('still', find()));
    await wait(5000);
    show(room + lamp(false) + deer('off'));
    await wait(1400);
  },
  async tv({ show, wait, tap, find, slot }) {
    show(tvSet(tree) + remote(true) + hot(244, 30, 56, 86));
    await wait(2400);
    slot(drop(find(), 72, 56));
    await tap(8000);
    show(tvSet(`<g class="picture-on">${half}</g>`) + remote(true));
    await wait(400);
  },
  async phone({ show, wait, tap, find, slot }) {
    for (;;) {
      show(calling);
      const act = await tap(20000);
      if (act === 'yes') break;
      if (act !== 'no') return; // nobody picked up
      show(again);
      await wait(1300);
    }
    show(call);
    await wait(2700);
    slot(drop(find(), 97, 73));
    await wait(5500);
  },
  async popcorn({ show, wait, find, slot }) {
    show(popcorn('') + spilled + pops);
    await wait(2300);
    show(popcorn(upFrom(70, 'up', ginger()), false) + '<g class="slot"></g>');
    await wait(900);
    const h = find();
    slot(`<g class="hold"><g transform="translate(160 84) scale(1.15)">${tag(h.found, h.total)}</g>${arms}</g>`);
    await wait(5000);
    show(popcorn(upFrom(70, 'down', ginger())));
    await wait(600);
  },
  async parcel({ show, wait, find }) {
    show(doorstep + `<g class="wiggle">${parcel}</g>`);
    await wait(1700);
    const h = find();
    show(doorstep + openParcel(upFrom(76, 'spring', penguin(h))));
    await wait(5500);
    show(doorstep + openParcel(upFrom(76, 'down', penguin(h))));
    await wait(600);
  }
};

// A tap on a picture that is already playing. Returns true if it was one.
export function tapped(svg, spot) {
  if (!playing.has(svg)) return false;
  playing.get(svg)?.(spot.dataset.act || 'tap');
  return true;
}

// Resolves when the scene is over. find() is called when the tag shows, and returns the count.
export async function play(svg, name, find) {
  const before = svg.innerHTML;
  // The list is drawn again now and then, which takes the picture away, so stop there.
  const here = () => { if (!svg.isConnected) throw gone; };
  const wait = ms => new Promise(r => { setTimeout(r, ms); }).then(here);
  const tap = ms => new Promise(r => { const t = setTimeout(r, ms); playing.set(svg, act => { clearTimeout(t); r(act); }); }).then(act => { playing.set(svg, null); here(); return act; });
  playing.set(svg, null);
  try {
    await scenes[name]({ wait, tap, find, show: html => { svg.innerHTML = html; }, slot: html => { svg.querySelector('.slot').innerHTML = html; } });
  } catch (e) { if (e !== gone) throw e; } finally { playing.delete(svg); svg.innerHTML = before; }
}
