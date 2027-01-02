/* 皮肤「灯芯」（未结，2026-12-29 开工、12-30 做完）的整套特效。只管画，不改判定。衣服、灯芯剑在 lantern-looks.js，拿法在 holds.js 的 "weijie-wick"。
   想法：未结是一根灯芯。灯灭了，拿火一碰又着了，对上他的第二条命。他的名字是「没打上的结」，所以灯上画的、打中烫出来的、站起来时烧出来的，都是一个没合上的圈。
     细剑是一根灯芯，尖上一直有一小朵火；普攻三段是三道火舌，重击是一整条火窜出去。
     第一次大招（存第二条命）：身后升起五盏纸灯，中间那盏留下来，停在头顶。
     被打死：头顶那盏「噗」地灭了，四周一暗；火一下又着了，背后亮起一盏大灯，两边的灯一盏接一盏跟着亮。
     之后的大招（强化）：背后一圈火，几盏灯绕着他转，强化几秒就转几秒。
     闪避：贴地一道火，一路留下几盏小灯往上飘。二段跳：踩一盏灯。下砸落地：一圈火烧到打得到的地方。
   残血（2027-01-01）：他是一根灯芯，血越少烧得越短（a.wear 0~1，血少于六成开始）。剑尖的火越来越小、忽明忽暗、冒烟，挨一下火就往下矮一截（a.fire 是这一刻火有多旺）；衣摆、头发越烧越往上。腰上、头顶的灯只表示第二条命，不跟着变。
   灯照亮街：wickLight 告诉 lights.js 这一刻有哪些灯，火小了街上也跟着暗。
   大的都画在怪和对手后面（wickBack），正面朝外、立在他正中间，不挡人。
   接法跟「烟花」一样：wickBack / wickUnder / wickOver 三层，都是看他的状态自己认出来的；要叫一声的只有「打中」wickHit。
   东西记在 o.wickfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   联机对手、录像里没有「第二条命还在不在」「强化剩几秒」，就看放没放大招（ultAt）、血是不是一下子满了来猜。 */
import { trod } from "./belt-step.js?v=1798872440"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798872440";
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
export const WICK = { coal: ["#3b342f", "#62564b", "#1f1b1a"], gold: ["#eab04a", "#ffe6a0", "#8d5a1e"], ember: "#ff6a26", flame: "#ffa62e", core: "#fff3c4", paper: ["#f6dfae", "#fff3d2", "#c99a58"], ink: "#4a2c18" };

const pics = new Map();
function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };

/* ---------- 一朵火：根在 (x, y)，往 a 那边烧 l 长、w 宽。t 时间，s 每朵不一样 ---------- */
export function flame(g, x, y, l, w, a = -PI / 2, t = 0, s = 0, al = 1) {
  if (al <= 0.01 || l < 0.8) return; const A = g.globalAlpha, W = sin(t * 13 + s * 2.3) * w * 0.32, L = l * (0.9 + 0.12 * sin(t * 21 + s * 4.1)); g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = A * al;
  for (const [c, u, v, o] of [[WICK.ember, 1, 1, 0], [WICK.flame, 0.78, 0.74, 0], [WICK.core, 0.48, 0.42, 0.04]]) { const q = L * u, z = w * v, b = q * o; g.fillStyle = c; g.beginPath(); g.moveTo(b - z * 0.35, 0); g.bezierCurveTo(b - z * 0.2, -z * 0.95, q * 0.42, -z * 0.95 + W * 0.3, q, W); g.bezierCurveTo(q * 0.42, z * 0.75 + W * 0.3, b - z * 0.2, z * 0.95, b - z * 0.35, 0); g.fill(); }
  g.restore();
}
/* ---------- 没合上的圈：一笔火，头粗尾细，留一个缺口。k 画到哪（0～1），a0 从哪起笔，w 多粗 ---------- */
const RING = [[WICK.ember, 1, 0.85], [WICK.flame, 0.6, 1], [WICK.core, 0.24, 1]];
export function openRing(g, x, y, r, k, w, a0 = -2.2, al = 1, sy = 1) {
  if (k <= 0 || al <= 0.01) return; const A = g.globalAlpha, span = 5.25 * k, n = r > 48 ? 40 : r > 30 ? 26 : 13; g.save(); g.translate(x, y); g.scale(1, sy);
  for (const [c, z, o] of RING) { g.fillStyle = c; g.globalAlpha = A * al * o; g.beginPath(); for (const m of [1, -1]) for (let j = 0; j <= n; j++) { const i = m > 0 ? j : n - j, u = i / n, b = a0 + span * u, R = r + m * w * z * 0.5 * (0.22 + 0.78 * sin(PI * min(1, u * 0.86 + 0.14))), X = cos(b) * R, Y = sin(b) * R; m > 0 && !j ? g.moveTo(X, Y) : g.lineTo(X, Y); } g.closePath(); g.fill(); }
  g.restore();
}

