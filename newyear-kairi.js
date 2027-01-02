/* 皮肤「拜年队」（凯里，2026-12-29，元旦第四款）。代号 parade，登记名 kairi-parade。骨架、动作、判定都不动，只换样子、拿法和特效。
   过年的精灵王：大红王袍滚金边，绣着祥云；肩上一圈白绒；金冠换成戏台上的绒球冠，两根长长的翎子往后弯；弯刀上系一条红绸。尖耳朵、长发还在。
   原来的绿袍、绿宝石、黑点白绒领都不留。人心攒了一半，冠上的绒球就亮起来。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；分灵和特效在 newyear-kairi-fx.js，拿法在 holds.js 的 "kairi-parade"。 */
import { addLooks, tone, fill, line, dot, shaded, strand, cloth, cape, skirt, face, eye, cap } from "./rig-looks.js?v=1798856697";
import { PC, VIO, isFoe, glow } from "./newyear-kairi-fx.js?v=1798856697";

const PI = Math.PI, sin = Math.sin, cos = Math.cos, G = PC.gold, FUR = PC.fur, HAIR = "#ecd296";
let R = PC.red; /* 袍子的颜色：对手穿的是紫的。每画一个人，最先叫的是 arm，在那里换 */
/* 祥云：三个小卷 */
function cloud(g, x, y, s, c = G[1], w = 1.1) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [dx, dy, r] of [[-3.6, 0.6, 2.3], [0, -1.2, 3], [3.8, 0.6, 2.3]]) { g.moveTo(x + (dx - r) * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, PI, PI * 2.55); } g.moveTo(x - 7 * s, y + 3.2 * s); g.lineTo(x + 7.4 * s, y + 3.2 * s); g.stroke(); }
/* 翎子：从 (x, y) 往后弯出去，一节深一节浅，尖上一撮红 */
function plume(g, x, y, bend, sway, far) {
  const N = 14, P = []; let a = -1.75 - bend * 0.12, px = x, py = y; for (let i = 0; i <= N; i++) { P.push([px, py]); a -= 0.085 + bend * 0.03 + sway * 0.012 * i; px += cos(a) * 4.1; py += sin(a) * 4.1; }
  const run = (c, w, i0, i1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = i0; i <= i1; i++) g[i === i0 ? "moveTo" : "lineTo"](P[i][0], P[i][1]); g.stroke(); };
  run(PC.edge, far ? 4 : 4.6, 0, N); run(far ? "#b98236" : "#e2ad58", far ? 2.6 : 3, 0, N); g.strokeStyle = far ? "#5a3318" : "#7a4320"; g.lineWidth = 1.3; g.beginPath(); for (let i = 2; i < N - 1; i += 2) { const [X, Y] = P[i], q = P[i + 1], b = Math.atan2(q[1] - Y, q[0] - X) + PI / 2; g.moveTo(X + cos(b) * 1.8, Y + sin(b) * 1.8); g.lineTo(X - cos(b) * 1.8, Y - sin(b) * 1.8); } g.stroke(); run(R[0], far ? 3.4 : 4, N - 3, N); run(R[1], 1.4, N - 2, N);
}

