/* 皮肤「远航」（霍纳，2026-12-31）的整套特效。只管画，不改判定。人的样子在 voyage-huona.js，船、帆、浪、甲板的画法在 voyage-ship.js，刀带出来的水在 strikes.js 的 SURF。
   想法：被赶到最远的海边以后，他没认输，自己造了一条船出海。（这段是为皮肤编的，只写在皮肤介绍里，别写进角色故事、百科、忧灵。）
     普攻：斜劈卷起一个浪头，平抹推出一排浪，弓步直刺冲出一个船头，最重。浪头、船头斜桅的尖儿到哪，就是打到哪（M.rx）。
     刻痕：背上的船帆，几道 = 升了几格。挨打掉一道，帆落一格。a.sail 是这一刻升到第几格，人的样子、插着的桅杆都看它。
     插旗：桅杆插进地里，铺开一圈甲板，边就是地盘的边（flagR）；圈边亮着的那一段越走越短 = 还剩多久。护盾是裹在人身边的一圈船舷，十块木板，打掉几成少几块。
     拔旗：桅杆飞回手里，抡一圈带起一圈浪，甲板散成木板沉下去。
     站出来：一条大船从身后破浪开出来（画在所有人后面，不挡血条和对手），浪往两边推到打得到的地方。然后灯塔的光跟着他，脚边六盏灯一盏盏灭，全灭 = 时间到。
     大招好了：背后转着一个舵轮。闪避踩着木板滑过去，二段跳踩一下浪花，下砸砸下一只船锚（圈多大就打多远），挨打溅水，倒下浪退了、一只小船漂在边上。
   自己是红白帆、暖灯、蓝海；对手是幽灵船：黑帆、绿灯、暗绿的海（isFoe）。
   接法：voyageBack（怪和对手后面：甲板、插着的桅杆、大船）/ voyageUnder（人后面）/ voyageOver（人前面），看状态自己认；要叫一声的只有「打中」voyageHit。穿着这款的时候 huona.js、game-heroes.js 自己那份地盘、旗、红痕不画。
   东西记在 o.voyagefx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798785270";
import { palOf, pic, glow, fill, line, dot, seg as bar, wave, prowPic, shipPic, plankPic, anchorPic, drawMast, drawSail, drawDeck, drawRail, warmShip } from "./voyage-ship.js?v=1798785270";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, a, sy = 1) => fade(g, a, () => { if (w <= 0.1) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); });

/* 水珠：溅起来再掉下去 */
function drops(g, P, x, y, t, n, pow, s, dir, gy, r = 3) {
  for (let i = 0; i < n; i++) { const T = 0.34 + 0.22 * rnd(i, s + 7), k = t / T; if (k >= 1) continue; const vx = ((rnd(i, s) - 0.5) * 1.9 + dir * 0.7) * pow, vy = -pow * (0.6 + 0.9 * rnd(i, s + 1)), X = x + vx * t, Y = min(gy - 1, y + vy * t + 460 * t * t), a = Math.atan2(vy + 920 * t, vx), z = r * (0.55 + 0.7 * rnd(i, s + 2)) * (1 - 0.5 * k); fade(g, (1 - k) * 2.4, () => { g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = i % 3 ? P.sea[1] : P.foam; g.beginPath(); g.ellipse(0, 0, z * 1.5, z * 0.8, 0, 0, 7); g.fill(); g.restore(); }); }
}
/* 碎木板 */
function planks(g, P, x, y, t, n, pow, s, dir, gy, z = 0.62) {
  for (let i = 0; i < n; i++) { const T = 0.55 + 0.25 * rnd(i, s + 4), k = t / T; if (k >= 1) continue; const vx = ((rnd(i, s + 9) - 0.5) * 1.7 + dir * 0.8) * pow, vy = -pow * (0.7 + 0.8 * rnd(i, s + 5)), Y = min(gy - 2, y + vy * t + 480 * t * t); fade(g, (1 - k) * 3, () => { g.save(); g.translate(x + vx * t, Y); g.rotate(t * (7 + 6 * rnd(i, s)) * (i % 2 ? 1 : -1) + i); g.scale(z, z); g.drawImage(plankPic(P, (i + s) % 6), -13, -7, 26, 14); g.restore(); }); }
}

/* ---------- 普攻 ----------
   出手那一刻从身边冲出去，判定结束时最前头正好到 q.R，停一下就散成水 */
