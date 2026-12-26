/* 第三幕「新分城」（136—139 年）：牢里、三个人、煎药、一起逃出去。上面是剧本，下面是关卡 roof-run（屋顶）和 night-escape（出逃）。
   照老哥定的设定写（2026-12-26 对过一遍）：闲材是「她」，136 年跟着质子协议由森林神殿送来，其实是来盯人的探子，西蒙到死都不知道；
   喜灵的本事西蒙要到 195 年才第一次看见，所以这几幕里喜灵不在他面前忽然出现、忽然不见；药是给高尔德的（一身金宫里落下的伤）。
   写法看 story-data.js 里的说明；关卡的写法看 story-levels.js 和 story-kit.js 开头。 */
import { man, say, vignette, alertBar, guardSet, checkpoint, restore, sfx, clamp, hash, pushOut, banner, progress, hudPos, testable, grad, stars, moon, roofs, bricks, battlement, wallTorch, temple2, glow, flag, ease } from "./story-kit.js?v=1798300878";

const D = Math.PI / 2;

export const scenes = [
  { type: "card", title: "第二时代 · 136年 · 王城新分城", lines: ["城墙里面，关着一些王上不想杀、也不想放的人。", "西蒙十三岁，是最小的一个。"] },
  { type: "talk", bg: "cell", cast: [{ id: "ximengRobe", x: 0.17, face: 1, pose: "sit" }, { id: "gaoerde", x: 0.8, face: -1 }], lines: [
    { note: "夜。栅栏外面站着一个看守。长盾，短矛，脸上一张旧面具。" },
    { note: "西蒙认得那张面具。" },
    { who: "ximengRobe", text: "你是工地上那个人。" },
    { who: "gaoerde", text: "……", name: "看守" },
    { who: "ximengRobe", text: "扛石头的。你不说话。" },
    { note: "看守把一只碗从栅栏底下推进来。", set: { gaoerde: { x: 0.7 } } },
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
    { note: "看守没答。他隔着栅栏，指了指衣角。", set: { gaoerde: { as: "gaoerdeBare", pose: "point" } } },
    { who: "gaoerdeBare", text: "那时候，还没有这块补丁。", name: "看守" },
    { who: "ximengRobe", text: "哪块？" },
    { who: "gaoerdeBare", text: "蓝的那块。", name: "看守" },
    { note: "西蒙低头找到那块蓝布，摸了一会儿。", set: { gaoerde: { as: "gaoerde", pose: null } } },
    { who: "ximengRobe", text: "我叫西蒙。" },
    { who: "gaoerde", text: "知道。", name: "看守" },
    { who: "ximengRobe", text: "你呢？" },
    { who: "gaoerde", text: "高尔德。" },
  ] },
  { type: "talk", bg: "cell-day", fx: "+pot", cast: [{ id: "ximengTeen", x: 0.24, face: 1 }, { id: "gaoerdeBare", x: 0.9, face: -1, pose: "kneel" }], lines: [
    { note: "两年以后。墙上划的日子，快排到门边了。" },
    { note: "高尔德蹲在栅栏外面煎药。整条走廊都是苦的。" },
    { who: "ximengTeen", text: "你病了？" },
    { who: "gaoerdeBare", text: "旧的。" },
    { who: "ximengTeen", text: "……金宫？" },
    { note: "高尔德没答，往罐子底下添了一根柴。" },
    { note: "包药的纸掉在地上，上面写着四个字：学堂还在。" },
    { who: "ximengTeen", text: "谁写的？" },
    { who: "gaoerdeBare", text: "边境学堂的先生。维若。" },
    { who: "gaoerdeBare", text: "方子是森林神殿的。她每个月托人捎一包来。" },
    { who: "ximengTeen", text: "她认识你？" },
    { who: "gaoerdeBare", text: "认识他。" },
    { who: "ximengTeen", mood: "看着那四个字", text: "……她是不是以为，他还在？" },
    { who: "gaoerdeBare", text: "她知道。" },
    { who: "gaoerdeBare", text: "所以才捎。" },
    { note: "药好了。他背过身去，把面具往上推了一点，一口喝完。", set: { gaoerde: { face: 1, pose: null } } },
    { who: "ximengTeen", text: "你是太子救出来的人。王上怎么还让你看门？" },
    { who: "gaoerdeBare", text: "他儿子带回来的。", set: { gaoerde: { face: -1 } } },
    { who: "gaoerdeBare", text: "他舍不得扔。" },
    { who: "ximengTeen", text: "……那我呢？" },
    { who: "gaoerdeBare", text: "你是你爸的儿子。" },
    { who: "gaoerdeBare", text: "他不放心。" },
  ] },
  { type: "card", title: "138年 · 秋", lines: ["犯人每天能在院子里待半个时辰。", "院子那一头，住着各家送来的质子。", "一家一个，来了两年了。"] },
  { type: "talk", bg: "court", cast: [{ id: "ximengTeen", x: 0.22, face: 1 }, { id: "xiancai", x: 0.62, face: -1, pose: "sit" }], lines: [
    { note: "墙根底下坐着一个人，膝盖上摊着一卷纸，一直在写。" },
    { who: "ximengTeen", text: "你天天坐这儿。", set: { ximeng: { x: 0.4 } } },
    { who: "xiancai", mood: "没抬头", text: "这儿亮。" },
    { note: "那是整个院子里最背阴的一块地方。" },
    { who: "ximengTeen", text: "写什么？" },
    { who: "xiancai", text: "家信。" },
    { who: "ximengTeen", text: "家信写那么长？" },
    { who: "xiancai", text: "家大。" },
    { note: "那卷纸从她膝盖上一直垂到地上。" },
    { who: "ximengTeen", text: "你也是犯人？" },
    { who: "xiancai", text: "质子。森林神殿送来的。" },
    { who: "ximengTeen", text: "有什么不一样？" },
    { who: "xiancai", mood: "想了想", text: "我的窗户没有栏杆。" },
    { who: "ximengTeen", text: "那你怎么不走？" },
    { who: "xiancai", text: "我走了，家里就得换一个人来。" },
    { note: "头顶忽然有人念出声来。", set: { xiling: { x: 0.8, face: -1, up: 74 } } },
    { who: "xiling", name: "？？？", text: "「今日无事。守门的换了一班。院子里的树又长高了一点。」" },
    { who: "xiancai", mood: "吓了一跳，飞快地把纸卷起来", text: "……！", set: { xiancai: { pose: null, face: 1 } } },
    { who: "xiling", name: "？？？", text: "后面还有一句呢！你手挡住啦。" },
    { who: "xiancai", text: "……问家里好。" },
    { who: "ximengTeen", text: "你写错了。", set: { xiancai: { face: -1 } } },
    { who: "xiancai", text: "哪儿错了？" },
    { who: "ximengTeen", text: "树没长高。是墙塌了一块。" },
    { note: "闲材抬头看了看。她把纸打开，划掉一行，重新写了一行。" },
    { who: "ximengTeen", mood: "抬头", text: "你是谁？怎么进来的？" },
    { who: "xiling", name: "？？？", text: "走进来的呀。" },
    { who: "ximengTeen", text: "门锁着。" },
    { who: "xiling", name: "？？？", text: "有门吗？" },
    { note: "墙头上的人往下一跳，正好落在两个人中间，一点声音也没有。", set: { ximeng: { x: 0.24 }, xiling: { x: 0.46, up: 0 }, xiancai: { x: 0.72 } } },
    { who: "xiling", text: "喜灵。喜灵的喜，喜灵的灵。" },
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
  { type: "level", id: "roof-run", name: "屋顶上面", hero: "ximengTeen", intro: "夜里，看守睡得特别沉。牢门没闩，喜灵拉着西蒙就跑。", how: "跟着喜灵走。门关着就等喜灵开，隔得远就抓绳子滑过去，吊筐荡过来了就站进去。别让提灯的守卫照到，烟囱后面能躲。" },
  { type: "talk", bg: "roof", cast: [{ id: "ximengTeen", x: 0.24, face: 1, pose: "sit" }, { id: "xiancai", x: 0.47, face: 1, pose: "sit" }, { id: "xiling", x: 0.74, face: -1 }], lines: [
    { note: "从这儿看得见整座王城，还有城外那座快修好的神殿。灯火一层一层，亮到半空。" },
    { who: "ximengTeen", text: "我爸就是修那个的。上一座。" },
    { who: "xiancai", text: "我知道。" },
    { who: "ximengTeen", text: "你写过？" },
    { who: "xiancai", text: "城门口贴着。「西工，工匠，死于叛乱。」" },
    { who: "ximengTeen", text: "不是叛乱。" },
    { who: "xiancai", text: "……那该写什么？" },
    { who: "ximengTeen", mood: "想了很久", text: "他是去请愿的。" },
    { note: "闲材摸出炭笔，在黑暗里写了几个字。" },
    { who: "xiling", text: "你们两个说话好慢。", set: { xiling: { x: 0.68 } } },
    { who: "xiling", text: "你们以后想干什么？" },
    { who: "ximengTeen", text: "出去。" },
    { who: "xiling", text: "出去干什么？" },
    { who: "ximengTeen", text: "找凯里。" },
    { note: "喜灵手里转来转去的拐杖停了一下。" },
    { who: "xiling", text: "……找到了呢？" },
    { who: "ximengTeen", text: "没想过。" },
    { note: "闲材看了喜灵一眼。她想写点什么，又没有写。" },
    { who: "xiling", mood: "转头问闲材", text: "你呢？你想干什么？" },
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
  { type: "talk", bg: "court", fx: "+pot", cast: [{ id: "ximengTeen", x: 0.2, face: 1 }, { id: "xiancai", x: 0.47, face: 1, pose: "kneel" }, { id: "gaoerdeBare", x: 0.9, face: -1 }], lines: [
    { note: "入冬以后，高尔德咳得厉害。药罐子搬到了院子里。" },
    { who: "ximengTeen", text: "方子是你们森林神殿的。你会煎吧？" },
    { who: "xiancai", text: "……会。" },
    { note: "她盯着那个罐子，像盯着一个犯人。" },
    { note: "半个时辰以后，院子里全是黑烟。", fx: "dark +smoke" },
    { who: "xiling", mood: "捂着鼻子", text: "哇，好厉害的味道！", set: { xiling: { x: 0.34, face: 1 } } },
    { who: "ximengTeen", text: "糊了。" },
    { who: "xiancai", text: "药都是这个颜色。" },
    { who: "ximengTeen", text: "家里没教过你？" },
    { who: "xiancai", text: "教的是别的。" },
    { who: "xiling", text: "教什么呀？" },
    { who: "xiancai", mood: "停了一下", text: "……写字。" },
    { note: "高尔德走过来，把罐子端起来，背过身去，喝得一滴不剩。", set: { gaoerde: { x: 0.76, face: 1 } } },
    { who: "ximengTeen", text: "……怎么样？" },
    { who: "gaoerdeBare", text: "热的。", set: { gaoerde: { face: -1 } } },
    { who: "xiancai", mood: "掏出笔", text: "「药糊了。高尔德说，热的。」", set: { xiancai: { pose: null } } },
    { who: "ximengTeen", text: "这个也写？" },
    { who: "xiancai", text: "今日无事。总得写点什么。" },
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
    { who: "xiling", text: "给你！", set: { xiling: { x: 0.44, face: -1, pose: "give" } } },
    { note: "是闲材那卷纸。哪一队几时换班，哪盏灯几时亮、几时灭，一行一行，写了两年多。" },
    { who: "ximengTeen", text: "……她知道你拿了？", set: { xiling: { pose: null } } },
    { who: "xiling", text: "知道呀。她看着我拿的。" },
    { note: "院子另一头，闲材低着头，在写一卷新的。" },
    { who: "ximengTeen", text: "你不拦？", set: { ximeng: { x: 0.58 }, xiling: { x: 0.36, face: 1 } } },
    { who: "xiancai", mood: "没回头", text: "没人安排我拦。" },
    { who: "ximengTeen", text: "跟我们一起走。" },
    { note: "闲材的笔停住了。" },
    { who: "xiancai", text: "我走了，家里就得换一个人来。" },
    { who: "ximengTeen", text: "我问的是你。" },
    { who: "xiancai", text: "……" },
    { who: "xiancai", mood: "指了指那卷纸", text: "你看得懂？", set: { xiancai: { face: -1 } } },
    { note: "西蒙把纸转过来，又转过去。" },
    { who: "ximengTeen", text: "三角是什么？" },
    { who: "xiancai", text: "第二组灯。" },
    { who: "ximengTeen", text: "方块呢？" },
    { who: "xiancai", mood: "叹了口气，站起来", text: "……照你这么看，看到天亮也出不去。", set: { xiancai: { pose: null } } },
    { who: "xiancai", text: "我背得出来。" },
    { who: "ximengTeen", text: "那就是走。" },
    { who: "xiancai", text: "我说的是，我背得出来。" },
    { who: "xiling", text: "她说走！" },
  ] },
  { type: "level", id: "night-escape", name: "今日无事", hero: "ximengTeen", intro: "闲材走在前面。每盏灯几时亮、几时灭，她都背得出来。", how: "跟着闲材：她跑你就跑，她停你就停。上面那条是她的记录，黄的一段是灯亮着，竖线是现在。板车后面能躲。" },
  { type: "talk", bg: "gate-night", cast: [{ id: "ximengTeen", x: 0.12, face: 1 }, { id: "xiancai", x: 0.3, face: 1 }, { id: "gaoerde", x: 0.86, face: -1 }], lines: [
    { note: "北门。门开着一条缝。" },
    { note: "高尔德站在门边。他看见了西蒙，也看见了闲材。" },
    { note: "他转过身，脸对着墙。", set: { gaoerde: { face: 1 }, xiancai: { x: 0.56 } } },
    { note: "闲材先过去了。西蒙走到一半，停住了。", set: { xiancai: null, ximeng: { x: 0.54 } } },
    { who: "ximengTeen", text: "你会怎么样？" },
    { who: "gaoerde", mood: "没回头", text: "我没看见。" },
    { who: "ximengTeen", text: "……" },
    { who: "gaoerde", text: "路上冷。衣服裹紧。" },
    { note: "西蒙把百衲衣裹紧，从门缝里钻了出去。", set: { ximeng: null } },
    { who: "soldier", mood: "举着灯跑过来", text: "高尔德！刚才看见什么没有？", set: { soldier: { x: 0.34, face: 1 } } },
    { who: "gaoerde", text: "猫。", set: { gaoerde: { face: -1 } } },
    { who: "soldier", text: "……猫？" },
    { who: "gaoerde", text: "挺大两只。" },
    { note: "墙头上，有人「喵」了一声。" },
    { who: "gaoerde", text: "三只。" },
  ] },
  { type: "card", lines: ["西蒙十六岁那年，逃出了新分城。", "闲材和喜灵跟他一起走的。", "城里找了一夜。闲材那天只记了四个字：今日无事。", "过了几天，森林神殿给她回了信，也很短：跟着他。"] },
];

/* ================= 关卡一：屋顶上面 =================
   喜灵在前面带路，四个过不去的地方各有各的办法：
   ① 墙上的小门：喜灵拿拐杖从门缝里把闩挑开；② 晾衣绳：抓住木钩滑到对面（喜灵先滑给你看）；
   ③ 吊筐：自己荡来荡去，荡到跟前的时候站进去；④ 第二扇门：喜灵在门后面逗他，一会儿开一会儿关，开着的时候冲过去。
   地上、屋顶上有提灯的守卫，被照到半秒就算发现。挂在绳子上、坐在筐里的时候没人看得见（巡夜的从来不抬头）。 */
function roofRun(mem) {
  const L = { length: 4320, startX: 130, unarmed: true, noHp: true }, GOAL = 4080;
  const DOORS = [{ x: 690, w: 74, h: 900, solid: true, kind: "tower", door: 0 }, { x: 3330, w: 82, h: 900, solid: true, kind: "tower", door: 1 }];
  L.plats = [
    DOORS[0],
    { x: 1010, w: 66, h: 56, solid: true, kind: "crate" }, { x: 1080, w: 430, h: 112, kind: "roof" },
    { x: 1930, w: 640, h: 112, kind: "roof" },
    { x: 2690, w: 96, h: 72, kind: "sill" }, { x: 3110, w: 110, h: 112, kind: "sill" },
    DOORS[1],
    { x: 3560, w: 70, h: 60, solid: true, kind: "crate" }, { x: 3630, w: 560, h: 116, kind: "roof" },
  ];
  const ROPE = { x0: 1480, x1: 1962, h: 112, dur: 1.15, sag: 14 }, BOX = { x0: 2738, h0: 72, x1: 3150, h1: 112, stay: 1.1, go: 0.65, far: 0.3 }, TEASE = [1.1, 1.2]; /* TEASE：第二扇门开几秒、关几秒 */
  /* 喜灵在哪儿等（第几处 → [x, 离地多高]），和走过去的路 */
  const WAIT = [[634, 0], [1440, 112], [BOX.x0, BOX.h0], [3448, 0], [3900, 116]];
  const PATH = [[], [[830, 0], [985, 0], [1043, 56], [1120, 112], [1440, 112]], [[2540, 112], [2640, 0], [2680, 0], [BOX.x0, BOX.h0]], [[3262, 0], [3448, 0]], [[3520, 0], [3595, 60], [3680, 116], [3900, 116]]];
  const HI = ["这边这边！", "跳不过去的。看我！", "上来上来！", "从这儿过！", "你们看你们看！"], HANG = { fa1: -1.3, fa2: -1.5, ba1: -1.5, ba2: -1.62, fl1: D + 0.15, fl2: D + 0.5, bl1: D + 0.4, bl2: D + 0.8, head: -0.12 };
  const STACKS = [2110, 2290, 2470]; /* 烟囱：站在后面就看不见 */
  const G1 = () => [
    { x: 1200, a: 1130, b: 1560, face: 1, sp: 62 }, { x: 1700, a: 1600, b: 1880, face: -1, sp: 54 },
    { x: 2180, a: 2020, b: 2540, face: 1, sp: 58, h: 112, range: 190 },
    { x: 2800, a: 2620, b: 3000, face: 1, sp: 60 }, { x: 3020, a: 2860, b: 3180, face: -1, sp: 66 },
  ];
  let guards, i, alert, seen, hidden, t, boxT, ride, on, open, knock, joy, word, wordT;
  const mix = (a, b, k) => a + (b - a) * k, tell = (s, sec) => { word = s; wordT = sec; };
  const ropeAt = (k) => { const s = ease(k); return [mix(ROPE.x0, ROPE.x1, s), ROPE.h - ROPE.sag * Math.sin(Math.PI * s)]; };
  const boxU = () => { const a = BOX.stay, b = a + BOX.go, c = b + BOX.far, z = boxT % (c + BOX.go); return ride && ride.n === 2 ? ease(ride.k) : z < a ? 0 : z < b ? ease((z - a) / BOX.go) : z < c ? 1 : 1 - ease((z - c) / BOX.go); }; /* 吊筐荡到哪儿了：0 = 这边，1 = 对面 */
  const boxAt = (u) => [mix(BOX.x0, BOX.x1, u), mix(BOX.h0, BOX.h1, u)];
  L.init = (env) => {
    guards = guardSet(G1, { range: 200 }); alert = 0; seen = null; hidden = false; t = 0; boxT = 0; ride = null; i = mem.i || 0; on = [i > 0, i > 3]; open = on.map(Number); knock = 0; word = null; wordT = 0;
    DOORS.forEach((d, n) => { d.solid = !on[n]; }); joy = { x: WAIT[i][0], h: WAIT[i][1], face: -1, path: [], k: 0, rig: {} }; restore(mem, env, L);
  };
  /* 喜灵：沿着 PATH 一段一段跑，有高低就跳 */
  const go = (env, n) => { joy.slide = null; joy.box = false; if (Math.abs(joy.x - env.P.x) > env.W * 1.3) { joy.x = WAIT[n][0]; joy.h = WAIT[n][1]; joy.path = []; return; } joy.path = PATH[n].slice(); joy.a = [joy.x, joy.h]; joy.k = 0; };
  function joyStep(dt, env) {
    joy.run = false; joy.air = false; const q = joy.path[0];
    if (q) { const [x0, h0] = joy.a, dx = q[0] - x0, dh = q[1] - h0, hop = Math.abs(dh) > 8 ? 18 + Math.max(0, dh) * 0.35 : 0; joy.k = Math.min(1, joy.k + (dt * 330) / Math.max(60, Math.abs(dx))); joy.face = Math.sign(dx) || 1; joy.x = x0 + dx * joy.k; joy.h = h0 + dh * joy.k + hop * 4 * joy.k * (1 - joy.k); joy.run = !hop; joy.air = !!hop; if (joy.k >= 1) { joy.a = q; joy.k = 0; joy.path.shift(); } return; }
    if (joy.slide != null) { joy.slide += dt / ROPE.dur; const p = ropeAt(Math.min(1, joy.slide)); joy.x = p[0] + 26; joy.h = p[1]; joy.face = 1; if (joy.slide >= 1) { joy.slide = null; joy.over = true; tell("抓住钩子，滑过来！", 4); } return; }
    if (i === 1 && !joy.over && env.P.x > 1215 && env.P.y < env.GROUND - 100) { joy.slide = 0; tell("呜——呼！", 1.2); sfx.joy("giggle"); return; }
    if (i === 2) { joy.box = true; const p = boxAt(boxU()); joy.x = p[0] + 19; joy.h = p[1] + 17; }
    joy.face = env.P.x < joy.x ? -1 : 1;
  }
  const arrive = (env, n, x, h) => { if (n <= i) return; i = n; mem.i = n; checkpoint(mem, env, x, h); go(env, n); sfx.joy("giggle"); };
  L.update = (dt, env) => {
    const P = env.P, G = env.GROUND; t += dt; wordT -= dt; if (!ride) boxT += dt; joyStep(dt, env);
    if (i === 0 && !on[0] && P.x > 480) { knock += dt; if (knock > 0.9) { on[0] = true; sfx.land(true); tell("开啦！", 1.6); } } /* ① 挑门闩 */
    const d2 = DOORS[1], want = i > 3 || t % (TEASE[0] + TEASE[1]) < TEASE[0] || (on[1] && P.x > d2.x - 14 && P.x < d2.x + d2.w + 14); /* ④ 一会儿开一会儿关；人在门里就不关 */
    if (want !== on[1]) { on[1] = want; if (P.x > 3040 && i === 3) { sfx.land(!want); tell(want ? "开——啦！" : "关——啦！", 0.95); } }
    DOORS.forEach((d, n) => { d.solid = !on[n]; open[n] = clamp(open[n] + (on[n] ? dt : -dt) * 7, 0, 1); }); pushOut(env, L.plats); if (env.S.lvDone) return;
    if (!ride && P.ground) { const h = G - P.y; if (Math.abs(P.x - ROPE.x0) < 22 && Math.abs(h - ROPE.h) < 8) ride = { n: 1, k: 0 }; else if (Math.abs(P.x - BOX.x0) < 24 && Math.abs(h - BOX.h0) < 8 && boxU() < 0.02) ride = { n: 2, k: 0 }; if (ride) { sfx.dash("tengxi"); if (ride.n === 2) tell("坐稳啦！", 1.2); } }
    if (ride) { /* 挂在绳子上、站在筐里：身子不听自己的 */
      ride.k = Math.min(1, ride.k + dt / (ride.n === 1 ? ROPE.dur : 0.95)); const p = ride.n === 1 ? ropeAt(ride.k) : boxAt(ease(ride.k)); P.x = p[0] - (ride.n === 2 ? 13 * Math.min(1, ride.k * 5) : 0); P.y = G - p[1]; P.vx = 0; P.vy = 0; P.st = "idle"; P.face = 1; P.jumps = 0; P.inv = 0.3; P.ground = ride.n === 2; P.pose = ride.n === 1 ? HANG : null; alert = 0; seen = null; guards.tick(dt, env, true);
      if (ride.k < 1) return; const n = ride.n; ride = null; P.pose = null; P.ground = true; if (n === 2) boxT = BOX.stay + BOX.go; sfx.land(false); arrive(env, n + 1, P.x, p[1]); return;
    }
    hidden = Math.abs(P.y - (G - 112)) < 4 && STACKS.some((x) => Math.abs(P.x - x) < 20);
    seen = guards.tick(dt, env, hidden); alert = seen ? alert + dt / 0.55 : Math.max(0, alert - dt * 0.8);
    if (alert >= 1) { alert = 1; env.shake(6); env.fail("被巡夜的看见了"); return; }
    if (i === 0 && P.x > 792) arrive(env, 1, 800, 0); else if (i === 1 && P.x > 2600) arrive(env, 2, 2610, 0); else if (i === 2 && P.x > 3230) arrive(env, 3, 3230, 0); else if (i < 4 && P.x > 3436) arrive(env, 4, 3450, 0);
    if (P.x > 1090 && P.x < 1460 && P.y < G - 100) checkpoint(mem, env, 1110, 112);
    if (P.x >= GOAL && P.y < G - 100) env.win();
  };
  L.points = [{ name: "起点", x: 130 }, { name: "第一扇门", x: 560, i: 0 }, { name: "晾衣绳", x: 1410, h: 112, i: 1 }, { name: "屋顶二", x: 2000, h: 112, i: 2 }, { name: "吊筐", x: 2700, h: 72, i: 2 }, { name: "第二扇门", x: 3262, i: 3 }, { name: "终点前", x: 3700, h: 116, i: 4 }];
  L.jump = (pt) => { const e = L._env; i = pt.i || 0; ride = null; e.P.pose = null; on[0] = i > 0; e.P.x = pt.x; e.P.y = e.GROUND - (pt.h || 0); joy.path = []; joy.slide = null; joy.over = false; joy.box = false; joy.x = WAIT[i][0]; joy.h = WAIT[i][1]; };
  L.debug = () => ({ alert, hidden, i, t, GOAL, ROPE, BOX, DOORS, TEASE, on, ride, boxU: boxU(), guards: guards.list });
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, T = env.S.time; ctx.save(); ctx.translate(0, G); grad(ctx, W, -G, H - G, [[0, "#0a0e22"], [0.6, "#1b2145"], [1, "#352f58"]]); stars(ctx, W, G, T, 80, 0.8); moon(ctx, W * 0.78, -G * 0.74, 12);
    ctx.save(); ctx.translate(-cam * 0.12, 0); temple2(ctx, W * 0.55 + 260, -34, 1.15, 0.72, "#282542", "#453f60", T, true); ctx.restore();
    ctx.save(); ctx.translate(-cam * 0.25, 0); roofs(ctx, W + L.length * 0.25, -46, "#1a1930", 3, true, T); ctx.restore();
    ctx.save(); ctx.translate(-cam * 0.5, 0); roofs(ctx, W + L.length * 0.5, -4, "#141328", 17, true, T); ctx.restore();
    ctx.fillStyle = "#1c1b2c"; ctx.fillRect(0, 0, W, H - G); ctx.fillStyle = "#39364e"; ctx.fillRect(0, 0, W, 2); ctx.fillStyle = "rgba(255,255,255,0.03)"; for (let k = -1; k < W / 46 + 1; k++) ctx.fillRect(k * 46 - (cam % 46), 8 + (k & 1) * 9, 30, 2); ctx.restore(); box(ctx, env, true);
  };
  L.drawPlat = (ctx, pl, x, y, env) => {
    const G = env.GROUND, T = env.S.time;
    if (pl.kind === "tower") { /* 高墙，中间一扇木门：开了就往里收，门洞里透出灯光 */
      const w = pl.w, k = ease(open[pl.door]), a = x + 9, b = x + w - 9, m = x + w / 2; bricks(ctx, x, -4, x + w, G, "#2b2a40", "#232236", "#37364f", 13, 28); battlement(ctx, x - 6, x + w + 6, 40, "#2b2a40", 12, 10);
      const arch = () => { ctx.beginPath(); ctx.moveTo(a, G); ctx.lineTo(a, G - 72); ctx.quadraticCurveTo(m, G - 112, b, G - 72); ctx.lineTo(b, G); ctx.closePath(); };
      ctx.fillStyle = "#4a4866"; ctx.beginPath(); ctx.moveTo(a - 5, G); ctx.lineTo(a - 5, G - 74); ctx.quadraticCurveTo(m, G - 121, b + 5, G - 74); ctx.lineTo(b + 5, G); ctx.fill(); arch(); ctx.fillStyle = "#0c0a14"; ctx.fill(); ctx.save(); arch(); ctx.clip(); if (k > 0) { glow(ctx, m, G - 44, 62, "255,200,124", 0.75 * k); ctx.fillStyle = `rgba(255,214,150,${0.24 * k})`; ctx.fillRect(a, G - 5, b - a, 5); }
      const dw = (b - a) * (1 - 0.82 * k); ctx.fillStyle = k > 0.5 ? "#4a3220" : "#6b4a2c"; ctx.fillRect(a, G - 104, dw, 104); ctx.fillStyle = "rgba(0,0,0,0.3)"; for (let q = 1; q < 4; q++) ctx.fillRect(a + (dw * q) / 4 - 0.8, G - 104, 1.6, 104); ctx.fillStyle = "#8a6a40"; for (const q of [82, 28]) ctx.fillRect(a, G - q, dw, 5); if (k < 0.3) { ctx.fillStyle = "#c9a878"; ctx.fillRect(m - 15, G - 55, 30, 5); } ctx.restore(); return true;
    }
    if (pl.kind === "crate") { ctx.fillStyle = "#4e3826"; ctx.fillRect(x, y, pl.w, pl.h); ctx.strokeStyle = "#6f5236"; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, pl.w - 4, pl.h - 4); ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + pl.w - 4, G - 4); ctx.stroke(); return true; }
    /* 屋子：墙、窗、瓦顶 */
    const w = pl.w, sill = pl.kind === "sill"; ctx.fillStyle = sill ? "#25243a" : "#211f33"; ctx.fillRect(x + 8, y + 8, w - 16, pl.h - 8); ctx.fillStyle = "#17162a"; for (let k = 0; k < w - 40; k += 74) { const lit = hash(k + pl.x) > 0.5; if (lit) glow(ctx, x + 34 + k, y + 48, 40, "255,196,120", 0.22); ctx.fillStyle = lit ? `rgba(255,208,130,${0.75 + 0.1 * Math.sin(T * 2 + k)})` : "#141326"; ctx.fillRect(x + 26 + k, y + 38, 16, 22); ctx.strokeStyle = "#3b3852"; ctx.lineWidth = 2; ctx.strokeRect(x + 26 + k, y + 38, 16, 22); }
    ctx.fillStyle = "#4a3a55"; ctx.fillRect(x - 6, y, w + 12, 12); ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < w + 12; k += 12) { ctx.moveTo(x - 6 + k + 6, y + 12); ctx.arc(x - 6 + k, y + 6, 6, 0, Math.PI); } ctx.stroke(); ctx.fillStyle = "#64506f"; ctx.fillRect(x - 6, y, w + 12, 2.5);
    return true;
  };
  /* 晾衣绳：两根杆子、一条绳子、几件衣服；peg = 木钩在哪（没人用的时候停在这边） */
  function rope(ctx, env) {
    const { GROUND: G, cam, W } = env, T = env.S.time, a = ROPE.x0 + 8 - cam, b = ROPE.x1 - 4 - cam; if (b < -60 || a > W + 60) return; const top = 208, line = (s) => [mix(a, b, s), G - top + ROPE.sag * Math.sin(Math.PI * s)];
    ctx.strokeStyle = "#5a4430"; ctx.lineWidth = 5; ctx.beginPath(); for (const x of [a, b]) { ctx.moveTo(x, G - ROPE.h); ctx.lineTo(x, G - top - 8); ctx.moveTo(x - 9, G - top + 12); ctx.lineTo(x + 9, G - top - 4); } ctx.stroke();
    ctx.strokeStyle = "#cbb68a"; ctx.lineWidth = 1.8; ctx.beginPath(); for (let s = 0; s <= 1.001; s += 0.1) { const p = line(s); s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
    const who = [ride && ride.n === 1 ? env.P.x - cam : null, joy.slide != null ? joy.x - cam : null].filter((x) => x != null);
    [["#a9b4cc", 24, 36], ["#7f6a8c", 20, 30], ["#c9b98f", 30, 40], ["#6f8a86", 20, 32], ["#b98f7a", 26, 36], ["#a9b4cc", 20, 28]].forEach(([col, w, h], n) => { const p = line(0.13 + n * 0.145), near = who.some((x) => Math.abs(x - p[0]) < 46), q = Math.sin(T * 1.8 + n * 1.7) * 3 + (near ? Math.sin(T * 22 + n) * 9 : 0); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p[0] - w / 2, p[1]); ctx.lineTo(p[0] + w / 2, p[1]); ctx.quadraticCurveTo(p[0] + w / 2 + q * 0.4, p[1] + h * 0.6, p[0] + w / 2 + q, p[1] + h); ctx.lineTo(p[0] - w / 2 + q, p[1] + h - 2); ctx.quadraticCurveTo(p[0] - w / 2 + q * 0.4, p[1] + h * 0.5, p[0] - w / 2, p[1]); ctx.fill(); ctx.fillStyle = "rgba(10,10,26,0.34)"; ctx.fillRect(p[0] - w / 2, p[1], w * 0.35, h * 0.9); });
    const hook = (x) => { const s = clamp((x - a) / (b - a), 0, 1), y = line(s)[1]; ctx.strokeStyle = "#d8a86a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y + 1, 4.6, Math.PI, 0); ctx.moveTo(x, y - 3); ctx.lineTo(x, y + 12); ctx.moveTo(x - 9, y + 12); ctx.lineTo(x + 9, y + 12); ctx.stroke(); }; hook(ride && ride.n === 1 ? env.P.x + 3 - cam : i > 1 ? b - 14 : a + 10); if (joy.slide != null) hook(joy.x + 3 - cam);
  }
  /* 吊筐：滑轮挂在斜着的绳子上，筐子跟着荡；back = 先画人后面那一半 */
  function box(ctx, env, back) {
    const { GROUND: G, cam, W } = env, T = env.S.time, a = BOX.x0 - 34 - cam, b = BOX.x1 + 46 - cam; if (b < -60 || a > W + 60) return; const [bx, bh] = boxAt(boxU()), x = bx - cam, y = G - bh, ya = G - BOX.h0 - 128, yb = G - BOX.h1 - 104, wy = mix(ya, yb, (x - a) / (b - a)) + 4, sw = Math.sin(T * 2.6) * 2;
    if (back) { ctx.strokeStyle = "#5a4430"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(a, G - BOX.h0); ctx.lineTo(a, ya - 6); ctx.moveTo(b, G - BOX.h1 + 12); ctx.lineTo(b, yb - 6); ctx.stroke(); ctx.strokeStyle = "#cbb68a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a, ya); ctx.quadraticCurveTo((a + b) / 2, (ya + yb) / 2 + 8, b, yb); ctx.stroke(); ctx.fillStyle = "#8a6a40"; ctx.beginPath(); ctx.arc(x, wy, 6, 0, 7); ctx.fill(); ctx.strokeStyle = "#a88f62"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, wy + 4); ctx.lineTo(x - 31 + sw, y - 26); ctx.moveTo(x, wy + 4); ctx.lineTo(x + 31 + sw, y - 26); ctx.stroke(); ctx.fillStyle = "#4a3822"; ctx.beginPath(); ctx.ellipse(x + sw * 0.6, y - 26, 31, 5.5, 0, 0, 7); ctx.fill(); return; }
    ctx.fillStyle = "#8f7244"; ctx.beginPath(); ctx.moveTo(x - 31 + sw, y - 26); ctx.quadraticCurveTo(x + sw, y - 16, x + 31 + sw, y - 26); ctx.lineTo(x + 25, y + 3); ctx.quadraticCurveTo(x, y + 8, x - 25, y + 3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#6a522e"; ctx.lineWidth = 1.4; ctx.beginPath(); for (let q = -2; q <= 2; q++) { ctx.moveTo(x + q * 11 + sw, y - 21 + Math.abs(q)); ctx.lineTo(x + q * 9.4, y + 5); } ctx.moveTo(x - 28, y - 11); ctx.quadraticCurveTo(x, y - 2, x + 28, y - 11); ctx.stroke(); ctx.strokeStyle = "#c2a066"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 31 + sw, y - 26); ctx.quadraticCurveTo(x + sw, y - 16, x + 31 + sw, y - 26); ctx.stroke();
  }
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W } = env, T = env.S.time, P = env.P; rope(ctx, env); guards.draw(ctx, env, seen, alert);
    for (const sx of STACKS) { /* 烟囱：挡在人前面 */ const x = sx - cam; if (x < -60 || x > W + 60) continue; const y = G - 112; bricks(ctx, x - 23, y - 62, x + 23, y + 3, "#3a3046", "#30273b", "#4a3e58", 9, 18); ctx.fillStyle = "#4f425e"; ctx.fillRect(x - 27, y - 67, 54, 7); for (let k = 0; k < 3; k++) { const q = (T * 0.16 + k / 3 + sx) % 1; ctx.fillStyle = `rgba(150,146,176,${0.2 * (1 - q)})`; ctx.beginPath(); ctx.arc(x + Math.sin(q * 5 + k) * 8, y - 70 - q * 60, 5 + q * 10, 0, 7); ctx.fill(); } }
    const x = joy.x - cam, poke = i === 0 && !on[0] && knock > 0, idle = !joy.run && !joy.air && joy.slide == null && !joy.box; /* 喜灵 */
    if (x > -80 && x < W + 80) { const y = G - joy.h - (idle && !poke ? Math.abs(Math.sin(T * 4.2)) * 6 : 0); man(ctx, "xiling", x, y, { face: poke ? 1 : joy.face, anim: T, rig: joy.rig, st: joy.air || joy.slide != null ? "jump" : joy.run ? "run" : "idle", vx: joy.run ? 300 : 0, air: joy.air || joy.slide != null, pose: joy.slide != null ? HANG : joy.box ? "seat" : poke ? { fa1: 0.35 + 0.12 * Math.sin(T * 16), fa2: 0.1, ba1: 0.7, ba2: 0.3, lean: 0.2 } : null }); const s = wordT > 0 ? word : joy.path.length || joy.slide != null ? null : poke ? "闩在里面。等一下下！" : i === 1 && joy.over ? "抓住钩子，滑过来！" : i === 2 && boxU() > 0.05 ? "呜——呼！" : HI[i]; say(ctx, clamp(x, 70, W - 70), y - 88, s, wordT > 0 ? clamp(wordT * 4, 0, 1) : clamp((460 - Math.abs(P.x - joy.x)) / 120, 0, 1)); }
    box(ctx, env, false); const gx = 3990 - cam; if (gx < W + 80) man(ctx, "xiancai", gx, G - 116, { face: 1, anim: T, pose: "sit" });
  };
  L.drawOver = (ctx, env) => vignette(ctx, env.W, env.H, 0.45, alert);
  L.hud = (ctx, env) => {
    const x = env.P.x, s = ride ? "抓稳了" : hidden ? "躲好了。等他走开" : i === 0 ? "墙上有扇小门，等喜灵把闩挑开" : i === 1 ? (x < 1080 ? "跳上箱子，再上屋顶" : "走到杆子底下，抓住木钩滑过去") : i === 2 ? (x < 2600 ? "烟囱后面能躲，等他走开再过" : "吊筐荡到跟前的时候站进去") : i === 3 ? "门开着的时候冲过去" : "";
    banner(ctx, env, i > 3 ? "上来吧" : "跟着喜灵", s || "别被提灯照到"); progress(ctx, env, (x - 130) / (GOAL - 130), "#ffe08a"); alertBar(ctx, env, alert);
  };
  return L;
}

/* ================= 关卡二：今日无事 =================
   塔上的灯分三组（●▲■），照闲材记录的节拍亮和灭：一拍 1.5 秒，四拍一轮。画面上方那条就是记录，竖线是现在。
   灯亮着的时候站在下面会被发现；板车后面能躲，两盏灯中间那条缝也照不到。最后一段灯连成一片，灭一盏跑一段。
   闲材跑在前面（她背得出来）：先算好这一段跑过去、后面的人晚半秒多跟上来也照不到，才动身；停在板车后面的时候会等西蒙。 */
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
  /* 闲材停的地方：板车后面、两盏灯中间；cart = 会在这儿等人 */
  const STOPS = [[470, 1], [890, 1], [1370, 1], [1690, 0], [2080, 1], [2516, 1], [2942, 1], [3270, 0], [3520, 0], [3770, 0], [4020, 0], [4270, 0], [4530, 0], [GOAL + 24, 1]], RUN = 215, LATE = 0.55;
  const BLOCK = [[728, 56, 46], [1210, 60, 74], [1940, 70, 96], [2417, 54, 46]]; /* 路上的箱子和矮墙：[中间, 多宽, 多高] */
  const jumpH = (x) => { let h = 0; for (const [c, w, b] of BLOCK) { const q = Math.abs(x - c) / (w / 2 + 46); if (q < 1) h = Math.max(h, (b + 24) * (1 - q * q)); } return h; };
  let t, alert, seen, hidden, lampHit, her;
  L.init = (env) => { t = 0; alert = 0; seen = null; hidden = false; lampHit = null; guard = guardSet(() => [{ x: 1960, a: 1990, b: 2330, face: 1, sp: 60, range: 190 }], { range: 190 }); restore(mem, env, L);
    const x = env.P.x, n = STOPS.findIndex((q) => q[0] >= x - 30); her = { x: x > 200 ? STOPS[n][0] : 172, n: x > 200 ? n : -1, run: false, rig: {}, word: "跟着我。", wt: 2.4, look: 0 }; };
  let guard;
  const beatAt = (q) => Math.floor(q / BEAT) % 4, on = (g, q = t) => !!ON[g][beatAt(q)];
  /* 从 x 跑到 to 会不会被灯照到、被那个巡逻的看见（晚 LATE 秒跟上来的人也算进去） */
  function clear(x, to) {
    const g = { ...guard.list[0] }, T = (to - x) / RUN, st = 0.05, gs = []; for (let q = 0; q <= T + LATE + st; q += st) { gs.push([g.x, g.face]); if (g.wait > 0) { g.wait -= st; if (g.wait <= 0) g.face *= -1; } else { g.x += g.face * g.sp * st; if (g.x >= g.b && g.face > 0) { g.x = g.b; g.wait = 1.3; } else if (g.x <= g.a && g.face < 0) { g.x = g.a; g.wait = 1.3; } } }
    for (const late of [0, LATE]) for (let q = 0, i = Math.round(late / st); q <= T; q += st, i++) { const z = x + RUN * q; if (LAMPS.some((l) => z > l.x + 12 && z < l.x + l.w - 12 && on(l.g, t + late + q))) return false; const s = gs[i]; if (s && q > 0.15 && q < T - 0.1) { const dx = z - s[0] - s[1] * 16, dy = jumpH(z) - 28, d = Math.hypot(dx, dy); if (d < 46 || (d < 200 && dx * s[1] > 0 && Math.abs(Math.atan2(dy, Math.abs(dx))) < 0.46)) return false; } }
    return true;
  }
  function lead(dt, env) {
    const P = env.P, next = STOPS[her.n + 1], here = STOPS[her.n]; her.wt -= dt;
    if (her.run) { her.x = Math.min(next[0], her.x + RUN * dt); if (her.x >= next[0]) { her.run = false; her.n++; her.look = 0; if (next[1] && her.n < STOPS.length - 1) { her.word = "等。"; her.wt = 1.1; } if (her.n === STOPS.length - 1) { her.word = "到了。"; her.wt = 9; } } return; }
    if (!next) return; const cart = !here || here[1]; if (cart && P.x < her.x - 96) return; /* 等他跟上来 */
    if (P.x > next[0] + 60 && Math.abs(P.x - her.x) > env.W * 0.8) { her.n++; her.x = next[0]; return; } /* 他自己跑到前面去了 */
    her.look -= dt; if (her.look > 0) return; her.look = 0.1; if (!clear(her.x, next[0])) return; her.run = true; if (cart) { her.word = her.n < 0 ? "跟着我。" : next[0] === 3270 ? "这一段，灭一盏跑一段。" : "现在。"; her.wt = next[0] === 3270 ? 2.6 : 0.9; }
  }
  L.update = (dt, env) => {
    const P = env.P, G = env.GROUND; t += dt; pushOut(env, L.plats); lead(dt, env); if (env.S.lvDone) return;
    const spot = P.ground && P.y >= G - 1 ? HIDE.find((q) => Math.abs(P.x - q.x) < q.w / 2 - 6) : null; hidden = !!spot; if (spot && spot.x > 500) checkpoint(mem, env, spot.x);
    lampHit = hidden ? null : LAMPS.find((l) => on(l.g) && P.x > l.x + 14 && P.x < l.x + l.w - 14) || null; seen = guard.tick(dt, env, hidden);
    alert = lampHit || seen ? alert + dt / 0.5 : Math.max(0, alert - dt * 0.9);
    if (alert >= 1) { alert = 1; env.shake(6); env.fail(lampHit ? "被塔上的灯照到了" : "被士兵发现了"); return; }
    if (P.x >= GOAL) env.win();
  };
  L.points = [{ name: "起点", x: 120 }, ...HIDE.slice(1).map((q, n) => ({ name: `第 ${n + 2} 辆板车`, x: q.x })), { name: "北门前", x: 4600 }];
  L.jump = (pt) => { const e = L._env; e.P.x = pt.x; e.P.y = e.GROUND; const n = STOPS.findIndex((q) => q[0] >= pt.x - 30); her.n = pt.x > 200 ? n : -1; her.x = pt.x > 200 ? STOPS[n][0] : 172; her.run = false; };
  L.debug = () => ({ t, alert, hidden, LAMPS, HIDE, on, BEAT, GOAL, guard: guard.list, her, STOPS });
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
    const hx = her.x - cam, hh = jumpH(her.x); if (hx > -60 && hx < W + 60) { const stay = !her.run, cart = STOPS[her.n] && STOPS[her.n][1] && her.n < STOPS.length - 1; man(ctx, "xiancai", hx, G - hh, { face: stay && env.P.x < her.x - 30 ? -1 : 1, anim: T, rig: her.rig, st: hh > 3 ? "jump" : her.run ? "run" : "idle", vx: her.run ? RUN : 0, air: hh > 3, pose: stay && cart ? "crouch" : null }); say(ctx, clamp(hx, 60, W - 60), G - hh - 92, her.word, clamp(her.wt * 4, 0, 1)); }
    for (const q of HIDE) { /* 板车：挡在人前面 */ const x = q.x - cam; if (x < -90 || x > W + 90) continue; const w = q.w; ctx.fillStyle = "#4a3624"; ctx.fillRect(x - w / 2, G - 46, w, 26); ctx.fillStyle = "#6a4e32"; ctx.fillRect(x - w / 2, G - 46, w, 4); ctx.fillStyle = "#7d7250"; ctx.beginPath(); ctx.ellipse(x, G - 46, w * 0.46, 15, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = "#94885e"; ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = 0; k < 9; k++) { const a = x - w * 0.4 + k * w * 0.1; ctx.moveTo(a, G - 47); ctx.lineTo(a + (hash(k + q.x) - 0.5) * 12, G - 58 - hash(k) * 6); } ctx.stroke(); for (const d of [-0.28, 0.28]) { ctx.strokeStyle = "#2c2018"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + d * w, G - 13, 12, 0, 7); ctx.stroke(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + d * w - 11, G - 13); ctx.lineTo(x + d * w + 11, G - 13); ctx.moveTo(x + d * w, G - 24); ctx.lineTo(x + d * w, G - 2); ctx.stroke(); } }
    ctx.fillStyle = "rgba(236,241,255,0.75)"; for (let k = 0; k < 46; k++) { const q = (T * (0.06 + hash(k) * 0.06) + hash(k + 20)) % 1; ctx.fillRect((((hash(k + 1) * W * 1.3 + T * 9 - cam * 0.6) % (W * 1.3)) + W * 1.3) % (W * 1.3) - W * 0.15, q * H, 1.8, 1.8); } /* 开春的小雪 */
  };
  L.drawOver = (ctx, env) => vignette(ctx, env.W, env.H, 0.5, alert);
  L.hud = (ctx, env) => { /* 闲材的记录：三行，往左走 */
    const W = env.W, q = hudPos(env), w = Math.min(330, W - 128), x = q.short ? q.x : W < 700 ? 12 : W / 2 - w / 2, y = q.y - (q.short ? 14 : 66), SPAN = 7.5, px = (w - 30) / SPAN; ctx.save(); ctx.fillStyle = "rgba(240,226,190,0.94)"; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, 60, 5); else ctx.rect(x, y, w, 60); ctx.fill(); ctx.fillStyle = "#6a5638"; ctx.font = "11px 'Songti SC',serif"; ctx.textAlign = "left"; ctx.fillText("闲材的记录", x + 8, y + 12);
    ["a", "b", "c"].forEach((g, r) => { const ly = y + 18 + r * 13; ctx.fillStyle = "#4a3a24"; ctx.font = "bold 12px system-ui"; ctx.fillText(SIGN[g], x + 8, ly + 10); ctx.fillStyle = "rgba(60,44,24,0.16)"; ctx.fillRect(x + 26, ly, w - 32, 11); ctx.save(); ctx.beginPath(); ctx.rect(x + 26, ly, w - 32, 11); ctx.clip(); for (let b = 0; b < SPAN / BEAT + 2; b++) { const z = (Math.floor(t / BEAT) + b) * BEAT; if (ON[g][Math.floor(z / BEAT + 0.01) % 4]) { ctx.fillStyle = "#e8a92c"; ctx.fillRect(x + 26 + (z - t) * px, ly, BEAT * px + 0.6, 11); } } ctx.restore(); });
    ctx.fillStyle = "#a02c20"; ctx.fillRect(x + 25, y + 15, 2.4, 43); ctx.restore();
    const dy = q.short ? 42 : 0; ctx.font = "12px system-ui"; ctx.textAlign = q.al; ctx.fillStyle = "rgba(243,230,200,0.9)"; ctx.fillText(env.P.x > 2860 ? "● ▲ ■ ■ ● ▲：灭一盏，跑一段，停在两盏灯中间" : hidden ? "躲好了。闲材跑，你就跟着跑" : "跟着闲材：她跑你就跑，她停你就停", q.x, y + 78);
    progress(ctx, env, (env.P.x - 120) / (GOAL - 120), "#bcd0ff", 0, dy); alertBar(ctx, env, alert, dy); };
  return L;
}

export const levels = { "roof-run": testable(roofRun), "night-escape": testable(nightEscape) };
