/* 皮肤「熔岩」（岩心，2026-12-31）。代号 lava，登记名 yanxin-lava。骨架、动作、判定、拿法都不动，只换样子和特效。
   先得一眼看出是岩心：脸、眼睛、眉毛、耳朵、短头发、络腮胡、那块八角肩甲、长腰带、石剑，形状都是他自己的（rig-looks.js 的 yanxin，hair.js 的 YANXIN_LOCKS / YANXIN_BEARD），别改轮廓、别放大眼睛。
   换掉的：头发、胡子是冷掉的黑石头，梢上烧红；眼里一点火光，颧骨上一道烧亮的裂纹；衣服、披肩、剑是火山石，缝里是岩浆。
   裂缝从脚往上亮：at(g, 哪条, 粗细, th)，不动如岩到 th 就亮（腿 0.1、腰 0.3、肩 0.55、头 0.8），满了整个人的石头都透红。
   表情都收着：平时会眨眼；出手眉头压下来、咬牙；条满了眼里的火大一点、更倔；挨打咬牙眯眼；倒下闭眼。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；特效在 lava-yanxin-fx.js。 */
import { addLooks, fill, line, dot, shaded, cloth, seg, skirt, cape, face, SHADE } from "./rig-looks.js?v=1798856697";
import { wisps, shade, ear, spiral, YANXIN_LOCKS as LOCKS, YANXIN_BEARD as BEARD } from "./hair.js?v=1798856697";
import { palOf, glow, pic, noteTip } from "./lava-yanxin-fx.js?v=1798856697"; import { lavaHold } from "./lava-yanxin-moves.js?v=1798856697"; /* 小动作 */

const PI = Math.PI, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v));
let S = { P: palOf(null), an: 0, h: 0, full: 0, emp: 0, on: false, cool: 0, ready: false, a: null, R: null }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
/* 石头的颜色：条满了透红。分五档，存成图的东西才不会越存越多 */
const tones = new Map();
const rocks = (P, n) => { const k = P.id + n; let r = tones.get(k); if (!r) tones.set(k, (r = P.rock.map((c, i) => shade(c, P.lava[i === 1 ? 1 : 0], n * [0.085, 0.09, 0.07, 0.05][i])))); return r; };
/* 一条裂缝：先一道深的，烧到了再亮起来 */
const lit = (th) => clamp((S.h - th) / 0.14, 0, 1);
const at = (g, d, w, th) => { const P = S.P, k = lit(th) * (0.88 + 0.12 * sin(S.an * 4 + th * 9)); line(g, P.line, w + 1.1, d); if (k < 1) line(g, shade(P.lava[3], P.rock[3], 0.45), w * 0.7, d); if (k > 0.02) { const A = g.globalAlpha; g.globalAlpha = A * k; line(g, P.lava[0], w, d); line(g, P.lava[1], w * 0.62, d); if (S.full > 0.5) line(g, P.lava[2], w * 0.3, d); g.globalAlpha = A; } };

/* ---------- 头发 ----------
   就是岩心自己的发型，换成石头：根上黑，越到梢越红。hot 0～2：没烧到、烧到了、满了。中心在 (20, 94) */
