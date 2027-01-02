/* 皮肤「纸箱骑士」（乐尼，2027-01-02）。代号 box，登记名 lenie-box。骨架、动作、判定都不动，只换样子、拿法和特效。
   先得一眼看出是乐尼：脸、圆眼睛、翘着的眉毛、脸红、那头乱发（轮廓照抄 rig-looks.js 的 lenie），都是乐尼自己的，别改轮廓、别放大眼睛、别画厚嘴唇。
   加的：头发分了亮暗、一绺一绺；脸上蹭着两道蜡笔印、贴着一块创可贴；有嘴了，会吐舌头、咧嘴笑、喊、撅嘴、睡着。
   换掉的：旧外套、斜挎包、斗篷全没了。里头是条纹睡衣，外头是纸箱盔甲：胸口是个纸箱，正面有一片能弹开的箱盖，蜡笔画的星星是徽记；腰上挂一圈纸板甲片，小腿、手腕套着纸筒；肩上扣个锅盖；床单当披风，拿木夹子夹住；纸箱头盔推在头顶，插着红皱纹纸做的缨子（学塞连斯的）；大剑是硬纸板，外头贴了银纸，剑尖的银纸磨破了。
   平时头盔推在头顶，别挡脸。a.helm 0 推着 / 1 盖下来；a.flap 箱盖弹开多少；a.bend 剑尖弯多少；a.moon 剑上的月亮；a.ready 剑上的红叉；a.star 小动作画的星星。这些都在 box-lenie-moves.js、box-lenie-fx.js 里算。
   画法、坐标跟 rig-looks.js 一样。不会动的都先画成图（pic）再贴，手机上不费劲。 */
import { addLooks, fill, line, dot, seg, strand, skirt, face, tone } from "./rig-looks.js?v=1798874049";
import { cape as sheetCape } from "./rig-looks.js?v=1798874049"; import { shade } from "./hair.js?v=1798874049";
import { palOf, pic, P2, stroke, arcPts, rnd } from "./box-lenie-fx.js?v=1798874049"; import { boxHold } from "./box-lenie-moves.js?v=1798874049";

const PI = Math.PI, D = PI / 2, TAU = PI * 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
let S = { P: palOf(null), an: 0, a: null, down: false, ready: false }; /* 每画一个人，最先叫的是 back：在那里换成这个人这一刻的 */
const part = (d) => P2(d), clipTo = (g, d, f) => { g.save(); g.clip(part(d)); f(); g.restore(); };
/* 纸板：一块平面，边上一圈深线，里头几条瓦楞的细纹 */
const board = (g, P, d, c = P.card[0], ribs) => { g.lineJoin = "round"; line(g, P.line, 2.6, d); fill(g, c, d); if (ribs) clipTo(g, d, () => line(g, P.card[2], 0.7, ribs)); };
/* 一条胶带：从 (x0,y0) 贴到 (x1,y1)，两头是撕开的锯齿 */
const tape = (g, P, x0, y0, x1, y1, w = 3.6) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); g.save(); g.translate(x0, y0); g.rotate(a); g.fillStyle = P.tape2; g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(l, -w / 2); g.lineTo(l - 1.2, -w / 6); g.lineTo(l, w / 6); g.lineTo(l - 1, w / 2); g.lineTo(0, w / 2); g.lineTo(1.2, w / 6); g.lineTo(0, -w / 6); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(1.4, -w / 2 + 0.5, l - 2.8, 0.9); g.restore(); };

