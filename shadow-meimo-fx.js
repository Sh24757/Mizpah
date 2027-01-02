/* 皮肤「皮影戏」（梅墨，2026-12-31）的整套特效。只管画，不改判定。人的样子在 shadow-meimo.js，皮影人在 shadow-puppets.js，竿子扫过的灯光在 strikes.js 的 STAGE。
   想法：他写的史书被烧过一次，这回他把那段历史演成一台戏：书烧得掉，戏烧不掉。
     普攻：竿子一挑，影子从灯光里扑出去（画在人后面，不挡对手）：小兵、战马、大将。影子最前头冲到的地方就是打得到的地方（M.rx）。
     书页：身边绕着的小皮影人，几个 = 几页，第一个是凯里，凑齐五个就是当年的队伍；写满了每个人手里都亮着灯。
     落笔：小皮影人一起扑出去再飞回来，像靠旗一样插在背后（队友也有）。几个 = 几页；灯从上往下一盏盏灭，全灭 = 五秒到了。
     大招：身后拉开一块亮幕，刚才那几下在幕上倒着演一遍（最多四下），再卷过来裹在腰上，就是护盾；没挨过打，幕上只有他一个人鞠一躬，幕布收走。腰上那一圈还剩多长 = 护盾还剩几秒，提前打没了就撕碎。
     大招好了：背后亮起一盏灯，竿头吊着的影子跳起来。
     闪避留下一路影子；下砸的光圈有多大就打多远；挨打崩掉几块皮子；倒下灯灭了，五个小皮影人过来围着他站着。
   2027-01-02 升成限定，共用的账在 limited.js（a.L），行头、道具的画法在 shadow-forms.js：
     形态：一武一文。落笔那一下换成大将（金盔翎子、四面靠旗、大刀，1.9 秒以后换回来）；重写的护盾还在的时候是军师（纶巾、长髯、羽扇），护盾没了就换回来。
     小动作：亮相、断线（人一下子耷拉下来，又被提起来）、拿小笔给自己补颜色、逗竿头上的小影子。
     两套走路轮着来：「皮影步」一格一格地走，左摇右摆；「骑马」骑着皮影马，推到底就撒开蹄子跑。身边有人的时候只用第一套。
     跳：单独的一套，幕后伸上来一双大手，捏着竹签把他挑上天，手脚松松地甩；第二跳一抖竹签，半空里亮相。旧的跳跃、空翻、脚下的云都不要。
     残血：皮子裂开，灯光从缝里漏出来；再少，下摆烧焦一块。补回来就拿金线缝上。
     首领来了：侧过身薄成一条线，然后躲到一块布景石头后面，走路也顶着它。打光了：红幕拉开，五个小皮影人出来一起鞠躬谢幕。
   自己是暖黄的灯，对手是冷白的月光、蓝黑的影子（isFoe）。
   亮幕画在所有人后面（shadowBack），不挡血条，也不挡对手。
   接法：shadowBack（怪和对手后面）/ shadowUnder（人后面）/ shadowOver（人前面），看状态自己认；drawTroupe 是 meimo.js 的 drawScribe 转过来的（书页、落笔、重写）；要叫一声的只有「打中」shadowHit。
   东西记在 o.shadowfx 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。 */
import { sfx } from "./sfx.js?v=1798869375";
import { newLife, life, runActs, swirl, dangle, tiptoe, startle, stride } from "./limited.js?v=1798869375";
import { dress, curtainCall, drape, warmForms } from "./shadow-forms.js?v=1798869375";
import { palOf, pic, puppet, plum, glow, fill, line, dot, CREW, warmPuppets } from "./shadow-puppets.js?v=1798869375";
const PI = Math.PI, TAU = PI * 2, D = PI / 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), out3 = (k) => 1 - (1 - k) ** 3, smooth = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const fade = (g, a, f) => { if (a <= 0.01) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); f(); g.globalAlpha = A; };
const ring = (g, c, x, y, r, w, a, sy = 1) => fade(g, a, () => { if (w <= 0.1) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, max(0, r), max(0, r * sy), 0, 0, TAU); g.stroke(); });

/* 一小块皮子：四种，中间一个洞 */
const SCRAP = ["M-9 -5L2 -9L10 -2L5 8L-6 6Z", "M-8 -8L9 -6L6 7L-9 5Z", "M-10 0L0 -9L9 3L-2 8Z", "M-7 -7L8 -8L9 2L0 9L-8 4Z"];
const scrapPic = (P, n) => pic("scrap" + P.id + n, 26, 26, 3, (g) => { g.translate(13, 13); const d = SCRAP[n & 3], c = [P.red, P.green, P.black, P.gold][n >> 2]; line(g, P.rim, 3.4, d); line(g, P.line, 1.8, d); fill(g, c[0], d); if (n & 1) plum(g, P.lamp[1], 0, 0, 4); else line(g, P.lamp[1], 1.6, "M-4 0Q0 -4 4 0"); });
function scraps(g, P, x, y, t, n, pow, s, dir, gy, r = 5) {
  for (let i = 0; i < n; i++) { const T = 0.5 + 0.25 * rnd(i, s + 7), k = t / T; if (k >= 1) continue; const vx = ((rnd(i, s) - 0.5) * 1.8 + dir * 0.8) * pow, vy = -pow * (0.5 + 0.8 * rnd(i, s + 1)), z = r * (0.7 + 0.7 * rnd(i, s + 2)) * 1.3, Y = min(gy - 2, y + vy * t + 330 * t * t); /* 皮子轻，飘着往下掉，边掉边翻面 */
    const A = g.globalAlpha; g.save(); g.globalAlpha = A * min(1, (1 - k) * 3); g.translate(x + vx * t * (1 - 0.3 * k), Y); g.rotate(t * (4 + 5 * rnd(i, s)) * (i % 2 ? 1 : -1)); g.scale(max(0.15, abs(cos(t * 9 + i))), 1); g.drawImage(scrapPic(P, (i * 5 + s) & 15), -z, -z, z * 2, z * 2); g.restore(); }
}
/* 祥云 */
const CLOUD = "M-24 5Q-30 5 -29 -1Q-27 -6 -21 -5Q-20 -13 -11 -12Q-5 -18 3 -14Q12 -17 16 -9Q24 -11 27 -4Q31 3 24 5Z";
const cloudPic = (P) => pic("cloud" + P.id, 70, 34, 3, (g) => { g.translate(35, 23); line(g, P.rim, 4, CLOUD); line(g, P.line, 2.2, CLOUD); fill(g, P.bone, CLOUD); fill(g, P.red[0], "M-24 5Q-30 5 -29 -1Q-20 2 -10 0Q4 3 14 0Q22 2 28 0Q28 5 24 5Z"); line(g, P.green[0], 1.8, "M-18 -2Q-18 -8 -12 -7Q-8 -4 -12 -2M-3 -4Q-3 -11 4 -10Q9 -6 4 -3M14 -2Q14 -7 19 -6Q22 -3 19 -1"); });
const cloud = (g, P, x, y, s, a, sx = 1) => fade(g, a, () => { g.save(); g.translate(x, y); g.scale(s * sx, s); g.drawImage(cloudPic(P), -35, -23, 70, 34); g.restore(); });

