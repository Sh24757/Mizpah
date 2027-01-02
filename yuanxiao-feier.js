/* 皮肤「元宵」（费尔，2027-01-01）。代号 yuanxiao，登记名 feier-yuanxiao。骨架、判定、出招时间都不动，只换样子、拿法、站着和走路的小动作、特效。
   先得一眼看出是费尔：脸、眼睛（CALM 眼皮）、长眉毛、尖耳朵、往后拢的白头发，位置和形状都是他自己的（rig-looks.js 的 feier），别改轮廓、别放大眼睛、别把嘴画厚。
   加的：鼻尖和耳朵尖冻红了，眼角多两道细纹，眼睛里映着灯火，后脑勺那把头发扎一根红绳。深蓝长衣换成暗红棉袍：绗了线，毛领子、毛袖口，金边绣一排小灯笼；腰上那串钥匙换成一串灯谜。拐杖换成挑灯的竹竿，油灯换成羊花灯。
   形态：重击那一下翻脸（a.mask 1 陪笑的娃娃脸 / 2 黑凶脸，棉袍翻过来黑里子朝外）；大招的时候当灯官（a.gala：乌纱帽挂小灯，大红官袍，羊灯变大驮着他）。跳起来羊灯鼓成一盏孔明灯，在上面拽着他（a.air、a.fall）。
   表情：平时缩着脖子左右偷看；越怕眉毛挑得越高、眼睛睁得越圆、冒冷汗；那几夜眉毛全竖起来；翻脸那一下眼神变冷；烤手、摸羊头的时候眯眼笑。
   残血（a.torn 0~2，跟着羊灯的破口走）：脸上蹭了灰、头发翘起几根、棉袍烧出窟窿露着里子、下摆缺一块、灯谜掉两张。只脏不变形，脸还是他的脸。
   这里是人的样子，画法、坐标跟 rig-looks.js 一样；羊花灯在 yuanxiao-lamps.js，小动作、特效在 yuanxiao-feier-fx.js（A.s.yx 就是那边的 a）。 */
import { addLooks, tone, fill, line, dot, seg, shaded, strand, cape, skirt, face, eye, SHADE } from "./rig-looks.js?v=1798848859";
import { shade, locks, longEar } from "./hair.js?v=1798848859";
import { palOf, glow, drawSheep, drawLamp } from "./yuanxiao-lamps.js?v=1798848859";
import { slipShape } from "./yuanxiao-feier-fx.js?v=1798848859";

const PI = Math.PI, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => k * k * (3 - 2 * k);
const ZERO = { fear: 0, hot: 0, sw: 0, slip: 0, turn: 1, look: 0, peek: 0, face: 1, cold: 0, joy: 0, shine: 0, step: 0, run: 0, mv: 0, act: null, torn: 0, dance: 0, air: 0, fall: 0, gala: 0, mask: 0, flip: 0 };
/* ---------- 两个形态（站长：「限定可以加个形态，比如重击是另一个形态，大招是另一个形态」） ----------
   只换衣服的颜色，灯、面具、眼睛里的火还是原来那套（S.B）。
   dark 翻脸：棉袍翻过来，黑里子朝外；gala 灯官：大红官袍，镶金白毛边 */
const WEAR = {
  dark: { a: { coat: ["#2d2633", "#51455c", "#17121c"], lining: "#9a352c", fur: ["#6a5661", "#8f7884", "#3c2f39"], sash: ["#8c1f1c", "#d33a2c", "#4f1212"] }, b: { coat: ["#0f1622", "#2b3b52", "#070b12"], lining: "#2a6078", fur: ["#3c4a5e", "#5c6d84", "#1f2936"], sash: ["#2a6078", "#5fc3e0", "#163642"] } },
  gala: { a: { coat: ["#bf2f1f", "#f0703e", "#7e1a17"], lining: "#fff0cf", fur: ["#fff4d8", "#ffffff", "#e0b766"], sash: ["#d9a744", "#f7dc8e", "#8a5d1d"] }, b: { coat: ["#2f6a92", "#7cc0e2", "#173a54"], lining: "#d8eefa", fur: ["#d8eefa", "#ffffff", "#8fb3c8"], sash: ["#8fb3c4", "#dcf2fa", "#4b6775"] } }
};
const worn = (B, k) => { if (!k) return B; const t = WEAR[k][B.id]; return t.P || (t.P = { ...B, ...t, P: undefined }); };
let S = { P: palOf(null), B: palOf(null), a: ZERO, an: 0, base: null, lit: 0 }, cuffs = null; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */

