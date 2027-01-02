/* 皮肤「货郎」（洛因，2027-01-01）的整套特效和小动作。只管画，不改判定。人的样子在 peddler-luoyin.js，货箱、货、八哥、学堂在 peddler-wares.js，拿法在 holds.js 的 "luoyin-peddler"，秤杆带起来的光在 strikes.js 的 STEEL。
   想法：洛因的爹是跑买卖的。洛因被赶走以后，挑起爹的货担走街串巷，一边卖小玩意儿，一边攒钱办学堂。（这段是为皮肤编的，只写在皮肤介绍里，别写进角色故事、百科、忧灵。）
     货担：平时挑在肩上（carry 1）；一出手、闪避、挨打就甩到背上摞起来（carry 0），歇 0.7 秒再挑回去。扁担会颤（bend），两只箱子是两个摆（b1 前、b2 后）。十二个小抽屉 = 还剩几成货。
     八哥：平时踩在扁担后头；跑起来在后面追；收账时喊一嗓子；开课时蹲在黑板上，谁动手就叼粉笔头砸谁；倒下了守在旁边推他。只是画面，不参与判定。
     小动作：a.act（站着：摇拨浪鼓、掰手指算账、擦眼镜、八哥啄帽子、坐下教八哥认字）、walk / run（走、跑）。holds.js、peddler-luoyin.js、pdPose 都看它；只有站着、走、跑的时候才有，一出手、一挨打就没了。旁边 260 以内有对手就不坐下。
     普攻：弹出去的是竹蜻蜓、铃铛、陀螺（第三下，最重）。欠账：头上一张赊账条，划几个圈欠几枚。收账：条子撕下来，红绳把人往这边拽。
     大招：两只货箱飞到圈边上撑开，变成街边小学堂；地上的白粉圈就是打得到的圈，亮着的一段和棚沿的木牌都是还剩几秒。
     大招好了：脚下一圈粉笔圈在转，风车发亮，八哥叼起上课铃。下砸打一圈粉笔灰，圈多大就打多远。
   2027-01-02 升成限定，共用的账在 limited.js（a.L），东西的画法在 peddler-forms.js：
     形态：收账那一下换成账房先生（瓜皮帽、长衫、大算盘，1.9 秒以后换回来），开课那几秒是教书先生（方巾、月白长衫、戒尺）。
     第二套走路「推车」：两只箱子蹦到独轮车上，八哥站在车头当船长；跑起来一脚踩着踏板、一脚蹬地，滑着走。跟挑担轮着来，身边有人的时候只挑担。
     跳：单独的一套，两只手抓着大竹蜻蜓飞上去；第二跳桨叶多出一对，箱子里蹿出三只小竹蜻蜓。旧的跳跃、空翻、灰都不要。
     残血：草帽破洞、头发钻出来，箱子裂开拿麻绳捆着，镜片裂了、扁担缠布条，走路掉草秆。补回来就补块红布、钉块新木板。
     首领来了：八哥吓得钻进草帽里，只露两只眼睛。打光了：摇着拨浪鼓，箱子里一件件往外抛小玩意儿。
   对手是夜里的鬼市货郎：青灯笼、乌鸦（isFoe）。
   接法：pdBack（怪和对手后面：学堂）/ pdUnder（人后面）/ pdOver（人前面），看状态自己认；要叫一声的只有「打中」pdHit。地上的货、飞着的货、赊账条、粉笔头由 luoyin.js、game-heroes.js、game.js 看到 _pd 就叫这里的。
   东西记在 o.pdfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798872440";
import { newLife, life, swirl, dangle, tiptoe, startle } from "./limited.js?v=1798872440";
import { sheets, robeOf, warmForms, CART } from "./peddler-forms.js?v=1798872440";
import { palOf, pic, glow, fill, line, dot, seg as bar, drawWare, drawThrown, drawLaid, drawBird, drawSay, drawHat, drawBox, drawTab, drawDrawers, drawSchool, drawChalkHit, boardX, warmWares } from "./peddler-wares.js?v=1798872440";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, a, sy = 1) => fade(g, a, () => { if (w <= 0.1) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); });

/* ---------- 小东西 ---------- */
/* 一把彩纸片、木屑：飞开、翻着落下来 */
function bits(g, P, x, y, t, n, pow, s, dir, gy, z = 1, T0 = 0.55) { const C = [P.red[0], P.patch[1], P.patch[2], P.paper[0], P.coat[1]]; for (let i = 0; i < n; i++) { const T = T0 * (0.7 + 0.6 * rnd(i, s + 4)), k = t / T; if (k >= 1 || k < 0) continue; const vx = ((rnd(i, s + 9) - 0.5) * 2 + dir * 0.6) * pow, vy = -pow * (0.3 + 0.9 * rnd(i, s + 5)), X = x + vx * t * (1 - 0.3 * k), Y = min(gy - 1, y + vy * t + 300 * t * t), r = (2.4 + 2.2 * rnd(i, s + 1)) * z; fade(g, (1 - k) * 2.6, () => { g.save(); g.translate(X, Y); g.rotate(i + t * 9 * (i % 2 ? 1 : -1)); g.scale(1, max(0.3, abs(cos(t * 11 + i)))); g.fillStyle = P.line; g.fillRect(-r - 0.7, -r * 0.6 - 0.7, r * 2 + 1.4, r * 1.2 + 1.4); g.fillStyle = C[(i + s) % 5]; g.fillRect(-r, -r * 0.6, r * 2, r * 1.2); g.restore(); }); } }
/* 粉笔灰：一团团散开 */
function dust(g, P, x, y, t, n, r0, s, T = 0.45, col = null) { g.fillStyle = col || P.chalk; for (let i = 0; i < n; i++) { const k = t / (T * (0.7 + 0.5 * rnd(i, s))); if (k >= 1) continue; const a = rnd(i, s + 1) * TAU, d = r0 * (0.3 + 0.9 * rnd(i, s + 2)) * out(k); fade(g, 0.6 * (1 - k), () => { g.beginPath(); g.arc(x + cos(a) * d, y + sin(a) * d * 0.55 - 8 * k, (2.6 + 3.4 * rnd(i, s + 3)) * (0.6 + 0.8 * k), 0, TAU); g.fill(); }); } }
/* 打中：一颗手绘的星，铜边 */
const popPic = (P) => pic("pdpop" + P.id, 64, 64, 2.5, (g) => { g.translate(32, 32); const star = (r, m, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, R = (i % 2 ? r * m : r) * (i % 4 ? 0.84 : 1); g[i ? "lineTo" : "moveTo"](cos(a) * R, sin(a) * R); } g.closePath(); g.fill(); }; star(31, 0.5, P.line); star(27, 0.48, P.red[0]); star(21, 0.46, P.brass[0]); star(13, 0.5, P.glow[2]); });
const feather = (g, P, X, Y, a, s = 1) => { g.save(); g.translate(X, Y); g.rotate(a); g.scale(s, s); fill(g, P.line, "M-6 0Q0 -4 7 0Q0 4 -6 0Z"); fill(g, P.bird[1], "M-4.8 0Q0 -2.7 5.6 0Q0 2.7 -4.8 0Z"); line(g, P.bird[2], 0.8, "M-7 0L4 0"); g.restore(); };
const plume = (g, q, k, P) => { const X = q.x + 12 * sin(q.t * 5 + q.s) + (q.dir || 0) * 20 * k, Y = min(q.gy - 2, q.y - 10 * (1 - k) + 44 * k * k); fade(g, (1 - k) * 3, () => feather(g, P, X, Y, sin(q.t * 5 + q.s) * 0.8, 0.8)); };

