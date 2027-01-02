/* 皮肤「锦鲤」（潮琳，2026-12-31）的整套特效。只管画，不改判定。衣服、荷花杖在 koi-chaolin.js，拿法在 holds.js 的 "chaolin-koi"，水弹出手时的那道鳍在 strikes.js 的 FINS。
   想法：潮琳引水，水里就该有鱼。自己这边红白锦鲤、青绿的水、粉荷花；对手那边墨金锦鲤、暗红的水、米白荷花（isFoe：看配色认，改潮琳的 colors.cloak 时这里要一起改）。
     荷花池 = 水潭。水面那圈亮边就是踩得进去的范围，一点不多一点不少。两朵荷花都开着 = 踩进去就能走；合成花苞 = 传送还在冷却；半开 = 场上只有一个池子，走不了。
     自己的池子写号码，对手的不写（跟原来一样）。大招留下的那个池子，还能按闪避穿过去的时候，有一条鱼一直往外蹦。
     瞬移：一条大锦鲤从这个池子窜到那个池子，水痕一直连着（连线打得到的地方），人从那边的池子里冒出来。
     开渠：一群锦鲤跟着浪头冲出去，冲到打得到的最远处，一头扎进新池子。
     水弹是一条裹在水里的小锦鲤；重击丢出去一个花苞，落地炸开就是池子。
     归潮：身后开一朵大荷花，三条锦鲤跃过去。没用过的时候头上那朵荷花开着，用掉就剩个花苞。
     大招攒了几格，身边就游着几条小锦鲤。
     闪避一道水、二段跳踩荷叶、下砸一圈水花、走路跑步脚下一圈圈淡水纹（koi-chaolin-moves.js）、挨打掉鳞片、倒下以后脚边一汪水，两条鱼围着转。
   大的画在怪和对手后面，不挡人。接法：koiPools（池子，最底下）/ koiWater（水弹、浪）/ koiBack / koiUnder / koiBed / koiOver，看状态自己认；要叫一声的只有「打中」koiHit。
   东西记在 o.koifx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798851383";
import { koiMoves, moves0, koiSeat, koiWake, warmMoves, MOVE_FX } from "./koi-chaolin-moves.js?v=1798851383"; /* 站着、走路、跑步的小动作 */
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), pop = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色：自己的，对手的。每种 [面, 亮, 暗] */
const MINE = { id: "a", body: ["#fff7ee", "#ffffff", "#e3cfc9"], spot: ["#e8442c", "#ff9270", "#a92718"], line: "#6d2a2c", gold: ["#f2bd4c", "#fff1b8", "#a8742a"], cloth: ["#fdf4ea", "#ffffff", "#d8c3c6"], deep: "#2b3f63", leaf: ["#4fa56c", "#a4e2a0", "#256247"], lotus: ["#ff94b4", "#fff2f5", "#d64f7e"], water: ["#22999a", "#a9f6e6", "#0c5663"], rim: "#d3fff2", glow: "#7fe5cf", spark: "#fff0bd" };
const FOE = { id: "b", body: ["#35344a", "#77759a", "#1c1b2a"], spot: ["#eba83a", "#ffe394", "#9c651a"], line: "#100f1b", gold: ["#e9a93c", "#ffe9a8", "#94601c"], cloth: ["#3b394f", "#77759a", "#201f2e"], deep: "#6b1f33", leaf: ["#66704a", "#a9b27c", "#3a4229"], lotus: ["#f3dcb4", "#fffaf0", "#b7643c"], water: ["#8a3350", "#ffb0c0", "#4a1730"], rim: "#ffc0cb", glow: "#ff9aa8", spark: "#ffe394" };
export const isFoe = (C) => !!C && C.cloak !== "#43877b";
export const palOf = (C) => (isFoe(C) ? FOE : MINE);

/* ---------- 画一次存成图的 ---------- */
const pics = new Map();
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1, sy = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r * sy, r * 2, r * 2 * sy); g.globalAlpha = A; };
const P2 = (d) => new Path2D(d), F = (g, c, d) => { g.fillStyle = c; g.fill(P2(d)); }, S = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P2(d)); }, dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };
const put = (g, img, x, y, w, h, a = 0, sx = 1, sy = 1, ox = 0.5, oy = 0.5) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(img, -w * ox, -h * oy, w, h); g.restore(); };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, al, sy = 1) => { if (al <= 0.01 || w <= 0.1) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, al); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); g.globalAlpha = A; };

