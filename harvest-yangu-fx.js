/* 皮肤「丰年」（岩谷，2026-12-28）的整套特效。只管画，不改判定。衣服、镰刀在 harvest-yangu.js。
   设定：岩谷放下刀以后，成了一位只管种地、盖房子的君主。所以这一套只有两样东西：地里长的，和盖房子用的。
     普攻甩出一片麦浪，第三刀从土里铲出红薯；打中麦粒四溅。
     被动「忍」：站着忍，脚边长出一圈低着头的麦子（熟了的麦子才低头）；怒气越满，蓑衣越黄；满了，麦子抬头，麦芒烧起来。真伤打中是一道墨线，把人「弹」开。
     戏刃：木匠弹墨线。先从手里拉出一根红线，绷紧，一弹，刀照着线走。线多长，刀就打多远。
     止戈：背后升起一轮落日，身前长出一片麦子，一刀到底，麦子从脚下一路倒到打得到的地方，麦粒冲天，剩下一地麦茬和几只麻雀。
     闪避留下一个稻草人（戴着他以前那顶斗笠），惊起几只麻雀；二段跳踩一根扎着红布的房梁；跑过的地方冒麦苗。
   接法跟「极光」一样：怪和对手画之前叫 harvestBack，人画之前叫 harvestUnder，画完叫 harvestOver。都是看他的状态自己认出来的，录像、联机也就自动有；只有「打中」要在打中的地方叫一声 harvestHit。
   东西记在 o.harvest 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   R = { near() 最近的对手多远（小动作用）, ult 止戈砍多远, rage() 怒气 0～100, cuts() 还剩几刀真伤, quiet() 是不是忍着, floor(x, y) 那里往下最近的地面 } */
import { trod } from "./belt-step.js?v=1798872440"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798872440"; import { harvestMoves, moves0, flockFx, MOVE_FX, MOVE_LOW, MOVE_TOP } from "./harvest-yangu-moves.js?v=1798872440"; /* 站着、走路、跑步的小动作 */
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), ex = (dt, t) => 1 - Math.exp(-dt / t), rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
export { rnd };
export const INK = "#d8412a", CLOTH = "#e0522f", WOOD = ["#5a3820", "#a06a3a", "#d09a5c"];
const HULL = "#7a4a14";

/* ---------- 麦子的颜色：k 熟了几成（0 刚黄，1 熟透），hot 麦芒烧起来了。[面, 亮, 暗] ---------- */
const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, "0")).join("");
const PALE = ["#ead06a", "#fbf0ac", "#b89640"], RIPE = ["#f4b52e", "#ffe486", "#b06e18"], FIRE = ["#ff9438", "#fff0a0", "#c23c18"], pals = [];
export const straw = (k, hot) => { const i = hot ? 11 : Math.round(clamp(k, 0, 1) * 10); return pals[i] || (pals[i] = hot ? FIRE : PALE.map((c, j) => mix(c, RIPE[j], i / 10))); };

/* ---------- 一个麦穗：朝 +x 长，根在 0，连麦芒约 20 长。人身上的麦冠、蓑衣，特效里的麦子都用它 ---------- */
let EAR = null;
const earPaths = () => { if (EAR) return EAR; const A = new Path2D(), B = new Path2D(), H = new Path2D(), W = new Path2D(); for (let i = 0; i < 5; i++) { const x = 2.2 + i * 2.3, z = 1 - i * 0.07; for (const m of [-1, 1]) { const P = m < 0 ? A : B, y = m * 1.35 * z; P.moveTo(x + 2.4, y); P.ellipse(x, y, 2.4 * z, 1.35 * z, m * 0.42, 0, TAU); H.moveTo(x + 3, y); H.ellipse(x, y, 3 * z, 1.95 * z, m * 0.42, 0, TAU); W.moveTo(x + 1.6, y * 1.3); W.lineTo(x + 7.4, y * 1.3 + m * 2.8); } } A.moveTo(15.4, 0); A.ellipse(13.4, 0, 2.2, 1.2, 0, 0, TAU); H.moveTo(16, 0); H.ellipse(13.4, 0, 2.8, 1.8, 0, 0, TAU); W.moveTo(15, 0); W.lineTo(20.5, 0); return EAR = [A, B, H, W]; };
/* z 多大；edge = false 不描边（离得远的） */
export function ear(g, x, y, a, z, p, edge = true) { const [A, B, H, W] = earPaths(); g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.lineCap = "round"; g.strokeStyle = p[1]; g.lineWidth = 0.8; g.stroke(W); if (edge) { g.fillStyle = HULL; g.fill(H); } g.fillStyle = p[1]; g.fill(A); g.fillStyle = p[0]; g.fill(B); g.restore(); }

