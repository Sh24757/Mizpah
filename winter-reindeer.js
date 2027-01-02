/* 藤希的冬天皮肤「鹿铃」（2026-12-29，站长：「还有驯鹿，这个给藤希怎么样？」「我觉得还是牵着不错」）：她牵着的那头驯鹿长什么样、怎么动。
   只管画，不挡路、不挨打、不打人。它跟在哪、什么时候跑到前面，在 winter-deer-fx.js；衣服在 winter-deer.js。
   坐标：(0,0) 是肚子底下的地面，朝右。d 里的东西都是 0～1（除了写明的）：
     ph 步子走到哪（弧度） · v 跑多快（0 站着，0.5 小跑，1 飞奔） · air 离地 · up 往上 1、往下 -1 · low 低头用角顶 · rear 前腿抬起来站着 · an 时间 · lit 鹿角发亮（乘风） · nod 点头（-1～1）
     2027-01-02 升限定以后加的：kind 哪一种毛色（1 冰角，追云；2 白鹿，乘风） · lie 趴下来 · dig 把头扎进雪里 · hurt 受伤（缠绷带、耷拉耳朵、鼻子忽明忽暗） · healed 伤好了角上扎朵蝴蝶结 · chew 嚼东西 */
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, abs = Math.abs, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const FURS = { main: "#a5764f", dark: "#7a5338", lite: "#c79b70", cream: "#f6ead6", creamD: "#d9c3a5", leg: "#5f4333", legF: "#473226", hoof: "#2b2130", edge: "#3a2230", horn: "#ecd6a6", hornD: "#8a6239", hornL: "#fff6dc", nose: "#ea463c", red: "#cf3f39", green: "#2f6d4c", gold: "#ffcf4d", goldD: "#8a5a14" };
/* 换毛色：冰角（角是冰的、毯子换成蓝的）、白鹿（一身雪白，金角金蹄金鼻子） */
const KIND = [FURS, { ...FURS, horn: "#cdf0ff", hornD: "#4b94c8", hornL: "#ffffff", hornE: "#6ba6cf", hornF: "#a5d3ec", green: "#2b5f9c", red: "#3f86c8", main: "#8d8f9a", dark: "#666b7c", lite: "#b9c2cf", leg: "#565a6b", legF: "#434657" }, { ...FURS, main: "#f3f1ec", dark: "#c9d3dd", lite: "#ffffff", cream: "#ffffff", creamD: "#d6e2ea", leg: "#cdd6df", legF: "#a9b6c4", hoof: "#c99a3a", edge: "#4a5578", horn: "#ffe7a6", hornD: "#b98526", hornL: "#fffce8", hornE: "#cf9f48", hornF: "#f0cf84", nose: "#ffc24a", green: "#3f8f9c", red: "#6f62b8" }];
let F = FURS, KS = "";
const paths = new Map(), P2 = (s) => { let p = paths.get(s); if (!p) paths.set(s, p = new Path2D(s)); return p; };
const fill = (g, c, s) => { g.fillStyle = c; g.fill(P2(s)); }, line = (g, c, w, s) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P2(s)); };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
/* 一团光，画一次存成图 */
const pics = new Map();
export function aura(g, col, x, y, rad, a = 1) { if (a <= 0 || rad <= 0.3) return; let c = pics.get(col); if (!c) { c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"), G = q.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, col); G.addColorStop(0.35, col + "8c"); G.addColorStop(1, col + "00"); q.fillStyle = G; q.fillRect(0, 0, 64, 64); pics.set(col, c); } const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(c, x - rad, y - rad, rad * 2, rad * 2); g.globalAlpha = A; }
const at = (p, a, l) => [p[0] + cos(a) * l, p[1] + sin(a) * l];

/* 不会动的部件画一次存成图，之后只贴图：一头鹿一帧少画一百多笔。(x0, y0, w, h) 这张图盖住的范围 */
const parts = new Map(), Z = 4;
function stamp(g, key0, x0, y0, w, h, draw) { const key = key0 + KS; let c = parts.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * Z); c.height = Math.ceil(h * Z); const q = c.getContext("2d"); q.scale(Z, Z); q.translate(-x0, -y0); q.lineCap = q.lineJoin = "round"; draw(q); parts.set(key, c); } g.drawImage(c, x0, y0, w, h); }
/* 小铃铛 */
export function jingle(g, x, y, r, rot = 0) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(r / 5, r / 5); stamp(g, "bell", -7, -7, 14, 14, (q) => bell(q, 0, 0, 5)); g.restore(); }
function bell(g, x, y, r, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); dot(g, F.goldD, 0, 0.3, r + 0.9); dot(g, F.gold, 0, 0, r); g.fillStyle = "#fff3bf"; g.beginPath(); g.arc(-r * 0.32, -r * 0.36, r * 0.34, 0, TAU); g.fill(); g.strokeStyle = F.goldD; g.lineWidth = max(0.8, r * 0.26); g.beginPath(); g.moveTo(-r * 0.7, r * 0.22); g.lineTo(r * 0.7, r * 0.22); g.moveTo(0, r * 0.22); g.lineTo(0, r * 0.8); g.stroke(); g.restore(); }
/* 一小枝松针，带两颗红果 */
export function sprig(g, x, y, r, s = 1) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); stamp(g, "sprig", -6, -7, 22, 14, twig); g.restore(); }
function twig(g) { g.save(); g.lineCap = "round"; line(g, "#1f4a34", 3, "M0 0L11 0"); for (const [c, w] of [["#2f6d4c", 1.9], ["#5da36c", 0.9]]) line(g, c, w, "M1 0L5 -4M1 0L5 4M4 0L8.4 -4.2M4 0L8.4 4.2M7.4 0L11.4 -3M7.4 0L11.4 3M9 0L13 0"); dot(g, "#8f2130", 0.4, 0.3, 2.5); dot(g, "#e2483f", 0, -0.1, 2); dot(g, "#8f2130", -1.6, 3.4, 2.1); dot(g, "#e2483f", -1.8, 3.1, 1.7); dot(g, "#ffd9cf", -0.6, -0.8, 0.6); g.restore(); }