/* ---------- 各种一闪 ---------- */
function hitFx(g, q, k, P) { const b = q.big, s = 17 * b * (0.45 + 0.55 * out3(min(1, k * 4))), e = 1 - seg(k, 0.3, 0.72); fade(g, e, () => { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.drawImage(popPic(P), -s, -s, s * 2, s * 2); g.restore(); }); if (!q.few) bits(g, P, q.x, q.y, q.t, b > 1.1 ? 11 : 6, 120 * b, q.s, q.dir * 0.7, q.gy, b); ring(g, P.glow[2], q.x, q.y, (10 + 22 * out(k)) * b, 2.4 * (1 - k), 0.9 * (1 - k)); }
/* 闪避：三道彩带，货箱的铃铛一路响 */
function dashFx(g, q, k, P) { const dx = q.cx - q.x0, dy = q.cy - q.y, l = Math.hypot(dx, dy); if (l < 8) return; const a = Math.atan2(dy, dx), e = q.end == null ? 1 : 1 - seg(q.t, q.end, q.end + 0.24); if (e > 0) { g.save(); g.translate(q.x0, q.y - 36); g.rotate(a); [[P.red[0], -15, 7], [P.patch[1], -2, 6], [P.coat[1], 11, 7]].forEach(([c, y, w], i) => fade(g, 0.85 * e, () => { const f = (x) => y + sin(x * 0.07 + q.t * 16 + i) * 3; g.beginPath(); for (let j = 0; j <= 8; j++) { const x = l * lerp(0.25 + 0.5 * (1 - e), 1, j / 8); g[j ? "lineTo" : "moveTo"](x, f(x) - w * 0.5 * e * (j / 8)); } for (let j = 8; j >= 0; j--) { const x = l * lerp(0.25 + 0.5 * (1 - e), 1, j / 8); g.lineTo(x, f(x) + w * 0.5 * e * (j / 8)); } g.closePath(); g.lineWidth = 1.8; g.strokeStyle = P.line; g.stroke(); g.fillStyle = c; g.fill(); })); g.restore(); } dust(g, P, q.x0, q.y - 4, q.t, 9, 26, q.s, 0.5, P.dust); }
/* 下砸：一圈粉笔灰，圈边就是打得到的地方；货箱里蹦出几样东西来 */
function slamFx(g, q, k, P, front) { const e = out3(min(1, q.t / 0.18)), r = q.R * e, a = 1 - seg(k, 0.5, 1), y = q.gy + 1; if (!front) { glow(g, P.glow[0], q.x, y, r * 1.05, 0.5 * a, 0.16); ring(g, P.line, q.x, y, r, 5.4, 0.6 * a, 0.09); ring(g, P.chalk, q.x, y, r, 3.2, a, 0.09); g.save(); g.setLineDash([7, 6]); ring(g, P.chalk, q.x, y, r * 0.66, 2, a * 0.9, 0.09); g.setLineDash([]); g.restore(); return; }
  for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { const u = min(1, q.t / (0.5 + 0.06 * i)), X = q.x + m * r * (0.3 + 0.24 * i) * (0.5 + 0.5 * u), Y = y - 8 - (46 - 8 * i) * sin(PI * u); fade(g, a, () => drawWare(g, P, (i + (m > 0 ? 1 : 0)) % 3, X, Y, { s: 0.72, rot: m * q.t * 9, an: q.t, spin: 20 })); } for (const m of [-1, 1]) dust(g, P, q.x + m * r * 0.55, y - 4, q.t, 9, 46, q.s + m, 0.6); bits(g, P, q.x, y - 8, q.t, 12, 190, q.s, 0, y, 1.1, 0.7); }
