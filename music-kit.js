/* 配乐的乐器：全部现算，没有声音文件。每样乐器先算好几个音的样本，弹的时候变一点调就行（music.js）。
   算一遍要一两秒，所以放在后台线程里算（night-music.js 把这个文件去掉 export 当 Worker 打开，所以这里不能 import 别的文件），打怪的画面不会卡；实在开不了的，就隔一会儿算一个音。
   想改一样乐器的音色：改 INST 里那一行。用仪器量音准、响度的办法在 开发说明.md「配乐」。 */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();

const hump = (x, f, bw, g) => g / (1 + ((x - f) / bw) ** 2); /* 一个共鸣峰 */
/* 一个周期的波形：shape(频率, 第几个泛音) = 这个泛音多响 */
function wave(f, sr, shape, N = 2048) {
  const w = new Float32Array(N + 1), top = Math.min(70, Math.floor(Math.min(sr * 0.42, 9000) / f));
  for (let n = 1; n <= top; n++) { const a = shape(n * f, n); if (a < 2e-4) continue; const p = rnd() * TAU; for (let i = 0; i < N; i++) w[i] += a * Math.sin(TAU * n * i / N + p); }
  w[N] = w[0]; return w;
}
/* 一群人一起拉 / 一起唱：每个人音高差一点点、各揉各的弦。loop 段首尾接得上，能一直拖长 */
function crowd(f, sr, sec, o) {
  const n = Math.floor(sec * sr), L = new Float32Array(n), R = new Float32Array(n), w = wave(f, sr, o.shape), N = w.length - 1;
  const off = Array.from({ length: o.men }, (_, v) => (o.men > 1 ? (v / (o.men - 1) * 2 - 1) * o.cents + rr(-1, 1) : 0)), mid = off.reduce((a, b) => a + b, 0) / o.men; /* 各差各的，合起来要正好在音上 */
  for (let v = 0; v < o.men; v++) {
    const c = off[v] - mid, side = o.men > 1 ? (v % 2 ? 1 : -1) * rr(0.25, 0.9) * (o.wide ?? 1) : 0, gl = Math.cos((side + 1) * Math.PI / 4), gr = Math.sin((side + 1) * Math.PI / 4);
    const vr = o.vib[0] * rr(0.9, 1.1), vd = o.vib[1] * rr(0.7, 1.25), vp = rr(0, TAU), ar = rr(0.15, 0.5), ap = rr(0, TAU), dr = rr(0.1, 0.3), dp = rr(0, TAU); let p = rnd() * N;
    for (let i = 0; i < n;) { const t = i / sr, late = o.lateVib ? clamp((t - 0.18) / 0.35, 0, 1) : 1, cent = c + vd * late * Math.sin(TAU * vr * t + vp) + 2 * Math.sin(TAU * dr * t + dp), inc = f * 2 ** (cent / 1200) / sr * N, g = (1 + 0.16 * Math.sin(TAU * ar * t + ap)) * (o.trem ? 1 + o.trem * late * Math.sin(TAU * vr * t + vp + 0.6) : 1); for (const e = Math.min(n, i + 32); i < e; i++) { const k = p | 0, s = (w[k] + (w[k + 1] - w[k]) * (p - k)) * g; L[i] += s * gl; R[i] += s * gr; p += inc; if (p >= N) p -= N; } }
  }
  return [L, R];
}
/* 拨弦：一小段杂音在一根「弦」里来回跑，越跑越软（Karplus-Strong） */
function pluck(f, sr, sec, o) {
  const n = Math.floor(sec * sr), out = new Float32Array(n), S = o.damp, w = TAU * f / sr, pd = Math.atan2(S * Math.sin(w), 1 - S + S * Math.cos(w)) / w, D = sr / f - pd, len = Math.floor(D - 0.25), fr = D - len, a = (1 - fr) / (1 + fr), g = 10 ** (-3 / (f * o.t60));
  const buf = new Float32Array(len), ex = new Float32Array(len); let lp = 0, m = 0; for (let i = 0; i < len; i++) { lp += (rnd() * 2 - 1 - lp) * o.hard; ex[i] = lp; m += lp; } m /= len; const pk = Math.max(1, Math.floor(len * o.pick)); for (let i = 0; i < len; i++) buf[i] = ex[i] - m - 0.9 * (ex[(i - pk + len) % len] - m);
  let i0 = 0, x1 = 0, ax = 0, ay = 0; for (let i = 0; i < n; i++) { const x = buf[i0], y1 = (1 - S) * x + S * x1; x1 = x; const y = a * y1 + ax - a * ay; ax = y1; ay = y; buf[i0] = g * y; if (++i0 >= len) i0 = 0; out[i] = x; }
  return out;
}
/* 敲出来的：几个音一起响、各自慢慢没（八音盒、钟） */
function bar(f, sr, sec, parts, click = 0) {
  const n = Math.floor(sec * sr), out = new Float32Array(n); for (const [k, a, tau, det = 0] of parts) { const w = TAU * f * k * 2 ** (det / 1200) / sr, p = rnd() * 0.4; if (f * k > sr * 0.45) continue; const d = Math.exp(-1 / (tau * sr)); let e = a; for (let i = 0; i < n; i++) { out[i] += e * Math.sin(w * i + p); e *= d; } }
  const at = Math.floor(0.0015 * sr); for (let i = 0; i < at; i++) out[i] *= i / at; if (click) { let y = 0, z = 0; for (let i = 0; i < 0.02 * sr; i++) { const x = (rnd() * 2 - 1) * Math.exp(-i / (0.0035 * sr)); y += (x - y) * 0.6; z += (y - z) * 0.12; out[i] += (y - z) * click; } } return out;
}
/* 鼓：音往下掉的一声闷响 + 皮的声音 + 手拍的脆响 */
function drum(sr, sec, o) {
  const n = Math.floor(sec * sr), out = new Float32Array(n); let p = 0, a = 0, a2 = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const t = i / sr, f = o.f + o.drop * Math.exp(-t / o.dt) + o.f * 0.12 * Math.exp(-t / 0.12), x = rnd() * 2 - 1; p += TAU * f / sr; a += (x - a) * 0.13; a2 += (a - a2) * 0.035; b += (x - b) * 0.45; c += (b - c) * 0.12;
    out[i] = Math.tanh((o.low * Math.sin(p) * Math.exp(-t / o.tau) + 0.4 * Math.sin(p * 1.59) * Math.exp(-t / (o.tau * 0.4)) + 0.26 * Math.sin(p * 2.65) * Math.exp(-t / (o.tau * 0.28)) + (a - a2) * o.skin * Math.exp(-t / o.st) + (b - c) * o.slap * Math.exp(-t / 0.009)) * o.hit); } for (let i = 0; i < 0.0008 * sr; i++) out[i] *= i / (0.0008 * sr); return out;
}
/* 沙沙的：沙锤、小鼓、镲 */
function hiss(sr, sec, hp, env, tone) { const n = Math.floor(sec * sr), out = new Float32Array(n); let a = 0, b = 0, p = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd() * 2 - 1; a += (x - a) * hp; b += (x - a - b) * 0.82; out[i] = b * env(t); if (tone) { p += TAU * tone[0] / sr; out[i] += (Math.sin(p) + 0.6 * Math.sin(p * 1.71)) * tone[1] * Math.exp(-t / tone[2]); } } return out; }

