/* 皮肤「远航」（霍纳，2026-12-31）。代号 voyage，登记名 huona-voyage。骨架、动作、判定、拿法都不动，只换样子和特效。
   先得一眼看出是霍纳：脸、眼睛（STERN 眼皮）、眉毛、嘴、耳朵、往后梳的短红发、剃短的两鬓、脖子上的红巾，位置和形状都是他自己的（rig-looks.js 的 huona），别改轮廓、别放大眼睛、别把嘴画厚。
   加的：发梢晒浅了、被海风吹得翘起几撮；脸颊晒红一点；鼻梁上贴一小块旧布。旧军大衣改成船长服（深蓝底、白翻领，木头扣子一颗不少）；肩上的铁甲换成一截船头木；老师给的刻木用红绳挂在胸口；背上的旗换成桅杆和船帆，刻一道升一格。
   表情：平时抿着嘴不服气；刻痕越多眉毛越扬、眼睛睁得越开；满帆咧嘴一笑；出手眉头一压；挨打闭眼咬牙；倒下闭眼。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；船帆、桅杆在 voyage-ship.js，特效在 voyage-huona-fx.js。 */
import { addLooks, fill, line, dot, seg, shaded, skirt, strand, face, eye, SHADE } from "./rig-looks.js?v=1798874450";
import { shade, wisps, ear, HUONA_LOCKS as LOCKS } from "./hair.js?v=1798874450";
import { sabreHip } from "./classic.js?v=1798874450";
import { palOf, pic, glow, drawMast, drawSail } from "./voyage-ship.js?v=1798874450";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
let S = { P: palOf(null), an: 0, lift: 5, n: 5, lit: 0, down: false }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

/* ---------- 头发 ----------
   就是霍纳自己那份（hair.js 的 LOCKS.huona），发梢晒浅，沾着一点盐。存成一张图，中心在 (24, 96) */
const hairPic = (hair, part) => pic("hlock" + part + hair, 48, 46, 5, (g) => {
  g.translate(26, 96); const dk = shade(hair, "#120c1e", 0.34), hi = shade(hair, "#ffb06a", 0.62); if (part === "b") { fill(g, dk, LOCKS.back); return; }
  const G = g.createLinearGradient(9, -72, -9, -90); G.addColorStop(0, hair); G.addColorStop(0.5, shade(hair, "#f0a070", 0.1)); G.addColorStop(1, shade(hair, "#f7a765", 0.42)); g.fillStyle = G; g.fill(new Path2D(LOCKS.top));
  g.save(); g.clip(new Path2D(LOCKS.top)); fill(g, shade(hair, "#120c1e", 0.22), LOCKS.dark); fill(g, shade(hair, "#f7a765", 0.42), LOCKS.lite); for (const [x, y, r] of [[-17.8, -79, 3.4], [-16.2, -70.2, 3], [-12.4, -86.2, 3], [-1.6, -89.6, 3.2], [10.6, -88.6, 3.2], [16.6, -80.4, 3.2]]) { const q = g.createRadialGradient(x, y, 0, x, y, r * 1.5); q.addColorStop(0, hi); q.addColorStop(1, hi + "00"); g.fillStyle = q; g.fillRect(x - 6, y - 6, 12, 12); } g.restore(); /* 每一撮的尖儿都晒浅了 */
  wisps(g, dk, 1, LOCKS.lines); wisps(g, hi, 0.8, "M9 -83.4Q4.6 -84.6 0.4 -83.4M12.8 -78.2Q11 -79.4 8 -79.6M-6 -80.6Q-9.6 -80.2 -12.4 -78.6");
});
/* 被风吹翘起来的几撮：从发根往上翘，一直在抖 */
const TUFTS = [[-7.6, -85.4, "M3 1.6Q-1 -2.4 -8.6 -4.4Q-4.4 -0.4 -3.6 3Z", 0], [2.6, -87, "M4 2.4Q1.6 -3 -4.4 -7.4Q-3 -1.6 -3.6 2.4Z", 1.4], [-14, -74, "M2.4 -2.4Q-2.6 -4 -8 -2.6Q-3.4 -0.4 -1 2.6Z", 2.6], [12, -84.6, "M2.6 2.6Q3 -3 -0.6 -7Q-1.4 -2.4 -4 1Z", 3.8]];
const tufts = (g, hair, A) => { const c = shade(hair, "#f7a765", 0.36), dk = shade(hair, "#120c1e", 0.3); for (const [x, y, d, ph] of TUFTS) { g.save(); g.translate(x, y); g.rotate(sin(A.an * (3.4 + A.run * 7) + ph) * (0.1 + A.run * 0.12)); g.scale(0.88, 0.88); line(g, dk, 1, d); fill(g, c, d); g.restore(); } };

