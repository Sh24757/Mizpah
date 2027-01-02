/* 皮肤「烟花」（未结，2026-12-29，元旦第三款）的整套特效。只管画，不改判定。衣服、细剑、拿法在 newyear-weijie.js 和 holds.js 的 "weijie-firework"。
   想法：未结本来就死不了，他的第二条命就是跨年：零点一到，旧的一年倒下，新的一年在满天烟花里站起来。
     细剑是一根仙女棒，尖上一直噼里啪啦；普攻一刀三段正好「砰、砰、砰」三响，红、金、蓝各一朵。
     第一次大招（存第二条命）：身后亮起一面钟，十二个点一个个点着，指针停在差一分零点；然后缩成头顶一小圈十二点火星。背上三支烟花，中间那支的引线点着了。
     被打死：钟又亮起来，指针走到十二点，正正中中在他背后炸开一朵大的，两边再各一朵。背上那支没了。
     之后的大招（强化）：脚边两座金色喷泉、身后一朵接一朵，强化几秒就放几秒。
     闪避：骑着一支大烟花窜出去。二段跳：踩一只转圈的地老鼠。下砸落地：贴地炸开半朵。
   大的都画在怪和对手后面（fwBack），人前面只有小火星，不挡人。
   接法跟「守岁」一样：fwBack / fwUnder / fwOver 三层，都是看他的状态自己认出来的；要叫一声的只有「打中」fwHit。
   东西记在 o.fwfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   联机对手、录像里没有「第二条命还在不在」「强化剩几秒」，就看他放没放大招（ultAt）、血是不是一下子满了来猜。 */
import { trod } from "./belt-step.js?v=1798912574"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798912574";
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
/* 一朵的颜色：[花丝, 花丝尖上] */
export const HUE = { red: ["#ff4a38", "#ffc2a6"], gold: ["#ffae2b", "#fff2ae"], blue: ["#37b9ff", "#d6f6ff"], pink: ["#ff5fa6", "#ffd3e8"], violet: ["#9a70ff", "#e6daff"], green: ["#4fdc8c", "#d8ffe2"] };
export const TRIO = [HUE.red, HUE.gold, HUE.blue]; /* 三响 */
export const FC = { night: ["#262c62", "#4a57a8", "#12153a"], red: ["#d8322a", "#ff7a58", "#8a1620"], gold: ["#eead35", "#fff0a8", "#94560f"], edge: "#1a1433", paper: "#f7e6c4" };

const pics = new Map();
function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
const paths = new Map(), P2 = (d) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
const F = (g, c, d) => { g.fillStyle = c; g.fill(P2(d)); }, L = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P2(d)); }, dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };

/* ---------- 一朵烟花：正面朝外、圆的。r 开到多大，k 走到哪（0～1），h 颜色，n 几根花丝，s 每朵不一样
   h2 有的话是双层，里面一圈换这个颜色；half 只开上半边（贴着地炸）。花丝是一头尖一头圆的细条，尖上一颗光点，快灭的时候一闪一闪 ---------- */
