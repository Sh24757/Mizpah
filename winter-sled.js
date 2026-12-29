/* 「糖霜」的闪避（喜灵，2026-12-29，站长：「给喜灵那个皮肤加上闪加上特效，不需要给攻击」）：跳上一架小雪橇滑过去。
   只管画：闪多远、闪多久、无敌多久、打不打得到人，一样都没动。地上：身后扬起雪，留两道橇印；空中：橇头朝着飞的方向，后面拖一路金星。
   接法：人画之前叫 sledUnder，画完叫 sledOver，中间拿 sledPose 给 rig.js 摆坐姿。看 o.st === "dodge" 自己认出来，录像、联机也就自动有。
   东西记在 o.sled 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798524070";
import { flake, quilt } from "./winter-fx.js?v=1798524070";
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), out = (k) => 1 - (1 - k) * (1 - k), rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const ICE = "#cfe8fa", GOLD = "#ffd35a", EDGE = "#4a1a28", SEAT = 7; /* SEAT：坐下来身子低多少 */
const dots = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of L) if (r > 0.25) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); };
const stars = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r, a] of L) if (r > 0.4) { for (let i = 0; i < 8; i++) { const q = a + i * PI / 4, l = i % 2 ? r * 0.36 : r; g[i ? "lineTo" : "moveTo"](x + cos(q) * l, y + sin(q) * l); } g.closePath(); } g.fill(); };

/* ---------- 雪橇：画一次存成图。(0,0) 是橇板底下、人坐的地方，朝右 ---------- */
const RUN = "M-31 -8Q-32 -2 -25 -2L25 -2Q39 -2 40 -13Q40.4 -23 31.6 -23Q25.6 -22.6 26.6 -17";
let art = null;
function sledPic() {
  if (art) return art; const Z = 3, c = art = document.createElement("canvas"); c.width = 96 * Z; c.height = 44 * Z; const g = c.getContext("2d"); g.scale(Z, Z); g.translate(44, 40); g.lineJoin = "round"; const run = new Path2D(RUN);
  const runner = (far) => { g.save(); if (far) g.translate(4, -4); g.lineCap = "round"; g.strokeStyle = far ? "#5c1a28" : "#7d2430"; g.lineWidth = 6.6; g.stroke(run); g.strokeStyle = far ? "#cdbfc0" : "#fffaf2"; g.lineWidth = 4.4; g.stroke(run); g.lineCap = "butt"; g.setLineDash([5, 5.4]); g.strokeStyle = far ? "#9c2c33" : "#d8393c"; g.stroke(run); g.restore(); }; /* 红白条的糖 */
  const post = (x, far) => { g.lineCap = "round"; for (const [col, w] of [["#6b4312", 5], [far ? "#b98f35" : "#f0c95a", 2.9]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, -4); g.lineTo(x + 1.6, -13); g.stroke(); } };
  runner(true); post(-15, true); post(18, true); g.fillStyle = EDGE; g.beginPath(); g.roundRect(-34.4, -19.4, 62, 9, 4); g.fill(); g.fillStyle = "#c23f3f"; g.beginPath(); g.roundRect(-33, -18, 59.2, 6.2, 3); g.fill(); g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(-31, -17.4, 55, 1.5); /* 橇面 */
  const cloth = new Path2D("M-27 -18.6L13 -18.6L14.4 -9.6Q9.4 -6.6 5.8 -9.8Q1 -6.2 -3 -9.8Q-8 -6.2 -12 -9.8Q-17 -6.2 -21 -9.8Q-25 -7 -28.6 -9.8Z"); g.strokeStyle = EDGE; g.lineWidth = 2.4; g.stroke(cloth); g.save(); g.clip(cloth); g.translate(-30, -22); g.scale(0.56, 0.56); g.drawImage(quilt(), 0, 0, 116, 136); g.restore(); /* 铺着一块百衲布，跟袋子一样的布 */
  post(-20); post(13); runner(false);
  g.fillStyle = "#6b4312"; g.beginPath(); g.arc(33.4, -12, 4.5, 0, TAU); g.fill(); g.fillStyle = "#ffcf4d"; g.beginPath(); g.arc(33.4, -12.4, 3.7, 0, TAU); g.fill(); g.fillStyle = "#fff3bf"; g.beginPath(); g.arc(32.2, -13.8, 1.2, 0, TAU); g.fill(); g.strokeStyle = "#6b4312"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(30.8, -11.4); g.lineTo(36, -11.4); g.stroke(); /* 橇头挂一颗铃铛 */
  return c;
}
/* 橇和人一起歪：跟 rig.js 里整个人转的那个点对上 */
function seat(g, x, y, f, a, hop) { g.translate(x, y + SEAT - hop - 40); g.scale(f, 1); g.rotate(a); g.translate(0, 40 - SEAT); }
const sledAt = (g, x, y, f, a, hop, al = 1) => { g.save(); g.globalAlpha *= al; seat(g, x, y, f, a, hop); g.drawImage(sledPic(), -44, -40, 96, 44); g.restore(); };
const hopOf = (t) => (t < 0.09 ? 9 * sin(PI * t / 0.09) : 0); /* 跳上去的那一下 */

