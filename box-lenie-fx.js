/* 皮肤「纸箱骑士」（乐尼，2027-01-02）的整套特效。只管画，不改判定。衣服、头盔、脸、硬纸板大剑在 box-lenie.js，小动作在 box-lenie-moves.js，刀光在 strikes.js 的 DOODLE。
   想法：乐尼学塞连斯，拿纸箱给自己糊了一身盔甲，招式都是拿蜡笔画出来的。（糊盔甲这段是给皮肤编的，只写在皮肤介绍里，别写进角色故事、百科、忧灵。塞连斯在文字里一律写名字。）
   蜡笔怎么画的：颜色是一块带白点的「图样」（crayon），所以线条里有纸的颗粒；每条线一秒重描八次（BOIL），边上会抖，像动画片里小孩的画；底下垫一道深边，夜里、亮的地图上都看得清。大块的先画成三张图轮着贴（boil），手机上不费劲。
   看得懂的地方：
     存了破魔斩：脚下一圈黄蜡笔，圈还剩多长就是还剩几秒；剑上画着一弯月亮。
     新月斩：普通的是一弯笑着的黄月亮；有控制的（重击、悬停放的）是橙红的，外面多描一弯更大的，眉毛是竖着的。
     悬停：踩一朵蜡笔云，粗箭头指着要放的方向；身边十二道太阳光，一道一道被擦掉，擦完就自动放，最后几道变红。
     破魔：被封的人脸上先打一个大红叉，再缩到头顶：一颗被划掉的星星（大招），外面那圈还剩多长就是还剩几秒。红叉两边都是红的，这是规则上的记号。
     大招好了：剑上画着一个红叉。下砸的圈有多大就打多远。
   对手那边：灰紫的旧纸箱、青色的缨子、紫青的蜡笔（isFoe：看配色认，改乐尼的 colors.cloak 时这里要一起改）。
   接法：boxBack（怪和对手后面）/ boxUnder（人后面）/ boxOver（人前面），看状态自己认；要叫一声的只有「打中」boxHit，剑气是 boxWave，封印是 boxSeal。
   东西记在 o.boxfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798874049"; import { trod } from "./belt-step.js?v=1798874049"; /* 忍斗里往里往外走，脚印也照走 */ import { boxMoves, moves0, MOVE_FX } from "./box-lenie-moves.js?v=1798874049"; /* 站着、走路、跑步的小动作 */
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, hyp = Math.hypot, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), pop = (k) => 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;
export const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色：自己的，对手的。每样 [面, 亮, 暗]。card 纸箱，foil 银纸，cape 床单披风，plume 红缨，tape 胶带，pj 睡衣；y o r b g w p 是那几支蜡笔 */
const MINE = { id: "a", card: ["#cf9c5e", "#eec78c", "#99683a"], foil: ["#dbe5ee", "#ffffff", "#97a6b8"], cape: ["#a8323e", "#d8635c", "#701f2c"], dotc: "#f0cfa4", plume: ["#e5493f", "#ff8f70", "#a42a30"], tape: ["#f4ead0", "#ffffff", "#cdbb92"], tape2: "#7cc4ee", pj: ["#dfe6ee", "#7e9fc4", "#a8b8cc"], pants: "#7e9fc4", boot: "#a9743f", hair: ["#cbc4b6", "#f4eee0", "#958d80"], line: "#1b1526", rim: "#ffe9bd",
  y: "#ffd94a", o: "#ff9a3c", r: "#ff4f45", b: "#58bbff", g: "#74e070", w: "#fff8e8", p: "#ff93bd" };
const FOE = { id: "b", card: ["#9a94b4", "#cbc6e0", "#625c80"], foil: ["#a9aecb", "#e4e8fb", "#686c90"], cape: ["#47379a", "#7a68cc", "#2b2062"], dotc: "#a99be6", plume: ["#35c4c4", "#9af0ea", "#1d7c86"], tape: ["#e2dcf6", "#ffffff", "#a79fc8"], tape2: "#f08ac8", pj: ["#b9b2d6", "#554c86", "#8a82b0"], pants: "#554c86", boot: "#5a5478", hair: ["#6a6190", "#aaa0d4", "#413a60"], line: "#120e20", rim: "#cfc6f2",
  y: "#c9a0ff", o: "#ff7ac0", r: "#ff5a8a", b: "#56e0e0", g: "#8fb4ff", w: "#f1ecff", p: "#9df0e0" };
export const isFoe = (C) => !!C && C.cloak !== "#3b3545";
export const palOf = (C) => (isFoe(C) ? FOE : MINE);
const CROSS = "#ff3d36"; /* 破魔的红叉：两边都是红的 */

