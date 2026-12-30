/* 长夜争锋里不是英雄的那些：小兵（脑袋是一盏灯笼）、灯塔、水晶、野怪、大怪的 3D 模型和动作（2026-12-27）。不用外部模型，全是代码拼的。
   坐标跟 brawl-men.js 一样：X 往右、Y 往上、Z 朝前，面朝 +Z。英雄大约 87 高，小兵大约 50。
   每种一段：make(m, C) 拼样子，零件挂在几根骨头上（m.on(第几根)）；move(b, q) 每一帧摆骨头：b(第几根, 位置) 相对身体摆，q 是现在的动作 { ph 走路走到哪, r 跑多快 0～1, k 出手（-1 往后收，1 打出去，0 没动）, t 时间, big 第几下 }。
   我们这边是蓝的，对面是红的（side：0 蓝、1 红、2 影兵） */
import { Mesh, Aff, tone, mix } from "./brawl-gl.js?v=1798667187";

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, A = Aff.make;
/* 绕着 (x, y, z) 这一点转 */
const pivot = (x, y, z, rx = 0, ry = 0, rz = 0) => Aff.mul(A(x, y, z, rx, ry, rz), A(-x, -y, -z));
const SIDE = [{ c: "#3f8cf0", d: "#2458b8", l: "#a8d4ff", glow: "#ffe9a0", eye: "#2a3f7a", metal: "#d8e2f4" }, { c: "#f0543f", d: "#b02a2a", l: "#ffc0a8", glow: "#ffe0a0", eye: "#7a2a22", metal: "#f0d8cc" }, { c: "#6a4ac8", d: "#3a2480", l: "#c8a8ff", glow: "#c890ff", eye: "#ffffff", metal: "#8a7ac0" }];

const KINDS = {};
const kind = (k, o) => { KINDS[k] = { size: 1, ...o }; };
/* 灯笼脑袋 */
function lampHead(m, C, y, s = 1) { m.on(1); m.lathe([[6 * s, y], [9.4 * s, y + 1.4], [9.4 * s, y + 3.4], [8 * s, y + 4]], C.d, { seg: 8 }); m.lathe([[8.4 * s, y + 3.6], [10.6 * s, y + 7], [10.6 * s, y + 14], [8.4 * s, y + 17.4]], C.glow, { seg: 8, emit: 0.85 }); m.lathe([[7.4 * s, y + 17], [12.4 * s, y + 18], [8 * s, y + 22.4], [2 * s, y + 25], [0, y + 25.6]], C.c, { seg: 8, gloss: 0.3 }); m.ball(0, y + 27, 0, 2.2 * s, 2.2 * s, 2.2 * s, C.l, { seg: 6, ring: 5 }); for (const x of [-1, 1]) m.ball(x * 4 * s, y + 10.6, 10 * s, 1.7 * s, 2.8 * s, 0.9, C.eye, { seg: 6, ring: 5, line: 0 }); }
const legs = (m, C, x, top) => { for (const s of [-1, 1]) { m.on(s < 0 ? 4 : 5); m.lathe([[3.4, top], [3, 4], [3.6, 0.4]], C.d, { m: A(s * x, 0, 0), seg: 6 }); m.ball(s * x, 1.8, 1.6, 4, 2.6, 5.4, tone(C.d, 0.72), { seg: 7, ring: 5 }); } };
const march = (b, q, h) => { const s = sin(q.ph) * q.r; b(4, pivot(0, h, 0, -s * 0.75)); b(5, pivot(0, h, 0, s * 0.75)); return A(0, abs(cos(q.ph)) * 2.6 * q.r + sin(q.t * 3) * 0.5 * (1 - q.r), 0, 0.12 * q.r + 0.16 * Math.max(0, q.k), 0, sin(q.ph) * 0.06 * q.r); };