/* 坐姿：腿往前伸搭在橇上，拐杖指着前面，另一只手举起来。滑完那一下是跳下来的姿势（腿收着，落地再伸直），省得脚陷进地里。都不是 = null */
export function sledPose(o) {
  const a = o._sled && o.sled, r = a && a.ride; if (!a) return null;
  if (r && o.st === "dodge") { const w = sin(r.t * 38) * 0.1; return { y: SEAT - hopOf(r.t), rot: r.a, lean: 0.12, head: -0.1, sx: 1, sy: 1, fl1: -0.42, fl2: 0.86, bl1: -0.12, bl2: 0.66, fa1: 0.42, fa2: -0.16, wpn: -0.62 + w * 0.5, ba1: -2.3 + w, ba2: -1.85 - w }; }
  const q = a.off; if (!q || q.t > 0.14 || !(o.st === "idle" || o.st === "run" || o.st === "jump")) return null; const k = q.t / 0.14, e = (1 - k) * (1 - k), D = PI / 2; return { y: SEAT * e - 9 * sin(PI * k), rot: q.a * e, lean: 0.12 * e, fl1: D - 0.1 - 1.5 * e, fl2: D + 0.05 + 0.1 * e, bl1: D + 0.15 - 1.1 * e, bl2: D + 0.12 + 0.3 * e };
}

function tick(o) {
  let a = o.sled; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) a = o.sled = { an: o.anim, st: o.st, t: o.t, x: o.x, y: o.y, n: 0, ride: null, off: null, runs: [], snow: [], puff: [] }; /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1), dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy), was = a.t; a.an = o.anim; a.x = o.x; a.y = o.y; a.t = o.t;
  for (const L of [a.runs, a.puff]) for (const q of L) q.t += dt; for (const q of a.snow) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 700 * dt; if (q.vy > 0 && q.y > q.fl) { q.y = q.fl; q.vx *= 0.8; } } a.runs = a.runs.filter((q) => q.t < (q.air ? 0.6 : 1.3)); a.snow = a.snow.filter((q) => q.t < q.T); a.puff = a.puff.filter((q) => q.t < 0.42); if (a.off && (a.off.t += dt) > 0.3) a.off = null;
  if (o.st !== "dodge") { if (a.ride) { const r = a.ride; a.ride = null; a.off = { t: 0, x: o.x, y: o.y, f: r.f, m: r.m, a: r.a, air: !o.ground }; a.puff.push({ t: 0, x: o.x, y: o.y, f: r.m, s: a.n++ % 9, big: 1 }); } a.st = o.st; return a; }
  if (!a.ride || o.t < was - 0.05) { /* 刚跳上去 */ a.ride = { t: 0, f: o.face || 1, a: 0, s: a.n++ % 9 }; a.off = null; a.puff.push({ t: 0, x: o.x - dx, y: o.y - dy, f: o.face || 1, s: a.n++ % 9, big: 0.7 }); (o.fx ? sfx.from(o) : sfx).joy("sled"); }
  const r = a.ride; r.t += dt; r.f = o.face || 1; if (abs(dx) > 0.4 || !r.m) r.m = Math.sign(dx) || r.f; /* m：往哪边滑。忍斗里人一直面朝对手，往后闪就是倒着滑，雪照样从来的那边扬起来 */ const vx = o.remote ? dx / (dt || 1) : o.vx || 0, vy = o.remote ? dy / (dt || 1) : o.vy || 0; if (Math.hypot(vx, vy) > 60) { const q = o.belt || (o.ground && vy >= 0) ? 0 : clamp(Math.atan2(vy, abs(vx)), -0.8, 0.6); r.a += (q - r.a) * min(1, dt * 40); } a.st = o.st;
  let L = a.runs[a.runs.length - 1]; if (!L || L.r !== r || L.air !== !o.ground) { L = { r, air: !o.ground, t: 0, pts: [[o.x - dx, o.y - dy]], s: a.n++ % 9 }; a.runs.push(L); if (a.runs.length > 5) a.runs.shift(); } if (d > 1 && d < 150) { L.pts.push([o.x, o.y]); L.t = 0; }
  if (o.ground && d > 0.6 && d < 150) for (let i = 0, n = clamp(Math.round(d / 4), 1, 5); i < n; i++) { const s = a.n++, k = rnd(s, 1), deep = o.belt && abs(dy) > abs(dx) * 1.5; a.snow.push({ t: 0, T: 0.32 + 0.3 * rnd(s, 2), x: deep ? o.x + 3 + (rnd(s, 3) - 0.5) * 62 : o.x - r.m * (24 + 9 * rnd(s, 3)) - dx * i / n, y: o.y - 2 - 5 * rnd(s, 4), vx: -r.m * (10 + 80 * k) + dx / (dt || 1) * 0.22, vy: -70 - 190 * rnd(s, 5), r: 2 + 4.4 * rnd(s, 6), c: s % 3, fl: o.y }); }
  if (a.snow.length > 90) a.snow.splice(0, a.snow.length - 90); return a;
}

