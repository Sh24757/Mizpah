// 经典造型：每个角色照人设各画各的（2026-12-25 重画，以前是同一个小人换颜色）。竞技场 fighter.js 和不死长夜 game.js 共用。
// 只管样子：动作、判定、武器长短都不在这里。坐标：脚底 0，胯 -24，肩 -56，头心 (2,-67) 半径 11，朝右。
// 手臂坐标：肩在原点，手在 (0,18)，武器往 +y 伸。没登记的人（剧情里的路人）用最早那个小人的样子。
import { drawHelmet } from "./moves.js?v=1798840097";
import { handOf, handB, tipOf } from "./strikes.js?v=1798840097";
import { shaftOf, holdFx } from "./holds.js?v=1798840097";
import { RAGS, caneShape, drawOrb } from "./xiling.js?v=1798840097";
import { ximengHair, ear, xiancaiHair, ribbonBow, blush, shade, locks, beard, longEar, hat, spiral, oldBrow } from "./hair.js?v=1798840097";
import { drawFlag, drawPole, heldFlag } from "./huona-flag.js?v=1798840097";
import { drawSpear, bridgeMark } from "./beike-spear.js?v=1798840097";

const cache = new Map();
const path = (d) => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
const fill = (g, c, d) => { g.fillStyle = c; g.fill(path(d)); };
const line = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(path(d)); };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

/* 披风：从肩往后垂，跑起来往后飘。hem 是下摆的样子：flat 平、rag 破、wave 浪、leaf 叶 */
function cape(g, c, s, { len = 34, wide = 14, hem = "flat", top = -56, x = 6, rag = false } = {}) {
  const fl = Math.min(16, s.v * 0.05), sw = Math.sin(s.anim * (s.v > 40 ? 11 : 2.4)) * (s.v > 40 ? 2.5 : 1), y = top + len - fl * 0.5;
  const ax = -9 - wide - fl, ay = y + sw, bx = 3, by = y + 1;
  g.fillStyle = c; g.beginPath(); g.moveTo(x, top); g.lineTo(-8, top); g.quadraticCurveTo(-13 - wide * 0.5 - fl * 0.6, top + len * 0.45, ax, ay);
  const n = hem === "flat" ? 1 : 4;
  for (let i = 0; i < n; i++) {
    const x0 = ax + (bx - ax) * i / n, x1 = ax + (bx - ax) * (i + 1) / n, xm = (x0 + x1) / 2, y1 = ay + (by - ay) * (i + 1) / n;
    if (hem === "rag") { g.lineTo(xm, y1 - 6 - (i % 2) * 3); g.lineTo(x1, y1 + (i % 2) * 3); }
    else if (hem === "wave" || hem === "leaf") g.quadraticCurveTo(xm, y1 + (hem === "leaf" ? 11 : 7), x1, y1);
    else g.lineTo(x1, y1);
  }
  g.closePath(); g.fill(); if (rag) { g.save(); g.clip(); rags(g, ax - 4, top - 1, 4 - ax + 14, len + 14); g.restore(); }
}
/* 百衲衣的布：从 (x,y) 起拼一片，w 宽 h 高，针脚是浅色虚线 */
function rags(g, x, y, w, h, z = 8.5) {
  for (let r = 0; r * z < h; r++) for (let c = -1; c * z < w; c++) { g.fillStyle = RAGS[(r * 3 + c * 2 + 16 + (r % 3)) % 8]; g.fillRect(x + c * z + (r % 2) * z * 0.5, y + r * z, z + 0.4, z + 0.4); }
  g.strokeStyle = "rgba(243,231,201,0.85)"; g.lineWidth = 0.9; g.setLineDash([2, 1.8]); g.beginPath(); for (let r = 1; r * z < h; r++) { g.moveTo(x, y + r * z); g.lineTo(x + w, y + r * z); } for (let r = 0; r * z < h; r++) for (let c = 0; c * z < w; c++) { const X = x + c * z + (r % 2) * z * 0.5; g.moveTo(X, y + r * z); g.lineTo(X, y + r * z + z); } g.stroke(); g.setLineDash([]);
}
/* 飘带：围巾、发尾 */
function ribbon(g, c, s, x, y, len, w, drop = 0.5) {
  const run = Math.min(1, s.v / 180), a = Math.sin(s.anim * (3 + run * 8)) * (2 + run * 2), dx = -len * (0.35 + 0.6 * run), dy = len * (1 - run * 0.8) * drop * 1.6;
  g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.55, y + dy * 0.2 + a, x + dx, y + dy - a); g.stroke();
}
/* 一绺头发：先往后翘一点再垂下去，跑起来往后飘，越往尾巴越细。dx 往后偏多少。身子前倾的时候（s.lean）反着转回来，不然会飞到天上去 */
function lock(g, c, s, x, y, len, w, dx = 0) {
  const run = Math.min(1, s.v / 180), a = Math.sin(s.anim * (3 + run * 8)) * (1.4 + run * 2.4), ex = -len * (0.42 + 0.46 * run) - dx, ey = len * (0.9 - run * 0.62) - a, cx = -len * (0.42 + 0.06 * run) - dx * 0.6, cy = len * 0.06 + a * 0.4;
  g.save(); g.translate(x, y); g.rotate(-(s.lean || 0) * 0.85); g.fillStyle = c; g.beginPath(); g.moveTo(1, -w * 0.5); g.quadraticCurveTo(cx - w * 0.6, cy - w * 0.4, ex, ey); g.quadraticCurveTo(cx + w * 0.7, cy + w * 0.9, 2, w * 0.5); g.closePath(); g.fill(); g.restore();
}
/* 费尔的拐杖：黑木头，铜头，底下包一圈铁。原点在肩上，手在 (0,18)，杖头在手后面 */
export function caneStick(g, L, px) {
  line(g, "#2c1c14", px ? 5 : 4.4, `M0 9L0 ${L - 1}`); if (!px) line(g, "#7a5034", 1.5, `M-0.9 11L-0.9 ${L - 4}`); g.shadowBlur = 0; line(g, "#c8a24c", px ? 5 : 4.6, `M0 12.4L0 14M0 ${L - 3}L0 ${L}`); dot(g, "#8a6420", 0, 8.4, 4.5); dot(g, "#e3b552", 0, 8, 3.8); if (!px) dot(g, "#fff0c0", -1.2, 6.8, 1.2);
}
/* 费尔的油灯：提环、铜盖、四面玻璃，里头一点火，手抖它也抖。(x,y) 是手；tilt 把身子的前倾转回来，灯总是垂着的；high 正举着照人，火大一点 */
let halo = null;
export function lantern(g, x, y, an, tilt = 0, px = false, high = 0) {
  if (!halo) { halo = document.createElement("canvas"); halo.width = halo.height = 96; const c = halo.getContext("2d"), G = c.createRadialGradient(48, 48, 2, 48, 48, 47); G.addColorStop(0, "rgba(255,214,130,0.75)"); G.addColorStop(0.45, "rgba(255,190,90,0.24)"); G.addColorStop(1, "rgba(255,180,80,0)"); c.fillStyle = G; c.fillRect(0, 0, 96, 96); }
  const q = Math.sin(an * 17) * 0.05 + Math.sin(an * 2.6) * 0.09, f = 1 + 0.12 * Math.sin(an * 23) + 0.35 * high; g.save(); g.shadowBlur = 0; g.translate(x, y); g.rotate(tilt + q); const r = (px ? 21 : 25) * f; g.drawImage(halo, -r, 11 - r, r * 2, r * 2);
  line(g, "#c8a24c", px ? 2 : 1.4, "M0 0L0 3.4M-3.6 6.4Q0 0.6 3.6 6.4"); fill(g, "#3a2a18", "M-5.4 17.6h10.8v2.8h-10.8zM-5 6h10l-1.6 -2.6h-6.8z"); fill(g, "#ffe39a", "M-4.2 6.4h8.4v11h-8.4z"); fill(g, "#fff8dc", `M-1.8 16.4Q-2.6 12.6 0 ${8.6 - high}Q2.6 12.6 1.8 16.4Z`); line(g, "#c8a24c", px ? 2 : 1.3, "M-4.4 6v12M4.4 6v12M-5.4 6h10.8M-5.4 18.4h10.8"); g.restore();
}
const face = (g, C) => dot(g, C.skin, 2, -67, 11), FLAT = { flat: true };
const cap = (g, C) => { g.fillStyle = C.hair; g.beginPath(); g.arc(0, -71, 11.5, Math.PI * 0.95, Math.PI * 2.1); g.fill(); };
const body = "M-11 -24L-9 -56L10 -56L12 -24Z";

