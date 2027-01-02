/* 皮肤「怪盗」（尘洛，2026-12-30）的整套特效。只管画，不改判定。衣服、手杖在 thief-chenluo.js，拿法在 holds.js 的 "chenluo-thief"，出招的姿势在 strikes.js 的 "chenluo-thief"。
   想法：六子里最聪明、最胆小的一个，夜里出来偷东西。礼帽大了一号，是歪的；牌不是扑克，是自己的解析卡，上面画着三角、菱形、八角星（就是原来普攻画的那三个图）。
     帽子戴在头上 = 「看透」好了，不在头上 = 还在冷却；快好的时候帽子自己飞回来。对手看一眼头顶就知道。
     看透：原地只剩一顶帽子，被打飞的是帽子，人往后一缩。
     拆解：一只白手套伸出去；抓到了，手里多一颗宝石，绕着尘洛转，偷伤还剩几秒就转几秒。
     复刻：先丢一张预告信给对手；拿在手里的那几秒，信飘在身边，越来越短的一圈是剩下的时间；放的时候背后一顶大礼帽，从里面变出对手的大招（PROP 每种大招一样东西）。
     怕死：帽檐压低、披风裹紧，边冒汗边跑。
     闪避：披风一卷，留下一团烟。二段跳：踩一张牌。下砸：一圈牌甩到打得到的地方。挨打掉几枚金币。倒下以后，帽子慢慢落下来盖住。
   大的画在怪和对手后面（thiefBack），正面朝外、立在正中间，不挡人。
   接法跟「花开」一样：thiefBack / thiefUnder / thiefOver 三层，看状态自己认；要叫一声的只有「打中」thiefHit。
   东西记在 o.thieffx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   对手穿这款是墨绿、银边、琥珀色宝石（isFoe：看配色认，改尘洛的 colors.cloak 时这里要一起改）。 */
import { trod } from "./belt-step.js?v=1798869375"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798869375";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), pop = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色：自己的，对手的。每种 [面, 亮, 暗]，coat 多一个最暗 */
const MINE = { id: "a", coat: ["#51417c", "#8674b8", "#30264f", "#1b1530"], lin: ["#bb3a7c", "#f07db0", "#742050"], gold: ["#eabf5e", "#fff2bf", "#99692a"], cream: ["#f8eed6", "#ffffff", "#cbb68f"], gem: ["#ff4d76", "#ffd0d8", "#a51c46"], puff: "#a394d6", glow: "#e2b2ff" };
const FOE = { id: "b", coat: ["#2f5560", "#6a9aa6", "#1b343d", "#0f2027"], lin: ["#1fa595", "#7ceeda", "#105f58"], gold: ["#cbd6de", "#ffffff", "#6f7f8b"], cream: ["#e8f0f3", "#ffffff", "#a6b7c0"], gem: ["#ffae38", "#ffeab4", "#b0660e"], puff: "#86b4c4", glow: "#93f0e4" };
export const isFoe = (C) => !!C && C.cloak !== "#6b3a56";
export const palOf = (C) => (isFoe(C) ? FOE : MINE);
/* 复刻来的是谁的大招，信和大帽子里的光就是什么颜色 */
export const TINT = { seal: "#9fdcff", life: "#a9c8ff", burn: "#ff9a5c", stone: "#e2bd72", oath: "#ffd9a0", bow: "#b6e88a", tide: "#7fe5cf", wind: "#bff0a8", robe: "#ff9c9c", rewrite: "#b9c2ff", joy: "#ffe08a", judge: "#ff9d6e", guard: "#c8d4e8", king: "#ffe08a", stand: "#ff8a78", wave: "#f2dc8a" };

/* ---------- 画一次存成图的 ---------- */
const pics = new Map();
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
const P2 = (d) => new Path2D(d), F = (g, c, d) => { g.fillStyle = c; g.fill(P2(d)); }, S = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P2(d)); }, dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };
const put = (g, img, x, y, w, h, a = 0, sx = 1, sy = 1) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore(); };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };

/* 钥匙孔：帽徽、手杖头上都是它 */
export function keyhole(g, c, x, y, r) { g.fillStyle = c; g.beginPath(); g.arc(x, y - r * 0.36, r * 0.52, 0, TAU); g.moveTo(x - r * 0.22, y - r * 0.2); g.lineTo(x + r * 0.22, y - r * 0.2); g.lineTo(x + r * 0.5, y + r * 0.86); g.lineTo(x - r * 0.5, y + r * 0.86); g.fill(); }
/* 礼帽：大了一号，顶上往后歪、压出一道折。帽檐正中是 (0, 0) */
const HATD = "M-9.4 -1.6L-9 -12Q-9.6 -17.4 -12.8 -21.4Q-1.4 -26.6 11.8 -22.8Q10.8 -17.6 11 -12.4L12.4 -1.8Q2 2 -9.4 -1.6Z";
const hatPic = (P, z = 6) => pic("hat" + P.id + z, 46, 36, z, (g) => {
  g.translate(22, 29); const [c, hi, dk, bk] = P.coat, G = P.gold;
  S(g, bk, 2.6, HATD); F(g, c, HATD); g.save(); g.clip(P2(HATD)); F(g, dk, "M-14 -26L-3.4 -26Q-6 -17 -4.6 -12L-4 4L-14 4Z"); F(g, hi, "M5.6 -24L8.6 -24Q7 -17 7.6 -12L8.8 2L5.8 2Q4.6 -8 5 -13Q4.8 -18 5.6 -24Z"); S(g, bk, 1, "M-9 -12.6Q-3 -10.6 1.4 -13.4M-9.8 -16.4Q-6 -14 -2.6 -15.2"); /* 折痕 */
  F(g, P.lin[2], "M-14 -7.8Q1 -3 14 -8L14 -1L-14 -1Z"); F(g, P.lin[0], "M-14 -7Q1 -2.2 14 -7.2L14 -1.6Q1 3 -14 -1.6Z"); S(g, P.lin[1], 0.9, "M-9 -5.8Q1.4 -1.6 11.6 -6"); g.restore();
  F(g, dk, "M-10.6 -22.2Q-0.6 -26.4 10.4 -23.2Q-0.4 -21 -10.6 -22.2Z"); S(g, hi, 0.8, "M-10.4 -22Q-0.6 -20.6 10.4 -22.9");
  const b = "M-19.6 -4.2Q-14 -0.8 -8.6 -1Q2 1.6 12 -1.2Q17 -1.4 21.4 -5.4Q21.6 -0.6 15.4 2.2Q2 6.6 -13.4 2.4Q-19.6 0.2 -19.6 -4.2Z"; S(g, bk, 2.2, b); F(g, c, b); F(g, dk, "M-19 -2.6Q-13 3 1 3.6Q14 3.6 20.6 -2.6Q19.8 0.6 15.4 2.2Q2 6.6 -13.4 2.4Q-18.4 0.6 -19 -2.6Z"); S(g, G[0], 1, "M-18.8 -2.2Q-12.6 3.8 1 4.4Q14.4 4.2 20.6 -2.6"); /* 帽檐，两头翘起来，滚一道金边 */
  F(g, G[2], "M4.6 -9.6L9.2 -4.8L4.6 0L0 -4.8Z"); F(g, G[0], "M4.6 -8.6L8.2 -4.8L4.6 -1L1 -4.8Z"); keyhole(g, bk, 4.6, -4.9, 2.1); /* 帽徽：菱形上一个钥匙孔 */
  g.save(); g.translate(-6.6, -6.4); g.rotate(-0.3); F(g, P.cream[2], "M-3.2 -5h6.4v7h-6.4z"); F(g, P.cream[0], "M-2.6 -4.4h5.2v6.4h-5.2z"); F(g, P.lin[0], "M0 -3.6L1.4 -1.6L0 0.4L-1.4 -1.6Z"); g.restore(); F(g, P.lin[0], "M-11 -6.4L-3.4 -4.6L-3.4 -1.2L-11 -2.4Z"); /* 帽带里插着一张卡 */
});
export function drawHat(g, P, x, y, s = 1, a = 0, f = 1) { g.save(); g.translate(x, y); g.scale(f * s, s); if (a) g.rotate(a); g.drawImage(hatPic(P), -22, -29, 46, 36); g.restore(); }