const landFx = (g, q, k, P) => { ring(g, P.dust, q.x, q.gy, 22 * out(k), 2.2 * (1 - k), 0.7 * (1 - k), 0.2); dust(g, P, q.x, q.gy - 2, q.t, 6, 22, q.s, 0.4, P.dust); };
const chipFx = (g, q, k, P) => bits(g, P, q.x, q.y, q.t, 7, 120, q.s, q.dir, q.gy);
/* 走路扬起来的一点土 */
const stepDust = (g, q, k, P) => dust(g, P, q.x - q.f * 6 * k, q.gy - 2, q.t, 3, 9, q.s, 0.42, P.dust);
/* 铃铛响一下：两道小弧 */
const dingFx = (g, q, k, P) => fade(g, 1 - k, () => { g.strokeStyle = P.brass[1]; g.lineWidth = 1.3; for (const m of [-1, 1]) for (let i = 0; i < 2; i++) { const r = 5 + i * 3.4 + 5 * k, a = m > 0 ? 0 : PI; g.beginPath(); g.arc(q.x, q.y, r, a - 0.5, a + 0.5); g.stroke(); } });
/* 收账：条子从头上撕下来，一根红绳绷直了往这边拽 */
function ripFx(g, q, k, P) { const hx = q.cx + q.f * 14, hy = q.cy - 48, e = 1 - seg(q.t, 0.22, 0.4), u = smooth(seg(q.t, 0.02, 0.3)); fade(g, e, () => { const w = sin(q.t * 60) * 2.4 * (1 - u); for (const [c, W] of [[P.line, 4.4], [P.red[0], 2.6], [P.red[1], 0.9]]) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + q.x) / 2, (hy + q.y) / 2 + 10 * (1 - seg(q.t, 0, 0.06)) + w, q.x, q.y); g.stroke(); } for (let i = 0; i < 2; i++) { g.strokeStyle = P.red[0]; g.lineWidth = 2.6; g.beginPath(); g.ellipse(q.x, q.y + 2 + i * 5, 15, 4, 0.1, 0, TAU); g.stroke(); } }); const X = lerp(q.x, hx, u), Y = lerp(q.ty, hy, u) - 20 * sin(PI * u); fade(g, 1 - seg(q.t, 0.26, 0.34), () => drawTab(g, P, X, Y + 6, q.n, q.t * 9)); bits(g, P, q.x, q.y - 20, q.t, 8, 130, q.s, Math.sign(hx - q.x) * 0.6, q.gy); }
/* 换形态：一圈布旋上去，账条（收账）、书页（开课）飞出来 */
const robeFx = (g, q, k, P) => { const W = robeOf(P, q.kind || q.was || 1); swirl(g, [P.line, q.kind ? W.coat[0] : P.coat[0], W.edge], q.cx, q.cy, k, q.t, q.kind === 2 ? 1 : -1); sheets(g, P, q.cx, q.cy - 46, q.t, q.kind ? 9 : 4, 130, q.s, q.gy, q.kind === 2 || (!q.kind && q.was === 2)); };
/* 第二跳：箱子里蹿出三只小竹蜻蜓，打着旋往上飘 */
const miniFx = (g, q, k, P) => { for (let i = 0; i < 3; i++) { const t = q.t - i * 0.05; if (t < 0) continue; const X = q.x + (i - 1) * (16 + 20 * k) + 7 * sin(t * 6 + i * 2), Y = q.y - 92 * out(min(1, t / 0.9)) + 16 * i * k; fade(g, (1 - k) * 2.4, () => { glow(g, P.glow[0], X, Y, 15, 0.5); drawWare(g, P, 0, X, Y, { s: 0.86, an: q.t + i, spin: 32 }); }); } };
/* 打光了：箱子里往外抛一件小玩意儿，翻着跟头又落回去 */
const tossFx = (g, q, k, P) => { const u = min(1, k * 1.12), X = q.x + q.dir * 20 * u, Y = q.y - 62 * sin(PI * u); fade(g, min(1, k * 9) * (1 - seg(k, 0.84, 1)), () => { glow(g, P.glow[0], X, Y, 20, 0.55); drawWare(g, P, q.s % 3, X, Y, { s: 0.94, rot: q.t * 7 * q.dir, an: q.t, spin: 18 }); }); };
/* 箱子破了，走路漏草秆 */
const strawFx = (g, q, k, P) => { for (let i = 0; i < 4; i++) { const T = 0.5 + 0.35 * rnd(i, q.s), t = q.t, u = t / T; if (u >= 1) continue; const X = q.x + (rnd(i, q.s + 1) - 0.5) * 20 - q.f * 26 * u, Y = min(q.gy - 1, q.y + 90 * t * t + 24 * t * rnd(i, q.s + 2)); fade(g, (1 - u) * 2.4, () => { g.save(); g.translate(X, Y); g.rotate(i * 1.7 + t * 7 * (i % 2 ? 1 : -1)); bar(g, P.line, 2.3, [-4, 0], [4, 0]); bar(g, P.straw[1], 1.2, [-4, 0], [4, 0]); g.restore(); }); } };
const DRAW = { hit: hitFx, dash: dashFx, robe: robeFx, mini: miniFx, toss: tossFx, straw: strawFx, land: landFx, chip: chipFx, plume, foot: stepDust, ding: dingFx, rip: ripFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; warmWares(P); popPic(P); warmForms(P); }
/* 打中了（fighter.js、game.js 叫） */
export function pdHit(o, x, y, big = 1, dir = 0) { const a = o.pdfx; if (!a || !o._pd) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; if (o.move === "l3") big = max(big, 1.25); a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 18, gy: a.gy, t: 0, T: 0.46, big, dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 9, few: c > 4 }); if (c > 9) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).peddle(big > 1.1 ? "bang" : "hit"); }

/* ---------- 站着的小动作 ----------
   一个一个轮着来，中间歇一下。hand 前手去哪（平时搭在扁担上），off 后手去哪，都是画面坐标；没写就不动。w 0~1 伸过去、收回来 */
