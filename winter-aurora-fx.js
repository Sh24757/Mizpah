/* 冬天的皮肤「极光」（乐尼，2026-12-29）的整套特效。只管画，不改判定。衣服、冰剑在 winter-aurora.js。
   接法跟「雪兔」一样（winter-hare-fx.js）：人画之前叫 auroraUnder，画完叫 auroraOver。跑、闪避、二段跳、悬停、下砸、放大招，都是看他的状态自己认出来的，录像、联机也就自动有；
   只有「打中」要在打中的地方叫一声 auroraHit。东西记在 o.aurora 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { trod } from "./belt-step.js?v=1798912574"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798912574";
/* 极光的三段颜色：绿、青、紫（人的围巾、护目镜、冰剑也用这个） */
export const AUR = ["#5dffae", "#3fd2ff", "#a884ff"];
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), out = (k) => 1 - (1 - k) * (1 - k), rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const ICE = "#a9e2ff", PALE = "#eefaff", DEEP = "#2c5f94";
const hex = (c, a) => c + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, "0");
const poly = (g, c, P) => { g.fillStyle = c; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
/* 一堆同色的多边形，一次画完 */
const polys = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const P of L) { P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } g.fill(); };
const at = (x, y, a, l) => [x + cos(a) * l, y + sin(a) * l];

/* ---------- 画一次存成图的：光柱、横着的光丝、火星一样的亮点、新月、地上的冰碴、封印。贴图比每帧现画快得多 ---------- */
const pics = new Map();
function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = w * z; c.height = h * z; const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
const mask = (g, w, h, x0, y0, x1, y1, S) => { const G = g.createLinearGradient(x0, y0, x1, y1); for (const [t, a] of S) G.addColorStop(t, `rgba(0,0,0,${a})`); g.globalCompositeOperation = "destination-in"; g.fillStyle = G; g.fillRect(0, 0, w, h); };
const SOFT = [[0, 0], [0.3, 0.5], [0.5, 1], [0.7, 0.5], [1, 0]];
/* 一根光柱：脚下最亮，往上从绿到青到紫，慢慢没了 */
const pillarPic = () => pic("pillar", 32, 160, 1, (g, w, h) => { const G = g.createLinearGradient(0, h, 0, 0); for (const [t, c] of [[0, hex(AUR[0], 0)], [0.04, "#ffffffcc"], [0.12, hex(AUR[0], 0.95)], [0.42, hex(AUR[1], 0.6)], [0.74, hex(AUR[2], 0.32)], [1, hex(AUR[2], 0)]]) G.addColorStop(t, c); g.fillStyle = G; g.fillRect(0, 0, w, h); mask(g, w, h, 0, 0, w, 0, SOFT); });
const pillar = (g, x, y, w, h, a) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pillarPic(), x - w / 2, y - h, w, h); g.globalAlpha = A; };
/* 往外射的一道极光：两头都是慢慢没的，中间最亮；越往外越宽，从绿到青到紫 */
const rayPic = () => pic("ray", 48, 160, 1, (g, w, h) => { const G = g.createLinearGradient(0, h, 0, 0); for (const [t, c] of [[0, hex(AUR[0], 0)], [0.14, hex(AUR[0], 0.3)], [0.34, hex(AUR[0], 0.95)], [0.4, "#e6fff4e6"], [0.47, hex(AUR[0], 0.8)], [0.66, hex(AUR[1], 0.6)], [0.85, hex(AUR[2], 0.36)], [1, hex(AUR[2], 0)]]) G.addColorStop(t, c); g.fillStyle = G; g.beginPath(); g.moveTo(w * 0.36, h); g.lineTo(0, 0); g.lineTo(w, 0); g.lineTo(w * 0.64, h); g.fill(); mask(g, w, h, 0, 0, w, 0, [[0, 0], [0.2, 0.4], [0.5, 1], [0.8, 0.4], [1, 0]]); });
/* 横着的一丝光：右头亮，往左拖 */
const streakPic = (i) => pic("streak" + i, 160, 24, 1, (g, w, h) => { const G = g.createLinearGradient(w, 0, 0, 0); for (const [t, a] of [[0.06, 0.95], [0.5, 0.4], [1, 0]]) G.addColorStop(t, hex(AUR[i], a)); G.addColorStop(0, "#ffffffee"); g.fillStyle = G; g.fillRect(0, 0, w, h); mask(g, w, h, 0, 0, 0, h, SOFT); });
const glow = (g, col, x, y, r, a = 1) => { if (a <= 0 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c, w) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, "#ffffff"); G.addColorStop(0.22, col); G.addColorStop(0.5, hex(col, 0.32)); G.addColorStop(1, hex(col, 0)); c.fillStyle = G; c.fillRect(0, 0, w, w); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
/* 四个角的小亮星 */
const glint = (g, x, y, r, a = 0) => { if (r < 0.4) return; const P = []; for (let i = 0; i < 8; i++) P.push(at(x, y, a + i * PI / 4, i % 2 ? r * 0.2 : r)); poly(g, "#ffffff", P); };