/* ---------- 画一次存成图的 ---------- */
const pics = new Map();
function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export { pic };
const glow = (g, col, x, y, r, a = 1) => { if (a <= 0 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
export { glow as shine };
/* 一根麦子：根在图的下边正中间，高 80。v 两种弯法，t 0 刚黄 1 熟了 2 着火；head = 只要上半截（割下来的），stub = 只要麦茬 */
const stalk = (v, t) => pic("stalk" + v + t, 44, 92, 2, (g) => { const p = straw(t ? 1 : 0.35, t === 2), b = v ? 1 : -1; g.translate(22, 90); for (const [c, w] of [[HULL, 3], [t === 2 ? "#e07a2c" : "#c9a040", 1.7]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-1.5 * b, -36, 2 * b, -58); g.stroke(); g.lineWidth = w * 0.85; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(7 * b, -36, 14 * b, -34); g.moveTo(0, -32); g.quadraticCurveTo(-6 * b, -46, -13 * b, -46); g.stroke(); } ear(g, 2 * b, -57, -PI / 2 + 0.32 * b, 1.25, p); });
const topPic = (v, t) => pic("top" + v + t, 44, 60, 2, (g) => { g.drawImage(stalk(v, t), 0, 0, 88, 120, 0, 0, 44, 60); });
const drawStalk = (g, v, t, x, y, h, r = 0, squash = 1) => { const z = h / 80; g.save(); g.translate(x, y); g.rotate(r); g.drawImage(stalk(v, t), -22 * z, -90 * z * squash, 44 * z, 92 * z * squash); g.restore(); };
/* 麦粒：一头尖。L = [[x, y, 朝哪, 多大], …]，同色的一次画完 */
export const grains = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const [x, y, a, s] of L) { if (s < 0.3) continue; const X = cos(a) * s, Y = sin(a) * s; g.moveTo(x + X * 1.7, y + Y * 1.7); g.quadraticCurveTo(x - Y * 1.3, y + X * 1.3, x - X * 1.5, y - Y * 1.5); g.quadraticCurveTo(x + Y * 1.3, y - X * 1.3, x + X * 1.7, y + Y * 1.7); } g.fill(); };
/* 一蓬麦粒往外飞再落下来：n 颗，t 过了几秒，v 多快，up 往上的劲，深色描边、金色、亮色 */
function spray(g, s, n, t, v, up, dir, hot, z = 1) { const L = [[], []], E = []; for (let i = 0; i < n; i++) { const a = i * TAU / n + s, q = v * (0.35 + 0.65 * rnd(i, s)), x = cos(a) * 9 * z + (cos(a) * q + dir * v * 0.45) * t, y = sin(a) * 7 * z + (sin(a) * q * 0.8 - up * (0.5 + 0.6 * rnd(i, s + 1))) * t + 460 * t * t, r = 2.3 * z * (0.7 + 0.6 * rnd(i, s + 2)); E.push([x, y, a + t * 11, r + 0.9]); L[i % 3 ? 0 : 1].push([x, y, a + t * 11, r]); } grains(g, hot ? "#8a2410" : HULL, E); grains(g, hot ? "#ff9438" : "#f4b52e", L[0]); grains(g, "#fff0a8", L[1]); }

/* ---------- 挥镰刀（strikes.js 叫）：刀走过的地方是一片麦浪，外沿一排麦穗被带着往后倒 ----------
   O 刀尖走过的路（尾巴在前），I 靠手的那一边，a 多浓，k 还剩几成 */
