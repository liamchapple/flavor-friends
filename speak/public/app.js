/* Speak Papa: a Duolingo-style pronunciation game with the Flavor Friends.
   Three lessons (gochujang, kimchi, gochugaru), each with a K-pop bonus phrase.
   Audio is the browser's own speech voice; speaking uses the browser's speech recognition. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const buzz = p => { try { window.FFH && FFH.buzz(p); } catch (e) {} };

const ICON = {
  spk: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
  slow: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 15c0-4 3.6-7 8-7s7 2.7 7 5.5h1.5a1.5 1.5 0 0 1 0 3H5.5A1.5 1.5 0 0 1 4 15zm3 3h3v2H7zm7 0h3v2h-3zM19 9a2 2 0 1 1 0 4V9z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1a7 7 0 0 0 6-6.9h-2z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.3 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.7 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21z"/></svg>',
  fire: '<svg viewBox="0 0 24 24"><path fill="#ff8a1f" d="M12 22c-4.4 0-7-3-7-6.6 0-3.9 3-6.2 4.2-9.4.3-.9 1.5-1 2-.2 1 1.5 1.3 3 1.2 4.4 1-.5 1.8-1.5 2.2-2.6.3-.7 1.3-.8 1.7-.1C17.8 9.6 19 12.2 19 15.4 19 19 16.4 22 12 22z"/><path fill="#ffd640" d="M12 21c-2 0-3.3-1.4-3.3-3.2 0-2 1.6-3.2 2.4-5 .2-.4.8-.4 1 0 .6 1 1 1.8 1 2.8.5-.3.9-.7 1.1-1.3.2-.4.7-.4.9 0 .6 1 1 2.2 1 3.4 0 1.9-1.4 3.3-3.1 3.3z"/></svg>',
  xp: '<svg viewBox="0 0 24 24"><path fill="#ffd640" stroke="#3b2418" stroke-width="1.6" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>'
};

/* ---------- content ---------- */
const L = [
  { id: 'jang', n: 1, friend: 'Hwakkeun', fkr: '화끈', col: '#c8281e', dark: '#8e1a12', plate: 'img/plate_jang.jpg', cut: 'img/jang.webp', art: 'img/jar.webp',
    word: { kr: '고추장', rom: 'gochujang', syl: ['GO', 'CHU', 'JANG'], krs: ['고', '추', '장'], say: 'GO-choo-jahng', stress: 0, ipa: '\\ˈgō-ˈchü-ˈjäŋ\\', mean: "It's a spicy yet sweet Korean chili paste." },
    parts: [{ kr: '고추', rom: 'gochu', mean: 'chili pepper' }, { kr: '장', rom: 'jang', mean: 'paste or sauce' }],
    adlib: 'Oo-wah!', hello: "I'm Hwakkeun. I'm the gochujang.",
    bonus: { kr: '맛있어', rom: 'masisseo', say: 'mah-shee-suh', mean: "It's delicious!", note: 'Say it after the first bite.' } },
  { id: 'chi', n: 2, friend: 'Chi-Chi', fkr: '치치', col: '#2e7a40', dark: '#1d5229', plate: 'img/plate_chi.jpg', cut: 'img/chi.webp', art: 'img/easel.webp',
    word: { kr: '김치', rom: 'kimchi', syl: ['KIM', 'CHI'], krs: ['김', '치'], say: 'KIM-chee', stress: 0, ipa: '\\ˈkim-chē\\', mean: 'A tangy, spicy fermented cabbage.' },
    parts: [{ kr: '배추', rom: 'baechu', mean: 'napa cabbage' }, { kr: '냠냠', rom: 'nyam-nyam', mean: 'yum yum' }],
    adlib: 'Nyam-nyam!', hello: "I'm Chi-Chi. I'm the kimchi.",
    bonus: { kr: '사랑해', rom: 'saranghae', say: 'sah-rahng-heh', mean: 'I love you!', note: 'Add a finger heart.' } },
  { id: 'garu', n: 3, friend: 'Maekomi', fkr: '매콤이', col: '#d6581c', dark: '#9a3c10', plate: 'img/plate_garu.jpg', cut: 'img/garu.webp', art: null,
    word: { kr: '고춧가루', rom: 'gochugaru', syl: ['GO', 'CHU', 'GA', 'RU'], krs: ['고', '춧', '가', '루'], say: 'GO-choo-GAH-roo', stress: 2, ipa: null, mean: 'Korean red pepper flakes.' },
    parts: [{ kr: '고추', rom: 'gochu', mean: 'chili pepper' }, { kr: '가루', rom: 'garu', mean: 'powder or flakes' }],
    adlib: 'Kyahhh!', hello: "I'm Maekomi. I'm the gochugaru.",
    bonus: { kr: '화이팅', rom: 'hwaiting', say: 'hwa-ee-ting', mean: 'You can do it!', note: 'The cheer you hear at every K-pop show.' } }
];
L.forEach(l => {
  l.word.audio = l.id + '_word'; l.word.slowAudio = l.id + '_slow';
  l.parts[0].audio = l.id + '_p0'; l.parts[1].audio = l.id + '_p1'; l.bonus.audio = l.id + '_bonus';
});
const MEANINGS = ['A sweet rice cake.', 'Grilled marinated beef.', 'Toasted sesame oil.', 'A cold noodle soup.', 'Soy sauce.', 'Crispy fried chicken.'];
const MEAN_PARTS = ['garlic', 'rice', 'soy bean', 'sesame', 'green onion', 'sugar'];
const ALLWORDS = () => L.flatMap(l => [l.word, ...l.parts, l.bonus]);