const hairPic = (P, part, hot) => pic("yhair" + part + P.id + hot, 48, 46, 5, (g) => {
  g.translate(22, 96); g.lineJoin = "round"; if (part === "r") { for (const q of [LOCKS.back, LOCKS.top]) line(g, P.line, 3.2, q); for (const q of [LOCKS.back, LOCKS.top]) line(g, hot > 1 ? P.lava[0] : P.rim, 1.3, q); return; } /* r：外面一圈亮边，垫在脸底下 */
  const d = part === "b" ? LOCKS.back : LOCKS.top, H = P.hair, G = g.createRadialGradient(0.5, -69, 6, 0.5, -69, 21.5), e = [0.8, 0.6, 0.42][hot]; G.addColorStop(0, H[0]); G.addColorStop(e, H[0]); G.addColorStop(e + (1 - e) * 0.42, shade(H[0], P.lava[0], hot ? 0.62 : 0.4)); G.addColorStop(e + (1 - e) * 0.72, hot ? P.lava[0] : shade(H[0], P.lava[0], 0.72)); G.addColorStop(1, hot ? P.lava[1] : P.lava[0]); g.fillStyle = part === "b" ? H[2] : G; g.fill(new Path2D(d)); if (part === "b") return;
  g.save(); g.clip(new Path2D(d)); g.globalAlpha = 0.5; fill(g, H[2], LOCKS.dark); g.globalAlpha = 0.6; fill(g, H[1], LOCKS.lite); g.globalAlpha = 1; wisps(g, H[2], 1, LOCKS.lines);
  /* 石头上的细缝，顺着发丝走 */ for (const [c, w] of hot ? [[P.lava[0], 1.2], [P.lava[2], 0.55]] : [[P.lava[0], 0.8]]) line(g, c, w, "M5.4 -81.4Q8.6 -83.4 10.6 -87.4M-6.6 -81.8Q-3.2 -84.6 -2.4 -87.4M12.4 -79.6Q15.6 -80 17.6 -81.2M-9.8 -76.4Q-13 -76.2 -14.8 -74.2"); g.restore();
});
/* ---------- 脸 ----------
   眼睛、眉毛的位置和粗细跟他平滑版那张一样（STERN 眼皮、一道粗直眉）。只加：眼里一点火、颧骨上一道裂纹、下巴映着一点火光 */