const ACTS = {
  drum: { T: 2.3, off: [19, -57], lean: 1, head: -0.05, happy: true },
  count: { T: 2.7, hand: [22, -53], lean: 4, head: 0.1, look: 0.5 },
  wipe: { T: 3, hand: [18, -48], off: [14, -46], lean: 6, head: 0.14 },
  peck: { T: 2, lean: 0 },
  sit: { T: 6.6, hand: [20, -40], off: [17, -39], lean: 5, head: 0.02 }
};
const ORDER = ["drum", "count", "peck", "wipe", "sit"];
/* 石板上写的、八哥念成的。写的字都简单，老念错 */
const LESSON = [["人", "入！"], ["大", "太！"], ["日", "目！"], ["土", "士！"], ["木", "本！"]], FED = ["饿！", "虫！", "困！"];
/* 身体姿势：坐下、走、跑的步子。交给 rig.js 盖在原来的姿势上 */
export function pdPose(o) {
  const a = o.pdfx; if (!a || !o._pd) return null; const L = a.L, air = o.ground === false; if (air && (o.st === "jump" || L.upDash)) return { ...dangle(L, a.an * 16), lean: 3 * PI / 180 }; /* 抓着大竹蜻蜓吊着 */
  if (!["idle", "run"].includes(o.st) || air) return null; const head = -a.lean * 0.45 + a.headA; if (o.st === "idle" && L.touch > 0.01) return tiptoe(L, head); if (o.st === "idle" && L.jolt > 0.01) return startle(L, head);
  if (o.st === "idle") { const s = smooth(a.sit); if (s < 0.02) return { head }; const sw = a.sit > 0.95 ? 0.05 * sin(a.an * 3) : 0; return { head, fl1: lerp(D - 0.2, 0.5 + sw, s), fl2: lerp(D + 0.1, D - 0.02, s), bl1: lerp(D + 0.2, 0.74, s), bl2: lerp(D + 0.2, D + 0.34, s), y: lerp(1.6, 6.4, s) }; }
  const big = lerp(0.42, 0.8, a.run), kn = lerp(0.62, 1.3, a.run), leg = (p) => { const th = D - big * sin(p); return [th, th + lerp(0.1, 0.25, a.run) + kn * max(0, cos(p))]; }, [fl1, fl2] = leg(a.step), [bl1, bl2] = leg(a.step + PI), bob = lerp(2.2, 3, a.run);
  if (L.led > 0.5) { /* 推车：身子往前使劲；跑起来一脚踩踏板，一脚蹬地 */ const r = smooth(a.run), u = (a.step * 0.36 / TAU) % 1, k = u < 0.44 ? smooth(u / 0.44) : 1, back = u < 0.44 ? 0 : sin(PI * (u - 0.44) / 0.56), th = lerp(D - 0.62, D + 0.82, k) - 1.1 * smooth(seg(u, 0.72, 1)) * 1.3, mix = (p, q) => lerp(p, q, r); return { sx: 1, sy: 1, x: 5 * r, y: mix(2 - abs(cos(a.step)) * 1.8, -7.6 - 0.9 * abs(sin(a.step))), head: head + 0.03 * sin(a.step * 2), fl1: mix(fl1 + 0.12, D - 0.2), fl2: mix(fl2 + 0.12, D + 0.24), bl1: mix(bl1 + 0.12, th), bl2: mix(bl2 + 0.12, th + 0.22 + 0.7 * back) }; }
  return { sx: 1, sy: 1, fl1, fl2, bl1, bl2, y: 1 + 1 * (1 - a.run) - abs(cos(a.step)) * bob, head };
}

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, floor 脚下地面多高, st() 返回 { n 还剩几枚, max 一共几枚, owe 欠账的 [{ x, y, top 头顶, n }], klass 学堂, near 最近的对手多远, won 赢了 } } */
const mvNow = (o) => o.st === "run" && abs(o.vx || 0) > 12;
const BUSY = new Set(["attack", "skill", "dodge", "hurt", "stun", "plunge", "block", "feign", "aim", "ko", "dead", "chase"]);
function tick(o, R) {
  const P = palOf(o.C), s = R.st(); let a = o.pdfx; const n12 = clamp(Math.ceil(12 * s.n / max(1, s.max) - 0.001), 0, 12);
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.pdfx = { fx: [], n0: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, y: o.y, gy: o.y, hp: o.hp, P, s, n: n12, raw: s.n, pop: 0, popI: -1, carry: 1, busy: -9, pAng: 0, bend: 2.4, bv: 0, b1: 0, b2: 0, v1: 0, v2: 0, box: 1, sit: 0, act: null, acts: -1, at: o.anim + 0.9, worry: 0, shout: 0, aim: 0, joy: 0, face: 1, look: 0, hatY: 0, hv: 0, hatA: 0, hat: 1, specs: 1, gleam: 0, brim: 0, mv: 0, run: 1, step: 0, moving: 0, lit: 0, ready: false, mill: 0, lean: 0, headA: 0, wt: 0, wv: 0, vx: 0, f: o.face || 1, lost: 0, tx: -32, ty: -55, owe: [], tabs: new WeakMap(), lessons: 0, wait: 0, L: newLife(o), spin: 0, roll: 0, inHat: 0, key: "", tossT: 0, strawT: 0, bird: { on: true, beak: 0, tilt: 0, fl: 0, x: o.x, y: o.y - 60, face: 1, say: null, blink: false, fluff: 0, bow: 0, hold: null, pose: "perch", s: 0.86, dive: null } }; a.n = n12; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; a.s = s; (o.rig || (o.rig = {})).pd = a; /* holds.js 从这里看 */ const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).peddle(k), f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n0++ % 9, ...q }; a.fx.push(e); return e; }, to = (n, v, r) => { a[n] += (v - a[n]) * (1 - Math.exp(-dt / r)); if (abs(a[n] - v) < 0.002) a[n] = v; }, B = a.bird, talk = (text, T = 0.9, o2 = {}) => { B.say = { text, t: 0, T, ...o2 }; }; a.gy = gy; const fast = BUSY.has(o.st); if (fast) a.busy = a.an;
  const q = s.klass && s.klass.t < s.klass.T + 0.1 ? s.klass : null, M = o.st === "attack" && !down ? o.M || (o.mv && o.move ? o.mv(o.move) : null) : null;
  /* 限定的那些：残血、首领、两个形态、第二套走路、跳 */
  const L = a.L, hx0 = o.x + f * -5, ev = life(L, o, s, dt, { form: M && M.call ? 1 : 0, keep: 1.9, big: !!q, roam: a.carry > 0.9 && a.sit < 0.1 }), key = (L.big > 0.5 ? "b" : L.form) + (L.led > 0.5 ? (a.run > 0.5 && a.mv > 0.5 ? "r" : "w") : "");
  if (key !== a.key) { a.key = key; if (o.st === "run" || o.st === "idle") o.rig.hs = null; } /* 换拿法：叫 holds.js 从手停着的地方接过去 */
  if (ev.cut != null) { add("chip", 0.6, { y: o.y - 50, dir: -f * 0.4 }); add("straw", 0.9, { y: o.y - 78 }); a.hv += 110; say("crack"); talk(ev.cut ? "要散架啦！" : "哎哟！", 0.8, { red: true }); } if (ev.mend != null) { say("sew"); a.hv += 30; }
  if (ev.lord) { a.hv += 190; say("squawk"); talk("好大！", 0.6, { red: true }); add("plume", 0.9, { x: hx0, y: o.y - 84, dir: -f }); }
  if (ev.form != null) { add("robe", 0.46, { kind: ev.form, was: ev.was }); say("robe"); } if (ev.big) { add("robe", 0.5, { kind: ev.big > 0 ? 2 : 0, was: 2 }); if (ev.big < 0) say("robe"); }
  if (ev.pull) { if (ev.first) o.rig.sp = null; if (ev.pull > 0.9) { add("mini", 1, { x: o.x - f * 18, y: o.y - 50 }); add("straw", 0.8, { y: o.y - 40 }); } } if (L.touch === 1 || (ev.land && L.touch > 0.9)) { const h = o.rig.sp; if (h) { h.arm = 0.35; h.stow = [-4, -46]; h.behind = true; } }
  if (ev.led) { say(ev.led > 0 ? "cart" : "land"); } a.spin += dt * (lerp(30, 15, L.fall) * L.air + 34 * L.tug); a.roll += (o.vx || 0) * f * dt / CART.r; to("inHat", L.hide > 0.5 && B.hidden ? 1 : 0, 0.05);
  a.strawT -= dt; if (L.low > 1.4 && mvNow(o) && a.strawT <= 0) { a.strawT = 0.5; add("straw", 0.9, { x: o.x - f * 30, y: o.y - 26 }); }
  /* 抽屉：卖一件关一格，捡回来亮一格 */
  a.pop = max(0, a.pop - dt / 0.25); if (s.n !== a.raw) { a.pop = 1; a.popI = s.n < a.raw ? n12 : n12 - 1; if (s.n <= 0 && a.raw > 0 && !down) talk("卖光啦", 0.9); a.raw = s.n; } a.n = n12; to("worry", !down && s.n <= max(1, s.max * 0.17) ? 1 : 0, 0.15);
  /* 走、跑：推得轻、刚起步、倒着退都是走 */
  const v = max(abs(o.vx || 0), o.belt ? abs(o.vz || 0) : 0) /* 忍斗里还有前后走 */, mv = o.st === "run" && v > 12, back = mv && o.vx * f < 0; a.moving = mv ? a.moving + dt : 0; a.soft = L.soft; /* 太平的时候起步先走 1 秒（limited.js） */ const walk = mv && (back || v < 128 || a.moving < a.soft); if (mv) to("run", walk ? 0 : 1, 0.09); else if (o.st === "dodge") a.run = 1; else if (o.st !== "run" && o.st !== "jump") a.run = 0; to("mv", mv ? 1 : 0, 0.06); a.back = back;
  const rate = lerp(clamp(v * 0.11, 6.8, lerp(14, 21, L.rush)), 13, a.run), p0 = a.step; if (mv) a.step += rate * dt * (back ? -1 : 1); const foot = mv && Math.floor(p0 / PI) !== Math.floor(a.step / PI); if (foot && !down) { a.bv += walk ? 46 : 30; add("foot", 0.45, { x: o.x - f * 4 }); if (L.led > 0.5) { if ((a.foots = (a.foots || 0) + 1) % 2) say(a.run > 0.5 ? "wheel" : "squeak"); } else if (walk && a.moving > 0.4 && a.carry > 0.8) { a.foots = (a.foots || 0) + 1; say("bell"); if (a.foots % 2) add("ding", 0.35, { x: o.x + f * 40, y: o.y - 12 }); } }
  /* 货担：挑着、还是甩到背上 */
  const fight = fast || !!q || a.an - a.busy < 0.7; to("carry", fight ? 0 : 1, fight ? 0.032 : 0.13); a.box = q ? 0 : 1; a.pAng = 0.045 * sin(a.step) * a.mv * (1 - 0.4 * a.run) + 0.018 * sin(a.an * 1.7) - 0.05 * a.run;
  const ax = (o.vx || 0) * f - a.vx * (f === a.f ? 1 : -1); a.vx = (o.vx || 0) * f; if (f !== a.f) { a.b1 = -a.b1; a.b2 = -a.b2; a.wt = -a.wt; a.f = f; } const air = o.ground === false, vy = air ? clamp((o.vy || 0) / 620, -1, 1) : 0, drag = clamp(a.vx / 260, -1, 1) * 0.55;
  a.bv += ((2.4 - 5 * max(0, vy) + 2 * max(0, -vy) - a.bend) * 260 - a.bv * 10) * dt; a.bend = clamp(a.bend + a.bv * dt, -5, 8); for (const [n, m, ph] of [["b1", "v1", 0], ["b2", "v2", 1.2]]) { const goal = drag + (mv ? 0.13 * sin(a.step + ph) : 0.02 * sin(a.an * 1.9 + ph)); a[m] += ((goal - a[n]) * 120 - a[m] * 8 + clamp(ax * 0.12, -40, 40)) * dt; a[n] = clamp(a[n] + a[m] * dt, -1.1, 1.1); if (!Number.isFinite(a[n])) a[n] = a[m] = 0; }
  a.wv += ((drag * 0.8 - a.wt) * 110 - a.wv * 7 + clamp(ax * 0.15, -50, 50)) * dt; a.wt = clamp(a.wt + a.wv * dt, -1.3, 1.3); a.mill += dt * (0.5 + 2.2 * min(1, v / 220) + (a.lit > 0.3 ? 1.6 : 0) + (o.st === "dodge" ? 3 : 0)); /* 风车 */
  /* 站着的小动作：站稳了才开始；刚打完、开着课的时候顾不上 */
  const calm = o.st === "idle" && !air && a.carry > 0.94 && !q && !down; a.still = calm ? (a.still || 0) + dt : 0; if (!calm) { if (a.act && (o.st !== "idle" || a.carry < 0.9)) a.act = null; a.at = a.an + 0.9; } if (a.act && a.act.id === "sit" && s.near < 220) a.act.end = true;
  if (s.won && o.st === "idle" && !down && !(a.act && a.act.id === "won")) { a.act = { id: "won", t: 0, w: 0 }; say("joy"); talk("谢谢惠顾！", 2.2); } else if (!a.act && calm && a.an >= a.at) { let i = (a.acts + 1) % ORDER.length; if (ORDER[i] === "sit" && s.near < 260) i = 0; a.acts = i; a.act = { id: ORDER[i], t: 0, w: 0 }; }
  const c = a.act, d = c && (c.id === "won" ? { T: 99, off: [17, -63], lean: -3, head: -0.1, happy: true } : ACTS[c.id]); let sitting = 0, hx = 0; if (c) { const t0 = c.t; c.t += dt; const at = (x) => t0 < x && c.t >= x, goal = c.end || c.t > d.T - 0.28 ? 0 : 1; c.w = clamp(c.w + (goal ? dt : -dt) / 0.28, 0, 1); c.hand = d.hand || null; c.off = d.off || null; c.lean = d.lean || 0;
    if (c.id === "drum") { if (at(0.45) || at(1.3)) say("drum"); if (at(1.1)) talk("小玩意儿！", 1); }
    else if (c.id === "won") { if (c.t % 0.9 < dt) say("drum"); a.tossT -= dt; if (a.tossT <= 0) { a.tossT = 0.42; const m = a.n0 % 2 ? 1 : -1; add("toss", 1.05, { x: o.x + f * m * 31, y: o.y - 46, dir: -m * f * 0.8 }); } }
    else if (c.id === "wipe") { c.off0 = c.t > 0.35 && c.t < d.T - 0.62; if (c.t > d.T - 0.62) { c.hand = [14, -60]; if (at(d.T - 0.5)) { a.gleam = 1; say("gleam"); } } else if (c.t < 0.35) c.hand = [14, -60]; }
    else if (c.id === "peck") { for (const x of [0.5, 0.72, 1.36]) if (at(x)) { B.bowT = 0.16; say("peck"); a.hv += 34; a.hatA += 0.08; } hx = c.t > 0.86 && c.t < 1.3 ? -1 : 0; if (at(1.5)) talk("嘿嘿", 0.5); }
    else if (c.id === "sit") { sitting = goal; if (!c.word) { const L = LESSON[a.lessons++ % LESSON.length]; c.word = L[0]; c.wrong = L[1]; c.last = FED[a.lessons % 3]; } c.pa = -0.9 + 0.12 * sin(c.t * 5); if (at(0.95)) say("tap"); if (at(1.5)) { talk(c.wrong, 1, { red: true }); say("squawk"); } const k = seg(c.t, 2.5, 2.66) * (1 - seg(c.t, 2.78, 3)) + seg(c.t, 5, 5.14) * (1 - seg(c.t, 5.24, 5.5)); c.hand = [17 + 7 * k, -40 - 12 * k]; c.pa = lerp(c.pa, 0.5, k); if (at(2.7) || at(5.18)) { B.fluffT = 0.5; say("tap"); add("plume", 0.9, { x: o.x + f * 32, y: o.y - 44, dir: f }); } if (at(3.3)) say("tap"); if (at(3.9)) { talk(c.last, 1, { red: true }); say("squawk"); } }
    if (!goal && c.w <= 0) { a.act = null; a.at = a.an + 0.9 + 0.6 * rnd(a.n0++, 4); } }
  to("sit", sitting, sitting ? 0.09 : o.st === "idle" ? 0.08 : 0.02); a.specs = c && c.id === "wipe" && c.off0 ? 0 : 1; a.gleam = max(0, a.gleam - dt / 0.45);
  /* 头、表情 */
  const w = c ? smooth(c.w) : 0, pk = o.st === "idle" && !fight ? [0.5, 0, -0.5, 0.2, 0][Math.floor(a.an / 1.3) % 5] : 0; to("look", c && d.look ? d.look * w : pk, 0.06); to("face", hx || 1, 0.045); to("headA", o.st === "idle" ? w * (c ? d.head || 0 : 0) : 0.05 * (1 - a.run), 0.08); a.joy = c && (d.happy || (c.id === "sit" && (c.t > 4 || c.t < 1.4))) ? w : 0; to("aim", M && !M.call ? 1 : 0, M ? 0.03 : 0.14); to("shout", M && M.call && o.t > 0.1 ? 1 : 0, 0.05);
  /* 草帽：往下掉的时候飘起来，挨打蹦一下。跑、闪避、往下掉的时候一只手按着 */
  a.hv += ((5.5 * max(0, vy) - a.hatY) * 190 - a.hv * 13) * dt; a.hatY = clamp(a.hatY + a.hv * dt, -0.6, 11); to("hatA", -0.05 * a.hatY * 0.4 + (mv ? 0.03 * sin(a.step * 2) : 0), 0.1); to("brim", (mv && !walk) || o.st === "dodge" || (o.st === "jump" && vy > 0.1) ? 1 : 0, 0.05);
  /* 收账：八哥喊一嗓子，条子撕下来 */
  if (M && M.call) { if (!a.called && o.t >= (M.a0 ?? 0.15) - 0.01) { a.called = true; talk("收账！", 0.75, { red: true }); say("squawk"); for (const z of a.owe) add("rip", 0.55, { x: z.x, y: z.y - 44, ty: z.top, n: z.n, cx: o.x, cy: o.y }); } } else a.called = false; for (const e of a.fx) if (e.k === "rip") { e.cx = o.x; e.cy = o.y; } a.owe = (s.owe || []).filter((z) => z.n > 0).map((z) => ({ x: z.x, y: z.y, top: z.top, n: z.n }));
  /* 开课 */
  if (q && !a.klassT) { say("school"); talk("上课！", 1); B.dive = null; B.seen = 0; } a.klassT = q ? q.t : 0; if (q) { const L = q.chalk.filter((z) => z.t < 0.06); if (L.length && !(B.dive && B.dive.t < 0.12)) { const z = L[L.length - 1]; B.dive = { t: 0, x: z.x, y: z.y, x0: B.x, y0: B.y }; } const r0 = Math.ceil(q.T - q.t + dt), r1 = Math.ceil(q.T - q.t); if (r1 < r0 && r1 > 0 && q.t > 0.5) say("flip"); }
  /* 挨打 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5 && !a.lost && !down) { a.lost = 0.16; add("chip", 0.6, { y: o.y - 46, dir: -f * 0.5 }); add("plume", 0.9, { x: o.x - f * 24, y: o.y - 62, dir: -f }); a.hv += 120; B.fluffT = 0.35; say("ouch"); } a.hp = o.hp;
  /* 大招好了 */
  const ready = o.en >= 100 && !down && !(o.sealT > 0); if (ready && !a.ready) { say("ready"); talk("该上课了", 1); } a.ready = ready; a.lit += ((ready && !q ? 1 : 0) - a.lit) * (1 - Math.exp(-dt / 0.15));
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1.2, { x0: o.x, cx: o.x, cy: o.y }); say("dash"); } else if (a.st === "dodge" && a.dash) { a.dash.end = a.dash.t; a.dash.T = a.dash.t + 0.45; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.85, { R: R.slam || 120 }); say("slam"); a.bv += 90; }
    if (o.st === "feign" || (down && a.st !== "ko" && a.st !== "dead")) { a.bed = { t: 0, f, x: o.x, gy }; add("chip", 0.8, { y: o.y - 50, dir: 0 }); add("plume", 1, { y: o.y - 60, dir: f }); say("out"); }
  }
  for (const e of a.fx) if (e.k === "robe") { e.cx = o.x; e.cy = o.y; } if (a.dash) { a.dash.cx = o.x; a.dash.cy = o.y; } if (a.bed) { a.bed.t += dt; if (down || o.st === "feign") { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.3) a.bed = null; }
  const j = o.jumps | 0; if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge") { add("straw", 0.6, { y: o.y - 18 }); a.bv += 70; say("land"); } a.jumps = j; a.ground = o.ground; a.y = o.y;
  flock(o, a, B, { f, down: down || o.st === "feign", q, dt, gy, mv: mv && !walk && L.led < 0.5, sit: a.sit > 0.25 && c && c.id === "sit", air, vy, hide: L.hide > 0.5 && !q && !L.form && !down });
  if (mv && !walk && a.carry > 0.8 && !B.on && !B.hidden) { a.wait += dt; if (a.wait > 1.4) { a.wait = -7; talk("等等我！", 0.9); } } else if (a.wait > 0) a.wait = 0;
  if (a.fx.length > 40) a.fx.splice(0, a.fx.length - 40); a.st = o.st; return a;
}
/* 八哥往哪飞。on = 踩在扁担上（跟着扁担一起画），不然就是自己在飞、站在别的地方 */
function flock(o, a, B, { f, down, q, dt, gy, mv, sit, air, vy, hide }) {
  const an = a.an, tip = [o.x + f * a.tx, o.y + a.ty]; if (B.say) { B.say.t += dt; if (B.say.t > B.say.T) B.say = null; } B.beak = B.say && B.say.t < 0.5 ? abs(sin(B.say.t * 17)) : 0; B.bowT = max(0, (B.bowT || 0) - dt); B.fluffT = max(0, (B.fluffT || 0) - dt); B.fluff += ((B.fluffT > 0 ? 1 : 0) - B.fluff) * min(1, dt * 24); B.fl += dt * (B.dive ? 34 : 24); B.blink = (an + 1.3) % 3.1 < 0.1; B.lean = 0; B.look = 0; B.hold = null; B.pose = "perch"; B.face = 1;
  const nod = B.bowT > 0 ? sin((1 - B.bowT / 0.16) * PI) : 0; B.bow = nod; B.tilt = [0, 0.24, 0.24, -0.18, 0, 0.1][Math.floor(an * 1.4) % 6];
  if (hide) { /* 首领来了：一头扎进草帽里 */ const X = o.x - f * 3, Y = o.y - 84; if (!B.hidden) { B.on = false; const k = 1 - Math.exp(-dt * 13); B.x += (X - B.x) * k; B.y += (Y - B.y) * k; B.pose = "fly"; B.face = Math.sign(X - B.x) || f; if (Math.hypot(X - B.x, Y - B.y) < 7) { B.hidden = true; a.hv += 70; } } else { B.x = X; B.y = Y; } return; } if (B.hidden) { B.hidden = false; B.on = false; }
  let mode = down ? "mourn" : q ? "class" : sit ? "box" : o.st === "dodge" || (mv && a.run > 0.5) ? "chase" : "perch"; if (Math.hypot(B.x - o.x, B.y - o.y) > 520) { B.x = tip[0]; B.y = tip[1]; B.on = true; }
  if (mode === "perch") { if (a.lit > 0.5) { B.hold = "bell"; B.tilt = 0.14 * sin(an * 11) * (an % 1.5 < 0.5 ? 1 : 0); } if (B.on) { B.x = tip[0]; B.y = tip[1]; if (air && vy > 0.25) { B.pose = "fly"; } return; } } else B.on = false;
  let T = tip, r = 11; if (mode === "chase") { T = [o.x - f * (38 + 5 * sin(an * 3)), o.y - 76 + 6 * sin(an * 6)]; r = o.st === "dodge" ? 8 : 15; } else if (mode === "box") T = [o.x + f * 33, o.y - 25.4]; else if (mode === "class") T = [q.x + boardX(q.R) + 36, q.y - 125]; else if (mode === "mourn") T = [o.x + f * 4, gy - 15];
  if (mode === "class" && B.dive) { const z = B.dive; z.t += dt; const u = z.t < 0.1 ? out(z.t / 0.1) : 1 - smooth(seg(z.t, 0.14, 0.42)), side = Math.sign(z.x - z.x0) || 1, X = z.x - side * 20, Y = z.y - 8; B.x = lerp(T[0], X, u); B.y = lerp(T[1], Y, u) - 12 * sin(PI * seg(z.t, 0.14, 0.42)); B.pose = "fly"; B.face = z.t < 0.14 ? side : -side; B.hold = z.t < 0.08 ? "chalk" : null; if (z.t > 0.42) B.dive = null; return; }
  const k = 1 - Math.exp(-dt * r), dx = T[0] - B.x, dy = T[1] - B.y, l = Math.hypot(dx, dy); B.x += dx * k; B.y += dy * k; const there = l < (mode === "perch" ? 5 : 2.4);
  if (mode === "perch" && there && !air) { B.on = true; return; } if (!there || mode === "chase" || (mode === "perch" && air)) { B.pose = "fly"; B.face = mode === "chase" ? f : abs(dx) > 3 ? Math.sign(dx) : B.face * f || f; B.lean = clamp(dy * 0.004, -0.3, 0.3) * 1; if (mode === "chase" && Math.floor(an * 2.2) % 3 === 0) B.beak = max(B.beak, 0.6); return; }
  if (mode === "box") { B.face = -f; if (B.fluff > 0.4) { B.tilt = 0.5; B.blink = true; } } else if (mode === "class") { B.face = Math.floor(an * 0.9) % 2 ? 1 : -1; B.hold = "chalk"; } else if (mode === "mourn") { B.face = -f; const u = (an * 0.62) % 1; B.bow = u < 0.16 ? sin(u / 0.16 * PI) : u > 0.24 && u < 0.4 ? sin((u - 0.24) / 0.16 * PI) : 0; B.x += -f * 4 * B.bow * 0; B.tilt = u > 0.6 ? 0.3 : 0; }
}
const world = (g, cam, f) => { g.save(); g.lineCap = g.lineJoin = "round"; if (cam) g.translate(-cam, 0); f(); g.restore(); };
const each = (g, a, L) => { for (const k of L) for (const q of a.fx) if (q.k === k) DRAW[k](g, q, clamp(q.t / q.T, 0, 1), a.P); };
/* 倒下：扁担、货箱歪在一边，草帽掉在地上 */
function bedFx(g, q, P, a) { const e = q.end != null ? 1 - seg(q.t, q.end, q.end + 0.25) : 1; if (e <= 0) return; const k = out(seg(q.t, 0, 0.45)), y = q.gy + 1, f = q.f, hop = (x, h) => h * sin(PI * seg(q.t, x, x + 0.4)); fade(g, e, () => { g.save(); g.translate(q.x, y); g.scale(f, 1); const r = lerp(-0.6, -0.04, k); g.save(); g.translate(40, -4 - 20 * (1 - k)); g.rotate(r); for (const [c, w] of [[P.line, 5.2], [P.pole[0], 3.5], [P.pole[1], 1]]) bar(g, c, w, [-30, 0], [32, -2]); g.restore();
  drawBox(g, P, lerp(20, 54, k), -22 - 24 * (1 - k) - hop(0.25, 7), { ang: lerp(0, 0.1, k), n: min(6, a.n), front: true, an: a.mill, bell: 0 }); drawBox(g, P, lerp(-10, 83, k), -16 - 30 * (1 - k) - hop(0.3, 9), { ang: lerp(0, 1.42, k), n: max(0, a.n - 6), an: a.mill, bell: null, deco: false }); drawHat(g, P, lerp(-8, -66, k), lerp(-70, -4.4, seg(q.t, 0, 0.6) ** 2) - hop(0.55, 5), { ang: lerp(-0.4, 0.06, k) + 0.6 * sin(PI * k), s: 0.92 }); g.restore(); }); }