/* 近战小兵：短剑和圆盾 */
kind("melee", {
  make(m, C) {
    legs(m, C, 4.6, 11); m.on(0).lathe([[10.4, 7], [9.6, 12], [7.6, 20], [5, 23.4]], (u, v) => (v < 0.2 ? C.l : C.c), { seg: 10 }); m.lathe([[9.8, 12.6], [10.4, 13.4], [9.6, 15.4], [8.6, 15.6]], C.d, { seg: 10 }); lampHead(m, C, 23);
    m.on(2); m.tube([-8.6, 20, 0], [-13, 14, 4], 2.6, 2.4, C.c, { seg: 6 }); m.ball(-13.4, 13, 5, 2.9, 2.9, 2.9, C.d, { seg: 6, ring: 5 }); m.tube([-13.4, 12, 2], [-13.4, 14.4, 9], 1.2, 1.2, "#7a5230", { seg: 5 }); m.box(-13.4, 14.8, 9.6, 4, 1.2, 1.4, C.l, { seg: 5, ring: 4 }); m.slab([[-2.4, 0], [2.4, 0], [2, 16], [0, 20], [-2, 16]], 1.8, C.metal, { m: A(-13.4, 14.6, 10, Math.PI / 2 - 0.35, 0, 0), gloss: 0.8, bevel: 0.6 });
    m.on(3); m.tube([8.6, 20, 0], [12.4, 15, 5], 2.6, 2.4, C.c, { seg: 6 }); m.lathe([[0, -1.4], [8, -1], [9.4, 0.6], [8, 2], [3, 3], [0, 3.6]], (u, v) => (v < 0.35 || v > 0.72 ? C.l : C.c), { m: A(12.6, 14.6, 8, Math.PI / 2, 0, 0), seg: 10, gloss: 0.4 });
  },
  move(b, q) { const body = march(b, q, 11); b(0, body); b(1, Aff.mul(body, pivot(0, 23, 0, 0, 0.18 * sin(q.t * 1.7) * (1 - q.r) - 0.3 * q.k))); b(2, Aff.mul(body, pivot(-8.6, 20, 0, q.k < 0 ? q.k * 2.1 : q.k * 0.9 + sin(q.ph) * 0.4 * q.r, 0, 0))); b(3, Aff.mul(body, pivot(8.6, 20, 0, -sin(q.ph) * 0.3 * q.r - 0.3 * abs(q.k)))); }
});
/* 远程小兵：举着一根灯杖 */
kind("ranged", {
  make(m, C) {
    legs(m, C, 4, 9); m.on(0).lathe([[11.4, 4.6], [10, 10], [6.8, 19], [4.6, 22]], (u, v) => (v < 0.16 ? C.l : C.d), { seg: 10, wave: (t, v) => sin(t * 5) * 0.8 * (1 - v) }); m.lathe([[9.8, 14], [9.4, 16.4], [6.4, 21], [4.4, 22.6]], C.c, { seg: 10 }); lampHead(m, C, 21.6, 0.94);
    m.on(2); m.tube([-7.4, 18, 0], [-12, 15, 6], 2.4, 2.2, C.c, { seg: 6 }); m.ball(-12.4, 14.6, 7, 2.7, 2.7, 2.7, C.d, { seg: 6, ring: 5 }); m.tube([-12.4, 2, 7], [-12.4, 34, 7], 1.2, 1.2, "#8a5f3c", { seg: 5 }); m.lathe([[1.4, 33], [4.4, 35], [4.6, 37], [2, 38]], C.c, { m: A(-12.4, 0, 7), seg: 7 }); m.ball(-12.4, 41.6, 7, 4.4, 4.8, 4.4, C.glow, { seg: 8, ring: 6, emit: 0.95 }); m.on(3); m.tube([7.4, 18, 0], [11, 13, 4], 2.4, 2.4, C.c, { seg: 6 }); m.ball(11.4, 12.4, 4.4, 2.6, 2.6, 2.6, C.d, { seg: 6, ring: 5 });
  },
  move(b, q) { const body = march(b, q, 9); b(0, body); b(1, Aff.mul(body, pivot(0, 22, 0, -0.1 * q.k, 0.2 * sin(q.t * 1.4) * (1 - q.r)))); b(2, Aff.mul(body, pivot(-7.4, 18, 0, q.k < 0 ? q.k * 0.5 : q.k * 0.75, 0, 0))); b(3, Aff.mul(body, pivot(7.4, 18, 0, sin(q.ph) * 0.5 * q.r))); }
});
/* 灯车：推着走的大灯，专打塔 */
kind("siege", {
  size: 1.1, make(m, C) {
    for (const s of [-1, 1]) for (const z of [-12, 12]) { m.on(z < 0 ? 4 : 5); m.lathe([[0, -2], [9, -2], [9.6, 0], [9, 2], [0, 2]], (u) => (Math.floor(u * 12) % 2 ? "#8a5f3c" : "#a8764a"), { m: A(s * 16, 9, z, 0, 0, Math.PI / 2), seg: 12 }); }
    m.on(0); m.box(0, 14, 0, 14, 4, 21, "#9a6a42", { seg: 5, ring: 4, e: 0.14 }); m.box(0, 18, 0, 11, 3, 17, C.c, { seg: 5, ring: 4, e: 0.14 }); for (const s of [-1, 1]) m.tube([s * 11, 15, -20], [s * 11, 20, -32], 1.8, 1.6, "#7a5230", { seg: 5 }); m.tube([-11, 20, -32], [11, 20, -32], 1.6, 1.6, "#7a5230", { seg: 5 });
    m.on(1); m.lathe([[10, 0], [12, 3], [10, 8], [9, 20], [11.4, 23], [11.4, 27], [8, 27.6]], (u, v) => (v > 0.7 ? C.l : C.d), { m: A(0, 20, -4, 0.5, 0, 0), seg: 10, gloss: 0.4 }); m.ball(0, 45, 9.4, 7.6, 7.6, 7.6, C.glow, { seg: 9, ring: 7, emit: 0.95 }); m.on(2); m.lathe([[3, 0], [8, 1], [5, 6], [0, 8]], C.c, { m: A(0, 21, -14), seg: 7 });
  },
  move(b, q) { const w = q.ph * 1.2, h = A(0, abs(sin(q.ph * 2)) * 0.8 * q.r, 0, -0.05 * q.k); b(0, h); b(1, Aff.mul(h, A(0, 0, q.k > 0 ? -5 * q.k : 0, q.k * -0.12))); b(2, h); b(4, pivot(0, 9, -12, w)); b(5, pivot(0, 9, 12, w)); }
});
/* 影兵：大个子，一身黑影，扛着一把长刀 */
kind("super", {
  size: 1.12, make(m, C0) {
    const C = { ...C0, d: mix(C0.d, "#1c1238", 0.5) }; legs(m, C, 7, 17); m.on(0).lathe([[16, 12], [15, 20], [13, 32], [9, 38]], (u, v) => (v < 0.2 ? C.l : C.d), { seg: 11, wave: (t, v) => sin(t * 6) * 1.2 * (1 - v) }); m.lathe([[15.4, 20], [16.4, 21.4], [15, 24.4], [13.6, 24.8]], C.c, { seg: 11 }); for (const s of [-1, 1]) m.ball(s * 14, 34, 0, 7, 6, 7, C.c, { seg: 8, ring: 6, gloss: 0.6 }); lampHead(m, C, 38, 1.28);
    m.on(2); m.tube([-14, 33, 0], [-20, 24, 7], 4, 3.8, C.d, { seg: 7 }); m.ball(-20.6, 22.6, 8, 4.6, 4.6, 4.6, C.c, { seg: 7, ring: 5 }); m.tube([-20.6, 14, -14], [-20.6, 30, 28], 1.9, 1.9, "#3a2a58", { seg: 5 }); m.slab([[-2, 0], [5, -1], [9, 14], [7, 30], [0, 38], [2, 20]], 2.6, C.metal, { m: A(-20.6, 30, 28, 1.2, 0, 0), gloss: 0.8, bevel: 0.9, emit: 0.2 }); m.on(3); m.tube([14, 33, 0], [19, 23, 6], 4, 3.8, C.d, { seg: 7 }); m.ball(19.6, 21.6, 7, 4.8, 4.8, 4.8, C.c, { seg: 7, ring: 5 });
  },
  move(b, q) { const body = march(b, q, 17); b(0, body); b(1, Aff.mul(body, pivot(0, 38, 0, 0, -0.25 * q.k))); b(2, Aff.mul(body, pivot(-14, 33, 0, q.k < 0 ? q.k * 1.7 : q.k * 1.0 + sin(q.ph) * 0.3 * q.r, q.k * -0.3))); b(3, Aff.mul(body, pivot(14, 33, 0, -sin(q.ph) * 0.5 * q.r + 0.4 * q.k))); }
});

