/* 皮肤「纸鸢」（贝克，2027-01-02）。代号 kite，登记名 beike-kite。骨架、动作、判定都不动，只换样子、拿法和特效。
   先得一眼看出是贝克：脸、眼睛、眉毛、嘴、那头麦秆色的短发（hair.js 的 BEIKE_LOCKS）、灯火色的围巾、胸口的桥和灯都是他自己的，别改轮廓、别放大眼睛、别画厚嘴唇。
   加的：发梢晒得发亮、别着一根燕子羽毛；眼底映一点天光；颧骨上风吹红了一块，还蹭着两道画风筝的颜料。
   换掉的：一身纸和布做的短打，肩上搭一片燕子翅膀似的披肩，衣服后面剪成两条燕尾；围巾尾巴上打着风筝的纸结；粮袋换成线轴；长枪换成长竹竿，竿头牵一只燕子风筝（画法在 kite-beike-fx.js）。
   表情都收着：平时眨眼；出手压眉眯眼；大招好了嘴角往上一点；大招里眼睛发亮；挨打咬牙闭眼；倒下闭眼。小动作的 mood 在 kite-beike-moves.js。
   画法、坐标跟 rig-looks.js 一样。 */
import { addLooks, fill, line, dot, shaded, cloth, seg, skirt, face, SHADE } from "./rig-looks.js?v=1798874450";
import { wisps, shade, ear, BEIKE_LOCKS as LOCKS } from "./hair.js?v=1798874450";
import { bridgeMark, spearLen } from "./beike-spear.js?v=1798874450";
import { palOf, glow, pic, noteTip, swallow, tail } from "./kite-beike-fx.js?v=1798874450"; import { kiteHold, spool } from "./kite-beike-moves.js?v=1798874450";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v));
let S = { P: palOf(null), an: 0, ready: false, ult: false, a: null, down: false, sit: 0 }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

/* ---------- 头发 ---------- 就是贝克自己的发型，晒得发亮。存成图，中心在 (22, 96) */
const hairPic = (P, part) => pic("khair" + part + P.id, 46, 48, 5, (g) => {
  g.translate(23, 97); g.lineJoin = "round"; if (part === "r") { for (const q of [LOCKS.back, LOCKS.top]) line(g, P.line, 3.4, q); for (const q of [LOCKS.back, LOCKS.top]) line(g, P.rim, 1.4, q); return; } /* r：外面一圈亮边，垫在脸底下 */
  const H = P.hair, d = part === "b" ? LOCKS.back : LOCKS.top; if (part === "b") { fill(g, H[2], d); return; }
  const G = g.createLinearGradient(-15, -64, 9, -90); G.addColorStop(0, shade(H[0], H[2], 0.45)); G.addColorStop(0.45, H[0]); G.addColorStop(1, shade(H[0], H[1], 0.62)); g.fillStyle = G; g.fill(new Path2D(d)); g.save(); g.clip(new Path2D(d)); g.globalAlpha = 0.34; fill(g, H[2], LOCKS.dark); g.globalAlpha = 0.72; fill(g, H[1], LOCKS.lite); g.globalAlpha = 1; wisps(g, H[2], 1, LOCKS.lines); line(g, H[1], 1, "M13.2 -72.2Q14.2 -75.6 13.4 -78M5.6 -70.8Q6.4 -72.8 8 -74.6M-1.6 -70.4Q0 -73 1.6 -74.6M6.2 -88.6Q4.6 -87.4 4 -85.6"); g.restore();
});
/* ---------- 脸 ----------
   脸、眼睛、眉毛、嘴的位置和粗细都跟平滑版那张一样（rig-looks.js 的 beike，CALM 眼皮） */
