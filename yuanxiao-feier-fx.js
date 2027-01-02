/* 皮肤「元宵」（费尔，2027-01-01）的整套特效和小动作。只管画，不改判定。人的样子在 yuanxiao-feier.js，灯在 yuanxiao-lamps.js，拿法在 holds.js 的 "feier-yuanxiao"，竿子扫出来的火光在 strikes.js 的 EMBER。
   想法：胆小了一辈子的费尔，正月十五提着一盏羊花灯出门，给自己壮胆。（只写在皮肤介绍里，别写进角色故事、百科、忧灵。）羊灯是个小伙伴，跟着他的胆子变。
     小动作：a 里的 act（站着：往手上哈气、跺脚、烤手、摸羊头、看灯谜）、walk / run（走、跑）、fear（怕）、hot（那几夜）。holds.js、yuanxiao-feier.js、yxPose 都看它；只有站着、走、跑的时候才有，一出手、一挨打就没了。
     普攻：挑灯的长竿敲、戳、钩，带出一溜火星。那几夜：竿子一扫，甩出一圈火龙，龙头到哪就打到哪（M.rx）。
     投靠：羊灯一照，对手的影子变成一盏人形大花灯，信任越满越亮（lampSkin、drawCord）。翻脸：一竿捅穿，纸破火灭，火顺着引线窜到本人身上炸开一团铁花（drawPierce）。
     倒戈：身后亮起一座灯山，五排灯，从上往下一排排灭，全灭 = 时间到（mountFx）。
     大招好了：两盏孔明灯拉起一串小灯笼。闪避拖一道灯影，二段跳踩一盏孔明灯，下砸打一圈铁花（圈多大就打多远），挨打掉一张灯谜，倒下以后羊灯守在脚边。
     残血（2027-01-01）：血少于六成，羊灯的灯纸破一个口，漏风、火忽明忽暗、冒一点烟；少于三成再破一个，棉袍也烧出窟窿、下摆缺一块。补回来就在破口上贴一块红纸（a.holes、a.torn）。
     打光了（s.won）：不死长夜一夜打光以后等着去下一夜的那 10 秒、打倒首领、通关，竞技场赢了也一样：把羊灯举起来，羊跟着跳，一盏一盏放孔明灯。
     首领来了（s.boss）：先吓一跳，以后站着、走路的时候羊灯躲到他背后（a.hide）。羊耳朵、发抖只看「怕」，首领来了不动它们，免得跟被动混。
     跳（a.air、a.fall）：羊灯鼓成一盏孔明灯，往斜上方拽着他，两只脚乱蹬；往下落的时候灯在身后上方兜着风。二段跳羊在上面翻个跟头（a.flip）。
     走：推得轻、刚起步、倒着退都是小碎步。周围没有怪、也没在打的时候，起步要碎步走 1 秒才跑起来，走几步人和羊一起回头看一眼。
     两个形态（样子在 yuanxiao-feier.js）：按重击就「翻脸」（a.mask）：投靠是陪笑的娃娃脸面具，翻脸是黑凶脸，棉袍翻成黑面，过一两秒再翻回来；大招那几秒当灯官（a.gala）：戴乌纱帽，羊灯变大驮着他。
     灯照亮街：yxLight 告诉 lights.js 这一刻有哪些灯。
   对手是青白色的冷灯笼、黑羊（isFoe）。
   接法：yxBack（怪和对手后面：灯山）/ yxUnder（人后面）/ yxOver（人前面），看状态自己认；要叫一声的只有「打中」yxHit。影子、灯光、翻脸由 feier.js、game-heroes.js 看到 _yx 就叫这里的。
   东西记在 o.yxfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798848859";
import { palOf, pic, glow, fill, line, dot, seg as bar, drawSheep, drawLamp, drawSky, warmSheep, gust } from "./yuanxiao-lamps.js?v=1798848859";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, a, sy = 1) => fade(g, a, () => { if (w <= 0.1) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); });

/* ---------- 火星、火苗、纸 ---------- */
/* 铁花：溅起来再落下去，每一粒拖一小截尾巴。life 多久 */
function sparks(g, P, x, y, t, n, pow, s, dir, gy, w = 2, up = 0.7, life = 0.42) {
  g.lineCap = "round"; for (let i = 0; i < n; i++) { const T = life * (0.6 + 0.6 * rnd(i, s + 7)), k = t / T; if (k < 0 || k >= 1) continue; const a = rnd(i, s) * TAU, v = pow * (0.45 + 0.75 * rnd(i, s + 1)), vx = cos(a) * v + dir * pow * 0.6, vy = sin(a) * v * 0.8 - up * pow, at = (q) => [x + vx * q, min(gy - 0.5, y + vy * q + 330 * q * q)], p = at(t), b = at(max(0, t - 0.035 - 0.03 * (1 - k)));
    fade(g, (1 - k) * 2.2, () => { bar(g, P.ember[k > 0.55 ? 0 : 1], w * (1.25 - 0.7 * k), b, p); dot(g, k > 0.7 ? P.ember[1] : P.ember[2], p[0], p[1], w * 0.55 * (1.2 - 0.7 * k)); }); }
}
/* 一朵小火苗，底在 (x, y) */
const flame = (g, P, x, y, h, an, i = 0) => { const q = sin(an * 13 + i * 2.1) * h * 0.16, k = h * (0.88 + 0.16 * sin(an * 19 + i * 1.3)); for (const [c, m] of [[P.ember[0], 1], [P.ember[1], 0.7], [P.ember[2], 0.38]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - k * 0.3 * m, y); g.quadraticCurveTo(x - k * 0.34 * m, y - k * 0.5 * m, x + q * m, y - k * m); g.quadraticCurveTo(x + k * 0.34 * m, y - k * 0.4 * m, x + k * 0.3 * m, y); g.quadraticCurveTo(x, y + k * 0.12, x - k * 0.3 * m, y); g.fill(); } };
/* 灯纸碎片：飞开、翻着落下来 */
function scraps(g, P, x, y, t, n, pow, s, dir, gy, z = 1) { for (let i = 0; i < n; i++) { const T = 0.6 + 0.4 * rnd(i, s + 4), k = t / T; if (k >= 1) continue; const vx = ((rnd(i, s + 9) - 0.5) * 2 + dir * 0.5) * pow, vy = -pow * (0.3 + 0.9 * rnd(i, s + 5)), X = x + vx * t * (1 - 0.35 * k) + 5 * sin(t * 9 + i), Y = min(gy - 1, y + (rnd(i, s + 2) - 0.5) * 44 + vy * t + 230 * t * t), r = (4 + 4.5 * rnd(i, s + 1)) * z; fade(g, (1 - k) * 2.6, () => { g.save(); g.translate(X, Y); g.rotate(i + t * (5 + 5 * rnd(i, s)) * (i % 2 ? 1 : -1)); g.scale(1, max(0.25, abs(cos(t * 9 + i)))); g.fillStyle = P.ember[0]; g.beginPath(); g.moveTo(-r, -r * 0.5); g.lineTo(r * 0.3, -r); g.lineTo(r, r * 0.2); g.lineTo(-r * 0.2, r * 0.9); g.closePath(); g.fill(); g.scale(0.76, 0.76); g.fillStyle = P.paper[i % 3 ? 1 : 0]; g.fill(); g.restore(); }); } }
/* 灯谜纸条：飘下来 */
const SLIP = [0, 1, 2, 3]; export function slipShape(g, P, c, w = 4.4, h = 13) { g.fillStyle = P.line; g.fillRect(-w / 2 - 0.55, -0.5, w + 1.1, h + 1.1); g.fillStyle = P.slip[c % 4]; g.fillRect(-w / 2, 0, w, h); g.strokeStyle = P.ink; g.lineWidth = 0.75; g.beginPath(); for (let i = 0; i < 4; i++) { const y = 2.2 + i * 2.8; if (y > h - 1.4) break; g.moveTo(-1.3, y); g.lineTo(1.2, y + (i % 2 ? 0.5 : -0.4)); if (i % 2 === 0) { g.moveTo(0.1, y - 0.9); g.lineTo(-0.2, y + 1.1); } } g.stroke(); }
const slipFx = (g, q, k, P) => { const X = q.x - q.f * (12 + 30 * k) + 9 * sin(q.t * 6), Y = min(q.gy - 2, q.y - 46 * sin(PI * min(1, k * 1.2)) * 0.5 + 62 * k * k); fade(g, (1 - k) * 3, () => { g.save(); g.translate(X, Y); g.rotate(sin(q.t * 7) * 0.9 - q.f * 0.7); g.scale(max(0.3, abs(cos(q.t * 5))), 1); slipShape(g, P, q.s); g.restore(); }); };
/* 剪纸花：打中的时候亮一下 */
const cutPic = (P) => pic("yxcut" + P.id, 64, 64, 2.5, (g) => { g.translate(32, 32); const star = (r, m, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, R = i % 2 ? r * m : r; g[i ? "lineTo" : "moveTo"](cos(a) * R, sin(a) * R); } g.closePath(); g.fill(); }; star(30, 0.5, P.ember[0]); star(24, 0.46, P.ember[1]); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - D; for (const [c, r] of [[P.line, 6.6], [P.red[0], 5.6]]) { g.fillStyle = c; g.beginPath(); g.ellipse(cos(a) * 8.6, sin(a) * 8.6, r, r * 0.72, a, 0, 7); g.fill(); } g.fillStyle = P.ember[2]; g.beginPath(); g.ellipse(cos(a) * 9, sin(a) * 9, 2.4, 1, a, 0, 7); g.fill(); } dot(g, P.ember[2], 0, 0, 4.6); });