/* ---------- 冰刺：左面亮、右面暗。L = [[x, y, 高, 宽, 往哪歪], …] ---------- */
function spikes(g, L) {
  const O = [], A = [], B = [], C = []; for (const [x, y, h, w, t] of L) { if (h < 1) continue; const tx = x + sin(t) * h, ty = y - cos(t) * h, m = x - w * 0.08; O.push([[x - w / 2 - 1.2, y + 1], [tx, ty - 2.4], [x + w / 2 + 1.2, y + 1]]); A.push([[x - w / 2, y + 1], [tx, ty], [m, y + 1]]); B.push([[m, y + 1], [tx, ty], [x + w / 2, y + 1]]); C.push([[x + w * 0.26, y + 1], [x + (tx - x) * 0.72 + w * 0.05, y - (y - ty) * 0.72], [x + w / 2, y + 1]]); }
  polys(g, DEEP, O); polys(g, PALE, A); polys(g, ICE, B); polys(g, "#6cc3f2", C);
}
const frostPic = (v) => pic("frost" + v, 44, 36, 2, (g) => { g.translate(22, 33); spikes(g, [[[-9, 0, 13, 8, -0.4], [8, 0, 16, 8, 0.36], [-1, 0, 26, 10, -0.05]], [[-7, 0, 20, 9, -0.22], [9, 0, 11, 7, 0.5], [3, 0, 17, 8, 0.14]], [[-11, 0, 10, 7, -0.5], [-3, 0, 17, 9, -0.2], [7, 0, 24, 10, 0.18]]][v]); });

/* ---------- 挥剑（strikes.js 叫）：剑走过的地方挂着一片极光，外沿一根一根往外冒光柱 ----------
   O 剑尖走过的路（尾巴在前），I 靠手的那一边，a 多浓，k 还剩几成，t 时间 */
export function auroraArc(g, O, I, a, k, t) {
  const n = O.length - 1, W = []; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a * 0.8; for (let i = 2; i <= n; i++) { const u = i / n, dx = O[i][0] - I[i][0], dy = O[i][1] - I[i][1], l = Math.hypot(dx, dy) || 1, X = dx / l, Y = dy / l, h = (14 + 40 * abs(sin(i * 1.9 + t * 26)) * rnd(i, 4)) * (0.3 + 0.7 * u) * (0.45 + 0.55 * k);
    g.save(); g.translate(O[i][0] - X * 3, O[i][1] - Y * 3); g.rotate(Math.atan2(-Y, -X)); g.drawImage(streakPic([0, 1, 0, 2][i % 4]), -h, -5.5, h, 11); g.restore();
    if (i % 4 === 1) { const q = 8 + 18 * rnd(i, 7) + 18 * (1 - k), p = [O[i][0] + X * q, O[i][1] + Y * q], z = 2.6 * k + 0.6; W.push([[p[0], p[1] - z * 1.6], [p[0] + z, p[1]], [p[0], p[1] + z * 1.6], [p[0] - z, p[1]]]); } }
  g.globalCompositeOperation = "source-over"; g.globalAlpha = a * 0.95; polys(g, "#ffffff", W); g.restore();
}
/* 跳劈砸到地上：剑尖那里冒出一排冰刺。age 砸下去多久了 */
export function auroraSpikes(g, x, age, big = 1) {
  if (age < 0 || age > 0.5) return; const G = age < 0.07 ? out(age / 0.07) : age < 0.3 ? 1 : 1 - (age - 0.3) / 0.2; spikes(g, [[-13, 15, 9, -0.45], [13, 21, 10, 0.42], [25, 13, 8, 0.6], [1, 32, 12, -0.04]].map(([dx, h, w, t]) => [x + dx * big, 0, h * G * big, w * big, t]));
}