/* ---------- saved progress ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('sp-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sp-' + k, JSON.stringify(v)); } catch (e) {} }
};
const qs = new URLSearchParams(location.search);
let done = store.get('done', []);
if (qs.has('all')) done = L.map(l => l.id);
const today = () => new Date().toISOString().slice(0, 10);
function streak() {
  const s = store.get('streak', { n: 0, last: null });
  if (!s.last) return 0;
  const gap = (Date.parse(today()) - Date.parse(s.last)) / 864e5;
  return gap <= 1 ? s.n : 0;
}
function bumpStreak() {
  const s = store.get('streak', { n: 0, last: null }), t = today();
  if (s.last === t) return s.n;
  const gap = s.last ? (Date.parse(t) - Date.parse(s.last)) / 864e5 : 99;
  const n = gap === 1 ? s.n + 1 : 1; store.set('streak', { n, last: t }); return n;
}

/* ---------- sound ---------- */
let ac = null;
function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
function tone(freq, t0, dur, type = 'triangle', vol = .18) {
  const a = ctx(); if (!a) return; const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0); g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02);
}
function kick(t0, vol = .5) {
  const a = ctx(); if (!a) return; const o = a.createOscillator(), g = a.createGain();
  o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + .14);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .18);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + .2);
}
function hat(t0, vol = .08) {
  const a = ctx(); if (!a) return; const len = a.sampleRate * .04, b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(t0);
}
const sfx = {
  ok() { const a = ctx(); if (!a) return; const t = a.currentTime; tone(784, t, .12); tone(1175, t + .09, .22); buzz('success'); },
  bad() { const a = ctx(); if (!a) return; const t = a.currentTime; tone(196, t, .22, 'square', .1); tone(147, t + .12, .25, 'square', .1); buzz('error'); },
  tap() { const a = ctx(); if (!a) return; tone(660, a.currentTime, .06, 'sine', .08); buzz('tap'); },
  win() { const a = ctx(); if (!a) return; const t = a.currentTime;[523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .09, .3)); buzz('success'); }
};

/* ---------- speech out ---------- */
let voices = [];
const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch (e) {} };
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
const voiceFor = lang => voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang)) || null;
function speak(text, lang = 'ko', rate = .85, pitch = 1) {
  if (!('speechSynthesis' in window)) return false;
  try {
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); const v = voiceFor(lang);
    if (v) u.voice = v; u.lang = lang === 'ko' ? 'ko-KR' : 'en-US'; u.rate = rate; u.pitch = pitch; speechSynthesis.speak(u); return true;
  } catch (e) { return false; }
}
/* ---------- recorded voices ---------- */
// Each Friend's lines were recorded with ElevenLabs. The phone's voice is only a fallback.
const BUF = {}, LOADING = {};
function loadClip(name) {
  if (BUF[name] || LOADING[name]) return LOADING[name] || Promise.resolve(BUF[name]);
  const a = ctx(); if (!a) return Promise.resolve(null);
  return LOADING[name] = fetch('audio/' + name + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(b => new Promise((res, rej) => a.decodeAudioData(b, res, rej))).then(d => (BUF[name] = d))
    .catch(() => null).finally(() => { delete LOADING[name]; });
}
function preload(l) { [l.word.audio, l.word.slowAudio, l.parts[0].audio, l.parts[1].audio, l.bonus.audio, l.id + '_adlib', l.id + '_hello'].forEach(loadClip); }
let playing = null;
function stopClip() { try { playing && playing.stop(); } catch (e) {} playing = null; try { speechSynthesis.cancel(); } catch (e) {} }
async function clip(name, rate = 1) {
  const a = ctx(); if (!a || !name) return false;
  const d = BUF[name] || await loadClip(name); if (!d) return false;
  stopClip(); const src = a.createBufferSource(); src.buffer = d; src.playbackRate.value = rate;
  const g = a.createGain(); g.gain.value = 1; src.connect(g).connect(a.destination); src.start(); playing = src;
  return new Promise(r => { src.onended = () => r(true); });
}
async function sayWord(w, slow) {
  if (slow && w.slowAudio) { if (await clip(w.slowAudio) !== false) return; }
  if (w.audio) { const ok = await clip(w.audio, slow ? .72 : 1); if (ok !== false) return; }
  if (voiceFor('ko') || !voices.length) speak(w.kr, 'ko', slow ? .5 : .85);
  else speak((w.say || w.rom).replace(/-/g, ' '), 'en', slow ? .55 : .9);
}
const adlib = l => clip(l.id + '_adlib');

/* ---------- speech in ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function similar(heard, target) {
  heard = heard.replace(/[\s.,!?]/g, ''); if (!heard) return 0;
  if (heard.includes(target)) return 1;
  const a = [...target], b = [...heard];
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[a.length][b.length] / a.length;
}

/* ---------- mic capture for the pronunciation coach ---------- */
// Records one attempt: waits for speech to start, stops after a short silence (or 4 seconds, or a second tap).
async function record(onLevel, onState) {
  const a = ctx();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const src = a.createMediaStreamSource(stream), proc = a.createScriptProcessor(2048, 1, 1), mute = a.createGain(); mute.gain.value = 0;
  src.connect(proc); proc.connect(mute).connect(a.destination);
  const chunks = []; let floor = null, started = false, quiet = 0, t = 0, pre = [], finish, ended = false;
  const done = new Promise(r => finish = r);
  const blockDur = 2048 / a.sampleRate;
  onState && onState('listening');
  function end(cancel) {
    if (ended) return; ended = true;
    try { proc.disconnect(); src.disconnect(); mute.disconnect(); } catch (e) {}
    stream.getTracks().forEach(k => k.stop());
    if (cancel || !chunks.length) return finish(null);
    const n = chunks.reduce((s, c) => s + c.length, 0), data = new Float32Array(n); let o = 0;
    for (const c of chunks) { data.set(c, o); o += c.length; }
    finish({ data, rate: a.sampleRate });
  }
  proc.onaudioprocess = e => {
    const x = new Float32Array(e.inputBuffer.getChannelData(0)); t += blockDur;
    let p = 0; for (let i = 0; i < x.length; i++) p += x[i] * x[i];
    const db = 10 * Math.log10(p / x.length + 1e-10);
    onLevel && onLevel(Math.max(0, Math.min(1, (db + 60) / 45)));
    if (t < .25) { floor = floor == null ? db : Math.min(floor, db); pre.push(x); if (pre.length > 3) pre.shift(); return; }
    if (!started) {
      pre.push(x); if (pre.length > 4) pre.shift();
      if (db > Math.max(floor + 12, -50)) { started = true; chunks.push(...pre); onState && onState('heard'); }
      else if (t > 6) end(true);
      return;
    }
    chunks.push(x);
    quiet = db < Math.max(floor + 7, -55) ? quiet + blockDur : 0;
    if (quiet > .6 || t > 4.5) end(false);
  };
  return { done, stop: cancel => end(cancel === true) };
}
function playSeg(ref, seg) {
  const a = ctx(); stopClip();
  const start = ref.f.t0 + seg[0] * 0.01, dur = Math.max(.15, (seg[1] - seg[0] + 1) * 0.01 + .05);
  const src = a.createBufferSource(); src.buffer = ref.d; src.connect(a.destination); src.start(0, Math.max(0, start - .03), dur + .06); playing = src;
}
function tipFor(w, i) {
  const s = w.syl[i];
  if (/CH/.test(s)) return 'Korean ch is softer than English. Keep the breath light.';
  if (/^G/.test(s)) return 'A gentle g, almost halfway to a k.';
  if (/^K/.test(s)) return 'A light k, without a big puff of air.';
  if (/^J/.test(s)) return 'Soft j, then a round "ahng" with the ng at the back.';
  if (/^R/.test(s)) return 'A quick tap of the tongue, between an r and an l.';
  return 'Listen to it on its own, then copy the shape of the sound.';
}
function drawWave(cv, rf, uf, r, col) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, mid = H / 2;
  g.clearRect(0, 0, W, H);
  // line the player's frames up with the Friend's using the alignment path
  const n = rf.db.length, map = new Array(n).fill(0);
  for (const [i, j] of r.path) map[i] = j;
  const norm = (v, pk) => Math.max(0, (v - (pk - 40)) / 40);
  g.fillStyle = col; g.globalAlpha = .9;
  for (let i = 0; i < n; i++) { const x = i / n * W, h = norm(rf.db[i], rf.peak) * (mid - 8); g.fillRect(x, mid - h, W / n + .5, h); }
  g.fillStyle = '#3b2418'; g.globalAlpha = .75;
  for (let i = 0; i < n; i++) { const x = i / n * W, h = norm(uf.db[map[i]] ?? -99, uf.peak) * (mid - 8); g.fillRect(x, mid, W / n + .5, h); }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(59,36,24,.35)'; g.setLineDash([5, 5]); g.lineWidth = 2;
  r.segs.slice(1).forEach(([a]) => { const x = a / n * W; g.beginPath(); g.moveTo(x, 6); g.lineTo(x, H - 6); g.stroke(); });
  g.setLineDash([]); g.fillStyle = col; g.font = '800 20px "Noto Sans KR",sans-serif'; g.fillText('Friend', 8, 22);
  g.fillStyle = '#3b2418'; g.fillText('You', 8, H - 10);
}

