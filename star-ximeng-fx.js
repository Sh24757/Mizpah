/* 皮肤「追星」（西蒙，2026-12-31）的整套特效。只管画，不改判定。衣服、头发、脸、月牙弓在 star-ximeng.js，拿法在 holds.js 的 "ximeng-star"，出箭那一下在 strikes.js 的 COMET。
   想法：西蒙射出去的箭是流星。自己这边：深蓝的夜、暖白的星、冰蓝的尾巴；对手那边：墨绿的夜、薄荷绿的星（isFoe：看配色认，改西蒙的 colors.cloak 时这里要一起改）。红色只留给「记仇」。
     普攻：三箭一颗比一颗大。打中的人身上挂一颗星，第二箭再挂一颗、连上线，第三箭打中，三颗星连成一个小星座，亮一下就散。身上挂着两颗连着的星 = 下一箭是重的。
     跳步射击、二段跳：脚下踩一颗星，连着踩的几颗用线串起来。
     大招：好了的时候脚边蹲着一头星星连成的小狼。蓄力时身后的大狼一颗星一颗星亮起来，全亮 = 蓄满。松手狼追着人跑：箭就是狼鼻尖前面那颗最亮的星，狼身子拖在后面，比打得到的范围窄。
     震开身边的人：一圈星尘，圈有多大就震多远（140）。
     记仇：身上的星全变红，脑后一排红星，几颗 = 还剩几秒。记仇时射出去的箭也是红的。
     闪避拖一道流星；下砸一圈星，圈有多大打多远；挨打抖落几颗星；倒下以后身上的星一颗颗飘回天上，小狼趴在旁边。
   接法：starBack（身后的大狼、震开的圈，怪和对手后面）/ starUnder（人后面）/ starShots（箭、狼）/ starOver（人前面），看状态自己认；要叫一声的只有「打中」starHit。
   东西记在 o.starfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { trod } from "./belt-step.js?v=1798869375"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798869375"; import { starMoves, moves0, starRiver, dozeFx, MOVE_FX } from "./star-ximeng-moves.js?v=1798869375"; /* 站着、走路、跑步的小动作 */
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), pop = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色：自己的，对手的。每种 [面, 亮, 暗]。star 星星，tail 箭尾巴和连线，sky 头发、披风底下那片星空（从根到梢） */
const MINE = { id: "a", hair: ["#2c4097", "#4460c4", "#1a2660"], sky: ["#2c4097", "#4a7be0", "#a8e0ff"], rim: "#b4ccff", coat: ["#f3f5ff", "#ffffff", "#c2cbea"], cape: ["#263a8a", "#4c6bd0", "#151e50"], gold: ["#f3c75f", "#fff2ba", "#a8782a"], leg: ["#dde3f8", "#2c3f92"], pants: "#5a6db4", star: ["#ffe08a", "#fffdf0", "#e8a93a"], tail: ["#5b9bff", "#d3ecff", "#2746b0"], line: "#111a44", glow: "#8fc0ff", iris: ["#1b2f86", "#3f8cf0", "#b6f0ff"], brow: "#26367e", dots: "#3a5fd0" };
const FOE = { id: "b", hair: ["#1c3b3a", "#2f6a5e", "#0e2023"], sky: ["#1c3b3a", "#2a9a78", "#a6ffd6"], rim: "#9df0cd", coat: ["#33384c", "#565e78", "#1d2030"], cape: ["#14463c", "#2f8a70", "#0a2420"], gold: ["#c9d6d8", "#ffffff", "#74858c"], leg: ["#3a4056", "#171b28"], pants: "#5b6785", star: ["#8dffc9", "#f4fffa", "#27b880"], tail: ["#2fd694", "#cbffe9", "#0f6a4c"], line: "#081614", glow: "#6df0b8", iris: ["#0d4a3c", "#22b886", "#c6ffe6"], brow: "#1b3634", dots: "#1d9a70" };
/* 记仇：衣服还是自己的，星星、连线、亮边全换成红的 */
const HOT = { star: ["#ff5a40", "#ffe6d2", "#c8121f"], tail: ["#ff3c36", "#ffc2a8", "#8e0b1b"], rim: "#ff9d8c", glow: "#ff3d33", dots: "#e0202a", iris: ["#6a0c16", "#ff4634", "#ffd2b0"], hot: true };
MINE.own = MINE.tail; FOE.own = FOE.tail; /* 红的时候，流星的尾巴、狼的亮边还留着自己的颜色：两个西蒙都在记仇，也分得清是谁的箭 */
MINE.red = { ...MINE, ...HOT, id: "ar", sky: ["#2c4097", "#7a3f9a", "#ff8f7c"] }; FOE.red = { ...FOE, ...HOT, id: "br", sky: ["#1c3b3a", "#7a4038", "#ff8f7c"] };
export const isFoe = (C) => !!C && C.cloak !== "#3d5a3a";
export const palOf = (C, red) => { const P = isFoe(C) ? FOE : MINE; return red ? P.red : P; };

/* ---------- 画一次存成图的 ---------- */
const pics = new Map();
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1, sy = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r * sy, r * 2, r * 2 * sy); g.globalAlpha = A; };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, al, sy = 1) => { if (al <= 0.01 || w <= 0.1) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, al); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); g.globalAlpha = A; };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };
/* 四个尖的星，路径（要接着填色、描边） */
export function spike(g, x, y, r, n = 4, inner = 0.3, a = -D) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const b = a + i * PI / n, q = i % 2 ? r * inner : r; i ? g.lineTo(x + cos(b) * q, y + sin(b) * q) : g.moveTo(x + cos(b) * q, y + sin(b) * q); } g.closePath(); }
/* 一颗星：先一圈深边（亮的背景上也看得清），再颜色，中间白的。r 是尖有多长。big：多四个短尖 */
const starPic = (P, big) => pic("star" + P.id + (big ? 1 : 0), 64, 64, 2, (g) => {
  g.translate(32, 32); const G = g.createRadialGradient(0, 0, 0, 0, 0, 30); G.addColorStop(0, P.star[0]); G.addColorStop(0.3, P.star[0] + "77"); G.addColorStop(1, P.star[0] + "00"); g.fillStyle = G; g.fillRect(-32, -32, 64, 64);
  if (big) { spike(g, 0, 0, 15, 4, 0.34, -D / 2); g.strokeStyle = P.line; g.lineWidth = 2.6; g.stroke(); g.fillStyle = P.star[0]; g.fill(); }
  spike(g, 0, 0, 24, 4, 0.27); g.strokeStyle = P.line; g.lineWidth = 3; g.stroke(); g.fillStyle = P.star[0]; g.fill(); spike(g, 0, 0, 17, 4, 0.32); g.fillStyle = P.star[1]; g.fill(); dot(g, "#ffffff", 0, 0, 4.6);
});
export function star(g, P, x, y, r, a = 1, rot = 0, big = false) { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha, s = r / 24 * 32; g.globalAlpha = A * min(1, a); if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(starPic(P, big), -s, -s, s * 2, s * 2); g.restore(); } else g.drawImage(starPic(P, big), x - s, y - s, s * 2, s * 2); g.globalAlpha = A; }
/* 星星之间的线：深色垫一道，亮的画一道 */
export function link(g, P, L, a = 1, w = 1.6) { if (a <= 0.01 || L.length < 2) return; const A = g.globalAlpha; for (const [c, z, o] of [[P.line, w + 2, 0.55], [P.tail[1], w, 0.95]]) { g.globalAlpha = A * min(1, a) * o; g.strokeStyle = c; g.lineWidth = z; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } g.globalAlpha = A; }
/* 一小把星尘往外飞：n 颗，R 飞多远，k 0～1 */
function dust(g, P, x, y, k, n, R, s, r = 5, dir = 0, fall = 20, sy = 0.8) { if (k >= 1) return; const q = out3(k), e = 1 - k * k; for (let i = 0; i < n; i++) { const a = (i + 0.7 * rnd(i, s)) / n * TAU, d = (0.55 + 0.45 * rnd(i, s + 1)) * R * q; star(g, P, x + cos(a) * d + dir * R * 0.6 * q, y + sin(a) * d * sy + fall * k * k, r * (0.5 + 0.6 * rnd(i, s + 2)) * e, e, k * 3 * (i % 2 ? 1 : -1)); } }

