/* 皮肤「皮影戏」（梅墨，2026-12-31）里的皮影人：颜色、存图的小工具、五个小皮影人、普攻甩出去的三个影子。
   人的样子在 shadow-meimo.js，特效在 shadow-meimo-fx.js，两边都从这里拿。
   画法：一块块皮子拼起来（SHAPES 里一行一块），外面一圈透出来的灯光，里头一圈深边，再上色，最后挖洞（CUTS：洞里是灯光）。朝右，脚底 (0, 0)。
   五个小皮影人就是起义队伍里的另外五个：凯里、洛因、喜灵、霍纳、费尔，颜色照各人的衣服，手里各拿一样自己的东西。喜灵没有性别，写到时用名字。 */
import { shade } from "./hair.js?v=1798840097";

/* 两套颜色。red / green / black / gold 都是 [面, 亮, 暗]；lamp 灯光 [外, 里, 最亮]；bone 象牙色；bamboo 竹子；line 深边 */
const MINE = { id: "a", red: ["#c4382a", "#ee7648", "#86201c"], green: ["#2c7350", "#6cc07e", "#174630"], black: ["#33201d", "#6e4634", "#170d0d"], gold: ["#e2a23c", "#ffdc8c", "#8c5518"], lamp: ["#ffa63c", "#ffd684", "#fff5d6"], bone: "#f7dfae", bamboo: ["#c79648", "#f2d288", "#7a5220"], line: "#1c0f0f", rim: "#ffbb58", glow: "#ffb14a", cloth: "#fff1cf", eye: "#c8322a", hair: ["#2f2b3a", "#6a5c6c", "#1a1621"] };
/* 对手：灯换成冷白的月光，皮子是蓝黑的 */
const FOE = { id: "b", red: ["#31447f", "#6f92d8", "#1a2650"], green: ["#2e5f80", "#74b3cf", "#183a52"], black: ["#1b2340", "#445890", "#0b1022"], gold: ["#93a9cc", "#e2ecff", "#4c5f86"], lamp: ["#8fb6ff", "#cfe0ff", "#ffffff"], bone: "#d3e0f6", bamboo: ["#8496b8", "#d2def4", "#46557a"], line: "#080c1c", rim: "#a9c6ff", glow: "#9dbeff", cloth: "#e9f1ff", eye: "#4a78e6", hair: ["#23283f", "#5a6c9a", "#111527"] };
export const isFoe = (C) => !!C && C.cloak !== "#46506f"; /* 看披风颜色认是不是对手；改梅墨的 colors.cloak 时这里要一起改 */
export const palOf = (C) => (isFoe(C) ? FOE : MINE);

/* ---------- 画一次存成图 ---------- */
const pics = new Map();
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
const paths = new Map();
export const path = (d) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
export const fill = (g, c, d) => { g.fillStyle = c; g.fill(path(d)); };
export const line = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(path(d)); };
export const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
/* 一团光。a 多亮，sy 压扁多少 */
export function glow(g, col, x, y, r, a = 1, sy = 1) {
  if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * Math.min(1, a);
  g.drawImage(pic("glow" + col, 64, 64, 1, (c) => { const G = c.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, col); G.addColorStop(0.4, col + "77"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 64, 64); }), x - r, y - r * sy, r * 2, r * 2 * sy); g.globalAlpha = A;
}
/* 镂空的梅花：五个洞围着一个小洞 */
export function plum(g, c, x, y, r, a = 0) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 5; i++) { const q = a - Math.PI / 2 + i * Math.PI * 0.4, X = x + Math.cos(q) * r * 0.62, Y = y + Math.sin(q) * r * 0.62; g.moveTo(X + r * 0.36, Y); g.arc(X, Y, r * 0.36, 0, 7); } g.moveTo(x + r * 0.17, y); g.arc(x, y, r * 0.17, 0, 7); g.fill(); }

/* ---------- 皮影人 ----------
   SHAPES：[一块皮子的轮廓, 颜色]，颜色写 "red0" 这样的 = 上面那两套里的；写 "#…" 的是各人自己的颜色，对手那边往蓝里压。轮廓前面带 ~宽 的是一根线。
   CUTS：[洞的轮廓, 粗细（0 = 整块挖掉）]；PLUM：[x, y, 多大] */
