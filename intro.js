// The Christmas opening: a snowy night, a present, a music box and a letter.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

const wire = [[0, 60], [50, 82], [100, 92], [150, 84], [200, 64], [250, 84], [300, 92], [350, 82], [400, 60]];
const bulbs = ['#ff5a68', '#ffd257', '#53d19a', '#6cb6ff'];
const stars = [[40, 170], [90, 130], [330, 140], [365, 220], [70, 330], [300, 330], [25, 260], [375, 370], [150, 150], [245, 125], [120, 385], [350, 440]];
export const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0H7v18H-7z" fill="#4a2a18"/><path d="M0-120C10-96 22-84 34-78 26-76 22-76 18-76 30-52 40-44 52-38 42-34 34-34 28-35 38-14 50-6 62 0H-62C-50-6-38-14-28-35-34-34-42-34-52-38-40-44-30-52-18-76-22-76-26-76-34-78-22-84-10-96 0-120z" fill="#0f4a39"/><path d="M0-120C10-96 22-84 34-78 26-76 22-76 18-76 30-52 40-44 52-38 42-34 34-34 28-35 38-14 50-6 62 0H8C20-40 14-80 0-120z" fill="#0a3529"/><path d="M0-120C10-96 22-84 34-78 20-72 14-84 2-80S-18-74-34-78C-22-84-10-96 0-120z" fill="#fff"/></g>`;
// One ticket for each kind of gift, in that gift's colour, with no words so the gifts stay a surprise.
const star = '<path d="M186 509l5.3 9.7 10.9 2-7.6 8 1.4 11-10-4.8-10 4.8 1.4-11-7.6-8 10.9-2z" fill="#ffd257"/>';
const bow = '<path d="M184 527l-13 14 8-1 3 5 6-16zM188 527l13 14-8-1-3 5-6-16z" fill="#eeb42d"/><path d="M186 524c-9-12-24-15-25-9v15c1 6 16 3 25-6 9 9 24 12 25 6v-15c-1-6-16-3-25 9z" fill="#ffd257"/><rect x="181" y="518" width="10" height="11" rx="3.5" fill="#eeb42d"/>';
const ticket = (c, [x, y, r, k], i) => `<g class="fly ${c}" style="--x:${x}px;--y:${y}px;--r:${r}deg;--k:${k};--d:${.1 + i * .1}s"><path d="M140 500h120v18a8 8 0 0 0 0 16v18H140v-18a8 8 0 0 0 0-16z" fill="#fff"/><path d="M148 508h76v36h-76z" style="fill:var(--c)"/><path d="M232 504v44" stroke="#9db0a6" stroke-width="2" stroke-dasharray="4 4"/>${i % 2 ? bow : star}</g>`;
// Where each of n tickets lands: rows of two, or smaller rows of three from seven up, with any odd ones on top.
const spots = n => {
  const cols = n > 6 ? 3 : 2, rows = Math.ceil(n / cols), k = n > 6 ? Math.min(.78, 3.1 / rows) : 1;
  const step = Math.min(105, 172 / Math.max(1, rows - 1));
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), side = i % cols - (inRow - 1) / 2;
    const x = side * (cols === 3 ? 112 : 176 - 36 * row / Math.max(1, rows - 1)), lift = cols === 3 && !side ? 24 : 0;
    return [x, Math.round(-145 - row * step - lift), side ? Math.sign(side) * (19 - row * 3) : -4, k];
  });
};
const tickets = colours => { const at = spots(colours.length); return colours.map((c, i) => ticket(c, at[i], i)).join(''); };

