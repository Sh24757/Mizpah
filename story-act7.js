/* 第七幕「宫变」（222 年）：潮琳快死了，用自己的死把烬伊引出来；西蒙亲手布的埋伏失败了；高尔德最后一次看门。上面是剧本，下面是关卡 behind-shield（站我后面）。
   照老哥定的设定写（2026-12-26 对过一遍）：204 年潮琳追到火焰神殿，才知道是自己的妹妹（十八年前），那时候就跟西蒙对过消息；214 年烬伊扔掉火焰神殿藏了起来（八年前）；
   222 年局是西蒙布的，失败是因为烬伊太强；高尔德护着西蒙死了，金宫留下的旧伤是主要原因之一；潮琳是老死的，就在这一夜，不是死在烬伊手里。
   西蒙一直不知道：闲材当年走进伏击，是因为烬伊递来的消息 → 这一幕谁也不能提。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { man, say, vignette, sfx, clamp, hash, banner, progress, testable, grad, glow, sparks, pillar, tallWindow, mist } from "./story-kit.js?v=1798280212";

export const scenes = [
  { type: "card", title: "第二时代 · 222年 · 新分城", lines: ["西蒙九十九岁。", "凯里死的那一年，差不多也是这个年纪。", "高尔德还在看门。"] },
  { type: "talk", bg: "study", cast: [{ id: "ximengLast", x: 0.74, face: -1 }], lines: [
    { note: "傍晚。潮琳没有让人通报，自己走了进来。她走得很慢。", set: { chaolin: { x: 0.44, face: 1 } } },
    { who: "chaolin", text: "我要死了。" },
    { note: "西蒙手里的笔停住了。" },
    { who: "ximengLast", text: "大夫怎么说？" },
    { who: "chaolin", text: "我就是大夫。" },
    { who: "chaolin", text: "老了。没得治。" },
    { note: "太阳落下去了一点。" },
    { who: "chaolin", text: "我想把消息放出去。" },
    { who: "ximengLast", text: "放给谁听？" },
    { who: "chaolin", text: "烬伊。" },
    { note: "十八年前，救归有几个人出去救人，没有回来。" },
    { note: "潮琳一路找过去，找到了火焰神殿。再往里找，找到的是自己的妹妹。" },
    { who: "ximengLast", text: "那年的粮食和箭，也是她送的。" },
    { who: "ximengLast", text: "她要凯里倒，我正好用得上。" },
    { who: "chaolin", text: "救归那几个人，用不上。" },
    { who: "chaolin", text: "她管他们叫「变数」。谁挡着源回来，谁就是变数。" },
    { who: "ximengLast", text: "源早就死了。" },
    { who: "chaolin", text: "她说没有。她说，她看得见祂。" },
    { note: "八年前，火焰神殿一夜之间空了。从那以后，谁也没有找到过她。" },
    { who: "chaolin", text: "我找不动了。" },
    { who: "chaolin", text: "让她来找我。" },
    { who: "ximengLast", text: "她会来？" },
    { who: "chaolin", text: "她问过我很多次，看见祂了没有。" },
    { who: "chaolin", text: "这是最后一次能问了。" },
    { note: "西蒙把笔放下了。" },
    { who: "ximengLast", text: "搬进宫里来住。窗帘后面，我放二十个拿弓的人。" },
    { who: "chaolin", text: "那是我妹妹。" },
    { who: "ximengLast", text: "我知道。" },
    { who: "chaolin", text: "所以，别让我来喊。" },
    { who: "ximengLast", text: "我喊。" },
    { note: "两个人都看着窗外，很久没有说话。" },
    { who: "ximengLast", text: "我也求过。让一个人回来。" },
    { who: "chaolin", text: "后来呢？" },
    { who: "ximengLast", text: "没求到。" },
    { who: "ximengLast", text: "我要是有她那么大的本事，也不会停下来。" },
    { who: "chaolin", text: "你停下来了。" },
    { who: "ximengLast", text: "是没本事。" },
    { note: "门口有人咳了一声。他一直站在那儿。", set: { gaoerdeOld: { x: 0.13, face: 1 } } },
    { who: "ximengLast", text: "又疼了？" },
    { who: "gaoerdeOld", text: "旧的。" },
    { who: "gaoerdeOld", text: "那天的门，我来看。" },
  ] },
  { type: "talk", bg: "bedroom", cast: [{ id: "chaolin", x: 0.7, face: -1, up: 29, pose: "lie" }], lines: [
    { note: "没过几天，整座王城都知道了：潮琳快要死了。" },
    { note: "消息是故意放出去的。也是真的。" },
    { note: "窗帘后面站着西蒙，和二十个拿弓的人。门外是高尔德。" },
    { note: "没有人看见门开。屋子里忽然暖和了起来。", fx: "+ember", set: { jinyi: { x: 0.42, face: 1, pop: true } } },
    { who: "jinyi", text: "姐姐。" },
    { who: "chaolin", text: "你来了。" },
    { note: "烬伊在床边坐下，握住了她的手。手是凉的。", set: { jinyi: { x: 0.56, pose: "crouch" } } },
    { who: "jinyi", text: "……是真的。" },
    { who: "jinyi", text: "我还以为，你是骗我来的。" },
    { who: "chaolin", text: "也是骗你来的。" },
    { note: "窗帘轻轻动了一下。", fx: "+stir" },
    { who: "jinyi", text: "我知道。二十一个人。有一个，心跳得很慢。" },
    { who: "chaolin", text: "那你还来？" },
    { who: "jinyi", text: "你要死了。" },
    { note: "两个人都没有说话。那只手，慢慢暖了一点。" },
    { who: "jinyi", text: "姐姐，你再看一次。祂就在那儿。" },
    { who: "chaolin", text: "哪儿？" },
    { who: "jinyi", text: "窗边。" },
    { note: "窗边什么也没有。只有月光。" },
    { who: "chaolin", text: "我看不见。" },
    { who: "chaolin", text: "你看得见。那你给我说说，祂长什么样？" },
    { note: "烬伊张了张嘴。过了很久，没有说出来。" },
    { who: "jinyi", text: "……祂回来了，你就看见了。" },
    { who: "jinyi", text: "藤希会回来。岩心、尘洛，都会回来。月恩也能回家了。" },
    { who: "jinyi", text: "我们六个，还坐在一起。" },
    { who: "chaolin", text: "烬伊。他们走了。" },
    { who: "chaolin", text: "停下来吧。" },
    { who: "jinyi", text: "我停下来，他们就真的走了。" },
    { note: "窗帘拉开了。西蒙走了出来。", fx: "+open", set: { ximengOld: { x: 0.18, face: 1 } } },
    { who: "ximengOld", text: "那年的粮食和箭，我记过一笔。" },
    { who: "jinyi", mood: "没有回头", text: "今天来还？" },
    { who: "ximengOld", text: "你想要什么？" },
    { who: "jinyi", text: "我要他们回来。" },
    { note: "西蒙没有说话。这句话，他也说过。" },
    { who: "ximengOld", text: "回不来的。" },
    { who: "jinyi", mood: "站了起来", text: "那是你没本事。", set: { jinyi: { x: 0.48, face: -1, pose: null } } },
    { who: "ximengOld", text: "嗯。" },
    { who: "ximengOld", text: "放箭！" },
    { note: "二十支箭一起飞了出去，一支也没有碰到她。全在半路上，烧成了灰。", fx: "+volley sfx:shoot:ximeng:arrow" },
    { note: "他们想过她很强。没有想到，有这么强。" },
    { who: "jinyi", mood: "看着床上的人", text: "姐姐。要是看见祂了，就叫我一声。", set: { jinyi: { face: 1 } } },
    { who: "chaolin", text: "……好。" },
    { note: "火从地板底下冒了出来，绕开了那张床。", fx: "+burn flash quake", set: { jinyi: "vanish" } },
    { who: "ximengOld", mood: "冲后面喊", text: "都走！别管我！", fx: "+flee", set: { ximeng: { face: -1 } } },
    { who: "gaoerdeOld", mood: "撞开门", text: "站我后面！", set: { gaoerdeOld: { x: 0.4, face: 1, pose: "shield" }, ximeng: { x: 0.16, face: 1 } } },
  ] },
  { type: "level", id: "behind-shield", name: "站我后面", hero: "ximengOld", hp: 70, speed: 150, intro: "整条长廊都在烧。跟着高尔德走出去。", how: "火从哪边来，他就朝哪边举盾。躲在他另一边。", tip: "火从右边来就站在他左边 · 走在他后面" },
  { type: "talk", bg: "corridor", cast: [{ id: "ximengOld", x: 0.22, face: 1 }, { id: "gaoerdeOldBare", x: 0.64, face: -1, pose: "sit" }], lines: [
    { note: "天亮以前，火自己灭了。烬伊不见了。" },
    { note: "高尔德靠着柱子坐着。盾只剩下半边。" },
    { who: "gaoerdeOldBare", text: "那二十个呢？" },
    { who: "ximengOld", text: "都在。" },
    { who: "ximengOld", text: "救归的人呢！叫他们来！" },
    { who: "gaoerdeOldBare", text: "不用。旧的。" },
    { who: "ximengOld", text: "这是新的！" },
    { who: "gaoerdeOldBare", text: "……新的旧的，都到了。" },
    { note: "西蒙让人把那件百衲衣拿来，盖在他身上。", fx: "dark", cast: [{ id: "ximengOld", x: 0.36, face: 1, pose: "kneel" }, { id: "gaoerdeRobe", x: 0.64, face: -1, pose: "sit" }] },
    { who: "gaoerdeRobe", text: "……又是它。" },
    { who: "gaoerdeRobe", text: "从金宫出来那天，也裹着它。" },
    { who: "ximengOld", text: "冷吗？" },
    { who: "gaoerdeRobe", text: "不冷。" },
    { note: "他抬起手，把面具摘了下来。八十六年，西蒙第一次看见他的脸。", set: { gaoerde: { as: "gaoerdeFace" } } },
    { who: "gaoerdeFace", text: "难看吧。" },
    { who: "ximengOld", text: "比这件衣服好看。" },
    { note: "高尔德笑了。他笑起来有点生疏。" },
    { who: "gaoerdeFace", text: "那三只猫……" },
    { who: "ximengOld", text: "嗯？" },
    { who: "gaoerdeFace", text: "都跑出去了吗？" },
    { note: "西蒙过了一会儿才答。" },
    { who: "ximengOld", text: "都跑出去了。" },
    { who: "ximengOld", text: "跑了很远。" },
    { who: "gaoerdeFace", text: "那就好。" },
    { who: "gaoerdeFace", mood: "闭上眼睛", text: "今日……无事。", set: { gaoerde: { eyes: 0 } } },
    { note: "面具放在地上，朝着门口。", fx: "+mask" },
    { note: "走廊那头站着一个救归的人，很久没有走过来。", set: { jiugui: { x: 0.91, face: -1 } } },
    { who: "jiugui", text: "王上。潮琳……也走了。" },
    { who: "ximengOld", text: "火？" },
    { who: "jiugui", text: "不是。屋里什么都烧了，就那张床是好的。" },
    { who: "jiugui", text: "她是睡着走的。" },
    { note: "没有人再说话。" },
    { note: "天亮了。没有人来换班。" },
  ] },
  { type: "card", lines: ["潮琳也走了。兄弟姐妹六个，只剩下烬伊。", "高尔德看了八十六年的门。", "从那以后，西蒙睡觉不关门。"] },
];

/* ================= 关卡：站我后面 =================
   高尔德在前面走，走一段就停下来挡一波火。R / L = 火从右 / 左扫过来，U = 上面塌下来；一串字母 = 接连来。
   躲在盾的另一边（离他 100 以内）就没事。地上的火他走过去就灭了，走到他前面会烫脚。 */