/* ---------- 头发 ---------- 乐尼自己的轮廓。t 前面那一大把，r 外面一圈亮边 */
const HAIR = "M-11 -61L-15 -70L-10 -73L-13 -82L-4 -80L0 -88L5 -81L12 -84L11.5 -77L17 -72.5L11.5 -72L7.5 -75L3.5 -69.5L-1 -73.5L-5 -64Z";
const hairPic = (P, k) => pic("bhair" + k + P.id, 46, 40, 5, (g) => {
  g.translate(22, 94); g.lineJoin = "round"; if (k === "r") { line(g, P.line, 3.2, HAIR); return; }
  const H = P.hair, G = g.createLinearGradient(-14, -62, 8, -88); G.addColorStop(0, shade(H[0], H[2], 0.5)); G.addColorStop(0.5, H[0]); G.addColorStop(1, shade(H[0], H[1], 0.7)); g.fillStyle = G; g.fill(part(HAIR));
  clipTo(g, HAIR, () => { fill(g, shade(H[0], H[2], 0.62), "M-11 -61L-15 -70L-10 -73L-11.4 -78L-7.6 -72L-8.6 -66L-5.4 -69.6L-5 -64ZM3.5 -69.5L1.4 -75L5.8 -74ZM11.5 -72L10 -75.6L14.4 -74Z"); line(g, H[1], 1.5, "M-9.4 -77.6Q-4 -81.6 0.4 -84.6M2.6 -79.6Q7 -81 10.4 -81.8M4.6 -76.4Q9.4 -77 13.6 -73.8"); line(g, shade(H[0], H[2], 0.8), 0.9, "M-6.6 -66.6Q-7 -73 -3.4 -77.6M-1 -73.5Q0.6 -77 3 -78.8M7.5 -75Q8 -77.6 10 -79"); });
});

/* ---------- 脸 ----------
   眼睛、眉毛、脸红的位置和大小都跟平滑版一样（rig-looks.js 的 lenie，ROUND 圆眼睛） */
