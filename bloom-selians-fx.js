/* 皮肤「花开」（塞连斯，2026-12-29）的整套特效。只管画，不改判定。盔甲、剑在 bloom-selians.js，拿法在 holds.js 的 "selians-bloom"。
   想法：一副盔甲在长夜里站了太久，缝里长出了藤和野花。塞连斯从不说话，花替塞连斯开。
     血越少，身上的花开得越多；满血时大半还是花苞。
     普攻：剑划过的地方是一道花瓣。重击三下是三种花（蓝、黄、红），三下全中，花串成一圈绕在腰上：盾剩多少，花剩几朵。
     大招（静默之誓）：身后开一朵大花，十片花瓣就是锁血剩下的时间，过一段掉一片；劈下去那一剑，前面的地里长出一排花。血被锁住的那一下花瓣炸开。
     闪避：人像花瓣一样被风吹过去，原来站的地方留下几朵花。二段跳：踩一朵花。下砸：一圈花从地里冒出来，长到打得到的地方。
     站着不动：脚边慢慢长出花草，一走就散成花瓣。跑起来脚印里开小花。挨打掉花瓣。倒下以后，花把盔甲盖起来。
   大的画在怪和对手后面（bloomBack），正面朝外、立在正中间，不挡人。
   接法跟「灯芯」一样：bloomBack / bloomUnder / bloomOver 三层，看状态自己认；要叫一声的只有「打中」bloomHit。
   东西记在 o.bloomfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   对手穿这款开蓝紫色的花（isFoe：看配色认，改塞连斯的 colors.cloak 时这里要一起改）。 */
import { trod } from "./belt-step.js?v=1798856697"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798856697";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色：自己的，对手的。花四种：0 罂粟（大的），1 雏菊，2 矢车菊，3 毛茛。每种 [面, 亮, 暗, 花心, 花心暗]；leaf 叶子 [面, 亮, 暗]；cut 刀光从外到里；halo 大花瓣从根到尖 */
const MINE = { id: "a", f: [["#f0647c", "#ffa9b4", "#a83355", "#ffd45e", "#8a2c3c"], ["#fffaf2", "#ffffff", "#cbbfd6", "#ffc23e", "#d8842c"], ["#7f9ff2", "#bccfff", "#4760b8", "#fff2bc", "#3c4f9c"], ["#ffcf56", "#fff1ae", "#cf8a30", "#e88a2e", "#a65a1e"]], leaf: ["#6f9f50", "#a4cf78", "#3f6538"], cut: ["#b8375c", "#f47d90", "#ffe9e2"], glow: "#ff9fae", halo: ["#ffe7b0", "#ff9aa4", "#ee5f7c", "#ffd9d6"] };
const FOE = { id: "b", f: [["#9763e0", "#cfa8ff", "#5a309c", "#ffe08a", "#4a2470"], ["#f3edff", "#ffffff", "#b7a8d8", "#8f66dc", "#5a3a9c"], ["#5b84e6", "#a4c4ff", "#2f4ba4", "#e6f2ff", "#2b3f86"], ["#7fd6e2", "#d6fbff", "#3a8ea2", "#3f7fc0", "#285a90"]], leaf: ["#4f8a80", "#8cc7b6", "#2a5454"], cut: ["#4c2c9c", "#9a72ea", "#efe6ff"], glow: "#b48cff", halo: ["#dff0ff", "#b79cff", "#7e4fd6", "#e6dcff"] };
export const isFoe = (C) => !!C && C.cloak !== "#4a4f5c";
export const palOf = (C) => (isFoe(C) ? FOE : MINE);

/* ---------- 画一次存成图的 ---------- */
const pics = new Map();
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };

/* 一朵花，正面。半径 10 画在 26×26 的图里 */
const SHAPE = [[5, 10, 6.4], [11, 10, 2.5], [8, 10, 3.6], [5, 9.4, 5]]; /* 几瓣、多长、多宽 */
const flowerPic = (P, n, big) => pic("f" + P.id + n + (big ? "B" : ""), 26, 26, big ? 6 : 3, (g) => {
  g.translate(13, 13); const [c, hi, dk, mid, md] = P.f[n], [N, l, w] = SHAPE[n];
  const petal = (a, L, W, notch) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0.6, 0); g.bezierCurveTo(L * 0.3, -W * 1.05, L * 0.86, -W * 1.02, L, -W * 0.28); if (notch) g.lineTo(L - 1.6, 0); else g.quadraticCurveTo(L + 0.4, 0, L, W * 0.28); if (notch) g.lineTo(L, W * 0.28); g.bezierCurveTo(L * 0.86, W * 1.02, L * 0.3, W * 1.05, 0.6, 0); g.closePath(); g.restore(); };
  for (let i = 0; i < N; i++) { petal(i * TAU / N - D, l + 0.9, w + 0.8, n === 2); g.fillStyle = dk; g.fill(); }
  for (let i = 0; i < N; i++) { const a = i * TAU / N - D; petal(a, l, w, n === 2); g.fillStyle = c; g.fill(); if (n !== 1) { g.strokeStyle = dk; g.lineWidth = 0.5; g.stroke(); } petal(a - 0.1, l * 0.86, w * 0.5, false); g.fillStyle = hi; g.globalAlpha = n === 1 ? 1 : 0.75; g.fill(); g.globalAlpha = 1; if (n === 0) { g.save(); g.rotate(a); g.fillStyle = md; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(3.4, 0, 2.6, 1.7, 0, 0, TAU); g.fill(); g.restore(); } }
  const r = [2.7, 3.1, 2.3, 2.2][n]; g.fillStyle = md; g.beginPath(); g.arc(0, 0.3, r + 0.6, 0, TAU); g.fill(); g.fillStyle = mid; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.65)"; g.beginPath(); g.arc(-r * 0.3, -r * 0.35, r * 0.36, 0, TAU); g.fill();
});
/* 花苞，朝右 */
const budPic = (P, n) => pic("b" + P.id + n, 16, 12, 3, (g) => { g.translate(4, 6); const [c, hi, dk] = P.f[n], L = P.leaf; for (const [k, q] of [[1.16, dk], [1, c]]) { g.fillStyle = q; g.beginPath(); g.moveTo(-1, 0); g.bezierCurveTo(1, -4.6 * k, 7, -3.4 * k, 9.4 * k, 0); g.bezierCurveTo(7, 3.4 * k, 1, 4.6 * k, -1, 0); g.fill(); } g.strokeStyle = hi; g.lineWidth = 1; g.beginPath(); g.moveTo(2.4, -1.7); g.quadraticCurveTo(5.4, -1.9, 7.6, -0.3); g.stroke(); for (const m of [-1, 1]) { g.fillStyle = m < 0 ? L[1] : L[0]; g.beginPath(); g.moveTo(-2.4, 0); g.quadraticCurveTo(-0.6, 5 * m, 5, 2.8 * m); g.quadraticCurveTo(1.6, 0.8 * m, -2.4, 0); g.fill(); } });
/* 画一朵：r 多大，open 开了几成（没开是花苞，朝 rot 那边） */
export function flower(g, P, n, x, y, r, rot = 0, open = 1, sy = 1) {
  if (r < 0.5) return; const s = r / 10; g.save(); g.translate(x, y); if (sy !== 1) g.scale(1, sy); g.rotate(rot);
  if (open < 0.5) { const b = 0.62 + 0.5 * open; g.drawImage(budPic(P, n), -4 * s * b - 1, -6 * s * b, 16 * s * b, 12 * s * b); }
  if (open > 0.2) { const k = 0.35 + 0.65 * open; g.rotate((1 - open) * 1.2); g.drawImage(flowerPic(P, n, r > 8), -13 * s * k, -13 * s * k, 26 * s * k, 26 * s * k); }
  g.restore();
}
/* 一片叶子：根在 (x, y)，朝 a 长 l */
const leafPic = (P, d) => pic("l" + P.id + (d ? 1 : 0), 22, 12, 3, (g) => { g.translate(1, 6); const L = P.leaf; g.fillStyle = L[2]; g.beginPath(); g.moveTo(-0.6, 0); g.bezierCurveTo(5, -6.4, 14, -5, 20.6, 0); g.bezierCurveTo(14, 5.4, 5, 6, -0.6, 0); g.fill(); g.fillStyle = d ? L[2] : L[0]; g.beginPath(); g.moveTo(0.6, 0); g.bezierCurveTo(5.4, -5.2, 13.4, -4, 19, 0); g.bezierCurveTo(13.4, 4.2, 5.4, 4.8, 0.6, 0); g.fill(); g.fillStyle = d ? L[0] : L[1]; g.beginPath(); g.moveTo(1, -0.4); g.bezierCurveTo(5.8, -4.6, 13, -3.6, 18, -0.4); g.closePath(); g.fill(); g.strokeStyle = L[2]; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 0); g.lineTo(17, 0); g.stroke(); });
export function leaf(g, P, x, y, a, l, dark) { const s = l / 20; g.save(); g.translate(x, y); g.rotate(a); g.drawImage(leafPic(P, dark), -s, -6 * s, 22 * s, 12 * s); g.restore(); }