/* 解析卡：n = 3 三角，4 菱形，8 八角星，0 背面 */
const cardPic = (P, n) => pic("card" + P.id + n, 20, 27, 4, (g) => {
  g.translate(10, 13.5); const box = "M-6.6 -11.4h13.2q1.8 0 1.8 1.8v19.2q0 1.8 -1.8 1.8h-13.2q-1.8 0 -1.8 -1.8v-19.2q0 -1.8 1.8 -1.8z"; S(g, P.coat[3], 1.6, box);
  if (!n) { F(g, P.coat[0], box); S(g, P.gold[0], 1, "M-5.6 -8.8h11.2v17.6h-11.2z"); F(g, P.gold[0], "M0 -5.6L3.6 0L0 5.6L-3.6 0Z"); keyhole(g, P.coat[3], 0, 0, 2.6); return; }
  F(g, P.cream[0], box); F(g, P.cream[2], "M-8.4 8h16.8v1.6q0 1.8 -1.8 1.8h-13.2q-1.8 0 -1.8 -1.8z"); S(g, P.gold[2], 0.8, "M-6.2 -9.2h12.4v18.4h-12.4z");
  const st = n === 8 ? 3 : 1; g.beginPath(); for (let i = 0; i <= n; i++) { const a = -D + i * st * TAU / n, r = n === 3 ? 5.4 : 5; i ? g.lineTo(cos(a) * r, sin(a) * r) : g.moveTo(cos(a) * r, sin(a) * r); } g.closePath(); g.strokeStyle = P.lin[0]; g.lineWidth = 1.7; g.stroke(); dot(g, P.lin[0], 0, 0, 1);
});
export const drawCard = (g, P, n, x, y, h, a = 0, flat = 1) => put(g, cardPic(P, n), x, y, h * 20 / 27, h, a, flat, 1);

/* 宝石：六边形，切了几刀 */
const gemPic = (P) => pic("gem" + P.id, 22, 22, 5, (g) => { g.translate(11, 11); const [c, hi, dk] = P.gem; const b = "M-5 -8.4L5 -8.4L9.4 -2.6L0 9.4L-9.4 -2.6Z"; S(g, dk, 2, b); F(g, c, b); F(g, hi, "M-5 -8.4L0 -8.4L-3.4 -2.6L-9.4 -2.6Z"); F(g, dk, "M3.4 -2.6L9.4 -2.6L0 9.4Z"); F(g, "#ffffff", "M-4.4 -7.4L-1.6 -7.4L-4 -3.8L-7 -3.8Z"); S(g, hi, 0.8, "M-9 -2.6L9 -2.6M-3.4 -2.6L0 8.6L3.4 -2.6L0 -8.2Z"); });
export const drawGem = (g, P, x, y, r, a = 0) => { glow(g, P.gem[0], x, y, r * 2.4, 0.7); put(g, gemPic(P), x, y, r * 2.2, r * 2.2, a); };

/* 预告信：信封，封口一块蜡，上面是钥匙孔 */
const mailPic = (P) => pic("mail" + P.id, 34, 26, 4, (g) => { g.translate(17, 13); const b = "M-13.6 -9.4h27.2q1.4 0 1.4 1.4v16q0 1.4 -1.4 1.4h-27.2q-1.4 0 -1.4 -1.4v-16q0 -1.4 1.4 -1.4z"; S(g, P.coat[3], 1.8, b); F(g, P.cream[0], b); F(g, P.cream[2], "M-14.6 8.6L-3 -0.4L3 -0.4L14.6 8.6Q14.2 9.4 13.6 9.4h-27.2Q-14.2 9.4 -14.6 8.6Z"); F(g, "#fffaf0", "M-14.4 -8.8L0 3.4L14.4 -8.8Q14 -9.4 13.6 -9.4h-27.2Q-14 -9.4 -14.4 -8.8Z"); S(g, P.gold[2], 0.9, "M-14.2 -8.4L0 3.4L14.2 -8.4"); dot(g, P.gem[2], 0, 2, 5); dot(g, P.gem[0], 0, 1.6, 4.2); keyhole(g, P.cream[0], 0, 1.4, 2.4); });
const drawMail = (g, P, x, y, w, a = 0, sx = 1) => put(g, mailPic(P), x, y, w, w * 26 / 34, a, sx, 1);

