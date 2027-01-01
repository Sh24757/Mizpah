/* 皮肤「熔岩」（岩心，2026-12-31）的整套特效。只管画，不改判定。衣服、头发、脸、石剑在 lava-yanxin.js，刀光在 strikes.js 的 MAGMA。
   想法：六子里的「恒定」。火山推不动，也不着急：石头是黑的，火在里面。又重又慢，不冒火星、不放烟花（那是未结的）。
   一条规矩从头用到尾：亮的裂缝从脚底往上爬。
     不动如岩：条越满，裂缝亮到越高的地方（腿 → 腰 → 肩 → 头发），满了整个人发红。
     恒定：岩浆冷成一层黑石壳，谁也碰不到。壳上的裂缝从地面往上亮，亮到顶就是时间到，壳碎开；碎石绕着人转，几块 = 护盾还剩百分之几。
   强化：石剑烧成熔岩，还剩几秒看亮的那一段，从剑格往剑尖缩。2 秒里砍出去，地上炸开一道岩浆：从人脚边到 M.rx，正好是打得到的那一段。
   强化那一刀的后摇：剑冷成黑的，冒白汽，地上那道跟着结壳变暗；汽停了就是能动了。
   大招好了：脚边的小石子浮起来，肩甲上的回纹烧白。
   闪避蜕下一层石壳，下砸的圈有多大就打多远，跑起来剑尖在地上拖一道红印子，站久了剑尖把地烫软一小块，倒下以后冷成一圈石柱。
   自己是橙红的，对手是冷的蓝绿火（isFoe：看配色认，改岩心的 colors.cloak 时这里要一起改）。
   接法：lavaBack（怪和对手后面）/ lavaUnder（人后面）/ lavaOver（人前面），看状态自己认；要叫一声的只有「打中」lavaHit。
   东西记在 o.lavafx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798835444"; import { lavaMoves, moves0, dragFx, MOVE_FX } from "./lava-yanxin-moves.js?v=1798835444"; /* 站着、走路、跑步的小动作 */
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, hyp = Math.hypot, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };

/* 两套颜色：自己的，对手的。rock 石头 [面, 亮, 暗, 最暗]；lava 岩浆 [外, 里, 最亮, 快冷了]；gold 肩甲的边 [面, 亮, 暗]；sash 腰带 [面, 亮, 暗]；cloth 粗布；hair 头发 [底, 亮, 暗] */
const MINE = { id: "a", rock: ["#51424a", "#8a7274", "#37292f", "#1d141a"], lava: ["#f2461a", "#ff9a2e", "#ffe9a0", "#7c1f18"], gold: ["#d8913a", "#ffd486", "#7e4a1c"], sash: ["#e0752a", "#ffb452", "#a3431c"], cloth: "#43343a", leather: "#6b4634", hair: ["#46302f", "#7a5446", "#2a1b1f"], line: "#170f15", rim: "#c07a5c", glow: "#ff5a22", smoke: "#cdbfc0" };
const FOE = { id: "b", rock: ["#3c4a57", "#71899a", "#27323e", "#121a23"], lava: ["#0f9db4", "#45dcd8", "#e2fffb", "#145062"], gold: ["#a9bcc6", "#eefaff", "#55707e"], sash: ["#2f8fa0", "#7fe0dc", "#1d5a6c"], cloth: "#303b48", leather: "#46555f", hair: ["#2c3a46", "#587080", "#18222c"], line: "#0a1118", rim: "#6fb4bd", glow: "#25c3d0", smoke: "#c2d3da" };
export const isFoe = (C) => !!C && C.cloak !== "#675149";
export const palOf = (C) => (isFoe(C) ? FOE : MINE);

