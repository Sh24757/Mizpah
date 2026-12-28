/* 普利斯的元旦皮肤「暖绒」（2026-12-28，羊年第一款）要用的几样东西怎么画：羊毛团、毛线、织出来的布、毛线球、小绵羊。
   只管画。什么时候画、画在哪在 winter-lamb-fx.js；衣服在 winter-lamb.js。
   不会动的都画一次存成图（stamp），之后只贴图，怪多的时候也不慢。 */
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, abs = Math.abs, clamp = (v, a, b) => max(a, min(b, v));
export const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
/* wool 羊毛：面、亮、影子、卷卷的线；yarn 红毛线：面、亮、边；horn 羊角；face 小羊的脸 */
export const WL = { wool: ["#fff5e2", "#ffffff", "#e6d0b0", "#cfb48f"], edge: "#8d6a52", yarn: ["#d8342f", "#ff8a72", "#7d1822"], horn: ["#dca35a", "#f8dca0", "#7b4a26"], face: "#ffe6cc", leg: "#5b3f3a", pink: "#f59a94", gold: "#ffcf4d", goldD: "#8a5a14", jade: "#3f8a6a", cream: "#fff3dc" };
const paths = new Map(); export const P2 = (d) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
export const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };
export const dots = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of L) if (r > 0.25) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); };
const parts = new Map();
/* 画一次存成图。(x0, y0, w, h) 这张图盖住的范围，z 一格画几个像素 */
export function stamp(g, key, x0, y0, w, h, draw, z = 4) { let c = parts.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const q = c.getContext("2d"); q.scale(z, z); q.translate(-x0, -y0); q.lineCap = q.lineJoin = "round"; draw(q); parts.set(key, c); } if (g) g.drawImage(c, x0, y0, w, h); return c; }

/* 一团羊毛：L 一串 [x, y, 半径]。先垫影子，再铺毛，上面提亮，最后画几个卷 */
export function fluff(g, L, { c = WL.wool, curl = 1, edge = 0 } = {}) {
  if (edge) dots(g, WL.edge, L.map(([x, y, r]) => [x, y + 0.3, r + edge])); dots(g, c[2], L.map(([x, y, r]) => [x, y + r * 0.16, r * 1.04])); dots(g, c[0], L.map(([x, y, r]) => [x, y - r * 0.05, r * 0.95])); dots(g, c[1], L.map(([x, y, r]) => [x - r * 0.12, y - r * 0.34, r * 0.5]));
  if (!curl) return; g.strokeStyle = c[3]; g.lineCap = "round"; g.lineWidth = 0.95; g.beginPath(); L.forEach(([x, y, r], i) => { if (r < 2.4 || (curl < 1 && rnd(i, 3) > curl)) return; const a = rnd(i, 7) * TAU, q = r * 0.46; g.moveTo(x + cos(a) * q, y + sin(a) * q); g.arc(x, y, q, a, a + 3.5); const b = a + 3.5; g.arc(x + cos(b) * q * 0.4, y + sin(b) * q * 0.4, q * 0.6, b, b + 2.4); }); g.stroke();
}
/* 一小撮飞起来的羊毛：三个圆挤在一起。L 一串 [x, y, 大小, 转到哪] */
export function tufts(g, L) { const A = [], B = [], C = []; for (const [x, y, r, a] of L) if (r > 0.4) for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3, X = x + cos(b) * r * 0.62, Y = y + sin(b) * r * 0.62; A.push([X, Y + r * 0.16, r * 0.78]); B.push([X, Y, r * 0.7]); C.push([X - r * 0.12, Y - r * 0.22, r * 0.32]); } dots(g, WL.wool[2], A); dots(g, WL.wool[0], B); dots(g, WL.wool[1], C); }

/* 毛线：先用 g.beginPath() 画好线，再叫这个上色。两股拧在一起的样子靠一段一段的亮线 */
export function twist(g, w = 2.4, off = 0, c = WL.yarn) { g.lineCap = g.lineJoin = "round"; g.setLineDash([]); g.strokeStyle = c[2]; g.lineWidth = w + 1.5; g.stroke(); g.strokeStyle = c[0]; g.lineWidth = w; g.stroke(); g.strokeStyle = c[1]; g.lineWidth = w * 0.42; g.lineCap = "butt"; g.setLineDash([w * 0.8, w * 1.05]); g.lineDashOffset = off; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; g.lineCap = "round"; }
export const wave = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); const e = P[P.length - 1]; g.lineTo(e[0], e[1]); };
/* 一段打着卷的毛线头 */
export function curlYarn(g, x, y, r, a, w = 1.9) { g.beginPath(); for (let i = 0; i <= 14; i++) { const k = i / 14, b = a + k * 7.4, q = r * (1 - 0.72 * k); g[i ? "lineTo" : "moveTo"](x + cos(b) * q, y + sin(b) * q); } twist(g, w); }

