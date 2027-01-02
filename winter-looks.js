/* 冬天的皮肤（2026-12-28，站长：「先搞皮肤比较不错」）。骨架、动作、判定都不动，只换样子；画法和 rig-looks.js 一样，坐标见那边最上面。
   这里是喜灵的「糖霜」，登记名 xiling-winter，皮肤代号 winter（skins.js 的 SKIN_INFO）。2027-01-02 升成限定：什么时候换成姜饼人（F = 1）、雪人（F = 2），记在 winter-candy-fx.js；新加的画法在 winter-candy.js；闲材的「雪兔」在 winter-hare.js。糖拐杖、铃铛画在 xiling.js（th = "winter"），手里的、插在地上的、丢出去的都跟着换。 */
import { addLooks, tone, fill, line, dot, shaded, strand, skirt, face, SHADE } from "./rig-looks.js?v=1798858842";
import { caneShape } from "./xiling.js?v=1798858842";
import { driftFx, gift, sweet, RAGW } from "./winter-fx.js?v=1798858842";
import { ballOf } from "./classic.js?v=1798858842";
import { GINGER, SNOWY, CANDYC, cookieBody, cookieHip, cookieHead, snowball, snowLow, snowMid, snowHead, topHat, twigHand, stripes, bubble, gumFace, sackBack, sackFront, hole, patch, icicles, plaster, surprise, fairy } from "./winter-candy.js?v=1798858842";
import { jack, POPPED, SNEEZE } from "./winter-candy-fx.js?v=1798858842";
import { upright } from "./limited.js?v=1798858842";

const path = (() => { const m = new Map(); return (d) => { let p = m.get(d); if (!p) m.set(d, p = new Path2D(d)); return p; }; })();
function rags(g, x, y, w, h, z) {
  const X = (r, c) => x + c * z + (r % 2) * z * 0.5; for (let r = 0; r * z < h; r++) for (let c = -1; c * z < w; c++) { g.fillStyle = RAGW[(r * 3 + c * 2 + 16 + (r % 3)) % 8]; g.fillRect(X(r, c), y + r * z, z + 0.4, z + 0.4); }
  g.strokeStyle = "rgba(255,248,232,0.9)"; g.lineWidth = 0.9; g.setLineDash([2, 1.8]); g.beginPath(); for (let r = 0; r * z < h; r++) { g.moveTo(x, y + r * z); g.lineTo(x + w, y + r * z); for (let c = 0; c * z < w; c++) { g.moveTo(X(r, c), y + r * z); g.lineTo(X(r, c), y + r * z + z); } } g.stroke(); g.setLineDash([]);
}
const FUR = "#fff8ec", FURD = "#ddd0c4", LEG = ["#4b3a3a", 5.6, "#8a5a36", FUR], SLEEVE = { col: "#c23f3f", w: 6.4, cuff: FUR };
/* 一条毛边：一团一团挨着，下面垫一层暗的 */
function fur(g, pts, r) { for (const [c, d, k] of [[FURD, 1.1, 1.08], [FUR, 0, 1]]) for (const [x, y] of pts) dot(g, c, x, y + d, r * k); }
const along = (at, n) => Array.from({ length: n }, (_, i) => at(i / (n - 1)));
/* 一片冬青：两片叶子三颗果 */
function holly(g, x, y, k = 1) { g.save(); g.translate(x, y); g.scale(k, k); for (const a of [-2.5, -0.5]) { g.save(); g.rotate(a); g.fillStyle = "#2f7a4c"; g.fill(path("M0 0Q1.6 -3.4 3.4 -2Q4.6 -4 6.2 -1.9Q7.8 -2 8.8 0Q7.8 2 6.2 1.9Q4.6 4 3.4 2Q1.6 3.4 0 0Z")); line(g, "#8fd09a", 0.7, "M1 0L7.6 0"); g.restore(); } for (const [a, b] of [[-1.5, 0.6], [1.6, 0.7], [0.1, -1.7]]) { dot(g, "#d3332f", a, b, 1.75); dot(g, "#ffd2c4", a - 0.5, b - 0.6, 0.55); } g.restore(); }

