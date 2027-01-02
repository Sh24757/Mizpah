// 「平滑」「像素」两款皮肤的造型（2026-12-25）：骨架和动作还是 rig.js 的，人照人设各画各的，和经典造型（classic.js）是同一套设计。
// 以前这两款是同一个小人换颜色。这里只管样子：动作、判定、武器长短都不动。优化版、剧情里的人不走这里。
// 坐标：脚底 0，胯 -26，肩 -51，头心 (2,-67) 半径 11，朝右。三种画法：
//   back / skirt / off 用骨架坐标（A.T 把身体上的点、A.H 把头上的点换算过来）；torso / over / cap 跟着身体倾斜；head 跟着头转。
import { classicWeapon, palmOrb, sabreHip, poleAng, lantern } from "./classic.js?v=1798876846";
import { drawHelmet } from "./moves.js?v=1798876846";
import { holdFx } from "./holds.js?v=1798876846";
import { ximengHair, ximengEye, ear, xiancaiHair, xiancaiEye, hoodBack, hoodFront, ribbonBow, blush, lips, wisps, shade, locks, beard, longEar, hat, spiral, ximengBrow, oldBrow } from "./hair.js?v=1798876846";
import { drawFlag, drawPole } from "./huona-flag.js?v=1798876846";
import { drawSpear, bridgeMark } from "./beike-spear.js?v=1798876846";

const PI = Math.PI, D = PI / 2, HIP = -26, SHO = -51;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const mid = (p, q, k = 0.5) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const go = (p, a, l) => [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];

const cache = new Map();
const path = (d) => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
const fill = (g, c, d) => { g.fillStyle = c; g.fill(path(d)); };
const line = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(path(d)); };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const seg = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.stroke(); };
/* 同一个颜色的深浅：k<0 变深，k>0 变浅 */
const tones = new Map();
function tone(hex, k) {
  const key = hex + k; let r = tones.get(key); if (r) return r;
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const to = k < 0 ? [18, 12, 30] : [255, 250, 238], a = Math.abs(k), n = parseInt(hex.slice(1), 16);
  r = "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(lerp(v, to[i], a)).toString(16).padStart(2, "0")).join("");
  tones.set(key, r); return r;
}
const toneOf = tone, SHADE = "rgba(18,12,34,0.2)";
const fill2 = (g, c, P) => { g.fillStyle = c; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
/* 身体靠后的一边压暗，看着有厚度 */
const shaded = (g, c, d, x = -3) => { fill(g, c, d); g.save(); g.clip(path(d)); g.fillStyle = SHADE; g.beginPath(); g.moveTo(-40, -90); g.lineTo(x + 1, -90); g.quadraticCurveTo(x - 3, -40, x, 0); g.lineTo(-40, 0); g.fill(); g.restore(); };

/* 一排布边：从 p 到 q，u 是往外的方向 */
function hemTo(g, p, q, u, kind, n = 4) {
  if (kind === "flat") { const m = mid(p, q); g.quadraticCurveTo(m[0] + u[0] * 2, m[1] + u[1] * 2, q[0], q[1]); return; }
  for (let i = 0; i < n; i++) {
    const m = mid(p, q, (i + 0.5) / n), e = mid(p, q, (i + 1) / n), last = i === n - 1;
    if (kind === "line") g.lineTo(e[0], e[1]);
    else if (kind === "rag") { const up = i % 2 ? 8 : 5, dn = last ? 0 : i % 2 ? 0 : 3; g.lineTo(m[0] - u[0] * up, m[1] - u[1] * up); g.lineTo(e[0] + u[0] * dn, e[1] + u[1] * dn); }
    else { const k = kind === "leaf" ? 9 : 5; g.quadraticCurveTo(m[0] + u[0] * k, m[1] + u[1] * k, e[0], e[1]); }
  }
}
const through = (g, p) => { for (let i = 1; i < p.length - 1; i++) { const e = i === p.length - 2 ? p[i + 1] : mid(p[i], p[i + 1]); g.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1]); } };
/* 会飘的布：从 a（靠后）、b（靠前）垂下来，顺着 ang，越往下越接近 w1 宽。披风、围巾、辫子都用它 */
function cloth(g, A, col, a, b, ang, len, w1, { hem = "flat", wave = 0.12, curl = 0, trim, folds, ph = 0, n = 4, rag, floor = false } = {}) {
  const N = 5, f = 3 + A.run * 9, w0 = Math.hypot(a[0] - b[0], a[1] - b[1]), L = [a], R = [b]; let p = mid(a, b), u = [0, 1];
  for (let i = 1; i <= N; i++) {
    const k = i / N, t = ang + curl * k + wave * (1 + A.run * 0.8) * Math.sin(A.an * f - i * 0.95 + ph) * k, h = lerp(w0, w1, k) / 2;
    u = [Math.cos(t), Math.sin(t)]; p = go(p, t, len / N); L.push([p[0] - u[1] * h, p[1] + u[0] * h]); R.push([p[0] + u[1] * h, p[1] - u[0] * h]);
  }
  if (floor && !A.P.rot && A.P.y > 6) { const low = -0.6 - A.P.y; for (const q of [...L, ...R]) if (q[1] > low) { q[0] -= (q[1] - low) * 0.5; q[1] = low; } } /* 坐下、跪下：拖长的披风铺在地上，不往地底下钻 */
  const hem1 = () => hemTo(g, L[N], R[N], u, hem, n);
  g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); through(g, L); hem1(); g.lineTo(R[N][0], R[N][1]); through(g, [...R].reverse()); g.closePath(); g.fill();
  if (rag) { g.save(); g.clip(); const c = mid(a, b); g.translate(c[0], c[1]); g.rotate(ang - D); if (typeof rag === "function") rag(g, w1, len); else patches(g, -w1, -3, w1 * 2, len + 14, A.px ? 11 : 8.8, A.px); g.restore(); } /* rag 给一个函数：自己画布上的花样（「暖绒」的毯子） */
  if (folds) { g.strokeStyle = SHADE; g.lineWidth = 1.6; for (const t of folds) { g.beginPath(); const q = L.map((l, i) => mid(l, R[i], t)); g.moveTo(q[1][0], q[1][1]); through(g, q.slice(1)); g.stroke(); } }
  if (trim) { g.strokeStyle = trim[0]; g.lineWidth = trim[1]; g.beginPath(); g.moveTo(L[N][0], L[N][1]); hem1(); g.stroke(); }
}
/* 细长的一条：辫子、围巾尾巴、盔缨 */
const strand = (g, A, col, p, ang, len, w0, w1, o) => { const nx = -Math.sin(ang) * w0 / 2, ny = Math.cos(ang) * w0 / 2; cloth(g, A, col, [p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], ang, len, w1, o); };
/* 披风：从两边肩膀垂下来 */
const cape = (g, A, col, len, w, o = {}) => cloth(g, A, col, A.T(o.x0 ?? -9.5, o.top ?? -55), A.T(o.x1 ?? 5, o.top ?? -55), A.P.cloak + A.P.lean * 0.5 + (o.add || 0), len, w, { wave: 0.07, folds: [0.4, 0.72], ...o });

