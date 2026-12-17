// 养成第 2 步：天赋。只在不死长夜（含伪源 Boss）生效，竞技场只比手法
// 站长定（2026-12-16）：不死长夜里天赋是随机的——每夜选赐福时，从「通用赐福 + 这个角色职业的天赋 + 这个角色专属的天赋」里随机出。
// 熟练度到 2 / 4 / 6 / 8 / 10 级，把对应那一层的两个天赋都放进这个角色的随机池（每局每个最多拿一次）。别的职业、别的角色的专属天赋不会出现。
//   第 1 层、第 4 层：职业天赋（同职业的角色一样）
//   第 2 层：肉鸽天赋（所有人一样，改的是赐福规则）
//   第 3 层、第 5 层：角色专属天赋
// 效果都落在 game.js 的 S.mods / 玩家身上：atk 攻击倍率、speed 移速倍率、crit 暴击、steal 命中回血、energy 大招充能倍率、
//   shield 每夜月之盾层数、ember 闪避炸开、gem 源晶倍率、dr 受到伤害倍率、blessN 赐福选项数、startBless 开局送赐福；P.max 最大生命
export const TIER_LV = [2, 4, 6, 8, 10];
export const TIER_KIND = ["职业", "通用", "专属", "职业", "专属"];

const T = {
  atk: (n) => ({ d: `攻击 +${n}%`, a: (m) => (m.atk += n / 100) }),
  spd: (n) => ({ d: `移动速度 +${n}%`, a: (m) => (m.speed += n / 100) }),
  crit: (n) => ({ d: `暴击率 +${n}%`, a: (m) => (m.crit += n / 100) }),
  steal: (n) => ({ d: `每次命中回复 ${n} 点生命`, a: (m) => (m.steal += n) }),
  en: (n) => ({ d: `大招充能 +${n}%`, a: (m) => (m.energy += n / 100) }),
  hp: (n) => ({ d: `最大生命 +${n}`, a: (m, P) => { P.max += n; P.hp = P.max; } }),
  dr: (n) => ({ d: `受到的伤害 -${n}%`, a: (m) => (m.dr = (m.dr || 1) * (1 - n / 100)) }),
  shield: (n) => ({ d: `每夜开始多 ${n} 层月之盾（挡下一次伤害）`, a: (m, P) => { m.shield += n; P.shield = m.shield; } }),
  gem: (n) => ({ d: `源晶获得 +${n}%`, a: (m) => (m.gem += n / 100) }),
  ember: (n) => ({ d: `闪避结束时在原地炸开${n > 1 ? `（威力 ×${n}）` : ""}，伤害周围敌人`, a: (m) => (m.ember += n) }),
};
const mk = (name, eff) => ({ name, desc: eff.d, apply: eff.a });

