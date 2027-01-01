/* 皮肤「追星」（西蒙，2026-12-31）。代号 star，登记名 ximeng-star。骨架、动作、判定都不动，只换样子、拿法和特效。
   把夜空穿在身上的弓箭手。先得一眼看出是西蒙：脸、眼睛、眉毛、嘴、耳朵、往后吹的乱发、背上那筒箭都是西蒙自己的，只加一点星星；第一版画成了长发大眼睛，站长：「感觉长得不像西蒙，我觉得用的还是西蒙的脸，但只是加了点细节，然后改了一点表情之类的」。
   新加的：头发是夜空的颜色，越到发梢越亮、沾着星星；瞳仁底下透一点蓝、一点四角星芒；颧骨上一大一小两颗星。月白短衣滚金边、深蓝长裤，披风是一整片夜空；弓是一弯月牙，弦是一线星光。
   记仇的时候，身上的星、发梢、亮边、弓弦、眼睛里的星全换成红的（palOf 的第二个数），衣服颜色不变。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 star-ximeng-fx.js，拿法在 holds.js 的 "ximeng-star"。 */
import { addLooks, fill, line, dot, shaded, cloth, strand, skirt, face, SHADE } from "./rig-looks.js?v=1798840097";
import { wisps, shade, ear, ximengBrow, XIMENG_LOCKS as LOCKS } from "./hair.js?v=1798840097";
import { palOf, skyPic, spike, star, glow, pic } from "./star-ximeng-fx.js?v=1798840097"; import { starHold } from "./star-ximeng-moves.js?v=1798840097"; /* 小动作 */

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v));
let S = { P: palOf(null), an: 0, ready: false, red: false, lie: 0, a: null, sit: 0, act: null }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
/* 画在身上的小星：直接画尖，不带光晕 */
const tw = (g, P, x, y, r, i = 0) => { spike(g, x, y, r * (1 + 0.22 * sin(S.an * 3.4 + i * 1.9))); g.fillStyle = P.star[0]; g.fill(); spike(g, x, y, r * 0.55); g.fillStyle = P.star[1]; g.fill(); };
/* 一片会飘的星空：披风就是它。kind 用哪张图 */
function night(g, A, P, p, a, len, w0, w1, o, kind, rim) {
  const nx = -sin(a) * w0 / 2, ny = cos(a) * w0 / 2, q = 1.34, img = skyPic(P, kind, 40, 60); cloth(g, A, P.line, [p[0] + nx * q * 1.16, p[1] + ny * q * 1.16], [p[0] - nx * q * 1.16, p[1] - ny * q * 1.16], a, len + 2.2, w1 + 4.6, o); cloth(g, A, rim || P.rim, [p[0] + nx * q, p[1] + ny * q], [p[0] - nx * q, p[1] - ny * q], a, len + 1.1, w1 + 2.4, o);
  cloth(g, A, P.hair[0], [p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], a, len, w1, { ...o, rag: (c, w, l) => c.drawImage(img, -w * 1.7, -4, w * 3.4, l + 13) });
}

/* ---------- 头发 ----------
   就是西蒙自己的发型（hair.js 的 XM.man），换成夜空：前面深，往后、往发梢越来越亮，沾着星星。存成一张图，中心在 (24, 94) */
