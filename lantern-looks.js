/* 未结的皮肤「灯芯」（2026-12-29）。代号 wick，登记名 weijie-wick。骨架、动作、判定都不动，只换样子和特效。
   莉鸣给他取名未结，希望他永不结束；这身是守夜的灯芯：炭色夜行衣、灯金内衬和腰带，头发仍束着，改用灯芯绳，腰间一盏纸灯，细剑是一根灯芯骨。
   从头到脚一整套，原来的蓝长衣、浅色围巾一样都不留。这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 lantern-fx.js。 */
import { addLooks, tone, fill, line, dot, shaded, strand, skirt, face, eye } from "./rig-looks.js?v=1798424794";
import { drawLantern, glow, WICK } from "./lantern-fx.js?v=1798424794";

const PI = Math.PI, sin = Math.sin;
/* coat 夜行衣：面、亮、暗、缝线；gold 灯金；hair 头发；paper 纸灯 */
const W = { coat: ["#2c2824", "#4a433c", "#1a1714", "#6a5a3a"], gold: WICK.gold, hair: ["#efe4cc", "#fff6e4", "#c8b89a"], paper: WICK.paper, boot: "#1c1916", pants: "#24201c", glove: "#3a342c" };

/* 灯芯剑：细长的一根，剑脊透着灯火。朝 +y，y0 护手，y1 尖 */
function wickSword(g, y0, y1, hot, an) {
  const d = `M-1.9 ${y0}L0 ${y1}L1.9 ${y0}Z`; g.strokeStyle = W.coat[2]; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-1.9, y0); g.lineTo(0, y1); g.lineTo(1.9, y0); g.closePath(); g.stroke(); fill(g, "#d8c49a", d); fill(g, WICK.core, `M-0.6 ${y0 + 1}L0 ${y1 - 2}L0.6 ${y0 + 1}Z`);
  line(g, W.gold, 2.4, "M-7.2 19.2Q0 24.6 7.2 19.2"); line(g, W.coat[2], 3.2, "M0 10.2L0 18.4"); line(g, W.gold, 1.6, "M0 10.2L0 18.4");
  drawLantern(g, 0, 6.2, 3.4, 0, hot ? 1 : 0.82);
  if (hot) for (let i = 0; i < 5; i++) { const k = (an * 1.6 + i / 5) % 1; glow(g, i % 2 ? WICK.flame : WICK.core, sin(i * 2.2 + an * 8) * 6 * k, y1 + 2 + 8 * k, 4.2 * (1 - k) + 0.6, 1 - k); }
}

addLooks({
  "weijie-wick": { thin: true, th: "wick", hand: W.glove, /* 炭色夜行衣、灯金腰带、束发的灯芯绳、腰间纸灯 */
    leg: [W.pants, 5.5, W.boot, W.gold], arm: () => ({ col: W.coat[0], w: 6, cuff: W.gold }),
    back(g, C, A) {
      strand(g, A, W.hair[0], A.H(-9, -71), A.P.hairA - 0.15, 32, 6.2, 2.8, { wave: 0.16, curl: 0.15 });
      const n = A.T(-6, -53), a = A.P.cloak + A.P.lean * 0.5; strand(g, A, tone(W.gold, -0.28), n, a + 0.22, 24, 3.6, 3.2, { wave: 0.2, ph: 1.1 }); strand(g, A, W.gold, n, a + 0.4, 30, 4.2, 3.6, { wave: 0.2 }); /* 灯金腰带甩在身后的两头 */
    },
    skirt(g, C, A) {
      const S = skirt(g, A, W.coat[2], { len: 19, out: 2.2 }); skirt(g, A, W.coat[0], { len: 21, out: 3, trim: [W.gold, 1.8], folds: [0.5], slit: [0.6, 0.62] });
      S.fold(0.42, W.coat[1], 1.2, 0.2, 0.9);
      const o = A.T(-9.2, -33), sw = sin(A.an * (2.4 + A.run * 7)) * (0.12 + 0.28 * A.run) + A.run * 0.45 - A.P.lean * 0.35, q = [o[0] - Math.sin(sw) * 8.4, o[1] + Math.cos(sw) * 8.4]; /* 腰边挂着的纸灯 */
      g.strokeStyle = W.coat[3]; g.lineWidth = 1.3; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(q[0], q[1]); g.stroke(); drawLantern(g, q[0], q[1] + 5.2, 5.1, sw, 1);
    },
    torso(g) {
      shaded(g, W.coat[0], "M-10 -28L-9 -56L10 -56L11.5 -28Z"); fill(g, W.coat[1], "M3.4 -54L8.6 -54L9.2 -34L4 -34Z"); line(g, W.gold, 1.6, "M4.2 -54L4.6 -33"); /* 前襟一道灯金 */
      fill(g, W.coat[2], "M-10.6 -36.2h22.4v4.6h-22.4z"); fill(g, W.gold, "M-10.4 -35.6h22v3.4h-22z"); fill(g, W.coat[2], "M1.2 -37.2h5.6v6.6h-5.6z"); fill(g, WICK.core, "M2.4 -35.8h3.2v3.8h-3.2z"); /* 灯金腰带、方扣 */
    },
    head(g, C, A) {
      const [h, hi, dk] = W.hair, K = { ...C, hair: h, skin: C.skin }; face(g, K); eye(g, A, { h: 2, brow: dk, tilt: 0.3 });
      fill(g, dk, "M-11.6 -71L-11.2 -57L-6.6 -64L-4.2 -71Z"); fill(g, h, "M-11.2 -72L-10.6 -58L-6.4 -64.4L-4 -72ZM3.6 -81.6L15.2 -73.2L11.2 -72.8L5.6 -68.8L2.2 -73Z"); line(g, hi, 1.3, "M-6.4 -76.4Q-1 -80.2 4.4 -77.2");
      line(g, W.coat[2], 3.4, "M-12.4 -75.2Q2 -79.4 13.6 -74.2"); line(g, W.gold, 2.1, "M-12.4 -75.2Q2 -79.4 13.6 -74.2"); /* 灯芯绳束发 */
      const bob = sin(A.an * 3.2) * 0.8; g.strokeStyle = W.gold; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-10.6, -73.4); g.lineTo(-12.4, -66.2 + bob); g.stroke(); drawLantern(g, -12.6, -62.4 + bob, 3.1, 0.12, 0.95); /* 发绳上垂着一盏小灯 */
    },
    over(g) {
      fill(g, W.coat[1], "M-11 -59Q2 -52.5 13.5 -59L12.5 -50.5Q2 -45.5 -10 -50.5Z"); fill(g, W.gold, "M-10.4 -58.2Q2 -52.2 12.8 -58.2L12.2 -52.4Q2 -47.6 -9.8 -52.4Z"); line(g, WICK.core, 1.1, "M-8.4 -55.4Q2 -50.2 11.8 -55.4"); /* 灯金立领，代替原来的浅色围巾 */
    },
    weapon(g, C, tip, pose, an) { const hot = g.shadowBlur > 8; g.shadowBlur = 0; g.shadowColor = "transparent"; wickSword(g, 23, tip + 2, hot, an); } }
});