/* 衣摆：从腰上垂下来盖住腿，跟着两条腿张开、收拢。返回 {at(t,k), fold(t)}：t 0 后 1 前，k 0 腰 1 下摆，方便在上面画补丁、褶子 */
function skirt(g, A, col, { len = 12, out = 3, hem = "flat", top = -33, x0 = -10.5, x1 = 11.5, trim, folds, slit, n = 5, shade = true, floor = false } = {}) { /* floor：长袍蹲下、坐下时下摆落到地面为止，不往地底下拖 */
  const { P } = A, wind = D + A.run * 0.3 * (A.back ? -1 : 1);
  const side = (h, a1, a2) => { const c = lerp(a2, wind, 0.55), k = go(h, a1, Math.min(13, len) * (len > 13 ? 1 : 0.5)); return { k, ka: a1, q: len > 13 ? go(k, c, len - 13) : go(h, a1, len), qa: len > 13 ? c : a1 }; };
  const f = side(A.hf, P.fl1, P.fl2), b = side(A.hb, P.bl1, P.bl2), [F, B] = f.q[0] >= b.q[0] ? [f, b] : [b, f];
  const off = (p, a, d) => [p[0] + Math.sin(a) * d, p[1] - Math.cos(a) * d], w = out + 2.6;
  const W0 = A.T(x0, top), W1 = A.T(x1, top), qF = off(F.q, F.qa, w), qB = off(B.q, B.qa, -w), kF = off(F.k, F.ka, w), kB = off(B.k, B.ka, -w);
  { const m = mid(qF, qB), W = mid(W0, W1), a = Math.atan2(m[1] - W[1], m[0] - W[0]), nx = Math.sin(a), ny = -Math.cos(a), has = (qF[0] - qB[0]) * nx + (qF[1] - qB[1]) * ny, more = (15 + len * 0.22 + out - has) / 2; /* 两腿并拢时衣摆也不缩成一根 */
    if (more > 0) { qF[0] += nx * more; qF[1] += ny * more; qB[0] -= nx * more; qB[1] -= ny * more; kF[0] += nx * more * 0.6; kF[1] += ny * more * 0.6; kB[0] -= nx * more * 0.6; kB[1] -= ny * more * 0.6; } }
  const ctl = (k, p, q) => { const m = mid(p, q); return [k[0] + (k[0] - m[0]) * 0.7, k[1] + (k[1] - m[1]) * 0.7]; }, cF = ctl(kF, W1, qF), cB = ctl(kB, W0, qB);
  const low = floor && !P.rot && P.y > 6 ? 0.6 - P.y : null; if (low != null) for (const q of [qF, qB]) if (q[1] > low - 0.8) { const d = q === qF ? 1 : -1; q[0] += d * Math.min(3, (q[1] - low) * 0.4); q[1] = low - 0.8; }
  const sag = clamp(HIP + len - (qF[1] + qB[1]) / 2, 0, 9), hc = [(qF[0] + qB[0]) / 2, (qF[1] + qB[1]) / 2 + sag * 2]; if (low != null && hc[1] > low) hc[1] = low;
  const H = (t) => mid(mid(qB, hc, t), mid(hc, qF, t), t), at = (t, k) => { const a = mid(W0, W1, t), c = mid(cB, cF, t), e = H(t); return mid(mid(a, c, k), mid(c, e, k), k); };
  const hem1 = () => { for (let i = 0; i < n; i++) { const p = H(i / n), q = H((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; hemTo(g, p, q, [-dy / l * (dx < 0 ? -1 : 1), dx / l * (dx < 0 ? -1 : 1)], hem === "flat" ? "line" : hem, 1);
    if (slit && Math.abs((i + 1) / n - slit[0]) < 0.5 / n) { const s = at(slit[0], 1 - slit[1]); g.lineTo(s[0], s[1]); g.lineTo(q[0] + 2, q[1]); } } };
  g.fillStyle = col; g.beginPath(); g.moveTo(W0[0], W0[1]); g.quadraticCurveTo(cB[0], cB[1], qB[0], qB[1]); hem1(); g.quadraticCurveTo(cF[0], cF[1], W1[0], W1[1]); g.closePath(); g.fill();
  const fold = (t, c, w, k0 = 0, k1 = 1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 4; i++) { const q = at(t, lerp(k0, k1, i / 4)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); };
  if (shade) { g.fillStyle = SHADE; g.beginPath(); g.moveTo(W0[0], W0[1]); g.quadraticCurveTo(cB[0], cB[1], qB[0], qB[1]); const e = H(0.32); g.lineTo(e[0], e[1]); const c = at(0.36, 0.5), s = mid(W0, W1, 0.36); g.quadraticCurveTo(c[0], c[1], s[0], s[1]); g.closePath(); g.fill(); }
  if (folds) for (const t of folds) fold(t, SHADE, 1.5, 0.25, 0.97);
  if (trim) { g.strokeStyle = trim[0]; g.lineWidth = trim[1]; g.beginPath(); g.moveTo(qB[0], qB[1]); hem1(); g.stroke(); }
  return { at, fold };
}

/* 腿：裤子 + 靴子 + 鞋尖。far = 远的那条，暗一点 */
function leg(g, h, k, f, a2, [col, w, boot, cuff], far) {
  const c = far ? tone(col, -0.3) : col, b = far ? tone(boot, -0.3) : boot, s = mid(k, f, 0.28), e = go(f, a2, -1.8), toe = clamp(a2 - D, -0.5, 1.5);
  seg(g, c, w, h, k, mid(k, f, 0.7)); seg(g, b, w + 1, s, e, go(e, toe, 3.6));
  if (cuff) { const n = [Math.sin(a2), -Math.cos(a2)], r = w * 0.62; seg(g, far ? tone(cuff, -0.3) : cuff, 2.6, [s[0] - n[0] * r, s[1] - n[1] * r], [s[0] + n[0] * r, s[1] + n[1] * r]); }
}
/* 手臂：先垫一圈深色边再画袖子。cuff 袖口颜色，fore 小臂另一种颜色，wide 宽袖子（往下垂的一大片） */
function arm(g, S, E, H, { col, w = 6, cuff, band, fore, wide, trim, cool, quilt, shine }, far, hand, part) { /* band：手腕上窄窄的一圈（护腕、镯子），比 cuff 细，粗胳膊用 */
  const tone = cool ? (c, k) => shade(c, cool, -k * 0.95) : toneOf; /* cool：暗处往哪个颜色走（浅色衣服用，不发灰） */
  const k = far ? -0.3 : 0, c = k ? tone(col, k) : col, edge = tone(col, k - 0.32), fc = fore ? (k ? tone(fore, k) : fore) : c;
  const a = Math.atan2(H[1] - E[1], H[0] - E[0]), wr = go(H, a, -2.5), n = [-Math.sin(a), Math.cos(a)], sg = n[1] >= 0 ? 1 : -1;
  if (part === "up") { seg(g, edge, w + 1.8, S, E); seg(g, c, w, S, E); return; }
  if (part === "low") seg(g, edge, w + 1.8, E, wr); else seg(g, edge, w + 1.8, S, E, wr);
  if (wide) { /* 袖口朝下垂 */
    const p = (o, d) => [o[0] + n[0] * sg * d, o[1] + n[1] * sg * d], lo = p(wr, wide), up = p(wr, -w * 0.55), q = [p(E, -w * 0.5), up, [lo[0], lo[1] + 2.5], p(E, w * 0.5)];
    g.fillStyle = c; g.strokeStyle = edge; g.lineWidth = 1.4; g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.lineTo(q[2][0], q[2][1]); g.quadraticCurveTo((q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2 + 1.5, q[3][0], q[3][1]); g.closePath(); g.stroke(); g.fill();
    if (part !== "low") seg(g, c, w, S, E); if (trim) seg(g, k ? tone(trim, k) : trim, 2, up, [lo[0], lo[1] + 2.5]);
  } else { if (part !== "low") seg(g, c, w, S, E); seg(g, fc, fore ? w - 0.6 : w, E, wr); if (cuff) seg(g, k ? tone(cuff, k) : cuff, w + 0.8, go(wr, a, -3), go(wr, a, -0.6)); if (band) { g.lineCap = "butt"; seg(g, k ? tone(band, k) : band, w + 0.9, go(wr, a, -2.6), go(wr, a, 0.6)); g.lineCap = "round"; } }
  if (quilt && !part) for (const [P, Q, T] of [[S, E, [0.3, 0.86]], [E, wr, [0.5]]]) { const b = Math.atan2(Q[1] - P[1], Q[0] - P[0]), u = [-Math.sin(b) * w * 0.44, Math.cos(b) * w * 0.44], up = u[1] < 0 ? 1 : -1; /* 羽绒服的袖子：一节一节，朝上的一边亮 */
    if (shine) { const m = [u[0] * up * 0.55, u[1] * up * 0.55]; g.save(); g.globalAlpha *= 0.7; seg(g, k ? tone(shine, k) : shine, 1.8, [mid(P, Q, 0.1)[0] + m[0], mid(P, Q, 0.1)[1] + m[1]], [mid(P, Q, 0.8)[0] + m[0], mid(P, Q, 0.8)[1] + m[1]]); g.restore(); }
    for (const t of T) { const c = mid(P, Q, t); seg(g, k ? tone(quilt, k) : quilt, 1.1, [c[0] + u[0], c[1] + u[1]], [c[0] - u[0], c[1] - u[1]]); } }
  if (hand) dot(g, k ? tone(hand, -0.2) : hand, H[0], H[1], Math.max(2.6, w * 0.46));
}

/* 像素皮肤：切完边再点上去的点（位置按当前坐标，宽高按像素格） */
const pin = (g, A, x, y, w, h, c, under) => { const m = g.getTransform(); A.px.push([m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, w, h, c, under]); };
/* 好几格拼成一个形状（喜灵的笑眼）：先定好中间那一格，旁边的按整格挪；各取各的整会歪 */
const pins = (g, A, x, y, cells, c, under) => { const m = g.getTransform(), X = Math.floor(m.a * x + m.c * y + m.e) + 0.5, Y = Math.floor(m.b * x + m.d * y + m.f) + 0.5; for (const [i, j] of cells) A.px.push([X + i, Y + j, 1, 1, c, under]); };
/* 脸 */
const face = (g, C) => { dot(g, C.skin, 2, -67, 11); g.fillStyle = "rgba(120,50,40,0.13)"; g.beginPath(); g.arc(2, -67, 11, 0.75, 2.6); g.fill(); };
const cap = (g, C) => { g.fillStyle = C.hair; g.beginPath(); g.arc(0.4, -70.5, 12, PI * 0.93, PI * 1.96); g.fill(); g.strokeStyle = "rgba(255,255,255,0.2)"; g.lineWidth = 1.8; g.beginPath(); g.arc(0.5, -70.5, 8.6, PI * 1.32, PI * 1.72); g.stroke(); };
/* 平滑皮肤的眼睛：每个人一样宽、一样高、一点一样大的高光，大小只在这里写一处，别给谁单独加大（有大有小，站在一起不像同一个游戏）。
   性格看上眼皮：ROUND 圆眼睛，小孩和活泼的人；CALM 上眼皮压下来一点，话少、沉稳的人；STERN 压得更低、往鼻子那边斜，严肃的人；SOFT 眼皮弯弯的、后头挑一点睫毛，安静的姑娘。
   别全画成圆的：严肃的人就成了瞪着眼卖萌。戴面具的只留一道眼缝，不画眼睛。像素不看这几个数，永远是一格宽两格高的黑点；活动皮肤的眼睛各写各的。
   lid：眼皮在后、前两头落在眼睛多高的地方（1 顶上，0 正中间），第三个数是中间往上拱多少 */
const ROUND = { w: 1.8, h: 2.4, shine: 0.64 }, CALM = { ...ROUND, lid: [0.62, 0.64, 0.5] }, STERN = { ...ROUND, lid: [0.5, 0.06, 0] }, SOFT = { ...ROUND, lid: [0.56, 0.8, 1], lash: true };
/* 眼睛：h 多高，brow 眉毛（颜色、斜度），blush 脸红，mouth 嘴 */
function eye(g, A, { x = 8.6, y = -67.4, w = 1.7, h = 2.3, col = "#1b1830", brow, tilt = 0, by = -72, blush, mouth, shine, lid, lash, low = 0 } = {}) { if (!A.px) y += low; /* low：眉毛压着眼睛的，平滑版往下让一点 */
  if (A.s.eyes != null && !A.px) { h *= clamp(A.s.eyes, 0, 1); if (h < 0.7) { line(g, col, 1.4, `M${x - 2.4} ${y + 0.4}Q${x} ${y + 1.6} ${x + 2.2} ${y + 0.3}`); if (brow) seg(g, brow, 1.4, [x - 3, by + tilt + 1], [x + 2.4, by - tilt + 1]); return; } } /* 剧情：闭眼、眨眼 */
  if (blush) { g.fillStyle = "rgba(228,110,96,0.3)"; g.beginPath(); g.ellipse(x - 0.8, -62.6, 2.6, 1.6, 0, 0, 7); g.fill(); }
  g.fillStyle = col;
  if (A.px) pin(g, A, x, y, 1, 2, col, A.C.skin);
  else if (lid) { const [b, f, up] = lid, ab = Math.asin(b), af = Math.asin(f), p = [x - w * Math.cos(ab), y - h * b], q = [x + w * Math.cos(af), y - h * f], k = (q[1] - p[1]) / (q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - up * 1.1]; /* 眼皮把眼睛上边切掉一点，再压一道边 */
    g.beginPath(); g.ellipse(x, y, w, h, 0, -af, PI + ab); g.quadraticCurveTo(m[0], m[1], q[0], q[1]); g.fill(); dot(g, "rgba(255,255,255,0.92)", x + w * 0.32, y - h * (f > 0.3 ? 0.12 : -0.3), shine);
    g.strokeStyle = col; g.lineWidth = 1.05; g.beginPath(); if (lash) { g.moveTo(p[0] - 1.5, p[1] - 0.1); g.lineTo(p[0] - 0.1, p[1] + 0.1); } else g.moveTo(p[0] - 0.5, p[1] - 0.5 * k + up * 0.3); g.quadraticCurveTo(m[0], m[1], q[0] + 0.4, q[1] + 0.4 * k + up * 0.3); g.stroke(); }
  else { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); if (shine) dot(g, "rgba(255,255,255,0.92)", x + w * 0.32, y - h * 0.36, shine); else { g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(x + 0.1, y - h * 0.62, 1.1, 1.2); } }
  if (brow && !A.px) seg(g, brow, 1.4, [x - 3, by + tilt], [x + 2.4, by - tilt]);
  if (mouth) line(g, "rgba(110,50,46,0.75)", 1.1, mouth);
}

/* 闲材的高马尾：先往后翘再垂下来，几绺叠在一起，尾巴分开；发带的两条尾巴跟着飘。画在身体后面 */
function ponytail(g, A, col, rib, len = 42) {
  const p = A.H(-10, -78.4), a = A.P.hairA + 0.36, dk = shade(col, "#120c1e", 0.3), o = { wave: 0.14, curl: -0.72 };
  strand(g, A, dk, p, a - 0.3, len * 0.84, 7, 1.6, { ...o, ph: 0.8 }); strand(g, A, dk, p, a + 0.14, len, 8, 1.4, { ...o, ph: 0.3 });
  strand(g, A, col, p, a - 0.06, len * 0.96, 9.4, 2, o); strand(g, A, shade(col, "#a58ad0", A.px ? 0.3 : 0.34), p, a + 0.04, len * 0.66, 3.4, 0.8, o);
  if (rib) { strand(g, A, shade(rib, "#8a2f12", 0.3), p, a - 0.5, 15, 3, 2.6, { wave: 0.3, curl: -0.5, ph: 1.6 }); strand(g, A, rib, p, a + 0.42, 19, 3.2, 2.8, { wave: 0.3, curl: -0.4, ph: 0.4 }); }
}
/* 西蒙的眼睛和嘴。像素里还是一格宽两格高的黑点 */
const simonFace = (g, A, C, o) => { if (A.px) eye(g, A, { x: 8.8, y: -66.2 }); else { ximengEye(g, shade(C.hair, "#120c1e", 0.34), A.s.eyes ?? 1, o); line(g, "rgba(110,50,46,0.7)", 1, "M9.6 -60.6L11.7 -60.8"); } };
/* 像素版的眼睛：一格睫毛，下面两格橙色 */
const girlFace = (g, A, C) => { blush(g); if (A.px) { girlPin(g, A, C); return; } if (A.s.glow) { g.fillStyle = "rgba(255,154,92,0.35)"; g.beginPath(); g.arc(9, -66, 5.4, 0, 7); g.fill(); } xiancaiEye(g, C.glow, A.s.eyes ?? 1); lips(g); };
const girlPin = (g, A, C) => { pins(g, A, 8.4, -66.4, [[0, 0], [0, 1]], C.glow, C.skin); pins(g, A, 8.4, -66.4, [[-1, -1], [0, -1]], "#1b1420", C.skin); };

/* 百衲衣的布头 */
const RAGS = ["#8a6b4a", "#a34d3f", "#4f7480", "#c39a52", "#6d7a4c", "#7b5a7d", "#d3c3a0", "#5d6b8a"];
/* 拼一片百衲衣：从 (x,y) 起，w 宽 h 高，z 一块多大；像素里针脚太细，不画 */
function patches(g, x, y, w, h, z, px) {
  const X = (r, c) => x + c * z + (r % 2) * z * 0.5;
  for (let r = 0; r * z < h; r++) for (let c = -1; c * z < w; c++) { g.fillStyle = RAGS[(r * 3 + c * 2 + 16 + (r % 3)) % 8]; g.fillRect(X(r, c), y + r * z, z + 0.4, z + 0.4); }
  if (px) return;
  g.strokeStyle = "rgba(243,231,201,0.85)"; g.lineWidth = 0.9; g.setLineDash([2, 1.8]); g.beginPath();
  for (let r = 0; r * z < h; r++) { g.moveTo(x, y + r * z); g.lineTo(x + w, y + r * z); for (let c = 0; c * z < w; c++) { g.moveTo(X(r, c), y + r * z); g.lineTo(X(r, c), y + r * z + z); } }
  g.stroke(); g.setLineDash([]);
}

/* 每个人的样子。名字后面带 -opt 的是优化版（只有西蒙、闲材，别人的优化版在 costumes.js）。leg = [裤色, 粗, 靴色, 靴口]，arm 见上面 arm()，hand 手的颜色（不写 = 肤色） */
const LOOKS = {
  lenie: { /* 大一号的外套、乱糟糟的浅发、金领子、斜挎包 */
    leg: ["#2a2440", 6, "#6b4a34", "#8a6446"], arm: (C) => ({ col: C.cloak, w: 6.6, cuff: tone(C.cloak, 0.22) }),
    back: (g, C, A) => cape(g, A, C.cloakDark, 31, 20, { hem: "rag" }),
    skirt: (g, C, A) => skirt(g, A, tone(C.cloak, 0.1), { len: 13, out: 2.4, hem: "rag", folds: [0.55, 0.8] }),
    torso(g, C) { shaded(g, tone(C.cloak, 0.1), "M-11.5 -27L-10 -56L11 -56L12.5 -27Z"); line(g, "#8a5f3c", 3.4, "M-8 -54L10 -32"); },
    head(g, C, A) { strand(g, A, C.hair, [-8, -68], A.hair, 13, 8, 2, { wave: 0.2 }); face(g, C); eye(g, A, { ...ROUND, brow: tone(C.hair, -0.35), by: -73, tilt: -0.5, blush: true });
      fill(g, C.hair, "M-11 -61L-15 -70L-10 -73L-13 -82L-4 -80L0 -88L5 -81L12 -84L11.5 -77L17 -72.5L11.5 -72L7.5 -75L3.5 -69.5L-1 -73.5L-5 -64Z"); line(g, "rgba(255,255,255,0.35)", 1.6, "M-7 -77Q-2 -82 4 -79"); },
    over(g, C) { fill(g, C.glow, "M-10.5 -57.5L11.5 -57.5L8.5 -50L1 -46.5L-6.5 -50Z"); line(g, tone(C.glow, -0.3), 1, "M-6.5 -50L1 -46.5L8.5 -50"); fill(g, "#8a5f3c", "M4 -37h10v10h-10z"); fill(g, "#a87a4e", "M4 -37h10v4.5h-10z"); fill(g, C.glow, "M7.6 -34.4h3v3.2h-3z"); } },

  weijie: { thin: true, /* 蓝长衣、束起来的白发、淡色围巾，衣摆前面开衩 */
    leg: ["#27324a", 5.6, "#1c2436", "#3d5a8c"], arm: (C) => ({ col: C.cloak, w: 6, cuff: "#c8d4e6" }),
    back(g, C, A) { strand(g, A, C.hair, A.H(-9, -71), A.P.hairA - 0.15, 33, 6.5, 3, { wave: 0.16, curl: 0.15 });
      strand(g, A, "#b4c9e6", A.T(-6, -53), A.P.cloak + 0.25, 32, 6, 5, { wave: 0.2, ph: 1.3 }); strand(g, A, "#d6e4f7", A.T(-6, -54), A.P.cloak + 0.42, 40, 7, 6, { wave: 0.2 }); },
    skirt(g, C, A) { skirt(g, A, C.cloakDark, { len: 19, out: 2.2 }); skirt(g, A, C.cloak, { len: 21, out: 3, trim: ["#7ea6dc", 1.8], folds: [0.5], slit: [0.6, 0.62] }); },
    torso(g, C) { shaded(g, C.cloak, "M-10 -28L-9 -56L10 -56L11.5 -28Z"); line(g, "#7ea6dc", 1.7, "M4 -54L4.5 -33"); fill(g, "#c8d4e6", "M-10.6 -36h22.4v4.4h-22.4z"); fill(g, "#ffffff", "M1 -37h5.4v6.4h-5.4z"); fill(g, "#9fb8dc", "M2.6 -35.4h2.2v3.2h-2.2z"); },
    head(g, C, A) { face(g, C); eye(g, A, { ...CALM, brow: tone(C.hair, -0.3), tilt: 0.3 }); cap(g, C); fill(g, C.hair, "M-11.5 -71L-11 -57L-6.5 -64L-4 -71ZM4 -81.5L15 -73.4L11 -73L5.4 -69L2 -73Z"); fill(g, "#6f9bd8", "M-13 -75l5.6 -1l1 5.6l-5.6 1z"); },
    over(g) { fill(g, "#e6effb", "M-11 -59Q2 -52.5 13.5 -59L12.5 -50.5Q2 -45.5 -10 -50.5Z"); line(g, "#b4c9e6", 1.3, "M-9 -55Q2 -49.5 12.5 -55"); } },

  selians: { /* 全盔、板甲、破旧的暗红披风 */
    leg: ["#6c717c", 8, "#474c57", "#8a909c"], arm: () => ({ col: "#7a808c", w: 7.4, cuff: "#9aa0ab" }), hand: "#5d626e",
    back(g, C, A) { cape(g, A, "#7a2530", 45, 27, { hem: "rag", n: 5 }); const p = A.H(0, -80.5), a = PI + 0.95 - A.run * 0.35 + A.P.lean; strand(g, A, "#8a2632", p, a - 0.25, 23, 7, 5, { wave: 0.12, curl: -1.5, ph: 0.7 }); strand(g, A, "#c23f4c", p, a, 26, 6, 3, { wave: 0.12, curl: -1.5 }); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 10, out: 3, x0: -12, x1: 13, trim: ["#9aa0ab", 2] }); S.fold(0.36, "#2c3038", 1.4); S.fold(0.68, "#2c3038", 1.4); },
    torso(g, C) { shaded(g, C.cloak, "M-12.5 -27L-12 -56L13 -56L14 -27Z"); shaded(g, "#a4aab5", "M-11.5 -57L13.5 -57L12.5 -41L2 -35L-10.5 -41Z", -4); line(g, "#6c717c", 1.6, "M3 -56L3 -36"); line(g, "rgba(255,255,255,0.45)", 1.5, "M7 -54L10.5 -54L10 -44"); fill(g, C.cloakDark, "M-13 -35h27.4v5.4h-27.4z"); fill(g, "#c9a24c", "M0 -36h6.4v7.4h-6.4z"); },
    head(g, C) { drawHelmet(g, 0, { hair: "rgba(0,0,0,0)" }); line(g, "#6c717c", 1.4, "M8.5 -66L8.5 -59.5M11.5 -66L11.5 -59.5"); line(g, "rgba(255,255,255,0.4)", 1.8, "M-3 -78Q2 -81 8 -77"); line(g, "#6c717c", 1.6, "M1 -80L1 -71"); },
    cap(g) { fill(g, "#b3b8c2", "M-9 2Q-9.5 -8 0 -8.5Q9 -8 8.5 2.5Q0 5.5 -9 2Z"); line(g, "#c9a24c", 1.6, "M-9 2Q0 5.5 8.5 2.5"); line(g, "rgba(255,255,255,0.5)", 1.4, "M-4 -5Q0 -7 4 -5"); } },

  ximeng: { under: true, /* 往后吹的乱发；苔绿猎装、短披肩，白衬衣卷着袖子，箭袋（红箭羽）、斜挎皮带；衣角补着一块百衲衣的布 */
    leg: ["#4a3a2a", 6, "#5a3a24", "#8a6038"], arm: () => ({ col: "#e4d9bd", w: 6, cuff: "#5a3a24", fore: "#7d5632" }),
    back: (g, C, A) => cape(g, A, C.cloakDark, 36, 21, { hem: "rag", n: 4 }),
    backT(g) { g.save(); g.translate(-6, -36); g.rotate(-0.2); g.translate(5, 38); line(g, "#e9e2cf", 1.5, "M-17 -62L-21 -73M-14 -63L-16 -75M-11 -64L-11 -75"); fill(g, "#d8604a", "M-23.5 -75.5l4.6 -2l1.4 6.4l-3.4 1.2zM-18.4 -78l4.4 0l0.4 6.4l-3.6 0.2zM-13 -78l4.2 0l-0.4 6.4l-3.6 0z"); fill(g, "#7a5530", "M-20.5 -62L-9 -66L-2 -38L-11.5 -35Z"); fill(g, "#a87a48", "M-20.5 -62L-9 -66L-8 -61L-19.2 -57Z"); fill(g, SHADE, "M-20.5 -62L-16 -63.5L-7.5 -36.3L-11.5 -35Z"); g.restore(); },
    skirt(g, C, A) { const S = skirt(g, A, "#6e7f4a", { len: 11, out: 2.8, trim: ["#a9b06a", 1.6], folds: [0.3, 0.52] }), q = [[0.68, 0.36], [0.95, 0.36], [0.95, 0.88], [0.68, 0.88]].map(([t, k]) => S.at(t, k));
      g.fillStyle = "#c98a5a"; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); if (!A.px) { g.setLineDash([1.6, 1.5]); seg(g, "#f0dfc0", 0.9, ...q, q[0]); g.setLineDash([]); } },
    torso(g) { shaded(g, "#6e7f4a", "M-10.4 -27Q-8.6 -38 -9.5 -56L10.5 -56Q10.2 -38 11.6 -27Z"); fill(g, "#e9dfc6", "M2 -56L9.4 -56L6.4 -45Z"); line(g, "#54633a", 1.3, "M6.4 -45L6 -36"); line(g, "#6b4a2c", 3, "M9 -51L-9 -35"); fill(g, "#6b4a2c", "M-10.6 -35.4h22.6v4.6h-22.6z"); fill(g, "#d9b45a", "M2 -36.2h5v6.2h-5z"); fill(g, "#6b4a2c", "M3.6 -34.6h1.8v3h-1.8z"); fill(g, "#7d5632", "M-10.4 -33.6h7v7.6q-3.5 1.8 -7 0z"); line(g, "#c98f56", 1.2, "M-10.4 -30.6h7"); },
    head(g, C, A) { strand(g, A, tone(C.hair, -0.3), [-9, -66], A.hair, 13, 6, 1.4, { wave: 0.18 }); ximengHair(g, C.hair, "man", "back", A); face(g, C); ear(g, C.skin, A.px); if (A.px || A.s.char.fig) simonFace(g, A, C); /* 剧情里从小到老是同一双眼睛，不跟着平滑版换 */ else { eye(g, A, { ...CALM, x: 8.8, y: -66.2 }); ximengBrow(g, shade(C.hair, "#120c1e", 0.34)); line(g, "rgba(110,50,46,0.7)", 1, "M9.6 -60.6L11.7 -60.8"); } ximengHair(g, C.hair, "man", "front", A); },
    over(g, C) { fill(g, C.cloak, "M-13 -44.6Q-13.4 -58.6 1 -58Q14 -57.8 13.6 -46.4L9.2 -48.2L6 -42.8L1 -46.8L-4.6 -40.6L-8 -46Z"); fill(g, SHADE, "M-13 -44.6Q-13.4 -58.6 1 -58Q-6 -54 -5.4 -41.4L-8 -46Z"); line(g, tone(C.cloak, 0.24), 1.3, "M-13 -44.6L-8 -46L-4.6 -40.6L1 -46.8L6 -42.8L9.2 -48.2L13.6 -46.4"); fill(g, C.cloakDark, "M-9.6 -57.6Q2 -51.6 12.4 -57.6L9.4 -52.6Q2 -49.8 -6.4 -52.8Z"); dot(g, "#b8862f", 7.4, -51.4, 2.6); dot(g, "#f0cd72", 7.1, -51.7, 1.5); } },

  xiancai: { thin: true, under: true, /* 高马尾扎橙色发带，兜帽放下来搭在背后；收腰的紫短袍，两把短刀，腰上挂着记录卷 */
    leg: ["#4a3b58", 4.9, "#2a2033", "#9a80ac"], arm: (C) => ({ col: tone(C.cloak, 0.1), w: 4.9, fore: "#33273e", cuff: "#e08a52" }),
    back(g, C, A) { cape(g, A, C.cloakDark, 33, 18, { hem: "rag", n: 4, x0: -8.5, x1: 4 }); strand(g, A, "#b9602f", A.T(-7.6, -36), A.P.cloak + 0.12, 21, 4.4, 3.4, { wave: 0.22, ph: 0.6 }); ponytail(g, A, C.hair, C.glow); },
    backT(g, C) { fill(g, C.cloak, "M2 -58.6Q-8 -63.4 -15.4 -58Q-20 -52.4 -13.4 -45.4Q-7 -42.6 -2 -47Z"); fill(g, tone(C.cloak, -0.4), "M0 -58Q-7 -60.6 -11.4 -57Q-8 -54.6 -1 -54Z"); },
    skirt(g, C, A) { skirt(g, A, "#8f77a4", { len: 14, out: 4.2, x0: -8.4, x1: 9.8, hem: "wave", n: 5 }); skirt(g, A, C.cloak, { len: 11.4, out: 4, x0: -8.4, x1: 9.8, hem: "wave", n: 5, folds: [0.46, 0.64, 0.82] }); },
    torso(g, C) { shaded(g, tone(C.cloak, 0.08), "M-8.8 -27Q-6.2 -37 -8 -56L9 -56Q8 -37.6 10.2 -27Z"); fill(g, "#eadcc8", "M1.6 -56L8.4 -56L5.4 -46.4Z"); line(g, tone(C.cloak, -0.42), 1.3, "M5.4 -46.4L5 -38"); fill(g, "#c9703a", "M-7.6 -38.6L8.8 -38.6L9.8 -31.6L-8.4 -31.6Z"); line(g, "#f0a868", 1.2, "M-7.8 -36.4L9 -36.4"); fill(g, "#7a3a1c", "M3 -39.4h3.4v8.6h-3.4z"); fill(g, "#e9dbb8", "M-13 -34h9.6v11.6h-9.6z"); fill(g, "#b89a6a", "M-13.8 -35h11.2v2.6h-11.2z"); line(g, "#8f7a56", 1, "M-11 -30h5.6M-11 -27.5h5.6M-11 -25h4"); },
    head(g, C, A) { face(g, C); blush(g); if (A.px) girlPin(g, A, C); else { eye(g, A, { ...SOFT, y: -65.8 }); lips(g); } xiancaiHair(g, C.hair, A); ribbonBow(g, C.glow); },
    over(g, C) { fill(g, C.cloak, "M-11.6 -46Q-12.4 -59.4 1 -58.4Q13.2 -59 12.6 -47L6.6 -49.6L2 -44.6L-3.4 -49Z"); fill(g, SHADE, "M-11.6 -46Q-12.4 -59.4 1 -58.4Q-5 -55 -4.6 -48.2L-3.4 -49Z"); line(g, "#9a80ac", 1.3, "M-11.6 -46L-3.4 -49L2 -44.6L6.6 -49.6L12.6 -47"); fill(g, tone(C.cloak, -0.3), "M-9.4 -58.4Q2 -52 12.2 -58.4L10.6 -53Q2 -49.6 -7 -53.2Z"); dot(g, "#c9703a", 6.4, -51.6, 2.3); dot(g, "#ffd0a0", 6.1, -51.9, 1.1); },
    weapon(g, C, tip) { fill(g, C.blade, `M-2.6 21L-2.6 ${tip - 9}L2.6 ${tip}L2.4 21Z`); g.shadowBlur = 0; line(g, tone(C.blade, -0.35), 1.2, `M0.4 24L0.4 ${tip - 9}`); line(g, "#8a6a2a", 3.4, "M-5 20.6L5 20.6"); line(g, "#33253a", 3, "M0 11L0 18"); dot(g, C.glow, 0, 20.6, 1.6); },
    off(g, C, A, h, a, k) { g.save(); g.translate(h[0], h[1]); g.rotate(a + 2.6); if (k !== 1) g.scale(k, 1); fill(g, tone(C.blade, -0.12), "M2 -1.8L18 -1.8L24 1.4L2 1.8Z"); line(g, "#8a6a2a", 2.6, "M2.4 -4L2.4 4"); g.restore(); } },

  /* 优化版的西蒙、闲材（2026-12-26）：以前是在基本小人上贴几块布，头还是那个半圆；现在跟平滑一样整个人重画，衣服多一层 */
  "ximeng-opt": { under: true, /* 长披风镶金边、皮护肩、皮背心，白羽箭 */
    leg: ["#4b4236", 6, "#5c3a22", "#c9a24c"], arm: () => ({ col: "#efe4c8", w: 6.2, cuff: "#c9a24c", fore: "#6b4527" }),
    back(g, C, A) { cape(g, A, "#22402f", 45, 25, { trim: ["#c9a24c", 2.2], n: 3 }); cape(g, A, "#35603f", 34, 17, { hem: "leaf", n: 3, x0: -10, x1: 2 }); },
    backT(g) { g.save(); g.translate(-6, -36); g.rotate(-0.24); g.translate(5, 38); line(g, "#c9a878", 1.5, "M-18 -62L-22 -74M-15 -63L-17 -76M-11 -64L-11 -76"); fill(g, "#f3ecd8", "M-24.6 -76l4.8 -2.2l1.5 7l-3.5 1.3zM-19.4 -79l4.6 0l0.4 7l-3.8 0.2zM-13.2 -79l4.4 0l-0.4 7l-3.8 0z"); fill(g, "#d8604a", "M-23.4 -72.4l4.4 -1.9l0.5 2.2l-3.4 1.3zM-19 -74.4l4.4 0l0.1 2.2l-3.8 0.2zM-13 -74.4l4.2 0l-0.1 2.2l-3.8 0z"); fill(g, "#5f3f26", "M-21 -62L-9 -66L-2 -37L-11.5 -34Z"); fill(g, "#c9a24c", "M-21 -62L-9 -66L-8.2 -62.6L-20 -58.6ZM-13.4 -38.6L-3 -42L-2.2 -38.6L-12.4 -35.2Z"); fill(g, SHADE, "M-21 -62L-16 -63.5L-7.5 -35.6L-11.5 -34Z"); g.restore(); },
    skirt(g, C, A) { skirt(g, A, "#3f5f3a", { len: 14, out: 3.2, hem: "leaf", n: 4 }); skirt(g, A, "#7c8f52", { len: 9.4, out: 2.8, hem: "leaf", n: 4, folds: [0.34, 0.6, 0.84] }); },
    torso(g, C) { shaded(g, "#7c8f52", "M-10.4 -27Q-8.6 -38 -9.5 -56L10.5 -56Q10.2 -38 11.6 -27Z"); shaded(g, "#7a5232", "M-9.6 -56L1 -56L5.4 -44L9.6 -56L10.4 -56L10.6 -36L-9 -36Z"); fill(g, "#efe4c8", "M1.6 -56L9.4 -56L5.6 -45Z"); line(g, "#54371f", 1.2, "M5.4 -44L5.2 -37M2.6 -42l5.4 0.6M2.4 -39.6l5.6 0.4"); line(g, "#54371f", 3.2, "M9 -51L-9 -36"); fill(g, "#54371f", "M-10.4 -36.4h22.2v5h-22.2z"); fill(g, "#e4bf5c", "M1.6 -37.4h5.6v7h-5.6z"); fill(g, "#54371f", "M3.4 -35.6h2v3.4h-2z"); dot(g, "#e4bf5c", -2.6, -42.4, 1.7); },
    head(g, C, A) { strand(g, A, tone(C.hair, -0.3), [-9, -66], A.hair + 0.1, 16, 6.4, 1.4, { wave: 0.18 }); strand(g, A, C.hair, [-9, -69], A.hair - 0.2, 14, 5, 1.2, { wave: 0.18, ph: 1 }); ximengHair(g, C.hair, "man", "back"); face(g, C); ear(g, C.skin); simonFace(g, A, C); ximengHair(g, C.hair, "man", "front"); wisps(g, shade(C.hair, "#ffd9a0", 0.42), 1.3, "M-7 -82.4Q0 -84.4 6 -82.8M-16.4 -77.4Q-12.6 -78.8 -8.8 -77.4"); },
    over(g, C) { fill(g, "#35603f", "M-13.4 -43.6Q-14 -58.8 1 -58.2Q14.4 -58 14 -45.4L9.4 -47.4L6 -41.6L1 -45.8L-4.8 -39.6L-8.2 -45.2Z"); fill(g, SHADE, "M-13.4 -43.6Q-14 -58.8 1 -58.2Q-6 -54 -5.6 -40.4L-8.2 -45.2Z"); line(g, "#d9b45a", 1.6, "M-13.4 -43.6L-8.2 -45.2L-4.8 -39.6L1 -45.8L6 -41.6L9.4 -47.4L14 -45.4"); fill(g, "#22402f", "M-9.8 -57.8Q2 -51.4 12.6 -57.8L9.6 -52.4Q2 -49.4 -6.6 -52.6Z"); line(g, "#8fb06a", 1, "M-9 -49Q-7.4 -53 -3.6 -54M-6 -46Q-4 -51 0.4 -51"); fill(g, "#e4bf5c", "M7.6 -55L10.6 -51.4L7.6 -47.8L4.6 -51.4Z"); dot(g, C.glow, 7.6, -51.4, 1.5); } },
  "xiancai-opt": { thin: true, under: true, /* 兜帽戴着，帽檐里垂出两绺长发；碎边披风两层，裙摆镶边 */
    leg: ["#4a3b58", 4.9, "#241b2c", "#b77761"], arm: (C) => ({ col: tone(C.cloak, 0.14), w: 5, fore: "#2f2438", cuff: "#b77761" }),
    back(g, C, A) { cape(g, A, "#3a2a46", 40, 22, { hem: "rag", n: 5, x0: -9.5, x1: 4 }); cape(g, A, "#8a6c98", 27, 14, { hem: "rag", n: 4, x0: -9.5, x1: 0, folds: null }); strand(g, A, "#a35f51", A.T(-7.6, -36), A.P.cloak + 0.12, 22, 4.6, 3.4, { wave: 0.22, ph: 0.6 }); },
    skirt(g, C, A) { skirt(g, A, "#a992bd", { len: 15, out: 4.2, x0: -8.4, x1: 9.8, hem: "leaf", n: 5 }); skirt(g, A, "#67516d", { len: 12, out: 4, x0: -8.4, x1: 9.8, hem: "leaf", n: 5, trim: ["#b77761", 1.2], folds: [0.46, 0.64, 0.82] }); },
    torso(g, C) { shaded(g, "#67516d", "M-8.8 -27Q-6.2 -37 -8 -56L9 -56Q8 -37.6 10.2 -27Z"); shaded(g, "#403246", "M-7.4 -48L9 -48Q8 -40 8.8 -36L-7.2 -36Z"); fill(g, "#eadcc8", "M1.6 -56L8.4 -56L5.4 -47Z"); line(g, "#b77761", 1.1, "M5.4 -47L5 -38M2.4 -45.4l5.6 1.4M8 -45.6l-5.6 1.6M2.4 -41.6l5.6 1.4M8 -41.8l-5.6 1.6"); fill(g, "#a35f51", "M-7.6 -38L8.8 -38L9.8 -31.6L-8.4 -31.6Z"); line(g, "#e0a88c", 1.1, "M-7.8 -35.8L9 -35.8"); fill(g, "#e4bf5c", "M3 -38.8h3.6v8h-3.6z"); fill(g, "#e9dbb8", "M-13.4 -34h10v11.8h-10z"); fill(g, "#8a5a44", "M-14.2 -35.2h11.6v2.8h-11.6zM-14.2 -23.6h11.6v2.6h-11.6z"); line(g, "#8f7a56", 1, "M-11.4 -30h6M-11.4 -27.4h6"); },
    head(g, C, A) { hoodBack(g, "#67516d"); face(g, C); girlFace(g, A, C); hoodFront(g, "#67516d", C.hair, { trim: "#b99fc6" }); },
    over(g) { fill(g, "#67516d", "M-12.4 -45Q-13 -59 1 -58Q13.6 -58.6 13 -46L6.8 -49L2 -43.6L-3.6 -48.2Z"); fill(g, SHADE, "M-12.4 -45Q-13 -59 1 -58Q-5 -55 -5 -47.6L-3.6 -48.2Z"); line(g, "#b99fc6", 1.3, "M-12.4 -45L-3.6 -48.2L2 -43.6L6.8 -49L13 -46"); dot(g, "#a35f51", 6.6, -52.4, 2.5); dot(g, "#ffd0a0", 6.3, -52.7, 1.2); } },

  yanxin: { under: true, /* 最宽的身板。粗布领子裹着脖子，外面一层一层石片似的旧披风；一边肩上一块錾了回纹的金甲，腰上系着赭金色的长腰带，一把从山里凿出来的石剑 */
    leg: ["#453d4e", 8.8, "#6e5140", "#b08d62"], arm: (C) => ({ col: C.cloak, w: 8.6, band: "#8a5f3c", fore: C.skin }),
    back(g, C, A) { cape(g, A, "#4a3b3c", 38, 30, { hem: "rag", n: 5, x0: -14, x1: 7 }); cape(g, A, "#6d594e", 28, 26, { hem: "rag", n: 5, x0: -14, x1: 5, trim: ["#93795f", 1.6] }); },
    backT(g) { fill(g, "#7d6757", "M-17 -45L-18 -55L-13 -62L-4 -64.4L4 -60L4 -46Z"); fill(g, SHADE, "M-17 -45L-18 -55L-13 -62L-9 -62.8L-11 -46Z"); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 14, out: 3, x0: -14.5, x1: 16, trim: ["#b08d62", 2.2], folds: [0.3] });
      const q = (t, k) => S.at(t, k), tail = (t0, t1, k, c, c2) => { const a = q(t0, 0), b = q(t1, 0), d = q(t1 + 0.03, k), e = q(t0 - 0.02, k * 0.94); g.fillStyle = c; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo((d[0] + e[0]) / 2, (d[1] + e[1]) / 2 - 2.6); g.lineTo(e[0], e[1]); g.closePath(); g.fill(); seg(g, c2, 1.2, mid(a, b, 0.6), mid(e, d, 0.62)); };
      tail(0.46, 0.62, 1.12, "#c5832a", "#9a5f1c"); tail(0.6, 0.8, 1.3, "#eaa93a", "#c5832a"); },
    torso(g, C, A) { shaded(g, C.cloak, "M-15 -27L-15 -57L16 -57L16.5 -27Z"); fill(g, "#8a6f5b", "M2 -57L15.6 -57L16 -44L9 -36L4 -44Z"); if (!A.px) line(g, "#54423c", 1.2, "M9 -52L9.4 -37M12.6 -50L12.8 -38"); fill(g, "#eaa93a", "M-15.8 -37h32.8v7.4h-32.8z"); fill(g, "#c5832a", "M-15.8 -32h32.8v2.4h-32.8z"); if (!A.px) line(g, "#f7cf78", 1.2, "M-14.6 -35.2L15.8 -35.2"); fill(g, "#f7cf78", "M3.6 -38.2h7.6l1 9.4h-9.4z"); fill(g, "#c5832a", "M5.6 -36.2h3.6l0.6 5.4h-4.8z"); },
    head(g, C, A) { locks(g, "yanxin", C.hair, "back", A); face(g, C); ear(g, C.skin, A.px); eye(g, A, { ...STERN, y: -67 }); if (!A.px) line(g, "#33201a", 2.3, "M4.6 -71.4L12.2 -70"); else pins(g, A, 8.6, -70.6, [[-1, 0], [0, 0], [1, 0]], "#33201a", C.skin); beard(g, C.hair, A); locks(g, "yanxin", C.hair, "top", A); },
    over(g, C, A) { fill(g, "#a48b74", "M-16.6 -44.8L-17.6 -54L-12 -60.6L-6 -56.4L1 -52.6L8 -53.6L14.6 -58L18 -52.4L16.6 -45.6L10.4 -41.2L3.4 -45.4L-4.6 -40.8L-11.4 -45.6Z"); fill(g, "#c3ab90", "M-12 -60.6L-6 -56.4L1 -52.6L-3 -48.8L-14 -54.6ZM8 -53.6L14.6 -58L18 -52.4L11 -48.6Z"); fill(g, "#7d6757", "M-16.6 -44.8L-17.6 -54L-14 -54.6L-11.4 -45.6Z"); if (!A.px) line(g, "#7d6757", 1.2, "M-3 -48.8L-4.6 -40.8M1 -52.6L3.4 -45.4M11 -48.6L10.4 -41.2"); },
    cap(g, C, A) { g.translate(-2.6, 1.8); g.scale(0.92, 0.92); fill(g, "#8d5a20", "M-12.4 6.6L-13.6 -3.4L-7.4 -10.6L4.8 -9.4L10 -1.6L7.6 7.6L-2.4 10Z"); fill(g, "#dea23a", "M-11 5L-12 -3L-6.6 -9L4.2 -8L8.4 -1.2L6.4 5.8L-2.2 7.8Z"); fill(g, "#f6d080", "M-12 -3L-6.6 -9L4.2 -8L8.4 -1.2L6.6 -1.6L3.2 -6.2L-5.8 -7L-10.4 -2Z"); if (A.px) fill(g, "#8d5a20", "M-7 -4h9v7h-6v-3h2v1h2v-3h-5v6h-2z"); else spiral(g, "#8d5a20", 1.6); } },

  chaolin: { thin: true, under: true, /* 到下巴的短发、脑后一小束，尖耳朵；浪花边的短披风别一枚圆扣，藏青短衫，奶白袖子卷到胳膊肘，草绳腰带，玉头潮杖 */
    leg: ["#33446e", 5.6, "#6a4636", "#e9b98f"], arm: (C) => ({ col: "#f3ead4", w: 6.4, fore: C.skin, band: "#8fe0c6" }),
    back(g, C, A) { cape(g, A, C.cloakDark, 37, 24, { hem: "wave", n: 3, x0: -9.5, x1: 3 }); cape(g, A, C.cloak, 32, 20, { hem: "wave", n: 3, x0: -9.5, x1: 1, trim: ["#a5e6cf", 2] });
      const p = A.H(-11.4, -60.6), a = A.P.hairA - 0.1; strand(g, A, shade(C.hair, "#120c1e", 0.3), p, a - 0.2, 20, 5.4, 1.6, { wave: 0.2, curl: 0.5, ph: 0.6 }); strand(g, A, C.hair, p, a + 0.1, 18, 6, 1.8, { wave: 0.2, curl: 0.4 }); dot(g, "#e2ab58", p[0], p[1], 3); },
    skirt(g, C, A) { const S = skirt(g, A, "#33446e", { len: 12, out: 3.6, x0: -9.4, x1: 10.4, hem: "wave", n: 4, trim: ["#7fd6c0", 1.9], folds: [0.36, 0.6] }), a = S.at(0.62, 0), sw = Math.sin(A.an * (2 + A.run * 7)) * (1 + A.run * 2.4); for (const [d, l, c] of [[-0.6, 14, "#a87436"], [2, 17, "#d79c4e"]]) { const b = [a[0] + d * 1.6 - sw - A.run * 3, a[1] + l]; seg(g, c, 2, a, b); seg(g, c, 3.2, mid(a, b, 0.72), b); } },
    torso(g, C, A) { shaded(g, "#33446e", "M-9.4 -27.6Q-7.4 -38 -8.4 -56L9.4 -56Q8.6 -38 10.6 -27.6Z"); fill(g, C.skin, "M2.4 -56.4L9.4 -56.4L6.6 -48.6Z"); if (!A.px) line(g, "#7fd6c0", 1.2, "M2.4 -56L6.6 -48L9.2 -54.6M6.6 -48L6.6 -38"); fill(g, "#a87436", "M-9.4 -37.4h20v5.6h-20z"); if (!A.px) line(g, "#e2ab58", 1.2, "M-8.4 -33.4l2.4 -3M-4.4 -33.4l2.4 -3M-0.4 -33.4l2.4 -3M8 -33.4l2 -2.8"); dot(g, "#e2ab58", 5, -34.4, 3); },
    head(g, C, A) { locks(g, "chaolin", C.hair, "back", { px: A.px, lite: "#7fd6c0" }); face(g, C); blush(g, 6, -61.6, 0.3); eye(g, A, { ...SOFT, x: 9, y: -66.6 }); if (!A.px) { wisps(g, shade(C.hair, "#120c1e", 0.2), 1.1, "M5.4 -71.4Q8.4 -73 11.6 -71.6"); lips(g); } locks(g, "chaolin", C.hair, "top", { px: A.px, lite: "#7fd6c0" }); longEar(g, C.skin, A.px); if (!A.px) dot(g, "#e2ab58", -5, -61.4, 1.4); },
    over(g, C, A) { fill(g, C.cloak, "M-13 -42.6Q-14 -58.8 0 -58.6Q12.6 -58.8 13.4 -48.6L9.4 -51L6 -47.4Q3.8 -41.6 -0.4 -44Q-3.6 -38.6 -7.2 -42Q-10 -38.8 -13 -42.6Z"); fill(g, SHADE, "M-13 -42.6Q-14 -58.8 0 -58.6Q-6.4 -54 -7.2 -42Q-10 -38.8 -13 -42.6Z"); line(g, "#a5e6cf", 1.7, "M-13 -42.6Q-10 -38.8 -7.2 -42Q-3.6 -38.6 -0.4 -44Q3.8 -41.6 6 -47.4"); fill(g, C.cloakDark, "M-9 -57.6Q1 -52.6 11.4 -56L10 -52Q2 -49 -6.6 -52.8Z"); dot(g, "#8a5a30", 6.6, -51, 3.5); dot(g, "#e9b862", 6.6, -51.2, 2.4); if (!A.px) dot(g, "#fff3cf", 6, -51.8, 0.9); } },

  tengxi: { under: true, /* 两个发髻各夹一片叶子、叶子裙、藤杖；跑起来叶子一颤一颤 */
    leg: ["#efd2b0", 5, "#5c7d3c", "#8fd06a"], arm: (C) => ({ col: C.cloak, w: 5.8, fore: C.skin }),
    back: (g, C, A) => cape(g, A, C.cloakDark, 25, 18, { hem: "leaf" }),
    skirt(g, C, A) { skirt(g, A, C.cloakDark, { len: 15, out: 4.4, x0: -9.6, x1: 10.4, hem: "leaf", n: 4 }); const S = skirt(g, A, C.cloak, { len: 11, out: 4, x0: -9.6, x1: 10.4, hem: "leaf", n: 5 }); for (const t of [0.3, 0.5, 0.7, 0.9]) S.fold(t, "#8fc46a", 1.2, 0.2, 1); },
    torso(g) { shaded(g, "#e9f0cf", "M-9 -28L-8 -56L9 -56L10 -28Z"); fill(g, "#b98a4a", "M-10 -36h21v3.6h-21z"); fill(g, "#8fd06a", "M4 -35Q9 -38 12 -33Q8 -30 4 -35Z"); },
    head(g, C, A) { const v = clamp((A.s.vy || 0) / 900, -0.5, 0.5), sw = Math.sin(A.an * (4 + A.run * 9)) * (0.1 + A.run * 0.16);
      const bun = tone(C.hair, 0.16), gap = tone(C.hair, -0.45); for (const [x, y, r] of [[-10.6, -79, 6], [9.6, -82.4, 5.4]]) { dot(g, gap, x * 0.94, y + 1.2, r + 0.8); dot(g, bun, x, y, r); } face(g, C); eye(g, A, { ...ROUND, brow: C.hair, by: -72.6, tilt: 0.5, blush: true, mouth: "M8 -61.6Q10 -59.6 12 -61.6" }); cap(g, C); line(g, gap, 1.3, "M-9 -76.6Q-1 -84 9 -78.6"); fill(g, C.hair, "M-11.4 -72L-11.6 -60L-5.6 -67ZM3 -82L15.6 -73.6L11 -73.4L6 -70.6L2 -75Z");
      for (const [x, y, r] of [[-12, -82.6, -0.7], [10, -85.6, 0.35]]) { g.save(); g.translate(x, y); g.rotate(r + sw - v * Math.sign(r)); fill(g, "#8fd06a", "M0 0Q-7.4 -7 0 -16Q7.4 -7 0 0Z"); line(g, "#4f8a52", 1.1, "M0 0L0 -11.6"); g.restore(); }
      dot(g, "#ffffff", -4.6, -79.6, 2.7); dot(g, "#f3d27a", -4.6, -79.6, 1.2); },
    over(g) { fill(g, "#7dbb5c", "M-12 -44.6Q-11.4 -58.4 1 -58.4Q12.6 -57.6 13.4 -45.6L7.4 -48L3 -41.4L-2 -48L-7 -41.4Z"); line(g, "#a9dc86", 1.2, "M3 -56L3 -45M-6 -55L-7 -45M10 -55L10.6 -48"); } },

  chenluo: { under: true, /* 睡乱了的黑发、金边单片镜（链子垂到胸口）；紫红学士长衫，奶白领巾，沙金披肩别着菱形扣；一只手背在后面托着那本神阶书 */
    leg: ["#332c42", 5.2, "#7a4a32", "#e0b45e"], arm: (C) => ({ col: C.cloak, w: 5.9, cuff: "#f4e8cf" }),
    back(g, C, A) { cape(g, A, "#8a5f28", 42, 23, { hem: "rag", n: 3, x0: -10, x1: 4 }); cape(g, A, "#c4913f", 35, 19, { hem: "flat", x0: -10, x1: 1, trim: ["#f3d88c", 1.8] }); },
    off(g, C, A, h, a, k) { g.save(); g.translate(h[0] - 1, h[1] - 1); g.rotate(-0.16 + A.P.lean * 0.6); if (k !== 1) g.scale(k, 1); fill(g, "#5e1f2f", "M-9.6 -9.4h15.6q2 0 2 2v14.6q0 2 -2 2h-15.6z"); fill(g, "#f6ecd2", "M-9.4 6.2h15.4v2.4h-15.4z"); fill(g, "#8c2f40", "M-9.6 -9.4h15.6q2 0 2 2v13.2h-17.6z"); line(g, "#f3d88c", 1.5, "M-7.4 -7.2h13.4v10.8h-13.4z"); fill(g, "#f3d88c", "M-0.7 -5.4l3 3.6l-3 3.6l-3 -3.6z"); g.restore(); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 18, out: 3.4, x0: -10, x1: 11, trim: ["#e8c26a", 2], folds: [0.3, 0.46], slit: [0.6, 0.6], n: 5 }); S.fold(0.82, C.cloakDark, 1.2, 0.2, 0.9); },
    torso(g, C, A) { shaded(g, C.cloak, "M-10 -28L-9 -56L10 -56L11.2 -28Z"); fill(g, C.cloakDark, "M4.4 -52L9.6 -52L10.4 -37L5 -37Z"); if (!A.px) { dot(g, "#f3d88c", 6.8, -44.6, 1.1); dot(g, "#f3d88c", 7, -40.4, 1.1); } fill(g, "#5b3524", "M-10.4 -37h22.2v5.2h-22.2z"); fill(g, "#f3d88c", "M5 -39l4.4 4.6l-4.4 4.6l-4.4 -4.6z"); fill(g, "#5b3524", "M5 -36.4l1.9 2l-1.9 2l-1.9 -2z"); },
    head(g, C, A) { locks(g, "chenluo", C.hair, "back", { px: A.px, lite: "#c98a5a" }); face(g, C); ear(g, C.skin, A.px); g.fillStyle = "rgba(255,247,220,0.62)"; g.beginPath(); g.arc(8.8, -66.6, 4.4, 0, 7); g.fill(); eye(g, A, { ...CALM, x: 9, y: -66.4 }); if (!A.px) { line(g, "#2b2328", 1.5, "M4.4 -73L9.6 -73.6"); line(g, "rgba(110,50,46,0.75)", 1.1, "M7.4 -59.4Q9.6 -58.4 11.8 -59.8"); }
      locks(g, "chenluo", C.hair, "top", { px: A.px, lite: "#c98a5a" }); g.strokeStyle = "#a87a24"; g.lineWidth = A.px ? 0.1 : 2.6; g.beginPath(); g.arc(8.8, -66.6, 4.8, 0, 7); g.stroke(); g.strokeStyle = "#f6d679"; g.lineWidth = A.px ? 2 : 1.6; g.beginPath(); g.arc(8.8, -66.6, 4.8, 0, 7); g.stroke(); if (!A.px) { line(g, "#f6d679", 1.2, "M4 -66.8L-1 -67.6"); line(g, "rgba(255,255,255,0.9)", 1.1, "M6.4 -68.8Q7.2 -70 8.6 -70.2"); } },
    over(g, C, A) { fill(g, "#c4913f", "M-13.4 -43Q-13.6 -58.6 0.6 -58.2Q13.8 -58.2 14.2 -45.4L9.6 -49.6L4 -41L-3 -46.4L-8 -39.6Z"); fill(g, SHADE, "M-13.4 -43Q-13.6 -58.6 0.6 -58.2Q-5.6 -54 -5.6 -43L-8 -39.6Z"); line(g, "#f3d88c", 1.5, "M-13.4 -43L-8 -39.6L-3 -46.4L4 -41L9.6 -49.6L14.2 -45.4"); fill(g, "#f4e8cf", "M-3.6 -59.4Q5 -55.4 12.6 -59.6L12 -54.2L8.8 -53L9.6 -46.4L6.2 -48L3.4 -45.6L4 -53Z"); if (!A.px) { line(g, "#d8c49a", 1, "M8.8 -53L4 -53M6.4 -52.4L6.2 -48.4"); line(g, "#f6d679", 1, "M7 -62.4Q0.6 -58 3 -51.6"); } fill(g, "#f3d88c", "M6.4 -56l2.6 2.8l-2.6 2.8l-2.6 -2.8z"); } },

  kairi: { under: true, /* 尖耳、金冠、长发、白绒领、王袍 */
    leg: ["#e6dfcc", 5.6, "#8a6a2a", "#e8c45a"], arm: (C) => ({ col: C.cloak, w: 6, cuff: C.blade }),
    back(g, C, A) { cape(g, A, "#24563f", 50, 27, { trim: ["#c9a24c", 3.4], n: 3 }); cloth(g, A, C.hair, A.H(-12, -70), A.H(-1, -66), A.P.hairA - 0.45, 32, 9, { wave: 0.1, curl: 0.2, folds: [0.5] }); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 13, out: 2.8, trim: [C.blade, 2.4] }); S.fold(0.56, C.blade, 2.2); },
    torso(g, C) { shaded(g, C.cloak, "M-10.4 -28L-9 -56L10 -56L11.6 -28Z"); line(g, C.blade, 2.2, "M2 -54L2 -33"); fill(g, C.blade, "M-10.8 -36h22.6v4.6h-22.6z"); dot(g, "#eafff0", 2, -33.6, 2.3); },
    head(g, C, A) { face(g, C); eye(g, A, { ...STERN, brow: tone(C.hair, -0.45), tilt: 0.8, mouth: "M9 -60.8L12 -61.2" }); cap(g, C); fill(g, C.hair, "M-11.6 -72L-12.6 -55L-6 -58L-4 -71ZM2 -80L14.8 -73.4L9 -73.4L4 -70.6Z"); fill(g, C.skin, "M-3 -69L-17.4 -76.6L-5 -61.6Z"); line(g, tone(C.skin, -0.2), 1.2, "M-5 -67L-12.4 -72.4");
      fill(g, "#f3d27a", "M-11 -76L-12.4 -88.4L-6 -82L0 -91.4L6 -83L12.4 -88.4L11 -76Z"); fill(g, "#b98a2c", "M-11.2 -78.2h22.4v3.2h-22.4z"); dot(g, "#3fbf7f", 0, -82, 2.1); dot(g, "#ffffff", -12.4, -88.4, 1.3); dot(g, "#ffffff", 0, -91.4, 1.4); dot(g, "#ffffff", 12.4, -88.4, 1.3); },
    over(g) { fill(g, "#f4efe2", "M-13.4 -49.6Q-13.6 -60.4 1 -58.6Q14.4 -60.4 14.6 -49.6Q10.4 -45.6 5.4 -48.6Q1 -44.6 -4 -48.6Q-9 -45.6 -13.4 -49.6Z"); fill(g, "#3a3a3a", "M-9 -54.4h2v3.4h-2zM-3 -53.4h2v3.4h-2zM3.4 -54h2v3.4h-2zM9 -54.4h2v3.4h-2z"); } },

  gaoerde: { /* 旧面具遮着半张脸、叠片甲、长盾、短矛 */
    leg: ["#4b4033", 7.4, "#2f2820", "#8b8f98"], arm: (C) => ({ col: C.cloak, w: 7, cuff: "#8b8f98" }), shield: true,
    back: (g, C, A) => cape(g, A, C.cloakDark, 27, 20),
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 11, out: 2.8, x0: -12, x1: 13, trim: ["#3a2f22", 2] }); for (const t of [0.34, 0.56, 0.78]) S.fold(t, "#3a2f22", 1.4); },
    torso(g, C) { shaded(g, C.cloak, "M-12.4 -27L-12 -56L13 -56L13.6 -27Z"); shaded(g, "#969ba5", "M-11.4 -57L13.4 -57L12.6 -34L-11.4 -34Z"); line(g, "#6b6f79", 1.4, "M-11 -51h23.6M-11 -46h23.6M-11 -41h23.6"); fill(g, "#3a2f22", "M-12.8 -36h26.6v5.4h-26.6z"); fill(g, "#c9a24c", "M0 -37h6.4v7.4h-6.4z"); },
    head(g, C, A) { face(g, C); fill(g, C.hair, "M-10.4 -60L-12.6 -74Q-8 -84 3 -83Q12.6 -82 14.6 -74L6 -76L-4 -73L-5 -61Z"); fill(g, "#ddd2ba", "M1 -74.6L14.4 -74.6L15.4 -63L10.4 -55.4L4 -56.4L0.8 -64Z"); fill(g, "rgba(90,70,40,0.22)", "M1 -74.6L5 -74.6L4.6 -56.4L4 -56.4L0.8 -64Z"); line(g, "#8f8268", 1.2, "M11 -73.6L8.6 -68.6M6 -60L11 -60"); line(g, "#4b3a28", 1.7, "M1.4 -70.6L-11 -72.6"); if (A.px) pin(g, A, 9, -67.8, 2, 1, "#1b1830", "#ddd2ba"); else { g.fillStyle = "#1b1830"; g.fillRect(6.6, -69, 4.8, 2.4); } /* 面具上只有一道眼缝，别画成眼睛 */ },
    cap(g) { fill(g, "#a6abb5", "M-8 3Q-9 -7.4 0 -8Q8.6 -7.4 8 3Q0 6 -8 3Z"); line(g, "#6b6f79", 1.4, "M-8 -1.4Q0 1.6 8 -1.4"); } },

  yangu: { under: true, /* 种地的打扮：一顶竹斗笠，陶红短褂露着麻布里子，袖子挽到胳膊肘，靛蓝腰带上挂个酒葫芦，裤腿打着绑腿；只有一边肩上留着一小块石甲 */
    leg: ["#4f4338", 6.2, "#8a6440", "#e2cfa2"], arm: (C) => ({ col: C.cloak, w: 6.6, fore: C.skin }),
    back(g, C, A) { const p = A.H(-11, -60), a = A.P.hairA; strand(g, A, shade(C.hair, "#120c1e", 0.3), p, a, 15, 5, 1.6, { wave: 0.2, curl: 0.3 }); dot(g, "#d8553a", p[0], p[1], 2.4); strand(g, A, "#39508a", A.T(-8, -34), A.P.cloak + 0.1, 19, 4.6, 4, { wave: 0.22, ph: 0.5 }); strand(g, A, "#2a3a68", A.T(-8, -34), A.P.cloak + 0.42, 15, 4.2, 3.6, { wave: 0.22, ph: 1.4 }); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 13.4, out: 4.6, x0: -11.4, x1: 12.4, trim: [C.cloakDark, 2], folds: [0.34], slit: [0.6, 0.7], n: 5 }); S.fold(0.82, C.cloakDark, 1.2, 0.2, 0.9); },
    torso(g, C, A) { shaded(g, C.cloak, "M-12 -27L-11 -56L12 -56L13.2 -27Z"); fill(g, "#f3e6c6", "M0.4 -56L10.6 -56L6 -41.6Z"); line(g, C.cloakDark, 2, "M11 -56L-3 -36M0.4 -56L5.8 -43.4"); fill(g, "#39508a", "M-12 -37.4h25v6h-25z"); if (!A.px) line(g, "#7d97d0", 1.1, "M-11.4 -35.8h23.6"); },
    head(g, C, A) { hat(g, "back", A); locks(g, "yangu", C.hair, "back", A); face(g, C); eye(g, A, { ...CALM, y: -65.8, low: 0.8 }); if (!A.px) { line(g, shade(C.hair, "#120c1e", 0.2), 1.9, "M5 -69.6L12 -69"); line(g, "rgba(110,50,46,0.75)", 1.2, "M7 -59.2Q9.4 -58.6 11.8 -59.6"); } ear(g, C.skin, A.px); locks(g, "yangu", C.hair, "top", A); line(g, "#d8553a", A.px ? 2 : 1.5, "M-6.6 -74Q-4.6 -62 4.4 -56.2"); hat(g, "front", A); },
    over(g, C, A) { fill(g, "#7a4a22", "M5.6 -31.6L9.4 -31.6L9.8 -29.2L5.2 -29.2Z"); fill(g, "#8a5a22", "M2.6 -20.6a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM4.4 -27a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z"); fill(g, "#e3a94e", "M3.4 -20.8a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0 -8.2 0ZM5.2 -27.2a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z"); line(g, "#d8553a", 1.6, "M5 -24.6L10.4 -24.6"); if (!A.px) dot(g, "#fbe0a2", 9, -22.4, 1.2); },
    cap(g, C, A) { g.scale(0.94, 0.94); fill(g, "#6b6157", "M-9.8 5L-10.4 -3.4L-4.6 -8.8L4.4 -6.8L7.4 1.4L4.4 6.8L-2 7.6Z"); fill(g, "#b3a797", "M-8.6 4L-9 -3L-4 -7.4L3.8 -5.6L6.2 1.2L3.8 5.6L-1.8 6.2Z"); fill(g, "#d8cdbb", "M-9 -3L-4 -7.4L3.8 -5.6L6.2 1.2L4.4 0.4L2.4 -3.8L-3.4 -5.2L-7.6 -1.4Z"); if (!A.px) { g.save(); g.translate(-0.2, 0); g.scale(0.78, 0.82); spiral(g, "#6b6157", 1.6); g.restore(); } else fill(g, "#7d7265", "M-5 -4h7v6h-5v-2h2v-2h-4z"); } }, /* 石甲上刻的回纹跟岩心那块金甲一样 */

  meimo: { thin: true, /* 记事的人：墨蓝长衫、宽袖子，背上捆着一摞书，头发拿一支小笔别着 */
    leg: ["#2c3148", 5.4, "#1d2030", "#46506f"], arm: (C) => ({ col: C.cloak, w: 5.8, wide: 6.4, trim: "#efe6d2" }),
    back(g, C, A) { strand(g, A, "#c8476a", A.H(-8, -80), A.P.hairA - 0.3, 19, 3, 2.4, { wave: 0.2 }); const p = A.T(-17, -45), q = A.T(-17, -55); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]) + D - 0.08);
      for (const [y, h, c, e] of [[8, 6, "#4d5a80"], [2, 5, "#7a6a4a"], [-4.6, 6, "#7a4a4a"], [-11.4, 6, "#5a4a3a"]]) { g.fillStyle = tone(c, -0.35); g.fillRect(-7.6, y - 0.6, 14.4, h + 1.2); g.fillStyle = c; g.fillRect(-7.6, y, 14, h); g.fillStyle = "#efe3c4"; g.fillRect(-6.6, y + 1.3, 11.6, h - 2.6); void e; }
      fill(g, "#1a1418", "M-8.6 -12.6L0 -12.6L-1.6 -9L-4 -9.4L-5.4 -5.6L-8.6 -5.4Z"); line(g, "#e88a4a", 1.1, "M0 -12.4L-1.6 -8.8L-4 -9.2L-5.4 -5.4"); seg(g, "#c9a26a", 1.8, [0.4, -12.4], [0.4, 14.6]); g.restore(); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 21, out: 2.4, folds: [0.34, 0.66], trim: [tone(C.cloak, -0.35), 1.7] }); S.fold(0.8, tone(C.cloak, 0.18), 1.2); for (const [t, k, r] of [[0.3, 0.8, 2.1], [0.42, 0.9, 1.2], [0.74, 0.86, 1.6]]) { const p = S.at(t, k); dot(g, "#1d2030", p[0], p[1], r); } },
    torso(g, C) { shaded(g, C.cloak, "M-10.4 -27L-9 -56L10 -56L11.6 -27Z"); fill(g, "#efe6d2", "M-1 -56L9 -56L4 -43Z"); line(g, C.cloakDark, 1.7, "M9 -56L-4 -36M-1 -56L4.6 -45"); fill(g, "#c8476a", "M-10.4 -35.4h21.8v4.6h-21.8z"); fill(g, "#a43656", "M5.6 -31l4 0l1.4 10.4l-3.8 0.8z"); line(g, "#c9a26a", 1.7, "M-8.6 -55L10 -37"); },
    head(g, C, A) { fill(g, tone(C.hair, 0.1), "M-12.8 -81.6a5.2 5.2 0 1 0 10.4 0a5.2 5.2 0 1 0 -10.4 0Z"); face(g, C); eye(g, A, { ...CALM, brow: C.hair, by: -71.6, tilt: 0.3, mouth: "M6 -60.4L10 -60.6" }); cap(g, C); fill(g, C.hair, "M-11.6 -72L-12.2 -57.6L-7.6 -59.6L-5.6 -68ZM1 -82L14 -75L14.4 -68L10.6 -73.2L4 -74.8Z"); line(g, tone(C.hair, 0.28), 1.3, "M-6 -78.4Q0 -81.6 6 -79.4"); line(g, "#8a6a48", 1.9, "M-15.6 -86.4L0.6 -77.4"); fill(g, "#efe6d2", "M-15 -87.6L-20.4 -89.8L-16.6 -85Z"); dot(g, "#c8476a", -2.2, -79, 1.7); if (!A.px) line(g, "#3a3f58", 1.6, "M1.6 -61.6L4.8 -63"); } },

  huona: { /* 被改封到东北海边最穷的地方：旧军大衣洗得发白，扣子是木头的，一颗不少；一边铁肩甲，背上插着旧船帆拼的旗，腰上挂着洛因给的刻木 */
    leg: ["#cdc2ab", 5.8, "#2c2a31", "#6d5136"], arm: (C) => ({ col: C.cloak, w: 6.4, cuff: "#9a4030" }),
    back(g, C, A) { const n = A.s.win ?? 5, a = A.T(-7, -24), b = A.T(-19, -103), k = (v) => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; if (A.s.flag === "hand") { const o = A.T(-7, -34); g.save(); g.translate(o[0] + 7, o[1] + 34); sabreHip(g, C); g.restore(); } if (A.s.flag && A.s.flag !== "back") return; /* 旗在手里、插在地上的时候背上没有 */
      drawFlag(g, { p: k(0.985), q: k(0.67), ang: 2.62 + A.run * 0.62 + (A.back ? -1.5 : 0) + A.P.lean * 0.4, len: 37, an: A.an, run: A.run, n, px: A.px ? (x, y, c, u) => pin(g, A, x, y, 1, 3, c, u) : false }); drawPole(g, a, b, { px: !!A.px }); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 17.6, out: 3.2, x0: -11, x1: 12, trim: ["#8ea2b8", 2.2] }); S.fold(0.26, SHADE, 1.5, 0.2, 0.92); const q = [S.at(0.6, 0.26), S.at(0.47, 1), S.at(0.69, 1)]; fill2(g, "#8a392b", q); seg(g, "#22374f", 1.3, q[1], q[0], q[2]); /* 前襟开着，露出里子 */
      const p = S.at(0.84, 0.02), w = Math.sin(A.an * 2.2) * 0.07 + (A.P.cloak - D) * 0.3; g.save(); g.translate(p[0], p[1]); g.rotate(w); line(g, "#c2432f", 1.3, "M0 -1L0 4"); fill(g, "#7a5230", "M-3.6 3.6L3.6 3.2L4 14L-3.2 14.4Z"); fill(g, "#d9ae74", "M-2.6 4.5L2.7 4.2L3 13L-2.3 13.4Z"); if (!A.px) line(g, "#7a4a26", 1.1, "M-2.2 6.2L0.6 6M-2.2 8.2L0.6 8M-2.1 10.2L0.7 10M-2.1 12L0.7 11.8"); g.restore(); }, /* 刻木：一块刻着道道的木头，跟着步子晃 */
    torso(g, C, A) { shaded(g, C.cloak, "M-11 -27L-9.6 -56L10.6 -56L12.2 -27Z"); fill(g, "#4c6c90", "M-1.6 -55.6L10.4 -55.6L10.2 -38L2 -38Z"); line(g, "#5f4631", 2.7, "M-9 -54L10.4 -39"); if (!A.px) line(g, "#8a6a48", 0.9, "M-8.4 -54.4L10.8 -39.6");
      for (const y of [-52, -47.2, -42.4]) { dot(g, "#cda36a", 0.4 + (y + 52) * 0.16, y, 1.35); dot(g, "#cda36a", 8.8, y, 1.35); } fill(g, "#33261f", "M-11.6 -37h24v5.2h-24z"); fill(g, "#a6aeb9", "M2.6 -37.8h6.8v6.8h-6.8z"); fill(g, "#33261f", "M4.4 -36h3.2v3.2h-3.2z"); },
    head(g, C, A) { const dk = shade(C.hair, "#120c1e", 0.34); locks(g, "huona", C.hair, "back", { px: A.px, lite: "#f0a070" }); face(g, C); fill(g, shade(C.hair, C.skin, 0.26), "M-9.6 -72.6Q-11 -64 -7.6 -58L-4.8 -59.4Q-5.6 -62.4 -4.8 -65L-1.4 -64.6L0.6 -62.4L1.6 -73.4Z"); ear(g, C.skin, A.px); eye(g, A, { ...STERN, y: -66.8, low: 0.2 }); if (!A.px) { line(g, dk, 2, "M5 -71.2L12.2 -70.2"); line(g, "rgba(110,50,46,0.8)", 1.2, "M8 -60.2L12 -60.6"); } else pins(g, A, 8.6, -70.4, [[-1, 0], [0, 0], [1, 0]], dk, C.skin);
      locks(g, "huona", C.hair, "top", { px: A.px, lite: "#f0a070" }); }, /* 短发往后梳得整整齐齐，两鬓剃短 */
    over(g, C) { fill(g, C.cloakDark, "M-9.4 -58.8Q-10.4 -54 -8 -50.8L4 -52.4L11.4 -51.4Q13 -55 11.4 -58.6Q3 -53.8 -9.4 -58.8Z"); fill(g, "#b0432f", "M5.4 -55.9Q9 -56.4 11.6 -58L11.8 -52.6L6 -52.6Z"); dot(g, "#cda36a", 8.8, -54.4, 1.1); },
    cap(g) { fill(g, "#5c636e", "M-9.6 4Q-11.2 -7.6 0 -9.6Q10.8 -8 9.8 3.4Q0 8.4 -9.6 4Z"); fill(g, "#8d95a1", "M-8.4 2.4Q-9.4 -6.8 0 -8.4Q9 -7 8.4 2Q0 6 -8.4 2.4Z"); fill(g, "#b9c1cb", "M-6.6 -3.4Q-5 -7.2 0.6 -7.4Q4.4 -7 5.6 -4.4Q-0.6 -6 -6.6 -3.4Z"); line(g, "#5c636e", 1.3, "M-8.2 0.2Q0 4 8.2 -0.2"); dot(g, "#4b515b", -5.6, 1.9, 0.9); dot(g, "#4b515b", 0, 3.4, 0.9); dot(g, "#4b515b", 5.6, 1.6, 0.9); } },

  beike: { /* 守城的人：米白罩衣套在青灰棉甲外面，胸前绣着桥和灯；灯火色的围巾，腰上挂着一小袋粮 */
    leg: ["#6b5a48", 6, "#3a2f28", "#8a7256"], arm: () => ({ col: "#4c6670", w: 6.4, cuff: "#8a6a48" }),
    back(g, C, A) { const p = A.T(-6, -55), a = A.P.hairA * 0.5 + A.P.cloak * 0.5; strand(g, A, "#c8642a", p, a - 0.14, 23, 5.8, 4.6, { wave: 0.2, ph: 1.1 }); strand(g, A, "#f08a3c", p, a + 0.16, 28, 6, 4.8, { wave: 0.22 }); },
    skirt(g, C, A) { skirt(g, A, "#3c525b", { len: 15, out: 3.6, x0: -11.6, x1: 12.4 }); const S = skirt(g, A, C.cloak, { len: 11.6, out: 3, x0: -10.6, x1: 11.6, trim: ["#4c6670", 2], slit: [0.56, 0.68] }); S.fold(0.3, SHADE, 1.5, 0.2, 0.92); S.fold(0.84, SHADE, 1.3, 0.2, 0.92); },
    torso(g, C, A) { shaded(g, "#4c6670", "M-11.6 -27L-10.4 -56L11.4 -56L12.8 -27Z"); shaded(g, C.cloak, "M-9.8 -27L-7.4 -56.4L9 -56.4L11.2 -27Z"); if (!A.px) line(g, "#3c525b", 1, "M-10.6 -50L-8.4 -50M-10.8 -44L-9 -44"); bridgeMark(g, 2.2, -44.8, A.px ? 1 : 0.9); fill(g, "#5b4230", "M-11.8 -36.8h24.4v5h-24.4z"); fill(g, "#d9a24c", "M1.2 -37.6h5.8v6.4h-5.8z"); },
    head(g, C, A) { const dk = shade(C.hair, "#120c1e", 0.32); locks(g, "beike", C.hair, "back", { px: A.px, lite: "#f0cf8a" }); face(g, C); ear(g, C.skin, A.px); eye(g, A, { ...CALM, y: -66.2, low: 0.35 }); if (!A.px) { line(g, dk, 1.9, "M5.2 -71.2L12 -70.4"); line(g, "rgba(110,50,46,0.75)", 1.2, "M7.6 -60Q9.6 -59.4 11.8 -60.2"); } else pins(g, A, 8.6, -70.4, [[-1, 0], [0, 0], [1, 0]], dk, C.skin); locks(g, "beike", C.hair, "top", { px: A.px, lite: "#f0cf8a" }); },
    over(g, C, A) { fill(g, "#c8642a", "M-9.8 -59.6Q-11.6 -54 -8.6 -49.6Q2 -45.4 11.8 -50.2Q14 -55 11.8 -59Q3 -54.6 -9.8 -59.6Z"); fill(g, "#f08a3c", "M-9.2 -58.8Q-10.4 -55 -8.4 -52.2Q2 -48.2 11.6 -52.8Q12.8 -56 11.4 -58.4Q3 -53.6 -9.2 -58.8Z"); if (!A.px) line(g, "#ffb878", 1.1, "M-6.6 -55.4Q2 -51.6 9.8 -55");
      fill(g, "#8a6a3c", "M-9.6 -33L-4 -33L-2.8 -29.6Q-0.6 -22.6 -4.4 -20.4Q-9.6 -19 -12 -22Q-13.4 -26.4 -10.6 -29.8Z"); fill(g, "#dcc088", "M-9.4 -31L-4.4 -31L-3.8 -29Q-1.8 -23.4 -5 -21.6Q-9.2 -20.4 -11 -22.8Q-12 -26.2 -9.8 -29.2Z"); line(g, "#8a5a2a", 1.5, "M-10 -30.2L-3.8 -30.2"); if (!A.px) line(g, "#b98a3c", 1.3, "M-7.6 -22.6L-7 -27.6M-7.2 -25.4L-9 -27M-7.2 -25.4L-5 -26.8"); } },

  feier: { under: true, /* 封地上的老领主：白头发往后拢、在脖子后面扎一小把，长眉毛，尖耳朵；深蓝长衣滚旧金边，前面开衩露出米白里衬，披肩别一颗扣子，腰上一串门钥匙；一手拐杖，一手提灯 */
    leg: ["#2a3040", 5.2, "#1c202c", "#5a6a8a"], arm: (C) => ({ col: C.cloak, w: 5.8, wide: 6.4, trim: "#d8c48a" }),
    back(g, C, A) { cape(g, A, C.cloakDark, 42, 22, { trim: ["#d8c48a", 1.9] }); strand(g, A, tone(C.hair, -0.1), A.H(-10.6, -58.6), A.P.hairA - 0.25, 19, 6, 2.2, { wave: 0.14 }); const t = A.H(-11.4, -58.8); dot(g, "#c8a24c", t[0], t[1], 2.3); },
    off(g, C, A, h) { lantern(g, h[0], h[1], A.an, 0, !!A.px, A.s.M && A.s.st === "attack" && (A.s.M.lamp || A.s.M.turn) ? 1 : 0); },
    skirt(g, C, A) { skirt(g, A, "#e6dfcc", { len: 20, out: 1.6, x0: -6, x1: 10, shade: false }); const S = skirt(g, A, C.cloak, { len: 22, out: 2.8, x0: -10.2, x1: 11.2, trim: ["#d8c48a", 1.9], folds: [0.22, 0.42], slit: [0.7, 0.72], n: 6 }); S.fold(0.88, C.cloakDark, 1.2, 0.15, 0.92); },
    torso(g, C, A) { shaded(g, C.cloak, "M-10.2 -28L-9 -56L10 -56L11.2 -28Z"); fill(g, "#e6dfcc", "M-0.4 -56L7 -56L3.6 -46Z"); line(g, "#d8c48a", 1.5, "M3.6 -46L3.6 -36"); fill(g, C.cloakDark, "M-10.6 -36h22.6v4.6h-22.6z"); dot(g, "#d9ad4e", 4, -33.7, 2.3); if (!A.px) dot(g, "#fff0c0", 3.4, -34.4, 0.7); },
    head(g, C, A) { locks(g, "feier", C.hair, "back", { px: A.px, lite: "#ffffff" }); face(g, C); eye(g, A, { ...CALM, y: -66, low: 0.4 }); if (!A.px) { line(g, "rgba(120,66,42,0.5)", 0.9, "M4.6 -63.2Q6.2 -61.6 5.9 -59.4M10.8 -63.4L12.7 -62.6M8.4 -76.4Q10.4 -76.8 12 -76"); line(g, "rgba(110,50,46,0.75)", 1.1, "M7.6 -58.6Q9.6 -59.8 11.7 -59"); }
      locks(g, "feier", C.hair, "top", { px: A.px, lite: "#ffffff" }); longEar(g, C.skin, A.px); oldBrow(g, tone(C.hair, 0.4), A.px); },
    over(g, C, A) { fill(g, tone(C.cloak, 0.13), "M-13 -44Q-13.6 -58.8 1 -58.6Q14 -58.2 14 -44.6L8.6 -47.6L3.6 -40.6L-3.6 -45L-8.4 -40.8Z"); fill(g, SHADE, "M-13 -44Q-13.6 -58.8 1 -58.6Q-5 -54 -5 -43.6L-8.4 -40.8Z"); line(g, "#d8c48a", 1.6, "M-13 -44L-8.4 -40.8L-3.6 -45L3.6 -40.6L8.6 -47.6L14 -44.6"); fill(g, C.cloakDark, "M-4 -59.6Q4 -55.6 11.6 -59.8L11 -54.8Q4 -52 -3.2 -55Z"); dot(g, "#d9ad4e", 4.6, -53.4, 2.3); if (!A.px) dot(g, "#fff0c0", 4, -54.1, 0.7);
      const w = Math.sin(A.an * (3 + A.run * 9)) * (0.05 + A.run * 0.16); g.save(); g.translate(-3.6, -32); g.rotate(w); line(g, "#d9ad4e", A.px ? 2 : 1.4, "M0 0L-0.8 5"); g.strokeStyle = "#d9ad4e"; g.lineWidth = A.px ? 2 : 1.5; g.beginPath(); g.arc(-0.9, 7.8, 2.6, 0, 7); g.stroke(); line(g, "#f0cf80", A.px ? 2 : 1.6, "M-2.4 10L-3.8 17M-3.8 17h-2.2M-0.8 10.4L-0.4 18M-0.4 18h2.2M0.8 9.8L2.8 15"); g.restore(); } },
  luoyin: { /* 办学堂的人：米白衬衣、砖红旧马甲，外袍走得急落下了；腰上一个鼓鼓的大钱袋，斜挎一串铜钱，背上一卷书，耳朵上夹着半截粉笔 */
    leg: ["#5a4a42", 5.8, "#3a2c26", "#8a6a50"], arm: () => ({ col: "#f0e4cc", w: 6, cuff: "#b9a582" }),
    back(g, C, A) { strand(g, A, tone(C.hair, -0.12), A.H(-11, -62), A.P.hairA - 0.2, 17, 7, 2.4, { wave: 0.18 }); const t = A.H(-11.4, -62.4); dot(g, "#c2583f", t[0], t[1], 2.5); const p = A.T(-15, -45), q = A.T(-15, -55); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]) + D - 0.24);
      for (const [y, c] of [[-10.6, "#efe3c4"], [-3.6, "#7d9a7a"], [3.4, "#efe3c4"]]) { g.fillStyle = tone(c, -0.55); g.fillRect(-9, y - 0.8, 15, 7.6); g.fillStyle = c; g.fillRect(-8, y, 13, 6); g.fillStyle = SHADE; g.fillRect(-8, y + 3.6, 13, 2.4); dot(g, "#b98a58", 5, y + 3, 3); if (!A.px) dot(g, "#f6ecd2", 5, y + 3, 1.7); } line(g, "#5f4631", 2, "M-2.4 -12.4L-2.4 11"); g.restore(); },
    skirt(g, C, A) { const S = skirt(g, A, "#f0e4cc", { len: 9, out: 2, x0: -11, x1: 12, hem: "wave", n: 3, trim: ["#cbb893", 1.5] }); S.fold(0.36, "#cbb893", 1.2, 0.1, 0.9); S.fold(0.7, "#cbb893", 1.2, 0.1, 0.9); },
    torso(g, C, A) { shaded(g, "#f0e4cc", "M-11 -27L-9.6 -56L10.6 -56L12 -27Z"); fill(g, C.cloak, "M-11.4 -25L-10 -56L0.6 -56L4.4 -38L2.8 -25Z"); fill(g, C.cloak, "M11 -56L12.8 -25L9.6 -25L8 -38L9 -56Z"); fill(g, tone(C.cloak, -0.22), "M-11.4 -25L-10 -56L-5.6 -56L-6.4 -25Z"); line(g, C.cloakDark, 1.7, "M0.6 -56L4.4 -38L2.8 -25M9 -56L8 -38L9.6 -25"); if (!A.px) { line(g, tone(C.cloak, 0.28), 1, "M-0.6 -54L2.8 -38.4"); line(g, "#b9a582", 1.1, "M4.8 -54L6.6 -40"); } fill(g, "#4a3226", "M-11.8 -36.4h24.4v4.6h-24.4z");
      line(g, "#c2432f", 1.6, "M-9 -54.6L10.6 -36"); for (let i = 0; i < 5; i++) { const x = -5.6 + i * 3.7, y = -51.2 + i * 3.45; dot(g, "#5a2f16", x, y, 2.9); dot(g, "#eda95a", x, y, 2.2); if (!A.px) { dot(g, "#ffdd9a", x - 0.6, y - 0.7, 0.8); dot(g, "#5a2f16", x, y, 0.8); } } },
    head(g, C, A) { const dk = shade(C.hair, "#120c1e", 0.3); locks(g, "luoyin", C.hair, "back", { px: A.px, lite: "#c98f5c" }); face(g, C); ear(g, C.skin, A.px); eye(g, A, { ...CALM, brow: null }); if (!A.px) { line(g, dk, 1.9, "M4.8 -72.8Q8 -75 11.6 -73"); line(g, "#a9785a", 1, "M8 -59.4L11 -59.6"); } fill(g, dk, "M5.6 -60.6Q7.6 -63.4 9.2 -62.4Q11 -63.2 12.4 -60.8Q9.4 -61.4 5.6 -60.6Z"); fill(g, C.hair, "M7 -57Q9.4 -57.6 11.6 -57.2L9.4 -52.2Z");
      locks(g, "luoyin", C.hair, "top", { px: A.px, lite: "#c98f5c" }); fill(g, "#d9d2c8", "M-7.4 -73Q-9.4 -67 -8.6 -60.4Q-6.8 -64 -6.4 -67.4Q-5.8 -71 -4 -73.4Z"); line(g, "#7a5b44", 3.4, "M-5.8 -68.6L-0.4 -70.6"); line(g, "#fbf6ea", 2, "M-5.8 -68.6L-0.4 -70.6"); },
    over(g, C, A) { fill(g, "#4a2a1c", "M-3.4 -32.6Q-7 -26 -6 -20.4Q-4.6 -14.6 1.4 -14.8Q7.6 -15.2 8 -21Q8 -27 4.6 -32.6Z"); fill(g, "#b4743e", "M-2.6 -31.4Q-5.6 -25.6 -4.8 -20.6Q-3.6 -16 1.4 -16.2Q6.4 -16.6 6.8 -21Q6.8 -26.4 3.8 -31.4Z"); fill(g, "#d59a58", "M-2.8 -27Q-4.4 -22.6 -3 -19.4Q-0.6 -21.6 -0.6 -27.6Z"); line(g, "#c2432f", 2, "M-3.4 -30.6L4.6 -30.6"); dot(g, "#5a2f16", 3.2, -22.4, 3.1); dot(g, "#f0b260", 3.2, -22.4, 2.4); if (!A.px) { g.fillStyle = "#5a2f16"; g.fillRect(2.3, -23.3, 1.8, 1.8); } } },

  pulis: { thin: true, /* 一块一块缝起来的百衲衣、额带，剑像一根穿着红线的针 */
    leg: ["#4a3b30", 5.6, "#7a5a3c", "#a5845a"], arm: () => ({ col: RAGS[2], w: 6, fore: RAGS[3], cuff: RAGS[1] }),
    back(g, C, A) { cape(g, A, C.cloakDark, 36, 20, { hem: "rag" }); strand(g, A, C.hair, A.H(-10, -74), A.P.hairA - 0.4, 17, 8, 2, { wave: 0.16 }); const p = A.H(-10, -73); strand(g, A, "#e8d9b0", p, A.P.hairA - 0.75, 16, 2.6, 2.2, { wave: 0.22, ph: 0.8 }); },
    skirt(g, C, A) { const S = skirt(g, A, RAGS[0], { len: 17, out: 2.8, hem: "rag", n: 4, shade: false }), c = [[1, 5], [3, 2], [4, 1], [7, 6]];
      const q = (t0, t1, k0, k1, col) => { g.fillStyle = col; g.beginPath(); [[t0, k0], [t1, k0], [t1, k1], [t0, k1]].forEach(([t, k], i) => { const p = S.at(t, k); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); };
      for (let i = 0; i < 4; i++) { q(i / 4, (i + 1) / 4, 0, 0.5, RAGS[c[i][0]]); q(i / 4, (i + 1) / 4, 0.5, 0.93, RAGS[c[i][1]]); } q(0, 0.3, 0, 0.93, SHADE);
      if (!A.px) { g.setLineDash([2, 2]); for (const t of [0.25, 0.5, 0.75]) S.fold(t, "#f0e4c8", 0.9, 0, 0.93); seg(g, "#f0e4c8", 0.9, S.at(0, 0.5), S.at(0.33, 0.5), S.at(0.66, 0.5), S.at(1, 0.5)); g.setLineDash([]); } },
    torso(g, C, A) { const d = "M-10.6 -28L-9 -56L10 -56L11.8 -28Z"; g.save(); g.clip(path(d)); [[6, 2, 3], [4, 0, 5], [1, 7, 6]].forEach((r, y) => r.forEach((c, x) => { g.fillStyle = RAGS[c]; g.fillRect(-13 + x * 8.4 - (y % 2) * 2.6, -57 + y * 10, 11.4, 10.4); })); g.fillStyle = SHADE; g.fillRect(-14, -60, 9, 36);
      if (!A.px) { g.setLineDash([2, 2]); line(g, "#f0e4c8", 0.9, "M-14 -47h28M-14 -37h28M-4.6 -57v10M3.8 -57v10M-7.2 -47v10M1.2 -47v10M-4.6 -37v10M3.8 -37v10"); g.setLineDash([]); } g.restore(); line(g, "#e8d9b0", 2.8, "M-10.8 -33L11.8 -33"); line(g, "#e8d9b0", 2.2, "M7 -33L9 -24M7 -33L5 -26"); },
    head(g, C, A) { face(g, C); eye(g, A, { ...(A.s.char.fig ? { h: 2.2 } : CALM), brow: C.hair, tilt: -0.8, by: -71.4 }); cap(g, C); fill(g, C.hair, "M-11.6 -71L-12 -59L-5.6 -67ZM3 -80L15.6 -72.6L10.6 -73L6 -69.8L2 -74Z"); line(g, "#e8d9b0", 2.3, "M-11 -74Q2 -78 13.4 -73.4"); dot(g, "#f3d27a", 9.4, -75, 2); } },

  xiling: { under: true, /* 一头白卷毛、眯着眼笑；金色短袍，百衲衣当披风披着，拄一根弯头的拐杖 */
    leg: ["#6a4c30", 5.4, "#a3642c", "#e0b06a"], arm: (C) => ({ col: C.cloak, w: 5.8, cuff: "#f7efda" }),
    back(g, C, A) { cape(g, A, RAGS[0], 39, 23, { hem: "rag", n: 5, rag: true, folds: null, x0: -11, x1: 5 }); for (const [x, y, r] of [[-8, -62, 6.4], [-11, -69, 6.6], [-7.6, -76, 6.8]]) { const p = A.H(x, y); dot(g, tone(C.hair, -0.16), p[0], p[1], r); } strand(g, A, tone(C.hair, -0.1), A.H(-10, -62), A.P.hairA - 0.2, 12, 8, 3, { wave: 0.2 }); },
    skirt(g, C, A) { const S = skirt(g, A, C.cloak, { len: 13, out: 3, x0: -10, x1: 11, hem: "wave", n: 4, trim: [C.cloakDark, 1.7] }); S.fold(0.42, C.cloakDark, 1.4, 0.2, 0.92); S.fold(0.7, C.cloakDark, 1.4, 0.2, 0.92); },
    torso(g, C) { shaded(g, C.cloak, "M-10 -28L-9 -56L10 -56L11.2 -28Z"); fill(g, "#f7efda", "M-0.6 -56L8.4 -56L6.6 -37L3.4 -37Z"); line(g, C.cloakDark, 1.5, "M-0.6 -56L3.4 -37L6.6 -37L8.4 -56"); fill(g, "#8a4a35", "M-10.6 -36h22.8v5h-22.8z"); dot(g, "#ffe9a8", 4.4, -33.6, 2.7); },
    head(g, C, A) { face(g, C); g.fillStyle = "rgba(236,120,90,0.4)"; g.beginPath(); g.ellipse(1.6, -63.2, 2.7, 1.7, 0, 0, 7); g.fill(); /* 腮红在脸颊上，别挨着嘴 */
      if (A.px) { pins(g, A, 7.6, -68.2, [[-1, 1], [0, 0], [1, 1]], "#4a2c1a", C.skin); } else { line(g, "#4a2c1a", 1.8, "M5.4 -66.4Q8 -70.4 10.4 -66.4"); line(g, "#5a3a22", 1.4, "M6 -60.8Q8.8 -57.8 11.6 -61.4"); }
      const w = Math.sin(A.an * 4) * 0.8 * (1 + A.run); for (const [x, y, r] of [[-7.4, -73.4, 6], [-1.6, -79, 6.6], [6, -80, 6], [11.6, -75.6, 4.4], [-10.6, -67, 4.6]]) dot(g, C.hair, x, y - (y < -78 ? w : 0), r); fill(g, C.hair, "M-11 -72L12 -76L10 -73Q7 -75.6 4 -72.6Q0 -76 -4 -71L-6.6 -62L-11 -64Z");
      line(g, tone(C.hair, -0.2), 1.3, "M-6 -78Q-2 -75 -4 -72M3 -82Q7 -80 5 -76"); line(g, C.hair, 2.4, "M2 -84Q3 -91 8.6 -90Q12 -87 8 -86"); },
    over(g, C, A) { const d = "M-14 -43Q-15 -58.6 -2 -59L9 -59Q16 -57.4 15 -45L8 -40.4L1.4 -44.6L-5.6 -38.6Z"; fill(g, RAGS[3], d); g.save(); g.clip(path(d)); patches(g, -16, -60, 33, 23, A.px ? 10.5 : 7.8, A.px); g.fillStyle = SHADE; g.fillRect(-16, -60, 9, 24); g.restore(); line(g, "#f3e7c9", 1.3, "M-14 -43L-5.6 -38.6L1.4 -44.6L8 -40.4L15 -45"); dot(g, "#7a5230", 7.6, -50.4, 2.4); dot(g, "#e8c98a", 7.6, -50.4, 1); } }
};