export function bloom(g, x, y, r, k, h, n = 24, s = 0, h2 = null, half = false) {
  if (k <= 0 || k >= 1) return; const A = g.globalAlpha, fade = 1 - smooth(seg(k, 0.4, 1)), small = r < 45, e = out3(k), tail = lerp(0.95, 0.14, smooth(min(1, k * 1.25))); g.save();
  if (k < 0.3) { const q = 1 - k / 0.3; glow(g, h[1], x, y, r * (0.45 + 0.5 * k), q * 0.95); } if (!small) glow(g, h[0], x, y, r * 1.1, 0.3 * fade);
  for (let lay = 0; lay < (h2 ? 2 : 1); lay++) {
    const R = lay ? r * 0.5 : r, C = lay ? h2 : h, m = lay ? Math.round(n * 0.5) : n, fall = R * 0.2 * k * k, w = ((small ? 1.25 : 1.15) + r * 0.0065) * (1 - 0.45 * k), P = [];
    for (let i = 0; i < m; i++) { const a = half ? -PI * (i + 0.5) / m : (i + 0.4 * rnd(i, s)) * TAU / m + s, q = [1, 0.74, 0.9, 0.58][i & 3] * (0.95 + 0.1 * rnd(i, s + 1)), ux = cos(a), uy = sin(a); P.push([ux, uy, R * q, i]); }
    const spray = (t, c, z, al) => { g.fillStyle = c; g.globalAlpha = A * al; g.beginPath(); for (const [ux, uy, q] of P) { const d1 = q * e, d0 = d1 * (1 - t), nx = -uy * z, ny = ux * z, X = x + ux * d1, Y = y + uy * d1 + fall; g.moveTo(x + ux * d0, y + uy * d0 + fall * (1 - t) * (1 - t)); g.lineTo(X + nx, Y + ny); g.lineTo(X - nx, Y - ny); g.closePath(); } g.fill(); };
    spray(tail, C[0], w * 1.25, 0.9 * fade); spray(tail * 0.5, C[1], w * 0.8, fade);
    g.fillStyle = C[1]; g.globalAlpha = A * min(1, fade * 1.5); g.beginPath(); for (const [ux, uy, q, i] of P) { if (k > 0.5 && rnd(i, Math.floor(k * 26) + s) < (k - 0.5) * 1.3) continue; const X = x + ux * q * e, Y = y + uy * q * e + fall, z = w * 1.35; g.moveTo(X + z, Y); g.arc(X, Y, z, 0, TAU); } g.fill();
  }
  g.restore();
}

/* 仙女棒尖上的火花：(x, y) 尖，r 多大，t 时间。每秒换二十几次样子 */
export function crackle(g, x, y, r, t, hot = 0) {
  const f = Math.floor(t * 24), n = 9 + (hot ? 3 : 0); g.save(); g.lineCap = "round"; glow(g, hot ? "#ffd05a" : "#ffb63e", x, y, r * 1.9, 0.75);
  for (const [c, w, q, o] of [["#ffc04a", 1.5, 1, 0], ["#fffbe0", 1, 0.62, 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(i, f + o) * 0.9, l = r * q * (0.45 + 0.65 * rnd(i, f * 1.7 + o)), b = r * 0.12; g.moveTo(x + cos(a) * b, y + sin(a) * b); g.lineTo(x + cos(a) * l, y + sin(a) * l); if (!o && i % 3 === 0) { const X = x + cos(a) * l * 1.18, Y = y + sin(a) * l * 1.18; g.moveTo(X - 1.5, Y); g.lineTo(X + 1.5, Y); g.moveTo(X, Y - 1.5); g.lineTo(X, Y + 1.5); } } g.stroke(); }
  dot(g, "#ffffff", x, y, r * 0.17 + 0.6); g.restore();
}

/* ---------- 一支烟花（火箭）：头在 (0, 0) 往上，全长约 34。背上的、闪避骑的是同一种 ---------- */
const rocketPic = (h) => pic("rk" + h, 20, 44, 5, (g) => {
  const [c, hi, dk] = h === "red" ? FC.red : h === "blue" ? ["#2f7fd8", "#7cc4ff", "#173f7c"] : FC.gold, tip = h === "gold" ? FC.red : FC.gold; g.translate(10, 2);
  L(g, FC.edge, 3.2, "M0 24L0 40"); L(g, "#c08a52", 1.7, "M0 24L0 40"); F(g, FC.edge, "M0 -1Q7 6 7.4 11L6.2 11.4L6.2 28L-6.2 28L-6.2 11.4L-7.4 11Q-7 6 0 -1Z");
  F(g, c, "M-5 11h10v15.8h-10z"); F(g, dk, "M-5 11h3v15.8h-3z"); F(g, hi, "M2 11h1.8v15.8h-1.8z"); F(g, tip[0], "M0 0.6Q5.6 6 6 10.6L-6 10.6Q-5.6 6 0 0.6Z"); F(g, tip[1], "M1 2.6Q4.4 6.4 4.8 9.8L2.4 9.8Q2.2 6 1 2.6Z"); F(g, tip[2], "M0 0.6Q-5.6 6 -6 10.6L-3.4 10.6Q-3 5 0 0.6Z");
  F(g, FC.paper, "M-5 15.4h10v2.2h-10zM-5 21h10v2.2h-10z"); L(g, "#5a4632", 1, "M-2.6 27L-3.6 31");
});
export function rocket(g, x, y, s, rot, h) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.drawImage(rocketPic(h), -10, -2, 20, 44); g.restore(); }

