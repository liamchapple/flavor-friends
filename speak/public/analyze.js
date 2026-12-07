/* Pronunciation coach for Speak Papa.
   Compares a player's recording with the Friend's recorded word:
   MFCC features with per-utterance normalisation, dynamic time warping to line the two up,
   then a score per syllable, a stress check (which syllable is loudest) and a pace check.
   It measures how close the player sounds to the recording. It is not a linguistic scorer. */
(function (root) {
'use strict';
const SR = 16000, FRAME = 400, HOP = 160, NFFT = 512, NMEL = 26, NCEP = 13;
const OPT = { c0: 1, c1: 9, delta: 1, dw: 2 };

function resample(x, from) {
  if (from === SR) return Float32Array.from(x);
  const ratio = from / SR, n = Math.floor(x.length / ratio), y = new Float32Array(n);
  const k = Math.max(1, Math.round(ratio));               // box low-pass before decimating
  for (let i = 0; i < n; i++) {
    const c = i * ratio; let s = 0, m = 0;
    for (let j = Math.floor(c - k / 2); j <= Math.floor(c + k / 2); j++) if (j >= 0 && j < x.length) { s += x[j]; m++; }
    y[i] = m ? s / m : 0;
  }
  return y;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
        re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
const mel = f => 2595 * Math.log10(1 + f / 700), imel = m => 700 * (10 ** (m / 2595) - 1);
const FB = (() => {
  const lo = mel(60), hi = mel(7600), pts = [];
  for (let i = 0; i < NMEL + 2; i++) pts.push(Math.floor((NFFT + 1) * imel(lo + (hi - lo) * i / (NMEL + 1)) / SR));
  const bank = [];
  for (let m = 1; m <= NMEL; m++) {
    const w = new Float32Array(NFFT / 2 + 1);
    for (let k = pts[m - 1]; k < pts[m]; k++) w[k] = (k - pts[m - 1]) / (pts[m] - pts[m - 1] || 1);
    for (let k = pts[m]; k < pts[m + 1]; k++) w[k] = (pts[m + 1] - k) / (pts[m + 1] - pts[m] || 1);
    bank.push(w);
  }
  return bank;
})();
const HAM = Float32Array.from({ length: FRAME }, (_, i) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (FRAME - 1)));

// Features for one recording: trimmed to the voiced part.
function features(samples, rate) {
  let x = resample(samples, rate);
  for (let i = x.length - 1; i > 0; i--) x[i] = x[i] - 0.97 * x[i - 1];   // pre-emphasis
  const nF = Math.max(0, Math.floor((x.length - FRAME) / HOP) + 1);
  const cep = [], db = [], zc = [];
  const re = new Float32Array(NFFT), im = new Float32Array(NFFT);
  for (let f = 0; f < nF; f++) {
    re.fill(0); im.fill(0); let e = 0, z = 0;
    for (let i = 0; i < FRAME; i++) { const v = x[f * HOP + i]; re[i] = v * HAM[i]; e += v * v; if (i && (v > 0) !== (x[f * HOP + i - 1] > 0)) z++; }
    fft(re, im);
    const pw = new Float32Array(NFFT / 2 + 1);
    for (let k = 0; k <= NFFT / 2; k++) pw[k] = (re[k] * re[k] + im[k] * im[k]) / NFFT;
    const lm = FB.map(w => { let s = 0; for (let k = 0; k < w.length; k++) s += w[k] * pw[k]; return Math.log(s + 1e-10); });
    const c = new Float32Array(NCEP);
    for (let n = 0; n < NCEP; n++) { let s = 0; for (let m = 0; m < NMEL; m++) s += lm[m] * Math.cos(Math.PI * n * (m + .5) / NMEL); c[n] = s; }
    cep.push(c); db.push(10 * Math.log10(e / FRAME + 1e-10)); zc.push(z / FRAME);
  }
  // trim to the voiced span: frames within 35 dB of the loudest
  const peak = Math.max(...db, -200);
  let a = db.findIndex(v => v > peak - 35), b = db.length - 1 - [...db].reverse().findIndex(v => v > peak - 35);
  if (a < 0) { a = 0; b = db.length - 1; }
  a = Math.max(0, a - 2); b = Math.min(db.length - 1, b + 2);
  const C = cep.slice(a, b + 1), D = db.slice(a, b + 1);
  // cepstral mean and variance normalisation on c1..c8 (the broad mouth shape, less of the speaker's voice),
  // plus deltas (how the shape moves), which carry the word more than the voice does
  const lo = OPT.c0, hi = OPT.c1, K = hi - lo;
  const mu = new Float32Array(K), sd = new Float32Array(K);
  C.forEach(c => { for (let n = 0; n < K; n++) mu[n] += c[n + lo] / C.length; });
  C.forEach(c => { for (let n = 0; n < K; n++) sd[n] += (c[n + lo] - mu[n]) ** 2 / C.length; });
  const S = C.map(c => Float32Array.from({ length: K }, (_, n) => (c[n + lo] - mu[n]) / (Math.sqrt(sd[n]) + 1e-6)));
  const F = S.map((v, t) => {
    if (!OPT.delta) return v;
    const o = new Float32Array(K * 2); o.set(v);
    for (let n = 0; n < K; n++) { let num = 0, den = 0; for (let k = 1; k <= 2; k++) { const a = S[Math.min(S.length - 1, t + k)][n], b = S[Math.max(0, t - k)][n]; num += k * (a - b); den += 2 * k * k; } o[K + n] = OPT.dw * num / den; }
    return o;
  });
  return { F, db: D, peak, dur: C.length * HOP / SR, frames: C.length, t0: a * HOP / SR };
}

// Split the reference into syllables at the deepest dips in loudness.
function syllables(feat, n) {
  const L = feat.db.length; if (n <= 1 || L < n * 4) return Array.from({ length: n }, (_, i) => [Math.floor(i * L / n), Math.floor((i + 1) * L / n) - 1]);
  const sm = feat.db.map((_, i) => { let s = 0, m = 0; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < L) { s += feat.db[j]; m++; } return s / m; });
  const mins = [];
  for (let i = 4; i < L - 4; i++) if (sm[i] <= sm[i - 1] && sm[i] <= sm[i + 1]) {
    const left = Math.max(...sm.slice(Math.max(0, i - 15), i)), right = Math.max(...sm.slice(i + 1, i + 16));
    mins.push({ i, depth: Math.min(left, right) - sm[i] });
  }
  mins.sort((p, q) => q.depth - p.depth);
  const cuts = [];
  for (const m of mins) { if (cuts.every(c => Math.abs(c - m.i) > L / (n * 2.2))) cuts.push(m.i); if (cuts.length === n - 1) break; }
  while (cuts.length < n - 1) cuts.push(Math.floor((cuts.length + 1) * L / n));
  cuts.sort((p, q) => p - q);
  const out = []; let s = 0;
  for (const c of cuts) { out.push([s, c]); s = c + 1; }
  out.push([s, L - 1]); return out;
}

function dtw(A, B) {
  const n = A.length, m = B.length, D = new Float32Array((n + 1) * (m + 1)).fill(Infinity), d = (i, j) => {
    let s = 0; const a = A[i], b = B[j]; for (let k = 0; k < a.length; k++) s += (a[k] - b[k]) ** 2; return Math.sqrt(s / a.length);
  };
  const W = m + 1, local = new Float32Array(n * m);
  D[0] = 0;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const c = d(i - 1, j - 1); local[(i - 1) * m + j - 1] = c;
    D[i * W + j] = c + Math.min(D[(i - 1) * W + j - 1], D[(i - 1) * W + j] + c * .3, D[i * W + j - 1] + c * .3);
  }
  const path = []; let i = n, j = m;
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1]);
    const dg = D[(i - 1) * W + j - 1], up = D[(i - 1) * W + j], lf = D[i * W + j - 1];
    if (dg <= up && dg <= lf) { i--; j--; } else if (up < lf) i--; else j--;
  }
  path.reverse();
  return { path, local, m, cost: path.reduce((s, [a, b]) => s + local[a * m + b], 0) / path.length };
}