function visage(g, C, P) {
  const s = S.s, st = s.st, a = S.a, down = S.down, ouch = st === "hurt" || st === "stun", act = st === "attack" || st === "skill" || st === "plunge" || st === "aim" || st === "hover", mood = ouch || down || act ? null : a && a.mood, bl = (S.an + 0.9) % 3.9, blink = !act && !ouch && mood !== "wow" && (bl < 0.12 || (bl > 0.24 && bl < 0.34)), happy = S.ready && !act && !ouch && !down && !mood, calm = a && st === "idle" ? a : null;
  const x = 8.6 + (calm ? calm.look * 0.8 : 0), y = -67.4 + (calm ? calm.lookY * 0.8 : 0), ink = "#1b1830", brow = shade(P.hair[2], "#120c1e", 0.3), shut = down || ouch || blink || mood === "doze", wow = mood === "wow", tight = act || mood === "focus" || mood === "tongue" || mood === "stern" || mood === "shout";
  g.fillStyle = "rgba(228,110,96,0.34)"; g.beginPath(); g.ellipse(7, -62.9, 2.8, 1.6, 0, 0, 7); g.fill(); dot(g, "rgba(228,110,96,0.3)", 12.5, -64.8, 1.2);
  /* 蹭上的蜡笔印：腮帮上两道，鼻尖一点。创可贴贴在颧骨后面 */
  line(g, P.b, 1.5, "M1.6 -65.5L5 -66.6"); line(g, P.o, 1.4, "M2.2 -63.2L4.6 -64"); dot(g, P.g, 12.5, -64.4, 0.95); g.save(); g.translate(1.1, -60.3); g.rotate(-0.42); g.fillStyle = "#b9805a"; g.beginPath(); g.roundRect(-4.2, -2, 8.4, 4, 1.9); g.fill(); g.fillStyle = "#f7c48e"; g.beginPath(); g.roundRect(-3.6, -1.4, 7.2, 2.8, 1.4); g.fill(); g.fillStyle = "#fff4e0"; g.fillRect(-1.4, -1.4, 2.8, 2.8); g.fillStyle = "#c98d5a"; for (const q of [-2.9, 2.2]) g.fillRect(q, -0.35, 0.7, 0.7); g.restore();
  if (shut) line(g, ink, 1.5, ouch ? `M${x - 2.4} ${y - 1.5}L${x + 0.9} ${y}L${x - 2} ${y + 1.5}` : `M${x - 2.4} ${y + 0.4}Q${x} ${y + 1.8} ${x + 2.3} ${y + 0.3}`);
  else { const half = mood === "sleepy" ? 0.5 : 1, w = wow ? 2 : 1.8, h = (wow ? 2.7 : 2.4); g.save(); if (half < 1) { g.beginPath(); g.rect(x - 3, y - 0.3, 6, 4); g.clip(); } g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.fillStyle = S.ready ? P.r : P.b; g.globalAlpha *= 0.75; g.beginPath(); g.ellipse(x + 0.1, y + h * 0.56, w * 0.62, h * 0.3, 0, 0, 7); g.fill(); g.restore(); if (half < 1) line(g, ink, 1.2, `M${x - 2.3} ${y - 0.3}L${x + 2.2} ${y - 0.2}`); else { dot(g, "rgba(255,255,255,0.95)", x + w * 0.32, y - h * 0.36, happy || wow ? 0.82 : 0.66); if (happy || wow) dot(g, "rgba(255,255,255,0.8)", x - 0.7, y + 0.9, 0.36); } }
  const by = -73 + (wow ? -1.4 : tight ? 1 : mood === "pout" ? 0.4 : mood === "sleepy" ? 0.9 : ouch ? 0.6 : happy || mood === "smile" ? -0.5 : 0), t = wow ? -0.7 : tight ? 0.75 * -1 + 1.5 : mood === "pout" || ouch ? -1.1 : mood === "sleepy" ? -0.3 : -0.5; seg(g, brow, 1.6, [x - 3.2, by + (tight ? -t : t)], [x + 2.6, by + (tight ? t : -t)]);
  const lip = "rgba(122,52,48,0.85)", X = 8.1; const open = (w, h, tongue) => { g.fillStyle = "#5c2024"; g.beginPath(); g.moveTo(X - w, -60.9); g.quadraticCurveTo(X, -60.3, X + w * 0.9, -61.3); g.quadraticCurveTo(X + w * 0.5, -60.9 + h, X - w * 0.2, -60.8 + h); g.quadraticCurveTo(X - w * 0.9, -60.6 + h * 0.6, X - w, -60.9); g.fill(); if (tongue) { g.fillStyle = "#e5807a"; g.beginPath(); g.ellipse(X - 0.1, -61 + h * 0.92, w * 0.5, h * 0.24, 0, 0, 7); g.fill(); } };
  if (ouch) line(g, lip, 0.95, "M5.9 -59.6L7 -60.6L8.1 -59.6L9.3 -60.6"); else if (wow) { g.fillStyle = "#5c2024"; g.beginPath(); g.ellipse(8.6, -59.9, 1.1, 1.4, 0, 0, 7); g.fill(); } else if (act || mood === "shout") open(2.3, 2.9, true); else if (happy || mood === "smile") { open(2.7, 2.2, false); line(g, "#ffffff", 0.8, "M6.4 -60.5L9.6 -60.9"); } else if (mood === "tongue") { line(g, lip, 0.95, "M6.1 -60.4Q7.9 -59.6 9.6 -60.7"); g.fillStyle = "#e5707a"; g.beginPath(); g.ellipse(8.7, -59.3, 1, 1.3, -0.3, 0, 7); g.fill(); } else if (mood === "pout") line(g, lip, 1.05, "M6.6 -59.6Q8 -61 9.5 -59.9"); else if (mood === "doze") { g.fillStyle = "#5c2024"; g.beginPath(); g.ellipse(8.3, -59.9, 1.2, 0.9, 0, 0, 7); g.fill(); } else line(g, lip, 0.95, mood === "focus" || mood === "stern" ? "M6.5 -60.1L9.6 -60.4" : "M6.1 -60.5Q8 -59.3 9.8 -60.9");
}

