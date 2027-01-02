/* 长夜乱斗的 17 个 3D 小人（2026-12-26）：样子、拿武器的姿势、走路、每一下攻击的动作。照各人的经典造型做，不用外部模型。
   坐标：X 往右、Y 往上、Z 朝前，人面朝 +Z，所以右手在 -X。站着连头发大约 70 高（一格地是 60）。
   一个人是一整块模型，每个点跟着一两根骨头走；Figure 每一帧算出 22 根骨头的位置，交给 brawl-gl.js 画。 */
import { Mesh, Aff, BONES, rgb, tone, mix } from "./brawl-gl.js?v=1798851446";

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
/* 骨头：胯、胸、头，右 / 左的上臂和前臂，右 / 左的腿和脚，右 / 左手的武器，披风上下，头发上下，裙摆，头顶的小东西，另外三根随便用 */
export const HIP = 0, CHEST = 1, HEAD = 2, UR = 3, FR = 4, UL = 5, FL = 6, LR = 7, BR = 8, LL = 9, BL = 10, WR = 11, WL = 12, CA = 13, CB = 14, HA = 15, HB = 16, SK = 17, TOP = 18, X1 = 19, X2 = 20, X3 = 21;
const ARM = 8.6, LEG = 11, HIPY = 17;

/* ================= 拼身体的零件 ================= */
/* 头：脸、耳朵、眼睛。o.eye 眼珠颜色，o.shut 眯眼笑，o.brow 眉毛颜色，o.blush 腮红，o.lash 睫毛 */
function face(m, skin, o = {}) {
  m.on(HEAD); m.ball(0, 13, 0, 14.4, 13.4, 13.8, skin, { e: 0.9, seg: 18, ring: 12 }); if (o.ears !== false) for (const s of [-1, 1]) m.ball(s * 14.2, 11, -0.5, 2.2, 3.4, 2.8, skin, { seg: 8, ring: 6 });
  const E = (s, y, a, k = 1.02) => { const t = s * a; return [sin(t) * 14.4 * k, y, cos(t) * 13.8 * k, t]; };
  for (const s of [-1, 1]) {
    const [x, y, z, t] = E(s, 11.2, 0.42);
    if (o.shut) { m.horn([[...E(s, 10.4, 0.62)].slice(0, 3), [...E(s, 12.9, 0.42, 1.05)].slice(0, 3), [...E(s, 10.4, 0.2)].slice(0, 3)], [0.5, 1, 0.5], "#4a2c1c", { line: 0, seg: 5 }); }
    else {
      const rot = [-0.08, t, 0]; m.ball(x, y, z, 3, 4.3, 0.9, o.white || "#ffffff", { rot, seg: 10, ring: 6, line: 0, emit: 0.25 }); const [a, b, c] = E(s, 11, 0.385, 1.045); m.ball(a, b, c, 2.15, 3.5, 0.8, o.eye || "#2a2136", { rot: [-0.08, s * 0.385, 0], seg: 10, ring: 6, line: 0 });
      const [d, e, f] = E(s, 12.9, 0.385 - s * 0.05, 1.09); m.ball(d, e, f, 0.95, 1.2, 0.4, "#ffffff", { seg: 6, ring: 4, line: 0, emit: 1 }); if (o.lash) m.horn([E(s, 13.6, 0.66, 1.02).slice(0, 3), E(s, 15.8, 0.44, 1.05).slice(0, 3), E(s, 15.1, 0.2, 1.05).slice(0, 3)], [1.1, 1, 0.4], o.lash, { line: 0, seg: 5 });
    }
    if (o.brow) { const p = E(s, o.browY || 17.4, 0.6, 1.02), q = E(s, (o.browY || 17.4) - (o.mad || 0), 0.22, 1.04); m.tube(p.slice(0, 3), q.slice(0, 3), 1, 1.15, o.brow, { line: 0, seg: 5 }); }
    if (o.blush) { const [a, b, c] = E(s, 6.6, 0.66, 1.0); m.ball(a, b, c, 2.5, 1.5, 0.6, o.blush, { rot: [0, s * 0.66, 0], seg: 8, ring: 4, line: 0 }); }
  }
  if (o.mouth !== false) { const w = o.smile || 0.15, y = 5.3, u = o.up || 0.8; m.horn([-1, -0.55, 0, 0.55, 1].map((k) => { const t = k * w, r = Math.sqrt(1 - ((y - 13) / 13.4) ** 2); return [sin(t) * 14.4 * r * 1.035, y + u * k * k, cos(t) * 13.8 * r * 1.05]; }), [0.3, 0.55, 0.62, 0.55, 0.3], o.mouth || "#8a4638", { line: 0, seg: 6, step: 2, up: [0, 0, 1] }); }
}
/* 贴着头的一层头发。line(θ)：从头顶往下盖到多少弧度，θ = 0 是脸那边 */
function cap(m, c, line, o = {}) {
  const k = o.k || 1, X = 15.4 * k, Y = 14.7 * k, Z = 14.9 * k, r = o.rows || 7, y0 = o.y ?? 13; m.on(o.bone ?? HEAD);
  m.grid(o.seg || 24, r + 1, (u, v) => { const t = u * TAU, j = v * (r + 1), f = Math.min(1, j / r), p = f * line(t), s = (j > r ? 0.86 : 1) + (o.bump ? o.bump(t, f) : 0); return [sin(t) * sin(p) * X * s, y0 + cos(p) * Y * s, cos(t) * sin(p) * Z * s]; }, c, { wrap: true, flip: true, ...o });
}
/* 头皮上的一点：θ 往哪边，p 从头顶往下多少弧度，k 离头皮多远 */
const scalp = (t, p, k = 1) => [sin(t) * sin(p) * 15 * k, 13 + cos(p) * 14.3 * k, cos(t) * sin(p) * 14.5 * k];
/* 一缕头发：从头皮上长出来，朝 (θ, p) 的方向伸出 len，末端再弯 bend（往下为正） */
function tuft(m, c, t, p, len, w, bend = 0, o = {}) { const a = scalp(t, p, 0.86), b = scalp(t + (o.sw || 0) * 0.4, p, 1 + len / 30), d = scalp(t + (o.sw || 0), p + bend, 1 + len / 14.5); m.on(o.bone ?? HEAD, null, o.b2 || 0, o.wf || null); m.horn([a, b, d], [w, w * 0.82, 0.25], c, { flat: o.flat || 0.62, up: [a[0], a[1] - 13, a[2]], seg: 6, ...o }); }

/* 两条胳膊：肩到肘、肘到手 */
function arms(m, c1, c2, hand, o = {}) {
  for (const s of [-1, 1]) {
    if (o.only && o.only !== s) continue; const A = s < 0 ? UR : UL, B = s < 0 ? FR : FL, r0 = o.r0 || 3.9, r1 = o.r1 || 3.3, r2 = o.r2 || 3.1;
    m.on(A).tube([0, 0, 0], [0, ARM, 0], r0, r1, c1, { seg: 9 }); m.on(B).tube([0, 0, 0], [0, ARM - 1.6, 0], r1, r2, c2, { seg: 9 });
    if (o.cuff) m.lathe([[r2 + 0.2, ARM - 4.4], [r2 + 1.3, ARM - 3.6], [r2 + 1.5, ARM - 1], [r2 + 0.2, ARM - 0.4]], o.cuff, { seg: 10 });
    m.ball(0, ARM + 0.7, 0, 3.5, 3.6, 3.5, hand, { seg: 9, ring: 7 });
  }
}
/* 两条腿和鞋 */
function legs(m, pants, boot, o = {}) {
  for (const s of [-1, 1]) {
    m.on(s < 0 ? LR : LL).tube([0, 0, 0], [0, LEG, 0], o.r0 || 4.4, o.r1 || 3.7, pants, { seg: 9 });
    m.on(s < 0 ? BR : BL).lathe([[3.6, -1.5], [4.3, 0], [o.top || 4.5, o.shaft ?? 4], [3.4, (o.shaft ?? 4) + 0.8]], boot, { seg: 10 }).ball(0, -1.5, 2.6, o.w || 4.3, o.h || 2.9, o.l || 6.8, boot, { e: 0.8, seg: 12, ring: 7 }); if (o.sole) m.ball(0, -3.4, 2.6, (o.w || 4.3) + 0.4, 1, (o.l || 6.8) + 0.3, o.sole, { e: 0.6, seg: 12, ring: 4 });
  }
}
/* 上身。P 是侧面轮廓 */
const TORSO = [[7.6, -2], [9.2, 1], [10, 7], [10.2, 12], [8, 15.8], [4.6, 17.4], [0, 17.6]];
function torso(m, c, o = {}) { m.on(CHEST).lathe(o.P || TORSO, c, { sx: o.sx || 1.04, sz: o.sz || 0.8, seg: 16, ...o }); }
const belt = (m, y, r, h, c, o = {}) => m.lathe([[r - 1.2, y - h], [r, y - h * 0.8], [r, y + h * 0.8], [r - 1.2, y + h]], c, { sx: 1.04, sz: 0.82, seg: 16, ...o });
/* 裙子、袍子下摆：从腰 (HIP 往上 2) 到 -y1，底下多宽。跟着腿晃 */
function skirt(m, c, y1, r1, o = {}) {
  const r0 = o.r0 || 9, n = o.rows || 6, R = [[r1 - 1.8, -y1 + 1.6], [r1 - 0.4, -y1 - 0.2]]; for (let i = 0; i <= n; i++) { const k = i / n; R.push([lerp(r1, r0, Math.pow(k, o.pow || 0.8)), lerp(-y1 + 0.6, 3.5, k)]); }
  m.on(HIP, null, SK, (x, y) => (3 - y) / (y1 + 3)); m.lathe(R, c, { sx: 1.04, sz: 0.88, seg: o.seg || 20, ...o }); m.on(HIP);
}
/* 披风：挂在肩后，长 len，上下多宽；edge(u) 让下边长短不齐 */
function cape(m, c, len, w0, w1, o = {}) {
  const at = (u, v) => { const x = (u - 0.5) * 2, W = lerp(w0, w1, Math.pow(v, 0.7)), e = o.edge ? o.edge(u) * v * v : 0; return [x * W * (1 - 0.12 * x * x), -v * len + e, -(1 - x * x) * (3 + 3 * v) + (o.wrap ?? 5) * x * x * (1 - v * 0.6) + (o.fold ?? 1.1) * sin(u * 15) * v]; };
  m.on(CA, null, CB, (x, y) => (-y / len - 0.25) / 0.75); m.sheet((u, v) => at(1 - u, v), o.nu || 14, o.nv || 7, c, { back: o.back, thick: o.thick || 1.3 }); m.on(CHEST);
}
/* 用一块块布拼起来的转面（百衲衣） */
function patchwork(m, R, cols, pal, o = {}) {
  const n = R.length - 1, at = (u, v) => { const x = clamp(v, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), k = x - i; return [lerp(R[i][0], R[i + 1][0], k), lerp(R[i][1], R[i + 1][1], k)]; }, sx = o.sx || 1.04, sz = o.sz || 0.86, rows = o.rows || 4;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const u0 = i / cols, v0 = j / rows, c = pal[(i * 5 + j * 3 + ((i * j) % 3)) % pal.length], f = (u, v) => { const t = (u0 + u / cols) * TAU, [r, y] = at(0, v0 + v / rows); return [sin(t) * r * sx, y, cos(t) * r * sz]; }, nf = (u, v) => { const t = (u0 + u / cols) * TAU, a = at(0, v0 + v / rows - 0.02), b = at(0, v0 + v / rows + 0.02), dy = b[1] - a[1], dr = b[0] - a[0], l = Math.hypot(dy, dr) || 1; return [sin(t) * dy / l, -dr / l, cos(t) * dy / l]; }; m.grid(3, 2, f, c, o, nf);
    if (o.stitch && (i + j) % 2 === 0) for (const v of [0.3, 0.7]) { const p = f(0, v), q = nf(0, v); m.ball(p[0] + q[0] * 0.3, p[1], p[2] + q[2] * 0.3, 1.3, 0.4, 1.3, o.stitch, { rot: [0, u0 * TAU, 0], line: 0, seg: 6, ring: 4 }); } }
}
const star = (r0, r1, n) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + Math.PI / 2, r = i % 2 ? r1 : r0; return [cos(a) * r, sin(a) * r]; });
const disc = (r, n = 14) => Array.from({ length: n }, (_, i) => [cos(i * TAU / n) * r, sin(i * TAU / n) * r]);

/* ================= 十五个人 =================
   每段：make(m, C) 拼样子（C 是颜色，皮肤只换颜色和多出来的东西）；hold 平时怎么拿武器；gait 怎么走路 */
export const MEN = {};
const man = (id, o) => { MEN[id] = o; };

/* 乐尼：乱糟糟的浅发、深色外套、黄领巾、斜挎包，一把宽大的阔剑 */
man("lenie", {
  C: { skin: "#f0d2ac", hair: "#d5cdbf", hair2: "#a59b8c", coat: "#565075", coat2: "#3d3858", scarf: "#f7b53c", strap: "#8a5a34", bag: "#a4703f", pants: "#35304a", boot: "#7a5236", blade: "#f6efdc", core: "#ffd06a", guard: "#e0a93f", gem: "#4aa8ff", eye: "#3a2c3c" },
  make(m, C) {
    legs(m, C.pants, C.boot, { sole: tone(C.boot, 0.6) }); torso(m, C.coat); skirt(m, (u, v) => mix(C.coat2, C.coat, v), 8, 13, { wave: (t) => 0.9 * sin(t * 6) }); arms(m, C.coat, C.coat, C.skin, { cuff: C.coat2, r0: 4.2, r1: 3.7 });
    m.on(CHEST).lathe([[5, 12.5], [8.6, 13], [9.2, 15], [7.2, 17], [4.4, 17.6]], C.scarf, { sx: 1.02, sz: 0.92 }); m.horn([[2, 14.5, 7.4], [3.5, 10, 9.6], [2.4, 5, 9.2]], [2.6, 2.8, 0.8], C.scarf, { flat: 0.45, up: [0, 0, 1] }); m.horn([[8.6, 15.5, 1], [2, 9, 9], [-8.6, 1.4, 5.4]], [1.5, 1.5, 1.5], C.strap, { flat: 0.5, up: [0, 0, 1], seg: 5 }); belt(m, 0, 10.2, 1.6, C.strap);
    m.box(-11.4, -3, 1.4, 2.7, 4.6, 4.6, C.bag); m.box(-13.2, -1.2, 1.4, 1.4, 2.6, 4.9, C.strap); m.box(-14.4, -2.6, 1.4, 0.8, 1.3, 1.3, C.core);
    cape(m, C.coat2, 21, 7, 11, { edge: (u) => 4 * abs(sin(u * 9.4)), back: tone(C.coat2, 0.8) });
    face(m, C.skin, { eye: C.eye, brow: C.hair2, mad: 1.2 }); cap(m, C.hair, (t) => 1.62 + 0.32 * -cos(t) + 0.12 * cos(t * 3), { bump: (t, f) => 0.03 * sin(t * 7) * f });
    for (const [t, p, l, w, b] of [[0, 0.1, 9, 6, 0.2], [0.75, 0.5, 9.5, 5.8, 0.1], [-0.75, 0.5, 9.5, 5.8, 0.1], [1.65, 0.85, 9.5, 5.6, 0.16], [-1.65, 0.85, 9.5, 5.6, 0.16], [2.5, 0.75, 10, 6, 0.2], [-2.5, 0.75, 10, 6, 0.2], [Math.PI, 1.25, 8.5, 6, 0.25], [2.4, 1.5, 7, 5, 0.2], [-2.4, 1.5, 7, 5, 0.2], [Math.PI, 0.45, 10, 6, 0.1]]) tuft(m, C.hair, t, p, l, w, b);
    for (const [t, p, l, w, b] of [[0.32, 0.98, 4.5, 4.2, 0.3], [-0.2, 0.95, 5, 4.4, 0.34], [-0.75, 1.05, 4.5, 4, 0.3], [0.85, 1.1, 4.4, 3.8, 0.3]]) tuft(m, C.hair, t, p, l, w, b);
    m.on(WR); m.tube([0, -5, 0], [0, 4, 0], 1.6, 1.6, C.strap, { seg: 7 }); m.ball(0, -6, 0, 2.2, 2.2, 2.2, C.guard, { seg: 8, ring: 6 }); m.slab([[-8.5, 3.6], [-7.5, 6.6], [0, 7.6], [7.5, 6.6], [8.5, 3.6], [0, 4.4]], 4, C.guard, { gloss: 0.6 }); m.ball(0, 5.4, 0, 2.3, 2.3, 2.7, C.gem, { gloss: 1, seg: 9, ring: 6, emit: 0.4 });
    m.slab([[-3.8, 6.6], [3.8, 6.6], [4.7, 33], [0, 42], [-4.7, 33]], 2.6, C.blade, { bevel: 1.1, edge: tone(C.blade, 0.9), gloss: 0.7 }); m.slab([[-0.9, 7], [0.9, 7], [0.9, 32], [0, 35], [-0.9, 32]], 3.2, C.core, { bevel: 0.3, line: 0, emit: 0.6 });
  },
  hold: { R: [-13.5, 19, 9], a: [0.5, 0.75, 0.5], L: [14, 21, 4] }, run: { R: [-14, 19, 2], a: [2.6, 0.35, 0.4], ln: 0.24 }, gait: { len: 11, up: 6, f: 1, twist: 0.2 }
});

/* 未结：束起的白发、蓝长衣、浅蓝披肩，一把细剑 */
man("weijie", {
  C: { skin: "#f6dcbd", hair: "#f3ecdb", hair2: "#cdbfa0", robe: "#3a72bd", robe2: "#264f8a", trim: "#d9ecff", cape: "#b7d3f2", cape2: "#8fb3de", belt: "#eef3fa", boot: "#2c3a5c", blade: "#eef5ff", guard: "#c9d6ea", clip: "#5a9bf0", eye: "#2c5a9a" },
  make(m, C) {
    legs(m, C.robe2, C.boot, { shaft: 5, sole: "#1a2238" }); torso(m, C.robe); skirt(m, (u, v) => (abs(u - 0.5) > 0.46 ? C.trim : mix(C.robe2, C.robe, v)), 12.6, 13.4, { seg: 24, wave: (t) => 0.6 * sin(t * 5) }); arms(m, C.robe, C.robe, C.skin, { cuff: C.trim });
    m.on(CHEST); belt(m, 0.6, 10.3, 1.7, C.belt); m.box(0, 0.6, 8.7, 2.4, 2.2, 1, "#ffffff", { gloss: 0.6 }); m.slab([[-1.4, 2], [1.4, 2], [1.4, 13], [-1.4, 13]], 1.2, C.trim, { m: Aff.make(0, 0, 8.4), line: 0 });
    m.lathe([[6, 12], [9.8, 12.2], [10.4, 14.4], [7.6, 17], [4.6, 18]], C.trim, { sx: 1.04, sz: 0.92 }); cape(m, (u, v) => mix(C.cape, C.cape2, v), 27, 8, 13, { back: C.cape2, edge: (u) => 3 * sin(u * 3.1) });
    face(m, C.skin, { eye: C.eye, brow: C.hair2 }); cap(m, C.hair, (t) => 1.5 - 0.62 * Math.max(0, cos(t)) ** 2 + 0.5 * Math.max(0, -cos(t)) + 0.1 * cos(t * 2 + 0.6)); for (const [t, w, q, e] of [[-0.62, 4.6, -0.12, 1.36], [-0.2, 5, -0.2, 1.2], [0.24, 5, 0.22, 1.22], [0.66, 4.6, 0.14, 1.38]]) m.on(HEAD).horn([scalp(t * 0.5, 0.5, 1.02), scalp(t + q * 0.5, 0.95, 1.12), scalp(t + q, e, 1.08)], [w * 0.8, w, 0.6], C.hair, { flat: 0.5, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 7 }); for (const s of [-1, 1]) { m.on(HEAD).horn([[s * 13.4, 16, 6], [s * 15, 8, 6.4], [s * 13, -2, 5]], [3.2, 2.7, 0.4], C.hair, { flat: 0.6, up: [s, 0, 0.4] }); }
    m.on(HEAD).box(-12.6, 19, 7.4, 1.8, 2.6, 2.4, C.clip, { rot: [0, -1, 0], gloss: 0.7 }); m.ball(0, 15, -14.6, 3.6, 3, 2.4, C.clip, { seg: 9, ring: 6 });
    m.on(HA, null, HB, (x, y) => -y / 24 - 0.15); m.horn([[0, 1, 0], [0, -6, -3], [0, -15, -2.6], [0, -25, 0]], [3.4, 5.2, 4.2, 0.6], (u, v) => mix(C.hair, C.hair2, v * 0.8), { flat: 0.72, up: [0, 0, 1], seg: 9 });
    m.on(WR); m.tube([0, -4.4, 0], [0, 3.6, 0], 1.3, 1.3, C.robe2, { seg: 7 }); m.ball(0, -5.2, 0, 1.8, 1.8, 1.8, C.guard, { seg: 7, ring: 5 }); m.lathe([[1.2, 3.2], [4.6, 4], [5.4, 5.4], [3, 6], [0, 6.2]], C.guard, { seg: 12, gloss: 0.9 }); m.horn([[4.6, 4.6, 0], [6, 0, 0], [1.2, -4.6, 0]], [0.8, 0.8, 0.8], C.guard, { seg: 5 }); m.lathe([[1.35, 5.5], [1.15, 26], [0.75, 42], [0, 47]], C.blade, { seg: 6, gloss: 1, sz: 0.75, emit: 0.15 });
  },
  hold: { R: [-10, 25, 14], a: [0.12, 0.25, 0], L: [13, 24, -7], tw: -0.32 }, run: { R: [-12, 24, 8], a: [0.25, 0.1, 0], L: [13, 21, -5], ln: 0.2 }, gait: { len: 12, up: 5, f: 1.02, twist: 0.12 }, tail: [0, 14, -15]
});