/* ---------- 一盏纸灯：(x, y) 灯肚子中间，r 半个灯高，tilt 歪多少，lit 点得多亮（0 = 灭着的） ---------- */
const lampPic = (on, big) => pic("lamp" + (on ? 1 : 0) + (big ? 1 : 0), 28, 44, big ? 7 : 3, (g) => {
  g.translate(14, 20); const P = (d) => new Path2D(d), body = P("M-7 -9.6Q-12.4 0 -7 9.6L7 9.6Q12.4 0 7 -9.6Z");
  g.strokeStyle = WICK.coal[2]; g.lineWidth = 1.6; g.stroke(P("M0 -16L0 -11")); g.lineWidth = 2.2; g.stroke(body);
  if (on) { const G = g.createRadialGradient(0, 3, 1, 0, 1, 13); G.addColorStop(0, "#fffbe2"); G.addColorStop(0.4, "#ffe09a"); G.addColorStop(0.8, "#ffb24a"); G.addColorStop(1, "#ec8630"); g.fillStyle = G; } else g.fillStyle = "#b3a184"; g.fill(body);
  g.save(); g.clip(body); g.strokeStyle = on ? "rgba(178,92,28,0.42)" : "rgba(80,62,44,0.45)"; g.lineWidth = 0.8; for (const y of big ? [-6.4, -3.2, 0, 3.2, 6.4] : [-5, 0, 5]) { g.beginPath(); g.moveTo(-12, y); g.quadraticCurveTo(0, y + 1.8, 12, y); g.stroke(); } g.restore();
  if (big) { g.strokeStyle = WICK.ink; g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0.6, 4.4, -1.9, 3.3); g.stroke(); g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0.6, 4.4, 3.2, 3.75); g.stroke(); } /* 没合上的圈 */
  g.fillStyle = WICK.coal[2]; g.fill(P("M-7.6 -12h15.2v3.4h-15.2zM-7.6 8.8h15.2v3.2h-15.2z")); g.fillStyle = WICK.gold[0]; g.fill(P("M-7 -11h14v1.2h-14zM-7 9.8h14v1.2h-14z"));
  g.strokeStyle = WICK.gold[2]; g.lineWidth = 2.4; g.stroke(P("M0 13L0 20")); g.strokeStyle = WICK.gold[0]; g.lineWidth = 1.2; g.stroke(P("M0 13L0 20.4"));
});
export function drawLantern(g, x, y, r, tilt = 0, lit = 1, al = 1) {
  if (r < 0.6 || al <= 0.01) return; const s = r / 12, A = g.globalAlpha, big = r > 9; if (lit > 0.02) glow(g, WICK.flame, x, y, r * 2.5, 0.7 * lit * al);
  g.save(); g.translate(x, y); g.rotate(tilt); if (lit < 0.98) { g.globalAlpha = A * al; g.drawImage(lampPic(false, big), -14 * s, -20 * s, 28 * s, 44 * s); } if (lit > 0.02) { g.globalAlpha = A * al * min(1, lit); g.drawImage(lampPic(true, big), -14 * s, -20 * s, 28 * s, 44 * s); } g.restore();
}