/* 一片夜空：从上（根）到下（梢）越来越亮，星星越来越多。头发、披风都拿它当布。w × h 是画布上的大小 */
export const skyPic = (P, kind, w, h) => pic("sky" + P.id + kind, w, h, 3, (g) => {
  const G = g.createLinearGradient(0, 0, 0, h), S = kind === "cape" ? [P.cape[0], P.cape[0], P.cape[1]] : P.sky; G.addColorStop(0, S[0]); G.addColorStop(kind === "cape" ? 0.45 : 0.36, S[kind === "cape" ? 1 : 0]); G.addColorStop(kind === "cape" ? 0.98 : 0.68, S[kind === "cape" ? 2 : 1]); G.addColorStop(1, S[2]); g.fillStyle = G; g.fillRect(0, 0, w, h);
  const n = kind === "cape" ? 26 : 30; for (let i = 0; i < n; i++) { const v = kind === "cape" ? rnd(i, 4) : Math.sqrt(0.08 + 0.92 * rnd(i, 4)), x = rnd(i, 3) * w, y = v * h, r = (0.45 + 0.75 * rnd(i, 5)) * (kind === "cape" ? 0.9 : 0.55 + v * 0.6); g.globalAlpha = 0.75 + 0.25 * rnd(i, 6); if (i % 5 === 0) { spike(g, x, y, r * 2.9); g.fillStyle = P.star[1]; g.fill(); } else dot(g, i % 3 ? "#ffffff" : P.star[1], x, y, r); } g.globalAlpha = 1;
});

/* ---------- 狼 ----------
   从旁边看，朝右跑，鼻尖是 (0, 0)，身子往左拖，全长 118，高不到 60。f：跑的第几张（一共 10 张）。
   星星就挂在骨头上：V 是十四颗星的位置，从尾巴到鼻子排，蓄力时照这个顺序一颗颗亮 */