/* 一条锦鲤，从上面看，头朝右，身子正中是 (0, 0)，全长 72（尾巴尖到嘴）。n 花色 0 / 1 / 2，f 摆尾的第几张（一共 10 张） */
const FR = 10;
const koiPic = (P, n, f) => pic("koi" + P.id + n + "-" + f, 84, 48, 3, (g) => {
  g.translate(45, 24); const ph = f / FR * TAU, mid = (s) => [33 - 52 * s, (0.8 + 7.4 * s ** 1.7) * sin(ph - 2.9 * s)], wide = (s) => 8.6 * Math.pow(sin(PI * min(1, 0.06 + s * 0.94) ** 0.62), 0.8) * (1 - 0.42 * s), N = 18, L = [], R = [];
  const at = (s) => { const p = mid(s), q = mid(s + 0.01), a = Math.atan2(q[1] - p[1], q[0] - p[0]); return [p, a]; };
  for (let i = 0; i <= N; i++) { const s = i / N, [p, a] = at(s), w = wide(s) + (s > 0.9 ? 0.6 : 0); L.push([p[0] - sin(a) * w, p[1] + cos(a) * w]); R.push([p[0] + sin(a) * w, p[1] - cos(a) * w]); }
  const black = n === 2 ? P.line : null, base = P.id === "a" ? P.body : P.body, fin = (s, side, l, w, back) => { const [p, a] = at(s), w0 = wide(s) * 0.7, x = p[0] + sin(a) * w0 * -side, y = p[1] + cos(a) * w0 * side, b = a + side * -back + 0.16 * sin(ph + s * 3) * side; g.save(); g.translate(x, y); g.rotate(b); g.globalAlpha = 0.82; g.fillStyle = base[1]; g.beginPath(); g.moveTo(0, -1.6 * side); g.quadraticCurveTo(l * 0.6, -w * side, l, -w * 0.2 * side); g.quadraticCurveTo(l * 0.86, w * 0.7 * side, l * 0.4, w * 0.62 * side); g.quadraticCurveTo(l * 0.1, w * 0.4 * side, 0, 1.6 * side); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = P.line; g.lineWidth = 0.8; g.stroke(); g.strokeStyle = P.spot[1]; g.lineWidth = 0.7; g.beginPath(); for (const k of [-0.35, 0, 0.32]) { g.moveTo(l * 0.24, k * w * 0.5 * side); g.lineTo(l * 0.8, k * w * 0.9 * side); } g.stroke(); g.restore(); };
  { const [p, a] = at(1), sw = 0.34 * sin(ph - 3.5); g.save(); g.translate(p[0], p[1]); g.rotate(a + sw); for (const d of [-1, 1]) { g.fillStyle = base[1]; g.globalAlpha = 0.86; g.beginPath(); g.moveTo(-2, 0); g.quadraticCurveTo(7, d * 3, 19, d * 11.4); g.quadraticCurveTo(17, d * 4.6, 11, d * 0.6); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = P.line; g.lineWidth = 0.9; g.stroke(); g.strokeStyle = P.spot[0]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, d * 1.6); g.quadraticCurveTo(10, d * 3.8, 15.4, d * 8); g.stroke(); } g.restore(); } /* 尾巴：分两叉 */
  for (const d of [-1, 1]) { fin(0.27, d, 14, 7.6, 0.8); fin(0.62, d, 7.6, 4.4, 0.6); }
  const body = () => { g.beginPath(); g.moveTo(L[0][0] + 2.4, (L[0][1] + R[0][1]) / 2); for (const p of L) g.lineTo(p[0], p[1]); for (const p of [...R].reverse()) g.lineTo(p[0], p[1]); g.closePath(); };
  g.strokeStyle = P.line; g.lineWidth = 2.2; body(); g.stroke(); g.fillStyle = base[0]; body(); g.fill(); g.save(); body(); g.clip();
  const blob = (c, s, y, r, r2) => { const [p, a] = at(s); g.save(); g.translate(p[0], p[1]); g.rotate(a); g.fillStyle = c; g.beginPath(); for (let i = 0; i < 9; i++) { const b = i / 9 * TAU, q = 1 + 0.22 * sin(i * 2.4 + s * 20); i ? g.lineTo(cos(b) * r * q, y + sin(b) * r2 * q) : g.moveTo(cos(b) * r * q, y + sin(b) * r2 * q); } g.closePath(); g.fill(); g.restore(); };
  g.globalAlpha = 0.5; g.fillStyle = base[2]; g.beginPath(); R.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); for (let i = N; i >= 0; i--) { const p = mid(i / N); g.lineTo(p[0], p[1] - wide(i / N) * 0.34); } g.fill(); g.globalAlpha = 1;
  const M = n === 0 ? [[0.16, 0, 5.4, 5], [0.46, -1, 7.4, 8.4], [0.78, 1, 5.4, 6]] : n === 1 ? [[0.3, 1.4, 9, 8.6], [0.68, -1, 6.6, 7]] : [[0.2, -2.6, 6, 5], [0.52, 2, 6, 6.6], [0.84, 0, 4, 5]];
  for (const m of M) blob(P.spot[0], ...m); g.globalAlpha = 0.5; for (const [s, y, r, r2] of M) blob(P.spot[1], s - 0.02, y + 1.6, r * 0.5, r2 * 0.42); g.globalAlpha = 1; if (black) for (const m of [[0.36, -3, 2.6, 2.2], [0.64, -3.4, 2.4, 2], [0.7, 3, 1.8, 1.6]]) blob(P.id === "a" ? "#2a2434" : P.body[1], ...m);
  g.strokeStyle = P.id === "a" ? "rgba(140,60,50,0.28)" : "rgba(255,227,148,0.28)"; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i < 7; i++) for (const y of [-4, 0, 4]) { const [p, a] = at(0.3 + i * 0.09 + (y ? 0.045 : 0)), X = p[0] - sin(a) * y, Y = p[1] + cos(a) * y; g.moveTo(X + 1.6, Y - 2); g.quadraticCurveTo(X - 1.6, Y, X + 1.6, Y + 2); } g.stroke(); g.restore(); /* 鳞片 */
  g.strokeStyle = base[1]; g.globalAlpha = 0.5; g.lineWidth = 1.7; g.beginPath(); for (let i = 0; i <= 6; i++) { const p = mid(0.36 + i * 0.05); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); g.globalAlpha = 1; /* 背鳍 */
  for (const d of [-1, 1]) { const [p, a] = at(0.09), x = p[0] - sin(a) * 4.7 * d, y = p[1] + cos(a) * 4.7 * d; dot(g, P.id === "a" ? "#241a26" : "#ffe394", x, y, 1.35); g.strokeStyle = P.gold[0]; g.lineWidth = 0.9; g.beginPath(); g.moveTo(34, d * 2 + mid(0)[1]); g.quadraticCurveTo(37, d * 3.4, 37.4, d * 6); g.stroke(); } /* 眼睛、胡须 */
});
/* 画一条：len 全长多少像素，a 朝哪（0 朝右），t 时间（摆尾用），n 花色，flat 压扁多少（池子是斜着看的） */
export function drawKoi(g, P, n, x, y, len, a, t, flat = 1, speed = 13) { const k = len / 72, f = ((Math.floor(t * speed) % FR) + FR) % FR, c = koiPic(P, n, f); g.save(); g.translate(x, y); if (flat !== 1) g.scale(1, flat); if (a) g.rotate(a); g.drawImage(c, -45 * k, -24 * k, 84 * k, 48 * k); g.restore(); }

/* 荷花，从旁边看，花心底下是 (0, 0)。o 开多大：0 花苞，1 全开。存 9 张 */
const PETAL = "M0 1Q-10.4 -9 -6 -20Q-3.4 -25.6 0 -29Q3.4 -25.6 6 -20Q10.4 -9 0 1Z";
const lotusPic = (P, q, z) => pic("lotus" + P.id + q + "z" + z, 76, 48, z, (g) => {
  g.translate(38, 41); const o = q / 8, G = g.createLinearGradient(0, 0, 0, -29); G.addColorStop(0, P.lotus[1]); G.addColorStop(0.45, P.lotus[1]); G.addColorStop(1, P.lotus[0]); const G2 = g.createLinearGradient(0, 0, 0, -29); G2.addColorStop(0, P.lotus[0]); G2.addColorStop(1, P.lotus[2]);
  const petal = (a, sx, sy, fill) => { g.save(); g.rotate(a); g.scale(sx, sy); const p = P2(PETAL); g.strokeStyle = P.lotus[2]; g.lineWidth = 1.5; g.stroke(p); g.fillStyle = fill; g.fill(p); g.strokeStyle = P.lotus[0]; g.globalAlpha = 0.7; g.lineWidth = 0.8; g.stroke(P2("M0 -5L0 -22M-2.6 -7Q-3.8 -14 -2 -20M2.6 -7Q3.8 -14 2 -20")); g.restore(); };
  if (o > 0.25) for (const i of [-3, 3]) petal(i / 3 * (0.3 + 1.16 * o), 0.82, 0.92 + 0.14 * o, G2);
  for (const i of [-2, 2, -1, 1, 0]) petal(i / 2 * (0.12 + 0.98 * o), 0.9, 1.1 - 0.05 * abs(i), G);
  if (o > 0.4) { const h = 9 + 3 * o; F(g, P.gold[2], `M-6 -3L-7.4 -${h}Q0 -${h + 5} 7.4 -${h}L6 -3Z`); for (let i = -3; i <= 3; i++) { g.strokeStyle = P.gold[0]; g.lineWidth = 1.1; g.beginPath(); g.moveTo(i * 1.3, -6); g.lineTo(i * 2.6, -h - 3.4 + abs(i)); g.stroke(); dot(g, P.gold[1], i * 2.6, -h - 3.6 + abs(i), 1.3); } }
  for (const i of [-2, 2, -1, 1]) petal(i / 2 * (0.28 + 1.16 * o), 0.86, 0.8 - 0.1 * o, G); petal(0, 0.86, o > 0.4 ? 0.52 - 0.06 * o : 1, G);
  F(g, P.leaf[2], "M-6 1.6Q0 -3.4 6 1.6Q0 5 -6 1.6Z");
});
/* s 大小（1 = 花瓣 29 高） */
export function lotus(g, P, x, y, s, o, a = 0, z = 3) { const q = clamp(Math.round(o * 8), 0, 8); g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s, s); g.drawImage(lotusPic(P, q, z), -38, -41, 76, 48); g.restore(); }
/* 荷叶，从上面看，圆的，缺一个口。r 半径，flat 压扁多少 */
const padPic = (P) => pic("pad" + P.id, 48, 48, 3, (g) => { g.translate(24, 24); const b = "M3 1.4L21 -6.4A22 22 0 1 0 21.4 5.2Z", G = g.createRadialGradient(-3, -3, 2, 0, 0, 22); G.addColorStop(0, P.leaf[1]); G.addColorStop(0.42, P.leaf[0]); G.addColorStop(1, P.leaf[0]); S(g, P.leaf[2], 2.4, b); F(g, "#000", b); g.fillStyle = G; g.fill(P2(b)); g.strokeStyle = P.leaf[1]; g.lineWidth = 0.9; g.globalAlpha = 0.75; g.beginPath(); for (let i = 1; i < 10; i++) { const a = 0.2 + i * (TAU - 0.5) / 10; g.moveTo(1, 0.4); g.lineTo(cos(a) * 18, sin(a) * 18); } g.stroke(); g.globalAlpha = 1; });
export function pad(g, P, x, y, r, a, flat = 1) { g.save(); g.translate(x, y); g.scale(1, flat); g.rotate(a); g.drawImage(padPic(P), -r * 12 / 11, -r * 12 / 11, r * 24 / 11, r * 24 / 11); g.restore(); }
/* 一瓣、一片鳞 */
const petalPic = (P) => pic("petal" + P.id, 16, 12, 4, (g) => { g.translate(8, 6); const b = "M-7 0Q-2 -6 5 -3Q8 0 5 3Q-2 6 -7 0Z"; S(g, P.lotus[2], 1, b); F(g, P.lotus[0], b); F(g, P.lotus[1], "M-7 0Q-2 -4 2 -1Q-1 3 -7 0Z"); });
const scalePic = (P, n) => pic("scale" + P.id + n, 14, 14, 4, (g) => { g.translate(7, 7); const c = n ? P.spot : P.gold, b = "M-5 -4.6Q0 -6.4 5 -4.6Q6.4 3 0 6Q-6.4 3 -5 -4.6Z"; S(g, c[2], 1.2, b); F(g, c[0], b); S(g, c[1], 1.1, "M-3 -3.2Q0 -4.4 3 -3.2M-2.6 0.4Q0 1.8 2.6 0.4"); });

