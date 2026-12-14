/* 剧情模式的数据：章节、幕、每一幕里的场景。加新的一幕只要改这个文件（关卡在 story-levels.js）。
   格式说明见 开发说明.md 的「剧情模式」一节。每个对象、每一行后面都要有逗号，少一个整个网站会白屏。 */

/* 出场人物：对话场景里用代码画的小人（rig.js 的 drawRig）。
   name 是对话框里显示的名字；look "kid" = 小孩的脸；scale 画多大；unarmed = 不拿武器；patched = 百衲衣的补丁 [x, y, 宽, 高, 颜色] */
const ROBE = [[-8, -49, 7, 6, "#8a6e4c"], [1, -44, 8, 7, "#5f6e58"], [-7, -36, 9, 6, "#8c5a44"], [3, -33, 7, 6, "#665a78"], [-2, -47, 4, 4, "#a08a5a"]];
export const CAST = {
  ximeng: { name: "西蒙", look: "kid", scale: 0.82, unarmed: true, belt: "#5a4a36",
    colors: { cloak: "#6d6656", cloakDark: "#4a4538", skin: "#e9cfa9", hair: "#3a2c22", blade: "#e8dcc0", glow: "#a8e07a" } },
  ximengRobe: { name: "西蒙", look: "kid", scale: 0.82, unarmed: true, belt: "#5a4a36", patched: ROBE,
    colors: { cloak: "#77684f", cloakDark: "#54493a", skin: "#e9cfa9", hair: "#3a2c22", blade: "#e8dcc0", glow: "#a8e07a" } },
  pulis: { name: "普利斯", unarmed: true, belt: "#c9a24c", patched: ROBE,
    colors: { cloak: "#77684f", cloakDark: "#54493a", skin: "#efd8b8", hair: "#5a4632", blade: "#e8dcc0", glow: "#f3d27a" } },
  pulisPlain: { name: "普利斯", unarmed: true, belt: "#c9a24c",
    colors: { cloak: "#d8cfb6", cloakDark: "#a89c7c", skin: "#efd8b8", hair: "#5a4632", blade: "#e8dcc0", glow: "#f3d27a" } },
  xigong: { name: "西工", unarmed: true, belt: "#4a3a28",
    colors: { cloak: "#6a5a46", cloakDark: "#46392b", skin: "#d9b88f", hair: "#2e241c", blade: "#e8dcc0", glow: "#ffd27a" } },
  workerA: { name: "工人甲", unarmed: true, belt: "#4a3a28",
    colors: { cloak: "#5d5a4c", cloakDark: "#3e3c32", skin: "#d6b48c", hair: "#2a2420", blade: "#e8dcc0", glow: "#ffd27a" } },
  workerB: { name: "工人乙", unarmed: true, belt: "#4a3a28",
    colors: { cloak: "#6b5c52", cloakDark: "#473c35", skin: "#e0c29c", hair: "#1e1a18", blade: "#e8dcc0", glow: "#ffd27a" } },
  overseer: { name: "监工", unarmed: true, belt: "#2a2018",
    colors: { cloak: "#6b3f3a", cloakDark: "#472824", skin: "#e2c6a0", hair: "#1e1814", blade: "#e8dcc0", glow: "#ffd27a" } },
  soldier: { name: "士兵", belt: "#8a7a5a",
    colors: { cloak: "#4a4f63", cloakDark: "#30344a", skin: "#e2c6a0", hair: "#1e1814", blade: "#d8dde6", glow: "#ffd27a" } },
};

