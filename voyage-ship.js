/* 皮肤「远航」（霍纳，2026-12-31）里的船：两套颜色、存图的小工具、船帆、桅杆、浪、船头、大船、甲板。
   人的样子在 voyage-huona.js，特效在 voyage-huona-fx.js，两边都从这里拿。
   船帆是一格一格的硬帆：一道刻痕升一格，五格满帆。lift 是升到第几格（可以是小数，正在升、正在落）。背上、手里、插在地上都用 drawSail 一份。
   说明一律用块注释。 */
import { shade } from "./hair.js?v=1798850451";
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v));

/* 两套颜色。[面, 亮, 暗] */
const MINE = { id: "a", coat: ["#27456f", "#4672a6", "#172b49"], lapel: ["#f4ecda", "#ffffff", "#cfc2a4"], red: ["#b0432f", "#de6b4a", "#7a2a20"], wood: ["#8f6238", "#c39257", "#56381f"], sail: ["#f1e5c8", "#fffaec", "#cbb891"], mark: "#d2452f", bat: "#7a5330", sea: ["#2b79b4", "#74cdea", "#174a7c"], foam: "#f3fdff", lamp: ["#ffb648", "#ffe29a", "#fffadf"], rope: "#d9bf8c", iron: ["#7f8a99", "#c3ccd8", "#474f5c"], line: "#101a2c", rim: null, bead: "#d3a566" };
/* 对手：幽灵船。黑帆、绿灯、暗绿的海 */
const FOE = { id: "b", coat: ["#2b3a40", "#56737a", "#141d21"], lapel: ["#a9bdb0", "#d8e8dc", "#6d8377"], red: ["#2f6a58", "#5fb596", "#17382e"], wood: ["#45484c", "#73797c", "#1f2225"], sail: ["#2b2c3b", "#4a4c62", "#15151f"], mark: "#52f0a0", bat: "#0d0e14", sea: ["#1f6a5f", "#57c9a4", "#0f3a36"], foam: "#d6ffe9", lamp: ["#3fe58c", "#a6ffcb", "#f0fff6"], rope: "#7f8d80", iron: ["#5d6a68", "#a3b5b0", "#2b3331"], line: "#05100e", rim: "#5fd6a0", bead: "#8fb0a0" };
export const isFoe = (C) => !!C && C.cloak !== "#3a5878"; /* 看披风颜色认是不是对手；改霍纳的 colors.cloak 时这里要一起改 */
export const palOf = (C) => (isFoe(C) ? FOE : MINE);

/* ---------- 画一次存成图 ---------- */
const pics = new Map();
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
const paths = new Map();
export const path = (d) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
export const fill = (g, c, d) => { g.fillStyle = c; g.fill(path(d)); };
export const line = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(path(d)); };
export const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const seg = (g, c, w, a, b) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
const poly = (g, c, L) => { g.fillStyle = c; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
/* 一团光。a 多亮，sy 压扁多少 */
export function glow(g, col, x, y, r, a = 1, sy = 1) {
  if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a);
  g.drawImage(pic("glow" + col, 64, 64, 1, (c) => { const G = c.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, col); G.addColorStop(0.4, col + "77"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 64, 64); }), x - r, y - r * sy, r * 2, r * 2 * sy); g.globalAlpha = A;
}

/* ---------- 桅杆 ----------
   从 a（底）到 b（顶）。顶上一盏小灯、一条小飘带。lit 0~1 灯多亮，w 多粗 */