/* ---------- 普攻甩出去的影子 ----------
   出手那一刻从人身边扑出去，判定结束时最前头正好冲到 q.R（M.rx，打得到的地方），停一下，再像纸片一样转成一条线收走 */
const CAST = { l1: ["soldier", 0.95, 55], dash: ["soldier", 0.95, 55], air: ["soldier", 0.92, 55], l2: ["horse", 1.02, 44], l3: ["general", 0.98, 60], l4: ["general", 1.04, 60], heavy: ["general", 1.06, 60] }; /* 谁、多大、最前头离脚下多远 */
export const castLight = (C) => palOf(C).lamp; /* 竿子扫过的灯光（strikes.js 的 STAGE） */
function castFx(g, q, k0, P) {
  const [id, s, reach] = CAST[q.m] || CAST.l1, t = q.t, f = q.f, u = out(seg(t, 0, q.run)), k = seg(t, q.T - 0.13, q.T), X = q.x + f * (lerp(q.R * 0.45, q.R + 4, u) - reach * s), hop = id === "horse" ? -12 * sin(PI * min(1, u)) : 0, Y = q.y + (q.air ? 10 : 1) + hop, rot = f * (q.m === "air" ? 0.35 : id === "horse" ? -0.12 * (1 - u) : 0.1 * (1 - u) - 0.04), sx = f * min(1, 0.25 + u) * (1 - 0.9 * k);
  glow(g, P.glow, X + 8 * f, Y - 34, 64 * s, 0.55 * (1 - k)); if (k <= 0) for (let i = 2; i > 0; i--) puppet(g, P, id, X - f * 13 * i, Y, s, { sx, rot, a: 0.34 - 0.1 * i, flat: true, up: 30 });
  fade(g, 0.9 * (1 - k), () => { for (const [c, w] of [[P.line, 2.8], [P.bamboo[0], 1.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(q.x + f * 24, q.y - 44); g.lineTo(X - 2 * f, Y - 34 * s); g.stroke(); } }); /* 挑着影子的竹签 */
  puppet(g, P, id, X, Y, s, { sx, rot, a: 1 - 0.4 * k, up: 30 });
}
/* 落笔：竿子往地上一杵，灯光往两边推开 */
function knockFx(g, q, k, P) { const x = q.x, y = q.gy + 1, e = out3(k), w = q.pow ? 1.25 : 1; glow(g, P.lamp[1], x, y - 8, 58 * w, 0.9 * (1 - k), 0.6); ring(g, P.line, x, y, 46 * w * e, 6 * (1 - k), 1 - k, 0.16); ring(g, P.lamp[1], x, y, 46 * w * e, 3.4 * (1 - k), 1 - k, 0.16); for (const m of [-1, 1]) cloud(g, P, x + m * 40 * w * e, y - 2 - 5 * e, 0.62 * w, 1 - k * k, m); scraps(g, P, x, y - 6, q.t, q.pow ? 9 : 5, 120, 3, 0.2 * q.f, y, 4.6); }

/* ---------- 书页、落笔、重写（meimo.js 的 drawScribe 转过来） ----------
   s：跟 drawScribe 一样，多了 C 配色、face 朝哪、own 是梅墨自己、rush 落笔那一下（小皮影人还没飞回来）、per 每页几成、buffT 落笔几秒 */
export function drawTroupe(g, s, front) {
  const P = palOf(s.C), { x, y, anim } = s, f = s.face || 1, n = s.pages || 0, full = n >= (s.max || 5); g.save(); g.lineCap = g.lineJoin = "round";
  for (let i = 0; i < n; i++) { /* 绕着人慢慢转，跟原来的书页走同一圈，前半圈画在人前面 */
    const a = anim * 0.9 + (i / max(n, 1)) * TAU, d = sin(a); if ((d > 0) !== front) continue;
    const fresh = i === n - 1 ? max(0, 1 - (anim - (s.pageAt ?? -9)) / 0.3) : 0, z = 0.48 + 0.07 * d + fresh * 0.3, X = x + cos(a) * 43, Y = y - 38 + d * 13 + sin(anim * 2.3 + i) * 3, w = 0.12 * sin(anim * 3.4 + i * 1.7), sx = (0.6 + 0.4 * abs(d)) * (d > 0 ? -1 : 1);
    fade(g, front ? 1 : 0.85, () => { glow(g, P.lamp[0], X, Y - 13, 19 + 16 * fresh, full ? 0.85 : max(0.4, fresh)); g.strokeStyle = P.bamboo[0]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X, Y - 8 * z); g.lineTo(X - 4 * sx, Y + 11); g.stroke(); puppet(g, P, CREW[i % CREW.length], X, Y, z, { sx: sx * (1 - 0.7 * sin(PI * fresh)), rot: w, up: 30 }); });
  }
  if (s.penT > 0 && !front && !(s.rush && s.rush.t < 0.6)) { /* 落笔：插在背后，像一排靠旗。灯从最上面那个开始灭 */
    const T = max(s.buffT || 5, s.penT), m = clamp(Math.round((s.penK || 0) / (s.per || 0.05)), 1, 8), born = s.rush ? 1 : seg(T - s.penT, 0.3, 0.6), last = min(1, s.penT / 0.3);
    for (let i = m - 1; i >= 0; i--) { const p = slot(x, y, f, i, m, anim), lit = clamp(s.penT / T * m - i, 0, 1); fade(g, born * last, () => { if (lit > 0) { glow(g, P.lamp[0], p.x + sin(p.r) * 13, p.y - cos(p.r) * 13, 19, 0.35 + 0.55 * lit); puppet(g, P, CREW[i % CREW.length], p.x, p.y, 0.46, { sx: f, rot: p.r }); } else puppet(g, P, CREW[i % CREW.length], p.x, p.y, 0.44, { sx: f, rot: p.r, a: 0.36, flat: true }); }); }
  }
  if (s.rewriteT > 0) wrapFx(g, s, P, front);
  g.restore();
}
/* 背后第 i 个插在哪、歪多少 */
function slot(x, y, f, i, m, an) { const a = -D - f * (m > 1 ? lerp(max(0.12, 1.05 - 0.26 * (m - 1)), min(1.98, 1.05 + 0.25 * (m - 1)), i / (m - 1)) : 1) + 0.03 * sin(an * 3 + i), bx = x - f * 9, by = y - 45; return { x: bx + cos(a) * 28, y: by + sin(a) * 27, r: a + D }; }
/* 幕布裹在腰上：一圈，还剩多长 = 还剩几秒；上面一队小影子在走 */
function wrapFx(g, s, P, front) {
  const T = s.rewriteT0 || 5, left = clamp(s.rewriteT / T, 0, 1), born = seg(T - s.rewriteT, 0.5, 0.72); if (born <= 0) return; const R = 37 + 10 * (1 - born), ry = 10, cy = s.y - 27, H = 21 * born, a0 = s.anim * 0.7 + 1.2, N = 40, len = TAU * left, m = max(2, Math.ceil(N * left)), at = (k) => { const a = a0 + len * k; return [s.x + cos(a) * R, cy + sin(a) * ry, sin(a)]; };
  const A = g.globalAlpha; g.globalAlpha = A * (front ? 0.86 : 0.94) * born;
  const runs = []; let cur = null; for (let i = 0; i <= m; i++) { const p = at(i / m); if ((p[2] > 0) === front) { (cur || runs[runs.push((cur = [])) - 1]).push(p); } else if (cur) { cur.push(p); cur = null; } else { const q = at(min(1, (i + 1) / m)); if ((q[2] > 0) === front) { cur = [p]; runs.push(cur); } } }
  for (const L of runs) { if (L.length < 2) continue; const strip = (y0, y1) => { g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1] + y0) : g.moveTo(p[0], p[1] + y0))); for (let i = L.length - 1; i >= 0; i--) g.lineTo(L[i][0], L[i][1] + y1); g.closePath(); }; strip(-H / 2 - 1.6, H / 2 + 1.6); g.fillStyle = P.line; g.fill(); strip(-H / 2, H / 2); g.fillStyle = front ? P.cloth : P.lamp[1]; g.fill(); strip(-H / 2, -H / 2 + 2.4); g.fillStyle = P.red[0]; g.fill(); strip(H / 2 - 2.4, H / 2); g.fill(); }
  if (born >= 1) { const cnt = 8; for (let i = 0; i < cnt; i++) { const b = i / cnt * TAU + 0.3, k = b / len; if (k > 0.97) continue; const p = at(k); if ((p[2] > 0) !== front || abs(p[2]) < 0.25) continue; puppet(g, P, CREW[i % 5], p[0], p[1] + H / 2 - 2.8, 0.29, { sx: (front ? -1 : 1) * abs(p[2]), rot: 0.1 * sin(s.anim * 8 + i), flat: true }); } } /* 八个影子跟着幕布转 */
  if (left < 0.985) for (const k of [0, 1]) { const p = at(k); if ((p[2] > 0) !== front) continue; for (const [c, w] of [[P.line, 5], [P.bamboo[0], 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1] - H / 2 - 3); g.lineTo(p[0], p[1] + H / 2 + 3); g.stroke(); } } /* 两头的卷轴 */
  g.globalAlpha = A;
}

