// Santa: tap the chimney on the rent gift five times and he pops out, holding the fine print.
// His scroll stays tied until every surprise in the pictures has been found.
import { snow, tree } from './intro.js';
import { tag } from './pictures.js';

const TAPS = 5, GAP = 2500;
let taps = 0, last = 0;

// One puff of smoke for each tap. Returns true on the fifth.
export function tapChimney(hit) {
  const t = Date.now();
  taps = t - last < GAP ? taps + 1 : 1; last = t;
  const puff = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  puff.setAttribute('class', 'puff'); puff.setAttribute('cx', 188); puff.setAttribute('cy', 14); puff.setAttribute('r', 5 + taps);
  hit.before(puff); setTimeout(() => puff.remove(), 1200);
  if (taps < TAPS) return false;
  taps = 0; return true;
}

const santa = `<g class="santa">
<path d="M138 640c-14-90 2-150 62-150s76 60 62 150z" fill="#c3202f"/><path d="M200 490c60 0 76 60 62 150h-62z" fill="#a31725"/>
<path d="M190 492h20v148h-20z" fill="#fff"/>
<path d="M150 400c0-62 22-96 58-96 40 0 60 26 74 62 6 16 8 30 6 44l-14 0c-2-14-8-24-16-30l-6 30z" fill="#c3202f"/>
<circle cx="281" cy="416" r="14" fill="#fff"/>
<ellipse cx="200" cy="432" rx="47" ry="44" fill="#ffd3b0"/>
<path d="M146 430c-10 62 12 112 54 112s64-50 54-112c-8 22-22 28-54 28s-46-6-54-28z" fill="#fff"/>
<path d="M200 452c-10-10-34-8-42 8 14 10 34 6 42-2 8 8 28 12 42 2-8-16-32-18-42-8z" fill="#e6eefc"/>
<path d="M190 470c4 8 16 8 20 0z" fill="#8c1c28"/>
<circle cx="200" cy="444" r="9" fill="#f29a80"/><circle cx="168" cy="442" r="8" fill="#f7a996" opacity=".7"/><circle cx="232" cy="442" r="8" fill="#f7a996" opacity=".7"/>
<circle cx="183" cy="426" r="4.5" fill="#1c2a4d"/><path class="wink" d="M212 427c3-5 9-5 12 0" stroke="#1c2a4d" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M174 414c5-5 11-5 16-2M210 412c5-3 11-3 16 2" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
<rect x="142" y="388" width="116" height="24" rx="12" fill="#fff"/>
</g>`;
const tied = '<g class="tied"><rect x="122" y="500" width="156" height="34" rx="17" fill="#fff3d6"/><path d="M130 524c40 8 100 8 140 0a17 17 0 0 1-9 10H139a17 17 0 0 1-9-10z" fill="#e8cf98"/><circle cx="123" cy="517" r="13" fill="#e8cf98"/><circle cx="277" cy="517" r="13" fill="#e8cf98"/><rect x="190" y="498" width="20" height="38" fill="#c3202f"/></g>';
const open = `<g class="scroll"><rect x="134" y="490" width="132" height="60" fill="#fff3d6"/><path d="M148 506h104M148 518h104M148 530h70" stroke="#c9a86a" stroke-width="4" stroke-linecap="round"/><rect x="124" y="478" width="152" height="16" rx="8" fill="#e8cf98"/><rect x="124" y="546" width="152" height="16" rx="8" fill="#e8cf98"/></g>`;
const arms = (locked, finale) => `<g class="santa arms">${locked ? '' : open}${locked || finale ? tied : ''}
<path d="M118 560c-6-34 0-58 18-66l14 26-10 40z" fill="#c3202f"/><path d="M282 560c6-34 0-58-18-66l-14 26 10 40z" fill="#a31725"/>
<circle cx="136" cy="508" r="14" fill="#175c47"/><circle cx="264" cy="508" r="14" fill="#0d3b2e"/></g>`;

