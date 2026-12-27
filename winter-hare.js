/* 冬天的皮肤「雪兔」（闲材，2026-12-28）。代号 hare，登记名 xiancai-hare。骨架、动作、判定都不动，只换样子和特效。
   她会钻地，兔子也会：一件连帽白绒大衣，兔耳朵长在帽子上，两把胡萝卜短刀，腰上一盏小兔子灯；敌人头上的蜡烛换成兔子灯。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 winter-hare-fx.js。 */
import { addLooks, tone, fill, line, dot, shaded, strand, skirt, face, girlFace } from "./rig-looks.js?v=1798408775";
import { drawLamp, hareEar } from "./winter-hare-fx.js?v=1798408775";
import { tintOf } from "./skins.js?v=1798408775";
import { HOOD, wisps, shade } from "./hair.js?v=1798408775";

const TAU = Math.PI * 2, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const path = (() => { const m = new Map(); return (d) => { let p = m.get(d); if (!p) m.set(d, p = new Path2D(d)); return p; }; })();
const FUR = "#fdfcff", FURD = "#c9d4ea", SNOW = "#eef4ff", CARROT = "#f4842c", LEAF = "#4f9a4a";
const along = (at, n) => Array.from({ length: n }, (_, i) => at(i / (n - 1)));
/* 一条毛边：一团一团挨着，下面垫一层偏蓝的影子 */
function fur(g, pts, r) { for (const [c, d, k] of [[COAT.furd || FURD, 1.1, 1.08], [FUR, 0, 1]]) for (const [x, y] of pts) dot(g, c, x, y + d, r * k); }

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
/* 三个颜色（SKIN_INFO.hare.tints）。大衣：布 coat、褶子 dk、缝线 ln、背光的一边 sh；帽子 hood：边、面、暗处、里子；围巾两种颜色；扣子；裤子、靴子 */
const PALS = {
  white: { coat: "#eef3fd", dk: "#c3d0e8", ln: "#a3b4d6", sh: "rgba(96,124,186,0.3)", hood: ["#c3d0e8", FUR, SNOW, "#6d7ba6"], scarf: "#e8643c", scarf2: "#ffd9b0", tog: "#a8683c", dim: "#5870ac" },
  blue: { coat: "#a8cbf0", dk: "#83a9d6", ln: "#658dbf", sh: "rgba(44,84,156,0.28)", hood: ["#7ea4d4", "#b8d6f6", "#a2c6ec", "#4d6fa3"], scarf: "#f0703e", scarf2: "#ffe2bd", tog: "#8a5232", dim: "#2f5590" },
  orange: { coat: "#f8b877", dk: "#dc9350", ln: "#c57a3a", sh: "rgba(170,76,26,0.26)", hood: ["#d98440", "#fbc185", "#f4ae6c", "#a85c2c"], scarf: "#5c9e52", scarf2: "#dff0b8", tog: "#7c4526", dim: "#a04c1c", furd: "#e6cdb8" } };
