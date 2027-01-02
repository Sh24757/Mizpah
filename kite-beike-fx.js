/* 皮肤「纸鸢」（贝克，2027-01-02）的整套特效和那只燕子风筝。只管画，不改判定。衣服、头发、脸、竹竿在 kite-beike.js，小动作在 kite-beike-moves.js，刀光在 strikes.js 的 KITES。
   想法：守城的人在城头放风筝，让远处的人知道城还在。（这段是给皮肤编的，只写在皮肤介绍里，别写进角色故事、百科、忧灵。）
   一只燕子风筝两个地方待：
     平时：线放出去，飘在背后，画在所有人后面（kiteBack），不挡血条、不挡对手，也不发光，免得人家以为碰到会疼。
     出招：线一收，燕子落到竿头，燕嘴就是枪尖，打到哪看它（画在 kite-beike.js 的 weapon 里）。a.hook 0 放着，1 在竿头。
   看得懂的地方：
     枪尖打中（守桥）：一只金燕子从打中的地方飞出去，「枪尖」两个字还是原来的（beike.js 的 tipStar，q.kite）。
     大招好了：风筝肚子上那盏灯亮了。
     城还在：身后立起一截城头，几只大风筝升上去，一只 = 一秒，到一秒就断一根线飘走，全飘走就是时间到。脚下那一圈跟原来一样：彩色的那段就是枪尖够得着的地方。
     下砸的圈有多大就打多远。倒下：线断了，燕子自己飘远。
   对手那边是紫黑的燕子、银竿（isFoe：看配色认，改贝克的 colors.cloak 时这里要一起改）。
   接法：kiteBack（怪和对手后面）/ kiteUnder（人后面）/ kiteOver（人前面），看状态自己认；要叫一声的只有「打中」kiteHit。
   东西记在 o.kitefx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798869375"; import { kiteMoves, moves0, MOVE_FX } from "./kite-beike-moves.js?v=1798869375"; /* 站着、走路、跑步的小动作 */
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, hyp = Math.hypot, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色：自己的，对手的。每样 [面, 亮, 暗]。jade 布衣，cream 纸，red 朱红，gold 金，scarf 围巾，bam 竹子，ink 燕子的翅膀 */
const MINE = { id: "a", jade: ["#3f9080", "#8ad8b8", "#25574f"], cream: ["#fbf0d6", "#fffcf2", "#d9c49a"], red: ["#e2502f", "#ff9a6c", "#a22c22"], gold: ["#f5bd48", "#ffe9a6", "#ab742a"], scarf: ["#f08a3c", "#ffbe82", "#c8642a"], bam: ["#a9b457", "#e2e59a", "#66752f"], ink: ["#2f4358", "#5f83a0", "#1b2738"], pants: "#4a6f78", boot: "#6b4a30", hair: ["#cf9f57", "#ffe29c", "#8b6230"], line: "#1a1a2c", rim: "#f4e3b8", glow: "#ffb454", string: "#fff3d0" };
const FOE = { id: "b", jade: ["#57468a", "#a892dc", "#33275a"], cream: ["#cbc5dc", "#f3f0fd", "#918aac"], red: ["#d43a90", "#ff8cca", "#861f60"], gold: ["#b4c2dc", "#eff5ff", "#68769a"], scarf: ["#8f5cd8", "#cba8ff", "#5c3696"], bam: ["#7c7a92", "#c8c6da", "#4a4860"], ink: ["#241f3a", "#5d5288", "#141024"], pants: "#3c365a", boot: "#2c2638", hair: ["#40355e", "#9a8ad0", "#231a3a"], line: "#100d1e", rim: "#b9aee6", glow: "#d66ae0", string: "#e6dcff" };
export const isFoe = (C) => !!C && C.cloak !== "#e2d3b0";
export const palOf = (C) => (isFoe(C) ? FOE : MINE);
const WARM = ["#ffc24e", "#fff0b4", "#c47a1c"]; /* 枪尖打中：两边都是金的 */

/* ---------- 画一次存成图的 ---------- */
const pics = new Map(), paths = new Map();
export const P2 = (d) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1, sy = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r * sy, r * 2, r * 2 * sy); g.globalAlpha = A; };
export const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, al, sy = 1, a0 = 0, a1 = TAU) => { if (al <= 0.01 || w <= 0.1) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, al); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, a0, a1); g.stroke(); g.globalAlpha = A; };
const F = (g, c, d) => { g.fillStyle = c; g.fill(P2(d)); }, L = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P2(d)); }, dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

/* ---------- 燕子风筝 ----------
   竹骨纸面的「沙燕」，头朝上，中心 (0, 0)，翅膀半宽 34。肚子上画着不熄都的桥和灯：lit 灯亮了（大招好了、大招里） */