/* ---------- home ---------- */
function home() {
  show('home');
  const next = L.find(l => !done.includes(l.id));
  const xp = store.get('xp', 0), st = streak();
  const h = $('#home'); h.innerHTML = '';
  h.append(el('div', 'top', `<div class="brand">Speak Papa</div><div class="stat" title="Day streak">${ICON.fire}<span>${st}</span></div><div class="stat" title="XP">${ICON.xp}<span>${xp}</span></div>`));
  const lines = !next ? ['You did all three. <b>Hwaiting!</b>', 'Go again any time. Streaks count every day.'] :
    next.n === 1 ? ['Annyeong! I\'m <b>Kko-Kko</b>.', 'Three words. Learn them before the pizza arrives.'] :
    [`Nice work. Next up: <b>${next.friend}</b>.`, `Lesson ${next.n} is ${next.word.rom}.`];
  h.append(el('div', 'host', `<img src="img/kko.webp" alt="Kko-Kko"><div class="bubble">${lines[0]}<br><span style="font-weight:700">${lines[1]}</span></div>`));
  const path = el('div', 'path');
  L.forEach((l, i) => {
    const open = i === 0 || done.includes(L[i - 1].id) || done.includes(l.id);
    const node = el('div', 'node' + (open ? '' : ' locked'));
    node.style.setProperty('--fc', l.col); node.style.setProperty('--fd', l.dark);
    const b = el('button', 'disc', `<img src="${l.cut}" alt="">`);
    b.setAttribute('aria-label', `Lesson ${l.n}: ${l.word.rom}${open ? '' : ', locked'}`);
    b.onclick = () => { sfx.tap(); if (!open) return modal(`<img src="img/kko.webp" alt=""><h3>Not yet</h3><p>Finish lesson ${l.n - 1} first.</p><button class="btn" onclick="this.closest('.modal').classList.remove('on')">OK</button>`); startLesson(l); };
    node.append(b);
    if (done.includes(l.id)) node.append(el('div', 'done', '✓'));
    if (next === l) node.append(el('div', 'start', 'START'));
    node.append(el('div', 'lab', `<span class="chewy">${l.word.rom}</span><small>Lesson 0${l.n} · ${l.friend}</small>`));
    path.append(node);
  });
  h.append(path);
  h.append(el('div', 'sec', 'Sticker book'));
  const sb = el('div', 'stickers');
  [...L, { id: 'kko', friend: 'Kko-Kko', cut: 'img/kko.webp' }].forEach((l, i) => {
    const got = l.id === 'kko' ? done.length === 3 : done.includes(l.id);
    const s = el('div', 'stk' + (got ? '' : ' empty'), `<img src="${l.cut}" alt=""><span>${got ? l.friend : '?'}</span>`);
    s.style.setProperty('--rot', [-3, 2, -2, 3][i] + 'deg'); sb.append(s);
  });
  h.append(sb);
  h.append(el('div', 'foot', 'HORNET x LIAM CHAPPLE x ANDY BAKER<br>Pitch prototype. Not an official Papa Johns app.'));
}

