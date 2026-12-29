// 经典造型：每个角色照人设各画各的（2026-12-25 重画，以前是同一个小人换颜色）。竞技场 fighter.js 和不死长夜 game.js 共用。
// 只管样子：动作、判定、武器长短都不在这里。坐标：脚底 0，胯 -24，肩 -56，头心 (2,-67) 半径 11，朝右。
// 手臂坐标：肩在原点，手在 (0,18)，武器往 +y 伸。没登记的人（剧情里的路人）用最早那个小人的样子。
import { drawHelmet } from "./moves.js?v=1798579963";
import { handOf, handB, tipOf } from "./strikes.js?v=1798579963";
import { shaftOf, holdFx } from "./holds.js?v=1798579963";
import { RAGS, caneShape, drawOrb } from "./xiling.js?v=1798579963";
import { ximengHair, ear, xiancaiHair, ribbonBow, blush, shade } from "./hair.js?v=1798579963";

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
const face = (g, C) => dot(g, C.skin, 2, -67, 11), FLAT = { flat: true };
const cap = (g, C) => { g.fillStyle = C.hair; g.beginPath(); g.arc(0, -71, 11.5, Math.PI * 0.95, Math.PI * 2.1); g.fill(); };
const body = "M-11 -24L-9 -56L10 -56L12 -24Z";

