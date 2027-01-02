/* 长夜乱斗的 3D 特效（2026-12-26）：刀光、突刺、藤鞭、石柱、水、火、光圈，还有飞着的箭和光球。
   都是画一帧用的小函数，第一个参数 g 是 brawl-gl.js 的 Stage；k 是这个特效过了几成（0～1）。
   坐标跟场地一样：x 往右、y 往下（朝镜头）、z 往上。画的顺序：g.under 贴地、g.over 盖在上面、g.glow 发亮。 */
import { Mesh, Aff, rgb, tone, mix, place } from "./brawl-gl.js?v=1798872440";
import { orbMesh } from "./brawl-men.js?v=1798872440";

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const out = (k) => 1 - (1 - k) * (1 - k);
/* 颜色带透明度 */
export const ink = (c, a = 1) => { const q = rgb(c); return [q[0], q[1], q[2], a]; };

/* ================= 近战 ================= */
/* 弯弯的一道刀光：在离地 z 的地方扫过去，扫过 a 两边各 half；dir -1 反着扫；thick 多厚（占半径几成）；lean 一头高一头低 */
export function cut(g, x, y, z, r, a, half, dir, k, thick, c0, c1, lean = 0.14) {
  const head = clamp(k * 2.4, 0, 1), tail = clamp(k * 1.9 - 0.65, 0, 1), fade = 1 - clamp((k - 0.45) / 0.55, 0, 1); if (head - tail < 0.02 || fade <= 0) return;
  const N = 14, P = []; for (let i = 0; i <= N; i++) { const q = a + dir * half * (2 * lerp(tail, head, i / N) - 1); P.push([cos(q), sin(q), z + lean * r * sin(q - a) * dir]); }
  sweep(g, P, N, fade, thick, r, c0, c1, (p, R) => [x + p[0] * R, y + p[1] * R, p[2]]);
}
/* 从头顶往前劈下来的一道刀光（竖着的） */
export function chop(g, x, y, z, r, a, k, thick, c0, c1) {
  const head = clamp(k * 2.6, 0, 1), tail = clamp(k * 1.9 - 0.6, 0, 1), fade = 1 - clamp((k - 0.42) / 0.58, 0, 1); if (head - tail < 0.02 || fade <= 0) return;
  const N = 12, C = cos(a), S = sin(a), P = []; for (let i = 0; i <= N; i++) { const q = lerp(2.2, -0.32, lerp(tail, head, i / N)); P.push([cos(q), sin(q)]); }
  sweep(g, P, N, fade, thick, r, c0, c1, (p, R) => [x + C * p[0] * R, y + S * p[0] * R, Math.max(2, z + p[1] * R * 0.62)]);
}
/* 竖着转一整圈的刀光（贝克的第二下）：从身后过头顶、劈到身前、贴着地回到身后。朝镜头歪一点，从哪边看都看得出是一个圈 */
export function wheel(g, x, y, z, r, a, k, thick, c0, c1) {
  const head = clamp(k * 1.9, 0, 1), tail = clamp(k * 1.8 - 0.85, 0, 1), fade = 1 - clamp((k - 0.55) / 0.45, 0, 1); if (head - tail < 0.02 || fade <= 0) return;
  const N = 30, C = cos(a), S = sin(a), up = r * 0.7, mid = Math.max(z, up * 0.92), P = []; for (let i = 0; i <= N; i++) { const q = lerp(2.9, 2.9 - TAU, lerp(tail, head, i / N)); P.push([cos(q), sin(q)]); }
  sweep(g, P, N, fade, thick, r, c0, c1, (p, R) => { const l = p[1] * R * 0.32; return [x + C * p[0] * R - S * l, y + S * p[0] * R + C * l, Math.max(2, mid + p[1] * R * 0.7)]; });
}
function sweep(g, P, N, fade, thick, r, c0, c1, at) {
  for (const [c, th, R, al, to] of [[rgb(c1), thick, r, 0.92, g.over], [rgb(c0), thick * 0.42, r * 0.985, 1, g.over], [rgb(c1), thick * 0.9, r * 1.03, 0.42, g.glow]]) {
    const w = (t) => R * (1 - th * Math.sin(Math.PI * Math.pow(t, 0.7))), e = (t) => [c[0], c[1], c[2], al * fade * clamp(t * 2.4, 0, 1)]; let a0 = null, a1 = null, k0 = null;
    for (let i = 0; i <= N; i++) { const t = i / N, b0 = at(P[i], R), b1 = at(P[i], w(t)), k1 = e(t); if (i) { g.tri(a0, b0, a1, k0, to, k1, k0); g.tri(a1, b0, b1, k0, to, k1, k1); } a0 = b0; a1 = b1; k0 = k1; }
  }
}
/* 刺出去的一下：两头尖的长条，先伸出去再收细 */
export function poke(g, x, y, z, a, r0, r1, w, k, c0, c1) {
  const L = lerp(r0, r1, out(clamp(k / 0.34, 0, 1))), s = lerp(r0, L, clamp((k - 0.3) / 0.7, 0, 1) * 0.9), fade = 1 - clamp((k - 0.4) / 0.6, 0, 1), C = cos(a), S = sin(a), m = lerp(s, L, 0.62); if (fade <= 0) return;
  for (const [c, n, al, to] of [[c1, 1, 0.9, g.over], [c0, 0.45, 1, g.over], [c1, 1.8, 0.36, g.glow]]) {
    const K = ink(c, al * fade), O = ink(c, 0), tip = [x + C * L, y + S * L, z], end = [x + C * s, y + S * s, z], l = [x + C * m - S * w * n, y + S * m + C * w * n, z], r = [x + C * m + S * w * n, y + S * m - C * w * n, z], u = [x + C * m, y + S * m, z + w * n * 0.8], d = [x + C * m, y + S * m, z - w * n * 0.8];
    g.tri(end, l, r, O, to, K, K); g.tri(l, tip, r, K, to, K, K); g.tri(end, u, d, O, to, K, K); g.tri(u, tip, d, K, to, K, K);
  }
}
/* 飞出去的月牙斩 */
export function moon(g, x, y, z, a, w, c0, c1, al = 1) {
  const N = 12, C = cos(a), S = sin(a), at = (q, R, X0, dz) => { const X = cos(q) * R * 0.66 + X0, Y = sin(q) * R; return [x + C * X - S * Y, y + S * X + C * Y, z + dz]; };
  for (const [c, th, R, dz, e, to] of [[c1, 0.62, 1.08, -3, 0.85, g.over], [c1, 0.5, 1.02, 4, 0.9, g.over], [c0, 0.24, 1, 5, 1, g.over], [c1, 0.9, 1.14, 3, 0.45, g.glow]]) {
    const K = ink(c, e * al), O = ink(c, e * al * 0.12); let p0 = null, p1 = null; for (let i = 0; i <= N; i++) { const q = (i / N * 2 - 1) * 1.32, b0 = at(q, R * w, -w * 0.4, dz), t = cos(q * 1.18) * th * w, b1 = at(q, R * w, -w * 0.4 - Math.max(0, t), dz); if (i) { g.tri(p0, b0, p1, K, to, K, O); g.tri(p1, b0, b1, O, to, K, O); } p0 = b0; p1 = b1; }
  }
  for (let i = -2; i <= 2; i++) { const Y = i * w * 0.36, X = -w * (0.2 + 0.1 * i * i); g.ribbon([[x + C * X - S * Y, y + S * X + C * Y, z, 3.2, 0.5 * al], [x + C * (X - w * 1.3) - S * Y, y + S * (X - w * 1.3) + C * Y, z, 0.4, 0]], ink(c1)); } g.disc(x, y, w * 1.25, ink(c1, 0.22 * al), 0);
}
/* 藤鞭：手先走，鞭梢慢半拍甩出去 */
export function whip(g, x, y, z, a, r, k, dir) {
  const p = clamp(k / 0.42, 0, 1), back = clamp((k - 0.5) / 0.5, 0, 1), R = r * (0.35 + 0.65 * out(p)) * (1 - 0.55 * back), at = (lag) => a + dir * lerp(-1.25, 0.16, out(clamp(p * 1.25 - lag, 0, 1))) + dir * back * 0.4, q0 = at(0), q1 = at(0.16), q2 = at(0.25);
  const P = [[0, 0], [cos(q0) * R * 0.38, sin(q0) * R * 0.38], [cos(q1) * R * 0.74, sin(q1) * R * 0.74], [cos(q2) * R, sin(q2) * R]], fade = 1 - clamp((k - 0.7) / 0.3, 0, 1), N = 16, L = [];
  for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, b = (j) => u * u * u * P[0][j] + 3 * u * u * t * P[1][j] + 3 * u * t * t * P[2][j] + t * t * t * P[3][j]; L.push([x + b(0), y + b(1), z + 12 * sin(t * Math.PI) - 8 * t]); }
  for (const [c, w, up] of [["#1f5428", 8, 0], ["#5cb84a", 6, 1], ["#c8f59a", 2.4, 3]]) g.ribbon(L.map(([X, Y, Z], i) => [X, Y, Z + up, Math.max(1, w * (1.1 - i / N * 0.85)), fade]), ink(c), g.over);
  for (let i = 3; i < N; i += 2) leaf(g, L[i], q0 + (i % 4 < 2 ? 1.1 : -1.1), 13, i % 4 < 2 ? "#8fe06a" : "#6cc850", fade); const e = L[N]; if (p >= 1 && back < 1) { g.puff(e[0], e[1], e[2], 24 * (1 - back), ink("#d8ffb0", 0.8), 0, g.glow); g.halo(e[0], e[1], e[2], 12 + 30 * back, 5, ink("#f4ffe0", 1 - back)); }
}
/* 一片叶子 */
export function leaf(g, p, a, s, c, al = 1, tilt = 0) { const C = cos(a), S = sin(a), K = ink(c, al), D = ink(tone(c, 0.72), al), t = [p[0] + C * s, p[1] + S * s, p[2] + tilt * s], l = [p[0] + C * s * 0.45 - S * s * 0.34, p[1] + S * s * 0.45 + C * s * 0.34, p[2] + 2 + tilt * s * 0.4], r = [p[0] + C * s * 0.45 + S * s * 0.34, p[1] + S * s * 0.45 - C * s * 0.34, p[2] + 2 + tilt * s * 0.4]; g.tri(p, l, t, K); g.tri(p, t, r, D); }
/* 一圈打转的叶子 */
export function leaves(g, x, y, r, k, n = 16, spin = 7) { const e = 1 - clamp((k - 0.6) / 0.4, 0, 1), q = out(clamp(k * 2.4, 0, 1)); for (let i = 0; i < n; i++) { const a = i * TAU / n + k * spin, R = r * (0.5 + 0.5 * ((i * 7) % 5) / 4) * q; leaf(g, [x + cos(a) * R, y + sin(a) * R, 12 + 34 * ((i * 3) % 7) / 6 + 14 * k], a + 1.9, 15, i % 3 ? "#7fd85e" : "#d9ffb4", e, 0.2 * sin(i)); } }