const WING = "M3 -13C13 -25 28 -23 35 -9C29 -8.6 27 -2.4 20.6 -2.6C17 2.6 10 4.6 4 6.4Z", WINGL = "M-3 -13C-13 -25 -28 -23 -35 -9C-29 -8.6 -27 -2.4 -20.6 -2.6C-17 2.6 -10 4.6 -4 6.4Z", TAIL = "M-5.6 4L-16.6 30L-8.4 26.6L0 12L8.4 26.6L16.6 30L5.6 4Z", BODY = "M0 -24C7.6 -23 8.4 -15 7.2 -9C8.6 0 6.4 9 0 14C-6.4 9 -8.6 0 -7.2 -9C-8.4 -15 -7.6 -23 0 -24Z", BEAK = "M-3.6 -22.4L0 -31L3.6 -22.4Z";
export const ALLK = WING + WINGL + TAIL + BODY + BEAK;
const swallowPic = (P, lit, gold) => pic("sw" + P.id + (lit ? 1 : 0) + (gold ? "g" : ""), 84, 72, 4, (g) => {
  g.translate(42, 36); const ink = gold ? [WARM[2], WARM[0], "#8a4c12"] : P.ink, red = gold ? ["#ff9a3c", WARM[1], "#b5561a"] : P.red, cr = P.cream;
  L(g, P.line, 6.4, ALLK); L(g, cr[0], 3.6, ALLK); F(g, ink[0], TAIL + WING + WINGL);
  for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.save(); g.clip(P2(WING)); F(g, ink[1], "M3 -13C13 -25 28 -23 35 -9L36 -13C28 -28 12 -30 2 -16Z"); L(g, red[0], 3.4, "M5 -8C14 -17 24 -16 30 -9"); L(g, gold ? WARM[1] : P.gold[0], 1.7, "M5 -3.6C13 -11.4 20 -11 25.4 -6.4"); g.restore(); for (const [x, y] of [[15.4, -6], [20.6, -5.6], [10.6, -3.4]]) dot(g, cr[1], x, y, 1.35); L(g, red[0], 2.4, "M5.4 11L11.6 23.4"); L(g, gold ? WARM[1] : P.gold[0], 1.2, "M3.2 11.6L8 21.6"); g.restore(); }
  L(g, P.line, 1.4, "M-5.6 4L0 12L5.6 4"); F(g, cr[0], BODY); g.save(); g.clip(P2(BODY)); F(g, ink[0], "M-10 -26H10V-14.6Q0 -9.6 -10 -14.6Z"); F(g, red[0], "M-9 6Q0 11.4 9 6V16H-9Z"); g.restore();
  for (const s of [-1, 1]) { dot(g, "#ffffff", s * 3.3, -17.2, 2.7); dot(g, "#14121e", s * 2.9, -17.6, 1.35); } F(g, gold ? "#ff8a3c" : P.gold[0], BEAK);
  if (lit) { glow(g, "#ffd070", 0, -6.6, 11, 0.95); } F(g, lit ? "#fff2b8" : P.scarf[0], "M0 -12.4Q3.2 -8 0 -4.6Q-3.2 -8 0 -12.4Z"); L(g, P.jade[2], 1.9, "M-5 0.4Q0 -3.4 5 0.4"); L(g, P.jade[2], 1.3, "M-3.2 -0.4V3.4M3.2 -0.4V3.4");
  g.globalAlpha = 0.5; L(g, P.bam[2], 0.9, "M0 -22V13M-30 -12Q0 -20 30 -12"); g.globalAlpha = 1;
});
/* r 翅膀半宽，rot 头朝哪（0 朝上），flap 翅膀收多少（1 张开） */
export function swallow(g, P, x, y, r, { rot = 0, flap = 1, lit = false, a = 1, gold = false } = {}) { if (a <= 0.01 || r < 1) return; const s = r / 34, A = g.globalAlpha; g.save(); g.globalAlpha = A * min(1, a); g.translate(x, y); g.rotate(rot); g.scale(s * flap, s); g.drawImage(swallowPic(P, lit, gold), -42, -36, 84, 72); g.restore(); }

/* 大招天上的那几只，样子都不一样：燕子、菱形、蝴蝶、鹰、八角 */
const SKYK = [
  null,
  { all: "M0 -30L24 0L0 34L-24 0Z", draw(g, P) { F(g, P.red[0], "M0 -30L24 0L0 34L-24 0Z"); F(g, P.gold[0], "M0 -30L24 0L0 0Z"); F(g, P.jade[0], "M0 0L-24 0L0 34Z"); dot(g, P.cream[0], 0, 0, 7); } },
  { all: "M0 -12C10 -34 38 -32 34 -8C32 4 18 6 12 6C24 10 26 28 14 30C6 30 2 18 0 10C-2 18 -6 30 -14 30C-26 28 -24 10 -12 6C-18 6 -32 4 -34 -8C-38 -32 -10 -34 0 -12Z", draw(g, P) { F(g, P.jade[0], this.all); for (const s of [-1, 1]) { dot(g, P.gold[0], s * 20, -13, 7.6); dot(g, P.red[0], s * 20, -13, 4); dot(g, P.cream[0], s * 13, 18, 4.6); } L(g, P.line, 4, "M0 -14V14"); } },
  { all: "M0 -24L8 -14L40 -18L26 -4L18 2L9 6L14 26L0 18L-14 26L-9 6L-18 2L-26 -4L-40 -18L-8 -14Z", draw(g, P) { F(g, P.scarf[0], this.all); F(g, P.scarf[2], "M9 6L18 2L26 -4L40 -18L12 -9ZM-9 6L-18 2L-26 -4L-40 -18L-12 -9Z"); F(g, P.cream[0], "M0 -24L6 -13L0 8L-6 -13Z"); dot(g, P.line, 0, -16, 2); } },
  { all: "M-10 -26H10L26 -10V10L10 26H-10L-26 10V-10Z", draw(g, P) { F(g, P.cream[0], this.all); dot(g, P.red[0], 0, 0, 15); dot(g, P.gold[0], 0, 0, 9); dot(g, P.red[2], 0, 0, 4); L(g, P.jade[0], 3, "M-10 -26H10L26 -10V10L10 26H-10L-26 10V-10Z"); } }];
