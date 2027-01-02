/* 皮肤「丰年」（岩谷，2026-12-28）。代号 harvest，登记名 yangu-harvest。骨架、动作、判定都不动，只换样子、拿法和特效。
   岩谷放下刀以后成了好君主，不再打仗，专心盖房子、种地。所以：王冠是麦穗编的，王袍是稻草蓑衣，一身蓝印花布，腰上挂着木匠弹线用的墨斗，嘴里叼一根麦子。
   「戏刃」也改了行：刀身打弯，装上长柄，成了一把割麦子的镰刀，刀口还留着那一线暗红。从头到脚一整套，原来的短褐、斗笠、酒葫芦、石肩甲一样都不留（斗笠给稻草人戴了）。
   蓑衣的颜色跟着怒气走：平时是浅黄，越忍越熟，满了草尖烧起来。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 harvest-yangu-fx.js，拿法在 holds.js 的 "yangu-harvest"。 */
import { addLooks, tone, fill, line, dot, shaded, cape, strand, skirt, face, eye } from "./rig-looks.js?v=1798876846";
import { straw, ear, shine, CLOTH, INK, WOOD } from "./harvest-yangu-fx.js?v=1798876846"; import { harvestHold } from "./harvest-yangu-moves.js?v=1798876846";

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => k * k * (3 - 2 * k);
/* blue 蓝印花布：面、亮、暗；cream 白花、领口；hair 头发：面、亮、暗；legs 裤子；wrap 绑腿；shoe 草鞋 */
const W = { blue: ["#35579b", "#5a82c8", "#1f3566"], cream: "#f6ecd2", hair: ["#5a4638", "#846950", "#382a22"], legs: "#e6d6ae", shoe: "#b98838", wrap: "#8a6428" };
let S = { p: straw(0), hot: false, side: -1, base: null, low: 0, a: null }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

/* 镰刀往哪边弯：总是朝着挥过去的那一边。第一刀、空中、止戈是往下砍；第二、三刀、戏刃、闪攻是往前、往上带，刚起手时在手里转半圈 */
function sideOf(P) { const f = P.strike && P.strike.fx; if (!f) return -1; const u = f.u; if (["l1", "air", "judge"].includes(f.move)) return -1; if (f.move === "l3") return u > 2.4 ? 1 - 2 * smooth(clamp((u - 2.4) / 0.5, 0, 1)) : 1; return u < 0.5 ? -1 + 2 * smooth(u / 0.5) : u > 2.5 ? 1 - 2 * smooth(clamp((u - 2.5) / 0.5, 0, 1)) : 1; }

/* 一排草尖：从 (x0,y0) 到 (x1,y1) 往下垂，中间鼓出去 sag，n 根，每根垂 d */
function fringe(g, c, x0, y0, x1, y1, sag, n, d, top, sw = 0) { const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * sin(PI * t)]; g.fillStyle = c; g.beginPath(); g.moveTo(...top[0]); g.lineTo(x0, y0); for (let i = 0; i < n; i++) { const m = at((i + 0.5) / n), e = at((i + 1) / n), o = (i + 0.5) / n - 0.5; g.lineTo(m[0] + o * 5 + sw, m[1] + d * (i % 2 ? 1 : 0.72)); g.lineTo(e[0], e[1]); } for (let i = top.length - 1; i > 0; i--) g.lineTo(...top[i]); g.closePath(); g.fill(); }
/* 印花：白的小梅花 */
const bloom = (g, x, y, r) => { g.fillStyle = W.cream; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - PI / 2, X = x + cos(a) * r, Y = y + sin(a) * r; g.moveTo(X + r * 0.62, Y); g.arc(X, Y, r * 0.62, 0, TAU); } g.fill(); };