/* 几点火星：往上飘。n 几颗，R 散多开，up 飘多高 */
function sparks(g, x, y, k, n, R, up, s, dir = 0) { const A = g.globalAlpha; for (const j of [0, 1]) { g.fillStyle = j ? WICK.core : WICK.flame; g.globalAlpha = A * (1 - k * k); g.beginPath(); for (let i = j; i < n; i += 2) { const a = rnd(i, s) * TAU, q = (0.35 + 0.65 * rnd(i, s + 1)) * out(k), X = x + cos(a) * R * q + dir * 22 * k + sin(k * 9 + i) * 2, Y = y + sin(a) * R * 0.75 * q - up * k * rnd(i, s + 2), r = (2.5 - 1.1 * j) * (1 - 0.7 * k); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); } g.globalAlpha = A; }
/* 几片烧着边的纸屑，飘下来 */
function scraps(g, x, y, k, n, R, s, dir = 0) { const A = g.globalAlpha; g.save(); g.globalAlpha = A * (1 - k * k); for (let i = 0; i < n; i++) { const a = rnd(i, s + 5) * TAU, q = out3(k), X = x + cos(a) * R * q + dir * 18 * q, Y = y + sin(a) * R * 0.7 * q + 26 * k * k, c = cos(k * 9 + i * 2), z = 3.2 + 1.6 * rnd(i, s); g.save(); g.translate(X, Y); g.rotate(a + k * 4); g.scale(1, 0.35 + 0.65 * abs(c)); g.fillStyle = WICK.ember; g.fillRect(-z - 0.9, -z * 0.7 - 0.9, z * 2 + 1.8, z * 1.4 + 1.8); g.fillStyle = WICK.paper[1]; g.fillRect(-z, -z * 0.7, z * 2 - 0.6, z * 1.4 - 0.6); g.restore(); } g.restore(); }
/* 一缕烟 */
function smoke(g, x, y, k, h = 50, al = 0.45) { if (k <= 0 || k >= 1) return; const A = g.globalAlpha; g.fillStyle = "#b8b0ad"; g.globalAlpha = A * al * (1 - k); g.beginPath(); for (let i = 0; i < 7; i++) { const u = clamp(k * 1.6 - i * 0.1, 0, 1), r = 2.4 + 7 * u, X = x + sin(u * 5 + i) * 6, Y = y - h * u - i * 2; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); g.globalAlpha = A; }

/* ---------- 出剑（strikes.js 叫）：从 (x, y) 往 a 那边一道火舌，l 长，k 还剩多亮。两头尖、中间鼓，火苗往上窜 ---------- */
function lick(g, l, w, t, s, c, al, n) { const A = g.globalAlpha; g.globalAlpha = A * al; g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); for (let i = 1; i < n; i++) { const u = i / n, b = w * sin(PI * u ** 0.8) * (0.62 + 0.5 * rnd(i, s)); g.quadraticCurveTo((u - 0.62 / n) * l, -b * 0.42, (u - 0.2 / n) * l, -b * (1 + 0.25 * sin(t * 30 + i * 2))); } g.quadraticCurveTo(l * 0.96, -w * 0.12, l, 0); g.quadraticCurveTo(l * 0.6, w * 0.78, 0, 0); g.fill(); g.globalAlpha = A; }
export function wickTongue(g, x, y, a, l, k, i = 0) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(a); if (cos(a) < 0) g.scale(1, -1); const w = 8.5 * k; glow(g, WICK.flame, l * 0.82, 0, 17 * k + 3, 0.75 * k);
  lick(g, l, w, k, i, WICK.ember, 0.85 * min(1, k * 1.6), 6); lick(g, l * 0.98, w * 0.62, k, i + 2, WICK.flame, min(1, k * 1.7), 5); lick(g, l * 0.94, w * 0.26, k, i + 4, WICK.core, min(1, k * 2), 3);
  g.restore(); sparks(g, x + cos(a) * l * 0.8, y + sin(a) * l * 0.8, 1 - k, 5, 15, 12, i * 3 + 1);
}
export function wickBlade(g, x, y, a, l, age, life) {
  const k = 1 - age / life; if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(a); const w = 19 * (0.35 + 0.65 * k), t = age, L = l * out(min(1, age / 0.04)); glow(g, WICK.flame, L * 0.6, 0, 40, 0.6 * k);
  lick(g, L, w, t, 3, WICK.ember, 0.85 * min(1, k * 1.7), 9); lick(g, L * 0.98, w * 0.64, t, 5, WICK.flame, min(1, k * 1.8), 8); lick(g, L * 0.95, w * 0.27, t, 7, WICK.core, min(1, k * 2.2), 4); g.restore();
  const X = x + cos(a) * L, Y = y + sin(a) * L; openRing(g, X - cos(a) * 4, Y - sin(a) * 4, 9 + 13 * out(1 - k), min(1, (1 - k) * 2.6 + 0.2), 6 * k, a - 2.6, min(1, k * 1.6)); sparks(g, X, Y, 1 - k, 9, 28, 14, 4);
}

