/* 皮肤「元宵」（费尔，2027-01-01）里的灯：两套颜色、羊花灯、小红灯笼、孔明灯、灯山、火龙。
   人的样子在 yuanxiao-feier.js，特效和小动作在 yuanxiao-feier-fx.js，两边都从这里拿。画图的小工具跟「远航」共用（voyage-ship.js）。
   羊花灯是竹骨糊纸的老式花灯：看得见竹骨，里头透着火。跟「暖绒」的小绵羊、「守岁」的铜羊脸不是一种东西，别改成毛茸茸的。
   说明一律用块注释。 */
import { shade } from "./hair.js?v=1798857727";
import { pic, glow, fill, line, dot, seg } from "./voyage-ship.js?v=1798857727";
export { pic, glow, fill, line, dot, seg };
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色。[面, 亮, 暗]。paper 灯纸：[正中间, 中间, 边上, 竹骨]；lamp 灯火：[外圈, 里圈, 芯] */
const MINE = { id: "a", coat: ["#8b302c", "#b6503f", "#5a1b21"], lining: "#f0dfc0", fur: ["#f4e8d2", "#fffaf0", "#cbb490"], gold: ["#d9a744", "#f7dc8e", "#8a5d1d"], sash: ["#2c3456", "#4a5686", "#1b2038"], leg: "#e6d8bd", boot: "#54291f",
  paper: ["#fffbe2", "#ffd985", "#ee9340", "#9a4a1c"], wool: ["#fff3d8", "#ffffff", "#e9b878"], red: ["#d33a2c", "#ff7a52", "#8c1f1c"], horn: ["#c58a45", "#f0cb86", "#74431d"], hoof: "#8c1f1c", lamp: ["#ffae42", "#ffdf92", "#fffbe6"], ember: ["#ff7a24", "#ffc24a", "#fff2bd"], hot: ["#ff3b1e", "#ff9a3c"], bamboo: ["#c79a4c", "#edcd85", "#7d5623"], line: "#4a1a16", rim: null, slip: ["#e2483a", "#f7d071", "#fbf0d4", "#f08a3c"], ink: "#4a1a16", eye: "#2b1714" };
/* 对手：青白色的冷灯笼，黑羊 */
const FOE = { id: "b", coat: ["#33415c", "#566a90", "#1b2438"], lining: "#9fb0c4", fur: ["#aebccc", "#e6eef7", "#6c7b90"], gold: ["#8fb3c4", "#dcf2fa", "#4b6775"], sash: ["#1d2434", "#3a465f", "#10141f"], leg: "#9fb0c4", boot: "#222d42",
  paper: ["#d8f6ff", "#4b7f9c", "#22303f", "#9fe6ff"], wool: ["#2d3a4d", "#55708c", "#1a2330"], red: ["#5fc3e0", "#c4f2ff", "#2a6078"], horn: ["#7d8ea4", "#cfdcea", "#36435a"], hoof: "#10151f", lamp: ["#58c8f2", "#b6ecff", "#f4fdff"], ember: ["#3fa8e0", "#a4e6ff", "#f2fdff"], hot: ["#3f8cff", "#a8e0ff"], bamboo: ["#73879a", "#bccbd8", "#36444f"], line: "#0b121d", rim: "#7fd8f5", slip: ["#a9dcec", "#dff3fa", "#7fb2c8", "#c3d4e2"], ink: "#16283a", eye: "#e8fbff" };
export const isFoe = (C) => !!C && C.cloak !== "#3f4c68"; /* 看披风颜色认是不是对手；改费尔的 colors.cloak 时这里要一起改 */
export const palOf = (C) => (isFoe(C) ? FOE : MINE);

/* ---------- 羊花灯 ----------
   (x, y) 是挂绳的头，朝右。整盏约 36 宽、34 高。存成图的：身子、头、角；会动的（耳朵、腿、穗子、灯芯）现画 */
