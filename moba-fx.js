/* 长夜争锋的打击特效（2026-12-28，站长：「没有那味，应该是打击感，又或者反馈感」）。跟长夜乱斗共用的那些（刀光、箭、水）还在 brawl-fx.js，这里只放「打中了」和「拿到了」。
   每个都是画一帧用的：g 是 brawl-gl.js 的 Stage，k 过了几成（0～1），a 是从哪边打过来的方向，p 是多重（普攻 0.5、重的 1、最重 1.4）。
   规矩：打中的那一帧（k = 0）就是最亮最大的时候，后面只管散掉。这样数字、闪白、火花、声音才对得上。 */
import { Mesh, Aff } from "./brawl-gl.js?v=1798695389";
import { ink, out } from "./brawl-fx.js?v=1798695389";

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WHITE = "#ffffff";
const rnd = (i, s) => { const v = sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/* 正对镜头的一道光：中心 (x, y, z)，往屏幕上 (A, B) 那个方向，半长 L，中间半宽 w，两头尖 */
function slit(g, x, y, z, A, B, L, w, c, al, to) { const u = g.up, at = (t, r) => [x + A * L * t, y + B * L * t * u[2], z + B * L * t * u[1], w * r, 1]; g.ribbon([at(-1, 0), at(-0.45, 0.8), at(0, 1), at(0.45, 0.8), at(1, 0)], ink(c, al), to); }
/* 顺着地面方向 b 飞出去的一根火花 */
function spark(g, x, y, z, b, d0, d1, h0, h1, w, c, al, to = g.glow) { const C = cos(b), S = sin(b); g.ribbon([[x + C * d0, y + S * d0, z + h0, w * 0.2, 0.2], [x + C * d1, y + S * d1, z + h1, w, 1]], ink(c, al), to); }

/* 打中的一下。kind：cut 砍、stab 刺、bash 砸、magic 法术；seed 让每一下长得不一样 */
export function impact(g, x, y, z, a, k, c, p, kind, seed = 0) {
  const e = 1 - k, q = out(k), f = clamp(1 - k / 0.38, 0, 1), C = cos(a), S = sin(a);
  if (f > 0) { g.puff(x, y, z, (24 + 24 * p) * (0.8 + 0.6 * k), ink(WHITE, 0.95 * f), 0.18, g.glow); g.puff(x, y, z, (48 + 40 * p) * (0.8 + 0.5 * k), ink(c, 0.6 * f), 0, g.glow); }
  if (kind === "cut") { /* 身上斜着的一道口子 */
    const t = (seed % 2 ? 1 : -1) * (0.55 + 0.35 * rnd(seed, 3)), A = cos(t), B = sin(t), z5 = clamp(1 - k / 0.62, 0, 1), L = (34 + 46 * p) * (0.8 + 0.2 * Math.min(1, k * 7)), w = (3.6 + 5.4 * p) * z5; if (z5 > 0) { slit(g, x, y, z, A, B, L * 1.12, w * 2.2, c, 0.75 * z5, g.glow); slit(g, x, y, z, A, B, L, w, WHITE, Math.min(1, z5 * 1.6), g.over); }
    if (p > 0.85) { slit(g, x, y, z, B, -A, L * 0.62, w * 0.8, WHITE, e, g.over); g.halo(x, y, z, (20 + 46 * q) * p, 7 * e * p, ink(c, e)); }
  } else if (kind === "stab") { /* 从身上穿过去 */
    const L = 40 + 70 * p, d = 20 * q; for (const [w, col, al, to] of [[11 * p + 4, c, 0.7 * e, g.glow], [4.5 * p + 1.6, WHITE, Math.min(1, e * 1.5), g.over]]) g.ribbon([[x - C * 34, y - S * 34, z, 0, 0.3], [x + C * d, y + S * d, z + 2, w * e, 1], [x + C * (d + L * (0.6 + 0.4 * q)), y + S * (d + L * (0.6 + 0.4 * q)), z + 5, 0, 0.6]], ink(col, al), to); g.halo(x, y, z, (12 + 26 * q) * (0.7 + p * 0.5), 5 * e, ink(c, e)); slit(g, x, y, z, 0, 1, (26 + 20 * p) * (0.6 + 0.4 * e), 5 * e * p, WHITE, e, g.over);
  } else if (kind === "magic") { /* 炸开一朵 */
    g.halo(x, y, z, (16 + 44 * q) * (0.75 + p * 0.45), 9 * e, ink(c, e)); g.halo(x, y, z, (10 + 26 * q) * (0.75 + p * 0.45), 4 * e, ink(WHITE, e)); for (let i = 0; i < 6; i++) { const b = i * TAU / 6 + seed, r = (12 + 46 * q) * (0.7 + p * 0.4), u = g.up; g.puff(x + cos(b) * r, y + sin(b) * r * u[2], z + sin(b) * r * u[1], 8 * e * (0.7 + p * 0.5), ink(i % 2 ? c : WHITE, e), 0.35, g.glow); }
  } else { /* 砸：一个大星芒加一圈 */
    const R = (44 + 44 * p) * (0.75 + 0.35 * q); for (const [A, B, l] of [[1, 0, 1], [0, 1, 0.9], [0.7, 0.7, 0.62], [0.7, -0.7, 0.62]]) { slit(g, x, y, z, A, B, R * l, (9 + 5 * p) * e * e, c, 0.7 * e, g.glow); slit(g, x, y, z, A, B, R * l * 0.86, (5 + 3 * p) * e * e, WHITE, Math.min(1, e * 1.5), g.over); } g.halo(x, y, z, (18 + 48 * q) * (0.6 + p * 0.5), 10 * e, ink(c, e));
  }
  /* 火花：大多顺着打过来的方向喷出去 */
  const n = 3 + Math.round(5 * p), wide = kind === "stab" ? 0.7 : 1.7; for (let i = 0; i < n; i++) { const r0 = rnd(i, seed + 1), r1 = rnd(i, seed + 5), b = a + (rnd(i, seed + 9) - 0.5) * wide, sp = (34 + 78 * r0) * (0.5 + 0.6 * p), d = 12 + sp * q, l = (14 + 20 * r1) * (0.6 + 0.5 * p) * e, h = (r1 * 1.3 - 0.25) * 46 * q - 30 * k * k; spark(g, x, y, z, b, d, d + l, h, h + (r1 - 0.4) * l * 0.6, (3.4 + 2 * p) * e, i % 3 ? c : WHITE, Math.min(1, e * 1.4)); }
  if (p > 0.95) g.hoop(x, y, (34 + 74 * q) * p, 9 * e * p, ink(c, 0.7 * e));
}

/* 金币：一个小模型，转着蹦出来，再飞到人身上 */
let coin = null;
export const coinMesh = () => coin || (coin = (() => { const m = new Mesh(); m.lathe([[0, -2], [8, -2], [9.4, -1.2], [9.4, 1.2], [8, 2], [0, 2]], (u, v) => (v > 0.3 && v < 0.7 ? "#e8960c" : "#ffd64a"), { seg: 10, gloss: 1, emit: 0.35, line: 0.7 }); m.lathe([[3.4, 2], [3.4, 2.8], [0, 2.9]], "#fff2a0", { seg: 6, emit: 0.5, line: 0 }); return m.pack(); })());
export const drawCoin = (g, q) => { g.add(coinMesh(), Aff.make(q.x, q.z, q.y, 1.2 + 0.4 * sin(q.sp), q.sp, 0, q.s, q.s, q.s), { shadow: false }); if (q.fly) g.puff(q.x, q.y, q.z, 15 * q.s, ink("#ffd64a", 0.55), 0, g.glow); };

/* 被塔盯上：塔顶到人身上一条红线，一节一节往人那边跑 */
export function threat(g, x0, y0, z0, x1, y1, z1, t, al, c = "#ff3a2a") { const n = 7; g.ribbon([[x0, y0, z0, 3, 1], [x1, y1, z1, 6, 1]], ink(c, 0.62 * al), g.over); g.ribbon([[x0, y0, z0, 8, 1], [x1, y1, z1, 15, 1]], ink(c, 0.22 * al), g.glow); for (let i = 0; i < n; i++) { const p = (i / n + t * 1.6) % 1, q = Math.min(1, p + 0.055), at = (v, w) => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v, w, 1]; g.ribbon([at(p, 1.4), at(q, 3.4)], ink("#ffd8c0", 0.8 * al), g.glow); } g.puff(x1, y1, z1, 26, ink(c, 0.5 * al), 0, g.glow); }