/* 塞连斯：全罩铁盔带红缨、板甲、破披风，双手重剑 */
man("selians", {
  C: { steel: "#b4bccb", steel2: "#7f8799", dark: "#4b5163", trim: "#e0b04a", cape: "#b5313d", cape2: "#7e1f2d", plume: "#e2394a", slit: "#14141e", blade: "#f0f3f9", grip: "#6a4430" },
  make(m, C) {
    legs(m, C.steel2, C.dark, { r0: 5, r1: 4.6, w: 5, l: 7.4, top: 5.2 }); for (const [b] of [[LR], [LL]]) m.on(b).ball(0, 5.6, 3, 3.4, 3.6, 2.6, C.steel, { seg: 9, ring: 6, gloss: 0.6 });
    torso(m, C.steel2, { P: [[8.6, -2], [10.4, 1], [11.6, 7], [12, 12.5], [9, 16.6], [5, 18], [0, 18]] }); m.on(CHEST).ball(0, 8.6, 3.4, 10.6, 7.6, 7.4, C.steel, { e: 0.8, gloss: 0.7, seg: 14, ring: 8 }); m.slab([[-1, -2], [1, -2], [1.2, 13], [-1.2, 13]], 1.4, C.trim, { m: Aff.make(0, 1.6, 10.6), line: 0 }); belt(m, -0.8, 11, 1.8, C.dark); m.box(0, -0.8, 9.6, 2.6, 2.5, 1.2, C.trim, { gloss: 0.7 });
    skirt(m, (u, v) => (v < 0.4 ? C.steel : C.dark), 5.5, 12.6, { rows: 4, gloss: 0.4 }); arms(m, C.dark, C.steel, C.steel2, { r0: 4.5, r1: 4.1, r2: 4, cuff: C.steel2, gloss: 0.5 }); for (const b of [UR, UL]) m.on(b).ball(0, 0.6, 0, 6.6, 5.2, 6.6, C.steel, { e: 0.85, gloss: 0.8, seg: 12, ring: 7 }).lathe([[6.4, 2.6], [7, 3.4], [6.6, 4.4], [5, 4.4]], C.trim, { seg: 12, gloss: 0.6 });
    cape(m, (u, v) => mix(C.cape, C.cape2, v), 28, 9, 13.5, { back: C.cape2, edge: (u) => 6 * abs(sin(u * 12.5)) + 2 * sin(u * 31) });
    m.on(HEAD).lathe([[9.4, -1], [13.4, 1.4], [14.8, 7], [15, 14], [14, 20], [10.6, 25.2], [5.6, 28], [0, 28.8]], C.steel, { gloss: 0.85, seg: 20 }); m.lathe([[14.4, 0.6], [15.6, 1.4], [15.5, 3.4], [14.6, 4]], C.steel2, { seg: 20 }); m.lathe([[15.2, 11], [16, 11.4], [16, 15.8], [15.2, 16.2]], C.slit, { half: [-0.86, 0.86], seg: 12, line: 0 }); m.lathe([[15.2, 16.4], [16.4, 16.8], [16.2, 18.6], [15, 19]], C.trim, { seg: 20, gloss: 0.7 });
    for (const x of [-0.24, 0, 0.24]) m.slab([[-0.6, 3], [0.6, 3], [0.6, 9], [-0.6, 9]], 1, C.slit, { m: Aff.mul(Aff.make(0, 0, 0, 0, x), Aff.make(0, 0, 15.2)), line: 0 }); m.slab([[-1, 0], [1, 0], [0.8, 12], [-0.8, 12]], 2, C.trim, { m: Aff.make(0, 17, 13.4, -0.62), line: 0.6 });
    m.on(HEAD, null, TOP, (x, y) => (y - 27) / 8); for (const [z, h, l] of [[1, 9, 11], [-1.5, 11, 14], [-4, 9, 17]]) m.horn([[0, 26, z], [0, 28 + h, z - 3], [0, 27 + h, z - l * 0.75], [0, 19 + h * 0.6, z - l - 3]], [1.6, 3.2, 3, 0.4], C.plume, { flat: 0.7, up: [0, 1, 0.3] });
    m.on(WR); m.tube([0, -10, 0], [0, 6, 0], 1.9, 1.9, C.grip, { seg: 8 }); m.ball(0, -11.4, 0, 3, 3, 3, C.trim, { seg: 9, ring: 6, gloss: 0.7 }); m.slab([[-12, 6.4], [-12, 9.6], [0, 11], [12, 9.6], [12, 6.4], [0, 5.6]], 4.4, C.trim, { gloss: 0.7 }); m.slab([[-5, 10], [5, 10], [5.6, 46], [0, 57], [-5.6, 46]], 3.2, C.blade, { bevel: 1.4, edge: tone(C.blade, 0.86), gloss: 0.9 }); m.slab([[-1, 12], [1, 12], [0.8, 40], [-0.8, 40]], 3.8, C.steel2, { bevel: 0.3, line: 0 });
  },
  hold: { R: [-12, 27, 7], a: [2.75, 0.7, 1.2], L: [6, 22, 11], ln: 0.03 }, run: { R: [-12, 27, 6], a: [2.8, 0.55, 1.2], L: [12, 20, 4], ln: 0.16 }, gait: { len: 9.5, up: 4.5, f: 0.78, twist: 0.14, sway: 0.07, stomp: 1.6 }
});

/* 西蒙：往后吹的棕发、绿兜帽披风、背着红羽箭袋，一张木弓 */
const bow = (m, C, h = 21, big = 1) => {
  m.on(WL); m.horn([[0, h, -9], [0, h * 0.8, -5.4], [0, h * 0.42, 0.6], [0, 0, 1.8 * big], [0, -h * 0.42, 0.6], [0, -h * 0.8, -5.4], [0, -h, -9]], [0.7, 1.3, 1.9, 2.1, 1.9, 1.3, 0.7].map((v) => v * big), C.bow, { up: [1, 0, 0], flat: 0.8, gloss: C.bowGloss || 0.1 }); m.tube([0, -3, 1.6 * big], [0, 3, 1.6 * big], 2.5 * big, 2.5 * big, C.wrap, { seg: 8 }); for (const s of [-1, 1]) m.ball(0, s * h, -9.2, 1.4, 1.4, 1.4, C.tip || C.wrap, { seg: 7, ring: 5 });
  for (const s of [-1, 1]) { m.on(WL, null, X1, (x, y) => (abs(y) < 1.2 ? 1 : 0)); m.tube([0, s * h, -9], [0, 0, -9], 0.36, 0.36, C.string || "#f4ecd8", { seg: 4, line: 0, cap: 0 }); }
  m.on(X2); m.tube([0, 0, 0], [0, 0, 26], 0.7, 0.7, C.shaft || "#c9a673", { seg: 5 }); m.lathe([[0, -1], [2.1, 0], [0, 6]], C.head || "#e8edf4", { m: Aff.make(0, 0, 25, Math.PI / 2), seg: 6, gloss: 0.8 }); for (const r of [0, 1.57, 3.14, 4.71]) m.slab([[0, 0], [2.6, -2], [2.6, 5], [0, 7]], 0.6, C.fletch, { m: Aff.make(0, 0, 0.5, Math.PI / 2, 0, r), line: 0.6 });
};
/* 拉弓：手拉到哪弦就跟到哪；箭搭在弦上 */
const bowExtra = (f, q) => { const a = q.s.act, k = f.pull || 0, g = Aff.mul(q.wl, Aff.make(0, 0, -11 * k)); q.world(X1, g); if (k > 0.05) q.world(X2, Aff.mul(q.wl, Aff.make(0, 0, -9 - 11 * k, 0, 0, 0, a.big ? 1.35 : 1))); else put(f.B, X2, HIDE); put(f.B, X3, HIDE); };
man("ximeng", {
  C: { skin: "#eccfa6", hair: "#6b452c", hair2: "#4a2e1d", cloak: "#4a7a45", cloak2: "#33582f", tunic: "#8aa04a", tunic2: "#6d8236", belt: "#8a5530", pants: "#5a4632", boot: "#6e4526", bow: "#9a6232", wrap: "#5c3a20", fletch: "#e2543f", quiver: "#8a5530", eye: "#3a2a1c", patch: "#d98a5a", trim: "#e8d06a" },
  make(m, C, S) {
    legs(m, C.pants, C.boot, { shaft: 6, sole: tone(C.boot, 0.6) }); torso(m, C.tunic); skirt(m, (u, v) => mix(C.tunic2, C.tunic, v), 7.4, 12.6, { wave: (t) => 0.7 * sin(t * 5) }); arms(m, S.robe ? C.cloak : C.tunic, S.robe ? C.cloak : C.belt, C.skin, { cuff: C.wrap }); m.on(CHEST); belt(m, 0.4, 10.2, 1.7, C.belt); m.box(0, 0.4, 8.6, 2.2, 2.1, 1, C.trim, { gloss: 0.7 }); m.horn([[-8.6, 15.5, 1], [-2, 9, 8.8], [8.6, 2, 5]], [1.4, 1.4, 1.4], C.belt, { flat: 0.5, up: [0, 0, 1], seg: 5 }); if (!S.robe) m.slab([[-2.8, -2.4], [2.8, -2.6], [2.4, 2.8], [-2.6, 2.4]], 1, C.patch, { m: Aff.make(5.4, -4.4, 9.4, -0.16, 0.42, 0.2), line: 0.5 });
    m.lathe([[6.4, 11.6], [10.6, 12], [11.2, 14.4], [8.6, 17.4], [5, 18.6]], C.cloak, { sx: 1.04, sz: 0.98 }); m.ball(0, 15.6, -8.4, 7.6, 5, 4.6, C.cloak, { e: 0.9, seg: 12, ring: 8 }); m.ball(0, 13.6, 9.6, 1.9, 1.9, 1.2, C.trim, { gloss: 0.8, seg: 8, ring: 5 }); cape(m, (u, v) => mix(C.cloak, C.cloak2, v), S.robe ? 30 : 25, 8.6, S.robe ? 15 : 12.5, { back: C.cloak2, edge: (u) => (S.robe ? 0 : 3 * abs(sin(u * 8))) });
    if (!S.robe || S.quiver !== 0) { m.on(CHEST, Aff.make(-3, 8, -10.6, 0.16, 0, 0.42)); m.lathe([[0, -10], [3.4, -10], [4, -4], [4.3, 7], [3.4, 7.6]], C.quiver, { seg: 10 }); m.lathe([[4.2, 4.6], [4.8, 5], [4.8, 7], [4.2, 7.4]], C.trim, { seg: 10 }); for (const [x, z, h] of [[-1.7, 0, 15], [1.6, 0.6, 16], [0, -1.6, 14], [0.4, 1.8, 13.4]]) { m.tube([x, 5, z], [x * 1.2, h - 2, z * 1.2], 0.6, 0.6, "#d9c09a", { seg: 5, line: 0.5 }); m.box(x * 1.2, h, z * 1.2, 1.7, 2.8, 0.7, C.fletch); m.box(x * 1.2, h, z * 1.2, 0.7, 2.8, 1.7, C.fletch); } m.on(CHEST); }
    face(m, C.skin, { eye: C.eye, brow: C.hair2 }); cap(m, C.hair, (t) => 1.72 - 0.66 * Math.max(0, cos(t)) + 0.36 * Math.max(0, -cos(t)), { k: 1.03, bump: (t, f) => 0.035 * sin(t * 5 + f * 5) * f });
    for (const [t, p, e, l, w] of [[0.15, 0.55, -0.55, 6, 6.4], [-0.5, 0.6, -0.5, 6.5, 6], [0.8, 0.6, -0.45, 6, 6], [Math.PI - 0.4, 0.35, 0.7, 6, 7], [Math.PI + 0.5, 0.4, 0.7, 6.4, 7], [1.7, 0.75, 0.42, 6.4, 6], [-1.7, 0.75, 0.42, 6.4, 6], [2.5, 1.0, 0.5, 6, 6], [-2.5, 1.0, 0.5, 6, 6], [Math.PI, 1.35, 0.42, 5.6, 6]]) { const a = scalp(t, p, 0.9), b = scalp(t, p + e * 0.5, 1.2), d = scalp(t + (abs(t) < 1 ? 0.35 : 0.1), p + e, 1 + l / 15); m.horn([a, b, d], [w * 0.9, w * 0.85, 0.3], C.hair, { flat: 0.6, up: [a[0], a[1] - 13, a[2]], seg: 6 }); }
    for (const [t, q, e, w] of [[-0.55, -0.34, 1.34, 4], [-0.12, -0.24, 1.16, 4.4], [0.34, 0.3, 1.2, 4.2], [0.8, 0.22, 1.42, 4], [-1.1, -0.1, 1.62, 4.4], [1.2, 0.12, 1.64, 4.4]]) m.horn([scalp(t * 0.6, 0.55, 1.03), scalp(t + q * 0.4, 0.95, 1.16), scalp(t + q, e, 1.1)], [w * 0.8, w, 0.4], C.hair, { flat: 0.5, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 6 });
    if (S.crown) crown(m, C.trim, C.gem || "#ff5a4a", 24, 9.4, 7); bow(m, C, S.robe ? 25 : 23, S.robe ? 1.3 : 1.2);
  },
  extra: bowExtra,
  hold: { L: [12, 21, 10], b: [-1.1, 0.5, 1.57], R: [-13, 18, 5], tw: 0.1 }, run: { L: [14, 21, 5], b: [-0.7, 0.35, 1.57], ln: 0.2 }, follow: false, archer: 1, gait: { len: 11.5, up: 6, f: 1.04, twist: 0.18 },
  skins: { king: { robe: 1, crown: 1, C: { cloak: "#c0392f", cloak2: "#8a241f", tunic: "#f4e6c0", tunic2: "#e2c98a", bow: "#f2c14a", wrap: "#a8322a", bowGloss: 0.9, tip: "#fff2c0", trim: "#ffd35a", shaft: "#ffe9a0", head: "#fff6d0", fletch: "#ff6a4a", quiver: "#a8322a", belt: "#a8772e" } } }
});
/* 王冠：半径 r，尖尖 n 个 */
function crown(m, c, gem, y, r, n, o = {}) { m.on(HEAD); const h = o.h || 6; m.lathe([[r - 1.2, y - 2.6], [r, y - 2.4], [r + 0.3, y], [r - 1, y + 0.2]], c, { seg: 18, gloss: 0.9 }); for (let i = 0; i < n; i++) { const t = i * TAU / n, x = sin(t), z = cos(t), w = r * Math.PI / n * 1.04; m.slab([[-w, -0.8], [w, -0.8], [w * 0.5, h * 0.55], [0, h], [-w * 0.5, h * 0.55]], 1.6, c, { m: Aff.make(x * (r + 0.1), y, z * (r + 0.1), 0.14, t), gloss: 0.9 }); m.ball(x * (r + 1.1), y + h + 0.4, z * (r + 1.1), 1.1, 1.1, 1.1, c, { seg: 6, ring: 5, gloss: 0.9 }); } m.ball(0, y - 0.2, r + 0.9, 2, 2.3, 1, gem, { gloss: 1, seg: 8, ring: 6, emit: 0.35 }); }

/* 闲材：高马尾系橙色发带、紫色两层裙，两把短刀 */
man("xiancai", {
  C: { skin: "#fbe0c4", hair: "#4a3a86", hair2: "#2f2560", ribbon: "#ff9440", dress: "#7a5596", dress2: "#5b3d78", hem: "#d3b0f0", belt: "#e8803a", sock: "#4a3462", boot: "#3a2a4e", blade: "#eef2fa", grip: "#b98a3a", eye: "#e8752a", paper: "#f6ecd0", cape: "#4d3569" },
  make(m, C) {
    legs(m, C.sock, C.boot, { r0: 3.9, r1: 3.2, w: 3.9, shaft: 5, top: 4.1 }); torso(m, C.dress, { P: [[7, -2], [8, 1], [8.9, 7], [9.2, 12], [7.4, 15.8], [4.2, 17.4], [0, 17.6]] }); skirt(m, (u, v) => (v < 0.34 ? C.hem : C.dress2), 8.8, 14.4, { r0: 8.4, wave: (t, v) => (1 - v) * 1.6 * sin(t * 9), rows: 6 }); skirt(m, (u, v) => (v < 0.28 ? C.belt : C.dress), 4.4, 12.6, { r0: 8.8, wave: (t, v) => (1 - v) * 1.2 * sin(t * 7), rows: 5 });
    arms(m, C.dress, C.dress2, C.skin, { r0: 3.6, r1: 3.1, r2: 2.8, cuff: C.belt }); m.on(CHEST); belt(m, 0.6, 9.2, 1.9, C.belt); m.lathe([[5, 12.4], [9, 12.6], [9.4, 14.6], [6.8, 17], [4.2, 17.8]], C.cape, { sx: 1.04, sz: 0.94 }); m.slab([[-3, 0], [3, 0], [3, 8.4], [-3, 8.4]], 0.9, C.paper, { m: Aff.make(9.4, -8.4, 5.4, -0.1, 0.9, 0.16), line: 0.7 }); for (const y of [2, 4, 6]) m.box(10.2, -8 + y, 5.9, 1.9, 0.35, 0.3, "#a08a60", { m: null, rot: [0, 0.9, 0], line: 0 });
    cape(m, (u, v) => mix(C.cape, C.hair2, v), 15, 7.6, 10.5, { edge: (u) => 3 * abs(sin(u * 11)) });
    face(m, C.skin, { eye: C.eye, lash: "#2a1d40", brow: C.hair2, blush: "#ff9d94", smile: 0.1, mouth: "#c2584e" }); cap(m, C.hair, (t) => 1.62 - 0.6 * Math.max(0, cos(t)) + 0.3 * Math.max(0, -cos(t)), { k: 1.03 });
    for (const [t, q, e, w] of [[-0.72, -0.16, 1.5, 4.2], [-0.32, -0.12, 1.3, 4.6], [0.08, 0.06, 1.24, 4.6], [0.48, 0.14, 1.34, 4.6], [0.86, 0.12, 1.56, 4.2]]) m.on(HEAD).horn([scalp(t * 0.6, 0.5, 1.03), scalp(t + q * 0.4, 0.95, 1.13), scalp(t + q, e, 1.07)], [w * 0.85, w, 0.5], C.hair, { flat: 0.46, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 6 }); for (const s of [-1, 1]) m.horn([[s * 13.6, 17, 5], [s * 15.6, 8, 5.6], [s * 14.4, 0, 5], [s * 12.4, -5, 6]], [3.4, 3, 2, 0.3], C.hair, { flat: 0.55, up: [s, 0, 0.3], seg: 6 });
    m.on(HEAD).ball(0, 24, -9.6, 4.2, 4, 3.8, C.hair, { seg: 10, ring: 7 }); for (const s of [-1, 1]) { m.ball(s * 5.2, 27, -10.4, 4.6, 3.2, 1.9, C.ribbon, { rot: [0.1, s * -0.3, s * 0.5], seg: 10, ring: 7 }); m.horn([[s * 1.4, 25.6, -11], [s * 5, 20, -14], [s * 7.4, 13, -14.4]], [1.6, 1.8, 0.8], C.ribbon, { flat: 0.4, up: [0, 0, 1], seg: 6 }); } m.ball(0, 26.4, -10.6, 2.1, 2.1, 2, C.ribbon, { seg: 8, ring: 6 });
    m.on(HA, null, HB, (x, y) => -y / 26 - 0.12); m.horn([[0, 1, 1], [0, -2, -5], [0, -12, -7.4], [0, -23, -5], [0, -31, -1.5]], [3.4, 5.6, 5.8, 4.2, 0.5], (u, v) => mix(C.hair, C.hair2, v * 0.8), { flat: 0.72, up: [0, 0, 1], seg: 9 }); for (const s of [-1, 1]) m.horn([[s * 1, -1, -3], [s * 4.4, -12, -7], [s * 5, -25, -4.6]], [3, 3.2, 0.4], C.hair, { flat: 0.7, up: [0, 0, 1], seg: 6 });
    for (const b of [WR, WL]) { m.on(b); m.tube([0, -3.6, 0], [0, 3, 0], 1.3, 1.3, C.dress2, { seg: 7 }); m.ball(0, -4.4, 0, 1.7, 1.7, 1.7, C.grip, { seg: 7, ring: 5 }); m.box(0, 3.4, 0, 4, 1.1, 1.7, C.grip, { gloss: 0.6 }); m.slab([[-1.9, 4], [1.9, 4], [2.2, 17], [-0.4, 23], [-1.9, 18]], 1.6, C.blade, { bevel: 0.7, edge: tone(C.blade, 0.86), gloss: 0.9 }); }
  },
  hold: { R: [-13, 21, 9], a: [0.55, 0.2, 0.2], L: [13, 20, 4], b: [2.5, 0.15, 0.2], ln: 0.1, tw: 0.1 }, run: { R: [-13, 20, -7], a: [2.7, 0.05, 0], L: [13, 20, -7], b: [-2.7, 0.05, 0], ln: 0.42 }, gait: { len: 13, up: 5, f: 1.16, twist: 0.08, arm: 0.2 }, tail: [0, 25.5, -13], tailMid: 12, len: 22, sh: 9.6
});

