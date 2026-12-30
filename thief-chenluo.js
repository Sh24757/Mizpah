/* 皮肤「怪盗」（尘洛，2026-12-30）。代号 thief，登记名 chenluo-thief。骨架、动作、判定都不动，只换样子、拿法、出招的手势和特效。
   六子里最聪明、最胆小的一个，夜里出来偷东西：礼帽大了一号，是歪的，压不住那头睡乱了的黑发；紫黑燕尾服、梅红里子的披风，立着高领子；单片眼镜还是原来那只；白手套，后手捏着一把解析卡。
   手杖头上一个钥匙孔。原来的紫红长衫、沙金披肩一样都不留。
   帽子在不在头上看 hatOn（「看透」好没好）；怕死的时候帽檐压到眉毛上，披风裹到身前。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 thief-chenluo-fx.js，拿法在 holds.js 的 "chenluo-thief"。 */
import { addLooks, fill, line, dot, shaded, cape, strand, skirt, face, SHADE } from "./rig-looks.js?v=1798654575";
import { ear, locks } from "./hair.js?v=1798654575";
import { palOf, drawHat, drawCard, glow, keyhole, hatOn } from "./thief-chenluo-fx.js?v=1798654575";

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
let S = { P: palOf(null), a: null, hat: true, fear: 0, an: 0, ready: false, col: null }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
const UNDER = new Path2D("M-40 -77.6L40 -77.6L40 -30L-40 -30Z"); /* 戴着帽子时，头发只露帽檐底下的 */

