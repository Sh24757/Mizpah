// 可操控角色表。以后加“获取角色”系统时，在这里加新角色就行：
// 每个角色有自己的数值、配色和技能名；price 是用源晶解锁的价格（0 = 初始就有）。
// 新角色想要完全不同的招式，可以在 game.js 的 MOVES 里按 id 加一套。

import { tune, byId } from "./tune.js?v=1798648034";

export const CURRENCY = { name: "源晶", icon: "◆" };
/* 曙光：比源晶难拿的货币（2026-12-25，站长要的），记在玩家存档的 dawn 里。win：老街区打完整整十夜，哪个难度给几个，每打完一次都给，这是唯一的来路，源晶买不到（站长要它稀有）；rate：反过来 1 个能换多少源晶。
   只收曙光的角色写 dawn: 几个（不写 price），只收曙光的皮肤在 skins.js 的 SKIN_PRICE 里写 { dawn: 几个 }。改名字、图标只改这一行 */
export const DAWN = { name: "曙光", icon: "✦", rate: 50000, win: { normal: 1, hard: 10, abyss: 20 } };
/* 整万的写成「10万」，零太多看着累 */
export const wan = (n) => (n >= 10000 && n % 1000 === 0 ? n / 10000 + "万" : String(n));
export const gemSay = (n) => (wan(n) === String(n) ? n + " " : wan(n)) + CURRENCY.name; /* 一句话里：6000 源晶、10万源晶 */
/* 一个价格：数字 = 源晶，{ dawn: n } = 只收曙光。key 存档里的字段；tag 标价（◆6000）；say 一句话里怎么说（6000 源晶、5 个曙光） */
export function costOf(v) {
  if (v && v.quest) return { n: 0, key: "quest", name: "任务", tag: "做任务拿", say: "做任务" }; /* 不卖的 */
  const light = !!(v && v.dawn), n = light ? v.dawn : v || 0, cur = light ? DAWN : CURRENCY;
  return { n, key: light ? "dawn" : "crystals", name: cur.name, tag: cur.icon + wan(n), say: light ? `${n} 个${cur.name}` : gemSay(n) };
}
export const heroCost = (c) => costOf(c.dawn ? { dawn: c.dawn } : c.price);

