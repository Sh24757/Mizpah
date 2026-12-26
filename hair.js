/* 西蒙、闲材的头发和脸（2026-12-26 重画）。
   以前两个人的头发都是一个光滑的半圆加一小撮刘海，西蒙看着像锅盖头；闲材还蒙着半张脸，看着像个男的。
   轮廓只在这里写一份：经典（classic.js）、平滑 / 像素（rig-looks.js）、优化版（costumes.js）、手绘版（illustrated-jump.js）、剧情（story-looks.js）都从这里拿，改一处全跟着变。
   坐标和 rig-looks.js 一样：头心 (2,-67) 半径 11，朝右。脸由调用的地方先画；back 画在脸后面，front 画在脸前面。
   flat：经典那种平涂，不画细线和高光；px：像素，太细的线切边会切没，也不画。 */

const cache = new Map();
const path = (d) => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
const fill = (g, c, d) => { g.fillStyle = c; g.fill(path(d)); };
const line = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(path(d)); };
/* 两头尖、中间粗的线（发丝、高光、眉毛）：圆头的线放大了像贴上去的胶条。d 里只有一段一段的 M…Q… */
export function wisps(g, c, w, d) {
  const key = w + d; let p = cache.get(key);
  if (!p) { p = new Path2D(); for (const m of d.matchAll(/M(\S+) (\S+?)Q(\S+) (\S+) (\S+) ([-\d.]+)/g)) { const [x0, y0, cx, cy, x1, y1] = m.slice(1).map(Number), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w; p.moveTo(x0, y0); p.quadraticCurveTo(cx + nx, cy + ny, x1, y1); p.quadraticCurveTo(cx - nx, cy - ny, x0, y0); p.closePath(); } cache.set(key, p); }
  g.fillStyle = c; g.fill(p);
}
const mixed = new Map();
/* 头发的深浅：深的往夜色里压，浅的往 to 那个颜色走（棕发往暖的走，白发往白的走，她的往紫的走） */
function shade(hex, to, a) {
  const key = hex + to + a; let r = mixed.get(key); if (r) return r; if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16), m = parseInt(to.slice(1), 16); r = "#" + [16, 8, 0].map((s) => { const p = (n >> s) & 255, q = (m >> s) & 255; return Math.round(p + (q - p) * a).toString(16).padStart(2, "0"); }).join("");
  mixed.set(key, r); return r;
}