/* ---------- 打中：烫出一个没合上的圈，火星和纸屑溅开 ---------- */
function hitFx(g, q, k) { const b = q.big, e = 1 - k; if (!q.few) glow(g, WICK.flame, q.x, q.y, 25 * b, e * 0.7); const z = 1 - seg(k, 0, 0.3); if (z > 0) dot(g, "#ffffff", q.x, q.y, 6.5 * b * z); openRing(g, q.x, q.y, (8 + 10 * out(k)) * b, min(1, k * 4 + 0.15), 6.2 * b * e, q.a, min(1, e * 1.5)); if (!q.few) { sparks(g, q.x, q.y, k, 7, 27 * b, 12, q.s, q.dir); if (b > 1) scraps(g, q.x, q.y, k, 4, 34, q.s, q.dir); } }
export function wickHit(o, x, y, big = 1, dir = 0) { const a = o.wickfx; if (!a || !o._wick) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 18, y: y + (rnd(a.n, 2) - 0.5) * 24, t: 0, T: big > 1 ? 0.46 : 0.34, big, dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).wick(big > 1 ? "thump" : "hit"); }

/* ---------- 大招 ---------- */
/* 存下第二条命：五盏灯从身后升起来，从中间往两边点着；中间那盏留下，停在头顶 */
const TOP = 104;
function saveFx(g, q) {
  const t = q.t, go = smooth(seg(t, 0.62, 0.95)), off = seg(t, 0.7, 1.05), base = q.floor ?? q.y;
  for (const i of [2, -2, 1, -1, 0]) { const n = abs(i), u = out3(seg(t, n * 0.06, 0.4 + n * 0.06)), lit = seg(t, 0.2 + n * 0.09, 0.3 + n * 0.09), mid = !i, x = q.x + i * 47, y = lerp(base - 10, base - (mid ? 118 : 104 - n * 15), u) - (mid ? 0 : 26 * off); if (u <= 0) continue; drawLantern(g, x, lerp(y, q.y - TOP, mid ? go : 0), mid ? lerp(23, 7.5, go) : 17 - n * 1.5, sin(t * 5 + i) * 0.07, lit, min(1, u * 2) * (mid ? 1 : 1 - off)); }
  glow(g, WICK.flame, q.x, q.y - 60, 110, 0.4 * seg(t, 0.2, 0.35) * (1 - off));
}
/* 灯灭了又着：先一暗，火再「呼」地着起来，背后一盏大灯，两边一盏接一盏；一笔火绕着大灯画一个没合上的圈 */
const LIT = 0.24;
function dawnFx(g, q) {
  const t = q.t, b = t - LIT, x = q.x, y = q.y - 86, base = q.floor ?? q.y, dark = seg(t, 0, 0.08) * (1 - seg(b, 0, 0.2)), end = 1 - seg(t, 1.45, 1.9);
  if (dark > 0) glow(g, "#120d10", x, y + 14, 210, 0.95 * dark);
  const R = 47 * (0.9 + 0.1 * out3(seg(b, 0, 0.18))) * (1 + 0.1 * (1 - end)), al = seg(t, 0.02, 0.1) * end; if (b > 0) { glow(g, WICK.flame, x, y, 190, 0.62 * out(seg(b, 0, 0.1)) * end); const w = 1 - seg(b, 0, 0.3); if (w > 0) glow(g, WICK.core, x, y, 130, w); }
  for (const i of [2, -2, 1, -1]) { const n = abs(i), at = 0.16 + n * 0.13, u = out3(seg(t, 0.04, 0.3)), lift = 34 * smooth(seg(t, 0.9, 1.9)), lit = seg(b, at, at + 0.08), X = x + sign(i) * (58 + n * 56), Y = lerp(base + 10, base - 92 + n * 12, u) - lift; drawLantern(g, X, Y, 21 - n * 2.5, sin(t * 4 + i) * 0.06, lit, min(1, u * 1.5) * end); const p = seg(b, at, at + 0.35); if (p > 0 && p < 1) { openRing(g, X, Y, 20 + 16 * out(p), 1, 4 * (1 - p), i, 1 - p); } }
  drawLantern(g, x, y, R, sin(t * 3) * 0.03, seg(b, 0, 0.07), al);
  if (b > 0) { const r = 72 + 8 * out(seg(b, 0, 0.5)); for (let i = 0; i < 12; i++) { const u = i / 12, p = seg(b, 0.02 + u * 0.36, 0.12 + u * 0.36); if (!p) continue; const c = -2.0 + 5.25 * u; flame(g, x + cos(c) * r, y + sin(c) * r, (15 + 11 * rnd(i, 3)) * p * end, 5.5, -PI / 2 + cos(c) * 0.5, t, i, end); } openRing(g, x, y, r, out(seg(b, 0.02, 0.42)), 15 * (1 - 0.55 * seg(t, 0.7, 1.7)), -2.0, end); sparks(g, x, y, seg(b, 0, 1.1), 20, 170, 90, 6);
    if (q.R) { const e = 1 - seg(b, 0.25, 0.7), z = q.R * out(min(1, b / 0.3)); if (e > 0) groundRing(g, x, base, z, e, t); } }
}
/* 地上一圈火：烧到 r 远 */
function groundRing(g, x, y, r, e, t) { if (e <= 0.02 || r < 6) return; const A = g.globalAlpha; g.save(); for (const [c, w] of [[WICK.ember, 6], [WICK.flame, 3.2], [WICK.core, 1.2]]) { g.strokeStyle = c; g.lineWidth = w * e; g.globalAlpha = A * min(1, e * 1.4); g.beginPath(); g.ellipse(x, y + 1, r, 8.5, 0, 0, TAU); g.stroke(); } g.restore(); const n = 14; for (let i = 0; i < n; i++) { const a = (i + 0.5) * TAU / n, d = 0.75 + 0.35 * sin(a); flame(g, x + cos(a) * r, y + 2 + sin(a) * 8, (20 + 12 * rnd(i, 2)) * e * d, 5.6 * d, -PI / 2 + cos(a) * 0.35, t, i, min(1, e * 1.5)); } }
function slamFx(g, q) { const t = q.t, r = q.R * out(min(1, t / 0.2)), e = 1 - smooth(seg(t, 0.24, 0.62)); glow(g, WICK.flame, q.x, q.y - 8, 70, 0.6 * e); groundRing(g, q.x, q.y, r, e, t); }