/* ---------- 跨年的钟：正面朝外，正中在 (x, y)。on 亮了几个点（0～12），hand 离零点还差多少（0 = 零点，1 = 指针还没走） ---------- */
function clock(g, x, y, R, on, hand, a, hot) {
  if (a <= 0.01 || R < 2) return; g.save(); g.translate(x, y); g.globalAlpha *= a; g.lineCap = "round"; const z = R / 70;
  glow(g, "#ffb63e", 0, 0, R * 1.5, 0.34 + 0.3 * hot); g.fillStyle = "rgba(20,18,58,0.5)"; g.beginPath(); g.arc(0, 0, R * 0.95, 0, TAU); g.fill();
  for (const [c, w, r] of [[FC.gold[2], 5.4, 1], [FC.gold[0], 3.2, 1], [FC.gold[1], 1, 1.01], [FC.gold[0], 1, 0.68]]) { g.strokeStyle = c; g.lineWidth = w * z; g.beginPath(); g.arc(0, 0, R * r, 0, TAU); g.stroke(); }
  for (let i = 0; i < 12; i++) { const b = (i + 1) * TAU / 12 - PI / 2, X = cos(b) * R * 0.84, Y = sin(b) * R * 0.84, k = clamp(on - i, 0, 1), big = i % 3 === 2; dot(g, "#6a4a22", X, Y, (big ? 3.4 : 2.4) * z); if (k > 0) { const h = i === 11 ? HUE.red : HUE.gold; glow(g, h[0], X, Y, (big ? 17 : 12) * z * (1 + 0.5 * (1 - k)), k * 0.95); dot(g, h[1], X, Y, (big ? 4 : 2.9) * z * k); } }
  for (const [t, l, w] of [[-0.55 * hand, 0.44, 6.4], [-1.05 * hand - (hand > 0 ? 0.09 : 0), 0.7, 4.4]]) { const b = t - PI / 2; for (const [c, q] of [[FC.edge, w + 2.4], [FC.gold[1], w * 0.62]]) { g.strokeStyle = c; g.lineWidth = q * z; g.beginPath(); g.moveTo(-cos(b) * 5 * z, -sin(b) * 5 * z); g.lineTo(cos(b) * R * l, sin(b) * R * l); g.stroke(); } }
  dot(g, FC.gold[2], 0, 0, 5.4 * z); dot(g, FC.red[0], 0, 0, 3.6 * z); g.restore();
}