/* ================= 野怪 ================= */
const rock = (m, x, y, z, a, b, d, c, s = 0, o = {}) => m.ball(x, y, z, a, b, d, (u, v) => tone(c, 0.86 + 0.2 * v + 0.06 * sin(u * 34 + s)), { seg: 7, ring: 5, facet: true, e: 0.74, rot: [s * 0.7, s * 1.9, s * 0.4], ...o });
/* 霜灵：披着冰做的斗篷飘着，身边绕着三块冰 */
kind("frost", {
  size: 1.2, glow: "#8fe0ff", make(m) {
    m.on(0).lathe([[2, 6], [12, 12], [17, 24], [15, 40], [9, 50]], (u, v) => mix("#3f8ad8", "#a8e8ff", v), { seg: 9, facet: true, gloss: 0.8, emit: 0.15, wave: (t, v) => sin(t * 4) * 2 * (1 - v) }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; m.lathe([[0, -15], [4.4, -4], [3.4, 6], [0, 9]], "#c8f2ff", { m: Aff.mul(A(sin(a) * 13, 17, cos(a) * 13, cos(a) * 0.5, 0, -sin(a) * 0.5), A(0, 0, 0, 0, i)), seg: 4, facet: true, gloss: 0.8, emit: 0.2 }); } for (const s of [-1, 1]) m.lathe([[4, 0], [6, 6], [3, 16], [0, 22]], "#dff8ff", { m: A(s * 14, 40, 0, 0, 0, -s * 0.8), seg: 5, facet: true, gloss: 0.8, emit: 0.2 });
    m.on(1).ball(0, 56, 0, 11.4, 11, 11, "#1f4f94", { seg: 9, ring: 7 }); m.lathe([[12.6, 48], [14.4, 54], [13, 64], [6, 74], [0, 80]], (u, v) => mix("#6fbff0", "#e8fbff", v), { half: [0.75, TAU - 0.75], seg: 10, facet: true, gloss: 0.8, emit: 0.15 }); m.lathe([[12.2, 48], [14, 54], [12.6, 64], [5.6, 73]], "#2a62ac", { half: [0.75, TAU - 0.75], seg: 10, inside: true, line: 0 }); for (const s of [-1, 1]) m.ball(s * 4.4, 57, 10, 2.2, 3, 1.4, "#eaffff", { seg: 6, ring: 5, emit: 1, line: 0 });
    for (const i of [2, 3, 6]) { m.on(i); m.lathe([[0, -10], [5.4, -2], [4, 6], [0, 13]], "#bff0ff", { seg: 5, facet: true, gloss: 0.9, emit: 0.35 }); }
  },
  move(b, q) { const h = A(0, 6 + 3 * sin(q.t * 2), 0, 0.15 * q.r + 0.25 * q.k); b(0, h); b(1, Aff.mul(h, pivot(0, 50, 0, -0.1, 0.2 * sin(q.t * 1.2)))); [2, 3, 6].forEach((i, n) => { const a = q.t * 1.6 + n * TAU / 3, R = 27 + 12 * Math.max(0, q.k); b(i, A(sin(a) * R, 40 + 4 * sin(q.t * 2.4 + n), cos(a) * R + 16 * Math.max(0, q.k), 0.3, a)); }); }
});
/* 岩卫：石头拼的大个子，缝里透着火光 */
kind("stone", {
  size: 1.12, glow: "#ff9a4a", make(m) {
    const S = "#a89a8a", D = "#7f7264", F = "#ff8a2e"; for (const s of [-1, 1]) { m.on(s < 0 ? 4 : 5); rock(m, s * 9, 7, 0, 8, 8, 9, D, s + 2); } m.on(0); rock(m, 0, 30, 0, 21, 19, 16, S, 0.6); rock(m, 0, 18, 0, 14, 9, 12, D, 2.2); m.horn([[-8, 40, 13], [-2, 33, 17], [-7, 26, 16.6], [2, 20, 14.6]], [0.8, 1.6, 1.4, 0.5], F, { emit: 1, line: 0, seg: 5 }); m.horn([[9, 38, 13.4], [5, 31, 16.4], [10, 25, 14]], [0.7, 1.4, 0.5], F, { emit: 1, line: 0, seg: 5 }); for (const [x, z, h] of [[-10, -8, 16], [6, -10, 20], [14, -4, 13]]) m.lathe([[5, 0], [3.4, h * 0.6], [0, h]], S, { m: A(x, 42, z, -0.4, 0, -x * 0.02), seg: 5, facet: true });
    m.on(1); rock(m, 0, 52, 6, 11, 9.4, 10, S, 1.4); for (const s of [-1, 1]) m.ball(s * 4.4, 53, 15, 2.4, 1.7, 1.4, F, { seg: 6, ring: 4, emit: 1, line: 0 }); m.box(0, 57.4, 13, 9, 2, 3, D, { seg: 5, ring: 4 }); for (const s of [-1, 1]) { m.on(s < 0 ? 2 : 3); rock(m, s * 25, 38, 2, 10, 9, 9, S, s * 2); rock(m, s * 29, 24, 5, 7, 8, 7, D, s * 3); rock(m, s * 30, 10, 8, 11, 11, 11, S, s * 1.3); m.horn([[s * 34, 18, 13], [s * 31, 11, 18], [s * 35, 5, 16]], [0.6, 1.3, 0.5], F, { emit: 1, line: 0, seg: 5 }); }
  },
  move(b, q) { const s = sin(q.ph) * q.r, h = A(0, abs(cos(q.ph)) * 2 * q.r + sin(q.t * 2) * 0.7, 0, 0.1 * q.r + 0.2 * q.k, 0, s * 0.1); b(4, pivot(0, 14, 0, -s * 0.6)); b(5, pivot(0, 14, 0, s * 0.6)); b(0, h); b(1, Aff.mul(h, pivot(0, 48, 0, 0.1, 0.16 * sin(q.t * 1.1)))); const w = q.k < 0 ? q.k * 2 : q.k * 0.7; b(2, Aff.mul(h, pivot(-22, 40, 0, (q.odd ? w : w * 0.3) + s * 0.5))); b(3, Aff.mul(h, pivot(22, 40, 0, (q.odd ? w * 0.3 : w) - s * 0.5))); }
});
/* 尸犬 */
kind("hound", {
  make(m) {
    const F = "#8d6a68", D = "#5f4446", B = "#e8dcc4"; for (const [i, z] of [[4, 11], [5, -11]]) { m.on(i); for (const s of [-1, 1]) { m.tube([s * 6, 16, z], [s * 6.4, 2, z + 1.4], 3, 2, D, { seg: 6 }); m.ball(s * 6.4, 1.6, z + 3, 2.6, 1.8, 3.8, D, { seg: 6, ring: 4 }); } } m.on(0).ball(0, 19, 1, 9.4, 9, 17, F, { seg: 9, ring: 7 }); for (let i = 0; i < 4; i++) m.lathe([[2.4, 0], [0, 8]], B, { m: A(0, 26 - i * 0.8, 10 - i * 7, -0.5), seg: 4 }); m.horn([[0, 21, -16], [0, 28, -24], [2, 36, -25]], [2.6, 2, 0.3], D, { seg: 5 });
    m.on(1); m.ball(0, 26, 19, 8, 7.4, 8.4, F, { seg: 9, ring: 7 }); m.box(0, 23.6, 28, 4.6, 3.4, 6, F, { seg: 6, ring: 5 }); m.ball(0, 25.6, 33.6, 1.8, 1.5, 1.2, "#2a1c1e", { seg: 5, ring: 4, line: 0 }); for (const s of [-1, 1]) { m.ball(s * 4, 28.6, 25.4, 1.7, 1.5, 1, "#ffd24a", { seg: 5, ring: 4, emit: 1, line: 0 }); m.lathe([[3, 0], [2, 5], [0, 10]], D, { m: A(s * 5.4, 31, 16, -0.3, 0, -s * 0.4), seg: 4 }); m.lathe([[1, 0], [0, -4]], B, { m: A(s * 2.6, 21.6, 31.4), seg: 4, line: 0.5 }); }
  },
  move(b, q) { const g = q.ph * 1.5, r = q.r, h = A(0, abs(sin(g)) * 4 * r, 7 * Math.max(0, q.k), -0.12 * sin(g) * r - 0.22 * q.k); b(0, h); b(1, Aff.mul(h, pivot(0, 22, 12, 0.3 * q.k, 0.2 * sin(q.t * 2) * (1 - r)))); b(4, Aff.mul(h, pivot(0, 16, 11, sin(g) * 0.9 * r - 0.6 * Math.max(0, q.k)))); b(5, Aff.mul(h, pivot(0, 16, -11, -sin(g) * 0.9 * r))); }
});
/* 夜鸦 */
kind("crow", {
  fly: 34, make(m) {
    const F = "#4b4470", D = "#322c52"; m.on(0).ball(0, 0, 0, 7, 7, 12, F, { seg: 9, ring: 7 }); m.slab([[-4, 0], [4, 0], [7, -14], [0, -17], [-7, -14]], 1.6, D, { m: A(0, 1, -10, Math.PI / 2 + 0.1, 0, 0) }); m.on(1).ball(0, 6, 10, 6.4, 6.2, 6.4, F, { seg: 9, ring: 7 }); m.lathe([[2.8, 0], [1.8, 5], [0, 11]], "#ffb52e", { m: A(0, 5, 15, Math.PI / 2 + 0.16), seg: 5 }); for (const s of [-1, 1]) m.ball(s * 3.6, 8, 14, 1.9, 2.1, 1, "#ff6a5a", { seg: 6, ring: 5, emit: 1, line: 0 }); m.lathe([[2.4, 0], [0, 7]], D, { m: A(0, 11, 8, -0.6), seg: 4 });
    for (const s of [-1, 1]) { m.on(s < 0 ? 2 : 3); m.slab([[0, 5], [s * 14, 9], [s * 28, 4], [s * 25, -3], [s * 19, -2], [s * 16, -9], [s * 11, -5], [s * 6, -10], [0, -6]], 1.8, F, { m: A(s * 5, 2, 0, Math.PI / 2, 0, 0), edge: D }); }
  },
  move(b, q) { const f = sin(q.t * 9 + q.ph), h = A(0, 34 + 4 * sin(q.t * 3), 10 * Math.max(0, q.k), 0.2 * q.r + 0.3 * q.k); b(0, h); b(1, h); b(2, Aff.mul(h, pivot(-5, 2, 0, 0, 0, -f * 0.7))); b(3, Aff.mul(h, pivot(5, 2, 0, 0, 0, f * 0.7))); }
});
/* 重尸 */
kind("brute", {
  size: 1.14, make(m) {
    const F = "#8fa07a", D = "#5f6a4c", B = "#7a5a44"; for (const s of [-1, 1]) { m.on(s < 0 ? 4 : 5); m.lathe([[7, 18], [6.4, 6], [7.4, 0]], B, { m: A(s * 9, 0, 0), seg: 7 }); m.ball(s * 9, 2.4, 3, 7, 3.6, 9, D, { seg: 7, ring: 5 }); } m.on(0).ball(0, 32, -2, 19, 18, 16, F, { seg: 10, ring: 8 }); m.lathe([[15, 14], [17.4, 18], [16, 24]], B, { seg: 10 }); m.ball(-6, 44, -8, 13, 11, 12, F, { seg: 9, ring: 7 }); for (const [x, y, z] of [[6, 38, 13], [-8, 28, 14.6], [9, 26, 12.4]]) m.box(x, y, z, 3.6, 1, 1, "#e8dcc4", { seg: 4, ring: 4, rot: [0, 0, 0.5], line: 0.5 });
    m.on(1).ball(2, 47, 9, 9.4, 9, 9, F, { seg: 9, ring: 7 }); m.box(2, 42, 14, 7, 3.4, 5, D, { seg: 6, ring: 5 }); for (const s of [-1, 1]) m.ball(2 + s * 3.8, 49, 17, 1.8, 1.8, 1, "#ffe07a", { seg: 5, ring: 4, emit: 1, line: 0 }); m.on(2); m.tube([-18, 40, 0], [-25, 22, 8], 7, 6, F, { seg: 7 }); m.ball(-26, 18, 9, 7.4, 7, 7.4, D, { seg: 7, ring: 5 }); m.tube([-26, 12, 0], [-26, 30, 34], 3.4, 7.4, "#8a5f3c", { seg: 7 }); for (let i = 0; i < 4; i++) m.lathe([[2, 0], [0, 6]], "#e8dcc4", { m: A(-26 + 6 * cos(i * 1.6), 28 + 6 * sin(i * 1.6), 28, 0, 0, i * 1.6 - 1.57), seg: 4 }); m.on(3); m.tube([18, 38, 0], [24, 20, 6], 7, 6, F, { seg: 7 }); m.ball(24.6, 16, 7, 7, 7, 7, D, { seg: 7, ring: 5 });
  },
  move(b, q) { const s = sin(q.ph) * q.r, h = A(0, abs(cos(q.ph)) * 2 * q.r + sin(q.t * 1.8), 0, 0.12 * q.r + 0.24 * q.k, 0, s * 0.12); b(4, pivot(0, 18, 0, -s * 0.6)); b(5, pivot(0, 18, 0, s * 0.6)); b(0, h); b(1, Aff.mul(h, pivot(0, 42, 4, 0.1 * sin(q.t * 1.3)))); b(2, Aff.mul(h, pivot(-18, 40, 0, q.k < 0 ? q.k * 2.2 : q.k * 0.8 + s * 0.3))); b(3, Aff.mul(h, pivot(18, 38, 0, -s * 0.5 + 0.4 * q.k))); }
});
/* 跳蛛 */
kind("spider", {
  size: 1.1, make(m) {
    const F = "#7a5a94", D = "#4a3462"; m.on(0).ball(0, 20, -12, 16, 14, 17, F, { seg: 10, ring: 7 }); for (const [x, z] of [[0, -14], [-6, -6], [6, -6]]) m.ball(x, 32.4, z, 3.4, 1.6, 3.4, "#ff9ae0", { seg: 7, ring: 4, emit: 0.7, line: 0.4 }); m.ball(0, 17, 8, 10, 9, 10, D, { seg: 9, ring: 7 }); m.on(1); for (const [x, y, r] of [[-4, 21, 2.6], [4, 21, 2.6], [-8, 19, 1.7], [8, 19, 1.7]]) m.ball(x, y, 16, r, r, 1.4, "#ffe07a", { seg: 6, ring: 5, emit: 1, line: 0 }); for (const s of [-1, 1]) m.horn([[s * 4, 13, 15], [s * 6, 9, 20], [s * 2, 5, 21]], [2, 1.6, 0.3], "#e8dcc4", { seg: 5 });
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, a = (k - 1.5) * 0.55; m.on((k + (i % 2)) % 2 ? 4 : 5); const x = s * cos(a), z = sin(a); m.horn([[x * 8, 17, 4 + z * 8], [x * 24, 32, 4 + z * 24], [x * 34, 14, 4 + z * 36], [x * 38, 0, 4 + z * 40]], [2.8, 2.6, 2, 0.7], D, { seg: 5, up: [0, 1, 0.01] }); }
  },
  move(b, q) { const g = q.ph * 1.6, h = A(0, abs(sin(g)) * 1.6 * q.r + sin(q.t * 2.4) * 0.8 + 16 * Math.max(0, q.k), 10 * Math.max(0, q.k), -0.18 * q.k); b(0, h); b(1, h); b(4, Aff.mul(h, A(0, Math.max(0, sin(g)) * 5 * q.r, 0, 0, sin(g) * 0.16 * q.r))); b(5, Aff.mul(h, A(0, Math.max(0, -sin(g)) * 5 * q.r, 0, 0, -sin(g) * 0.16 * q.r))); }
});
/* 萤火灵：不打人的小家伙，抱着一团光 */
kind("wisp", {
  glow: "#b8ff8a", make(m) { m.on(0).lathe([[0, 2], [6, 6], [10, 13], [10.4, 20], [6, 28], [0, 31]], (u, v) => mix("#6fd86a", "#eaffc8", v), { seg: 10, emit: 0.55 }); m.horn([[0, 30, 0], [2, 37, 0], [8, 40, 0], [10, 36, 0]], [2, 1.6, 1.2, 0.4], "#5fb84a", { seg: 5, up: [0, 0, 1] }); for (const s of [-1, 1]) m.ball(s * 3.8, 19, 9, 1.6, 2.6, 0.9, "#2a4a24", { seg: 6, ring: 5, line: 0 }); for (const s of [-1, 1]) { m.on(s < 0 ? 2 : 3); m.horn([[s * 9, 16, 0], [s * 19, 23, -4], [s * 24, 15, -7]], [1, 5, 0.4], "#c8ff9a", { flat: 0.25, seg: 6, emit: 0.4 }); } },
  move(b, q) { const h = A(0, 8 + 4 * sin(q.t * 2.6), 0, 0.2 * q.r), f = sin(q.t * 14) * 0.5; b(0, h); b(2, Aff.mul(h, pivot(-9, 16, 0, 0, 0, f))); b(3, Aff.mul(h, pivot(9, 16, 0, 0, 0, -f))); }
});
/* 唤潮者：背着大海螺，从河里爬出来的 */
kind("tide", {
  size: 1.5, glow: "#6fe8f4", make(m) {
    const F = "#4aa8a8", D = "#2a6a7a", S = "#f0dcc0", P = "#e8a08a"; for (const s of [-1, 1]) { m.on(s < 0 ? 4 : 5); m.lathe([[10, 16], [9, 6], [11, 0]], D, { m: A(s * 15, 0, 4), seg: 7 }); for (const q of [-1, 0, 1]) m.lathe([[2.4, 0], [0, 7]], S, { m: A(s * 15 + q * 6, 2, 13, 1.4), seg: 4 }); } m.on(0).ball(0, 30, 4, 24, 20, 22, F, { seg: 11, ring: 8 }); m.ball(0, 24, 18, 17, 13, 10, "#a8e0d0", { seg: 9, ring: 7 });
    /* 海螺：一圈一圈往上收 */ for (let i = 0; i < 6; i++) { const k = 1 - i * 0.155; m.lathe([[26 * k, 0], [30 * k, 6 * k], [25 * k, 14 * k], [18 * k, 17 * k]], i % 2 ? P : S, { m: Aff.mul(A(0, 36, -12, -0.75), A(0, i * 11.4 - i * i * 0.6, 0, 0, i)), seg: 12, gloss: 0.4 }); } m.lathe([[4.6, 0], [0, 13]], S, { m: Aff.mul(A(0, 36, -12, -0.75), A(0, 45, 0)), seg: 8 });
    m.on(1).ball(0, 48, 22, 15, 13, 13, F, { seg: 10, ring: 8 }); for (const s of [-1, 1]) { m.ball(s * 6.6, 51, 33, 3.4, 4, 2, "#eaffff", { seg: 7, ring: 5, emit: 1, line: 0 }); m.horn([[s * 9, 58, 20], [s * 17, 70, 18], [s * 14, 84, 22], [s * 22, 92, 20]], [3.4, 3, 2.2, 0.6], P, { seg: 6 }); m.horn([[s * 13, 62, 19], [s * 26, 70, 14], [s * 30, 80, 14]], [2.4, 2, 0.4], P, { seg: 5 }); } for (let i = -2; i <= 2; i++) m.horn([[i * 5, 40, 31], [i * 6, 30, 37], [i * 7, 20 + abs(i) * 3, 35]], [2.8, 2.2, 0.5], D, { seg: 5, up: [0, 0, 1] });
    for (const s of [-1, 1]) { m.on(s < 0 ? 2 : 3); m.tube([s * 22, 36, 8], [s * 38, 24, 22], 8, 7, F, { seg: 8 }); m.ball(s * 41, 18, 27, 13, 11, 14, S, { seg: 9, ring: 7, gloss: 0.5 }); m.lathe([[6, 0], [4, 10], [0, 20]], P, { m: A(s * 38, 18, 36, 1.4, 0, s * 0.2), seg: 6 }); m.lathe([[5, 0], [3, 8], [0, 15]], P, { m: A(s * 46, 16, 35, 1.5, 0, -s * 0.3), seg: 6 }); }
  },
  move(b, q) { const s = sin(q.ph) * q.r, h = A(0, sin(q.t * 1.6) * 1.4 + 4 * Math.max(0, -q.k), 0, 0.16 * q.k, 0, s * 0.06); b(4, pivot(0, 16, 4, -s * 0.5)); b(5, pivot(0, 16, 4, s * 0.5)); b(0, h); b(1, Aff.mul(h, pivot(0, 42, 14, 0.05 * sin(q.t * 1.3) + 0.2 * q.k, 0.12 * sin(q.t * 0.9)))); const w = q.k < 0 ? q.k * 1.3 : q.k * 0.6; b(2, Aff.mul(h, pivot(-22, 36, 8, q.big || q.odd ? w : w * 0.2, 0, 0.08 * sin(q.t * 1.7)))); b(3, Aff.mul(h, pivot(22, 36, 8, q.big || !q.odd ? w : w * 0.2, 0, -0.08 * sin(q.t * 1.7)))); }
});
/* 长夜之影：一大团夜色披着斗篷，背后一弯月亮 */
kind("shadow", {
  size: 1.72, glow: "#b07aff", make(m) {
    const F = "#33265c", D = "#1e1440", L = "#6a4ac0", G = "#d8b0ff"; m.on(0).lathe([[30, 0], [27, 8], [22, 24], [19, 42], [15, 54], [9, 60]], (u, v) => mix(D, F, v * 1.2 > 1 ? 1 : v * 1.2), { seg: 18, wave: (t, v) => (1 - v) * 4 * sin(t * 6), drop: (t, v) => (v < 0.1 ? 6 * abs(sin(t * 5)) : 0) }); m.lathe([[21, 44], [26, 47], [22, 56], [11, 62]], L, { seg: 14, wave: (t, v) => (1 - v) * 3 * abs(sin(t * 5)) }); for (let i = 0; i < 5; i++) m.lathe([[0, -3], [2.6, 0], [0, 3]], G, { m: A(0, 20 + i * 7, 22 - i * 1.6, 0.1), seg: 4, facet: true, emit: 1, line: 0.4 });
    m.on(1).ball(0, 70, 1, 13, 12.4, 12, "#0e0820", { seg: 10, ring: 8 }); m.lathe([[15, 58], [18, 66], [17, 78], [9, 90], [2, 98], [0, 99]], (u, v) => mix(F, L, v * 0.6), { half: [0.72, TAU - 0.72], seg: 13 }); m.lathe([[14.6, 58], [17.6, 66], [16.6, 78], [8.6, 89]], "#1a1038", { half: [0.72, TAU - 0.72], seg: 13, inside: true, line: 0 }); for (const s of [-1, 1]) { m.slab([[-3.6, 0], [3.6, 1.6], [2.4, -2], [-2, -2.2]], 1.4, "#f0d8ff", { m: A(s * 5.4, 71, 12.6, 0, 0, s * -0.1), emit: 1, line: 0 }); m.horn([[s * 12, 84, 0], [s * 24, 98, -2], [s * 20, 114, -4], [s * 28, 126, -4]], [4, 3.6, 2.6, 0.5], D, { seg: 6 }); }
    m.on(6); const M = []; for (let i = 0; i <= 14; i++) { const a = lerp(-2.3, 2.3, i / 14); M.push([sin(a) * 36, -cos(a) * 36]); } for (let i = 14; i >= 0; i--) { const a = lerp(-2.05, 2.05, i / 14); M.push([sin(a) * 29, -cos(a) * 29 + 8]); } m.slab(M, 4, "#ffe9b0", { m: A(0, 78, -22), emit: 0.85, bevel: 1.2 });
    for (const s of [-1, 1]) { m.on(s < 0 ? 2 : 3); m.horn([[s * 18, 50, 2], [s * 34, 42, 12], [s * 40, 30, 26]], [8, 7, 5], F, { seg: 7 }); m.ball(s * 41, 27, 29, 7, 6.4, 7, D, { seg: 7, ring: 6 }); for (let i = -1; i <= 1; i++) m.horn([[s * 41 + i * 5, 26, 33], [s * 42 + i * 7, 22, 43], [s * 41 + i * 6, 12, 48]], [2.6, 2, 0.3], G, { seg: 5, emit: 0.4 }); }
  },
  move(b, q) { const h = A(0, 9 + 4 * sin(q.t * 1.4), 0, 0.1 * q.r + 0.16 * q.k, 0, 0.03 * sin(q.t)); b(0, h); b(1, Aff.mul(h, pivot(0, 60, 0, 0.12 * q.k, 0.1 * sin(q.t * 0.8)))); b(6, Aff.mul(h, pivot(0, 78, -22, 0, 0, 0.12 * sin(q.t * 0.7)))); const w = q.k < 0 ? q.k * 1.5 : q.k * 0.7; b(2, Aff.mul(h, pivot(-18, 50, 2, q.big || q.odd ? w : w * 0.2, 0, 0.1 * sin(q.t * 1.3)))); b(3, Aff.mul(h, pivot(18, 50, 2, q.big || !q.odd ? w : w * 0.2, 0, -0.1 * sin(q.t * 1.3)))); }
});