/* back = 身后，torso = 身体，head = 头，over = 盖在头和肩上面的。legs = [腿色, 粗, 靴色] */
const LOOKS = {
  lenie: { legs: ["#2a2440", 6, "#6b4a34"],
    back: (g, C, s) => cape(g, C.cloakDark, s, { len: 30, wide: 9, hem: "rag" }),
    torso(g, C) { /* 大一号的外套，下摆快到膝盖 */
      fill(g, "#4d4660", "M-13 -17L-10 -56L11 -56L14 -17L7 -20L1 -16L-6 -20Z"); fill(g, C.glow, "M-10 -56L11 -56L8 -50L1 -47L-6 -50Z");
      line(g, "#8a5f3c", 3.5, "M-8 -54L11 -30"); fill(g, "#8a5f3c", "M5 -33h9v9h-9z"); fill(g, C.glow, "M8 -30h3v3h-3z"); },
    head(g, C) { face(g, C); fill(g, C.hair, "M-11 -62L-14 -71L-9 -73L-11 -82L-3 -79L1 -87L5 -80L12 -83L11 -76L16 -72L11 -71L7 -74L3 -69L-1 -73L-5 -65Z"); },
    eye: 4 },
  weijie: { legs: ["#27324a", 5.5, "#1c2436"],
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
    head(g, C) { face(g, C); blush(g, 5.4, -61.8, 0.36); fill(g, C.glow, "M7.2 -68h3.4v4.6h-3.4z"); fill(g, "#7a2c14", "M8.6 -67.4h2v3h-2z"); fill(g, "#1b1420", "M12 -67.2Q10.8 -70.3 8.3 -70.2Q6 -69.8 5 -67.8L2.8 -68.2Q3.6 -66.4 5.2 -65.6Q6 -67.7 8.4 -68.3Q10.6 -68.5 12 -67.2Z"); xiancaiHair(g, C.hair, FLAT); ribbonBow(g, C.glow); },
    over(g, C) { fill(g, C.cloakDark, "M2 -58Q-8 -62.6 -15 -57.6Q-19 -52 -12.6 -45.6Q-6 -43 -1 -47Z"); fill(g, C.cloak, "M-11 -46.6Q-11.6 -59 1 -58Q12.6 -58.6 12.2 -47.4L6.4 -50L2 -45L-3.4 -49.4Z"); fill(g, C.cloakDark, "M-8.6 -58Q2 -52.4 11.8 -58L10 -53.4Q2 -50.4 -6.4 -53.6Z"); dot(g, "#e08a52", 6.2, -52, 2); },
    noEye: true,
    off(g, C) { line(g, C.cloak, 5, "M-2 -50L-12 -36"); line(g, C.blade, 3, "M-13 -36L-24 -27"); } },
  yanxin: { legs: ["#4d4234", 10, "#6f6658"],
    back: (g, C, s) => cape(g, C.cloakDark, s, { len: 28, wide: 7, hem: "rag" }),
    torso(g, C) { fill(g, C.cloak, "M-15 -22L-15 -57L16 -57L16 -22Z"); fill(g, "#8d8372", "M-13 -57L15 -57L12 -43L1 -38L-11 -43Z"); line(g, "#6b6252", 1.6, "M-4 -56L1 -49L-3 -43M1 -49L8 -46"); fill(g, "#b5763a", "M-14 -31L16 -31L13 -13L6 -17L0 -11L-6 -17L-12 -13Z"); fill(g, "#d8b36a", "M-15 -34h31v5h-31z"); },
    head(g, C) { face(g, C); fill(g, C.hair, "M-10 -66L-12 -77L-6 -76L-4 -84L2 -78L8 -83L10 -76L14 -73L9 -72L-3 -74L-5 -64Z"); fill(g, C.hair, "M-5 -62L3 -59L13 -62L10 -54L4 -51L-3 -55Z"); },
    over(g) { fill(g, "#a09684", "M-22 -47L-20 -60L-10 -66L0 -59L-1 -48L-12 -44Z"); fill(g, "#7d7363", "M-22 -47L-12 -52L-1 -48L-12 -44Z"); line(g, "#c9bfa9", 1.5, "M-19 -59L-10 -64L-2 -59"); },
    armW: 9, blade(g, C, L) { line(g, "#4a3d2c", 5, "M0 12L0 24"); fill(g, "#6b6252", "M-8 21h16v5h-16z"); g.fillStyle = C.blade; g.beginPath(); g.moveTo(-6, 26); g.lineTo(-8, L - 10); g.lineTo(-3, L); g.lineTo(6, L - 5); g.lineTo(7, 26); g.fill(); g.shadowBlur = 0; line(g, "#a3977d", 1.5, `M-2 28L1 ${L - 20}L-3 ${L - 9}`); } },
  chaolin: { legs: ["#c98f66", 5, "#2b5a58"],
    back(g, C, s) { ribbon(g, C.hair, s, -8, -62, 30, 7, 0.85); },
    torso(g, C) { fill(g, "#e4efe6", "M-9 -56L9 -56L15 -11Q9 -6 4 -11Q-1 -6 -6 -11Q-11 -6 -15 -11Z"); fill(g, C.cloak, "M-15 -11Q-11 -6 -6 -11Q-1 -6 4 -11Q9 -6 15 -11L14 -19Q8 -14 3 -19Q-2 -14 -7 -19Q-11 -14 -14 -19Z"); fill(g, C.cloakDark, "M-10 -36h21v4h-21z"); },
    head(g, C) { face(g, C); cap(g, C); fill(g, C.hair, "M-11 -73L-13 -59L-6 -60L-5 -68ZM4 -82L14 -73L12 -67L8 -73Z"); dot(g, C.glow, -10, -61, 2.6); },
    over(g, C, s) { const a = Math.sin(s.anim * 3) * 1; fill(g, C.cloak, "M-13 -41Q-13 -58 1 -58Q14 -57 14 -42Q9 -37 5 -42Q0 -37 -4 -42Q-9 -37 -13 -41Z"); g.save(); g.translate(0, a * 0.5); line(g, C.glow, 1.8, "M-13 -43Q-9 -39 -4 -44Q0 -39 5 -44Q9 -39 14 -44"); g.restore(); },
    blade(g, C, L) { line(g, "#6b4e34", 3.5, `M0 10L0 ${L - 10}`); g.shadowBlur = Math.max(g.shadowBlur, 5); g.strokeStyle = C.blade; g.lineWidth = 4; g.beginPath(); g.arc(0, L - 5, 6, -2.2, 2.9); g.stroke(); dot(g, C.glow, 0, L - 5, 2.2); } },
  tengxi: { legs: ["#efd2b0", 5, "#5c7d3c"],
    back: (g, C, s) => cape(g, C.cloakDark, s, { len: 24, wide: 8, hem: "leaf" }),
    torso(g, C) { fill(g, "#e9f0cf", "M-9 -28L-8 -56L9 -56L10 -28Z"); fill(g, C.cloak, "M-10 -34L11 -34L17 -21Q12 -15 9 -20Q6 -12 2 -20Q-2 -12 -5 -20Q-9 -14 -15 -21Z"); line(g, "#8fc46a", 1.3, "M-8 -32L-10 -20M1 -32L2 -19M8 -32L11 -20"); fill(g, "#b98a4a", "M-10 -36h21v3h-21z"); },
    head(g, C, s) { /* 两个发髻，各夹一片叶子 */
      const a = Math.sin(s.anim * 5) * 0.12; dot(g, C.hair, -10, -78, 6); dot(g, C.hair, 9, -81, 5.5); face(g, C); cap(g, C); fill(g, C.hair, "M-11 -72L-11 -61L-6 -67ZM5 -82L15 -71L9 -72Z");
      for (const [x, y, r] of [[-12, -82, -0.7], [10, -85, 0.35]]) { g.save(); g.translate(x, y); g.rotate(r + a); fill(g, "#8fd06a", "M0 0Q-7 -7 0 -15Q7 -7 0 0Z"); line(g, "#4f8a52", 1, "M0 0L0 -11"); g.restore(); } dot(g, "#fff", -5, -80, 2.4); dot(g, "#f3d27a", -5, -80, 1); },
    over(g, C) { fill(g, "#7dbb5c", "M-12 -45Q-11 -58 1 -58Q12 -57 13 -46L7 -48L3 -42L-2 -48L-7 -42Z"); },
    blade(g, C, L) { line(g, "#7a5a34", 3.5, `M0 10Q-3 ${L * 0.5} 1 ${L * 0.7}T0 ${L - 6}`); fill(g, C.blade, `M0 ${L - 10}Q-9 ${L - 8} -7 ${L + 1}Q1 ${L} 0 ${L - 10}ZM0 ${L - 8}Q8 ${L - 9} 8 ${L - 1}Q1 ${L} 0 ${L - 8}Z`); line(g, "#6aa84f", 1.5, `M-3 20Q3 22 -1 27`); } },
  chenluo: { legs: ["#3a3040", 5, "#2a2230"],
    back(g, C, s) { cape(g, C.cloakDark, s, { len: 48, wide: 5 }); fill(g, "#6b2f3a", "M-20 -52L-9 -54L-8 -34L-19 -32Z"); fill(g, "#efe3c4", "M-19 -34L-8 -36L-8 -33L-19 -31Z"); line(g, "#f2dc8a", 1.3, "M-18 -49L-11 -50L-10 -39L-17 -38Z"); },
    torso(g, C) { /* 拖到脚踝的长袍 */
      fill(g, "#54435a", "M-13 -6L-9 -56L10 -56L14 -6Z"); fill(g, C.blade, "M-13 -9L14 -9L14 -5L-13 -5Z"); line(g, "#3a2d40", 1.6, "M2 -36L3 -10M-5 -34L-7 -10"); fill(g, "#3a2d40", "M-10 -35h22v4h-22z"); },
    head(g, C) { face(g, C); cap(g, C); fill(g, C.hair, "M-11 -72L-11 -59L-5 -61L-4 -69ZM0 -82L14 -74L13 -70L4 -74Z"); line(g, C.glow, 1.5, "M5 -65Q2 -57 5 -52"); },
    over(g, C) { fill(g, C.cloak, "M-13 -44Q-12 -58 1 -57Q13 -57 14 -45L2 -39Z"); line(g, C.glow, 1.5, "M-13 -44L2 -39L14 -45"); fill(g, C.glow, "M4 -56L8 -51L4 -46L0 -51Z"); g.strokeStyle = C.glow; g.lineWidth = 1.7; g.beginPath(); g.arc(8.5, -67.5, 4.4, 0, 7); g.stroke(); },
    blade(g, C, L) { line(g, "#4a3a2c", 3.5, `M0 10L0 ${L - 10}`); g.shadowBlur = Math.max(g.shadowBlur, 5); fill(g, C.blade, `M0 ${L - 14}L6 ${L - 6}L0 ${L + 3}L-6 ${L - 6}Z`); fill(g, "#fff6cf", `M0 ${L - 14}L2 ${L - 6}L0 ${L + 3}L-6 ${L - 6}Z`); } },
  kairi: { legs: ["#e6dfcc", 5.5, "#8a6a2a"],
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
  yangu: { legs: ["#5b4c38", 6.4, "#3d3226"], fore: "#e2c197", /* 岩心之子，却是一身种地的打扮：挽着袖子，斗笠背在背后，腰上挂个酒葫芦，只有一边肩上留了块石甲 */
    back(g, C, s) { cape(g, C.cloakDark, s, { len: 27, wide: 5, hem: "rag" }); fill(g, "#c9a763", "M-12.6 -66.6Q-17 -57 -26.6 -50.4Q-15.6 -44 -6.4 -33.6L-4.6 -36L-8.8 -50L-10 -66Z"); line(g, "#9c7a3c", 1.2, "M-26 -50.4L-9 -58.6M-26 -50.4L-8.4 -51.6M-26 -50.4L-7 -43"); line(g, "#8a6a34", 1.8, "M-11.4 -66.4Q-9.8 -49 -5.4 -34.4"); },
    torso(g, C) { fill(g, C.cloak, "M-12 -20L-10 -56L11 -56L13 -20L6 -23L1 -18L-5 -23Z"); fill(g, "#e6d8ba", "M1 -56L9 -56L5 -43Z"); line(g, C.cloakDark, 1.8, "M9 -56L-3 -34M5 -43L6 -36"); fill(g, "#a4543a", "M-11 -36h23.4v5h-23.4z"); fill(g, "#a4543a", "M-8 -31l4 0l-2 9l-4 -1z"); dot(g, "#c98f42", 9.6, -25.4, 3.6); dot(g, "#c98f42", 9.2, -30, 2.3); line(g, "#7a2e1e", 1.4, "M7.4 -28.4L11.6 -28.4"); },
    head(g, C) { face(g, C); fill(g, C.hair, "M-11 -62L-12.6 -74Q-9 -84 2 -83Q13 -82 13.4 -73L8 -75.6L2 -72.6L-5 -73L-6.4 -62Z"); dot(g, C.hair, -5, -84.4, 4.6); line(g, "#a4543a", 2, "M-9 -81L-1.4 -83"); line(g, "#3a3028", 1.5, "M6 -71.4L11.4 -70.4"); line(g, "#8f6f50", 1.2, "M4.4 -60.6Q7.4 -59.4 10.4 -60.6"); },
    over(g) { fill(g, "#a09684", "M-15.6 -49L-14 -58.4L-6 -61.6L0 -57L-1.6 -49L-9 -46.4Z"); fill(g, "#7d7363", "M-15.6 -49L-8.6 -52L-1.6 -49L-9 -46.4Z"); line(g, "#c9bfa9", 1.3, "M-13 -57.4L-6.4 -60L-1 -56.6"); },
    armW: 6.4, blade(g, C, L, s) { /* 戏刃：没有护手的长刀，柄上缠着旧布，刀锋一线暗红 */
      line(g, "#6b4c34", 4, "M0 9L0 20"); line(g, "#d8c9a4", 1.4, "M-2 11.4L2 13M-2 14.4L2 16M-2 17.4L2 19"); g.fillStyle = C.blade; g.beginPath(); g.moveTo(-2.6, 20.5); g.lineTo(-2.8, L - 13); g.quadraticCurveTo(-2.4, L - 4, 3.4, L); g.lineTo(3.2, 20.5); g.fill(); g.shadowBlur = 0; line(g, "#b9ad97", 1.3, `M-1.2 23L-1.4 ${L - 13}`); line(g, "#c2442e", 1.3, `M2.6 23L2.8 ${L - 3}`); void s; } },
  meimo: { legs: ["#2c3148", 5.2, "#1d2030"], /* 记事的人：洗旧的墨蓝长衫，衣摆溅着墨点；背上捆着一摞书，最外面那本烧焦了一角；头发随手拿一支小笔别着，脸上还蹭着一道墨 */
    back(g, C, s) { ribbon(g, "#c8476a", s, -8, -79, 17, 3, 0.7); fill(g, "#5a4a3a", "M-24.6 -58L-10 -60L-8.4 -31.4L-22.6 -29.6Z"); fill(g, "#efe3c4", "M-23.4 -56.6L-12 -58L-11.6 -53L-23 -51.6Z"); fill(g, "#7a4a4a", "M-23.4 -50.6L-11.4 -52L-10.8 -45L-22.6 -43.4Z"); fill(g, "#efe3c4", "M-22.6 -42.4L-10.6 -44L-10.2 -39.4L-22.2 -37.8Z"); fill(g, "#4d5a80", "M-22.2 -36.8L-10 -38.4L-9.4 -32.4L-21.4 -30.8Z"); fill(g, "#1a1418", "M-25 -58.4L-17.4 -59.4L-18.6 -55.6L-21 -56L-22.2 -52.4L-24.4 -52.6Z"); line(g, "#e88a4a", 1.1, "M-17.8 -58.6L-19 -55.8L-21 -56.2L-22.2 -52.6"); line(g, "#c9a26a", 1.7, "M-18.6 -58.4L-15.6 -30.8"); },
    torso(g, C) { fill(g, C.cloak, "M-12.4 -11L-9 -56L10 -56L13.6 -11L6 -13L0 -10L-6 -13Z"); fill(g, "#efe6d2", "M-1 -56L9 -56L4 -43Z"); line(g, C.cloakDark, 1.9, "M9 -56L-4 -36M-1 -56L5 -45M3 -31L5 -12"); fill(g, "#c8476a", "M-10.6 -36h22v4.4h-22z"); fill(g, "#a43656", "M6 -32l4 0l1.6 11l-4 1z"); dot(g, "#1d2030", -6.4, -18, 2.2); dot(g, "#1d2030", -2.6, -15, 1.3); dot(g, "#1d2030", 9.4, -16.4, 1.7); line(g, "#c9a26a", 1.7, "M-8.6 -55L10 -37"); },
    head(g, C) { dot(g, C.hair, -7.4, -81.6, 5.2); face(g, C); cap(g, C); fill(g, C.hair, "M-11.4 -72L-12 -58L-7.4 -60L-5.4 -68ZM1 -82L13.6 -75L14 -68L10.4 -73L4 -74.6Z"); line(g, "#8a6a48", 1.9, "M-15.6 -86.4L0.6 -77.4"); fill(g, "#efe6d2", "M-15 -87.6L-20.4 -89.8L-16.6 -85Z"); dot(g, "#c8476a", -2.2, -79, 1.7); line(g, "#3a3f58", 1.7, "M2.4 -61.8L6 -63.2"); line(g, "#4a3a3a", 1.3, "M5.4 -71.2L11 -71.6"); },
    armW: 6.4, blade(g, C, L) { /* 大笔：竹杆、铜箍，笔头半白半墨 */
      line(g, "#8a6a48", 3.8, `M0 8L0 ${L - 17}`); line(g, "#c9a26a", 1.2, `M-1 10L-1 ${L - 19}`); g.shadowBlur = 0; fill(g, "#c8a050", `M-3.6 ${L - 19}h7.2v4h-7.2z`); fill(g, "#efe6d2", `M-3.8 ${L - 15}Q-6.8 ${L - 8} -3.4 ${L - 3}L3.4 ${L - 3}Q6.8 ${L - 8} 3.8 ${L - 15}Z`); fill(g, "#dfe6ff", `M-6.2 ${L - 8}Q-4.4 ${L + 1} 0 ${L + 6}Q4.4 ${L + 1} 6.2 ${L - 8}Z`); fill(g, "#1f2338", `M-5 ${L - 8}Q-3.6 ${L} 0 ${L + 4.4}Q3.6 ${L} 5 ${L - 8}Q0 ${L - 5} -5 ${L - 8}Z`); } },
  pulis: { legs: ["#4a3b30", 5.5, "#7a5a3c"],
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

/* 身体（不含拿武器的那只手）。o：bob 上下、legA 迈腿、vx 速度、anim 时间、lookBack 回头 */
export function classicBody(g, ch, C, o) {
  const L = lookOf(ch), s = { v: Math.abs(o.vx || 0), anim: o.anim || 0, lean: o.pose ? o.pose.lean : 0 }, b = o.bob, sw = Math.sin(o.legA) * 14, [lc, lw, boot] = L.legs, sp = lw > 7 ? 7 : 4.5;
  g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.shadowBlur = 0;
  if (o.pose) return posed(g, C, s, o.pose, L, o);
  g.save(); g.translate(0, -b); L.back(g, C, s); L.off && L.off(g, C); g.restore();
  for (const [x, d] of [[-sp, sw], [sp + 0.5, -sw]]) {
    g.strokeStyle = lc; g.lineWidth = lw; g.beginPath(); g.moveTo(x, -24 - b); g.lineTo(x + d, -2); g.stroke();
    if (boot) { const k = 0.6; g.strokeStyle = boot; g.lineWidth = lw + 1.2; g.beginPath(); g.moveTo(x + d * k, (-24 - b) * (1 - k) - 2 * k); g.lineTo(x + d, -2.5); g.lineTo(x + d + 2.5, -2.5); g.stroke(); }
  }
  g.translate(0, -b); L.torso(g, C, s); L.head(g, C, s);
  if (!L.noEye) { const n = L.eye || 3; g.fillStyle = L.eyeC || "#1b1830"; g.fillRect(o.lookBack ? -10 : 7, -69, 3, n); }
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
  tilt(() => { L.torso(g, C, s); L.head(g, C, s); if (!L.noEye) { g.fillStyle = L.eyeC || "#1b1830"; g.fillRect(o.lookBack ? -10 : 7, -69, 3, L.eye || 3); } L.over && L.over(g, C, s); });
  g.restore();
}
/* 袖子（弓手也用）。len 手伸多远，far 远的那只手（颜色暗一点）。sleeve 袖子另外的颜色，fore 小臂上的护腕 */
export function classicArm(g, ch, C, len = 17, far) {
  const L = lookOf(ch), w = (L.armW || 6) - (far ? 0.8 : 0), e = len - 4; g.lineCap = "round"; g.strokeStyle = C.cloakDark; g.lineWidth = w + 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, e); g.stroke();
  if (!far) { g.strokeStyle = L.sleeve || C.cloak; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, e); g.stroke(); if (L.fore) { g.strokeStyle = L.fore; g.beginPath(); g.moveTo(0, e * 0.52); g.lineTo(0, e); g.stroke(); } } dot(g, ch.look === "knight" ? "#6c717c" : C.skin, 0, len, w * 0.55);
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
  const far = () => { g.save(); g.translate(B[0], B[1]); g.rotate(fa - D); classicArm(g, ch, C, fr, true); g.restore(); };
  const held = () => { /* 手上（或者背在背上）的武器 */
    const p = q.stow || hand; if (o.bare) { g.save(); g.translate(p[0], p[1]); g.rotate(-L); palmOrb(g, q, o.anim); g.restore(); return; } /* 喜灵：拐杖插在别处，手里只托着一团光 */
    g.save(); g.translate(p[0], p[1]); g.rotate(q.w - L - D); if (!bow && q.ws !== 1) g.scale(1, q.ws); g.translate(0, -17 - (q.slide || 0));
    if (bow) classicBow(g, C, q.pull, o.ready, q.cant); else classicWeapon(g, ch, C, o.ready, o.anim, q.tail, !!q.stow, q); g.restore();
  };
  g.save(); g.translate(q.x, q.y + q.drop); if (q.rot) { g.translate(0, -40); g.rotate(q.rot); g.translate(0, 40); }
  classicBody(g, ch, C, { bob: 0, legA: 0, vx: o.vx, anim: o.anim, lookBack: o.lookBack, pose: q, far: fr > 3 || q.behind || back ? () => {
    if (o.shield && !front) back ? o.shield(g) : o.shield(g, fh[0] + 3, fh[1] + 5, false);
    if (q.behind) held();
    if (fr > 3) far();
    if (ch.burrow) { g.save(); g.translate(fh[0], fh[1]); g.rotate(q.ow - L); g.scale(q.ows ?? 1, 1); line(g, C.blade, 3, "M2 0L22 0"); line(g, "#8a6a2a", 3, "M2 -4L2 4"); g.restore(); }
  } : null });
  g.save(); g.translate(0, -25); g.rotate(L); g.translate(0, 25);
  if (o.shield && front) far();
  g.save(); g.translate(S[0], S[1]); g.rotate(q.arm - L - D); classicArm(g, ch, C, q.r); g.restore();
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
  if (L.blade) L.blade(g, C, tip, { anim: anim || 0, ball: ballOf(q) });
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
