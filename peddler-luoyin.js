/* 皮肤「货郎」（洛因，2027-01-01）。代号 peddler，登记名 luoyin-peddler。骨架、判定、出招时间都不动，只换样子、拿法、站着和走路的小动作、特效。
   先得一眼看出是洛因：脸、眼睛（CALM 眼皮）、撇着的小胡子、往后拢的头发和鬓角那绺早白、耳朵上的半截粉笔，位置和形状都是他自己的（rig-looks.js 的 luoyin），别改轮廓、别放大眼睛、别把嘴画厚。
   加的：鼻梁上一副小圆眼镜，脸上蹭的粉笔灰，眼角细纹，晒红的脸；头上歪扣一顶破草帽。砖红马甲换成靛蓝短褂，缝着补丁，裤脚卷起来，腰上别一把小算盘；戒尺换成秤杆，挂着秤砣。
   表情：平时抿嘴笑；货卖得只剩一两件就皱眉头、冒汗（心疼）；出手时眯起眼瞄；收账时张嘴喊；教八哥认字时眯眼笑；挨打眼镜都歪了。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；货箱、八哥、草帽在 peddler-wares.js，小动作、特效在 peddler-luoyin-fx.js（A.s.pd 就是那边的 a）。 */
import { addLooks, tone, fill, line, dot, seg, shaded, strand, skirt, face, eye, SHADE } from "./rig-looks.js?v=1798835444";
import { shade, locks, ear } from "./hair.js?v=1798835444";
import { palOf, glow, drawBox, drawBird, drawHat, drawDrum, BOX } from "./peddler-wares.js?v=1798835444";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v));
/* 还没开始记的时候（头像、商店的小图） */
const ZERO = { carry: 1, pAng: 0, bend: 2.4, b1: 0, b2: 0, n: 12, pop: 0, popI: -1, box: 1, sit: 0, act: null, worry: 0, shout: 0, aim: 0, joy: 0, face: 1, hatY: 0, hatA: 0, hat: 1, specs: 1, mv: 0, run: 0, step: 0, lit: 0, gleam: 0, held: false, bird: { on: true, beak: 0, tilt: 0 }, wt: 0 };
let S = { P: palOf(null), a: ZERO, an: 0, base: null, lit: 0 }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

/* ---------- 扁担、货箱 ----------
   carry 1 = 挑在肩上，一前一后；0 = 甩到背上摞起来（出手、闪避、挨打的时候）；sit = 搁在地上（坐着教八哥认字）。八哥踩在扁担后头那一端 */