/* 存下第二条命：钟亮起来，点一个个着，最后缩到头顶 */
function saveFx(g, q) { const t = q.t, up = out3(min(1, t / 0.14)), go = smooth(seg(t, 0.72, 1.0)); clock(g, q.x, lerp(q.y - 74, q.y - 100, go), 68 * up * (1 - 0.86 * go), 12 * seg(t, 0.1, 0.62), 0.12 + 0.88 * (1 - smooth(seg(t, 0.12, 0.66))), 1 - seg(t, 0.92, 1.04), 0); }
/* 零点：指针走完，正中炸开一朵大的，两边再各一朵 */
const MID = 0.26;
function yearFx(g, q) {
  const t = q.t, x = q.x, y = q.y, k = seg(t, 0, MID), b = t - MID; clock(g, x, y - 74, 70 * out3(min(1, t / 0.08)) * (1 + 0.5 * out(seg(b, 0, 0.3))), 12, (1 - k) * 0.5, 1 - seg(b, 0.04, 0.3), k); if (b <= 0) return;
  bloom(g, x, y - 74, 182, b / 1.4, HUE.gold, 60, 0.2, HUE.red); bloom(g, x, y - 74, 124, (b - 0.12) / 1.15, HUE.pink, 36, 1.1);
  for (const m of [-1, 1]) { bloom(g, x + m * 142, y - 156, 84, (b - 0.24) / 1, m > 0 ? HUE.blue : HUE.violet, 36, m + 2, HUE.gold); riseFx(g, x + m * 142, y - 20, -136, seg(b, 0.02, 0.24), 0.2); } bloom(g, x, y - 214, 76, (b - 0.42) / 0.95, HUE.green, 32, 3, HUE.gold); riseFx(g, x, y - 90, -124, seg(b, 0.2, 0.42), 0.2);
}
/* 一道往上窜的火星 */
function riseFx(g, x, y, h, k, w) { if (k <= 0 || k >= 1) return; const Y = y + h * out(k), A = g.globalAlpha; g.strokeStyle = "#ffcf6a"; g.lineCap = "round"; g.globalAlpha = A * 0.9; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, Y); for (let i = 1; i <= 5; i++) g.lineTo(x + sin(k * 20 + i * 1.7) * 9 * w * i, Y + i * 7 * (1 - k * 0.5)); g.stroke(); dot(g, "#fffbe0", x, Y, 2.8); g.globalAlpha = A; }

/* 喷泉：(x, y) 地上，h 喷多高，t 时间，a 亮不亮 */
function fountain(g, x, y, h, t, a, s) {
  if (a <= 0.02) return; const A = g.globalAlpha; g.save(); g.lineCap = "round"; glow(g, "#ffb63e", x, y - 14, 34, a * 0.8);
  for (const j of [0, 1]) { g.strokeStyle = j ? "#fff3b8" : "#ffab2e"; g.lineWidth = j ? 1.2 : 2; g.globalAlpha = A * a * 0.95; g.beginPath(); for (let i = 0; i < 40; i++) { if (i % 2 !== j) continue; const u = (t * 1.5 + rnd(i, s)) % 1, c = Math.floor(t * 1.5 + rnd(i, s)), vx = (rnd(i, c + s) - 0.5) * 58, H = h * (0.65 + 0.35 * rnd(i, c + 3)), at = (v) => [x + vx * v, y - 4 - H * 4 * v * (1 - v) * (v < 0.5 ? 1 : 0.98)], p = at(u), q = at(max(0, u - 0.09)); if (u > 0.9) continue; g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); } g.stroke(); }
  g.restore(); F2(g, x, y, a);
}
const tubePic = () => pic("tube", 24, 22, 4, (g) => { g.translate(12, 21); F(g, FC.edge, "M-8 0.6L-6.4 -17L6.4 -17L8 0.6Z"); F(g, FC.red[0], "M-6.8 -0.4L-5.4 -16L5.4 -16L6.8 -0.4Z"); F(g, FC.red[2], "M-6.8 -0.4L-5.4 -16L-2.6 -16L-3.4 -0.4Z"); F(g, FC.gold[0], "M-6.2 -12.6L-5.9 -10L5.9 -10L6.2 -12.6ZM-6.7 -4.6L-6.5 -2.4L6.5 -2.4L6.7 -4.6Z"); });
function F2(g, x, y, a) { const A = g.globalAlpha; g.globalAlpha = A * min(1, a * 1.4); g.drawImage(tubePic(), x - 12, y - 21, 24, 22); g.globalAlpha = A; }