/* 岩心：络腮胡，石头护肩和石头前臂，赭色腰布，一把当锤子使的石剑 */
const rock = (m, x, y, z, a, b, d, c, seed = 0, o = {}) => m.ball(x, y, z, a, b, d, (u, v) => tone(c, 0.9 + 0.16 * abs(sin(u * 40 + v * 17 + seed))), { seg: 7, ring: 5, facet: true, e: 0.72, rot: [seed * 0.7, seed * 1.9, seed * 0.4], ...o });
man("yanxin", {
  C: { skin: "#d9b48c", hair: "#6b5436", hair2: "#4c3a24", vest: "#7a5c3c", vest2: "#57402a", stone: "#c9bda2", stone2: "#a2957a", cloth: "#d9803a", cloth2: "#b0602a", belt: "#e8b85a", pants: "#4f3e2c", eye: "#3a2a1c", crack: "#8a7c60" },
  make(m, C, S) {
    legs(m, C.pants, C.stone2, { r0: 5.6, r1: 5, w: 5.6, h: 3.6, l: 7.6, top: 5.8 }); torso(m, C.vest, { P: [[10, -2], [11.4, 1], [12.6, 7], [13, 12.5], [10, 16.8], [5.4, 18.2], [0, 18.4]], sz: 0.86 }); skirt(m, (u, v) => mix(C.cloth2, C.cloth, v), 6.4, 14, { r0: 11.4, drop: (t, v) => (v < 0.16 ? 2.4 * abs(sin(t * 3)) : 0), sz: 0.94 }); m.on(CHEST); belt(m, 0, 12.2, 2.2, C.belt); rock(m, 0, 0, 11, 3.4, 3.2, 1.8, C.stone, 0.4);
    arms(m, C.skin, C.skin, C.stone, { r0: 5, r1: 4.6, r2: 4.4 }); for (const [b, s] of [[UR, -1], [UL, 1]]) { m.on(b); rock(m, s * 1.4, 0.2, 0, 8.6, 6.4, 8, C.stone, s * 0.6 + 1); rock(m, s * 4, -3.6, -1, 4.6, 4, 4.4, C.stone2, s + 2); } for (const [b, s] of [[FR, -1], [FL, 1]]) { m.on(b); rock(m, 0, 4.6, 0, 5.8, 4.6, 5.8, C.stone, s * 0.3 + 3); rock(m, 0, 9.4, 0.4, 4.6, 4.2, 4.6, C.stone2, s * 0.3 + 5); }
    m.on(CHEST); rock(m, -4.6, 10.4, 9, 5, 4.2, 3, C.stone, 1.3); rock(m, 4.8, 10.2, 9, 5, 4.4, 3, C.stone2, 2.6); rock(m, 0, 12, -9.6, 8.6, 6, 4.4, C.stone2, 0.9); cape(m, C.vest2, 19, 8, 11, { edge: (u) => 4 * abs(sin(u * 8)) });
    face(m, C.skin, { eye: C.eye, brow: C.hair2, mad: 1.6, browY: 16.6, mouth: false }); cap(m, C.hair, (t) => 1.5 - 0.5 * Math.max(0, cos(t)) + 0.4 * Math.max(0, -cos(t)), { k: 1.03, bump: (t, f) => 0.05 * sin(t * 9) * f });
    for (const [t, p, l, w, b] of [[0, 0.3, 8, 6.4, -0.1], [0.8, 0.5, 8, 6, 0], [-0.8, 0.5, 8, 6, 0], [1.7, 0.7, 7.4, 6, 0.1], [-1.7, 0.7, 7.4, 6, 0.1], [2.6, 0.7, 7.6, 6.4, 0.1], [-2.6, 0.7, 7.6, 6.4, 0.1], [Math.PI, 1.2, 6, 6, 0.2]]) tuft(m, C.hair, t, p, l, w, b);
    m.on(HEAD).lathe([[4, -3.4], [9.8, -1.2], [13.4, 2.4], [15, 5.6], [14.9, 7.4]], C.hair, { half: [-1.75, 1.75], seg: 18, sz: 0.98, drop: (t, v) => v * 4.6 * Math.min(1, abs(t) / 1.1) ** 2, wave: (t, v) => 0.7 * sin(t * 9) * (1 - v) }); m.ball(0, 5.8, 14, 5.6, 1.7, 1.7, C.hair2, { seg: 10, ring: 6 }); for (const [x, l] of [[0, 8], [-5, 6.4], [5, 6.4]]) m.horn([[x, 1, 11.4], [x * 0.9, -4, 12.6], [x * 0.6, -l + 1, 10.6]], [4, 3.6, 0.6], C.hair, { flat: 0.7, up: [0, 0, 1], seg: 6 });
    if (S.crown) { crown(m, C.gold || "#ffc83a", "#ff7a2a", 25, 10.4, 6, { h: 8 }); for (const [i, b] of [[0, X1], [1, X2], [2, X3]]) { m.on(b); rock(m, 0, 0, 0, 4.4, 4, 4.2, C.stone, i * 2 + 1); m.ball(0, 0, 0, 3.4, 4.6, 3.4, "#ffb52e", { seg: 6, ring: 4, emit: 0.8, line: 0 }); } }
    m.on(WR); m.tube([0, -7, 0], [0, 7, 0], 2.1, 2.1, C.hair2, { seg: 8 }); rock(m, 0, -8.6, 0, 3.4, 3, 3.4, C.stone2, 0.5); m.slab([[-7.6, 7], [7.6, 7], [8.6, 12], [-8.6, 12]], 7, C.belt, { gloss: 0.3 }); m.slab([[-7.4, 11], [7.4, 11], [9.4, 36], [6, 44], [-7, 42], [-9.6, 34]], 7.4, C.stone, { bevel: 2, edge: C.stone2 }); for (const s of [-1, 1]) { m.horn([[-3, 16, s * 3.8], [1, 23, s * 3.9], [-2, 30, s * 3.9], [2, 37, s * 3.8]], [0.5, 0.8, 0.8, 0.3], C.crack, { line: 0, seg: 5, emit: S.crown ? 1 : 0 }); }
  },
  extra: (f, q) => { if (f.skin !== "sourceKing") { put(f.B, X1, HIDE); put(f.B, X2, HIDE); put(f.B, X3, HIDE); return; } [X1, X2, X3].forEach((b, i) => { const a = q.t * 1.5 + i * TAU / 3; q.world(b, Aff.make(cos(a) * 25, 44 + 3 * sin(q.t * 2 + i * 2), sin(a) * 25, q.t, q.t * 1.3 + i, 0)); }); },
  hold: { R: [-15, 25, 8], a: [2.9, 0.75, 1.4], L: [15, 19, 5], ln: 0.05 }, run: { R: [-15, 25, 7], a: [2.9, 0.62, 1.4], L: [15, 20, 5], ln: 0.18 }, gait: { len: 9, up: 4.5, f: 0.7, twist: 0.18, sway: 0.1, stomp: 1.8 }, size: 1.08, sh: 11.8, len: 44,
  skins: { sourceKing: { crown: 1, C: { stone: "#e2d3a4", stone2: "#b89a58", crack: "#ffb52e", cloth: "#8a2f2a", cloth2: "#6a1f22", belt: "#ffc83a", vest: "#5a4632", vest2: "#8a2f2a", gold: "#ffc83a" } } }
});

/* 潮琳：深青长发束在背后、海绿浪边披肩、白裙，玉头弯钩杖 */
const waves = (m, y, r, c, n = 12, o = {}) => m.lathe([[r - 0.8, y - 1.3], [r + 0.9, y - 0.6], [r + 0.9, y + 0.6], [r - 0.8, y + 1.3]], c, { seg: 36, sx: 1.04, sz: o.sz || 0.94, drop: (t) => (o.amp || 1.2) * sin(t * n), line: 0.5, ...o });
man("chaolin", {
  C: { skin: "#eab48a", hair: "#23525f", hair2: "#173a47", shawl: "#3f9c8c", shawl2: "#2f7a72", foam: "#a8f5e6", dress: "#f3f9f2", dress2: "#cfe6e0", hem: "#3f9c8c", belt: "#2c6660", boot: "#2f6f68", wood: "#8a5a3a", jade: "#a5f0c0", pearl: "#54e6d2", eye: "#1d4a55" },
  make(m, C, S) {
    legs(m, C.dress2, C.boot, { r0: 4, r1: 3.4, w: 4 }); torso(m, C.dress); skirt(m, (u, v) => (v < 0.3 ? C.hem : mix(C.dress2, C.dress, v)), 11.6, 14, { drop: (t, v) => (v < 0.12 ? 0.9 * sin(t * 9) : 0), seg: 36 }); m.on(HIP, null, SK, () => 0.7); waves(m, -6.6, 13.1, C.foam, 9, { sz: 0.88, amp: 0.9 }); arms(m, C.shawl, C.shawl, C.skin, { cuff: C.foam }); m.on(CHEST); belt(m, 1, 9.7, 1.5, C.belt);
    m.lathe([[12.4, 6.6], [13, 7.2], [12.4, 10], [10.6, 14], [7.4, 17], [4.6, 18.2]], (u, v) => mix(C.shawl2, C.shawl, v), { sx: 1.06, sz: 0.94, seg: 36, drop: (t, v) => (1 - v) * 1.4 * sin(t * 8) }); waves(m, 7, 12.7, C.foam, 8, { sz: 0.94, amp: 1.4 }); m.ball(0, 14.6, 9.2, 1.9, 2.4, 1.3, C.pearl, { gloss: 1, seg: 8, ring: 6, emit: 0.4 }); if (S.cape !== 0) cape(m, (u, v) => (v > 0.84 ? C.foam : mix(C.shawl, C.shawl2, v)), S.long ? 27 : 21, 8, 12.5, { back: C.shawl2, edge: (u) => 2.4 * sin(u * 19) });
    face(m, C.skin, { eye: C.eye, lash: C.hair2, brow: C.hair2, blush: "#f08e72", smile: 0.12 }); cap(m, C.hair, (t) => 1.66 - 0.66 * Math.max(0, cos(t)) + 0.36 * Math.max(0, -cos(t)), { k: 1.035 });
    for (const [t, q, e, w] of [[-0.6, -0.28, 1.46, 5], [-0.16, -0.36, 1.24, 5], [0.42, 0.44, 1.36, 5.4], [0.9, 0.2, 1.6, 4.6]]) m.on(HEAD).horn([scalp(t * 0.5, 0.45, 1.03), scalp(t + q * 0.4, 0.95, 1.13), scalp(t + q, e, 1.06)], [w * 0.85, w, 0.6], C.hair, { flat: 0.42, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 7 }); for (const s of [-1, 1]) { m.on(HEAD).horn([[s * 13.8, 16, 5], [s * 15.6, 7, 5], [s * 13.6, -2, 6]], [3.4, 3, 0.5], C.hair, { flat: 0.55, up: [s, 0, 0.3], seg: 6 }); m.ball(s * 15.6, 5.4, 1.4, 2.2, 2.4, 2.2, C.pearl, { gloss: 1, seg: 8, ring: 6, emit: 0.4 }); }
    m.on(HEAD).ball(0, 5, -14.4, 3.8, 2.8, 2.8, C.pearl, { seg: 10, ring: 6, gloss: 0.8 }); m.on(HA, null, HB, (x, y) => -y / 30 - 0.12); m.horn([[0, 2, 2], [0, -4, -3.4], [0, -16, -4.4], [0, -28, -2.6], [0, -36, 1]], [4, 5.6, 5.8, 5, 0.8], (u, v) => mix(C.hair, C.hair2, v), { flat: 0.74, up: [0, 0, 1], seg: 10 });
    m.on(WR); m.tube([0, -20, 0], [0, 24, 0], 1.6, 1.7, C.wood, { seg: 8 }); m.lathe([[1.9, 21], [3.2, 22], [3.2, 24.6], [1.9, 25.6]], C.jade, { seg: 10, gloss: 0.7 }); m.horn([[0, 24, 0], [-3, 30, 0], [-1.4, 38, 0], [6, 41, 0], [11.4, 36.4, 0], [10.4, 30.4, 0], [5.8, 28.8, 0]], [2, 2.3, 2.7, 2.8, 2.5, 2, 1], C.jade, { gloss: 0.9, emit: 0.25, up: [0, 0, 1], seg: 8 }); m.ball(4.8, 34.6, 0, 3, 3, 3, C.pearl, { gloss: 1, emit: 0.6, seg: 10, ring: 7 });
  },
  hold: { R: [-14, 23, 9], a: [-0.6, 1.3, 1.2], L: [11, 21, 9] }, run: { R: [-14, 23, 6], a: [0.25, 0.85, 1.2], L: [13, 20, 3], ln: 0.16 }, gait: { len: 9.5, up: 3.6, f: 0.98, twist: 0.1 }, tail: [0, 3.6, -15], tailMid: 14, len: 40, sh: 9.8,
  skins: { tideIllustrated: { long: 1, C: { shawl: "#5fb8a4", shawl2: "#3f8f86", hem: "#5fb8a4", foam: "#e4fff8", hair: "#2f6470", hair2: "#1d4450", dress: "#fdfdf6", jade: "#c4f7d4" } } }
});

/* 藤希：两个发髻各夹一片叶子、叶子裙，藤杖当鞭子 */
const leaf = (m, a, b, w, c, o = {}) => { const d = [0, 1, 2].map((i) => (a[i] + b[i]) / 2 + (o.sag || [0, 0, 0])[i]); m.horn([a, d, b], [0.5, w, 0.3], c, { flat: 0.24, up: o.up || [0, 0, 1], seg: 8, ...o }); m.horn([a, d.map((v, i) => v + (o.up || [0, 0, 1])[i] * w * 0.18), b], [0.35, 0.5, 0.2], tone(c, 0.72), { line: 0, seg: 4 }); };
const flower = (m, x, y, z, r, c, k, rot = [0, 0, 0]) => { const M = Aff.make(x, y, z, ...rot); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; m.ball(cos(a) * r, sin(a) * r, 0, r * 0.72, r * 0.72, r * 0.34, c, { m: M, seg: 7, ring: 5 }); } m.ball(0, 0, r * 0.3, r * 0.55, r * 0.55, r * 0.4, k, { m: M, seg: 7, ring: 5 }); };
man("tengxi", {
  C: { skin: "#f9dcb8", hair: "#5a3a26", hair2: "#3f281a", leaf: "#8fdc5a", leaf2: "#5fb548", dress: "#6cc24e", dress2: "#3f9445", inner: "#f0f7cf", belt: "#c98a4a", boot: "#6f9a3e", petal: "#ffffff", core: "#ffd34a", wood: "#8a5a34", vine: "#6cc24e", eye: "#3f6a2a" },
  make(m, C, S) {
    legs(m, C.skin, C.boot, { r0: 3.8, r1: 3.2, w: 4, top: 4.6, shaft: 3 }); torso(m, C.inner, { P: [[7, -2], [8, 1], [8.9, 7], [9.2, 12], [7.4, 15.8], [4.2, 17.4], [0, 17.6]] }); skirt(m, C.dress2, 4.6, 12.6, { r0: 8.4 }); m.on(HIP, null, SK, (x, y) => (3 - y) / 12); for (let i = 0; i < 9; i++) { const t = i * TAU / 9, x = sin(t), z = cos(t); leaf(m, [x * 7.4, 3.4, z * 6.6], [x * 15.4, -8.6, z * 13.6], 4.8, i % 2 ? C.dress : C.leaf2, { up: [x, 0.4, z], sag: [x * 1.8, 1, z * 1.8] }); }
    arms(m, C.dress, C.skin, C.skin, { r0: 3.8, r1: 3, r2: 2.8 }); m.on(CHEST); belt(m, 0.8, 9.2, 1.4, C.belt); for (let i = 0; i < 9; i++) { const t = i * TAU / 9 + 0.35, x = sin(t), z = cos(t); leaf(m, [x * 4.4, 17.2, z * 4], [x * 13.2, 9.8, z * 11], 4.2, i % 2 ? C.leaf : C.dress, { up: [x, 0.7, z], sag: [x * 1.6, 1.4, z * 1.6] }); }
    m.on(CA, null, CB, (x, y) => (-y / 22 - 0.25) / 0.75); for (const s of [-1, 0, 1]) leaf(m, [s * 3, 0, 0], [s * 8, -20 + abs(s) * 3, -5], 5.4, s ? C.dress2 : C.leaf2, { up: [s * 0.2, 0.2, -1], sag: [0, 0, -2] });
    face(m, C.skin, { eye: C.eye, lash: C.hair2, brow: C.hair2, blush: "#ff9c7c", smile: 0.16, mouth: "#b8564a" }); cap(m, C.hair, (t) => 1.6 - 0.6 * Math.max(0, cos(t)) + 0.36 * Math.max(0, -cos(t)), { k: 1.03 }); for (const [t, q, e, w] of [[-0.66, -0.14, 1.42, 4.8], [-0.22, -0.06, 1.24, 5], [0.24, 0.08, 1.24, 5], [0.68, 0.14, 1.44, 4.8]]) m.on(HEAD).horn([scalp(t * 0.6, 0.5, 1.03), scalp(t + q * 0.4, 0.95, 1.13), scalp(t + q, e, 1.06)], [w * 0.9, w, 1], C.hair, { flat: 0.44, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 7 }); for (const s of [-1, 1]) m.horn([[s * 13.6, 16, 5], [s * 15.4, 9, 5.4], [s * 14.4, 2, 6]], [3.2, 2.8, 0.5], C.hair, { flat: 0.55, up: [s, 0, 0.3], seg: 6 });
    for (const s of [-1, 1]) { m.on(HEAD).ball(s * 10.8, 24.4, -2, 6.4, 6.2, 6.2, C.hair, { seg: 12, ring: 8 }); m.on(HEAD, null, TOP, (x, y) => (y - 25) / 10); leaf(m, [s * 11.6, 26, -2.4], [s * 20, 43, -4], 5.2, C.leaf, { up: [-s * 0.3, 0, 1], sag: [s * 1.8, 1.2, 0] }); } m.on(HEAD); flower(m, -6.4, 23.4, 9.2, 2.6, C.petal, C.core, [-0.7, -0.5, 0]); if (S.flowers) for (let i = 0; i < 7; i++) { const t = i * TAU / 7 + 0.4; const q = scalp(t, 0.86, 1.1); flower(m, q[0], q[1] + 2, q[2], 2.9, i % 2 ? "#fff3f8" : "#ffd3e4", C.core, [-0.75, t, 0]); }
    m.on(WR); m.tube([0, -7, 0], [0, 9, 0], 1.7, 1.5, C.wood, { seg: 8 }); m.horn([[0, 8, 0], [3.4, 12, 0], [5, 6, 1], [1, 2, 3], [-3.6, 7, 2], [0.6, 13, 0], [5.6, 14, -1], [8.4, 9, 0]], [1.5, 1.5, 1.5, 1.4, 1.4, 1.3, 1.1, 0.3], C.vine, { seg: 6, up: [0, 0, 1] }); leaf(m, [3, 12, 0], [8, 18, 1], 2.2, C.leaf, {}); leaf(m, [-2, 9, 2], [-7, 13, 2], 2, C.leaf, {});
  },
  hold: { R: [-14, 21, 7], a: [-0.5, 0.7, 0], L: [14, 22, 5] }, run: { R: [-15, 21, 0], a: [-1.8, 0.5, 0], L: [16, 23, 1], ln: 0.16 }, gait: { len: 11, up: 7, f: 1.06, twist: 0.2, hop: 2.4 }, topAt: [0, 25, -2], len: 14, sh: 9.8, capeMid: 9,
  skins: { forestChild: { flowers: 1, C: { leaf: "#c9f59a", leaf2: "#8fdc7a", dress: "#a5e08a", dress2: "#6cbf74", inner: "#ffffff", hair: "#7a5236", hair2: "#573722", belt: "#e8c37a", boot: "#8fc06a" } } }
});