const skyPic = (P, k) => pic("sky" + P.id + k, 92, 80, 2.5, (g) => { g.translate(46, 40); const K = SKYK[k]; L(g, P.line, 6, K.all); L(g, P.cream[0], 3.4, K.all); K.draw(g, P); });
function flier(g, P, k, x, y, r, rot, a, lit) { if (!k) return swallow(g, P, x, y, r, { rot, a, lit }); const s = r / 34, A = g.globalAlpha; if (a <= 0.01) return; g.save(); g.globalAlpha = A * min(1, a); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.drawImage(skyPic(P, k), -46, -40, 92, 80); g.restore(); }

/* 风筝尾巴：一根飘着的细线，上面打着几个纸结。往 dir 飘 */
export function tail(g, P, x, y, dir, len, an, n = 4, a = 1, w = 1) {
  if (a <= 0.01) return; const L0 = []; for (let i = 0; i <= 8; i++) { const u = i / 8, d = dir + 0.5 * u * sin(an * 5.4 - u * 5); L0.push(i ? [L0[i - 1][0] + cos(d) * len / 8, L0[i - 1][1] + sin(d) * len / 8] : [x, y]); }
  fade(g, a, () => { g.lineCap = g.lineJoin = "round"; for (const [c, z] of [[P.line, 2.2 * w], [P.cream[0], 1.1 * w]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); L0.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
    for (let i = 1; i <= n; i++) { const u = i / n * 8, j = min(7, Math.floor(u - 0.01)), p = L0[j], q = L0[j + 1], k = u - j, X = lerp(p[0], q[0], k), Y = lerp(p[1], q[1], k), b = Math.atan2(q[1] - p[1], q[0] - p[0]), s = (3.5 - 0.3 * i) * w; g.save(); g.translate(X, Y); g.rotate(b); g.fillStyle = P.line; g.fillRect(-s - 0.6, -s - 0.9, (s + 0.6) * 2, (s + 0.9) * 2); g.fillStyle = [P.red[0], P.gold[0], P.jade[0], P.scarf[0]][i % 4]; g.beginPath(); g.moveTo(-s, -s); g.lineTo(s, s); g.lineTo(s, -s); g.lineTo(-s, s); g.fill(); g.restore(); } }); }
/* 风筝线：slack 垂多少 */
export function string(g, P, p, q, slack, a = 0.8, w = 1.1) { if (a <= 0.01) return; fade(g, a, () => { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + slack; for (const [c, z, o] of [[P.line, w + 1.3, 0.45], [P.string, w, 1]]) { const A = g.globalAlpha; g.globalAlpha = A * o; g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(mx, my, q[0], q[1]); g.stroke(); g.globalAlpha = A; } }); }

/* 一条纸带：L0 一串点，头（最后一个）宽，尾巴收尖，w 最宽。亮边、暗边各一道 */
export function streamer(g, P, L0, w, col, a = 1, edge = true) {
  const n = L0.length - 1; if (n < 2 || a <= 0.01) return; const A = [], B = []; for (let i = 0; i <= n; i++) { const p = L0[max(0, i - 1)], q = L0[min(n, i + 1)], l = hyp(q[0] - p[0], q[1] - p[1]) || 1, h = w * 0.5 * (i / n) ** 0.7, nx = -(q[1] - p[1]) / l * h, ny = (q[0] - p[0]) / l * h; A.push([L0[i][0] + nx, L0[i][1] + ny]); B.push([L0[i][0] - nx, L0[i][1] - ny]); }
  const run = (L) => { for (let i = 1; i < L.length - 1; i++) { const p = L[i], q = L[i + 1]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } g.lineTo(L[L.length - 1][0], L[L.length - 1][1]); }; /* 点之间走弧线，不见折角 */
  fade(g, a, () => { g.beginPath(); g.moveTo(A[0][0], A[0][1]); run(A); g.lineTo(B[n][0], B[n][1]); run(B.slice().reverse()); g.closePath(); if (edge) { g.strokeStyle = P.line; g.lineWidth = 2; g.stroke(); } g.fillStyle = col[0]; g.fill(); const M = []; for (let i = Math.ceil(n * 0.25); i <= n; i++) M.push([A[i][0] * 0.7 + B[i][0] * 0.3, A[i][1] * 0.7 + B[i][1] * 0.3]); g.strokeStyle = col[1]; g.lineWidth = max(0.8, w * 0.2); g.beginPath(); g.moveTo(M[0][0], M[0][1]); run(M); g.stroke(); });
}
/* 一小片纸：飞着翻 */
export function scrap(g, P, x, y, s, rot, col, a) { if (a <= 0.01) return; const A = g.globalAlpha, f = cos(rot * 1.7); g.save(); g.globalAlpha = A * min(1, a); g.translate(x, y); g.rotate(rot); g.scale(1, 0.35 + 0.65 * abs(f)); g.fillStyle = P.line; g.fillRect(-s - 0.7, -s * 0.7 - 0.7, s * 2 + 1.4, s * 1.4 + 1.4); g.fillStyle = f > 0 ? col[0] : col[1]; g.fillRect(-s, -s * 0.7, s * 2, s * 1.4); g.restore(); }
const COLS = (P) => [P.red, P.cream, P.gold, P.jade, P.scarf];
function scraps(g, P, x, y, t, n, pow, s, dir = 0, gy = 1e9, r = 3, life = 0.7) { const C = COLS(P); for (let i = 0; i < n; i++) { const T = life * (0.7 + 0.5 * rnd(i, s)), k = t / T; if (k >= 1) continue; const b = -D + (rnd(i, s + 1) - 0.5) * 3 + dir * 0.7, v = pow * (0.5 + 0.7 * rnd(i, s + 2)), e = (1 - Math.exp(-4.2 * t)) / 4.2; scrap(g, P, x + cos(b) * v * e + 7 * sin(t * 7 + i * 2), min(gy - 1, y + sin(b) * v * e + 74 * t * t), r * (0.7 + 0.6 * rnd(i, s + 3)), t * (5 + 4 * rnd(i, s)) * (i % 2 ? 1 : -1) + i, C[(i + s) % 5], min(1, (1 - k) * 2.6)); } }
/* 一道卷起来的风：尾巴上打个卷，像画上去的。f 往哪边吹 */
export function curl(g, P, x, y, len, r, f, k, a, w = 2.6, col = P.cream) { if (a <= 0.01) return; const n = 22, L0 = [], tot = 1.35; for (let i = 0; i <= n; i++) { const u = i / n * tot; if (u > k * tot + 0.001) break; if (u < 1) L0.push([x + f * len * u, y + 2.6 * sin(u * 5)]); else { const b = (u - 1) / 0.35 * 4.4; L0.push([x + f * (len + r * (1 - b * 0.12) * sin(b)), y + 2.6 * sin(5) - r * 0.9 + r * 0.9 * (1 - b * 0.12) * cos(b)]); } } if (L0.length < 3) return; fade(g, a, () => { g.lineCap = g.lineJoin = "round"; for (const [c, z] of [[P.line, w + 1.8], [col[0], w], [col[1], w * 0.4]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); L0.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } }); }

/* ---------- 城还在 ----------
   身后一截城头，几只大风筝；人走到哪，慢半拍跟到哪。全画在所有人后面 */
const WALLP = (() => { let d = "M-118 4V-44"; for (let i = 0; i < 12; i++) { const x = -118 + i * 19.67; d += `H${(x + 1).toFixed(1)}V-55H${(x + 11.5).toFixed(1)}V-44`; } return d + "H118V4Z"; })();
const wallPic = (P) => pic("wall" + P.id, 250, 76, 2, (g) => { g.translate(125, 68); L(g, P.line, 5, WALLP); L(g, P.gold[0], 2, WALLP); const G = g.createLinearGradient(0, -56, 0, 4); G.addColorStop(0, P.id === "a" ? "#56707c" : "#4c4270"); G.addColorStop(1, P.id === "a" ? "#2c3c4e" : "#241e3c"); g.fillStyle = G; g.fill(P2(WALLP)); g.save(); g.clip(P2(WALLP)); g.strokeStyle = "rgba(14,16,30,0.35)"; g.lineWidth = 1.3; for (let r = 0; r < 5; r++) { const y = -36 + r * 9; g.beginPath(); g.moveTo(-120, y); g.lineTo(120, y); for (let i = 0; i < 16; i++) { const x = -124 + i * 16.5 + (r % 2) * 8; g.moveTo(x, y); g.lineTo(x, y + 9); } g.stroke(); } g.restore(); F(g, P.line, "M-16 4V-16A16 16 0 0 1 16 -16V4Z"); F(g, "#ffcf78", "M-12.6 4V-16A12.6 12.6 0 0 1 12.6 -16V4Z"); L(g, P.gold[2], 1.6, "M0 4V-28M-12 -12H12M-12 -3H12"); for (const x of [-96, -58, 58, 96]) { F(g, P.line, `M${x - 5.6} -8V-20A5.6 5.6 0 0 1 ${x + 5.6} -20V-8Z`); F(g, "#ffd88a", `M${x - 3.8} -9.6V-20A3.8 3.8 0 0 1 ${x + 3.8} -20V-9.6Z`); } });
const spot = (i, n) => { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, R = [[0], [-1, 1], [-1, 0, 1]][n - 1]; return [(R ? R[i] * 92 : u * (118 + 9 * max(0, n - 5))) + (n > 3 ? 7 * sin(i * 2.3) : 0), -168 - 38 * (i % 2 ? 0.1 : 1) - 12 * (1 - abs(u))]; };
function skyFx(g, a, P) {
  const s = a.sky; if (!s) return; const t = s.t, gone = s.end != null ? seg(t, s.end, s.end + 0.55) : 0, up = out3(seg(t, 0, 0.3)), x = s.x, gy = s.gy + 2; if (gone >= 1) return;
  glow(g, P.glow, x, gy - 50, 150, 0.34 * up * (1 - gone), 0.62); g.save(); g.globalAlpha *= (1 - gone) * 0.9; g.beginPath(); g.rect(x - 130, gy - 90, 260, 91); g.clip(); g.drawImage(wallPic(P), x - 125, gy - 68 + 74 * (1 - up) + 10 * gone, 250, 76); g.restore();
  for (let i = 0; i < s.n; i++) {
    const T = t - 0.1 - 0.05 * ((i * 2) % s.n), k = pop(seg(T, 0, 0.5)); if (k <= 0) continue; const [X, Y] = spot(i, s.n), cut = s.cut[i], c = cut == null ? 0 : t - cut, e = cut == null ? 1 : 1 - seg(c, 0.25, 0.95); if (e <= 0) continue; const last = cut == null && s.left < 0.9 && i === s.order[0] ? 0.7 + 0.3 * sin(t * 22) : 1;
    const base = [x + X * 0.74, gy - 54], kx = lerp(base[0], x + X + 6 * sin(t * 1.9 + i * 1.7), k) + sign(X || 1) * 90 * c * c + 20 * c, ky = lerp(base[1], gy + Y + 4 * sin(t * 2.7 + i), k) - 60 * c, rot = 0.16 * sin(t * 2.1 + i * 1.3) + X * 0.0016 + 1.4 * c * sign(X || 1);
    if (cut == null) string(g, P, base, [kx, ky + 8], 12 + 4 * sin(t * 3 + i), 0.62 * k, 1); else string(g, P, [kx - 4, ky + 26 + 20 * c], [kx, ky + 8], 5, 0.6 * e, 1); tail(g, P, kx, ky + 15, D + 0.35 * sin(t + i) + (X < 0 ? 0.25 : -0.25), 34, t + i, 3, e * k, 0.9); flier(g, P, i % 5, kx, ky, (s.n > 6 ? 17 : 21) * (0.4 + 0.6 * k), rot, e * last, true); }
}
export const pop = (k) => 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;
/* 脚下那一圈：彩色的一段就是枪尖够得着的地方（r0～r1），外沿是一圈风筝线，挂着小三角旗 */
function reachFx(g, P, x, y, r0, r1, an, k, ry) {
  if (!(k > 0)) return; g.save(); g.translate(x, y + 2); g.globalAlpha *= k; g.save(); g.scale(1, ry); g.strokeStyle = P.gold[0] + "3c"; g.lineWidth = r1 - r0; g.beginPath(); g.arc(0, 0, (r0 + r1) / 2, 0, TAU); g.stroke(); g.restore();
  for (const [c, w] of [[P.line, 4], [P.string, 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, r1, r1 * ry, 0, 0, TAU); g.stroke(); } const C = [P.red, P.gold, P.jade]; for (let i = 0; i < 18; i++) { const b = i / 18 * TAU + an * 0.5, X = cos(b) * r1, Y = sin(b) * r1 * ry; g.fillStyle = P.line; g.beginPath(); g.moveTo(X - 5, Y); g.lineTo(X + 5, Y); g.lineTo(X + 1.4 * sin(an * 6 + i), Y + 8.6); g.fill(); g.fillStyle = C[i % 3][0]; g.beginPath(); g.moveTo(X - 3.6, Y + 0.6); g.lineTo(X + 3.6, Y + 0.6); g.lineTo(X + 1.4 * sin(an * 6 + i), Y + 6.6); g.fill(); } g.restore();
}

/* ---------- 小的 ---------- */
/* 打中：「啪」的一声，纸面绷响。两道翘起来的纸带、一圈碎纸 */
function hitFx(g, q, k, P) {
  const b = q.big, e = 1 - k, C = COLS(P), r = out3(min(1, k * 3)); if (!q.few) glow(g, P.glow, q.x, q.y, 30 * b, 0.55 * e);
  for (let i = 0; i < (q.few ? 2 : 4); i++) { const A0 = q.a + i * TAU / 4 + 0.3 * sin(i * 9), L0 = []; for (let j = 0; j <= 9; j++) { const u = j / 9, d = (9 + 27 * u * r) * b, B = A0 + (i % 2 ? 1 : -1) * 1.1 * u * r; L0.push([q.x + cos(B) * d, q.y + sin(B) * d * 0.9]); } streamer(g, P, L0.reverse(), 6 * b * (1 - 0.6 * k), C[(i + q.s) % 5], 1 - seg(k, 0.45, 1)); }
  if (!q.few) scraps(g, P, q.x, q.y, q.t, b > 1 ? 9 : 6, 230 * b, q.s, q.dir, q.gy, 2.9 * min(1.3, b), 0.5); }
/* 闪避：三道打着卷的风，纸片跟着跑 */
function dashFx(g, q, k, P) { const t = q.t, a = 1 - seg(t, q.end, q.end + 0.3), dx = q.cx - q.x0, l = min(120, abs(dx)), s = sign(dx) || q.f; if (a <= 0 || l < 8) return; const go = seg(l, 0, 60); [[-60, 1, 9, 0], [-38, 0.78, 7, 3], [-15, 0.92, 8, 2]].forEach(([y, m, r, c], i) => curl(g, P, q.cx - s * l * m - s * 8, q.cy + 38 + y, l * m * 0.78, r, s, go, a * 0.95, 3.2 - 0.4 * i, COLS(P)[c === 0 ? 1 : c])); scraps(g, P, q.x0 + s * 10, q.cy, t, 6, 120, q.s, s, 1e9, 2.6, 0.6); }
/* 二段跳：风从脚下往上一托，转一个圈 */
function liftFx(g, q, k, P) { const e = 1 - seg(k, 0.45, 1), y = q.y + 6 + 10 * k; for (let i = 0; i < 3; i++) { const r = (12 + 11 * i) * (0.5 + 0.8 * out(k)), b = -q.t * 15 + i * 2.1; ring(g, P.line, q.x, y + 7 * i, r, 4.2 - i * 0.6, 0.7 * e, 0.28, b, b + 3.9); ring(g, [P.cream, P.gold, P.jade][i][0], q.x, y + 7 * i, r, 2.4 - i * 0.3, e, 0.28, b, b + 3.9); } scraps(g, P, q.x, y, q.t, 5, 110, q.s, 0, 1e9, 2.5, 0.5); }
/* 下砸：圈有多大打多远。纸带从中间甩到边上，边上翘起来 */
function slamFx(g, q, k, P, a, front) { const t = q.t, u = out3(min(1, t / 0.18)), r = q.R * u, e = 1 - seg(t, 0.45, 0.9), y = q.gy + 2, C = COLS(P);
  if (!front) { glow(g, P.glow, q.x, y - 6, 96, 0.6 * (1 - seg(t, 0.05, 0.5)), 0.45); ring(g, P.line, q.x, y, r, 7 * (1 - 0.5 * k), 0.7 * e, 0.1); ring(g, P.string, q.x, y, r, 3.4 * (1 - 0.5 * k), e, 0.1); }
  for (let i = 0; i < 10; i++) { const b = (i + 0.5) / 10 * TAU; if (sin(b) > 0 !== front) continue; const L0 = []; for (let j = 0; j <= 8; j++) { const v = j / 8, d = q.R * u * (0.25 + 0.7 * v), h = 26 * v * v * sin(PI * min(1, t / 0.6)); L0.push([q.x + cos(b) * d, y + sin(b) * d * 0.1 - h]); } streamer(g, P, L0, 8 * (1 - 0.5 * k), C[i % 5], e); } if (front) { scraps(g, P, q.x, y - 8, t, 14, 300, q.s, 0, y, 3.4, 0.85); } }
function landFx(g, q, k, P) { for (const s of [-1, 1]) curl(g, P, q.x + s * 6, q.gy - 2, 15 * out(k) + 5, 4, s, min(1, k * 2.4), 0.75 * (1 - seg(k, 0.4, 1)), 1.8); }
/* 挨打：衣服上崩下来几片纸 */
function torn(g, q, k, P) { scraps(g, P, q.x, q.y, q.t, q.n, 170, q.s, q.dir, q.gy, 3.2, 0.8); }
/* 大招开的那一下：一股风从脚下往上，纸片满天 */
function castFx(g, q, k, P) { const e = 1 - seg(k, 0.4, 1); glow(g, P.gold[0], q.x, q.gy - 50, 110, 0.6 * (1 - seg(k, 0, 0.35))); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, x = q.x + s * (26 + 16 * (i >> 1)), L0 = []; for (let j = 0; j <= 12; j++) { const u = j / 12 * out(min(1, k * 1.6)); L0.push([x + s * 13 * sin(u * 5 + i), q.gy - 4 - (128 + 18 * i) * u]); } streamer(g, P, L0, 7, COLS(P)[i], e); } scraps(g, P, q.x, q.gy - 40, q.t, 18, 420, q.s, 0, q.gy, 3.3, 1.1); }
/* 绑回竿头、放出去的那一下 */
function snapFx(g, q, k, P) { ring(g, P.string, q.x, q.y, 6 + 14 * out(k), 2.4 * (1 - k), 0.8 * (1 - k)); }

const DRAW = { hit: hitFx, dash: dashFx, lift: liftFx, slam: slamFx, land: landFx, torn, cast: castFx, snap: snapFx };
/* 枪尖打中（beike.js 的 tipStar）：一只金燕子迎面张开翅膀，外面一圈金线。这是规则上的记号，两边都是金的 */
export function tipSwallow(g, q) { const k = clamp(q.life / q.max, 0, 1), e = 1 - k, P = MINE, d = q.dir || 1, r = 27 * pop(min(1, e * 2.4 + 0.1)); g.save(); g.globalAlpha = 1; glow(g, WARM[0], q.x, q.y, 46, 0.85 * k); ring(g, WARM[0], q.x, q.y, 12 + 34 * out(e), 4.4 * k, k); ring(g, "#fffbe0", q.x, q.y, 12 + 34 * out(e), 1.6 * k, k); swallow(g, P, q.x + d * 16 * e, q.y - 8 * e, r, { rot: d * (D - 0.35), gold: true, lit: true, flap: 1 - 0.25 * sin(e * 9), a: min(1, k * 2.4) }); g.restore(); }
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; swallowPic(P, 0); swallowPic(P, 1); swallowPic(MINE, 1, 1); wallPic(P); for (let i = 1; i < 5; i++) skyPic(P, i); }