const hairPic = (P, part) => pic("locks" + part + P.id, 46, 44, 5, (g) => {
  g.translate(25, 94); g.lineJoin = "round"; const d = part === "b" ? LOCKS.back : LOCKS.top, deep = shade(P.hair[0], P.hair[2], 0.72), mid = shade(P.hair[0], P.hair[2], 0.3); if (part === "r") { for (const q of [LOCKS.back, LOCKS.top]) line(g, P.line, 3.4, q); for (const q of [LOCKS.back, LOCKS.top]) line(g, P.rim, 1.5, q); return; } /* r：外面一圈亮边，垫在脸底下，别盖住额头和眉毛 */
  const G = g.createLinearGradient(10, -80, -19, -67); if (part === "b") { G.addColorStop(0.3, P.hair[2]); G.addColorStop(0.72, shade(P.sky[0], P.hair[2], 0.3)); G.addColorStop(1, P.sky[1]); } else { G.addColorStop(0, deep); G.addColorStop(0.42, mid); G.addColorStop(0.78, P.sky[1]); G.addColorStop(1, P.sky[2]); } g.fillStyle = G; g.fill(new Path2D(d)); if (part === "b") return;
  g.save(); g.clip(new Path2D(d)); g.globalAlpha = 0.5; fill(g, P.hair[2], LOCKS.dark); g.globalAlpha = 0.55; fill(g, P.hair[1], LOCKS.lite); g.globalAlpha = 1; wisps(g, P.hair[2], 1, LOCKS.lines);
  for (const [x, y, r] of [[-15.6, -82.2, 0.6], [-13, -78.4, 0.75], [-17.4, -76.4, 0.6], [-9.6, -76.6, 0.5], [-14.6, -71, 0.7], [-10.4, -72.4, 0.55], [-8.4, -66, 0.5], [-5.6, -81.4, 0.55], [0.6, -66, 0.5]]) dot(g, "#ffffff", x, y, r); g.restore();
});
/* ---------- 脸 ----------
   脸、眼睛、眉毛、嘴的位置和粗细都跟他平滑版那张一样（rig-looks.js 的 ximeng、CALM 眼皮），别放大眼睛、别加睫毛、别画厚嘴唇。
   只加：瞳仁底下透一点蓝、一点星芒，颧骨上两颗小星，刘海底下一点影子。
   小动作的表情（mood）：rest 闭眼听弦、wish 许愿、smile 笑、wow 眼睛睁大一点、oops 数错了，眯起眼不好意思地笑；眼睛跟着星星看（look、lookY）。
   表情都收着：平时会眨眼；出手眉头压一点、眯眼盯着前面；记仇压得更低，眼里的星是红的；挨打、倒下闭上眼；大招好了只有嘴角动一点 */
