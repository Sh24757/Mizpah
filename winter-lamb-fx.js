/* 普利斯的元旦皮肤「暖绒」（2026-12-28，羊年第一款）的整套特效。只管画，不改判定。衣服在 winter-lamb.js，小羊、毛线、织物怎么画在 winter-flock.js。
     平时手里的红毛线连着一个毛线球，滚在脚后面；大招攒满，毛线球醒过来，变成一只小绵羊跟着跑。
     闪避：团成一个羊毛球滚过去。二段跳：踩着一只小绵羊的背弹起来。
     普攻：大毛衣针拖一根红毛线，扎中的地方炸开一团羊毛；第三下一路织过去。
     缝补（重击）：攒着的补丁是一块块织出来的方片，一块接一块贴到身上，毛线绕着人转上去。
     百衲衣（大招）：一群小绵羊蹦出来，扯着毛线织出一条大毯子，往身上一裹；护盾是一圈针脚，盾少一截就散几针；三只小羊绕着人蹦。
   接法：怪和对手画之前叫 lambBack，他画之前叫 lambUnder，画完叫 lambOver；闪避时整个人换成羊毛球（winter-lamb.js 的 whole），lambPose 把姿势摆正。
   都是看他的状态自己认出来的，录像、联机也就自动有；要叫一声的只有「打中」lambHit 和「缝补」lambMend。东西记在 o.lamb 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   R = { floor(x, y) 那里往下最近的地面, st() 现在的 [补丁几块, 百衲衣还剩几秒, 盾还剩几成], who() 衣服穿在谁身上 } */
import { sfx } from "./sfx.js?v=1798648876";
import { WL, rnd, dots, dot, tufts, twist, wave, curlYarn, vee, blanketPic, BLANKET, swatch, yarnBall, lamb, bell, warmUp } from "./winter-flock.js?v=1798648876";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), ex = (dt, t) => 1 - Math.exp(-dt / t);
const BR = 9, FAR = 40; /* 毛线球多大、平时离他多远 */
const add = (a, k, T, q) => a.fx.push({ k, T, t: 0, s: a.n++ % 9, ...q });
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);