/* ---------- 西蒙：往后吹的乱发，一撮一撮的，刘海搭在额头上，耳朵前面垂一绺 ---------- */
const XM = {
  /* 小时候：短，头顶翘着一撮，压不下去 */
  kid: {
    back: "M-3 -78Q-12 -80 -17.4 -74.6Q-13.8 -73.8 -13 -71.8Q-16.4 -69.6 -17 -65Q-13.4 -67 -11.2 -66Q-12.6 -62.6 -11.4 -58.6Q-7 -61 -4 -64L2 -74Z",
    top: "M13.4 -69.6Q17 -73.8 14.8 -78.6Q13 -81.8 9.8 -82.8Q13.4 -86.4 12.2 -91.4Q7.6 -90.4 4.6 -85Q-0.8 -89.4 -6.2 -88.4Q-4 -86.2 -4.4 -84.4Q-10 -85.8 -15 -82.8Q-11.6 -81.4 -11 -79.4Q-15.4 -78.8 -18.4 -74.2Q-14 -74.8 -12 -73Q-14.4 -70.6 -14.4 -66.8Q-11 -68.8 -8.4 -68Q-8.6 -65 -7 -62.4Q-5 -65 -4.6 -68.4Q-3.4 -71 -0.6 -71.4Q-0.8 -67.4 1 -63.8Q3.2 -67.2 2.8 -72.2Q4.8 -71.8 5.6 -69.8Q7.2 -71.4 7 -74Q9 -73.2 9.8 -71.2Q11 -72.6 10.8 -74.8Q12.8 -73 13.4 -69.6Z",
    dark: "M-11 -79.4Q-5 -78.6 -1.6 -74.4Q-6.8 -76 -12 -73Q-11.4 -76 -11 -79.4ZM-8.4 -68Q-5.8 -71.4 -2.6 -72Q-4.4 -70 -4.6 -68.4Q-5 -65 -7 -62.4Q-8.6 -65 -8.4 -68Z",
    lite: "M7.8 -82Q1 -84.8 -6.6 -81.8Q0 -81.6 4.4 -77.6Q5 -80.2 7.8 -82ZM10.2 -80.4Q14 -77.8 13.6 -72.6Q12.2 -76.6 8.6 -78.2Z",
    lines: "M7.2 -79.6Q9.4 -77.6 10.2 -75.4M3 -78Q5.6 -76.4 6.6 -74.4M10.4 -88.8Q8 -86.8 7 -83.8",
  },
  /* 长大以后：头发长一点，往后甩 */
  man: {
    back: "M-4 -78Q-14 -80 -19.4 -73.6Q-15.6 -73.4 -14.4 -71.6Q-18 -69.4 -19 -64.6Q-15 -66.8 -12.6 -66.2Q-14.4 -62.6 -13.4 -58Q-10.4 -61.4 -8 -61.8Q-7.8 -58.6 -5.8 -55.8Q-3 -59 -2.6 -63L2 -74Z",
    top: "M13.7 -68.9Q17.6 -73.4 15.2 -78.6Q13.6 -82 10.4 -83.2Q10.4 -85.2 8.8 -86.6Q6.6 -85.2 3.6 -85.2Q-2.4 -87 -8 -84.6Q-11.8 -85.4 -16.2 -83.2Q-12.8 -82.2 -12 -80.2Q-16.6 -80 -20.2 -75.6Q-15.4 -76.2 -13.2 -74.2Q-16 -72 -16.6 -68Q-13 -70.2 -10 -69.2Q-10.6 -66 -9.4 -62.8Q-6.6 -65 -5.8 -68.6Q-4.6 -71.4 -1 -72Q-1.4 -66.6 1 -61.8Q3.6 -66 3.2 -72.4Q5.2 -71.8 6 -69.6Q7.6 -71.2 7.4 -73.8Q9.4 -73 10.2 -71Q11.4 -72.4 11.2 -74.6Q13.2 -72.4 13.7 -68.9Z",
    dark: "M-12 -80.2Q-5.4 -79.4 -1.8 -75Q-7.4 -77 -13.2 -74.2Q-12.4 -77 -12 -80.2ZM-10 -69.2Q-7 -72.6 -3.4 -73Q-5.4 -70.8 -5.8 -68.6Q-6.6 -65 -9.4 -62.8Q-10.6 -66 -10 -69.2Z",
    lite: "M8.6 -82.6Q0.4 -85 -8.8 -81.6Q-0.6 -81.8 4.6 -77.4Q5.4 -80.6 8.6 -82.6ZM10.6 -80.8Q14.6 -78.2 14 -72.4Q12.6 -76.8 8.8 -78.4Z",
    lines: "M7.6 -80Q9.6 -78 10.6 -75.4M3.4 -78.4Q6 -76.6 7 -74.4M-4 -78.8Q0 -76.6 1.6 -73.6",
  },
  /* 当了王：留长了，一绺一绺往后梳，额前掉下来两绺 */
  king: {
    back: "M-2 -80Q-13 -82 -16.4 -73Q-18.8 -64 -21.6 -56.6Q-17 -58.6 -14.8 -58Q-15.8 -53 -18.6 -48.6Q-13 -50 -10.4 -52.6Q-10.4 -48.6 -11.6 -45.6Q-5 -49.6 -3 -58L2 -74Z",
    top: "M13.6 -70.4Q17 -75.6 14.2 -80.2Q12.6 -82.8 9.8 -84Q11 -86.4 9.4 -88.8Q5.4 -88.6 2.2 -86Q-2.6 -89 -8.6 -87.6Q-6.8 -86 -7.2 -84.4Q-12.8 -85.2 -17.4 -81.4Q-14 -80.6 -13.6 -78.6Q-17.4 -74.6 -17 -69Q-17.2 -64.4 -20.2 -60Q-15 -61.4 -12.6 -62.8Q-12.4 -58.6 -14 -54.4Q-8.4 -58 -6.4 -63Q-5.2 -66.8 -5 -69.4Q-3.4 -71.8 -0.4 -72.8Q-1.6 -66.4 0.6 -60.8Q3.8 -66 3.8 -73.4Q7.6 -76 10.6 -74.6Q12.8 -73 13.6 -70.4Z",
    dark: "M-13.6 -78.6Q-8.6 -79.4 -4.4 -76.4Q-9.6 -73.4 -9.8 -66.6Q-10 -61 -14 -54.4Q-12.4 -58.6 -12.6 -62.8Q-15 -61.4 -20.2 -60Q-17.2 -64.4 -17 -69Q-17.4 -74.6 -13.6 -78.6Z",
    lite: "M8.6 -83.8Q1.4 -86.4 -6 -83.6Q-10.6 -81.4 -12 -77.6Q-6.4 -81.6 0.6 -80.8Q4.6 -80.2 7.6 -78.6Q7.4 -81.2 8.6 -83.8ZM10.8 -82Q14.4 -78.8 13.8 -72.8Q12.4 -76.6 9.2 -78.6Z",
    lines: "M-1.6 -78.8Q-6.6 -76.4 -7.6 -69.4M5.4 -79Q1 -78 -0.2 -73.2M3 -85Q-2 -84.6 -6 -81.8M-9 -81Q-12.8 -78.6 -14 -73",
  },
};
XM.teen = XM.man; XM.old = XM.king;
/* 像素：一格两个单位，尖角太细会被描边吃掉，看着又成了锅盖，所以撮数少、每一撮大，额头露出来 */
const XM_PX = {
  back: "M-2 -78L-13 -78L-23 -72L-15 -70L-21 -62L-13 -63L-14 -55L-5 -60Z",
  top: "M14 -72L17 -78L15 -85L9 -88L11 -93L3 -89L-3 -91L-4 -87L-15 -90L-12 -83L-23 -82L-14 -75L-21 -69L-11 -69L-9 -63L-5 -70L-1 -73L-1 -61L3 -65L3 -74L7 -74L6 -68L10 -72L11 -77Z",
  dark: "M-12 -83L-23 -82L-14 -75L-21 -69L-11 -69L-9 -63L-5 -70L-2 -73L-4 -78L-9 -77Z",
  lite: "M12 -84L4 -87L-6 -84L4 -81L10 -78ZM14 -82L16 -77L14 -74L11 -79Z",
};
export function ximengHair(g, hair, kind, layer, { flat = false, px = false, lite = parseInt(hair.slice(1, 3), 16) > 112 ? "#ffffff" : "#e0a45c" } = {}) {
  const H = XM[kind] || XM.man, dk = shade(hair, "#120c1e", 0.32);
  if (px) { if (layer === "back") fill(g, dk, XM_PX.back); else { fill(g, hair, XM_PX.top); fill(g, shade(hair, "#120c1e", 0.16), XM_PX.dark); fill(g, shade(hair, lite, 0.34), XM_PX.lite); } return; }
  if (layer === "back") { fill(g, dk, H.back); return; }
  fill(g, hair, H.top); fill(g, shade(hair, "#120c1e", 0.22), H.dark); fill(g, shade(hair, lite, flat ? 0.16 : 0.24), H.lite);
  if (!flat && !px) wisps(g, dk, 1, H.lines);
}
/* 耳朵：露在头发外面的那一点 */
export function ear(g, skin, px) { g.fillStyle = skin; g.beginPath(); g.ellipse(-2.9, -65.2, 2.5, 3, -0.15, 0, 7); g.fill(); if (!px) line(g, shade(skin, "#7a3a24", 0.4), 0.9, "M-4 -66.4Q-1.9 -66.6 -2.7 -63.8"); }