/* 织出来的一针：一个 V。(x, y) 是 V 的底，a 往哪长，s 多大 */
export function vee(g, L, c = WL.yarn[0], edge = WL.yarn[2]) { for (const [col, m] of [[edge, 1], [c, 0.62]]) { g.strokeStyle = col; g.lineCap = "round"; g.beginPath(); let s0 = 4; for (const [x, y, a, s] of L) { if (s <= 0.3) continue; s0 = s; for (const d of [-0.62, 0.62]) { g.moveTo(x, y); g.lineTo(x + cos(a + d) * s, y + sin(a + d) * s); } } g.lineWidth = s0 * 0.72 * m; g.stroke(); } }
/* 一整片织物：rows 行 cols 列，col(r, c) 这一针什么颜色。cw、ch 一针多大 */
export function knit(g, x, y, rows, cols, cw, ch, col) {
  const by = new Map(); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = col(r, c); if (!k) continue; if (!by.has(k)) by.set(k, []); by.get(k).push([x + c * cw, y + r * ch]); }
  for (const [k, L] of by) { g.fillStyle = k; for (const [X, Y] of L) g.fillRect(X - 0.2, Y - 0.2, cw + 0.4, ch + 0.4); } g.fillStyle = "rgba(60,10,20,0.3)"; g.fillRect(x, y, cols * cw, rows * ch); g.lineCap = "round"; g.lineWidth = cw * 0.4;
  for (const [k, L] of by) { g.strokeStyle = k; g.beginPath(); for (const [X, Y] of L) { g.moveTo(X + cw * 0.17, Y - ch * 0.08); g.lineTo(X + cw * 0.42, Y + ch * 0.86); g.moveTo(X + cw * 0.83, Y - ch * 0.08); g.lineTo(X + cw * 0.58, Y + ch * 0.86); } g.stroke(); }
}
/* 毯子上的花样：小羊、菱花、回纹。一个字一针：r 红 c 米白 g 金 j 松绿 d 深棕 */
const INK = { r: "#cf332f", R: "#a92530", c: "#fff1d8", g: "#f2b83e", j: "#3f8a6a", d: "#5b3f3a" };
const SHEEP = ["rrrrrrrrrrrr", "rrrrccccrrrr", "rrccccccccdr", "rcccccccccdd", "rcccccccccdr", "rrcccccccrrr", "rrrdrrrdrrrr", "rrrrrrrrrrrr"], BAND = ["cccccc", "gccgcc", "ggcggc", "gccgcc", "cccccc"], KEY = ["RRRRRRRR", "gggggRgR", "gRRRgRgR", "gRgggRgR", "gRRRRRgR", "ggggggg".padEnd(8, "g"), "RRRRRRRR"];
const ROWS = [...BAND, ...SHEEP, ...KEY, ...SHEEP, ...BAND];
export const blanketInk = (r, c) => { const L = ROWS[((r % ROWS.length) + ROWS.length) % ROWS.length], sh = r > 13 && r < 28 ? 6 : 0; return INK[L[(((c + sh) % L.length) + L.length) % L.length]] || INK.r; };
const BW = 48, BC = 3.2, BH = 3; /* 一条毯子 48 针宽，每针 3.2 × 3 */
export const BLANKET = { w: BW * BC, h: ROWS.length * BH, rows: ROWS.length, ch: BH };
export const blanketPic = () => stamp(null, "blanket", 0, 0, BLANKET.w, BLANKET.h, (g) => knit(g, 0, 0, ROWS.length, BW, BC, BH, blanketInk), 3);
/* 一小块织出来的补丁：六种花色 */
const SW = [["r", "c", "r"], ["c", "r", "g"], ["j", "c", "j"], ["g", "R", "g"], ["r", "g", "c"], ["c", "j", "r"]];
export function swatch(g, x, y, s, a, i) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s / 20, s / 20); stamp(g, "sw" + i % 6, -12, -12, 24, 24, (q) => { const [A, B, C] = SW[i % 6]; q.fillStyle = WL.edge; q.beginPath(); q.roundRect ? q.roundRect(-11, -11, 22, 22, 3) : q.rect(-11, -11, 22, 22); q.fill(); knit(q, -10, -10, 5, 5, 4, 4, (r, c) => INK[r === 2 && c === 2 ? C : abs(r - 2) + abs(c - 2) === 2 ? B : i % 2 && (r + c) % 4 === 0 ? B : A]); q.strokeStyle = INK.c; q.lineWidth = 1.3; q.setLineDash([2.4, 2.2]); q.strokeRect(-10, -10, 20, 20); }); g.restore(); }

