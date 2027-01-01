/* 皮肤「元宵」（费尔，2027-01-01）。代号 yuanxiao，登记名 feier-yuanxiao。骨架、判定、出招时间都不动，只换样子、拿法、站着和走路的小动作、特效。
   先得一眼看出是费尔：脸、眼睛（CALM 眼皮）、长眉毛、尖耳朵、往后拢的白头发，位置和形状都是他自己的（rig-looks.js 的 feier），别改轮廓、别放大眼睛、别把嘴画厚。
   加的：鼻尖和耳朵尖冻红了，眼角多两道细纹，眼睛里映着灯火，后脑勺那把头发扎一根红绳。深蓝长衣换成暗红棉袍：绗了线，毛领子、毛袖口，金边绣一排小灯笼；腰上那串钥匙换成一串灯谜。拐杖换成挑灯的竹竿，油灯换成羊花灯。
   表情：平时缩着脖子左右偷看；越怕眉毛挑得越高、眼睛睁得越圆、冒冷汗；那几夜眉毛全竖起来；翻脸那一下眼神变冷；烤手、摸羊头的时候眯眼笑。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；羊花灯在 yuanxiao-lamps.js，小动作、特效在 yuanxiao-feier-fx.js（A.s.yx 就是那边的 a）。 */
import { addLooks, tone, fill, line, dot, seg, shaded, strand, cape, skirt, face, eye, SHADE } from "./rig-looks.js?v=1798788109";
import { shade, locks, longEar } from "./hair.js?v=1798788109";
import { palOf, glow, drawSheep } from "./yuanxiao-lamps.js?v=1798788109";
import { slipShape } from "./yuanxiao-feier-fx.js?v=1798788109";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, lerp = (a, b, k) => a + (b - a) * k;
const ZERO = { fear: 0, hot: 0, sw: 0, slip: 0, turn: 1, look: 0, peek: 0, face: 1, cold: 0, joy: 0, shine: 0, step: 0, run: 0, mv: 0, act: null };
let S = { P: palOf(null), a: ZERO, an: 0, base: null, lit: 0 }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

/* 一排毛：沿着一串点画一圈圈小绒球。先垫影子，再铺亮的 */
const fluff = (g, P, L) => { for (const [c, d, y] of [[P.line, 0.9, 0], [P.fur[2], 0, 0.5], [P.fur[0], -0.4, -0.2], [P.fur[1], -2, -1]]) { g.fillStyle = c; g.beginPath(); for (const [x, Y, r] of L) { const q = max(0.4, r + d); g.moveTo(x + q, Y + y); g.arc(x, Y + y, q, 0, 7); } g.fill(); } };
/* 折线两头各写一份，按 k 混着画：眉毛、嘴用 */
const mixLine = (g, c, w, sets) => { const n = sets[0][1].length, p = new Array(n).fill(0); let left = 1; for (const [k, L] of sets) { const q = min(left, k); left -= q; for (let i = 0; i < n; i++) p[i] += L[i] * q; } g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };

/* ---------- 脸 ----------
   眼睛、眉毛、皱纹、嘴都在他平滑版那张的位置上 */