/* 他的眼睛：深色，下半边透一点绿；上面一道眼皮，眉毛平平的 */
export function ximengEye(g, brow, open = 1, { x = 8.7, y = -66.2, h = 2.6, w = 1.9, by = -70.3, tilt = -0.12, bw = 1.4 } = {}) {
  const o = Math.min(1, open); if (o < 0.35) line(g, "#1b1830", 1.4, `M${x - 2.4} ${y + 0.4}Q${x} ${y + 1.8} ${x + 2.4} ${y + 0.4}`);
  else { const e = (c, dx, dy, a, b) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y + dy, a, b * o, 0, 0, 7); g.fill(); }; e("#1b1830", 0, 0, w, h); e("#5d7a48", 0.1, h * 0.42, w * 0.62, h * 0.42); e("rgba(255,255,255,0.92)", w * 0.36, -h * 0.42 * o, 0.7, 0.75); }
  if (brow) { const a = by + tilt * 2, b = by - tilt * 2, h = bw / 2; g.fillStyle = brow; g.beginPath(); g.moveTo(x - 3.6, a + 0.3); g.quadraticCurveTo(x - 1, a - h * 1.7, x + 3.1, b - h * 0.9); g.lineTo(x + 3, b + h * 0.9); g.quadraticCurveTo(x - 0.8, a + h * 0.5, x - 3.6, a + 0.3); g.fill(); }
}