const a_torn = () => S.a.torn || 0; /* 残血：0 好好的，1 破一个口，2 破两个 */
/* 一排毛：沿着一串点画一圈圈小绒球。先垫影子，再铺亮的 */
const fluff = (g, P, L) => { for (const [c, d, y] of [[P.line, 0.9, 0], [P.fur[2], 0, 0.5], [P.fur[0], -0.4, -0.2], [P.fur[1], -2, -1]]) { g.fillStyle = c; g.beginPath(); for (const [x, Y, r] of L) { const q = max(0.4, r + d); g.moveTo(x + q, Y + y); g.arc(x, Y + y, q, 0, 7); } g.fill(); } };
/* 折线两头各写一份，按 k 混着画：眉毛、嘴用 */
const mixLine = (g, c, w, sets) => { const n = sets[0][1].length, p = new Array(n).fill(0); let left = 1; for (const [k, L] of sets) { const q = min(left, k); left -= q; for (let i = 0; i < n; i++) p[i] += L[i] * q; } g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };

/* ---------- 脸 ----------
   眼睛、眉毛、皱纹、嘴都在他平滑版那张的位置上 */
function visage(g, C, A, P, a) {
  const st = A.s.st, down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", f = down || ouch ? 0 : a.fear, h = down || ouch ? 0 : a.hot, c = down || ouch ? 0 : a.cold, joy = down || ouch ? 0 : a.joy, bl = (S.an + 0.4) % 3.7, blink = !h && !c && st !== "attack" && bl < 0.12, x = 8.6 + a.peek * 0.9, y = -65.6, ink = "#1b1830", an = S.an;
  g.save(); g.beginPath(); g.arc(2, -67, 11, 0, 7); g.clip(); const warm = g.createRadialGradient(13, -55, 0, 13, -55, 17), L = P.id === "a" ? "255,160,62" : "96,206,246", k = 0.34 + 0.22 * max(a.shine, joy, h); warm.addColorStop(0, `rgba(${L},${k})`); warm.addColorStop(1, `rgba(${L},0)`); g.fillStyle = warm; g.fillRect(-10, -80, 26, 26); /* 灯从底下照上来 */
  if (c > 0.02) { g.fillStyle = `rgba(28,16,48,${0.34 * c})`; g.fillRect(-10, -79, 26, 12); } const N = g.createRadialGradient(12.4, -63.4, 0, 12.4, -63.4, 4.2), R = P.id === "a" ? "226,74,58" : "92,150,206"; N.addColorStop(0, `rgba(${R},0.75)`); N.addColorStop(0.5, `rgba(${R},0.4)`); N.addColorStop(1, `rgba(${R},0)`); g.fillStyle = N; g.fillRect(7, -69, 10, 11); const T = a.torn || 0; if (T > 0.02) { g.fillStyle = `rgba(52,34,40,${0.42 * min(1, T)})`; g.beginPath(); g.ellipse(4.4, -62.2, 2.7, 1.3, -0.5, 0, 7); g.ellipse(2.6, -60.4, 1.7, 0.9, -0.4, 0, 7); g.fill(); if (T > 1) { g.fillStyle = `rgba(52,34,40,${0.4 * (T - 1)})`; g.beginPath(); g.ellipse(9.8, -74.8, 2.6, 1.1, 0.35, 0, 7); g.fill(); } } /* 残血：脸上蹭的灰 */ g.restore(); /* 鼻尖冻红了 */
  line(g, "rgba(120,66,42,0.5)", 0.9, "M4.6 -63.2Q6.2 -61.6 5.9 -59.4M10.8 -63.4L12.7 -62.6M8.4 -76.4Q10.4 -76.8 12 -76"); line(g, "rgba(120,66,42,0.38)", 0.75, "M7.2 -78.2Q9 -78.6 10.6 -78M4.6 -65.8L2.9 -66.5M4.7 -64.7L3.1 -64.3"); /* 皱纹：原来那几道，眼角再加两道 */
  if (down || ouch || blink || joy > 0.5 || (A.s.eyes != null && A.s.eyes < 0.35)) line(g, ink, 1.4, ouch ? "M6 -67L9.4 -65.6L6.2 -64.2" : joy > 0.5 && !down ? "M6 -65Q8.4 -68 10.8 -65" : "M6 -65.4Q8.4 -63.8 10.8 -65.5");
  else { const b = lerp(lerp(lerp(0.62, 0.9, f), 0.5, h), 0.36, c), t = lerp(lerp(lerp(0.64, 0.94, f), 0.05, h), 0.24, c), u = lerp(lerp(0.5, 0.8, f), 0, max(h, c)); eye(g, { ...A, px: null }, { w: 1.8, h: 2.4, shine: 0.64, x, y, lid: [b, t, u] }); g.save(); g.globalAlpha *= 0.85; g.fillStyle = c > 0.5 ? "#9fb4d8" : P.lamp[0]; g.beginPath(); g.ellipse(x, y + 1.3, 0.95, 0.62 + 0.3 * h, 0, 0, 7); g.fill(); g.restore(); } /* 眼睛里映着灯火 */
  const sh = f > 0.3 ? sin(an * 37) * 0.35 * f : 0, m = "rgba(110,50,46,0.78)"; /* 嘴：细细一条 */
  if (f > 0.55 && !joy) line(g, m, 1.1, `M7.4 ${-59 + sh}L8.8 ${-59.9 - sh}L10.2 ${-58.9 + sh}L11.7 ${-59.8 - sh}`); else mixLine(g, m, 1.1, [[joy, [7.4, -59.9, 9.6, -57.8, 11.8, -60.2]], [c, [7.5, -59.2, 9.9, -58.6, 12.2, -60.2]], [h, [7.4, -59.2, 9.6, -59.4, 11.9, -59.3]], [ouch ? 1 : 0, [7.6, -58.4, 9.6, -60.6, 11.6, -58.6]], [1, [7.6, -58.6, 9.6, -59.8, 11.7, -59]]]);
  if (f > 0.5) { const q = (an * 0.9) % 1; g.save(); g.globalAlpha *= min(1, (1 - q) * 3) * min(1, (f - 0.5) * 4); fill(g, "#dff2ff", `M3.2 ${-74 + 9 * q}q1.7 2.3 0 3.4q-1.7 -1.1 0 -3.4Z`); g.restore(); } /* 冷汗 */
}
/* 长眉毛：还是他那两笔。怕的时候靠鼻子那头往上挑，那几夜整个竖起来，冷下来就压平 */
function brows(g, C, a, st) { const down = st === "ko" || st === "dead", ouch = st === "hurt" || st === "stun", f = down ? 0 : ouch ? 0.8 : a.fear, h = down || ouch ? 0 : a.hot, c = down || ouch ? 0 : a.cold, col = tone(C.hair, 0.4), sh = f > 0.3 ? sin(S.an * 41) * 0.3 * f : 0; for (const [q, w, z] of [["rgba(70,40,40,0.35)", 0.7, 0.5], [col, 0, 0]]) { mixLine(g, q, 2.4 + w, [[h, [4.2, -74.4 + z, 8, -74 + z, 11.6, -69.8 + z]], [c, [4.4, -71.4 + z, 8, -71.8 + z, 11.8, -69.9 + z]], [f, [4.6, -70.8 + z, 7.4, -74.8 + z + sh, 11.4, -75.2 + z + sh]], [1, [4.6, -70.6 + z, 7.6, -73.4 + z, 11.2, -73.4 + z]]]); mixLine(g, q, 1.7 + w, [[h, [4.6, -74.2 + z, 3.4, -77 + z, 1.2, -79 + z]], [c, [4.6, -71.4 + z, 3.4, -70.8 + z, 1.8, -69.6 + z]], [1, [4.8, -70.6 + z, 4, -69 + z, 3, -67.2 + z]]]); } }