function load(g, A, P, a) {
  const c = a.carry, s = a.sit, lean = A.P.lean, L = 31, mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)], gy = -(A.P.y || 0), gx = -(A.P.x || 0);
  const mid = mix(mix(A.T(-15, -46), A.T(-1, -54.6), c), [gx - 25, gy - 29], s), ang = lerp(lerp(1.36 + lean, a.pAng, c), 1.95, s), b = a.bend * c * (1 - s), u = [cos(ang), sin(ang)], F = [mid[0] + u[0] * L, mid[1] + u[1] * L + b], R = [mid[0] - u[0] * L, mid[1] - u[1] * L + b], up = [mid[0], mid[1] - b];
  a.tx = R[0] + u[0] * (c > 0.5 ? -1 : 2) + (A.P.x || 0); a.ty = R[1] + u[1] * 2 - 1.6 + (A.P.y || 0); if (a.box < 0.5) return; /* 开课的时候货箱都在学堂那边 */
  const hang = (T, w) => [T[0] - sin(w) * 13 * c, T[1] + cos(w) * 13 + (1 - c) * 2], stackA = lean - 0.06, w1 = a.b1, w2 = a.b2;
  const f = mix(mix(A.T(-21, -38), hang(F, w1), c), [gx + 33, gy - 22], s), r = mix(mix(A.T(-20.6, -60), hang(R, w2), c), [gx - 4, gy - 22], s), fa = lerp(lerp(stackA, w1 * 0.8, c), 0, s), ra = lerp(lerp(stackA, w2 * 0.8, c), 0, s), rope = (T, q, t, w) => { const al = c * (1 - s); if (al < 0.05) return; g.save(); g.globalAlpha *= al; for (const m of [-1, 1]) { const e = [q[0] + cos(t) * m * 7.4, q[1] + sin(t) * m * 7.4 - 2]; seg(g, P.line, 2.3, T, e); seg(g, P.rope, 1.1, T, e); } g.restore(); void w; };
  const N = clamp(a.n, 0, 12), box = (q, t, front) => drawBox(g, P, q[0], q[1], { ang: t, n: front ? min(6, N) : max(0, N - 6), front, an: a.mill || A.an, bell: (front ? a.b1 : a.b2) * 1.5 + 0.06 * sin(A.an * 2 + (front ? 0 : 2)), pop: a.pop, popI: front ? a.popI : a.popI - 6, lit: a.lit });
  rope(R, r, ra); rope(F, f, fa); g.lineCap = "round"; const bar = (col, w, dy) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(R[0], R[1] + dy); g.quadraticCurveTo(up[0], up[1] + dy, F[0], F[1] + dy); g.stroke(); };
  if (c < 0.5) bar(P.line, 5.4, 0); if (P.rim) bar(P.rim, 7, 0); bar(P.line, 5.2, 0); bar(P.pole[0], 3.5, 0); bar(P.pole[1], 1, -0.9); for (const T of [F, R]) { dot(g, P.line, T[0], T[1], 2.8); dot(g, P.red[0], T[0], T[1], 1.8); }
  if (c < 0.5) { box(f, fa, true); box(r, ra, false); } else { box(r, ra, false); box(f, fa, true); }
  if (c < 0.6 && s < 0.5) { const q = (x, y) => A.T(x, y), al = 1 - c / 0.6; g.save(); g.globalAlpha *= al; for (const [C, w] of [[P.line, 2.6], [P.rope, 1.3]]) { seg(g, C, w, q(-29, -52), q(-10, -50)); seg(g, C, w, q(-29.4, -31), q(-10, -33)); } g.restore(); } /* 绳子捆在背上 */
  if (a.bird.on) drawBird(g, P, a.tx - (A.P.x || 0), a.ty - (A.P.y || 0), a.bird);
}