/* ================= 圈、裂纹、光 ================= */
/* 地上推开的一圈，带一道矮矮的光墙 */
export function shock(g, x, y, r, k, c, w = 12, h = 26) {
  const R = Math.max(2, r * out(k)), e = 1 - k; g.hoop(x, y, R, w * (1 - k * 0.6), ink(c, e)); g.disc(x, y, R, ink(c, 0.16 * e), 0.6); if (h) ring(g, x, y, R * 0.97, 0, h * (1 - k * 0.5), ink(c, 0.55 * e), ink(c, 0));
}
/* 一圈竖着的光（从 z0 到 z1，下面的颜色和上面的颜色） */
export function ring(g, x, y, r, z0, z1, c0, c1, to = g.glow, r1 = r) { const N = 26; let a = null, b = null; for (let i = 0; i <= N; i++) { const q = i * TAU / N, C = cos(q), S = sin(q), p = [x + C * r, y + S * r, z0], u = [x + C * r1, y + S * r1, z1]; if (i) { g.tri(a, p, b, c0, to, c0, c1); g.tri(b, p, u, c1, to, c0, c1); } a = p; b = u; } }
/* 普通的一圈 */
export const hoop = (g, x, y, r, k, c, w = 7) => { const R = r * out(k); g.hoop(x, y, R, w * (1 - k * 0.7), ink(c, 1 - k)); };
/* 地裂：从中间裂出去 */
export function cracks(g, x, y, r, k, n = 9, c = "#5a4636", hot = null) { const e = 1 - clamp((k - 0.5) / 0.5, 0, 1), q = out(clamp(k * 3.4, 0, 1)); g.disc(x, y, r * 0.42 * q, ink(hot && k < 0.35 ? hot : c, 0.34 * e), 0.35); g.disc(x, y, r * 0.2 * q, ink(c, 0.4 * e), 0.6); for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.3 + 0.24 * sin(i * 5), L = r * (0.72 + 0.28 * sin(i * 3.7)) * q, pts = [0.08, 0.4, 0.7, 1].map((t, j) => { const b = a + (j % 2 ? 0.13 : -0.05); return [x + cos(b) * L * t, y + sin(b) * L * t, 1.2, 4.6 * (1 - t) + 0.5]; }); for (let j = 0; j < 3; j++) { const p = pts[j], s = pts[j + 1], b = Math.atan2(s[1] - p[1], s[0] - p[0]), l = Math.hypot(s[0] - p[0], s[1] - p[1]) / 2; strip(g, (p[0] + s[0]) / 2, (p[1] + s[1]) / 2, l + 2, (p[3] + s[3]) / 2, b, ink(hot && k < 0.35 ? hot : c, 0.6 * e)); } } }
/* 贴地的一条 */
const strip = (g, x, y, l, w, a, c, z = 1.25, to = g.under) => g.flat(to, x, y, z, l, w, a, 7, c, 0.72, 0.86);
export const dashline = (g, x0, y0, x1, y1, w, c, z = 1.4) => { const a = Math.atan2(y1 - y0, x1 - x0), d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / 26)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; strip(g, lerp(x0, x1, t), lerp(y0, y1, t), d / n * 0.33, w, a, c, z); } };
/* 尘洛画的图：几个角的一笔。up：立起来，朝着 up 那个方向；不写就平放 */
export function sign(g, x, y, z, r, n, k, turn = 0, up = null) {
  const step = n === 8 ? 3 : 1, p = clamp(k / 0.4, 0, 1) * n, e = 1 - clamp((k - 0.5) / 0.5, 0, 1), at = (q) => { const X = cos(q) * r, Y = sin(q) * r; return up == null ? [x + X, y + Y, z] : [x - sin(up) * X, y + cos(up) * X, z + Y]; }, L = []; for (let i = 0; i <= Math.ceil(p); i++) { const f = i ? Math.min(1, p - i + 1) : 1, q0 = turn + (i - 1) * step * TAU / n, q1 = turn + i * step * TAU / n, A = at(q0), B = at(q1); L.push(i ? A.map((v, j) => lerp(v, B[j], f)) : B); }
  for (const [w, al, c, to] of [[8, 0.35, "#ffd24a", g.glow], [3.4, 1, "#ffc93c", g.over], [1.5, 1, "#fff8d8", g.over]]) g.ribbon(L.map((q) => [...q, w, al * e]), ink(c), to);
}
/* 打中的一下：白光一闪、一圈、几道短线 */
export function pop(g, x, y, z, k, c, s = 1) { const e = 1 - k; if (k < 0.45) g.puff(x, y, z, 30 * s * (0.6 + k), ink("#ffffff", 0.95 * (1 - k / 0.45)), 0.25, g.glow); g.halo(x, y, z, (14 + 34 * out(k)) * s, 7 * e * s, ink(c, e)); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.4, r0 = (16 + 30 * out(k)) * s, r1 = r0 + 18 * e * s, X = cos(a), Z = sin(a); g.ribbon([[x + X * r0, y, z + Z * r0, 3.2 * e * s, 1], [x + X * r1, y, z + Z * r1, 0.6, 1]], ink("#ffffff", e)); } }
/* 一团火：几个往上飘的火球 */
export function flame(g, x, y, z, s, t, al = 1, c = ["#ff5a1c", "#ffa02c", "#ffe9a0"]) { for (let i = 0; i < 5; i++) { const p = (t * 1.7 + i * 0.2) % 1, w = s * (0.44 - 0.3 * p), X = x + sin(t * 9 + i * 2.3) * s * 0.16, Z = z + p * s * 1.15; g.puff(X, y, Z, w, ink(p < 0.3 ? c[1] : c[0], al * (1 - p) * 0.95), 0.3, g.over, 1.25); g.puff(X, y + 0.5, Z, w * 0.55, ink(c[2], al * (1 - p)), 0.2, g.over, 1.25); } g.puff(x, y, z + s * 0.35, s * 1.1, ink(c[1], 0.3 * al), 0, g.glow); }
/* 加血的小十字 */
export function plus(g, x, y, z, s, c, al = 1) { const K = ink(c, al); g.ribbon([[x - s, y, z, s * 0.36, 1], [x + s, y, z, s * 0.36, 1]], K, g.over); g.ribbon([[x, y, z - s, s * 0.36, 1], [x, y, z + s, s * 0.36, 1]], K, g.over); }
export const heals = (g, x, y, k, c = "#7dff8a") => { for (let i = 0; i < 6; i++) { const p = clamp(k * 1.4 - i * 0.07, 0, 1), a = i * 2.2; if (p > 0 && p < 1) plus(g, x + cos(a) * 24, y + sin(a) * 16, 12 + p * 58, 6.4 * (1 - p * 0.4), i % 2 ? "#ffffff" : c, 1 - p); } g.hoop(x, y, 34 * out(k), 7 * (1 - k), ink(c, 1 - k)); };
/* 一道往上的光柱（站起来、复活） */
export function beam(g, x, y, r, k, c) { const e = 1 - k; ring(g, x, y, r * (0.7 + 0.3 * k), 0, 150, ink(c, 0.75 * e), ink(c, 0)); g.puff(x, y, 34, r * 1.5, ink(c, 0.5 * e), 0, g.glow); g.hoop(x, y, r * (1 + k), 8 * e, ink(c, e)); }

