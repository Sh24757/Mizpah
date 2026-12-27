/* 冬天皮肤「糖霜」的整套特效（2026-12-28，站长：「感觉就像一个换色皮，特效没有吗？」）。只管画，不改判定。
   叫它们的地方：xiling.js（瞬移、大招、笑、瞄准、插着的拐杖、打中），strikes.js（挥杖），winter-looks.js（身边的雪）。k 都是过了几成（0～1）。 */
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = (k) => 1 - (1 - k) * (1 - k), rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const RED = "#d8393c", CREAM = "#fffaf2", GREEN = "#2f7a4c", ICE = "#bfe9ff";
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
/* 六个角的雪花 */
export function flake(g, x, y, r, rot = 0, a = 1, col = "#f2fbff", w = r * 0.14) {
  if (r < 0.5 || a <= 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.strokeStyle = col; g.lineWidth = Math.max(0.8, w); g.lineCap = "round"; g.beginPath();
  for (let i = 0; i < 6; i++) { const c = cos(i * TAU / 6), s = sin(i * TAU / 6), at = (u, v) => [c * u - s * v, s * u + c * v]; g.moveTo(0, 0); g.lineTo(...at(r, 0)); if (r > 5) for (const [u, l] of [[0.45, 0.3], [0.72, 0.2]]) { g.moveTo(...at(r * (u + l * 0.8), r * l)); g.lineTo(...at(r * u, 0)); g.lineTo(...at(r * (u + l * 0.8), -r * l)); } } g.stroke(); g.restore();
}
/* 礼物盒、硬糖 */
export function gift(g, x, y, s, rot, a, i) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); const [c, r] = [[RED, "#ffe08a"], [GREEN, CREAM], ["#5aa6cf", RED]][i % 3]; g.fillStyle = "#3a1626"; g.fillRect(-s - 1.2, -s - 1.2, s * 2 + 2.4, s * 2 + 2.4); g.fillStyle = c; g.fillRect(-s, -s, s * 2, s * 2); g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(-s, -s, s * 0.6, s * 2); g.fillStyle = r; g.fillRect(-s * 0.24, -s, s * 0.48, s * 2); g.fillRect(-s, -s * 0.24, s * 2, s * 0.48); for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * s * 0.42, -s * 1.22, s * 0.46, s * 0.27, m * 0.5, 0, TAU); g.fill(); } g.restore(); }
export function sweet(g, x, y, r, rot, a, i) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.fillStyle = "#fff"; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(m * r * 0.8, 0); g.lineTo(m * r * 1.9, -r * 0.7); g.lineTo(m * r * 1.9, r * 0.7); g.fill(); } dot(g, CREAM, 0, 0, r); g.fillStyle = i % 2 ? GREEN : RED; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, q * TAU / 4, q * TAU / 4 + 0.8); g.fill(); } g.restore(); }

