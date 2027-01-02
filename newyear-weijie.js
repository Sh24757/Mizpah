/* 皮肤「烟花」（未结，2026-12-29，元旦第三款）。代号 firework，登记名 weijie-firework。骨架、动作、判定都不动，只换样子、拿法和特效。
   跨年夜的未结：夜空一样的深蓝长衣，下摆绣着一朵朵烟花，金边；大红围巾在脖子上绕一圈，两条尾巴拖在身后；白发还是束着，发梢染成一截火光的颜色。
   背上斜挎一只竹筒，插着三支烟花；腰上挂一串小鞭炮；细剑是一根仙女棒，剑身是银丝，尖上一直噼里啪啦。原来的浅色围巾、腰扣都不留。
   第二条命存着的时候，中间那支烟花的引线点着了；用掉以后那支就没了。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 newyear-weijie-fx.js，拿法在 holds.js 的 "weijie-firework"。 */
import { addLooks, fill, line, dot, shaded, strand, skirt, face, cap } from "./rig-looks.js?v=1798851446";
import { FC, HUE, crackle, glow, rocket } from "./newyear-weijie-fx.js?v=1798851446";

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const N = FC.night, R = FC.red, G = FC.gold, HAIR = ["#efe9f6", "#ffffff", "#b9afd0"];
let S = { a: null, an: 0, down: false, ready: false }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

/* 下摆上绣的一朵小烟花 */
function stitch(g, x, y, r, h, s) { g.fillStyle = h[0]; g.beginPath(); for (let i = 0; i < 11; i++) { const a = i * PI * 2 / 11 + s, R = r * (i % 2 ? 0.72 : 1), ux = cos(a), uy = sin(a); g.moveTo(x + ux * r * 0.22, y + uy * r * 0.22); g.lineTo(x + ux * R - uy * 0.62, y + uy * R + ux * 0.62); g.lineTo(x + ux * R + uy * 0.62, y + uy * R - ux * 0.62); } g.fill(); g.fillStyle = h[1]; g.beginPath(); for (let i = 0; i < 11; i += 2) { const a = i * PI * 2 / 11 + s, X = x + cos(a) * r * 1.12, Y = y + sin(a) * r * 1.12; g.moveTo(X + 0.6, Y); g.arc(X, Y, 0.6, 0, 7); } g.fill(); }