/* ---------- 零碎 ---------- */
/* 顺着一串点画一条圆滑的线（不自己 beginPath）。first：从头开始 */
const flow = (g, L, first) => { if (first) g.moveTo(L[0][0], L[0][1]); else g.lineTo(L[0][0], L[0][1]); for (let i = 1; i < L.length - 1; i++) g.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2); const e = L[L.length - 1]; g.lineTo(e[0], e[1]); };
/* 四角星，两头尖 */
function stars(g, c, L) { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of L) if (r > 0.4) { const q = r * 0.2; g.moveTo(x, y - r); g.lineTo(x + q, y - q); g.lineTo(x + r, y); g.lineTo(x + q, y + q); g.lineTo(x, y + r); g.lineTo(x - q, y + q); g.lineTo(x - r, y); g.lineTo(x - q, y - q); g.closePath(); } g.fill(); }
/* 溅起来的水珠：n 颗，从 (x, y) 往上抛，W 往两边多开，V 往上多快；t 秒。先画深的再画亮的 */
function drops(g, P, x, y, t, n, s, W, V, dir = 0, T = 0.5) { if (t <= 0 || t >= T) return; const e = 1 - t / T; for (const [c, z, d] of [[P.water[0], 1, 0], [P.water[1], 0.62, -0.7]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n; i++) { const vx = (rnd(i, s) - 0.5) * 2 * W + dir * W * 0.8, vy = -V * (0.45 + 0.75 * rnd(i, s + 1)), X = x + vx * t, Y = y + vy * t + 520 * t * t, r = (1.7 + 2.3 * rnd(i, s + 2)) * z * (0.35 + 0.65 * e); if (Y > y + 3) continue; g.moveTo(X + r + d, Y + d); g.arc(X + d, Y + d, r, 0, TAU); } g.fill(); } }
/* 一圈水花：贴地一道矮水帘，上面一股一股往外甩，头圆根宽，有高有矮。R 半宽，H 多高，k 0～1 */
function crown(g, P, x, y, R, H, k, s, a = 1) {
  if (k >= 1) return; const up = sin(PI * Math.pow(k, 0.55)), w = R * (0.5 + 0.5 * out3(min(1, k * 2.4))), m = R > 70 ? 11 : 7, J = [];
  for (let i = 0; i < m; i++) { const u = (i + 0.5) / m * 2 - 1 + (rnd(i, s) - 0.5) * 0.6 / m, h = H * up * (1 - 0.45 * u * u) * (i % 2 ? 0.42 + 0.2 * rnd(i, s + 1) : 0.68 + 0.27 * rnd(i, s + 1)), b = w * 1.25 / m * (0.85 + 0.4 * rnd(i, s + 3)); J.push([x + u * w * 0.94, u * (6 + h * 0.62), h, b]); }
  const jets = (z, q) => { for (const [X, l, h, b0] of J) { const H1 = h * z, b = b0 * q, tx = X + l * z, ty = y - H1, r = max(0.6, b * 0.3), n = b * 0.3; g.moveTo(X - b, y + 3); g.bezierCurveTo(X - n, y - H1 * 0.25, X - n + l * 0.1, y - H1 * 0.7, tx - r, ty); g.arc(tx, ty, r, PI, TAU); g.bezierCurveTo(X + n + l * 0.3, y - H1 * 0.6, X + n, y - H1 * 0.2, X + b, y + 3); g.closePath(); } };
  fade(g, a * (1 - k ** 3), () => {
    const A = g.globalAlpha, sheet = (z, q) => { g.moveTo(x - w * q, y + 1); g.quadraticCurveTo(x - w * q * 0.9, y - H * up * z, x, y - H * up * z); g.quadraticCurveTo(x + w * q * 0.9, y - H * up * z, x + w * q, y + 1); g.quadraticCurveTo(x, y + 9, x - w * q, y + 1); };
    for (const [c, z, q, o] of [[P.water[2], 1.04, 1.22, 0.45], [P.water[0], 1, 1, 0.9], [P.water[1], 0.8, 0.6, 0.85]]) { g.globalAlpha = A * o; g.fillStyle = c; g.beginPath(); jets(z, q); g.fill(); g.beginPath(); sheet(0.34 * z * z, 0.94 + 0.05 * q); g.fill(); }
    g.globalAlpha = A; g.fillStyle = P.rim; g.beginPath(); J.forEach(([X, l, h], i) => { const r = 2.7 * (1 - k * 0.7) * (0.6 + 0.6 * rnd(i, s + 2)), Y = y - h - 5 - 11 * k * (1 + rnd(i, s + 4)); g.moveTo(X + l * 1.12 + r, Y); g.arc(X + l * 1.12, Y, r, 0, TAU); }); g.fill(); });
}
/* 飘的花瓣 / 鳞片：n 片，R 散多开 */
function flutter(g, img, x, y, k, n, R, s, h, dir = 0, fall = 34) { const q = out3(k); fade(g, 1 - k ** 3, () => { for (let i = 0; i < n; i++) { const a = rnd(i, s) * TAU, r = (0.4 + 0.6 * rnd(i, s + 1)) * R * q, t = k * 8 + i * 1.7; put(g, img, x + cos(a) * r + dir * R * 0.7 * q + sin(t) * 4 * k, y + sin(a) * r * 0.7 + fall * k * k, h * img.width / img.height, h, a + k * 4 * (i % 2 ? 1 : -1), 1, 0.35 + 0.65 * abs(cos(t))); } }); }

/* ---------- 荷花池 ----------
   p = { x, y, life }，rx、ry 是踩得进去的范围，open 花开多大（0～1），no 写几号（0 = 不写），hop 还能按闪避穿过去吗 */