const FR = 10;
function bones(ph, crouch = 0) {
  const s = crouch ? -0.35 : cos(ph), b = crouch ? 1 : 3.4 * sin(ph), t = crouch ? -5 : 5 * sin(ph + 1), leg = (x, y, fx, fy, kx, ky) => [[x, y], [kx, ky], [fx, fy]];
  const front = [-41 + 27 * s, 25 - 5 * max(0, s)], front2 = [-46 + 23 * cos(ph + 0.7), 25 - 4 * max(0, cos(ph + 0.7))], hind = [-84 - 25 * s, 24 - 4 * max(0, s)], hind2 = [-80 - 21 * cos(ph + 0.8), 24];
  return { s, b, t, nose: [0, 0], stop: [-10.6, -4.6], brow: [-15.4, -11.4], ear: [-22, -29], ear2: [-32, -26], nape: [-35, -11], withers: [-47, -14.4], back: [-63, -11.4 - b], rump: [-83, -12.6], tail1: [-99, -17 + t * 0.4], tail2: [-119, -11 + t],
    jaw: [-3.4, 9.6], throat: [-20, 9.4], chest: [-39, 15.6], belly: [-62, 4.6 - b], groin: [-77, 3],
    legs: [leg(-42, 5, ...front, lerp(-42, front[0], 0.45) + 5, 17), leg(-83, 0, ...hind, lerp(-83, hind[0], 0.4) + 5, 11)], far: [leg(-45, 5, ...front2, lerp(-45, front2[0], 0.45) + 5, 17), leg(-80, 0, ...hind2, lerp(-80, hind2[0], 0.4) + 5, 11)] };
}
const starsOf = (B) => [B.tail2, B.tail1, B.rump, B.legs[1][1], B.legs[1][2], B.belly, B.back, B.withers, B.legs[0][1], B.legs[0][2], B.chest, B.ear, B.brow, B.nose];
const BONE = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 6], [6, 7], [5, 6], [5, 10], [7, 8], [8, 9], [7, 10], [7, 11], [11, 12], [12, 13], [10, 13]];
function wolfShape(g, B) { /* 身子的外形：背上几撮毛 */
  const m = (p, q, k = 0.5) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; g.beginPath(); g.moveTo(...B.nose); g.quadraticCurveTo(-0.6, -2.8, -3, -3); g.lineTo(...B.stop); g.quadraticCurveTo(B.brow[0] + 2.4, B.brow[1] + 1, ...B.brow); g.quadraticCurveTo(-18.4, -18, ...B.ear); g.quadraticCurveTo(-25, -20, -24.6, -13.6); g.quadraticCurveTo(-28.6, -19, ...B.ear2); g.quadraticCurveTo(-33, -17, ...B.nape);
  g.lineTo(-42.4, -14.8); g.lineTo(-43, -11.8); g.lineTo(-51, -15.2); g.lineTo(-52, -12.2 - B.b * 0.5); g.quadraticCurveTo(B.back[0], B.back[1] - 1, ...m(B.back, B.rump)); g.quadraticCurveTo(B.rump[0] + 4, B.rump[1] - 2, B.rump[0] - 3, B.rump[1]); g.quadraticCurveTo(B.tail1[0] + 4, B.tail1[1] - 5, B.tail1[0] - 5, B.tail1[1] - 3); g.quadraticCurveTo(B.tail2[0] + 8, B.tail2[1] - 6, ...B.tail2); g.quadraticCurveTo(B.tail2[0] + 11, B.tail2[1] + 6, B.tail1[0], B.tail1[1] + 9); g.quadraticCurveTo(-91, -2, -88, 4);
  g.quadraticCurveTo(B.groin[0] - 4, B.groin[1] + 3, ...B.groin); g.quadraticCurveTo(B.belly[0] - 6, B.belly[1] - 2, ...B.belly); g.quadraticCurveTo(-50, 13, -46, 16.4); g.lineTo(-41, 18.4); g.lineTo(-38.4, 14); g.lineTo(-32, 15.4); g.lineTo(-30, 11.4); g.quadraticCurveTo(-25, 11.4, ...B.throat); g.quadraticCurveTo(-12, 12.4, ...B.jaw); g.quadraticCurveTo(-8.6, 7.8, -13.6, 3.2); g.lineTo(-7.4, 3.6); g.lineTo(-5.8, 6.4); g.lineTo(-4.6, 3.4); g.quadraticCurveTo(0.4, 3, ...B.nose); g.closePath();
}
const limb = (g, L, w) => { const [a, b, c] = L; g.beginPath(); g.moveTo(a[0] - w, a[1]); g.quadraticCurveTo(b[0] - w * 0.6, b[1], c[0] - w * 0.36, c[1] - 1); g.lineTo(c[0] + w * 0.8, c[1] - 0.6); g.lineTo(c[0] + w * 0.4, c[1] - 3.4); g.quadraticCurveTo(b[0] + w * 0.6, b[1], a[0] + w, a[1]); g.closePath(); };
const wolfPic = (P, f) => pic("wolf" + P.id + f, 144, 72, 3, (g) => {
  g.translate(130, 38); const B = bones(f / FR * TAU), sky = g.createLinearGradient(-120, 0, 4, 0); sky.addColorStop(0, P.sky[0] + "00"); sky.addColorStop(0.24, P.sky[0] + "d8"); sky.addColorStop(0.7, P.sky[1]); sky.addColorStop(1, P.sky[2]);
  const rim = g.createLinearGradient(-120, 0, 4, 0); rim.addColorStop(0, P.own[1] + "00"); rim.addColorStop(0.3, P.own[1]); rim.addColorStop(1, "#ffffff");
  for (const L of B.far) { limb(g, L, 5); g.strokeStyle = P.line; g.lineWidth = 2.4; g.stroke(); g.fillStyle = P.sky[0]; g.fill(); }
  const body = () => { for (const L of B.legs) { limb(g, L, 6); g.fill(); } wolfShape(g, B); g.fill(); }, edge = () => { for (const L of B.legs) { limb(g, L, 6); g.stroke(); } wolfShape(g, B); g.stroke(); };
  g.strokeStyle = P.line; g.lineWidth = 5.4; g.globalAlpha = 0.7; edge(); g.globalAlpha = 1; g.strokeStyle = rim; g.lineWidth = 3; edge(); g.fillStyle = P.sky[0]; g.globalCompositeOperation = "destination-out"; body(); g.globalCompositeOperation = "source-over"; g.fillStyle = sky; body();
  const V = starsOf(B); g.strokeStyle = P.tail[1]; g.globalAlpha = 0.8; g.lineWidth = 1; g.beginPath(); for (const [i, j] of BONE) { g.moveTo(...V[i]); g.lineTo(...V[j]); } g.stroke(); g.globalAlpha = 1; V.forEach((p, i) => { if (i === 13) return; const r = i % 3 ? 3 : 4.4; spike(g, p[0], p[1], r); g.fillStyle = i % 3 ? "#ffffff" : P.star[1]; g.fill(); });
  spike(g, -14.4, -5.6, 3.6, 4, 0.4); g.fillStyle = P.line; g.lineWidth = 1.8; g.strokeStyle = P.line; g.stroke(); g.fillStyle = P.star[0]; g.fill(); dot(g, "#ffffff", -14.4, -5.6, 1.1); /* 眼睛 */
});
/* 跑着的狼：鼻尖在 (x, y)，朝 a。往左跑的时候上下翻过来，肚子不朝天 */
export function drawWolf(g, P, x, y, k, a, t, al = 1, speed = 15) { const f = ((Math.floor(t * speed) % FR) + FR) % FR; fade(g, al, () => { g.save(); g.translate(x, y); g.rotate(a); if (abs(a) > D) g.scale(1, -1); g.drawImage(wolfPic(P, f), -130 * k, -38 * k, 144 * k, 72 * k); g.restore(); }); }
/* 蹲着的小狼（大招好了，在脚边）：中间底下是 (0, 0)，朝右，高 34。lie：趴下 */
const pupPic = (P, lie) => pic("pup" + P.id + lie, 56, 46, 3, (g) => {
  g.translate(26, 42); const b = lie ? "M-19 0Q-22 -9 -13 -13Q-4 -16 4 -12.4L6 -15.4L8.4 -21.6L11.6 -16.4L15 -20.6L16 -14.6Q21 -11 23.6 -8.4Q22 -4.4 16 -4.4Q14 -1.6 18.6 0Z" : "M-11 0Q-15 -9 -8.6 -17Q-4 -22 -1.8 -25L-2.4 -36L3 -31.4L7.8 -36.4L9 -28.6L16 -24.4Q15 -20 9.6 -19.6Q8.6 -14 9.4 -8L10.6 0Z", tl = lie ? "M-17 -1Q-27 -2 -25 -10Q-20 -7 -14 -8Z" : "M-9 -1Q-22 0 -23 -12Q-16 -9 -10 -9Z";
  for (const d of [tl, b]) { const p = new Path2D(d); g.strokeStyle = P.line; g.lineWidth = 4.4; g.globalAlpha = 0.65; g.stroke(p); g.globalAlpha = 1; g.strokeStyle = P.tail[1]; g.lineWidth = 2.4; g.stroke(p); const G = g.createLinearGradient(0, -34, 0, 2); G.addColorStop(0, P.sky[1]); G.addColorStop(1, P.sky[0]); g.fillStyle = G; g.fill(p); }
  const V = lie ? [[-20, -5], [-11, -10], [2, -9], [8.4, -18], [14, -11], [20.6, -8]] : [[-18, -6], [-7, -6], [-5, -17], [-1, -31], [6.6, -31], [3.6, -10], [14, -23.6]]; g.strokeStyle = P.tail[1]; g.lineWidth = 0.9; g.beginPath(); V.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); V.forEach((p, i) => { spike(g, p[0], p[1], i % 2 ? 2.6 : 3.4); g.fillStyle = i % 2 ? "#ffffff" : P.star[1]; g.fill(); });
  if (!lie) { spike(g, 8.4, -26, 2.6, 4, 0.4); g.fillStyle = P.star[0]; g.fill(); } else { g.strokeStyle = P.star[0]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(14.6, -10); g.lineTo(17.4, -9.2); g.stroke(); }
});
function pup(g, P, x, y, f, k, al, lie) { fade(g, al, () => { g.save(); g.translate(x, y); g.scale(f * k, k); g.drawImage(pupPic(P, lie ? 1 : 0), -26, -42, 56, 46); g.restore(); }); }
/* 蓄力：身后的大狼，一颗星一颗星亮，线跟着连，全亮了眼睛睁开。k 0～1 */
function chargeFx(g, P, x, y, a, k, t) {
  const f = abs(a) > D ? -1 : 1, up = clamp(f > 0 ? a : a > 0 ? PI - a : -PI - a, -0.7, 0.5), B = bones(0, 1), V = starsOf(B), n = 14, z = 1.42; g.save(); g.translate(x, y - 92); g.scale(f, 1); g.rotate(up * 0.75); g.translate(66, -12); g.scale(z, z);
  const lit = k * n + 0.4, full = seg(k, 0.94, 1); fade(g, 0.16 + 0.44 * k + 0.3 * full, () => g.drawImage(wolfPic(P, 4), -130, -38, 144, 72)); g.lineCap = "round";
  for (const [i, j] of BONE) { const e = clamp(lit - max(i, j), 0, 1); if (e <= 0) continue; const p = V[min(i, j)], q = V[max(i, j)]; link(g, P, [p, [lerp(p[0], q[0], e), lerp(p[1], q[1], e)]], 0.9, 1.3); }
  V.forEach((p, i) => { const e = lit - i; if (e <= 0) { dot(g, P.tail[1], p[0], p[1], 0.9); return; } const b = pop(min(1, e)); star(g, P, p[0], p[1], (i % 3 === 1 || i === 13 ? 8.4 : 6.2) * b * (1 + 0.5 * max(0, 1 - e) + 0.08 * sin(t * 9 + i)), 1, 0, i === 13); });
  if (full > 0) { star(g, P, -14.4, -5.6, 6.5 * full, 1); ring(g, P.tail[1], -40, 0, 74 + 5 * sin(t * 14), 1.2, 0.35 * full, 0.5); } g.restore();
}