/* ---------- 新月斩：一整块冰做的月牙，绿到紫，后面拖着一把光丝 ---------- */
const moonPic = (ctl) => pic("moon" + (ctl ? 1 : 0), 112, 184, 2, (g) => {
  g.translate(36, 92); const body = new Path2D(); body.arc(-20, 0, 80, -1.1, 1.1); body.arc(-50, 0, 72, 1.0, -1.0, true); body.closePath(); const G = g.createLinearGradient(0, -72, 0, 72); G.addColorStop(0, AUR[0]); G.addColorStop(0.5, AUR[1]); G.addColorStop(1, AUR[2]);
  g.save(); g.shadowColor = AUR[1]; g.shadowBlur = 34; g.fillStyle = G; g.fill(body); g.shadowBlur = 14; g.shadowColor = "#ffffff"; g.fill(body); g.restore(); g.save(); g.clip(body); g.fillStyle = "rgba(255,255,255,0.86)"; g.beginPath(); g.arc(-20, 0, 80, -1.1, 1.1); g.arc(-33, 0, 79, 1.1, -1.1, true); g.fill();
  g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1.3; g.beginPath(); for (const a of [-0.78, -0.42, -0.1, 0.26, 0.6]) { g.moveTo(...at(-20, 0, a, 79)); g.lineTo(...at(-34, 0, a * 1.02 + 0.05, 70)); g.lineTo(...at(-44, 0, a - 0.04, 70)); } g.stroke(); g.restore();
  g.strokeStyle = "#ffffff"; g.lineWidth = 2.2; g.beginPath(); g.arc(-20, 0, 80, -1.08, 1.08); g.stroke(); if (ctl) { g.strokeStyle = hex(AUR[0], 0.8); g.lineWidth = 2; g.beginPath(); g.arc(-18, 0, 88, -0.72, 0.72); g.stroke(); }
});
/* x、y 屏幕上的位置，a 朝哪飞，big 多大，t 时间，ctl 带控制的那种（多一道前弧，光丝更长），many 场上一共几道（天赋全开能有十几道：少画几丝光） */
export function auroraWave(g, x, y, a, big, t, ctl, many = 1) {
  g.save(); g.translate(x, y); g.rotate(a); if (big !== 1) g.scale(big, big); g.globalCompositeOperation = "lighter"; const A = g.globalAlpha;
  for (let i = 0, d = many > 4 ? 3 : 1; i < 13; i += d) { const th = (i / 12 - 0.5) * 2, p = at(-50, 0, th, 72), l = (ctl ? 66 : 46) + 58 * abs(sin(i * 2.4 + t * 19)) * (1 - 0.4 * abs(th)); g.globalAlpha = A * (0.5 + 0.4 * rnd(i, 3)); g.drawImage(streakPic(i < 5 ? 0 : i < 9 ? 1 : 2), p[0] - l + 8, p[1] - 6.5, l, 13); }
  g.globalCompositeOperation = "source-over"; g.globalAlpha = A; g.drawImage(moonPic(ctl), -36, -92, 112, 184); for (let i = 0; i < (many > 4 ? 0 : 3); i++) { const k = (t * 3.1 + i * 0.37) % 1, p = at(-20, 0, (rnd(i, Math.floor(t * 3.1 + i * 0.37)) - 0.5) * 1.8, 79); glint(g, p[0], p[1], 9 * sin(PI * k), 0); } g.restore();
}

/* ---------- 打中：那里像一块冰面，先裂开，再碎成几片飞出去 ---------- */
function hitFx(g, q, k) {
  const b = q.big, N = 7, V = [], c = [(rnd(q.s, 1) - 0.5) * 6, (rnd(q.s, 2) - 0.5) * 6]; for (let i = 0; i < N; i++) V.push(at(0, 0, q.s + i * TAU / N + (rnd(i, q.s) - 0.5) * 0.5, (15 + 9 * rnd(i, q.s + 3)) * b)); g.translate(q.x, q.y); const A = g.globalAlpha; if (!q.few) glow(g, AUR[1], 0, 0, (28 + 12 * k) * b, (1 - k) * 0.9);
  const crack = min(1, k / 0.3), z = 0.55 + 0.45 * out(min(1, k / 0.12)), fly = clamp((k - 0.3) / 0.7, 0, 1), e = 1 - fly;
  if (!fly) { g.scale(z, z); poly(g, "rgba(190,234,255,0.62)", V); g.strokeStyle = "#ffffff"; g.lineWidth = 1.7; g.lineJoin = "round"; g.beginPath(); V.forEach((p, i) => { const m = [c[0] + (p[0] - c[0]) * 0.5 + (rnd(i, 5) - 0.5) * 7, c[1] + (p[1] - c[1]) * 0.5 + (rnd(i, 6) - 0.5) * 7], w = [m, p]; g.moveTo(...c); for (let j = 0; j < 2; j++) if (crack > j * 0.5) { const u = min(1, crack * 2 - j), o = j ? m : c; g.lineTo(o[0] + (w[j][0] - o[0]) * u, o[1] + (w[j][1] - o[1]) * u); } }); V.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.stroke(); return; }
  const L = [[], [], [], []]; for (let i = 0; i < N; i++) { const p = V[i], n = V[(i + 1) % N], m = [(c[0] + p[0] + n[0]) / 3, (c[1] + p[1] + n[1]) / 3], a = Math.atan2(m[1], m[0]), d = (12 + 32 * rnd(i, q.s + 5)) * out(fly) * b, r = (rnd(i, q.s + 6) - 0.5) * 5 * fly, co = cos(r) * (0.5 + 0.5 * e), si = sin(r) * (0.5 + 0.5 * e), dx = m[0] + cos(a) * d + q.dir * 20 * out(fly), dy = m[1] + sin(a) * d + 34 * fly * fly; L[i % 4].push([c, p, n].map(([x, y]) => { const X = x - m[0], Y = y - m[1]; return [dx + X * co - Y * si, dy + X * si + Y * co]; })); }
  g.globalAlpha = A * min(1, e * 1.5) * 0.92; ["#ffffff", ICE, "#dcf4ff", AUR[1]].forEach((c, i) => polys(g, c, L[i])); g.globalAlpha = A * e; if (!q.few) for (let i = 0; i < 3; i++) { const p = at(0, 0, q.s * 2 + i * 2.2, (20 + 24 * fly) * b); glint(g, p[0], p[1], 7 * e * b, fly); }
}
export function auroraHit(o, x, y, big = 1, dir = 0) { const a = o.aurora; if (!a || !o._aur) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 14, t: 0, T: 0.42, big, dir, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); sfx.ice(big > 1 ? "crack" : "hit"); }

