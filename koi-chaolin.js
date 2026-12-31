/* 皮肤「锦鲤」（潮琳，2026-12-31）。代号 koi，登记名 chaolin-koi。骨架、动作、判定都不动，只换样子、拿法和特效。
   一条丹顶红白锦鲤的样子：白衣裳上一块块红斑，额头一点红；披肩是一片压一片的鱼鳞；袖口像胸鳍，腰后拖着两片会飘的长尾巴；耳后别一朵荷花，脑后一小束头发系着两片红鳍。
   玉头潮杖换成一枝荷花：平时是花苞，大招能放了就开。头发、尖耳朵还是潮琳的。
   头上那朵荷花看 a.lives（归潮还能不能用）：开着 = 还能用，花苞 = 用掉了。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 koi-chaolin-fx.js，拿法在 holds.js 的 "chaolin-koi"。 */
import { addLooks, fill, line, dot, shaded, cloth, strand, skirt, face, eye, SHADE } from "./rig-looks.js?v=1798694560";
import { locks, longEar, blush, lips, wisps, shade } from "./hair.js?v=1798694560";
import { palOf, lotus, glow, pic } from "./koi-chaolin-fx.js?v=1798694560";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
const SOFT = { w: 1.8, h: 2.4, shine: 0.64, lid: [0.56, 0.8, 1], lash: true };
let S = { P: palOf(null), an: 0, ready: false, lives: 1, lie: 0 }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
/* 鱼鳞披肩：一排排半圆，从上往下红变白 */
const CAPE = "M-13.6 -41.4Q-15 -58.8 0 -59.2Q13.4 -59 14.2 -47.4Q10.6 -44.4 6.8 -47Q3.6 -41.4 -0.8 -43.6Q-4.2 -38.6 -7.6 -41.6Q-10.4 -38.4 -13.6 -41.4Z", CLIP = new Path2D(CAPE);
/* 披肩和领口：鳞片一片片画太费，存成一张图（中心在 18, 63） */
const capePic = (P) => pic("cape" + P.id, 36, 28, 5, (g) => {
      g.translate(18, 63); fill(g, P.line, "M-14.6 -40.6Q-16 -59.8 0 -60.2Q14.4 -60 15.2 -46.8Q10.8 -43 7 -45.4Q3.8 -40 -0.6 -42.2Q-4.2 -37.2 -7.6 -40.2Q-10.6 -36.8 -14.6 -40.6Z"); fill(g, P.body[0], CAPE); g.save(); g.clip(CLIP);
      for (let r = 5; r >= 0; r--) { const y = -58 + r * 3.9; for (let i = -4; i <= 4; i++) { const x = i * 5 + (r % 2 ? 2.5 : 0) + 0.4, red = r < 2 || (r === 2 && i !== 1) || (r === 3 && (i < -1 || i === 2)) || (r === 4 && i < -2); g.fillStyle = red ? P.spot[0] : P.body[0]; g.strokeStyle = red ? P.spot[2] : P.spot[1]; g.lineWidth = 0.9; g.beginPath(); g.arc(x, y, 3.5, 0, PI); g.lineTo(x - 3.5, y - 3.6); g.lineTo(x + 3.5, y - 3.6); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y, 3.5, 0.1, PI - 0.1); g.stroke(); if (red) { g.strokeStyle = P.spot[1]; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y - 0.4, 2, 0.5, PI - 0.9); g.stroke(); } } }
      g.restore(); fill(g, SHADE, "M-13.6 -41.4Q-15 -58.8 0 -59.2Q-7 -54 -7.6 -41.6Q-10.4 -38.4 -13.6 -41.4Z"); line(g, P.gold[0], 1.5, "M-13.6 -41.4Q-10.4 -38.4 -7.6 -41.6Q-4.2 -38.6 -0.8 -43.6Q3.6 -41.4 6.8 -47Q10.6 -44.4 14.2 -47.4");
      fill(g, P.cloth[1], "M-7 -58.2Q1.4 -53.6 11.6 -57L10.4 -53.4Q2 -50 -5.4 -54Z"); dot(g, P.gold[2], 6.8, -52.4, 3.6); dot(g, P.gold[0], 6.8, -52.6, 2.9); dot(g, P.lotus[0], 6.8, -52.6, 1.5);
});
/* 尾巴：从腰后垂下来的一片长鳍，越往下越宽，末尾分两个尖 */
function tail(g, A, P, p, a, len, w, ph) { const o = { wave: 0.17, curl: 0.3, ph, hem: "leaf", n: 2 }, nx = -sin(a) * 2.6, ny = cos(a) * 2.6; cloth(g, A, P.line, [p[0] + nx * 1.4, p[1] + ny * 1.4], [p[0] - nx * 1.4, p[1] - ny * 1.4], a, len + 1.4, w + 2.4, o); cloth(g, A, P.body[0], [p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], a, len, w, { ...o, trim: [P.spot[1], 1.3], folds: [0.3, 0.5, 0.7] }); strand(g, A, P.spot[0], p, a, len * 0.62, 5, w * 0.56, { ...o, hem: "leaf", n: 2 }); }
/* 衣摆上的红斑：t0～t1 左右，k0～k1 上下 */
function spot(g, K, c, t0, t1, k0, k1) { const N = 10; g.fillStyle = c; g.beginPath(); for (let i = 0; i < N; i++) { const b = i / N * PI * 2, q = 1 + 0.16 * sin(i * 2.7 + t0 * 9), p = K.at((t0 + t1) / 2 + cos(b) * (t1 - t0) / 2 * q, (k0 + k1) / 2 + sin(b) * (k1 - k0) / 2 * q); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); g.fill(); }