/* ---------- 箭 ----------
   箭尖那颗星的正中间就是箭真正的位置，尾巴全在后面。n：1、2、3 普攻第几下，4 跳步射击 */
const SIZE = [0, 8.6, 10.4, 14.4, 12], LEN = [0, 44, 56, 88, 66], WIDE = [0, 5, 6.4, 9.6, 8];
const cometPic = (P, n) => pic("comet" + P.id + n, 100, 32, 3, (g) => {
  g.translate(94, 16); const l = LEN[n], w = WIDE[n], T = (L, W, c0, c1) => { const G = g.createLinearGradient(-L, 0, 0, 0); G.addColorStop(0, c0 + "00"); G.addColorStop(0.7, c0); G.addColorStop(1, c1); g.fillStyle = G; g.beginPath(); g.moveTo(3, 0); g.quadraticCurveTo(1, -W, -9, -W * 0.92); g.quadraticCurveTo(-L * 0.5, -W * 0.5, -L, 0); g.quadraticCurveTo(-L * 0.5, W * 0.5, -9, W * 0.92); g.quadraticCurveTo(1, W, 3, 0); g.fill(); };
  g.globalAlpha = 0.6; T(l + 3, w + 2.2, P.line, P.line); g.globalAlpha = 1; T(l, w, P.own[0], P.own[1]); T(l * 0.66, w * 0.46, P.star[0], "#ffffff"); g.strokeStyle = P.tail[1]; g.lineWidth = 1.2; g.globalAlpha = 0.85; g.beginPath(); for (const s of n > 2 ? [-1, 1] : []) { g.moveTo(-6, s * (w + 2)); g.quadraticCurveTo(-l * 0.34, s * (w + 1.4), -l * 0.7, s * w * 0.5); } g.stroke();
});
function shotFx(g, s, P0) {
  const P = s.red ? P0.red : P0, { x, y, a, t, n } = s; if (s.big) { const k = min(1, 0.55 + t * 5), u = sin(t * 30); /* 狼：箭尖在鼻子前面一点点 */
    for (let i = 3; i > 0; i--) drawWolf(g, P, x - cos(a) * (6 + i * 15 * min(1, t * 8)), y - sin(a) * (6 + i * 15 * min(1, t * 8)), k * (1 - 0.05 * i), a, s.w - i * 0.05, 0.2 - 0.05 * i, 17); drawWolf(g, P, x - cos(a) * 9, y - sin(a) * 9, k, a, s.w, 1, 17);
    glow(g, P.star[0], x, y, 26, 0.6); star(g, P, x, y, 13 + 1.2 * u, 1, t * 2, true); for (let i = 0; i < 6; i++) { const v = (t * 2.6 + i / 6) % 1, d = 40 + 120 * v; star(g, P, x - cos(a) * d + cos(a + D) * (rnd(i, 3) - 0.5) * 40, y - sin(a) * d + sin(a + D) * (rnd(i, 3) - 0.5) * 40, 6 * (1 - v), 1 - v, i); } return; }
  const r = SIZE[n] * (0.6 + 0.4 * min(1, t * 14)); glow(g, P.star[0], x, y, r * 2.1, 0.6); g.save(); g.translate(x, y); g.rotate(a); const q = min(1, 0.3 + t * 9); g.scale(q, 1); g.drawImage(cometPic(P, n), -94, -16, 100, 32); g.restore();
  star(g, P, x, y, r, 1, n === 4 ? t * 14 : t * 5, n > 2); for (let i = 0; i < n; i++) { const v = (t * 3 + i / n + 0.2) % 1, d = 12 + LEN[n] * v; star(g, P, x - cos(a) * d + cos(a + D) * (rnd(i, s.id) - 0.5) * 18, y - sin(a) * d + sin(a + D) * (rnd(i, s.id) - 0.5) * 18, 4.6 * (1 - v), 1 - v, i); }
}
/* 只画给自己看的：瞄的线。pts 一串点，一颗颗小星往前走；w 粗细（蓄得越久越粗） */
export function starAim(g, C, pts, t = 0, w = 1, end = true) {
  const P = palOf(C); g.save(); g.setLineDash([]); let d = -((t * 46) % 20), L = 0; const N = []; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = hyp(x1 - x0, y1 - y0) || 1e-6; while (d + 20 <= L + l) { d += 20; const u = (d - L) / l; if (u >= 0) N.push([lerp(x0, x1, u), lerp(y0, y1, u)]); } L += l; }
  g.lineCap = "round"; for (const [c, z] of [["rgba(10,16,48,0.6)", 4 * w], [P.tail[1], 1.5 * w]]) { g.strokeStyle = c; g.lineWidth = z; g.setLineDash([2, 9]); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } g.setLineDash([]);
  for (const p of N) star(g, P, p[0], p[1], 5.4 * w, 0.95); const e = pts[pts.length - 1]; if (end) star(g, P, e[0], e[1], 11 * w, 1, t * 2, true); g.restore();
}

