/* 冬天的皮肤（2026-12-28，站长：「先搞皮肤比较不错」）。骨架、动作、判定都不动，只换样子；画法和 rig-looks.js 一样，坐标见那边最上面。
   登记的名字是「角色id-winter」，皮肤代号 winter（skins.js 的 SKIN_INFO）。糖拐杖、铃铛画在 xiling.js（th = "winter"），手里的、插在地上的、丢出去的都跟着换。 */
import { addLooks, tone, fill, line, dot, seg, shaded, cloth, strand, skirt, face, SHADE } from "./rig-looks.js?v=1798401967";
import { caneShape } from "./xiling.js?v=1798401967";
import { driftFx } from "./winter-fx.js?v=1798401967";
import { ballOf } from "./classic.js?v=1798401967";

const path = (() => { const m = new Map(); return (d) => { let p = m.get(d); if (!p) m.set(d, p = new Path2D(d)); return p; }; })();
/* 百衲衣还是百衲衣，布换成冬天的颜色：红、松绿、米白、雪蓝 */
const RAGW = ["#b8393b", "#f3e6cd", "#3f7a5c", "#d9a441", "#7fb0cc", "#8f2b38", "#e8d3b0", "#2f5f52"];
function rags(g, x, y, w, h, z) {
  const X = (r, c) => x + c * z + (r % 2) * z * 0.5; for (let r = 0; r * z < h; r++) for (let c = -1; c * z < w; c++) { g.fillStyle = RAGW[(r * 3 + c * 2 + 16 + (r % 3)) % 8]; g.fillRect(X(r, c), y + r * z, z + 0.4, z + 0.4); }
  g.strokeStyle = "rgba(255,248,232,0.9)"; g.lineWidth = 0.9; g.setLineDash([2, 1.8]); g.beginPath(); for (let r = 0; r * z < h; r++) { g.moveTo(x, y + r * z); g.lineTo(x + w, y + r * z); for (let c = 0; c * z < w; c++) { g.moveTo(X(r, c), y + r * z); g.lineTo(X(r, c), y + r * z + z); } } g.stroke(); g.setLineDash([]);
}
const FUR = "#fff8ec", FURD = "#ddd0c4";
/* 一条毛边：一团一团挨着，下面垫一层暗的 */
function fur(g, pts, r) { for (const [c, d, k] of [[FURD, 1.1, 1.08], [FUR, 0, 1]]) for (const [x, y] of pts) dot(g, c, x, y + d, r * k); }
const along = (at, n) => Array.from({ length: n }, (_, i) => at(i / (n - 1)));
/* 一片冬青：两片叶子三颗果 */
function holly(g, x, y, k = 1) { g.save(); g.translate(x, y); g.scale(k, k); for (const a of [-2.5, -0.5]) { g.save(); g.rotate(a); g.fillStyle = "#2f7a4c"; g.fill(path("M0 0Q1.6 -3.4 3.4 -2Q4.6 -4 6.2 -1.9Q7.8 -2 8.8 0Q7.8 2 6.2 1.9Q4.6 4 3.4 2Q1.6 3.4 0 0Z")); line(g, "#8fd09a", 0.7, "M1 0L7.6 0"); g.restore(); } for (const [a, b] of [[-1.5, 0.6], [1.6, 0.7], [0.1, -1.7]]) { dot(g, "#d3332f", a, b, 1.75); dot(g, "#ffd2c4", a - 0.5, b - 0.6, 0.55); } g.restore(); }

