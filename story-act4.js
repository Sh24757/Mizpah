/* 第四幕「战场」（149—153 年）：营地、高尔德来了、那一夜。上面是剧本，下面是关卡 camp-guard（守到天亮）和 burn-roll（没有人安排）。
   照老哥定的设定写（2026-12-26 对过一遍）：火焰神殿明着送东西，藏着不露面的只有烬伊本人；救归只治伤、不站队；高尔德这时候来帮西蒙。
   伏击是森林神殿布的（弱的凯里比强的新王好对付），有人不留名字把消息递给闲材（是烬伊，剧里不说破），她烧掉暗子名册、来往的信和伏击图，自己走进去；
   西蒙到死都不知道伏击是闲材那边布的，也不知道她当初是来盯自己的。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { man, say, vignette, troop, arrow, restore, sfx, clamp, hash, banner, progress, testable, hudPos, grad, stars, moon, hills, pine, tent, fire, sparks, flag, trunk, mist, glow, ease } from "./story-kit.js?v=1798300878";

export const scenes = [
  { type: "card", title: "第二时代 · 149年 · 边境", lines: ["逃出来的第十年，西蒙身后站了很多人。", "有从工地上跑出来的，有丢了地的，有等不到人回家的。", "这一年，他们不打算再逃了。"] },
  { type: "talk", bg: "camp", cast: [{ id: "ximengAdult", x: 0.3, face: 1 }, { id: "laogong", x: 0.66, face: -1 }, { id: "xiancai", x: 0.1, face: 1, pose: "sit" }], lines: [
    { note: "营地扎在河边。帐篷和旗都是旧的，缝了又缝。" },
    { who: "laogong", text: "又来了三十多个。" },
    { who: "xiancai", mood: "没抬头", text: "三十二个。" },
    { who: "ximengAdult", text: "有会使家伙的吗？" },
    { who: "laogong", text: "有会使锤子的。" },
    { who: "ximengAdult", text: "行。" },
    { who: "xiling", mood: "跑过来", text: "有人送东西来啦！粮食！还有箭！好多箭！", set: { xiling: { x: 0.48, face: -1, from: 1 } } },
    { note: "后面跟着一队推车的人。红袍子，胸口绣着一团火。", set: { huoyan: { x: 0.86, face: -1 }, laogong: { x: 0.64, face: 1 }, xiling: { face: 1 } } },
    { who: "laogong", text: "火焰神殿的？神殿的人，不都是听王上的吗？" },
    { who: "huoyan", text: "我们听主事的。" },
    { who: "ximengAdult", text: "主事的是谁？" },
    { who: "huoyan", text: "没说能说。" },
    { who: "ximengAdult", text: "为什么帮我们？" },
    { who: "huoyan", text: "这个也没说。" },
    { who: "huoyan", text: "只让带一句话：王城的兵，前天往上游挪了。" },
    { note: "他们把车卸空，就走了。", set: { huoyan: null } },
    { who: "laogong", text: "白给的东西最贵。", set: { laogong: { face: -1 }, xiling: { face: -1 } } },
    { who: "ximengAdult", text: "收着。记一笔，以后还。" },
    { who: "xiancai", text: "记在谁头上？" },
    { who: "ximengAdult", text: "先空着。" },
    { note: "天快黑的时候，哨兵又带过来一个人。很高，背着一面长盾，脸上一张旧面具。", set: { gaoerde: { x: 0.88, face: -1 }, laogong: { face: 1 }, xiling: { face: 1 } } },
    { who: "laogong", mood: "攥紧了锤子", text: "王城的看守！" },
    { who: "ximengAdult", mood: "愣住", text: "……高尔德。" },
    { who: "gaoerde", text: "嗯。" },
    { who: "ximengAdult", text: "你怎么来了？" },
    { who: "gaoerde", text: "换岗了。" },
    { who: "ximengAdult", text: "换了十年？" },
    { who: "gaoerde", text: "路远。" },
    { note: "他看了看西蒙，看了看坐着的闲材，又看了看喜灵。" },
    { who: "gaoerde", text: "三只。" },
    { who: "gaoerde", text: "都在。" },
    { who: "xiling", text: "喵！" },
    { note: "老工头盯着那张面具，锤子慢慢放下来了。" },
    { who: "laogong", text: "那天夜里，背我出去的人……是你？" },
    { who: "gaoerde", text: "沉。" },
    { who: "laogong", mood: "笑出声来", text: "我现在更沉！" },
    { who: "xiancai", mood: "站起来", text: "药还在喝？我来煎。", set: { xiancai: { pose: null } } },
    { who: "gaoerde", text: "……" },
    { who: "gaoerde", text: "我自己来。" },
    { who: "xiling", mood: "掰着手指头", text: "一、二、三、四、五！", set: { xiling: { face: -1 } } },
    { who: "xiling", text: "五个人啦！", fx: "sfx:joy:giggle" },
  ] },
  { type: "talk", bg: "camp-night", cast: [{ id: "ximengAdult", x: 0.26, face: 1, pose: "sit" }, { id: "xiancai", x: 0.68, face: -1, pose: "sit" }], lines: [
    { note: "夜里，火边。闲材在写营地的账。" },
    { who: "ximengAdult", text: "今天写了什么？" },
    { who: "xiancai", text: "营地在河边。粮食够吃两个月。四百一十七个人。" },
    { who: "ximengAdult", text: "有这么多？" },
    { who: "xiancai", text: "今天又来了三十二个。得改。" },
    { who: "ximengAdult", text: "高尔德算了吗？" },
    { who: "xiancai", text: "……三十三个。" },
    { note: "她脚边还有一卷，拿绿绳子捆着，没有打开。" },
    { who: "ximengAdult", text: "那卷呢？" },
    { who: "xiancai", text: "家信。" },
    { who: "ximengAdult", text: "写了十年，还没写完？" },
    { who: "xiancai", text: "……家大。" },
    { who: "ximengAdult", text: "他们问你什么？" },
    { who: "xiancai", text: "问这边怎么样。" },
    { who: "ximengAdult", text: "你怎么说？" },
    { who: "xiancai", text: "今日无事。" },
    { note: "西蒙看了看四周：三十三个新来的人，几十车粮食，一个戴面具的大个子。" },
    { who: "ximengAdult", text: "嗯。是没什么事。" },
    { note: "他没有再往下问。" },
    { note: "火里的柴塌了一下。闲材把那卷纸往身后挪了挪。" },
    { who: "ximengAdult", text: "放好。别让火星子溅着。" },
    { who: "xiancai", text: "……嗯。" },
    { who: "gaoerde", mood: "从暗处走过来", text: "有人过河。", set: { gaoerde: { x: 0.9, face: -1 }, ximeng: { pose: null }, xiancai: { pose: null, face: 1 } }, fx: "sfx:rumble:1" },
    { who: "ximengAdult", text: "上游？" },
    { who: "gaoerde", text: "上游。" },
    { who: "ximengAdult", text: "伤员先走。送去河边，白帐篷那儿。", set: { ximeng: { pose: "bow", x: 0.34 } } },
    { who: "gaoerde", text: "前面我挡。", set: { gaoerde: { face: 1, pose: "shield" } } },
    { who: "xiling", text: "我来带路！", set: { xiling: { x: 0.5, face: 1, from: -1 } } },
  ] },
  { type: "level", id: "camp-guard", name: "守到天亮", hero: "ximengAdult", armed: true, hp: 100, atk: 1.7, intro: "喜灵领着担架往河边走。别让他们靠近。", how: "射倒冲过来的士兵，护着担架走到白帐篷。敌人一靠近，担架就会停下来。" },
  { type: "talk", bg: "camp-dawn", cast: [{ id: "ximengAdult", x: 0.28, face: 1 }, { id: "chaolin", x: 0.62, face: -1 }, { id: "jiugui", x: 0.9, face: 1, pose: "crouch" }], lines: [
    { note: "天亮了。白帐篷里进进出出的人，都裹着绣了一道浪的头巾。" },
    { who: "chaolin", name: "？？？", text: "手。" },
    { who: "ximengAdult", text: "没事。" },
    { who: "chaolin", name: "？？？", text: "没问你有没有事。" },
    { note: "西蒙低头，才看见胳膊上有道口子。", set: { ximeng: { pose: "give" }, chaolin: { x: 0.5 } } },
    { who: "chaolin", mood: "一边包扎", text: "潮琳。救归的。" },
    { who: "ximengAdult", text: "你们救了我们十几个人。" },
    { who: "chaolin", text: "二十三个。他们的人，十一个。" },
    { who: "ximengAdult", text: "……他们的人你也救？" },
    { who: "chaolin", text: "躺下了都一样。" },
    { note: "她打好结，看见了那件百衲衣。", set: { ximeng: { pose: null } } },
    { who: "chaolin", text: "补丁比以前多了。" },
    { who: "ximengAdult", text: "你见过它？" },
    { who: "chaolin", text: "见过穿它的人。" },
    { who: "chaolin", text: "救归，是我跟他一起办的。" },
    { note: "西蒙没说话。过了一会儿，他问：" },
    { who: "ximengAdult", text: "留下来吧。这儿缺人。" },
    { who: "chaolin", text: "不留。" },
    { who: "chaolin", mood: "收起绷带", text: "那边也有躺着的。" },
    { who: "ximengAdult", text: "他们会放你回来？" },
    { who: "chaolin", text: "他们也会受伤。", set: { chaolin: { x: 0.62, face: 1 } } },
    { note: "走到帐篷门口，她停了一下。" },
    { who: "chaolin", mood: "没回头", text: "下回别拿这只胳膊挡。你还要拉弓。" },
  ] },
  { type: "card", title: "153年", lines: ["仗打了四年，凯里的人一退再退。", "森林神殿的人坐不住了。", "旧的王越弱，越好说话。新的王是什么脾气，他们还不知道。"] },
  { type: "talk", bg: "tent", cast: [{ id: "xiancai", x: 0.66, face: -1, pose: "sit" }], lines: [
    { note: "夜里。闲材从外面回来，桌上多了一个布包。" },
    { note: "没有名字，也没有印。布角上有一点烧过的痕迹。" },
    { note: "里面是一张图，一张条子。" },
    { note: "图上画的是明天那条林子里的路。哪棵树后面站着谁，几时动手，都标好了。" },
    { note: "那些记号她认得。只有家里的人才这么画。" },
    { note: "条子上写着一行字：「他们没打算告诉你。」" },
    { note: "闲材坐了很久。" },
    { who: "ximengAdult", text: "还没睡？", set: { ximengAdult: { x: 0.24, face: 1 } } },
    { who: "xiancai", mood: "把图压到纸底下", text: "在写。" },
    { who: "ximengAdult", text: "明天我走一趟林子，去接一批人。后天回来。" },
    { who: "xiancai", text: "……不去行吗？" },
    { who: "ximengAdult", text: "说好了的。他们等了半个月了。" },
    { who: "xiancai", text: "让高尔德去。" },
    { who: "ximengAdult", text: "他们不认得高尔德。" },
    { who: "ximengAdult", mood: "扯了扯身上的百衲衣", text: "只认得这个。" },
    { who: "xiancai", text: "只认衣服？" },
    { who: "ximengAdult", text: "嗯。远远看见，就知道是我。" },
    { note: "闲材的笔停在纸上，洇开了一小块墨。" },
    { who: "ximengAdult", text: "你脸色不好。" },
    { who: "xiancai", text: "灯暗。" },
    { note: "西蒙靠着粮袋坐下来。", set: { ximeng: { pose: "sit" } } },
    { who: "ximengAdult", text: "你还欠我一句话。" },
    { who: "xiancai", text: "什么话？" },
    { who: "ximengAdult", text: "屋顶上，你说想好了告诉我。" },
    { who: "xiancai", text: "……快了。" },
    { who: "ximengAdult", mood: "闭上眼睛", text: "十五年了。", set: { ximeng: { eyes: 0 } } },
    { who: "xiancai", text: "快了。" },
    { note: "西蒙睡着了。百衲衣从他肩上滑到地上。", set: { ximeng: { as: "ximengBare", eyes: 0, pose: "sit" } } },
    { note: "闲材把它捡起来，抖了抖土。没有盖回去。", set: { xiancai: { as: "xiancaiRobe", pose: null, x: 0.57 } } },
    { who: "xiling", mood: "探进头来", text: "你要穿呀？", set: { xiling: { x: 0.83, face: -1 }, xiancai: { face: 1 } } },
    { who: "xiancaiRobe", text: "借一下。" },
    { who: "xiling", text: "你穿不好看。" },
    { who: "xiancaiRobe", text: "嗯。" },
    { who: "xiling", text: "你去哪儿？" },
    { who: "xiancaiRobe", text: "林子里。" },
    { who: "xiling", text: "谁让你去的呀？" },
    { note: "闲材把带子系好。她想了一会儿。" },
    { who: "xiancaiRobe", text: "没有人。" },
    { who: "xiling", text: "我也去！" },
    { who: "xiancaiRobe", text: "你看着他。别让他醒太早。" },
    { note: "她从怀里摸出一卷纸，塞到喜灵手里。" },
    { who: "xiancaiRobe", text: "这个，等他有空了给他。" },
    { who: "xiling", mood: "翻来覆去地看", text: "里面什么也没有呀。" },
    { who: "xiancaiRobe", text: "嗯。" },
    { who: "xiling", text: "好呀！那你早点回来！" },
    { who: "xiancaiRobe", text: "……嗯。" },
  ] },
  { type: "level", id: "burn-roll", name: "没有人安排", hero: "xiancaiRobe", speed: 185, intro: "名册、信、图，都在她背上那一捆里。天亮以前，得全部烧掉。", how: "走到火堆边站一会儿，把纸烧掉。三堆都烧完，往林子里走。" },
  { type: "talk", bg: "forest", fx: "+torches", cast: [{ id: "senlin", x: 0.24, face: 1 }, { id: "senlin2", x: 0.76, face: -1 }], lines: [
    { note: "火把围了上来。" },
    { who: "senlin", text: "是他。这件衣服，错不了。" },
    { who: "senlin2", name: "领头的", text: "看清楚脸了？" },
    { who: "senlin", text: "……脸朝下。" },
    { who: "senlin", text: "满天下就这一件。除了他，谁还穿这个。" },
    { who: "senlin2", name: "领头的", text: "也是。" },
    { who: "senlin2", name: "领头的", text: "把王城的箭留下。咱们没来过。" },
    { who: "senlin", text: "闲材那边，要不要捎个信？" },
    { who: "senlin2", name: "领头的", text: "不用。" },
    { who: "senlin2", name: "领头的", text: "下个月的信里，她自己会写的。", set: { senlin2: { face: 1 } } },
    { note: "火把走远了。没有人多看一眼。", set: { senlin: null, senlin2: null }, fx: "-torches" },
  ] },
  { type: "talk", bg: "camp-dawn", cast: [{ id: "ximengBare", x: 0.28, face: 1 }, { id: "xiling", x: 0.56, face: -1 }], lines: [
    { who: "ximengBare", text: "我衣服呢？" },
    { who: "xiling", text: "闲材借走啦。" },
    { who: "ximengBare", text: "借去干什么？" },
    { who: "xiling", text: "去林子里呀。她让我看着你，别让你醒太早。" },
    { who: "ximengBare", text: "……什么时辰了？" },
    { who: "xiling", text: "天都亮啦。" },
    { note: "桌上一张纸也没有。火堆里的灰，比平时高出一大截。" },
    { note: "西蒙往外跑。跑到营地门口，站住了。", set: { ximeng: { x: 0.48 }, xiling: { x: 0.22, face: 1 } } },
    { note: "一个裹白头巾的人正往这边走，手里捧着一件叠好的衣服。", set: { jiugui: { x: 0.76, face: -1, pose: "give" } } },
    { who: "jiugui", text: "林子边上捡到的。洗过了。" },
    { who: "ximengBare", text: "人呢？" },
    { who: "jiugui", text: "埋在那儿了。" },
    { who: "ximengBare", text: "……谁干的？" },
    { who: "jiugui", text: "不知道。箭是王城的。" },
    { note: "西蒙站着，没有伸手。" },
    { who: "xiling", text: "她什么时候回来呀？" },
    { note: "没有人回答。" },
    { who: "xiling", mood: "还笑着", text: "她说好了早点回来的。" },
    { note: "衣服里夹着一张纸条，是从旧卷子上撕下来的。字歪歪扭扭，像是摸着黑写的。" },
    { note: "「他是去请愿的。」" },
    { note: "底下添了三个字，墨还新。" },
    { note: "「想好了。」", set: { ximeng: { pose: "kneel" } } },
  ] },
  { type: "talk", bg: "tent", cast: [{ id: "ximengBare", x: 0.44, face: 1, pose: "sew" }], lines: [
    { note: "衣服上有七个窟窿。" },
    { who: "laogong", text: "我叫人来缝吧。", set: { laogong: { x: 0.8, face: -1 } } },
    { who: "ximengBare", text: "不用。" },
    { note: "针扎了手。他没停。" },
    { who: "laogong", text: "……你这针脚。" },
    { who: "ximengBare", text: "嗯。针线活一直不太行。" },
    { note: "老工头站了一会儿，出去了。", set: { laogong: null } },
    { who: "xiling", text: "我给你笑一个吧？", set: { xiling: { x: 0.7, face: -1 } } },
    { who: "ximengBare", text: "今天别笑了。" },
    { who: "xiling", text: "那我干什么呀？" },
    { who: "ximengBare", text: "……坐着就行。" },
    { note: "喜灵坐下来。一整夜没说一句话，脸上还是笑着的。", set: { xiling: { pose: "sit" } } },
    { note: "帐篷门口，高尔德背对着他们，站了一夜。", set: { gaoerde: { x: 0.92, face: 1 } } },
    { note: "快天亮的时候，西蒙咬断了线。" },
  ] },
  { type: "card", lines: ["她把所有的纸都烧掉了。", "林子里等着的是谁，那张图是谁送来的，", "西蒙一直到死，都不知道。", "仗又打了五年。"] },
];

/* ================= 关卡一：守到天亮 =================
   喜灵领着担架从左往右走，敌人一靠近担架就停。敌兵谁近打谁（担架或者西蒙）；担架挨满 10 下、西蒙倒下都算输；没人来的时候两边都会慢慢缓过来。
   三座木台可以跳上去射。天色跟着担架一点点亮。 */
