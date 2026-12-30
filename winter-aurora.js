/* 冬天的皮肤「极光」（乐尼，2026-12-29）。代号 aurora，登记名 lenie-aurora。骨架、动作、判定都不动，只换样子和特效。
   他本来就穿着大一号的外套，这款是一件大号羽绒服：护目镜推在乱头发上，围巾是一截极光，剑是一整块透光的冰。
   从头到脚一整套，原来的衣服一样都不留。这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 winter-aurora-fx.js。 */
import { addLooks, tone, fill, line, dot, seg, face, eye } from "./rig-looks.js?v=1798604579";
import { AUR } from "./winter-aurora-fx.js?v=1798604579";

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const go = (p, a, l) => [p[0] + cos(a) * l, p[1] + sin(a) * l];
/* 颜色。coat 羽绒服：面、亮、暗、缝线；pants 裤子、boot 靴子、bcuff 靴口；glove 手套；knit 罗纹口；fur 帽子的毛；hair 头发；aur 极光三段（近、中、远） */
const W = { coat: ["#f7b93a", "#ffe08a", "#d08a22", "#9c5f1c"], pants: "#5163ad", boot: "#eef2fb", bcuff: "#f7b93a", glove: "#4a5ca6", knit: "#8a541c", fur: ["#fff9ee", "#e6d3b2"], hair: "#f4ecda", aur: AUR };
const path = (() => { const m = new Map(); return (d) => { let p = m.get(d); if (!p) m.set(d, p = new Path2D(d)); return p; }; })();
/* 极光的颜色，顺着 p → q 走。a0、a1 头尾多浓 */
function light(g, p, q, a0 = 1, a1 = 1) { const G = g.createLinearGradient(p[0], p[1], q[0], q[1]), h = (c, a) => c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0"); W.aur.forEach((c, i) => G.addColorStop(i / 2, h(c, a0 + (a1 - a0) * i / 2))); return G; }

/* 围巾：一截会飘的光，越往后越淡，上沿一根一根的光柱。p 从哪出来，a 朝哪，l 多长，w0 → w1 多宽 */
function ribbon(g, A, p, a, l, w0, w1, ph, al) {
  const N = 9, f = 2.6 + A.run * 7, L = [], R = [], C = []; let q = p; for (let i = 0; i <= N; i++) { const k = i / N, t = a + 0.26 * (1 + A.run * 0.5) * sin(A.an * f - i * 0.7 + ph) * (0.25 + k), h = (w0 + (w1 - w0) * k) / 2 * (1 + 0.16 * sin(A.an * 3 + i * 1.3 + ph)); if (i) q = go(q, t, l / N); C.push(q); L.push([q[0] - sin(t) * h, q[1] + cos(t) * h]); R.push([q[0] + sin(t) * h, q[1] - cos(t) * h]); }
  g.save(); g.fillStyle = light(g, p, C[N], al, al * 0.22); g.beginPath(); g.moveTo(...L[0]); for (let i = 1; i <= N; i++) g.lineTo(...L[i]); for (let i = N; i >= 0; i--) g.lineTo(...R[i]); g.closePath(); g.fill(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1;
  g.lineCap = "round"; for (let i = 1; i < N; i++) { const k = i / N, u = 5 + 8 * Math.abs(sin(i * 2.3 + A.an * 2.2 + ph)), c = W.aur[Math.min(2, Math.floor(k * 3))]; g.globalAlpha = al * 0.7 * (1 - k * 0.8); g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); g.moveTo(...R[i]); g.lineTo(R[i][0] - 1.5, R[i][1] - u); g.stroke(); } g.globalAlpha = al * 0.8; g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1; g.beginPath(); g.moveTo(...R[0]); for (let i = 1; i < N - 2; i++) g.lineTo(...R[i]); g.stroke(); g.restore();
}
/* 羽绒服的一格：左右往外鼓，上面亮、下面暗，缝线上有几道小褶 */
function puff(g, x0, x1, y0, X0, X1, y1, b = 2.4) {
  const m = (y0 + y1) / 2, d = `M${x0} ${y0}Q${(x0 + X0) / 2 - b} ${m} ${X0} ${y1}L${X1} ${y1}Q${(x1 + X1) / 2 + b} ${m} ${x1} ${y0}Z`, [c, hi, lo, sm] = W.coat; fill(g, c, d); g.save(); g.clip(path(d)); g.globalAlpha *= 0.85; fill(g, hi, `M${x0 + 4} ${y0 + 0.6}Q${(x0 + x1) / 2} ${y0 + 1.4} ${x1 + 1} ${y0 + 0.4}L${x1 + 1} ${y0 + 2.6}Q${(x0 + x1) / 2} ${y0 + 4.2} ${x0 + 4} ${y0 + 2.4}Z`); g.globalAlpha *= 0.62;
  fill(g, lo, `M${X0 - 4} ${y1 + 1}L${X1 + 4} ${y1 + 1}L${X1 + 4} ${y1 - 2.2}Q${(x0 + x1) / 2} ${y1 - 0.8} ${X0 - 4} ${y1 - 3}Z`); fill(g, lo, `M${X0 - 5} ${y0 - 1}L${x0 + 3.6} ${y0 - 1}Q${X0 + 1.4} ${m} ${X0 + 3} ${y1 + 1}L${X0 - 5} ${y1 + 1}Z`); g.restore(); line(g, sm, 1.1, `M${X0} ${y1}L${X1} ${y1}`); for (const k of [0.22, 0.44, 0.84]) { const x = X0 + (X1 - X0) * k; line(g, sm, 0.8, `M${x.toFixed(1)} ${y1}l0.6 -1.9M${(x + 1.6).toFixed(1)} ${y1}l0.5 1.8`); }
}
/* 冰剑：一整块冰，三个面，里头透着极光。朝 +y，y0 护手，y1 尖 */
function iceSword(g, y0, y1, hot, an) {
  const m = y0 + (y1 - y0) * 0.6, d = `M-4.6 ${y0}L-6.2 ${m}L0.4 ${y1}L6.4 ${m - 3}L4.8 ${y0}Z`; g.strokeStyle = "#2f5f8f"; g.lineWidth = 2.2; g.stroke(path(d)); g.fillStyle = "#dff6ff"; g.fill(path(d)); g.fillStyle = light(g, [0, y1], [0, y0 - 6], 0.62, 0.9); g.fill(path(d));
  fill(g, "rgba(255,255,255,0.72)", `M-4.6 ${y0}L-6.2 ${m}L0.4 ${y1}L-1.6 ${m - 1}L-1.4 ${y0}Z`); fill(g, "rgba(40,80,150,0.24)", `M4.8 ${y0}L6.4 ${m - 3}L0.4 ${y1}L2.6 ${m - 4}L2.2 ${y0}Z`); line(g, "rgba(255,255,255,0.95)", 1, `M-1.5 ${y0 + 2}L-1.6 ${m - 1}L0.2 ${y1 - 2}M3.4 ${y0 + 6}L1 ${y0 + 12}`);
  line(g, "#29365f", 5.4, "M-8.6 21.4L8.6 21.4"); line(g, "#c7d6f2", 3.2, "M-8.2 20.9L8.2 20.9"); for (const s of [-1, 1]) { g.fillStyle = W.aur[1]; g.beginPath(); g.moveTo(s * 7.4, 18.2); g.lineTo(s * 12, 20.6); g.lineTo(s * 7.8, 24.4); g.closePath(); g.fill(); g.strokeStyle = "#eafbff"; g.lineWidth = 0.9; g.stroke(); } line(g, "#29365f", 5.2, "M0 9.6L0 19.4"); line(g, "#a9bae6", 3.2, "M0 9.6L0 19.4"); line(g, "#5a6fae", 1.1, "M-1.6 11.4l3.2 1.4M-1.6 14.2l3.2 1.4"); dot(g, "#29365f", 0, 8, 3.4); dot(g, W.aur[0], 0, 7.8, 2.3); dot(g, "#ffffff", -0.7, 7, 0.8);
  if (hot) for (let i = 0; i < 6; i++) { const k = (an * 1.5 + i / 6) % 1, y = y0 + (y1 - y0) * ((i * 0.37) % 1), s = i % 2 ? 1 : -1; dot(g, W.aur[i % 3], s * (5 + 9 * k), y - 5 * k, 2 * (1 - k) + 0.4); }
}

addLooks({
  "lenie-aurora": { th: "aurora",
    leg: [W.pants, 7.4, W.boot, W.bcuff], hand: W.glove, arm: () => ({ col: W.coat[0], w: 8.2, cuff: W.knit, quilt: W.coat[3], shine: W.coat[1] }),
    back(g, C, A) { const n = A.T(-6, -55), a = A.P.cloak + A.P.lean * 0.5; ribbon(g, A, n, a + 0.34, 36, 8, 10, 1.4, 0.7); ribbon(g, A, n, a, 58, 8.6, 12, 0, 1); },
    backT(g) { const [c, hi, lo] = W.coat; fill(g, lo, "M4 -59Q-10 -68 -20.6 -58.6Q-24.4 -48.6 -15.6 -42.8Q-5 -40.6 1 -46Z"); fill(g, c, "M3 -59.6Q-9 -66 -19 -57.8Q-22 -49.4 -14.8 -44.8Q-6 -43 0 -48Z"); line(g, hi, 1.6, "M-16.4 -52.4Q-12 -58 -4 -58"); for (const [k, m] of [[1, 1.08], [0, 1]]) for (const [x, y] of [[-3, -43.4], [-7.6, -42.4], [-12.4, -43], [-16.8, -45.2], [-20.2, -48.8], [-21.6, -53.2], [-20.4, -57.6], [-17, -61], [-12.6, -63]]) dot(g, W.fur[k], x, y + k * 1.1, 3.1 * m); }, /* 帽子放下来搭在背后，外沿一圈毛 */
    skirt() {},
    torso(g) {
      const Y = [-58, -49.4, -40.6, -31.8, -23.4], l = (i) => -10 - i * 0.95, r = (i) => 11 + i * 1.05; line(g, W.knit, 4.4, `M${l(4) + 2} -22L${r(4) - 2} -22`); for (let i = 3; i >= 0; i--) puff(g, l(i), r(i), Y[i], l(i + 1), r(i + 1), Y[i + 1], 2.9);
      line(g, W.coat[3], 1.7, "M5 -57Q6 -40 5.6 -22.6"); line(g, "#eef4ff", 0.8, "M5 -57Q6 -40 5.6 -22.6"); fill(g, "#eef4ff", "M4.6 -47.6h2.4v4.4h-2.4z"); line(g, W.coat[3], 1.3, "M9 -37.8L13 -33.6M-1.6 -37.6L-5.4 -33.6"); /* 拉链、口袋 */
    },
    head(g, C, A) {
      const h = W.hair, dk = tone(h, -0.22), w = sin(A.an * (3 + A.run * 8)) * (0.8 + A.run); g.fillStyle = dk; g.beginPath(); g.moveTo(-6, -80); g.quadraticCurveTo(-16, -78 + w, -18 - A.run * 3, -66 + w); g.lineTo(-13, -68.6); g.lineTo(-13.6, -60 + w * 0.6); g.lineTo(-6, -62); g.closePath(); g.fill();
      face(g, C); g.fillStyle = "rgba(236,104,96,0.4)"; g.beginPath(); g.ellipse(4.4, -62.4, 3, 1.8, 0, 0, 7); g.fill(); dot(g, "rgba(236,104,96,0.3)", 12.4, -64.4, 1.4); eye(g, A, { h: 2.9, w: 1.9, brow: tone(h, -0.42), by: -72.6, tilt: -0.5 });
      fill(g, h, "M-11 -61L-15 -69L-10.4 -73L-13.4 -81L-6 -80.4L-5.4 -88.4L0.6 -83.4L4.4 -90L7.6 -83L13.6 -85L12.4 -78.4L17 -73.4L11.6 -72.6L7.8 -76L4 -70.2L-0.6 -74L-5 -64Z"); fill(g, dk, "M-11 -61L-15 -69L-10.4 -73L-12.2 -78L-8.6 -72L-9.6 -66L-5.6 -69.4L-5 -64Z"); line(g, "rgba(255,255,255,0.6)", 1.5, "M-7.6 -78.6Q-3 -83 2 -80.6"); /* 乱头发 */
      /* 护目镜：带子绕着头，镜片推在额头上，映着极光 */
      line(g, "#232c50", 4.2, "M-11.6 -72.6Q-6 -77.4 3 -78.4"); line(g, W.aur[1], 1.2, "M-11 -73Q-6 -77.4 2.4 -78.4"); g.save(); g.translate(8, -79.2); g.rotate(0.12); const lens = path("M-7 -3.4Q-6.8 -5.4 -4.6 -5.4L5 -4.8Q7.4 -4.4 7.2 -2L6.6 2.2Q6 4.4 3.6 4.4L0.6 3L-2.6 4.8L-5 4.6Q-7.2 4.2 -7.2 2Z"); g.lineJoin = "round"; g.strokeStyle = "#232c50"; g.lineWidth = 4.2; g.stroke(lens); g.strokeStyle = "#f4f8ff"; g.lineWidth = 2; g.stroke(lens); g.fillStyle = light(g, [-7, -3], [7, 3], 1, 1); g.fill(lens); fill(g, "rgba(255,255,255,0.8)", "M-5.4 -3.6L-1.6 -3.4L-4.4 2.4L-6 1.6Z"); fill(g, "rgba(255,255,255,0.45)", "M0.2 -3.2L1.8 -3.1L-0.6 1.8L-2 2.6Z"); g.restore();
      const b = (A.an * 0.38) % 1; if (b < 0.42 && !A.run) for (let i = 0; i < 3; i++) { const k = b / 0.42, x = 13 + i * 3 + 12 * k, y = -61 - i * 1.4 - 5 * k; dot(g, `rgba(240,248,255,${(0.34 * (1 - k)).toFixed(3)})`, x, y, 1.6 + 2.6 * k + i * 0.5); } /* 哈气 */
    },
    over(g) {
      const [c, hi, lo, sm] = W.coat; fill(g, c, "M-11.4 -59.6Q1 -53.6 13.6 -59.4L14 -51.8Q2 -46.4 -11.8 -52Z"); fill(g, lo, "M-11.8 -52Q2 -46.4 14 -51.8L13.9 -54Q2 -48.8 -11.6 -54.4Z"); line(g, hi, 1.5, "M-9 -57.4Q1 -53 11.6 -57"); line(g, sm, 1, "M-11.8 -52Q2 -46.4 14 -51.8"); /* 竖起来的领子 */
      g.fillStyle = light(g, [-10, -60], [13, -54], 1, 1); g.fill(path("M-10 -62Q1 -56.6 12.8 -61.6L13.2 -56.2Q2 -51.4 -10.6 -56.8Z")); g.fill(path("M4 -56.4L10.4 -57L12.4 -43.4L8.8 -45.4L5.4 -42.8Z")); line(g, "rgba(255,255,255,0.75)", 1.1, "M-8.6 -60.2Q1 -55.4 11.6 -60"); line(g, "rgba(30,40,90,0.35)", 1.1, "M4.2 -55.4L10.2 -56"); /* 围巾绕一圈，垂下来一头 */
    },
    weapon(g, C, tip, pose, an) { const hot = g.shadowBlur > 8; g.shadowBlur = 0; iceSword(g, 23, tip + 2, hot, an); } }
});