/* 背在背后的礼物袋（站长：「披风可以改成圣诞老人那种装袋子的」）：拿百衲衣的布缝的，袋口扎着绳，露出礼物、糖和小拐杖。
   停下时垂着，跑起来往后荡，落脚、晃动时鼓一下瘪一下 */
const SACK = "M-5.4 0Q-9 5 -17 11Q-27 20 -25.6 34Q-23 47 -4 48Q17 48.6 22.4 36Q26 21 14.6 10.6Q8 5 5.4 0Z";
function sack(g, A, c) {
  const n = A.T(-20, -58), sw = Math.sin(A.an * (3 + A.run * 9)), a = Math.min(2.25, Math.max(1.66, 1.7 + (A.P.cloak - 1.9) * 0.45 + A.P.lean * 0.4)) + sw * (0.03 + 0.07 * A.run), b = 1 + 0.035 * Math.sin(A.an * (3 + A.run * 9) + 1.2) * (1 + A.run); const q = A.T(-6, -55); for (const [c, w] of [["#8a5a14", 4], ["#f0c95a", 2.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(n[0], n[1]); g.quadraticCurveTo((n[0] + q[0]) / 2, n[1] - 3, q[0], q[1]); g.stroke(); }
  g.save(); g.translate(n[0], n[1]); g.rotate(a - Math.PI / 2); g.scale(0.98 * b, 0.98 / b);
  g.save(); g.translate(0, -3); g.rotate(sw * 0.05); g.lineCap = "round"; const hook = path("M-6 2L-9 -15A4.6 4.6 0 0 0 -18 -14"); g.strokeStyle = "#7d2430"; g.lineWidth = 5.4; g.stroke(hook); g.strokeStyle = "#fffaf2"; g.lineWidth = 3.8; g.stroke(hook); g.strokeStyle = "#d8393c"; g.setLineDash([2.6, 3]); g.lineCap = "butt"; g.stroke(hook); g.setLineDash([]); gift(g, 1, -9, 6.6, -0.2, 1, 1); sweet(g, 8, -6, 3.8, 0.9, 1, 0); g.restore();
  g.lineJoin = "round"; g.strokeStyle = "#4a1a28"; g.lineWidth = 2.6; g.stroke(path(SACK)); g.save(); g.clip(path(SACK)); rags(g, -30, -2, 62, 54, 11); g.fillStyle = "rgba(24,8,24,0.26)"; g.fill(path("M-30 12Q-12 44 24 40L30 60L-34 60Z")); g.fillStyle = "rgba(255,255,255,0.16)"; g.beginPath(); g.ellipse(7, 21, 8, 11, -0.4, 0, 7); g.fill(); line(g, "rgba(40,10,24,0.45)", 1.5, "M-3 2Q-7 9 -12.4 14M0 2Q0 9 -1.4 15M3 2Q6 8 10 12.6"); g.restore();
  if (c) { const q = c.L.cut[0]; if (q.v === 1) hole(g, -10, 31, A.an); else if (q.v === 2) patch(g, -10, 31); if (c.lit > 0.02) fairy(g, c.lit, A.an); } /* 残血破个洞，补好是一块糖霜星星；大招好了亮一串小彩灯 */
  fill(g, RAGW[0], "M-5 1Q-11 -5 -8.6 -8Q-4 -5.4 -1 -8.4Q3 -5 8 -8Q11 -4 5 1Z"); line(g, FURD, 1.2, "M-8.6 -8Q-4 -5.4 -1 -8.4Q3 -5 8 -8"); line(g, "#8a5a14", 4.2, "M-6 1.4L6 1.4"); line(g, "#f0c95a", 2.6, "M-6 1.4L6 1.4"); line(g, "#f0c95a", 1.7, "M4 2Q9 6 7.4 11M3 2Q4.6 7 2 11.6"); dot(g, "#ffcf4d", 7.4, 12, 2.2); g.restore();
}

const L0 = { low: 0, cut: [{ v: 0, k: 9 }, { v: 0, k: 9 }], form: 0, formAt: 9, big: 0, led: 0, air: 0, hide: 0, jolt: 0, mv: 0, run: 0, step: 0 }; /* 还没开始记的时候（头像、商店的小图） */
let M = { c: null, L: L0, F: 0, mood: "" }; /* 这一个人这一帧：记着的东西、哪个形态、什么表情 */
const DOWN = new Set(["ko", "dead"]);
function look(s) { /* 袖子最先问，就从这里开始认人 */
  const c = s && s.candy ? s.candy : null, L = (c && c.L) || L0, st = s ? s.st : "", down = DOWN.has(st), F = down ? 0 : L.big > 0.5 ? 2 : L.form; M = { c, L, F, down, act: c && c.act && st === "idle" ? c.act : null, air: s && st === "jump" && s.ground === false && c ? c.blow : 0, still: st === "idle" || st === "run" }; const t = M.act ? M.act.t : 0, id = M.act ? M.act.id : "";
  M.mood = down ? "" : c && c.gum > 0.16 ? "gum" : M.air > 0.05 ? "blow" : L.jolt > 0.05 || L.hide > 0.5 ? "wide" : id === "sneeze" ? (t < SNEEZE ? (t > 0.25 ? "ah" : "") : t < SNEEZE + 0.5 ? "achoo" : "") : id === "gift" ? (t < POPPED ? "wide" : "laugh") : id === "won" ? "laugh" : id === "lick" ? "lick" : id === "snowman" && t > 3 ? "laugh" : L.low > 1.05 && M.still ? "cold" : ""; return M;
}
/* 眼睛、嘴：平时眯着眼笑 */
function mug(g, m, an) {
  const INK = "#4a2c1a", LIP = "#5a3a22"; if (m === "wide" || m === "blow" || m === "ah") { dot(g, INK, 8.2, -67.8, m === "wide" ? 2.5 : 2); dot(g, "#ffffff", 9, -68.8, 0.85); if (m === "wide") line(g, INK, 1.4, "M5.2 -73.4Q8 -75.6 11 -73.4"); } else if (m === "achoo") line(g, INK, 1.9, "M5.6 -69.8L10 -67.4L5.4 -65.2"); else if (m === "cold") { line(g, INK, 1.8, "M5.6 -67.2L10.6 -67.6"); line(g, INK, 1.3, "M5 -71.4L10.6 -70.2"); } else line(g, INK, 1.8, "M5.4 -66.4Q8 -70.4 10.4 -66.4");
  if (m === "laugh") { fill(g, "#6a2420", "M4.6 -62.2Q8.6 -61 12.4 -62.4Q12 -56.8 8.4 -56.8Q5.2 -57 4.6 -62.2Z"); fill(g, "#f07a72", "M6.2 -58.6Q8.6 -60.2 10.8 -58.8Q10 -56.8 8.4 -56.8Q6.8 -57 6.2 -58.6Z"); } else if (m === "blow") dot(g, "#c2477e", 11, -61.4, 1.9); else if (m === "wide") dot(g, "#6a2420", 9.4, -60.8, 1.7); else if (m === "ah") { g.fillStyle = "#6a2420"; g.beginPath(); g.ellipse(9.2, -60.4, 2.4, 2.9, 0, 0, 7); g.fill(); } else if (m === "achoo") line(g, "#6a2420", 2.2, "M8 -60.6L12.4 -60"); else if (m === "cold") line(g, LIP, 1.4, Math.floor(an * 16) % 2 ? "M5.8 -60L7.4 -61.2L9 -59.8L10.6 -61.2L12 -60" : "M5.8 -61L7.4 -59.8L9 -61.2L10.6 -59.8L12 -61"); else if (m === "lick") { line(g, LIP, 1.4, "M6 -60.8Q8.8 -57.8 11.6 -61.4"); g.fillStyle = "#f07a92"; g.beginPath(); g.ellipse(12.4, -60 - 1.6 * Math.sin(an * 7.4), 3.4, 1.9, -0.5, 0, 7); g.fill(); } else line(g, LIP, 1.4, "M6 -60.8Q8.8 -57.8 11.6 -61.4");
}

addLooks({
  "xiling-winter": { under: true, th: "winter", hand: "#3f7a5c", /* 毛线帽、毛领红短袄、冬天配色的百衲披肩、松绿的连指手套 */
    leg: LEG, arm(C, ch, s) { const F = look(s).F; this.leg = F === 1 ? GINGER.leg : F === 2 ? SNOWY.leg : LEG; this.hand = F === 1 ? GINGER.hand : F === 2 ? SNOWY.hand : "#3f7a5c"; return F === 1 ? GINGER.arm : F === 2 ? SNOWY.arm : SLEEVE; },
    back(g, C, A) {
      driftFx(g, A.an, A.run); const an = A.P.cloak + A.P.lean * 0.5, { c, L, F } = M, gy = -(A.P.y || 0), hid = M.still ? L.hide : 0, lift = hid > 0.05 ? L.mv * Math.abs(Math.sin(L.step * 0.5)) : 0;
      if (c && M.still && L.led > 0.05 && L.run * L.mv > 0.5) snowball(g, -(A.P.x || 0), gy - c.ball * Math.min(1, L.led * 1.4), c.ball * Math.min(1, L.led * 1.4), c.roll); /* 站在雪球上 */
      if (hid > 0.05) { g.save(); g.translate(0, gy - 15 * lift); sackBack(g, hid, 1 + 0.06 * lift - 0.05 * (1 - lift) * L.mv); g.restore(); }
      if (F) return; /* 姜饼人、雪人不背袋子 */
      if (!A.s.sack && hid < 0.3) sack(g, A, c); /* 百衲衣那一下，袋子忙着装人，不在背上；钻进去了也不在 */
      for (const [x, y, r] of [[-8.6, -61, 6], [-12, -66.4, 5.6], [-6, -57.6, 4.6]]) { const p = A.H(x, y); dot(g, tone(C.hair, -0.16), p[0], p[1], r); }
      strand(g, A, "#8f2b38", A.T(-6, -52), an + 0.24, 21, 5.4, 6, { wave: 0.2, ph: 0.7 }); /* 围巾甩在身后的那一头 */
    },
    skirt(g, C, A) { const { c, L, F } = M; if (F === 1) { cookieHip(g, skirt(g, A, GINGER.arm.col, { len: 8.4, out: 3, x0: -11, x1: 12.4 })); } else if (F === 2) { g.save(); g.translate(0, L.mv > 0.3 ? 0 : -(A.P.y || 0) * 0.5); snowLow(g, A.an, L.low > 1 ? L.low - 1 : 0); g.restore(); } if (c && M.still && L.led > 0.05 && L.run * L.mv <= 0.5) { const r = c.ball * Math.min(1, L.led * 1.4); snowball(g, r + 9 - (A.P.x || 0), -(A.P.y || 0) - r, r, c.roll); } if (F) return; const S = skirt(g, A, "#c23f3f", { len: 13, out: 3.4, x0: -10.4, x1: 11.4 }); S.fold(0.42, "#8f2b38", 1.4, 0.2, 0.9); S.fold(0.7, "#8f2b38", 1.4, 0.2, 0.9); fur(g, along((t) => S.at(t, 0.98), 9), 2.9); },
    torso(g, C, A) { if (M.F === 1) { cookieBody(g, M.L.low > 0.5); return; } if (M.F === 2) { snowMid(g, A.an); return; } shaded(g, "#c23f3f", "M-10.4 -28L-9.4 -56L10.4 -56L11.6 -28Z"); fur(g, along((t) => [4.4 + 0.8 * t, -51 + 12 * t], 5), 2.2); fill(g, "#5b3a26", "M-11 -36.4h23.4v5.2h-23.4z"); fill(g, "#e8c05a", "M2.4 -37.6h6.4v7.4h-6.4z"); fill(g, "#5b3a26", "M4.2 -35.8h2.8v3.8h-2.8z"); },
    head(g, C, A) {
      const { c, L, F, mood } = M, cold = L.low > 1 && !M.down ? Math.min(1, L.low - 1) : 0, jump = c ? Math.max(0, c.hat) : 0; if (F === 1) { cookieHead(g, A.an, L.low > 1, mood === "blow" || mood === "gum" ? "" : "laugh"); return; } if (F === 2) { snowHead(g, A.an, c ? c.lol : 0, cold); topHat(g, c ? Math.abs(Math.sin(A.an * 17)) * 0.34 * c.lol + 0.5 * (1 - Math.min(1, L.formAt / 0.4)) * 0 : 0); return; }
      face(g, C); g.fillStyle = "rgba(236,104,84,0.5)"; g.beginPath(); g.ellipse(2.2, -63.4, 3, 1.9, 0, 0, 7); g.fill(); dot(g, "rgba(236,104,84,0.35)", 12.6, -64.6, 1.5); /* 冻红的脸 */ if (cold > 0) { g.fillStyle = `rgba(120,180,230,${(0.34 * cold).toFixed(2)})`; g.beginPath(); g.arc(2, -67, 11, -0.9, 1.9); g.fill(); dot(g, "rgba(226,74,64,0.75)", 12.8, -64.4, 1.9); } /* 冻得发青，鼻头通红 */
      mug(g, mood, A.an); if (mood === "gum") gumFace(g, c.gum);
      for (const [x, y, r] of [[-10, -68.6, 4.8], [-7.6, -62.8, 3.6], [-4.6, -72, 4.4], [1, -74, 3.8], [6.4, -74.2, 3.4], [11, -73, 3]]) dot(g, C.hair, x, y, r); line(g, tone(C.hair, -0.2), 1.1, "M-11.6 -66Q-8.6 -64.4 -8 -67.4M-1 -72Q1.6 -70.8 2.4 -73M7.4 -72.6Q9 -71.6 10 -73");
      /* 毛线帽：帽尖软软地往后倒，跑起来往后甩；阿嚏一声会跳起来 */
      if (jump > 0) { g.translate(-3 * Math.sin(Math.PI * jump), -11 * Math.sin(Math.PI * jump)); g.rotate(-0.16 * Math.sin(Math.PI * jump)); }
      const w = Math.sin(A.an * (3 + A.run * 6)) * (1 + A.run * 1.6), tx = -17 - A.run * 3, ty = -83 + w + A.run * -3, H = `M-12.6 -75Q-12.4 -91.6 2 -92.4Q14.4 -91.6 14.2 -75Z`, tip = `M-9 -86Q-6 -94 3 -92.6Q-8 -92.4 ${tx} ${ty}Q${tx + 3} ${ty - 6} -9 -86Z`;
      fill(g, "#c23f3f", H); g.fillStyle = "#a8333a"; g.fill(new Path2D(`M4 -92.4Q-10 -97 ${tx - 1} ${ty - 2}L${tx + 4} ${ty + 3}Q-13 -87 -9.6 -82Z`)); g.save(); g.clip(path(H)); g.fillStyle = SHADE; g.fillRect(-14, -94, 7, 20); g.strokeStyle = "rgba(255,248,232,0.95)"; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 8; i++) g[i ? "lineTo" : "moveTo"](-13 + i * 4, i % 2 ? -87 : -83.4); g.stroke(); g.restore();
      dot(g, FURD, tx, ty + 0.8, 4.9); dot(g, FUR, tx, ty, 4.6); dot(g, "#ffffff", tx - 1.2, ty - 1.4, 1.8);
      icicles(g, cold, A.an); fur(g, along((t) => [-12.4 + 26.6 * t, -75.4 - 2.2 * Math.sin(Math.PI * t)], 9), 3.3); holly(g, 8.4, -79.4, 0.86); if (L.cut[1].v === 2) plaster(g, -3.6, -83.6, -0.5);
    },
    over(g, C, A) {
      if (M.F) { if (M.F === 1) stripes(g, "#e2403f", FUR); else stripes(g, "#2f7a4c", "#e2403f"); return; }
      const d = "M-14 -43Q-15 -58.6 -2 -59L9 -59Q16 -57.4 15 -45L8 -40.4L1.4 -44.6L-5.6 -38.6Z"; fill(g, RAGW[0], d); g.save(); g.clip(path(d)); rags(g, -16, -60, 33, 23, 7.8); g.fillStyle = SHADE; g.fillRect(-16, -60, 8, 24); g.restore(); line(g, FURD, 3.8, "M-14 -42.6L-5.6 -38.2L1.4 -44.2L8 -40L15 -44.6"); line(g, FUR, 2.7, "M-14 -43L-5.6 -38.6L1.4 -44.6L8 -40.4L15 -45");
      if (!A.s.sack && !(M.still && M.L.hide > 0.3)) { line(g, "#8a5a14", 4, "M-9 -57.6Q2 -50 10.6 -39.4"); line(g, "#f0c95a", 2.5, "M-9 -57.6Q2 -50 10.6 -39.4"); } /* 袋子的背绳 */
      shaded(g, "#d8584c", "M-9.6 -59.4Q1 -53.4 13 -58.6L13.4 -53Q2 -47.6 -10 -53.6Z", -4); line(g, "#f6e2c4", 1.5, "M-4 -57L-4.6 -51.4M2.4 -55.8L2.2 -50.2M8.4 -56.8L9 -51.4"); /* 围巾 */
      dot(g, "#8a5a14", 6.4, -47.6, 3.5); dot(g, "#ffcf4d", 6.4, -48, 3.2); dot(g, "#fff3bf", 5.4, -49.2, 1); line(g, "#8a5a14", 1, "M4 -47.2h4.8M6.4 -47.2v2"); } ,
    /* 最外面一层：嘴里的泡泡糖、惊喜盒、雪人的手套、套在身上的礼物袋 */
    hold(g, C, A, h, hb) {
      const { c, L, F, act } = M; if (!c || M.down) return; if (F === 2) { twigHand(g, hb, A.T(-3, -50), 3); twigHand(g, h, A.T(2, -51), 3.7); }
      if (M.air > 0.05) { const m = A.H(11.4, -61.6); upright(g, A, m); bubble(g, (c.big ? 25 : 18) * M.air, c.big, A.an * 5, Math.sin(A.an * 11)); g.restore(); }
      if (act && act.id === "gift" && act.w > 0.35) { const m = [(h[0] + hb[0]) / 2, (h[1] + hb[1]) / 2 - 2.4]; surprise(g, m[0], m[1], act.t - POPPED, A.an, jack); dot(g, this.hand, h[0], h[1], 3); }
      const hid = M.still ? L.hide : 0; if (hid > 0.05) { const lift = L.mv * Math.abs(Math.sin(L.step * 0.5)), sq = 1 + 0.06 * lift - 0.05 * (1 - lift) * L.mv; g.save(); g.translate(0, -(A.P.y || 0) - 15 * lift); sackFront(g, hid, sq, A.an, L.cut[0].v === 1, L.cut[0].v === 2); g.restore(); if (hid > 0.7) for (const p of [h, hb]) { dot(g, "#2c5540", p[0], p[1], 3.9); dot(g, this.hand, p[0], p[1], 3.1); } } /* 两只手扒着袋口 */
      void CANDYC;
    },
    weapon: (g, C, L, q, an) => { g.shadowBlur = 0; caneShape(g, L, ballOf(q), an, false, "winter", M.down ? 0 : M.L.cut[1].v === 1 ? 2 : M.L.cut[0].v === 1 ? 1 : 0); } }
});