/* ---------- 脸 ----------
   眼睛、眉毛、嘴都在他平滑版那张的位置上 */
function visage(g, C, A, P) {
  const s = A.s, st = s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "plunge" || st === "skill", n = S.n, full = n >= 5 && !down && !ouch, bl = (S.an + 0.7) % 4.4, blink = !act && bl < 0.13, dk = shade(C.hair, "#120c1e", 0.34), ink = "#1b1830", x = 8.6, y = -66.6;
  g.save(); g.beginPath(); g.arc(2, -67, 11, 0, 7); g.clip(); const R = g.createRadialGradient(6.4, -62.4, 0, 6.4, -62.4, 5.6), sun = P.id === "a" ? "226,92,66" : "120,150,130"; R.addColorStop(0, `rgba(${sun},0.42)`); R.addColorStop(0.5, `rgba(${sun},0.24)`); R.addColorStop(1, `rgba(${sun},0)`); g.fillStyle = R; g.fillRect(-2, -70, 18, 16); g.restore(); /* 脸颊晒红了 */
  for (const [a, b] of [[4, -63.6], [5.8, -61.8], [3.2, -61.4]]) dot(g, shade(C.skin, "#8a4326", 0.45), a, b, 0.42); /* 几颗晒出来的雀斑 */
  const w = min(1, n / 5); if (down || ouch || blink || (s.eyes != null && s.eyes < 0.35)) line(g, ink, 1.5, ouch ? `M${x - 2.6} ${y - 1.4}L${x + 0.8} ${y + 0.2}L${x - 2} ${y + 1.6}` : `M${x - 2.6} ${y + 0.4}Q${x} ${y + 1.7} ${x + 2.2} ${y + 0.3}`);
  else { eye(g, { ...A, px: null }, { w: 1.8, h: 2.4, shine: 0.64, x, y, lid: act ? [0.42, 0, 0] : [0.5 + 0.12 * w, 0.06 + 0.4 * w, 0.4 * w] }); g.save(); g.globalAlpha *= 0.8; g.fillStyle = P.sea[0]; g.beginPath(); g.ellipse(x, y + 1.3, 0.85, 0.5, 0, 0, 7); g.fill(); g.restore(); } /* 眼睛里映着一点海 */
  const lift = act ? 0.3 : ouch ? 0.7 : down ? 0 : -1.5 * w, tip = act ? 0.7 : ouch ? -0.5 : down ? -0.2 : -0.9 * w; line(g, dk, 2, `M5 ${(-71.2 + lift).toFixed(2)}L12.2 ${(-70.2 + lift + tip).toFixed(2)}`); /* 眉毛：越往后越扬 */
  if (full) { fill(g, "#fffaf0", "M7.6 -60.5Q10 -59.4 12.3 -61.6Q11.6 -58.9 9.8 -58.7Q8.2 -58.9 7.6 -60.5Z"); line(g, "rgba(110,50,46,0.85)", 0.85, "M6.8 -61Q9.8 -59.4 12.7 -62M7.5 -60.4Q8.2 -58.7 9.8 -58.6Q11.6 -58.8 12.3 -61.4"); } /* 满帆：咧嘴一笑，露一点牙 */
  else line(g, "rgba(110,50,46,0.8)", 1.15, ouch ? "M7.4 -60.2L8.8 -61L10.2 -60L11.8 -60.8" : down ? "M8 -60.4L11.6 -60.4" : n >= 3 ? "M8 -60.5Q10 -60 12 -61.2" : "M8 -60.1Q9.8 -60.9 12 -60.3");
  g.save(); g.beginPath(); g.arc(2, -67, 11.15, 0, 7); g.clip(); g.translate(11.5, -63.2); g.rotate(-0.3); const c = P.id === "a" ? "#f0e2bf" : "#a9b8a6"; g.fillStyle = shade(C.skin, "#5a2a26", 0.4); g.fillRect(-1.9, -1, 5, 2.6); g.fillStyle = c; g.fillRect(-1.8, -1.2, 5, 2.3); g.strokeStyle = shade(c, "#5a3a20", 0.6); g.lineWidth = 0.4; g.beginPath(); g.moveTo(-0.9, -1); g.lineTo(-0.9, 0.9); g.moveTo(0.3, -1); g.lineTo(0.3, 0.9); g.stroke(); g.restore(); /* 鼻梁上贴着一小块旧布 */
}
/* 肩上那截船头木：一块弯木头，前头卷一个圈，跟他船上的船头是同一块料 */
const shoulderPic = (P) => pic("shoulder" + P.id, 32, 28, 5, (g) => {
  g.translate(15, 15); const d = "M-10 4.6Q-11.6 -7.4 -0.4 -9.8Q7.4 -9.6 9.4 -4Q10.4 2.4 4.6 5.6Q-2.4 8.4 -10 4.6Z"; if (P.rim) line(g, P.rim, 3.8, d); line(g, P.line, 2.6, d); fill(g, P.wood[0], d); g.save(); g.clip(new Path2D(d)); fill(g, P.wood[1], "M-9.4 -3Q-6 -9 1 -9.4Q6.6 -8.6 8.4 -4.6Q0 -7 -9.4 -3Z"); fill(g, P.wood[2], "M-10 4.6Q-2 7 9.8 0L9 9L-11 9Z"); line(g, P.wood[2], 1, "M-10 -0.4Q-3 -3.6 3 -3M-10 2.6Q-4 0.4 1.6 0.8"); g.restore();
  line(g, P.line, 3.8, "M9 1.4Q11.6 -4.4 7 -7Q2.6 -7.8 2.4 -3.8Q3.2 -0.8 6 -2.6"); line(g, P.wood[1], 2.1, "M9 1.4Q11.6 -4.4 7 -7Q2.6 -7.8 2.4 -3.8Q3.2 -0.8 6 -2.6"); for (const [x, y] of [[-7, 2.8], [-1.2, 4.6]]) { dot(g, P.line, x, y, 1.6); dot(g, P.iron[1], x, y, 1); }
});
/* 军刀：长短、弯度跟原来那把一样，刃上一道海蓝，护手换成船上的黄铜和木头，柄尾一截绳穗 */
function sabre(g, C, L, P) {
  g.shadowColor = P.sea[1]; fill(g, P.iron[2], `M2.4 21L2.5 ${L - 22}Q2.6 ${L - 9} 3.8 ${L}Q-1.8 ${L - 5} -2.8 ${L - 16}L-2.6 21Z`); g.shadowBlur = 0; fill(g, P.id === "a" ? "#cfe2ee" : "#a9d6c4", `M1 21L1.1 ${L - 20}Q1.4 ${L - 8} 3.8 ${L}Q-1.8 ${L - 5} -2.8 ${L - 16}L-2.6 21Z`); line(g, P.sea[0], 1.5, `M0.5 25L0.6 ${L - 20}Q0.9 ${L - 10} 2.6 ${L - 4}`); line(g, "#ffffff", 1, `M-2 24L-2.2 ${L - 17}Q-1.4 ${L - 6} 2.6 ${L - 1.8}`);
  line(g, P.wood[2], 4.4, "M0 9L0 19"); line(g, P.rope, 1.1, "M-2 11.4L2 12.8M-2 14L2 15.4M-2 16.6L2 18"); for (const [c, w] of [[P.line, 3.8], [P.lamp[0], 2.2]]) line(g, c, w, "M5.2 20.6L-5.4 20.6Q-8.8 13 -2.4 7.8"); dot(g, P.line, 0, 7.6, 3); dot(g, P.lamp[1], 0, 7.6, 2); line(g, P.red[0], 1.5, "M0 6L-1.6 1.6M0 6L1 1");
}