/* ---------- 蜡笔 ---------- */
const pics = new Map(), paths = new Map(), grains = new Map();
export const P2 = (d) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
/* 一支蜡笔的颜色：一小块带纸纹的图样。浅点是纸的凸处蹭得薄，几个小洞是没涂上。rough：笔画毛边用的，一半没涂上 */
export function crayon(g, col, rough) {
  const key = col + (rough ? "r" : ""); let p = grains.get(key); if (p) return p; const n = 64, c = document.createElement("canvas"); c.width = c.height = n; const q = c.getContext("2d"); q.fillStyle = col; q.fillRect(0, 0, n, n);
  for (let i = 0; i < (rough ? 1500 : 760); i++) { const x = Math.floor(rnd(i, 1) * n), y = Math.floor(rnd(i, 2) * n), k = rnd(i, 3); if (rough ? k < 0.8 : k < 0.1) q.clearRect(x, y, k < 0.04 || rough ? 2 : 1, 1); else { q.fillStyle = k < 0.62 ? "rgba(255,250,235,0.3)" : "rgba(40,10,40,0.14)"; q.fillRect(x, y, k < 0.4 ? 2 : 1, 1); } }
  p = g.createPattern(c, "repeat") || col; try { p.setTransform && p.setTransform(new DOMMatrix([0.6, 0, 0, 0.6, 0, 0])); } catch (_) {} grains.set(key, p); return p;
}
let BOIL = 0; const setBoil = (an) => { BOIL = Math.floor(an * 8) % 64; };
export const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const trace = (g, L, j, s) => { const q = (p, i) => (j ? [p[0] + (rnd(i * 3 + s, BOIL) - 0.5) * j, p[1] + (rnd(i * 5 + s, BOIL + 7) - 0.5) * j] : p); let a = q(L[0], 0); g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 1; i < L.length - 1; i++) { const b = q(L[i], i), c = q(L[i + 1], i + 1); g.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2); } a = q(L[L.length - 1], L.length - 1); g.lineTo(a[0], a[1]); };
/* 一笔：底下一道深边，一圈毛边，上面两遍蜡笔（第二遍歪一点、细一点，压过的地方更浓）。j 抖多少，s 种子，edge 深边多浓 */
export function stroke(g, P, col, w, L, a = 1, { j = 1.8, s = 0, edge = 0.5, twice = true } = {}) { if (a <= 0.01 || L.length < 2 || w < 0.3) return; fade(g, a, () => { g.lineCap = g.lineJoin = "round"; if (edge) { const A = g.globalAlpha; g.globalAlpha = A * edge; g.strokeStyle = P.line; g.lineWidth = w + 2.6; trace(g, L, j, s); g.stroke(); g.globalAlpha = A; } if (twice) { g.strokeStyle = crayon(g, col, true); g.lineWidth = w + 0.9; trace(g, L, j, s); g.stroke(); } g.strokeStyle = crayon(g, col); g.lineWidth = twice ? w * 0.78 : w; trace(g, L, j, s); g.stroke(); if (twice) { g.lineWidth = w * 0.5; trace(g, L, j * 2.1, s + 31); g.stroke(); } }); }
export const arcPts = (x, y, rx, ry, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const b = lerp(a0, a1, i / n); return [x + cos(b) * rx, y + sin(b) * ry]; });
/* 一条折线只画前 k 成（一笔一笔画出来的样子） */
export function part(L, k) { if (k >= 1) return L; if (k <= 0) return []; const l = [0]; for (let i = 1; i < L.length; i++) l.push(l[i - 1] + hyp(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = l[l.length - 1] * k, R = [L[0]]; for (let i = 1; i < L.length; i++) { if (l[i] >= T) { const u = (T - l[i - 1]) / (l[i] - l[i - 1] || 1); R.push([lerp(L[i - 1][0], L[i][0], u), lerp(L[i - 1][1], L[i][1], u)]); break; } R.push(L[i]); } return R; }
/* 三张抖的不一样的图轮着贴。draw(g, 第几张) 里用 stroke 就行，图里也会跟着抖 */
function boil(g, key, w, h, z, draw, x, y, sx = 1, rot = 0, a = 1, sy = sx) { if (a <= 0.01) return; const v = BOIL % 3, c = pics.get(key + v) || pic(key + v, w, h, z, (q) => { const B = BOIL; BOIL = v * 11 + 3; q.translate(w / 2, h / 2); draw(q, v); BOIL = B; }), A = g.globalAlpha; g.save(); g.globalAlpha = A * min(1, a); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); }
/* 在一个形状里来回涂：ang 往哪边斜，gap 多密 */
function scrub(g, P, col, d, R, ang, gap, w, s = 0) { g.save(); g.clip(d instanceof Path2D ? d : P2(d)); g.rotate(ang); const L = []; for (let y = -R, i = 0; y <= R; y += gap, i++) L.push([(i % 2 ? 1 : -1) * R, y + (rnd(i, s + BOIL) - 0.5) * gap * 0.7]); stroke(g, P, col, w, L, 1, { j: 0, edge: 0, twice: false }); g.restore(); }
const starPts = (r, q = 0.45, a0 = -D, n = 5) => Array.from({ length: n * 2 + 1 }, (_, i) => { const b = a0 + i * PI / n, R = i % 2 ? r * q : r; return [cos(b) * R, sin(b) * R]; });
const polyP = (L) => { const p = new Path2D(); L.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
/* 小涂鸦：星星、花、太阳、云、爱心、乐尼画的骑士（小人） */
const DOOD = {
  star: (g, P, c) => { const L = starPts(15); scrub(g, P, c || P.y, polyP(L), 18, 0.7, 4, 3.4); stroke(g, P, c || P.y, 2.6, L, 1, { j: 1.2 }); },
  flower: (g, P) => { for (let i = 0; i < 5; i++) { const b = i * TAU / 5 - D; stroke(g, P, P.p, 2.8, arcPts(cos(b) * 7.5, sin(b) * 7.5, 5, 5, 0, TAU, 9), 1, { s: i }); } stroke(g, P, P.y, 6, [[-1, 0], [1, 0.4]], 1, { edge: 0 }); },
  sun: (g, P) => { scrub(g, P, P.o, polyP(arcPts(0, 0, 9, 9, 0, TAU, 12)), 10, 0.4, 3.4, 3.2); stroke(g, P, P.o, 2.6, arcPts(0, 0, 9, 9, 0, TAU, 12)); for (let i = 0; i < 8; i++) { const b = i * PI / 4; stroke(g, P, P.y, 2.6, [[cos(b) * 12.5, sin(b) * 12.5], [cos(b) * 18, sin(b) * 18]], 1, { s: i }); } },
  heart: (g, P) => { const L = []; for (let i = 0; i <= 20; i++) { const u = i / 20 * TAU; L.push([12 * sin(u) ** 3, -(10 * cos(u) - 4 * cos(2 * u) - 1.6 * cos(3 * u)) - 1]); } scrub(g, P, P.r, polyP(L), 15, -0.6, 3.6, 3.2); stroke(g, P, P.r, 2.6, L, 1, { j: 1 }); },
  /* 小人：大脑袋、乱头发、方箱子身子、举着剑、红披风。高约 74，脚底在 (0, 37) */
  kid: (g, P, c) => { const S = (col, w, L, s) => stroke(g, P, col, w, L, 1, { j: 1.4, s }); scrub(g, P, P.r, "M-8 -8L-25 24L-8 20Z", 30, 0.3, 4.2, 3.4); S(P.r, 2.6, [[-8, -8], [-25, 24], [-8, 20]], 1); S(c, 3, [[-5, 17], [-8, 35], [-13, 35.5]], 2); S(c, 3, [[5, 17], [8, 35], [13, 35.5]], 3); S(c, 3, [[-9, -9], [10, -8], [11, 17], [-10, 18], [-9, -9]], 4); S(P.y, 2.4, [[-4, 1], [0, 7], [6, 1]], 5); S(c, 3, arcPts(1, -21, 11, 11, 0, TAU, 12), 6); S(c, 2.6, [[-9, -28], [-13, -36], [-5, -32], [-3, -39], [2, -32], [8, -38], [9, -30]], 7); S(c, 3.2, [[4, -23], [4.4, -20]], 8); S(c, 3.2, [[9, -23], [9.2, -20]], 9); S(P.r, 2.2, [[3, -16], [6, -13.6], [10, -16]], 10); S(c, 3, [[10, -4], [19, -9]], 11); S(P.w, 4, [[18, -4], [30, -33]], 12); S(P.o, 3, [[14, -11], [25, -5]], 13); S(c, 3, [[-9, -4], [-17, 5]], 14); }
};
const doodle = (g, P, k, x, y, s, rot = 0, a = 1, c) => boil(g, "d" + k + P.id + (c || ""), 84, 92, 2.4, (q) => DOOD[k](q, P, c), x, y, s, rot, a);

/* ---------- 刀光（strikes.js 叫） ----------
   O 剑尖走过的路（尾巴在前，最后一个点在剑上），I 手这边。三支蜡笔一起划，中间来回涂几下；k 还剩几成 */
export function slashDoodle(g, C, O, I, k, t, big) {
  const P = palOf(C), n = O.length - 1, band = (r, from, wob, ph) => { const L = []; for (let i = Math.floor(n * from); i <= n; i++) { const u = 1 - i / n, s = r - wob * u * sin(i * 1.7 + ph); L.push([lerp(I[i][0], O[i][0], s), lerp(I[i][1], O[i][1], s)]); } return L; }; BOIL = Math.floor(t * 24) % 64;
  const Z = []; for (let i = Math.floor(n * 0.22); i <= n; i++) { const s = i % 2 ? 0.94 : 0.34 - 0.2 * (i / n); Z.push([lerp(I[i][0], O[i][0], s), lerp(I[i][1], O[i][1], s)]); } stroke(g, P, P.y, big ? 4.6 : 3.8, Z, 0.62 * k, { edge: 0.18, twice: false, j: 1.4 }); /* 来回涂的那几下 */
  for (const [r, from, w, c, wob, ph] of [[0.34, 0.34, 4, P.b, 0.05, 2], [0.66, 0.18, 4.8, P.o, 0.045, 0.7], [1, 0.02, big ? 7.4 : 6.2, P.r, 0.03, 0]]) stroke(g, P, c, w * (0.45 + 0.55 * k), band(r, from, wob, ph), min(1, k * 1.3), { s: ph * 9, j: 1.6, edge: 0.55 });
}
/* 剑停住的地方：崩开几根短线、一颗小星 */
export function pokeDoodle(g, C, p, a, age, T, big) { const P = palOf(C), k = age / T; if (k < 0 || k >= 1) return; BOIL = Math.floor(age * 24); for (let i = 0; i < 5; i++) { const b = a + (i - 2) * 0.5, r0 = 6 + 12 * out(k) * big, l = (8 + 5 * (i % 2)) * (1 - k) * big; stroke(g, P, [P.y, P.w, P.o][i % 3], 3.2, [[p[0] + cos(b) * r0, p[1] + sin(b) * r0], [p[0] + cos(b) * (r0 + l), p[1] + sin(b) * (r0 + l)]], 1 - k * k, { s: i, j: 1 }); } }
/* 跳起来劈到地上：地上画一圈歪歪扭扭的裂口 */
export function chopDoodle(g, C, x, age, big = 1) { if (age < 0 || age > 0.42) return; const P = palOf(C), k = age / 0.42, e = 1 - seg(k, 0.5, 1), r = 34 * out3(min(1, k * 3)) * big, L = []; BOIL = Math.floor(age * 20); for (let i = 0; i <= 10; i++) { const u = i / 5 - 1; L.push([x + u * r, i % 2 ? -(10 + 15 * (1 - abs(u))) * big * out(min(1, k * 4)) : 0]); } stroke(g, P, P.o, 4, L, e, { j: 1.4 }); stroke(g, P, P.y, 3, L.map(([X, Y]) => [lerp(x, X, 0.6), Y * 0.55]), e, { j: 1.4, s: 5, edge: 0 }); }

/* ---------- 新月斩：一弯小孩画的月亮 ----------
   弯的大小就是原来剑气的大小（半径 80 和 72 的两道弧）。ctl 有控制的：橙红、竖眉毛，外面多描一弯更大的 */
const MOON = "M16.3 -71.3A80 80 0 0 1 16.3 71.3L-11.1 60.6A72 72 0 0 0 -11.1 -60.6Z";
const moonDraw = (P, ctl) => (g) => { g.translate(-14, 0); const a = ctl ? P.o : P.y, b = ctl ? P.r : P.o, O = arcPts(-20, 0, 80, 80, -1.1, 1.1, 14), I = arcPts(-50, 0, 72, 72, 1, -1, 12); g.fillStyle = P.line; g.globalAlpha = 0.5; g.fill(P2(MOON)); g.globalAlpha = 1; g.fillStyle = a; g.globalAlpha = 0.5; g.fill(P2(MOON)); g.globalAlpha = 1; scrub(g, P, a, MOON, 96, 0.5, 6.4, 6.4); scrub(g, P, ctl ? P.r : P.w, MOON, 96, 0.5, 19, 2.4, 9); stroke(g, P, b, 4.6, [...O, ...I, O[0]], 1, { j: 2.6, edge: 0.75 });
  const E = [[38, -17], [51, -15]]; if (ctl) { stroke(g, P, P.line, 4, [[30, -27], [41, -20]], 1, { edge: 0, j: 0.6 }); stroke(g, P, P.line, 4, [[56, -26], [48, -20]], 1, { edge: 0, j: 0.6 }); for (const [x, y] of E) stroke(g, P, P.line, 5.4, [[x, y + 3], [x + 0.4, y + 6]], 1, { edge: 0, j: 0.4 }); stroke(g, P, P.line, 3.6, [[36, 10], [42, 5], [47, 10], [53, 5]], 1, { edge: 0, j: 0.6 }); } else { for (const [x] of E) stroke(g, P, P.line, 3.8, arcPts(x, -8, 4.6, 5.4, PI, TAU, 6), 1, { edge: 0, j: 0.5 }); stroke(g, P, P.line, 3.6, arcPts(45, 3, 7, 7.4, 0.25, PI - 0.25, 7), 1, { edge: 0, j: 0.5 }); stroke(g, P, P.p, 6, [[31, 2], [33, 2.4]], 0.9, { edge: 0, j: 0.5 }); }
  if (ctl) stroke(g, P, P.r, 5.4, arcPts(-20, 0, 92, 92, -0.92, 0.92, 14), 1, { j: 2.6, edge: 0.7 }); };
/* a 朝哪飞，big 多大，t 时间，ctl 有控制的，many 场上一共几道（多了就少画几笔） */
export function boxWave(g, C, x, y, a, big, t, ctl, many = 1) {
  const P = palOf(C); setBoil(t); g.save(); g.translate(x, y); g.rotate(a); if (big !== 1) g.scale(big, big); const CO = ctl ? [P.r, P.o, P.y] : [P.y, P.b, P.g];
  for (let i = 0, d = many > 4 ? 2 : 1; i < 5; i += d) { const h = (i - 2) * 25, l = 40 + 26 * rnd(i, Math.floor(t * 8)), x0 = -6 - abs(i - 2) * 9; stroke(g, P, CO[i % 3], 4.4, [[x0 - l, h + 3], [x0 - l * 0.66, h - 4], [x0 - l * 0.33, h + 4], [x0, h - 2]], 0.85, { s: i, j: 2, twice: many <= 4 }); } /* 后面拖着几道波浪线 */
  const back = cos(a) < -0.05; g.save(); if (back) g.scale(1, -1); boil(g, "moon" + P.id + (ctl ? 1 : 0), 130, 196, 2, moonDraw(P, ctl), 14, 0, 1, 0.05 * sin(t * 9)); g.restore(); /* 往左飞：翻一下，脸才是正的 */
  if (many <= 4) for (let i = 0; i < 3; i++) { const k = (t * 1.9 + i / 3) % 1, h = (rnd(i, Math.floor(t * 1.9 + i / 3)) - 0.5) * 110; doodle(g, P, "star", -18 - 90 * k, h + 14 * k, 0.5 * (1 - 0.5 * k), t * 4 + i, 1 - k); } g.restore();
}

/* ---------- 破魔 ----------
   被封的人：先在脸上打一个大红叉（两笔），再缩到头顶：一颗被划掉的星星，外面那圈还剩多长就是还剩几秒 */
const crossDraw = (P) => (g) => { DOOD.star(g, P, P.w); stroke(g, P, CROSS, 5.6, [[-14, -14], [0, 1], [15, 14]], 1, { j: 1.4, edge: 0.8 }); stroke(g, P, CROSS, 5.6, [[14, -15], [-1, 1], [-14, 15]], 1, { j: 1.4, edge: 0.8, s: 4 }); };
/* x、y 头顶那个记号放哪；left 还剩几秒（6 → 0）；fx、fy 脸在哪；r 叉多大 */
export function boxSeal(g, x, y, left, t, fx, fy, r = 24) {
  const P = MINE, age = 6 - left; setBoil(t); g.save(); if (age < 0.95 && fy != null) { const s = 1 + 0.5 * (1 - out(min(1, age / 0.12))), e = 1 - seg(age, 0.72, 0.95), R = r * s; stroke(g, P, CROSS, 9.5, part([[fx - R, fy - R], [fx - 2, fy + 2], [fx + R, fy + R]], seg(age, 0, 0.1)), e, { j: 2.4, edge: 0.8 }); stroke(g, P, CROSS, 9.5, part([[fx + R, fy - R], [fx + 2, fy + 1], [fx - R, fy + R]], seg(age, 0.1, 0.2)), e, { j: 2.4, edge: 0.8, s: 9 }); }
  const k = pop(seg(age, 0.66, 0.92)); if (k > 0) { const blink = left < 0.9 ? 0.6 + 0.4 * sin(t * 20) : 1, q = clamp(left / 6, 0, 1); fade(g, blink, () => { boil(g, "cross", 50, 50, 3, crossDraw(P), x, y, 0.62 * k, 0.07 * sin(t * 4)); stroke(g, P, P.w, 2.6, arcPts(x, y, 14.5 * k, 14.5 * k, -D, -D + TAU * q, 20), 1, { j: 1, edge: 0.6, twice: false }); }); } g.restore();
}
let seen = -1e9;
/* 被破魔的人，封印要不要画成蜡笔的：看是谁封的；录像里不知道是谁封的，就看场上有没有穿这款的 */
export const boxSealOn = (t) => (t._sealBy ? !!t._sealBy._box : performance.now() - seen < 400);

/* 放大招那一下，身后：蜡笔一道一道往外划，像太阳光；正中一个大红叉，四周蹦出几个涂鸦。全在怪和对手后面 */
function sceneFx(g, q, k, P) {
  const t = q.t, x = q.x, y = q.y - 62, e = 1 - seg(t, 1.25, 1.75), C = [P.y, P.b, P.p, P.g, P.o]; BOIL = Math.floor(t * 9); if (e <= 0) return;
  for (let i = 0; i < 20; i++) { const b = i * TAU / 20 + 0.08 * rnd(i, q.s), u = out3(seg(t, 0.02 + 0.006 * i, 0.3 + 0.006 * i)), r0 = 60 + 10 * (i % 2) + 46 * seg(t, 1, 1.75), r1 = 118 + (i % 2 ? 76 : 36) + 14 * rnd(i, 4); if (u <= 0) continue; const Y = (d) => y + sin(b) * d * 0.78, L = []; for (let j = 0; j <= 4; j++) { const d = lerp(r0, lerp(r0, max(r0 + 4, r1), u), j / 4); L.push([x + cos(b) * d - sin(b) * (j % 2 ? 4 : -4), Y(d)]); } if (L[4][1] > q.gy - 2 && !q.air) { for (const p of L) p[1] = min(p[1], q.gy - 2); } stroke(g, P, C[i % 5], i % 2 ? 7 : 9, L, 0.85 * e, { s: i, j: 2.4, edge: 0.35 }); }
  const X = 58, s = 1 + 0.16 * (1 - out(seg(t, 0.06, 0.3))); stroke(g, P, CROSS, 17, part([[x - X * s, y - 62 * s], [x - 20, y - 16], [x + 24, y + 22], [x + X * s, y + 58 * s]], seg(t, 0.03, 0.14)), 0.95 * e, { j: 3, edge: 0.7 }); stroke(g, P, CROSS, 17, part([[x + X * s, y - 60 * s], [x + 18, y - 18], [x - 22, y + 20], [x - X * s, y + 60 * s]], seg(t, 0.14, 0.26)), 0.95 * e, { j: 3, edge: 0.7, s: 9 });
  [["star", -128, -74, 1], ["sun", 122, -88, 1.25], ["kid", -150, 10, 0.8], ["heart", 96, -128, 0.8], ["flower", 146, 2, 1], ["star", -84, -136, 0.8]].forEach(([d, X1, Y1, z], i) => { const u = pop(seg(t, 0.2 + 0.05 * i, 0.5 + 0.05 * i)); if (u > 0) doodle(g, P, d, x + X1, y + Y1 - 6 * abs(sin(t * 5 + i)), z * u, 0.16 * sin(t * 6 + i * 2), e, d === "kid" ? P.w : undefined); });
}
/* 放大招那一下，身前：一圈蜡笔推出去，推到震得开人的地方 */
function shoutFx(g, q, k, P) { const u = out3(min(1, q.t / 0.34)), r = q.R * u, e = 1 - seg(q.t, 0.3, 0.62); BOIL = Math.floor(q.t * 20); if (e <= 0) return; const n = 30, L = []; for (let i = 0; i <= n; i++) { const b = i * TAU / n, w = r * (i % 2 ? 1 : 0.94); L.push([q.x + cos(b) * w, q.y - 45 + sin(b) * w]); } stroke(g, P, CROSS, 7 * (1 - 0.5 * u), L, e, { j: 2.6 }); stroke(g, P, P.y, 4, L.map(([X, Y]) => [lerp(q.x, X, 0.9), lerp(q.y - 45, Y, 0.9)]), 0.8 * e, { j: 2.6, s: 5, edge: 0.3 }); }

/* ---------- 小的 ---------- */
/* 一小片硬纸板：飞着翻 */
export function bit(g, P, x, y, s, rot, a, c = 0) { if (a <= 0.01) return; const A = g.globalAlpha, f = cos(rot * 1.7), col = c === 1 ? P.tape : c === 2 ? P.foil : P.card; g.save(); g.globalAlpha = A * min(1, a); g.translate(x, y); g.rotate(rot); g.scale(1, 0.35 + 0.65 * abs(f)); g.fillStyle = P.line; g.fillRect(-s - 0.9, -s * 0.72 - 0.9, s * 2 + 1.8, s * 1.44 + 1.8); g.fillStyle = f > 0 ? col[0] : col[2]; g.fillRect(-s, -s * 0.72, s * 2, s * 1.44); g.fillStyle = col[1]; g.fillRect(-s, -s * 0.72, s * 2, s * 0.4); g.restore(); }
export function bits(g, P, x, y, t, n, pow, s, dir = 0, gy = 1e9, r = 3, life = 0.7) { for (let i = 0; i < n; i++) { const T = life * (0.7 + 0.5 * rnd(i, s)), k = t / T; if (k >= 1) continue; const b = -D + (rnd(i, s + 1) - 0.5) * 2.8 + dir * 0.7, v = pow * (0.5 + 0.7 * rnd(i, s + 2)), e = (1 - Math.exp(-3 * t)) / 3; bit(g, P, x + cos(b) * v * e, min(gy - 1, y + sin(b) * v * e + 260 * t * t), r * (0.7 + 0.7 * rnd(i, s + 3)), t * (7 + 5 * rnd(i, s)) * (i % 2 ? 1 : -1) + i, min(1, (1 - k) * 2.6), (i + s) % 4 === 3 ? 1 : (i + s) % 5 === 2 ? 2 : 0); } }
/* 打中：一团乱涂的刺猬星，四种颜色轮着来；重的大一圈，再转个圈圈 */
const burstDraw = (P, c, c2) => (g) => { const L = starPts(25, 0.56, 0.2, 9); scrub(g, P, c, polyP(L), 27, 0.6, 5, 4.4); stroke(g, P, c2, 3.6, L, 1, { j: 2.6, edge: 0.75 }); stroke(g, P, P.w, 4, arcPts(0, 0, 6, 6, 0, TAU * 0.92, 9), 0.9, { edge: 0, j: 1.4 }); };
function hitFx(g, q, k, P) { const b = q.big, c = [[P.y, P.r], [P.w, P.b], [P.o, P.y], [P.y, P.g]][q.s % 4], u = pop(min(1, k * 4)), e = 1 - seg(k, 0.5, 1); BOIL = Math.floor(q.t * 16) + q.s; boil(g, "hit" + P.id + (q.s % 4), 64, 64, 2.4, burstDraw(P, c[0], c[1]), q.x, q.y, 0.84 * b * u * (1 + 0.15 * k), q.a, e); if (!q.few) { for (let i = 0; i < 4; i++) { const d = q.a + i * TAU / 4 + 0.4, r = (28 + 20 * out(k)) * b; stroke(g, P, c[1], 3.4, [[q.x + cos(d) * r, q.y + sin(d) * r], [q.x + cos(d) * (r + 9 * b * (1 - k)), q.y + sin(d) * (r + 9 * b * (1 - k))]], e, { s: i, j: 1.2 }); } if (b > 1) { const L = []; for (let i = 0; i <= 20; i++) { const a = i * 0.72 + q.a, r = 34 * (i / 20) * u; L.push([q.x + cos(a) * r, q.y + sin(a) * r]); } stroke(g, P, P.o, 3.6, part(L, seg(k, 0, 0.35)), e, { s: 3 }); } } }
/* 闪避：人窜出去，后面留下几个蜡笔小人，一个比一个淡，像连着画了三张 */
function dashFx(g, q, k, P) { const t = q.t, a = 1 - seg(t, q.end, q.end + 0.34), dx = q.cx - q.x0, dy = q.cy - q.y0, l = hyp(dx, dy), s = sign(dx) || q.f; if (a <= 0 || l < 8) return; const A = Math.atan2(dy, dx), n = [-sin(A), cos(A)]; BOIL = Math.floor(t * 14); [[-26, 0.95, P.b], [-6, 0.75, P.y], [16, 1, P.r], [34, 0.7, P.g]].forEach(([h, m, c], i) => { const L = []; for (let j = 0; j <= 6; j++) { const u = lerp(1 - m * 0.9, 0.84, j / 6), w = h + (j % 2 ? 3 : -3); L.push([q.x0 + dx * u + n[0] * w, q.y0 + dy * u + n[1] * w]); } stroke(g, P, c, 4.2, L, a * 0.9, { s: i, j: 1.8 }); });
  for (let i = 0; i < 3; i++) { const u = [0.02, 0.34, 0.64][i]; if (l * (1 - u) < 24) continue; g.save(); g.translate(q.x0 + dx * u, q.y0 + dy * u + 4); g.scale(s, 1); doodle(g, P, "kid", 0, 0, 1, 0.16, a * [0.5, 0.72, 0.95][i], [P.b, P.g, P.w][i]); g.restore(); } }
/* 二段跳：脚下一根蜡笔弹簧，压扁再弹开，弹完掉下去 */
function springFx(g, q, k, P) { const h = k < 0.14 ? lerp(24, 7, k / 0.14) : lerp(7, 38, pop(seg(k, 0.14, 0.5))), e = 1 - seg(k, 0.6, 1), y = q.y + 6 + 46 * k * k, L = [[q.x - 13, y]]; for (let i = 0; i <= 7; i++) L.push([q.x + (i % 2 ? -12 : 12), y + h * (i + 0.5) / 8]); L.push([q.x - 13, y + h]); BOIL = Math.floor(q.t * 14); stroke(g, P, P.o, 4.2, L, e, { j: 1.2 }); stroke(g, P, P.r, 5, [[q.x - 16, y - 1], [q.x + 16, y]], e, { s: 3, j: 1.2 }); stroke(g, P, P.y, 4, [[q.x - 15, y + h + 2], [q.x + 15, y + h + 1]], e, { s: 5, j: 1.2 }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const d = 18 + 16 * out(k) + i * 4; stroke(g, P, P.w, 3, [[q.x + s * d, y + 3 + 9 * i], [q.x + s * (d + 9 * (1 - k)), y + 6 + 11 * i]], e, { s: i + 7, j: 1 }); } }
/* 下砸：地上炸开一圈蜡笔尖刺，圈有多大打多远 */
function slamFx(g, q, k, P, a, front) { const t = q.t, u = out3(min(1, t / 0.16)), e = 1 - seg(t, 0.42, 0.8), y = q.gy + 2, R = q.R; BOIL = Math.floor(t * 12); if (e <= 0) return;
  if (!front) { const N = 18, L = []; for (let i = 0; i <= N; i++) { const v = i / (N / 2) - 1; L.push([q.x + v * R * u, y - 4 - (i % 2 ? (24 + 44 * (1 - abs(v)) * (0.7 + 0.5 * rnd(i, q.s))) * out(seg(t, 0.02 + 0.1 * abs(v), 0.14 + 0.1 * abs(v))) * (1 - 0.5 * seg(t, 0.3, 0.8)) : 0)]); } stroke(g, P, P.r, 6, L, e, { j: 2 }); stroke(g, P, P.y, 4.6, L.map(([X, Y]) => [lerp(q.x, X, 0.84), y - 4 + (Y - y + 4) * 0.6]), e, { j: 2, s: 5, edge: 0.3 }); stroke(g, P, P.w, 4, arcPts(q.x, y, R * u, R * u * 0.1, 0, TAU, 26), e, { j: 1.6, s: 2 }); return; }
  stroke(g, P, P.o, 5, arcPts(q.x, y, R * u * 0.97, R * u * 0.1, 0.1, PI - 0.1, 16), e, { j: 1.8, s: 8 }); bits(g, P, q.x, y - 8, t, 12, 330, q.s, 0, y, 4, 0.9); for (const s of [-1, 1]) doodle(g, P, "star", q.x + s * R * (0.3 + 0.5 * u), y - 20 - 66 * out(k) + 60 * k * k, 0.75, t * 5 * s, e); }
function landFx(g, q, k, P) { for (const s of [-1, 1]) stroke(g, P, P.w, 3, arcPts(q.x + s * (13 + 9 * out(k)), q.gy - 1, 7, 6 * (1 - k * 0.5), s > 0 ? -D : -D, s > 0 ? 0.3 : -PI - 0.3, 6), 0.85 * (1 - seg(k, 0.4, 1)), { j: 1, s: s + 2 }); }
/* 挨打：盔甲上崩掉几片纸板、胶带 */
function tornFx(g, q, k, P) { bits(g, P, q.x, q.y, q.t, q.n, 190, q.s, q.dir, q.gy, 3.8, 0.85); }
/* 剑气贴着地飞过去：地上拖一道蜡笔印 */
function markFx(g, q, k, P) { stroke(g, P, [P.y, P.b, P.g, P.o][q.s % 4], 3.6, [[q.x - 17, q.y + 1], [q.x - 6, q.y - 2], [q.x + 5, q.y + 2], [q.x + 17, q.y - 1]], 0.9 * (1 - seg(k, 0.4, 1)), { s: q.s, j: 1.4 }); }

/* ---------- 悬停 ---------- */
const cloudDraw = (P) => (g) => { const d = "M-34 6C-46 4 -44 -12 -31 -11C-31 -24 -12 -27 -7 -17C0 -28 20 -25 20 -12C32 -16 44 -4 34 5C26 12 -24 12 -34 6Z", L = []; for (const [x, y, r, a0, a1] of [[-32, -2, 10, 2.2, 4.9], [-18, -12, 11, 3.5, 5.7], [6, -12, 13, 3.6, 6], [28, -4, 11, 4.4, 7.4]]) L.push(...arcPts(x, y, r, r, a0, a1, 5)); L.push([0, 10], L[0]); g.fillStyle = P.w; g.globalAlpha = 0.5; g.fill(P2(d)); g.globalAlpha = 1; scrub(g, P, P.w, d, 48, 0.35, 5, 4.6); scrub(g, P, P.b, "M-40 2H40V14H-40Z", 48, 0.35, 8, 2.8, 4); stroke(g, P, P.b, 3.8, L, 1, { j: 1.6, edge: 0.7 }); };
function hoverFx(g, P, x, y, [dx, dy], left, an, R) {
  setBoil(an); boil(g, "cloud" + P.id, 104, 56, 2.4, cloudDraw(P), x, y + 9 + sin(an * 5) * 1.4, 0.92); const a = Math.atan2(dy, dx), X = x, Y = y - 48, at = (r, s = 0) => [X + cos(a) * r - sin(a) * s, Y + sin(a) * r + cos(a) * s];
  const go = (an * 2.2) % 1, l1 = 148, pts = []; for (let i = 0; i <= 5; i++) pts.push(at(lerp(50, l1, i / 5), i % 2 ? 2.4 : -2.4)); stroke(g, P, P.o, 9, pts, 0.96, { j: 1.8, edge: 0.75 }); for (let i = 0; i < 3; i++) { const u = (i + go) / 3, r = lerp(54, l1 - 6, u); stroke(g, P, P.y, 4.4, [at(r), at(r + 11)], sin(PI * u), { edge: 0, j: 0.8, s: i }); } stroke(g, P, P.r, 8, [at(150, -19), at(176), at(150, 19)], 1, { j: 1.8, edge: 0.8 }); /* 粗箭头：指着要放的方向 */
  const n = Math.ceil(left * 12 - 0.02); for (let i = 0; i < 12; i++) { const b = -D + (i + 0.5) * TAU / 12, on = i >= 12 - n, c = n <= 3 ? P.r : P.y, r0 = 38, r1 = 47; if (on) stroke(g, P, c, 4.6, [[X + cos(b) * r0, Y + sin(b) * r0], [X + cos(b) * r1, Y + sin(b) * r1]], 1, { s: i, j: 1.2, edge: 0.7 }); else fade(g, 0.3, () => { g.fillStyle = P.w; g.beginPath(); g.arc(X + cos(b) * 42, Y + sin(b) * 42, 1.5, 0, TAU); g.fill(); }); } /* 十二道太阳光：还剩几道就是还剩几个四分之一秒 */
}
/* 存着一记破魔斩：脚下一圈黄蜡笔，从后往前擦，还剩多长就是还剩几秒 */
function readyFx(g, P, x, y, left, an) { const k = clamp(left / 5, 0, 1); setBoil(an); stroke(g, P, P.y, 4.6, arcPts(x, y + 2, 31, 8.4, -D, -D + TAU * k, 26), left < 1 ? 0.6 + 0.4 * sin(an * 22) : 1, { j: 1.5, edge: 0.6 }); for (let i = 0; i < 2; i++) { const b = an * 2.6 + i * PI, s = sin(b); doodle(g, P, "star", x + cos(b) * 33, y + 1 + s * 9, 0.34 + 0.06 * s, an * 3, 0.95); } }

const DRAW = { hit: hitFx, dash: dashFx, spring: springFx, slam: slamFx, land: landFx, torn: tornFx, scene: sceneFx, shout: shoutFx, mark: markFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id] || typeof document === "undefined") return; warm[P.id] = true; const g = pic("tmp", 4, 4, 1, () => {}).getContext("2d"); for (let v = 0; v < 3; v++) { BOIL = v; for (const c of [0, 1]) boil(g, "moon" + P.id + c, 130, 196, 2, moonDraw(P, c), 0, 0); for (let i = 0; i < 4; i++) { const c = [[P.y, P.r], [P.w, P.b], [P.o, P.y], [P.y, P.g]][i]; boil(g, "hit" + P.id + i, 64, 64, 2.4, burstDraw(P, c[0], c[1]), 0, 0); } boil(g, "cross", 50, 50, 3, crossDraw(MINE), 0, 0); } }