/* ---------- 画一次存成图的 ---------- */
const pics = new Map();
export function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1, sy = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r * sy, r * 2, r * 2 * sy); g.globalAlpha = A; };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, al, sy = 1) => { if (al <= 0.01 || w <= 0.1) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, al); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); g.globalAlpha = A; };
const poly = (g, L) => { g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
const path = (g, L) => { g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };

/* 一块碎石头：四种样子，一面亮一面暗，朝下的边上还烧着（hot）。r 半径 */
const ROCK = [[[-9, 3], [-6, -7], [3, -9], [9, -2], [6, 7], [-3, 9]], [[-10, -1], [-3, -8], [7, -6], [9, 4], [1, 8], [-7, 6]], [[-7, -6], [2, -10], [9, -4], [7, 6], [-2, 7], [-9, 2]], [[-9, -4], [0, -7], [10, -3], [6, 5], [-4, 8]]];
const rockPic = (P, n, hot) => pic("rock" + P.id + n + (hot ? 1 : 0), 26, 26, 3, (g) => { g.translate(13, 13); const L = ROCK[n], m = [0.6, -0.8]; poly(g, L); g.strokeStyle = P.line; g.lineWidth = 3; g.stroke(); if (hot) { g.strokeStyle = P.lava[0]; g.lineWidth = 1.8; g.stroke(); } g.fillStyle = P.rock[0]; g.fill(); g.fillStyle = P.rock[1]; poly(g, [L[1], L[2], m, L[0]]); g.fill(); g.fillStyle = P.rock[2]; poly(g, [L[L.length - 1], L[L.length - 2], L[3], m]); g.fill(); if (hot) { g.strokeStyle = P.lava[1]; g.lineWidth = 1.3; path(g, [L[0], m, L[3]]); g.stroke(); } });
export function rock(g, P, x, y, r, rot = 0, a = 1, n = 0, hot = true) { if (a <= 0.01 || r <= 0.4) return; const s = r / 10 * 13, A = g.globalAlpha; g.save(); g.globalAlpha = A * min(1, a); g.translate(x, y); g.rotate(rot); g.drawImage(rockPic(P, n & 3, hot), -s, -s, s * 2, s * 2); g.restore(); }
/* 一团岩浆：往下坠的那种，稠的。v 速度方向，拖一点尾巴 */
function blob(g, P, x, y, r, a, dir = D, stretch = 1.5) { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.save(); g.globalAlpha = A * min(1, a); g.translate(x, y); g.rotate(dir); for (const [c, k] of [[P.line, 1.35], [P.lava[0], 1.08], [P.lava[1], 0.72], [P.lava[2], 0.36]]) { g.fillStyle = c; g.beginPath(); g.moveTo(r * k, 0); g.bezierCurveTo(r * k, r * k * 0.95, -r * k * 0.5, r * k * 0.95, -r * k * stretch, 0); g.bezierCurveTo(-r * k * 0.5, -r * k * 0.95, r * k, -r * k * 0.95, r * k, 0); g.fill(); } g.restore(); }
/* 溅开的岩浆：n 团，重的，飞不远就往下掉 */
function splash(g, P, x, y, t, n, pow, s, dir = 0, gy = 1e9, r = 4) { for (let i = 0; i < n; i++) { const T = 0.42 + 0.2 * rnd(i, s), k = t / T; if (k >= 1) continue; const a = -D + (rnd(i, s + 1) - 0.5) * 2.5 + dir * 0.55, v = pow * (0.5 + 0.6 * rnd(i, s + 2)), vx = cos(a) * v, vy = sin(a) * v, X = x + vx * t, Y = min(gy - 1, y + vy * t + 460 * t * t), e = Math.atan2(vy + 920 * t, vx); blob(g, P, X, Y, r * (0.65 + 0.6 * rnd(i, s + 3)) * (1 - 0.55 * k), 1 - k ** 4, e, 1.9); } }
function chips(g, P, x, y, t, n, pow, s, dir = 0, gy = 1e9, r = 4, hot = true) { for (let i = 0; i < n; i++) { const T = 0.5 + 0.2 * rnd(i, s + 7), k = t / T; if (k >= 1) continue; const vx = ((rnd(i, s) - 0.5) * 2 + dir * 0.7) * pow, vy = -pow * (0.55 + 0.8 * rnd(i, s + 1)); rock(g, P, x + vx * t, min(gy - 2, y + vy * t + 560 * t * t), r * (0.6 + 0.8 * rnd(i, s + 2)), t * (6 + 5 * rnd(i, s)) * (i % 2 ? 1 : -1), min(1, (1 - k) * 4), i + s, hot); } }
/* 一口白汽，慢慢往上散 */
function puff(g, P, x, y, r, a) { if (a <= 0.01) return; glow(g, P.smoke, x, y, r * 1.25, a); fade(g, a * 0.5, () => { g.fillStyle = P.smoke; g.beginPath(); g.arc(x, y, r * 0.55, 0, TAU); g.arc(x + r * 0.42, y + r * 0.2, r * 0.36, 0, TAU); g.fill(); }); }

/* 地上的裂缝：L 一串点。k 亮不亮（1 岩浆，0 冷透了），w 粗细 */
function vein(g, P, L, k, w, a = 1) { g.lineCap = "round"; if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.lineJoin = "miter"; for (const [c, z, o] of [[P.line, w + 2.6, 0.85], [P.lava[3], w + 0.6, 1], [P.lava[0], w, k], [P.lava[1], w * 0.62, k], [P.lava[2], w * 0.28, k * k]]) { if (o <= 0.02) continue; g.globalAlpha = A * min(1, a) * min(1, o); g.strokeStyle = c; g.lineWidth = z; path(g, L); g.stroke(); } g.lineJoin = "round"; g.globalAlpha = A; }
const zig = (x0, x1, y, n, s, amp = 2.2) => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), y + (i % n ? (rnd(i, s) - 0.5) * 2 * amp : 0)]);

/* ---------- 强化那一刀：地上炸开一道岩浆 ----------
   从脚边 x + 6f 到 x + R f，R 就是这一招的 rx（打得到多远）。冲到头用 run 秒（判定开着的时间），之后落回地面，结成黑壳 */
/* 稠的岩浆鼓起来的样子：一整道，不是一股一股的火苗。u 在哪（0 脚边，1 最远），t 几秒，返回这里鼓多高（0～1） */
const swell = (u, t, run) => { const b = t - u * run; return b <= 0 ? 0 : out3(seg(b, 0, 0.1)) * (1 - smooth(seg(b, 0.14, 0.46 - 0.08 * u))) * Math.sqrt(seg(u, 0, 0.32)) * (0.55 + 0.45 * u) * Math.sqrt(1 - seg(u, 0.8, 1) ** 2) * (1 + 0.17 * sin(u * 21 + 1.2) + 0.09 * sin(u * 39 + t * 14)); };
function surge(g, P, q, at, y, H) { const n = 26, L = []; let any = 0; for (let i = 0; i <= n; i++) { const h = H * max(0, swell(i / n, q.t, q.run)); any = max(any, h); L.push([at(i / n), h]); } if (any < 1) return 0;
  for (const [k, d, c] of [[1, 3.2, P.line], [1, 0, P.lava[0]], [0.64, -2.6, P.lava[1]], [0.26, -3, P.lava[2]]]) { g.fillStyle = c; g.beginPath(); g.moveTo(L[0][0], y + 2); for (let i = 0; i < n; i++) { const h = max(0, L[i][1] * k + (L[i][1] > 5 ? d : 0)), h2 = max(0, L[i + 1][1] * k + (L[i + 1][1] > 5 ? d : 0)); g.quadraticCurveTo(L[i][0], y - h, (L[i][0] + L[i + 1][0]) / 2, y - (h + h2) / 2); } g.lineTo(L[n][0], y + 2); g.closePath(); g.fill(); }
  return any; }
