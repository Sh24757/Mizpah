/* 剧情第三幕以后的背景（2026-12-26）。全用代码画，单位和人一样大：y = 0 是地面、往上是负数，一个大人高 78。
   写法：bg((g, w, h, t, fx, b) => {...}, 画在人前面的)。w = 屏幕多宽，h = 地面到屏幕顶多高，b = 地面到屏幕底多深（都是上面说的单位）；
   fx 里有 "+名字" 打开的开关（记的是什么时候打开的），since(fx.xxx, t) = 打开了几秒，没打开 = -1。
   名字：cell 牢房夜 / cell-day 牢房白天 / court 王城的院子 / court-dusk 院子傍晚 / roof 屋顶夜 / gate-night 城门夜 /
   camp 营地傍晚 / camp-night 营地夜 / camp-dawn 营地天亮 / tent 帐篷里 / forest 林子夜 /
   gate-war 攻城那夜的城门 / hall 王座厅门口（+open 门开）/ throne 王座厅夜 / throne-day 王座厅白天 / valley 枯荣谷 / desert 沙漠夜 /
   bedroom 寝宫夜 / corridor 烧过的长廊 / lake 初之海边的夜（名字还叫 lake）/ ash 烧焦的地 / study 傍晚的屋子 */
import { addScenes, sceneScale, hash, clamp } from "./story-scenes.js?v=1798267748";

const TAU = Math.PI * 2;
export const since = (v, t) => (v == null ? -1 : Math.max(0, t - v));
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const bg = (fn, front) => {
  const wrap = (f) => (ctx, W, H, gy, t, fx) => { const u = (fx && fx.u) || sceneScale(W, H); ctx.save(); ctx.translate(0, gy); ctx.scale(u, u); f(ctx, W / u, gy / u, t, fx || {}, (H - gy) / u); ctx.restore(); };
  const o = wrap(fn); if (front) o.front = wrap(front); return o;
};