/* ---------- 大招的亮幕 ----------
   拉开 0.1 秒，倒着演到 0.55 秒，0.72 秒卷到人身上（没掉过血就收走）。立在人背后偏后面一点，在所有人后面：戏在他身后演，前面的对手不会挡住它，它也不挡对手 */
const SW = 204, SH = 96, CUE = 0.55, END = 0.74;
const screenPic = (P) => pic("screen" + P.id, SW + 16, SH + 16, 3, (g) => { g.translate(8 + SW / 2, 8 + SH); const G = g.createRadialGradient(0, -52, 6, 0, -48, 112); G.addColorStop(0, "#ffffff"); G.addColorStop(0.4, P.cloth); G.addColorStop(1, P.lamp[1]); g.fillStyle = P.line; g.fillRect(-SW / 2 - 4, -SH - 4, SW + 8, SH + 8); g.fillStyle = P.red[0]; g.fillRect(-SW / 2 - 2.4, -SH - 2.4, SW + 4.8, SH + 4.8); g.fillStyle = G; g.fillRect(-SW / 2 + 3, -SH + 3, SW - 6, SH - 6); g.strokeStyle = P.gold[0]; g.lineWidth = 1.2; g.strokeRect(-SW / 2 + 5.4, -SH + 5.4, SW - 10.8, SH - 10.8);
  for (const m of [-1, 1]) { plum(g, P.red[0], m * (SW / 2 - 12), -SH + 13, 5); for (const [c, w] of [[P.line, 6], [P.bamboo[0], 4], [P.bamboo[1], 1.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(m * (SW / 2 + 1), -SH - 5); g.lineTo(m * (SW / 2 + 1), 5); g.stroke(); } } });
function showFx(g, q, P, o) {
  const t = q.t, open = out3(seg(t, 0, 0.1)), pack = smooth(seg(t, CUE, END)); if (t > END + 0.02) return; const X = q.hit ? lerp(q.x, o.x, pack) : q.x, B = q.hit ? lerp(q.y - 8, o.y - 17, pack) : q.y - 8, kx = open * (q.hit ? lerp(1, 0.36, pack) : 1 - pack), ky = q.hit ? lerp(1, 0.22, pack) : 1; if (kx < 0.02) return;
  glow(g, P.lamp[1], X, B - 48 * ky, 150, 0.6 * open * (1 - pack)); g.save(); g.translate(X, B); g.scale(kx, ky); g.drawImage(screenPic(P), -SW / 2 - 8, -SH - 8, SW + 16, SH + 16);
  if (pack < 0.75) { g.beginPath(); g.rect(-SW / 2 + 6, -SH + 6, SW - 12, SH - 12); g.clip(); g.scale(q.f, 1); g.globalAlpha *= 1 - pack / 0.75; const n = q.hits.length, foot = -9;
    g.fillStyle = P.black[1]; g.globalAlpha *= 0.55; g.fillRect(-SW / 2, foot + 1, SW, 1.6); g.globalAlpha /= 0.55;
    if (n) { const v = seg(t, 0.1, CUE) * n, i = min(n - 1, Math.floor(v)), h = q.hits[i], u = 1 - smooth(min(1, v - i)), id = h > 0.12 ? "general" : i % 2 ? "horse" : "soldier"; /* u 从 1 退回 0：刚打中 → 还没打 */
      puppet(g, P, "meimo", -58 - 12 * u, foot - 7 * sin(PI * u), 1.08, { rot: -0.5 * u, flat: true }); puppet(g, P, id, 16 - 28 * u, foot, id === "general" ? 0.84 : 0.9, { sx: -1, rot: -0.2 * u, flat: true });
      const r = 25 * u; if (r > 1) { g.save(); g.translate(-38, foot - 38); g.rotate(u); g.fillStyle = P.red[0]; g.beginPath(); for (let j = 0; j < 16; j++) { const z = j % 2 ? r * 0.42 : r; g.lineTo(cos(j * PI / 8) * z, sin(j * PI / 8) * z); } g.closePath(); g.fill(); g.fillStyle = P.lamp[2]; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 7); g.fill(); g.restore(); } for (let j = 0; j < 5; j++) dot(g, P.red[j % 2 ? 2 : 0], -56 - (20 + 34 * rnd(j, i)) * u, foot - 34 + (rnd(j, i + 3) - 0.3) * 50 * u, 2.6 * min(1, u * 3)); /* 溅出去的又飞回来 */
      for (const m of [0, 9]) { g.fillStyle = P.black[0]; g.beginPath(); const x = q.f * (-SW / 2 + 26) + m * q.f; g.moveTo(x, -SH + 15); g.lineTo(x + 8 * q.f, -SH + 10); g.lineTo(x + 8 * q.f, -SH + 20); g.closePath(); g.fill(); } } /* 左上角两个往回倒的箭头 */
    else { const b = sin(PI * seg(t, 0.14, CUE)); puppet(g, P, "meimo", -44, foot, 1.2, { rot: 0.5 * b, flat: true }); puppet(g, P, "lamp", 4, foot, 1, { flat: true }); puppet(g, P, "lamp", -86, foot, 1, { flat: true }); } }
  g.restore();
}

/* ---------- 小的 ---------- */
/* 打中：灯光里炸开一朵剪出来的梅花，掉几块皮子 */
const bloomPic = (P) => pic("hitplum" + P.id, 64, 64, 2.5, (g) => { g.translate(32, 32); for (const [r, c] of [[29, P.line], [26.6, P.red[0]], [19, P.gold[0]]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -D + i * TAU / 5; g.moveTo(cos(a) * r * 0.55 + r * 0.44, sin(a) * r * 0.55); g.arc(cos(a) * r * 0.55, sin(a) * r * 0.55, r * 0.44, 0, 7); } g.fill(); } g.fillStyle = P.lamp[2]; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.strokeStyle = P.red[0]; g.lineWidth = 1.8; for (let i = 0; i < 5; i++) { const a = -D + i * TAU / 5; g.beginPath(); g.moveTo(cos(a) * 9, sin(a) * 9); g.lineTo(cos(a) * 15, sin(a) * 15); g.stroke(); } });
function hitFx(g, q, k, P) { const b = q.big, s = 19 * b * (0.4 + 0.6 * out3(min(1, k * 4))), e = 1 - seg(k, 0.4, 0.9); if (!q.few) glow(g, P.glow, q.x, q.y, 36 * b, 0.8 * (1 - k)); fade(g, e, () => { g.save(); g.translate(q.x, q.y); g.rotate(q.a + 0.5 * k); g.drawImage(bloomPic(P), -s, -s, s * 2, s * 2); g.restore(); }); if (!q.few) scraps(g, P, q.x, q.y, q.t, b > 1 ? 5 : 3, 100 * b, q.s, q.dir, q.gy, 4.2); }
/* 闪避：一路留下几张剪影，一张比一张淡 */
function dashFx(g, q, k, P) { const n = 3; for (let i = 0; i < n; i++) { const u = i / n, a = (0.75 - 0.18 * (n - 1 - i)) * (1 - seg(q.t, 0.1 + 0.06 * i, 0.34 + 0.06 * i)), X = lerp(q.x0, q.cx, u); if (i && abs(q.cx - q.x0) < 26 * i) continue; glow(g, P.glow, X, q.y - 40, 40, 0.4 * a); puppet(g, P, "meimo", X, q.y, 1.48, { sx: q.f * (1 - 0.55 * k), a, flat: i < 2 }); } }
/* 下砸：一盏灯打在地上，光圈到打得到的地方，边上两朵云被推开 */
function slamFx(g, q, k, P, front) { const e = out3(min(1, q.t / 0.18)), r = q.R * e, a = 1 - seg(k, 0.45, 1), y = q.gy + 1; if (!front) { fade(g, 0.75 * a, () => glow(g, P.lamp[1], q.x, y, r * 1.05, 0.9, 0.22)); ring(g, P.line, q.x, y, r, 5, 0.6 * a, 0.09); ring(g, P.lamp[1], q.x, y, r, 3, a, 0.09); ring(g, P.red[0], q.x, y, r * 0.72, 2, a * 0.8, 0.09); return; } for (const m of [-1, 1]) { cloud(g, P, q.x + m * r * 0.86, y - 3 - 8 * out(k), 0.95, a, m); cloud(g, P, q.x + m * r * 0.45, y - 1 - 14 * out(k), 0.7, a * 0.9, -m); } scraps(g, P, q.x, y - 6, q.t, 8, 170, q.s, 0, y, 5); }
/* 换行当：一圈布旋上去，掉几块皮子，背后一盏灯一亮 */
const roleFx = (g, q, k, P) => { const W = dress(P, q.kind || q.was || 1); glow(g, P.lamp[1], q.cx, q.cy - 46, 64, 0.32 * (1 - k)); swirl(g, [P.line, (q.kind ? W : P).red[0], P.gold[1]], q.cx, q.cy, k, q.t, q.kind === 2 ? 1 : -1); scraps(g, P, q.cx, q.cy - 46, q.t, q.kind ? 8 : 4, 130, q.s, 0, q.gy, 4.6); };
/* 亮相：背后一圈追光，四道光芒，落几朵梅花 */
const poseFx = (g, q, k, P) => { const e = (1 - seg(k, 0.5, 1)) * min(1, k * 9), r = 46 * q.big; fade(g, 0.9 * e, () => { glow(g, P.lamp[1], q.cx, q.cy - 46, r * 1.5, 0.9); g.fillStyle = P.lamp[2] + "55"; g.beginPath(); g.arc(q.cx, q.cy - 46, r, 0, TAU); g.fill(); ring(g, P.red[0], q.cx, q.cy - 46, r, 3, 1); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, r0 = r + 5, r1 = r + 13 + 5 * sin(q.t * 20 + i); g.strokeStyle = P.lamp[1]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(q.cx + cos(a) * r0, q.cy - 46 + sin(a) * r0); g.lineTo(q.cx + cos(a) * r1, q.cy - 46 + sin(a) * r1); g.stroke(); } }); for (let i = 0; i < 7; i++) { const u = k * (0.8 + 0.5 * rnd(i, q.s)), X = q.cx + (rnd(i, 3) - 0.5) * 110 + 8 * sin(q.t * 5 + i), Y = min(q.gy - 2, q.cy - 92 + 84 * u); fade(g, (1 - k) * 2, () => plum(g, P.red[i % 2], X, Y, 4.4, q.t * 3 + i)); } };
/* 马蹄子底下的云 */
const hoofFx = (g, q, k, P) => cloud(g, P, q.x - q.f * 22 * k, q.gy - 2 - 4 * k, 0.34 * (1 + 0.4 * k), 0.85 * (1 - k), q.f);
/* 烧着的边上掉火星 */
const emberFx = (g, q, k, P) => { for (let i = 0; i < 3; i++) { const u = k * (1 + 0.2 * i), X = q.x + (rnd(i, q.s) - 0.5) * 22 + 6 * sin(q.t * 6 + i), Y = q.y - 26 * u; fade(g, 1 - k, () => { glow(g, P.glow, X, Y, 6, 0.7); dot(g, k > 0.5 ? P.lamp[0] : P.lamp[2], X, Y, 1.3 * (1 - 0.5 * k)); }); } };
const landFx = (g, q, k, P) => { for (const m of [-1, 1]) cloud(g, P, q.x + m * (12 + 18 * out(k)), q.gy - 1 - 3 * k, 0.36, 0.9 * (1 - k), m); };
const chipFx = (g, q, k, P) => scraps(g, P, q.x, q.y, q.t, q.n, 115, q.s, q.dir, q.gy, 5);
/* 护盾打没了：裹着的幕布撕成几条 */
function tearFx(g, q, k, P) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.4, d = 34 + 60 * out(k), X = q.x + cos(a) * d, Y = min(q.gy - 3, q.y - 28 + sin(a) * 14 - 40 * k + 110 * k * k); fade(g, 1 - k * k, () => { g.save(); g.translate(X, Y); g.rotate(a + 4 * k * (i % 2 ? 1 : -1)); g.scale(max(0.2, abs(cos(6 * k + i))), 1); const d2 = "M-9 -9L-3 -11L3 -8L9 -10L8 9L2 7L-4 10L-10 8Z"; line(g, P.line, 2.4, d2); fill(g, P.cloth, d2); line(g, P.red[0], 2, "M-9 -8L-3 -10L3 -7L9 -9"); g.restore(); }); } }
/* 落笔：小皮影人排着队扑出去，再飞回来插在背后。q.hit 是出手那一刻 */
function rushFx(g, q, P, o) { const f = q.f, n = q.n, y = o.y; for (let i = 0; i < n; i++) { const a = q.an * 0.9 + i / n * TAU, p0 = [o.x + cos(a) * 43, y - 38 + sin(a) * 13], hit = q.hit + 0.012 * i, far = [o.x + f * (q.R - 6 - 15 * i), q.gy - 4 - (i % 2) * 20 - (o.ground ? 0 : 24)], S = slot(o.x, y, f, i, n, o.anim); let X, Y, z, r = 0, sx = f; const t = q.t;
    if (t < hit) { const k = smooth(seg(t, 0, hit * 0.62)), j = out(seg(t, hit * 0.62, hit)), m = [o.x - f * (16 + 7 * i), y - 26 - 9 * (i % 3)]; X = lerp(lerp(p0[0], m[0], k), far[0], j); Y = lerp(lerp(p0[1], m[1], k), far[1], j) - 16 * sin(PI * j); z = lerp(0.48, 0.74, j); r = f * 0.4 * j * (1 - 0.5 * j); }
    else { const k = smooth(seg(t, hit + 0.05, 0.6)); X = lerp(far[0], S.x, k); Y = lerp(far[1], S.y, k) - 44 * sin(PI * k); z = lerp(0.74, 0.46, k); r = S.r * k; sx = f * (k > 0.1 && k < 0.9 ? -1 : 1) * max(0.2, abs(cos(PI * k))); }
    glow(g, P.glow, X, Y - 14, 24, 0.7); puppet(g, P, CREW[i % CREW.length], X, Y, z, { sx, rot: r }); } }