/* ---------- 挂在人身上的星 ---------- */
const SIGNS = [[[-17, -15], [15, -21], [3, 14]], [[-15, 12], [-5, -22], [17, -4]], [[16, 13], [-17, -1], [9, -21]]]; /* 三种小星座，轮着来 */
const markAt = (m) => { const w = m.who; if (w && (w.st === "dead" || w.hp <= 0 || w.ko)) m.who = null; if (m.who) { m.x = m.who.x; m.y = m.who.y - m.dy; } return [m.x + m.o[0], m.y + m.o[1]]; };
function marksFx(g, a) { const L = a.marks; if (!L.length) return; const P = a.P, p = L.map(markAt), e = min(1, (LASTS - L[L.length - 1].t) / 0.3); link(g, L[L.length - 1].red ? P.red : P, p, e, 1.8); p.forEach((q, i) => star(g, L[i].red ? P.red : P, q[0], q[1], (i ? 10 : 8.6) * pop(min(1, L[i].t / 0.16)) * (1 + 0.1 * sin(a.an * 8 + i)), e)); }
const LASTS = 1.7;
/* 第三箭：三颗星连成一个小星座，亮一下，收成一颗，往上飞走 */
function signFx(g, q, k, P0) { const P = q.red ? P0.red : P0, t = q.t, c = q.who ? markAt({ who: q.who, dy: q.dy, o: [0, 0], x: q.x, y: q.y }) : [q.x, q.y]; q.x = c[0]; q.y = c[1]; const u = smooth(seg(t, 0.24, 0.56)), S = SIGNS[q.sg], z = pop(seg(t, 0, 0.16)) * 1.34 * (1 - u), L = S.map((p) => [c[0] + p[0] * z, c[1] + p[1] * z - 26 * u]); glow(g, P.star[0], c[0], c[1] - 26 * u, 52, 0.75 * (1 - seg(t, 0.1, 0.5))); link(g, P, [...L, L[0]], 1 - u, 2.8); L.forEach((p, i) => star(g, P, p[0], p[1], 14 * (1 - 0.5 * u), 1, 0, i === 2)); ring(g, P.tail[1], c[0], c[1], 16 + 34 * out3(seg(t, 0, 0.3)), 3.4 * (1 - seg(t, 0, 0.32)), 1 - seg(t, 0.05, 0.32)); if (u > 0.6) star(g, P, c[0], c[1] - 26 * u - 60 * seg(t, 0.44, 0.7), 13 * (1 - seg(t, 0.5, 0.7)), 1, t * 6, true); }

/* ---------- 小的 ---------- */
function hitFx(g, q, k, P0) { const P = q.red ? P0.red : P0, b = q.big, e = 1 - k; if (!q.few) glow(g, P.star[0], q.x, q.y, 26 * b, 0.8 * e); star(g, P, q.x, q.y, 24 * b * pop(min(1, k * 4)) * (1 - 0.7 * k), e * 1.4, 0.4 + k, b > 1); ring(g, P.tail[1], q.x, q.y, (6 + 22 * out(k)) * b, 3 * e, e); dust(g, P, q.x, q.y, k, q.few ? 3 : b > 1 ? 7 : 5, 34 * b, q.s, 6, q.dir * 0.5); }
/* 大招打中：狼一口咬下去，上下两排牙合上 */
function biteFx(g, q, k, P0) { const P = q.red ? P0.red : P0, t = q.t, s = seg(t, 0, 0.09), e = 1 - seg(t, 0.2, 0.46), d = 30 * (1 - s) + 3; glow(g, P.star[0], q.x, q.y, 64, 0.8 * e); g.save(); g.translate(q.x, q.y); if (q.dir < 0) g.scale(-1, 1); g.rotate(-0.12);
  for (const m of [-1, 1]) { g.save(); g.scale(1, m); g.translate(0, d); g.beginPath(); g.moveTo(-34, 16); g.quadraticCurveTo(0, 27, 36, 9); g.lineTo(31, 5); [[25, -9], [18, 6], [11, -5], [3, 9], [-5, -5], [-13, 9], [-21, -7], [-28, 8]].forEach((p) => g.lineTo(...p)); g.closePath(); fade(g, e, () => { g.strokeStyle = P.line; g.lineWidth = 4.6; g.stroke(); g.strokeStyle = P.tail[0]; g.lineWidth = 2.2; g.stroke(); g.fillStyle = "#ffffff"; g.fill(); }); g.restore(); } g.restore();
  if (t > 0.07) { ring(g, P.tail[1], q.x, q.y, 20 + 46 * out3(seg(t, 0.07, 0.34)), 4.6 * (1 - seg(t, 0.07, 0.36)), 1 - seg(t, 0.1, 0.36)); dust(g, P, q.x, q.y, seg(t, 0.07, 0.62), 11, 74, q.s, 9, q.dir * 0.5); } }