const CAST = { l1: 1, dash: 1, air: 1, l4: 1, l2: 2, l3: 3 };
function castFx(g, q, k0, P) {
  const kind = CAST[q.m]; if (!kind) return; const t = q.t, f = q.f, u = out(seg(t, 0, q.run)), k = seg(t, q.T - (kind === 3 ? 0.11 : 0.18), q.T), y = q.air ? q.y - 8 : q.y + 1, big = 1 + 0.05 * q.n;
  if (kind === 1) { const s = (q.air ? 1.02 : 1.14) * big, X = q.x + f * lerp(26, q.R - 33 * s, u), h = 0.35 + 0.65 * u; fade(g, 0.4 * (1 - k), () => wave(g, P, X - f * 20, y, s * 0.72 * h, 1, f)); fade(g, 1 - k, () => { g.save(); g.translate(X, y + 8 * k); g.scale(1, 1 - 0.45 * k); wave(g, P, 0, 0, s * h, 1, f, q.air ? f * 0.3 : 0); g.restore(); }); if (u >= 1) drops(g, P, X + f * 24 * s, y - 22 * s, t - q.run, 6, 95, q.s, f * 0.7, q.gy, 2.8); return; }
  if (kind === 2) { for (let i = 0; i < 3; i++) { const v = out(seg(t, i * q.run * 0.22, q.run * (0.62 + 0.19 * i))), s = (0.72 + 0.13 * i) * big; if (v <= 0) continue; const X = q.x + f * lerp(14, [q.R * 0.34, q.R * 0.64, q.R - 33 * s][i], v), kk = seg(t, q.T - 0.24 + 0.03 * i, q.T - 0.03 + 0.015 * i); fade(g, 1 - kk, () => { g.save(); g.translate(X, y + 7 * kk); g.scale(1, (0.3 + 0.7 * v) * (1 - 0.4 * kk)); wave(g, P, 0, 0, s, 1, f); g.restore(); }); } drops(g, P, q.x + f * (q.R - 14), y - 18, t - q.run * 0.9, t > q.run * 0.9 ? 6 : 0, 90, q.s, f * 0.6, q.gy, 2.8); return; }
  const s = 1.12, X = q.x + f * lerp(30, q.R - 24 * s, u), Y = q.y - 40 + 1.5 * sin(t * 30) * (1 - k); /* 船头：斜桅的尖儿到 q.R */
  fade(g, 1 - k, () => { for (const m of [0, 1]) wave(g, P, X - f * (30 + 26 * m), q.y + 1 + 6 * k, 0.94 * u * (1 - 0.18 * m) * big, 1 - 0.3 * m, f); g.save(); g.translate(X, Y); g.scale(f * s, s); g.drawImage(prowPic(P), -74, -32, 104, 62); g.restore(); line(g, P.foam, 0.1, "M0 0"); g.strokeStyle = P.foam; g.lineCap = "round"; for (const [dy, l, w] of [[-26, 46, 1.8], [-4, 60, 2.4], [16, 40, 1.8]]) { g.globalAlpha *= 0.8; g.lineWidth = w * (1 - k); g.beginPath(); g.moveTo(X - f * (66 + l * u), Y + dy); g.lineTo(X - f * 62, Y + dy); g.stroke(); g.globalAlpha /= 0.8; } });
  if (u >= 0.9) drops(g, P, X - f * 6, q.y - 24, t - q.run * 0.9, 9, 130, q.s, f * 0.8, q.gy, 3.2);
}
/* 拔旗：抡一圈，两边都起浪；甲板散了 */
function sweepFx(g, q, k0, P, front) { const u = out(seg(q.t, 0, q.run)), k = seg(q.t, q.T - 0.24, q.T); for (const m of [-1, 1]) { for (let i = 0; i < 2; i++) { const s = 1.05 - 0.22 * i, X = q.x + m * lerp(10, q.R - 33 * s - 40 * i, u); if ((i === 0) !== front) continue; fade(g, (1 - k) * 0.96, () => { g.save(); g.translate(X, q.gy + 1 + 7 * k); g.scale(1, 0.35 + 0.65 * u - 0.35 * k); wave(g, P, 0, 0, s, 1, m); g.restore(); }); } if (front && u > 0.8) drops(g, P, q.x + m * (q.R - 16), q.gy - 20, q.t - q.run * 0.8, 5, 110, q.s + m, m * 0.6, q.gy); } }
/* 甲板散开、沉下去 */
function undeckFx(g, q, k, P) { fade(g, 1 - k, () => drawDeck(g, P, q.x, q.y, q.R, q.t, { k: 1, left: 0, ry: q.ry, foe: q.foe })); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.3, r = q.R * (0.3 + 0.6 * rnd(i, 3)); planks(g, P, q.x + cos(a) * r, q.y + sin(a) * r * q.ry, q.t, 1, 90, i, cos(a) * 0.4, q.y + 4, 0.9); } }
/* 插下去：溅一圈水 */
function plantFx(g, q, k, P) { ring(g, P.foam, q.x, q.y + 1, 46 * out3(k), 4 * (1 - k), 1 - k, 0.24); drops(g, P, q.x, q.y - 4, q.t, 12, 150, q.s, 0, q.y + 2, 3.2); planks(g, P, q.x, q.y - 6, q.t, 4, 110, q.s, 0, q.y + 2); }
/* 站出来：两边推出去的浪，浪尖到打得到的地方 */
function surgeFx(g, q, k0, P) { const u = out(seg(q.t, 0, q.run)), k = seg(q.t, q.T - 0.3, q.T); for (const m of [-1, 1]) { const s = 1.3, X = q.x + m * lerp(16, q.R - 33 * s, u); fade(g, 1 - k, () => { g.save(); g.translate(X, q.gy + 2 + 9 * k); g.scale(1, 0.4 + 0.6 * u - 0.4 * k); wave(g, P, 0, 0, s, 1, m); g.restore(); }); if (u > 0.7) drops(g, P, q.x + m * (q.R - 20), q.gy - 30, q.t - q.run * 0.7, 8, 150, q.s + m, m * 0.6, q.gy, 3.4); } }