export function wheatArc(g, O, I, a, k, t, hot) {
  const n = O.length - 1, p = straw(1, hot); g.save(); g.globalAlpha = a; for (let i = 3; i <= n; i += 3) { const u = i / n, q = O[i - 1], o = O[i], d = Math.atan2(o[1] - q[1], o[0] - q[0]); if (o[0] === q[0] && o[1] === q[1]) continue; const nx = o[0] - I[i][0], ny = o[1] - I[i][1], l = Math.hypot(nx, ny) || 1, w = Math.atan2(ny / l - sin(d) * (0.9 + 1.5 * (1 - u)), nx / l - cos(d) * (0.9 + 1.5 * (1 - u))); ear(g, o[0] - nx / l * 7, o[1] - ny / l * 7, w + 0.12 * sin(i * 2 + t * 30), (0.62 + 0.62 * u) * (0.6 + 0.4 * k), p); }
  const L = [], M = []; for (let i = 2; i <= n; i += 2) { const o = O[i], r = 6 + 22 * rnd(i, 3) * (1.4 - k), b = rnd(i, 5) * TAU; (i % 4 ? L : M).push([o[0] + cos(b) * r, o[1] + sin(b) * r + 26 * (1 - k) * (1 - k), b + t * 9, 1.9]); } grains(g, hot ? "#ffb04a" : "#ffd45c", L); grains(g, "#fff4c4", M); g.restore();
}
/* 第三刀：从土里铲出两个红薯，带着土。age 铲下去多久了 */
export function digUp(g, x, age) {
  if (age < 0 || age > 0.5) return; const e = clamp((0.5 - age) / 0.14, 0, 1); g.save(); g.globalAlpha *= e; g.fillStyle = "#6b4527"; g.beginPath(); for (let i = 0; i < 9; i++) { const vx = -40 + 190 * rnd(i, 1), vy = -(120 + 170 * rnd(i, 2)), X = x + vx * age, Y = min(-1, -3 + vy * age + 620 * age * age), r = 1.6 + 2.2 * rnd(i, 3); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill();
  for (const [vx, vy, s, r0] of [[62, -250, 1, 0.3], [128, -205, 0.8, 2]]) { const X = x + vx * age, Y = min(-3, -4 + vy * age + 640 * age * age); g.save(); g.translate(X, Y); g.rotate(r0 + age * 9); g.scale(s, s); for (const [c, o] of [["#5f1c30", 1.3], ["#c0506e", 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-14 - o * 1.6, 1); g.bezierCurveTo(-9, -4.4 - o, -5, -5 - o, 1, -5.2 - o); g.bezierCurveTo(7, -5.2 - o, 9.4, -2 - o, 14 + o * 1.6, -2.4); g.bezierCurveTo(10, 3.6 + o, 5, 5.2 + o, -1, 5 + o); g.bezierCurveTo(-7, 4.8 + o, -9, 2.4 + o, -14 - o * 1.6, 1); g.fill(); } g.strokeStyle = "#f0a4b6"; g.lineWidth = 1.3; g.lineCap = "round"; g.beginPath(); g.moveTo(-5, -2.6); g.quadraticCurveTo(0, -3.8, 4.6, -2.8); g.stroke(); g.strokeStyle = "#8a3048"; g.lineWidth = 1; g.beginPath(); g.moveTo(-6, 1.6); g.lineTo(-3.4, 2); g.moveTo(1.6, 2.4); g.lineTo(4.4, 2); g.moveTo(6.4, -0.6); g.lineTo(8.4, -1); g.stroke(); g.restore(); } g.restore();
}
/* 戏刃：弹墨线。u 出招走到哪（1 = 开始算打中），after 打中以后过了多久，h 手在哪，len 打多远（从身体中间算），t 时间。坐标是人的（脚底 0，朝右） */
export function inkLine(g, u, after, h, len, t) {
  const y = -41, x0 = 15; g.save(); g.lineCap = "round"; if (after < 0) { const pull = out(clamp((u - 0.12) / 0.42, 0, 1)); if (pull <= 0) { g.restore(); return; } const x1 = lerp(x0, len, pull), tight = clamp((u - 0.5) / 0.2, 0, 1), snap = clamp((u - 0.74) / 0.26, 0, 1), sag = 12 * (1 - tight) * pull, amp = u > 0.74 ? 8 * (1 - snap) * sin(t * 150) : 0, cx = (x0 + x1) / 2, a = 0.55 + 0.45 * tight;
    for (const [c, w] of [["#5e140c", 3.4], [INK, 2], ["#ffb8a0", 0.7]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(cx, y + sag * 2 + amp * 2, x1, y); g.stroke(); }
    g.fillStyle = "#4a2c18"; g.beginPath(); g.roundRect(x1 - 2.4, y - 9, 4.8, 18, 2); g.fill(); g.fillStyle = WOOD[2]; g.beginPath(); g.roundRect(x1 - 1.3, y - 8, 1.8, 15, 1); g.fill(); g.fillStyle = CLOTH; g.fillRect(x1 - 2.8, y - 3, 5.6, 3.4); /* 线头绑在一根小木桩上：刀就打到这里 */
    if (snap > 0) { g.globalAlpha = 1 - snap * 0.6; g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 16; i++) { const x = lerp(x0, x1, (i + 0.5) / 16), d = (i % 2 ? 1 : -1) * (2 + 13 * snap * rnd(i, 2)), r = 1.5 * (1 - snap * 0.5); g.moveTo(x + r, y + d); g.arc(x, y + d, r, 0, TAU); } g.fill(); } }
  else if (after < 0.3) { const k = after / 0.3, e = 1 - k, w = (x, z) => { g.beginPath(); g.moveTo(x0 - 4, y); g.quadraticCurveTo(x * 0.62, y - z, x + 6, y); g.quadraticCurveTo(x * 0.62, y + z, x0 - 4, y); g.fill(); }; for (const [c, z, a] of [["#7d1a0e", 13, 0.75], [INK, 8.5, 1], ["#fff1dc", 3.6, 1]]) { g.globalAlpha = a * min(1, e * 1.6); g.fillStyle = c; w(len, z * e + 0.3); }
    g.globalAlpha = min(1, e * 1.5); for (const c of [0, 1]) { g.fillStyle = c ? "#ff8a5c" : INK; g.beginPath(); for (let i = c; i < 22; i += 2) { const x = lerp(18, len + 4, rnd(i, 1)), d = (rnd(i, 2) - 0.5) * (14 + 54 * out(k)), r = (2.7 * e + 0.4) * (0.5 + 0.7 * rnd(i, 3)); g.moveTo(x + r, y + d + 26 * k * k); g.arc(x + 14 * k, y + d + 26 * k * k, r, 0, TAU); } g.fill(); } }
  g.restore();
}

/* ---------- 打中 ---------- */
function hitFx(g, q, k) {
  const e = 1 - k, b = q.big, t = q.t; g.translate(q.x, q.y); const A = g.globalAlpha; if (!q.few) glow(g, q.hot ? "#ff6a2c" : "#ffd25a", 0, 0, (30 + 14 * k) * b, e * 0.9);
  if (q.hot) { const l = (34 + 26 * out(min(1, k * 4))) * b, r = q.dir * (-0.24 + 0.48 * rnd(q.s, 1)); g.save(); g.rotate(r); for (const [c, w] of [["#7d1a0e", 9], [INK, 6], ["#fff1dc", 2.2]]) { g.globalAlpha = A * min(1, e * 1.7); g.fillStyle = c; const z = w * e * b; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -z, l, 0); g.quadraticCurveTo(0, z, -l, 0); g.fill(); } g.restore(); g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 0.7 + q.s, d = (10 + 34 * rnd(i, q.s) * out(k)) * b, z = 3 * e * (0.5 + 0.7 * rnd(i, 3)); g.moveTo(cos(a) * d + z, sin(a) * d * 0.7 + 30 * k * k); g.arc(cos(a) * d, sin(a) * d * 0.7 + 30 * k * k, z, 0, TAU); } g.fill(); } /* 真伤：一道墨线，墨点溅开 */
  g.globalAlpha = A * min(1, e * 1.8); if (!q.few) for (let i = 0; i < 3; i++) { const a = -PI / 2 + (i - 1) * 0.95 + q.dir * 0.3, d = (12 + 30 * out(k)) * b; ear(g, cos(a) * d, sin(a) * d + 40 * k * k, a + (i - 1) * k * 2.4 + q.dir * k, 1.15 * b * (0.5 + 0.5 * min(1, k * 8)), straw(1, q.hot)); } spray(g, q.s, q.few ? 4 : 11, t, 170 * b, 90, q.dir, q.hot, b);
}
/* hot：真伤 */
export function harvestHit(o, x, y, big = 1, dir = 0, hot = false) { const a = o.harvest; if (!a || !o._har) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 14, t: 0, T: 0.42, big, dir, hot, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); sfx.harvest(hot ? "ink" : big > 1 ? "thump" : "hit"); }