/* 白手套，手指朝右，手腕在原点。shut：握起来了 */
const glovePic = (P, shut) => pic("glove" + P.id + (shut ? 1 : 0), 40, 32, 4, (g) => { g.translate(8, 16); const w = "#fdf8ee", e = P.cream[2], k = P.coat[3];
  const hand = shut ? "M-2 -6Q6 -10.4 14 -9Q20.4 -8 20.6 -3Q21.6 -0.4 20.2 2Q20.6 5.6 17 7.4Q9 10.4 -2 6Z" : "M-2 -5.6Q4 -8 8.6 -8.4L17.6 -13.4Q20.6 -14.4 21.2 -12.2Q21.4 -10.6 19.4 -9.4L14.6 -6.2L26.4 -6.4Q29.4 -6 29.2 -3.8Q28.8 -2 26.4 -2L16.6 -1.4L26.6 1.6Q29 2.8 28.2 4.8Q27.2 6.4 24.8 5.6L15 3.2L21.6 8.2Q23 10 21.6 11.4Q20 12.4 18 11L9.6 7.2Q3 8.4 -2 5.8Z";
  S(g, k, 2.4, hand); F(g, w, hand); if (shut) S(g, e, 1.3, "M20 -2.8Q15 -4 12.4 -2.4M20.2 2Q15.6 0.8 12.6 2.2M8.4 -8.6Q12.6 -4.6 9 -0.6"); else S(g, e, 1.2, "M14.6 -6.2L10.6 -4.4M16.6 -1.4L11.4 -1M15 3.2L10.8 2.2"); S(g, e, 1, "M3 -3.4L6.6 -4M3 0L7 0M3 3.4L6.4 4");
  F(g, k, "M-7.4 -7.6L0.4 -7.6L0.4 7.6L-7.4 7.6Z"); F(g, P.lin[0], "M-6.4 -6.6L-0.6 -6.6L-0.6 6.6L-6.4 6.6Z"); F(g, P.lin[1], "M-6.4 -6.6L-0.6 -6.6L-0.6 -3.6L-6.4 -3.6Z"); dot(g, P.gold[0], -3.4, 2, 1.7); });

/* ---------- 零碎 ---------- */
/* 四角星，两头尖 */
function stars(g, c, L) { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of L) if (r > 0.4) { const q = r * 0.2; g.moveTo(x, y - r); g.lineTo(x + q, y - q); g.lineTo(x + r, y); g.lineTo(x + q, y + q); g.lineTo(x, y + r); g.lineTo(x - q, y + q); g.lineTo(x - r, y); g.lineTo(x - q, y - q); g.closePath(); } g.fill(); }
/* 一团烟：k 散到哪。先一团紧的，再一朵一朵散开 */
function puff(g, P, x, y, k, R, s, n = 7) { if (k >= 1) return; const A = g.globalAlpha, q = out3(k); for (const [c, z, o, d] of [[P.coat[2], 1.12, 0.5, 2], [P.puff, 1, 0.62, 0], ["#efe7ff", 0.62, 0.5, -3]]) { g.fillStyle = c; g.globalAlpha = A * o * (1 - k) ** 1.2; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(i, s), r = R * (0.24 + 0.2 * rnd(i, s + 1)) * (0.7 + 0.5 * q) * z * (1 - 0.35 * k), X = x + cos(a) * R * 0.72 * q, Y = y + sin(a) * R * 0.52 * q - 12 * k + d; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); } g.globalAlpha = A; }
const ring = (g, c, x, y, r, w, al, sy = 1) => { if (al <= 0.01 || w <= 0.1) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, al); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); g.globalAlpha = A; };
/* 几张飘着的牌：n 张，R 散多开 */
function flutter(g, P, x, y, k, n, R, s, dir = 0, h = 11, fall = 34) { const q = out3(k); fade(g, 1 - k ** 3, () => { for (let i = 0; i < n; i++) { const a = rnd(i, s) * TAU, r = (0.4 + 0.6 * rnd(i, s + 1)) * R * q, t = k * 9 + i * 1.7; drawCard(g, P, [3, 4, 8, 0][(i + s) % 4], x + cos(a) * r + dir * R * 0.7 * q + sin(t) * 4 * k, y + sin(a) * r * 0.7 + fall * k * k, h * (1 - 0.25 * k), a + k * 4 * (i % 2 ? 1 : -1), 0.25 + 0.75 * abs(cos(t))); } }); }
/* 金币：抛起来，落地弹一下 */
function coins(g, P, x, y, gy, t, n, s, dir) { const e = 1 - seg(t, 0.55, 0.85); fade(g, e, () => { for (let i = 0; i < n; i++) { const vx = dir * (40 + 90 * rnd(i, s)) + (rnd(i, s + 1) - 0.5) * 70, vy = -150 - 120 * rnd(i, s + 2); let Y = y + vy * t + 420 * t * t; const top = gy - 3; if (Y > top) Y = top - abs(sin((Y - top) * 0.06)) * 7 * e; const w = 0.25 + 0.75 * abs(cos(t * 15 + i)); g.save(); g.translate(x + vx * t, Y); g.scale(w, 1); dot(g, P.gold[2], 0, 0.5, 4); dot(g, P.gold[0], 0, 0, 3.4); dot(g, P.gold[1], -0.8, -0.8, 1.2); g.restore(); } }); }

/* ---------- 出招（strikes.js 叫） ----------
   飞出去的一张牌：从 (x, y) 往 a 那边飞 l 远，k 飞到哪（0～1）。后面拖一道光 */
export function flyCard(g, C, n, x, y, a, l, k, big = 1) {
  if (k <= 0 || k >= 1) return; const P = palOf(C), go = out(min(1, k / 0.62)), e = 1 - seg(k, 0.62, 1), X = x + cos(a) * l * go, Y = y + sin(a) * l * go, L = l * go * 0.9;
  fade(g, e, () => { for (const [c, w, o] of [[P.lin[0], 9, 0.55], [P.gold[0], 5, 0.85], ["#ffffff", 2, 0.95]]) { const A = g.globalAlpha, nx = -sin(a) * w * big / 2, ny = cos(a) * w * big / 2; g.globalAlpha = A * o; g.fillStyle = c; g.beginPath(); g.moveTo(X - cos(a) * L, Y - sin(a) * L); g.lineTo(X + nx, Y + ny); g.lineTo(X - nx, Y - ny); g.fill(); g.globalAlpha = A; } drawCard(g, P, n, X, Y, 19 * big, a + D + 0.35 * sin(k * 20), 0.55 + 0.45 * abs(cos(k * 16))); });
}
/* 白手套：从手 h 伸到 (X, Y)，中间是一节一节弹出去的袖管。shut 握没握，gem 手里有没有宝石 */
export function reach(g, C, h, X, Y, shut, gem) {
  const P = palOf(C), dx = X - h[0], dy = Y - h[1], l = Math.hypot(dx, dy), a = Math.atan2(dy, dx); g.save(); g.translate(h[0], h[1]); g.rotate(a);
  const m = max(1, Math.round(l / 9)); for (let i = 0; i < m; i++) { const u = i / m, w = 7.4 + 1.8 * (i % 2), x0 = u * l - 1; g.fillStyle = P.coat[3]; g.fillRect(x0, -w / 2 - 1, l / m + 2, w + 2); g.fillStyle = i % 2 ? P.lin[0] : P.coat[0]; g.fillRect(x0 + 0.6, -w / 2, l / m + 0.6, w); g.fillStyle = i % 2 ? P.lin[1] : P.coat[1]; g.fillRect(x0 + 0.6, -w / 2, l / m + 0.6, 1.8); }
  if (gem) drawGem(g, P, l + 15, -1, 8.5, -a); g.drawImage(glovePic(P, shut), l - 6, -16, 40, 32); g.restore();
}