addLooks({
  "chenluo-thief": { under: true, th: "thief", hand: "#fdf8ee",
    leg: ["#453a69", 5.6, "#2a2146", "#f8eed6"], arm: (C) => ({ col: palOf(C).coat[0], w: 6, cuff: palOf(C).cream[0] }),
    back(g, C, A) {
      const a = A.s.thief || null, P = palOf(C); S = { P, a, hat: hatOn(a), fear: a ? a.fear : 0, an: A.an, ready: !!A.s.glow, col: a && a.copyT > 0 ? a.col : null };
      /* 披风：外面紫黑，翻过来是梅红的里子；怕死时往身上裹，所以窄一截 */
      const w = 30 - 9 * S.fear; cape(g, A, P.coat[3], 49, w + 3, { x0: -11, x1: 7, hem: "scallop", n: 4, folds: null }); cape(g, A, P.coat[0], 48, w, { x0: -11, x1: 6, hem: "scallop", n: 4, trim: [P.gold[0], 1.7], folds: [0.3, 0.62] }); cape(g, A, P.lin[0], 45, w * 0.42, { x0: -1, x1: 6, add: -0.22, hem: "scallop", n: 2, trim: [P.lin[1], 1], folds: null });
      /* 立起来的高领子，从脖子后面冒出来 */
      const T = A.T, q = [T(-9, -52), T(-15.6, -66), T(-9.6, -70), T(-3, -58)]; for (const [c, z] of [[P.coat[3], 1.6], [P.coat[2], 0]]) { g.fillStyle = c; g.strokeStyle = c; g.lineWidth = z * 2; g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.quadraticCurveTo(q[1][0] - 2, q[1][1] + 6, q[1][0], q[1][1]); g.lineTo(q[2][0], q[2][1]); g.quadraticCurveTo(q[3][0] - 3, q[3][1] - 4, q[3][0], q[3][1]); g.closePath(); if (z) g.stroke(); g.fill(); } g.strokeStyle = P.gold[0]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(q[1][0], q[1][1]); g.lineTo(q[2][0], q[2][1]); g.stroke();
    },
    off(g, C, A, h) { /* 后手捏着三张解析卡，扇面打开 */ const n = [8, 4, 3]; for (let i = 0; i < 3; i++) { const b = PI + 0.75 - i * 0.42 + A.P.lean * 0.5 + 0.04 * sin(A.an * 2 + i); drawCard(g, S.P, n[i], h[0] + cos(b) * 7.6, h[1] - 1 + sin(b) * 7.6, 15.5, b + PI / 2); } },
    skirt(g, C, A) { /* 燕尾：后面两条长的，前面短短一截 */
      const P = S.P; for (const [x, d, l] of [[-9.4, 0.1, 27], [-5, -0.06, 25]]) strand(g, A, P.coat[2], A.T(x, -33), A.P.cloak * 0.55 + 0.72 + d, l, 8.4, 5.4, { wave: 0.09, trim: [P.gold[2], 1.2], folds: null });
      const K = skirt(g, A, P.coat[0], { len: 11, out: 1.8, x0: -10, x1: 11, trim: [P.gold[0], 1.5], slit: [0.62, 0.7], n: 5 }); K.fold(0.3, P.coat[2], 1.2, 0.2, 0.9);
    },
    torso(g) {
      const P = S.P, [c, hi, dk] = P.coat, G = P.gold; shaded(g, c, "M-10 -28L-9.4 -56L10.4 -56L11.4 -28Z"); fill(g, P.lin[2], "M1.4 -56L10.4 -56L10.8 -40L6.6 -30.6L3.8 -34Z"); fill(g, P.lin[0], "M2.6 -56L10 -56L10.2 -41L6.8 -33L4.8 -36Z"); line(g, P.lin[1], 1, "M8.8 -54L9 -42"); /* 梅红马甲 */
      fill(g, dk, "M-1 -57L4.4 -57L6 -36.6L2.6 -33.4Q-2.4 -44 -1 -57Z"); fill(g, hi, "M0.6 -56.4L3.4 -56.4L4.6 -40.4Q0.4 -47 0.6 -56.4Z"); for (const y of [-46.4, -41.2]) dot(g, G[0], 7.6, y, 1.15); /* 翻领、金扣子 */
      fill(g, P.coat[3], "M-10.6 -36.6L11.4 -36.6L11.8 -31L-10.8 -31Z"); line(g, G[0], 1, "M-10.4 -35.8L11.2 -35.8"); fill(g, G[0], "M5.2 -38l4 4.2l-4 4.2l-4 -4.2z"); keyhole(g, P.coat[3], 5.2, -34, 2.2);
      line(g, G[2], 1.6, "M-8.8 -31.6Q-4.6 -24.6 0.6 -31"); line(g, G[1], 0.7, "M-8.4 -31Q-4.6 -25.2 0.2 -30.6"); /* 表链 */
    },
    head(g, C, A) {
      const P = S.P, G = P.gold, hat = S.hat, low = 3.4 * S.fear, H = { ...C, hair: C.hair === "#2a2030" ? "#2c2428" : C.hair };
      if (hat) { g.save(); g.clip(UNDER); locks(g, "chenluo", H.hair, "back", { lite: "#a77ad0" }); g.restore(); } else locks(g, "chenluo", H.hair, "back", { lite: "#a77ad0" });
      face(g, H); ear(g, H.skin); dot(g, "rgba(255,250,232,0.72)", 8.8, -66.6, 4.5);
      /* 眼睛：平时没精打采地往下压，隔一会儿往两边瞟一眼；怕死时瞪圆了 */
      const fr = S.fear > 0.5, look = (S.an % 4.2) < 0.5 ? -1.2 : (S.an % 4.2) < 0.9 ? 1 : 0, ex = 9 + look * 0.8, h = fr ? 3.3 : 2.4; if (A.s.eyes != null && A.s.eyes < 0.3) line(g, "#1b1830", 1.4, "M6.6 -66.2Q9 -65 11.4 -66.3"); else { g.fillStyle = "#1b1830"; g.beginPath(); g.ellipse(ex, -66.4, fr ? 2 : 1.8, h, 0, 0, 7); g.fill(); dot(g, "#ffffff", ex + 0.6, -67.4, fr ? 1 : 0.7); if (!fr) line(g, "#2b2328", 1.2, "M6.6 -68.7Q9 -69.6 11.4 -68.3"); }
      line(g, "#2b2328", 1.5, fr ? "M5 -72.4L9.8 -74.6" : "M4.6 -72.8L9.8 -73.4"); if (fr) line(g, "#7a3a34", 1.2, "M7 -59.6Q8.2 -60.8 9.4 -59.6Q10.6 -58.4 11.8 -59.6"); else line(g, "rgba(110,50,46,0.75)", 1.1, "M7.6 -59.6Q9.8 -58.6 11.8 -60.2");
      if (hat) { g.save(); g.clip(UNDER); locks(g, "chenluo", H.hair, "top", { lite: "#a77ad0" }); g.restore(); } else locks(g, "chenluo", H.hair, "top", { lite: "#a77ad0" });
      line(g, G[2], 2.6, "M13.6 -66.6A4.8 4.8 0 1 1 13.6 -66.7"); line(g, G[0], 1.6, "M13.6 -66.6A4.8 4.8 0 1 1 13.6 -66.7"); line(g, G[0], 1.1, "M4 -66.4L-1 -66.8"); line(g, "rgba(255,255,255,0.95)", 1.2, "M6.4 -69Q7.2 -70.2 8.8 -70.4"); /* 单片眼镜 */
      if (hat) { if (S.ready || S.col) glow(g, S.col || G[0], 2, -88, 25, 0.5 + 0.12 * sin(S.an * 5)); drawHat(g, P, 1.4 + low * 0.5, -75.4 + low, 1, -0.07 + 0.2 * S.fear); }
    },
    over(g, C, A) { /* 披风搭在肩上的那一截、领巾；怕死时整个裹到身前 */
      const P = S.P, G = P.gold; fill(g, P.coat[3], "M-13.6 -41Q-14.4 -59 0 -59.4L3.6 -57.6Q-4.6 -50 -5.6 -37.6Z"); fill(g, P.coat[0], "M-12.6 -42Q-13.4 -58.4 0 -58.6L2.2 -57.4Q-5.6 -49.4 -6.4 -39Z"); fill(g, SHADE, "M-12.6 -42Q-13.4 -58.4 -4 -58.4Q-8.6 -50 -8.8 -40Z"); line(g, G[0], 1.4, "M2 -57.2Q-5.6 -49.4 -6.4 -39");
      fill(g, P.cream[2], "M-3.4 -58.6Q5 -54 12.6 -58L12.6 -53L9.4 -52.4L10.4 -44.6L6.6 -47L3 -44L3.8 -52.4Z"); fill(g, P.cream[0], "M-3 -58.6Q5 -54.6 12 -58L12 -53.8L8.8 -53.4L9.4 -46.6L6.4 -48.6L3.6 -46.2L4 -53.2Z"); line(g, P.cream[2], 1, "M8.8 -53.4L4 -53.2M6.4 -52.4L6.4 -48.8"); line(g, G[0], 1, "M7 -62Q0.6 -58 2.6 -51.4"); /* 眼镜链子 */
      dot(g, P.gem[2], 6.5, -54, 2.7); dot(g, P.gem[0], 6.5, -54.2, 2.1); dot(g, P.gem[1], 5.9, -54.9, 0.8);
      if (S.fear > 0.02) { const k = S.fear, w = sin(S.an * 24) * 0.5 * k; g.save(); g.globalAlpha *= Math.min(1, k * 1.6); g.translate((1 - k) * -9, 0); fill(g, P.coat[3], `M-13 -56Q2 -62 14 -55Q17.4 -42 ${15 + w} -26Q9 -21.6 3 -25.4Q-4 -21 -11.6 -26Q-16 -42 -13 -56Z`); fill(g, P.coat[0], `M-12 -55.4Q2 -61 13.2 -54.4Q16.2 -42 ${13.8 + w} -27Q8.6 -23.4 3 -26.8Q-4 -22.8 -10.6 -27Q-14.6 -42 -12 -55.4Z`); fill(g, P.lin[0], `M6.4 -58Q11.4 -57 13.2 -54.4Q16.2 -42 ${13.8 + w} -27L10.4 -25.4Q13 -42 6.4 -58Z`); line(g, P.coat[2], 1.4, "M-6 -55Q-8 -40 -5 -27M0.6 -57Q-0.6 -42 2.4 -28"); line(g, G[0], 1.5, `M-10.6 -27Q-4 -22.8 3 -26.8Q8.6 -23.4 ${13.8 + w} -27`); line(g, G[0], 1.2, "M6.4 -58Q13 -42 10.4 -25.4"); g.restore(); }
    },
    weapon(g, C, tip, pose) { /* 手杖：黑漆杆，金箍，杖头一颗圆的，中间一个钥匙孔。手在 18 */
      const P = S.P, G = P.gold, e = 18 - (pose && pose.tail != null ? pose.tail : 12), hot = S.ready || S.col; g.shadowBlur = 0; g.shadowColor = "transparent";
      line(g, "#0f0b1c", 5.2, `M0 ${e}L0 ${tip - 4}`); line(g, "#3d3358", 3.2, `M0 ${e}L0 ${tip - 4}`); line(g, "#8f80bd", 1, `M0.8 ${e + 3}L0.8 ${tip - 8}`); line(g, G[2], 5, `M0 ${e}L0 ${e + 3}`); line(g, G[0], 3.4, `M0 ${e}L0 ${e + 3}`); line(g, G[2], 5.6, `M0 ${tip - 6}L0 ${tip - 5}`); line(g, G[0], 4, `M0 ${tip - 6}L0 ${tip - 5}`);
      if (hot) glow(g, S.col || G[0], 0, tip + 1, 17, 0.8); dot(g, G[2], 0, tip + 1, 6.6); dot(g, G[0], 0, tip + 1, 5.5); dot(g, G[1], 1.8, tip + 2.8, 1.5); g.save(); g.translate(0, tip + 1); g.rotate(PI); keyhole(g, hot ? S.col || "#fffbe0" : "#1b1530", 0, 0, 3.4); g.restore();
    } }
});