/* ---------- 每帧看一眼他在干什么 ---------- */
const fresh = (o) => ({ an: o.anim, x: o.x, y: o.y, vx: 0, st: o.st, ult: o.ultAt, jumps: o.jumps | 0, ground: o.ground, hp: o.hp, n: 0, n0: 0, roll: 0, fx: [], robe: 0, k: 1, wear: 0, awake: 0, trail: [], b: { x: o.x - (o.face || 1) * FAR, y: o.y, vx: 0, vy: 0, a: 0, side: -(o.face || 1), f: o.face || 1, go: 0 } });
function tick(o, R) {
  let a = o.lamb; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.lamb = fresh(o); warmUp(); } /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a;
  const mx = o.x - a.x, my = o.y - a.y, jump = Math.hypot(mx, my) > 150, dir = o.face || 1; a.x = o.x; a.y = o.y; if (jump) a.vx = 0; else a.vx += (mx / dt - a.vx) * ex(dt, 0.045);
  for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T); for (const q of a.trail) q.t += dt; a.trail = a.trail.filter((q) => q.t < 0.3);
  const down = o.st === "ko" || o.st === "dead" || o.hp <= 0, [n, robe, k] = R.st();
  /* 羊毛球：滚了多远就转多少，往上往下闪也转 */
  if (o.st === "dodge") { const go = abs(a.vx) > 60 ? sign(a.vx) : dir; a.roll += go * max(abs(mx), abs(my) * 0.8, jump ? 0 : 200 * dt) / 21; a.trail.push({ x: o.x, y: o.y - 22, t: 0 }); }
  /* 毛线球（大招攒满是小羊）跟着走：停下来自己滚回脚后面 */
  const b = a.b, run = abs(a.vx), way = sign(a.vx) || dir; if (run > 60) { b.go = (b.go * way > 0 ? b.go : 0) + way * dt; if (abs(b.go) > 0.12) b.side = -way; } else { b.go = 0; if (o.st === "attack" && b.side === dir) b.side = -dir; }
  let tx = o.x + b.side * FAR; if (abs(R.floor(tx, o.y) - o.y) > 26 && o.ground) tx = o.x + b.side * 14; const bx = b.x, far = abs(b.x - o.x) > 240 || abs(b.y - o.y) > 260 || jump;
  if (far) { b.x = tx; b.y = o.y; b.vx = b.vy = 0; } else { b.vx += (clamp(a.vx * 0.9 + (tx - b.x) * 7, -640, 640) - b.vx) * ex(dt, 0.08); if (abs(tx - b.x) < 4 && run < 20) b.vx *= 1 - ex(dt, 0.05); b.x += b.vx * dt; }
  const fl = R.floor(b.x, min(b.y, o.y) - 4), up = !o.ground && b.y > o.y + 34; if (up && b.y >= fl - 1) b.vy = -min(560, 240 + abs(o.y - b.y) * 2.4); /* 他跳起来，球被毛线一扯也跟着蹦 */ b.vy += 1700 * dt; b.y += b.vy * dt; if (b.y >= fl) { b.y = fl; b.vy = b.vy > 170 ? -b.vy * 0.42 : 0; } b.a += (b.x - bx) / BR; if (abs(b.vx) > 30) b.f = sign(b.vx); else if (run < 20) b.f = sign(o.x - b.x) || 1;
  const ready = o.en >= 100 && !down && !(robe > 0); if (ready && a.awake < 0.05 && a.n0) { add(a, "puff", 0.34, { x: b.x, y: b.y - 10, z: 0.7 }); voice(o).wool("baa"); } a.awake += ((ready ? 1 : 0) - a.awake) * ex(dt, 0.07); a.n0 = 1;
  if (o.remote && a.nn > 0 && !n && !jump && o.hp > a.hp && o.hp - a.hp <= o.max * 0.05 * a.nn + 2) lambMend(o, a.nn); /* 联机对面、录像：补丁一下用光了、血涨了一点 = 缝补（换回合回满血的不算） */
  note(o, a, R, dir, n, robe, k); a.nn = n; a.robe = robe; a.k = robe > 0 ? k : a.k; a.wear += ((robe > 0 && R.who() === o ? 1 : 0) - a.wear) * ex(dt, 0.09); a.st = o.st; a.hp = o.hp;
  const rg = o.rig; if (rg) rg.ball = b; return a;
}
/* 他这一帧起了什么变化：该添什么特效、响什么 */
function note(o, a, R, dir, n, robe, k) {
  const say = (s) => voice(o).wool(s), j = o.jumps | 0;
  if (o.st !== a.st) { if (o.st === "dodge") { add(a, "puff", 0.36, { x: o.x, y: o.y - 24, z: 0.8 }); say("roll"); } else if (a.st === "dodge") add(a, "puff", 0.34, { x: o.x, y: o.y - 30, z: 1 }); }
  if (o.hp < a.hp - 0.5 && o.hp > 0 && a.st) add(a, "shed", 0.6, { x: o.x, y: o.y - 46, f: -dir }); /* 挨打：掉几撮毛 */
  if (o.ultAt !== a.ult) { const nu = o.ultAt != null && (a.ult == null || abs(o.ultAt - a.ult) > 0.25) && o.anim - o.ultAt < 0.3; a.ult = o.ultAt; if (nu) { a.fx = a.fx.filter((q) => q.k !== "flock" && q.k !== "loom"); a.to = R.who(); add(a, "flock", 1.12, { x: o.x, y: o.y }); add(a, "loom", 0.98, { x: o.x, y: o.y }); } } /* 大招的声音在 sfx.skill 里 */
  if (a.robe > 0 && robe <= 0 && a.to) { const w = a.to, full = a.robe < 0.2; add(a, full ? "warm" : "tear", full ? 0.8 : 0.7, { x: w.x, y: w.y - 46 }); say(full ? "warm" : "tear"); } /* 撑满了：毯子化成一团暖光；被打破：毛线散开 */
  if (j > a.jumps && j > 1 && !o.ground) { add(a, "hop", 0.6, { x: o.x, y: o.y, f: dir }); say("boing"); } else if (o.ground !== a.ground && o.st !== "land" && o.st !== "dodge") add(a, "dust", 0.34, { x: o.x, y: o.y }); a.jumps = j; a.ground = o.ground;
}