/* 松手：身边一圈星尘推出去，圈到哪，震到哪 */
function shockFx(g, q, k, P0) { const P = q.red ? P0.red : P0, t = q.t, r = q.R * out3(seg(t, 0, 0.24)), e = 1 - seg(t, 0.14, 0.42); glow(g, P.glow, q.x, q.y, q.R * 0.8, 0.5 * (1 - seg(t, 0, 0.3))); ring(g, P.line, q.x, q.y, r, 6.4 * e, e * 0.5); ring(g, P.tail[1], q.x, q.y, r, 3.4 * e, e); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2; star(g, P, q.x + cos(a) * r, q.y + sin(a) * r, (i % 2 ? 6 : 9.6) * e, e, a); } }
/* 踩出来的星：脚下一颗，连着踩的几颗串一条线 */
function stepsFx(g, a) { const L = a.steps, P = a.pal; for (let i = 1; i < L.length; i++) if (L[i].near) { const e = min(1, (STEP - L[i - 1].t) / 0.4); link(g, P, [[L[i - 1].x, L[i - 1].y], [lerp(L[i - 1].x, L[i].x, min(1, L[i].t / 0.08)), lerp(L[i - 1].y, L[i].y, min(1, L[i].t / 0.08))]], e, 1.8); } for (const q of L) { const e = min(1, (STEP - q.t) / 0.4), u = seg(q.t, 0, 0.26); ring(g, P.tail[1], q.x, q.y + 1, 8 + 24 * out(u), 3 * (1 - u), 1 - u, 0.3); g.save(); g.translate(q.x, q.y + 4 * sin(PI * min(1, q.t / 0.2))); g.scale(1, 0.62); star(g, P, 0, 0, 17 * pop(min(1, q.t / 0.12)) * (0.72 + 0.28 * e), e, 0, true); g.restore(); if (q.t < 0.4) dust(g, P, q.x, q.y + 3, q.t / 0.4, 5, 24, q.s, 4.6, 0, 26, 0.4); } }
const STEP = 1.35;
/* 闪避：一道流星，起步的地方留下几颗星连成的人影 */
const GHOST = [[2, -78], [-2, -56], [14, -44], [-14, -46], [0, -30], [9, -4], [-10, -4]], GL = [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5], [4, 6]];
function dashFx(g, q, k, P) { const t = q.t, a = min(1, t / 0.03) * (1 - seg(t, q.end, q.end + 0.2)), e = 1 - seg(t, 0.1, 0.5); if (e > 0) { const p = GHOST.map(([x, y], i) => [q.x0 + q.f * x, q.y0 + 38 + y - 8 * seg(t, 0, 0.5) * rnd(i, 2)]); for (const [i, j] of GL) link(g, P, [p[i], p[j]], e * 0.9, 1.5); p.forEach((s, i) => star(g, P, s[0], s[1], i ? 6.4 : 9, e)); } if (a <= 0) return; const dx = q.cx - q.x0, dy = q.cy - q.y0, l = min(130, hyp(dx, dy) + 20), b = l > 24 ? Math.atan2(dy, dx) : q.f > 0 ? 0 : PI; g.save(); g.translate(q.cx, q.cy); g.rotate(b); for (const [c, w, L, o] of [[P.line, 25, l + 4, 0.4], [P.tail[0], 21, l, 0.8], [P.tail[1], 10, l * 0.86, 0.85], ["#ffffff", 3.4, l * 0.7, 0.95]]) fade(g, a * o, () => { g.fillStyle = c; g.beginPath(); g.moveTo(17, 0); g.quadraticCurveTo(10, -w, -10, -w * 0.8); g.quadraticCurveTo(-L * 0.6, -w * 0.3, -L, 0); g.quadraticCurveTo(-L * 0.6, w * 0.3, -10, w * 0.8); g.quadraticCurveTo(10, w, 17, 0); g.fill(); }); g.restore(); for (let i = 0; i < 6; i++) { const v = (t * 3.4 + i / 6) % 1, d = 14 + l * v; star(g, P, q.cx - cos(b) * d - sin(b) * (rnd(i, 7) - 0.5) * 46, q.cy - sin(b) * d + cos(b) * (rnd(i, 7) - 0.5) * 46, 7.4 * (1 - v), a * (1 - v), i); } }
/* 下砸：像颗星掉下来。地上那圈就是打得到的地方 */
function slamFx(g, q, k, P) { const t = q.t, r = q.R * out3(min(1, t / 0.2)), e = 1 - seg(t, 0.2, 0.58); glow(g, P.star[0], q.x, q.gy - 6, 84, 0.75 * (1 - seg(t, 0, 0.36)), 0.5); ring(g, P.line, q.x, q.gy + 1, r, 7 * e, e * 0.5, 0.1); ring(g, P.tail[1], q.x, q.gy + 1, r, 4 * e, e, 0.1); fade(g, 1 - seg(t, 0, 0.22), () => { g.fillStyle = P.tail[1]; g.beginPath(); g.moveTo(q.x - 15, q.gy); g.lineTo(q.x, q.gy - 150); g.lineTo(q.x + 15, q.gy); g.fill(); });
  g.save(); g.translate(q.x, q.gy + 1); g.scale(1, 0.24); star(g, P, 0, 0, 74 * pop(min(1, t / 0.12)), e, 0, true); g.restore(); for (let i = 0; i < 12; i++) { const d = (i % 2 ? 1 : -1) * (0.3 + 0.68 * rnd(i, 4)) * q.R * out(seg(t, 0, 0.42)), h = (26 + 50 * rnd(i, 5)) * sin(PI * min(1, t / 0.5)); star(g, P, q.x + d, q.gy - h, 9.4 * (0.6 + 0.5 * rnd(i, 6)) * e, e, t * 5 + i); } }
function landFx(g, q, k, P) { ring(g, P.tail[1], q.x, q.gy, 34 * out(k), 2.2 * (1 - k), 1 - k, 0.18); dust(g, P, q.x, q.gy - 2, k, 5, 30, q.s, 4.6, 0, -8, 0.26); }
/* 跑：脚下踢起几点星 */
function kickFx(g, q, k, P) { for (let i = 0; i < 3; i++) star(g, P, q.x - q.f * (6 + 24 * k * (0.5 + rnd(i, q.s))), q.gy - 2 - 15 * sin(PI * k) * (0.4 + rnd(i, q.s + 1)), 5 * (1 - k), 1 - k, k * 4 + i); }
/* 挨打：抖落几颗星 */
function fallFx(g, q, k, P0) { const P = q.red ? P0.red : P0, t = q.t; for (let i = 0; i < q.n; i++) { const vx = q.dir * (40 + 80 * rnd(i, q.s)) + (rnd(i, q.s + 3) - 0.5) * 70, vy = -(60 + 130 * rnd(i, q.s + 1)); star(g, P, q.x + vx * t, q.y + vy * t + 330 * t * t, 7.4 * (0.6 + 0.6 * rnd(i, q.s + 2)) * (1 - k), 1 - k * k, t * 6 + i); } }
/* 记仇那一下：一圈红往身上收 */
function hotFx(g, q, k, P0, a) { const P = P0.red, x = a.x, y = a.y - 48; ring(g, P.tail[0], x, y, 60 - 34 * out(k), 4.6 * (1 - k), 1 - k, 1.1); glow(g, P.glow, x, y, 50, 0.7 * (1 - k)); for (let i = 0; i < 8; i++) { const b = i / 8 * TAU + k; star(g, P, x + cos(b) * (62 - 40 * out(k)), y + sin(b) * (66 - 42 * out(k)), 9 * (1 - k * 0.7), 1 - k, b); } }
/* 箭没打中：最后闪一下 */
function winkFx(g, q, k, P0) { const P = q.red ? P0.red : P0; star(g, P, q.x, q.y, q.r * 1.2 * (1 - k), 1 - k, k * 2); dust(g, P, q.x, q.y, k, 3, 20, q.s, 4); }
/* 倒下：身上的星一颗颗飘上天，排成一串；小狼趴在旁边 */
function bedFx(g, q, P, an) { const t = q.t, e = q.end != null ? 1 - seg(t, q.end, q.end + 0.25) : 1, x = q.x - q.f * 30, L = []; if (e <= 0) return;
  glow(g, P.glow, x, q.gy - 6, 60, 0.32 * e * seg(t, 0.3, 0.9), 0.4); for (let i = 0; i < 7; i++) { const u = out3(seg(t, 0.5 + i * 0.16, 1.5 + i * 0.16)), X0 = x + (rnd(i, 2) - 0.5) * 70, X = lerp(X0, x + [-52, -34, -14, 4, 12, 40, 44][i], u), Y = lerp(q.gy - 8, q.gy - 96 + [-8, -16, -12, -2, 18, 14, -6][i], u) + 1.6 * sin(an * 1.6 + i); if (u > 0.02) star(g, P, X, Y, (6 + 3 * (i % 2)) * (1 + 0.14 * sin(an * 5 + i * 2)), e, 0); if (u > 0.98) L.push([X, Y]); } link(g, P, L, e * 0.8, 1.2);
  pup(g, P, x - q.f * 66, q.gy + 1, q.f, 0.95, e * seg(t, 0.7, 1.2), true); }
const DRAW = { hit: hitFx, bite: biteFx, sign: signFx, shock: shockFx, dash: dashFx, slam: slamFx, land: landFx, kick: kickFx, fall: fallFx, hot: hotFx, wink: winkFx };

