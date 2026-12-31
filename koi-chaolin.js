/* 皮肤「锦鲤」（潮琳，2026-12-31）。代号 koi，登记名 chaolin-koi。骨架、动作、判定都不动，只换样子、拿法和特效。
   一条丹顶红白锦鲤的样子：象牙白的长发高高扎起，头顶一大块红；耳朵是两片鱼鳍，眼尾一道红，额头一朵花钿，颧骨上三片鳞；披肩是一片压一片的鱼鳞；袖口像胸鳍，腰后拖着两片会飘的长尾巴。
   玉头潮杖换成一枝荷花：平时是花苞，大招能放了就开。头发和脸都是重画的（HAIR、visage），没用 hair.js 里潮琳原来那份。
   头上那朵荷花看 a.lives（归潮还能不能用）：开着 = 还能用，花苞 = 用掉了。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 koi-chaolin-fx.js，拿法在 holds.js 的 "chaolin-koi"。 */
import { addLooks, fill, line, dot, shaded, cloth, strand, skirt, SHADE } from "./rig-looks.js?v=1798695105";
import { wisps, shade } from "./hair.js?v=1798695105";
import { palOf, lotus, glow, pic } from "./koi-chaolin-fx.js?v=1798695105";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v));
let S = { P: palOf(null), an: 0, ready: false, lives: 1, lie: 0 }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
/* 鱼鳞披肩：一排排半圆，从上往下红变白 */
const CAPE = "M-13.6 -41.4Q-15.4 -56.4 -4 -57Q3 -55.6 10 -56.2Q14 -54 14.2 -47.4Q10.6 -44.4 6.8 -47Q3.6 -41.4 -0.8 -43.6Q-4.2 -38.6 -7.6 -41.6Q-10.4 -38.4 -13.6 -41.4Z", CLIP = new Path2D(CAPE);
/* 披肩和领口：鳞片一片片画太费，存成一张图（中心在 18, 63） */
const capePic = (P) => pic("cape" + P.id, 36, 28, 5, (g) => {
      g.translate(18, 63); fill(g, P.line, "M-14.6 -40.6Q-16.4 -57.4 -4.2 -58Q3 -56.6 10.4 -57.2Q15 -54.8 15.2 -46.8Q10.8 -43 7 -45.4Q3.8 -40 -0.6 -42.2Q-4.2 -37.2 -7.6 -40.2Q-10.6 -36.8 -14.6 -40.6Z"); fill(g, P.body[0], CAPE); g.save(); g.clip(CLIP);
      for (let r = 5; r >= 0; r--) { const y = -58 + r * 3.9; for (let i = -4; i <= 4; i++) { const x = i * 5 + (r % 2 ? 2.5 : 0) + 0.4, red = r < 2 || (r === 2 && i !== 1) || (r === 3 && (i < -1 || i === 2)) || (r === 4 && i < -2); g.fillStyle = red ? P.spot[0] : P.body[0]; g.strokeStyle = red ? P.spot[2] : P.spot[1]; g.lineWidth = 0.9; g.beginPath(); g.arc(x, y, 3.5, 0, PI); g.lineTo(x - 3.5, y - 3.6); g.lineTo(x + 3.5, y - 3.6); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y, 3.5, 0.1, PI - 0.1); g.stroke(); if (red) { g.strokeStyle = P.spot[1]; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y - 0.4, 2, 0.5, PI - 0.9); g.stroke(); } } }
      g.restore(); fill(g, SHADE, "M-13.6 -41.4Q-15.4 -56.4 -4 -57Q-7.4 -52 -7.6 -41.6Q-10.4 -38.4 -13.6 -41.4Z"); line(g, P.gold[0], 1.5, "M-13.6 -41.4Q-10.4 -38.4 -7.6 -41.6Q-4.2 -38.6 -0.8 -43.6Q3.6 -41.4 6.8 -47Q10.6 -44.4 14.2 -47.4");
      fill(g, P.cloth[1], "M-7 -56.8Q1.4 -53 11.6 -56L10.4 -52.8Q2 -49.6 -5.4 -53.2Z"); dot(g, P.gold[2], 6.8, -52.4, 3.6); dot(g, P.gold[0], 6.8, -52.6, 2.9); dot(g, P.lotus[0], 6.8, -52.6, 1.5);
});
/* 尾巴：从腰后垂下来的一片长鳍，越往下越宽，末尾分两个尖 */
function tail(g, A, P, p, a, len, w, ph) { const o = { wave: 0.17, curl: 0.3, ph, hem: "leaf", n: 2 }, nx = -sin(a) * 2.6, ny = cos(a) * 2.6; cloth(g, A, P.line, [p[0] + nx * 1.4, p[1] + ny * 1.4], [p[0] - nx * 1.4, p[1] - ny * 1.4], a, len + 1.4, w + 2.4, o); cloth(g, A, P.body[0], [p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], a, len, w, { ...o, trim: [P.spot[1], 1.3], folds: [0.3, 0.5, 0.7] }); strand(g, A, P.spot[0], p, a, len * 0.62, 5, w * 0.56, { ...o, hem: "leaf", n: 2 }); }
/* 长发的一片：跟尾巴一个画法，根上收得更紧。red：红到哪里 */
function plait(g, A, P, p, a, len, w, ph, red) { const W = P.id === "a" ? RED : INK, o = { wave: 0.2 - 0.12 * S.lie, curl: -0.42 + 0.42 * S.lie, ph, hem: "leaf", n: 2 }, nx = -sin(a) * 2.8, ny = cos(a) * 2.8, L = [p[0] + nx, p[1] + ny], R = [p[0] - nx, p[1] - ny]; cloth(g, A, W.line, [p[0] + nx * 1.34, p[1] + ny * 1.34], [p[0] - nx * 1.34, p[1] - ny * 1.34], a, len + 1.2, w + 2.2, o); cloth(g, A, W.hair, L, R, a, len, w, { ...o, trim: [P.spot[1], 1.2], folds: [0.28, 0.72] }); strand(g, A, P.spot[0], p, a, len * red, 5.2, w * 0.6, { ...o, hem: "leaf", n: 2 }); strand(g, A, P.spot[1], p, a, len * red * 0.7, 1.2, 1.8, o); }

