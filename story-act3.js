/* 第三幕「新分城」（136—139 年）：牢里、三个人、出逃。上面是剧本，下面是关卡 roof-run（屋顶）和 night-escape（出逃）。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { man, say, vignette, alertBar, guardSet, checkpoint, restore, sfx, clamp, hash, pushOut, banner, progress, hudPos, testable, grad, stars, moon, roofs, bricks, battlement, wallTorch, temple2, glow, flag } from "./story-kit.js?v=1798262786";

export const scenes = [
  { type: "card", title: "第二时代 · 136年 · 王城新分城", lines: ["城墙里面，关着一些王上不想杀、也不想放的人。", "西蒙十三岁，是最小的一个。"] },
  { type: "talk", bg: "cell", cast: [{ id: "ximengRobe", x: 0.17, face: 1, pose: "sit" }, { id: "gaoerde", x: 0.8, face: -1 }], lines: [
    { note: "夜。铁栏外面站着一个看守。长盾，短矛，脸上一张旧面具。" },
    { note: "西蒙认得那张面具。" },
    { who: "ximengRobe", text: "你是工地上那个人。" },
    { who: "gaoerde", text: "……", name: "看守" },
    { who: "ximengRobe", text: "扛石头的。你不说话。" },
    { note: "看守把一只碗从铁栏底下推进来。", set: { gaoerde: { x: 0.7 } } },
    { who: "gaoerde", text: "吃。", name: "看守" },
    { who: "ximengRobe", mood: "愣住", text: "……你会说话？" },
    { who: "gaoerde", text: "会。", name: "看守" },
    { who: "ximengRobe", text: "那你在工地上怎么不说？" },
    { who: "gaoerde", text: "没什么要说的。", name: "看守" },
    { note: "西蒙没碰那只碗。" },
    { who: "ximengRobe", text: "你是他们的人。" },
    { who: "gaoerde", text: "穿他们的衣服。", name: "看守" },
    { who: "ximengRobe", mood: "站起来", text: "那天夜里，你也在。", set: { ximeng: { pose: null, x: 0.3 } } },
    { who: "gaoerde", text: "在。", name: "看守" },
    { who: "gaoerde", text: "你爸让他们从后面走。老工头走不动，我背他出去的。", name: "看守" },
    { who: "gaoerde", text: "再回来，晚了。", name: "看守" },
    { who: "ximengRobe", mood: "低着头", text: "……", set: { ximeng: { pose: "down" } } },
    { who: "ximengRobe", text: "老工头还活着？" },
    { who: "gaoerde", text: "活着。", name: "看守" },
    { note: "过了很久，西蒙把碗端起来，吃完了。", set: { ximeng: { x: 0.17, pose: "sit" } } },
    { who: "gaoerde", text: "那件衣服。", name: "看守" },
    { who: "ximengRobe", mood: "把衣角攥紧", text: "不给。" },
    { who: "gaoerde", text: "不要。", name: "看守" },
    { who: "gaoerde", text: "我见过它。", name: "看守" },
    { who: "ximengRobe", text: "在哪儿？" },
    { who: "gaoerde", text: "金宫。有人把我从里头带出来，拿它裹着我。", name: "看守" },
    { who: "gaoerde", text: "他说，裹紧了，别松手。", name: "看守" },
    { who: "ximengRobe", text: "……是太子。" },
    { note: "看守没答。他隔着铁栏，指了指衣角。", set: { gaoerde: { as: "gaoerdeBare", pose: "point" } } },
    { who: "gaoerdeBare", text: "那时候，还没有这块补丁。", name: "看守" },
    { who: "ximengRobe", text: "哪块？" },
    { who: "gaoerdeBare", text: "蓝的那块。", name: "看守" },
    { note: "西蒙低头找到那块蓝布，摸了一会儿。", set: { gaoerde: { as: "gaoerde", pose: null } } },
    { who: "ximengRobe", text: "我叫西蒙。" },
    { who: "gaoerde", text: "知道。", name: "看守" },
    { who: "ximengRobe", text: "你呢？" },
    { who: "gaoerde", text: "高尔德。" },
  ] },
  { type: "talk", bg: "cell-day", cast: [{ id: "ximengTeen", x: 0.24, face: 1 }, { id: "gaoerde", x: 0.76, face: -1 }], lines: [
    { note: "两年以后。墙上划的日子，快排到门边了。" },
    { who: "gaoerde", text: "你的。" },
    { note: "铁栏底下推进来一个纸包。里面是药，还有一张字条，只有四个字：学堂还在。" },
    { who: "ximengTeen", text: "又是边境来的？" },
    { who: "gaoerde", text: "学堂的先生。维若。" },
    { who: "ximengTeen", text: "我不认识她。" },
    { who: "gaoerde", text: "她认识那件衣服。" },
    { who: "ximengTeen", mood: "看着字条", text: "……她是不是以为，太子还在？" },
    { who: "gaoerde", text: "她知道。" },
    { who: "gaoerde", text: "所以才写给你。" },
  ] },
  { type: "card", title: "138年 · 秋" , lines: ["犯人每天能在院子里待半个时辰。", "那一年，王上手里多了一批质子。"] },
  { type: "talk", bg: "court", cast: [{ id: "ximengTeen", x: 0.22, face: 1 }, { id: "xiancai", x: 0.62, face: -1, pose: "sit" }], lines: [
    { note: "墙根底下坐着一个人，膝盖上摊着一卷纸，一直在写。" },
    { who: "ximengTeen", text: "你写什么？", set: { ximeng: { x: 0.4 } } },
    { who: "xiancai", mood: "没抬头", text: "家信。" },
    { who: "ximengTeen", text: "家信写那么长？" },
    { who: "xiancai", text: "家大。" },
    { note: "那卷纸从他膝盖上一直垂到地上。" },
    { who: "ximengTeen", text: "你也是犯人？" },
    { who: "xiancai", text: "质子。" },
    { who: "ximengTeen", text: "有什么不一样？" },
    { who: "xiancai", mood: "想了想", text: "我的窗户没有栏杆。" },
    { who: "ximengTeen", text: "那你怎么不走？" },
    { who: "xiancai", text: "我走了，家里就得换一个人来。" },
    { note: "头顶忽然有人念出声来。", set: { xiling: { x: 0.8, face: -1, up: 74, pop: true } }, fx: "sfx:joy:blink" },
    { who: "xiling", name: "？？？", text: "「今日无事。守门的换了一班。西工的儿子又在看墙。」" },
    { who: "xiancai", mood: "飞快地把纸卷起来", text: "……", set: { xiancai: { pose: null, face: 1 } } },
    { who: "ximengTeen", text: "你家里人认识我爸？" },
    { who: "xiancai", text: "……" },
    { who: "ximengTeen", text: "你写错了。", set: { xiancai: { face: -1 } } },
    { who: "xiancai", text: "哪儿错了？" },
    { who: "ximengTeen", text: "我没在看墙。我在看树。" },
    { note: "闲材把纸打开，划掉一个字，重新写了一个。" },
    { who: "ximengTeen", mood: "抬头", text: "你是谁？怎么进来的？" },
    { who: "xiling", name: "？？？", text: "走进来的呀。" },
    { who: "ximengTeen", text: "门锁着。" },
    { who: "xiling", name: "？？？", text: "有门吗？" },
    { note: "墙头上的人不见了。再一看，已经站在两个人中间，落地没有声音。", set: { xiling: "vanish" }, fx: "sfx:joy:blink" },
    { who: "xiling", text: "喜灵。喜灵的喜，喜灵的灵。", set: { ximeng: { x: 0.24 }, xiling: { x: 0.46, face: -1, up: 0, pop: true }, xiancai: { x: 0.72 } } },
    { who: "xiancai", mood: "一边写", text: "个子矮，白头发，拄拐杖。不走门。" },
    { who: "xiling", text: "你把我也写进去啦？写好看一点！", set: { xiling: { face: 1 } } },
    { who: "xiancai", text: "我只写看见的。" },
    { who: "xiling", text: "那你看见什么了？" },
    { who: "xiancai", mood: "笔停了一下", text: "……在笑。" },
    { note: "喜灵绕着西蒙转了一圈，戳了戳那件百衲衣。", set: { xiling: { x: 0.34, face: -1 } } },
    { who: "xiling", text: "这件衣服里住着好多人。" },
    { who: "ximengTeen", text: "就是件旧衣服。" },
    { who: "xiling", text: "这儿还空着一块呢。" },
    { note: "钟响了。半个时辰到了。" },
    { who: "xiling", text: "明天我还来！" },
    { who: "ximengTeen", text: "你没有别的地方去吗？" },
    { who: "xiling", text: "有呀。哪儿都能去。" },
    { who: "xiling", text: "可这儿有两个人。" },
  ] },
  { type: "level", id: "roof-run", name: "屋顶上面", hero: "ximengTeen", intro: "夜里，喜灵把牢门当成没有，拉着西蒙就跑。", how: "跟着地上的光点走，踩进去就能闪到对面。别让提灯的守卫照到，烟囱后面能躲。" },
  { type: "talk", bg: "roof", cast: [{ id: "ximengTeen", x: 0.24, face: 1, pose: "sit" }, { id: "xiancai", x: 0.47, face: 1, pose: "sit" }, { id: "xiling", x: 0.74, face: -1 }], lines: [
    { note: "从这儿看得见整座王城，还有城外那座快修好的神殿。灯火一层一层，亮到半空。" },
    { who: "ximengTeen", text: "我爸就是修那个的。上一座。" },
    { who: "xiancai", text: "我知道。" },
    { who: "ximengTeen", text: "你写过？" },
    { who: "xiancai", text: "名册上有。「西工，工匠，死于叛乱。」" },
    { who: "ximengTeen", text: "不是叛乱。" },
    { who: "xiancai", text: "……那该写什么？" },
    { who: "ximengTeen", mood: "想了很久", text: "他是去请愿的。" },
    { note: "闲材摸出炭笔，在黑暗里写了几个字。" },
    { who: "xiling", text: "你们两个说话好慢。", set: { xiling: { x: 0.68 } } },
    { who: "xiling", text: "你们以后想干什么？" },
    { who: "ximengTeen", text: "出去。" },
    { who: "xiling", text: "出去干什么？" },
    { who: "ximengTeen", text: "找凯里。" },
    { who: "xiling", text: "找到了呢？" },
    { who: "ximengTeen", text: "……没想过。" },
    { who: "xiling", mood: "转头问闲材", text: "你呢？" },
    { who: "xiancai", text: "我听安排。" },
    { who: "ximengTeen", text: "没问你安排。问你想干什么。" },
    { who: "xiancai", text: "……没人问过我这个。" },
    { who: "ximengTeen", text: "我问了。" },
    { note: "风从瓦上吹过去。闲材很久没说话。" },
    { who: "xiancai", text: "等我想好了，告诉你。" },
    { who: "xiling", text: "那我呢？我呢？都没人问我！" },
    { who: "ximengTeen", text: "你想干什么？" },
    { who: "xiling", mood: "指了指他们俩", text: "现在这样呀。", fx: "+star" },
    { note: "那天夜里，三个人谁也没再说话。" },
  ] },
  { type: "card", title: "139年 · 开春", lines: ["凯里的第二座神殿，还差一个顶。", "工地上又缺人了。"] },
  { type: "talk", bg: "cell-late", cast: [{ id: "ximengTeen", x: 0.22, face: 1 }, { id: "gaoerde", x: 0.76, face: -1 }], lines: [
    { who: "gaoerde", text: "你满十六了。" },
    { who: "ximengTeen", text: "你记得啊。" },
    { who: "gaoerde", text: "名单记得。" },
    { who: "gaoerde", text: "满十六的，送去神殿工地。" },
    { who: "ximengTeen", text: "……干到什么时候？" },
    { note: "高尔德没答。" },
    { who: "ximengTeen", text: "什么时候走？" },
    { who: "gaoerde", text: "后天，天亮。" },
    { note: "西蒙没说话。他看着墙上那些道子。" },
    { who: "gaoerde", text: "明天夜里，北门是我守。" },
    { who: "ximengTeen", text: "你跟我说这个干什么？" },
    { who: "gaoerde", mood: "转过身去", text: "没什么要说的。", set: { gaoerde: { face: 1 } } },
  ] },
  { type: "talk", bg: "court-dusk", cast: [{ id: "ximengTeen", x: 0.26, face: 1 }, { id: "xiancai", x: 0.82, face: 1, pose: "sit" }], lines: [
    { note: "第二天傍晚，院子里。" },
    { who: "xiling", text: "给你！", set: { xiling: { x: 0.44, face: -1, pop: true, pose: "give" } }, fx: "sfx:joy:blink" },
    { note: "是闲材那卷纸。哪一队几时换班，哪盏灯几时亮、几时灭，一行一行，写了两年多。" },
    { who: "ximengTeen", text: "……他知道你拿了？", set: { xiling: { pose: null } } },
    { who: "xiling", text: "知道呀。他看着我拿的。" },
    { note: "院子另一头，闲材低着头，在写一卷新的。" },
    { who: "ximengTeen", text: "你不拦？", set: { ximeng: { x: 0.58 }, xiling: { x: 0.36, face: 1 } } },
    { who: "xiancai", mood: "没回头", text: "没人安排我拦。" },
    { who: "ximengTeen", text: "跟我一起走。" },
    { who: "xiancai", text: "我走了，家里就得换一个人来。" },
    { who: "ximengTeen", text: "……" },
    { who: "xiancai", text: "纸别弄丢了。" },
    { who: "xiancai", text: "后面还空着好几页。路上看见什么，替我记着。", set: { xiancai: { face: -1 } } },
  ] },
  { type: "level", id: "night-escape", name: "今日无事", hero: "ximengTeen", intro: "照着闲材的记录走。每盏灯几时亮、几时灭，他都写下来了。", how: "上面那条就是闲材的记录：黄的一段是灯亮着，竖线是现在。等灯灭了再过去，板车后面能躲。" },
  { type: "talk", bg: "gate-night", cast: [{ id: "ximengTeen", x: 0.16, face: 1 }, { id: "gaoerde", x: 0.8, face: -1 }], lines: [
    { note: "北门。门开着一条缝。" },
    { note: "高尔德站在门边。他看见了西蒙。" },
    { note: "他转过身，脸对着墙。", set: { gaoerde: { face: 1 } } },
    { note: "西蒙从他背后走过去。走到一半，停住了。", set: { ximeng: { x: 0.54 } } },
    { who: "ximengTeen", text: "你会怎么样？" },
    { who: "gaoerde", mood: "没回头", text: "我没看见。" },
    { who: "ximengTeen", text: "……" },
    { who: "gaoerde", text: "路上冷。衣服裹紧。" },
    { note: "西蒙把百衲衣裹紧，从门缝里钻了出去。", set: { ximeng: null } },
    { who: "soldier", mood: "举着灯跑过来", text: "高尔德！刚才看见什么没有？", set: { soldier: { x: 0.34, face: 1 } } },
    { who: "gaoerde", text: "猫。", set: { gaoerde: { face: -1 } } },
    { who: "soldier", text: "……猫？" },
    { who: "gaoerde", text: "挺大一只。" },
  ] },
  { type: "card", lines: ["西蒙十六岁那年，逃出了新分城。", "闲材没有走。", "他那天的记录只有四个字：今日无事。"] },
];

/* ================= 关卡一：屋顶上面 =================
   喜灵在前面点出一个个光点，踩进去就闪到下一处。地上、屋顶上有提灯的守卫，被照到半秒就算发现。
   第三段的光点一会儿亮一会儿灭（喜灵在逗他），要等它亮。 */