/* ================= 会飞的、立着的 ================= */
let kit = null;
const build = () => {
  const P = {}, make = (k, f) => { const m = new Mesh(); f(m); P[k] = m.pack(); };
  const shaft = (m, L, r, c, tip, w) => { m.tube([0, 0, -L], [0, 0, 0], r, r, c, { seg: 6 }); m.slab([[-w, 0], [0, w * 2.3], [w, 0], [0, w * 0.5]], r * 1.7, tip, { m: Aff.make(0, 0, 0, Math.PI / 2, 0, 0), gloss: 0.9 }); };
  make("arrow", (m) => { shaft(m, 34, 1.7, "#c89a5c", "#f4f8ff", 5.6); for (let i = 0; i < 3; i++) m.slab([[1.2, -34], [6, -38], [6, -30], [1.2, -24]], 1.1, "#e8484a", { m: Aff.mul(Aff.make(0, 0, 0, 0, 0, i * TAU / 3), Aff.make(0, 0, 0, Math.PI / 2, 0, 0)) }); });
  make("bolt", (m) => { shaft(m, 62, 3.6, "#ffe9a8", "#ffffff", 13); m.lathe([[0, -8], [9, -2], [11, 6], [5, 20], [0, 34]], "#d8ff9a", { m: Aff.make(0, 0, -10, Math.PI / 2, 0, 0), seg: 8, emit: 0.7, line: 0 }); for (let i = 0; i < 3; i++) m.slab([[3, -62], [13, -72], [13, -56], [3, -42]], 1.8, "#7fd84a", { m: Aff.mul(Aff.make(0, 0, 0, 0, 0, i * TAU / 3), Aff.make(0, 0, 0, Math.PI / 2, 0, 0)), emit: 0.3 }); });
  for (const [k, r] of [["drop", 10.5], ["drop2", 15]]) make(k, (m) => { m.lathe([[0, -r * 2.2], [r * 0.45, -r * 1.2], [r * 0.9, -r * 0.3], [r, r * 0.25], [r * 0.74, r * 0.8], [0, r]], (u, v) => mix("#2fa0e0", "#8fe8ff", v), { m: Aff.make(0, 0, 0, Math.PI / 2, 0, 0), seg: 12, gloss: 1, emit: 0.3 }); m.ball(-r * 0.36, r * 0.55, r * 0.3, r * 0.3, r * 0.2, r * 0.3, "#ffffff", { line: 0, emit: 1, seg: 7, ring: 5 }); });
  for (const n of [3, 4, 8]) make("shard" + n, (m) => { const p = Array.from({ length: n === 8 ? 8 : n }, (_, i) => { const a = i * TAU / n + Math.PI / 2, r = n === 8 ? (i % 2 ? 6 : 13) : n === 4 ? (i % 2 ? 8 : 13) : 12; return [cos(a) * r, sin(a) * r]; }); m.slab(p, 4, "#ffe07a", { bevel: 1.6, emit: 0.55, gloss: 0.8, edge: "#ffb52e" }); });
  make("needle", (m) => { m.lathe([[0, -20], [2.2, -18], [2.9, -10], [2.5, 4], [1.6, 18], [0, 28]], "#f6f9ff", { m: Aff.make(0, 0, 0, Math.PI / 2, 0, 0), seg: 8, gloss: 1 }); m.ball(0, 0, -13, 1.2, 3, 3.6, "#7a8294", { seg: 7, ring: 5, line: 0 }); });
  make("orb", (m) => orbMesh(m, 0, 0, 0, 12.5, "#ffd64a")); make("orb2", (m) => orbMesh(m, 0, 0, 0, 9, "#ffd64a"));
  make("cane", (m) => { m.tube([0, 0, 0], [0, 42, 0], 2.1, 2.2, "#a86a3c", { seg: 8 }); m.horn([[0, 40, 0], [0, 49, 0], [4, 55, 0], [11, 55.6, 0], [15.4, 51, 0], [15.2, 45, 0]], [2.2, 2.3, 2.5, 2.5, 2.3, 1.5], "#a86a3c", { seg: 8, up: [0, 0, 1] }); m.lathe([[2.4, 2], [3, 3], [3, 6], [2.4, 7]], "#ffd64a", { seg: 9, gloss: 0.8 }); orbMesh(m, 8.6, 45, 0, 6.6, "#ffd64a"); });
  make("flagpole", (m) => { m.tube([0, 0, 0], [0, 78, 0], 1.7, 1.5, "#8f6038", { seg: 7 }); m.lathe([[1.8, 77], [3.2, 79.5], [0, 90]], "#a4aebd", { seg: 7, gloss: 0.9 }); for (const y of [54, 74]) m.lathe([[1.6, y - 1], [2.2, y], [1.6, y + 1]], "#3f6285", { seg: 7, line: 0 }); });
  make("spike", (m) => { const p = (x, z, r, h, tx, tz, s) => m.lathe([[r * 1.05, -6], [r, h * 0.22], [r * 0.72, h * 0.62], [r * 0.3, h * 0.92], [0, h]], (u, v) => tone("#a98d66", 0.72 + 0.5 * v + 0.05 * sin(u * 20 + s)), { m: Aff.mul(Aff.make(x, 0, z, tx, 0, tz), Aff.make(0, 0, 0, 0, s)), seg: 6, facet: true }); p(0, 0, 15, 52, 0.08, 0.05, 0.4); p(-13, 6, 9, 32, 0.16, 0.34, 1.4); p(13, 4, 9.6, 36, 0.05, -0.3, 2.2); p(2, 13, 8, 22, 0.4, 0, 3); });
  make("shell", (m) => { m.ball(0, 30, 0, 38, 42, 36, (u, v) => tone("#a98d66", 0.7 + 0.42 * v + 0.08 * sin(u * 37 + v * 9)), { seg: 9, ring: 6, facet: true, e: 0.86 }); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; m.lathe([[9, -4], [8, 8], [3, 20], [0, 24]], (u, v) => tone("#a98d66", 0.76 + 0.4 * v), { m: Aff.mul(Aff.make(sin(a) * 33, 0, cos(a) * 32, cos(a) * 0.3, 0, -sin(a) * 0.3), Aff.make(0, 0, 0, 0, i)), seg: 5, facet: true }); } });
  make("wave", (m) => { const W = 96, prof = [[16, 0], [11, 20], [21, 40], [10, 50], [-16, 36], [-44, 0]], at = (u, v) => { const x = (u * 2 - 1) * W, q = v * 5, i = Math.min(4, Math.floor(q)), k = q - i, a = prof[i], b = prof[i + 1], s = 1 - 0.34 * (x / W) ** 2, w = 2.4 * sin(u * 16); return [-x, lerp(a[1], b[1], k) * s, (lerp(a[0], b[0], k) + w) - 30 * (x / W) ** 2]; }; m.grid(20, 10, at, (u, v) => (v < 0.44 ? mix("#1f7fc8", "#6fdcf4", v * 2.1) : mix("#c8f6ff", "#2f98d8", Math.min(1, (v - 0.44) * 2.4))), { gloss: 0.7, emit: 0.18, line: 0.6, flip: true }); for (let i = 0; i < 19; i++) { const u = (i + 0.5) / 19, p = at(u, 0.5), r = 6.4 + 3 * sin(i * 2.7); m.ball(p[0], p[1] + 1, p[2] + 2 * sin(i * 5), r, r * 0.9, r, "#ffffff", { seg: 7, ring: 5, emit: 0.6, line: 0.5 }); } });
  make("crown", (m) => { m.lathe([[12, 0], [13, 1], [13, 7], [12, 8]], "#ffc93c", { seg: 14, gloss: 1 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; m.slab([[-4.6, 0], [4.6, 0], [0, 11]], 2, "#ffc93c", { m: Aff.make(sin(a) * 12.6, 6, cos(a) * 12.6, 0, a), gloss: 1 }); m.ball(sin(a) * 13, 17, cos(a) * 13, 2, 2, 2, "#ff5a6e", { seg: 6, ring: 5, gloss: 1 }); } });
  make("scrap", (m) => { m.box(0, 0, 0, 7, 6, 6.4, "#c98645", { seg: 4, ring: 4, e: 0.1 }); });
  return P;
};
export const bits = () => kit || (kit = build());
const up = (x, y, z, a, s, sy) => { const m = place(x, y, z, a, s); if (sy != null) { m[4] *= sy; m[5] *= sy; m[6] *= sy; } return m; };
/* 摆一个小模型：a 朝哪，s 多大，sy 只压高度 */
export const put = (g, k, x, y, z, a, s = 1, o = {}, sy) => g.add(typeof k === "string" ? bits()[k] : k, up(x, y, z, a, s, sy), o);
/* 边飞边转的小模型：turn 自己转、tip 翻过来 */
export const spin = (g, k, x, y, z, turn, tip, s = 1, o = {}) => g.add(bits()[k], Aff.make(x, z, y, tip, turn, 0, s), o);