const RIM = [[-0.72, 0.1, 0.3, 0.4], [-0.34, -0.5, 0.2, 2.2], [0.52, 0.42, 0.26, 3.6], [0.74, -0.24, 0.21, 5.1], [0.2, 0.72, 0.15, 1.2]]; /* 荷叶：在哪、多大、朝哪 */
const waterPic = (P, rx, ry) => pic("water" + P.id + rx, rx * 2 + 8, ry * 2 + 8, 2, (g, w, h) => { g.translate(w / 2, h / 2); g.save(); g.scale(1, ry / rx); const G = g.createRadialGradient(0, 0, 0, 0, 0, rx); G.addColorStop(0, P.water[2]); G.addColorStop(0.55, P.water[0]); G.addColorStop(0.9, P.water[0]); G.addColorStop(1, P.water[1]); g.fillStyle = G; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore(); });
function poolFx(g, P, p, R, a, i, dim) {
  const rx = R.rx, ry = R.ry, f = ry / rx, age = max(0, 8 - p.life), up = pop(seg(age, 0.02, 0.34)), end = min(1, p.life / 0.9), x = p.x, y = p.y - 1, t = a.an, s = abs(Math.round(p.x / 23)) % 7, m = s % 2 ? -1 : 1, no = R.no ? i + 1 : 0, open = a.open, grow = out3(seg(age, 0, 0.2)); if (up <= 0) return;
  fade(g, end * dim, () => {
    g.save(); g.translate(x, y); g.scale(grow, grow);
    fade(g, 0.93, () => g.drawImage(waterPic(P, rx, ry), -rx - 4, -ry - 4, rx * 2 + 8, ry * 2 + 8));
    if (open > 0.8) glow(g, P.water[1], 0, 0, rx * 0.95, 0.4 + 0.16 * sin(t * 5), f);
    g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.clip(); /* 水里的鱼、水纹，都不出圈 */
    for (let j = 0; j < 2; j++) { const u = (t * 0.55 + j * 0.5 + s * 0.13) % 1; ring(g, P.water[1], 0, 0, rx * (0.15 + 0.85 * u), 1.6, 0.55 * (1 - u), f); }
    for (let j = 0; j < 2; j++) { const b = m * t * (1 + 0.6 * open) + j * PI + s, r = rx * 0.56; drawKoi(g, P, j, cos(b) * r, sin(b) * r * f, rx * 0.5, b + m * D, t + j, f * 0.75 + 0.25 * f * abs(cos(b)), 9); }
    g.restore();
    g.strokeStyle = P.water[2]; g.lineWidth = 3.4; g.globalAlpha *= 1; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); g.strokeStyle = P.rim; g.lineWidth = 1.9; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); g.restore(); /* 亮边：踩得进去的地方到这里为止 */
    const big = ry > 20, A = [...RIM].sort((q, w) => q[1] - w[1]); for (const [u, v, r, b] of A) { const e = pop(seg(age, 0.06 + abs(u) * 0.12, 0.3 + abs(u) * 0.12)), X = x + u * m * rx * 0.94, Y = y + v * ry * 0.86; if (e > 0) pad(g, P, X, Y + 0.6 * sin(t * 1.7 + b), rx * r * e * (big ? 0.78 : 1), b * m, f * 1.15); }
    for (const [u, v, z] of [[-0.62, -0.16, 1], [0.66, 0.1, 0.84]]) { const e = pop(seg(age, 0.14, 0.42)); if (e > 0) { const X = x + u * m * rx * 0.94, Y = y + v * ry, w = 0.05 * sin(t * 1.9 + u * 5); if (open > 0.8) glow(g, P.lotus[0], X, Y - 10, 19, 0.55); lotus(g, P, X, Y, (big ? 0.78 : 0.7) * z * e * (1 - 0.14 * (1 - open)), open, w); } }
    if (no) { g.font = "bold 12px system-ui"; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 3.4; g.strokeStyle = P.water[2]; g.strokeText(String(no), x, y - 3); g.fillStyle = "#ffffff"; g.fillText(String(no), x, y - 3); }
    if (R.deep) { const k = (t * 0.7 + i * 0.4) % 1; ring(g, "#ffffff", x, y, rx * (1 - k), 1.6, 0.8, f); } /* 天赋「深潭」：水往里卷 */
  });
}
/* 池子边上一条小鱼往外蹦：现在按闪避还能穿过去 */
function hopFx(g, P, w, t, f) { const u = (t * 1.5) % 1, X = w.x + (u - 0.5) * 46, Y = w.y - 4 - 44 * sin(PI * u); if (u < 0.92) { drawKoi(g, P, 1, X, Y, 31, Math.atan2(-44 * PI * cos(PI * u), 46), t, 1, 16); } drops(g, P, w.x - 23, w.y, u * 0.6, 5, 3, 30, 90); if (u > 0.86) ring(g, P.rim, w.x + 21, w.y, 5 + 16 * seg(u, 0.86, 1), 1.6, 1 - seg(u, 0.86, 1), f); }