const str = (fc) => (x, n) => (1 / n) * (0.5 + hump(x, 290, 110, 0.7) + hump(x, 540, 160, 0.45) + hump(x, 1050, 300, 0.3) + hump(x, 2600, 700, 0.4)) / Math.sqrt(1 + (x / fc) ** 4);
const ah = (x, n) => (n === 1 ? 0.35 : 0) + (1 / n ** 1.05) * (hump(x, 640, 120, 1.5) + hump(x, 1080, 150, 0.9) + hump(x, 2650, 280, 0.28) + 0.05), oo = (x, n) => (n === 1 ? 0.5 : 0) + (1 / n ** 1.1) * (hump(x, 340, 120, 1.2) + hump(x, 820, 130, 0.5) + 0.02);
const pipe = (x, n) => ({ 1: 1, 2: 0.62, 3: 0.28, 4: 0.36, 5: 0.05, 6: 0.14, 8: 0.13, 10: 0.03, 12: 0.05 }[n] || 0);
/* 每样乐器：at 先算哪几个音；make 怎么算；loop 能拖长；vol 混在一起多响；pan 左右；wet 离得多远（回声）。
   soft：声音里没有很高的部分，用低一档的采样率，省三成内存（带杂音的不行，换了采样率音色会变）；one：只留一边 */
