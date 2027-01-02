/* 皮肤「货郎」（洛因）升限定以后加的东西（2027-01-02）：大竹蜻蜓、独轮车、两个形态的帽子长衫和家伙、残血的破帽子破箱子、藏在帽子里的八哥。
   收账 = 账房先生（form 1：瓜皮帽、藏青长衫、大算盘，镜片反光）；开课 = 教书先生（big：方巾、月白长衫、戒尺）。
   人的样子在 peddler-luoyin.js，货箱、货、八哥在 peddler-wares.js，什么时候换在 peddler-luoyin-fx.js（a.L，共用的账在 limited.js）。说明一律用块注释。 */
import { fill, line, dot, seg, pic, path, glow } from "./peddler-wares.js?v=1798857727";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v));

/* ---------- 两个形态的衣服颜色 ---------- edge 镶边，pat 绣的花样。箱子、八哥、货还是原来那套（S.B） */
const WEAR = {
  1: { a: { coat: ["#423c72", "#7169b0", "#252044"], edge: "#d9a648", pat: "#c99a45", shirt: ["#f6efdc", "#ffffff", "#cfc2a2"], sash: ["#8c2f2b", "#c4554a", "#551a1a"] }, b: { coat: ["#101b1f", "#2f5257", "#060c0e"], edge: "#63d6b2", pat: "#3a8a76", shirt: ["#a9c4bd", "#dcf2ea", "#6b857e"], sash: ["#1f5a4c", "#4bb097", "#0f322a"] } },
  2: { a: { coat: ["#dfe6ec", "#ffffff", "#9fb0c2"], edge: "#2f4672", pat: "#7f9fb8", shirt: ["#ffffff", "#ffffff", "#cdd6de"], sash: ["#2f4672", "#5d7cb0", "#1b2a48"] }, b: { coat: ["#a8c8bf", "#e6fff6", "#5f8379"], edge: "#173f38", pat: "#4f8f7e", shirt: ["#d3e4de", "#f2fff9", "#8ba79c"], sash: ["#173f38", "#3f9a82", "#0b231f"] } }
};
export const robeOf = (P, k) => { if (!k) return P; const t = WEAR[k][P.id]; return t.P || (t.P = { ...P, ...t, P: undefined, patch: [t.edge, t.edge, t.edge, t.edge], robe: k }); };

/* ---------- 大竹蜻蜓 ---------- (x, y) 是手握的地方，竿子往上。spin 转到哪，k 掏出来多少（0~1），hot 第二跳那一下 */
export function drawCopter(g, P, x, y, spin, k = 1, hot = 0) {
  if (k <= 0.03) return; const H = 45, R = (35 + 7 * hot) * k; g.save(); g.translate(x, y); g.scale(0.5 + 0.5 * k, k); g.lineCap = g.lineJoin = "round"; for (const [c, w] of P.rim ? [[P.rim, 6], [P.line, 5], [P.pole[0], 3.2]] : [[P.line, 5], [P.pole[0], 3.2]]) seg(g, c, w, [0, 9], [0, -H]); seg(g, P.pole[1], 1, [-0.8, 8], [-0.8, -H]); g.strokeStyle = P.pole[2]; g.lineWidth = 1.2; g.beginPath(); for (const Y of [-12, -26]) { g.moveTo(-1.7, Y); g.lineTo(1.7, Y); } g.stroke();
  g.translate(0, -H); g.globalAlpha *= 0.34; g.fillStyle = P.pole[1]; g.beginPath(); g.ellipse(0, 0, R, R * 0.2, 0, 0, TAU); g.fill(); g.globalAlpha /= 0.34;
  const blade = (a, col, back) => { const c = cos(a), s = sin(a) * 0.2; if (s < 0 !== back) return; const X = R * c, Y = R * s, w = 3.2 + 2.6 * abs(s) * 5, nx = -s, ny = c, n = Math.hypot(nx, ny) || 1, q = (k0, d) => [X * k0 + nx / n * d, Y * k0 + ny / n * d], p = [q(0.08, 1.4), q(0.5, w * 0.62), q(0.98, w * 0.5), q(1, -w * 0.34), q(0.45, -w * 0.5)]; const shape = () => { g.beginPath(); p.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); }; shape(); g.strokeStyle = P.line; g.lineWidth = 2.4; g.stroke(); g.fillStyle = col; g.fill(); const e0 = q(0.8, w * 0.4), e1 = q(0.8, -w * 0.3); seg(g, P.red[0], 2.6, e0, e1); };
  for (const back of [true, false]) { blade(spin, P.patch[2], back); blade(spin + PI, P.patch[1], back); if (hot > 0.15) { blade(spin * 1.3 + 1.2, P.red[1], back); blade(spin * 1.3 + 1.2 + PI, P.coat[1], back); } } dot(g, P.line, 0, 0, 3.6); dot(g, P.brass[0], 0, 0, 2.5); dot(g, P.brass[1], -0.6, -0.7, 1);
  g.strokeStyle = P.glow[2]; g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { const a = spin + i * PI; g.globalAlpha *= 0.8; g.beginPath(); g.ellipse(0, 0, R + 2.4, (R + 2.4) * 0.2, 0, a - 0.9, a - 0.12); g.stroke(); g.globalAlpha /= 0.8; } g.restore();
}
/* 桨叶扇下来的风：几道往下的弧 */
export const gustLines = (g, P, x, y, an, k) => { if (k <= 0.03) return; g.save(); g.lineWidth = 1.5; g.strokeStyle = P.glow[2]; for (let i = 0; i < 5; i++) { const u = (an * 2.6 + i * 0.2) % 1, X = x + (i - 2) * 13 + 4 * sin(i * 5), A = sin(PI * u) * 0.55 * k; if (A < 0.03) continue; g.globalAlpha = A; g.beginPath(); g.moveTo(X, y + 6 + 30 * u); g.quadraticCurveTo(X + (i - 2) * 1.6, y + 12 + 30 * u, X + (i - 2) * 3.4, y + 18 + 32 * u); g.stroke(); } g.restore(); };