function visage(g, C, A, P) {
  const s = A.s, st = s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "skill" || st === "aim" || st === "plunge", hot = !!s.glow && !down && !ouch, mad = S.red && !down && !ouch, bl = (S.an + 0.7) % 4.1, calm = S.a && st === "idle" && !mad, mood = calm ? S.a.mood : null, blink = !act && mood !== "wow" && bl < 0.13;
  const shut = mood === "rest" || mood === "wish" || mood === "oops", open = down || ouch || blink || shut ? 0 : s.eyes != null ? s.eyes : 1, x = 8.8 + (calm ? S.a.look * 0.8 : 0), y = -66.2 + (calm ? S.a.lookY * 0.7 : 0), ink = "#1b1830", brow = shade(P.hair[2], ink, 0.45);
  g.save(); g.beginPath(); g.arc(2, -67, 11, 0, 7); g.clip(); fill(g, shade(C.skin, "#2f3f86", 0.16), "M-10 -73Q2 -68.6 14 -71.6L14 -80L-10 -80Z"); g.restore();
  for (const [a, b, r] of [[4.4, -61.6, 1.75], [7.2, -60.6, 1.05]]) { spike(g, a, b, r, 4, 0.36); g.fillStyle = P.dots; g.fill(); }
  if (open < 0.35) line(g, ink, 1.4, mood === "oops" ? `M${x - 2.4} ${y + 0.9}Q${x} ${y - 1.5} ${x + 2.3} ${y + 0.8}` : ouch ? `M${x - 2.6} ${y - 0.3}Q${x} ${y + 1.5} ${x + 2.4} ${y - 0.1}` : `M${x - 2.4} ${y + 0.4}Q${x} ${y + 1.7} ${x + 2.3} ${y + 0.3}`);
  else {
    const w = 1.95, h = 2.6 * min(1, open), b = act || mad ? 0.42 : mood === "wow" ? 0.86 : 0.62, f = mad ? 0.1 : act ? 0.26 : mood === "wow" ? 0.84 : 0.6, ab = Math.asin(b), af = Math.asin(f), p = [x - w * cos(ab), y - h * b], q = [x + w * cos(af), y - h * f], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - (act || mad ? 0.1 : 0.5)]; /* 眼皮：跟平滑版一样把眼睛上边切掉一点 */
    if (mad) glow(g, P.iris[1], x, y, 6, 0.4); g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, -af, PI + ab); g.quadraticCurveTo(m[0], m[1], q[0], q[1]); g.fillStyle = ink; g.fill(); g.clip(); g.fillStyle = shade(P.iris[1], ink, 0.18); g.beginPath(); g.ellipse(x + 0.1, y + h * 0.56, w * 0.68, h * 0.36, 0, 0, 7); g.fill(); g.restore();
    spike(g, x + 0.5, y - 0.15, (hot || mad ? 1.6 : 1.3) * (1 + 0.1 * sin(S.an * 4)), 4, 0.34); g.fillStyle = mad ? "#ffd9c8" : "#ffffff"; g.fill();
    g.strokeStyle = ink; g.lineWidth = 1.05; g.beginPath(); g.moveTo(p[0] - 0.5, p[1] + 0.1); g.quadraticCurveTo(m[0], m[1], q[0] + 0.4, q[1] + 0.15); g.stroke();
  }
  ximengBrow(g, brow, 8.7, mood === "wow" ? -71.2 : mood === "oops" ? -70.7 : ouch ? -69.6 : mad ? -69.7 : act ? -69.9 : down ? -70 : -70.3, mood === "oops" ? 0.14 : mad ? -0.42 : act ? -0.32 : ouch ? 0.2 : down ? 0.04 : -0.12, mad ? 1.6 : 1.45);
  line(g, "rgba(110,50,46,0.7)", 1, ouch ? "M9.5 -60.2L11.5 -61.1" : mood === "oops" ? "M8.8 -60.7Q9.7 -59.6 10.6 -60.4Q11.4 -61 12.2 -60.3" : mood === "wow" ? "M10 -60.7Q10.8 -61.6 11.6 -60.8Q10.9 -59.6 10 -60.7" : mood === "smile" || mood === "wish" || mood === "rest" ? "M9.2 -60.9Q10.6 -59.7 12 -61.2" : hot && !act && !mad ? "M9.3 -60.8Q10.6 -60.1 11.9 -61.2" : act || mad ? "M9.5 -60.3Q10.6 -61 11.7 -60.6" : "M9.6 -60.6L11.7 -60.8");
}
/* 披肩：一小片夜空，绣着一把弓形的星座，存成一张图（中心在 18, 63） */
const CAPE = "M-13.6 -43Q-14.6 -57 -3.6 -57.6Q3 -56.2 10.4 -56.8Q14.4 -54.6 14.2 -46.6L8.8 -45.4L5.4 -40.6L0 -44.6L-6 -39.4L-9.4 -43.6Z", CLIP = new Path2D(CAPE);
const capePic = (P) => pic("mantle" + P.id, 36, 28, 5, (g) => {
  g.translate(18, 63); g.lineJoin = "round"; line(g, P.line, 2.8, CAPE); fill(g, P.cape[0], CAPE); g.save(); g.clip(CLIP); g.drawImage(skyPic(P, "cape", 40, 60), -20, -62, 40, 34); fill(g, SHADE, "M-13.6 -43Q-14.6 -57 -3.6 -57.6Q-7 -52 -6.6 -39.4L-9.4 -43.6Z"); const L = [[-9, -47], [-5.4, -52], [0.6, -51], [4, -46.8], [9.6, -49.4]]; g.strokeStyle = P.tail[1]; g.lineWidth = 0.8; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); L.forEach((p, i) => { spike(g, p[0], p[1], i % 2 ? 2.7 : 2); g.fillStyle = P.star[1]; g.fill(); }); g.restore();
  line(g, P.gold[0], 1.7, "M-13.6 -43L-9.4 -43.6L-6 -39.4L0 -44.6L5.4 -40.6L8.8 -45.4L14.2 -46.6"); fill(g, P.coat[2], "M-6 -58.6Q2 -53.6 12 -57.4L11 -52.6Q2.4 -50 -4.6 -54Z"); fill(g, P.coat[0], "M-5 -58.6Q2.4 -54.4 11.8 -57.4L11.2 -54Q2.6 -51.6 -4 -55.4Z"); /* 立领 */
  g.fillStyle = P.gold[2]; g.beginPath(); g.arc(6.8, -51.4, 3.9, 0, 7); g.fill(); g.fillStyle = P.cape[2]; g.beginPath(); g.arc(6.8, -51.4, 3.1, 0, 7); g.fill(); fill(g, P.gold[0], "M8.6 -53.8A3 3 0 1 0 8.6 -49A2.6 2.6 0 0 1 8.6 -53.8Z"); spike(g, 8.4, -51.4, 1.7); g.fillStyle = P.star[1]; g.fill(); /* 月牙扣子 */
});