/* 走过的路：地上是一条雪、两道橇印；空中是两丝光，撒着金星 */
function runFx(g, q, cam) {
  const P = q.pts, n = P.length; if (n < 2) return; const e = 1 - q.t / (q.air ? 0.6 : 1.3), l = Math.hypot(P[n - 1][0] - P[0][0], P[n - 1][1] - P[0][1]) || 1, ux = (P[n - 1][0] - P[0][0]) / l, uy = (P[n - 1][1] - P[0][1]) / l, A = g.globalAlpha;
  const way = (ox, oy) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x - cam + ox, y + oy) : g.moveTo(x - cam + ox, y + oy))); }; g.lineCap = g.lineJoin = "round";
  if (!q.air && abs(uy) > 0.85) { g.globalAlpha = A * min(1, e * 1.6) * 0.9; g.fillStyle = "#eef7ff"; g.beginPath(); for (let i = 0, N = clamp(Math.round(l / 4), 3, 24); i < N; i++) { const x = P[0][0] - cam + ux * l * (i + 0.5) / N + (rnd(i, q.s) - 0.5) * 66, y = P[0][1] + uy * l * (i + 0.5) / N, w = 3 + 7 * rnd(i, q.s + 2); g.moveTo(x + w, y); g.ellipse(x, y, w, w * 0.32, 0, 0, TAU); } g.fill(); g.globalAlpha = A; return; } /* 忍斗里往里、往外闪：橇是横着滑的，路上撒了一片一片的雪 */
  if (!q.air) { g.globalAlpha = A * min(1, e * 1.6) * 0.92; g.strokeStyle = "#f4faff"; g.lineWidth = 6.4; way(0, 1.4); g.stroke(); g.strokeStyle = "#a9c8e6"; g.lineWidth = 1.7; for (const m of [-1, 1]) { way(-uy * 8 * m, abs(ux) * 1.9 * m + 1.4); g.stroke(); } g.globalAlpha = A; return; }
  g.save(); g.globalCompositeOperation = "lighter"; const G = g.createLinearGradient(P[0][0] - cam, P[0][1], P[n - 1][0] - cam, P[n - 1][1]); G.addColorStop(0, "rgba(255,211,90,0)"); G.addColorStop(1, `rgba(255,236,170,${(0.85 * e).toFixed(2)})`); g.strokeStyle = G; g.lineWidth = 2.6 * e + 0.4; for (const m of [-1, 1]) { way(-uy * 7 * m, -3 + ux * 6 * m); g.stroke(); } g.restore();
  const S = [[], []], W = []; for (let i = 0, N = clamp(Math.round(l / 8), 4, 16); i < N; i++) { const u = (i + 0.5) / N, j = u * (n - 1), k = Math.floor(j), p = P[k], b = P[min(n - 1, k + 1)], x = p[0] + (b[0] - p[0]) * (j - k) - cam, y = p[1] + (b[1] - p[1]) * (j - k), w = (rnd(i, q.s) - 0.5) * 38, h = 46 * q.t * q.t + 6 * q.t, tw = 0.55 + 0.45 * sin(q.t * 30 + i * 2.3), X = x - uy * w, Y = y - 8 + ux * w * 0.8 + h; if (i % 3 === 2) W.push([X, Y, 2.6 * e]); else S[i % 2].push([X, Y, (4 + 4.6 * rnd(i, q.s + 2)) * e * tw + 0.6, i]); }
  stars(g, GOLD, S[0]); stars(g, "#fff6d2", S[1]); dots(g, "#ffffff", W);
}
/* 跳上去、滑完散开：一蓬雪 */
function puffFx(g, q, cam) { const k = q.t / 0.42, e = 1 - k, u = out(k), x = q.x - cam, y = q.y - 7, L = [[], []]; for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + q.s, r = (12 + 26 * rnd(i, q.s)) * u * q.big; L[i % 3 ? 0 : 1].push([x + cos(a) * r * 1.35 + q.f * 16 * u * q.big, y + sin(a) * r * 0.6 - 8 * u + 14 * k * k, (5.6 * e + 0.6) * q.big * (0.6 + 0.6 * rnd(i, 4))]); } const A = g.globalAlpha; g.globalAlpha = A * min(1, e * 1.6); dots(g, ICE, L[1]); dots(g, "#ffffff", L[0]); g.globalAlpha = A; if (q.big === 1) for (let i = 0; i < 3; i++) flake(g, x + q.f * (10 + 26 * u) + (i - 1) * 20 * u, y - 16 - 18 * u * rnd(i, q.s) + 20 * k * k, 7 * e + 2, i + k * 3, e, "#ffffff", 1.7); }
/* 贴着橇尾翻起来的一团雪 */
function wave(g, h, t) { const L = []; for (let i = 0; i < 8; i++) { const u = i / 7, b = 1 + 0.2 * sin(t * 46 + i * 1.9); L.push([-13 - 42 * u, -3 - h * sin(PI * (0.12 + 0.62 * u)) * b * (0.35 + 0.65 * u), (8.4 - 4.2 * u) * b]); L.push([-17 - 34 * u, -2.4, 6.2 - 2.6 * u]); } dots(g, "#bcd8f0", L.map(([x, y, r]) => [x - 1.6, y + 1.2, r + 1.4])); dots(g, "#ffffff", L); }