/* ---------- 打中：一张牌钉在身上，划一道金线 ---------- */
function hitFx(g, q, k, P) {
  const b = q.big, e = 1 - smooth(seg(k, 0.5, 1)), z = 1 - seg(k, 0, 0.3), a = q.a; if (!q.few) glow(g, P.glow, q.x, q.y, 25 * b, (1 - k) * 0.8);
  if (z > 0) { g.save(); g.translate(q.x, q.y); g.rotate(a - 0.5); g.fillStyle = "#fff6da"; g.beginPath(); g.moveTo(-34 * b, 0); g.quadraticCurveTo(0, -4.4 * z * b, 34 * b, 0); g.quadraticCurveTo(0, 4.4 * z * b, -34 * b, 0); g.fill(); g.restore(); }
  fade(g, e, () => drawCard(g, P, q.c, q.x + q.dir * 10 * out(k), q.y + 10 * k * k, 21 * b * (1.25 - 0.25 * seg(k, 0, 0.25)), a + 0.5 * k)); if (!q.few) { const L = []; for (let i = 0; i < 6; i++) { const c = rnd(i, q.s) * TAU, r = (10 + 20 * rnd(i, q.s + 1)) * b * out(k); L.push([q.x + cos(c) * r, q.y + sin(c) * r, (5 - 4.4 * k) * (0.6 + 0.6 * rnd(i, q.s + 2))]); } stars(g, P.gold[1], L); if (b > 1) flutter(g, P, q.x, q.y, k, 3, 34, q.s, q.dir); }
}
export function thiefHit(o, x, y, big = 1, dir = 0) {
  const a = o.thieffx; if (!a || !o._thief) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++;
  a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 20, y: y + (rnd(a.n, 2) - 0.5) * 26, t: 0, T: big > 1 ? 0.46 : 0.34, big, dir, c: [3, 4, 8][a.n % 3], a: (rnd(a.n, 3) - 0.5) * 1.8, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).thief(big > 1 ? "thump" : "hit");
}

/* ---------- 大礼帽里变出来的东西，每种大招一样 ----------
   画在 60×60 的格子里，正中是原点，颜色用那个大招的 */