/* ---------- 闪避：原地留一个稻草人，惊起几只麻雀 ---------- */
const crowPic = () => pic("scarecrow", 92, 112, 2, (g) => { g.translate(46, 108); const L = (c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); }, F = (c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); }, P = straw(0.8);
  L("#4a2c18", 6, "M0 0L0 -70M-32 -53L32 -53"); L(WOOD[1], 3.6, "M0 0L0 -70M-32 -53L32 -53"); for (const m of [-1, 1]) for (let i = 0; i < 6; i++) L(i % 2 ? P[1] : P[2], 1.7, `M${m * 27} -53L${m * (36 + 3 * (i % 3))} ${-61 + i * 3.4}`);
  for (let i = -5; i <= 5; i++) L(i % 2 ? P[0] : P[2], 2.4, `M${i * 1.6} -30L${i * 3} ${-13 + (i % 3) * 2}`); F("#1d2f57", "M-28 -60L28 -60L27 -46L13 -46L14 -24L-14 -24L-13 -46L-27 -46Z"); F("#3d62a6", "M-26 -58.4L26 -58.4L25.4 -47.6L11.4 -47.6L12.2 -25.6L-12.2 -25.6L-11.4 -47.6L-25.4 -47.6Z"); F("#d9a441", "M-11 -44h9v9h-9z"); L("#fff0cc", 1, "M-11 -44h9v9h-9z"); L(CLOTH, 3.6, "M-12 -31L12 -31");
  g.fillStyle = HULL; g.beginPath(); g.arc(0, -71, 12, 0, TAU); g.fill(); g.fillStyle = "#ecd08a"; g.beginPath(); g.arc(0, -71, 10.6, 0, TAU); g.fill(); L("#4a2c18", 1.7, "M1 -74L5 -71M5 -74L1 -71M7.6 -74L10 -71.6M10 -74L7.6 -71.6M1.4 -65.6Q5 -62.8 8.6 -65.6");
  F("#6e4c1c", "M-25 -75Q-4 -86 1 -99Q8 -86 26 -74Q2 -69 -25 -75Z"); F("#d8b062", "M-22 -75.6Q-3 -86 1 -96Q7 -86 23 -75Q2 -71 -22 -75.6Z"); L("#a8803a", 1.1, "M1 -95L-9 -75M1 -95L2 -73.6M1 -95L13 -75"); L(CLOTH, 2.6, "M-9 -81.6Q2 -78.4 11 -81.4"); });