const spiral = (g, x, y, r, a, n = 9) => { for (let i = 0; i <= n; i++) { const k = i / n, b = a + k * 6.2, q = r * (1 - 0.78 * k); g[i ? "lineTo" : "moveTo"](x + cos(b) * q, y + sin(b) * q); } };
const BODY = "M-13.4 15.6Q-14 8 -6 6.4Q1.6 5 8.4 7.4Q13 9.6 12.6 15.4Q12 22 4.4 23.8Q-3.6 25 -9.6 22.8Q-13.2 20.8 -13.4 15.6Z";
const bodyPic = (P) => pic("yxsheep" + P.id, 46, 36, 6, (g) => {
  g.translate(21, 4); const B = [[-13, 15.6, 3.3], [-11.8, 10.4, 3.2], [-7.6, 7, 3.3], [-2, 5.8, 3.3], [3.8, 5.8, 3.3], [9, 8, 3.2], [11.6, 12.4, 3], [-11, 20.6, 3.1], [-6, 23.2, 3], [0, 24, 3], [5.6, 22.8, 3], [10.4, 18.8, 3]]; /* 一圈剪出来的纸卷 */
  const dots = (c, d, k = 1) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r * k + d, y); g.arc(x, y, r * k + d, 0, 7); } g.fill(); }; if (P.rim) { dots(P.rim, 1.9); } dots(P.line, 1.1); dots(P.wool[2], 0); dots(P.wool[0], -0.5); line(g, P.line, 1.4, BODY);
  const G = g.createRadialGradient(0, 15.4, 0.5, -0.4, 15, 13.4); G.addColorStop(0, P.paper[0]); G.addColorStop(0.34, P.paper[1]); G.addColorStop(1, P.paper[2]); g.fillStyle = G; g.fill(new Path2D(BODY));
  g.save(); g.clip(new Path2D(BODY)); g.globalAlpha = 0.62; line(g, P.paper[3], 0.8, "M-8 5Q-11.4 15 -8 25M-3 4Q-5 15 -3 26M3 4Q4.4 15 3 26M8 5Q11.2 15 8 25M-14 11.6Q0 9.4 14 11.6M-14 19Q0 21.4 14 19"); g.globalAlpha = 1; g.restore(); /* 竹骨从纸里透出来 */
  g.strokeStyle = P.wool[1]; g.lineWidth = 1.05; g.beginPath(); for (const [x, y, r, a] of [[-9, 11, 2, 1], [-5, 20, 2, 3], [5.6, 19.6, 1.9, 0], [7.6, 11, 1.9, 4], [-1, 8.6, 1.7, 2], [-10.2, 17, 1.7, 5]]) spiral(g, x, y, r, a); g.stroke(); /* 贴上去的纸卷 */
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - D; g.fillStyle = P.red[2]; g.beginPath(); g.ellipse(-0.6 + cos(a) * 2.5, 15 + sin(a) * 2.5, 2.1, 1.5, a, 0, 7); g.fill(); g.fillStyle = P.red[0]; g.beginPath(); g.ellipse(-0.6 + cos(a) * 2.4, 15 + sin(a) * 2.4, 1.7, 1.1, a, 0, 7); g.fill(); } dot(g, P.gold[1], -0.6, 15, 1.35); /* 剪纸花 */
  fill(g, P.line, "M-4.4 5.6L-3 2.2L3.4 2.2L4.8 5.6Z"); fill(g, P.red[0], "M-3.2 4.9L-2.3 3L2.7 3L3.6 4.9Z"); line(g, P.gold[1], 0.7, "M-2.6 4.1L3 4.1"); /* 提口 */
});
const hornPic = (P, hot) => pic("yxhorn" + P.id + (hot ? 1 : 0), 22, 20, 7, (g) => { g.translate(14, 7); const L = [], N = 22; for (let i = 0; i <= N; i++) { const k = i / N, a = -0.2 - k * 5.1, r = 5.6 * (1 - 0.6 * k); L.push([-3.6 + cos(a) * r, 2.6 + sin(a) * r, 2.5 * (1 - 0.7 * k)]); } const C = hot ? [P.hot[0], P.hot[1], P.line] : P.horn;
  for (const [x, y, r] of L) dot(g, P.rim && !hot ? P.rim : P.line, x, y, r + 0.95); for (const [x, y, r] of L) dot(g, C[0], x, y, r); L.forEach(([x, y, r], i) => { const a = -0.2 - i / N * 5.1; if (i > 0) dot(g, C[1], x + cos(a) * r * 0.34, y + sin(a) * r * 0.34, r * 0.42); if (i % 4 === 2) { g.strokeStyle = hot ? "#ffe9a8" : C[2]; g.lineWidth = 0.55; g.beginPath(); g.moveTo(x + cos(a) * r, y + sin(a) * r); g.lineTo(x - cos(a) * r, y - sin(a) * r); g.stroke(); } }); });