/* 尘洛：黑短发、单片眼镜、沙金披肩、紫褐长袍，背一本红书，短杖顶着菱形的光 */
man("chenluo", {
  C: { skin: "#f0d3ae", hair: "#3a3532", hair2: "#25211f", cape: "#c79a4a", cape2: "#9a7434", robe: "#6b5072", robe2: "#4f3a56", hem: "#e8c05a", collar: "#f2dc9a", boot: "#3a2c3e", book: "#b0413c", page: "#f4e8c8", wood: "#5c4636", light: "#fff0a8", eye: "#4a3a2a", gold: "#f0c050" },
  make(m, C) {
    legs(m, C.robe2, C.boot); torso(m, C.robe); skirt(m, (u, v) => (v < 0.24 ? C.hem : mix(C.robe2, C.robe, v)), 13.4, 13, { pow: 1 }); arms(m, C.cape, C.robe, C.skin, { cuff: C.hem }); m.on(CHEST); belt(m, 0.4, 9.8, 1.5, C.robe2); m.slab([[-1.8, -13], [1.8, -13], [1.4, 4], [-1.4, 4]], 1, C.hem, { m: Aff.make(0, 0, 9, 0.24), line: 0 });
    m.lathe([[12.2, 5], [13, 5.8], [12.6, 9.4], [10.6, 14], [7.2, 17], [4.6, 18.4]], (u, v) => mix(C.cape2, C.cape, v), { sx: 1.05, sz: 0.94, drop: (t) => -2.6 * Math.max(0, cos(t)) ** 6 }); m.lathe([[12.6, 4.8], [13.6, 5.4], [13.5, 6.8], [12.8, 7.2]], C.collar, { sx: 1.05, sz: 0.94, drop: (t) => -2.6 * Math.max(0, cos(t)) ** 6, line: 0.5 }); m.slab([[0, -2.8], [2.2, 0], [0, 2.8], [-2.2, 0]], 1.6, C.light, { m: Aff.make(0, 14.4, 9.4), emit: 0.7 });
    m.on(CHEST, Aff.make(3, 6, -13.4, 0.1, 0, 0.3)); m.box(0, 0, 0, 8, 10, 2.9, C.book); m.box(-0.6, 0, 0, 7.6, 9.2, 2.2, C.page, { line: 0 }); m.box(-7.6, 0, 0, 1.2, 10.2, 3.1, tone(C.book, 0.8)); m.slab([[0, -4], [3.2, 0], [0, 4], [-3.2, 0]], 1, C.gold, { m: Aff.make(0.6, 0, -2.8), gloss: 0.8, line: 0.5 });
    face(m, C.skin, { eye: C.eye, brow: C.hair2 }); m.on(HEAD, Aff.make(6, 11.2, 14.4, -0.08, 0.42, 0)); m.horn(Array.from({ length: 13 }, (_, i) => { const a = i * TAU / 12; return [cos(a) * 4.9, sin(a) * 5.1, 0]; }), Array(13).fill(0.75), C.gold, { seg: 5, step: 1, gloss: 0.9, up: [0, 0, 1], line: 0.5 }); m.on(HEAD); m.horn([[10.4, 8, 11], [13, 4, 8], [12.4, -1, 6]], [0.4, 0.4, 0.4], C.gold, { seg: 4, line: 0 });
    cap(m, C.hair, (t) => 1.98 - 0.98 * Math.max(0, cos(t)) + 0.08 * Math.max(0, -cos(t)), { k: 1.045 }); for (const [t, q, e, w] of [[-0.7, -0.1, 1.44, 5.2], [-0.24, -0.1, 1.24, 5.2], [0.2, 0.14, 1.18, 5], [0.7, 0.16, 1.34, 5]]) m.horn([scalp(t * 0.55, 0.45, 1.04), scalp(t + q * 0.4, 0.95, 1.13), scalp(t + q, e, 1.07)], [w * 0.9, w, 1], C.hair, { flat: 0.42, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 7 }); for (const s of [-1, 1]) m.horn([[s * 13.8, 17, 4.6], [s * 15.8, 9, 4.6], [s * 14.8, 0, 6]], [4, 3.8, 0.8], C.hair, { flat: 0.55, up: [s, 0, 0.3], seg: 7 });
    m.on(WR); m.tube([0, -14, 0], [0, 18, 0], 1.5, 1.5, C.wood, { seg: 7 }); m.lathe([[1.6, 15.6], [3.2, 17], [3, 19], [1.4, 20]], C.gold, { seg: 9, gloss: 0.8 }); m.lathe([[0, 19], [3.9, 26], [0, 35]], C.light, { seg: 4, facet: true, emit: 0.75, gloss: 0.5 });
  },
  hold: { R: [-13.5, 24, 9], a: [-0.4, 1.35, 0], L: [12, 22, 8] }, run: { R: [-14, 23, 5], a: [0.4, 0.9, 0], L: [13, 20, 4], ln: 0.18 }, gait: { len: 9.5, up: 3.8, f: 1.06, twist: 0.1 }, nocape: 1, len: 32, sh: 9.8
});

/* 凯里：尖耳朵、金色长发、金冠、白毛领绿袍，一把宽弯的王剑 */
man("kairi", {
  C: { skin: "#f6dfc2", hair: "#f0d27a", hair2: "#cda24a", robe: "#3f9160", robe2: "#2a6a46", gold: "#ffd24a", fur: "#ffffff", spot: "#3a3a3a", gem: "#3ddc97", boot: "#9a6a2c", cape: "#2f7a50", blade: "#fff3cc", blade2: "#e8c65a", eye: "#2a6a4a", pants: "#f0ead8" },
  make(m, C) {
    legs(m, C.pants, C.boot, { shaft: 6, top: 5, sole: tone(C.boot, 0.6) }); torso(m, C.robe); skirt(m, (u, v) => (v < 0.2 || abs(u - 0.5) > 0.465 ? C.gold : mix(C.robe2, C.robe, v)), 11, 13.6, { seg: 28 }); arms(m, C.robe, C.robe, C.skin, { cuff: C.gold, r0: 4.2, r1: 3.8 }); m.on(CHEST); belt(m, 0.6, 10.1, 1.8, C.gold, { gloss: 0.6 }); m.ball(0, 0.6, 9, 2.4, 2.4, 1.4, C.gem, { gloss: 1, emit: 0.4, seg: 9, ring: 6 }); m.slab([[-1.4, 1], [1.4, 1], [1.4, 12], [-1.4, 12]], 1, C.gold, { m: Aff.make(0, 0, 8.5), line: 0 }); m.slab([[-6, 6], [6, 6], [6, 8.4], [-6, 8.4]], 1, C.gold, { m: Aff.make(0, 0, 8.2), line: 0 });
    m.lathe([[6, 10.6], [11.6, 11.2], [12.8, 13.8], [11, 16.8], [6.4, 18.8], [4.6, 18.6]], C.fur, { sx: 1.04, sz: 0.96, seg: 24, wave: (t) => 0.4 * sin(t * 12) }); for (let i = 0; i < 9; i++) { const t = i * TAU / 9 + 0.35; m.ball(sin(t) * 12.6, 13 + (i % 2), cos(t) * 11.6, 1, 1.6, 1, C.spot, { seg: 6, ring: 4, line: 0 }); } cape(m, (u, v) => (v > 0.88 ? C.gold : mix(C.cape, C.robe2, v)), 29, 9.4, 15, { back: C.robe2 });
    face(m, C.skin, { eye: C.eye, brow: C.hair2, ears: false }); for (const s of [-1, 1]) m.on(HEAD).horn([[s * 13, 10.6, 0], [s * 18, 13, -2], [s * 23.4, 17, -5]], [3.4, 2.8, 0.3], C.skin, { flat: 0.45, up: [0, 0, 1], seg: 7 });
    cap(m, C.hair, (t) => 1.56 - 0.6 * Math.max(0, cos(t)) ** 1.5 + 0.44 * Math.max(0, -cos(t)), { k: 1.03 }); for (const [t, q, e, w] of [[-0.5, -0.4, 1.3, 5], [0.5, 0.4, 1.3, 5]]) m.horn([scalp(t * 0.3, 0.4, 1.03), scalp(t + q * 0.4, 0.95, 1.12), scalp(t + q, e, 1.06)], [w * 0.9, w, 0.8], C.hair, { flat: 0.42, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 7 }); for (const s of [-1, 1]) m.horn([[s * 13.4, 17, 5], [s * 15.4, 8, 6.6], [s * 13, -3, 9.4], [s * 10.4, -11, 11]], [3.6, 3.6, 3, 0.6], (u, v) => mix(C.hair, C.hair2, v), { flat: 0.6, up: [s, 0, 0.4], seg: 7 });
    m.on(HA, null, HB, (x, y) => -y / 24 - 0.15); for (const x of [-7, 0, 7]) m.horn([[x * 0.7, 6, 4], [x, -4, -2], [x * 1.1, -14, -3], [x * 0.7, -24 + abs(x) * 0.4, -0.6]], [5.4, 6, 5, 0.6], (u, v) => mix(C.hair, C.hair2, v * 0.9), { flat: 0.55, up: [0, 0, 1], seg: 7 });
    crown(m, C.gold, C.gem, 25, 10.6, 7, { h: 8.4 });
    m.on(WR); m.tube([0, -7, 0], [0, 5, 0], 1.9, 1.9, C.robe2, { seg: 8 }); m.ball(0, -8.4, 0, 2.8, 2.8, 2.8, C.gem, { gloss: 1, emit: 0.35, seg: 9, ring: 6 }); m.horn([[-10, 9, 0], [-6, 5.4, 0], [0, 6.4, 0], [6, 5.4, 0], [10, 2, 0]], [1, 2, 2.6, 2, 1], C.gold, { gloss: 0.8, up: [0, 0, 1], seg: 7 });
    m.slab([[-4, 7], [4.4, 7], [6.4, 20], [9.6, 34], [16, 48], [17, 53], [8, 49], [1, 39], [-3.4, 24]], 3, C.blade, { bevel: 1.3, edge: C.blade2, gloss: 0.8 }); m.slab([[-1, 9], [1, 9], [3, 24], [7.4, 38], [5.6, 38], [0.8, 24]], 3.6, C.gold, { bevel: 0.3, line: 0, gloss: 0.6 });
  },
  hold: { R: [-14, 22, 8], a: [-0.7, 0.95, 0.9], L: [12.5, 18, 4], tw: -0.06 }, run: { R: [-15, 21, 3], a: [-2.2, 0.6, 0.6], L: [14, 20, 4], ln: 0.16 }, gait: { len: 10.5, up: 5, f: 0.92, twist: 0.14 }, tail: [0, 10, -13], tailMid: 11, len: 52
});

/* 高尔德：棕短发、半张旧面具、灰甲配皮下摆，一手长盾一手短矛 */
man("gaoerde", {
  C: { skin: "#eccfa8", hair: "#a07a4c", hair2: "#75552f", mask: "#fffbee", mask2: "#c9b27a", steel: "#a3abba", steel2: "#7c8494", leather: "#8a6844", leather2: "#674b30", trim: "#e8b04a", boot: "#4a3a2e", shield: "#5f7186", shield2: "#46566a", rim: "#eef2f8", wood: "#96603a", band: "#d8432f", tip: "#eef3fa", lamp: "#ffe07a", eye: "#3f3226" },
  make(m, C) {
    legs(m, C.leather2, C.boot, { r0: 4.8, r1: 4.3, w: 4.8, l: 7.2, top: 5, shaft: 5 }); torso(m, C.steel2, { P: [[8.4, -2], [10, 1], [11, 7], [11.3, 12.5], [8.8, 16.4], [5, 17.8], [0, 18]] }); m.on(CHEST); for (const [y, r] of [[3.6, 10.9], [8, 11.5], [12, 11.7]]) m.lathe([[r - 1.4, y - 2], [r, y - 1.8], [r + 0.2, y + 0.9], [r - 1.2, y + 1.9]], C.steel, { sx: 1.04, sz: 0.83, gloss: 0.6, seg: 18 }); belt(m, -0.4, 10.8, 1.9, C.leather2); m.box(0, -0.4, 9.2, 2.6, 2.4, 1.1, C.trim, { gloss: 0.7 }); skirt(m, (u, v) => (floorOdd(u * 12) ? C.leather : C.leather2), 7.6, 13, { seg: 24, r0: 9.6 }); m.on(CHEST).ball(9.4, -3.4, 4.6, 2.5, 2.7, 2.5, C.lamp, { emit: 0.8, seg: 9, ring: 6 });
    arms(m, C.leather, C.steel2, C.skin, { r0: 4.3, r1: 3.9, r2: 3.7, cuff: C.leather2 }); for (const b of [UR, UL]) m.on(b).ball(0, 0.4, 0, 6, 4.8, 6, C.steel, { e: 0.85, gloss: 0.7, seg: 12, ring: 7 }).lathe([[5.8, 2.2], [6.5, 3], [6, 4], [4.8, 4]], C.trim, { seg: 12, gloss: 0.5 });
    m.on(CHEST).lathe([[5, 13], [8.4, 13.6], [8.6, 16], [5.6, 18]], C.band, { sx: 1.02, sz: 0.94 }); face(m, C.skin, { eye: C.eye, brow: C.hair2, mad: 1 }); cap(m, C.hair, (t) => 1.5 - 0.5 * Math.max(0, cos(t)) + 0.5 * Math.max(0, -cos(t)), { k: 1.035 }); for (const [t, q, e, w] of [[-0.8, 0.2, 1.24, 5], [-0.3, 0.34, 1.12, 5.4], [0.3, 0.36, 1.12, 5], [0.9, 0.14, 1.34, 4.6]]) m.on(HEAD).horn([scalp(t * 0.7 - 0.2, 0.45, 1.04), scalp(t + q * 0.4, 0.9, 1.15), scalp(t + q, e, 1.09)], [w * 0.9, w, 0.8], C.hair, { flat: 0.46, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 6 }); for (const [t, p] of [[Math.PI, 0.7], [2.3, 1.2], [-2.3, 1.2], [1.5, 1.0], [-1.5, 1.0]]) tuft(m, C.hair, t, p, 4.4, 6, 0.4);
    m.on(HEAD); m.grid(8, 8, (u, v) => { const t = lerp(-0.02, 1.36, u), y = lerp(3.4, 18.6, v), q = (y - 13) / 13.4, r = Math.sqrt(Math.max(0, 1 - q * q)); return [sin(t) * r * 15.3, y, cos(t) * r * 14.9]; }, C.mask, { gloss: 0.3 }); for (const [a, b] of [[[1.2, 18.6, 15], [0.4, 3.4, 11.8]]]) m.tube(a, b, 0.6, 0.6, C.mask2, { line: 0, seg: 5 }); m.ball(5.9, 11.4, 14.5, 2.9, 2.2, 0.9, "#2a2018", { rot: [-0.08, 0.4, 0], line: 0, seg: 9, ring: 5 }); m.ball(6, 11.4, 15.1, 1.1, 1.2, 0.5, "#ffe9b0", { line: 0, emit: 1, seg: 6, ring: 4 }); m.tube([8.6, 17, 12.4], [7.4, 14.4, 13.6], 0.4, 0.5, C.mask2, { line: 0, seg: 4 });
    m.on(WR); m.tube([0, -20, 0], [0, 26, 0], 1.6, 1.6, C.wood, { seg: 8 }); m.lathe([[1.8, 23.6], [2.9, 24.2], [2.9, 28.4], [1.8, 29]], C.band, { seg: 9 }); m.slab([[-1.6, 28], [1.6, 28], [4.8, 33.4], [0, 44], [-4.8, 33.4]], 2.4, C.tip, { bevel: 1, edge: tone(C.tip, 0.84), gloss: 0.9 }); m.ball(0, -20.6, 0, 2.1, 2.1, 2.1, C.trim, { seg: 7, ring: 5 });
    m.on(WL); const P = [[-9.4, 15], [-9.8, -9], [0, -19.6], [9.8, -9], [9.4, 15], [5, 18.6], [-5, 18.6]].map(([x, y]) => [x, y]); m.slab(P, 3, C.rim, { bevel: 1, gloss: 0.7 }); m.slab(P.map(([x, y]) => [x * 0.82, y * 0.86]), 4.4, C.shield, { bevel: 1, gloss: 0.35 }); m.slab([[-1.4, -14], [1.4, -14], [1.4, 14], [-1.4, 14]], 5.4, C.trim, { bevel: 0.5, gloss: 0.6 }); m.slab([[-6.4, 1], [6.4, 1], [6.4, 3.8], [-6.4, 3.8]], 5.4, C.trim, { bevel: 0.5, gloss: 0.6 }); m.ball(0, 2.4, 2.8, 3.4, 3.4, 1.8, C.lamp, { gloss: 1, emit: 0.4, seg: 10, ring: 6 });
  },
  hold: { R: [-14.5, 21, 5], a: [-0.05, 0.42, 0], L: [11, 22, 11], b: [-0.12, 1.5, 0], tw: -0.12 }, run: { R: [-15, 20, 1], a: [0, 0.3, 0], L: [10, 22, 11.5], b: [-0.1, 1.42, 0], ln: 0.18 }, gait: { len: 9.5, up: 4.4, f: 0.88, twist: 0.08, arm: 0.35, stomp: 0.8 }, nocape: 1, len: 42, sh: 10.8,
  holds: { guard: { L: [3, 23, 15.5], b: [0, 1.52, 0], R: [-14, 21, 0], a: [0.1, 0.35, 0], ln: 0.2, hy: -2.6, st: -0.9 } }
});
const floorOdd = (v) => Math.floor(v) % 2 === 1;

