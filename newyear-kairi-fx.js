/* 皮肤「拜年队」（凯里，2026-12-29，元旦第四款）的整套特效，还有三个分灵的样子。只管画，不改判定。衣服、刀、拿法在 newyear-kairi.js 和 holds.js 的 "kairi-parade"。
   想法：凯里一辈子都在聚人。过年了，精灵王领着自己的人挨家挨户去拜年：聚来的每个分灵都有一份差事。
     分灵：一个打灯笼（橙），一个敲锣（青绿），一个舞狮（金毛狮头）。三个都是飘着的，下半身是淡的，跟凯里、跟对手分得开；脚底下一圈小光，自己的金、队友的蓝、对手的红。对手穿这款是紫袍、银狮、紫龙（VIO）；两边都是凯里，对面称王只出龙，不挂春联。
           称王时头上多一顶小金冠；倒戈的那个一身黑、眼睛发红、灯灭了。
     普攻：弯刀拖着一条大红绸。打中贴一张斗方：福、春、吉、喜，轮着来。
     号令：身后一面大鼓「咚」的一声，分灵全到跟前。
     称王：身后正中一条金龙绕着凯里转圈，两边各垂下一条春联；六秒里一直舞。
     闪避：一卷红毯一路铺过去。二段跳：踩一面小鼓弹起来。
   大的都正面朝外、在凯里正中间，画在怪和对手后面（parBack），不挡人。
   接法跟「守岁」「烟花」一样：parBack / parUnder / parOver 三层，看状态自己认；要叫一声的只有「打中」parHit；分灵由 kairi.js 的 drawMinions 转过来画（drawParty）。
   东西记在 o.parfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   R = { king() 称王还剩几秒, cmd() 号令冷却还剩几秒, floor(x, y) 那里往下最近的地面 }。这两个数联机、录像里都有。 */
import { trod } from "./belt-step.js?v=1798876846"; /* 忍斗里往里往外走，脚印也照走 */
import { sfx } from "./sfx.js?v=1798876846";
import { lamp } from "./newyear-gaoerde-fx.js?v=1798876846";
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
/* red 大红：面、亮、暗；gold 金：面、亮、暗 */
export const PC = { red: ["#c9241f", "#f0563c", "#7f1018"], gold: ["#edae38", "#fff0a6", "#91560f"], edge: "#2c1022", fur: ["#fff8ea", "#dccbb4"] };
/* 对手穿这款：紫袍银狮，一眼分得开（自己、队友是大红）。看配色认：竞技场给对手的配色跟角色自己的不一样 */
export const VIO = ["#5a3aa8", "#9474e6", "#301a62"], isFoe = (C) => !!C && C.cloak !== "#3d6b4f";
const HAN = '"STKaiti","KaiTi","Kaiti SC","Songti SC",serif';

const pics = new Map();
function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
export const glow = (g, col, x, y, r, a = 1) => { if (a <= 0.01 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(pic("g" + col, 48, 48, 1, (c) => { const G = c.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, col); G.addColorStop(0.35, col + "88"); G.addColorStop(1, col + "00"); c.fillStyle = G; c.fillRect(0, 0, 48, 48); }), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; };
const paths = new Map(), P2 = (d) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
const F = (g, c, d) => { g.fillStyle = c; g.fill(P2(d)); }, L = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P2(d)); }, dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill(); };
const ringOut = (g, x, y, r, w, a, col, sy = 1) => { if (a <= 0.01 || w <= 0) return; const A = g.globalAlpha; g.globalAlpha = A * a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0.1, r), max(0.1, r * sy), 0, 0, TAU); g.stroke(); g.globalAlpha = A; };
/* 红纸屑：n 片，翻着飞 */
function scraps(g, n, s, t, T, v, up, x, y) { const A = g.globalAlpha, dr = (1 - Math.exp(-3 * t)) / 3; g.globalAlpha = A * min(1, (1 - t / T) * 2); for (const j of [0, 1]) { g.fillStyle = j ? "#ffc648" : "#e5382a"; g.beginPath(); for (let i = j; i < n; i += 2) { const a = i * 2.4 + s, q = v * (0.35 + 0.65 * rnd(i, s)), X = x + cos(a) * q * dr + sin(t * 6 + i) * 3 * t, Y = y + sin(a) * q * dr * 0.7 - up * dr * (0.6 + 0.6 * rnd(i, s + 1)) + 105 * t * t, w = 2.7 * abs(cos(t * 9 + i * 1.9)) + 0.5, h = 1.9; g.rect(X - w, Y - h, w * 2, h * 2); } g.fill(); } g.globalAlpha = A; }