/* 拖在后面的一条光：T 是走过的点（新的在后面） */
export function trail(g, T, w, c, al = 1, to = g.glow) { if (T.length < 2) return; const n = T.length - 1; g.ribbon(T.map((p, i) => [p[0], p[1], p[2], w * (0.15 + 0.85 * i / n), al * (i / n) ** 1.4]), ink(c), to); }
/* 从地里冒出来的石柱 */
export function spike(g, x, y, s, k, seed) { const h = k < 0.16 ? out(k / 0.16) * 1.08 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; if (h > 0.04) put(g, "spike", x, y, 0, seed * 1.7, s, {}, h); }
/* 地上的水潭 */
export function pool(g, x, y, r, t, k) { const R = r * k; g.disc(x, y, R, ink("#1f86cf", 0.75), 0.93); g.disc(x - R * 0.08, y - R * 0.08, R * 0.78, ink("#5fd0f4", 0.6), 0.7, 1.4); for (let i = 0; i < 2; i++) { const p = (t * 0.6 + i / 2) % 1; g.hoop(x, y, R * p, 4, ink("#e4fbff", (1 - p) * 0.85 * k), 1.6); } g.hoop(x, y, R, 5, ink("#d8f8ff", 0.8 * k), 1.6); for (let i = 0; i < 4; i++) { const p = (t * 0.9 + i * 0.27) % 1, a = i * 2.4 + Math.floor(t * 0.9 + i * 0.27); g.bubble(x + cos(a) * R * 0.55, y + sin(a) * R * 0.5, 3 + p * 12, 5 * (1 - p * 0.5), ink("#ffffff", 0.8 * (1 - p) * k)); } }
/* 高尔德立起来的盾墙 */
export function rampart(g, x, y, a, t, al = 1) { const N = 9, R = 48, H = 66; for (const [c, e, to, r, h] of [["#ffd24a", 0.4, g.over, R, H], ["#ffb52e", 0.26, g.glow, R + 3, H + 5]]) { let p = null, q = null; for (let i = 0; i <= N; i++) { const b = a + (i / N * 2 - 1) * 1.12, X = x + cos(b) * r, Y = y + sin(b) * r, k = Math.abs(i / N * 2 - 1), z1 = h * (1 - 0.2 * k * k), K = ink(c, e * al * (0.75 + 0.25 * sin(t * 6 + i))), lo = [X, Y, 0], hi = [X, Y, z1]; if (p) { g.tri(p, lo, q, K, to); g.tri(q, lo, hi, K, to); } p = lo; q = hi; } } const E = [], F = []; for (let i = 0; i <= N; i++) { const b = a + (i / N * 2 - 1) * 1.12, k = Math.abs(i / N * 2 - 1); E.push([x + cos(b) * R, y + sin(b) * R, H * (1 - 0.2 * k * k), 2.6, al]); F.push([x + cos(b) * R, y + sin(b) * R, 4, 2.2, al * 0.8]); } g.ribbon(E, ink("#fff2b8"), g.over); g.ribbon(F, ink("#ffd76a"), g.over); for (const i of [0, N]) g.ribbon([[E[i][0], E[i][1], 2, 2.4, al], [E[i][0], E[i][1], E[i][2], 2.4, al]], ink("#fff2b8"), g.over); g.fan(x, y, R + 12, a, 1.12, ink("#ffd24a", 0.35 * al)); }
/* 缝衣针和拖着的红线：从针到手 */
export function thread(g, x0, y0, z0, x1, y1, z1, slack, c = "#ff3b2f") { const P = []; for (let i = 0; i <= 12; i++) { const t = i / 12, s = sin(t * Math.PI); P.push([lerp(x0, x1, t) + sin(t * 9) * slack * 0.12 * s, lerp(y0, y1, t), lerp(z0, z1, t) - slack * s * 0.6 + sin(t * 13) * slack * 0.1, 1.9, 1]); } g.ribbon(P, ink(c), g.over); }
/* 梅墨的一笔墨：往前推的一道弯墨，淡白的外沿、浓墨的里子，后面拖着飞白和墨点。w 半宽，al 多浓 */
export function brush(g, x, y, z, a, w, al = 1, hot = null) {
  const C = cos(a), S = sin(a), N = 12, at = (q, R, back) => { const X = cos(q) * R * 0.5 - w * 0.3 - back, Y = sin(q) * R; return [x + C * X - S * Y, y + S * X + C * Y, z + 3 * cos(q * 2)]; };
  for (const [c, R, th, e] of [["#dfe6ff", 1.1, 0.78, 0.9], [hot || "#8f9cd0", 1.03, 0.68, 0.95], ["#1f2338", 0.98, 0.58, 1]]) { const K = ink(c, e * al); let p0 = null, p1 = null; for (let i = 0; i <= N; i++) { const q = (i / N * 2 - 1) * 1.3, b0 = at(q, R * w, 0), b1 = at(q * 0.96, R * w * 0.94, th * w * cos(q * 1.15) + 1); if (i) { g.tri(p0, b0, p1, K, g.over); g.tri(p1, b0, b1, K, g.over); } p0 = b0; p1 = b1; } }
  for (let i = -2; i <= 2; i++) { const Y = i * w * 0.34, X = -w * (0.45 + 0.09 * i * i), l = w * (0.9 + 0.35 * ((i * 7 + 14) % 3)), P = (u) => [x + C * u - S * Y, y + S * u + C * Y, z]; g.ribbon([[...P(X), 4.6, al], [...P(X - l), 0.6, 0]], ink(i % 2 ? "#3f4a78" : "#1f2338"), g.over); }
  g.disc(x, y, w * 1.1, ink("#1f2338", 0.25 * al), 0.4);
}
/* 一滩墨：地上摊开，边上溅几点 */
export function blot(g, x, y, r, k, hot = null) { const e = 1 - clamp((k - 0.55) / 0.45, 0, 1), q = out(clamp(k * 4, 0, 1)); for (const [c, m] of [["#dfe6ff", 1.08], [hot || "#8f9cd0", 1.03], ["#1f2338", 1]]) { g.disc(x, y, r * 0.62 * q * m, ink(c, 0.9 * e), 0.2, 1.3); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = r * (0.6 + 0.4 * ((i * 5) % 4) / 3) * q, s = r * (0.07 + 0.05 * (i % 3)); g.disc(x + cos(a) * d, y + sin(a) * d, s * m + (m - 1) * 12, ink(c, 0.9 * e), 0.2, 1.4); } } }
/* 绕着人转的几页纸 */
export function pages(g, x, y, n, t, r = 34, al = 1) { for (let i = 0; i < n; i++) { const a = t * 1.1 + i * TAU / Math.max(n, 1), X = x + cos(a) * r, Y = y + sin(a) * r, z = 40 + 4 * sin(t * 2.4 + i), C = cos(a + 1.57), S = sin(a + 1.57), q = (u, v, d = 0) => [X + C * u + cos(a) * d, Y + S * u + sin(a) * d, z + v], K = ink("#f4ebd6", al), D = ink("#1f2338", al); const A = q(-7, -9), B = q(7, -9), E = q(-7, 9), F = q(7, 9); g.tri(A, B, E, K, g.over); g.tri(E, B, F, K, g.over); for (let j = -1; j <= 1; j++) g.ribbon([[...q(j * 3.8, 6, 0.6), 1.5, al], [...q(j * 3.8, -4 + 2 * j, 0.6), 1.5, al]], D, g.over); } }
/* 霍纳插在地上的旗：n 旗上红几道，k 插到底没有，hot 站出来的时候 */
export function ensign(g, x, y, a, n, t, k = 1, hot = false) {
  if (!(k > 0.02)) return; const z0 = 40 * (1 - k); put(g, "flagpole", x, y, z0, a, 1.15); const H = 88 + z0, L = 46, h = 25, at = (u, v) => [x + 2 + L * u, y + 5 * sin(t * 6 - u * 5) * u, H - v * h - 3 * u + 2.4 * sin(t * 6 - u * 5 + 1) * u], N = 8, C = [ink("#efe5cd", 1), ink("#dccfb2", 1)], D = ink("#3f6285", 1), R = ink(hot ? "#e2961e" : "#d8412c", 1);
  for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, fold = C[Math.sin(t * 6 - u0 * 5) > 0.2 ? 0 : 1]; for (const [v0, v1, c] of [[0, 0.14, D], [0.14, 0.86, fold], [0.86, 1, D]]) { const p = at(u0, v0), q = at(u1, v0), r = at(u0, v1), s = at(u1, v1); g.tri(p, q, r, c, g.over); g.tri(q, s, r, c, g.over); } }
  for (let i = 0; i < n; i++) { const p = at(0.14 + i * 0.16, 0.26), q = at(0.1 + i * 0.16, 0.74); g.ribbon([[p[0], p[1] + 1.5, p[2], 2, 1], [q[0], q[1] + 1.5, q[2], 1.6, 1]], R, g.over); }
}
/* 他的地盘：地上一圈 */
/* 贝克·城还在：脚下一圈城墙的影子，垛口上一盏一盏灯，跟着他走。k 0~1 亮到几成 */
export function lamps(g, x, y, r, t, k) {
  const R = r * (0.6 + 0.4 * k); g.disc(x, y, R, ink("#ffb454", 0.16 * k), 0.9); g.hoop(x, y, R, 5, ink("#ffd88a", 0.75 * k)); g.hoop(x, y, R - 12, 2, ink("#fff1c8", 0.5 * k));
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.25, X = x + cos(a) * R, Y = y + sin(a) * R, h = 15 * k; g.ribbon([[X, Y, 0, 4.6, 0.85 * k], [X, Y, h, 4.2, 0.85 * k]], ink("#4c5a68"), g.over); g.puff(X, Y, h + 7, 15 + 2 * sin(t * 9 + i), ink("#ffb454", 0.8 * k), 0.2, g.glow); g.puff(X, Y, h + 6, 6, ink("#fff6d8", 0.95 * k), 0.3, g.over); }
}
/* 贝克的枪尖打中：一颗金星，外面一圈光 */
export function gleam(g, x, y, z, k) { const e = 1 - k, s = 34 * (0.5 + 0.9 * k); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + 0.3 * k, l = s * (i % 2 ? 0.55 : 1.1), dx = cos(a) * l, dz = sin(a) * l; g.ribbon([[x - dx, y, z - dz, 0.3, 0], [x, y, z, 5 * e + 0.5, e], [x + dx, y, z + dz, 0.3, 0]], ink(i % 2 ? "#ffc46a" : "#fffbe8"), g.glow); } g.hoop(x, y, 14 + 30 * k, 4 * e, ink("#ffc46a", e), z, g.over); }
export function domain(g, x, y, r, t, k, on = true, left = 1) { const e = Math.min(1, k); g.disc(x, y, r * out(e), ink("#c2402c", on ? 0.2 : 0.12), 0.9); g.hoop(x, y, r * out(e), 5, ink(on ? "#ffb08a" : "#d8a890", 0.85)); g.dash(x, y, r * out(e) - 9, 3, 14, ink("#ffe3cf", 0.6 * Math.max(0.25, left))); }
/* 闪开时的一道影子 */
export const streak = (g, x0, y0, x1, y1, z, w, k, c) => { const e = 1 - k; g.ribbon([[x0, y0, z, w * 0.2 * e, 0.2 * e], [lerp(x0, x1, 0.5), lerp(y0, y1, 0.5), z + 6, w * 0.7 * e, 0.7 * e], [x1, y1, z, w * e, e]], ink(c)); };
/* 一条布裹成的圈（百衲衣） */
export function robe(g, x, y, k, al = 1) { const C = ["#f0c85a", "#7fb0e8", "#e08a9a", "#8fd08a", "#c8a0e0"], N = 20; for (let j = 0; j < 2; j++) { let p = null, q = null; for (let i = 0; i <= N; i++) { const t = i / N, a = t * TAU * 1.1 + k * 9 + j * Math.PI, r = 30 * (1 - 0.5 * k) + 6 * sin(i), z = 8 + t * 58, X = x + cos(a) * r, Y = y + sin(a) * r, A = [X, Y, z], B = [X, Y, z + 20 * (1 - k * 0.4)], K = ink(C[(i + j * 2) % 5], al * (1 - k * k)); if (p) { g.tri(p, A, q, K); g.tri(q, A, B, K); } p = A; q = B; } } }
export { orbMesh, strip };
