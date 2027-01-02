/* 皮肤「锦鲤」（潮琳，2026-12-31）。代号 koi，登记名 chaolin-koi。骨架、动作、判定都不动，只换样子、拿法和特效。
   一条丹顶红白锦鲤的样子：象牙白的长发高高扎起，头顶一大块红；脸是潮琳自己的脸，只在眼角点一点红，腮边两片小鳞；尖耳朵外沿镶一圈小鱼鳍；披肩是一片压一片的鱼鳞；袖口像胸鳍，腰后拖着两片会飘的长尾巴。
   玉头潮杖换成一枝荷花：平时是花苞，大招能放了就开。头发是重画的（HAIR），脸照平滑版那张来（visage）。
   头上那朵荷花看 a.lives（归潮还能不能用）：开着 = 还能用，花苞 = 用掉了。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 koi-chaolin-fx.js，拿法在 holds.js 的 "chaolin-koi"。 */
import { addLooks, fill, line, dot, shaded, cloth, strand, skirt, face, eye, SHADE } from "./rig-looks.js?v=1798858842";
import { wisps, shade, longEar, blush, lips } from "./hair.js?v=1798858842";
import { palOf, lotus, glow, pic } from "./koi-chaolin-fx.js?v=1798858842";
import { koiHold, koiSway } from "./koi-chaolin-moves.js?v=1798858842"; /* 小动作 */

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v));
let S = { P: palOf(null), an: 0, ready: false, lives: 1, lie: 0, a: null }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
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
   换掉了潮琳原来到下巴的短发：象牙白的长发高高扎起，头顶一大块红（丹顶），额前左右分开，发际线跟潮琳原来的一样低，耳前垂一长绺，用金环束着。对手是墨色的头发、金色的斑 */
const HAIR = {
  back: "M3 -83Q-9 -85.6 -13.8 -77Q-16.6 -67 -13.4 -59Q-10.6 -53.8 -5 -54.4Q-2 -56.6 -1 -62L4 -76Z", backL: "M4 -84Q-9.4 -86.8 -14.7 -77.4Q-17.7 -67 -14.3 -58.4Q-11 -52.6 -4.6 -53.4Q-1 -56 0 -62L5 -76Z",
  top: "M7.6 -83.4Q13.8 -81.8 15.6 -76Q17.6 -71 16.4 -66.4Q15.4 -69.4 14 -71.8Q12.4 -75.2 8.6 -75.7Q5.4 -74 2.4 -70.8Q-1 -67.8 -1.6 -62.4Q-1.6 -59 -0.4 -55.8Q-3.4 -57.2 -4.2 -61.4Q-5.8 -60.2 -5.8 -57Q-9.4 -58.6 -10.4 -62.4Q-12.8 -66 -12.8 -72Q-12.2 -82 -2.8 -85.2Q3 -86.4 7.6 -83.4Z",
  dark: "M8.6 -75.7Q5.4 -74 2.4 -70.8Q-1 -67.8 -1.6 -62.4Q-1.6 -59 -0.4 -55.8Q-3.4 -57.2 -4.2 -61.4Q-5.8 -60.2 -5.8 -57Q-9.4 -58.6 -10.4 -62.4Q-6.4 -63 -4.6 -67.6Q-2 -73.4 2.4 -75.4Q5.6 -76.4 8.6 -75.7Z",
  spot: "M7.4 -83.4Q3 -86.3 -2.8 -85.1Q-8.4 -83.2 -10.9 -78.8Q-9.4 -75.2 -6.4 -76.6Q-4 -73.2 -1 -75.6Q1.6 -75.4 3.4 -78.4Q5.4 -77.6 7.4 -77.8Q10.6 -77.2 12.6 -75Q13.8 -76 13.4 -78.8Q11.4 -82.4 7.4 -83.4Z",
  lite: "M5.4 -82.8Q0.4 -84.4 -4.6 -82Q-7.6 -80.2 -8.6 -77.8Q-4.4 -81 0.4 -81Q3.4 -81.2 5.4 -82.8Z",
  lines: "M6.4 -78Q0.6 -76.6 -2.6 -70.6M-7.6 -74.6Q-9.8 -68.4 -7.4 -60.8M9.2 -78.8Q13.4 -76 14.6 -69.6",
  lock: "M1.2 -73.6Q-4 -69.4 -4.6 -61Q-5 -56 -4.2 -52Q-3.4 -45.6 -5.2 -40Q0.4 -44 0.4 -51.4Q-0.6 -58 -0.2 -64Q0 -69 1.2 -73.6Z", lockL: "M-2.4 -69.6Q-4.4 -66 -4.6 -61Q-5 -56 -4.2 -52Q-3.4 -45.6 -5.2 -40Q0.4 -44 0.4 -51.4Q-0.6 -58 -0.2 -64Q0 -67.4 0.4 -70.4",
};
const RED = { hair: "#fff4ea", dim: "#e3c6bf", thin: "#c08f8c", line: "#6b2830", iris: "#2f8f92", liner: "#d8342a" };
const INK = { hair: "#34334a", dim: "#211f31", thin: "#7a6a58", line: "#14121e", iris: "#c98a2c", liner: "#9e2440" };

