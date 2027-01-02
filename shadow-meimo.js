/* 皮肤「皮影戏」（梅墨，2026-12-31）。代号 shadow，登记名 meimo-shadow。骨架、动作、判定、拿法都不动，只换样子和特效。
   先得一眼看出是梅墨：脸、眼睛、眉毛、那张抿着的小嘴、腮上蹭的一道墨、齐刘海、脑后的发髻、别头发的小笔、背上那摞书，位置和形状都是他自己的（rig-looks.js 的 meimo），别改轮廓、别放大眼睛、别把嘴画厚。
   加的：眼尾一笔红、鬓角两道镂空的花纹、头发边上透出来的灯光、眼里一点灯火。衣服是一块块皮子拼的（红、绿、黑），镂着梅花，关节有铆钉，背后连着竹签子。手里是挑皮影的竹竿，竿头吊着下一个要上场的影子。
   表情都收着：平时压着眼皮，会眨眼；出手抬眼；挨打闭眼，整个人像纸片一样抖一下（whole）；大招好了眼里的灯亮一点、嘴角动一点；倒下闭眼。
   2027-01-02 升成限定：落笔那一下换成大将（a.L.form 1），重写的护盾还在的时候是军师（a.L.big），第二套走路骑皮影马（a.L.led），跳起来被幕后一双大手挑上天（a.L.air），残血皮子裂开漏光（a.L.cut），首领来了侧成一条线、躲到布景石头后面（a.L.jolt、a.L.hide）。行头和道具的画法在 shadow-forms.js。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；皮影人在 shadow-puppets.js，特效在 shadow-meimo-fx.js。 */
import { addLooks, fill, line, dot, seg, strand, skirt, face } from "./rig-looks.js?v=1798856697";
import { shade, wisps } from "./hair.js?v=1798856697";
import { palOf, pic, plum, glow, puppet } from "./shadow-puppets.js?v=1798856697";
import { dress, helm, banners, glaive, warFace, lunCap, longBeard, fan, trigram, scales, bigHand, rod, rock, tornHide } from "./shadow-forms.js?v=1798856697";
import { upright, frontHand } from "./limited.js?v=1798856697";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, min = Math.min;
const go = (p, a, l) => [p[0] + cos(a) * l, p[1] + sin(a) * l], mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
const L0 = { low: 0, cut: [{ v: 0, k: 9 }, { v: 0, k: 9 }], form: 0, formAt: 9, big: 0, led: 0, air: 0, fall: 0, tug: 0, hang: 0, hide: 0, jolt: 0, mv: 0, run: 0, step: 0 }; /* 还没开始记的时候（头像、商店的小图） */
let cuffs = null, S = { P: palOf(null), B: palOf(null), k: 0, L: L0, a: null, an: 0 }; /* 每画一个人，最先叫的是 whole：在那里换成这个人这一刻的 */
/* 铆钉 */
const rivet = (g, x, y, r = 1.7) => { const P = S.P; dot(g, P.line, x, y, r + 0.9); dot(g, P.gold[1], x, y, r); dot(g, P.gold[2], x + 0.2, y + 0.3, r * 0.42); };
/* 一块皮子的明暗：迎着灯的一边亮，另一边暗 */
const hide = (g, c, d, x0, x1) => { const G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, c[2]); G.addColorStop(0.42, c[0]); G.addColorStop(1, shade(c[0], c[1], 0.55)); g.fillStyle = G; g.fill(new Path2D(d)); };

/* ---------- 头发 ----------
   轮廓就是梅墨平滑版那份：一顶（圆弧）、一片往后垂的、一片齐刘海，脑后一个发髻。中心在 (22, 96) */