/* ---------- 普攻 ---------- */
const CAST = { l1: 1, dash: 1, air: 1, l2: 2, l3: 3 };
function castFx(g, q, k0, P) { /* 一溜火星：敲是往下砸开，戳是喷出去一条，钩是往上挑一道 */
  const t = q.t, f = q.f, R = q.R, kind = CAST[q.m]; if (kind === 2) { const u = out(seg(t, 0, q.run)), e = 1 - seg(t, q.run + 0.06, q.T), x1 = q.x + f * lerp(24, R, u), y = q.y - 42; fade(g, 0.9 * e, () => { for (const [c, w] of [[P.ember[0], 11], [P.ember[1], 6.4], [P.ember[2], 2.6]]) { g.fillStyle = c; g.beginPath(); g.moveTo(q.x + f * 22, y); g.quadraticCurveTo(lerp(q.x + f * 22, x1, 0.75), y - w * e, x1, y); g.quadraticCurveTo(lerp(q.x + f * 22, x1, 0.75), y + w * e, q.x + f * 22, y); g.fill(); } }); sparks(g, P, x1, y, t - q.run * 0.6, 10, 120, q.s, f * 0.9, q.gy, 2.1, 0.2); return; }
  if (kind === 3) { const u = out(seg(t, 0, q.run)); for (let i = 0; i < 9; i++) { const v = u - i * 0.07; if (v <= 0) continue; const a = lerp(0.62, -1.25, v), r = R * (0.74 + 0.02 * i), X = q.x + f * (4 + cos(a) * r * 0.95), Y = q.y - 42 + sin(a) * r * 0.86, e = (1 - seg(t, q.run, q.T)) * (1 - i / 10); fade(g, e, () => { glow(g, P.ember[0], X, Y, 11, 0.5); dot(g, P.ember[i < 3 ? 2 : 1], X, Y, 4 - 0.34 * i); }); } sparks(g, P, q.x + f * R * 0.62, q.y - 66, t - q.run * 0.5, 13, 150, q.s, f * 0.5, q.gy, 2.3, 1); return; }
  sparks(g, P, q.x + f * R * 0.84, q.y - 34, t - q.run * 0.55, q.air ? 8 : 10, 115, q.s, f * 0.5, q.gy, 2.1, 0.8);
}
/* 火龙：绕着人转一圈。一节节都是扎出来的灯，龙头最亮。front 前半圈还是后半圈 */
const dragonPic = (P) => pic("yxdragon" + P.id, 52, 44, 4, (g) => { g.translate(20, 26); const a = P.id === "a", c = a ? ["#e2442a", "#ffb03c", "#ffe9a6"] : ["#2f7fc0", "#8fe0ff", "#eafaff"], d = "M-14 -6Q-8 -14 2 -12L10 -13Q12 -9 17 -7.6Q24 -5 25 -1Q22 1.4 15 0.8L9 1.6Q15 4.6 20 4Q19 9 11 9.4Q0 11 -7 7Q-14 4 -14 -6Z"; if (P.rim) line(g, P.rim, 4, d); line(g, P.line, 2.6, d); const G = g.createLinearGradient(-14, 0, 24, 0); G.addColorStop(0, c[0]); G.addColorStop(0.5, c[1]); G.addColorStop(1, c[2]); g.fillStyle = G; g.fill(new Path2D(d));
  for (const [w, k] of [[4.6, P.line], [2.8, P.gold[1]]]) { line(g, k, w, "M0 -12Q-4 -20 -14 -21M-5 -9Q-11 -14 -18 -13"); } for (const [w, k] of [[2.6, P.line], [1.3, c[2]]]) line(g, k, w, "M21 -3Q27 -10 22 -16M19 3Q28 8 26 15"); fill(g, a ? "#fff6d2" : "#ffffff", "M12 1.2L13.6 4L15 1.4L16.8 3.8L18 1Z"); dot(g, P.line, 7.6, -6.6, 3.2); dot(g, "#ffffff", 7.8, -6.8, 2.3); dot(g, P.line, 8.6, -6.6, 1.2); dot(g, P.line, 22.4, -2.8, 0.9); line(g, c[0], 1.6, "M-10 -2Q-4 4 2 4"); });
function dragonFx(g, q, P, front) {
  const t = q.t, u = out(seg(t, 0, q.run)), e = 1 - seg(t, q.T - 0.2, q.T), d = q.d, turn = q.a0 + d * (q.turns * TAU * u + 1.1 * max(0, t - q.run)), rx = q.R - 12, ry = 20, N = 17, y = q.y - 42, at = (i) => { const a = turn - d * i * 0.2; return [q.x + cos(a) * rx * (1 - 0.006 * i), y + sin(a) * ry - 6 * sin(a * 2 + t * 8) - 0.5 * i, a]; }, grow = min(N, 2 + N * u * 1.5);
  fade(g, e, () => { for (let i = N; i >= 0; i--) { if (i > grow) continue; const [X, Y, a] = at(i), on = sin(a) > 0; if (on !== front) continue; const s = (1 - 0.72 * (i / N) ** 1.4) * (on ? 1.08 : 0.86); if (i === 0) { glow(g, P.ember[0], X, Y, 40, 0.8); const b = Math.atan2(cos(a) * ry * d, -sin(a) * rx * d), m = cos(b) < 0 ? -1 : 1; g.save(); g.translate(X, Y); g.scale(m * s, s); g.rotate(m < 0 ? PI - b : b); g.drawImage(dragonPic(P), -20, -26, 52, 44); g.restore(); continue; }
    glow(g, P.ember[0], X, Y, 20 * s, 0.5); if (i % 2) flame(g, P, X, Y - 6 * s, 13 * s, t + 3, i); dot(g, P.line, X, Y, 9.6 * s + 1); dot(g, i % 2 ? P.red[0] : P.ember[1], X, Y, 9.6 * s); dot(g, i % 2 ? P.ember[1] : P.ember[2], X, Y - 1, 5.6 * s); } });
  if (front) { const [X, Y] = at(0); sparks(g, P, X, Y, t % 0.3, 7, 90, q.s, 0, q.gy, 2); }
}

/* ---------- 灯山 ----------
   立在放大招的地方，画在所有人后面。五排，最底下那排最后灭 */
const ROWS = [7, 6, 5, 3, 1], RY = [34, 70, 104, 136, 172], RS = [1.02, 0.96, 0.9, 0.86, 1.5];
const framePic = (P) => pic("yxframe" + P.id, 288, 216, 2, (g) => { g.translate(144, 212); const b = (w, a, c) => { bar(g, P.line, w + 1.8, a, c); bar(g, P.bamboo[0], w, a, c); bar(g, P.bamboo[1], w * 0.3, [a[0], a[1] - w * 0.2], [c[0], c[1] - w * 0.2]); }; for (const m of [-1, 1]) { b(5, [m * 128, 0], [m * 12, -200]); b(3.4, [m * 62, 0], [m * 8, -196]); b(2.6, [m * 120, -12], [-m * 74, -92]); } b(5, [0, 0], [0, -204]);
  RY.forEach((y, i) => { if (i > 3) return; const w = 128 * (1 - (y + 14) / 220) + 12; b(4, [-w, -y - 17], [w, -y - 17]); const n = ROWS[i]; for (let j = 0; j < n; j++) { const x0 = -w + 2 * w * j / n, x1 = -w + 2 * w * (j + 1) / n; for (const [c, z] of [[P.line, 3.6], [P.red[0], 2.2]]) line(g, c, z, `M${x0} ${-y - 15}Q${(x0 + x1) / 2} ${-y - 6} ${x1} ${-y - 15}`); } }); });