/* ---------- 脸 ----------
   就是潮琳自己的脸：脸形、眼睛、眉毛、腮红、嘴都跟平滑版那张一模一样（rig-looks.js 的 chaolin），别放大眼睛、别加浓妆、别画厚嘴唇。
   只加一点：眼睛底下透一点水色，眼角一小道红，腮边两片小鳞；尖耳朵也是原来的，只在外沿镶一圈鱼鳍。
   表情都在这张脸上动一点：平时会眨眼；出手眼皮和眉毛压低；挨打、倒下闭上眼；大招好了眼里亮一下，嘴角往上 */
const SOFT = { w: 1.8, h: 2.4, shine: 0.64, lid: [0.56, 0.8, 1], lash: true }, KEEN = { ...SOFT, lid: [0.42, 0.42, 0.4] };
const scaleAt = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, -0.2, PI + 0.2); g.lineTo(x, y - r * 1.2); g.closePath(); g.fill(); };
function visage(g, C, A, P, W) {
  const s = A.s, st = s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "skill" || st === "aim" || st === "plunge" || !!s.skillPending, hot = !!s.glow && !down && !ouch && !act, bl = (S.an + 1.3) % 3.7, a = S.a, mood = !act && !ouch && !down && a ? a.mood : null, blink = !act && mood !== "hold" && bl < 0.13;
  const open = down || ouch || blink || mood === "rest" ? 0 : s.eyes != null ? s.eyes : 1, x = 9 + (a && !act ? a.look : 0) * 0.9, y = -66.6 + (a && !act ? a.lookY : 0) * 0.7; /* 小动作时眼睛跟着水珠、蜻蜓看；mood：rest 闭眼笑、smile 笑、hold 屏住气、blow 吹气 */
  face(g, C); blush(g, 6, -61.6, 0.3); scaleAt(g, P.spot[0], 2.9, -63.4, 0.95); scaleAt(g, P.gold[0], 4.5, -62.3, 0.8);
  if (open < 0.35) { wisps(g, W.liner, 0.8, "M7 -65.7Q5.2 -65.6 4.2 -66.9"); line(g, "#1b1830", 1.4, ouch ? `M${x - 2.6} ${y - 0.2}Q${x} ${y + 1.6} ${x + 2.4} ${y}` : `M${x - 2.4} ${y + 0.4}Q${x} ${y + 1.8} ${x + 2.2} ${y + 0.3}`); }
  else { wisps(g, W.liner, 0.85, "M7.4 -66.3Q5.3 -66.1 4 -67.7"); if (hot) glow(g, W.iris, x, y, 6, 0.4); eye(g, A, { ...(act ? KEEN : SOFT), x, y }); g.fillStyle = W.iris; g.beginPath(); g.ellipse(x + 0.05, y + 1.35, 1.12, 0.62, 0, 0, 7); g.fill(); if (hot) dot(g, "#ffffff", x - 0.5, y + 0.9, 0.38); }
  wisps(g, shade(C.hair, "#120c1e", 0.2), 1.1, act ? "M5.2 -71.8Q8.4 -72.4 11.8 -70.3" : ouch ? "M5.2 -70.6Q8.2 -72.6 11.4 -72.2" : "M5.4 -71.4Q8.4 -73 11.6 -71.6");
  if (ouch) wisps(g, LIP, 0.9, "M9.7 -59.3Q10.7 -60.3 11.7 -59.6"); else if (mood === "blow") { dot(g, LIP, 11.4, -60, 1.15); } else if (mood === "hold") wisps(g, LIP, 0.9, "M10 -60Q10.8 -60.5 11.6 -60"); else if (hot || mood) wisps(g, LIP, 0.9, "M9.2 -60.4Q10.6 -58.9 12 -60.3"); else if (act) wisps(g, LIP, 0.9, "M9.7 -59.8Q10.7 -59.7 11.8 -60.1"); else lips(g);
}
const LIP = "rgba(150,56,54,0.85)";
/* 衣摆上的红斑：t0～t1 左右，k0～k1 上下 */
function spot(g, K, c, t0, t1, k0, k1) { const N = 10; g.fillStyle = c; g.beginPath(); for (let i = 0; i < N; i++) { const b = i / N * PI * 2, q = 1 + 0.16 * sin(i * 2.7 + t0 * 9), p = K.at((t0 + t1) / 2 + cos(b) * (t1 - t0) / 2 * q, (k0 + k1) / 2 + sin(b) * (k1 - k0) / 2 * q); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); g.fill(); }