let COAT = PALS.white, hue = "white"; /* 每画一个人，最先叫的是 arm：在那里换成这个人的颜色 */
const pick = (ch) => { hue = tintOf(ch, "hare"); COAT = PALS[hue]; };
addLooks({
  "xiancai-hare": { thin: true, th: "hare", hand: FUR, /* 一件连帽的白绒大衣，兔耳朵就长在帽子上：从头到下摆是同一件，牛角扣，围一条围巾 */
    leg: ["#7f6a8e", 5.2, "#c08a5e", FUR], arm(C, ch) { pick(ch); return { col: COAT.coat, w: 6.4, cuff: FUR, cool: COAT.dim }; },
    back(g, C, A) { const p = COAT, n = A.T(-6, -54), a = A.P.cloak + A.P.lean * 0.5; for (const [d, l, c, ph] of [[0.34, 27, tone(p.scarf, -0.24), 0.9], [0.06, 32, p.scarf, 0]]) { strand(g, A, c, n, a + d, l, 5.6, 7, { wave: 0.2, ph }); strand(g, A, p.scarf2, [n[0] + Math.cos(a + d) * (l - 6.5), n[1] + Math.sin(a + d) * (l - 6.5)], a + d + 0.05, 2.4, 7, 7, { wave: 0.02, ph }); } }, /* 围巾甩在身后的两头 */
    skirt(g, C, A) {
      const p = COAT, S = skirt(g, A, p.coat, { len: 15, out: 5, top: -36, x0: -10.6, x1: 11.4, shade: false }); { const L = [0, 0.25, 0.5, 0.75, 1], P = [...L.map((k) => S.at(0, k)), ...L.map((k) => S.at(0.16 + 0.16 * (1 - k), 1 - k))]; g.fillStyle = p.sh; g.beginPath(); P.forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1])); g.fill(); } S.fold(0.36, p.dk, 1.3, 0.55, 0.88);
      { const a = S.at(0.42, 0.2), b = S.at(0.65, 0.2), c = S.at(0.65, 0.56), d = S.at(0.43, 0.56), m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + 1.6]; g.strokeStyle = p.ln; g.lineWidth = 1.2; g.beginPath(); g.moveTo(...a); g.lineTo(...d); g.quadraticCurveTo(...m, ...c); g.lineTo(...b); g.stroke(); g.strokeStyle = FUR; g.lineWidth = 3; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.strokeStyle = p.ln; g.lineWidth = 0.9; g.beginPath(); g.moveTo(a[0], a[1] + 1.9); g.lineTo(b[0], b[1] + 1.9); g.stroke(); } /* 口袋，袋口一道毛 */ S.fold(0.74, p.ln, 1.3, 0, 0.9); fur(g, along((t) => S.at(t, 0.97), 10), 3);
      const o = A.T(-9.4, -33), sw = Math.sin(A.an * (2.4 + A.run * 7)) * (0.12 + 0.3 * A.run) + A.run * 0.5 - A.P.lean * 0.4, q = [o[0] - Math.sin(sw) * 8.6, o[1] + Math.cos(sw) * 8.6]; /* 腰边挂着的兔子灯 */
      g.strokeStyle = "#8a5a2a"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(q[0], q[1]); g.stroke(); drawLamp(g, q[0], q[1] + 3, 4.9, sw);
    },
    torso(g) {
      const p = COAT; fill(g, p.coat, "M-10.6 -34.6L-9 -56L9.8 -56L11.4 -34.6Q0 -32.4 -10.6 -34.6Z"); fill(g, p.sh, "M-10.6 -35.6L-9 -56L-3 -56Q-5.6 -44 -6.6 -35.6Z"); line(g, p.ln, 1.3, "M6 -56Q6.4 -44 5.8 -35.4");
      for (const y of [-46, -38.4]) { line(g, p.tog, 1.1, `M1.8 ${y}L10 ${y}`); line(g, tone(p.tog, -0.3), 3.6, `M4 ${y + 0.5}L8.2 ${y - 0.5}`); line(g, p.tog, 2.4, `M4 ${y + 0.4}L8.2 ${y - 0.6}`); } /* 牛角扣 */
    },
    head(g, C, A) {
      const ha = A.P.hairA - PI / 2, vy = A.s.vy || 0, up = A.s.st === "jump" && vy > 0 ? 0.5 : 0, w = Math.sin(A.an * (2.2 + A.run * 9)) * (0.05 + 0.1 * A.run), tw = Math.max(0, Math.sin(A.an * 1.7) - 0.93) * 5 * (1 - A.run), sweep = clamp((ha - 0.7) * 0.62, -0.1, 0.85); /* 耳朵：跑起来往后倒，往下落时竖起来，站着时偶尔抖一下 */
      hareEar(g, 3, -85.6, -PI / 2 + 0.16 - sweep * 0.7 - w * 0.8, (2.3 + w * 2) * (1 - up) * (1 - 0.75 * A.run) - 0.5 * A.run, 27, 8.8, true, 0.42, hue); /* 远的那只：耳尖往前折下来 */
      const H = COAT.hood; fill(g, H[0], "M13.4 -79Q9.6 -89.4 -1.4 -90Q-13.6 -89.6 -17.8 -78Q-20.4 -66 -15.4 -56Q-12.4 -51.4 -7 -50L4 -52L6 -60Z"); fill(g, H[1], "M13 -79.6Q9 -88.6 -1.4 -89.2Q-12.8 -88.8 -16.6 -78Q-18 -70 -16 -62Q-11 -78 2 -80Z"); fill(g, H[2], "M-16.2 -76Q-18.6 -65 -14 -56.6Q-10 -52 -5 -51L-3 -56Q-10.4 -60 -11 -70Q-11.2 -76 -8 -81Z"); fill(g, H[3], HOOD.inner); /* 帽子里子 */
      face(g, C); g.fillStyle = "rgba(236,104,104,0.42)"; g.beginPath(); g.ellipse(4.8, -62, 3, 1.8, 0, 0, TAU); g.fill(); girlFace(g, A, C);
      const hair = C.hair, dk = shade(hair, "#120c1e", 0.32), lt = shade(hair, "#a58ad0", 0.4); g.save(); g.beginPath(); g.rect(-20, -90, 40, 37.4); g.clip(); fill(g, dk, HOOD.lockB); fill(g, hair, HOOD.lock); g.restore(); /* 垂下来的头发塞在围巾里 */ fill(g, hair, HOOD.bangs); wisps(g, lt, 1.2, HOOD.shine); wisps(g, dk, 1, "M1.8 -73.2Q1.4 -76 0.2 -77.8M6.6 -73Q6.2 -75.8 5 -77.8");
      fur(g, [[14.2, -76.4], [12, -80], [8.6, -82.8], [4.4, -83.8], [0.2, -82.8], [-3.6, -80], [-6.2, -76], [-7.4, -71.4], [-7.6, -66.6], [-6.8, -62], [-4.8, -57.8], [-2, -54.4]], 2.9); /* 帽檐一圈毛 */
      hareEar(g, -5.4, -86.4, -PI / 2 - 0.34 - sweep - w - tw * 0.1, -0.36 - sweep * 0.5 + up * 0.5 - w * 1.5, 27, 9, false, 0, hue); /* 近的这只：竖着，往后弯一点 */
    },
    over(g) { /* 帽子搭在肩上的一圈毛，围巾绕一圈打个结 */
      const p = COAT; fur(g, [[-10.4, -52.6], [-7, -50.6], [-3, -49.6], [1, -49.2], [5, -49.4], [8.8, -50.6], [11.6, -52.6]], 2.8);
      shaded(g, p.scarf, "M-9.6 -58.8Q1 -53.6 12.6 -58.4L13.2 -52.6Q2 -47.6 -10 -53.2Z", -4); line(g, p.scarf2, 1.5, "M-5 -57L-5.6 -51.4M1.6 -55.8L1.4 -50.2M8 -56.6L8.6 -51");
      fill(g, tone(p.scarf, -0.16), "M4.4 -51.8L9.8 -52L11 -41.4L5.4 -40.8Z"); line(g, p.scarf2, 1.6, "M5.4 -43.6L10.8 -44.2"); fill(g, p.scarf, "M3.8 -54.4L10 -54.8L10.4 -49.6L4.2 -49.2Z");
    },
    weapon(g, C, tip, pose, an) { const hot = g.shadowBlur > 8; g.shadowBlur = 0; carrot(g, 20, tip + 1, 4.9); greens(g, 10.6); if (hot) for (let i = 0; i < 5; i++) { const k = (an * 2.2 + i * 0.2) % 1; dot(g, i % 2 ? "#fff0b8" : "#ff8a3c", Math.sin(i * 2.4 + an * 9) * 7 * k, tip + 1 + 9 * k, 2.3 * (1 - k)); } }, /* 大招攒满：尖上滋滋冒火星 */
    off(g, C, A, h, a, k) { g.save(); g.translate(h[0], h[1]); g.rotate(a + 2.6 - PI / 2); if (k !== 1) g.scale(1, k); carrot(g, 3, 25, 4.3, true); greens(g, -6.4, true); g.restore(); } }
});
