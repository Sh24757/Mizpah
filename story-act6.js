/* 第六幕「枯荣谷」（195 年）：远征、败退、喜灵笑了一下、吵翻。上面是剧本，下面是关卡 withered-valley（枯荣谷）。
   照老哥定的设定写（2026-12-26 对过一遍）：枯荣谷不是国家，只是枯荣山脉中间的口子，承河从这儿穿过去，流浪的人慢慢住下来才有了这个名字；
   尘洛死后（182）西蒙远征沙漠金国，在这儿吃了败仗，头一回看见喜灵的本事；他求喜灵复活闲材，喜灵做不到，两人吵翻。196 年喜灵才明白是自己错了。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { man, say, vignette, checkpoint, sfx, clamp, hash, pushOut, banner, progress, testable, bowPose, laughRings, grad, glow, arrow } from "./story-kit.js?v=1798300878";

const TRIP = { n: -1 }; /* 关卡里带出来几个人，后面的对话会用到（-1 = 没打过这一关） */
const NUM = ["", "一个人", "两个人", "三个人", "四个人", "五个人", "六个人", "七个人", "八个人"];
const D = Math.PI / 2;

export const scenes = [
  { type: "card", title: "第二时代 · 195年 · 沙漠边上", lines: ["那把椅子，西蒙坐了三十七年。老工头走了，费尔也走了。", "沙漠金国的尘洛死了以后，朝里的人都说：该往南走一走了。", "这一年，西蒙七十二岁。他带着兵，走进了枯荣谷。"] },
  { type: "talk", bg: "valley", cast: [{ id: "ximengEmperor", x: 0.38, face: 1 }, { id: "gaoerdeOld", x: 0.14, face: 1 }, { id: "soldierWest", x: 0.64, face: -1 }], lines: [
    { note: "两边是峭壁，中间只有这一道口子。出了口子，就是沙漠。" },
    { note: "流浪的人在这儿搭过棚子，架过吊板。现在一个人也看不见。" },
    { who: "soldierWest", text: "王上，向导不见了。" },
    { who: "ximengEmperor", text: "什么时候的事？" },
    { who: "soldierWest", text: "进谷的时候还在。" },
    { who: "gaoerdeOld", text: "太静了。" },
    { who: "ximengEmperor", text: "你来过？" },
    { who: "gaoerdeOld", text: "来过一回。" },
    { who: "gaoerdeOld", text: "让人抬着过去的。" },
    { note: "口子那一头，是金宫。西蒙没有再问。" },
    { who: "gaoerdeOld", text: "回去吧。" },
    { who: "ximengEmperor", text: "都走到这儿了。" },
    { note: "山崖上，一下子站满了人。", fx: "shake", set: { soldierGold: { x: 0.93, up: 132, face: -1, pose: "aim" }, soldierGold2: { x: 0.05, up: 118, face: 1, pose: "aim" }, gaoerde: { x: 0.22, pose: "shield" } } },
    { who: "soldierGold", text: "放箭！" },
  ] },
  { type: "level", id: "withered-valley", name: "枯荣谷", hero: "ximengEmperor", hp: 100, intro: "往谷口退。路上还有人，带走几个算几个。", how: "风停的时候吊板能踩，蝎子会爬出来；起风的时候反过来。箭来了就站着别动，高尔德会举盾。", tip: "吊板悬在流沙上面 · 起了风再过蝎子窝" },
  { type: "talk", bg: "valley", cast: [{ id: "ximengEmperor", x: 0.32, face: 1 }, { id: "gaoerdeOld", x: 0.46, face: 1, pose: "shield" }, { id: "soldierWest", x: 0.17, face: -1, pose: "crouch" }, { id: "soldierGold", x: 0.93, face: -1, pose: "aim" }, { id: "soldierGold2", x: 0.04, face: 1, pose: "aim" }], lines: [
    { get note() { return "谷口让石头堵死了。" + (TRIP.n > 0 ? `跟出来的，一共${NUM[TRIP.n] || TRIP.n + "个人"}。` : "跟出来的，没有几个人。"); } },
    { who: "gaoerdeOld", text: "站我后面。" },
    { who: "soldierGold", text: "放下东西，跪下。" },
    { note: "这句话，西蒙听过。" },
    { who: "ximengEmperor", text: "高尔德，带他们从后面走。" },
    { who: "gaoerdeOld", text: "后面没有路。" },
    { note: "四周全是弓弦拉开的声音。" },
    { who: "xiling", name: "？？？", text: "你们在玩什么呀？", set: { xiling: { x: 0.7, face: -1, pop: true } }, fx: "sfx:joy:blink" },
    { note: "没有人看见喜灵是从哪儿来的。" },
    { who: "ximengEmperor", text: "……喜灵？" },
    { who: "soldierGold", text: "哪来的小孩？让开！" },
    { who: "ximengEmperor", text: "走！" },
    { who: "xiling", mood: "看看这边，又看看那边", text: "你们怎么都不高兴呀？" },
    { who: "xiling", text: "那我笑一个吧。", set: { xiling: { x: 0.62, face: 1 } } },
  ] },
  { type: "hold", bg: "valley", cast: [{ id: "ximengEmperor", x: 0.36, face: 1 }, { id: "gaoerdeOld", x: 0.48, face: 1, pose: "shield" }, { id: "soldierWest", x: 0.2, face: -1, pose: "crouch" }, { id: "xiling", x: 0.62, face: 1 }, { id: "soldierGold", x: 0.94, face: -1, pose: "aim" }, { id: "soldierGold3", x: 0.8, face: -1, pose: "aim" }, { id: "soldierGold2", x: 0.05, face: 1, pose: "aim" }], each: 1.4, after: 2.6,
    tip: "按住，笑一个", keep: "再大声一点", early: "他们又把弓举起来了。", release: "松手", beat: "sfx:joy:giggle", done: "laugh",
    lines: ["最前面的人愣住了。", "有一支箭掉在了地上。", "有人蹲下去，笑得直不起腰。", "整条山谷都在笑。", "笑着笑着，有人哭了。"],
    draw(ctx, W, H, gy, k, t, V, hold) { /* 笑声推开一圈一圈的光，弓一张一张放下来 */
      const me = V.cast.find((c) => c.id === "xiling"); if (!me) return; const q = hold ? (hold.fired ? 1 : hold.k) : 1, on = hold && hold.down && !hold.fired; V.laughE = on ? (V.laughE || 0) + 1 / 60 : hold && hold.fired ? V.laughE : 0;
      if (on) { const e = V.laughE % 1.02; for (let i = 0; i < 3; i++) laughRings(ctx, me.cx * W, gy - 44 * k, k, e + i * 1.02 - 0.34, Math.max(W, H) * (0.16 + 0.6 * q), 0.5, !i); me.pose = { head: -0.32 + 0.06 * Math.sin(t * 20), lean: -0.1, fa1: 0.9 + 0.1 * Math.sin(t * 20), fa2: 0.4, ba1: 1.2, ba2: 0.6 }; } else if (!hold || !hold.fired) me.pose = null;
      [["soldierGold3", 0.1, "crouch"], ["soldierGold2", 0.34, "sit"], ["soldierGold", 0.56, "face"]].forEach(([id, a, end]) => { const c = V.cast.find((x) => x.id === id); if (!c) return; const u = clamp((q - a) / 0.16, 0, 1); if (u <= 0) c.pose = "aim"; else if (u < 1) c.pose = bowPose(1 - u); else c.pose = end === "face" ? "face" : { ...(end === "sit" ? { y: 17, fl1: -0.5, fl2: D + 0.25, bl1: -0.3, bl2: D + 0.42 } : { y: 6, fl1: 0.5, fl2: D + 0.5, bl1: D - 0.3, bl2: 2.4 }), lean: 0.3 + 0.07 * Math.sin(t * 17 + a * 9), head: -0.24 + 0.1 * Math.sin(t * 17 + a * 9), fa1: 0.95, fa2: 0.25, ba1: 1.15, ba2: 0.5 }; });
    } },
  { type: "talk", bg: "valley", cast: [{ id: "ximengEmperor", x: 0.36, face: 1 }, { id: "gaoerdeOld", x: 0.48, face: 1 }, { id: "soldierWest", x: 0.2, face: 1 }, { id: "xiling", x: 0.62, face: 1 }, { id: "soldierGold", x: 0.94, face: -1, pose: "face" }, { id: "soldierGold3", x: 0.8, face: -1, pose: "sit" }, { id: "soldierGold2", x: 0.05, face: 1, pose: "sit" }], lines: [
    { note: "弓都放下了。没有人记得，刚才为什么要举起来。" },
    { who: "gaoerdeOld", text: "……走。" },
    { note: "他们从人堆中间走了过去。谁也没有拦。", set: { ximeng: { x: 0.7 }, gaoerde: { x: 0.58 }, soldierWest: { x: 0.46 }, xiling: { x: 0.84, face: 1 } } },
  ] },
  { type: "talk", bg: "desert", cast: [{ id: "ximengEmperor", x: 0.32, face: 1, pose: "sit" }, { id: "xiling", x: 0.66, face: -1, pose: "sit" }, { id: "gaoerdeOld", x: 0.95, face: 1 }], lines: [
    { note: "沙漠的夜里很冷。火堆边只有他们两个。高尔德站在远处，背对着火。" },
    { who: "xiling", text: "你头发白了！" },
    { who: "ximengEmperor", text: "你一点没变。" },
    { who: "xiling", text: "我不会变呀。" },
    { who: "ximengEmperor", text: "这些年，你去哪儿了？" },
    { who: "xiling", text: "到处走！看了海，看了雪。" },
    { who: "xiling", text: "还去看了闲材。" },
    { note: "西蒙拨火的手停住了。" },
    { who: "xiling", text: "我给她讲了好多好笑的事，笑了一整个晚上。" },
    { who: "xiling", text: "她没醒。" },
    { note: "火堆噼啪响了一声。" },
    { who: "ximengEmperor", text: "今天，几百个人举着弓。你笑了一下，他们就不打了。" },
    { who: "xiling", text: "嗯！" },
    { who: "ximengEmperor", text: "你还有这个本事。你从来没说过。" },
    { who: "xiling", text: "你没问呀。" },
    { note: "西蒙很久没有说话。再开口的时候，声音很低，像怕被人听见。" },
    { who: "ximengEmperor", text: "那你能不能，让她回来？" },
    { who: "xiling", text: "谁呀？" },
    { who: "ximengEmperor", text: "闲材。" },
    { who: "xiling", text: "她在林子里呀。" },
    { who: "ximengEmperor", text: "让她活过来。" },
    { who: "xiling", text: "……我不会。" },
    { who: "ximengEmperor", text: "你试试。" },
    { who: "xiling", text: "试过啦。笑了一整个晚上。" },
    { who: "ximengEmperor", text: "今天那么多人，你只笑了一下。" },
    { who: "xiling", text: "他们还活着呀。" },
    { who: "ximengEmperor", text: "那就去找别的办法。哪儿你都能去。" },
    { who: "xiling", text: "没有别的办法。" },
    { who: "ximengEmperor", mood: "站了起来", text: "四十二年了。", set: { ximeng: { pose: null } } },
    { who: "ximengEmperor", text: "我等了四十二年。你就跟我说这个？" },
    { note: "喜灵还是笑着的。喜灵没有别的脸。" },
    { who: "xiling", text: "你别难过呀。我给你笑一个！", set: { xiling: { pose: null } } },
    { note: "喜灵笑了。火堆边上，一下子暖和起来。", fx: "laugh" },
    { note: "西蒙的嘴角动了动。他伸手把它按住了。", set: { ximeng: { pose: "face" } } },
    { who: "ximengEmperor", text: "……别对我用这个。", set: { ximeng: { pose: null } } },
    { who: "xiling", text: "可是你刚才笑啦！" },
    { who: "ximengEmperor", text: "那不是我在笑。" },
    { note: "风把沙子吹进火里，火矮了下去。" },
    { who: "ximengEmperor", text: "她就剩下这点难过了。你也要拿走？" },
    { who: "xiling", text: "难过有什么好的呀？" },
    { note: "很久没有人说话。" },
    { who: "ximengEmperor", mood: "转过身", text: "你走吧。", set: { ximeng: { face: -1 } } },
    { who: "xiling", text: "去哪儿呀？" },
    { who: "ximengEmperor", text: "哪儿都行。我不想再看见你笑了。" },
    { note: "喜灵站着没动。过了一会儿，拍了拍身上的沙子。" },
    { who: "xiling", text: "那你想见我的时候，叫我呀。" },
    { note: "西蒙没有回头。" },
    { note: "脚印往沙丘那边去了。走到看不见为止，那张脸都是笑着的。", set: { xiling: null } },
    { who: "gaoerdeOld", text: "不追？", set: { gaoerde: { x: 0.8, face: -1 } } },
    { who: "ximengEmperor", text: "不追。" },
    { note: "火灭了。", fx: "+nofire", set: { ximeng: { pose: "sit", face: 1 } } },
    { note: "天亮以前，他把留在谷里的人，一个一个写了下来。" },
    { note: "那一天，他没有写「今日无事」。" },
  ] },
  { type: "card", title: "196年", lines: ["喜灵想了很久，才想明白，是自己错了。", "喜灵去找第一个朋友，月恩。月恩正把自己写进一本书里。", "喜灵答应了一件事，带着那本书走了。"] },
];