/* ---------- 脚下：滑冰的冰面、二段跳踩的浮冰、剑气扫过地面长出的冰碴 ---------- */
const stripPic = () => pic("strip", 44, 10, 2, (g, w, h) => { const G = g.createRadialGradient(22, 5, 1, 22, 5, 22); G.addColorStop(0, "rgba(190,236,255,0.95)"); G.addColorStop(0.7, "rgba(120,206,255,0.6)"); G.addColorStop(1, "rgba(120,206,255,0)"); g.fillStyle = G; g.save(); g.translate(0, 5); g.scale(1, 0.2); g.translate(0, -5); g.beginPath(); g.arc(22, 5, 22, 0, TAU); g.fill(); g.restore(); g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 1; g.beginPath(); g.moveTo(6, 4.2); g.lineTo(38, 4.2); g.moveTo(12, 6.2); g.lineTo(32, 6.2); g.stroke(); });
/* 一块六边形的浮冰：上面亮，侧面厚 */
function floe(g, x, y, r, a = 1) { g.save(); g.globalAlpha *= a; g.translate(x, y); const T = [], n = 6; for (let i = 0; i < n; i++) T.push([cos(i * TAU / n) * r, sin(i * TAU / n) * r * 0.27]); poly(g, DEEP, [[-r - 1, 0], ...[2, 1].map((i) => [T[i][0] * 1.03, T[i][1] + 8]), [r + 1, 0]]); poly(g, "#7fcdf5", [T[3], [T[2][0] * 0.96, T[2][1] + 6.4], [T[1][0] * 0.96, T[1][1] + 6.4], T[0], T[1], T[2]]); poly(g, PALE, T); g.strokeStyle = "rgba(120,200,245,0.9)"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-r * 0.5, -r * 0.08); g.lineTo(-r * 0.1, r * 0.06); g.lineTo(r * 0.36, -r * 0.05); g.moveTo(-r * 0.1, r * 0.06); g.lineTo(-r * 0.2, r * 0.2); g.stroke(); g.restore(); }
function floeFx(g, q, k) { if (k < 0.34) { floe(g, q.x, q.y + 3, 27 * (0.7 + 0.3 * out(k / 0.12 > 1 ? 1 : k / 0.12))); return; } const e = (k - 0.34) / 0.66; g.globalAlpha *= 1 - e; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.4, X = q.x + cos(a) * (12 + 26 * e), Y = q.y + 3 + sin(a) * 4 + 60 * e * e - 10 * e, s = 7 - 3 * e; poly(g, i % 2 ? PALE : ICE, [[X - s, Y], [X - s * 0.2, Y - s * 0.7], [X + s, Y - s * 0.1], [X + s * 0.1, Y + s * 0.8]]); } }
function hopFx(g, q, k) { g.translate(q.x, q.y); g.globalAlpha *= 1 - k; const L = [[], []]; for (let i = 0; i < 8; i++) { const m = i % 2 ? 1 : -1, X = m * (5 + (10 + 22 * rnd(i, q.s)) * out(k)), Y = -2 - 16 * rnd(i, q.s + 1) * sin(PI * min(1, k + 0.15)), s = 3.4 * (1 - k * 0.6); L[i % 3 ? 0 : 1].push([[X, Y - s * 1.3], [X + s * 0.8, Y], [X, Y + s * 1.3], [X - s * 0.8, Y]]); } polys(g, PALE, L[0]); polys(g, AUR[0], L[1]); }
function frostFx(g, q, k) { const z = (k < 0.12 ? out(k / 0.12) : k < 0.62 ? 1 : 1 - (k - 0.62) / 0.38) * q.big; g.translate(q.x, q.y + 1); g.globalAlpha *= k < 0.62 ? 1 : 1 - (k - 0.62) / 0.38; g.drawImage(frostPic(q.v), -22 * q.big, -33 * z, 44 * q.big, 36 * z); }

/* ---------- 下砸：一圈冰刺从中间往两边冒出来，冒到打得到的地方为止 ---------- */
function slamFx(g, q, k, front) {
  const t = q.t, R = q.R, L = []; g.translate(q.x, q.y); const A = g.globalAlpha;
  if (!front) { g.globalAlpha = A * (1 - k); g.fillStyle = "rgba(150,220,255,0.5)"; g.beginPath(); g.ellipse(0, 1, R * out(min(1, t / 0.25)), 9, 0, 0, TAU); g.fill(); g.globalAlpha = A; g.globalCompositeOperation = "lighter"; for (let i = -4; i <= 4; i++) pillar(g, i * R * 0.2, 2, 30, (70 + 46 * rnd(i + 9, q.s)) * (1 - abs(i) * 0.09), (1 - k) * 0.85); g.globalCompositeOperation = "source-over"; }
  for (let i = -7; i <= 7; i++) { if ((i & 1 ? 1 : 0) !== (front ? 1 : 0)) continue; const u = i / 7, a = t - abs(u) * 0.1, G = a < 0 ? 0 : a < 0.08 ? out(a / 0.08) : a < 0.36 ? 1 : max(0, 1 - (a - 0.36) / 0.26); L.push([u * R * 0.95, front ? 3 : 0, (17 + 56 * Math.pow(1 - abs(u), 0.8) * (0.7 + 0.5 * rnd(i + 9, q.s))) * G * (front && !i ? 0.5 : 1), 14 - 3 * abs(u), u * 0.62]); } spikes(g, L);
  if (front && t < 0.5) { const e = 1 - t / 0.5, S = [[], []]; for (let i = 0; i < 14; i++) { const X = (rnd(i, q.s) - 0.5) * R * 2.1 * min(1, t * 3.4), Y = min(-1, -(0.4 + 0.6 * rnd(i, q.s + 1)) * 330 * t + 620 * t * t), s = 2.4 + 3 * rnd(i, q.s + 2), a = i + t * 9; S[i % 2].push([at(X, Y, a, s * 1.3), at(X, Y, a + 2.2, s), at(X, Y, a + 4, s)]); } g.globalAlpha = A * min(1, e * 2); polys(g, "#ffffff", S[0]); polys(g, AUR[1], S[1]); }
}