/* ---------- 出针（strikes.js 叫） ---------- */
/* 针尖走过的路：一条羊毛拖着一根红毛线。O 尾巴在前，a 多浓，k 还剩几成 */
export function woolArc(g, O, a, k) {
  const n = O.length - 1, L = []; g.save(); g.globalAlpha *= clamp(a, 0, 1); for (let i = 2; i <= n; i += 2) { const t = i / n, d = (1 - k) * 12; L.push([O[i][0] + (rnd(i, 1) - 0.5) * d, min(O[i][1] + (rnd(i, 2) - 0.5) * d + (1 - k) * 8, -2), (1.4 + 4.2 * t) * (0.5 + 0.5 * k), i]); } tufts(g, L); if (n > 2) { wave(g, O); twist(g, 2.3 * (0.4 + 0.6 * k), k * 30); } g.restore();
}
/* 扎中的地方织出来的几针：从 p 顺着 a 一针接一针。n 几针，k 织了几成，al 多浓 */
export function stitchRow(g, p, a, n, k, al, s = 7) { g.save(); g.globalAlpha *= clamp(al, 0, 1); const L = [[], []]; for (let i = 0; i < n; i++) { const u = clamp(k * n - i, 0, 1); if (u > 0) L[i % 2].push([p[0] + cos(a) * i * s * 0.92, p[1] + sin(a) * i * s * 0.92, a + PI, s * (0.6 + 0.4 * u) * (1 + 0.35 * sin(PI * u))]); } vee(g, L[0]); vee(g, L[1], WL.cream, WL.edge); g.restore(); }
/* 毛线：从 p 到 q，往下垂 sag */
export function yarnTo(g, p, q, sag, w = 2.4, al = 1, off = 0) { g.save(); g.shadowBlur = 0; g.globalAlpha *= clamp(al, 0, 1); g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + sag, q[0], q[1]); twist(g, w, off); g.restore(); }
/* 针尖上炸开的一小团毛 */
export function popWool(g, x, y, k, z = 1) { if (k < 0 || k >= 1) return; const e = 1 - k, u = out(k); g.save(); g.globalAlpha *= min(1, e * 2); tufts(g, Array.from({ length: 7 }, (_, i) => { const a = i * TAU / 7 + 0.3, r = (4 + 17 * u) * z * (0.7 + 0.5 * rnd(i, 2)); return [x + cos(a) * r, y + sin(a) * r, (5.4 * e + 0.8) * z, a + k * 3]; })); g.restore(); }