/* 小铃铛 */
export function bell(g, x, y, r, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(r / 5, r / 5); stamp(g, "bell", -7, -7, 14, 14, (q) => { dot(q, WL.goldD, 0, 0.3, 6); dot(q, WL.gold, 0, 0, 5); q.fillStyle = "rgba(200,120,20,0.35)"; q.beginPath(); q.arc(0, 0, 5, 0.3, 2.4); q.fill(); dot(q, "#fff6cf", -1.7, -1.9, 1.7); q.strokeStyle = WL.goldD; q.lineWidth = 1.2; q.beginPath(); q.moveTo(-3.6, 1); q.lineTo(3.6, 1); q.moveTo(0, 1); q.lineTo(0, 4); q.stroke(); }); g.restore(); }
/* 毛线球：(x, y) 球心，r 多大，a 滚到哪。上面的高光不跟着转 */
export function yarnBall(g, x, y, r, a) {
  g.save(); g.translate(x, y); g.save(); g.rotate(a); g.scale(r / 20, r / 20); stamp(g, "ball", -23, -23, 46, 46, (q) => { dot(q, WL.yarn[2], 0, 0, 21.6); dot(q, WL.yarn[0], 0, 0, 20); q.save(); q.beginPath(); q.arc(0, 0, 20, 0, TAU); q.clip();
    for (const [rot, n, off] of [[0.5, 7, 0], [-0.75, 6, 3], [2, 5, -4]]) { q.save(); q.rotate(rot); if (rot !== 0.5) { q.beginPath(); q.ellipse(0, off, 24, rot === 2 ? 9 : 12, 0, 0, TAU); q.clip(); q.fillStyle = WL.yarn[0]; q.fillRect(-30, -30, 60, 60); } for (let i = -n; i <= n; i++) { q.strokeStyle = WL.yarn[2]; q.lineWidth = 1.3; q.beginPath(); q.moveTo(-26, i * 4.2 + 3); q.quadraticCurveTo(0, i * 4.2 - 4, 26, i * 4.2 + 3); q.stroke(); q.strokeStyle = WL.yarn[1]; q.lineWidth = 0.9; q.globalAlpha = 0.75; q.beginPath(); q.moveTo(-26, i * 4.2 + 5); q.quadraticCurveTo(0, i * 4.2 - 2, 26, i * 4.2 + 5); q.stroke(); q.globalAlpha = 1; } q.restore(); } q.restore(); }); g.restore();
  g.fillStyle = "rgba(255,240,220,0.32)"; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.42, r * 0.42, r * 0.26, -0.5, 0, TAU); g.fill(); g.fillStyle = "rgba(60,6,20,0.24)"; g.beginPath(); g.arc(0, 0, r, 0.35, 2.5); g.quadraticCurveTo(0, r * 0.7, r * 0.94, r * 0.34); g.fill(); g.restore();
}

/* 卷起来的羊角。(0, 0) 角根，朝右边长、往后往下卷一圈。s 多大，far 远的那只 */
export function ramHorn(g, x, y, s, rot, far) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, abs(s)); stamp(g, far ? "ramF" : "ram", -20, -16, 34, 34, (q) => {
    const C = [], N = 26; for (let i = 0; i <= N; i++) { const k = i / N, a = -0.5 - k * 5.5, r = 9.4 * (1 - 0.66 * k); C.push([-6 + cos(a) * r * 1.02, 2 + sin(a) * r, 4.9 * (1 - 0.74 * k)]); } const [c, hi, e] = far ? ["#b9853f", "#d9b475", "#6a3f20"] : WL.horn;
    dots(q, e, C.map(([x, y, r]) => [x, y, r + 1.2])); for (let i = 0; i <= N; i++) { const [x, y, r] = C[i]; dot(q, c, x, y, r); } for (let i = 1; i < N; i++) { const [x, y, r] = C[i], a = -0.5 - i / N * 5.5; dot(q, hi, x + cos(a) * r * 0.36, y + sin(a) * r * 0.36, r * 0.42); if (i % 3 === 0) { q.strokeStyle = e; q.globalAlpha = 0.55; q.lineWidth = 0.9; q.beginPath(); q.moveTo(x + cos(a) * r * 0.95, y + sin(a) * r * 0.95); q.lineTo(x - cos(a) * r * 0.9, y - sin(a) * r * 0.9); q.stroke(); q.globalAlpha = 1; } }
  }, 5); g.restore();
}