/* 普利斯：黑发扎浅色头带、一块块缝起来的百衲衣，缝衣针一样的长剑拖着红线 */
const PATCH = ["#4f9a94", "#a06aa8", "#86a84a", "#d8573f", "#5f7fb8", "#f0d9a0", "#e09a48"];
man("pulis", {
  C: { skin: "#f6dab6", hair: "#4a382c", hair2: "#33261d", band: "#fbeec4", gem: "#ffc83a", collar: "#f3e6c4", belt: "#f6ecd0", cape: "#8a6242", cape2: "#694830", pants: "#6a4c34", boot: "#8a5c3a", blade: "#f4f7fd", eyehole: "#8a93a8", thread: "#e8392f", sleeve: "#b58254", eye: "#3a2a20", stitch: "#fff6dc" },
  make(m, C) {
    legs(m, C.pants, C.boot, { sole: tone(C.boot, 0.6) }); m.on(CHEST); torso(m, "#caa870", { P: [[7, -2], [8.4, 1], [9.2, 7], [9.4, 12], [7.4, 15.8], [4.2, 17.2], [0, 17.4]] }); patchwork(m, [[9.2, -1], [9.9, 3], [10.3, 8], [10.3, 12.4], [8, 16]], 8, PATCH, { rows: 3, stitch: C.stitch, sz: 0.82 }); m.on(HIP, null, SK, (x, y) => (3 - y) / 14); m.lathe([[10.6, -8.6], [12.6, -10.4], [9.6, 2]], "#a88452", { sx: 1.03, sz: 0.87 }); patchwork(m, [[13.4, -10.4], [13, -8], [11.4, -3], [9.8, 2.4]], 9, PATCH, { rows: 3, stitch: C.stitch, sz: 0.88 });
    arms(m, C.sleeve, C.sleeve, C.skin, { cuff: C.collar }); m.on(CHEST); belt(m, 0.4, 10.6, 1.3, C.belt); m.horn([[3, 0.6, 9], [5, -5, 11], [4, -10, 11.6]], [1.2, 1.2, 0.8], C.belt, { flat: 0.5, up: [0, 0, 1], seg: 5 }); m.lathe([[6, 13], [9.4, 13.4], [9.4, 15.4], [6.6, 17.4], [4.4, 18]], C.collar, { sx: 1.04, sz: 0.94 }); cape(m, (u, v) => mix(C.cape, C.cape2, v), 24, 8, 12, { back: C.cape2, edge: (u) => 4 * abs(sin(u * 7)) });
    face(m, C.skin, { eye: C.eye, brow: C.hair2 }); cap(m, C.hair, (t) => 1.6 - 0.5 * Math.max(0, cos(t)) + 0.4 * Math.max(0, -cos(t)), { k: 1.035 }); m.lathe([[14.8, 17.2], [15.9, 17.6], [15.5, 20.2], [14.4, 20.6]], C.band, { seg: 24, sz: 0.97, m: Aff.make(0, 0, 0, -0.06) }); m.ball(3.4, 18.4, 15.4, 1.9, 1.9, 1.1, C.gem, { gloss: 1, seg: 8, ring: 5, emit: 0.4 }); for (const s of [0, 1]) m.horn([[-13, 18.6, -6], [-17, 14 - s * 3, -11], [-18 + s * 3, 7 - s * 4, -13]], [1.6, 1.9, 0.7], C.band, { flat: 0.4, up: [0, 0, 1], seg: 6 });
    for (const [t, q, e, w] of [[-0.62, -0.26, 1.24, 4.6], [-0.2, -0.24, 1.06, 5], [0.24, -0.2, 1.08, 5], [0.7, 0.2, 1.3, 4.6]]) m.horn([scalp(t * 0.6, 0.4, 1.04), scalp(t + q * 0.4, 0.8, 1.2), scalp(t + q, e, 1.17)], [w * 0.9, w, 0.5], C.hair, { flat: 0.5, up: scalp(t, 0.8, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 6 }); for (const [t, p, l, b] of [[Math.PI, 0.5, 6.4, 0.1], [2.3, 0.9, 6, 0.2], [-2.3, 0.9, 6, 0.2], [1.5, 0.8, 5, 0.3], [-1.5, 0.8, 5, 0.3], [Math.PI, 1.4, 5, 0.3], [2.4, 1.5, 5, 0.3], [-2.4, 1.5, 5, 0.3]]) tuft(m, C.hair, t, p, l, 6, b);
    m.on(WR); m.lathe([[0, -9], [1.9, -8], [2.5, -3], [2.3, 6], [1.9, 24], [1, 42], [0, 50]], C.blade, { seg: 8, gloss: 1, sz: 0.8 }); m.ball(0, -4.4, 0, 1.1, 2.6, 2.6, C.eyehole, { seg: 7, ring: 5, line: 0 }); for (const y of [2, 4.4, 6.8]) m.lathe([[2.4, y - 1], [3.4, y - 0.7], [3.4, y + 0.7], [2.4, y + 1]], C.thread, { seg: 10, line: 0.5 }); m.horn([[0, -4.4, 1.4], [-5, -9, 2], [-3, -15, 0], [3, -13, -2], [5, -19, 0]], [0.7, 0.7, 0.7, 0.7, 0.3], C.thread, { seg: 5, line: 0.5 });
  },
  hold: { R: [-14, 20, 5], a: [-0.35, 0.5, 0], L: [13, 20, 5], tw: -0.08 }, run: { R: [-14.5, 20, -2], a: [-2.7, 0.25, 0], L: [14, 21, 4], ln: 0.24 }, gait: { len: 11.5, up: 5.6, f: 1.04, twist: 0.18 }, len: 49
});

/* 梅墨：墨蓝长衫、宽袖子，头发拿一支小笔别着，背上一摞书、最外面那本烧焦了，手里一支大笔 */
man("meimo", {
  C: { skin: "#f4d9b8", hair: "#38334a", hair2: "#25202f", robe: "#56628a", robe2: "#3a4366", inner: "#f4ebd6", sash: "#d04a70", sash2: "#a43656", pants: "#2c3148", boot: "#23263a", ink: "#1f2338", wood: "#a5805a", band: "#d8ae58", hairTip: "#f4ebd6", eye: "#2f2b3a", b1: "#6a5a40", b2: "#8a4f4f", b3: "#4d6a8a", page: "#f4e8c8", burnt: "#241a1c", ember: "#ff8a3c", cord: "#d8b070" },
  make(m, C) {
    legs(m, C.pants, C.boot, { sole: tone(C.boot, 0.6) }); torso(m, C.robe); skirt(m, (u, v) => (v < 0.1 ? C.robe2 : v < 0.34 && (Math.floor(u * 14) % 5 === 1) ? C.ink : mix(C.robe2, C.robe, v)), 12.6, 13, { pow: 1 }); arms(m, C.robe, C.robe, C.skin, { r0: 4.1, r1: 4.2, r2: 4.6, cuff: C.inner });
    m.on(CHEST).slab([[-4.6, 16.4], [4.8, 16.4], [0.6, 5]], 1.2, C.inner, { m: Aff.make(0, 0, 7.7, -0.08), line: 0 }); m.horn([[5.6, 16.4, 5.6], [1.4, 9, 9.2], [-5.4, 2.6, 8.4]], [1.5, 1.5, 1.5], C.robe2, { flat: 0.5, up: [0, 0, 1], seg: 5 }); m.horn([[-5.6, 16.4, 5.6], [-1.6, 9.6, 8.8], [0.4, 7, 9]], [1.4, 1.4, 1], C.robe2, { flat: 0.5, up: [0, 0, 1], seg: 5 });
    belt(m, 0.2, 10.4, 2, C.sash); m.horn([[5, 0, 8.6], [6.4, -6, 10.4], [5.4, -13, 10.6]], [1.9, 2.2, 1], C.sash2, { flat: 0.4, up: [0, 0, 1] });
    m.on(CHEST, Aff.make(0, 6, -13, 0.06, 0, 0.14)); for (const [y, h, c, w] of [[-6.4, 3.6, C.b3, 8], [0.4, 3, C.b1, 7.4], [6.8, 3.4, C.b2, 8.2]]) { m.box(0, y, 0, w, h, 4.6, c); m.box(0.9, y, -0.4, w, h - 0.9, 4.4, C.page, { line: 0 }); } m.box(5.4, 10, -2, 3.6, 2.4, 3.2, C.burnt); m.ball(2.2, 10.4, -4.4, 1.2, 0.8, 0.8, C.ember, { emit: 0.9, line: 0, seg: 6, ring: 4 }); m.ball(6.6, 7.6, -5, 1, 0.8, 0.6, C.ember, { emit: 0.9, line: 0, seg: 6, ring: 4 }); m.box(0, 0.4, 0, 1.1, 11.4, 5.2, C.cord); m.on(CHEST); m.horn([[-7, 15.4, -5], [-7.6, 14, 4], [-6, 6, 8.6]], [0.9, 0.9, 0.9], C.cord, { seg: 5 }); m.horn([[7, 15.4, -5], [7.6, 14, 4], [6, 6, 8.6]], [0.9, 0.9, 0.9], C.cord, { seg: 5 });
    face(m, C.skin, { eye: C.eye, brow: C.hair2 }); m.ball(6.4, 6.4, 13.4, 2.1, 0.8, 0.6, C.ink, { rot: [0, 0.4, 0.3], line: 0, seg: 7, ring: 4 });
    cap(m, C.hair, (t) => 1.7 - 0.7 * Math.max(0, cos(t)) + 0.3 * Math.max(0, -cos(t)), { k: 1.04 }); for (const [t, q, e, w] of [[-0.66, -0.2, 1.34, 5], [-0.1, -0.3, 1.16, 5], [0.5, 0.2, 1.3, 4.8]]) m.horn([scalp(t * 0.6, 0.45, 1.04), scalp(t + q * 0.4, 0.9, 1.15), scalp(t + q, e, 1.09)], [w * 0.9, w, 0.8], C.hair, { flat: 0.45, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 6 }); for (const s of [-1, 1]) m.horn([[s * 13.6, 16, 5], [s * 15, 8, 5.4], [s * 13.8, 1, 6.6]], [3.2, 3, 0.7], C.hair, { flat: 0.5, up: [s, 0, 0.3], seg: 6 });
    m.on(HEAD).ball(0, 29, -5.6, 6, 5.4, 5.6, C.hair, { seg: 11, ring: 8 }); m.tube([-12, 30.6, -6.6], [11, 26.4, -4.4], 0.95, 0.95, C.wood, { seg: 6 }); m.lathe([[0.9, -1], [2.1, 1], [0, 6]], C.hairTip, { m: Aff.make(-12.4, 30.8, -6.6, 0, 0, 1.4), seg: 7 }); m.ball(8, 27, -1.4, 1.9, 1.9, 1.9, C.sash, { seg: 7, ring: 5 }); m.horn([[0, 26, -10], [-3, 20, -15], [-1, 12, -16]], [1.5, 1.7, 0.6], C.sash, { flat: 0.4, up: [0, 0, 1], seg: 5 });
    m.on(WR); m.tube([0, -17, 0], [0, 25, 0], 1.7, 1.7, C.wood, { seg: 8 }); m.ball(0, -17.6, 0, 2.1, 1.8, 2.1, C.sash, { seg: 7, ring: 5 }); m.lathe([[1.8, 22], [3.2, 22.8], [3.2, 26.4], [2.4, 27]], C.band, { seg: 10, gloss: 0.8 }); m.lathe([[3, 26], [5.4, 32], [5, 36]], C.hairTip, { seg: 12 }); m.lathe([[5.2, 34.6], [5.5, 36.4], [3.4, 43], [0, 49]], C.ink, { seg: 12, gloss: 0.9 });
  },
  hold: { R: [-14, 22, 7], a: [-0.12, 1.2, 0], L: [8, 17, 12], tw: -0.08 }, run: { R: [-14.5, 20, -2], a: [-2.8, 0.2, 0], L: [13, 21, 5], ln: 0.2 }, gait: { len: 10, up: 4.2, f: 1.02, twist: 0.12 }, nocape: 1, len: 47, sh: 10
});

/* 贝克：米白罩衣套在青灰棉甲外面，灯火色的围巾，腰上一小袋粮；一杆比人还高的长枪，两只手端着 */
man("beike", {
  C: { skin: "#f3cfa6", hair: "#d2a25a", hair2: "#a87a3c", coat: "#eadfc0", coat2: "#cdbd94", under: "#547080", under2: "#3b525e", scarf: "#f5903e", scarf2: "#c8642a", belt: "#5f4632", buckle: "#e0ac52", bag: "#dcc088", bag2: "#a8854c", pants: "#6f5d49", boot: "#3b302a", guard: "#8a6a48", wood: "#a5855a", wood2: "#5f482c", steel: "#e6edf1", edge: "#aab6be", wing: "#8d979f", mark: "#4c6670", eye: "#2f3a40" },
  make(m, C) {
    legs(m, C.pants, C.boot, { shaft: 5.4, top: 4.7, sole: tone(C.boot, 0.6) }); torso(m, C.under); skirt(m, (u, v) => (v < 0.1 ? C.under2 : mix(C.under2, C.under, v)), 12, 12.8, { pow: 1 }); skirt(m, (u, v) => (v < 0.14 ? C.mark : mix(C.coat2, C.coat, v)), 8.6, 12.9, { pow: 1, r0: 9.6 }); arms(m, C.under, C.under, C.skin, { cuff: C.guard, r0: 4.3, r1: 3.8, r2: 3.5 });
    for (const b of [FR, FL]) m.on(b).lathe([[3.9, 0.4], [4.5, 1.2], [4.4, 5.6], [3.7, 6.2]], C.guard, { seg: 10 });
    m.on(CHEST); m.slab([[-7.4, -1], [7.4, -1], [6.8, 13], [3.6, 16.6], [-3.6, 16.6], [-6.8, 13]], 1.5, C.coat, { m: Aff.make(0, 0, 7.7, -0.05) }); m.slab([[-7.8, -1], [7.8, -1], [7, 13], [4, 16.6], [-4, 16.6], [-7, 13]], 1.5, C.coat, { m: Aff.make(0, 0, -7.8, 0.05) });
    for (const [x, y, w, h] of [[0, 7.4, 8.4, 1.5], [-3.4, 5.4, 1.5, 3], [3.4, 5.4, 1.5, 3]]) m.box(x, y, 8.9, w, h, 0.8, C.mark, { line: 0 }); m.horn([[0, 8.8, 9], [0, 10.6, 9.1], [0, 13, 8.7]], [1, 1.5, 0.2], C.scarf, { seg: 6, line: 0, emit: 0.35 }); /* 胸前：一座桥，桥上一盏灯 */
    belt(m, 0.4, 10.6, 1.8, C.belt); m.box(0, 0.4, 9.2, 2.4, 2.3, 1, C.buckle, { gloss: 0.7 }); m.on(HIP).ball(9.6, -3.4, 5.4, 3.5, 4, 3.3, C.bag, { seg: 10, ring: 7 }).lathe([[2, 0], [2.6, 0.8], [1.7, 1.8]], C.bag2, { m: Aff.make(9.6, 0.2, 5.4), seg: 8 }); m.tube([9.8, -5, 8.5], [10.4, -1.6, 8.3], 0.4, 0.4, C.bag2, { seg: 5, line: 0 });
    m.on(CHEST).lathe([[5, 12.6], [8.8, 13.4], [9.2, 16.4], [6, 18.8]], C.scarf, { sx: 1.03, sz: 0.95, seg: 16 }).lathe([[6, 12], [8.9, 12.6], [8.4, 14.2], [6, 14.4]], C.scarf2, { sx: 1.03, sz: 0.95, seg: 16 }); m.on(CA, null, CB, (x, y) => (-y / 20 - 0.2) / 0.8); for (const [x, c, l, w] of [[-2.6, C.scarf2, 17, 3], [2.4, C.scarf, 21, 3.3]]) m.horn([[x, 1.6, 1.4], [x * 1.3, -l * 0.45, -2.6], [x * 1.9, -l, -3]], [w * 0.8, w, w * 0.55], c, { flat: 0.34, up: [0, 0, 1], seg: 6 });
    face(m, C.skin, { eye: C.eye, brow: C.hair2, mad: 0.8 }); cap(m, C.hair, (t) => 1.46 - 0.46 * Math.max(0, cos(t)) + 0.42 * Math.max(0, -cos(t)), { k: 1.03, bump: (t, f) => 0.03 * sin(t * 5 + 1) * f });
    for (const [t, q, e, w] of [[-0.78, 0.16, 1.26, 5], [-0.3, 0.3, 1.14, 5.4], [0.28, 0.3, 1.16, 5.2], [0.84, 0.14, 1.32, 4.6]]) m.on(HEAD).horn([scalp(t * 0.7 - 0.2, 0.45, 1.04), scalp(t + q * 0.4, 0.88, 1.16), scalp(t + q, e, 1.1)], [w * 0.9, w, 0.5], C.hair, { flat: 0.46, up: scalp(t, 0.9, 1).map((v, i) => v - (i === 1 ? 13 : 0)), seg: 6 });
    for (const [t, p, l, w, b] of [[0.3, 0.16, 6.4, 4, 0.5], [-0.7, 0.34, 5.6, 4.4, 0.5], [1.5, 0.9, 6, 5, 0.45], [-1.5, 0.9, 6, 5, 0.45], [2.3, 1.1, 6, 5.4, 0.42], [-2.3, 1.1, 6, 5.4, 0.42], [Math.PI, 0.8, 6.4, 5.6, 0.5], [Math.PI, 1.5, 4.6, 5.4, 0.4], [1.7, 1.5, 4, 4.4, 0.4], [-1.7, 1.5, 4, 4.4, 0.4]]) tuft(m, C.hair, t, p, l, w, b);
    m.on(WR); m.tube([0, -36, 0], [0, 42, 0], 1.5, 1.4, C.wood, { seg: 8 }); m.lathe([[0.4, -38.4], [2, -37.4], [2, -33], [1.5, -32.4]], C.edge, { seg: 8, gloss: 0.7 }); for (const y of [-22, -3]) m.lathe([[1.5, y], [2.1, y + 0.6], [2.1, y + 7], [1.5, y + 7.6]], C.wood2, { seg: 8 });
    m.lathe([[1.5, 38.6], [2.7, 39.4], [2.7, 42.6], [1.5, 43.4]], C.scarf, { seg: 9 }); for (const [x, l, c] of [[1.4, 13, C.scarf2], [-1.4, 17, C.scarf]]) m.horn([[x, 41, 0], [x * 2.4, 41 - l * 0.5, -3.6], [x * 2.8, 41 - l, -3]], [1.3, 1.9, 0.9], c, { flat: 0.36, up: [0, 0, 1], seg: 5 });
    m.lathe([[1.6, 43], [2.3, 43.6], [1.8, 48], [1.2, 49]], C.wing, { seg: 9, gloss: 0.8 }); for (const s of [-1, 1]) m.horn([[s * 1.2, 45, 0], [s * 4.6, 46, 0], [s * 6, 50, 0]], [1.4, 1.3, 0.2], C.wing, { flat: 0.6, up: [0, 0, 1], seg: 5, gloss: 0.8 });
    m.slab([[-1.3, 47.4], [1.3, 47.4], [4, 52.4], [2.5, 60], [0, 67.6], [-2.5, 60], [-4, 52.4]], 2.2, C.steel, { bevel: 1, edge: C.edge, gloss: 0.9 });
  },
  hold: { R: [-9, 18, 12], a: [0.16, -0.16, 0], th: 1, tw: -0.35, ln: 0.06, st: 0.4 }, run: { R: [-10, 20, 10], a: [0.1, 0.24, 0], th: 1, ln: 0.24, tw: -0.25 }, gait: { len: 10.4, up: 4.8, f: 1, twist: 0.08, arm: 0.3 }, nocape: 1, len: 64
});

/* 岩谷：种地的短褐，头发随手挽个髻，斗笠背在背后，腰上一个酒葫芦，左肩一块石甲；没有护手的长刀拖在身后 */
/* 霍纳：军刀、旧军大衣，背上插着旗。旗挂在 X1 这根骨头上，插到地上以后就收起来（f.away）；刻痕是另外画上去的（flagCuts） */
man("huona", {
  C: { skin: "#f0cda6", hair: "#a94a2c", hair2: "#74301c", coat: "#4d7096", coat2: "#33506e", inner: "#b9402c", metal: "#a4aebd", metal2: "#737d8d", belt: "#5a3c2a", wood: "#c4955c", wood2: "#8a5f36", pants: "#c9bb9f", boot: "#332c36", blade: "#f2f6fb", edge: "#b9c4d2", guard: "#7f8999", grip: "#4a3026", pole: "#8f6038", cloth: "#efe5cd", hem: "#3f6285", eye: "#2b2f3c" },
  make(m, C) {
    legs(m, C.pants, C.boot, { shaft: 6, top: 4.8, sole: tone(C.boot, 0.6) }); torso(m, C.coat); skirt(m, (u, v) => (v < 0.1 ? C.coat2 : abs(u - 0.5) > 0.47 ? C.inner : mix(C.coat2, C.coat, v)), 11.4, 13.2, { pow: 1 }); arms(m, C.coat, C.coat, C.skin, { cuff: C.inner, r0: 4.3, r1: 3.8, r2: 3.5 });
    m.on(CHEST); belt(m, 0.4, 10.4, 1.8, C.belt); m.box(0, 0.4, 8.9, 2.4, 2.2, 1, C.metal, { gloss: 0.7 }); m.lathe([[4.8, 13.6], [7.4, 14], [7.8, 17.2], [5.4, 18.4]], C.inner, { sx: 1.02, sz: 0.94 }); m.slab([[-0.8, 2], [1.2, 2], [1.2, 14.6], [-0.8, 14.6]], 0.9, C.coat2, { m: Aff.make(0, 0, 8.3), line: 0 });
    for (const y of [4.4, 7.8, 11.2]) for (const s of [-1, 1]) m.ball(s * 3.6, y, 8.5 - abs(y - 7.8) * 0.12, 1.15, 1.15, 0.8, C.wood, { seg: 7, ring: 5 }); /* 木头扣子，一颗不少 */
    m.horn([[9, 15.6, 2], [3, 9.6, 9], [-8.6, 1.6, 6]], [1.4, 1.4, 1.4], C.belt, { flat: 0.5, up: [0, 0, 1], seg: 5 });
    m.on(UR).ball(-0.6, 1, 0, 6.6, 5.2, 6.4, C.metal, { e: 0.86, gloss: 0.8, seg: 12, ring: 7 }).lathe([[6.2, -1], [7, 0], [6.6, 1.2], [5.2, 1.4]], C.metal2, { m: Aff.make(-0.6, 0.2, 0), seg: 12, gloss: 0.6 }); m.on(FR).lathe([[3.9, 0.6], [4.7, 1.6], [4.6, 4.4], [3.9, 5]], C.metal2, { seg: 10, gloss: 0.6 });
    m.on(HIP).box(8.4, -5, 7.4, 2.4, 6.2, 1.2, C.wood, { m: Aff.make(0, 0, 0, 0, 0.5, 0) }); for (let i = 0; i < 4; i++) m.box(8.6, -8 + i * 2, 8.2, 1.7, 0.5, 0.8, C.wood2, { m: Aff.make(0, 0, 0, 0, 0.5, 0), line: 0, seg: 6, ring: 4 }); m.tube([6.4, 0, 7.6], [6.8, -2.4, 7.8], 0.4, 0.4, C.inner, { seg: 5, line: 0 }); /* 老师给的刻木 */
    face(m, C.skin, { eye: C.eye, brow: C.hair2, mad: 1.5, browY: 16.8 }); cap(m, C.hair, (t) => 1.34 - 0.3 * Math.max(0, cos(t)) + 0.38 * Math.max(0, -cos(t)), { k: 1.03, bump: (t, f) => 0.025 * sin(t * 6) * f });
    for (const [t, p, l, w, b] of [[0.7, 0.6, 7.4, 5.4, 0.16], [0.1, 0.5, 8, 5.8, 0.3], [-0.55, 0.7, 7.2, 5.2, 0.3], [1.5, 1, 6, 5, 0.3], [-1.5, 1, 6, 5, 0.3], [2.4, 0.8, 7, 5.4, 0.3], [-2.3, 0.8, 7, 5.4, 0.3], [Math.PI, 1.2, 6.4, 5.6, 0.34], [0.36, 1.02, 4.4, 4, 0.3], [-0.16, 1, 4.6, 4.2, 0.3], [-0.74, 1.08, 4.2, 3.8, 0.3]]) tuft(m, C.hair, t, p, l, w, b);
    m.on(WR); m.tube([0, -6, 0], [0, 4, 0], 1.6, 1.6, C.grip, { seg: 7 }); m.ball(0, -6.8, 0, 2, 1.8, 2, C.guard, { gloss: 0.8, seg: 8, ring: 6 }); m.horn([[0, -6.4, 0.4], [-5.4, -4, 0], [-6.4, 1, 0], [-3.4, 4.6, 0], [3.4, 4.6, 0]], [1, 1.3, 1.5, 1.6, 1], C.guard, { gloss: 0.8, seg: 6, up: [0, 0, 1] });
    m.slab([[-2, 5], [1.8, 5], [2.2, 18], [4, 31], [8.4, 45], [3.8, 40.4], [0, 31], [-1.8, 18]], 2, C.blade, { bevel: 0.9, edge: C.edge, gloss: 0.9 });
    m.on(X1); m.tube([0, -24, 0], [0, 40, 0], 1.3, 1.2, C.pole, { seg: 7 }); m.lathe([[1.5, 39], [2.6, 41], [0, 49]], C.metal, { seg: 7, gloss: 0.9 }); m.sheet((w, v) => { const u = 1 - w, tear = u > 0.9 ? 2.4 * sin(v * 19) : 0; return [1.1 * sin(u * 5), 38 - v * 17 - u * 1.6, -1 - u * 27 + tear]; }, 14, 10, (u, v) => (v < 0.14 || v > 0.86 ? C.hem : C.cloth), { thick: 0.9 });
  },
  hold: { R: [-14, 21, 9], a: [-0.2, 1.05, 0.2], L: [7, 17, -9], tw: -0.12 }, run: { R: [-15, 27, 4], a: [-0.5, 1.15, 0.2], L: [13, 20, 4], ln: 0.24 }, gait: { len: 10.6, up: 5, f: 1.02, twist: 0.12, arm: 0.5 }, nocape: 1, len: 45,
  extra(f, q) { put(f.B, X2, HIDE); put(f.B, X3, HIDE); if (f.away) { put(f.B, X1, HIDE); f.cloth = null; return; } const w = f.s.cp.x, M = Aff.mul(q.chest, Aff.make(4.6, 9, -10.4, 0.12 + w * 0.4 + 0.04 * sin(q.t * 2.3), 0.5, -0.2 + 0.03 * sin(q.t * 1.7))); q.world(X1, M); f.cloth = Aff.mul(q.root, M).slice(); }
});
/* 旗上刻了几道就红几道（长夜乱斗、长夜争锋的画面里叫一下） */
export function flagCuts(f, g, n, al = 1, hot = false) { if (!f.cloth || !(n > 0)) return; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const z = -5 - i * 4.1, a = Aff.at(f.cloth, s * 1.5, 34.2 - i * 0.24, z), b = Aff.at(f.cloth, s * 1.5, 25.6 - i * 0.24, z - 1.4); g.ribbon([[a[0], a[2], a[1], 1.35, al], [b[0], b[2], b[1], 1.1, al]], hot ? [226, 150, 30, 1] : [214, 52, 38, 1], g.over); } }
man("yangu", {
  C: { skin: "#e2c197", hair: "#5d5348", hair2: "#453d35", robe: "#8a7656", robe2: "#5e5140", inner: "#e6d8ba", sash: "#a4543a", straw: "#cfae69", straw2: "#a88748", stone: "#a09684", stone2: "#7d7363", gourd: "#c98f42", pants: "#5b4c38", boot: "#3d3226", wrap: "#8d7650", cape: "#4c4233", grip: "#6b4c34", blade: "#f1e9da", edge: "#c2442e", eye: "#4a3a2c" },
  make(m, C) {
    legs(m, C.pants, C.boot, { shaft: 5, sole: tone(C.boot, 0.6) }); torso(m, C.robe); skirt(m, (u, v) => (v < 0.14 ? C.robe2 : mix(C.robe2, C.robe, v)), 8.6, 12.8, { wave: (t) => 0.8 * sin(t * 5) }); arms(m, C.robe, C.skin, C.skin, { r0: 4.3, r1: 3.7, r2: 3.2 });
    for (const b of [FR, FL]) m.on(b).lathe([[3.9, -1.2], [4.8, 0], [4.8, 1.8], [3.7, 2.6]], C.robe2, { seg: 10 }); /* 挽起来的袖口 */
    m.on(CHEST).slab([[-4.6, 16], [4.6, 16], [0, 5]], 1.2, C.inner, { m: Aff.make(0, 0, 7.6, -0.08), line: 0 }); m.horn([[5.6, 16, 5.4], [1.4, 9, 9], [-5, 3, 8.2]], [1.5, 1.5, 1.5], C.robe2, { flat: 0.5, up: [0, 0, 1], seg: 5 }); m.horn([[-5.6, 16, 5.4], [-1.6, 9.4, 8.7], [0, 7, 8.9]], [1.4, 1.4, 1], C.robe2, { flat: 0.5, up: [0, 0, 1], seg: 5 });
    belt(m, 0, 10.3, 2, C.sash); m.horn([[-6.4, 0, 8], [-7.4, -5, 9.4], [-6.6, -11, 9.4]], [1.9, 2.1, 0.8], C.sash, { flat: 0.4, up: [0, 0, 1] });
    m.on(HIP).ball(11, -3.6, 4.4, 3.7, 3.9, 3.7, C.gourd, { gloss: 0.5, seg: 11, ring: 8 }).ball(11, 1.2, 4.4, 2.3, 2.4, 2.3, C.gourd, { gloss: 0.5, seg: 9, ring: 6 }); m.tube([11, 3, 4.4], [11, 5, 4.4], 0.9, 0.7, C.sash, { seg: 6 });
    m.on(UL).ball(0.6, 0.8, 0, 6.6, 5, 6.4, C.stone, { e: 0.6, seg: 8, ring: 5 }).ball(2.6, 4, 0.6, 4.6, 2.6, 4.8, C.stone2, { e: 0.6, seg: 7, ring: 4 });
    cape(m, C.cape, 20, 6.6, 9.6, { edge: (u) => 4 * abs(sin(u * 11)), back: tone(C.cape, 0.8) });
    m.on(CHEST).lathe([[14.6, -0.8], [14.8, 0], [10, 3.2], [4.6, 7], [0, 9.4]], (u, v) => (Math.floor(v * 5) % 2 ? C.straw2 : C.straw), { m: Aff.make(0, 6.4, -9.6, -Math.PI / 2 + 0.16), seg: 18 }); m.horn([[-6, 15.6, -7], [-8, 16.4, 0], [-3.4, 12.6, 8.4]], [0.7, 0.7, 0.7], C.straw2, { seg: 5 });
    face(m, C.skin, { eye: C.eye, brow: C.hair2, mad: 0.8 }); cap(m, C.hair, (t) => 1.42 - 0.42 * Math.max(0, cos(t)) ** 1.5 + 0.4 * Math.max(0, -cos(t)), { k: 1.02 }); for (const [t, p, l, w, b] of [[0.5, 0.85, 4.4, 4.4, 0.34], [-0.42, 0.85, 4.8, 4.6, 0.34], [1.5, 1.15, 4.6, 4.4, 0.4], [-1.5, 1.15, 4.6, 4.4, 0.4]]) tuft(m, C.hair, t, p, l, w, b);
    m.on(HEAD).lathe([[4.2, 0], [4.4, 1.4], [3.4, 2.2]], C.sash, { m: Aff.make(0, 26, -4.6, -0.35), seg: 10 }); m.ball(0, 30, -6.2, 5, 4.6, 4.8, C.hair, { seg: 10, ring: 7 }); m.horn([[2, 32, -7], [4.6, 36, -8], [7, 36.6, -9]], [1.8, 1.4, 0.3], C.hair, { flat: 0.6 });
    m.on(WR); m.tube([0, -9, 0], [0, 6, 0], 1.7, 1.7, C.grip, { seg: 7 }); for (const y of [-6.6, -3.4, 3.2]) m.lathe([[1.8, y - 0.9], [2.2, y], [1.8, y + 0.9]], C.inner, { seg: 7, line: 0 }); m.ball(0, -9.6, 0, 2, 1.6, 2, C.stone2, { seg: 7, ring: 5 });
    m.slab([[-2.4, 6], [2.6, 6], [2.8, 30], [4.8, 44], [5.6, 50], [0.6, 45], [-2.2, 32]], 2, C.blade, { bevel: 0.8, edge: tone(C.blade, 0.9), gloss: 0.8 }); m.slab([[2, 8], [2.9, 8], [3.1, 30], [5, 43.4], [5.4, 47.6], [4.2, 43], [2.3, 30]], 1.7, C.edge, { bevel: 0.2, line: 0, emit: 0.5 });
  },
  hold: { R: [-9, 18, 10], a: [-2.5, -0.5, 0], th: 0.9, ln: 0.08, hd: [0.1, 0] }, run: { R: [-14, 19, 0], a: [-2.7, -0.05, 0], th: 0, L: [14, 20, 4], ln: 0.24 }, gait: { len: 11, up: 5, f: 0.98, twist: 0.16 }, len: 48
});