/* ---------- 斗方：贴在打中的地方 ---------- */
const CH = ["福", "春", "吉", "喜"];
const slipPic = (c) => pic("slip" + c, 40, 40, 3, (g) => { g.translate(20, 20); F(g, PC.edge, "M0 -19L19 0L0 19L-19 0Z"); F(g, PC.gold[0], "M0 -17.6L17.6 0L0 17.6L-17.6 0Z"); F(g, PC.red[0], "M0 -15.6L15.6 0L0 15.6L-15.6 0Z"); L(g, PC.gold[1], 0.7, "M0 -13L13 0L0 13L-13 0Z"); g.fillStyle = "#ffe48a"; g.font = `bold 15px ${HAN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(CH[c], 0, 0.8); });
function hitFx(g, q, k) { const e = 1 - seg(k, 0.55, 1), z = (0.5 + 0.62 * out(min(1, k * 5)) - 0.12 * seg(k, 0.2, 0.4)) * q.big; if (!q.few) { glow(g, "#ffb63e", q.x, q.y, 26 * q.big, (1 - k) * 0.6); scraps(g, 8, q.s, q.t, q.T, 130, 60, q.x, q.y); } g.save(); g.translate(q.x, q.y - 8 * k); g.rotate((rnd(q.s, 3) - 0.5) * 0.5); g.scale(z, z); g.globalAlpha *= e; g.drawImage(slipPic(q.c), -20, -20, 40, 40); g.restore(); }
/* 分灵打中：一小圈锣声 */
function dingFx(g, q, k) { ringOut(g, q.x, q.y, 5 + 13 * out(k), 2.6 * (1 - k), 1 - k, "#ffd35a"); ringOut(g, q.x, q.y, 2 + 8 * out(k), 1.6 * (1 - k), 1 - k, "#fff6cf"); }
export function parHit(o, x, y, big = 1, small = false) { const a = o.parfx; if (!a || !o._par) return; let m = 0; for (const q of a.fx) if (q.k === "hit" || q.k === "ding") m++; if (small) { if (m < 8) a.fx.push({ k: "ding", x, y, t: 0, T: 0.26 }); voice(o).party("ding"); return; } a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 16, y: y - 4 + (rnd(a.n, 2) - 0.5) * 16, t: 0, T: 0.5, big: 0.76 * big, c: a.hits++ % 4, s: a.n++ % 7, few: m > 4 }); if (m > 5) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).party("slap"); }

/* ---------- 大鼓：正面朝外，正中在 (0, 0)，半径 44 ---------- */
const drumPic = () => pic("drum", 112, 112, 3, (g) => {
  g.translate(56, 56); dot(g, PC.edge, 0, 0, 47); dot(g, PC.red[2], 0, 0, 45.4); dot(g, PC.red[0], 0, 0, 44); for (let i = 0; i < 20; i++) { const a = i * TAU / 20; dot(g, PC.gold[2], cos(a) * 40.4, sin(a) * 40.4 + 0.4, 2.6); dot(g, PC.gold[0], cos(a) * 40.4, sin(a) * 40.4, 2); dot(g, PC.gold[1], cos(a) * 40.4 - 0.6, sin(a) * 40.4 - 0.6, 0.8); }
  dot(g, PC.gold[2], 0, 0, 36.6); dot(g, "#f7e4bd", 0, 0, 35); g.fillStyle = "rgba(150,96,40,0.18)"; g.beginPath(); g.arc(0, 0, 35, 0.3, 2.9); g.arc(0, -9, 33, 2.7, 0.44, true); g.fill();
  g.strokeStyle = PC.red[0]; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.stroke(); g.fillStyle = PC.red[0]; g.font = `bold 38px ${HAN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("令", 0, 2);
});
function drumFx(g, q) { const t = q.t, z = out(min(1, t / 0.07)) * (1 + 0.16 * sin(min(1, t / 0.2) * PI)), a = 1 - seg(t, 0.36, q.T); for (const d of [0.03, 0.13]) { const u = seg(t, d, d + 0.42); if (u > 0) ringOut(g, q.x, q.y - 72, 48 + 62 * out(u), 5 * (1 - u), 1 - u, d < 0.1 ? "#ffd35a" : "#ff7a4a"); } glow(g, "#ffb63e", q.x, q.y - 72, 92, a * 0.6); g.save(); g.translate(q.x, q.y - 72); g.scale(z, z); g.globalAlpha *= a; g.drawImage(drumPic(), -56, -56, 112, 112); g.restore(); }

/* ---------- 春联：从 (x, y) 往下展开 h，字在上面 ---------- */
const coupPic = (s) => pic("cp" + s, 34, 132, 2.5, (g) => { F(g, PC.gold[2], "M2 0h30v132h-30z"); F(g, PC.red[0], "M3.4 0h27.2v132h-27.2z"); F(g, PC.red[1], "M3.4 0h2.6v132h-2.6z"); g.strokeStyle = PC.gold[0]; g.lineWidth = 1; g.strokeRect(6.4, 5, 21.2, 122); g.fillStyle = "#ffe48a"; g.font = `bold 23px ${HAN}`; g.textAlign = "center"; g.textBaseline = "middle"; [...s].forEach((c, i) => g.fillText(c, 17, 24 + i * 28.6)); });
function couplet(g, x, y, k, s, sw) { if (k <= 0.01) return; const h = 132 * k; g.save(); g.translate(x, y); g.rotate(sw); g.drawImage(coupPic(s), 0, 0, 85, 330 * k, -17, 0, 34, h); for (const [Y, w] of [[-2.5, 21], [h - 1, 20]]) { g.fillStyle = PC.edge; g.fillRect(-w - 1, Y - 3.4, w * 2 + 2, 6.8); g.fillStyle = "#8a4a22"; g.fillRect(-w, Y - 2.4, w * 2, 4.8); g.fillStyle = PC.gold[0]; g.fillRect(-w - 1, Y - 3, 4, 6); g.fillRect(w - 3, Y - 3, 4, 6); } g.restore(); }

/* ---------- 金龙：一节一节的身子绕着圈，头在最前面 ---------- */
const bodyPic = (n, v) => pic("db" + n + (v ? "v" : ""), 34, 34, 3, (g) => { /* 朝右；背鳍朝上（圈外） */
  g.translate(17, 18); F(g, PC.edge, "M-8 -8L-2 -16L3 -8.6Z"); F(g, v ? VIO[1] : "#ff6a3a", "M-6.4 -8L-1.8 -13.8L2 -8Z"); g.fillStyle = PC.edge; g.beginPath(); g.ellipse(0, 0, 11.6, 10.6, 0, 0, TAU); g.fill(); g.fillStyle = v ? (n ? "#8a76c8" : "#b3a4e6") : n ? "#e08a28" : PC.gold[0]; g.beginPath(); g.ellipse(0, 0, 10.4, 9.4, 0, 0, TAU); g.fill();
  g.fillStyle = "#fff0b8"; g.beginPath(); g.ellipse(0, 5.6, 8.6, 3.4, 0, 0, TAU); g.fill(); g.strokeStyle = v ? VIO[0] : PC.red[0]; g.lineWidth = 1.6; for (const [x, y] of [[-5, -3], [1, -3], [-2, 1.4]]) { g.beginPath(); g.arc(x, y, 3.6, -0.6, 1.9); g.stroke(); } g.fillStyle = PC.gold[1]; g.beginPath(); g.ellipse(1, -6.4, 5, 1.4, 0, 0, TAU); g.fill(); });
const headPic = (v) => pic("dh" + (v ? "v" : ""), 72, 60, 3, (g) => { /* 朝右，脖子接在 (20, 34) */
  for (const [c, w] of [[PC.edge, 12], [v ? VIO[1] : "#ff6a3a", 9]]) L(g, c, w, "M20 30Q8 26 4 16M18 38Q6 38 1 32M22 24Q14 14 14 6"); /* 鬃毛 */
  for (const [c, w] of [[PC.edge, 6.4], [PC.gold[1], 3.8]]) L(g, c, w, "M28 20Q22 8 12 3M22 11L26 4"); /* 角 */
  F(g, PC.edge, "M16 24Q24 13 38 15Q48 14 56 19Q68 18 69 27Q69 33 60 34L46 36L62 40Q60 49 46 49Q26 50 18 42Z"); F(g, v ? "#b3a4e6" : PC.gold[0], "M18 25Q25 15 38 17Q47 16 55 21Q66 20 67 27Q67 31.6 59 32L42 34L19 34Z"); F(g, v ? "#8a76c8" : "#e08a28", "M19 34L40 35L59 41Q57 47 46 47Q27 48 19.6 41Z"); F(g, "#8e1420", "M38 34L60 32.6L60 40Z"); F(g, "#ffffff", "M46 34.2l3.4 -0.6l-1 4.4zM53 33.4l3.4 -0.4l-1.2 4.2zM50 38.4l3 1l-0.6 -3.4z");
  F(g, v ? "#e6dcff" : PC.gold[1], "M22 23Q30 17.6 40 19Q34 21 28 25Z"); dot(g, PC.edge, 40, 23, 6.2); dot(g, "#ffffff", 40, 23, 5); dot(g, "#1c1024", 41.6, 23.4, 2.6); dot(g, "#ffffff", 42.4, 22.4, 0.9); L(g, (v ? VIO[0] : PC.red[0]), 3, "M33 16.4Q40 13 47 17"); dot(g, (v ? VIO[0] : PC.red[0]), 62, 23, 1.4); F(g, PC.fur[0], "M36 46Q38 58 30 58Q34 53 29 47Z"); });
/* (x, y) 圈的正中，R 半径，h 头走到哪个角，grow 出来了几成 */
function dragon(g, x, y, R, h, grow, a, t, v) {
  const n = 35, A = g.globalAlpha; g.globalAlpha = A * a; const at = (i) => { const b = h - 0.1 - i * 0.145, r = R + 6 * sin(i * 0.5 - t * 5); return [x + cos(b) * r, y + sin(b) * r * 0.94, b + PI / 2]; };
  for (let i = Math.round(n * grow); i >= 1; i--) { const [X, Y, d] = at(i), z = i < 8 ? 1.02 : lerp(1.02, 0.4, (i - 8) / (n - 8)); g.save(); g.translate(X, Y); g.rotate(d); g.scale(z, z); g.drawImage(bodyPic(i % 2, v), -17, -18, 34, 34); g.restore(); }
  const X = x + cos(h) * R, Y = y + sin(h) * R * 0.94, d = h + PI / 2; g.save(); g.translate(X, Y); g.rotate(d); if (cos(d) < -0.05) g.scale(1, -1); g.drawImage(headPic(v), -18, -35, 72, 60); for (const [c, w] of [[PC.gold[2], 2.6], [PC.gold[1], 1.3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(46, -10); g.quadraticCurveTo(58, -24, 48 + 5 * sin(t * 7), -34); g.moveTo(47, -4); g.quadraticCurveTo(62, 4, 58 + 5 * sin(t * 7 + 1), 16); g.stroke(); } g.restore();
  const p = h + 0.66 + 0.05 * sin(t * 6), px = x + cos(p) * R, py = y + sin(p) * R * 0.94; glow(g, "#ffb63e", px, py, 26, 0.9); dot(g, PC.edge, px, py, 9); dot(g, PC.red[0], px, py, 7.8); dot(g, PC.gold[1], px, py, 3.4); g.strokeStyle = PC.gold[0]; g.lineWidth = 1.6; g.beginPath(); g.ellipse(px, py, 7.4, 3, t * 5, 0, TAU); g.stroke(); g.globalAlpha = A;
}
/* 称王那几秒：龙、春联、慢慢飘下来的红纸 */
function drawShow(g, S, x, y, v, twin) {
  if (S.a <= 0.01) return; const t = S.t; glow(g, "#ffb63e", x, y - 82, 150, 0.42 * S.a);
  for (const j of [0, 1]) { g.fillStyle = j ? "#ffc648" : "#e5382a"; g.save(); g.globalAlpha *= 0.85 * S.a; g.beginPath(); for (let i = j; i < 18; i += 2) { const u = (t * 0.42 + rnd(i, 3)) % 1, X = x + (rnd(i, Math.floor(t * 0.42 + rnd(i, 3))) - 0.5) * 250 + sin(t * 2.4 + i) * 9, Y = y - 190 + 186 * u, w = 3 * abs(cos(t * 5 + i)) + 0.5; g.rect(X - w, Y - 2, w * 2, 4); } g.fill(); g.restore(); }
  const k = twin ? 0 : out(seg(t, 0.05, 0.32)) * (S.on ? 1 : S.a); couplet(g, x + 114, y - 168, k, "聚人迎春", 0.02 * sin(t * 2.2)); couplet(g, x - 114, y - 168, k, "领队拜年", 0.02 * sin(t * 2.2 + 1));
  dragon(g, x, y - 88, 74, -PI / 2 + t * 2.1, seg(t, 0, 0.35), S.a, t, v);
}

/* ---------- 小的 ---------- */
/* 红毯：卷着往前铺。q.pts 一路走过的地方 */
function carpetFx(g, q) {
  const a = 1 - seg(q.t, q.end + 0.12, q.end + 0.42), P = q.pts; if (a <= 0 || P.length < 2) return; g.globalAlpha *= a; const up = (d) => { g.beginPath(); P.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y + d)); }; g.lineCap = "butt"; g.lineJoin = "round";
  for (const [c, w] of [[PC.edge, 13], [PC.gold[0], 11], [PC.red[0], 7.6]]) { g.strokeStyle = c; g.lineWidth = w; up(1); g.stroke(); } g.strokeStyle = PC.red[1]; g.lineWidth = 1.2; g.setLineDash([6, 7]); up(1); g.stroke(); g.setLineDash([]);
  if (q.t < q.end + 0.05) { const [x, y] = P[P.length - 1], X = x + q.f * 9, w = -q.t * 26 * q.f; dot(g, PC.edge, X, y - 5, 10); dot(g, PC.red[0], X, y - 5, 8.6); g.strokeStyle = PC.gold[0]; g.lineWidth = 1.7; g.beginPath(); for (let i = 0; i <= 22; i++) { const b = w + i * 0.5, r = 1 + i * 0.32; g[i ? "lineTo" : "moveTo"](X + cos(b) * r, y - 5 + sin(b) * r); } g.stroke(); }
}
/* 二段跳踩的小鼓 */
const tabPic = () => pic("tab", 56, 34, 3, (g) => { g.translate(28, 12); F(g, PC.edge, "M-23 -1Q-27 9 -20 18Q0 24 20 18Q27 9 23 -1Z"); F(g, PC.red[0], "M-21.6 0Q-25 9 -19 16.8Q0 22 19 16.8Q25 9 21.6 0Z"); F(g, PC.red[1], "M8 4Q14 4 21 1.6Q24 9 18.8 16Q12 18.6 8 19Z"); g.fillStyle = PC.edge; g.beginPath(); g.ellipse(0, 0, 23.4, 7.8, 0, 0, TAU); g.fill(); g.fillStyle = PC.gold[0]; g.beginPath(); g.ellipse(0, 0, 22, 6.8, 0, 0, TAU); g.fill(); g.fillStyle = "#f7e4bd"; g.beginPath(); g.ellipse(0, 0, 19.4, 5.4, 0, 0, TAU); g.fill(); for (let i = -4; i <= 4; i++) dot(g, PC.gold[1], i * 4.8, 9.2 - i * i * 0.16, 1.3); });
function tabFx(g, q, k) { const e = 1 - seg(k, 0.5, 1), sq = 1 - 0.3 * sin(min(1, q.t / 0.14) * PI); g.translate(q.x, q.y + 8 + 60 * k * k); ringOut(g, 0, 0, 22 + 30 * out(k), 4 * (1 - k), 1 - k, "#ffd35a", 0.36); g.rotate((q.s % 2 ? 1 : -1) * 0.5 * k); g.scale(1, sq); g.globalAlpha *= e; g.drawImage(tabPic(), -28, -12, 56, 34); }
function paperFx(g, q) { scraps(g, q.n, q.s, q.t, q.T, q.v, q.up, q.x, q.y); }

const DRAW = { hit: hitFx, ding: dingFx, drum: drumFx, carpet: carpetFx, tab: tabFx, paper: paperFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
let warm = false; function warmUp() { if (warm) return; warm = true; for (let i = 0; i < 4; i++) slipPic(i); drumPic(); tabPic(); for (const v of [false, true]) { bodyPic(0, v); bodyPic(1, v); headPic(v); } coupPic("聚人迎春"); coupPic("领队拜年"); for (const r of [0, 1, 2]) for (const k of ["", "b", "v"]) bodyOf(r, k); }

/* ---------- 每帧看一眼凯里在干什么 ---------- */
function tick(o, R) {
  const king = max(0, R.king() || 0), cmd = max(0, R.cmd() || 0); let a = o.parfx; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.parfx = { fx: [], n: 0, hits: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, walk: 0, king, cmd, show: { a: 0, t: king > 0 ? 1 : 0, on: false } }; warmUp(); } /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).party(k), f = o.face || 1, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, dx = o.x - a.x, jump = abs(dx) > 60;
  const S = a.show; if (king > a.king + 0.5 && !down) { S.t = 0; add("paper", 1.3, { y: o.y - 60, n: 26, v: 260, up: 170 }); say("crown"); } S.on = king > 0 && !down; S.t += dt; S.a = clamp(S.a + (S.on ? dt / 0.15 : -dt / 0.4), 0, 1); a.king = king;
  if (cmd > a.cmd + 0.5) { add("drum", 0.62, { hold: true }); add("paper", 0.9, { y: o.y - 60, n: 12, v: 190, up: 110 }); say("drum"); } a.cmd = cmd;
  if (o.st !== a.st) { if (o.st === "dodge") { a.roll = add("carpet", 1.2, { f: o.vx ? sign(o.vx) : f, end: 9, pts: [[o.x - (o.vx ? sign(o.vx) : f) * 14, o.y]] }); say("carpet"); } else if (a.st === "dodge" && a.roll) { a.roll.end = a.roll.t; a.roll = null; } if (o.st === "hurt") add("paper", 0.7, { y: o.y - 50, n: 6, v: 110, up: 60 }); }
  if (a.roll) { if (jump) a.roll.pts = [[o.x, o.y]]; else { a.roll.pts.push([o.x, o.y]); if (a.roll.pts.length > 40) a.roll.pts.shift(); } }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("tab", 0.5); say("hop"); } else if (o.ground && !a.ground && o.st !== "dodge") add("paper", 0.6, { y: o.y - 4, n: 6, v: 80, up: 90 }); a.jumps = j; a.ground = o.ground;
  if (o.ground && !jump && o.st === "run") { a.walk += trod(o, a, dx); if (a.walk > 60) { a.walk = 0; add("paper", 0.6, { x: o.x - 8 * f, y: o.y - 3, n: 3, v: 46, up: 80 }); } } a.x = o.x;
  for (const q of a.fx) if (q.hold) { q.x = o.x; q.y = o.y; } a.st = o.st; const rg = o.rig; if (rg) rg.par = a; return a;
}
const show = (g, q, cam) => { g.save(); if (cam) g.translate(-cam, 0); DRAW[q.k](g, q, clamp(q.t / q.T, 0, 1)); g.restore(); };
/* 怪和对手都没画的时候先画：金龙、春联、大鼓。正面朝外、在凯里正中间，不挡人 */
export function parBack(g, o, cam, R) { const a = tick(o, R); drawShow(g, a.show, o.x - cam, o.y, isFoe(o.C), !!(R.twin && R.twin())); for (const q of a.fx) if (q.k === "drum") show(g, q, cam); }
/* 人画之前 */
export function parUnder(g, o, cam) { const a = o.parfx; if (!a) return; for (const q of a.fx) if (q.k === "carpet" || q.k === "tab") show(g, q, cam); if (o.en >= 100 && o.hp > 0) glow(g, "#ffb63e", o.x - cam, o.y - 50, 54, 0.3 + 0.08 * sin(a.an * 5)); }
/* 人画完以后 */
export function parOver(g, o, cam) { const a = o.parfx; if (!a) return; for (const k of ["paper", "ding", "hit"]) for (const q of a.fx) if (q.k === k) show(g, q, cam); }