/* ---------- lesson engine ---------- */
let S = null; // current lesson state
function startLesson(l) {
  ctx(); preload(l); L.forEach(preload);
  const steps = ['intro', 'listen', 'tiles', 'match', 'meaning', 'part', 'stress', 'speak', 'beat', 'bonus', 'bonusq'];
  S = { l, steps, i: 0, hearts: 5, right: 0, asked: 0, xp: 0 };
  document.documentElement.style.setProperty('--c', l.col);
  document.documentElement.style.setProperty('--cd', l.dark);
  $('#plate').src = l.plate; $('#plate').style.objectPosition = l.id === 'garu' ? '50% 92%' : l.id === 'chi' ? '60% 75%' : '35% 80%'; $('#plate').alt = `${l.friend} with an open pizza box on a kitchen counter`;
  show('lesson'); drawHearts(); step();
}
function drawHearts() { $('#hearts').innerHTML = ICON.heart + '<span>' + S.hearts + '</span>'; }
function setSay(html, adlib) {
  const st = $('#stage'); st.querySelectorAll('.say,.adlib').forEach(e => e.remove());
  if (html) st.append(el('div', 'say', html));
  if (adlib) st.append(el('div', 'adlib', adlib));
}
function step() {
  hideSheet();
  $('#progi').style.width = (S.i / S.steps.length * 100) + '%';
  if (S.i >= S.steps.length) return finish();
  const P = $('#panel'), F = $('#foot2'); P.classList.remove('coached'); P.innerHTML = ''; F.innerHTML = ''; P.scrollTop = 0;
  EX[S.steps[S.i]](P, F, S.l);
}
function next() { S.i++; step(); }
function checkBtn(F, onCheck) {
  const b = el('button', 'btn', 'CHECK'); b.disabled = true; b.onclick = onCheck; F.append(b); return b;
}
function result(ok, msg, after) {
  S.asked++;
  if (ok) { S.right++; S.xp += 10; sfx.ok(); const t = pick([S.l.adlib, 'Daebak!', 'Nice!', S.l.adlib]); setSay(null, t); if (t === S.l.adlib) setTimeout(() => adlib(S.l), 260); }
  else { S.hearts--; drawHearts(); sfx.bad(); }
  const sh = $('#sheet'); sh.className = 'sheet on ' + (ok ? 'ok' : 'bad');
  sh.innerHTML = `<h3>${ok ? pick(['Nice!', 'Perfect!', 'You got it!', 'Daebak!']) : 'Not quite'}</h3><p>${msg || ''}</p>`;
  const b = el('button', 'btn', 'CONTINUE'); sh.append(b); b.focus({ preventScroll: true });
  b.onclick = () => { sfx.tap(); if (S.hearts <= 0) return outOfHearts(); (after || next)(); };
}
function hideSheet() { $('#sheet').className = 'sheet'; }
function outOfHearts() {
  modal(`<img src="${S.l.cut}" alt=""><h3>Out of hearts</h3><p>${S.l.friend} says try that lesson again. You'll have it this time.</p>
    <button class="btn" id="m-retry">TRY AGAIN</button><button class="btn ghost" id="m-home">Back to lessons</button>`);
  $('#m-retry').onclick = () => { closeModal(); startLesson(S.l); };
  $('#m-home').onclick = () => { closeModal(); home(); };
}
function wordCard(w, l, opts = {}) {
  const c = el('div', 'card');
  c.append(el('div', 'tape l')); c.append(el('div', 'tape r'));
  c.append(el('div', '', `<span class="lessonstamp">${opts.stamp || 'LESSON 0' + l.n}</span>`));
  if (w.syl) {
    const row = el('div', 'syls');
    w.syl.forEach((s, i) => row.append(el('div', 'syl' + (i === w.stress ? ' hot' : ''), `<span class="k">${w.krs[i]}</span><span class="r">${s}</span>`)));
    c.append(row);
  } else c.append(el('div', 'kr', `<div style="font-size:52px;text-align:center;margin:10px 0 0">${w.kr}</div>`));
  c.append(el('div', 'sayit', 'say it: ' + w.say));
  if (w.ipa) c.append(el('div', 'ipa', `${w.syl.map(x => x.toLowerCase()).join('·')} &nbsp; ${w.ipa}`));
  c.append(el('div', 'def', w.mean));
  const hear = el('div', 'hear');
  const b1 = el('button', '', ICON.spk + 'Hear it'), b2 = el('button', 'slow', ICON.slow + 'Slow');
  b1.onclick = () => { sfx.tap(); sayWord(w); }; b2.onclick = () => { sfx.tap(); sayWord(w, true); };
  hear.append(b1, b2); c.append(hear);
  if (opts.art) { const im = el('img', 'lidart'); im.src = opts.art; im.alt = ''; c.append(im); }
  return c;
}
function choiceGrid(P, items, render, isRight, F, two) {
  const g = el('div', 'choices' + (two ? ' two' : '')); let sel = null;
  const chk = checkBtn(F, () => {
    const ok = isRight(sel.item); [...g.children].forEach(c => { c.disabled = true; if (isRight(c.item)) c.classList.add('right'); });
    if (!ok) sel.classList.add('wrong'); chk.remove(); return ok;
  });
  items.forEach(it => {
    const b = el('button', 'ch', render(it)); b.item = it;
    b.onclick = () => { sfx.tap(); [...g.children].forEach(c => c.classList.remove('sel')); b.classList.add('sel'); sel = b; chk.disabled = false; if (it.kr && !two) sayWord(it); };
    g.append(b);
  });
  P.append(g); return chk;
}