/* ---------- 在空中放的大招（站长：「改成在空中，可以向四面八方释放极光」）：脚下没有地，就不结冰、不挂帘子。
   极光从他身上往四面八方射出去，一圈冰棱跟着射出去；光离开他以后继续往外飞，飞着飞着散掉，中间早就空了，不会挂在半空 ---------- */
export const BURST_T = 1.25;
function burstFx(g, q) {
  const t = q.t, R = q.R, A = g.globalAlpha, grow = out(min(1, t / 0.26)), go = clamp((t - 0.2) / (BURST_T - 0.2), 0, 1), fade = 1 - go * go; g.translate(q.x, q.y - 45); g.globalCompositeOperation = "lighter";
  const c = pic("corona", 250, 250, 1, () => {}), v = c.getContext("2d"); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = "source-over"; v.clearRect(0, 0, 250, 250); v.globalCompositeOperation = "lighter"; /* 跟帘子一样，先画在四分之一大的小图上 */
  for (let i = 0; i < 48; i++) { const a = i * TAU / 48 + 0.09 * sin(t * 2.1 + i * 0.9), n = 0.5 + 0.5 * sin(i * 0.92 + t * 3), m = 0.5 + 0.5 * sin(i * 2.17 - t * 4.2 + 1), r0 = R * (0.02 + (0.5 + 0.34 * n) * out(go)), L = R * (0.86 + 0.6 * n) * grow * (1 - 0.3 * go), w = 48 + 34 * m; v.setTransform(0.25, 0, 0, 0.25, 125, 125); v.rotate(a); v.globalAlpha = (0.24 + 0.7 * m) * fade * (R < 200 ? 0.8 : 1); v.drawImage(rayPic(), -w / 2, -r0 - L, w, L); }
  g.drawImage(c, -500, -500, 1000, 1000); if (t < 0.3) { const e = 1 - t / 0.3; glow(g, AUR[0], 0, 0, R * (0.35 + 0.5 * out(t / 0.3)), e * 0.95); glow(g, AUR[1], 0, 0, 90 * (0.6 + 0.4 * e), e * e); } g.globalCompositeOperation = "source-over";
  const f = max(0, t - 0.14), al = 1 - clamp((f - 0.24) / 0.22, 0, 1); if (al > 0) { const S = [[], [], []], u = out(min(1, t / 0.13)), fly = out(min(1, f / 0.42)); for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + q.s * 0.21, b = i % 2 ? 0.62 : 1, d = 20 + R * (i % 2 ? 0.7 : 0.62) * fly, l = R * 0.46 * b * u * (1 - 0.3 * fly), w = 5 + 6 * b, p = at(0, 0, a, d), m = at(0, 0, a, d + l * 0.3), e = at(0, 0, a, d + l), x = -sin(a) * w, y = cos(a) * w; S[0].push([at(0, 0, a, d - 2), [m[0] + x * 1.3, m[1] + y * 1.3], at(0, 0, a, d + l + 4), [m[0] - x * 1.3, m[1] - y * 1.3]]); S[1].push([p, [m[0] + x, m[1] + y], e]); S[2].push([p, [m[0] - x, m[1] - y], e]); } g.globalAlpha = A * al; polys(g, DEEP, S[0]); polys(g, "#ffffff", S[1]); polys(g, "#8fdcff", S[2]); g.globalAlpha = A; } /* 冰棱：先从身边长出来，再射出去 */
  if (t > 0.3) for (let i = 0; i < 18; i++) { const a = i * 2.4 + q.s, k = clamp((t - 0.3 - 0.02 * (i % 9)) / 0.6, 0, 1), p = at(0, 0, a, R * (0.5 + 0.62 * rnd(i, q.s)) * (0.8 + 0.25 * k)); glint(g, p[0], p[1] + 26 * k * k, (5 + 5 * rnd(i, 3)) * sin(PI * k), a); } /* 冰棱碎了：一地亮晶晶往下飘 */
}