/* ---------- 小的 ---------- */
/* 闪避：贴着身子一道往后拖的火 */
function dashFx(g, q) { const t = q.t, a = min(1, t / 0.03) * (1 - seg(t, q.end, q.end + 0.12)); if (a <= 0) return; const l = min(96, abs(q.cx - q.x0) + 18); g.save(); g.translate(q.cx + q.f * 14, q.cy); g.scale(-q.f, 1); glow(g, WICK.flame, l * 0.3, 0, 44, 0.6 * a); lick(g, l, 21, t, 2, WICK.ember, 0.75 * a, 7); lick(g, l * 0.8, 13, t, 4, WICK.flame, 0.85 * a, 6); lick(g, l * 0.56, 5.5, t, 6, WICK.core, 0.9 * a, 4); g.restore(); }
/* 二段跳：踩一盏灯，灯往下一沉、压扁，再弹开 */
function stepFx(g, q, k) { const e = 1 - smooth(seg(k, 0.35, 1)), u = out(min(1, k * 3)); g.save(); g.translate(q.x, q.y + 9 + 22 * k); openRing(g, 0, 0, 14 + 20 * out(k), 1, 5 * (1 - k), k * 4, e, 0.32); g.scale(1 + 0.22 * (1 - u), 0.72 + 0.28 * u); drawLantern(g, 0, 4, 13, sin(k * 9) * 0.12, 1, e); g.restore(); sparks(g, q.x, q.y + 8, k, 8, 32, 0, q.s); }
/* 闪避留下的、跑过去留下的小灯：往上飘着灭掉 */
function lampFx(g, q, k) { const u = min(1, q.t / 0.08), e = 1 - smooth(seg(k, 0.45, 1)); drawLantern(g, q.x + sin(q.t * 3 + q.s) * 3, q.y - 26 * k, q.r * (0.6 + 0.4 * u), sin(q.s + q.t * 6) * 0.18, 1 - 0.5 * seg(k, 0.6, 1), u * e); }
function emberFx(g, q, k) { sparks(g, q.x, q.y, k, q.n, q.R, q.up, q.s); }
function smokeFx(g, q, k) { smoke(g, q.x, q.y, k, q.h || 56); }
/* 残血时剑尖冒的一缕细烟 */
function wispFx(g, q, k) { const A = g.globalAlpha; g.fillStyle = "#a59b98"; g.globalAlpha = A * 0.34 * (1 - k) * min(1, k * 7); g.beginPath(); for (let i = 0; i < 4; i++) { const u = clamp(k * 1.5 - i * 0.16, 0, 1), r = 1.1 + 3.4 * u, X = q.x + sin(u * 5 + i + q.s) * 3.6, Y = q.y - 30 * u; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); g.globalAlpha = A; }
function puffFx(g, q, k) { openRing(g, q.x, q.y, q.r * (0.4 + 0.7 * out(k)), 1, 6 * (1 - k), q.a || 0, 1 - k); }