/* 一株从地里长出来的花：根在底下正中。30 宽 40 高 */
const sproutPic = (P, n, v) => pic("s" + P.id + n + v, 30, 42, 4, (g) => {
  g.translate(15, 41); const L = P.leaf, b = v ? -1 : 1, top = [b * 2.4, -29];
  for (const [c, w] of [[L[2], 2.6], [L[0], 1.3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(b * 1.6, -9, -b * 3.4, -18, top[0], top[1]); g.stroke(); }
  leaf(g, P, 0.4 * b, -6, b > 0 ? -0.5 : PI + 0.5, 12.5); leaf(g, P, -0.8 * b, -13, b > 0 ? PI + 0.7 : -0.7, 10.5); leaf(g, P, 0, -1.4, b > 0 ? PI + 0.24 : -0.24, 9.5, true); leaf(g, P, 0, -1.2, b > 0 ? -0.2 : PI + 0.2, 8, true); flower(g, P, n, top[0], top[1], n === 0 ? 9.4 : 8, b * 0.2, 1, 0.94);
});
/* h 多高，grow 长出来几成（最后一段才开花），sway 往哪边歪 */
export function sprout(g, P, n, x, y, h, grow, sway = 0, v = 0) {
  if (grow <= 0.02) return; const s = h / 38, k = grow < 1 ? 0.25 + 0.75 * grow : grow; g.save(); g.translate(x, y); g.rotate(sway); g.scale(s * (0.5 + 0.5 * min(1, grow)), s * k); g.drawImage(sproutPic(P, n, v), -15, -41, 30, 42); g.restore();
}

/* 一把花瓣：L 一串 [x, y, 大小, 角度, 翻到哪, 第几种颜色]，按颜色一起填 */
function petals(g, P, L, al = 1) {
  if (al <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, al);
  for (let c = 0; c < 4; c++) { let any = false; g.fillStyle = [P.f[0][0], P.f[0][1], P.f[1][0], P.f[2][1]][c]; g.beginPath(); for (const [x, y, z, a, f, n] of L) if ((n & 3) === c) { any = true; const w = max(0.5, z * (0.22 + 0.42 * abs(cos(f)))), ux = cos(a), uy = sin(a); g.moveTo(x - ux * z, y - uy * z); g.quadraticCurveTo(x - uy * w * 1.6, y + ux * w * 1.6, x + ux * z, y + uy * z); g.quadraticCurveTo(x + uy * w * 1.6, y - ux * w * 1.6, x - ux * z, y - uy * z); } if (any) g.fill(); }
  g.globalAlpha = A;
}
/* 从一点炸开的花瓣：k 走到哪，n 几片，R 散多开，dir 往哪边带，fall 往下落多少 */
const COL = [0, 1, 0, 2, 1, 0, 2, 3];
function spray(g, P, x, y, k, n, R, s, dir = 0, fall = 26, z = 4.2) { const L = [], q = out3(k); for (let i = 0; i < n; i++) { const a = rnd(i, s) * TAU, r = (0.3 + 0.7 * rnd(i, s + 1)) * R * q; L.push([x + cos(a) * r + dir * R * 0.6 * q * rnd(i, s + 3) + sin(k * 7 + i) * 3 * k, y + sin(a) * r * 0.8 + fall * k * k * (0.6 + 0.8 * rnd(i, s + 2)), z * (0.7 + 0.6 * rnd(i, s + 4)) * (1 - 0.45 * k), a + k * 5 * (i % 2 ? 1 : -1), k * 9 + i, COL[(i + s) % 8]]); } petals(g, P, L, (1 - k ** 3)); }
const ring = (g, c, x, y, r, w, al, sy = 1) => { if (al <= 0.01 || w <= 0.1) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, al); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); g.globalAlpha = A; };

/* ---------- 挥剑（strikes.js 叫）：刀光外沿一路花瓣 ----------
   O 剑尖走过的路（尾巴在前），k 还剩多浓，t 时间，n 哪种花（重击三下三种），big 收尾那一下 */
export function petalArc(g, C, O, k, t, n, big) {
  const P = palOf(C), N = O.length - 1, L = [], m = big ? 26 : 18; if (N < 3) return;
  for (let i = 0; i < m; i++) { const u = 0.12 + 0.88 * (i + rnd(i, 2)) / m, j = min(N - 1, Math.floor(u * N)), p = O[j], q = O[j + 1], b = Math.atan2(q[1] - p[1], q[0] - p[0]), off = (rnd(i, 5) - 0.62) * 17 + 13 * (1 - k) * (rnd(i, 7) - 0.2); L.push([lerp(p[0], q[0], 0.5) + sin(b) * off + cos(b) * 14 * (1 - k), min(-1, lerp(p[1], q[1], 0.5) - cos(b) * off + 12 * (1 - k)), (3.4 + 2.6 * rnd(i, 3)) * (0.45 + 0.55 * u) * (0.5 + 0.5 * k), b + (rnd(i, 4) - 0.5) * 1.6, t * 14 + i * 1.7, COL[i % 8]]); }
  petals(g, P, L, min(1, k * 1.5)); for (const [u, r] of big ? [[0.5, 6], [0.74, 8], [0.95, 10]] : [[0.62, 5], [0.92, 7.6]]) { const p = O[Math.round(u * N)]; flower(g, P, n, p[0], min(-r * 0.7, p[1]), r * (0.55 + 0.45 * k), t * 5 + u * 4, min(1, k * 1.6)); }
}
export const cutOf = (C) => palOf(C).cut;
/* 天赋「誓约之剑」飞出去的剑气：一弯花瓣 */
const wavePic = (P) => pic("wave" + P.id, 70, 170, 2, (g) => { g.translate(0, 85); const M = (x0, w, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(4, -80); g.quadraticCurveTo(x0, 0, 4, 80); g.quadraticCurveTo(x0 - w, 0, 4, -80); g.fill(); }; M(116, 78, P.cut[0], 0.5); M(116, 52, P.cut[1], 0.85); M(116, 24, P.cut[2], 0.95); g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, y = -80 + 160 * u, x = 4 + 56 * 4 * u * (1 - u); flower(g, P, i % 4, x - 4, y, 6 + 4 * sin(PI * u), i * 1.3, 1); } });
export function bloomWave(g, C, x, y, a, big, t) { const P = palOf(C), s = big; g.save(); g.translate(x, y); g.rotate(a); glow(g, P.glow, 0, 0, 74 * s, 0.6); const L = []; for (let i = 0; i < 12; i++) { const u = (t * 2.4 + rnd(i, 1)) % 1; L.push([-20 - 90 * u * s, (rnd(i, 2) - 0.5) * 130 * s + sin(t * 9 + i) * 5, 5 * (1 - u), t * 6 + i, t * 11 + i, COL[i % 8]]); } petals(g, P, L, 0.9); g.drawImage(wavePic(P), -62 * s * 0.8, -85 * s * 0.8, 70 * s * 0.8, 170 * s * 0.8); g.restore(); }