const FIG = {
  /* 普攻一：小兵。弓着步，一杆长枪往前捅 */
  soldier: { box: [-26, -66, 82, 70], shapes: [["~2.6M-20 -25L40 -33", "bamboo0"], ["M39 -38L55 -35L40 -28.6L43 -33.4Z", "bone"], ["M37 -30Q34 -24 38 -20Q41 -24 42 -29Z", "red0"], ["M-4 -23L-15 -8L-23 -3.4L-23 0L-11 0L-4 -9L5 -19Z", "black0"], ["M0 -23L13 -13L11 -3L20 -1.6L20 0L5 0L5 -10L-5 -18Z", "black1"], ["M-8 -41L7 -41L12 -18L3 -21L-3 -15L-11 -19Z", "green0"], ["M-9.4 -29L10 -29L10.6 -24.6L-10 -24.6Z", "red0"], ["M2 -40Q9 -40 12 -34L17 -30L14 -26.4L7 -30L0 -34Z", "green1"], ["M-3 -48Q-2 -41 4 -40.6Q9.4 -41.4 10 -46L11.4 -47.6L9.6 -50Z", "bone"], ["M-5 -45Q-7 -55 2 -57Q10 -56.6 11.4 -50L4 -49L1 -43Z", "red0"], ["M1 -56.6Q0 -64 -9 -64.6Q-4 -61 -3.4 -55Z", "red1"]],
    cuts: [["M-6 -37L-1 -34L-6 -31M1 -37L-1 -34", 1.3], ["M-7 -21.4L-2 -19", 1.4], ["M-2 -52Q2 -54.6 6 -52.6", 1.2], ["M-13 -7L-8 -12M8 -12L8.6 -6", 1.2]], plum: [[3.6, -34.6, 2.8]], eye: "M5 -46.4L8.4 -47" },
  /* 普攻二：战马。四蹄腾空，背上搭着绿鞍 */
  horse: { box: [-50, -60, 98, 64], shapes: [["M-23 -29Q-36 -38 -48 -26Q-38 -29 -32 -21Q-27 -18 -22 -23Z", "black0"], ["M8 -19L21 -10L22 -1L27 1.4L18 1.6L15 -7L2 -13Z", "red2"], ["M-14 -19L-22 -9L-32 -4L-36 1L-28 0L-17 -5L-6 -14Z", "red2"], ["M-22 -29Q-12 -37 4 -34Q13 -36 19 -46L22 -55L26 -49Q35 -45 41 -35.6L37 -31L29 -34Q26 -25 19 -19Q8 -13 -6 -15.4Q-17 -13 -24 -20Z", "red0"], ["M13 -21L28 -17L40 -9L44 -10L42 -3.6L35 -4.4L25 -10L10 -13Z", "red0"], ["M-18 -23L-29 -14L-40 -12L-45 -7L-37 -6.6L-26 -8L-12 -14Z", "red0"], ["M22 -52Q9 -48 0 -34.6Q8 -36 13 -34Q15 -38 20 -39Q20 -43 24 -46Z", "black0"], ["M-10 -36L7 -35.4L9 -20L1 -17.4L-9 -19.4Z", "green0"], ["M-8 -39.6Q-2 -36 6 -39.6L7 -35L-10 -35.6Z", "gold0"]],
    cuts: [["M-7.4 -22.6L6.6 -23.2", 1.5], ["M-19 -26Q-15 -30 -12 -26Q-13 -22 -17 -22.6M14 -31Q18 -30 18 -26Q15 -23 12.6 -25.6", 1.4], ["M27 -47L30 -38L37 -37.4M30 -38L8 -36", 1.1], ["M-38 -10L-31 -11M28 -13.6L35 -9.4", 1.2]], plum: [[-0.6, -29, 4]], eye: "M28.6 -43.6L31.6 -42.6" },
  /* 普攻三：大将。背后四面靠旗，两根长翎子，一口大刀 */
  general: { box: [-44, -92, 112, 96], shapes: [["M-5 -46L-38 -42L-34 -54Z", "green0"], ["M-5 -48L-38 -60L-29 -68Z", "red0"], ["M-4 -50L-29 -76L-17 -80Z", "green0"], ["M-2 -52L-13 -86L0 -85Z", "red0"], ["~2.2M5 -62Q4 -84 -20 -89", "gold1"], ["~2.2M8 -62Q14 -86 38 -84", "gold1"], ["M-11 -16L-17 -4L-24 -2L-24 0L-9 0L-3 -13Z", "black0"], ["M4 -15L10 -4L9 0L25 0L25 -2L19 -5L15 -17Z", "black0"], ["~3M-22 -12L34 -43", "bamboo0"], ["M31 -46L30 -53L35 -51Q38 -64 51 -69Q58 -71 64 -76Q63 -58 56 -48Q50 -40 40 -38Z", "bone"], ["M32 -45L40 -37L36 -33L28 -41Z", "gold0"], ["M-11 -48L12 -48L18 -15L9 -19L3 -12L-5 -18L-15 -13Z", "red0"], ["M-12.6 -33L15 -33L16 -27L-13.4 -27Z", "black0"], ["M-14 -49L-4 -53L0 -46L-7 -39L-15 -42Z", "gold0"], ["M6 -48Q15 -49 18 -40L22 -35L18 -30L10 -34L3 -40Z", "green0"], ["M-1 -57Q0 -49 7 -48Q13 -49 14 -54L15.6 -56L13.6 -58.6Z", "bone"], ["M5 -51Q12 -49 14 -52Q17 -42 12 -33Q6 -38 4 -46Z", "black0"], ["M-4 -52Q-7 -63 3 -67Q13 -67 15.6 -58L6 -57.4L2 -51Z", "gold0"], ["M1 -66L4 -73L7 -66Z", "red1"]],
    cuts: [["M-32 -45.6L-14 -46.6M-31 -61L-14 -53.6M-22 -74.6L-10 -58M-7.6 -80L-3.6 -60", 1.5], ["M-7 -24Q-4 -21 -1 -24Q2 -21 5 -24Q8 -21 11 -24M-5 -42Q-2 -39 1 -42M-7 -37.6Q-4 -35 -1 -37.6Q1 -35 4 -37.6", 1.3], ["M-10 -47L-6 -43M0 -60Q5 -64 11 -61", 1.4], ["M39 -47Q42 -57 54 -65", 1.3], ["M-11 -30L13 -30", 1.4]], plum: [[1.4, -30, 0.1], [12, -39, 3]], eye: "M8 -55L12 -56" },
  /* 五个小皮影人 */
  kairi: { box: [-20, -58, 40, 60], shapes: [["M-7 -44Q-14 -36 -11 -19L-3 -22L0 -42Z", "#d8c08a"], ["M-6 -31L7 -31L11 -4L-10 -4Z", "#3d7a54"], ["M-6 -4L-6 0L0 0L-1 -4ZM3 -4L3 0L9 0L7 -4Z", "black0"], ["M-7 -31L8 -31L5 -24L-9 -22Z", "#24523a"], ["M-7 -37a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", "bone"], ["M-6 -38L-14 -43L-4 -41Z", "bone"], ["M-8 -38Q-9 -48 1 -48Q9 -47 9 -41L2 -43L-3 -36Z", "#d8c08a"], ["M-7 -46L-7 -55L-2 -50L1 -57L4 -50L9 -54L8.6 -45L0 -47Z", "gold1"], ["M9 -20Q20 -22 18 -38Q14 -27 7 -25Z", "bone"]], cuts: [["M0 -20L1 -8", 1.4], ["M-6 -10L8 -10", 1.4]], plum: [[1, -17, 3]], eye: "M4 -37L7 -37.4" },
  luoyin: { box: [-20, -58, 42, 60], shapes: [["M-9 -44Q-17 -44 -16 -37Q-12 -35 -7 -39Z", "#5a463c"], ["M-6 -31L7 -31L9 -4L-9 -4Z", "#f3e2bd"], ["M-6 -4L-6 0L0 0L-1 -4ZM3 -4L3 0L9 0L7 -4Z", "black0"], ["M-7 -31L-1 -31L-1 -10L-9 -9ZM3 -31L8 -31L9 -10L4 -10Z", "#a84a38"], ["M-7 -37a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", "bone"], ["M-8 -36Q-11 -49 2 -49Q10 -48 9.6 -40L4 -44L-2 -41L-3 -34Z", "#5a463c"], ["M2 -17Q0 -6 9 -5Q18 -6 16 -17L12 -20L6 -20Z", "gold0"], ["~2.8M10 -25L19 -43", "#c08a52"]], cuts: [["M7.4 -14.6h3.4v3.6h-3.4z", 1.2], ["M-6 -46L-3 -39", 1.4]], plum: [], eye: "M4 -37L7 -37.4" },
  xiling: { box: [-20, -58, 42, 60], shapes: [["M-7 -32L-14 -6L-4 -9L0 -30Z", "#7b5a7d"], ["M-6 -31L7 -31L10 -4L-9 -4Z", "#e0b850"], ["M-6 -4L-6 0L0 0L-1 -4ZM3 -4L3 0L9 0L7 -4Z", "#a3642c"], ["M-9 -31L9 -32L10 -22L4 -25L-1 -20L-10 -21Z", "#4f8a80"], ["M-9 -31L-2 -31L-3 -21L-10 -21Z", "#c0563f"], ["M-7 -37a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", "bone"], ["M-10 -34a5 5 0 1 1 -2 -8a5.4 5.4 0 0 1 4 -8a6 6 0 0 1 9 -2a5 5 0 0 1 8 5a4 4 0 0 1 0 6L4 -43L-2 -41L-4 -34Z", "#f7f1e2"], ["~2.6M14 0L14 -40Q14 -50 20 -47", "#a8703c"]], cuts: [["M-7 -26L-4.6 -26M4 -28L7 -28M-1 -14L6 -14M-2 -9L7 -9", 1.4]], plum: [], eye: "M2.4 -36.4Q4.4 -39 6.6 -36.6" },
  huona: { box: [-24, -62, 46, 64], shapes: [["~2.2M-5 -12L-14 -58", "#8a6440"], ["M-14 -59L-24 -55L-22 -36L-10 -39Z", "#efe2c4"], ["M-7 -31L8 -31L11 -4L-10 -4Z", "#3f668f"], ["M-6 -4L-6 0L0 0L-1 -4ZM3 -4L3 0L9 0L7 -4Z", "black0"], ["M-7 -20L10 -20L10.4 -16L-8 -16Z", "black0"], ["M-10 -31L-2 -33L0 -26L-9 -24Z", "#aeb8c6"], ["M-7 -37a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", "bone"], ["M-8 -38Q-11 -44 -14 -45Q-9 -47 -7 -50Q-2 -53 3 -50L9 -51L8 -43L2 -44L-4 -41Z", "#b84a2a"], ["M10 -16Q15 -28 21 -42L17 -39Q10 -28 7 -18Z", "bone"]], cuts: [["M-21 -51L-13 -53.4M-20.4 -46.6L-12.4 -49M-19.8 -42L-11.8 -44.6", 2], ["M4 -28L5 -22M5 -13L6 -7", 1.3]], plum: [], eye: "M4 -37L7 -37.4", cut: "red0" },
  feier: { box: [-20, -58, 42, 60], shapes: [["M-8 -38Q-15 -36 -13 -28L-9 -29L-5 -36Z", "#e8e2d4"], ["M-6 -31L7 -31L10 -4L-9 -4Z", "#46587e"], ["M-6 -4L-6 0L0 0L-1 -4ZM3 -4L3 0L9 0L7 -4Z", "black0"], ["M-9 -31L9 -32L11 -21L1 -25L-9 -19Z", "#2f3c5c"], ["M-7 -37a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", "bone"], ["M-8 -35Q-11 -47 0 -46Q6 -46 6 -43L-1 -41L-4 -33Z", "#e8e2d4"], ["~1.8M3.4 -40.4Q8 -41 9.6 -36", "#e8e2d4"], ["~1.8M9 -25L15 -31L15 -27", "#8a6440"], ["M11 -27L19 -27L20 -14L10 -14Z", "gold0"]], cuts: [["M13 -24.6h4.6l0.6 8h-5.8z", 0], ["M-2 -16L6 -16M-3 -10L7 -10", 1.4]], plum: [], eye: "M4 -36.6L7 -36.6", lamp: [15, -20, 9] },
  /* 天赋「越写越厚」能记八页：第六个是梅墨自己，后面两个是道具 */
  meimo: { box: [-20, -60, 42, 62], shapes: [["M-12 -46a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z", "hair0"], ["M-14 -30L-7 -31L-6 -14L-13 -13Z", "gold2"], ["M-6 -31L7 -31L11 -4L-10 -4Z", "red0"], ["M-6 -4L-6 0L0 0L-1 -4ZM3 -4L3 0L9 0L7 -4Z", "black0"], ["M-8.6 -11L10 -11L11 -4L-10 -4Z", "green0"], ["M-7 -37a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z", "bone"], ["M-8 -30Q-10 -48 1 -48Q9 -48 9.6 -41L-3 -38L-4 -31Z", "hair0"], ["~2M-15 -52L0 -45", "bamboo1"], ["M2 -30L13 -25L12 -19L3 -22Z", "green1"]], cuts: [["M-5 -20L8 -20", 1.6]], plum: [[1, -15.6, 2.8]], eye: "M4 -37L7 -37.4" },
  lamp: { box: [-20, -58, 42, 60], shapes: [["~2.4M0 0L0 -20", "bamboo0"], ["M-9 -20L9 -20L12 -34L9 -46L-9 -46L-12 -34Z", "red0"], ["M-10 -48h20v4h-20zM-10 -22h20v4h-20z", "black0"]], cuts: [["M-5 -41L5 -41L7 -34L5 -26L-5 -26L-7 -34Z", 0]], plum: [], eye: "", lamp: [0, -34, 13] }
};
export const CREW = ["kairi", "luoyin", "xiling", "huona", "feier", "meimo", "lamp", "lamp"]; /* 第几页是谁 */
const colorOf = (P, c) => { if (c === "bone") return P.bone; if (c[0] !== "#") return P[c.slice(0, -1)][+c.slice(-1)]; return P.id === "a" ? shade(c, "#e08a34", 0.1) : shade(c, "#22408c", 0.5); };
/* 画一个。flat：幕布上的影子，不要外面那圈灯光 */
function paint(g, P, F, flat) {
  const each = (f) => { for (const [d, c] of F.shapes) { const m = d[0] === "~" && d.match(/^~([\d.]+)(M.*)$/); f(m ? m[2] : d, c, m ? +m[1] : 0); } };
  g.lineCap = g.lineJoin = "round";
  if (!flat) each((d, c, w) => line(g, P.rim, w + 4.2, d)); each((d, c, w) => line(g, P.line, w + 2.4, d)); each((d, c, w) => { const q = colorOf(P, c); line(g, P.line, w ? w + 1.6 : 1.7, d); if (w) line(g, q, w, d); else fill(g, q, d); });
  const hole = F.cut ? colorOf(P, F.cut) : P.lamp[1]; for (const [d, w] of F.cuts) w ? line(g, hole, w, d) : fill(g, P.lamp[2], d); for (const [x, y, r] of F.plum) if (r > 1) plum(g, P.lamp[1], x, y, r); if (F.eye) line(g, P.line, 1.3, F.eye);
}
const PAD = 4;
/* 放在 (x, y)（脚底），s 多大，sx 左右翻 / 压扁（纸片转身），rot 歪多少，up：绕着多高的地方歪 */
export function puppet(g, P, id, x, y, s, { sx = 1, rot = 0, a = 1, flat = false, up = 0 } = {}) {
  if (a <= 0.01 || Math.abs(sx) < 0.03) return; const F = FIG[id], [bx, by, w, h] = F.box, c = pic("pup" + id + P.id + (flat ? "f" : ""), w + PAD * 2, h + PAD * 2, 4, (q) => { q.translate(PAD - bx, PAD - by); paint(q, P, F, flat); });
  const A = g.globalAlpha; g.save(); g.globalAlpha = A * Math.min(1, a); g.translate(x, y - up * s); if (rot) g.rotate(rot); g.scale(s * sx, s); g.translate(0, up); g.drawImage(c, bx - PAD, by - PAD, w + PAD * 2, h + PAD * 2); if (F.lamp && !flat) glow(g, P.lamp[1], F.lamp[0], F.lamp[1], F.lamp[2], 0.6); g.restore();
}
export const warmPuppets = (P) => { for (const id of ["soldier", "horse", "general", "kairi", "luoyin", "xiling", "huona", "feier"]) puppet({ save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, drawImage() {}, globalAlpha: 1 }, P, id, 0, 0, 1); };