/* ---------- 四条腿：大腿、小腿、蹄子。返回蹄子尖在哪 ---------- */
const L1 = 13.6, L2 = 13.4;
function legs(ph, v, air, up, rear, an, lie = 0) { /* [前近, 前远, 后近, 后远] 的角度 [大腿, 小腿] */
  const walk = clamp(v / 0.45, 0, 1), gal = clamp((v - 0.45) / 0.4, 0, 1), A = lerp(0.34, 0.82, gal) * walk, B = lerp(0.8, 1.35, gal) * walk;
  /* 小跑是对角的两条腿一起，飞奔是前两条一起、后两条一起 */
  const off = [0, lerp(PI, 0.55, gal), lerp(PI, PI * 0.92, gal), lerp(0, PI * 0.92 + 0.5, gal)], out = [];
  for (let i = 0; i < 4; i++) {
    const hind = i > 1, t = ph + off[i], s = sin(t), c = cos(t); let a = D - A * s + (hind ? 0.07 : -0.02) + (i % 2 ? 0.09 : -0.03) * (1 - walk), b = a + (hind ? -0.1 : 0.06) * (1 - walk) + B * max(0, c) * (hind ? 0.85 : 1) + 0.06 * walk;
    const fly = hind ? [D + 0.62 - 0.35 * up + (i === 3 ? 0.16 : 0), D + 1.05 - 0.3 * up + (i === 3 ? 0.2 : 0)] : [D - 0.95 - 0.12 * up + (i ? 0.3 : 0), D + 0.25 + 0.55 * max(0, up) + (i ? 0.25 : 0)], w = 0.16 * sin(an * 11 + i * 1.7); /* 腾空：前腿往前蜷，后腿往后蹬 */
    a = lerp(a, fly[0] + w, air); b = lerp(b, fly[1] + w * 1.4, air);
    if (!hind) { a = lerp(a, D - 1.35 + (i ? 0.4 : 0) + 0.24 * sin(an * 9 + i * 2), rear); b = lerp(b, D + 0.5 + (i ? 0.35 : 0) + 0.3 * sin(an * 9 + i * 2), rear); } else { a = lerp(a, D - 0.12, rear); b = lerp(b, D + 0.16, rear); }
    if (lie) { a = lerp(a, hind ? D - 1.15 + (i === 3 ? 0.2 : 0) : D - 1.3 + (i ? 0.25 : 0), lie); b = lerp(b, hind ? D + 1.5 : D + 1.75, lie); }
    out.push([a, b]);
  } return out;
}
function drawLeg(g, x, y, [a, b], hind, far) {
  const k = at([x, y], a, L1), f = at(k, b, L2), c = far ? F.legF : F.leg, up = far ? F.dark : F.main, t = at(k, a, -L1 * 0.32); g.lineCap = "round";
  for (const [col, w0, w1] of [[F.edge, hind ? 11 : 9.4, 6.4], [null, hind ? 8.8 : 7.2, 4.4]]) { g.strokeStyle = col || up; g.lineWidth = w0; g.beginPath(); g.moveTo(x, y); g.lineTo(t[0], t[1]); g.stroke(); g.strokeStyle = col || c; g.lineWidth = w1 + 0.8; g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(k[0], k[1]); g.stroke(); g.lineWidth = w1; g.beginPath(); g.moveTo(k[0], k[1]); g.lineTo(f[0], f[1]); g.stroke(); }
  const s = at(f, b, -4.4); g.lineCap = "butt"; g.strokeStyle = far ? F.creamD : F.cream; g.lineWidth = 5; const s2 = at(s, b, 2.2); g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s2[0], s2[1]); g.stroke(); /* 蹄子上面一圈白毛 */
  g.save(); g.translate(f[0], f[1]); g.rotate(clamp((b - D) * 0.8, -0.7, 1.3)); g.fillStyle = far ? "#1f1726" : F.hoof; g.beginPath(); g.moveTo(-2.7, -2.4); g.lineTo(2.5, -2.4); g.lineTo(4.4, 1.6); g.lineTo(-3, 1.6); g.fill(); g.restore(); g.lineCap = "round";
}
const footY = (y, [a, b]) => y + sin(a) * L1 + sin(b) * L2 + 1.4;