/* ---------- 形态：纸面具、灯官帽 ----------
   面具像变脸一样从上往下翻。1 投靠：陪着笑的大头娃娃脸；2 翻脸：黑底金眉的凶脸 */
function paperMask(g, P, kind, k) {
  const a = P.id === "a", O = "M-6.6 -68Q-6.4 -78.4 4.6 -78.6Q15.2 -78.2 15 -67Q14.4 -56 4.8 -55.2Q-5.8 -55.8 -6.6 -68Z"; g.save(); g.translate(0, -78); g.scale(1, max(0.08, k)); g.translate(0, 78); line(g, P.line, 2.2, O);
  if (kind === 1) { fill(g, a ? "#fff2de" : "#dcf0fa", O); g.globalAlpha *= 0.75; dot(g, P.red[1], -1.4, -62.6, 2.9); dot(g, P.red[1], 11.4, -62.6, 2.5); g.globalAlpha /= 0.75; line(g, P.line, 1.9, "M-2.4 -67.4Q0.6 -71.6 3.6 -67.6M7.2 -67.6Q9.8 -71.4 12.4 -67.4"); line(g, P.line, 1.1, "M-2.6 -72.6Q0.4 -75 3 -73.4M7.8 -73.4Q10.2 -75 12.6 -72.8"); fill(g, P.line, "M0.6 -61.8Q5.8 -52.6 11 -61.8Q5.8 -59.4 0.6 -61.8Z"); fill(g, P.red[0], "M1.8 -60.9Q5.8 -54.4 9.8 -60.9Q5.8 -58.8 1.8 -60.9Z"); dot(g, P.red[0], 5.4, -74.6, 1.7); dot(g, P.gold[1], 5.4, -74.6, 0.7); }
  else { fill(g, a ? "#231a24" : "#0c131d", O); fill(g, P.red[0], "M3.4 -78.4L7.8 -78.4L7.2 -66L5.8 -63.4L4.4 -66Z"); for (const [c, w] of [[P.gold[0], 2.7], [P.gold[1], 1]]) line(g, c, w, "M-3.8 -73.8Q-0.6 -76 3.4 -70.4M8 -70.4Q11 -75.6 13.6 -73.4"); fill(g, "#fffdf4", "M-3 -68.6Q0.6 -70.8 3.8 -66.6Q0.4 -65 -3 -68.6Z"); fill(g, "#fffdf4", "M7.8 -66.6Q10.4 -70.6 13 -68.6Q10.8 -65.2 7.8 -66.6Z"); dot(g, P.red[0], 1.1, -67.7, 1.15); dot(g, P.red[0], 10, -67.7, 1.05); fill(g, P.red[0], "M-0.8 -60.2Q5.6 -64.4 12 -60.2Q5.6 -56 -0.8 -60.2Z"); line(g, "#fffdf4", 1.3, "M1 -60.2L10.4 -60.2"); line(g, P.line, 0.7, "M3.4 -61L3.4 -59.4M5.8 -61.2L5.8 -59.2M8.2 -61L8.2 -59.4"); line(g, P.gold[0], 1, "M-4.2 -63.6Q-2.2 -62.6 -2.6 -60.4M13.4 -63.4Q11.8 -62.4 12.2 -60.6"); }
  g.restore();
}
/* 灯官的乌纱帽：两根帽翅一颤一颤，翅尖各挂一盏小灯，顶上一朵火 */
function officialHat(g, P, A, a) {
  const k = min(1, a.gala * 1.4), t = S.an, sw = sin(t * (a.mv ? a.run * 9 + 6 : 3)) * (0.07 + 0.1 * a.mv) + (a.hatV || 0), ink = P.id === "a" ? ["#2a212c", "#4b3d4e", "#15101a"] : ["#101823", "#31435a", "#070b12"]; g.save(); g.translate(1, -77.4 - 16 * (1 - k)); g.globalAlpha *= k;
  for (const m of [-1, 1]) { const x0 = m < 0 ? -10.4 : 10.6, r = m * (sw + 0.1) - 0.02, x1 = x0 + m * cos(r) * 15, y1 = -5 + sin(r * m) * -15 * m * m; g.save(); g.translate(x0, -5); g.rotate(m < 0 ? PI - r : r); g.beginPath(); g.ellipse(8, 0, 8.4, 3, 0, 0, 7); g.fillStyle = P.line; g.fill(); g.beginPath(); g.ellipse(8, 0, 7.4, 2.1, 0, 0, 7); g.fillStyle = ink[1]; g.fill(); line(g, P.gold[0], 0.8, "M1 0L14 0"); g.restore(); void y1; drawLamp(g, P, x1, -5 + Math.sin(m < 0 ? PI - r : r) * 15 + 5.6, 0.36, 1, -sw * m); }
  const low = "M-11.6 1.6Q-12.4 -9.4 0 -10Q12.6 -9.6 12.4 1.6Q0 -2.4 -11.6 1.6Z", top = "M-7.6 -8Q-8 -15.6 1.4 -16.2Q10.4 -15.6 9.4 -8.2Q1 -10.6 -7.6 -8Z"; for (const d of [top, low]) { line(g, P.line, 1.9, d); fill(g, ink[0], d); } line(g, ink[1], 1.2, "M-4.6 -13Q0 -15.2 5 -14M-8 -5.4Q-4 -8.4 2 -8.4"); line(g, P.gold[0], 2, "M-11.4 0.6Q0 -3.6 12.2 0.6"); line(g, P.gold[1], 0.7, "M-10.6 0Q0 -4 11.4 0"); dot(g, P.line, 5.4, -4.6, 2.9); dot(g, P.red[0], 5.4, -4.6, 2.1); dot(g, P.red[1], 4.8, -5.2, 0.8);
  glow(g, P.ember[0], 1, -18.6, 10, 0.7); for (const [c, m] of [[P.ember[0], 1], [P.ember[1], 0.66], [P.ember[2], 0.34]]) { const h = 7 * m * (0.9 + 0.14 * sin(t * 19)), q = sin(t * 13) * 1.2; g.fillStyle = c; g.beginPath(); g.moveTo(1 - h * 0.34, -15.8); g.quadraticCurveTo(1 - h * 0.34, -15.8 - h * 0.5, 1 + q * m, -15.8 - h); g.quadraticCurveTo(1 + h * 0.4, -15.8 - h * 0.42, 1 + h * 0.34, -15.8); g.fill(); }
  g.restore();
}