const PROP = {
  seal: "M-17 -3L-17 -11Q-17 -29 0 -29Q17 -29 17 -11L17 -3L23 -3L23 27L-23 27L-23 -3ZM-9 -3L9 -3L9 -11Q9 -21 0 -21Q-9 -21 -9 -11ZM0 3Q6 3 6 9Q6 12 3 14L5 22L-5 22L-3 14Q-6 12 -6 9Q-6 3 0 3Z", /* 破魔：对手的大招上了锁 */
  life: "M0 26Q-22 8 -22 -8Q-22 -22 -10 -22Q-2 -22 0 -13Q2 -22 10 -22Q22 -22 22 -8Q22 8 0 26ZM-2 -8L-8 4L-1 4L-4 15L9 0L2 0L6 -8Z", /* 第二条命：一颗心 */
  burn: "M2 -28Q4 -14 14 -6Q22 4 17 15Q12 26 0 26Q-14 26 -18 14Q-20 4 -12 -5Q-10 2 -5 4Q-8 -14 2 -28ZM1 8Q-6 14 -4 19Q0 24 5 19Q7 14 1 8Z", /* 焚卷 */
  stone: "M-20 6L-14 -14L2 -26L18 -14L22 6L10 24L-12 24ZM-14 -14L2 -4L18 -14L2 -9ZM0 -2L-2 22L4 22L4 -2Z", /* 恒定 */
  stand: "M-17 -31Q-13 -34 -10 -31L-10 -27Q2 -33 11 -27Q18 -23 25 -27L20 -11L25 5Q17 9 9 4Q0 -1 -10 4L-10 33L-17 33ZM-4 -21L-0.6 -22L-0.6 -8L-4 -7ZM4 -21.4L7.4 -20.4L7.4 -6.4L4 -7.6ZM12 -18.4L15.4 -17.4L14 -3.4L11 -4Z", /* 站出来：一面旗，上面刻着几道 */
  oath: "M0 32L-7 22L-7 -10L-17 -8L-17 -14L-3 -16L-3 -26A4 4 0 1 1 3 -26L3 -16L17 -14L17 -8L7 -10L7 22ZM-1.4 -8L-1.4 20L1.4 20L1.4 -8Z", /* 静默之誓：一把重剑 */
  bow: "M-24 20L10 -14L4 -20L26 -26L20 -4L14 -10L-20 24ZM-26 10L-18 12L-28 18ZM-12 26L-10 18L-18 28Z", /* 放不下的一箭 */
  tide: "M-28 18Q-22 -18 6 -20Q24 -20 26 -4Q16 -12 8 -4Q2 6 14 8Q24 9 28 18ZM-14 10Q-10 -4 0 -9Q-8 4 -2 12Z", /* 开渠：一道浪 */
  wind: "M-26 -6Q-6 -8 6 -8Q14 -10 12 -17Q8 -23 2 -18Q4 -28 14 -25Q24 -20 18 -8Q12 -1 0 -1L-26 0ZM-20 7L12 6Q26 8 22 19Q17 27 7 22Q15 21 14 15Q12 12 4 12L-20 13Z", /* 乘风 */
  robe: "M-10 -24L-24 -12L-18 -2L-13 -6L-14 24L14 24L13 -6L18 -2L24 -12L10 -24Q0 -16 -10 -24ZM-8 -2L-1 -2L-1 6L-8 6ZM2 9L9 9L9 17L2 17Z", /* 百衲衣 */
  rewrite: "M-26 -16Q-12 -22 0 -13Q12 -22 26 -16L26 18Q12 12 0 21Q-12 12 -26 18ZM-20 -10L-5 -7L-5 -4L-20 -7ZM-20 -2L-5 1L-5 4L-20 1ZM5 -7L20 -10L20 -7L5 -4ZM5 1L20 -2L20 1L5 4Z", /* 凭记忆重写：一本书 */
  joy: "M0 -26A26 26 0 1 0 0.1 -26ZM-15 -4Q-10 -12 -5 -4L-7 -3Q-10 -7 -13 -3ZM5 -4Q10 -12 15 -4L13 -3Q10 -7 7 -3ZM-15 5L15 5Q12 19 0 19Q-12 19 -15 5Z", /* 哄堂大笑：一张笑脸 */
  judge: "M24 -26Q-6 -18 -16 8L-24 6L-20 12L-26 24L-14 18L-8 22L-10 14Q16 2 24 -26ZM12 -14Q-2 -4 -9 9Q4 -2 12 -14Z", /* 止戈：一把刀 */
  guard: "M0 -27Q11 -19 23 -20Q25 12 0 27Q-25 12 -23 -20Q-11 -19 0 -27ZM-2 -17L-2 -4L-15 -4L-14 1L-2 1L-2 17L2 17L2 1L14 1L15 -4L2 -4L2 -17Z", /* 护到最后 */
  king: "M-24 18L-28 -14L-13 -1L0 -24L13 -1L28 -14L24 18ZM-20 10L20 10L19 14L-19 14ZM0 -8L5 1L0 7L-5 1Z", /* 称王 */
  wave: "M0 -28L7 -7L28 0L7 7L0 28L-7 7L-28 0L-7 -7Z"
};
const propPic = (kind) => pic("prop" + kind, 68, 68, 3, (g) => { g.translate(34, 34); if (kind === "oath") g.rotate(0.72); const p = P2(PROP[kind] || PROP.wave), c = TINT[kind] || TINT.wave; g.strokeStyle = "#1b1530"; g.lineWidth = 6; g.stroke(p); g.strokeStyle = "#fffdf2"; g.lineWidth = 3; g.stroke(p); const G = g.createLinearGradient(0, -28, 0, 28); G.addColorStop(0, "#ffffff"); G.addColorStop(0.45, c); G.addColorStop(1, c); g.fillStyle = G; g.fill(p, "evenodd"); });
/* 口朝上的大礼帽，帽口正中是 (0, 0)，往下 74 高。back 只画帽口里面和后半圈帽檐，前面那半单独画，变出来的东西夹在中间 */
const bigPic = (P, front) => pic("big" + P.id + (front ? 1 : 0), 150, 100, 2.6, (g) => {
  g.translate(75, 16); const [c, hi, dk, bk] = P.coat, G = P.gold;
  if (!front) { g.fillStyle = bk; g.beginPath(); g.ellipse(0, 0, 72, 13, 0, 0, TAU); g.fill(); g.fillStyle = dk; g.beginPath(); g.ellipse(0, 0, 69, 11, 0, 0, TAU); g.fill(); S(g, G[2], 1.6, "M-68 -1Q-60 -11.4 0 -11.4Q60 -11.4 68 -1"); g.fillStyle = bk; g.beginPath(); g.ellipse(0, 0.6, 46, 7.6, 0, 0, TAU); g.fill(); g.fillStyle = P.lin[2]; g.beginPath(); g.ellipse(0, 2, 42, 5.4, 0, 0, TAU); g.fill(); return; }
  const body = "M-45 3Q0 14 45 3L41 38Q42 58 50 72Q0 84 -46 74Q-39 58 -41 38Z"; S(g, bk, 3.4, body); F(g, c, body); g.save(); g.clip(P2(body)); F(g, dk, "M-50 0L-22 0Q-20 40 -26 84L-50 84Z"); F(g, hi, "M22 0L32 0Q28 40 34 84L23 84Q18 40 22 0Z"); F(g, P.lin[2], "M-50 12Q0 25 50 12L50 33Q0 45 -50 33Z"); F(g, P.lin[0], "M-50 14.4Q0 27 50 14.4L50 30.6Q0 43 -50 30.6Z"); S(g, P.lin[1], 2, "M-44 17.6Q0 29.4 44 17.6"); S(g, bk, 2, "M-40 44Q-14 52 10 44M-42 54Q-24 60 -10 57"); g.restore();
  const br = "M-72 -1Q-66 14 0 15Q66 14 72 -1Q62 8 0 8.4Q-62 8 -72 -1Z"; S(g, bk, 2.4, br); F(g, c, br); S(g, G[0], 2, "M-71 1.4Q-62 13.4 0 14.2Q62 13.4 71 1.4"); F(g, G[2], "M0 12L17 30L0 48L-17 30Z"); F(g, G[0], "M0 15L14 30L0 45L-14 30Z"); F(g, G[1], "M0 15L14 30L8 30L0 21.4L-8 30L-14 30Z"); keyhole(g, bk, 0, 30, 8);
});
const HY = 58; /* 大帽子的口离地多高 */
function showFx(g, q, k, P) {
  const t = q.t, c = q.col, x = q.x, base = q.y, up = pop(seg(t, 0, 0.16)), end = 1 - smooth(seg(t, 0.95, 1.3)), Y = base - HY + 60 * (1 - min(1, up)) , s = 0.78 * (0.7 + 0.3 * up); if (end <= 0) return;
  fade(g, end, () => {
    const L = out(seg(t, 0.08, 0.24)) * (1 - 0.5 * seg(t, 0.7, 1.2)); glow(g, c, x, Y - 40, 150, 0.7 * L); /* 光从帽口往上射，一条一条的 */
    if (L > 0) { g.save(); g.translate(x, Y); const A = g.globalAlpha; for (let i = -3; i <= 3; i++) { const a = i * 0.27 + 0.05 * sin(t * 3 + i), l = max(21, (176 - abs(i) * 14) * L), w = 0.085; g.globalAlpha = A * (i % 2 ? 0.34 : 0.2) * L; const cc = i % 2 ? c : "#fff6da", G2 = g.createRadialGradient(0, 0, 20, 0, 0, l); G2.addColorStop(0, cc); G2.addColorStop(0.45, cc); G2.addColorStop(1, cc + "00"); g.fillStyle = G2; g.beginPath(); g.moveTo(-5 + i * 8, 0); g.lineTo(sin(a - w) * l + i * 8, -cos(a - w) * l); g.lineTo(sin(a + w) * l + i * 8, -cos(a + w) * l); g.lineTo(5 + i * 8, 0); g.fill(); } g.restore(); }
    g.save(); g.translate(x, Y); g.rotate(0.05 * sin(t * 22) * (1 - seg(t, 0.1, 0.4))); g.scale(s, s); g.drawImage(bigPic(P, false), -75, -16, 150, 100);
    const r = pop(seg(t, 0.12, 0.34)), py = -34 - 96 * r + 3 * sin(t * 6); if (r > 0) { g.save(); g.beginPath(); g.rect(-120, -300, 240, 303); g.clip(); glow(g, "#ffffff", 0, py, 54, 0.75); const z = (0.45 + 0.75 * r) * (1 + 0.04 * sin(t * 9)); put(g, propPic(q.kind), 0, py, 68 * z, 68 * z, 0.14 * sin(t * 4)); g.restore(); }
    g.drawImage(bigPic(P, true), -75, -16, 150, 100); g.restore();
    const M = []; for (let i = 0; i < 14; i++) { const u = seg(t, 0.1 + 0.02 * i, 0.75 + 0.03 * i); if (u <= 0 || u >= 1) continue; const a = (rnd(i, 4) - 0.5) * 2.2, d = 130 * out(u); M.push([x + sin(a) * d, Y - 14 - cos(a) * d + 40 * u * u, 7 * (1 - u) * (0.6 + 0.7 * rnd(i, 5))]); } stars(g, "#fff4c8", M);
    for (let i = 0; i < 5; i++) { const u = seg(t, 0.12 + 0.03 * i, 0.95); if (u <= 0 || u >= 1) continue; const a = (i - 2) * 0.5, d = 105 * out(u); fade(g, 1 - u * u, () => drawCard(g, P, [3, 4, 8, 0, 4][i], x + sin(a) * d, Y - 10 - cos(a) * d * 0.8 + 70 * u * u, 15, t * 5 + i, 0.3 + 0.7 * abs(cos(t * 8 + i)))); }
  });
}