/* ---------- 鹿角 ---------- */
const HORN = "M0 0C-7 -9 -10.4 -20 -4.6 -33M-5.4 -8.6C-1 -12.6 4 -13.6 8 -18.4M-8.2 -18.4C-13 -20.4 -15.6 -25 -16 -30.6M-7 -26C-2 -28 2.6 -30.4 4.6 -36M-4.6 -33C-6.6 -36.4 -10 -38.4 -10.8 -42M-4.6 -33C-3 -37 -3.4 -40.6 -1.4 -44";
const TIPS = [[8, -18.4], [-16, -30.6], [4.6, -36], [-10.8, -42], [-1.4, -44]];
function antler(g, far) {
  g.lineCap = g.lineJoin = "round"; line(g, F.edge, far ? 5.6 : 6.2, HORN); line(g, far ? F.hornE || "#b08c5c" : F.hornD, far ? 3.6 : 4.4, HORN); line(g, far ? F.hornF || "#cdb07c" : F.horn, far ? 2.6 : 3.2, HORN); if (!far) line(g, F.hornL, 1, "M-1.4 -3C-7 -10 -9.6 -20 -5.2 -31M-4 -9.4C0 -12.6 4 -14 6.8 -17M-6 -26.6C-2 -28.4 1.6 -30.6 3.6 -34");
}
function horn(g, far, lit, an) {
  stamp(g, far ? "hornF" : "horn", -21, -50, 36, 55, (q) => antler(q, far));
  if (lit > 0.01) { g.save(); g.lineCap = g.lineJoin = "round"; g.globalCompositeOperation = "lighter"; const A = g.globalAlpha; aura(g, "#ffb648", -4, -24, 34, lit * ((far ? 0.2 : 0.42) + 0.06 * sin(an * 5))); g.globalAlpha = A * lit * (far ? 0.12 : 0.24); line(g, "#ffa53a", 5.4, HORN); g.globalAlpha = A * lit * 0.4; line(g, "#ffe39a", 1.5, HORN); g.globalAlpha = A; for (const [i, [x, y]] of TIPS.entries()) { const k = 0.75 + 0.25 * sin(an * 6 + i * 1.7); aura(g, "#ffdf8a", x, y, 9.4 * k, lit * 0.95); g.globalAlpha = A * lit; dot(g, "#fffbe6", x, y, 1.9 * k); g.globalAlpha = A; } g.restore(); }
}