/* 喜灵：一头浅色卷发翘着一根呆毛、眯眼笑、金袍外披着百衲披肩，弯头拐杖上挂着会笑的光球 */
man("xiling", {
  C: { skin: "#fbe6c8", hair: "#efe7d6", hair2: "#d3c7ac", robe: "#f2c04e", robe2: "#cf9330", belt: "#a8563a", boot: "#d8853a", wood: "#a86a3c", ball: "#ffd64a", pants: "#8a5a3a", bell: "#ffe9a0", stitch: "#fff8e0" },
  make(m, C) {
    legs(m, C.pants, C.boot, { w: 4.6, h: 3.4 }); m.on(CHEST); torso(m, C.robe); skirt(m, (u, v) => mix(C.robe2, C.robe, v), 9.6, 14, { drop: (t, v) => (v < 0.14 ? 2 * abs(sin(t * 4)) : 0), seg: 28 }); arms(m, C.robe, C.robe, C.skin, { cuff: C.belt, r0: 4.2, r1: 4 }); m.on(CHEST); belt(m, 0.6, 10.3, 1.6, C.belt); m.ball(0, 0.4, 9.2, 2.3, 2.4, 1.6, C.bell, { gloss: 1, seg: 9, ring: 6, emit: 0.3 });
    patchwork(m, [[13.4, 5.6], [13, 8], [11.6, 12], [8.4, 16.2], [5, 18.2]], 10, PATCH, { rows: 3, stitch: C.stitch, sz: 0.94 }); m.on(CA, null, CB, (x, y) => (-y / 24 - 0.25) / 0.75); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x0 = -10 + i * 5, y0 = -1 - j * 5.4, w = 1 + j * 0.13; m.sheet((u, v) => [(x0 + (1 - u) * 5) * w, y0 - v * 5.4 - (j === 3 ? 2.4 * ((i % 2 ? u : 1 - u)) : 0), -3 - j * 0.6 - v * 0.6 + 0.03 * ((x0 + (1 - u) * 5) ** 2)], 2, 2, PATCH[(i * 3 + j * 2) % 7], { thick: 1.3 }); }
    face(m, C.skin, { shut: 1, blush: "#ff9f86", smile: 0.24, up: 1.6, mouth: "#a8443a" }); m.on(HEAD); const L = (x, y, z, r) => m.ball(x, y, z, r, r * 0.94, r, C.hair, { seg: 11, ring: 8 }); L(0, 21, -3, 12.6); for (const [t, p, r] of [[0.0, 0.62, 6], [0.62, 0.72, 6.2], [-0.62, 0.72, 6.2], [1.2, 1.02, 6.4], [-1.2, 1.02, 6.4], [1.85, 1.2, 7], [-1.85, 1.2, 7], [2.5, 1.1, 7.6], [-2.5, 1.1, 7.6], [Math.PI, 1.0, 7.8], [Math.PI, 1.62, 6.8], [2.5, 1.72, 6], [-2.5, 1.72, 6], [1.75, 1.7, 5], [-1.75, 1.7, 5]]) { const [x, y, z] = scalp(t, p, 1.0); L(x, y, z, r); }
    for (const [t, q] of [[0.3, 0.9], [-0.34, 0.92]]) { const [x, y, z] = scalp(t, q, 1.08); m.ball(x, y, z, 4.4, 3.8, 3.4, C.hair, { seg: 9, ring: 7 }); } m.on(HEAD, null, TOP, (x, y) => (y - 30) / 8); m.horn([[0, 30, -1], [2, 36, 0], [6.4, 41, 0], [10.6, 39.4, 0], [10, 35, 0], [6.8, 35.4, 0]], [2.2, 2, 1.9, 1.7, 1.3, 0.5], C.hair, { seg: 7, up: [0, 0, 1] });
    m.on(WR); m.tube([0, -19, 0], [0, 21, 0], 1.9, 2, C.wood, { seg: 8 }); m.horn([[0, 20, 0], [0, 28, 0], [4, 34, 0], [10.6, 34.6, 0], [14.8, 30, 0], [14.6, 24.4, 0]], [2, 2.1, 2.3, 2.3, 2.1, 1.4], C.wood, { seg: 8, up: [0, 0, 1] }); m.lathe([[2.2, -17], [2.8, -16], [2.8, -13], [2.2, -12.4]], C.ball, { seg: 9, gloss: 0.8 }); orbMesh(m, 8.4, 24.4, 0, 6, C.ball);
  },
  hold: { R: [-14, 22, 9], a: [0.1, 1.5, 1.4], L: [13.5, 23, 5], rl: -0.03 }, run: { R: [-15, 22, 5], a: [0.5, 0.95, 1.3], L: [15, 24, 2], ln: 0.12 }, gait: { len: 10, up: 7, f: 1.0, twist: 0.2, hop: 3.4, sway: 0.08 }, topAt: [0, 29, -1], len: 32, capeAt: [0, 14.6, -8]
});
/* 会笑的光球：喜灵的拐杖上挂着，丢出去的也是它 */
export function orbMesh(m, x, y, z, r, c) { m.ball(x, y, z, r, r, r, c, { seg: 14, ring: 10, emit: 0.55, gloss: 0.6 }); for (const f of [1, -1]) { for (const s of [-1, 1]) m.horn([[x + s * r * 0.55, y + r * 0.12, z + f * r * 0.86], [x + s * r * 0.36, y + r * 0.36, z + f * r * 0.92], [x + s * r * 0.16, y + r * 0.12, z + f * r * 1.02]], [r * 0.07, r * 0.13, r * 0.07], "#8a4a1c", { line: 0, seg: 5 }); m.horn([[x - r * 0.42, y - r * 0.2, z + f * r * 0.92], [x, y - r * 0.5, z + f * r * 0.92], [x + r * 0.42, y - r * 0.2, z + f * r * 0.92]], [r * 0.07, r * 0.14, r * 0.07], "#8a4a1c", { line: 0, seg: 5 }); } }

/* ================= 出招的动作 =================
   每一招三个姿势：往后收、打出去、甩过头；后一个没写的地方照前一个。普攻是 "0" "1" "2"，大招 sup，别的名字是各人自己的。
   when：不按三段走，自己写做到几成的时候摆到哪个姿势 */
