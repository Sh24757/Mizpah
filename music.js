/* 不死长夜的曲子：谱子（SONGS）和怎么排、怎么放（makeMusic）。乐器在 music-kit.js，什么时候放哪一首在 night-music.js。
   跟着战况变：怪少的时候只有竖琴和八音盒，怪一多鼓和弦乐一层层加进来，首领出来换一首，天亮转成亮的。加一层、减一层都落在小节线上，听着不突兀。
   用法：const m = makeMusic(ctx, out, bank)；bank = { 乐器名: { 音高: AudioBuffer } }，还没算好的那样先不响；
   m.scene("night" | "boss" | "") 换曲子；m.heat(0~1) 现在多激烈；m.end("dawn" | "fall") 这一小节放完就收尾；m.now(…) 马上收尾；m.sting("phase") 首领快倒了；每 0.1 秒 m.tick()。
   谱子怎么写：八六拍，一拍 = 八分音符。和弦一小节一个；旋律写成 音名:几拍，竖线隔开小节。改完谱子跑一遍 开发说明.md 里说的自查，看有没有不在和弦里的音。 */
import { INST } from "./music-kit.js?v=1798848859";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 谱子 ---------- */
/* 和弦：低音 + 上面几个音（垫底的弦乐照这个按，换和弦时每个音都只挪一点点） */
export const CH = {
  Dm: [38, [50, 57, 62, 65]], "C/E": [40, [52, 55, 60, 64]], F: [41, [53, 57, 60, 65]], Gm: [43, [50, 55, 58, 62]], Bb: [34, [50, 53, 58, 65]], Eø: [40, [52, 55, 58, 62]], Asus: [33, [52, 57, 62, 64]], A7: [33, [49, 55, 57, 64]], "A7/C#": [37, [52, 55, 57, 64]], C: [36, [48, 55, 60, 64]], "Dm/C": [36, [50, 57, 62, 65]], Eb: [39, [51, 55, 58, 63]],
  Dm9: [38, [50, 57, 62, 64]], "Gm/D": [38, [50, 55, 58, 62]], "o/D": [38, [49, 52, 55, 58]], D5: [38, [50, 57, 62, 62]], "Eb/D": [38, [51, 55, 58, 63]], D: [38, [50, 57, 62, 66]], A: [33, [52, 57, 61, 64]],
};
const N = { D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, C5: 72, Cs5: 73, D5: 74, Eb5: 75, E5: 76, F5: 77, Fs5: 78, G5: 79, A5: 81, Bb5: 82, C6: 84, Cs6: 85, D6: 86 };
const mel = (s) => s.trim().split(/\s*\|\s*/).map((b) => { let at = 0; return b.split(/\s+/).filter(Boolean).map((q) => { const [n, d] = q.split(":"), e = [n === "-" ? 0 : N[n], at, +d]; at += +d; return e; }).filter((e) => e[0]); });
const ch = (s) => s.trim().split(/\s+/);
export const SONGS = {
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

/* ---------- 放 ---------- */
export function makeMusic(ctx, out, bank, { random, log } = {}) { /* log：测试用，每弹一个音记一下 */
  const bus = {}, master = ctx.createGain(), wet = ctx.createGain(), rv = ctx.createConvolver(); rv.normalize = false; master.connect(out); wet.connect(rv); rv.connect(master);
  const R = random || Math.random, jit = (v) => (R() * 2 - 1) * v;
  function busOf(name) { /* 每样乐器一条线：音量、左右、回声 */
    if (bus[name]) return bus[name]; const I = INST[name], g = ctx.createGain(), w = ctx.createGain(); g.gain.value = I.vol; w.gain.value = I.wet; let o = g; if (I.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = I.pan; g.connect(p); o = p; } o.connect(master); o.connect(w); w.connect(wet); return (bus[name] = g);
  }
  /* 弹一个音：m 音高，t 什么时候，d 多长，v 多用力；a 起音多慢，r 收尾多慢 */
  function play(name, m, t, d, v, a = 0.02, r = 0.25) {
    if (v <= 0.01 || !INST[name].vol) return; if (log) log(name, m, t, d, v); const s = bank[name], I = INST[name]; if (!s) return; let b = null; for (const x of I.at) if (s[x] && (b == null || Math.abs(x - m) < Math.abs(b - m))) b = x; if (b == null) return; const q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = s[b]; const rate = b ? 2 ** ((m - b) / 12) : 2 ** ((m || 0) / 12); q.playbackRate.value = rate; t = Math.max(t, ctx.currentTime || 0);
    if (I.loop) { q.loop = true; q.loopStart = I.loop[0]; q.loopEnd = Math.min(I.loop[1], q.buffer.duration); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d)); g.gain.setTargetAtTime(0, Math.max(t + a, t + d), r / 3); q.start(t, R() * 0.5); q.stop(t + Math.max(a, d) + r * 2); }
    else { q.start(t); g.gain.setValueAtTime(v, t); if (d) { g.gain.setValueAtTime(v, t + d); g.gain.setTargetAtTime(0, t + d, r / 3); q.stop(t + d + r * 2); } }
    q.connect(g); g.connect(busOf(name)); q.onended = () => g.disconnect(); /* 放完就拆掉，手机上省力气 */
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
    ctx, play, hall(b) { rv.buffer = b; }, close() { song = null; want = null; tail = null; master.disconnect(); },
    scene(w) { if (w === name && want == null) return; if (!song) { want = null; name = w; if (!w) return; song = SONGS[w]; part = barN = half = count = phase = 0; at = Math.max(at, (ctx.currentTime || 0) + 0.08); if (w === "boss") amt = [1, 1, 1, 0]; } else want = w; },
    end(k) { if (song) { want = ""; tail = k; } else STING[k]((ctx.currentTime || 0) + 0.05); }, /* 这一小节放完就收：天亮、倒下 */
    now(k) { song = null; name = ""; want = null; tail = null; if (k) STING[k]((ctx.currentTime || 0) + 0.05); }, /* 不等了，马上收：倒下 */
    heat(v) { H = clamp(v, 0, 1); }, sting(k, t) { return STING[k](t ?? (ctx.currentTime || 0) + 0.05); },
    tick(ahead = 0.5, now = ctx.currentTime) { if (song && at < now - 0.3) at = now + 0.05; /* 切到后台回来：不补 */ let n = 0; while (song && at < now + ahead && n++ < 400) emit(); },
    get at() { return at; }, set at(v) { at = v; }, get level() { return lv; }, get part() { return song ? song.form[part][0] + barN : ""; }, get name() { return name; },
  };
}
/* 现在多激烈：w = 身边的怪有多少分量（普通 1，精英 2.5）；low = 快死了 */
export const heatOf = (w, low) => clamp(1 - Math.exp(-w / 7) + (low ? 0.12 : 0), 0, 1);