/* 翘起来的石板 */
const slabPic = (P) => pic("slab" + P.id, 34, 44, 3, (g) => { g.translate(17, 42); const L = [[-10, 1], [-7, -24], [1, -36], [9, -22], [11, 1]]; poly(g, L); g.strokeStyle = P.line; g.lineWidth = 3; g.stroke(); g.fillStyle = P.rock[0]; g.fill(); g.fillStyle = P.rock[1]; poly(g, [L[1], L[2], [0, -20], [-3, 1], L[0]]); g.fill(); g.fillStyle = P.rock[2]; poly(g, [L[2], L[3], L[4], [4, 1], [0, -20]]); g.fill(); g.strokeStyle = P.lava[0]; g.lineWidth = 2; path(g, [[-3, 1], [0, -10], [-2, -17], [1, -24]]); g.stroke(); g.strokeStyle = P.lava[1]; g.lineWidth = 0.9; g.stroke(); });
function lineFx(g, q, k, P, a, front) {
  const t = q.t, L = q.R - 6, go = clamp(t / q.run, 0, 1), cold = seg(t, 0.3, max(0.75, q.cool * 0.7)), gone = 1 - seg(t, q.T - 0.35, q.T), x0 = q.x + q.f * 6, at = (u) => x0 + q.f * L * u, y = q.gy + 2;
  if (!front) { /* 地上那道缝：先亮着，跟着后摇一点点结壳 */
    glow(g, P.glow, at(go * 0.5), y - 4, L * 0.62, 0.62 * (1 - seg(t, 0.1, 0.6)), 0.34); vein(g, P, zig(at(0), at(go), y, 11, q.s, 1.5), 1 - cold, 4.4 * (1 - 0.3 * cold), gone); for (let i = 1; i < 6; i++) { const u = i / 6; if (u > go) continue; vein(g, P, [[at(u), y], [at(u) + q.f * 6, y + (i % 2 ? 3 : -2)], [at(u) + q.f * 10, y + (i % 2 ? 3.6 : -2.6)]], 1 - cold, 1.6, gone); }
    return; }
  surge(g, P, q, at, y, 60 * q.h); /* 顶在岩浆上翻起来的石板 */
  for (let i = 0; i < 4; i++) { const u = [0.24, 0.47, 0.7, 0.9][i], h = 60 * q.h * swell(u, t, q.run); if (h < 3) continue; g.save(); g.translate(at(u), y - h * 0.86); g.rotate(q.f * (0.5 + 0.35 * i) * (0.4 + t * 3)); rock(g, P, 0, 0, 8.4 + 1.8 * i, i, 1, i, true); g.restore(); }
  if (t < 0.7) splash(g, P, at(0.62), y - 24 * q.h, t, 9, 165 * q.h, q.s, q.f * 0.3, y, 4.6);
}

/* ---------- 恒定：一层石壳 ----------
   十一块石片拼成他自己的石像：翘着的头发、宽肩膀、肩上那块回纹，比人大一圈。坐标朝右，脚底 0 */
const V = { a: [-34, 5], b: [-38, -27], c: [-34, -55], d: [-19, -68], e: [-19, -87], f: [0, -96], g: [18, -89], h: [22, -69], r: [34, -54], i: [39, -24], j: [37, 5], k: [-13, 5], l: [12, 5], m: [-15, -20], n: [10, -25], o: [-11, -48], p: [15, -50], q: [2, -73] };
const PLATES = ["abmk", "kmnl", "lnij", "bcom", "mopn", "npri", "cdqo", "oqp", "pqhr", "defq", "fghq"].map((s) => [...s].map((c) => V[c]));
const SEAMS = ["km", "ln", "bm", "mn", "ni", "mo", "np", "co", "op", "pr", "oq", "pq", "dq", "qh", "qf"].map((s) => [V[s[0]], V[s[1]]]).map(([p, q], i) => [p, [lerp(p[0], q[0], 0.36) + (rnd(i, 1) - 0.5) * 4, lerp(p[1], q[1], 0.36) + (rnd(i, 2) - 0.5) * 4], [lerp(p[0], q[0], 0.7) + (rnd(i, 3) - 0.5) * 4, lerp(p[1], q[1], 0.7) + (rnd(i, 4) - 0.5) * 4], q]);
const OUTLINE = [[-34, 5], [-38, -27], [-34, -55], [-19, -68], [-26, -76], [-19, -80], [-27, -91], [-15, -90], [-13, -103], [-1, -96], [8, -104], [14, -94], [26, -94], [20, -82], [22, -69], [34, -54], [39, -24], [37, 5]], mid = PLATES.map((L) => [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length]);
const OCT = [[-25, -37], [-27, -46], [-20.6, -52.6], [-9, -51.4], [-4, -44], [-6.6, -35.6], [-16, -33]], SPI = [[-21.6, -38], [-22, -46.4], [-11, -47.2], [-10.4, -39], [-17.4, -38.6], [-17.8, -42.6], [-14, -43]];
function plate(g, P, i) { const L = PLATES[i], c = mid[i], up = L.slice().sort((p, q) => p[1] + p[0] * 0.4 - q[1] - q[0] * 0.4); poly(g, L); g.fillStyle = [P.rock[0], P.rock[2], P.rock[0], P.rock[0], P.rock[2], P.rock[0], P.rock[2], P.rock[0], P.rock[2], P.rock[0], P.rock[0]][i]; g.fill(); g.globalAlpha *= 0.55; poly(g, [up[0], up[1], c]); g.fillStyle = P.rock[1]; g.fill(); poly(g, [up[up.length - 1], up[up.length - 2], c]); g.fillStyle = P.rock[3]; g.fill(); g.globalAlpha /= 0.55; }
const shellPic = (P) => pic("shell" + P.id, 88, 112, 3, (g) => { g.translate(44, 106); poly(g, OUTLINE); g.strokeStyle = P.line; g.lineWidth = 5; g.stroke(); g.strokeStyle = P.rim; g.lineWidth = 2.2; g.stroke(); g.fillStyle = P.rock[2]; g.fill(); PLATES.forEach((_, i) => plate(g, P, i));
  poly(g, [[4, -83], [19.6, -79], [19.4, -74.8], [4.4, -78.4]]); g.fillStyle = P.rock[1]; g.fill(); poly(g, [[4.4, -78.4], [19.4, -74.8], [18, -71.6], [6, -73.6]]); g.fillStyle = P.line; g.fill(); /* 眉骨、眼窝 */ poly(g, OCT); g.strokeStyle = P.line; g.lineWidth = 3.4; g.stroke(); g.fillStyle = P.rock[2]; g.fill(); g.strokeStyle = P.gold[0]; g.lineWidth = 1.8; g.stroke(); });
