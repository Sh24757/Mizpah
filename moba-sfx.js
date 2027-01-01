/* 长夜争锋的声音（2026-12-28）：打中、补刀、塔、击杀、出兵……全是自己合成的，没有声音文件，也没用别人的。
   跟 sfx.js 不一样的地方：sfx.js 是要响的那一刻现搭；这里每个声音叠了好几层（脆的一下 + 沉的身子 + 短尾巴），进场的时候在后台先合成好存着，打的时候直接放，手机省力，层次也够。
   还没合成好、或者浏览器不支持的，就用 sfx.js 里原来的。开关、音量、手机要先碰一下屏幕，都跟着 sfx.js。
   ear(多响, 左右) 给出一套能响的东西：ear(1).hit("cut", 0.5)。想改哪个声音：找 BANK 里同名的那段；想改多响：看 MIX。 */
import { sfx, audioOut } from "./sfx.js?v=1798785270";

const RATE = 44100, TAU = Math.PI * 2;
/* 固定的「随机」：每次合成出来都一样，换了种子就是另一个版本 */
const dice = (seed) => { let s = seed * 9301 + 49297; return (a = 0, b = 1) => { s = (s * 9301 + 49297) % 233280; return a + (b - a) * s / 233280; }; };

/* ================= 搭声音用的零件 ================= */
function kit(c, seed) {
  const R = dice(seed), out = c.createGain(); out.connect(c.destination); let nb = null;
  const noise = () => { if (nb) return nb; const n = Math.floor(RATE * 2.2); nb = c.createBuffer(1, n, RATE); const d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = R(-1, 1); return nb; };
  const shape = (k) => { const w = c.createWaveShaper(), n = 512, d = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; d[i] = Math.tanh(x * k) / Math.tanh(k); } w.curve = d; return w; };
  const env = (p, t, a, v, d) => { p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(Math.max(0.0002, v), t + Math.max(0.0006, a)); p.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.004, d)); };
  const tie = (src, o, t) => { let n = src; if (o.drive) { const w = shape(o.drive); n.connect(w); n = w; } if (o.lp) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(o.lp, t); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t + o.d); n.connect(f); n = f; } const g = c.createGain(); env(g.gain, t, o.a ?? 0.0012, o.v, o.d); n.connect(g); g.connect(out); };
  return {
    R,
    /* 噪声：at 第几秒，d 多长，f → f1 滤波从哪滑到哪，q 尖不尖，type，v 多响，a 起音，drive 压得脏一点 */
    nz(o) { const t = o.at || 0, s = c.createBufferSource(); s.buffer = noise(); s.loop = true; const f = c.createBiquadFilter(); f.type = o.type || "bandpass"; f.Q.value = o.q ?? 0.9; f.frequency.setValueAtTime(o.f, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + (o.gl || o.d)); s.connect(f); tie(f, o, t); s.start(t, R(0, 1.4)); s.stop(t + o.d + 0.03); },
    /* 音：f → f1，type 波形，gl 滑多久，vib [快慢, 深浅] */
    tn(o) { const t = o.at || 0, s = c.createOscillator(); s.type = o.type || "sine"; s.frequency.setValueAtTime(o.f, t); if (o.f1) s.frequency.exponentialRampToValueAtTime(o.f1, t + (o.gl || o.d)); if (o.det) s.detune.value = o.det; if (o.vib) { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = o.vib[0]; g.gain.value = o.vib[1]; l.connect(g); g.connect(s.frequency); l.start(t); l.stop(t + o.d + 0.03); } tie(s, o, t); s.start(t); s.stop(t + o.d + 0.03); },
    /* 金属、钟：几个不成倍数的泛音 */
    bell(f, d, v, at = 0) { for (const [m, dd, vv] of [[1, 1, 1], [2.76, 0.62, 0.5], [5.4, 0.34, 0.28], [8.9, 0.18, 0.14]]) this.tn({ at, f: f * m, d: d * dd, v: v * vv, a: 0.001 }); },
    /* 铜管：两根锯齿波错开一点，亮度先开再收 */
    brass(L, at, d, v) { for (const f of L) for (const det of [-7, 7]) { const t = at, s = c.createOscillator(), F = c.createBiquadFilter(), g = c.createGain(); s.type = "sawtooth"; s.frequency.setValueAtTime(f * 0.985, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.04); s.detune.value = det; F.type = "lowpass"; F.Q.value = 0.8; F.frequency.setValueAtTime(420, t); F.frequency.exponentialRampToValueAtTime(3000, t + 0.055); F.frequency.exponentialRampToValueAtTime(900, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + Math.max(0.04, d * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(F); F.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.03); } },
    /* 大鼓、一声闷雷。f 是低音，手机上听到的是上面那几层 */
    boom(f, d, v, at = 0, drive = 2) { this.tn({ at, f: f * 2.6, f1: f, gl: 0.05, d: d * 0.5, v: v * 0.6, drive }); this.tn({ at, f: f * 1.5, f1: f * 0.62, d, v, drive }); this.nz({ at, f: 900, f1: 140, type: "lowpass", d: d * 0.45, v: v * 0.6 }); },
    /* 中间那一声「梆」：手机小喇叭放不出低音，重不重全靠它 */
    knock(f, d, v, at = 0) { this.tn({ at, f, f1: f * 0.45, type: "triangle", d, v, drive: 2.4 }); this.nz({ at, f: f * 2, f1: f, q: 1, d: d * 0.7, v: v * 0.8, drive: 1.6 }); },
    /* 镲 */
    crash(d, v, at = 0) { this.nz({ at, f: 5200, type: "highpass", d, v, a: 0.002, q: 0.4 }); this.nz({ at, f: 8800, q: 1.2, d: d * 0.7, v: v * 0.6, a: 0.002 }); },
    /* 碎石头 */
    rubble(n, t0, t1, v) { for (let i = 0; i < n; i++) { const at = R(t0, t1); this.nz({ at, f: R(700, 3400), q: R(1.5, 4), d: R(0.015, 0.06), v: v * R(0.4, 1) }); if (i % 3 === 0) this.tn({ at, f: R(140, 320), f1: 70, d: 0.07, v: v * 0.6 }); } }
  };
}