/* ---------- 小的 ---------- */
/* 看透：帽子留在原地，被打飞出去；旁边一团烟，人从烟里往后缩 */
function knockFx(g, q, k, P) { const t = q.t, d = q.d; puff(g, P, q.x, q.y - 40, min(1, t / 0.42), 40, q.s); const X = q.x + d * (12 + 190 * t), Y = min(q.gy - 8, q.y - 74 - 330 * t + 640 * t * t), z = 1 - seg(t, 0, 0.18); fade(g, 1 - smooth(seg(t, 0.6, 0.92)), () => drawHat(g, P, X, Y, 1.12, d * t * 15, q.f)); if (z > 0) { glow(g, "#ffffff", q.x, q.y - 70, 30 * z, z); const L = []; for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3, r = 16 + 38 * out(1 - z); L.push([q.x + cos(a) * r, q.y - 66 + sin(a) * r, 9 * z]); } stars(g, P.gold[1], L); } }
/* 帽子飞回来，落到头上 */
function homeFx(g, q, k, P) { const e = out(k), u = 1 - e; drawHat(g, P, q.x + q.f * 2 - q.f * 62 * u, q.y - 76 - 64 * u * (0.5 + 0.5 * u) - 26 * sin(PI * k), 1, -q.f * u * TAU, q.f); const L = []; for (let i = 0; i < 4; i++) { const m = max(0, u - 0.0) + i * 0.09; L.push([q.x + q.f * 2 - q.f * 62 * m, q.y - 80 - 64 * m * (0.5 + 0.5 * m), 4 - i * 0.8]); } if (k < 0.9) stars(g, P.gold[1], L); }
function glintFx(g, q, k, P) { const r = 13 * sin(PI * min(1, k * 1.3)); glow(g, P.gold[0], q.x + q.f * 9, q.y - 67, 14, 0.7 * (1 - k)); stars(g, "#ffffff", [[q.x + q.f * 9, q.y - 67, r]]); }
/* 预告信：丢过去，贴在对手身上，再化成一圈光 */
function mailFx(g, q, k, P) { const t = q.t, u = smooth(seg(t, 0, 0.2)), sx = q.x + q.f * 22, sy = q.y - 56, X = lerp(sx, q.tx, u), Y = lerp(sy, q.ty, u) - 34 * sin(PI * u), a = 1 - smooth(seg(t, 0.62, 0.9)); if (u < 1) { const L = []; for (let i = 1; i < 6; i++) { const v = max(0, u - i * 0.07); L.push([lerp(sx, q.tx, v), lerp(sy, q.ty, v) - 34 * sin(PI * v), 5 - i * 0.7]); } stars(g, q.col, L); drawMail(g, P, X, Y, 27, u * TAU * q.f, 1); return; } const z = 1 + 0.5 * (1 - pop(seg(t, 0.2, 0.34))); glow(g, q.col, X, Y, 44, 0.8 * a); ring(g, q.col, X, Y, 16 + 46 * out(seg(t, 0.2, 0.6)), 4 * (1 - seg(t, 0.2, 0.6)), a); fade(g, a, () => drawMail(g, P, X, Y - 14 * seg(t, 0.55, 0.9), 36 * z, -0.12 * q.f)); }
/* 闪避：披风卷成一道，往后拖 */
function dashFx(g, q, k, P) { const t = q.t, a = min(1, t / 0.03) * (1 - seg(t, q.end, q.end + 0.16)); if (a <= 0) return; const l = min(112, abs(q.cx - q.x0) + 26); g.save(); g.translate(q.cx, q.cy); g.scale(-q.f, 1); const A = g.globalAlpha, w = sin(t * 34) * 3; for (const [c, z, o] of [[P.coat[2], 1, 0.85], [P.coat[0], 0.8, 0.95], [P.lin[0], 0.46, 1], [P.lin[1], 0.16, 1]]) { g.globalAlpha = A * a * o; g.fillStyle = c; g.beginPath(); g.moveTo(-18, -20 * z); g.bezierCurveTo(8, -36 * z + w, l * 0.5, -25 * z - w, l * (0.72 + 0.28 * z), -9 * z + w); g.lineTo(l * 0.8 * (0.7 + 0.3 * z), -2 * z); g.lineTo(l * 0.96 * (0.72 + 0.28 * z), 9 * z - w); g.bezierCurveTo(l * 0.5, 14 * z, l * 0.3, 30 * z, -18, 21 * z); g.fill(); } g.restore(); }
function puffFx(g, q, k, P) { puff(g, P, q.x, q.y, k, q.R, q.s, q.n || 7); if (q.L) flutter(g, P, q.x, q.y, k, q.L, q.R * 0.9, q.s, 0, 11, 26); }
/* 二段跳：踩一张牌，牌往下一沉，转着飞走 */
function stepFx(g, q, k, P) { const e = 1 - smooth(seg(k, 0.5, 1)), Y = q.y + 7 + 26 * k; ring(g, P.gold[1], q.x, Y, 14 + 30 * out(k), 3.4 * (1 - k), 1 - k, 0.3); fade(g, e, () => { g.save(); g.translate(q.x, Y); g.scale(1, 0.4); drawCard(g, P, 4, 0, 0, 50 - 14 * k, D + k * 2.4 * q.f); g.restore(); }); const L = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; L.push([q.x + cos(a) * (14 + 26 * k), Y + sin(a) * 8 + 10 * k, 5 * (1 - k)]); } stars(g, P.gold[1], L); }
/* 下砸：一圈牌贴着地甩出去，甩到打得到的地方，一张张立起来 */
function slamFx(g, q, k, P, front) { const t = q.t, r = q.R * out3(min(1, t / 0.24)), e = 1 - smooth(seg(t, 0.42, 0.7)); if (!front) { ring(g, P.gold[0], q.x, q.gy + 1, r, 5 * (1 - seg(t, 0.1, 0.5)), 1 - seg(t, 0.15, 0.5), 0.08); ring(g, P.lin[1], q.x, q.gy + 1, r * 0.8, 3 * (1 - seg(t, 0.1, 0.5)), 1 - seg(t, 0.1, 0.45), 0.08); glow(g, P.glow, q.x, q.gy - 8, 84, 0.6 * (1 - seg(t, 0, 0.4))); puff(g, P, q.x, q.gy - 10, min(1, t / 0.5), 52, 2, 9); } fade(g, e, () => { for (let i = 0; i < 14; i++) { const a = (i + 0.5) * TAU / 14, y = sin(a); if (y > 0 !== front) continue; const st = pop(seg(t, 0.16, 0.32)), lie = 0.35 + 0.65 * st; g.save(); g.translate(q.x + cos(a) * r, q.gy + y * 7 + 1); g.scale(0.55 + 0.45 * abs(cos(a * 1.5 + t * 6)), lie); drawCard(g, P, [3, 4, 8, 0][i % 4], 0, -10, 20, cos(a) * 0.35 + (1 - st) * 1.4); g.restore(); } }); }
function coinFx(g, q, k, P) { coins(g, P, q.x, q.y, q.gy, q.t, q.n, q.s, q.dir); }
function flutterFx(g, q, k, P) { flutter(g, P, q.x, q.y, k, q.n, q.R, q.s, q.dir || 0, q.h || 11, q.fall ?? 34); }
/* 倒下以后：帽子一晃一晃落下来，盖在脸上 */
function bedFx(g, q, P) { const t = q.t, u = smooth(seg(t, 0.25, 1.25)), e = q.end != null ? 1 - seg(t, q.end, q.end + 0.25) : 1, w = sin(t * 5.4) * (1 - u); fade(g, e * min(1, t * 6), () => drawHat(g, P, q.x + w * 20 - q.f * 31 * u, lerp(q.y - 98, q.gy - 17, u), 1.04, (w * 0.5 - 0.42 * u) * q.f * q.f, q.f)); }
const DRAW = { hit: hitFx, show: showFx, knock: knockFx, home: homeFx, glint: glintFx, mail: mailFx, dash: dashFx, puff: puffFx, step: stepFx, slam: slamFx, coin: coinFx, cards: flutterFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; hatPic(P); for (const n of [0, 3, 4, 8]) cardPic(P, n); gemPic(P); mailPic(P); glovePic(P, false); glovePic(P, true); bigPic(P, false); bigPic(P, true); }