/* 弓（长短和 rig.js 的 drawBow 一样）：反曲弓梢、缠着皮的弓把，箭带红箭羽 */
function bow(g, h, B, lean, C, glow, px) {
  const a = B.a + lean, f = [Math.cos(a), Math.sin(a)], n = [-f[1], f[0]], cv = B.cant || 1, at = (u, v) => [h[0] + f[0] * u + n[0] * v * cv, h[1] + f[1] * u + n[1] * v * cv];
  g.shadowColor = C.glow; g.shadowBlur = glow ? 12 : 0;
  for (const [c, w] of [["#4f3519", 5], ["#9a6b3a", 2.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); let p = at(-5, 28); g.moveTo(p[0], p[1]); for (const [u1, v1, u, v] of [[-11, 24, -4, 17], [6, 8, 2, 0], [6, -8, -4, -17], [-11, -24, -5, -28]]) { const q = at(u1, v1); p = at(u, v); g.quadraticCurveTo(q[0], q[1], p[0], p[1]); } g.stroke(); g.shadowBlur = 0; }
  seg(g, "#6b2f2a", 4.4, at(1.4, 4), at(1.4, -4));
  const k = at(-8 - Math.max(0, B.pull), 0); seg(g, px ? "#e6e0d0" : "rgba(240,235,220,0.85)", px ? 2 : 1.2, at(-7, 26), k, at(-7, -26));
  if (B.pull > 0) { seg(g, "#d9c9a3", 2, k, at(16, 0)); const t = at(21, 0), l = at(14, 2.8), r = at(14, -2.8); g.fillStyle = "#e8e2d4"; g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(l[0], l[1]); g.lineTo(r[0], r[1]); g.fill(); seg(g, "#d8604a", 3.4, go(k, a, 1.5), go(k, a, 6)); }
}
/* 高尔德的长盾：铁边、木面、金扣 */
function shield(g, h, lean, C, front) {
  g.save(); g.translate(h[0] + (front ? 4 : -2), h[1] + (front ? 6 : 2)); g.rotate(lean * 0.6); if (!front) g.scale(1.3, 1);
  const d = "M-6 -20Q0 -27.4 6 -20L6 16Q0 28 -6 16Z"; fill(g, "#6f6a62", d); fill(g, "#857f75", "M0 -23.6Q3.6 -23 6 -20L6 16Q3.6 20.6 0 22Z"); line(g, tone(C.blade || "#d9dde4", -0.1), 2.2, d); line(g, "#5a554d", 1.3, "M-5 -9h10M-5 8h10"); dot(g, "#c9a24c", 0, 0, 3.4); dot(g, C.glow || "#ffe3a0", 0, 0, 1.8); g.restore();
}

LOOKS["xiancai-opt"].weapon = LOOKS.xiancai.weapon; LOOKS["xiancai-opt"].off = LOOKS.xiancai.off;

/* fig：剧情里的人（story-looks.js）长相另外指定，动作还是按 id 来 */
export const rigLook = (ch, sk) => ((sk === "smooth" || sk === "pixel") && LOOKS[ch.fig || ch.id]) || (["optimized", "king", "illustrated"].includes(sk) && LOOKS[ch.id + "-opt"]) || (["winter", "hare", "aurora", "deer", "lamb", "harvest", "ram", "firework", "parade", "wick", "bloom", "thief", "koi", "star", "lava", "shadow", "voyage", "yuanxiao", "peddler", "kite", "feitie", "box"].includes(sk) && LOOKS[ch.id + "-" + sk]) || null; /* 「王」、手绘版：图没加载完的那一下，也用优化版顶着 */
/* 剧情里的人的样子写在 story-looks.js，用这里的画法，画好了登记进来 */
export const addLooks = (o) => Object.assign(LOOKS, o);
export const lookById = (id) => LOOKS[id];
export { tone, fill, line, dot, seg, shaded, cloth, strand, cape, skirt, face, cap, eye, patches, simonFace, girlFace, RAGS, SHADE };

/* 画整个人。P 是 rig.js 算好的姿势；smear 画刀光（在身体和武器中间）；px 只有像素皮肤有：切完边再点的点（见 pixel.js 的 pixBody），太细的东西也不画 */
export function drawLook(g, s, P, C, L, smear, px) {
  const ch = s.char, lean = P.lean, co = Math.cos(lean), si = Math.sin(lean), hl = lean + P.head, hc = Math.cos(hl), hs = Math.sin(hl), flip = !!s.lookBack;
  const T = (x, y) => [x * co - (y - HIP) * si, HIP + x * si + (y - HIP) * co], neck = T(2, SHO - 4);
  const H = (x, y) => { const u = (flip ? 4 - x : x) - 2, v = y - (SHO - 4); return [neck[0] + u * hc - v * hs, neck[1] + u * hs + v * hc]; };
  const A = { s, P, C, T, H, px, an: s.anim || 0, run: clamp(Math.abs(s.vx || 0) / 260, 0, 1), back: (s.vx || 0) < -20, hb: [-2.6, HIP], hf: [3.4, HIP] };
  A.hair = flip ? PI - (P.hairA - hl) : P.hairA - hl;
  const limb = (o, a, b, l) => { const k = go(o, a, l); return [k, go(k, b, l)]; };
  const [bk, bf] = limb(A.hb, P.bl1, P.bl2, 13), [fk, ff] = limb(A.hf, P.fl1, P.fl2, 13), sho = T(2, SHO), shoB = T(-3, SHO + 1);
  const baB = P.ba2 + lean, [be, bh] = limb(shoB, P.ba1 + lean, baB, 11), [fe, fh] = limb(sho, P.fa1 + lean, P.fa2 + lean, 11);
  const inH = (fn) => { if (!fn) return; g.save(); g.translate(neck[0], neck[1]); g.rotate(hl); g.translate(-2, -(SHO - 4)); if (flip) { g.translate(4, 0); g.scale(-1, 1); } fn(g, C, A); g.restore(); };
  const inT = (fn) => { if (!fn) return; g.save(); g.translate(0, HIP); g.rotate(lean); g.translate(0, -HIP); fn(g, C, A); g.restore(); };
  const sleeve = L.arm(C, ch, s), hand = L.hand || C.skin, none = !!ch.unarmed, plate = L.shield && !none, front = plate && (s.guardUp || (s.st === "attack" && s.M && (s.M.bash || s.M.ram)));
  const own = ch.burrow && (P.strike || P.hold), over = !P.bow && (P.over || (ch.stone && P.strike)); /* own：后手那把刀朝哪由姿势说了算。over：岩心的石剑、小臂压在肩甲上面 */
  const pose = P.strike || P.hold;
  const weapon = () => { /* 武器：在手上，或者背在背上（P.stow） */
    if (none) return; const p = P.stow ? T(P.stow[0], P.stow[1]) : fh; g.save(); g.translate(p[0], p[1]); if (s.bare) { palmOrb(g, pose, A.an, L.th); g.restore(); return; } /* 喜灵：拐杖插在别处，手心托着一团光 */
    g.rotate(P.wpn + lean - D); if (P.ws != null && P.ws !== 1) g.scale(1, P.ws); g.translate(0, -18 - ((pose && pose.slide) || 0));
    if (px && L.thin) line(g, C.blade, 2.3, `M0 20L0 ${17 + (ch.bladeLen || 40)}`); /* 细剑在像素里先垫粗一点，不然剑尖会被切没 */
    if (s.flag !== undefined && pose) { pose.pole = s.flag === "hand" ? poleAng(pose) : 0; pose.win = s.win; } /* 霍纳：手里拿的是旗还是刀 */ else if (s.win != null && pose) pose.win = s.win; /* 贝克：枪长了几成 */
    if (L.weapon) { g.shadowColor = C.glow; g.shadowBlur = s.glow ? 14 : 4; L.weapon(g, C, 18 + (ch.bladeLen || 40), pose, A.an); g.shadowBlur = 0; if (!pose || !pose.plant) dot(g, hand, 0, 15.5, 3); } else classicWeapon(g, ch, C, !!s.glow, A.an, P.tail, !!P.stow, pose); g.restore();
  };
  const cap = () => { if (L.cap) { g.save(); g.translate(sho[0], sho[1]); g.rotate(lean + clamp(P.fa1 - D, -1.2, 1.2) * 0.35); L.cap(g, C, A); g.restore(); } };
  g.save(); g.lineCap = "round"; g.lineJoin = "round"; if (L.whole && L.whole(g, C, A)) { g.restore(); return; } /* 整个人换一种画法（「暖绒」闪避时团成羊毛球） */
  L.back(g, C, A); inT(L.backT); if (P.behind && !P.bow) weapon();
  if (L.off && !none) L.off(g, C, A, bh, own ? P.ow + lean - 2.6 : baB, own ? P.ows : 1);
  arm(g, shoB, be, bh, sleeve, true, hand);
  if (plate && !front) (L.door ? L.door(g, bh, lean, false) : shield(g, bh, lean, C, false)); /* door：盾换一种画法（「守岁」的大门） */
  leg(g, A.hb, bk, bf, P.bl2, L.leg, true); leg(g, A.hf, fk, ff, P.fl2, L.leg);
  L.skirt(g, C, A); inT(L.torso); if (P.mid && !P.bow) { if (P.mid > 1) { arm(g, sho, fe, fh, sleeve, false, null, "up"); cap(); } weapon(); } /* mid：武器在身子前面、头后面。2 = 扛在靠外的肩上，压着肩甲和上臂，手在前头攥着柄，脸挡不着 */
  if (front && !L.door) shield(g, bh, lean, C, true);
  inH(L.head);
  if (L.under) arm(g, sho, fe, fh, sleeve, false, null, "up"); /* 上臂藏在披肩下面 */
  inT(L.over); inH(L.chin); /* chin：垂在披肩外面的长胡子 */ if (front && L.door) L.door(g, bh, lean, true); /* 大门比披肩还靠前 */
  if (smear) smear(g);
  if (P.bow) (L.bow || bow)(g, fh, P.bow, lean, C, s.glow, !!px); /* bow：弓换一种画法（「追星」的月牙弓） */
  arm(g, sho, fe, fh, sleeve, false, P.bow || P.stow || s.bare || none ? hand : null, L.under || P.mid > 1 ? "low" : null); /* 武器不在手上（背着、搭在肩后）：手掌自己画 */
  if (px && s.glow) { /* 大招攒满：像素版没有光晕，改成武器上一闪一闪的亮点 */
    const a = P.bow ? P.bow.a + lean + D : P.wpn + lean;
    for (let i = 0; i < 4; i++) { const k = (A.an * 1.6 + i * 0.37) % 1, q = go(go(fh, a, P.bow ? (i - 1.5) * 15 : 8 + ((i * 17) % 34)), -D, 3 + k * 9); if (k < 0.75) pin(g, A, q[0], q[1], 1, k < 0.35 ? 2 : 1, C.glow); }
  }
  if (!P.bow && !P.behind && !P.mid && !over) weapon();
  if (L.hold && (!P.bow || L.bow)) L.hold(g, C, A, fh, bh);
  if (!(P.mid > 1)) cap();
  if (over) { weapon(); arm(g, sho, fe, fh, sleeve, false, null, "low"); }
  if (P.hold && !L.yarn && (P.hold.thread || P.hold.drag)) holdFx(g, P.hold, fh, bh, go(fh, P.wpn + lean, (ch.bladeLen || 40) + 1), A.an, !!px);
  g.restore();
}