function visage(g, C, A, P) {
  const s = A.s, st = s.st, down = S.down, ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "skill" || st === "plunge", bl = (S.an + 1.7) % 4.3, calm = S.a && st === "idle", mood = calm ? S.a.mood : null, happy = (S.ready || S.ult) && !act && !ouch && !down, blink = !act && mood !== "wow" && mood !== "hush" && bl < 0.13;
  const open = down || ouch || blink || mood === "rest" ? 0 : s.eyes != null ? s.eyes : 1, x = 8.6 + (calm ? S.a.look * 0.8 : 0), y = -65.9 + (calm ? S.a.lookY * 0.7 : 0), ink = "#1b1830", brow = shade(P.hair[2], "#120c1e", 0.3);
  g.save(); g.beginPath(); g.arc(2, -67, 11, 0, 7); g.clip(); fill(g, shade(C.skin, "#8a4a3a", 0.2), "M-10 -73Q2 -69.4 14 -72.4L14 -82L-10 -82Z"); g.fillStyle = "rgba(232,104,78,0.34)"; g.beginPath(); g.ellipse(5.4, -61.8, 3.3, 1.9, -0.1, 0, 7); g.fill(); g.restore(); /* 刘海的影子、风吹红的脸 */
  line(g, P.red[0], 1.5, "M1.6 -63.8L4.6 -62.9"); line(g, P.jade[0], 1.5, "M1.2 -61.3L4 -60.4"); /* 画风筝蹭上的颜料 */
  if (open < 0.35) line(g, ink, 1.4, ouch ? `M${x - 2.6} ${y - 0.8}L${x + 0.5} ${y + 0.5}L${x - 2.1} ${y + 1.6}` : mood === "rest" ? `M${x - 2.4} ${y + 0.9}Q${x} ${y - 1.3} ${x + 2.3} ${y + 0.8}` : `M${x - 2.4} ${y + 0.4}Q${x} ${y + 1.7} ${x + 2.3} ${y + 0.3}`);
  else {
    const big = mood === "wow" || mood === "hush", w = 1.85, h = 2.45 * min(1, open), b = act || mood === "focus" ? 0.36 : big ? 0.88 : 0.62, f = act || mood === "focus" ? 0.2 : big ? 0.86 : 0.64, ab = Math.asin(b), af = Math.asin(f), p = [x - w * cos(ab), y - h * b], q = [x + w * cos(af), y - h * f], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - (act ? 0.1 : 0.55)];
    g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, -af, PI + ab); g.quadraticCurveTo(m[0], m[1], q[0], q[1]); g.fillStyle = ink; g.fill(); g.clip(); g.fillStyle = S.ult ? P.gold[0] : P.id === "a" ? "#4f9fb0" : P.red[0]; g.beginPath(); g.ellipse(x + 0.1, y + h * 0.62, w * 0.72, h * (S.ult ? 0.46 : 0.36), 0, 0, 7); g.fill(); g.restore(); dot(g, "#ffffff", x + 0.6, y - 0.3, S.ult || happy ? 0.82 : 0.66);
    g.strokeStyle = ink; g.lineWidth = 1.05; g.beginPath(); g.moveTo(p[0] - 0.5, p[1] + 0.1); g.quadraticCurveTo(m[0], m[1], q[0] + 0.4, q[1] + 0.15); g.stroke();
  }
  const by = mood === "wow" || mood === "hush" ? -1.1 : mood === "focus" ? 0.7 : mood === "smile" ? -0.5 : ouch ? 0.3 : act ? 0.75 : down ? 0.2 : happy ? -0.35 : 0, bt = mood === "wow" || mood === "hush" ? -0.3 : ouch ? -0.8 : act || mood === "focus" ? 0.55 : 0; line(g, brow, 1.9, `M5.2 ${-71.2 + by - bt}L12 ${-70.4 + by + bt}`);
  const lip = "rgba(120,52,46,0.8)"; if (mood === "blow") { dot(g, "#5a2620", 11.4, -59.6, 1); return; } if (mood === "wow") { g.fillStyle = "#5a2620"; g.beginPath(); g.ellipse(10.2, -59.4, 1, 1.25, 0, 0, 7); g.fill(); return; }
  line(g, lip, 1.2, ouch ? "M7.9 -59.3Q9.6 -60.5 11.6 -59.7" : mood === "smile" || mood === "rest" ? "M7.4 -60.5Q9.8 -58.5 12 -60.9" : mood === "hush" ? "M8.4 -60L11.2 -60.1" : act ? "M7.9 -59.7Q9.8 -60.3 11.7 -59.9" : happy ? "M7.5 -60.3Q9.8 -58.9 12 -60.7" : mood === "focus" ? "M8 -59.8Q9.6 -60.2 11.2 -59.6" : "M7.6 -60Q9.6 -59.4 11.8 -60.2");
}