/* ---------- 打中：盖一朵花 ---------- */
function hitFx(g, q, k, P) { const b = q.big, e = 1 - smooth(seg(k, 0.55, 1)), z = 1 - seg(k, 0, 0.25); if (!q.few) glow(g, P.glow, q.x, q.y, 27 * b, (1 - k) * 0.75); const A = g.globalAlpha; g.globalAlpha = A * e; flower(g, P, q.n, q.x, q.y, (11 + 3 * k) * b, q.a + k * 0.5, back(seg(k, 0, 0.34))); g.globalAlpha = A; if (z > 0) glow(g, "#ffffff", q.x, q.y, 17 * b * z, 1); if (!q.few) spray(g, P, q.x, q.y, k, b > 1 ? 13 : 7, 34 * b, q.s, q.dir, 20, 3.8); }
export function bloomHit(o, x, y, big = 1, dir = 0) {
  const a = o.bloomfx; if (!a || !o._bloom) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; const hv = o.st === "attack" && o.move === "heavy", n = hv ? [2, 3, 0][min(2, o.hitIdx || 0)] : [1, 0, 3, 0][a.n % 4];
  a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 18, y: y + (rnd(a.n, 2) - 0.5) * 24, t: 0, T: big > 1 ? 0.5 : 0.38, big, dir, n, a: rnd(a.n, 3) * TAU, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).bloom(big > 1 ? "thump" : "hit");
}

/* ---------- 大招 ---------- */
const N = 10, HC = 57; /* 十片花瓣；花心离地多高 */
const bigPetal = (P) => pic("big" + P.id, 52, 84, 3, (g) => {
  g.translate(26, 82); const d = (k, y) => { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(-27 * k, -22, -24 * k, -70 * k, -6 * k, -78 * k); g.quadraticCurveTo(-1, -74 * k, 0, -71 * k); g.quadraticCurveTo(1, -74 * k, 6 * k, -78 * k); g.bezierCurveTo(24 * k, -70 * k, 27 * k, -22, 0, y); g.closePath(); }; const H = P.halo;
  d(1, 0); g.fillStyle = P.f[0][2]; g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1; d(0.945, -2); const G = g.createLinearGradient(0, 0, 0, -76); G.addColorStop(0, H[0]); G.addColorStop(0.28, H[1]); G.addColorStop(0.74, H[2]); G.addColorStop(1, H[3]); g.fillStyle = G; g.fill(); g.clip(); g.strokeStyle = H[3]; g.globalAlpha = 0.34; g.lineWidth = 1.1; g.beginPath(); for (const m of [-2, -1, 0, 1, 2]) { g.moveTo(0, -8); g.quadraticCurveTo(m * 7, -34, m * 6.4, -68); } g.stroke(); g.globalAlpha = 0.22; g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-8, -48, 6, 24, 0.12, 0, TAU); g.fill();
});
const smallPetal = (P) => pic("mid" + P.id, 30, 50, 3, (g) => { g.translate(15, 49); const d = (k) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-15 * k, -14, -13 * k, -40 * k, 0, -47 * k); g.bezierCurveTo(13 * k, -40 * k, 15 * k, -14, 0, 0); }; d(1); g.fillStyle = P.f[1][2]; g.fill(); d(0.92); const G = g.createLinearGradient(0, 0, 0, -46); G.addColorStop(0, P.halo[0]); G.addColorStop(0.5, "#fff8ee"); G.addColorStop(1, "#ffffff"); g.fillStyle = G; g.fill(); });
function haloFx(g, a, x, y, P) {
  const t = a.lockT, c = y - HC, turn = -0.12 + a.an * 0.12, breath = 1 + 0.018 * sin(a.an * 5), hold = a.hold > 0 ? a.hold / 0.35 : 0; glow(g, P.glow, x, c, 150, 0.62 * min(1, t * 5)); if (hold) glow(g, "#ffffff", x, c, 120, 0.8 * hold);
  g.save(); g.translate(x, c); const s = 0.86 * breath * (1 + 0.1 * hold);
  for (const j of [1, 0]) for (let i = j; i < N; i += 2) { if (i >= a.left) continue; const u = back(seg(t, 0.02 + i * 0.016, 0.26 + i * 0.016)); if (u <= 0) continue; g.save(); g.rotate(turn + i * TAU / N); const z = s * (0.3 + 0.7 * u); g.drawImage(bigPetal(P), -25 * z, (-8 - 82) * z, 50 * z, 84 * z); g.restore(); }
  for (let i = 0; i < N; i++) { if (i >= a.left) continue; const u = back(seg(t, 0.14 + i * 0.014, 0.36 + i * 0.014)); if (u <= 0) continue; g.save(); g.rotate(turn + (i + 0.5) * TAU / N); const z = s * u; g.drawImage(smallPetal(P), -14 * z, (-3 - 49) * z, 28 * z, 50 * z); g.restore(); }
  g.restore(); glow(g, "#fff2c4", x, c, 52, 0.85 * min(1, t * 4));
}
/* 掉下来的一片大花瓣 */
function fallFx(g, q, k, P) { const r = 42 + 26 * out(k), X = q.x + cos(q.a) * r + sin(q.t * 5 + q.s) * 9 * k, Y = q.y - HC + sin(q.a) * r + 74 * k * k, A = g.globalAlpha; g.save(); g.translate(X, Y); g.rotate(q.a + D + sin(q.t * 6 + q.s) * 0.5 + k * 1.4 * (q.s % 2 ? 1 : -1)); g.scale(0.45 + 0.4 * abs(cos(q.t * 5)), 0.85 - 0.3 * k); g.globalAlpha = A * (1 - smooth(seg(k, 0.55, 1))); g.drawImage(bigPetal(P), -21.5, -36, 43, 72); g.restore(); }
/* 劈下去那一剑：头顶到脚前一弯花瓣，前面的地里长出一排花 */
function oathFx(g, q, k, P) {
  const t = q.t, e = 1 - seg(t, 0.06, 0.3), f = q.f, y = q.y; g.save(); g.translate(q.x, y); g.scale(f, 1);
  if (e > 0) { for (const [c, w, al] of [[P.cut[0], 1, 0.55], [P.cut[1], 0.66, 0.9], [P.cut[2], 0.32, 1]]) { const A = g.globalAlpha; g.globalAlpha = A * al * min(1, e * 1.5); g.fillStyle = c; g.beginPath(); g.moveTo(-14, -104); g.bezierCurveTo(76, -118, 146, -72, 132, -2); g.bezierCurveTo(132 - 34 * w, -62 + 16 * w, 74 - 30 * w, -100 + 32 * w, -14, -104); g.fill(); g.globalAlpha = A; } const L = []; for (let i = 0; i < 16; i++) { const u = rnd(i, 4), b = -1.9 + 1.9 * u, r = 104 + 18 * rnd(i, 5) + 26 * (1 - e); L.push([18 + cos(b) * r, -8 + sin(b) * r + 16 * (1 - e), 5.5 * (0.6 + 0.5 * rnd(i, 6)), b + D, t * 14 + i, COL[i % 8]]); } petals(g, P, L, e); glow(g, P.glow, 122, -10, 26 * e, 0.7 * e); }
  g.restore(); const gone = 1 - smooth(seg(t, 0.85, 1.25)); for (let i = 0; i < 7; i++) { const u = back(seg(t, 0.015 + i * 0.03, 0.2 + i * 0.03)); if (u <= 0) continue; const A = g.globalAlpha; g.globalAlpha = A * gone; sprout(g, P, [1, 0, 2, 0, 3, 0, 1][i], q.x + f * (22 + i * 17.5), q.gy + 2, [24, 30, 27, 36, 30, 40, 31][i] * (0.85 + 0.15 * gone), u * (0.6 + 0.4 * gone), f * 0.1 + sin(q.t * 5 + i) * 0.06, i % 2); g.globalAlpha = A; }
}

