/* 皮肤「守岁」（高尔德的大公羊，2026-12-29，羊年第二款）的整套特效。只管画，不改判定。衣服、矛、拿法在 newyear-gaoerde.js 和 holds.js 的 "gaoerde-ram"。
   想法：高尔德守了一辈子门，除夕夜他还是守着门。所以盾是一扇朱红大门，大招是把整座城门立起来；门里关着一头大公羊，时候到了就放它出来撞人。
     普攻：矛尖带出两道羊角似的弯光；第三下大公羊从门板里探出头来一顶。打中盖一个羊角印，门环「当」地一响。
     举盾：门立在地上，每挡一下门环晃一下；存下的伤害让头上的羊角从根往尖一圈一圈亮起来；松手那一矛，羊头跟着矛一起冲出去，存得越多羊头越大。
     硬化：几层就亮几排门钉。
     护到最后：地里升起一座带瓦檐的城门，挂两盏红灯笼；6 秒到了门扇打开，一头大公羊驮着门里的光冲出去。
     闪避：推开一扇门走进去，从另一扇门出来。二段跳：公羊会爬山，踩一块悬崖上的石头。落地、跑动扬起几片红纸屑。
   接法跟「丰年」一样：怪和对手画之前叫 ramBack，人画之前叫 ramUnder，画完叫 ramOver；都是看他的状态自己认出来的，录像、联机也就自动有。要叫一声的只有「打中」ramHit 和「挡下」ramKnock。
   东西记在 o.ramfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   R = { st() 现在的 [硬化几成, 存了几成, 盾墙还剩几秒, 盾墙朝哪, 背后也有没有], floor(x, y) 那里往下最近的地面 } */
import { trod } from "./belt-step.js?v=1798856697"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798856697";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), ex = (dt, t) => 1 - Math.exp(-dt / t);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
/* red 朱漆：面、亮、暗；gold 铜金；wood 门框；horn 羊角；wool 长毛：面、亮、暗、最深；face 羊脸 */
export const RM = { red: ["#b8281f", "#e2553c", "#7c1519"], gold: ["#dba23a", "#ffe49a", "#7e4d14"], wood: ["#54302a", "#7d4a3a", "#2e1717"], horn: ["#a3683a", "#ecc07c", "#4a281c"], wool: ["#e9e2dc", "#ffffff", "#b3a6ad", "#77697a"], edge: "#33222f", face: ["#5b4148", "#836064", "#3a2732"], tile: ["#3f5a66", "#6d909a", "#22343f"], navy: ["#2e3560", "#4c568c", "#1c2040"], lit: "#ffcf5e", hot: "#ff8a3c" };

/* ---------- 画一次存成图的 ---------- */
const pics = new Map();
function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
const paths = new Map(), P2 = (d) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
const F = (g, c, d) => { g.fillStyle = c; g.fill(P2(d)); }, L = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P2(d)); }, dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };

/* ---------- 长毛：一绺一绺往下垂，尖上往后弯。Q 一串 [x, y, 朝哪, 多长, 根多宽] ---------- */
export function locks(g, c, Q) { g.fillStyle = c; g.beginPath(); for (const [x, y, a, l, w] of Q) { const ux = cos(a), uy = sin(a), nx = -uy * w / 2, ny = ux * w / 2, b = l * 0.16, ex1 = x + ux * l - uy * b, ey1 = y + uy * l + ux * b; g.moveTo(x + nx, y + ny); g.quadraticCurveTo(x + nx * 1.25 + ux * l * 0.55, y + ny * 1.25 + uy * l * 0.55, ex1, ey1); g.quadraticCurveTo(x - nx * 1.1 + ux * l * 0.5, y - ny * 1.1 + uy * l * 0.5, x - nx, y - ny); g.arc(x, y, w / 2, a - D, a + D, true); } g.fill(); }

/* ---------- 大羊角：(0, 0) 角根，朝右的脸。往后、往下、再往前卷一圈，角尖朝前翘。约 30 宽 30 高。lit 从根往尖亮了几成 ---------- */
const N = 30, spine = (k) => { const a = -1.05 - k * 5.25, r = lerp(12.6, 4.4, Math.pow(k, 0.85)) + (k > 0.82 ? (k - 0.82) * 20 : 0); return [-6.4 + cos(a) * r * 1.04 + 2.4 * k, 8.8 + sin(a) * r, lerp(5.5, 0.9, Math.pow(k, 0.9))]; };
const hornPic = (far) => pic(far ? "hornF" : "horn", 40, 40, 5, (g) => {
  g.translate(26, 10); const C = []; for (let i = 0; i <= N; i++) C.push(spine(i / N)); const [c, hi, e] = far ? ["#7d4c2e", "#a9764a", "#3a1f18"] : RM.horn;
  for (let i = N; i >= 0; i--) dot(g, e, C[i][0], C[i][1], C[i][2] + 1.25);
  for (let i = N; i >= 0; i--) dot(g, c, ...C[i]);
  g.fillStyle = hi; g.beginPath(); for (let i = 0; i <= N; i++) { const [x, y, r] = C[i], n = C[min(N, i + 1)], p = C[max(0, i - 1)], a = Math.atan2(n[1] - p[1], n[0] - p[0]) + D, X = x + cos(a) * r * 0.42, Y = y + sin(a) * r * 0.42; g.moveTo(X + r * 0.42, Y); g.arc(X, Y, r * 0.42, 0, TAU); } g.fill();
  g.strokeStyle = e; g.globalAlpha = 0.72; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < N - 2; i += 2) { const [x, y, r] = C[i], n = C[i + 1], a = Math.atan2(n[1] - y, n[0] - x), px = cos(a + D) * r, py = sin(a + D) * r; g.moveTo(x + px, y + py); g.quadraticCurveTo(x + cos(a) * r * 0.5, y + sin(a) * r * 0.5, x - px, y - py); } g.stroke();
});
export function horn(g, x, y, s, rot, far, lit = 0, an = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, abs(s)); g.drawImage(hornPic(far), -26, -10, 40, 40);
  if (lit > 0.02) { const n = Math.round(N * min(1, lit)); g.lineCap = "round"; for (const [col, w, a] of [[RM.hot, 1, 0.5], [RM.lit, 0.62, 0.85], ["#fffbe0", 0.24, 1]]) { g.strokeStyle = col; g.globalAlpha *= 1; const A = g.globalAlpha; g.globalAlpha = A * a * (0.86 + 0.14 * sin(an * 11)); for (let i = 0; i < n; i++) { const p = spine(i / N), q = spine((i + 1) / N); g.lineWidth = p[2] * 2 * w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } g.globalAlpha = A; } const e = spine(n / N); glow(g, RM.lit, e[0], e[1], 13, 0.9); }
  g.restore();
}