const DOME = "M-11.3 -67.9A12 12 0 1 1 12.3 -72Z", SIDE = "M-11.6 -72L-12.2 -57.6L-7.6 -59.6L-5.6 -68Z", FRINGE = "M1 -82L14 -75L14.4 -68L10.6 -73.2L4 -74.8Z", BUN = "M-12.8 -81.6a5.2 5.2 0 1 0 10.4 0a5.2 5.2 0 1 0 -10.4 0Z";
/* 鬓角的两道镂空：两缕水纹，顺着头发往下淌（别卷成圈，会看成耳朵） */
const CURL = "M-6.9 -71.4Q-10.2 -69.4 -8.6 -65.8Q-7.6 -63.4 -9.4 -60.6M-10.6 -70.2Q-12 -67.4 -10.8 -64.4";
const hairPic = (P, part) => pic("mhair" + part + P.id, 48, 46, 5, (g) => {
  g.translate(22, 96); g.lineJoin = "round"; const H = P.hair;
  if (part === "r") { for (const d of [BUN, DOME, SIDE, FRINGE]) line(g, P.line, 3.6, d); for (const d of [BUN, DOME, SIDE, FRINGE]) line(g, P.rim, 1.9, d); return; } /* r：外面一圈灯光，垫在脸底下 */
  if (part === "b") { fill(g, shade(H[0], H[1], 0.12), BUN); wisps(g, H[2], 1, "M-11.6 -83.4Q-8.4 -85.2 -4.4 -83M-12 -80Q-8.6 -81.4 -4 -79.6"); return; }
  const G = g.createRadialGradient(1, -70, 5, 1, -70, 14.5); G.addColorStop(0, H[0]); G.addColorStop(0.62, H[0]); G.addColorStop(0.86, shade(H[0], P.lamp[0], 0.2)); G.addColorStop(1, shade(H[0], P.lamp[0], 0.62));
  for (const d of [DOME, SIDE, FRINGE]) { g.fillStyle = G; g.fill(new Path2D(d)); }
  g.save(); g.beginPath(); g.clip(new Path2D(DOME + SIDE + FRINGE)); /* 发丝：顺着头往两边梳，刘海齐齐的 */
  wisps(g, H[2], 1, "M-1.6 -81.4Q-8.4 -78.4 -10.8 -69.6M0.4 -81.8Q-5 -77.4 -6.4 -69.8M2 -82Q-0.6 -77.4 -1 -71.4M4 -81.6Q4.4 -77 4 -73.6M6.4 -80.6Q9 -77.6 9 -73.8"); wisps(g, H[1], 0.9, "M-3.4 -80Q-8 -77 -9.4 -72M3 -80.6Q2 -77 1.8 -73.6M8 -79Q11.4 -76.8 12.6 -72.6"); g.restore();
  line(g, H[2], 1, "M-10.8 -68.2L12 -72.2"); line(g, shade(H[0], P.lamp[1], 0.5), 1.2, "M-6 -78.4Q0 -81.6 6 -79.4");
  for (const [c, w] of [[P.line, 2.1], [P.lamp[0], 1.15], [P.lamp[2], 0.5]]) line(g, c, w, CURL);
});

/* ---------- 脸 ----------
   眼睛的位置、大小跟他平滑版那张一样（CALM 的眼皮），眉毛、墨道、嘴也在原来的地方 */
function visage(g, C, A, P) {
  const st = A.s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "plunge" || st === "skill" || (S.a && S.a.show && S.a.show.t < 0.7), ready = !!A.s.glow && !down && !ouch, bl = (S.an + 0.7) % 4.6, blink = !act && bl < 0.14, open = down || ouch || blink ? 0 : A.s.eyes != null ? A.s.eyes : 1, x = 8.6, y = -67.4, ink = "#1b1830";
  g.save(); g.beginPath(); g.arc(2, -67, 11, 0, 7); g.clip(); fill(g, shade(C.skin, "#5a2a26", 0.22), "M-10 -72Q2 -68.6 14 -71.4L14 -82L-10 -82Z"); g.globalAlpha *= 0.2; fill(g, P.lamp[0], "M-10 -66Q-5 -57 4 -55.4L4 -52L-12 -52Z"); g.restore(); /* 刘海底下一道影子；灯在背后，下巴边上映着一点 */
  wisps(g, P.eye, 1.5, open < 0.35 ? "M7.4 -66.2Q3.4 -66 1.6 -69.2" : "M7.2 -67.4Q3.8 -67 1.8 -70.2"); /* 眼尾那一笔 */
  if (open < 0.35) line(g, ink, 1.4, ouch ? `M${x - 2.6} ${y - 0.9}L${x + 0.6} ${y + 0.5}L${x - 2} ${y + 1.7}` : `M${x - 2.6} ${y + 0.5}Q${x} ${y + 1.8} ${x + 2.2} ${y + 0.4}`);
  else {
    const w = 1.8, h = 2.4, b = act ? 0.8 : ready ? 0.58 : 0.42, f = act ? 0.84 : ready ? 0.62 : 0.46, up = act ? 0.8 : 0.4, ab = Math.asin(b), af = Math.asin(f), p = [x - w * cos(ab), y - h * b], q = [x + w * cos(af), y - h * f], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - up * 1.1];
    if (ready || act) glow(g, P.lamp[0], x, y + 0.6, 5, ready ? 0.4 : 0.26);
    g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, -af, PI + ab); g.quadraticCurveTo(m[0], m[1], q[0], q[1]); g.fillStyle = ink; g.fill(); g.clip(); g.fillStyle = shade(ink, P.lamp[0], ready ? 0.85 : 0.6); g.beginPath(); g.ellipse(x + 0.1, y + h * 0.7, w * 0.8, h * 0.42, 0, 0, 7); g.fill(); g.restore();
    dot(g, "rgba(255,255,255,0.92)", x + w * 0.32, y - (act ? 0.7 : 0.05), 0.64); g.strokeStyle = ink; g.lineWidth = 1.05; g.beginPath(); g.moveTo(p[0] - 1.2, p[1] + 0.1); g.quadraticCurveTo(m[0], m[1], q[0] + 0.4, q[1] + 0.2); g.stroke();
  }
  const by = ouch ? 0.7 : act ? -0.7 : down ? 0.5 : 0, bt = ouch ? -0.7 : act ? 0.3 : 0; seg(g, C.hair, 1.4, [x - 3, -71.3 + by - bt], [x + 2.4, -71.9 + by + bt]);
  line(g, "#3a3f58", 1.6, "M1.6 -61.6L4.8 -63"); /* 腮上那道墨 */
  line(g, "rgba(110,50,46,0.75)", 1.1, ouch ? "M6.4 -59.6Q8 -61 10 -60" : ready ? "M6 -60.6Q8.4 -59.9 10.3 -61.2" : down ? "M6.2 -60.2L9.6 -60" : "M6 -60.4L10 -60.6");
}