/* ---------- 大招：极光帘子从他脚下往两边拉开；一圈冰推出去，推到震得到的地方；地上结一层冰 ---------- */
function skyFx(g, q, _, front) {
  if (q.air && !front) return burstFx(g, q); const t = q.t, R = q.R, A = g.globalAlpha, fade = t < 1.1 ? 1 : max(0, 1 - (t - 1.1) / (q.T - 1.1)); g.translate(q.x, q.y);
  if (!front) { const X = 500 * out(min(1, t / 0.6)), ice = out(min(1, t / 0.4)); g.globalAlpha = A * fade * 0.55; g.fillStyle = "#9fdcff"; g.beginPath(); g.ellipse(0, 2, R * ice, 11, 0, 0, TAU); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.3, r = R * ice; g.moveTo(cos(a) * r * 0.16, 2 + sin(a) * 2); g.lineTo(cos(a + 0.12) * r * 0.55, 2 + sin(a + 0.12) * 6); g.lineTo(cos(a) * r * 0.94, 2 + sin(a) * 10); } g.stroke(); g.globalAlpha = A;
    const c = pic("veil", 270, 92, 1, () => {}), v = c.getContext("2d"); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = "source-over"; v.clearRect(0, 0, 270, 92); v.setTransform(0.25, 0, 0, 0.25, 135, 90); v.globalCompositeOperation = "lighter"; /* 帘子先画在四分之一大的小图上，再放大贴一次：本来就是一片糊的光，看不出来，快好几倍 */
    for (let i = -26; i <= 26; i++) { const u = i / 26, n = 0.5 + 0.5 * sin(i * 0.62 + t * 2.4), m = 0.5 + 0.5 * sin(i * 1.43 - t * 3.3 + 1); pillar(v, u * X + sin(t * 1.7 + i * 0.5) * 8, 0, 50, (190 + 150 * n) * (1 - 0.3 * abs(u)) * min(1, 0.25 + t / 0.22), (0.34 + 0.6 * m) * (1 - 0.5 * u * u) * fade); } g.globalCompositeOperation = "lighter"; g.drawImage(c, -540, -356, 1080, 368); g.globalCompositeOperation = "source-over"; return; }
  const k = min(1, t / 0.55), e = 1 - k, r = R * out(k); if (e > 0) { g.translate(0, -45); g.globalAlpha = A * min(1, e * 1.8); g.strokeStyle = AUR[1]; g.lineWidth = 9 * e + 1; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.strokeStyle = "#ffffff"; g.lineWidth = 3.4 * e + 0.6; g.beginPath(); g.arc(0, 0, r + 2, 0, TAU); g.stroke(); const L = [[], [], []]; for (let i = 0; i < 27; i++) { const a = i * TAU / 27 + q.s, s = (7 + 9 * rnd(i, 2)) * (0.45 + 0.55 * e) * min(1, 0.3 + r / 110), d = r + 5; L[i % 3].push([at(...at(0, 0, a, d), a, s * 1.5), at(...at(0, 0, a, d), a + PI / 2, s * 0.42), at(...at(0, 0, a, d), a + PI, s * 0.7), at(...at(0, 0, a, d), a - PI / 2, s * 0.42)]); } polys(g, "#ffffff", L[0]); polys(g, ICE, L[1]); polys(g, AUR[1], L[2]); }
}
/* 被封住的人：头上一块冰封印，脚冻在地上。w 人多宽 */
const drawSeal = (g) => { g.translate(20, 23); const H = []; for (let i = 0; i < 6; i++) H.push(at(0, 0, i * TAU / 6 - PI / 2, 16)); g.shadowColor = AUR[1]; g.shadowBlur = 16; poly(g, "#bfeaff", H); g.shadowBlur = 0; poly(g, "#ffffff", [H[5], H[0], [0, 0]]); poly(g, "#e2f6ff", [H[0], H[1], [0, 0]]); poly(g, "#8fd6fb", [H[1], H[2], [0, 0]]); poly(g, "#63b9ea", [H[2], H[3], [0, 0]]); poly(g, "#86cdf6", [H[3], H[4], [0, 0]]); poly(g, "#cdeeff", [H[4], H[5], [0, 0]]); g.strokeStyle = "#ffffff"; g.lineWidth = 1.6; g.beginPath(); H.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.stroke(); g.strokeStyle = "#24508a"; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.moveTo(-5, -5); g.lineTo(5, 5); g.stroke(); };
const drawFrozen = (g) => { g.translate(32, 23); g.fillStyle = "rgba(170,228,255,0.85)"; g.beginPath(); g.moveTo(-29, 1); g.quadraticCurveTo(-24, -9, -12, -8); g.quadraticCurveTo(0, -14, 12, -8); g.quadraticCurveTo(24, -9, 29, 1); g.fill(); spikes(g, [[-23, 1, 11, 7, -0.5], [23, 1, 12, 7, 0.5], [-12, 1, 18, 8, -0.24], [13, 1, 16, 8, 0.26]]); };
/* 照屏幕像素大小存成图，原样贴上去，不缩放：几十只怪一起被封也不慢。(x, y) 图的正中间 */
function stamp(g, key, w, h, k, draw, x, y) { const m = g.getTransform(), z = max(0.5, Math.round(abs(m.d) * k * 8) / 8), c = pic(key + z, w, h, z, draw), X = m.a * x + m.e, Y = m.d * y + m.f; g.save(); g.setTransform(1, 0, 0, 1, Math.round(X - c.width / 2), Math.round(Y - c.height / 2)); g.drawImage(c, 0, 0); g.restore(); }
export function sealMark(g, x, y, left, t, fx, fy, w = 34) { /* fx, fy 脚在哪（飞着的 fy 不给）；left 还剩几秒（6 → 0） */
  const age = 6 - left, A = g.globalAlpha; if (left < 0.8) g.globalAlpha = A * (0.55 + 0.45 * sin(t * 22)); const bob = sin(t * 3 + x * 0.02) * 1.6;
  if (age < 0.24) { const z = 2 - out(max(0, age) / 0.24); glow(g, AUR[1], x, y, 24 * (1 - age / 0.24) + 6, 1 - age / 0.24); g.drawImage(pic("sealBig", 40, 46, 2.6, drawSeal), x - 13 * z, y - 15 * z, 26 * z, 30 * z); } else stamp(g, "seal", 40, 46, 0.65, drawSeal, x, y + bob);
  if (fy != null) { const s = w > 60 ? 1.8 : w > 44 ? 1.3 : 0.95; stamp(g, "frozen", 64, 26, s, drawFrozen, fx, fy + 3 - 10 * s); } g.globalAlpha = A;
}

