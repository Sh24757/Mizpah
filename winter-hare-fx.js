/* 「雪兔」（闲材的冬天皮肤，2026-12-28）的整套特效。只管画，不改判定。衣服、胡萝卜刀在 winter-hare.js。
   每画一帧，人画之前叫 hareUnder，画完叫 hareOver。遁地、钻出来、放大招、闪避、跑、跳，都是看她的状态自己认出来的，判定那边什么都不用加（录像里也就自动有）；
   只有「打中」要在打中的地方叫一声 hareHit。东西记在 o.hare 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { trod } from "./belt-step.js?v=1798858842"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798858842";
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, min = Math.min, clamp = (v, a, b) => Math.max(a, min(b, v)), out = (k) => 1 - (1 - k) * (1 - k), rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const ICE = "#bcd8f7", SNOW = "#ffffff", PINK = "#f3a9b4";
/* 三个颜色：near 近耳朵（边、面、里），far 远耳朵，leap 闪避留下的兔子，fire 烟花兔子的轮廓 */
export const HUE = {
  white: { near: ["#c9d4ea", "#fdfcff", PINK], far: ["#9fb1d4", "#dfe8f7"], leap: ["#ffffff", "#dceafb"], fire: ["#ffd45e", "#fff0c4"] },
  blue: { near: ["#7ea4d4", "#b4d3f4", "#fbe3e8"], far: ["#6a8fc0", "#94b9e2"], leap: ["#e2f0ff", "#a9cdf5"], fire: ["#6fc4ff", "#d8f1ff"] },
  orange: { near: ["#d98440", "#fbbd7c", "#fff0dc"], far: ["#c07236", "#eda562"], leap: ["#fff0dc", "#ffcf9a"], fire: ["#ff9a3c", "#ffe0a0"] } };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
const oval = (g, c, x, y, a, b, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
/* 一堆同色的圆，一次画完 */
const dots = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of L) if (r > 0.2) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); };
const path = (() => { const m = new Map(); return (d) => { let p = m.get(d); if (!p) m.set(d, p = new Path2D(d)); return p; }; })();