const scene = (locked, finale, n, of) => `<svg class="scene" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="egsky" x2="0" y2="1"><stop stop-color="#0b1d42"/><stop offset="1" stop-color="#3f5da3"/></linearGradient></defs>
<path d="M-400-800h1200v1600H-400z" fill="url(#egsky)"/>${[[60, 300], [330, 330], [96, 400], [350, 440], [40, 470], [300, 250], [120, 260]].map(([x, y]) => `<circle class="star" cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}
<path d="M-400 640C-200 590 20 620 180 620s300-40 620 0v200H-400z" fill="#8fa8da"/>${tree(20, 690, 1.2)}${tree(384, 690, 1.1)}
${santa}
<path d="M130 560h140v130H130z" fill="#7d2029"/><path d="M200 560h70v130h-70z" fill="#5c0d18"/><path d="M130 586h140M130 612h140M130 638h140M164 560v26M236 560v26M148 586v26M200 586v26M252 586v26M164 612v26M236 612v26" stroke="#ffffff30" stroke-width="3"/>
${arms(locked, finale)}<path d="M118 552h164a8 8 0 0 1 8 8v14c-10 10-20-4-32 4s-22-6-34 2-24-8-36 0-24-6-34 0-22-4-44-6v-14a8 8 0 0 1 8-8z" fill="#fff"/>
<path d="M-400 900L200 640l600 260z" fill="#fff"/><path d="M-60 800L200 676l260 124z" fill="#d5e1fa"/>
${locked || finale ? `<g class="santa${finale ? ' tied' : ''}"><path d="M200 534v18" stroke="#c3202f" stroke-width="4"/><g transform="translate(200 570) rotate(-4) scale(1.7)">${tag(n, of)}</g></g>` : ''}
</svg>`;

// found and total are the count. finale is the first time they are all found: the scroll comes untied by itself.
export function openEgg(box, { lastDay, starts, months, found, total, done, finale }) {
  const more = total - found;
  const says = !done ? `You found me, Dad. Find ${more} more ${more === 1 ? 'surprise' : 'surprises'} in your gifts to open my scroll.` : finale ? 'You found every surprise, Dad. My scroll is yours.' : 'You found me, Dad.';
  box.innerHTML = `${scene(!done, finale, found, total)}<canvas></canvas><div class="hello"><h1>Ho ho ho!</h1><p>${says}</p></div>
    <div class="go">${done ? '<button class="btn" data-egg="scroll">Read Santa\'s scroll</button>' : ''}<button class="btn quiet" data-egg="close">Back to my gifts</button></div>
    <div class="fine" hidden><article><h2 tabindex="-1">The Fine Print</h2><ol>
      <li>The use of these gifts is required.</li>
      <li>They can't be refused, returned, or forgotten.</li>
      <li>Any gift not used by ${lastDay} will be used automatically, starting on ${starts}.</li>
      <li>Whether you like it or not, the automated system cannot be undone, turned off or reset.</li>
      <li>Leftover gifts take turns, a week before each month starts, until every last one is gone.</li>
      <li><button class="show" data-egg="plan">Show the consumption schedule</button></li>
      <li>No appeals. Hugs accepted.</li></ol>
      <p class="witness">Witnessed by Santa</p></article><button class="btn" data-egg="close">Fine, you got me</button></div>
    <div class="fine plan" hidden><article><h2 tabindex="-1">The Consumption Schedule</h2>${months.length ? `<p>These are the gifts you have left. Use one yourself, and it comes off this list.</p>
      ${months.map(m => `<h3>${m.date}</h3><p>For ${m.covers}</p><ul>${m.gifts.map(g => `<li class="${g.colour}">${g.title}</li>`).join('')}</ul>`).join('')}` : '<p>Every last gift is used. There is nothing left to schedule.</p>'}</article>
      <button class="btn" data-egg="rules">Back to the fine print</button></div>`;
  box.classList.toggle('finale', !!finale);
  box.showModal();
  const s = snow(box.querySelector('canvas'));
  if (done) box.querySelector('[data-egg=scroll]').onclick = () => { box.classList.add('read'); box.querySelector('.fine').hidden = false; box.querySelector('.fine h2').focus(); };
  const [rules, plan] = box.querySelectorAll('.fine');
  const swap = (from, to, focus) => { from.hidden = true; to.hidden = false; to.querySelector(focus).focus(); };
  box.querySelector('[data-egg=plan]').onclick = () => { swap(rules, plan, 'h2'); plan.scrollTop = 0; };
  box.querySelector('[data-egg=rules]').onclick = () => swap(plan, rules, '.show');
  box.querySelectorAll('[data-egg=close]').forEach(b => { b.onclick = () => box.close(); });
  box.addEventListener('close', () => { s.stop(); box.classList.remove('read'); box.innerHTML = ''; }, { once: true });
}
