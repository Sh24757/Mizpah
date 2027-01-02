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

/* ==================== 被动百衲衣（站长：「喜灵的百衲衣特效也可以加」） ====================
   背上那只百衲布的礼物袋自己跳起来把喜灵装走：从脚往上一套、扎紧口、翻着跟头飞过去、落地噗地张开，把人连同礼物糖果一起吐出来，袋子再缩回背上。
   一路挂起一串小彩灯；原来站的地方留下一个礼物盒替喜灵挨打，盖子一掀，弹出一颗笑着的铃铛。
   时间（秒）：0～IN 套上，IN～OUT 飞，OUT～0.46 吐出来；剩下的东西到 SACK_T 才收干净。IN、OUT 跟 xiling.js 的 WRAP_IN 对得上：判定、人什么时候看得见都没变 */
export const SACK_T = 1.05;
const IN = 0.1, OUT = 0.2, POP = 0.25, BACK = 0.46, smooth = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const sackAway = (w) => !!w && w.t < BACK; /* 袋子正忙着：背上那只先不画 */
export const sackHop = (w) => (w && w.t >= POP && w.t < 0.43 ? 26 * sin(Math.PI * (w.t - POP) / 0.18) : 0); /* 从袋子里弹出来：人跳高多少（只是画面） */
export const RAGW = ["#b8393b", "#f3e6cd", "#3f7a5c", "#d9a441", "#7fb0cc", "#8f2b38", "#e8d3b0", "#2f5f52"]; /* 百衲衣还是百衲衣，布换成冬天的颜色：红、松绿、米白、雪蓝 */
const keep = (make) => { let c; return () => c || (c = make()); };
const sheet = (w, h, z, draw) => { const c = document.createElement("canvas"); c.width = w * z; c.height = h * z; const g = c.getContext("2d"); g.scale(z, z); draw(g); return c; };
export const quilt = keep(() => sheet(116, 136, 2, (g) => { /* 一块冬天配色的百衲布，边上有针脚 */
  const z = 17, X = (r, c) => c * z + (r % 2) * z * 0.5; for (let r = 0; r < 8; r++) for (let c = -1; c < 8; c++) { g.fillStyle = RAGW[(r * 3 + c * 2 + 16 + (r % 3)) % 8]; g.fillRect(X(r, c), r * z, z + 0.4, z + 0.4); }
  g.strokeStyle = "rgba(255,248,232,0.92)"; g.lineWidth = 1.5; g.setLineDash([3.4, 3]); g.beginPath(); for (let r = 1; r < 8; r++) { g.moveTo(0, r * z); g.lineTo(116, r * z); } for (let r = 0; r < 8; r++) for (let c = 0; c < 7; c++) { g.moveTo(X(r, c), r * z); g.lineTo(X(r, c), r * z + z); } g.stroke();
}));
const glowPic = keep(() => sheet(64, 64, 1, (g) => { const c = g.createRadialGradient(32, 32, 0, 32, 32, 32); c.addColorStop(0, "rgba(255,250,224,1)"); c.addColorStop(0.35, "rgba(255,222,140,0.6)"); c.addColorStop(1, "rgba(255,200,90,0)"); g.fillStyle = c; g.fillRect(0, 0, 64, 64); }));
/* 大袋子。脚底在 (0,0)，h 袋口多高，m 袋口半边多宽，W 肚子半边多宽；tie 扎着绳 */
export function bigSack(g, h, m, W, tie) {
  const d = new Path2D(), dip = tie ? 0 : m * 0.34; d.moveTo(-m, -h); d.bezierCurveTo(-m - W * 0.2, -h * 0.84, -W, -h * 0.66, -W, -h * 0.34); d.bezierCurveTo(-W, -h * 0.04, -W * 0.6, 2, 0, 2); d.bezierCurveTo(W * 0.6, 2, W, -h * 0.04, W, -h * 0.34); d.bezierCurveTo(W, -h * 0.66, m + W * 0.2, -h * 0.84, m, -h); d.quadraticCurveTo(0, -h + dip * 2, -m, -h);
  g.lineJoin = "round"; g.strokeStyle = "#4a1a28"; g.lineWidth = 4; g.stroke(d); g.save(); g.clip(d); g.drawImage(quilt(), -58, -128, 116, 136); g.fillStyle = "rgba(24,8,24,0.26)"; g.beginPath(); g.ellipse(W * 0.5, -h * 0.4, W * 1.25, h * 0.75, 0, 0, TAU); g.rect(-W * 2, -h - 20, W * 4, h + 40); g.fill("evenodd"); g.fillStyle = "rgba(255,255,255,0.17)"; g.beginPath(); g.ellipse(W * 0.34, -h * 0.5, W * 0.24, h * 0.2, -0.3, 0, TAU); g.fill();
  if (tie) { g.strokeStyle = "rgba(40,10,24,0.5)"; g.lineWidth = 2.4; g.beginPath(); for (const x of [-1, -0.35, 0.35, 1]) { g.moveTo(x * m * 0.7, -h + 1); g.quadraticCurveTo(x * m * 1.4, -h * 0.84, x * W * 0.62, -h * 0.7); } g.stroke(); } g.restore();
  if (!tie) { for (const [c, dy, k] of [["#ddd0c4", 1.6, 1.1], ["#fff8ec", 0, 1]]) for (let i = 0; i <= 8; i++) { const u = i / 8; dot(g, c, -m + 2 * m * u, -h + 4 * dip * u * (1 - u) + dy, 5.2 * k); } return; } /* 张着口：一圈毛边 */
  g.fillStyle = RAGW[0]; g.beginPath(); g.moveTo(-m, -h + 2); g.quadraticCurveTo(-m - 11, -h - 9, -m - 8, -h - 16); g.quadraticCurveTo(-6, -h - 10, -1, -h - 17); g.quadraticCurveTo(5, -h - 10, m + 7, -h - 16); g.quadraticCurveTo(m + 12, -h - 8, m, -h + 2); g.fill(); g.strokeStyle = "#ddd0c4"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-m - 8, -h - 16); g.quadraticCurveTo(-6, -h - 10, -1, -h - 17); g.quadraticCurveTo(5, -h - 10, m + 7, -h - 16); g.stroke();
  g.lineCap = "round"; for (const [c, w] of [["#8a5a14", 7], ["#f0c95a", 4.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-m - 2, -h + 2); g.lineTo(m + 2, -h + 2); g.stroke(); } g.strokeStyle = "#f0c95a"; g.lineWidth = 3; g.beginPath(); g.moveTo(m - 1, -h + 3); g.quadraticCurveTo(m + 10, -h + 9, m + 6, -h + 19); g.stroke(); dot(g, "#8a5a14", m + 6, -h + 21, 4.6); dot(g, "#ffcf4d", m + 6, -h + 20.6, 3.8);
}
/* 小糖拐杖 */
function hook(g, x, y, s, rot, a) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineCap = "round"; const d = new Path2D("M0 9L0 -5A4 4 0 0 1 8 -5L8 -3"); for (const [c, w, l] of [["#7d2430", 6, []], [CREAM, 4.2, []], [RED, 4.2, [2.6, 3.4]]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(l); if (l.length) g.lineCap = "butt"; g.stroke(d); } g.restore(); }
/* 从 (0,0) 抛出去、落地弹一下的东西现在在哪：fl 地面离出发点多低（没有地面 = Infinity） */
function toss(vx, vy, q, fl) { const G = 2100, h = vy * q + G * q * q / 2; if (h < fl) return [vx * q, h, q]; const tl = (-vy + Math.sqrt(vy * vy + 2 * G * fl)) / G, r = q - tl, up = (vy + G * tl) * 0.36, y = -up * r + G * r * r / 2; return y < 0 ? [vx * (tl + r * 0.45), fl + y, q] : [vx * (tl + 2 * up / G * 0.45), fl, tl + 2 * up / G]; }
const BULB = [["#ff5a4f", "255,90,79"], ["#ffd35a", "255,211,90"], ["#5fd08a", "95,208,138"], ["#8fdcff", "143,220,255"]];

