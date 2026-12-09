// 可操控角色表。以后加“获取角色”系统时，在这里加新角色就行：
// 每个角色有自己的数值、配色和技能名；price 是用源晶解锁的价格（0 = 初始就有）。
// 新角色想要完全不同的招式，可以在 game.js 的 MOVES 里按 id 加一套。

export const CURRENCY = { name: "源晶", icon: "◆" };

export const CHARACTERS = [
  {
    id: "lenie",
    name: "乐尼",
    title: "破魔者",
    price: 0,
    desc: "在不死长夜中醒来的孩子。身上带着不死先生的赐福，伤好得比别人快。手里那把剑能斩断被强行维持的东西。",
    stats: { hp: 120, atk: 10, speed: 230, jump: 560 },
    colors: { cloak: "#2f5d9c", cloakDark: "#1f3f6e", skin: "#f1d9b8", hair: "#e8e1cf", blade: "#e6eefa", glow: "#9fd1ff" },
    skill: { name: "破魔斩", desc: "破魔值满时放出一道新月斩，贯穿前方所有敌人，并打散敌人的弹。" },
    passive: { name: "不死先生的赐福", desc: "受伤后几秒内没再挨打，会慢慢回血。" }
  }
  // 以后的新角色加在这里，例如：
  // { id: "xxx", name: "…", title: "…", price: 300, desc: "…", stats: {...}, colors: {...}, skill: {...}, passive: {...} }
];

// 每打一种敌人给多少源晶
export const REWARDS = { walker: 2, runner: 2, brute: 6, crow: 1, boss: 40, perNight: 5 };