/* 缝的两张图：暗的、亮的。亮的那张从下往上露出来 */
const seamPic = (P, lit) => pic("seam" + P.id + lit, 88, 112, 3, (g) => { g.translate(44, 106); g.lineJoin = "miter"; const L = (c, w) => { g.strokeStyle = c; g.lineWidth = w; for (const s of SEAMS) { path(g, s); g.stroke(); } const E = lit ? w * 0.8 : w * 0.7; g.lineWidth = E; path(g, SPI); g.stroke(); }; if (!lit) { L(P.line, 3.6); L(P.lava[3], 1.3); } else { L(P.line, 5.4); L(P.lava[0], 4); L(P.lava[1], 2.4); L(P.lava[2], 1); } });
function shellFx(g, a, x, y, P) {
  const t = a.conT, k = a.conK, f = a.conF, last = seg(k, 0.84, 1), sh = last * 1.5, X = x + sin(a.an * 70) * sh, set = seg(t, 0, 0.17), lv = -4 + 108 * k; glow(g, P.glow, x, y - 46, 74, 0.25 + 0.45 * k); g.save(); g.translate(X, y); g.scale(f, 1);
  if (set < 1) PLATES.forEach((_, i) => { const u = out3(seg(t, 0.008 * i, 0.1 + 0.007 * i)), c = mid[i], d = 1 - u; g.save(); g.globalAlpha *= min(1, u * 2); g.translate(c[0] * 1.3 * d, (c[1] + 46) * 1.1 * d); plate(g, P, i); g.restore(); }); else g.drawImage(shellPic(P), -44, -106, 88, 112);
  fade(g, set, () => { g.drawImage(seamPic(P, 0), -44, -106, 88, 112); const h = clamp(lv + 6, 0, 112); if (h > 1) { const c = seamPic(P, 1), s = c.height / 112; g.drawImage(c, 0, (112 - h) * s, c.width, h * s, -44, 6 - h, 88, h); } });
  fade(g, set * (1 - 0.7 * seg(sin(a.an * 1.9), 0.995, 1)), () => { g.lineWidth = 2.6; g.strokeStyle = P.lava[0]; path(g, [[8.6, -75.3], [17, -73.4]]); g.stroke(); g.lineWidth = 1.2; g.strokeStyle = P.lava[2]; g.stroke(); }); /* 眼睛一直亮着，盯着外面 */
  /* 亮到哪了：那一圈缝口最亮 */
  if (set >= 1) for (const s of SEAMS) for (let i = 0; i < 3; i++) { const p = s[i], q = s[i + 1], lo = min(p[1], q[1]), hi = max(p[1], q[1]); if (-lv > lo && -lv < hi && hi - lo > 1) { const u = (-lv - p[1]) / (q[1] - p[1]); glow(g, P.lava[2], lerp(p[0], q[0], u), -lv, 9, 0.95); } }
  g.restore();
}
/* 壳碎开：一片片往外崩 */
function burstFx(g, q, k, P) { const t = q.t; glow(g, P.lava[1], q.x, q.y - 48, 110, 0.85 * (1 - seg(t, 0, 0.22))); PLATES.forEach((_, i) => { const c = mid[i], vx = c[0] * 7 + (rnd(i, 3) - 0.5) * 60, vy = (c[1] + 40) * 4.6 - 120, e = 1 - seg(t, 0.3, 0.6); if (e <= 0) return; g.save(); g.globalAlpha *= e; g.translate(q.x + q.f * (c[0] + vx * t), min(q.gy - 4, q.y + c[1] + vy * t + 560 * t * t)); g.scale(q.f, 1); g.rotate(t * (i % 2 ? 5 : -5)); g.scale(1 - 0.45 * k, 1 - 0.45 * k); g.translate(-c[0], -c[1]); poly(g, PLATES[i]); g.strokeStyle = P.lava[0]; g.lineWidth = 3.4; g.stroke(); plate(g, P, i); g.restore(); }); ring(g, P.lava[1], q.x, q.y - 48, 40 + 34 * out3(k), 5 * (1 - k), 1 - k); splash(g, P, q.x, q.y - 50, t, 8, 190, q.s, 0, q.gy, 4.4); }
/* 护盾：碎石绕着腰转，一块 = 1% 最大生命（最多十二块，两圈） */
function shards(g, a, x, y, front) { const n = min(12, Math.ceil(a.bar * 100 - 0.05)), P = a.P, u = out3(seg(a.barT, 0, 0.3)); for (let r = 0; r * 6 < n; r++) { const m = min(6, n - r * 6), R = (39 + 3 * r) * (0.6 + 0.4 * u), cy = y - 44 + r * 13 - 6 * (n > 6 ? 1 : 0); for (let i = 0; i < m; i++) { const b = a.spin * (r ? -1 : 1) + i * TAU / m, d = sin(b); if (d > 0 !== front) continue; rock(g, P, x + cos(b) * R, cy + d * 11, 7.6 + 1.6 * d, b * 0.7 + i, u, i + r); } } }