/* ---------- 画一次存成图的几样：一点火星、一团暖光、兔子灯。点得再多也不慢 ---------- */
const pics = new Map();
function pic(key, size, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size / 2); pics.set(key, c); } return c; }
const disc = (g, r, stops) => { const q = g.createRadialGradient(r, r, 0, r, r, r); for (const [t, c] of stops) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); };
const spark = (g, col, x, y, r, a = 1) => { if (a <= 0 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic(col, 48, (c, h) => disc(c, h, [[0, "#ffffff"], [0.24, col], [0.5, col + "55"], [1, col + "00"]])), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
const haze = (g, x, y, rx, ry, a) => { if (a <= 0) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("haze", 128, (c, h) => disc(c, h, [[0, "rgba(255,206,130,0.85)"], [0.4, "rgba(255,150,72,0.5)"], [1, "rgba(255,120,50,0)"]])), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = A; };
const lampPic = () => pic("lamp", 144, (g) => {
  g.translate(72, 80); g.scale(3, 3); g.lineCap = g.lineJoin = "round"; const halo = g.createRadialGradient(0, 0, 3, 0, 0, 20); halo.addColorStop(0, "rgba(255,176,92,0.66)"); halo.addColorStop(0.5, "rgba(255,150,72,0.24)"); halo.addColorStop(1, "rgba(255,140,60,0)"); g.fillStyle = halo; g.fillRect(-24, -26, 48, 50);
  for (const [a, x] of [[-0.34, -3], [0.3, 2.6]]) { g.save(); g.translate(x, -6); g.rotate(a); oval(g, "#b8542a", 0, -6.6, 3, 7.4); oval(g, "#fff1dc", 0, -6.6, 2.3, 6.6); oval(g, "#ffb27a", 0, -6, 1.1, 4.4); g.restore(); }
  oval(g, "#b8542a", 0, 0, 9.2, 8.2); const b = g.createRadialGradient(0, 1.6, 0.6, 0, 0, 9); b.addColorStop(0, "#fffbe4"); b.addColorStop(0.4, "#ffd98a"); b.addColorStop(1, "#ff9a4e"); oval(g, b, 0, 0, 8.3, 7.3);
  g.strokeStyle = "rgba(190,84,34,0.5)"; g.lineWidth = 0.7; g.beginPath(); g.ellipse(0, 0, 3.4, 7.3, 0, 0, TAU); g.moveTo(-8, 0); g.quadraticCurveTo(0, 2, 8, 0); g.stroke(); /* 灯笼的骨架 */
  for (const x of [-3, 3]) dot(g, "#5a2414", x, -0.6, 1.15); g.fillStyle = "#e8604a"; g.beginPath(); g.moveTo(-1, 1.6); g.lineTo(1, 1.6); g.lineTo(0, 2.8); g.fill();
  g.strokeStyle = "#e8604a"; g.lineWidth = 1.1; g.beginPath(); for (const x of [-1.5, 0, 1.5]) { g.moveTo(x, 8); g.lineTo(x * 1.2, 12.4); } g.stroke(); g.fillRect(-2.4, 7, 4.8, 1.6); /* 底下的穗子 */
});
/* 兔子灯：(x,y) 是灯肚子中间，r 肚子多大 */
export function drawLamp(g, x, y, r, tilt = 0, a = 1) { if (a <= 0) return; const s = r / 8.3; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(tilt); g.drawImage(lampPic(), -24 * s, -80 / 3 * s, 48 * s, 48 * s); g.restore(); }
/* 点在敌人头上的那一排（代替蜡烛）：x0 第一盏在哪，一根绳子串着，满 5 盏一起抖。
   几十只怪头上一共能有一百多盏，所以整串提前画好（几盏 × 晃到哪 4 张），大小照屏幕的像素来，贴上去不用再缩放 */
export function lampRow(g, n, x0, y, t, gap = 11, r = 4.4) {
  n = min(5, n); const m = g.getTransform(), z = Math.max(0.5, Math.round(Math.abs(m.d) * 8) / 8), f = Math.floor(t * 5 + x0 * 0.013) & 3, pad = r * 2.4, w = Math.ceil(((n - 1) * gap + pad * 2) * z), h = Math.ceil(r * 7.4 * z), up = r * 4.1;
  const c = pic(["row", n, f, z, gap, r].join(), 1, (g0) => { const c = g0.canvas; c.width = w; c.height = h; const q = c.getContext("2d"), a = (i) => f * TAU / 4 + i * 0.9; q.scale(z, z); q.translate(pad, up); q.strokeStyle = "rgba(255,226,180,0.7)"; q.lineWidth = 1; q.beginPath(); q.moveTo(-5, -r * 3); q.quadraticCurveTo((n - 1) * gap / 2, -r * 1.6, (n - 1) * gap + 5, -r * 3); q.stroke(); for (let i = 0; i < n; i++) drawLamp(q, i * gap, sin(a(i)) * 1.1, r * (n > 4 ? 1.1 : 1), sin(a(i) + 1) * 0.13); });
  const X = m.a * (x0 - pad) + m.e, Y = m.d * (y - up + (n > 4 ? sin(t * 28) * 1.2 : 0)) + m.f; g.save(); g.setTransform(1, 0, 0, 1, Math.round(X), Math.round(Y)); g.drawImage(c, 0, 0); g.restore();
}

/* ---------- 兔耳朵：从 (x,y) 长出去，a 耳根朝哪，bend 耳尖比耳根多弯多少，fold 从几成的地方开始弯 ---------- */
export function hareEar(g, x, y, a, bend, len, w, back, fold = 0, hue = "white") {
  const [c0, c1, inner] = (HUE[hue] || HUE.white)[back ? "far" : "near"];
  const N = 10, C = []; let px = x, py = y; for (let i = 0; i <= N; i++) { const t = i / N, f = clamp((t - fold) / (1 - fold), 0, 1), q = a + bend * (fold ? min(1, f * 1.7) : t * t); C.push([px, py, q, w * min(1, 0.56 + 1.7 * t) * Math.sqrt(1 - Math.pow(t, 4) * 0.94)]); px += cos(q) * len / N; py += sin(q) * len / N; }
  const shape = (k, from = 0, to = N) => { const P = []; for (let i = from; i <= to; i++) { const [X, Y, q, h] = C[i]; P.push([X - sin(q) * h * k, Y + cos(q) * h * k]); } for (let i = to; i >= from; i--) { const [X, Y, q, h] = C[i]; P.push([X + sin(q) * h * k, Y - cos(q) * h * k]); } g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.quadraticCurveTo(P[i - 1][0], P[i - 1][1], (P[i - 1][0] + P[i][0]) / 2, (P[i - 1][1] + P[i][1]) / 2); g.closePath(); g.fill(); };
  g.fillStyle = c0; shape(0.63); g.save(); g.translate(back ? 0.4 : 0.7, -0.5); g.fillStyle = c1; shape(0.52); if (inner) { g.fillStyle = inner; shape(0.26, 1, N - 1); } g.restore();
}

/* ---------- 出刀（strikes.js 叫）：前一把扬起一道雪浪，后一把是一道灯火 ----------
   O 刀尖走过的路（尾巴在前），I 靠手的那一边，a 多浓，k 还剩几成 */
export function snowArc(g, O, I, a, k) {
  const n = min(O.length, I.length) - 1; g.save(); for (let i = 1; i <= n; i++) { /* 外沿一团一团的雪，散的时候往外滚、往下掉 */
    const t = i / n, dx = O[i][0] - I[i][0], dy = O[i][1] - I[i][1], l = Math.hypot(dx, dy) || 1, d = (1 - k) * 20 * rnd(i, 5) + (rnd(i, 2) - 0.35) * 5; g.globalAlpha = a * min(1, 0.35 + t); dot(g, i % 3 ? SNOW : ICE, O[i][0] + dx / l * d, min(O[i][1] + dy / l * d + (1 - k) * (1 - k) * 16, 0), (1.3 + 4.6 * t * (0.45 + 0.55 * rnd(i, 3))) * (0.45 + 0.55 * k));
  }
  for (let i = 0; i < 9; i++) { const j = Math.round(n * (0.25 + 0.75 * rnd(i, 7))), p = O[j], q = I[j], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, d = 7 + 16 * rnd(i, 8) + (1 - k) * 22; g.globalAlpha = a * 0.9; dot(g, i % 2 ? SNOW : ICE, p[0] + (p[0] - q[0]) / l * d, min(p[1] + (p[1] - q[1]) / l * d, -1), 1.5 * (0.5 + 0.5 * k)); } g.restore();
}
export function emberArc(g, O, a, k) { const n = O.length - 1; for (let i = 2; i <= n; i += 2) { const t = i / n; spark(g, i % 4 ? "#ffb04a" : "#ff7a3c", O[i][0] + (rnd(i, 1) - 0.5) * 9, O[i][1] + (rnd(i, 2) - 0.5) * 9 - (1 - k) * 14 * rnd(i, 3), (2.4 + 5 * t) * (0.5 + 0.5 * k), a * (0.3 + 0.7 * t)); } }

/* ---------- 打中：一团雪糊上去，溅几点火星，再盖一个兔爪印 ---------- */
const pawPic = () => pic("paw", 96, (g) => {
  g.translate(48, 50); g.scale(3, 3); g.fillStyle = "#8fa9cf"; g.fill(path("M0 11Q-10.6 11 -10 3Q-14 -1 -11.4 -6.4Q-9 -10.4 -6 -9.4Q-4 -13.6 0 -13.6Q4 -13.6 6 -9.4Q9 -10.4 11.4 -6.4Q14 -1 10 3Q10.6 11 0 11Z")); g.fillStyle = SNOW; g.fill(path("M0 9.5Q-9.5 9.5 -9 2.5Q-12.5 -1 -10 -5.5Q-8 -9 -5 -8Q-3.5 -12 0 -12Q3.5 -12 5 -8Q8 -9 10 -5.5Q12.5 -1 9 2.5Q9.5 9.5 0 9.5Z"));
  g.fillStyle = "#ff8fa3"; g.fill(path("M0 6.8Q-5.8 7.2 -5.8 3Q-4.4 -1.4 0 -1.4Q4.4 -1.4 5.8 3Q5.8 7.2 0 6.8Z")); for (const [x, y, q] of [[-6.7, -3.4, -0.4], [0, -7, 0], [6.7, -3.4, 0.4]]) oval(g, "#ff8fa3", x, y, 2.1, 2.7, q);
});
function paw(g, r, rot, a) { const s = r / 10; g.save(); g.globalAlpha *= a; g.rotate(rot); g.drawImage(pawPic(), -16 * s, -50 / 3 * s, 32 * s, 32 * s); g.restore(); }
function hitFx(g, q, k) {
  const e = 1 - k, u = out(k), b = q.big, s = q.s; g.translate(q.x, q.y); const A = g.globalAlpha; g.globalAlpha = A * min(1, e * 1.7);
  const L = [[], []]; for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + s, d = (6 + 21 * u * (0.75 + 0.5 * rnd(i, s))) * b; L[i % 3 ? 0 : 1].push([cos(a) * d, sin(a) * d * 0.92 + 18 * k * k, (5.6 * e + 0.8) * b * (0.65 + 0.6 * rnd(i, s + 2))]); } dots(g, ICE, L[1]); dots(g, SNOW, L[0]);
  g.globalAlpha = A; const m = q.few ? 2 : 6; for (let i = 0; i < m; i++) { const a = s * 2 + i * TAU / m, d = (12 + 34 * u) * b; spark(g, i % 2 ? "#ffb04a" : "#ff7a3c", cos(a) * d, sin(a) * d - 10 * u, 8 * e * b, e * 1.6); }
  paw(g, 9.6 * b * (k < 0.16 ? 1.6 - 0.6 * out(k / 0.16) : 1), (rnd(s, 9) - 0.5) * 0.8, k < 0.1 ? k / 0.1 : k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45);
}
export function hareHit(o, x, y, big = 1) { const h = o.hare; if (!h || !o._hare) return; h.fx.push({ k: "hit", x: x + (rnd(h.n, 1) - 0.5) * 12, y: y + (rnd(h.n, 2) - 0.5) * 14, t: 0, T: 0.4, big, s: h.n++ % 7 }); let c = 0; for (const q of h.fx) if (q.k === "hit") c++; h.fx[h.fx.length - 1].few = c > 5; /* 一刀扫到一堆：火星少画几点 */ if (c > 12) h.fx.splice(h.fx.findIndex((q) => q.k === "hit"), 1); sfx.paw(big > 1); }

/* ---------- 遁地、钻出来 ---------- */
/* 抛起来的雪团：t 秒以后在哪 */
function clods(g, n, t, s, wide, high) { const L = [[], []]; for (let i = 0; i < n; i++) L[i % 3 ? 0 : 1].push([(rnd(i, s) - 0.5) * wide * min(1, t * 2.6), min(0, -5 - (0.45 + 0.55 * rnd(i, s + 1)) * high * t + 520 * t * t), 1.8 + 3.4 * rnd(i, s + 2)]); dots(g, ICE, L[1]); dots(g, SNOW, L[0]); }
function diveFx(g, q, k) { /* 一头扎下去：两边翻起雪浪 */
  const e = 1 - k, u = out(k), h = sin(PI * min(1, 0.1 + k * 1.1)) * 34; g.translate(q.x, q.y); g.globalAlpha *= min(1, e * 2);
  for (const [c, z] of [[ICE, 1.14], ["#f8fbff", 1]]) for (const m of [-1, 1]) { g.fillStyle = c; g.beginPath(); g.moveTo(m * 2, 1); g.quadraticCurveTo(m * (8 + 12 * u) * z, -h * 1.3 * z, m * (26 + 22 * u) * z, -h * z); g.quadraticCurveTo(m * (20 + 20 * u), -h * 0.36, m * (40 + 24 * u) * z, 1); g.fill(); }
  dots(g, "#ffffff", [-1, 1].flatMap((m) => Array.from({ length: 6 }, (_, i) => { const a = i / 5; return [m * (6 + 14 * u + (20 + 14 * u) * a), -h * (0.62 + 0.5 * sin(PI * (0.2 + 0.55 * a))), (3 + 2.6 * rnd(i, q.s)) * (0.5 + 0.5 * e)]; }))); clods(g, 15, q.t, q.s, 130, 250);
}
/* 在雪底下走：一个会拱的雪包，只露两只耳朵，后面翻起雪花。dir 朝哪，run 0～1 多快 */
export function hareMound(g, x, y, an, dir, run, hue) {
  const w = sin(an * 17) * 1.8 * (0.4 + run), tw = sin(an * 5) * 0.07 + sin(an * 23) * 0.06 * run; g.save(); g.translate(x, y); g.scale(dir, 1); g.globalAlpha = Math.max(g.globalAlpha, 0.92); haze(g, 2, -6, 40, 22, 0.5);
  if (run > 0.1) for (let i = 0; i < 10; i++) { const p = (an * 2.3 + i / 10) % 1; dot(g, i % 3 ? `rgba(255,255,255,${((1 - p) * run).toFixed(2)})` : `rgba(188,216,247,${((1 - p) * run).toFixed(2)})`, -20 - 46 * p, -3 - 20 * sin(PI * p) * (0.4 + 0.6 * rnd(i, 3)), 4.8 * (1 - p) + 1); }
  hareEar(g, 8, -8, -PI / 2 + 0.2 - run * 0.26 - tw, -0.15 - run * 0.5, 24, 7.8, true, 0, hue); hareEar(g, -2, -9, -PI / 2 - 0.1 - run * 0.3 + tw, -0.2 - run * 0.55, 28, 8.6, false, 0, hue);
  const half = (c, X, Y, a, b) => { g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, a, b, 0, PI, TAU); g.fill(); }; half("#a9c4e6", 0, 2, 35 + w, 16.4); half("#f6faff", 1, 2, 32 + w, 14.6); dots(g, "#d9e6f7", [[-19, -2.6, 3.4], [-8, -3.4, 2.4], [18, -2.4, 2.8]]); g.restore();
}
function popFx(g, q, k, front) { /* 钻出来：一圈雪从人背后喷起来再落下；脚边推开一圈雪，推到打得到的地方为止 */
  const e = 1 - k, u = out(k), R = q.R, A = g.globalAlpha; g.translate(q.x, q.y); const ring = (up) => { const L = [[], []]; for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + q.s, d = R * (0.3 + 0.7 * u); if (sin(a) < 0 === up) L[i % 3 ? 0 : 1].push([cos(a) * d, sin(a) * d * 0.2, (6.8 * e + 1) * (0.6 + 0.6 * rnd(i, 4))]); } g.globalAlpha = A * min(1, e * 1.6); dots(g, ICE, L[1]); dots(g, SNOW, L[0]); };
  if (front) { ring(false); g.globalAlpha = A * min(1, e * 1.6); clods(g, 12, q.t, q.s, R * 2.4, 300); return; }
  ring(true); g.globalAlpha = A * min(1, e * 2.2); const L = []; for (let i = -6; i <= 6; i++) { const m = Math.abs(i), th = i * 0.072 + (rnd(i, q.s) - 0.5) * 0.09, v = 760 - m * 42 - 90 * rnd(i, q.s + 1); for (let n = 0; n < 14; n++) { const t = q.t - n * 0.011; if (t < 0) break; const y = -cos(th) * v * t + 1500 * t * t; if (y < 3) L.push([i * R * 0.085 + sin(th) * v * t * R / 85 + (rnd(i * 14 + n, 8) - 0.5) * 22 * k, min(y, 0), (9.4 - m * 0.6) * (0.5 + 0.5 * (n / 13)) * (0.25 + 0.75 * e) * (n ? 0.62 + 0.62 * rnd(i * 14 + n, 7) : 1.3)]); } }
  dots(g, ICE, L.map(([x, y, w]) => [x - 1.6, y + 1.6, w + 1.2])); dots(g, "#ffffff", L);
}
/* 扎下去的地方留一只雪堆的小兔子：两片叶子当耳朵，两颗红果子当眼睛，过一会儿化掉 */
function bunnyFx(g, q, k) {
  const a = k > 0.8 ? (1 - k) / 0.2 : 1, up = k < 0.08 ? out(k / 0.08) : 1, m = clamp((k - 0.66) / 0.34, 0, 1); g.translate(q.x, q.y + 1); g.globalAlpha *= a; g.scale(q.f * (1 + 0.4 * m), up * (1 - 0.6 * m));
  for (const [x, r] of [[-2, -0.5], [4, -0.05]]) { g.save(); g.translate(x, -11); g.rotate(r); g.fillStyle = "#4f9a4a"; g.fill(path("M0 0Q-3.6 -5 0 -11Q3.6 -5 0 0Z")); g.strokeStyle = "#8fce6d"; g.lineWidth = 0.8; g.stroke(path("M0 -1L0 -9")); g.restore(); }
  g.fillStyle = "#a9c4e6"; g.beginPath(); g.ellipse(0, 0, 14.4, 13.2, 0, PI, TAU); g.fill(); g.fillStyle = "#fbfdff"; g.beginPath(); g.ellipse(0.8, 0, 12.8, 12, 0, PI, TAU); g.fill(); dot(g, "#d3332f", 7.4, -5.6, 1.5); dot(g, "#d3332f", 2.6, -6.4, 1.4); dot(g, "#ffb3bd", 6, -3.2, 1);
}