function mountFx(g, q, P) {
  const up = out3(seg(q.t, 0, 0.24)), e = q.end == null ? 1 : 1 - seg(q.t, q.end, q.end + 0.45); if (e <= 0) return; const gy = q.gy + 2, x = q.x, any = clamp(q.left * 5, 0, 1) * up;
  fade(g, e, () => { glow(g, P.lamp[0], x, gy - 96, 210, 0.42 * any); g.save(); g.translate(x, gy); g.scale(0.9 + 0.1 * up, up); fade(g, 0.86, () => g.drawImage(framePic(P), -144, -212, 288, 216)); g.restore();
    for (let i = 4; i >= 0; i--) { const n = ROWS[i], y = gy - RY[i] * up, w = 128 * (1 - (RY[i] + 14) / 220) + 12, lit = q.end != null ? 0 : clamp(q.left * 5 - i, 0, 1), born = seg(q.t, 0.08 + 0.05 * i, 0.16 + 0.05 * i); for (let j = 0; j < n; j++) { const X = n === 1 ? x : x - w * 0.86 + 1.72 * w * j / (n - 1), fl = lit <= 0 ? 0 : lit < 0.18 ? (sin(q.t * 40 + j * 2) > 0 ? 0.8 : 0.2) : 1; drawLamp(g, P, X, y + 1, RS[i] * (0.7 + 0.3 * up), fl * born, sin(q.t * 2.2 + j + i) * 0.07); } }
    for (let i = 0; i < 9; i++) { const T = 2.6 + rnd(i, 2), v = ((q.t * 0.9 + rnd(i, 5) * 2) % T) / T; drawSky(g, P, x + (rnd(i, 1) - 0.5) * 420 + 12 * sin(q.t + i), gy - 40 - 230 * v, 0.34 + 0.3 * rnd(i, 3), sin(PI * v) * 0.85 * any, 0.08 * sin(q.t * 1.4 + i)); } });
}
/* 大招好了：两盏孔明灯拉起一串小灯笼 */
function garland(g, P, x, y, an, k) { const w = 46, h = 104, sw = sin(an * 1.3) * 3, L = [x - w, y - h + sin(an * 2) * 2.4 + 20 * (1 - k)], R = [x + w, y - h + sin(an * 2 + 1.6) * 2.4 + 20 * (1 - k)], M = [x + sw, y - h + 44]; fade(g, k, () => { for (const [c, z] of [[P.line, 2.6], [P.red[0], 1.3]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.moveTo(L[0], L[1] + 8); g.quadraticCurveTo(M[0], M[1], R[0], R[1] + 8); g.stroke(); } for (let i = 1; i <= 5; i++) { const t = i / 6, u = 1 - t, X = u * u * L[0] + 2 * u * t * M[0] + t * t * R[0], Y = u * u * (L[1] + 8) + 2 * u * t * M[1] + t * t * (R[1] + 8); drawLamp(g, P, X, Y + 7, 0.52, seg(k, i * 0.12, i * 0.12 + 0.3), sin(an * 2.4 + i) * 0.12); } drawSky(g, P, L[0], L[1], 0.66, 1, -0.08); drawSky(g, P, R[0], R[1], 0.66, 1, 0.08); }); }
/* 那几夜：脚边一圈火苗，几朵 = 还剩几成 */
function braveRing(g, P, x, y, an, left, front, a) { const n = 12; for (let i = 0; i < n; i++) { const b = -D + (i + 0.5) * TAU / n, d = sin(b); if ((d > 0) !== front) continue; const k = clamp(left * n - i, 0, 1); if (k <= 0) continue; fade(g, a, () => { const X = x + cos(b) * 40, Y = y + 2 + d * 10; glow(g, P.ember[0], X, Y - 4, 11, 0.5 * k); flame(g, P, X, Y, 11 * k + 2, an, i); }); } }

/* ---------- 影子是一盏人形大花灯（feier.js 用） ----------
   先由 feier.js 的 shadowed 把那个人画到小画布上，再糊成灯纸：中间亮、边上暗，透出竹骨；人原来的线条留一点，看得清他在出什么招。v 信任 0~1，turn 倒戈 */
export function lampSkin(P, x, y, an, v, turn) {
  const a = P.id === "a", lit = (turn ? 1 : 0.3 + 0.7 * v) * (0.93 + 0.07 * sin(an * 17)); return { rim: turn || v >= 1 ? P.ember[2] : P.gold[1], top: a ? (lit > 0.6 ? "#ffb04e" : "#c9652f") : (lit > 0.6 ? "#5fb4d8" : "#39718e"), deep: a ? (lit > 0.6 ? "#ea5a30" : "#7c2a1e") : (lit > 0.6 ? "#2c6f9a" : "#1e3c55"), k: 0.68, see: true,
    deco(g) { g.globalCompositeOperation = "source-atop"; const cy = y - 46, G = g.createRadialGradient(x, cy, 2, x, cy, 62); G.addColorStop(0, P.lamp[2]); G.addColorStop(0.32, P.lamp[1]); G.addColorStop(1, P.lamp[0] + "00"); g.globalAlpha = 0.14 + 0.42 * lit; g.fillStyle = G; g.fillRect(x - 64, cy - 64, 128, 128); g.globalAlpha = 0.34; g.strokeStyle = a ? "#8c2f16" : "#123246"; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 9; i++) { const Y = y - 92 + i * 11; g.moveTo(x - 30, Y); g.quadraticCurveTo(x, Y + 6, x + 30, Y); } for (const m of [-1, 0, 1]) { g.moveTo(x + m * 5, y - 96); g.quadraticCurveTo(x + m * 17, y - 46, x + m * 6, y); } g.stroke(); g.globalAlpha = 1; } };
}
/* 灯笼自己的灯火、底座、穗子，跟着影子走 */
export function lampBase(g, P, s, v, turn, front, a = 1) {
  const x = s.x, y = s.y, an = s.anim, lit = turn ? 1 : 0.3 + 0.7 * v; fade(g, a, () => { if (!front) { glow(g, P.lamp[0], x, y - 44, turn ? 96 : 50 + 34 * v, 0.28 + 0.34 * lit); return; }
    if (s.ground) { g.fillStyle = P.line; g.beginPath(); g.ellipse(x, y + 1.5, 21, 5.4, 0, 0, 7); g.fill(); g.fillStyle = P.red[0]; g.beginPath(); g.ellipse(x, y + 0.5, 19, 4.2, 0, 0, 7); g.fill(); g.fillStyle = P.gold[1]; for (let i = 0; i < 5; i++) g.fillRect(x - 15 + i * 7, y + 1.8 + (i % 4 ? 1 : 0), 2.2, 1.4); }
    for (const m of [-1, 1]) { const q = sin(an * 3 + m) * 0.14 - clamp((s.vx || 0) / 500, -0.6, 0.6); g.save(); g.translate(x + m * 15, y - 50); g.rotate(q); line(g, P.line, 3, "M0 0L0 15"); line(g, P.red[0], 1.7, "M0 0L0 15"); dot(g, P.gold[1], 0, 2, 1.9); line(g, P.red[1], 0.9, "M-1.6 8L-2.2 17M1.6 8L2.2 17"); g.restore(); } });
}
/* 不死长夜：靠山是真的怪，不染成灯（要看得清是什么怪），脚下点一圈灯座，身上挂两条穗子，头上一盏小灯笼。信任越高越亮 */
export function palLamp(g, P, q, x, an, front) {
  const L = q.lean, v = clamp(L.v / 100, 0, 1), c = L.crew ? 0.5 : 1, y = q.fly ? q.y - q.h * 0.5 : q.y, w = clamp(q.w * 0.72, 16, 60); fade(g, c, () => {
    if (!front) { glow(g, P.lamp[0], x, q.y - q.h * 0.5, (q.h * 0.75 + 26) * (0.8 + 0.5 * v), (0.24 + 0.4 * v) * (0.93 + 0.07 * sin(an * 17))); if (!q.fly) { ring(g, P.line, x, y + 1, w, 6, 0.9, 0.17); ring(g, P.red[0], x, y + 1, w, 3.6, 1, 0.17); const n = 8; for (let i = 0; i < n; i++) { const b = i * TAU / n + 0.2, on = i < 2 + v * (n - 2); dot(g, on ? P.lamp[1] : P.bamboo[2], x + cos(b) * w, y + 1 + sin(b) * w * 0.17, on ? 2.1 : 1.5); } } return; }
    const sw = sin(an * 3 + q.x * 0.01) * 0.14 - clamp((q.vx || 0) / 500, -0.5, 0.5); for (const m of [-1, 1]) { g.save(); g.translate(x + m * q.w * 0.42, q.y - q.h * 0.62); g.rotate(sw + m * 0.05); line(g, P.line, 3, "M0 0L0 15"); line(g, P.red[0], 1.7, "M0 0L0 15"); dot(g, P.gold[1], 0, 2, 1.9); line(g, P.red[1], 0.9, "M-1.6 8L-2.2 17M1.6 8L2.2 17"); g.restore(); } });
}
/* 不死长夜：一溜小跑窜到靠山背后，拖一道灯影 */
export function drawRush(g, P, t, k, cam = 0) { g.save(); g.lineCap = "round"; for (const [y, w, c] of [[-20, 9, P.ember[0]], [-44, 13, P.ember[1]], [-66, 7, P.red[0]]]) { g.globalAlpha = 0.55 * k; g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(t.x0 - cam, t.y0 + y); g.lineTo(t.x1 - cam, t.y1 + y); g.stroke(); } g.restore(); for (let i = 1; i < 4; i++) fade(g, 0.6 * k * i / 4, () => drawLamp(g, P, lerp(t.x0, t.x1, i / 4) - cam, lerp(t.y0, t.y1, i / 4) - 34, 0.6 + 0.08 * i, 1, 0)); }
/* 灯绳：从本人脚下连到花灯脚下，上头挂着一粒粒小灯；快跑出灯光时越来越细、灯一粒粒灭 */
export function drawCord(g, P, x0, y0, x1, y1, k, thin = 0, an = 0) {
  const l = abs(x1 - x0); if (l < 8) return; const sag = (i) => [lerp(x0, x1, i), lerp(y0, y1, i) + 2 + sin(i * PI) * 2]; fade(g, k * (1 - 0.4 * thin), () => { for (const [c, w] of [[P.line, 4.4], [P.red[0], 2.4]]) { g.strokeStyle = c; g.lineWidth = w * (1 - thin * 0.6); g.beginPath(); g.moveTo(x0, y0 + 2); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 6, x1, y1 + 2); g.stroke(); } const n = clamp(Math.round(l / 26), 1, 24); for (let i = 1; i < n; i++) { const q = sag(i / n), on = (i % 4) / 4 >= thin - 0.05 && !(thin > 0.5 && sin(an * 26 + i * 3) > 0.2); if (on) glow(g, P.lamp[0], q[0], q[1], 9, 0.7); dot(g, P.line, q[0], q[1], 2.5); dot(g, on ? P.lamp[1] : P.bamboo[2], q[0], q[1], 1.7); } });
}
/* 羊灯照出去的光：一片暖光里转着剪纸花的影子。t 过了几秒 */
export function drawShine(g, P, x, y, tx, ty, t, wide = 46) {
  const k = clamp(1 - (t - 0.24) / 0.34, 0, 1) * clamp(t / 0.05, 0, 1); if (k <= 0) return; const a = Math.atan2(ty - y, tx - x), l = Math.hypot(tx - x, ty - y) + 40, e = clamp(t / 0.1, 0, 1) * l, w = wide * e / l; g.save(); g.translate(x, y); g.rotate(a); g.globalCompositeOperation = "lighter"; const G = g.createLinearGradient(0, 0, e, 0); G.addColorStop(0, P.lamp[1]); G.addColorStop(0.7, P.lamp[0] + "66"); G.addColorStop(1, P.lamp[0] + "00"); g.globalAlpha *= 0.62 * k; g.fillStyle = G; g.beginPath(); g.moveTo(0, -5); g.lineTo(e, -w); g.quadraticCurveTo(e + 16, 0, e, w); g.lineTo(0, 5); g.closePath(); g.fill(); g.globalCompositeOperation = "source-over"; g.clip(); g.fillStyle = P.lamp[2];
  for (let i = 0; i < 4; i++) { const v = (i + 0.6) / 4, X = e * v, r = w * v * 0.3 + 3; g.globalAlpha *= 0.72; g.save(); g.translate(X, sin(i * 2.1 + t * 3) * w * v * 0.35); g.rotate(t * 2.4 * (i % 2 ? 1 : -1) + i); g.beginPath(); for (let j = 0; j < 6; j++) { const b = j * TAU / 6; g.moveTo(cos(b) * r * 0.5 + r * 0.42, sin(b) * r * 0.5); g.ellipse(cos(b) * r * 0.5, sin(b) * r * 0.5, r * 0.42, r * 0.24, b, 0, 7); } g.fill(); g.restore(); } g.restore(); glow(g, P.lamp[1], x, y, 32, 0.9 * k);
}
/* 翻脸：灯纸捅穿、火灭，火星顺着引线窜过去，在本人身上炸开一团铁花 */
export function drawPierce(g, P, q, cam = 0) {
  const t = q.t, x0 = q.x - cam, x1 = q.x1 - cam, y0 = q.y - 48, y1 = q.y1 - 48, gy = max(q.y, q.y1) + 2, big = 1 + 0.8 * q.k, far = abs(x1 - x0) > 40, go = far ? 0.07 : 0.02; g.save(); g.lineCap = g.lineJoin = "round"; const e = 1 - seg(t, 0.1, 0.2);
  fade(g, e, () => { const r = (16 + 20 * out(seg(t, 0, 0.08))) * big; g.save(); g.translate(x0, y0); g.rotate(0.3); g.drawImage(cutPic(P), -r, -r, r * 2, r * 2); g.restore(); }); scraps(g, P, x0, y0, t, 13 + Math.round(6 * q.k), 130, 3, 0, gy, 1.1); for (let i = 0; i < 5; i++) { const k = t / 0.48, a = -2.6 + i * 0.52, d = 46 * out(min(1, k)); fade(g, 1 - k, () => { g.save(); g.translate(x0 + cos(a) * d, y0 + sin(a) * d * 0.8 + 60 * k * k); g.rotate(a + t * 9); bar(g, P.line, 3.2, [-9, 0], [9, 0]); bar(g, P.bamboo[1], 1.7, [-9, 0], [9, 0]); g.restore(); }); } /* 断了的竹骨 */
  for (let i = 0; i < 3; i++) { const k = t / 0.5; fade(g, 0.4 * (1 - k), () => dot(g, P.id === "a" ? "#3a2a30" : "#8fa4b4", x0 + (i - 1) * 9 + 5 * sin(t * 8 + i), y0 - 12 - 44 * k - i * 6, 7 + 9 * k)); } /* 灯灭的那口烟 */
  if (far && t < go + 0.14) { const u = seg(t, 0, go), at = (v) => [lerp(x0, x1, v), lerp(y0, y1, v) - 26 * sin(PI * v)]; fade(g, 1 - seg(t, go, go + 0.14), () => { for (const [c, w] of [[P.ember[0], 6], [P.ember[2], 2.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= 8; i++) { const p = at(u * i / 8); g.lineTo(p[0], p[1] + (i % 2 ? 3 : -3)); } g.stroke(); } }); }
  const T = t - go; if (T > 0 && (far || q.k > 0.5)) { const k = seg(T, 0, 0.3), r = (18 + 30 * out3(k)) * big; glow(g, P.ember[0], x1, y1, r * 1.9, 0.8 * (1 - k)); fade(g, (1 - k) * 1.6, () => { g.save(); g.translate(x1, y1); g.rotate(-0.2 + T); g.drawImage(cutPic(P), -r, -r, r * 2, r * 2); g.restore(); }); sparks(g, P, x1, y1, T, 16 + Math.round(16 * q.k), 210 * big, 5, 0, gy, 2.6, 0.9, 0.5); } g.restore();
}
/* 花灯散掉：灯暗下去，纸一片片往上飘，烧成灰。broke 被打散的碎得更厉害 */
export function drawAsh(g, P, q, cam = 0) { const k = q.t / 0.45; if (k >= 1 || q.how === "stab") return; const x = q.x - cam, y = q.y, broke = q.how === "broke"; g.save(); if (broke) scraps(g, P, x, y - 48, q.t, 15, 150, 2, 0, y + 2, 1.1); for (let i = 0; i < 12; i++) { const a = i * 2.4, X = x + cos(a) * (9 + 22 * k), Y = y - 8 - (i * 7) % 72 - 40 * k; fade(g, (1 - k) * 0.95, () => { dot(g, k > 0.5 ? P.line : P.ember[0], X, Y, 5 * (1 - 0.7 * k)); dot(g, P.ember[1], X, Y, 3.4 * (1 - k)); }); } glow(g, P.lamp[0], x, y - 44, 50, 0.6 * (1 - k)); g.restore(); }
/* 羊灯这会儿在哪（灯光从它那儿出去）：照人的时候伸在身前，倒戈举过头顶 */
export const sheepAt = (o) => (o.move === "turn" ? [o.x + (o.face || 1) * 16, o.y - 80] : [o.x + (o.face || 1) * 50, o.y - 30]);

/* ---------- 小的 ---------- */
function hitFx(g, q, k, P) { const b = q.big, s = 19 * b * (0.4 + 0.6 * out3(min(1, k * 4))), e = 1 - seg(k, 0.3, 0.75); fade(g, e, () => { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.drawImage(cutPic(P), -s, -s, s * 2, s * 2); g.restore(); }); if (!q.few) sparks(g, P, q.x, q.y, q.t, b > 1.1 ? 14 : 8, 130 * b, q.s, q.dir * 0.7, q.gy, 2.1); }
/* 闪避：羊灯在前面拽着他跑，身后拖一道灯影、几张灯谜 */
function dashFx(g, q, k, P) { const dx = q.cx - q.x0, dy = q.cy - q.y, l = Math.hypot(dx, dy); if (l < 8) return; const a = Math.atan2(dy, dx), e = q.end == null ? 1 : 1 - seg(q.t, q.end, q.end + 0.24); if (e > 0) { g.save(); g.translate(q.x0, q.y - 36); g.rotate(a); for (const [c, w, o] of [[P.ember[0], 15, 0.4], [P.ember[1], 8, 0.7], [P.ember[2], 3, 0.95]]) fade(g, o * e, () => { g.fillStyle = c; g.beginPath(); g.moveTo(l * 0.3 * (1 - e), 0); g.quadraticCurveTo(l * 0.6, -w * e, l, -w * 0.5 * e); g.lineTo(l, w * 0.5 * e); g.quadraticCurveTo(l * 0.6, w * e * 0.8, l * 0.3 * (1 - e), 0); g.fill(); }); g.restore(); for (let i = 1; i < 4; i++) fade(g, 0.55 * e * (i / 4), () => drawLamp(g, P, q.x0 + dx * i / 4, q.y - 34 + dy * i / 4, 0.62 + 0.08 * i, 1, -0.3 * Math.sign(dx))); } sparks(g, P, q.x0, q.y - 20, q.t, 7, 90, q.s, -Math.sign(dx) * 0.4, q.gy); }
function stepFx(g, q, k, P) { const y = q.y + 16 + 20 * smooth(k), s = 0.9 - 0.1 * sin(PI * min(1, k * 3)); drawSky(g, P, q.x, y, s, 1 - seg(k, 0.55, 1), 0.1 * sin(q.t * 12)); ring(g, P.lamp[1], q.x, q.y + 2, 26 * out3(k), 3 * (1 - k), 1 - k, 0.3); sparks(g, P, q.x, q.y + 4, q.t, 7, 80, q.s, 0, q.gy + 60, 1.8, -0.2); }
/* 下砸：打一圈铁花，圈边就是打得到的地方 */
function slamFx(g, q, k, P, front) { const e = out3(min(1, q.t / 0.18)), r = q.R * e, a = 1 - seg(k, 0.5, 1), y = q.gy + 1; if (!front) { glow(g, P.ember[0], q.x, y, r * 1.05, 0.5 * a, 0.16); ring(g, P.line, q.x, y, r, 5, 0.5 * a, 0.09); ring(g, P.ember[1], q.x, y, r, 3, a, 0.09); ring(g, P.red[0], q.x, y, r * 0.72, 2, a, 0.09); return; } for (const m of [-1, 1]) { for (let i = 0; i < 4; i++) { const X = q.x + m * r * (0.34 + 0.22 * i), h = 42 * (1 - 0.13 * i) * sin(PI * min(1, 0.15 + k * 1.5)); if (h > 2) fade(g, a, () => flame(g, P, X, y, h, q.t + i, i)); } sparks(g, P, q.x + m * r * 0.6, y - 6, q.t - 0.04, 16, 190, q.s + m, m * 0.35, y, 2.4, 1.35, 0.6); } }
const landFx = (g, q, k, P) => { ring(g, P.fur[2], q.x, q.gy, 20 * out(k), 2.2 * (1 - k), 0.7 * (1 - k), 0.2); sparks(g, P, q.x + q.f * 20, q.gy - 8, q.t, 5, 60, q.s, 0, q.gy, 1.8); };
const chipFx = (g, q, k, P) => { sparks(g, P, q.x, q.y, q.t, 9, 120, q.s, q.dir, q.gy); scraps(g, P, q.x, q.y, q.t, 3, 90, q.s, q.dir, q.gy, 0.6); };
/* 走路掉的火星：往下飘，一闪就没 */
const dropFx = (g, q, k, P) => { const X = q.x + 5 * sin(q.t * 7 + q.s) - q.f * 10 * k, Y = min(q.gy - 1, q.y + 26 * k + 10 * k * k); fade(g, (1 - k) * 1.5, () => { glow(g, P.ember[0], X, Y, 6, 0.6); dot(g, k > 0.5 ? P.ember[0] : P.ember[2], X, Y, 1.5 * (1 - 0.5 * k)); }); };
/* 哈出来的白气 */
const puffFx = (g, q, k) => { for (let i = 0; i < 3; i++) { const u = k * (1 + 0.2 * i); fade(g, 0.42 * (1 - k) * min(1, k * 7), () => dot(g, "#eef4ff", q.x + q.f * (4 + 17 * u + i * 3), q.y - 9 * u - i * 2.4 + sin(q.t * 5 + i) * 1.2, 2.2 + 4.6 * u - i * 0.5)); } };
/* 倒下：羊灯守在脚边，火缩成一点 */
function bedFx(g, q, P) { const e = q.end != null ? 1 - seg(q.t, q.end, q.end + 0.25) : 1; if (e <= 0) return; const k = smooth(seg(q.t, 0.1, 0.7)), x = q.x + q.f * (20 + 34 * k), y = q.gy - 34 - 26 * sin(PI * k) * (1 - k); fade(g, e, () => { glow(g, P.lamp[0], x, q.gy + 1, 34, 0.4 * (1 - 0.5 * k), 0.2); drawSheep(g, P, x, y, { an: q.t, turn: -q.f, fear: 0.75 * k, look: -0.16 * k + 0.05 * sin(q.t * 1.7), gait: "stand", lit: 0.9 - 0.66 * k, cord: false, holes: q.holes, torn: q.torn || 0 }); }); }
/* 灯纸撕开：碎纸、火星往外喷 */
const ripFx = (g, q, k, P) => { scraps(g, P, q.x, q.y, q.t, q.big ? 11 : 7, 120, q.s, q.dir, q.gy, 0.8); sparks(g, P, q.x, q.y, q.t, q.big ? 14 : 9, 120, q.s, q.dir * 0.6, q.gy, 2, 0.8, 0.45); };
/* 换形态那一下：一圈布从下往上旋一圈，带起几片灯纸。kind 1 陪笑 2 翻脸 3 灯官 0 翻回来 */
const flipFx = (g, q, k, P) => { const u = out(min(1, k * 1.25)), C = q.kind === 2 || q.kind === 0 ? [P.line, P.coat[2], P.gold[0]] : q.kind === 3 ? [P.line, P.ember[0], P.gold[1]] : [P.line, P.coat[1], P.red[1]], y0 = q.cy; for (let i = 0; i < 3; i++) { const v = clamp(u * 1.35 - i * 0.16, 0, 1), y = y0 - 4 - 74 * v, r = (26 + 8 * sin(PI * v)) * (1 - 0.25 * i), a0 = q.t * 15 * (q.kind === 2 ? -1 : 1) + i * 2.1; if (v <= 0 || v >= 1) continue; fade(g, (1 - k) * 1.6, () => { for (const [c, w] of [[C[0], 10], [C[1], 7.4], [C[2], 1.8]]) { g.strokeStyle = c; g.lineWidth = w * (1 - 0.5 * v); g.beginPath(); g.ellipse(q.cx, y, r, r * 0.3, 0, a0, a0 + 3.5); g.stroke(); } }); } scraps(g, P, q.cx, y0 - 46, q.t, q.kind === 3 ? 12 : 7, 130, q.s, 0, q.gy, 0.8); if (q.kind === 3) sparks(g, P, q.cx, y0 - 30, q.t, 16, 170, q.s, 0, q.gy, 2.2, 1); };
/* 破口里冒出来的一点烟 */
const reekFx = (g, q, k, P) => { for (let i = 0; i < 2; i++) { const u = k * (1 + 0.25 * i); fade(g, 0.3 * (1 - k) * min(1, k * 6), () => dot(g, P.id === "a" ? "#57464c" : "#7e93a4", q.x + q.f * 2 * i + 5 * sin(q.t * 3.4 + q.s + i), q.y - 34 * u - i * 5, 2.2 + 5 * u)); } };
/* 放上天的孔明灯：一边飘一边越飞越高，最后没进夜里 */
const kongAt = (q) => [q.x + q.m * 13 * sin(q.t * 0.9) + q.m * 9 * q.t, q.y - 30 * q.t - 4.6 * q.t * q.t], kongA = (q) => min(1, q.t * 3) * (1 - seg(q.t / q.T, 0.62, 1));
const kongFx = (g, q, k, P) => { const [x, y] = kongAt(q); drawSky(g, P, x, y, q.z * (0.55 + 0.45 * pop3(min(1, q.t * 2.4))), kongA(q), 0.1 * sin(q.t * 2.1 + q.s)); };
const pop3 = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;

const DRAW = { hit: hitFx, dash: dashFx, step: stepFx, land: landFx, cast: castFx, chip: chipFx, flip: flipFx, slip: slipFx, drop: dropFx, puff: puffFx, rip: ripFx, reek: reekFx, kong: kongFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; warmSheep(P); cutPic(P); framePic(P); dragonPic(P); }
/* 打中了（fighter.js、game.js 叫） */
export function yxHit(o, x, y, big = 1, dir = 0) { const a = o.yxfx; if (!a || !o._yx) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; const m = o.move; if (m === "l3" || a.hot > 0.5) big = max(big, 1.25); a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 18, gy: a.gy, t: 0, T: 0.5, big, dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 9, few: c > 4 }); if (c > 9) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).fair(big > 1.1 ? "bang" : "hit"); }