/* ---------- 头发 ----------
   换掉了潮琳原来到下巴的短发：象牙白的长发高高扎起，头顶一大块红（丹顶），额前左右分开露出额头，耳前垂一长绺，用金环束着。对手是墨色的头发、金色的斑 */
const HAIR = {
  back: "M3 -83Q-9 -85.6 -13.8 -77Q-16.6 -67 -13.4 -59Q-10.6 -53.8 -5 -54.4Q-2 -56.6 -1 -62L4 -76Z", backL: "M4 -84Q-9.4 -86.8 -14.7 -77.4Q-17.7 -67 -14.3 -58.4Q-11 -52.6 -4.6 -53.4Q-1 -56 0 -62L5 -76Z",
  top: "M7.6 -83.4Q13.8 -81.8 15.6 -76Q17.6 -71 16.4 -66.4Q15 -70.8 13.4 -74.2Q11 -77.4 6.6 -79.2Q5 -75.4 1.6 -72Q-1.4 -68.6 -1.6 -62.4Q-1.6 -59 -0.4 -55.8Q-3.4 -57.2 -4.2 -61.4Q-5.8 -60.2 -5.8 -57Q-9.4 -58.6 -10.4 -62.4Q-12.8 -66 -12.8 -72Q-12.2 -82 -2.8 -85.2Q3 -86.4 7.6 -83.4Z",
  dark: "M6.6 -79.2Q5 -75.4 1.6 -72Q-1.4 -68.6 -1.6 -62.4Q-1.6 -59 -0.4 -55.8Q-3.4 -57.2 -4.2 -61.4Q-5.8 -60.2 -5.8 -57Q-9.4 -58.6 -10.4 -62.4Q-6.4 -63 -4.6 -67.6Q-2.4 -74 1.6 -76.6Q4.2 -78.2 6.6 -79.2Z",
  spot: "M7.4 -83.4Q3 -86.3 -2.8 -85.1Q-8.4 -83.2 -10.9 -78.8Q-9.4 -75.2 -6.4 -76.6Q-4 -73.2 -1 -75.6Q1.6 -75.4 3.4 -78.4Q5 -78.6 6.6 -79.4Q10 -78 12.4 -75.6Q13.8 -76 13.4 -78.8Q11.4 -82.4 7.4 -83.4Z",
  lite: "M5.4 -82.8Q0.4 -84.4 -4.6 -82Q-7.6 -80.2 -8.6 -77.8Q-4.4 -81 0.4 -81Q3.4 -81.2 5.4 -82.8Z",
  lines: "M6 -80Q0.4 -78 -3 -71.4M-7.6 -74.6Q-9.8 -68.4 -7.4 -60.8M9.2 -78.8Q13.4 -76 14.6 -69.6",
  lock: "M1.2 -73.6Q-4 -69.4 -4.6 -61Q-5 -56 -4.2 -52Q-3.4 -45.6 -5.2 -40Q0.4 -44 0.4 -51.4Q-0.6 -58 -0.2 -64Q0 -69 1.2 -73.6Z", lockL: "M-2.4 -69.6Q-4.4 -66 -4.6 -61Q-5 -56 -4.2 -52Q-3.4 -45.6 -5.2 -40Q0.4 -44 0.4 -51.4Q-0.6 -58 -0.2 -64Q0 -67.4 0.4 -70.4",
};
const RED = { hair: "#fff4ea", dim: "#e3c6bf", thin: "#c08f8c", line: "#6b2830", iris: ["#0f4f5c", "#23a7a3", "#a6f2df"], brow: "#8a3a34", lip: "#d63a34", lash: "#2a1420", liner: "#d8342a", shadow: "rgba(236,104,84,0.42)", cheek: "rgba(240,112,100,0.42)" };
const INK = { hair: "#34334a", dim: "#211f31", thin: "#7a6a58", line: "#14121e", iris: ["#7a3a10", "#e0932a", "#ffe49a"], brow: "#2a2534", lip: "#9c2f45", lash: "#17131f", liner: "#9e2440", shadow: "rgba(150,40,70,0.4)", cheek: "rgba(196,80,96,0.34)" };