addLooks({
  "huona-voyage": { th: "voyage",
    leg: ["#cdc2ab", 5.8, "#2c2a31", "#6d5136"], arm: (C) => { const P = palOf(C); return { col: P.coat[0], w: 6.4, cuff: P.lapel[0], cool: P.coat[2] }; },
    back(g, C, A) {
      const P = palOf(C), a = A.s.voyage || null, st = A.s.st; S = { P, an: A.an, n: A.s.win ?? 5, lift: a ? a.sail : A.s.win ?? 5, lit: a ? max(a.light, a.lit * 0.8) : A.s.glow ? 0.8 : 0, down: st === "ko" || st === "dead" }; this.leg = P.id === "a" ? ["#cdc2ab", 5.8, "#2c2a31", "#6d5136"] : ["#5d6664", 5.8, "#15191b", "#33403c"];
      if (A.s.flag === "hand") { const o = A.T(-7, -34); g.save(); g.translate(o[0] + 7, o[1] + 34); sabreHip(g, C); g.restore(); } if (A.s.flag && A.s.flag !== "back") return; /* 桅杆在手里、插在地上的时候背上没有 */
      const p = A.T(-7, -24), q = A.T(-18.4, -104), k = (v) => [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v], t = Math.atan2(q[1] - p[1], q[0] - p[0]) - D * 1.06 + (A.back ? 0.16 : 0) - A.run * 0.05;
      drawMast(g, P, p, q, { an: A.an, run: A.run, lit: 0.3 + 0.7 * S.lit }); if (!S.down) /* 倒下以后帆收掉，不然会戳到地底下 */ drawSail(g, P, k(0.2), k(0.93), [cos(t), sin(t)], 32, S.lift, { an: A.an, run: A.run, lit: a ? a.light * 0.6 : 0 });
    },
    skirt(g, C, A) {
      const P = S.P; skirt(g, A, P.line, { len: 19.6, out: 4.2, x0: -11.8, x1: 12.8, shade: false }); const K = skirt(g, A, P.coat[0], { len: 18.4, out: 3.2, x0: -11, x1: 12, trim: [P.lapel[0], 2.3] }); K.fold(0.26, SHADE, 1.5, 0.2, 0.92);
      const q = [K.at(0.6, 0.2), K.at(0.45, 1), K.at(0.72, 1)]; g.fillStyle = P.red[0]; g.beginPath(); q.forEach((z, i) => (i ? g.lineTo(z[0], z[1]) : g.moveTo(z[0], z[1]))); g.closePath(); g.fill(); seg(g, P.lapel[0], 1.5, q[1], q[0]); seg(g, P.lapel[0], 1.5, q[0], q[2]); /* 前襟开着，露出红里子 */
      const h = K.at(0.2, 0.04), w = sin(A.an * 2.2) * 0.06; g.save(); g.translate(h[0], h[1]); g.rotate(w); for (const [c, z] of [[P.line, 3.8], [P.rope, 2.2]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.ellipse(0, 5.4, 3.4, 4.8, 0, 0, 7); g.stroke(); } line(g, P.wood[1], 0.8, "M-1.4 1.4L1.6 1M-3.6 4L-3.2 7M1.4 9.6L-1 10"); g.restore(); /* 腰后挂着一盘缆绳 */
    },
    torso(g) {
      const P = S.P, B = "M-11 -27L-9.6 -56L10.6 -56L12.2 -27Z"; line(g, P.line, 2, B); shaded(g, P.coat[0], B); fill(g, P.lapel[0], "M-1.8 -56L1.2 -56L4.8 -40L4.2 -36L-1.4 -45.4Z"); fill(g, P.lapel[0], "M7.4 -56L10.8 -56L11.2 -45.6L7.4 -37L6.6 -40Z"); line(g, P.lapel[2], 1, "M-1.4 -45.4L4.2 -36M7.4 -37L11.2 -45.6"); fill(g, "#e8eef4", "M1.2 -56L7.4 -56L6.6 -40L5.6 -38L4.8 -40Z"); line(g, P.sea[0], 1.3, "M2 -52.6L7.4 -52.6M2.8 -49L7.2 -49M3.6 -45.4L7 -45.4"); /* 白翻领，里头一件海魂衫 */
      for (const y of [-41.6, -37]) for (const x of [0.6 + (y + 41.6) * 0.1, 9.2]) { dot(g, P.wood[2], x, y - 0.6, 1.75); dot(g, P.bead, x, y - 0.8, 1.35); } dot(g, P.wood[2], 0.2, -48.2, 1.7); dot(g, P.bead, 0.2, -48.4, 1.3); dot(g, P.wood[2], 9.6, -50, 1.7); dot(g, P.bead, 9.6, -50.2, 1.3); /* 木头扣子六颗，一颗不少 */
      fill(g, "#33261f", "M-11.6 -35.4h24v5h-24z"); fill(g, P.lamp[0], "M2.6 -36.2h6.8v6.6h-6.8z"); fill(g, "#33261f", "M4.4 -34.4h3.2v3h-3.2z");
    },
    head(g, C, A) {
      const P = S.P, H = (p) => g.drawImage(hairPic(C.hair, p), -26, -96, 48, 46); H("b"); face(g, C); fill(g, shade(C.hair, C.skin, 0.26), "M-9.6 -72.6Q-11 -64 -7.6 -58L-4.8 -59.4Q-5.6 -62.4 -4.8 -65L-1.4 -64.6L0.6 -62.4L1.6 -73.4Z"); ear(g, C.skin); visage(g, C, A, P); tufts(g, C.hair, A); H("t");
    },
    over(g, C, A) {
      const P = S.P; fill(g, P.coat[2], "M-9.4 -58.8Q-10.4 -54 -8 -50.8L2 -52.8L0.6 -57.6Z"); fill(g, P.red[0], "M-6.4 -59.4Q2 -54.4 11.6 -58.4L11.2 -53.8Q3 -50.8 -5.4 -54.4Z"); line(g, P.red[1], 1, "M-5 -57.6Q3 -53.6 11 -56.8"); fill(g, P.red[2], "M8.4 -54.8L12.6 -49.6L9.6 -50.6L8 -47.4L6.6 -53.8Z"); /* 红巾还系着，打了个水手结 */
      const w = sin(A.an * 2.4 + 0.6) * 0.09 + (A.P.cloak - D) * 0.25; g.save(); g.translate(5.6, -51.4); line(g, P.red[1], 1.1, "M-1.8 -2L0.2 2.6L2 -2.2"); g.rotate(w - A.P.lean * 0.5); g.translate(0.2, 2.4); fill(g, P.line, "M-3.6 -0.6L3.5 -1L4 10.6L-3.2 11Z"); fill(g, "#d9ae74", "M-2.6 0.4L2.6 0.1L3 9.6L-2.2 9.9Z"); line(g, "#7a4a26", 1.15, "M-1.6 2L1.4 1.8M-1.5 4L1.5 3.8M-1.4 6L1.7 5.8M-1.3 8L1.8 7.8"); dot(g, P.red[0], 0, 0.2, 0.9); g.restore(); /* 刻木当护身符，挂在胸口 */
    },
    weapon(g, C, tip, pose) {
      const P = S.P; if (pose && pose.pole) { g.shadowBlur = 0; const a = pose.pole, n = max(S.lift, S.n >= 5 ? 5 : 0); drawMast(g, P, [0, -20], [0, 90], { an: S.an, run: 0.8, lit: 0.3 + 0.7 * S.lit, side: 1 }); drawSail(g, P, [0, 42], [0, 86], [cos(a), sin(a)], 32, n, { an: S.an, run: 0.8, lit: S.lit * 0.5 }); return; } sabre(g, C, tip, P);
    },
    cap(g) { g.drawImage(shoulderPic(S.P), -13.8, -10.9, 27.6, 24.2); if (S.lit > 0.4) glow(g, S.P.lamp[0], 0, 0, 13, 0.14 * S.lit); } }
});