/* 倒下：灯灭了，光圈缩成一小点；五个小皮影人走过来，围着他低头站着 */
const SEATS = [[-66, 0.66], [-44, 0.7], [36, 0.7], [58, 0.66], [80, 0.62]];
function bedFx(g, q, P) { const e = q.end != null ? 1 - seg(q.t, q.end, q.end + 0.3) : 1; if (e <= 0) return; fade(g, e, () => { const k = smooth(seg(q.t, 0.2, 1.1)); glow(g, P.lamp[0], q.x - q.f * 12, q.gy - 6, lerp(120, 62, k), lerp(0.85, 0.45, k), 0.3); SEATS.forEach(([x, s], i) => { const u = out(seg(q.t, 0.5 + 0.13 * i, 0.95 + 0.13 * i)); if (u <= 0) return; const d = x < 0 ? 1 : -1, X = q.x - q.f * 16 + x + (1 - u) * -d * 34, hop = abs(sin(u * PI * 3)) * 4 * (1 - u); puppet(g, P, CREW[i], X, q.gy + 1 - hop, s, { sx: d, a: u, rot: d * 0.16 * seg(q.t, 1.2 + 0.1 * i, 1.6 + 0.1 * i), up: 0 }); }); }); }

const DRAW = { hit: hitFx, dash: dashFx, role: roleFx, pose: poseFx, hoof: hoofFx, ember: emberFx, land: landFx, cast: castFx, knock: knockFx, chip: chipFx, tear: tearFx };
const voice = (o) => (o.fx && o.fx.parts ? sfx.from(o) : sfx);
const warm = {}; function warmUp(P) { if (warm[P.id]) return; warm[P.id] = true; warmPuppets(P); warmForms(P); screenPic(P); cloudPic(P); bloomPic(P); for (let i = 0; i < 16; i++) scrapPic(P, i); }
/* 灯照亮街（lights.js 的 mine）：背后总点着一盏灯，大招好了更亮 */
export const shadowLight = (o) => { const a = o.shadowfx; return a && o._shadow && o.hp > 0 ? [[o.x - 6 * (o.face || 1), o.y - 46, 200 + 50 * a.lit, a.P.lamp[0], 0.4 + 0.14 * a.lit]] : []; };
/* 竞技场头顶的血条、名字要往上让多少：翎子、纶巾、骑在马上、谢幕的幕布 */
export const shadowTop = (o) => { const a = o.shadowfx; if (!a) return 0; const L = a.L; return max(L.form === 1 ? 24 * min(1, L.formAt / 0.15) : 0, 10 * L.big, 20 * smooth(L.led), 30 * min(1, a.wonT)); };
/* 打中了（fighter.js、game.js 叫） */
export function shadowHit(o, x, y, big = 1, dir = 0) { const a = o.shadowfx; if (!a || !o._shadow) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; const m = o.move; if (m === "l3" || m === "l4") big = max(big, 1.25); a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 18, gy: a.gy, t: 0, T: 0.46, big, dir, a: rnd(a.n, 3) * TAU, s: a.n++ % 9, few: c > 4 }); if (c > 9) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); voice(o).shadow(m === "heavy" ? "boom" : m === "l3" || m === "l4" ? "gong" : m === "l2" ? "hoof" : "hit"); }