/* ---------- 小的 ---------- */
/* 打中：一摊岩浆啪地糊上去，再往下掉 */
const SPLAT = [[1, 0], [0.62, 0.5], [0.92, 1.1], [0.58, 1.6], [0.82, 2.1], [0.66, 2.7], [1.05, 3.3], [0.6, 3.8], [0.84, 4.4], [0.62, 4.9], [0.98, 5.5], [0.6, 5.95]];
const splatPic = (P) => pic("splat" + P.id, 64, 64, 2.5, (g) => { g.translate(32, 32); for (const [k, c] of [[29, P.line], [26, P.lava[0]], [17.5, P.lava[1]], [9.6, P.lava[2]]]) { const L = SPLAT.map(([r, a]) => [cos(a) * r * k, sin(a) * r * k]); g.fillStyle = c; g.beginPath(); for (let i = 0; i < 12; i++) { const p = L[i], q = L[(i + 1) % 12], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo((L[0][0] + L[11][0]) / 2, (L[0][1] + L[11][1]) / 2), i || g.quadraticCurveTo(p[0], p[1], m[0], m[1]); } g.closePath(); g.fill(); } });
function hitFx(g, q, k, P) { const b = q.big, s = 21 * b * (0.45 + 0.55 * out3(min(1, k * 5))) * (1 - 0.35 * k), e = 1 - seg(k, 0.35, 0.85); if (!q.few) glow(g, P.glow, q.x, q.y, 34 * b, 0.7 * (1 - k)); fade(g, e, () => { g.save(); g.translate(q.x, q.y + 10 * k * k); g.rotate(q.a); g.scale(1, 1 - 0.25 * k); g.drawImage(splatPic(P), -s, -s, s * 2, s * 2); g.restore(); }); splash(g, P, q.x, q.y, q.t, q.few ? 2 : b > 1.4 ? 8 : 4, 120 * b, q.s, q.dir, q.gy, 3.6 * min(1.3, b)); if (!q.few) chips(g, P, q.x, q.y, q.t, b > 1 ? 4 : 2, 110 * b, q.s + 3, q.dir, q.gy, 3.8, false); }
/* 剑烧起来那一下：地里的火往上吸 */
function heatFx(g, q, k, P, a) { const x = a.tip ? a.tip[0] : q.x, y = a.tip ? a.tip[1] : q.y - 20; ring(g, P.lava[1], x, y, 34 - 24 * out(k), 5 * (1 - k), 1 - k * k); glow(g, P.lava[1], x, y, 44, 0.8 * (1 - k)); ring(g, P.lava[0], q.x, q.gy + 1, 34 - 16 * k, 4 * (1 - k), 1 - k, 0.24); }
/* 闪避：原地留一层石壳，人从里面冲出去；地上拖一道 */
function huskFx(g, q, k, P) { const t = q.t, e = 1 - seg(t, 0.16, 0.5); g.save(); g.translate(q.x0, q.y0); g.scale(q.f * 0.84, 0.84); PLATES.forEach((_, i) => { const c = mid[i], f = max(0, t - 0.05 - 0.014 * (i % 5)); g.save(); g.globalAlpha *= e; g.translate(c[0] * 1.1 * f, min(-c[1] * 0.9, 620 * f * f)); g.translate(c[0], c[1]); g.rotate(f * (i % 2 ? 1.6 : -1.6)); g.scale(0.92, 0.92); g.translate(-c[0], -c[1]); poly(g, PLATES[i]); g.strokeStyle = P.lava[0]; g.lineWidth = 2.6; g.stroke(); plate(g, P, i); g.restore(); }); g.restore(); }
function dashFx(g, q, k, P) { const t = q.t, a = 1 - seg(t, q.end, q.end + 0.34), dx = q.cx - q.x0; if (a <= 0) return; if (q.gd && abs(dx) > 10) vein(g, P, zig(q.x0, q.cx, q.gy + 2, 7, q.s, 1.8), 1 - seg(t, 0.12, 0.6), 5, a); const l = min(96, abs(dx)), s = sign(dx) || q.f; if (l < 12) return; for (let i = 0; i < 6; i++) { const u = (i + 0.6) / 6; blob(g, P, q.cx - s * (10 + l * u), q.cy + (rnd(i, q.s) - 0.5) * 44 + 12 * u, 7.5 * (1 - 0.7 * u), a * (1 - 0.5 * u), s > 0 ? 0 : PI, 2.6); } }
/* 二段跳：踩一块浮起来的石板，踩裂了 */
function stepFx(g, q, k, P) { const t = q.t, y = q.y + 7 + 210 * max(0, t - 0.08) ** 2 * 2, e = 1 - seg(k, 0.5, 1); fade(g, e, () => { for (const m of [-1, 1]) { g.save(); g.translate(q.x + m * (1 + 26 * k), y); g.rotate(m * 0.8 * k); poly(g, [[0, -4], [m * 16, -5], [m * 21, 0], [m * 12, 7], [m * 2, 5]]); g.strokeStyle = P.lava[0]; g.lineWidth = 2.6; g.stroke(); g.fillStyle = P.rock[0]; g.fill(); poly(g, [[0, -4], [m * 16, -5], [m * 21, 0], [m * 3, -0.6]]); g.fillStyle = P.rock[1]; g.fill(); g.restore(); } }); glow(g, P.lava[1], q.x, y, 24, 0.9 * (1 - k)); splash(g, P, q.x, y, t, 4, 90, q.s, 0, 1e9, 3.2); }
/* 下砸：裂缝往外炸到打得到的地方，边上一圈石头翘起来 */
function slamFx(g, q, k, P, a, front) { const t = q.t, u = out3(min(1, t / 0.18)), r = q.R * u, e = 1 - seg(t, 0.5, 0.95), cold = seg(t, 0.25, 0.8), y = q.gy + 2;
  if (!front) { glow(g, P.glow, q.x, y - 6, 96, 0.8 * (1 - seg(t, 0.05, 0.5)), 0.5); ring(g, P.line, q.x, y, r, 7 * (1 - k), 0.5 * e, 0.09); ring(g, P.lava[1], q.x, y, r, 4 * (1 - 0.7 * k), e, 0.09); for (let i = 0; i < 7; i++) { const b = (i + 0.3) / 7 * TAU, L = [[q.x, y]]; for (let j = 1; j < 5; j++) { const d = r * 0.94 * j / 4, c = b + (rnd(i * 5 + j, 2) - 0.5) * 0.24; L.push([q.x + cos(c) * d, y + sin(c) * d * 0.09]); } vein(g, P, L, 1 - cold, 2.2, e); } }
  for (let i = 0; i < 10; i++) { const b = (i + 0.5) / 10 * TAU; if (sin(b) > 0 !== front) continue; const h = out3(seg(t, 0.12, 0.2)) * (1 - smooth(seg(t, 0.4, 0.8))); if (h > 0.02) { g.save(); g.translate(q.x + cos(b) * q.R * 0.9, y + sin(b) * q.R * 0.07); g.rotate(cos(b) * 0.4); g.drawImage(slabPic(P), -9, -30 * h, 18, 31 * h); g.restore(); } } if (front) { splash(g, P, q.x, y - 8, t, 10, 210, q.s, 0, y, 5); chips(g, P, q.x, y - 6, t, 8, 190, q.s + 2, 0, y, 5); } }