const V = 1.57; /* 刀刃竖过来 */
const ACTS = {
  lenie: {
    0: [{ R: [-17, 23, -4], a: [-2.3, 0.35, 0], tw: -0.75, sp: -0.25, ln: 0.08, st: 0.4 }, { R: [-8, 22, 14], a: [-0.55, 0.02, 0], tw: 0, sp: 0, ln: 0.22, st: 0.8 }, { R: [9, 21, 11], a: [1.9, -0.05, 0], tw: 0.8, sp: 0.35 }],
    1: [{ R: [10, 23, 5], a: [2.2, 0.3, 0], tw: 0.75, sp: 0.25, st: -0.3 }, { R: [2, 22, 15], a: [0.5, 0, 0], tw: 0, sp: 0, ln: 0.2, st: -0.7 }, { R: [-17, 22, 5], a: [-1.95, 0, 0], tw: -0.7, sp: -0.3 }],
    2: [{ R: [-4, 41, 0], a: [0.1, 1.95, V], th: 1, ln: -0.25, hy: 1.5, up: 5 }, { R: [-3, 25, 16], a: [0, 0.35, V], ln: 0.35, st: 1, up: 0, hy: -1 }, { R: [-2, 14, 15], a: [0, -0.35, V], ln: 0.6, hy: -4, st: 1.1 }],
    sup: [{ R: [-16, 27, -7], a: [-2.7, 0.5, 0], tw: -0.95, sp: -0.7, hy: -2.5, ln: 0.15, st: 0.5 }, { R: [-6, 24, 15], a: [-0.4, 0.1, 0], tw: 0, sp: 0.1, ln: 0.25, st: 1, up: 3 }, { R: [10, 27, 9], a: [2.4, 0.4, 0], tw: 0.95, sp: 0.8, ln: 0.15 }]
  },
  weijie: {
    0: { when: [0.07, 0.17, 0.27, 0.36, 0.46, 0.56, 0.7], poses: [{ R: [-10, 25, 6], a: [0, 0.1, 0], tw: -0.2, st: 0.8, L: [11, 27, -12], ln: 0.1 }, { R: [-6, 26, 21], a: [-0.13, 0.03, 0], tw: 0.55, hz: 4, st: 1.1, ln: 0.24 }, { R: [-9, 25, 9], a: [0.05, 0.08, 0], tw: 0.1, hz: 2 }, { R: [-5, 24, 21], a: [0.1, 0, 0], tw: 0.55, hz: 5, ln: 0.26 }, { R: [-9, 26, 9], a: [0, 0.1, 0], tw: 0.1, hz: 3 }, { R: [-6, 27, 22], a: [0, 0.06, 0], tw: 0.62, hz: 6, st: 1.25, ln: 0.3 }, { R: [-6, 27, 20], a: [0, 0.1, 0], tw: 0.5, hz: 5 }] },
    sup: [{ R: [-7, 20, 10], a: [0, 1.3, 0], hy: -3, ln: 0.15 }, { R: [-6, 44, 3], a: [0, V, 0], L: [8, 43, 3], ln: -0.18, up: 6, hy: 0 }, { R: [-6, 44, 3], up: 3 }]
  },
  selians: {
    0: [{ R: [-13, 22, -7], a: [-2.4, 0.12, 0], th: 1, tw: -0.8, sp: -0.7, hy: -2, st: 0.4 }, { R: [-6, 21, 14], a: [-0.4, 0, 0], tw: 0, sp: 0, ln: 0.2, st: 0.9 }, { R: [8, 21, 10], a: [1.9, 0, 0], tw: 0.8, sp: 1.1, ln: 0.15 }],
    1: [{ R: [8, 22, 2], a: [2.3, 0.12, 0], th: 1, tw: 0.8, sp: 0.7, hy: -2, st: -0.4 }, { R: [0, 21, 14], a: [0.4, 0, 0], tw: 0, sp: 0, ln: 0.2, st: -0.9 }, { R: [-14, 21, 6], a: [-1.9, 0, 0], tw: -0.8, sp: -1.1, ln: 0.15 }],
    sup: [{ R: [-4, 43, -3], a: [0, 1.9, V], th: 1, ln: -0.3, hy: 2, up: 4 }, { R: [-3, 23, 17], a: [0, 0, V], ln: 0.5, hy: -4, st: 1, up: 0 }, { R: [-3, 12, 16], a: [0, -0.5, V], ln: 0.7, hy: -6, st: 1.2 }]
  },
  ximeng: {
    0: [{ L: [4, 27, 18], b: [-V, 0.22, V], tw: -0.8, st: -0.6, R: [-8, 28, 4] }, { L: [4, 27, 19], tw: -0.9 }, { R: [-18, 29, -5], tw: -0.75, L: [4, 26, 18], b: [-V, 0.1, V] }],
    2: [{ L: [4, 26, 18], b: [-V, 0.22, V], tw: -0.9, st: -1, hy: -3, ln: 0.12, R: [-8, 28, 4] }, { L: [4, 26, 19], tw: -1 }, { R: [-19, 31, -7], tw: -0.8, L: [4, 24, 18], b: [-V, 0, V], hy: -2 }],
    sup: [{ L: [4, 27, 18], b: [-V, 0.3, V], tw: -1, st: -1.2, hy: -5, ln: 0.16, R: [-8, 28, 4] }, { L: [4, 27, 19], hy: -5.5 }, { R: [-20, 34, -9], tw: -0.6, L: [6, 26, 16], b: [-V, 0.1, V], hy: 1, ln: -0.3, up: 4 }]
  },
  xiancai: {
    0: [{ R: [-16, 25, -4], a: [-2.1, 0.2, 0], L: [14, 22, 3], b: [1.2, 0.1, 0], tw: -0.6, ln: 0.18, st: 0.6 }, { R: [-3, 23, 15], a: [0.1, 0, 0], L: [16, 23, -3], b: [2, 0.1, 0], tw: 0.1 }, { R: [9, 21, 10], a: [1.8, -0.1, 0], L: [-5, 23, 13], b: [-1.4, 0, 0], tw: 0.5 }],
    1: [{ L: [16, 25, -4], b: [2.1, 0.2, 0], R: [-14, 22, 3], a: [-1.2, 0.1, 0], tw: 0.6, ln: 0.18, st: -0.6 }, { L: [3, 23, 15], b: [-0.1, 0, 0], R: [-16, 23, -3], a: [-2, 0.1, 0], tw: -0.1 }, { L: [-9, 21, 10], b: [-1.8, -0.1, 0], R: [5, 23, 13], a: [1.4, 0, 0], tw: -0.5 }],
    2: [{ R: [-12, 39, -3], a: [-0.4, 1.9, V], L: [12, 39, -3], b: [0.4, 1.9, V], ln: -0.2, up: 6 }, { R: [-6, 24, 16], a: [0.4, 0.2, V], L: [6, 24, 16], b: [-0.4, 0.2, V], ln: 0.35, up: 2, st: 0.8 }, { R: [4, 14, 14], a: [1, -0.5, V], L: [-4, 14, 14], b: [-1, -0.5, V], ln: 0.55, up: 0, hy: -4 }],
    sup: [{ R: [-4, 22, 13], a: [0.9, 0.7, 0], L: [4, 22, 13], b: [-0.9, 0.7, 0], hy: -5, ln: 0.4 }, { R: [-17, 37, 2], a: [-0.9, 1, 0], L: [17, 37, 2], b: [0.9, 1, 0], hy: 1, ln: -0.2, up: 8 }, { up: 3 }]
  },
  yanxin: {
    0: [{ R: [-5, 42, -5], a: [0.1, 2.15, V], th: 1, ln: -0.32, hy: 2, up: 2 }, { R: [-3, 21, 18], a: [0, -0.2, V], ln: 0.5, hy: -4, st: 1, up: 0 }, { R: [-3, 14, 17], a: [0, -0.46, V], ln: 0.68, hy: -6 }],
    1: [{ R: [6, 40, -4], a: [-0.5, 2.1, V], th: 1, ln: -0.28, tw: 0.4, hy: 2 }, { R: [-2, 21, 18], a: [0.05, -0.2, V], ln: 0.5, tw: 0, hy: -4, st: -1 }, { R: [-4, 14, 17], a: [0.1, -0.46, V], ln: 0.68, hy: -6 }],
    sup: [{ R: [-6, 34, 8], a: [0, V, 0], L: [8, 30, 8], ln: 0.1 }, { R: [-6, 20, 11], a: [2.5, 0.9, V], L: [9, 20, 11], ln: 0.6, hy: -7 }, { hy: -8, ln: 0.66 }]
  },
  chaolin: {
    0: [{ R: [-16, 27, -5], a: [-1.3, 1.2, 1.2], tw: -0.55, ln: 0.02 }, { R: [-6, 26, 18], a: [0, 0.35, 1.2], tw: 0.35, st: 0.7, ln: 0.18, L: [13, 24, 2] }, { R: [-3, 25, 18], a: [0.35, 0.18, 1.2], tw: 0.45 }],
    1: [{ R: [6, 29, 6], a: [1.5, 1.2, 1.2], tw: 0.5 }, { R: [-3, 26, 18], a: [0, 0.35, 1.2], tw: -0.1, st: -0.6, ln: 0.16, L: [13, 26, 0] }, { R: [-10, 25, 16], a: [-0.45, 0.18, 1.2], tw: -0.35 }],
    2: [{ R: [-13, 12, 0], a: [-0.7, -0.35, 1.2], ln: 0.35, hy: -3, tw: -0.4 }, { R: [-5, 34, 15], a: [0, 0.8, 1.2], ln: -0.08, up: 4, hy: 0, tw: 0.3, L: [13, 32, 7] }, { R: [-4, 40, 10], a: [0.1, 1.2, 1.2], up: 2 }],
    sup: [{ R: [-14, 13, -4], a: [-0.8, -0.2, 1.2], L: [14, 13, -4], ln: 0.4, hy: -4 }, { R: [-10, 37, 13], a: [0, 0.95, 1.2], L: [11, 37, 13], ln: -0.12, up: 5, hy: 0 }, { R: [-9, 29, 18], a: [0, 0.4, 1.2], L: [10, 29, 18], ln: 0.24, up: 0, st: 0.7 }]
  },
  tengxi: {
    0: [{ R: [-17, 33, -9], a: [-2.5, 1, 0], tw: -0.75, ln: -0.1, L: [14, 26, 6] }, { R: [-4, 29, 18], a: [0, 0.2, 0], tw: 0.45, ln: 0.26, st: 0.8 }, { R: [7, 21, 14], a: [0.95, -0.2, 0], tw: 0.7, L: [15, 24, -6] }],
    1: [{ R: [9, 33, 2], a: [2.5, 1, 0], tw: 0.75, ln: -0.05 }, { R: [-2, 28, 18], a: [0, 0.2, 0], tw: -0.1, ln: 0.24, st: -0.7 }, { R: [-16, 22, 9], a: [-0.95, -0.1, 0], tw: -0.6, L: [14, 28, 4] }],
    2: [{ R: [-16, 26, 2], a: [-1.6, 0.2, 0], tw: -0.4, sp: -0.5, hy: -2 }, { R: [-17, 28, 5], a: [-0.9, 0.05, 0], sp: 1.6, L: [17, 28, 3], up: 6, hy: 0 }, { R: [-16, 26, 6], a: [-0.7, 0.05, 0], sp: 6.28, up: 2, tw: 0 }],
    sup: [{ R: [-8, 20, 10], L: [8, 20, 10], hy: -4, ln: 0.3 }, { R: [-16, 40, 2], a: [-0.6, 1.3, 0], L: [16, 40, 2], up: 11, ln: -0.18, hy: 0 }, { up: 5 }]
  },
  chenluo: {
    0: [{ R: [-14, 32, 8], a: [-0.7, 1.1, 0], tw: -0.35 }, { R: [-5, 30, 19], a: [0.15, 0.4, 0], tw: 0.35, st: 0.4, ln: 0.12 }, { R: [-10, 27, 18], a: [-0.4, 0.15, 0], tw: 0.2 }],
    1: [{ R: [2, 32, 10], a: [0.9, 1, 0], tw: 0.35 }, { R: [-7, 31, 19], a: [-0.15, 0.45, 0], tw: -0.1, st: -0.4, ln: 0.12 }, { R: [-3, 26, 19], a: [0.4, 0.15, 0], tw: 0.1 }],
    2: [{ R: [-9, 20, 8], a: [0, 1.2, 0], hy: -4, ln: 0.3, L: [9, 20, 8] }, { R: [-6, 45, 3], a: [0, V, 0], L: [15, 38, 3], up: 6, ln: -0.14, hy: 0 }, { up: 2 }],
    sup: [{ R: [-9, 20, 8], a: [0, 1.2, 0], hy: -4, ln: 0.3, L: [9, 20, 8] }, { R: [-6, 45, 3], a: [0, V, 0], L: [15, 38, 3], up: 6, ln: -0.14, hy: 0 }, { up: 2 }]
  },
  kairi: {
    0: [{ R: [-18, 25, 1], a: [-2, 0.12, 0], tw: -0.6, sp: -0.15 }, { R: [-7, 25, 16], a: [-0.4, 0, 0], tw: 0.05, sp: 0, st: 0.6, ln: 0.1 }, { R: [7, 24, 14], a: [1.7, 0, 0], tw: 0.6, sp: 0.2 }],
    1: [{ R: [9, 25, 7], a: [2, 0.12, 0], tw: 0.6, sp: 0.15 }, { R: [-1, 25, 17], a: [0.4, 0, 0], tw: 0, sp: 0, st: -0.6, ln: 0.1 }, { R: [-17, 24, 8], a: [-1.7, 0, 0], tw: -0.6, sp: -0.2 }],
    2: [{ R: [-17, 32, -3], a: [-2.2, 0.6, 0.5], tw: -0.8, sp: -0.4, hy: -2 }, { R: [-6, 25, 17], a: [-0.3, 0.05, 0.3], tw: 0, sp: 0, st: 1, ln: 0.2, hy: -1 }, { R: [9, 18, 13], a: [1.9, -0.2, 0], tw: 0.85, sp: 0.5, ln: 0.25 }],
    cmd: [{ R: [-15, 30, -2], a: [-0.6, 1.3, 0], tw: -0.5 }, { R: [-4, 29, 20], a: [0, 0.08, 0], tw: 0.5, st: 0.8, ln: 0.15 }, { R: [-4, 29, 20] }],
    sup: [{ R: [-10, 22, 9], a: [0, 1.2, 0], hy: -4, ln: 0.2 }, { R: [-9, 45, 3], a: [0, V, 0], L: [16, 37, 6], hy: 0, ln: -0.16, up: 5 }, { up: 0 }]
  },
  gaoerde: {
    0: [{ R: [-15, 25, -9], a: [0, 0.06, 0], tw: -0.55, L: [7, 22, 14] }, { R: [-8, 25, 20], a: [0, 0, 0], tw: 0.45, hz: 4, st: 1, ln: 0.18, L: [11, 22, 9] }, { R: [-9, 25, 18] }],
    1: [{ R: [-15, 21, -9], a: [0.05, 0.12, 0], tw: -0.55, L: [7, 22, 14] }, { R: [-8, 22, 20], a: [0.06, -0.06, 0], tw: 0.45, hz: 5, st: 1.1, ln: 0.24, L: [11, 22, 9] }, { R: [-9, 22, 18] }],
    2: [{ L: [10, 24, 3], b: [0.3, 1.5, 0], tw: 0.55, R: [-14, 20, -5], a: [0, 0.6, 0], hy: -2 }, { L: [1, 26, 20], b: [0, 1.5, 0], tw: -0.55, hz: 6, st: -1.1, ln: 0.32 }, { L: [1, 26, 19] }],
    sup: [{ L: [6, 34, 6], b: [0, 1.5, 0], R: [-13, 32, 2], a: [0, 1.4, 0], ln: -0.1, up: 3 }, { L: [3, 22, 16], b: [0, 1.52, 0], R: [-14, 21, 0], a: [0.1, 0.35, 0], ln: 0.22, hy: -3, st: -0.9, up: 0 }, {}]
  },
  pulis: {
    0: [{ R: [-17, 31, -10], a: [0.05, 0.12, 0], tw: -0.8, ln: -0.05, st: -0.3, L: [9, 26, 14] }, { R: [-5, 29, 19], a: [0, 0, 0], tw: 0.55, st: 0.9, ln: 0.26, L: [14, 22, -4] }, { R: [-3, 26, 19], tw: 0.6 }],
    1: [{ R: [-15, 16, -9], a: [0.05, -0.1, 0], tw: -0.8, ln: 0.15, st: -0.3, L: [9, 26, 14] }, { R: [-5, 27, 19], a: [0, 0.05, 0], tw: 0.55, st: 0.9, ln: 0.2, L: [14, 22, -4] }, { R: [-3, 31, 18], tw: 0.6 }],
    sup: [{ R: [-6, 26, 12], a: [0.8, 0.8, 0], L: [6, 26, 12], hy: -3, sp: -0.4 }, { R: [-17, 33, 0], a: [-1.4, 0.5, 0], L: [17, 33, 0], sp: 3, up: 5, hy: 0 }, { sp: 6.28, up: 0 }]
  },
  meimo: {
    0: [{ R: [-15, 36, -4], a: [-1.1, 1.3, 0], tw: -0.6, ln: -0.1, L: [11, 22, 8] }, { R: [-5, 26, 18], a: [0, 0.1, 0], tw: 0.3, st: 0.75, ln: 0.2, L: [14, 21, -3] }, { R: [7, 17, 15], a: [0.9, -0.35, 0], tw: 0.6, ln: 0.26 }],
    1: [{ R: [8, 17, 9], a: [1.6, -0.3, 0], tw: 0.6, ln: 0.12, L: [12, 24, 3] }, { R: [-2, 26, 18], a: [0.1, 0.15, 0], tw: 0, st: -0.75, ln: 0.12 }, { R: [-14, 35, 10], a: [-0.8, 0.9, 0], tw: -0.5, ln: -0.04, up: 1 }],
    2: [{ R: [-6, 42, 0], a: [0, 1.9, 0], th: 1, ln: -0.24, hy: 1, up: 4 }, { R: [-4, 24, 18], a: [0, 0, 0], th: 1, ln: 0.38, st: 1, up: 0, hy: -2.5 }, { R: [-4, 14, 17], a: [0, -0.5, 0], ln: 0.55, hy: -4.4, st: 1.1 }],
    sup: [{ R: [-10, 22, 11], a: [-0.3, 0.6, 0], L: [8, 22, 13], hy: -3, ln: 0.26, hd: [0, 0.2] }, { R: [-16, 38, 5], a: [-0.5, 1.2, 0], L: [16, 34, 7], ln: -0.16, up: 5, hy: 0, hd: [0, -0.18] }, { up: 2 }]
  },
  huona: { /* 斜劈、平抹、弓步直刺；flag 插旗，pull 拔旗转着扫一圈 */
    0: [{ R: [-15, 38, -3], a: [-0.9, 1.7, 0.4], tw: -0.6, ln: -0.08, L: [12, 22, 6] }, { R: [-3, 25, 18], a: [0.1, 0.1, 0.4], tw: 0.35, st: 0.8, ln: 0.22, L: [10, 18, -8] }, { R: [9, 15, 13], a: [1.3, -0.5, 0.4], tw: 0.65, ln: 0.26 }],
    1: [{ R: [10, 25, 6], a: [2, 0.1, 1.4], tw: 0.65, L: [10, 20, -6] }, { R: [-2, 26, 19], a: [0, 0.05, 1.4], tw: 0, st: -0.75, ln: 0.14 }, { R: [-17, 26, 8], a: [-1.6, 0.05, 1.4], tw: -0.6, L: [12, 21, 0] }],
    2: [{ R: [-14, 27, -9], a: [0.05, 0.05, 0], tw: -0.75, hy: -1.5, st: -0.3, L: [8, 26, 14] }, { R: [-4, 27, 20], a: [0, 0, 0], tw: 0.55, st: 1.2, ln: 0.3, hy: -3.5, L: [13, 21, -11] }, { R: [-4, 27, 20], a: [0, 0, 0], tw: 0.55, st: 1.2, ln: 0.3, hy: -3.5 }],
    flag: [{ R: [-6, 42, 6], a: [0, 1.6, 0], L: [5, 44, 6], ln: -0.2, up: 5 }, { R: [-6, 18, 15], a: [0, 1.5, 0], L: [5, 22, 15], ln: 0.4, hy: -4, up: 0, st: 0.8 }, { R: [-13, 21, 10], L: [6, 24, 14], ln: 0.12, hy: -1 }],
    pull: [{ R: [-14, 24, -4], a: [-2.2, 0.1, 1.4], L: [6, 22, 14], tw: -0.7, sp: -0.5, hy: -2 }, { R: [-4, 26, 19], a: [0, 0.05, 1.4], tw: 0.3, sp: 3.1, ln: 0.12, st: 0.5 }, { R: [-14, 26, 10], a: [-1.2, 0.2, 1.4], tw: -0.2, sp: 6.28 }],
    sup: [{ R: [-13, 18, 4], a: [-0.2, 0.7, 0], L: [4, 24, 12], hy: -3, ln: 0.2, st: -0.6, hd: [0, 0.16] }, { R: [-15, 43, 6], a: [-0.2, 1.5, 0], L: [4, 25, 11], ln: -0.12, hy: 0, st: 1.1, up: 3, hd: [0, -0.16] }, { R: [-15, 42, 6], a: [-0.2, 1.45, 0], st: 1, up: 0 }]
  },
  beike: { /* 横着扫一整圈、枪竖起来上下转一整圈、端平了捅出去；clear 清路：先横一圈，跳起来再竖一圈 */
    0: [{ R: [-15, 23, -5], a: [-2.3, 0.02, 0], th: 1, tw: -0.8, sp: -0.4, hy: -1.5 }, { R: [-3, 23, 16], a: [-0.1, 0, 0], tw: 0.1, sp: 2.6, ln: 0.12, st: 0.6 }, { R: [-8, 20, 13], a: [0.1, -0.1, 0], tw: -0.2, sp: 6.28, ln: 0.08 }],
    1: [{ R: [-9, 35, -2], a: [0, 2.7, 0], th: 1, tw: -0.25, ln: -0.08, up: 2 }, { R: [-4, 33, 16], a: [0, 0, 0], tw: 0.2, ln: 0.16, st: 0.8, up: 7 }, { R: [-8, 31, 5], a: [0, -5.7, 0], tw: 0, ln: 0.08, st: 0.6, up: 0 }],
    2: [{ R: [-13, 21, -6], a: [0, 0, 0], th: 1, tw: -0.7, hy: -2, st: 0.4 }, { R: [-5, 23, 20], a: [0, 0, 0], th: 0.9, tw: 0.45, st: 1.25, ln: 0.34, hy: -3, hz: 5 }, { R: [-6, 22, 18], a: [0, 0, 0], tw: 0.35, st: 1.2, ln: 0.3, hy: -3 }],
    clear: { when: [0.07, 0.16, 0.34, 0.52, 0.8], poses: [{ R: [-15, 22, -5], a: [-2.3, 0.02, 0], th: 1, tw: -0.85, sp: -0.5, hy: -2.4 }, { R: [-3, 23, 16], a: [-0.1, 0, 0], tw: 0.1, sp: 2.8, hy: -1, ln: 0.1 }, { R: [-9, 36, -2], a: [0, 2.7, 0], tw: -0.25, sp: 6.28, ln: -0.1, hy: 0, up: 8 }, { R: [-4, 34, 17], a: [0, 0, 0], tw: 0.2, ln: 0.2, up: 13 }, { R: [-6, 27, 10], a: [0, -5.9, 0], tw: 0.1, ln: 0.24, st: 1.1, hy: -3, up: 0 }] },
    sup: [{ R: [-8, 17, 11], a: [0, 1.1, 0], th: 1, hy: -3, ln: 0.2, hd: [0, 0.16] }, { R: [-11, 40, 7], a: [-0.1, 1.45, 0], th: 0, L: [14, 24, 8], up: 3, ln: -0.14, hy: 0, st: 0.6, hd: [0, -0.16] }, { R: [-12, 30, 9], a: [-0.1, 1.5, 0], up: 0, st: 0.7 }]
  },
  yangu: {
    0: [{ R: [-16, 23, -5], a: [-2.4, 0.15, 0], th: 1, tw: -0.75, sp: -0.25, hy: -1.5, st: 0.4 }, { R: [-6, 22, 15], a: [-0.45, 0.05, 0], tw: 0, sp: 0, ln: 0.2, st: 0.85 }, { R: [9, 24, 10], a: [1.9, 0.25, 0], tw: 0.75, sp: 0.3 }],
    1: [{ R: [9, 23, 4], a: [2.3, 0.2, 0], th: 1, tw: 0.75, sp: 0.25, hy: -1.5, st: -0.3 }, { R: [0, 22, 15], a: [0.45, 0, 0], tw: 0, sp: 0, ln: 0.2, st: -0.8 }, { R: [-16, 21, 6], a: [-1.9, -0.1, 0], tw: -0.7, sp: -0.3 }],
    2: [{ R: [-4, 42, -2], a: [0.1, 2, -V], th: 1, ln: -0.28, hy: 1.5, up: 3 }, { R: [-3, 23, 17], a: [0, 0.1, -V], ln: 0.42, st: 1, up: 0, hy: -2.5 }, { R: [-3, 13, 16], a: [0, -0.42, -V], ln: 0.62, hy: -5, st: 1.1 }],
    sup: [{ R: [-13, 16, -6], a: [-2.9, -0.1, -V], th: 1, tw: -0.5, ln: 0.3, hy: -5, st: 0.8 }, { R: [-3, 27, 18], a: [0, 0.3, -V], ln: 0.36, tw: 0, hy: -1, st: 1.2, up: 2 }, { R: [-3, 11, 16], a: [0, -0.5, -V], ln: 0.72, hy: -6, up: 0, st: 1.3 }]
  },
  xiling: {
    0: [{ R: [-16, 29, -7], a: [-2.1, 0.8, 1.2], tw: -0.65, ln: -0.05 }, { R: [-5, 24, 18], a: [0, 0.08, 1.2], tw: 0.35, st: 0.7, ln: 0.15 }, { R: [8, 30, 12], a: [1.5, 0.8, 1.2], tw: 0.7, up: 2 }],
    1: [{ R: [9, 30, 3], a: [2, 0.9, 1.2], tw: 0.65 }, { R: [-1, 24, 18], a: [0, 0.08, 1.2], tw: -0.1, st: -0.7, ln: 0.15 }, { R: [-16, 30, 8], a: [-1.4, 0.8, 1.2], tw: -0.6, up: 2 }],
    2: [{ R: [-6, 42, -4], a: [0, 2, 1.2], ln: -0.22, up: 6 }, { R: [-4, 26, 18], a: [0, 0.1, 1.2], ln: 0.3, up: 2, st: 0.7 }, { R: [-4, 18, 17], a: [0, -0.2, 1.2], ln: 0.4, up: 0 }],
    sup: [{ R: [-9, 20, 10], L: [9, 20, 10], hy: -4, ln: 0.35 }, { R: [-17, 38, 2], a: [-0.7, 1.1, 1.2], L: [17, 38, 2], ln: -0.3, up: 9, hy: 0, hd: [0, -0.2] }, { up: 2 }]
  }
};
/* 冲的时候的姿势；没写的用这个 */
const DASH = { ln: 0.6, R: [-15, 20, -9], L: [15, 20, -9] };
const DASHES = {
  lenie: { ln: 0.55, R: [-16, 20, -10], a: [-2.9, 0.1, 0], L: [13, 24, 6] }, weijie: { ln: 0.5, R: [-7, 25, 19], a: [0, 0, 0], L: [13, 24, -12], tw: 0.4, st: 1 }, selians: { ln: 0.6, R: [-12, 24, -8], a: [-2.7, 0.1, 0], th: 0.8, tw: 0.75, L: [9, 26, 10] },
  ximeng: { up: 14, L: [6, 27, 16], b: [-1.57, 0.3, 1.57], R: [-14, 26, 0], ln: -0.1 }, yanxin: { ln: 0.45, R: [-13, 28, -6], a: [2.9, 0.4, 1.57], tw: 0.5, L: [12, 26, 13], st: 1 }, chaolin: { ln: 0.35, R: [-15, 24, -8], a: [-2.8, 0.25, 1.2], L: [13, 26, 11] },
  tengxi: { up: 9, ln: 0.7, R: [-17, 27, -6], a: [-2.6, 0.2, 0], L: [17, 27, -6] }, chenluo: { ln: 0.45, L: [5, 26, 19], R: [-15, 22, -8], a: [-2.8, 0.3, 0], tw: -0.4 }, kairi: { ln: 0.4, R: [-4, 28, 19], a: [0, 0.05, 0], L: [14, 20, -6], st: 0.8 },
  beike: { ln: 0.5, R: [-7, 22, 17], a: [0, 0, 0], th: 1, tw: 0.3, st: 1.1, hy: -2 },
  huona: { ln: 0.5, R: [-14, 25, -6], a: [-2.7, 0.15, 0], L: [12, 25, 8], tw: -0.35, st: 0.8 },
  meimo: { ln: 0.42, R: [-15, 22, -8], a: [-2.7, 0.15, 0], L: [8, 25, 17], tw: -0.3 },
  yangu: { ln: 0.5, R: [-15, 20, -9], a: [-2.85, -0.05, 0], th: 0.7, tw: -0.4, st: 0.9 },
  gaoerde: { L: [2, 24, 18], b: [0, 1.5, 0], R: [-15, 21, -6], a: [0, 0.1, 0], ln: 0.45, hy: -2, tw: -0.3 }, pulis: { ln: 0.5, R: [-16, 22, -9], a: [-2.8, 0.1, 0], L: [14, 26, 8] }
};
/* 赢了以后摆的姿势；没写的用大招打出去那一下 */
const WINS = {
  lenie: { R: [-17, 30, 8], a: [-0.75, 1.0, 0.3], L: [15, 36, 7], ln: -0.1, tw: -0.12, st: 0.4 }, selians: { R: [-3, 25, 16], a: [0, 1.5, 0], L: [4, 22, 15], th: 1, ln: -0.06 }, ximeng: { L: [20, 36, 8], b: [-1.1, 1.3, 0], R: [-15, 17, 3], ln: -0.1, tw: -0.1 },
  beike: { R: [-15, 27, 7], a: [-0.05, 1.52, 0], L: [13, 20, 8], ln: -0.05, tw: 0.1, st: 0.4 },
  huona: { R: [-15, 39, 5], a: [-0.25, 1.4, 0], L: [4, 25, 11], ln: -0.08, tw: 0.08 },
  meimo: { R: [-15, 34, 6], a: [-0.3, 1.25, 0], L: [8, 20, 14], ln: -0.06, tw: 0.1 },
  yangu: { R: [-15, 33, -1], a: [-2.6, 0.75, 0], L: [13, 21, 5], ln: -0.06, tw: 0.1 },
  yanxin: { R: [-20, 38, 4], a: [0.6, 1.4, 1.4], L: [20, 38, 4], ln: -0.14, hy: -1, st: 0.5 }, gaoerde: { R: [-16, 38, 4], a: [0.12, 1.42, 0], L: [13, 21, 11], b: [0.2, 1.5, 0], ln: -0.1 }, pulis: { R: [-18, 32, 6], a: [-0.4, 1.12, 0], L: [14, 17, 1], ln: -0.12 }
};
for (const id in MEN) { const M = MEN[id], A = (M.acts = ACTS[id]); if (!A[1]) A[1] = A[0]; if (!A[2]) A[2] = A[0]; M.holds = { dash: DASHES[id] || DASH, win: WINS[id] || (A.sup.poses || A.sup)[1], ...M.holds }; }

