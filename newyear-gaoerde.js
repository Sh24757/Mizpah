/* 皮肤「守岁」（高尔德的大公羊，2026-12-29，羊年第二款）。代号 ram，登记名 gaoerde-ram。骨架、动作、判定都不动，只换样子、拿法和特效。
   除夕夜他还是守着门：头上一对卷起来的大羊角，半张脸还是遮着，旧面具换成一张铜打的羊脸，下巴垂着长胡子；肩上一大领长羊毛，一身朱漆甲，靴子是铜蹄子。
   盾是一扇朱红大门，门钉、羊头门环都有；短矛是守夜人的灯杆，矛尖底下挂一盏小红灯笼。原来的叠片甲、旧面具、铁边木盾一样都不留。
   硬化几层，门上就亮几排门钉；举盾存下多少伤害，头上的羊角就从根往尖亮多长。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 newyear-gaoerde-fx.js，拿法在 holds.js 的 "gaoerde-ram"。 */
import { addLooks, tone, fill, line, dot, shaded, cape, strand, skirt, face } from "./rig-looks.js?v=1798604579";
import { RM, locks, horn, leaf, lamp, knocker, glow } from "./newyear-gaoerde-fx.js?v=1798604579";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const W = RM.wool, R = RM.red, G = RM.gold, V = RM.navy, HAIR = ["#d9d0cc", "#f6f1ec", "#a3959c"];
let S = { base: null, a: null, ready: false }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

/* 一排长毛：从 (x0, y0) 到 (x1, y1)，中间往下鼓 sag，n 绺，长 l、宽 w；sw 往后飘多少 */
const row = (g, c, x0, y0, x1, y1, sag, n, l, w, sw, off = 0.5) => { const Q = []; for (let i = 0; i < n; i++) { const t = (i + off) / n, u = t * 2 - 1; Q.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * sin(PI * t), D - u * 0.5 + sw, l * (0.86 + 0.24 * ((i * 7) % 5) / 4), w]); } locks(g, c, Q); };