function scareFx(g, q, k) { const pop = min(1, q.t / 0.07), fall = clamp((q.t - 0.42) / 0.4, 0, 1), w = sin(q.t * 26) * 0.09 * (1 - clamp(q.t / 0.42, 0, 1)); g.translate(q.x, q.y + 1); g.scale(q.f, 1); g.rotate(w - 1.25 * fall * fall); g.globalAlpha *= 1 - clamp((fall - 0.55) / 0.45, 0, 1); g.scale(0.92, 0.92 * (0.7 + 0.3 * out(pop))); g.drawImage(crowPic(), -46, -108, 92, 112); void k; }
/* 一只麻雀：w 翅膀举多高（-1～1）。约 16 长，朝右 */
function sparrow(g, x, y, f, z, w) { g.save(); g.translate(x, y); g.scale(f * z, z); const F = (c, d) => { g.fillStyle = c; g.fill(d); }; for (const [c, o] of [["#3a2415", 1.1], ["#8f5f38", 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-13 - o, -2 - o); g.lineTo(-5, -3.4 - o); g.quadraticCurveTo(0, -5.4 - o, 5, -4 - o); g.arc(6, -2.4, 3.7 + o, -1.7, 1.4); g.quadraticCurveTo(1, 5.6 + o, -5, 1.6 + o); g.lineTo(-13 - o, 1 + o); g.closePath(); g.fill(); } g.fillStyle = "#ecd8b4"; g.beginPath(); g.ellipse(1.4, 1.6, 4.6, 2, 0.1, 0, TAU); g.fill(); g.fillStyle = "#e8a13a"; g.beginPath(); g.moveTo(9.2, -3); g.lineTo(13, -1.6); g.lineTo(9.2, -0.6); g.fill(); g.fillStyle = "#1c120c"; g.beginPath(); g.arc(7, -3.2, 0.95, 0, TAU); g.fill(); void F;
  g.fillStyle = "#3a2415"; g.beginPath(); g.moveTo(3, -2.6); g.quadraticCurveTo(-1, -4 - 14 * w, -8, -3 - 13 * w); g.quadraticCurveTo(-6, -2 - 3 * w, -4, -0.4); g.fill(); g.fillStyle = "#c08a54"; g.beginPath(); g.moveTo(1.6, -2.6); g.quadraticCurveTo(-1, -3.4 - 10.6 * w, -6, -3 - 10 * w); g.quadraticCurveTo(-4.6, -2 - 2 * w, -3.4, -1); g.fill(); g.restore(); }
function birdsFx(g, q, k) { const A = g.globalAlpha; for (let i = 0; i < q.n; i++) { const t = q.t - 0.05 * i; if (t <= 0) continue; const m = i % 3 === 1 ? -q.f : q.f * (i % 3 ? 1 : 0.5), v = 70 + 90 * rnd(i, q.s), x = q.x + (rnd(i, 4) - 0.5) * (q.w || 30) + m * v * t, y = q.y - 20 - (120 + 90 * rnd(i, q.s + 2)) * t - 60 * t * t; g.globalAlpha = A * min(1, t * 14) * min(1, (1 - k) * 2.6); sparrow(g, x, y, m > 0 ? 1 : -1, 0.8 + 0.25 * rnd(i, 7), sin(t * 46 + i * 2)); } g.globalAlpha = A; }

/* ---------- 二段跳：踩一根房梁（盖房子上梁，梁中间扎红布）；起跳、落地扬一点碎草；挨打掉草屑 ---------- */
const beamPic = () => pic("beam", 88, 34, 2, (g) => { g.translate(44, 12); const F = (c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); }, L = (c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); }; F("#472a16", "M-41 -7h78l4 4v9l-4 3h-78z"); F(WOOD[1], "M-39.4 -1.6h74.8v8.6h-74.8z"); F(WOOD[2], "M-39.4 -5.6h75.4l3 3.4h-78.4z"); F("#7c4f2a", "M36 -1.4l3.4 -1v7l-3.4 2.2z"); L("#7c4f2a", 1, "M-34 1.6Q-22 0.4 -14 2M-30 4.8Q-20 3.6 -12 4.8M13 1.4Q22 2.8 32 1.4M15 4.8Q24 4 31 5"); F("#8a2616", "M-8.4 -7.4h17v15.2h-17z"); F(CLOTH, "M-7.2 -6.4h14.6v13h-14.6z"); L("#ff9a72", 1.3, "M-5 -3h10"); F(CLOTH, "M-5 6L-10 18L-5.4 16L-2.6 20L0.6 7ZM3 6.6L6 19.4L9 15.6L13 17L6.6 5.6Z"); });
function beamFx(g, q, k) { const y = q.y + 6 + 150 * max(0, q.t - 0.12) ** 2 * 6, a = 1 - clamp((k - 0.5) / 0.5, 0, 1), z = out(min(1, q.t / 0.06)); g.translate(q.x, y); g.rotate(q.f * 0.5 * k * k); g.globalAlpha *= a; g.scale(0.6 + 0.4 * z, 0.6 + 0.4 * z); g.drawImage(beamPic(), -44, -12, 88, 34); }
function bitsFx(g, q, k) { const e = 1 - k, u = out(k), n = q.n || 8; g.translate(q.x, q.y); g.globalAlpha *= min(1, e * 1.6); g.lineCap = "round"; for (const c of [0, 1, 2]) { g.strokeStyle = [HULL, "#f4b52e", "#ffe486"][c]; g.lineWidth = c ? 1.7 : 3.2; g.beginPath(); for (let i = 0; i < n; i++) { if (c && i % 2 !== c - 1) continue; const a = q.up ? i * TAU / n + q.s : (i % 2 ? 0 : PI) - (i % 2 ? 1 : -1) * (0.2 + 0.7 * rnd(i, q.s)), d = (6 + (q.r || 26) * rnd(i, q.s + 1)) * u, x = cos(a) * d, y = sin(a) * d * (q.up ? 0.9 : 0.8) + (q.up ? 46 : 12) * k * k - 2, w = a + u * 4 + i, l = 3.6 * (0.6 + 0.6 * rnd(i, 5)); g.moveTo(x - cos(w) * l, y - sin(w) * l); g.lineTo(x + cos(w) * l, y + sin(w) * l); } g.stroke(); } }
/* 麦苗：跑过的地方冒出来，长高一点，又没了 */
const sproutPic = () => pic("sprout", 24, 22, 2, (g) => { g.translate(12, 21); for (const [c, w] of [["#2f5a22", 3.4], ["#8ccb52", 1.9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, -9, -7, -13); g.moveTo(0, 0); g.quadraticCurveTo(0, -11, 1.4, -18); g.moveTo(0, 0); g.quadraticCurveTo(1, -8, 8, -11); g.stroke(); } });

/* ---------- 止戈：一片麦子从脚下长到打得到的地方，一刀到底，一路倒过去 ----------
   t < 刀落下来那一刻：长；q.cut 那一刻开始：离他越远的越晚被割到。front 画人前面矮的那一排，另一排在怪和对手后面。没砍出去（抬手被打断）麦子自己蔫下去 */
const SWEEP = 0.13, FIELD_T = 1.75;
const cutAt = (q, u) => (q.cut == null ? 1e9 : q.cut + u * SWEEP);
function fieldFx(g, q, _, front) { g.beginPath(); g.rect(q.x - 420, q.y - 500, 840, 509); g.clip(); /* 掉下来的麦穗不会露到地底下 */
  const t = q.t, R = q.R, hot = q.pow > 0.55 ? 2 : 1, A = g.globalAlpha, tall = 0.82 + 0.34 * q.pow, N = Math.round(R / (front ? 9 : 6.2)), miss = q.cut == null && t > 0.45 ? clamp((t - 0.45) / 0.35, 0, 1) : 0, fade = q.cut == null ? 1 - miss : 1 - clamp((t - q.cut - 0.95) / 0.5, 0, 1); if (fade <= 0) return;
  if (!front) sunFx(g, q);
  for (let i = 0; i < N; i++) { const s = i + (front ? 40 : 0), u = clamp((i + 0.2 + 0.6 * rnd(s, 1)) / N, 0, 1), x = q.x + q.f * (25 + (R - 27) * u), fl = q.y, gr = out(clamp((t - u * 0.09) / 0.13, 0, 1)); if (gr <= 0) continue; const h = (front ? 27 + 9 * rnd(s, 2) : 58 + 22 * rnd(s, 2)) * tall * gr, v = i % 2, y = fl + (front ? 4 : -1), c = cutAt(q, u), sway = 0.07 * sin(t * 9 + i * 0.8) + q.f * 0.05;
    if (t < c) { g.globalAlpha = A * fade; drawStalk(g, v, hot, x, y, h * (1 - 0.6 * miss), sway + q.f * 0.9 * miss); continue; }
    const d = t - c, st = h * 0.24, z = h / 80; g.globalAlpha = A * fade; g.strokeStyle = HULL; g.lineWidth = 3.4 * z + 0.8; g.lineCap = "butt"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + q.f * 1.6, y - st); g.stroke(); g.strokeStyle = hot > 1 ? "#f09a3c" : "#dcb24c"; g.lineWidth = 1.9 * z + 0.4; g.stroke(); /* 麦茬 */
    const life = 0.62; if (d < life) { const k = d / life, vx = q.f * (40 + 90 * rnd(s, 3) + 90 * max(0, 1 - u * 3)), vy = -(front ? 90 : 190) - 130 * rnd(s, 4) * (0.6 + q.pow), X = x + vx * d, Y = y - st + vy * d + 620 * d * d, r = sway + (rnd(s, 5) - 0.4) * 9 * d * q.f; g.save(); g.globalAlpha = A * fade * min(1, (1 - k) * 2.2); g.translate(X, min(Y, y)); g.rotate(r); g.drawImage(topPic(v, hot), -22 * z, -66 * z, 44 * z, 60 * z); g.restore(); } } /* 割下来的上半截：跳起来，翻着落下去 */
  g.globalAlpha = A; if (q.cut == null) return; const d = t - q.cut;
  if (!front) { if (d < 0.5) { const e = 1 - d / 0.5, L = R * out(min(1, d / SWEEP)); g.globalAlpha = A * e; g.fillStyle = hot > 1 ? "#ffb45c" : "#ffe28a"; g.beginPath(); g.moveTo(q.x, q.y + 3); g.quadraticCurveTo(q.x + q.f * L * 0.5, q.y - 7 * e, q.x + q.f * L, q.y + 1); g.quadraticCurveTo(q.x + q.f * L * 0.5, q.y + 7, q.x, q.y + 3); g.fill(); } g.globalAlpha = A; return; }
  const L = [[], [], []]; for (let i = 0, n = Math.round(R / 3.1 * (0.8 + 0.5 * q.pow)); i < n; i++) { const u = (i + 0.5) / n, e = d - u * SWEEP, T = 0.62 + 0.4 * rnd(i, 6); if (e < 0 || e > T) continue; const vy = -(170 + 260 * rnd(i, 7) * (0.7 + 0.5 * q.pow)), X = q.x + q.f * (28 + (R - 28) * u + (rnd(i, 8) - 0.25 * min(1, u * 3)) * 80 * e), Y = min(q.y - 1, q.y - 16 + vy * e + 620 * e * e), s = 2.5 * (0.7 + 0.6 * rnd(i, 9)) * min(1, (T - e) * 7); L[0].push([X, Y, i + e * 10, s + 0.9]); L[1 + (i % 3 ? 0 : 1)].push([X, Y, i + e * 10, s]); } grains(g, hot > 1 ? "#8a2410" : HULL, L[0]); grains(g, hot > 1 ? "#ff9438" : "#f4b52e", L[1]); grains(g, "#fff0a8", L[2]); /* 麦粒冲天 */
  if (d < 0.22) { const e = 1 - d / 0.22, L = R * out(min(1, d / SWEEP)), Y = q.y - 13 * tall; g.globalAlpha = A * min(1, e * 1.5); for (const [c, z] of [[hot > 1 ? "#d8412a" : "#f0a02c", 8], ["#fffbe6", 3.2]]) { g.fillStyle = c; g.beginPath(); g.moveTo(q.x + q.f * 4, Y); g.quadraticCurveTo(q.x + q.f * L * 0.8, Y - z * e, q.x + q.f * (L + 4), Y); g.quadraticCurveTo(q.x + q.f * L * 0.8, Y + z * e, q.x + q.f * 4, Y); g.fill(); } g.globalAlpha = A; }
}
/* 落日：一个大圆，下半截在地平线底下；几条薄云 */
const sunPic = (hot) => pic("sun" + hot, 240, 124, 1.5, (g) => { g.translate(120, 122); const G = g.createLinearGradient(0, -106, 0, 0); for (const [t, c] of hot > 1 ? [[0, "#ffc24a"], [0.45, "#ff7a34"], [1, "#d8412a"]] : [[0, "#ffe788"], [0.5, "#ffbe46"], [1, "#f28a30"]]) G.addColorStop(t, c); const H = g.createRadialGradient(0, 0, 70, 0, 0, 120); H.addColorStop(0, hot > 1 ? "rgba(255,120,50,0.6)" : "rgba(255,200,90,0.55)"); H.addColorStop(1, "rgba(255,170,70,0)"); g.beginPath(); g.rect(-120, -122, 240, 122); g.clip(); g.fillStyle = H; g.fillRect(-120, -122, 240, 122); g.fillStyle = G; g.beginPath(); g.arc(0, 0, 92, PI, 0); g.fill(); g.lineCap = "round"; for (const [x, y, l, h, a] of [[-62, -22, 74, 6, 0.75], [8, -27, 96, 4.4, 0.6], [-34, -50, 60, 3.6, 0.5], [46, -58, 34, 2.8, 0.42]]) { g.strokeStyle = hot > 1 ? `rgba(255,214,150,${a})` : `rgba(255,246,214,${a})`; g.lineWidth = h; g.beginPath(); g.moveTo(x - l / 2, y); g.lineTo(x + l / 2, y); g.stroke(); } });
function sunFx(g, q) { const t = q.t, up = out(clamp(t / 0.24, 0, 1)), end = q.cut == null ? 0.5 : q.cut + 0.55, e = 1 - clamp((t - end) / 0.6, 0, 1), z = (0.86 + 0.3 * q.pow) * (q.R > 190 ? 1.25 : 1); if (e <= 0) return; g.save(); const h = 124 * z, dy = h * (1 - up) + 26 * z * (1 - e); g.beginPath(); g.rect(q.x - 400, q.y - 400, 800, 400); g.clip(); g.globalAlpha *= 0.82 * e; g.drawImage(sunPic(q.pow > 0.55 ? 2 : 1), q.x + q.f * q.R * 0.5 - 120 * z, q.y - h + dy, 240 * z, h); g.restore(); }