/* ---------- 闲材：长发扎成高马尾，刘海一缕一缕，脸边垂两绺，橙色的发带和眼睛 ---------- */
const XC = {
  cap: "M13.8 -70.6Q15.6 -78.4 9.4 -82.2Q2.6 -85.8 -4.6 -83Q-12.8 -79.4 -12.8 -70.6Q-12.6 -64.4 -8.6 -60.6Q-5.6 -62.4 -5 -67L-4.2 -72L4 -74Z",
  nape: "M-12.8 -70.6Q-12.6 -64.4 -8.6 -60.6Q-5.6 -62.4 -5 -67L-4.4 -72Q-9 -70 -9.4 -65Q-12 -67 -12.8 -70.6Z",
  lock: "M-4.6 -73.6Q-5.8 -66 -4.8 -59Q-4 -53.4 -1 -49.2Q0 -54.6 0.9 -59.4Q2.4 -66.6 2.6 -73.6Z",
  bangs: "M-5 -74Q-1.6 -70.6 0.6 -69.6Q1.7 -71.2 1.8 -73Q3.4 -70.2 5.6 -69.2Q6.6 -71 6.6 -72.8Q8.2 -70.8 10.2 -70Q11 -71.4 11 -73Q12.4 -71.6 13.8 -70.4Q15.4 -76.4 10.4 -80L-2 -80Z",
  part: "M1.8 -73Q1.4 -75.8 -0.4 -77.8M6.6 -72.8Q6.2 -75.6 4.6 -78.2M11 -73Q11 -75.8 9.4 -78.6",
  shine: "M-9.4 -75.4Q-6.4 -81.6 1 -82.4Q-4 -79.6 -6.6 -75Q-8 -74.4 -9.4 -75.4ZM3 -82Q8.6 -81 11.4 -77.4Q8 -79.2 3 -80Z",
};
const LILAC = "#a58ad0";
export function xiancaiHair(g, hair, { flat = false, px = false } = {}) {
  const dk = shade(hair, "#120c1e", 0.32), lt = shade(hair, LILAC, flat ? 0.26 : 0.4);
  fill(g, hair, XC.cap); fill(g, dk, XC.nape); fill(g, hair, XC.lock); fill(g, hair, XC.bangs); fill(g, lt, XC.shine);
  if (!flat && !px) { wisps(g, dk, 1, XC.part); wisps(g, lt, 1.2, "M-2.8 -70Q-3.4 -61.6 -1.6 -53.4"); }
}
/* 马尾根上的发带：绕一圈，打个蝴蝶结。飘的两条尾巴由调用的地方画（要跟着风） */
export function ribbonBow(g, col, x = -9.6, y = -78.6, k = 1) {
  const dk = shade(col, "#8a2f12", 0.36); g.save(); g.translate(x, y); g.rotate(-0.5); if (k !== 1) g.scale(k, k);
  fill(g, col, "M0 0Q-3.4 -6.6 -6.6 -5.4Q-9 -3.4 -6.8 0Q-3.6 1.6 0 0Z"); fill(g, col, "M0 0Q3.6 -6 6.4 -4.4Q8 -2.2 5.8 0.6Q2.6 1.8 0 0Z"); fill(g, dk, "M-1 -0.6Q-3.6 -3.6 -5.8 -3.2Q-6.2 -1 -1 -0.6ZM1 -0.6Q3.6 -3.2 5.2 -2.6Q5.4 -0.8 1 -0.6Z");
  fill(g, shade(col, "#fff2dc", 0.3), "M-1.8 -2L1.8 -2L2 1.6L-1.8 1.8Z"); g.restore();
}
/* 她的眼睛：眼白、橙色的瞳仁、一道两头尖的睫毛，眼角往后翘一下。open 0 闭上，1 睁开 */
export function xiancaiEye(g, col, open = 1, x = 8.5, y = -65.6) {
  const D = "#1b1420", o = Math.min(1, open), e = (c, dx, dy, a, b) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y + dy * o, a, b * o, 0, 0, 7); g.fill(); };
  if (o < 0.35) { g.save(); g.translate(x, y); fill(g, D, "M3.3 0.2Q0.2 3.2 -3 1.2L-5 1.5Q-4.2 0.3 -3.2 -0.2Q0 1.9 3.3 0.2Z"); g.restore(); return; }
  e("#fff6ee", 0.1, 0.1, 2.6, 3); e(shade(col, "#b8401c", 0.45), 0.7, 0.1, 1.95, 2.9); e("#3a1712", 0.9, 0, 1, 1.8); e(shade(col, "#ffe9b8", 0.3), 0.7, 1.6, 1.2, 0.9); e("#fff", 1.5, -1.3, 0.75, 0.75); e("#fff", -0.1, 1, 0.35, 0.35);
  g.save(); g.translate(x, y); g.scale(1, o); fill(g, D, "M3.4 -1.8Q2.3 -4.5 -0.2 -4.4Q-2.5 -4 -3.3 -2L-5.3 -2.4Q-4.7 -0.8 -3.3 0Q-2.5 -2.3 -0.1 -3Q2.1 -3.2 3.4 -1.8Z"); g.restore();
}
export const lips = (g) => wisps(g, "rgba(150,56,54,0.85)", 0.9, "M9.7 -59.9Q10.7 -59.1 11.9 -59.9");
export function blush(g, x = 5.6, y = -61.6, a = 0.32) { g.fillStyle = `rgba(232,108,98,${a})`; g.beginPath(); g.ellipse(x, y, 2.5, 1.5, 0, 0, 7); g.fill(); }