/* ---------- 大船 ----------
   从身后破浪开出来，水线就是地面。画在所有人后面 */
function shipFx(g, q, P) {
  const t = q.t; if (t > q.T) return; const f = q.f, u = out3(seg(t, 0, 0.3)), end = smooth(seg(t, 0.66, q.T)), X = q.x + f * (lerp(-250, -34, u) + 26 * t), up = lerp(74, 4, out3(seg(t, 0, 0.24))) + 34 * end, a = seg(t, 0, 0.07) * (1 - end), gy = q.gy + 3, rock = -0.11 * (1 - u) + 0.022 * sin(t * 6), z = 0.98;
  glow(g, P.lamp[0], X, gy - 90, 170, 0.36 * a); g.save(); g.beginPath(); g.rect(X - 420, gy - 420, 840, 420); g.clip(); fade(g, a, () => { g.save(); g.translate(X, gy + up); g.rotate(rock * f); g.scale(f * z, z); g.drawImage(shipPic(P), -166, -208, 344, 226); g.restore(); }); g.restore();
  for (let i = 0; i < 8; i++) { const v = ((i / 8 + t * 0.5) % 1), x = X + f * lerp(150, -170, v), s = 0.72 + 0.34 * sin(PI * v) + 0.2 * (1 - u); wave(g, P, x, gy + 2 + 5 * end, s, a * sin(PI * v) * 1.6, f); } /* 船身底下一溜浪 */
  if (t > 0.1) drops(g, P, X + f * 124, gy - 26, t - 0.1, 14, 210, 3, f * 0.7, gy, 4.4);
}
/* ---------- 灯塔的光 ----------
   从斜后上方照下来，跟着人走；光柱越来越窄。脚边六盏灯一盏盏灭 */