/* 强化：两边喷泉，身后左中右轮着放。a = 还剩多亮 */
const SHOW = [[0, -128, 78, "pink"], [-96, -112, 62, "blue"], [96, -112, 62, "gold"], [0, -150, 70, "violet"], [96, -96, 62, "red"], [-96, -96, 62, "green"]];
function drawShow(g, a, x, y) { const S = a.show; if (S.a <= 0.01) return; const t = S.t; for (let j = Math.max(0, Math.floor(t / 0.3) - 3); j <= Math.floor(t / 0.3); j++) { const [dx, dy, r, h] = SHOW[j % 6], b = t - j * 0.3; g.save(); g.globalAlpha *= S.a; bloom(g, x + dx, y + dy, r, b / 0.95, HUE[h], 30, j, j % 2 ? null : HUE.gold); g.restore(); } for (const m of [-1, 1]) fountain(g, x + m * 40, a.floor, 96, t, S.a, m + 4); }

/* ---------- 小的 ---------- */
function hitFx(g, q, k) { const h = TRIO[q.c], b = q.big; if (!q.few) glow(g, h[0], q.x, q.y, 24 * b, (1 - k) * 0.55); bloom(g, q.x, q.y, (q.c === 2 ? 30 : 21) * b, k, h, q.few ? 7 : 11, q.s); const e = 1 - seg(k, 0, 0.35); if (e > 0) { const r = 10 * b * (1.3 - 0.5 * e); g.fillStyle = "#ffffff"; g.globalAlpha *= e; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + q.s, l = i % 2 ? r * 0.28 : r; g[i ? "lineTo" : "moveTo"](q.x + cos(a) * l, q.y + sin(a) * l); } g.fill(); } }
export function fwHit(o, x, y, big = 1) { const a = o.fwfx; if (!a || !o._fw) return; if (a.an - (a.hitAt || -9) > 0.34) a.hitN = 0; a.hitAt = a.an; const c = (a.hitN = (a.hitN || 0) + 1) - 1; let m = 0; for (const q of a.fx) if (q.k === "hit") m++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 16, y: y + (rnd(a.n, 2) - 0.5) * 20, t: 0, T: 0.38, big, c: c % 3, s: a.n++ % 7, few: m > 4 }); if (m > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).firework(big > 1 ? "bang" : "pop", c % 3); }
/* 闪避：骑着的那支烟花，尾巴喷火 */
function rideFx(g, q) {
  const t = q.t, a = min(1, t / 0.04) * (1 - seg(t, q.end, q.end + 0.05)), f = q.f; if (a > 0) { g.save(); g.globalAlpha *= a; g.translate(q.cx, q.cy); g.scale(f, 1); g.rotate(-0.06); glow(g, "#ffb63e", -40, 0, 34, 0.9); g.fillStyle = "#ff8a2e"; const l = 34 + 12 * sin(t * 90); g.beginPath(); g.moveTo(-28, -7); g.quadraticCurveTo(-28 - l * 0.6, -5, -28 - l, 0); g.quadraticCurveTo(-28 - l * 0.6, 5, -28, 7); g.fill(); g.fillStyle = "#fff6c4"; g.beginPath(); g.moveTo(-28, -4); g.quadraticCurveTo(-28 - l * 0.35, -2, -28 - l * 0.6, 0); g.quadraticCurveTo(-28 - l * 0.35, 2, -28, 4); g.fill(); rocket(g, 60, 0, 2.2, PI / 2, "red"); g.restore(); }
  /* 一路撒下的火星 */
  const A = g.globalAlpha; for (const j of [0, 1]) { g.fillStyle = j ? "#fff0b0" : "#ff9a3a"; g.globalAlpha = A * 0.95; g.beginPath(); q.tr.forEach(([x, y, at], i) => { const u = (t - at) / 0.42; if (u < 0 || u >= 1 || i % 2 !== j) return; const X = x + (rnd(i, 1) - 0.5) * 26 * u, Y = y + (rnd(i, 2) - 0.4) * 30 * u + 14 * u * u, r = 2.9 * (1 - u) * (0.6 + 0.6 * rnd(i, 3)); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); }); g.fill(); } g.globalAlpha = A;
}
/* 二段跳：脚下一只转圈的地老鼠 */
function spinFx(g, q, k) { const e = 1 - k, A = g.globalAlpha; g.translate(q.x, q.y + 5 + 26 * k); glow(g, "#ffb63e", 0, 0, 36, e * 0.8); g.scale(1, 0.42); for (const [c, w, r] of [["#ff7a2e", 3.4, 30], ["#ffd35a", 2.2, 24], ["#ffffff", 1.2, 18]]) { g.strokeStyle = c; g.lineWidth = w * e + 0.3; g.lineCap = "round"; g.globalAlpha = A * min(1, e * 1.5); g.beginPath(); for (let i = 0; i < 7; i++) { const b = i * TAU / 7 - q.t * 30, R = r * (0.7 + 0.8 * out(k)); g.moveTo(cos(b) * R * 0.35, sin(b) * R * 0.35); g.quadraticCurveTo(cos(b + 0.5) * R * 0.85, sin(b + 0.5) * R * 0.85, cos(b + 0.95) * R * 1.15, sin(b + 0.95) * R * 1.15); } g.stroke(); } g.globalAlpha = A * e; dot(g, FC.red[0], 0, 0, 7); dot(g, FC.gold[1], 0, 0, 3.4); }
function boomFx(g, q, k) { bloom(g, q.x, q.y - 2, q.r, k, HUE.gold, 26, q.s, HUE.red, true); }
function popFx(g, q, k) { bloom(g, q.x, q.y, q.r, k, HUE[q.h], q.n || 14, q.s); }
/* 几点火星：往上蹦再掉下来 */
function emberFx(g, q, k) { const A = g.globalAlpha, t = q.t; g.globalAlpha = A * (1 - k); g.fillStyle = q.s % 2 ? "#ffd35a" : "#ff9a3a"; g.beginPath(); for (let i = 0; i < q.n; i++) { const vx = (rnd(i, q.s) - 0.5) * q.v, X = q.x + vx * t, Y = q.y - (0.5 + 0.5 * rnd(i, q.s + 1)) * q.up * t + 260 * t * t, r = 1.9 * (1 - 0.6 * k); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); g.globalAlpha = A; }
/* 倒下：仙女棒灭了，一缕烟 */
function smokeFx(g, q, k) { const A = g.globalAlpha; g.fillStyle = "#b9b4cc"; g.globalAlpha = A * 0.4 * (1 - k); g.beginPath(); for (let i = 0; i < 7; i++) { const u = clamp(k * 1.6 - i * 0.1, 0, 1), r = 3 + 9 * u, X = q.x + sin(u * 5 + i) * 7, Y = q.y - 62 * u - i * 2; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); g.globalAlpha = A; }