/* 一章 = 一个人物；一幕 = 一段时代里的事。
   幕没有 scenes（或者 locked: true）就显示「未完待续」。
   场景 type：
   - card：黑屏打字。lines 一行一句，title 可选（时代 · 年份 · 地点）。
   - talk：对话。bg 背景，cast 一开始站着的人 [{ id, x: 0~1 屏幕横向位置, face: 1 朝右 / -1 朝左 }]，lines 一句一句：
       { who: "CAST 的 id", text: "台词", mood: "（动作 / 神情）" }
       { note: "旁白 / 舞台说明" }
       任何一句都可以带：bg 换背景、cast 换站位（整组替换）、fx 特效（shake 震一下 / quake 一直轻震 / calm 停震 / crack 柱子裂开、黑影 / collapse 神殿塌下去 / flash 闪白）
   - level：横版关卡（不死长夜的引擎），id 对应 story-levels.js 里的关卡，intro 开始前的一句话。
   - fight：（以后用）关键一战进忍斗，还没接。 */
export const CHAPTERS = [
  {
    id: "ximeng", name: "西蒙", title: "放不下的人", era: "第二时代", hero: "ximeng",
    desc: "第一代大神殿塌下去的那一夜，太子普利斯把一件百衲衣裹在了一个工匠的儿子身上。",
    acts: [
      {
        id: 1, name: "第一代大神殿", year: "135年",
        scenes: [
          { type: "card", title: "第二时代 · 135年 · 第一代大神殿", lines: ["源王与精灵王分治大陆的年代。", "精灵王凯里修起大神殿，想让造物主看见自己。"] },
          { type: "talk", bg: "temple", fx: "quake", cast: [{ id: "ximeng", x: 0.34, face: 1 }], lines: [
            { note: "神殿内，夜。地面在震，梁上落灰。", fx: "shake" },
            { note: "十二岁的西蒙缩在柱子后面，远处传来很重的东西在爬的声音。" },
            { who: "pulis", mood: "喘着气跑过来", text: "西蒙？你怎么在这儿！", cast: [{ id: "ximeng", x: 0.34, face: 1 }, { id: "pulis", x: 0.66, face: -1 }] },
            { who: "ximeng", text: "我爸说今晚收工晚……我来给他送饭。" },
            { who: "pulis", text: "先别管饭了。" },
            { who: "pulis", mood: "回头看了一眼黑暗里", text: "听我说，这里要塌了。", fx: "shake" },
            { note: "普利斯从身上扯下一件打满补丁的旧衣，把西蒙裹住。", cast: [{ id: "ximengRobe", x: 0.4, face: 1 }, { id: "pulisPlain", x: 0.6, face: -1 }] },
            { who: "ximengRobe", text: "……这什么，好丑。" },
            { who: "pulisPlain", mood: "笑了一下", text: "嗯，我缝的。针线活一直不太行。" },
            { who: "pulisPlain", text: "可它比看起来结实。裹紧了，别松手。" },
            { note: "柱子裂开，黑暗里有东西抬起头。", fx: "crack" },
            { who: "pulisPlain", text: "往门口跑，别回头。" },
            { who: "ximengRobe", text: "那你呢？" },
            { who: "pulisPlain", text: "我还有点事没做完。" },
            { who: "pulisPlain", mood: "推了他一把", text: "快走。", fx: "shake", cast: [{ id: "ximengRobe", x: 0.28, face: 1 }, { id: "pulisPlain", x: 0.6, face: -1 }] },
          ] },
          { type: "level", id: "temple-escape", intro: "逃出神殿：往门口跑，别回头。" },
          { type: "talk", bg: "temple-gate", cast: [{ id: "ximengRobe", x: 0.3, face: -1 }], lines: [
            { note: "神殿门外。西蒙回头，整座神殿塌了下去。", fx: "collapse" },
            { who: "ximengRobe", mood: "攥着衣角，没出声", text: "……" },
          ] },
          { type: "card", lines: ["那一年，太子普利斯死在第一代大神殿底下，年仅二十四岁。", "那件衣服，西蒙留了一辈子。"] },
        ],
      },
      {
        id: 2, name: "大神殿叛乱", year: "135—136年",
        scenes: [
          { type: "card", title: "第二时代 · 135—136年 · 第二代大神殿工地", lines: ["普利斯死后，凯里下令重修大神殿。", "十几年的工程，限期五年。"] },
          { type: "talk", bg: "site-day", cast: [{ id: "workerA", x: 0.62, face: -1 }, { id: "workerB", x: 0.8, face: -1 }, { id: "ximengRobe", x: 0.2, face: 1 }], lines: [
            { note: "工地，白天。工人搬着石料，监工在骂人。" },
            { note: "西蒙裹着那件百衲衣，蹲在石料堆边。" },
            { who: "workerA", text: "又加了两个时辰……这是要把人往死里用。" },
            { who: "workerB", text: "小点声。上个月顶嘴的那个，现在还没回来。" },
            { who: "xigong", mood: "走过来，按住西蒙的头", text: "又跑来了？回家去。", cast: [{ id: "ximengRobe", x: 0.2, face: 1 }, { id: "xigong", x: 0.38, face: -1 }, { id: "workerA", x: 0.66, face: -1 }, { id: "workerB", x: 0.84, face: -1 }] },
            { who: "ximengRobe", text: "你们要干什么？我听见了。" },
            { who: "xigong", mood: "停了一下", text: "大人的事。" },
            { who: "ximengRobe", text: "太子在的时候，没人敢这么压你们。" },
            { who: "xigong", text: "太子已经不在了。" },
          ] },
          { type: "talk", bg: "shed-night", cast: [{ id: "xigong", x: 0.32, face: 1 }, { id: "workerA", x: 0.68, face: -1 }, { id: "workerB", x: 0.84, face: -1 }], lines: [
            { note: "夜，工棚。工人们围着火堆，声音压得很低。" },
            { who: "xigong", text: "再这样下去，大神殿修好那天，地基里埋的全是咱们。" },
            { who: "workerA", text: "那就不修了。" },
            { who: "xigong", text: "不修，他们照样来抓。" },
            { who: "xigong", text: "……要做，就一起做。" },
          ] },
          { type: "level", id: "site-hide", intro: "起义那夜，西蒙偷偷跟出来找父亲。躲开士兵的火把。" },
          { type: "talk", bg: "site-night", cast: [{ id: "ximengRobe", x: 0.16, face: 1, hide: true }, { id: "soldier", x: 0.5, face: 1 }, { id: "xigong", x: 0.68, face: -1 }, { id: "soldier", x: 0.86, face: -1 }], lines: [
            { note: "工地中央。西蒙躲在石料后面，看见父亲被围住。" },
            { who: "xigong", mood: "看见了他，只摇了一下头", text: "……" },
            { who: "ximengRobe", mood: "死死咬住衣角，没出声", text: "……" },
          ] },
          { type: "card", fire: true, lines: ["火光。", "喊声渐渐停下。"] },
          { type: "talk", bg: "site-dawn", cast: [{ id: "ximengRobe", x: 0.3, face: 1 }, { id: "soldier", x: 0.52, face: -1 }, { id: "overseer", x: 0.76, face: -1 }], lines: [
            { note: "天亮。士兵把西蒙从石料堆里拖出来。" },
            { who: "soldier", text: "这是谁家的？" },
            { who: "overseer", text: "西工的儿子。" },
            { who: "soldier", text: "带走。", fx: "shake" },
          ] },
          { type: "card", lines: ["西工起义，失败身死。", "他的儿子被押往王城新分城。"] },
        ],
      },
      { id: 3, name: "新分城", year: "136—139年", locked: true },
      { id: 4, name: "战场", year: "149—153年", locked: true },
      { id: 5, name: "宫殿", year: "158年", locked: true },
      { id: 6, name: "枯荣谷", year: "195年", locked: true },
      { id: 7, name: "宫变", year: "222年", locked: true },
      { id: 8, name: "封印", year: "233—238年", locked: true },
    ],
  },
];

/* 第几幕的中文 */
export const ACT_NUM = ["", "第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕", "第七幕", "第八幕", "第九幕", "第十幕"];