/* 打中了（fighter.js、game.js 叫） */
export function kiteHit(o, x, y, big = 1, dir = 0) { const a = o.kitefx; if (!a || !o._kite) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 16, gy: a.gy, t: 0, T: 0.46, big: big * (a.ult > 0 ? 1.15 : 1), dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 9, few: c > 3 }); if (c > 8) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).kite(big > 1 ? "thump" : "hit"); }

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, floor 脚下地面多高, st() 返回 { ult 城还在还剩几秒, max 一共几秒, grow 竿子长了几成 0～1, r0 r1 脚下那一圈, ry 圈压多扁, near 最近的对手多远 } } */
const HOOK = new Set(["attack", "plunge", "skill"]);
/* 竿头在世界里的哪：按人现在的位置算（画竿子的时候记的是上一帧） */
export const tipAt = (o, a) => (a.tip ? [o.x + a.tip[0] * (o.face || 1), o.y + a.tip[1]] : [o.x - (o.face || 1) * 34, o.y - 104]);
function tick(o, R) {
  const P = palOf(o.C), s = R.st(), f = o.face || 1; let a = o.kitefx;
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.kitefx = { ...moves0(o.anim), fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, gy: o.y, hp: o.hp, ult: 0, sky: null, hook: HOOK.has(o.st) ? 1 : 0, tip: null, tipT: -9, k: { x: o.x - f * (o._shop ? 66 : 62), y: o.y - (o._shop ? 83 : 122), vx: 0, vy: 0, rot: 0 }, high: 0, lost: 0, away: null, P }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; a.s = s; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).kite(k), dx = o.x - a.x, dy = o.y - a.y, jump = abs(dx) > 60, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }; a.gy = gy; if (jump) { a.k.x += dx; a.k.y += dy; }
  a.ready = o.en >= 100 && !(o.sealT > 0) && !down;
  /* 城还在 */
  const ult = down ? 0 : max(0, s.ult || 0); if (ult > 0 && (a.ult <= 0 || ult > a.ult + 0.6)) { const n = clamp(Math.ceil(max(ult, s.max || 5) - 0.05), 1, 9), order = Array.from({ length: n }, (_, i) => i).sort((p, q) => abs(p - (n - 1) / 2) - abs(q - (n - 1) / 2)); a.sky = { t: 0, x: o.x, gy, n, cut: [], order, left: ult }; add("cast", 1.1); say("rise"); }
  if (a.sky) { const k = a.sky; k.t += dt; k.left = ult; if (jump) k.x = o.x; k.x += (o.x - k.x) * (1 - Math.exp(-dt / 0.22)); k.gy += (gy - k.gy) * (1 - Math.exp(-dt / 0.12)); if (k.end == null) { const stay = Math.ceil(ult - 0.001); for (let j = k.n - 1; j >= stay; j--) { const i = k.order[j]; if (k.cut[i] == null) { k.cut[i] = k.t; if (!down) say("cut"); } } if (ult <= 0) k.end = k.t + 0.35; } else if (k.t > k.end + 0.6) a.sky = null; } a.ult = ult; a.grow = s.grow || 0;
  /* 挨打 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.16; add("torn", 0.9, { y: o.y - 48, n: min(9, 3 + Math.round((a.hp - o.hp) / o.max * 40)), dir: -f }); a.k.vx += (rnd(a.n) - 0.5) * 320; a.k.vy -= 130; } a.hp = o.hp;
  if (o.st !== a.st) {
    if (o.st === "dodge") { const d = o.vx ? sign(o.vx) : f; a.dash = add("dash", 1.2, { f: d, end: 9, x0: o.x, cx: o.x, cy: o.y - 38 }); say("dash"); }
    else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.96, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { const T = tipAt(o, a); a.away = { t: 0, x: a.hook > 0.5 ? T[0] : a.k.x, y: a.hook > 0.5 ? T[1] : a.k.y, f, rot: a.k.rot }; add("torn", 0.9, { y: o.y - 50, n: 9, dir: 0 }); say("out"); }
  }
  if (a.away) { a.away.t += dt; if (!down) { a.k.x = a.away.x; a.k.y = o.y - 300; a.k.vx = a.k.vy = 0; a.away = null; } }
  if (a.dash) { const q = a.dash; q.cx = o.x; q.cy = o.y - 38; }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("lift", 0.5); say("lift"); a.k.vy -= 420; } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("land", 0.4); a.jumps = j;
  kiteMoves(o, a, s, dt, down, add, say); if (o.rig) o.rig.kite = a;
  /* 风筝：竿头牵着，弹过去，有点晃 */
  const hooked = !down && HOOK.has(o.st); { const h0 = a.hook; a.hook = clamp(a.hook + (hooked ? dt / 0.05 : -dt / 0.09), 0, 1); if (hooked && h0 <= 0.5 && a.hook > 0.5) say("snap"); if (!hooked && h0 > 0.5 && a.hook <= 0.5) { const T = tipAt(o, a); a.k.x = T[0]; a.k.y = T[1]; a.k.vx = o.vx * 0.4 || 0; a.k.vy = -90; } }
  const run = o.st === "run" && a.go * a.run > 0.5; a.high = clamp(a.high + (run ? dt / 1.7 : -dt / 0.7), 0, 1); const K = a.k, T = tipAt(o, a), h = smooth(a.high), w = o.st === "idle" ? a.fly : null; let tx, ty, kk = 92, cc = 13;
  if (hooked) { tx = T[0]; ty = T[1]; kk = 1500; cc = 70; }
  else if (o.st === "dodge") { const d = a.dash ? a.dash.f : f; tx = o.x + d * 74; ty = o.y - 84; kk = 420; cc = 34; }
  else if (o.ground === false) { tx = T[0] - f * 12; ty = T[1] - 36; kk = 130; cc = 15; }
  else if (o.st === "run") { const l = lerp(38, o._shop ? 46 : 104, h), b = lerp(-0.34, o._shop ? -1.15 : -0.98, h) + 0.1 * sin(a.an * 3.1); tx = T[0] - f * cos(b) * l * (a.back ? -0.4 : 1); ty = T[1] + sin(b) * l + 4 * sin(a.step * 2); }
  else if (w) { tx = o.x + f * w[0]; ty = o.y + w[1]; kk = w[2] || 92; cc = w[3] || 13; }
  else { const l = o._shop ? 0.55 * a.line : a.line; /* 选人、商店的小窗口里线短一点，不然燕子在画外 */ tx = T[0] - f * (0.66 * l + 4 * sin(a.an * 1.3)); ty = T[1] - 0.62 * l + 5 * sin(a.an * 2.1); }
  for (let i = 0, m = dt / 4; i < 4; i++) { K.vx += ((tx - K.x) * kk - K.vx * cc) * m; K.vy += ((ty - K.y) * kk - K.vy * cc) * m; K.vx = clamp(K.vx, -2400, 2400); K.vy = clamp(K.vy, -2400, 2400); K.x += K.vx * m; K.y += K.vy * m; } if (!hooked && !down && o.ground !== false && K.y > gy - 15) { K.y = gy - 15; if (K.vy > 0) K.vy *= -0.3; } /* 别掉到地底下去 */
  if (hyp(K.x - o.x, K.y - o.y) > 420) { K.x = T[0]; K.y = T[1]; K.vx = K.vy = 0; } { const ux = (K.x - T[0]) * 0.014 + K.vx * 0.0026, r = w && w[4] != null ? f * w[4] : clamp(Math.atan2(ux, 0.9), -1.15, 1.15) + 0.1 * sin(a.an * 2.3); K.rot += (r - K.rot) * (1 - Math.exp(-dt / 0.07)); }
  a.ground = o.ground; a.x = o.x; a.y = o.y; if (a.fx.length > 50) a.fx.splice(0, a.fx.length - 50); a.st = o.st; return a;
}