function campGuard(mem) {
  const L = { length: 3300, startX: 360, deathText: "没守住" }, GOAL = 2980, FULL = 10;
  L.plats = [{ x: 760, w: 150, h: 98 }, { x: 1540, w: 150, h: 98 }, { x: 2300, w: 150, h: 98 }];
  /* 担架走到 at，出来一拨。R = 从右边来，L = 从左边来；数字 = 晚几步 */
  const WAVES = [
    { at: 330, say: "这边这边！", add: [["spear", "R", 0], ["spear", "R", 90]] },
    { at: 640, add: [["spear", "L", 0], ["spear", "R", 40]] },
    { at: 980, tip: "弓手瞄准的时候有一条红线：跳起来，或者先射他", add: [["bow", "R", 0], ["spear", "R", 60]] },
    { at: 1330, add: [["bow", "R", 0], ["bow", "R", 80], ["spear", "L", 0]] },
    { at: 1700, tip: "盾牌正面射不动：等他出手，或者跳到他背后", say: "还有一半！", add: [["shield", "R", 0]] },
    { at: 2040, add: [["spear", "L", 0], ["spear", "L", 80], ["bow", "R", 0]] },
    { at: 2380, say: "看见白帐篷啦！", add: [["shield", "R", 0], ["spear", "R", 110], ["bow", "R", 60]] },
    { at: 2700, add: [["spear", "L", 0], ["spear", "R", 60]] },
  ];
  let st, wi, T, tip, tipT, words, wordT;
  L.init = (env) => {
    const cp = mem.cp || null; st = { x: cp ? cp.x : 240, hp: FULL, inv: 0, stop: false, rig: [{}, {}, {}, {}] }; wi = cp ? cp.wi : 0; tip = ""; tipT = 0; words = ""; wordT = 0;
    if (cp) { env.P.x = cp.x + 90; env.S.cam = clamp(env.P.x - env.W / 2, 0, L.length - env.W); }
    T = troop(env, { dmg: 7, goal: (f) => (Math.abs(st.x - f.x) + 50 < Math.abs(env.P.x - f.x) ? st.x : null), hitGoal: () => { if (st.inv > 0) return; st.inv = 1.1; st.hp--; env.shake(5); env.burst(st.x, env.GROUND - 40, "#e8dcc0", 8, 160); sfx.block(); } });
  };
  L.update = (dt, env) => {
    if (env.S.lvDone) return; const near = T.list.some((f) => f.st !== "dead" && Math.abs(f.x - st.x) < 92); st.stop = near; st.inv -= dt; tipT -= dt; if (!near) st.hp = Math.min(FULL, st.hp + dt * 0.45); if (!T.left()) env.P.hp = Math.min(env.P.max, env.P.hp + dt * 9); /* 没人来的时候都缓口气 */ wordT -= dt; if (!near) st.x += 66 * dt; T.tick(dt);
    while (wi < WAVES.length && st.x >= WAVES[wi].at) { const w = WAVES[wi++]; if (w.tip) { tip = w.tip; tipT = 9; } if (w.say) { words = w.say; wordT = 3.5; } for (const [k, side, late] of w.add) T.add(k, side === "R" ? Math.min(L.length - 30, Math.max(env.cam + env.W, st.x + 260) + 40 + late) : Math.max(24, Math.min(env.cam, st.x - 260) - 40 - late)); if (wi === 4 || wi === 6) { if (!mem.cp || mem.cp.x < st.x) { mem.cp = { x: st.x, wi: wi - 1 }; env.text(env.P.x, env.P.y - 100, "记下位置", "#bcd0ff"); } } }
    if (st.hp <= 0) { env.fail("担架没送到"); return; } if (st.x >= GOAL) env.win();
  };
  L.points = [{ name: "起点", x: 240, w: 0 }, { name: "弓手", x: 960, w: 2 }, { name: "盾兵", x: 1680, w: 4 }, { name: "快到了", x: 2360, w: 6 }, { name: "白帐篷", x: 2900, w: 8 }];
  L.jump = (pt) => { st.x = pt.x; wi = pt.w; T.list.length = 0; const e = L._env; for (const f of e.S.foes) f.st = "dead"; e.P.x = pt.x + 90; };
  L.debug = () => ({ st, wi, T, GOAL, WAVES });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, t = env.S.time, k = clamp((st.x - 240) / (GOAL - 240), 0, 1), mix = (a, b) => { const q = (i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k); return `rgb(${q(1)},${q(3)},${q(5)})`; };
    ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, H - G, [[0, mix("#0a0e20", "#4a5272")], [0.6, mix("#1a2242", "#94849a")], [1, mix("#3a2c44", "#e0b494")]]); if (k < 0.75) stars(ctx, W, G, t, 60, 0.8 * (1 - k / 0.75)); moon(ctx, W * 0.82 - cam * 0.02, -G * 0.72 + k * 60, 12);
    ctx.save(); ctx.translate(-cam * 0.1, 0); hills(ctx, W + L.length * 0.1, -44, 46, mix("#1a2038", "#6e6a80"), 2); ctx.restore(); /* 上游在着火 */
    glow(ctx, W * 0.1 - cam * 0.12 + 40, -40, 210, "255,120,60", (0.34 + 0.05 * Math.sin(t * 5)) * (1 - k * 0.6));
    ctx.save(); ctx.translate(-cam * 0.28, 0); hills(ctx, W + L.length * 0.28, -18, 34, mix("#141a2e", "#56546a"), 5); for (let i = 0; i < 26; i++) pine(ctx, i * 74 + hash(i) * 40, 60 + hash(i + 9) * 44, mix("#101526", "#444660")); ctx.restore();
    ctx.save(); ctx.translate(-cam * 0.6, 0); for (let i = 0; i < 9; i++) { const x = 90 + i * 250 + hash(i) * 60; tent(ctx, x, 96 + hash(i + 3) * 24, 62 + hash(i + 5) * 16, mix("#4a4650", "#9a917e"), mix("#2a2630", "#5c5448"), hash(i) > 0.5 && k < 0.7); if (i % 3 === 1) flag(ctx, x + 90, 0, 84, "#4c7a4a", t, 1, "#e8d9a8"); } ctx.restore();
    ctx.fillStyle = mix("#1c2030", "#6f6a68"); ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = mix("#3a4058", "#8f8880"); ctx.fillRect(0, 0, W, 2); ctx.fillStyle = "rgba(0,0,0,0.12)"; for (let i = -1; i < W / 70 + 1; i++) ctx.fillRect(i * 70 - (cam % 70), 9 + ((i + Math.floor(cam / 70)) & 1) * 11, 34, 2); ctx.restore();
    for (const x0 of [520, 1180, 1960, 2620]) { const x = x0 - cam; if (x > -120 && x < W + 120) { ctx.save(); ctx.translate(0, G); fire(ctx, x, 0, 1.25, t, 1 - k * 0.5); sparks(ctx, x, -10, t, 7, 20, 70); ctx.restore(); } }
    const bx = GOAL + 40 - cam; if (bx < W + 260) { ctx.save(); ctx.translate(0, G); for (const [d, w, h] of [[150, 170, 104], [20, 150, 92]]) tent(ctx, bx + d, w, h, "#e6e3da", "#b8b4a8", true); for (let i = 0; i < 2; i++) { const x = bx + 20 + i * 130; ctx.strokeStyle = "#5f8a86"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x - 12, -46); ctx.quadraticCurveTo(x - 6, -54, x, -46); ctx.quadraticCurveTo(x + 6, -38, x + 12, -46); ctx.stroke(); } man(ctx, "jiugui", bx - 50, 0, { face: -1, anim: t }); ctx.restore(); }
  };
  L.drawPlat = (ctx, pl, x, y, env) => { /* 木台 */ const G = env.GROUND; ctx.strokeStyle = "#3e2e20"; ctx.lineWidth = 6; for (const a of [x + 12, x + pl.w - 12]) { ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(a, G); ctx.stroke(); } ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 12, y + 14); ctx.lineTo(x + pl.w - 12, G - 10); ctx.moveTo(x + pl.w - 12, y + 14); ctx.lineTo(x + 12, G - 10); ctx.stroke(); ctx.fillStyle = "#5e4630"; ctx.fillRect(x - 4, y, pl.w + 8, 10); ctx.fillStyle = "#7d6040"; ctx.fillRect(x - 4, y, pl.w + 8, 3); return true; };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam } = env, t = env.S.time, x = st.x - cam, walk = !st.stop, bob = walk ? Math.sin(t * 9) * 1.2 : 0; /* 担架 */
    const q = { st: walk ? "run" : "idle", vx: walk ? 66 : 0, face: 1 }; man(ctx, "workerA", x - 52, G, { ...q, anim: t, rig: st.rig[0], pose: walk ? null : "crouch" });
    ctx.save(); ctx.translate(0, bob); ctx.strokeStyle = "#6b4a2c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 56, G - (walk ? 34 : 24)); ctx.lineTo(x + 56, G - (walk ? 34 : 24)); ctx.stroke(); ctx.restore(); ctx.save(); ctx.translate(x + 4, G - (walk ? 34 : 24) + bob); man(ctx, "workerB", 0, 0, { face: 1, anim: 1, rig: st.rig[1], pose: "lie", eyes: 0, k: 0.92 }); ctx.fillStyle = "#cfc6ae"; ctx.beginPath(); ctx.moveTo(-34, -1); ctx.quadraticCurveTo(-20, -17, 6, -15); ctx.lineTo(10, -1); ctx.fill(); ctx.restore();
    man(ctx, "workerB", x + 54, G, { ...q, anim: t + 0.4, rig: st.rig[2], pose: walk ? null : "crouch" }); man(ctx, "xiling", x + 104, G - (walk ? Math.abs(Math.sin(t * 6)) * 5 : 0), { ...q, face: walk ? 1 : -1, anim: t + 1, rig: st.rig[3] });
    const bw = 74; ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x - bw / 2, G - 92, bw, 5); ctx.fillStyle = st.inv > 0 ? "#fff" : st.hp <= 3 ? "#ff7a6a" : "#bfe8d8"; ctx.fillRect(x - bw / 2, G - 92, bw * Math.max(0, st.hp) / FULL, 5); if (wordT > 0) say(ctx, x + 104, G - 84, words, Math.min(1, wordT)); else if (st.stop) say(ctx, x + 104, G - 84, "他们过来啦！", 0.95); T.draw(ctx);
  };
  L.drawOver = (ctx, env) => vignette(ctx, env.W, env.H, 0.34 * (1 - clamp((st.x - 240) / (GOAL - 240), 0, 1)));
  L.hud = (ctx, env) => { banner(ctx, env, "护着担架，走到河边的白帐篷", tipT > 0 ? tip : st.stop ? "敌人太近，担架停下来了：先把他们射退" : "木台可以跳上去射"); progress(ctx, env, (st.x - 240) / (GOAL - 240), "#bfe8d8"); };
  return L;
}