const HEAD = "M-5.6 -3.4Q-3.4 -7 1 -6.2Q5 -5.4 7.6 -1.6Q10 1.8 9.4 4Q8.4 6.2 5.2 5.8Q0.4 6.4 -3.4 4.4Q-6.6 1.8 -5.6 -3.4Z";
const headPic = (P) => pic("yxhead" + P.id, 26, 24, 7, (g) => { g.translate(11, 13); if (P.rim) line(g, P.rim, 3.4, HEAD); line(g, P.line, 2, HEAD); const G = g.createRadialGradient(0.6, 0, 0.5, 0.6, 0, 9.4); G.addColorStop(0, P.paper[0]); G.addColorStop(0.5, P.id === "a" ? "#ffe3a2" : "#3f6c88"); G.addColorStop(1, P.paper[2]); g.fillStyle = G; g.fill(new Path2D(HEAD));
  g.save(); g.clip(new Path2D(HEAD)); g.globalAlpha = 0.45; line(g, P.paper[3], 0.7, "M-1.6 -7Q-3 0 -1.6 7M4.4 -6Q5.6 0 4.2 7"); g.restore(); g.globalAlpha = 0.6; g.fillStyle = P.red[1]; g.beginPath(); g.ellipse(1, 3, 1.9, 1.2, 0, 0, 7); g.fill(); g.globalAlpha = 1; /* 腮上点一坨红 */
  line(g, P.line, 0.9, "M8.8 2.2Q7.8 3.4 6.4 3M7.6 3.4Q7.4 4.6 5.8 4.8"); dot(g, P.line, 8.9, 1.7, 0.9);
  const W = [[-5.2, -4.4, 2.5], [-2.4, -6.6, 2.7], [1, -6.8, 2.5], [-5.8, -1, 2]]; for (const [c, k] of [[P.line, 0.8], [P.wool[2], 0], [P.wool[0], -0.45]]) for (const [x, y, r] of W) dot(g, c, x, y, r + k); g.strokeStyle = P.wool[2]; g.lineWidth = 0.7; g.beginPath(); for (const [x, y, r] of W) spiral(g, x, y, r * 0.55, 1, 6); g.stroke(); });
export function warmSheep(P) { bodyPic(P); headPic(P); hornPic(P, false); hornPic(P, true); lampPic(P, true); lampPic(P, false); skyPic(P); }

/* ---------- 残血：灯纸破了（2027-01-01） ----------
   两个破口，坐标跟 BODY 一样。1 = 破着（看得见里面的竹骨和火，边上耷拉一片纸），2 = 补回血以后贴上的一块红纸 */