function visage(g, C, A, P) {
  const s = A.s, st = s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "plunge" || S.emp > 0, mad = S.full > 0.5 && !down && !ouch, bl = (S.an + 1.1) % 4.4, blink = !act && bl < 0.13, calm = S.a && st === "idle", mood = calm ? S.a.mood : null, wince = ouch || mood === "hot", open = down || wince || blink || mood === "yawn" || mood === "rest" || mood === "chew" ? 0 : s.eyes != null ? s.eyes : 1, x = 8.6 + (calm ? S.a.look * 0.8 : 0), y = -67 + (calm ? S.a.lookY * 0.7 : 0), ink = "#1b1520", brow = shade(P.hair[2], "#0c0709", 0.35);
  g.save(); g.beginPath(); g.arc(2, -67, 11, 0, 7); g.clip(); fill(g, shade(C.skin, "#5a2a26", 0.24), "M-10 -74Q2 -70.6 14 -73.2L14 -82L-10 -82Z"); g.globalAlpha *= 0.16 + 0.2 * S.h; fill(g, P.lava[0], "M-2 -66Q6 -61.4 14 -63.6L14 -52L-4 -52Z"); g.restore();
  const crack = "M1.6 -69.6L3.4 -67.4L2.6 -65.6L4.6 -63.6"; line(g, shade(C.skin, "#5a1e18", 0.62), 1.7, crack); line(g, down ? P.lava[3] : P.lava[0], 0.95, crack); if (!down) line(g, P.lava[2], 0.4 + 0.25 * S.h, crack);
  if (open < 0.35) line(g, ink, 1.4, mood === "chew" ? `M${x - 2.4} ${y + 1}Q${x} ${y - 1.3} ${x + 2.3} ${y + 0.9}` : wince ? `M${x - 2.6} ${y - 0.7}L${x + 0.4} ${y + 0.5}L${x - 2} ${y + 1.5}` : `M${x - 2.4} ${y + 0.6}Q${x} ${y + 1.8} ${x + 2.2} ${y + 0.5}`);
  else {
    const w = 1.8, h = 2.4 * min(1, open), b = act || mad ? 0.3 : 0.5, f = act || mad ? -0.06 : 0.06, ab = Math.asin(b), af = Math.asin(f), p = [x - w * cos(ab), y - h * b], q = [x + w * cos(af), y - h * f]; /* 眼皮：往鼻子那边斜，跟平滑版一样 */
    if (mad) glow(g, P.lava[0], x, y + 0.4, 6, 0.55); g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, -af, PI + ab); g.closePath(); g.fillStyle = ink; g.fill(); g.clip(); g.fillStyle = P.lava[0]; g.beginPath(); g.ellipse(x + 0.1, y + h * 0.66, w * 0.86, h * (mad ? 0.72 : 0.5), 0, 0, 7); g.fill(); dot(g, P.lava[1], x + 0.3, y + h * 0.62, mad ? 1.15 : 0.8); g.restore(); dot(g, mad ? P.lava[2] : "#ffffff", x + 0.55, y + 0.35, 0.62);
    g.strokeStyle = ink; g.lineWidth = 1.05; g.beginPath(); g.moveTo(p[0] - 0.5, p[1] - 0.1); g.lineTo(q[0] + 0.3, q[1]); g.stroke();
  }
  const by = mood === "yawn" ? -1.3 : mood === "hot" ? 0.2 : mood === "smile" || mood === "chew" ? -0.5 : ouch ? -0.3 : act ? 0.95 : mad ? 0.7 : down ? -0.5 : 0, bt = mood === "yawn" || mood === "hot" ? -0.8 : mood === "smile" || mood === "chew" ? -0.3 : ouch ? -0.9 : act || mad ? 0.55 : down ? -0.7 : 0; line(g, brow, 2.3, `M4.6 ${-71.4 + by - bt}L12.2 ${-70 + by + bt * 0.5}`);
}
const beardPic = (P, hot) => pic("ybeard" + P.id + hot, 26, 26, 5, (g) => { g.translate(9, 73); const H = P.hair, G = g.createLinearGradient(2, -64, 9, -50.6), e = [0.62, 0.45, 0.25][hot]; line(g, P.line, 1.6, BEARD[0]); G.addColorStop(0, H[0]); G.addColorStop(e, H[0]); G.addColorStop(e + (1 - e) * 0.6, shade(H[0], P.lava[0], 0.75)); G.addColorStop(1, P.lava[1]); g.fillStyle = G; g.fill(new Path2D(BEARD[0])); g.globalAlpha = 0.45; fill(g, H[2], BEARD[1]); g.globalAlpha = 1; wisps(g, H[1], 0.9, "M4.6 -61Q3.4 -57 5.4 -53.4M0.6 -62Q1 -58.4 3 -56"); line(g, P.lava[0], 0.9, "M9 -55.4Q8.6 -53.8 9.4 -52.4M5.4 -55.6L6.4 -53"); });
function mouth(g, s, P) { const st = s.st, mood = S.a && st === "idle" ? S.a.mood : null, c = mood && S.a.act, lip = shade("#e0a184", P.lava[0], 0.12); /* 小动作的嘴：打哈欠、烫着了、吹、咬、嚼、笑 */
  if (mood === "yawn" || mood === "bite" || mood === "blow") { const k = mood === "yawn" ? 0.25 + 0.75 * (c ? c.open || 0 : 0) : mood === "bite" ? 0.7 : 0.16, w = mood === "blow" ? 1.2 : 2.5; fill(g, "#2a1114", `M${10.8 - w} -57.4Q${10.8 - w} ${-58.4 - 1.4 * k} 11 ${-58.6 - 1.4 * k}Q${10.8 + w} ${-58.4 - 1.4 * k} ${10.8 + w} -57.2Q${10.8 + w} ${-56 + 3.6 * k} 10.8 ${-56 + 4 * k}Q${10.8 - w} ${-56 + 3.6 * k} ${10.8 - w} -57.4Z`); if (mood === "yawn" && k > 0.5) { dot(g, P.lava[0], 10.9, -55 + 2 * k, 1.5); line(g, "#f2e6d6", 0.9, `M9.3 ${-58.6 - 0.9 * k}L12.4 ${-58.7 - 0.9 * k}`); } return; }
  if (mood === "chew") { const u = sin(S.an * 13); line(g, lip, 1.4, `M8.2 ${-57.2 + 0.5 * u}Q10.4 ${-56.4 - 0.5 * u} 12.6 ${-57.6 + 0.3 * u}`); dot(g, shade("#e6b388", "#c0604a", 0.35), 6.2, -60.6, 1.5); return; } if (mood === "smile" || mood === "rest") return void line(g, lip, 1.3, "M7.6 -58.2Q10 -55.9 12.7 -58.5");
  if (mood === "hot") { fill(g, "#2a1114", "M7.6 -58.6L12.6 -59L12.4 -56.6Q10 -55.6 8 -56.4Z"); line(g, "#f2e6d6", 0.9, "M8.2 -58.2L12.2 -58.5"); return; }
  const grit = st === "attack" || st === "plunge" || st === "hurt" || st === "stun"; if (grit) { fill(g, "#2a1114", "M7.4 -59.2L12.6 -59.6L12.9 -57.2L8 -56.7Z"); fill(g, "#f2e6d6", "M8 -58.7L12.3 -59L12.5 -57.6L8.4 -57.2Z"); line(g, "#8a6a60", 0.5, "M9.6 -58.8L9.8 -57.4M11.1 -58.9L11.2 -57.5"); } else line(g, shade("#e0a184", P.lava[0], 0.12), 1.2, st === "ko" || st === "dead" ? "M8 -57.4Q10 -57.8 12.2 -57.5" : S.full > 0.5 ? "M7.8 -57.3Q10 -58 12.6 -57.2" : "M7.8 -57.8Q10 -56.8 12.4 -58"); }