export const CHARACTERS = [
  {
    id: "lenie",
    name: "最初的乐尼",
    initial: "乐",
    title: "破魔者",
    era: "不死长夜",
    price: 0,
    desc: "在不死长夜中醒来的孩子。孩子的心智，拿着不属于这个心智的力量。手里那把剑能斩断被强行维持的东西。",
    stats: { hp: 120, atk: 12, speed: 240, jump: 560 },
    colors: { cloak: "#3b3545", cloakDark: "#25202d", skin: "#efd6b4", hair: "#c9c2b4", blade: "#ece6d6", glow: "#ffd27a" },
    skill: { name: "破魔", desc: "对手 6 秒内不能放大招（闯关里：清掉场上的弹，长夜之影 6 秒内放不了招）；离得近的还会被震开一下。普攻打中 9 下攒满一次。" },
    passive: { name: "破魔斩", desc: "普攻打中两下，就存下一记破魔斩（5 秒内有效）：下一刀放出一道新月斩，贯穿、没有控制，打中也攒大招。普攻要打中才算数，空挥不算。重击也会同时放出一道新月斩，这一道有控制（把人打飞）。空中按住攻击：停在空中蓄力（最多 3 秒），按着攻击键往哪边拖就朝哪边（8 个方向；不拖就用摇杆或面朝方向），松手朝那边放出带控制的新月斩。" },
    sealSkill: true,  // 大招 = 破魔
    autoWave: true,   // 普攻连续打中两下，第三刀放出新月斩（没有控制）
    energy: { hit: 100 / 9, heavy: 25, max: 100 },
    noRegen: true, // 不回血（闯关里几秒不挨打的自动回血也没有）
    // 快节奏竞技，靠伤害和速度取胜
    style: "swift", look: "kid",
    resist: 0.10, // 伤害抗性：受到的伤害 -10%
    styleDesc: "剑士：出招不锁身，边走边砍，随时跳、随时闪。竞技场里普攻打中让人僵 0.2 秒、往后滑一点（连吃 3 下以后只掉血）；重击和大招能把人打飞。普攻打中两下后，第三刀放出一道新月斩（贯穿、没有控制）。闪攻：闪避途中按攻击会冲着砍一刀，闪过去碰到敌人也有伤害。不回血，伤害和速度更高。受到伤害 -10%。"
  },
  {
    id: "weijie",
    name: "未结",
    title: "不死先生",
    era: "第二纪元",
    price: 0,
    desc: "莉鸣收养院里的孩子。莉鸣给他取名未结，希望他永不结束；她不知道，这个孩子本来就死不了。",
    stats: { hp: 80, atk: 15, speed: 230, jump: 560 },
    colors: { cloak: "#2f5d9c", cloakDark: "#1f3f6e", skin: "#f1d9b8", hair: "#e8e1cf", blade: "#e6eefa", glow: "#9fd1ff" },
    skill: { name: "第二条命", desc: "第一次放：存下第二条命，下次被打死时原地满血站起来（一局只有一次）。之后再放：强化自身 3 秒，伤害 ×1.5、移速 ×1.25。普攻打中 14 下攒满一次。" },
    passive: { name: "永不结束", desc: "普攻挥一刀，打出三段伤害。每刀打中回 8 点血（三段只算一次，闪攻那一刀不回）；几秒没挨打也会慢慢回血。" },
    lifesteal: 8,
    energy: { hit: 100 / 14, heavy: 20, max: 100 }, // 普攻打中 14 下攒满一次
    multiHit: 3,      // 普攻（含空中斩、冲刺斩）分 3 段，总伤害不变
    lifeSkill: true,
    noAutoHeavy: true, // 不存重击（两下普攻后不会自动变重击）  // 大招：第一次存第二条命，之后是 3 秒强化
    // 灵动型：按下立刻出招，出招时能走、能转身、能跳，随时可以取消
    style: "swift", look: "kid",
    resist: 0.15, // 伤害抗性：受到的伤害 -15%
    styleDesc: "剑士：出招不锁身，边走边砍，随时跳、随时闪。竞技场里普攻打中让人僵 0.2 秒、往后滑一点（连吃 3 下以后只掉血）；重击和大招能把人打飞。血少、伤害高，普攻一刀三段伤害、不存重击，每刀打中回 8 血。闪攻：闪过去碰到敌人就有伤害，闪避途中按攻击会冲着砍一刀。受到伤害 -15%。"
  },
  {
    id: "selians",
    name: "塞连斯",
    title: "沉默骑士",
    era: "不死长夜",
    price: 0,
    desc: "在不死长夜里带着乐尼的骑士，从不说话，总戴着头盔。没人知道头盔底下是谁。",
    stats: { hp: 165, atk: 10, speed: 195, jump: 520 },
    colors: { cloak: "#4a4f5c", cloakDark: "#2c3038", skin: "#8c919c", hair: "#5d626e", blade: "#f0f2f6", glow: "#ffd9a0" },
    skill: { name: "静默之誓", desc: "2.5 秒霸体并锁血：挨打仍掉血，但血不会掉到 1 以下，也不会被打断或打飞。举剑后向前劈出一道近距离冲击，伤害为攻击力的 2 倍；劈落前接其他动作会放弃这一刀。普攻打中 6 下或重击打中 2 下攒满一次，最多只能存一次。" },
    energy: { hit: 100 / 6, heavy: 50, max: 100 }, // 2026-12-14：大招加了锁血，最多只存一次
    passive: { name: "无言的护卫", desc: "普攻挥剑时不会被打断（霸体）。重击连砍三下，每下和普攻一样伤害，但重击时没有霸体。重击三下全部打中，获得自身最大生命 10% 的护盾，持续 5 秒。" },
    heavyShield: 0.10, // 重击三下全中：护盾 = 最大生命 × 10%
    // 重剑型：出招有后摇、定住身子，但伤害高、范围大、击退远
    style: "heavy", look: "knight",
    moveMul: { t: 1.45, dmg: 1.75, rx: 1.3, ry: 1.15, kb: 1.45 },
    resist: 0.05, // 伤害抗性：受到的伤害 -5%
    styleDesc: "重装：起手慢，但一下顶别人两下、挥剑霸体，挥完很快就能接下一下；按住攻击是三连重砍；大招开 2.5 秒霸体。受到伤害 -5%。伤害 +30%，血越少后摇越短（两成血时少一半）。忍斗里：前后判定更宽，出招会往对手那条线挪一点，跑快 10%。"
  },
  {
    id: "ximeng",
    name: "西蒙",
    initial: "西",
    title: "放不下的人",
    era: "第二时代",
    price: 5000,
    desc: "对朋友几乎什么都能容，对凯里却一点都没忘。话少，心里有数，最后一箭射杀了凯里。",
    stats: { hp: 85, atk: 11, speed: 205, jump: 540 },
    colors: { cloak: "#3d5a3a", cloakDark: "#273b26", skin: "#e9cfa9", hair: "#543c2b", blade: "#e8dcc0", glow: "#a8e07a" },
    skill: { name: "放不下的一箭", desc: "按住蓄力（最多 1 秒），松手射出一支贯穿、会追踪的重箭，闪避躲不掉（闪到一半会被打断），把人远远打飞（伤害不高）；射出那一下还会把身边的人震开，自己也被后坐力往后推开一大段，用来保命。蓄得越久飞得越快。普攻打中 15 下攒满一次。" },
    passive: { name: "记仇", desc: "挨打之后 4 秒内，射出的箭伤害 +20%。" },
    grudge: { t: 4, add: 0.2 }, // 被动：挨打后 t 秒内伤害 +add
    bowSkill: true,   // 大招：蓄力重箭 + 后坐力
    weapon: "bow",
    noAutoHeavy: true,
    energy: { hit: 100 / 15, heavy: 15, max: 100 }, // 普攻打中 15 下攒满
    style: "ranged", look: "kid",
    resist: 0.05,
    styleDesc: "射手：点攻击自动朝最近的对手射箭，按住攻击拖动可以自己瞄；三连射，第三箭更重。按住攻击 = 跳步射击：往后跳开（摇杆 / 方向键往哪推就往哪跳，往上推就往上跳），同时射一箭，5 秒一次，冷却中按住就是普通射箭（跳射打中会把人击退）；走路、空中都能用，空中没按方向就直接往上跳。每次空中第一下跳步会往上弹、还回一次空中跳（跳、二段跳、跳步、再跳 = 四连跳），同一次空中再跳步就不往上弹了，只会顿一下再往下掉。拖着攻击键按住：箭一直朝拖的方向射，人往反方向跳（往下射就往上跳）。拖着攻击键按住超过 0.35 秒再松手，也是跳步射击，箭朝拖的方向。射箭时走得慢。箭有飞行时间，对手能闪能躲。血少，怕被贴身。受到伤害 -5%。"
  },
  {
    id: "xiancai",
    name: "闲材",
    initial: "闲",
    title: "探子",
    era: "第二时代",
    price: 5000,
    desc: "送进凯里王城的质子，也是众多探子中的一个。一辈子都是被安排的人，做事谨慎；唯一一次自己做主，是烧掉记录、替西蒙赴死。",
    stats: { hp: 60, atk: 15, speed: 250, jump: 570 },
    colors: { cloak: "#574064", cloakDark: "#35263e", skin: "#f0d8bc", hair: "#30264a", blade: "#d8dde6", glow: "#ff9a5c" },
    skill: { name: "焚卷", desc: "把对手身上的蜡烛一次烧光：身边燃起火焰，蜡烛越多伤害越高，烧满 5 根还会让对手眩晕 1 秒。每根蜡烛把自己 10% 的最大生命转成护盾（5 根 = 50%；残血也能拿满盾，血最多扣到剩 1 点）。放完立刻重置遁地（可以连着遁两次），之后 3 秒「果断」：出刀更快、不会被打断。普攻打中 10 下攒满一次。烧完之后对手身上还会着 4 秒烈火，蜡烛越多烧得越旺。" },
    passive: { name: "记录", desc: "普攻打中、从地下钻出来打中，都会在对手身上点一根蜡烛（记下一笔），最多 5 根，对手头上看得到。打中还会点着对手，灼烧 2.5 秒（持续伤害，霸体挡不住）。大招会把蜡烛全部烧掉。" },
    recorder: 5,      // 被动：最多记 5 笔
    burnSkill: true,  // 大招：焚卷
    burrow: true,     // 重击 = 遁地
    bladeLen: 34,     // 短刀
    noAutoHeavy: true,
    energy: { hit: 10, heavy: 20, max: 100 },
    moveMul: { t: 0.85, dmg: 0.62 }, // 普攻一刀 13
    recover: 0.6,     // 普攻后摇多 0.6 秒：她靠技能打伤害，普攻只是点蜡烛（果断期间也跟着快 30%）
    style: "swift", look: "kid",
    resist: 0,
    styleDesc: "刺客：双短刀，普攻后摇稍长（靠技能打伤害，普攻主要用来点蜡烛），跑得最快，但血非常少。闪攻：闪过去碰到敌人就有伤害，闪避途中按攻击会冲着砍一刀。按住攻击 = 遁地：钻进地下，无敌、移动比跑还快（用来摸到人身边）、慢慢回血，随时可以钻出来，钻出来那一下会把身边的人顶飞，自己得到 10% 护盾（出来后 3 秒才能再钻，最多在地下待 2 秒）。"
  },
  // 以后的新角色加在这里（上一个角色的 } 后面要有逗号），例如：
  {
    id: "yanxin",
    name: "岩心",
    title: "六子 · 恒定",
    era: "原初生命时代",
    price: 5500,
    desc: "六子之一，权柄是「恒定」。像山一样立着，什么都推不动他。",
    stats: { hp: 210, atk: 9, speed: 165, jump: 470 },
    colors: { cloak: "#675149", cloakDark: "#4a3b3c", skin: "#e6b388", hair: "#6a3f29", blade: "#d3c9bf", glow: "#e8d8a8" },
    skill: { name: "恒定", desc: "2 秒不可选中：任何攻击和效果都碰不到他（对面打他照样能攒大招），但这段时间不能移动、不能跳和闪。结束后得到自身最大生命 5% 的护盾。恒定期间被动「不动如岩」一直是满的，结束后 3 秒才开始掉。普攻打中 7 下攒满一次。" },
    energy: { hit: 100 / 7, heavy: 25, max: 100 },
    passive: { name: "不动如岩", desc: "头顶有一条被动条：打中敌人、被敌人打，都会涨。条越满减伤越高，满了减伤 20%。3 秒没交手会慢慢掉。" },
    stone: { ult: 2, shield: 0.05, deal: 8, take: 10, emp: 2, empCd: 1, empDmg: 1.6, empRec: 2 },
    style: "heavy",
    moveMul: { t: 1.3, dmg: 1.5, rx: 1.15, ry: 1.1, kb: 1.6 },
    styleDesc: "重装：血厚、走得慢，普攻起手慢但沉，挥完很快就能接下一下，出手到后摇都是霸体（别的重剑只有挥剑那一下霸体）。按住攻击 = 自动强化并挥剑，收招后继续按住就接下一刀，松手停止连发。强化普攻伤害更高、没有控制、后摇 2 秒，打中直接刷新大招。打得越久越硬。伤害 +30%；血越少伤害越高（两成血时再 +40%），后摇越短（两成血时少一半）。忍斗里：前后判定更宽，出招会往对手那条线挪一点，跑快 10%。"
  },
  {
    id: "chaolin", name: "潮琳", initial: "潮", title: "六子 · 引潮者", era: "原初生命时代",
    price: 5500, tide: true, style: "swift",
    desc: "参与治水的六子之一。用玉头潮杖引水、借流改变敌人的站位。",
    stats: { hp: 95, atk: 10, speed: 212, jump: 520, airJump: 610 },
    colors: { cloak: "#43877b", cloakDark: "#2a5f5c", skin: "#f0c39b", hair: "#235062", blade: "#b2e2bd", glow: "#7fe5cf" },
    energy: { hit: 100 / 6, heavy: 0, line: 25, max: 300 },
    noAutoHeavy: true, bladeLen: 25,
    skill: { name: "开渠", desc: "立即向指定的一个方向推出潮浪，对前方敌人造成伤害并击退，潮浪推到头会留下一个水潭。放完可立刻行动；1.5 秒内按闪避，直接穿到这个水潭，算一次水潭传送（连线伤害、回溯回血）。最多存三格，每格需要普攻命中六次或水线命中四次。" },
    passive: { name: "归潮", desc: "每回合一次。受到致命伤时，若场上还有自己的水潭，回到最近的一个并恢复 20% 最大生命。" },
    styleDesc: "法师：轻点攻击发射远程水弹，每 0.5 秒能放一发。拖动攻击键可在当前画面和施法距离内选择水潭落点，松手发射重击，造成范围伤害并留下水潭，最多两个，敌人的空中下砸能清除；重击冷却 1.5 秒。碰到水潭会自动传到另一个，并沿两潭连线造成 20 点基础伤害；传送后 2 秒内踩进水潭不会再传送（忍斗里 1 秒，站在水潭里冷却一好就自动传）。忍斗里水弹伤害 +15%、更容易打中，大招攒得快 30%。穿越水潭时回溯：回复最近 3 秒内受到的最大一次伤害（同一下只能回一次）。传送后，走出水潭再回来，或在潭上起跳再下拉落地，都能再次触发。瞄准时，一条虚线从最早还在场的水潭连到预计落点。二段跳更高，空中下拉可压杖砸地。"
  },
  {
    id: "tengxi", name: "藤希", initial: "藤", title: "六子 · 延续", era: "原初生命时代",
    price: 6000, style: "swift",
    desc: "六子之一，权柄是「延续」。性子跳脱爱冒险，治水时追着一朵云跑；她通过考验靠的就是跑得快。",
    stats: { hp: 100, atk: 10, speed: 215, jump: 540 },
    colors: { cloak: "#4f8a52", cloakDark: "#2f5a35", skin: "#efd2b0", hair: "#3b2a1e", blade: "#a8d98a", glow: "#bff0a8" },
    energy: { hit: 100 / 8, heavy: 25, max: 100 },
    noAutoHeavy: true, bladeLen: 30,
    chain3: true,     // 普攻三连（别的灵动型只有两下来回）
    wind: { gain: 40, decay: 30, hurtDecay: 60, hitLoss: 20, hold: 1, spd: 0.5, dmg: 0.5, pass: 50, chaseCd: 3, chaseSpd: 900, chaseMin: 120, chaseMax: 440, chaseDamage: 20, wallDmg: 0.8, wallStun: 0.6, ride: 5, rideCd: 0.5, slow: 0.3, trailLife: 1.6 },
    skill: { name: "乘风", desc: "5 秒内风势一直是满的，追云不花风势、冷却只有 0.5 秒；跑过的地上留下一道风痕，对手踩在上面移速慢 30%。普攻打中 8 下攒满一次（追云打中算 2 下）。" },
    passive: { name: "延续", desc: "头顶有一条风势条：跑起来就涨（大约 2.5 秒涨满），站着不动、挨打都会掉。风势越满跑得越快、打得越疼，满了移速 +50%（全场最快）、伤害 +50%（追云和下砸除外）。打中人之后 1 秒内风势不掉，边跑边打不会断。风势满的时候脚下踩着一朵云。" },
    styleDesc: "刺客：血少，站着不动就慢。普攻「掠击」三连，边跑边打不减速；风势过半时第三下会从对手身边穿过去，换到对手背后。闪攻：闪过去碰到敌人就有伤害，闪避途中按攻击会冲着砍一刀。重击「追云」：花掉全部风势往前冲，冲撞伤害固定为 20，风势越多冲得越远，撞上的第一个人会被顶着一起跑，顶到场边撞墙会眩晕 0.6 秒并再受一次伤害；冷却 3 秒。忍斗里前后左右走都能攒风势，追云直接冲向对手。"
  },
  {
    id: "chenluo", name: "尘洛", initial: "尘", title: "六子 · 解析", era: "原初生命时代",
    price: 6000, style: "swift",
    desc: "六子之一，权柄是「解析」，活着时看上去只是特别聪明。六人里最聪明、最内向，也最怕死；在金宫拿古精灵做实验想弄懂觉醒，182 年冲二阶失败而死，留下一本神阶书给沙漠金国。",
    stats: { hp: 105, atk: 13, speed: 220, jump: 540 },
    colors: { cloak: "#6b3a56", cloakDark: "#4d2840", skin: "#efcfa8", hair: "#2c2428", blade: "#d9c27a", glow: "#f2dc8a" },
    energy: { hit: 100 / 11, heavy: 20, max: 100 },
    noAutoHeavy: true, bladeLen: 26,
    analyze: { sightCd: 3, grabCd: 3, steal: 0.3, stealT: 5, fear: 0.3, fearSpd: 1.2, fearDodge: 0.22, fearDmg: 0.8, copyT: 8, copyPow: 0.7 },
    skill: { name: "复刻", desc: "第一次按：看透对手的大招，复刻下来（花掉这次大招的能量）。8 秒内再按一次，放出对手大招的尘洛版本，威力是原版的 70%；8 秒内不放就作废。对面也是尘洛时复刻不到，能量退回。普攻打中 11 下攒满一次。" },
    passive: { name: "看透", desc: "自动闪开敌人打来的一下，算一次完美闪避（回能量，竞技场里还会慢动作），之后冷却 3 秒。封印、必中的箭躲不掉。血量低于 30% 时「怕死」：跑得更快、闪避冷却更短，但伤害降低。" },
    styleDesc: "法师：血量中等偏少，近中距离。普攻用短杖连打两下。重击「拆解」：往前一抓，抓中后 5 秒内对手攻击力 -30%，尘洛 +30%（偷走对手三成伤害）；抓空有明显后摇，冷却 3 秒。被动看透每 3 秒白躲一下，对手要先骗掉他的看透再出重招。"
  },
  {
    id: "kairi", name: "凯里", initial: "凯", title: "精灵王", era: "第二时代",
    price: 6000, style: "swift",
    desc: "源死后的第二代分灵。原灵社会排挤分灵，十九岁的他开始聚人，93 年称精灵王，王城名为新分城。后来烧了梅墨写的历史；晚年被身边人倒戈，在王宫里被西蒙一箭射死。",
    stats: { hp: 150, atk: 12, speed: 220, jump: 540 },
    colors: { cloak: "#3d6b4f", cloakDark: "#24402f", skin: "#eed8bc", hair: "#d8c08a", blade: "#e8d48a", glow: "#bfe8c8" },
    energy: { hit: 100 / 10, heavy: 0, max: 100 },
    noAutoHeavy: true, bladeLen: 48, /* 王剑画多长，只管样子，砍多远不看它 */
    king: { heart: 50, max: 3, hits: 2, dmg: 1.25, cmdCd: 4, ultT: 6, ultMul: 2, turnAt: 0.25 }, /* 手下的数值见 kairi.js 的 KING_DEF */
    skill: { name: "称王", desc: "立刻补满 3 个分灵手下；6 秒内手下不会倒，伤害翻倍。普攻打中 10 下攒满一次（手下打中也给一点）。" },
    passive: { name: "聚人", desc: "普攻打中攒人心，两下攒满叫来一个分灵手下，最多 3 个，跟着他自动砍人，挨两下就倒。弱点「倒戈」：凯里血量第一次掉到 25% 以下时，离他最远的一个手下会反过去打他。" },
    styleDesc: "法师：自己伤害偏低，没手下时很弱。普攻用王剑连砍两下，打中攒人心。重击「号令」：所有手下立刻闪回你身边（一个在前、一个在后），马上出刀护驾，冷却 4 秒。对手可以先砍手下：每个手下挨两下就倒，打手下不攒大招。"
  },
  {
    id: "gaoerde", name: "高尔德", initial: "高", title: "看守", era: "第二时代",
    price: 6000, style: "swift",
    desc: "从金宫里被救出来的人，曾是那里的实验对象。之后拿起长盾和短矛当了看守，挡在别人前面；最后为护西蒙而死。",
    stats: { hp: 170, atk: 12, speed: 205, jump: 500 },
    colors: { cloak: "#6a5a44", cloakDark: "#40362a", skin: "#e6cfae", hair: "#8a7a62", blade: "#d9dde4", glow: "#ffe3a0" },
    energy: { hit: 100 / 8, heavy: 100 / 8, max: 100 },
    resist: 0.05, noAutoHeavy: true, chain3: true, bladeLen: 46,
    guard: { blockCut: 0.8, storeMax: 40, blockMax: 0, heavyCd: 1.2, hardPer: 0.04, hardMax: 5, hardT: 3, wallT: 6 }, /* 数值说明见 gaoerde.js 的 GUARD_DEF */
    skill: { name: "护到最后", desc: "立起一面盾墙 6 秒，正面什么都打不进来（箭、破魔、大招都挡）；盾墙方向放下时就定了，绕到背后能打。6 秒结束往前冲撞一下，把人撞飞。" },
    passive: { name: "金宫幸存者", desc: "每挨一下多一层硬化，每层减伤 4%，最多 5 层；3 秒没挨打全部掉光。" },
    styleDesc: "重装：慢、身子硬。普攻「盾矛」：矛刺两下，第三下盾撞把人推开。重击「举盾」：一直按住就一直举盾（举着不能出招），正面伤害 -80%，挡下的伤害存起来，松手一矛全还回去（最多还 40），冷却 1.2 秒。弱点：背后没有防护，跑得慢。"
  },
  {
    id: "pulis", name: "普利斯", initial: "普", title: "太子", era: "第二时代",
    price: 6000, style: "swift",
    desc: "王城的太子。为了大神殿跟王上吵翻、替工人说过话，被赶出了王城。自己缝了一件打满补丁的百衲衣；神殿塌下来那夜，他把衣服裹在西蒙身上，自己留在了里面。那年他二十四岁。",
    stats: { hp: 150, atk: 9, speed: 225, jump: 540 },
    colors: { cloak: "#8a6b4a", cloakDark: "#5a4430", skin: "#efd6b4", hair: "#3a2e26", blade: "#e6dcc4", glow: "#e8d9b0" },
    energy: { hit: 100 / 9, heavy: 100 / 9, max: 100 },
    mend: { patchHit: 2, patchMax: 5, patchDr: 0.04, healPer: 0.045, mendCd: 5, robe: 0.3, robeT: 5, robeHeal: 0.5, exposed: 0.25, share: 0.2, shareCut: 0.5 }, /* 数值说明见 pulis.js 的 MEND_DEF */
    skill: { name: "百衲衣", desc: "给自己披上打满补丁的衣服：5 秒护盾（最大生命的 30%），撑满 5 秒没被打破，剩下的盾一半变成血。普攻打中 9 下攒满一次，不死长夜里穿着的时候不攒。2 对 2 时会甩给血最少的队友，弱点「留在里面」：衣服给了别人，5 秒内自己受到的伤害 +25%。" },
    passive: { name: "替人说话", desc: "普攻打中两下缝一块补丁，最多 5 块，每块减伤 4%（头上看得到）。2 对 2：身边的队友挨打，两成伤害转到普利斯身上，他只吃一半。" },
    styleDesc: "辅助：伤害低，靠补丁、缝补和百衲衣活得久。重击「缝补」：有补丁时，用掉全部补丁回血，每块回最大生命的 4.5%，冷却 5 秒；用掉补丁，减伤也跟着没了。没有补丁时是普通重击；不死长夜里血满的时候也是普通重击，补丁留着。2 对 2 时，缝补回给身边血最少的人。"
  },
  {
    id: "xiling", name: "西怜／喜灵", initial: "喜", title: "七情灵 · 喜", era: "第一纪元", /* 两个名字是同一位（站长定的，2026-12-26）；剧情里还是叫喜灵 */
    dawn: 30, style: "ranged",
    desc: "七情灵之一，「喜」。六生相里的「喜·游」就是喜灵的，说走就走。在新分城认识了西蒙，西蒙怎么也看不透喜灵；两个人吵翻过，后来喜灵又回到西蒙身边，一起用星之书封印了烬伊。西蒙临终前把没缝完的百衲衣交给喜灵，这件衣服到现在还在一直缝下去。至于「西怜」，是可卡把喜灵的名字听错了。那时候喜灵和西蒙的故事早就传开了，喜灵也就将错就错，这个名字用了一整个纪元。",
    stats: { hp: 85, atk: 8, speed: 210, jump: 550 },
    colors: { cloak: "#d8b45a", cloakDark: "#9c7430", skin: "#f3dfc4", hair: "#efe9dc", blade: "#9a6236", glow: "#ffe08a" },
    energy: { hit: 5, heavy: 5, max: 100 },
    resist: 0.05, noAutoHeavy: true, bladeLen: 36,
    joy: { hop: 1, hopK: 0.6, blink: 230, caneT: 6, caneCd: 7, caneGap: 0.9, caneDmg: 0.5, range: 420, laugh: 1.8, robeCd: 6, robeD: 200 }, /* 数值说明见 xiling.js 的 JOY_DEF */
    skill: { name: "哄堂大笑", desc: "按住大招选落点（拖得越远，去得越远），松手瞬移过去。落地一圈金光，圈里的人全都笑得停下来：不死长夜里 1.8 秒（首领笑不停，只会变慢），竞技场里 1.2 秒。走的时候拐杖会留在原地，按重击就能换回去。普攻打中 20 下攒满一次。" },
    passive: { name: "百衲衣", desc: "挨打的那一下，百衲衣自己裹住喜灵，往你按着的方向瞬移出去，这一下不掉血；没按方向，就往离敌人远的那边走。6 秒一次。" },
    styleDesc: "射手：普攻丢出一颗会笑的光球，打中以后弹到旁边下一个敌人身上（六成伤害）。点一下自动瞄准，拖动攻击键可以自己瞄。重击「留杖」：往你按着的方向瞬移，拐杖插在原地，自己会朝敌人丢光球，插 6 秒，冷却 7 秒。拐杖还插着的时候再按一次重击，就跟拐杖换位置，换过去以后的下一下普攻丢两颗光球；一根拐杖能换一次。按住重击不放，只会连着丢光球。弱点：血少，百衲衣用掉以后的 6 秒里没有东西护着。"
  },
  {
    id: "yangu", name: "岩谷", initial: "谷", title: "止戈", era: "第二时代",
    price: 6000, style: "swift",
    desc: "岩心之子，被压了一辈子的老实人。常跟喜灵一起喝酒，聊种地，聊盖房子。岩心说过「以后王位绝对是你的」，最后却跳过他，把继承权给了孙子。七十出头那年，岩谷用戏刃杀了岩心。那把刀是世上第一把有攻击性的武器，能杀死不朽；知道真相的人叫它戏刃，大地神庭的立国故事里，它叫「止戈」。之后他成了一位好君主，不再打仗，专心盖房子、种地。他后来问过喜灵：「我是不是做错了？」",
    stats: { hp: 135, atk: 11, speed: 225, jump: 545 },
    colors: { cloak: "#c0613d", cloakDark: "#8f3f28", skin: "#e8bd8f", hair: "#574437", blade: "#f1e9da", glow: "#ff9d6e" },
    energy: { hit: 10, heavy: 10, max: 100 },
    noAutoHeavy: true, chain3: true, bladeLen: 45, moveMul: { t: 0.85, rx: 1.3 }, /* 刀长、出手利落 */
    wrath: { take: 14, quiet: 1.5, quietTake: 28, deal: 5, cuts: 3, heavy: 36, ult: 40, ultMore: 40, heal: 0.3, burst: 5, shield: 0.3, tankTake: 28, tank: 2, dmg: { l1: 0.86, l2: 0.86, l3: 0.91, air: 0.86, dash: 1.2 } }, /* 数值说明见 yangu.js 的 WRATH_DEF；dmg 是每一刀的倍数（攻击 11：19 / 19 / 20） */
    skill: { name: "止戈", desc: "回复三成最大生命，向前一刀真伤把人砍退：底子 40，怒气越多越疼，最多 80。砍完怒气回满，持续 5 秒，这段时间普攻全是真伤，到时间清空。挨打、眩晕的时候也能放，放了就解控，砍出去之前不会被打断；被破魔封住就放不了。塞连斯锁着血也照样砍得倒。普攻打中 10 下攒满一次，那 5 秒里不攒。" },
    passive: { name: "忍", desc: "怒气条满 100。挨一下 +14；1.5 秒没出手再挨打，或者挨重装打，+28；自己打中 +5。满了以后，接下来打中的 3 刀普攻变成真伤，打完清空。真伤不吃护盾和任何减伤，打重装翻倍。" },
    styleDesc: "剑士：越能忍，出刀越狠。普攻三刀，每刀差不多重。重击「戏刃」：抬手 0.4 秒，一刀 36 真伤，打重装是 72；砍到人，自己多一层护盾，有最大生命的三成，留 5 秒，不叠，5 秒一次。真伤打不到「恒定」里的岩心，也绕不过高尔德的盾墙。闪过去碰到人就自动砍一刀，不用按攻击，也算普攻。弱点：平常没有霸体，回血只靠大招；对面不碰他，怒气攒得慢。"
  },
  {
    id: "meimo", name: "梅墨", initial: "墨", title: "第二史记", era: "第二时代",
    price: 6000, style: "swift",
    desc: "分灵，凯里起义队伍里最年轻的一个，替大家记事。他写的史书被凯里一把火烧了，他就凭记忆从头再写一遍，这一本叫《第二史记》：只写亲眼见过、查证过的事，被抹掉的名字也都找了回来。代价是每写进去一段，自己就忘掉一段。记下一切的人，最后什么都不记得了。",
    stats: { hp: 125, atk: 10, speed: 220, jump: 540 },
    colors: { cloak: "#46506f", cloakDark: "#2a3049", skin: "#f0d9bf", hair: "#2f2b3a", blade: "#3a3f58", glow: "#f0a3b8" },
    energy: { hit: 100 / 9, heavy: 100 / 9, max: 100 },
    noAutoHeavy: true, chain3: true, bladeLen: 46, moveMul: { rx: 1.4 }, /* 大笔甩出去的墨，比刀剑够得远 */
    scribe: { pageMax: 5, per: 0.05, buffT: 5, back: 4, turn: 0.8, cap: 0.4, shieldT: 5, dmg: { l1: 0.65, l2: 0.65, l3: 0.75, air: 0.65, heavy: 1.2 } }, /* 数值说明见 meimo.js 的 SCRIBE_DEF */
    skill: { name: "凭记忆重写", desc: "把最近 4 秒掉的血，八成变成护盾，留 5 秒，最多是最大生命的四成。没挨打就放，等于白放。2 对 2 时队友也有一份，按队友自己掉的血算。普攻打中 9 下攒满一次。" },
    passive: { name: "第二史记", desc: "普攻打中一次记下一页，最多 5 页，看得到书页绕着他转。书页留给重击「落笔」用。" },
    styleDesc: "辅助：自己不算能打，靠书页和护盾撑着。普攻三笔，墨迹甩出去，比剑士够得远一点。重击「落笔」：出手那一刻用光书页，每页让自己和身边的队友伤害 +5%，持续 5 秒，最多 +25%；没有书页时是普通重击。弱点：不回血；岩谷的真伤直接穿过护盾，乐尼的「破魔」能把重写出来的护盾整层清掉。"
  },
  {
    id: "huona", name: "霍纳", initial: "霍", title: "站出来的人", era: "第二时代",
    price: 6000, style: "swift",
    desc: "洛因的学生，凯里起义队伍六个人里的一个。老师被赶走的时候，只有他站出来说话，结果被改封到东北海边，最远最穷的地方。他替老师说了话，却没有跟老师走，只把老师给的那块刻木一直带在身上。务实、好胜，什么都要赢，只在老师面前低头。后来的皇裔大国，就是从他这一支出来的。",
    stats: { hp: 145, atk: 11, speed: 225, jump: 540 },
    colors: { cloak: "#3a5878", cloakDark: "#233a55", skin: "#ecc9a4", hair: "#8a3e28", blade: "#c3cad4", glow: "#ff7a52" },
    energy: { hit: 10, heavy: 10, max: 100 },
    resist: 0.1, noAutoHeavy: true, chain3: true, bladeLen: 44, moveMul: { rx: 1.12 },
    notch: { max: 5, dmg: 0.06, haste: 0.04, hits: 2, ringHits: 1, gate: 1.2, flagT: 6, flagR: 150, shield: 0.3, flagCd: 5, ultT: 6, ultK: 1.5, mul: { l1: 0.8, l2: 0.8, l3: 0.96, air: 0.8, dash: 0.86, heavy: 1.1, stand: 1.3 } }, /* 数值说明见 huona.js 的 NOTCH_DEF */
    skill: { name: "站出来", desc: "往前一步，震开身边的人，刻痕直接刻满。6 秒里挨打也不掉，每道比平时更管用；时间一到全部清空。普攻打中 10 下攒满一次，这 6 秒不攒。" },
    passive: { name: "刻木", desc: "连着打中两下、中间没挨打，就刻一道，最多五道：每道伤害 +6%、出手快 4%。挨打掉一道。旗上红几道，就是刻了几道。" },
    styleDesc: "剑士：越赢越强。普攻三下，斜劈、平抹、弓步直刺。重击「插旗」：把背上的旗插到地上 6 秒，自己多一层最大生命 30% 的护盾，周围一圈是他的地盘：站在圈里挨打不掉刻痕，打中一下就能刻一道；再按一次把旗拔回来，前后的人都被扫开，但是不掉血。旗收回来 5 秒后才能再插。闪过去碰到人就有伤害，闪避途中按攻击会冲着砍一刀。受到伤害 -10%。弱点：一道刻痕都没有的时候很普通，怕被人远远地耗着打。"
  }
  // { id: "xxx", name: "…", title: "…", era: "所属时代", price: 300, desc: "…", stats: {...}, colors: {...}, skill: {...}, passive: {...}（每个角色都要有被动）, style: "swift" 或 "heavy" }
];