/* 一块碎石头：正对镜头的五角形，深色描边，上半边亮一点 */
function chunk(g, x, y, z, r, a, c, seed, al) {
  const u = g.up, P = [0, 1, 2, 3, 4].map((i) => [a + i * TAU / 5, 0.72 + 0.4 * rnd(i, seed)]), at = (i, R) => { const [b, m] = P[i % 5], A = cos(b) * m * R, B = sin(b) * m * R; return [x + A, y + B * u[2], z + B * u[1]]; }, O = [x, y, z], D = ink("#3a3048", al), L = ink(c, al), H = ink(WHITE, al * 0.55);
  for (let i = 0; i < 5; i++) g.tri(O, at(i, r + 2.4), at(i + 1, r + 2.4), D, g.over); for (let i = 0; i < 5; i++) g.tri(O, at(i, r), at(i + 1, r), L, g.over); g.tri(O, at(1, r * 0.86), at(2, r * 0.86), H, g.over);
}
/* 塔塌下来：一大团土往四周滚开，石块蹦出来落到地上 */
export function crumble(g, x, y, k) {
  for (const [c, dz, m, al] of [["#a8937a", -7, 1.1, 0.8], ["#f6ecdb", 0, 1, 0.95]]) for (let i = 0; i < 16; i++) { const wait = 0.045 * (i % 6), q = clamp((k - wait) / (0.8 - wait), 0, 1); if (q <= 0 || q >= 1) continue; const b = i * 2.4, r = (17 + 9 * (i % 3)) * (0.7 + 0.8 * out(q)) * (1 - 0.75 * q * q) * m, d = 30 + 12 * (i % 4) + (62 + 16 * (i % 3)) * out(q); g.puff(x + cos(b) * d, y + sin(b) * d * 0.85, 12 + dz + 30 * q * (0.4 + 0.5 * (i % 3)), r, ink(c, al), 0.72); }
  for (let i = 0; i < 13; i++) { const wait = 0.03 * (i % 9), t = Math.max(0, k - wait) * 1.5; if (k < wait) continue; const b = i * 2.4 + 0.7, v = 80 + 120 * rnd(i, 7), z = Math.max(6, 104 - 9 * (i % 9) + (130 + 160 * rnd(i, 8)) * t - 430 * t * t), D = Math.min(1, t / 0.75) * v; chunk(g, x + cos(b) * D, y + sin(b) * D * 0.85, z, 5.5 + 6 * rnd(i, 9), b + Math.min(t, 0.75) * 9, i % 3 ? "#d3cfdb" : "#a49db4", i, clamp((1 - k) * 4, 0, 1)); }
}