/* 箭筒，存成一张图（中心在 28, 82） */
const quiverPic = (P) => pic("quiver" + P.id, 32, 50, 4, (g) => {
  g.translate(28, 82); g.lineJoin = "round"; const B = "M-20.5 -62L-9 -66L-2 -38L-11.5 -35Z", F = "M-23.5 -75.5l4.6 -2l1.4 6.4l-3.4 1.2zM-18.4 -78l4.4 0l0.4 6.4l-3.6 0.2zM-13 -78l4.2 0l-0.4 6.4l-3.6 0z"; line(g, P.line, 2.8, B + F); line(g, P.coat[0], 1.5, "M-17 -62L-21 -73M-14 -63L-16 -75M-11 -64L-11 -75"); fill(g, P.star[0], F); fill(g, P.leg[1], B); fill(g, P.cape[1], "M-20.5 -62L-9 -66L-8 -61L-19.2 -57Z"); line(g, P.gold[0], 1.1, "M-20.2 -61.6L-9.2 -65.4M-19 -57L-8 -61"); fill(g, SHADE, "M-20.5 -62L-16 -63.5L-7.5 -36.3L-11.5 -35Z"); spike(g, -10.8, -50, 3); g.fillStyle = P.star[1]; g.fill();
});

/* 坐下的时候箭筒搁在腿边，立着，坐下到一半从背上换过来 */
function quiver2(g, A, P, k) { if (k <= 0.45) return; const u = min(1, (k - 0.45) / 0.4); g.save(); g.translate(37, 0.5 - A.P.y - 4 * (1 - u)); g.rotate(0.22); g.globalAlpha *= 0.4 + 0.6 * u; g.translate(7, 36.5); g.drawImage(quiverPic(P), -28, -82, 32, 50); g.restore(); }
/* 月牙弓：长短、弓弦的位置跟原来那把一样。(0, 0) 是弓把，朝右。pull 弦拉多开，arrow 搭没搭箭，low 在弓把下面多远的地方拉，vib 弦在抖 */
function moonbow(g, P, cv, ready, pull, arrow, low = 0, vib = 0) {
  const G = P.gold; if (ready) glow(g, P.star[0], -2, 0, 32, 0.5 + 0.12 * sin(S.an * 5)); g.scale(1, cv);
  const M = "M-9 -31Q9 -20 9 0Q9 20 -9 31Q1.6 18 1.6 0Q1.6 -18 -9 -31Z"; line(g, P.line, 4, M); line(g, P.rim, 1.8, M); fill(g, G[0], M); fill(g, G[1], "M-6.6 -28.2Q7 -18 7 0Q7 9 3.4 17Q5 8 4.6 0Q4.4 -16 -6.6 -28.2Z"); fill(g, G[2], "M-9 31Q-1 23.6 1.6 11Q4.4 13 5.2 15Q1 25 -9 31Z");
  g.fillStyle = P.cape[0]; g.fillRect(1, -5, 8, 10); g.fillStyle = G[0]; g.fillRect(1, -5.6, 8, 1.4); g.fillRect(1, 4.2, 8, 1.4);
  const k = [-8 - pull, low], z = vib ? 2.6 * vib * vib * sin(S.an * 95) : 0; for (const [c, w, o] of [[P.tail[0], 3 + 1.6 * vib, 0.5 + 0.4 * vib], ["#ffffff", 1.2, 0.95]]) { g.strokeStyle = S.red && w < 2 ? P.star[1] : c; g.globalAlpha *= o; g.lineWidth = w; g.beginPath(); g.moveTo(-8.6, -30); if (z) g.quadraticCurveTo(k[0] + 2 * z, 0, -8.6, 30); else { g.lineTo(...k); g.lineTo(-8.6, 30); } g.stroke(); g.globalAlpha /= o; }
  g.scale(1, 1 / cv); star(g, P, -9, -31 * cv, ready ? 7 : 5.4, 1, S.an, false); star(g, P, -9, 31 * cv, ready ? 7 : 5.4, 1, -S.an, false);
  if (arrow && pull > 0) { const q = min(1, pull / 13); g.strokeStyle = P.line; g.lineWidth = 3.6; g.beginPath(); g.moveTo(...k); g.lineTo(16, 0); g.stroke(); g.strokeStyle = P.tail[1]; g.lineWidth = 1.8; g.stroke(); star(g, P, 18, 0, 6 + 8 * q, 1, S.an * 6, q > 0.9); }
}
/* 弓这会儿是不是在后手里（抬手数星星、接星星的时候） */
const passed = () => !!(S.act && S.act.pass && S.act.w >= 0.5);

