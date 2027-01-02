/* 冬天的皮肤「鹿铃」（藤希，2026-12-29）。代号 deer，登记名 tengxi-deer。骨架、动作、判定都不动，只换样子和特效。
   她牵着一头驯鹿（站长：「还有驯鹿，这个给藤希怎么样？」「我觉得还是牵着不错」），所以这身是北边放鹿的小孩：
   麂皮短大衣、毛领毛边、织花腰带，松绿围巾，红手套，两条麻花辫，发箍上一对小鹿角，红毛球护耳。从头到脚一整套，原来的叶子裙一样都不留。
   2027-01-02 升成限定：追云换成小白熊（F = 1），乘风换成鹿神（F = 2），什么时候换记在 winter-deer-fx.js；熊皮、金鹿角、雪橇、小松树的画法在 winter-deer-forms.js。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；鹿在 winter-reindeer.js，跟在哪、特效在 winter-deer-fx.js。 */
import { addLooks, tone, fill, line, dot, shaded, strand, skirt, face, cap, eye } from "./rig-looks.js?v=1798912574";
import { jingle, sprig, aura, FURS } from "./winter-reindeer.js?v=1798912574";
import { leadRope, traces } from "./winter-deer-fx.js?v=1798912574";
import { BEAR, GOD, bearTail, bearHip, bearBody, bearHood, bearJaw, paw, fish, crown, halo, godHem, godBody, godCollar, circlet, moonRod, sleigh, pineSuit, flute, carrot, tie, rip } from "./winter-deer-forms.js?v=1798912574";
import { snowball } from "./winter-candy.js?v=1798912574";
import { upright } from "./limited.js?v=1798912574";

const TAU = Math.PI * 2, PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* coat 麂皮：面、亮、暗、缝线；fur 毛边：面、影子；hair 头发：面、亮、暗；scarf 围巾：面、暗、条纹 */
const W = { coat: ["#bf7640", "#dc9a5c", "#94532a", "#6b3a1e"], fur: ["#fff6e6", "#e2ccac"], hair: ["#5a3a26", "#8c5f3e", "#3c2519"], scarf: ["#2f7a55", "#1f5640", "#f6ead0"], legs: "#efe2cc", boot: "#6b4028", glove: "#cf3f39", red: FURS.red, cream: "#fbefd8", pine: FURS.green, gold: FURS.gold };
const along = (f, n) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const fur = (g, pts, r) => { for (const [c, d, k] of [[W.fur[1], 1.1, 1.08], [W.fur[0], 0, 1]]) for (const [x, y] of pts) dot(g, c, x, y + d, r * k); };