/* ---------- 竹竿 ----------
   长短跟他那支大笔一样。竿头一个小铁钩，吊着下一个上场的影子（打出去的那一下手里就空了） */
const NEXT = ["soldier", "horse", "general"];
function pole(g, tip, tail0) { const tail = Math.round(tail0 * 2) / 2; /* 取到半格：长短一直在变，不取整每一种都要存一条线 */
  const P = S.P, B = P.bamboo, y0 = 17 - tail, y1 = tip - 1; g.shadowBlur = 0; line(g, P.line, 5.6, `M0 ${y0}L0 ${y1}`); line(g, B[0], 3.6, `M0 ${y0}L0 ${y1}`); line(g, B[1], 1.1, `M-0.9 ${y0 + 1}L-0.9 ${y1 - 1}`);
  for (let y = y0 + 8; y < y1 - 3; y += 12.5) { line(g, P.line, 1.6, `M-2.6 ${y}L2.6 ${y}`); line(g, B[1], 0.9, `M-2 ${y + 1.4}L2 ${y + 1.4}`); }
  line(g, P.red[0], 4.4, `M0 ${y1 - 6}L0 ${y1 - 2.4}`); line(g, P.gold[1], 1, `M-2 ${y1 - 6.4}L2 ${y1 - 6.4}M-2 ${y1 - 2}L2 ${y1 - 2}`); line(g, P.line, 3.2, `M0 ${y1}Q0 ${y1 + 5} 4 ${y1 + 4}`); line(g, P.gold[0], 1.5, `M0 ${y1}Q0 ${y1 + 5} 4 ${y1 + 4}`);
}