/* ---------- 脸 ----------
   脸形收出下巴；眼睛有眼白、瞳仁、睫毛，眼尾一道红往上挑；额头一朵小荷花钿；颧骨上三片鳞；嘴唇有颜色。
   表情看这个人在干什么：平时会眨眼，出手皱眉、眯起来，挨打闭紧，倒下合上，大招好了瞳仁发亮、嘴角带笑 */
const EYE = {
  white: "M-3.7 0.8Q-2.9 -3.7 0.6 -4Q3.5 -3.7 4 -0.4Q3.4 2.8 0.7 3.1Q-2.4 3.1 -3.7 0.8Z",
  lash: "M4.5 -0.7Q3.7 -4.8 0.4 -5Q-2.9 -4.6 -4 -0.8L-7.2 -2.9Q-6.2 0.5 -3.8 1.2Q-2.8 -2.7 0.4 -3.3Q3 -3.3 4.5 -0.7Z",
  liner: "M-3.8 1.4Q-6 1.2 -8.8 -2.2Q-8 2.2 -4.2 3.3Q-1.4 4.6 1.8 3.7Q-1.6 3.8 -3.8 1.4Z",
  shadow: "M4.4 -3.4Q1 -7.4 -3.4 -5.6Q-6.8 -4.4 -8.6 -2.8Q-5.4 -2.6 -4 -1.6Q-2.4 -4.8 0.4 -4.8Q3 -4.6 4.4 -3.4Z",
  shut: "M4 0.8Q0.4 3.6 -3.6 1.2L-7 -0.4Q-5.8 2.6 -3.6 3Q0.6 5 4 0.8Z",
  tight: "M4.2 -3.6L-4.6 0.2L4 2.6Q0.6 0.4 -1.2 0Q1.2 -1 4.2 -3.6Z",
};
function visage(g, C, A, P, W) {
  const s = A.s, st = s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "skill" || st === "aim" || st === "plunge" || !!s.skillPending, hot = !!s.glow && !down && !ouch, bl = (S.an + 1.3) % 3.7, blink = !act && bl < 0.13;
  const open = down || blink ? 0 : s.eyes != null ? s.eyes : 1, x = 8.7, y = -66;
  fill(g, C.skin, "M-8 -73Q-9.4 -61.6 -2 -57.8Q3.6 -55.2 8 -55.6Q11.6 -56.8 12.6 -61Q14 -63.4 13.4 -65.2Q13.4 -70 12.4 -73Q9.6 -79 2 -79Q-6 -79 -8 -73Z"); fill(g, shade(C.skin, "#7a3a24", 0.2), "M-8 -66Q-6.8 -60 -2 -57.8Q3.6 -55.2 8 -55.6Q2.4 -57.8 -0.4 -61.4Q-3 -64.6 -8 -66Z");
  g.fillStyle = W.cheek; g.beginPath(); g.ellipse(6.6, -61.2, 3, 1.7, -0.1, 0, 7); g.fill();
  /* 颧骨上的三片鳞 */ for (const [a, b, c] of [[2.4, -62.2, P.spot[0]], [4.5, -61.2, P.gold[0]], [3, -59.8, P.spot[0]]]) { g.fillStyle = c; g.beginPath(); g.arc(a, b, 1.15, -0.2, PI + 0.2); g.lineTo(a, b - 1.3); g.closePath(); g.fill(); }
  /* 花钿 */ fill(g, P.spot[0], "M9.4 -75.6Q10.9 -73.6 9.6 -71.7Q8.1 -73.4 9.4 -75.6ZM7.7 -74.5Q8.3 -73 8.9 -71.9Q7 -72.4 7.7 -74.5ZM11.5 -74.1Q11.5 -72.8 10.4 -71.8Q10.6 -73.4 11.5 -74.1Z");
  g.save(); g.translate(x, y);
  if (ouch) { fill(g, W.liner, "M-4.8 0.8Q-7 0.6 -8.6 -1.6Q-7.8 2 -4 2.8Q-1.6 3 0 2.6Z"); fill(g, W.lash, EYE.tight); }
  else if (open < 0.35) { fill(g, W.shadow, "M3.8 0.4Q0.6 -3.6 -3.6 -1.6Q-6 -0.8 -7.6 -0.4Q-3 1.6 3.8 0.4Z"); fill(g, W.liner, "M-3.6 2.6Q-6.4 2 -8.6 -0.8Q-7.4 3.4 -3.4 4.2Q-0.6 4.4 1 3.6Z"); fill(g, W.lash, EYE.shut); }
  else {
    const k = act ? 0.78 : min(1, open); fill(g, W.shadow, EYE.shadow); fill(g, W.liner, EYE.liner); if (hot) glow(g, W.iris[2], 1, 0, 9, 0.5); g.save(); g.scale(1, k); fill(g, "#fffaf4", EYE.white);
    const e = (c, a, b, u, v) => { g.fillStyle = c; g.beginPath(); g.ellipse(a, b, u, v, 0, 0, 7); g.fill(); }; e(W.iris[0], 1.1, -0.4, 2.35, 3.2); e(W.iris[1], 1.15, 0.7, 1.85, 2); e(W.iris[2], 1.2, 1.7, 1.2, 0.85); e(hot ? "#fffbe0" : W.lash, 1.2, -0.3, 0.85, 1.5); e("#ffffff", 2.1, -1.7, 0.85, 0.9); e("#ffffff", 0.1, 1.3, 0.42, 0.42);
    g.restore(); g.save(); g.scale(1, k); fill(g, W.lash, EYE.lash); g.restore();
  }
  g.restore();
  /* 眉毛：平时弯弯的，出手往下压，挨打往上皱 */ wisps(g, W.brow, 1.1, act ? "M4.2 -73.2Q8.4 -73 12.4 -69.4" : ouch || down ? "M4.6 -70.6Q8.2 -73.2 12.2 -73" : hot ? "M4.4 -72Q8.4 -75 12.6 -71.4" : "M4.4 -71.6Q8.4 -74.2 12.5 -70.9");
  wisps(g, shade(C.skin, "#7a3a24", 0.45), 0.6, "M12.8 -64.6Q13.7 -63.4 12.4 -63");
  /* 嘴 */ if (ouch || (act && st !== "aim")) { fill(g, "#5a1822", ouch ? "M8.9 -59.8Q10.4 -61.2 12 -59.8Q12 -57.2 10.4 -57.2Q8.9 -57.4 8.9 -59.8Z" : "M8.8 -60Q10.6 -60.6 12.2 -60.2Q11.8 -57.8 10.2 -58Q9 -58.4 8.8 -60Z"); line(g, W.lip, 0.8, ouch ? "M8.9 -59.8Q10.4 -61.2 12 -59.8Q12 -57.2 10.4 -57.2Q8.9 -57.4 8.9 -59.8Z" : "M8.8 -60Q10.6 -60.6 12.2 -60.2Q11.8 -57.8 10.2 -58Q9 -58.4 8.8 -60Z"); }
  else { fill(g, W.lip, hot ? "M8.4 -60.3Q9.8 -59.9 10.6 -60.2Q11.4 -60 12.4 -60.8Q11.6 -58 10 -58.2Q9 -58.6 8.4 -60.3Z" : "M8.8 -59.8Q10 -60.7 10.7 -60.2Q11.4 -60.7 12.3 -59.9Q11.4 -58.2 10.4 -58.2Q9.5 -58.4 8.8 -59.8Z"); g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(10.6, -59, 0.6, 0.28, 0, 0, 7); g.fill(); }
}
/* 衣摆上的红斑：t0～t1 左右，k0～k1 上下 */
function spot(g, K, c, t0, t1, k0, k1) { const N = 10; g.fillStyle = c; g.beginPath(); for (let i = 0; i < N; i++) { const b = i / N * PI * 2, q = 1 + 0.16 * sin(i * 2.7 + t0 * 9), p = K.at((t0 + t1) / 2 + cos(b) * (t1 - t0) / 2 * q, (k0 + k1) / 2 + sin(b) * (k1 - k0) / 2 * q); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); g.fill(); }