/* ---------- 门环：一张羊脸咬着一个环。(x, y) 羊脸正中，s 多大，swing 环晃到哪 ---------- */
export function knocker(g, x, y, s, swing = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.save(); g.translate(0, 2.4); g.rotate(swing); for (const [c, w] of [[RM.gold[2], 3], [RM.gold[0], 1.7], [RM.gold[1], 0.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 4.8, 4.6, 0, TAU); g.stroke(); } g.restore();
  g.drawImage(pic("knock", 20, 16, 6, (q) => { q.translate(10, 7); F(q, RM.gold[2], "M0 7.4Q-3 6.4 -3.6 1.4Q-5 0.6 -4.4 -2.6Q-2.6 -5.4 0 -5.4Q2.6 -5.4 4.4 -2.6Q5 0.6 3.6 1.4Q3 6.4 0 7.4Z"); F(q, RM.gold[0], "M0 6.4Q-2.2 5.6 -2.8 1Q-4 -0.4 -3.2 -2.6Q-2 -4.5 0 -4.5Q2 -4.5 3.2 -2.6Q4 -0.4 2.8 1Q2.2 5.6 0 6.4Z"); for (const m of [-1, 1]) for (const [c, w] of [[RM.gold[2], 3.2], [RM.gold[1], 1.6]]) { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(m * 1.4, -4); q.bezierCurveTo(m * 5, -7.4, m * 9, -4, m * 7.6, -0.6); q.bezierCurveTo(m * 6.6, 1.6, m * 4.4, 0.8, m * 5, -1); q.stroke(); } dot(q, "#3a1f10", -1.7, -0.8, 0.75); dot(q, "#3a1f10", 1.7, -0.8, 0.75); L(q, RM.gold[1], 0.9, "M0 -3.4L0 2"); L(q, "#3a1f10", 0.7, "M-1 4.4L0 5L1 4.4"); }), -10, -7, 20, 16); g.restore();
}
/* 一颗门钉；亮着的另外画 */
const stud = (g, x, y, r) => { dot(g, RM.gold[2], x, y + 0.4, r + 0.7); dot(g, RM.gold[0], x, y, r); dot(g, RM.gold[1], x - r * 0.3, y - r * 0.35, r * 0.45); };

/* ---------- 手里那扇门（盾）：约 24 宽 62 高，正中在 (0, 0) ---------- */
const leafPic = () => pic("leaf", 32, 70, 5, (g) => {
  g.translate(16, 35); F(g, RM.edge, "M-12.4 -28.6Q0 -34.6 12.4 -28.6L12.4 31.4L-12.4 31.4Z"); F(g, RM.gold[2], "M-11.4 -27.8Q0 -33.4 11.4 -27.8L11.4 30.4L-11.4 30.4Z"); F(g, RM.gold[0], "M-10.8 -27.2Q0 -32.6 10.8 -27.2L10.8 29.8L-10.8 29.8Z"); F(g, RM.red[2], "M-9 -25.6Q0 -30 9 -25.6L9 28L-9 28Z"); F(g, RM.red[0], "M-8.2 -24.8Q0 -29 8.2 -24.8L8.2 27.2L-8.2 27.2Z"); F(g, RM.red[1], "M2 -27.6Q6 -26.8 8.2 -24.8L8.2 27.2L5.6 27.2L5.6 -24Z"); F(g, "rgba(50,6,20,0.32)", "M-8.2 -24.8L-5 -26.6L-5 27.2L-8.2 27.2Z"); L(g, "rgba(70,8,20,0.55)", 0.8, "M-2.8 -27L-2.8 27M2.6 -27L2.6 27");
  F(g, RM.gold[2], "M-10.8 -27.2L-3.4 -31L-3.4 -27.6L-7.6 -25.4L-7.6 -20L-10.8 -18ZM10.8 -27.2L3.4 -31L3.4 -27.6L7.6 -25.4L7.6 -20L10.8 -18ZM-10.8 29.8L-3.4 29.8L-3.4 26.8L-7.6 26.8L-7.6 21L-10.8 19ZM10.8 29.8L3.4 29.8L3.4 26.8L7.6 26.8L7.6 21L10.8 19Z"); L(g, RM.gold[1], 0.8, "M-10.2 -26.6Q0 -31.8 10.2 -26.6M-10.2 29.2L10.2 29.2");
  for (let r = 0; r < 5; r++) for (const x of [-5.4, 5.4]) stud(g, x, STUD(r), 1.75);
});
const STUD = (r) => -17.4 + r * 9.6;
/* hard 亮几排（0～1），ring 门环晃到哪 */
export function leaf(g, hard, ring, an) {
  g.drawImage(leafPic(), -16, -35, 32, 70); const n = hard * 5; for (let r = 0; r < 5; r++) { const k = clamp(n - r, 0, 1); if (k <= 0.05) continue; const y = STUD(4 - r); for (const x of [-5.4, 5.4]) { glow(g, RM.lit, x, y, 6.6, k * (0.8 + 0.2 * sin(an * 7 + r))); dot(g, "#fff6c8", x, y, 1.5 * k); } } knocker(g, 0, -1, 1, ring);
}

/* ---------- 小红灯笼：挂在 (0, 0)，往下垂 ---------- */
const lampPic = () => pic("lamp", 26, 40, 5, (g) => { g.translate(13, 2); L(g, "#4a2c18", 1.1, "M0 -1L0 5"); F(g, RM.gold[2], "M-4 4h8v3h-8zM-4 20h8v2.8h-8z"); F(g, "#8e1a18", "M-4 6.4Q-10.6 8 -10.6 13.4Q-10.6 19 -4 20.8L4 20.8Q10.6 19 10.6 13.4Q10.6 8 4 6.4Z"); F(g, "#e23a28", "M-3.8 7.2Q-9.6 8.6 -9.6 13.4Q-9.6 18.4 -3.8 20L3.8 20Q9.6 18.4 9.6 13.4Q9.6 8.6 3.8 7.2Z"); F(g, "#ff7a3c", "M-2 7.4Q-5.4 9 -5.4 13.4Q-5.4 18 -2 19.8L2 19.8Q5.4 18 5.4 13.4Q5.4 9 2 7.4Z"); F(g, "#ffd468", "M0 9.4Q-2.8 11 -2.8 13.8Q-2.8 17 0 18.6Q2.8 17 2.8 13.8Q2.8 11 0 9.4Z"); L(g, "rgba(120,16,16,0.5)", 0.8, "M-6.6 8.4Q-8 13.4 -6.6 18.8M6.6 8.4Q8 13.4 6.6 18.8"); F(g, RM.gold[0], "M-3.4 4.4h6.8v1.9h-6.8zM-3.4 20.6h6.8v1.6h-6.8z"); L(g, RM.gold[2], 2.6, "M0 23L0 27"); for (const x of [-1.5, 0, 1.5]) L(g, "#ffb84a", 0.9, `M${x * 0.5} 26L${x * 1.3} 34`); });
export function lamp(g, x, y, s, a, on = 0.7) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); glow(g, "#ff9a3c", 0, 13.6, 24 + 6 * on, 0.28 + 0.4 * on); g.drawImage(lampPic(), -13, -2, 26, 40); g.restore(); }