addLooks({
  "kairi-parade": { under: true, th: "parade",
    leg: ["#f3e6cc", 5.8, "#a01c1c", G[0]], arm: (C) => ((R = isFoe(C) ? VIO : PC.red), { col: R[0], w: 6.6, cuff: G[0] }),
    back(g, C, A) {
      cape(g, A, R[2], 51, 30, { hem: "wave", n: 4, trim: [G[0], 3.2], folds: [0.3, 0.55, 0.78] });
      cloth(g, A, tone(HAIR, -0.2), A.H(-12, -70), A.H(-2, -66), A.P.hairA - 0.5, 35, 9, { wave: 0.1, curl: 0.2 }); cloth(g, A, HAIR, A.H(-12, -71), A.H(-1, -67), A.P.hairA - 0.4, 31, 8.4, { wave: 0.1, curl: 0.2, folds: [0.5] });
    },
    skirt(g, C, A) {
      skirt(g, A, "#f3e6cc", { len: 18, out: 1.8, trim: [G[2], 1.2] }); const K = skirt(g, A, R[0], { len: 16, out: 3.4, trim: [G[0], 2.8] }); K.fold(0.56, G[0], 2.6); for (const [u, k, s] of [[0.24, 0.55, 0.72], [0.84, 0.5, 0.56]]) { const q = K.at(u, k); cloud(g, q[0], q[1], s); }
    },
    torso(g) {
      shaded(g, R[0], "M-11.4 -28L-10.4 -56L11 -56L12.6 -28Z"); line(g, G[0], 2.4, "M2.4 -54L2.6 -34"); line(g, G[1], 0.8, "M2 -54L2.2 -34"); cloud(g, -4.6, -44, 0.62); fill(g, G[2], "M-11.8 -36.6h24.8v6.8h-24.8z"); fill(g, G[0], "M-11.6 -36.2h24.4v5h-24.4z"); fill(g, G[1], "M-11.6 -36.2h24.4v1.4h-24.4z"); dot(g, PC.edge, 3, -33.6, 3.6); dot(g, R[0], 3, -33.6, 2.8); dot(g, "#ffb09a", 2.2, -34.4, 0.9);
    },
    head(g, C, A) {
      const st = A.s.par || null, sway = sin(A.an * 2.6) + A.run * 1.6, bend = 0.6 + A.run * 0.9 - A.P.lean * 0.5, hot = !!A.s.glow || !!(st && st.king > 0); plume(g, -2, -86, bend + 0.35, sway * 0.9, true);
      const D = { ...C, hair: HAIR }; face(g, D); eye(g, A, { h: 2.3, w: 1.8, col: "#33201a", brow: tone(HAIR, -0.5), tilt: 0.7, blush: true, mouth: "M8.6 -61.2Q10.4 -60 12 -61.4" }); cap(g, D); fill(g, HAIR, "M-11.6 -72L-12.8 -54L-6 -58L-4 -71ZM2 -80L14.8 -73.4L9 -73.4L4 -70.6Z"); fill(g, C.skin, "M-3 -69L-17.4 -76.6L-5 -61.6Z"); line(g, tone(C.skin, -0.2), 1.2, "M-5 -67L-12.4 -72.4"); dot(g, G[0], -5.6, -60.4, 1.9); /* 金耳坠 */
      /* 绒球冠 */
      fill(g, PC.edge, "M-13.4 -73.4L-14.8 -85L-8.4 -87.4L-4 -94L1 -97.4L6 -94L10 -87.4L15.4 -84.6L13.6 -73.4Q0 -78 -13.4 -73.4Z"); fill(g, G[2], "M-12.4 -74.4L-13.6 -84.2L-7.8 -86.2L-3.4 -92.8L1 -96L5.4 -92.8L9.4 -86.2L14.2 -83.8L12.6 -74.4Q0 -79 -12.4 -74.4Z"); fill(g, G[0], "M-10.4 -76L-11.4 -83L-6.4 -85L-2.4 -91.4L1 -94L4.6 -91.4L8.2 -85L12.4 -82.8L11.2 -76Q0 -80.2 -10.4 -76Z"); fill(g, R[0], "M-5 -80L1 -90.4L7 -80Q1 -82 -5 -80Z"); line(g, G[1], 1.1, "M-10.6 -78Q0 -82 11.6 -78"); fill(g, G[1], "M1 -88L3.2 -84L1 -81.6L-1.2 -84Z");
      for (const [x, y, r] of [[-13.8, -86.6, 3], [-7.4, -89.8, 2.8], [8.8, -89.6, 2.8], [14.4, -86, 3], [1, -98.6, 3.6]]) { const Y = y + 0.6 * sin(A.an * 7 + x); if (hot) glow(g, "#ffb63e", x, Y, r * 2.8, 0.75); dot(g, PC.edge, x, Y, r + 0.8); dot(g, hot ? "#ff6a3a" : R[0], x, Y, r); dot(g, "#ffb79a", x - r * 0.3, Y - r * 0.35, r * 0.34); }
      plume(g, 3, -88, bend, sway, false);
    },
    over(g) { /* 一圈白绒，正中一颗金扣 */
      fill(g, FUR[1], "M-15 -48.4Q-15.4 -61 1 -59Q16 -61 16 -48.4Q12.6 -43.6 8 -46.6Q4.4 -42.4 0 -46Q-4 -42.4 -8 -46Q-12 -43.8 -15 -48.4Z"); fill(g, FUR[0], "M-14 -50.4Q-14.2 -60.6 1 -58.8Q15 -60.6 15 -50.4Q11.4 -46.6 7.6 -49.4Q4 -45.6 0 -49Q-4 -45.6 -7.6 -49Q-11 -46.8 -14 -50.4Z"); line(g, FUR[1], 1, "M-9 -55Q-7 -52.6 -8.4 -50.6M-1.4 -54.4Q0.4 -52 -0.8 -50M9.4 -55Q11 -52.8 9.6 -50.8"); dot(g, G[2], 4.4, -52.4, 3.2); dot(g, G[0], 4.4, -52.6, 2.5); dot(g, G[1], 3.8, -53.2, 0.9);
    },
    weapon(g, C, tip, pose, an) { /* 弯刀：宽刃，刀背一条金，护手是两朵小云，柄尾系红绸 */
      g.shadowBlur = 0; const w = sin(an * 5) * 3; for (const [c, z, d] of [[R[2], 4.4, 1.6], [R[0], 3.4, 0]]) line(g, c, z, `M0 8.6Q${(-6 - w + d).toFixed(1)} 3 ${(-3 + w + d).toFixed(1)} -4T${(-7 + w * 0.6 + d).toFixed(1)} -14`);
      fill(g, PC.edge, `M4.4 19L4.4 ${tip - 25}Q4.6 ${tip - 10} 8 ${tip + 2.4}Q-7 ${tip - 4} -8.4 ${tip - 18}Q-7.8 ${tip - 30} -4.8 19Z`); fill(g, "#fff3cf", `M3 20L3.2 ${tip - 25}Q3.4 ${tip - 11} 6.4 ${tip}Q-5.6 ${tip - 5} -7 ${tip - 18}Q-6.4 ${tip - 30} -3.4 20Z`); fill(g, G[0], `M3 20L3.2 ${tip - 25}Q3.4 ${tip - 11} 6.4 ${tip}Q0.6 ${tip - 10} 0 ${tip - 25}L-0.4 20Z`); line(g, R[0], 1.3, `M-2.4 26L-3.4 ${tip - 20}`);
      line(g, PC.edge, 5, "M0 9.5L0 18"); line(g, R[0], 3.2, "M0 9.5L0 18"); line(g, PC.edge, 6, "M-8.6 22.4Q-7 18.6 0 19.2Q7 19.8 8.8 16"); line(g, G[0], 3.8, "M-8.6 22.4Q-7 18.6 0 19.2Q7 19.8 8.8 16"); dot(g, G[0], 0, 8.4, 2.9); dot(g, PC.edge, 0, 19.6, 3.2); dot(g, R[1], 0, 19.6, 2.3);
    } }
});