/* ---------- 悬停蓄力：脚下一块浮冰，身边一圈光帘；前面一排冰箭头指着要放的方向；身边十二颗冰晶，灭完就自动放 ---------- */
function hoverFx(g, x, y, [dx, dy], left, an) {
  g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + an * 1.4; pillar(g, x + cos(a) * 36, y + 6 + sin(a) * 9, 20, 74 + 26 * sin(an * 5 + i * 1.7), 0.42 + 0.3 * sin(an * 4 + i)); } g.restore(); floe(g, x, y + 5 + sin(an * 5) * 1.4, 32);
  const a = Math.atan2(dy, dx), L = [[], []]; for (let i = 0; i < 6; i++) { const p = (i + (an * 2.4) % 1) / 6, c = at(x, y - 50, a, 36 + 140 * p), s = 9 * sin(PI * clamp(p * 0.9 + 0.1, 0, 1)) + 1; L[i % 2].push([at(...c, a, s * 1.2), at(...c, a + 2.4, s), at(...c, a + PI, s * 0.25), at(...c, a - 2.4, s)]); } polys(g, "#ffffff", L[0]); polys(g, AUR[0], L[1]);
  const D = [[], []]; for (let i = 0; i < 12; i++) { const on = i / 12 < left, c = at(x, y - 48, i * TAU / 12 - PI / 2, 42), s = on ? 4.4 : 1.6; D[on ? 0 : 1].push([[c[0], c[1] - s * 1.4], [c[0] + s * 0.8, c[1]], [c[0], c[1] + s * 1.4], [c[0] - s * 0.8, c[1]]]); } polys(g, PALE, D[0]); polys(g, "rgba(169,226,255,0.45)", D[1]);
}
/* 存着一记破魔斩：脚下转着六颗冰晶，冒着矮矮的光柱（代替金圈） */
function readyFx(g, x, y, an) { g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + an * 0.9; pillar(g, x + cos(a) * 26, y + 3 + sin(a) * 6, 16, 32 + 18 * sin(an * 6 + i * 2), 0.6 + 0.3 * sin(an * 5 + i)); } g.restore(); const L = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + an * 3.2, X = x + cos(a) * 31, Y = y + 1 + sin(a) * 8, s = 3.4 + 1.2 * sin(a); L.push([[X, Y - s * 1.6], [X + s * 0.8, Y], [X, Y + s * 1.1], [X - s * 0.8, Y]]); } polys(g, PALE, L); }

const DRAW = { hit: hitFx, floe: floeFx, hop: hopFx, frost: frostFx, slam: slamFx, sky: skyFx };
const LOW = new Set(["sky", "slam", "frost", "floe", "hop"]), HIGH = ["slam", "sky", "hit"]; /* 画在人后面的、人前面的（slam、sky 前后各画一半） */
let seen = -1e9;
/* 被破魔的人，封印要不要画成冰的：封的人穿没穿「极光」；录像里不知道是谁封的，就看场上有没有穿的 */
export const sealOn = (t) => (t._sealBy ? !!t._sealBy._aur : performance.now() - seen < 400);
/* 溅出来的小点什么颜色 */
export const glowOf = (o, col) => (o._wick ? ["#fff3c4", "#ffc65a", "#ffa62e", "#ff6a26"][Math.floor(Math.random() * 4) % 4] : o._lamb ? ["#ffffff", "#fff5e2", "#ffd98a", "#e2564a"][Math.floor(Math.random() * 4) % 4] : o._deer ? ["#ffffff", "#fff0cf", "#ffd277", "#ee6a5c"][Math.floor(Math.random() * 4) % 4] : o._aur ? [PALE, AUR[0], AUR[1], AUR[2]][Math.floor(Math.random() * 4) % 4] : col);