/* 站长能在网页上改这张表（tune.js）：价格单独登记，源晶、曙光能互相换 */
const SOLD = {};
for (const c of CHARACTERS) {
  Object.defineProperty(SOLD, c.id, { enumerable: true, get: () => (c.dawn ? { dawn: c.dawn } : c.price || 0), set: (v) => { if (v && v.dawn) { c.dawn = v.dawn; delete c.price; } else { c.price = v; delete c.dawn; } } });
  tune("hero." + c.id, c, { skip: ["id", "name", "initial", "price", "dawn", "colors", "style", "look", "weapon"] });
}
tune("price.hero", SOLD);
tune("gem.dawn", DAWN, { skip: ["name", "icon"] });

// 每打一种敌人给多少源晶
export const REWARDS = { walker: 2, runner: 2, brute: 6, crow: 1, boss: 40, perNight: 5 };
tune("gem.night", REWARDS);

/* 职业：全站只认这一份。选角、角色卡、玩法说明、天赋（talents.js 的 CLASS）、忧灵的回答都从这里取；加新角色要在这里写上 */
export const CLASS_OF = { lenie: "剑士", weijie: "剑士", selians: "重装", yanxin: "重装", gaoerde: "重装", pulis: "辅助", ximeng: "射手", chaolin: "法师", xiancai: "刺客", tengxi: "刺客", chenluo: "法师", kairi: "法师", xiling: "射手", yangu: "剑士", meimo: "辅助", huona: "剑士" };
export const CLASS_INFO = {
  剑士: "近身连砍，有闪攻，能攻能守，最好上手",
  重装: "血厚、扛得住打，走得慢",
  射手: "离得远，射箭、丢光球",
  法师: "靠法术打：放水弹、偷招、召唤手下，也有拿法剑近身的",
  刺客: "跑得最快，有闪攻，血少，绕着打",
  辅助: "伤害低，靠补血和护盾撑着，还能帮队友"
};
/* 闪攻：闪避途中按攻击，冲着砍一刀；闪过去碰到敌人也有伤害。只有这两个职业有（2026-12-25 站长定的），以后新出的剑士、刺客自动有，别的职业什么都不用写。
   想让某个剑士、刺客光闪过去没有伤害、按了攻击才有，给他写 noDodgeHit: true（现在没有人写；未结、藤希 2026-12-29 去掉了） */
export const DODGE_ATK = ["剑士", "刺客"];
export const canDodgeAtk = (c) => DODGE_ATK.includes(CLASS_OF[c.id]);