/* 铃铛打中：一朵冰花撑开、碎冰和硬糖溅出去 */
export function popFx(g, x, y, k, big = 1, seed = 0) {
  if (k >= 1) return; const e = 1 - k, q = out(k); g.save(); g.lineCap = "round"; flake(g, x, y, (12 + 24 * q) * big, seed + k * 0.8, Math.min(1, e * 1.7), "#ffffff", 3.4 * e * big + 0.8); g.globalAlpha *= e; g.strokeStyle = ICE; g.lineWidth = 4 * e; g.beginPath(); g.arc(x, y, (8 + 30 * q) * big, 0, TAU); g.stroke();
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + seed, d = (14 + 38 * rnd(i, seed)) * q * big, X = x + cos(a) * d, Y = y + sin(a) * d + 26 * k * k; if (i % 3 === 0) sweet(g, X, Y, 4 * big, a + k * 8, 1, i); else { g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = i % 2 ? "#ffffff" : ICE; g.beginPath(); g.moveTo(8 * e + 3, 0); g.lineTo(0, 2.6); g.lineTo(-4, 0); g.lineTo(0, -2.6); g.fill(); g.restore(); } } g.restore();
}
/* 瞬移：红白条的糖带子甩过去，两头各炸一朵大雪花 */
export function blinkFx(g, b) {
  const k = clamp(b.t / b.T, 0, 1), e = 1 - k, dx = b.x1 - b.x0, dy = b.y1 - b.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, N = Math.max(6, Math.round(l / 14)), from = clamp(k * 1.25 - 0.25, 0, 1), W = 15 * Math.sqrt(e);
  g.save(); g.lineCap = "round"; const at = (t) => { const w = sin(t * Math.PI * 3 + k * 5) * 11 * sin(t * Math.PI); return [b.x0 + dx * t + nx * w, b.y0 - 46 + dy * t + ny * w]; };
  for (let i = 0; i < N; i++) { const t0 = from + (1 - from) * i / N, t1 = from + (1 - from) * (i + 1) / N, p = at(t0), q = at(t1), w0 = W * (0.25 + 0.75 * t0), w1 = W * (0.25 + 0.75 * t1), s = 6; g.globalAlpha = Math.min(1, e * 1.8); g.fillStyle = i % 2 ? RED : CREAM; g.beginPath(); g.moveTo(p[0] + nx * w0 / 2 + dx / l * s, p[1] + ny * w0 / 2 + dy / l * s); g.lineTo(q[0] + nx * w1 / 2 + dx / l * s, q[1] + ny * w1 / 2 + dy / l * s); g.lineTo(q[0] - nx * w1 / 2, q[1] - ny * w1 / 2); g.lineTo(p[0] - nx * w0 / 2, p[1] - ny * w0 / 2); g.fill(); }
  for (let i = 0; i < 16; i++) { const p = at(rnd(i, 2)), d = (rnd(i, 5) - 0.5) * 60; dot(g, i % 3 ? "#ffffff" : ICE, p[0] + nx * d * out(k), p[1] + ny * d * out(k) + 22 * k * k, (1.4 + 2.4 * rnd(i, 7)) * e); }
  g.globalAlpha = 1; flake(g, b.x0, b.y0 - 46, 14 + 26 * out(k), k * 1.6, e, ICE, 3 * e + 0.6); flake(g, b.x1, b.y1 - 46, 20 + 42 * out(k), -k * 1.4, Math.min(1, e * 1.5), "#ffffff", 4.4 * e + 0.6); g.restore();
}
/* 大招落地：一整朵大雪花铺满圈，礼物和硬糖往外蹦，边上还是一圈「哈」 */
export function burstFx(g, x, y, R, k) {
  const e = 1 - k, q = out(k), r = R * (0.25 + 0.75 * q); g.save(); g.save(); g.globalAlpha *= e; const c = g.createRadialGradient(x, y, r * 0.2, x, y, r); c.addColorStop(0, "rgba(255,255,255,0.32)"); c.addColorStop(0.75, "rgba(150,214,255,0.32)"); c.addColorStop(1, "rgba(240,251,255,0.95)"); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
  flake(g, x, y, r * 0.96, k * 0.5, Math.min(1, e * 1.4), "#ffffff", 7 * e + 1); flake(g, x, y, r * 0.55, -k * 0.9, e, ICE, 4 * e + 1);
  { const n = 28; g.lineWidth = 9 * e + 1; g.globalAlpha = Math.min(1, e * 1.3); for (let i = 0; i < n; i++) { g.strokeStyle = i % 2 ? RED : CREAM; g.beginPath(); g.arc(x, y, r, i * TAU / n + k * 0.8, (i + 1) * TAU / n + k * 0.8); g.stroke(); } g.globalAlpha = 1; }
  if (R > 100) { for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + 0.2, d = R * (0.4 + 0.75 * rnd(i, 3)) * q, X = x + cos(a) * d, Y = y + sin(a) * d - 60 * sin(Math.PI * k) + 30 * k, al = Math.min(1, e * 2.2); if (i % 2) sweet(g, X, Y, 7, a + k * 9, al, i); else gift(g, X, Y, 8, a + k * 5, al, i / 2); }
    g.globalAlpha = Math.min(1, e * 1.5); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 22px 'Songti SC','Noto Serif SC',serif"; g.lineWidth = 5; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + k * 0.6, X = x + cos(a) * r * 0.76, Y = y + sin(a) * r * 0.76; g.strokeStyle = i % 2 ? GREEN : "#a8262f"; g.fillStyle = "#ffffff"; g.strokeText("哈", X, Y); g.fillText("哈", X, Y); } }
  g.restore();
}
/* 笑个不停的人：头上扣一顶小毛线帽，旁边飘雪 */
export function hatFx(g, x, y, an, k, big = 1) {
  g.save(); g.globalAlpha *= clamp(k, 0, 1); g.translate(x, y + 9 * big); g.rotate(sin(an * 14) * 0.12); g.scale(big, big); g.fillStyle = "#8f2b38"; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(-11, -18, 4, -20); g.quadraticCurveTo(-8, -23, -17, -12); g.lineTo(-13, 0); g.fill(); g.fillStyle = "#c23f3f"; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-10, -19, 3, -20); g.quadraticCurveTo(13, -16, 13, 0); g.fill(); dot(g, "#fff", -17, -11, 4); for (let i = 0; i < 7; i++) dot(g, "#fff8ec", -12 + i * 4, 0.6, 3); g.restore();
}
/* 瞄准：能到的范围是一圈雪点，落点的圈是红白条，里面一朵慢慢转的雪花 */
export function aimFx(g, ax, ay, x, y, r, R, an) {
  g.save(); for (let i = 0; i < 48; i++) { const a = i * TAU / 48 + an * 0.08; dot(g, "rgba(214,241,255,0.55)", ax + cos(a) * R, ay - 46 + sin(a) * R, i % 4 ? 1.6 : 3); } const l = Math.hypot(x - ax, y - ay) || 1; for (let d = (an * 50) % 20; d < l; d += 20) dot(g, "#ffffff", ax + (x - ax) * d / l, ay - 46 + (y - ay) * d / l, 2.6);
  g.fillStyle = "rgba(170,222,255,0.16)"; g.beginPath(); g.arc(x, y - 46, r, 0, TAU); g.fill(); flake(g, x, y - 46, r * 0.9, an * 0.35, 0.3, "#e8f8ff", 4); g.lineWidth = 5; for (let i = 0; i < 36; i++) { g.strokeStyle = i % 2 ? RED : CREAM; g.beginPath(); g.arc(x, y - 46, r, i * TAU / 36 + an * 0.4, (i + 1) * TAU / 36 + an * 0.4); g.stroke(); } g.restore();
}
/* 插着的糖拐杖脚下：一小堆雪，上面一直飘雪 */
export function moundFx(g, an) {
  g.save(); g.globalAlpha *= 0.95; for (const [x, w, h, c] of [[-9, 13, 6, "#d5e8f4"], [10, 12, 5, "#d5e8f4"], [0, 17, 8.4, "#f7fcff"]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, 1.5, w, h, 0, Math.PI, TAU); g.fill(); } for (let i = 0; i < 8; i++) { const p = (an * 0.45 + rnd(i, 4)) % 1; dot(g, `rgba(255,255,255,${(0.9 * sin(Math.PI * p)).toFixed(2)})`, (rnd(i, 1) - 0.5) * 56 + sin(an * 2 + i) * 4, -78 + 78 * p, 1.2 + 1.3 * rnd(i, 6)); } g.restore();
}
/* 人身边一直飘的雪；跑起来脚后面踢起雪花 */
export function driftFx(g, an, run) {
  g.save(); for (let i = 0; i < 9; i++) { const p = (an * (0.24 + 0.1 * rnd(i, 3)) + rnd(i, 1)) % 1, a = 0.85 * sin(Math.PI * p), x = (rnd(i, 2) - 0.5) * 74 + sin(an * 1.6 + i * 2) * 6 - run * 26 * p, y = -106 + 104 * p; if (i % 3) dot(g, `rgba(240,250,255,${a.toFixed(2)})`, x, y, 1 + rnd(i, 5)); else flake(g, x, y, 4.4, an + i, a, "#e6f7ff", 1); }
  if (run > 0.3) for (let i = 0; i < 7; i++) { const p = (an * 2.6 + i / 7) % 1; dot(g, `rgba(255,255,255,${(0.9 * (1 - p) * run).toFixed(2)})`, -6 - 34 * p, -2 - 15 * sin(Math.PI * p) * rnd(i, 8), 3.4 * (1 - p) + 0.8); } g.restore();
}
/* 挥杖：O、I 是刀光外边、里边的点，一段红一段白，外沿撒雪 */
export function ribbonFx(g, O, I, a) {
  const n = Math.min(O.length, I.length) - 1; g.save(); for (let i = 0; i < n; i++) { const j = Math.max(0, i - 1); g.globalAlpha = a * (0.25 + 0.75 * i / n); g.fillStyle = Math.floor(i / 2) % 2 ? RED : CREAM; g.beginPath(); g.moveTo(O[i][0], O[i][1]); g.lineTo(O[i + 1][0], O[i + 1][1]); g.lineTo(I[i][0], I[i][1]); g.lineTo(I[j][0], I[j][1]); g.fill(); } g.globalAlpha = a; for (let i = 0; i <= n; i += 2) { const p = O[i]; if (i % 6) dot(g, "#ffffff", p[0] + (rnd(i, 1) - 0.5) * 12, p[1] + (rnd(i, 2) - 0.5) * 12, 1 + 1.8 * rnd(i, 3)); else flake(g, p[0], p[1], 7, i, 1, "#e8f8ff", 1.4); } g.restore();
}