/* 打中了（fighter.js、game.js 叫） */
export function boxHit(o, x, y, big = 1, dir = 0) { const a = o.boxfx; if (!a || !o._box) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 16, gy: a.gy, t: 0, T: 0.42, big, dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 9, few: c > 3 }); if (c > 9) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).box(big > 1 ? "thump" : "hit"); }

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, ult 破魔震多远, waves 飞着的剑气, dir() 悬停指着哪, hover 悬停最多几秒, floor(x, y) 脚下地面多高, near() 最近的对手多远 } */
function tick(o, R) {
  const P = palOf(o.C), f = o.face || 1; let a = o.boxfx;
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.boxfx = { ...moves0(o.anim), fx: [], n: 0, an: o.anim, st: o.st, ult: o.ultAt, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, gy: o.y, hp: o.hp, lost: 0, walk: 0, P }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; seen = performance.now(); const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).box(k), dx = o.x - a.x, dy = o.y - a.y, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }; a.gy = gy;
  a.ready = o.en >= 100 && !(o.sealT > 0) && !down; a.moon = o.hReady > 0 && !down ? o.hReady : 0; a.down = down;
  /* 挨打 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.16; add("torn", 0.95, { y: o.y - 48, n: min(9, 3 + Math.round((a.hp - o.hp) / o.max * 40)), dir: -f }); say("torn"); a.jolt = 1; } a.hp = o.hp;
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { f: o.vx ? sign(o.vx) : f, end: 9, x0: o.x, y0: o.y - 38, cx: o.x, cy: o.y - 38 }); say("dash"); }
    else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (o.st === "hover") say("cloud");
    if (a.st === "plunge" && o.ground) { add("slam", 0.9, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { add("torn", 1.1, { y: o.y - 50, n: 9, dir: 0 }); say("out"); }
  }
  if (o.ultAt !== a.ult) { const nu = o.ultAt != null && (a.ult == null || abs(o.ultAt - a.ult) > 0.25) && o.anim - o.ultAt < 0.3; a.ult = o.ultAt; if (nu) { a.fx = a.fx.filter((q) => q.k !== "scene" && q.k !== "shout"); add("scene", 1.8, { air: !o.ground }); add("shout", 0.64, { R: R.ult }); say("cross"); } } /* 录像、联机里 ultAt 每次收到都差一点点：差得远才算又放了一次 */
  if (a.dash) { a.dash.cx = o.x; a.dash.cy = o.y - 38; }
  if (o.ground || o.st !== "jump") { a.up = a.rise = 0; } else { a.up = (a.up || 0) + dt; a.rise = o.vy < (a.vy || 0) - 4 ? (a.rise || 0) + a.vy - o.vy : 0; } a.vy = o.vy || 0; const j = o.jumps | 0, j2 = o.remote && a.up > 0.2 && a.rise > 28 && a.an - (a.sprung ?? -9) > 0.6; if (j2) a.sprung = a.an; if (((j > a.jumps && j > 1) || j2) && !o.ground) { /* j2：收到的状态没写跳了几下，看是不是忽然又往上窜 */ add("spring", 0.5); say("spring"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("land", 0.36); a.jumps = j;
  /* 联机对手、录像：收到的剑气没写是不是有控制的那种，看它冒出来的时候人在干什么（重击、悬停）来认；只记给画画用（_big） */
  if (o.remote) { if (o.st === "hover") a.hov = a.an; const was = a.seen || [], now = []; for (const w of R.waves || []) { const q = was.find((e) => e.d === w.dir && abs(w.x - e.x) < 130 && abs(w.y - e.y) < 110); w._big = q ? q.big : (o.st === "attack" && o.move === "heavy") || a.an - (a.hov ?? -9) < 0.35; now.push({ x: w.x, y: w.y, d: w.dir, big: w._big }); } a.seen = now; }
  for (const w of R.waves || []) { if (w.arrow || w.orb || w.blade || w.coin || abs(w.dy || 0) > 0.3) continue; const y = R.floor ? R.floor(w.x, w.y) : gy; if (y - w.y > 95 || y < w.y || a.fx.some((q) => q.k === "mark" && abs(q.x - w.x) < 34 && abs(q.y - y) < 6 && q.t < 0.3)) continue; add("mark", 0.8, { x: w.x, y }); }
  boxMoves(o, a, { near: R.near ? R.near() : 9999, walk: abs(dx) < 60 ? trod(o, a, dx) : 0 }, dt, down, add, say); if (o.rig) o.rig.box = a;
  a.ground = o.ground; a.x = o.x; a.y = o.y; if (a.fx.length > 56) a.fx.splice(0, a.fx.length - 56); a.st = o.st; return a;
}
const show = (g, a, q, cam, front) => { g.save(); if (cam) g.translate(-cam, 0); (DRAW[q.k] || MOVE_FX[q.k])(g, q, clamp(q.t / q.T, 0, 1), a.P, a, front); g.restore(); };
const each = (g, a, K, cam, front) => { for (const k of K) for (const q of a.fx) if (q.k === k) show(g, a, q, cam, front); };
/* 怪和对手都没画的时候先画：大招的红叉和涂鸦、下砸的尖刺 */
export function boxBack(g, o, cam, R) { const a = tick(o, R); each(g, a, ["scene", "slam"], cam, false); }
/* 人画之前 */
export function boxUnder(g, o, cam, R) {
  const a = o.boxfx; if (!a) return; const P = a.P, x = o.x - cam; each(g, a, ["road", "foot", "mark", "dash", "spring", "land"], cam); setBoil(a.an);
  if (o.st === "plunge") for (const [i, h, c] of [[-1, 90, P.b], [0, 130, P.r], [1, 104, P.y]]) stroke(g, P, c, 5, [[x + i * 15, o.y - 30 - h], [x + i * 15 + 4, o.y - 30 - h * 0.66], [x + i * 15 - 4, o.y - 30 - h * 0.33], [x + i * 15, o.y - 30]], 0.9, { s: i + 3, j: 2 });
  if (a.moon > 0 && o.st !== "hover") readyFx(g, P, x, o.y, a.moon, a.an);
  if (o.st === "hover" && o.hp > 0) hoverFx(g, P, x, o.y, R.dir ? R.dir() : [o.face || 1, 0], 1 - clamp((o.t || 0) / (R.hover || 3), 0, 1), a.an, R);
}
/* 人画完以后 */
export function boxOver(g, o, cam) { const a = o.boxfx; if (!a) return; each(g, a, ["slam"], cam, true); each(g, a, ["shout", "torn", "puff", "zed", "hit"], cam); }