/* ================= 每个声音怎么搭：[多长, 几个版本, 搭法] ================= */
const D3 = 146.8, F3 = 174.6, A3 = 220, B3 = 233.1, D4 = 293.7, F4 = 349.2, Fs4 = 370, G4 = 392, A4 = 440, D5 = 587.3, Fs5 = 740, A5 = 880, D6 = 1174.7;
const BANK = {
  /* 打中：先「嚓」一下，再「咚」一下 */
  cut: [0.24, 3, (k) => { k.nz({ f: 5600, type: "highpass", d: 0.022, v: 0.7 }); k.nz({ f: k.R(2500, 3100), f1: 650, d: 0.085, v: 1, q: 0.8 }); k.tn({ f: k.R(195, 225), f1: 55, d: 0.13, v: 1.05, drive: 1.6 }); k.nz({ at: 0.012, f: 1000, f1: 240, type: "lowpass", d: 0.13, v: 0.4 }); }],
  cutBig: [0.5, 2, (k) => { k.nz({ f: 5000, type: "highpass", d: 0.03, v: 0.8 }); k.nz({ f: 2700, f1: 420, d: 0.16, v: 1.1, q: 0.7, drive: 2 }); k.boom(62, 0.34, 0.95); k.knock(k.R(470, 520), 0.15, 0.95); k.bell(k.R(1380, 1520), 0.26, 0.16, 0.005); k.nz({ at: 0.03, f: 1300, f1: 180, type: "lowpass", d: 0.3, v: 0.5 }); }],
  stab: [0.2, 3, (k) => { k.nz({ f: 4600, type: "highpass", d: 0.014, v: 0.8 }); k.tn({ f: k.R(500, 580), f1: 150, type: "triangle", d: 0.055, v: 0.9 }); k.tn({ f: 190, f1: 62, d: 0.11, v: 0.95, drive: 1.5 }); k.nz({ f: 1700, f1: 700, d: 0.06, v: 0.6, q: 1.2 }); }],
  stabBig: [0.42, 2, (k) => { k.nz({ f: 4200, type: "highpass", d: 0.022, v: 0.9 }); k.tn({ f: 620, f1: 130, type: "triangle", d: 0.09, v: 0.9 }); k.boom(66, 0.3, 0.9); k.knock(k.R(560, 610), 0.12, 0.9); k.nz({ f: 2000, f1: 380, d: 0.15, v: 0.8, drive: 2 }); }],
  bash: [0.36, 3, (k) => { k.boom(k.R(58, 66), 0.24, 0.95, 0, 2.4); k.knock(k.R(360, 410), 0.13, 0.95); k.nz({ f: 1700, f1: 220, type: "lowpass", d: 0.17, v: 0.9, drive: 2.4 }); k.rubble(5, 0, 0.1, 0.35); }],
  bashBig: [0.9, 2, (k) => { k.nz({ f: 4200, f1: 150, type: "lowpass", d: 0.5, v: 1.1, drive: 3 }); k.boom(44, 0.62, 1.1, 0, 2.6); k.knock(340, 0.24, 1.05); k.nz({ f: 5200, type: "highpass", d: 0.04, v: 0.7 }); k.rubble(10, 0.04, 0.4, 0.3); }],
  magic: [0.28, 3, (k) => { const f = k.R(1320, 1580); for (const [m, v] of [[1, 0.34], [1.5, 0.26], [2.02, 0.18]]) k.tn({ f: f * m, f1: f * m * 0.94, d: 0.17, v }); k.tn({ f: 820, f1: 260, type: "triangle", d: 0.09, v: 0.5 }); k.tn({ f: 170, f1: 58, d: 0.13, v: 0.9 }); k.nz({ f: 3200, f1: 900, d: 0.09, v: 0.5 }); }],
  magicBig: [0.62, 2, (k) => { for (const [m, v] of [[1, 0.36], [1.26, 0.28], [1.5, 0.26], [2.02, 0.2]]) k.tn({ f: 1175 * m, f1: 1100 * m, d: 0.42, v: v * 1.2 }); k.boom(60, 0.36, 0.85); k.knock(620, 0.14, 0.7); k.nz({ f: 4200, f1: 600, d: 0.26, v: 0.8 }); k.nz({ at: 0.04, f: 6800, type: "highpass", d: 0.34, v: 0.18, a: 0.03 }); }],
  armor: [0.24, 2, (k) => { k.bell(k.R(980, 1160), 0.2, 0.5); k.nz({ f: 3400, q: 2, d: 0.02, v: 0.5 }); }], stone: [0.16, 3, (k) => { k.rubble(4, 0, 0.05, 0.9); k.tn({ f: 240, f1: 90, d: 0.07, v: 0.7 }); }], clack: [0.07, 4, (k) => { k.nz({ f: k.R(1900, 3000), q: 2.4, d: 0.022, v: 0.8 }); k.tn({ f: k.R(620, 860), f1: 320, d: 0.035, v: 0.5, type: "triangle" }); }],
  /* 补到刀：比普通打中沉一截，最后「啵」地碎掉 */
  slay: [0.4, 3, (k) => { k.nz({ f: 4600, type: "highpass", d: 0.018, v: 0.8 }); k.boom(k.R(60, 68), 0.26, 0.95, 0, 2.4); k.knock(k.R(400, 450), 0.14, 1); k.nz({ f: 3000, f1: 260, type: "lowpass", d: 0.2, v: 1, drive: 2 }); k.tn({ at: 0.012, f: 430, f1: 980, d: 0.06, v: 0.34, type: "triangle" }); k.rubble(4, 0.05, 0.18, 0.18); }],
  /* 金币 */
  coin: [0.5, 2, (k) => { k.bell(1568, 0.34, 0.6); k.bell(2349, 0.4, 0.62, 0.055); k.nz({ f: 7000, type: "highpass", d: 0.02, v: 0.3 }); }], tick: [0.12, 2, (k) => { k.bell(2637, 0.1, 0.7); k.nz({ f: 8000, type: "highpass", d: 0.008, v: 0.3 }); }], purse: [0.8, 1, (k) => { [1568, 1976, 2349, 3136].forEach((f, i) => k.bell(f, 0.36, 0.5, i * 0.055)); k.nz({ f: 6000, type: "highpass", d: 0.3, v: 0.12, a: 0.02 }); }],
  bow: [0.3, 3, (k) => { k.tn({ f: k.R(225, 255), f1: 96, type: "triangle", d: 0.1, v: 1 }); k.tn({ f: 340, f1: 300, type: "sawtooth", lp: 1900, d: 0.15, v: 0.32, vib: [38, 16] }); k.nz({ f: 1900, f1: 3400, d: 0.15, v: 0.5, q: 1.1, a: 0.008 }); k.nz({ f: 5000, type: "highpass", d: 0.012, v: 0.5 }); }], bowBig: [0.5, 1, (k) => { k.boom(80, 0.22, 0.9); k.tn({ f: 280, f1: 100, type: "triangle", d: 0.13, v: 1 }); k.tn({ f: 300, f1: 250, type: "sawtooth", lp: 1700, d: 0.22, v: 0.4, vib: [34, 18] }); k.nz({ f: 1500, f1: 4200, d: 0.28, v: 0.7, q: 0.9, a: 0.01 }); }],
  hurt: [0.3, 2, (k) => { k.knock(300, 0.13, 0.6); k.tn({ f: 165, f1: 52, d: 0.2, v: 1.1, drive: 2.2 }); k.nz({ f: 900, f1: 260, type: "lowpass", d: 0.13, v: 0.8 }); k.tn({ f: 330, f1: 180, type: "square", lp: 900, d: 0.09, v: 0.3 }); }],
  /* 塔 */
  towerShot: [0.66, 2, (k) => { k.tn({ f: 260, f1: 1350, type: "sawtooth", lp: 2600, d: 0.15, v: 0.5, a: 0.05 }); k.boom(70, 0.36, 0.9, 0.06); k.knock(520, 0.16, 0.9, 0.06); k.nz({ at: 0.05, f: 2800, f1: 420, d: 0.3, v: 0.8 }); k.bell(1175, 0.4, 0.2, 0.06); }],
  warn: [0.5, 1, (k) => { for (const at of [0, 0.15]) { k.tn({ at, f: 988, type: "square", lp: 2600, d: 0.11, v: 0.55, a: 0.004 }); k.tn({ at, f: 1480, type: "square", lp: 3000, d: 0.09, v: 0.25, a: 0.004 }); k.tn({ at, f: 165, type: "sawtooth", lp: 700, d: 0.13, v: 0.7 }); } }],
  collapse: [2.4, 1, (k) => { k.bell(392, 1.7, 0.42, 0); k.nz({ f: 1100, f1: 130, type: "lowpass", d: 1.9, v: 0.75, a: 0.05, drive: 2 }); k.rubble(34, 0.02, 1.15, 0.5); k.boom(46, 0.5, 0.8, 0.02); k.boom(38, 1.1, 1.3, 0.8, 3); k.nz({ at: 0.8, f: 3600, f1: 180, type: "lowpass", d: 0.8, v: 1, drive: 2.4 }); k.crash(1, 0.16, 0.8); }],
  /* 有人倒下 */
  fall: [0.9, 2, (k) => { k.nz({ f: 3200, f1: 200, type: "lowpass", d: 0.34, v: 1, drive: 2.2 }); k.boom(50, 0.5, 1.05, 0, 2.6); k.knock(380, 0.22, 1); k.nz({ f: 5200, type: "highpass", d: 0.03, v: 0.8 }); k.tn({ f: 520, f1: 130, type: "triangle", d: 0.34, v: 0.3 }); k.boom(74, 0.2, 0.6, 0.36); k.nz({ at: 0.36, f: 500, type: "lowpass", d: 0.16, v: 0.5 }); }],
  kill1: [1.2, 1, (k) => { k.boom(52, 0.5, 1); k.crash(0.8, 0.2); k.brass([D4], 0, 0.11, 0.2); k.brass([D3, A3, D4, A4], 0.12, 0.72, 0.15); k.bell(1175, 0.7, 0.14, 0.12); }],
  first: [2, 1, (k) => { k.bell(147, 1.8, 0.5); k.boom(42, 0.9, 1.2, 0, 2.6); k.crash(1.3, 0.26); k.brass([D3, A3], 0, 0.3, 0.17); k.brass([D3, A3, D4, F4], 0.3, 1.2, 0.15); }],
  kill2: [1.5, 1, (k) => { k.boom(50, 0.5, 1); k.boom(56, 0.4, 0.8, 0.2); k.crash(1, 0.24, 0.24); k.brass([D4, F4], 0, 0.13, 0.17); k.brass([F4, A4], 0.13, 0.12, 0.17); k.brass([D3, A3, D4, A4, D5], 0.25, 0.95, 0.13); k.bell(1175, 0.8, 0.16, 0.25); }],
  kill3: [1.9, 1, (k) => { for (let i = 0; i < 6; i++) k.boom(60, 0.18, 0.4 + i * 0.08, i * 0.045); k.boom(44, 0.8, 1.2, 0.3); k.crash(1.3, 0.28, 0.3); k.brass([D4, F4], 0, 0.1, 0.16); k.brass([F4, A4], 0.1, 0.1, 0.16); k.brass([A4, D5], 0.2, 0.11, 0.16); k.brass([D3, A3, D4, Fs4, A4, D5], 0.31, 1.25, 0.12); for (const [i, f] of [D5, Fs5, A5, D6].entries()) k.bell(f * 2, 0.6, 0.1, 0.32 + i * 0.06); }],
  kill5: [2.7, 1, (k) => { for (let i = 0; i < 10; i++) k.boom(58, 0.18, 0.3 + i * 0.08, i * 0.05); k.boom(40, 1.2, 1.4, 0.5, 3); k.crash(1.9, 0.34, 0.5); k.brass([D4, A4], 0, 0.15, 0.15); k.brass([F4, B3 * 2], 0.16, 0.15, 0.15); k.brass([G4, D5], 0.32, 0.17, 0.15); k.brass([D3, A3, D4, Fs4, A4, D5, Fs5], 0.5, 1.95, 0.11); for (let i = 0; i < 8; i++) k.bell([D5, Fs5, A5, D6][i % 4] * (i > 3 ? 4 : 2), 0.7, 0.09, 0.52 + i * 0.07); }],
  lost1: [1.2, 1, (k) => { k.boom(44, 0.6, 1); k.brass([D4, F4], 0, 0.16, 0.13); k.brass([D3, B3, F4 / 2], 0.17, 0.85, 0.14); }], lost3: [1.9, 1, (k) => { k.boom(40, 0.9, 1.2); k.brass([F4, B3 * 2], 0, 0.2, 0.13); k.brass([D4, G4], 0.2, 0.2, 0.13); k.brass([D3 / 2, D3, F3, B3], 0.4, 1.3, 0.14); k.bell(147, 1.4, 0.3, 0.4); }],
  die: [2, 1, (k) => { k.tn({ f: 73, f1: 55, d: 1.7, v: 0.6, a: 0.02, drive: 1.6 }); k.nz({ f: 420, f1: 90, type: "lowpass", d: 1.5, v: 0.6, a: 0.02 }); k.bell(110, 1.5, 0.4); k.brass([D3 / 2, F3 / 2], 0.05, 1.2, 0.12); }],
  level: [1, 1, (k) => { [523, 659, 784, 1047, 1319].forEach((f, i) => { k.tn({ at: i * 0.05, f, type: "triangle", d: 0.42, v: 0.5 }); k.tn({ at: i * 0.05, f: f * 2, d: 0.24, v: 0.2 }); }); k.nz({ at: 0.12, f: 6500, type: "highpass", d: 0.6, v: 0.16, a: 0.1 }); k.boom(80, 0.24, 0.5); }],
  ready: [0.36, 1, (k) => { k.tn({ f: 1319, d: 0.2, v: 0.5 }); k.tn({ at: 0.04, f: 1976, d: 0.28, v: 0.45 }); }], readyBig: [0.8, 1, (k) => { [880, 1319, 1760, 2637].forEach((f, i) => k.tn({ at: i * 0.045, f, d: 0.5, v: 0.4 })); k.nz({ f: 6000, type: "highpass", d: 0.45, v: 0.14, a: 0.08 }); }],
  heart: [0.4, 1, (k) => { k.tn({ f: 84, f1: 50, d: 0.13, v: 1, drive: 3 }); k.tn({ f: 260, f1: 150, d: 0.07, v: 0.45, drive: 2 }); k.tn({ at: 0.17, f: 74, f1: 44, d: 0.13, v: 0.75, drive: 3 }); k.tn({ at: 0.17, f: 230, f1: 130, d: 0.07, v: 0.34, drive: 2 }); }], count: [0.24, 1, (k) => { k.tn({ f: 440, d: 0.12, v: 0.6, type: "triangle" }); k.boom(90, 0.16, 0.7); }],
  horn: [1.6, 1, (k) => { k.boom(56, 0.4, 0.9); k.brass([A3 / 2, A3], 0, 0.32, 0.2); k.brass([D3, D4, A3], 0.34, 1.1, 0.17); k.boom(56, 0.4, 0.9, 0.34); }], beast: [1.8, 1, (k) => { k.tn({ f: 58, f1: 41, type: "sawtooth", lp: 520, d: 1.5, v: 0.8, a: 0.2, vib: [7, 5], drive: 2.4 }); k.tn({ f: 87, f1: 60, type: "sawtooth", lp: 800, d: 1.3, v: 0.5, a: 0.25, vib: [9, 8] }); k.nz({ f: 260, f1: 900, q: 1.2, d: 1.3, v: 0.6, a: 0.4 }); k.bell(110, 1.5, 0.3); }],
  victory: [3.4, 1, (k) => { k.boom(46, 0.8, 1.1); k.crash(1.6, 0.26); k.brass([D4, Fs4, A4], 0, 0.22, 0.14); k.brass([D4, Fs4, A4], 0.24, 0.1, 0.14); k.brass([D4, Fs4, A4], 0.36, 0.1, 0.14); k.brass([D3, A3, D4, Fs4, A4, D5], 0.5, 0.5, 0.12); k.brass([G4 / 2, B3, D4, G4], 1, 0.44, 0.13); k.boom(42, 1.4, 1.2, 1.46); k.crash(1.8, 0.3, 1.46); k.brass([D3, A3, D4, Fs4, A4, D5, Fs5], 1.46, 1.8, 0.115); for (let i = 0; i < 9; i++) k.bell([D5, Fs5, A5][i % 3] * 2, 0.6, 0.08, 1.5 + i * 0.09); }],
  defeat: [2.8, 1, (k) => { k.boom(40, 1.1, 1.1); k.brass([D4, F4, A4], 0, 0.55, 0.13); k.brass([B3, D4, F4], 0.6, 0.6, 0.13); k.brass([D3 / 2, D3, A3, D4, F4], 1.25, 1.45, 0.13); k.boom(36, 1.3, 1, 1.25); }]
};
/* 每个放多响（1 = 最响）、至少隔多少毫秒再放 */
const MIX = { cut: [0.34, 30], cutBig: [0.56, 40], stab: [0.33, 30], stabBig: [0.54, 40], bash: [0.44, 40], bashBig: [0.62, 60], magic: [0.32, 30], magicBig: [0.48, 40], armor: [0.12, 60], stone: [0.2, 40], clack: [0.075, 70], slay: [0.52, 40], coin: [0.24, 50], tick: [0.13, 25], purse: [0.26, 200], bow: [0.27, 40], bowBig: [0.36, 60], hurt: [0.38, 90], towerShot: [0.4, 60], warn: [0.34, 500], collapse: [0.72, 700], fall: [0.6, 60], kill1: [0.52, 250], first: [0.66, 400], kill2: [0.64, 250], kill3: [0.72, 250], kill5: [0.8, 400], lost1: [0.44, 250], lost3: [0.54, 400], die: [0.48, 800], level: [0.32, 200], ready: [0.13, 90], readyBig: [0.2, 200], heart: [0.44, 300], count: [0.3, 200], horn: [0.52, 700], beast: [0.44, 900], victory: [0.7, 2000], defeat: [0.6, 2000] };