const NB = 7, models = new Map();
export function modelOf(k, side = 0) { const key = k + side; let m = models.get(key); if (!m) { m = new Mesh(); KINDS[k].make(m, SIDE[side]); m.pack(); models.set(key, m); } return m; }
export const glowOf = (k) => (KINDS[k] || {}).glow || null;

const J = Aff.id(), J2 = Aff.id();
/* 场上的一只：每帧 step 一次，然后把 mesh 和 B 交给 Stage.add */
export class Mob {
  constructor(k, side) { this.k = k; this.K = KINDS[k]; this.mesh = modelOf(k, side); this.B = new Float32Array(NB * 12); this.ph = Math.random() * TAU; this.t = Math.random() * 9; this.r = 0; this.face = null; this.seen = 0; }
  /* s：x y z 站哪，ang 朝哪，v 走多快，wind 出手过了几秒（-1 没出手）、at 第几秒打出去，hits 第几下，hurt 刚挨打，stun，ko 倒下几成，born 出来几成，scale */
  step(dt, s) {
    this.t += dt; this.r += (clamp(s.v / 120, 0, 1) - this.r) * Math.min(1, dt * 12); this.ph = (this.ph + dt * clamp(s.v / 17, 0, 15)) % TAU; if (this.face == null) this.face = s.ang; const d = Math.atan2(sin(s.ang - this.face), cos(s.ang - this.face)); this.face += d * Math.min(1, dt * 12);
    let k = 0; if (s.wind >= 0) { const a = s.at || 0.3; k = s.wind < a * 0.72 ? -(1 - (1 - s.wind / (a * 0.72)) ** 2) : s.wind < a ? lerp(-1, 1, (s.wind - a * 0.72) / (a * 0.28)) : Math.max(0, 1 - (s.wind - a) / 0.24); }
    const ko = s.ko || 0, born = s.born ?? 1, S = this.K.size * (s.scale || 1) * (0.3 + 0.7 * born) * (ko ? Math.max(0.02, 1 - ko * ko) : 1), root = A(s.x, (s.z || 0) - (ko ? 6 * ko : 0), s.y, -0.2 * (s.hurt || 0) - 1.2 * ko, Math.PI / 2 - this.face, s.stun ? 0.12 * sin(this.t * 9) : 0, S, S, S, J), B = this.B; const q = { ph: this.ph, r: this.r, k, t: this.t, odd: (s.hits || 0) % 2 === 1, big: (s.hits || 0) % 3 === 2 };
    this.K.move((i, m) => { Aff.mul(root, m, J2); B.set(J2, i * 12); }, q); return this;
  }
}