/* ---------- 出箭那一下（strikes.js 的 COMET 叫）：弓前面张开一圈星芒 ---------- */
export function looseFx(g, C, x, y, a, k, big, red) { const P = palOf(C, red); g.save(); g.translate(x, y); g.rotate(a); for (const [c, w] of [[P.line, 2.6], [P.tail[1], 0]]) { g.strokeStyle = c; g.globalAlpha *= w ? 1 : 1; g.lineWidth = (big ? 3.4 : 2.2) * (1 - k) + 0.4 + w * (1 - k); g.beginPath(); g.ellipse(14 + 24 * out(k), 0, (big ? 8 : 5) * (0.5 + k), (big ? 27 : 17) * (0.45 + 0.7 * k), 0, 0, TAU); g.stroke(); } star(g, P, 12, 0, (big ? 26 : 17) * (1 - k), 1, k * 1.6, big); for (let i = 0; i < (big ? 6 : 4); i++) { const s = (i / (big ? 5 : 3) - 0.5) * 2; star(g, P, 12 + (30 + 12 * rnd(i, 2)) * out(k), s * (9 + 17 * out(k)), 6 * (1 - k), 1 - k, i); } g.restore(); }

const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
/* 打中了（fighter.js、game.js 叫）。who 打中谁，x、y 那个人的中间 */
export function starHit(o, who, x, y, big = 1, dir = 0) {
  const a = o.starfx; if (!a || !o._star) return; const s = a.shots.find((q) => q.ref && q.ref.hit && q.ref.hit.has(who) && !q.done.has(who)); let c = 0; for (const q of a.fx) if (q.k === "hit") c++; const red = s ? s.red : !!a.red, n = a.n++, say = (k) => voice(o).star(k);
  if (s) s.done.add(who); if (s && s.big) { a.fx.push({ k: "bite", T: 0.62, t: 0, x, y, dir: dir || 1, s: n % 7, red }); say("bite"); return; }
  a.fx.push({ k: "hit", x: x + (rnd(n, 1) - 0.5) * 16, y: y + (rnd(n, 2) - 0.5) * 18, t: 0, T: big > 1 ? 0.46 : 0.34, big, dir, s: n % 7, red, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1);
  if (s && s.n < 4) mark(a, who, x, y, s, say); else say(big > 1 ? "thump" : "hit");
}
function mark(a, who, x, y, s, say) {
  if (a.marks.length && (who ? a.marks[0].id !== who : hyp(a.marks[0].x - x, a.marks[0].y - y) > 130)) a.marks = []; const n = a.marks.length;
  if (s.n === 3 && n) { a.fx.push({ k: "sign", T: 0.72, t: 0, x, y, who, dy: who ? who.y - y : 0, sg: a.sg, red: s.red }); a.marks = []; a.sg = (a.sg + 1) % 3; say("sign"); return; }
  if (s.n === 1 && n) { a.marks = []; a.sg = (a.sg + 1) % 3; } if (a.marks.length > 1) a.marks.shift(); a.marks.push({ id: who, who, dy: who ? who.y - y : 0, x, y, o: SIGNS[a.sg][min(1, a.marks.length)], t: 0, red: s.red }); for (const m of a.marks) m.t = min(m.t, 0.16); say(s.n > 2 ? "thump" : a.marks.length > 1 ? "two" : "one");
}
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; for (const q of [P, P.red]) { starPic(q, false); starPic(q, true); for (let f = 0; f < FR; f++) wolfPic(q, f); for (let n = 1; n < 5; n++) cometPic(q, n); pupPic(q, 0); pupPic(q, 1); } }

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, floor(x, y) 脚下的地, st() → { arrows 飞着的箭 [{ x, y, dx, dy, big, bsKb, grudge }], red 记仇还剩几秒, aim 瞄哪 [dx, dy]（没在瞄 = null）, far 联机对手 / 录像（打中没打中只能猜）, dark 夜里 } } */
function tick(o, R) {
  const P = palOf(o.C || o.colors); let a = o.starfx; if (a && o.anim === a.an && a.P === P) return a; const n = R.st();
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.starfx = { ...moves0(o.anim), fx: [], marks: [], shots: [], steps: [], n: 0, sg: 0, an: o.anim, st: o.st, mv: o.move, tt: o.t, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, hp: o.hp, red: n.red, walk: 0, pup: 0, pv: 0, px: o.x - (o.face || 1) * 38, lit: 0, aim: null, P }; warmUp(P); for (const w of n.arrows) a.shots.push(shot(a, w, o)); a.pal = n.red > 0 ? P.red : P; } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; a.now = n; const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const L of [a.fx, a.marks, a.steps]) for (const q of L) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T); a.marks = a.marks.filter((q) => q.t < LASTS); a.steps = a.steps.filter((q) => q.t < STEP);
  const say = (k) => voice(o).star(k), f = o.face || 1, dx = o.x - a.x, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; };
  /* 记仇 */
  if (n.red > a.red + 0.3 && !down) { if (a.red <= 0) { add("hot", 0.42); say("hot"); } } a.red = down ? 0 : n.red; a.pal = a.red > 0 ? P.red : P;
  /* 箭：本机的箭是同一个东西，认得出来；联机、录像里每份快照都是新的，按位置去对 */
  const left = new Set(a.shots), next = []; for (const w of n.arrows) { let s = null, d = 1e9; for (const q of left) if (q.ref === w) { s = q; break; } if (!s && n.far) for (const q of left) { if (q.big !== !!w.big) continue; const e = hyp(q.x + q.vx * dt - w.x, q.y + q.vy * dt - w.y); if (e < 120 && e < d) { d = e; s = q; } }
    if (s) { left.delete(s); const x = w.x, y = w.y; s.gone += hyp(x - s.x, y - s.y); s.vx = w.dx * 950; s.vy = (w.dy || 0) * 950; s.x = x; s.y = y; s.t += dt; s.w += dt; s.a = Math.atan2(w.dy || 0, w.dx); s.ref = w; next.push(s); } else { s = shot(a, w, o); next.push(s); if (s.big) { add("shock", 0.5, { y: o.y - 45, R: 140, red: s.red }); say("howl"); } } }
  for (const s of left) { if (s.done.size) continue; const g1 = s.y > gy - 12; if (n.far && !s.big && s.gone < 480 && !g1) { a.fx.push({ k: "hit", x: s.x, y: s.y, t: 0, T: 0.36, big: s.n > 2 ? 1.3 : 1, dir: s.vx > 0 ? 1 : -1, s: a.n++ % 7, red: s.red }); if (s.n < 4) mark(a, null, s.x + (s.vx > 0 ? 14 : -14), s.y, s, say); else say("thump"); } else if (!s.big) a.fx.push({ k: "wink", x: s.x, y: s.y, t: 0, T: 0.3, r: SIZE[s.n], s: a.n++ % 7, red: s.red }); } a.shots = next;
  /* 踩星 */
  const step = (y = o.y) => { const p = a.steps[a.steps.length - 1]; a.steps.push({ x: o.x, y, t: 0, s: a.n++ % 9, near: !!p && p.t < 1.05 && hyp(p.x - o.x, p.y - y) < 330 }); if (a.steps.length > 7) a.steps.shift(); say("step" + min(3, a.steps.length)); };
  const back = o.st === "attack" && o.move === "heavy" && (a.st !== "attack" || a.mv !== "heavy" || o.t < a.tt - 0.02), j = o.jumps | 0; if (back) step(); else if (j > a.jumps && !o.ground && o.st !== "attack" && !down) step(min(o.y + 2, gy)); else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge" && !down) add("land", 0.4); a.jumps = j; a.tt = o.t; a.mv = o.move;
  /* 挨打：抖落几颗星 */
  a.lost = max(0, (a.lost || 0) - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.18; add("fall", 0.7, { y: o.y - 52, n: min(8, 3 + Math.round((a.hp - o.hp) / max(1, o.max) * 26)), dir: -f, red: a.red > 0 }); } a.hp = o.hp;
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { end: 9, x0: o.x, y0: o.y - 38, cx: o.x, cy: o.y - 38 }); say("dash"); } else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.66, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, y: o.y, gy }; add("fall", 0.9, { y: o.y - 50, n: 9, dir: -f }); a.marks = []; say("out"); }
  }
  if (a.bed) { a.bed.t += dt; if (down) { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.25) a.bed = null; }
  if (a.dash) { const q = a.dash; if (abs(o.x - q.cx) > 90) { q.end = q.t; a.dash = null; } else { q.cx = o.x; q.cy = o.y - 38; } }
  /* 蓄力：亮了几颗，每亮一颗响一声 */
  if (o.st === "aim") { const k = clamp(n.charge ?? o.t, 0, 1), c = Math.floor(k * 14 + 0.4); if (!a.aim) a.lit = 0; a.aim = { k, top: n.charge != null, a: n.aim ? Math.atan2(n.aim[1], n.aim[0]) : f > 0 ? 0 : PI }; if (c > a.lit && (c % 2 === 0 || c === 14)) say(c >= 14 ? "full" : "lit" + min(6, c >> 1)); a.lit = max(a.lit, c); } else a.aim = null;
  /* 脚边的小狼：大招好了才在 */
  const ready = o.en >= 100 && !down && o.st !== "aim" && o.st !== "skill"; a.pup = clamp(a.pup + (ready ? dt * 5 : -dt * 7), 0, 1); { const to = o.x - f * 56, d = to - a.px; if (abs(d) > 260 || a.pup <= 0) a.px = to; else a.px += d * min(1, dt * 9); a.pv = abs(d) > 9 ? d : 0; a.pf = a.pv ? Math.sign(a.pv) : f; a.gy = gy; }
  starMoves(o, a, n, dt, down, add, say); if (o.ground && abs(dx) < 60 && o.st === "run" && a.run > 0.5 && (a.walk += trod(o, a, dx)) > 30) { a.walk = 0; add("kick", 0.4); } a.x = o.x; a.y = o.y; a.st = o.st; a.ground = o.ground; if (o.rig) o.rig.star = a; return a;
}
const shot = (a, w, o) => ({ id: a.n++, ref: w, done: new Set(), x: w.x, y: w.y, vx: w.dx * 950, vy: (w.dy || 0) * 950, a: Math.atan2(w.dy || 0, w.dx), t: 0, w: 0, gone: 0, big: !!w.big, red: !!w.grudge, n: w.bsKb ? 4 : o.move === "l3" ? 3 : o.move === "l2" ? 2 : 1 });
const each = (g, a, ks, cam) => { g.save(); g.lineCap = g.lineJoin = "round"; if (cam) g.translate(-cam, 0); for (const q of a.fx) if (ks.includes(q.k)) (DRAW[q.k] || MOVE_FX[q.k])(g, q, q.t / q.T, MOVE_FX[q.k] || q.k === "kick" ? a.pal : a.P, a); g.restore(); };
const shift = (g, cam, f) => { g.save(); g.lineCap = g.lineJoin = "round"; if (cam) g.translate(-cam, 0); f(); g.restore(); };