/* ================= 合成好存着 ================= */
const store = new Map(); let job = null, live = 0; const last = {};
async function render(name, seed) {
  const [d, , f] = BANK[name], O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new O(1, Math.ceil(RATE * (d + 0.06)), RATE); f(kit(c, seed)); const b = await new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, no); });
  const x = b.getChannelData(0); let m = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } if (m > 0) { const k = 0.98 / m, n = x.length, tail = Math.min(n, 700); for (let i = 0; i < n; i++) x[i] *= k * (i > n - tail ? (n - i) / tail : 1); } return b;
}
/* 进场的时候叫一次。一个一个来，不挡画面；打中、金币这些先做 */
export function warmUp() {
  if (job || typeof window === "undefined" || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return job; job = (async () => { for (const k in BANK) { const L = []; for (let i = 0; i < BANK[k][1]; i++) { try { L.push(await render(k, i + 1)); } catch (_) { break; } } if (L.length) store.set(k, L); await new Promise((q) => setTimeout(q, 0)); } })(); return job;
}
function play(name, k = 1, pan = 0, rate = 1, at = 0) {
  const L = store.get(name), [v, gap] = MIX[name]; if (!L) return false; if (_bank.log) _bank.log(name, v * k, pan, rate, at); const now = performance.now(); if (last[name] && now - last[name] < gap && k <= (last[name + "k"] || 0) * 1.2) return true; const A = audioOut(); if (!A) return true; const big = v >= 0.44; if (live > (big ? 34 : 22)) return true; last[name] = now; last[name + "k"] = k;
  const { ctx, out } = A, s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = L[Math.floor(Math.random() * L.length)]; s.playbackRate.value = rate * (0.965 + Math.random() * 0.07); g.gain.value = v * k; s.connect(g); if (Math.abs(pan) > 0.05 && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); live++; let done = false; const fin = () => { if (!done) { done = true; live--; } }; s.onended = fin; setTimeout(fin, (at + s.buffer.duration / rate) * 1000 + 600); s.start(t); return true;
}

/* ================= 一只耳朵：k 多响、pan 左右 ================= */
const SOFT = { selians: "armor", gaoerde: "armor", yanxin: "stone", tower: "stone" }; /* 挨打的是谁：铠甲、石头另外带一声 */
export function ear(k = 1, pan = 0) {
  const old = () => sfx.gain(k), P = (n, v = 1, rate = 1, at = 0) => play(n, k * v, pan, rate, at);
  return new Proxy({
    /* 打中：kind cut 砍、stab 刺、bash 砸、magic 法术；p 多重；who 挨打的是谁 */
    hit(kind, p, who) { const n = (kind || "cut") + (p > 0.85 ? "Big" : ""); if (!P(n, 0.62 + 0.5 * Math.min(1.2, p), who === "tower" ? 0.86 : 1.06 - 0.1 * p)) return old().hit(p > 0.7, who); if (SOFT[who]) P(SOFT[who]); },
    clack() { P("clack", 0.6 + Math.random() * 0.4); }, slay(mine) { if (!P("slay", mine ? 1 : 0.55)) old().foeDie(false); },
    coin(i) { if (i === 3 ? !P("purse") : i ? !P("tick", 1, 0.92 + 0.06 * i) : !P("coin")) old().coin(); },
    whoosh(heavy, id) { sfx.gain(k * 1.15).swing(heavy, id); }, loose(kind, id, heavy) { if (kind === "arrow" && P(heavy ? "bowBig" : "bow")) return; sfx.gain(k * 1.25).shoot(id, { water: "water", orb: "orb", dust: "blade", arrow: "arrow" }[kind] || "arrow"); },
    hurt(r) { if (!P("hurt", 0.55 + Math.min(0.6, (r || 0.05) * 4))) old().hurt(); }, towerShot(atMe) { if (!P("towerShot", atMe ? 1 : 0.6)) old().shoot(null, "orb2"); }, warn() { P("warn"); }, collapse() { if (!P("collapse")) old().crack(); },
    fall(id) { if (!P("fall")) return old().ko(id); sfx.gain(k * 0.7).ko(id); },
    /* 谁击倒了谁：good 是不是我们这边、mine 是不是我、n 连着几个（1.5 第一滴血，6 团灭） */
    kill(good, mine, n) { const v = mine ? 1 : 0.72; if (!(good ? P(n >= 5 ? "kill5" : n >= 3 ? "kill3" : n >= 2 ? "kill2" : n > 1 ? "first" : "kill1", v) : n > 1 && n < 2 ? P("first", 0.8, 0.84) : P(n >= 3 ? "lost3" : "lost1", v))) good ? old().roundWin() : old().roundLose(); },
    die() { if (!P("die")) old().lose(); }, level() { if (!P("level")) old().empower(); }, ready(big) { P(big ? "readyBig" : "ready"); }, heart() { P("heart"); }, count() { if (!P("count")) old().count(); }, go() { if (!P("horn")) old().go(); }, night() { if (!P("beast")) old().night(); }, win() { if (!P("victory")) old().win(); }, lose() { if (!P("defeat")) old().lose(); }, roundWin() { if (!P("kill2")) old().roundWin(); }, roundLose() { if (!P("lost3")) old().roundLose(); }
  }, { get: (o, n) => o[n] || (typeof sfx[n] === "function" ? (...a) => old()[n](...a) : undefined) });
}
export const _bank = { BANK, MIX, render, store, log: null, get live() { return live; } }; /* 测试用：看波形、记下放了哪些 */