function roofRun(mem) {
  const L = { length: 4320, startX: 130, unarmed: true, noHp: true };
  const GOAL = 4080, WALLS = [{ x: 690, w: 74 }, { x: 3330, w: 82 }];
  L.plats = [
    { x: 690, w: 74, h: 900, solid: true, kind: "tower" },
    { x: 1010, w: 66, h: 56, solid: true, kind: "crate" }, { x: 1080, w: 430, h: 112, kind: "roof" },
    { x: 1930, w: 640, h: 112, kind: "roof" },
    { x: 2690, w: 96, h: 72, kind: "sill" }, { x: 3110, w: 110, h: 112, kind: "sill" },
    { x: 3330, w: 82, h: 900, solid: true, kind: "tower" },
    { x: 3560, w: 70, h: 60, solid: true, kind: "crate" }, { x: 3630, w: 560, h: 116, kind: "roof" },
  ];
  /* 光点：在哪 → 到哪；on = 一会儿亮一会儿灭 [亮几秒, 灭几秒]；wait 喜灵在哪等；hi 喜灵喊的话 */
  const SPOTS = [
    { x: 610, h: 0, to: [830, 0], wait: 646, hi: "这边这边！" },
    { x: 1470, h: 112, to: [1975, 112], wait: 1436, hi: "跳不过去的。踩这个！" },
    { x: 2738, h: 72, to: [3150, 112], wait: 2716, hi: "亮了才算哦。", on: [1.1, 1.5] },
    { x: 3262, h: 0, to: [3480, 0], wait: 3240, hi: "最后一个！", on: [0.8, 1.2] },
  ];
  const STACKS = [2110, 2290, 2470]; /* 烟囱：站在后面就看不见 */
  const G1 = () => [
    { x: 1200, a: 1130, b: 1560, face: 1, sp: 62 }, { x: 1700, a: 1600, b: 1880, face: -1, sp: 54 },
    { x: 2180, a: 2020, b: 2540, face: 1, sp: 58, h: 112, range: 190 },
    { x: 2800, a: 2620, b: 3000, face: 1, sp: 60 }, { x: 3020, a: 2860, b: 3180, face: -1, sp: 66 },
  ];
  let guards, i, alert, seen, hidden, xl, t, hop;
  L.init = (env) => {
    guards = guardSet(G1, { range: 200 }); alert = 0; seen = null; hidden = false; t = 0; hop = 0; i = mem.i || 0; xl = { x: SPOTS[i] ? SPOTS[i].wait : 3900, k: 1 }; restore(mem, env, L);
  };
  const lit = (s) => !s.on || t % (s.on[0] + s.on[1]) < s.on[0];
  L.update = (dt, env) => {
    const P = env.P, G = env.GROUND; t += dt; hop = Math.max(0, hop - dt); xl.k = Math.min(1, xl.k + dt * 3); pushOut(env, L.plats); if (env.S.lvDone) return;
    hidden = Math.abs(P.y - (G - 112)) < 4 && STACKS.some((x) => Math.abs(P.x - x) < 20);
    seen = guards.tick(dt, env, hidden); alert = seen ? alert + dt / 0.55 : Math.max(0, alert - dt * 0.8);
    if (alert >= 1) { alert = 1; env.shake(6); env.fail("被巡夜的看见了"); return; }
    SPOTS.forEach((s, n) => {
      if (hop > 0 || !lit(s) || Math.abs(P.x - s.x) > 24 || Math.abs(P.y - (G - s.h)) > 30) return;
      const to = s.to; env.burst(P.x, P.y - 40, "#ffe08a", 22, 260); P.x = to[0]; P.y = G - to[1]; P.vx = 0; P.vy = 0; P.st = "idle"; P.ground = true; P.jumps = 0; P.inv = 0.3; hop = 0.4; alert = 0;
      env.burst(P.x, P.y - 40, "#ffe08a", 26, 280); sfx.joy("blink"); if (n >= i) { i = n + 1; mem.i = i; checkpoint(mem, env, to[0], to[1]); xl = { x: SPOTS[i] ? SPOTS[i].wait : 3900, k: 0 }; sfx.joy("giggle"); }
    });
    if (P.x > 1090 && P.x < 1500 && P.y < G - 100) checkpoint(mem, env, 1110, 112);
    if (P.x >= GOAL && P.y < G - 100) { env.win(); }
  };
  L.points = [{ name: "起点", x: 130 }, ...SPOTS.map((s, n) => ({ name: `第 ${n + 1} 个光点`, x: s.x - 60, h: s.h, i: n })), { name: "终点前", x: 3700, h: 116, i: 4 }];
  L.jump = (pt) => { const e = L._env; i = pt.i || 0; e.P.x = pt.x; e.P.y = e.GROUND - (pt.h || 0); xl = { x: SPOTS[i] ? SPOTS[i].wait : 3900, k: 1 }; };
  L.debug = () => ({ alert, hidden, i, SPOTS, lit, GOAL, guards: guards.list });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, T = env.S.time; ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, H - G, [[0, "#0a0e22"], [0.6, "#1b2145"], [1, "#352f58"]]); stars(ctx, W, G, T, 80, 0.8); moon(ctx, W * 0.78, -G * 0.74, 12);
    ctx.save(); ctx.translate(-cam * 0.12, 0); temple2(ctx, W * 0.55 + 260, -34, 1.15, 0.72, "#282542", "#453f60", T, true); ctx.restore();
    ctx.save(); ctx.translate(-cam * 0.25, 0); roofs(ctx, W + L.length * 0.25, -46, "#1a1930", 3, true, T); ctx.restore();
    ctx.save(); ctx.translate(-cam * 0.5, 0); roofs(ctx, W + L.length * 0.5, -4, "#141328", 17, true, T); ctx.restore();
    ctx.fillStyle = "#1c1b2c"; ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = "#39364e"; ctx.fillRect(0, 0, W, 2); ctx.fillStyle = "rgba(255,255,255,0.03)"; for (let k = -1; k < W / 46 + 1; k++) ctx.fillRect(k * 46 - (cam % 46), 8 + (k & 1) * 9, 30, 2); ctx.restore();
  };
  L.drawPlat = (ctx, pl, x, y, env) => {
    const G = env.GROUND, T = env.S.time;
    if (pl.kind === "tower") { bricks(ctx, x, -4, x + pl.w, G, "#2b2a40", "#232236", "#37364f", 13, 28); battlement(ctx, x - 6, x + pl.w + 6, 40, "#2b2a40", 12, 10); return true; }
    if (pl.kind === "crate") { ctx.fillStyle = "#4e3826"; ctx.fillRect(x, y, pl.w, pl.h); ctx.strokeStyle = "#6f5236"; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, pl.w - 4, pl.h - 4); ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + pl.w - 4, G - 4); ctx.stroke(); return true; }
    /* 屋子：墙、窗、瓦顶 */
    const w = pl.w, sill = pl.kind === "sill"; ctx.fillStyle = sill ? "#25243a" : "#211f33"; ctx.fillRect(x + 8, y + 8, w - 16, pl.h - 8); ctx.fillStyle = "#17162a"; for (let k = 0; k < w - 40; k += 74) { const on = hash(k + pl.x) > 0.5; if (on) glow(ctx, x + 34 + k, y + 48, 40, "255,196,120", 0.22); ctx.fillStyle = on ? `rgba(255,208,130,${0.75 + 0.1 * Math.sin(T * 2 + k)})` : "#141326"; ctx.fillRect(x + 26 + k, y + 38, 16, 22); ctx.strokeStyle = "#3b3852"; ctx.lineWidth = 2; ctx.strokeRect(x + 26 + k, y + 38, 16, 22); }
    ctx.fillStyle = "#4a3a55"; ctx.fillRect(x - 6, y, w + 12, 12); ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < w + 12; k += 12) { ctx.moveTo(x - 6 + k + 6, y + 12); ctx.arc(x - 6 + k, y + 6, 6, 0, Math.PI); } ctx.stroke(); ctx.fillStyle = "#64506f"; ctx.fillRect(x - 6, y, w + 12, 2.5);
    return true;
  };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W } = env, T = env.S.time, P = env.P;
    for (const [n, s] of SPOTS.entries()) { /* 光点 */ const x = s.x - cam; if (x < -80 || x > W + 80) continue; const y = G - s.h, on = lit(s), a = on ? 1 : 0.22, r = 24 + 3 * Math.sin(T * 5 + n); glow(ctx, x, y - 16, 60, "255,226,130", 0.55 * a); ctx.strokeStyle = `rgba(255,236,160,${0.9 * a})`; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(x, y - 2, r, 6, 0, 0, 7); ctx.stroke(); if (on) for (let k = 0; k < 6; k++) { const q = (T * 0.8 + k / 6) % 1; ctx.fillStyle = `rgba(255,240,180,${1 - q})`; ctx.fillRect(x + Math.sin(k * 2.1 + T) * 16, y - 4 - q * 62, 2.2, 2.2); } }
    guards.draw(ctx, env, seen, alert);
    for (const sx of STACKS) { /* 烟囱：挡在人前面 */ const x = sx - cam; if (x < -60 || x > W + 60) continue; const y = G - 112; bricks(ctx, x - 23, y - 62, x + 23, y + 3, "#3a3046", "#30273b", "#4a3e58", 9, 18); ctx.fillStyle = "#4f425e"; ctx.fillRect(x - 27, y - 67, 54, 7); for (let k = 0; k < 3; k++) { const q = (T * 0.16 + k / 3 + sx) % 1; ctx.fillStyle = `rgba(150,146,176,${0.2 * (1 - q)})`; ctx.beginPath(); ctx.arc(x + Math.sin(q * 5 + k) * 8, y - 70 - q * 60, 5 + q * 10, 0, 7); ctx.fill(); } }
    const s = SPOTS[i], h = s ? s.h : 116, x = xl.x - cam; /* 喜灵在下一个光点旁边等着 */
    if (x > -80 && x < W + 80) { const y = G - h - Math.abs(Math.sin(T * 4.2)) * 7; ctx.save(); ctx.globalAlpha *= xl.k; if (xl.k < 1) glow(ctx, x, y - 34, 60, "255,226,130", 1 - xl.k); man(ctx, "xiling", x, y, { face: P.x < xl.x ? -1 : 1, anim: T }); ctx.restore(); const d = Math.abs(P.x - xl.x); say(ctx, x, y - 88, s ? s.hi : "你们看你们看！", clamp((420 - d) / 120, 0, 1)); }
    const gx = 3990 - cam; if (gx < W + 80) man(ctx, "xiancai", gx, G - 116, { face: 1, anim: T, pose: "sit" });
  };
  L.drawOver = (ctx, env) => vignette(ctx, env.W, env.H, 0.45, alert);
  L.hud = (ctx, env) => { banner(ctx, env, i >= SPOTS.length ? "上来吧" : "跟着喜灵的光点", hidden ? "躲好了。等他走开" : i === 1 && env.P.x > 1900 ? "烟囱后面能躲" : "踩进光点就能闪过去；别被提灯照到"); progress(ctx, env, (env.P.x - 130) / (GOAL - 130), "#ffe08a"); alertBar(ctx, env, alert); };
  return L;
}