/* ---------- 零件 ---------- */
function grad(g, w, y0, y1, stops) { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(-2, y0 - 1, w + 4, y1 - y0 + 2); }
function floor(g, w, b, col, line) { g.fillStyle = col; g.fillRect(-2, 0, w + 4, b + 2); g.fillStyle = line; g.fillRect(-2, 0, w + 4, 1.4); const q = g.createLinearGradient(0, 0, 0, b); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(0,0,0,0.42)"); g.fillStyle = q; g.fillRect(-2, 0, w + 4, b + 2); }
function glow(g, x, y, r, rgb, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
function stars(g, w, h, t, n, low = 0.7) { for (let i = 0; i < n; i++) { const x = hash(i + 3) * w, y = -h + hash(i + 77) * h * low, a = 0.35 + 0.5 * Math.abs(Math.sin(t * (0.5 + hash(i) * 1.3) + i)); g.fillStyle = `rgba(255,248,226,${a})`; const r = hash(i + 9) > 0.86 ? 1.1 : 0.6; g.fillRect(x - r / 2, y - r / 2, r, r); } }
function moon(g, x, y, r, col = "#fbf3d8") { glow(g, x, y, r * 6, "240,235,215", 0.2); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = "rgba(190,180,150,0.28)"; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.15, r * 0.24, 0, 7); g.arc(x + r * 0.34, y + r * 0.3, r * 0.17, 0, 7); g.fill(); }
function hills(g, w, base, amp, col, seed, step = 14) { g.fillStyle = col; g.beginPath(); g.moveTo(-4, 4); for (let x = -4; x <= w + step; x += step) g.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(x * 0.021 + seed) * Math.cos(x * 0.009 + seed * 1.7)) - hash(Math.round(x / step) + seed) * amp * 0.18); g.lineTo(w + 4, 4); g.fill(); }
function fire(g, x, y, s, t, warm = 1) { /* 一堆火：柴、火苗、光 */
  const f = 0.88 + 0.12 * Math.sin(t * 11 + x) + 0.07 * Math.sin(t * 27 + x); glow(g, x, y - 6 * s, 95 * s * f, "255,170,90", 0.4 * warm);
  g.strokeStyle = "#3a2618"; g.lineWidth = 3.4 * s; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 9 * s, y); g.lineTo(x + 7 * s, y - 3 * s); g.moveTo(x + 9 * s, y); g.lineTo(x - 6 * s, y - 3 * s); g.stroke();
  for (const [dx, r, hh, c] of [[-4, 4.6, 15, "#ff8a3a"], [4, 4.4, 13, "#ff8a3a"], [0, 5.6, 20, "#ffb347"], [0.6, 3, 11, "#fff0b8"]]) { const k = hh * s * (0.86 + 0.2 * Math.sin(t * (9 + dx) + dx * 3)); g.fillStyle = c; g.beginPath(); g.moveTo(x + (dx - r) * s, y - 2 * s); g.quadraticCurveTo(x + (dx - r * 0.8) * s, y - k * 0.6, x + dx * s + Math.sin(t * 7 + dx) * 1.6 * s, y - k); g.quadraticCurveTo(x + (dx + r * 0.9) * s, y - k * 0.5, x + (dx + r) * s, y - 2 * s); g.fill(); }
}
function sparks(g, x, y, t, n, spread, hh, col = "255,176,96") { for (let i = 0; i < n; i++) { const k = (t * (0.16 + hash(i) * 0.2) + hash(i + 31)) % 1; g.fillStyle = `rgba(${col},${(1 - k) * 0.85})`; const sx = x + (hash(i + 5) - 0.5) * spread + Math.sin(t * 1.4 + i) * 6 * k; g.fillRect(sx, y - k * hh, 1.3, 1.3); } }
function wallTorch(g, x, y, t, s = 1) { const f = 0.88 + 0.12 * Math.sin(t * 12 + x); glow(g, x, y, 78 * s * f, "255,178,96", 0.34); g.fillStyle = "#4a3726"; g.fillRect(x - 1.6 * s, y, 3.2 * s, 17 * s); g.fillStyle = "#2a2430"; g.fillRect(x - 4 * s, y - 1.5 * s, 8 * s, 3.4 * s); g.fillStyle = "#ffab4a"; g.beginPath(); g.moveTo(x - 3.4 * s, y - 1 * s); g.quadraticCurveTo(x - 3 * s, y - 8 * s, x + Math.sin(t * 9 + x) * 1.4, y - 14 * s * f); g.quadraticCurveTo(x + 3.6 * s, y - 7 * s, x + 3.4 * s, y - 1 * s); g.fill(); g.fillStyle = "#fff0b8"; g.beginPath(); g.ellipse(x, y - 4 * s, 1.5 * s, 3.6 * s * f, 0, 0, 7); g.fill(); }
/* 一面砖墙 */
function bricks(g, x0, y0, x1, y1, col, dark, light, bh = 11, bw = 24) {
  g.fillStyle = col; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  for (let r = 0, y = y1; y > y0 - bh; r++, y -= bh) for (let c = -1, x = x0 - (r % 2 ? bw / 2 : 0); x < x1; c++, x += bw) { const q = hash(r * 31 + c * 7 + Math.round(x0)); if (q > 0.62) { g.fillStyle = q > 0.82 ? light : dark; g.fillRect(x + 0.6, y - bh + 0.6, bw - 1.2, bh - 1.2); } }
  g.strokeStyle = "rgba(0,0,0,0.26)"; g.lineWidth = 0.8; g.beginPath(); for (let r = 0, y = y1; y > y0 - bh; r++, y -= bh) { g.moveTo(x0, y); g.lineTo(x1, y); for (let x = x0 - (r % 2 ? bw / 2 : 0); x < x1; x += bw) { g.moveTo(x, y); g.lineTo(x, y - bh); } } g.stroke(); g.restore();
}
function battlement(g, x0, x1, y, col, w = 13, hh = 9) { g.fillStyle = col; for (let x = x0; x < x1; x += w * 1.7) g.fillRect(x, y - hh, Math.min(w, x1 - x), hh + 1); }
function flag(g, x, y, hh, col, t, dir = 1, mark) { g.strokeStyle = "#5a4630"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - hh); g.stroke(); const wv = (k) => Math.sin(t * 2.6 + k * 3) * 2.2 * k; g.fillStyle = col; g.beginPath(); g.moveTo(x, y - hh); for (let k = 0; k <= 1.001; k += 0.2) g.lineTo(x + dir * k * 24, y - hh + 1 + wv(k)); for (let k = 1; k >= -0.001; k -= 0.2) g.lineTo(x + dir * k * 24, y - hh + 15 + wv(k) - k * 2); g.fill(); if (mark) { g.strokeStyle = mark; g.lineWidth = 1.4; g.beginPath(); g.arc(x + dir * 11, y - hh + 7.4 + wv(0.45), 3.4, 0, 7); g.stroke(); } }
function tent(g, x, w, hh, col, edge, open) { g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, 0); g.lineTo(x - 3, -hh); g.lineTo(x + 3, -hh); g.lineTo(x + w / 2, 0); g.fill(); g.fillStyle = "rgba(0,0,0,0.2)"; g.beginPath(); g.moveTo(x + 3, -hh); g.lineTo(x + w / 2, 0); g.lineTo(x + w * 0.14, 0); g.fill(); if (open) { g.fillStyle = open; g.beginPath(); g.moveTo(x - w * 0.12, 0); g.lineTo(x, -hh * 0.72); g.lineTo(x + w * 0.12, 0); g.fill(); } g.strokeStyle = edge; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - w / 2, 0); g.lineTo(x, -hh - 3); g.lineTo(x + w / 2, 0); g.moveTo(x - w / 2 - 9, 1); g.lineTo(x - w * 0.2, -hh * 0.6); g.moveTo(x + w / 2 + 9, 1); g.lineTo(x + w * 0.2, -hh * 0.6); g.stroke(); }
function trunk(g, x, wd, top, col, seed) { g.fillStyle = col; g.beginPath(); g.moveTo(x - wd * 0.8, 2); g.quadraticCurveTo(x - wd * 0.45, -20, x - wd * 0.4 + (hash(seed) - 0.5) * 8, top); g.lineTo(x + wd * 0.36 + (hash(seed) - 0.5) * 8, top); g.quadraticCurveTo(x + wd * 0.45, -20, x + wd * 0.9, 2); g.fill(); for (let i = 0; i < 3; i++) { const y = top * (0.45 + i * 0.16 + hash(seed + i) * 0.08), d = i % 2 ? 1 : -1; g.strokeStyle = col; g.lineWidth = wd * 0.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * wd * 1.4, y - 8, x + d * wd * (2 + hash(seed + i * 5) * 1.4), y - 20 - hash(seed + i) * 14); g.stroke(); } }
function pine(g, x, hh, col) { g.fillStyle = col; for (let i = 0; i < 4; i++) { const y = -hh * (0.16 + i * 0.2), r = hh * (0.25 - i * 0.045); g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y - hh * 0.34); g.lineTo(x + r, y); g.fill(); } g.fillRect(x - 1.6, -hh * 0.2, 3.2, hh * 0.22); }
function mist(g, w, y, hh, t, rgb, a) { for (let i = 0; i < 5; i++) { const x = ((hash(i + 2) * w * 1.5 + t * (3 + i)) % (w * 1.5)) - w * 0.25; const q = g.createRadialGradient(x, 0, 0, x, 0, 90); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.save(); g.translate(0, y - i * 5); g.scale(1, hh / 90); g.fillStyle = q; g.fillRect(x - 90, -90, 180, 180); g.restore(); } }
function pillar(g, x, wd, h, col, lit, dark) { g.fillStyle = col; g.fillRect(x - wd / 2, -h, wd, h); g.fillStyle = dark; g.fillRect(x + wd * 0.14, -h, wd * 0.36, h); g.fillStyle = lit; g.fillRect(x - wd / 2, -h, wd * 0.12, h); g.fillStyle = col; g.fillRect(x - wd * 0.72, -7, wd * 1.44, 8); g.fillStyle = lit; g.fillRect(x - wd * 0.72, -7, wd * 1.44, 1.2); }
/* 尖顶高窗：窗外是 [上色, 下色] */
function tallWindow(g, x, y, wd, hh, a, b, frame, night) { const p = () => { g.beginPath(); g.moveTo(x - wd / 2, y); g.lineTo(x - wd / 2, y - hh * 0.72); g.quadraticCurveTo(x - wd / 2, y - hh, x, y - hh * 1.06); g.quadraticCurveTo(x + wd / 2, y - hh, x + wd / 2, y - hh * 0.72); g.lineTo(x + wd / 2, y); g.closePath(); }; const q = g.createLinearGradient(0, y - hh, 0, y); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; p(); g.fill(); if (night) { g.save(); p(); g.clip(); for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(255,248,226,0.7)"; g.fillRect(x - wd / 2 + hash(i + x) * wd, y - hh + hash(i + x + 9) * hh * 0.7, 0.8, 0.8); } g.restore(); } g.strokeStyle = frame; g.lineWidth = 2.2; p(); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - hh * 1.04); g.moveTo(x - wd / 2, y - hh * 0.42); g.lineTo(x + wd / 2, y - hh * 0.42); g.stroke(); }
function beam(g, x, y, wd, dx, len, rgb, a) { const q = g.createLinearGradient(x, y, x + dx, y + len); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(x - wd / 2, y); g.lineTo(x + wd / 2, y); g.lineTo(x + dx + wd * 0.9, y + len); g.lineTo(x + dx - wd * 0.5, y + len); g.fill(); }
/* 远处的第二代大神殿：k = 修好了几成（0~1），灯火点点 */
function temple2(g, x, base, s, k, col, edge, t, lit) {
  g.save(); g.translate(x, base); g.scale(s, s); g.fillStyle = col; g.fillRect(-80, -18, 160, 18); g.fillRect(-66, -34, 132, 16);
  for (let i = 0; i < 8; i++) g.fillRect(-58 + i * 15.6, -34 - 46 * clamp(k * 1.5 - i * 0.05, 0.12, 1), 7, 46);
  if (k > 0.55) { g.fillRect(-64, -88, 128, 9); if (k > 0.8) { g.beginPath(); g.moveTo(-72, -88); g.lineTo(0, -122); g.lineTo(72, -88); g.fill(); g.fillRect(-7, -140, 14, 24); } }
  if (k < 1) { g.strokeStyle = edge; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(-70 + i * 28, -18); g.lineTo(-70 + i * 28, -104); } for (let j = 0; j < 4; j++) { g.moveTo(-74, -36 - j * 21); g.lineTo(74, -36 - j * 21); } g.stroke(); }
  if (lit) for (let i = 0; i < 12; i++) { const a = 0.6 + 0.4 * Math.sin(t * 5 + i * 2); glow(g, -70 + i * 12.6, -12 - hash(i + 4) * 74, 8, "255,180,96", 0.5 * a); g.fillStyle = "#ffd08a"; g.fillRect(-70.6 + i * 12.6, -12.6 - hash(i + 4) * 74, 1.3, 1.3); }
  g.restore();
}
/* 一片屋顶（远处的城） */
function roofs(g, w, base, col, seed, lit, t) { for (let i = 0, x = -10; x < w + 10; i++) { const wd = 22 + hash(i + seed) * 26, hh = 14 + hash(i * 3 + seed) * 26; g.fillStyle = col; g.fillRect(x, base - hh, wd, hh + 2); g.beginPath(); g.moveTo(x - 4, base - hh); g.lineTo(x + wd / 2, base - hh - 8 - hash(i + seed * 2) * 9); g.lineTo(x + wd + 4, base - hh); g.fill(); if (lit && hash(i + seed * 5) > 0.45) { g.fillStyle = `rgba(255,206,130,${0.55 + 0.2 * Math.sin(t * 2 + i)})`; g.fillRect(x + wd * 0.4, base - hh * 0.62, 3.4, 4.6); } x += wd + 3; } }

/* ================= 第三幕 ================= */
/* 煎药的小炉子：几块石头、一点火、一个陶罐。smoke = 黑烟冒了几秒（-1 = 只有热气） */
function medPot(g, x, t, smoke = -1) {
  glow(g, x, -6, 46, "255,160,80", 0.34 + 0.05 * Math.sin(t * 9)); g.fillStyle = "#4c4852"; for (const d of [-9, 0.5, 9]) { g.beginPath(); g.ellipse(x + d, -1, 5.6, 4.4, 0, 0, 7); g.fill(); }
  for (const [d, r, c] of [[-4, 3.2, "#ff8a3a"], [4, 3, "#ff8a3a"], [0, 2.6, "#ffd27a"]]) { const k = 8 + 2.4 * Math.sin(t * 10 + d); g.fillStyle = c; g.beginPath(); g.moveTo(x + d - r, -3); g.quadraticCurveTo(x + d - r * 0.6, -3 - k * 0.6, x + d + Math.sin(t * 8 + d), -3 - k); g.quadraticCurveTo(x + d + r * 0.8, -3 - k * 0.5, x + d + r, -3); g.fill(); }
  g.fillStyle = "#7a5236"; g.beginPath(); g.ellipse(x, -18, 11.5, 9.6, 0, 0, 7); g.fill(); g.fillRect(x - 6.4, -31, 12.8, 6); g.fillStyle = "#936645"; g.fillRect(x - 8, -32.6, 16, 3); g.fillStyle = "rgba(255,226,180,0.24)"; g.beginPath(); g.ellipse(x - 4.4, -20, 2.4, 5, 0.3, 0, 7); g.fill(); g.strokeStyle = "#7a5236"; g.lineWidth = 2.6; g.beginPath(); g.arc(x + 11.6, -20, 5, -1.4, 1.5); g.stroke();
  const big = smoke >= 0 ? Math.min(1, smoke / 0.8) : 0; for (let i = 0; i < 9 + big * 12; i++) { const k = (t * (0.17 + hash(i) * 0.12) + hash(i + 40)) % 1; g.fillStyle = big ? `rgba(26,22,28,${0.62 * (1 - k) * big})` : `rgba(236,236,244,${0.17 * (1 - k)})`; g.beginPath(); g.arc(x + Math.sin(t * 1.3 + i * 1.7) * (4 + 16 * k) + (big ? (hash(i + 7) - 0.4) * 60 * k : 0), -34 - k * (big ? 128 : 58), (2.6 + k * 11) * (1 + big * 0.9), 0, 7); g.fill(); }
}
/* 牢房。o: day 白天，marks 墙上划了多少天。fx.pot = 走道里有个煎药的炉子 */
function cell(o) {
  const X = (w) => w * 0.55; /* 栅栏在哪：左边是牢里，右边是走道 */
  const back = (g, w, h, t, fx, b) => {
    bricks(g, -2, -h, w + 2, 0, o.day ? "#4b4650" : "#2c2938", o.day ? "#423d48" : "#262332", o.day ? "#565059" : "#343043");
    const wx = w * 0.23, wy = -Math.min(h * 0.6, 128); /* 高处一扇小窗 */
    g.fillStyle = "#15121d"; g.fillRect(wx - 19, wy - 25, 38, 30); const q = g.createLinearGradient(0, wy - 23, 0, wy + 3); q.addColorStop(0, o.day ? "#b9cbe0" : "#1a2340"); q.addColorStop(1, o.day ? "#e4e0cf" : "#32406a"); g.fillStyle = q; g.fillRect(wx - 16, wy - 22, 32, 24);
    if (!o.day) { g.fillStyle = "#fbf3d8"; g.beginPath(); g.arc(wx + 7, wy - 14, 4.4, 0, 7); g.fill(); } g.fillStyle = "#15121d"; for (let i = 0; i < 4; i++) g.fillRect(wx - 11 + i * 7, wy - 24, 2, 28);
    beam(g, wx, wy + 2, 30, w * 0.1, -wy + 6, o.day ? "255,240,205" : "170,190,245", o.day ? 0.3 : 0.26);
    g.strokeStyle = o.day ? "rgba(225,215,195,0.5)" : "rgba(190,190,215,0.34)"; g.lineWidth = 1; /* 墙上划的日子：四竖一横 */
    for (let i = 0; i < (o.marks || 0); i++) { const x = w * 0.36 + (i % 6) * 9, y = -78 + Math.floor(i / 6) * 11; if (x > X(w) - 12) continue; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(x + k * 1.7, y); g.lineTo(x + k * 1.7 - 0.4, y + 6.6); } g.moveTo(x - 1.4, y + 5); g.lineTo(x + 6.6, y + 1.6); g.stroke(); }
    wallTorch(g, w * 0.87, -92, t);
    floor(g, w, b, o.day ? "#5a5358" : "#332f3c", o.day ? "#766e70" : "#494454");
    g.fillStyle = o.day ? "#a8915a" : "#6a5c42"; g.beginPath(); g.ellipse(w * 0.12, 1, w * 0.13, 4.4, 0, Math.PI, 0); g.fill(); g.strokeStyle = o.day ? "#c8b078" : "#857450"; g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < 18; i++) { const x = w * 0.01 + hash(i) * w * 0.23; g.moveTo(x, 1); g.lineTo(x + (hash(i + 5) - 0.5) * 12, -2 - hash(i + 9) * 5); } g.stroke(); /* 稻草 */
    g.fillStyle = "#6b4a2c"; g.beginPath(); g.ellipse(w * 0.33, 0, 6, 2.4, 0, 0, 7); g.fill(); g.fillRect(w * 0.33 - 5, -3, 10, 3); /* 木碗 */
    if (fx.pot != null) medPot(g, w * 0.74, t);
  };
  const front = (g, w, h, t, fx) => { /* 木栅栏：开门以后往走道那边推开。横竖交叉的地方拿绳子捆着 */
    const x = X(w), k = ease(since(fx.open, t) / 0.9), n = 6, gap = 9.2 * (1 - 0.72 * k), top = Math.min(h, 118), x0 = x + 23 - (n - 1) * gap; g.fillStyle = "#38281b"; g.fillRect(x - 28, -h, 5.6, h + 1); g.fillRect(x + 24, -h, 5.6, h + 1); g.fillStyle = "rgba(255,200,130,0.16)"; g.fillRect(x - 28, -h, 1.4, h); g.fillRect(x + 24, -h, 1.4, h);
    for (let i = 0; i < n; i++) { const bx = x0 + i * gap; g.fillStyle = i % 2 ? "#5a4028" : "#4d3622"; g.fillRect(bx - 2.1, -top, 4.2, top + 1.5); g.fillStyle = "rgba(255,206,140,0.26)"; g.fillRect(bx + 0.9, -top, 1, top); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(bx - 2.1, -top, 1, top); }
    for (const y of [-112, -62, -14]) { g.fillStyle = "#5e432a"; g.fillRect(x0 - 3, y, (n - 1) * gap + 6, 4.4); g.fillStyle = "rgba(255,206,140,0.2)"; g.fillRect(x0 - 3, y, (n - 1) * gap + 6, 1); g.fillStyle = "#b39a68"; for (let i = 0; i < n; i++) { const bx = x0 + i * gap; g.fillRect(bx - 2.8, y - 0.6, 5.6, 1.5); g.fillRect(bx - 2.8, y + 3.2, 5.6, 1.5); } } if (k < 0.5) { g.fillStyle = "#8a6a40"; g.fillRect(x - 31, -54, 16, 5); }
  };
  return bg(back, front);
}
/* 王城里关人的那个院子 */
const court = (o) => bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, o.sky); if (o.sun) { glow(g, w * 0.8, -h * 0.5, 110, "255,214,150", 0.5); g.fillStyle = "#ffe2a8"; g.beginPath(); g.arc(w * 0.8, -h * 0.5, 11, 0, 7); g.fill(); }
  temple2(g, w * 0.66, -70, Math.min(1, w / 330), o.k, o.far, o.scaf, t, false);
  bricks(g, -2, -74, w + 2, 0, o.wall, o.wallD, o.wallL, 12, 27); battlement(g, -2, w + 2, -74, o.wall); g.fillStyle = o.wallL; g.fillRect(-2, -75, w + 4, 2);
  const tx = w * 0.13; trunk(g, tx, 10, -96, o.tree, 5); /* 一棵快秃了的树 */ for (let i = 0; i < 34; i++) { const a = hash(i) * TAU, r = 10 + hash(i + 8) * 27; g.fillStyle = i % 3 ? o.leaf : o.leaf2; g.beginPath(); g.ellipse(tx + Math.cos(a) * r * 1.25 + Math.sin(t * 0.8 + i) * 0.8, -104 + Math.sin(a) * r * 0.7, 4.6, 3.2, a, 0, 7); g.fill(); }
  floor(g, w, b, o.floor, o.line); g.fillStyle = "rgba(0,0,0,0.1)"; for (let i = 0; i < 9; i++) g.fillRect(hash(i + 60) * w, 5 + hash(i + 70) * b * 0.4, 18 + hash(i) * 16, 1.2);
  for (let i = 0; i < 9; i++) { const k = (t * 0.07 + hash(i)) % 1; g.fillStyle = o.leaf; g.beginPath(); g.ellipse(tx + (hash(i + 3) * 1.3 - 0.2) * w * 0.7 * k + Math.sin(t + i) * 5, -110 + k * 112, 2.4, 1.4, t + i, 0, 7); g.fill(); }
  const px = w * 0.9; g.fillStyle = o.wallD; g.fillRect(px - 17, -15, 34, 15); g.fillStyle = "#17141d"; g.beginPath(); g.ellipse(px, -15, 15, 3.4, 0, 0, 7); g.fill(); g.fillStyle = "#5a4430"; g.fillRect(px - 17, -47, 2.6, 34); g.fillRect(px + 14.4, -47, 2.6, 34); g.fillRect(px - 21, -49, 42, 3.4); g.strokeStyle = "#b9a37a"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(px, -46); g.lineTo(px, -24); g.stroke(); g.fillStyle = "#6b5236"; g.fillRect(px - 4.6, -24, 9.2, 8); /* 井 */
  if (fx.pot != null) medPot(g, w * 0.66, t, since(fx.smoke, t));
}, (g, w, h, t, fx) => { const k = since(fx.smoke, t); if (k < 0) return; const a = Math.min(1, k / 1.2); g.fillStyle = `rgba(24,20,26,${0.2 * a})`; g.fillRect(-2, -h, w + 4, h + 2); for (let i = 0; i < 9; i++) { const q = (t * 0.06 + hash(i)) % 1; g.fillStyle = `rgba(28,24,30,${0.3 * a * Math.sin(q * Math.PI)})`; g.beginPath(); g.arc(w * (0.66 + (hash(i + 5) - 0.6) * 1.1 * q), -40 - hash(i + 9) * 90 * q, 14 + q * 26, 0, 7); g.fill(); } }); /* 药糊了：满院子黑烟 */
const roof = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, [[0, "#0b0f24"], [0.55, "#1c2348"], [1, "#3a3560"]]); stars(g, w, h, t, 90, 0.85); moon(g, w * 0.18, -Math.min(h * 0.72, 150), 11);
  const since0 = since(fx.star, t); if (since0 >= 0 && since0 < 1.6) { const k = since0 / 1.6; g.strokeStyle = `rgba(255,250,220,${1 - k})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * (0.5 + k * 0.3), -h * (0.86 - k * 0.2)); g.lineTo(w * (0.5 + k * 0.3) - 26, -h * (0.86 - k * 0.2) - 10); g.stroke(); } /* 一颗流星 */
  roofs(g, w, -22, "#1b1a30", 3, true, t); temple2(g, w * 0.68, -20, Math.min(1.15, w / 260), fx.done != null ? 1 : 0.72, "#2c2946", "#4a4468", t, true); /* fx.done：第二代神殿已经修完 */ roofs(g, w, -2, "#141326", 11, true, t);
  g.fillStyle = "#2c2436"; g.fillRect(-2, 0, w + 4, b + 2); /* 脚下是瓦 */
  for (let r = 0, y = 0; y < b; r++, y += 8) { g.fillStyle = r % 2 ? "#352b40" : "#30273a"; g.fillRect(-2, y, w + 4, 8); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 0.9; g.beginPath(); for (let x = -(r % 2) * 7; x < w + 14; x += 14) { g.moveTo(x + 7, y + 7.4); g.arc(x, y + 0.5, 7, 0, Math.PI); } g.stroke(); }
  g.fillStyle = "#463a54"; g.fillRect(-2, -3, w + 4, 4.4); const q = g.createLinearGradient(0, 0, 0, b); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(5,4,12,0.6)"); g.fillStyle = q; g.fillRect(-2, 0, w + 4, b + 2);
  const shell = (x, col, edge) => { glow(g, x, -7, 20, "255,226,196", 0.26); g.fillStyle = col; g.beginPath(); g.moveTo(x, -2.6); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.08 + (i / 6) * 0.84); g.lineTo(x + Math.cos(a) * 8.6, -3 + Math.sin(a) * 9.4); if (i < 6) { const m = a + Math.PI * 0.07; g.lineTo(x + Math.cos(m) * 9.8, -3 + Math.sin(m) * 10.6); } } g.fill(); g.strokeStyle = edge; g.lineWidth = 0.8; g.beginPath(); for (let i = 1; i < 6; i++) { const a = Math.PI * (1.08 + (i / 6) * 0.84); g.moveTo(x, -3); g.lineTo(x + Math.cos(a) * 8.4, -3 + Math.sin(a) * 9.2); } g.stroke(); };
  if (fx.shell != null) shell(w * 0.5 - 11, "#f0d8c4", "#b98e78"); if (fx.shell2 != null) shell(w * 0.5 + 11, "#dcd2ea", "#8f82ac"); /* 有人放在瓦上的贝壳 */
  if (fx.crab != null) { const mv = Math.sin(t * 0.9), x = w * 0.5 + mv * 9, st = Math.abs(Math.cos(t * 0.9)) > 0.25 ? Math.sin(t * 16) : 0; g.save(); g.translate(x, -4); g.strokeStyle = "#c8553a"; g.lineWidth = 1.2; g.beginPath(); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { g.moveTo(d * (3 + i), -1); g.lineTo(d * (8 + i * 1.4), -3.4 + i); g.lineTo(d * (9.4 + i * 1.6), 2.2 + st * (i % 2 ? 0.8 : -0.8)); } g.moveTo(-5, -3); g.lineTo(-10, -7); g.moveTo(5, -3); g.lineTo(10, -7); g.stroke(); g.fillStyle = "#e06a48"; g.beginPath(); g.ellipse(0, -2.4, 7, 4.4, 0, 0, 7); g.fill(); for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 11, -8.4, 2.8, 0, 7); g.fill(); } g.strokeStyle = "#e06a48"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-2, -6); g.lineTo(-2, -8.6); g.moveTo(2, -6); g.lineTo(2, -8.6); g.stroke(); g.fillStyle = "#1a1220"; g.fillRect(-2.9, -10, 1.8, 1.8); g.fillRect(1.1, -10, 1.8, 1.8); g.restore(); } /* 螃蟹 */
});
/* 夜里的城门。o.fire = 攻城那一夜 */
const gate = (o) => bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, o.fire ? [[0, "#1a0f1c"], [0.6, "#5a2430"], [1, "#c25a34"]] : [[0, "#0a0d1e"], [0.6, "#171d3a"], [1, "#2a2c50"]]); stars(g, w, h, t, o.fire ? 20 : 60, 0.6);
  if (o.fire) { for (let i = 0; i < 5; i++) glow(g, w * (0.1 + i * 0.22), -20, 90, "255,140,70", 0.28 + 0.08 * Math.sin(t * 3 + i)); roofs(g, w, -60, "#2a1420", 5, true, t); }
  bricks(g, -2, -150, w + 2, 0, o.fire ? "#3c2c34" : "#2b2c40", o.fire ? "#33252d" : "#242536", o.fire ? "#4c3840" : "#35364c", 13, 30); battlement(g, -2, w + 2, -150, o.fire ? "#3c2c34" : "#2b2c40", 16, 12);
  const x = w * 0.62, k = o.fire ? ease(since(fx.gate, t) / 2.4) : 0.42, gw = 44, gh = 112; /* 门洞 */
  g.fillStyle = "#0c0a12"; g.beginPath(); g.moveTo(x - gw, 0); g.lineTo(x - gw, -gh * 0.7); g.quadraticCurveTo(x - gw, -gh, x, -gh * 1.04); g.quadraticCurveTo(x + gw, -gh, x + gw, -gh * 0.7); g.lineTo(x + gw, 0); g.fill();
  g.save(); g.clip(); if (o.fire) { glow(g, x, -40, 90, "255,190,110", 0.75 * k); } else { grad(g, w, -gh, 0, [[0, "#141a36"], [1, "#39406c"]]); hills(g, w, -8, 26, "#1b2140", 2); }
  for (const d of [-1, 1]) { const dw = gw * (1 - k * 0.86); g.fillStyle = "#4a3222"; g.fillRect(d < 0 ? x - gw : x + gw - dw, -gh * 1.1, dw, gh * 1.1); g.fillStyle = "#38251a"; for (let i = 1; i < 4; i++) g.fillRect((d < 0 ? x - gw : x + gw - dw) + dw * i / 4, -gh * 1.1, 1.4, gh * 1.1); g.fillStyle = "#6a6470"; for (const y of [-gh * 0.72, -gh * 0.24]) g.fillRect(d < 0 ? x - gw : x + gw - dw, y, dw, 4); } g.restore();
  g.strokeStyle = o.fire ? "#5a4048" : "#44465e"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - gw - 2, 0); g.lineTo(x - gw - 2, -gh * 0.7); g.quadraticCurveTo(x - gw, -gh - 2, x, -gh * 1.06); g.quadraticCurveTo(x + gw, -gh - 2, x + gw + 2, -gh * 0.7); g.lineTo(x + gw + 2, 0); g.stroke();
  wallTorch(g, x - gw - 17, -72, t, 1.05); wallTorch(g, x + gw + 17, -72, t + 3, 1.05); floor(g, w, b, o.fire ? "#4a3434" : "#34344a", o.fire ? "#6e4c44" : "#4c4d68");
  if (o.fire) sparks(g, w / 2, 0, t, 34, w * 1.1, 190); else for (let i = 0; i < 40; i++) { const kk = (t * (0.05 + hash(i) * 0.05) + hash(i + 20)) % 1; g.fillStyle = "rgba(235,240,255,0.75)"; g.fillRect(((hash(i + 1) * w * 1.2 + t * 7) % (w * 1.2)) - w * 0.1, -h + kk * (h + b * 0.3), 1.2, 1.2); } /* 小雪 */
});

/* ================= 第四幕 ================= */
const camp = (o) => bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, o.sky); if (o.star) stars(g, w, h, t, o.star, 0.6); if (o.moon) moon(g, w * 0.82, -Math.min(h * 0.7, 140), 9);
  if (o.sun) { glow(g, w * 0.78, -34, 120, o.sun, 0.55); }
  hills(g, w, -26, 46, o.hill, 1); hills(g, w, -10, 30, o.hill2, 4); for (let i = 0; i < 9; i++) pine(g, (i + hash(i + 2) * 0.7) * w / 8.4 - 6, 34 + hash(i) * 26, o.pine);
  tent(g, w * 0.2, 92, 62, o.tent, o.edge, o.lit); tent(g, w * 0.9, 104, 70, o.tent2, o.edge, o.lit); flag(g, w * 0.36, 0, 82, "#4c7a4a", t, 1, "#e8d9a8"); if (w > 300) { tent(g, w * 0.66, 76, 50, o.tent, o.edge); flag(g, w * 0.765, 0, 74, "#5fb3a6", t + 1, 1, "#f1f5ec"); }
  floor(g, w, b, o.floor, o.line); g.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < 12; i++) g.fillRect(hash(i + 60) * w, 4 + hash(i + 70) * b * 0.42, 10 + hash(i) * 18, 1.2);
  if (o.fire) { fire(g, w * 0.5, 1, 0.95, t, o.fire); sparks(g, w * 0.5, -10, t, 12, 26, 90); } else { g.strokeStyle = "#2a2220"; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.5 - 9, 0); g.lineTo(w * 0.5 + 7, -3); g.moveTo(w * 0.5 + 9, 0); g.lineTo(w * 0.5 - 6, -3); g.stroke(); for (let i = 0; i < 4; i++) { const k = (t * 0.12 + i / 4) % 1; g.fillStyle = `rgba(210,205,205,${0.22 * (1 - k)})`; g.beginPath(); g.arc(w * 0.5 + Math.sin(k * 5 + i) * 7, -6 - k * 80, 4 + k * 11, 0, 7); g.fill(); } } /* 灭了的火堆，还在冒烟 */
});
const tentIn = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, [[0, "#2a1f1a"], [1, "#4a3526"]]); g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 8; i++) { g.moveTo(w * 0.5, -Math.min(h, 190) - 20); g.quadraticCurveTo(w * (i / 8) * 1.1 - w * 0.05, -90, w * (i / 8) * 1.3 - w * 0.15, 0); } g.stroke();
  g.fillStyle = "#5a4028"; g.fillRect(w * 0.5 - 2.4, -h, 4.8, h); const f = 0.92 + 0.08 * Math.sin(t * 8); glow(g, w * 0.5, -88, 170 * f, "255,190,110", 0.5); g.fillStyle = "#ffe2a0"; g.fillRect(w * 0.5 - 4, -94, 8, 11); g.strokeStyle = "#3a2a1c"; g.lineWidth = 1.6; g.strokeRect(w * 0.5 - 5, -95, 10, 13);
  floor(g, w, b, "#3c2c20", "#5a4430"); g.fillStyle = "#6a4c30"; g.fillRect(w * 0.5 - 40, -25, 80, 4.4); g.fillRect(w * 0.5 - 36, -21, 4, 21); g.fillRect(w * 0.5 + 32, -21, 4, 21); g.fillStyle = "#d9c69a"; g.beginPath(); g.moveTo(w * 0.5 - 27, -25.4); g.lineTo(w * 0.5 + 24, -25.4); g.lineTo(w * 0.5 + 29, -21); g.lineTo(w * 0.5 - 31, -21); g.fill(); g.fillStyle = "#7a3a2a"; g.fillRect(w * 0.5 - 8, -29, 2.6, 4); g.fillRect(w * 0.5 + 10, -29, 2.6, 4);
});
const forest = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, [[0, "#070b14"], [0.6, "#101a26"], [1, "#1c2a32"]]); moon(g, w * 0.74, -Math.min(h * 0.74, 150), 8, "#dfe6ea");
  for (let i = 0; i < 12; i++) trunk(g, (i + 0.2 + hash(i) * 0.6) * w / 11, 5 + hash(i + 4) * 4, -h - 6, "#0f1a22", i + 40); mist(g, w, -14, 26, t, "120,150,160", 0.16);
  const k = clamp(since(fx.torches, t) / 1.6, 0, 1); if (k > 0) for (let i = 0; i < 9; i++) { const x = w * (0.52 + i * 0.056), y = -30 - hash(i + 3) * 26; if (i / 9 > k) continue; glow(g, x, y, 26, "255,150,80", 0.55 + 0.15 * Math.sin(t * 9 + i)); g.fillStyle = "#ffc37a"; g.fillRect(x - 0.9, y - 1.6, 1.8, 3.2); } /* 林子里早就有人等着 */
  for (let i = 0; i < 6; i++) trunk(g, (i + hash(i + 9)) * w / 5.4, 11 + hash(i) * 6, -h - 6, "#0a1118", i + 70); floor(g, w, b, "#141d20", "#26343a"); g.fillStyle = "#1c2a2c"; for (let i = 0; i < 26; i++) { const x = hash(i + 11) * w; g.beginPath(); g.moveTo(x - 4, 1); g.lineTo(x + (hash(i) - 0.5) * 6, -5 - hash(i + 2) * 9); g.lineTo(x + 3, 1); g.fill(); }
  mist(g, w, -2, 16, t * 1.4 + 9, "140,170,178", 0.13);
});

/* ================= 第五幕：王座厅 ================= */
/* 王座：两级台阶，高背椅。椅背是圆顶的，比人宽也比人高，坐着的人两边都露出红绒（别画成尖角的，不然像头上又戴了一顶王冠）。
   o = 台阶和亮边的颜色；arrow = 钉在椅背上的箭 */
function throneSeat(g, x, o = { step: "#4a4250", pilL: "#6a5e6c" }, arrow) {
  g.fillStyle = o.step; g.fillRect(x - 44, -5, 88, 6); g.fillRect(x - 34, -10, 68, 6); g.fillStyle = o.pilL; g.fillRect(x - 44, -5, 88, 1); g.fillRect(x - 34, -10, 68, 1);
  const back = (hw, top, sh, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - hw, -10); g.lineTo(x - hw, sh); g.quadraticCurveTo(x - hw, top, x, top); g.quadraticCurveTo(x + hw, top, x + hw, sh); g.lineTo(x + hw, -10); g.fill(); };
  back(26, -127, -98, "#c9a24c"); back(24, -124.6, -97, "#5a3d20"); back(18.5, -118, -94, "#8a2f36"); back(16.5, -115.6, -93, "#7a272e");
  g.fillStyle = "#a03c42"; for (let r = 0; r < 6; r++) for (let c = r % 2 ? -1 : -0.5; c <= 1; c += 1) { g.beginPath(); g.arc(x + c * 11, -96 + r * 11, 1.1, 0, 7); g.fill(); } /* 绒面上的扣子 */
  g.strokeStyle = "#c9a24c"; g.lineWidth = 1.8; g.beginPath(); g.arc(x, -106.5, 4, 0, 7); g.stroke(); /* 跟旗子上一样的圆 */
  g.fillStyle = "#c9a24c"; for (const k of [-1, 1]) { g.beginPath(); g.arc(x + k * 25, -101, 3.6, 0, 7); g.fill(); g.fillRect(x + k * 26 - 3.5, -42, 7, 32); g.fillStyle = "#e0bf70"; g.fillRect(x + k * 26 - 4.5, -44, 9, 4); g.fillStyle = "#c9a24c"; }
  g.fillStyle = "#8a2f36"; g.fillRect(x - 22, -32, 44, 8); g.fillStyle = "#5a3d20"; g.fillRect(x - 22, -24, 44, 14);
  if (arrow) { g.strokeStyle = "#8a6a44"; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x - 1, -46); g.lineTo(x - 27, -48.6); g.stroke(); g.fillStyle = "#5c8a56"; g.beginPath(); g.moveTo(x - 25, -48.4); g.lineTo(x - 32, -52.4); g.lineTo(x - 30.4, -48.9); g.lineTo(x - 31.4, -45.6); g.fill(); } /* 钉在椅背上的箭：胸口那么高，人挡住前半截 */
}
const throne = (o) => bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, o.wall); const n = Math.max(3, Math.round(w / 86));
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; tallWindow(g, x, -44, 26, Math.min(h * 0.62, 116), o.win[0], o.win[1], o.frame, !o.day); if (o.day) beam(g, x, -44 - 60, 24, 46, 108, "255,236,190", 0.2); }
  for (let i = 0; i <= n; i++) pillar(g, i * w / n, 17, h, o.pil, o.pilL, o.pilD);
  if (!o.day) for (let i = 1; i < n; i++) wallTorch(g, i * w / n, -78, t + i, 0.9);
  floor(g, w, b, o.floor, o.line); g.fillStyle = o.carpet; g.beginPath(); g.moveTo(-2, 5); g.lineTo(w * 0.8, 5); g.lineTo(w * 0.8, 14); g.lineTo(-2, 14); g.fill(); g.fillStyle = "#c9a24c"; g.fillRect(-2, 5, w * 0.8 + 2, 1); g.fillRect(-2, 13, w * 0.8 + 2, 1);
  if (fx.bare == null) throneSeat(g, w * 0.85, o, fx.arrow != null); /* fx.bare：不画王座（尾声里王座跟着脚步走） */
});

const hall = bg((g, w, h, t, fx, b) => { /* 王座厅门口：长廊尽头的两扇大门 */
  grad(g, w, -h, 0, [[0, "#14111c"], [1, "#2b2430"]]); const n = Math.max(3, Math.round(w / 104)), dx = w * 0.72;
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; if (Math.abs(x - dx) > 66) tallWindow(g, x, -46, 24, Math.min(h * 0.6, 112), "#111833", "#3a3f6a", "#5a4a40", true); }
  for (let i = 0; i <= n; i++) { const x = i * w / n; if (Math.abs(x - dx) > 58) pillar(g, x, 17, h, "#4a4250", "#6a5e6c", "#362f3c"); }
  floor(g, w, b, "#332a36", "#574858"); g.fillStyle = "#6a2630"; g.beginPath(); g.moveTo(-2, 5); g.lineTo(dx + 30, 5); g.lineTo(dx + 24, 14); g.lineTo(-2, 14); g.fill(); g.fillStyle = "#c9a24c"; g.fillRect(-2, 5, dx + 30, 1);
  const k = ease(since(fx.open, t) / 1.6); g.fillStyle = "#5a4a40"; g.fillRect(dx - 50, -132, 100, 133); g.fillStyle = "#0b0910"; g.fillRect(dx - 41, -122, 82, 122); if (k > 0) glow(g, dx, -50, 90, "255,200,130", 0.5 * k);
  for (const d of [-1, 1]) { const dw = 41 * (1 - k * 0.82), x = d < 0 ? dx - 41 : dx + 41 - dw; g.fillStyle = "#5e3a26"; g.fillRect(x, -122, dw, 122); g.fillStyle = "#472a1a"; for (const y of [-112, -62]) g.fillRect(x + dw * 0.16, y, dw * 0.68, 42); g.fillStyle = "#c9a24c"; g.fillRect(d < 0 ? x + dw - 5 : x + 2, -66, 3, 12); } g.fillStyle = "#c9a24c"; g.fillRect(dx - 50, -134, 100, 3); g.beginPath(); g.moveTo(dx - 16, -134); g.lineTo(dx, -152); g.lineTo(dx + 16, -134); g.fill();
  wallTorch(g, dx - 68, -76, t, 1.05); wallTorch(g, dx + 68, -76, t + 2, 1.05);
});

/* ================= 第六幕 ================= */
const valley = bg((g, w, h, t, fx, b) => { /* 枯荣谷：两边峭壁，中间一道口子，承河从这儿穿过去；流浪的人搭过棚子、架过吊板 */
  const m = w * 0.52; grad(g, w, -h, 0, [[0, "#84899a"], [0.55, "#cfb995"], [1, "#eed8a8"]]); glow(g, m, -26, 130, "255,238,196", 0.55); hills(g, w, -12, 26, "#dcc08c", 3, 18); hills(g, w, -4, 14, "#c9a870", 7, 16);
  const wall = (pts, col, lit, dir) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.save(); g.clip(); g.strokeStyle = "rgba(60,42,30,0.22)"; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 9; i++) { const y = -128 + i * 15; g.moveTo(-4, y); for (let x = -4; x <= w + 12; x += 16) g.lineTo(x, y + dir * x * 0.05 + (hash(i * 9 + Math.round(x / 16)) - 0.5) * 5); } g.stroke(); g.restore(); g.strokeStyle = lit; g.lineWidth = 2; g.beginPath(); pts.slice(1, -1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  wall([[-2, 2], [-2, -132], [m * 0.3, -118], [m * 0.52, -70], [m * 0.8, -38], [m - 8, 2]], "#8d7258", "#c2a27c", 1); wall([[w + 2, 2], [w + 2, -140], [w - (w - m) * 0.32, -120], [w - (w - m) * 0.56, -66], [m + (w - m) * 0.2, -34], [m + 8, 2]], "#7b6350", "#a98c6c", -1);
  { const x0 = m * 0.4, x1 = w - (w - m) * 0.45, y0 = -97, n = 13, at = (k) => [x0 + (x1 - x0) * k, y0 + 26 * 4 * k * (1 - k) * 0.7 + Math.sin(t * 1.1 + k * 5) * 1.2]; g.strokeStyle = "#6a5236"; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); if (i) g.lineTo(x, y); else g.moveTo(x, y); } for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); if (i) g.lineTo(x, y - 9); else g.moveTo(x, y - 9); } g.stroke(); g.fillStyle = "#8a6a42"; for (let i = 0; i < n; i++) if (i !== 5 && i !== 9) { const [x, y] = at((i + 0.5) / n); g.fillRect(x - (x1 - x0) / n * 0.38, y - 1, (x1 - x0) / n * 0.76, 2.4); } } /* 吊板桥，缺了两块 */
  for (const [x, k] of [[w * 0.2, 0.62], [w * 0.8, 0.54]]) { g.fillStyle = "rgba(40,28,20,0.5)"; g.fillRect(x - 30 * k, -38 * k, 58 * k, 38 * k); g.fillStyle = "#5e4630"; g.fillRect(x - 33 * k, -48 * k, 2.6, 48 * k); g.fillRect(x + 26 * k, -34 * k, 2.6, 34 * k); g.fillStyle = "#b29468"; g.beginPath(); g.moveTo(x - 44 * k, -50 * k); g.lineTo(x + 38 * k, -32 * k); g.lineTo(x + 38 * k, -26 * k); g.lineTo(x - 42 * k, -43 * k); g.fill(); }
  floor(g, w, b, "#927a58", "#bfa478"); g.fillStyle = "#86a6aa"; g.beginPath(); g.moveTo(m - 5, 1.4); g.quadraticCurveTo(m - 20, b * 0.4, m - 74, b + 2); g.lineTo(m - 8, b + 2); g.quadraticCurveTo(m + 14, b * 0.4, m + 6, 1.4); g.fill(); g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 9; i++) { const k = (t * 0.1 + hash(i)) % 1, y = 3 + k * b, c = m + 0.5 - k * k * 41, ww = 3 + k * 20; g.moveTo(c - ww * 0.5 + hash(i + 3) * 6, y); g.lineTo(c + ww * 0.3, y); } g.stroke(); /* 承河 */
  g.strokeStyle = "#9a8650"; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 26; i++) { const x = hash(i + 15) * w; g.moveTo(x, 1); g.lineTo(x + 1.5 + Math.sin(t * 1.6 + i) * 1.6, -3 - hash(i + 2) * 6); } g.stroke(); for (let i = 0; i < 18; i++) { const k = (t * 0.09 + hash(i)) % 1; g.fillStyle = "rgba(236,208,156,0.55)"; g.fillRect(-20 + ((hash(i + 7) * w + k * 90) % (w + 30)), -100 + hash(i + 3) * 98, 2.6, 1.1); }
});
const desert = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, [[0, "#070b1f"], [0.55, "#152048"], [1, "#4a3f66"]]); stars(g, w, h, t, 150, 0.92); g.save(); g.globalAlpha = 0.16; g.translate(w * 0.5, -h * 0.72); g.rotate(-0.32); const q = g.createLinearGradient(0, -26, 0, 26); q.addColorStop(0, "rgba(200,210,255,0)"); q.addColorStop(0.5, "rgba(215,222,255,1)"); q.addColorStop(1, "rgba(200,210,255,0)"); g.fillStyle = q; g.fillRect(-w, -26, w * 2, 52); g.restore(); /* 银河 */
  hills(g, w, -16, 44, "#2c2748", 2, 20); hills(g, w, -4, 26, "#3a3152", 6, 22); floor(g, w, b, "#4a3c50", "#6e5a68"); g.strokeStyle = "rgba(255,230,200,0.08)"; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(-2, 6 + i * 8); g.bezierCurveTo(w * 0.3, 2 + i * 8, w * 0.6, 12 + i * 8, w + 2, 5 + i * 8); } g.stroke();
  if (fx.nofire == null) fire(g, w * 0.5, 1, 0.8, t, 0.9); else sparks(g, w * 0.5, 0, t, 5, 12, 30);
});

/* ================= 第七幕 ================= */
/* 一条火苗 */
function tongue(g, x, y, r, hh, t, col) { const a = Math.sin(t * 6) * r * 0.5, e = Math.sin(t * 4.3 + 1) * r * 0.7; g.fillStyle = col; g.beginPath(); g.moveTo(x - r * 0.7, y); g.bezierCurveTo(x - r * 1.35, y - hh * 0.34, x - r * 0.2 + a, y - hh * 0.5, x + e, y - hh); g.bezierCurveTo(x + r * 0.5 + a, y - hh * 0.62, x + r * 1.35, y - hh * 0.32, x + r * 0.7, y); g.closePath(); g.fill(); }
/* 窗帘后面拿弓的人（剪影）。lit = 屋里的火光照在边上的颜色；nocked = 箭还搭在弦上 */
function archer(g, x, y, col, lit, nocked, front) {
  g.save(); g.translate(x, y); g.fillStyle = col; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-12, -30, -7, -47); g.quadraticCurveTo(0, -53, 7, -47); g.quadraticCurveTo(10.5, -30, 9, 0); g.fill(); g.beginPath(); g.moveTo(-8, -48); g.quadraticCurveTo(-10.5, -66, 1, -67.5); g.quadraticCurveTo(9.5, -66, 9, -55); g.quadraticCurveTo(8, -49, 0, -47); g.fill();
  g.fillStyle = front ? "#c59a78" : "#7d6456"; g.beginPath(); g.ellipse(5, -56.5, 3.8, 4.6, 0, 0, 7); g.fill(); g.fillStyle = "#0b0a12"; g.fillRect(5.6, -58.4, 1.8, 2); g.strokeStyle = lit; g.lineWidth = 1; g.beginPath(); g.moveTo(1, -67.3); g.quadraticCurveTo(9.6, -65.6, 9, -55); g.moveTo(7, -47); g.quadraticCurveTo(10.5, -30, 9, -2); g.stroke();
  if (front) { const by = -41; g.strokeStyle = col; g.lineCap = "round"; g.lineWidth = 4.2; g.beginPath(); g.moveTo(-1, -42); g.lineTo(16, by); g.stroke(); g.strokeStyle = "#8a6038"; g.lineWidth = 2; g.beginPath(); g.moveTo(9, by - 19); g.quadraticCurveTo(24, by - 8, 17, by); g.quadraticCurveTo(24, by + 8, 9, by + 19); g.stroke(); g.strokeStyle = "rgba(230,222,205,0.7)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(9, by - 19); if (nocked) g.lineTo(-3, by); g.lineTo(9, by + 19); g.stroke(); if (nocked) { g.strokeStyle = "#c9ab7a"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-3, by); g.lineTo(24, by); g.stroke(); g.fillStyle = "#e8edf4"; g.beginPath(); g.moveTo(29, by); g.lineTo(23, by - 2.6); g.lineTo(23, by + 2.6); g.fill(); } }
  g.restore();
}
/* 寝宫夜。左边一道长窗帘：+stir 轻轻动一下 / +open 拉开，后面站着拿弓的人 / +volley 一起放箭，箭在半路上烧成灰 / +flee 他们跑出去了；+ember 屋子里烧红了 / +burn 火从地板底下冒出来，绕开那张床 */
const bedroom = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, [[0, "#15141f"], [1, "#2a2433"]]); g.fillStyle = "rgba(255,235,200,0.03)"; for (let x = 0; x < w; x += 22) g.fillRect(x, -h, 11, h);
  tallWindow(g, w * 0.42, -34, 44, Math.min(h * 0.6, 116), "#121a38", "#3a4270", "#4a3c34", true); g.fillStyle = "#fbf3d8"; g.beginPath(); g.arc(w * 0.42 + 9, -34 - Math.min(h * 0.6, 116) * 0.7, 6, 0, 7); g.fill(); beam(g, w * 0.42, -56, 38, -w * 0.06, 64, "175,190,240", 0.22);
  floor(g, w, b, "#2c2430", "#473a48"); g.fillStyle = "rgba(120,60,60,0.4)"; g.beginPath(); g.ellipse(w * 0.5, 9, w * 0.3, 7, 0, 0, 7); g.fill();
  const x = Math.min(w * 0.72, w - 60); g.fillStyle = "#4a3424"; g.fillRect(x - 58, -20, 116, 16); g.fillRect(x - 58, -8, 5, 9); g.fillRect(x + 50, -8, 5, 9); g.fillRect(x + 44, -62, 12, 58); g.fillStyle = "#d9d2c2"; g.fillRect(x - 56, -28, 102, 9); g.fillStyle = "#3a5a40"; g.fillRect(x - 56, -29, 66, 13); g.fillStyle = "#efe9da"; g.fillRect(x + 20, -35, 24, 9); /* 床 */
  g.fillStyle = "rgba(60,82,62,0.55)"; g.fillRect(x + 40, -h, 34, h); const cx = x + 110 < w ? x + 96 : x - 80; g.fillStyle = "#4a3424"; g.fillRect(cx - 14, -27, 28, 4); g.fillRect(cx - 11, -23, 3, 23); g.fillRect(cx + 8, -23, 3, 23); const f = 0.92 + 0.08 * Math.sin(t * 9); if (fx.candle == null) { glow(g, cx, -42, 88 * f, "255,190,110", 0.5); g.fillStyle = "#e9dfc6"; g.fillRect(cx - 2, -37, 4, 10); g.fillStyle = "#ffcf7a"; g.beginPath(); g.ellipse(cx, -41, 1.6, 4 * f, 0, 0, 7); g.fill(); } else { g.fillStyle = "#e9dfc6"; g.fillRect(cx - 2, -37, 4, 10); }
  const cw = w * 0.25, op = ease(since(fx.open, t) / 0.6), st = since(fx.stir, t), v = since(fx.volley, t); g.fillStyle = "#0b0a12"; g.fillRect(-2, -h, cw + 2, h);
  if (op > 0) { const n = Math.max(1, Math.round(cw / 40)), m = n + 1, fl = ease(since(fx.flee, t) / 0.7); g.save(); g.translate(-fl * cw * 1.4, 0); for (let i = 0; i < m; i++) archer(g, (i + 0.42) * cw / m, -9, "#1b2130", "#4d566c", false, false); for (let i = 0; i < n; i++) archer(g, (i + 0.5) * cw / n, 0, "#2a3042", "#a8785a", v < 0, true); g.restore(); } /* 前排搭着箭，后排站在他们中间；+flee 都跑出去了 */
  { const W0 = cw * (1 - 0.84 * op), sway = st < 0 ? 0 : Math.sin(st * 9) * 4.5 * Math.exp(-st * 2), n = 9; g.fillStyle = "#33493a"; g.beginPath(); g.moveTo(-2, -h); g.lineTo(W0, -h); g.quadraticCurveTo(W0 + sway * 0.2, -50, W0 + sway, -1); for (let i = n; i >= 0; i--) g.lineTo(W0 * i / n + sway * i / n, i % 2 ? 1 : -1.6); g.lineTo(-2, 0); g.fill(); for (let i = 0; i < n; i++) { const a = W0 * i / n, d = W0 / n; g.fillStyle = i % 2 ? "rgba(0,0,0,0.26)" : "rgba(200,226,190,0.07)"; g.beginPath(); g.moveTo(a, -h); g.lineTo(a + d * 0.6, -h); g.lineTo(a + d * 0.6 + sway * i / n, 0); g.lineTo(a + sway * i / n, 0); g.fill(); } g.strokeStyle = "#8f7a44"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(W0, -h); g.quadraticCurveTo(W0 + sway * 0.2, -50, W0 + sway, -1); g.stroke(); } /* 窗帘 */
  const e = since(fx.ember, t); if (e >= 0) { const k = clamp(e / 2, 0, 1); glow(g, w * 0.5, -10, w * 0.6, "255,110,50", 0.4 * k * (0.9 + 0.1 * Math.sin(t * 7))); sparks(g, w * 0.5, 4, t, 30, w * 0.9, 130, "255,140,70"); }
  const bn = since(fx.burn, t); if (bn >= 0) { const k = ease(bn / 0.8); glow(g, w * 0.4, -10, w * 0.55, "255,110,40", 0.5 * k); for (let i = 0; i < w / 12 + 1; i++) { const q = i * 12 + hash(i + 21) * 8; if (q > x - 72 && q < x + 68) continue; const hh = (20 + hash(i + 5) * 46) * k * (0.82 + 0.18 * Math.sin(t * 9 + i * 2.3)); tongue(g, q, 1, 8, hh, t + i, "rgba(222,78,34,0.9)"); tongue(g, q, 1, 5, hh * 0.62, t * 1.3 + i, "rgba(255,176,84,0.95)"); if (i % 2) tongue(g, q, 1, 2.6, hh * 0.32, t * 1.6 + i, "#fff0c0"); } sparks(g, w * 0.4, -10, t, 26, w * 0.9, 170, "255,190,110"); }
  if (v >= 0 && v < 2.2) for (let i = 0; i < 20; i++) { const q = v - hash(i + 11) * 0.24; if (q < 0) continue; const x0 = cw * (0.45 + hash(i + 3) * 0.55), y0 = -42 - hash(i + 5) * 10, x1 = w * 0.46 - 24 - hash(i + 8) * Math.min(46, w * 0.09), y1 = -16 - hash(i + 13) * 66, k = q / 0.2, a = Math.atan2(y1 - y0, x1 - x0);
    if (k < 1) { g.save(); g.translate(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); g.rotate(a); g.strokeStyle = "#a98a5c"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-18, 0); g.lineTo(0, 0); g.stroke(); g.fillStyle = "#e8edf4"; g.beginPath(); g.moveTo(5, 0); g.lineTo(-1, -2.4); g.lineTo(-1, 2.4); g.fill(); g.restore(); }
    else { const m = clamp((q - 0.2) / 1.1, 0, 1), yy = y1 + m * m * 46; glow(g, x1, yy, 20 * (1 - m) + 2, "255,150,60", 0.95 * (1 - m)); for (let j = 0; j < 6; j++) { g.fillStyle = j % 2 ? `rgba(255,170,90,${0.9 * (1 - m)})` : `rgba(120,108,104,${0.9 * (1 - m)})`; g.fillRect(x1 - j * 3.2 + Math.sin(t * 5 + i + j) * 3 * m, yy + j * 3 * m, 1.7, 1.7); } } } /* 箭 */
});
const corridor = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, [[0, "#120c12"], [1, "#3a1c1a"]]); const n = Math.max(3, Math.round(w / 78)); for (let i = 0; i < n; i++) tallWindow(g, (i + 0.5) * w / n, -40, 22, Math.min(h * 0.56, 100), "#1a1430", "#6a3040", "#2a1e20", true); for (let i = 0; i <= n; i++) pillar(g, i * w / n, 15, h, "#3a2c30", "#5a4040", "#281e24");
  for (let i = 0; i < 6; i++) glow(g, hash(i + 3) * w, -2, 44, "255,120,50", 0.3 + 0.1 * Math.sin(t * 5 + i)); floor(g, w, b, "#2c2024", "#5a3630"); g.fillStyle = "#1a1216"; for (let i = 0; i < 12; i++) { const x = hash(i + 41) * w; g.fillRect(x, -2 - hash(i) * 3, 7 + hash(i + 4) * 13, 4); }
  sparks(g, w / 2, 2, t, 26, w * 1.1, 150, "255,140,70"); mist(g, w, -h * 0.55, 40, t, "40,30,36", 0.3);
  if (since(fx.mask, t) >= 0) { const x = Math.min(w * 0.64 + 38, w - 14); g.save(); g.translate(x, 5); g.rotate(0.12); g.fillStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.ellipse(0, 3, 11, 2.4, 0, 0, 7); g.fill(); g.fillStyle = "#ddd2ba"; g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-7, -11, 1, -11.6); g.quadraticCurveTo(9, -10.6, 9, -1); g.quadraticCurveTo(4, 3.4, -8, 0); g.fill(); g.fillStyle = "#1b1830"; g.fillRect(1.6, -7.4, 4.6, 2.2); g.strokeStyle = "#8f8268"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(5, -11); g.lineTo(3, -7.4); g.moveTo(1, -2.6); g.lineTo(5.6, -2.4); g.stroke(); g.restore(); } /* 地上的面具 */
});

/* ================= 第八幕 ================= */
/* 初之海边：没有风的夜里，海像一盆水，星星倒过来。fx.lit = 水里的星一颗一颗亮起来 / fx.tub = 岸上那盆看星星的水 */
const STAR7 = [[0, 0.28], [0.235, 0.83], [0.5, 0.5], [0.765, 1], [1, 0.39], [0.647, 0], [0.324, 0]]; /* 星之书那一页的七颗星：u 从左到右，v 从下到上。连起来像一件摊开的衣服 */
const STAR = STAR7.map(([u, v]) => [0.36 + u * 0.34, 0.2 + v * 0.36]);
/* 把七颗星和连线画出来：at(u, v, i) 给出每颗的位置；n = 亮了几颗；a = 多亮；gr = 光晕多大 */
function starRobe(g, at, n = 7, a = 1, r = 1.6, gr = 12) {
  const P = STAR7.map(([u, v], i) => at(u, v, i)); g.save(); g.strokeStyle = `rgba(255,240,180,${0.62 * a})`; g.lineWidth = r * 0.6; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < Math.min(n, 7); i++) i ? g.lineTo(P[i][0], P[i][1]) : g.moveTo(P[i][0], P[i][1]); if (n >= 7) g.closePath(); g.stroke();
  for (let i = 0; i < Math.min(n, 7); i++) { glow(g, P[i][0], P[i][1], gr, "255,238,170", 0.7 * a); g.fillStyle = `rgba(255,251,224,${a})`; g.beginPath(); g.arc(P[i][0], P[i][1], r, 0, 7); g.fill(); } g.restore();
}
const lake = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, -16, [[0, "#070c22"], [0.6, "#14204a"], [1, "#36427a"]]); stars(g, w, h, t, 110, 0.86); moon(g, w * 0.8, -Math.min(h * 0.66, 134), 13);
  { const top = (u) => (u < 0.14 ? -42 - u * 40 : -47.6 + Math.pow((u - 0.14) / 0.3, 0.8) * 33) - hash(Math.round(u * 50)) * 2.4; g.fillStyle = "#10183a"; g.beginPath(); g.moveTo(-2, -12); for (let u = 0; u <= 0.4401; u += 0.02) g.lineTo(u * w - 2, top(u)); g.lineTo(w * 0.47, -14); g.lineTo(w * 0.47, -12); g.fill(); for (let i = 0; i < 6; i++) { const u = 0.02 + i * 0.05 + hash(i + 5) * 0.02; g.save(); g.translate(u * w, top(u) + 2); pine(g, 0, 15 + hash(i) * 12, "#0d1532"); g.restore(); } for (const [u, r, y] of [[0.63, 20, 7], [0.7, 11, 4]]) { g.fillStyle = "#1a2450"; g.beginPath(); g.moveTo(u * w - r, -15); g.quadraticCurveTo(u * w - r * 0.4, -15 - y * 1.7, u * w + r * 0.2, -15 - y); g.quadraticCurveTo(u * w + r * 0.8, -15 - y * 0.6, u * w + r, -15); g.fill(); } } /* 岬角、远处的小岛 */
  grad(g, w, -16, b, [[0, "#2e3a70"], [0.35, "#182250"], [1, "#0a1030"]]); /* 水面 */
  g.save(); g.beginPath(); g.rect(-2, -16, w + 4, b + 18); g.clip(); for (let i = 0; i < 46; i++) { const x = hash(i + 3) * w + Math.sin(t * 0.7 + i) * 0.7, y = -14 + hash(i + 77) * (b * 0.55 + 14); g.fillStyle = `rgba(235,240,255,${0.2 + 0.25 * Math.abs(Math.sin(t * 0.6 + i))})`; g.fillRect(x - 1, y, 2, 0.7); }
  const mx = w * 0.8; for (let i = 0; i < 9; i++) { const y = -12 + i * 4.2, r = 15 - i * 1.1 + Math.sin(t * 1.1 + i * 1.7) * 2.4; g.fillStyle = `rgba(251,243,216,${0.5 - i * 0.045})`; g.fillRect(mx - r, y, r * 2, 1.6); } g.restore();
  const kk = since(fx.lit, t); if (kk >= 0) { const sw = Math.min(w * 0.42, 120), cy = -Math.min(h * 0.62, 150), a = clamp(kk - 0.6, 0, 0.75); if (a > 0) starRobe(g, (u, v) => [w * 0.55 + (u - 0.5) * sw, cy - (v - 0.5) * sw * 0.72], 7, a, 1.5, 11); } /* 天上那一件 */
  const k = since(fx.lit, t); if (k >= 0) { g.strokeStyle = `rgba(255,240,180,${clamp(k - 1, 0, 0.6)})`; g.lineWidth = 0.9; g.beginPath(); STAR.forEach(([x, y], i) => { const px = w * x, py = -12 + y * b * 0.5; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); STAR.forEach(([x, y], i) => { const a = clamp(k * 1.6 - i * 0.3, 0, 1); if (!a) return; glow(g, w * x, -12 + y * b * 0.5, 12 * a, "255,238,170", 0.8); g.fillStyle = "#fffbe0"; g.beginPath(); g.arc(w * x, -12 + y * b * 0.5, 1.5 * a, 0, 7); g.fill(); }); }
  g.fillStyle = "#1a2342"; g.beginPath(); g.moveTo(-2, 1); g.lineTo(w * 0.5, 1); g.quadraticCurveTo(w * 0.62, 3, w * 0.52, 7); g.lineTo(-2, 14); g.fill(); g.fillRect(-2, 0, w * 0.98, 2.4); g.fillStyle = "#232e54"; g.fillRect(-2, 0, w * 0.98, 1.2); /* 岸边、伸进水里的石板 */
  { const x = w * 0.88, y = 6 + Math.sin(t * 0.9) * 0.8, a = Math.sin(t * 0.8) * 0.03; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#0e1636"; g.beginPath(); g.moveTo(-27, -9); g.quadraticCurveTo(0, -5, 27, -10); g.quadraticCurveTo(21, 2, 13, 3); g.lineTo(-14, 3); g.quadraticCurveTo(-22, 1, -27, -9); g.fill(); g.strokeStyle = "#3b4a80"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-27, -9); g.quadraticCurveTo(0, -5, 27, -10); g.stroke(); g.strokeStyle = "#25315c"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-6, -7); g.lineTo(-20, -30); g.stroke(); g.restore(); } /* 小船，船上搁着一支桨 */
  if (fx.tub != null) { const x = w * 0.26 + 27; g.fillStyle = "#3a2c2a"; g.beginPath(); g.moveTo(x - 15, -10); g.lineTo(x + 15, -10); g.lineTo(x + 12, 0.6); g.lineTo(x - 12, 0.6); g.fill(); g.strokeStyle = "#6a5344"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 14, -7); g.lineTo(x + 14, -7); g.moveTo(x - 13, -2.6); g.lineTo(x + 13, -2.6); g.stroke(); glow(g, x, -11, 26, "170,190,255", 0.4); g.fillStyle = "#5c74bd"; g.beginPath(); g.ellipse(x, -10, 14, 2.6, 0, 0, 7); g.fill(); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,250,226,${0.55 + 0.4 * Math.sin(t * 1.3 + i * 2)})`; g.fillRect(x - 11 + i * 4 + hash(i) * 2, -11.4 + hash(i + 4) * 2.2, 1.3, 1); } } /* 水盆 */
  g.strokeStyle = "#26345e"; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i < 14; i++) { const x = hash(i + 51) * w * 0.16; g.moveTo(x, 1); g.quadraticCurveTo(x + 2, -12, x + 4 + Math.sin(t + i) * 2, -20 - hash(i) * 14); } g.stroke();
});
/* 烧焦的地，不说在哪儿。fx.seal = 封住以后：天变蓝、她身上披着七颗星 / fx.book = 书合上放在她脚边 / fx.rain = 下雨 */
const ash = bg((g, w, h, t, fx, b) => {
  const s = since(fx.seal, t), k = clamp(s / 2.4, 0, 1); grad(g, w, -h, 0, [[0, "#0e0a1a"], [0.55, "#3a1a2a"], [1, "#a8482c"]]); if (k) { g.globalAlpha = k; grad(g, w, -h, 0, [[0, "#070c22"], [0.6, "#16224c"], [1, "#3c4a80"]]); g.globalAlpha = 1; } stars(g, w, h, t, 40 + Math.round(k * 80), 0.7);
  hills(g, w, -14, 40, "#2a1420", 5, 18); for (let i = 0; i < 5; i++) trunk(g, (i + 0.3 + hash(i) * 0.5) * w / 4.6, 5, -46 - hash(i + 2) * 34, "#1c1018", i + 90); if (!k) for (let i = 0; i < 5; i++) glow(g, hash(i + 8) * w, -4, 60, "255,120,50", 0.34 + 0.1 * Math.sin(t * 4 + i));
  if (k && fx.bare == null) { const x = w * 0.74, m = 0.86 + 0.14 * Math.sin(t * 1.3); glow(g, x, -40, 74, "255,238,180", 0.32 * k * m); starRobe(g, (u, v) => [x + (u - 0.5) * 84, -4 - v * 92], 7, k * m, 1.7, 13); } /* 星星像一件衣服，披在她身上 */
  floor(g, w, b, "#241820", "#5a2f2a"); g.strokeStyle = `rgba(255,130,60,${(0.55 + 0.25 * Math.sin(t * 3)) * (1 - k)})`; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 9; i++) { let x = hash(i + 14) * w, y = 4 + hash(i + 24) * 14; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += 6 + hash(i * 5 + j) * 9; y += (hash(i * 7 + j) - 0.4) * 6; g.lineTo(x, y); } } g.stroke(); if (k < 1) sparks(g, w / 2, 2, t, Math.round(30 * (1 - k)), w * 1.1, 170, "255,140,70");
  if (fx.book != null) { const x = w * 0.74 - 23; glow(g, x, -4, 26, "255,238,180", 0.5 + 0.12 * Math.sin(t * 1.6)); g.fillStyle = "#e9dfc4"; g.fillRect(x - 8, -3.4, 16.4, 3.4); g.fillStyle = "#26305e"; g.fillRect(x - 9, -5, 18, 2); g.fillRect(x - 9, -0.4, 18, 1.6); g.fillRect(x - 9, -5, 2.2, 6); g.fillStyle = "#ffe9a8"; g.fillRect(x + 0.4, -6, 1.6, 1.6); } /* 合上的星之书，留在她脚边 */
  const rn = since(fx.rain, t); if (rn >= 0) { const a = clamp(rn / 1.6, 0, 1); g.fillStyle = `rgba(20,28,48,${0.34 * a})`; g.fillRect(-2, -h, w + 4, h + b); g.strokeStyle = `rgba(190,210,240,${0.42 * a})`; g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < 90; i++) { const x = hash(i + 7) * (w + 60) - 30, y = -h + ((hash(i + 31) * h * 1.2 + t * (230 + hash(i) * 90)) % (h + 10)); g.moveTo(x, y); g.lineTo(x - 2.4, y + 11); } g.stroke(); g.strokeStyle = `rgba(200,220,245,${0.5 * a})`; g.beginPath(); for (let i = 0; i < 16; i++) { const q = (t * 1.6 + hash(i + 3)) % 1, x = hash(i + 60 + Math.floor(t * 1.6 + hash(i + 3)) * 7) * w, r = 1 + q * 4; g.moveTo(x + r, 4 + hash(i) * 12); g.ellipse(x, 4 + hash(i) * 12, r, r * 0.35, 0, 0, 7); } g.stroke(); } /* 雨落到了地上 */
});
const study = bg((g, w, h, t, fx, b) => {
  grad(g, w, -h, 0, [[0, "#4a3a34"], [1, "#6a5040"]]); g.fillStyle = "rgba(0,0,0,0.08)"; for (let x = 0; x < w; x += 26) g.fillRect(x, -h, 13, h); const wx = w * 0.6; tallWindow(g, wx, -30, 58, Math.min(h * 0.62, 118), "#e89a62", "#f7d794", "#5a4030", false); beam(g, wx, -50, 52, -w * 0.12, 60, "255,206,130", 0.32); glow(g, wx, -70, 120, "255,196,120", 0.3);
  floor(g, w, b, "#5a4032", "#80604a"); g.fillStyle = "rgba(255,220,160,0.12)"; g.beginPath(); g.moveTo(wx - 60, 2); g.lineTo(wx + 10, 2); g.lineTo(wx - 14, 20); g.lineTo(wx - 104, 20); g.fill();
  const x = w * 0.14; g.fillStyle = "#3e2a1e"; g.fillRect(x - 24, -104, 48, 104); g.fillStyle = "#5a4030"; for (let r = 0; r < 4; r++) { g.fillRect(x - 21, -100 + r * 25, 42, 21); for (let i = 0; i < 7; i++) { const c = ["#8a4038", "#4c6a50", "#b08a4c", "#4a5a7a", "#7a5a6a"][Math.floor(hash(i + r * 9) * 5)]; g.fillStyle = c; g.fillRect(x - 19 + i * 5.6, -96 + r * 25 + hash(i * 3 + r) * 4, 4.4, 17 - hash(i * 3 + r) * 4); } g.fillStyle = "#5a4030"; } /* 书架 */
  g.fillStyle = "#4a3222"; g.fillRect(w * 0.9 - 17, -24, 34, 3.6); g.fillRect(w * 0.9 - 14, -21, 3, 21); g.fillRect(w * 0.9 + 11, -21, 3, 21); g.fillStyle = "#c9a24c"; g.beginPath(); g.moveTo(w * 0.9 - 9, -24); g.lineTo(w * 0.9 - 10, -32); g.lineTo(w * 0.9 - 5, -28.4); g.lineTo(w * 0.9, -34); g.lineTo(w * 0.9 + 5, -28.4); g.lineTo(w * 0.9 + 10, -32); g.lineTo(w * 0.9 + 9, -24); g.fill(); /* 搁在一边的王冠 */
});