function landFx(g, q, k, P) { ring(g, P.lava[0], q.x, q.gy + 1, 30 * out(k), 3 * (1 - k), 1 - k, 0.2); chips(g, P, q.x, q.gy - 3, q.t, 5, 74, q.s, 0, q.gy, 3.2, false); }
function printFx(g, q, k, P) { const c = 1 - seg(k, 0.1, 0.7), L = zig(q.x - 7, q.x + 7, q.gy + 2, 3, q.s, 1.6); vein(g, P, L, c, 2.8, 1 - seg(k, 0.65, 1)); }
/* 挨打：崩掉几块皮，露出里面的火 */
function chipFx(g, q, k, P) { chips(g, P, q.x, q.y, q.t, q.n, 125, q.s, q.dir, q.gy, 4.6); splash(g, P, q.x, q.y, q.t, 3, 80, q.s + 1, q.dir, q.gy, 3); }
/* 条满了：一圈热浪推出去 */
function fullFx(g, q, k, P, a) { ring(g, P.lava[0], a.x, a.y - 46, 26 + 34 * out3(k), 6 * (1 - k), 1 - k, 1.25); ring(g, P.lava[2], a.x, a.y - 46, 22 + 34 * out3(k), 2 * (1 - k), 1 - k, 1.25); }
/* 护盾打没了 */
function dropFx(g, q, k, P) { chips(g, P, q.x, q.y - 42, q.t, 8, 120, q.s, 0, q.gy, 5.4, false); }
/* 倒下：冷成一圈石柱（岩浆冷了就是这样的） */
const COLS = [[-52, 13, 7], [-41, 22, 8], [-29, 17, 7], [30, 15, 7], [42, 24, 8], [54, 16, 7], [-46, 9, 8], [36, 10, 8], [48, 7, 7]];
function column(g, P, x, y, h, w) { if (h < 0.5) return; poly(g, [[x - w, y], [x - w, y - h], [x - w * 0.4, y - h - 3], [x + w * 0.6, y - h - 2.6], [x + w, y - h + 0.6], [x + w, y]]); g.strokeStyle = P.line; g.lineWidth = 2.4; g.stroke(); g.fillStyle = P.rock[0]; g.fill(); g.fillStyle = P.rock[2]; g.fillRect(x + w * 0.2, y - h + 1.6, w * 0.8, h - 1.6); poly(g, [[x - w, y - h], [x - w * 0.4, y - h - 3], [x + w * 0.6, y - h - 2.6], [x + w, y - h + 0.6], [x + w * 0.2, y - h + 2.4]]); g.fillStyle = P.rock[1]; g.fill(); }
function bedFx(g, q, P, an, front) { const e = q.end != null ? 1 - seg(q.t, q.end, q.end + 0.3) : 1; if (e <= 0) return; fade(g, e, () => { if (!front) glow(g, P.glow, q.x - q.f * 6, q.gy - 8, 60, 0.5 * (1 - seg(q.t, 0.5, 2)) + 0.1, 0.4); COLS.forEach(([x, h, w], i) => { if (i > 5 !== front) return; const u = out3(seg(q.t, 0.45 + 0.09 * i, 0.95 + 0.09 * i)); column(g, P, q.x - q.f * 8 + q.f * x, q.gy + (front ? 6 : 1), h * u, w); }); if (front) for (let i = 0; i < 3; i++) { const u = (q.t * 0.36 + i / 3) % 1; puff(g, P, q.x - q.f * (14 - 16 * i) + 6 * sin(u * 5 + i), q.gy - 22 - 54 * u, 9 + 13 * u, 0.34 * sin(PI * u) * seg(q.t, 0.5, 1)); } }); }

const DRAW = { line: lineFx, hit: hitFx, burst: burstFx, heat: heatFx, husk: huskFx, dash: dashFx, step: stepFx, slam: slamFx, land: landFx, print: printFx, chip: chipFx, full: fullFx, drop: dropFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; for (let i = 0; i < 4; i++) { rockPic(P, i, true); rockPic(P, i, false); } slabPic(P); shellPic(P); seamPic(P, 0); seamPic(P, 1); splatPic(P); }

