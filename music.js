/* 配乐：全部用代码合成，没有音乐文件，也没有版权问题。跟着战况变：怪少的时候只有竖琴和八音盒，怪一多鼓和弦乐一层层加进来，首领出来换一首，天亮转成亮的。
   怎么用：const m = makeMusic(ctx, out)；m.scene("night" | "boss" | "")；m.heat(0~1) 现在多激烈；m.sting("dawn" | "fall" | "phase")；每 0.1 秒 m.tick()。
   一共三块：
   1. 乐器（INST）：每样乐器先算好几个音的样本，弹的时候变调用。算一次，以后不费劲。
   2. 谱子（SONGS）：八六拍，一拍 = 八分音符。和弦一小节一个，旋律写成 [音, 第几拍, 几拍长]。
   3. 排音（emit）：半小节半小节往前排。加一层、减一层都落在小节线上，听着不突兀。 */
const TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();

/* ---------- 一、乐器 ---------- */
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
/* 每样乐器：at 先算哪几个音；make 怎么算；loop 能拖长；vol 混在一起多响；pan 左右；wet 离得多远（回声） */
const INST = {
  box:   { at: [69, 74, 79, 84, 89, 94], vol: 0.32, pan: 0.22, wet: 0.42, make: (f, sr) => [bar(f, sr, 2.4, [[1, 1, 0.8 * (600 / f) ** 0.35, -1.5], [1, 0.8, 0.95 * (600 / f) ** 0.35, 1.5], [2, 0.16, 0.4], [3.01, 0.05, 0.22], [6.27, 0.09, 0.07]], 0.5)] },
  harp:  { at: [38, 43, 48, 53, 58, 63, 68, 73], vol: 0.52, pan: -0.28, wet: 0.3, make: (f, sr) => [pluck(f, sr, 2.2, { damp: 0.32, t60: clamp(520 / f, 1.1, 3.2), hard: 0.42, pick: 0.31 })] },
  bass:  { at: [26, 31, 36, 41], vol: 0.46, pan: 0, wet: 0.08, make: (f, sr) => { const p = pluck(f, sr, 1.5, { damp: 0.48, t60: 1.5, hard: 0.2, pick: 0.36 }), s = bar(f, sr, 1.5, [[1, 0.5, 0.34], [2, 0.16, 0.2]]); let m = 0; for (const v of p) m = Math.max(m, Math.abs(v)); return [p.map((v, i) => v / m + s[i] * 0.9)]; } },
  pad:   { at: [45, 50, 55, 60, 65, 70], loop: [0.7, 3.2], sec: 3.2, vol: 0.155, pan: 0, wet: 0.5, make: (f, sr) => crowd(f, sr, 3.2, { men: 7, cents: 9, vib: [5.2, 3], shape: str(950) }) },
  lead:  { at: [55, 60, 65, 70, 75, 80], loop: [0.7, 2.8], sec: 2.8, vol: 0.34, pan: -0.1, wet: 0.36, make: (f, sr) => crowd(f, sr, 2.8, { men: 6, cents: 7, vib: [5.6, 7], lateVib: 1, shape: str(2300) }) },
  spic:  { at: [38, 43, 48, 53, 58, 63, 68], vol: 0.3, pan: 0.26, wet: 0.2, make: (f, sr) => { const [a] = crowd(f, sr, 0.5, { men: 5, cents: 7, vib: [5, 2], shape: str(4200), wide: 0 }); let y = 0, z = 0; for (let i = 0; i < a.length; i++) { const t = i / sr, e = Math.min(1, t / 0.007) * Math.exp(-Math.max(0, t - 0.03) / 0.095), x = rnd() * 2 - 1; y += (x - y) * 0.5; z += (y - z) * 0.15; const k = (y - z) * 0.5 * Math.exp(-t / 0.016); a[i] = (a[i] + k) * e; } return [a]; } },
  flute: { at: [67, 72, 77, 82], loop: [0.9, 2.9], sec: 2.9, vol: 0.25, pan: 0.12, wet: 0.45, make: (f, sr) => { const [a] = crowd(f, sr, 2.9, { men: 1, cents: 0, vib: [5.1, 11], lateVib: 1, trem: 0.1, shape: (x, n) => [0, 1, 0.24, 0.1, 0.03][n] || 0 }); let y = 0, z = 0; for (let i = 0; i < a.length; i++) { const x = rnd() * 2 - 1; y += (x - y) * 0.5; z += (y - z) * 0.2; a[i] += (y - z) * (0.035 + 0.25 * Math.exp(-i / (0.03 * sr))); } return [a]; } },
  choir: { at: [50, 55, 60, 65, 70], loop: [0.8, 3.2], sec: 3.2, vol: 0.19, pan: 0, wet: 0.6, make: (f, sr) => crowd(f, sr, 3.2, { men: 7, cents: 13, vib: [5.3, 13], shape: ah }) },
  hum:   { at: [50, 55, 60, 65, 70], loop: [0.8, 3.2], sec: 3.2, vol: 0.2, pan: 0, wet: 0.65, make: (f, sr) => crowd(f, sr, 3.2, { men: 6, cents: 11, vib: [5, 10], shape: oo }) },
  horn:  { at: [45, 50, 55, 60, 65, 70], loop: [0.7, 2.6], sec: 2.6, vol: 0.31, pan: 0.16, wet: 0.4, make: (f, sr) => crowd(f, sr, 2.6, { men: 4, cents: 6, vib: [4.8, 4], lateVib: 1, wide: 0.5, shape: (x, n) => (1 / n ** 0.75) * (0.5 + hump(x, 420, 220, 0.9)) / Math.sqrt(1 + (x / 1250) ** 5) }) },
  organ: { at: [38, 45, 50, 57, 62, 69], loop: [0.5, 2.2], sec: 2.2, vol: 0.18, pan: 0, wet: 0.5, make: (f, sr) => crowd(f, sr, 2.2, { men: 4, cents: 3.2, vib: [0.7, 0.8], shape: pipe }) },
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

/* ---------- 二、谱子 ---------- */
/* 和弦：低音 + 上面几个音（垫底的弦乐照这个按，换和弦时每个音都只挪一点点） */
const CH = {
  Dm: [38, [50, 57, 62, 65]], "C/E": [40, [52, 55, 60, 64]], F: [41, [53, 57, 60, 65]], Gm: [43, [50, 55, 58, 62]], Bb: [34, [50, 53, 58, 65]], Eø: [40, [52, 55, 58, 62]], Asus: [33, [52, 57, 62, 64]], A7: [33, [49, 55, 57, 64]], "A7/C#": [37, [52, 55, 57, 64]], C: [36, [48, 55, 60, 64]], "Dm/C": [36, [50, 57, 62, 65]], Eb: [39, [51, 55, 58, 63]],
  Dm9: [38, [50, 57, 62, 64]], "Gm/D": [38, [50, 55, 58, 62]], "o/D": [38, [49, 52, 55, 58]], D5: [38, [50, 57, 62, 62]], "Eb/D": [38, [51, 55, 58, 63]], D: [38, [50, 57, 62, 66]], A: [33, [52, 57, 61, 64]],
};
const N = { D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, C5: 72, Cs5: 73, D5: 74, Eb5: 75, E5: 76, F5: 77, Fs5: 78, G5: 79, A5: 81, Bb5: 82, C6: 84, Cs6: 85, D6: 86 };
const mel = (s) => s.trim().split(/\s*\|\s*/).map((b) => { let at = 0; return b.split(/\s+/).filter(Boolean).map((q) => { const [n, d] = q.split(":"), e = [n === "-" ? 0 : N[n], at, +d]; at += +d; return e; }).filter((e) => e[0]); });
const ch = (s) => s.trim().split(/\s+/);
const SONGS = {
  night: {
    beat: 0.264, /* 一个八分音符几秒 */
    parts: {
      I: { ch: ch("Dm9 Dm9 Gm/D Dm") },
      A: { ch: ch("Dm Dm Bb Bb Gm Gm Asus A7 Dm C/E F Gm Bb Eø Asus A7"), mel: mel("F5:3 E5:2 D5:1 | A4:6 | D5:3 C5:2 Bb4:1 | F4:6 | G4:2 A4:1 Bb4:3 | D5:3 C5:2 Bb4:1 | A4:6 | G4:2 A4:1 Cs5:3 | F5:3 E5:2 D5:1 | G5:3 F5:2 E5:1 | A5:3 G5:2 F5:1 | Bb5:4 A5:1 G5:1 | F5:3 D5:3 | E5:2 F5:1 G5:3 | E5:3 D5:3 | Cs5:6") },
      B: { ch: ch("Bb C Dm Dm Bb C F A7/C# Dm Dm/C Bb Gm Eb Eb Asus A7"), mel: mel("D5:2 F5:1 Bb5:3 | G5:3 E5:3 | F5:2 E5:1 D5:3 | A4:6 | D5:2 F5:1 Bb5:3 | C6:3 Bb5:2 G5:1 | A5:6 | G5:2 E5:1 Cs5:3 | D5:2 E5:1 F5:3 | A5:3 F5:3 | G5:2 F5:1 D5:3 | Bb4:2 D5:1 G5:3 | G5:3 F5:2 Eb5:1 | Bb4:3 Eb5:3 | D5:3 E5:3 | Cs5:3 A4:3") },
      C: { ch: ch("Dm9 Dm9 Gm/D Gm/D o/D o/D Dm D5") },
    },
    form: [["I", 0], ["A", 1], ["A", 0], ["B", 1], ["C", 0], ["A", 2], ["B", 0], ["A", 1], ["C", 0], ["B", 2], ["A", 0]], /* 1 = 有旋律，2 = 旋律换一样乐器，0 = 没有旋律，歇一歇 */
  },
  boss: {
    beat: 0.214,
    parts: {
      I: { ch: ch("D5 D5") },
      A: { ch: ch("Dm Dm Eb/D Dm Gm Bb Eø A7"), mel: mel("D5:3 F5:2 E5:1 | D5:6 | Eb5:3 G5:2 F5:1 | D5:6 | Bb5:3 A5:2 G5:1 | F5:3 D5:3 | E5:2 F5:1 G5:3 | Cs5:3 E5:3") },
      B: { ch: ch("Bb C Dm Dm Bb C A A"), mel: mel("F5:3 D5:3 | G5:3 E5:3 | A5:4 G5:1 F5:1 | A5:3 D6:3 | Bb5:3 F5:3 | C6:3 G5:3 | A5:3 E5:3 | Cs5:3 A4:3") },
    },
    form: [["I", 0], ["A", 0], ["A", 1], ["B", 1], ["A", 1], ["B", 2]], back: 1, /* 放完回到第几段 */
  },
};

/* ---------- 三、放 ---------- */
export function makeMusic(ctx, out, { random, log } = {}) { /* log：测试用，每弹一个音记一下 */
  const sr = Math.min(48000, ctx.sampleRate), bank = {}, bus = {}, master = ctx.createGain(), wet = ctx.createGain(); master.gain.value = 0.5; master.connect(out);
  const rv = ctx.createConvolver(); rv.normalize = false; rv.buffer = hall(); wet.connect(rv); rv.connect(master); const R = random || Math.random, jit = (v) => (R() * 2 - 1) * v;
  function hall() { /* 石头大厅的回声：越往后越闷 */ const n = Math.floor(2.5 * sr), b = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0, z = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 0.55 * Math.exp(-t / 0.7) + 0.05, x = rnd() * 2 - 1; y += (x - y) * k; z += (y - z) * 0.01; d[i] = t < 0.016 ? 0 : (y - z) * Math.exp(-t / 0.42) * Math.min(1, (t - 0.016) / 0.01); } for (const [ms, g] of [[19, 0.5], [31, 0.38], [43, 0.3], [59, 0.22]]) d[Math.floor((ms + c * 4.3) / 1000 * sr)] += g * (rnd() > 0.5 ? 1 : -1); for (let i = 0; i < n; i++) e += d[i] * d[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e; } return b; }
  function load(name) { /* 第一次用到才算 */
    if (bank[name]) return bank[name]; const I = INST[name], s = {}; for (const m of I.at) { const c = I.make(m ? hz(m) : 0, sr); if (I.loop) for (const x of c) seam(x, sr, I.loop); level(c, I.loop); const b = ctx.createBuffer(c.length, c[0].length, sr); c.forEach((x, i) => b.copyToChannel(x, i)); s[m] = b; }
    const g = ctx.createGain(), w = ctx.createGain(); g.gain.value = I.vol; w.gain.value = I.wet; let o = g; if (I.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = I.pan; g.connect(p); o = p; } o.connect(master); o.connect(w); w.connect(wet); bus[name] = g; return (bank[name] = { s, I });
  }
  /* 弹一个音：m 音高，t 什么时候，d 多长，v 多用力；a 起音多慢，r 收尾多慢 */
  function play(name, m, t, d, v, a = 0.02, r = 0.25) {
    if (v <= 0.01 || !INST[name].vol) return; if (log) log(name, m, t, d, v); const { s, I } = load(name); let b = I.at[0]; for (const x of I.at) if (Math.abs(x - m) < Math.abs(b - m)) b = x; const q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = s[b]; const rate = b ? 2 ** ((m - b) / 12) : 2 ** ((m || 0) / 12); q.playbackRate.value = rate; t = Math.max(t, ctx.currentTime || 0);
    if (I.loop) { q.loop = true; q.loopStart = I.loop[0]; q.loopEnd = Math.min(I.loop[1], q.buffer.duration); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d)); g.gain.setTargetAtTime(0, Math.max(t + a, t + d), r / 3); q.start(t, R() * 0.5); q.stop(t + Math.max(a, d) + r * 2); }
    else { q.start(t); g.gain.setValueAtTime(v, t); if (d) { g.gain.setValueAtTime(v, t + d); g.gain.setTargetAtTime(0, t + d, r / 3); q.stop(t + d + r * 2); } }
    q.connect(g); g.connect(bus[name]);
  }

  let song = null, name = "", part = 0, barN = 0, half = 0, at = 0, H = 0, lv = 0, hold = 0, amt = [1, 0, 0, 0], count = 0, want = null, phase = 0, tail = null;
  const UP = [0, 0.16, 0.44, 0.76], DOWN = [0, 0.08, 0.32, 0.62];
  function settle() { /* 每半小节看一次：热度过线就加一层；掉下来要稳住一会儿才减，免得一会儿有鼓一会儿没鼓 */
    let n = 0; for (let i = 1; i < 4; i++) if (H >= UP[i]) n = i; if (n > lv) { lv = n; hold = 6; } else if (lv && H < DOWN[lv]) { if (--hold <= 0) { lv--; hold = 4; } } else hold = Math.max(hold, 4); for (let i = 1; i < 4; i++) amt[i] = clamp(amt[i] + (lv >= i ? 0.5 : -0.34), 0, 1);
  }
  const P = () => song.parts[song.form[part][0]], chordAt = (n) => { const p = P(); if (n < p.ch.length) return CH[p.ch[n]]; return CH[song.parts[song.form[next()][0]].ch[0]]; }, next = () => (part + 1 < song.form.length ? part + 1 : song.back || 1);
  const fifth = (low, v4) => [7, 5, 8, 9, 4, 3].find((k) => v4.some((m) => (m - low - k) % 12 === 0)) ?? 12; /* 和弦里离低音五度左右的那个音 */
  const step = (from, to, v4) => { const d = to > from ? -1 : 1; if (Math.abs(to - from) < 3) return 0; if (to % 12 === 1) return to - 1; let a = to + d; while (![2, 4, 5, 7, 9, 10, 0].includes(a % 12) && !v4.some((m) => (m - a) % 12 === 0)) a += d; return a; }; /* 走向下一个低音前垫的一个音 */
  const HARP = [[0, 1, 2, 3, 2, 1], [0, 2, 1, 3, 1, 2], [0, 1, 3, 2, 3, 1], [3, 2, 1, 0, 1, 2]];
  function emit() { /* 排半个小节 */
    const b = song.beat, t = at, h = half, [pn, lead] = song.form[part], p = P(), [low, v4] = chordAt(barN), [nlow] = chordAt(barN + 1), same = barN && p.ch[barN] === p.ch[barN - 1], last = barN === p.ch.length - 1, hi = [v4[1], v4[2], v4[3], v4[1] + 12].sort((x, y) => x - y); if (!h || song === SONGS.boss) settle(); const [, a1, a2, a3] = amt;
    if (song === SONGS.night) night(b, t, h, pn, lead, p, low, v4, nlow, same, last, hi, a1, a2, a3); else boss(b, t, h, pn, lead, p, low, v4, same, last, a1, a2, a3);
    at += b * 3; half ^= 1; if (!half) { count++; if (++barN >= p.ch.length) { barN = 0; part = next(); } if (want != null) swap(); }
  }
  function night(b, t, h, pn, lead, p, low, v4, nlow, same, last, hi, a1, a2, a3) {
    const quiet = 1 - 0.45 * a2, bar6 = b * 6, brk = pn === "C" || pn === "I";
    /* 第 0 层：弦乐垫底、竖琴、远处的钟 */
    if (!h && !same) { let n = 1; while (barN + n < p.ch.length && p.ch[barN + n] === p.ch[barN]) n++; v4.forEach((m, i) => play("pad", m, t + jit(0.02), bar6 * n - 0.15, (0.55 - i * 0.05) * (1 + 0.25 * a2), 0.55, 0.9)); if (brk) v4.slice(1).forEach((m) => play("hum", m, t, bar6 * n - 0.2, 0.34, 0.9, 1.1)); if (a3 > 0 && !brk) v4.slice(1).forEach((m) => play("choir", m, t, bar6 * n - 0.2, 0.42 * a3, 0.35, 0.7)); }
    if (!h && barN === 0 || !h && brk && barN === 4) play("bell", 50, t, 0, brk ? 0.5 : 0.3);
    const pat = HARP[(count + part) % HARP.length], hv = (brk ? 0.42 : 0.5 + 0.12 * a1) * quiet; for (let i = h * 3; i < h * 3 + 3; i++) { if (i && R() < 0.13) continue; play("harp", hi[pat[i]], t + (i - h * 3) * b + jit(0.008), 0, hv * (i === 0 ? 1 : i === 3 ? 0.85 : 0.62) * (0.9 + R() * 0.2)); } if (!h && a1 < 1) play("harp", low + 12, t, 0, 0.55 * (1 - a1));
    /* 旋律：安静的时候八音盒，热闹了换弦乐，最热闹的时候圆号也跟着 */
    if (lead && p.mel) for (const [m, s, d] of p.mel[barN]) { if ((s >= 3 ? 1 : 0) !== h) continue; const tt = t + (s - h * 3) * b + jit(0.006), dd = d * b, str0 = a2, v = s === 0 ? 1 : 0.86;
      if (lead === 1 || a2 > 0) play("box", m + 12, tt, 0, (0.5 + 0.1 * a1) * v * (1 - 0.4 * str0)); if (lead === 2 && a2 < 1) play("flute", m, tt, dd * 0.94, 0.6 * v * (1 - str0), 0.05, 0.22); if (str0 > 0) { play("lead", m, tt, dd * 0.96, 0.62 * v * str0, 0.06, 0.2); play("lead", m - 12, tt, dd * 0.96, 0.5 * v * str0, 0.07, 0.2); } if (a3 > 0) play("horn", m - 12, tt, dd * 0.95, 0.62 * v * a3, 0.05, 0.2); }
    /* 第 1 层：拨弦低音、手鼓 */
    if (a1 > 0) { play("bass", low, t, b * 2.6, (h ? 0.55 : 0.85) * a1, 0, 0.2); const w = h ? step(low, nlow, v4) : 0; if (w && R() < 0.6) play("bass", w, t + b * 2, b, 0.42 * a1, 0, 0.15); const k = a1 * (1 - 0.5 * a2); play("hand", 0, t, 0, (h ? 0.42 : 0.8) * k); if (h && count % 2) play("hand", 2, t + b * 2, 0, 0.3 * k); if (h && count % 4 === 3) play("hand", 3, t + b, 0, 0.26 * k); }
    /* 第 2 层：大提琴一下一下地拉，太鼓、沙锤 */
    if (a2 > 0) { const r = low < 36 ? low + 12 : low, f = fifth(low, v4), O = [0, 0, f, 0, 12, f]; for (let i = h * 3; i < h * 3 + 3; i++) { const tt = t + (i - h * 3) * b + jit(0.005), ac = i % 3 === 0 ? 1 : 0.6; play("spic", r + O[i], tt, 0, 0.72 * ac * a2); if (a3 > 0) play("spic", v4[1 + (i + count) % 3] + 12, tt, 0, 0.42 * ac * a3); play("shake", 0, tt, 0, (i % 3 ? 0.5 : 0.95) * a2); if (a3 > 0) play("shake", 2, tt + b / 2, 0, 0.4 * a3); } play("taiko", h ? 1 : 0, t, 0, (h ? 0.62 : 0.95) * a2); if (h) play("taiko", 2, t + b * 2, 0, 0.36 * a2); else if (count % 2) play("taiko", 2, t + b * 2, 0, 0.3 * a2); }
    /* 第 3 层：小太鼓填满、小军鼓、段落前面的镲 */
    if (a3 > 0) { if (h) play("snare", 0, t, 0, 0.75 * a3); for (const i of h ? [1, 2] : [1, 2, 2.5]) play("tom", h ? 2 : 0, t + i * b + jit(0.004), 0, (i % 1 ? 0.3 : 0.45) * a3); if (h && count % 4 === 3) for (let i = 0; i < 6; i++) play("tom", 5 - i, t + i * b / 2, 0, (0.35 + i * 0.09) * a3); }
    if (last && !h && a2 > 0) play("swell", 0, t + bar6 - 1.5, 0, 0.55 * a2);
  }
  function boss(b, t, h, pn, lead, p, low, v4, same, last, a1, a2, a3) {
    const bar6 = b * 6, big = Math.max(a2, phase), D = 38, riff = pn === "I" || p.ch[barN] === "Dm" || p.ch[barN] === "D5" ? [0, 0, 1, 0, -1, 0] : null; /* 低音那一句：D D 降E D 升C D，越听越慌 */
    for (let i = h * 3; i < h * 3 + 3; i++) { const tt = t + (i - h * 3) * b + jit(0.004), ac = i % 3 === 0 ? 1 : 0.62, r = riff ? D + riff[i] : low < 36 ? low + 12 : low, o = riff ? 0 : [0, 0, 12, 0, fifth(low, v4), 0][i]; play("spic", r + o, tt, 0, 0.85 * ac); play("spic", r + o + 12, tt, 0, 0.6 * ac); play("shake", 0, tt, 0, i % 3 ? 0.5 : 0.95); if (big > 0) { play("spic", v4[1 + (i * 2) % 3] + 12, tt, 0, 0.45 * big); play("spic", v4[1 + (i * 2 + 1) % 3] + 12, tt + b / 2, 0, 0.36 * big); play("shake", 2, tt + b / 2, 0, 0.45 * big); } }
    play("taiko", 0, t, 0, h ? 0.8 : 1); if (!h) play("taiko", 2, t + b * 2, 0, 0.42); play("bass", low, t, b * 2.4, 0.8, 0, 0.15); if (h) { play("snare", 0, t, 0, 0.8); play("tom", 0, t + b, 0, 0.5); play("tom", 2, t + b * 2, 0, 0.55); if (count % 4 === 3) for (let i = 0; i < 6; i++) play("tom", 6 - i, t + i * b / 2, 0, 0.4 + i * 0.1); }
    if (pn === "I") { if (!h && !barN) { play("boom", 0, t, 0, 1); play("bell", 50, t, 0, 0.7); } if (!h && barN) play("swell", 0, t + bar6 - 1.5, 0, 0.9); return; }
    if (!h && (!same || lead === 0)) { v4.forEach((m, i) => play("organ", m, t, bar6 - 0.05, 0.5 - i * 0.04, 0.03, 0.12)); play("organ", low < 36 ? low + 12 : low, t, bar6 - 0.05, 0.6, 0.03, 0.12); v4.slice(1).forEach((m) => play("choir", m, t, bar6 - 0.08, 0.5 + 0.2 * big, 0.12, 0.3)); }
    if (lead && p.mel) for (const [m, s, d] of p.mel[barN]) { if ((s >= 3 ? 1 : 0) !== h) continue; const tt = t + (s - h * 3) * b, dd = d * b * 0.95; play("horn", m - 12, tt, dd, 0.95, 0.04, 0.16); play("lead", m, tt, dd, 0.62, 0.05, 0.16); if (big > 0 || lead === 2) play("choir", m - 12, tt, dd, 0.62, 0.08, 0.2); play("box", m + 12, tt, 0, 0.3); }
    if (!h && barN === 0) play("bell", 50, t, 0, 0.45); if (last && !h) play("swell", 0, t + bar6 - 1.5, 0, 0.7);
  }
  function swap() { const w = want; want = null; name = w; if (!w) { song = null; if (tail) { const k = tail; tail = null; STING[k](at); } return; } song = SONGS[w]; part = 0; barN = 0; half = 0; count = 0; phase = 0; if (w === "boss") amt = [1, 1, 1, 0]; }
  /* 一小段收尾：天亮（转成亮的）、倒下、首领变身 */
  const STING = {
    dawn(t) { const b = 0.3, run = [[0, "Bb", [70, 74, 77]], [3, "C", [72, 76, 79]], [6, "D", [74, 78, 81]]]; for (const [s, c, up] of run) { const tt = t + s * b, [low, v4] = CH[c], d = c === "D" ? 3.2 : 3 * b - 0.05; v4.forEach((m) => { play("pad", m, tt, d, 0.7, 0.12, 1.4); play("choir", m, tt, d, 0.4, 0.2, 1.4); }); play("bass", low, tt, 1.2, 0.8); up.forEach((m, i) => { play("box", m + 12, tt + i * b, 0, 0.7); play("horn", m - 12, tt + i * b, b * 0.95, 0.5, 0.04, 0.2); }); play("hand", 0, tt, 0, 0.7); } const e = t + 9 * b; [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => play("harp", m, e + i * 0.07, 0, 0.7)); play("box", 98, e, 0, 0.7); play("bell", 50, t + 6 * b, 0, 0.6); play("taiko", 0, t + 6 * b, 0, 0.8); return 6; },
    fall(t) { const b = 0.52; [[77, 0, 3], [76, 3, 2], [74, 5, 1], [69, 6, 7]].forEach(([m, s, d]) => { play("box", m + 12, t + s * b * 0.5, 0, 0.6); play("flute", m, t + s * b * 0.5, d * b * 0.5, 0.4, 0.08, 0.5); }); CH.Dm[1].forEach((m) => { play("pad", m, t, 3.2, 0.6, 0.4, 2); play("hum", m, t, 3, 0.3, 0.8, 2); }); play("bell", 50, t, 0, 0.7); play("boom", 0, t, 0, 0.5); return 5; },
    phase(t) { play("boom", 0, t, 0, 0.9); play("bell", 50, t, 0, 0.6); phase = 1; return 0; },
  };
  return {
    ctx, master, load, play, inst: Object.keys(INST),
    scene(w) { if (w === name && want == null) return; if (!song) { want = null; name = w; if (!w) return; song = SONGS[w]; part = barN = half = count = phase = 0; at = Math.max(at, (ctx.currentTime || 0) + 0.08); if (w === "boss") amt = [1, 1, 1, 0]; } else want = w; },
    end(k) { if (song) { want = ""; tail = k; } else STING[k]((ctx.currentTime || 0) + 0.05); }, /* 这一小节放完就收：天亮、倒下 */
    heat(v) { H = clamp(v, 0, 1); }, sting(k, t) { return STING[k](t ?? (ctx.currentTime || 0) + 0.05); },
    tick(ahead = 0.35, now = ctx.currentTime) { if (song && at < now - 0.3) at = now + 0.05; /* 切到后台回来：不补 */ let n = 0; while (song && at < now + ahead && n++ < 400) emit(); },
    get at() { return at; }, set at(v) { at = v; }, get level() { return lv; }, get part() { return song ? song.form[part][0] + barN : ""; }, get name() { return name; },
  };
}
/* 现在多激烈：w = 身边的怪有多少分量（普通 1，精英 2.5）；low = 快死了 */
export const heatOf = (w, low) => clamp(1 - Math.exp(-w / 7) + (low ? 0.12 : 0), 0, 1);
export const _test = { INST, SONGS, CH, hz, level, seam };