function beamFx(g, x, y, f, an, left, P, a) {
  const flick = left < 0.17 ? 0.6 + 0.4 * sin(an * 34) : 1, w = 26 + 24 * left, ox = x - f * 128, oy = y - 330, sway = 5 * sin(an * 1.4); fade(g, a * flick, () => { g.save(); g.globalCompositeOperation = "lighter"; for (const [k, al] of [[1.12, 0.09], [1, 0.12], [0.78, 0.13], [0.5, 0.15]]) { const G = g.createLinearGradient(ox, oy, x, y); G.addColorStop(0, P.lamp[0] + "00"); G.addColorStop(0.35, P.lamp[0]); G.addColorStop(1, P.lamp[1]); g.globalAlpha = a * flick * al; g.fillStyle = G; g.beginPath(); g.moveTo(ox - 5, oy); g.lineTo(ox + 5, oy); g.lineTo(x + w * k + sway, y); g.ellipse(x + sway * 0.5, y, w * k, w * k * 0.24, 0, 0, PI); g.closePath(); g.fill(); } g.restore(); glow(g, P.lamp[1], x, y, 62, 0.75, 0.26); glow(g, P.lamp[0], x, y - 44, 54, 0.4); });
}
function lampsFx(g, x, y, an, left, P, front, a) { const lit = left * 6; for (let i = 0; i < 6; i++) { const b = i * TAU / 6 + 0.35, d = sin(b); if ((d > 0) !== front) continue; const X = x + cos(b) * 45, Y = y + 1 + d * 12, k = clamp(lit - i, 0, 1), on = k > 0; fade(g, a, () => { if (on) glow(g, P.lamp[0], X, Y - 8, 15, 0.5 + 0.5 * k); line(g, P.line, 0.1, "M0 0"); g.fillStyle = P.line; g.fillRect(X - 4.4, Y - 13.4, 8.8, 13.6); g.fillStyle = on ? P.lamp[k > 0.3 || sin(an * 30) > 0 ? 1 : 0] : P.iron[2]; g.fillRect(X - 2.9, Y - 10.6, 5.8, 8); if (on) { g.fillStyle = P.lamp[2]; g.fillRect(X - 1.2, Y - 9, 2.4, 5); } g.fillStyle = on ? P.lamp[0] : P.iron[0]; g.fillRect(X - 4, Y - 13, 8, 2.1); g.fillRect(X - 4, Y - 2.2, 8, 2); g.strokeStyle = on ? P.lamp[0] : P.iron[0]; g.lineWidth = 1.3; g.beginPath(); g.arc(X, Y - 13.4, 2.6, PI, 0); g.stroke(); }); } }

/* ---------- 小的 ---------- */
const splashPic = (P) => pic("splash" + P.id, 72, 72, 2.5, (g) => { g.translate(36, 36); const star = (r, m) => { g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9, b = a + PI / 9, R = r * (i % 2 ? 0.8 : 1); i ? g.quadraticCurveTo(cos(a - PI / 9) * r * m, sin(a - PI / 9) * r * m, cos(a) * R, sin(a) * R) : g.moveTo(R, 0); void b; } g.quadraticCurveTo(cos(-PI / 9) * r * m, sin(-PI / 9) * r * m, r, 0); g.closePath(); g.fill(); }; for (const [r, c, m] of [[33, P.line, 0.42], [30.6, P.sea[0], 0.4], [24, P.sea[1], 0.4], [16, P.foam, 0.46]]) { g.fillStyle = c; star(r, m); } });
function hitFx(g, q, k, P) { const b = q.big, s = 21 * b * (0.35 + 0.65 * out3(min(1, k * 4))), e = 1 - seg(k, 0.35, 0.85); fade(g, e, () => { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.drawImage(splashPic(P), -s, -s, s * 2, s * 2); g.restore(); }); if (!q.few) { ring(g, P.foam, q.x, q.y, 30 * b * out3(k), 2.6 * (1 - k), 1 - k); drops(g, P, q.x, q.y, q.t, b > 1.1 ? 9 : 6, 125 * b, q.s, q.dir, q.gy); if (b > 1.1) planks(g, P, q.x, q.y, q.t, 3, 120, q.s, q.dir, q.gy, 0.7); } }
/* 闪避：踩着木板滑过去，后头拖三道水 */
function dashFx(g, q, k, P) { const dx = q.cx - q.x0, dy = q.cy - q.y, l = Math.hypot(dx, dy); if (l < 8) return; const a = Math.atan2(dy, dx), e = q.end == null ? 1 : 1 - seg(q.t, q.end, q.end + 0.24); if (e <= 0) return; g.save(); g.translate(q.x0, q.y - 3); g.rotate(a); for (const [d, w, c, o] of [[0, 9, P.sea[0], 0.55], [-1, 5, P.sea[1], 0.8], [-3, 2.4, P.foam, 0.95], [-36, 2.2, P.foam, 0.6], [-62, 1.8, P.sea[1], 0.6]]) fade(g, o * e, () => { g.strokeStyle = c; g.lineWidth = w * e; g.beginPath(); const s = l * (d < -10 ? 0.35 : 0.06) + l * 0.5 * (1 - e); g.moveTo(s, d); for (let i = 1; i <= 6; i++) { const x = lerp(s, l, i / 6); g.lineTo(x, d + sin(x * 0.07 + q.t * 16) * 1.8); } g.stroke(); }); g.restore();
  if (q.end == null) { g.save(); g.translate(q.cx, q.cy + 1); g.rotate(abs(dx) > abs(dy) * 0.4 ? a : 0); g.scale(1.9, 1.15); g.drawImage(plankPic(P, 1), -13, -5, 26, 14); g.restore(); } drops(g, P, q.x0, q.y - 6, q.t, 7, 110, q.s, -Math.sign(dx) * 0.4, q.gy); if (q.end != null) drops(g, P, q.cx, q.cy - 5, q.t - q.end, 5, 90, q.s + 3, Math.sign(dx) * 0.6, q.gy); }