function visage(g, C, A, P, a) {
  const st = A.s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", f = down || ouch ? 0 : a.fear, h = down || ouch ? 0 : a.hot, c = down || ouch ? 0 : a.cold, joy = down || ouch ? 0 : a.joy, bl = (S.an + 0.4) % 3.7, blink = !h && !c && st !== "attack" && bl < 0.12, x = 8.6 + a.peek * 0.9, y = -65.6, ink = "#1b1830", an = S.an;
  g.save(); g.beginPath(); g.arc(2, -67, 11, 0, 7); g.clip(); const warm = g.createRadialGradient(13, -55, 0, 13, -55, 17), L = P.id === "a" ? "255,160,62" : "96,206,246", k = 0.34 + 0.22 * max(a.shine, joy, h); warm.addColorStop(0, `rgba(${L},${k})`); warm.addColorStop(1, `rgba(${L},0)`); g.fillStyle = warm; g.fillRect(-10, -80, 26, 26); /* 灯从底下照上来 */
  if (c > 0.02) { g.fillStyle = `rgba(28,16,48,${0.34 * c})`; g.fillRect(-10, -79, 26, 12); } const N = g.createRadialGradient(12.4, -63.4, 0, 12.4, -63.4, 4.2), R = P.id === "a" ? "226,74,58" : "92,150,206"; N.addColorStop(0, `rgba(${R},0.75)`); N.addColorStop(0.5, `rgba(${R},0.4)`); N.addColorStop(1, `rgba(${R},0)`); g.fillStyle = N; g.fillRect(7, -69, 10, 11); g.restore(); /* 鼻尖冻红了 */
  line(g, "rgba(120,66,42,0.5)", 0.9, "M4.6 -63.2Q6.2 -61.6 5.9 -59.4M10.8 -63.4L12.7 -62.6M8.4 -76.4Q10.4 -76.8 12 -76"); line(g, "rgba(120,66,42,0.38)", 0.75, "M7.2 -78.2Q9 -78.6 10.6 -78M4.6 -65.8L2.9 -66.5M4.7 -64.7L3.1 -64.3"); /* 皱纹：原来那几道，眼角再加两道 */
  if (down || ouch || blink || joy > 0.5 || (A.s.eyes != null && A.s.eyes < 0.35)) line(g, ink, 1.4, ouch ? "M6 -67L9.4 -65.6L6.2 -64.2" : joy > 0.5 && !down ? "M6 -65Q8.4 -68 10.8 -65" : "M6 -65.4Q8.4 -63.8 10.8 -65.5");
  else { const b = lerp(lerp(lerp(0.62, 0.9, f), 0.5, h), 0.36, c), t = lerp(lerp(lerp(0.64, 0.94, f), 0.05, h), 0.24, c), u = lerp(lerp(0.5, 0.8, f), 0, max(h, c)); eye(g, { ...A, px: null }, { w: 1.8, h: 2.4, shine: 0.64, x, y, lid: [b, t, u] }); g.save(); g.globalAlpha *= 0.85; g.fillStyle = c > 0.5 ? "#9fb4d8" : P.lamp[0]; g.beginPath(); g.ellipse(x, y + 1.3, 0.95, 0.62 + 0.3 * h, 0, 0, 7); g.fill(); g.restore(); } /* 眼睛里映着灯火 */
  const sh = f > 0.3 ? sin(an * 37) * 0.35 * f : 0, m = "rgba(110,50,46,0.78)"; /* 嘴：细细一条 */
  if (f > 0.55 && !joy) line(g, m, 1.1, `M7.4 ${-59 + sh}L8.8 ${-59.9 - sh}L10.2 ${-58.9 + sh}L11.7 ${-59.8 - sh}`); else mixLine(g, m, 1.1, [[joy, [7.4, -59.9, 9.6, -57.8, 11.8, -60.2]], [c, [7.5, -59.2, 9.9, -58.6, 12.2, -60.2]], [h, [7.4, -59.2, 9.6, -59.4, 11.9, -59.3]], [ouch ? 1 : 0, [7.6, -58.4, 9.6, -60.6, 11.6, -58.6]], [1, [7.6, -58.6, 9.6, -59.8, 11.7, -59]]]);
  if (f > 0.5) { const q = (an * 0.9) % 1; g.save(); g.globalAlpha *= min(1, (1 - q) * 3) * min(1, (f - 0.5) * 4); fill(g, "#dff2ff", `M3.2 ${-74 + 9 * q}q1.7 2.3 0 3.4q-1.7 -1.1 0 -3.4Z`); g.restore(); } /* 冷汗 */
}
/* 长眉毛：还是他那两笔。怕的时候靠鼻子那头往上挑，那几夜整个竖起来，冷下来就压平 */
function brows(g, C, a, st) { const down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", f = down ? 0 : ouch ? 0.8 : a.fear, h = down || ouch ? 0 : a.hot, c = down || ouch ? 0 : a.cold, col = tone(C.hair, 0.4), sh = f > 0.3 ? sin(S.an * 41) * 0.3 * f : 0; for (const [q, w, z] of [["rgba(70,40,40,0.35)", 0.7, 0.5], [col, 0, 0]]) { mixLine(g, q, 2.4 + w, [[h, [4.2, -74.4 + z, 8, -74 + z, 11.6, -69.8 + z]], [c, [4.4, -71.4 + z, 8, -71.8 + z, 11.8, -69.9 + z]], [f, [4.6, -70.8 + z, 7.4, -74.8 + z + sh, 11.4, -75.2 + z + sh]], [1, [4.6, -70.6 + z, 7.6, -73.4 + z, 11.2, -73.4 + z]]]); mixLine(g, q, 1.7 + w, [[h, [4.6, -74.2 + z, 3.4, -77 + z, 1.2, -79 + z]], [c, [4.6, -71.4 + z, 3.4, -70.8 + z, 1.8, -69.6 + z]], [1, [4.8, -70.6 + z, 4, -69 + z, 3, -67.2 + z]]]); } }

/* 挑灯的竹竿：手在 (0, 18)，尖在 (0, L)。竹节、铜钩、红穗子；大招好了钩子烧红 */
function rod(g, P, L, tail) {
  const y0 = 18 - tail, m = L - 7; g.lineCap = "butt"; if (P.rim) line(g, P.rim, 5.8, `M0 ${y0 - 1}L0 ${m}`); line(g, P.line, 4.8, `M0 ${y0 - 1}L0 ${m}`); line(g, P.bamboo[0], 3.2, `M0 ${y0}L0 ${m}`); line(g, P.bamboo[1], 1, `M-0.8 ${y0}L-0.8 ${m}`); for (let y = y0 + 7; y < m - 4; y += 12.5) { line(g, P.bamboo[2], 4.4, `M0 ${y - 0.6}L0 ${y + 0.6}`); line(g, P.bamboo[1], 3.6, `M0 ${y + 0.6}L0 ${y + 1.2}`); } line(g, P.line, 5, `M0 ${y0 - 1.4}L0 ${y0 + 3}`); line(g, P.gold[0], 3.4, `M0 ${y0 - 0.4}L0 ${y0 + 2.2}`);
  g.lineCap = "round"; const d = `M0 ${m - 1}L0 ${m + 1}Q0.4 ${L + 1.4} 5 ${L + 0.4}Q9.4 ${L - 1.6} 8 ${L - 7}`; for (const [c, w] of [[P.line, 5], [P.gold[0], 3.1], [P.gold[1], 1]]) line(g, c, w, d); line(g, P.line, 5.6, `M0 ${m - 3}L0 ${m}`); line(g, P.gold[0], 4.2, `M0 ${m - 2.6}L0 ${m - 0.4}`); if (S.lit > 0.1) { glow(g, P.ember[0], 4, L - 2, 13, 0.8 * S.lit); line(g, P.ember[2], 1.4, d); }
}
/* 竿子上的红穗子：不管竿子朝哪，总是往下垂 */
function tassel(g, P, y, sw) { const b = S.base, t = g.getTransform(), det = b ? b.a * b.d - b.b * b.c : 0; if (!det) return; const px = t.c * y + t.e, py = t.d * y + t.f, X = (b.d * (px - b.e) - b.c * (py - b.f)) / det, Y = (-b.b * (px - b.e) + b.a * (py - b.f)) / det; g.save(); g.setTransform(b); g.translate(X, Y); g.rotate(sw); for (const [c, w] of [[P.line, 2.4], [P.red[0], 1.2]]) line(g, c, w, "M0 0L0 5"); dot(g, P.line, 0, 5.6, 2.5); dot(g, P.gold[1], 0, 5.6, 1.7); for (const [c, w] of [[P.line, 5], [P.red[0], 3.4]]) line(g, c, w, "M0 8L0 14"); line(g, P.red[1], 0.8, "M-1 8.4L-1.4 14.6M1 8.4L1.4 14.6"); g.restore(); }

addLooks({
  "feier-yuanxiao": { under: true, th: "yuanxiao",
    leg: ["#3b2a33", 5.4, "#2a1c20", "#d9a744"], arm: (C) => { const P = palOf(C); return { col: P.coat[0], w: 6.8, cuff: P.fur[0] }; },
    back(g, C, A) {
      const P = palOf(C), a = A.s.yx || ZERO; S = { P, a, an: A.an, base: g.getTransform(), lit: A.s.glow ? 1 : 0, down: A.s.st === "ko" || A.s.st === "dead" }; this.leg = [P.leg, 5.4, P.boot, P.gold[0]];
      cape(g, A, P.coat[2], 37, 23, { trim: [P.line, 5.4], x0: -11, x1: 5, folds: [0.35, 0.66], add: a.hot * 0.25 }); cape(g, A, P.coat[2], 36.4, 22.4, { trim: [P.fur[0], 3.6], x0: -11, x1: 5, folds: null }); /* 短棉披风，底下一圈毛 */
      if (a.face > 0.1) tailKnot(g, C, A, P, a);
    },
    off(g, C, A, h) { /* 后手提的羊花灯：挂在一小截竹把上 */
      const P = S.P, a = S.a; if (S.down) return; /* 倒下以后羊灯自己站在脚边（特效那边画） */ const M = A.s.M && A.s.st === "attack" ? A.s.M : null, high = M && M.turn, dir = h[0] < -6 ? -1 : 1, e = [h[0] + (dir > 0 ? 8.4 + 7 * (1 - a.turn) : -13), h[1] - 3.4]; seg(g, P.line, 3.6, [h[0] - dir * 4, h[1] + 1.4], e); seg(g, P.bamboo[0], 2.2, [h[0] - dir * 4, h[1] + 1.4], e); seg(g, P.bamboo[1], 0.8, [h[0] - dir * 4, h[1] + 0.8], [e[0], e[1] - 0.6]);
      const run = a.mv && a.run > 0.5, air = A.s.st === "jump" || A.s.st === "dodge" || A.s.st === "plunge"; drawSheep(g, P, e[0], e[1], { an: A.an, ang: a.sw, turn: a.turn, fear: A.s.st === "hurt" ? 1 : a.fear, hot: max(a.hot, a.cold * 0.8), look: a.look + (M && M.lamp ? 0.1 : 0), step: a.step, gait: air || (run && a.hot < 0.5) ? "fly" : a.hot > 0.5 && a.mv ? "run" : a.mv ? "walk" : "stand", lit: 0.85 + 0.35 * max(a.shine, a.hot, S.lit * 0.5), happy: a.joy > 0.5, blink: (A.an + 1.9) % 4.3 < 0.12, s: high ? 1.12 : 1 });
    },
    skirt(g, C, A) {
      const P = S.P; skirt(g, A, P.lining, { len: 20, out: 1.8, x0: -6, x1: 10, shade: false }); const o = { len: 22.4, out: 3.8, x0: -11.4, x1: 12.4, slit: [0.7, 0.6], n: 6 }; skirt(g, A, P.line, { ...o, len: 24.6, out: 4.8, shade: false }); const K = skirt(g, A, P.coat[0], { ...o, trim: [P.fur[0], 3.6], folds: [0.22, 0.44] }); K.fold(0.9, P.coat[2], 1.2, 0.1, 0.84);
      g.strokeStyle = P.coat[1]; g.lineWidth = 0.7; g.beginPath(); for (const k of [0.2, 0.42]) for (let i = 0; i <= 5; i++) { const q = K.at(0.04 + 0.184 * i, k); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); /* 绗线 */
      g.strokeStyle = P.gold[0]; g.lineWidth = 1.1; for (const k of [0.6, 0.83]) { g.beginPath(); for (let i = 0; i <= 5; i++) { const q = K.at(0.03 + 0.19 * i, k); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); } for (const t of [0.12, 0.3, 0.48, 0.9]) { const q = K.at(t, 0.715); g.fillStyle = P.gold[1]; g.beginPath(); g.ellipse(q[0], q[1], 1.5, 1.7, 0, 0, 7); g.fill(); g.fillRect(q[0] - 0.3, q[1] - 2.6, 0.6, 5.2); } /* 金边里绣一排小灯笼 */
    },
    torso(g) {
      const P = S.P, B = "M-11.4 -27Q-12.4 -42 -9.6 -56L10.4 -56Q13.2 -42 12.2 -27Z"; line(g, P.line, 2, B); shaded(g, P.coat[0], B); g.save(); g.clip(new Path2D(B)); line(g, P.coat[2], 0.9, "M-14 -50Q0 -47.4 14 -50M-14 -43.4Q0 -40.8 14 -43.4"); line(g, P.coat[1], 0.8, "M-3 -47.6Q5 -47 13 -49M-3 -41Q5 -40.4 13 -42.4"); g.restore(); /* 棉袍绗了线，一格一格鼓着 */
      line(g, P.line, 4.4, "M5.6 -56L4.4 -36"); line(g, P.fur[0], 3, "M5.6 -56L4.4 -36"); for (const y of [-48.4, -42.6]) { line(g, P.gold[0], 1.4, `M0.6 ${y}L8.6 ${y - 0.4}`); dot(g, P.gold[1], 1.2, y, 1.1); dot(g, P.gold[1], 8.2, y - 0.4, 1.1); } /* 门襟一道毛，两对盘扣 */
      fill(g, P.line, "M-12.4 -37h25.6v6.6h-25.6z"); fill(g, P.sash[0], "M-12 -36.3h24.8v5.2h-24.8z"); line(g, P.sash[1], 0.9, "M-11.6 -35h24"); line(g, P.gold[0], 0.9, "M-11.6 -32h24");
    },
    head(g, C, A) {
      const P = S.P, a = S.a, T = Math.abs(a.face) < 0.5 ? 0.5 * (a.face < 0 ? -1 : 1) : a.face, st = A.s.st, idle = st === "idle" || (st === "run" && a.run < 0.6), low = idle ? 1.9 * (1 - a.hot) + 0.9 * a.fear : 0; g.save(); g.translate(2, low); g.scale(T, 1); g.translate(-2, 0); /* 缩着脖子；回头就是把头转过去 */
      const lite = P.id === "a" ? "#ffe9c0" : "#dff3ff"; locks(g, "feier", C.hair, "back", { lite }); face(g, C); visage(g, C, A, P, a); locks(g, "feier", C.hair, "top", { lite, k: 1.25 }); line(g, tone(C.hair, 0.55), 0.8, "M7.4 -80.6Q1 -82.4 -5.4 -79.4M-9.4 -77Q-12.6 -72.6 -12.2 -66.4"); /* 灯照亮的几根发丝 */
      const w = sin(A.an * 3.1) * 1.1 * (1 + A.run); line(g, C.hair, 1, `M6.4 -81Q${9 + w * 0.3} -82.6 ${11.4 + w * 0.7} ${-80.6 + w * 0.4}M-8.6 -80.4Q${-11.4 - w * 0.2} -82.4 ${-14.2 - w * 0.5} ${-80.8}`); longEar(g, C.skin); fill(g, P.id === "a" ? "rgba(222,78,60,0.5)" : "rgba(96,150,206,0.5)", "M-14 -71Q-11.4 -70.8 -9.6 -70.2Q-10 -67.4 -10.6 -66.9Q-12.8 -68.6 -14 -71Z"); brows(g, C, a, st); if (a.face <= 0.1) { const q = { ...A, H: (x, y) => [x, y] }; tailKnot(g, C, q, P, a, true); } g.restore();
    },
    over(g, C, A) {
      const P = S.P, a = S.a, up = 0.8 * a.fear, L = []; fill(g, P.line, "M-14.4 -43.4Q-15 -59 1 -59Q15.4 -58.6 15 -44L9 -46.8L3.6 -41.6L-4 -45L-9 -40.4Z"); fill(g, tone(P.coat[0], 0.07), "M-13.4 -44Q-14 -58.8 1 -58.6Q14.4 -58.2 14 -44.8L8.8 -47.8L3.6 -42.8L-3.8 -46.2L-8.8 -41.8Z"); fill(g, SHADE, "M-13.4 -44Q-14 -58.8 1 -58.6Q-5 -54 -5 -45.6L-8.8 -41.8Z"); line(g, P.gold[0], 1.5, "M-13.2 -44.2L-8.8 -41.8L-3.8 -46.2L3.6 -42.8L8.8 -47.8L14 -45");
      for (let i = 0; i < 8; i++) { const k = i / 7, x = -11.4 + 25 * k; L.push([x, -57.4 - up + 4.4 * sin(PI * k) + (i % 2 ? 0.7 : 0), 3.5 + 0.5 * sin(PI * k)]); } fluff(g, P, L); /* 一圈毛领子，把下巴埋进去 */
      g.save(); g.translate(-5.6, -32.6); dot(g, P.line, 0, 0.4, 2.2); dot(g, P.gold[0], 0, 0.2, 1.5); [0, 1, 2, 3].forEach((i) => { const r = a.slip * (0.9 + 0.1 * i) + (i - 1.4) * 0.17 + sin(A.an * (2.1 + i * 0.3) + i * 1.3) * (0.06 + 0.1 * A.run); if (i === 2 && a.act && a.act.id === "riddle" && a.act.w > 0.5) return; g.save(); g.rotate(r); line(g, P.red[0], 0.8, "M0 0L0 3"); g.translate(0, 2.6 + (i % 2) * 1.4); slipShape(g, P, i, 4.2, 12.4); g.restore(); }); g.restore(); /* 腰上一串灯谜 */
    },
    weapon(g, C, tip, pose) { const P = S.P, tail = pose && pose.tail ? pose.tail : 15; g.shadowBlur = 0; rod(g, P, tip, tail); if (tip > 46) tassel(g, P, tip - 9, S.a.sw * 0.7 + sin(S.an * 2.7) * 0.1); },
    hold(g, C, A, fh) { const P = S.P, c = S.a.act; if (!c || c.id !== "riddle" || c.w < 0.5) return; g.save(); g.translate(fh[0] + 1, fh[1] - 11); g.rotate(0.1 + 0.05 * sin(A.an * 3)); g.scale(1.25, 1.1); slipShape(g, P, 2, 5, 12.6); g.restore(); dot(g, C.skin, fh[0], fh[1], 3); } /* 摘下一张灯谜，举到眼前看 */
  }
});
/* 后脑勺那把头发，扎一根红绳。inHead：回头的时候跟着头一起翻过去，用头自己的坐标 */
function tailKnot(g, C, A, P, a, inHead) { const p = A.H(-10.6, -58.6), t = A.H(-11.4, -58.8), ang = inHead ? D + 0.5 : A.P.hairA - 0.25; strand(g, A, tone(C.hair, -0.1), p, ang, 20, 6.4, 2.2, { wave: 0.14 }); strand(g, A, tone(C.hair, 0.3), p, ang + 0.1, 13, 2, 0.8, { wave: 0.14 }); for (const [d, l, ph] of [[0.34, 11, 0], [-0.3, 9, 1.4]]) strand(g, A, P.red[0], t, ang + d, l, 1.8, 2.2, { wave: 0.3, ph }); dot(g, P.line, t[0], t[1], 3); dot(g, P.red[0], t[0], t[1], 2.2); dot(g, P.red[1], t[0] - 0.5, t[1] - 0.6, 0.8); }
void shade; void cos;