/* 披肩：一片收着的燕子翅膀，三层羽毛。存成图，中心在 (20, 64) */
const SHAWL = "M-14.4 -42Q-17.6 -52 -10.6 -58.6Q0 -54.4 11 -58Q15.8 -54 15.4 -46.6L10.6 -44.8L6.4 -40.6L1.2 -44.6L-3.4 -38.6L-8.6 -43Z";
const shawlPic = (P) => pic("kshawl" + P.id, 40, 30, 5, (g) => {
  g.translate(20, 64); g.lineJoin = "round"; const clip = new Path2D(SHAWL); line(g, P.line, 3, SHAWL); line(g, P.rim, 1.5, SHAWL); fill(g, P.ink[0], SHAWL); g.save(); g.clip(clip); fill(g, P.ink[2], "M-18 -42L-18 -58L-9 -60Q-12 -50 -8.6 -42Z"); line(g, P.cream[0], 2.2, "M-15.6 -44.4L-8.6 -46.4L-3.4 -42.6L1.2 -48L6.4 -44.2L10.6 -48.2L16 -49.6"); line(g, P.red[0], 2, "M-16.4 -48.4L-8.4 -50.2L-3.2 -46.8L1.4 -51.6L6.6 -48L10.8 -51.6L16 -53"); for (const [x, y] of [[-12, -52.6], [-5.6, -51.6], [3.8, -53.2], [9.8, -54.6]]) dot(g, P.cream[1], x, y, 1); g.restore();
});
/* 燕尾：衣服后面剪成的两条，从腰上垂下来，跑起来扬着 */
function tailcoat(g, A, P) {
  const s = S.sit, w = A.P.cloak * 0.72 + D * 0.28 + A.P.lean * 0.5 + 0.5 * s, o = { wave: 0.09, folds: null }; for (const [x, da, ln, ph] of [[-3.4, -0.16, 30, 0.9], [-8.2, 0.2, 35, 0]]) { const p = A.T(x, -50), a = w + da, l = ln * (1 - 0.3 * s), n = (W, k, col, w1, e) => cloth(g, A, col, [p[0] - sin(a) * W, p[1] + cos(a) * W], [p[0] + sin(a) * W, p[1] - cos(a) * W], a, l + k, w1, { ...o, ph, hem: "leaf", n: 1, ...e }); n(6.6, 2.2, P.line, 9.6); n(5.9, 1.1, P.rim, 7.8); n(5, 0, P.ink[da > 0 ? 0 : 2], 6, { trim: [P.red[0], 2.6] }); }
}

/* ---------- 竹竿 ----------
   坐标跟 beike-spear.js 一样：手在 y=17，往 +y 是竿头。win 0～1：大招开着，里头又抽出一截来。竿头的燕子：a.hook 过半才在 */
function pole(g, P, T, tl, win, an, base) {
  const y0 = 17 - tl, y1 = T - 3, mid = win > 0.01 ? base - 14 : y1, W = (y) => 5 - 2.1 * clamp((y - y0) / (base - y0), 0, 1); g.lineCap = "butt";
  const bar = (a, b, c, k, x = 0) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - W(a) * k, a); g.lineTo(x + W(a) * k, a); g.lineTo(x + W(b) * k, b); g.lineTo(x - W(b) * k, b); g.fill(); };
  if (win > 0.01) { bar(mid - 4, y1, P.line, 0.62); bar(mid - 4, y1, P.gold[0], 0.36); bar(mid - 4, y1, P.gold[1], 0.14, -0.3); } bar(y0 - 1.2, mid + 1.2, P.line, 0.84); bar(y0, mid, P.bam[0], 0.54); bar(y0, mid, P.bam[2], 0.2, W(y0) * 0.33); bar(y0, mid, P.bam[1], 0.16, -W(y0) * 0.22);
  for (let y = y0 + 13; y < mid - 4; y += 17) { const w = W(y) * 0.72; g.fillStyle = P.line; g.fillRect(-w - 0.5, y - 1.5, w * 2 + 1, 3); g.fillStyle = P.bam[1]; g.fillRect(-w, y - 0.8, w * 2, 1.3); } /* 竹节 */
  g.fillStyle = P.line; g.fillRect(-3.6, 8, 7.2, 10.4); g.fillStyle = P.red[0]; g.fillRect(-2.9, 8.8, 5.8, 8.8); g.fillStyle = P.red[2]; for (const y of [10.6, 13, 15.4]) g.fillRect(-2.9, y, 5.8, 0.9); /* 手握的地方缠着红线 */
  g.lineCap = "round"; for (const [x, l, w, ph, c] of [[1.4, 15, 3, 1.3, P.scarf[2]], [-1.2, 19, 3.4, 0, P.scarf[0]]]) { const s = sin(an * 5 + ph) * 3.4, s2 = sin(an * 5 + ph - 1) * 5; g.strokeStyle = P.line; g.lineWidth = w + 1.5; g.beginPath(); g.moveTo(x, y1 - 7); g.quadraticCurveTo(x - 6 - s, y1 - 7 - l * 0.5, x - 4 + s2, y1 - 7 - l); g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } /* 原来枪头下面那两条灯火色的布，还系着 */
  g.fillStyle = P.line; g.fillRect(-3, y1 - 9.4, 6, 5.4); g.fillStyle = P.gold[0]; g.fillRect(-2.2, y1 - 8.6, 4.4, 3.8); g.strokeStyle = P.line; g.lineWidth = 3; g.beginPath(); g.arc(0, y1 + 0.4, 2.7, 0, 7); g.stroke(); g.strokeStyle = P.gold[1]; g.lineWidth = 1.3; g.stroke();
}
const turn = (s) => { const q = s && s.fx; if (!q || !q.at || q.move === "l3" || q.move === "dash") return 0; const h = 0.012, d = q.at(q.abs + h).w - q.at(max(0, q.abs - h)).w; return Math.abs(d) < 0.02 ? 0 : Math.sign(d); }; /* 竹竿正往哪边转 */