/* 一条麻花辫：一节一节的，越往下越细，末尾扎红头绳、挂一颗小铃。p 从哪出来，a 朝哪，len 多长 */
function braid(g, A, p, a, len, w, far, ph) {
  const N = 6, f = 2.6 + A.run * 8, [c, hi, dk] = far ? [tone(W.hair[0], -0.28), tone(W.hair[1], -0.28), tone(W.hair[2], -0.2)] : W.hair; let q = p; const P = [];
  for (let i = 0; i < N; i++) { const k = (i + 0.5) / N, t = a + 0.13 * (1 + A.run) * sin(A.an * f - i * 0.6 + ph) * (0.3 + k); q = [q[0] + cos(t) * len / N, q[1] + sin(t) * len / N]; P.push([q[0], q[1], t, w * (1 - 0.32 * k)]); }
  for (const [x, y, t, r] of P) { g.fillStyle = dk; g.beginPath(); g.ellipse(x, y, len / N * 0.86, r + 1.1, t, 0, TAU); g.fill(); }
  P.forEach(([x, y, t, r], i) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, len / N * 0.74, r, t + (i % 2 ? 0.42 : -0.42), 0, TAU); g.fill(); g.strokeStyle = hi; g.lineWidth = 1.1; g.beginPath(); const s = i % 2 ? 1 : -1; g.moveTo(x - cos(t) * 2 - sin(t) * r * 0.5 * s, y - sin(t) * 2 + cos(t) * r * 0.5 * s); g.lineTo(x + cos(t) * 2 + sin(t) * r * 0.3 * s, y + sin(t) * 2 - cos(t) * r * 0.3 * s); g.stroke(); });
  const [x, y, t] = P[N - 1], e = [x + cos(t) * 4, y + sin(t) * 4]; g.lineCap = "round"; g.strokeStyle = "#7a1f28"; g.lineWidth = 4.8; g.beginPath(); g.moveTo(e[0] - sin(t) * 2.4, e[1] + cos(t) * 2.4); g.lineTo(e[0] + sin(t) * 2.4, e[1] - cos(t) * 2.4); g.stroke(); g.strokeStyle = far ? "#a3322e" : W.red; g.lineWidth = 3; g.stroke();
  g.fillStyle = c; g.beginPath(); g.ellipse(e[0] + cos(t) * 4, e[1] + sin(t) * 4, 4, 2.7, t, 0, TAU); g.fill(); if (!far) jingle(g, e[0] + 0.4, e[1] + 1.6, 2.1, 0);
}
const L0 = { low: 0, cut: [{ v: 0, k: 9 }, { v: 0, k: 9 }], form: 0, formAt: 9, big: 0, led: 0, air: 0, hide: 0, jolt: 0, mv: 0, run: 0, step: 0 }; /* 还没开始记的时候（头像、商店的小图） */
const LEG = [W.legs, 5.6, W.boot, W.fur[0]], SLEEVE = { col: W.coat[0], w: 6.4, cuff: W.fur[0] };
let M = { a: null, L: L0, F: 0 }; /* 这一个人这一帧：记着的东西、哪个形态 */
function look(s) { const a = (s && s.lead) || null, L = (a && a.L) || L0, st = s ? s.st : "", down = st === "ko" || st === "dead"; return M = { a, L, down, F: down ? 0 : L.big > 0.5 ? 2 : L.form, act: a && a.act && st === "idle" && a.act.w > 0.3 ? a.act : null, hide: st === "idle" || st === "run" ? L.hide : 0, sl: a && !down ? a.sl : 0 }; }
/* 表情：平时睁着眼；吹笛子、蹭鹿的时候眯起来；首领来了瞪圆 */
function mood(A) { const c = M.act, id = c ? c.id : "", t = c ? c.t : 0, play = id === "won" || (M.a && M.a.sit && M.L.run < 0.5); return play ? "play" : id === "nuzzle" || (id === "feed" && t > 2.8) || (id === "toss" && t > 1.9) || (M.a && M.a.sky && M.a.star > 0) ? "joy" : id === "warm" || (M.L.low > 1 && A.s.st === "idle") ? "cold" : M.L.jolt > 0.05 || M.hide > 0.4 ? "wide" : id === "toss" && t > 1.2 ? "wide" : ""; }
function mug(g, A, h, m) {
  const ink = "#1b1830"; if (!m) { eye(g, A, { h: 2.9, w: 1.9, brow: h, by: -72.4, tilt: 0.5, blush: true, mouth: "M8 -61.8Q10.2 -59.4 12.2 -61.8" }); return; } g.fillStyle = "rgba(228,110,96,0.34)"; g.beginPath(); g.ellipse(7.8, -62.6, 2.8, 1.7, 0, 0, TAU); g.fill();
  if (m === "play" || m === "joy") line(g, ink, 1.8, m === "joy" ? "M5.6 -66.6Q8.2 -70.6 10.8 -66.6" : "M5.6 -67.4Q8.2 -65 10.8 -67.4"); else if (m === "cold") { line(g, ink, 1.8, "M5.6 -67.4L10.8 -67.8"); } else { dot(g, ink, 8.4, -67.6, 2.9); dot(g, "#ffffff", 9.3, -68.8, 1.05); dot(g, "#ffffff", 7.6, -66.4, 0.5); } line(g, h, 1.4, m === "cold" ? "M5.4 -71.2L11 -72.6" : "M5.4 -72.8Q8 -74.6 11 -73");
  if (m === "joy") { fill(g, "#7a2a2c", "M6.8 -62.4Q9.6 -61.2 12.4 -62.6Q12 -57.8 9.4 -57.8Q7.2 -58 6.8 -62.4Z"); } else if (m === "play") dot(g, "#a84a44", 11.4, -61.4, 1.2); else if (m === "cold") line(g, "rgba(110,50,46,0.85)", 1.3, sin(A.an * 50) > 0 ? "M7.4 -61.4L8.8 -60.2L10.2 -61.4L11.6 -60.2" : "M7.4 -60.2L8.8 -61.4L10.2 -60.2L11.6 -61.4"); else dot(g, "#7a2a2c", 10, -60.8, 1.5);
}
/* 发箍上的小鹿角 */
const HORN = "M0 0C-3 -5 -4.4 -10.4 -1.8 -16.4M-2.9 -6.4C-6 -8 -8.4 -10.4 -9.2 -13.8M-3.4 -10.6C-0.6 -11.6 2 -13.4 3.4 -16.6";
function antler(g, x, y, r, s, far) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, Math.abs(s)); g.lineCap = g.lineJoin = "round"; line(g, "#4a2c1c", 5.4, HORN); line(g, far ? "#c09c68" : "#a9784a", 3.6, HORN); line(g, far ? "#d8bd8a" : "#f0dcb0", 2.4, HORN); g.restore(); }