const tongue = (c, x, y, w, h, t, col) => { const s = Math.sin(t * 6) * w * 0.5, e = Math.sin(t * 4.3 + 1) * w * 0.7; c.fillStyle = col; c.beginPath(); c.moveTo(x - w * 0.7, y); c.bezierCurveTo(x - w * 1.35, y - h * 0.34, x - w * 0.2 + s, y - h * 0.5, x + e, y - h); c.bezierCurveTo(x + w * 0.5 + s, y - h * 0.62, x + w * 1.35, y - h * 0.32, x + w * 0.7, y); c.closePath(); c.fill(); }; /* 一条火苗 */
function behindShield(mem) {
  const L = { length: 3000, startX: 90, unarmed: true, deathText: "西蒙倒下了" }, END = 2700, NEAR = 104;
  const WAVES = [[330, "R", "右边。"], [560, "R", "跟紧。"], [800, "L", "后面！"], [1040, "RL", "右边，再左边。"], [1290, "U", "低头。"], [1530, "LR"], [1770, "UR", "还有一段路。"], [2010, "RLR"], [2240, "LU", "我没事。"], [2470, "RLUR", "快到了。"]];
  const FLOOR = [450, 520, 690, 930, 1150, 1210, 1420, 1650, 1700, 1890, 2130, 2170, 2360, 2590];
  let g, wi, seq, tele, tele0, front, crack, words, wordT, out, passed, hitRow, far;
  L.init = (env) => { const cp = mem.cp; g = { x: cp ? cp.x : 190, face: 1, rig: {}, anim: 0, vx: 0, st: 0 }; wi = cp ? cp.wi : 0; seq = ""; tele = 0; tele0 = 1; front = null; crack = cp ? cp.wi : 0; words = cp ? "" : "站我后面。"; wordT = 3; out = 0; passed = 0; hitRow = 0; far = 0; if (cp) { env.P.x = cp.x - 60; env.S.cam = clamp(cp.x - env.W / 2, 0, Math.max(0, L.length - env.W)); } if (L.hero) L.hero.stats.jump = 470; };
  const covered = (P, d) => (d === "R" ? P.x < g.x + 6 && P.x > g.x - NEAR : d === "L" ? P.x > g.x - 6 && P.x < g.x + NEAR : Math.abs(P.x - g.x) < 58);
  const next = (env) => { if (!seq) return; const d = seq[0]; tele0 = tele = Math.max(0.95, 1.55 - wi * 0.055) + (d === "U" ? 0.15 : 0); g.dir = d; g.face = d === "L" ? -1 : 1; sfx.rumble(0.25); };
  L.update = (dt, env) => {
    if (env.S.lvDone) return; const P = env.P, G = env.GROUND; g.anim += dt; wordT -= dt; g.jolt = Math.max(0, (g.jolt || 0) - dt * 3);
    const d0 = P.x - g.x; far = Math.abs(d0) > 190 ? far + dt : 0; g.vx = 0;
    if (front) { front.t += dt; const v = 1500; if (front.d === "U") { if (front.t > 0.16 && !front.hit) { front.hit = true; land(env, "U"); } if (front.t > 0.75) front = null; } else { const x0 = front.x; front.x += (front.d === "R" ? -v : v) * dt; if (!front.hit && ((front.d === "R" && front.x <= P.x) || (front.d === "L" && front.x >= P.x))) { front.hit = true; if (!covered(P, front.d)) { env.hurt(20, front.d === "R" ? P.x + 40 : P.x - 40); } } if (!front.met && ((front.d === "R" && front.x <= g.x + 20) || (front.d === "L" && front.x >= g.x - 20))) { front.met = true; land(env, front.d, true); } void x0; if (front.t > 1.15 || front.x < env.cam - 200 || front.x > env.cam + env.W + 200) { if (front.hit && front.met) front = null; } }
      if (!front) { seq = seq.slice(1); if (seq) next(env); else { wi++; if (wi === 4 || wi === 7) { mem.cp = { x: g.x, wi }; env.text(P.x, P.y - 100, "记下位置", "#bcd0ff"); } } } }
    else if (tele > 0) { tele -= dt; if (tele <= 0) { sfx.flash(); front = { d: seq[0], t: 0, x: seq[0] === "R" ? env.cam + env.W + 60 : env.cam - 60 }; } }
    else if (wi < WAVES.length && g.x >= WAVES[wi][0] && Math.abs(d0) < 190) { seq = WAVES[wi][1]; if (WAVES[wi][2]) { words = WAVES[wi][2]; wordT = 2.6; } next(env); }
    else if (g.x < END && d0 > -150) { g.face = 1; g.vx = Math.min(122, 74 + Math.max(0, 100 + d0) * 0.9); g.x += g.vx * dt; if (wi < WAVES.length && g.x > WAVES[wi][0]) g.x = WAVES[wi][0]; } else { g.face = d0 < 0 ? -1 : 1; if (far > 1.2 && wordT < 0) { words = "过来。"; wordT = 1.6; far = 0; } }
    if (P.y > G - 12) for (const x of FLOOR) if (x > g.x + 16 && Math.abs(P.x - x) < 17) env.hurt(6, x + 20);
    if (g.x >= END - 2 && P.x > END - 150) env.win();
  };
  function land(env, d, side) { crack = Math.min(12, crack + 1); g.jolt = 1; if (d === "U") { sfx.crack(); env.shake(9); env.burst(g.x, env.GROUND - 96, "#ffb36b", 22, 300); if (!covered(env.P, "U")) env.hurt(20, g.x + (env.P.x > g.x ? -60 : 60)); } else { sfx.block(); env.shake(6); env.burst(g.x + (d === "R" ? 24 : -24), env.GROUND - 46, "#ffd27a", 14, 260); } void side; }
  L.points = [{ name: "长廊这头", x: 190, w: 0 }, { name: "左右都有", x: 1000, w: 3 }, { name: "上面塌了", x: 1500, w: 5 }, { name: "最后一段", x: 2200, w: 8 }];
  L.jump = (pt) => { g.x = pt.x; wi = pt.w; crack = pt.w; seq = ""; tele = 0; front = null; L._env.P.x = pt.x - 60; };
  L.debug = () => ({ g, wi, seq, tele, front, WAVES, END, covered });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, t = env.S.time; ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, 0, [[0, "#120a10"], [0.55, "#33151a"], [1, "#6a2a1e"]]);
    const s = 190, top = Math.min(G * 0.62, 148), i0 = Math.floor(cam / s) - 1; for (let i = i0; i < i0 + W / s + 3; i++) { const x = i * s + 95 - cam; tallWindow(ctx, x, -46, 34, top, "#2a1430", "#a8482c", "#2a1a1c", true); const f = 0.5 + 0.5 * Math.sin(t * 5 + i * 2); glow(ctx, x, -40, 90, "255,120,50", 0.2 + 0.12 * f); /* 烧着的窗帘 */ for (let j = 0; j < 5; j++) { const fx = x - 40 + j * 20, h = (j % 2 ? 34 : 52) + hash(i * 5 + j) * 44 + Math.sin(t * 8 + i + j * 2) * 7; tongue(ctx, fx, -45, 13, h, t + i + j, "rgba(214,72,34,0.55)"); tongue(ctx, fx, -45, 7, h * 0.6, t * 1.2 + i + j, "rgba(255,176,84,0.7)"); } ctx.fillStyle = "#2a1a1c"; ctx.fillRect(x - 44, -45, 88, 5); }
    for (let i = i0; i < i0 + W / s + 3; i++) pillar(ctx, i * s - cam, 24, G, "#3e2a2c", "#7a4636", "#241618");
    ctx.fillStyle = "#2a1a1c"; ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = "#8a4a34"; ctx.fillRect(0, 0, W, 2); ctx.fillStyle = "rgba(255,120,50,0.1)"; ctx.fillRect(0, 2, W, 20); ctx.fillStyle = "#160c10"; for (let i = Math.floor(cam / 60) - 1; i < (cam + W) / 60 + 1; i++) ctx.fillRect(i * 60 - cam + hash(i) * 30, 6 + hash(i + 3) * 20, 16 + hash(i + 7) * 20, 3); sparks(ctx, W / 2, 0, t, 30, W * 1.1, 210, "255,150,80"); ctx.restore();
    for (const fx0 of FLOOR) { const x = fx0 - cam; if (x < -30 || x > W + 30) continue; if (fx0 < g.x + 16) { ctx.fillStyle = "rgba(20,12,14,0.8)"; ctx.beginPath(); ctx.ellipse(x, G + 2, 16, 3, 0, 0, 7); ctx.fill(); continue; } glow(ctx, x, G - 6, 34, "255,130,50", 0.42); for (let j = -1; j < 2; j++) tongue(ctx, x + j * 9, G + 1, 7, 22 + (j ? 0 : 10) + 4 * Math.sin(t * 10 + j * 2 + fx0), t + j + fx0, "#f2682c"); tongue(ctx, x, G + 1, 5, 19 + 3 * Math.sin(t * 12 + fx0), t * 1.3 + fx0, "#ffd27a"); }
  };
  const shieldAt = (ctx, x, y, rot, k) => { /* 裂得越来越厉害的长盾 */
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const c = clamp(crack / 11, 0, 1); ctx.fillStyle = "#7d8496"; ctx.beginPath(); ctx.moveTo(-9, -38); ctx.quadraticCurveTo(12, -41, 11, 0); ctx.quadraticCurveTo(12, 30, -6, 42); if (c > 0.72) { ctx.lineTo(-2, 24); ctx.lineTo(-8, 18); } ctx.quadraticCurveTo(-13, 14, -9, -38); ctx.fill(); ctx.strokeStyle = k > 0 ? "#fff" : "#d9dde4"; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = "#c9a24c"; ctx.fillRect(-6, -5, 14, 7);
    ctx.strokeStyle = "#1e1c26"; ctx.lineWidth = 1.5; const N = Math.round(c * 8), P = [[-4, -30, 6, -16, 1, -8], [7, -26, -2, -12, 5, 2], [-6, 4, 5, 10, -3, 20], [8, 8, 0, 16, 6, 28], [-7, -14, 3, -20, 8, -34], [0, -4, -7, 10, -2, 16], [4, 18, -4, 28, 1, 36], [9, -8, 2, -2, -7, -6]]; ctx.beginPath(); for (let i = 0; i < N; i++) { const q = P[i]; ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.lineTo(q[4], q[5]); } ctx.stroke(); if (k > 0) { ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = `rgba(255,190,110,${0.5 * k})`; ctx.fillRect(-10, -40, 22, 82); } ctx.restore(); };
  L.drawFront = (ctx, env) => {
    const { W, GROUND: G, cam } = env, t = env.S.time, x = g.x - cam, brace = tele > 0 || front, d = front ? front.d : g.dir, jx = (g.jolt || 0) * 4 * (g.face || 1);
    /* 盾护住的地方：地上一片凉下来的影子 */ if (brace) { const a = d === "R" ? [x - NEAR, x + 4] : d === "L" ? [x - 4, x + NEAR] : [x - 58, x + 58], k = 0.5 + 0.25 * Math.sin(t * 9), q = ctx.createLinearGradient(a[0], 0, a[1], 0); const c = `rgba(150,196,255,${0.5 * k})`, z = "rgba(150,196,255,0)"; q.addColorStop(0, d === "R" ? z : c); if (d === "U") { q.addColorStop(0, z); q.addColorStop(0.5, c); } q.addColorStop(1, d === "R" ? c : z); ctx.fillStyle = q; ctx.fillRect(a[0], G - 2, a[1] - a[0], 9); ctx.save(); ctx.globalAlpha = 0.34; ctx.fillRect(a[0], G - (d === "U" ? 96 : 92), a[1] - a[0], d === "U" ? 94 : 90); ctx.restore(); }
    man(ctx, "gaoerdeOldBare", x - jx, G, { face: g.face, st: g.vx > 10 ? "run" : "idle", vx: g.vx, anim: g.anim, rig: g.rig, pose: !brace ? null : d === "U" ? { y: 4, fa1: -1.15, fa2: -1.5, ba1: -1.1, ba2: -1.5, lean: 0.02, head: -0.1, fl1: 1.2, fl2: 1.9, bl1: 1.9, bl2: 1.75 } : { y: 5, lean: 0.24, fa1: 0.3, fa2: 0, ba1: 0.5, ba2: 0.1, fl1: 0.95, fl2: 1.6, bl1: 2.05, bl2: 2.3 } });
    if (brace && d === "U") { ctx.save(); ctx.translate(x - jx, G - 104); ctx.rotate(-Math.PI / 2 * g.face); ctx.translate(-(x - jx), -(G - 104)); shieldAt(ctx, x - jx, G - 104, 0, g.jolt); ctx.restore(); } else { ctx.save(); ctx.translate(x - jx + g.face * (brace ? 27 : 17), G - 42); ctx.scale(g.face, 1); shieldAt(ctx, 0, 0, 0, g.jolt); ctx.restore(); }
    if (tele > 0) { /* 要来了：那一边亮起来 */ const k = 1 - tele / tele0, a = 0.25 + 0.5 * k; if (d === "U") { const q = ctx.createLinearGradient(0, 0, 0, G * 0.55); q.addColorStop(0, `rgba(255,120,50,${a})`); q.addColorStop(1, "rgba(255,120,50,0)"); ctx.fillStyle = q; ctx.fillRect(0, 0, W, G * 0.55); ctx.fillStyle = `rgba(30,14,14,${0.3 + 0.4 * k})`; ctx.beginPath(); ctx.ellipse(x, G + 3, 60 + 60 * k, 7, 0, 0, 7); ctx.fill(); } else { const r = d === "R", q = ctx.createLinearGradient(r ? W : 0, 0, r ? W * 0.62 : W * 0.38, 0); q.addColorStop(0, `rgba(255,130,50,${a})`); q.addColorStop(1, "rgba(255,130,50,0)"); ctx.fillStyle = q; ctx.fillRect(r ? W * 0.6 : 0, 0, W * 0.4, G + 20); }
      const ax = d === "U" ? x : d === "R" ? Math.min(W - 26, x + 170) : Math.max(26, x - 170), ay = d === "U" ? G - (wordT > 0 && words ? 204 : 178) : G - 52, s = 8 + 5 * Math.abs(Math.sin(t * 9)); ctx.fillStyle = "#ffe0a0"; ctx.beginPath(); if (d === "U") { ctx.moveTo(ax, ay + s + 9); ctx.lineTo(ax - 11, ay + s - 5); ctx.lineTo(ax + 11, ay + s - 5); } else { const q = d === "R" ? -1 : 1; ctx.moveTo(ax + q * (s + 9), ay); ctx.lineTo(ax + q * (s - 5), ay - 11); ctx.lineTo(ax + q * (s - 5), ay + 11); } ctx.fill(); }
    if (front) { if (front.d === "U") { const k = clamp(front.t / 0.16, 0, 1), a = clamp(1 - (front.t - 0.2) / 0.55, 0, 1); ctx.globalAlpha = a; for (let i = -3; i <= 3; i++) { const bx = x + i * 74, yy = (Math.abs(i) < 1 ? G - 118 : G - 8) * k - 70 * (1 - k); ctx.save(); ctx.translate(bx, yy); ctx.rotate(0.3 * i + (Math.abs(i) < 1 ? 0 : 0.5)); ctx.fillStyle = "#2a1614"; ctx.fillRect(-38, -8, 76, 16); ctx.fillStyle = "#ff9a4d"; ctx.fillRect(-38, -8, 76, 3); ctx.restore(); glow(ctx, bx, yy, 60, "255,140,60", 0.5); } ctx.globalAlpha = 1; } else { /* 一堵火墙扫过去，碰到盾就分开 */ const r = front.d === "R", q = r ? 1 : -1, x0 = front.x - cam, past = r ? x0 < x : x0 > x; ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let i = 0; i < 26; i++) { const bx = x0 + q * (i * 15 + Math.sin(t * 20 + i) * 6), hh = (76 + hash(i) * 84) * clamp(1 - i / 30, 0.2, 1), hide = past && ((r && bx > x - NEAR && bx < x + 14) || (!r && bx < x + NEAR && bx > x - 14)); if (bx < -60 || bx > W + 60) continue; const y0 = hide ? G - 104 : G + 4; const gr = ctx.createLinearGradient(0, y0, 0, y0 - hh); gr.addColorStop(0, "rgba(255,196,96,0.6)"); gr.addColorStop(0.5, "rgba(255,120,50,0.42)"); gr.addColorStop(1, "rgba(200,50,30,0)"); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx - 20, y0); ctx.quadraticCurveTo(bx - q * 8, y0 - hh * 0.7, bx + q * 14 + Math.sin(t * 16 + i) * 6, y0 - hh); ctx.quadraticCurveTo(bx + 16, y0 - hh * 0.4, bx + 20, y0); ctx.fill(); } ctx.restore(); } }
    if (wordT > 0 && words) say(ctx, x, G - 116 - (brace && d === "U" ? 34 : 0), words, clamp(wordT * 3, 0, 1)); ctx.save(); ctx.translate(0, G); mist(ctx, W, -G * 0.7, 60, t, "40,22,26", 0.4); ctx.restore();
  };
  L.drawOver = (ctx, env) => { vignette(ctx, env.W, env.H, 0.45); const k = clamp((g.x - END + 200) / 200, 0, 1); if (k > 0) { ctx.fillStyle = `rgba(255,214,150,${0.5 * k})`; ctx.fillRect(0, 0, env.W, env.H); } };
  L.hud = (ctx, env) => { const d = front ? front.d : g.dir, on = tele > 0 || front; banner(ctx, env, on ? (d === "R" ? "火从右边来：站到他左边" : d === "L" ? "火从左边来：站到他右边" : "上面塌了：站到他身边") : "跟着高尔德走", on && seq.length > 1 ? "接连来 " + seq.length + " 次" : ""); progress(ctx, env, g.x / END, "#ffb36b"); };
  return L;
}

export const levels = { "behind-shield": testable(behindShield) };