// Distances to scores. Calibrated on the recorded clips with simulated other voices (pitched up and down, noisy, faster):
// the same word lands around 0.6 to 0.85, a different word 0.95 or more.
const toScore = (dist, good = 0.7, bad = 1.02) => Math.round(100 * Math.max(0, Math.min(1, (bad - dist) / (bad - good))) ** 0.85);

function compare(ref, user, nSyl, stressIdx) {
  if (!user || user.frames < 12) return { ok: false, reason: 'short' };
  if (user.peak < -52) return { ok: false, reason: 'quiet' };
  const { path, local, m, cost } = dtw(ref.F, user.F);
  const segs = syllables(ref, nSyl);
  const syl = segs.map(([a, b], k) => {
    const pts = path.filter(([i]) => i >= a && i <= b);
    const dist = pts.reduce((s, [i, j]) => s + local[i * m + j], 0) / (pts.length || 1);
    const uj = pts.map(p => p[1]), u0 = Math.min(...uj), u1 = Math.max(...uj);
    const uDb = user.db.slice(u0, u1 + 1), rDb = ref.db.slice(a, b + 1);
    const mean = arr => arr.reduce((s, v) => s + v, 0) / (arr.length || 1);
    return { score: toScore(dist, .62, 1.15), dist, userDb: mean(uDb), refDb: mean(rDb), userLen: (u1 - u0 + 1) * HOP / SR, refLen: (b - a + 1) * HOP / SR };
  });
  const overall = toScore(cost);
  // rhythm: which syllable the Friend says loudest, and whether the player's loudest matches it
  const rl = syl.map(s => s.refDb), refTop = rl.indexOf(Math.max(...rl));
  const loud = syl.map(s => s.userDb), top = loud.indexOf(Math.max(...loud));
  const stressOk = nSyl < 2 || top === refTop || loud[refTop] >= Math.max(...loud) - 1.5;
  const pace = user.dur / ref.dur;
  const weakest = syl.reduce((w, s, i) => s.score < syl[w].score ? i : w, 0);
  return { ok: true, overall, syl, stressOk, loudest: top, refTop, pace, weakest, cost, segs, path };
}

root.PA = { features, compare, syllables, dtw, toScore, SR, OPT };
if (typeof module !== 'undefined') module.exports = root.PA;
})(typeof window !== 'undefined' ? window : globalThis);