/* ---------- 头：局部坐标，(0,0) 是脖子接头的地方 ---------- */
const HEAD = "M-9.4 1.6Q-11.4 -9 -2 -11.6Q6.4 -13 11.4 -6.6Q15.4 -3.4 20 -0.6Q24.4 3 22 7.4Q19.4 10.8 13 9.6Q6.6 9.4 1.4 10.2Q-7.8 10.4 -9.4 1.6Z";
function skull(g) {
  line(g, F.edge, 2.6, HEAD); fill(g, F.main, HEAD); g.save(); g.clip(P2(HEAD)); fill(g, F.lite, "M-10 -12L12 -12Q6 -8.6 -2 -8Q-8 -6 -9 0Z"); fill(g, F.cream, "M9.6 -7Q8.4 1.6 11 12L26 12L26 -6Z"); fill(g, F.creamD, "M10.4 7Q16 9.4 24 6L24 14L10 14Z"); fill(g, F.cream, "M-12 6Q-2 4 6 8L6 14L-12 14Z"); g.restore(); /* 白嘴巴、白下巴 */
  g.fillStyle = "rgba(236,120,96,0.42)"; g.beginPath(); g.ellipse(5.6, 3.4, 3, 1.9, 0, 0, TAU); g.fill();
}
function head(g, d) {
  const an = d.an, ear = sin(an * 2.1) * 0.08 + (sin(an * 0.83 + 1) > 0.93 ? sin(an * 38) * 0.28 : 0) - 0.5 * clamp(d.v, 0, 1) - 0.4 * d.low - 0.75 * (d.hurt || 0), blink = sin(an * 1.13 + 0.6) > 0.985 || d.rear > 0.6 || d.lie > 0.5 || d.chew > 0.3 || d.dig > 0.4;
  g.save(); g.translate(1.2, -9.6); g.rotate(0.2); horn(g, true, d.lit, an + 0.5); g.restore(); /* 远的那只角 */
  g.save(); g.translate(-3.6, -7.4); g.rotate(-0.5 + ear * 0.7); fill(g, F.edge, "M-1 3Q-11.8 -1.4 -13.6 -9.8Q-3.6 -9.4 2.4 -1.4Z"); fill(g, F.dark, "M-1 1.6Q-10 -2 -11.8 -8.4Q-3.8 -7.8 1 -1Z"); g.restore();
  stamp(g, "skull", -14, -15, 40, 28, skull);
  if (blink) line(g, "#2a1a24", 1.8, "M2.4 -2.6Q4.8 -0.8 7.4 -2.6"); else { dot(g, "#2a1a24", 5, -3, 2.7); dot(g, "#ffffff", 5.9, -4, 1); dot(g, "rgba(255,255,255,0.7)", 4.2, -1.9, 0.5); line(g, "#2a1a24", 1.1, "M2.6 -5L1 -6.4"); }
  line(g, "#6b4232", 1.2, d.chew > 0.05 && sin(an * 22) > 0 ? "M14.6 7.2Q17.4 10 20.4 6.6" : "M14.6 7.2Q17.8 7.8 20.4 6"); /* 嘴角；嚼东西的时候一动一动 */ if (d.hurt > 0.3) { g.lineCap = "butt"; line(g, "#b9c3cf", 6.6, "M-3.4 -12.6L-1.6 9.6"); line(g, "#ffffff", 5, "M-3.4 -12.4L-1.6 9.4"); line(g, "#d9e0ea", 0.9, "M-5.2 -6L-0.4 -8M-4.8 0L0 -2M-4.2 6L0.4 4"); line(g, "#e2483f", 1.9, "M-3.6 -3.4L0.8 -3.8M-1.6 -5.8L-1.2 -1.4"); g.lineCap = "round"; } /* 缠一圈绷带 */
  const dim = d.hurt > 0.3 ? 0.25 + 0.6 * (sin(an * 9) * sin(an * 3.7) > 0.1 ? 1 : 0) : 1; aura(g, d.kind === 2 ? "#ffd76a" : "#ff5a48", 21.4, 0.8, 11 + 7 * d.lit, (0.62 + 0.16 * sin(an * 3) + 0.3 * d.lit) * dim); dot(g, "#8f2130", 21.4, 1, 4.1); dot(g, F.nose, 21.4, 0.6, 3.5); dot(g, "#ffd6cc", 20.4, -0.7, 1.1); /* 红鼻子 */
  g.lineCap = "round"; line(g, "#7a1f28", 3.4, "M12.4 -6.4Q10.4 2 12.4 10M12 0.6Q3 -1 -8.8 4.4"); line(g, F.red, 2.1, "M12.4 -6.4Q10.4 2 12.4 10M12 0.6Q3 -1 -8.8 4.4"); dot(g, F.goldD, 11.4, 4.6, 2.3); dot(g, F.gold, 11.4, 4.4, 1.5); /* 笼头，绳子拴在这个环上 */
  g.save(); g.translate(-4.4, -7.6); g.rotate(-0.28 + ear); fill(g, F.edge, "M-1.4 4Q-14.4 1.2 -17.4 -7.4Q-5.6 -9.6 2.6 -1.6Z"); fill(g, F.main, "M-1.4 2.4Q-12.4 0 -15.2 -6.4Q-5.6 -8 1 -1.4Z"); fill(g, "#e8b9a0", "M-2.4 0.8Q-9 -0.6 -12 -4.8Q-6 -5.4 -1 -1Z"); g.restore();
  g.save(); g.translate(-2.6, -9.6); g.rotate(-0.06); horn(g, false, d.lit, an); { const s = sin(an * (3 + 8 * clamp(d.v, 0, 1))) * 0.3; g.strokeStyle = F.red; g.lineWidth = 1.4; g.beginPath(); g.moveTo(8, -18); g.lineTo(8 + s * 5, -12.6); g.moveTo(-15.6, -29.6); g.lineTo(-15.6 + s * 5, -24); g.stroke(); jingle(g, 8 + s * 6, -10.6, 2.7, s); jingle(g, -15.6 + s * 6, -22, 2.5, s); } g.restore(); /* 角上挂两颗小铃 */
  sprig(g, -3.8, -10.2, -2.5, 0.78); if (d.healed > 0.3) { for (const m of [-1, 1]) fill(g, "#8f2130", m < 0 ? "M3 -11Q-4 -17.6 -7.4 -13Q-6.4 -7.6 3 -11Z" : "M3 -11Q9.6 -18 13 -13.4Q12.4 -7.6 3 -11Z"); for (const m of [-1, 1]) fill(g, "#ef5a50", m < 0 ? "M2.4 -11.2Q-3.6 -16 -6 -12.8Q-5 -9 2.4 -11.2Z" : "M3.6 -11.2Q9 -16.4 11.6 -13Q11 -9 3.6 -11.2Z"); dot(g, "#ffd873", 3, -11.4, 2); } /* 伤好了：扎一朵蝴蝶结 */
}
export const RING = [11.4, 4.6]; /* 拴绳子的环在头上的哪 */

