// 可操控角色表。以后加“获取角色”系统时，在这里加新角色就行：
// 每个角色有自己的数值、配色和技能名；price 是用源晶解锁的价格（0 = 初始就有）。
// 新角色想要完全不同的招式，可以在 game.js 的 MOVES 里按 id 加一套。

export const CURRENCY = { name: "源晶", icon: "◆" };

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
    passive: { name: "破魔斩", desc: "普攻打中两下，就存下一记破魔斩（5 秒内有效）：下一刀放出一道新月斩，贯穿、没有控制，打中也攒大招。普攻要打中才算数，空挥不算。重击也会同时放出一道新月斩，这一道有控制（把人打飞）。空中按住攻击：停在空中蓄力（最多 3 秒），用摇杆选方向（8 个方向），松手朝那边放出带控制的新月斩。" },
    sealSkill: true,  // 大招 = 破魔
    autoWave: true,   // 普攻连续打中两下，第三刀放出新月斩（没有控制）
    energy: { hit: 100 / 9, heavy: 25, max: 100 },
    noRegen: true, // 不回血（闯关里几秒不挨打的自动回血也没有）
    // 快节奏竞技，靠伤害和速度取胜
    style: "swift", look: "kid",
    resist: 0.10, // 伤害抗性：受到的伤害 -10%
    styleDesc: "灵动型：出招不锁身，边走边砍，随时跳、随时闪。普攻只伤害、不打僵不击退；重击和大招能把人打飞。普攻打中两下后，第三刀放出一道新月斩（贯穿、没有控制）；冲刺中按攻击是冲刺斩。不回血，伤害和速度更高。受到伤害 -10%。"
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
    passive: { name: "永不结束", desc: "普攻挥一刀，打出三段伤害。每刀打中回 8 点血（三段只算一次，冲刺中砍出的那一刀不回）；几秒没挨打也会慢慢回血。" },
    lifesteal: 8,
    energy: { hit: 100 / 14, heavy: 20, max: 100 }, // 普攻打中 14 下攒满一次
    multiHit: 3,      // 普攻（含空中斩、冲刺斩）分 3 段，总伤害不变
    lifeSkill: true,
    noDodgeHit: true,  // 闪避穿过敌人不造成伤害
    noAutoHeavy: true, // 不存重击（两下普攻后不会自动变重击）  // 大招：第一次存第二条命，之后是 3 秒强化
    // 灵动型：按下立刻出招，出招时能走、能转身、能跳，随时可以取消
    style: "swift", look: "kid",
    resist: 0.15, // 伤害抗性：受到的伤害 -15%
    styleDesc: "灵动型：出招不锁身，边走边砍，随时跳、随时闪。普攻只伤害、不打僵不击退；重击和大招能把人打飞。血少、伤害高，普攻一刀三段伤害、不存重击、闪避没有伤害；冲刺中按攻击是冲刺斩；每刀打中回 8 血。受到伤害 -15%。"
  },
  {
    id: "selians",
    name: "塞连斯",
    title: "沉默骑士",
    era: "不死长夜",
    price: 0,
    desc: "在不死长夜里带着乐尼的骑士，从不说话，总戴着头盔。没人知道他头盔底下是谁。",
    stats: { hp: 165, atk: 10, speed: 195, jump: 520 },
    colors: { cloak: "#4a4f5c", cloakDark: "#2c3038", skin: "#8c919c", hair: "#5d626e", blade: "#f0f2f6", glow: "#ffd9a0" },
    skill: { name: "静默之誓", desc: "2.5 秒霸体：这段时间里挨打照样掉血，但不会被打断、不会被打飞。普攻打中 6 下或重击打中 2 下攒满一次，最多能存两次。" },
    energy: { hit: 100 / 6, heavy: 50, max: 200 },
    passive: { name: "无言的护卫", desc: "普攻挥剑时不会被打断（霸体）。重击连砍三下，每下和普攻一样伤害，但重击时没有霸体。重击三下全部打中，获得自身最大生命 10% 的护盾，持续 5 秒。" },
    heavyShield: 0.10, // 重击三下全中：护盾 = 最大生命 × 10%
    // 重剑型：出招有后摇、定住身子，但伤害高、范围大、击退远
    style: "heavy", look: "knight",
    moveMul: { t: 1.45, dmg: 1.75, rx: 1.3, ry: 1.15, kb: 1.45 },
    resist: 0.05, // 伤害抗性：受到的伤害 -5%
    styleDesc: "重剑型：普攻慢、后摇大，但一下顶别人两下、挥剑霸体；按住攻击是三连重砍；大招开 2.5 秒霸体。受到伤害 -5%。"
  },
  {
    id: "ximeng",
    name: "西蒙",
    initial: "西",
    title: "放不下的人",
    era: "第二时代",
    price: 0,
    desc: "对朋友几乎什么都能容，对凯里却一点都没忘。话少，心里有数，最后一箭射杀了凯里。",
    stats: { hp: 85, atk: 11, speed: 205, jump: 540 },
    colors: { cloak: "#3d5a3a", cloakDark: "#273b26", skin: "#e9cfa9", hair: "#3a2c22", blade: "#e8dcc0", glow: "#a8e07a" },
    skill: { name: "放不下的一箭", desc: "按住蓄力（最多 1 秒），松手射出一支贯穿、会追踪的重箭，闪避躲不掉（闪到一半会被打断），把人远远打飞（伤害不高）；射出那一下还会把身边的人震开，自己也被后坐力往后推开一大段，用来保命。蓄得越久飞得越快。普攻打中 15 下攒满一次。" },
    passive: { name: "记仇", desc: "挨打之后 4 秒内，射出的箭伤害 +20%。" },
    grudge: { t: 4, add: 0.2 }, // 被动：挨打后 t 秒内伤害 +add
    bowSkill: true,   // 大招：蓄力重箭 + 后坐力
    weapon: "bow",
    noAutoHeavy: true, noDodgeHit: true,
    energy: { hit: 100 / 15, heavy: 15, max: 100 }, // 普攻打中 15 下攒满
    style: "ranged", look: "kid",
    resist: 0.05,
    styleDesc: "远程型：点攻击自动朝最近的对手射箭，按住攻击拖动可以自己瞄；三连射，第三箭更重。按住攻击不拖 = 后跳射击：往后跳开，同时射一箭把人打退（3 秒冷却）。射箭时走得慢。箭有飞行时间，对手能闪能躲。血少，怕被贴身。受到伤害 -5%。"
  },
  {
    id: "xiancai",
    name: "闲材",
    initial: "闲",
    title: "探子",
    era: "第二时代",
    price: 0,
    desc: "送进凯里王城的质子，也是众多探子中的一个。一辈子都是被安排的人，做事谨慎；唯一一次自己做主，是烧掉记录、替西蒙赴死。",
    stats: { hp: 60, atk: 15, speed: 250, jump: 570 },
    colors: { cloak: "#4a3550", cloakDark: "#2e2033", skin: "#ecd3b3", hair: "#1f1a24", blade: "#d8dde6", glow: "#ff9a5c" },
    skill: { name: "焚卷", desc: "把对手身上的蜡烛一次烧光：身边燃起火焰，蜡烛越多伤害越高，烧满 5 根还会让对手眩晕 1 秒。每根蜡烛把自己 10% 的最大生命转成护盾（5 根 = 50%；残血也能拿满盾，血最多扣到剩 1 点）。放完立刻重置遁地（可以连着遁两次），之后 3 秒「果断」：出刀更快、不会被打断。普攻打中 10 下攒满一次。" },
    passive: { name: "记录", desc: "普攻打中、从地下钻出来打中，都会在对手身上点一根蜡烛（记下一笔），最多 5 根，对手头上看得到。大招会把蜡烛全部烧掉。" },
    recorder: 5,      // 被动：最多记 5 笔
    burnSkill: true,  // 大招：焚卷
    burrow: true,     // 重击 = 遁地
    bladeLen: 34,     // 短刀
    noAutoHeavy: true,
    energy: { hit: 10, heavy: 20, max: 100 },
    moveMul: { t: 0.85, dmg: 0.85 },
    recover: 0.6,     // 普攻后摇多 0.6 秒：她靠技能打伤害，普攻只是点蜡烛（果断期间也跟着快 30%）
    style: "swift", look: "kid",
    resist: 0,
    styleDesc: "刺客型：双短刀，普攻后摇稍长（靠技能打伤害，普攻主要用来点蜡烛），跑得最快，但血非常少；闪避穿过敌人有伤害。按住攻击 = 遁地：钻进地下，无敌、移动比跑还快（用来摸到人身边）、慢慢回血，随时可以钻出来，钻出来那一下会把身边的人顶飞，自己得到 10% 护盾（出来后 3 秒才能再钻，最多在地下待 2 秒）。"
  },
  // 以后的新角色加在这里（上一个角色的 } 后面要有逗号），例如：
  // { id: "xxx", name: "…", title: "…", era: "所属时代", price: 300, desc: "…", stats: {...}, colors: {...}, skill: {...}, passive: {...}（每个角色都要有被动）, style: "swift" 或 "heavy" }
];

// 每打一种敌人给多少源晶
export const REWARDS = { walker: 2, runner: 2, brute: 6, crow: 1, boss: 40, perNight: 5 };
