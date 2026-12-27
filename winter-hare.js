/* 冬天的皮肤「雪兔」（闲材，2026-12-28）。代号 hare，登记名 xiancai-hare。骨架、动作、判定都不动，只换样子和特效。
   她会钻地，兔子也会：白绒兔耳斗篷，两把胡萝卜短刀，腰上一盏小兔子灯；敌人头上的蜡烛换成兔子灯。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 winter-hare-fx.js。 */
import { addLooks, tone, fill, line, dot, shaded, strand, cape, skirt, face, girlFace, SHADE } from "./rig-looks.js?v=1798404094";
import { drawLamp, hareEar } from "./winter-hare-fx.js?v=1798404094";
import { HOOD, wisps, shade } from "./hair.js?v=1798404094";

const TAU = Math.PI * 2, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const path = (() => { const m = new Map(); return (d) => { let p = m.get(d); if (!p) m.set(d, p = new Path2D(d)); return p; }; })();
const FUR = "#fdfcff", FURD = "#c9d4ea", SNOW = "#eef4ff", PLUM = "#6b4a80", PLUMD = "#4b3260", PINK = "#f3a9b4", CARROT = "#f4842c", LEAF = "#4f9a4a";
const along = (at, n) => Array.from({ length: n }, (_, i) => at(i / (n - 1)));
/* 一条毛边：一团一团挨着，下面垫一层偏蓝的影子 */
function fur(g, pts, r) { for (const [c, d, k] of [[FURD, 1.1, 1.08], [FUR, 0, 1]]) for (const [x, y] of pts) dot(g, c, x, y + d, r * k); }