/* ---------- 脸 ---------- 眼睛、眉毛、胡子、嘴都在他平滑版那张的位置上 */
function visage(g, C, A, P, a) {
  const st = A.s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", no = down || ouch, w = no ? 0 : a.worry, aim = no ? 0 : a.aim, joy = no ? 0 : a.joy, sh = no ? 0 : a.shout, bl = (S.an + 0.9) % 3.9, blink = bl < 0.12 && !aim, dk = shade(C.hair, "#120c1e", 0.3), ink = "#1b1830", mine = P.id === "a", murmur = a.act && a.act.id === "count" && a.act.w > 0.5;
  fill(g, mine ? "rgba(214,92,62,0.26)" : "rgba(80,190,160,0.22)", "M5 -61.4a3 1.9 0 1 0 6 0a3 1.9 0 1 0 -6 0Z"); line(g, "rgba(120,66,42,0.42)", 0.8, "M3.6 -68.4L1.8 -69.2M3.7 -66.9L1.9 -66.7"); g.fillStyle = mine ? "rgba(255,253,244,0.78)" : "rgba(200,255,236,0.6)"; for (const [x, y, r] of [[3.8, -62.6, 1.1], [5.6, -61.9, 0.8], [4.4, -60.9, 0.6]]) { g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.8, -0.5, 0, 7); g.fill(); } /* 晒红的脸、眼角细纹、蹭上去的粉笔灰 */
  const tired = a.specs < 0.5 && !no; if (no) line(g, ink, 1.4, ouch ? "M6 -69L9.4 -67.5L6.2 -66" : "M6 -67.2Q8.4 -65.6 10.8 -67.3"); else if (joy > 0.5) line(g, ink, 1.4, "M6 -66.8Q8.4 -69.8 10.8 -66.8"); else if (blink || tired || (A.s.eyes != null && A.s.eyes < 0.35)) line(g, ink, 1.4, tired ? "M6 -67.6Q8.4 -66.8 10.8 -67.8" : "M6 -67.2Q8.4 -65.6 10.8 -67.3");
  else eye(g, A, { w: 1.8, h: 2.4, shine: 0.64, x: 8.6 + (a.look || 0), y: -67.4, lid: [lerp(lerp(0.62, 0.86, w), 0.42, aim), lerp(lerp(0.64, 0.8, w), 0.16, aim), lerp(lerp(0.5, 0.7, w), 0.05, aim)] });
  const e = (p, q, r) => `M${4.8} ${(-72.8 + p).toFixed(2)}Q8 ${(-75 + q).toFixed(2)} 11.6 ${(-73 + r).toFixed(2)}`; line(g, dk, 1.9, ouch ? e(-0.6, 1.6, 2.2) : joy > 0.5 ? e(-0.6, -1.4, -0.8) : e(lerp(lerp(0, 1.3, w), -0.5, aim), lerp(lerp(0, -0.5, w), 1.4, aim), lerp(lerp(0, -1.5, w), 1.9, aim) - sh)); /* 心疼的时候眉头往上耸，瞄的时候压下来 */
  if (sh > 0.3 || (murmur && sin(S.an * 15) > 0)) { const o = sh > 0.3 ? sh : 0.5; g.fillStyle = "#5a2420"; g.beginPath(); g.ellipse(9.8, -58.9, 1.5 * o + 0.3, 1.9 * o, 0, 0, 7); g.fill(); } else line(g, "#a9785a", 1, joy > 0.5 ? "M7.8 -59.8Q9.6 -58.2 11.4 -60" : w > 0.6 || ouch ? "M8 -59Q9.6 -60.2 11.2 -59" : "M8 -59.7Q9.8 -58.9 11.2 -59.9");
  fill(g, dk, joy > 0.5 || sh > 0.3 ? "M5.2 -61.6Q7.6 -63.8 9.2 -62.8Q11 -63.8 12.9 -62Q9.4 -61.8 5.2 -61.6Z" : "M5.4 -60.8Q7.6 -63.4 9.2 -62.4Q11 -63.2 12.7 -61.2Q9.4 -61.4 5.4 -60.8Z"); line(g, dk, 0.9, "M5.6 -61Q4.4 -60.8 4.2 -62"); fill(g, C.hair, "M7 -57Q9.4 -57.6 11.6 -57.2L9.4 -52.2Z"); line(g, tone(C.hair, 0.34), 0.7, "M9 -56.6L9.3 -53.6");
  if (w > 0.5) { const q = (S.an * 0.8) % 1; g.save(); g.globalAlpha *= min(1, (1 - q) * 3) * min(1, (w - 0.5) * 4); fill(g, "#dff2ff", `M3 ${-75 + 8 * q}q1.7 2.3 0 3.4q-1.7 -1.1 0 -3.4Z`); g.restore(); } /* 冒汗 */
}
/* 小圆眼镜。t 挨打的时候歪着 */
function specs(g, P, t, gleam) { g.save(); g.translate(8.6, -66.5); if (t) { g.translate(-0.6, 1.8); g.rotate(0.36); } const fr = P.id === "a" ? "#4a3226" : "#0c1512", hi = P.id === "a" ? "#d9a648" : "#74e0bd"; g.fillStyle = P.glass; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); g.beginPath(); g.ellipse(6.1, -0.2, 1.7, 3.6, 0, 0, 7); g.fill(); line(g, "rgba(255,255,255,0.8)", 0.8, "M-2.7 -0.4Q-2.4 -2.2 -0.9 -2.8M5.4 -1.6L6.2 -2.6"); for (const [c, w] of [[fr, 1.35], [hi, 0.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.moveTo(7.8, -0.2); g.ellipse(6.1, -0.2, 1.7, 3.6, 0, 0, 7); g.moveTo(-3.9, -0.6); g.lineTo(-10.6, 0.6); g.stroke(); } if (gleam > 0.02) { const s = 7 * gleam; for (const [c, w] of [[P.line, 2.6], ["#ffffff", 1.3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(2 - s, -3); g.lineTo(2 + s, -3); g.moveTo(2, -3 - s); g.lineTo(2, -3 + s); g.stroke(); } } g.restore(); }

/* 秤杆：一头铜箍带钩子，杆上一点点铜星，秤砣挂在手后面，永远朝下坠着 */
function steelyard(g, P, L, tail) { const y0 = 18 - tail; for (const [c, w] of P.rim ? [[P.rim, 5.4], [P.line, 4.4], [P.wood[0], 2.9]] : [[P.line, 4.6], [P.wood[0], 3]]) line(g, c, w, `M0 ${y0}L0 ${L - 2}`); line(g, P.wood[1], 0.9, `M-0.8 ${y0 + 1}L-0.8 ${L - 4}`); g.fillStyle = P.brass[1]; for (let y = y0 + 5; y < L - 6; y += 4) g.fillRect(-0.3, y, 1.3, 1.3); for (const y of [y0, L - 5]) { g.fillStyle = P.line; g.fillRect(-2.7, y - 0.6, 5.4, 5.2); g.fillStyle = P.brass[0]; g.fillRect(-1.9, y, 3.8, 3.8); g.fillStyle = P.brass[1]; g.fillRect(-1.9, y, 1.2, 3.8); }
  const hook = `M0 ${L}L0 ${L + 2}Q3.8 ${L + 3} 3.4 ${L + 6}Q2.6 ${L + 8.6} 0 ${L + 7.4}`; line(g, P.line, 3, hook); line(g, P.brass[0], 1.5, hook); }
function plumb(g, P, y, sw) { const b = S.base, t = g.getTransform(), det = b ? b.a * b.d - b.b * b.c : 0; if (!det) return; const px = t.c * y + t.e, py = t.d * y + t.f, X = (b.d * (px - b.e) - b.c * (py - b.f)) / det, Y = (-b.b * (px - b.e) + b.a * (py - b.f)) / det; g.save(); g.setTransform(b); g.translate(X, Y); g.rotate(sw); line(g, P.line, 2, "M0 0L0 9"); line(g, P.rope, 0.9, "M0 0L0 9"); fill(g, P.line, "M-1.6 7.4L1.6 7.4L4.6 11Q5 17 0 17.2Q-5 17 -4.6 11Z"); fill(g, P.brass[2], "M-1 8.4L1 8.4L3.5 11.4Q3.8 16 0 16.2Q-3.8 16 -3.5 11.4Z"); line(g, P.brass[1], 1, "M-1.8 11.4Q-2.2 13.6 -1 14.8"); g.restore(); }

addLooks({
  "luoyin-peddler": {
    th: "peddler", leg: ["#77624a", 5.8, "#eac7a0", "#a58c68"], arm: (C) => { const P = palOf(C); return { col: P.coat[0], w: 6.2, fore: P.shirt[0], cuff: P.coat[1] }; },
    back(g, C, A) {
      const P = palOf(C), a = A.s.pd || ZERO; S = { P, a, an: A.an, base: g.getTransform(), lit: A.s.glow ? 1 : 0, down: A.s.st === "ko" || A.s.st === "dead" }; this.leg = [P.leg, 5.8, tone(C.skin, -0.06), P.cuff];
      if (!S.down) load(g, A, P, a); if (a.face > 0.1) { strand(g, A, tone(C.hair, -0.12), A.H(-11, -62), A.P.hairA - 0.2, 17, 7, 2.4, { wave: 0.18 }); const t = A.H(-11.4, -62.4); dot(g, P.line, t[0], t[1], 3); dot(g, P.patch[1], t[0], t[1], 2.2); }
      strand(g, A, P.sash[0], A.T(-10, -31), D + 0.35 + A.run * 0.5, 15, 4, 4.6, { wave: 0.2, trim: [P.sash[1], 1.2] }); /* 腰带后头垂一截 */
    },
    skirt(g, C, A) {
      const P = S.P; for (const [h, t, s, far] of [[A.hb, A.P.bl1, A.P.bl2, true], [A.hf, A.P.fl1, A.P.fl2, false]]) { const x = h[0] + cos(t) * 13 + cos(s) * 13, y = h[1] + sin(t) * 13 + sin(s) * 13, r = clamp(s - D, -0.5, 1.5); g.save(); g.translate(x, y); g.rotate(r); const k = far ? tone(P.shoe[0], -0.3) : P.shoe[0]; fill(g, P.line, "M-4.4 -2.6L4.6 -1.6Q8.6 -0.4 8 2.4L-4.4 2.4Z"); fill(g, k, "M-3.6 -1.8L4.2 -0.8Q7.4 0 7 1.2L-3.6 1.2Z"); line(g, far ? tone(P.stitch, -0.3) : P.stitch, 1.3, "M-4 1.9L7.4 1.9"); line(g, far ? tone(P.shoe[1], -0.3) : P.shoe[1], 1.2, "M-0.6 -1.6L2.8 -0.9"); g.restore(); } /* 布鞋 */
      const o = { len: 12, out: 2.8, x0: -11.2, x1: 12.2, slit: [0.64, 0.7], n: 5 }; skirt(g, A, P.line, { ...o, len: 13.6, out: 3.8, shade: false }); const K = skirt(g, A, P.coat[0], { ...o, trim: [P.coat[1], 1.5] }); K.fold(0.34, P.coat[2], 1.2, 0.1, 0.9); K.fold(0.66, P.coat[2], 1.3, 0.1, 0.95);
      const q = (t, k) => K.at(t, k), p = [q(0.74, 0.18), q(0.98, 0.18), q(0.98, 0.74), q(0.74, 0.74)]; g.fillStyle = P.patch[0]; g.beginPath(); p.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill(); g.setLineDash([1.7, 1.4]); g.strokeStyle = P.stitch; g.lineWidth = 0.9; g.stroke(); g.setLineDash([]); /* 前襟一块橘色补丁 */
    },
    torso(g) {
      const P = S.P, B = "M-11.2 -27L-9.8 -56L10.8 -56L12.2 -27Z"; line(g, P.line, 1.8, B); shaded(g, P.coat[0], B); fill(g, P.shirt[0], "M2.6 -56L10.4 -56L9.4 -50L6.8 -44.6Z"); line(g, P.shirt[2], 1, "M6.6 -55L7.4 -48"); line(g, P.coat[2], 1.3, "M6.8 -44.6L6 -36"); line(g, P.coat[1], 1.6, "M2.2 -56L6.8 -44.4L9.8 -50.4L11 -56"); for (const y of [-43, -39]) { line(g, P.stitch, 1.3, `M3.4 ${y}L8.8 ${y - 0.3}`); dot(g, P.stitch, 9, y - 0.3, 1.1); } /* 领口露出白布衫，一字扣 */
      for (const [d, c, e] of [["M-9.4 -54.4L-2 -55L-1.6 -47.6L-8.8 -47Z", P.patch[1], "M-10.2 -52.6L-8.4 -52.8M-10 -49.2L-8 -49.4M-6.6 -56L-6.4 -54M-3.8 -56.2L-3.6 -54.2M-3 -52.6L-0.8 -52.8M-2.8 -49.4L-0.6 -49.6M-6.6 -48.2L-6.4 -46.2M-3.8 -48.4L-3.6 -46.4"], ["M-7 -43.6L-0.4 -43L-1 -37.2L-7.4 -37.6Z", P.patch[2], "M-5 -44.4L-5.2 -42.6M-2.4 -44.2L-2.6 -42.4M-1.8 -41L0.2 -40.8M-8.2 -41.2L-6.4 -41M-5.4 -38.4L-5.6 -36.6M-2.8 -38.2L-3 -36.4"]]) { fill(g, tone(P.coat[2], -0.2), d); g.save(); g.translate(0.2, -0.4); fill(g, c, d); g.restore(); line(g, P.stitch, 1, e); } /* 两块补丁，针脚粗粗的 */
      fill(g, P.line, "M-12.4 -36.8h25.4v6.4h-25.4z"); fill(g, P.sash[0], "M-12 -36.1h24.6v5h-24.6z"); line(g, P.sash[1], 1, "M-11.6 -34.8h24"); line(g, P.sash[2], 1, "M-11.6 -32.2h24");
    },
    head(g, C, A) {
      const P = S.P, a = S.a, T = Math.abs(a.face) < 0.5 ? 0.5 * (a.face < 0 ? -1 : 1) : a.face, st = A.s.st, ouch = st === "hurt" || st === "stun"; g.save(); g.translate(2, 0); g.scale(T, 1); g.translate(-2, 0);
      const lite = P.id === "a" ? "#d79a62" : "#8fd8c4"; locks(g, "luoyin", C.hair, "back", { lite }); face(g, C); ear(g, C.skin); visage(g, C, A, P, a); if (a.specs > 0.5) specs(g, P, ouch || S.down ? 1 : 0, a.gleam || 0);
      locks(g, "luoyin", C.hair, "top", { lite, k: 1.15 }); fill(g, "#e4ded4", "M-7.4 -73Q-9.4 -67 -8.6 -60.4Q-6.8 -64 -6.4 -67.4Q-5.8 -71 -4 -73.4Z"); line(g, "#ffffff", 0.7, "M-5.8 -72.4Q-7.8 -68 -7.8 -63.4"); line(g, "#a9a196", 0.6, "M-5 -72.6Q-6.6 -69 -7 -65.4"); line(g, "#7a5b44", 3.4, "M-5.8 -68.6L-0.4 -70.6"); line(g, "#fbf6ea", 2, "M-5.8 -68.6L-0.4 -70.6"); fill(g, "#ffffff", "M-1 -71.4L0.8 -71.2L0 -69.4Z"); /* 鬓角那绺白的、耳朵上的粉笔 */
      if (a.face <= 0.1) { strand(g, { ...A, H: (x, y) => [x, y] }, tone(C.hair, -0.12), [-11, -62], D + 0.5, 15, 7, 2.4, { wave: 0.18 }); dot(g, P.line, -11.4, -62.4, 3); dot(g, P.patch[1], -11.4, -62.4, 2.2); }
      if (a.hat && !S.down) drawHat(g, P, -4.4, -81.4 - a.hatY, { ang: -0.34 + a.hatA, s: 0.88 }); g.restore();
    },
    over(g, C, A) {
      const P = S.P, sw = sin(A.an * 2.3) * 0.05 + A.run * 0.3 * sin(A.an * 13) * 0.5; g.save(); g.translate(1.4, -31.4); g.rotate(-A.P.lean * 0.6 + sw); line(g, P.line, 1.8, "M0 0L0 3"); line(g, P.rope, 0.9, "M0 0L0 3"); fill(g, P.line, "M-6.4 2.4h12.8v10h-12.8z"); fill(g, P.wood[0], "M-5.6 3.2h11.2v8.4h-11.2z"); g.fillStyle = P.paper[2]; g.fillRect(-4.4, 4.4, 8.8, 6); line(g, P.wood[2], 0.9, "M-4.4 6.4h8.8"); for (let i = 0; i < 4; i++) { const x = -3.3 + i * 2.2, k = i % 2; line(g, P.wood[2], 0.5, `M${x} 4.4L${x} 10.4`); dot(g, P.red[0], x, 5.4, 0.85); dot(g, P.line, x, 7.5 + k * 0.5, 0.85); dot(g, P.line, x, 9.3, 0.85); } g.restore(); /* 腰上别一把小算盘 */
    },
    weapon(g, C, tip, pose) { const P = S.P, tail = pose && pose.tail ? pose.tail : 9; g.shadowBlur = 0; if (S.lit) glow(g, P.glow[0], 0, tip - 6, 18, 0.5); steelyard(g, P, tip, tail); if (!S.a.stow) plumb(g, P, 18 - tail + 6, S.a.wt); },
    hold(g, C, A, fh, bh) { /* 小动作手里拿的东西 */
      const P = S.P, a = S.a, c = a.act, w = c ? c.w : 0, skin = C.skin; if (S.down) return;
      if (a.brim > 0.5) { const h = A.H(-15.4, -76.4 - a.hatY); for (let i = 0; i < 3; i++) dot(g, i ? skin : tone(skin, -0.1), h[0] + i * 1.9 - 1, h[1] - i * 0.6, 1.7); } /* 跑的时候按着帽檐的手指 */
      if (!c || w < 0.35) return; const t = c.t;
      if (c.id === "drum" || c.id === "won") { drawDrum(g, P, bh[0] + 0.6, bh[1] - 1, c.id === "won" || (t > 0.45 && t < 1.05) || (t > 1.3 && t < 1.9) ? sin(t * 27) * 1.35 : 0, 0.16); dot(g, skin, bh[0], bh[1], 2.9); }
      else if (c.id === "count") { const n = 1 + Math.floor(t / 0.36) % 5; for (let i = 0; i < 5; i++) { const b = -2.05 + i * 0.4, l = i < n ? 5.6 : 2.6; for (const [C2, W] of [[tone(skin, -0.34), 2.7], [skin, 1.7]]) seg(g, C2, W, [fh[0] + cos(b) * 1.5, fh[1] + sin(b) * 1.5], [fh[0] + cos(b) * (2 + l), fh[1] + sin(b) * (2 + l)]); } dot(g, skin, fh[0], fh[1], 3.2); }
      else if (c.id === "wipe" && a.specs < 0.5) { const x = (fh[0] + bh[0]) / 2 + 2, y = (fh[1] + bh[1]) / 2 - 3; g.save(); g.translate(x, y); g.rotate(-0.3 + 0.12 * sin(t * 14)); g.translate(-8.6, 66.5); specs(g, P, 0, 0); g.restore(); g.save(); g.translate(x - 1 + sin(t * 14) * 1.8, y + 1); g.rotate(0.2 * sin(t * 14)); fill(g, P.line, "M-4.6 -3.6L4 -4.2L5 4L-3.6 4.8Z"); fill(g, P.shirt[0], "M-3.8 -2.8L3.3 -3.3L4.1 3.2L-3 3.9Z"); g.restore(); dot(g, skin, fh[0], fh[1], 2.8); dot(g, skin, bh[0], bh[1], 2.8); }
      else if (c.id === "sit" && a.sit > 0.6) { g.save(); g.translate(bh[0] + 1, bh[1] - 7); g.rotate(-0.06); g.fillStyle = P.line; g.fillRect(-9.6, -8.6, 19.2, 16.4); g.fillStyle = P.wood[0]; g.fillRect(-8.6, -7.6, 17.2, 14.4); g.fillStyle = P.board; g.fillRect(-7, -6, 14, 11.2); g.fillStyle = P.chalk; g.font = "bold 11px 'Kaiti SC','KaiTi','STKaiti','Songti SC','Noto Serif SC',serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(c.word || "人", 0, 0); g.restore(); dot(g, skin, bh[0] - 2, bh[1], 2.8); const p = [fh[0] + cos(c.pa) * 15, fh[1] + sin(c.pa) * 15]; seg(g, P.line, 3.4, fh, p); seg(g, P.wood[1], 1.8, fh, p); dot(g, skin, fh[0], fh[1], 2.9); } /* 小石板上写个字，拿根小棍指着 */
    }
  }
});
void SHADE; void BOX; void PI;