/* ---------- 弯刀拖着的红绸（strikes.js 叫）：O 刀尖走过的一串点，k 还剩几成 ---------- */
export function silkTail(g, O, k, t, foe) { const red = foe ? VIO : PC.red; if (O.length < 4 || k <= 0) return; const A = g.globalAlpha, n = O.length - 1; g.save(); g.lineCap = "round"; g.lineJoin = "round"; for (const [c, w] of [[red[2], 7], [red[0], 5], [PC.gold[1], 1.1]]) { g.strokeStyle = c; g.lineWidth = w * k; g.globalAlpha = A * min(1, k * 1.4); g.beginPath(); for (let i = 0; i <= n; i++) { const p = O[i], q = O[min(n, i + 1)], r = O[max(0, i - 1)], b = Math.atan2(q[1] - r[1], q[0] - r[0]) + PI / 2, d = sin(i * 0.55 - t * 16) * (1 + 5 * (1 - i / n)) + (c === PC.gold[1] ? -1.6 : 0); g[i ? "lineTo" : "moveTo"](p[0] + cos(b) * d, p[1] + sin(b) * d); } g.stroke(); } g.restore(); g.globalAlpha = A; }

/* ---------- 三个分灵 ----------
   role 0 打灯笼、1 敲锣、2 舞狮。身子存成图（倒戈的另一套），拿的东西每帧画 */