/* 打中了（fighter.js、game.js 叫） */
export function lavaHit(o, x, y, big = 1, dir = 0) { const a = o.lavafx; if (!a || !o._lava) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; const hot = a.on; if (hot) big = 1.45; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 18, gy: a.gy, t: 0, T: hot ? 0.55 : 0.5, big, dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 9, few: c > 4 }); if (c > 9) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).lava(hot ? "boom" : big > 1 ? "thump" : "hit"); }

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, floor 脚下地面多高, st() 返回 { bar 0～1, emp 强化还剩几秒（联机对手只知道有没有：给 -1）, on 正在挥强化那一刀, con 恒定还剩几秒 } } */
const EMP = 2, CON = 2;
function tick(o, R) {
  const P = palOf(o.C), s = R.st(); let a = o.lavafx;
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.lavafx = { ...moves0(o.anim), fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, gy: o.y, hp: o.hp, heat: s.bar, full: s.bar >= 0.995, emp: 0, empT: 9, on: false, cut: false, cool: 0, con: 0, conT: 0, conK: 0, conMax: CON, conF: 1, bar: 0, barT: 0, spin: 0, trail: [], walk: 0, still: 0, lost: 0, tip: null, P }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).lava(k), f = o.face || 1, dx = o.x - a.x, jump = abs(dx) > 60, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }; a.gy = gy;
  /* 不动如岩 */
  const want = down ? 0 : clamp(s.bar, 0, 1); a.heat += (want - a.heat) * (1 - Math.exp(-dt / (down ? 0.45 : 0.12))); const full = want >= 0.995; if (full && !a.full && !(s.con > 0)) { add("full", 0.45); say("full"); } a.full = full;
  /* 强化 */
  const emp = !down && s.emp !== 0 ? (s.emp > 0 ? min(1, s.emp / EMP) : max(0.12, 1 - (a.emp > 0 ? a.empT : 0) / EMP)) : 0; a.empT = a.emp > 0 ? a.empT + dt : 0; if (emp > 0 && (!a.emp || emp > a.emp + 0.3)) { add("heat", 0.3); say("melt"); } a.emp = emp;
  const M = o.st === "attack" ? o.M || (o.mv && o.move ? o.mv(o.move) : null) : null; a.on = !!M && !!s.on && !down; const a0 = M ? M.a0 || 0.1 : 0, a1 = M ? M.a1 || 0.2 : 0;
  if (a.on) { if (o.t < a.lt - 0.05) a.cut = false; if (!a.cut && o.t >= a0) { a.cut = true; const T = max(a1 + 0.3, o.M ? M.t : a1 + 2); a.recT = max(0.3, T - a1); if (o.ground) { add("line", min(2.4, a.recT + a1 - a0 + 0.2), { R: M.rx || 85, run: max(0.05, a1 - a0), cool: a.recT, h: o.move === "l3" ? 1.12 : 1 }); say("erupt"); } } a.cool = o.t > a1 ? clamp(1 - (o.t - a1) / a.recT, 0, 1) : 0; if (o.t > a1) a.on = false, a.rec = true; a.lt = o.t; } else { a.cut = false; a.cool = 0; a.rec = false; a.lt = 0; }
  /* 恒定 */
  const con = down ? 0 : max(0, s.con || 0); if (con > 0 && (a.con <= 0 || con > a.con + 0.4)) { a.conT = 0; a.conK = 0; a.conMax = max(CON, con); a.conF = f; say("shell"); } else if (con <= 0 && a.con > 0) { if (!down) { add("burst", 0.6, { f: a.conF }); say("burst"); } } if (con > 0) { a.conT += dt; a.conK = max(a.conK, 1 - con / a.conMax); } a.con = con;
  /* 护盾 */
  const bar = down ? 0 : max(0, o.barrier || 0) / max(1, o.max); if (bar > a.bar + 0.004) a.barT = 0; else if (bar <= 0.0005 && a.bar > 0.0005 && !down) { add("drop", 0.6); say("drop"); } a.barT += dt; a.bar = bar; a.spin += dt * 1.25;
  /* 挨打崩皮 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.16; add("chip", 0.7, { y: o.y - 48, n: min(8, 3 + Math.round((a.hp - o.hp) / o.max * 40)), dir: -f * 0.6 }); } a.hp = o.hp;
  if (o.st !== a.st) {
    if (o.st === "dodge") { const d = o.vx ? sign(o.vx) : f; add("husk", 0.52, { x0: o.x, y0: o.y, f }); a.dash = add("dash", 1.2, { f: d, end: 9, x0: o.x, cx: o.x, cy: o.y - 38, gd: o.ground }); say("dash"); }
    else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.96, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, gy }; add("chip", 0.7, { y: o.y - 50, n: 8, dir: 0 }); say("out"); }
  }
  if (a.bed) { a.bed.t += dt; if (down) { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.3) a.bed = null; }
  if (a.dash) { const q = a.dash; q.cx = o.x; q.cy = o.y - 38; q.gd = q.gd && o.ground; }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("step", 0.5); say("step"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("land", 0.45); a.jumps = j;
  /* 跑：剑尖拖出来的印子、脚印 */
  for (const p of a.trail) p.t += dt; a.trail = a.trail.filter((p) => p.t < 0.8); const run = o.ground && !jump && o.st === "run" && abs(dx) > 0.2; if (run) { if (a.tip && a.tip[1] > gy - 12) { const l = a.trail[a.trail.length - 1]; if (!l || abs(a.tip[0] - l.x) > 7) a.trail.push({ x: a.tip[0], y: gy + 2 + (rnd(a.n++, 1) - 0.5) * 2, t: 0, cut: !l || l.run !== a.runN || abs(a.tip[0] - l.x) > 40, run: a.runN }); } a.walk += abs(dx); if (a.walk > 46) { a.walk = 0; if (a.run > 0.5) add("print", 0.7, { x: o.x + 4 * f }); } } else a.runN = (a.runN | 0) + (a.wasRun ? 1 : 0); a.wasRun = run;
  /* 站久了，剑尖底下化开一小摊 */
  if (o.st === "idle" && o.ground && abs(o.vz || 0) < 12 && abs(dx) < 1.5 && !jump && !(con > 0) && !(a.act && a.act.plant === "back")) { a.still += dt; if (a.tip && a.tip[1] > gy - 10) { if (a.pool && abs(a.pool[0] - a.tip[0]) > 5) a.still = min(a.still, 0.4); a.pool = [a.tip[0], gy + 2]; } } /* 剑挪了地方：重新烫 */ else a.still = max(0, min(a.still, 1.6) - dt * 5);
  lavaMoves(o, a, s, dt, down, add, say); if (o.rig) o.rig.lava = a;
  a.ground = o.ground; a.x = o.x; a.y = o.y; if (a.fx.length > 50) a.fx.splice(0, a.fx.length - 50); a.st = o.st; return a;
}

const show = (g, a, q, cam, front) => { g.save(); if (cam) g.translate(-cam, 0); (DRAW[q.k] || MOVE_FX[q.k])(g, q, clamp(q.t / q.T, 0, 1), a.P, a, front); g.restore(); };
const each = (g, a, L, cam, front) => { for (const k of L) for (const q of a.fx) if (q.k === k) show(g, a, q, cam, front); };