/* 关卡的背景也用这些零件（关卡里 1 像素 = 1 个单位） */
export { throneSeat, grad, glow, stars, moon, hills, fire, sparks, wallTorch, bricks, battlement, flag, tent, trunk, pine, mist, pillar, tallWindow, beam, temple2, roofs, ease, STAR7, starRobe };

const DAY = { sky: [[0, "#9fb4c8"], [0.6, "#c9cdc4"], [1, "#ded3b4"]], far: "#8e8f98", scaf: "#6f6e78", k: 0.6, wall: "#8f8676", wallD: "#80776a", wallL: "#a39a86", tree: "#4a3a2e", leaf: "#c08a3c", leaf2: "#a8662e", floor: "#9a8f76", line: "#b8ac8c" };
addScenes({
  cell: cell({ marks: 2 }), "cell-late": cell({ marks: 22 }), "cell-day": cell({ day: true, marks: 13 }),
  court: court(DAY), "court-dusk": court({ ...DAY, sky: [[0, "#4a4a72"], [0.55, "#c07a62"], [1, "#eab072"]], sun: true, far: "#6a5a70", scaf: "#4c4258", k: 0.66, wall: "#7a6660", wallD: "#6c5a56", wallL: "#97796a", floor: "#7d6a5c", line: "#a88a70" }),
  roof, "gate-night": gate({}), "gate-war": gate({ fire: true }),
  camp: camp({ sky: [[0, "#4a4468"], [0.6, "#b06a5a"], [1, "#e6a468"]], sun: "255,190,120", hill: "#6a4e60", hill2: "#54404e", pine: "#3e3340", tent: "#a8967a", tent2: "#8f9a86", edge: "#5a4a3a", floor: "#6a5646", line: "#8a705a", fire: 0.8 }),
  "camp-night": camp({ sky: [[0, "#0a0e20"], [0.6, "#182040"], [1, "#2c3052"]], star: 70, moon: true, hill: "#1a2038", hill2: "#141a2e", pine: "#101526", tent: "#4a4650", tent2: "#424c50", edge: "#26242e", lit: "#e0a860", floor: "#2a2a38", line: "#404054", fire: 1.1 }),
  "camp-dawn": camp({ sky: [[0, "#7f8ba6"], [0.6, "#b7b4ba"], [1, "#e2cfb8"]], hill: "#8a8fa0", hill2: "#747a8c", pine: "#5c6474", tent: "#b0a896", tent2: "#9ca89e", edge: "#6a645c", floor: "#857e74", line: "#a39a8c" }),
  tent: tentIn, forest, hall, throne: throne({ wall: [[0, "#17131f"], [1, "#2e2634"]], win: ["#111833", "#3a3f6a"], frame: "#5a4a40", pil: "#4a4250", pilL: "#6a5e6c", pilD: "#362f3c", floor: "#332a36", line: "#574858", carpet: "#6a2630", step: "#4a4250" }),
  "throne-day": throne({ day: true, wall: [[0, "#8a8088"], [1, "#a8998c"]], win: ["#cfe0ee", "#fbeecb"], frame: "#7a6656", pil: "#a89c94", pilL: "#cfc4b4", pilD: "#8a7f7a", floor: "#8a7c74", line: "#b8a894", carpet: "#8a3a40", step: "#a89c94" }),
  valley, desert, bedroom, corridor, lake, ash, study,
}, { "cell-day": 0.32, court: 0.28, "court-dusk": 0.34, "camp-dawn": 0.3, "throne-day": 0.28, valley: 0.28, study: 0.32 });