function stepFx(g, q, k, P) { ring(g, P.foam, q.x, q.y + 4, 30 * out3(k), 3.6 * (1 - k), 1 - k, 0.3); fade(g, 1 - seg(k, 0.5, 1), () => { for (const m of [-1, 1]) wave(g, P, q.x + m * (10 + 16 * out(k)), q.y + 10 + 8 * k, 0.56, 1, m); }); drops(g, P, q.x, q.y + 2, q.t, 8, 105, q.s, 0, q.gy); }
/* 下砸：船锚砸进地里，水往两边推，圈边就是打得到的地方 */
function slamFx(g, q, k, P, front) { const e = out3(min(1, q.t / 0.18)), r = q.R * e, a = 1 - seg(k, 0.5, 1), y = q.gy + 1; if (!front) { fade(g, 0.5 * a, () => { g.fillStyle = P.sea[0]; g.beginPath(); g.ellipse(q.x, y, r, r * 0.09, 0, 0, 7); g.fill(); }); ring(g, P.line, q.x, y, r, 5, 0.6 * a, 0.09); ring(g, P.foam, q.x, y, r, 3, a, 0.09); ring(g, P.sea[1], q.x, y, r * 0.7, 2, a, 0.09); fade(g, a, () => { const h = 1 - 0.18 * out(min(1, k * 3)); g.drawImage(anchorPic(P), q.x - 30, y - 58 * h, 60, 76 * 0.9); }); return; } for (const m of [-1, 1]) { fade(g, a, () => { wave(g, P, q.x + m * (r - 33 * 0.9), y + 5 * k, 0.9, 1, m); wave(g, P, q.x + m * r * 0.4, y + 3 * k, 0.6, 0.8, m); }); drops(g, P, q.x + m * 30, y - 6, q.t, 6, 170, q.s + m, m * 0.6, y); } planks(g, P, q.x, y - 6, q.t, 5, 150, q.s, 0, y); }
const landFx = (g, q, k, P) => { ring(g, P.foam, q.x, q.gy, 20 * out(k), 2.4 * (1 - k), 0.8 * (1 - k), 0.2); drops(g, P, q.x, q.gy - 2, q.t, 4, 70, q.s, 0, q.gy, 2.4); };
const chipFx = (g, q, k, P) => { drops(g, P, q.x, q.y, q.t, 7, 120, q.s, q.dir, q.gy); if (q.n) planks(g, P, q.x, q.y + 20, q.t, q.n, 130, q.s, q.dir, q.gy, 0.7); };
/* 刻痕掉了一道：帆上扯下来一条布 */
function ripFx(g, q, k, P) { const X = q.x - q.f * (30 + 34 * k), Y = q.y - 60 - 14 * sin(PI * k) + 40 * k * k; fade(g, 1 - k * k, () => { g.save(); g.translate(X, Y); g.rotate(-q.f * (0.4 + 2.4 * k)); g.scale(max(0.3, abs(cos(5 * k))), 1); const d = "M-13 -5L-6 -6.4L2 -4.8L12 -6L10 4L3 6L-5 4.4L-12 6Z"; line(g, P.line, 2.2, d); fill(g, P.sail[0], d); line(g, P.mark, 2.4, "M-1 -3L1 3.4"); g.restore(); }); }
/* 倒下：浪退了，一只小船漂在边上 */
function bedFx(g, q, P) { const e = q.end != null ? 1 - seg(q.t, q.end, q.end + 0.3) : 1; if (e <= 0) return; fade(g, e, () => { const k = smooth(seg(q.t, 0.15, 1)), y = q.gy + 1, x = q.x - q.f * 20; g.fillStyle = P.sea[0]; fade(g, 0.55 * k, () => { g.beginPath(); g.ellipse(x, y, 92 * k, 9 * k, 0, 0, 7); g.fill(); }); ring(g, P.foam, x, y, 92 * k, 2, 0.8 * k, 0.1); ring(g, P.sea[1], x, y, 64 * k + 5 * sin(q.t * 2), 1.4, 0.7 * k, 0.1); const u = out(seg(q.t, 0.5, 1.2)); if (u > 0) fade(g, u, () => { g.save(); g.translate(x + q.f * (74 + 26 * (1 - u)), y - 1 + sin(q.t * 2.2)); g.rotate(0.06 * sin(q.t * 1.8)); g.scale(-q.f * 0.24, 0.24); g.drawImage(shipPic(P), -166, -202, 344, 226); g.restore(); }); }); }
/* 大招好了：背后一个慢慢转的舵轮 */
const wheelPic = (P) => pic("wheel" + P.id, 116, 116, 2.4, (g) => { g.translate(58, 58); const ringW = (c, w, r) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }; for (const [c, w, d] of [[P.line, 7, 1], [P.wood[1], 4.2, 0]]) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; bar(g, c, w, [cos(a) * 8, sin(a) * 8], [cos(a) * (50 + d), sin(a) * (50 + d)]); } ringW(P.line, 9.4, 37); ringW(P.wood[0], 6.8, 37); ringW(P.wood[1], 1.8, 38.6); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; dot(g, P.lamp[0], cos(a) * 37, sin(a) * 37, 2); dot(g, P.line, cos(a) * 51, sin(a) * 51, 4.2); dot(g, P.bead, cos(a) * 51, sin(a) * 51, 3); } dot(g, P.line, 0, 0, 10.4); dot(g, P.wood[1], 0, 0, 8.6); dot(g, P.lamp[0], 0, 0, 4); });