addLooks({
  "beike-kite": { under: true, th: "kite",
    leg: ["#4a6f78", 6, "#6b4a30", "#fbf0d6"], arm: (C) => { const P = palOf(C); return { col: P.jade[0], w: 6.4, fore: C.skin, cuff: P.cream[0] }; }, /* 袖子挽到胳膊肘 */
    back(g, C, A) {
      const a = A.s.kite || null, P = palOf(C), down = A.s.st === "ko" || A.s.st === "dead"; S = { P, an: A.an, ready: !!A.s.glow && !down, ult: !!a && a.ult > 0, a, down, sit: a && A.s.st === "idle" ? a.sit * a.sit * (3 - 2 * a.sit) : 0 }; this.leg = [P.pants, 6, P.boot, P.cream[0]];
      tailcoat(g, A, P); const p = A.T(-6, -55), d = A.P.hairA * 0.5 + A.P.cloak * 0.5; tail(g, P, p[0], p[1], d + 0.22, 30, A.an, 3, 1, 1.15); { const w = [["#c8642a", -0.14, 21, 5.6, 1.1], ["#f08a3c", 0.12, 25, 6, 0]]; for (const [, da, l, w0, ph] of w) { const q = d + da, col = P.scarf[da < 0 ? 2 : 0], n = (W, k, c, e) => cloth(g, A, c, [p[0] - sin(q) * W, p[1] + cos(q) * W], [p[0] + sin(q) * W, p[1] - cos(q) * W], q, l + k, W * 1.7, { wave: 0.2, ph, ...e }); n(w0 / 2 + 1, 1, P.line); n(w0 / 2, 0, col, { trim: [P.cream[0], 1.8] }); } } /* 灯火色的围巾还在，多了一条风筝尾巴 */
    },
    skirt(g, C, A) { const P = S.P, k = 1 - 0.5 * S.sit; skirt(g, A, P.line, { len: 16.2 * k, out: 4.4, x0: -12.4, x1: 13.4, shade: false }); skirt(g, A, P.jade[2], { len: 15 * k, out: 3.6, x0: -11.6, x1: 12.4, shade: false }); const K = skirt(g, A, P.cream[0], { len: 11.8 * k, out: 3, x0: -10.6, x1: 11.6, trim: [P.red[0], 2], slit: [0.56, 0.68] }); K.fold(0.3, SHADE, 1.4, 0.2, 0.9); const q = (t, u) => K.at(t, u), a = [q(0.14, 0.58), q(0.28, 0.42), q(0.4, 0.62)], b = [q(0.68, 0.6), q(0.8, 0.42), q(0.93, 0.6)]; for (const z of [a, b]) { seg(g, P.ink[0], 1.9, ...z); dot(g, P.ink[0], z[1][0], z[1][1] + 1.2, 1.2); } /* 衣摆上画着两只小燕子 */ },
    torso(g, C) { const P = S.P; line(g, P.line, 2.2, "M-12 -27L-10.8 -56.4L11.6 -56.4L13 -27Z"); shaded(g, P.jade[0], "M-11.6 -27L-10.4 -56L11.4 -56L12.8 -27Z"); shaded(g, P.cream[0], "M-9 -27L-6.6 -56.4L8.6 -56.4L11.4 -27Z"); line(g, P.jade[0], 2.6, "M-3.4 -56L4.6 -45.4L2.8 -30M9.4 -55L4.6 -45.4"); line(g, P.jade[1], 0.9, "M-2 -55.4L5.2 -45.8"); bridgeMark(g, -2.6, -41.6, 0.66, { stone: P.jade[2], lamp: P.scarf[0] }); fill(g, P.line, "M-12.6 -37.6h26v6.6h-26z"); fill(g, P.red[0], "M-12 -36.8h24.8v5h-24.8z"); line(g, P.red[1], 1.1, "M-11 -35.6L12 -35.6"); fill(g, P.line, "M0.2 -38.4h7.4v8.2h-7.4z"); fill(g, P.gold[0], "M1.2 -37.4h5.4v6.2h-5.4z"); fill(g, P.gold[1], "M1.2 -37.4h5.4v1.6h-5.4z"); },
    head(g, C, A) {
      const P = S.P, H = (k) => g.drawImage(hairPic(P, k), -23, -97, 46, 48); H("r"); H("b"); face(g, C); ear(g, C.skin); visage(g, C, A, P); H("t");
      const w = 0.07 * sin(S.an * 6) * (1 + 2 * A.run); g.save(); g.translate(-7.4, -73); g.rotate(-0.5 + w); for (const [c, q] of [[P.line, 2.2], [P.rim, 0.9]]) line(g, c, q, "M0 0Q-5.6 -5.6 -4.6 -15Q1.8 -9 0 0Z"); fill(g, P.ink[0], "M0 0Q-5.6 -5.6 -4.6 -15Q1.8 -9 0 0Z"); fill(g, P.cream[0], "M-4.3 -11.2L-4.6 -15Q-2.4 -13 -1.3 -10.4Z"); line(g, P.ink[1], 0.8, "M-0.4 -1.6L-3.8 -12"); dot(g, P.red[0], 0, 0, 1.7); g.restore(); /* 别在耳后的燕子羽毛 */
      if (S.down) { const A0 = g.globalAlpha; g.globalAlpha = A0 * 0.25; fill(g, P.hair[2], LOCKS.top); g.globalAlpha = A0; }
    },
    over(g, C, A) { const P = S.P; g.drawImage(shawlPic(P), -20, -64, 40, 30); line(g, P.line, 1.6, "M-9.8 -59.6Q-11.4 -55 -8.8 -51.6Q2 -47.6 11.8 -52Q13.6 -56 11.8 -59Q3 -54.6 -9.8 -59.6Z"); fill(g, P.scarf[2], "M-9.8 -59.6Q-11.4 -55 -8.8 -51.6Q2 -47.6 11.8 -52Q13.6 -56 11.8 -59Q3 -54.6 -9.8 -59.6Z"); fill(g, P.scarf[0], "M-9.2 -58.8Q-10.2 -56 -8.4 -53.8Q2 -50 11.6 -54.2Q12.6 -56.6 11.4 -58.4Q3 -53.6 -9.2 -58.8Z"); line(g, P.scarf[1], 1.1, "M-6.6 -56.2Q2 -52.6 9.8 -56");
      const st = A.s.st, a = S.a, used = !!a && (st === "idle" || (st === "run" && a.run < 0.5)) && !(a.act && (a.act.id === "mend" || a.act.id === "sit") && a.act.w > 0.5); if (!used) spool(g, P, -7.6, -28, 0, 0.84); /* 手没空的时候，线轴挂在腰上 */ },
    weapon(g, C, L, s, an) {
      const P = S.P, win = (s && s.win) || 0, T = spearLen(L, win), tl = (s && s.tail) ?? 36, a = S.a; g.shadowBlur = 0; g.shadowColor = "transparent"; pole(g, P, T, tl, win, an, L); noteTip(a, g, T - 2);
      if (!S.down && a && a.hook > 0.5) { const d = turn(s), q = s && s.fx, big = q && (q.move === "l3" || q.move === "heavy" || q.move === "dash"), r = (19.5 + 5 * win) * (big ? 1.14 : 1) * (0.6 + 0.4 * (a.hook * 2 - 1)); if (S.ult || S.ready) glow(g, "#ffc860", 0, T - 4, 34, 0.55); swallow(g, P, 0, d ? T - 4 : T - 9, r, { rot: d ? -d * (D + 0.3) : PI, flap: d ? 0.94 : 0.9 + 0.08 * sin(an * 40), lit: S.ready || S.ult }); }
    },
    hold(g, C, A, fh, bh) {
      const P = S.P, p = A.P, q = p.hold; if (p.behind && !(q && q.plant)) { /* 竹竿扛在身后：手前面那一截露在身前，手攥着 */ g.save(); g.translate(fh[0], fh[1]); g.rotate(p.wpn + p.lean - D); g.translate(0, -18); g.beginPath(); g.rect(-9, -60, 18, 79); g.clip(); pole(g, P, 96, (q && q.tail) ?? 36, 0, A.an, 96); dot(g, P.line, 0, 15.5, 4); dot(g, C.skin, 0, 15.5, 3.2); g.restore(); }
      if (S.a) kiteHold(g, S.a, P, A, fh, bh);
    } }
});
