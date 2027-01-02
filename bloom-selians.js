/* 皮肤「花开」（塞连斯，2026-12-29）。代号 bloom，登记名 selians-bloom。骨架、动作、判定都不动，只换样子、拿法和特效。
   一副在长夜里站了太久的盔甲：铁上生了青苔，缝里长出藤和野花。没有盔缨，头盔上是花开成的一圈；披风是一层一层的叶子；
   腰和腿是普通的板甲；重剑被藤缠着，护手是两截发了芽的树枝。原来的暗红披风、红盔缨一样都不留。头盔一直戴着，缝里还是黑的，什么都看不见。
   血越少花开得越多：每朵花有自己的一条线（at 的 th），开了几成看 S.lv（特效那边算好的：满血 0.22，快没血 1.08，锁血 1.2）。没开的是花苞。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 bloom-selians-fx.js，拿法在 holds.js 的 "selians-bloom"。 */
import { addLooks, fill, line, dot, shaded, cape, tone, SHADE } from "./rig-looks.js?v=1798874049";
import { flower, leaf, glow, palOf, pic } from "./bloom-selians-fx.js?v=1798874049";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 铁：面、亮、暗、最暗；青苔；旧金 */
const T = ["#b3c0ba", "#f0f7f1", "#7b8d86", "#36433f"], MOSS = ["#7c9a58", "#a9c47a", "#4d6a40"], G = ["#d6bb74", "#f7e7b2", "#8d6f38"], IN = "#2f4438";
let S = { P: palOf(null), lv: 0.3, ready: false, an: 0, hold: 0 }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
const open = (th) => { const k = clamp((S.lv - th) / 0.16, 0, 1); return k * k * (3 - 2 * k); };
/* 第 n 种花，th 是开花的线，(x, y) 在哪，r 多大 */
const at = (g, n, th, x, y, r, rot = 0) => flower(g, S.P, n, x, y, r, rot, S.ready && th > 0.9 ? 1 : open(th));
const lf = (g, x, y, a, l, d) => leaf(g, S.P, x, y, a, l, d);
/* 披风上一层压一层的叶子，画一次存成图。k：0 底下那层深的，1 上面那层 */
const scales = (P, k) => pic("cape" + P.id + k, 40, 68, 4, (g) => {
  const L = P.leaf, [c, hi, dy, z, off] = k ? [L[0], L[1], 7.4, 8.4, 0.25] : [L[2], IN, 8.4, 9.6, 0]; g.translate(20, 10);
  for (let y = 56, r = 0; y > -4; y -= dy, r++) for (let i = -3; i <= 3; i++) { const x = (i + (r % 2) * 0.5 + off) * z * 0.92; g.fillStyle = (i + r) % 3 ? c : hi; g.beginPath(); g.moveTo(x - z * 0.62, y - dy * 1.5); g.quadraticCurveTo(x - z * 0.6, y - dy * 0.2, x, y); g.quadraticCurveTo(x + z * 0.6, y - dy * 0.2, x + z * 0.62, y - dy * 1.5); g.fill(); g.strokeStyle = L[2]; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - z * 0.6, y - dy * 1.1); g.quadraticCurveTo(x - z * 0.55, y - dy * 0.2, x, y); g.quadraticCurveTo(x + z * 0.55, y - dy * 0.2, x + z * 0.6, y - dy * 1.1); g.stroke(); }
});
/* 一条会飘的花藤：从 p 顺着 ang 垂下来，叶子一左一右，F 一串 [在哪一段, 哪种花, th, 多大] */
function vine(g, A, p, ang, len, F, { w = 2.4, wave = 0.16, curl = 0, ph = 0, l = 8.6, m = 7 } = {}) {
  const f = 3 + A.run * 9, Q = [p]; let q = p, t = ang; const L = S.P.leaf; for (let i = 1; i <= m; i++) { const k = i / m; t = ang + curl * k + wave * (1 + A.run * 0.8) * sin(A.an * f - i * 0.8 + ph) * k; q = [q[0] + cos(t) * len / m, q[1] + sin(t) * len / m]; Q.push([q[0], q[1], t]); }
  for (const [c, z] of [[L[2], w + 1.3], [L[0], w]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < m; i++) g.quadraticCurveTo(Q[i][0], Q[i][1], (Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2); g.lineTo(Q[m][0], Q[m][1]); g.stroke(); }
  for (let i = 1; i <= m; i++) { const [x, y, a] = Q[i], z = l * (1.1 - 0.45 * i / m); lf(g, x, y, a + (i % 2 ? 0.95 : -0.95), z, i % 3 === 0); if (i === m) lf(g, x, y, a, z); }
  for (const [i, n, th, r] of F) { const [x, y, a] = Q[i]; at(g, n, th, x, y, r, a || ang); }
}

addLooks({
  "selians-bloom": { th: "bloom", hand: "#6d7c76",
    leg: ["#8a9994", 8, "#5b6a65", "#c3cfc8"], arm: () => ({ col: "#98a6a1", w: 6.8, cuff: G[0] }),
    back(g, C, A) {
      const a = A.s.bloom || null; S = { P: palOf(C), lv: a ? a.lv : 0.3, ready: !!A.s.glow, an: A.an, hold: a ? a.hold : 0, lock: a ? a.lock > 0 : false }; const P = S.P, L = P.leaf;
      /* 披风：两层叶子，缝里开着花 */
      const F1 = (q) => q.drawImage(scales(P, 0), -20, -10, 40, 68), F2 = (q) => q.drawImage(scales(P, 1), -20, -10, 40, 68);
      cape(g, A, L[2], 44, 27, { hem: "leaf", n: 5, folds: null, rag: (q, w, len) => { F1(q); at(q, 1, 0.52, -7, 33, 4.6); at(q, 2, 0.16, 6, 37, 4.4); at(q, 3, 0.8, 0, 28, 4); } });
      cape(g, A, L[0], 29, 19, { hem: "leaf", n: 4, x0: -10, x1: 2, folds: null, rag: (q, w, len) => { F2(q); at(q, 0, 0.36, -4.4, 19, 5.6, 0.4); at(q, 1, 0.02, 4.4, 12, 4.4); at(q, 2, 0.66, 3.6, 23, 4.2); at(q, 3, 0.9, -5, 9, 3.8); } });
      /* 肩甲后面搭下来的一条花藤，贴着披风 */
      vine(g, A, A.T(-9, -53), A.P.cloak + A.P.lean * 0.5 + 0.16, 32, [[2, 1, 0.42, 4], [4, 0, 0.04, 4.6], [6, 2, 0.24, 3.4]], { curl: 0.1, wave: 0.09, l: 7.4 });
    },
    skirt(g, C, A) { /* 腰以下是普通的板甲：两条腿各自穿甲，胯上各挂一块方的腿甲片，中间分开 */
      const P = S.P, u = A.P, far = (c, b) => (b ? tone(c, -0.3) : c), on = (p, a, f) => { g.save(); g.translate(p[0], p[1]); g.rotate(a - D); f(); g.restore(); };
      for (const [h, a1, a2, b] of [[A.hb, u.bl1, u.bl2, true], [A.hf, u.fl1, u.fl2, false]]) { const k = [h[0] + cos(a1) * 13, h[1] + sin(a1) * 13], c = (x) => far(x, b);
        on(h, a1, () => { fill(g, c(T[3]), "M-5 2L5.2 2L4.8 12L-4.6 12Z"); fill(g, c(T[0]), "M-4.2 2L4.4 2L4 11.4L-3.8 11.4Z"); fill(g, SHADE, "M-4.2 2L-1.4 2L-1.4 11.4L-3.8 11.4Z"); line(g, c(T[1]), 1.1, "M2.6 4L2.4 10"); }); /* 大腿 */
        on(k, a2, () => { fill(g, c(T[3]), "M-5 1L5 1L4.6 10.6L-4.8 10.6Z"); fill(g, c(T[0]), "M-4.1 1L4.2 1L3.8 9.6L-3.9 9.6Z"); fill(g, SHADE, "M-4.1 1L-1.4 1L-1.6 9.6L-3.9 9.6Z"); line(g, c(T[1]), 1.1, "M2.4 3.4L2.2 8.4"); line(g, c(G[0]), 1.3, "M-4 9.4L3.9 9.4"); }); /* 小腿 */
        dot(g, c(T[3]), k[0], k[1], 5); on(k, (a1 + a2) / 2, () => { fill(g, c(T[0]), "M-3.6 -2.6Q0.6 -5 4.2 -2.4L5.2 0.4L3.8 3Q0.4 4.6 -3.4 2.8Z"); line(g, c(T[2]), 1, "M-3 0.4L4.6 0.4"); line(g, c(T[1]), 1.1, "M0.8 -2.7L3.2 -1.7"); }); /* 膝盖 */
        if (!b) { const e = (t, o) => [k[0] + cos(a2) * 13 * t + sin(a2) * o, k[1] + sin(a2) * 13 * t - cos(a2) * o], a = e(0.3, -4.2), m = e(0.46, 1), z = e(0.66, 4.4); line(g, P.leaf[2], 2, `M${a[0]} ${a[1]}Q${m[0]} ${m[1]} ${z[0]} ${z[1]}`); lf(g, m[0], m[1], a2 - 1, 6); at(g, 3, 0.56, k[0] + 1.4, k[1] - 0.4, 3.7); } }
      const q = A.T; { const w = [q(-9.6, -33), q(11, -33), q(9.6, -25.4), q(1, -22.4), q(-7.6, -25.4)]; g.fillStyle = T[3]; g.beginPath(); w.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); } /* 胯 */
      for (const [h, a, x0, x1, b] of [[A.hb, u.bl1, -8, 1.6, true], [A.hf, u.fl1, -1.2, 8.4, false]]) on(h, D + (a - D) * 0.8, () => { const m = b ? T[2] : T[0]; /* 腿甲片：上下两截，方的，钉着铆钉 */
        fill(g, T[3], `M${x0 - 1} -6.6L${x1 + 1} -6.6L${x1 + 0.8} 6.6L${x0 - 0.8} 6.6Z`); fill(g, m, `M${x0} -6L${x1} -6L${x1} 0L${x0} 0Z`); fill(g, m, `M${x0 + 0.2} 1L${x1 - 0.2} 1L${x1 - 0.2} 5.8L${x0 + 0.2} 5.8Z`); if (!b) line(g, T[1], 1, `M${x1 - 2.6} -4.6L${x1 - 2.6} -1.4M${x1 - 2.6} 2.4L${x1 - 2.6} 4.6`);
        line(g, G[b ? 2 : 0], 1.2, `M${x0 + 0.2} 5.8L${x1 - 0.2} 5.8`); dot(g, G[b ? 2 : 0], x0 + 1.6, -1.6, 0.8); dot(g, G[b ? 2 : 0], x1 - 1.4, -1.6, 0.8);
        if (b) { dot(g, MOSS[2], x0 + 2, 3, 2.6); dot(g, MOSS[0], x0 + 1.7, 2.5, 1.9); at(g, 1, 0.14, x0 + 6.4, 2.6, 3.6); } else { lf(g, x1 - 1.4, 1, 0.9, 6.4); at(g, 2, 0.46, x1 - 1.4, 1, 3.8); } });
    },
    torso(g) {
      shaded(g, T[2], "M-11 -28L-11.4 -43L13 -43L12.6 -28Z"); shaded(g, T[0], "M-11.4 -57L13 -57L13.4 -41Q7 -36 1 -36Q-6 -36 -11.6 -41Z", -4);
      line(g, T[1], 1.9, "M6.6 -55L11 -54.8L11.2 -44.6"); line(g, T[2], 1.2, "M-11 -41.6Q1 -33.8 12.6 -41.6"); line(g, G[0], 1.4, "M-11.4 -43.2Q1 -35.6 13 -43.2"); line(g, G[2], 0.9, "M2 -55.4Q5.8 -51 3 -46.6Q0.6 -42.6 3.4 -39.4M3.6 -49.6Q7 -50 8 -47.4M2.4 -45.4Q-1 -46.4 -2.2 -44.2"); /* 胸甲上錾的卷草 */
      line(g, T[3], 1.1, "M-7 -56L-4.4 -51.6L-6 -48.6L-3 -45"); dot(g, MOSS[2], -8.6, -45.4, 3.2); dot(g, MOSS[0], -9, -46.2, 2.4); dot(g, MOSS[1], -9.4, -47, 1.1); dot(g, MOSS[0], -5.8, -42.6, 1.7);
      line(g, S.P.leaf[2], 4.6, "M-11.4 -31.6Q1 -28.4 13 -31.8"); line(g, S.P.leaf[0], 2.6, "M-11.4 -31.8Q1 -28.6 13 -32"); line(g, S.P.leaf[1], 0.9, "M-8 -32L-6 -30.2M-3.6 -31L-1.6 -29.2M6 -30.6L8 -32.2"); lf(g, -7.6, -30.6, 2.6, 7); lf(g, -3.6, -30.4, 0.6, 7.6); /* 腰带是一股藤 */
      lf(g, -2.4, -50.6, 2.5, 8); lf(g, -1.4, -49.6, 1.3, 7.4, true); lf(g, -2, -52, -2.4, 6.6); at(g, 1, 0.06, -1.8, -50.8, 5.6); at(g, 3, 0.5, -5.8, -46, 3.4); at(g, 0, 0.02, -5.6, -30.8, 4.7); /* 心口裂开的缝里长出来的一朵 */
    },
    head(g, C, A) {
      const an = S.an; fill(g, T[3], "M-12.6 -63Q-14.4 -82.4 2.6 -83.2Q17.4 -82.6 17.2 -68.6L18 -61.4Q15 -54.6 8.6 -52.6L-4.4 -53Q-11.6 -55.4 -12.6 -63Z"); /* 头盔：圆顶，前面收成一个下巴 */
      const d = "M-11.4 -63Q-13 -81.2 2.6 -82Q16 -81.4 15.9 -68.6L16.6 -61.8Q14 -55.8 8.2 -53.9L-4 -54.2Q-10.4 -56.4 -11.4 -63Z"; shaded(g, T[0], d, -3); line(g, T[1], 2, "M4 -79.4Q11 -78.4 13.2 -73"); fill(g, T[2], "M0.6 -72.4L16.4 -73L16.8 -65.4L1.6 -65Z"); fill(g, "#12151a", "M2.2 -70.9L16.2 -71.4L16.4 -67L3 -66.6Z"); line(g, T[1], 1, "M1.4 -73L16 -73.6"); /* 面甲的缝，里面是黑的 */
      if (S.lock || S.ready) { g.save(); g.globalAlpha *= S.lock ? 0.9 : 0.45; line(g, S.P.halo[0], 1.3, "M5 -68.9L15.6 -69.2"); g.restore(); }
      line(g, T[2], 1.4, "M9.6 -64.2L9.4 -58.6M12.6 -64.2L12.2 -59.8M6.6 -64L6.6 -58.6"); line(g, G[0], 1.6, "M-11.2 -61.4Q-3 -56.6 1.4 -64.8"); line(g, G[2], 0.9, "M-2 -81.4Q-1 -73 0.4 -65.6"); line(g, T[2], 1, "M-10.4 -58.6Q0 -55 13.6 -57.4");
      dot(g, MOSS[2], -8.4, -60.6, 3.4); dot(g, MOSS[0], -8.9, -61.4, 2.6); dot(g, MOSS[1], -9.6, -62.2, 1.2); dot(g, MOSS[0], -4.6, -58, 1.8);
      /* 头盔顶上冒出来的一根小芽，一晃一晃 */
      g.save(); g.translate(1.6, -82); g.rotate(sin(an * 2.1) * 0.12 - A.run * 0.4 - A.P.lean * 0.3); line(g, S.P.leaf[2], 2.2, "M0 1Q0.8 -4 0 -8.6"); line(g, S.P.leaf[0], 1.1, "M0 1Q0.8 -4 0 -8.6"); lf(g, 0, -8, -0.35, 9); lf(g, 0, -8, PI + 0.5, 8); at(g, 3, 0.7, 0, -9.4, 3.6, -D); g.restore();
      /* 绕着头盔开的一圈 */
      line(g, S.P.leaf[2], 3, "M-12 -72.4Q-3 -81.4 14.6 -76.4"); line(g, S.P.leaf[0], 1.5, "M-12 -72.8Q-3 -81.8 14.6 -76.8"); for (const [x, y, a] of [[-11, -73, 2.4], [-6, -77, -2.3], [1, -79.4, -1.2], [6, -78.6, 0.7], [11, -77.4, -0.7], [14, -76.6, 0.5], [-9, -74, 1.4]]) lf(g, x, y, a, 7.4);
      at(g, 2, 0.44, 13.4, -77, 3.7, -0.8); at(g, 3, 0.1, 9, -78.6, 3.7, -1.2); at(g, 1, 0.3, 4, -80, 4.4, -1.6); at(g, 2, 0.62, -0.8, -80, 3.6, -1.8); at(g, 1, 0.86, -11.4, -70.6, 3.8, 2.8); at(g, 0, 0, -5.8, -76.4, 6.8, 0.3);
    },
    over(g) { /* 领口一圈叶子 */
      fill(g, T[3], "M-11.8 -59.6Q2 -53 14.4 -59.6L13 -52.6Q2 -47.6 -10.4 -52.6Z"); fill(g, T[0], "M-11 -59Q2 -52.6 13.6 -59L12.4 -53.4Q2 -48.8 -9.8 -53.4Z"); line(g, G[0], 1.4, "M-10.2 -53.6Q2 -49 12.6 -53.6"); line(g, T[1], 1, "M4 -55.4Q9 -56 12.6 -57.6"); for (const [x, y, a] of [[-6, -54.4, 2.1], [0, -52.4, 1.9], [6, -52.6, 1.2], [10.6, -54.4, 0.9]]) lf(g, x, y, a, 7); at(g, 2, 0.34, 8, -54, 3.8); at(g, 1, 0.94, 1.6, -52.6, 3.6);
    },
    cap(g) { /* 肩甲：两层，像合着的花瓣，苔和花长在上面 */
      fill(g, T[3], "M-10.4 5.4Q-11.6 -9.6 0 -10Q11 -9.6 9.6 5.8Q0 9.6 -10.4 5.4Z"); fill(g, T[2], "M-9.4 4.8Q-10 0 -8.6 -2.4L8.6 -2.4Q9.6 1 8.8 5.2Q0 8.4 -9.4 4.8Z"); fill(g, T[0], "M-9.6 0.4Q-9.8 -8.6 0 -9Q9 -8.6 8.8 0.8Q0 4.4 -9.6 0.4Z"); line(g, G[0], 1.4, "M-9.6 0.4Q0 4.4 8.8 0.8M-9.2 4.8Q0 8.2 8.6 5.2"); line(g, T[1], 1.5, "M0.6 -7Q5.6 -6.6 7 -2.6"); dot(g, MOSS[2], -5.2, -6, 3.3); dot(g, MOSS[0], -5.6, -6.8, 2.6); lf(g, -3, -6, -2.6, 8); lf(g, -1, -6, -0.9, 7); lf(g, -3, -5, 2.3, 7.4, true); at(g, 0, 0.26, -3.2, -6.6, 5.6, -1.4); at(g, 2, 0.4, 2.6, -7.2, 3.6, -1); at(g, 1, 0.7, -7.6, -2.2, 3.8, 2.6);
    },
    weapon(g, C, _tip) { /* 重剑：80 长，跟原来一样。藤从护手一路缠到剑尖附近 */
      const tip = 80, P = S.P, L = P.leaf; g.shadowBlur = 0; g.shadowColor = "transparent"; if (S.ready || S.hold > 0) glow(g, P.glow, 0, 54, 26, 0.6);
      line(g, "#2c2620", 5, "M0 6L0 21"); line(g, "#6b5138", 3.2, "M0 6.4L0 20.6"); line(g, "#94724e", 1, "M-1.4 9L1.4 11M-1.4 13L1.4 15M-1.4 17L1.4 19"); dot(g, T[3], 0, 4.8, 3.7); dot(g, G[0], 0, 4.8, 2.7); dot(g, G[1], -0.7, 4, 1);
      fill(g, T[3], `M-6.3 23L-5.9 ${tip - 9}L0 ${tip + 1.4}L5.9 ${tip - 9}L6.3 23Z`); fill(g, "#c6d2cc", `M-5.1 24L-4.8 ${tip - 9.4}L0 ${tip - 0.6}L0 24Z`); fill(g, "#eef5ef", `M5.1 24L4.8 ${tip - 9.4}L0 ${tip - 0.6}L0 24Z`); line(g, T[2], 1.8, `M0 27L0 ${tip - 14}`); line(g, MOSS[0], 0.9, `M0 27L0 ${tip - 26}`); fill(g, T[3], "M6.4 47L3.8 49L6.4 51.4ZM-6.4 60L-4 61.6L-6.4 64Z"); /* 崩掉的两个口子 */
      for (const [c, w] of [["#3a2c1e", 5.6], ["#7d6142", 3.6], ["#a98a5e", 1.1]]) line(g, c, w, "M-10.6 19.6Q-6 24.6 0 22.8Q6 21.4 11 25.4"); lf(g, -10, 20, 3.7, 7.6); lf(g, 10.4, 25, 0.1, 7.4); lf(g, 9.6, 24.6, 1.3, 6);
      for (const [c, w] of [[L[2], 3], [L[0], 1.5]]) line(g, c, w, "M-2 23Q7 28 5 33Q-1 38 -5.4 41Q-6 46 1 49Q6.4 52 4.6 57Q0 61 -3.4 63"); lf(g, 5.4, 32, -0.4, 8); lf(g, -5.6, 41.6, 2.9, 8); lf(g, -5, 42, 1.8, 6.4, true); lf(g, 5.4, 54, 0.6, 7.6); lf(g, -3.4, 63, 2.1, 7);
      at(g, 1, 0.16, 1.2, 23.4, 4.9); at(g, 0, 0.92, 4.4, 35, 5.4); at(g, 2, 0.91, -4.4, 45.4, 4.6); at(g, 3, 0.93, 4, 57.6, 4.4); at(g, 1, 0.95, -2.6, 65, 4);
    } }
});
