/* 剧情模式的数据：人物、章节、目录，还有前两幕的场景（关卡在 story-levels.js）。第三幕以后每一幕一个文件：story-act3.js ~ story-act9.js（9 是尾声），台词和关卡都在里面。
   格式说明见 开发说明.md 的「剧情模式」一节。每个对象、每一行后面都要有逗号，少一个整个网站会白屏。 */

/* 出场人物：对话场景里用代码画的小人。
   name 是对话框里显示的名字；fig = 长什么样（story-looks.js 里登记的名字，或者角色本来的 id）；scale 画多大；colors 衣服、头发的颜色；
   unarmed = 不拿武器；crown = 戴王冠；prop: "none" = 手里不拿东西（枪、拐杖、灯……）；same = 和谁是同一个人（换了身打扮，换站位时会接着走，不会重新出场）。 */
const C = (cloak, cloakDark, skin, hair, glow = "#ffd27a", blade = "#e8dcc0") => ({ cloak, cloakDark, skin, hair, blade, glow });
export const CAST = {
  /* 西蒙的一辈子 */
  ximeng: { name: "西蒙", fig: "st-kid", scale: 0.82, unarmed: true, colors: C("#8a7a5c", "#5e523e", "#e9cfa9", "#5c4230", "#a8e07a") },
  ximengRobe: { name: "西蒙", fig: "st-kid-robe", same: "ximeng", scale: 0.82, unarmed: true, colors: C("#8a7a5c", "#54493a", "#e9cfa9", "#5c4230", "#a8e07a") },
  ximengTeen: { name: "西蒙", fig: "st-teen", same: "ximeng", scale: 0.91, unarmed: true, colors: C("#6f6a58", "#4a4438", "#e6cba4", "#5c4230", "#a8e07a") },
  ximengAdult: { name: "西蒙", fig: "st-ximeng", same: "ximeng", id: "ximeng", weapon: "bow", unarmed: true, colors: C("#3d5a3a", "#273b26", "#e9cfa9", "#543c2b", "#a8e07a") },
  ximengBare: { name: "西蒙", fig: "ximeng", same: "ximeng", id: "ximeng", weapon: "bow", unarmed: true, colors: C("#3d5a3a", "#273b26", "#e9cfa9", "#543c2b", "#a8e07a") }, /* 没穿百衲衣的时候 */
  ximengKing: { name: "西蒙", fig: "st-emperor", same: "ximeng", unarmed: true, colors: C("#3a5a40", "#22382a", "#e4c8a2", "#5c493a", "#a8e07a") },
  ximengEmperor: { name: "西蒙", fig: "st-emperor", same: "ximeng", crown: true, unarmed: true, colors: C("#3a5a40", "#22382a", "#e2c49e", "#7d7468", "#a8e07a") },
  ximengOld: { name: "西蒙", fig: "st-old", same: "ximeng", scale: 0.97, crown: true, unarmed: true, colors: C("#3a5240", "#24362b", "#dfc19c", "#d9d4c8", "#a8e07a") },
  ximengLast: { name: "西蒙", fig: "st-old", same: "ximeng", scale: 0.95, unarmed: true, colors: C("#4a5a48", "#2e3a2e", "#dfc19c", "#ece8de", "#a8e07a") },

  pulis: { name: "普利斯", fig: "pulis", unarmed: true, colors: C("#77684f", "#54493a", "#efd8b8", "#5a4632", "#f3d27a") },
  pulisPlain: { name: "普利斯", fig: "st-pulis-plain", same: "pulis", unarmed: true, colors: C("#d8cfb6", "#a89c7c", "#efd8b8", "#5a4632", "#f3d27a") },
  xigong: { name: "西工", fig: "st-xigong", unarmed: true, scale: 1.03, colors: C("#7d6a50", "#46392b", "#d9b88f", "#3a2c22") },
  workerA: { name: "工人甲", fig: "st-worker-a", unarmed: true, colors: C("#6a7466", "#3e3c32", "#d6b48c", "#2a2420") },
  workerB: { name: "工人乙", fig: "st-worker-b", unarmed: true, scale: 1.02, colors: C("#8a7568", "#473c35", "#e0c29c", "#1e1a18") },
  overseer: { name: "监工", fig: "st-overseer", unarmed: true, scale: 1.04, colors: C("#7d3f38", "#472824", "#e2c6a0", "#1e1814") },
  laogong: { name: "老工头", fig: "st-laogong", unarmed: true, colors: C("#75664e", "#40382e", "#d2b08a", "#a39c8e") },
  laogongOld: { name: "老工头", fig: "st-laogong", same: "laogong", unarmed: true, scale: 0.97, colors: C("#6f6450", "#40382e", "#cfae8a", "#e0dccf") },
  minister: { name: "老工头", fig: "st-minister", same: "laogong", unarmed: true, scale: 0.97, colors: C("#5f6a52", "#3e4636", "#cfae8a", "#e0dccf") },
  mask: { name: "面具工人", fig: "st-mask", unarmed: true, scale: 1.1, colors: C("#5a564d", "#35332e", "#d6b48c", "#8a7a62") },
  herald: { name: "传令官", fig: "st-herald", unarmed: true, colors: C("#7a3c34", "#552822", "#e2c6a0", "#1e1814") },

  /* 兵：凯里的、西蒙这边的、沙漠金国的 */
  soldier: { name: "士兵", fig: "st-soldier", unarmed: true, colors: C("#4a4f63", "#30344a", "#e2c6a0", "#1e1814") },
  soldierWest: { name: "士兵", fig: "st-soldier-west", unarmed: true, colors: C("#5a5a48", "#3a3e30", "#dfc09a", "#2a2018") },
  soldierGold2: { name: "金国士兵", fig: "st-soldier-gold", unarmed: true, prop: "none", scale: 0.96, colors: C("#7d6450", "#5a4636", "#b98a60", "#2a1c14") },
  soldierGold3: { name: "金国士兵", fig: "st-soldier-gold", unarmed: true, prop: "none", scale: 1.04, colors: C("#94704a", "#6e5030", "#d0a478", "#2a1c14") },
  soldierGold: { name: "金国士兵", fig: "st-soldier-gold", unarmed: true, prop: "none", colors: C("#8a6a48", "#6a4c30", "#c99a6c", "#2a1c14") },

  /* 神殿的人：森林神殿在林子里埋伏的、火焰神殿来送东西的 */
  senlin: { name: "蒙着脸的人", fig: "st-forest", unarmed: true, colors: C("#3a4438", "#263026", "#dcbf98", "#2a2018") },
  senlin2: { name: "蒙着脸的人", fig: "st-forest", unarmed: true, prop: "none", scale: 1.05, colors: C("#48503c", "#2c3428", "#cfae86", "#1e1814") },
  huoyan: { name: "送东西的人", fig: "st-fire", unarmed: true, colors: C("#8a3a30", "#5e2722", "#e4c6a0", "#2a1a16") },

  /* 看守。guard: 手里有盾和短矛 */
  gaoerde: { name: "高尔德", fig: "gaoerde", id: "gaoerde", guard: {}, scale: 1.1, colors: C("#6a5a44", "#40362a", "#e6cfae", "#8a7a62", "#ffe3a0", "#d9dde4") },
  gaoerdeBare: { name: "高尔德", fig: "gaoerde", same: "gaoerde", unarmed: true, scale: 1.1, colors: C("#6a5a44", "#40362a", "#e6cfae", "#8a7a62", "#ffe3a0", "#d9dde4") },
  gaoerdeOld: { name: "高尔德", fig: "gaoerde", same: "gaoerde", id: "gaoerde", guard: {}, scale: 1.1, colors: C("#5a5a48", "#383a2e", "#e0c8a8", "#d6d0c2", "#ffe3a0", "#d9dde4") },
  gaoerdeRobe: { name: "高尔德", fig: "st-gaoerde-robe", same: "gaoerde", unarmed: true, prop: "none", scale: 1.1, colors: C("#5a5a48", "#383a2e", "#e0c8a8", "#d6d0c2", "#ffe3a0", "#d9dde4") },
  gaoerdeFace: { name: "高尔德", fig: "st-gaoerde-face", same: "gaoerde", unarmed: true, prop: "none", scale: 1.1, colors: C("#5a5a48", "#383a2e", "#e0c8a8", "#d6d0c2", "#ffe3a0", "#d9dde4") },
  gaoerdeOldBare: { name: "高尔德", fig: "gaoerde", same: "gaoerde", unarmed: true, scale: 1.1, colors: C("#5a5a48", "#383a2e", "#e0c8a8", "#d6d0c2", "#ffe3a0", "#d9dde4") },

  xiancai: { name: "闲材", fig: "st-xiancai", unarmed: true, scale: 0.92, colors: C("#6b5480", "#41304c", "#f0d8bc", "#30264a", "#ff9a5c", "#d8dde6") },
  xiancaiRobe: { name: "闲材", fig: "st-xiancai-robe", same: "xiancai", unarmed: true, scale: 0.98, colors: C("#574064", "#35263e", "#f0d8bc", "#30264a", "#ff9a5c", "#d8dde6") },
  xiling: { name: "喜灵", fig: "st-xiling", unarmed: true, scale: 0.84, colors: C("#d8b45a", "#a8843a", "#f2dcc0", "#f4efe2", "#fff1a8") },
  xilingRobe: { name: "喜灵", fig: "st-xiling-robe", same: "xiling", unarmed: true, scale: 0.84, colors: C("#d8b45a", "#a8843a", "#f2dcc0", "#f4efe2", "#fff1a8") },
  xilingBook: { name: "喜灵", fig: "st-xiling-book", same: "xiling", unarmed: true, scale: 0.84, colors: C("#d8b45a", "#a8843a", "#f2dcc0", "#f4efe2", "#fff1a8") },

  kaili: { name: "凯里", fig: "st-kaili", unarmed: true, scale: 0.98, colors: C("#2f6b4f", "#1f4a36", "#e8cfae", "#d3cdbd", "#ffe08a", "#e8c45a") },
  feier: { name: "费尔", fig: "st-feier", unarmed: true, scale: 0.95, colors: C("#3f4c68", "#2a3348", "#e2c8a6", "#c9c4b8") },
  feierLamp: { name: "费尔", fig: "st-feier-lamp", same: "feier", unarmed: true, scale: 0.95, colors: C("#3f4c68", "#2a3348", "#e2c8a6", "#c9c4b8") }, /* 提着灯来的那一夜 */
  jiugui: { name: "救归的人", fig: "st-jiugui", unarmed: true, scale: 0.96, colors: C("#5f8a86", "#3f5f5c", "#e8cba6", "#5a4030", "#bff5e4") },
  chaolin: { name: "潮琳", fig: "st-chaolin", unarmed: true, scale: 0.96, colors: C("#2f8f86", "#1f5f5c", "#eccba4", "#dfe6e2", "#9ff0dc", "#bfe8d8") },
  jinyi: { name: "烬伊", fig: "st-jinyi", unarmed: true, scale: 0.98, colors: C("#3a2028", "#241318", "#ecd0b4", "#1c1418", "#ff8a45", "#ffb36b") },
  star: { name: "东星家的孙女", fig: "st-star", unarmed: true, scale: 0.84, colors: C("#3f4f86", "#2a3560", "#f0d6b6", "#5a3c2a", "#ffe9a8") },
  starBook: { name: "东星家的孙女", fig: "st-star-book", same: "star", unarmed: true, scale: 0.84, colors: C("#3f4f86", "#2a3560", "#f0d6b6", "#5a3c2a", "#ffe9a8") },
  saiweian: { name: "赛维安", fig: "st-son", unarmed: true, scale: 0.98, colors: C("#4a6a50", "#2e4634", "#e9cfa9", "#6a4a30", "#a8e07a") },
};