/* ================= 动起来 =================
   一个姿势是 23 个数：右手、左手在哪（胸前的坐标），右 / 左武器朝哪（[左右, 上下, 自转]，0 是正前方，左边为正），胸扭多少 tw、前倾 ln、侧歪 rl、整个人转 sp、胯升降 hy、胯前后 hz、头 hd、弓步 st（正的是右脚在前）、离地 up、左手有几成也握在武器上 th */
const AT = { R: 0, L: 3, a: 6, b: 9, tw: 12, ln: 13, rl: 14, sp: 15, hy: 16, hz: 17, hd: 18, st: 20, up: 21, th: 22 }, NP = 23;
const REST = (() => { const p = new Float32Array(NP); p.set([-13, 19, 6, 13, 19, 6]); return p; })();
const pose = (o, base) => { const p = (base || REST).slice(); for (const k in o || {}) { const i = AT[k], v = o[k]; if (i == null) continue; if (Array.isArray(v)) for (let j = 0; j < v.length; j++) p[i + j] = v[j]; else p[i] = v; } return p; };
const blend = (o, a, b, k) => { for (let i = 0; i < NP; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
const easeIn = (k) => k * k, easeOut = (k) => 1 - (1 - k) * (1 - k), easeIO = (k) => k * k * (3 - 2 * k);
/* 一个人的姿势表，用到才算 */
function poses(id) {
  const M = MEN[id]; if (M.P) return M.P; const idle = pose(M.hold), run = pose(M.run, idle), acts = {}; for (const k in M.acts || {}) { const base = idle; let last = base; const q = M.acts[k]; acts[k] = (q.when ? q.poses : q).map((o) => (last = pose(o, last))); acts[k].when = q.when; } const holds = {}; for (const k in M.holds || {}) holds[k] = pose(M.holds[k], idle);
  return (M.P = { idle, run, acts, holds });
}
const meshes = new Map();
export function meshOf(id, skin = "") {
  const key = id + ":" + skin; let m = meshes.get(key); if (!m) { const M = MEN[id], S = (M.skins && M.skins[skin]) || null, C = { ...M.C, ...(S && S.C) }; m = new Mesh(); M.make(m, C, S || {}); m.pack(); meshes.set(key, m); } return m;
}

const J = Aff.id(), J2 = Aff.id(), J3 = Aff.id(), V0 = [0, 0, 0], turn = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
const put = (B, i, m) => B.set(m, i * 12);
/* 胳膊：肩 S、手 H，肘往 (bx, by, bz) 那边弯 */
function reach(B, iu, il, S, H, bx, by, bz) {
  let x = H[0] - S[0], y = H[1] - S[1], z = H[2] - S[2], l = Math.hypot(x, y, z) || 0.01; const m = ARM * 2 - 0.2; if (l > m) { x *= m / l; y *= m / l; z *= m / l; l = m; }
  const X = x / l, Y = y / l, Z = z / l, d = bx * X + by * Y + bz * Z; let px = bx - d * X, py = by - d * Y, pz = bz - d * Z; const q = Math.hypot(px, py, pz) || 1, h = Math.sqrt(Math.max(0, ARM * ARM - l * l / 4)) / q; const E = [S[0] + x / 2 + px * h, S[1] + y / 2 + py * h, S[2] + z / 2 + pz * h], T = [S[0] + x, S[1] + y, S[2] + z];
  put(B, iu, Aff.limb(S, E, ARM, J3)); put(B, il, Aff.limb(E, T, ARM, J3)); return T;
}
/* 弹一弹再停下：披风、头发 */
class Sway { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } to(t, dt) { const n = dt > 0.017 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((t - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } }

export class Figure {
  constructor(id, skin) {
    this.id = id; this.skin = skin || ""; this.M = MEN[id]; this.P = poses(id); this.mesh = meshOf(id, this.skin); this.B = new Float32Array(BONES * 12); this.p = this.P.idle.slice(); this.from = this.P.idle.slice(); this.live = this.P.idle.slice(); this.act = null; this.ph = Math.random() * TAU; this.t = Math.random() * 9; this.face = null; this.run = 0; this.hw = 0; this.held = null;
    this.s = { cp: new Sway(70, 9), cr: new Sway(60, 9), c2: new Sway(46, 6), hp: new Sway(80, 9), hr: new Sway(70, 8), h2: new Sway(50, 6), sk: new Sway(90, 10), sr: new Sway(90, 10), top: new Sway(110, 7) }; this.tip = [0, 0, 0]; this.grip = [0, 0, 0]; this.off = [0, 0, 0]; this.draw = 0;
  }
  /* s：x y z 站哪；ang 面朝哪；vx vy 走多快；act 正在做的动作 { n 名字, k 做了几成, A 打出去的那一刻, B 收手的那一刻 }；hold 一直摆着的姿势；hurt 刚挨打 0～1；stun 晕着；ko 倒下几成；scale；look 头抬多少 */
  step(dt, s) {
    const M = this.M, P = this.P, G = M.gait || {}, p = this.p, B = this.B; this.t += dt; const t = this.t;
    if (this.face == null) this.face = s.ang; const d = turn(this.face, s.ang), rate = s.act ? 26 : 13, dq = clamp(d * Math.min(1, rate * dt), -abs(d), abs(d)); this.face += dq; const fa = this.face, ca = cos(fa), sa = sin(fa), sp = Math.hypot(s.vx || 0, s.vy || 0), lz = ((s.vx || 0) * ca + (s.vy || 0) * sa) / 230, lx = ((s.vx || 0) * sa - (s.vy || 0) * ca) / 230;
    this.run += (clamp(sp / 150, 0, 1) - this.run) * Math.min(1, dt * 14); const r = this.run, f = G.f || 1; this.ph = (this.ph + dt * 12.5 * f * clamp(sp / 210, 0.5, 1.5) * (sp > 8 ? 1 : 0)) % TAU; const ph = this.ph;
    /* 平时的姿势：站着喘气，跑起来手跟着摆 */
    const L = blend(this.live, P.idle, P.run, r), br = sin(t * 2.1) * (1 - r); L[1] += br * 0.7; L[4] += br * 0.7; L[7] += br * 0.04; const sw = cos(ph) * r * (G.arm ?? 1); L[2] -= sw * 3.4; L[5] += sw * 5; L[4] += abs(sw) * 1.2; L[AT.tw] -= cos(ph) * r * (G.twist ?? 0.16); L[AT.rl] += sin(ph) * r * (G.sway || 0); if (lz < -0.2) L[AT.ln] *= 0.2;
    if (s.hold && P.holds[s.hold]) { this.held = P.holds[s.hold]; this.hw = Math.min(1, this.hw + dt * 9); } else this.hw = Math.max(0, this.hw - dt * 6); if (this.hw > 0 && this.held) blend(L, L, this.held, easeIO(this.hw));
    /* 出招：先往后收（wind），打出去（hit），甩过头（thru），再回到平时 */
    const a = s.act, Q = a && P.acts[a.n]; if (a !== this.act) { this.act = a; p[15] -= TAU * Math.round(p[15] / TAU); p[7] -= TAU * Math.round(p[7] / TAU); this.from.set(p); }
    if (Q && a.k < 1) { const z = Q[Q.length - 1]; L[7] += TAU * Math.round(z[7] / TAU); if (abs(z[7]) > 4) L[15] += Q.when ? TAU * Math.round(z[15] / TAU) : 0; } /* 武器竖着转了一整圈（贝克）：接着往前转回来，别倒着转 */
    if (Q && Q.when && a.k < 1) { const T = Q.when; let i = 0; while (i < T.length && a.k > T[i]) i++; if (i === 0) blend(p, this.from, Q[0], easeOut(a.k / T[0])); else if (i < T.length) blend(p, Q[i - 1], Q[i], easeIO((a.k - T[i - 1]) / (T[i] - T[i - 1]))); else blend(p, Q[i - 1], L, easeIO((a.k - T[i - 1]) / (1 - T[i - 1]))); }
    else if (Q && a.k < 1) { L[15] += TAU * Math.round(Q[Q.length - 1][15] / TAU); const k = clamp(a.k, 0, 1), A = Math.max(0.02, a.A ?? 0.3), E = Math.max(A + 0.02, a.B ?? 0.55), w = A * 0.5; if (k < w) blend(p, this.from, Q[0], easeOut(k / w)); else if (k < A) blend(p, Q[0], Q[1], easeIn((k - w) / (A - w))); else if (k < E || Q.length < 3) blend(p, Q[1], Q[2] || Q[1], easeOut(clamp((k - A) / (E - A), 0, 1))); else blend(p, Q[2], L, easeIO((k - E) / (1 - E))); if (Q.length < 3 && k > E) blend(p, Q[1], L, easeIO((k - E) / (1 - E))); }
    else { p[15] -= TAU * Math.round(p[15] / TAU); p[7] -= TAU * Math.round(p[7] / TAU); if (dt > 0) blend(p, p, L, Math.min(1, dt * 16)); else p.set(L); }
    const hu = s.hurt || 0, st = s.stun ? 1 : 0, bob = abs(sin(ph)) * r * (G.up || 5) * 0.42 - r * 1 - (G.stomp || 0) * abs(cos(ph)) * r + (G.hop || 0) * abs(sin(ph)) * r, hy = HIPY + p[16] + bob + br * 0.25, ln = p[13] - 0.35 * hu + st * 0.1, rl = p[14] + st * 0.12 * sin(t * 5) - clamp(lx, -1, 1) * 0.1 * r, tw = p[12];
    /* 根：站的地方、朝向、放大；倒下时往后仰 */
    const ko = s.ko || 0, k0 = (s.scale || 1) * (M.size || 1) * (ko > 0.55 ? Math.max(0.01, 1 - (ko - 0.55) / 0.45) : 1), root = Aff.make(s.x, (s.z || 0) + p[21] * k0 + (ko ? 14 * sin(Math.min(1, ko * 1.6) * Math.PI) : 0), s.y, ko ? -1.35 * easeOut(Math.min(1, ko * 1.8)) : 0, Math.PI / 2 - fa + p[15], 0, k0, k0 * (s.squash || 1), k0, J);
    const world = (i, m) => { Aff.mul(root, m, J3); put(B, i, J3); };
    const hip = Aff.make(0, hy, p[17], ln * 0.35, tw * 0.25, rl * 0.6), chest = Aff.mul(hip, Aff.make(0, 1, 0, ln * 0.65, tw * 0.75, rl * 0.4)), still = Aff.mul(hip, Aff.make(0, 1, 0, ln * 0.65, -tw * 0.25, rl * 0.4));
    const head = Aff.mul(chest, Aff.make(0, 16.6, 0, -ln * 0.75 + p[19] - 0.22 * hu - (s.look || 0) + st * 0.12 * cos(t * 5), -tw * 0.85 + p[18] + st * 0.2 * sin(t * 5), -rl * 0.6 + st * 0.18 * sin(t * 5 + 1))); world(HIP, hip); world(CHEST, chest); world(HEAD, head);
    const S = M.sh || 10.4, hand = (i, o) => Aff.at(still, p[i], p[i + 1] - HIPY - 1, p[i + 2]); let R = hand(0), W = hand(3); const loc = new Float32Array(BONES * 12);
    const SR = Aff.at(chest, -S, 13.6, 0), SL = Aff.at(chest, S, 13.6, 0), right = () => (R = reach(loc, UR, FR, SR, R, -0.75, -0.7, -0.55)), left = () => (W = reach(loc, UL, FL, SL, W, 0.75, -0.7, -0.55));
    /* 武器：握在手里，刀尖朝 (yaw, pitch)，自转 roll */
    const arm = (H, i, m) => Aff.mul(Aff.make(H[0], H[1], H[2], Math.PI / 2 - p[i + 1], p[i] + (M.follow === false ? 0 : tw * 0.25), 0), Aff.make(0, 0, 0, 0, p[i + 2], 0, m || 1)); let wr, wl; if (M.archer) { left(); wl = arm(W, 9); const k = a && Q && a.k < (a.A ?? 0.3) ? easeOut(clamp(a.k / ((a.A ?? 0.3) * 0.8), 0, 1)) : 0; if (k > 0) R = Aff.at(wl, 0, 0, -9 - 11 * k); right(); wr = arm(R, 6); this.pull = k; } else { right(); wr = arm(R, 6); if (p[22] > 0.01) { const G = Aff.at(wr, 0, M.grip2 ?? -7, 0); W = W.map((v, i) => lerp(v, G[i], p[22])); } left(); wl = arm(W, 9); }
    for (const i of [UR, FR, UL, FL]) world(i, loc.subarray(i * 12, i * 12 + 12)); if (this.empty) wr.set(HIDE); world(WR, wr); world(WL, wl); this.grip = Aff.at(root, ...R); this.off = Aff.at(root, ...W); this.tip = Aff.at(Aff.mul(root, wr, J2), 0, M.len || 40, 0);
    /* 腿：沿着走的方向迈步，侧着走、倒着走也对 */
    const mv = Math.hypot(lx, lz) || 1, mx = lx / mv, mz = lz / mv, len = (G.len || 11) * r, air = p[21] > 3 || ko ? 1 : 0;
    for (const q of [-1, 1]) {
      const a0 = ph + (q < 0 ? 0 : Math.PI), c = cos(a0) * len, up = Math.max(0, -sin(a0)) * (G.up || 5) * r, lunge = p[20] * (q < 0 ? 8 : -7) * (1 - r * 0.7), fx = q * (5 + abs(p[20]) * 0.8) + mx * c, fz = mz * c + lunge + p[17] * 0.5, fy = 4 + up + air * 2, H = Aff.at(hip, q * 5, -1, 0), pit = up * 0.09 * mz + (lunge < -2 ? 0.35 * abs(p[20]) : 0) + air * 0.5, A = [fx, fy + (lunge < -2 ? abs(p[20]) * 1.6 : 0), fz];
      Aff.limb(H, A, LEG, J3); const m = J3.slice(); world(q < 0 ? LR : LL, m); world(q < 0 ? BR : BL, Aff.make(A[0], A[1], A[2], pit, -q * 0.16, 0));
    }
    /* 披风、头发、裙摆：慢半拍 */
    const D = this.s, vf = clamp(lz, -1.4, 2.6), vl = clamp(lx, -1.6, 1.6), q = dt > 0 ? clamp(dq / dt, -14, 14) : 0, ww = sin(t * 1.9) * 0.05, fl = sin(ph * 2 + 0.6) * r; if (dt > 0) { D.cp.to(0.1 + ww + Math.max(-0.12, vf * 0.75) + fl * 0.07 + ln * 0.4, dt); D.cr.to(-vl * 0.4 + q * 0.03, dt); D.c2.to(ww * 1.6 + Math.max(-0.1, vf * 0.32) + fl * 0.14 - D.cp.v * 0.05, dt); D.hp.to(ww + Math.max(-0.06, vf * 0.5) + fl * 0.09, dt); D.hr.to(-vl * 0.35 + q * 0.035, dt); D.h2.to(ww * 2 + Math.max(-0.05, vf * 0.35) + fl * 0.16 - D.hp.v * 0.05, dt); D.sk.to(vf * 0.1 + fl * 0.04 - (p[20] || 0) * 0.05, dt); D.sr.to(-vl * 0.12 + cos(ph) * 0.06 * r, dt); D.top.to(vf * 0.25 + fl * 0.08 + ww * 2, dt); }
    const [cx, cy, cz] = M.capeAt || [0, 15.4, -7.4]; if (M.nocape !== 1) { const c1 = Aff.mul(chest, Aff.make(cx, cy, cz, D.cp.x, 0, D.cr.x)), h = M.capeMid || 11; world(CA, c1); world(CB, Aff.mul(c1, Aff.mul(Aff.make(0, -h, 0, D.c2.x, 0, D.cr.x * 0.5), Aff.make(0, h, 0)))); }
    const [hx, hY, hz] = M.tail || [0, 14, -13], h1 = Aff.mul(head, Aff.make(hx, hY, hz, D.hp.x, 0, D.hr.x)), hm = M.tailMid || 9; world(HA, h1); world(HB, Aff.mul(h1, Aff.mul(Aff.make(0, -hm, 0, D.h2.x, 0, D.hr.x * 0.7), Aff.make(0, hm, 0)))); world(SK, Aff.mul(hip, Aff.make(0, 0, 0, D.sk.x, 0, D.sr.x)));
    const [ox, oy, oz] = M.topAt || [0, 26, 0]; world(TOP, Aff.mul(head, Aff.mul(Aff.make(ox, oy, oz, D.top.x, 0, D.hr.x * 0.6), Aff.make(-ox, -oy, -oz)))); if (M.extra) M.extra(this, { t, dt, s, root, chest, head, wr, wl, world, hip, p }); else { put(B, X1, HIDE); put(B, X2, HIDE); put(B, X3, HIDE); }
    return this;
  }
}
const HIDE = Aff.make(0, -500, 0, 0, 0, 0, 0.001);