/* ---------- 独轮车 ---------- (x, y) 轮子正下方的地面；roll 轮子转到哪；hx、hy 车把握在哪（相对轮子） */
export const CART = { deck: -24, r: 11.5 };
const wheelPic = (P) => pic("pdwheel" + P.id, 30, 30, 5, (g) => { g.translate(15, 15); if (P.rim) { g.strokeStyle = P.rim; g.lineWidth = 6.4; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke(); } for (const [c, w] of [[P.line, 5.2], [P.wood[0], 3], [P.wood[1], 0.9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, w < 1 ? 9.1 : 10, 0, TAU); g.stroke(); } for (let i = 0; i < 6; i++) { const a = i * TAU / 6; seg(g, P.line, 3, [0, 0], [cos(a) * 9, sin(a) * 9]); seg(g, P.wood[1], 1.5, [0, 0], [cos(a) * 8.6, sin(a) * 8.6]); } dot(g, P.line, 0, 0, 3.6); dot(g, P.brass[0], 0, 0, 2.4); dot(g, P.red[0], cos(0.5) * 7, sin(0.5) * 7, 1.3); });
export function drawCart(g, P, x, y, roll, hx, hy, ride = 0) {
  g.save(); g.translate(x, y); g.lineCap = g.lineJoin = "round"; const d = CART.deck, bar = (w, c, a, b) => seg(g, c, w, a, b); g.save(); g.translate(1, -CART.r); g.rotate(roll); g.drawImage(wheelPic(P), -15, -15, 30, 30); g.restore();
  for (const [c, w] of [[P.line, 5], [P.pole[0], 3.2], [P.pole[1], 1]]) { bar(w, c, [hx, hy], [-20, d + 2]); bar(w, c, [-20, d + 2], [19, d]); } for (const [c, w] of [[P.line, 4], [P.wood[0], 2.2]]) { bar(w, c, [1, -CART.r], [-11, d + 1]); bar(w, c, [1, -CART.r], [12, d + 1]); bar(w, c, [-19, d + 2], [-16, d + 13]); }
  if (ride > 0.05) { g.globalAlpha *= min(1, ride * 2); for (const [c, w] of [[P.line, 4.6], [P.wood[1], 2.6]]) { bar(w, c, [-37, -7.6], [-17, -8]); bar(w - 1, c, [-17, -8], [-18, d + 4]); } g.globalAlpha /= min(1, ride * 2); } /* 后头的踏板 */
  fill(g, P.line, "M-25 -24.6L20.6 -25.6L20.6 -21L-25 -20Z"); fill(g, P.wood[0], "M-24 -23.7L19.7 -24.6L19.7 -22L-24 -21Z"); line(g, P.wood[1], 0.9, "M-23 -23.1L19 -24"); dot(g, P.line, 1, -CART.r, 2.6); dot(g, P.brass[1], 1, -CART.r, 1.5);
  seg(g, P.line, 4.6, [hx - 1, hy - 0.4], [hx + 4, hy + 2]); seg(g, P.red[0], 2.8, [hx - 1, hy - 0.4], [hx + 4, hy + 2]); g.restore(); /* 车把上缠一截红布 */
}

/* ---------- 残血 ---------- v 1 破着：裂一道、少一块板、拿绳子捆着；v 2 补好了：钉一块亮的新木板 */
export function boxHurt(g, P, x, y, ang, q, i) {
  if (!q || !q.v) return; g.save(); g.translate(x, y); g.rotate(ang); if (q.v === 2) { const s = 1 + 0.5 * (1 - min(1, q.k * 4)); g.translate(i ? -2 : 2, 11); g.rotate(i ? 0.3 : -0.26); g.scale(s, s); fill(g, P.line, "M-9 -3.6h18v7.2h-18z"); fill(g, P.pole[0], "M-8 -2.7h16v5.4h-16z"); line(g, P.pole[1], 0.9, "M-7.4 -1.6h14.8"); for (const X of [-6, 6]) { dot(g, P.line, X, 0, 1.3); dot(g, P.brass[1], X - 0.2, -0.2, 0.7); } g.restore(); return; }
  const d = i ? "M-8.8 20L-9.2 11L-5.4 13.4L-3.4 9.6L-0.6 14L1.4 12.4L0.8 20Z" : "M9.2 3L8.8 13L5.4 10.6L4 14L1 9.6L-1.6 11.4L-0.4 3Z"; fill(g, P.off, d); line(g, P.line, 1.3, d); line(g, P.wood[1], 1, i ? "M-7.4 13.6L-6.6 19M-2 12L-2.6 19" : "M7.4 4.4L6.4 10M2.4 4L1.6 9"); /* 破口 */ line(g, P.line, 1.1, i ? "M1.4 12.4L4 9.4L3.4 6.4L6.6 3.4" : "M-1.6 11.4L-4.4 13.6L-4 16.8L-7 19"); /* 裂缝 */
  for (const [c, w] of [[P.line, 3], [P.rope, 1.6]]) line(g, c, w, "M-10 7.6Q0 9.8 10 7M-3.6 2.6Q-2.4 12 -3.4 20.4"); dot(g, P.line, -3, 8.6, 2.3); dot(g, P.rope, -3, 8.6, 1.5); line(g, P.rope, 1.2, "M-3 8.6L-6.4 12.4M-3 8.6L0.4 12.8"); g.restore(); /* 拿麻绳捆着 */
}
/* 草帽破了：帽顶一个洞，头发钻出来一撮；再破，帽檐缺一大口、草秆翘着。画在草帽的坐标里（中心、转多少、多大跟 drawHat 一样） */
export function hatHurt(g, P, x, y, ang, s, cut, hair, an) {
  const [a, b] = cut; if (!a.v && !b.v) return; g.save(); g.translate(x, y); if (ang) g.rotate(ang); g.scale(s, s); if (a.v === 1) { const d = "M2.4 -15.8L5 -11.4L8.6 -12.6L10.4 -8.4L6.6 -6.2L3.4 -7.4L0.6 -10.4Z"; fill(g, P.straw[3], d); line(g, P.line, 1, d); g.fillStyle = hair; g.strokeStyle = P.line; g.lineWidth = 1; for (const [A, l] of [[-1.1, 9], [-0.72, 11], [-0.3, 8]]) { const r = A + 0.08 * sin(an * 4 + A * 9); g.beginPath(); g.moveTo(3.4, -9.6); g.quadraticCurveTo(5 + cos(r) * l * 0.5, -10 + sin(r) * l * 0.7, 5 + cos(r) * l, -9.4 + sin(r) * l); g.quadraticCurveTo(7 + cos(r) * l * 0.4, -8.6 + sin(r) * l * 0.4, 7.6, -8.6); g.closePath(); g.stroke(); g.fill(); } line(g, P.straw[1], 1, "M2.4 -15.8L1 -18.4M8.6 -12.6L11.4 -14M10.4 -8.4L13 -8"); }
  else if (a.v === 2) { const k = 1 + 0.6 * (1 - min(1, a.k * 4)); g.save(); g.translate(5.6, -10.4); g.rotate(0.3); g.scale(k, k); fill(g, P.line, "M-5 -4.6h10v9.2h-10z"); fill(g, P.red[0], "M-4.1 -3.7h8.2v7.4h-8.2z"); line(g, P.stitch, 0.9, "M-5.6 -2L-3.4 -2M-5.6 1.6L-3.4 1.6M3.4 -2L5.6 -2M3.4 1.6L5.6 1.6M-2 -5.2L-2 -3M2 -5.2L2 -3M-2 3L-2 5.2M2 3L2 5.2"); g.restore(); } /* 补一块红布 */
  if (b.v === 1) { g.save(); g.globalCompositeOperation = "source-atop"; g.restore(); line(g, P.straw[0], 1.3, "M13 3.6L16.4 8.4M16 2.8L20 6.6M19 1.6L23.4 3.6M10 4.4L11.4 9"); line(g, P.line, 1.2, "M9 4.6L12.4 0.8L15.6 2.6L18.4 -1.4L21.6 0.2"); fill(g, P.straw[3], "M12.4 0.8L15.6 2.6L18.4 -1.4L21.6 0.2L18 3.2L10.4 4.8Z"); }
  g.restore();
}
/* 镜片裂了 */
export const lensCrack = (g) => line(g, "rgba(255,255,255,0.95)", 0.7, "M-3.2 -1.6L-0.4 0.2L0.8 -2.8M-0.4 0.2L2.6 1.2M-0.4 0.2L-1.4 3.2");
/* 脸上贴一块膏药 */
export const plaster = (g, P, k) => { if (k < 0.05) return; g.save(); g.globalAlpha *= min(1, k); g.translate(3.6, -61.4); g.rotate(-0.4); fill(g, P.line, "M-3.3 -1.9h6.6v3.8h-6.6z"); fill(g, P.paper[0], "M-2.7 -1.3h5.4v2.6h-5.4z"); g.fillStyle = P.paper[2]; g.fillRect(-0.8, -1.3, 1.6, 2.6); g.restore(); };
/* 八哥钻进草帽里：帽子底下一道黑缝，两只眼睛往外瞅 */
export const peepers = (g, P, x, y, ang, s, k, an) => { if (k < 0.2) return; g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s); g.globalAlpha *= min(1, (k - 0.2) * 3); fill(g, "#15101a", "M-13 3.4Q0 6.6 15 3.2L13.4 9.4Q0 12.6 -12 9.2Z"); const sh = sin(an * 31) * 0.5, bl = (an + 0.7) % 2.3 < 0.1; for (const X of [2.4, 9.4]) { if (bl) line(g, P.eye, 1.2, X < 5 ? "M0.4 7.4L4.4 7.4" : "M7.4 7L11.4 7"); else { dot(g, P.eye, X + sh, 7.2, 2.3); dot(g, "#14101a", X + 0.5 + sh, 7.2, 1.25); dot(g, "#ffffff", X + 1 + sh, 6.5, 0.5); } } g.restore(); };