/* ---------- 站着的小动作 ----------
   一个一个轮着来，中间歇一下。hand 前手去哪（竿子先靠在肩上），off 提灯的手去哪，都是画面坐标；没写就不动。e 0~1 伸过去、收回来 */
const ACTS = {
  breath: { T: 2.4, hand: () => [13, -58], lean: 3, head: 0.1 },
  stomp: { T: 1.7, lean: 2 },
  warm: { T: 3, hand: (t) => [21 + 1.8 * sin(t * 9), -37 + 1.1 * sin(t * 9 + 1.4)], off: [13, -48], lean: 8, head: 0.12, happy: true },
  pat: { T: 3.1, hand: (t) => [24 + 1.4 * sin(t * 7), -47 + 2.6 * abs(sin(t * 3.5))], off: [19, -52], lean: 2, head: 0.16, turn: -1, look: 0.34, happy: true },
  riddle: { T: 3.4, hand: () => [20, -57], lean: 1, head: 0.08, look: 0.3 },
  back: { T: 1.5, lean: 2, back: true }
};
const BUSY = new Set(["attack", "skill", "hurt", "stun", "dodge", "plunge", "feign", "ko", "dead"]);
const ORDER = ["back", "breath", "pat", "stomp", "riddle", "back", "warm"];
/* 打光了：羊灯飘在头顶上蹦，他一只手牵着绳，一只手跟着挥 */
const WON = { T: 99, hand: (t) => [19, -58 - 7 * abs(sin(t * 6.3))], off: [7, -73], lean: -5, head: -0.2, happy: true, look: 0.1 };
/* 身体姿势：走、跑的步子，缩脖子，跺脚。交给 rig.js 盖在原来的姿势上 */
export function yxPose(o) {
  const a = o.yxfx; if (!a || !o._yx) return null; const ride = smooth(a.gala); if (ride > 0.5 && o.hp > 0 && !["ko", "dead", "plunge", "dodge", "land"].includes(o.st)) { const gal = a.mv ? abs(sin(a.step)) : 0, up = o.ground === false ? 3 : 0, p = { y: -12.5 * ride - 2.6 * gal - up + 0.4 * sin(a.an * 3), fl1: D - 0.62 - 0.12 * gal, fl2: D + 0.42 + 0.2 * gal, bl1: D - 0.4, bl2: D + 0.36 }; return o.st === "idle" || o.st === "run" ? { ...p, head: -a.lean * 0.45 - 0.1 } : p; } /* 灯官骑在羊上：两条腿跨着 */
  if (o.st === "jump" && o.ground === false && a.air > 0.05) { const w = a.air, t = a.an * 15, u = 1 - a.fall, k = lerp(0.3, 0.62, u); return { fl1: D - 0.25 - k * sin(t) * w, fl2: D + 0.3 + 0.5 * max(0, cos(t)) * w, bl1: D + 0.05 + k * sin(t) * w, bl2: D + 0.4 + 0.5 * max(0, -cos(t)) * w, head: lerp(0, -0.22 + 0.34 * a.fall, w) }; } /* 被羊灯拽着，两只脚乱蹬 */
  if (!["idle", "run"].includes(o.st) || o.ground === false) return null; const head = -a.lean * 0.45 + a.headA;
  if (o.st === "idle" && a.jolt > 0.01) { const k = 1 - a.jolt, u = sin(PI * min(1, k * 1.7)); return { head: head - 0.1 * u, fl1: D - 0.16 - 0.5 * u, fl2: D + 0.05 + 0.75 * u, bl1: D + 0.16 - 0.25 * u, bl2: D + 0.14 + 0.85 * u, y: 1.6 - 8 * u }; } /* 首领一出来，吓得蹦起来 */
  if (o.st === "idle" && a.act && a.act.id === "won") { const w = smooth(a.act.w), u = abs(sin(a.act.t * 6.3)) * w; return { head, fl1: D - 0.16 - 0.12 * u, fl2: D + 0.05 + 0.1 * u, bl1: D + 0.16 - 0.05 * u, bl2: D + 0.14 + 0.16 * u, y: 1.6 - 2.4 * u }; }
  if (o.st === "idle") { const s = a.act && a.act.id === "stomp" ? smooth(a.act.w) : 0, u = s ? sin(a.act.t * 9.4) : 0; if (!s) return { head }; const up = (v) => max(0, v) * s; return { head, fl1: D - 0.16 - 1.15 * up(u), fl2: D + 0.05 + 0.7 * up(u), bl1: D + 0.16 - 0.95 * up(-u), bl2: D + 0.14 + 1 * up(-u), y: 1.6 - 2.6 * abs(u) * s }; }
  const big = lerp(lerp(0.36 + 0.2 * (a.rush || 0), 0.75, a.run), 0.9, a.hot), kn = lerp(lerp(0.55, 1.25, a.run), 0.9, a.hot), leg = (p) => { const th = D - big * sin(p); return [th, th + lerp(0.1, 0.25, a.run) + kn * max(0, cos(p))]; }, [fl1, fl2] = leg(a.step), [bl1, bl2] = leg(a.step + PI), bob = lerp(1.7, 3, a.run); return { fl1, fl2, bl1, bl2, y: 1 + 1.4 * (1 - a.run) * (1 - a.hot) - abs(cos(a.step)) * bob, head };
}

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, floor 脚下地面多高, st() 返回 { dread 怕 0~100, brave 那几夜还剩几秒, brave0 一共几秒, turn 倒戈还剩几秒, turn0 一共几秒, mid 灯山立在哪（x），won 赢了 / 打光了，boss 首领（{ x }，没有就不给），near 最近的怪 / 对手多远 } } */
function tick(o, R) {
  const P = palOf(o.C), s = R.st(); let a = o.yxfx; const ua = o.ultAt != null ? o.anim - o.ultAt : 9;
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.yxfx = { fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, y: o.y, gy: o.y, hp: o.hp, P, s, ua, ready: false, lit: 0, lost: 0, fear: (s.dread || 0) / 100, hot: s.brave > 0 ? 1 : 0, bt: s.brave || 0, run: 1, mv: 0, step: 0, moving: 0, still: 0, at: o.anim + 1.1, act: null, sw: 0, swv: 0, turn: 1, look: 0, headA: 0, face: 1, lean: 0.1, cold: 0, joy: 0, peek: 0, shine: 0, slip: 0, slv: 0, walkT: 0, vx: 0, mount: null, dropT: 0, f: o.face || 1, holes: [0.6, 0.3].map((v) => ({ v: o.hp > 0 && o.hp < v * (o.max || 1) ? 1 : 0, k: 9 })), torn: 0, reekT: 0, hide: 0, lord: false, jolt: 0, lampAt: [30, -34], air: 0, fall: 0, flip: 0, mask: 0, maskT: 0, maskAt: 9, gala: 0, hatV: 0, hatW: 0, dance: 0, peaceT: 0 }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; a.s = s; (o.rig || (o.rig = {})).yx = a; /* holds.js 从这里看 */ const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).fair(k), f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }, to = (n, v, r) => { a[n] += (v - a[n]) * (1 - Math.exp(-dt / r)); if (abs(a[n] - v) < 0.002) a[n] = v; }; a.gy = gy;
  /* 残血：灯纸破口。多补回 8 成里的一成才算补上，免得在边上来回跳 */
  const hk = clamp(o.hp / max(1, o.max || o.hp || 1), 0, 1), lampX = o.x + f * a.lampAt[0], lampY = o.y + a.lampAt[1]; a.holes.forEach((q, i) => { q.k += dt; const lim = i ? 0.3 : 0.6; if (down) return; if (q.v !== 1 && hk < lim) { q.v = 1; q.k = 0; add("rip", 0.8, { x: lampX, y: lampY, dir: -f * 0.5, big: !!i }); add("slip", 1, { y: o.y - 40 }); a.swv += 12; say("rip"); } else if (q.v === 1 && hk > lim + 0.08) { q.v = 2; q.k = 0; say("paste"); } });
  to("torn", a.holes[0].v === 1 ? (a.holes[1].v === 1 ? 2 : 1) : 0, 0.15); a.reekT -= dt; if (a.torn > 0.6 && a.reekT <= 0 && !down) { a.reekT = 1.1 / a.torn; add("reek", 1, { x: lampX, y: lampY - 9 }); }
  /* 首领：刚出来吓一跳；以后羊灯躲到他背后，一直让他挡在羊和首领中间 */
  const lord = s.boss && abs(s.boss.x - o.x) < 1100 ? s.boss : null; if (lord && !a.lord) { a.jolt = 1; a.swv += 24; add("slip", 1, { y: o.y - 40 }); say("eep"); } a.lord = !!lord; a.jolt = max(0, a.jolt - dt / 0.62); to("hide", lord && (lord.x - o.x) * f > -30 && !(s.brave > 0) && !down ? 1 : 0, 0.08);
  /* 怕、那几夜 */
  const brave = s.brave > 0 && !down; if (brave && !(a.bt > 0)) { add("land", 0.4); say("baa"); } a.bt = s.brave || 0; to("hot", brave ? 1 : 0, 0.1); const fr = brave || down ? 0 : clamp((s.dread || 0) / 100, 0, 1); if (fr > 0.72 && a.fear <= 0.72) say("eep"); to("fear", fr, 0.12);
  /* 走、跑：推得轻、刚起步、倒着退都是小碎步 */
  const v = max(abs(o.vx || 0), o.belt ? abs(o.vz || 0) : 0) /* 忍斗里还有前后走 */, mv = o.st === "run" && v > 12, back = mv && o.vx * f < 0; a.moving = mv ? a.moving + dt : 0; a.peaceT = (s.near ?? 9999) > 420 && !brave && o.hp >= a.hp - 0.5 && !BUSY.has(o.st) ? a.peaceT + dt : 0; if (mv && a.moving <= dt * 1.5) a.soft = a.idle0 > 0.2 ? (a.peaceT > 0.8 ? 1.05 : 0.26) : 0; if (a.peaceT <= 0) a.soft = min(a.soft || 0, 0.26); a.idle0 = mv ? 0 : (a.idle0 || 0) + dt; const walk = mv && (back || v < 128 || a.moving < a.soft); if (mv) to("run", walk ? 0 : 1, 0.09); else if (o.st === "dodge") a.run = 1; else if (o.st !== "run") a.run = 0; to("mv", mv ? 1 : 0, 0.06); a.back = back;
  a.rush = clamp((v - 128) / 90, 0, 1); /* 碎步走得快：步子跟着加快、迈大，脚不打滑 */ const rate = a.hot > 0.5 ? 10.5 : lerp(clamp(v * 0.13, 7.5, lerp(15, 23, a.rush)), 13, a.run), p0 = a.step; if (mv) a.step += rate * dt * (back ? -1 : 1); a.walkT = mv && walk ? a.walkT + dt : 0;
  a.dropT -= dt; if (mv && a.dropT <= 0 && !down) { a.dropT = lerp(0.34, 0.13, a.run) * (a.hot > 0.5 ? 0.6 : 1); add("drop", 0.6 + 0.3 * rnd(a.n, 2), { x: o.x + f * (a.hot > 0.5 || a.run < 0.5 ? 26 : -34) + (rnd(a.n, 1) - 0.5) * 12, y: o.y - 20 - 14 * a.run }); } if (mv && walk && Math.floor(p0 / PI) !== Math.floor(a.step / PI) && a.walkT > 0.5 && !(a.rush > 0.5 && Math.floor(a.step / PI) % 3)) say("bell");
  /* 站着的小动作：站稳了才开始；怕得厉害、那几夜的时候顾不上 */
  const calm = o.st === "idle" && o.ground !== false && !(a.fear > 0.6) && !brave && !lord && !(s.turn > 0); a.still = o.st === "idle" ? a.still + dt : 0; if (!calm) { if (a.act && o.st !== "idle") a.act = null; else if (a.act) a.act.end = true; a.at = a.an + 1.1; }
  if (a.act && a.act.id === "won" && !s.won) a.act.end = true;
  if (s.won && calm && !(a.act && a.act.id === "won")) { a.act = { id: "won", t: 0, w: 0, T: 99 }; say("joy"); } else if (!a.act && calm && a.an >= a.at) { a.act = { id: ORDER[a.acts = ((a.acts ?? -1) + 1) % ORDER.length], t: 0, w: 0 }; }
  const c = a.act, d = c && (c.id === "won" ? WON : ACTS[c.id]); if (c) { c.t += dt; const goal = c.end || c.t > d.T - 0.28 ? 0 : 1; c.w = clamp(c.w + (goal ? dt : -dt) / 0.28, 0, 1); c.hand = d.hand ? d.hand(c.t) : null; c.off = d.off || null; c.lean = d.lean || 0; if (!goal && c.w <= 0) { a.act = null; a.at = a.an + 0.8 + 0.5 * rnd(a.n++, 4); } else if (c.id === "breath") { const n = Math.floor((c.t - 0.5) / 0.75); if (n !== c.n && n >= 0 && n < 2) { c.n = n; add("puff", 0.9, { x: o.x + f * 13, y: o.y - 59 }); } } else if (c.id === "won") { if (c.t % 0.5 < dt) { a.swv += Math.floor(c.t / 0.5) % 2 ? 8 : -8; add("drop", 0.8, { x: o.x + f * (4 + 22 * rnd(a.n, 1)), y: o.y - 74 }); } const n = Math.floor((c.t + 0.7) / 1.5); if (n !== c.n && n > 0 && n < 7 && goal) { c.n = n; add("kong", 6.4, { x: o.x + f * (n % 2 ? 34 : -26), y: o.y - 62, m: n % 2 ? f : -f, z: 0.82 + 0.16 * rnd(a.n, 2) }); say("kong"); } } }
  /* 头：平时左右偷看，走几步回头看一眼 */
  const w = c ? smooth(c.w) : 0, peekN = Math.floor(a.an / 1.15), pk = o.st === "idle" && !brave ? [0.7, 0, -0.8, 0.3, 0][peekN % 5] : 0; to("peek", c && d.hand ? 0.6 : pk, 0.05); const turnBack = (c && d.back && c.t > 0.2 && c.t < 1.2) || (walk && !back && a.fear < 0.9 && a.hot < 0.5 && (a.walkT + 0.9) % 2.3 > 1.5 && (a.walkT + 0.9) % 2.3 < 2.1); a.glance = turnBack && walk; to("face", turnBack ? -1 : 1, 0.045); to("headA", o.st === "idle" ? w * (c ? d.head || 0 : 0) + 0.05 * a.fear : a.hot > 0.5 ? -0.05 : 0.06 * (1 - a.run), 0.08); a.joy = c && d.happy ? w : 0;
  /* 翻脸、照人 */
  const M = o.st === "attack" && !down ? o.M || (o.mv && o.move ? o.mv(o.move) : null) : null; to("cold", M && o.move === "stab" ? 1 : 0, M && o.move === "stab" ? 0.02 : 0.16); to("shine", M && (o.move === "heavy" || o.move === "turn") ? 1 : 0, 0.05);
  /* 跳 */
  const fly = o.ground === false && o.st === "jump" && !down; to("air", fly ? 1 : 0, fly ? 0.07 : 0.05); to("fall", clamp(0.5 + (o.vy || 0) / 520, 0, 1), 0.09); if ((o.jumps | 0) > a.jumps && (o.jumps | 0) > 1 && !o.ground) a.flip = 1; a.flip = max(0, a.flip - dt / 0.42);
  /* 形态：重击翻脸，大招当灯官 */
  const big0 = s.turn > 0 && !down, face = M && o.move === "stab" ? 2 : M && o.move === "heavy" ? 1 : 0; if (face && a.mask !== face && !big0) { a.mask = face; a.maskAt = 0; add("flip", 0.4, { kind: face }); say(face > 1 ? "mask2" : "mask"); }
  a.maskAt += dt; if (face) a.maskT = face > 1 ? 2.4 : 1.7; else if (a.mask) { a.maskT -= dt; if (a.maskT <= 0 || down || big0) { add("flip", 0.4, { kind: 0 }); a.mask = 0; } }
  const gala = big0 && !(o.st === "attack" && o.move === "turn" && o.t < 0.2); if (gala && a.gala < 0.02) { add("flip", 0.5, { kind: 3 }); a.hatW += 9; } to("gala", gala ? 1 : 0, gala ? 0.06 : 0.1); a.hatW += (-a.hatV * 190 - a.hatW * 9 + clamp((o.vx || 0) * f - a.vx, -90, 90) * 1.6) * dt; a.hatV = clamp(a.hatV + a.hatW * dt, -0.6, 0.6); if (!Number.isFinite(a.hatV)) a.hatV = a.hatW = 0;
  /* 羊灯荡来荡去：绳子一头在手上，手怎么动它慢半拍 */
  const ax = (o.vx || 0) * f - a.vx * (f === a.f ? 1 : -1); a.vx = (o.vx || 0) * f; if (f !== a.f) { a.sw = -a.sw; a.slip = -a.slip; a.f = f; } const dragging = mv && !back && a.run > 0.5 && a.hot < 0.5, vy = o.ground === false ? clamp((o.vy || 0) / 620, -1, 1) : 0, goal = o.st === "dodge" ? 1.35 : dragging ? 1.02 + 0.1 * sin(a.an * 17) : a.hot > 0.5 && mv ? -0.5 + 0.1 * sin(a.step) : mv ? 0.16 * sin(a.step) + 0.1 : vy > 0 ? 0.9 * vy : 0; a.swv += ((goal - a.sw) * 130 - a.swv * 11 + clamp(ax * 0.25, -60, 60)) * dt; a.sw = clamp(a.sw + a.swv * dt, -1.5, 1.7); if (!Number.isFinite(a.sw)) { a.sw = a.swv = 0; }
  const sg = clamp(v / 200, 0, 1) ** 2 * (back ? -0.5 : 1) * 1.05 + (vy > 0 ? 0.9 * vy : 0.25 * vy); a.slv += ((sg - a.slip) * 90 - a.slv * 9) * dt; a.slip = clamp(a.slip + a.slv * dt, -1.2, 1.7);
  a.dance = c && c.id === "won" ? w : 0; to("turn", a.dance > 0.5 ? (c.t % 3.2 > 1.6 && Math.floor(c.t / 0.4) % 2 ? -1 : 1) : a.glance || (c && d.turn && c.t < d.T - 0.4 && !c.end) ? (a.glance ? -1 : d.turn) : 1, 0.07); to("look", c && d.look ? d.look * w : a.hot > 0.5 ? 0.2 : 0.06 * sin(a.an * 1.3) - 0.14 * a.fear, 0.1);
  /* 灯山 */
  const big = s.turn > 0 && !down; if (big && !a.mount) { a.mount = { t: 0, x: s.mid ?? o.x, gy, left: 1 }; say("mount"); } if (a.mount) { const m = a.mount, l0 = Math.ceil(m.left * 5); m.t += dt; if (big && m.end == null) { m.left = clamp(s.turn / max(0.1, s.turn0), 0, 1); if (Math.ceil(m.left * 5) < l0) say("snuff"); } else if (!big && m.end == null) { m.end = m.t; } if (big && m.end != null) a.mount = { t: 0, x: s.mid ?? o.x, gy, left: 1 }; else if (m.end != null && m.t > m.end + 0.5) a.mount = null; } a.ua = ua;
  /* 挨打 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.16; add("chip", 0.6, { y: o.y - 46, dir: -f * 0.5 }); if (a.n % 2) add("slip", 1, { y: o.y - 40 }); a.swv += 14; say("ouch"); } a.hp = o.hp;
  /* 大招好了 */
  const ready = o.en >= 100 && !down && !(o.sealT > 0); if (ready && !a.ready) say("ready"); a.ready = ready; a.lit += ((ready && !big ? 1 : 0) - a.lit) * (1 - Math.exp(-dt / 0.15));
  /* 出手 */
  if (M) { if (o.move !== a.mvn || o.t < a.lt - 0.05) a.cast = null; a.mvn = o.move; a.lt = o.t; const a0 = M.a0 ?? 0.08, a1 = M.a1 ?? 0.16; if (!a.cast && o.t >= a0 - 0.02 && o.t < a1 + 0.05) { const m = o.move, run = max(0.06, a1 - a0 + 0.02); a.swv -= 9; if (M.brave) { a.cast = add("dragon", run + 0.34, { m, R: M.rx || 118, run: run + 0.05, d: m === "l2" ? -1 : 1, a0: m === "l2" ? 0.3 : PI - 0.3, turns: m === "l3" ? 1.35 : 0.95 }); say("dragon"); } else a.cast = CAST[m] && !M.call ? add("cast", run + (m === "l3" ? 0.42 : 0.34), { m, R: M.rx || 84, run, air: !o.ground }) : {}; } if (a.cast && a.cast.run && a.cast.t < a.cast.run) { a.cast.x = o.x; a.cast.y = o.y; a.cast.f = f; } } else { a.mvn = null; a.lt = 0; }
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { x0: o.x, cx: o.x, cy: o.y }); add("slip", 0.9, { y: o.y - 30 }); say("dash"); } else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash.T = a.dash.t + 0.45; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.85, { R: R.slam || 120 }); say("slam"); a.swv -= 16; }
    if (o.st === "feign") { a.bed = { t: 0, f, x: o.x, gy, holes: a.holes, torn: a.torn }; say("ouch"); } /* 不死长夜的天赋「装死」：羊灯也跟着装 */
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, gy, holes: a.holes, torn: a.torn }; add("chip", 0.8, { y: o.y - 50, dir: 0 }); add("slip", 1, { y: o.y - 50 }); say("out"); }
  }
  for (const q of a.fx) if (q.k === "flip") { q.cx = o.x; q.cy = o.y; }
  if (a.dash) { a.dash.cx = o.x; a.dash.cy = o.y; } if (a.bed) { a.bed.t += dt; if (down || o.st === "feign") { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.3) a.bed = null; }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("step", 0.6); say("step"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") { add("land", 0.4); a.swv -= 10; } a.jumps = j;
  a.ground = o.ground; a.y = o.y; if (a.fx.length > 40) a.fx.splice(0, a.fx.length - 40); a.st = o.st; return a;
}
const world = (g, cam, f) => { g.save(); g.lineCap = g.lineJoin = "round"; if (cam) g.translate(-cam, 0); f(); g.restore(); };
const each = (g, a, L) => { for (const k of L) for (const q of a.fx) if (q.k === k) DRAW[k](g, q, clamp(q.t / q.T, 0, 1), a.P); };