/* 升级：脚下炸一圈，几道光往上窜 */
export function levelUp(g, x, y, k, c = "#8fe8ff") { const e = 1 - k, q = out(k); g.hoop(x, y, 20 + 78 * q, 12 * e, ink(c, e)); g.disc(x, y, 20 + 60 * q, ink(c, 0.4 * e), 0.2); for (let i = 0; i < 9; i++) { const b = i * TAU / 9 + 0.3, r = 26 + 8 * (i % 3), h = 20 + (90 + 40 * (i % 3)) * q, X = x + cos(b) * r, Y = y + sin(b) * r; g.ribbon([[X, Y, h - 60 * e, 0, 0], [X, Y, h, 5 * e, 1], [X, Y, h + 16, 0, 0.4]], ink(i % 2 ? c : WHITE, e)); } g.puff(x, y, 46, 54, ink(c, 0.7 * clamp(1 - k * 2.2, 0, 1)), 0, g.glow); }
/* 我击倒了人：地上一圈金光炸开 */
export function triumph(g, x, y, k, c = "#ffd24a") { const e = 1 - k, q = out(k); g.hoop(x, y, 24 + 150 * q, 16 * e, ink(c, e)); g.hoop(x, y, 14 + 96 * q, 7 * e, ink(WHITE, e)); for (let i = 0; i < 12; i++) { const b = i * TAU / 12, r0 = 30 + 90 * q, r1 = r0 + 60 * e; g.ribbon([[x + cos(b) * r0, y + sin(b) * r0, 5, 6 * e, 1], [x + cos(b) * r1, y + sin(b) * r1, 5, 0, 0.3]], ink(i % 2 ? c : WHITE, e)); } g.puff(x, y, 30, 90, ink(c, 0.7 * clamp(1 - k * 2, 0, 1)), 0, g.glow); }