/* 怪和对手都没画的时候先画 */
export function lavaBack(g, o, cam, R) { const a = tick(o, R); each(g, a, ["slam", "line"], cam, false); if (a.bed) { g.save(); if (cam) g.translate(-cam, 0); bedFx(g, a.bed, a.P, a.an, false); g.restore(); } }
/* 人画之前 */
export function lavaUnder(g, o, cam) {
  const a = o.lavafx; if (!a) return; const x = o.x - cam, y = o.y, P = a.P; a.view = { g, m: g.getTransform(), cam }; each(g, a, ["foot", "fire", "thud", "print", "dash", "husk", "step", "land"], cam);
  if (a.trail.length > 1) { g.save(); if (cam) g.translate(-cam, 0); for (const [c, w] of [[P.line, 5.2], [P.lava[3], 3.4], [P.lava[0], 3], [P.lava[1], 1.7]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; for (let i = 1; i < a.trail.length; i++) { const p = a.trail[i - 1], q = a.trail[i]; if (q.cut) continue; g.globalAlpha = (1 - seg(p.t, 0.5, 0.8)) * (c === P.lava[0] || c === P.lava[1] ? 1 - seg(p.t, 0.08, 0.55) : 1); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } } g.restore(); }
  if (a.still > 0.5 && a.pool) { const u = out(seg(a.still, 0.5, 1.6)), X = a.pool[0] - cam, w = 15 * u; fade(g, u, () => { for (const [c, k] of [[P.line, 1.2], [P.lava[3], 1], [P.lava[0], 0.8], [P.lava[1], 0.5]]) { g.fillStyle = c; g.beginPath(); g.ellipse(X, a.pool[1], w * k, w * 0.24 * k, 0, 0, TAU); g.fill(); } }); }
  if (o.hp > 0) { g.save(); if (cam) g.translate(-cam, 0); dragFx(g, a, o, P); g.restore(); } each(g, a, ["hop"], cam);
  if (o.hp > 0) { if (a.heat > 0.05) glow(g, P.glow, x, y - 40, 46 + 16 * a.heat, a.full ? 0.62 + 0.1 * sin(a.an * 5) : 0.3 * a.heat); if (a.emp > 0 || a.on) glow(g, P.lava[1], a.tip ? a.tip[0] - cam : x, a.tip ? a.tip[1] : y - 20, 34, 0.7); }
  if (o.en >= 100 && o.hp > 0 && !(a.con > 0)) for (let i = 0; i < 5; i++) { const u = (a.an * 0.42 + i / 5) % 1, X = x + [-34, 27, -17, 38, 8][i], b = i % 2 ? 1 : -1; rock(g, P, X + 2 * sin(a.an * 2 + i), o.y - 34 * u, 4.6 + (i % 3) * 0.9, a.an * b + i, min(1, u * 5) * (1 - seg(u, 0.7, 1)), i); } /* 大招好了：小石子浮起来 */
  if (a.bar > 0) shards(g, a, x, y, false);
}
/* 人画完以后 */
/* 恒定的石壳：跟着人一起画（不放在最上层），血条、大招字和站得更前面的人才不会被它盖住 */
export function lavaShell(g, o, cam) { const a = o.lavafx; if (a && a.con > 0) shellFx(g, a, o.x - cam, o.y, a.P); }
export function lavaOver(g, o, cam) {
  const a = o.lavafx; if (!a) return; const x = o.x - cam, y = o.y, P = a.P; if (a.bar > 0) shards(g, a, x, y, true);
  if (a.emp > 0 && a.tip) for (let i = 0; i < 2; i++) { const u = (a.an * 1.5 + i / 2) % 1, h = max(0, a.gy - a.tip[1]); if (h > 6) blob(g, P, a.tip[0] - cam + (i ? 3 : -2), min(a.gy - 1, a.tip[1] + h * u * u), 3.2, 1 - u ** 4, D, 2); }
  if (a.cool > 0 && a.tip) for (let i = 0; i < 6; i++) { const u = (a.an * 0.9 + i / 6) % 1; puff(g, P, lerp(x, a.tip[0] - cam, 0.55 + 0.45 * (i % 2)) + 7 * sin(u * 5 + i * 2), a.tip[1] - 10 - 52 * u, 7 + 12 * u, 0.72 * sin(PI * u) * min(1, a.cool * 4)); } /* 后摇：剑在冒汽，汽停了就能动 */
  if (a.bed) { g.save(); if (cam) g.translate(-cam, 0); bedFx(g, a.bed, P, a.an, true); g.restore(); } each(g, a, ["slam", "line"], cam, true); each(g, a, ["crumb", "ember", "breath", "heat", "full", "chip", "drop", "burst", "hit"], cam);
}
/* 剑尖在世界里的哪（lava-yanxin.js 画剑的时候叫）：挨打闪白时人画在另一张小图上，那一帧不记 */
export function noteTip(a, g, ty) { const v = a && a.view; if (!v || v.g !== g) return; const m = v.m, n = g.getTransform(), X = n.c * ty + n.e, Y = n.d * ty + n.f, det = m.a * m.d - m.b * m.c; if (!det) return; const dx = X - m.e, dy = Y - m.f; a.tip = [(dx * m.d - dy * m.c) / det + v.cam, (dy * m.a - dx * m.b) / det]; }

/* ---------- 挥剑（strikes.js 的 MAGMA 叫）：刀光外沿挂着往下坠的岩浆 ---------- */
export function dripArc(g, C, O, k, t, n) { const P = palOf(C), N = O.length - 1; if (N < 2) return; for (let i = 0; i < n; i++) { const u = 0.25 + 0.75 * (i + 0.5) / n, j = min(N - 1, Math.floor(u * N)), p = O[j], q = O[j + 1], w = u * N - j, X = lerp(p[0], q[0], w), Y = lerp(p[1], q[1], w); blob(g, P, X, min(-2, Y + 16 * (1 - k)), (3 + 3.4 * u) * (0.5 + 0.5 * k), min(1, k * 1.6), D, 2); } }