addLooks({
  "xiling-winter": { under: true, th: "winter", hand: "#3f7a5c", /* 毛线帽、毛领红短袄、冬天配色的百衲披肩、松绿的连指手套 */
    leg: ["#4b3a3a", 5.6, "#8a5a36", FUR], arm: () => ({ col: "#c23f3f", w: 6.4, cuff: FUR }),
    back(g, C, A) {
      driftFx(g, A.an, A.run); const an = A.P.cloak + A.P.lean * 0.5, a = A.T(-11, -55), b = A.T(5, -55); cloth(g, A, RAGW[5], a, b, an, 38, 24, { hem: "wave", n: 5, wave: 0.07, trim: [FURD, 4.4] }); g.save(); cloth(g, A, RAGW[0], a, b, an, 37, 23, { hem: "wave", n: 5, wave: 0.07 }); g.clip(); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.translate(m[0], m[1]); g.rotate(an - Math.PI / 2); rags(g, -26, -3, 52, 52, 8.8); g.restore(); cloth(g, A, "rgba(0,0,0,0)", a, b, an, 37, 23, { hem: "wave", n: 5, wave: 0.07, trim: [FUR, 3.2], folds: [0.4, 0.72] });
      for (const [x, y, r] of [[-8.6, -61, 6], [-12, -66.4, 5.6], [-6, -57.6, 4.6]]) { const p = A.H(x, y); dot(g, tone(C.hair, -0.16), p[0], p[1], r); }
      strand(g, A, "#8f2b38", A.T(-6, -52), an + 0.24, 21, 5.4, 6, { wave: 0.2, ph: 0.7 }); /* 围巾甩在身后的那一头 */
    },
    skirt(g, C, A) { const S = skirt(g, A, "#c23f3f", { len: 13, out: 3.4, x0: -10.4, x1: 11.4 }); S.fold(0.42, "#8f2b38", 1.4, 0.2, 0.9); S.fold(0.7, "#8f2b38", 1.4, 0.2, 0.9); fur(g, along((t) => S.at(t, 0.98), 9), 2.9); },
    torso(g) { shaded(g, "#c23f3f", "M-10.4 -28L-9.4 -56L10.4 -56L11.6 -28Z"); fur(g, along((t) => [4.4 + 0.8 * t, -51 + 12 * t], 5), 2.2); fill(g, "#5b3a26", "M-11 -36.4h23.4v5.2h-23.4z"); fill(g, "#e8c05a", "M2.4 -37.6h6.4v7.4h-6.4z"); fill(g, "#5b3a26", "M4.2 -35.8h2.8v3.8h-2.8z"); },
    head(g, C, A) {
      face(g, C); g.fillStyle = "rgba(236,104,84,0.5)"; g.beginPath(); g.ellipse(2.2, -63.4, 3, 1.9, 0, 0, 7); g.fill(); dot(g, "rgba(236,104,84,0.35)", 12.6, -64.6, 1.5); /* 冻红的脸 */
      line(g, "#4a2c1a", 1.8, "M5.4 -66.4Q8 -70.4 10.4 -66.4"); line(g, "#5a3a22", 1.4, "M6 -60.8Q8.8 -57.8 11.6 -61.4");
      for (const [x, y, r] of [[-10, -68.6, 4.8], [-7.6, -62.8, 3.6], [-4.6, -72, 4.4], [1, -74, 3.8], [6.4, -74.2, 3.4], [11, -73, 3]]) dot(g, C.hair, x, y, r); line(g, tone(C.hair, -0.2), 1.1, "M-11.6 -66Q-8.6 -64.4 -8 -67.4M-1 -72Q1.6 -70.8 2.4 -73M7.4 -72.6Q9 -71.6 10 -73");
      /* 毛线帽：帽尖软软地往后倒，跑起来往后甩 */
      const w = Math.sin(A.an * (3 + A.run * 6)) * (1 + A.run * 1.6), tx = -17 - A.run * 3, ty = -83 + w + A.run * -3, H = `M-12.6 -75Q-12.4 -91.6 2 -92.4Q14.4 -91.6 14.2 -75Z`, tip = `M-9 -86Q-6 -94 3 -92.6Q-8 -92.4 ${tx} ${ty}Q${tx + 3} ${ty - 6} -9 -86Z`;
      fill(g, "#c23f3f", H); g.fillStyle = "#a8333a"; g.fill(new Path2D(`M4 -92.4Q-10 -97 ${tx - 1} ${ty - 2}L${tx + 4} ${ty + 3}Q-13 -87 -9.6 -82Z`)); g.save(); g.clip(path(H)); g.fillStyle = SHADE; g.fillRect(-14, -94, 7, 20); g.strokeStyle = "rgba(255,248,232,0.95)"; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 8; i++) g[i ? "lineTo" : "moveTo"](-13 + i * 4, i % 2 ? -87 : -83.4); g.stroke(); g.restore();
      dot(g, FURD, tx, ty + 0.8, 4.9); dot(g, FUR, tx, ty, 4.6); dot(g, "#ffffff", tx - 1.2, ty - 1.4, 1.8);
      fur(g, along((t) => [-12.4 + 26.6 * t, -75.4 - 2.2 * Math.sin(Math.PI * t)], 9), 3.3); holly(g, 8.4, -79.4, 0.86);
    },
    over(g) {
      const d = "M-14 -43Q-15 -58.6 -2 -59L9 -59Q16 -57.4 15 -45L8 -40.4L1.4 -44.6L-5.6 -38.6Z"; fill(g, RAGW[0], d); g.save(); g.clip(path(d)); rags(g, -16, -60, 33, 23, 7.8); g.fillStyle = SHADE; g.fillRect(-16, -60, 8, 24); g.restore(); line(g, FURD, 3.8, "M-14 -42.6L-5.6 -38.2L1.4 -44.2L8 -40L15 -44.6"); line(g, FUR, 2.7, "M-14 -43L-5.6 -38.6L1.4 -44.6L8 -40.4L15 -45");
      shaded(g, "#d8584c", "M-9.6 -59.4Q1 -53.4 13 -58.6L13.4 -53Q2 -47.6 -10 -53.6Z", -4); line(g, "#f6e2c4", 1.5, "M-4 -57L-4.6 -51.4M2.4 -55.8L2.2 -50.2M8.4 -56.8L9 -51.4"); /* 围巾 */
      dot(g, "#8a5a14", 6.4, -47.6, 3.5); dot(g, "#ffcf4d", 6.4, -48, 3.2); dot(g, "#fff3bf", 5.4, -49.2, 1); line(g, "#8a5a14", 1, "M4 -47.2h4.8M6.4 -47.2v2"); } ,
    weapon: (g, C, L, q, an) => { g.shadowBlur = 0; caneShape(g, L, ballOf(q), an, false, "winter"); } }
});