const EX = {
  intro(P, F, l) {
    setSay(`<b>안녕!</b> ${l.hello}`, l.adlib);
    clip(l.id + '_hello').then(ok => { if (ok && S && S.steps[S.i] === 'intro') setTimeout(() => sayWord(l.word), 250); });
    P.append(el('div', 'q', `<small>New word</small>Say hi to ${l.word.rom}`));
    P.append(wordCard(l.word, l, { art: l.art }));
    if (l.id === 'garu') P.append(el('div', 'note', 'The ㅅ under 춧 is nearly silent. Most English menus spell it gochugaru.'));
    const b = el('button', 'btn', 'CONTINUE'); b.onclick = () => { sfx.tap(); next(); }; F.append(b);
  },
  listen(P, F, l) {
    setSay('Which one did I say?');
    P.append(el('div', 'q', '<small>Listen</small>Tap what you hear'));
    const play = el('button', 'bigplay', `<span style="color:#fff">${ICON.spk}</span>`); play.setAttribute('aria-label', 'Play the word');
    play.onclick = () => { sfx.tap(); sayWord(l.word); }; P.append(play);
    const pool = shuffle(ALLWORDS().filter(w => w.kr !== l.word.kr && w.kr.length >= 2)).slice(0, 2);
    const items = shuffle([l.word, ...pool]);
    const chk = choiceGrid(P, items, w => `<span class="k">${w.kr}</span><span>${w.rom}</span>`, w => w === l.word, F);
    const orig = chk.onclick; chk.onclick = () => { const ok = orig(); result(ok, ok ? `${l.word.kr} is ${l.word.rom}.` : `It was ${l.word.kr}, ${l.word.rom}.`); };
    setTimeout(() => sayWord(l.word), 400);
  },
  tiles(P, F, l) {
    setSay('Build me, one syllable at a time.');
    P.append(el('div', 'q', `<small>Build it</small>Spell ${l.word.kr} in English`));
    const slots = el('div', 'slots'), tiles = el('div', 'tiles');
    const extra = shuffle(['MA', 'BUL', 'SA', 'GI', 'NAM', 'KO', 'JI'].filter(x => !l.word.syl.includes(x))).slice(0, 2);
    const chosen = [];
    shuffle([...l.word.syl, ...extra]).forEach(s => {
      const t = el('button', 'tile', s);
      t.onclick = () => {
        if (t.classList.contains('used')) return; sfx.tap(); t.classList.add('used');
        const c = el('button', 'tile', s); c.onclick = () => { sfx.tap(); c.remove(); t.classList.remove('used'); chosen.splice(chosen.indexOf(c), 1); chk.disabled = !chosen.length; };
        chosen.push(c); slots.append(c); chk.disabled = false;
      };
      tiles.append(t);
    });
    P.append(slots, tiles);
    const chk = checkBtn(F, () => {
      const got = [...slots.children].map(c => c.textContent).join(''), ok = got === l.word.syl.join('');
      chk.remove(); result(ok, ok ? `${l.word.syl.join(' · ')}` : `It's ${l.word.syl.join(' · ')}.`);
    });
  },
  match(P, F, l) {
    setSay('Match each word to what it means.');
    P.append(el('div', 'q', '<small>Match</small>Tap the pairs'));
    const items = [l.word, ...l.parts, l.bonus].filter((w, i, a) => a.findIndex(x => x.kr === w.kr) === i).slice(0, 4);
    const left = shuffle(items), right = shuffle(items), g = el('div', 'match');
    let a = null, b = null, pairs = 0, misses = 0;
    const short = w => w === l.word ? w.rom : w.mean.replace(/[.!]$/, '');
    for (let i = 0; i < left.length; i++) {
      const x = el('button', 'ch', `<span class="k">${left[i].kr}</span>`); x.w = left[i]; x.side = 'k';
      const y = el('button', 'ch', short(right[i])); y.w = right[i]; y.side = 'm';
      g.append(x, y);
    }
    g.onclick = e => {
      const t = e.target.closest('.ch'); if (!t || t.disabled) return; sfx.tap();
      if (t.side === 'k') { if (a) a.classList.remove('sel'); a = t; sayWord(t.w); } else { if (b) b.classList.remove('sel'); b = t; }
      t.classList.add('sel');
      if (a && b) {
        if (a.w === b.w) { [a, b].forEach(z => { z.classList.remove('sel'); z.classList.add('right'); z.disabled = true; }); const z = [a, b]; setTimeout(() => z.forEach(q => q.classList.add('gone')), 380); pairs++; buzz('light'); }
        else { misses++; [a, b].forEach(z => { z.classList.remove('sel'); z.classList.add('wrong'); }); const z = [a, b]; setTimeout(() => z.forEach(q => q.classList.remove('wrong')), 400); buzz('error'); }
        a = b = null;
        if (pairs === left.length) setTimeout(() => result(misses < 2, misses ? `${misses} mix-up${misses > 1 ? 's' : ''}, but you got there.` : 'Clean sweep.'), 420);
      }
    };
    P.append(g);
  },
  meaning(P, F, l) {
    setSay(`So what am I, really?`);
    P.append(el('div', 'q', `<small>Meaning</small>What is ${l.word.rom}?`));
    const items = shuffle([l.word.mean, ...shuffle(MEANINGS).slice(0, 2)]);
    const chk = choiceGrid(P, items.map(m => ({ m })), it => it.m, it => it.m === l.word.mean, F);
    const orig = chk.onclick; chk.onclick = () => { const ok = orig(); result(ok, l.word.mean); };
  },
  part(P, F, l) {
    const p = l.parts[0];
    setSay(`Little secret: ${l.word.kr} hides another word.`);
    P.append(el('div', 'q', `<small>Word inside a word</small>${p.kr} (${p.rom}) means...`));
    const items = shuffle([p.mean, ...shuffle(MEAN_PARTS).slice(0, 3)]);
    const chk = choiceGrid(P, items.map(m => ({ m })), it => it.m, it => it.m === p.mean, F, true);
    const orig = chk.onclick; chk.onclick = () => { const ok = orig(); result(ok, `${p.kr} is ${p.mean}. ${l.parts[1].kr} is ${l.parts[1].mean}.`); };
    sayWord(p);
  },
  stress(P, F, l) {
    setSay('Which part do you punch?');
    P.append(el('div', 'q', '<small>Stress</small>Tap the syllable you say loudest'));
    const items = l.word.syl.map((s, i) => ({ s, i, k: l.word.krs[i] }));
    const chk = choiceGrid(P, items, it => `<span class="k">${it.k}</span><span class="chewy" style="font-size:22px">${it.s}</span>`, it => it.i === l.word.stress, F, true);
    [...P.querySelectorAll('.ch')].forEach(c => c.classList.add('big'));
    const orig = chk.onclick; chk.onclick = () => { const ok = orig(); result(ok, `Say it: ${l.word.say}`); };
    sayWord(l.word);
  },
  speak(P, F, l) {
    const w = l.word, N = w.syl.length;
    setSay(`Your turn. Say ${w.rom} like me!`);
    P.append(el('div', 'q', `<small>Speak</small>Say it out loud`));
    const head = el('div', 'bighead', `<div class="kr" style="text-align:center;font-size:50px;line-height:1.05">${w.kr}</div><div class="sayit" style="text-align:center;margin-top:2px">${w.say}</div>`);
    const box = el('div', 'coach');
    const row = el('div', 'syls csyl');
    w.syl.forEach((x, i) => row.append(el('div', 'syl', `<span class="k">${w.krs[i]}</span><span class="r">${x}</span><i class="bars"><b class="rb"></b><b class="ub"></b></i>`)));
    const wave = el('canvas', 'wave'); wave.width = 680; wave.height = 150;
    const mic = el('button', 'mic', ICON.mic + '<span class="lvl"></span>'); mic.setAttribute('aria-label', 'Tap and say the word');
    const msg = el('div', 'heard', 'Tap the mic, then say it.');
    const score = el('div', 'cscore');
    const tips = el('div', 'tips');
    const ctl = el('div', 'hear');
    const hearMe = el('button', 'slow', ICON.spk + 'Hear yours'), hearF = el('button', '', ICON.spk + 'Hear ' + l.friend);
    hearMe.disabled = true; ctl.append(hearF, hearMe);
    box.append(score, row, wave, tips);
    P.append(head, mic, msg, box, ctl);
    const skip = el('button', 'btn ghost', "Can't talk now"); F.append(skip);
    skip.onclick = () => { sfx.tap(); stopRec(); next(); };
    hearF.onclick = () => { sfx.tap(); sayWord(w); };
    let ref = null, userBuf = null, tries = 0, passed = false, rec = null;
    const refReady = (async () => { const d = BUF[w.audio] || await loadClip(w.audio); if (!d) return null; ref = { d, f: PA.features(d.getChannelData(0), d.sampleRate) }; return ref; })();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mic.disabled = true; msg.innerHTML = "This browser can't use the mic here. Say it out loud anyway, then continue.";
      const c = el('button', 'btn', 'I SAID IT'); c.onclick = () => { sfx.tap(); next(); }; F.prepend(c); return;
    }
    hearMe.onclick = () => { if (!userBuf) return; sfx.tap(); stopClip(); const a = ctx(), src = a.createBufferSource(); src.buffer = userBuf; src.connect(a.destination); src.start(); playing = src; };
    function stopRec() { if (rec) rec.stop(true); }
    mic.onclick = async () => {
      if (rec) { rec.stop(); return; }
      sfx.tap(); stopClip();
      try { rec = await record(lv => { mic.style.setProperty('--lv', lv.toFixed(2)); }, state => {
        if (state === 'listening') { mic.classList.add('live'); msg.innerHTML = 'Listening... say it now.'; }
        if (state === 'heard') msg.innerHTML = 'Got it...';
      }); }
      catch (e) { rec = null; msg.innerHTML = e && e.name === 'NotAllowedError' ? 'The mic is blocked. Allow it in your browser settings, or skip for now.' : "The mic didn't start. Try again, or skip for now."; return; }
      const out = await rec.done; rec = null; mic.classList.remove('live'); mic.style.setProperty('--lv', 0);
      if (!out) { msg.innerHTML = 'Tap the mic, then say it.'; return; }
      await refReady;
      if (!ref) { msg.innerHTML = "Couldn't load " + l.friend + "'s voice to compare. Continue when you're ready."; return; }
      const a = ctx(); userBuf = a.createBuffer(1, out.data.length, out.rate); userBuf.copyToChannel(out.data, 0); hearMe.disabled = false;
      const uf = PA.features(out.data, out.rate), r = PA.compare(ref.f, uf, N, w.stress);
      if (!r.ok) { sfx.bad(); msg.innerHTML = r.reason === 'quiet' ? "I couldn't hear you. Get a bit closer to the mic." : 'That was very short. Say the whole word.'; return; }
      tries++; show(r, uf);
    };
    // footer after a result: TRY AGAIN beside CONTINUE (or beside skip until the player can move on)
    function foot(canGo) {
      F.innerHTML = ''; const pair = el('div', 'pair');
      const t = el('button', 'btn alt', 'TRY AGAIN'); t.onclick = () => { sfx.tap(); retry(); };
      const c = canGo ? el('button', 'btn', 'CONTINUE') : el('button', 'btn ghost', "Can't talk now");
      c.onclick = () => { sfx.tap(); stopRec(); if (canGo && !passed) S.asked++; next(); };
      pair.append(t, c); F.append(pair);
    }
    function retry() {
      if (rec) return;
      box.classList.remove('on'); P.classList.remove('coached'); score.innerHTML = ''; tips.innerHTML = '';
      [...row.children].forEach(c => c.classList.remove('g', 'a', 'r'));
      wave.getContext('2d').clearRect(0, 0, wave.width, wave.height);
      mic.onclick();
    }
    function show(r, uf) {
      box.classList.add('on'); P.classList.add('coached');
      const tag = r.overall >= 85 ? 'Native-level!' : r.overall >= 65 ? 'Nice!' : r.overall >= 45 ? 'Getting there' : 'Not quite';
      score.innerHTML = `<b style="--p:${r.overall}">${r.overall}</b><span><em>${tag}</em>How close you sound to ${l.friend}</span>`;
      msg.innerHTML = '';
      const dbs = r.syl.flatMap(x => [x.refDb, x.userDb]), lo = Math.min(...dbs) - 3, hi = Math.max(...dbs);
      [...row.children].forEach((c, i) => {
        const x = r.syl[i]; c.classList.remove('g', 'a', 'r'); c.classList.add(x.score >= 70 ? 'g' : x.score >= 45 ? 'a' : 'r');
        c.querySelector('.rb').style.height = (14 + 86 * (x.refDb - lo) / (hi - lo || 1)) + '%';
        c.querySelector('.ub').style.height = (14 + 86 * (x.userDb - lo) / (hi - lo || 1)) + '%';
      });
      drawWave(wave, ref.f, uf, r, l.col);
      tips.innerHTML = '';
      const add = (html, seg) => { const t = el('div', 'tip', '<span>' + html + '</span>'); if (seg != null) { const b = el('button', 'mini', ICON.spk + 'Hear it'); b.onclick = () => { sfx.tap(); playSeg(ref, r.segs[seg]); }; t.append(b); } tips.append(t); };
      const wk = r.weakest, ws = r.syl[wk];
      if (ws.score < 70) add(`Work on <b class="kr">${w.krs[wk]}</b> (${w.syl[wk]}). ${tipFor(w, wk)}`, wk);
      if (!r.stressOk) add(`${l.friend} is loudest on <b class="kr">${w.krs[r.refTop]}</b>. You leaned on <b class="kr">${w.krs[r.loudest]}</b>. Copy the rhythm.`, r.refTop);
      if (r.pace > 1.7) add('A little slow. Say it in one breath, like a single word.');
      else if (r.pace < .55) add('A bit rushed. Give every syllable its own beat.');
      if (!tips.children.length) add(r.overall >= 85 ? `That's the one. ${l.friend} approves.` : 'Every syllable landed. Try once more for an even closer match.');
      requestAnimationFrame(() => { P.scrollTop = 0; });
      if (r.overall >= 55 && !passed) {
        passed = true; S.asked++; S.right++; S.xp += r.overall >= 85 ? 20 : 15; sfx.ok(); setSay(null, l.adlib); setTimeout(() => adlib(l), 300);
        mic.setAttribute('aria-label', 'Try again'); msg.innerHTML = 'Tap TRY AGAIN to go for a higher score.';
      } else if (!passed) {
        sfx.bad(); msg.innerHTML = tries >= 3 ? 'Keep practising it. You can move on now.' : 'Listen to ' + l.friend + ', then tap TRY AGAIN.';
      }
      foot(passed || tries >= 3);
    }
  },
  beat(P, F, l) {
    setSay('Sing-along! Tap when the ball lands.');
    P.append(el('div', 'q', '<small>Sing-along</small>Tap on every bounce'));
    const box = el('div', 'beatbox'), row = el('div', 'beatrow'), ball = el('div', 'ball'), count = el('div', 'count'), judge = el('div', 'judge');
    l.word.syl.forEach((s, i) => row.append(el('div', 'syl' + (i === l.word.stress ? ' hot' : ''), `<span class="k">${l.word.krs[i]}</span><span class="r">${s}</span>`)));
    box.append(row, ball, count, judge); P.append(box);
    const tap = el('button', 'tap', 'START'); F.append(tap);
    const N = l.word.syl.length, BPM = 96, beat = 60 / BPM, ROUNDS = 2, total = N * ROUNDS;
    const scale = [392, 440, 523, 587, 659];
    let t0 = 0, raf = 0, hits = 0, judged = [], running = false;
    const pos = k => { const c = row.children[k % N], br = box.getBoundingClientRect(), r = c.getBoundingClientRect(); return { x: r.left - br.left + r.width / 2, y: r.top - br.top - 22 }; };
    function frame() {
      const a = ctx(), t = a.currentTime - t0, k = t / beat - 4;
      if (k < 0) { count.textContent = Math.ceil(-k); ball.style.display = 'none'; }
      else count.textContent = '';
      if (k >= -1 && k < total - 1) {
        const i = Math.max(0, Math.floor(k)), f = k - Math.floor(k), A = pos(k < 0 ? 0 : i), B = pos(k < 0 ? 0 : i + 1);
        const x = k < 0 ? A.x : A.x + (B.x - A.x) * f, y = (k < 0 ? A.y : A.y) - 120 * 4 * f * (1 - f);
        ball.style.display = 'block'; ball.style.left = x + 'px'; ball.style.top = y + 'px';
      }
      for (let j = 0; j < total; j++) if (!judged[j] && t > (4 + j) * beat + .2) { judged[j] = 'miss'; show2('Miss', '#b8a58c'); }
      if (k > total + .5) return end();
      raf = requestAnimationFrame(frame);
    }
    function show2(txt, c) { judge.textContent = txt; judge.style.color = c; }
    function start() {
      const a = ctx(); running = true; hits = 0; judged = []; t0 = a.currentTime + .15;
      for (let b = 0; b < 4 + total + 1; b++) {
        const tb = t0 + b * beat; if (b < 4) { tone(880, tb, .05, 'sine', .12); hat(tb); continue; }
        kick(tb, .45); hat(tb + beat / 2);
        const j = b - 4; if (j < total) tone(scale[j % N] * (j % N === l.word.stress ? 1 : 1), tb, .16, 'triangle', j % N === l.word.stress ? .2 : .11);
      }
      tap.textContent = 'TAP!'; raf = requestAnimationFrame(frame);
    }
    function hit() {
      const a = ctx(), t = a.currentTime - t0; let bestJ = -1, bestD = 9;
      for (let j = 0; j < total; j++) { if (judged[j]) continue; const d = Math.abs(t - (4 + j) * beat); if (d < bestD) { bestD = d; bestJ = j; } }
      if (bestJ < 0 || bestD > .2) { show2('Too early', '#b8a58c'); buzz('tap'); return; }
      judged[bestJ] = 'hit'; hits++;
      const c = row.children[bestJ % N]; c.classList.add('hit'); setTimeout(() => c.classList.remove('hit'), 120);
      show2(bestD < .07 ? 'Perfect!' : 'Good', bestD < .07 ? 'var(--ok)' : '#2f8fd6'); buzz(bestD < .07 ? 'medium' : 'light');
    }
    function end() {
      cancelAnimationFrame(raf); running = false; ball.style.display = 'none';
      const ratio = hits / total; tap.remove();
      if (ratio >= .5) result(true, `${hits} of ${total} on the beat. ${l.word.syl.join('-')}!`);
      else result(false, `${hits} of ${total}. Watch the ball and tap as it lands.`, () => { S.i = S.steps.indexOf('beat'); step(); });
    }
    tap.addEventListener('pointerdown', e => { e.preventDefault(); if (!running) { sfx.tap(); start(); } else hit(); });
  },
  bonus(P, F, l) {
    const w = l.bonus;
    setSay(`Bonus K-pop phrase. ${w.note}`);
    P.append(el('div', 'q', '<small>K-pop bonus</small>' + w.rom));
    P.append(wordCard({ ...w, syl: null }, l, { stamp: 'BONUS' }));
    setTimeout(() => sayWord(w), 400);
    const b = el('button', 'btn', 'CONTINUE'); b.onclick = () => { sfx.tap(); next(); }; F.append(b);
  },
  bonusq(P, F, l) {
    const w = l.bonus, others = L.filter(x => x !== l).map(x => x.bonus.mean);
    setSay('Quick one before you go.');
    P.append(el('div', 'q', `<small>K-pop bonus</small>What does ${w.kr} mean?`));
    const items = shuffle([w.mean, ...others]);
    const chk = choiceGrid(P, items.map(m => ({ m })), it => it.m, it => it.m === w.mean, F);
    const orig = chk.onclick; chk.onclick = () => { const ok = orig(); result(ok, `${w.kr} (${w.rom}): ${w.mean}`); };
    sayWord(w);
  }
};