const scene = colours => `<svg class="scene" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0b1d42"/><stop offset="1" stop-color="#3f5da3"/></linearGradient><radialGradient id="gl"><stop stop-color="#fff3b8"/><stop offset=".35" stop-color="#ffd257" stop-opacity=".65"/><stop offset="1" stop-color="#ffd257" stop-opacity="0"/></radialGradient></defs>
<path d="M-400-800h1200v1600H-400z" fill="url(#sky)"/>
${stars.map(([x, y], i) => `<circle class="star" style="animation-delay:${i * .37 % 3}s" cx="${x}" cy="${y}" r="${1.4 + i % 3 * .7}" fill="#fff"/>`).join('')}
<path d="M-400 560C-200 470-40 520 90 500s210-60 330-20 260 40 380 10v320H-400z" fill="#8fa8da"/>
<g transform="translate(292 424)"><path d="M0 28h74v52H0z" fill="#6d1a22"/><path d="M42 28h32v52H42z" fill="#4e1017"/><path d="M-10 32L37-6l47 38z" fill="#fff"/><path d="M54-8h11v22L54 6z" fill="#4e1017"/><path d="M10 44h18v18H10zM48 44h16v18H48z" fill="#ffe38a"/><path d="M19 44v18M10 53h18M56 44v18M48 53h16" stroke="#6d1a22" stroke-width="2"/></g>
${tree(40, 520, .75)}${tree(96, 540, .55)}${tree(262, 520, .5)}
<path d="M-400 620C-200 520 20 560 180 580s300-60 620-10v240H-400z" fill="#d5e1fa"/>
${tree(12, 640, 1.15)}${tree(394, 650, 1.25)}
<path d="M-400 690C-150 630 60 640 200 640s300-20 600 40v130H-400z" fill="#fff"/>
<circle class="glow" cx="200" cy="545" r="270" fill="url(#gl)"/>
<ellipse cx="205" cy="644" rx="110" ry="12" fill="#b4c6ee"/>
<g class="box">
${tickets(colours)}
<path d="M112 552h176v92H112z" fill="#c3202f"/><path d="M200 552h88v92h-88z" fill="#a31725"/><path d="M184 552h32v92h-32z" fill="#ffd257"/><path d="M200 552h16v92h-16z" fill="#eeb42d"/>
<g class="lid"><path d="M102 522h196v34H102z" fill="#e33b4a"/><path d="M200 522h98v34h-98z" fill="#c3202f"/><path d="M184 522h32v34h-32z" fill="#ffd257"/><path d="M200 520c-58-2-70-46-42-50s42 26 42 50c0-24 14-54 42-50s16 48-42 50z" fill="none" stroke="#ffd257" stroke-width="13"/><circle cx="200" cy="518" r="11" fill="#eeb42d"/></g>
<g transform="rotate(-7 146 596)"><path d="M118 580h52l12 14-12 14h-52z" fill="#fff"/><circle cx="173" cy="594" r="3" fill="#a31725"/><text x="143" y="600" text-anchor="middle" font-family="Kalam" font-size="17" fill="#1c2a4d">Dad</text></g></g>
<g class="lights"><path d="M-300 60 0 60${wire.slice(1).map(([x, y]) => `L${x} ${y}`).join('')}L700 60" fill="none" stroke="#071430" stroke-width="3"/>${wire.map(([x, y], i) => `<circle cx="${x}" cy="${y + 8}" r="7" fill="${bulbs[i % 4]}"/>`).join('')}</g></svg>`;

export function snow(canvas) {
  const x = canvas.getContext('2d'); let run = true, flakes = [], sparks = [], w, h;
  const size = () => {
    const r = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * r; canvas.height = h * r; x.setTransform(r, 0, 0, r, 0, 0);
    flakes = Array.from({ length: Math.min(110, w * h / 4200) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 3, v: .4 + Math.random(), p: Math.random() * 6 }));
  };
  const draw = t => {
    if (!run) return;
    x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.globalAlpha = .85; x.beginPath();
    for (const f of flakes) {
      f.y += f.v; f.x += Math.sin(t / 1400 + f.p) * .35;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      x.moveTo(f.x + f.r, f.y); x.arc(f.x, f.y, f.r, 0, 7);
    }
    x.fill();
    sparks = sparks.filter(s => s.l > 0);
    for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += .13; s.vx *= .99; s.l -= .009; s.a += s.s; x.globalAlpha = Math.min(1, s.l * 2); x.fillStyle = s.c; x.save(); x.translate(s.x, s.y); x.rotate(s.a); x.fillRect(-4, -2.5, 8, 5); x.restore(); }
    requestAnimationFrame(draw);
  };
  size(); addEventListener('resize', size); if (!calm()) requestAnimationFrame(draw);
  return {
    burst() { if (!calm()) for (let i = 0; i < 130; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.7, v = 5 + Math.random() * 10; sparks.push({ x: w / 2, y: h * .68, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1 + Math.random() * .5, a: 0, s: (Math.random() - .5) * .3, c: ['#ffd257', '#fff', '#ff5a68', '#53d19a'][i % 4] }); } },
    stop() { run = false; removeEventListener('resize', size); }
  };
}