const DRAW = { hit: hitFx, save: saveFx, year: yearFx, ride: rideFx, spin: spinFx, boom: boomFx, pop: popFx, ember: emberFx, smoke: smokeFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
let warm = false; function warmUp() { if (warm) return; warm = true; for (const h of ["red", "gold", "blue"]) rocketPic(h); tubePic(); }

/* ---------- 每帧看一眼他在干什么 ---------- */
function tick(o, R) {
  let a = o.fwfx; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.fwfx = { fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, walk: 0, hp: o.hp, life: !!o.spareLife, used: !!o.lifeUsed && !o.spareLife, buff: 0, ultAt: o.ultAt, ults: o.lifeUsed ? 1 : 0, show: { a: 0, t: 0 }, floor: o.y, vx: 0 }; warmUp(); } /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).firework(k), f = o.face || 1, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, dx = o.x - a.x, jump = abs(dx) > 60; a.vx += ((jump ? 0 : dx / dt) - a.vx) * min(1, dt / 0.05);
  const fy = R.floor ? R.floor(o.x, o.y) : o.y; a.floor = jump ? fy : a.floor + (fy - a.floor) * min(1, dt / 0.04);
  /* 第二条命、强化。自己这边直接看；联机对手、录像没有这两个数，靠大招和血来猜 */
  let life = !!o.spareLife, buff = max(0, o.buffT || 0);
  if (o.remote) { const cast = o.ultAt != null && (a.ultAt == null || o.ultAt > a.ultAt + 0.4) && o.anim - o.ultAt < 0.6; life = a.life; buff = max(0, a.buff - dt); if (cast && o.st !== "ko") { if (!a.ults) life = true; else if (!a.life) buff = 3; a.ults++; } if (a.life && o.hp >= o.max * 0.9 && a.hp < o.max * 0.6 && o.st === "hurt") life = false; if (o.ultAt != null) a.ultAt = o.ultAt; }
  if (life && !a.life) { add("save", 1.05, { hold: true }); say("save"); } else if (!life && a.life && !down) { a.used = true; a.fx = a.fx.filter((q) => q.k !== "save"); add("year", 2.1, { hold: true }); add("ember", 0.9, { y: o.y - 60, n: 16, v: 260, up: 240 }); say("year"); } a.life = life;
  if (buff > 0 && a.buff <= 0) { a.show.t = 0; add("ember", 0.8, { y: o.y - 50, n: 14, v: 220, up: 220 }); say("show"); } a.buff = buff; a.show.t += dt; a.show.a = clamp(a.show.a + (buff > 0 && !down ? dt / 0.12 : -dt / 0.35), 0, 1); a.hp = o.hp;
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.ride = add("ride", 1.1, { f: o.vx ? sign(o.vx) : f, end: 9, tr: [], cx: o.x, cy: o.y - 17 }); add("pop", 0.3, { x: o.x - (o.vx ? sign(o.vx) : f) * 26, y: o.y - 26, r: 24, h: "gold" }); say("launch"); }
    else if (a.st === "dodge" && a.ride) { a.ride.end = a.ride.t; if (!down) add("pop", 0.4, { x: o.x + a.ride.f * 30, y: o.y - 30, r: 34, h: "red", n: 16 }); a.ride = null; }
    if (a.st === "plunge" && o.ground) { add("boom", 0.6, { r: 104 }); say("bang"); } if (down && a.st !== "ko" && a.st !== "dead") { add("smoke", 1.4, { x: o.x + f * 20, y: o.y - 18 }); say("out"); }
  }
  if (a.ride) { const q = a.ride; q.cx = o.x; q.cy = o.y - 17; if (abs(o.vx || 0) > 20 && !o.dodgeBack) q.f = sign(o.vx); for (let i = 0; i < 3; i++) q.tr.push([o.x - q.f * (34 + 7 * i) - dx * i / 3, o.y - 17 + (rnd(a.n, i) - 0.5) * 9, q.t]); if (q.tr.length > 66) q.tr.splice(0, 3); a.n++; }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("spin", 0.5); say("spin"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("ember", 0.45, { y: o.y - 2, n: 6, v: 130, up: 90 }); a.jumps = j; a.ground = o.ground;
  if (o.ground && !jump && o.st === "run") { a.walk += trod(o, a, dx); if (a.walk > 40) { a.walk = 0; add("ember", 0.4, { x: o.x - 10 * f, y: o.y - 3, n: 3, v: 60, up: 80 }); } } a.x = o.x;
  for (const q of a.fx) if (q.hold) { q.x = o.x; q.y = o.y; } a.st = o.st; const rg = o.rig; if (rg) rg.fw = a; return a;
}
const show = (g, q, cam) => { g.save(); const c = cam && !q.tr ? { ...q, x: q.x - cam } : q; if (cam && q.tr) g.translate(-cam, 0); DRAW[q.k](g, c, clamp(q.t / q.T, 0, 1)); g.restore(); };
const BACK = ["year", "save"], LOW = ["boom", "spin", "ride"], TOP = ["ember", "smoke", "pop", "hit"];
/* 怪和对手都没画的时候先画：大烟花、钟、喷泉。正面朝外、立在他背后正中间，不挡人 */
export function fwBack(g, o, cam, R) { const a = tick(o, R); drawShow(g, a, o.x - cam, o.y); for (const k of BACK) for (const q of a.fx) if (q.k === k) show(g, q, cam); }
/* 人画之前 */
export function fwUnder(g, o, cam) { const a = o.fwfx; if (!a) return; if (a.show.a > 0.01) glow(g, "#ffb63e", o.x - cam, o.y - 46, 66, a.show.a * (0.5 + 0.12 * sin(a.an * 16))); else if (o.en >= 100 && o.hp > 0) glow(g, "#ff8a3c", o.x - cam, o.y - 50, 50, 0.3 + 0.08 * sin(a.an * 5)); for (const k of LOW) for (const q of a.fx) if (q.k === k) show(g, q, cam); }
/* 人画完以后：打中的小花、火星；存着第二条命，头顶一圈十二点 */
export function fwOver(g, o, cam) {
  const a = o.fwfx; if (!a) return; for (const k of TOP) for (const q of a.fx) if (q.k === k) show(g, q, cam);
  if (a.life && o.hp > 0) { const k = a.fx.some((q) => q.k === "save" && q.t < 0.95) ? 0 : 1; if (k) { const x = o.x - cam, y = o.y - 100; g.save(); glow(g, "#ffb63e", x, y, 24, 0.35); for (let i = 0; i < 12; i++) { const b = i * TAU / 12 + a.an * 0.9, d = 0.5 + 0.5 * sin(b), tw = 0.75 + 0.25 * sin(a.an * 9 + i * 2.1); g.globalAlpha = 0.55 + 0.45 * d; dot(g, i % 4 ? "#ffb63e" : "#ff5a40", x + cos(b) * 17, y + sin(b) * 5, (1.9 + 1.1 * d) * tw); } g.restore(); } }
}