/* ================= 关卡：枯荣谷 =================
   山口里的风一阵一阵的：
   风停（CALM 秒）：流沙上面悬着的吊板稳住了，能踩；蝎子从沙子里爬出来，会蜇人。起风：吊板让风吹得站不住人，蝎子钻回沙里。快要起风的时候吊板会抖。
   箭雨：地上先出现红圈。跑出去，或者站着不动等高尔德举盾。路上的人碰一下就跟着走，不带也能过关。 */
function valley(mem) {
  const L = { length: 4200, startX: 140, unarmed: true, deathText: "没走出枯荣谷" }, END = 3950, CALM = 5, CYCLE = 8.6;
  const SAND = [[860, 1236], [1960, 2436]], BUGS = [[560, 690], [1392, 1496], [1566, 1690], [2570, 2706], [2790, 2900], [2980, 3110]];
  const HANG = [{ x: 888, w: 86, h: 44 }, { x: 1008, w: 86, h: 80 }, { x: 1130, w: 84, h: 48 }, { x: 1984, w: 82, h: 46 }, { x: 2090, w: 70, h: 82 }, { x: 2262, w: 72, h: 82 }, { x: 2362, w: 76, h: 46 }], ROCK = [{ x: 1506, w: 52, h: 40 }, { x: 2172, w: 78, h: 54 }, { x: 2716, w: 64, h: 44 }, { x: 2910, w: 60, h: 44 }];
  L.plats = [...HANG.map((p) => ({ ...p, hang: true, h0: p.h })), ...ROCK.map((p) => ({ ...p, solid: true, rock: true }))];
  const LOST = [[410, 0, "王上！"], [776, 0, "向导把我们扔下了……"], [1326, 0, "我还能走。"], [1780, 0, "您怎么自己回来找？"], [2212, 54, "别管我了。"], [2500, 0, "我弟弟在前头，您看见他没有？"], [2748, 44, "……王上？"], [3200, 0, "哥——"]];
  const STONES = [3300, 3440, 3580, 3720, 3850], STAY = 3520;
  let T, gk, hangs, crew, trail, rain, rainT, stones, sink, sandT, still, block, jump0, words, stayT;
  const phase = (t) => { const q = t % CYCLE; return q < CALM ? { calm: true, left: CALM - q, gk: clamp(q / 0.6, 0, 1) } : { calm: false, left: CYCLE - q, gk: clamp(1 - (q - CALM) / 0.6, 0, 1) }; }; /* gk：1 = 风停了，0 = 风正大 */
  const join = (i, env, quiet) => { const c = { i, x: LOST[i][0], y: -LOST[i][1], rig: {}, anim: i, face: -1 }; crew.push(c); if (quiet) return; words = LOST[i][2]; if (!mem.got) mem.got = []; mem.got.push(i); env.text(env.P.x, env.P.y - 100, "跟上来了", "#dff0b8"); sfx.count(); };
  L.init = (env) => {
    T = 0; gk = 0; hangs = env.S.plats.filter((p) => p.hang); crew = [{ i: -1, x: env.P.x - 40, y: 0, rig: {}, anim: 0, face: 1 }]; trail = []; rain = []; rainT = 2; stones = STONES.map((x) => ({ x, st: "up", t: 0 })); sink = 0; sandT = 0; still = 0; block = 0; words = ""; stayT = 0; jump0 = L.hero && L.hero.stats ? L.hero.stats.jump : 540;
    if (mem.cp) { env.P.x = mem.cp.x; env.S.cam = clamp(mem.cp.x - env.W / 2, 0, Math.max(0, L.length - env.W)); crew[0].x = mem.cp.x - 40; } if (mem.got) { mem.got = mem.got.filter((i) => mem.cp && LOST[i][0] < mem.cp.x); for (const i of mem.got) { join(i, env, true); crew[crew.length - 1].x = env.P.x - 60 - 26 * crew.length; crew[crew.length - 1].y = 0; } }
  };
  L.update = (dt, env) => {
    if (env.S.lvDone) return; const P = env.P, G = env.GROUND, st = L.hero && L.hero.stats; T += dt; const p = phase(T); gk = p.gk; pushOut(env, L.plats); for (const pl of hangs) pl.h = gk > 0.5 ? pl.h0 : -9999;
    if (gk > 0.6 && P.y > G - 24) for (const [a, b] of BUGS) if (P.x > a + 8 && P.x < b - 8) env.hurt(9, P.x > (a + b) / 2 ? P.x - 30 : P.x + 30);
    const low = P.y > G - 4 && SAND.some(([a, b]) => P.x > a + 10 && P.x < b - 10); sink = low ? Math.min(1, sink + dt * 0.8) : Math.max(0, sink - dt * 3); if (st) { st.speed = 205 * (1 - sink * 0.6); st.jump = jump0 * (1 - sink * 0.3); } sandT = low ? sandT + dt : 0; if (sandT > 1.1) { sandT = 0.25; env.hurt(7, P.x - P.face * 30); }
    still = P.ground && Math.abs(P.vx) < 14 ? still + dt : 0; block = Math.max(0, block - dt);
    /* 后面的人踩着主角走过的脚印跟 */ const last = trail[trail.length - 1]; if (!last || Math.hypot(P.x - last.x, P.y - G - last.y) > 5) { trail.push({ x: P.x, y: P.y - G }); if (trail.length > 420) trail.shift(); }
    crew.forEach((c, j) => { const q = trail[Math.max(0, trail.length - 1 - (j ? 4 + j * 6 : 5))]; if (!q) return; const dx = q.x - c.x, far = Math.abs(dx) > 260 ? 0.3 : 1; c.vx = clamp(dx * 9 * far, -330, 330); c.x += c.vx * dt; c.y += (q.y - c.y) * Math.min(1, dt * 13); c.anim += dt; if (Math.abs(c.vx) > 26) { c.run = 0.12; c.face = Math.sign(c.vx); } else { c.run -= dt; if (c.run <= 0) c.face = P.face; } });
    LOST.forEach((l, i) => { if (!crew.some((c) => c.i === i) && Math.abs(P.x - l[0]) < 34 && Math.abs(P.y - (G - l[1])) < 50) join(i, env); });
    rainT -= dt; if (rainT <= 0 && P.x > 1260 && P.x < 3980) { rainT = 4.2; const b = P.x + clamp(P.vx, -205, 205) * 0.8; for (const d of [-84, 0, 86]) rain.push({ x: b + d + env.rand(-10, 10), t: 1.15, w: 1.15 }); }
    for (const r of rain) { r.t -= dt; if (r.t <= 0 && !r.hit) { r.hit = true; sfx.hit(false); env.burst(r.x, G - 6, "#d8c08a", 5, 110); if (Math.abs(P.x - r.x) < 30) { if (still > 0.28) { block = 0.5; sfx.block(); env.text(P.x, P.y - 104, "挡", "#cfd6e6"); } else env.hurt(9, r.x); } } } rain = rain.filter((r) => r.t > -2.4);
    for (const s of stones) { if (s.st === "up" && P.x > s.x - 220) { s.st = "fall"; s.t = 1.05; env.shake(3); } if (s.st === "fall") { s.t -= dt; if (s.t <= 0) { s.st = "down"; sfx.rumble(0.4); env.shake(8); env.burst(s.x, G - 8, "#c9a97a", 18, 240); if (Math.abs(P.x - s.x) < 40) env.hurt(15, s.x); } } }
    if (P.x > STAY - 260) stayT += dt; if (P.x > 1258) checkpoint(mem, env, 1266); if (P.x > 2462) checkpoint(mem, env, 2470); if (P.x > 3140) checkpoint(mem, env, 3150);
    if (P.x >= END) { TRIP.n = crew.length - 1; if (st) { st.speed = 205; st.jump = jump0; } env.win(); }
  };
  L.points = [{ name: "谷里", x: 140 }, { name: "第一片流沙", x: 800 }, { name: "箭雨", x: 1300 }, { name: "第二片流沙", x: 1900 }, { name: "蝎子窝", x: 2480 }, { name: "落石", x: 3230 }];
  L.jump = (pt) => { const e = L._env; e.P.x = pt.x; e.P.y = e.GROUND; trail.length = 0; crew.length = 1; crew[0].x = pt.x - 40; LOST.forEach((l, i) => { if (l[0] < pt.x) { join(i, e, true); const c = crew[crew.length - 1]; c.x = pt.x - 40 - 26 * crew.length; c.y = 0; } }); };
  L.debug = () => ({ T, gk, phase, SAND, BUGS, HANG, ROCK, LOST, rain, stones, crew, END, still });

  const mix = (a, b, k) => { const q = (i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k); return `rgb(${q(1)},${q(3)},${q(5)})`; };
  const cliff = (ctx, W, off, base, amp, step, seed, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-10, 4); const i0 = Math.floor(off / step) - 1; for (let i = i0; i < i0 + W / step + 3; i++) { const x = i * step - off, h = base + hash(i + seed) * amp; ctx.lineTo(x, -h); ctx.lineTo(x + step * 0.62, -h - hash(i + seed + 40) * 10); ctx.lineTo(x + step * 0.8, -h * 0.72); } ctx.lineTo(W + 10, 4); ctx.fill(); };
  const person = (ctx, c, x, y, extra) => man(ctx, c.i < 0 ? "gaoerdeOld" : "soldierWest", x, y, { face: c.face, st: c.run > 0 ? "run" : "idle", vx: c.run > 0 ? 160 : 0, anim: c.anim, rig: c.rig, ...extra });
  /* 流浪的人留下的棚子 */
  const hut = (ctx, x, k) => { ctx.fillStyle = "rgba(40,28,20,0.45)"; ctx.fillRect(x - 32 * k, -40 * k, 60 * k, 40 * k); ctx.fillStyle = "#6a5238"; ctx.fillRect(x - 35 * k, -50 * k, 4, 50 * k); ctx.fillRect(x + 27 * k, -36 * k, 4, 36 * k); ctx.fillStyle = "#a88a5e"; ctx.beginPath(); ctx.moveTo(x - 46 * k, -52 * k); ctx.lineTo(x + 40 * k, -34 * k); ctx.lineTo(x + 40 * k, -28 * k); ctx.lineTo(x - 44 * k, -45 * k); ctx.fill(); };
  /* 蝎子：翘着尾巴 */
  const bug = (ctx, x, y, t, f) => { ctx.save(); ctx.translate(x, y); ctx.scale(f * 1.2, 1.2); ctx.strokeStyle = "#4a2218"; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 4; i++) { const q = -6 + i * 4; ctx.moveTo(q, -4); ctx.lineTo(q - 3 + Math.sin(t * 13 + i * 1.7) * 2, 0); } ctx.moveTo(9, -5); ctx.quadraticCurveTo(15, -11, 19, -6); ctx.moveTo(9, -4); ctx.quadraticCurveTo(15, -1, 19, -4); ctx.stroke(); ctx.lineWidth = 3.2; ctx.strokeStyle = "#7a3a26"; ctx.beginPath(); ctx.moveTo(-7, -5); ctx.bezierCurveTo(-18, -7, -18, -22 + Math.sin(t * 4 + x) * 1.5, -5, -21); ctx.stroke(); ctx.fillStyle = "#8a442c"; ctx.beginPath(); ctx.ellipse(0, -5.4, 9.5, 4.4, 0, 0, 7); ctx.ellipse(8, -5.2, 4, 3.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#ff6a55"; ctx.beginPath(); ctx.moveTo(-7, -24); ctx.lineTo(1, -18); ctx.lineTo(-6, -18.6); ctx.fill(); ctx.restore(); };
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, t = T, wind = 1 - gk;
    ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, H - G, [[0, mix("#8b725e", "#8496a4", gk)], [0.62, mix("#bd976a", "#d6c09a", gk)], [1, mix("#cfa670", "#eed7a6", gk)]]); glow(ctx, W * 0.72, -G * 0.62, 150, "255,240,200", 0.2 + 0.32 * gk);
    cliff(ctx, W, cam * 0.14, 108, 60, 150, 3, mix("#a98866", "#b59b82", gk)); cliff(ctx, W, cam * 0.34, 82, 74, 128, 17, mix("#84674b", "#94765c", gk));
    const o = cam * 0.34; for (let i = Math.floor(o / 128) - 1; i < o / 128 + W / 128 + 1; i++) if (P0(env) > 1200 && i % 2 === 0) { const x = i * 128 - o + 40, h = 82 + hash(i + 17) * 74; man(ctx, "soldierGold2", x, -h - 2, { face: x > W / 2 ? -1 : 1, anim: t + i, pose: rain.some((r) => r.t > 0) ? "aim" : "bow", k: 0.58 }); }
    /* 承河：贴着山脚，从这道口子穿过去 */ ctx.fillStyle = mix("#a58a64", "#ab9270", gk); ctx.fillRect(0, -26, W, 28); ctx.fillStyle = mix("#8f9c92", "#7ea6b0", gk); ctx.fillRect(0, -21, W, 11); ctx.fillStyle = "rgba(255,255,255,0.34)"; for (let i = 0; i < W / 34 + 2; i++) { const x = (((i * 34 - t * 44 - cam * 0.5) % (W + 68)) + W + 68) % (W + 68) - 34; ctx.fillRect(x, -19 + (i % 3) * 2.8, 11 + hash(i) * 11, 1.2); }
    for (let i = 0; i < 7; i++) { const x = 250 + i * 470 + hash(i) * 120 - cam * 0.62; if (x > -80 && x < W + 80) hut(ctx, x, 0.86 + hash(i + 3) * 0.3); }
    ctx.fillStyle = mix("#9b7c52", "#a4875c", gk); ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = mix("#c09d68", "#cbab78", gk); ctx.fillRect(0, 0, W, 3); ctx.strokeStyle = "rgba(80,54,34,0.3)"; ctx.lineWidth = 1.4; ctx.beginPath(); for (let i = Math.floor(cam / 58) - 1; i < (cam + W) / 58 + 1; i++) { const x = i * 58 - cam + hash(i) * 26, y = 12 + hash(i + 3) * 26; ctx.moveTo(x, y); ctx.lineTo(x + 13, y + 5); ctx.lineTo(x + 22, y - 2); ctx.moveTo(x + 13, y + 5); ctx.lineTo(x + 11, y + 13); } ctx.stroke();
    ctx.lineWidth = 1.5; for (let i = Math.floor(cam / 21) - 1; i < (cam + W) / 21 + 1; i++) { const x = i * 21 - cam + hash(i) * 14, l = 4 + hash(i + 7) * 9, s = Math.sin(t * 1.7 + i) * 1.4 + wind * (6 + Math.sin(t * 17 + i) * 2); ctx.strokeStyle = i % 3 ? "#8f7a46" : "#a89458"; ctx.beginPath(); ctx.moveTo(x, 1); ctx.quadraticCurveTo(x, -l * 0.6, x + s, -l * (1 - wind * 0.4)); ctx.stroke(); } /* 干草：风一来全倒向一边 */
    for (const [a, b] of SAND) { const x0 = a - cam, x1 = b - cam; if (x1 < -20 || x0 > W + 20) continue; const q = ctx.createLinearGradient(0, 0, 0, 40); q.addColorStop(0, "#dcbc7e"); q.addColorStop(1, "#a98650"); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(x0 + 16, 34, x0 + 60, 38); ctx.lineTo(x1 - 60, 38); ctx.quadraticCurveTo(x1 - 16, 34, x1, 0); ctx.fill(); ctx.strokeStyle = "rgba(110,80,40,0.5)"; ctx.lineWidth = 1.5; for (let r = 0; r < 4; r++) { ctx.beginPath(); for (let x = x0 + 14 + r * 10; x < x1 - 14 - r * 10; x += 8) { const y = 5 + r * 8 + Math.sin(x * 0.05 + cam * 0.05 + t * 1.6 + r) * 2; if (x === x0 + 14 + r * 10) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); } }
    ctx.restore();
    LOST.forEach((l, i) => { if (crew.some((c) => c.i === i)) return; const x = l[0] - cam; if (x < -60 || x > W + 60) return; man(ctx, "soldierWest", x, G - l[1], { face: env.P.x < l[0] ? -1 : 1, anim: t + i, pose: "crouch" }); const d = Math.abs(env.P.x - l[0]); if (d < 250) say(ctx, x, G - l[1] - 76, l[2], clamp((250 - d) / 60, 0, 1)); else { ctx.fillStyle = "#fff3c4"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "center"; ctx.fillText("!", x, G - l[1] - 74 + Math.sin(t * 4) * 2); } });
    for (let j = crew.length - 1; j > 0; j--) { const c = crew[j]; person(ctx, c, c.x - cam, G + c.y); } const g0 = crew[0], up = block > 0 || (still > 0.28 && rain.some((r) => r.t > 0 && Math.abs(r.x - env.P.x) < 130)); if (!up) person(ctx, g0, g0.x - cam, G + g0.y, still > 0.28 ? { pose: null } : {});
  };
  const P0 = (env) => env.P.x;
  L.drawPlat = (ctx, pl, x, y, env) => {
    const G = env.GROUND, t = T; if (pl.rock) { ctx.fillStyle = "#86694e"; ctx.beginPath(); ctx.moveTo(x - 6, G + 2); ctx.lineTo(x + 2, y + 8); ctx.lineTo(x + 12, y); ctx.lineTo(x + pl.w - 10, y); ctx.lineTo(x + pl.w + 1, y + 10); ctx.lineTo(x + pl.w + 7, G + 2); ctx.fill(); ctx.fillStyle = "#b0906c"; ctx.beginPath(); ctx.moveTo(x + 2, y + 8); ctx.lineTo(x + 12, y); ctx.lineTo(x + pl.w - 10, y); ctx.lineTo(x + pl.w + 1, y + 10); ctx.lineTo(x + pl.w * 0.5, y + 7); ctx.fill(); return true; } return true;
  };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W } = env, t = T, p = phase(T), warn = p.left < 1.1;
    /* 吊板：两根绳子从崖上吊下来。快起风了先抖，风大的时候荡到一边去 */
    for (const pl of L.plats) if (pl.hang) { const cx0 = pl.x + pl.w / 2 - cam; if (cx0 < -260 || cx0 > W + 160) continue; const top = -24, len = G - pl.h0 - top, off = clamp((0.55 - gk) / 0.55, 0, 1), a = off * (0.62 + 0.2 * Math.sin(t * 5.2 + pl.x)) * Math.min(1, 270 / len), sh = warn && p.calm ? Math.sin(t * 36 + pl.x) * 1.8 : 0, cx = cx0 + Math.sin(a) * len + sh, y = top + Math.cos(a) * len, hw = pl.w / 2;
      ctx.strokeStyle = "#8a7250"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx0 - hw + 8, top); ctx.lineTo(cx - (hw - 8) * Math.cos(a), y + (hw - 8) * Math.sin(a) + 3); ctx.moveTo(cx0 + hw - 8, top); ctx.lineTo(cx + (hw - 8) * Math.cos(a), y - (hw - 8) * Math.sin(a) + 3); ctx.stroke();
      ctx.save(); ctx.translate(cx, y); ctx.rotate(-a + off * 0.24 * Math.sin(t * 7 + pl.x)); ctx.fillStyle = off > 0.2 ? "#7a5c3a" : warn && p.calm ? "#a07c48" : "#94703f"; ctx.fillRect(-hw, 0, pl.w, 9); ctx.fillStyle = off > 0.2 ? "#94744c" : "#c9a264"; ctx.fillRect(-hw, 0, pl.w, 3); ctx.fillStyle = "rgba(50,32,18,0.45)"; for (let i = 1; i < 4; i++) ctx.fillRect(-hw + i * pl.w / 4, 0, 1.6, 9); ctx.fillStyle = "#c9b27a"; ctx.fillRect(-hw + 5, -2, 6, 13); ctx.fillRect(hw - 11, -2, 6, 13); ctx.restore(); }
    /* 蝎子窝：风停了从洞里爬出来 */
    for (const [a, b] of BUGS) { const x0 = a - cam, x1 = b - cam; if (x1 < -20 || x0 > W + 20) continue; const n = Math.round((b - a) / 27), mid = (x0 + x1) / 2; ctx.fillStyle = `rgba(206,62,44,${0.2 * gk})`; ctx.beginPath(); ctx.ellipse(mid, G + 4, (b - a) / 2 + 4, 9, 0, 0, 7); ctx.fill(); for (let i = 0; i < n; i++) { ctx.fillStyle = "#4f3a26"; ctx.beginPath(); ctx.ellipse(x0 + 14 + i * 27, G + 4, 6.5, 2.4, 0, 0, 7); ctx.fill(); } if (gk > 0.02) { ctx.save(); ctx.beginPath(); ctx.rect(x0 - 30, G - 70, b - a + 60, 73); ctx.clip(); for (let i = 0; i < n; i++) bug(ctx, x0 + 14 + i * 27 + Math.sin(t * 1.2 + i * 2.1) * 6, G + 2 + (1 - gk) * 32, t + i, i % 2 ? 1 : -1); ctx.restore(); } }
    const g0 = crew[0], up = block > 0 || (still > 0.28 && rain.some((r) => r.t > 0 && Math.abs(r.x - env.P.x) < 130)); if (up) { /* 高尔德站到旁边，把盾举过头顶 */ person(ctx, g0, env.P.x - cam - env.P.face * 26, G + g0.y, { face: env.P.face, st: "idle", vx: 0, pose: { fa1: -1.15, fa2: -1.5, lean: -0.04, head: -0.2 } }); ctx.save(); ctx.translate(env.P.x - cam - env.P.face * 6, env.P.y - 98 + (block > 0 ? Math.sin(t * 60) * 1.6 : 0)); ctx.rotate(-0.08 * env.P.face); ctx.fillStyle = "#8d94a6"; ctx.beginPath(); ctx.moveTo(-46, 6); ctx.quadraticCurveTo(0, -15, 46, 6); ctx.quadraticCurveTo(0, 1, -46, 6); ctx.fill(); ctx.strokeStyle = block > 0 ? "#fff" : "#d9dde4"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-46, 6); ctx.quadraticCurveTo(0, -15, 46, 6); ctx.stroke(); ctx.restore(); }
    for (const r of rain) { const x = r.x - cam; if (r.t > 0) { const k = 1 - r.t / r.w; ctx.strokeStyle = `rgba(214,70,50,${0.35 + 0.5 * k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, G + 3, 27, 6, 0, 0, 7); ctx.stroke(); ctx.fillStyle = `rgba(214,70,50,${0.1 + 0.25 * k})`; ctx.beginPath(); ctx.ellipse(x, G + 3, 27 * k, 6 * k, 0, 0, 7); ctx.fill(); if (r.t < 0.2) for (let i = 0; i < 4; i++) arrow(ctx, x - 16 + i * 11, G - 20 - (r.t / 0.2) * 420 - i * 22, D, "#efe0bc", 26); } else { ctx.globalAlpha = clamp((r.t + 2.4) / 0.6, 0, 1); for (let i = 0; i < 4; i++) arrow(ctx, x - 17 + i * 11, G + 1 + (i % 2) * 3, D + 0.12 * (i - 1.5), "#d8c79c", 22); ctx.globalAlpha = 1; } }
    for (const s of stones) { const x = s.x - cam; if (s.st === "up" || x < -80 || x > W + 80) continue; const k = s.st === "down" ? 1 : clamp(1 - s.t / 1.05, 0, 1), y = G - 20 - (s.st === "down" ? 0 : (1 - k * k) * 460); if (s.st === "fall") { ctx.fillStyle = `rgba(60,36,20,${0.2 + 0.35 * k})`; ctx.beginPath(); ctx.ellipse(x, G + 3, 18 + 20 * k, 5 + 3 * k, 0, 0, 7); ctx.fill(); } ctx.save(); ctx.translate(x, y); ctx.rotate(s.st === "down" ? 0.2 : k * 3 + s.x); ctx.fillStyle = "#8f6f50"; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = 25 + hash(i + s.x) * 9; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.86); } ctx.fill(); ctx.fillStyle = "rgba(255,232,190,0.2)"; ctx.beginPath(); ctx.arc(-6, -8, 13, 0, 7); ctx.fill(); ctx.restore(); }
    const sx = STAY - cam; if (sx > -100 && sx < W + 100) { /* 崖上那个够不着的人 */ ctx.fillStyle = "#86694e"; ctx.beginPath(); ctx.moveTo(sx - 66, G - 142); ctx.lineTo(sx + 70, G - 146); ctx.lineTo(sx + 44, G - 122); ctx.lineTo(sx - 30, G - 118); ctx.fill(); man(ctx, "soldierWest", sx, G - 143, { face: -1, anim: t, pose: "aim" }); if (stayT > 0) say(ctx, sx, G - 236, stayT < 2.6 ? "王上，走吧。" : "我给你们挡一会儿。", clamp(stayT * 3, 0, 1)); }
    const ex = END + 60 - cam; if (ex < W + 200) { for (let i = 0; i < 12; i++) { const r = 34 + hash(i + 3) * 22; ctx.fillStyle = i % 2 ? "#86684a" : "#9a7a58"; ctx.beginPath(); ctx.ellipse(ex + 30 + (i % 4) * 46, G - 14 - Math.floor(i / 4) * 52, r, r * 0.84, hash(i), 0, 7); ctx.fill(); } }
    const wind = 1 - gk; if (wind > 0.02) { /* 风裹着沙子，从沙漠那边往这边吹 */ ctx.strokeStyle = `rgba(250,222,170,${0.55 * wind})`; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < 48; i++) { const sp = 480 + hash(i) * 460, x = ((t * sp + hash(i + 4) * (W + 220)) % (W + 220)) - 110, y = G - 4 - hash(i + 9) * Math.min(G, 260); ctx.moveTo(x, y); ctx.lineTo(x + 24 + hash(i) * 44, y - 2 + Math.sin(t * 3 + i) * 2); } ctx.stroke(); }
  };
  L.drawOver = (ctx, env) => { ctx.fillStyle = `rgba(206,162,104,${0.2 * (1 - gk)})`; ctx.fillRect(0, 0, env.W, env.H); vignette(ctx, env.W, env.H, 0.3); };
  L.hud = (ctx, env) => { const p = phase(T), n = crew.length - 1, s = Math.ceil(p.left); banner(ctx, env, n ? `往谷口退 · 带上了 ${n} 个人` : "往谷口退，路上还有自己人", (p.calm ? "风停了：吊板能踩，蝎子出来了" : "起风了：蝎子钻回去了，吊板站不住") + ` · ${s}`); progress(ctx, env, env.P.x / END, "#e6cf8a"); progress(ctx, env, p.left / (p.calm ? CALM : CYCLE - CALM), p.calm ? "#9cc4d0" : "#d8a566", 1); };
  return L;
}

export const levels = { "withered-valley": testable(valley) };