/* ---------- 大招：灯全部飞上去炸成烟花，热气一圈推开，头顶炸出一只兔子 ---------- */
const HUES = [["#ffcf5a", "#ff7a3c"], ["#ff6a6a", "#ffd27a"], ["#7fd0ff", "#e8f7ff"], ["#ffb04a", "#fff0a8"], ["#c79bff", "#ffc2dd"]];
function starFx(g, x, y, R, k, C, n, s) { /* 一朵烟花：两种颜色各一圈，线一次画完，尖上是火星 */
  const u = out(min(1, k * 1.5)), fade = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55, dy = 30 * k * k, A = g.globalAlpha, at = (i, z) => { const a = i * TAU / n + s, d = R * (i % 2 ? 0.62 : 1) * (0.85 + 0.2 * rnd(i, s)) * u * z; return [x + cos(a) * d, y + sin(a) * d]; }; if (k < 0.2) spark(g, "#fff0c0", x, y, R * 0.8 * (1 - k * 4), 1);
  g.globalAlpha = A * fade * 0.8; g.lineCap = "round"; g.lineWidth = 2.2 * (1 - k) + 0.3; for (const c of [0, 1]) { g.strokeStyle = C[c]; g.beginPath(); for (let i = c; i < n; i += 2) { const p = at(i, 0.35 + 0.55 * k), q = at(i, 1); g.moveTo(p[0], p[1] + dy * 0.7); g.lineTo(q[0], q[1] + dy); } g.stroke(); } g.globalAlpha = A;
  if (k < 0.8) for (let i = 0; i < n; i++) { const q = at(i, 1); spark(g, C[i % 2], q[0], q[1] + dy, (i % 2 ? 4.6 : 6.2) * (1 - k * 0.5), fade * (k > 0.5 && sin(i * 7 + k * 70) < 0 ? 0.25 : 1)); }
}
function rocketFx(g, q) { /* 一盏灯：先抖一下，拖着火星窜上去，再炸开 */
  const a = q.t - q.d; if (a < 0) { drawLamp(g, q.x, q.y, 5.4, sin(q.t * 60) * 0.35); return; } const k = a / 0.26; if (k >= 1) { starFx(g, q.x + q.dx, q.y - q.h, q.R, min(1, (a - 0.26) / 0.72), HUES[q.c], 12, q.s); return; }
  const at = (z) => [q.x + q.dx * out(z), q.y - q.h * out(z)], p = at(k); for (let i = 1; i < 6; i++) { const b = at(Math.max(0, k - i * 0.08)); spark(g, i % 2 ? "#ffb04a" : "#ff7a3c", b[0] + (rnd(i, q.s) - 0.5) * 4, b[1] + 6, 7 - i, 1 - i / 7); } drawLamp(g, p[0], p[1], 5.6, q.dx * 0.01);
}
/* 兔子头的一圈点：0 金色的轮廓（脸、两只耳朵），1 粉色（耳朵里、鼻子、腮帮子），2 笑眯眯的眼睛 */
const HEAD = (() => { const P = []; for (let i = 0; i < 34; i++) { const a = i * TAU / 34 + PI / 2, x = cos(a) * 1.04, y = sin(a) * 0.86; if (y < -0.6 && Math.abs(x) > 0.12 && Math.abs(x) < 0.66) continue; P.push([x, y, 0]); }
  for (const m of [-1, 1]) { for (let i = 0; i < 24; i++) { const a = i * TAU / 24 - PI / 2, u = cos(a) * 0.26, v = sin(a) * 0.82, r = m * 0.12, x = m * 0.42 + u * cos(r) - v * sin(r), y = -1.42 + u * sin(r) + v * cos(r); if (x * x / 1.08 + y * y / 0.74 > 0.98) P.push([x, y, 0]); } for (let i = 0; i < 5; i++) P.push([m * (0.39 + 0.026 * i), -1.06 - i * 0.2, 1]);
    for (const [x, y] of [[-0.17, 0.04], [-0.09, -0.08], [0, -0.13], [0.09, -0.08], [0.17, 0.04]]) P.push([m * 0.42 + x, y - 0.02, 2]); P.push([m * 0.68, 0.26, 1], [m * 0.8, 0.24, 1]); } P.push([-0.05, 0.16, 1], [0.05, 0.16, 1], [-0.17, 0.33, 2], [0, 0.27, 2], [0.17, 0.33, 2], [-0.09, 0.36, 2], [0.09, 0.36, 2]); return P; })();