/* ---------- 两顶帽子 ---------- 都画在头的坐标里 */
/* 账房先生的瓜皮帽：黑缎子六瓣，红顶子，正中一块玉 */
export function skullCap(g, P) {
  const a = P.id === "a", ink = a ? ["#241f33", "#4d4568", "#120f1c"] : ["#0d1517", "#35575a", "#05090a"], d = "M-12 -72Q-13 -87 1 -88Q15 -87 14.4 -71.6Q1.4 -76.4 -12 -72Z"; if (P.rim) line(g, P.rim, 3.4, d); line(g, P.line, 2, d); fill(g, ink[0], d); g.save(); g.clip(path(d)); fill(g, ink[2], "M-14 -70L-14 -90L-5 -90Q-9 -80 -7.4 -70Z"); line(g, ink[1], 0.9, "M1 -88Q-6 -82 -6.4 -72M1 -88Q1.6 -80 1.4 -73M1 -88Q8.4 -82 8.8 -72"); line(g, ink[1], 1.5, "M5.4 -86Q10 -83.6 11.4 -78"); g.restore(); const e = "M-12 -72.4Q1.4 -76.8 14.4 -72"; line(g, P.line, 4, e); line(g, a ? "#8c2f2b" : "#2a6b5a", 2.6, e); line(g, P.brass[0], 0.7, "M-11.6 -73.4Q1.4 -77.8 14 -73");
  dot(g, P.line, 1, -89.6, 3.4); dot(g, P.red[0], 1, -89.6, 2.4); dot(g, P.red[1], 0.3, -90.3, 0.8); dot(g, P.line, 9.2, -74.6, 2.6); dot(g, P.jade, 9.2, -74.6, 1.8); dot(g, "#ffffff", 8.7, -75.1, 0.5);
}
/* 教书先生的方巾：高高方方的软帽，后头两根飘带（飘带在外面画） */
export function scholarCap(g, P) {
  const W = robeOf(P, 2), d = "M-12.6 -72L-13.6 -88.6Q-4 -93.4 4 -92Q11.6 -91 14.6 -87.4L14 -71.6Q1.4 -76.4 -12.6 -72Z"; if (P.rim) line(g, P.rim, 3.4, d); line(g, P.line, 2, d); fill(g, W.sash[0], d); g.save(); g.clip(path(d)); fill(g, W.sash[2], "M-16 -70L-16 -94L-6.4 -94L-5.4 -70Z"); line(g, W.sash[1], 1.1, "M5.6 -91.6L6.4 -74"); fill(g, W.coat[0], "M-15 -77Q1.4 -81.6 16 -76.4L16 -70L-15 -70Z"); line(g, W.pat, 0.8, "M-13 -74.4Q1.4 -78.8 14.4 -74"); g.restore(); line(g, P.line, 1.2, "M-13.2 -77Q1.4 -81.6 14.4 -76.6"); dot(g, P.line, 9.6, -76.2, 2.4); dot(g, P.jade, 9.6, -76.2, 1.6);
}