/* ---------- 小动作 ---------- */
const ACTS = {
  pose: { T: 1.9, hand: (t) => (t < 0.5 ? [14, -62] : [-15, -58]), off: (t) => (t < 0.5 ? [16, -44] : [20, -60]), lean: -3 },
  slack: { T: 2.5, hand: () => [7, -31], off: () => [11, -33], lean: 27, head: 0.42 },
  paint: { T: 2.8, hand: (t) => [18 + 1.4 * sin(t * 8), -60 + 1.8 * sin(t * 4)], lean: 2, head: -0.04 },
  tease: { T: 3, hand: (t) => [14, -45 + 2 * abs(sin(t * 5))], off: (t) => [20, -47 - 9 * abs(sin(t * 5 + 1))], lean: -2, head: 0.06 }, /* 把竿头上的小影子吊到眼前，拿手一下一下逗它蹦 */
  won: { off: () => [18, -50], lean: 0 }
};
const ORDER = ["pose", "tease", "slack", "paint"];
/* 身体姿势。一格一格地走（皮影步）、骑马、被大手挑着、半空亮相。交给 rig.js 盖在原来的姿势上 */
export function shPose(o) {
  const a = o.shadowfx; if (!a || !o._shadow) return null; const L = a.L, air = o.ground === false, c = a.act, head = 0;
  if (air && (o.st === "jump" || L.upDash)) { const t = a.an * 9, w = smooth(min(1, a.poseT * 1.8)), e = smooth(L.fall), b = dangle(L, t), sw = (i, k) => k * sin(t * 1.1 + i), m = (p, q) => lerp(p, q, w); return { ...b, sx: 1, sy: 1, lean: -2 * PI / 180, rot: m(L.hang * 0.8 + 0.07 * sin(t), -0.04), fl1: m(D - 0.1 + sw(0, 0.75) - 0.35 * e, D - 1.5), fl2: m(D + 0.3 + sw(0.9, 0.95), D + 0.1), bl1: m(D + 0.3 + sw(2.6, 0.75), D + 0.42), bl2: m(D + 0.6 + sw(3.5, 0.95), D + 0.3), head: m(0.16 * sin(t * 0.9), -0.12) }; } /* 手脚都是拿铆钉连着的，松松地甩；亮相那一下绷住 */
  if (!["idle", "run"].includes(o.st) || air) return null; if (o.st === "idle" && L.touch > 0.01) return tiptoe(L, head); if (o.st === "idle" && L.jolt > 0.01) return startle(L, head);
  if (L.led > 0.5) { const r = L.run * L.mv, b = a.buck; return { sx: 1, sy: 1, x: 0, y: -19 - 3 * r + 1.6 * b - 2 * abs(b) * r, rot: b * (0.05 + 0.05 * r), fl1: D - 0.72, fl2: D + 0.42, bl1: D - 0.5, bl2: D + 0.44, head: -0.05 * b }; } /* 骑在马上 */
  if (o.st === "run") { const q = Math.floor(L.step / 0.62) * 0.62, s = sin(q), r = L.run, B = lerp(0.46, 0.72, r), th = (k) => D - B * k, S = stride(L); void S; return { sx: 1, sy: 1, fl1: th(s), fl2: th(s) + 0.06 + 0.5 * max(0, cos(q)) * r, bl1: th(-s), bl2: th(-s) + 0.06 + 0.5 * max(0, -cos(q)) * r, y: 1.4 - 3 * abs(cos(q)), rot: 0.11 * s * (1 - 0.3 * r), head: -0.16 * s }; } /* 皮影步：膝盖不弯，一格一格地挪，左摇右摆 */
  if (!c) return { sx: 1, sy: 1 }; const w = smooth(c.w), t = c.t;
  if (c.id === "pose") { const u = t < 0.5 ? 0 : 1, st = smooth(seg(t, 0.42, 0.56)); return { sx: 1, sy: 1, y: 1 - 3 * sin(PI * seg(t, 0.3, 0.56)) * w, fl1: lerp(D - 0.2, D - 0.95 * st - 0.2, w), fl2: lerp(D + 0.1, D + 0.1 + 0.2 * st, w), bl1: lerp(D + 0.2, D + 0.3 + 0.5 * st, w), bl2: lerp(D + 0.2, D + 0.34 + 0.3 * st, w), head: 0.3 * w * (1 - u) - 0.14 * w * u }; }
  if (c.id === "slack") { const k = w * (1 - smooth(seg(t, 1.62, 1.74))), j = sin(PI * seg(t, 1.68, 1.95)); return { sx: 1, sy: 1, y: 5 * k - 7 * j, fl1: D - 0.5 * k - 0.1, fl2: D + 0.62 * k, bl1: D + 0.1, bl2: D + 0.9 * k + 0.1, head: 0.72 * k + 0.05 * sin(t * 6) * k - 0.25 * j, lean: lerp(0.02, 0.47, k) }; } /* 线一松，人耷拉下来；一提，又弹起来 */
  if (c.id === "won") { const b = a.bow * w; return { sx: 1, sy: 1, lean: 0.62 * b, head: 0.3 * b, y: 1.6 + 2 * b }; }
  return { sx: 1, sy: 1, head: c.head * w };
}