function rabbitFx(g, x, y, S, k, s, [f0, f1]) {
  if (k <= 0 || k >= 1) return; const u = out(min(1, k * 3)), fade = k < 0.62 ? 1 : 1 - (k - 0.62) / 0.38, A = g.globalAlpha; if (k < 0.16) spark(g, "#ffd27a", x, y - S * 0.5, S * 2.1 * (1 - k * 6), 1); haze(g, x, y - S * 0.5, S * 2.6, S * 2.9, 0.5 * fade * min(1, k * 8)); g.lineCap = "round";
  if (k < 0.5) { g.globalAlpha = A * 0.5 * (1 - k * 2); g.strokeStyle = "#ffd27a"; g.lineWidth = 1.8; g.beginPath(); for (const [px, py] of HEAD) { const c = -0.5; g.moveTo(x + px * S * u * 0.55, y + (c + (py - c) * u * 0.55) * S); g.lineTo(x + px * S * u, y + (c + (py - c) * u) * S); } g.stroke(); g.globalAlpha = A; }
  HEAD.forEach(([px, py, c], i) => { const c0 = -0.5, tw = k > 0.5 && sin(i * 5.3 + k * 80 + s) < -0.3 ? 0.35 : 1, dr = Math.max(0, k - 0.62); spark(g, c === 1 ? "#ff8fa3" : c === 2 ? "#ffe9c0" : i % 2 ? f0 : f1, x + px * S * u, y + (c0 + (py - c0) * u) * S + dr * dr * 90 * (0.6 + rnd(i, 3)), (c === 2 ? 5.6 : 7.4) * (0.35 + S / 80) * (1 - dr * 0.6), fade * tw); });
}
function boomFx(g, q, _, front) {
  const k = min(1, q.t / 0.6), e = 1 - k, R = q.R, u = out(min(1, k * 1.4)), y = q.y - 42, A = g.globalAlpha;
  if (!front) { haze(g, q.x, y, R * 1.25 * u, R * 1.25 * u, e * 0.95); return; }
  if (e > 0) { g.globalAlpha = A * min(1, e * 1.7); g.strokeStyle = "#ff8a3c"; g.lineWidth = 11 * e + 1; g.beginPath(); g.arc(q.x, y, Math.max(1, R * u - 6), 0, TAU); g.stroke(); g.strokeStyle = "#fff0cc"; g.lineWidth = 4.5 * e + 0.6; g.beginPath(); g.arc(q.x, y, R * u, 0, TAU); g.stroke();
    for (let i = 0; i < 30; i++) { const a = i * TAU / 30 + q.s, d = R * u + 3 + 12 * rnd(i, 2) * k; dot(g, i % 3 ? SNOW : ICE, q.x + cos(a) * d, y + sin(a) * d + 34 * k * k, (5.6 * e + 0.8) * (0.6 + 0.6 * rnd(i, 3))); } g.globalAlpha = A; /* 雪被热气往外推 */
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + 0.3, d = R * u * (0.45 + 0.45 * rnd(i, 6)); spark(g, i % 2 ? "#ffb04a" : "#ff7a3c", q.x + cos(a) * d, y + sin(a) * d * 0.8 - 40 * k, 11 * e, e * 1.5); } }
  const S = clamp((q.y - 126 - q.top) / 3.3, 30, 48 + 3 * q.n); rabbitFx(g, q.x, q.y - 122 - S * 0.86, S, (q.t - 0.36) / 1.35, q.s, HUE[q.hue].fire); /* 小烟花先响，兔子最后炸，停得最久；屏幕矮就画小一点 */
}
/* 果断那 3 秒：身上一层暖光，六点火星绕着转 */
function buffFx(g, x, y, an, a) { for (let i = 0; i < 6; i++) { const b = an * 5 + i * TAU / 6, p = [x + cos(b) * 32, y - 42 + sin(b) * 11 - 22 * cos(an * 2 + i * 2.1)]; spark(g, i % 2 ? "#ffcf5a" : "#ff7a3c", p[0], p[1], 6.5, a); spark(g, "#ffb04a", x + cos(b - 0.22) * 32, p[1] + 1, 4, a * 0.6); } }