function tick(o, R) {
  let a = o.aurora; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) a = o.aurora = { fx: [], veil: [], ice: [], n: 0, an: o.anim, st: o.st, ult: o.ultAt, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, walk: 0 }; /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1), say = (k) => (o.fx ? sfx.from(o) : sfx).ice(k), add = (k, T, q) => a.fx.push({ k, T, t: 0, x: o.x, y: o.y, s: a.n++ % 7, ...q }); a.an = o.anim; for (const L of [a.fx, a.veil, a.ice]) for (const q of L) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T); a.veil = a.veil.filter((q) => q.t < 0.7); a.ice = a.ice.filter((q) => q.t < 1.1);
  const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy); if ((o.st === "dodge" || (o.st === "attack" && o.move === "dash")) && d > 0.5 && d < 150) for (let i = 1, n = max(1, Math.round(d / 9)); i <= n; i++) a.veil.push({ x: a.x + dx * i / n, y: a.y + dy * i / n, t: 0, s: a.n++ }); /* 闪过去的路上，九像素挂一根光柱 */
  if (a.veil.length > 70) a.veil.splice(0, a.veil.length - 70); if (o.st !== a.st) { if (a.st === "plunge" && o.ground) { add("slam", 0.72, { R: R.slam }); say("slam"); } a.st = o.st; }
  if (o.ultAt !== a.ult) { const nu = o.ultAt != null && (a.ult == null || abs(o.ultAt - a.ult) > 0.25) && o.anim - o.ultAt < 0.3; a.ult = o.ultAt; if (nu) { /* 录像、联机里 ultAt 每次收到都差一点点：差得远才算又放了一次 */
    const flat = (d) => abs(R.floor(o.x + d, o.y) - o.y) < 20, air = !o.ground || !(o.belt || (flat(-110) && flat(110))); a.fx = a.fx.filter((q) => q.k !== "sky"); add("sky", air ? BURST_T : 1.9, { R: R.ult, air }); if (air) say("fan"); } } /* 同时只留一次的。air：在空中放的；站在窄屋顶、小平台上也算，脚下那点地方铺不下冰面 */
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("floe", 0.46); say("floe"); } else if (o.ground !== a.ground && o.st !== "land" && o.st !== "dodge") add("hop", 0.36); a.jumps = j; a.ground = o.ground;
  if (o.ground && d < 40 && (o.st === "run" || o.st === "idle" || o.st === "dodge")) { a.walk += trod(o, a, dx); if (a.walk > 13) { a.walk = 0; a.ice.push({ x: o.x, y: o.y, t: 0, s: a.n++ }); if (a.ice.length > 34) a.ice.shift(); } }
  const W = R.waves || []; for (const w of W) { if (w.arrow || w.orb || w.blade || abs(w.dy || 0) > 0.3) continue; const y = R.floor(w.x, w.y); if (y - w.y > 95 || y < w.y || a.fx.some((q) => q.k === "frost" && abs(q.x - w.x) < 32 && abs(q.y - y) < 6 && q.t < 0.35)) continue; add("frost", 0.85, { x: w.x, y, v: a.n % 3, big: 0.85 + 0.35 * rnd(a.n, 5) }); } /* 剑气贴着地飞：一路长出冰碴 */
  a.x = o.x; a.y = o.y; return a;
}
const show = (g, q, cam, front) => { g.save(); DRAW[q.k](g, cam ? { ...q, x: q.x - cam } : q, clamp(q.t / q.T, 0, 1), front); g.restore(); };
/* 大招的极光帘子：在怪、对手都没画的时候先画，当背景，不挡人 */
export function auroraBack(g, o, cam) { const a = o.aurora; if (a) for (const q of a.fx) if (q.k === "sky") show(g, q, cam); }
/* 人画之前。R = { slam 下砸打多远, ult 破魔震多远, waves 飞着的剑气, floor(x, y) 那里的地面多高, dir() 悬停时指着哪, hover 悬停最多几秒 } */
export function auroraUnder(g, o, cam, R) {
  seen = performance.now(); const a = tick(o, R), x = o.x - cam;
  g.save(); for (const q of a.ice) { g.globalAlpha = 0.9 * (1 - q.t / 1.1); g.drawImage(stripPic(), q.x - cam - 20, q.y - 3, 40, 9); } g.restore();
  if (a.veil.length) { g.save(); g.globalCompositeOperation = "lighter"; for (const q of a.veil) { const k = q.t / 0.7; pillar(g, q.x - cam + sin(q.s * 0.9 + q.t * 9) * 5 * k, q.y + 2, 30, (92 + 36 * sin(q.s * 0.55)) * (1 + 0.25 * k), 1.15 * (1 - k) * (0.66 + 0.34 * sin(q.s * 1.3 + q.t * 20))); } g.restore(); }
  for (const q of a.fx) if (q.k !== "sky" && LOW.has(q.k)) show(g, q, cam);
  if (o.st === "plunge") { g.save(); g.globalCompositeOperation = "lighter"; for (const [i, h] of [[-1, 120], [0, 190], [1, 140]]) pillar(g, x + i * 11, o.y - 14, 34, h, 0.8); g.restore(); }
  if (o.hReady > 0 && o.hp > 0 && o.st !== "hover") readyFx(g, x, o.y, o.anim); if (o.st === "hover" && o.hp > 0) hoverFx(g, x, o.y, R.dir ? R.dir() : [o.face || 1, 0], 1 - clamp((o.t || 0) / (R.hover || 3), 0, 1), o.anim);
}
/* 人画完以后 */
export function auroraOver(g, o, cam) { const a = o.aurora; if (a) for (const k of HIGH) for (const q of a.fx) if (q.k === k) show(g, q, cam, true); }