/* ================= 关卡二：今日无事 =================
   塔上的灯分三组（●▲■），照闲材记录的节拍亮和灭：一拍 1.5 秒，四拍一轮。画面上方那条就是记录，竖线是现在。
   灯亮着的时候站在下面会被发现；板车、木桶后面能躲。最后一段灯连成一片，跟着灭灯的顺序一口气跑过去。 */
function nightEscape(mem) {
  const L = { length: 5000, startX: 120, unarmed: true, noHp: true };
  const GOAL = 4830, BEAT = 1.5, ON = { a: [1, 1, 0, 0], b: [0, 1, 1, 0], c: [0, 0, 1, 1] }, SIGN = { a: "●", b: "▲", c: "■" }, COL = { a: "#ff9a7a", b: "#8fd0ff", c: "#b8f08a" };
  /* 灯：从 x 到 x + w 是它照得到的地方 */
  const LAMPS = [
    { x: 520, w: 240, g: "a" }, { x: 960, w: 260, g: "b" }, { x: 1460, w: 230, g: "c" }, { x: 1690, w: 230, g: "a" },
    { x: 2180, w: 260, g: "b" }, { x: 2560, w: 250, g: "a" },
    { x: 3020, w: 250, g: "a" }, { x: 3270, w: 250, g: "b" }, { x: 3520, w: 250, g: "c" }, { x: 3770, w: 250, g: "c" }, { x: 4020, w: 250, g: "a" }, { x: 4270, w: 250, g: "b" },
  ];
  const HIDE = [{ x: 440, w: 86 }, { x: 860, w: 86 }, { x: 1340, w: 86 }, { x: 2050, w: 86 }, { x: 2490, w: 76 }, { x: 2910, w: 92 }];
  L.plats = [{ x: 700, w: 56, h: 46, solid: true, kind: "crate" }, { x: 1180, w: 60, h: 74, solid: true, kind: "crate" }, { x: 1905, w: 70, h: 96, solid: true, kind: "wall" }, { x: 2390, w: 54, h: 46, solid: true, kind: "crate" }];
  let t, alert, seen, hidden, lampHit;
  L.init = (env) => { t = 0; alert = 0; seen = null; hidden = false; lampHit = null; guard = guardSet(() => [{ x: 1960, a: 1990, b: 2330, face: 1, sp: 60, range: 190 }], { range: 190 }); restore(mem, env, L); };
  let guard;
  const beatAt = (q) => Math.floor(q / BEAT) % 4, on = (g, q = t) => !!ON[g][beatAt(q)];
  L.update = (dt, env) => {
    const P = env.P, G = env.GROUND; t += dt; pushOut(env, L.plats); if (env.S.lvDone) return;
    const spot = P.ground && P.y >= G - 1 ? HIDE.find((q) => Math.abs(P.x - q.x) < q.w / 2 - 6) : null; hidden = !!spot; if (spot && spot.x > 500) checkpoint(mem, env, spot.x);
    lampHit = hidden ? null : LAMPS.find((l) => on(l.g) && P.x > l.x + 14 && P.x < l.x + l.w - 14) || null; seen = guard.tick(dt, env, hidden);
    alert = lampHit || seen ? alert + dt / 0.5 : Math.max(0, alert - dt * 0.9);
    if (alert >= 1) { alert = 1; env.shake(6); env.fail(lampHit ? "被塔上的灯照到了" : "被士兵发现了"); return; }
    if (P.x >= GOAL) env.win();
  };
  L.points = [{ name: "起点", x: 120 }, ...HIDE.slice(1).map((q, n) => ({ name: `第 ${n + 2} 辆板车`, x: q.x })), { name: "北门前", x: 4600 }];
  L.debug = () => ({ t, alert, hidden, LAMPS, HIDE, on, BEAT, GOAL, guard: guard.list });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, T = env.S.time; ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, H - G, [[0, "#080b1c"], [0.6, "#151b38"], [1, "#2a2c50"]]); stars(ctx, W, G, T, 60, 0.7);
    ctx.save(); ctx.translate(-cam * 0.22, 0); roofs(ctx, W + L.length * 0.22, -70, "#15162c", 5, true, T); ctx.restore();
    const x0 = -((cam * 0.55) % 420); for (let k = -1; k < W / 420 + 2; k++) { const x = x0 + k * 420; bricks(ctx, x, -96, x + 420, 0, "#22233a", "#1c1d32", "#2b2c46", 13, 30); battlement(ctx, x, x + 420, -96, "#22233a", 14, 10); wallTorch(ctx, x + 210, -58, T + k, 0.8); }
    ctx.fillStyle = "#23233a"; ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = "#454664"; ctx.fillRect(0, 0, W, 2); ctx.fillStyle = "rgba(230,236,255,0.1)"; for (let k = -1; k < W / 60 + 1; k++) ctx.fillRect(k * 60 - (cam % 60), 7 + hash(k + Math.floor(cam / 60)) * 26, 26, 2); ctx.restore();
    for (const l of LAMPS) { /* 灯塔和灯光 */
      const x = l.x + l.w / 2 - cam; if (x < -260 || x > W + 260) continue; const lampY = Math.max(66, G - 236), lit = on(l.g), soon = !lit && on(l.g, t + 0.45) && Math.floor(T * 14) % 2;
      ctx.fillStyle = "#191a2e"; ctx.fillRect(x - 5, lampY + 6, 10, G - lampY - 6); ctx.fillRect(x - 13, lampY - 6, 26, 14);
      if (lit || soon) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createLinearGradient(0, lampY, 0, G); g.addColorStop(0, `rgba(255,226,150,${lit ? 0.5 : 0.18})`); g.addColorStop(1, `rgba(255,206,120,${lit ? 0.26 : 0.08})`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 9, lampY); ctx.lineTo(x + 9, lampY); ctx.lineTo(x + l.w / 2, G); ctx.lineTo(x - l.w / 2, G); ctx.fill(); ctx.restore(); glow(ctx, x, lampY, 34, "255,232,170", lit ? 0.9 : 0.4); }
      else { ctx.strokeStyle = "rgba(255,226,150,0.16)"; ctx.setLineDash([5, 7]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - l.w / 2, G); ctx.lineTo(x - 9, lampY); ctx.moveTo(x + 9, lampY); ctx.lineTo(x + l.w / 2, G); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = lit ? `rgba(255,214,130,0.4)` : "rgba(255,226,150,0.1)"; ctx.fillRect(x - l.w / 2, G, l.w, 4); ctx.font = "bold 15px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = COL[l.g]; ctx.fillText(SIGN[l.g], x, lampY + 5);
    }
    const gx = GOAL + 30 - cam; if (gx < W + 200) { bricks(ctx, gx - 60, G - 190, gx + 200, G, "#2b2c44", "#242538", "#37385a", 13, 30); ctx.fillStyle = "#0d0c16"; ctx.beginPath(); ctx.moveTo(gx - 34, G); ctx.lineTo(gx - 34, G - 84); ctx.quadraticCurveTo(gx, G - 128, gx + 34, G - 84); ctx.lineTo(gx + 34, G); ctx.fill(); ctx.fillStyle = "#39406c"; ctx.fillRect(gx - 7, G - 104, 14, 104); wallTorch(ctx, gx - 52, G - 74, T, 1); flag(ctx, gx + 60, G - 190, 40, "#5a2f38", T); }
  };
  L.drawPlat = (ctx, pl, x, y, env) => { const G = env.GROUND; if (pl.kind === "wall") { bricks(ctx, x, y, x + pl.w, G, "#34354e", "#2b2c42", "#42435f", 12, 26); return true; } ctx.fillStyle = "#54402c"; ctx.fillRect(x, y, pl.w, pl.h); ctx.strokeStyle = "#77593a"; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, pl.w - 4, pl.h - 4); ctx.fillStyle = "rgba(235,240,255,0.35)"; ctx.fillRect(x, y - 2, pl.w, 3); return true; };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W, H } = env, T = env.S.time; guard.draw(ctx, env, seen, alert);
    for (const q of HIDE) { /* 板车：挡在人前面 */ const x = q.x - cam; if (x < -90 || x > W + 90) continue; const w = q.w; ctx.fillStyle = "#4a3624"; ctx.fillRect(x - w / 2, G - 46, w, 26); ctx.fillStyle = "#6a4e32"; ctx.fillRect(x - w / 2, G - 46, w, 4); ctx.fillStyle = "#7d7250"; ctx.beginPath(); ctx.ellipse(x, G - 46, w * 0.46, 15, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = "#94885e"; ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = 0; k < 9; k++) { const a = x - w * 0.4 + k * w * 0.1; ctx.moveTo(a, G - 47); ctx.lineTo(a + (hash(k + q.x) - 0.5) * 12, G - 58 - hash(k) * 6); } ctx.stroke(); for (const d of [-0.28, 0.28]) { ctx.strokeStyle = "#2c2018"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + d * w, G - 13, 12, 0, 7); ctx.stroke(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + d * w - 11, G - 13); ctx.lineTo(x + d * w + 11, G - 13); ctx.moveTo(x + d * w, G - 24); ctx.lineTo(x + d * w, G - 2); ctx.stroke(); } }
    ctx.fillStyle = "rgba(236,241,255,0.75)"; for (let k = 0; k < 46; k++) { const q = (T * (0.06 + hash(k) * 0.06) + hash(k + 20)) % 1; ctx.fillRect((((hash(k + 1) * W * 1.3 + T * 9 - cam * 0.6) % (W * 1.3)) + W * 1.3) % (W * 1.3) - W * 0.15, q * H, 1.8, 1.8); } /* 开春的小雪 */
  };
  L.drawOver = (ctx, env) => vignette(ctx, env.W, env.H, 0.5, alert);
  L.hud = (ctx, env) => { /* 闲材的记录：三行，往左走 */
    const W = env.W, q = hudPos(env), w = Math.min(330, W - 128), x = q.short ? q.x : W < 700 ? 12 : W / 2 - w / 2, y = q.y - (q.short ? 14 : 66), SPAN = 7.5, px = (w - 30) / SPAN; ctx.save(); ctx.fillStyle = "rgba(240,226,190,0.94)"; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, 60, 5); else ctx.rect(x, y, w, 60); ctx.fill(); ctx.fillStyle = "#6a5638"; ctx.font = "11px 'Songti SC',serif"; ctx.textAlign = "left"; ctx.fillText("闲材的记录", x + 8, y + 12);
    ["a", "b", "c"].forEach((g, r) => { const ly = y + 18 + r * 13; ctx.fillStyle = "#4a3a24"; ctx.font = "bold 12px system-ui"; ctx.fillText(SIGN[g], x + 8, ly + 10); ctx.fillStyle = "rgba(60,44,24,0.16)"; ctx.fillRect(x + 26, ly, w - 32, 11); ctx.save(); ctx.beginPath(); ctx.rect(x + 26, ly, w - 32, 11); ctx.clip(); for (let b = 0; b < SPAN / BEAT + 2; b++) { const z = (Math.floor(t / BEAT) + b) * BEAT; if (ON[g][Math.floor(z / BEAT + 0.01) % 4]) { ctx.fillStyle = "#e8a92c"; ctx.fillRect(x + 26 + (z - t) * px, ly, BEAT * px + 0.6, 11); } } ctx.restore(); });
    ctx.fillStyle = "#a02c20"; ctx.fillRect(x + 25, y + 15, 2.4, 43); ctx.restore();
    const dy = q.short ? 42 : 0; ctx.font = "12px system-ui"; ctx.textAlign = q.al; ctx.fillStyle = "rgba(243,230,200,0.9)"; ctx.fillText(env.P.x > 2860 ? "灯一盏接一盏地灭：● ▲ ■ ■ ● ▲，跟着一口气跑过去" : hidden ? "躲好了。看着记录，等下一盏灯灭" : "黄的 = 灯亮着；等灯灭了再过去", q.x, y + 78);
    progress(ctx, env, (env.P.x - 120) / (GOAL - 120), "#bcd0ff", 0, dy); alertBar(ctx, env, alert, dy); };
  return L;
}

export const levels = { "roof-run": testable(roofRun), "night-escape": testable(nightEscape) };