/* ---------- 小的 ---------- */
/* 下砸：一圈花从中间往外冒，长到 r 远。front 只画靠前的一半 */
function slamFx(g, q, k, P, front) { const t = q.t, gone = 1 - smooth(seg(t, 0.55, 0.95)), n = 18, r = q.R; if (!front) { ring(g, P.f[1][0], q.x, q.gy + 1, r * out(min(1, t / 0.2)), 4 * (1 - seg(t, 0.05, 0.4)), 1 - seg(t, 0.1, 0.4), 0.075); glow(g, P.glow, q.x, q.gy - 10, 80, 0.6 * (1 - seg(t, 0, 0.4))); } const A = g.globalAlpha; g.globalAlpha = A * gone; for (let i = 0; i < n; i++) { const a = (i + 0.5) * TAU / n, d = 0.45 + 0.55 * rnd(i, 3), Y = sin(a); if (Y > 0 !== front) continue; const at = 0.2 * d, u = back(seg(t, at, at + 0.16)); if (u <= 0) continue; const X = q.x + cos(a) * r * d; sprout(g, P, [0, 1, 2, 3][i % 4], X, q.gy + 2 + Y * 7 * d, (22 + 15 * rnd(i, 5)) * (front ? 0.86 : 1), u * (0.6 + 0.4 * gone), cos(a) * 0.22 + sin(t * 6 + i) * 0.05, i % 2); } g.globalAlpha = A; if (front && k < 0.7) spray(g, P, q.x, q.gy - 6, k / 0.7, 18, r * 0.9, 3, 0, 30, 4.6); }
/* 普攻第三下、重击第三下砸地：剑尖底下冒出几朵 */
function rowFx(g, q, k, P) { const t = q.t, gone = 1 - smooth(seg(t, 0.4, 0.72)), A = g.globalAlpha; g.globalAlpha = A * gone; for (let i = 0; i < 5; i++) { const u = back(seg(t, abs(i - 2) * 0.035, 0.15 + abs(i - 2) * 0.035)); if (u > 0) sprout(g, P, q.hv ? 0 : [2, 1, 0, 3, 1][i], q.x + (i - 2) * 13, q.gy + 2, (30 - abs(i - 2) * 6) * (q.hv ? 1.15 : 1), u * (0.6 + 0.4 * gone), (i - 2) * 0.16, i % 2); } g.globalAlpha = A; }
/* 闪避：身子周围一股花瓣，往后拖 */
function dashFx(g, q, k, P) { const t = q.t, a = min(1, t / 0.03) * (1 - seg(t, q.end, q.end + 0.22)); if (a <= 0) return; const l = min(130, abs(q.cx - q.x0) + 24), L = []; g.save(); const A = g.globalAlpha; g.globalAlpha = A * a * 0.5; g.translate(q.cx, q.cy); g.scale(-q.f, 1); g.fillStyle = P.cut[1]; g.beginPath(); g.moveTo(-26, -4); g.bezierCurveTo(0, -34, l * 0.5, -22, l, -5); g.bezierCurveTo(l * 0.5, 4, l * 0.4, 26, -26, 14); g.fill(); g.globalAlpha = A * a * 0.75; g.fillStyle = P.cut[2]; g.beginPath(); g.moveTo(-20, 0); g.bezierCurveTo(4, -16, l * 0.4, -10, l * 0.72, 0); g.bezierCurveTo(l * 0.4, 5, 10, 12, -20, 7); g.fill(); g.globalAlpha = A; for (let i = 0; i < 20; i++) { const u = (rnd(i, 1) + t * 2.2) % 1; L.push([-14 + u * (l + 16), (rnd(i, 2) - 0.5) * 54 * (1 - 0.45 * u) + sin(t * 16 + i) * 5, 5.6 * (1 - 0.6 * u), t * 9 + i, t * 13 + i * 2, COL[i % 8]]); } petals(g, P, L, a); g.restore(); }
/* 站过的地方留下几朵花 */
function patchFx(g, q, k, P) { const e = 1 - smooth(seg(k, 0.55, 1)), A = g.globalAlpha; g.globalAlpha = A * e; for (let i = 0; i < 3; i++) sprout(g, P, (q.s + i) % 4, q.x + (i - 1) * 15, q.y + 2, 24 + 8 * (i === 1), back(seg(q.t, i * 0.03, 0.16 + i * 0.03)) * (0.7 + 0.3 * e), (i - 1) * 0.18 + sin(q.t * 7 + i) * 0.08, i % 2); g.globalAlpha = A; }
/* 二段跳：踩一朵花，花往下一沉再弹开 */
function stepFx(g, q, k, P) { const e = 1 - smooth(seg(k, 0.45, 1)), u = out(min(1, k * 3)), Y = q.y + 8 + 16 * k, A = g.globalAlpha; ring(g, P.f[1][0], q.x, Y, 18 + 26 * out(k), 3.4 * (1 - k), 1 - k, 0.3); g.globalAlpha = A * e; leaf(g, P, q.x - 4, Y + 3, PI - 0.24, 30); leaf(g, P, q.x + 4, Y + 3, 0.24, 30); flower(g, P, 0, q.x, Y, 25 * (0.7 + 0.3 * u), k * 0.6, 1, 0.34 + 0.12 * (1 - u)); g.globalAlpha = A; spray(g, P, q.x, Y, k, 8, 38, q.s, 0, 18); }
function printFx(g, q, k, P) { const e = 1 - smooth(seg(k, 0.5, 1)), A = g.globalAlpha; g.globalAlpha = A * e; sprout(g, P, q.s % 4, q.x, q.y + 2, 15, back(seg(q.t, 0, 0.14)), sin(q.t * 8) * 0.12, q.s % 2); g.globalAlpha = A; }
function sprayFx(g, q, k, P) { spray(g, P, q.x, q.y, k, q.n, q.R, q.s, q.dir || 0, q.fall ?? 30, q.z || 4.2); }
/* 血锁在 1 的那一下：花瓣往外炸一圈 */
function holdFx(g, q, k, P) { const r = 30 + 78 * out3(k), c = q.y - HC; ring(g, "#ffffff", q.x, c, r, 5 * (1 - k), 1 - k); const L = []; for (let i = 0; i < 22; i++) { const a = i * TAU / 22 + k * 0.6; L.push([q.x + cos(a) * r * (0.92 + 0.16 * (i % 2)), c + sin(a) * r * (0.92 + 0.16 * (i % 2)), 8 * (1 - 0.5 * k), a, 0, COL[i % 8]]); } petals(g, P, L, 1 - k * k); }
/* 护盾没了：一圈花散开 */
function breakFx(g, q, k, P) { for (let i = 0; i < 9; i++) { const a = i * TAU / 9, r = 38 + 34 * out(k), A = g.globalAlpha; g.globalAlpha = A * (1 - k); flower(g, P, i % 4, q.x + cos(a) * r, q.y - 40 + sin(a) * r * 0.4 + 40 * k * k, 6 * (1 - 0.4 * k), k * 6 + i, 1); g.globalAlpha = A; } }
/* 倒下以后：花把盔甲盖起来。f 往哪边倒 */
const BED = [[-46, 24], [-31, 31], [-17, 26], [-3, 34], [11, 27], [25, 33], [40, 25], [54, 20], [-38, 15], [-10, 17], [18, 16], [47, 14]];
function bedFx(g, q, P, front) { const e = q.end != null ? 1 - seg(q.t, q.end, q.end + 0.4) : 1, A = g.globalAlpha; g.globalAlpha = A * e; BED.forEach(([x, h], i) => { if (i > 7 !== front) return; const u = back(seg(q.t, 0.3 + rnd(i, 2) * 0.7, 0.66 + rnd(i, 2) * 0.7)); if (u > 0) sprout(g, P, [0, 1, 2, 3, 0, 1, 0, 2, 1, 3, 2, 0][i], q.x + q.f * (x + 2), q.gy + (front ? 5 : 1), h, u, sin(q.t * 1.8 + i) * 0.06, i % 2); }); g.globalAlpha = A; }
/* 站着不动，脚边慢慢长出来的 */
const GROW = [[-27, 19, 0.5, 1], [24, 15, 0.9, 2], [-38, 13, 1.5, 3], [36, 21, 2.1, 0], [-17, 11, 2.8, 2], [47, 12, 3.4, 1]];
const growAt = (a, i) => out(seg(a.still, GROW[i][2], GROW[i][2] + 0.45));