/* ---------- 每帧看一眼在干什么 ----------
   R.st() = { sight 看透还要几秒, steal 偷伤还剩几秒, copyT 复刻拿着还剩几秒, kind 拿着谁的大招, fear 怕死没有, cv: { at, kind, x, y } 刚按了复刻（kind = "read" 是看下来，别的是放出去） } */
const STEP = 0.26, SHOW = 0.62; /* 看透：人往后缩多久（比无敌时间短）；放大招时帽子离开头多久 */
function tick(o, R) {
  const P = palOf(o.C), n = R.st(); let a = o.thieffx;
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.thieffx = { fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, walk: 0, hp: o.hp, sight: n.sight, hat: !(n.sight > 0), steal: n.steal, gem: 9, turn: 0, fear: n.fear ? 1 : 0, copy: 0, copyT: n.copyT, col: null, cvAt: n.cv ? n.cv.at : null, cvK: n.cv ? n.cv.kind : null, duck: 9, away: 9, P }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).thief(k), f = o.face || 1, dx = o.x - a.x, jump = abs(dx) > 60, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; };
  a.duck += dt; a.away += dt;
  /* 看透：冷却一下子跳上去 = 刚躲掉一下。帽子没了；快好的时候飞回来（正在变大招就等变完） */
  if (n.sight > a.sight + 0.5 && !down) { a.duck = 0; a.fx = a.fx.filter((q) => q.k !== "home"); add("knock", 0.92, { d: -f }); a.hat = false; a.back = false; say("sight"); }
  if (!a.hat && !a.back && n.sight < 0.34 && a.away > SHOW - 0.3 && !down) { a.back = true; add("home", 0.32, { hold: true }); } if (a.back && !a.fx.some((q) => q.k === "home")) { a.back = false; a.hat = true; add("glint", 0.36, { hold: true }); say("ready"); } a.sight = n.sight;
  /* 拆解：宝石 */
  if (n.steal > a.steal + 0.4 && !down) { a.gem = 0; a.gx = f * 78; say("steal"); } if (n.steal <= 0 && a.steal > 0 && !down) { add("cards", 0.5, { y: o.y - 50, n: 2, R: 30 }); a.gone = 0.3; } a.gone = max(0, (a.gone || 0) - dt); a.steal = down ? 0 : n.steal; a.gem += dt; a.turn += dt * 3.1;
  /* 复刻 */
  const cv = n.cv; if (cv && (a.cvAt == null || abs(cv.at - a.cvAt) > 0.25 || cv.kind !== a.cvK) && o.anim - cv.at < 0.5) { if (cv.kind === "read") { add("mail", 0.9, { tx: cv.x ?? o.x + f * 210, ty: cv.y ?? o.y - 52, col: TINT[n.kind] || TINT.wave }); say("read"); } else { a.fx = a.fx.filter((q) => q.k !== "show" && q.k !== "home"); a.back = false; add("show", 1.3, { kind: cv.kind, col: TINT[cv.kind] || TINT.wave, hold: true }); a.away = 0; say("show"); } }
  if (cv) { a.cvAt = cv.at; a.cvK = cv.kind; } a.copyT = down ? 0 : n.copyT; if (a.copyT > 0) a.col = TINT[n.kind] || TINT.wave; a.copy = clamp(a.copy + (a.copyT > 0 ? (a.fx.some((q) => q.k === "mail" && q.t < 0.5) ? 0 : dt / 0.25) : -dt / 0.18), 0, 1);
  a.fear = clamp(a.fear + (n.fear && !down ? dt / 0.3 : -dt / 0.4), 0, 1); if (n.fear && !a.was && !down) say("scare"); a.was = n.fear;
  /* 挨打：掉几枚金币 */
  a.lost = max(0, (a.lost || 0) - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.18; add("coin", 0.86, { y: o.y - 44, n: min(6, 2 + Math.round((a.hp - o.hp) / max(1, o.max) * 24)), dir: -f }); } a.hp = o.hp;
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { f: o.vx ? sign(o.vx) : f, end: 9, x0: o.x, cx: o.x, cy: o.y - 36 }); add("puff", 0.5, { y: o.y - 34, R: 40, L: 2 }); say("dash"); }
    else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.72, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, y: o.y, gy }; add("cards", 1.1, { y: o.y - 50, n: 7, R: 62, h: 13, fall: 60 }); add("coin", 0.86, { y: o.y - 44, n: 5, dir: f * 0.5 }); say("out"); }
  }
  if (a.bed) { a.bed.t += dt; if (down) { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.25) a.bed = null; }
  if (a.dash) { const q = a.dash; q.cx = o.x; q.cy = o.y - 36; if (abs(o.vx || 0) > 20 && !o.dodgeBack) q.f = sign(o.vx); }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("step", 0.5); say("step"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("puff", 0.34, { y: o.y - 4, R: 18, n: 5 }); a.jumps = j; a.ground = o.ground;
  if (o.ground && !jump && o.st === "run") { a.walk += trod(o, a, dx); if (a.walk > (n.fear ? 30 : 52)) { a.walk = 0; add("puff", 0.36, { x: o.x - 12 * f, y: gy - 4, R: 11, n: 4 }); } } a.x = o.x;
  for (const q of a.fx) if (q.hold) { q.x = o.x; q.y = o.y; q.gy = gy; q.f = f; } a.st = o.st; const rg = o.rig; if (rg) rg.thief = a; return a;
}
/* 帽子这会儿在不在头上（样子那边问） */
export const hatOn = (a) => !a || (a.hat && a.away > SHOW && !a.bed);
/* 看透那一下：人往后缩多少（只是画面，无敌时间里就回来了），什么姿势 */
export const thiefStep = (o) => { const a = o.thieffx; if (!a || a.duck >= STEP) return 0; return -(o.face || 1) * 40 * sin(PI * out(a.duck / STEP)); };
export const thiefPose = (o) => { const a = o.thieffx; if (!a || a.duck >= STEP || !["idle", "run", "jump"].includes(o.st)) return null; const w = sin(PI * out(a.duck / STEP)); return { lean: -0.05 + 0.62 * w, y: 1 + 9 * w, head: -0.24 * w, fl1: D - 0.15 - 0.85 * w, fl2: D + 0.05 + 0.35 * w, bl1: D + 0.2 + 0.75 * w, bl2: D + 0.15 + 0.9 * w }; };
const show = (g, q, cam, P, x) => { g.save(); if (cam) g.translate(-cam, 0); DRAW[q.k](g, q, clamp(q.t / q.T, 0, 1), P, x); g.restore(); };
const each = (g, a, L, cam, x) => { for (const k of L) for (const q of a.fx) if (q.k === k) show(g, q, cam, a.P, x); };
/* 绕着转的宝石：转到后面的在人后面画，转到前面的在人前面画 */
function orbit(g, a, x, y, front) { const s = a.steal; if (!(s > 0) && !(a.gone > 0)) return; const b = a.turn, d = sin(b); if (d > 0 !== front && a.gem > 0.34) return; if (a.gem <= 0.34 && !front) return; const u = smooth(seg(a.gem, 0.1, 0.42)), X = x + lerp(a.gx || 0, cos(b) * 37, u), Y = y - 50 + lerp(0, d * 11, u) - 20 * sin(PI * u), al = s > 0 ? (s < 1 ? 0.55 + 0.45 * sin(a.an * 26) : 1) : a.gone / 0.3; fade(g, al, () => { const L = []; for (let i = 1; i < 4; i++) { const c = b - i * 0.3; L.push([lerp(X, x + cos(c) * 37, u), lerp(Y, y - 50 + sin(c) * 11, u), 4.4 - i]); } stars(g, a.P.gem[1], L); drawGem(g, a.P, X, Y, 8.6 + 1.4 * d * u, sin(a.an * 3) * 0.2); }); }

