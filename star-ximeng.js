/* 皮肤「追星」（西蒙，2026-12-31）。代号 star，登记名 ximeng-star。骨架、动作、判定都不动，只换样子、拿法和特效。
   把夜空穿在身上的弓箭手：深蓝长发散在身后，越到发梢越像星空，耳后别一枚月牙；眼睛里有一点四角的星芒，眼底下点着一串小星座；月白长衣滚金边，披风是一整片夜空；弓是一弯月牙，弦是一线星光。
   头发和脸都是重画的（HAIR、visage），没用 hair.js 里西蒙原来那份（那边剧情还要用）。
   记仇的时候，身上的星、发梢、亮边、弓弦、眼睛里的星全换成红的（palOf 的第二个数），衣服颜色不变。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 star-ximeng-fx.js，拿法在 holds.js 的 "ximeng-star"。 */
import { addLooks, fill, line, dot, shaded, cloth, skirt, SHADE } from "./rig-looks.js?v=1798695389";
import { wisps, shade } from "./hair.js?v=1798695389";
import { palOf, skyPic, spike, star, glow, pic } from "./star-ximeng-fx.js?v=1798695389";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v));
let S = { P: palOf(null), an: 0, ready: false, red: false, lie: 0 }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
/* 画在身上的小星：直接画尖，不带光晕 */
const tw = (g, P, x, y, r, i = 0) => { spike(g, x, y, r * (1 + 0.22 * sin(S.an * 3.4 + i * 1.9))); g.fillStyle = P.star[0]; g.fill(); spike(g, x, y, r * 0.55); g.fillStyle = P.star[1]; g.fill(); };
/* 一片会飘的星空：长发、披风都是它。kind 用哪张图 */
function night(g, A, P, p, a, len, w0, w1, o, kind, rim) {
  const nx = -sin(a) * w0 / 2, ny = cos(a) * w0 / 2, q = 1.34, img = skyPic(P, kind, 40, 60); cloth(g, A, P.line, [p[0] + nx * q * 1.16, p[1] + ny * q * 1.16], [p[0] - nx * q * 1.16, p[1] - ny * q * 1.16], a, len + 2.2, w1 + 4.6, o); cloth(g, A, rim || P.rim, [p[0] + nx * q, p[1] + ny * q], [p[0] - nx * q, p[1] - ny * q], a, len + 1.1, w1 + 2.4, o);
  cloth(g, A, P.hair[0], [p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], a, len, w1, { ...o, rag: (c, w, l) => c.drawImage(img, -w * 1.7, -4, w * 3.4, l + 13) });
}

/* ---------- 头发 ----------
   长发散在身后（back 里三大片会飘的），头上往后拢，额前斜着落下一大绺，头顶翘着一撮像彗星拖着尾巴（comet）；耳前一长绺垂到胸口（chin） */