const DRAW = { hit: hitFx, save: saveFx, dawn: dawnFx, slam: slamFx, dash: dashFx, step: stepFx, lamp: lampFx, ember: emberFx, smoke: smokeFx, puff: puffFx, wisp: wispFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
let warm = false; function warmUp() { if (warm) return; warm = true; for (const a of [true, false]) for (const b of [true, false]) lampPic(a, b); }

/* ---------- 每帧看一眼他在干什么 ---------- */
function tick(o, R) {
  let a = o.wickfx; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.wickfx = { fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, walk: 0, hp: o.hp, life: !!o.spareLife, used: !!o.lifeUsed && !o.spareLife, buff: 0, ultAt: o.ultAt, ults: o.lifeUsed ? 1 : 0, turn: 0, hot: 0, floor: o.y, wear: 0, fire: 1, dip: 0, reekT: 0, tipAt: [33, -76] }; warmUp(); } /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).wick(k), f = o.face || 1, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, dx = o.x - a.x, jump = abs(dx) > 60;
  const fy = R.floor ? R.floor(o.x, o.y) : o.y; a.floor = jump ? fy : a.floor + (fy - a.floor) * min(1, dt / 0.04);
  /* 第二条命、强化。自己这边直接看；联机对手、录像没有这两个数，靠大招和血来猜 */
  let life = !!o.spareLife, buff = max(0, o.buffT || 0);
  if (o.remote) { const cast = o.ultAt != null && (a.ultAt == null || o.ultAt > a.ultAt + 0.4) && o.anim - o.ultAt < 0.6; life = a.life; buff = max(0, a.buff - dt); if (cast && o.st !== "ko") { if (!a.ults) life = true; else if (!a.life) buff = 3; a.ults++; } if (a.life && o.hp >= o.max * 0.9 && a.hp < o.max * 0.6 && o.st === "hurt") life = false; if (o.ultAt != null) a.ultAt = o.ultAt; }
  if (life && !a.life) { add("save", 1.05, { hold: true }); say("life"); }
  else if (!life && a.life && !down) { a.used = true; a.fx = a.fx.filter((q) => q.k !== "save"); add("dawn", 1.9, { hold: true, R: R.again || 0 }); add("smoke", 0.8, { y: o.y - TOP, h: 40 }); say("dawn"); } a.life = life;
  if (buff > 0 && a.buff <= 0) { add("puff", 0.4, { y: o.y - 60, r: 74, a: -2 }); add("ember", 0.8, { y: o.y - 46, n: 14, R: 80, up: 60 }); say("burn"); } a.buff = buff; a.turn += dt * 2.7; a.hot = clamp(a.hot + (buff > 0 && !down ? dt / 0.12 : -dt / 0.35), 0, 1);
  /* 残血：烧到哪了、火有多旺 */
  const hk = clamp(o.hp / max(1, o.max || o.hp || 1), 0, 1), burnt = down ? a.wear : clamp((0.62 - hk) / 0.46, 0, 1); a.wear += (burnt - a.wear) * (1 - Math.exp(-dt / 0.3)); if (o.hp < a.hp - 0.5 && a.wear > 0.05 && !down) { if (a.dip < 0.3) say("gutter"); a.dip = 1; } a.dip = max(0, a.dip - dt / 0.5); a.hp = o.hp;
  const wind = clamp(0.55 * sin(a.an * 2.3) + 0.45 * sin(a.an * 5.1 + 0.8), 0, 1); a.fire = (1 - 0.56 * a.wear) * (1 - a.wear * (0.36 * wind + 0.05 * (1 + sin(a.an * 41)))) * (1 - 0.8 * smooth(a.dip) * min(1, a.wear * 1.8));
  a.reekT -= dt; if (a.wear > 0.3 && a.reekT <= 0 && !down && !a.dark) { a.reekT = 0.85 - 0.4 * a.wear; add("wisp", 1, { x: o.x + f * a.tipAt[0], y: o.y + a.tipAt[1] - 7 * a.fire }); }
  const dash = o.st === "dodge" || (o.st === "attack" && o.move === "dash");
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.1, { f: o.vx ? sign(o.vx) : f, end: 9, x0: o.x, cx: o.x, cy: o.y - 34 }); a.gap = 99; say("dash"); }
    else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.64, { R: R.slam }); say("slam"); } if (down && a.st !== "ko" && a.st !== "dead") { add("smoke", 1.4, { x: o.x + f * 20, y: o.y - 18 }); say("out"); }
  }
  if (a.dash) { const q = a.dash; q.cx = o.x; q.cy = o.y - 34; if (abs(o.vx || 0) > 20 && !o.dodgeBack) q.f = sign(o.vx); }
  if (dash && !jump) { a.gap = (a.gap || 0) + abs(dx); if (a.gap > 36) { a.gap = 0; add("lamp", 0.85, { x: o.x, y: o.y - 24 - 16 * (a.n % 2), r: 8 }); } }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("step", 0.5); say("step"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("ember", 0.45, { y: o.y - 3, n: 6, R: 24, up: 16 }); a.jumps = j; a.ground = o.ground;
  if (o.ground && !jump && o.st === "run") { a.walk += trod(o, a, dx); if (a.walk > 34) { a.walk = 0; add("ember", 0.5, { x: o.x - 12 * f, y: o.y - 8, n: 3, R: 9, up: 24 }); } } a.x = o.x;
  for (const q of a.fx) if (q.hold) { q.x = o.x; q.y = o.y; q.floor = a.floor; } a.st = o.st; a.dark = a.fx.some((q) => q.k === "dawn" && q.t < LIT); /* 灯灭着的那一下，剑上的火也灭 */ const rg = o.rig; if (rg) rg.wick = a; return a;
}
const show = (g, q, cam) => { g.save(); if (cam) g.translate(-cam, 0); DRAW[q.k](g, q, clamp(q.t / q.T, 0, 1)); g.restore(); };
const each = (g, a, L, cam) => { for (const k of L) for (const q of a.fx) if (q.k === k) show(g, q, cam); };
/* 强化时绕着他转的四盏灯：转到后面的在人后面画，转到前面的在人前面画 */
function orbit(g, a, x, y, front) { for (let i = 0; i < 4; i++) { const b = a.turn + i * TAU / 4, d = sin(b); if (d > 0 !== front) continue; drawLantern(g, x + cos(b) * 41, y - 45 + d * 13, 8.6 + 1.8 * d, cos(b) * 0.2, 1, a.hot * (0.86 + 0.14 * d)); } }