/* 人画之前 */
export function sledUnder(g, o, cam) {
  const a = tick(o), r = a.ride; g.save(); for (const q of a.runs) runFx(g, q, cam);
  if (a.off) { const q = a.off, k = q.t / 0.3; sledAt(g, q.x - cam + q.m * 34 * out(k), q.y + (q.air ? 60 * k * k : 0), q.f, q.a * (1 - k), 0, k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65); } /* 滑完了，橇自己往前溜一小段，化成雪 */
  if (r) { if (o.ground && !(o.belt && abs(o.vz || 0) > abs(o.vx || 0) * 1.5)) { const h = 27 * min(1, r.t / 0.07) * clamp((0.36 - r.t) / 0.2, 0.25, 1) * (1 + 0.12 * sin(r.t * 70)); g.save(); g.translate(o.x - cam, o.y); g.scale(r.m, 1); wave(g, h, r.t); g.restore(); } sledAt(g, o.x - cam, o.y, r.f, r.a, hopOf(r.t)); }
  g.restore();
}
/* 人画完以后：扬起来的雪盖在前面 */
export function sledOver(g, o, cam) {
  const a = o.sled; if (!a) return; g.save(); for (const q of a.puff) puffFx(g, q, cam); if (a.snow.length) { const L = [[], [], []]; for (const q of a.snow) { const e = 1 - q.t / q.T; L[q.c].push([q.x - cam, q.y, q.r * (0.35 + 0.65 * e)]); } dots(g, ICE, L[0]); dots(g, "#ffffff", L[1]); dots(g, "#eef7ff", L[2]); } g.restore();
}