/* ---------- 红纸屑：n 片，翻着飞。t 过了几秒 ---------- */
function scraps(g, n, s, t, T, v, up, dir = 0, z = 1) { const A = g.globalAlpha; for (const j of [0, 1]) { g.fillStyle = j ? "#ff8c5a" : "#d8342a"; g.beginPath(); for (let i = j ? 0 : 1; i < n; i += j ? 3 : 1) { if (!j && i % 3 === 0) continue; const a = i * 2.4 + s, q = v * (0.35 + 0.65 * rnd(i, s)), dr = (1 - Math.exp(-3.2 * t)) / 3.2, x = (cos(a) * q + dir * v * 0.5) * dr + sin(t * 7 + i) * 3 * min(1, t * 3), y = (sin(a) * q * 0.7 - up * (0.5 + 0.7 * rnd(i, s + 1))) * dr + 62 * t * t + 14 * t, w = 2.6 * z * (0.7 + 0.6 * rnd(i, 4)), b = a + t * (5 + 5 * rnd(i, 2)), f = cos(t * 13 + i * 1.7), ux = cos(b) * w, uy = sin(b) * w, vx = -uy * f * 0.7, vy = ux * f * 0.7; g.moveTo(x + ux + vx, y + uy + vy); g.lineTo(x - ux + vx, y - uy + vy); g.lineTo(x - ux - vx, y - uy - vy); g.lineTo(x + ux - vx, y + uy - vy); g.closePath(); } g.globalAlpha = A * clamp((T - t) / (T * 0.35), 0, 1); g.fill(); } g.globalAlpha = A; }
const sparks = (g, n, s, k, r, col = RM.lit) => { const e = 1 - k; g.strokeStyle = col; g.lineCap = "round"; g.lineWidth = 2.2 * e + 0.3; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n + s, d = r * (0.35 + 0.65 * rnd(i, s)) * out(k), l = 9 * e * (0.5 + rnd(i, 3)); g.moveTo(cos(a) * d, sin(a) * d * 0.8 + 14 * k * k); g.lineTo(cos(a) * (d + l), sin(a) * (d + l) * 0.8 + 14 * k * k); } g.stroke(); };
/* 尘土：贴着地往两边滚 */
const puff = (g, x, y, k, r, n = 8, col = "#cdbba6") => { const A = g.globalAlpha, e = 1 - k; g.fillStyle = col; g.globalAlpha = A * e * 0.6; g.beginPath(); for (let i = 0; i < n; i++) { const m = i % 2 ? 1 : -1, d = (0.25 + 0.75 * rnd(i, 1)) * r * out(k), z = (4 + 5 * rnd(i, 2)) * (0.6 + 0.6 * k) * min(1.4, r / 40), X = x + m * d, Y = y - z * 0.5 - 9 * k * rnd(i, 3); g.moveTo(X + z, Y); g.arc(X, Y, z, 0, TAU); } g.fill(); g.globalAlpha = A; };

/* ---------- 大公羊：脚底 (0, 0)，朝右，身长约 100、高约 86。姿势 0～5 跑，6 低头站着 ---------- */
const GAIT = [[-0.9, 0.7, 0.75, -0.65], [-0.35, 0.2, 0.3, -0.2], [0.45, -0.55, -0.4, 0.55], [0.95, -0.95, -0.85, 0.9], [0.3, -0.35, -0.3, 0.4], [-0.45, 0.35, 0.4, -0.35], [0.05, -0.08, 0.08, -0.05]];
function paintRam(g, n, z = 1) {
  const G = GAIT[n], up = n === 3 ? -7 : n === 0 ? -3 : n === 2 || n === 4 ? -3 : 0, W = RM.wool; void z; g.translate(0, up);
  for (const [i, x, far] of [[1, 20, 1], [3, -30, 1], [0, 25, 0], [2, -24, 0]]) { const a = D - G[i], b = a + (G[i] > 0 ? 0.35 : 0.85) * (x < 0 ? 1 : 0.6) * min(1, abs(G[i]) + 0.1), kx = x + cos(a) * 15, ky = -31 + sin(a) * 15, fx = kx + cos(b) * 13, fy = min(ky + sin(b) * 13, -up - 3); for (const [c, w] of [[RM.edge, 10], [far ? "#3c2932" : RM.face[0], 7.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, -34); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); } if (!far) { locks(g, W[3], [[x - 3, -31, D + 0.3, 14, 8], [x + 3, -31, D - 0.1, 13, 8]]); } g.save(); g.translate(fx, fy); g.rotate(b - D); F(g, RM.edge, "M-5.4 -3h10.4l1.6 7.6h-13.2z"); F(g, RM.gold[0], "M-4.2 -1.8h8.2l1.2 5.2h-10.4z"); F(g, RM.gold[1], "M1 -1.8h3l1.2 5.2h-3z"); g.restore(); }
  /* 身子：先一圈深色边，再从下往上铺四层长毛 */
  F(g, RM.edge, "M-47 -56Q-45 -74 -22 -77Q4 -82 24 -79Q42 -74 42 -54Q40 -34 20 -28Q-14 -22 -36 -29Q-49 -38 -47 -56Z"); F(g, W[2], "M-45 -56Q-43 -72 -22 -75Q4 -80 24 -77Q40 -72 40 -54Q38 -36 20 -30Q-14 -24 -34 -31Q-47 -39 -45 -56Z");
  const row = (y0, y1, m, l, w, c, off, a0 = 0.32) => { const Q = []; for (let i = 0; i < m; i++) { const t = (i + off) / m, x = lerp(-45, 37, t), b = sin(PI * clamp(t, 0, 1)); Q.push([x, lerp(y0, y1, b), D + a0 + 0.14 * sin(i * 2.3), l * (0.82 + 0.3 * rnd(i, y0)), w]); } locks(g, c, Q); };
  row(-38, -34, 12, 19, 9.4, RM.edge, 0.3); row(-39, -36, 12, 16.6, 8.2, W[3], 0.3); row(-47, -45, 12, 17, 8.8, W[2], 0.7); row(-56, -56, 11, 17, 8.8, W[0], 0.35); row(-64, -68, 10, 15, 8.4, W[0], 0.6); locks(g, W[1], Array.from({ length: 9 }, (_, i) => [lerp(-37, 32, i / 8), -68 - 6 * sin(PI * i / 8), D + 0.42, 11, 4.4])); locks(g, W[2], Array.from({ length: 8 }, (_, i) => [lerp(-38, 30, i / 7), -52 - 3 * sin(PI * i / 7), D + 0.3, 11, 2.4]));
  locks(g, RM.edge, [[-44, -60, 2.5, 15, 9]]); locks(g, W[0], [[-43, -60, 2.5, 13, 7]]); /* 尾巴 */
  /* 红绸披在背上，金边，坠着穗子 */
  F(g, RM.edge, "M-20 -80Q-3 -84 12 -81L16 -46Q-2 -40 -21 -46Z"); F(g, RM.gold[0], "M-19 -78.6Q-3 -82.4 11 -79.6L14.6 -47Q-2 -41.4 -19.6 -47Z"); F(g, RM.red[0], "M-17 -78Q-3 -81 9.4 -78.6L12.6 -50Q-2 -45 -17.6 -50Z"); F(g, RM.red[1], "M2 -80Q6 -79.6 9.4 -78.6L12.6 -50Q9 -48.4 5 -47.6Z"); L(g, RM.gold[1], 1.2, "M-14 -55Q-2 -51 9.6 -55"); knocker(g, -2, -66, 1.05, 0); for (let i = 0; i < 6; i++) { const x = -16 + i * 6; L(g, RM.gold[2], 2.4, `M${x} -${45.4 - (i > 0 && i < 5 ? -1.4 : 0) * -1}L${x - 0.6} -39`); L(g, RM.gold[1], 1.1, `M${x} -45L${x - 0.6} -39.6`); }
  /* 脖子和头：低着头往前顶 */
  const dn = n === 6 ? 0.32 : 0.2; g.save(); g.translate(35, -62); g.rotate(dn);
  F(g, RM.edge, "M-14 -15Q2 -19 14 -11L17 12Q8 25 -9 23Q-19 6 -14 -15Z"); F(g, W[2], "M-12 -13Q2 -17 13 -10L15 11Q7 22 -8 21Q-17 6 -12 -13Z"); locks(g, W[3], [[-8, 10, 1.9, 21, 9], [0, 12, 1.75, 23, 9], [8, 11, 1.6, 20, 9]]); locks(g, W[0], [[-9, 1, 1.95, 21, 9], [-1, 4, 1.8, 23, 9], [7, 4, 1.65, 20, 8.6], [-7, -9, 2.0, 18, 9], [3, -8, 1.85, 19, 9]]); locks(g, W[1], [[-4, -4, 1.9, 14, 4], [5, 0, 1.7, 14, 4]]);
  g.save(); g.translate(17, -6); horn(g, 5, -8, 1.04, 0.1, true); F(g, RM.edge, "M-9 -10Q2 -14 9 -8L22 8Q25 14 20 18Q14 21 8 16L-6 8Z"); F(g, RM.face[0], "M-7.6 -8.6Q2 -12 8 -6.8L20.4 8.6Q23 13.4 19.4 16.4Q14.4 18.8 8.8 14.4L-4.6 6.8Z"); F(g, "#83606a", "M1 -10.6Q5 -9.6 8 -6.8L20.4 8.6Q22 11.6 21 14L15 9L4 -4Z"); F(g, RM.edge, "M17.4 13.6Q20.6 13.4 21.4 11L22.4 13.4Q21.4 16 18.6 16.4Z"); L(g, RM.edge, 1.2, "M11.6 14.6Q14.6 14.6 16.6 16.6"); /* 脸 */
  F(g, "#241019", "M1.8 -3.6L9.4 -0.4L6.6 3.4L2 1.2Z"); F(g, "#ffd76a", "M3 -2.4L8 0L6.2 2.2L3 0.6Z"); L(g, RM.edge, 2, "M0.4 -5.4L9.6 -1.6"); locks(g, W[3], [[8, 15, 1.7, 16, 6], [13, 16.4, 1.5, 14, 5.4]]); locks(g, W[0], [[8.6, 14.6, 1.7, 13.6, 4.4], [13, 16, 1.5, 11.6, 3.8]]); locks(g, W[0], [[-5, -9, 0.5, 12, 7], [0, -11, 0.3, 10, 6]]); locks(g, W[1], [[-3, -10, 0.45, 8, 3]]); g.restore();
  horn(g, 16, -15, 1.34, 0.06, false); g.restore();
}
const RW = 150, RH = 108, RX = 66, RY = 104;
const ramPic = (n) => pic("ram" + n, RW, RH, 3, (g) => { g.translate(RX, RY); paintRam(g, n); });
/* 只有头和前胸的（普攻第三下、还一矛）：图的右边是额头 */
const HEADX = 74; const headPic = () => pic("ramhead", 78, 84, 3, (g) => { g.translate(-2, 98); g.save(); paintRam(g, 6); g.restore(); g.setTransform(3, 0, 0, 3, 0, 0); g.globalCompositeOperation = "destination-in"; const G = g.createRadialGradient(52, 36, 25, 52, 36, 44); G.addColorStop(0, "#000"); G.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = G; g.fillRect(0, 0, 78, 84); });
export function ram(g, x, y, f, s, n, a = 1) { const A = g.globalAlpha; g.save(); g.translate(x, y); g.scale(f * s, s); g.globalAlpha = A * a; g.drawImage(ramPic(n), -RX, -RY, RW, RH); g.restore(); }
/* 羊头：额头顶在 (x, y)，朝 a */
export function butt(g, x, y, a, s, alpha) { if (alpha <= 0.01) return; const A = g.globalAlpha; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); glow(g, RM.lit, -22, 0, 44, alpha * 0.55); g.globalAlpha = A * alpha; g.drawImage(headPic(), -HEADX, -46, 78, 84); g.restore(); }