addLooks({
  "chaolin-koi": { under: true, th: "koi",
    leg: ["#f3e6de", 5.4, "#b8372a", "#f2bd4c"], arm: (C) => { const P = palOf(C); return { col: P.cloth[0], w: 6, wide: 8.4, trim: P.spot[0], cool: P.id === "a" ? "#8a5a6e" : null }; },
    back(g, C, A) {
      const a = A.s.koi || null, P = palOf(C); S = { P, an: A.an, ready: !!A.s.glow, lives: a ? a.lives : 1, lie: a && a.bed && a.bed.end == null ? min(1, a.bed.t * 2.2) : 0 }; this.leg = P.id === "a" ? ["#f3e6de", 5.4, "#b8372a", "#f2bd4c"] : ["#2a2939", 5.4, "#8f5f1c", "#e9a93c"];
      const w = A.P.cloak * 0.6 + D * 0.4 + 0.24 + A.P.lean * 0.5, lie = S.lie, to = (v, d) => v + (D + d - v) * lie; /* 倒下时尾巴顺着腿铺平 */ tail(g, A, P, A.T(-8.4, -34), to(w + 0.42, 0.06), 43, 15, 0.4); tail(g, A, P, A.T(-6, -32), to(w - 0.02, -0.16), 39, 14, 1.7);
      /* 高高扎起来的长发：一大一小两片，跟鲤鱼尾巴一样越往下越宽、末尾分叉，跑起来、瞬移时往后飘 */
      const h = A.P.hairA, q = A.H(-9.6 + 5 * S.lie, -82), up = (v, d) => v + (D * 3 + d - v) * S.lie; /* 倒下时头发顺着地面散在头顶那边 */ plait(g, A, P, q, up(h - 0.1, 0.04), 42, 12, 0.3, 0.6); plait(g, A, P, q, up(h + 0.42, -0.14), 52, 15, 1.9, 0.56);
    },
    skirt(g, C, A) { const P = S.P; skirt(g, A, P.spot[2], { len: 17.6, out: 4.6, x0: -9.8, x1: 10.8, hem: "wave", n: 5 }); const K = skirt(g, A, P.cloth[0], { len: 15, out: 4, x0: -9.6, x1: 10.6, hem: "wave", n: 5, trim: [P.gold[0], 1.3], folds: [0.34, 0.6] }); spot(g, K, P.spot[0], 0.44, 0.86, 0.16, 0.72); spot(g, K, P.spot[0], 0.06, 0.3, 0.52, 0.9); spot(g, K, P.spot[1], 0.54, 0.7, 0.26, 0.42); K.fold(0.6, P.spot[2], 1.1, 0.3, 0.95); },
    torso(g, C) { const P = S.P; shaded(g, P.cloth[0], "M-9.4 -27.6Q-7.4 -38 -8.4 -56L9.4 -56Q8.6 -38 10.6 -27.6Z"); fill(g, P.spot[0], "M-8 -47Q-3.4 -50 0.4 -45Q2.4 -41 -1.4 -38.4L-8.6 -38Z"); fill(g, C.skin, "M2.2 -56.4L9.4 -56.4L6.4 -49Z"); line(g, P.gold[0], 1.4, "M2 -56.2L6.4 -48.2L9.4 -55M6.4 -48.2L6.6 -38"); fill(g, P.spot[2], "M-9.6 -37.8h20.4v6.4h-20.4z"); fill(g, P.spot[0], "M-9.6 -37.8h20.4v4.6h-20.4z"); line(g, P.gold[0], 1, "M-9.4 -37.4h20M-9.6 -31.8h20.4"); dot(g, P.gold[2], 5.2, -34.6, 3.9); dot(g, P.gold[0], 5.2, -34.8, 3.1); dot(g, P.water[0], 5.2, -34.8, 1.8); dot(g, "#ffffff", 4.6, -35.4, 0.6); },
    head(g, C, A) {
      const P = S.P, W = P.id === "a" ? RED : INK, live = S.lives > 0; fill(g, W.line, HAIR.backL); fill(g, W.dim, HAIR.back); visage(g, C, A, P, W);
      line(g, W.line, 1.7, HAIR.top); fill(g, W.hair, HAIR.top); fill(g, W.dim, HAIR.dark); fill(g, P.spot[0], HAIR.spot); fill(g, P.spot[1], HAIR.lite); wisps(g, W.thin, 0.9, HAIR.lines);
      /* 耳朵像一片鱼鳍：三根鳍骨，外沿是红的 */
      g.save(); g.translate(-1.6, 0.4);
      fill(g, W.line, "M-1.8 -61Q-1 -65.6 -2.4 -69.4Q-8.6 -73.4 -18 -75.2L-14.2 -70.4L-17.4 -67.6L-12.8 -66L-13.4 -62.4Q-6 -60.4 -1.8 -61Z"); fill(g, P.spot[0], "M-2.8 -62Q-2 -65.6 -3.2 -68.6Q-8.6 -72 -15.8 -73.7L-12.7 -69.8L-15.4 -67.4L-11.6 -65.4L-12.2 -63Q-6.6 -61.4 -2.8 -62Z"); fill(g, C.skin, "M-2.8 -62Q-2 -65.6 -3.2 -68.6Q-6.8 -70.8 -10.4 -71.8Q-9.8 -69.2 -10.2 -67.4Q-8.8 -66 -9 -62.4Q-5.4 -61.7 -2.8 -62Z"); wisps(g, P.spot[1], 0.7, "M-5 -67.4Q-9 -69.8 -14 -72.4M-5 -66Q-9 -66.6 -13.6 -67.2M-5 -64.6Q-8 -63.8 -11.2 -63.6"); fill(g, shade(C.skin, "#7a3a24", 0.32), "M-3.8 -64Q-3.4 -66 -4.4 -67.2Q-6.8 -68.2 -8.4 -68.4Q-7 -65.2 -3.8 -64Z");
      g.restore();
      dot(g, P.gold[0], -7, -60.4, 1.5); line(g, P.spot[0], 1.4, "M-7 -59.2L-7.6 -55.4");
      /* 荷花别在扎头发的地方：下面垫一片小荷叶 */
      const l = S.lie; if (live) glow(g, P.lotus[0], -10, -84, 13, 0.4 + 0.1 * sin(S.an * 3)); fill(g, P.leaf[2], "M-17.4 -80.4Q-15 -87.8 -7 -87.2Q-1.4 -85 -3.4 -79.4Q-10.4 -76 -17.4 -80.4Z"); fill(g, P.leaf[0], "M-16.4 -80.6Q-14 -86.8 -7.2 -86.2Q-2.6 -84.2 -4.2 -79.8Q-10.4 -77 -16.4 -80.6Z"); line(g, P.leaf[1], 0.8, "M-9.6 -81L-14.4 -81.4M-9.6 -81L-11 -85.2M-9.6 -81L-5.6 -84"); lotus(g, P, -9.6 + 3 * l, -79.4 - 2 * l, live ? 0.42 : 0.36, live ? 1 : 0, -0.36 + 0.5 * l);
    },
    chin(g, C, A) { const P = S.P, W = P.id === "a" ? RED : INK, k = clamp(-0.12 * A.run + 0.03 * sin(S.an * 2.2) - A.P.lean * 0.6, -0.4, 0.4); g.save(); g.translate(-1.4, -70); g.rotate(k); g.translate(1.4, 70); line(g, W.line, 1.7, HAIR.lockL); fill(g, W.hair, HAIR.lock); fill(g, W.dim, "M-1.4 -71.4Q-4.2 -68 -4.6 -61Q-5 -56 -4.2 -52Q-3.4 -45.6 -5.2 -40Q-2.4 -46 -2.6 -52Q-3.6 -62 -1.4 -71.4Z"); fill(g, P.spot[0], "M-4.8 -57.4Q-2.6 -58.4 -0.5 -57L0.4 -51.4Q0.4 -44 -5.2 -40Q-3.4 -45.6 -4.2 -52Q-4.8 -55 -4.8 -57.4Z"); fill(g, P.spot[1], "M-1.4 -55.6Q-0.4 -51.4 -1.6 -46.6Q-2.4 -51 -1.4 -55.6Z"); fill(g, W.line, "M-5.6 -60.8L0.4 -60L0.6 -56.4L-5.4 -57Z"); fill(g, P.gold[0], "M-5 -60L-0.1 -59.3L0 -57.3L-4.8 -57.9Z"); wisps(g, P.gold[1] || "#fff3c0", 0.5, "M-4.6 -59.4Q-2.4 -59.2 -0.4 -58.8"); g.restore(); },
    over(g) { g.drawImage(capePic(S.P), -18, -63, 36, 28); },
    weapon(g, C, tip, pose) { /* 一枝荷花：杆子有点弯，半腰一片卷着的小荷叶。手在 18 */
      const P = S.P, e = 18 - (pose && pose.tail != null ? pose.tail : 13), o = S.ready ? 1 : 0, L = P.leaf; g.shadowBlur = 0; g.shadowColor = "transparent";
      for (const [c, w, x, y] of [[L[2], 5, 0, 0], [L[0], 3.2, 0, 0], [L[1], 1, 0.7, 2], [P.gold[0], 5.4, 0, -99]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, e + max(0, y)); if (y < 0) g.lineTo(0, e + 1.4); else g.quadraticCurveTo(x - 2.4, (e + tip) / 2, x, tip - 5 - y); g.stroke(); }
      fill(g, L[2], `M-1 ${tip - 14}Q8.4 ${tip - 17} 10 ${tip - 8}Q3.4 ${tip - 7.6} -1 ${tip - 14}Z`); fill(g, L[1], `M0 ${tip - 13.6}Q7 ${tip - 15.6} 8.8 ${tip - 9}Q3.6 ${tip - 9} 0 ${tip - 13.6}Z`); line(g, P.spot[0], 2, `M-2 22.6L2 24.2M-2 25L2 26.6`);
      if (S.ready) glow(g, P.lotus[0], 0, tip + 6, 22, 0.75 + 0.15 * sin(S.an * 5)); lotus(g, P, 0, tip - 5.4, o ? 0.54 : 0.62, o, PI);
    } }
});