/* 怪和对手都没画的时候先画：大灯、升起来的灯、强化背后那圈火。正面朝外、立在他背后正中间，不挡人。R = { slam 下砸打多远, again 天赋「再来一次」炸多远（没有就 0）, floor 脚下地面多高 } */
export function wickBack(g, o, cam, R) {
  const a = tick(o, R), x = o.x - cam, y = o.y; if (a.hot > 0.01) { const t = a.an, r = 55 + 2 * sin(t * 6), Y = y - 60; glow(g, WICK.flame, x, Y, 100, 0.5 * a.hot); for (let i = 0; i < 9; i++) { const c = t * 1.7 + 5.25 * (i + 0.4) / 9; flame(g, x + cos(c) * r, Y + sin(c) * r, 15 + 10 * rnd(i, 1), 5, -PI / 2 + cos(c) * 0.45, t, i, a.hot * 0.95); } openRing(g, x, Y, r, a.hot, 9, t * 1.7, a.hot * 0.95); }
  each(g, a, ["dawn", "save"], cam);
}
/* 人画之前 */
export function wickUnder(g, o, cam) { const a = o.wickfx; if (!a) return; const x = o.x - cam; if (a.hot > 0.01) orbit(g, a, x, o.y, false); else if (o.en >= 100 && o.hp > 0) glow(g, WICK.flame, x, o.y - 50, 50, 0.32 + 0.08 * sin(a.an * 5)); each(g, a, ["slam", "step", "lamp", "dash"], cam); }
/* 人画完以后：打中的圈、火星；头顶那盏灯；转到前面的灯 */
export function wickOver(g, o, cam) {
  const a = o.wickfx; if (!a) return; const x = o.x - cam; each(g, a, ["wisp", "ember", "smoke", "puff", "hit"], cam); if (a.hot > 0.01) orbit(g, a, x, o.y, true);
  if (a.life && o.hp > 0 && !a.fx.some((q) => q.k === "save" && q.t < 1)) drawLantern(g, x, o.y - TOP + sin(a.an * 3) * 1.6, 7.5, sin(a.an * 2.2) * 0.1, 1);
  const w = a.fx.find((q) => q.k === "dawn" && q.t < LIT + 0.3); if (w) { const k = seg(w.t, 0, LIT); if (k < 1) drawLantern(g, x, o.y - TOP + 6 * k, 7.5, 0.3 * k, 1 - seg(w.t, 0, 0.05), 1 - k); }
}
/* 灯照亮街（lights.js 每帧来问）：[x, y, 照多远, 颜色, 多亮, 影子多实] */
export function wickLight(o) {
  const a = o.wickfx, L = []; if (!a || !o._wick || !(o.hp > 0)) return L; const f = o.face || 1, c = WICK.flame;
  if (!a.dark) L.push([o.x + f * a.tipAt[0], o.y + a.tipAt[1], 230 - 105 * a.wear + 40 * a.hot, c, (0.85 + 0.35 * a.hot) * (0.12 + 0.88 * a.fire), 0.9]);
  if (a.life) L.push([o.x, o.y - TOP, 150, c, 0.45]); if (a.hot > 0.05) L.push([o.x, o.y - 60, 260, c, 0.5 * a.hot]);
  for (const q of a.fx) if (q.k === "save") L.push([q.x, q.y - 70, 330, c, 0.8 * seg(q.t, 0.2, 0.4) * (1 - seg(q.t, 0.7, 1.05))]); else if (q.k === "dawn" && q.t > LIT) L.push([q.x, q.y - 86, 460, c, 1.25 * (1 - seg(q.t, 1.45, 1.9)), 0.8]);
  return L;
}