/* back = 身后，torso = 身体，head = 头，over = 盖在头和肩上面的。legs = [腿色, 粗, 靴色]。cuff 袖口一圈的颜色；held(g) 后手里拿的东西（原点是后手，尘洛的书）；under：上臂藏在披肩（over）底下 */
const LOOKS = {
  lenie: { legs: ["#2a2440", 6, "#6b4a34"],
    back: (g, C, s) => cape(g, C.cloakDark, s, { len: 30, wide: 9, hem: "rag" }),
    torso(g, C) { /* 大一号的外套，下摆快到膝盖 */
      fill(g, "#4d4660", "M-13 -17L-10 -56L11 -56L14 -17L7 -20L1 -16L-6 -20Z"); fill(g, C.glow, "M-10 -56L11 -56L8 -50L1 -47L-6 -50Z");
      line(g, "#8a5f3c", 3.5, "M-8 -54L11 -30"); fill(g, "#8a5f3c", "M5 -33h9v9h-9z"); fill(g, C.glow, "M8 -30h3v3h-3z"); },
    head(g, C) { face(g, C); fill(g, C.hair, "M-11 -62L-14 -71L-9 -73L-11 -82L-3 -79L1 -87L5 -80L12 -83L11 -76L16 -72L11 -71L7 -74L3 -69L-1 -73L-5 -65Z"); } },
  weijie: { low: 2, legs: ["#27324a", 5.5, "#1c2436"],
    back(g, C, s) { cape(g, C.cloakDark, s, { len: 46, wide: 6 }); ribbon(g, C.hair, s, -8, -72, 22, 5.5, 0.7); },
    torso(g, C) { fill(g, C.cloak, "M-10 -12L-9 -56L9 -56L12 -12L5 -14L3 -32L0 -14Z"); line(g, "#7ea6dc", 1.8, "M3 -54L3 -32M-9 -50L-10 -14"); fill(g, "#c8d4e6", "M-10 -35h21v4h-21z"); fill(g, "#fff", "M0 -36h5v6h-5z"); },
    head(g, C) { face(g, C); cap(g, C); fill(g, C.hair, "M-11 -70L-10 -58L-6 -65ZM6 -80L14 -70L9 -71Z"); fill(g, "#6f9bd8", "M-11 -74h5v5h-5z"); },
    over(g, C, s) { ribbon(g, "#d6e4f7", s, -5, -55, 44, 7, 0.55); ribbon(g, "#b4c9e6", s, -6, -53, 32, 5, 0.7); fill(g, "#e6effb", "M-10 -60Q2 -53 13 -60L12 -52Q2 -47 -10 -52Z"); } },
  selians: { legs: ["#6c717c", 8, "#474c57"],
    back: (g, C, s) => cape(g, "#7a2530", s, { len: 42, wide: 13, hem: "rag" }),
    torso(g, C) { fill(g, C.cloak, "M-13 -22L-12 -56L13 -56L14 -22L1 -18Z"); fill(g, "#9aa0ab", "M-11 -56L13 -56L12 -40L2 -34L-10 -40Z"); line(g, "#6c717c", 1.8, "M2 -55L2 -35"); fill(g, C.cloakDark, "M-13 -33h27v5h-27z"); fill(g, "#c9a24c", "M-1 -34h6v7h-6z"); },
    head(g, C) { drawHelmet(g, 0, { ...C, hair: "#a3313d" }); line(g, "#6c717c", 1.5, "M9 -66L9 -59M12 -66L12 -59"); },
    over(g) { fill(g, "#b3b8c2", "M-15 -50Q-14 -60 -4 -58L-2 -50Q-8 -46 -15 -50Z"); line(g, "#c9a24c", 1.6, "M-15 -50Q-8 -46 -2 -50"); },
    noEye: true, blade(g, C, L) { line(g, "#5b3b2a", 4, "M0 13L0 22"); line(g, "#c9a24c", 5, "M-9 22L9 22"); g.fillStyle = C.blade; g.beginPath(); g.moveTo(-5, 24); g.lineTo(-5, L - 8); g.lineTo(0, L); g.lineTo(5, L - 8); g.lineTo(5, 24); g.fill(); g.shadowBlur = 0; line(g, "#a9b0bd", 1.6, `M0 26L0 ${L - 10}`); } },
  ximeng: { legs: ["#4a3a2a", 6, "#5a3a24"], sleeve: "#e4d9bd", fore: "#7d5632", /* 往后吹的乱发，短披肩，白衬衣外面套绿猎装 */
    back(g, C, s) { /* 箭袋背在背上 */
      cape(g, C.cloakDark, s, { len: 34, wide: 9, hem: "rag" }); g.save(); g.translate(-6, -36); g.rotate(-0.2); g.translate(5, 38); line(g, "#e9e2cf", 1.6, "M-17 -62L-21 -73M-14 -63L-16 -75M-11 -64L-11 -75"); fill(g, "#d8604a", "M-23 -75l4 -2l1 6l-3 1zM-18 -78l4 0l0 6l-3 0zM-13 -78l4 0l0 6l-4 0z"); fill(g, "#7a5530", "M-20 -62L-9 -66L-2 -38L-11 -35Z"); fill(g, "#a87a48", "M-20 -62L-9 -66L-8 -61L-19 -57Z"); g.restore(); },
    torso(g, C) { fill(g, "#6e7f4a", "M-12 -18.6L-9 -36L-9 -56L10 -56L10.6 -36L13 -18.6Z"); fill(g, "#e9dfc6", "M2 -56L9 -56L6 -44Z"); fill(g, C.cloak, "M-12 -45L-10 -57L11 -57L13.4 -46L8.6 -48L5.6 -43L1 -46.6L-4 -41L-7.4 -46Z"); line(g, "#6b4a2c", 3, "M8 -46L-9 -34"); fill(g, "#6b4a2c", "M-10.4 -35h22v4.4h-22z"); fill(g, "#d9b45a", "M2 -35.6h4.6v5.6h-4.6z"); fill(g, "#c98a5a", "M3 -28.6h7v7h-7z"); line(g, "#f0dfc0", 1, "M4 -29.6v2M7 -29.6v2M9 -26.6h2M9 -23.6h2M2 -25.6h2"); dot(g, "#e8c05c", 7, -52, 2); },
    head(g, C) { ximengHair(g, C.hair, "man", "back", FLAT); face(g, C); ear(g, C.skin, true); ximengHair(g, C.hair, "man", "front", FLAT); line(g, "#33231a", 1.4, "M6.2 -71.4L11 -71.2"); } },
  xiancai: { legs: ["#4a3b58", 5, "#2a2033"], armW: 5.4, fore: "#33273e", /* 高马尾扎橙色发带，兜帽放下来，收腰的短袍 */
    back(g, C, s) { cape(g, C.cloakDark, s, { len: 34, wide: 6, hem: "rag" }); const dk = shade(C.hair, "#120c1e", 0.3); lock(g, dk, s, -9, -77.6, 42, 9, -3); lock(g, dk, s, -9, -78.4, 34, 8, 5); lock(g, C.hair, s, -9, -78.4, 39, 10, 1); lock(g, shade(C.hair, "#a58ad0", 0.3), s, -9, -79.4, 31, 3.4, 1.6); lock(g, C.glow, s, -10, -78, 19, 4.4, -2); lock(g, "#d9713a", s, -10, -78, 15, 4, 5); },
    torso(g, C) { fill(g, "#8f77a4", "M-8 -33L9.4 -33L15.6 -14.6Q12 -10.6 8.8 -14.4Q5.4 -10.6 1.8 -14.4Q-2 -10.6 -5.4 -14.4Q-9 -10.6 -13 -14.6Z"); fill(g, C.cloak, "M-7.4 -56L9 -56L8.4 -36L14.2 -18.6Q10.8 -15 7.8 -18.6Q4.8 -15 1.6 -18.6Q-1.8 -15 -5 -18.6Q-8.4 -15 -11.8 -18.6L-6.8 -36Z"); fill(g, "#eadcc8", "M2 -56L8.4 -56L5.6 -47Z"); fill(g, "#c9703a", "M-7.2 -38.4L8.8 -38.4L9.8 -32L-8.2 -32Z"); fill(g, "#7a3a1c", "M3 -39h3.2v7.6h-3.2z"); fill(g, "#e9dbb8", "M-13 -34h9.4v11h-9.4z"); fill(g, "#b89a6a", "M-13.8 -35h11v2.6h-11z"); line(g, "#8f7a56", 1, "M-11 -30h5M-11 -27.4h5M-11 -25h4"); },
    head(g, C) { face(g, C); blush(g, 5.4, -61.8, 0.36); xiancaiHair(g, C.hair, FLAT); ribbonBow(g, C.glow); },
    over(g, C) { fill(g, C.cloakDark, "M2 -58Q-8 -62.6 -15 -57.6Q-19 -52 -12.6 -45.6Q-6 -43 -1 -47Z"); fill(g, C.cloak, "M-11 -46.6Q-11.6 -59 1 -58Q12.6 -58.6 12.2 -47.4L6.4 -50L2 -45L-3.4 -49.4Z"); fill(g, C.cloakDark, "M-8.6 -58Q2 -52.4 11.8 -58L10 -53.4Q2 -50.4 -6.4 -53.6Z"); dot(g, "#e08a52", 6.2, -52, 2); },
    off(g, C) { line(g, C.cloak, 5, "M-2 -50L-12 -36"); line(g, C.blade, 3, "M-13 -36L-24 -27"); } },
  yanxin: { legs: ["#453d4e", 8.6, "#6e5140"], armW: 8.4, fore: "#e6b388", /* 粗布领子、石片似的旧披风，一边肩上一块錾了回纹的金甲，赭金长腰带，山里凿出来的石剑 */
    back(g, C, s) { cape(g, C.cloakDark, s, { len: 39, wide: 16, hem: "rag", x: 8 }); cape(g, "#6d594e", s, { len: 28, wide: 14, hem: "rag", x: 8 }); fill(g, "#7d6757", "M-17 -45L-18 -55L-13 -62L-4 -64.4L4 -60L4 -46Z"); },
    torso(g, C) { fill(g, C.cloak, "M-16 -13L-15 -57L16 -57L17.4 -13L9 -15.6L1 -11.6L-8 -15.6Z"); fill(g, "#8a6f5b", "M3 -57L15.6 -57L16 -44L9.4 -37L4.6 -44Z"); fill(g, "#eaa93a", "M-15.4 -36.6h32.4v7.2h-32.4z"); fill(g, "#c5832a", "M-15.5 -32h32.6v2.6h-32.6z"); fill(g, "#c5832a", "M0.6 -30L6.6 -30L6.2 -15.4L3.4 -17.6L0.2 -14.8Z"); fill(g, "#eaa93a", "M5 -30L11.4 -30L12.8 -11.6L9.4 -14L6 -10.8Z"); fill(g, "#f7cf78", "M3.4 -37.8h7.6l1 9h-9.4z"); },
    head(g, C) { locks(g, "yanxin", C.hair, "back", FLAT); face(g, C); ear(g, C.skin, true); beard(g, C.hair, FLAT); locks(g, "yanxin", C.hair, "top", FLAT); line(g, "#33201a", 2.2, "M4.8 -71.6L12 -70.6"); },
    over(g, C) { fill(g, "#a48b74", "M-16.6 -44.8L-17.6 -54L-12 -60.6L-6 -56.4L1 -52.6L8 -53.6L14.6 -58L18 -52.4L16.6 -45.6L10.4 -41.2L3.4 -45.4L-4.6 -40.8L-11.4 -45.6Z"); fill(g, "#c3ab90", "M8 -53.6L14.6 -58L18 -52.4L11 -48.6Z"); g.save(); g.translate(-9.6, -50.4); g.scale(0.92, 0.92); fill(g, "#8d5a20", "M-11.4 6L-12.4 -4L-6.6 -10.6L5.2 -9.4L9.8 -1.6L7.6 7.2L-1.8 9.8Z"); fill(g, "#dea23a", "M-10 4.6L-10.8 -3.6L-5.8 -9L4.4 -7.8L8.2 -1.2L6.4 5.6L-1.6 7.8Z"); fill(g, "#f6d080", "M-10.8 -3.6L-5.8 -9L4.4 -7.8L8.2 -1.2L6 -2L3.2 -6L-5 -6.8L-9.4 -2.4Z"); spiral(g, "#8d5a20", 1.7); g.restore(); },
    blade(g, C, L) { /* 石剑：整块凿出来的，一面亮一面暗，靠剑格的地方錾着一段金回纹 */
      fill(g, "#8b7f78", "M-3.8 5.4L3.8 5.4L4.8 9.4L0 11.6L-4.8 9.4Z"); line(g, "#46332a", 4.8, "M0 11L0 20"); line(g, "#a07a55", 1.2, "M-2.2 12.4L2.2 14M-2.2 15.6L2.2 17.2"); g.fillStyle = C.blade; g.beginPath(); g.moveTo(-7.4, 25); g.lineTo(-7.8, L - 13); g.lineTo(-2.4, L); g.lineTo(6.8, L - 9); g.lineTo(7.6, 25); g.fill(); g.shadowBlur = 0;
      fill(g, "#a99f97", `M0.8 25L2.2 ${L - 20}L-2.4 ${L}L6.8 ${L - 9}L7.6 25Z`); fill(g, "#efe8de", `M-7.4 25L-1.6 25L-3.2 ${L - 22}L-7.7 ${L - 17}Z`); fill(g, "#857a74", `M7.5 29.6L3.6 35L7.2 40.6ZM2.2 ${L - 20}L-2.4 ${L}L3 ${L - 6.6}Z`); line(g, "#dea23a", 1.4, "M-4.6 28.4h7.4v5.6h-4.6v-2.8h1.8");
      fill(g, "#857a74", "M-10.6 20.2L10.6 20.2L11.6 25.8L-11.6 25.8Z"); fill(g, "#bdb2a8", "M-10.6 20.2L10.6 20.2L10 22.6L-10 22.6Z"); } },
  chaolin: { under: true, legs: ["#33446e", 5.6, "#6a4636"], sleeve: "#f3ead4", fore: "#f0c39b", /* 到下巴的短发、尖耳朵、脑后一小束；浪花边短披风别一枚圆扣，藏青短衫，草绳腰带 */
    back(g, C, s) { cape(g, C.cloakDark, s, { len: 38, wide: 9, hem: "wave" }); cape(g, C.cloak, s, { len: 33, wide: 8, hem: "wave" }); lock(g, shade(C.hair, "#120c1e", 0.3), s, -11, -61, 21, 6, 1); lock(g, C.hair, s, -11, -61.6, 18, 6, -3); dot(g, "#e2ab58", -11.4, -60.8, 2.9); },
    torso(g, C) { fill(g, "#7fd6c0", "M-8.4 -36L8.8 -36L15 -12.8Q11.4 -8 7.8 -12Q4 -8 0.4 -12Q-3.2 -8 -6.8 -12Q-10.4 -8 -14 -12.8Z"); fill(g, "#33446e", "M-8.6 -56L9.4 -56L9 -36L14.4 -15.4Q11 -11 7.6 -14.8Q4 -11 0.4 -14.8Q-3.2 -11 -6.8 -14.8Q-10.2 -11 -13.4 -15.4L-8.6 -36Z"); fill(g, C.skin, "M2.4 -56.4L9.2 -56.4L6.4 -48.6Z"); fill(g, "#a87436", "M-9 -37.4h18.6v5.4h-18.6z"); dot(g, "#e2ab58", 4.6, -34.6, 2.9); line(g, "#d79c4e", 2, "M4 -32L2 -21M5.6 -32L6.4 -18"); line(g, "#d79c4e", 3.2, "M2.6 -24L2 -20.6M6.2 -21.6L6.4 -18"); },
    head(g, C) { locks(g, "chaolin", C.hair, "back", { ...FLAT, lite: "#7fd6c0" }); face(g, C); blush(g, 6, -61.6, 0.34); locks(g, "chaolin", C.hair, "top", { ...FLAT, lite: "#7fd6c0" }); longEar(g, C.skin); },
    over(g, C) { fill(g, C.cloak, "M-13 -42.6Q-14 -58.8 0 -58.6Q12.6 -58.8 13.4 -48.6L9.4 -51L6 -47.4Q3.8 -41.6 -0.4 -44Q-3.6 -38.6 -7.2 -42Q-10 -38.8 -13 -42.6Z"); line(g, "#a5e6cf", 1.7, "M-13 -42.6Q-10 -38.8 -7.2 -42Q-3.6 -38.6 -0.4 -44Q3.8 -41.6 6 -47.4"); fill(g, C.cloakDark, "M-9 -57.6Q1 -52.6 11.4 -56L10 -52Q2 -49 -6.6 -52.8Z"); dot(g, "#8a5a30", 6.6, -51, 3.3); dot(g, "#e9b862", 6.6, -51.2, 2.2); },
    blade(g, C, L) { /* 玉头潮杖：杖头一弯玉钩，两头尖、中间厚，口朝前；底下两道玉箍 */
      const c = L - 5; line(g, "#5d3f2a", 4.2, `M0 10L0 ${L - 13}`); line(g, "#8a6242", 1.4, `M-0.9 12L-0.9 ${L - 14}`); fill(g, "#7fc7a4", `M-3.2 ${L - 16.6}h6.4v2.2h-6.4zM-3.6 ${L - 13.4}h7.2v2.2h-7.2z`); g.shadowBlur = Math.max(g.shadowBlur, 5); g.fillStyle = C.blade; g.beginPath(); g.arc(0, c, 8, 2.95, 8.05); g.arc(-0.9, c + 0.9, 4.9, 7.95, 3.05, true); g.closePath(); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = "#e6fbef"; g.lineWidth = 1.3; g.beginPath(); g.arc(0, c, 6.9, 4.9, 6.9); g.stroke(); dot(g, C.glow, -0.6, c + 0.6, 2.1); dot(g, "#ecfff9", -1, c + 1.2, 0.8); } },
  tengxi: { low: 2, legs: ["#efd2b0", 5, "#5c7d3c"],
    back: (g, C, s) => cape(g, C.cloakDark, s, { len: 24, wide: 8, hem: "leaf" }),
    torso(g, C) { fill(g, "#e9f0cf", "M-9 -28L-8 -56L9 -56L10 -28Z"); fill(g, C.cloak, "M-10 -34L11 -34L17 -21Q12 -15 9 -20Q6 -12 2 -20Q-2 -12 -5 -20Q-9 -14 -15 -21Z"); line(g, "#8fc46a", 1.3, "M-8 -32L-10 -20M1 -32L2 -19M8 -32L11 -20"); fill(g, "#b98a4a", "M-10 -36h21v3h-21z"); },
    head(g, C, s) { /* 两个发髻，各夹一片叶子 */
      const a = Math.sin(s.anim * 5) * 0.12; dot(g, C.hair, -10, -78, 6); dot(g, C.hair, 9, -81, 5.5); face(g, C); cap(g, C); fill(g, C.hair, "M-11 -72L-11 -61L-6 -67ZM5 -82L15 -71L9 -72Z");
      for (const [x, y, r] of [[-12, -82, -0.7], [10, -85, 0.35]]) { g.save(); g.translate(x, y); g.rotate(r + a); fill(g, "#8fd06a", "M0 0Q-7 -7 0 -15Q7 -7 0 0Z"); line(g, "#4f8a52", 1, "M0 0L0 -11"); g.restore(); } dot(g, "#fff", -5, -80, 2.4); dot(g, "#f3d27a", -5, -80, 1); },
    over(g, C) { fill(g, "#7dbb5c", "M-12 -45Q-11 -58 1 -58Q12 -57 13 -46L7 -48L3 -42L-2 -48L-7 -42Z"); },
    blade(g, C, L) { line(g, "#7a5a34", 3.5, `M0 10Q-3 ${L * 0.5} 1 ${L * 0.7}T0 ${L - 6}`); fill(g, C.blade, `M0 ${L - 10}Q-9 ${L - 8} -7 ${L + 1}Q1 ${L} 0 ${L - 10}ZM0 ${L - 8}Q8 ${L - 9} 8 ${L - 1}Q1 ${L} 0 ${L - 8}Z`); line(g, "#6aa84f", 1.5, `M-3 20Q3 22 -1 27`); } },
  chenluo: { under: true, legs: ["#332c42", 5.2, "#7a4a32"], cuff: "#f4e8cf", /* 睡乱了的黑发、金边单片镜；紫红学士长衫、奶白领巾、沙金披肩，一只手托着那本神阶书 */
    back(g, C, s) { cape(g, "#8a5f28", s, { len: 43, wide: 8, hem: "rag" }); cape(g, "#c4913f", s, { len: 36, wide: 7 }); },
    held(g) { g.rotate(-0.16); fill(g, "#5e1f2f", "M-10.6 -9.4h15.6q2 0 2 2v14.6q0 2 -2 2h-15.6z"); fill(g, "#f6ecd2", "M-10.4 6.2h15.4v2.4h-15.4z"); fill(g, "#8c2f40", "M-10.6 -9.4h15.6q2 0 2 2v13.2h-17.6z"); line(g, "#f3d88c", 1.5, "M-8.4 -7.2h13.4v10.8h-13.4z"); fill(g, "#f3d88c", "M-1.7 -5.4l3 3.6l-3 3.6l-3 -3.6z"); },
    torso(g, C) { fill(g, C.cloak, "M-13 -8L-9 -56L10 -56L14 -8L6.6 -8L3.4 -26L0.6 -8Z"); line(g, "#e8c26a", 2.2, "M-12.8 -8.6L0.8 -8.6L3.4 -25M6.4 -8.6L13.8 -8.6"); fill(g, C.cloakDark, "M4.4 -52L9.6 -52L10.6 -37L5 -37Z"); fill(g, "#5b3524", "M-10.6 -37h22.6v5.2h-22.6z"); fill(g, "#f3d88c", "M5 -39l4.4 4.6l-4.4 4.6l-4.4 -4.6z"); },
    head(g, C) { locks(g, "chenluo", C.hair, "back", { ...FLAT, lite: "#c98a5a" }); face(g, C); ear(g, C.skin, true); dot(g, "#fbf1d4", 8.6, -67.2, 4.4); locks(g, "chenluo", C.hair, "top", { ...FLAT, lite: "#c98a5a" }); },
    over(g, C) { g.strokeStyle = "#f0c95e"; g.lineWidth = 1.9; g.beginPath(); g.arc(8.6, -67.2, 4.7, 0, 7); g.stroke(); line(g, "#f0c95e", 1.3, "M4 -67.4L-1 -68"); line(g, "#2b2328", 1.6, "M4.8 -73.8L10 -74.6"); /* 单片镜压在眼睛外面 */
      fill(g, "#c4913f", "M-13.4 -43Q-13.6 -58.6 0.6 -58.2Q13.8 -58.2 14.2 -45.4L9.6 -49.6L4 -41L-3 -46.4L-8 -39.6Z"); line(g, "#f3d88c", 1.6, "M-13.4 -43L-8 -39.6L-3 -46.4L4 -41L9.6 -49.6L14.2 -45.4"); fill(g, "#f4e8cf", "M-3.6 -59.4Q5 -55.4 12.6 -59.6L12 -54.2L8.8 -53L9.6 -46.4L6.2 -48L3.4 -45.6L4 -53Z"); fill(g, "#f3d88c", "M6.4 -56l2.6 2.8l-2.6 2.8l-2.6 -2.8z"); },
    blade(g, C, L) { /* 菱晶短杖：金框里嵌一颗亮的 */
      line(g, "#43302a", 4, `M0 10L0 ${L - 12}`); line(g, "#73543c", 1.3, `M-0.9 12L-0.9 ${L - 14}`); fill(g, C.blade, `M-3 ${L - 17}h6v2.4h-6z`); g.shadowBlur = Math.max(g.shadowBlur, 5); fill(g, C.blade, `M0 ${L - 15.6}L7.6 ${L - 5.4}L0 ${L + 4.6}L-7.6 ${L - 5.4}Z`); g.shadowBlur = 0; fill(g, "#8f6a24", `M0 ${L - 12.4}L5.4 ${L - 5.4}L0 ${L + 1.4}L-5.4 ${L - 5.4}Z`); fill(g, "#fff3c4", `M0 ${L - 11}L4.4 ${L - 5.4}L0 ${L}L-4.4 ${L - 5.4}Z`); fill(g, "#ffffff", `M0 ${L - 11}L0 ${L}L-4.4 ${L - 5.4}Z`); } },
  kairi: { low: 2, legs: ["#e6dfcc", 5.5, "#8a6a2a"],
    back(g, C, s) { cape(g, "#c9a24c", s, { len: 52, wide: 13 }); cape(g, "#24563f", s, { len: 48, wide: 12 }); },
    torso(g, C) { fill(g, C.cloak, "M-11 -19L-9 -56L10 -56L12 -19L1 -14Z"); line(g, C.blade, 2, "M-11 -20L1 -15L12 -20M1 -54L1 -16"); fill(g, C.blade, "M-10 -35h22v4h-22z"); dot(g, "#eafff0", 1, -46, 2.6); },
    head(g, C) { fill(g, C.hair, "M-9 -76Q-18 -62 -13 -43L-6 -40L-2 -56Z"); face(g, C); cap(g, C); fill(g, C.hair, "M-11 -72L-11 -58L-6 -66ZM4 -82L14 -72L8 -73Z"); /* 尖耳朵、金冠 */
      fill(g, C.skin, "M-3 -69L-17 -76L-5 -62Z"); line(g, "#cfae8c", 1.2, "M-5 -67L-12 -72"); fill(g, "#f3d27a", "M-11 -76L-12 -88L-6 -82L0 -91L6 -83L12 -88L11 -76Z"); fill(g, "#b98a2c", "M-11 -78h22v3h-22z"); dot(g, "#3fbf7f", 0, -81, 2); },
    over(g, C) { fill(g, "#f4efe2", "M-13 -50Q-13 -60 1 -58Q14 -60 14 -50Q7 -46 1 -50Q-6 -46 -13 -50Z"); fill(g, "#3a3a3a", "M-9 -54h2v3h-2zM-2 -55h2v3h-2zM7 -54h2v3h-2z"); } },
  gaoerde: { legs: ["#4b4033", 7.5, "#2f2820"],
    back: (g, C, s) => cape(g, C.cloakDark, s, { len: 26, wide: 6 }),
    torso(g, C) { fill(g, C.cloak, "M-13 -19L-12 -56L13 -56L14 -19Z"); fill(g, "#8b8f98", "M-11 -56L13 -56L12 -35L-11 -35Z"); line(g, "#6b6f79", 1.4, "M-10 -50h22M-10 -45h22M-10 -40h22"); fill(g, "#3a2f22", "M-13 -35h27v5h-27z"); fill(g, "#c9a24c", "M-1 -36h6v7h-6z"); },
    head(g, C) { face(g, C); fill(g, C.hair, "M-10 -61L-12 -74Q-8 -83 3 -82Q12 -81 14 -74L6 -76L-4 -73L-5 -62Z"); /* 旧面具遮住半张脸 */
      fill(g, "#ddd2ba", "M1 -74L14 -74L15 -63L10 -56L4 -57L1 -64Z"); line(g, "#8f8268", 1.2, "M10 -73L8 -68M5 -60L10 -60"); line(g, "#4b3a28", 1.6, "M1 -70L-10 -72"); },
    over(g) { fill(g, "#9ba0aa", "M-15 -48Q-14 -59 -4 -58L-1 -49Q-8 -45 -15 -48Z"); },
    armW: 7, blade(g, C, L) { line(g, "#7a5a38", 3.5, `M0 8L0 ${L - 12}`); fill(g, C.blade, `M0 ${L + 2}L-5 ${L - 11}L0 ${L - 15}L5 ${L - 11}Z`); fill(g, "#a03a34", `M-3 ${L - 17}h6v4h-6z`); } },
  yangu: { legs: ["#4f4338", 6.2, "#8a6440"], fore: "#e8bd8f", armW: 6.4, /* 岩心之子，却是一身种地的打扮：一顶竹斗笠，陶红短褂，袖子挽到胳膊肘，靛蓝腰带上挂个酒葫芦；只有一边肩上留着一小块石甲，刻着跟岩心那块金甲一样的回纹 */
    back(g, C, s) { lock(g, shade(C.hair, "#120c1e", 0.3), s, -10.6, -60.4, 15, 5.4, -1); dot(g, "#d8553a", -11, -60.4, 2.3); ribbon(g, "#2a3a68", s, -8, -34, 15, 4, 0.7); ribbon(g, "#39508a", s, -8, -34.6, 19, 4.4, 0.45); },
    torso(g, C) { fill(g, C.cloakDark, "M-13 -16L-10 -40L11 -40L14.2 -16L6.8 -18L3.6 -28L1 -14.6L-6 -18.6Z"); fill(g, C.cloak, "M-12.6 -18.6L-10 -56L11 -56L13.8 -18.6L7.2 -20.4L3.8 -31L0.8 -17.4L-6 -21Z"); fill(g, "#f3e6c6", "M0.4 -56L10 -56L5.6 -41.6Z"); line(g, C.cloakDark, 2, "M10.4 -56L-3 -36M0.4 -56L5.4 -43.4"); fill(g, "#39508a", "M-11 -37.2h23v5.8h-23z"); },
    head(g, C) { hat(g, "back", FLAT); locks(g, "yangu", C.hair, "back", FLAT); face(g, C); ear(g, C.skin, true); locks(g, "yangu", C.hair, "top", FLAT); line(g, shade(C.hair, "#120c1e", 0.2), 1.8, "M5.4 -71.4L11.8 -70.8"); line(g, "#a9785a", 1.2, "M7 -59.4Q9.4 -58.8 11.6 -59.8"); line(g, "#d8553a", 1.6, "M-6.6 -74Q-4.6 -62 4.4 -56.2"); hat(g, "front", FLAT); },
    over(g) { g.save(); g.translate(-8, -51); g.scale(0.8, 0.8); fill(g, "#6b6157", "M-11 5.6L-11.8 -4L-5.4 -10L4.8 -8L8.4 1.2L5 7.6L-2.4 8.8Z"); fill(g, "#b3a797", "M-9.6 4.4L-10.2 -3.4L-4.8 -8.4L4 -6.6L7 1L4.2 6.2L-2.2 7.2Z"); fill(g, "#d8cdbb", "M-10.2 -3.4L-4.8 -8.4L4 -6.6L7 1L4.8 0L2.6 -4.6L-4.2 -6L-8.8 -1.8Z"); spiral(g, "#6b6157", 1.7); g.restore();
      fill(g, "#8a5a22", "M2.6 -20.6a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM4.4 -27a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z"); fill(g, "#e3a94e", "M3.4 -20.8a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0 -8.2 0ZM5.2 -27.2a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z"); line(g, "#d8553a", 1.6, "M5 -24.6L10.4 -24.6"); },
    blade(g, C, L, s) { /* 戏刃：没有护手的长刀，柄上缠着旧布，刀锋一线暗红 */
      line(g, "#6b4c34", 4, "M0 9L0 20"); line(g, "#d8c9a4", 1.4, "M-2 11.4L2 13M-2 14.4L2 16M-2 17.4L2 19"); g.fillStyle = C.blade; g.beginPath(); g.moveTo(-2.6, 20.5); g.lineTo(-2.8, L - 13); g.quadraticCurveTo(-2.4, L - 4, 3.4, L); g.lineTo(3.2, 20.5); g.fill(); g.shadowBlur = 0; line(g, "#b9ad97", 1.3, `M-1.2 23L-1.4 ${L - 13}`); line(g, "#c2442e", 1.3, `M2.6 23L2.8 ${L - 3}`); void s; } },
  meimo: { low: 2, legs: ["#2c3148", 5.2, "#1d2030"], /* 记事的人：洗旧的墨蓝长衫，衣摆溅着墨点；背上捆着一摞书，最外面那本烧焦了一角；头发随手拿一支小笔别着，脸上还蹭着一道墨 */
    back(g, C, s) { ribbon(g, "#c8476a", s, -8, -79, 17, 3, 0.7); fill(g, "#5a4a3a", "M-24.6 -58L-10 -60L-8.4 -31.4L-22.6 -29.6Z"); fill(g, "#efe3c4", "M-23.4 -56.6L-12 -58L-11.6 -53L-23 -51.6Z"); fill(g, "#7a4a4a", "M-23.4 -50.6L-11.4 -52L-10.8 -45L-22.6 -43.4Z"); fill(g, "#efe3c4", "M-22.6 -42.4L-10.6 -44L-10.2 -39.4L-22.2 -37.8Z"); fill(g, "#4d5a80", "M-22.2 -36.8L-10 -38.4L-9.4 -32.4L-21.4 -30.8Z"); fill(g, "#1a1418", "M-25 -58.4L-17.4 -59.4L-18.6 -55.6L-21 -56L-22.2 -52.4L-24.4 -52.6Z"); line(g, "#e88a4a", 1.1, "M-17.8 -58.6L-19 -55.8L-21 -56.2L-22.2 -52.6"); line(g, "#c9a26a", 1.7, "M-18.6 -58.4L-15.6 -30.8"); },
    torso(g, C) { fill(g, C.cloak, "M-12.4 -11L-9 -56L10 -56L13.6 -11L6 -13L0 -10L-6 -13Z"); fill(g, "#efe6d2", "M-1 -56L9 -56L4 -43Z"); line(g, C.cloakDark, 1.9, "M9 -56L-4 -36M-1 -56L5 -45M3 -31L5 -12"); fill(g, "#c8476a", "M-10.6 -36h22v4.4h-22z"); fill(g, "#a43656", "M6 -32l4 0l1.6 11l-4 1z"); dot(g, "#1d2030", -6.4, -18, 2.2); dot(g, "#1d2030", -2.6, -15, 1.3); dot(g, "#1d2030", 9.4, -16.4, 1.7); line(g, "#c9a26a", 1.7, "M-8.6 -55L10 -37"); },
    head(g, C) { dot(g, C.hair, -7.4, -81.6, 5.2); face(g, C); cap(g, C); fill(g, C.hair, "M-11.4 -72L-12 -58L-7.4 -60L-5.4 -68ZM1 -82L13.6 -75L14 -68L10.4 -73L4 -74.6Z"); line(g, "#8a6a48", 1.9, "M-15.6 -86.4L0.6 -77.4"); fill(g, "#efe6d2", "M-15 -87.6L-20.4 -89.8L-16.6 -85Z"); dot(g, "#c8476a", -2.2, -79, 1.7); line(g, "#3a3f58", 1.7, "M2.4 -61.8L6 -63.2"); line(g, "#4a3a3a", 1.3, "M5.4 -71.2L11 -71.6"); },
    armW: 6.4, blade(g, C, L) { /* 大笔：竹杆、铜箍，笔头半白半墨 */
      line(g, "#8a6a48", 3.8, `M0 8L0 ${L - 17}`); line(g, "#c9a26a", 1.2, `M-1 10L-1 ${L - 19}`); g.shadowBlur = 0; fill(g, "#c8a050", `M-3.6 ${L - 19}h7.2v4h-7.2z`); fill(g, "#efe6d2", `M-3.8 ${L - 15}Q-6.8 ${L - 8} -3.4 ${L - 3}L3.4 ${L - 3}Q6.8 ${L - 8} 3.8 ${L - 15}Z`); fill(g, "#dfe6ff", `M-6.2 ${L - 8}Q-4.4 ${L + 1} 0 ${L + 6}Q4.4 ${L + 1} 6.2 ${L - 8}Z`); fill(g, "#1f2338", `M-5 ${L - 8}Q-3.6 ${L} 0 ${L + 4.4}Q3.6 ${L} 5 ${L - 8}Q0 ${L - 5} -5 ${L - 8}Z`); } },
  huona: { legs: ["#cdc2ab", 5.8, "#2c2a31"], fore: "#9a4030", /* 旧军大衣、木头扣子、一边铁肩甲，背上插着旧船帆拼的旗，腰上挂着刻木 */
    back(g, C, s) { if (s.flag === "hand") sabreHip(g, C); if (s.flag && s.flag !== "back") return; const r = Math.min(1, s.v / 240); drawFlag(g, { p: [-19, -102], q: [-15.4, -77], ang: 2.62 + r * 0.62, len: 37, an: s.anim, run: r, n: s.win ?? 5, flat: true }); drawPole(g, [-7, -24], [-19, -103]); },
    torso(g, C) { fill(g, "#8a392b", "M-11 -15L-9 -34L11 -34L14 -15Z"); fill(g, C.cloak, "M-14 -13.6L-9.6 -56L10.6 -56L15.6 -13.6L8 -15.4L4.4 -31L0.4 -15Z"); fill(g, "#4c6c90", "M-1.6 -55.6L10.4 -55.6L10.2 -38L2 -38Z"); line(g, "#5f4631", 2.7, "M-9 -54L10.4 -39"); for (const y of [-52, -47.2, -42.4]) { dot(g, "#cda36a", 0.4 + (y + 52) * 0.16, y, 1.35); dot(g, "#cda36a", 8.8, y, 1.35); } fill(g, "#33261f", "M-11.6 -37h24v5.2h-24z"); fill(g, "#a6aeb9", "M2.6 -37.8h6.8v6.8h-6.8z"); fill(g, "#33261f", "M4.4 -36h3.2v3.2h-3.2z"); fill(g, "#7a5230", "M7.4 -30h6.6v11h-6.6z"); fill(g, "#d9ae74", "M8.4 -29h4.6v9h-4.6z"); line(g, "#7a4a26", 1.1, "M8.6 -27h2.6M8.6 -25h2.6M8.6 -23h2.6M8.6 -21h2.6"); },
    head(g, C) { const dk = shade(C.hair, "#120c1e", 0.34); locks(g, "huona", C.hair, "back", { ...FLAT, lite: "#f0a070" }); face(g, C); fill(g, shade(C.hair, C.skin, 0.26), "M-9.6 -72.6Q-11 -64 -7.6 -58L-4.8 -59.4Q-5.6 -62.4 -4.8 -65L-1.4 -64.6L0.6 -62.4L1.6 -73.4Z"); ear(g, C.skin, true); line(g, dk, 2.1, "M5 -72.2L12 -71.4"); locks(g, "huona", C.hair, "top", { ...FLAT, lite: "#f0a070" }); },
    over(g, C) { fill(g, C.cloakDark, "M-9.4 -58.8Q-10.4 -54 -8 -50.8L4 -52.4L11.4 -51.4Q13 -55 11.4 -58.6Q3 -53.8 -9.4 -58.8Z"); fill(g, "#b0432f", "M5.4 -55.9Q9 -56.4 11.6 -58L11.8 -52.6L6 -52.6Z"); fill(g, "#5c636e", "M-13 -47Q-15.4 -58.4 -4 -59.6Q5 -58.6 4.6 -47.8Q-4 -43 -13 -47Z"); fill(g, "#9aa2ae", "M-11.8 -48.4Q-13.4 -57.2 -4 -58.4Q3.6 -57.4 3.4 -49Q-4 -45.2 -11.8 -48.4Z"); line(g, "#5c636e", 1.3, "M-11.8 -51Q-4 -47.6 3.4 -51.4"); },
    blade(g, C, L, s) { if (s && s.pole) { heldFlag(g, { an: s.anim, n: s.win ?? 5, ang: s.pole, flat: true }); return; } /* 旗在手里：马刀先挂在腰上 */ /* 铁马刀：窄窄一条，只有一面刃，刀尖微微往上翘；护手弯下来护着指头，柄上缠着旧布 */
      fill(g, "#7c8592", `M2.4 21L2.5 ${L - 22}Q2.6 ${L - 9} 3.8 ${L}Q-1.8 ${L - 5} -2.8 ${L - 16}L-2.6 21Z`); fill(g, C.blade, `M0.7 21L0.8 ${L - 20}Q1.2 ${L - 8} 3.8 ${L}Q-1.8 ${L - 5} -2.8 ${L - 16}L-2.6 21Z`); g.shadowBlur = 0; line(g, "#f2f5f9", 1, `M-2 24L-2.2 ${L - 17}Q-1.4 ${L - 6} 2.6 ${L - 1.8}`);
      line(g, "#4a392e", 4.2, "M0 9L0 19"); line(g, "#bda985", 1.1, "M-2 11.4L2 12.8M-2 14L2 15.4M-2 16.6L2 18"); line(g, "#6b727d", 2.4, "M5.2 20.6L-5.4 20.6Q-8.8 13 -2.4 7.8"); dot(g, "#6b727d", 0, 7.8, 2.5); } },
  beike: { legs: ["#6b5a48", 5.8, "#3a2f28"], sleeve: "#4c6670", fore: "#8a6a48", /* 守城的人：米白的罩衣套在青灰的棉甲外面，胸前绣着一座桥、桥上一盏灯；脖子上一条灯火色的围巾，腰上挂着一小袋粮 */
    back(g, C, s) { ribbon(g, "#c8642a", s, -7, -55, 22, 5.4, 0.75); ribbon(g, "#f08a3c", s, -7, -56.4, 27, 5.6, 0.5); },
    torso(g, C) { fill(g, "#3c525b", "M-12.6 -12L-10 -38L11 -38L14.4 -12L8.6 -14L2 -11L-5 -14Z"); line(g, "#2f424a", 1.2, "M-8.6 -36L-9.6 -14M10.6 -36L12.2 -14"); fill(g, C.cloak, "M-11 -17.6L-9.8 -56L10.8 -56L12.6 -17.6L4.8 -15.4L3.2 -28L0.4 -14.8L-4.4 -17Z"); fill(g, "#4c6670", "M-10 -56L-6.6 -56L-8.6 -37L-10.8 -37ZM10.8 -56L8.6 -56L9.6 -37L11.8 -37Z"); bridgeMark(g, 2.2, -44.6, 0.86); fill(g, "#5b4230", "M-11.2 -36.8h23.4v4.6h-23.4z"); fill(g, "#d9a24c", "M1.4 -37.4h5.2v5.8h-5.2z"); },
    head(g, C) { const dk = shade(C.hair, "#120c1e", 0.32); locks(g, "beike", C.hair, "back", { ...FLAT, lite: "#f0cf8a" }); face(g, C); ear(g, C.skin, true); line(g, dk, 1.8, "M5.2 -71.6L11.8 -71"); line(g, "#a9785a", 1.2, "M7.4 -59.6Q9.4 -59.2 11.4 -60"); locks(g, "beike", C.hair, "top", { ...FLAT, lite: "#f0cf8a" }); },
    over(g, C) { fill(g, "#c8642a", "M-9.6 -59.6Q-11.4 -54 -8.4 -49.8Q2 -45.8 11.6 -50.4Q13.8 -55 11.6 -59Q3 -54.6 -9.6 -59.6Z"); fill(g, "#f08a3c", "M-9 -58.8Q-10.2 -55 -8.2 -52.4Q2 -48.6 11.4 -53Q12.6 -56 11.2 -58.4Q3 -53.6 -9 -58.8Z"); fill(g, "#8a6a3c", "M-9.6 -33L-4 -33L-2.8 -29.6Q-0.6 -22.6 -4.4 -20.4Q-9.6 -19 -12 -22Q-13.4 -26.4 -10.6 -29.8Z"); fill(g, "#dcc088", "M-9.4 -31L-4.4 -31L-3.8 -29Q-1.8 -23.4 -5 -21.6Q-9.2 -20.4 -11 -22.8Q-12 -26.2 -9.8 -29.2Z"); line(g, "#8a5a2a", 1.5, "M-10 -30.2L-3.8 -30.2"); line(g, "#b98a3c", 1.3, "M-7.6 -22.6L-7 -27.6M-7.2 -25.4L-9 -27M-7.2 -25.4L-5 -26.8"); },
    armW: 6.4, blade(g, C, L, s) { drawSpear(g, L, { an: s.anim, win: s.win || 0, tail: s.tail ?? 36, steel: C.blade }); } }, /* 长枪：beike-spear.js */
  feier: { under: true, low: 2, legs: ["#2a3040", 5.2, "#1c202c"], cuff: "#b9a46c", /* 封地上的老领主：白头发往后拢，深蓝长衣滚着旧金边，披肩别一颗扣子，腰上挂一串门钥匙；一手拄拐杖，一手提着灯 */
    back(g, C, s) { cape(g, C.cloakDark, s, { len: 43, wide: 8 }); lock(g, shade(C.hair, "#120c1e", 0.16), s, -11, -58.6, 17, 6, -2); line(g, "#c8a24c", 2.6, "M-13.2 -60.6L-9.4 -57"); },
    held(g, C, o = {}) { lantern(g, 0, 0, o.anim || 0, -(o.lean || 0), false); },
    torso(g, C) { fill(g, C.cloak, "M-12.6 -7L-9 -56L10 -56L13.8 -7L7 -7L4.4 -27L1.4 -7Z"); fill(g, "#e6dfcc", "M1.8 -7.6L4.4 -27L6.8 -7.6Z"); line(g, "#d8c48a", 2, "M-12.4 -7.8L1.4 -7.8L4.4 -27L7 -7.8L13.6 -7.8"); fill(g, "#e6dfcc", "M-0.4 -56L7 -56L3.6 -46Z"); fill(g, C.cloakDark, "M-10.8 -36h22.8v4.6h-22.8z"); dot(g, "#d9ad4e", 4, -33.7, 2.3);
      line(g, "#d9ad4e", 1.4, "M-3.4 -31.6L-4.4 -26"); g.strokeStyle = "#d9ad4e"; g.lineWidth = 1.5; g.beginPath(); g.arc(-4.6, -23.6, 2.6, 0, 7); g.stroke(); line(g, "#e9c878", 1.7, "M-6 -21.4L-7.4 -14.4M-7.4 -14.4h-2.2M-4.4 -21L-4 -13.4M-4 -13.4h2.2M-2.8 -21.6L-0.8 -16.4"); },
    head(g, C) { locks(g, "feier", C.hair, "back", FLAT); face(g, C); locks(g, "feier", C.hair, "top", { ...FLAT, lite: "#ffffff" }); longEar(g, C.skin); oldBrow(g, shade(C.hair, "#ffffff", 0.35)); line(g, "rgba(110,62,40,0.5)", 1, "M4.6 -63.4Q6.2 -61.8 6 -59.6"); },
    over(g, C) { fill(g, shade(C.cloak, "#ffffff", 0.1), "M-13 -44Q-13.6 -58.8 1 -58.6Q14 -58.2 14 -44.6L8.6 -47.6L3.6 -40.6L-3.6 -45L-8.4 -40.8Z"); line(g, "#d8c48a", 1.7, "M-13 -44L-8.4 -40.8L-3.6 -45L3.6 -40.6L8.6 -47.6L14 -44.6"); fill(g, C.cloakDark, "M-4 -59.6Q4 -55.6 11.6 -59.8L11 -54.8Q4 -52 -3.2 -55Z"); dot(g, "#d9ad4e", 4.6, -53.4, 2.3); },
    blade(g, C, L) { caneStick(g, L); } },
  luoyin: { legs: ["#5a4a42", 5.6, "#3a2c26"], sleeve: "#f0e4cc", /* 办学堂的人：那件外袍走得急，落下了，只剩米白的衬衣、砖红的旧马甲；腰上一个鼓鼓的大钱袋，斜挎一串铜钱，背上一卷书，耳朵上夹着半截粉笔 */
    back(g, C, s) { lock(g, shade(C.hair, "#120c1e", 0.2), s, -11, -61, 15, 6.4, -1); dot(g, "#c2583f", -11.4, -61.4, 2.4); g.save(); g.translate(-15, -45); g.rotate(-0.24); for (const [y, c] of [[-10.6, "#efe3c4"], [-3.6, "#7d9a7a"], [3.4, "#efe3c4"]]) { fill(g, "#4a3226", `M-9 ${y - 0.8}h15v7.6h-15z`); g.fillStyle = c; g.fillRect(-8, y, 13, 6); dot(g, "#b98a58", 5, y + 3, 3); dot(g, "#efe3c4", 5, y + 3, 1.6); } line(g, "#5f4631", 2, "M-2.4 -12.4L-2.4 11"); g.restore(); },
    torso(g, C) { fill(g, "#d8c8a8", "M-12.4 -17L-10 -40L11.4 -40L14 -17L8 -19.6L2 -16L-5 -19.4Z"); fill(g, "#f0e4cc", "M-11.6 -19L-9.6 -56L10.6 -56L13.4 -19L7.6 -21L1.6 -17.8L-5 -21Z"); fill(g, C.cloak, "M-11.8 -24L-10 -56L0.6 -56L4.4 -38L2.6 -24L-4 -26.4Z"); fill(g, C.cloak, "M11.2 -56L13.2 -26L9.8 -24.6L8 -38L9 -56Z"); line(g, C.cloakDark, 1.8, "M0.6 -56L4.4 -38L2.6 -24M9 -56L8 -38L9.8 -24.6"); line(g, "#b9a582", 1.2, "M4.8 -54L6.6 -40"); fill(g, "#4a3226", "M-11.8 -36.4h24.6v4.6h-24.6z");
      line(g, "#c2432f", 1.6, "M-9 -54.6L10.6 -36"); for (let i = 0; i < 5; i++) { const x = -5.6 + i * 3.7, y = -51.2 + i * 3.45; dot(g, "#5a2f16", x, y, 2.9); dot(g, "#eda95a", x, y, 2.2); dot(g, "#5a2f16", x, y, 0.8); } },
    head(g, C) { locks(g, "luoyin", C.hair, "back", FLAT); face(g, C); ear(g, C.skin, true); locks(g, "luoyin", C.hair, "top", FLAT); fill(g, "#d9d2c8", "M-7.4 -73Q-9.4 -67 -8.6 -60.4Q-6.8 -64 -6.4 -67.4Q-5.8 -71 -4 -73.4Z"); line(g, "#7a5b44", 3.4, "M-5.8 -68.6L-0.4 -70.6"); line(g, "#fbf6ea", 2, "M-5.8 -68.6L-0.4 -70.6"); line(g, shade(C.hair, "#120c1e", 0.2), 2, "M4.6 -72.6L10.8 -73.4"); line(g, shade(C.hair, "#120c1e", 0.1), 1.9, "M6 -61.6Q8.6 -63.4 11.8 -61.4"); line(g, "#a9785a", 1.1, "M7.8 -59.2L11 -59.4"); fill(g, C.hair, "M7 -56.8Q9.4 -57.4 11.6 -57L9.4 -52.4Z"); },
    over(g) { fill(g, "#4a2a1c", "M-3.4 -32.6Q-7 -26 -6 -20.4Q-4.6 -14.6 1.4 -14.8Q7.6 -15.2 8 -21Q8 -27 4.6 -32.6Z"); fill(g, "#b4743e", "M-2.6 -31.4Q-5.6 -25.6 -4.8 -20.6Q-3.6 -16 1.4 -16.2Q6.4 -16.6 6.8 -21Q6.8 -26.4 3.8 -31.4Z"); fill(g, "#d59a58", "M-2.8 -27Q-4.4 -22.6 -3 -19.4Q-0.6 -21.6 -0.6 -27.6Z"); line(g, "#c2432f", 2, "M-3.4 -30.6L4.6 -30.6"); dot(g, "#5a2f16", 3.2, -22.4, 3.1); dot(g, "#f0b260", 3.2, -22.4, 2.4); g.fillStyle = "#5a2f16"; g.fillRect(2.3, -23.3, 1.8, 1.8); },
    armW: 6, blade(g, C, L) { /* 戒尺：一条磨得发亮的木板，刻着寸格 */
      fill(g, "#5a371f", `M-3.2 8h6.4V${L + 1}h-6.4z`); fill(g, C.blade, `M-2.1 9.1h4.2V${L - 0.1}h-4.2z`); g.shadowBlur = 0; fill(g, "#dcab70", `M-2.1 9.1h1.5V${L - 0.1}h-1.5z`); for (let y = 17; y < L - 2; y += 4.4) line(g, "#5a371f", 0.9, `M2.1 ${y}h-2.2`); line(g, "#c2432f", 1.6, "M-2.5 12.4L2.5 13.6"); } },
  pulis: { low: 2, legs: ["#4a3b30", 5.5, "#7a5a3c"],
    back: (g, C, s) => cape(g, C.cloakDark, s, { len: 38, wide: 8, hem: "rag" }),
    torso(g) { /* 百衲衣：一块一块拼起来的 */
      g.save(); g.clip(path("M-13 -13L-9 -56L10 -56L14 -13L6 -16L0 -12L-7 -16Z"));
      const cs = ["#8a6b4a", "#a34d3f", "#4f7480", "#c39a52", "#6d7a4c", "#7b5a7d", "#d3c3a0", "#5d6b8a"];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { g.fillStyle = cs[(r * 3 + c * 2 + (r > 1 ? 1 : 0)) % 8]; g.fillRect(-14 + c * 9.5 + (r % 2) * -3, -57 + r * 11.5, 10, 12); }
      g.fillStyle = cs[0]; g.fillRect(11, -57, 6, 46); g.setLineDash([2.2, 2.2]); line(g, "#f0e4c8", 1, "M-14 -45.5h30M-14 -34h30M-14 -22.5h30M-5 -57v12M5 -57v12M-7 -45v11M2 -45v11M-5 -34v11M5 -34v11"); g.setLineDash([]); g.restore();
      line(g, "#e8d9b0", 2.4, "M-11 -31L12 -31M8 -31L10 -22"); },
    head(g, C) { face(g, C); cap(g, C); fill(g, C.hair, "M-9 -78L-17 -80L-15 -70L-10 -69ZM-11 -71L-11 -60L-6 -67ZM5 -82L15 -72L9 -73L7 -69L3 -75Z"); line(g, "#e8d9b0", 2, "M-10 -74Q2 -77 13 -73"); dot(g, "#f3d27a", 9, -74.5, 1.8); },
    blade(g, C, L, s) { /* 像一根缝衣针，针眼里穿着红线 */
      g.fillStyle = C.blade; g.beginPath(); g.moveTo(-3, 17); g.lineTo(0, L); g.lineTo(3, 17); g.quadraticCurveTo(0, 9, -3, 17); g.fill(); g.shadowBlur = 0; dot(g, "#4a3b30", 0, 17, 1.3); ribbon(g, "#d8604a", { v: 0, anim: s.anim }, 0, 16, 20, 1.5, 0.6); } },
  xiling: { legs: ["#6a4c30", 5, "#c07f3c"], /* 一头白卷毛、眯着眼笑；金色的短袍，百衲衣当披风披着 */
    back(g, C, s) { cape(g, RAGS[0], s, { len: 40, wide: 11, hem: "rag", rag: true }); fill(g, C.hair, "M-6 -78Q-19 -79 -18 -67Q-22 -58 -13 -54Q-7 -51 -4 -58Z"); },
    torso(g, C) { fill(g, C.cloak, "M-12 -18L-9 -56L10 -56L13 -18L8 -22L4 -16L-1 -22L-6 -16Z"); fill(g, "#f7efda", "M0 -56L8 -56L6 -36L3 -36Z"); line(g, C.cloakDark, 1.6, "M0 -56L3 -36L6 -36L8 -56"); fill(g, "#8a4a35", "M-11 -35h23.4v4.6h-23.4z"); dot(g, "#ffe9a8", 4, -32.7, 2.6); line(g, C.cloakDark, 1.6, "M-7 -30L-9 -20M9 -30L10.5 -22"); },
    head(g, C) { face(g, C); fill(g, "rgba(236,132,96,0.45)", "M-1.6 -63.6a2.5 1.7 0 1 0 5 0a2.5 1.7 0 1 0 -5 0Z"); /* 腮红在眼睛下面的脸颊上，别挨着嘴 */
      line(g, "#5a3a22", 1.7, "M4.6 -67.4Q6.8 -70.8 9 -67.4"); line(g, "#5a3a22", 1.5, "M4.6 -61.6Q8 -58.2 11.2 -62.2");
      fill(g, C.hair, "M-12 -62Q-17 -70 -12 -77Q-12 -86 -3 -83Q3 -90 9 -83Q17 -82 14.6 -74Q15 -71 11 -72Q8 -77 3 -74Q0 -69 -4 -71Q-7 -66 -6 -60Q-10 -58 -12 -62Z"); line(g, C.hair, 2.2, "M3 -83Q5 -93 11 -91Q14 -88 10 -87"); line(g, "#cfc4ae", 1.2, "M-9 -76Q-4 -80 1 -78M-11 -68Q-9 -72 -6 -72"); },
    over(g, C, s) { g.save(); const p = path("M-14 -44Q-15 -57 -3 -59L8 -59Q15 -57 14 -47L7 -42L1 -46L-6 -40Z"); g.fillStyle = RAGS[3]; g.fill(p); g.clip(p); rags(g, -16, -60, 32, 22, 7.6); g.restore(); line(g, "#f3e7c9", 1.1, "M-14 -44L-6 -40L1 -46L7 -42L14 -47"); dot(g, "#7a5230", 7, -50.6, 2.3); dot(g, "#e8c98a", 7, -50.6, 1); void s; },
    noEye: true, blade(g, C, L, s) { g.shadowBlur = 0; caneShape(g, L, s.ball ?? 1, s.anim); } }
};
const PLAIN = { legs: ["#2a2440", 6, null], back: (g, C, s) => cape(g, C.cloakDark, s, { len: 38, wide: 11 }), torso(g, C) { fill(g, C.cloak, body); fill(g, "#c9a24c", "M-11 -32h23v4h-23z"); }, head(g, C) { face(g, C); cap(g, C); } };
const lookOf = (ch) => LOOKS[ch.id] || (ch.look === "knight" ? LOOKS.selians : PLAIN);