/* 挑灯的竹竿：手在 (0, 18)，尖在 (0, L)。竹节、铜钩、红穗子；大招好了钩子烧红 */
function rod(g, P, L, tail) {
  const y0 = 18 - tail, m = L - 7; g.lineCap = "butt"; if (P.rim) line(g, P.rim, 5.8, `M0 ${y0 - 1}L0 ${m}`); line(g, P.line, 4.8, `M0 ${y0 - 1}L0 ${m}`); line(g, P.bamboo[0], 3.2, `M0 ${y0}L0 ${m}`); line(g, P.bamboo[1], 1, `M-0.8 ${y0}L-0.8 ${m}`); for (let y = y0 + 7; y < m - 4; y += 12.5) { line(g, P.bamboo[2], 4.4, `M0 ${y - 0.6}L0 ${y + 0.6}`); line(g, P.bamboo[1], 3.6, `M0 ${y + 0.6}L0 ${y + 1.2}`); } line(g, P.line, 5, `M0 ${y0 - 1.4}L0 ${y0 + 3}`); line(g, P.gold[0], 3.4, `M0 ${y0 - 0.4}L0 ${y0 + 2.2}`);
  g.lineCap = "round"; const d = `M0 ${m - 1}L0 ${m + 1}Q0.4 ${L + 1.4} 5 ${L + 0.4}Q9.4 ${L - 1.6} 8 ${L - 7}`; for (const [c, w] of [[P.line, 5], [P.gold[0], 3.1], [P.gold[1], 1]]) line(g, c, w, d); line(g, P.line, 5.6, `M0 ${m - 3}L0 ${m}`); line(g, P.gold[0], 4.2, `M0 ${m - 2.6}L0 ${m - 0.4}`); if (S.lit > 0.1) { glow(g, P.ember[0], 4, L - 2, 13, 0.8 * S.lit); line(g, P.ember[2], 1.4, d); }
}
/* 竿子上的红穗子：不管竿子朝哪，总是往下垂 */
function tassel(g, P, y, sw) { const b = S.base, t = g.getTransform(), det = b ? b.a * b.d - b.b * b.c : 0; if (!det) return; const px = t.c * y + t.e, py = t.d * y + t.f, X = (b.d * (px - b.e) - b.c * (py - b.f)) / det, Y = (-b.b * (px - b.e) + b.a * (py - b.f)) / det; g.save(); g.setTransform(b); g.translate(X, Y); g.rotate(sw); for (const [c, w] of [[P.line, 2.4], [P.red[0], 1.2]]) line(g, c, w, "M0 0L0 5"); dot(g, P.line, 0, 5.6, 2.5); dot(g, P.gold[1], 0, 5.6, 1.7); for (const [c, w] of [[P.line, 5], [P.red[0], 3.4]]) line(g, c, w, "M0 8L0 14"); line(g, P.red[1], 0.8, "M-1 8.4L-1.4 14.6M1 8.4L1.4 14.6"); g.restore(); }