/* ================= 关卡二：没有人安排 =================
   闲材披着百衲衣，把三样东西烧掉（暗子名册、家里的信、伏击的图），再走进林子。林子里每走一段就有一支箭，躲不开，也不会输：走得越来越慢，画面越来越白。 */
function burnRoll() {
  const L = { length: 3700, startX: 130, unarmed: true, noHp: true }, END = 3270, WOOD = 1950;
  const FIRES = [
    { x: 560, name: "名册", say: "名册", sub: "营地里还有谁，是家里派来的。", up: ["喂马的", "补帐篷的", "磨箭头的", "伙房的第三个", "会认字的那个", "闲材"] },
    { x: 980, name: "家里的信", say: "信", sub: "十七年，一封没丢。", up: ["跟着他。", "写细一点。", "他信你吗？", "怎么又是今日无事？", "别忘了你是谁家的人。", "跟着他。"] },
    { x: 1400, name: "图", say: "那张图", sub: "明天那条路上，谁站在哪棵树后面。", up: ["林子里，第三道弯", "一共十一个人", "天不亮动手", "认衣服，别认脸", "留下王城的箭", "不用告诉闲材"] },
  ];
  /* 走到 x，来一支箭 */
  const HITS = [[2230, "家信写那么长？"], [2400, "树没长高。是墙塌了一块。"], [2560, "没问你安排。问你想干什么。"], [2710, "没人问过我这个。"], [2850, "我问了。"], [2970, "跟我们一起走。"], [3080, "那你早点回来！"]], SPEED = [185, 160, 134, 108, 86, 68, 54, 44];
  let burn, ups, hit, flash, word, wordT, streak, white, base, wind;
  const allBurnt = () => burn.every((b) => b >= 1);
  L.init = () => { burn = [0, 0, 0]; ups = []; hit = 0; flash = 0; word = ""; wordT = 0; streak = []; white = 0; wind = 0; base = L.hero && L.hero.stats ? L.hero.stats.jump : 540; if (L.hero) L.hero.stats.speed = SPEED[0]; };
  L.update = (dt, env) => {
    const P = env.P, G = env.GROUND, st = L.hero && L.hero.stats; wind += dt; flash = Math.max(0, flash - dt * 1.6); wordT -= dt; for (const u of ups) { u.t += dt; } ups = ups.filter((u) => u.t < 4); for (const s of streak) s.t += dt; streak = streak.filter((s) => s.t < 0.5);
    if (env.S.lvDone) return;
    FIRES.forEach((f, i) => { if (burn[i] >= 1 || !P.ground || Math.abs(P.x - f.x) > 52) return; const was = Math.floor(burn[i] * f.up.length); burn[i] = Math.min(1, burn[i] + dt / 3.4); const now = Math.min(f.up.length, Math.floor(burn[i] * f.up.length + 0.001)); if (now > was) { ups.push({ x: f.x + (was % 2 ? 26 : -26), y: G - 46, t: 0, s: f.up[was] }); env.burst(f.x, G - 30, "#ffb36b", 8, 120, -60); } if (burn[i] >= 1) sfx.count(); });
    if (!allBurnt() && P.x > WOOD - 210) { P.x = WOOD - 210; } /* 纸没烧完，不能走 */
    if (hit < HITS.length && P.x >= HITS[hit][0]) { word = HITS[hit][1]; wordT = 3.4; const side = hit % 2 ? -1 : 1; streak.push({ x: P.x, y: P.y - 44, side, t: 0 }); hit++; flash = 1; sfx.hit(false); env.shake(4); env.burst(P.x, P.y - 44, ["#7f9f5a", "#c9703a", "#6f8fb0", "#d8b45a"][hit % 4], 10, 130, 120); if (st) { st.speed = SPEED[hit]; st.jump = hit >= 2 ? 0 : base * 0.6; } }
    white = clamp((P.x - HITS[4][0]) / (END - HITS[4][0]), 0, 1); if (hit > 2 && P.st === "dodge") P.vx = clamp(P.vx, -SPEED[hit], SPEED[hit]);
    if (P.x >= END) { if (st) st.jump = base; env.win(); }
  };
  L.points = [{ name: "起点", x: 130 }, ...FIRES.map((f, i) => ({ name: f.name, x: f.x - 70, b: i })), { name: "林子口", x: WOOD, b: 3 }, { name: "林子深处", x: 2820, b: 3 }];
  L.jump = (pt) => { for (let i = 0; i < 3; i++) burn[i] = i < (pt.b || 0) ? 1 : 0; const e = L._env; e.P.x = pt.x; e.P.vx = 0; hit = HITS.filter((h) => h[0] < pt.x).length; if (L.hero) L.hero.stats.speed = SPEED[hit]; };
  L.debug = () => ({ burn, FIRES, hit, END, WOOD });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, t = env.S.time, k = clamp((cam + W / 2 - WOOD) / 500, 0, 1);
    ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, H - G, [[0, "#070a18"], [0.62, "#121a34"], [1, "#222846"]]); stars(ctx, W, G, t, 80, 0.8 * (1 - k * 0.8)); if (k < 1) { ctx.globalAlpha = 1 - k; moon(ctx, W * 0.76, -G * 0.74, 12); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(-cam * 0.12, 0); hills(ctx, W + L.length * 0.12, -40, 44, "#161c34", 4); ctx.restore(); ctx.save(); ctx.translate(-cam * 0.3, 0); for (let i = 0; i < 40; i++) pine(ctx, i * 46 + hash(i) * 30 + 200, 74 + hash(i + 3) * 60, "#0f1428"); ctx.restore();
    ctx.save(); ctx.translate(-cam * 0.7, 0); for (let i = 0; i < 6; i++) tent(ctx, 60 + i * 200 + hash(i + 2) * 40, 100, 66, "#3e3b46", "#26232c", i === 1); ctx.restore();
    ctx.fillStyle = "#141828"; ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = "#2c3350"; ctx.fillRect(0, 0, W, 2);
    for (let i = 0; i < 26; i++) { const x = WOOD + 40 + i * 78 + hash(i) * 40 - cam; if (x > -60 && x < W + 60) trunk(ctx, x, 20 + hash(i + 5) * 14, -G - 10, i % 3 ? "#0c1020" : "#111628", i); }
    if (k > 0) for (let i = 0; i < 7; i++) { /* 林子深处的火把：远远地跟着 */ const x = ((hash(i + 3) * W * 1.4 - cam * 0.45) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2; glow(ctx, x, -42 - hash(i) * 24, 26, "255,150,70", 0.34 * k * (0.8 + 0.2 * Math.sin(t * 7 + i))); ctx.fillStyle = `rgba(255,196,120,${0.8 * k})`; ctx.fillRect(x - 1.4, -44 - hash(i) * 24, 2.8, 4); }
    ctx.restore();
    FIRES.forEach((f, i) => { const x = f.x - cam; if (x < -200 || x > W + 200) return; ctx.save(); ctx.translate(0, G); fire(ctx, x, 0, 1.2 + (burn[i] > 0 && burn[i] < 1 ? 0.5 : 0), t, 1); sparks(ctx, x, -14, t, burn[i] > 0 && burn[i] < 1 ? 22 : 6, 30, 130); if (burn[i] >= 1) { ctx.fillStyle = "#3a3436"; ctx.beginPath(); ctx.ellipse(x, 1, 26, 7, 0, Math.PI, 0); ctx.fill(); } ctx.restore();
      if (burn[i] < 1) { ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, G - 62, 11, 0, 7); ctx.stroke(); ctx.strokeStyle = "#ffcf8a"; ctx.beginPath(); ctx.arc(x, G - 62, 11, -Math.PI / 2, -Math.PI / 2 + burn[i] * Math.PI * 2); ctx.stroke(); ctx.font = "12px 'Songti SC',serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f3e6c8"; ctx.fillText(f.name, x, G - 82); } });
    const xx = 1700 - cam; if (xx > -80 && xx < W + 80) { ctx.fillStyle = "#4a3826"; ctx.fillRect(xx - 20, G - 34, 40, 34); ctx.strokeStyle = "#6a5236"; ctx.lineWidth = 3; ctx.strokeRect(xx - 18, G - 32, 36, 30); man(ctx, "xiling", xx, G - 34, { face: env.P.x < 1700 ? -1 : 1, anim: t, pose: Math.abs(env.P.x - 1700) < 240 ? { fa1: -0.9 + 0.3 * Math.sin(t * 9), fa2: -1.2 + 0.4 * Math.sin(t * 9) } : null }); if (Math.abs(env.P.x - 1720) < 260) say(ctx, xx, G - 122, env.P.x < 1700 ? "你穿不好看！" : "早点回来——！", 1); }
  };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W } = env, t = env.S.time, P = env.P; for (const u of ups) { ctx.globalAlpha = clamp(Math.min(u.t * 3, (4 - u.t) / 1.6), 0, 1); ctx.font = "14px 'Songti SC','Noto Serif SC',serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffd49a"; ctx.fillText(u.s, u.x - cam + Math.sin(u.t * 2 + u.x) * 7, u.y - u.t * 46); ctx.globalAlpha = 1; }
    for (let i = 0; i < hit; i++) { /* 衣服上的窟窿：漏出光来 */ const a = hash(i + 2) * 12 - 8, b = 28 + hash(i + 9) * 24; glow(ctx, P.x - cam + a * P.face, P.y - b, 9, "255,240,200", 0.8); ctx.fillStyle = "#fff6dc"; ctx.beginPath(); ctx.arc(P.x - cam + a * P.face, P.y - b, 1.7, 0, 7); ctx.fill(); }
    for (const s of streak) { const q = ease(s.t / 0.16), x = s.x - cam + s.side * (1 - q) * 260, y = s.y - (1 - q) * 60; ctx.globalAlpha = clamp(1 - (s.t - 0.16) / 0.34, 0, 1); arrow(ctx, x, y, s.side > 0 ? Math.PI - 0.22 : 0.22, "#fff1cc", 26); ctx.globalAlpha = 1; }
    for (let i = 0; i < 10; i++) { const x = WOOD + 120 + i * 210 + hash(i + 40) * 70 - cam * 1.25 + WOOD * 0.25; if (x > -80 && x < W + 80) { ctx.save(); ctx.translate(0, G); trunk(ctx, x, 46, -G - 10, "#05070f", i + 60); ctx.restore(); } }
    if (cam + W > WOOD) { ctx.save(); ctx.translate(0, G); mist(ctx, W, -8, 30, t, "150,166,210", 0.12 * clamp((cam + W - WOOD) / 400, 0, 1)); ctx.restore(); }
  };
  L.drawOver = (ctx, env) => {
    const { W, H, GROUND: G } = env, P = env.P; vignette(ctx, W, H, 0.5);
    if (white > 0) { const x = P.x - env.cam, r = (1 - ease(white)) * Math.max(W, H) + 10, g = ctx.createRadialGradient(x, P.y - 40, r * 0.25, x, P.y - 40, r); g.addColorStop(0, `rgba(255,252,244,${ease(clamp((white - 0.55) / 0.45, 0, 1))})`); g.addColorStop(1, `rgba(255,252,244,${ease(clamp(white * 1.5, 0, 1))})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (flash > 0) { ctx.fillStyle = `rgba(255,250,236,${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
    if (wordT > 0) { const q = clamp(Math.min((3.4 - wordT) * 3, wordT), 0, 1); ctx.font = "20px 'Songti SC','Noto Serif SC',serif"; ctx.textAlign = "center"; ctx.fillStyle = white > 0.3 ? `rgba(70,54,40,${q})` : `rgba(255,244,214,${q})`; ctx.fillText(word, W / 2, Math.max(110, G - 190)); }
  };
  L.hud = (ctx, env) => { const i = FIRES.findIndex((f, n) => burn[n] < 1), P = env.P; if (hit > 0) return; const f = i >= 0 ? FIRES[i] : null, near = f && Math.abs(P.x - f.x) < 52; banner(ctx, env, f ? (near ? `烧掉${f.say}` : `把${f.say}带到火边`) : P.x < WOOD ? "都烧完了。林子在前面" : "往前走", f ? (near ? f.sub : "站在火堆边上，等它烧完") : ""); progress(ctx, env, (burn[0] + burn[1] + burn[2]) / 3, "#ffb36b"); };
  return L;
}

export const levels = { "camp-guard": testable(campGuard), "burn-roll": testable(burnRoll) };