/* ---------- 羊角印：两只角卷在一起，下面一个尖下巴。打中、门环响都盖这个 ---------- */
const markPic = (hot) => pic("mark" + hot, 72, 60, 3, (g) => { g.translate(36, 26); for (const [c, w] of [[hot ? "#a82418" : RM.gold[2], 10.5], [hot ? "#ff7a3c" : RM.gold[0], 7.4], ["#fff3c4", 3]]) { g.strokeStyle = c; g.lineWidth = w; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(m * 1, 10, m * 2, -14, m * 13, -16); g.bezierCurveTo(m * 26, -17, m * 28, 2, m * 17, 4); g.bezierCurveTo(m * 10, 4, m * 10, -5, m * 16, -5); g.stroke(); } } });
const mark = (g, x, y, s, rot, a, hot) => { if (a <= 0.01) return; const A = g.globalAlpha; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.globalAlpha = A * a; g.drawImage(markPic(hot ? 1 : 0), -36, -26, 72, 60); g.restore(); };
/* 「当」的一圈：门环荡出去的声音 */
const ringOut = (g, x, y, r, w, a, col = RM.lit, sx = 1) => { if (a <= 0.01 || w <= 0) return; const A = g.globalAlpha; g.globalAlpha = A * a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0.1, r * sx), max(0.1, r), 0, 0, TAU); g.stroke(); g.globalAlpha = A; };

function hitFx(g, q, k) { const e = 1 - k, b = q.big; g.translate(q.x, q.y); if (!q.few) glow(g, RM.hot, 0, 0, (30 + 12 * k) * b, e * 0.75); const pop = 0.55 + 0.45 * out(min(1, k * 5)) + 0.16 * k; mark(g, 0, -2, 0.62 * b * pop, q.dir * 0.12 + (rnd(q.s, 1) - 0.5) * 0.4, min(1, e * 1.9), b > 1.1); if (!q.few) ringOut(g, 0, 0, (12 + 34 * out(k)) * b, 3.4 * e, e * 0.9); sparks(g, q.few ? 4 : 9, q.s, k, 46 * b); scraps(g, q.few ? 3 : 8 * b, q.s, q.t, q.T, 130 * b, 70, q.dir); }
export function ramHit(o, x, y, big = 1, dir = 0) { const a = o.ramfx; if (!a || !o._ram) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 14, t: 0, T: 0.42, big, dir, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).gate(big > 1 ? "thump" : "hit"); }
/* 挡下了一下：side 从哪边来的，wall 是盾墙挡的 */
export function ramKnock(o, side, wall) { const a = o.ramfx; if (!a || !o._ram) return; if (wall) { a.gateHit = 1; a.gateSide = side; a.fx.push({ k: "bong", x: o.x + side * 38, y: o.y - 46 - 26 * rnd(a.n, 5), t: 0, T: 0.4, s: a.n++ % 7, dir: side, big: 1.25 }); } else { a.fx.push({ k: "bong", x: o.x + side * 30, y: o.y - 44, t: 0, T: 0.34, s: a.n++ % 7, dir: side, big: 0.9 }); } a.ringV += side * 15; voice(o).gate(wall ? "bong" : "clank"); }
function bongFx(g, q, k) { const e = 1 - k; g.translate(q.x, q.y); glow(g, RM.lit, 0, 0, 30 * q.big, e * 0.8); for (const d of [0, 0.22]) { const u = clamp((k - d) / (1 - d), 0, 1); ringOut(g, 0, 0, (7 + 30 * out(u)) * q.big, 3.6 * (1 - u), (1 - u) * 0.95, d ? "#fff3c4" : RM.lit, 0.42); } g.scale(1, 1); sparks(g, 7, q.s, k, 34 * q.big, "#ffe9a8"); }