/* ---------- 闲材戴着兜帽：帽檐里垂出两绺长发（优化版、手绘版、剧情最后那一夜） ---------- */
export const HOOD = {
  back: "M13 -78.6Q8.6 -86.6 -0.6 -87.4Q-6 -87.6 -10 -85.6Q-14 -88.2 -19 -87.2Q-16 -84.4 -15.4 -81.2Q-20 -72 -18.2 -62Q-16.6 -55 -10 -51.6L2 -52L6 -60Z",
  dark: "M-15.4 -81.2Q-20 -72 -18.2 -62Q-16.6 -55 -10 -51.6L-3 -52Q-11.6 -58 -11.8 -68Q-12 -76 -8 -82.4Q-12 -82.6 -15.4 -81.2Z",
  inner: "M12.8 -78Q4 -84.6 -3 -79Q-8.4 -73 -6.6 -62L-1 -53L4 -56Z",
  lockB: "M-6 -74Q-8 -62 -6 -52Q-4.8 -46 -7 -41Q-1.6 -44 -0.8 -50Q-1 -58 -0.4 -64L0 -74Z",
  lock: "M-5 -75Q-5.4 -66 -3.8 -58Q-2.6 -50.6 -4.2 -44.6Q0.8 -48 1.2 -55Q1.2 -62 2.8 -68L3 -75Z",
  bangs: "M-5 -75Q-1.6 -70.8 0.6 -69.8Q1.7 -71.4 1.8 -73.2Q3.4 -70.4 5.6 -69.4Q6.6 -71.2 6.6 -73Q8.2 -71 10.2 -70.2Q11 -71.6 11 -73.2Q12.4 -71.8 13.6 -70.8Q14.8 -75.4 11.4 -79L-2 -81Z",
  shine: "M-1.6 -70Q-2.4 -61 -1 -52M4 -77.6Q8 -77.4 11 -74.8",
  rim: "M14.4 -76.4Q11 -84.6 3.6 -85.4Q-8 -84 -10 -71.4Q-10.6 -60 -4.6 -52.2L0.4 -53.4Q-4.8 -61 -4.8 -70Q-3.6 -79.6 4.6 -80.6Q9.6 -80.4 14.4 -76.4Z",
  edge: "M14.2 -76.6Q9.6 -80.6 4.6 -80.6Q-3.6 -79.6 -4.8 -70Q-4.8 -61 0.2 -53.6",
};
export function hoodBack(g, cloak, { flat = false, px = false } = {}) {
  fill(g, cloak, HOOD.back); fill(g, shade(cloak, "#120c1e", 0.34), HOOD.dark); if (!flat && !px) wisps(g, shade(cloak, "#cdb6e6", 0.26), 1.3, "M-14 -84.6Q-6 -86.6 1 -85"); fill(g, shade(cloak, "#120c1e", 0.6), HOOD.inner);
}
export function hoodFront(g, cloak, hair, { flat = false, px = false, trim } = {}) {
  const dk = shade(hair, "#120c1e", 0.32), lt = shade(hair, LILAC, 0.4);
  fill(g, dk, HOOD.lockB); fill(g, hair, HOOD.lock); fill(g, hair, HOOD.bangs); if (!flat && !px) { wisps(g, lt, 1.2, HOOD.shine); wisps(g, dk, 1, "M1.8 -73.2Q1.4 -76 0.2 -77.8M6.6 -73Q6.2 -75.8 5 -77.8"); }
  fill(g, cloak, HOOD.rim); line(g, trim || shade(cloak, "#cdb6e6", 0.34), 1.4, HOOD.edge);
}