const HOLES = [
  { d: "M-8 15.2L-5.4 11.4L-3 12.8L-0.4 10.6L2 12.4L4.4 11.8L4.4 15.4L6.2 18L3.8 19.8L3.2 22.6L0.4 21.4L-2 23L-4.2 21L-7 21.2L-6.6 18Z", ribs: "M-4 9.4Q-5.2 16 -3.4 24M2.4 9.4Q3.6 16 2.2 24M-9 17.6Q-1 19 7 17.2", flap: [[-2, 22.8], [3.2, 22.4], [0.8, 29]], x: -1.4, y: 16.8, z: 1.12 },
  { d: "M-12.8 11.4L-10.8 8L-8.6 9.2L-6.4 6.9L-4.8 9.4L-3.8 11.4L-5.8 12.8L-6.2 14.8L-8.8 13.8L-10.8 15Z", ribs: "M-8.2 6Q-10.2 11 -9 16M-14 12Q-8 10.8 -3 11.4", flap: [[-10.6, 14.8], [-6.2, 14.6], [-9.4, 19.4]], x: -8.2, y: 11.2, z: 0.84 }
];
const CUT = HOLES.map((q) => new Path2D(q.d));
const DARK_IN = { a: ["#2e0f0a", "#8a3414"], b: ["#060b12", "#1d4a66"] };
/* 破口里的那朵火：漏风的时候往一边倒 */
function candle(g, P, x, y, h, lean) { for (const [c, m] of [[P.ember[0], 1], [P.ember[1], 0.68], [P.ember[2], 0.36]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - h * 0.34 * m, y); g.quadraticCurveTo(x - h * 0.36 * m, y - h * 0.5 * m, x + lean * m, y - h * m); g.quadraticCurveTo(x + h * 0.42 * m, y - h * 0.42 * m, x + h * 0.34 * m, y); g.quadraticCurveTo(x, y + h * 0.16 * m, x - h * 0.34 * m, y); g.fill(); } }
function tornHole(g, P, i, fl, an) {
  const q = HOLES[i], [deep, warm] = DARK_IN[P.id], w = sin(an * 11 + i * 2) * 1.5; line(g, P.line, 1.9, q.d); g.fillStyle = deep; g.fill(CUT[i]); g.save(); g.clip(CUT[i]); glow(g, warm, -1, 17, 11, 0.9 * fl); if (!i) candle(g, P, -1, 20.6, 7.4 * (0.35 + 0.65 * fl), sin(an * 7) * 1.1 + 3.4 * (1 - fl)); line(g, P.line, 1.9, q.ribs); line(g, P.bamboo[1], 0.9, q.ribs); g.restore();
  const [A, B, C] = q.flap; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0] + w, C[1] - abs(w) * 0.5); g.closePath(); g.strokeStyle = P.line; g.lineWidth = 1.5; g.stroke(); g.fillStyle = P.paper[1]; g.fill();
}
function redPatch(g, P, i, k) { const q = HOLES[i], s = q.z * (1 + 0.5 * (1 - min(1, k * 4))); g.save(); g.translate(q.x, q.y); g.rotate(i ? -0.2 : 0.26); g.scale(s, s); g.fillStyle = P.line; g.fillRect(-5.1, -5.1, 10.2, 10.2); g.fillStyle = P.red[0]; g.fillRect(-4.3, -4.3, 8.6, 8.6); line(g, P.gold[1], 0.95, "M-2.4 -2.2L2.4 -2.2M0 -3L0 2.8M-2.4 0.3L2.4 0.3M-1.9 2.8L1.9 2.8"); g.restore(); } /* 红纸上两笔金字 */
/* 漏风：破得越多，一阵风过来灯火矮得越厉害。torn 0~2，返回 0~1（1 = 没漏风）。灯光照亮街也用它，灯一闪街上跟着暗一下 */
export const gust = (an, torn) => { if (!(torn > 0)) return 1; const w = clamp(0.55 * sin(an * 1.9) + 0.45 * sin(an * 4.7 + 1.3), 0, 1); return 1 - torn * (0.27 * w + 0.045 * (1 + sin(an * 37))); };

