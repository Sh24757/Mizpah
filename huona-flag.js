/* 霍纳的旗（2026-12-30）。他被改封到东北海边最远最穷的地方，旗是拿旧船帆拼的：帆布底、两道蓝边、五道刻痕。
   刻痕跟洛因给他的那块刻木一样：赢一次刻一道，几道亮着，旗上就红几道。背在背上、插在地上、经典 / 平滑 / 像素都用这一份，改一处全跟着变。 */
const PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
export const FLAG = { cloth: "#ddd4bd", edge: "#3a5878", dark: "#b3a88f", on: "#cf4a31", off: "#bdb199", wood: "#8a6846", iron: "#a6aeb9" };

const curve = (g, P) => { for (let i = 1; i < P.length - 1; i++) { const e = i === P.length - 2 ? P[i + 1] : mix(P[i], P[i + 1], 0.5); g.quadraticCurveTo(P[i][0], P[i][1], e[0], e[1]); } };
/* 旗布。p、q：绑在杆上的上角、下角；ang 往哪飘（弧度，PI = 身后）；len 多长；an 时间；run 0~1 跑多快；n 红几道；flat 经典（平涂）；px 像素：细的不画，刻痕用它一格一格点（传进来 (x, y, 颜色, 底色) => 点一格宽三格高） */
export function drawFlag(g, { p, q, ang = PI, len = 36, an = 0, run = 0, n = 5, px = false, flat = false, pal = FLAG }) {
  const N = 7, f = 2.6 + run * 7, h0 = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2, L = [p], R = [q], S = [0]; let c = mix(p, q, 0.5), u = [Math.cos(ang), Math.sin(ang)];
  for (let i = 1; i <= N; i++) {
    const k = i / N, ph = an * f - i * 1.05, t = ang + (0.2 - run * 0.24) * k + Math.sin(ph) * (0.16 + run * 0.1) * (0.35 + k * 0.65), h = lerp(h0, h0 * 0.94, k);
    u = [Math.cos(t), Math.sin(t)]; c = [c[0] + u[0] * len / N, c[1] + u[1] * len / N]; const s = p[1] <= q[1] ? 1 : -1, nx = u[1] * s, ny = -u[0] * s, d = nx * (p[0] - q[0]) + ny * (p[1] - q[1]) >= 0 ? 1 : -1;
    L.push([c[0] + nx * d * h, c[1] + ny * d * h]); R.push([c[0] - nx * d * h, c[1] - ny * d * h]); S.push(Math.cos(ph));
  }
  const at = (k, v) => { const x = Math.min(N - 1e-6, Math.max(0, k * N)), i = Math.floor(x); return mix(mix(L[i], R[i], v), mix(L[i + 1], R[i + 1], v), x - i); };
  const tatter = (v0, v1, m) => { for (let i = 1; i <= m; i++) { const a = at(1, lerp(v0, v1, (i - 0.5) / m)), b = at(1, lerp(v0, v1, i / m)), up = i % 2 ? 5.4 : 3.2; g.lineTo(a[0] - u[0] * up, a[1] - u[1] * up); g.lineTo(b[0] + u[0] * (i % 2 ? 1.6 : 0), b[1] + u[1] * (i % 2 ? 1.6 : 0)); } }; /* 飘着的那头磨破了 */
  const band = (v0, v1, m, col) => { const a = [], b = []; for (let i = 0; i <= N; i++) { a.push(mix(L[i], R[i], v0)); b.push(mix(L[i], R[i], v1)); } g.fillStyle = col; g.beginPath(); g.moveTo(a[0][0], a[0][1]); curve(g, a); tatter(v0, v1, m); g.lineTo(b[N][0], b[N][1]); curve(g, b.reverse()); g.closePath(); g.fill(); };
  band(0, 1, px ? 3 : 5, pal.cloth); band(0, 0.17, 1, pal.edge); band(0.83, 1, 1, pal.edge);
  if (!px && !flat) { /* 布的起伏、补上去的一块帆布和针脚 */
    for (let i = 0; i < N; i++) if (S[i + 1] < -0.15) { g.fillStyle = `rgba(24,18,44,${(0.07 - S[i + 1] * 0.13).toFixed(3)})`; g.beginPath(); g.moveTo(L[i][0], L[i][1]); g.lineTo(L[i + 1][0], L[i + 1][1]); g.lineTo(R[i + 1][0], R[i + 1][1]); g.lineTo(R[i][0], R[i][1]); g.fill(); }
    const Q = [[0.66, 0.5], [0.88, 0.5], [0.88, 0.8], [0.66, 0.8]].map(([k, v]) => at(k, v)); g.fillStyle = pal.dark; g.beginPath(); Q.forEach((z, i) => i ? g.lineTo(z[0], z[1]) : g.moveTo(z[0], z[1])); g.closePath(); g.fill(); g.strokeStyle = "rgba(90,70,50,0.7)"; g.lineWidth = 0.8; g.setLineDash([1.6, 1.5]); g.stroke(); g.setLineDash([]);
  }
  if (typeof px === "function") { const a = at(0.18, 0.5), b = at(0.72, 0.5); for (let i = 0; i < 5; i++) { const z = mix(a, b, i / 4); px(z[0], z[1], i < n ? pal.on : pal.off, pal.cloth); } return; }
  g.lineCap = "round"; g.lineWidth = px ? 2.6 : 2.3; for (let i = 0; i < 5; i++) { const k = 0.17 + i * 0.125, a = at(k, 0.3), b = at(k + 0.035, 0.7); g.strokeStyle = i < n ? pal.on : pal.off; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } /* 五道刻痕 */
}
/* 旗杆：从 a（底）到 b（顶），顶上一个铁尖。tie：绑旗布的两处 */
export function drawPole(g, a, b, { px = false, w = 3, pal = FLAG } = {}) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t), at = (d, v) => [b[0] + c * d - s * v, b[1] + s * d + c * v];
  g.lineCap = "round"; g.strokeStyle = "#5d4530"; g.lineWidth = w + 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = pal.wood; g.lineWidth = w - 0.6; g.stroke();
  g.fillStyle = "#6b727d"; g.beginPath(); for (const [d, v] of [[-1, -3], [9.4, 0], [-1, 3]]) { const z = at(d, v); g.lineTo(z[0], z[1]); } g.closePath(); g.fill(); if (!px) { g.fillStyle = pal.iron; g.beginPath(); for (const [d, v] of [[-0.4, -2], [9, 0], [-0.4, 0.3]]) { const z = at(d, v); g.lineTo(z[0], z[1]); } g.closePath(); g.fill(); }
}
/* 拿在手里的旗：画在武器的坐标里（手在 (0,18)，杆往 +y 伸），插旗、横扫、举旗都用它。ang：布往哪飘（杆朝上的时候 +x 是身后） */
export function heldFlag(g, { an = 0, n = 5, ang = -0.3, run = 0.7, flat = false } = {}) {
  drawFlag(g, { p: [0, 70], q: [0, 45], ang, len: 38, an, run, n, flat }); drawPole(g, [0, -18], [0, 73]);
}
/* 插在地上的旗：(x, y) 是地面。grow 0~1 刚插下去时从歪到直，n 红几道 */
export function plantedFlag(g, x, y, { an = 0, n = 5, grow = 1, face = 1, px = false, flat = false, h = 88 } = {}) {
  g.save(); g.translate(x, y); g.scale(face, 1); g.rotate((1 - grow) * -0.5 + Math.sin(an * 2.2) * 0.012); const top = [0, -h];
  drawFlag(g, { p: [-1, -h + 3], q: [-1, -h + 29], ang: PI - 0.06, len: 42, an, run: 0.34, n, px, flat }); drawPole(g, [0, 2], top, { px, w: 3.6 });
  g.fillStyle = "#4d463f"; for (const [a, r] of [[-7, 3.6], [6, 4.2], [-1, 3]]) { g.beginPath(); g.ellipse(a, 0.6, r, r * 0.62, 0, PI, 0); g.fill(); } g.restore(); /* 底下压几块石头 */
}
