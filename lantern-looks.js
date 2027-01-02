/* 皮肤「灯芯」（未结，2026-12-29 开工、12-30 做完）。代号 wick，登记名 weijie-wick。骨架、动作、判定都不动，只换样子、拿法和特效。
   莉鸣给他取名未结，希望他永不结束；这身是守夜的灯芯：炭色夜行衣，灯金的领子、腰带；下摆像烧着的纸边，一圈火星慢慢往上爬。
   银白的头发用灯芯绳束着，发梢烧焦了一截，尖上还红着。腰上挂一盏纸灯：存着第二条命就亮，用掉了就灭。细剑是一根灯芯，尖上一直有一小朵火。
   残血（a.wear 0~1，说明在 lantern-fx.js）：银白的头发越烧越短，衣摆焦了一截、一线火往上爬，剑上白的那段灯芯烧黑了，尖上的火越来越小，脸上蹭了灰。
   原来的蓝长衣、浅色围巾一样都不留。这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 lantern-fx.js，拿法在 holds.js 的 "weijie-wick"。 */
import { addLooks, fill, line, dot, shaded, strand, skirt, face, cap } from "./rig-looks.js?v=1798848859";
import { drawLantern, glow, flame, WICK } from "./lantern-fx.js?v=1798848859";

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const N = WICK.coal, G = WICK.gold, HAIR = ["#dfe3ee", "#ffffff", "#979db6"], BURN = "#2c2526";
let S = { a: null, an: 0, down: false, ready: false, wear: 0, base: null }; /* down：火灭着。每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

addLooks({
  "weijie-wick": { thin: true, th: "wick", hand: "#2b2624",
    leg: ["#2a2522", 5.8, "#191615", G[2]], arm: () => ({ col: N[0], w: 6.4, cuff: G[0] }),
    back(g, C, A) {
      S = { a: A.s.wick || null, wear: (A.s.wick && A.s.wick.wear) || 0, base: g.getTransform(), an: A.an, ready: !!A.s.glow, down: A.s.st === "ko" || A.s.st === "dead" || !!(A.s.wick && A.s.wick.dark) };
      /* 束起来的长发：最底下一绺烧焦的，露出一截黑梢，梢上还红着 */
      const w = S.wear, p = A.H(-9, -72), a = A.P.hairA + 0.02, o = { wave: 0.16, curl: 0.15 }; strand(g, A, S.down ? "#4a3a36" : WICK.ember, p, a + 0.06, 46, 6.4, 2.6, o); strand(g, A, BURN, p, a + 0.06, 43, 7.4, 3.6, o); strand(g, A, HAIR[2], p, a - 0.05, 34 - 13 * w, 7.8, 4, o); strand(g, A, HAIR[0], p, a + 0.08, 34 - 14 * w, 7.6, 3, o); strand(g, A, HAIR[1], p, a + 0.12, 22 - 9 * w, 2.4, 1, o);
      /* 灯芯绳搭成的长巾：两条尾巴，里面透着灯金 */
      strand(g, A, G[2], A.T(-6, -54), A.P.cloak + 0.2, 34, 6.4, 7, { wave: 0.2, ph: 1.3, folds: [0.5] }); strand(g, A, G[0], A.T(-6, -55), A.P.cloak + 0.42, 42, 6.8, 7.4, { wave: 0.2, trim: [N[2], 2], folds: [0.5] });
    },
    skirt(g, C, A) {
      const t = A.an, hot = S.down ? "#5a3a2c" : WICK.ember; skirt(g, A, "#b0611f", { len: 19, out: 2, trim: [G[2], 1.4] }); /* 里子是灯火的颜色 */
      const K = skirt(g, A, N[0], { len: 22, out: 3.8, hem: "scallop", n: 5, trim: [hot, 2.4], slit: [0.6, 0.5] }); if (!S.down) { g.fillStyle = WICK.core; g.beginPath(); for (let i = 0; i < 7; i++) { const u = (t * 0.55 + i * 0.37) % 1, q = K.at(0.08 + 0.13 * i, 0.98 - u * 0.36), r = 1.25 * (1 - u); g.moveTo(q[0] + r, q[1]); g.arc(q[0], q[1], r, 0, 7); } g.fill(); } /* 火星顺着衣摆往上爬 */
      if (S.wear > 0.03) { /* 残血：衣摆焦了一截，一线火往上爬 */
        const w = S.wear, M = 10, up = (i) => 1 - w * (0.38 + 0.17 * (i % 2) + 0.08 * sin(i * 2.3)), edge = () => { for (let i = 0; i <= M; i++) { const q = K.at(0.02 + 0.96 * i / M, up(i)); g[i ? "lineTo" : "moveTo"](q[0], q[1]); } };
        g.beginPath(); edge(); for (let i = M; i >= 0; i--) { const q = K.at(0.02 + 0.96 * i / M, 0.97); g.lineTo(q[0], q[1]); } g.closePath(); g.fillStyle = "#171110"; g.fill(); g.lineJoin = "round"; for (const [c, z] of S.down ? [["#5a3a2c", 1.4]] : [[WICK.ember, 2.8], [WICK.core, 1]]) { g.strokeStyle = c; g.lineWidth = z * Math.min(1, w * 2); g.beginPath(); edge(); g.stroke(); } if (!S.down) for (let i = 1; i < M; i += 2) { const q = K.at(0.02 + 0.96 * i / M, up(i)); flame(g, q[0], q[1] + 1, (6.5 + 3.5 * Math.abs(sin(i * 5.1))) * w, 2.7 * Math.min(1, w * 1.5), -PI / 2 - 0.25 * A.run, t, i); }
      }
      K.fold(0.34, N[1], 1.2, 0.1, 0.72); K.fold(0.8, N[1], 1.2, 0.1, 0.72);
      /* 腰边的纸灯：跟着步子晃 */
      const o = A.T(-8.4, -33), sw = sin(t * (2.4 + A.run * 7)) * (0.1 + 0.22 * A.run) + A.run * 0.5 - A.P.lean * 0.3, l = 6; g.strokeStyle = G[2]; g.lineWidth = 1.4; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(o[0] - sin(sw) * l, o[1] + cos(sw) * l); g.stroke();
      const s = S.a, lit = S.down ? 0 : s ? (s.life || s.hot > 0 ? 1 : s.used ? 0.12 : 0.62) : 0.8; drawLantern(g, o[0] - sin(sw) * (l + 8), o[1] + cos(sw) * (l + 8), 7.6, sw, lit);
    },
    torso(g) {
      shaded(g, N[0], "M-11 -28L-10.4 -56L11 -56L12.6 -28Z"); fill(g, N[1], "M5.2 -55L10.4 -55.4L11.4 -37L5.8 -37Z"); fill(g, "#b0611f", "M2.2 -56L5.4 -56L6 -36L3.4 -36Z"); line(g, G[0], 1.7, "M5.4 -55.4L6 -36.4"); /* 斜襟，露一线灯火色的里子 */
      for (const y of [-48.6, -43]) { line(g, G[1], 1.5, `M2.4 ${y}L9 ${y - 0.6}`); dot(g, G[0], 9.4, y - 0.7, 1.5); }
      fill(g, N[2], "M-11.8 -37h25v7.4h-25z"); fill(g, G[0], "M-11.6 -36.2h24.6v4.8h-24.6z"); line(g, G[1], 1, "M-11 -35.4h23.4"); line(g, G[2], 1, "M-8 -36L-5.4 -31.6M-3 -36L-0.4 -31.6M8.4 -36L11 -31.6"); /* 腰带是搓成股的灯芯绳 */
      g.strokeStyle = N[2]; g.lineWidth = 3.6; g.beginPath(); g.arc(3.6, -33.8, 3.5, -2, 3.2); g.stroke(); g.strokeStyle = G[1]; g.lineWidth = 1.8; g.stroke(); /* 扣子：一个没合上的圈 */
    },
    head(g, C, A) {
      const D = { ...C, hair: HAIR[0] }; face(g, D); if (S.wear > 0.2) { g.fillStyle = `rgba(46,34,34,${0.42 * Math.min(1, S.wear * 1.4)})`; g.beginPath(); g.ellipse(4.4, -62.6, 2.7, 1.3, -0.5, 0, 7); g.ellipse(2.6, -60.8, 1.7, 0.9, -0.4, 0, 7); g.fill(); } /* 残血：脸上蹭的灰 */
      if (A.s.eyes != null && A.s.eyes < 0.3) line(g, "#2a1d1c", 1.4, "M6.2 -67Q8.6 -65.8 10.8 -67.1"); else { fill(g, "#2b1c1a", "M6.6 -67.6Q6.8 -70.6 8.8 -70.6Q10.7 -70.6 10.8 -67.6Q10.8 -64.8 8.8 -64.7Q6.7 -64.8 6.6 -67.6Z"); fill(g, WICK.flame, "M7.1 -66.7Q8.8 -64 10.5 -66.7Q9.8 -65.1 8.8 -65.1Q7.8 -65.1 7.1 -66.7Z"); dot(g, "#ffffff", 9.4, -69, 0.95); line(g, "#6d7390", 1.5, "M5.4 -72.2L11.4 -73"); } /* 眼睛里映着灯 */
      line(g, "#a8644c", 1.1, "M9.2 -61L11.8 -61.3");
      cap(g, D); fill(g, HAIR[2], "M-12.4 -70L-13 -55.4L-8.6 -59.4L-6.6 -56.6L-3.8 -64L-3.4 -72Z"); fill(g, HAIR[0], "M-11.8 -72L-11.6 -58.6L-7.6 -62.6L-5.4 -60.6L-3 -72Z"); /* 鬓角 */
      fill(g, HAIR[2], "M-2 -80L16.4 -73.6L12.6 -73.4L12 -68.4L8 -72.6L5 -66.6L1.6 -72.4L-1.6 -68Z"); fill(g, HAIR[0], "M-4 -82L6 -82.6L16.4 -74.4L11.8 -74.8L10.8 -70.6L7 -74.4L4 -68.8L0.8 -74L-3 -70.4Z"); line(g, HAIR[2], 1, "M4.4 -80L6.4 -74.6M-0.4 -80.4L0.4 -74.4"); line(g, HAIR[1], 1.6, "M-6.4 -78.6Q-1 -82 4 -81"); fill(g, HAIR[0], "M-5 -81Q-2 -88.6 3.6 -87.6Q1.4 -85 4 -81.4Z");
      /* 灯芯绳：绕头一圈，脑后打一个没拉紧的结 */
      line(g, N[2], 4.2, "M-12.6 -74.6Q0 -80.6 13.8 -76.4"); line(g, G[0], 2.6, "M-12.6 -74.6Q0 -80.6 13.8 -76.4"); line(g, G[1], 0.9, "M-9 -76.4L-7.6 -74.8M-3 -78.4L-1.8 -76.8M3.4 -78.8L4.4 -77M9 -78L9.8 -76.2");
      g.lineWidth = 4; g.strokeStyle = N[2]; g.beginPath(); g.arc(-14.6, -76.6, 4.2, 0.6, 5.4); g.stroke(); g.lineWidth = 2.3; g.strokeStyle = G[0]; g.stroke(); dot(g, G[1], -11.6, -74.6, 2);
      if (S.ready) glow(g, WICK.flame, 4, -68, 15, 0.22 + 0.1 * sin(A.an * 5));
    },
    over(g) { /* 立起来的领子，边上滚灯金 */
      fill(g, N[2], "M-13 -60.6Q2 -52 15.4 -61L14.2 -49.4Q2 -43.6 -11.6 -49.4Z"); fill(g, N[0], "M-12.4 -60.6Q2 -53 14.8 -61L13.8 -50.6Q2 -45.4 -11.2 -50.6Z"); line(g, N[1], 1.3, "M-9 -54.6Q2 -49 12 -54.8"); line(g, G[0], 2, "M-12.2 -60.2Q2 -52.6 14.6 -60.6"); line(g, G[1], 0.8, "M-10 -59.6Q2 -53 12.6 -59.9");
    },
    weapon(g, C, tip, pose, an) { /* 灯芯剑：绳子缠的把，护手是一个没合上的圈，剑身一股拧着的灯芯，越往尖越红，尖上一朵火 */
      g.shadowBlur = 0; g.shadowColor = "transparent"; g.lineCap = "round"; line(g, N[2], 5.4, "M0 5L0 17"); line(g, G[2], 3.6, "M0 5.4L0 16.6"); line(g, G[1], 1, "M-1.6 7L1.6 9M-1.6 10.4L1.6 12.4M-1.6 13.8L1.6 15.8"); dot(g, G[0], 0, 4.4, 2.3);
      g.save(); g.translate(0, 19.4); g.scale(1, 0.62); g.strokeStyle = N[2]; g.lineWidth = 4.4; g.beginPath(); g.arc(0, 0, 6.6, -0.9, 4.4); g.stroke(); g.strokeStyle = G[0]; g.lineWidth = 2.5; g.stroke(); g.restore();
      const w = S.wear, m = tip - 15 - 9 * w; if (S.a && S.base) { const b = S.base, t = g.getTransform(), det = b.a * b.d - b.b * b.c; if (det) { const px = t.c * (tip - 1) + t.e - b.e, py = t.d * (tip - 1) + t.f - b.f; S.a.tipAt = [(b.d * px - b.c * py) / det, (b.a * py - b.b * px) / det]; } } /* 剑尖的火在哪：lights.js 从这里往外照 */ g.strokeStyle = N[2]; g.lineWidth = 4.4; g.beginPath(); g.moveTo(0, 21); g.lineTo(0, tip - 1); g.stroke(); g.strokeStyle = WICK.paper[0]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 21); g.lineTo(0, m); g.stroke(); g.strokeStyle = WICK.paper[2]; g.lineWidth = 0.9; g.beginPath(); for (let y = 24; y < m; y += 4.6) { g.moveTo(-1.2, y); g.lineTo(1.2, y + 2.2); } g.stroke(); g.strokeStyle = S.down ? "#4a3a36" : WICK.ember; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, m); g.lineTo(0, tip - 1); g.stroke(); if (w > 0.03) { g.globalAlpha *= Math.min(1, w * 1.6); g.strokeStyle = "#1b1210"; g.lineWidth = 3.3; g.beginPath(); g.moveTo(0, m + 1); g.lineTo(0, tip - 5); g.stroke(); g.globalAlpha /= Math.min(1, w * 1.6); } /* 烧黑的那截 */ if (S.down) return; g.strokeStyle = WICK.core; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, tip - 8); g.lineTo(0, tip - 1); g.stroke();
      /* 火苗总往上窜：先看这会儿剑朝哪 */
      const M = g.getTransform(), det = M.a * M.d - M.b * M.c || 1, ang = Math.atan2(-M.a / det, M.c / det), hot = S.a ? S.a.hot : 0, big = S.ready || hot > 0, fire = S.a && S.a.fire != null ? 1 + (S.a.fire - 1) * (hot > 0 ? 0.15 : S.ready ? 0.5 : 1) : 1; glow(g, WICK.flame, 0, tip - 1, (big ? 17 : 13) * (0.5 + 0.5 * fire), 0.7 * (0.4 + 0.6 * fire));
      if (hot > 0) for (let i = 0; i < 4; i++) flame(g, 0, tip - 9 - i * 8, 13 - i * 1.6, 3.4, ang, an, i + 1, hot); flame(g, 0, tip - 1, (big ? 18 : 13) * fire, (big ? 5.4 : 4.4) * (0.45 + 0.55 * fire), ang, an, 0);
    } }
});