/* ---------- 水弹、花苞、瞄准 ---------- */
/* q = { x, y, a 往哪飞, heavy, big 大多少, t } */
function shotFx(g, P, q, i) {
  const { x, y, a, heavy } = q, z = q.big || 1;
  if (heavy) { glow(g, P.water[1], x, y, 30, 0.75); for (let j = 1; j < 5; j++) { const X = x - cos(a) * j * 8.5, Y = y - sin(a) * j * 8.5 + 1; dot(g, P.water[0], X, Y, 8.4 - j * 1.5); dot(g, P.water[1], X - 0.8, Y - 0.8, 4.4 - j * 0.8); } dot(g, P.water[2], x, y, 14.4); dot(g, P.water[0], x, y, 13); g.save(); g.beginPath(); g.arc(x, y, 13, 0, TAU); g.clip(); glow(g, P.water[1], x + 2, y + 4, 12, 0.7); g.restore(); lotus(g, P, x - cos(a + D) * 0 - cos(a) * 11, y - sin(a) * 11, 0.86, 0, a + D); dot(g, "#ffffff", x - 5, y - 6.4, 2); return; }
  const l = 31 * z; glow(g, P.water[1], x, y, 20 * z, 0.75);
  for (const [c, w, L, o] of [[P.water[2], 8.2, 27, 0.55], [P.water[0], 7, 24, 0.9], [P.water[1], 3.4, 19, 0.75]]) { const A = g.globalAlpha; g.globalAlpha = A * o; g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.fillStyle = c; g.beginPath(); g.moveTo(17, 0); g.bezierCurveTo(15, -w * 1.25, 2, -w * 1.2, -L, sin(q.t * 40) * 1.5); g.bezierCurveTo(2, w * 1.2, 15, w * 1.25, 17, 0); g.fill(); g.restore(); g.globalAlpha = A; }
  drawKoi(g, P, i % 2, x + cos(a) * 2 * z, y + sin(a) * 2 * z, l, a, q.t + i, 0.92, 26); g.strokeStyle = "#ffffff"; g.lineWidth = 1.3 * z; g.beginPath(); g.arc(x + cos(a) * 6 * z, y + sin(a) * 6 * z, 8.6 * z, a - 1.9, a - 0.9); g.stroke();
}
/* 只画给自己看的：池子会落在哪。from 从哪连过来，to 落点，rx、ry 池子多大。line = 开渠，画的是浪会冲到哪 */
export function koiAim(g, C, from, to, rx, ry, t = 0, ult = false) {
  const P = palOf(C), dx = to.x - from.x, dy = to.y - from.y, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), n = Math.floor(l / 17), sh = (t * 1.6) % 1; g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash([]);
  for (const [c, w] of [["rgba(8,40,52,0.7)", 5], ["#eafff9", 2.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < n; i++) { const d = (i + sh) * 17, X = from.x + cos(a) * d, Y = from.y + sin(a) * d; g.moveTo(X - cos(a) * 3 - sin(a) * 4, Y - sin(a) * 3 + cos(a) * 4); g.quadraticCurveTo(X + cos(a) * 4, Y + sin(a) * 4, X - cos(a) * 3 + sin(a) * 4, Y - sin(a) * 3 - cos(a) * 4); } g.stroke(); } /* 一片片鱼鳞往落点走 */
  g.setLineDash([7, 5]); for (const [c, w] of [["rgba(8,40,52,0.7)", 4.4], ["#eafff9", 2.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(to.x, to.y, rx, ry, 0, 0, TAU); g.stroke(); } g.setLineDash([]); fade(g, 0.6, () => { if (ult) drawKoi(g, P, 0, to.x, to.y, 40, a, t, 0.8); else lotus(g, P, to.x, to.y + 2, 0.72, 0.1); }); g.restore();
}

/* ---------- 开渠：一群锦鲤跟着浪 ----------
   q = { x, y, dir, depth, t }。浪头走多快、走多远跟原来一样：min(275, 55 + 900t) */
const FAR = 275, frontOf = (t) => min(FAR, 55 + 900 * t), SHOAL = [[8, 48, 0, 0.2], [36, 40, 1, 1.9], [60, 54, 0, 3.1], [88, 38, 2, 0.9], [112, 46, 1, 4.4], [140, 34, 0, 2.6], [30, 34, 2, 5.2], [78, 32, 1, 3.9]];
function waveFx(g, q, k, P, front) {
  const t = q.t, F0 = frontOf(t), land = seg(t, 0.24, 0.52), e = 1 - smooth(seg(t, 0.42, 0.72)); if (e <= 0) return;
  if (q.depth) return front ? null : depthFx(g, q, P, F0, land, e);
  g.save(); g.translate(q.x, q.y); g.scale(q.dir, 1); const h = 68 * out(seg(t, 0, 0.09)) * (1 - 0.86 * smooth(land)), tail = max(0, F0 - 178), w = sin(t * 30) * 2;
  if (!front) {
    fade(g, e, () => { /* 地上那条水：从脚下一直到浪头 */ g.fillStyle = P.water[0]; g.beginPath(); g.moveTo(-6, 3); g.quadraticCurveTo(F0 * 0.3, -13 + w, F0 * 0.6, -6 - w); g.lineTo(F0, -8); g.lineTo(F0 + 2, 4); g.quadraticCurveTo(F0 * 0.5, 8, -6, 3); g.fill(); g.strokeStyle = P.water[1]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-2, 0); g.quadraticCurveTo(F0 * 0.3, -14 + w, F0 * 0.6, -7 - w); g.stroke();
      for (const [c, z, dx, o] of [[P.water[2], 1.05, 0, 0.75], [P.water[0], 1, 3, 0.95], [P.water[1], 0.72, 0, 0.75]]) { const H = h * z, X = F0 + dx, A = g.globalAlpha; g.globalAlpha = A * o; g.fillStyle = c; g.beginPath(); g.moveTo(tail + (1 - z) * 90, 2); g.bezierCurveTo(X - 92 * z, 0, X - 74, -H * 1.02, X - 14, -H); g.bezierCurveTo(X + 16, -H * 0.98, X + 22, -H * 0.5, X + 3, -H * 0.42); g.bezierCurveTo(X + 6, -H * 0.62, X - 18, -H * 0.66, X - 14, -H * 0.3); g.quadraticCurveTo(X - 10, -4, X + 5, 3); g.closePath(); g.fill(); g.globalAlpha = A; }
      g.strokeStyle = "#ffffff"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(F0 - 70, -h * 0.62); g.quadraticCurveTo(F0 - 48, -h * 0.99, F0 - 12, -h); g.quadraticCurveTo(F0 + 16, -h * 0.96, F0 + 13, -h * 0.58); g.stroke(); });
    for (let i = 0; i < 6; i++) dot(g, "#ffffff", F0 + 12 - rnd(i, 3) * 34 + 5 * sin(t * 26 + i), -h * (0.62 + 0.5 * rnd(i, 4)), (3.6 - 2 * rnd(i, 5)) * (1 - land)); /* 浪尖的沫 */
  }
  SHOAL.forEach(([lag, len, n, ph], i) => { if ((i > 5) !== !!front) return; const dive = seg(t, 0.25 + lag * 0.0007, 0.42 + lag * 0.0011), X0 = F0 - lag - 6, X = lerp(X0, FAR - 4 + (i - 4) * 5, dive), hop = abs(sin(t * 13 + ph)), H = (front ? 20 : 26) + (22 + 14 * rnd(i, 8)) * hop, Y = -H * out(seg(t, 0, 0.07)) * (1 - dive ** 1.6) - (front ? 0 : 6) * (1 - dive); if (X0 < -14) return; const a = lerp(-0.5 * cos(t * 13 + ph) * sign(sin(t * 13 + ph)), 1.15, dive); fade(g, min(1, (X0 + 20) / 30) * (1 - seg(dive, 0.7, 1)), () => drawKoi(g, P, n, X, Y, len, a, t + i * 0.13, 0.95, 24)); });
  g.restore(); if (!front && land > 0) { const X = q.x + q.dir * FAR; crown(g, P, X, q.y, 46, 44, seg(t, 0.24, 0.6), 4); drops(g, P, X, q.y - 6, t - 0.24, 14, 5, 150, 230, q.dir * 0.3); }
}
/* 忍斗里往里、往外推：从上面看，一条水带，鱼头朝着推的方向 */
function depthFx(g, q, P, F0, land, e) { const s = q.dir * 0.58, t = q.t, Y = F0 * s, w = 46; g.save(); g.translate(q.x, q.y); fade(g, e, () => { for (const [c, z, o] of [[P.water[2], 1.06, 0.7], [P.water[0], 1, 0.9]]) { const A = g.globalAlpha; g.globalAlpha = A * o; g.fillStyle = c; g.beginPath(); g.moveTo(-w * 0.5 * z, 0); g.quadraticCurveTo(-w * 1.1 * z, Y * 0.6, -w * z, Y * 0.92); g.quadraticCurveTo(0, Y * 1.14, w * z, Y * 0.92); g.quadraticCurveTo(w * 1.1 * z, Y * 0.6, w * 0.5 * z, 0); g.closePath(); g.fill(); g.globalAlpha = A; } for (const [d, l] of [[0, 4], [-0.16, 2.6], [-0.34, 1.8]]) { g.strokeStyle = d ? P.water[1] : "#ffffff"; g.lineWidth = l * (1 - 0.7 * land); g.beginPath(); g.moveTo(-w * 0.96, Y * (0.9 + d)); g.quadraticCurveTo(0, Y * (1.13 + d), w * 0.96, Y * (0.9 + d)); g.stroke(); } }); SHOAL.forEach(([lag, len, n], i) => { const y = (F0 - lag * 0.9 - 14) * s; if (y * q.dir < 2) return; fade(g, e * (1 - seg(land, 0.6, 1)), () => drawKoi(g, P, n, ((i % 3) - 1) * 25 + 5 * sin(t * 11 + i), y, len * 0.72, q.dir * D + 0.2 * sin(t * 12 + i), t + i * 0.13, 1, 24)); }); g.restore(); if (land > 0) drops(g, P, q.x, q.y + FAR * s, t - 0.24, 10, 5, 120, 160); }

/* ---------- 瞬移：一条大锦鲤游过去 ----------
   水痕一上来就从头连到尾（那一下连线上的人已经被打到了），鱼 0.17 秒到 */
function swimFx(g, q, k, P) { const t = q.t, x0 = q.x0, y0 = q.y0 - 19, x1 = q.x1, y1 = q.y1 - 19, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), u = out(seg(t, 0, 0.17)), e = 1 - smooth(seg(t, 0.12, q.T));
  g.save(); g.translate(x0, y0); g.rotate(a); fade(g, e, () => { for (const [c, w, o] of [[P.water[2], 17, 0.55], [P.water[0], 13, 0.9], [P.water[1], 6.4, 0.85], ["#ffffff", 2.2, 0.95]]) { const A = g.globalAlpha, W = w * (0.45 + 0.55 * e); g.globalAlpha = A * o; g.fillStyle = c; g.beginPath(); const n = max(4, Math.round(l / 24)), L = [], M = []; for (let i = 0; i <= n; i++) { const X = i / n * l, h = W / 2 * min(1, X / 30 + 0.2, (l - X) / 14 + 0.4), m = 3 * sin(i * 1.05 + t * 32); L.push([X, m - h]); M.push([X, m + h]); } flow(g, L, true); flow(g, M.reverse()); g.closePath(); g.fill(); g.globalAlpha = A; } }); g.restore();
  if (u < 1) { const X = lerp(x0, x1, u), Y = lerp(y0, y1, u); glow(g, P.water[1], X, Y, 46, 0.8); for (let i = 2; i > 0; i--) { const v = max(0, u - i * 0.13); fade(g, 0.3 / i, () => drawKoi(g, P, 0, lerp(x0, x1, v), lerp(y0, y1, v), 86, a, t, 0.95, 30)); } drawKoi(g, P, 0, X, Y, 92, a, t, 0.95, 30); }
  crown(g, P, x0, q.y0, 40, 40, seg(t, 0, 0.34), 2); drops(g, P, x0, q.y0 - 4, t, 9, 1, 90, 190); if (t > 0.1) { crown(g, P, x1, q.y1, 48, 62, seg(t, 0.1, 0.46), 6); drops(g, P, x1, q.y1 - 8, t - 0.1, 14, 7, 130, 260); }
}
/* 归潮：身后开一朵大荷花，三条锦鲤跃过去 */
function lifeFx(g, q, k, P) { const t = q.t, e = 1 - smooth(seg(t, 0.95, 1.35)), o = pop(seg(t, 0.06, 0.5)); if (e <= 0) return; fade(g, e, () => { glow(g, P.lotus[0], q.x, q.y - 62, 128, 0.7 * o); ring(g, P.rim, q.x, q.y, 40 + 88 * out(seg(t, 0, 0.5)), 4 * (1 - seg(t, 0, 0.5)), 1 - seg(t, 0, 0.5), 0.17); lotus(g, P, q.x, q.y - 4, 3 * (0.4 + 0.6 * o), min(1, o), 0, 9); }); }
function leapFx(g, q, k, P) { const t = q.t; for (let i = 0; i < 3; i++) { const u = seg(t, 0.05 + i * 0.15, 0.62 + i * 0.15); if (u <= 0 || u >= 1) continue; const d = i % 2 ? -1 : 1, W = 74 + i * 12, H = 116 + i * 16, X = q.x + d * (u * 2 - 1) * W, Y = q.y - 4 - H * sin(PI * u); fade(g, min(1, u * 8, (1 - u) * 8), () => drawKoi(g, P, i, X, Y, 54 - i * 5, Math.atan2(-H * PI * cos(PI * u), d * 2 * W), t + i, 1, 20)); } crown(g, P, q.x, q.y, 74, 54, seg(t, 0, 0.45), 3); drops(g, P, q.x, q.y - 10, t, 20, 8, 190, 300, 0, 0.7); flutter(g, petalPic(P), q.x, q.y - 70, seg(t, 0.15, 1.35), 12, 96, 5, 9, 0, 66); }