/* ---------- 头盔：一只倒扣的小纸箱 ---------- 中心在 (0, 0)，正面朝右；插缨子的地方在 (-1, -11.5) */
const helmPic = (P) => pic("bhelm" + P.id, 40, 36, 5, (g) => {
  g.translate(20, 18); const side = "M-13 -8.6L-2.6 -10.6L-2.8 10.8L-12 9.2Z", front = "M-2.6 -10.6L13 -9L12.4 10.2L-2.8 10.8Z", top = "M-13 -8.6L-4.6 -12.6L11.4 -11.4L13 -9L-2.6 -10.6Z";
  for (const d of [side, front, top]) line(g, P.line, 3, d); fill(g, P.card[2], side); fill(g, P.card[0], front); fill(g, P.card[1], top); clipTo(g, side, () => line(g, P.line, 0.5, "M-10.6 -10L-9.8 10M-8 -10L-7.4 11M-5.4 -11L-5 11")); clipTo(g, front, () => line(g, P.card[2], 0.6, "M0 -11L0 11M3 -11L3 11M6 -11L6 11M9 -11L9 11M12 -11L12 11"));
  line(g, P.line, 1.1, "M-2.7 -10.6L-2.8 10.8M-13 -8.6L-2.6 -10.6L13 -9"); g.fillStyle = P.line; g.beginPath(); g.moveTo(-7.4, -2.6); g.lineTo(-2.7, -3.4); g.lineTo(12.6, -3); g.lineTo(12.6, 0.9); g.lineTo(-2.7, 1); g.lineTo(-7.2, 0.8); g.fill(); g.fillRect(4.4, 0.4, 1.8, 7.8); for (const x of [0.6, 8.6]) for (const y of [4, 7]) dot(g, P.line, x + 0.2, y, 0.85); /* 眼缝、鼻梁那道口子、透气的洞：照着塞连斯的头盔剪的 */
  fill(g, "#fff3dc", "M1 -2.9L12.5 -2.6L12.5 -2.1L1 -2.4Z"); tape(g, P, -6, -6.6, 1.6, -7.6, 3.4); stroke(g, P, P.y, 1.6, [[8.6, -8.4], [8.6, -4.6]], 1, { edge: 0, j: 0.2 }); stroke(g, P, P.y, 1.6, [[6.8, -6.5], [10.6, -6.6]], 1, { edge: 0, j: 0.2 }); /* 胶带；额头上拿蜡笔画的十字 */
});
/* k 0 推在头顶往后仰，1 盖住脸。缨子是一把红皱纹纸 */
const helmAt = (k) => [lerp(-9.6, 3.4, k), lerp(-82.6, -68.6, k) - 4 * sin(PI * k), lerp(-0.86, 0.05, k), lerp(0.8, 1, k)]; /* 推着的时候小一点、往后脑勺靠，前面一大把乱发都露着 */
function helmet(g, A, P, k, jolt) { const [x, y, r, z] = helmAt(k), w = sin(S.an * 26) * 0.06 * min(1, jolt); g.save(); g.translate(x, y - 1.6 * min(1, jolt) * sin(S.an * 30)); g.rotate(r + w); g.scale(z, z);
  const u = -D - 0.62 + 0.55 * (1 - k) - 0.5 * A.run + 0.1 * sin(S.an * 3), px = -2, py = -11; for (const [da, l, w0, w1, c, ph] of [[-0.62, 17, 5, 5.4, 2, 0.9], [0.42, 15, 4.6, 5, 2, 0.3], [-0.14, 20, 6, 6.6, 0, 0]]) { strand(g, A, P.line, [px, py + 1], u + da, l + 1.2, w0 + 2, w1 + 2.2, { wave: 0.16, curl: -1.1, ph, hem: "rag", n: 3 }); strand(g, A, P.plume[c], [px, py + 1], u + da, l, w0, w1, { wave: 0.16, curl: -1.1, ph, hem: "rag", n: 3, ...(c ? null : { folds: null }) }); } strand(g, A, P.plume[1], [px + 0.6, py], u, 14, 2, 1.4, { wave: 0.16, curl: -1.1 });
  g.drawImage(helmPic(P), -20, -18, 40, 36); g.restore(); }