// 职业：按角色定位分五类
export const CLASS_OF = { lenie: "剑士", weijie: "剑士", selians: "重装", yanxin: "重装", gaoerde: "重装", pulis: "谋士", ximeng: "射手", chaolin: "法师", xiancai: "刺客", tengxi: "刺客", chenluo: "谋士", kairi: "谋士" };
const M = (name, desc, flag) => ({ name, desc, apply: (m) => (m[flag] = true) }); // 机制天赋：在 game.js 里按 S.mods[flag] 生效。职业第 1 层是机制，第 4 层先保留数值（以后再换）
const CLASS = {
  剑士: [[M("连斩", "三连的第三下，多砍出一道剑气往前飞", "combo3"), M("闪反", "闪避后 1 秒内，第一刀必定暴击", "counter")],
        [mk("疾刃", T.atk(12)), mk("轻身", T.spd(12))]],
  重装: [[M("反震", "霸体时挨打，把一半伤害弹回给最近的敌人", "reflect"), M("冲撞", "闪避冲刺撞到的敌人会被撞飞，并受到伤害", "ram")],
        [mk("厚甲", T.hp(40)), mk("沉稳", T.dr(10))]],
  射手: [[M("穿透", "箭可以多穿过一个敌人", "pierce"), M("后撤", "跳步射击之后，下一箭伤害翻倍", "retreat")],
        [mk("鹰眼", T.crit(10)), mk("游击", T.spd(12))]],
  法师: [[M("涌泉", "站在地上不动时，大招充能翻倍", "still"), M("分流", "打中敌人时分出两道小水弹，打旁边最近的两个敌人（35% 伤害）", "split")],
        [mk("潮汐之力", T.en(25)), mk("法力护体", T.dr(8))]],
  刺客: [[M("标记", "打过一次的敌人会被标记，之后受到的伤害 +30%", "mark"), M("影步", "闪避穿过敌人时，对他造成伤害", "shadow")],
        [mk("致命", T.crit(12)), mk("饮血", T.steal(1))]],
  谋士: [[M("后手", "每 5 秒一次：要挨打时先出一层盾（15% 最大生命）", "guard"), M("看破", "每第 5 次打中，伤害翻倍并打破敌人的霸体", "insight")],
        [mk("谋定", T.atk(12)), mk("护身", T.hp(30))]],
};
// 肉鸽：改赐福规则
const ROGUE = [
  { name: "贪夜", desc: "每清完一夜多选一次赐福，但之后每夜的怪多三成", apply: (m) => (m.greed = true) },
  { name: "回光", desc: "倒下时原地站起来、回满血，一局一次", apply: (m, P) => { P.spareLife = true; P.lifeUsed = true; } },
];
// 角色专属：[第 3 层两个, 第 5 层两个]
const OWN = {
  lenie: [[mk("破魔之心", T.en(30)), mk("学剑的孩子", T.crit(12))], [mk("最初的勇气", T.hp(40)), mk("破魔者", T.atk(18))]],
  weijie: [[mk("不熄", T.dr(10)), mk("再来一次", T.steal(1))], [mk("永不结束", T.hp(50)), mk("未竟之剑", T.atk(18))]],
  selians: [[mk("无言", T.dr(10)), mk("守誓", T.shield(1))], [mk("护卫的剑", T.atk(18)), mk("静默之誓", T.hp(50))]],
  ximeng: [[mk("记仇", T.crit(12)), mk("王的箭", T.atk(12))], [mk("放不下", T.en(35)), mk("金宫之王", T.gem(25))]],
  xiancai: [[mk("记录者", T.gem(25)), mk("焚卷", T.atk(15))], [mk("暗线", T.crit(15)), mk("灰烬", T.ember(2))]],
  yanxin: [[mk("不动如岩", T.dr(12)), mk("源王", T.hp(40))], [mk("恒定", T.shield(2)), mk("山崩", T.atk(18))]],
  chaolin: [[mk("归潮", T.steal(1)), mk("引潮", T.en(30))], [mk("回归", T.hp(40)), mk("潮汐", T.atk(18))]],
  tengxi: [[mk("延续", T.spd(15)), mk("乘风", T.crit(12))], [mk("森林之子", T.steal(2)), mk("风势", T.atk(18))]],
  chenluo: [[mk("看透", T.crit(12)), mk("解析", T.dr(10))], [mk("复刻", T.en(35)), mk("拆解", T.atk(18))]],
  kairi: [[mk("聚人", T.gem(25)), mk("号令", T.en(30))], [mk("精灵王", T.atk(18)), mk("称王", T.hp(50))]],
  pulis: [[mk("替人说话", T.dr(10)), mk("百衲衣", T.shield(1))], [mk("太子", T.hp(40)), mk("缝补", T.steal(1))]],
  gaoerde: [[mk("金宫幸存者", T.dr(12)), mk("看守", T.shield(1))], [mk("护到最后", T.hp(50)), mk("盾矛", T.atk(18))]],
};
const FALLBACK = [[mk("坚韧", T.hp(30)), mk("锐利", T.atk(10))], [mk("老练", T.crit(12)), mk("强健", T.hp(40))]];

/* 某个角色的 5 层天赋：[[选项A, 选项B] ×5] */
export function treeOf(id) {
  const C = CLASS[CLASS_OF[id]] || CLASS.剑士, O = OWN[id] || FALLBACK;
  return [C[0], ROGUE, O[0], C[1], O[1]];
}
/* 按存档里的选择（tal = [0|1|null ×5]）和熟练度等级，返回这局生效的天赋 */
export function activeTalents(id, mastery) {
  const m = (mastery && mastery[id]) || {}, lv = m.lv || 1, tal = m.tal || [], tree = treeOf(id);
  return tree.map((opts, i) => (lv >= TIER_LV[i] && (tal[i] === 0 || tal[i] === 1) ? opts[tal[i]] : null)).filter(Boolean);
}

/* 不死长夜：这个角色已经解锁、可以在赐福里随机出现的天赋 */
export function poolOf(id, mastery) {
  const lv = ((mastery && mastery[id]) || {}).lv || 1, tree = treeOf(id), out = [];
  tree.forEach((opts, i) => { if (lv >= TIER_LV[i]) opts.forEach((o, j) => out.push({ id: `tal${i}${j}`, name: o.name, desc: o.desc, tag: TIER_KIND[i], once: true, apply: o.apply })); });
  return out;
}