/* ---------- 小绵羊：脚底 (0, 0)，朝右，大约 34 宽 30 高。姿势 0～5 跑，6 腾空，7 站着，8 闭眼笑 ---------- */
const LEGS = [[-0.7, 0.5, 0.6, -0.5], [-0.25, 0.1, 0.2, -0.15], [0.4, -0.45, -0.4, 0.5], [0.7, -0.6, -0.6, 0.6], [0.2, -0.1, -0.2, 0.2], [-0.4, 0.4, 0.45, -0.4], [-1.05, -0.8, 1.1, 0.85], [0, 0.06, 0, -0.06], [0, 0.06, 0, -0.06]];
function paintLamb(g, n) {
  const L = LEGS[n], hop = n === 6, happy = n === 8 || hop; g.lineCap = "round";
  for (const [i, x, far] of [[1, 6, 1], [3, -7, 1], [0, 8.4, 0], [2, -9.4, 0]]) { const a = PI / 2 - L[i], x1 = x + cos(a) * 9.4, y1 = -9.4 + sin(a) * 9.2; g.strokeStyle = WL.edge; g.lineWidth = 6; g.beginPath(); g.moveTo(x, -10); g.lineTo(x1, y1 - 1.6); g.stroke(); g.strokeStyle = far ? "#46302f" : WL.leg; g.lineWidth = 4.2; g.stroke(); g.strokeStyle = "#2b1d22"; g.lineWidth = 4.2; g.beginPath(); g.moveTo(x1, y1 - 1.8); g.lineTo(x1 + 0.5, y1 - 1.7); g.stroke(); }
  const B = [[-16.4, -18, 3.6], [-12.6, -14, 5.4], [-12, -20, 5.8], [-6, -23.4, 6.2], [1, -24, 6.2], [7, -21, 5.8], [8.6, -15, 5.4], [3, -11.6, 5.4], [-4, -11.2, 5.6], [-3, -17, 8], [3, -17, 7]]; fluff(g, B, { edge: 1.3, curl: 0.8 });
  g.save(); g.translate(12.4, -24.4); g.rotate(hop ? -0.2 : 0); /* 头 */
  for (const [c, r] of [[WL.edge, 1.2], ["#e8c6a8", 0]]) { g.fillStyle = c; g.beginPath(); g.ellipse(-5.6, 1.4, 5.2 + r, 2.5 + r, 2.55, 0, TAU); g.fill(); }
  g.fillStyle = WL.pink; g.beginPath(); g.ellipse(-5.8, 1.7, 3.2, 1.2, 2.55, 0, TAU); g.fill(); g.fillStyle = WL.edge; g.beginPath(); g.ellipse(1.6, 1, 8, 7.5, 0.25, 0, TAU); g.fill(); g.fillStyle = WL.face; g.beginPath(); g.ellipse(1.6, 1, 6.9, 6.4, 0.25, 0, TAU); g.fill();
  if (happy) { g.strokeStyle = "#33202a"; g.lineWidth = 1.3; g.beginPath(); g.arc(0.2, 1.2, 1.7, PI * 1.08, PI * 1.92); g.moveTo(7, 0.9); g.arc(5.6, 1.2, 1.4, PI * 1.92, PI * 1.08, true); g.stroke(); } else { g.fillStyle = "#33202a"; g.beginPath(); g.ellipse(0.4, 0.6, 1.25, 1.75, 0, 0, TAU); g.ellipse(5.8, 0.6, 1.05, 1.6, 0, 0, TAU); g.fill(); dot(g, "#fff", 0.8, -0.1, 0.55); dot(g, "#fff", 6.1, -0.1, 0.5); }
  g.fillStyle = "rgba(244,120,110,0.55)"; g.beginPath(); g.ellipse(-1.6, 3.6, 1.9, 1.2, 0, 0, TAU); g.ellipse(6.6, 3.4, 1.4, 1.1, 0, 0, TAU); g.fill(); g.strokeStyle = "#a45a50"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(2, 3.6); g.quadraticCurveTo(2.7, 4.8, 3.4, 3.7); g.quadraticCurveTo(4.1, 4.8, 4.8, 3.5); g.stroke();
  ramHorn(g, 5.8, -5, -0.3, -0.35, true); fluff(g, [[-3.6, -4.6, 3.4], [0.4, -6.4, 3.8], [4.4, -5.4, 3.1]], { edge: 1.1 }); ramHorn(g, -2.4, -4.4, 0.4, 0.35, false); g.restore();
  g.strokeStyle = WL.yarn[2]; g.lineWidth = 3.8; g.beginPath(); g.moveTo(7.6, -16.4); g.quadraticCurveTo(12, -13.4, 16.6, -16.4); g.stroke(); g.strokeStyle = WL.yarn[0]; g.lineWidth = 2.4; g.stroke(); bell(g, 12.6, -13, 2.5);
}
/* f 朝哪，s 多大，sq 压扁多少（1 = 不压） */
export function lamb(g, x, y, f, s, n, sq = 1, rot = 0) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(f * s * (2 - sq), s * sq); stamp(g, "lamb" + n, -25, -42, 52, 46, (q) => paintLamb(q, n), 4); g.restore(); }
/* 先都画好存着，用到的时候不顿一下 */
let warm = false; export function warmUp() { if (warm) return; warm = true; const c = document.createElement("canvas").getContext("2d"); for (let i = 0; i < 9; i++) lamb(c, 0, 0, 1, 1, i); for (let i = 0; i < 6; i++) swatch(c, 0, 0, 10, 0, i); yarnBall(c, 0, 0, 9, 0); blanketPic(); woolBall(c, 0, 0, 20, 0); }