/* 镰刀：长柄，刀身往旁边弯出去（side -1 朝挥下去的那边，1 朝挥上去的那边）。朝 +y；y0 柄尾，y1 刀背的顶 */
function scythe(g, y0, y1, ready, hot, an, side) {
  g.save(); g.lineCap = "round"; const m = y1 - 9; line(g, "#3e2614", 5.4, `M0 ${y0}L0 ${m}`); line(g, WOOD[1], 3.4, `M0 ${y0}L0 ${m}`); line(g, WOOD[2], 1.1, `M0.9 ${y0 + 1}L0.9 ${m - 4}`); line(g, "#3e2614", 6, `M0 ${y0}L0 ${y0 + 1.6}`); g.save(); g.scale(-side, 1); /* 刀身是朝 -x 画的；柄不跟着翻，不然转刀的那一下会变细 */
  const B = `M3.4 ${m - 5}Q4.4 ${m + 12} -7 ${m + 14.4}Q-22 ${m + 15.6} -33 ${m + 1}Q-20.6 ${m + 7} -10.4 ${m + 5.6}Q-3.6 ${m + 4} -3.2 ${m - 5}Z`; g.lineJoin = "round"; line(g, "#33261e", 2.8, B); if (hot) { for (const [x, y] of [[-4, 9], [-14, 11], [-24, 7]]) shine(g, "#ff6a2c", x, m + y, 13, 0.75); } fill(g, "#efe6d6", B); fill(g, hot ? "#ff9a4a" : "#b9b2a8", `M3.4 ${m - 5}Q4.4 ${m + 12} -7 ${m + 14.4}Q-22 ${m + 15.6} -33 ${m + 1}Q-21 ${m + 11.4} -7.4 ${m + 10.8}Q0.8 ${m + 10} 0.6 ${m - 5}Z`); line(g, hot ? "#fff0c0" : INK, hot ? 1.9 : 1.6, `M-30 ${m + 2.4}Q-20 ${m + 7.4} -10.4 ${m + 6.2}Q-4 ${m + 5} -2.8 ${m - 3}`); /* 刀背暗一点；刀口一线暗红 */
  if (ready) for (let i = 0; i < 5; i++) { const k = (an * 0.9 + i / 5) % 1, x = -14 + sin(i * 2.4 + an * 2) * 15; shine(g, "#ffd25a", x, m + 13 + 13 * k, 7 * (1 - k) + 1.5, 1 - k); dot(g, "#fff6cf", x, m + 13 + 13 * k, 1.6 * (1 - k) + 0.3); } /* 大招攒满：刀背上飘起几点光 */ g.restore();
  line(g, "#7a2414", 6.8, `M0 ${m - 4.4}L0 ${m - 0.4}`); line(g, CLOTH, 5, `M0 ${m - 4.4}L0 ${m - 0.4}`); const w = sin(an * 3.1) * 2; g.strokeStyle = CLOTH; g.lineWidth = 2.6; g.beginPath(); g.moveTo(2, m - 2); g.quadraticCurveTo(7 + w, m - 4, 9 + w, m - 11); g.stroke(); /* 接口扎着红布 */
  g.restore();
}

/* 小动作里的表情：还是他那只圆眼睛、那道眉毛，只是看着手里、眯起来、瞪麻雀。a.mood 是哪一种，a.look / a.lookY 往哪看 */
function mug(g, A, a, dk) {
  const m = a.mood, x = 8.6 + 0.75 * a.look, y = -67.4 + 0.75 * a.lookY, lip = "rgba(110,50,46,0.8)", brow = (by, t, w = 1.5) => line(g, dk, w, `M5.6 ${by + t}L11 ${by - t}`), mouth = (d, w = 1.15) => line(g, lip, w, d), hole = (X, Y, rx, ry) => { g.fillStyle = "#5a2620"; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, TAU); g.fill(); };
  const shut = m === "chew" || m === "yawn" || m === "sleep" || m === "smug"; if (shut) line(g, "#1b1830", 1.5, m === "sleep" || m === "yawn" ? "M6.2 -67Q8.6 -65.6 10.8 -67.1" : "M6.2 -66.4Q8.6 -68.9 10.9 -66.6"); /* 眯着：往上弯是高兴，往下弯是睡着 */
  else { const big = m === "wow" ? 1.14 : 1, lid = m === "tired" ? 0.56 : m === "focus" || m === "mad" ? 0.3 : 0; g.save(); if (lid) { g.beginPath(); g.rect(x - 4, y - 2.1 + 4.2 * lid, 8, 6); g.clip(); } g.fillStyle = "#1b1830"; g.beginPath(); g.ellipse(x, y, 1.7 * big, 2.1 * big, 0, 0, TAU); g.fill(); dot(g, "rgba(255,255,255,0.92)", x + 0.55, y - (lid ? 0.1 : 0.75), 0.62); g.restore(); if (lid) { const Y = y - 2.1 + 4.2 * lid, t = m === "mad" ? 0.7 : 0; line(g, "#1b1830", 1.2, `M${x - 2.3} ${Y - t}L${x + 2.1} ${Y + t * 0.6}`); } }
  if (m === "mad") brow(-70.4, -0.9, 1.8); else if (m === "focus" || m === "blow") brow(-70.9, -0.2); else if (m === "wow") brow(-72.6, 0.2); else if (m === "tired") brow(-71.2, 1.1); else brow(-71.8, 0.5);
  if (m === "chew") { const k = 0.5 + 0.5 * sin(A.an * 13); line(g, "rgba(96,44,36,0.55)", 1.1, `M5.4 ${-61.4 + 0.6 * k}Q6 -57.2 10 -57.6Q14.4 ${-58 - 0.4 * k} 14.3 ${-62.2 - 0.3 * k}Q14 -65 11.6 -65.4`); g.fillStyle = A.C.skin; g.beginPath(); g.ellipse(9.7, -61.7, 4.3 + 0.3 * k, 3.8 + 0.5 * k, 0.1, 0, TAU); g.fill(); g.fillStyle = "rgba(214,104,66,0.3)"; g.beginPath(); g.ellipse(8.4, -61.8, 2.7, 1.7, 0, 0, TAU); g.fill(); mouth(`M11.4 ${-62.6 + 0.5 * k}Q12.4 ${-61.6 + 0.9 * k} 13.8 -62.6`, 1.3); } /* 腮帮子鼓着，一动一动 */
  else if (m === "blow") { hole(11.4, -60.6, 0.95, 1.05); line(g, "rgba(120,50,40,0.35)", 0.9, "M8.2 -62.2Q7 -60.4 8.4 -58.8"); } else if (m === "open") hole(9.8, -60.4, 2, 1.7); else if (m === "yawn") hole(9.8, -60, 1.9, 2.6); else if (m === "sleep") hole(10.4, -60.4, 1, 0.8); else if (m === "wow") hole(10.2, -60.4, 1, 1.2);
  else mouth(m === "mad" ? "M7.4 -59.8Q9.6 -61.4 11.8 -60.2" : m === "tired" ? "M7.4 -60.3L11.4 -60.2" : m === "smile" || m === "smug" ? "M6.4 -61.2Q9.4 -58.4 12.2 -61.6" : m === "focus" ? "M7.6 -60.4Q9.6 -60.9 11.4 -60.3" : "M6 -60.8Q9 -59.4 12 -61");
}