const DRAW = {
  puff(g, q, k) { const e = 1 - k, u = out(k), z = q.z || 1; g.globalAlpha *= min(1, e * 1.9); tufts(g, Array.from({ length: 11 }, (_, i) => { const a = i * TAU / 11 + q.s, r = (12 + 24 * u) * z * (0.7 + 0.5 * rnd(i, q.s)); return [q.x + cos(a) * r, q.y + sin(a) * r * 0.86 + 8 * k * k, (6.6 * e + 1) * z * (0.7 + 0.5 * rnd(i, 4)), a + k * 2]; })); },
  dust(g, q, k) { const e = 1 - k, u = out(k); g.globalAlpha *= min(1, e * 1.6); tufts(g, Array.from({ length: 6 }, (_, i) => { const m = i % 2 ? 1 : -1; return [q.x + m * (6 + (8 + 20 * rnd(i, q.s)) * u), q.y - 3 - 9 * rnd(i, q.s + 1) * sin(PI * min(1, k + 0.1)), (3.8 * e + 0.6) * (0.6 + 0.6 * rnd(i, 4)), i]; })); },
  /* 挨打掉的毛，慢慢飘下来 */
  shed(g, q, k) { const e = 1 - k, u = out(k); g.globalAlpha *= min(1, e * 1.8); tufts(g, Array.from({ length: 7 }, (_, i) => [q.x + q.f * (4 + (14 + 34 * rnd(i, q.s)) * u) + sin(k * 7 + i) * 4, q.y + (rnd(i, 2) - 0.6) * 44 * u + 26 * k * k, 2 + 3 * rnd(i, 5), i + k * 4])); },
  /* 二段跳：踩着一只小绵羊，它被踩扁一下，弹回来，掉下去之前还笑着 */
  hop(g, q, k) { const t = q.t, sq = t < 0.09 ? lerp(1, 0.55, t / 0.09) : 1 + 0.3 * Math.exp(-7 * (t - 0.09)) * sin(26 * (t - 0.09)), y = q.y + 26 + 210 * max(0, t - 0.12) ** 2; g.globalAlpha *= 1 - seg(k, 0.6, 1); g.save(); g.globalAlpha *= 1 - seg(k, 0, 0.4); g.strokeStyle = "#fff3dc"; g.lineWidth = 3 * (1 - k); g.beginPath(); g.ellipse(q.x, q.y + 2, 14 + 34 * out(min(1, k * 2)), 4 + 8 * out(min(1, k * 2)), 0, 0, TAU); g.stroke(); g.restore(); lamb(g, q.x, y, q.f, 1.05, t < 0.09 ? 8 : 6, sq); tufts(g, Array.from({ length: 6 }, (_, i) => { const m = i % 2 ? 1 : -1; return [q.x + m * (10 + 26 * out(k) * rnd(i, 3) + 6), q.y + 2 + 30 * k * k - 8 * rnd(i, 5), 3.6 * (1 - k), i]; })); },
  /* 打中：一团羊毛砰地炸开，里面甩出几个毛线卷。重的再蹦出一只小羊 */
  hit(g, q, k) {
    const e = 1 - k, z = q.big, u = out(min(1, k * 2.6)), A = g.globalAlpha; g.translate(q.x, q.y); g.globalAlpha = A * min(1, e * 2.2); if (k < 0.34) { const w = 1 - k / 0.34; g.save(); g.globalAlpha *= w; dot(g, "#fffaf0", 0, 0, (10 + 26 * u) * z); g.restore(); }
    const n = q.few ? 6 : 10; tufts(g, Array.from({ length: n }, (_, i) => { const a = i * TAU / n + q.s, r = (8 + 26 * u + 8 * k) * z * (0.62 + 0.55 * rnd(i, q.s)); return [cos(a) * r + q.dir * 16 * k, sin(a) * r * 0.9 + 14 * k * k, (8.4 * e + 1) * z * (0.6 + 0.5 * rnd(i, 4)), a + k * 3]; }));
    if (!q.few) for (let i = 0; i < 3; i++) { const a = q.s * 1.7 + i * TAU / 3, r = (14 + 32 * out(k)) * z; curlYarn(g, cos(a) * r + q.dir * 12 * k, sin(a) * r + 34 * k * k, (5.6 * e + 1.4) * z, a + k * 9, 1.7); }
    if (z > 1.2 && !q.few) lamb(g, q.dir * (10 + 54 * k), 8 - 74 * k + 92 * k * k, q.dir || 1, 0.62 * min(1, k * 7) * (1 - 0.4 * seg(k, 0.75, 1)), 6, 1, q.dir * k * 1.6);
  },
  /* 被打破：一圈针脚崩开，毛线头四处弹 */
  tear(g, q, k) { const e = 1 - k, u = out(k); g.translate(q.x, q.y); g.globalAlpha *= min(1, e * 1.7); const L = [[], []]; for (let i = 0; i < 18; i++) { const a = i * TAU / 18; L[i % 2].push([cos(a) * (37 + 46 * u * (0.5 + rnd(i, 2))), sin(a) * (55 + 36 * u * (0.5 + rnd(i, 3))) + 60 * k * k, a + k * 8 * (rnd(i, 5) - 0.5), 7 * e + 1]); } vee(g, L[0]); vee(g, L[1], WL.cream, WL.edge); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + q.s, r = 24 + 60 * u; curlYarn(g, cos(a) * r, sin(a) * r + 50 * k * k, 8 * e + 2, a + k * 11, 2.1); } },
  /* 撑满：毯子化成一团暖烘烘的光，往身上收 */
  warm(g, q, k) { const e = 1 - k; g.translate(q.x, q.y); const G = g.createRadialGradient(0, 0, 4, 0, 0, 70); G.addColorStop(0, "rgba(255,214,140,0.75)"); G.addColorStop(0.5, "rgba(255,170,110,0.3)"); G.addColorStop(1, "rgba(255,150,90,0)"); g.save(); g.globalAlpha *= sin(PI * min(1, k * 1.25 + 0.12)) * 0.9; g.fillStyle = G; g.fillRect(-70, -70, 140, 140); g.restore(); g.globalAlpha *= min(1, e * 2); tufts(g, Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12 + k * 2.6, r = 58 * (1 - smooth(min(1, k * 1.15))) + 6; return [cos(a) * r * 0.8, sin(a) * r, 5.4 * e + 1, a]; })); },
  /* 缝补：n 块织好的方片一块接一块贴到身上，毛线绕着人往上转 */
  mend(g, q) {
    const w = q.w, x = w ? w.x - q.cam : q.x, y = (w ? w.y : q.y) - 46, t = q.t, A = g.globalAlpha; g.translate(x, y);
    { const h = seg(t, 0, 0.42), f = seg(t, 0.5, 0.78), P = [], N = 40; if (f < 1) { for (let i = Math.floor(N * f); i <= N * h; i++) { const u = i / N, a = u * TAU * 2.6 - 1; P.push([cos(a) * (31 - 9 * u), 42 - 90 * u + sin(a) * 7, sin(a)]); } g.globalAlpha = A * (1 - f); for (const front of [0, 1]) { g.save(); g.globalAlpha *= front ? 1 : 0.4; g.beginPath(); let on = false; for (const [X, Y, z] of P) { if ((z >= 0) === !!front) { g[on ? "lineTo" : "moveTo"](X, Y); on = true; } else on = false; } twist(g, 2.5, -t * 60); g.restore(); } } }
    for (let i = 0; i < q.n; i++) { const t0 = 0.05 + i * 0.075, u = seg(t, t0, t0 + 0.2), a0 = q.a + i / q.n * TAU, gx = (rnd(i, 3) - 0.5) * 20, gy = 2 + (i % 3) * 12 + (rnd(i, 4) - 0.5) * 6, r = 1 - smooth(u); if (u < 1) { g.globalAlpha = A; swatch(g, lerp(gx, cos(a0 + u * 3.4) * 40, r) , lerp(gy, sin(a0 + u * 3.4) * 18 - 18 * sin(PI * u), r), 14 + 5 * sin(PI * u), a0 * r + u * 5 * r, i); } else { const v = seg(t, t0 + 0.2, t0 + 0.48); if (v < 1) { g.globalAlpha = A * (1 - v); swatch(g, gx, gy, 15 + 5 * sin(PI * min(1, v * 2)), 0, i); g.strokeStyle = "#fff3dc"; g.lineWidth = 3 * (1 - v); g.strokeRect(gx - 9 - 12 * v, gy - 9 - 12 * v, 18 + 24 * v, 18 + 24 * v); } } }
    { const v = seg(t, 0.4, 0.8); if (v > 0 && v < 1) { g.globalAlpha = A * (1 - v); tufts(g, Array.from({ length: 9 }, (_, i) => { const a = i * TAU / 9; return [cos(a) * (24 + 26 * out(v)), sin(a) * (36 + 18 * out(v)), 5 * (1 - v) + 1, a]; })); } }
  },
  /* 大招：一条大毯子从下往上一排一排织起来，再往人身上一裹 */
  loom(g, q) {
    const w = q.w, t = q.t, x = w ? w.x - q.cam : q.x, y = w ? w.y : q.y, up = seg(t, 0.06, 0.5), rows = Math.floor(BLANKET.rows * smooth(up)), c = smooth(seg(t, 0.6, 0.92)), ow = lerp(188, 46, c), oh = lerp(126, 88, c), rh = oh / BLANKET.rows; if (!rows) return; g.globalAlpha *= 1 - seg(t, 0.88, 0.98); g.translate(x, y + 2); const pic = blanketPic(), z = pic.width / BLANKET.w, N = 24, bow = (u) => (sin(u * PI * 2 + t * 9) * 3.4 + 14 * c * sin(PI * u)) * (1 - 0.4 * c), h = rows * rh;
    for (let i = 0; i < N; i++) { const u = i / N, X = -ow / 2 + ow * u, b = bow(u); g.drawImage(pic, u * pic.width, pic.height - rows * BLANKET.ch * z, pic.width / N, rows * BLANKET.ch * z, X, -h + b * 0.5, ow / N + 0.7, h + 0 * b); g.fillStyle = `rgba(40,6,18,${(0.13 + 0.13 * sin(u * PI * 6 + t * 5 + c * 4)).toFixed(3)})`; g.fillRect(X, -h + b * 0.5, ow / N + 0.7, h); }
    g.strokeStyle = WL.cream; g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 26; i++) { const u = i / 26, X = -ow / 2 + ow * u, b = bow(u) * 0.5; g.moveTo(X, b); g.lineTo(X + sin(t * 12 + i) * 1.4, b + 6); } g.stroke(); /* 底下的穗子 */
    if (up < 1) { const u = (t * 5.4) % 2, s = u < 1 ? u : 2 - u, X = -ow / 2 + ow * s, Y = -h + bow(s) * 0.5; wave(g, Array.from({ length: 13 }, (_, i) => [-ow / 2 + ow * i / 12, -h + bow(i / 12) * 0.5 - 1.5])); twist(g, 2.6, -t * 120); for (const m of [-1, 1]) { g.save(); g.translate(X + m * 3, Y); g.rotate(m * 0.55 + 0.12 * sin(t * 50 + m)); g.lineCap = "round"; for (const [c, lw] of [["#6b4526", 6], ["#f0c78c", 3.8]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -34); g.stroke(); } dot(g, "#7a4a12", 0, -36, 5.4); dot(g, "#f2b83e", 0, -36, 4.2); g.restore(); } } /* 两根针来回织 */
  },
  /* 大招：八只小绵羊一蹦一蹦跑出来，扯着毛线，再蹦回来 */
  flock(g, q) { const w = q.w, cx = w ? w.x - q.cam : q.x, A = g.globalAlpha; for (let i = 0; i < 8; i++) { const near = i % 2 === 1; if (q.front && !near) continue; const m = i % 4 < 2 ? -1 : 1, t = q.t - 0.02 * i, far = 74 + 17 * i + 8 * rnd(i, 2); if (t <= 0) continue; const go = out(seg(t, 0, 0.46)), back = smooth(seg(t, 0.56, 0.94)), x = lerp(q.x + m * far * go, cx, back), hops = back > 0 ? back * 3 : go * 3, h = 22 * abs(sin(hops * PI)) * (go < 1 || back > 0 ? 1 : 0), z = (near ? 1.02 : 0.84) + 0.08 * rnd(i, 4), y = q.y + (near ? 5 : -7) - h, f = back > 0 ? -m : m, a = min(1, t * 12) * (1 - seg(back, 0.86, 1)); if (a <= 0) continue; g.globalAlpha = A * a; if (back < 1 && !q.front) yarnTo(g, [cx, q.y - 40], [x - f * 8 * z, y - 20 * z], 16 * (1 - go) + 6, 1.8, 0.9, -t * 50); if (near === !!q.front) lamb(g, x, y, f, z, h > 5 ? 6 : go < 1 || back > 0 ? Math.floor(t * 18 + i) % 6 : 8, h > 1 || !go ? 1 : 0.9 + 0.1 * sin(t * 22)); } }
};
const show = (g, q, cam, w, more) => { g.save(); DRAW[q.k](g, { ...q, x: q.x - cam, cam, w, ...more }, clamp(q.t / q.T, 0, 1)); g.restore(); };