/* ---------- 被动「忍」：脚边一圈麦子。忍着的时候低着头；怒气满了抬起头、麦芒烧着 ---------- */
function ringFx(g, a, x, y, front) {
  if (a.q < 0.03) return; const A = g.globalAlpha, h = a.hot, n = front ? 5 : 6; g.globalAlpha = A * min(1, a.q * 1.6); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, m = u < 0 ? -1 : 1, X = x + u * (front ? 30 : 25), H = ((front ? 19 : 34) + 6 * rnd(i, front ? 2 : 1)) * a.q * (1 + 0.25 * h), bow = lerp(m * (0.36 + 0.28 * abs(u)), m * 0.14 * abs(u), h), w = 0.05 * sin(a.an * (2.2 + 7 * h) + i * 1.7); drawStalk(g, m > 0 ? 1 : 0, h > 0.5 ? 2 : 1, X, y + (front ? 4 : 0), H, bow + w); } g.globalAlpha = A;
}
/* 着火以后往上飘的火星 */
function emberFx(g, a, x, y) { const h = a.hot; if (h < 0.05) return; for (let i = 0; i < 9; i++) { const u = (a.an * (0.9 + 0.4 * rnd(i, 1)) + i / 9) % 1, X = x + (rnd(i, Math.floor(a.an * (0.9 + 0.4 * rnd(i, 1)) + i / 9) + 2) - 0.5) * 50 + sin(a.an * 5 + i) * 4, Y = y - 4 - 88 * u; glow(g, i % 3 ? "#ff7a2c" : "#ffd060", X, Y, 7.5 * (1 - u) + 1, h * sin(PI * min(1, u + 0.12)) * 0.95); } }