/* ---------- 整头鹿。返回两个拴绳子的地方（局部坐标）：ring 笼头上的环（牵着走），yoke 脖子后头的项圈（拉着她滑） ---------- */
const BODY = "M-27 -33Q-28.4 -43.4 -16 -45.6Q-4 -46 9 -45.4Q21 -46 24 -36.6Q24.6 -27.4 14.6 -24.4Q0 -20.6 -14.6 -23.6Q-25.6 -25 -27 -33Z";
function rug(g) {
    const B = "M-12.6 -46.6Q0 -48.8 12.6 -46.4Q14 -38 13.6 -30Q0 -26.6 -13.2 -30Q-14 -38 -12.6 -46.6Z"; line(g, F.edge, 2, B); fill(g, F.green, B); g.save(); g.clip(P2(B)); fill(g, F.red, "M-14 -34.4Q0 -31 14 -34.4L14 -26L-14 -26Z"); fill(g, F.cream, "M-14 -35.6Q0 -32.2 14 -35.6L14 -34.2Q0 -30.8 -14 -34.2Z"); line(g, F.cream, 1.4, "M-13 -39.4L-10.4 -42.8L-7.8 -39L-5.2 -42.2L-2.6 -38.4L0 -41.8L2.6 -38.4L5.2 -42.2L7.8 -39L10.4 -42.8L13 -39.4"); for (const x of [-9, -3, 3, 9]) dot(g, F.gold, x, -31.6 + abs(x) * -0.08, 1); g.fillStyle = "rgba(20,10,30,0.18)"; g.fillRect(-15, -50, 6, 26); g.restore();
}
function barrel(g) { fill(g, F.main, BODY); g.save(); g.clip(P2(BODY)); fill(g, F.lite, "M-28 -46L26 -46L26 -41.4Q0 -43.4 -18 -42Q-26 -40 -28 -34Z"); fill(g, F.dark, "M-28 -30Q-14 -25.4 0 -25.6Q14 -25.4 26 -30L26 -18L-28 -18Z"); fill(g, F.cream, "M-20 -25.6Q-2 -23 14 -25.4L14 -18L-20 -18Z"); fill(g, F.cream, "M-30 -38Q-23.6 -36 -24.6 -26L-30 -24Z"); g.restore(); }
export function drawDeer(g, d) { const k = d.kind || 0; F = KIND[k]; KS = k ? "#" + k : ""; try { return whole(g, d); } finally { F = FURS; KS = ""; } }
function whole(g, d) {
  const v = clamp(d.v, 0, 1.4), lie = d.lie || 0, dig = d.dig || 0, A = legs(d.ph, v, d.air, d.up, d.rear, d.an, lie), gal = clamp((v - 0.45) / 0.4, 0, 1) * (1 - d.air), an = d.an;
  let tilt = gal * 0.1 * sin(d.ph + 0.7) - 0.2 * d.up * d.air - 0.62 * d.rear + 0.07 * d.low; const HX = -17, FX = 14.6, HY = -29.4, piv = [HX, HY], rot = ([x, y]) => { const c = cos(tilt), s = sin(tilt), X = x - piv[0], Y = y - piv[1]; return [piv[0] + X * c - Y * s, piv[1] + X * s + Y * c]; };
  const hips = [rot([FX, HY]), rot([FX - 5, HY + 0.6]), rot([HX, HY]), rot([HX + 5, HY + 0.6])], low = max(...hips.map((h, i) => footY(h[1], A[i]))), hang = 3 * gal * max(0, sin(d.ph + 2.2)), dy = lerp(lerp(-low - hang, 2.4, d.air), 20.5, lie); /* 踩在地上：最低的那只蹄子刚好碰到地；趴着就是肚子贴地 */
  g.save(); g.translate(0, dy); g.lineJoin = "round";
  drawLeg(g, ...hips[3], A[3], true, true); drawLeg(g, ...hips[1], A[1], false, true);
  /* 尾巴 */
  { const t = rot([-26, -38]), w = sin(an * (2.6 + 9 * v + 26 * dig)) * 0.2 - 0.5 * v + 0.7 * dig; g.save(); g.translate(t[0], t[1]); g.rotate(tilt + w); fill(g, F.edge, "M3 -4.6Q-10 -7 -12 2.4Q-6 6.4 3 4.4Z"); fill(g, F.dark, "M3 -3.4Q-8 -5.6 -10 1Q-5 3 3 2Z"); fill(g, F.cream, "M3 0Q-6 0 -9.6 1.8Q-5 5.2 3 3.4Z"); g.restore(); }
  /* 脖子：跟着 low、nod、步子点头 */
  const base = rot([15.6, -38]), bobN = 0.12 * gal * sin(d.ph - 0.4) + 0.05 * sin(an * 1.3) * (1 - v), na = -0.98 + 1.02 * d.low + 0.3 * gal * (1 - d.low) + bobN + 0.22 * d.nod + tilt * 0.45 - 0.16 * d.rear + 1.9 * dig, nl = 25 + 3 * d.low + 4 * dig, H = at(base, na, nl), hp = lerp(0.14 + 0.2 * d.nod + bobN * 0.7 - 0.12 * gal, 1.24, d.low) + tilt * 0.35 - 0.1 * d.rear + 1.1 * dig;
  const n = [-sin(na), cos(na)], b0 = [base[0] - 5 * cos(na), base[1] - 5 * sin(na)], edge = (w0, w1, e) => { const m = at(base, na, nl * 0.5); g.beginPath(); g.moveTo(b0[0] - n[0] * (w0 + e), b0[1] - n[1] * (w0 + e)); g.quadraticCurveTo(m[0] - n[0] * (w1 + 1.6 + e), m[1] - n[1] * (w1 + 1.6 + e), H[0] - n[0] * (w1 + e), H[1] - n[1] * (w1 + e)); g.lineTo(H[0] + n[0] * (w1 + e), H[1] + n[1] * (w1 + e)); g.quadraticCurveTo(m[0] + n[0] * (w1 + 3.4 + e), m[1] + n[1] * (w1 + 3.4 + e), b0[0] + n[0] * (w0 + 1 + e), b0[1] + n[1] * (w0 + 1 + e)); const q = at(b0, na, -9 - e); g.bezierCurveTo(q[0] + n[0] * w0, q[1] + n[1] * w0, q[0] - n[0] * w0, q[1] - n[1] * w0, b0[0] - n[0] * (w0 + e), b0[1] - n[1] * (w0 + e)); };
  g.save(); g.translate(piv[0], piv[1]); g.rotate(tilt); g.translate(-piv[0], -piv[1]); stamp(g, "rim", -31, -49, 60, 31, (q) => line(q, F.edge, 2.6, BODY)); g.restore(); g.fillStyle = F.edge; edge(11.6, 7.2, 1.3); g.fill();
  /* 身子 */
  g.save(); g.translate(piv[0], piv[1]); g.rotate(tilt); g.translate(-piv[0], -piv[1]); stamp(g, "body", -31, -49, 60, 31, barrel); g.restore();
  drawLeg(g, ...hips[2], A[2], true, false); drawLeg(g, ...hips[0], A[0], false, false);
  /* 大腿根、肩膀盖住腿的上端 */
  g.save(); g.translate(piv[0], piv[1]); g.rotate(tilt); g.translate(-piv[0], -piv[1]); fill(g, F.main, "M-25 -32Q-25 -41 -16 -41.6Q-8.6 -40.6 -9.4 -31.6Q-11 -25.4 -17 -25Q-24 -25.6 -25 -32Z"); fill(g, F.main, "M7.6 -33Q8 -41 15 -41Q21.8 -39.4 21 -31.6Q19.4 -25.8 14.4 -25.6Q8.4 -26.6 7.6 -33Z");
  g.restore();
  /* 脖子、胸前一大团白毛 */
  g.fillStyle = F.main; edge(11.6, 7.2, 0); g.fill(); g.save(); g.clip(); g.fillStyle = F.lite; g.beginPath(); { const p = at(b0, na, 0), q = H; g.moveTo(p[0] - n[0] * 13, p[1] - n[1] * 13); g.lineTo(q[0] - n[0] * 9, q[1] - n[1] * 9); g.lineTo(q[0] - n[0] * 4.4, q[1] - n[1] * 4.4); g.quadraticCurveTo(base[0] - n[0] * 5, base[1] - n[1] * 5, p[0] - n[0] * 7, p[1] - n[1] * 7); } g.fill(); g.restore();
  g.save(); g.translate(piv[0], piv[1]); g.rotate(tilt); g.translate(-piv[0], -piv[1]);
  /* 背上的毯子：松绿底，红边，一道米白的折线，边上一排穗子 */
  { const f = [-0.8, 0.9, -0.3, 1.1, -0.6, 0.5, -0.2]; g.lineCap = "round"; for (let i = 0; i < 9; i++) { const x = -11.4 + i * 2.95, y = -29.4 + 1.6 * sin(PI * (i + 0.5) / 9), s = sin(an * (3 + 10 * v) + i * 0.8) * (0.5 + 1.1 * v); g.strokeStyle = i % 2 ? F.red : F.cream; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s - v, y + 4 + (f[i % 7]) * 0.6); g.stroke(); }
    stamp(g, "rug", -17, -52, 34, 28, rug); }
  g.restore();
  { const T = [0.96, 0.72, 0.48, 0.24, 0, -0.2], pt = (k, w) => { const c = at(base, na, nl * k); return [c[0] + n[0] * w, c[1] + n[1] * w]; }; for (const [col, e] of [[F.creamD, 1.4], [F.cream, 0]]) { g.fillStyle = col; g.beginPath(); const s = pt(1, 1.4); g.moveTo(...s); T.forEach((k, i) => { const w = 9.4 + i * 1.6 + e + sin(an * (2 + 7 * v) + i) * (0.3 + 0.7 * v), a = pt(k + 0.1, w * 0.86), b = pt(k - 0.04, w + 3.2), c = pt(k - 0.16, w * 0.92); g.lineTo(...a); g.quadraticCurveTo(...pt(k + 0.02, w + 2.4), ...b); g.lineTo(...c); }); g.lineTo(...pt(-0.3, 5)); g.quadraticCurveTo(...pt(0.4, 1.4), ...s); g.fill(); } }
  /* 项圈：红的，三颗铃 */
  { const c = at(base, na, nl * 0.16), a = [c[0] - n[0] * 10.4, c[1] - n[1] * 10.4], b = [c[0] + n[0] * 12.6 + cos(na) * -2, c[1] + n[1] * 12.6], m = [c[0] - cos(na) * 4 + n[0] * 2, c[1] - sin(na) * 4 + n[1] * 2], s = sin(an * (4 + 14 * v)) * (0.08 + 0.3 * min(1, v)); g.lineCap = "round"; for (const [col, w] of [["#7a1f28", 5.2], [F.red, 3.5]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); } for (const [t, r] of [[0.42, 2.6], [0.7, 3], [1, 3.7]]) { const u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]; jingle(g, x + s * 3, y + r + 0.6, r, s); } }
  g.save(); g.translate(H[0], H[1]); g.rotate(hp); head(g, d); g.restore();
  /* 哈气 */
  if (v < 0.3 && !d.air) { const b = (an * 0.36 + 0.3) % 1; if (b < 0.4) { const k = b / 0.4, m = at(H, hp + 0.12, 25); for (let i = 0; i < 3; i++) dot(g, `rgba(240,248,255,${(0.36 * (1 - k)).toFixed(3)})`, m[0] + i * 3 + 11 * k, m[1] - i * 1.6 - 5 * k, 1.7 + 2.8 * k + i * 0.5); } }
  g.restore(); const c = cos(hp), s = sin(hp); const k = at(base, na, nl * 0.16); return { ring: [H[0] + RING[0] * c - RING[1] * s, H[1] + RING[0] * s + RING[1] * c + dy], yoke: [k[0] - n[0] * 10.4, k[1] - n[1] * 10.4 + dy] };
}