/* ---------- 胸口的纸箱 ---------- 坐标就是身体的，图的左上角在 (-18, -62) */
const BOX = "M-12.6 -27.4L-11.8 -56.4L12.4 -56.8L13.8 -27Z", STAR = (() => { const L = []; for (let i = 0; i <= 10; i++) { const b = i * PI / 5 - D, r = i % 2 ? 3.1 : 6.9; L.push([4 + cos(b) * r, -41.4 + sin(b) * r]); } return L; })();
const boxPic = (P) => pic("bbox" + P.id, 38, 40, 5, (g) => {
  g.translate(18, 62); board(g, P, BOX, P.card[0]); clipTo(g, BOX, () => { g.fillStyle = P.card[2]; g.fillRect(-16, -60, 10.4, 36); line(g, shade(P.card[0], P.card[2], 0.5), 0.6, "M-1.6 -58L-1.4 -26M1.8 -58L2 -26M5.2 -58L5.4 -26M8.6 -58L8.8 -26M12 -58L12.2 -26"); g.fillStyle = P.card[1]; g.fillRect(-16, -58, 32, 2.6); }); line(g, P.line, 1.1, "M-5.6 -56.4L-5.4 -27.2");
  tape(g, P, -12.4, -33.6, 13.8, -32.8, 4.2); tape(g, P, 9.2, -57, 9.9, -48.6, 3.2); line(g, P.line, 0.9, "M-9.6 -48.6h2.6M-9.6 -45.6h2.6M-9.6 -42.6h2.6"); /* 腰上缠一圈胶带，侧面印着原来箱子上的字 */
});
/* 正面那片箱盖：f 0 贴着，1 弹开。合页在上沿，弹开时往上掀、露出里头的睡衣 */
function lid(g, P, f) {
  const x0 = -3.8, x1 = 11.8, y0 = -51.4, y1 = -34.9; if (f > 0.03) { fill(g, P.line, `M${x0} ${y0}H${x1}V${y1}H${x0}Z`); fill(g, P.pj[0], `M${x0 + 1.2} ${y0 + 1}H${x1 - 1.2}V${y1 - 1}H${x0 + 1.2}Z`); line(g, P.pj[1], 1.7, `M${x0 + 3.6} ${y0 + 1}V${y1 - 1}M${x0 + 7.8} ${y0 + 1}V${y1 - 1}M${x0 + 12} ${y0 + 1}V${y1 - 1}`); }
  const c = cos(f * 2.5), h = (y1 - y0) * c, sk = 7 * sin(f * 2.5); const d = [[x0, y0], [x1, y0], [x1 + sk, y0 + h], [x0 + sk, y0 + h]], poly = (q) => { g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  poly(d); g.strokeStyle = P.line; g.lineWidth = 2; g.stroke(); g.fillStyle = c > 0 ? shade(P.card[0], P.card[1], 0.34) : P.card[2]; g.fill(); if (c < 0) { g.strokeStyle = P.line; g.lineWidth = 0.6; g.globalAlpha *= 0.6; g.beginPath(); for (const u of [0.25, 0.5, 0.75]) { g.moveTo(lerp(x0, x1, u), y0); g.lineTo(lerp(x0, x1, u) + sk, y0 + h); } g.stroke(); g.globalAlpha /= 0.6; return; }
  g.save(); g.transform(1, 0, sk / 16.5, c, -y0 * sk / 16.5, y0 - y0 * c); g.drawImage(starPic(P), -6, -52, 20, 20); if (f < 0.03) { tape(g, P, -6.4, -36.2, -0.6, -36.6, 3); tape(g, P, 9, -36, 14, -35.4, 3); } g.restore();
}
const starPic = (P) => pic("bstar" + P.id, 20, 20, 6, (g) => { g.translate(6, 52); g.lineJoin = "round"; fill(g, P.y, "M" + STAR.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z"); stroke(g, P, P.r, 1.7, STAR, 1, { edge: 0.3, j: 0.5 }); stroke(g, P, P.w, 1, [[1.6, -42], [5, -44]], 0.8, { edge: 0, j: 0.2, twice: false }); });

/* ---------- 锅盖 ---------- 扣在前面那个肩膀上，中心 (0, 0) */
const lidPic = (P) => pic("bpot" + P.id, 26, 26, 5, (g) => { g.translate(13, 13); const F = P.foil; dot(g, P.line, 0, 0, 10.2); dot(g, F[2], 0, 0, 9); dot(g, F[0], -0.5, -0.6, 7.7); g.strokeStyle = F[2]; g.lineWidth = 1; for (const r of [5.6, 3.9]) { g.beginPath(); g.arc(-0.3, -0.4, r, 0, TAU); g.stroke(); } g.strokeStyle = F[1]; g.lineWidth = 1.6; g.beginPath(); g.arc(-0.5, -0.6, 6.7, 3.5, 4.9); g.stroke(); g.fillStyle = F[1]; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(-0.5, -0.6); g.arc(-0.5, -0.6, 7.6, 3.7, 4.2); g.fill(); g.globalAlpha = 1; dot(g, P.line, 0, 0, 3.3); dot(g, P.r, 0, 0, 2.3); dot(g, "#ffffff", -0.7, -0.8, 0.7); });

/* ---------- 大剑 ----------
   手在 y=15.5，往 +y 是剑尖。两截：下面那截是硬的，上面那截（TIP 以上）会弯 */
const TIP = 43; const swordPic = (P, L) => pic("bsword" + P.id + L, 24, L + 6, 5, (g) => {
  g.translate(12, 2); const d = `M-6.2 22L-6.8 ${L - 9}L0.4 ${L}L7 ${L - 9}L6.2 22Z`, n = `M-4.6 22.6L-5 ${L - 13}L-2.4 ${L - 11.4}L-0.6 ${L - 14}L1.8 ${L - 11}L5.2 ${L - 13.4}L4.6 22.6Z`; g.lineJoin = "round"; line(g, P.line, 2.8, d); fill(g, P.card[0], d); clipTo(g, d, () => line(g, P.card[2], 0.7, `M-3 ${L - 12}L-3 ${L}M0 ${L - 12}L0 ${L}M3 ${L - 12}L3 ${L}`)); fill(g, P.foil[0], n); /* 银纸只贴到剑尖前面一点，磨破了 */
  clipTo(g, n, () => { for (let i = 0; i < 26; i++) { const x = rnd(i, 1) * 11 - 5.5, y = 22 + rnd(i, 2) * (L - 34), s = 2 + 3 * rnd(i, 3); g.fillStyle = [P.foil[1], P.foil[2], P.foil[1], P.foil[0]][i % 4]; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s * 0.3, y - s * 0.8); g.lineTo(x + s * 0.8, y + s * 0.7); g.fill(); } g.globalAlpha = 1; line(g, P.foil[2], 0.8, `M0.2 23L0.4 ${L - 12}`); }); line(g, P.foil[1], 1, `M-4 24L-4.4 ${L - 15}`);
});
const hiltPic = (P) => pic("bhilt" + P.id, 30, 26, 5, (g) => { g.translate(15, 0); g.lineJoin = "round"; board(g, P, "M-2.4 7.4H2.4V20H-2.4Z", P.tape[0]); line(g, P.r, 1.2, "M-2.4 10L2.4 11.4M-2.4 13L2.4 14.4M-2.4 16L2.4 17.4"); board(g, P, "M-10.6 18.8L10.6 18.2L10.8 22.8L-10.4 23.4Z", P.card[0]); tape(g, P, -7.6, 18.4, -6.8, 24, 3.4); tape(g, P, 6.6, 17.8, 7.2, 23.4, 3.4); dot(g, P.line, 0, 5.4, 4); dot(g, P.y, 0, 5.4, 2.9); dot(g, P.o, 0, 5.4, 1.3); }); /* 护手是一条纸板，胶带粘的；剑柄缠红线，柄头是汽水瓶盖 */
/* 剑上画的东西：月亮（存着破魔斩）、红叉（大招好了）、小动作画的星星 */
const markPic = (P, k) => pic("bmark" + k + P.id, 16, 16, 7, (g) => { g.translate(8, 8); if (k === "moon") { const d = "M3.4 -6A6.4 6.4 0 1 0 3.4 6A7.6 7.6 0 0 1 3.4 -6Z"; g.lineJoin = "round"; line(g, P.line, 3, d); fill(g, P.y, d); line(g, P.o, 1.1, d); } else if (k === "x") { stroke(g, P, "#ff3d36", 2.7, [[-4.6, -4.8], [4.8, 4.8]], 1, { edge: 0.9, j: 0.5 }); stroke(g, P, "#ff3d36", 2.7, [[4.6, -5], [-4.6, 4.8]], 1, { edge: 0.9, j: 0.5, s: 3 }); } });
function sword(g, P, L, a) {
  const im = swordPic(P, L), b = a ? a.bend : 0, put = (k, x, y, r, s = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.drawImage(markPic(P, k), -8, -8, 16, 16); g.restore(); }, star = (k) => { const q = [0, 1, 2, 3, 4, 5].map((i) => [0.2 + cos(i * 4 * PI / 5 - D) * 5.6, sin(i * 4 * PI / 5 - D) * 5.6]), n = k * 5, j = Math.floor(n), L = q.slice(0, j + 1); if (j < 5) L.push([lerp(q[j][0], q[j + 1][0], n - j), lerp(q[j][1], q[j + 1][1], n - j)]); return L; };
  if (Math.abs(b) < 0.02) g.drawImage(im, -12, -2, 24, L + 6); else { const cut = TIP + 2, sc = 5, h1 = cut * sc; g.drawImage(im, 0, 0, im.width, h1, -12, -2, 24, cut); /* 弯：上面那截分六小段，一段比一段歪 */ const n = 6, seg0 = (L + 6 - cut) / n; g.save(); g.translate(0, TIP); for (let i = 0; i < n; i++) { g.rotate(-b * 0.32); g.drawImage(im, 0, (cut + i * seg0) * sc - 1, im.width, min(seg0 * sc + 9, im.height - (cut + i * seg0) * sc), -12, -0.2, 24, seg0 + 1.8); g.translate(0, seg0); } g.restore(); line(g, P.line, 1, `M-5.6 ${TIP - 0.6}L5.6 ${TIP + 0.4}`); }
  g.drawImage(hiltPic(P), -15, 0, 30, 26); if (!a) return; if (a.ready) put("x", 0, 30.5, 0, 0.92 + 0.06 * sin(S.an * 6)); if (a.moon > 0) put("moon", 0.2, 41.5, D, 1.04); if (a.star > 0 && a.moon <= 0) { g.save(); g.translate(0.2, 40); g.rotate(D); { const L = star(a.star); seg(g, "#ffffff", 3, ...L); seg(g, P.id === "a" ? "#ff7a1a" : P.o, 1.5, ...L); } g.restore(); }
}

const knee = (h, a, l = 13) => [h[0] + cos(a) * l, h[1] + sin(a) * l];
addLooks({
  "lenie-box": { th: "box",
    leg: ["#7e9fc4", 6.2, "#a9743f", "#7cc4ee"], arm: (C) => { const P = palOf(C); return { col: P.pj[0], w: 6.6, cuff: P.card[1], quilt: P.pj[1] }; }, /* 睡衣袖子有条纹，手腕上套着一截纸筒 */
    back(g, C, A) {
      const s = A.s, a = s.box || null, P = palOf(C); S = { s, P, an: A.an, a, down: s.st === "ko" || s.st === "dead", ready: a ? a.ready : !!s.glow }; this.leg = [P.pj[1], 6.4, P.card[0], P.tape2];
      const o = { hem: "wave", n: 4, wave: 0.09, folds: null }; sheetCape(g, A, P.line, 42, 28, { ...o, x0: -12, x1: 6.6, top: -57 }); sheetCape(g, A, P.cape[0], 40.6, 25.4, { ...o, x0: -10.8, x1: 5.4, top: -56, trim: [P.cape[1], 1.8], folds: [0.3, 0.66], rag: (q) => { q.fillStyle = P.dotc; for (let r = 0; r < 6; r++) for (let c = -2; c <= 2; c++) { const x = c * 7 + (r % 2) * 3.5, y = 5 + r * 7; q.beginPath(); q.arc(x, y, 1.35, 0, 7); q.fill(); } } }); /* 床单：碎点花 */
    },
    backT(g) { const P = S.P; line(g, P.line, 4.4, "M-11 -55Q-3 -60 4 -57"); line(g, P.cape[1], 2.6, "M-11 -55Q-3 -60 4 -57"); },
    skirt(g, C, A) { /* 一圈纸板甲片：三片，中间有缝 */
      const P = S.P; skirt(g, A, P.line, { len: 12.4, out: 4.2, x0: -12.6, x1: 13.8, top: -32, shade: false }); const K = skirt(g, A, P.card[2], { len: 11, out: 3.2, x0: -11.6, x1: 12.8, top: -32, shade: false }), q = (t0, t1, c, m) => { const e = [K.at(t0, 0), K.at(t1, 0), K.at(t1, 0.5), K.at(t1, 1), K.at((t0 + t1) / 2, 1), K.at(t0, 1), K.at(t0, 0.5)]; g.beginPath(); e.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = P.line; g.lineWidth = 1.2; g.stroke(); const u = K.at((t0 + t1) / 2, 0.62); if (m) { g.strokeStyle = m; g.lineWidth = 1.7; g.beginPath(); g.moveTo(u[0] - 2.2, u[1] - 2); g.lineTo(u[0], u[1] + 1.6); g.lineTo(u[0] + 2.4, u[1] - 2.4); g.stroke(); } };
      q(0, 0.32, P.card[2]); q(0.34, 0.66, P.card[0], P.b); q(0.68, 1, shade(P.card[0], P.card[1], 0.3), P.r); },
    torso(g) { const P = S.P; g.drawImage(boxPic(P), -18, -62, 38, 40); lid(g, P, S.a ? S.a.flap : 0); },
    head(g, C, A) {
      const P = S.P, a = S.a, k = clamp(a ? a.helm : S.down ? 1 : 0, 0, 1), j = a ? a.jolt : 0; strand(g, A, P.line, [-8, -68], A.hair, 14, 10, 3.4, { wave: 0.2 }); strand(g, A, P.hair[2], [-8, -68], A.hair, 13, 8, 2, { wave: 0.2 }); strand(g, A, P.hair[0], [-8, -69], A.hair - 0.12, 11, 5, 1.4, { wave: 0.2, ph: 0.4 });
      g.drawImage(hairPic(P, "r"), -22, -94, 46, 40); dot(g, P.line, 2, -67, 12.1); face(g, C); visage(g, C, P); g.drawImage(hairPic(P, "t"), -22, -94, 46, 40); helmet(g, A, P, k, j);
      if (k < 0.55) { g.globalAlpha *= 1; clipTo(g, "M-7 -62L-7 -74L-8.6 -79L-4 -90L20 -92L20 -62Z", () => g.drawImage(hairPic(P, "t"), -22, -94, 46, 40)); } /* 刘海翘在头盔外面 */
      else { fill(g, P.hair[0], "M-9 -60L-13.4 -55.6L-8.4 -56.8L-6.4 -52.6L-4 -58.4Z"); } },
    over(g) { const P = S.P; line(g, P.line, 6, "M-10 -56.6Q1 -51.6 12 -56.8"); line(g, P.cape[0], 4, "M-10 -56.6Q1 -51.6 12 -56.8"); line(g, P.cape[1], 1, "M-8 -56.6Q1 -52.8 10.6 -57.2"); g.save(); g.translate(8.4, -53.6); g.rotate(0.3); for (const [c, w] of [[P.line, 2.6], ["#e9c48e", 0]]) { if (w) { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(-1.9, -3.6, 3.8, 8.6); } else { g.fillStyle = c; g.fillRect(-1.9, -3.6, 3.8, 8.6); } } g.fillStyle = "#a87a44"; g.fillRect(-0.4, -3.6, 0.8, 8.6); g.fillStyle = "#8f98a8"; g.fillRect(-2.5, 0, 5, 1.5); g.restore(); }, /* 床单在脖子前面一绕，木夹子夹住 */
    weapon(g, C, L) { g.shadowBlur = 0; g.shadowColor = "transparent"; sword(g, S.P, L + 2, S.a); },
    hold(g, C, A, fh, bh) { const p = A.P; if (p.behind && !(p.hold && p.hold.plant)) { /* 剑扛在身后：剑柄和攥着它的手露在身前 */ g.save(); g.translate(fh[0], fh[1]); g.rotate(p.wpn + p.lean - D); g.translate(0, -18); g.drawImage(hiltPic(S.P), -15, 0, 30, 26); dot(g, C.skin, 0, 15.5, 3); g.restore(); } if (S.a) boxHold(g, S.a, S.P, A, fh, bh); },
    cap(g) { g.drawImage(lidPic(S.P), -12.4, -8.6, 21, 21); } }
});