const HAIR = {
  back: "M4 -84Q-9 -88 -15 -78Q-18.6 -68 -16 -58Q-14 -50 -8 -48Q-2 -50 0 -58L4 -76Z",
  top: "M14.4 -78.4Q11.6 -87.6 1.6 -88.2Q-9.4 -88.4 -14.2 -80Q-17 -74.6 -16 -67.6Q-15.8 -62 -18 -56.6Q-12.4 -58 -10 -62.4Q-9.4 -58.4 -10.6 -54Q-6 -57.4 -4.8 -63.4Q-4 -69.4 -1.4 -73Q-0.6 -69.6 1.2 -66.6Q2 -72.2 4.6 -76.4Q5.6 -74.4 7.6 -73.4Q8.4 -75.8 10.6 -77.8Q12.6 -73.4 16 -68Q17.6 -72.8 14.4 -78.4Z",
  dark: "M-14.2 -80Q-8.6 -82.6 -4 -79Q-9.2 -75.8 -9.4 -69Q-9.6 -63 -10.6 -54Q-9.4 -58.4 -10 -62.4Q-12.4 -58 -18 -56.6Q-15.8 -62 -16 -67.6Q-17 -74.6 -14.2 -80ZM-1.4 -73Q1 -77 5 -78.4Q2.4 -73 1.2 -66.6Q-0.6 -69.6 -1.4 -73ZM10.6 -77.8Q12.6 -77.4 14 -75.2Q15.4 -72 16 -68Q12.6 -73.4 10.6 -77.8Z",
  lite: "M11 -83.4Q5 -87.4 -3.4 -85.6Q3.4 -84.4 7 -80Q6.8 -78.4 7.4 -76Q8.8 -79 10.8 -80Q10.2 -81.6 11 -83.4Z",
  lines: "M-2.4 -82.4Q-8 -79 -8.6 -70M4.4 -82.6Q0.4 -79.4 -0.8 -74.4M8 -83Q7.4 -80 5.4 -76.4M-9.4 -84.4Q-13 -80.6 -13.4 -74",
  comet: "M3 -86.6Q0.2 -93.4 -8.4 -95.4Q-13 -96.2 -17.4 -93.6Q-10.6 -93.8 -6.4 -91Q-3.4 -89 -2.4 -86.2Z",
  lock: "M-4.4 -71Q-8 -66 -8 -59.4Q-8 -54 -7 -49.6Q-6.2 -43.6 -8.8 -37Q-3 -41 -2.6 -48.8Q-3 -55 -3.6 -60Q-4 -66 -2.8 -70.4Z",
  lockEnd: "M-7.6 -53.4Q-5.4 -54.8 -2.9 -53.4Q-2.6 -51 -2.6 -48.8Q-3 -41 -8.8 -37Q-6.2 -43.6 -7 -49.6Q-7.4 -51.4 -7.6 -53.4Z",
};
/* ---------- 脸 ----------
   脸形比原来长一点、下巴收尖；眼睛狭一些，瞳仁从深蓝到冰蓝，里头一点四角的星芒；眼底下四颗小星连成一串；嘴只有淡淡一小道。
   表情：平时会眨眼；拉弓时眉毛压下来、眼睛眯住盯着前面；记仇时眉头皱着、眼里的星是红的；挨打闭紧；大招好了眼睛亮起来、嘴角带一点笑；倒下合上 */