addLooks({
  "chaolin-koi": { under: true, th: "koi",
    leg: ["#f3e6de", 5.4, "#b8372a", "#f2bd4c"], arm: (C) => { const P = palOf(C); return { col: P.cloth[0], w: 6, wide: 8.4, trim: P.spot[0], cool: P.id === "a" ? "#8a5a6e" : null }; },
    back(g, C, A) {
      const a = A.s.koi || null, P = palOf(C); S = { P, an: A.an, ready: !!A.s.glow, lives: a ? a.lives : 1, lie: a && a.bed && a.bed.end == null ? min(1, a.bed.t * 2.2) : 0, a }; this.leg = P.id === "a" ? ["#f3e6de", 5.4, "#b8372a", "#f2bd4c"] : ["#2a2939", 5.4, "#8f5f1c", "#e9a93c"];
      const w = A.P.cloak * 0.6 + D * 0.4 + 0.24 + A.P.lean * 0.5, lie = S.lie, to = (v, d) => v + (D + d - v) * lie; /* 倒下时尾巴顺着腿铺平 */ tail(g, A, P, A.T(-8.4, -34), to(w + 0.42 + koiSway(a, 0), 0.06), 43, 15, 0.4); tail(g, A, P, A.T(-6, -32), to(w - 0.02 + koiSway(a, 1), -0.16), 39, 14, 1.7);
      /* 高高扎起来的长发：一大一小两片，跟鲤鱼尾巴一样越往下越宽、末尾分叉，跑起来、瞬移时往后飘 */
      const h = A.P.hairA, q = A.H(-9.6 + 5 * S.lie, -82), up = (v, d) => v + (D * 3 + d - v) * S.lie; /* 倒下时头发顺着地面散在头顶那边 */ plait(g, A, P, q, up(h - 0.1 + 0.3 * koiSway(a, 1), 0.04), 42, 12, 0.3, 0.6); plait(g, A, P, q, up(h + 0.42 + 0.3 * koiSway(a, 0), -0.14), 52, 15, 1.9, 0.56);
    },
    skirt(g, C, A) { const P = S.P; skirt(g, A, P.spot[2], { len: 17.6, out: 4.6, x0: -9.8, x1: 10.8, hem: "wave", n: 5 }); const K = skirt(g, A, P.cloth[0], { len: 15, out: 4, x0: -9.6, x1: 10.6, hem: "wave", n: 5, trim: [P.gold[0], 1.3], folds: [0.34, 0.6] }); spot(g, K, P.spot[0], 0.44, 0.86, 0.16, 0.72); spot(g, K, P.spot[0], 0.06, 0.3, 0.52, 0.9); spot(g, K, P.spot[1], 0.54, 0.7, 0.26, 0.42); K.fold(0.6, P.spot[2], 1.1, 0.3, 0.95); },
    torso(g, C) { const P = S.P; shaded(g, P.cloth[0], "M-9.4 -27.6Q-7.4 -38 -8.4 -56L9.4 -56Q8.6 -38 10.6 -27.6Z"); fill(g, P.spot[0], "M-8 -47Q-3.4 -50 0.4 -45Q2.4 -41 -1.4 -38.4L-8.6 -38Z"); fill(g, C.skin, "M2.2 -56.4L9.4 -56.4L6.4 -49Z"); line(g, P.gold[0], 1.4, "M2 -56.2L6.4 -48.2L9.4 -55M6.4 -48.2L6.6 -38"); fill(g, P.spot[2], "M-9.6 -37.8h20.4v6.4h-20.4z"); fill(g, P.spot[0], "M-9.6 -37.8h20.4v4.6h-20.4z"); line(g, P.gold[0], 1, "M-9.4 -37.4h20M-9.6 -31.8h20.4"); dot(g, P.gold[2], 5.2, -34.6, 3.9); dot(g, P.gold[0], 5.2, -34.8, 3.1); dot(g, P.water[0], 5.2, -34.8, 1.8); dot(g, "#ffffff", 4.6, -35.4, 0.6); },
    head(g, C, A) {
      const P = S.P, W = P.id === "a" ? RED : INK, live = S.lives > 0; fill(g, W.line, HAIR.backL); fill(g, W.dim, HAIR.back); visage(g, C, A, P, W);
      line(g, W.line, 1.7, HAIR.top); fill(g, W.hair, HAIR.top); fill(g, W.dim, HAIR.dark); fill(g, P.spot[0], HAIR.spot); fill(g, P.spot[1], HAIR.lite); wisps(g, W.thin, 0.9, HAIR.lines);
      /* 耳朵还是潮琳的尖耳朵，外沿镶一圈小鱼鳍 */
      g.save(); g.translate(-1.8, 0.2); fill(g, W.line, "M-2.4 -61.2Q-1.4 -65.4 -2.8 -69.2Q-8.6 -72.6 -17.6 -73.2L-14.6 -69.8L-15.6 -66.8L-11.8 -65.4L-11 -62Q-6 -60.8 -2.4 -61.2Z"); fill(g, P.spot[0], "M-2.8 -62Q-2 -65.4 -3.2 -68.6Q-8.4 -71.6 -15.8 -72.4L-13.4 -69.6L-14.2 -67.4L-10.8 -66L-10 -62.7Q-6 -61.7 -2.8 -62Z"); longEar(g, C.skin); g.restore();
      dot(g, P.gold[0], -7, -60.4, 1.5); line(g, P.spot[0], 1.4, "M-7 -59.2L-7.6 -55.4");
      /* 荷花别在扎头发的地方：下面垫一片小荷叶 */
      const l = S.lie; if (live) glow(g, P.lotus[0], -10, -84, 13, 0.4 + 0.1 * sin(S.an * 3)); fill(g, P.leaf[2], "M-17.4 -80.4Q-15 -87.8 -7 -87.2Q-1.4 -85 -3.4 -79.4Q-10.4 -76 -17.4 -80.4Z"); fill(g, P.leaf[0], "M-16.4 -80.6Q-14 -86.8 -7.2 -86.2Q-2.6 -84.2 -4.2 -79.8Q-10.4 -77 -16.4 -80.6Z"); line(g, P.leaf[1], 0.8, "M-9.6 -81L-14.4 -81.4M-9.6 -81L-11 -85.2M-9.6 -81L-5.6 -84"); lotus(g, P, -9.6 + 3 * l, -79.4 - 2 * l, live ? 0.42 : 0.36, live ? 1 : 0, -0.36 + 0.5 * l + (S.a && S.a.wig ? 0.3 * S.a.wig * sin(S.an * 15) : 0));
    },
    chin(g, C, A) { const P = S.P, W = P.id === "a" ? RED : INK, k = clamp(-0.12 * A.run + 0.03 * sin(S.an * 2.2) - A.P.lean * 0.6, -0.4, 0.4); g.save(); g.translate(-1.4, -70); g.rotate(k); g.translate(1.4, 70); line(g, W.line, 1.7, HAIR.lockL); fill(g, W.hair, HAIR.lock); fill(g, W.dim, "M-1.4 -71.4Q-4.2 -68 -4.6 -61Q-5 -56 -4.2 -52Q-3.4 -45.6 -5.2 -40Q-2.4 -46 -2.6 -52Q-3.6 -62 -1.4 -71.4Z"); fill(g, P.spot[0], "M-4.8 -57.4Q-2.6 -58.4 -0.5 -57L0.4 -51.4Q0.4 -44 -5.2 -40Q-3.4 -45.6 -4.2 -52Q-4.8 -55 -4.8 -57.4Z"); fill(g, P.spot[1], "M-1.4 -55.6Q-0.4 -51.4 -1.6 -46.6Q-2.4 -51 -1.4 -55.6Z"); fill(g, W.line, "M-5.6 -60.8L0.4 -60L0.6 -56.4L-5.4 -57Z"); fill(g, P.gold[0], "M-5 -60L-0.1 -59.3L0 -57.3L-4.8 -57.9Z"); wisps(g, P.gold[1] || "#fff3c0", 0.5, "M-4.6 -59.4Q-2.4 -59.2 -0.4 -58.8"); g.restore(); },
    over(g) { g.drawImage(capePic(S.P), -18, -63, 36, 28); },
    hold(g, C, A, fh, bh) { /* 小动作手边的东西；理头发时后手要盖在头发前面，再画一遍 */
      const a = S.a; if (!a || A.s.st !== "idle") return; const q = A.P.wpn + A.P.lean, c = a.act; if (c && c.id === "preen") { const k = clamp((c.w - 0.5) * 2, 0, 1), P = S.P, E = A.T(-14.6, -53.5), l = Math.hypot(bh[0] - E[0], bh[1] - E[1]) || 1, u = [(bh[0] - E[0]) / l, (bh[1] - E[1]) / l], at = (d, n) => [bh[0] - u[0] * d + u[1] * n, bh[1] - u[1] * d - u[0] * n], lo = at(3.4, -7), up = at(2.6, 3), d = `M${E[0] - u[1] * 3} ${E[1] + u[0] * 3}L${up[0]} ${up[1]}L${lo[0]} ${lo[1]}Q${E[0] - 5} ${E[1] - 4} ${E[0] - 3} ${E[1] + 2}Z`; if (k > 0) { g.save(); g.globalAlpha *= k; line(g, P.cloth[2], 1.8, d); fill(g, P.cloth[0], d); line(g, P.spot[0], 2, `M${up[0]} ${up[1]}L${lo[0]} ${lo[1]}`); dot(g, C.skin, bh[0], bh[1], 2.9); g.restore(); } }
      koiHold(g, a, fh, [fh[0] + cos(q) * 37, fh[1] + sin(q) * 37]); },
    weapon(g, C, tip, pose) { /* 一枝荷花：杆子有点弯，半腰一片卷着的小荷叶。手在 18 */
      const P = S.P, e = 18 - (pose && pose.tail != null ? pose.tail : 13), o = S.ready ? 1 : 0, L = P.leaf; g.shadowBlur = 0; g.shadowColor = "transparent";
      for (const [c, w, x, y] of [[L[2], 5, 0, 0], [L[0], 3.2, 0, 0], [L[1], 1, 0.7, 2], [P.gold[0], 5.4, 0, -99]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, e + max(0, y)); if (y < 0) g.lineTo(0, e + 1.4); else g.quadraticCurveTo(x - 2.4, (e + tip) / 2, x, tip - 5 - y); g.stroke(); }
      fill(g, L[2], `M-1 ${tip - 14}Q8.4 ${tip - 17} 10 ${tip - 8}Q3.4 ${tip - 7.6} -1 ${tip - 14}Z`); fill(g, L[1], `M0 ${tip - 13.6}Q7 ${tip - 15.6} 8.8 ${tip - 9}Q3.6 ${tip - 9} 0 ${tip - 13.6}Z`); line(g, P.spot[0], 2, `M-2 22.6L2 24.2M-2 25L2 26.6`);
      if (S.ready) glow(g, P.lotus[0], 0, tip + 6, 22, 0.75 + 0.15 * sin(S.an * 5)); lotus(g, P, 0, tip - 5.4, o ? 0.54 : 0.62, o, PI);
    } }
});