/* ---------- 闪避的两扇门：门框 + 一扇会开会关的门扇。(x, y) 门槛正中。open 开多大（0 关上，1 大开），f 往哪边走 ---------- */
const framePic = () => pic("frame", 56, 104, 3, (g) => { g.translate(28, 102); F(g, RM.edge, "M-21 1L-21 -84L21 -84L21 1Z"); F(g, RM.wood[0], "M-19.6 0L-19.6 -83L19.6 -83L19.6 0Z"); F(g, RM.wood[1], "M-19.6 0L-19.6 -83L-17.4 -83L-17.4 0ZM14.6 0L14.6 -83L17 -83L17 0Z"); const G = g.createLinearGradient(0, -80, 0, 0); G.addColorStop(0, "#ffb84a"); G.addColorStop(0.6, "#ffe08a"); G.addColorStop(1, "#fff3c8"); g.fillStyle = G; g.fillRect(-14.6, -78, 29.2, 76); /* 门里面亮着灯 */ F(g, RM.wood[1], "M-19.6 -4h39.2v4h-39.2z");
  F(g, RM.edge, "M-27 -83Q-21 -86 -18 -92Q0 -99 18 -92Q21 -86 27 -83L25 -79L-25 -79Z"); F(g, RM.tile[0], "M-25 -83Q-20 -86 -17 -91Q0 -97 17 -91Q20 -86 25 -83L24 -81L-24 -81Z"); F(g, RM.tile[1], "M-17 -91Q0 -97 17 -91L18 -89Q0 -95 -18 -89Z"); L(g, RM.tile[2], 1.1, "M-13 -91L-17 -82M-7 -93L-9 -82M0 -94L0 -82M7 -93L9 -82M13 -91L17 -82"); });
function door(g, x, y, f, open, s = 1) { g.save(); g.translate(x, y); g.scale(f * s, s); g.drawImage(framePic(), -28, -102, 56, 104); const w = max(0.1, cos(open * 1.38)), sk = sin(open * 1.38) * 0.2; g.save(); g.beginPath(); g.rect(-60, -78 - 10, 120, 88); g.clip(); g.translate(-14.6, 0); g.transform(w, -sk * w, 0, 1, 0, 0); g.drawImage(leafPic(), 13, 21, 134, 306, 0, -78, 29.2, 76); g.fillStyle = "rgba(40,6,16," + 0.4 * open + ")"; g.fillRect(0, -78, 29.2, 76); knocker(g, 19, -41, 1.1, sin(open * 9) * 0.3); g.restore(); g.restore(); }
function doorFx(g, q, k) { const t = q.t, rise = out(min(1, t / 0.07)), gone = seg(t, q.T - 0.16, q.T), open = q.exit ? min(1, 0.25 + t / 0.09) * (1 - 0.7 * seg(t, 0.2, 0.36)) : 1 - smooth(seg(t, 0.07, 0.2)); g.globalAlpha *= 1 - gone; void k; const shake = !q.exit && t > 0.2 && t < 0.3 ? sin(t * 160) * 1.4 * (0.3 - t) * 10 : 0; if (open > 0.1) glow(g, "#ffc860", q.x + q.f * 8, q.y - 38, 62, open * 0.6); door(g, q.x + shake, q.y + 2, q.f, open, 0.9 * (0.7 + 0.3 * rise)); if (!q.exit && t > 0.18 && q.ground) puff(g, q.x, q.y, seg(t, 0.18, 0.5), 34, 6); }

/* ---------- 二段跳：踩一块悬崖上的石头，石头裂开往下掉；公羊爬山就这么爬 ---------- */
const cliffPic = () => pic("cliff", 78, 62, 3, (g) => { g.translate(39, 28); F(g, "#2a2c3e", "M-34 -5L-18 -9L4 -7.6L22 -10L35 -4L31 5L20 9L14 21L4 17L-4 31L-13 17L-23 13L-30 4Z"); F(g, "#66708c", "M-32 -4L-18 -7.6L4 -6.2L22 -8.6L33 -3.4L29.6 4L19 7.6L13 18.6L4 15L-4 28L-12 15.4L-22 11.6L-28.6 3Z"); F(g, "#8e9ab4", "M-32 -4L-18 -7.6L4 -6.2L22 -8.6L33 -3.4L20 0L2 -1.6L-14 1.4Z"); F(g, "#4a526c", "M2 -1.6L20 0L33 -3.4L29.6 4L19 7.6L13 18.6L4 15Z"); F(g, "#f4f7ff", "M-33 -4.4L-18 -9.4L4 -8L22 -10.6L34 -4.4Q28 -2 24 -4.4Q18 -1 12 -4.6Q5 -1.4 -1 -4.4Q-8 -0.6 -14 -3.8Q-20 0 -25 -3Q-30 -1 -33 -4.4Z"); L(g, "#2a2c3e", 1, "M-10 2L-14 10M6 1L2 9L6 14"); g.save(); g.translate(25, -8); L(g, "#4a2c1c", 2, "M0 1Q2 -5 0 -9"); F(g, "#1c3a38", "M-9 -3L0 -13L10 -4L5 -5L1 -3L-4 -5ZM-7 -8L0 -18L8 -9L1 -10Z"); F(g, "#4a8a6c", "M-6 -4.6L0 -11.6L4 -7.6L-1 -6ZM-4.6 -9.6L0 -16.4L3 -12.6L0 -11Z"); F(g, "#f4f7ff", "M-1.6 -15.4L0 -18L2.4 -14.8Z"); g.restore(); });
function cliffFx(g, q, k) { const t = q.t, z = out(min(1, t / 0.05)), br = seg(t, 0.14, 0.62); g.translate(q.x, q.y + 9); g.scale(q.f, 1); g.globalAlpha *= 1 - seg(k, 0.6, 1); g.scale(0.7 + 0.3 * z, 0.7 + 0.3 * z); for (const m of [-1, 1]) { g.save(); g.translate(m * 13 * br, 260 * br * br * (m > 0 ? 0.5 : 0.42)); g.rotate(m * 0.55 * br); g.beginPath(); if (m < 0) { g.moveTo(-60, -40); g.lineTo(1, -40); g.lineTo(-2, 2); g.lineTo(3, 9); g.lineTo(0, 50); g.lineTo(-60, 50); } else { g.moveTo(60, -40); g.lineTo(1, -40); g.lineTo(-2, 2); g.lineTo(3, 9); g.lineTo(0, 50); g.lineTo(60, 50); } g.clip(); g.drawImage(cliffPic(), -39, -28, 78, 62); g.restore(); } g.fillStyle = "#f4f7ff"; g.beginPath(); for (let i = 0; i < 9; i++) { const X = (rnd(i, 1) - 0.5) * 60 * (1 + k), Y = -8 - 40 * t * rnd(i, 2) + 240 * t * t, r = 2 * (1 - k); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } g.fill(); }
function paperFx(g, q) { g.translate(q.x, q.y); scraps(g, q.n || 7, q.s, q.t, q.T, q.v || 90, q.up || 90, q.dir || 0, q.z || 1); }
function dustFx(g, q, k) { puff(g, q.x, q.y, k, q.r || 26, q.n || 6); }