/* 怪和对手都没画的时候先画：放复刻时背后那顶大礼帽 */
export function thiefBack(g, o, cam, R) { const a = tick(o, R); each(g, a, ["show"], cam); }
/* 人画之前 */
export function thiefUnder(g, o, cam) {
  const a = o.thieffx; if (!a) return; const x = o.x - cam, P = a.P, y = o.y; if (o.en >= 100 && o.hp > 0) glow(g, a.copyT > 0 ? a.col : P.gold[0], x, y - 56, 48, 0.3 + 0.08 * sin(a.an * 5));
  for (const q of a.fx) if (q.k === "slam") show(g, q, cam, P, false); each(g, a, ["puff", "step", "dash"], cam); orbit(g, a, x, y, false);
}
/* 倒下以后落下来的帽子：跟着人一起画（死亡特写里只单独画倒下的人） */
export function thiefBed(g, o, cam) { const a = o.thieffx; if (!a || !a.bed) return; g.save(); g.translate(-cam, 0); bedFx(g, a.bed, a.P); g.restore(); }
/* 人画完以后 */
export function thiefOver(g, o, cam) {
  const a = o.thieffx; if (!a) return; const x = o.x - cam, y = o.y, P = a.P, t = a.an; for (const q of a.fx) if (q.k === "slam") show(g, q, cam, P, true); each(g, a, ["coin", "cards", "knock", "home", "glint", "mail", "hit"], cam); orbit(g, a, x, y, true);
  if (a.copy > 0.01) { /* 复刻拿在手里：信飘在身边，外面那圈是还剩几秒（一共 8 秒） */
    const X = x + 40, Y = y - 80 + sin(t * 2.6) * 3, z = a.copy, hot = a.copyT < 2 ? 0.6 + 0.4 * sin(t * 18) : 1, A = g.globalAlpha; g.globalAlpha = A * z; glow(g, a.col, X, Y, 27, 0.75 * hot); g.lineWidth = 4.4; g.strokeStyle = "rgba(20,14,38,0.7)"; g.beginPath(); g.arc(X, Y, 17.5, 0, TAU); g.stroke(); g.lineWidth = 2.8; g.strokeStyle = a.col; g.globalAlpha = A * z * hot; g.beginPath(); g.arc(X, Y, 17.5, -D, -D + TAU * clamp(a.copyT / 8, 0, 1)); g.stroke(); drawMail(g, P, X, Y, 23 * (0.6 + 0.4 * pop(z)), sin(t * 2) * 0.12); g.globalAlpha = A;
  } else if (o.en >= 100 && o.hp > 0 && hatOn(a)) { const L = []; for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; L.push([x + (o.face || 1) * 2 + (i - 1) * 11, y - 96 - 13 * u, 5 * sin(PI * u)]); } stars(g, P.gold[1], L); } /* 大招攒满：帽子顶上冒小星星 */
  if (a.fear > 0.05 && o.hp > 0) { /* 冒汗 */ const f = o.face || 1, run = o.st === "run" ? 1 : 0; g.fillStyle = "#bfe8ff"; g.strokeStyle = "#4b86b8"; g.lineWidth = 0.9; for (let i = 0; i < 4; i++) { const u = (t * (1.3 + 0.8 * run) + i * 0.27) % 1, X = x - f * (10 + (12 + 26 * run) * u + 3 * (i % 2)) + run * f * 10, Y = y - 80 + 6 * i - 12 * sin(PI * u) + 16 * u, r = 3 * a.fear * (1 - 0.5 * u); if (r < 0.6) continue; g.beginPath(); g.moveTo(X, Y - r * 2); g.quadraticCurveTo(X + r * 1.5, Y, X, Y + r); g.quadraticCurveTo(X - r * 1.5, Y, X, Y - r * 2); g.fill(); g.stroke(); } }
}