// Jingle Bells (1857) while the present bursts open, then Auld Lang Syne (1799) for the letter.
// Both are in the public domain, played on a made-up music box. No sound file needed.
const JINGLE = 'E1E1E2E1E1E2E1G1C1.5D.5E4F1F1F1.5F.5F1E1E1E.5E.5G1G1F1D1C4';
const JINGLE_BASS = [[261.63, 329.63], [261.63, 329.63], [261.63, 329.63], [261.63, 329.63], [174.61, 349.23], [261.63, 329.63], [196, 349.23], [261.63, 329.63]];
const TUNE = 'g1C1.5C.5C1E1D1.5C.5D1E1C1.5C.5E1G1A3A1G1.5E.5E1C1D1.5C.5D1E1C1.5a.5a1g1C3A1G1.5E.5E1C1D1.5C.5D1A1G1.5E.5E1G1A3c1G1.5E.5E1C1D1.5C.5D1E.5D.5C1.5a.5a1g1C3';
const HZ = { g: 392, a: 440, C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880, c: 1046.5 };
// The bass note under each bar of four beats; a bar with three notes changes on beats one, three and four.
const LOW = { C: 261.63, F: 174.61, G: 196, A: 220 };
const BASS = ['C', 'G', 'C', 'F', 'C', 'G', 'AFG', 'C', 'C', 'G', 'C', 'F', 'C', 'G', 'AFG', 'C'];
function musicBox() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  let ctx; try { ctx = new AC(); } catch { return null; }
  const out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
  const ping = (hz, t, g, len) => [[1, 1], [3, .18], [5.4, .06]].forEach(([m, k]) => {
    const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = hz * m;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * k, t + .006); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(v).connect(out); o.start(t); o.stop(t + len);
  });
  // A shake of sleigh bells: a short burst of high, hissy sound.
  const hiss = ctx.createBuffer(1, ctx.sampleRate * .12, ctx.sampleRate), h = hiss.getChannelData(0);
  for (let i = 0; i < h.length; i++) h[i] = (Math.random() * 2 - 1) * (1 - i / h.length) ** 3;
  const shake = (t, g) => {
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
    n.buffer = hiss; f.type = 'highpass'; f.frequency.value = 6500; v.gain.value = g; n.connect(f).connect(v).connect(out); n.start(t);
  };
  const quick = .22, start = ctx.currentTime + .15; let t = start;
  for (const [, n, d] of JINGLE.matchAll(/([A-G])([\d.]+)/g)) { ping(HZ[n], t, .22, 1.3); t += d * quick; }
  JINGLE_BASS.forEach(([low, high], i) => {
    const b = start + i * 4 * quick; ping(low, b, .1, .9); ping(high, b + 2 * quick, .07, .7);
    for (let k = 0; k < 4; k++) shake(b + k * quick, k % 2 ? .09 : .16);
  });
  const beat = .55; t += 1;
  for (let round = 0; round < 2; round++) {
    // The tune starts one beat before the first full bar.
    BASS.forEach((b, i) => {
      const at = t + (1 + i * 4) * beat;
      if (b.length > 1) return [[0, 0, 1], [0, 1, 1.5], [1, 2, 1], [2, 3, 1]].forEach(([n, k, m]) => ping(LOW[b[n]] * m, at + k * beat, .07, 1.6));
      [1, 1.5, 2, 1.5].forEach((m, k) => ping(LOW[b] * m, at + k * beat, .07, 1.6));
    });
    for (const [, n, d] of TUNE.matchAll(/([A-Gacg])([\d.]+)/g)) { ping(HZ[n], t, .22, 2.4); t += d * beat; }
  }
  // His letter read out loud, with the music turned down low behind it. It answers with a clock in seconds.
  const talk = ctx.createGain(); talk.connect(ctx.destination);
  let level = .5, quiet = false;
  const say = async bytes => {
    const v = ctx.createBufferSource(); v.buffer = await ctx.decodeAudioData(bytes.slice(0)); v.connect(talk);
    const at = ctx.currentTime + 1.2;
    level = .1; if (!quiet) out.gain.setTargetAtTime(level, ctx.currentTime, .4);
    v.onended = () => { level = .5; if (!quiet && ctx.state !== 'closed') out.gain.setTargetAtTime(level, ctx.currentTime, .8); };
    v.start(at);
    return () => ctx.currentTime - at;
  };
  return { say, rest(on) { (on ? ctx.suspend() : ctx.resume()).catch(() => {}); }, jingle: JINGLE_BASS.length * 4 * quick * 1000, mute(m) { quiet = m; out.gain.setTargetAtTime(m ? 0 : level, ctx.currentTime, .05); talk.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, .05); }, stop() { out.gain.setTargetAtTime(0, ctx.currentTime, .4); talk.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => ctx.close().catch(() => {}), 2000); } };
}