/* ---------- 护到最后：一座城门，正面朝着看的人，立在他背后正中间（2026-12-29 站长：「感觉它在一侧」，以前是侧着立在盾墙那条线上）。
   挡招的地方没变，还是身前那条线：那里只留一道淡淡的金光，挡到一下亮一下 ---------- */
const GW = 190, GH = 206, HW = 46, HL = 128; /* 门洞半宽、门扇多高 */
const wallPic = (part) => pic("gate" + part, GW, GH, 3, (g) => {
  g.translate(95, 203); if (part === "leaf") { /* 左边那扇：从 (-46, -128) 到 (0, 0)，合页在左 */
    F(g, RM.edge, "M-46 -128h46v128h-46z"); F(g, "#5c1218", "M-45 -127h44v126h-44z"); F(g, "#86191b", "M-43 -125h40.4v122h-40.4z"); F(g, "#9c2822", "M-11 -125h8.4v122h-8.4z"); F(g, "rgba(40,6,18,0.3)", "M-43 -125h7v122h-7z"); L(g, "rgba(50,6,18,0.5)", 1, "M-30 -124v120M-17 -124v120"); /* 比手里那扇暗一点，人站在前面才看得清 */
    for (const y of [-118, -17]) { F(g, RM.gold[2], `M-45 ${y}h44v9h-44z`); F(g, "#c48f34", `M-45 ${y + 1}h44v6h-44z`); L(g, RM.gold[1], 1, `M-44 ${y + 2}h42`); }
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) if (r < 2 || r > 4) stud(g, -37 + c * 9.6, -100 + r * 12.4, 2.5); return; }
  if (part === "roof") {
    F(g, RM.edge, "M-56 -154h112v14h-112z"); F(g, RM.wood[2], "M-54 -153h108v13h-108z"); F(g, RM.edge, "M-62 -141h124v15h-124z"); F(g, RM.navy[0], "M-61 -140h122v12.6h-122z"); F(g, RM.navy[1], "M-61 -140h122v2.4h-122z"); F(g, "#c48f34", "M-61 -129.4h122v2h-122z"); for (let i = -3; i <= 3; i++) if (i) F(g, RM.gold[1], `M${i * 16 - 4} -134L${i * 16} -137.6L${i * 16 + 4} -134L${i * 16} -130.6Z`);
    F(g, RM.edge, "M-91 -156Q-72 -159 -60 -177L-62 -186Q0 -194 62 -186L60 -177Q72 -159 91 -156L84 -143Q0 -149 -84 -143Z"); F(g, RM.tile[2], "M-87 -154.4Q-70 -158 -57 -177Q0 -184 57 -177Q70 -158 87 -154.4L82.4 -145Q0 -151 -82.4 -145Z"); F(g, RM.tile[0], "M-84 -155Q-69 -159 -56 -176.4Q0 -183 56 -176.4Q69 -159 84 -155Q0 -162 -84 -155Z");
    g.strokeStyle = RM.tile[1]; g.lineWidth = 2.4; g.beginPath(); for (let i = -9; i <= 9; i++) { g.moveTo(i * 5.9, -180 + abs(i) * 0.36); g.quadraticCurveTo(i * 7, -168, i * 8.8, -158 + abs(i) * 0.24); } g.stroke(); for (let i = -9; i <= 9; i++) { dot(g, RM.gold[2], i * 8.9, -151.6 + i * i * 0.05, 2.9); dot(g, RM.gold[0], i * 8.9, -152 + i * i * 0.05, 2); }
    F(g, RM.gold[2], "M-60 -183Q0 -191 60 -183L60 -177.6Q0 -185.6 -60 -177.6Z"); F(g, RM.gold[0], "M-59 -182.6Q0 -190.4 59 -182.6L59 -180Q0 -187.6 -59 -180Z"); for (const m of [-1, 1]) { g.save(); g.translate(m * 60, -183); g.scale(m, 1); for (const [c, w] of [[RM.gold[2], 6], [RM.gold[0], 3.6], [RM.gold[1], 1.4]]) L(g, c, w, "M-2 2Q6 -9 -2 -13Q-9 -14 -8 -7"); g.restore(); }
    F(g, RM.edge, "M-17 -178h34v24h-34z"); F(g, RM.gold[0], "M-15.6 -176.6h31.2v21.2h-31.2z"); F(g, RM.red[2], "M-13 -174.2h26v16.4h-26z"); g.save(); g.translate(0, -167); g.scale(1.25, 1.25); knocker(g, 0, 0, 1, 0); g.restore(); return; } /* 匾挂在屋檐上：门楣那一截空着，头顶的名字才看得清 */
  F(g, RM.edge, "M-60 -132h14v132h-14zM46 -132h14v132h-14z"); F(g, RM.red[2], "M-59 -131h12v130h-12zM47 -131h12v130h-12z"); F(g, RM.red[0], "M-56.4 -131h6.4v130h-6.4zM49.6 -131h6.4v130h-6.4z"); F(g, RM.red[1], "M-55 -131h1.8v130h-1.8zM51 -131h1.8v130h-1.8z"); for (const x of [-62, 45]) { F(g, "#3a3446", `M${x} -13h17v13h-17z`); F(g, "#837a92", `M${x + 1.4} -11.6h14.2v9h-14.2z`); F(g, "#a79db4", `M${x + 1.4} -11.6h14.2v2.6h-14.2z`); } F(g, RM.wood[2], "M-46 -5h92v5h-92z"); });