/* ================= 不动的：灯塔、水晶 ================= */
let kit = null;
export function still() {
  if (kit) return kit; const P = {}, make = (k, f) => { const m = new Mesh(); f(m); P[k] = m.pack(); };
  for (const t of [0, 1]) { const C = SIDE[t], S = t ? "#e0c6b4" : "#c9d4ec", S2 = t ? "#b8947e" : "#94a4cc", R = t ? "#b83a30" : "#2f62c8";
    make("tower" + t, (m) => {
      m.lathe([[52, 0], [52, 7], [45, 11], [43, 16]], (u, v) => (v < 0.4 ? S2 : S), { seg: 8, facet: true }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; if (i % 2) continue; m.box(sin(a) * 44, 15, cos(a) * 44, 8, 13, 8, S2, { rot: [0, a, 0], seg: 5, ring: 4, e: 0.14 }); m.lathe([[0, 26], [5, 32], [0, 40]], C.glow, { m: A(sin(a) * 44, 0, cos(a) * 44), seg: 4, facet: true, emit: 0.9 }); }
      m.lathe([[34, 14], [30, 40], [25, 74], [22.5, 104]], (u, v) => tone(S, 0.86 + 0.16 * v), { seg: 12 }); for (const y of [34, 66, 96]) { const r = 31.4 - (y - 30) * 0.12; m.lathe([[r, y], [r + 2.4, y + 1.6], [r + 2, y + 6.4], [r - 1, y + 8]], R, { seg: 12, gloss: 0.3 }); } m.lathe([[6, 0], [6, 17], [0, 23]], "#5a4030", { m: A(0, 16, 32.6, -0.06), seg: 8, sz: 0.4 }); for (const [y, a] of [[52, 0], [84, 0.5], [84, -0.5]]) m.box(sin(a) * (30 - (y - 40) * 0.13), y, cos(a) * (30 - (y - 40) * 0.13), 3.4, 5.6, 2, C.glow, { rot: [0, a, 0], seg: 5, ring: 4, emit: 0.95 });
      m.lathe([[22, 103], [36, 110], [37, 114], [35, 117], [0, 117.4]], (u, v) => (v < 0.4 ? S2 : S), { seg: 12 }); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; m.lathe([[2.2, 116], [2.2, 126], [0, 128.6]], S2, { m: A(sin(a) * 33, 0, cos(a) * 33), seg: 4, line: 0.6 }); } m.lathe([[32, 124], [34, 125], [34, 127], [32, 128]], R, { seg: 12, line: 0.7 });
      m.lathe([[17, 117], [19, 124], [19, 150], [16, 158]], C.glow, { seg: 8, facet: true, emit: 1, line: 0.8 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8 - TAU / 16; m.tube([sin(a) * 19.4, 117, cos(a) * 19.4], [sin(a) * 18.4, 157, cos(a) * 18.4], 1.7, 1.7, R, { seg: 5 }); } m.lathe([[15, 156], [28, 159], [22, 168], [9, 180], [3.6, 188], [0, 189]], R, { seg: 8, facet: true, gloss: 0.5 }); m.ball(0, 193, 0, 5, 5.4, 5, C.glow, { seg: 8, ring: 6, emit: 0.8 });
    });
    make("ruin" + t, (m) => { m.lathe([[52, 0], [52, 7], [45, 11], [30, 13], [0, 13.4]], (u, v) => (v < 0.4 ? S2 : S), { seg: 8, facet: true }); m.lathe([[33, 12], [30, 30], [24, 34]], S, { half: [0.4, 3.4], seg: 7, drop: (a, v) => (v > 0.4 ? 9 * sin(a * 5) : 0) }); m.lathe([[24, 32], [27, 20], [29, 12]], S2, { half: [0.4, 3.4], seg: 7, inside: true }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 26 + (i * 17) % 40; rock(m, cos(a) * r, 6 + (i % 3) * 3, sin(a) * r, 9 + (i % 4) * 2.4, 7 + (i % 3) * 2, 8, i % 3 ? S : S2, i); } m.lathe([[20, 0], [16, 8], [0, 12]], R, { m: A(38, 8, -18, 1.2, 0.4, 0.5), seg: 8, facet: true }); });
    make("core" + t, (m) => {
      for (const [r, y, h, c] of [[112, 0, 9, S2], [92, 9, 9, S], [72, 18, 8, S2]]) m.lathe([[r, y], [r, y + h - 1.6], [r - 2.4, y + h], [r - 21, y + h + 0.2]], c, { seg: 12, facet: true }); m.lathe([[52, 26.2], [48, 30], [0, 30.4]], R, { seg: 20, gloss: 0.5 }); m.lathe([[34, 30], [30, 31], [0, 31.2]], C.glow, { seg: 20, emit: 1, line: 0 });
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, x = sin(a), z = cos(a); m.horn([[x * 66, 24, z * 66], [x * 76, 62, z * 76], [x * 62, 104, z * 62], [x * 32, 132, z * 32]], [10, 9, 6.6, 1.6], (u, v) => mix(S, R, v), { seg: 7, gloss: 0.3, up: [z, 0, -x] }); m.ball(x * 70, 30, z * 70, 14, 9, 14, S2, { seg: 8, ring: 6 }); m.ball(x * 32, 136, z * 32, 5, 5, 5, C.glow, { seg: 7, ring: 5, emit: 1 }); }
    });
    make("gem" + t, (m) => { const c = t ? ["#c82a3a", "#ff7a5a", "#ffd0b0"] : ["#2a62e0", "#6ab4ff", "#dff2ff"]; m.lathe([[0, -52], [24, -14], [28, 8], [16, 34], [0, 50]], (u, v) => (v < 0.35 ? c[0] : v < 0.7 ? c[1] : c[2]), { seg: 6, facet: true, gloss: 1, emit: 0.35 }); });
    make("chip" + t, (m) => { m.lathe([[0, -10], [5, -2], [4, 5], [0, 11]], t ? "#ff9a7a" : "#8fd0ff", { seg: 5, facet: true, gloss: 1, emit: 0.4 }); });
    make("ball" + t, (m) => { m.ball(0, 0, 0, 13, 13, 13, C.glow, { seg: 10, ring: 8, emit: 1 }); m.lathe([[13.4, -2], [14.6, 0], [13.4, 2]], R, { seg: 12, gloss: 0.6 }); });
  }
  make("shot", (m) => { m.lathe([[0, -11], [6, 0], [4, 7], [0, 11]], "#ffe9a0", { m: A(0, 0, 0, Math.PI / 2), seg: 7, emit: 1 }); }); make("feather", (m) => { m.slab([[-3, 0], [0, 12], [3, 0], [0, -9]], 1.4, "#6a5a9a", { m: A(0, 0, 0, Math.PI / 2) }); });
  make("wall", (m) => { for (let i = -2; i <= 2; i++) m.box(i * 38, 30, 0, 20, 34 - abs(i) * 3, 9, i % 2 ? "#a8e4ff" : "#c8f0ff", { seg: 5, ring: 4, e: 0.16, gloss: 0.7, emit: 0.25 }); });
  return (kit = P);
}
export { SIDE };