/* 怪和对手都没画的时候先画：灯山 */
export function yxBack(g, o, cam, R) { const a = tick(o, R), P = a.P; if (!a.fx.length && !a.mount) return; world(g, cam, () => { if (a.mount) mountFx(g, a.mount, P); each(g, a, ["kong"]); for (const e of a.fx) if (e.k === "slam") slamFx(g, e, e.t / e.T, P, false); }); }
/* 人画之前 */
export function yxUnder(g, o, cam) {
  const a = o.yxfx; if (!a) return; const P = a.P; world(g, cam, () => { if (a.bed) bedFx(g, a.bed, P); each(g, a, ["dash", "step", "land"]); for (const e of a.fx) if (e.k === "dragon") dragonFx(g, e, P, false); if (o.hp <= 0) return; if (a.lit > 0.02) garland(g, P, o.x, o.y, a.an, a.lit); if (a.hot > 0.02) { glow(g, P.lamp[0], o.x, o.y - 42, 78, (0.4 + 0.08 * sin(a.an * 7)) * a.hot); braveRing(g, P, o.x, o.y, a.an, clamp(a.s.brave / max(0.1, a.s.brave0), 0, 1), false, a.hot); } });
}
/* 人画完以后 */
export function yxOver(g, o, cam) { const a = o.yxfx; if (!a) return; const P = a.P; world(g, cam, () => { if (o.hp > 0 && a.hot > 0.02) braveRing(g, P, o.x, o.y, a.an, clamp(a.s.brave / max(0.1, a.s.brave0), 0, 1), true, a.hot); for (const q of a.fx) if (q.k === "slam") slamFx(g, q, q.t / q.T, P, true); else if (q.k === "dragon") dragonFx(g, q, P, true); each(g, a, ["flip", "reek", "cast", "drop", "puff", "slip", "rip", "chip", "hit"]); }); }
/* 灯照亮街（lights.js 每帧来问）：[x, y, 照多远, 颜色, 多亮, 影子多实]。灯纸破了漏风，街上也跟着一暗一亮 */
export function yxLight(o) {
  const a = o.yxfx, L = []; if (!a || !o._yx) return L; const c = a.P.lamp[0], f = o.face || 1, wind = gust(a.an, a.torn) * (0.95 + 0.05 * sin(a.an * 19));
  if (a.bed) L.push([a.bed.x + a.bed.f * 52, a.bed.gy - 20, 170, c, 0.55 * wind, 0.5]); else L.push([o.x + f * a.lampAt[0], o.y + a.lampAt[1], 285 - 32 * a.torn + 45 * max(a.hot, a.shine) + 70 * a.gala, c, (0.66 + 0.2 * max(a.hot, a.shine, a.gala)) * wind, 1]); /* 灯贴着人，太亮了脸会照成一片白 */
  if (a.mount) { const m = a.mount, e = m.end == null ? 1 : 1 - seg(m.t, m.end, m.end + 0.45); L.push([m.x, m.gy - 92, 440, c, 1.15 * seg(m.t, 0, 0.3) * clamp(0.2 + m.left, 0, 1) * e, 0.5]); }
  for (const q of a.fx) if (q.k === "kong") { const [x, y] = kongAt(q); L.push([x, y, 130, c, 0.6 * kongA(q)]); } return L;
}
/* strikes.js 的 EMBER 用 */
export const emberPal = (C) => palOf(C);
void SLIP;