const DRAW = { hit: hitFx, dash: dashFx, step: stepFx, land: landFx, cast: castFx, chip: chipFx, rip: ripFx, plant: plantFx, undeck: undeckFx, surge: surgeFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; warmShip(P); splashPic(P); wheelPic(P); }
/* 刀扫过的水（strikes.js 的 SURF 用） */
export const surfPal = (C) => palOf(C);
/* 打中了（fighter.js、game.js 叫） */
export function voyageHit(o, x, y, big = 1, dir = 0) { const a = o.voyagefx; if (!a || !o._voyage) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; const m = o.move; if (m === "l3" || m === "stand") big = max(big, 1.3); a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 18, gy: a.gy, t: 0, T: 0.46, big, dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 9, few: c > 4 }); if (c > 9) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).voyage(m === "l3" || m === "stand" || big > 1.1 ? "ram" : "hit"); }

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, floor 脚下地面多高, st() 返回 { n 几道, ultT 站出来还剩几秒, flag 旗 { x, y, t, back }, left 旗还剩几成, R 地盘多大, ry 地盘压扁多少, on 站在圈里, foe 对面的, barrier 护盾 } } */
function tick(o, R) {
  const P = palOf(o.C), s = R.st(); let a = o.voyagefx; const ua = o.ultAt != null ? o.anim - o.ultAt : 9, n5 = min(5, s.n);
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.voyagefx = { fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, y: o.y, gy: o.y, hp: o.hp, P, cuts: n5, sail: n5, ult: s.ultT, ult0: max(6, s.ultT), light: s.ultT > 0 ? 1 : 0, flag: null, s, ship: null, ua, ready: false, lit: 0, lost: 0, rail: s.barrier > 0 ? s.barrier : 0, boards: 0, railT: 0 }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; a.s = s; const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).voyage(k), f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, n: n5, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }; a.gy = gy;
  /* 刻痕：帆一格一格升、一格一格落 */
  const to = down ? 0 : n5; if (n5 > a.cuts && !down) say(n5 >= 5 ? "full" : "hoist" + n5); if (n5 < a.cuts && !down && a.ult <= 0) { add("rip", 0.55); say("drop"); } a.cuts = n5; if (a.sail !== to) { const d = to - a.sail, v = (d > 0 ? 8 : 10) * max(1, abs(d)) * dt; a.sail = abs(d) <= v ? to : a.sail + Math.sign(d) * v; }
  /* 旗：插下去、收回来 */
  const q = s.flag, out1 = q && !q.back; if (out1 && !a.flag) { a.flag = { side: Math.sign(q.x - o.x) || f, x: q.x, y: q.y, R: s.R, ry: s.ry, foe: s.foe }; add("plant", 0.7, { x: q.x, y: q.y }); say("plant"); } else if (!out1 && a.flag) { add("undeck", 0.42, a.flag); a.flag = null; say("pull"); } if (out1 && a.flag) { a.flag.x = q.x; a.flag.y = q.y; }
  /* 站出来 */
  if (ua < 0.5 && ua < a.ua - 0.2 && !down) { a.ship = { t: ua, T: 1.12, x: o.x, y: o.y, gy, f }; say("ship"); } a.ua = ua; if (a.ship && (a.ship.t += dt) > a.ship.T) a.ship = null; if (s.ultT > a.ult + 0.5) a.ult0 = s.ultT; if (!(s.ultT > 0) && a.ult > 0 && !down) say("dark"); a.ult = s.ultT; a.light += ((s.ultT > 0 && !down ? 1 : 0) - a.light) * (1 - Math.exp(-dt / 0.09)); if (a.light < 0.01) a.light = 0;
  /* 挨打 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.16; add("chip", 0.6, { y: o.y - 46, n: 0, dir: -f * 0.5 }); say("wet"); } a.hp = o.hp;
  /* 护盾：一圈船舷 */
  const bar1 = down ? 0 : s.barrier || 0; if (bar1 > 0 && (a.boards <= 0 || bar1 > a.rail)) { if (a.boards <= 0) a.railT = 0; a.rail = bar1; } const boards = bar1 > 0 ? max(0.4, 10 * bar1 / max(1, a.rail)) : 0; if (Math.ceil(boards) < Math.ceil(a.boards) && !down) { if (bar1 > 0 || a.lost > 0 || (q && out1 && s.left > 0.05)) { add("chip", 0.75, { y: o.y - 40, n: bar1 > 0 ? 2 : 7, dir: -f * 0.4 }); say(bar1 > 0 ? "crack" : "break"); } } a.boards = boards; a.railT += dt;
  /* 大招好了 */
  const ready = o.en >= 100 && !down && !(o.sealT > 0); if (ready && !a.ready) say("ready"); a.ready = ready; a.lit += ((ready ? 1 : 0) - a.lit) * (1 - Math.exp(-dt / 0.15));
  /* 出手 */
  const M = o.st === "attack" && !down ? o.M || (o.mv && o.move ? o.mv(o.move) : null) : null;
  if (M) { if (o.move !== a.mv || o.t < a.lt - 0.05) a.cast = null; a.mv = o.move; a.lt = o.t; const a0 = M.a0 ?? 0.08, a1 = M.a1 ?? 0.16; if (!a.cast && o.t >= a0 - 0.05 && o.t < a1 + 0.05) { const m = o.move, run = max(0.06, a1 - a0 + 0.03); if (m === "pull") { a.cast = add("sweep", run + 0.36, { R: M.rx || 132, run }); say("sweep"); } else if (m === "stand") a.cast = add("surge", run + 0.42, { R: M.rx || 150, run }); else a.cast = CAST[m] ? add("cast", a1 - a0 + (m === "l3" ? 0.36 : 0.3), { m, R: M.rx || 90, run, air: !o.ground }) : {}; } if (a.cast && a.cast.run && a.cast.t < a.cast.run) { a.cast.x = o.x; a.cast.y = o.y; a.cast.f = f; } } else { a.mv = null; a.lt = 0; }
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { x0: o.x, cx: o.x, cy: o.y }); say("dash"); } else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash.T = a.dash.t + 0.45; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.8, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, gy }; add("chip", 0.8, { y: o.y - 50, n: 5, dir: 0 }); say("out"); }
  }
  if (a.dash) { a.dash.cx = o.x; a.dash.cy = o.y; } if (a.bed) { a.bed.t += dt; if (down) { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.3) a.bed = null; }
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("step", 0.5); say("step"); } else if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") add("land", 0.35); a.jumps = j;
  a.ground = o.ground; a.y = o.y; if (a.fx.length > 40) a.fx.splice(0, a.fx.length - 40); a.st = o.st; return a;
}
const world = (g, cam, f) => { g.save(); g.lineCap = g.lineJoin = "round"; if (cam) g.translate(-cam, 0); f(); g.restore(); };
const each = (g, a, L) => { for (const k of L) for (const q of a.fx) if (q.k === k) DRAW[k](g, q, clamp(q.t / q.T, 0, 1), a.P); };