/* 护着人的一圈针脚：盾剩几成就剩几针。front 前半圈，后半圈画在人后面 */
function dome(g, x, y, an, k, left, front) {
  const N = 30, L = [[], []], on = Math.ceil(N * clamp(k, 0.04, 1)), pop = min(1, left * 2.4), blink = left < 1 ? 0.55 + 0.45 * sin(an * 18) : 1; g.save(); g.globalAlpha *= pop * blink; if (!front) { g.fillStyle = "rgba(255,226,186,0.15)"; g.beginPath(); g.ellipse(x, y, 39, 57, 0, 0, TAU); g.fill(); g.restore(); return; }
  for (let i = 0; i < on; i++) { const a = -D + i * TAU / N + an * 0.35; L[i % 2].push([x + cos(a) * 40, y + sin(a) * 58, Math.atan2(cos(a) * 58, -sin(a) * 40) + PI, 7.4]); } vee(g, L[0]); vee(g, L[1], WL.cream, WL.edge); g.restore();
}
/* 三只小羊绕着人蹦（三羊开泰）：front 画在人前面的那几只 */
function ringLambs(g, x, y, an, left, front) { g.save(); g.globalAlpha *= min(1, left * 3); for (let i = 0; i < 3; i++) { const a = an * 1.7 + i * TAU / 3, z = sin(a); if ((z > 0) !== front) continue; const h = 9 * abs(sin(an * 6 + i * 1.3)); lamb(g, x + cos(a) * 47, y + 2 + z * 7 - h, sin(a) > 0 ? -1 : 1, 0.62 + 0.1 * z, h > 3 ? 6 : Math.floor(an * 14 + i) % 6); } g.restore(); }