/* ---------- 小的 ---------- */
/* 打中：小鱼从身上窜过去，溅一圈水，掉几片花瓣 */
function hitFx(g, q, k, P) { const b = q.big, e = 1 - k, a = q.a, t = q.t; if (!q.few) glow(g, P.water[1], q.x, q.y, 27 * b, e * 0.85); ring(g, P.rim, q.x, q.y, (7 + 21 * out(k)) * b, 3.4 * e, e * 1.2, 0.82); const u = out(k), dir = q.dir || 1; fade(g, 1 - smooth(seg(k, 0.55, 1)), () => drawKoi(g, P, q.n, q.x + dir * (-14 + 40 * u) * b, q.y - 20 * sin(PI * min(1, k * 1.05)) * b + 8 * k, 30 * b, (dir > 0 ? 0 : PI) + dir * (-0.75 + 1.5 * k), q.t + q.s, 0.95, 26)); drops(g, P, q.x, q.y, t, q.few ? 4 : 9, q.s, 95 * b, 150 * b, dir * 0.5, q.T); if (!q.few) flutter(g, b > 1 ? petalPic(P) : scalePic(P, 1), q.x, q.y, k, b > 1 ? 5 : 3, 30 * b, q.s, b > 1 ? 8 : 6, dir * 0.6); }
/* 池子冒出来：R 打得到（推得开）多远，水花就开多大 */
function bornFx(g, q, k, P) { const t = q.t; ring(g, P.rim, q.x, q.y, 22 + (q.R - 22) * out(seg(t, 0, 0.26)), 4.4 * (1 - seg(t, 0.05, 0.42)), 1 - seg(t, 0.1, 0.42), 0.17); if (q.kind === "ult") return; crown(g, P, q.x, q.y, q.R * 0.94, q.kind === "hurt" ? 58 : 72, seg(t, 0, 0.46), q.s); drops(g, P, q.x, q.y - 8, t, 18, q.s, q.R * 1.9, 270); flutter(g, petalPic(P), q.x, q.y - 34, k, 7, q.R * 0.8, q.s, 9, 0, 40); if (q.kind === "hurt") for (const d of [-1, 1]) { const u = out(seg(t, 0, 0.3)); fade(g, 1 - seg(t, 0.2, 0.42), () => drawKoi(g, P, d > 0 ? 0 : 1, q.x + d * (18 + (q.R - 34) * u), q.y - 34 - 10 * sin(PI * u), 50, d > 0 ? 0 : PI, t, 0.95, 26)); } }
/* 池子被对手砸没了 */
function breakFx(g, q, k, P) { crown(g, P, q.x, q.y, 56, 34, k, q.s, 0.9); drops(g, P, q.x, q.y - 4, q.t, 14, q.s, 160, 200); flutter(g, petalPic(P), q.x, q.y - 12, k, 10, 62, q.s, 9, 0, 22); }
/* 闪避：一道水往后拖，旁边两条小鱼陪着 */
function dashFx(g, q, k, P) { const t = q.t, a = min(1, t / 0.03) * (1 - seg(t, q.end, q.end + 0.18)); if (a <= 0) return; const dx = q.cx - q.x0, dy = q.cy - q.y0, l = min(118, Math.hypot(dx, dy) + 24), b = l > 26 ? Math.atan2(dy, dx) : q.f > 0 ? 0 : PI; g.save(); g.translate(q.cx, q.cy); g.rotate(b); const A = g.globalAlpha, w = sin(t * 34) * 4; for (const [c, z, o] of [[P.water[2], 1.1, 0.5], [P.water[0], 0.92, 0.85], [P.water[1], 0.5, 0.8], ["#ffffff", 0.14, 0.95]]) { g.globalAlpha = A * a * o; g.fillStyle = c; g.beginPath(); g.moveTo(16, -22 * z); g.bezierCurveTo(-14, -33 * z + w, -l * 0.5, -17 * z - w, -l, -6 * z + w); g.lineTo(-l * 0.84, 1); g.lineTo(-l * 0.97, 10 * z - w); g.bezierCurveTo(-l * 0.5, 22 * z, -14, 33 * z - w, 16, 22 * z); g.quadraticCurveTo(26, 0, 16, -22 * z); g.fill(); } g.globalAlpha = A * a; for (const [d, n, L] of [[-1, 1, 12], [1, 0, 34]]) drawKoi(g, P, n, -L, d * (25 + 3 * sin(t * 20 + d)), 32, 0.1 * d * sin(t * 18), t + d, 0.9, 26); g.restore(); }
/* 二段跳：踩一片荷叶，荷叶往下一沉 */
function stepFx(g, q, k, P) { const Y = q.y + 6 + 22 * k, e = 1 - smooth(seg(k, 0.5, 1)); ring(g, P.rim, q.x, Y, 18 + 30 * out(k), 3.2 * (1 - k), 1 - k, 0.28); fade(g, e, () => pad(g, P, q.x, Y, 25 - 4 * k, 0.6 + k * 0.8 * q.f, 0.34)); drops(g, P, q.x, Y - 2, q.t, 9, q.s, 90, 130); }
function rippleFx(g, q, k, P) { ring(g, P.water[1], q.x, q.y, q.R * out(k), 2.4 * (1 - k), 1 - k, 0.2); ring(g, P.rim, q.x, q.y, q.R * 0.55 * out(k), 1.6 * (1 - k), 1 - k, 0.2); if (q.n) drops(g, P, q.x, q.y - 1, q.t, q.n, q.s, 60, 90, -q.f * 0.7, q.T); }
/* 下砸：水花甩到打得到的地方，四条鱼贴着地往外窜 */
function slamFx(g, q, k, P, front) { const t = q.t, r = q.R * out3(min(1, t / 0.24)); if (!front) { ring(g, P.water[1], q.x, q.gy + 1, r, 5.4 * (1 - seg(t, 0.1, 0.5)), 1 - seg(t, 0.15, 0.5), 0.1); ring(g, P.rim, q.x, q.gy + 1, r * 0.72, 3 * (1 - seg(t, 0.1, 0.5)), 1 - seg(t, 0.1, 0.45), 0.1); glow(g, P.water[1], q.x, q.gy - 8, 90, 0.6 * (1 - seg(t, 0, 0.4)), 0.6); crown(g, P, q.x, q.gy, r, 60, seg(t, 0, 0.5), q.s, 0.92); return; } for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, far = i > 1 ? 0.6 : 0.96, x = q.x + d * max(0, r * far - 16); fade(g, 1 - seg(t, 0.28, 0.5), () => drawKoi(g, P, i % 3, x, q.gy - 9 - (i > 1 ? 9 : 0) - 14 * sin(PI * min(1, t / 0.4)), i > 1 ? 32 : 42, (d > 0 ? 0 : PI) + d * (-0.4 + t * 1.8), t + i, 0.9, 26)); } drops(g, P, q.x, q.gy - 4, t, 20, q.s, q.R * 1.9, 250, 0, 0.6); flutter(g, petalPic(P), q.x, q.gy - 24, k, 8, q.R * 0.8, q.s, 8, 0, 26); }
/* 挨打：掉几片鳞 */
function scaleFx(g, q, k, P) { flutter(g, scalePic(P, 1), q.x, q.y, k, q.n, 38, q.s, 8, q.dir, 54); flutter(g, scalePic(P, 0), q.x, q.y, k, 2, 30, q.s + 3, 7, q.dir, 54); }
/* 回溯：掉的鳞长回来，金的，往身上收 */
function healFx(g, q, k, P) { const u = 1 - out(k), L = []; glow(g, P.gold[0], q.x, q.y - 48, 52, 0.6 * sin(PI * k)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + k * 2.4, r = 8 + 52 * u; const X = q.x + cos(a) * r, Y = q.y - 48 + sin(a) * r * 0.9 - 10 * k; if (i % 2) put(g, scalePic(P, 0), X, Y, 9, 9, a); else L.push([X, Y, 6 * sin(PI * k)]); } stars(g, P.spark, L); }
/* 倒下以后：脚边一汪水，荷花合上，两条鱼围着转一圈，再慢慢沉下去 */
function bedFx(g, q, P, t0, front) {
  const t = q.t, e = q.end != null ? 1 - seg(t, q.end, q.end + 0.25) : 1, u = out3(seg(t, 0.2, 0.8)), x = q.x - q.f * 30, y = q.gy + 3;
  fade(g, e * min(1, seg(t, 0.2, 0.5) * 1.4), () => {
    if (front) { pad(g, P, x + q.f * 6 * u, y + 7.4, 17 * u, 1, 0.2); lotus(g, P, x + q.f * 62 * u, y + 5, 0.62 * u, 1 - smooth(seg(t, 0.9, 1.9))); return; }
    g.save(); g.translate(x, y); g.scale(u * 1.2, u); g.drawImage(waterPic(P, 60, 10), -64, -14, 128, 28); g.restore(); for (let j = 0; j < 2; j++) { const v = (t0 * 0.4 + j * 0.5) % 1; ring(g, P.water[1], x, y, 70 * u * v, 1.5, 0.7 * (1 - v), 0.15); } for (let j = 0; j < 2; j++) { const b = t0 * 0.8 + j * PI; drawKoi(g, P, j, x + cos(b) * 58 * u, y + 1 + sin(b) * 6.4 * u, 28, b + D, t0 + j, 0.2, 7); } });
  if (front && t < 0.7) drops(g, P, x, y - 6, t - 0.28, 14, 4, 130, 180);
}
function petalsFx(g, q, k, P) { flutter(g, petalPic(P), q.x, q.y, k, q.n, q.R, q.s, 9, q.dir || 0, q.fall ?? 40); }
const DRAW = { hit: hitFx, wave: waveFx, swim: swimFx, life: lifeFx, leap: leapFx, born: bornFx, break: breakFx, dash: dashFx, step: stepFx, ripple: rippleFx, slam: slamFx, scale: scaleFx, heal: healFx, petals: petalsFx };