const DRAW = { hit: hitFx, scare: scareFx, birds: birdsFx, beam: beamFx, bits: bitsFx, field: fieldFx, ...MOVE_FX };
const LOW = new Set(["sheaf", "scare", "beam", "bits", ...MOVE_LOW]), TOP = ["field", "birds", "hit", ...MOVE_TOP];

function tick(o, R) {
  let a = o.harvest; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.harvest = { fx: [], row: [], n: 0, an: o.anim, st: o.st, ult: o.ultAt, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, walk: 0, q: 0, hot: 0, rage: 0, ...moves0(o.anim) }; for (const v of [0, 1]) for (const t of [1, 2]) topPic(v, t); sunPic(1); sunPic(2); crowPic(); beamPic(); } /* 第一次、录像拖了进度条：从头记。大招用的图先画好，放的时候不顿一下 */
  const dt = clamp(o.anim - a.an, 0, 0.1), say = (k) => (o.fx && o.fx.parts ? sfx.from(o) : sfx).harvest(k), add = (k, T, q) => { const v = { k, T, t: 0, x: o.x, y: o.y, gy: o.y, f: o.face || 1, s: a.n++ % 9, ...q }; a.fx.push(v); return v; }; a.an = o.anim; for (const q of a.fx) q.t += dt; for (const q of a.row) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T); a.row = a.row.filter((q) => q.t < 1.3);
  const down = o.st === "ko" || o.st === "dead" || o.hp <= 0, cuts = down ? 0 : R.cuts(); a.hot += ((cuts > 0 ? 1 : 0) - a.hot) * ex(dt, 0.08); if (a.hot < 0.01) a.hot = 0; a.q += ((down || !o.ground || o.st === "dodge" ? 0 : cuts > 0 ? 1 : R.quiet() && (o.st === "idle" || o.st === "hurt") ? 1 : 0) - a.q) * ex(dt, 0.12);
  if (cuts > 0 && !a.cuts) { add("bits", 0.5, { y: o.y - 46, up: 1, n: 14, r: 52 }); say("fire"); } a.cuts = cuts; if (o.ultAt === a.ult) a.rage = R.rage(); /* 止戈砍出去怒气就回满了：记着放之前有多少 */
  if (o.st !== a.st) { if (o.st === "dodge") { if (o.ground) add("scare", 0.95); add("birds", 0.95, { n: 3 }); say("birds"); } else if (o.st === "hurt") add("bits", 0.42, { y: o.y - 48, up: 1, n: 10, r: 40 }); a.st = o.st; }
  if (o.ultAt !== a.ult) { const nu = o.ultAt != null && (a.ult == null || abs(o.ultAt - a.ult) > 0.25) && o.anim - o.ultAt < 0.3; a.ult = o.ultAt; if (nu) { a.fx = a.fx.filter((q) => q.k !== "field"); add("field", FIELD_T + 0.3, { R: R.ult, pow: clamp(a.rage / 100, 0, 1), y: R.floor ? R.floor(o.x, o.y) : o.y }); } } /* 录像、联机里 ultAt 每次收到都差一点点：差得远才算又放了一次 */
  const F = a.fx.find((q) => q.k === "field"); if (F && F.cut == null && o.st === "attack" && o.move === "judge") { F.x = o.x; F.f = o.face || 1; if (o.M && o.t >= o.M.a0) { F.cut = F.t; add("birds", 1.25, { n: 5, t: -0.1, x: F.x + F.f * F.R * 0.72, w: F.R * 0.5, y: F.y - 6 }); } }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("beam", 0.55); say("beam"); } else if (o.ground !== a.ground && o.st !== "dodge" && o.st !== "land") add("bits", 0.34); a.jumps = j; a.ground = o.ground;
  const dx = abs(o.x - a.x); if (o.ground && dx < 40 && (o.st === "run" || o.st === "dodge")) { a.walk += trod(o, a, dx); if (a.slow && o.st === "run") a.walk = 0; /* 走路的麦苗是撒种子撒出来的 */ if (a.walk > 30) { a.walk = 0; a.row.push({ x: o.x - 5 * (o.face || 1), y: o.y, t: 0, s: a.n++ }); if (a.row.length > 26) a.row.shift(); } } harvestMoves(o, a, R.near ? R.near() : 9999, cuts > 0, dt, down, add, say); if (o.rig) o.rig.har = a; a.x = o.x; a.y = o.y; return a;
}
const show = (g, q, cam, front) => { g.save(); DRAW[q.k](g, cam ? { ...q, x: q.x - cam } : q, clamp(q.t / q.T, 0, 1), front); g.restore(); };
/* 怪和对手都没画的时候先画：落日、后面那排高的麦子。不挡人 */
export function harvestBack(g, o, cam, R) { const a = tick(o, R); for (const q of a.fx) if (q.k === "field") show(g, q, cam); }
/* 人画之前 */
export function harvestUnder(g, o, cam) {
  const a = o.harvest; if (!a) return; g.save(); for (const q of a.row) { const k = q.t / 1.3, z = (0.5 + 0.3 * rnd(q.s, 3)) * out(min(1, k * 5)); g.globalAlpha = 1 - clamp((k - 0.6) / 0.4, 0, 1); g.drawImage(sproutPic(), q.x - cam - 12 * z, q.y + 2 - 21 * z, 24 * z, 22 * z); } g.restore();
  for (const q of a.fx) if (LOW.has(q.k)) show(g, q, cam); flockFx(g, a, cam); ringFx(g, a, o.x - cam, o.y, false); if (a.hot > 0) glow(g, "#ff6a2c", o.x - cam, o.y - 40, 62, a.hot * 0.42);
}
/* 人画完以后 */
export function harvestOver(g, o, cam) { const a = o.harvest; if (!a) return; ringFx(g, a, o.x - cam, o.y, true); emberFx(g, a, o.x - cam, o.y); for (const k of TOP) for (const q of a.fx) if (q.k === k) show(g, q, cam, true); }