/* 怪和对手都没画的时候先画：织起来的大毯子、后排的小羊、毛线球 */
export function lambBack(g, o, cam, R) {
  const a = tick(o, R), b = a.b, x = b.x - cam, w = a.to || o; for (const q of a.fx) if (q.k === "loom" || q.k === "flock") show(g, q, cam, w);
  const fl = R.floor(b.x, b.y - 4), h = clamp((fl - b.y) / 160, 0, 1); g.save(); g.fillStyle = `rgba(0,0,0,${(0.28 * (1 - h)).toFixed(3)})`; g.beginPath(); g.ellipse(x, fl + 2, lerp(10, 15, a.awake) * (1 - 0.4 * h), 3.4, 0, 0, TAU); g.fill();
  if (a.awake < 0.5) yarnBall(g, x, b.y - BR, BR * (1 - a.awake * 0.6), b.a); else { const run = abs(b.vx) > 40, u = b.y - fl < -4; lamb(g, x, b.y - (run ? 5 * abs(sin(a.an * 12)) : 0), b.f, 0.74 * min(1, a.awake * 1.1), u ? 6 : run ? Math.floor(a.an * 16) % 6 : (a.an * 0.7) % 1 < 0.5 ? 7 : 8); }
  const m = g.getTransform(), X = x + (a.awake < 0.5 ? 0 : b.f * 7), Y = b.y - (a.awake < 0.5 ? BR * 1.4 : 12); a.dev = [m.a * X + m.c * Y + m.e, m.b * X + m.d * Y + m.f]; g.restore(); /* 毛线那一头在画布上哪个像素：画他的时候再换算回去 */
}
const FRONT = new Set(["hit", "mend", "tear", "warm", "shed"]);
export function lambUnder(g, o, cam, R) {
  const a = o.lamb; if (!a) return; if (a.trail.length > 2) { g.save(); const P = a.trail.map((q) => [q.x - cam, q.y + 14]); wave(g, P); twist(g, 2.4, 0); g.globalAlpha *= 0.95; tufts(g, a.trail.filter((_, i) => i % 3 === 0).map((q, i) => [q.x - cam + (rnd(i, 2) - 0.5) * 14, q.y + 16 - 30 * rnd(i, 5) + 40 * q.t * q.t, 5 * (1 - q.t / 0.3), i])); g.restore(); }
  for (const q of a.fx) if (!FRONT.has(q.k) && q.k !== "loom" && q.k !== "flock") show(g, q, cam); const [n, left] = R.st(), w = a.to || o; if (left > 0) { const y = w.y - 46; dome(g, w.x - cam, y, a.an, a.k, left, false); ringLambs(g, w.x - cam, w.y, a.an, left, false); } if (n > 0 && o.hp > 0) orbit(g, o, a, cam, n, false);
}
/* 攒着的补丁：织好的小方片绕着人慢慢转 */
function orbit(g, o, a, cam, n, front) { for (let i = 0; i < n; i++) { const b = a.an * 1.1 + i / n * TAU, z = sin(b); if ((z > 0) !== front) continue; swatch(g, o.x - cam + cos(b) * 37, o.y - 44 + z * 14, 11 + 1.6 * z, z * 0.4, i); } }
/* 画完他以后 */
export function lambOver(g, o, cam, R) {
  const a = o.lamb; if (!a) return; const [n, left] = R.st(), w = a.to || o; if (n > 0 && o.hp > 0) orbit(g, o, a, cam, n, true);
  if (left > 0) { dome(g, w.x - cam, w.y - 46, a.an, a.k, left, true); ringLambs(g, w.x - cam, w.y, a.an, left, true); }
  for (const q of a.fx) if (FRONT.has(q.k)) show(g, q, cam, q.who); else if (q.k === "flock") show(g, q, cam, w, { front: true });
}
/* 打中的地方叫一声。dir 往哪边打 */
export function lambHit(o, x, y, big = 1, dir = 0) { const a = o.lamb; if (!a || !o._lamb) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; add(a, "hit", 0.4, { x: x + (rnd(a.n, 1) - 0.5) * 10, y: y + (rnd(a.n, 2) - 0.5) * 12, big, dir: sign(dir), few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).wool(big > 1 ? "thump" : "hit"); }
/* 缝补的时候叫一声：用掉 n 块，回给谁 */
export function lambMend(o, n, who) { const a = o.lamb; if (!a || !o._lamb || !(n > 0)) return; const w = who || o; add(a, "mend", 0.85, { x: w.x, y: w.y, who: w, n: min(8, n), a: a.an * 1.1 }); voice(o).wool(n > 2 ? "mend" : "mend1"); }

/* 毛线：从手里到地上那个毛线球（或者小羊脖子上）。hand 手在哪（身体的坐标） */
export function leash(g, a, hand, A) {
  if (!hand || !a.dev) return; const m = g.getTransform(), t = m.a * m.d - m.b * m.c; if (!t) return; const [ox, oy] = g.flashAt || [0, 0], X = a.dev[0] - ox - m.e, Y = a.dev[1] - oy - m.f, q = [(m.d * X - m.c * Y) / t, (m.a * Y - m.b * X) / t], L = Math.hypot(q[0] - hand[0], q[1] - hand[1]); yarnTo(g, hand, q, clamp(56 - L, 0, 26) + sin(A.an * (2 + 7 * A.run)) * (1.5 + 3 * A.run), 2, 1);
}
/* 团成球的时候：身子摆正，球自己转 */
export function lambPose(o) { return o._lamb && o.lamb && o.st === "dodge" ? { x: 0, y: 0, rot: 0, lean: 0, head: 0, sx: 1, sy: 1, bow: null, strike: null } : null; }