/* ---------- 闪避：一路留下几只往前跳的雪兔子；跳起来、落地踩出一小蓬雪；跑过去留一串脚印 ---------- */
function leapFx(g, q, k) { g.translate(q.x, q.y - 30); g.rotate(q.a); g.scale(q.f, 1); g.globalAlpha *= 0.95 * (1 - k); const c = HUE[q.hue].leap[k < 0.3 ? 0 : 1]; oval(g, c, -4, 1, 20, 10.5, -0.14); dot(g, c, 17, -7, 8.6); oval(g, c, 6, -17, 12, 3.7, 0.46); oval(g, c, 3, -13, 12, 3.6, 0.2); oval(g, c, -24, 9, 12, 4, 0.5); oval(g, c, 18, 9, 10, 3.2, -0.5); dot(g, c, -25, -4, 4.6); }
function puffFx(g, q, k) { g.translate(q.x, q.y); g.globalAlpha *= 0.9 * (1 - k); for (let i = 0; i < 7; i++) { const m = i % 2 ? 1 : -1; dot(g, i % 3 ? SNOW : ICE, m * (4 + (10 + 20 * rnd(i, q.s)) * out(k)), -2 - 9 * rnd(i, q.s + 1) * sin(PI * min(1, k + 0.1)), (4.4 * (1 - k) + 0.8) * (0.6 + 0.6 * rnd(i, 4))); } }
function printFx(g, x, y, f, a) { g.fillStyle = `rgba(222,236,255,${a.toFixed(2)})`; g.beginPath(); for (const d of [-1.7, 1.7]) { g.moveTo(x + f * 3 + 4.6, y + d); g.ellipse(x + f * 3, y + d, 4.6, 1.25, 0, 0, TAU); } for (const [dx, d] of [[-5, -0.8], [-8.4, 1]]) { g.moveTo(x + f * dx + 1.7, y + d); g.ellipse(x + f * dx, y + d, 1.7, 1, 0, 0, TAU); } g.fill(); }

