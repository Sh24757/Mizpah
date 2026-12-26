/* 第五幕「宫殿」（158 年）：费尔开门、打进王宫、那一箭、西帝国。上面是剧本，下面是关卡 palace-in（从北门进去）。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { CAST, man, say, vignette, troop, arrow, checkpoint, restore, sfx, clamp, hash, banner, progress, testable, bowPose, grad, stars, moon, hills, roofs, glow, fire, sparks, bricks, battlement, wallTorch, pillar, tallWindow, flag, temple2, ease } from "./story-kit.js?v=1798263341";

export const scenes = [
  { type: "card", title: "第二时代 · 158年 · 新分城外", lines: ["仗打到了王城脚下。", "城里的人都说，围城的是个死人。", "死人围了三个月，没有攻城。"] },
  { type: "talk", bg: "camp-night", cast: [{ id: "ximengAdult", x: 0.3, face: 1 }, { id: "laogongOld", x: 0.62, face: -1 }], lines: [
    { note: "城墙上的火把，一天比一天少。" },
    { who: "laogongOld", text: "城里没粮了。再围一个月，他们自己会开门。" },
    { who: "ximengAdult", text: "他们吃什么？" },
    { who: "laogongOld", text: "谁？" },
    { who: "ximengAdult", text: "城里的人。" },
    { who: "laogongOld", text: "……" },
    { who: "xiling", text: "树皮！我看见他们煮树皮啦！", set: { xiling: { x: 0.46, face: -1, pop: true } }, fx: "sfx:joy:blink" },
    { note: "没有人笑。喜灵看看这个，又看看那个。" },
    { who: "ximengAdult", text: "不围了。" },
    { who: "laogongOld", text: "那怎么进去？" },
    { note: "哨兵带进来一个人。很老了，自己提着灯。", set: { ximeng: { x: 0.34 }, xiling: { x: 0.16, face: 1 }, laogong: { x: 0.86 }, feier: { x: 0.62, face: -1 } } },
    { who: "feier", text: "费尔。北门的闩，今晚是我的人看着。" },
    { who: "laogongOld", text: "凯里的老臣！你信他？" },
    { who: "feier", text: "跟了他六十多年。" },
    { who: "ximengAdult", text: "你要什么？" },
    { who: "feier", text: "地。还有地上的人。" },
    { who: "laogongOld", text: "墙头草。" },
    { who: "feier", text: "嗯。" },
    { who: "feier", text: "草不倒，底下的人就得倒。" },
    { who: "ximengAdult", text: "他对你不好？" },
    { who: "feier", text: "他对我很好。" },
    { note: "费尔把灯放低了一点。" },
    { who: "feier", text: "有人写过一本书，写他做过些什么。他让人烧了。" },
    { who: "feier", text: "书里写的是真的。我在场。" },
    { who: "ximengAdult", text: "你说出去了？" },
    { who: "feier", text: "夜里说的。" },
    { who: "feier", text: "我这辈子，真话都是夜里说的。" },
    { who: "ximengAdult", text: "……地归你。" },
    { who: "feier", text: "你不问问，凭什么信我？" },
    { who: "ximengAdult", text: "你说了你要什么。" },
    { who: "feier", text: "你该问的。" },
    { who: "feier", mood: "提起灯往外走", text: "你以后，也会有身边的人。", set: { feier: { x: 0.78, face: 1 } } },
    { note: "费尔走得很慢，背挺得很直。", set: { feier: null } },
    { who: "xiling", text: "好老呀！你以后也会那么老吗？", set: { xiling: { x: 0.52, face: -1 } } },
    { who: "ximengAdult", text: "会吧。" },
    { who: "xiling", text: "那我认不出你怎么办？" },
    { who: "ximengAdult", mood: "扯了扯身上的百衲衣", text: "认衣服。" },
    { who: "xiling", text: "好呀！" },
  ] },
  { type: "level", id: "palace-in", name: "北门", hero: "ximengAdult", armed: true, hp: 100, atk: 1.7, intro: "闩开了。穿过前院和长廊，走到王座厅。", how: "闸门和吊灯都挂在绳子上：绳子也能射断。", tip: "按住攻往后跳着射 · 拖着攻自己瞄" },
  { type: "talk", bg: "hall", cast: [{ id: "ximengAdult", x: 0.2, face: 1 }, { id: "gaoerde", x: 0.66, face: -1, pose: "shield" }], lines: [
    { note: "长廊尽头只剩一扇门。门口站着一个戴面具的看守，举着盾。" },
    { who: "gaoerde", text: "站住。" },
    { who: "ximengAdult", text: "……高尔德。", set: { ximeng: { x: 0.34 } } },
    { note: "盾没有放下来。面具后面的眼睛，落在那件百衲衣上。" },
    { who: "gaoerde", text: "补丁又多了。" },
    { who: "ximengAdult", text: "嗯。" },
    { who: "herald", mood: "门里", text: "外面什么声音？" },
    { note: "高尔德看着西蒙。" },
    { who: "gaoerde", text: "猫。" },
    { who: "herald", mood: "门里", text: "……宫里哪来的猫？" },
    { who: "gaoerde", text: "挺大一只。" },
    { note: "他把盾放下，往旁边让了一步。", set: { gaoerde: { x: 0.9, pose: null } } },
    { who: "ximengAdult", text: "你不走？" },
    { who: "gaoerde", text: "我看门。" },
    { note: "门开了。里面的人从侧门跑了出去，头也没回。", fx: "+open sfx:block", set: { herald: { x: 0.96, face: 1 } } },
  ] },
  { type: "talk", bg: "throne", cast: [{ id: "ximengAdult", x: 0.12, face: 1 }, { id: "kaili", x: 0.85, face: -1, up: 11, pose: "seat" }], lines: [
    { note: "王座厅很大。里面只有一个人。" },
    { who: "kaili", text: "把门带上。风大。" },
    { note: "西蒙没有动。" },
    { who: "kaili", text: "你是哪一个？" },
    { who: "ximengAdult", text: "西工的儿子。" },
    { who: "kaili", text: "哪个西工？" },
    { who: "ximengAdult", text: "修神殿的。" },
    { who: "kaili", text: "修神殿的人很多。" },
    { who: "ximengAdult", text: "他带人来请愿。说只要见你一面。" },
    { who: "kaili", text: "见着了吗？" },
    { who: "ximengAdult", text: "你说，王上不见反贼。" },
    { who: "kaili", text: "……我说过很多话。" },
    { note: "他眯起眼睛，往前探了探身子。" },
    { who: "kaili", text: "你身上那件，走近点。我看不清。" },
    { note: "西蒙往前走了几步。", set: { ximeng: { x: 0.36 } } },
    { who: "kaili", text: "……是普利斯的。" },
    { who: "ximengAdult", text: "他给我的。" },
    { who: "kaili", text: "他缝东西，一直这么难看。" },
    { note: "灯晃了晃。很久没有人说话。" },
    { who: "kaili", text: "他最后说什么了？" },
    { who: "ximengAdult", text: "他说，别回头。" },
    { who: "kaili", text: "……像他。" },
    { who: "kaili", mood: "看着窗外", text: "从这儿看得见神殿。修好十八年了。" },
    { who: "kaili", text: "我每天坐在这儿等。" },
    { who: "kaili", text: "你从外面进来的。祂看见我了吗？" },
    { who: "ximengAdult", text: "不知道。" },
    { who: "kaili", text: "我也不知道。" },
    { who: "ximengAdult", text: "底下埋了多少人，你知道吗？" },
    { who: "kaili", text: "没数过。" },
    { who: "ximengAdult", text: "有人数过。" },
    { who: "kaili", text: "……你也来坐坐看。" },
    { who: "kaili", text: "坐上来，你就知道了。" },
    { note: "西蒙把弓举了起来。", set: { ximeng: { pose: "bow" } } },
  ] },
  { type: "hold", bg: "throne", cast: [{ id: "ximengAdult", x: 0.36, face: 1, pose: "bow" }, { id: "kaili", x: 0.85, face: -1, up: 11, pose: "seat" }], each: 1.5, after: 2.2, tip: "按住，拉开弓", keep: "别松手", early: "还没有拉满。", release: "松手",
    lines: ["「封顶了就能回来了吗？」", "「石头可以慢慢垒，人不能这么用。」", "「我们只要见王上一面。」", "「没问你安排。问你想干什么。」", "「想好了。」"],
    draw(ctx, W, H, gy, k, t, V, hold) { /* 弓跟着手慢慢拉开；松手以后，箭飞过去 */
      const me = V.cast.find((c) => c.id === "ximengAdult"), he = V.cast.find((c) => c.id === "kaili"); if (!me || !he) return;
      const q = hold ? hold.k : 1, f = hold ? hold.fired : 9; me.pose = bowPose(f ? 0 : q);
      const x0 = me.cx * W + 26 * k, y0 = gy - 49 * k, x1 = he.cx * W - 2 * k, y1 = gy - 62 * k, a = Math.atan2(y1 - y0, x1 - x0);
      ctx.save(); const g = ctx.createRadialGradient(W * 0.6, gy - 50 * k, 60 * k, W * 0.6, gy - 50 * k, Math.max(W, H) * 0.7); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${0.75 * (f ? Math.max(0, 1 - f) : q)})`); ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20); ctx.restore();
      if (!f) return; /* 搭在弦上的箭，弓自己会画 */
      const u = f / 0.13; if (u < 1) arrow(ctx, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, a, "#fff1cc", 26 * k); else if (!hold || !hold.hit) { if (hold) { hold.hit = true; sfx.hit(true); } V.fx.arrow = V.t; he.eyes = 0; he.pose = { y: 12, lean: 0.1, head: 0.42, fl1: 0.05, fl2: Math.PI / 2, bl1: 0.18, bl2: Math.PI / 2 + 0.05, fa1: 1.4, fa2: 1.3, ba1: 1.5, ba2: 1.45 }; }
    } },
  { type: "talk", bg: "throne", fx: "+arrow", cast: [{ id: "ximengAdult", x: 0.36, face: 1 }, { id: "kaili", x: 0.85, face: -1, up: 11, eyes: 0, pose: { y: 12, lean: 0.1, head: 0.42, fl1: 0.05, fl2: 1.571, bl1: 0.18, bl2: 1.621, fa1: 1.4, fa2: 1.3, ba1: 1.5, ba2: 1.45 } }], lines: [
    { note: "厅里只剩下风声。" },
    { note: "西蒙转过身，走回去，把门关上了。", set: { ximeng: { x: 0.1, face: -1 } }, fx: "sfx:block" },
    { note: "他们进来的时候，西蒙坐在台阶上。没坐那把椅子。", fx: "dark", cast: [{ id: "ximengAdult", x: 0.6, face: -1, pose: "sit" }, { id: "kaili", x: 0.85, face: -1, up: 11, eyes: 0, pose: { y: 12, lean: 0.1, head: 0.42, fl1: 0.05, fl2: 1.571, bl1: 0.18, bl2: 1.621, fa1: 1.4, fa2: 1.3, ba1: 1.5, ba2: 1.45 } }, { id: "feier", x: 0.36, face: 1 }, { id: "laogongOld", x: 0.14, face: 1 }] },
    { who: "feier", text: "他说什么了吗？" },
    { who: "ximengAdult", text: "他说风大。" },
    { note: "费尔走过去，替凯里合上眼睛，又把王袍往上拉了拉。", set: { feier: { x: 0.74, face: 1 } } },
    { who: "feier", text: "他怕冷。年轻的时候就怕。" },
    { who: "laogongOld", text: "外面的人都在等。", set: { laogong: { x: 0.36 } } },
    { who: "ximengAdult", text: "等什么？" },
    { who: "laogongOld", text: "……等你说句话。" },
    { note: "没有人往那把椅子上看。可谁都没有看别的地方。" },
    { note: "门口站着一个戴面具的人。", set: { gaoerde: { x: 0.1, face: 1 }, feier: { face: -1 } } },
    { who: "ximengAdult", text: "你以后去哪儿？" },
    { who: "gaoerde", text: "看门。" },
    { who: "ximengAdult", text: "看谁的门？" },
    { who: "gaoerde", text: "你的。" },
  ] },
  { type: "card", lines: ["那天夜里，王城没有放烟火。", "第二天早上，每家门口放着一袋粮食。"] },
  { type: "talk", bg: "throne-day", cast: [{ id: "ximengKing", x: 0.85, face: -1, up: 11, pose: "seat" }, { id: "feier", x: 0.52, face: 1 }, { id: "minister", x: 0.24, face: 1 }], lines: [
    { note: "那把椅子的扶手太高，西蒙不知道手该放在哪儿。" },
    { who: "minister", text: "这身衣服扎脖子。" },
    { who: "feier", text: "你现在是大臣。" },
    { who: "minister", text: "大臣就得扎脖子？" },
    { who: "feier", text: "都是这么过来的。" },
    { who: "feier", mood: "铺开纸", text: "王上，头一道令，写什么？" },
    { note: "西蒙愣了一下，才发觉是在叫他。" },
    { who: "ximengKing", text: "往后的工程，不许赶。十五年的活，就干十五年。" },
    { who: "ximengKing", text: "扣下的工钱，还回去。" },
    { who: "ximengKing", text: "死了的人，家里给口饭吃。" },
    { note: "老工头把脸转了过去。", set: { laogong: { face: -1 } } },
    { who: "feier", text: "……这是谁拟的？" },
    { who: "ximengKing", text: "我爹。" },
    { who: "ximengKing", text: "晚了二十二年。" },
    { note: "费尔低头写。写到一半，停了笔。" },
    { who: "feier", text: "死了的人，没有名册。" },
    { who: "ximengKing", text: "那就一个一个去问。" },
    { who: "ximengKing", text: "先写老井。" },
    { who: "minister", mood: "没回头", text: "……在那儿干了十八年。" },
    { who: "feier", text: "记下了。国号呢？" },
    { who: "ximengKing", text: "西。" },
    { who: "feier", text: "西边的西？" },
    { note: "西蒙没有答。老工头用袖子擦了一把脸，说衣服真扎人。", set: { laogong: { face: 1 } } },
  ] },
  { type: "talk", bg: "roof", fx: "+done", cast: [{ id: "ximengKing", x: 0.36, face: 1, pose: "sit" }], lines: [
    { note: "夜里，屋顶上。瓦还是十九年前那些瓦。" },
    { who: "xiling", text: "你怎么不穿那件啦？", set: { xiling: { x: 0.6, face: -1, pop: true } }, fx: "sfx:joy:blink" },
    { who: "ximengKing", text: "收起来了。" },
    { who: "xiling", text: "那我怎么认出你呀？" },
    { who: "ximengKing", text: "你不是认出来了吗。" },
    { who: "xiling", text: "对哦！" },
    { who: "xiling", text: "你穿这身不好看。", set: { xiling: { pose: "sit" } } },
    { who: "ximengKing", text: "嗯。" },
    { who: "xiling", mood: "掰着手指头", text: "一，二……" },
    { who: "xiling", text: "还有一个没来。" },
    { note: "西蒙看着旁边空着的那块瓦。" },
    { who: "ximengKing", text: "他不来了。" },
    { who: "xiling", text: "他说好了早点回来的。" },
    { who: "ximengKing", text: "嗯。" },
    { who: "xiling", text: "那我们等他呀！" },
    { note: "西蒙没有说话。底下的王城，灯一盏一盏亮起来。" },
    { note: "过了很久，他从怀里摸出一卷旧纸，添了一行字。" },
    { note: "「今日无事。」" },
  ] },
  { type: "card", lines: ["那一年，西帝国立国。西蒙三十五岁。", "那把椅子，他坐了八十年。"] },
];

/* ================= 关卡：北门 =================
   前院（射断闸门的绳子）→ 长廊（盾兵走到吊灯底下，射断绳子）→ 钟（别让他敲响）→ 王座厅的门。
   绳子是能射中的靶子：自动瞄准只在该射的时候才会挑它（见 game.js 的 pull），自己瞄随时都行。 */
const BARE = { ...CAST.soldier, prop: "none" }; /* 扔了枪的守卫 */
function palaceIn(mem) {
  const L = { length: 3820, startX: 150, deathText: "没走到王座厅" }, GATE = 1090, HALL = 1200, LAMPS = [1560, 1930, 2300], BELL = 3090, YOUNG = 3420, DOOR = 3680, LH = 150;
  L.plats = [{ x: 560, w: 96, h: 58, crate: true }, { x: 1010 - 62, w: 78, h: 112, ledge: true }];
  let T, gate, gateV, rope, lamps, bell, run, wave, seenYoung, dropped, words, tip, tipT;
  const near = (a, b, d) => Math.abs(a - b) < d;
  const foes = () => T.list.filter((f) => f.st !== "dead");
  /* 一截能射断的绳子 */
  const cord = (env, x, h, len, o) => env.foe({ x, y: env.GROUND - h + 15, w: 22, h: 34, hp: 1, free: true, quiet: true, solidHit: true, vx: 0, act: () => {}, pull: -9999, ...o,
    paint: (ctx, X, Y, f) => { const on = f.pull > 0, y = Y - 17; if (f.st === "dead") return; ctx.strokeStyle = on ? "#ffe0a0" : "#8a7250"; ctx.lineWidth = on ? 4 : 3; ctx.beginPath(); ctx.moveTo(X, y - len); ctx.lineTo(X, y + 26); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); for (let q = -len; q < 24; q += 7) { ctx.moveTo(X - 1.6, y + q); ctx.lineTo(X + 1.6, y + q + 3); } ctx.stroke();
      if (on) { const k = 0.6 + 0.4 * Math.sin(env.S.time * 9); ctx.strokeStyle = `rgba(255,224,150,${k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, y, 13, 0, 7); ctx.stroke(); } } });
  L.init = (env) => {
    const cp = mem.cp ? mem.cp.x : 0; T = troop(env, { dmg: 9 }); gate = cp > GATE ? 1 : 0; gateV = 0; words = ""; tip = ""; tipT = 0; seenYoung = false; dropped = 0; wave = cp > 2400 ? 3 : cp > GATE ? 1 : 0; run = null;
    rope = gate ? null : cord(env, 1046, 96, 60, { onDie: () => { gateV = 1; sfx.block(); env.shake(6); } });
    lamps = LAMPS.map((x) => { const q = { x, y: 0, v: 0, st: cp > 2400 ? "down" : "up" }; if (q.st === "up") q.rope = cord(env, x, LH + 44, 400, { onDie: () => { q.st = "fall"; sfx.crack(); } }); return q; });
    bell = { st: cp > BELL ? "down" : "up", y: 0, v: 0, ring: 0, swing: 0 }; if (bell.st === "up") bell.rope = cord(env, BELL, 158, 300, { onDie: () => { bell.st = "fall"; sfx.crack(); } });
    if (!cp) { T.add("spear", 640, {}); T.add("spear", 800, {}); T.add("bow", 980, { h: 112, stay: true }); } restore(mem, env, L);
  };
  const smash = (env, x, r) => { sfx.shieldBreak(); env.shake(9); env.burst(x, env.GROUND - 10, "#ffd27a", 26, 320); for (const f of foes()) if (near(f.x, x, r)) { f.hp = 0; f.st = "dead"; f.t = 0; env.burst(f.x, f.y - 36, "#d8c49a", 12, 220); } if (run && run.st !== "dead" && near(run.x, x, r)) run.st = "dead"; if (near(env.P.x, x, r * 0.7) && env.P.y > env.GROUND - 60) env.hurt(18, x); };
  L.update = (dt, env) => {
    if (env.S.lvDone) return; const P = env.P, G = env.GROUND; T.tick(dt); tipT -= dt; if (!foes().length) P.hp = Math.min(P.max, P.hp + dt * 9);
    if (rope) rope.pull = rope.st !== "dead" && !foes().length && P.x > 520 ? 400 : -9999;
    if (gateV) { gate = Math.min(1, gate + dt / 1.1); } if (gate < 0.8 && P.x > GATE - 46) { P.x = GATE - 46; }
    if (wave === 0 && P.x > HALL + 40) { wave = 1; checkpoint(mem, env, HALL + 60); }
    if (wave === 1 && P.x > HALL + 50) { wave = 2; tip = "盾牌正面射不动。等他们走到吊灯底下，射断绳子"; tipT = 10; T.add("shield", Math.max(env.cam + env.W, 1900) + 30); T.add("shield", Math.max(env.cam + env.W, 1900) + 120); }
    if (wave === 2 && P.x > 1720) { wave = 3; T.add("shield", Math.max(env.cam + env.W, 2300) + 30); T.add("spear", Math.max(env.cam + env.W, 2300) + 110); T.add("bow", Math.max(env.cam + env.W, 2300) + 190); }
    if (wave === 3 && P.x > 2470) { wave = 4; checkpoint(mem, env, 2490); words = "快去敲钟！"; tip = "有人跑去敲钟了：射倒他，或者射断钟绳"; tipT = 8;
      run = env.foe({ x: 2780, w: 34, h: 72, hp: 34, face: 1, anim: 0, solidHit: true, blood: "#d8c49a", act: (f, d) => { f.anim += d; if (f.ring) { f.vx = 0; f.ring += d; bell.swing = 1; if (f.ring > 1.5 && bell.st === "up") { bell.st = "rung"; words = "来人——！"; sfx.count(); T.add("spear", env.cam + env.W + 60, {}); T.add("spear", env.cam + env.W + 150, {}); T.add("bow", env.cam + env.W + 210, {}); } } else if (f.x >= BELL - 22) { f.ring = 0.001; f.face = 1; } else f.vx = 116; },
        paint: (ctx, x, y, f) => { const dead = f.st === "dead"; man(ctx, "soldier", x, y, { face: f.face, st: f.vx > 20 && !dead ? "run" : "idle", vx: f.vx, anim: f.anim, rig: f.rig, pose: dead ? "lie" : f.ring ? { fa1: -1.2 + 0.25 * Math.sin(f.anim * 14), fa2: -1.3, ba1: -1.1 + 0.25 * Math.sin(f.anim * 14), ba2: -1.4 } : null }); if (!dead && !f.ring) say(ctx, x, y - 92, "快去敲钟！", 1); } }); }
    for (const q of lamps) { if (q.rope) q.rope.pull = q.st === "up" && q.rope.st !== "dead" && foes().some((f) => near(f.x, q.x, 58)) && near(P.x, q.x, 640) && !near(P.x, q.x, 70) ? 900 : -9999; if (q.st === "fall") { q.v += 1700 * dt; q.y += q.v * dt; if (q.y >= LH - 16) { q.y = LH - 16; q.st = "down"; smash(env, q.x, 84); } } }
    if (bell.rope) bell.rope.pull = bell.st === "up" && bell.rope.st !== "dead" && run && run.st !== "dead" && near(run.x, BELL, 130) ? 900 : -9999; if (bell.st === "fall") { bell.v += 1700 * dt; bell.y += bell.v * dt; if (bell.y >= 92) { bell.y = 92; bell.st = "down"; smash(env, BELL, 70); sfx.count(); } } if (run && run.st === "dead") bell.swing = Math.max(0, bell.swing - dt);
    if (P.x > YOUNG - 190 && !seenYoung) seenYoung = true; if (seenYoung) dropped += dt;
    if (P.x >= DOOR && !foes().length) env.win();
  };
  L.points = [{ name: "北门", x: 150, w: 0 }, { name: "闸门", x: 900, w: 0 }, { name: "长廊", x: HALL + 60, w: 1 }, { name: "敲钟的人", x: 2440, w: 3 }, { name: "王座厅门口", x: 3260, w: 5 }];
  L.jump = (pt) => { const e = L._env; T.list.length = 0; for (const f of e.S.foes) if (f !== rope && !lamps.some((q) => q.rope === f) && f !== bell.rope) f.st = "dead"; run = null; wave = pt.w; if (pt.x > GATE) { gate = 1; if (rope) rope.st = "dead"; } e.P.x = pt.x; e.P.y = e.GROUND; };
  L.debug = () => ({ T, gate, rope, lamps, bell, run, wave, GATE, HALL, LAMPS, BELL, YOUNG, DOOR });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, t = env.S.time, X = (x) => x - cam;
    ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, H - G, [[0, "#080b1a"], [0.6, "#1a2040"], [1, "#4a3040"]]); stars(ctx, W, G, t, 80, 0.8); moon(ctx, W * 0.7 - cam * 0.03, -G * 0.76, 12);
    ctx.save(); ctx.translate(-cam * 0.16, 0); hills(ctx, W + 700, -44, 40, "#151a34", 3); temple2(ctx, 420 + W * 0.24, -30, 0.62, 1, "#232a4a", "#39426a", t, true); ctx.restore(); ctx.save(); ctx.translate(-cam * 0.36, 0); roofs(ctx, W + 900, -10, "#11152a", 7, true, t); ctx.restore();
    if (X(270) > -60) { /* 北门：在身后开着 */ const a = X(40), b = X(270); bricks(ctx, X(-200), -210, b, 0, "#2b2c40", "#242536", "#35364c", 13, 30); battlement(ctx, X(-200), b, -210, "#2b2c40", 16, 12); ctx.fillStyle = "#0a0912"; ctx.beginPath(); ctx.moveTo(a + 30, 0); ctx.lineTo(a + 30, -92); ctx.quadraticCurveTo(a + 80, -140, a + 130, -92); ctx.lineTo(a + 130, 0); ctx.fill(); glow(ctx, a + 80, -40, 90, "255,190,110", 0.3); ctx.fillStyle = "#4a3222"; ctx.fillRect(a + 30, -104, 12, 104); ctx.fillRect(a + 118, -104, 12, 104); wallTorch(ctx, a + 14, -76, t, 1); wallTorch(ctx, a + 148, -76, t + 1, 1); }
    ctx.fillStyle = "#262a3e"; ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = "#454a68"; ctx.fillRect(0, 0, W, 2); ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = 1.5; ctx.beginPath(); for (let r = 1; r < 5; r++) { const y = r * r * 5 + 4; ctx.moveTo(0, y); ctx.lineTo(W, y); } for (let i = -1; i < W / 46 + 1; i++) { const x = i * 46 - (cam % 46); ctx.moveTo(x, 9); ctx.lineTo(x - 5, 24); } ctx.stroke();
    /* 宫殿：左边一堵厚墙带闸门，往右是长廊 */
    const w0 = X(1000), w1 = X(HALL); if (w1 > -20 && w0 < W + 20) { bricks(ctx, w0, -G - 4, w1, 0, "#3a3344", "#312b3a", "#474052", 14, 32); ctx.fillStyle = "#574c60"; ctx.fillRect(w0 - 5, -G, 9, G); const d0 = X(1046); ctx.fillStyle = "#0b0910"; ctx.fillRect(d0, -128, w1 - d0, 128); const q = ctx.createLinearGradient(d0, 0, w1, 0); q.addColorStop(0, "rgba(255,190,110,0)"); q.addColorStop(1, "rgba(255,190,110,0.2)"); ctx.fillStyle = q; ctx.fillRect(d0, -128, w1 - d0, 128); ctx.fillStyle = "#574c60"; ctx.fillRect(d0 - 4, -134, w1 - d0 + 4, 7); /* 门洞 */ wallTorch(ctx, X(1016), -150, t, 1.1); }
    const i0 = Math.max(0, w1); if (i0 < W) {
      ctx.save(); ctx.beginPath(); ctx.rect(i0, -G, W - i0, H); ctx.clip(); grad(ctx, W, -G, 0, [[0, "#110e18"], [1, "#2c2532"]]);
      const s = 186, top = Math.min(G * 0.66, 150), k0 = Math.max(0, Math.floor((cam - HALL) / s) - 1); for (let i = k0; i < k0 + W / s + 3; i++) { const x = X(HALL + 90 + i * s); if (Math.abs(HALL + 90 + i * s - DOOR) < 80) continue; if (i % 3 === 1) { ctx.fillStyle = "#1f4a36"; ctx.beginPath(); ctx.moveTo(x - 17, -top - 24); ctx.lineTo(x + 17, -top - 24); ctx.lineTo(x + 17, -58); ctx.lineTo(x, -46); ctx.lineTo(x - 17, -58); ctx.fill(); ctx.fillStyle = "#c9a24c"; ctx.fillRect(x - 17, -top - 24, 34, 3); ctx.beginPath(); ctx.arc(x, -top + 26, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#1f4a36"; ctx.beginPath(); ctx.arc(x, -top + 26, 4, 0, 7); ctx.fill(); } else tallWindow(ctx, x, -48, 32, top, "#10172e", "#39406a", "#574a44", true); }
      for (let i = k0; i < k0 + W / s + 3; i++) { const x = X(HALL + i * s); pillar(ctx, x, 22, G, "#4a4250", "#6c606e", "#352e3b"); if (i % 2) wallTorch(ctx, x, -92, t + i, 1); }
      ctx.fillStyle = "#332a36"; ctx.fillRect(i0, 0, W, H - G); ctx.fillStyle = "#5c4c5e"; ctx.fillRect(i0, 0, W, 2); ctx.fillStyle = "#6a2630"; ctx.fillRect(i0, 8, W, 13); ctx.fillStyle = "#c9a24c"; ctx.fillRect(i0, 8, W, 1.4); ctx.fillRect(i0, 20, W, 1.4); ctx.restore();
    }
    if (X(DOOR) < W + 120) { const x = X(DOOR + 20); ctx.fillStyle = "#5a4a40"; ctx.fillRect(x - 56, -140, 112, 140); ctx.fillStyle = "#5e3a26"; ctx.fillRect(x - 46, -130, 45, 130); ctx.fillRect(x + 1, -130, 45, 130); ctx.fillStyle = "#472a1a"; for (const q of [-40, 7]) for (const y of [-120, -66]) ctx.fillRect(x + q, y, 33, 46); ctx.fillStyle = "#c9a24c"; ctx.fillRect(x - 56, -143, 112, 4); ctx.fillRect(x - 8, -70, 4, 13); ctx.fillRect(x + 4, -70, 4, 13); wallTorch(ctx, x - 74, -84, t, 1.1); wallTorch(ctx, x + 74, -84, t + 2, 1.1); }
    ctx.restore();
    const fx = X(330); if (fx > -80) { man(ctx, "feier", fx, G, { face: -1, anim: t }); if (env.P.x < 520) say(ctx, fx, G - 96, env.P.x < 300 ? "进去以后，别停。" : "他在最里面。", 1); }
  };
  L.drawPlat = (ctx, pl, x, y, env) => { const G = env.GROUND; if (pl.crate) { ctx.fillStyle = "#4a3826"; ctx.fillRect(x, y, pl.w, G - y); ctx.strokeStyle = "#6f5638"; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, pl.w / 2 - 3, G - y - 4); ctx.strokeRect(x + pl.w / 2 + 1, y + 2, pl.w / 2 - 3, G - y - 4); ctx.fillStyle = "#80653f"; ctx.fillRect(x - 2, y - 1, pl.w + 4, 4); return true; } ctx.fillStyle = "#4a4258"; ctx.fillRect(x, y, pl.w, 13); ctx.fillStyle = "#6c6280"; ctx.fillRect(x, y, pl.w, 3); ctx.fillStyle = "#332c40"; ctx.beginPath(); ctx.moveTo(x + pl.w - 6, y + 13); ctx.lineTo(x + pl.w - 6, y + 44); ctx.lineTo(x + pl.w - 40, y + 13); ctx.fill(); return true; };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W } = env, t = env.S.time, X = (x) => x - cam;
    /* 闸门：铁栅，往上收 */ const gx = X(GATE); if (gx > -80 && gx < W + 80) { const y1 = G - gate * 126; ctx.strokeStyle = "#2c2a34"; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.moveTo(gx - 34 + i * 17, G - 150); ctx.lineTo(gx - 34 + i * 17, y1); } for (let y = y1 - 16; y > G - 150; y -= 30) { ctx.moveTo(gx - 40, y); ctx.lineTo(gx + 40, y); } ctx.stroke(); ctx.strokeStyle = "#6a6678"; ctx.lineWidth = 1.4; ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.moveTo(gx - 35.5 + i * 17, G - 150); ctx.lineTo(gx - 35.5 + i * 17, y1); } ctx.stroke(); ctx.fillStyle = "#4a4256"; ctx.fillRect(gx - 48, G - 164, 96, 18);
      const wx = X(1046), wy = G - 76 + gate * 60; ctx.fillStyle = "#54504a"; ctx.beginPath(); ctx.moveTo(wx - 11, wy); ctx.lineTo(wx + 11, wy); ctx.lineTo(wx + 14, wy + 24); ctx.lineTo(wx - 14, wy + 24); ctx.fill(); ctx.strokeStyle = "#7d776c"; ctx.lineWidth = 1.6; ctx.stroke(); }
    for (const q of lamps) { const x = X(q.x); if (x < -120 || x > W + 120) continue; const y = G - LH + q.y, up = q.st === "up", sw = up ? Math.sin(t * 1.3 + q.x) * 0.03 : q.st === "down" ? 0.14 : 0; if (q.st !== "down") glow(ctx, x, y, 118, "255,196,110", 0.34); ctx.save(); ctx.translate(x, y); ctx.rotate(sw); ctx.strokeStyle = "#2e2620"; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 52, 11, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = "#a98a48"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -2, 52, 11, 0, 0, 7); ctx.stroke(); if (up) { ctx.strokeStyle = "#6a5a44"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-50, -2); ctx.lineTo(0, -34); ctx.lineTo(50, -2); ctx.moveTo(0, -34); ctx.lineTo(0, 9); ctx.stroke(); } for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, cx = Math.cos(a) * 52, cy = Math.sin(a) * 11 - 3; ctx.fillStyle = "#efe4c8"; ctx.fillRect(cx - 2, cy - 11, 4, 11); if (q.st !== "down") { ctx.fillStyle = "#ffcf7a"; ctx.beginPath(); ctx.ellipse(cx, cy - 14, 2, 4 + Math.sin(t * 11 + i), 0, 0, 7); ctx.fill(); } } ctx.restore(); }
    const bx = X(BELL); if (bx > -120 && bx < W + 120) { ctx.strokeStyle = "#4a3826"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx - 44, G); ctx.lineTo(bx - 34, G - 176); ctx.moveTo(bx + 44, G); ctx.lineTo(bx + 34, G - 176); ctx.moveTo(bx - 48, G - 172); ctx.lineTo(bx + 48, G - 172); ctx.stroke(); ctx.save(); ctx.translate(bx, G - 132 + bell.y); ctx.rotate(bell.st === "down" ? 0.3 : Math.sin(t * 12) * 0.16 * bell.swing); ctx.fillStyle = "#a8843c"; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-13, 24, -24, 38); ctx.lineTo(24, 38); ctx.quadraticCurveTo(13, 24, 8, 0); ctx.fill(); ctx.fillStyle = "#d8b45a"; ctx.fillRect(-24, 34, 48, 4); ctx.fillStyle = "#6a4f22"; ctx.beginPath(); ctx.arc(0, 42, 4, 0, 7); ctx.fill(); ctx.restore(); if (bell.st === "rung") for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; ctx.strokeStyle = `rgba(255,224,150,${0.4 * (1 - q)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, G - 112, 26 + q * 90, 0, 7); ctx.stroke(); } }
    const yx = X(YOUNG); if (yx > -100 && yx < W + 100) { const d = clamp(dropped / 0.5, 0, 1); man(ctx, dropped > 0.3 ? BARE : "soldier", yx + (dropped > 0 && dropped < 2 ? Math.sin(t * 40) * 0.8 : 0), G, { face: env.P.x < YOUNG ? -1 : 1, anim: t, pose: dropped > 0.3 ? { fa1: -0.9, fa2: -1.4, ba1: -0.8, ba2: -1.5, lean: -0.1 } : null }); if (d > 0) { ctx.save(); ctx.translate(yx - 26, G - 4); ctx.rotate(0.05); ctx.strokeStyle = "#7a5a3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(38, 0); ctx.stroke(); ctx.restore(); say(ctx, yx, G - 96, dropped < 2.6 ? "别、别射！" : "我就是个看门的……", 1); } }
    if (words && run && run.st !== "dead" && wave === 4 && bell.st === "rung") say(ctx, bx, G - 196, words, 1); T.draw(ctx);
  };
  L.drawOver = (ctx, env) => vignette(ctx, env.W, env.H, 0.4);
  L.hud = (ctx, env) => {
    const P = env.P, n = foes().length, ring = run && run.st !== "dead" && bell.st === "up", s = P.x < GATE && gate < 0.8 ? (n ? "前院里有守卫" : "射断拴着闸门的绳子") : ring ? "别让他敲响那口钟" : P.x < 2470 ? "穿过长廊" : P.x < YOUNG - 200 ? (n ? "他们都过来了" : "往里走") : "去王座厅";
    banner(ctx, env, s, tipT > 0 ? tip : ""); progress(ctx, env, P.x / DOOR, "#ffd27a");
  };
  return L;
}

export const levels = { "palace-in": testable(palaceIn) };