/* o：holes [第一个破口, 第二个破口]，每个是 { v: 0 好的 / 1 破着 / 2 贴了红纸, k: 变成这样多久了 }；torn 0~2 破了几个；ang 被风、被手甩到哪（弧度，0 = 垂着）；turn 1 朝右 -1 朝左（中间是正在转身）；fear 0~1；hot 0~1 角烧红；look 头往上抬多少；step 腿走到哪；gait "stand" "walk" "fly" "run"；lit 0~1 灯多亮；happy 眯眼；shake 抖多大；s 多大；off 灯灭了 */
export function drawSheep(g, P, x, y, { an = 0, ang = 0, turn = 1, fear = 0, hot = 0, look = 0, step = 0, gait = "stand", lit = 0.8, happy = false, blink = false, s = 1, off = false, cord = true, holes = null, torn = 0 } = {}) {
  const t = abs(turn) < 0.16 ? 0.16 * (turn < 0 ? -1 : 1) : turn, sh = fear > 0.02 ? sin(an * 46) * 1.1 * fear : 0, fl = off ? 0 : lit * gust(an, torn) * (0.9 + 0.1 * sin(an * 19) + 0.06 * sin(an * 31)) * (1 - 0.3 * fear * (sin(an * 27) > 0.3 ? 1 : 0)), cl = 3 + 7 * min(1, abs(ang)), ox = -sin(ang) * cl, oy = cos(ang) * cl; g.save(); g.translate(x + sh, y); g.scale(s, s); g.lineCap = g.lineJoin = "round"; g.shadowBlur = 0;
  if (cord) for (const [c, w] of [[P.line, 2.2], [P.red[0], 1.1]]) seg(g, c, w, [0, 0], [ox, oy + 1]); g.translate(ox, oy - 2); g.rotate(ang * 0.42); /* 绳子甩出去多，身子只跟着歪一点 */
  if (cord) for (const [c, w] of [[P.line, 2.2], [P.red[0], 1.1]]) line(g, c, w, "M-2.6 4Q0.2 0.4 3 4");
  if (!off) { glow(g, P.lamp[0], 1, 15, 30 + 6 * hot, 0.55 * fl); glow(g, P.lamp[1], 0, 15, 17, 0.5 * fl); } g.scale(t, 1);
  const LG = { stand: [0.06, -0.05, 0.05, -0.06], fly: [-0.95, -0.7, 0.95, 1.2] }[gait], w = (i) => (LG ? LG[i] + (gait === "fly" ? sin(an * 21 + i * 1.7) * 0.2 : 0) + sin(an * 40 + i) * 0.1 * fear : sin(step + [0, PI, PI, 0][i]) * (gait === "run" ? 0.95 : 0.55)); /* 腿：前近、前远、后近、后远 */
  const leg = (i, X, far) => { const a = D - w(i), x1 = X + cos(a) * 7.6, y1 = 21.6 + sin(a) * 7.6; seg(g, P.rim && !far ? P.rim : P.line, 4.8, [X, 21.6], [x1, y1]); if (P.rim) seg(g, P.line, 4, [X, 21.6], [x1, y1]); seg(g, far ? P.wool[2] : off ? P.wool[2] : P.wool[0], 2.9, [X, 21.6], [x1, y1]); seg(g, P.hoof, 3.3, [x1 - cos(a) * 1.5, y1 - sin(a) * 1.5], [x1, y1]); };
  leg(1, 9, true); leg(3, -7, true); g.drawImage(bodyPic(P), -21, -4, 46, 36); if (off) { g.globalAlpha *= 0.5; fill(g, P.id === "a" ? "#6b4436" : "#141c28", BODY); g.globalAlpha /= 0.5; } else { const k = 0.75 + 0.25 * sin(an * 23), c = P.lamp[2]; glow(g, c, -0.6, 14.6, 8.6, 0.75 * fl * k); if (hot > 0) glow(g, P.hot[1], 0, 15, 13, 0.6 * hot); }
  if (holes) holes.forEach((q, i) => { if (q.v === 1) tornHole(g, P, i, min(1, fl * 1.1), an); else if (q.v === 2) redPatch(g, P, i, q.k); });
  for (const [X, l, ph] of torn > 1.5 ? [[-3.6, 7, 0], [1.2, 5, 1]] : [[-3.6, 7, 0], [1.2, 8.4, 1], [6, 6.6, 2]]) { const q = sin(an * 3.4 + ph) * 0.16 - ang * 0.5 * Math.sign(t); g.save(); g.translate(X, 24.4); g.rotate(q); line(g, P.line, 2, `M0 0L0 ${l}`); line(g, P.red[0], 1.1, `M0 0L0 ${l}`); dot(g, P.gold[1], 0, 1.4, 1.1); g.restore(); } /* 肚子底下三条红穗子，破得厉害就掉一条 */
  leg(0, 6.4, false); leg(2, -9.4, false);
  /* 脖子上的红绸、铃铛 */ line(g, P.line, 3.8, "M7.4 9.4Q9 14 12.8 16.2"); line(g, P.red[0], 2.3, "M7.4 9.4Q9 14 12.8 16.2"); dot(g, P.line, 11.6, 17.2, 2.1); dot(g, P.gold[0], 11.6, 17.1, 1.5); dot(g, P.gold[1], 11.2, 16.7, 0.6);
  g.save(); g.translate(12.6, 8.4 + 1.4 * fear); g.rotate(0.24 * fear - look - 0.02 * sin(an * 2.2) + (hot > 0 ? 0.3 * hot : 0)); /* 头 */
  const ear = (far) => { const up = hot > 0 ? lerp(3.5, 4.1, hot) : lerp(3.5, 1.9, smooth(fear)), a = up + (far ? 0.25 : 0) + sin(an * 5 + (far ? 1 : 0)) * 0.06 + sin(an * 38) * 0.1 * fear, X = far ? -0.6 : -3.4, Y = -2.6; g.save(); g.translate(X, Y); g.rotate(a); const d = "M0 -1.9Q5 -4.3 10 0.2Q5 3.9 0 1.9Z"; line(g, P.line, 1.9, d); fill(g, far ? P.wool[2] : P.wool[0], d); if (!far) fill(g, P.red[1], "M1.8 -0.9Q5 -2.2 7.9 0.1Q5 1.9 1.8 0.9Z"); g.restore(); };
  const horn = (far) => { g.save(); g.translate(far ? 2.6 : -0.8, far ? -5.4 : -4.8); g.scale(far ? 0.72 : 0.92, far ? 0.72 : 0.92); g.drawImage(hornPic(P, false), -14, -7, 22, 20); if (hot > 0.02) { const A = g.globalAlpha; g.globalAlpha = A * min(1, hot); g.drawImage(hornPic(P, true), -14, -7, 22, 20); g.globalAlpha = A; if (!far) glow(g, P.hot[0], -4, 2, 13, 0.7 * hot * (0.8 + 0.2 * sin(an * 24))); } g.restore(); };
  ear(true); horn(true); g.drawImage(headPic(P), -11, -13, 26, 24); if (off) { g.globalAlpha *= 0.5; fill(g, P.id === "a" ? "#6b4436" : "#141c28", HEAD); g.globalAlpha /= 0.5; } ear(false); horn(false);
  /* 眼睛：跟着费尔的胆子变 */ const e = P.eye, br = P.id === "a" ? P.line : P.paper[3];
  if (off || happy || blink) line(g, e, 1.1, off ? "M2.6 -1.4L5.4 -0.2M2.6 -0.2L5.4 -1.4" : "M2.4 -0.4Q4 -2.4 5.6 -0.4");
  else if (hot > 0.3) { fill(g, e, "M2.2 -2L6 -0.8Q5.4 1 4 0.9Q2.4 0.5 2.2 -2Z"); dot(g, P.hot[1], 4.4, -0.2, 0.6); line(g, br, 1.2, "M1.4 -3.6L6.6 -1.6"); }
  else { dot(g, e, 4, -0.9, 1.35 + 0.45 * fear); dot(g, P.id === "a" ? "#ffffff" : P.line, 4.4, -1.4, 0.5); line(g, br, 0.9, `M2.4 ${(-3.6 - 0.2 * fear).toFixed(1)}L5.8 ${(-3.8 + 1.1 * (1 - fear) - 1.1 * fear).toFixed(1)}`); }
  g.restore(); g.restore();
}
const smooth = (k) => k * k * (3 - 2 * k);