export function drawMast(g, P, a, b, { w = 3.2, an = 0, run = 0, lit = 0.35, side = -1 } = {}) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = cos(t), s = sin(t), at = (d, v = 0) => [b[0] + c * d - s * v, b[1] + s * d + c * v]; g.lineCap = "round";
  const p0 = at(2), F = 4 + run * 8; /* 飘带：从杆顶往后飘 */ g.fillStyle = P.mark; g.beginPath(); g.moveTo(...at(3.4)); const e = (k, d) => { const q = at(3.4 - k * 1.5 + d); return [q[0] + side * k * 13 * 1, q[1] + sin(an * F - k * 2.4) * 2.2 * k + k * 1.5]; }; g.quadraticCurveTo(...e(0.5, 1.4), ...e(1, 0.4)); g.quadraticCurveTo(...e(0.5, -2.4), ...at(-1)); g.closePath(); g.fill(); void p0;
  if (P.rim) seg(g, P.rim, w + 2.6, a, b); seg(g, P.line, w + 1.6, a, b); seg(g, P.wood[0], w, a, b); const n = [-s * w * 0.22, c * w * 0.22]; seg(g, P.wood[1], w * 0.3, [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]]);
  const L = at(5.4); glow(g, P.lamp[0], L[0], L[1], 9 + 9 * lit, 0.35 + 0.65 * lit); dot(g, P.line, L[0], L[1], w * 0.95 + 0.6); dot(g, P.lamp[lit > 0.6 ? 1 : 0], L[0], L[1], w * 0.95 - 0.7); dot(g, P.lamp[2], L[0] - 0.4, L[1] - 0.5, w * 0.36);
}
/* ---------- 船帆 ----------
   a、b：帆在桅杆上能走的那一段，最低、最高；side：帆往哪边张（单位向量）；w 多宽；lift 升了几格（0~5）。每格中间一道红的，跟头顶的小格一样数。没升上去的卷在底下 */
export function drawSail(g, P, a, b, side, w, lift, { an = 0, run = 0, lit = 0 } = {}) {
  lift = clamp(lift, 0, 5); const H = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / H, (b[1] - a[1]) / H], h = H / 5, f = 2.6 + run * 7, n = Math.ceil(lift - 0.001);
  const edge = (y) => { const k = y / H, s = sin(an * f - k * 3.2) * (1.1 + run * 1.6), ww = w * (1 - 0.2 * k) + s; return [a[0] + u[0] * y + side[0] * ww + u[0] * (s * 0.7 + 2.4), a[1] + u[1] * y + side[1] * ww + u[1] * (s * 0.7 + 2.4)]; }, on = (y) => [a[0] + u[0] * y, a[1] + u[1] * y], mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  for (let i = 1; i <= 5; i++) { const p = on(i * h); dot(g, P.line, p[0], p[1], 2.5); dot(g, i <= lift + 0.01 ? P.lamp[0] : P.iron[0], p[0], p[1], 1.5); } /* 杆上五个环：一共五格 */
  const y1 = lift * h; if (n > 0) {
    const out = () => { g.beginPath(); g.moveTo(...on(0)); g.lineTo(...on(y1)); g.lineTo(...edge(y1)); for (let i = n - 1; i >= 0; i--) { const lo = i * h, hi = min(y1, (i + 1) * h), m = edge((lo + hi) / 2), e = edge(lo); g.quadraticCurveTo(m[0] + side[0] * 4.6, m[1] + side[1] * 4.6, e[0], e[1]); } g.closePath(); }; g.lineJoin = "round";
    out(); if (P.rim) { g.strokeStyle = P.rim; g.lineWidth = 4.2; g.stroke(); } g.strokeStyle = P.line; g.lineWidth = 2.4; g.stroke(); g.fillStyle = P.sail[0]; g.fill();
    for (let i = 0; i < n; i++) { const lo = i * h, hi = min(y1, (i + 1) * h), v = (hi - lo) / h, A = on(lo), B = on(hi), D = edge(hi), E = edge(lo), m = edge((lo + hi) / 2), q = [m[0] + side[0] * 4.6, m[1] + side[1] * 4.6];
      g.fillStyle = P.sail[1]; g.beginPath(); g.moveTo(...B); g.lineTo(...D); g.quadraticCurveTo(q[0], q[1], ...mix(D, E, 0.45)); g.lineTo(...mix(B, A, 0.4)); g.closePath(); g.fill(); g.fillStyle = P.sail[2]; g.globalAlpha *= 0.55; g.beginPath(); g.moveTo(...mix(A, B, 0.22)); g.lineTo(...mix(E, D, 0.2)); g.lineTo(...E); g.lineTo(...A); g.closePath(); g.fill(); g.globalAlpha /= 0.55; /* 上半鼓起来亮，下半暗 */
      if (v > 0.35) { const c = mix(mix(A, B, 0.5), mix(E, D, 0.5), 0.52), l = h * 0.27 * v; if (lit > 0) glow(g, P.lamp[0], c[0], c[1], 9, lit); seg(g, P.mark, 2.7, [c[0] - u[0] * l - side[0] * 1.6, c[1] - u[1] * l - side[1] * 1.6], [c[0] + u[0] * l + side[0] * 1.6, c[1] + u[1] * l + side[1] * 1.6]); }
      seg(g, P.line, 2.5, B, D); seg(g, i === n - 1 ? P.wood[0] : P.bat, i === n - 1 ? 1.9 : 1.2, B, D); } /* 横着的竹条；最上面一根是帆桁 */
  }
  const r = 1.7 + (5 - lift) * 0.52, A = on(-0.6), E = mix(A, edge(0), 0.94); seg(g, P.rim || P.line, r * 2 + (P.rim ? 2.4 : 1.8), A, E); if (P.rim) seg(g, P.line, r * 2 + 1.2, A, E); seg(g, lift > 4.9 ? P.wood[0] : P.sail[0], r * 2, A, E); if (lift < 4.9) { seg(g, P.sail[2], r * 0.7, [A[0] - u[0] * r * 0.4, A[1] - u[1] * r * 0.4], [E[0] - u[0] * r * 0.4, E[1] - u[1] * r * 0.4]); for (const k of [0.3, 0.68]) { const p = mix(A, E, k); seg(g, P.red[0], 1.4, [p[0] - u[0] * r, p[1] - u[1] * r], [p[0] + u[0] * r, p[1] + u[1] * r]); } } /* 卷着的那一捆 */
}