export const letterHTML = (l, esc) => `<h2>${esc(l.greeting)}</h2>${l.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}${l.closing ? `<p class="sign">${esc(l.closing)}</p>` : ''}${l.signature ? `<p class="sign">${esc(l.signature)}</p>` : ''}`;

let current = null;
export function playIntro(root, letter, esc, colours, voice) {
  current?.();
  root.hidden = false; root.className = '';
  root.innerHTML = `${scene(colours)}<canvas></canvas><div class="hello"><h1>Gifts for Dad</h1><p>There's something here for you.</p></div>
    <button class="btn go">Open your present</button><div id="letter"><article>${letterHTML(letter, esc)}</article><button class="btn next">Show the whole letter</button></div><button class="snd" hidden>Sound off</button>`;
  const s = snow(root.querySelector('canvas')), $ = q => root.querySelector(q), art = $('article'), next = $('.next'), snd = $('.snd');
  let alive = true, music = null, muted = false, all = false;
  const rest = () => music?.rest(document.hidden);
  return new Promise(done => {
    const end = () => { if (!alive) return; alive = false; current = null; document.removeEventListener('visibilitychange', rest); s.stop(); music?.stop(); root.hidden = true; root.innerHTML = ''; done(); };
    current = end;
    // The music waits while the app isn't on the screen.
    document.addEventListener('visibilitychange', rest);
    const words = [];
    art.querySelectorAll('h2,p').forEach(p => { p.innerHTML = p.textContent.split(' ').map(w => `<span class="w">${esc(w)}</span>`).join(' '); words.push([...p.children]); });
    const ready = () => { all = true; words.flat().forEach(w => w.classList.add('on')); next.textContent = "See what's inside"; };
    snd.onclick = () => { muted = !muted; music?.mute(muted); snd.textContent = muted ? 'Sound on' : 'Sound off'; };
    next.onclick = () => all ? end() : ready();
    $('.go').onclick = async () => {
      $('.go').disabled = true;
      music = musicBox(); snd.hidden = !music;
      const quick = calm();
      root.classList.add('shake'); await wait(quick ? 0 : 950); if (!alive) return;
      root.classList.replace('shake', 'open'); s.burst();
      // The letter waits for the end of Jingle Bells.
      await wait(quick ? 0 : Math.max(2900, (music?.jingle || 0) - 800)); if (!alive) return;
      root.classList.add('rise');
      if (quick) ready();
      // The recording was fetched when the app opened. If it isn't here in four seconds, the letter goes on without it.
      const sound = music && await Promise.race([voice, wait(4000)]); if (!alive) return;
      const clock = sound ? await music.say(sound.bytes).catch(() => null) : null; if (!alive || quick) return;
      if (!clock) await wait(1300);
      const box = $('#letter'), times = clock && sound.times?.length === words.flat().length ? sound.times : null;
      let n = 0;
      for (const p of words) {
        for (const w of p) { if (times) while (alive && !all && clock() < times[n]) await wait(40);
          n++; if (!alive || all) return; w.classList.add('on');
          const low = w.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 90;
          if (low > 0) box.scrollBy({ top: low + 60, behavior: 'smooth' });
          if (!times) await wait(150); }
        if (!times) await wait(750);
      }
      if (alive && !all) ready();
    };
  });
}