addLooks({
  "gaoerde-ram": { under: true, th: "ram",
    leg: [V[0], 7.2, "#a97628", W[0]], arm: () => ({ col: R[0], w: 7, cuff: G[0] }), hand: "#e6cfae", shield: true,
    /* 盾：手里那扇门。背着的时候立在身后 */
    door(g, h, lean, front) { const a = S.a, hard = a ? a.hard : 0, ring = a ? a.ring : 0; g.save(); g.translate(h[0] + (front ? 7 : S.down ? 9 : -5), h[1] + (front ? 5 : 1)); /* 倒下时门压在身子底下，抬一点，不陷进地里 */ g.rotate(lean * (front ? 0.45 : 0.7) - (front ? 0 : 0.1)); g.scale(front ? 0.92 : 0.96, front ? 1 : 0.96); leaf(g, hard, ring - lean * 0.6, S.an); g.restore(); },
    back(g, C, A) {
      S = { base: g.getTransform(), a: A.s.ram || null, ready: !!A.s.glow, an: A.an, run: A.run, lean: A.P.lean, down: A.s.st === "ko" || A.s.st === "dead" };
      cape(g, A, V[2], 33, 25, { hem: "wave", n: 4, x0: -12, x1: 5, trim: [G[0], 1.8], folds: [0.3, 0.55, 0.78] });
      const p = A.H(-9, -70), a = A.P.hairA; strand(g, A, HAIR[2], p, a - 0.5, 20, 8, 2, { wave: 0.14, ph: 0.6 }); strand(g, A, HAIR[0], p, a - 0.18, 23, 8.4, 2, { wave: 0.14 });
    },
    skirt(g, C, A) {
      skirt(g, A, V[0], { len: 16, out: 2.6, x0: -11.4, x1: 12.4, hem: "wave", n: 4, trim: [G[0], 1.4] });
      const K = skirt(g, A, R[0], { len: 11, out: 3.6, x0: -12.4, x1: 13.4, trim: [G[0], 2] }); for (const t of [0.26, 0.5, 0.74]) K.fold(t, R[2], 1.5); for (const k of [0.36, 0.7]) { g.fillStyle = G[1]; g.beginPath(); for (const t of [0.13, 0.38, 0.62, 0.87]) { const q = K.at(t, k); g.moveTo(q[0] + 1.1, q[1]); g.arc(q[0], q[1], 1.1, 0, 7); } g.fill(); }
    },
    torso(g) {
      shaded(g, R[0], "M-12.6 -27L-12.2 -56L13.2 -56L13.8 -27Z"); line(g, R[2], 1.3, "M-12 -48.6h25M-12 -42.6h25"); line(g, R[1], 0.9, "M-3 -47.4h15M-3 -41.4h15"); line(g, G[0], 1, "M-6 -51v11M0 -51v11M6 -51v11"); /* 朱漆甲片，金线穿着 */
      fill(g, G[2], "M-13.2 -37.4h27.6v7.2h-27.6z"); fill(g, V[0], "M-13 -36.4h27.2v5.2h-27.2z"); line(g, V[1], 1, "M-12.6 -35.2h26.4"); knocker(g, 4.4, -35.6, 0.96, (S.a ? S.a.ring : 0) * 0.6); /* 腰带扣也是个小门环 */
    },
    head(g, C, A) {
      const lit = S.a ? S.a.store : 0, ready = S.ready; horn(g, 5.4, -77.4, 0.72, 0.16, true, lit, A.an); /* 远的那只角 */
      face(g, C); locks(g, HAIR[2], [[-7, -70, 2.0, 15, 9], [-9, -64, 1.9, 13, 8]]); locks(g, HAIR[0], [[-7, -74, 2.1, 15, 9], [-9.4, -68, 1.95, 14, 8]]);
      /* 胡子：从脸颊连到下巴，往前翘一点 */
      fill(g, HAIR[2], "M-3.4 -62Q2 -55.6 9.4 -56.6L12.6 -60.4L11 -53.4L4 -51L-2.6 -54.6Z");
      /* 铜打的羊脸：只遮上半张脸。鼻梁长长地伸出来 */
      fill(g, RM.edge, "M-2 -78.8L9.4 -78.6Q16.4 -75.4 19 -68.6Q21.6 -64.6 21 -60.6Q20 -56.8 15.8 -57.4L10.4 -59.4L3.6 -64.6L-1.8 -66Z"); fill(g, G[2], "M-1 -77.8L9 -77.5Q15.4 -74.4 17.9 -68.2Q20.4 -64.4 19.8 -61Q19 -58.2 16 -58.6L10.8 -60.5L4 -65.4L-0.8 -66.8Z"); fill(g, G[0], "M0 -77.2L8.8 -76.9Q14.6 -73.8 17 -67.8Q19.2 -64.2 18.8 -61.4Q17.8 -59.6 15.8 -60L11.4 -61.8L5 -66.4L0 -67.8Z"); fill(g, G[1], "M7 -77Q14.4 -74 16.8 -67.8Q19 -64.4 18.6 -62.4L16.4 -63.4L13.4 -68.4Q10.6 -73.6 6 -75.6Z");
      line(g, G[2], 1.1, "M13 -60.8Q15.8 -61 18.2 -60.6M1.4 -75Q5 -75.6 7.6 -73.6"); dot(g, "#4a2a12", 17.4, -63.4, 0.9); fill(g, "#26141a", "M4.6 -71.6L12 -69.8L10.4 -67L5.2 -68.6Z"); if (!A.s.eyes && A.s.eyes !== 0 || A.s.eyes > 0.3) { fill(g, ready || lit > 0.3 ? "#fff0b0" : "#ffcf5e", "M6.8 -70.4L10.6 -69.5L9.8 -68.1L7 -69Z"); if (ready) glow(g, RM.hot, 9, -69.2, 7, 0.9); }
      /* 额头上的毛，红额带 */
      locks(g, HAIR[2], [[-6, -80, 1.75, 11, 8], [0, -82, 1.35, 9, 8]]); locks(g, HAIR[0], [[-8, -80, 2.3, 14, 9], [-4, -82, 1.9, 11, 9], [2, -83, 1.2, 9, 8], [6, -81, 0.7, 7, 6]]); locks(g, HAIR[1], [[-4, -83.4, 1.9, 8, 3], [2.4, -83.6, 1.1, 6, 3]]);
      line(g, R[2], 4.4, "M-10.4 -76.6Q0 -80.6 9.4 -78"); line(g, R[0], 2.8, "M-10.4 -76.6Q0 -80.6 9.4 -78"); dot(g, G[2], 3.6, -79.4, 2.6); dot(g, G[1], 3.6, -79.6, 1.6);
      horn(g, -1.4, -78.4, 0.94, 0.02, false, lit, A.an); if (ready) { const k = 0.5 + 0.5 * sin(A.an * 5); glow(g, RM.lit, -8, -70, 20, 0.3 + 0.2 * k); }
    },
    over(g, C, A) { /* 一大领长羊毛 */
      const sw = 0.12 + A.run * 0.34 + 0.05 * sin(A.an * 3) - A.P.lean * 0.3, o = [-15.4, -55, 16.2, -55.6];
      row(g, RM.edge, ...o, 5.4, 9, 15.4, 7.8, sw); row(g, W[3], ...o, 4.6, 9, 13.6, 7, sw); row(g, W[2], -14.8, -57, 15.6, -57.6, 4.6, 8, 11.6, 7.4, sw, 0.3); row(g, W[0], -14.6, -59.4, 15, -60, 4.8, 8, 10.6, 7.6, sw, 0.6); row(g, W[1], -11.6, -60.4, 12.4, -61, 4, 7, 7, 3.6, sw, 0.4);
      line(g, R[2], 3.6, "M-3 -56Q3 -52.4 9.4 -56.4"); line(g, R[0], 2.2, "M-3 -56Q3 -52.4 9.4 -56.4"); for (const [x, y] of [[2.6, -54], [5.2, -54.2]]) line(g, R[0], 2, `M${x} ${y}L${x + (x < 4 ? -2 : 1.6)} ${y + 8}`); dot(g, G[2], 4, -54, 2.7); dot(g, G[1], 4, -54.2, 1.7); /* 红绳系着，坠一颗金珠 */
    },
    chin(g, C, A) { const w = sin(A.an * 2.6) * 0.06 + A.run * 0.3 - A.P.lean * 0.4; locks(g, W[3], [[9, -57.2, D + 0.04 + w, 17.6, 6.2]]); locks(g, HAIR[0], [[9, -57.8, D + 0.02 + w, 16.8, 4.8]]); locks(g, HAIR[1], [[9.7, -57.6, D + w, 11.6, 1.7]]); },
    weapon(g, C, tip, pose, an) {
      const ready = S.ready; g.shadowBlur = 0; const tail = pose && pose.tail ? pose.tail : 20, y0 = 18 - tail, m = tip - 6; g.lineCap = "butt";
      line(g, RM.edge, 5, `M0 ${y0 - 1}L0 ${m}`); line(g, "#7a1f1a", 3.2, `M0 ${y0}L0 ${m}`); line(g, "#c4493a", 1, `M0.8 ${y0 + 1}L0.8 ${m}`); for (const y of [y0 + 1.6, 9, 24, 40]) { line(g, G[2], 4.8, `M0 ${y - 1.6}L0 ${y + 1.6}`); line(g, G[1], 3.4, `M0 ${y - 0.8}L0 ${y + 0.6}`); }
      /* 矛头：根上一对小羊角托着 */
      g.lineCap = "round"; for (const k of [-1, 1]) for (const [c, w] of [[G[2], 4.2], [G[0], 2.4], [G[1], 0.8]]) line(g, c, w, `M0 ${m}Q${k * 9} ${m + 1} ${k * 8.4} ${m + 7}Q${k * 6.6} ${m + 10} ${k * 5} ${m + 6.4}`);
      if (ready) glow(g, RM.hot, 0, m + 12, 15, 0.8); fill(g, RM.edge, `M0 ${m + 22}Q-6.6 ${m + 12} -3.8 ${m + 1}L3.8 ${m + 1}Q6.6 ${m + 12} 0 ${m + 22}Z`); fill(g, "#c9d2de", `M0 ${m + 20}Q-5.2 ${m + 11.6} -2.8 ${m + 2}L0 ${m + 2}Z`); fill(g, "#f6fbff", `M0 ${m + 20}Q5.2 ${m + 11.6} 2.8 ${m + 2}L0 ${m + 2}Z`); line(g, R[0], 4, `M-2.4 ${m + 0.6}L2.4 ${m + 0.6}`);
      if (!S.base) return; /* 灯笼：挂在矛头底下，不管矛朝哪，灯笼总是往下垂 */
      const t = g.getTransform(), hx = 0, hy = m - 3, px = t.a * hx + t.c * hy + t.e, py = t.b * hx + t.d * hy + t.f, b = S.base, det = b.a * b.d - b.b * b.c; if (!det) return; const X = (b.d * (px - b.e) - b.c * (py - b.f)) / det, Y = (-b.b * (px - b.e) + b.a * (py - b.f)) / det, sw = clamp(S.a ? S.a.swing : 0, -1.2, 1.2) + 0.07 * sin(an * 2.3);
      g.save(); g.setTransform(b); lamp(g, X, Y, 0.62, sw, ready ? 1.2 + 0.2 * sin(an * 6) : 0.55); g.restore();
    } }
});
void PI; void cos; void tone;