/* ---------- 出手（strikes.js 的 FINS 叫）----------
   杖头划过去的一条鳍：T 是杖头走过的点（尾巴在前），k 还剩多浓 */
export function finTrail(g, C, T, k, t) { const P = palOf(C), n = T.length - 1; if (n < 2) return; const N = T.map((p, i) => { const a = T[max(0, i - 1)], b = T[min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), side = (s, w) => T.map((p, i) => { const u = i / n, d = (w * sin(PI * min(1, u * 0.82 + 0.05)) + 1.8 * sin(i * 1.05 + t * 34) * u) * s; return [p[0] + N[i][0] * d, p[1] + N[i][1] * d]; }); for (const [c, w, o] of [[P.water[0], 9, 0.6], [P.spot[0], 6.6, 0.9], [P.body[1], 3.6, 0.95], [P.spot[1], 1.2, 1]]) fade(g, o * k, () => { g.fillStyle = c; g.beginPath(); flow(g, side(1, w), true); flow(g, side(-1, w * 0.6).reverse()); g.closePath(); g.fill(); }); }
/* 杖头那一下：荡开一圈水纹，甩几滴水 */
export function tipSplash(g, C, x, y, age, up) { const P = palOf(C), k = age / 0.26; if (k <= 0 || k >= 1) return; for (const d of [0, 0.32]) { const e = clamp(k * 1.35 - d, 0, 1); if (e) { const A = g.globalAlpha; g.globalAlpha = A * (1 - e); g.strokeStyle = d ? P.rim : P.water[1]; g.lineWidth = 3 * (1 - e) + 0.5; g.beginPath(); g.ellipse(x + 7 + 8 * e, y, 5 + 7 * e, 8 + 15 * e, 0, 0, TAU); g.stroke(); g.globalAlpha = A; } } drops(g, P, x + 4, y, age, 7, 2, 80, up ? 170 : 90, 0.9, 0.26); fade(g, 1 - k, () => put(g, petalPic(P), x + 60 * k, y - 16 * k * (up ? 2 : 1) + 30 * k * k, 12, 9, k * 5)); }

export function koiHit(o, x, y, big = 1, dir = 0) {
  const a = o.koifx; if (!a || !o._koi) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++;
  a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 18, y: y + (rnd(a.n, 2) - 0.5) * 22, t: 0, T: big > 1 ? 0.48 : 0.36, big, dir, n: a.n % 3, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).koi(big > 1 ? "thump" : "hit");
}
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; for (let n = 0; n < 3; n++) for (let f = 0; f < FR; f++) koiPic(P, n, f); for (let q = 0; q < 9; q++) lotusPic(P, q, 3); lotusPic(P, 8, 9); padPic(P); petalPic(P); scalePic(P, 0); scalePic(P, 1); warmMoves(P); }

/* ---------- 每帧看一眼在干什么 ----------
   R.st() = { pools [{ x, y, life }], shots [{ x, y, a, heavy, big, t }], flow 正在冲的浪, shift 刚瞬移（从大往小数）, line 瞬移的连线, cd 传送还要冷却几秒（null = 不知道，自己记）, lives 归潮还能用几次（null = 同上）, belt, near 最近的对手多远, aim 正在瞄水潭放哪 } */