const DRAW = { hit: hitFx, fall: fallFx, oath: oathFx, slam: slamFx, row: rowFx, dash: dashFx, patch: patchFx, step: stepFx, print: printFx, spray: sprayFx, hold: holdFx, broke: breakFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; for (let n = 0; n < 4; n++) { flowerPic(P, n, false); flowerPic(P, n, true); budPic(P, n); sproutPic(P, n, 0); sproutPic(P, n, 1); } leafPic(P, false); leafPic(P, true); bigPetal(P); smallPetal(P); }

/* ---------- 每帧看一眼在干什么 ---------- */
function tick(o, R) {
  const P = palOf(o.C); let a = o.bloomfx; const hpK = clamp(o.hp / max(1, o.max), 0, 1), want0 = 0.22 + 0.86 * (1 - hpK);
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.bloomfx = { fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, walk: 0, hp: o.hp, lv: want0, lock: 0, lockT: 0, lockMax: 2.5, left: 0, hold: 0, bar: 0, still: 0, lost: 0, ultAt: o.ultAt, struck: true, act: null, spin: 0, P }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).bloom(k), f = o.face || 1, dx = o.x - a.x, jump = abs(dx) > 60, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; };
  /* 锁血：看霸体还剩几秒。十片花瓣按比例掉 */
  const lock = down ? 0 : max(0, o.armorT || 0); if (lock > 0 && (a.lock <= 0 || lock > a.lock + 0.4)) { a.lockT = 0; a.lockMax = max(1, lock); a.left = N; a.held = o.hp <= 1; say("open"); add("spray", 0.8, { y: o.y - HC, n: 18, R: 110, z: 6 }); }
  a.lock = lock; a.hold = max(0, a.hold - dt); if (lock > 0) { a.lockT += dt; const left = Math.ceil(N * min(1, lock / a.lockMax) - 0.001); while (a.left > left) { a.left--; add("fall", 0.95, { a: -D - 0.12 + a.an * 0.12 + a.left * TAU / N, hold: true }); } if (o.hp <= 1 && !a.held) { a.held = true; a.hold = 0.35; add("hold", 0.5, { hold: true }); say("hold"); } } else if (a.left > 0) { for (; a.left > 0; a.left--) add("fall", 0.9, { a: -D + a.left * TAU / N }); }
  /* 劈下去的那一剑 */
  if (o.ultAt != null && (a.ultAt == null || abs(o.ultAt - a.ultAt) > 0.25) && o.anim - o.ultAt < 0.45) a.struck = false; if (o.ultAt == null) a.struck = true; a.ultAt = o.ultAt;
  if (!a.struck && o.anim - o.ultAt >= STRIKE) { a.struck = true; if (["idle", "run", "jump"].includes(o.st) && lock > 0) { add("oath", 1.3); say("strike"); } }
  const want = down ? 1.14 : lock > 0 ? 1.2 : want0; a.lv += (want - a.lv) * (1 - Math.exp(-dt / (want > a.lv ? 0.1 : 0.35)));
  /* 挨打掉花瓣；护盾散了 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.12; add("spray", 0.7, { y: o.y - 48, n: min(12, 4 + Math.round((a.hp - o.hp) / o.max * 60)), R: 40, dir: -f * 0.6 }); } a.hp = o.hp;
  const bar = down ? 0 : max(0, o.barrier || 0) / max(1, o.max); if (bar > a.bar + 0.02) { a.barT = 0; say("guard"); } else if (bar <= 0.001 && a.bar > 0.001) { add("broke", 0.6, { hold: true }); say("drop"); } a.barT = (a.barT || 0) + dt; a.bar = bar; a.spin += dt * 1.5;
  const M = o.st === "attack" ? o.M : null;
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { f: o.vx ? sign(o.vx) : f, end: 9, x0: o.x, cx: o.x, cy: o.y - 36 }); if (o.ground) add("patch", 1, { y: gy }); else add("spray", 0.6, { y: o.y - 40, n: 10, R: 46 }); say("dash"); }
    else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.98, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, gy }; add("spray", 1.1, { y: o.y - 50, n: 20, R: 70, z: 5 }); say("out"); }
  }
  if (a.bed) { a.bed.t += dt; if (down) { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.4) a.bed = null; }
  if (M && o.ground && (o.move === "l3" || (o.move === "heavy" && (o.hitIdx || 0) >= 2))) { const h = o.move === "heavy" && M.hits ? M.hits[2] : M.a0, at = h + (o.move === "heavy" ? 0.06 : (M.a1 - M.a0) * 0.7); if (o.t >= at && a.act !== "s") { a.act = "s"; add("row", 0.74, { x: o.x + f * 74, hv: o.move === "heavy" }); } } else a.act = null;
  if (a.dash) { const q = a.dash; q.cx = o.x; q.cy = o.y - 36; if (abs(o.vx || 0) > 20 && !o.dodgeBack) q.f = sign(o.vx); }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("step", 0.55); say("step"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("spray", 0.5, { y: o.y - 4, n: 7, R: 30, fall: 4 }); a.jumps = j; a.ground = o.ground;
  if (o.ground && !jump && o.st === "run") { a.walk += trod(o, a, dx); if (a.walk > 38) { a.walk = 0; add("print", 0.8, { x: o.x - 10 * f, y: gy }); add("spray", 0.7, { x: o.x - 26 * f, y: o.y - 26, n: 2, R: 14, dir: -0.4 * f }); } }
  /* 站久了长出来的花草 */
  const calm = o.st === "idle" && o.ground && abs(dx) < 1.5 && !jump; if (calm) { if (!a.still) { a.sx = o.x; a.sy = gy; } a.still += dt; } else { if (a.still > 0.6) for (let i = 0; i < GROW.length; i++) if (growAt(a, i) > 0.4) add("spray", 0.6, { x: a.sx + GROW[i][0], y: a.sy - 14, n: 4, R: 24, dir: sign(dx) * 0.5 }); a.still = 0; }
  a.x = o.x; for (const q of a.fx) if (q.hold) { q.x = o.x; q.y = o.y; } if (a.fx.length > 60) a.fx.splice(0, a.fx.length - 60); a.st = o.st; return a;
}
const STRIKE = 0.49; /* 跟 rig.js 的 OATH_IMPACT_AT 一样：劈到人的那一刻 */
const show = (g, a, q, cam, extra) => { g.save(); if (cam) g.translate(-cam, 0); DRAW[q.k](g, q, clamp(q.t / q.T, 0, 1), a.P, extra); g.restore(); };
const each = (g, a, L, cam, extra) => { for (const k of L) for (const q of a.fx) if (q.k === k) show(g, a, q, cam, extra); };
/* 腰上那圈花：一成血的盾是七朵，盾剩多少花剩几朵。第二层斜着另一个方向 */
function garland(g, a, x, y, front) {
  const n = min(21, Math.ceil(a.bar * 70 - 0.01)), P = a.P, pop = back(seg(a.barT, 0, 0.3)); for (let r = 0; r * 7 < n; r++) { const tilt = [0.14, -0.2, 0.02][r], R = (37 + r * 3) * pop, cy = y - 41 + [0, -7, 9][r], dir = r % 2 ? -1 : 1; g.save(); g.translate(x, cy); g.rotate(tilt); g.strokeStyle = P.leaf[2]; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 0, R, R * 0.3, 0, front ? 0 : PI, front ? PI : TAU); g.stroke(); g.strokeStyle = P.leaf[1]; g.lineWidth = 1; g.stroke();
    for (let i = 0; i < 7 && r * 7 + i < n; i++) { const b = a.spin * dir + i * TAU / 7, d = sin(b); if (d > 0 !== front) continue; const X = cos(b) * R, Y = d * R * 0.3; leaf(g, P, X, Y, b + 1.2, 9, !front); flower(g, P, [2, 3, 0, 1][(i + r) % 4], X, Y, 6.2 + 1.4 * d, b, 1); } g.restore(); }
}