/* 点眼睛：经典造型每个人都是一样大的一个小黑点，别给谁单独加大。low：刘海压得低的人往下挪一点，整个点都要露在脸上，埋进头发里就显得比别人小。
   塞连斯戴着全盔、喜灵眯着眼笑（noEye），他们自己画 */
const headOf = (g, L, C, s, back) => { /* back：回头看着身后（西蒙往后射箭），整个头转过去；以前只挪眼睛，挪进头发里就没有眼睛了 */
  if (back) { g.save(); g.translate(4, 0); g.scale(-1, 1); }
  L.head(g, C, s); if (!L.noEye) { g.fillStyle = "#1b1830"; g.fillRect(7, -69 + (L.low || 0), 3, 3); }
  if (back) g.restore();
};
/* 霍纳：旗在手里的时候，马刀挂在身后。poleAng：布往哪飘（横扫时拖在后头，举着时往身后飘） */
export const sabreHip = (g, C) => { line(g, "#5c636e", 4.4, "M-9 -33L-30 -11"); line(g, C.blade, 2.4, "M-9 -33L-30 -11"); line(g, "#4a392e", 4, "M-3 -39L-8 -34"); };
export const poleAng = (q) => (q.fx && q.fx.m && q.fx.m.trail) || -0.3;
/* 身体（不含拿武器的那只手）。o：bob 上下、legA 迈腿、vx 速度、anim 时间、lookBack 回头 */
export function classicBody(g, ch, C, o) {
  const L = lookOf(ch), s = { v: Math.abs(o.vx || 0), anim: o.anim || 0, lean: o.pose ? o.pose.lean : 0, win: o.win, flag: o.flag }, b = o.bob, sw = Math.sin(o.legA) * 14, [lc, lw, boot] = L.legs, sp = lw > 7 ? 7 : 4.5;
  g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.shadowBlur = 0;
  if (o.pose) return posed(g, C, s, o.pose, L, o);
  g.save(); g.translate(0, -b); L.back(g, C, s); L.off && L.off(g, C); g.restore();
  for (const [x, d] of [[-sp, sw], [sp + 0.5, -sw]]) {
    g.strokeStyle = lc; g.lineWidth = lw; g.beginPath(); g.moveTo(x, -24 - b); g.lineTo(x + d, -2); g.stroke();
    if (boot) { const k = 0.6; g.strokeStyle = boot; g.lineWidth = lw + 1.2; g.beginPath(); g.moveTo(x + d * k, (-24 - b) * (1 - k) - 2 * k); g.lineTo(x + d, -2.5); g.lineTo(x + d + 2.5, -2.5); g.stroke(); }
  }
  g.translate(0, -b); L.torso(g, C, s); headOf(g, L, C, s, o.lookBack);
  L.over && L.over(g, C, s); g.restore();
}
/* 出招时的身体（姿势 q 是 strikes.js 算好的）：上身绕着胯前倾，两只脚分开踩在地上，胯跟着沉下去；跳起来时收腿。已经 save 过一次，画完由这里 restore */
function posed(g, C, s, q, L, o) {
  const [lc, lw, boot] = L.legs, sp = lw > 7 ? 7 : 4.5, y0 = -2 - q.drop - Math.max(0, q.y), k = q.tuck, tilt = (f) => { g.save(); g.translate(0, -25); g.rotate(q.lean); g.translate(0, 25); f(); g.restore(); };
  tilt(() => L.back(g, C, s)); if (o.far) tilt(o.far);
  for (const [x, d] of [[-sp, -15 * q.leg], [sp + 0.5, 15 * q.leg]]) {
    const front = x > 0, up = q.step == null ? 0 : Math.max(0, Math.cos(q.step) * (front ? 1 : -1)); /* 跑起来：往前迈的那只脚抬起来 */
    const fx = x + d + ((front ? 6 : -5) - d) * k, fy = y0 + ((front ? -8 : -7) - y0 - 2) * k - up * 6, kx = (x + fx) / 2 + (front ? 4.5 : 2) * Math.min(1, q.drop / 6 + k * 1.6) + up * 4, ky = (-24 + fy) / 2 - 1.5 * k;
    g.strokeStyle = lc; g.lineWidth = lw; g.beginPath(); g.moveTo(x * 0.7, -25); g.quadraticCurveTo(kx, ky, fx, fy); g.stroke();
    if (boot) { g.strokeStyle = boot; g.lineWidth = lw + 1.2; g.beginPath(); g.moveTo(kx * 0.35 + fx * 0.65, ky * 0.4 + fy * 0.6); g.lineTo(fx, fy - 0.5); g.lineTo(fx + 2.5, fy - 0.5); g.stroke(); }
  }
  tilt(() => { L.torso(g, C, s); headOf(g, L, C, s, o.lookBack); if (L.under && o.near) o.near(); L.over && L.over(g, C, s); });
  g.restore();
}
/* 袖子（弓手也用）。len 手伸多远，far 远的那只手（颜色暗一点）。sleeve 袖子另外的颜色，fore 小臂上的护腕 */
export function classicArm(g, ch, C, len = 17, far, low) { /* low：只画小臂（上臂已经画在披肩底下了） */
  const L = lookOf(ch), w = (L.armW || 6) - (far ? 0.8 : 0), e = len - 4, y0 = low ? e * 0.62 : 0; g.lineCap = "round"; g.strokeStyle = C.cloakDark; g.lineWidth = w + 1.6; g.beginPath(); g.moveTo(0, y0); g.lineTo(0, e); g.stroke();
  if (low) g.lineCap = "butt"; if (!far) { g.strokeStyle = low && L.fore ? L.fore : L.sleeve || C.cloak; g.lineWidth = w; g.beginPath(); g.moveTo(0, low ? y0 - w * 0.5 - 1.2 : 0); g.lineTo(0, e); g.stroke(); g.lineCap = "round"; if (L.fore) { g.strokeStyle = L.fore; g.beginPath(); g.moveTo(0, e * 0.52); g.lineTo(0, e); g.stroke(); } if (L.cuff) { g.strokeStyle = L.cuff; g.lineWidth = w + 0.8; g.beginPath(); g.moveTo(0, e - 2.2); g.lineTo(0, e); g.stroke(); } } dot(g, ch.look === "knight" ? "#6c717c" : C.skin, 0, len, w * 0.55);
}
/* 弓：在手上横着，弦往回拉。cant 弓横过来拿（看着短一截） */
export function classicBow(g, C, pull, ready, cant = 1) {
  g.save(); if (cant !== 1) g.scale(cant, 1);
  g.strokeStyle = "#7a5530"; g.lineWidth = 4; g.shadowColor = C.glow; g.shadowBlur = ready ? 12 : 0;
  g.beginPath(); g.arc(0, -4, 28, 0.62, Math.PI - 0.62); g.stroke(); g.shadowBlur = 0;
  const ex = 28 * Math.cos(0.62), ey = -4 + 28 * Math.sin(0.62);
  g.strokeStyle = "rgba(240,235,220,0.8)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ex, ey); g.lineTo(0, ey - pull); g.lineTo(-ex, ey); g.stroke();
  if (pull > 0) { g.strokeStyle = "#d9c9a3"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, ey - pull); g.lineTo(0, 40); g.stroke(); } /* 搭在弦上的箭 */
  g.restore();
}
/* 摆好姿势的整个人：出招（strikes.js）、站着跑着跳着拿武器（holds.js）都走这里。
   o：vx、anim、ready 大招攒满、lookBack 回头、shield(g, x, y, 在身前吗) 画盾（高尔德），x 不给就是背在背上 */