/* 怪和对手都没画的时候先画：蓄力的大狼、震开的圈、下砸的圈 */
export function starBack(g, o, cam, R) { const a = tick(o, R); each(g, a, ["shock", "slam"], cam); if (a.aim && !a.aim.top) starCharge(g, o, cam); if (a.bed) shift(g, cam, () => bedFx(g, a.bed, a.P, a.an)); }
/* 蓄力的大狼。不死长夜里瞄准时整个画面压暗，要等暗下来再画（drawAim），不然看不见 */
export function starCharge(g, o, cam) { const a = o.starfx; if (a && a.aim) shift(g, cam, () => chargeFx(g, a.pal, o.x, o.y, a.aim.a, a.aim.k, a.an)); }
/* 人画之前：踩的星、闪避、脚边的小狼、背后的红星（一颗一秒；头顶是血条，别往上挪） */
export function starUnder(g, o, cam) {
  const a = o.starfx; if (!a) return; each(g, a, ["meteor", "tread", "dash", "land", "kick"], cam); shift(g, cam, () => {
    if (o.hp > 0) starRiver(g, a, o, a.pal); stepsFx(g, a); if (a.pup > 0) { const x = a.px, y = a.gy; if (a.pv) drawWolf(g, a.pal, x + a.pf * 24, y - 13, 0.46, a.pf > 0 ? 0 : PI, a.an, a.pup, lerp(9, 15, a.run)); else { const z = a.doze > 0.5; pup(g, a.pal, x, y + 1, a.pf, (z ? 0.95 + 0.02 * sin(a.an * 2.4) : 0.95) * pop(a.pup), a.pup, z); dozeFx(g, a, a.pal, x, y, a.pf); } }
    if (a.red > 0) { const c = Math.ceil(a.red), y = o.y - 46, f = o.face || 1, B = a.P.red; glow(g, B.glow, o.x, o.y - 50, 50, 0.42 + 0.1 * sin(a.an * 9)); for (let i = 0; i < min(8, c); i++) { const b = -0.1 + i * (c > 5 ? 0.17 : 0.34), last = i === min(8, c) - 1 ? min(1, (a.red - c + 1) * 2.2) : 1, k = 0.35 + 0.65 * last; star(g, B, o.x - f * cos(b) * 60, y - sin(b) * 58, 10.5 * k * (1 + 0.08 * sin(a.an * 10 + i)), 1, 0, true); } }
  });
}
/* 箭和狼 */
export function starShots(g, o, cam) { const a = o.starfx; if (!a || !a.shots.length) return; shift(g, cam, () => { for (let i = 1; i < a.shots.length; i++) { const p = a.shots[i - 1], q = a.shots[i]; if (!p.big && !q.big && q.n === p.n + 1 && q.n < 4 && hyp(p.x - q.x, p.y - q.y) < 300) link(g, q.red ? a.P.red : a.P, [[p.x, p.y], [q.x, q.y]], 0.6, 1.2); } for (const s of a.shots) shotFx(g, s, a.P); }); }
/* 人画完以后 */
export function starOver(g, o, cam) { const a = o.starfx; if (!a) return; each(g, a, ["drop", "glint", "fall", "hot", "wink", "hit", "bite", "sign"], cam); shift(g, cam, () => marksFx(g, a)); }