/* ---------- 每帧看一眼在干什么 ----------
   R = { slam 下砸打多远, floor 脚下地面多高, st() 返回 { pages 几页, max 最多几页, penT 落笔还剩几秒, penK 加几成, wrapT 重写还剩几秒, back 往回看几秒, near 最近的对手多远, boss 首领 { x }, won 赢了 / 打光了 } } */
function tick(o, R) {
  const P = palOf(o.C), s = R.st(); let a = o.shadowfx; const ua = o.ultAt != null ? o.anim - o.ultAt : 9;
  if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) { a = o.shadowfx = { fx: [], n: 0, an: o.anim, st: o.st, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, gy: o.y, hp: o.hp, P, pages: s.pages, pen: s.penT, wrap: s.wrapT, log: [], show: null, rush: null, next: 0, still: 0, ua, ready: false, lit: 0, lost: 0, L: newLife(o), key: "", act: null, at: o.anim + 1.1, slim: 0, slimT: 2, buck: 0, poseT: 0, bow: 0, wonT: 0, emberT: 0 }; warmUp(P); } /* 第一次、录像拖了进度条：从头记 */
  a.P = P; a.s = s; (o.rig || (o.rig = {})).sh = a; /* holds.js 从这里看 */ const dt = clamp(o.anim - a.an, 0, 0.1); a.an = o.anim; if (dt <= 0) return a; for (const q of a.fx) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T);
  const say = (k) => voice(o).shadow(k), f = o.face || 1, down = o.st === "ko" || o.st === "dead" || o.hp <= 0, gy = R.floor ? R.floor(o.x, o.y) : o.y, add = (k, T, q) => { const e = { k, T, t: 0, x: o.x, y: o.y, gy, f, s: a.n++ % 9, ...q }; a.fx.push(e); return e; }; a.gy = gy;
  /* 限定的那些：残血、首领、两个行当、两套走路、跳、小动作 */
  const L = a.L, M0 = o.st === "attack" && !down ? o.move : null, ev = life(L, o, s, dt, { form: M0 === "heavy" ? 1 : 0, keep: 1.9, big: s.wrapT > 0 }), key = (L.big > 0.5 ? "b" : L.form) + (L.led > 0.5 ? "h" : ""); if (key !== a.key) { a.key = key; if (o.st === "run" || o.st === "idle") o.rig.hs = null; }
  if (ev.cut != null) { add("chip", 0.9, { y: o.y - 46, n: 9, dir: -f * 0.4 }); say("tear"); } if (ev.mend != null) say("stitch"); if (ev.lord) say("thin"); if (ev.form != null) { add("role", 0.46, { kind: ev.form, was: ev.was }); say(ev.form ? "war" : "flick"); } if (ev.big) { add("role", 0.5, { kind: ev.big > 0 ? 2 : 0, was: 2 }); if (ev.big < 0) say("flick"); } if (ev.led) { say(ev.led > 0 ? "horse" : "flick"); add("hoof", 0.5); }
  if (ev.pull) { if (ev.first) o.rig.sp = null; if (ev.pull > 0.9) { a.poseT = 1; add("pose", 0.62, { big: 1 }); } } if (ev.land && L.touch > 0.9) { const h = o.rig.sp; if (h) h.arm = 0.35; } a.poseT = max(0, a.poseT - dt / 0.44);
  a.buck = L.led > 0.01 ? sin(L.step * lerp(1, 1.15, L.run)) * max(0.25, L.mv) * (L.mv > 0.1 ? 1 : 0.4) : 0; if (L.led > 0.5 && L.mv > 0.5 && Math.floor((L.step - 13 * dt) / PI) !== Math.floor(L.step / PI)) { add("hoof", 0.45, { x: o.x - f * 26 }); say("trot"); } else if (L.mv > 0.5 && L.walk && L.walkT > 0.4 && Math.floor((L.step - 8 * dt) / PI) !== Math.floor(L.step / PI)) say("clap");
  a.slimT -= dt; if (L.hide > 0.9 && a.slimT <= 0 && o.st === "idle") a.slimT = 3.4; a.slim = L.hide > 0.9 && a.slimT > 3.05 ? sin(PI * seg(3.4 - a.slimT, 0, 0.35)) * 0.95 : 0; /* 躲着的时候隔一会儿又侧一下 */
  a.emberT -= dt; if (L.low > 1.3 && a.emberT <= 0 && !down) { a.emberT = 0.55; add("ember", 0.8, { x: o.x + f * 9, y: o.y - 8 }); }
  const calm = o.st === "idle" && o.ground !== false && !down && !L.lord && !L.form && L.big < 0.1 && L.led < 0.1 && L.quiet > 0.6, c = runActs(a, o, dt, { ACTS, ORDER, calm, won: !!s.won });
  if (c) { if (c.id === "pose") { if (c.at(0.3)) say("drum"); if (c.at(0.5)) { say("gong"); add("pose", 0.9, { big: 0.94 }); } } else if (c.id === "slack") { if (c.at(0.12)) say("thin"); if (c.at(1.66)) say("flick"); } else if (c.id === "tease") { if (c.at(0.5) || c.at(1.2) || c.at(1.9)) say("clap"); } else if (c.id === "won") { if (c.fresh) { say("gong"); a.wonT = 0; } } }
  const won = c && c.id === "won"; a.wonT = won ? a.wonT + dt : max(0, a.wonT - dt * 3); { const u = a.wonT % 3.4, b = won && a.wonT > 0.9 ? smooth(seg(u, 1.1, 1.5)) * (1 - smooth(seg(u, 2.2, 2.7))) : 0; if (b > 0.5 && a.bow <= 0.5) say("bow"); a.bow = b; }
  /* 挨的打都记着：大招要倒着演 */
  a.lost = max(0, a.lost - dt); if (o.hp < a.hp - 0.5) { const n = (a.hp - o.hp) / max(1, o.max), l = a.log[a.log.length - 1]; if (l && a.an - l[0] < 0.08) l[1] += n; else a.log.push([a.an, n]); if (!a.lost && !down) { a.lost = 0.16; add("chip", 0.8, { y: o.y - 48, n: min(7, 3 + Math.round(n * 36)), dir: -f * 0.5 }); say("rip"); } } a.hp = o.hp; while (a.log.length && a.an - a.log[0][0] > 9) a.log.shift();
  /* 书页 */
  const pages = down ? 0 : s.pages; if (pages > a.pages) say(pages >= s.max ? "full" : "page" + min(5, pages)); if (pages < a.pages && s.penT > a.pen && !down) { const M = o.M || (o.mv && o.move ? o.mv("heavy") : null) || {}; a.rush = { t: 0, n: min(8, a.pages), f, an: a.an, R: M.rx || 85, hit: max(0.12, (M.a0 || 0.26) - (o.t || 0) + 0.05), gy }; say("press"); } a.pages = pages; a.pen = s.penT; if (a.rush && (a.rush.t += dt) > 0.62) a.rush = null; if (down) a.rush = null;
  /* 大招 */
  if (ua < 0.5 && ua < a.ua - 0.2 && !down) { const L = a.log.filter((l) => a.an - l[0] <= s.back + 0.1).slice(-4).reverse().map((l) => l[1]); a.log = []; a.show = { t: ua, x: o.x - f * 48, y: o.y, f, hits: L, hit: s.wrapT > 0 }; say(L.length ? "curtain" : "bow"); } a.ua = ua; if (a.show) { a.show.t += dt; if (s.wrapT > 0) a.show.hit = true; if (a.show.t > END + 0.05) a.show = null; }
  /* 护盾：提前没了 = 被打碎 */
  const wrap = down ? 0 : s.wrapT; if (wrap <= 0 && a.wrap > 0.2 && !down) { add("tear", 0.6); say("tear"); } a.wrap = wrap;
  /* 大招好了 */
  const ready = o.en >= 100 && !down && !(o.sealT > 0); if (ready && !a.ready) say("ready"); a.ready = ready; a.lit += ((ready ? 1 : 0) - a.lit) * (1 - Math.exp(-dt / 0.15));
  /* 出手：影子扑出去。用掉了书页的落笔扑出去的是小皮影人（rushFx），不再出大将 */
  const M = o.st === "attack" && !down ? o.M || (o.mv && o.move ? o.mv(o.move) : null) : null;
  if (M) { if (o.move !== a.mv || o.t < a.lt - 0.05) { a.cast = null; a.beat = false; } a.mv = o.move; a.lt = o.t; const a0 = M.a0 ?? 0.08, a1 = M.a1 ?? 0.16, hv = o.move === "heavy"; if (!a.cast && o.t >= a0 - 0.05 && o.t < a1 + 0.05) { a.cast = hv && a.rush ? {} : add("cast", a1 - a0 + (hv || o.move === "l3" || o.move === "l4" ? 0.36 : 0.28), { m: o.move, R: M.rx || 90, run: max(0.06, a1 - a0 + 0.03), air: !o.ground }); } if (a.cast && a.cast.t < a.cast.run) { a.cast.x = o.x; a.cast.y = o.y; } if (hv && !a.beat && o.t >= a1 - 0.02) { a.beat = true; if (o.ground) add("knock", 0.45, { x: o.x + f * min(M.rx || 85, 62), pow: !!a.rush }); } } else { a.mv = null; a.lt = 0; }
  if (o.st === "attack") { a.next = { l1: 1, dash: 1, air: 1, l2: 2 }[o.move] || 0; a.still = 0; } else if ((a.still += dt) > 0.9) a.next = 0;
  if (o.st !== a.st) {
    if (o.st === "dodge") { a.dash = add("dash", 1, { x0: o.x, cx: o.x, y: o.y }); say("dash"); } else if (a.st === "dodge" && a.dash) { a.dash.T = a.dash.t + 0.4; a.dash = null; }
    if (a.st === "plunge" && o.ground) { add("slam", 0.8, { R: R.slam || 120 }); say("slam"); }
    if (down && a.st !== "ko" && a.st !== "dead") { a.bed = { t: 0, f, x: o.x, gy }; add("chip", 0.8, { y: o.y - 50, n: 8, dir: 0 }); say("out"); }
  }
  for (const q of a.fx) if (q.k === "role" || q.k === "pose") { q.cx = o.x; q.cy = o.y; } if (a.dash) a.dash.cx = o.x; if (a.bed) { a.bed.t += dt; if (down) { a.bed.x = o.x; a.bed.gy = gy; } else if (a.bed.end == null) a.bed.end = a.bed.t; else if (a.bed.t > a.bed.end + 0.3) a.bed = null; }
  const j = o.jumps | 0; if (o.ground && !a.ground && o.st !== "dodge" && a.st !== "plunge" && L.touch < 0.5) add("land", 0.35); a.jumps = j;
  a.ground = o.ground; a.x = o.x; a.y = o.y; if (a.fx.length > 40) a.fx.splice(0, a.fx.length - 40); a.st = o.st; return a;
}
const world = (g, cam, f) => { g.save(); g.lineCap = g.lineJoin = "round"; if (cam) g.translate(-cam, 0); f(); g.restore(); };
const each = (g, a, L) => { for (const k of L) for (const q of a.fx) if (q.k === k) DRAW[k](g, q, clamp(q.t / q.T, 0, 1), a.P); };