/* 灯官：竿子的钩上挑一盏大红灯笼，总往下垂 */
function hung(g, P, y, k) { const b = S.base, t = g.getTransform(), det = b ? b.a * b.d - b.b * b.c : 0; if (!det) return; const px = t.c * y + t.a * 7 + t.e - b.e, py = t.d * y + t.b * 7 + t.f - b.f, X = (b.d * px - b.c * py) / det, Y = (b.a * py - b.b * px) / det; g.save(); g.setTransform(b); g.globalAlpha *= min(1, k * 1.5); drawLamp(g, P, X, Y + 15, 1.05, 1, sin(S.an * 2.4) * 0.12 - (S.a.sw || 0) * 0.3); g.restore(); }

addLooks({
  "feier-yuanxiao": { under: true, th: "yuanxiao",
    leg: ["#3b2a33", 5.4, "#2a1c20", "#d9a744"], arm: (C) => { const P = palOf(C); return (cuffs = { col: P.coat[0], w: 6.8, cuff: P.fur[0] }); }, /* 袖子比 back 先问，颜色在 back 里再换 */
    back(g, C, A) {
      const B = palOf(C), a = A.s.yx || ZERO, P = worn(B, a.gala > 0.5 ? "gala" : a.mask ? "dark" : null); if (cuffs) { cuffs.col = P.coat[0]; cuffs.cuff = P.fur[0]; } S = { P, B, a, an: A.an, base: g.getTransform(), lit: A.s.glow ? 1 : 0, down: A.s.st === "ko" || A.s.st === "dead" }; this.leg = [P.leg, 5.4, P.boot, P.gold[0]];
      cape(g, A, P.coat[2], 37, 23, { trim: [P.line, 5.4], x0: -11, x1: 5, folds: [0.35, 0.66], add: a.hot * 0.25 }); cape(g, A, P.coat[2], 36.4, 22.4, { trim: [P.fur[0], 3.6], x0: -11, x1: 5, folds: null }); /* 短棉披风，底下一圈毛 */
      if (a.face > 0.1) tailKnot(g, C, A, P, a);
    },
    off(g, C, A, h) { /* 后手提的羊花灯：挂在一小截竹把上。跳起来像孔明灯一样鼓起来，在上面拽着他；灯官的时候羊变大，驮着他 */
      const P = S.B, a = S.a, st = A.s.st; if (S.down) return; /* 倒下以后羊灯自己站在脚边（特效那边画） */
      const M = A.s.M && st === "attack" ? A.s.M : null, high = M && M.turn, dir = h[0] < -6 ? -1 : 1, up = smooth(max(a.air || 0, a.dance || 0)), ride = smooth(a.gala || 0), hang = [h[0] + (dir > 0 ? 8.4 + 7 * (1 - a.turn) : -13), h[1] - 3.4], fall = (a.air || 0) > 0.05 ? a.fall || 0 : 0.16; /* 打光了：羊灯飘在头顶上蹦 */
      const run = a.mv && a.run > 0.5, air = st === "jump" || st === "dodge" || st === "plunge", jig = a.dance > 0.5, puffy = 1 + 0.2 * up, top = [h[0] + lerp(17, -17, fall), h[1] - 4 - 25 * puffy];
      let e = [lerp(hang[0], top[0], up), lerp(hang[1], top[1], up)], s = (high ? 1.12 : 1) * puffy, ang = lerp(a.sw, lerp(0.34, -0.26, fall), up); if (ride > 0.01) { s = lerp(s, 1.52, ride); e = [lerp(e[0], 3.5, ride), lerp(e[1], -47 - A.P.y - (a.mv ? 3 * abs(sin(a.step)) : 0) - (A.s.ground === false ? 4 : 0), ride)]; ang *= 1 - ride; } /* A.P.y：人骑高了多少，羊还踩在地上 */
      if (up < 0.5 && ride < 0.5) { seg(g, P.line, 3.6, [h[0] - dir * 4, h[1] + 1.4], hang); seg(g, P.bamboo[0], 2.2, [h[0] - dir * 4, h[1] + 1.4], hang); seg(g, P.bamboo[1], 0.8, [h[0] - dir * 4, h[1] + 0.8], [hang[0], hang[1] - 0.6]); } else if (ride < 0.5) for (const [c, w] of [[P.line, 2.3], [P.red[0], 1.2]]) seg(g, c, w, h, [e[0] + 1, e[1] + 25 * s]); /* 拽着他的那根绳 */
      const cl = 3 + 7 * min(1, abs(ang)); if (a.lampAt) a.lampAt = [e[0] - sin(ang) * cl, e[1] + A.P.y + (cos(ang) * cl + 13) * s]; /* 灯在哪：lights.js 从这里往外照 */
      if (a.flip > 0) { g.save(); g.translate(e[0], e[1] + 15 * s); g.rotate(6.283 * smooth(1 - a.flip)); g.translate(-e[0], -e[1] - 15 * s); } /* 二段跳：羊在上面翻个跟头 */
      drawSheep(g, P, e[0], e[1], { an: A.an, ang, cord: up < 0.5 && ride < 0.5, turn: a.turn, fear: st === "hurt" ? 1 : a.fear * (1 - ride), hot: max(a.hot, a.cold * 0.8, 0.75 * ride), look: a.look + (M && M.lamp ? 0.1 : 0) + 0.12 * up, step: jig ? S.an * 13 : ride > 0.5 && !a.mv ? 0 : a.step, holes: a.holes, torn: a.torn || 0, gait: jig ? "run" : ride > 0.5 ? (air || A.s.ground === false ? "fly" : a.mv ? "run" : "stand") : air || (run && a.hot < 0.5) ? "fly" : a.hot > 0.5 && a.mv ? "run" : a.mv ? "walk" : "stand", lit: 0.85 + 0.35 * max(a.shine, a.hot, S.lit * 0.5, up * 0.8, ride), happy: a.joy > 0.5, blink: (A.an + 1.9) % 4.3 < 0.12, s });
      if (a.flip > 0) g.restore();
      if (ride > 0.5) { g.save(); g.translate(e[0], e[1]); g.scale(s, s); const d = "M-8.6 4.6Q0 1.6 6.4 5L7.6 13.4Q0 17 -9.6 13.6Z"; line(g, P.line, 1.6, d); fill(g, P.red[0], d); line(g, P.gold[1], 0.9, "M-9 12.2Q0 15.4 7.2 12"); for (const x of [-7, -3.4, 0.2, 3.8]) { line(g, P.line, 1.5, `M${x} 14L${x} 17.4`); line(g, P.gold[0], 0.9, `M${x} 14L${x} 17.2`); } g.restore(); } /* 羊背上的红鞍子 */
    },
    skirt(g, C, A) {
      const P = S.P; skirt(g, A, P.lining, { len: 20, out: 1.8, x0: -6, x1: 10, shade: false }); const o = { len: 22.4, out: 3.8, x0: -11.4, x1: 12.4, slit: [0.7, 0.6], n: 6 }; skirt(g, A, P.line, { ...o, len: 24.6, out: 4.8, shade: false }); const K = skirt(g, A, P.coat[0], { ...o, trim: [P.fur[0], 3.6], folds: [0.22, 0.44] }); K.fold(0.9, P.coat[2], 1.2, 0.1, 0.84);
      g.strokeStyle = P.coat[1]; g.lineWidth = 0.7; g.beginPath(); for (const k of [0.2, 0.42]) for (let i = 0; i <= 5; i++) { const q = K.at(0.04 + 0.184 * i, k); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); /* 绗线 */
      g.strokeStyle = P.gold[0]; g.lineWidth = 1.1; for (const k of [0.6, 0.83]) { g.beginPath(); for (let i = 0; i <= 5; i++) { const q = K.at(0.03 + 0.19 * i, k); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); } for (const t of [0.12, 0.3, 0.48, 0.9]) { const q = K.at(t, 0.715); g.fillStyle = P.gold[1]; g.beginPath(); g.ellipse(q[0], q[1], 1.5, 1.7, 0, 0, 7); g.fill(); g.fillRect(q[0] - 0.3, q[1] - 2.6, 0.6, 5.2); } /* 金边里绣一排小灯笼 */
      const T = a_torn(); if (T > 0.02) { const blot = (q, r, c, al) => { g.save(); g.globalAlpha *= al; g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const b = i * 0.628, z = r * (0.8 + 0.34 * abs(sin(i * 2.7 + r))); g[i ? "lineTo" : "moveTo"](q[0] + cos(b) * z * 1.1, q[1] + sin(b) * z * 0.86); } g.closePath(); g.fill(); g.restore(); }, burn = (t, k, r) => { if (r < 0.4) return; const q = K.at(t, k); blot(q, r * 1.9, "#1c0d10", 0.5); blot(q, r * 1.25, "#1c0d10", 0.95); blot(q, r * 0.72, P.lining, 1); };
        burn(0.58, 0.3, 2.7 * min(1, T)); if (T > 1) { const u = T - 1; burn(0.26, 0.46, 2.2 * u); const p = K.at(0.5, 1.1), m = K.at(0.55, 1 - 0.42 * u), r = K.at(0.62, 1.1), e = K.at(0.585, 0.86); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(m[0] - 0.9, m[1] + 4); g.lineTo(m[0], m[1]); g.lineTo(e[0], e[1]); g.lineTo(r[0], r[1]); g.closePath(); g.fillStyle = "#1c0d10"; g.fill(); } } /* 残血：烧出来的窟窿，焦黑一圈、露着里子；再少，下摆撕开一条 */
    },
    torso(g) {
      const P = S.P, B = "M-11.4 -27Q-12.4 -42 -9.6 -56L10.4 -56Q13.2 -42 12.2 -27Z"; line(g, P.line, 2, B); shaded(g, P.coat[0], B); g.save(); g.clip(new Path2D(B)); line(g, P.coat[2], 0.9, "M-14 -50Q0 -47.4 14 -50M-14 -43.4Q0 -40.8 14 -43.4"); line(g, P.coat[1], 0.8, "M-3 -47.6Q5 -47 13 -49M-3 -41Q5 -40.4 13 -42.4"); g.restore(); /* 棉袍绗了线，一格一格鼓着 */
      line(g, P.line, 4.4, "M5.6 -56L4.4 -36"); line(g, P.fur[0], 3, "M5.6 -56L4.4 -36"); for (const y of [-48.4, -42.6]) { line(g, P.gold[0], 1.4, `M0.6 ${y}L8.6 ${y - 0.4}`); dot(g, P.gold[1], 1.2, y, 1.1); dot(g, P.gold[1], 8.2, y - 0.4, 1.1); } /* 门襟一道毛，两对盘扣 */
      fill(g, P.line, "M-12.4 -37h25.6v6.6h-25.6z"); fill(g, P.sash[0], "M-12 -36.3h24.8v5.2h-24.8z"); line(g, P.sash[1], 0.9, "M-11.6 -35h24"); line(g, P.gold[0], 0.9, "M-11.6 -32h24");
    },
    head(g, C, A) {
      const P = S.P, a = S.a, T = Math.abs(a.face) < 0.5 ? 0.5 * (a.face < 0 ? -1 : 1) : a.face, st = A.s.st, idle = st === "idle" || (st === "run" && a.run < 0.6), low = idle ? 1.9 * (1 - a.hot) + 0.9 * a.fear : 0; g.save(); g.translate(2, low); g.scale(T, 1); g.translate(-2, 0); /* 缩着脖子；回头就是把头转过去 */
      const lite = P.id === "a" ? "#ffe9c0" : "#dff3ff"; locks(g, "feier", C.hair, "back", { lite }); face(g, C); visage(g, C, A, P, a); locks(g, "feier", C.hair, "top", { lite, k: 1.25 }); line(g, tone(C.hair, 0.55), 0.8, "M7.4 -80.6Q1 -82.4 -5.4 -79.4M-9.4 -77Q-12.6 -72.6 -12.2 -66.4"); /* 灯照亮的几根发丝 */
      const w = sin(A.an * 3.1) * 1.1 * (1 + A.run); line(g, C.hair, 1, `M6.4 -81Q${9 + w * 0.3} -82.6 ${11.4 + w * 0.7} ${-80.6 + w * 0.4}M-8.6 -80.4Q${-11.4 - w * 0.2} -82.4 ${-14.2 - w * 0.5} ${-80.8}`); const wr = min(2, a_torn()); if (wr > 0.02) for (const [x, y, ex, ey, k] of [[-9.4, -78.6, -14.6, -81.8, 1], [-4.2, -81.6, -7.6, -86.4, 1], [2.4, -82.8, 5.4, -87, 2], [-12, -73.6, -17, -74.8, 2]]) { const u = max(0, min(1, wr - k + 1)); if (u < 0.05) continue; const X = x + (ex - x) * u, Y = y + (ey - y) * u; g.beginPath(); g.moveTo(x - 2.1, y + 1.4); g.quadraticCurveTo((x + X) / 2 - 1.5, (y + Y) / 2, X, Y); g.quadraticCurveTo((x + X) / 2 + 1.1, (y + Y) / 2 + 0.6, x + 2.1, y + 1); g.closePath(); g.strokeStyle = tone(C.hair, -0.32); g.lineWidth = 1.3; g.stroke(); g.fillStyle = C.hair; g.fill(); } /* 残血：头发翘起来 */
      longEar(g, C.skin); fill(g, P.id === "a" ? "rgba(222,78,60,0.5)" : "rgba(96,150,206,0.5)", "M-14 -71Q-11.4 -70.8 -9.6 -70.2Q-10 -67.4 -10.6 -66.9Q-12.8 -68.6 -14 -71Z"); brows(g, C, a, st); if (a.face <= 0.1) { const q = { ...A, H: (x, y) => [x, y] }; tailKnot(g, C, q, P, a, true); } if (a.gala > 0.05) officialHat(g, S.B, A, a); if (a.mask) paperMask(g, S.B, a.mask, min(1, (a.maskAt || 0) / 0.07)); g.restore();
    },
    over(g, C, A) {
      const P = S.P, a = S.a, up = 0.8 * a.fear, L = []; fill(g, P.line, "M-14.4 -43.4Q-15 -59 1 -59Q15.4 -58.6 15 -44L9 -46.8L3.6 -41.6L-4 -45L-9 -40.4Z"); fill(g, tone(P.coat[0], 0.07), "M-13.4 -44Q-14 -58.8 1 -58.6Q14.4 -58.2 14 -44.8L8.8 -47.8L3.6 -42.8L-3.8 -46.2L-8.8 -41.8Z"); fill(g, SHADE, "M-13.4 -44Q-14 -58.8 1 -58.6Q-5 -54 -5 -45.6L-8.8 -41.8Z"); line(g, P.gold[0], 1.5, "M-13.2 -44.2L-8.8 -41.8L-3.8 -46.2L3.6 -42.8L8.8 -47.8L14 -45");
      for (let i = 0; i < 8; i++) { const k = i / 7, x = -11.4 + 25 * k; L.push([x, -57.4 - up + 4.4 * sin(PI * k) + (i % 2 ? 0.7 : 0), 3.5 + 0.5 * sin(PI * k)]); } fluff(g, P, L); /* 一圈毛领子，把下巴埋进去 */
      g.save(); g.translate(-5.6, -32.6); dot(g, P.line, 0, 0.4, 2.2); dot(g, P.gold[0], 0, 0.2, 1.5); [0, 1, 2, 3].forEach((i) => { const r = a.slip * (0.9 + 0.1 * i) + (i - 1.4) * 0.17 + sin(A.an * (2.1 + i * 0.3) + i * 1.3) * (0.06 + 0.1 * A.run); if ((i === 2 && a.act && a.act.id === "riddle" && a.act.w > 0.5) || (i === 3 && a_torn() > 0.5) || (i === 0 && a_torn() > 1.5)) return; g.save(); g.rotate(r); line(g, P.red[0], 0.8, "M0 0L0 3"); g.translate(0, 2.6 + (i % 2) * 1.4); slipShape(g, P, i, 4.2, 12.4); g.restore(); }); g.restore(); /* 腰上一串灯谜 */
    },
    weapon(g, C, tip, pose) { const P = S.P, tail = pose && pose.tail ? pose.tail : 15; g.shadowBlur = 0; rod(g, P, tip, tail); if (tip > 46) { tassel(g, P, tip - 9, S.a.sw * 0.7 + sin(S.an * 2.7) * 0.1); if (S.a.gala > 0.3) hung(g, S.B, tip - 4, S.a.gala); } },
    hold(g, C, A, fh) { const P = S.P, c = S.a.act; if (!c || c.id !== "riddle" || c.w < 0.5) return; g.save(); g.translate(fh[0] + 1, fh[1] - 11); g.rotate(0.1 + 0.05 * sin(A.an * 3)); g.scale(1.25, 1.1); slipShape(g, P, 2, 5, 12.6); g.restore(); dot(g, C.skin, fh[0], fh[1], 3); } /* 摘下一张灯谜，举到眼前看 */
  }
});
/* 后脑勺那把头发，扎一根红绳。inHead：回头的时候跟着头一起翻过去，用头自己的坐标 */
function tailKnot(g, C, A, P, a, inHead) { const p = A.H(-10.6, -58.6), t = A.H(-11.4, -58.8), ang = inHead ? D + 0.5 : A.P.hairA - 0.25; strand(g, A, tone(C.hair, -0.1), p, ang, 20, 6.4, 2.2, { wave: 0.14 }); strand(g, A, tone(C.hair, 0.3), p, ang + 0.1, 13, 2, 0.8, { wave: 0.14 }); for (const [d, l, ph] of [[0.34, 11, 0], [-0.3, 9, 1.4]]) strand(g, A, P.red[0], t, ang + d, l, 1.8, 2.2, { wave: 0.3, ph }); dot(g, P.line, t[0], t[1], 3); dot(g, P.red[0], t[0], t[1], 2.2); dot(g, P.red[1], t[0] - 0.5, t[1] - 0.6, 0.8); }
void shade; void cos;