/* ---------- 小红灯笼、孔明灯 ---------- */
/* 一盏圆灯笼，中心 (0, 0)，约 18 宽 22 高，底下一条穗子 */
const lampPic = (P, on) => pic("yxlamp" + P.id + (on ? 1 : 0), 26, 36, 4, (g) => { g.translate(13, 14); const d = "M-8.6 0Q-8.6 -7.4 0 -7.4Q8.6 -7.4 8.6 0Q8.6 7.4 0 7.4Q-8.6 7.4 -8.6 0Z"; line(g, P.line, 2, d); const a = P.id === "a", G = g.createRadialGradient(0, 1, 0.5, 0, 0, 9); if (on) { G.addColorStop(0, P.lamp[2]); G.addColorStop(0.36, a ? "#ffb54a" : "#9fe4ff"); G.addColorStop(1, a ? "#d5331f" : "#2f7ea4"); } else { G.addColorStop(0, a ? "#6d3430" : "#2b3a4a"); G.addColorStop(1, a ? "#47201f" : "#182230"); } g.fillStyle = G; g.fill(new Path2D(d));
  g.globalAlpha = on ? 0.5 : 0.35; line(g, on ? P.red[2] : P.line, 0.8, "M-4.6 -6.4Q-6.6 0 -4.6 6.4M0 -7.4L0 7.4M4.6 -6.4Q6.6 0 4.6 6.4"); g.globalAlpha = 1; const gc = on ? P.gold[0] : P.gold[2]; for (const y of [-9.2, 6.8]) { g.fillStyle = P.line; g.fillRect(-4.8, y - 0.5, 9.6, 3.4); g.fillStyle = gc; g.fillRect(-4, y + 0.2, 8, 2); } line(g, on ? P.red[0] : P.red[2], 1.5, "M-1.4 10L-1.8 17M0 10L0 18.6M1.4 10L1.8 17"); dot(g, gc, 0, 10.6, 1.4); line(g, P.line, 1, "M0 -9.4L0 -12.6"); });