/* ---------- 出剑（strikes.js 叫）：仙女棒点出去，尖上「砰」一朵。i 第几响，p 走到哪（0～1），a 朝哪 ---------- */
export function stabPop(g, x, y, a, i, p, big = 1) { const h = TRIO[i % 3]; bloom(g, x + cos(a) * 5, y + sin(a) * 5, (15 + 4 * (i % 3)) * big, p, h, big > 1 ? 18 : 11, i * 1.3); const e = 1 - seg(p, 0, 0.3); if (e > 0) dot(g, "#ffffff", x, y, 4.2 * e * big); }
/* 仙女棒划过去的一道火：从 (x, y) 往回拖 l 长 */
export function fuse(g, x, y, a, l, k, h, w = 1) { if (k <= 0) return; const A = g.globalAlpha; g.save(); g.translate(x, y); g.rotate(a); for (const [c, z, al] of [[h[0], 7, 0.75], ["#fff7d2", 3, 1]]) { g.fillStyle = c; g.globalAlpha = A * al * k; g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(-l * 0.2, -z * w * k, -l, 0); g.quadraticCurveTo(-l * 0.2, z * w * k, 4, 0); g.fill(); } g.fillStyle = "#ffd35a"; g.globalAlpha = A * k; g.beginPath(); for (let i = 0; i < 6; i++) { const X = -l * rnd(i, 4), Y = (rnd(i, 5) - 0.5) * 22 * (1.1 - k), r = 1.4 * k; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); g.restore(); }