/* (x, y) 门槛正中；up 立起来几成，open 门开多大，shine 挡下一击晃一下 */
function gate(g, x, y, up, open, shine, an) {
  if (up <= 0.01) return; const h = GH * (1 - up); g.save(); g.translate(x, y + 2); g.beginPath(); g.rect(-130, -260, 260, 261); g.clip(); g.translate(0, h); const put = (p) => g.drawImage(wallPic(p), -95, -203, GW, GH);
  if (open > 0.02) { const G = g.createLinearGradient(0, -HL, 0, 0); G.addColorStop(0, "#ff9a3c"); G.addColorStop(0.5, "#ffe08a"); G.addColorStop(1, "#fffbe0"); g.fillStyle = G; g.fillRect(-HW, -HL, HW * 2, HL); }
  for (const m of [1, -1]) { const w = max(0.08, cos(open * 1.45)); g.save(); g.scale(m, 1); g.translate(-HW, 0); g.transform(w, sin(open * 1.45) * 0.12, 0, 1, 0, 0); g.translate(HW, 0); put("leaf"); g.translate(-28, -68); g.scale(1.6, 1.6); knocker(g, 0, 0, 1, m * sin(an * 24) * 0.7 * shine); g.restore(); }
  put("post"); put("roof"); for (const m of [1, -1]) lamp(g, m * 71, -147, 1.05, sin(an * 2.4 + m) * 0.07 + shine * 0.3 * sin(an * 26), 0.8); g.restore();
}
function drawGate(g, a, cam) { const W = a.wall; if (W.up <= 0.01) return; const X = W.x - cam + (W.hit > 0 ? sin(a.an * 90) * 1.6 * W.hit : 0); glow(g, "#ffb84a", X, W.y - 76, 140, W.up * 0.3 + W.open * 0.5); gate(g, X, W.y, W.up, W.open, W.hit, a.an); }
/* 真正挡招的那条线：身前（天赋「双面盾墙」是前后都有）一道薄薄的光，跟着他走；挡到一下变亮 */
function drawLine(g, a, x, y) { const W = a.wall, p = clamp((0.3 + 0.08 * sin(a.an * 6) + 0.65 * W.hit) * W.up * (1 - W.open), 0, 1); if (p <= 0.01) return; const A = g.globalAlpha, H = 108 * W.up; for (const d of W.both ? [W.d, -W.d] : [W.d]) { const X = x + d * 38, G = g.createLinearGradient(X - d * 13, 0, X + d * 3, 0); G.addColorStop(0, "rgba(255,180,70,0)"); G.addColorStop(0.75, "rgba(255,200,100,0.5)"); G.addColorStop(1, "rgba(255,244,200,1)"); g.globalAlpha = A * p; g.fillStyle = G; g.beginPath(); g.moveTo(X - d * 13, y + 1); g.quadraticCurveTo(X - d * 7, y - H * 0.5, X - d * 13, y - H); g.quadraticCurveTo(X - d * 2, y - H - 5, X + d * 1, y - H + 4); g.quadraticCurveTo(X + d * 5, y - H * 0.5, X + d * 1, y + 1); g.closePath(); g.fill(); } g.globalAlpha = A; }

/* 大公羊从门里冲出来：跟着他跑，身后一路尘土、红纸 */
function chargeFx(g, q, k) { const t = q.t, inn = out(min(1, t / 0.06)), gone = seg(t, q.T - 0.2, q.T), n = Math.floor(t / 0.045) % 6, go = out(min(1, t / 0.16)), X = q.x + q.f * (22 * go + 26 * gone), s = 1.2 * (0.6 + 0.4 * go) * (q.pow || 1); g.globalAlpha *= inn * (1 - gone); glow(g, "#ffb84a", X, q.y - 46, 96, 0.6); const A = g.globalAlpha; for (const j of [2, 1]) { g.globalAlpha = A * 0.2 * (3 - j); ram(g, X - q.f * j * 26, q.y, q.f, s * (1 - j * 0.03), (n + 6 - j) % 6); } g.globalAlpha = A; ram(g, X, q.y, q.f, s, n); void k;
  g.strokeStyle = "#fff0b8"; g.lineCap = "round"; g.lineWidth = 2.4; g.globalAlpha = A * 0.8; g.beginPath(); for (let i = 0; i < 6; i++) { const u = (t * 5 + i * 0.37) % 1, Y = q.y - 14 - i * 14; g.moveTo(X - q.f * (46 + 60 * u), Y); g.lineTo(X - q.f * (74 + 74 * u), Y); } g.stroke(); }