/* ---------- 浪 ---------- */
/* 一个往右卷的浪头，底边在 y=0，宽 60 高 34 */
const CURL = "M-32 1Q-20 -1 -11 -13Q-2 -30 14 -32Q29 -32 31 -19Q26 -24 20 -23Q12 -21 13 -12Q15 -3 32 1Z";
export const wavePic = (P) => pic("wave" + P.id, 74, 44, 3, (g) => {
  g.translate(37, 39); line(g, P.line, 2.6, CURL); const G = g.createLinearGradient(0, -32, 0, 1); G.addColorStop(0, P.sea[1]); G.addColorStop(0.55, P.sea[0]); G.addColorStop(1, P.sea[2]); g.fillStyle = G; g.fill(new Path2D(CURL)); g.save(); g.clip(new Path2D(CURL)); line(g, P.sea[1], 2, "M-20 0Q-8 -4 0 -17Q6 -25 15 -26M-9 1Q0 -4 4 -13"); g.restore();
  line(g, P.foam, 3.2, "M-14 -10Q-4 -29 14 -31Q27 -31 30 -20"); for (const [x, y, r] of [[29, -17, 3.4], [24.6, -20.4, 3], [31, -22, 2.4], [18, -30.6, 2.6], [7, -28.6, 2], [33, -13, 1.7], [27, -11, 1.5]]) dot(g, P.foam, x, y, r); line(g, P.foam, 1.8, "M-30 0Q-22 -3 -14 -0.4Q-4 -3 4 -0.4Q14 -3 30 0");
});
export const wave = (g, P, x, y, s, a = 1, sx = 1, r = 0) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.save(); g.translate(x, y); if (r) g.rotate(r); g.scale(s * sx, s); g.drawImage(wavePic(P), -37, -39, 74, 44); g.restore(); g.globalAlpha = A; };
/* 船头：尖儿在 (0,0)，朝右 */
const HULL = "M-66 -13Q-30 -13 -4 -21Q0 -6 -14 9Q-24 19 -66 19Z";
export const prowPic = (P) => pic("prow" + P.id, 104, 62, 3, (g) => {
  g.translate(74, 32); line(g, P.line, 6, "M-20 -17L24 -27"); line(g, P.wood[1], 3.4, "M-20 -17L24 -27"); if (P.rim) line(g, P.rim, 4.6, HULL); line(g, P.line, 2.8, HULL); fill(g, P.wood[0], HULL); g.save(); g.clip(new Path2D(HULL)); fill(g, P.wood[2], "M-70 8Q-30 8 -8 -2L0 20L-70 24Z"); line(g, P.wood[2], 1.3, "M-66 -4Q-28 -4 -4 -12M-66 3Q-30 3 -8 -4"); line(g, P.wood[1], 2, "M-66 -11.4Q-30 -11.4 -5 -19"); g.restore();
  line(g, P.lapel[0], 2.2, "M-66 -7.4Q-30 -7.6 -3.4 -15.4"); line(g, P.line, 5, "M-14 9Q0 -6 -4 -21Q-5 -27 0.4 -28Q5 -27.4 3.6 -23.4"); line(g, P.wood[1], 2.8, "M-14 9Q0 -6 -4 -21Q-5 -27 0.4 -28Q5 -27.4 3.6 -23.4"); /* 船头木，顶上卷一个圈 */
  line(g, P.mark, 2.2, "M-50 -3L-48 5M-43 -3L-41 5M-36 -3.4L-34 4.6M-29 -4L-27 4M-22 -5L-20 2.6"); const G = g.createLinearGradient(-64, 0, -34, 0); G.addColorStop(0, "#000"); G.addColorStop(1, "rgba(0,0,0,0)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = G; g.fillRect(-74, -40, 42, 72); /* 后头淡出去 */
});

/* ---------- 大船 ----------
   侧着身子往右开，水线在 y=0。宽 340 高 220，中心在 (170, 206) */
export const shipPic = (P) => pic("ship" + P.id, 344, 226, 1.6, (g) => {
  g.translate(166, 208); const ghost = P.id === "b", H = "M-138 -52L-126 -54L-120 -40Q-40 -28 60 -32Q98 -34 122 -48Q124 -22 98 2L92 12L-112 12Q-132 -14 -138 -52Z";
  const mast = (x, top, w) => { line(g, P.line, w + 2.4, `M${x} -30L${x - 3} ${top}`); line(g, P.wood[0], w, `M${x} -30L${x - 3} ${top}`); line(g, P.wood[1], w * 0.3, `M${x - 1} -30L${x - 4} ${top}`); };
  const sail = (x, y, w, h, bulge, marks) => { const d = `M${x - w * 0.46} ${y}L${x + w * 0.46} ${y}Q${x + w * 0.62 + bulge} ${y + h * 0.55} ${x + w * 0.56} ${y + h}Q${x} ${y + h - 9} ${x - w * 0.52} ${y + h}Q${x - w * 0.36 + bulge * 0.6} ${y + h * 0.5} ${x - w * 0.46} ${y}Z`, p = new Path2D(d); if (P.rim) { g.strokeStyle = P.rim; g.lineWidth = 4; g.stroke(p); } g.strokeStyle = P.line; g.lineWidth = 2.6; g.stroke(p); g.fillStyle = P.sail[0]; g.fill(p); g.save(); g.clip(p); const G = g.createRadialGradient(x + w * 0.22, y + h * 0.4, 2, x + w * 0.22, y + h * 0.4, w * 0.7); G.addColorStop(0, P.sail[1]); G.addColorStop(1, P.sail[0]); g.fillStyle = G; g.fill(p); g.globalAlpha = 0.6; g.fillStyle = P.sail[2]; g.fillRect(x - w, y + h * 0.78, w * 2, h); g.fillRect(x - w, y, w * 0.62, h); g.globalAlpha = 1;
    if (marks) for (let i = 0; i < 5; i++) { const X = x + 4 + (i - 2) * w * 0.15; line(g, P.mark, 5, `M${X + 3} ${y + h * 0.24}L${X - 1} ${y + h * 0.7}`); }
    else { g.setLineDash([3, 3]); line(g, P.sail[2], 1.4, `M${x - w * 0.1} ${y + h * 0.3}h${w * 0.3}v${h * 0.34}h${-w * 0.3}Z`); g.setLineDash([]); } if (ghost) { g.globalCompositeOperation = "destination-out"; for (const [a, b, r] of [[-0.24, 0.6, 5], [0.34, 0.3, 4], [0.1, 0.86, 6]]) dot(g, "#000", x + w * a, y + h * b, r); g.globalCompositeOperation = "source-over"; } g.restore(); line(g, P.line, 5, `M${x - w * 0.52} ${y}L${x + w * 0.52} ${y}`); line(g, P.wood[1], 2.6, `M${x - w * 0.52} ${y}L${x + w * 0.52} ${y}`); };
  line(g, P.line, 6, "M104 -40L164 -66"); line(g, P.wood[0], 3.6, "M104 -40L164 -66"); const jib = (d) => { if (P.rim) line(g, P.rim, 3.6, d); line(g, P.line, 2.2, d); fill(g, P.sail[0], d); }; jib("M66 -138Q92 -96 158 -64Q110 -62 78 -50Q84 -92 66 -138Z"); fill(g, P.sail[1], "M72 -118Q94 -90 140 -68Q112 -70 90 -62Q90 -92 72 -118Z");
  mast(-78, -150, 5); mast(52, -168, 5.4); mast(-12, -190, 6.4); g.strokeStyle = P.rope; g.lineWidth = 1; g.globalAlpha = 0.8; g.beginPath(); for (const [x, t] of [[-78, -146], [-12, -186], [52, -164]]) for (const d of [-26, -14, 14, 26]) { g.moveTo(x - 3, t); g.lineTo(x + d, -36); } g.moveTo(55, -166); g.lineTo(164, -66); g.stroke(); g.globalAlpha = 1;
  sail(-80, -142, 46, 32, 5); sail(-79, -104, 56, 46, 6); sail(50, -160, 48, 36, 6); sail(51, -118, 60, 56, 8); sail(-14, -180, 52, 42, 7); sail(-13, -132, 70, 74, 10, true);
  for (const [x, y] of [[-82, -152], [49, -170], [-16, -192]]) { line(g, P.line, 1.4, `M${x} ${y}L${x} ${y - 9}`); fill(g, P.mark, `M${x} ${y - 9}Q${x - 9} ${y - 14} ${x - 20} ${y - 8}Q${x - 11} ${y - 5} ${x} ${y - 3}Z`); }
  if (P.rim) line(g, P.rim, 5, H); line(g, P.line, 3.2, H); fill(g, P.wood[0], H); g.save(); g.clip(new Path2D(H)); fill(g, P.wood[2], "M-140 -16Q-40 -6 60 -10Q100 -12 126 -26L126 20L-140 20Z"); g.lineWidth = 1.4; for (const y of [-30, -22, 0]) line(g, P.wood[2], 1.4, `M-138 ${y - 14}Q-40 ${y} 60 ${y - 2}Q100 ${y - 4} 126 ${y - 16}`); line(g, P.lapel[0], 5, "M-138 -36Q-40 -20 60 -23Q100 -25 126 -38"); line(g, P.wood[1], 2.4, "M-138 -50L-126 -52L-120 -38Q-40 -26 60 -30Q98 -32 122 -46");
  for (let i = 0; i < 6; i++) { const x = -96 + i * 32, y = -13 - (i === 0 ? 3 : i === 5 ? 3 : 0); g.fillStyle = P.line; g.fillRect(x - 6, y - 5, 12, 10); g.fillStyle = P.lamp[ghost ? 0 : 1]; g.fillRect(x - 4, y - 3.4, 8, 6.8); } if (ghost) for (const [x, y] of [[-60, 2], [70, 0]]) dot(g, "#030807", x, y, 6); g.restore();
  fill(g, P.wood[0], "M-140 -52L-104 -46L-104 -62L-142 -70Z"); line(g, P.line, 2.4, "M-140 -52L-104 -46L-104 -62L-142 -70Z"); fill(g, P.lamp[1], "M-134 -64l9 1.8v8l-9 -1.6zM-120 -61l9 1.8v7l-9 -1.6z"); glow(g, P.lamp[0], -146, -80, 26, 0.9); dot(g, P.line, -146, -80, 6); dot(g, P.lamp[1], -146, -80, 4.4); line(g, P.line, 2, "M-146 -74L-142 -68"); /* 船尾一盏灯 */
  line(g, P.line, 6, "M100 0Q124 -20 122 -50Q122 -60 131 -60Q138 -58 135 -52"); line(g, P.wood[1], 3.6, "M100 0Q124 -20 122 -50Q122 -60 131 -60Q138 -58 135 -52");
});

/* ---------- 甲板 ----------
   地上一圈木板，半径正好 R（圈的边 = 地盘的边）。k 0~1 铺开了多少，left 还剩多久，foe 对面的（亮边是红的），on 站在圈里 */
const deckPic = (P) => pic("deck" + P.id, 208, 208, 2, (g) => {
  g.translate(104, 104); g.beginPath(); g.arc(0, 0, 100, 0, 7); g.save(); g.clip(); for (let i = 0; i < 10; i++) { const y = -100 + i * 20; g.fillStyle = shade(P.wood[0], i % 2 ? P.wood[1] : P.wood[2], [0.34, 0.12, 0.22][i % 3]); g.fillRect(-100, y, 200, 20); g.fillStyle = P.wood[2]; g.fillRect(-100, y + 17.6, 200, 2.4); for (let j = 0; j < 3; j++) { const x = -100 + ((i * 47 + j * 74) % 200); g.fillRect(x, y, 1.6, 18); dot(g, P.wood[2], x - 3.4, y + 9, 1.3); dot(g, P.wood[2], x + 5, y + 9, 1.3); } } g.restore();
  g.strokeStyle = P.wood[2]; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 95.5, 0, 7); g.stroke(); g.strokeStyle = P.wood[1]; g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.fillStyle = i % 2 ? P.bead : P.lapel[0]; g.globalAlpha = 0.62; g.beginPath(); g.moveTo(cos(a) * (i % 2 ? 30 : 52), sin(a) * (i % 2 ? 30 : 52)); g.lineTo(cos(a + PI / 8) * 13, sin(a + PI / 8) * 13); g.lineTo(cos(a - PI / 8) * 13, sin(a - PI / 8) * 13); g.closePath(); g.fill(); } g.globalAlpha = 1; dot(g, P.wood[2], 0, 0, 9); /* 甲板中间画着一个罗盘 */
});
export function drawDeck(g, P, x, y, R, an, { k = 1, left = 1, foe = false, ry = 0.13, on = false } = {}) {
  const r = R * k; if (r < 2) return; const A = g.globalAlpha; g.save(); g.translate(x, y + 2); g.save(); g.scale(1, ry);
  g.globalAlpha = A * 0.7; g.fillStyle = P.sea[0]; g.beginPath(); g.arc(0, 0, r * 1.0, 0, 7); g.fill(); g.globalAlpha = A * (on ? 0.94 : 0.84); g.drawImage(deckPic(P), -r * 1.04, -r * 1.04, r * 2.08, r * 2.08); g.restore();
  /* 船帮：前面那半圈有一点厚度 */ const el = (rr, dy, a0, a1) => { g.beginPath(); g.ellipse(0, dy, rr, rr * ry, 0, a0, a1); }; g.lineCap = "butt"; g.globalAlpha = A; g.strokeStyle = P.line; g.lineWidth = 6.4; el(r - 1.6, 1.6, 0, PI); g.stroke(); g.strokeStyle = P.wood[0]; g.lineWidth = 4; g.stroke(); g.strokeStyle = P.foam; g.globalAlpha = A * 0.85; g.lineWidth = 2; g.setLineDash([9, 6]); g.lineDashOffset = an * 9; el(r, 5.2, 0.05, PI - 0.05); g.stroke(); g.setLineDash([]); g.globalAlpha = A;
  /* 圈边上亮着的那一段越走越短：还剩多久 */ g.lineCap = "round"; const L = foe ? "#ff6a70" : P.lamp[0], M = foe ? "#ffd0cf" : P.lamp[2]; for (const [c, w] of [[P.line, 5.4], [L, 3.6], [M, 1.3]]) { g.strokeStyle = c; g.lineWidth = w; el(r - 1.8, 0, -PI / 2, -PI / 2 + TAU * clamp(left, 0, 1)); g.stroke(); }
  g.restore();
}
/* 船舷：裹在人身边的一圈木板，前半圈、后半圈分开画。n 还剩几块（一共 10 块），fresh 0~1 刚立起来 */
export function drawRail(g, P, x, y, an, n, front, fresh = 1) {
  const N = 10, R = 41 + 8 * (1 - fresh), ry = 10.5, h = 14 * fresh, A = g.globalAlpha; g.globalAlpha = A * (front ? 0.95 : 1); g.lineJoin = "round"; const at = (a) => [x + cos(a) * R, y + sin(a) * ry];
  for (let i = 0; i < N; i++) { if (i >= n) break; const j = [0, 5, 3, 8, 1, 6, 4, 9, 2, 7][N - 1 - i], a = j * TAU / N + 0.314, d = sin(a); if ((d > 0) !== front) continue; const p = at(a - 0.27), q = at(a + 0.27), k = clamp(n - i, 0, 1), dy = (1 - k) * 8, L = [[p[0], p[1] - h + dy], [q[0], q[1] - h + dy], [q[0], q[1] + dy], [p[0], p[1] + dy]];
    g.strokeStyle = P.line; g.lineWidth = 2.6; g.beginPath(); L.forEach((z, s) => (s ? g.lineTo(z[0], z[1]) : g.moveTo(z[0], z[1]))); g.closePath(); g.stroke(); poly(g, front ? P.wood[0] : P.wood[2], L); seg(g, P.wood[2], 1, [p[0], p[1] - h * 0.42 + dy], [q[0], q[1] - h * 0.42 + dy]); seg(g, P.lapel[0], 2.6, [p[0], p[1] - h + dy + 0.8], [q[0], q[1] - h + dy + 0.8]); dot(g, P.bead, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - h * 0.72 + dy + 1, 1.2); }
  g.globalAlpha = A;
}
/* 一块飞出去的碎木板 */
export const plankPic = (P, i) => pic("plank" + P.id + i, 26, 14, 3, (g) => { g.translate(13, 7); const d = ["M-10 -3L6 -4L10 -1L7 3L-9 3.4L-7 0Z", "M-8 -4L9 -2.6L6 0L9 3L-10 2.4Z", "M-6 -3L7 -3.6L8 3L-7 3.6L-4 0Z"][i % 3]; line(g, P.line, 2.2, d); fill(g, P.wood[i % 2], d); line(g, P.wood[2], 0.9, "M-5 0L5 -0.4"); });
export const anchorPic = (P) => pic("anchor" + P.id, 60, 76, 3, (g) => { g.translate(30, 6); const d = "M0 8L0 62M-13 20L13 20M-23 40Q-22 62 0 63Q22 62 23 40"; line(g, P.line, 10, d); line(g, P.iron[0], 7, d); line(g, P.iron[1], 2, "M-1.6 10L-1.6 58M-21.6 44Q-19 59 -4 61"); for (const m of [-1, 1]) { const t = `M${m * 23} 34L${m * 29} 46L${m * 17} 44Z`; line(g, P.line, 3, t); fill(g, P.iron[0], t); } g.strokeStyle = P.line; g.lineWidth = 6; g.beginPath(); g.arc(0, 4, 5, 0, 7); g.stroke(); g.strokeStyle = P.iron[1]; g.lineWidth = 3.4; g.stroke(); });
export const warmShip = (P) => { wavePic(P); prowPic(P); shipPic(P); deckPic(P); anchorPic(P); for (let i = 0; i < 6; i++) plankPic(P, i); };