/* 石披肩：一块块火山石，块跟块之间是缝 */
const SHAWL = "M-16.6 -44.8L-17.6 -54L-12 -60.6L-6 -56.4L1 -52.6L8 -53.6L14.6 -58L18 -52.4L16.6 -45.6L10.4 -41.2L3.4 -45.4L-4.6 -40.8L-11.4 -45.6Z", BACK = "M-17 -45L-18 -55L-13 -62L-4 -64.4L4 -60L4 -46Z", PLATE = "M-11 5L-12 -3L-6.6 -9L4.2 -8L8.4 -1.2L6.4 5.8L-2.2 7.8Z";

addLooks({
  "yanxin-lava": { under: true, th: "lava",
    leg: ["#43343a", 8.8, "#6b4634", "#d8913a"], arm: (C) => { const P = palOf(C); return { col: S.R ? S.R[0] : P.rock[0], w: 8.6, band: P.gold[0], fore: C.skin }; },
    back(g, C, A) {
      const a = A.s.lava || null, P = palOf(C), down = A.s.st === "ko" || A.s.st === "dead", h = a ? a.heat : 0; S = { P, an: A.an, h, full: a && a.full ? 1 : 0, emp: a ? a.emp : 0, on: !!a && (a.on || (a.cut && a.cool >= 1)), cool: a ? a.cool : 0, ready: !!A.s.glow && !down, down, a, R: rocks(P, a && a.full ? 4 : Math.round(h * 2.4)), hot: a && a.full ? 2 : h > 0.8 ? 1 : 0 }; this.leg = [P.cloth, 8.8, S.R[2], h > 0.1 ? P.lava[0] : P.gold[2]];
      const k0 = lit(0.28), Q = Math.round(k0 * 6) / 6; S.sash = P.sash.map((c, i) => shade(shade(c, P.rock[3], 0.5), i === 1 ? P.lava[1] : i ? P.lava[0] : shade(P.lava[0], P.lava[1], 0.35), Q)); const e = shade(P.lava[3], P.lava[0], clamp((h - 0.5) * 3, 0, 1)); cape(g, A, P.line, 40, 33, { hem: "rag", n: 5, x0: -15, x1: 8, folds: null }); cape(g, A, S.R[3], 38, 30, { hem: "rag", n: 5, x0: -14, x1: 7, trim: [e, 2.4] }); cape(g, A, S.R[2], 28, 26, { hem: "rag", n: 5, x0: -14, x1: 5, trim: [h > 0.6 ? P.lava[1] : e, 1.7] }); /* 披风的破边在烧 */
    },
    backT(g) { line(g, S.P.line, 2.6, BACK); fill(g, S.R[2], BACK); fill(g, SHADE, "M-17 -45L-18 -55L-13 -62L-9 -62.8L-11 -46Z"); at(g, "M-13 -61.6L-11 -54L-13.4 -49M-3.6 -63.6L-5.6 -57", 1.4, 0.6); },
    skirt(g, C, A) {
      const P = S.P, R = S.R; const sit = S.a && A.s.st === "idle" ? S.a.sit : 0, sh = 1 - 0.62 * sit; /* 坐下的时候下摆堆在腿上，不拖到地底下 */ skirt(g, A, P.line, { len: 15.4 * sh, out: 4, x0: -15.4, x1: 17, shade: false }); const K = skirt(g, A, P.cloth, { len: 14 * sh, out: 3, x0: -14.5, x1: 16, trim: [S.h > 0.1 ? P.lava[0] : P.lava[3], 2.2], folds: [0.3] }), q = (t, k) => K.at(t, k), pt = (L) => "M" + L.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
      g.fillStyle = R[2]; for (const [t0, t1] of [[0.02, 0.2], [0.22, 0.4]]) { const L = [q(t0, 0.05), q(t1, 0.05), q(t1, 0.62), q((t0 + t1) / 2, 0.8), q(t0, 0.6)]; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); } /* 腰后面两片石板 */ const z = pt([q(0.21, 0.08), q(0.19, 0.4), q(0.23, 0.66), q(0.2, 0.95)]); { const A0 = g.globalAlpha, k = clamp((S.h - 0.1) / 0.16, 0, 1); g.strokeStyle = P.line; g.lineWidth = 2.6; const p2 = new Path2D(z); g.stroke(p2); for (const [c, w, o] of [[P.lava[3], 1.4, 1], [P.lava[0], 1.7, k], [P.lava[1], 0.9, k]]) if (o > 0.02) { g.globalAlpha = A0 * o; g.strokeStyle = c; g.lineWidth = w; g.stroke(p2); } g.globalAlpha = A0; }
      const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], tail = (t0, t1, k, c, c2) => { k *= 1 - 0.1 * sit; const a = q(t0, 0), b = q(t1, 0), d = q(t1 + 0.03, k), e = q(t0 - 0.02, k * 0.94); g.beginPath(); for (const p of [a, b, d, [(d[0] + e[0]) / 2, (d[1] + e[1]) / 2 - 2.6], e]) p === a ? g.moveTo(...p) : g.lineTo(...p); g.closePath(); g.strokeStyle = P.line; g.lineWidth = 1.6; g.stroke(); g.fillStyle = c; g.fill(); seg(g, c2, 1.2, mid(a, b, 0.6), mid(e, d, 0.62)); };
      tail(0.46, 0.62, 1.12, S.sash[0], S.sash[2]); tail(0.6, 0.8, 1.3, S.sash[1], S.sash[0]);
    },
    torso(g) {
      const P = S.P, R = S.R; line(g, P.line, 2.4, "M-15 -27L-15 -57L16 -57L16.5 -27Z"); shaded(g, R[0], "M-15 -27L-15 -57L16 -57L16.5 -27Z"); fill(g, R[2], "M2 -57L15.6 -57L16 -44L9 -36L4 -44Z"); fill(g, R[1], "M10 -50L15.8 -52L16 -44L12.4 -40Z"); at(g, "M9 -52L10.4 -47L8.6 -43L10 -37.6M10.4 -47L15.4 -45.4", 1.8, 0.42); at(g, "M-8 -46L-6.4 -42L-9 -38M-1 -44L0.6 -38", 1.4, 0.36);
      fill(g, S.sash[1], "M-15.8 -37h32.8v7.4h-32.8z"); fill(g, S.sash[0], "M-15.8 -32h32.8v2.4h-32.8z"); line(g, lit(0.28) > 0.5 ? P.lava[2] : P.gold[2], 1.2, "M-14.6 -35.2L15.8 -35.2"); at(g, "M-11 -36.4L-9 -33L-11.4 -30.2M-4.6 -36.4L-3 -33.4L-4.6 -30.2", 1.1, 0.28); fill(g, P.line, "M2.6 -39.2h9.6l1.2 11.4h-11.6z"); fill(g, P.gold[0], "M3.6 -38.2h7.6l1 9.4h-9.4z"); fill(g, S.h > 0.3 ? P.lava[1] : P.lava[3], "M5.6 -36.2h3.6l0.6 5.4h-4.8z"); line(g, P.gold[1], 1, "M4.2 -37.4h6.4");
    },
    head(g, C, A) {
      const P = S.P, n = S.down ? 0 : S.hot, dim = S.down ? 0.45 : 0, H = (k) => g.drawImage(hairPic(P, k, n), -22, -96, 48, 46); H("r"); H("b"); face(g, C); ear(g, C.skin); visage(g, C, A, P); g.drawImage(beardPic(P, n), -9, -73, 26, 26); mouth(g, A.s, P); H("t");
      if (dim) { const A0 = g.globalAlpha; g.globalAlpha = A0 * dim; fill(g, P.hair[2], LOCKS.top); fill(g, P.hair[2], BEARD[1]); g.globalAlpha = A0; } else if (S.hot) { const A0 = g.globalAlpha, k = S.hot > 1 ? 0.5 + 0.16 * sin(S.an * 5) : 0.3; for (const [x, y, r] of [[17, -81.4, 6], [10.6, -88, 7], [-4.4, -87.6, 7], [-13, -82, 6], [-15, -73.6, 5]]) glow(g, P.lava[0], x, y, r, k); g.globalAlpha = A0; }
    },
    over(g) { const P = S.P, R = S.R; line(g, P.line, 2.8, SHAWL); line(g, lit(0.55) > 0.5 ? P.lava[0] : P.rim, lit(0.55) > 0.5 ? 1.5 : 1.1, SHAWL); fill(g, R[0], SHAWL); fill(g, R[1], "M-12 -60.6L-6 -56.4L1 -52.6L-3 -48.8L-14 -54.6ZM8 -53.6L14.6 -58L18 -52.4L11 -48.6Z"); fill(g, R[2], "M-16.6 -44.8L-17.6 -54L-14 -54.6L-11.4 -45.6ZM3.4 -45.4L1 -52.6L5 -50L10.4 -41.2Z"); at(g, "M-14 -54.6L-3 -48.8L-4.6 -40.8M-3 -48.8L1 -52.6L3.4 -45.4M1 -52.6L8 -53.6L11 -48.6L10.4 -41.2", 1.7, 0.55); },
    /* 八角肩甲：还是那块錾了回纹的，金边留着，面换成火山石，回纹里是岩浆；大招好了烧白 */
    cap(g) {
      const P = S.P, R = S.R; g.translate(-2.6, 1.8); g.scale(0.92, 0.92); if (S.ready) glow(g, P.lava[1], -1.6, -0.6, 19, 0.75 + 0.15 * sin(S.an * 6)); fill(g, P.line, "M-13.6 7.6L-14.8 -3.8L-7.8 -11.8L5.4 -10.6L11.2 -1.8L8.6 8.4L-2.4 11.2Z"); fill(g, P.gold[0], "M-12.4 6.6L-13.6 -3.4L-7.4 -10.6L4.8 -9.4L10 -1.6L7.6 7.6L-2.4 10Z"); fill(g, P.gold[1], "M-13.6 -3.4L-7.4 -10.6L4.8 -9.4L10 -1.6L8.4 -1.2L4.2 -8L-6.6 -9L-12 -3Z"); fill(g, R[2], PLATE); fill(g, R[0], "M-12 -3L-6.6 -9L4.2 -8L8.4 -1.2L6.6 -1.6L-2 0L-10.4 -2Z");
      spiral(g, P.line, 3); spiral(g, P.lava[3], 1.8); const k = S.down ? 0.1 : S.ready ? 1 : 0.35 + 0.65 * clamp((S.h - 0.3) / 0.4, 0, 1), A0 = g.globalAlpha; g.globalAlpha = A0 * k; spiral(g, P.lava[0], 2); spiral(g, P.lava[1], 1.2); if (S.ready) spiral(g, P.lava[2], 0.8); g.globalAlpha = A0;
    },
    hold(g, C, A, fh, bh) { lavaHold(g, A.s.lava, S.P, fh, bh, A.P.y); }, /* 手里的红薯 */
    /* 石剑：形状跟他那把一样。平时是黑石头，中间一道缝；强化时烧成熔岩，还剩几秒看亮的那一段（从剑格往剑尖缩）；砍完冷成全黑的 */
    weapon(g, C, L) {
      const P = S.P, R = S.R, B = `M-7.4 25L-7.8 ${L - 13}L-2.4 ${L}L6.8 ${L - 9}L7.6 25Z`, hot = S.on ? 1 : S.emp, cold = !hot && S.cool > 0; g.shadowBlur = 0; g.shadowColor = "transparent"; noteTip(S.a, g, L);
      fill(g, R[1], "M-3.8 5.4L3.8 5.4L4.8 9.4L0 11.6L-4.8 9.4Z"); line(g, "#2a1a18", 4.8, "M0 11L0 20"); line(g, P.gold[0], 1.2, "M-2.2 12.4L2.2 14M-2.2 15.6L2.2 17.2");
      line(g, P.line, 3, B); if (!cold && S.full) line(g, P.lava[0], 1.6, B); fill(g, cold ? P.rock[3] : R[0], B); fill(g, cold ? P.rock[2] : R[2], `M0.8 25L2.2 ${L - 20}L-2.4 ${L}L6.8 ${L - 9}L7.6 25Z`); fill(g, cold ? P.rock[0] : R[1], `M-7.4 25L-3 25L-4.6 ${L - 22}L-7.7 ${L - 17}Z`); fill(g, P.line, `M7.5 29.6L3.6 35L7.2 40.6Z`);
      const V = `M-0.6 27L1.4 32.4L-1.4 37L1 42L-1 ${L - 11}L0.6 ${L - 5}`; if (!hot) { at(g, V, 2, cold ? 2 : S.down ? 2 : -0.2); at(g, "M1.4 32.4L5.4 30.4M1 42L4.8 44.6M-1.4 37L-5.2 39.4", 1.2, cold ? 2 : 0.5); }
      else { const y0 = 25 + (L - 25) * (1 - hot) * 0.92; g.save(); g.beginPath(); g.rect(-20, y0, 40, L + 20 - y0); g.clip(); line(g, P.lava[0], 4.4, B); fill(g, P.lava[0], B); fill(g, P.lava[1], `M-5 25L-5.4 ${L - 14}L-1.8 ${L - 3.4}L4.8 ${L - 10}L5.4 25Z`); fill(g, P.lava[2], `M-2 25L-2.8 ${L - 16}L-0.6 ${L - 7}L2.2 ${L - 13}L2.4 25Z`); for (const d of ["M-7.4 30L-4 31.6L-5 36L-7.6 35.4Z", "M7.4 36L4.2 38.4L5 42.6L7.2 42Z", `M-7.6 ${L - 19}L-5 ${L - 18}L-5.6 ${L - 14}L-7.7 ${L - 14}Z`]) fill(g, P.rock[2], d); g.restore(); if (hot < 1) line(g, P.lava[2], 1.6, `M-6.6 ${y0}L6.8 ${y0}`); }
      fill(g, P.line, "M-11.6 19.2L11.6 19.2L12.8 26.8L-12.8 26.8Z"); fill(g, R[2], "M-10.6 20.2L10.6 20.2L11.6 25.8L-11.6 25.8Z"); fill(g, R[1], "M-10.6 20.2L10.6 20.2L10 22.6L-10 22.6Z"); line(g, P.gold[0], 1.3, "M-10.8 25.2L10.8 25.2");
    } }
});