/* w：{ x0, y0 原来在哪, x1, y1 落在哪, a0, a1 那时候是不是在半空, xp, yp 张开袋子时人在哪, t }；me：人现在在哪、朝哪；orb：画铃铛的（xiling.js 的 drawOrb） */
export const sackStep = (w, x, y) => { if (w.t <= POP) { w.xp = x; w.yp = y; } }; /* 每帧叫一次：记下张开袋子时人在哪 */
export function sackFx(g, w, me, orb) {
  const t = w.t, dx = w.x1 - w.x0, dy = w.y1 - w.y0, way = Math.sign(dx || 1), k = smooth(seg(t, IN, OUT)); if (t >= SACK_T) return; g.save(); g.lineCap = "round";
  /* 一路挂起来的小彩灯：袋子飞到哪亮到哪，过一会儿一颗一颗掉下来 */
  if (t > IN) {
    const n = clamp(Math.round(Math.hypot(dx, dy) / 17), 5, 15), at = (i) => { const u = i / n, f = Math.max(0, t - 0.5 - i * 0.016), s = sin(u * Math.PI * Math.max(2, Math.round(n / 4))); return [w.x0 + dx * u, w.y0 - 66 + dy * u + 11 * s * s + 420 * f * f, 1 - seg(t, 0.62 + i * 0.016, 0.84 + i * 0.014)]; };
    g.strokeStyle = "#2f5f45"; g.lineWidth = 2; g.globalAlpha = 1 - seg(t, 0.5, 0.62); if (g.globalAlpha > 0) { g.beginPath(); for (let i = 0; i <= n && i / n <= k + 0.001; i++) { const p = at(i); g[i ? "lineTo" : "moveTo"](p[0], p[1]); } g.stroke(); }
    for (let i = 0; i <= n && i / n <= k + 0.001; i++) { const [x, y, a] = at(i), c = BULB[i % 4], on = 0.72 + 0.28 * sin(t * 34 + i * 2.1); if (a <= 0) continue; g.globalAlpha = a; dot(g, `rgba(${c[1]},${(0.2 * on).toFixed(2)})`, x, y + 4, 13); dot(g, `rgba(${c[1]},${(0.4 * on).toFixed(2)})`, x, y + 4, 7.6); dot(g, c[0], x, y + 4.4, 4); dot(g, "#ffffff", x - 1.2, y + 3, 1.4); }
  }
  /* 留下来替喜灵挨打的礼物盒 */
  if (t > IN * 0.8) {
    const q = t - IN * 0.8, sink = w.a0 ? 70 * q : 0, dr = Math.min(1, q / 0.07), a = 1 - seg(t, 0.88, 1.02), op = t - 0.34, x = w.x0, y = w.y0 + sink - 30 * (1 - dr * dr), s = 16, sq = 1 - 0.2 * sin(Math.PI * seg(q, 0.07, 0.15)), sh = op < 0 ? sin(t * 62) * 0.09 * seg(q, 0.09, 0.12) : 0;
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(sh); g.scale(2 - sq, sq);
    if (op > 0) { /* 盖子掀飞，弹簧顶着一颗笑着的铃铛 */
      const L = 50 * (1 - Math.exp(-9 * op) * cos(25 * op)), sway = 0.42 * sin(13 * op) * Math.exp(-2.6 * op), hx = Math.sin(sway) * L, hy = -s * 2 - cos(sway) * L; g.strokeStyle = "#8a93a8"; g.lineWidth = 3.4; g.lineJoin = "round"; g.beginPath(); g.moveTo(0, -s * 1.7); for (let i = 1; i < 9; i++) g.lineTo(hx * i / 9 + (i % 2 ? 7 : -7), -s * 1.7 + (hy + s * 1.7) * i / 9); g.lineTo(hx, hy + 6); g.stroke(); orb(g, hx, hy - 4, 15, sway * 1.6, "winter");
      g.save(); g.translate(-way * 90 * op, -s * 2 - 250 * op + 460 * op * op); g.rotate(-way * 9 * op); g.fillStyle = "#3a1626"; g.fillRect(-s - 3.4, -5, s * 2 + 6.8, 10); g.fillStyle = RED; g.fillRect(-s - 2, -3.6, s * 2 + 4, 7.2); g.fillStyle = "#ffe08a"; g.fillRect(-4, -3.6, 8, 7.2); for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 6.4, -8, 7, 4, m * 0.5, 0, TAU); g.fill(); } g.restore();
      const e = 1 - seg(op, 0, 0.34); if (e > 0) { for (let i = 0; i < 8; i++) { const v = i * TAU / 8 + 0.2, r = 20 + 46 * out(1 - e); if (i % 2) flake(g, cos(v) * r, -s * 2 + sin(v) * r * 0.8, 7 * e + 2, i + op * 5, e, "#ffffff", 1.6); else dot(g, BULB[i / 2 % 4][0], cos(v) * r, -s * 2 + sin(v) * r * 0.8, 3.4 * e + 0.6); } }
      const h = seg(op, 0.03, 0.12), f = 1 - seg(op, 0.38, 0.56); if (f > 0) { g.globalAlpha = a * f; g.textAlign = "center"; g.font = "bold 21px 'Songti SC','Noto Serif SC',serif"; g.lineWidth = 4.4; g.strokeStyle = "#a8262f"; g.fillStyle = "#ffffff"; g.save(); g.translate(26 + hx * 0.6, hy - 14 - 16 * op); g.rotate(0.16); g.scale(0.4 + 0.6 * h, 0.4 + 0.6 * h); g.strokeText("哈", 0, 0); g.fillText("哈", 0, 0); g.restore(); g.globalAlpha = a; }
    }
    g.fillStyle = "#3a1626"; g.fillRect(-s - 1.6, -s * 2 - 1.6, s * 2 + 3.2, s * 2 + 3.2); g.fillStyle = GREEN; g.fillRect(-s, -s * 2, s * 2, s * 2); g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(-s, -s * 2, s * 0.6, s * 2); g.fillStyle = "#ffe08a"; g.fillRect(-4, -s * 2, 8, s * 2); if (op <= 0) { g.fillStyle = "#3a1626"; g.fillRect(-s - 3.4, -s * 2 - 6, s * 2 + 6.8, 10); g.fillStyle = RED; g.fillRect(-s - 2, -s * 2 - 4.6, s * 2 + 4, 7.2); g.fillStyle = "#ffe08a"; g.fillRect(-4, -s * 2 - 4.6, 8, 7.2); for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 6.4, -s * 2 - 9, 7, 4, m * 0.5, 0, TAU); g.fill(); } }
    g.restore();
    if (!w.a0 && q < 0.3) for (let i = 0; i < 8; i++) { const m = i % 2 ? 1 : -1, u = out(q / 0.3); dot(g, `rgba(255,255,255,${(0.75 * (1 - q / 0.3)).toFixed(2)})`, w.x0 + m * (14 + (18 + 24 * rnd(i, 2)) * u), w.y0 - 3 - 12 * rnd(i, 4) * u, 5 * (1 - u * 0.5)); }
  }
  /* 袋子 */
  if (t < IN) { const a = smooth(seg(t, 0, 0.072)), c = seg(t, 0.072, IN); g.save(); g.translate(w.x0 - me.face * 16 * (1 - a), w.y0 + 3); g.scale(1 + 0.05 * sin(c * Math.PI), 1); bigSack(g, 14 + 94 * a - 6 * c, lerp(34, 8, c), 30 + 13 * a, c > 0.6); g.restore(); }
  else if (t < OUT) { const v = sin(Math.PI * k), z = 1 - 0.32 * v, an = Math.atan2(dy, dx || way) * 0; g.save(); g.translate(w.x0 + dx * k, w.y0 + dy * k - 50 - 34 * v); g.rotate(way * TAU * k + an); g.scale(z * (1 - 0.1 * v), z * (1 + 0.12 * v)); g.translate(0, 50); bigSack(g, 102, 8, 43, true); g.restore(); for (let i = 0; i < 7; i++) { const u = k - 0.05 * i - 0.05; if (u > 0) dot(g, `rgba(255,255,255,${(0.7 - 0.09 * i).toFixed(2)})`, w.x0 + dx * u + (rnd(i, 3) - 0.5) * 26, w.y0 + dy * u - 50 - 34 * sin(Math.PI * u) + (rnd(i, 5) - 0.5) * 40, 4.6 - 0.4 * i); } }
  else if (t < BACK) {
    const u = seg(t, OUT, POP), o = seg(t, POP, 0.29), d = smooth(seg(t, 0.29, 0.385)), b = smooth(seg(t, 0.385, BACK)); g.save(); g.translate(me.x, me.y + 3);
    if (u < 1) { const q = sin(Math.PI * u); g.scale(1 + 0.24 * q, 1 - 0.28 * q); bigSack(g, 102, 8, 43, true); }
    else if (b <= 0) { bigSack(g, lerp(lerp(102, 114, o), 13, d), lerp(lerp(8, 33, o), 44, d), lerp(43, 48, d), false); }
    else { g.translate(-me.face * 27 * b, -34 * b - 16 * sin(Math.PI * b)); g.scale(1, 1); bigSack(g, lerp(13, 46, b), lerp(44, 5, b), lerp(48, 23, b), b > 0.7); } g.restore();
  }
  /* 落地扬起的雪、袋口的光、蹦出来的礼物和糖 */
  if (t > OUT) {
    const q = seg(t, OUT, 0.52), e = 1 - q; if (e > 0) for (let i = 0; i < 16; i++) { const m = i % 2 ? 1 : -1, r = (26 + 52 * rnd(i, 1)) * out(q); dot(g, `rgba(${i % 3 ? "255,255,255" : "205,233,250"},${(0.85 * e).toFixed(2)})`, w.x1 + m * (12 + r), w.y1 - 3 - (w.a1 ? (rnd(i, 6) - 0.5) * 44 : 20 * rnd(i, 2) * sin(Math.PI * Math.min(1, q * 1.2))), (3 + 5.4 * rnd(i, 3)) * (0.4 + 0.6 * e)); }
    const l = seg(t, POP, 0.46), xp = w.xp ?? w.x1, y0 = (w.yp ?? w.y1) - 104; /* 袋口在哪：张开那一刻人到了哪（可能还在往下掉、还在跑） */ if (t > POP && l < 1) { const r = 34 + 74 * out(l); g.globalAlpha = 1 - l; g.drawImage(glowPic(), xp - r, y0 - r, r * 2, r * 2); g.strokeStyle = "#fff3c4"; g.lineWidth = 4 * (1 - l) + 0.5; g.beginPath(); for (let i = 0; i < 9; i++) { const v = Math.PI + (i + 0.5) * Math.PI / 9; g.moveTo(xp + cos(v) * r * 0.42, y0 + sin(v) * r * 0.42); g.lineTo(xp + cos(v) * r * 0.86, y0 + sin(v) * r * 0.86); } g.stroke(); g.globalAlpha = 1; }
    if (t > POP) for (let i = 0; i < 17; i++) { const p = t - POP - 0.004 * i, a = 1 - seg(t, 0.86 + 0.08 * rnd(i, 9), 1.04); if (p <= 0 || a <= 0) continue; const v = -Math.PI / 2 + (i / 16 - 0.5) * 2.5, sp = 330 + 210 * rnd(i, 4), [x, y, tr] = toss(cos(v) * sp, sin(v) * sp, p, w.a1 ? Infinity : 104 - 7), X = xp + x, Y = y0 + y, ro = v + (i % 2 ? 9 : -9) * tr; if (i % 5 === 0) gift(g, X, Y, 7.4, ro * 0.6, a, i / 5); else if (i % 5 === 2) hook(g, X, Y, 0.92, ro, a); else if (i % 5 === 4) flake(g, X, Y, 8, ro, a, "#ffffff", 2); else sweet(g, X, Y, 5.4, ro, a, i); }
    if (t > POP && t < 0.6) { const p = t - POP, a = 1 - seg(t, 0.45, 0.6); g.save(); g.globalAlpha = a; g.translate(xp - me.face * 120 * p, y0 - 210 * p + 560 * p * p); g.rotate(-me.face * 14 * p); g.strokeStyle = "#8a5a14"; g.lineWidth = 5; const c = new Path2D("M-13 0Q-5 -9 0 0Q5 9 13 0"); g.stroke(c); g.strokeStyle = "#f0c95a"; g.lineWidth = 3; g.stroke(c); g.restore(); } /* 崩飞的绳子 */
  }
  g.restore();
}