addLooks({
  "yangu-harvest": { under: true, th: "harvest",
    leg: [W.legs, 6, W.shoe, W.wrap], arm: () => ({ col: W.blue[0], w: 6.4, cuff: W.cream }),
    back(g, C, A) {
      const s = A.s, hot = (s.cuts || 0) > 0 || !!s.empowered; S = { p: straw((s.rage || 0) / 100, (s.cuts || 0) > 0), hot, a: s.har || null, side: s.har && s.har.side > 0 && !A.P.strike ? -1 + 2 * s.har.side : sideOf(A.P), base: g.getTransform(), low: s.ground && !A.P.rot ? 1.5 - A.P.y : null }; const p = S.p, o = { hem: "rag", wave: 0.08, folds: null, top: -56 };
      { const n = A.H(-10, -75.4), a = A.P.hairA; strand(g, A, tone(CLOTH, -0.28), n, a - 0.42, 19, 3.6, 3.6, { wave: 0.24, ph: 1 }); strand(g, A, CLOTH, n, a - 0.12, 24, 3.8, 3.8, { wave: 0.24 }); } /* 麦冠后面系的红布条 */
      cape(g, A, tone(p[2], -0.3), 40, 30, { ...o, n: 8, x0: -13, x1: 5 }); cape(g, A, p[2], 37, 27, { ...o, n: 7, x0: -12, x1: 5, ph: 0.3, folds: [0.14, 0.3, 0.46, 0.62, 0.78] }); cape(g, A, p[0], 28, 23, { ...o, n: 7, x0: -12.4, x1: 4, ph: 0.6, folds: [0.2, 0.38, 0.56, 0.74] }); cape(g, A, p[1], 16, 19, { ...o, n: 6, x0: -12.6, x1: 3, ph: 0.9 }); /* 蓑衣：一层压一层的草 */
      if ((s.cuts || 0) > 0) { const c = A.P.cloak + A.P.lean * 0.5, q = A.T(-5, -55); for (let i = 0; i < 6; i++) { const a = c + (i / 5 - 0.5) * 0.5, l = 35 + 4 * sin(A.an * 13 + i * 2); shine(g, i % 2 ? "#ffc04a" : "#ff5a24", q[0] + cos(a) * l, q[1] + sin(a) * l, 8 + 2.4 * sin(A.an * 17 + i * 3), 0.95); } } /* 满了：草尖烧着 */
    },
    skirt(g, C, A) {
      const S1 = skirt(g, A, W.blue[0], { len: 14, out: 3.6, top: -35, x0: -10.6, x1: 11.6, trim: [W.cream, 2.2] }); S1.fold(0.4, W.blue[2], 1.3, 0.2, 0.86); S1.fold(0.7, W.blue[2], 1.3, 0.2, 0.86); for (const [t, k] of [[0.55, 0.62], [0.86, 0.5]]) { const q = S1.at(t, k); bloom(g, q[0], q[1], 1.35); }
      const o = A.T(-6.6, -31), sw = sin(A.an * (2.2 + A.run * 7)) * (0.1 + 0.28 * A.run) + A.run * 0.45 - A.P.lean * 0.4 + (S.a && A.s.st === "idle" ? 1.1 * S.a.sit : 0), x = o[0] - sin(sw) * 9, y = o[1] + cos(sw) * 9; line(g, INK, 1.4, `M${o[0]} ${o[1]}L${x} ${y}`); g.save(); g.translate(x, y); g.rotate(sw); fill(g, "#3e2614", "M-5.4 -2h10.6q2 0 2 2.4v4.4q0 2 -2 2h-10.6q-1.6 0 -1.6 -2v-4.8q0 -2 1.6 -2z"); fill(g, WOOD[1], "M-4.8 -0.9h9.6q1.2 0 1.2 1.4v3.8q0 1.3 -1.2 1.3h-9.6q-0.9 0 -0.9 -1.3v-4q0 -1.2 0.9 -1.2z"); dot(g, "#3e2614", -1.6, 2.4, 2.7); dot(g, WOOD[2], -1.6, 2.4, 1.7); dot(g, INK, -1.6, 2.4, 0.8); dot(g, "#241610", 3.5, 2.4, 1.3); g.restore(); /* 墨斗 */
    },
    torso(g) {
      const [c, hi, dk] = W.blue; shaded(g, c, "M-10.8 -27.6L-9.4 -56L10.4 -56L12 -27.6Z"); fill(g, W.cream, "M0.6 -56L9.4 -56L5.2 -44Z"); line(g, W.cream, 2.6, "M9.6 -56L-2.6 -36.6"); line(g, dk, 0.9, "M11 -54.4L-1 -36"); line(g, hi, 1, "M-3.4 -54Q-4.4 -46 -4 -38"); bloom(g, 7.6, -40.4, 1.5);
      fill(g, "#7a2414", "M-11.4 -36.8h24v6.6h-24z"); fill(g, CLOTH, "M-11.2 -35.8h23.6v4.6h-23.6z"); line(g, "#ffb08a", 1, "M-10.6 -34.6h22.4"); fill(g, CLOTH, "M4 -32L9.4 -32L11.4 -21L8 -22.6L5.6 -19.6Z"); line(g, "#7a2414", 1, "M6.6 -31L8 -23"); dot(g, "#7a2414", 6.6, -33.4, 3.3); dot(g, "#f0764a", 6.6, -33.6, 2.3); /* 红腰带打个结 */
    },
    head(g, C, A) {
      const a = S.a, m = a && a.mood, cap = a ? a.cap : 0, tug = () => { if (cap > 0.01) { g.translate(1.6 * cap, 8.6 * cap); g.translate(2, -74); g.rotate(0.1 * cap); g.translate(-2, 74); } }; /* 打盹：麦冠往下拉，盖住眼睛 */
      const [h, hi, dk] = W.hair, p = straw(0.75 + 0.25 * ((A.s.rage || 0) / 100), (A.s.cuts || 0) > 0), w = sin(A.an * (2.6 + A.run * 9)) * (0.05 + 0.08 * A.run); g.save(); tug(); for (const [x, y, a, z] of [[-7.4, -77, -2.36, 0.5], [-2.4, -79, -1.86, 0.56], [3.8, -79.2, -1.34, 0.56], [9, -77.2, -0.86, 0.5]]) ear(g, x, y, a - w, z, [p[2], p[0], p[2]]); g.restore(); /* 冠的远处那一排 */
      fill(g, dk, "M-10 -76Q-15.4 -69 -13.4 -58.6Q-15 -54.6 -17 -53.4Q-10 -52.4 -5.4 -57L-3 -70Z"); face(g, C); if (m || (a && (a.look || a.lookY))) mug(g, A, a, dk); else eye(g, A, { h: 2.1, brow: dk, by: -71.8, tilt: 0.6, mouth: "M6 -60.8Q9 -59.4 12 -61" }); g.fillStyle = "rgba(214,104,66,0.24)"; g.beginPath(); g.ellipse(4.4, -62.8, 2.9, 1.7, 0, 0, TAU); g.fill();
      fill(g, h, "M-11.2 -60.4L-12.8 -73Q-10 -83.6 2 -83Q13.4 -82 14 -72L9.4 -74.6L7.6 -70.4L3 -74L-0.6 -70L-4.8 -72.6L-6.6 -60.8L-9 -57.4Z"); line(g, hi, 1.3, "M-8.6 -72Q-9.4 -67 -8.8 -62.6"); line(g, dk, 1, "M3 -74Q3 -76 1.8 -77.6M9.4 -74.6Q9 -76.6 7.6 -78");
      g.save(); tug(); line(g, "#7a4a14", 5.2, "M-12.4 -73.6Q0 -80 14.6 -73.8"); line(g, p[0], 3.4, "M-12.4 -73.6Q0 -80 14.6 -73.8"); line(g, p[2], 1, "M-9.6 -73.2L-7.8 -76.4M-5.6 -74.6L-3.8 -78M-1.4 -75.6L0.4 -78.8M3 -75.6L4.6 -78.6M7.2 -75L8.8 -77.8M11.2 -73.8L12.6 -76.2"); /* 草编的圈 */
      for (const [x, y, a, z] of [[-10.4, -75.6, -2.62, 0.8], [-5.2, -77.4, -2.12, 0.86], [0.6, -78.2, -1.6, 0.98], [6.4, -77.6, -1.1, 0.86], [11.6, -75.6, -0.6, 0.8]]) ear(g, x, y, a + w * (x < 0 ? -1 : 0.6), z, p); dot(g, "#7a2414", 0.6, -77, 3.1); dot(g, CLOTH, 0.6, -77.2, 2.2); dot(g, "#ffc0a0", 0, -78, 0.7); g.restore();
      if (!A.s.eyes && A.s.st !== "ko" && A.s.st !== "dead" && !(a && a.bare)) { const a = -0.3 + 0.1 * sin(A.an * 2.1) + w; g.strokeStyle = "#8a6420"; g.lineWidth = 1.9; g.beginPath(); g.moveTo(11, -60.8); const X = 11 + cos(a) * 8.4, Y = -60.8 + sin(a) * 8.4; g.lineTo(X, Y); g.stroke(); g.strokeStyle = "#e0bc58"; g.lineWidth = 0.9; g.stroke(); ear(g, X, Y, a + 0.5, 0.5, p); } /* 叼着一根麦子 */
    },
    over(g, C, A) { const p = S.p, sw = -A.run * 2.4 + 0.8 * sin(A.an * 3), T = [[-7.6, -60], [9.4, -60]]; fringe(g, tone(p[2], -0.28), -15.6, -45.6, 16.4, -45.6, 3.4, 9, 7.6, T, sw); fringe(g, p[0], -15, -46.6, 15.8, -46.6, 3.2, 9, 6, T, sw); fringe(g, p[2], -13.2, -51.4, 13.8, -51.4, 3.4, 8, 5.6, T, sw * 0.6); fringe(g, p[1], -12.8, -52.4, 13.4, -52.4, 3.2, 8, 4.2, T, sw * 0.6); line(g, tone(p[2], -0.1), 1, "M-6 -57L-9.6 -49.6M-2 -56.4L-3.8 -47.6M2.4 -56.2L2.8 -47M6.6 -56.8L9.6 -48.6"); line(g, "#7a2414", 4.6, "M-7.4 -58.6Q1 -54.6 9.4 -58.6"); line(g, CLOTH, 3, "M-7.4 -58.6Q1 -54.6 9.4 -58.6"); fill(g, CLOTH, "M5 -56.6L9 -57L11.6 -48.4L8.4 -49.6L6.6 -47.4Z"); dot(g, "#7a2414", 6.8, -56.8, 2.4); dot(g, "#f0764a", 6.8, -57, 1.6); }, /* 蓑衣的披肩：两层草，红绳系着 */
    weapon(g, C, tip, pose, an) {
      const ready = g.shadowBlur > 8; g.shadowBlur = 0; const tail = pose && pose.tail ? pose.tail : 17; g.save(); if (S.low != null && S.base) { const m = g.getTransform(); g.setTransform(S.base); g.beginPath(); g.rect(-220, -400, 440, 400 + S.low); g.clip(); g.setTransform(m); } /* 刀尖砍进土里的那一截不画 */
      scythe(g, 18 - tail, tip + 1, ready, S.hot, an, Math.abs(S.side) < 0.12 ? 0.12 * (S.side < 0 ? -1 : 1) : S.side); g.restore(); },
    hold(g, C, A, fh, bh) { if (S.a) harvestHold(g, S.a, A, fh, bh, C.skin); } /* 小动作：手边的磨刀石、麦子、来蹭饭的麻雀 */ }
});