addLooks({
  "chaolin-koi": { under: true, th: "koi",
    leg: ["#f3e6de", 5.4, "#b8372a", "#f2bd4c"], arm: (C) => { const P = palOf(C); return { col: P.cloth[0], w: 6, wide: 8.4, trim: P.spot[0], cool: P.id === "a" ? "#8a5a6e" : null }; },
    back(g, C, A) {
      const a = A.s.koi || null, P = palOf(C); S = { P, an: A.an, ready: !!A.s.glow, lives: a ? a.lives : 1, lie: a && a.bed && a.bed.end == null ? min(1, a.bed.t * 2.2) : 0 }; this.leg = P.id === "a" ? ["#f3e6de", 5.4, "#b8372a", "#f2bd4c"] : ["#2a2939", 5.4, "#8f5f1c", "#e9a93c"];
      const w = A.P.cloak * 0.6 + D * 0.4 + 0.24 + A.P.lean * 0.5, lie = S.lie, to = (v, d) => v + (D + d - v) * lie; /* 倒下时尾巴顺着腿铺平 */ tail(g, A, P, A.T(-8.4, -34), to(w + 0.42, 0.06), 43, 15, 0.4); tail(g, A, P, A.T(-6, -32), to(w - 0.02, -0.16), 39, 14, 1.7);
      /* 脑后那一小束头发，系着两片红鳍 */
      const p = A.H(-11.4, -60.6), h = A.P.hairA - 0.1 + S.lie * 0.9, dk = shade(C.hair, "#120c1e", 0.3); strand(g, A, dk, p, h - 0.2, 21, 5.4, 1.6, { wave: 0.2, curl: 0.5, ph: 0.6 }); strand(g, A, C.hair, p, h + 0.1, 19, 6, 1.8, { wave: 0.2, curl: 0.4 });
      for (const [d, l] of [[-0.5, 15], [0.5, 17]]) strand(g, A, d > 0 ? P.spot[0] : P.spot[2], p, h + d, l, 2.4, 6.4, { wave: 0.24, curl: 0.2, ph: d * 3, hem: "leaf", n: 2, trim: [P.spot[1], 0.9] });
    },
    skirt(g, C, A) { const P = S.P; skirt(g, A, P.spot[2], { len: 17.6, out: 4.6, x0: -9.8, x1: 10.8, hem: "wave", n: 5 }); const K = skirt(g, A, P.cloth[0], { len: 15, out: 4, x0: -9.6, x1: 10.6, hem: "wave", n: 5, trim: [P.gold[0], 1.3], folds: [0.34, 0.6] }); spot(g, K, P.spot[0], 0.44, 0.86, 0.16, 0.72); spot(g, K, P.spot[0], 0.06, 0.3, 0.52, 0.9); spot(g, K, P.spot[1], 0.54, 0.7, 0.26, 0.42); K.fold(0.6, P.spot[2], 1.1, 0.3, 0.95); },
    torso(g, C) { const P = S.P; shaded(g, P.cloth[0], "M-9.4 -27.6Q-7.4 -38 -8.4 -56L9.4 -56Q8.6 -38 10.6 -27.6Z"); fill(g, P.spot[0], "M-8 -47Q-3.4 -50 0.4 -45Q2.4 -41 -1.4 -38.4L-8.6 -38Z"); fill(g, C.skin, "M2.2 -56.4L9.4 -56.4L6.4 -49Z"); line(g, P.gold[0], 1.4, "M2 -56.2L6.4 -48.2L9.4 -55M6.4 -48.2L6.6 -38"); fill(g, P.spot[2], "M-9.6 -37.8h20.4v6.4h-20.4z"); fill(g, P.spot[0], "M-9.6 -37.8h20.4v4.6h-20.4z"); line(g, P.gold[0], 1, "M-9.4 -37.4h20M-9.6 -31.8h20.4"); dot(g, P.gold[2], 5.2, -34.6, 3.9); dot(g, P.gold[0], 5.2, -34.8, 3.1); dot(g, P.water[0], 5.2, -34.8, 1.8); dot(g, "#ffffff", 4.6, -35.4, 0.6); },
    head(g, C, A) {
      const P = S.P, hair = C.hair, live = S.lives > 0; locks(g, "chaolin", hair, "back", { lite: P.spot[1] }); face(g, C); blush(g, 6, -61.6, 0.4); eye(g, A, { ...SOFT, x: 9, y: -66.6 }); fill(g, P.spot[0], "M4.6 -67.6Q3.8 -68.8 4.6 -70.2Q5.8 -69 4.6 -67.6Z"); wisps(g, shade(hair, "#120c1e", 0.2), 1.1, "M5.4 -71.4Q8.4 -73 11.6 -71.6"); lips(g);
      locks(g, "chaolin", hair, "top", { lite: "#7fb4d6" }); fill(g, P.spot[0], "M12.8 -81.4Q17.8 -76.4 17 -68.2Q15.4 -69.4 14.4 -71.4Q14.6 -76.6 10.8 -79.4Z"); fill(g, P.spot[1], "M13.4 -80Q16.4 -76.6 16.2 -71.4Q15 -76 12.2 -78.6Z"); /* 额前一绺是红的 */
      dot(g, P.spot[2], 11.4, -74.4, 1.9); dot(g, P.spot[0], 11.4, -74.6, 1.5); /* 丹顶 */ longEar(g, C.skin); dot(g, P.gold[0], -5, -61.2, 1.5); line(g, P.spot[0], 1.5, "M-5 -60L-5.4 -56");
      /* 耳后的荷花：下面垫一片小荷叶 */
      if (live) glow(g, P.lotus[0], -10, -80, 15, 0.4 + 0.1 * sin(S.an * 3)); fill(g, P.leaf[2], "M-19.6 -75.6Q-17 -84.4 -7.4 -83.4Q-1.4 -80.4 -4 -73.8Q-12 -70.4 -19.6 -75.6Z"); fill(g, P.leaf[0], "M-18.6 -76Q-16 -83 -7.8 -82.4Q-2.8 -79.8 -4.8 -74.6Q-12 -71.6 -18.6 -76Z"); line(g, P.leaf[1], 0.9, "M-11 -77L-16.6 -77.4M-11 -77L-12.6 -81.4M-11 -77L-6.4 -80.4"); lotus(g, P, -11 + 5 * S.lie, -75 - 4 * S.lie, live ? 0.56 : 0.42, live ? 1 : 0, -0.34 + 0.5 * S.lie);
    },
    over(g) { g.drawImage(capePic(S.P), -18, -63, 36, 28); },
    weapon(g, C, tip, pose) { /* 一枝荷花：杆子有点弯，半腰一片卷着的小荷叶。手在 18 */
      const P = S.P, e = 18 - (pose && pose.tail != null ? pose.tail : 13), o = S.ready ? 1 : 0, L = P.leaf; g.shadowBlur = 0; g.shadowColor = "transparent";
      for (const [c, w, x, y] of [[L[2], 5, 0, 0], [L[0], 3.2, 0, 0], [L[1], 1, 0.7, 2], [P.gold[0], 5.4, 0, -99]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, e + max(0, y)); if (y < 0) g.lineTo(0, e + 1.4); else g.quadraticCurveTo(x - 2.4, (e + tip) / 2, x, tip - 5 - y); g.stroke(); }
      fill(g, L[2], `M-1 ${tip - 14}Q8.4 ${tip - 17} 10 ${tip - 8}Q3.4 ${tip - 7.6} -1 ${tip - 14}Z`); fill(g, L[1], `M0 ${tip - 13.6}Q7 ${tip - 15.6} 8.8 ${tip - 9}Q3.6 ${tip - 9} 0 ${tip - 13.6}Z`); line(g, P.spot[0], 2, `M-2 22.6L2 24.2M-2 25L2 26.6`);
      if (S.ready) glow(g, P.lotus[0], 0, tip + 6, 22, 0.75 + 0.15 * sin(S.an * 5)); lotus(g, P, 0, tip - 5.4, o ? 0.54 : 0.62, o, PI);
    } }
});