/* 一章 = 一个人物；一幕 = 一段时代里的事。
   幕没有 scenes（或者 locked: true）就显示「未完待续」。
   act.load = 剧本在单独的文件里（story-act3.js ~ story-act8.js：export scenes 和 levels）；act.pic = 目录上那张定格的画面 { bg, cast, fx, t }。
   场景 type：
   - card：黑屏打字。lines 一行一句，title 可选（时代 · 年份 · 地点）。
   - talk：对话。bg 背景，cast 一开始站着的人 [{ id, x: 0~1 屏幕横向位置, face: 1 朝右 / -1 朝左 }]，lines 一句一句：
       { who: "CAST 的 id", text: "台词", mood: "（动作 / 神情）", name: "对话框里另外显示的名字（还不知道是谁的时候）" }
       { note: "旁白 / 舞台说明" }
       任何一句都可以带：bg 换背景、cast 换站位（整组替换，人会自己走过去）、set 只改几个人（见下）、
       fx 特效（shake 震一下 / quake 一直轻震 / calm 停震 / crack 柱子裂开、黑影 / collapse 神殿塌下去 / flash 闪白 / laugh 喜灵大笑 / dark 暗一下（过了一阵子）/ +名字 背景自己的开关，比如 +gate 城门打开 / sfx:名字 放个声音）
     站位还能写：pose 姿势（story-scenes.js 的 POSES：sit seat kneel crouch lie give point face down sew bow aim shield）、up 站在多高的地方（改了会跳上去 / 跳下来）、from 从哪边走进来（-1 左 1 右，不写就从近的那边）、pop 忽然出现（喜灵；西蒙要到 195 年才看见这个本事，在那以前别用）、hide 躲在石料后面、eyes 眼睛睁多大（0 闭上）
     set: { 谁: { 要改的 } }，谁: null = 走了，谁: "vanish" = 忽然不见了，谁: { as: "另一身打扮的 id" } = 换衣服；还没上场的人写进去就是上场
   - level：横版关卡（不死长夜的引擎），id 对应关卡名，name 标题，intro 开始前的一句话，how 怎么玩，hero 玩家用哪个 CAST 人物（不写 = 裹着百衲衣的西蒙），hp 血量（不写 = 60），armed 拿着弓（atk 每箭多疼）。
   - hold：按住不放的一段（拉弓）。lines 按住时一句一句浮出来，全出来了才能松手；each 每句几秒，tip / keep / early / release 四种提示字，beat / done 按着时、松手后的特效（不写 = 拉弓、放箭的声音），draw 额外画的东西。 */