const DRAW = { hit: hitFx, bong: bongFx, door: doorFx, cliff: cliffFx, paper: paperFx, dust: dustFx, charge: chargeFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
let warm = false; function warmUp() { if (warm) return; warm = true; hornPic(false); hornPic(true); leafPic(); framePic(); cliffPic(); lampPic(); headPic(); markPic(0); markPic(1); for (let i = 0; i < 7; i++) ramPic(i); for (const k of ["leaf", "roof", "post"]) wallPic(k); }

/* ---------- 每帧看一眼他在干什么 ---------- */
function tick(o, R) {
  let a = o.ramfx; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.ramfx = { fx: [], n: 0, an: o.anim, st: o.st, move: o.move, act: 0, ground: o.ground, jumps: o.jumps | 0, x: o.x, walk: 0, hard: 0, store: 0, ring: 0, ringV: 0, swing: 0, swingV: 0, vx: 0, gateHit: 0, wall: { up: 0, open: 0, hit: 0, d: o.face || 1, both: false, on: false }, s0: 0 }; warmUp(); } /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).gate(k), f = o.face || 1, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }, down = o.st === "ko" || o.st === "dead" || o.hp <= 0;
  const [hard, store, wallT, wallDir, both] = down ? [0, 0, 0, 0, false] : R.st(), dx = o.x - a.x, jump = abs(dx) > 60; a.left = [wallT, wallDir]; a.vx += ((jump ? 0 : dx / dt) - a.vx) * ex(dt, 0.06);
  if (hard > a.h0 + 0.01) { a.ringV += 6; if (hard >= 0.999 && a.h0 < 0.999) say("full"); } a.h0 = hard; a.hard += (hard - a.hard) * ex(dt, 0.07); a.store += ((o.st === "block" ? store : o.st === "attack" && o.move === "counter" ? a.s0 : 0) - a.store) * ex(dt, 0.05); if (o.st === "block") { if (o.remote && store > a.s1 + 0.02) ramKnock(o, f, false); a.s0 = store; } a.s1 = store;
  /* 门环、灯笼：弹簧，一碰就晃 */
  const dv = a.vx - (a.pv || 0); a.pv = a.vx; a.swingV += (-a.swing * 70 - a.swingV * 4.2) * dt - clamp(dv, -160, 160) * 0.028; a.swing = clamp(a.swing + a.swingV * dt, -1.3, 1.3); a.ringV += (-a.ring * 210 - a.ringV * 6) * dt; a.ring = clamp(a.ring + a.ringV * dt, -1.1, 1.1);
  if (o.st !== a.st) { if (o.st === "dodge") { add("door", 0.52, { f: o.vx ? sign(o.vx) : f, ground: o.ground }); say("shut"); } else if (a.st === "dodge" && !down) { add("door", 0.46, { exit: true, f: a.vx ? sign(a.vx) : f, x: o.x - sign(a.vx || f) * 6 }); say("open"); } else if (o.st === "hurt") add("paper", 0.8, { y: o.y - 50, n: 8, v: 110, up: 60 }); if (o.st === "block") { add("dust", 0.35, { x: o.x + f * 24 }); say("plant"); a.ringV += 9 * f; } }
  if (o.st === "attack" && o.move === "ram") { if (!a.ch) { a.ch = add("charge", (o.M ? o.M.t : 0.46) + 0.14, { pow: 1 }); add("dust", 0.5, { r: 60, n: 12 }); add("paper", 1.2, { y: o.y - 50, n: 22, v: 230, up: 170 }); say("charge"); } a.ch.x = o.x; a.ch.y = o.y; a.ch.f = f; a.dust = (a.dust || 0) - dt; if (a.dust <= 0) { a.dust = 0.06; if (o.ground) add("dust", 0.4, { x: o.x - f * 30, r: 24, n: 6 }); add("paper", 0.8, { x: o.x - f * 26, y: o.y - 40, n: 5, v: 90, up: 90 }); } } else a.ch = null;
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("cliff", 0.62); say("rock"); } else if (o.ground && !a.ground && o.st !== "dodge") { add("dust", 0.32); add("paper", 0.8, { y: o.y - 4, n: 6, v: 80, up: 110 }); } a.jumps = j; a.ground = o.ground;
  if (o.ground && !jump && (o.st === "run" || o.st === "dodge")) { a.walk += trod(o, a, dx); if (a.walk > 46) { a.walk = 0; add("paper", 0.75, { x: o.x - 8 * f, y: o.y - 3, n: 3, v: 46, up: 95 }); } } a.x = o.x;
  /* 城门：立起来 0.2 秒，时间到了门扇打开、收回地里 */
  const W = a.wall; if (wallT > 0) { if (!W.on) { W.on = true; W.up = min(W.up, 0.05); W.open = 0; W.t = 0; W.x = o.x; W.y = R.floor ? R.floor(o.x, o.y) : o.y; add("dust", 0.6, { y: W.y, r: 96, n: 18 }); add("paper", 1.4, { y: o.y - 60, n: 28, v: 230, up: 170 }); } W.d = wallDir || f; W.both = both; W.t += dt; W.up = min(1, W.up + dt / 0.2); const land = W.up >= 1 && !W.boom; if (land) { W.boom = true; W.hit = max(W.hit, 0.8); } const fy = R.floor ? R.floor(o.x, o.y) : o.y; if (jump) W.x = o.x; else W.x += (o.x - W.x) * ex(dt, 0.05); W.y += (fy - W.y) * ex(dt, 0.05); } else if (W.up > 0) { W.on = W.boom = false; W.open = min(1, W.open + dt / 0.09); if (W.open >= 1) W.up = max(0, W.up - dt / 0.3); if (down) W.up = max(0, W.up - dt / 0.2); } W.hit = max(0, W.hit - dt / 0.28); if (a.gateHit) { W.hit = 1; a.gateHit = 0; }
  a.st = o.st; const rg = o.rig; if (rg) rg.ram = a; return a;
}
const LOW = new Set(["door", "cliff", "dust"]);
const show = (g, q, cam) => { g.save(); DRAW[q.k](g, cam ? { ...q, x: q.x - cam } : q, clamp(q.t / q.T, 0, 1)); g.restore(); };
/* 怪和对手都没画的时候先画：城门、闪避的门。不挡人 */
export function ramBack(g, o, cam, R) { const a = tick(o, R); drawGate(g, a, cam); for (const q of a.fx) if (q.k === "door") show(g, q, cam); }
/* 人画之前 */
export function ramUnder(g, o, cam) { const a = o.ramfx; if (!a) return; for (const q of a.fx) if (LOW.has(q.k) && q.k !== "door") show(g, q, cam); if (o.en >= 100 && o.hp > 0 && o.st !== "ko") glow(g, "#ff9a3c", o.x - cam, o.y - 50, 54, 0.3 + 0.08 * sin(a.an * 5)); for (const q of a.fx) if (q.k === "charge") show(g, q, cam); }
/* 人画完以后 */
export function ramOver(g, o, cam) { const a = o.ramfx; if (!a) return; if (a.wall.on && a.wall.up > 0.01) drawLine(g, a, o.x - cam, o.y); for (const k of ["paper", "bong", "hit"]) for (const q of a.fx) if (q.k === k) show(g, q, cam);
  if (a.wall.on && o.hp > 0) { const [t, d] = a.left || [0, 1]; if (t > 0) { g.save(); g.font = "bold 11px system-ui"; g.textAlign = "center"; g.fillStyle = "#ffe3a0"; g.strokeStyle = "rgba(0,0,0,0.7)"; g.lineWidth = 3; const s = t.toFixed(1), x = o.x - cam + d * 38, y = o.y - 122; g.strokeText(s, x, y); g.fillText(s, x, y); g.restore(); } } }

/* ---------- 挥矛（strikes.js 叫）：矛尖拖出两道羊角似的弯光，绕着矛杆往前卷 ----------
   h 手，w 矛朝哪，tip 矛尖离手多远，k 还剩几成，big 还一矛，pow 存了几成 */
export function hornThrust(g, h, w, tip, k, big, pow) {
  const A = g.globalAlpha, e = 1 - k, z = big ? 1.5 + 0.5 * pow : 1; g.save(); g.translate(h[0], h[1]); g.rotate(w); g.lineCap = "round"; const X = tip + 12 + (big ? 26 : 10) * out(e);
  g.fillStyle = RM.hot; g.globalAlpha = A * 0.5 * k; g.beginPath(); g.moveTo(14, 0); g.quadraticCurveTo(X * 0.75, -11 * z * k, X + 6, 0); g.quadraticCurveTo(X * 0.75, 11 * z * k, 14, 0); g.fill(); g.fillStyle = "#fff3c4"; g.globalAlpha = A * 0.95 * k; g.beginPath(); g.moveTo(tip * 0.4, 0); g.quadraticCurveTo(X * 0.8, -4.4 * z * k, X + 9, 0); g.quadraticCurveTo(X * 0.8, 4.4 * z * k, tip * 0.4, 0); g.fill();
  for (const m of [-1, 1]) for (const [c, wd, al] of [["#a82a18", 6.4, 0.7], [RM.lit, 4, 1], ["#fffbe0", 1.5, 1]]) { g.strokeStyle = c; g.lineWidth = wd * k * (big ? 1.5 : 1) + 0.2; g.globalAlpha = A * al * min(1, k * 1.5); g.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16, b = -0.1 - u * 4.5, r = (3 + 11 * (1 - u)) * z * (0.6 + 0.5 * out(e)), x = X - 9 * z + cos(b) * r * 1.25 - 5 * u, y = m * (9.5 * z + sin(b) * r * 0.92); g[i ? "lineTo" : "moveTo"](x, y); } g.stroke(); }
  g.restore(); g.globalAlpha = A;
}
/* 还一矛：羊头跟着矛冲出去。p 走到哪（0～1） */
export function hornCounter(g, h, w, tip, p, pow) { const e = 1 - seg(p, 0.55, 1), s = 0.62 + 0.5 * pow; butt(g, h[0] + cos(w) * (tip + 4 + 34 * out(p)), h[1] + sin(w) * (tip + 4 + 34 * out(p)) + 4, w, s, min(1, p * 8) * e * 0.96); }
/* 盾撞：羊头从门板里探出来一顶。(x, y) 门板，p 走到哪 */
export function hornBash(g, x, y, p) { const push = p < 0.3 ? out(p / 0.3) : 1 - 0.25 * seg(p, 0.3, 1); butt(g, x + 14 + 32 * push, y - 2, 0, 0.7, min(1, p * 9) * (1 - seg(p, 0.6, 1))); for (const d of [0, 0.2]) { const u = clamp((p - 0.12 - d) / 0.7, 0, 1); if (u > 0) ringOut(g, x + 22 + 26 * u, y, 14 + 28 * out(u), 4 * (1 - u), 1 - u, d ? "#fff3c4" : RM.lit, 0.4); } }