/* ---------- 家伙 ---------- */
/* 大算盘：(x, y) 手握的下沿正中。珠子跟着 t 噼里啪啦跳 */
export function abacus(g, P, x, y, t, k = 1, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(k, k); const W = 27, H = 18; g.fillStyle = P.line; g.fillRect(-W / 2 - 1.2, -H - 1.2, W + 2.4, H + 2.4); g.fillStyle = P.wood[0]; g.fillRect(-W / 2, -H, W, H); g.fillStyle = P.wood[2]; g.fillRect(-W / 2 + 2, -H + 2, W - 4, H - 4); g.fillStyle = P.wood[1]; g.fillRect(-W / 2, -H, W, 1); g.fillStyle = P.wood[0]; g.fillRect(-W / 2 + 2, -H + 6.4, W - 4, 1.5);
  for (let i = 0; i < 6; i++) { const X = -W / 2 + 4.4 + i * 3.64, n = Math.floor(t * 13 + i * 1.7), up = (n * 7 + i * 3) % 5 < 2, dn = (n * 5 + i) % 4; g.fillStyle = P.pole[1]; g.fillRect(X - 0.3, -H + 2, 0.6, H - 4); for (const [Y, r] of [[-H + (up ? 5 : 3.4), 0], [-H + 9.2 + (dn > 0 ? 0 : 1.6), 1], [-H + 11.8 + (dn > 1 ? 0 : 1.4), 1], [-H + 14.6, 1]]) { dot(g, P.line, X, Y, 1.65); dot(g, r ? P.brass[0] : P.red[0], X, Y, 1.15); } } for (const s of [-1, 1]) dot(g, P.brass[1], s * (W / 2 - 0.9), -H + 0.9, 0.9); g.restore();
}
/* 戒尺：手在 (0, 18)，尖在 (0, L)。一片刨光的木板，两道刻痕，尾巴上一个红穗 */
export function ruler(g, P, L) {
  const y0 = 10; if (P.rim) { g.fillStyle = P.rim; g.fillRect(-4.6, y0 - 1, 9.2, L - y0 + 5); } g.fillStyle = P.line; g.fillRect(-3.9, y0, 7.8, L - y0 + 3.4); g.fillStyle = P.pole[0]; g.fillRect(-2.9, y0 + 1, 5.8, L - y0 + 1.4); g.fillStyle = P.pole[1]; g.fillRect(-2.9, y0 + 1, 1.5, L - y0 + 1.4); g.strokeStyle = P.pole[2]; g.lineWidth = 0.9; g.beginPath(); for (let y = y0 + 15; y < L; y += 5) { g.moveTo(2.9, y); g.lineTo(y % 2 > 1 ? 0.2 : 1.2, y); } g.stroke(); g.fillStyle = P.red[0]; g.fillRect(-2.9, L - 4, 5.8, 2); dot(g, P.line, 0, y0 + 3.6, 1.3); seg(g, P.line, 2.6, [0, y0 + 3], [0.6, y0 - 7]); seg(g, P.red[0], 1.4, [0, y0 + 3], [0.6, y0 - 7]); for (const s of [-1, 0, 1]) seg(g, P.red[0], 1, [0.6, y0 - 7], [0.6 + s * 1.6, y0 - 12]);
}
/* 长衫上绣的花样：账房是铜钱，先生是竹叶。q(t, k) 是衣摆上的一点 */
export function robePattern(g, W, q) {
  if (W.robe === 1) for (const [t, k, r] of [[0.24, 0.5, 3], [0.56, 0.76, 2.5], [0.82, 0.42, 2.7]]) { const p = q(t, k); g.strokeStyle = W.pat; g.lineWidth = 1; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.stroke(); g.fillStyle = W.pat; g.fillRect(p[0] - 0.8, p[1] - 0.8, 1.6, 1.6); }
  else for (const [t, k, s] of [[0.22, 0.56, 1], [0.78, 0.66, -1]]) { const p = q(t, k); g.strokeStyle = W.pat; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0] - 2 * s, p[1] + 6); g.quadraticCurveTo(p[0], p[1], p[0] + 1.4 * s, p[1] - 6); g.stroke(); g.fillStyle = W.pat; for (const [x, y, a] of [[1, -4, 0.5], [0, 0, 2.5], [-0.8, 3, 0.7]]) { g.beginPath(); g.ellipse(p[0] + x * s + cos(a) * 2.6 * s, p[1] + y + sin(a) * 2.6, 2.9, 1, s > 0 ? a : PI - a, 0, TAU); g.fill(); } }
}
/* 换形态的时候飞出来的账条、书页 */
export function sheets(g, P, x, y, t, n, pow, s, gy, book) { for (let i = 0; i < n; i++) { const r = (j) => { const v = sin(i * 127.1 + (s + j) * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); }, T = 0.6 + 0.35 * r(4), k = t / T; if (k >= 1) continue; const vx = (r(9) - 0.5) * 2 * pow, vy = -pow * (0.4 + 0.8 * r(5)), X = x + vx * t * (1 - 0.35 * k) + 5 * sin(t * 9 + i), Y = min(gy - 1, y + (r(2) - 0.5) * 44 + vy * t + 230 * t * t), A = g.globalAlpha; g.globalAlpha = A * min(1, (1 - k) * 2.6); g.save(); g.translate(X, Y); g.rotate(i + t * (4 + 5 * r(7)) * (i % 2 ? 1 : -1)); g.scale(1, max(0.25, abs(cos(t * 8 + i)))); g.fillStyle = P.line; g.fillRect(-4.6, -7, 9.2, 14); g.fillStyle = P.paper[i % 3 ? 0 : 1]; g.fillRect(-3.7, -6.1, 7.4, 12.2); g.fillStyle = book ? P.ink : P.red[0]; if (book) for (const X2 of [-2, 0.2, 2.2]) g.fillRect(X2, -4.6, 0.8, 8.6); else { g.fillRect(-2.6, -5, 4.2, 3.4); g.fillStyle = P.ink; g.fillRect(-2.4, 0, 4.8, 0.8); g.fillRect(-2.4, 2.4, 3.4, 0.8); } g.restore(); g.globalAlpha = A; } }
export const warmForms = (P) => { wheelPic(P); };
void glow; void D; void clamp; void lerp;