export const INST = {
  box:   { at: [69, 74, 79, 84, 89, 94], vol: 0.32, pan: 0.22, wet: 0.42, make: (f, sr) => [bar(f, sr, 2.4, [[1, 1, 0.8 * (600 / f) ** 0.35, -1.5], [1, 0.8, 0.95 * (600 / f) ** 0.35, 1.5], [2, 0.16, 0.4], [3.01, 0.05, 0.22], [6.27, 0.09, 0.07]], 0.5)] },
  harp:  { at: [38, 43, 48, 53, 58, 63, 68, 73], vol: 0.52, pan: -0.28, wet: 0.3, make: (f, sr) => [pluck(f, sr, 2.2, { damp: 0.32, t60: clamp(520 / f, 1.1, 3.2), hard: 0.42, pick: 0.31 })] },
  bass:  { at: [26, 31, 36, 41], vol: 0.46, pan: 0, wet: 0.08, make: (f, sr) => { const p = pluck(f, sr, 1.5, { damp: 0.48, t60: 1.5, hard: 0.2, pick: 0.36 }), s = bar(f, sr, 1.5, [[1, 0.5, 0.34], [2, 0.16, 0.2]]); let m = 0; for (const v of p) m = Math.max(m, Math.abs(v)); return [p.map((v, i) => v / m + s[i] * 0.9)]; } },
  pad:   { soft: 1, at: [45, 50, 55, 60, 65, 70], loop: [0.7, 3.2], sec: 3.2, vol: 0.155, pan: 0, wet: 0.5, make: (f, sr) => crowd(f, sr, 3.2, { men: 7, cents: 9, vib: [5.2, 3], shape: str(950) }) },
  lead:  { soft: 1, at: [55, 60, 65, 70, 75, 80], loop: [0.7, 2.8], sec: 2.8, vol: 0.34, pan: -0.1, wet: 0.36, make: (f, sr) => crowd(f, sr, 2.8, { men: 6, cents: 7, vib: [5.6, 7], lateVib: 1, shape: str(2300) }) },
  spic:  { at: [38, 43, 48, 53, 58, 63, 68], vol: 0.3, pan: 0.26, wet: 0.2, make: (f, sr) => { const [a] = crowd(f, sr, 0.5, { men: 5, cents: 7, vib: [5, 2], shape: str(4200), wide: 0 }); let y = 0, z = 0; for (let i = 0; i < a.length; i++) { const t = i / sr, e = Math.min(1, t / 0.007) * Math.exp(-Math.max(0, t - 0.03) / 0.095), x = rnd() * 2 - 1; y += (x - y) * 0.5; z += (y - z) * 0.15; const k = (y - z) * 0.5 * Math.exp(-t / 0.016); a[i] = (a[i] + k) * e; } return [a]; } },
  flute: { at: [67, 72, 77, 82], loop: [0.9, 2.9], sec: 2.9, vol: 0.25, pan: 0.12, wet: 0.45, make: (f, sr) => { const [a] = crowd(f, sr, 2.9, { men: 1, cents: 0, vib: [5.1, 11], lateVib: 1, trem: 0.1, shape: (x, n) => [0, 1, 0.24, 0.1, 0.03][n] || 0 }); let y = 0, z = 0; for (let i = 0; i < a.length; i++) { const x = rnd() * 2 - 1; y += (x - y) * 0.5; z += (y - z) * 0.2; a[i] += (y - z) * (0.035 + 0.25 * Math.exp(-i / (0.03 * sr))); } return [a]; } },
  choir: { soft: 1, at: [50, 55, 60, 65, 70], loop: [0.8, 3.2], sec: 3.2, vol: 0.19, pan: 0, wet: 0.6, make: (f, sr) => crowd(f, sr, 3.2, { men: 7, cents: 13, vib: [5.3, 13], shape: ah }) },
  hum:   { soft: 1, at: [50, 55, 60, 65, 70], loop: [0.8, 3.2], sec: 3.2, vol: 0.2, pan: 0, wet: 0.65, make: (f, sr) => crowd(f, sr, 3.2, { men: 6, cents: 11, vib: [5, 10], shape: oo }) },
  horn:  { soft: 1, one: 1, at: [45, 50, 55, 60, 65, 70], loop: [0.7, 2.6], sec: 2.6, vol: 0.31, pan: 0.16, wet: 0.4, make: (f, sr) => crowd(f, sr, 2.6, { men: 4, cents: 6, vib: [4.8, 4], lateVib: 1, wide: 0.5, shape: (x, n) => (1 / n ** 0.75) * (0.5 + hump(x, 420, 220, 0.9)) / Math.sqrt(1 + (x / 1250) ** 5) }) },
  organ: { soft: 1, one: 1, at: [38, 45, 50, 57, 62, 69], loop: [0.5, 2.2], sec: 2.2, vol: 0.18, pan: 0, wet: 0.5, make: (f, sr) => crowd(f, sr, 2.2, { men: 4, cents: 3.2, vib: [0.7, 0.8], shape: pipe }) },
  bell:  { at: [50, 57], vol: 0.42, pan: -0.34, wet: 0.7, make: (f, sr) => [bar(f, sr, 5.5, [[0.5, 0.5, 3.2], [1, 0.75, 2.2], [1.183, 0.5, 1.6], [1.506, 0.28, 1.1], [2, 0.85, 1.3, 2], [2.51, 0.28, 0.7], [3.01, 0.22, 0.5], [4.17, 0.16, 0.3], [5.43, 0.08, 0.18]], 0.4)] },
  taiko: { at: [0], vol: 0.34, pan: 0, wet: 0.22, make: (_, sr) => [drum(sr, 1, { f: 66, drop: 84, dt: 0.02, low: 0.72, tau: 0.24, skin: 3.2, st: 0.05, slap: 0.7, hit: 1.1 })] },
  tom:   { at: [0], vol: 0.36, pan: -0.24, wet: 0.24, make: (_, sr) => [drum(sr, 0.6, { f: 118, drop: 80, dt: 0.014, low: 0.8, tau: 0.13, skin: 2.4, st: 0.032, slap: 0.8, hit: 1.05 })] },
  hand:  { at: [0], vol: 0.42, pan: 0.1, wet: 0.2, make: (_, sr) => [drum(sr, 0.5, { f: 96, drop: 52, dt: 0.016, low: 0.8, tau: 0.13, skin: 1.9, st: 0.04, slap: 0.3, hit: 0.9 })] },
  snare: { at: [0], vol: 0.62, pan: -0.08, wet: 0.26, make: (_, sr) => [hiss(sr, 0.4, 0.2, (t) => Math.min(1, t / 0.001) * (0.8 * Math.exp(-t / 0.05) + 0.25 * Math.exp(-t / 0.13)), [186, 0.55, 0.045])] },
  shake: { at: [0], vol: 0.2, pan: 0.42, wet: 0.1, make: (_, sr) => [hiss(sr, 0.14, 0.5, (t) => Math.min(1, t / 0.014) * Math.exp(-Math.max(0, t - 0.014) / 0.026))] },
  swell: { at: [0], vol: 0.5, pan: 0, wet: 0.4, make: (_, sr) => [hiss(sr, 3.6, 0.42, (t) => (t < 1.5 ? (t / 1.5) ** 3 : Math.exp(-(t - 1.5) / 0.5)))] },
  boom:  { at: [0], vol: 0.46, pan: 0, wet: 0.35, make: (_, sr) => [drum(sr, 2.4, { f: 46, drop: 70, dt: 0.05, low: 0.9, tau: 0.6, skin: 3, st: 0.12, slap: 0.4, hit: 1.3 })] },
};
/* 首尾接上：结尾那一小段慢慢换成开头前面那一段，接回去就听不出缝 */
function seam(ch, sr, [a, b]) { const A = Math.floor(a * sr), B = Math.min(ch.length, Math.floor(b * sr)), x = Math.floor(Math.min(a * 0.9, 0.5) * sr); for (let i = 0; i < x; i++) { const k = i / x; ch[B - x + i] = ch[B - x + i] * Math.cos(k * Math.PI / 2) + ch[A - x + i] * Math.sin(k * Math.PI / 2); } }
function level(chs, loop) { /* 每个样本调成一样响：拖长的看平均，弹一下的看最高 */ let s = 0, m = 0, n = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); s += v * v; n++; if (v > m) m = v; } const k = loop ? 0.16 / Math.sqrt(s / n) : 0.9 / m; for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= k; }
/* 石头大厅的回声：越往后越闷 */
export function hall(sr) {
  seed = 7; const n = Math.floor(2.5 * sr), out = []; for (let c = 0; c < 2; c++) { const d = new Float32Array(n); let y = 0, z = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 0.55 * Math.exp(-t / 0.7) + 0.05, x = rnd() * 2 - 1; y += (x - y) * k; z += (y - z) * 0.01; d[i] = t < 0.016 ? 0 : (y - z) * Math.exp(-t / 0.42) * Math.min(1, (t - 0.016) / 0.01); } for (const [ms, g] of [[19, 0.5], [31, 0.38], [43, 0.3], [59, 0.22]]) d[Math.floor((ms + c * 4.3) / 1000 * sr)] += g * (rnd() > 0.5 ? 1 : -1); for (let i = 0; i < n; i++) e += d[i] * d[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e; out.push(d); } return out;
}
/* 算一样乐器的一个音 */
export function note(name, m) {
  seed = 7 + m * 7919; for (const q of name) seed = (seed * 31 + q.charCodeAt(0)) % 2147483647; /* 先算哪个后算哪个都一样，每次、每台机器听到的是同一把琴 */
  const I = INST[name], sr = I.soft ? 32000 : 44100; let c = I.make(m ? hz(m) : 0, sr); if (I.one && c[1]) { const [a, b] = c; for (let i = 0; i < a.length; i++) a[i] += b[i]; c = [a]; }
  if (I.loop) for (const x of c) seam(x, sr, I.loop); level(c, I.loop); return { name, m, sr, ch: c };
}
/* 后台线程里：收到 { name } 就把它的音一个个算好寄回去；{ name: "hall", sr } 是回声 */
if (typeof window === "undefined" && typeof self !== "undefined" && typeof self.postMessage === "function") self.onmessage = (e) => {
  const { name, sr } = e.data; if (name === "hall") { const ch = hall(sr); self.postMessage({ name, sr, ch }, ch.map((x) => x.buffer)); return; }
  for (const m of INST[name].at) { const q = note(name, m); self.postMessage(q, q.ch.map((x) => x.buffer)); }
};