addLooks({
  "ximeng-star": { under: true, th: "star",
    leg: ["#46589f", 6, "#2c3f92", "#f3c75f"], arm: (C) => { const P = palOf(C); return { col: P.coat[0], w: 6.2, fore: P.leg[1], cuff: P.gold[0], cool: "#5a6cae" }; },
    back(g, C, A) {
      const a = A.s.star || null, red = !!a && a.red > 0, P = palOf(C, red); S = { P, an: A.an, ready: !!A.s.glow, red, lie: a && a.bed && a.bed.end == null ? min(1, a.bed.t * 2.2) : 0, a, sit: a && A.s.st === "idle" ? a.sit * a.sit * (3 - 2 * a.sit) : 0, act: a && A.s.st === "idle" ? a.act : null }; this.leg = [P.pants, 6, P.leg[1], P.gold[0]];
      const lie = S.lie, to = (v, d) => v + (d - v) * lie, w = A.P.cloak + A.P.lean * 0.5; /* 披风：一整片夜空，金边。头发短了，背后靠它撑着 */ /* 坐下：披风往后铺在地上；跑起来往后一扬一扬 */ const sit = S.sit, go = a ? a.go * a.run : 0; night(g, A, P, A.T(-3, -54), to(w + 0.06 + 0.5 * sit + go * (0.1 + 0.13 * sin(A.an * 9)), D - 0.04), 45 - 12 * sit, 14, 31 - 6 * sit, { wave: 0.1 + 0.1 * go, hem: "leaf", n: 4, folds: null }, "cape", P.gold[0]);
      const h = A.P.hairA, v = lie ? D * 3 : h, o = { wave: 0.18 }; strand(g, A, P.line, A.H(-9, -66), v, 15, 9, 3.4, o); strand(g, A, P.rim, A.H(-9, -66), v, 14, 7.6, 2.4, o); strand(g, A, P.sky[1], A.H(-9, -66), v, 13, 6, 1.4, o); /* 后颈那一小撮，跟原来一样 */
      const q = A.T(-6, -40); if (!lie && sit < 0.3) for (let i = 0; i < 3; i++) { const u = (A.an * 0.5 + i / 3) % 1, b = w + 0.1 + (i - 1) * 0.4, d = 20 + 18 * u; star(g, P, q[0] + cos(b) * d, q[1] + sin(b) * d + 4 * sin(A.an * 2 + i), 5 * sin(PI * u), sin(PI * u), u * 2); } /* 披风角上掉下来的几点星 */
    },
    /* 背上那筒箭：跟他原来那筒一样的位置，箭羽换成星星的颜色 */
    backT(g) { const P = S.P; if (S.sit > 0.45) return; g.save(); g.translate(-6, -36); g.rotate(-0.2); g.translate(5, 38); g.drawImage(quiverPic(P), -28, -82, 32, 50); g.restore(); },
    /* 短猎装：直筒的，跟他原来那件一样长，前面开衩、露着长裤（别放宽，放宽就成裙子了）；衣角补着一块夜空的布，他衣服上一直有这么一块 */
    skirt(g, C, A) { const P = S.P; skirt(g, A, P.line, { len: 10.8, out: 1.9, x0: -10.2, x1: 11, shade: false }); const K = skirt(g, A, P.coat[0], { len: 9.6, out: 1.2, x0: -9.8, x1: 10.8, trim: [P.gold[0], 1.5], slit: [0.6, 0.72] }), q = [[0.12, 0.2], [0.42, 0.2], [0.42, 0.78], [0.12, 0.78]].map(([t, k]) => K.at(t, k)); g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = P.cape[1]; g.fill(); g.setLineDash([1.5, 1.4]); g.strokeStyle = P.star[1]; g.lineWidth = 0.8; g.stroke(); g.setLineDash([]); const c = K.at(0.27, 0.49); spike(g, c[0], c[1], 2.2); g.fillStyle = P.star[0]; g.fill(); },
    torso(g, C) { const P = S.P, G = P.gold; shaded(g, P.coat[0], "M-10 -27.6Q-8 -38 -9 -56L10 -56Q9.4 -38 11.2 -27.6Z"); fill(g, P.cape[0], "M2 -56.4L9.8 -56.4L7 -45Z"); line(g, G[0], 1.4, "M1.6 -56L7 -44.4L6.8 -37M9.9 -55L7 -44.4"); line(g, P.coat[2], 1, "M-3 -52L-1.6 -39"); fill(g, P.leg[1], "M-10.2 -37.8h21.8v6.4h-21.8z"); line(g, G[0], 1, "M-10 -37.4h21.2M-10 -31.8h21.4"); dot(g, G[2], 5.4, -34.6, 4.1); dot(g, G[0], 5.4, -34.8, 3.4); dot(g, P.cape[2], 5.4, -34.8, 2.4); fill(g, G[1], "M6.8 -36.6A2.2 2.2 0 1 0 6.8 -33A1.9 1.9 0 0 1 6.8 -36.6Z"); },
    head(g, C, A) {
      const P = S.P; g.drawImage(hairPic(P, "r"), -25, -94, 46, 44); g.drawImage(hairPic(P, "b"), -25, -94, 46, 44); face(g, C); ear(g, C.skin); visage(g, C, A, P); g.drawImage(hairPic(P, "t"), -25, -94, 46, 44);
      if (S.ready) glow(g, P.star[0], -12, -76, 13, 0.3 + 0.1 * sin(S.an * 5)); tw(g, P, -17.6, -82.6, 2.4, 2); tw(g, P, -16.8, -74.6, 1.9, 3); tw(g, P, -11.6, -67.4, 1.7, 1); tw(g, P, 9.6, -80.4, 1.4, 4);
    },
    over(g) { g.drawImage(capePic(S.P), -18, -63, 36, 28); },
    /* 弓在后手里的时候：提在身后 */
    off(g, C, A, bh) { if (!passed()) return; g.save(); g.shadowBlur = 0; g.translate(bh[0], bh[1]); g.rotate(A.P.wpn + A.P.lean); moonbow(g, S.P, 1, !!A.s.glow, 0, false); g.restore(); },
    bow(g, h, B, lean, C, ready) {
      if (passed()) return; const a = S.act, play = a && a.id === "pluck", P = S.P; g.save(); g.shadowBlur = 0; g.translate(h[0], h[1]); g.rotate(B.a + lean); moonbow(g, P, B.cant || 1, ready, max(0, B.pull), !play, play ? 10 * min(1, a.w * 1.5) : 0, play && S.a ? S.a.vib : 0); g.restore();
    },
    hold(g, C, A, fh, bh) { /* 小动作手边的东西；拨弦的那只手要盖在弦前面，再画一遍 */
      const c = S.act; if (S.sit > 0) quiver2(g, A, S.P, S.sit); if (!c || !S.a) return; if (c.id === "pluck" && c.w > 0.5) { const P = S.P, E = A.T(6, -40), l = Math.hypot(bh[0] - E[0], bh[1] - E[1]) || 1, u = [(bh[0] - E[0]) / l, (bh[1] - E[1]) / l]; g.save(); g.globalAlpha *= min(1, (c.w - 0.5) * 3); dot(g, P.line, bh[0], bh[1], 3.5); dot(g, C.skin, bh[0], bh[1], 2.8); g.restore(); }
      starHold(g, S.a, S.P); }
  }
});