/* 团成一个羊毛球的普利斯（闪避）：角、刘海、蹄子似的靴子从毛里露出来。(x, y) 球心 */
export function woolBall(g, x, y, r, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(r / 22, r / 22); stamp(g, "roll", -32, -32, 64, 64, (q) => {
    q.lineCap = "round"; for (const [a, l] of [[2.2, 25], [2.62, 25.4]]) { q.strokeStyle = WL.edge; q.lineWidth = 9.6; q.beginPath(); q.moveTo(cos(a) * 16, sin(a) * 16); q.lineTo(cos(a) * l, sin(a) * l); q.stroke(); q.strokeStyle = "#4a2f2e"; q.lineWidth = 7.2; q.stroke(); }
    const L = Array.from({ length: 11 }, (_, i) => { const b = i * TAU / 11; return [cos(b) * 15.6, sin(b) * 15.6, 7]; }).concat(Array.from({ length: 6 }, (_, i) => [cos(i * TAU / 6 + 0.4) * 7.4, sin(i * TAU / 6 + 0.4) * 7.4, 6.6]), [[0, 0, 6.4]]); fluff(q, L, { edge: 1.6 });
    q.save(); q.translate(9, -7.6); q.rotate(0.5); dot(q, WL.edge, 0, 0, 9.8); dot(q, "#f3dcbb", 0, 0, 8.6); q.fillStyle = "#3a2a24"; q.beginPath(); q.moveTo(-8.4, -1.6); q.quadraticCurveTo(-7, -9.2, 1, -8.6); q.quadraticCurveTo(8, -8, 8.4, -1.4); q.lineTo(4.6, -4.4); q.lineTo(2.4, -0.8); q.lineTo(-1, -4.2); q.lineTo(-4, -0.6); q.fill(); q.strokeStyle = "#33202a"; q.lineWidth = 1.5; q.beginPath(); q.moveTo(-3.8, 1); q.lineTo(-1.2, 2); q.lineTo(-3.8, 3); q.moveTo(5.4, 1); q.lineTo(2.8, 2); q.lineTo(5.4, 3); q.stroke(); q.fillStyle = "rgba(240,110,96,0.5)"; q.beginPath(); q.ellipse(-4, 4.8, 2, 1.2, 0, 0, TAU); q.ellipse(4.8, 4.8, 1.8, 1.2, 0, 0, TAU); q.fill(); q.restore();
    ramHorn(q, 2, -17, 0.86, 0.1, false); q.strokeStyle = WL.yarn[2]; q.lineWidth = 7; q.beginPath(); q.moveTo(17, 3); q.quadraticCurveTo(12, 9, 3, 6); q.stroke(); q.strokeStyle = WL.yarn[0]; q.lineWidth = 4.8; q.stroke(); bell(q, 9.6, 9.4, 3.6);
  }); g.restore();
}