const show = (g, a, q, cam, front) => { g.save(); if (cam) g.translate(-cam, 0); (DRAW[q.k] || MOVE_FX[q.k])(g, q, clamp(q.t / q.T, 0, 1), a.P, a, front); g.restore(); };
const each = (g, a, K, cam, front) => { for (const k of K) for (const q of a.fx) if (q.k === k) show(g, a, q, cam, front); };

/* 怪和对手都没画的时候先画：城头、天上的风筝、放在外面的那只燕子和线 */
export function kiteBack(g, o, cam, R) {
  const a = tick(o, R), P = a.P; g.save(); if (cam) g.translate(-cam, 0); g.lineCap = g.lineJoin = "round"; skyFx(g, a, P);
  if (a.away) { const q = a.away, t = q.t, e = 1 - seg(t, 2.4, 3.6); if (e > 0) { const x = q.x - q.f * (22 * t + 16 * t * t) + 10 * sin(t * 2.4), y = q.y - 46 * t - 5 * t * t + 6 * sin(t * 3.1), r = 17 * (1 - 0.14 * t); string(g, P, [x + q.f * (16 + 3 * sin(t * 4)), y + 46 + 5 * sin(t * 3)], [x, y + 6], 8, 0.7 * e, 1.1); tail(g, P, x, y + 9, D - q.f * 0.6, 30, t, 3, e); swallow(g, P, x, y, r, { rot: -q.f * 0.3 + 0.25 * sin(t * 2.4), a: e }); } }
  else if (a.hook <= 0.5 && o.hp > 0) { const K = a.k, T = tipAt(o, a), d = hyp(K.x - T[0], K.y - T[1]), v = abs(K.vx) + abs(K.vy); if (a.held !== 1) string(g, P, T, [K.x, K.y + 5], clamp(20 - d * 0.1 - v * 0.03, 2, 16), 0.85, 1.15); if (a.ready) glow(g, "#ffc860", K.x, K.y, 30, 0.5 + 0.12 * sin(a.an * 4)); const r = 17.5; tail(g, P, K.x - sin(K.rot) * r * 0.55, K.y + cos(K.rot) * r * 0.55, D + clamp(-K.vx * 0.003, -0.9, 0.9) + (o.face || 1) * (0.35 + 0.3 * a.high), 26 + 8 * a.high, a.an, 3); swallow(g, P, K.x, K.y, r, { rot: K.rot, flap: 1 - 0.06 * (1 + sin(a.an * 7)), lit: a.ready || a.ult > 0 }); }
  g.restore(); each(g, a, ["slam"], cam, false);
}
/* 人画之前 */
export function kiteUnder(g, o, cam) { const a = o.kitefx; if (!a) return; a.view = { g, m: g.getTransform(), cam, x: o.x, y: o.y, f: o.face || 1 }; const s = a.s; if (a.grow > 0 && o.hp > 0) reachFx(g, a.P, o.x - cam, a.gy, s.r0, s.r1, a.an, a.grow, s.ry || 0.13); each(g, a, ["cast", "foot", "dash", "lift", "land"], cam); }
/* 人画完以后 */
export function kiteOver(g, o, cam) { const a = o.kitefx; if (!a) return; each(g, a, ["slam"], cam, true); each(g, a, ["torn", "snap", "bit", "puff", "bird", "hit"], cam); }
/* 竿头在哪（kite-beike.js 画竿子的时候叫），记成人的坐标：朝右，脚底 0。挨打闪白时人画在另一张小图上，那一帧不记 */
export function noteTip(a, g, ty) { const v = a && a.view; if (!v || v.g !== g) return; const m = v.m, n = g.getTransform(), X = n.c * ty + n.e, Y = n.d * ty + n.f, det = m.a * m.d - m.b * m.c; if (!det) return; const dx = X - m.e, dy = Y - m.f; a.tip = [((dx * m.d - dy * m.c) / det + v.cam - v.x) * v.f, (dy * m.a - dx * m.b) / det - v.y]; }