addLooks({
  "weijie-firework": { thin: true, th: "firework",
    leg: ["#1a1f45", 5.8, "#a8242a", G[0]], arm: () => ({ col: N[0], w: 6.4, cuff: G[0] }),
    back(g, C, A) {
      S = { a: A.s.fw || null, an: A.an, ready: !!A.s.glow, down: A.s.st === "ko" || A.s.st === "dead" };
      /* 束起来的长发：底下两绺是火光的颜色，白的盖在上面，露出一截发梢 */
      const p = A.H(-9, -72), a = A.P.hairA + 0.02, o = { wave: 0.16, curl: 0.15 }; strand(g, A, "#ff6f6a", p, a - 0.02, 50, 7, 2, o); strand(g, A, "#ffbe4a", p, a + 0.14, 45, 6.4, 2, o); strand(g, A, HAIR[2], p, a - 0.04, 35, 7.6, 4, o); strand(g, A, HAIR[0], p, a + 0.08, 33, 7.4, 2.4, o);
      /* 大红围巾的两条尾巴 */
      strand(g, A, R[2], A.T(-6, -54), A.P.cloak + 0.22, 36, 7.4, 8, { wave: 0.2, ph: 1.3, trim: [G[0], 2.4], folds: [0.5] }); strand(g, A, R[0], A.T(-6, -55), A.P.cloak + 0.44, 45, 7.6, 9, { wave: 0.2, trim: [G[0], 2.6], folds: [0.5] });
    },
    backT(g) { /* 背上的竹筒，插着三支烟花 */
      const a = S.a, life = a && a.life, used = a && a.used; g.save(); g.translate(-10, -41); g.rotate(-0.46); g.scale(0.9, 0.9);
      rocket(g, -4.6, -33, 0.78, -0.12, "blue"); if (!used) rocket(g, 0.2, -38, 0.86, 0, "red"); rocket(g, 5, -32, 0.78, 0.14, "gold");
      fill(g, FC.edge, "M-9.4 -12.6L9.4 -12.6L8 19L-8 19Z"); fill(g, "#7c5a2e", "M-8.2 -11.4L8.2 -11.4L7 17.8L-7 17.8Z"); fill(g, "#a9803f", "M-1 -11.4L5.4 -11.4L4.8 17.8L-1 17.8Z"); fill(g, R[0], "M-8.4 -8.6h16.8l-0.3 5h-16.2zM-7.6 9.4h15.2l-0.3 4h-14.6z"); line(g, G[1], 1, "M-8.2 -8.4h16.4M-7.6 9.6h15"); 
      if (life) { glow(g, HUE.gold[0], 0.2, -40, 13, 0.8); crackle(g, 0.2, -40, 7, S.an + 0.4); } /* 第二条命：引线点着了 */
      g.restore();
    },
    skirt(g, C, A) {
      skirt(g, A, "#171a42", { len: 20, out: 2.2, trim: [G[2], 1.2] }); const K = skirt(g, A, N[0], { len: 22, out: 3.8, trim: [G[0], 2.4], slit: [0.6, 0.55] }), t = A.an;
      [[0.24, 0.6, 7, HUE.pink, 0.2], [0.5, 0.5, 4.2, HUE.blue, 0], [0.8, 0.6, 5.6, HUE.gold, 0.4]].forEach(([u, k, r, h, s], i) => { const q = K.at(u, k); stitch(g, q[0], q[1], r * (0.92 + 0.1 * sin(t * 3 + i * 2)), h, s); });
    },
    torso(g) {
      shaded(g, N[0], "M-11 -28L-10.4 -56L11 -56L12.6 -28Z"); line(g, G[0], 1.8, "M4.4 -55L5.2 -34"); for (const y of [-50, -44.6, -39.2]) { line(g, G[1], 1.5, `M1.2 ${y}L8.2 ${y}`); dot(g, G[0], 4.8, y, 1.5); } stitch(g, -4.4, -45, 5, HUE.violet, 0.3);
      fill(g, R[2], "M-11.6 -36.4h24.6v6.4h-24.6z"); fill(g, R[0], "M-11.4 -36h24.2v4.6h-24.2z"); line(g, G[1], 1, "M-11 -35.4h23.4");
      /* 腰上一串小鞭炮 */
      const w = sin(S.an * 4) * 0.08; g.save(); g.translate(9.4, -32); g.rotate(w - 0.06); line(g, G[2], 1.2, "M0 0L0 16"); for (let i = 0; i < 4; i++) for (const m of [-1, 1]) { g.save(); g.translate(0, 2.6 + i * 3.9); g.rotate(m * 0.95); fill(g, R[2], "M-1.5 0h3.2v6h-3.2z"); fill(g, R[0], "M-1.1 0.4h2.3v5.2h-2.3z"); fill(g, G[0], "M-1.3 4h2.8v1.3h-2.8z"); g.restore(); } g.restore();
    },
    head(g, C, A) {
      const D = { ...C, hair: HAIR[0] }; face(g, D);
      if (A.s.eyes != null && A.s.eyes < 0.3) line(g, "#2a1d4a", 1.4, "M6.2 -67Q8.6 -65.8 10.8 -67.1"); else { fill(g, "#2a1d4a", "M6.6 -67.6Q6.8 -70.6 8.8 -70.6Q10.7 -70.6 10.8 -67.6Q10.8 -64.8 8.8 -64.7Q6.7 -64.8 6.6 -67.6Z"); fill(g, "#ff9a4a", "M7.2 -66.4Q8.8 -64 10.4 -66.4Q9.8 -65 8.8 -65Q7.8 -65 7.2 -66.4Z"); dot(g, "#ffffff", 9.4, -69, 0.95); line(g, "#8d80aa", 1.4, "M5.6 -72.6L11.4 -73"); } /* 眼睛里映着火光 */
      g.fillStyle = "rgba(236,104,96,0.34)"; g.beginPath(); g.ellipse(7, -62.8, 2.7, 1.6, 0, 0, 7); g.fill(); line(g, "#a8544c", 1.1, "M9 -60.8Q10.6 -59.8 11.8 -61.2");
      cap(g, D); fill(g, HAIR[0], "M-11.8 -71L-12 -57L-6.8 -63.4L-4 -71Z"); fill(g, HAIR[2], "M-11.9 -62L-12 -57L-8 -61.6L-9.4 -66Z"); fill(g, HAIR[0], "M-3 -82L6 -81.4L15.4 -73.2L11 -73L6.4 -69.4L3 -73.4L-1 -71.4L-3.4 -75Z"); line(g, HAIR[2], 1, "M4 -79L6.2 -71M-0.6 -79.4L-0.6 -73"); fill(g, HAIR[0], "M-4 -81Q0 -88 5.4 -88.6Q3.4 -85 5.6 -81Z");
      /* 发绳：红绸结，别一朵金色的小烟花 */
      fill(g, R[2], "M-14 -76.6l7 -1.2l1 7l-7 1z"); fill(g, R[0], "M-13.6 -76l6 -1l0.8 5.6l-6 0.9z"); fill(g, R[0], "M-12 -77Q-20 -84 -18.4 -76.4Q-17 -73 -12 -74ZM-10 -78Q-11 -87 -5.4 -83.4Q-3.6 -80.6 -8 -77Z"); g.save(); g.translate(-9.6, -76.4); stitch(g, 0, 0, 5.4, [G[0], G[1]], S.an * 0.6); dot(g, G[1], 0, 0, 1.6); g.restore();
      if (S.ready) glow(g, "#ffb63e", 4, -68, 15, 0.22 + 0.1 * sin(A.an * 5));
    },
    over(g) { /* 围巾在脖子上绕一大圈 */
      fill(g, R[2], "M-12.4 -60Q2 -52.4 14.8 -60.4L14 -49.6Q2 -44 -11.4 -49.6Z"); fill(g, R[0], "M-12 -60.4Q2 -53.4 14.4 -60.6L13.8 -52Q2 -46.8 -11.2 -52Z"); line(g, R[1], 1.5, "M-9.6 -57Q2 -50.8 12.8 -57"); line(g, R[2], 1, "M-7 -52.4Q2 -49 10 -51.8"); line(g, G[0], 1.5, "M-10.8 -50.4Q2 -45.4 13.4 -50.4");
    },
    weapon(g, C, tip, pose, an) { /* 仙女棒：红绸缠的把，一圈金色火花当护手，银丝当剑身，烧着的那一截发红 */
      g.shadowBlur = 0; g.lineCap = "round"; line(g, FC.edge, 5.4, "M0 5L0 17"); line(g, R[0], 3.6, "M0 5.4L0 16.6"); line(g, G[1], 1, "M-1.6 8L1.6 9.6M-1.6 11.4L1.6 13"); dot(g, G[0], 0, 4.6, 2.3);
      g.strokeStyle = G[2]; g.lineWidth = 3.6; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; g.moveTo(cos(a) * 1.5, 19 + sin(a) * 1); g.lineTo(cos(a) * 7.6, 19 + sin(a) * 3.4); } g.stroke(); g.strokeStyle = G[1]; g.lineWidth = 1.7; g.stroke(); dot(g, R[0], 0, 19, 2.6);
      const m = tip - 17; line(g, FC.edge, 3.6, `M0 22L0 ${tip - 1}`); line(g, "#dfe6f5", 1.8, `M0 22L0 ${m}`); line(g, "#8f7f86", 3, `M0 ${m}L0 ${tip - 3}`); line(g, "#ffb05a", 1.6, `M0 ${tip - 9}L0 ${tip - 1}`);
      if (!S.down) crackle(g, 0, tip - 1, S.ready || (S.a && S.a.buff > 0) ? 15 : 11, an, S.ready); 
    } }
});