const RISE = 0.2, WIN = 1.5;
function tick(o, R) {
  const P = palOf(o.C); let a = o.koifx; if (a && o.anim === a.an && a.P === P) return a; const n = R.st();
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.koifx = { ...moves0(o.anim), fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, hp: o.hp, shift: n.shift, line: n.line, cd: n.cd || 0, lives: n.lives ?? 1, open: 0.45, known: n.pools.map((p) => ({ x: p.x, y: p.y, life: p.life })), heavy: [], flowT: n.flow ? n.flow.t : 9, rise: 9, hurtT: 9, win: null, P }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; a.now = n; const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).koi(k), f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; };
  a.rise += dt; a.hurtT += dt; a.cd = n.cd != null ? n.cd : max(0, a.cd - dt); if (n.lives != null) a.lives = n.lives;
  if (o.hp < a.hp - 0.5) a.hurtT = 0;
  /* 瞬移：shift 一下子跳上去。有连线 = 穿水潭，没有 = 归潮 */
  if (n.shift > a.shift + 0.12) { a.rise = 0; a.win = null; const L = n.line; if (L && L.life > 0.2) { if (n.cd == null) a.cd = n.belt ? 1 : 2; add("swim", 0.4, { x0: L.from.x, y0: L.from.y, x1: L.to.x, y1: L.to.y }); say("warp"); if (o.hp > a.hp + 0.5) add("heal", 0.6, { hold: true }); } else { if (n.lives == null) a.lives = 0; add("life", 1.35, { x: o.x, y: o.y }); add("leap", 1.35, { x: o.x, y: o.y }); say("life"); } a.x = o.x; }
  a.shift = n.shift;
  /* 开渠：来了一道新的浪 */
  const w = n.flow; if (w && w.t < a.flowT - 0.03) { a.fx = a.fx.filter((q) => q.k !== "wave" || q.t < 0.3); add("wave", 0.72, { x: w.x, y: w.y, dir: w.dir, depth: w.depth, t: w.t }); a.win = { x: null, t: WIN + 0.24 }; say("wave"); } a.flowT = w ? w.t : 9;
  if (a.win && (a.win.t -= dt) <= 0) a.win = null;
  /* 池子：新冒出来的、被砸掉的 */
  const near = (L, p) => L.some((q) => abs(q.x - p.x) < 7 && abs(q.y - p.y) < 7); let fresh = 0;
  for (const p of n.pools) if (p.life > 7.4 && !near(a.known, p)) { fresh++; const hv = a.heavy.some((q) => abs(q - p.x) < 40), wv = a.fx.find((q) => q.k === "wave" && q.t < 0.5), ult = !hv && wv && (wv.depth ? abs(wv.x - p.x) < 40 : abs(wv.x + wv.dir * FAR - p.x) < 130), hurt = !hv && !ult && a.hurtT < 0.2; add("born", hurt || hv ? 0.6 : 0.45, { x: p.x, y: p.y, kind: hv ? "heavy" : ult ? "ult" : hurt ? "hurt" : "heavy", R: hv ? R.blast || 86 : ult ? R.rx : hurt ? 110 : 86 }); if (ult && a.win) { a.win.x = p.x; a.win.y = p.y; } say(ult ? "dive" : "splash"); }
  for (const p of a.known) if (p.life > 0.3 && !near(n.pools, p) && fresh === 0 && a.rise > 0.05 && abs(p.x - o.x) < 1400) { add("break", 0.6, { x: p.x, y: p.y }); say("break"); } /* 被新池子顶掉的不算，那边自己有水花 */
  a.known = n.pools.map((p) => ({ x: p.x, y: p.y, life: p.life })); a.heavy = n.shots.filter((q) => q.heavy).map((q) => q.tx ?? q.x); if (a.win && a.win.x != null && !near(n.pools, a.win)) a.win = null;
  const want = n.pools.length > 1 ? (a.cd > 0 ? 0 : 1) : 0.45; a.open += clamp(want - a.open, -dt * 5, dt * 4);
  /* 挨打：掉几片鳞 */
  a.lost = max(0, (a.lost || 0) - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.18; add("scale", 0.7, { y: o.y - 46, n: min(8, 3 + Math.round((a.hp - o.hp) / max(1, o.max) * 26)), dir: -f * 0.6 }); } a.hp = o.hp;
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { end: 9, x0: o.x, y0: o.y - 38, cx: o.x, cy: o.y - 38 }); if (o.ground) add("ripple", 0.4, { y: o.y, R: 34, n: 6 }); say("dash"); }
    else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.72, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, y: o.y, gy }; add("petals", 1.2, { y: o.y - 50, n: 12, R: 66, fall: 60 }); say("out"); }
  }
  if (a.bed) { a.bed.t += dt; if (down) { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.25) a.bed = null; }
  if (a.dash) { const q = a.dash; if (abs(o.x - q.cx) > 90) { q.end = q.t; a.dash = null; } else { q.cx = o.x; q.cy = o.y - 38; } }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("step", 0.5); say("step"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge" && a.rise > 0.3) add("ripple", 0.42, { R: 40, n: 5 }); a.jumps = j; a.ground = o.ground;
  koiMoves(o, a, n, dt, down, add, say); a.x = o.x;
  for (const q of a.fx) if (q.hold) { q.x = o.x; q.y = o.y; } a.st = o.st; const rg = o.rig; if (rg) rg.koi = a; return a;
}
/* 刚瞬移：人还有多少在水里（0 = 全出来了，1 = 全在水里） */
export const koiSink = (o) => { const a = o.koifx; return !a || a.rise >= RISE ? 0 : 0.66 * (1 - out(a.rise / RISE)); };
const show = (g, q, cam, P, x) => { g.save(); g.lineCap = "round"; g.lineJoin = "round"; if (cam) g.translate(-cam, 0); (DRAW[q.k] || MOVE_FX[q.k])(g, q, clamp(q.t / q.T, 0, 1), P, x); g.restore(); };
const each = (g, a, L, cam, x) => { for (const k of L) for (const q of a.fx) if (q.k === k) show(g, q, cam, a.P, x); };
/* 攒了几格大招就游几条小鱼，绕着转：转到后面的在人后面画，前面的在人前面画 */
function escort(g, a, o, x, y, front) { const m = min(3, Math.floor(o.en / 100 + 0.001)); if (!m || !(o.hp > 0) || a.rise < 0.1) return; for (let i = 0; i < m; i++) { const b = a.an * 1.9 + i * TAU / 3, d = sin(b); if (d > 0 !== front) continue; const X = x + cos(b) * 37, Y = y - 34 + d * 10 + 5 * sin(a.an * 2.3 + i * 2); glow(g, a.P.water[1], X, Y, 15, 0.5); drawKoi(g, a.P, i, X, Y, 28 + 3 * d, Math.atan2(cos(b) * 10, -sin(b) * 37), a.an + i * 0.3, 1, 12); } }

/* 最底下：荷花池。clip(p) 可以把水裁到墙边 */
export function koiPools(g, o, cam, R) {
  const a = tick(o, R), n = a.now, P = a.P; g.save(); if (cam) g.translate(-cam, 0); const RR = { rx: R.rx, ry: R.ry, no: !isFoe(o.C), deep: n.deep };
  n.pools.forEach((p, i) => { g.save(); if (R.clip) R.clip(g, p); poolFx(g, P, p, RR, a, i, n.dim && i === 0 && n.pools.length > 1 ? 0.35 : 1); g.restore(); }); if (a.win && a.win.x != null && a.win.t < WIN - 0.1) hopFx(g, P, a.win, a.an, R.ry / R.rx); g.restore();
}
/* 水弹、花苞、浪 */
export function koiWater(g, o, cam, R) { const a = tick(o, R); each(g, a, ["wave", "born", "break", "swim"], cam, false); g.save(); if (cam) g.translate(-cam, 0); a.now.shots.forEach((q, i) => shotFx(g, a.P, q, i)); g.restore(); }
/* 怪和对手都没画的时候先画：归潮的大荷花 */
export function koiBack(g, o, cam, R) { const a = tick(o, R); each(g, a, ["life"], cam); }
/* 人画之前 */
export function koiUnder(g, o, cam) { const a = o.koifx; if (!a) return; const x = o.x - cam, y = o.y; if (a.bed) { g.save(); if (cam) g.translate(-cam, 0); bedFx(g, a.bed, a.P, a.an, false); g.restore(); } if (o.en >= 100 && o.hp > 0) glow(g, a.P.glow, x, y - 50, 46, 0.26 + 0.07 * sin(a.an * 5)); if (o.hp > 0) { g.save(); if (cam) g.translate(-cam, 0); koiSeat(g, a, o); koiWake(g, a, o); g.restore(); } each(g, a, ["bud", "wade", "slam", "ripple", "step", "dash"], cam, false); escort(g, a, o, x, y, false); }
/* 倒下以后那一汪水在 koiUnder 里（垫在身子下面），这里是漂在身前的荷叶和荷花 */
export function koiBed(g, o, cam) { const a = o.koifx; if (!a || !a.bed) return; g.save(); if (cam) g.translate(-cam, 0); bedFx(g, a.bed, a.P, a.an, true); g.restore(); }
/* 人画完以后 */
export function koiOver(g, o, cam) { const a = o.koifx; if (!a) return; each(g, a, ["slam", "wave"], cam, true); each(g, a, ["leap", "heal", "scale", "petals", "burst", "twinkle", "flee", "hit"], cam); escort(g, a, o, o.x - cam, o.y, true); }