/* 怪和对手都没画的时候先画 */
export function shadowBack(g, o, cam, R) { const a = tick(o, R); if (!a.show && !a.fx.length && !(a.wonT > 0)) return; world(g, cam, () => { if (a.show) showFx(g, a.show, a.P, o); if (a.wonT > 0.01) { const k = min(1, a.wonT * 1.4); drape(g, a.P, o.x, o.y - 118, k, a.an); curtainCall(g, a.P, o.x, o.y, o.face || 1, a.wonT, a.bow, a.an); } for (const q of a.fx) if (q.k === "slam") slamFx(g, q, q.t / q.T, a.P, false); }); }
/* 人画之前 */
export function shadowUnder(g, o, cam) {
  const a = o.shadowfx; if (!a) return; const P = a.P; world(g, cam, () => { if (a.bed) bedFx(g, a.bed, P); each(g, a, ["dash", "pose", "hoof", "land", "cast"]); if (o.hp <= 0) return; const x = o.x, y = o.y;
    glow(g, P.glow, x, y - 42, 54, 0.34); /* 皮影后面总有一点灯 */
    if (a.lit > 0.02) { const r = 41 + 1.5 * sin(a.an * 3.1), X = x - 4 * (o.face || 1), Y = y - 50; fade(g, 0.8 * a.lit, () => { glow(g, P.lamp[1], X, Y, r * 1.25, 0.85); g.fillStyle = P.lamp[0] + "3a"; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); ring(g, P.red[0], X, Y, r, 3.4, 1); ring(g, P.lamp[1], X, Y, r - 3, 1.1, 1); for (let i = 0; i < 8; i++) { const b = i * TAU / 8 + a.an * 0.25; plum(g, P.lamp[1], X + cos(b) * r, Y + sin(b) * r, 4, b); } }); } }); /* 大招好了：背后一盏圆灯 */
}
/* 人画完以后 */
export function shadowOver(g, o, cam) { const a = o.shadowfx; if (!a) return; world(g, cam, () => { if (a.rush) rushFx(g, a.rush, a.P, o); for (const q of a.fx) if (q.k === "slam") slamFx(g, q, q.t / q.T, a.P, true); each(g, a, ["role", "knock", "chip", "ember", "tear", "hit"]); }); }