export const CHAPTERS = [
  {
    id: "ximeng", name: "西蒙", title: "放不下的人", era: "第二时代", hero: "ximeng",
    desc: "第一代大神殿塌下去的那一夜，太子普利斯把一件百衲衣裹在了一个工匠的儿子身上。",
    acts: [
      {
        id: 1, name: "第一代大神殿", year: "135年", pic: { bg: "temple", cast: [{ id: "ximengRobe", x: 0.36, face: 1 }, { id: "pulisPlain", x: 0.6, face: -1, pose: "give" }] },
        scenes: [
          { type: "card", title: "第二时代 · 135年 · 新分城，第一代大神殿工地", lines: ["源王与精灵王分治大陆的年代。", "精灵王凯里修起大神殿，想让造物主看见自己。", "这座神殿，已经修了快二十年。"] },
          { type: "talk", bg: "camp-dusk", cast: [{ id: "ximeng", x: 0.26, face: 1 }], lines: [
            { note: "傍晚。工人住的棚屋挤在神殿脚下，炊烟，晾着的衣服。" },
            { note: "西蒙用工地捡的竹条做了把小弓，对着木桩射。" },
            { who: "laogong", text: "又在这儿射木桩？你爹看见又要说你不干正事。", cast: [{ id: "ximeng", x: 0.26, face: 1 }, { id: "laogong", x: 0.52, face: -1 }] },
            { who: "ximeng", text: "他又不回来。这个月就回来过两次。" },
            { who: "laogong", text: "王上要年底封顶，谁也回不来。" },
            { who: "ximeng", text: "封顶了就能回来了吗？" },
            { who: "laogong", mood: "没答", text: "……你爹让我跟你说，今晚别等他。" },
            { who: "ximeng", text: "那他吃什么？" },
            { who: "laogong", text: "工地上有饭。" },
            { who: "ximeng", text: "工地上的饭是给马吃的。我爸自己说的。" },
            { who: "laogong", mood: "笑出声", text: "这话别在外头说。" },
            { note: "工人甲、工人乙扛着工具走过来。", cast: [{ id: "ximeng", x: 0.2, face: 1 }, { id: "laogong", x: 0.42, face: 1 }, { id: "workerA", x: 0.68, face: -1 }, { id: "workerB", x: 0.84, face: -1 }] },
            { who: "workerA", text: "听说没，太子回来了。" },
            { who: "laogong", text: "哪个太子？" },
            { who: "workerA", text: "还能有哪个。当年为了这神殿跟王上吵翻的那个。" },
            { who: "workerB", text: "回来又怎样。王上召他回来，又不是让他来管咱们。" },
            { who: "ximeng", text: "太子我见过。" },
            { who: "workerA", text: "你？" },
            { who: "ximeng", text: "我六岁那年。他来工地，站在我爸旁边，跟监工吵了一架。" },
            { who: "ximeng", text: "后来他就被赶走了。" },
            { who: "laogong", text: "……那是整个王城里，唯一替咱们说过话的人。" },
            { note: "地面轻轻一震，晾衣绳晃了一下。", fx: "shake" },
            { who: "workerB", text: "又震了。这个月第几回了？" },
            { who: "laogong", text: "神殿那么重，地基沉一沉，正常。" },
            { who: "ximeng", mood: "看着神殿的方向", text: "……" },
            { note: "西蒙把饭盒揣进怀里，趁老工头不注意，溜了出去。", cast: [{ id: "laogong", x: 0.42, face: 1 }, { id: "workerA", x: 0.68, face: -1 }, { id: "workerB", x: 0.84, face: -1 }] },
          ] },
          { type: "level", id: "temple-walk", hero: "ximeng", intro: "去神殿送饭。西蒙知道一条只有工人走的近路。" },
          { type: "talk", bg: "temple", cast: [{ id: "ximeng", x: 0.44, face: 1 }], lines: [
            { note: "神殿内，夜。大殿里一个人也没有。灯还亮着，工具扔了一地。" },
            { who: "ximeng", text: "爸？" },
            { who: "ximeng", text: "……人呢？" },
            { note: "他不知道，半个时辰前工人们已经被叫了出去。他走的是侧门，没碰上。" },
            { note: "远处传来很重的东西在爬的声音。地面在震。", fx: "quake shake" },
            { note: "西蒙缩到柱子后面。", cast: [{ id: "ximeng", x: 0.34, face: 1 }] },
            { who: "pulis", mood: "喘着气跑过来", text: "西蒙？你怎么在这儿！", cast: [{ id: "ximeng", x: 0.34, face: 1 }, { id: "pulis", x: 0.66, face: -1 }] },
            { who: "ximeng", text: "……你认识我？" },
            { who: "pulis", text: "西工的儿子。上回见你，你才这么高。" },
            { who: "ximeng", text: "你是太子。他们说你回来了。" },
            { who: "pulis", text: "嗯。回来了。" },
            { who: "ximeng", text: "我爸说今晚收工晚……我来给他送饭。" },
            { who: "pulis", text: "先别管饭了。工人都出去了，你爸也在外面。" },
            { note: "地面一震。", fx: "shake" },
            { who: "pulis", mood: "回头看了一眼黑暗里", text: "听我说，这里要塌了。" },
            { who: "ximeng", text: "塌？这神殿修了二十年……" },
            { who: "pulis", text: "我知道。" },
            { note: "普利斯从身上扯下一件打满补丁的旧衣，把西蒙裹住。", cast: [{ id: "ximengRobe", x: 0.4, face: 1 }, { id: "pulisPlain", x: 0.6, face: -1 }] },
            { who: "ximengRobe", text: "……这什么，好丑。" },
            { who: "pulisPlain", mood: "笑了一下", text: "嗯，我缝的。针线活一直不太行。" },
            { who: "pulisPlain", text: "可它比看起来结实。裹紧了，别松手。" },
            { who: "ximengRobe", text: "这是太子穿的？" },
            { who: "pulisPlain", text: "这件衣服有好几个主人了。现在轮到你。" },
            { note: "柱子裂开，黑暗里有东西抬起头。", fx: "crack" },
            { who: "ximengRobe", text: "那、那是什么……" },
            { who: "pulisPlain", mood: "挡到他前面", text: "别看。", cast: [{ id: "ximengRobe", x: 0.36, face: 1 }, { id: "pulisPlain", x: 0.56, face: 1 }] },
            { who: "pulisPlain", text: "往门口跑，别回头。", cast: [{ id: "ximengRobe", x: 0.36, face: 1 }, { id: "pulisPlain", x: 0.56, face: -1 }] },
            { who: "ximengRobe", text: "那你呢？" },
            { who: "pulisPlain", text: "我还有点事没做完。" },
            { note: "西蒙愣了一下，把怀里的饭盒塞给他。" },
            { who: "pulisPlain", mood: "也愣了一下，接住", text: "……谢谢。" },
            { who: "pulisPlain", mood: "推了他一把", text: "快走。", fx: "shake", cast: [{ id: "ximengRobe", x: 0.28, face: 1 }, { id: "pulisPlain", x: 0.58, face: -1 }] },
          ] },
          { type: "level", id: "temple-escape", intro: "逃出神殿：往门口跑，别回头。" },
          { type: "talk", bg: "temple-crowd", cast: [{ id: "ximengRobe", x: 0.3, face: 1 }, { id: "workerA", x: 0.84, face: -1 }], lines: [
            { note: "神殿门外。西蒙从门缝里滚出来。外面全是人：工人、士兵，火把一片。" },
            { who: "xigong", mood: "冲过来一把抓住他", text: "西蒙！你怎么在里面！", cast: [{ id: "ximengRobe", x: 0.3, face: 1 }, { id: "xigong", x: 0.46, face: -1 }, { id: "workerA", x: 0.84, face: -1 }] },
            { who: "ximengRobe", text: "太子……太子还在里面！" },
            { who: "xigong", text: "什么？" },
            { note: "地面猛地一震。", fx: "shake" },
            { note: "整座神殿塌了下去。", fx: "collapse" },
            { note: "很久没有人说话。" },
            { who: "workerA", text: "……太子他……" },
            { note: "人群后面，一个穿王袍的人站着，一动不动。那是精灵王凯里。", cast: [{ id: "ximengRobe", x: 0.3, face: 1 }, { id: "xigong", x: 0.46, face: -1 }, { id: "workerA", x: 0.7, face: -1 }, { id: "kaili", x: 0.9, face: -1 }] },
            { who: "xigong", mood: "把西蒙按进怀里", text: "……别看了。", cast: [{ id: "ximengRobe", x: 0.34, face: 1 }, { id: "xigong", x: 0.42, face: -1 }, { id: "workerA", x: 0.7, face: -1 }, { id: "kaili", x: 0.9, face: -1 }] },
            { who: "ximengRobe", mood: "攥着衣角，没出声", text: "……" },
          ] },
          { type: "talk", bg: "home-night", cast: [{ id: "ximengRobe", x: 0.36, face: 1 }, { id: "xigong", x: 0.62, face: -1 }], lines: [
            { note: "几天后，家里。屋里只有父子两个。" },
            { who: "xigong", text: "这件衣服……" },
            { who: "ximengRobe", text: "太子给我的。" },
            { who: "xigong", text: "王上的人在找太子的遗物。" },
            { who: "ximengRobe", mood: "把衣服抱紧", text: "不给。" },
            { who: "xigong", mood: "沉默了一会儿", text: "……也是。这么丑，他们也不会要。" },
            { who: "xigong", text: "留着吧。" },
            { note: "门外传来锣声。", fx: "shake" },
            { who: "herald", mood: "门外", text: "王上有令！神殿倒塌，工匠失职，全工扣三个月工钱。" },
            { who: "herald", text: "神殿原地重修，限期五年！" },
            { note: "屋里没有人说话。" },
          ] },
          { type: "card", lines: ["那一年，太子普利斯死在第一代大神殿底下，年仅二十四岁。", "那件衣服，西蒙留了一辈子。"] },
        ],
      },
      {
        id: 2, name: "大神殿叛乱", year: "135—136年", pic: { bg: "site-dusk", cast: [{ id: "ximengRobe", x: 0.2, face: 1 }, { id: "xigong", x: 0.4, face: 1 }, { id: "overseer", x: 0.72, face: -1 }] },
        scenes: [
          { type: "card", title: "第二时代 · 135—136年 · 第二代大神殿工地", lines: ["普利斯死后，凯里下令在废墟上重修大神殿。", "十几年的工程，限期五年。", "第一代神殿，就压在新地基底下。"] },
          { type: "talk", bg: "site-day", cast: [{ id: "ximengRobe", x: 0.2, face: 1 }, { id: "workerA", x: 0.62, face: -1 }, { id: "workerB", x: 0.8, face: -1 }], lines: [
            { note: "几个月后，工地，白天。工人搬着石料，监工在骂人。" },
            { note: "西蒙裹着那件百衲衣，蹲在石料堆边。" },
            { who: "workerA", text: "又加了两个时辰……这是要把人往死里用。" },
            { who: "workerB", text: "小点声。上个月顶嘴的那个，现在还没回来。" },
            { note: "一个戴面具的工人从旁边走过，一个人扛着两个人才扛得动的石块。", cast: [{ id: "ximengRobe", x: 0.2, face: 1 }, { id: "mask", x: 0.42, face: -1 }, { id: "workerA", x: 0.66, face: -1 }, { id: "workerB", x: 0.84, face: -1 }] },
            { who: "ximengRobe", text: "他是谁？" },
            { who: "workerA", text: "新来的，不知道叫啥。不说话，力气大得吓人。" },
            { who: "workerB", text: "太子死后没几天就来了。监工问他从哪儿来，他也不答。" },
            { note: "面具工人看见西蒙身上的衣服，停了一下，又走了。" },
            { who: "xigong", mood: "走过来，按住西蒙的头", text: "又跑来了？回家去。", cast: [{ id: "ximengRobe", x: 0.2, face: 1 }, { id: "xigong", x: 0.38, face: -1 }, { id: "workerA", x: 0.66, face: -1 }, { id: "workerB", x: 0.84, face: -1 }] },
            { who: "ximengRobe", text: "我来帮忙。" },
            { who: "xigong", text: "你帮什么忙。" },
            { who: "ximengRobe", text: "送水。他们都快渴死了。" },
            { who: "xigong", mood: "看了一圈满头汗的工人", text: "……就送水。不许上脚手架。" },
          ] },
          { type: "level", id: "site-water", intro: "给工人送水。别让监工的鞭子碰到你。" },
          { type: "talk", bg: "site-dusk", cast: [{ id: "ximengRobe", x: 0.18, face: 1 }, { id: "xigong", x: 0.4, face: 1 }, { id: "workerB", x: 0.62, face: -1 }, { id: "overseer", x: 0.86, face: -1 }], lines: [
            { note: "傍晚，收工前。高处的脚手架发出一声闷响。" },
            { who: "workerB", text: "小心——！", fx: "shake" },
            { note: "一个工人从架子上摔了下来。", fx: "shake" },
            { note: "工人们围过去。西蒙从人缝里看了一眼，就不敢再看。" },
            { who: "overseer", text: "围着干什么！还有半个时辰才收工！" },
            { who: "xigong", text: "人摔死了。" },
            { who: "overseer", text: "那就少一个人干活。剩下的分了。" },
            { who: "xigong", mood: "往前走了一步", text: "那架子是你让拆一半，搭到那边去的。", cast: [{ id: "ximengRobe", x: 0.18, face: 1 }, { id: "xigong", x: 0.56, face: 1 }, { id: "workerB", x: 0.38, face: 1 }, { id: "overseer", x: 0.76, face: -1 }] },
            { who: "overseer", text: "王上要五年封顶。你有意见，跟王上说去。" },
            { who: "xigong", text: "……" },
            { note: "那个面具工人把摔死的人背起来，一个人往工棚走了。" },
          ] },
          { type: "talk", bg: "home-night", cast: [{ id: "ximengRobe", x: 0.36, face: 1 }, { id: "xigong", x: 0.62, face: -1 }], lines: [
            { note: "夜，家里。" },
            { who: "ximengRobe", text: "今天那个人……叫什么？" },
            { who: "xigong", text: "老井。在这儿干了十八年。" },
            { who: "ximengRobe", text: "太子在的时候……" },
            { who: "xigong", text: "太子在的时候也死过人。" },
            { who: "xigong", text: "只是那时候，还有人觉得这不应该。" },
            { who: "ximengRobe", mood: "低头看着身上的衣服", text: "太子跟你说过话吗？" },
            { who: "xigong", text: "说过。那年他站在我旁边，跟监工说：石头可以慢慢垒，人不能这么用。" },
            { who: "xigong", text: "说完第二天，他就被赶出了王城。" },
            { who: "ximengRobe", text: "那现在呢？" },
            { note: "西工没答。他起身，把门闩上。", cast: [{ id: "ximengRobe", x: 0.36, face: 1 }, { id: "xigong", x: 0.8, face: 1 }] },
            { who: "xigong", text: "明天晚上，你待在家里。", cast: [{ id: "ximengRobe", x: 0.36, face: 1 }, { id: "xigong", x: 0.62, face: -1 }] },
            { who: "ximengRobe", text: "为什么？" },
            { who: "xigong", text: "听话。要是天亮了我还没回来，你去找老工头。" },
            { who: "ximengRobe", text: "爸——" },
            { who: "xigong", text: "睡吧。" },
          ] },
          { type: "talk", bg: "shed-night", cast: [{ id: "mask", x: 0.08, face: 1 }, { id: "xigong", x: 0.3, face: 1 }, { id: "laogong", x: 0.66, face: -1 }, { id: "workerA", x: 0.8, face: -1 }, { id: "workerB", x: 0.93, face: -1 }], lines: [
            { note: "西蒙没睡着。他跟着父亲出了门，躲在工棚外面的木板后头偷听。" },
            { note: "工人们围着火堆，声音压得很低。" },
            { who: "xigong", text: "再这样下去，大神殿修好那天，地基里埋的全是咱们。" },
            { who: "workerA", text: "那就不修了。" },
            { who: "xigong", text: "不修，他们照样来抓。" },
            { who: "workerB", text: "那还能怎样？拿凿子去打士兵？" },
            { who: "laogong", text: "前几年跑的那个，你们还记得吗？说要去边境，到现在没音信。" },
            { who: "laogong", text: "跑，是一个一个死。" },
            { who: "xigong", text: "……要做，就一起做。" },
            { note: "火堆噼啪响了一声。" },
            { who: "laogong", text: "什么时候？" },
            { who: "xigong", text: "明天夜里。先拿下工地的仓库，天亮去王城请愿。" },
            { who: "workerA", text: "请愿？" },
            { who: "xigong", text: "我们要的不多。五年改回十五年，扣的工钱还回来，死了的人家里给口饭吃。" },
            { who: "xigong", text: "太子当年替我们说的话，这回我们自己去说。" },
            { note: "面具工人坐在最暗的角落，一直没开口。" },
            { note: "门外，西蒙攥紧了衣角。" },
          ] },
          { type: "level", id: "site-hide", intro: "起义那夜，西蒙偷偷跟出来找父亲。躲开士兵的火把。" },
          { type: "talk", bg: "site-night", cast: [{ id: "ximengRobe", x: 0.12, face: 1, hide: true }, { id: "soldier", x: 0.34, face: 1 }, { id: "xigong", x: 0.55, face: -1 }, { id: "laogong", x: 0.72, face: -1 }, { id: "workerA", x: 0.87, face: -1 }], lines: [
            { note: "工地中央。西蒙躲在石料后面，看见父亲被围住。" },
            { note: "工人们手里只有凿子和木棍，对面是一排长枪。" },
            { who: "soldier", text: "放下东西，跪下。" },
            { who: "xigong", text: "我们只要见王上一面。" },
            { who: "soldier", text: "王上不见反贼。" },
            { who: "xigong", mood: "没回头", text: "老工头，带他们从后面走。" },
            { who: "laogong", text: "那你——" },
            { who: "xigong", text: "走！", fx: "shake", cast: [{ id: "ximengRobe", x: 0.12, face: 1, hide: true }, { id: "soldier", x: 0.34, face: 1 }, { id: "xigong", x: 0.55, face: -1 }, { id: "soldier", x: 0.86, face: -1 }] },
            { who: "xigong", mood: "看见了躲在石料后面的西蒙，只摇了一下头", text: "……" },
            { who: "ximengRobe", mood: "死死咬住衣角，没出声", text: "……" },
          ] },
          { type: "card", fire: true, lines: ["火光。", "喊声渐渐停下。"] },
          { type: "talk", bg: "site-dawn", cast: [{ id: "ximengRobe", x: 0.3, face: 1 }, { id: "soldier", x: 0.52, face: -1 }, { id: "overseer", x: 0.76, face: -1 }], lines: [
            { note: "天亮。士兵把西蒙从石料堆里拖出来。" },
            { who: "soldier", text: "这是谁家的？" },
            { who: "overseer", text: "西工的儿子。" },
            { who: "soldier", mood: "扯了一下他身上的百衲衣", text: "这破东西是什么？" },
            { who: "ximengRobe", mood: "死死抓住", text: "别碰！" },
            { who: "soldier", mood: "松了手", text: "……什么破烂。" },
            { who: "soldier", text: "带走。", fx: "shake" },
            { note: "被押走的时候，西蒙回头看了一眼。工地边上，那个戴面具的人站在废墟里，一直看着他。", cast: [{ id: "ximengRobe", x: 0.42, face: -1 }, { id: "soldier", x: 0.56, face: 1 }, { id: "mask", x: 0.1, face: 1 }] },
          ] },
          { type: "card", lines: ["西工起义，失败身死。", "他的儿子被押往王城新分城。"] },
        ],
      },
      /* 第三幕到第八幕：剧本和关卡在各自的文件里，点开那一幕才下载。pic = 目录上那张定格的画面 */
      { id: 3, name: "新分城", year: "136—139年", load: () => import("./story-act3.js?v=1798306433"), pic: { bg: "roof", cast: [{ id: "ximengTeen", x: 0.24, face: 1, pose: "sit" }, { id: "xiancai", x: 0.44, face: 1, pose: "sit" }, { id: "xiling", x: 0.66, face: -1 }] } },
      { id: 4, name: "战场", year: "149—153年", load: () => import("./story-act4.js?v=1798306433"), pic: { bg: "camp-night", cast: [{ id: "ximengAdult", x: 0.3, face: 1 }, { id: "xiancai", x: 0.7, face: -1 }] } },
      { id: 5, name: "宫殿", year: "158年", load: () => import("./story-act5.js?v=1798306433"), pic: { bg: "throne", cast: [{ id: "ximengAdult", x: 0.22, face: 1, pose: "aim" }, { id: "kaili", x: 0.72, face: -1 }] } },
      { id: 6, name: "枯荣谷", year: "195年", load: () => import("./story-act6.js?v=1798306433"), pic: { bg: "desert", cast: [{ id: "ximengEmperor", x: 0.3, face: 1 }, { id: "xiling", x: 0.7, face: -1 }] } },
      { id: 7, name: "宫变", year: "222年", load: () => import("./story-act7.js?v=1798306433"), pic: { bg: "corridor", cast: [{ id: "ximengOld", x: 0.26, face: 1 }, { id: "gaoerdeOld", x: 0.5, face: 1, pose: "shield" }] } },
      { id: 8, name: "封印", year: "222—238年", load: () => import("./story-act8.js?v=1798306433"), pic: { bg: "lake", cast: [{ id: "star", x: 0.3, face: 1 }, { id: "xiling", x: 0.56, face: 1 }], fx: { lit: 0 } } },
      /* 尾声：一直放在这一章最后（以后加幕，把它的 id 改成最大的那个） */
      {
        id: 9, label: "尾声", name: "一生", year: "约123—238年", load: () => import("./story-act9.js?v=1798306433"),
        pic: { bg: "study", cast: [{ id: "ximengLast", x: 0.5, face: 1, pose: "sew" }] },
      },
    ],
  },
];

/* 第几幕的中文 */
export const ACT_NUM = ["", "第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕", "第七幕", "第八幕", "第九幕", "第十幕"];