addLooks({
  "meimo-shadow": { thin: true, th: "shadow",
    whole(g, C, A) { /* 不接管画法，只把整个人压扁、扭一下：皮影是薄薄一片 */
      const s = A.s, a = s.shadow || null, B = palOf(C), L = (a && a.L) || L0, k = L.big > 0.5 ? 2 : L.form, P = dress(B, k), down0 = s.st === "ko" || s.st === "dead"; S = { P, B, k: down0 ? 0 : k, L, a, an: A.an, A, C, down: down0 }; if (cuffs) cuffs.col = P.green[0];
      if (!down0 && (L.jolt > 0.01 || (a && a.slim > 0.01))) { const u = Math.max(sin(PI * min(1, (1 - L.jolt) * 1.35)) * (L.jolt > 0.01 ? 1 : 0), a ? a.slim : 0); g.transform(1 - 0.9 * u, 0, 0.03 * u * sin(A.an * 60), 1, 0, 0); } /* 首领来了：侧过身，薄成一条线 */ if (S.a && s.t != null) { const t = s.t; if (s.st === "hurt") { const k = Math.exp(-t * 7) * cos(t * 46); g.transform(1 - 0.55 * Math.abs(k), 0.1 * k, -0.16 * k, 1, 0, 0); } else if (s.st === "stun") g.transform(1 - 0.06 * Math.abs(sin(A.an * 9)), 0, 0.05 * sin(A.an * 9), 1, 0, 0); else if (s.st === "dodge") { const k = min(1, t / 0.2); g.transform(0.34 + 0.66 * Math.abs(cos(PI * k)), 0, 0, 1, 0, 0); } }
      S.spare = !!a && !(s.st === "attack") && !S.k && !(L.air > 0.3) && !(L.led > 0.5) && !["ko", "dead", "hurt", "stun", "dodge"].includes(s.st); this.leg = [P.black[0], 5.4, P.black[2], P.gold[0]]; return false;
    },
    leg: ["#33201d", 5.4, "#170d0d", "#e2a23c"], arm: (C) => { const P = palOf(C); return (cuffs = { col: P.green[0], w: 5.8, wide: 6.4, trim: P.gold[1] }); }, /* 袖子最先问，换了行当的颜色在 whole 里再改 */
    back(g, C, A) {
      const P = S.P, L = S.L, B = S.B, down = A.s.st === "ko" || A.s.st === "dead", air = (A.s.st === "jump" || L.upDash) && A.s.ground === false ? L.air : 0;
      if (air > 0.05) { /* 幕后那双大手：捏着三根竹签把他挑起来。第二跳一抖，手往上一送 */ upright(g, A, [0, -40]); const up = 26 * L.tug, wob = sin(A.an * 7) * 3, hs = [[-25 + wob, 96 - up], [23 - wob * 0.6, 102 - up * 0.8]]; rod(g, B, [-13, -4], [hs[0][0] + 1, hs[0][1] - 18], air); rod(g, B, [2, -14], [hs[0][0] + 7, hs[0][1] - 13], air); rod(g, B, [16, -8], [hs[1][0] - 1, hs[1][1] - 18], air); bigHand(g, B, hs[0][0], hs[0][1], air, 1, -0.1); bigHand(g, B, hs[1][0], hs[1][1], air, -1, 0.12); g.restore(); }
      if (L.led > 0.01 && !down) { /* 第二套走路：骑着皮影马 */ const k = L.led, gy = -(A.P.y || 0), r = L.run * L.mv, b = S.a ? S.a.buck || 0 : 0; g.save(); g.globalAlpha *= min(1, k * 1.5); glow(g, B.lamp[0], 2, gy - 30, 56, 0.4 * k); const Y = gy + 1 - 3 * r - 5 * Math.abs(b) + 20 * (1 - k); for (const [x, e] of [[-20, -30], [22, 18]]) { seg(g, B.line, 3, [x, Y - 26], [e, Y + 15]); seg(g, B.bamboo[0], 1.6, [x, Y - 26], [e, Y + 15]); } puppet(g, B, "horse", 3, Y, 1.16, { rot: b * (0.06 + 0.07 * r), up: 20, sx: 1 + (0.03 + 0.06 * r) * b }); g.restore(); }
      if (S.k === 1) { const p = A.T(-8, -47); banners(g, P, p, A.P.lean, A.an, A.run * (A.back ? -1 : 1), min(1, L.formAt / 0.16)); return; } /* 大将：书换成四面靠旗 */ /* 竹签子：一根在后背，一根从后手上挑出去，越往外越淡 */
      if (!down) { const n = A.T(-6, -50), w = 0.1 * sin(A.an * 2.1), run = A.run * (A.back ? -1 : 1), f = (p, an, l) => { const e = go(p, an, l), G = g.createLinearGradient(p[0], p[1], e[0], e[1]); for (const [c, k] of [[P.line, 3.1], [P.bamboo[0], 1.7]]) { const H = g.createLinearGradient(p[0], p[1], e[0], e[1]); H.addColorStop(0, c); H.addColorStop(0.55, c); H.addColorStop(1, c + "00"); seg(g, H, k, p, e); } void G; }; f(n, D + 0.62 + w + run * 0.35, 58); }
      strand(g, A, P.red[0], A.H(-8, -80), A.P.hairA - 0.3, 19, 3, 2.4, { wave: 0.2 });
      if (S.k === 2) return; /* 军师不背书 */ const p = A.T(-17, -45), q = A.T(-17, -55); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]) + D - 0.08); /* 那摞书还背着，也是皮子剪的，书页透光 */
      line(g, P.line, 3, "M-8 -12.8L7.2 -12.8L7.2 15L-8 15Z"); line(g, P.rim, 1.1, "M-9 -13.6L8 -13.6M-9.2 -13.4L-9.2 15.6L8 15.6");
      for (const [y, h, c] of [[8, 6, P.green], [2, 5, P.gold], [-4.6, 6, P.red], [-11.4, 6, P.black]]) { g.fillStyle = c[2]; g.fillRect(-7.6, y - 0.6, 14.4, h + 1.2); g.fillStyle = c[0]; g.fillRect(-7.6, y, 14, h); g.fillStyle = P.lamp[1]; g.fillRect(-6.4, y + 1.6, 11.2, h - 3.2); }
      fill(g, "#1a1012", "M-8.6 -12.6L0 -12.6L-1.6 -9L-4 -9.4L-5.4 -5.6L-8.6 -5.4Z"); line(g, P.lamp[0], 1.1, "M0 -12.4L-1.6 -8.8L-4 -9.2L-5.4 -5.4"); seg(g, P.bamboo[1], 1.8, [0.4, -12.4], [0.4, 14.6]); g.restore();
    },
    off(g, C, A, h) { const P = S.P; if (A.s.st === "ko" || A.s.st === "dead" || S.L.air > 0.3) return; const e = go(h, D + 0.95 + 0.12 * sin(A.an * 2.4 + 1), 40); for (const [c, k] of [[P.line, 2.8], [P.bamboo[0], 1.5]]) { const H = g.createLinearGradient(h[0], h[1], e[0], e[1]); H.addColorStop(0, c); H.addColorStop(0.5, c); H.addColorStop(1, c + "00"); seg(g, H, k, h, e); } },
    skirt(g, C, A) {
      const P = S.P, W = A.s.ground === false && !S.down ? S.L.air : 0; /* 在天上下摆往上掀，露出两条腿 */ skirt(g, A, P.line, { len: 22.2 - 7 * W, out: 3.6 + 1.6 * W, x0: -11.6, x1: 12.6, shade: false }); const K = skirt(g, A, P.red[0], { len: 21 - 7 * W, out: 2.4 + 1.6 * W, folds: null, trim: [P.gold[0], 1.9], shade: false }), q = (L, c) => { g.fillStyle = c; g.beginPath(); L.forEach(([t, k], i) => { const p = K.at(t, k); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); };
      q([[0, 0], [0.34, 0], [0.34, 0.96], [0, 0.96]], P.red[2]); q([[0.66, 0], [1, 0], [1, 0.96], [0.7, 0.96]], shade(P.red[0], P.red[1], 0.5));
      q([[0, 0.6], [0.17, 0.54], [0.34, 0.6], [0.5, 0.54], [0.67, 0.6], [0.84, 0.54], [1, 0.6], [1, 0.95], [0.67, 0.97], [0.34, 0.97], [0, 0.95]], P.green[0]); q([[0, 0.6], [0.17, 0.54], [0.34, 0.6], [0.34, 0.97], [0, 0.95]], P.green[2]); /* 下摆一圈绿的，边是云头 */
      g.strokeStyle = P.gold[1]; g.lineWidth = 1.1; g.beginPath(); [[0, 0.6], [0.17, 0.54], [0.34, 0.6], [0.5, 0.54], [0.67, 0.6], [0.84, 0.54], [1, 0.6]].forEach(([t, k], i) => { const p = K.at(t, k); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); K.fold(0.34, P.line, 0.9, 0.05, 0.95); K.fold(0.7, P.line, 0.9, 0.05, 0.95);
      const ang = K.at(0.5, 0.9), top = K.at(0.5, 0.1), r = Math.atan2(ang[1] - top[1], ang[0] - top[0]) - D; for (const [t, k, z] of [[0.17, 0.78, 2.9], [0.52, 0.76, 3.5], [0.86, 0.78, 2.9]]) { const p = K.at(t, k); plum(g, P.lamp[1], p[0], p[1], z, r); }
      if (S.L.low > 0.05) { const u = min(1, S.L.low), cutOut = (L2, c) => { g.beginPath(); L2.forEach(([t, k], i) => { const p = K.at(t, k); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fillStyle = c; g.fill(); }; cutOut([[0.24, 1.1], [0.3, 1 - 0.5 * u], [0.35, 1 - 0.3 * u], [0.41, 1.1]], "#1a0c08"); cutOut([[0.27, 1.1], [0.303, 1 - 0.36 * u], [0.345, 1 - 0.18 * u], [0.38, 1.1]], P.lamp[1]); if (S.L.low > 1) { const w = S.L.low - 1; cutOut([[0.7, 1.1], [0.74, 1 - 0.34 * w], [0.8, 1 - 0.52 * w], [0.86, 1 - 0.26 * w], [0.92, 1.1]], "#1a0c08"); cutOut([[0.74, 1.1], [0.765, 1 - 0.2 * w], [0.8, 1 - 0.38 * w], [0.845, 1 - 0.14 * w], [0.88, 1.1]], P.lamp[0]); } } /* 残血：下摆裂开、烧掉一块，灯光从后头漏出来 */
      if (S.k === 1) { scales(g, P, K.at); return; } if (S.k === 2) { trigram(g, P, K.at); return; }
      for (const [t, k] of [[0.52, 0.26], [0.86, 0.3], [0.18, 0.3]]) { const a = K.at(t - 0.09, k), b = K.at(t, k + 0.16), c = K.at(t + 0.09, k); g.strokeStyle = P.lamp[1]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0], b[1], c[0], c[1]); g.stroke(); }
    },
    torso(g, C) {
      const P = S.P, B = "M-10.4 -27L-9 -56L10 -56L11.6 -27Z"; line(g, P.line, 2.6, B); line(g, P.rim, 0.9, "M-11.8 -27L-10.4 -56.6"); hide(g, P.red, B, -11, 12); fill(g, "#efe6d2", "M-1 -56L9 -56L4 -43Z"); line(g, P.black[0], 2, "M9 -56L-4 -36M-1 -56L4.6 -45"); line(g, P.gold[1], 0.8, "M10.4 -55.6L-2.4 -36.4");
      plum(g, P.lamp[1], 6.6, -44.4, 3.1); line(g, P.lamp[1], 1.2, "M-7.6 -49Q-4.6 -51 -4.4 -47.6Q-5 -45.6 -7 -46.4M-7.8 -42.4Q-5.6 -40.4 -3.6 -42.2"); /* 胸口一朵梅花，后背一卷云 */
      fill(g, P.black[0], "M-10.8 -36h22.6v5.8h-22.6z"); fill(g, P.gold[0], "M-10.8 -36h22.6v1.2h-22.6zM-10.6 -31.4h22.6v1.2h-22.6z"); fill(g, P.lamp[1], "M-7 -34h2.2v1.8h-2.2zM-2.6 -34h2.2v1.8h-2.2z"); fill(g, P.red[2], "M5.6 -31l4 0l1.4 10.4l-3.8 0.8z"); fill(g, P.gold[1], "M3.4 -36.4h5.4v6.6h-5.4z"); plum(g, P.red[0], 6.1, -33.1, 2.4);
      if (!S.k) line(g, P.bamboo[1], 1.7, "M-8.6 -55L10 -37"); else if (S.k === 1) { line(g, P.line, 9, "M-6 -47.4a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"); dot(g, P.line, 1, -46, 8); dot(g, P.gold[1], 1, -46, 6.6); dot(g, P.red[0], 1, -46, 5); plum(g, P.lamp[2], 1, -46, 4.4); } /* 护心镜 */ tornHide(g, P, S.L.cut, S.an);
    },
    head(g, C, A) {
      const P = S.P, H = (k) => g.drawImage(hairPic(P, k), -22, -96, 48, 46), down = A.s.st === "ko" || A.s.st === "dead"; if (S.k) { const u = 1 - min(1, S.k === 2 ? Math.max(0, S.L.big - 0.5) * 2 : S.L.formAt / 0.12); line(g, P.line, 1.6, "M-9 -67a11 11 0 0 0 22 0"); H("t"); face(g, C); if (S.k === 1) warFace(g, P); visage(g, C, A, P); if (S.k === 2) H("t"); g.translate(0, -14 * u); if (S.k === 1) helm(g, P, A.an, A.run); else lunCap(g, P); return; } if (!down) H("r"); H("b"); line(g, P.line, 1.6, "M-9 -67a11 11 0 0 0 22 0"); face(g, C); visage(g, C, A, P); H("t");
      line(g, P.line, 3.2, "M-15.6 -86.4L0.6 -77.4"); line(g, P.bamboo[0], 1.9, "M-15.6 -86.4L0.6 -77.4"); line(g, P.bamboo[1], 0.7, "M-14.8 -86.6L0 -78.4"); fill(g, "#efe6d2", "M-15 -87.6L-20.4 -89.8L-16.6 -85Z"); dot(g, P.line, -2.2, -79, 2.4); dot(g, P.red[0], -2.2, -79, 1.7); dot(g, P.gold[1], -2.5, -79.4, 0.6); /* 别头发的小笔 */
    },
    weapon(g, C, tip, pose) { pole(g, tip, (pose && pose.tail) ?? 15); if (S.k === 1) glaive(g, S.P, tip);
      if (!S.spare) return; const a = S.a, id = NEXT[a.next % 3], ang = S.A.P.wpn + S.A.P.lean - D, play = a.act && a.act.id === "tease" ? a.act.w : 0, hot = a.ready || play > 0.5 ? 1 : 0, w = 0.1 * sin(S.an * 2.6) + 0.1 * hot * sin(S.an * 7) - S.A.run * 0.5; /* 吊着的影子：竿子怎么转它都往下垂 */
      g.save(); g.translate(3.6, tip + 3); g.rotate(-ang); g.translate(4, 0); const L = 7 - hot * 3 * Math.abs(sin(S.an * 7)); seg(g, S.P.line, 1.3, [0, 0], go([0, 0], D + w, L)); const p = go([0, 0], D + w, L); g.translate(p[0], p[1]); g.rotate(w); const z = { soldier: 0.3, horse: 0.27, general: 0.25 }[id] * (1 + 0.55 * play), h = { soldier: 62, horse: 52, general: 74 }[id]; puppet(g, S.P, id, 0, h * z, z, { flat: true }); g.restore();
    },
    hold(g, C, A) { /* 胳膊肘、手腕上的铆钉 */ const sho = A.T(2, -51), e = go(sho, A.P.fa1 + A.P.lean, 11); rivet(g, e[0], e[1], 1.5); plum(g, S.P.lamp[1], ...mix(sho, e, 0.55), 2.2); if (S.down) return; const L = S.L, B = S.B;
      if (S.k === 2) { const q = A.H(8.6, -57.6); longBeard(g, S.P, q[0], q[1], A.an, 0.05 * sin(A.an * 1.7) + A.run * 0.42 * (A.back ? -1 : 1) + 0.5 * L.air * (L.fall - 0.4) - 0.12); } /* 军师的长髯，垂在最外面 */
      if (S.k === 2 && A.s.st !== "attack") { const o = A.T(-3, -50), b1 = A.P.ba1 + A.P.lean, b2 = A.P.ba2 + A.P.lean, h = go(go(o, b1, 11), b2, 11); fan(g, S.P, h[0], h[1], 0.34 + 0.2 * sin(A.an * 2.6), 0.94); dot(g, C.skin, h[0], h[1], 2.9); } /* 羽扇慢慢摇 */
      const c = S.a && S.a.act; if (c && c.w > 0.4 && c.id === "paint") { const h = frontHand(A), q = go(h, -2.5, 9); seg(g, B.line, 2.6, h, q); seg(g, B.bamboo[0], 1.4, h, q); dot(g, B.red[0], q[0], q[1], 1.7); dot(g, C.skin, h[0], h[1], 2.8); } /* 拿小笔给自己补颜色 */
      if (L.hide > 0.02 && (A.s.st === "idle" || A.s.st === "run")) rock(g, B, 21 - (A.P.x || 0), 2 - (A.P.y || 0), L.hide, A.an); /* 躲在布景石头后面 */ },
    cap(g) { const P = S.P; fill(g, P.line, "M-6.4 3.4Q-8 -7 0 -7.6Q7.6 -7 6.2 3Q0 6.6 -6.4 3.4Z"); fill(g, P.gold[0], "M-5.2 2.4Q-6.6 -5.8 0 -6.4Q6.2 -5.8 5 2Q0 5 -5.2 2.4Z"); fill(g, P.green[0], "M-3.8 1.4Q-4.8 -4.4 0 -5Q4.6 -4.4 3.7 1.1Q0 3.4 -3.8 1.4Z"); rivet(g, 0, -0.8, 1.7); } }
});