/* ---------- 西蒙的王冠 ----------
   戴在头上（story-looks.js）、搁在书房桌上（story-scenes2.js）、摘下来放到草地上（story-act9.js）都是这一顶。(x, y) = 底边正中间 */
export function crown(g, x = 0.7, y = -76.2, k = 1) {
  g.save(); g.translate(x, y); if (k !== 1) g.scale(k, k); g.translate(-0.7, 76.2);
  fill(g, "#e9c25e", "M-13.4 -77.6L-15 -89L-8.8 -84L-5.4 -93L0.4 -85.6L5.8 -94L9.6 -85L15.4 -89.6L14.8 -78Q0.8 -83.6 -13.4 -77.6Z"); fill(g, "#fbe7a6", "M-5.4 -93L0.4 -85.6L-2.6 -82.2L-6.4 -81.6ZM5.8 -94L9.6 -85L8.6 -81.2L4.8 -82Z");
  fill(g, "#b98a2c", "M-13.4 -77.6Q0.8 -83.6 14.8 -78L14.6 -74.8Q0.8 -80.2 -13 -74.2Z"); wisps(g, "#f7dd92", 0.8, "M-12.6 -77.2Q0.8 -82.6 14.2 -77.6");
  const dot = (c, a, b, r) => { g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
  for (const [a, b] of [[-15, -89.4], [-5.4, -93.4], [5.8, -94.4], [15.4, -90]]) dot("#fbe7a6", a, b, 1.3); dot("#1f7a4f", 1.4, -79.8, 2.3); dot("#5fd39a", 1, -80.3, 1.1); dot("#a34d3f", -7, -78.6, 1.2); dot("#a34d3f", 9.4, -78.8, 1.2); g.restore();
}
export { shade };