/* 胡萝卜：头朝 +y，从 y0（粗的一头）到 y1（尖） */
function carrot(g, y0, y1, w, far) {
  const L = y1 - y0, c = far ? "#c9661f" : CARROT, d = `M${-w} ${y0 + 1.6}Q${-w * 1.12} ${y0 + L * 0.2} ${-w * 0.82} ${y0 + L * 0.42}Q${-w * 0.46} ${y0 + L * 0.8} 0 ${y1}Q${w * 0.52} ${y0 + L * 0.78} ${w * 0.86} ${y0 + L * 0.42}Q${w * 1.14} ${y0 + L * 0.2} ${w} ${y0 + 1.6}Q0 ${y0 - 2.6} ${-w} ${y0 + 1.6}Z`;
  g.strokeStyle = far ? "#7a3410" : "#a8480f"; g.lineWidth = 1.7; g.stroke(path(d)); fill(g, c, d); fill(g, far ? "#e08436" : "#ffb063", `M${-w * 0.6} ${y0 + 2.4}Q${-w * 0.7} ${y0 + L * 0.24} ${-w * 0.42} ${y0 + L * 0.5}Q${-w * 0.2} ${y0 + L * 0.3} ${-w * 0.16} ${y0 + 2}Z`);
  line(g, far ? "#8f420f" : "#c9611a", 1.2, `M${w * 0.95} ${y0 + L * 0.2}L${w * 0.2} ${y0 + L * 0.23}M${-w * 0.86} ${y0 + L * 0.38}L${-w * 0.1} ${y0 + L * 0.4}M${w * 0.66} ${y0 + L * 0.55}L${w * 0.08} ${y0 + L * 0.57}`);
}
/* 胡萝卜缨子：握在手里的把，手后面散开三片叶子 */
function greens(g, y, far) {
  const c = far ? "#35693a" : LEAF, h = far ? "#4f8a4a" : "#8fce6d"; line(g, tone(c, -0.3), 5, `M0 ${y + 9}L0 ${y}`); line(g, c, 3.4, `M0 ${y + 9}L0 ${y}`);
  for (const [a, l] of [[-0.72, 9.5], [0.72, 9.5], [0, 12]]) { g.save(); g.translate(0, y + 1); g.rotate(a); fill(g, a ? c : h, `M0 0Q-3.6 ${-l * 0.3} -2.6 ${-l * 0.6}Q-3 ${-l * 0.8} 0 ${-l}Q3 ${-l * 0.8} 2.6 ${-l * 0.6}Q3.6 ${-l * 0.3} 0 0Z`); g.restore(); }
}
addLooks({
  "xiancai-hare": { thin: true, under: true, th: "hare", hand: FUR, /* 白绒兔耳斗篷，紫棉袄系橙腰带，白毛靴子、白手套；腰上一盏兔子灯 */
    leg: ["#4a3b58", 5.2, "#e6e4f2", FUR], arm: () => ({ col: PLUM, w: 5.8, cuff: FUR }),
    back(g, C, A) {
      cape(g, A, "#a9b9da", 34, 28, { x0: -11, x1: 5, folds: null, add: 0.06 }); cape(g, A, SNOW, 32, 25, { x0: -11, x1: 4, folds: [0.34, 0.66], trim: [FURD, 6], hem: "wave", n: 5 }); cape(g, A, "rgba(0,0,0,0)", 32, 25, { x0: -11, x1: 4, folds: null, trim: [FUR, 4.4], hem: "wave", n: 5 });
      strand(g, A, tone(C.glow, -0.2), A.T(-7.6, -36), A.P.cloak + 0.2, 17, 4.2, 3.2, { wave: 0.24, ph: 0.6 }); /* 腰带飘在后面的一头 */
    },
    skirt(g, C, A) {
      skirt(g, A, "#d9d3ec", { len: 14, out: 4.4, x0: -8.8, x1: 10.2, hem: "wave", n: 5 }); const S = skirt(g, A, PLUM, { len: 11, out: 4.4, x0: -8.8, x1: 10.2 }); for (const t of [0.36, 0.6, 0.82]) S.fold(t, PLUMD, 1.2, 0.15, 0.86); fur(g, along((t) => S.at(t, 0.98), 9), 2.5);
      const p = A.T(-9.4, -31), sw = Math.sin(A.an * (2.4 + A.run * 7)) * (0.12 + 0.3 * A.run) + A.run * 0.5 - A.P.lean * 0.4, q = [p[0] - Math.sin(sw) * 8.6, p[1] + Math.cos(sw) * 8.6]; /* 腰上挂着的兔子灯 */
      g.strokeStyle = "#8a5a2a"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); drawLamp(g, q[0], q[1] + 3, 4.9, sw);
    },
    torso(g, C) {
      shaded(g, PLUM, "M-9.4 -27Q-7.4 -37 -8.6 -56L9.4 -56Q9 -37.6 10.8 -27Z"); line(g, PLUMD, 1, "M-8 -52L9 -44M-8.2 -45L9.4 -37M9.2 -53L-7.4 -43.6M9.4 -45.4L-7.6 -36.4"); /* 棉袄上绗的线 */
      line(g, "#f7e6d2", 2.2, "M5.6 -56L5.2 -38"); for (const y of [-49.4, -43.6]) { line(g, C.glow, 1.7, `M1.6 ${y}L9 ${y}`); dot(g, "#fff0d2", 5.4, y, 1.4); } /* 盘扣 */
      fill(g, tone(C.glow, -0.12), "M-8.2 -38.8L9.2 -38.8L10.2 -32L-9 -32Z"); line(g, "#ffd3a4", 1.2, "M-8.4 -36.6L9.4 -36.6");
    },
    head(g, C, A) {
      const ha = A.P.hairA - PI / 2, vy = A.s.vy || 0, up = A.s.st === "jump" && vy > 0 ? 0.5 : 0, w = Math.sin(A.an * (2.2 + A.run * 9)) * (0.05 + 0.1 * A.run), tw = Math.max(0, Math.sin(A.an * 1.7) - 0.93) * 5 * (1 - A.run), sweep = clamp((ha - 0.7) * 0.62, -0.1, 0.85); /* 耳朵：跑起来往后倒，往下落时竖起来，站着时偶尔抖一下 */
      hareEar(g, 3, -85.6, -PI / 2 + 0.16 - sweep * 0.7 - w * 0.8, (2.3 + w * 2) * (1 - up) * (1 - 0.75 * A.run) - 0.5 * A.run, 27, 8.8, null, true, 0.42); /* 远的那只：耳尖往前折下来 */
      fill(g, "#c3d0e8", "M13.4 -79Q9.6 -89.4 -1.4 -90Q-13.6 -89.6 -17.8 -78Q-20.4 -66 -15.4 -56Q-12.4 -51.4 -7 -50L4 -52L6 -60Z"); fill(g, FUR, "M13 -79.6Q9 -88.6 -1.4 -89.2Q-12.8 -88.8 -16.6 -78Q-18 -70 -16 -62Q-11 -78 2 -80Z"); fill(g, SNOW, "M-16.2 -76Q-18.6 -65 -14 -56.6Q-10 -52 -5 -51L-3 -56Q-10.4 -60 -11 -70Q-11.2 -76 -8 -81Z"); fill(g, shade(PLUM, "#120c1e", 0.5), HOOD.inner);
      face(g, C); g.fillStyle = "rgba(236,104,104,0.42)"; g.beginPath(); g.ellipse(4.8, -62, 3, 1.8, 0, 0, TAU); g.fill(); girlFace(g, A, C);
      const hair = C.hair, dk = shade(hair, "#120c1e", 0.32), lt = shade(hair, "#a58ad0", 0.4); fill(g, dk, HOOD.lockB); fill(g, hair, HOOD.lock); fill(g, hair, HOOD.bangs); wisps(g, lt, 1.2, HOOD.shine); wisps(g, dk, 1, "M1.8 -73.2Q1.4 -76 0.2 -77.8M6.6 -73Q6.2 -75.8 5 -77.8");
      fur(g, [[14.2, -76.4], [12, -80], [8.6, -82.8], [4.4, -83.8], [0.2, -82.8], [-3.6, -80], [-6.2, -76], [-7.4, -71.4], [-7.6, -66.6], [-6.8, -62], [-4.8, -57.8], [-2, -54.4]], 2.9); /* 帽檐一圈毛 */
      hareEar(g, -5.4, -86.4, -PI / 2 - 0.34 - sweep - w - tw * 0.1, -0.36 - sweep * 0.5 + up * 0.5 - w * 1.5, 27, 9, PINK); /* 近的这只：竖着，往后弯一点 */
    },
    over(g, C) {
      fill(g, SNOW, "M-12.8 -45Q-13.4 -59.4 1 -58.6Q14 -59.2 13.4 -46.4L7 -48.4L2 -43.6L-3.8 -47.4Z"); fill(g, "rgba(120,140,190,0.28)", "M-12.8 -45Q-13.4 -59.4 1 -58.6Q-5 -55 -5 -47.2L-3.8 -47.4Z"); fur(g, [[-12, -45.6], [-8, -46.6], [-3.8, -47.2], [-0.8, -45], [2, -43.8], [4.8, -46], [7.6, -48], [10.4, -47.2], [13, -46.4]], 2.3);
      fur(g, [[-8, -56.4], [-4, -54.6], [0, -53.6], [4, -53.6], [8, -54.6], [11.6, -56.6]], 3); const o = C.glow, d = tone(o, -0.28); /* 领口一圈毛，系一个橙色蝴蝶结 */
      fill(g, d, "M6 -50.6L3 -42.4L6 -43.6L7 -50ZM7.6 -50.6L11.6 -43.4L8.6 -43.8L6.6 -50Z"); fill(g, o, "M6.6 -51.6Q0.6 -56.6 -0.2 -52.4Q0.2 -48 6.6 -50.4ZM6.8 -51.6Q12.6 -56.4 13.6 -52.2Q13 -48 6.8 -50.4Z"); dot(g, "#ffe2bd", 6.7, -51, 1.9);
    },
    weapon(g, C, tip, pose, an) { const hot = g.shadowBlur > 8; g.shadowBlur = 0; carrot(g, 20, tip + 1, 4.9); greens(g, 10.6); if (hot) for (let i = 0; i < 5; i++) { const k = (an * 2.2 + i * 0.2) % 1; dot(g, i % 2 ? "#fff0b8" : "#ff8a3c", Math.sin(i * 2.4 + an * 9) * 7 * k, tip + 1 + 9 * k, 2.3 * (1 - k)); } }, /* 大招攒满：尖上滋滋冒火星 */
    off(g, C, A, h, a, k) { g.save(); g.translate(h[0], h[1]); g.rotate(a + 2.6 - PI / 2); if (k !== 1) g.scale(1, k); carrot(g, 3, 25, 4.3, true); greens(g, -6.4, true); g.restore(); } }
});
