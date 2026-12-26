/* 尾声「一生」：从左一直走到右，西蒙就长大了，也老了。前面几幕的人站在路边，走过去的时候各说一句自己说过的话；
   走到尽头坐下，故事讲完；最后一个画面是喜灵接着缝那件衣服。
   改字只改这几处：EVENTS（路上浮出来的字）、PEOPLE 里的 say（路边的人说的，都是前几幕的原话；凯里从头到尾一句话也没说，所以没有）、LAST（坐下以后）、ENDING（结束语）。
   背景就是前几幕对话用的那些（ZONES），走到下一段，新的背景慢慢化出来。西蒙的样子在 AGES。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { CAST, sfx, clamp, hash, man, say, ease, grad, glow, stars, starRobe, throneSeat, temple2, arrow, backdrop, dimmed, lapRobe, testable } from "./story-kit.js?v=1798267748";

const D = Math.PI / 2;

export const scenes = [
  { type: "card", title: "第二时代 · 西蒙", lines: ["从大神殿工地上的孩子，", "到西帝国的皇帝。"] },
  { type: "level", id: "ximeng-life", name: "一生", hero: "ximeng", speed: 130, intro: "按着往右走。走着走着，西蒙就长大了，也老了。", tip: "一直往右走" },
];

function ximengLife() {
  const L = { length: 9500, startX: 120, unarmed: true, noHp: true, plats: [] };
  const CHAIR = 9060; /* 最后那把椅子：走到这里，镜头推近，西蒙坐上去 */
  const END = CHAIR - 6, ROBE_X = 1130 /* 普利斯把衣服给他 */, CROWN_X = 5790 /* 走到王座前面，戴上王冠 */, KAILI = 5120 /* 凯里的王座 */, SEAL = 8130 /* 披着星星的烬伊 */;
  /* 一段一段：[从哪, 到哪, 背景, 背景的开关, 地面 [颜色, 边, 花样, 花样的颜色]] */
  const ZONES = [
    [0, 900, "site-day", {}, ["#a8916c", "#cdb78e", "stone", "#8c7654"]],
    [900, 1500, "temple-gate", {}, ["#1e1d26", "#45434f", "stone", "#34323f"]],
    [1500, 2050, "site-night", {}, ["#17131a", "#4a2e26", "stone", "#2e2228"]],
    [2050, 2650, "cell", {}, ["#2e2a36", "#4a4452", "tile", "#1f1c26"]],
    [2650, 3250, "court", {}, ["#9a8f76", "#b8ac8c", "tile", "#857a64"]],
    [3250, 3750, "gate-night", {}, ["#34344a", "#4c4d68", "tile", "#28283a"]],
    [3750, 4330, "camp-night", {}, ["#2a2a38", "#404054", "grass", "#39405a"]],
    [4330, 4780, "forest", {}, ["#141d20", "#26343a", "grass", "#22343a"]],
    [4780, 5320, "throne", { bare: 1 }, ["#332a36", "#574858", "carpet", "#6a2630"]],
    [5320, 6120, "throne-day", { bare: 1 }, ["#8a7c74", "#b8a894", "carpet", "#3d6a4a"]],
    [6120, 6920, "valley", {}, ["#927a58", "#bfa478", "crack", "#6c5a40"]],
    [6920, 7720, "corridor", {}, ["#2c2024", "#5a3630", "tile", "#1a1216"]],
    [7720, 8320, "ash", { seal: -99, bare: 1 }, ["#241820", "#4a3a4c", "crack", "#3a2a3c"]],
    [8320, 9900, "dusk"],
  ];
  /* 浮出来的事：走到这里就出现 */
  const EVENTS = [
    { x: 200, text: "西工的儿子，在大神殿的工地上长大。" },
    { x: 960, text: "神殿塌下来那天，太子普利斯用百衲衣裹住了他。" },
    { x: 1560, text: "父亲带着工人起义，死在了火光里。" },
    { x: 2110, text: "他被押进王城新分城，看守是戴面具的高尔德。" },
    { x: 2710, text: "他认识了闲材，还有一个怎么也看不透的喜灵。" },
    { x: 3310, text: "出逃那夜，高尔德装作没看见。" },
    { x: 3810, text: "火焰神殿送来物资，救归收治他这边的伤者。" },
    { x: 4390, text: "闲材烧掉名册，替他走进了伏击。" },
    { x: 4840, text: "在新分城的宫殿里，他一箭射死了凯里。" },
    { x: 5380, text: "西帝国建立。老工头和费尔成了开国大臣。" },
    { x: 5740, text: "他登上了王位。" },
    { x: 5970, text: "那件百衲衣，他收着，不再穿。" },
    { x: 6180, text: "远征沙漠金国，在枯荣谷吃了败仗。" },
    { x: 6590, text: "他求喜灵复活闲材。喜灵做不到，两人吵翻了。" },
    { x: 6980, text: "他用潮琳的死引烬伊出来，埋伏失败了。" },
    { x: 7400, text: "那一夜，高尔德护着他死了。" },
    { x: 7780, text: "喜灵回到他身边，两人用星之书封印了烬伊。" },
  ];
  /* 坐上椅子以后一句一句出来：每出一句，四周暗一圈，西蒙的眼睛闭上一点 */
  const LAST = [
    "走到这里，他累了，在椅子上坐了下来。",
    "最后那五年，身边的旧人都不在了。",
    "闲材走了，高尔德走了，一个一个都走在了他前面。",
    "争了一辈子，到最后，他学会了放手。",
    "喜灵来看他。",
    "他把那件百衲衣交给了喜灵。",
    "「还没缝完……你接着缝吧。」",
    "他闭上了眼睛。",
  ];
  /* 第几句（从 0 数）：旧人站在后面、一个一个走远 / 摘下王冠 / 喜灵走进来 / 喜灵接过衣服 */
  const OLD_LINE = 1, CROWN_LINE = 3, XILING_LINE = 4, ROBE_LINE = 5;
  const ENDING = ["西蒙 · 完", "那件衣服到了喜灵手里，还在一直缝下去。"];
  const GAP = 3.7, FIRST = 2.8; /* 每句隔几秒；坐下以后第一句什么时候出来 */
  /* 路边站着的人。say = 走近了说的话；then = 说完换成谁；away = 背过身去；walk = 说完往前走（每秒多少）；fade = 说完就不见了；r = 离多近就开口 */
  const PEOPLE = [
    { id: "xigong", x: 430, say: "你帮什么忙。" },
    { id: "pulis", x: ROBE_X + 34, say: "裹紧了，别松手。", then: "pulisPlain", face: -1 },
    { id: "workerA", x: 1830, walk: 70, face: 1, wait: 1.2 }, { id: "xigong", x: 1760, say: "听话。", walk: 70 }, { id: "workerB", x: 1880, walk: 70, face: 1, wait: 0.8 },
    { id: "gaoerde", x: 2360, say: "吃。" },
    { id: "xiancai", x: 2930, say: "我只写看见的。" }, { id: "xiling", x: 3050, say: "那我呢？我呢？" },
    { id: "gaoerde", x: 3520, away: true, say: "猫。" },
    { id: "chaolin", x: 4040, say: "躺下了都一样。", pose: "kneel", face: 1 }, { id: "soldierWest", x: 4092, pose: "lie", face: -1, eyes: 0 },
    { id: "xiancaiRobe", x: 4560, say: "借一下。", walk: 64 },
    { id: "kaili", x: 5120, up: 11, face: -1, pose: "seat", r: 236 },
    { id: "feier", x: 5480, say: "国号写什么？" }, { id: "minister", x: 5640, say: "西工的西。" },
    { id: "soldierWest", x: 5706, pose: "kneel", face: 1 }, { id: "soldierWest", x: 5880, pose: "kneel", face: -1 },
    { id: "soldierWest", x: 6290, pose: "lie", face: 1, eyes: 0 }, { id: "gaoerdeOld", x: 6420, say: "后面没有路。" }, { id: "soldierWest", x: 6520, pose: "lie", face: -1, eyes: 0 },
    { id: "xiling", x: 6750, say: "……我不会。", fade: true },
    { id: "jinyi", x: 7150, say: "我要他们回来。" },
    { id: "gaoerdeOld", x: 7510, say: "站我后面！", pose: "shield", face: 1 },
    { id: "xiling", x: 7930, say: "在呀！" }, { id: "jinyi", x: 8130, pose: "sit", face: -1, eyes: 0 },
  ];
  /* 长大、变老：走到哪里换成哪个样子（CAST 里的名字）；bow = 手里拿着弓。闲材借走衣服那一段，西蒙身上没有百衲衣 */
  const AGES = [{ x: 0, id: "ximeng" }, { x: ROBE_X, id: "ximengRobe" }, { x: 2050, id: "ximengTeen" }, { x: 3750, id: "ximengAdult", bow: true }, { x: 4560, id: "ximengBare", bow: true }, { x: 4780, id: "ximengAdult", bow: true },
    { x: 5320, id: "ximengKing" }, { x: CROWN_X, id: "ximengEmperor" }, { x: 6920, id: "ximengOld" }];

  let t, shown, people, moved, seq, speed0, age, size, cur, prev, fade, zoneT, snap, want, shot;
  const zoneAt = (x) => { const i = ZONES.findIndex((z) => x < z[1]); return i < 0 ? ZONES.length - 1 : i; };
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, "0")).join("");
  function grow(x, now) {
    const H = L.hero; if (!H) return; const a = AGES.reduce((q, r) => (x >= r.x ? r : q)), d = CAST[a.id];
    if (age !== a.id) { age = a.id; H.fig = d.fig; H.crown = !!d.crown; H.weapon = a.bow ? "bow" : undefined; Object.assign(H.colors, d.colors); size = d.scale || 1; }
    H.scale = now ? size : H.scale + (size - H.scale) * 0.05;
  }
  L.init = (env) => {
    t = 0; shown = []; moved = false; seq = null; speed0 = L.hero && L.hero.stats ? L.hero.stats.speed : null; age = null; shot = 0; zoneT = 0; fade = 1; prev = -1; cur = zoneAt(env.P.x); want = false;
    for (const e of EVENTS) e.on = false; if (L.onCine) L.onCine(false);
    people = PEOPLE.map((p, i) => ({ ...p, now: p.id, rig: {}, seed: hash(i + 3) * 4, dx: 0, sayT: -1, a: 1, zone: zoneAt(p.x) }));
    grow(env.P.x, true);
  };
  /* 最后一段的时间线：坐下 → 一句一句 → 全黑 → 喜灵在缝衣服、结束语 → 过关 */
  const lineAt = (i) => FIRST + i * GAP, blackAt = () => lineAt(LAST.length - 1) + GAP + 0.4, doneAt = () => blackAt() + 9.5;
  L.update = (dt, env) => {
    const P = env.P; t += dt; if (env.S.lvDone) return;
    if (P.x > L.startX + 30) moved = true;
    if (seq) {
      const was = seq.t; seq.t += dt; const hit = (i, o = 0) => was < lineAt(i) + o && seq.t >= lineAt(i) + o;
      if (hit(CROWN_LINE, 1.7)) sfx.land(); if (hit(XILING_LINE)) sfx.joy(); if (hit(ROBE_LINE, 0.4)) sfx.bless();
      if (L.hero && L.hero.stats) L.hero.stats.speed = 0; /* 坐下了，不再往前走 */
      if (seq.t >= doneAt()) { if (L.hero && L.hero.stats && speed0 != null) L.hero.stats.speed = speed0; env.win(); }
      return;
    }
    const z = zoneAt(P.x); zoneT += dt; if (z !== cur) { prev = cur; cur = z; fade = 0; zoneT = 0; want = true; } else fade = Math.min(1, fade + dt / 0.9);
    if (ZONES[cur][2] === "temple-gate") { if (zoneT > 0.8 && zoneT < 3) env.shake(4.5); if (zoneT > 0.8 && zoneT - dt <= 0.8) sfx.rumble(); }
    const old = age; grow(P.x); if (old !== age && age === "ximengRobe") { env.burst(P.x, P.y - 40, "#ffe2a0", 18, 170); sfx.bless(); } if (old !== age && age === "ximengEmperor") { env.burst(P.x, P.y - 80, "#f3d27a", 20, 190); sfx.bless(); }
    for (const p of people) {
      if (p.zone !== cur) continue; const near = P.x > p.x - (p.r || 118);
      if (p.sayT < 0 && near) { p.sayT = 0; if (p.say) { sfx.tap(); for (const q of people) if (q !== p && q.sayT >= 0) q.sayT = Math.max(q.sayT, 2.8); } } /* 一次只留一句，前一句马上淡掉 */ if (p.sayT >= 0) p.sayT += dt;
      if (p.then && P.x >= ROBE_X) p.now = p.then;
      if (p.walk && p.sayT > (p.wait || 1.5)) p.dx += p.walk * dt * Math.min(1, p.sayT - (p.wait || 1.5) + 0.2);
      if (p.fade && p.sayT > 2.6) p.a = Math.max(0, p.a - dt * 2.2);
      if (p.id === "kaili" && p.sayT > 1.1 && !shot) { shot = 0.001; sfx.shoot(); }
    }
    if (shot) shot += dt;
    for (const e of EVENTS) if (!e.on && P.x >= e.x) { e.on = true; shown.push({ text: e.text, t: 0 }); }
    for (const s of shown) s.t += dt; if (shown.length > 3) shown.shift();
    if (P.x >= END) { seq = { t: 0, sx: P.x - env.cam, cam: env.cam }; if (L.onCine) L.onCine(true); }
  };
  /* 站长跳转：路上每一句、坐上椅子、椅子上的每一句 */
  L.points = [{ name: "开头", x: L.startX }, ...EVENTS.map((e) => ({ name: e.text, x: e.x })), { name: "走到椅子，坐下", seat: -1 }, ...LAST.map((s, i) => ({ name: "椅子上：" + s, seat: i })), { name: "结束语", seat: LAST.length }];
  L.jump = (pt) => {
    const env = L._env; if (!env) return; const P = env.P; moved = true; P.vx = 0;
    if (pt.seat == null) {
      if (seq && L.onCine) L.onCine(false); seq = null; if (L.hero && L.hero.stats && speed0 != null) L.hero.stats.speed = speed0;
      P.x = Math.max(L.startX, pt.x - 12); cur = zoneAt(P.x); prev = -1; fade = 1; zoneT = 0; shot = 0;
      for (const e of EVENTS) e.on = e.x < P.x; shown = EVENTS.filter((e) => e.on).slice(-2).map((e) => ({ text: e.text, t: 5 }));
      for (const p of people) { p.sayT = -1; p.dx = 0; p.a = 1; p.now = p.id; } grow(P.x, true);
    } else {
      P.x = END; grow(END, true); cur = ZONES.length - 1; fade = 1; for (const e of EVENTS) e.on = true; shown = [];
      seq = { t: pt.seat < 0 ? 0 : pt.seat >= LAST.length ? blackAt() - 0.2 : Math.max(0, lineAt(pt.seat) - 0.2), sx: env.W / 2, cam: CHAIR - env.W / 2 }; if (L.onCine) L.onCine(true);
    }
  };
  L.debug = () => ({ EVENTS, LAST, END, shown, hero: L.hero, seq, cur, fade, people, doneAt: doneAt() }); /* 测试用 */

  /* ---------- 地面：跟着脚一起走（背景走得慢一点，像远处） ---------- */
  function land(ctx, env, Z) {
    const { W, H, GROUND: G, cam } = env, [col, edge, kind, c2] = Z[4]; ctx.fillStyle = col; ctx.fillRect(0, G, W, H - G + 1); ctx.fillStyle = edge; ctx.fillRect(0, G, W, 1.6);
    const each = (n, fn) => { for (let i = Math.floor((cam - n) / n); i * n < cam + W + n; i++) fn(i * n - cam, hash(i + 7), i); };
    ctx.fillStyle = c2; ctx.strokeStyle = c2; ctx.lineWidth = 1.4;
    if (kind === "stone") each(38, (x, q, i) => { ctx.beginPath(); ctx.ellipse(x + q * 24, G + 8 + hash(i + 40) * 22, 4 + q * 6, 1.6 + q * 1.6, 0, 0, 7); ctx.fill(); });
    else if (kind === "tile" || kind === "carpet") {
      if (kind === "carpet") { ctx.fillStyle = c2; ctx.fillRect(0, G + 5, W, 12); ctx.fillStyle = "#c9a24c"; ctx.fillRect(0, G + 5, W, 1.2); ctx.fillRect(0, G + 15.8, W, 1.2); ctx.strokeStyle = "rgba(0,0,0,0.2)"; }
      ctx.beginPath(); each(66, (x) => { ctx.moveTo(x, G + (kind === "carpet" ? 17 : 1)); ctx.lineTo(x - 9, G + 30); }); ctx.moveTo(0, G + 30); ctx.lineTo(W, G + 30); ctx.stroke();
    } else if (kind === "grass") { ctx.beginPath(); each(9, (x, q, i) => { const hh = 3 + q * 7, s = Math.sin(t * 1.3 + i * 0.7) * 1.4; ctx.moveTo(x + q * 6, G + 1); ctx.lineTo(x + q * 6 + s, G - hh); }); ctx.stroke(); each(52, (x, q, i) => { ctx.beginPath(); ctx.ellipse(x + q * 30, G + 9 + hash(i + 40) * 18, 6 + q * 7, 1.6, 0, 0, 7); ctx.fill(); }); }
    else each(84, (x, q, i) => { ctx.beginPath(); let px = x + q * 40, py = G + 4 + hash(i + 9) * 8; ctx.moveTo(px, py); for (let j = 0; j < 4; j++) { px += 7 + hash(i * 5 + j) * 11; py += (hash(i * 7 + j) - 0.36) * 9; ctx.lineTo(px, py); } ctx.stroke(); });
    const g = ctx.createLinearGradient(0, G, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.45)"); ctx.fillStyle = g; ctx.fillRect(0, G, W, H - G + 1);
  }
  /* 最后的黄昏：草坡、远处的第二代神殿，天一点一点黑下来，星星出来。k = 黑了多少（0~1） */
  function dusk(ctx, W, H, G, cam, k, front) {
    if (!front) {
      ctx.save(); ctx.translate(0, G);
      grad(ctx, W, -G, 0, [[0, mix("#34315f", "#060a1e", k)], [0.52, mix("#a3617a", "#141c48", k)], [0.82, mix("#e59a68", "#343a72", k)], [1, mix("#f6cf8e", "#4d4a7c", k)]]);
      if (k > 0.05) { ctx.save(); ctx.globalAlpha = clamp(k * 1.2, 0, 1); stars(ctx, W, G, t, Math.round(W * G / 3400), 0.8); ctx.restore(); }
      const sx = W * 0.72 - (cam - 8300) * 0.03, sy = -26 + k * 62; glow(ctx, sx, sy, 190, "255,206,140", 0.5 * (1 - k * 0.9)); if (k < 0.8) { ctx.fillStyle = mix("#ffe9ba", "#f0a070", k); ctx.beginPath(); ctx.arc(sx, sy, 27, 0, 7); ctx.fill(); }
      for (let i = 0; i < 7; i++) { const x = ((hash(i + 3) * W * 1.4 + t * (1.2 + i * 0.3) - cam * 0.02) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2, y = -G * 0.18 - hash(i + 9) * Math.min(G * 0.4, 190); ctx.fillStyle = `rgba(255,214,186,${0.2 * (1 - k * 0.8)})`; ctx.beginPath(); ctx.ellipse(x, y, 60 + hash(i) * 70, 3.4 + hash(i + 5) * 3, 0, 0, 7); ctx.ellipse(x + 26, y + 6, 44 + hash(i + 2) * 40, 2.6, 0, 0, 7); ctx.fill(); }
      const hill = (base, amp, col, sp, seed) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-4, 6); for (let x = -4; x <= W + 16; x += 16) { const wx = x + cam * sp; ctx.lineTo(x, base - amp * (0.5 + 0.34 * Math.sin(wx * 0.009 + seed) + 0.16 * Math.sin(wx * 0.021 + seed * 2.3))); } ctx.lineTo(W + 16, 6); ctx.fill(); };
      hill(-26, 74, mix("#8d6a86", "#1f2650", k), 0.05, 1.2); temple2(ctx, W * 0.24 - (cam - 8300) * 0.05, -42, 0.74, 1, mix("#765572", "#1a2048", k), "#000", t, k > 0.3);
      hill(-10, 50, mix("#75605f", "#1a213f", k), 0.12, 4.1); hill(0, 24, mix("#6b6b48", "#1a2636", k), 0.24, 2.6);
      ctx.restore();
      const g = ctx.createLinearGradient(0, G - 4, 0, H); g.addColorStop(0, mix("#7f7f4c", "#1d2c38", k)); g.addColorStop(0.4, mix("#5d6338", "#141f2a", k)); g.addColorStop(1, mix("#33381f", "#0a1018", k)); ctx.fillStyle = g; ctx.fillRect(0, G - 1, W, H - G + 2);
    }
    /* 草：一根一根跟着风摆；front = 挡在脚前面的几根 */
    const n = front ? 17 : 6, col = front ? [mix("#8f8f50", "#22323c", k)] : [mix("#93934f", "#25363e", k), mix("#b3a860", "#2d3f46", k)];
    col.forEach((c, j) => { ctx.strokeStyle = c; ctx.lineWidth = front ? 1.8 : 1.3; ctx.beginPath(); for (let i = Math.floor((cam - 20) / n); i * n < cam + W + 20; i++) { if (i % col.length !== j && col.length > 1) continue; const q = hash(i + (front ? 500 : 3)), x = i * n - cam + q * 5, hh = (front ? 9 : 6) + q * (front ? 11 : 13), s = Math.sin(t * 1.2 + (i * n) * 0.021) * 2.6 + Math.sin(t * 2.7 + i) * 0.8, y = front ? G + 7 + hash(i + 11) * 5 : G + 1; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * 0.3, y - hh * 0.6, x + s + 1.6, y - hh); } ctx.stroke(); });
    if (!front && k > 0.2) for (let i = 0; i < 16; i++) { const a = clamp((k - 0.2) * 1.6, 0, 1) * Math.max(0, Math.sin(t * (0.7 + hash(i) * 0.8) + i * 1.9)); if (a < 0.03) continue; const wx = hash(i + 21) * (W + 200) + Math.sin(t * 0.4 + i) * 22, x = ((wx - cam * 0.9) % (W + 80) + W + 80) % (W + 80) - 40, y = G - 8 - hash(i + 5) * 62 - Math.sin(t * 0.6 + i * 2) * 8; glow(ctx, x, y, 9, "226,255,150", 0.6 * a); ctx.fillStyle = `rgba(244,255,196,${a})`; ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8); } /* 萤火虫 */
  }
  const night = (x) => clamp((x - 8420) / 1500, 0, 0.44); /* 走到椅子的时候天黑了一小半 */
  function person(ctx, env, p, x, k, a) {
    const { GROUND: G, P } = env, faceTo = P.x < p.x + p.dx ? -1 : 1, going = p.walk && p.sayT > (p.wait || 1.5), face = p.away ? (faceTo > 0 ? -1 : 1) : going ? 1 : p.face || faceTo;
    const dead = p.id === "kaili" && shot > 0.12, pose = dead ? { y: 12, lean: 0.16, head: 0.5, fl1: 0.05, fl2: D, bl1: 0.18, bl2: D + 0.05, fa1: D - 0.1, fa2: D + 0.1, ba1: D + 0.1, ba2: D } : p.pose, y = G - (p.up || 0) * k;
    dimmed(ctx, x, y, k, 0, (g) => man(g, p.now, x, y, { k, face, pose, eyes: dead ? 0 : p.eyes, anim: t * (going ? 0.9 : 1) + p.seed, rig: p.rig, st: going ? "run" : "idle", vx: going ? 90 : 0 }), a);
    if (p.id === "kaili" && shot) { const q = clamp(shot / 0.12, 0, 1), ax = lerp(-190, -9, q); arrow(ctx, x + ax * k, y - 44 * k, 0.02, "#e8dcc0", 26); }
  }
  /* 路边的东西：跟着自己那一段一起化出来、淡掉 */
  function prop(ctx, env, wx, draw) { const z = zoneAt(wx), a = cur === z ? fade : prev === z ? 1 - fade : 0, x = wx - env.cam; if (a <= 0 || x < -110 || x > env.W + 110) return; ctx.save(); ctx.globalAlpha = a; draw(ctx, x); ctx.restore(); }
  const alphaOf = (p) => (p.zone === cur ? fade : p.zone === prev ? 1 - fade : 0) * p.a;
  function paint(ctx, env, i) {
    const { W, H, GROUND: G, P, cam } = env, Z = ZONES[i], span = Z[1] - Z[0], u = 1.14, q = 0.26, ws = W + span * q; if (Z[2] === "dusk") { dusk(ctx, W, H, G, cam, night(P.x)); return; }
    const gate = Z[2] === "temple-gate", fx = { ...Z[3], u }; if (gate) fx.collapseT = i === cur ? Math.max(-1, zoneT - 0.8) : 9;
    ctx.save(); ctx.translate(-q * clamp(P.x - Z[0], 0, span), 0); backdrop(Z[2], ctx, ws, H, G, t, fx); ctx.restore(); land(ctx, env, Z);
  }
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env;
    if (seq && seq.t > 2.4) { ctx.fillStyle = "#05060c"; ctx.fillRect(0, 0, W, H); return; } /* 全被椅子那一幕盖住了，不用画 */
    if (want && prev >= 0) { /* 换背景：把旧的拍一张下来，盖在新的上面慢慢淡掉 */
      want = false; paint(ctx, env, prev); const c = ctx.canvas; snap = snap || document.createElement("canvas"); snap.width = c.width; snap.height = c.height; snap.getContext("2d").drawImage(c, 0, 0);
    }
    paint(ctx, env, cur);
    if (fade < 1 && snap && snap.width === ctx.canvas.width && snap.height === ctx.canvas.height) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - ease(fade); ctx.drawImage(snap, 0, 0); ctx.restore(); }
    prop(ctx, env, KAILI, (g, x) => { g.translate(0, G); throneSeat(g, x, undefined, shot > 0.12); });
    prop(ctx, env, CROWN_X + 10, (g, x) => { g.translate(0, G); throneSeat(g, x, { step: "#a89c94", pilL: "#cfc4b4" }); });
    prop(ctx, env, 6020, (g, x) => box(g, x, G)); /* 收着百衲衣的箱子 */
    prop(ctx, env, SEAL, (g, x) => { const m = 0.86 + 0.14 * Math.sin(t * 1.3); glow(g, x, G - 40, 78, "255,238,180", 0.34 * m); starRobe(g, (u, v) => [x + (u - 0.5) * 84, G - 4 - v * 92], 7, m, 1.7, 13); g.fillStyle = "#e9dfc4"; g.fillRect(x - 34, G - 3.4, 16.4, 3.4); g.fillStyle = "#26305e"; g.fillRect(x - 35, G - 5, 18, 2); g.fillRect(x - 35, G - 0.4, 18, 1.6); g.fillRect(x - 35, G - 5, 2.2, 6); }, true); /* 星星披在烬伊身上，书合着放在脚边 */
    for (const p of people) { const a = alphaOf(p), x = p.x + p.dx - cam; if (a <= 0 || x < -90 || x > W + 90) continue; person(ctx, env, p, x, 1, a); }
    if (CHAIR - cam < W + 60) { ctx.save(); ctx.translate(CHAIR - cam, G); drawChair(ctx); ctx.restore(); }
  };
  L.drawFront = (ctx, env) => {
    const { W, GROUND: G, cam, P, H } = env; if (seq && seq.t > 2.4) return;
    if (ZONES[cur][2] === "dusk") dusk(ctx, W, H, G, cam, night(P.x), true);
    if (seq) return;
    for (const p of people) { if (!p.say || p.sayT < 0 || p.zone !== cur) continue; const a = Math.min(clamp(p.sayT / 0.25, 0, 1), clamp((3.2 - p.sayT) / 0.6, 0, 1)); if (a <= 0) continue;
      const hh = (p.pose === "kneel" ? 74 : p.pose === "seat" ? 116 : 98) * (CAST[p.now].scale || 1); say(ctx, clamp(p.x + p.dx - cam, 74, W - 74), G - hh, p.say, a); }
  };
  L.drawOver = (ctx, env) => {
    const { W, H, GROUND: G } = env;
    if (!seq || seq.t < 2.4) { /* 边上暗一点，像回忆；上面压一道，字才看得清 */
      const g = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.75); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.42)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const y = textY(W, H) + 46, q = ctx.createLinearGradient(0, 0, 0, y); q.addColorStop(0, "rgba(8,6,16,0.66)"); q.addColorStop(0.62, "rgba(8,6,16,0.5)"); q.addColorStop(1, "rgba(8,6,16,0)"); ctx.fillStyle = q; ctx.fillRect(0, 0, W, y);
    }
    if (seq) closeUp(ctx, env, G);
  };

  /* ---------- 零件：装衣服的箱子、摇椅、王冠、坐姿 ---------- */
  function box(ctx, x, G) {
    ctx.save(); ctx.translate(x, G); ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 2, 32, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#5e3f28"; ctx.fillRect(-26, -46, 52, 5); ctx.fillStyle = "#4a3020"; ctx.beginPath(); ctx.moveTo(-26, -22); ctx.lineTo(-24, -45); ctx.lineTo(24, -45); ctx.lineTo(26, -22); ctx.fill(); /* 掀开的盖子 */
    const R = ["#b5533c", "#d9b25a", "#5b7f8c", "#8a9a5b", "#c98a5a", "#6d5a86"]; for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { ctx.fillStyle = R[(i + r * 2) % 6]; ctx.fillRect(-21 + i * 7, -30 + r * 5, 7.3, 5.3); } ctx.strokeStyle = "rgba(243,231,201,0.8)"; ctx.lineWidth = 0.8; ctx.setLineDash([2, 1.8]); ctx.strokeRect(-21, -30, 42, 10); ctx.beginPath(); ctx.moveTo(-21, -25); ctx.lineTo(21, -25); ctx.stroke(); ctx.setLineDash([]); /* 叠好的百衲衣 */
    ctx.fillStyle = "#7a5434"; ctx.fillRect(-26, -21, 52, 22); ctx.fillStyle = "#c9a24c"; ctx.fillRect(-26, -21, 52, 2); ctx.fillRect(-3.4, -16, 6.8, 8); ctx.fillStyle = "#3a2618"; ctx.fillRect(-1, -13, 2, 3.4); ctx.restore();
  }
  function drawChair(ctx) { /* 一把旧摇椅（原点 = 椅子正下方的地面，面朝右）：底下两根弯的摇杆，高靠背往后斜 */
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.beginPath(); ctx.ellipse(0, 2, 30, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#3c2818"; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(-26, -7); ctx.quadraticCurveTo(0, 4.6, 25, -5); ctx.stroke();
    ctx.strokeStyle = "#5a3e28"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-13, -17); ctx.moveTo(12, -1.6); ctx.lineTo(12, -17); ctx.moveTo(-13, -17); ctx.lineTo(15, -17); ctx.moveTo(-13, -17); ctx.lineTo(-21, -63); ctx.stroke();
    ctx.strokeStyle = "#76533a"; ctx.lineWidth = 1.8; for (let i = 1; i <= 4; i++) { const k = i / 5; ctx.beginPath(); ctx.moveTo(-12.6 - 8 * k, -17 - 46 * k); ctx.lineTo(-8.4 - 8 * k, -17 - 46 * k + 2.6); ctx.stroke(); }
    ctx.strokeStyle = "#5a3e28"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-16, -34); ctx.quadraticCurveTo(0, -36, 13, -30); ctx.lineTo(13, -17); ctx.stroke(); ctx.restore();
  }
  function drawCrown(ctx, x, y, r) { /* 王冠（原点 = 王冠底边中间） */
    ctx.save(); ctx.translate(x, y); ctx.rotate(r || 0); ctx.fillStyle = "#e8c45a"; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-9.6, -8.6); ctx.lineTo(-4.6, -4); ctx.lineTo(0, -11); ctx.lineTo(4.6, -4); ctx.lineTo(9.6, -8.6); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#b8903a"; ctx.fillRect(-9, -2.4, 18, 2.4); ctx.fillStyle = "#3fbf7f"; ctx.beginPath(); ctx.arc(0, -4.4, 1.5, 0, 7); ctx.fill(); ctx.restore();
  }
  /* k = 0 站着，1 坐好；up：0 手搭在膝盖上，1 举到头顶（摘王冠） */
  const sitPose = (k, eyes, up) => ({ y: 12 * k, lean: lerp(0, 0.08, k), head: lerp(0, 0.08, k) + (1 - eyes) * 0.24, fl1: lerp(D - 0.12, 0.05, k), fl2: lerp(D + 0.02, D, k), bl1: lerp(D + 0.14, 0.18, k), bl2: lerp(D + 0.12, D + 0.05, k),
    fa1: lerp(lerp(D - 0.2, D - 0.25, k), -1.15, up), fa2: lerp(lerp(D - 0.75, 0.4, k), -1.75, up), ba1: lerp(lerp(D + 0.25, D - 0.1, k), -1.3, up), ba2: lerp(lerp(D + 0.05, 0.5, k), -1.9, up) });

  /* ---------- 镜头推近椅子：西蒙坐下，旧人站在后面一个一个走远，喜灵来接过衣服；全黑以后喜灵一个人接着缝 ---------- */
  const rigs = { xm: {}, xl: {}, end: {} }, OLD = [{ id: "xiancai", x: -36, o: 0 }, { id: "gaoerdeOld", x: 46, o: 1 }, { id: "pulisPlain", x: -60, o: 2 }, { id: "xigong", x: 76, o: 3 }];
  function closeUp(ctx, env, G) {
    const { W, H } = env, T = seq.t, n = LAST.reduce((c, _, i) => c + (T >= lineAt(i) ? 1 : 0), 0), dk = clamp((T - lineAt(Math.max(0, n - 1))) / 1.2, 0, 1), dark = n ? (n - 1 + dk) / LAST.length : 0; /* 天黑到哪一步 */
    const zk = ease(clamp(T / 2.4, 0, 1)), Z = lerp(1, clamp(Math.min((H * 0.5) / 88, W / 152), 1.5, 3.3), zk), zb = lerp(1, 1 + (Z - 1) * 0.3, zk), cx = lerp(seq.sx + 6, W / 2 - 15 * Z, zk), wide = clamp(W / Z / 150, 1, 1.8), cy = lerp(G, H * (H < 520 ? 0.88 : 0.8), zk), bk = clamp((T - blackAt()) / 1.6, 0, 1);
    if (bk < 1) {
      ctx.save(); ctx.globalAlpha = clamp(T / 0.3, 0, 1); ctx.save(); ctx.scale(zb, zb); dusk(ctx, W / zb, H / zb, cy / zb, seq.cam, lerp(0.44, 1, dark)); ctx.restore();
      if (dark > 0.5) { const a = clamp((dark - 0.5) * 2, 0, 1), sw = Math.min(W * 0.5, 260), sy = H < 520 ? H * 0.3 : H * 0.36; starRobe(ctx, (u, v) => [W * (W < 600 ? 0.5 : 0.7) + (u - 0.5) * sw, sy - (v - 0.5) * sw * 0.62], 7, a * 0.55, 1.7, 13); } /* 天上那件衣服 */
      ctx.translate(cx, cy); ctx.scale(Z, Z);
      /* 旧人：站在后面的草坡上，淡淡的，一个一个走远 */
      const oT = T - lineAt(OLD_LINE); if (oT > 0) for (const o of OLD) { const go = T - lineAt(OLD_LINE + 1) - o.o * 0.95, a = clamp(oT / 1.2, 0, 1) * (go > 0 ? 1 - clamp(go / 1.7, 0, 1) : 1), x = o.x * wide + (go > 0 ? go * 17 : 0); if (a > 0) dimmed(ctx, x, -7, 0.8, 0.36, (g) => man(g, o.id, x, -7, { k: 0.8, face: go > 0 ? 1 : x < 0 ? 1 : -1, anim: t * 0.8 + o.o, rig: rigs[o.id] || (rigs[o.id] = {}), st: go > 0 ? "run" : "idle", vx: go > 0 ? 70 : 0 }), a * 0.76, "255,226,170"); }
      const rock = Math.sin(T * 1.3) * 0.042 * (1 - dark * 0.85), sitK = ease(clamp((T - 0.7) / 1.3, 0, 1)), eyes = n >= LAST.length ? clamp(1 - (T - lineAt(LAST.length - 1)) / 1.5, 0, 1) : lerp(1, 0.35, dark);
      const cT = T - lineAt(CROWN_LINE) - 0.3, up = cT > 1.2 ? 1 - ease(clamp((cT - 1.2) / 1, 0, 1)) : ease(clamp(cT / 1.1, 0, 1)), on = cT < 1.1, rT = T - lineAt(ROBE_LINE) - 0.4, rk = clamp(rT / 0.9, 0, 1);
      ctx.save(); ctx.rotate(rock); drawChair(ctx);
      const me = on ? CAST.ximengOld : CAST.ximengLast; man(ctx, { ...me, scale: 0.95 }, -2, 0, { face: 1, pose: sitPose(sitK, eyes, cT > 0 ? up : 0), eyes, anim: t * 0.4, rig: rigs.xm });
      if (rk < 1) { ctx.save(); ctx.globalAlpha *= clamp((T - 1.9) / 0.8, 0, 1) * (1 - rk); ctx.translate(-2, 0); lapRobe(ctx, t, false); ctx.restore(); } ctx.restore();
      if (cT >= 1.1) { const q = ease(clamp((cT - 1.1) / 0.8, 0, 1)); drawCrown(ctx, lerp(11, 31, q), lerp(-82, 1, q) - Math.sin(q * Math.PI) * 12, q * 0.22); } /* 王冠放到了草地上 */
      const xT = T - lineAt(XILING_LINE), xk = clamp(xT / 1.5, 0, 1); if (xT > 0) { const x = lerp(128, 66, ease(xk)), sit = xT > 1.9; if (rT > 0 && rT < 1.4) glow(ctx, lerp(20, x - 4, ease(rk)), -30, 34, "255,232,160", 0.7 * (1 - rT / 1.4)); man(ctx, rk >= 0.7 ? "xilingRobe" : "xiling", x, 0, { face: -1, pose: xk < 1 ? undefined : sit ? "sit" : undefined, anim: t, rig: rigs.xl, st: xk < 1 ? "run" : "idle", vx: xk < 1 ? -90 : 0 }); }
      ctx.restore();
      const r1 = Math.max(W, H) * lerp(1, 0.2, dark), vg = ctx.createRadialGradient(cx + 14 * Z, cy - 34 * Z, r1 * 0.3, cx + 14 * Z, cy - 34 * Z, r1); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(3,3,10,${(0.2 + dark * 0.6) * zk})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); /* 四周变黑：一圈一圈往椅子收 */
      const q = ctx.createLinearGradient(0, 0, 0, textY(W, H) + 46); q.addColorStop(0, "rgba(8,6,16,0.6)"); q.addColorStop(0.6, "rgba(8,6,16,0.42)"); q.addColorStop(1, "rgba(8,6,16,0)"); ctx.fillStyle = q; ctx.fillRect(0, 0, W, textY(W, H) + 46);
    }
    if (bk > 0) { ctx.fillStyle = `rgba(0,0,0,${bk})`; ctx.fillRect(0, 0, W, H); }
    const e = clamp((T - blackAt() - 1.7) / 1.8, 0, 1); if (e > 0) { /* 最后：喜灵坐在星星底下，接着缝 */
      const k = clamp(Math.min(H / 330, W / 210), 1.1, 2.3), y = H * (H < 520 ? 0.9 : 0.74); ctx.save(); ctx.globalAlpha = e; ctx.save(); ctx.translate(0, y); stars(ctx, W, y, t, 60, 0.8); ctx.restore();
      glow(ctx, W / 2, y - 34 * k, 118 * k, "255,214,140", 0.3); ctx.fillStyle = "#1b1c26"; ctx.beginPath(); ctx.ellipse(W / 2, y + 5 * k, 92 * k, 9 * k, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#33343f"; ctx.beginPath(); ctx.ellipse(W / 2 - 4 * k, y - 5 * k, 17 * k, 9 * k, 0, Math.PI, 0); ctx.lineTo(W / 2 + 13 * k, y + 3 * k); ctx.lineTo(W / 2 - 21 * k, y + 3 * k); ctx.fill();
      ctx.restore(); dimmed(ctx, W / 2, y, k, 0, (g) => man(g, { ...CAST.xiling, prop: "none" }, W / 2, y, { k, face: 1, pose: "sew", anim: t * 0.9, rig: rigs.end }), e);
    }
  }

  /* ---------- 字 ---------- */
  const textY = (W, H) => (H < 520 ? H * 0.2 + 20 : W < 700 ? 214 : H * 0.2 + 20);
  L.hud = (ctx, env) => {
    const { W, H } = env, fs = clamp(W / 26, 15, 22), y0 = textY(W, H); ctx.textAlign = "center";
    const line = (text, y, a, bold, size) => { if (a <= 0) return; ctx.font = `${bold ? "bold " : ""}${size || fs}px system-ui,sans-serif`; ctx.fillStyle = `rgba(0,0,0,${a * 0.7})`; ctx.fillText(text, W / 2 + 1, y + 1.4); ctx.fillStyle = `rgba(250,242,222,${a})`; ctx.fillText(text, W / 2, y); };
    const list = (all, rows = all.slice(H < 520 ? -2 : -3)) => rows.forEach((r, i) => { const old = rows.length - 1 - i; line(r.s, y0 - old * (fs + 12), clamp(r.t / 0.8, 0, 1) * (old === 0 ? 1 : old === 1 ? 0.42 : 0.16) * (r.k ?? 1), old === 0); }); /* 最新的一句在下面、最亮；前面的往上淡出 */
    if (seq) {
      const T = seq.t, bT = T - blackAt(); if (bT < 0.8) { list(LAST.map((s, i) => ({ s, t: T - lineAt(i), k: bT > 0 ? 1 - bT / 0.8 : 1 })).filter((o) => o.t >= 0).slice(-3)); return; }
      const y = H < 520 ? H * 0.2 : H * 0.36; line(ENDING[0], y, clamp((bT - 2.4) / 1.2, 0, 1), true, Math.round(fs * 1.5)); line(ENDING[1], y + fs * 2.1, clamp((bT - 3.8) / 1.2, 0, 1), false); return;
    }
    if (!moved) { ctx.font = "14px system-ui,sans-serif"; const a = 0.62 + 0.3 * Math.sin(t * 3); ctx.fillStyle = `rgba(0,0,0,${a * 0.6})`; const s = "ontouchstart" in window ? "摇杆往右推，往前走" : "按住 D 往前走"; ctx.fillText(s, W / 2 + 1, y0 + 1); ctx.fillStyle = `rgba(250,240,214,${a})`; ctx.fillText(s, W / 2, y0); }
    list(shown.map((s) => ({ s: s.text, t: s.t })));
  };
  return L;
}

export const levels = { "ximeng-life": testable(ximengLife) };