function finish() {
  const l = S.l, first = !done.includes(l.id), bonus = 20;
  if (first) { done.push(l.id); store.set('done', done); }
  const xp = store.get('xp', 0) + S.xp + bonus; store.set('xp', xp);
  const st = bumpStreak(), acc = S.asked ? Math.round(S.right / S.asked * 100) : 100;
  sfx.win(); confetti(l.col); setTimeout(() => adlib(l), 700);
  const e = $('#end'); e.innerHTML = '';
  e.append(el('h2', '', 'Lesson complete!'));
  e.append(el('div', 'reveal', `<div class="stk" style="--rot:-3deg"><img src="${l.cut}" alt=""><span class="kr">${l.word.kr}</span><span>${l.friend}</span></div>`));
  e.append(el('div', 'tally', `<div><b>+${S.xp + bonus}</b><small>XP</small></div><div><b>${acc}%</b><small>Correct</small></div><div><b>${st}</b><small>Day streak</small></div>`));
  if (first) e.append(el('p', '', `<b>New sticker:</b> ${l.friend} is in your sticker book.`));
  const nx = L[L.indexOf(l) + 1];
  const b = el('button', 'btn', nx ? 'NEXT LESSON' : 'BACK TO LESSONS');
  b.onclick = () => { sfx.tap(); nx ? startLesson(nx) : home(); };
  const h = el('button', 'btn ghost', 'Back to lessons'); h.onclick = () => { sfx.tap(); home(); };
  e.append(b); if (nx) e.append(h);
  show('end');
}

/* ---------- bits ---------- */
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function modal(html) { $('#mbox').innerHTML = html; $('#modal').classList.add('on'); }
function closeModal() { $('#modal').classList.remove('on'); }
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
function confetti(col) {
  const c = $('#confetti'); c.innerHTML = '';
  const cols = [col, '#ffd640', '#2e7a40', '#fff', '#2f8fd6'];
  for (let i = 0; i < 70; i++) {
    const p = el('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = pick(cols);
    p.style.animationDuration = (1.6 + Math.random() * 1.6) + 's'; p.style.animationDelay = Math.random() * .4 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`; c.append(p);
  }
  setTimeout(() => c.innerHTML = '', 3800);
}
$('#quit').onclick = () => {
  sfx.tap();
  modal(`<img src="${S.l.cut}" alt=""><h3>Leave the lesson?</h3><p>You'll lose this lesson's progress.</p><button class="btn" id="m-stay">KEEP GOING</button><button class="btn ghost" id="m-leave">Leave</button>`);
  $('#m-stay').onclick = closeModal; $('#m-leave').onclick = () => { closeModal(); stopClip(); home(); };
};
// test hook
window.SP = { L, get S() { return S; }, EX, startLesson, home, next, result, clip };
home();
})();