/* 怪和对手都没画的时候先画：身后的大花。R = { slam 下砸打多远, floor 脚下地面多高 } */
export function bloomBack(g, o, cam, R) { const a = tick(o, R); if (a.lock > 0) haloFx(g, a, o.x - cam, o.y, a.P); each(g, a, ["fall"], cam); }
/* 人画之前 */
export function bloomUnder(g, o, cam) {
  const a = o.bloomfx; if (!a) return; const x = o.x - cam, P = a.P; if (a.bed) { g.save(); g.translate(-cam, 0); bedFx(g, a.bed, P, false); g.restore(); }
  if (a.still > 0.5) for (const i of [0, 1, 2, 3]) sprout(g, P, GROW[i][3], a.sx + GROW[i][0] - cam, a.sy + 1, GROW[i][1] + 8, growAt(a, i), sin(a.an * 1.7 + i) * 0.08, i % 2);
  if (o.en >= 100 && o.hp > 0 && a.lock <= 0) glow(g, P.glow, x, o.y - 48, 52, 0.36 + 0.08 * sin(a.an * 5)); each(g, a, ["slam", "patch", "print", "step", "dash"], cam, false); if (a.bar > 0) garland(g, a, x, o.y, false);
}
/* 人画完以后 */
export function bloomOver(g, o, cam) {
  const a = o.bloomfx; if (!a) return; const x = o.x - cam, P = a.P; if (a.bar > 0) garland(g, a, x, o.y, true); if (a.bed) { g.save(); g.translate(-cam, 0); bedFx(g, a.bed, P, true); g.restore(); }
  if (a.still > 0.5) for (const i of [4, 5]) sprout(g, P, GROW[i][3], a.sx + GROW[i][0] - cam, a.sy + 5, GROW[i][1] + 4, growAt(a, i), sin(a.an * 1.7 + i) * 0.08, i % 2);
  each(g, a, ["slam"], cam, true); each(g, a, ["row", "oath", "spray", "broke", "hold", "hit"], cam);
  if (a.lock > 0) { const L = []; for (let i = 0; i < 9; i++) { const u = (a.an * 0.55 + rnd(i, 1)) % 1, b = rnd(i, 2) * TAU + a.an * 0.9; L.push([x + cos(b) * (34 + 26 * rnd(i, 3)), o.y - 6 - 104 * u, 4.4 * sin(PI * u), b + u * 5, u * 11 + i, COL[i % 8]]); } petals(g, P, L, 0.95); } /* 锁血时花瓣绕着往上飘 */
}