/* k 0~1 多亮（灭了就是暗的那张），s 多大，sw 晃到哪 */
export function drawLamp(g, P, x, y, s, k, sw = 0) { g.save(); g.translate(x, y); g.rotate(sw); g.scale(s, s); if (k > 0.02) glow(g, P.lamp[0], 0, 1, 24, 0.62 * k); if (k < 0.99) g.drawImage(lampPic(P, false), -13, -14, 26, 36); if (k > 0.01) { const A = g.globalAlpha; g.globalAlpha = A * min(1, k); g.drawImage(lampPic(P, true), -13, -14, 26, 36); g.globalAlpha = A; } g.restore(); }
/* 孔明灯：上大下小，底下一团火 */
export const skyPic = (P) => pic("yxsky" + P.id, 30, 40, 3, (g) => { g.translate(15, 18); const d = "M-10 -8Q-9.6 -15 0 -15Q9.6 -15 10 -8L6.8 13L-6.8 13Z"; line(g, P.line, 1.8, d); const G = g.createLinearGradient(0, 14, 0, -15); G.addColorStop(0, P.lamp[2]); G.addColorStop(0.3, P.lamp[1]); G.addColorStop(1, P.id === "a" ? "#e8762e" : "#2f6f96"); g.fillStyle = G; g.fill(new Path2D(d)); g.globalAlpha = 0.4; line(g, P.paper[3], 0.8, "M-3.6 -14.6L-2.4 13M3.6 -14.6L2.4 13"); g.globalAlpha = 1; line(g, P.bamboo[2], 1.6, "M-6.8 13L6.8 13"); fill(g, P.ember[1], "M-2.6 15Q-3 10.6 0 7.4Q3 10.6 2.6 15Q0 17.6 -2.6 15Z"); fill(g, P.ember[2], "M-1.2 15Q-1.4 12.4 0 10.6Q1.4 12.4 1.2 15Z"); });
export const drawSky = (g, P, x, y, s, a = 1, rot = 0) => { if (a <= 0.01) return; g.save(); g.translate(x, y); g.rotate(rot); const A = g.globalAlpha; g.globalAlpha = A * min(1, a); glow(g, P.lamp[0], 0, 4, 30 * s, 0.5); g.scale(s, s); g.drawImage(skyPic(P), -15, -18, 30, 40); g.globalAlpha = A; g.restore(); };
void rnd; void clamp; void shade; void TAU;