/* 手杖：一根白桦枝，头上分个叉，扎着松枝、红果、一颗松塔、一条红布。朝 +y；y0 杖尾，y1 杖头 */
function staff(g, top, y1, hot, an, sw) { const y0 = Math.round(top * 2) / 2; /* 取到半格：长短一直在变，不取整每一种都要存一条线 */
  g.lineCap = "round"; const m = y1 - 9; line(g, "#4d3b2e", 5.2, `M0 ${y0}L0 ${m}L-6.6 ${y1 + 2}M0 ${m}L5.4 ${y1}`); line(g, "#efe5d3", 3.3, `M0 ${y0}L0 ${m}L-6.6 ${y1 + 2}M0 ${m}L5.4 ${y1}`); line(g, "#ffffff", 0.9, `M-0.8 ${y0 + 2}L-0.8 ${m}`);
  g.strokeStyle = "#6a5444"; g.lineWidth = 1.1; g.beginPath(); for (let y = y0 + 4, i = 0; y < m - 3; y += 5.4, i++) { const s = i % 2 ? 1 : -1; g.moveTo(s * 1.6, y); g.lineTo(s * 0.1, y + 0.4); } g.stroke(); /* 桦树皮上的横纹 */
  const w = sin(an * 3.2) * 2 + sw; for (const [d, l, c] of [[0.5, 13, tone(W.red, -0.24)], [-0.35, 17, W.red]]) { const a = -PI / 2 + d + w * 0.05, x = cos(a) * l, y = m - 4 + sin(a) * l * 0.7 - 2; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(0, m - 4); g.quadraticCurveTo(x * 0.3 + w, m - 4 - l * 0.35, x + w * 1.6, y); g.stroke(); } line(g, "#7a1f28", 5, `M-1.9 ${m - 3.6}L1.9 ${m - 3.6}`); line(g, W.red, 3.2, `M-1.9 ${m - 3.6}L1.9 ${m - 3.6}`);
  sprig(g, -3.4, m + 4, 2.5, 1); sprig(g, 2.6, m + 3.4, 0.62, 0.94); sprig(g, 0.2, m + 1, 1.55, 0.86);
  g.save(); g.translate(0.4, m + 1.4); for (const [y, r] of [[5.6, 1.5], [3.4, 2.7], [0.8, 3.3]]) { dot(g, "#4a2c1c", 0, y, r + 0.9); dot(g, "#8a5a38", 0, y, r); } line(g, "#c08a58", 0.9, "M-2 0.6L0 2.2L2 0.6M-1.6 3.4L0 4.8L1.6 3.4"); g.restore(); /* 松塔 */
  if (hot) for (let i = 0; i < 5; i++) { const k = (an * 0.9 + i / 5) % 1, x = sin(i * 2.4 + an * 2) * 10; aura(g, "#ffd873", x, m + 8 + 12 * k, 7 * (1 - k) + 1.5, 1 - k); dot(g, "#fff6cf", x, m + 8 + 12 * k, 1.5 * (1 - k) + 0.3); } /* 大招攒满：杖头飞起几点光 */
}