const DRAW = { hit: hitFx, dive: diveFx, pop: popFx, bunny: bunnyFx, leap: leapFx, puff: puffFx, rocket: rocketFx, boom: boomFx };
const LOW = new Set(["bunny", "puff", "leap", "pop", "boom"]); /* 画在人后面的（pop、boom 前后各画一半） */
let seen = -1e9;
/* 这个人头上的蜡烛要不要换成兔子灯：点灯的人穿没穿「雪兔」；录像里不知道是谁点的，就看场上有没有穿的 */
export const lampOn = (t) => (t._recBy ? !!t._recBy._hare : performance.now() - seen < 400);
export const soilOf = (o) => (o._hare ? "#e6f0ff" : "#8a6a4a"); /* 遁地翻起来的：雪还是土 */

function tick(g, o, foes, R) {
  let h = o.hare; if (!h || o.anim < h.an - 0.01 || o.anim > h.an + 1) h = o.hare = { fx: [], tr: [], n: 0, an: o.anim, st: o.st, ult: o.ultAt, ground: o.ground, x: o.x, walk: 0, leap: 0 }; /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - h.an, 0, 0.1), add = (k, T, q) => h.fx.push({ k, T, t: 0, x: o.x, y: o.y, f: o.face || 1, s: h.n++ % 7, hue: o._hare, ...q }); h.an = o.anim; for (const q of h.fx) q.t += dt; for (const q of h.tr) q.t += dt; h.fx = h.fx.filter((q) => q.t < q.T); h.tr = h.tr.filter((q) => q.t < 2);
  if (o.st !== h.st) { if (o.st === "burrow") { add("dive", 0.5); add("bunny", 2.6); } else if (o.st === "emerge") add("pop", 0.55, { R: R.pop }); else if (o.st === "dodge") h.leap = 0; h.st = o.st; }
  if (o.ultAt !== h.ult) { const nu = o.ultAt != null && (h.ult == null || Math.abs(o.ultAt - h.ult) > 0.25) && o.anim - o.ultAt < 0.3; h.ult = o.ultAt; if (nu) { /* 录像、联机里 ultAt 每次收到都差一点点：差得远才算又放了一次，不然烟花会叠上二十几层。放大招：每个人头上刚烧掉几盏，就飞上去几盏（一共最多 14 盏） */
    const L = foes.filter((f) => f._lamps > 0 && !f.records), all = L.reduce((n, f) => n + f._lamps, 0), cut = Math.max(1, Math.ceil(all / 14)); let top = 0, i = 0; for (const f of L) { top = Math.max(top, f._lamps); for (let j = 0; j < f._lamps; j += cut) { const n = i++, side = j - (f._lamps - 1) / 2; add("rocket", 1.5, { x: f.x + side * 11, y: f.y - (f.h || 78) - 20, d: 0.04 + 0.05 * (n % 9), dx: (Math.sign(f.x - o.x) || 1) * (18 + 54 * rnd(n, 1)) + side * 12, h: 30 + 74 * rnd(n, 2), R: 28 + 16 * rnd(n, 3), c: n % 5 }); } } const m = g.getTransform(); add("boom", 1.75, { R: R.ult, n: top, top: -m.f / m.d }); } } /* top：屏幕最上面在哪，烟花不画出去 */
  for (const f of foes) f._lamps = f.records || 0;
  if (o.st === "dodge" && (h.leap -= dt) <= 0) { h.leap = 0.075; add("leap", 0.34, { a: clamp(Math.atan2(o.vy || 0, Math.abs(o.vx || 0) || 1), -0.9, 0.6) * (o.face || 1), f: Math.sign(o.vx) || o.face || 1 }); }
  if (o.ground !== h.ground) { h.ground = o.ground; add("puff", 0.34); }
  const dx = Math.abs(o.x - h.x); h.x = o.x; if (o.ground && dx < 40 && (o.st === "run" || o.st === "idle")) { h.walk += trod(o, h, dx); if (h.walk > 30) { h.walk = 0; h.tr.push({ x: o.x - 6 * (o.face || 1), y: o.y, t: 0, f: o.face || 1 }); if (h.tr.length > 24) h.tr.shift(); } }
  return h;
}
const show = (g, q, cam, front) => { g.save(); DRAW[q.k](g, cam ? { ...q, x: q.x - cam } : q, clamp(q.t / q.T, 0, 1), front); g.restore(); };
/* 人画之前。foes 对手们，R = { pop 钻出来打多远, ult 大招多大 } */
export function hareUnder(g, o, cam, foes, R) {
  seen = performance.now(); const h = tick(g, o, foes || [], R); g.save(); for (const q of h.tr) printFx(g, q.x - cam, q.y + 1, q.f, 0.5 * (1 - q.t / 2)); if (o.ground && o.st !== "burrow" && !(o.hp <= 0)) haze(g, o.x - cam, o.y, 46, 10, 0.5); /* 灯照在地上 */
  if (o.decisiveT > 0 && o.hp > 0) haze(g, o.x - cam, o.y - 42, 58, 80, (0.7 + 0.12 * sin(o.anim * 14)) * min(1, o.decisiveT * 3)); g.restore();
  for (const q of h.fx) if (LOW.has(q.k)) show(g, q, cam);
}
/* 人画完以后 */
export function hareOver(g, o, cam) { const h = o.hare; if (!h) return; if (o.decisiveT > 0 && o.hp > 0) buffFx(g, o.x - cam, o.y, o.anim, min(1, o.decisiveT * 3)); for (const k of ["dive", "pop", "boom", "rocket", "hit"]) for (const q of h.fx) if (q.k === k) show(g, q, cam, true); }