const ROLE = [["#f08c34", "#ffc470", "#a8481a"], ["#1fa08c", "#74dcc4", "#0c5a58"], ["#f4b93c", "#fff0a6", "#a8620f"]], FOES = [["#b4568e", "#e69ac4", "#6a2450"], ["#4870b8", "#94b4ee", "#22386e"], ["#c4bcde", "#f2eeff", "#6c5f96"]], DARK = ["#3a2c46", "#5e4a70", "#1a1224"], pal = (r, k) => (k === "b" ? DARK : k === "v" ? FOES[r] : ROLE[r]);
const bodyOf = (role, k, white) => pic("sp" + role + k + (white ? "w" : ""), 52, 84, 4, (g) => {
  if (white) { g.drawImage(bodyOf(role, k), 0, 0, 52, 84); g.globalCompositeOperation = "source-in"; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 52, 84); return; }
  const bad = k === "b", [c, hi, dk] = pal(role, k), skin = bad ? "#c9b4d2" : "#fff1dc", trim = bad ? "#7a5a90" : PC.gold[0]; g.translate(25, 76); /* (0, 0) = 分灵的脚底 */
  F(g, dk, "M-10.4 -41Q-16 -14 -9 3L9 3Q15 -14 10.6 -41Z"); F(g, c, "M-9.4 -41Q-14.6 -14 -7.6 3L7.8 3Q13.4 -14 9.6 -41Z"); F(g, hi, "M4 -40L9.4 -40Q12.8 -20 9.6 -4Q7 -20 4 -40Z"); F(g, trim, "M-11 -24.6Q0 -21.4 11.6 -24.6L11.8 -21Q0 -17.8 -11.6 -21Z"); L(g, trim, 1.6, "M1 -40L1.6 -4");
  F(g, bad ? "#54405f" : PC.fur[0], "M-10.4 -43.6Q0 -38 10.8 -43.6L10 -37.6Q0 -33.6 -9.6 -37.6Z");
  /* 头、尖耳朵、帽子 */
  F(g, dk, "M-3 -53L-17.4 -58.6L-5 -45.6Z"); F(g, skin, "M-3 -52L-15.4 -57.2L-4.6 -46.6Z"); dot(g, dk, 1, -49, 9.2); dot(g, skin, 1, -49, 8.2); if (!bad) { g.fillStyle = "rgba(236,104,80,0.4)"; g.beginPath(); g.ellipse(4.4, -45.8, 2.2, 1.3, 0, 0, TAU); g.fill(); L(g, "#4a2a30", 1.2, "M3 -49.6Q4.6 -51.4 6.2 -49.6"); L(g, "#a8544c", 1, "M4.6 -44.6Q6 -43.6 7.2 -45"); } else { dot(g, "#ff3b3b", 5, -49.6, 1.9); L(g, "#2a1430", 1.6, "M2 -53L7.6 -51.4"); }
  if (role !== 2) { F(g, dk, "M-9.4 -51.6Q-9.6 -62 1 -62Q11 -62 10.8 -52.4Z"); F(g, bad ? c : k ? VIO[0] : PC.red[0], "M-8.2 -52.6Q-8.4 -60.8 1 -60.8Q9.8 -60.8 9.6 -53.2Z"); F(g, trim, "M-10 -54.4Q0 -57 11.4 -54.8L11 -51.2Q0 -53.4 -9.8 -50.8Z"); dot(g, trim, 1, -62.6, 2.8); }
  /* 下半身淡下去：飘着的，没有脚 */
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "destination-in"; const G = g.createLinearGradient(0, 0, 0, 84 * 4); G.addColorStop(0, "#000"); G.addColorStop(0.62, "#000"); G.addColorStop(0.95, "rgba(0,0,0,0)"); g.fillStyle = G; g.fillRect(0, 0, 52 * 4, 84 * 4);
});
/* 狮头：下巴单独画，会张合。(0, 0) 脖子 */
const lionPic = (k) => pic("lion" + k, 48, 44, 4, (g) => {
  const bad = k === "b", [c, hi, dk] = pal(2, k), fur = bad ? "#8a78a0" : PC.fur[0], eye = bad ? "#ff3b3b" : "#1c1024", red = bad ? "#5a2040" : k ? VIO[0] : PC.red[0]; g.translate(20, 34);
  for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.36; dot(g, dk, 2 + cos(a) * 15, -13 + sin(a) * 13.4, 5.4); } for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.36; dot(g, fur, 2 + cos(a) * 14.6, -13 + sin(a) * 13, 4.3); }
  F(g, dk, "M-10 -4Q-13 -26 6 -27Q20 -26 24 -12Q25 -5 19 -5L-6 -2Z"); F(g, c, "M-8.6 -5Q-11 -24.6 6 -25.6Q18.6 -24.6 22.6 -12Q23.2 -6.6 18.6 -6.4L-5 -3.6Z"); F(g, hi, "M2 -24.6Q14 -25 19 -16Q10 -20 0 -19Z"); F(g, red, "M-6 -6.6Q8 -10 22.4 -9.4L21.6 -6.2L-5 -3.4Z");
  F(g, fur, "M2 -19Q9 -23.6 15.4 -18.4L14 -15.4Q8 -18.6 3 -15.6Z"); dot(g, dk, 9.4, -13.4, 4.8); dot(g, "#ffffff", 9.4, -13.4, 3.9); dot(g, eye, 10.4, -13, 2.1); dot(g, red, 20.6, -13, 2.7); dot(g, red, 3, -28, 3); dot(g, bad ? hi : PC.gold[1], 3, -28.6, 1.4); F(g, "#ffffff", "M6 -8l2.4 0l-1.2 3zM11 -8.4l2.4 0l-1.2 3zM16 -8.6l2.4 0l-1.2 3z");
});
const jawPic = (k) => pic("jaw" + k, 30, 16, 4, (g) => { const bad = k === "b", [c, , dk] = pal(2, k); g.translate(4, 4); F(g, dk, "M-2 -2L22 -2.4Q21 6 11 7.4Q1 8 -2 -2Z"); F(g, bad ? "#5a2040" : PC.red[2], "M-0.6 -1L20.6 -1.4Q19 3 10 3.6Q2 4 -0.6 -1Z"); F(g, c, "M0 1Q9 5 20 0.6Q18 5.4 10.6 6Q2 6.4 0 1Z"); F(g, bad ? "#8a78a0" : PC.fur[0], "M5 5.6L9 12L12 6L15 10L17 4.4Z"); });
const lionTail = (g, t, k) => { const bad = k === "b", C = pal(2, k); const b = 0.4 * sin(t * 7); g.save(); g.translate(-10, -20); g.rotate(b - 0.5); L(g, C[2], 4.4, "M0 0Q-7 -2 -9 -10"); L(g, bad ? C[1] : C[0], 2.6, "M0 0Q-7 -2 -9 -10"); dot(g, bad ? "#8a78a0" : PC.fur[0], -9, -11, 3.6); g.restore(); };
const gongPic = (bad) => pic("gong" + (bad ? "b" : ""), 26, 26, 4, (g) => { g.translate(13, 13); dot(g, bad ? DARK[2] : PC.gold[2], 0, 0, 11.6); dot(g, bad ? DARK[1] : PC.gold[0], 0, 0, 10.4); dot(g, bad ? DARK[0] : "#f7c95a", 0, 0, 7); dot(g, bad ? DARK[1] : PC.gold[1], 0, 0, 3.4); });
const crownPic = () => pic("crn", 22, 16, 4, (g) => { g.translate(11, 14); F(g, PC.edge, "M-8.6 0.8L-8.6 -8L-4.4 -4.4L0 -11.6L4.4 -4.4L8.6 -8L8.6 0.8Z"); F(g, "#ffd76a", "M-7.4 0L-7.4 -5.8L-4 -2.8L0 -9L4 -2.8L7.4 -5.8L7.4 0Z"); dot(g, PC.red[0], 0, -2.6, 1.4); });
/* f 跟 drawMinions 收到的一样；ring 脚底那圈的颜色；floor(m) 那个分灵脚下的地有多高；K 数值 */
export function drawParty(g, f, K, floor) {
  const ring = f.isFoe ? "255,96,106" : f.isAlly ? "120,200,255" : "255,206,96", t = f.anim, side = isFoe(f.C) ? "v" : "";
  for (const m of f.minions) {
    const a = m.ko ? max(0, 1 - m.dieT / 0.5) : min(1, 1 - max(0, m.spawn) / 0.35); if (a <= 0) continue;
    const role = abs(m.id | 0) % 3, bad = m.traitor, kk = bad ? "b" : side, king = !bad && f.kingT > 0, bob = sin(t * 4 + m.bob) * 2.5, x = m.x, y = m.y - (m.ko ? m.dieT * 40 : 0) - 6 + bob, s = m.face || 1, gy = floor(m), al = a * (m.ko ? 0.6 : 0.95);
    g.save(); g.lineCap = g.lineJoin = "round"; g.globalAlpha = a; g.fillStyle = "rgba(0,0,0,0.24)"; g.beginPath(); g.ellipse(x, gy, 13, 3.5, 0, 0, 7); g.fill(); if (!m.ko) { g.strokeStyle = `rgba(${bad ? "255,60,70" : ring},0.8)`; g.lineWidth = 1.7; g.beginPath(); g.ellipse(x, gy, 14, 4, 0, 0, 7); g.stroke(); }
    if (m.spawn > 0) scraps(g, 10, m.id % 7, 0.35 - m.spawn, 0.5, 170, 70, x, y - 32); if (m.ko) scraps(g, 12, m.id % 7, m.dieT, 0.5, 190, 60, x, y - 32);
    g.globalAlpha = al; glow(g, bad ? "#ff3b4a" : king ? "#ffd35a" : side ? "#a98cff" : "#ffb63e", x, y - 32, king ? 42 : 34, king ? 0.62 : bad ? 0.55 : 0.3); g.translate(x, y); g.scale(s, 1);
    /* 出手：0.26 秒抬起来，然后打下去。跟原来的分灵一样看得出来要打了 */
    const sw = m.swing >= 0 ? min(1, m.swing / max(0.05, K.wind)) : 0, hit = m.swing >= 0 && m.swung, on = m.swing >= 0, white = m.flashT > 0, body = bodyOf(role, kk, white), lunge = hit ? 9 : on ? -4 * sw : 0;
    if (role === 2) lionTail(g, t + m.bob, kk); g.save(); g.translate(lunge * 0.5, 0); g.rotate(on ? (hit ? 0.16 : -0.14 * sw) : (m.vx ? 0.1 : 0)); g.drawImage(body, -25, -76, 52, 84); g.restore();
    if (role === 0) { const b = on ? (hit ? 0.5 : -1.5 + 2 * sw * sw * 0.9) : -0.62 + 0.07 * sin(t * 3 + m.bob), hx = 7, hy = -32, ex = hx + cos(b) * 21, ey = hy + sin(b) * 21; for (const [c, w] of [[PC.edge, 3.8], [bad ? "#5e4a70" : "#a8642c", 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(hx - cos(b) * 7, hy - sin(b) * 7); g.lineTo(ex, ey); g.stroke(); } dot(g, bad ? "#c9b4d2" : "#fff1dc", hx, hy, 2.8); if (bad) { g.save(); g.translate(ex, ey); g.rotate(0.12 * sin(t * 4)); F(g, DARK[2], "M-5 4Q-9 10 -5 16L5 16Q9 10 5 4Z"); F(g, DARK[0], "M-4 5Q-7.6 10 -4 15L4 15Q7.6 10 4 5Z"); g.restore(); } else lamp(g, ex, ey, 0.6, 0.16 * sin(t * 4 + m.bob) + (hit ? -0.5 : 0), king ? 1 : 0.55); }
    else if (role === 1) { const b = on ? (hit ? -0.1 : -0.3 - 1.4 * sw) : -0.9 + 0.12 * sin(t * 3 + m.bob), gx = 17 + (hit ? 5 : 0), hx = 3, hy = -30, ex = hx + cos(b) * 14, ey = hy + sin(b) * 14; g.save(); g.translate(gx, -33); L(g, bad ? DARK[1] : PC.red[0], 1.8, "M-4 -16L-3 -8M4 -16L3 -8M-4 -16L4 -16"); g.scale(0.82, 1); g.drawImage(gongPic(bad), -13, -13, 26, 26); g.restore(); if (hit) { const u = min(1, (m.swing - K.wind) / 0.18); ringOut(g, gx, -33, 12 + 16 * out(max(0, u)), 3 * (1 - u) + 0.3, 1 - u, bad ? "#ff5a6a" : "#ffe08a", 1); } for (const [c, w] of [[PC.edge, 3.6], [bad ? "#5e4a70" : "#a8642c", 1.9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(hx, hy); g.lineTo(ex, ey); g.stroke(); } dot(g, bad ? DARK[1] : PC.red[0], ex, ey, 3.4); dot(g, bad ? "#c9b4d2" : "#fff1dc", hx, hy, 2.8); }
    else { const open = on ? (hit ? 0.05 : 0.75 * sw) : 0.16 + 0.14 * sin(t * 6 + m.bob); g.save(); g.translate(3 + lunge, -42 - (on && !hit ? 3 * sw : 0)); g.rotate(hit ? 0.2 : -0.08 + 0.06 * sin(t * 5 + m.bob)); g.save(); g.translate(1, -4); g.rotate(open); g.drawImage(jawPic(kk), -4, -4, 30, 16); g.restore(); g.drawImage(lionPic(kk), -20, -34, 48, 44); g.restore(); }
    if (king) g.drawImage(crownPic(), role === 2 ? -8 + lunge : -10, role === 2 ? -86 : -78, 22, 16); g.restore();
    if (!m.ko && !m.safe() && m.hits > 0) { g.save(); g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x - 11, y - 84, 22, 4); g.fillStyle = bad ? "#ff6b6b" : "#ffe08a"; g.fillRect(x - 10, y - 83, 20 * (1 - m.hits / K.hits), 2); g.restore(); }
  }
}