export function classicStrike(g, ch, C, q, o) {
  const D = Math.PI / 2, L = q.lean, S = [2, -51], B = [-3, -50], bow = ch.weapon === "bow", hand = [S[0] + Math.cos(q.arm - L) * q.r, S[1] + Math.sin(q.arm - L) * q.r];
  let fa = q.oa - L, fr = q.or; /* 后手 */
  if (q.two || (bow && !q.free)) { /* 握在柄上；弓手捏着弦，放完箭往后甩开 */
    const w = q.w - L, d = bow ? 9 + q.pull : q.grip || 6, dx = hand[0] - Math.cos(w) * d - B[0], dy = hand[1] - Math.sin(w) * d - B[1]; fa = Math.atan2(dy, dx); fr = Math.min(25, Math.hypot(dx, dy));
    if (bow && q.rel) { const to = w + Math.PI - 0.25; fa += (to + Math.round((fa - to) / (2 * Math.PI)) * 2 * Math.PI - fa) * q.rel; fr += (19 - fr) * q.rel; }
  }
  const fh = [B[0] + Math.cos(fa) * fr, B[1] + Math.sin(fa) * fr], front = !!o.shieldFront, back = o.shield && q.hold && !front; /* back：没在出招，盾背在背上 */
  const arm = (low) => { g.save(); g.translate(S[0], S[1]); g.rotate(q.arm - L - D); classicArm(g, ch, C, q.r, false, low); g.restore(); };
  const far = () => { g.save(); g.translate(B[0], B[1]); g.rotate(fa - D); classicArm(g, ch, C, fr, true); g.restore(); };
  const held = () => { /* 手上（或者背在背上）的武器 */
    const p = q.stow || hand; if (o.bare) { g.save(); g.translate(p[0], p[1]); g.rotate(-L); palmOrb(g, q, o.anim); g.restore(); return; } /* 喜灵：拐杖插在别处，手里只托着一团光 */
    g.save(); g.translate(p[0], p[1]); g.rotate(q.w - L - D); if (!bow && q.ws !== 1) g.scale(1, q.ws); g.translate(0, -17 - (q.slide || 0));
    if (bow) classicBow(g, C, q.pull, o.ready, q.cant); else classicWeapon(g, ch, C, o.ready, o.anim, q.tail, !!q.stow, q); g.restore();
  };
  g.save(); g.translate(q.x, q.y + q.drop); if (q.rot) { g.translate(0, -40); g.rotate(q.rot); g.translate(0, 40); }
  if (o.flag !== undefined) { q.pole = o.flag === "hand" ? poleAng(q) : 0; q.win = o.win; } else if (o.win != null) q.win = o.win; /* 贝克：大招开着，枪长了几成 */
  classicBody(g, ch, C, { bob: 0, legA: 0, vx: o.vx, anim: o.anim, win: o.win, flag: o.flag, lookBack: o.lookBack, pose: q, near: () => arm(), far: fr > 3 || q.behind || back || lookOf(ch).held ? () => {
    if (o.shield && !front) back ? o.shield(g) : o.shield(g, fh[0] + 3, fh[1] + 5, false);
    if (q.behind) held();
    const off = lookOf(ch).held; if (off && !ch.unarmed) { g.save(); g.translate(fh[0], fh[1]); off(g, C, { anim: o.anim || 0, lean: L }); g.restore(); }
    if (fr > 3) far();
    if (ch.burrow) { g.save(); g.translate(fh[0], fh[1]); g.rotate(q.ow - L); g.scale(q.ows ?? 1, 1); line(g, C.blade, 3, "M2 0L22 0"); line(g, "#8a6a2a", 3, "M2 -4L2 4"); g.restore(); }
  } : null });
  g.save(); g.translate(0, -25); g.rotate(L); g.translate(0, 25);
  if (o.shield && front) far();
  arm(lookOf(ch).under);
  if (!q.behind) held();
  g.restore();
  if (o.shield && front) { g.save(); g.translate(0, -25); g.rotate(L * 0.5); g.translate(0, 25); o.shield(g, fh[0] + 3 + (q.sh || 0) * 0.3, fh[1] + 5, true); g.restore(); }
  g.restore();
  if (q.thread || q.drag) holdFx(g, q, handOf(q), handB(q), q.drag ? tipOf(q, (ch.bladeLen || 40) + 1) : null, o.anim || 0);
}
/* 喜灵：杖头那团光还剩多大。出手那一刻丢出去，收招的时候再长回来 */
export function ballOf(q) { const u = q && q.fx ? q.fx.u : 0; return !u || u < 1 ? 1 : u < 2 ? 0 : (u - 2) * 0.8; }
/* 喜灵空着手：手心上面托着一团光，站着的时候一上一下抛着玩。原点是手，不跟着身子歪 */
export function palmOrb(g, q, an = 0, th) { const b = ballOf(q); if (b > 0.02) drawOrb(g, 2, -9 - (q && q.fx ? 0 : Math.abs(Math.sin(an * 3.2)) * 9), 6.4 * b, Math.sin(an * 3.2) * 0.4, th); }
/* 近战武器。武器长短跟判定走：骑士 80，其他 18 + bladeLen。ready = 大招攒满，发光。tail 杖、矛在手后面露多长一截杆，bare 没拿在手上（不画手） */
export function classicWeapon(g, ch, C, ready, anim, tail, bare, q) {
  const L = lookOf(ch), tip = ch.look === "knight" ? 80 : 18 + (ch.bladeLen || 40), pole = shaftOf(ch);
  g.save(); g.lineCap = "round"; g.lineJoin = "round"; if (pole) { g.strokeStyle = pole[1]; g.lineWidth = pole[2]; g.beginPath(); g.moveTo(0, 14); g.lineTo(0, 17 - (tail ?? pole[0])); g.stroke(); }
  g.shadowColor = C.glow; g.shadowBlur = ready ? 14 : 4;
  if (L.blade) L.blade(g, C, tip, { anim: anim || 0, ball: ballOf(q), pole: q && q.pole, win: q && q.win, tail });
  else if (ch.id === "lenie") { fill(g, C.blade, `M-4.5 22L-4.5 ${tip - 7}L0 ${tip}L4.5 ${tip - 7}L4.5 22Z`); g.shadowBlur = 0; line(g, C.glow, 1.6, `M0 25L0 ${tip - 10}`); line(g, "#c9a24c", 4, "M-8 21L8 21"); dot(g, "#5aa7ee", 0, 21, 2.6); }
  else if (ch.id === "weijie") { fill(g, C.blade, `M-1.7 20L0 ${tip}L1.7 20Z`); g.shadowBlur = 0; line(g, "#aebfd8", 2, "M-6 19Q0 25 6 19"); }
  else if (ch.id === "kairi") { /* 王剑：宽刃弯刀，刀尖往上翘，刀背压一道金；翘起来的护手嵌着绿宝石，柄尾一颗金球（2026-12-25 加长加宽，以前像匕首） */
    fill(g, "#f4ecca", `M3 20L3.2 ${tip - 25}Q3.4 ${tip - 11} 6.4 ${tip}Q-5.6 ${tip - 5} -7 ${tip - 18}Q-6.4 ${tip - 30} -3.4 20Z`); g.shadowBlur = 0;
    fill(g, C.blade, `M3 20L3.2 ${tip - 25}Q3.4 ${tip - 11} 6.4 ${tip}Q0.6 ${tip - 10} 0 ${tip - 25}L-0.4 20Z`); line(g, "#b98a2c", 1.2, `M0.2 25L0.6 ${tip - 22}`);
    line(g, "#5a3a1c", 3.4, "M0 9.5L0 18"); line(g, "#b98a2c", 4, "M-8.6 22.6Q-7 18.6 0 19.2Q7 19.8 8.8 15.8"); dot(g, "#b98a2c", 0, 8.6, 2.7); dot(g, "#3fbf7f", 0, 19.6, 2.5); dot(g, "#d8ffe8", -0.7, 18.8, 0.8); }
  else { line(g, C.blade, 4, `M0 18L0 ${tip}`); g.shadowBlur = 0; line(g, "#8a6a2a", 4, "M-5 18L5 18"); }
  g.shadowBlur = 0; if (!bare) dot(g, ch.look === "knight" ? "#6c717c" : C.skin, 0, 15.5 + ((q && q.slide) || 0), (L.armW || 6) * 0.52); /* 手握在柄上 */
  g.restore();
}