/* 怪和对手都没画的时候先画：大船、甲板、插着的桅杆 */
export function voyageBack(g, o, cam, R) {
  const a = tick(o, R), P = a.P, q = a.s.flag; if (!a.fx.length && !a.ship && !q) return;
  world(g, cam, () => { if (a.ship) shipFx(g, a.ship, P); each(g, a, ["undeck"]); for (const e of a.fx) if (e.k === "slam") slamFx(g, e, e.t / e.T, P, false);
    if (q && !q.back) { drawDeck(g, P, q.x, q.y, a.s.R, a.an, { k: out(clamp(q.t / 0.2, 0, 1)), left: a.s.left, foe: a.s.foe, ry: a.s.ry, on: a.s.on }); const e = out(clamp(q.t / 0.14, 0, 1)); g.save(); g.translate(q.x, q.y); g.rotate((1 - e) * -0.5 + sin(a.an * 2.2) * 0.012); const side = a.flag ? a.flag.side : 1; drawMast(g, P, [0, 3], [0, -98], { w: 4.2, side, an: a.an, run: 0.3, lit: 0.3 + 0.7 * max(a.light, a.lit * 0.8) }); drawSail(g, P, [0, -15], [0, -91], [0.999 * side, -0.05], 42, a.sail, { an: a.an, run: 0.3, lit: a.light * 0.6 }); g.fillStyle = P.wood[2]; g.beginPath(); g.ellipse(0, 1.6, 9, 3, 0, 0, 7); g.fill(); g.fillStyle = P.rope; g.fillRect(-3.4, -4, 6.8, 1.6); g.fillRect(-3.4, -7, 6.8, 1.6); g.restore(); } });
}
/* 人画之前 */
export function voyageUnder(g, o, cam) {
  const a = o.voyagefx; if (!a) return; const P = a.P, x = o.x, y = o.y, q = a.s.flag; world(g, cam, () => {
    if (a.bed) bedFx(g, a.bed, P); each(g, a, ["dash", "step", "land", "cast", "rip"]); for (const e of a.fx) if (e.k === "sweep") sweepFx(g, e, 0, P, false); if (o.hp <= 0) return;
    if (a.lit > 0.02 && a.light < 0.5) { const X = x - 3 * (o.face || 1), Y = y - 48, r = 50; glow(g, P.lamp[0], X, Y, 60, 0.6 * a.lit); fade(g, 0.8 * a.lit, () => { g.save(); g.translate(X, Y); g.rotate(a.an * 0.5); g.drawImage(wheelPic(P), -r, -r, r * 2, r * 2); g.restore(); }); }
    if (a.light > 0) { const left = clamp(a.s.ultT / a.ult0, 0, 1); beamFx(g, x, y, o.face || 1, a.an, left, P, a.light); lampsFx(g, x, y, a.an, left, P, false, a.light); }
    if (a.boards > 0) drawRail(g, P, x, y - 3, a.an, a.boards, false, out(clamp(a.railT / 0.18, 0, 1)));
    if (q && q.back) { const k = clamp(q.back.t / 0.2, 0, 1), e = smooth(k), X = q.back.x + (x - q.back.x) * e, Y = q.back.y - 40 + (y - 50 - q.back.y + 40) * e - sin(PI * k) * 26; g.save(); g.translate(X, Y); g.rotate(e * TAU * (x < q.back.x ? -1 : 1)); drawMast(g, P, [0, 46], [0, -46], { an: a.an, run: 1 }); drawSail(g, P, [0, 22], [0, -40], [-1, 0], 32, a.sail, { an: a.an, run: 1 }); g.restore(); } }); /* 桅杆转着飞回手里 */
}
/* 人画完以后 */
export function voyageOver(g, o, cam) { const a = o.voyagefx; if (!a) return; const P = a.P; world(g, cam, () => { if (o.hp > 0) { if (a.boards > 0) drawRail(g, P, o.x, o.y - 3, a.an, a.boards, true, out(clamp(a.railT / 0.18, 0, 1))); if (a.light > 0) lampsFx(g, o.x, o.y, a.an, clamp(a.s.ultT / a.ult0, 0, 1), P, true, a.light); } for (const q of a.fx) if (q.k === "slam") slamFx(g, q, q.t / q.T, P, true); else if (q.k === "sweep") sweepFx(g, q, 0, P, true); each(g, a, ["surge", "plant", "chip", "hit"]); }); }