addLooks({
  "tengxi-deer": { under: true, th: "deer", hand: W.glove,
    leg: LEG, arm(C, ch, s) { const F = look(s).F; this.leg = F === 1 ? BEAR.leg : F === 2 ? GOD.leg : LEG; this.hand = F === 1 ? BEAR.hand : F === 2 ? GOD.hand : W.glove; return F === 1 ? BEAR.arm : F === 2 ? GOD.arm : SLEEVE; },
    back(g, C, A) {
      const { F, L, sl } = M; if (sl > 0.02) { g.save(); g.translate(-(A.P.x || 0), -(A.P.y || 0)); sleigh(g, false, F === 2, sl); g.restore(); } /* 雪橇的座位、靠背在她后面 */
      if (F === 1) { bearTail(g, A); return; }
      if (F === 2) { const h = A.H(2, -69), an = A.P.cloak + A.P.lean * 0.5; upright(g, A, h); halo(g, 0, 0, A.an, L.big); g.restore(); const n = A.T(-6, -54); for (const [d, l, c, ph, w] of [[0.5, 46, "rgba(169,139,255,0.62)", 1.6, 13], [0.26, 52, "rgba(88,199,242,0.62)", 0.8, 13], [0.02, 47, "rgba(87,230,180,0.7)", 0, 12]]) strand(g, A, c, n, an + d, l, 7, w, { wave: 0.24, ph }); strand(g, A, GOD.hair, A.H(-7, -66), an + 0.12, 40, 9, 5, { wave: 0.18, ph: 0.4 }); return; } /* 极光披风、银发 */
      const a = A.P.cloak + A.P.lean * 0.5, [c, dk, st] = W.scarf, n = A.T(-6, -54), torn = L.cut[0].v === 1; for (const [d, l, col, ph] of torn ? [[0.4, 24, dk, 0.9], [0.08, 17, c, 0]] : [[0.4, 24, dk, 0.9], [0.08, 30, c, 0]]) { if (torn) { strand(g, A, col, n, a + d, l, 5.6, 7, { wave: 0.24, ph, hem: "rag" }); continue; } strand(g, A, col, n, a + d, l, 5.6, 7, { wave: 0.2, ph }); for (const k of [0.62, 0.84]) strand(g, A, st, [n[0] + cos(a + d) * l * k, n[1] + sin(a + d) * l * k], a + d + 0.04, 2.2, 6.6, 6.8, { wave: 0.02, ph }); } /* 围巾甩在身后的两头 */
      braid(g, A, A.H(-6, -58.6), PI / 2 + 0.26 + (A.P.hairA - PI / 2) * 0.34 + 0.5 * clamp(A.run, 0, 1), 22, 3.3, true, 1.1);
      if (A.s.lead) leadRope(g, A.s.lead, null, A, "back");
    },
    skirt(g, C, A) {
      if (M.F === 1) { bearHip(g, A); return; } if (M.F === 2) { godHem(g, skirt(g, A, GOD.robe, { len: 23, out: 6.4, top: -36, x0: -10.4, x1: 11.4 }), A.an); return; }
      const [c, , dk, st] = W.coat, S = skirt(g, A, c, { len: 15, out: 5, top: -36, x0: -10.4, x1: 11.2 }); S.fold(0.38, dk, 1.3, 0.3, 0.62); S.fold(0.72, dk, 1.3, 0.3, 0.62);
      const at = (t, k) => { const p = S.at(t, 0), q = S.at(t, 1); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, band = (k, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); along((t) => at(t, k), 9).forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.stroke(); }; g.lineJoin = "round"; band(0.73, W.pine, 5.4); band(0.6, W.red, 1.5); band(0.86, W.red, 1.5); /* 下摆一道织花 */
      g.strokeStyle = W.cream; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 14; i++) { const p = at(i / 14, i % 2 ? 0.67 : 0.79); g[i ? "lineTo" : "moveTo"](p[0], p[1]); } g.stroke(); fur(g, along((t) => S.at(t, 0.98), 10), 2.9); void st; if (M.L.cut[1].v) { const p = S.at(0.56, 0.3); rip(g, p[0], p[1], 0.1, M.L.cut[1].v === 2); } /* 袄子破了、补好了 */
    },
    torso(g) {
      if (M.F === 1) { bearBody(g); return; } if (M.F === 2) { godBody(g); return; }
      const [c, hi, dk, st] = W.coat; shaded(g, c, "M-10.4 -28L-9.2 -56L10 -56L11.4 -28Z"); fill(g, W.cream, "M4 -56L8.6 -56L9.4 -36L4.6 -36Z"); line(g, st, 0.9, "M3.6 -56L4.2 -36M9 -56L9.8 -36"); g.lineJoin = "round"; line(g, W.red, 1.5, "M5 -52.4L8.2 -50.2L5.2 -47.8L8.4 -45.6L5.4 -43.2L8.6 -41L5.8 -38.6"); line(g, hi, 1, "M-1.6 -54Q-2.4 -46 -1.8 -38"); void dk; /* 前襟一条绣花 */
      fill(g, "#7a1f28", "M-11 -37.4h23v6.4h-23z"); fill(g, W.red, "M-10.8 -36.6h22.6v4.8h-22.6z"); line(g, W.cream, 1.1, "M-9.4 -34.2L-7.4 -35.8L-5.4 -34.2L-7.4 -32.6ZM-4 -34.2L-2 -35.8L0 -34.2L-2 -32.6ZM10 -35.8L11.6 -34.2L10 -32.6"); dot(g, "#8a5a14", 5, -34.2, 3.8); dot(g, W.gold, 5, -34.4, 3); dot(g, "#fff3bf", 4.1, -35.4, 0.9); /* 织花腰带 */
    },
    head(g, C, A) {
      const { F, L } = M, m = mood(A); if (F === 1) { bearHood(g, A.an); face(g, { ...C, hair: W.hair[0] }); mug(g, A, W.hair[0], m); fill(g, W.hair[0], "M-3 -73Q4 -79.6 12 -73.4L10.4 -71.4L7.4 -74L4.6 -70.6L2 -74L-1.6 -69.6Z"); bearJaw(g, A.an); return; }
      const [h, hi, dk] = F === 2 ? [GOD.hair, "#ffffff", "#aebdd6"] : W.hair, K = { ...C, hair: h }, vy = clamp((A.s.vy || 0) / 900, -0.5, 0.5), w = sin(A.an * (3 + A.run * 9)) * (0.03 + 0.06 * A.run);
      if (F === 2) crown(g, 8.6, -79.6, 0.3 - w * 0.5, -0.94, A.an, true); else antler(g, 8.4, -80.6, 0.34 - w + vy * 0.2, -0.92, true); fill(g, dk, "M-10.4 -76Q-15.4 -68 -12 -58.4Q-8.4 -55.4 -3.6 -57.4L-2 -72Z"); face(g, K); mug(g, A, F === 2 ? "#8fa0bd" : h, m); g.fillStyle = "rgba(236,104,84,0.34)"; g.beginPath(); g.ellipse(4.6, -62.4, 3.2, 1.9, 0, 0, TAU); g.fill(); dot(g, "rgba(236,104,84,0.4)", 12.6, -64.6, 1.5); /* 冻红的脸 */
      cap(g, K); fill(g, h, "M-11.6 -73Q-12.6 -64 -9.6 -59.4L-5.4 -61Q-6.4 -68 -4 -72ZM2.4 -82.2Q11.4 -82.6 15.4 -73.4L11.6 -74L12 -70.4L7.4 -74L5.4 -69.4L2 -74.4L-3.4 -70.4L-3 -78Z"); line(g, hi, 1.4, "M4.4 -80.2Q9.4 -79.6 12.4 -75.6M0.4 -79.8Q-5 -78.6 -8 -73.4"); line(g, dk, 1, "M7.4 -74Q7.4 -77 5.6 -79.4M2 -74.4Q2 -77.4 0.8 -79.6");
      if (F === 2) { circlet(g, A.an); crown(g, -3, -79.8, -0.2 + w * 0.5, 1, A.an, false); dot(g, "#58c7f2", 4.6, -71.4, 0.01); return; }
      line(g, "#7a1f28", 5, "M-6.8 -68.4Q-7 -79.4 5.6 -83"); line(g, W.red, 3.2, "M-6.8 -68.4Q-7 -79.4 5.6 -83"); line(g, W.cream, 0.9, "M-6.6 -72.6L-4.4 -73.4M-5.4 -76.4L-3.6 -77.6M-2.6 -79.4L-1.4 -81M1 -81L1.8 -82.8"); /* 发箍 */
      if (L.cut[0].v === 1) { g.save(); g.translate(-2.6, -80.4); g.rotate(-0.22 + w); g.lineCap = g.lineJoin = "round"; for (const [c, q] of [["#4a2c1c", 5.4], ["#a9784a", 3.6], ["#f0dcb0", 2.4]]) line(g, c, q, "M0 0C-1.6 -2.6 -2.6 -4.6 -3 -6.6"); line(g, "#fff6e0", 1.3, "M-4.6 -6.4L-3.4 -8L-2.6 -6.6L-1.4 -7.6"); g.restore(); } else { antler(g, -2.6, -80.4, -0.22 + w + vy * 0.2, 1, false); if (L.cut[0].v === 2) tie(g, -4.8, -87.4, -0.9); } /* 断了一只；补好了扎着红布条 */ sprig(g, 2.2, -82.4, -0.32, 0.72);
      for (const [c, r, d] of [["#8f2430", 6.8, 0.6], [W.red, 5.8, 0], ["#ea6a5c", 3.4, -1]]) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3; dot(g, c, -6.2 + cos(a) * r * 0.52 + d * 0.3, -65.4 + sin(a) * r * 0.52 + d, r * 0.6); } dot(g, W.red, -6.2, -65.4, 2.6); dot(g, "#f3a096", -7.4, -67.2, 1.1); /* 毛球护耳 */
    },
    over(g, C, A) {
      if (M.F === 2) { godCollar(g); return; } if (M.F === 1) { const [c, , st] = W.scarf; shaded(g, c, "M-10.4 -59.4Q1 -53.4 14 -59L14.6 -52.4Q2 -46.8 -11 -53.2Z", -4); line(g, st, 1.7, "M-5 -57.4L-5.8 -51.4M1.6 -56L1.4 -49.8M8.4 -57L9.2 -51"); return; }
      fur(g, along((t) => [-11.6 + 25 * t, -56.4 + 4.6 * sin(PI * t)], 9), 3.2); const [c, dk, st] = W.scarf; shaded(g, c, "M-9.8 -60.4Q1 -54.8 13 -60L13.6 -53.8Q2 -48.6 -10.4 -54.6Z", -4); line(g, st, 1.7, "M-5 -58.6L-5.8 -52.8M1.6 -57.4L1.4 -51.4M8.4 -58.4L9.2 -52.4"); fill(g, dk, "M3.6 -53.6L9.6 -53.8L11.2 -41.6L4.6 -41Z"); line(g, st, 1.8, "M4.8 -46.4L10.4 -46.8M5 -43.6L10.8 -44"); fill(g, c, "M2.8 -56.4L10 -56.8L10.6 -51.2L3.4 -50.8Z"); void A; /* 围巾绕一圈打个结 */
    },
    chin(g, C, A) { if (M.F === 2) return; braid(g, A, [-6.4, -59.4], PI / 2 - (A.P.lean + A.P.head) * 0.7 + 0.16 + clamp(A.run, 0, 1) * 0.55 + (A.P.hairA - PI / 2) * 0.16, 21, 3.9, false, 0); }, /* 近的那条辫子搭在肩膀前面 */
    weapon(g, C, tip, pose, an) { const hot = g.shadowBlur > 8; g.shadowBlur = 0; const tail = pose && pose.tail != null ? pose.tail : 13; if (M.F === 2) { moonRod(g, 18 - tail, tip + 4, an); return; } if (M.F === 1) { staff(g, 18 - tail, tip + 2, hot, an, 0); g.save(); g.translate(0, tip - 9); g.rotate(-(pose ? pose.w || 0 : 0) + D); fish(g, 0, 2, 0.22 * sin(an * 4.2)); g.restore(); return; } staff(g, 18 - tail, tip + 2, hot, an, 0); },
    /* 最外面一层：雪橇挡在腿前面的侧板、缰绳、笛子、胡萝卜、熊掌、装树的小松树 */
    hold(g, C, A, fh, bh) {
      const { a: R, F, act, hide, sl } = M; if (!R || M.down) { if (A.s.lead) leadRope(g, A.s.lead, bh, A, "hand"); return; } const id = act ? act.id : "", t = act ? act.t : 0, play = id === "won" ? act.w > 0.6 : R.sit && M.L.run < 0.5 && sl > 0.5;
      if (sl > 0.02) { traces(g, R, A); g.save(); g.translate(-(A.P.x || 0), -(A.P.y || 0)); sleigh(g, true, F === 2, sl); g.restore(); }
      if (play) { flute(g, bh, fh); dot(g, this.hand, fh[0], fh[1], 2.9); dot(g, this.hand, bh[0], bh[1], 2.7); } else if (hide < 0.4 && id !== "toss" && id !== "nuzzle" && !(R.sky && R.star > 0.02 && sl < 0.5)) leadRope(g, R, id === "feed" || id === "warm" ? A.T(9, -35) : bh, A, "hand");
      if (F === 1) { paw(g, bh, A.T(-3, -50), 4.9); paw(g, fh, A.T(2, -51), 5.6); }
      if (id === "feed" && R.carrot > 0.03) { carrot(g, fh[0] + 1, fh[1] - 1, 0.06, R.carrot); dot(g, this.hand, fh[0], fh[1], 3); } if (id === "toss" && R.ball && t < 1.3) { snowball(g, (fh[0] + bh[0]) / 2 + 2, (fh[1] + bh[1]) / 2 - R.ball.r * 0.5, R.ball.r, 0, true); dot(g, this.hand, fh[0], fh[1], 3); }
      if (hide > 0.03) { pineSuit(g, hide, A.an, M.L.mv); if (hide > 0.7) for (const p of [fh, bh]) { dot(g, "#7a1f28", p[0], p[1], 3.9); dot(g, W.glove, p[0], p[1], 3.1); } }
    } }
});
