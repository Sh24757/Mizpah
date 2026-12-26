/* 第八幕「封印」（222—238 年）：初之海边，喜灵学看星之书；十一年里一点一点回到西蒙身边；两个人封住烬伊；最后是一件没缝完的衣服，接到尾声。
   上面是剧本，下面是关卡 still-water（静水）和 star-seal（七颗星）。
   照老哥定的设定写（2026-12-26 对过一遍）：潮琳 222 年已经老死了；东星家住在国度外面、初之海北岸，看静水里映出来的星认路，孙女是救归出身，不上朝；
   222—233 年喜灵跟她学；233 年是普通的封印，不另设地点、不说在哪儿；封印以后书留在烬伊那里，有人看守；238 年西蒙和喜灵彻底和好，百衲衣交给喜灵（交衣服在尾声里）。
   喜灵和烬伊早年就认识（那时候烬伊还没变）。喜灵答应月恩的是什么，设定里没写，这里也不说。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { man, say, vignette, sfx, clamp, hash, banner, progress, hudPos, testable, grad, glow, stars, moon, hills, pine, trunk, sparks, STAR7, starRobe, ease } from "./story-kit.js?v=1798280212";

const D = Math.PI / 2;

export const scenes = [
  { type: "card", title: "第二时代 · 222年 · 初之海", lines: ["宫变以后，谁也没有再见过烬伊。", "西边有一片海，叫初之海。北岸住着一户认路的人家。", "喜灵抱着一本看不懂的书，找到了他们。"] },
  { type: "talk", bg: "lake", fx: "+tub", cast: [{ id: "star", x: 0.26, face: 1, pose: "crouch" }], lines: [
    { note: "天黑了。有人蹲在水盆边上，看水里的星星。" },
    { who: "star", mood: "抬起头", text: "你是喜灵？", set: { xilingBook: { x: 0.64, face: -1 }, star: { pose: null } } },
    { who: "xilingBook", text: "你怎么知道呀？" },
    { who: "star", text: "奶奶说过。她小时候，家里来过一个一直在笑的人。" },
    { who: "star", text: "她说，你肯定一点都没变。" },
    { who: "xilingBook", text: "你奶奶呢？" },
    { who: "star", mood: "指了指天上", text: "那颗。" },
    { note: "喜灵冲那颗星星挥了挥手。" },
    { who: "star", text: "潮琳也说起过你。我是救归的。" },
    { who: "xilingBook", text: "潮琳呢？" },
    { who: "star", mood: "又指了指天上", text: "那颗。" },
    { note: "喜灵又挥了挥手。这一次，挥了很久。" },
    { who: "xilingBook", mood: "把书递过去", text: "你会看这个吗？", set: { xiling: { x: 0.5, pose: "give" } } },
    { note: "书翻开来，一个字也没有，全是点。", set: { star: { as: "starBook", pose: "read" }, xiling: { as: "xiling", x: 0.6, pose: null } } },
    { who: "starBook", text: "你看了多久了？" },
    { who: "xiling", text: "二十六年！" },
    { who: "starBook", text: "看懂了吗？" },
    { who: "xiling", text: "没有！" },
    { who: "starBook", text: "谁写的？" },
    { who: "xiling", text: "月恩！月恩以前住在月亮上，想说什么，就往水里照个影子。" },
    { who: "xiling", text: "现在住在书里。" },
    { note: "她把书转过来，又转过去。" },
    { who: "starBook", text: "……这是星星。" },
    { who: "starBook", text: "可是上下不对。" },
    { note: "她抬头看天，低头看书。最后，她看了看那盆水。" },
    { who: "starBook", text: "书没有反。" },
    { who: "starBook", text: "它是照着水里画的。" },
    { who: "xiling", text: "那去水里看呀！" },
    { note: "海就在脚边。喜灵一脚踩了进去，星星全散了。", fx: "sfx:emerge" },
    { who: "starBook", text: "水得是静的。走一步，星星就散了。" },
    { who: "xiling", text: "那我慢慢走。" },
    { who: "starBook", text: "你会慢慢走吗？" },
    { who: "xiling", text: "不会！" },
    { who: "starBook", text: "……那得学好多年。" },
  ] },
  { type: "talk", bg: "roof", fx: "+done", cast: [{ id: "ximengOld", x: 0.32, face: 1, pose: "sit" }], lines: [
    { note: "新分城，屋顶上。西蒙一百岁了，爬上来用了一顿饭的工夫。" },
    { note: "旁边空着三块瓦。中间那块上，放着一个贝壳。", fx: "+shell" },
    { who: "ximengOld", text: "……谁放的？" },
    { note: "没有人回答。这儿离海很远。" },
    { note: "第二年，又多了一个。", fx: "dark +shell2" },
    { note: "第三年，是一只螃蟹。", fx: "dark +crab" },
    { who: "ximengOld", text: "……活的？" },
    { note: "烟囱后面，有人没忍住，笑了一声。", fx: "sfx:joy:giggle" },
    { who: "ximengOld", text: "出来吧。" },
    { who: "xiling", text: "不行呀。你说不想再看见我笑了。" },
    { who: "xiling", text: "我现在就在笑呢。" },
    { who: "ximengOld", text: "听见了。" },
    { note: "过了一会儿，喜灵走了出来，背过身去，在旁边坐下了。", set: { xiling: { x: 0.68, face: 1, pose: "sit", from: 1 } } },
    { who: "xiling", text: "这样你就看不见啦！" },
    { note: "西蒙低着头，半天没有说话。" },
    { who: "xiling", text: "那年的事，我想明白啦。" },
    { who: "ximengOld", text: "想明白什么？" },
    { who: "xiling", text: "难过是你的。我不该拿。" },
    { note: "风从瓦上吹过去。" },
    { who: "ximengOld", text: "……我也不该逼你。" },
    { who: "xiling", text: "嗯！" },
    { note: "那天夜里，就说了这么几句。" },
    { note: "后来，喜灵每年都来几回。每一回，都背对着西蒙坐。", fx: "dark" },
    { note: "到了第十一年，喜灵是跑着上来的，忘了背过身去。西蒙也没有提。", fx: "dark", set: { xiling: { x: 0.58, face: -1, pose: null } } },
    { who: "xiling", text: "我学会慢慢走啦！" },
    { who: "ximengOld", text: "……你刚才是跑上来的。" },
    { who: "xiling", text: "那本书，就剩最后一页啦。你来不来看？" },
    { who: "ximengOld", text: "写的什么？" },
    { who: "xiling", text: "怎么让走得太远的人，停下来。" },
    { note: "西蒙很久没有说话。" },
    { who: "ximengOld", text: "弓在楼下。" },
  ] },
  { type: "card", title: "233年", lines: ["西蒙一百一十岁。", "从新分城到初之海，路上走了一个多月。", "那天夜里，海上没有风。"] },
  { type: "level", id: "still-water", name: "静水", hero: "xiling", intro: "照着书，把水里的星一颗一颗点亮。", how: "走快了，水就皱了，星星就散了。停下来，等水静。", tip: "慢慢走 · 停在最亮的那颗旁边" },
  { type: "talk", bg: "lake", fx: "+lit", cast: [{ id: "starBook", x: 0.18, face: 1, pose: "read" }, { id: "ximengOld", x: 0.38, face: 1 }, { id: "xiling", x: 0.72, face: -1 }], lines: [
    { note: "七颗星都亮了，在水里连成了一个形状。" },
    { who: "xiling", text: "像一件衣服！" },
    { who: "starBook", text: "……像一只船。" },
    { note: "西蒙看了很久。" },
    { who: "ximengOld", text: "是衣服。" },
    { who: "ximengOld", text: "补过很多次的那种。" },
    { who: "starBook", mood: "手指顺着星星往下", text: "把它披到她身上，她就停在那儿了。像冬天的海。" },
    { who: "ximengOld", text: "会死吗？" },
    { who: "starBook", text: "不会。只是不再往前走了。" },
    { who: "starBook", text: "要两个人。一个把星星，一颗一颗钉上去。" },
    { who: "xiling", text: "用什么钉呀？" },
    { who: "ximengOld", text: "箭。" },
    { who: "starBook", text: "一个拿着书，一步也不能动。" },
    { who: "xiling", text: "我来！我学了十一年啦！" },
    { who: "ximengOld", text: "她在哪儿？" },
    { who: "starBook", text: "认路是我们家的事。" },
    { note: "她伸出手，指了一颗星星。" },
  ] },
  { type: "talk", bg: "ash", cast: [{ id: "jinyi", x: 0.74, face: 1 }, { id: "ximengOld", x: 0.14, face: 1, pose: "bow" }, { id: "xilingBook", x: 0.32, face: 1 }], lines: [
    { note: "跟着那颗星星走到头，地是黑的，缝里还亮着。" },
    { who: "jinyi", mood: "没有回头", text: "今天躲在谁后面？" },
    { who: "ximengOld", text: "后面没有人了。" },
    { who: "xilingBook", text: "烬伊！" },
    { note: "烬伊转过身。先看见了喜灵，又看见了那本书。", set: { jinyi: { face: -1 } } },
    { who: "jinyi", text: "……你还是老样子。" },
    { who: "xilingBook", text: "你不是啦。" },
    { who: "jinyi", text: "那是月恩。" },
    { who: "xilingBook", text: "月恩是我的朋友。" },
    { who: "jinyi", text: "也是我弟弟。" },
    { note: "风把灰吹起来，又放下。" },
    { who: "jinyi", text: "那天夜里，姐姐叫我了吗？" },
    { who: "ximengOld", text: "没有。" },
    { who: "ximengOld", text: "她是睡着走的。" },
    { note: "烬伊很久没有说话。" },
    { who: "jinyi", text: "以前一张桌子，坐六个人。" },
    { who: "jinyi", text: "祂回来，他们就都回来。" },
    { who: "jinyi", text: "你有没有想要回来的人？" },
    { who: "ximengOld", text: "有。" },
    { who: "jinyi", text: "那你为什么拦我？" },
    { who: "ximengOld", text: "她是自己走进去的。" },
    { who: "ximengOld", text: "她这辈子，就自己定过这一件事。" },
    { who: "ximengOld", text: "我不能替她改。" },
    { who: "jinyi", text: "……他们不是自己走的。" },
    { note: "地上的缝，一条一条亮了起来。", fx: "quake" },
    { who: "xilingBook", mood: "翻开书", text: "西蒙，我不能动啦。", set: { xiling: { pose: "read" } } },
    { who: "ximengOld", text: "嗯。" },
    { who: "ximengOld", text: "站我后面。", set: { ximeng: { x: 0.46 } } },
  ] },
  { type: "level", id: "star-seal", name: "七颗星", hero: "ximengOld", armed: true, hp: 100, speed: 170, intro: "喜灵拿着书，一步也不能动。", how: "喜灵念完一颗，天上就亮一颗，射三箭把它钉住。飞向喜灵的火球也要射下来。", tip: "地上的火跳过去 · 红圈里别站人" },
  { type: "hold", bg: "ash", cast: [{ id: "ximengOld", x: 0.18, face: 1, pose: "bow" }, { id: "xilingBook", x: 0.34, face: 1, pose: "read" }, { id: "jinyi", x: 0.74, face: -1 }], each: 1.5, after: 2.8,
    tip: "按住，把书合上", keep: "裹紧了，别松手", early: "书又翻开了。", release: "松手", beat: "sfx:joy:swap", done: "flash sfx:bless",
    lines: ["星星一颗一颗落下来，像一件衣服。", "「祂在那儿。你们看不见吗？」", "「看不见。」喜灵说。", "「可是我看得见你呀。」", "烬伊回过头，看了一眼。"],
    draw(ctx, W, H, gy, k, t, V, hold) { /* 七颗星从天上落下来，披在她身上 */
      const she = V.cast.find((c) => c.id === "jinyi"), me = V.cast.find((c) => c.id === "xilingBook"); if (!she || !me) return; const q = hold ? (hold.fired ? 1 : hold.k) : 0, e = ease(clamp((q - 0.06) / 0.62, 0, 1)), x = she.cx * W, sw = Math.min(W * 0.84, H * 1.1);
      const mix = (a, b) => a + (b - a) * e, tw = 0.86 + 0.14 * Math.sin(t * 2.2);
      starRobe(ctx, (u, v, i) => [mix(W * 0.5 + (u - 0.5) * sw, x + (u - 0.5) * 84 * k) + Math.sin(t * 1.4 + i * 2) * 3 * (1 - e), mix(gy - (118 + v * 74) * k, gy - (4 + v * 92) * k) + Math.cos(t * 1.1 + i) * 3 * (1 - e)], 7, tw, (1.6 + 1.4 * e) * k, (12 + 8 * e) * k);
      const fired = hold && hold.fired; if (e > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(ctx, x, gy - 40 * k, (50 + 40 * e) * k, "255,238,180", (fired ? 0.6 : 0.34) * e); ctx.restore(); }
      she.face = q > 0.14 && q < 0.86 ? 1 : -1; she.eyes = fired ? 0 : 1; she.pose = q > 0.14 && q < 0.86 ? { fa1: 0.05, fa2: -0.12, ba1: D + 0.2, ba2: D, head: -0.08, lean: 0.06 } : q >= 0.86 ? { head: 0.12, fa1: D - 0.1, fa2: D - 0.3, ba1: D + 0.1, ba2: D } : { fa1: -0.9, fa2: -1.3, ba1: -1.0, ba2: -1.4, head: -0.1 };
      me.pose = "read"; glow(ctx, me.cx * W + 14 * k, gy - 34 * k, 30 * k, "255,240,190", 0.3 + 0.5 * q);
    } },
  { type: "talk", bg: "ash", fx: "+seal", cast: [{ id: "ximengOld", x: 0.18, face: 1 }, { id: "xilingBook", x: 0.4, face: 1 }, { id: "jinyi", x: 0.74, face: -1, eyes: 0, pose: { head: 0.12, fa1: D - 0.1, fa2: D - 0.3, ba1: D + 0.1, ba2: D } }], lines: [
    { note: "火停在了那儿。不是灭了，是停住了，像画上去的。" },
    { who: "xilingBook", text: "她冷不冷呀？" },
    { who: "ximengOld", text: "……披着呢。" },
    { note: "西蒙坐了下来。腿不听使唤了。", set: { ximeng: { pose: "sit" } } },
    { note: "喜灵把书合上，放在了烬伊脚边。", fx: "+book", set: { xiling: { as: "xiling", x: 0.56 } } },
    { who: "ximengOld", text: "不带走？" },
    { who: "xiling", text: "带走了，星星就掉下来啦。", set: { xiling: { x: 0.4, face: -1 } } },
    { who: "ximengOld", text: "月恩一个人，留在这儿？" },
    { who: "xiling", text: "两个人呀。" },
    { who: "xiling", text: "烬伊跟月恩，又坐在一块儿啦。" },
    { note: "西蒙看了看披着星星的烬伊，又看了看那本书。" },
    { who: "ximengOld", text: "你答应月恩的，就是这件事？" },
    { who: "xiling", text: "不是呀。" },
    { who: "ximengOld", text: "那是什么？" },
    { who: "xiling", text: "说好了不能说的。" },
    { note: "西蒙点了点头，没有再问。" },
    { who: "ximengOld", text: "得有人在这儿看门。" },
    { note: "他说完，往身后看了一眼。身后没有人。" },
    { note: "喜灵在旁边坐了下来。谁也没再说话。", set: { xiling: { pose: "sit", face: 1 } } },
    { note: "天快亮的时候，下了一场雨。", fx: "+rain" },
    { note: "雨不大，落在烬伊脸上，像有人在给她擦脸。" },
  ] },
  { type: "card", title: "238年", lines: ["书留在了烬伊那儿。西蒙派了人，一直守着。", "又过了五年，西蒙一百一十五岁。", "他屋子里的门，还是一直开着。"] },
  { type: "talk", bg: "study", cast: [{ id: "ximengLast", x: 0.42, face: 1, pose: "sew" }], lines: [
    { note: "傍晚，西蒙在缝那件衣服。" },
    { who: "saiweian", text: "父亲。", set: { saiweian: { x: 0.76, face: -1 } } },
    { who: "ximengLast", text: "嗯。" },
    { who: "saiweian", text: "他们让我明天试一试那把椅子。" },
    { who: "ximengLast", text: "扶手高。手没地方放。" },
    { who: "saiweian", text: "您后来放哪儿了？" },
    { who: "ximengLast", text: "坐了八十年，没放对过。" },
    { note: "赛维安没有笑。" },
    { who: "saiweian", text: "我怕坐不好。" },
    { who: "ximengLast", text: "怕就对了。" },
    { who: "ximengLast", text: "上一个坐在那儿的人，不怕。" },
    { who: "saiweian", text: "要是错了呢？" },
    { who: "ximengLast", text: "死了的人，一个一个把名字写下来。" },
    { who: "ximengLast", text: "没出事的那天，也写一笔。" },
    { who: "saiweian", text: "写什么？" },
    { who: "ximengLast", text: "今日无事。" },
    { who: "saiweian", text: "……记下了。" },
    { note: "他看了一眼桌上的王冠，又看了一眼西蒙膝盖上的旧衣服。" },
    { who: "saiweian", text: "那件呢？" },
    { who: "ximengLast", text: "冠给你，椅子给你。这件不行。" },
    { who: "ximengLast", text: "有人先来的。" },
    { note: "赛维安出去了。门没有关。", set: { saiweian: null } },
    { note: "西蒙穿针，穿了好几次。" },
    { who: "ximengLast", text: "……喜灵。" },
    { who: "xiling", text: "在呀！", set: { xiling: { x: 0.7, face: -1, pop: true } }, fx: "sfx:joy:blink" },
    { who: "xiling", text: "你总算叫我啦！" },
    { who: "ximengLast", text: "嗯。叫晚了。" },
    { who: "xiling", mood: "凑近了看", text: "你缝得好丑呀。" },
    { who: "ximengLast", text: "嗯。针线活一直不太行。" },
    { who: "xiling", text: "还没缝完？" },
    { who: "ximengLast", text: "没有人缝完过。" },
    { who: "xiling", text: "那我干什么呀？" },
    { who: "ximengLast", text: "坐着就行。" },
    { note: "喜灵坐了下来。太阳还剩一点。", set: { xiling: { pose: "sit" } } },
    { who: "xiling", text: "你还难过吗？" },
    { who: "ximengLast", text: "有一点。" },
    { who: "xiling", text: "那你留着。" },
    { note: "西蒙手里的针停住了。过了一会儿，他笑了一下。" },
    { who: "xiling", text: "你笑啦！" },
    { who: "ximengLast", text: "嗯。这回是我在笑。" },
    { who: "xiling", text: "你讲个故事吧。好笑的。" },
    { who: "ximengLast", text: "有的地方好笑。" },
    { who: "xiling", text: "从哪儿讲起呀？" },
    { who: "ximengLast", text: "从一个工地。" },
  ] },
];

