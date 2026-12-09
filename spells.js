// 六生相：七情灵各自的技能，做成进场前带的“召唤师技能”，一局只带一个，用完有冷却。
// 竞技场里每回合开始冷却都会清空。
export const SPELLS = [
  { id: "xi", ch: "喜", name: "喜·游", cd: 12, col: "#ffe08a",
    desc: "闪现：朝摇杆方向瞬移一段，能穿过对手和墙。没有后摇，出招、放大招途中也能闪，不打断正在放的招。" },
  { id: "si", ch: "思", name: "思·构", cd: 18, col: "#9fe7ff",
    desc: "在身前构出一面小墙，挡住对手走位和飞过来的新月斩、飞刃，2.5 秒后消失。" },
  { id: "ai", ch: "哀", name: "哀·终", cd: 20, col: "#b7c3ff",
    desc: "终止自己身上的控制和负面状态（打僵、打飞、眩晕、被破魔），之后 1.5 秒不吃控制、不被破魔。可以提前放：看到对手要出控制就先开，一瞬间的控制也挡得住。" },
  { id: "nu", ch: "怒", name: "怒·崩", cd: 25, col: "#ff8a6a",
    desc: "一拳砸地，身前一片立刻眩晕 1 秒，没有前摇后摇。对手打完剩不到 10% 血直接斩杀。" },
  { id: "kong", ch: "恐", name: "恐·备", cd: 20, col: "#c9a6ff",
    desc: "血量低于 50% 才能用。对手贴身就出一面盾，挡下下一次攻击；离得远就飞出一把飞刃。" },
  { id: "jing", ch: "惊", name: "惊·醒", cd: 25, col: "#e8f6ff",
    desc: "一道强光：回血，并且 4 秒内受到的伤害减少 20%。回多少跟当前血量挂钩，血越少回得越少。" }
];
export const spellById = (id) => SPELLS.find((s) => s.id === id) || SPELLS[0];
export function getSpell() { try { return localStorage.getItem("msj_spell") || "xi"; } catch (_) { return "xi"; } }
export function setSpell(id) { try { localStorage.setItem("msj_spell", id); } catch (_) {} }
export const randomSpell = () => SPELLS[Math.floor(Math.random() * SPELLS.length)].id;