const EYE = {
  white: "M-3.7 0.5Q-2.8 -3.1 0.5 -3.5Q3.4 -3.3 4 -0.6Q3.4 2.2 0.7 2.6Q-2.3 2.6 -3.7 0.5Z",
  lash: "M4.6 -0.8Q3.7 -4.2 0.4 -4.6Q-2.9 -4.2 -4.1 -0.9L-6.2 -1.7Q-5.4 0.5 -3.8 0.9Q-2.7 -2.2 0.4 -2.8Q3.1 -2.8 4.6 -0.8Z",
  shut: "M4 0.6Q0.4 3 -3.6 1L-5.6 0.4Q-4.8 2 -3.6 2.4Q0.6 4.2 4 0.6Z", tight: "M4.2 -3.2L-4.4 0.2L4 2.4Q0.6 0.4 -1.2 0Q1.2 -0.8 4.2 -3.2Z",
};
const DIP = [[1.4, -64.4], [2.9, -61.8], [5.6, -61], [7.8, -62]];
function visage(g, C, A, P) {
  const s = A.s, st = s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", aim = st === "aim", act = st === "attack" || st === "skill" || aim || st === "plunge", hot = !!s.glow && !down && !ouch, mad = S.red && !down, bl = (S.an + 0.7) % 4.1, blink = !act && bl < 0.13;
  const open = down || blink ? 0 : s.eyes != null ? s.eyes : 1, x = 8.7, y = -66.2, warmTo = shade(C.skin, "#6a3428", 0.2);
  fill(g, C.skin, "M-8 -73Q-9 -61.6 -2.4 -57.8Q2.8 -54.6 7 -54.7Q10.2 -55.2 11.6 -58.6Q12.2 -60.2 12.5 -61.8Q13.9 -62.7 13.5 -63.9Q12.9 -65.6 12.9 -67.4Q13.1 -70.6 12.3 -73Q9.6 -79 2 -79Q-6 -79 -8 -73Z"); fill(g, warmTo, "M-8 -66Q-6.6 -60 -2.4 -57.8Q2.8 -54.6 7 -54.7Q2.2 -57.4 -0.6 -61.2Q-3 -64.6 -8 -66Z"); fill(g, shade(C.skin, "#2f3f86", 0.24), "M-6 -74Q3 -71 13 -73.6L12.6 -77Q6 -80 -4 -78Z"); /* 刘海落在额头上的影子 */
  /* 眼底下那串星：四颗，连着线 */
  g.strokeStyle = P.dots; g.lineWidth = 0.55; g.globalAlpha *= 0.8; g.beginPath(); DIP.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.globalAlpha /= 0.8; DIP.forEach((p, i) => { spike(g, p[0], p[1], i === 1 ? 2.1 : 1.35, 4, 0.4); g.fillStyle = P.dots; g.fill(); if (i === 1 || S.red) dot(g, "#ffffff", p[0], p[1], 0.4); });
  g.save(); g.translate(x, y);
  if (ouch) fill(g, P.line, EYE.tight); else if (open < 0.35) fill(g, P.line, EYE.shut);
  else {
    const k = aim ? 0.72 : act ? 0.8 : min(1, open); if (hot || mad || aim) glow(g, P.iris[2], 1, 0, 9, 0.5); g.save(); g.scale(1, k); fill(g, "#f7f9ff", EYE.white);
    const e = (c, a, b, u, v) => { g.fillStyle = c; g.beginPath(); g.ellipse(a, b, u, v, 0, 0, 7); g.fill(); }; e(P.iris[0], 1.1, -0.3, 2.3, 2.9); e(P.iris[1], 1.15, 0.7, 1.85, 1.8); e(P.iris[2], 1.2, 1.5, 1.2, 0.8); e(P.line, 1.1, -0.4, 0.8, 1.1);
    g.restore(); spike(g, 1.5, -0.8 * k, (hot || aim ? 2.7 : 2.1) * (1 + 0.12 * sin(S.an * 4)), 4, 0.3); g.fillStyle = "#ffffff"; g.fill(); dot(g, "#ffffff", 0, 1.2 * k, 0.42); g.save(); g.scale(1, k); fill(g, P.line, EYE.lash); g.restore();
  }
  g.restore();
  wisps(g, P.brow, 1.15, act || mad ? "M4.4 -72.4Q8.4 -72.2 12.6 -69" : ouch || down ? "M4.8 -70Q8.4 -72.4 12.4 -72.2" : hot ? "M4.6 -71.6Q8.6 -73.8 12.7 -70.8" : "M4.6 -71.4Q8.4 -73.2 12.6 -70.4");
  wisps(g, shade(C.skin, "#6a3428", 0.42), 0.6, "M12.9 -63.1Q12.5 -62.4 11.8 -62.6");
  /* 嘴：就一小道，颜色比皮肤深一点，别描边、别画厚（站长笑过香肠嘴） */
  const lip = shade(C.skin, "#8a3a3a", 0.55); if (ouch) fill(g, lip, "M9.6 -58.9Q10.3 -59.8 11 -59.1Q11.2 -58 10.3 -57.8Q9.5 -57.9 9.6 -58.9Z"); else wisps(g, lip, 0.7, hot && !act ? "M8.7 -59.6Q10 -57.9 11.6 -59.4" : act || mad ? "M9 -58.8Q10.2 -59.2 11.4 -58.9" : down ? "M9.1 -58.6Q10.2 -58.9 11.3 -58.6" : "M9 -59.1Q10.2 -58.3 11.5 -59");
}
/* 披肩：一小片夜空，绣着一把弓形的星座，存成一张图（中心在 18, 63） */
const CAPE = "M-13.6 -43Q-14.6 -57 -3.6 -57.6Q3 -56.2 10.4 -56.8Q14.4 -54.6 14.2 -46.6L8.8 -45.4L5.4 -40.6L0 -44.6L-6 -39.4L-9.4 -43.6Z", CLIP = new Path2D(CAPE);
const capePic = (P) => pic("mantle" + P.id, 36, 28, 5, (g) => {
  g.translate(18, 63); g.lineJoin = "round"; line(g, P.line, 2.8, CAPE); fill(g, P.cape[0], CAPE); g.save(); g.clip(CLIP); g.drawImage(skyPic(P, "cape", 40, 60), -20, -62, 40, 34); fill(g, SHADE, "M-13.6 -43Q-14.6 -57 -3.6 -57.6Q-7 -52 -6.6 -39.4L-9.4 -43.6Z"); const L = [[-9, -47], [-5.4, -52], [0.6, -51], [4, -46.8], [9.6, -49.4]]; g.strokeStyle = P.tail[1]; g.lineWidth = 0.8; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); L.forEach((p, i) => { spike(g, p[0], p[1], i % 2 ? 2.7 : 2); g.fillStyle = P.star[1]; g.fill(); }); g.restore();
  line(g, P.gold[0], 1.7, "M-13.6 -43L-9.4 -43.6L-6 -39.4L0 -44.6L5.4 -40.6L8.8 -45.4L14.2 -46.6"); fill(g, P.coat[2], "M-6 -58.6Q2 -53.6 12 -57.4L11 -52.6Q2.4 -50 -4.6 -54Z"); fill(g, P.coat[0], "M-5 -58.6Q2.4 -54.4 11.8 -57.4L11.2 -54Q2.6 -51.6 -4 -55.4Z"); /* 立领 */
  g.fillStyle = P.gold[2]; g.beginPath(); g.arc(6.8, -51.4, 3.9, 0, 7); g.fill(); g.fillStyle = P.cape[2]; g.beginPath(); g.arc(6.8, -51.4, 3.1, 0, 7); g.fill(); fill(g, P.gold[0], "M8.6 -53.8A3 3 0 1 0 8.6 -49A2.6 2.6 0 0 1 8.6 -53.8Z"); spike(g, 8.4, -51.4, 1.7); g.fillStyle = P.star[1]; g.fill(); /* 月牙扣子 */
});