/* ================= 关卡一：静水 =================
   走快了水面就皱，星星看不见；停下来水就静了。走到最亮的那颗旁边站住，它就亮起来。七颗连起来像一件衣服。
   慢慢走（刚迈步的时候）水不皱。鱼跳出来会溅起水花。不会失败。 */
function stillWater() {
  const L = { length: 1900, startX: 120, unarmed: true, noHp: true }, N = 7, ST = STAR7.map(([u, v]) => ({ x: 420 + u * 1080, h: 84 + v * 78, d: 20 + v * 30 }));
  const FISH = [{ x: 820, p: 5.6, o: 1 }, { x: 1300, p: 6.4, o: 3.4 }, { x: 1010, p: 7.3, o: 5 }];
  let t, c, th, lit, k, rings, air, step, endT, words, wordT, rig, girl, tutor;
  L.init = (env) => { t = 0; c = 0.2; th = 0; lit = 0; k = 0; rings = []; air = false; step = env.P.x; endT = 0; words = "慢一点。"; wordT = 3.2; rig = {}; girl = { rig: {}, x: 70, king: {} }; tutor = 0; for (const s of ST) s.on = null; for (const f of FISH) f.air = false; };
  const splash = (env, x, big) => { rings.push({ x, t: 0, r: big ? 1.5 : 0.6 }); if (big) { env.burst(x, env.GROUND, "#cfe0ff", 9, 170); sfx.emerge(); } };
  L.update = (dt, env) => {
    t += dt; wordT -= dt; const P = env.P, v = Math.abs(P.vx); for (const r of rings) r.t += dt; rings = rings.filter((r) => r.t < 2.2); if (env.S.lvDone) return;
    th = v > 14 ? th + dt : Math.max(0, th - dt * 5); if (L.hero) L.hero.stats.speed = 78 + 130 * clamp((th - 0.75) / 1.1, 0, 1);
    c = clamp(c + dt * (v < 14 ? 0.66 : 0.06 - 1.25 * clamp((v - 74) / 130, 0, 1)), 0, 1);
    if (!P.ground) air = true; else if (air) { air = false; c = Math.min(c, 0.06); splash(env, P.x, true); } if (P.st === "dodge") c = Math.min(c, 0.12);
    if (P.ground && Math.abs(P.x - step) > (v > 130 ? 30 : 24)) { step = P.x; splash(env, P.x, false); }
    for (const f of FISH) { const u = ((t + f.o) % f.p) / 0.95; f.u = u; if (u < 1) f.air = true; else if (f.air) { f.air = false; const x = f.x + 34; splash(env, x, true); if (Math.abs(P.x - x) < 250) c = Math.min(c, 0.34); } }
    const s = ST[lit]; if (s) { const near = Math.abs(P.x - s.x) < 30; if (near && v < 14 && P.ground && c > 0.68) { k += dt / 0.9; if (k >= 1) { s.on = t; lit++; k = 0; sfx.read(); sfx.summon(); env.burst(s.x, env.GROUND - 4, "#fff0b8", 14, 200); if (lit === 1) { words = "亮了！"; wordT = 2; } if (lit === N) sfx.bless(); } } else k = Math.max(0, k - dt * 1.6); }
    else { endT += dt; if (L.hero) L.hero.stats.speed = 0; if (endT > 3.4) env.win(); }
  };
  L.points = ST.map((s, i) => ({ name: "第 " + (i + 1) + " 颗星", x: s.x - 90, n: i })); L.jump = (pt) => { lit = pt.n; k = 0; endT = 0; ST.forEach((s, i) => { s.on = i < lit ? t - 9 : null; }); L._env.P.x = pt.x; };
  L.debug = () => ({ c, lit, k, ST, endT, FISH });
  const seen = () => { const a = clamp((c - 0.4) / 0.36, 0, 1); return a * a; };
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, a = seen(), dp = H - G; ctx.save(); ctx.translate(0, G);
    grad(ctx, W, -G, 0, [[0, "#060a1e"], [0.6, "#121d46"], [1, "#3a4884"]]); stars(ctx, W, G, t, Math.round((W * G) / 3600), 0.85); for (let i = 0; i < (W * G) / 9000; i++) { const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + hash(i) * 1.6) + i * 2.3), r = 0.9 + hash(i + 71) * 1.1; ctx.fillStyle = `rgba(236,240,255,${0.35 + 0.5 * tw})`; ctx.beginPath(); ctx.arc(hash(i + 17) * W, -G * (0.1 + hash(i + 33) * 0.9), r, 0, 7); ctx.fill(); } const mx = W * 0.8 - cam * 0.04, my = -Math.min(G * 0.72, 220); glow(ctx, mx, my, 90, "220,230,255", 0.24); moon(ctx, mx, my, 17);
    /* 海湾里一座一座的小岛，近的上面长着松树 */
    const isles = (off, step, amp, col, trees, seed) => { for (let i = Math.floor((off - 260) / step); i <= (off + W + 260) / step; i++) { const cx = i * step + hash(i + seed) * step * 0.4 - off, wd = step * (0.24 + hash(i + seed + 3) * 0.2), hh = amp * (0.5 + hash(i + seed + 5) * 0.5); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - wd, 1); ctx.bezierCurveTo(cx - wd * 0.62, -hh * 0.2, cx - wd * 0.5, -hh, cx - wd * 0.06, -hh); ctx.bezierCurveTo(cx + wd * 0.34, -hh, cx + wd * 0.6, -hh * 0.3, cx + wd, 1); ctx.fill(); if (trees) for (let j = -2; j < 3; j++) { ctx.save(); ctx.translate(cx + j * wd * 0.17 - 4, -hh * (1 - Math.abs(j) * 0.16) + 3); pine(ctx, 0, 20 + hash(i * 7 + j + seed) * 24, col); ctx.restore(); } } };
    const far = () => { isles(cam * 0.1 + 90, 560, 40, "#172250", false, 3); isles(cam * 0.28 + 40, 470, 34, "#0e1636", true, 11); }; far();
    /* 水里：天、山、树都倒过来，水皱的时候看不清 */
    grad(ctx, W, 0, dp, [[0, "#33427c"], [0.3, "#1a2656"], [1, "#080d28"]]); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, dp); ctx.clip(); ctx.save(); ctx.globalAlpha = 0.25 + 0.5 * c; ctx.scale(1, -0.62); far(); ctx.restore();
    for (let i = 0; i < W / 9; i++) { const x = ((hash(i + 3) * 1.4 * W - cam * 0.1) % W + W) % W, y = 6 + hash(i + 40) * Math.min(dp, 150); ctx.fillStyle = `rgba(226,234,255,${(0.25 + 0.4 * hash(i + 8)) * a})`; ctx.fillRect(x, y, 1.6, 1.6); }
    for (let i = 0; i < 8; i++) { const y = 5 + i * 9, r = (26 - i * 2) * (1 + (1 - c) * Math.sin(t * 5 + i * 1.9) * 0.5); ctx.fillStyle = `rgba(251,243,216,${0.34 - i * 0.035})`; ctx.fillRect(mx - r + Math.sin(t * 3 + i * 2) * (1 - c) * 12, y, r * 2, 2.4); }
    ctx.strokeStyle = `rgba(200,216,255,${0.08 + 0.34 * (1 - c)})`; ctx.lineWidth = 1.3; ctx.beginPath(); for (let i = 0; i < 46; i++) { const y = 5 + (i % 12) * (Math.min(dp, 140) / 12) + hash(i) * 6, x = ((hash(i + 5) * (W + 240) + t * (8 + 26 * (1 - c)) * (i % 2 ? 1 : -1) - cam * 0.7) % (W + 240) + W + 240) % (W + 240) - 120, w = 16 + hash(i + 2) * 40; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 3 * (1 - c), x + w, y); } ctx.stroke();
    for (const r of rings) { const q = r.t / 2.2, R = (10 + q * 120) * r.r; ctx.strokeStyle = `rgba(214,226,255,${0.5 * (1 - q) * Math.min(1, r.r)})`; ctx.lineWidth = 1.4; for (const j of [1, 0.6]) { ctx.beginPath(); ctx.ellipse(r.x - cam, 4, R * j, R * j * 0.16, 0, 0, 7); ctx.stroke(); } }
    ctx.restore();
    /* 七颗：点亮的一直亮着，天上那颗也跟着亮。下一颗画在倒影上面（drawFront），等水静才看得见 */
    const X = (s) => s.x - cam; ctx.lineWidth = 1.4; if (!endT) for (const up of [false, true]) { const y = (s) => (up ? -s.h : s.d); ctx.strokeStyle = `rgba(255,240,180,${up ? 0.6 : 0.5})`; ctx.beginPath(); for (let i = 1; i < lit; i++) { const p = ST[i - 1], q = ST[i], f = clamp((t - q.on) / 0.7, 0, 1); ctx.moveTo(X(p), y(p)); ctx.lineTo(X(p) + (X(q) - X(p)) * f, y(p) + (y(q) - y(p)) * f); } if (lit === N) { const f = clamp((t - ST[6].on - 0.7) / 0.8, 0, 1), p = ST[6], q = ST[0]; ctx.moveTo(X(p), y(p)); ctx.lineTo(X(p) + (X(q) - X(p)) * f, y(p) + (y(q) - y(p)) * f); } ctx.stroke(); }
    const e = ease(clamp((endT - 0.4) / 1.5, 0, 1)), sw = Math.min(W * 0.72, 430, G * 0.98), cy = -Math.min(G * 0.56, 250); if (endT > 0) { const mix = (a, b) => a + (b - a) * e, at = (up) => (u, v, i) => [mix(X(ST[i]), W / 2 + (u - 0.5) * sw), up ? mix(-ST[i].h, cy - (v - 0.5) * sw * 0.72) : ST[i].d + e * 6]; starRobe(ctx, at(true), 7, 1, 3, 26 + 10 * e); ctx.save(); ctx.globalAlpha = 0.55 * (1 - e * 0.5); starRobe(ctx, (u, v, i) => [X(ST[i]), ST[i].d], 7, 1, 3, 24); ctx.restore(); } /* 都亮了：七颗升到天上，拼成一件衣服 */
    ST.forEach((s, i) => { const x = X(s); if (endT > 0 || x < -60 || x > W + 60) return; if (s.on != null) { const e = t - s.on, b = clamp(1 - e / 1.3, 0, 1); if (b > 0) { const q = ctx.createLinearGradient(0, -s.h, 0, s.d); q.addColorStop(0, "rgba(255,246,204,0)"); q.addColorStop(0.5, `rgba(255,246,204,${0.75 * b})`); q.addColorStop(1, "rgba(255,246,204,0)"); ctx.fillStyle = q; ctx.fillRect(x - 5 - 10 * b, -s.h, 10 + 20 * b, s.h + s.d); } glow(ctx, x, s.d, 26, "255,238,170", 0.75); glow(ctx, x, -s.h, 24, "255,238,170", clamp(e * 2, 0, 0.8)); ctx.fillStyle = "#fffbe0"; for (const y of [s.d, -s.h]) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); } }
      else if (a > 0.02 && i !== lit) { ctx.fillStyle = `rgba(220,230,255,${0.4 * a})`; ctx.beginPath(); ctx.arc(x, s.d, 2, 0, 7); ctx.fill(); } });
    /* 踏脚石和岸 */
    for (let i = Math.floor(cam / 44) - 1; i < (cam + W) / 44 + 1; i++) { const x = i * 44 + hash(i) * 10 - cam; ctx.fillStyle = "#1c2750"; ctx.beginPath(); ctx.ellipse(x, 3.4, 20 + hash(i + 2) * 4, 4.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#4b5b94"; ctx.beginPath(); ctx.ellipse(x, 1.6, 18 + hash(i + 2) * 4, 3, 0, 0, 7); ctx.fill(); }
    if (cam < 130) { ctx.fillStyle = "#141f45"; ctx.beginPath(); ctx.moveTo(-20 - cam, -5); ctx.quadraticCurveTo(80 - cam, -7, 108 - cam, 3); ctx.quadraticCurveTo(90 - cam, 22, -20 - cam, 40); ctx.fill(); ctx.strokeStyle = "#2a3868"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 9; i++) { const x = hash(i + 4) * 40 - cam; ctx.moveTo(x, -3); ctx.quadraticCurveTo(x + 2, -20, x + 5 + Math.sin(t + i) * 3, -34 - hash(i) * 22); } ctx.stroke(); }
    ctx.restore();
  };
  L.drawFront = (ctx, env) => {
    const { W, GROUND: G, cam, P } = env; const x = P.x - cam, run = P.st === "run"; /* 喜灵的倒影 */
    if (P.y > G - 150) { ctx.save(); ctx.globalAlpha = 0.16 + 0.34 * c; ctx.translate(x + Math.sin(t * 9) * 3 * (1 - c), G + 5 + (G - P.y) * 0.62); ctx.scale(1, -0.62); man(ctx, "xiling", 0, 0, { face: P.face, st: run ? "run" : "idle", vx: P.vx, anim: t, rig, k: 1 }); ctx.restore(); }
    const nx = ST[lit]; if (nx) { const a = seen(), sx = nx.x - cam, sy = G + nx.d, p = 0.75 + 0.25 * Math.sin(t * 4); if (a > 0.02 && sx > -60 && sx < W + 60) { glow(ctx, sx, sy, 32 + 8 * p, "200,220,255", 0.85 * a * p); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); for (let j = 0; j < 8; j++) { const R = j % 2 ? 2.8 : 10 * p, w = (j * Math.PI) / 4; ctx.lineTo(sx + Math.cos(w) * R, sy + Math.sin(w) * R * 0.7); } ctx.fill(); } if (k > 0) { ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(sx, sy, 20, 12, 0, -D, -D + Math.PI * 2 * k); ctx.stroke(); } }
    if (cam < 160) { man(ctx, "ximengOld", 28 - cam, G - 5, { face: 1, anim: t + 2, rig: girl.king }); man(ctx, "starBook", girl.x - cam, G - 5, { face: 1, anim: t, rig: girl.rig, pose: "read" }); if (wordT > 0) say(ctx, Math.max(46, girl.x - cam), G - 96, words, clamp(wordT * 3, 0, 1)); }
    for (const f of FISH) if (f.u < 1) { const q = f.u, fx = f.x - 34 + 68 * q - cam, fy = G - Math.sin(q * Math.PI) * 52, an = Math.atan2(-Math.cos(q * Math.PI) * 163, 68); if (fx < -30 || fx > W + 30) continue; ctx.save(); ctx.translate(fx, fy); ctx.rotate(an); ctx.fillStyle = "#c9d8f4"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4.4, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-16, -5); ctx.lineTo(-14, 5); ctx.fill(); ctx.fillStyle = "#1c2750"; ctx.fillRect(5, -1.6, 1.8, 1.8); ctx.restore(); }
    const s = ST[lit]; if (s && c > 0.62 && Math.abs(s.x - P.x) > 60) { const d = Math.sign(s.x - P.x), off = s.x - cam < 16 || s.x - cam > W - 16; if (off) { const ax = d > 0 ? W - 26 : 26, q = 4 * Math.sin(t * 5); ctx.fillStyle = `rgba(255,240,190,${seen()})`; ctx.beginPath(); ctx.moveTo(ax + d * (10 + q), G + 26); ctx.lineTo(ax - d * (4 - q), G + 18); ctx.lineTo(ax - d * (4 - q), G + 34); ctx.fill(); } }
  };
  L.drawOver = (ctx, env) => vignette(ctx, env.W, env.H, 0.4);
  L.hud = (ctx, env) => {
    const s = ST[lit], near = s && Math.abs(env.P.x - s.x) < 46; banner(ctx, env, !s ? "都亮了" : c < 0.5 ? "水面皱了，停一停" : near ? "就是这颗，站住别动" : "照着书，去找亮的那颗", s ? `第 ${lit + 1} 颗 · 一共 7 颗` : "像一件衣服"); progress(ctx, env, lit / N, "#ffe9a8"); progress(ctx, env, c, c > 0.62 ? "#9fc4ff" : "#5f78b8", 1);
    /* 书上的那一页：照着水里画的，所以是倒着的 */
    const q = hudPos(env), w = 92, hh = 56, x = q.short ? q.x : q.x - w / 2, y = q.y + (q.short ? 54 : env.W < 700 ? 90 : 58); ctx.fillStyle = "rgba(244,236,212,0.9)"; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, hh, 5); else ctx.rect(x, y, w, hh); ctx.fill(); ctx.strokeStyle = "#2f3f7a"; ctx.lineWidth = 2; ctx.stroke();
    const at = ([u, v]) => [x + 10 + u * (w - 20), y + 10 + v * (hh - 20)]; ctx.strokeStyle = "#4a5fa8"; ctx.lineWidth = 1.2; ctx.beginPath(); STAR7.forEach((p, i) => { if (i >= lit) return; const [a, b] = at(p); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); if (lit === N) ctx.closePath(); ctx.stroke(); STAR7.forEach((p, i) => { const [a, b] = at(p), now = i === lit; ctx.fillStyle = i < lit ? "#c98a1e" : now ? (Math.sin(t * 6) > -0.2 ? "#d0402c" : "#8a93b8") : "#8a93b8"; ctx.beginPath(); ctx.arc(a, b, i < lit || now ? 3 : 2, 0, 7); ctx.fill(); });
  };
  return L;
}