/* 怪和对手都没画的时候先画：学堂 */
export function pdBack(g, o, cam, R) { const a = tick(o, R), P = a.P, q = a.s.klass; if (!a.fx.length && !q) return; world(g, cam, () => { if (q) drawSchool(g, P, q, a.an, { belt: !!o.belt, n: a.s.n, full: a.s.max, from: [o.x, o.y] }); for (const e of a.fx) if (e.k === "slam") slamFx(g, e, e.t / e.T, P, false); }); }
/* 人画之前 */
export function pdUnder(g, o, cam) {
  const a = o.pdfx; if (!a) return; const P = a.P; world(g, cam, () => { if (a.bed) bedFx(g, a.bed, P, a); each(g, a, ["dash", "land", "foot"]); if (o.hp <= 0) return;
    if (a.lit > 0.02) { const y = o.y + 2; glow(g, P.glow[0], o.x, o.y - 40, 66, 0.3 * a.lit); g.save(); g.translate(o.x, y); g.scale(1, 0.24); g.rotate(a.an * 0.9); fade(g, a.lit, () => { g.setLineDash([9, 7]); for (const [c, w] of [[P.line, 6.4], [P.chalk, 3.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke(); } g.setLineDash([]); }); g.restore(); } });
}
/* 人画完以后 */
export function pdOver(g, o, cam) { const a = o.pdfx; if (!a) return; const P = a.P, B = a.bird; world(g, cam, () => { for (const q of a.fx) if (q.k === "slam") slamFx(g, q, q.t / q.T, P, true); each(g, a, ["robe", "mini", "toss", "straw", "rip", "ding", "plume", "chip", "hit"]); if (!B.on && !B.hidden) drawBird(g, P, B.x, B.y, B); if (B.say) { const k = min(1, B.say.t / 0.1) * (1 - seg(B.say.t, B.say.T - 0.1, B.say.T)), f = o.face || 1, m = B.on ? f : B.face; drawSay(g, P, B.x + (B.on || a.sit > 0.3 ? -m * (a.carry < 0.5 ? 31 : 17) : m * 12), B.y - 19, B.say.text, k * (1 + 0.16 * sin(PI * min(1, B.say.t / 0.2))), { f: B.on || a.sit > 0.3 ? -m : m, red: B.say.red }); } }); }

/* ---------- 给 luoyin.js、game-heroes.js、game.js 用的 ---------- */
export const warePal = (C) => palOf(C);
/* 第几下弹的是什么：第三下陀螺，第二下铃铛，别的竹蜻蜓 */
export const kindOf = (move) => (move === "l3" ? 2 : move === "l2" ? 1 : 0);
const kindIn = (c, i) => c.kind ?? i % 3;
/* 地上的货 */
export function laid(g, P, land, an, rich = null) { land.forEach((c, i) => drawLaid(g, P, kindIn(c, i), c, an, i, rich ? rich(c) : false)); }
/* 收账往回飞的 */
export function homing(g, P, back, an, cam = 0) { back.forEach((c, i) => { if (c.t >= 0) drawThrown(g, P, kindIn(c, i), c.x - cam, c.y, c.dx || 0, c.dy || 0, an + i, { back: true, big: !!c.rich }); }); }
/* 普攻飞着的 */
export const thrown = (g, P, w, an) => drawThrown(g, P, w.kind ?? (w.heavy ? 2 : 0), w.x, w.y, w.dx, w.dy || 0, an, { big: w.kind === 2 || !!w.heavy });
/* 头上的赊账条。T 是谁（记着什么时候挂上的） */
export function tab(g, o, T, x, y, n) { const a = o.pdfx; if (!a) return; let m = a.tabs.get(T); if (!m) a.tabs.set(T, (m = { n: 0, at: 0 })); if (n !== m.n) { if (n > m.n) m.at = a.an; m.n = n; } if (n > 0) drawTab(g, a.P, x, y, n, a.an, a.an - m.at); }
/* 粉笔头：从八哥那儿飞过去 */
export function chalks(g, o, q, cam = 0) { const P = palOf(o.C); for (const c of q.chalk) drawChalkHit(g, P, q.x + boardX(q.R) + 46 - cam, q.y - 138, c, cam); }
export const drawers = (g, o, x, y, n, m, at, gap, r) => drawDrawers(g, palOf(o.C), x, y, n, m, at, gap, r);
/* strikes.js 的 STEEL 用 */
export const steelPal = (C) => palOf(C);
void dot; void line;