addLooks({
  "ximeng-star": { under: true, th: "star",
    leg: ["#dde3f8", 5.8, "#2c3f92", "#f3c75f"], arm: (C) => { const P = palOf(C); return { col: P.coat[0], w: 6.2, fore: P.leg[1], cuff: P.gold[0], cool: "#5a6cae" }; },
    back(g, C, A) {
      const a = A.s.star || null, red = !!a && a.red > 0, P = palOf(C, red); S = { P, an: A.an, ready: !!A.s.glow, red, lie: a && a.bed && a.bed.end == null ? min(1, a.bed.t * 2.2) : 0 }; this.leg = [P.leg[0], 5.8, P.leg[1], P.gold[0]];
      const lie = S.lie, to = (v, d) => v + (d - v) * lie, w = A.P.cloak + A.P.lean * 0.5; /* 披风：一整片夜空，金边 */ night(g, A, P, A.T(-3, -54), to(w - 0.04, D - 0.04), 46, 13, 25, { wave: 0.08, hem: "leaf", n: 3, folds: null }, "cape", P.gold[0]);
      /* 长发：三大片，跑起来往后飘 */
      const h = A.P.hairA, q = A.H(-8.6 + 3 * lie, -74), up = (v, d) => v + (D * 3 + d - v) * lie, o = { curl: -0.36 + 0.36 * lie, wave: 0.19 - 0.12 * lie, hem: "leaf", n: 2 };
      night(g, A, P, q, up(h + 0.5, -0.3), 37, 9, 10, { ...o, ph: 2.6 }, "hair"); night(g, A, P, A.H(-9, -66), up(h - 0.34, 0.26), 45, 11, 12, { ...o, ph: 0.4 }, "hair"); night(g, A, P, A.H(-9.6, -71), up(h + 0.08, 0), 55, 13, 15, { ...o, ph: 1.5 }, "hair");
      if (!lie) for (let i = 0; i < 3; i++) { const u = (A.an * 0.5 + i / 3) % 1, b = h + 0.1 + (i - 1) * 0.42, d = 40 + 22 * u; star(g, P, q[0] + cos(b) * d, q[1] + sin(b) * d + 5 * sin(A.an * 2 + i), 5 * sin(PI * u), sin(PI * u), u * 2); } /* 发梢掉下来的几点星 */
    },
    /* 长衣只到大腿，前面开衩，靴子和裤腿都露着（跟他原来的短衣一样利落，不是裙子）；后面垂两片燕尾 */
    skirt(g, C, A) { const P = S.P; skirt(g, A, P.line, { len: 12.4, out: 3.6, x0: -10.4, x1: 11.2, shade: false }); const K = skirt(g, A, P.coat[0], { len: 11, out: 2.8, x0: -10, x1: 11, trim: [P.gold[0], 1.6], folds: [0.24], slit: [0.62, 0.8] }); K.fold(0.84, P.coat[2], 1.1, 0.15, 0.9); const p = [[0.16, 0.34], [0.3, 0.6], [0.46, 0.4]].map(([t, k]) => K.at(t, k)); g.strokeStyle = P.dots; g.lineWidth = 0.7; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); p.forEach((q, i) => { spike(g, q[0], q[1], i === 1 ? 2.3 : 1.7); g.fillStyle = P.dots; g.fill(); }); },
    torso(g, C) { const P = S.P, G = P.gold; shaded(g, P.coat[0], "M-10 -27.6Q-8 -38 -9 -56L10 -56Q9.4 -38 11.2 -27.6Z"); fill(g, P.cape[0], "M2 -56.4L9.8 -56.4L7 -45Z"); line(g, G[0], 1.4, "M1.6 -56L7 -44.4L6.8 -37M9.9 -55L7 -44.4"); line(g, P.coat[2], 1, "M-3 -52L-1.6 -39"); fill(g, P.leg[1], "M-10.2 -37.8h21.8v6.4h-21.8z"); line(g, G[0], 1, "M-10 -37.4h21.2M-10 -31.8h21.4"); dot(g, G[2], 5.4, -34.6, 4.1); dot(g, G[0], 5.4, -34.8, 3.4); dot(g, P.cape[2], 5.4, -34.8, 2.4); fill(g, G[1], "M6.8 -36.6A2.2 2.2 0 1 0 6.8 -33A1.9 1.9 0 0 1 6.8 -36.6Z"); },
    head(g, C, A) {
      const P = S.P; line(g, P.line, 2.2, HAIR.back); fill(g, P.hair[2], HAIR.back); visage(g, C, A, P);
      line(g, P.line, 3.8, HAIR.comet); line(g, P.rim, 2, HAIR.comet); line(g, P.line, 3.8, HAIR.top); line(g, P.rim, 2, HAIR.top); fill(g, P.hair[1], HAIR.comet); fill(g, P.hair[0], HAIR.top); fill(g, P.hair[2], HAIR.dark); fill(g, P.hair[1], HAIR.lite); wisps(g, P.rim, 0.8, HAIR.lines);
      tw(g, P, 12.6, -78.4, 1.8, 1); tw(g, P, -16.8, -93.8, 3.4, 2); tw(g, P, -13.6, -64.6, 1.7, 3); tw(g, P, 1.4, -84, 1.5, 4);
      g.fillStyle = C.skin; g.beginPath(); g.ellipse(-1.6, -65.4, 2.4, 3.1, -0.15, 0, 7); g.fill(); line(g, shade(C.skin, "#6a3428", 0.4), 0.8, "M-2.6 -66.8Q-0.6 -67 -1.4 -64"); g.strokeStyle = P.gold[0]; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-1.8, -62.4); g.lineTo(-1.6, -59); g.stroke(); tw(g, P, -1.6, -57.4, 2.3, 5); /* 耳坠 */
      /* 月牙别针 */ g.save(); g.translate(-6.4, -73.4); g.rotate(-0.5); if (S.ready) glow(g, P.star[0], 0, 0, 13, 0.6 + 0.16 * sin(S.an * 5)); fill(g, P.gold[2], "M3.4 -5.8A6 6 0 1 0 3.4 5.8A5.2 5.2 0 0 1 3.4 -5.8Z"); fill(g, P.gold[0], "M2.4 -4.8A5 5 0 1 0 2.4 4.8A4.7 4.7 0 0 1 2.4 -4.8Z"); wisps(g, P.gold[1], 0.8, "M-1 -4Q-4.4 0 -1.2 4"); g.restore(); tw(g, P, -4.4, -73.6, 3, 6);
    },
    chin(g, C, A) { const P = S.P, k = clamp(-0.14 * A.run + 0.03 * sin(S.an * 2.2) - A.P.lean * 0.6, -0.42, 0.42); g.save(); g.translate(-3.6, -69); g.rotate(k); g.translate(3.6, 69); line(g, P.line, 3.2, HAIR.lock); line(g, P.rim, 1.7, HAIR.lock); fill(g, P.hair[0], HAIR.lock); fill(g, P.sky[1], HAIR.lockEnd); wisps(g, P.sky[2], 1.5, "M-4.6 -50.4Q-4.4 -44.4 -7 -39.6"); wisps(g, P.hair[1], 1, "M-4.6 -67.4Q-6.2 -61 -5 -54.6"); tw(g, P, -4.9, -50, 1.8, 7); tw(g, P, -5.2, -44.4, 1.4, 8); g.restore(); },
    over(g) { g.drawImage(capePic(S.P), -18, -63, 36, 28); },
    /* 月牙弓：长短、弓弦的位置跟原来那把一样 */
    bow(g, h, B, lean, C, ready) {
      const P = S.P, G = P.gold, a = B.a + lean, cv = B.cant || 1, pull = max(0, B.pull); g.save(); g.shadowBlur = 0; g.translate(h[0], h[1]); g.rotate(a); if (ready) glow(g, P.star[0], -2, 0, 32, 0.5 + 0.12 * sin(S.an * 5)); g.scale(1, cv);
      const M = "M-9 -31Q9 -20 9 0Q9 20 -9 31Q1.6 18 1.6 0Q1.6 -18 -9 -31Z"; line(g, P.line, 4, M); line(g, P.rim, 1.8, M); fill(g, G[0], M); fill(g, G[1], "M-6.6 -28.2Q7 -18 7 0Q7 9 3.4 17Q5 8 4.6 0Q4.4 -16 -6.6 -28.2Z"); fill(g, G[2], "M-9 31Q-1 23.6 1.6 11Q4.4 13 5.2 15Q1 25 -9 31Z");
      g.fillStyle = P.cape[0]; g.fillRect(1, -5, 8, 10); g.fillStyle = G[0]; g.fillRect(1, -5.6, 8, 1.4); g.fillRect(1, 4.2, 8, 1.4);
      const k = [-8 - pull, 0]; for (const [c, w, o] of [[P.tail[0], 3, 0.5], ["#ffffff", 1.2, 0.95]]) { g.strokeStyle = S.red && w < 2 ? P.star[1] : c; g.globalAlpha *= o; g.lineWidth = w; g.beginPath(); g.moveTo(-8.6, -30); g.lineTo(...k); g.lineTo(-8.6, 30); g.stroke(); g.globalAlpha /= o; }
      g.scale(1, 1 / cv); star(g, P, -9, -31 * cv, ready ? 7 : 5.4, 1, S.an, false); star(g, P, -9, 31 * cv, ready ? 7 : 5.4, 1, -S.an, false);
      if (pull > 0) { const q = min(1, pull / 13); g.strokeStyle = P.line; g.lineWidth = 3.6; g.beginPath(); g.moveTo(...k); g.lineTo(16, 0); g.stroke(); g.strokeStyle = P.tail[1]; g.lineWidth = 1.8; g.stroke(); star(g, P, 18, 0, 6 + 8 * q, 1, S.an * 6, q > 0.9); } g.restore();
    } }
});