/* ================= 关卡二：七颗星 =================
   喜灵站着不动念书，念完一颗天上就亮一颗，西蒙射三箭把它钉住（六秒没钉住会暗下去，要重念），钉满七颗就封住了。
   烬伊的招：贴着地扫过去的火（跳）、从地里冒出来的火柱（红圈先亮）、飞向喜灵的火球（射下来；打中了这一颗要从头念，书烧完六页就输）。 */
const flame = (c, x, y, w, h, t, col) => { const s = Math.sin(t * 6) * w * 0.5, e = Math.sin(t * 4.3 + 1) * w * 0.7; c.fillStyle = col; c.beginPath(); c.moveTo(x - w * 0.7, y); c.bezierCurveTo(x - w * 1.35, y - h * 0.34, x - w * 0.2 + s, y - h * 0.5, x + e, y - h); c.bezierCurveTo(x + w * 0.5 + s, y - h * 0.62, x + w * 1.35, y - h * 0.32, x + w * 0.7, y); c.closePath(); c.fill(); };
function starSeal(mem) {
  const L = { length: 1400, startX: 430, deathText: "西蒙倒下了" }, N = 7, HITS = 3, BX = 560, PAGES = 6, ST = STAR7.map(([u, v]) => ({ x: 420 + u * 560, h: 70 + v * 84 }));
  const SAY = ["桌子边上，有六个位子。", "藤希坐我旁边。", "岩心坐这儿。", "尘洛坐那儿。", "月恩坐在窗边。", "姐姐的，也空了。", "你们不懂。"], JOY = [null, "第一颗！", null, "书在翻页啦！", null, "还有两颗！", "最后一颗！"];
  let t, lit, star, read, openT, her, waves, rain, balls, pages, cd, ballCd, turn, words, wordT, joy, joyT, joyRig, endT;
  const phase = () => (lit < 2 ? 0 : lit < 5 ? 1 : 2);
  L.init = (env) => { t = 0; lit = mem.cp || 0; her = { x: 800, h: 30, rig: {}, cast: 0, face: -1 }; waves = []; rain = []; balls = []; pages = PAGES; cd = 2.6; ballCd = 4; turn = 0; joyRig = {}; endT = 0; read = 0; openT = 0; ST.forEach((s, i) => { s.on = i < lit ? -9 : null; s.n = 0; }); star = null; talk(); };
  const talk = () => { words = SAY[lit]; wordT = words ? 3.4 : 0; joy = JOY[lit]; joyT = joy ? 2.6 : 0; };
  function next(env) { const s = ST[lit]; if (!s) return; star = env.foe({ x: s.x, y: env.GROUND - s.h + 18, w: 38, h: 36, hp: 9999, free: true, quiet: true, solidHit: true, pull: 150, act: () => {}, paint: () => {}, onHit: () => { if (star !== s.f || s.on != null) return; s.n++; s.hit = t; sfx.read(); env.burst(s.x, env.GROUND - s.h, "#fff0b8", 8, 180); if (s.n >= HITS) pin(env, s); } }); s.f = star; }
  function pin(env, s) { s.on = t; kill(env, s.f); star = null; read = 0; lit++; sfx.summon(); env.shake(5); env.burst(s.x, env.GROUND - s.h, "#ffe9a8", 22, 280); const P = env.P; P.hp = Math.min(P.max, P.hp + 8); pages = Math.min(PAGES, pages + 0.5); if (lit === 2 || lit === 5) { mem.cp = lit; env.text(P.x, P.y - 100, "记下位置", "#bcd0ff"); }
    if (lit < N) talk(); else { waves = []; rain = []; for (const b of balls) kill(env, b); balls = []; sfx.bless(); words = null; her.cast = 0; } }
  const kill = (env, b) => { b.gone = true; b.st = "dead"; b.t = 9; }; /* 引擎下一帧把它收走 */
  function ball(env) { const d = Math.sign(BX - her.x) || 1, b = env.foe({ x: her.x + d * 20, y: env.GROUND - her.h - 30, w: 32, h: 32, hp: 1, free: true, quiet: true, solidHit: true, pull: 620, ball: true, born: t, vx: 0, act: (f, dt) => { const tx = BX, ty = env.GROUND - 34, dx = tx - f.x, dy = ty - f.y, l = Math.hypot(dx, dy) || 1, sp = phase() > 1 ? 140 : 118; f.x += (dx / l) * sp * dt; f.y += (dy / l) * sp * dt; if (l < 26 && !f.gone) { f.gone = true; kill(env, f); balls = balls.filter((q) => q !== f); pages -= 1; if (!star) read = 0; joy = "哎呀！念到哪儿啦？"; joyT = 1.6; env.shake(8); env.burst(BX, env.GROUND - 40, "#ff9a4d", 18, 240); sfx.shieldBreak(); if (pages <= 0) env.fail("书烧完了"); } }, paint: (ctx, x, y, f) => { if (f.gone) return; glow(ctx, x, y - 16, 40, "255,140,60", 0.8); ctx.save(); ctx.translate(x, y - 16); ctx.rotate(Math.atan2(16, BX - (x + env.cam)) + D); ctx.translate(0, 9); flame(ctx, 0, 0, 13, 40, t * 1.6, "#f2682c"); flame(ctx, 0, -2, 7, 24, t * 2, "#ffe0a0"); ctx.restore(); }, onDie: (f) => { f.gone = true; balls = balls.filter((q) => q !== f); kill(env, f); env.burst(f.x, f.y - 16, "#ffb36b", 14, 240); sfx.block(); } }); balls.push(b); sfx.flash(); if (!joyT || joyT < 0.4) { joy = "有火球！"; joyT = 1.4; } }
  L.update = (dt, env) => {
    t += dt; wordT -= dt; joyT -= dt; if (env.S.lvDone) return; const P = env.P, G = env.GROUND, p = phase();
    if (lit >= N) { endT += dt; her.h += (4 - her.h) * dt * 1.5; if (endT > 2.4) env.win(); return; }
    const sr = ST[lit]; if (!star) { read += dt / (p === 0 ? 2.8 : 3.8); if (read >= 1) { read = 1; openT = 6; sr.n = 0; next(env); sfx.count(); } } else { openT -= dt; if (openT <= 0) { kill(env, star); star = null; read = 0.3; sr.n = 0; joy = "又暗了，再念一遍！"; joyT = 1.6; } }
    { let tx = 800 + Math.sin(t * 0.42) * (p === 2 ? 40 : 105); if (sr && Math.abs(tx - sr.x) < 86) tx = sr.x + (tx < sr.x ? -86 : 86); her.x += (tx - her.x) * Math.min(1, dt * 2.4); } /* 别挡住正在亮的那颗 */ her.h = 30 + Math.sin(t * 1.7) * 7; her.face = P.x < her.x ? -1 : 1; her.cast = Math.max(0, her.cast - dt);
    for (const w of waves) { if (w.pre > 0) { w.pre -= dt; w.x = her.x + w.d * 24; if (w.pre <= 0) sfx.dash("tengxi"); continue; } w.x += w.d * 250 * dt; if (!w.hit && Math.abs(P.x - w.x) < 20 && P.y > G - 24) { w.hit = true; env.hurt(12, w.x - w.d * 30); } } waves = waves.filter((w) => w.x > -80 && w.x < L.length + 80);
    for (const r of rain) { r.t += dt; if (r.t >= r.d && !r.on) { r.on = true; sfx.crack(); if (Math.abs(P.x - r.x) < 33 && P.y > G - 130) env.hurt(14, r.x + (P.x < r.x ? 30 : -30)); } } rain = rain.filter((r) => r.t < r.d + 0.45);
    cd -= dt; if (cd <= 0) { const n = turn++ % (p === 0 ? 1 : p === 1 ? 2 : 3); her.cast = 0.9; if (n === 0) { const d = P.x < her.x ? -1 : 1; waves.push({ x: her.x, d, pre: 0.75 }); if (p === 2) waves.push({ x: her.x, d: -d, pre: 0.75 }); cd = p === 0 ? 2.7 : 2.3; } else if (n === 1) { const m = p === 1 ? 1 : 2; for (let i = -m; i <= m; i++) rain.push({ x: P.x + i * 98 + P.vx * 0.2, t: 0, d: 1.05 }); cd = 2.2; } else { for (let i = 0; i < 4; i++) rain.push({ x: P.x + (i % 2 ? 1 : -1) * (i > 1 ? 150 : 52), t: -i * 0.12, d: 1.05 }); cd = 2.2; } }
    if (p > 0) { ballCd -= dt; if (ballCd <= 0) { ballCd = p === 1 ? 5.4 : 4.4; ball(env); } }
  };
  L.points = [{ name: "第一颗", n: 0 }, { name: "第三颗", n: 2 }, { name: "第六颗", n: 5 }]; L.jump = (pt) => { const env = L._env; for (const b of balls) kill(env, b); if (star) kill(env, star); mem.cp = pt.n; L.init(env); };
  L.debug = () => ({ lit, star: star && ST[lit], read, openT, ST, her, waves, rain, balls, pages, BX, phase: phase(), endT });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, k = clamp(lit / N + (endT > 0 ? endT / 6 : 0), 0, 1); ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, 0, [[0, "#100a1a"], [0.55, "#3c1a28"], [1, "#b04c2c"]]); ctx.globalAlpha = k * 0.9; grad(ctx, W, -G, 0, [[0, "#070c22"], [0.6, "#16224c"], [1, "#46507e"]]); ctx.globalAlpha = 1; stars(ctx, W, G, t, 26 + Math.round(k * 70), 0.7);
    ctx.save(); ctx.translate(-cam * 0.15, 0); hills(ctx, W + L.length * 0.15, 0, 52, "#2a1420", 5, 20); ctx.restore(); ctx.save(); ctx.translate(-cam * 0.4, 0); for (let i = 0; i < (W + L.length * 0.4) / 130 + 1; i++) { glow(ctx, i * 130 + 60, -4, 70, "255,120,50", (0.3 + 0.1 * Math.sin(t * 4 + i)) * (1 - k * 0.8)); trunk(ctx, i * 130 + hash(i) * 70, 7, -56 - hash(i + 2) * 44, "#1c1018", i + 90); } ctx.restore();
    ctx.fillStyle = "#241820"; ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = "#5a2f2a"; ctx.fillRect(0, 0, W, 2.4); ctx.strokeStyle = `rgba(255,130,60,${(0.55 + 0.25 * Math.sin(t * 3)) * (1 - k * 0.8)})`; ctx.lineWidth = 1.4; ctx.beginPath(); for (let i = Math.floor(cam / 90) - 1; i < (cam + W) / 90 + 1; i++) { let x = i * 90 + hash(i + 14) * 60 - cam, y = 5 + hash(i + 24) * 14; ctx.moveTo(x, y); for (let j = 0; j < 4; j++) { x += 7 + hash(i * 5 + j) * 11; y += (hash(i * 7 + j) - 0.4) * 9; ctx.lineTo(x, y); } } ctx.stroke(); sparks(ctx, W / 2, 2, t, Math.round(30 * (1 - k * 0.7)), W * 1.1, 200, "255,140,70");
    /* 天上的七颗 */
    const X = (s) => s.x - cam, all = lit >= N; ctx.strokeStyle = `rgba(255,240,180,${all ? 0.95 : 0.65})`; ctx.lineWidth = all ? 2.4 : 1.6; ctx.beginPath(); for (let i = 1; i < lit; i++) { const p = ST[i - 1], q = ST[i], f = clamp((t - q.on) / 0.4, 0, 1); ctx.moveTo(X(p), -p.h); ctx.lineTo(X(p) + (X(q) - X(p)) * f, -p.h + (p.h - q.h) * f); } if (all) { const p = ST[6], q = ST[0], f = clamp(endT / 0.6, 0, 1); ctx.moveTo(X(p), -p.h); ctx.lineTo(X(p) + (X(q) - X(p)) * f, -p.h + (p.h - q.h) * f); } ctx.stroke();
    ST.forEach((s, i) => { const x = X(s), y = -s.h; if (x < -60 || x > W + 60) return; if (s.on != null) { glow(ctx, x, y, all ? 34 : 24, "255,238,170", 0.8); ctx.fillStyle = "#fffbe0"; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill(); return; } if (i !== lit) { ctx.fillStyle = "rgba(230,220,240,0.35)"; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); return; }
      if (!star) { glow(ctx, x, y, 26, "190,214,255", 0.2 + 0.3 * read); ctx.fillStyle = `rgba(219,231,255,${0.35 + 0.4 * read})`; ctx.beginPath(); ctx.arc(x, y, 3 + 2 * read, 0, 7); ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = "rgba(220,230,255,0.2)"; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.stroke(); ctx.strokeStyle = "#f4ecd4"; ctx.beginPath(); ctx.arc(x, y, 17, -D, -D + Math.PI * 2 * read); ctx.stroke(); return; }
      const p = (openT < 1.6 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 11)) : 0.8 + 0.2 * Math.sin(t * 5)), hot = clamp(1 - (t - (s.hit ?? -9)) / 0.2, 0, 1), R0 = 13 * p + hot * 8; glow(ctx, x, y, 44 + hot * 20, "190,214,255", 0.75 * p); ctx.fillStyle = hot > 0 ? "#fff" : "#dbe7ff"; ctx.beginPath(); for (let j = 0; j < 8; j++) { const R = j % 2 ? 4 : R0, w = (j * Math.PI) / 4 + t * 0.2; ctx.lineTo(x + Math.cos(w) * R, y + Math.sin(w) * R); } ctx.fill(); ctx.lineWidth = 3; for (let j = 0; j < HITS; j++) { ctx.strokeStyle = j < s.n ? "#ffe08a" : "rgba(220,230,255,0.28)"; ctx.beginPath(); ctx.arc(x, y, 21, -D + (j * Math.PI * 2) / 3 + 0.14, -D + ((j + 1) * Math.PI * 2) / 3 - 0.14); ctx.stroke(); } });
    for (const r of rain) { const x = r.x - cam; if (r.on || r.t < 0) continue; const q = r.t / r.d; ctx.fillStyle = `rgba(255,90,50,${0.16 + 0.22 * q})`; ctx.strokeStyle = `rgba(255,150,90,${0.5 + 0.5 * q})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, 3, 32, 6.4, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, 3, 32 * q, 6.4 * q, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
    /* 喜灵和书 */
    const bx = BX - cam, g0 = 0.8 + 0.2 * Math.sin(t * 2.4), life = clamp(pages / PAGES, 0, 1); glow(ctx, bx, G - 40, 92, "255,240,190", 0.2 + 0.24 * life * g0); man(ctx, "xilingBook", bx, G, { face: 1, anim: t, rig: joyRig, pose: "read" }); for (let i = 0; i < PAGES; i++) { /* 飘着的书页：还剩几页 */ const w = Math.PI + 0.3 + (i * (Math.PI - 0.6)) / (PAGES - 1), x = bx + Math.cos(w) * 56, y = G - 26 + Math.sin(w) * 62 + Math.sin(t * 2 + i * 1.7) * 3, on = i < Math.ceil(pages); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3 + i * 2.1) * 0.3 + (i - 2.5) * 0.1); ctx.fillStyle = on ? "#f4ecd4" : "rgba(70,44,46,0.6)"; ctx.beginPath(); ctx.moveTo(-4, -5.4); ctx.quadraticCurveTo(0, -6.8, 4, -5.4); ctx.lineTo(4, 5.4); ctx.quadraticCurveTo(0, 4, -4, 5.4); ctx.fill(); if (on) { ctx.fillStyle = "#4a5fa8"; ctx.fillRect(-1.8, -2.6, 1.4, 1.4); ctx.fillRect(1, 0, 1.4, 1.4); ctx.fillRect(-1, 2, 1.4, 1.4); } ctx.restore(); }
    /* 烬伊 */
    const hx = her.x - cam, hy = G - her.h, up = her.cast > 0; glow(ctx, hx, hy - 20, 84, "255,120,50", (0.5 + 0.1 * Math.sin(t * 7)) * (1 - k * 0.5)); if (lit < N) for (let i = -2; i < 3; i++) flame(ctx, hx + i * 9, hy + 6, 8, 20 + 8 * Math.sin(t * 7 + i * 2), t + i, "rgba(255,120,50,0.75)"); man(ctx, "jinyi", hx, hy, { face: her.face, anim: t, rig: her.rig, pose: endT > 0 ? { fa1: 0.05, fa2: -0.12, ba1: D + 0.2, ba2: D, head: -0.1 } : up ? { fa1: -0.9, fa2: -1.3, ba1: -1, ba2: -1.45, lean: -0.08, head: -0.12 } : { fa1: 0.9, fa2: 0.6, ba1: 2.2, ba2: 2.4, lean: 0.05 } });
  };
  L.drawFront = (ctx, env) => {
    const { W, GROUND: G, cam, P } = env;
    for (const w of waves) { const x = w.x - cam; if (w.pre > 0) { const q = 1 - w.pre / 0.75, z = ctx.createLinearGradient(x, 0, x + w.d * 260, 0); z.addColorStop(0, `rgba(255,140,60,${0.6 * q})`); z.addColorStop(1, "rgba(255,140,60,0)"); ctx.fillStyle = z; ctx.fillRect(Math.min(x, x + w.d * 260), G - 5, 260, 9); continue; } if (x < -60 || x > W + 60) continue; glow(ctx, x, G - 12, 56, "255,130,50", 0.6); for (let i = 0; i < 5; i++) flame(ctx, x - w.d * i * 11, G + 3, 11, 44 - i * 6 + 5 * Math.sin(t * 13 + i), t * 1.5 + i, i % 2 ? "#ff8a3c" : "#f2682c"); flame(ctx, x, G + 3, 6, 24, t * 2, "#ffe0a0"); }
    for (const r of rain) if (r.on) { const x = r.x - cam, q = clamp(1 - (r.t - r.d) / 0.45, 0, 1); ctx.save(); ctx.globalAlpha = q; glow(ctx, x, G - 40, 80, "255,130,50", 0.7); flame(ctx, x, G + 3, 24, 150 * (0.6 + 0.4 * q), t * 1.4, "#f2682c"); flame(ctx, x, G + 3, 13, 100, t * 1.8, "#ffc27a"); ctx.restore(); }
    if (wordT > 0 && words) say(ctx, clamp(her.x - cam, 90, W - 90), G - her.h - 104, words, clamp(wordT * 3, 0, 1), "#ffc9a0"); if (joyT > 0 && joy) say(ctx, clamp(BX - cam, 60, W - 60), G - 94, joy, clamp(joyT * 3, 0, 1));
    /* 看不见的地方：星星、火球在哪边 */
    const mark = (wx, y, col, big) => { const x = wx - cam; if (x > 14 && x < W - 14) return; const d = x < 14 ? -1 : 1, ax = d > 0 ? W - 22 : 22, q = 4 * Math.sin(t * 7); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ax + d * (10 + q), y); ctx.lineTo(ax - d * (big - q), y - big); ctx.lineTo(ax - d * (big - q), y + big); ctx.fill(); }; const s = ST[lit]; if (s) mark(s.x, G - s.h, "#dbe7ff", 8); if (balls.length) mark(BX, G - 50, "#ff9a4d", 10); void P;
  };
  L.drawOver = (ctx, env) => { vignette(ctx, env.W, env.H, 0.42); if (endT > 1.4) { ctx.fillStyle = `rgba(255,248,220,${clamp((endT - 1.4) / 1, 0, 0.9)})`; ctx.fillRect(0, 0, env.W, env.H); } };
  L.hud = (ctx, env) => { banner(ctx, env, lit >= N ? "七颗都钉住了" : balls.length ? "火球飞向喜灵，射下来" : star ? "星星亮了，射它！" : "喜灵在念书，护住那本书", lit >= N ? "" : `第 ${lit + 1} 颗 · 一共 7 颗`); progress(ctx, env, (lit + (ST[lit] ? ST[lit].n / HITS : 0)) / N, "#ffe9a8"); progress(ctx, env, pages / PAGES, pages <= 2 ? "#ff7a5a" : "#f4ecd4", 1); };
  return L;
}

export const levels = { "still-water": testable(stillWater), "star-seal": testable(starSeal) };
