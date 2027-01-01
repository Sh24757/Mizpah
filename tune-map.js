/* 站长编辑页（view-tune.js）里每一项叫什么、能填多少。只有站长打开那一页才下载。
   一行：[路径, 名字, 哪一种, 最小, 最大, 补一句]。最小最大按填的样子写（百分比写 10 就是 10%）。
   哪一种：n 数、i 整数、s 秒、p 百分比、x 倍数、hits「几下攒满」（存的是一下给多少，满 100）、full「最多存几次」（存的是上限，100 一次）。
   新角色加了新数值：没写在这里的不会出现在编辑页，补一行就有了。 */
export const STATS = [
  ["stats.hp", "生命", "i", 10, 2000, "竞技场里再乘 2.5"], ["stats.atk", "攻击", "n", 1, 200, "普攻一下大约是攻击的两倍"],
  ["stats.speed", "跑多快", "i", 60, 600], ["stats.jump", "跳多高", "i", 200, 900], ["stats.airJump", "二段跳多高", "i", 200, 900],
  ["resist", "平常减伤", "p", 0, 80], ["lifesteal", "普攻打中回多少血", "i", 0, 200],
  ["moveMul.t", "普攻要多久", "x", 0.3, 3, "越小出手越快"], ["moveMul.dmg", "普攻伤害", "x", 0.1, 5], ["moveMul.rx", "普攻砍多远", "x", 0.3, 3], ["moveMul.ry", "普攻砍多高", "x", 0.3, 3], ["moveMul.kb", "普攻把人推多远", "x", 0, 4],
  ["recover", "普攻后摇多几秒", "s", 0, 3], ["multiHit", "普攻一刀分几段", "i", 1, 6, "总伤害不变"]
];
export const ENERGY = [
  ["energy.hit", "普攻打中几下攒满", "hits", 1, 100], ["energy.heavy", "重击打中一次给多少", "n", 0, 100, "满 100 放一次"], ["energy.line", "水线打中一次给多少", "n", 0, 100, "满 100 放一次"], ["energy.max", "大招最多存几次", "full", 1, 5]
];
/* 每个角色自己的：按大招、重击、被动这些放一起 */
export const OWN = {
  weijie: [["rush.dmg", "突刺：伤害", "n", 1, 500, "没算对手减伤"], ["rush.dist", "突刺：往前冲多远", "i", 0, 600], ["rush.kb", "突刺：把人推多远", "i", 0, 1500], ["rush.up", "突刺：把人挑多高", "i", 0, 900]],
  selians: [["duel.dmg", "对决：所有伤害", "x", 0.1, 5], ["duel.heavy", "对决：重击再乘", "x", 0.1, 5], ["duel.hit", "对决：挨打后 3 秒伤害", "x", 0.5, 3, "1 就是没有"], ["duel.low", "对决：残血时伤害加多少", "p", 0, 200], ["duel.rec", "对决：残血时后摇短多少", "p", 0, 90], ["beat", "普攻几秒一下（竞技场、忍斗）", "s", 0.2, 3], ["beatRun", "普攻几秒一下（不死长夜）", "s", 0.2, 3], ["combo.hits.0", "重击第一下的伤害（竞技场）", "n", 1, 500, "不死长夜按同样的比例"], ["combo.hits.1", "重击第二下的伤害", "n", 1, 500], ["combo.hits.2", "重击第三下砸地的伤害", "n", 1, 500], ["combo.reach", "砸地震多远", "i", 20, 600], ["combo.kb", "砸地把人推多远", "i", 0, 1500], ["combo.up", "砸地把人挑多高", "i", 0, 900],
    ["heavyShield", "重击三下全中，护盾是生命的", "p", 0, 100]],
  ximeng: [["grudge.t", "记仇：挨打以后几秒内有效", "s", 0.5, 30], ["grudge.add", "记仇：伤害加多少", "p", 0, 300]],
  xiancai: [["recorder", "记录：对手身上最多几根蜡烛", "i", 1, 5]],
  yanxin: [["duel.dmg", "对决：所有伤害", "x", 0.1, 5], ["duel.heavy", "对决：重击再乘", "x", 0.1, 5], ["duel.hit", "对决：挨打后 3 秒伤害", "x", 0.5, 3, "1 就是没有"], ["duel.low", "对决：残血时伤害加多少", "p", 0, 200], ["duel.rec", "对决：残血时后摇短多少", "p", 0, 90], ["beat", "普攻几秒一下（竞技场、忍斗）", "s", 0.2, 3], ["beatRun", "普攻几秒一下（不死长夜）", "s", 0.2, 3], ["stone.ult", "恒定：几秒碰不到他", "s", 0.2, 10], ["stone.shield", "恒定结束，护盾是生命的", "p", 0, 100], ["stone.deal", "不动如岩：打中敌人涨多少", "n", 0, 100, "满 100"], ["stone.take", "不动如岩：挨打涨多少", "n", 0, 100, "满 100"],
    ["stone.emp", "强化普攻留几秒", "s", 0.2, 20], ["stone.empCd", "强化普攻冷却", "s", 0, 30], ["stone.empDmg", "强化普攻伤害", "x", 0.1, 10], ["stone.empRec", "强化普攻后摇", "s", 0.1, 5]],
  tengxi: [["wind.gain", "风势：跑一秒涨多少", "n", 1, 200, "满 100"], ["wind.decay", "风势：站着一秒掉多少", "n", 0, 200], ["wind.hurtDecay", "风势：挨打僵住时一秒掉多少", "n", 0, 300], ["wind.hitLoss", "风势：被打退一次掉多少", "n", 0, 100], ["wind.hold", "风势：打中人以后几秒不掉", "s", 0, 10],
    ["wind.spd", "风势满了，跑快多少", "p", 0, 200], ["wind.dmg", "风势满了，伤害加多少", "p", 0, 300], ["wind.pass", "风势到多少，第三下能穿到背后", "n", 0, 100],
    ["wind.chaseCd", "追云：冷却", "s", 0.1, 60], ["wind.chaseSpd", "追云：冲多快", "i", 200, 2000], ["wind.chaseMin", "追云：没有风势时冲多远", "i", 20, 1000], ["wind.chaseMax", "追云：风势满时冲多远", "i", 20, 1500], ["wind.chaseDamage", "追云：撞上的伤害", "i", 0, 500], ["wind.wallDmg", "追云：顶到墙，再伤害攻击的几倍（再乘 2）", "x", 0, 10], ["wind.wallStun", "追云：顶到墙晕几秒", "s", 0, 5],
    ["wind.ride", "乘风：几秒", "s", 0.5, 30], ["wind.rideCd", "乘风时追云的冷却", "s", 0.1, 10], ["wind.slow", "风痕让人慢多少", "p", 0, 90], ["wind.trailLife", "风痕留几秒", "s", 0.2, 10]],
  chenluo: [["analyze.sightCd", "看透：几秒一次", "s", 0.2, 60], ["analyze.grabCd", "拆解：冷却", "s", 0.2, 60], ["analyze.steal", "拆解抓中，自己伤害加多少", "p", 0, 300, "对手固定少三成"], ["analyze.stealT", "拆解抓中管几秒", "s", 0.2, 30],
    ["analyze.fear", "怕死：血低于多少开始", "p", 0, 100], ["analyze.fearSpd", "怕死：跑多快", "x", 0.2, 3], ["analyze.fearDodge", "怕死：闪避冷却", "n", 0.05, 1, "0.4 是不变，越小越快"], ["analyze.fearDmg", "怕死：伤害", "x", 0.1, 3],
    ["analyze.copyT", "复刻：几秒内要放掉", "s", 1, 60], ["analyze.copyPow", "复刻的威力是原版的", "p", 10, 300]],
  kairi: [["king.heart", "聚人：普攻打中一次攒多少人心", "n", 1, 100, "满 100 来一个手下"], ["king.max", "最多几个手下", "i", 1, 6], ["king.hits", "手下挨几下倒", "i", 1, 50], ["king.hitInv", "手下挨一下以后几秒打不到", "s", 0, 5], ["king.spd", "手下跑多快", "i", 50, 800], ["king.atkCd", "手下几秒砍一刀", "s", 0.2, 10], ["king.dmg", "手下一刀是凯里攻击的", "x", 0, 10], ["king.en", "手下打中一次给凯里多少大招", "n", 0, 100],
    ["king.cmdCd", "号令：冷却", "s", 0.2, 60], ["king.ultT", "称王：几秒", "s", 0.5, 30], ["king.ultMul", "称王：手下伤害", "x", 1, 10], ["king.turnAt", "倒戈：血低于多少时手下反水", "p", 0, 90]],
  gaoerde: [["duel.hp", "对决：生命", "i", 10, 2000, "竞技场里再乘 2.5"], ["duel.atk", "对决：攻击", "n", 1, 200], ["duel.guard.storeMax", "对决：举盾最多还多少", "i", 0, 500], ["guard.blockCut", "举盾：正面减伤", "p", 0, 100], ["guard.storeMax", "举盾：最多存多少伤害还回去", "i", 0, 500], ["guard.counter", "松手还一矛：攻击的几倍（再乘 2）", "x", 0, 10], ["guard.heavyCd", "举盾：冷却", "s", 0, 30], ["guard.blockMove", "举盾时还能走多快", "p", 0, 100], ["guard.blockEn", "正面挡一下给多少大招", "n", 0, 100],
    ["guard.hardPer", "硬化：每层减伤", "p", 0, 15], ["guard.hardMax", "硬化：最多几层", "i", 1, 6], ["guard.hardT", "硬化：几秒没挨打就掉光", "s", 0.2, 30], ["guard.wallT", "盾墙：几秒", "s", 0.5, 30], ["guard.wallMove", "盾墙时跑多快", "p", 0, 200], ["guard.ramDmg", "盾墙结束冲撞：攻击的几倍（再乘 2）", "x", 0, 10]],
  pulis: [["mend.patchHit", "补丁：普攻打中几下缝一块", "i", 1, 20], ["mend.patchMax", "补丁：最多几块", "i", 1, 8], ["mend.patchDr", "补丁：每块减伤", "p", 0, 10], ["mend.healPer", "缝补：每块回最大生命的", "p", 0, 50], ["mend.mendCd", "缝补：冷却", "s", 0.2, 60],
    ["mend.robe", "百衲衣：护盾是最大生命的", "p", 0, 300], ["mend.robeT", "百衲衣：几秒", "s", 0.5, 30], ["mend.robeHeal", "百衲衣撑满，剩下的盾变成血", "p", 0, 100], ["mend.exposed", "衣服给了别人，自己多挨多少", "p", 0, 300], ["mend.share", "2 对 2：替队友分担多少", "p", 0, 100], ["mend.shareCut", "2 对 2：分来的伤害自己吃多少", "p", 0, 100]],
  xiling: [["joy.hop", "光球打中以后再弹几个人", "i", 0, 10], ["joy.hopK", "光球每弹一次，伤害剩", "p", 0, 200], ["joy.blink", "留杖：闪多远", "i", 20, 800], ["joy.caneT", "留杖：拐杖插几秒", "s", 0.5, 60], ["joy.caneCd", "留杖：冷却", "s", 0.2, 60], ["joy.caneGap", "留杖：拐杖几秒丢一颗", "s", 0.1, 10], ["joy.caneDmg", "留杖：拐杖的光球是普攻的", "p", 0, 300], ["joy.swaps", "一根拐杖能换几次位置", "i", 0, 10],
    ["joy.range", "哄堂大笑：最远到哪", "i", 50, 1200], ["joy.laughR", "哄堂大笑：圈多大", "i", 30, 600], ["joy.laugh", "哄堂大笑：笑几秒（不死长夜）", "s", 0, 10], ["joy.laughPvp", "哄堂大笑：笑几秒（竞技场）", "s", 0, 5], ["joy.ult", "哄堂大笑落地：攻击的几倍（不死长夜）", "x", 0, 20], ["joy.ultPvp", "哄堂大笑落地：攻击的几倍（竞技场）", "x", 0, 20], ["joy.pvpAtk", "竞技场里攻击", "x", 0.1, 5],
    ["joy.robeCd", "百衲衣：几秒一次", "s", 0.2, 60], ["joy.robeD", "百衲衣：带走多远", "i", 20, 800]],
  meimo: [["scribe.pageMax", "书页：最多几页", "i", 1, 10], ["scribe.per", "落笔：每页伤害加多少", "p", 0, 50], ["scribe.buffT", "落笔：几秒", "s", 0.2, 60], ["scribe.back", "重写：往回看几秒", "s", 0.5, 8], ["scribe.turn", "重写：掉的血有多少变成护盾", "p", 0, 300], ["scribe.cap", "重写：护盾最多是最大生命的", "p", 0, 200], ["scribe.shieldT", "重写：护盾留几秒", "s", 0.2, 60],
    ["scribe.dmg.l1", "普攻第一笔", "x", 0.1, 5], ["scribe.dmg.l2", "普攻第二笔", "x", 0.1, 5], ["scribe.dmg.l3", "普攻第三笔", "x", 0.1, 5], ["scribe.dmg.air", "空中那一笔", "x", 0.1, 5], ["scribe.dmg.heavy", "重击那一笔", "x", 0.1, 5]],
  feier: [["lean.cd", "对决·投靠：冷却", "s", 0, 60], ["lean.lampR", "对决·投靠：灯照多远", "i", 50, 1200], ["lean.shadeT", "对决·影子：站几秒", "s", 0.5, 60], ["lean.shadeHp", "对决·影子：血是对手的", "p", 1, 200], ["lean.shadeDmg", "对决·影子：伤害是本人的", "p", 0, 200], ["lean.back", "对决：打自己的影子，自己疼多少", "p", 0, 200], ["lean.cane", "对决：拐杖打人", "x", 0.1, 5, "1 是照攻击力算"], ["lean.leash", "对决：离多远算跑出灯光", "i", 100, 2000], ["lean.cover", "对决：躲在影子身后多近有用", "i", 0, 400],
    ["lean.tHit", "对决·信任：影子打中一下", "n", 0, 100, "满 100"], ["lean.tTake", "对决·信任：影子挨一下", "n", 0, 100], ["lean.tSec", "对决·信任：每秒", "n", 0, 100], ["lean.stab.0", "对决·翻脸：没信任时", "x", 0, 20, "攻击 × 它 × 2"], ["lean.stab.1", "对决·翻脸：信任满时", "x", 0, 30, "攻击 × 它 × 2"], ["lean.stun", "对决·翻脸：信任满，本人愣几秒", "s", 0, 5], ["lean.turnT", "对决·倒戈：几秒", "s", 0.5, 30],
    ["lean.fearNear", "对决·怕：有人贴身每秒涨", "n", 0, 200, "满 100"], ["lean.fearHit", "对决·怕：挨一下涨", "n", 0, 100], ["lean.fearDown", "对决·怕：没人时每秒掉", "n", 0, 200], ["lean.spd", "怕到头，跑快多少", "p", 0, 200], ["lean.braveT", "对决·那几夜：几秒", "s", 0.5, 30], ["lean.braveDmg", "对决·那几夜：伤害", "x", 0.5, 5], ["lean.braveRx", "对决·那几夜：一杖扫多宽", "i", 40, 400],
    ["night.cd", "单机·投靠：冷却", "s", 0, 60], ["night.lampR", "单机·投靠：灯照多远", "i", 50, 1200], ["night.dmg", "单机·靠山：打一下", "x", 0.1, 10], ["night.cut", "单机·靠山：挨打只吃", "p", 0, 200], ["night.least", "单机·靠山：挨一下至少掉几成血", "p", 0, 100], ["night.tHit", "单机·信任：打中一下", "n", 0, 100], ["night.tTake", "单机·信任：挨一下", "n", 0, 100], ["night.tKill", "单机·信任：打死一个", "n", 0, 100], ["night.tSec", "单机·信任：每秒", "n", 0, 100],
    ["night.stab.0", "单机·翻脸：没信任时", "x", 0, 50], ["night.stab.1", "单机·翻脸：信任满时", "x", 0, 80], ["night.boom.0", "单机·翻脸炸开：没信任时", "x", 0, 50], ["night.boom.1", "单机·翻脸炸开：信任满时", "x", 0, 50], ["night.heal.0", "单机·翻脸回血：没信任时", "p", 0, 100], ["night.heal.1", "单机·翻脸回血：信任满时", "p", 0, 100], ["night.mad", "单机·没捅死：发疯几秒", "s", 0, 60],
    ["night.fearNear", "单机·怕：身边一只怪每秒涨", "n", 0, 100], ["night.fearHit", "单机·怕：挨一下涨", "n", 0, 100], ["night.braveT", "单机·那几夜：几秒", "s", 0.5, 60], ["night.braveDmg", "单机·那几夜：伤害", "x", 0.5, 10], ["night.turnT", "单机·倒戈：几秒", "s", 0.5, 30], ["night.turnR", "单机·倒戈：灯照多大", "i", 50, 1500], ["night.turnMax", "单机·倒戈：最多几只", "i", 2, 60], ["night.turnHit", "单机·倒戈：互相打一下掉几成血", "p", 1, 100], ["night.blindT", "单机·倒戈：首领看不见他几秒", "s", 0, 30]],
  luoyin: [["purse.max", "钱袋：一共几枚", "i", 1, 40], ["purse.range", "铜钱飞多远", "i", 50, 1200], ["purse.pvpAtk", "对决：所有伤害", "x", 0.1, 5], ["purse.owe", "一个人最多欠几枚", "i", 1, 20], ["purse.heal", "对决：敌人捡一枚回多少血", "p", 0, 50], ["purse.mate", "对决：队友捡一枚回多少血", "p", 0, 50], ["purse.callCd", "收账：冷却", "s", 0.2, 60],
    ["purse.callDmg", "收账：路上碰到人，一枚", "x", 0, 5], ["purse.oweDmg", "收账：从身上扯出来，一枚", "x", 0, 5], ["purse.fade", "收账：同一个人接着挨，后一枚剩", "p", 0, 100], ["purse.ruler", "戒尺敲一下", "x", 0.1, 5], ["purse.classT", "开课：几秒", "s", 0.5, 30], ["purse.classR", "开课：学堂多大", "i", 50, 800], ["purse.chalk", "开课：粉笔头一记", "x", 0, 5]],
  huona: [["notch.max", "刻痕：最多几道", "i", 1, 10], ["notch.dmg", "每道伤害加多少", "p", 0, 50], ["notch.haste", "每道出手快多少", "p", 0, 15], ["notch.hits", "打中几下刻一道", "i", 1, 20], ["notch.ringHits", "旗子圈里打中几下刻一道", "i", 1, 20], ["notch.gate", "掉过一道以后几秒内不再掉", "s", 0, 20],
    ["notch.flagT", "插旗：插几秒", "s", 0.5, 60], ["notch.flagR", "插旗：圈多大", "i", 30, 600], ["notch.shield", "插旗：护盾是最大生命的", "p", 0, 200], ["notch.flagCd", "插旗：收回来几秒后能再插", "s", 0, 60], ["notch.ultT", "站出来：几秒", "s", 0.5, 30], ["notch.ultK", "站出来：每道比平时管用几倍", "x", 1, 5], ["notch.ultR", "站出来：震开多大一圈", "i", 30, 600],
    ["notch.mul.l1", "普攻第一刀", "x", 0.1, 5], ["notch.mul.l2", "普攻第二刀", "x", 0.1, 5], ["notch.mul.l3", "普攻第三刀", "x", 0.1, 5], ["notch.mul.air", "空中那一刀", "x", 0.1, 5], ["notch.mul.dash", "闪攻那一刀", "x", 0.1, 5], ["notch.mul.heavy", "插旗那一下", "x", 0.1, 5], ["notch.mul.stand", "站出来那一下", "x", 0.1, 5]],
  beike: [["lance.tip", "枪尖：伤害加多少", "p", 0, 300], ["lance.tipAt", "枪尖：从够得着的百分之几开始算", "p", 0, 100], ["lance.push", "枪尖：多推多远", "i", 0, 600], ["lance.rush", "第三下：往前冲多远", "i", 0, 400], ["lance.ultT", "城还在：几秒", "s", 0.5, 30], ["lance.ultK", "城还在：伤害", "x", 1, 5], ["lance.ultR", "城还在：够得多远", "x", 1, 3], ["lance.copy", "尘洛复刻：伤害加多少", "p", 0, 300],
    ["lance.mul.l1", "普攻第一下", "x", 0.1, 5], ["lance.mul.l2", "普攻第二下", "x", 0.1, 5], ["lance.mul.l3", "普攻第三下", "x", 0.1, 5], ["lance.mul.air", "空中那一下", "x", 0.1, 5], ["lance.mul.dash", "闪避途中那一枪", "x", 0.1, 5], ["lance.mul.h1", "清路：横着那一圈", "x", 0.1, 5], ["lance.mul.h2", "清路：竖着那一圈", "x", 0.1, 5],
    ["lance.reach.l1", "普攻第一下够多远", "i", 20, 400], ["lance.reach.l2", "普攻第二下够多远", "i", 20, 400], ["lance.reach.l3", "普攻第三下够多远", "i", 20, 400], ["lance.reach.h1", "清路：横着那一圈多大", "i", 20, 400], ["lance.reach.h2", "清路：竖着那一圈多大", "i", 20, 400]],
  yangu: [["duel.wrath.dmg.l1", "对决：普攻第一刀", "x", 0.1, 5], ["duel.wrath.dmg.l2", "对决：普攻第二刀", "x", 0.1, 5], ["duel.wrath.dmg.l3", "对决：普攻第三刀", "x", 0.1, 5], ["duel.wrath.dmg.air", "对决：空中那一刀", "x", 0.1, 5], ["duel.wrath.dmg.dash", "对决：闪攻那一刀", "x", 0.1, 5], ["duel.wrath.tank", "对决：真伤打重装", "x", 0.1, 10], ["duel.wrath.tankTake", "对决：挨重装一下涨多少怒气", "n", 0, 100], ["wrath.take", "怒气：挨一下涨多少", "n", 0, 100, "满 100"], ["wrath.quiet", "怒气：几秒没出手算忍着", "s", 0, 20], ["wrath.quietTake", "怒气：忍着挨一下涨多少", "n", 0, 100], ["wrath.tankTake", "怒气：挨重装一下涨多少", "n", 0, 100], ["wrath.deal", "怒气：打中一下涨多少", "n", 0, 100], ["wrath.cuts", "怒气满了，几刀真伤", "i", 1, 20],
    ["wrath.dmg.l1", "普攻第一刀", "x", 0.1, 5], ["wrath.dmg.l2", "普攻第二刀", "x", 0.1, 5], ["wrath.dmg.l3", "普攻第三刀", "x", 0.1, 5], ["wrath.dmg.air", "空中那一刀", "x", 0.1, 5], ["wrath.dmg.dash", "闪攻那一刀", "x", 0.1, 5],
    ["wrath.heavy", "戏刃：真伤多少", "i", 1, 1000], ["wrath.shield", "戏刃打中，护盾是最大生命的", "p", 0, 200], ["wrath.shieldT", "戏刃的护盾留几秒", "s", 0.2, 60], ["wrath.shieldCd", "戏刃的护盾几秒一次", "s", 0, 60], ["wrath.tank", "真伤打重装", "x", 0.1, 10],
    ["wrath.ult", "止戈：底子伤害", "i", 1, 1000], ["wrath.ultMore", "止戈：怒气满再加多少", "i", 0, 1000], ["wrath.heal", "止戈：回最大生命的", "p", 0, 100], ["wrath.burst", "止戈以后，怒气满几秒", "s", 0.2, 30], ["wrath.reach", "止戈：砍多远", "i", 40, 600]]
};
export const HERO_TEXT = [["title", "称号"], ["era", "时代"], ["desc", "简介"], ["skill.name", "大招的名字"], ["skill.desc", "大招说明"], ["passive.name", "被动的名字"], ["passive.desc", "被动说明"], ["styleDesc", "玩法说明"]];
export const FOE = [["hp", "血", "i", 1, 5000], ["dmg", "伤害", "i", 1, 500], ["sp", "跑多快", "i", 5, 900]];
export const DIFFS = [["normal", "普通（无尽也跟着它）"], ["hard", "困难"], ["abyss", "归弃"]];
export const DIFF_ROWS = [["hp", "怪的血", "x", 0.1, 20], ["dmg", "怪的伤害", "x", 0.1, 20], ["gem", "给的源晶", "x", 0, 100]];

/* 存的数 ↔ 填的数 */
const r = (v, n = 2) => +(+v).toFixed(n);
export const show = (kind, v) => (kind === "p" ? r(v * 100) : kind === "hits" ? (v ? r(100 / v) : 0) : kind === "full" ? r(v / 100) : r(v, 3));
export const back = (kind, x) => (kind === "p" ? r(x / 100, 6) : kind === "hits" ? 100 / x : kind === "full" ? Math.round(x * 100) : x);
export const UNIT = { p: "%", s: "秒", x: "倍", hits: "下", full: "次" };
const isInt = { i: 1, hits: 1, full: 1 };
/* 填得对不对：返回一句为什么不行，null = 可以 */
export function wrong(kind, min, max, text) {
  const s = String(text).trim(), x = Number(s);
  if (!s || !Number.isFinite(x)) return "要填一个数字";
  if (isInt[kind] && !Number.isInteger(x)) return "要填整数";
  if (x < min || x > max) return `能填 ${min} 到 ${max}`;
  return null;
}

/* 说明里会怎么写这个数：[写法, …]，同一格的新旧写法对应着换 */
const CN = ["", "一", "两", "三", "四", "五", "六", "七", "八", "九"], cheng = (p) => (p % 10 === 0 && p > 0 && p < 100 ? CN[p / 10] + "成" : p === 50 ? "一半" : null);
const says = (kind, v) => {
  const x = show(kind, v);
  if (kind === "p") return [x + "%", cheng(x), x === 20 ? "二成" : null];
  if (kind === "s") return [x + " 秒", x + "秒"];
  if (kind === "x") return ["×" + x, x + " 倍"];
  if (kind === "hits") return [x + " 下"];
  if (kind === "full") return [x + " 次", CN[x] ? CN[x] + "次" : null, x === 3 ? "三格" : null];
  return x >= 10 ? [String(x)] : ["个", "根", "层", "块", "刀", "段", "下", "点"].map((u) => `${x} ${u}`);
};
/* 在一段字里找旧的数：[{ at 在第几个字, old, now }]。now 是照同样写法换成新的数 */
export function findOld(text, kind, was, now) {
  const A = says(kind, was), B = says(kind, now), out = [];
  A.forEach((old, i) => {
    if (!old || B.includes(old)) return;
    for (let at = text.indexOf(old); at >= 0; at = text.indexOf(old, at + old.length)) {
      const a = text[at - 1] || "", z = text[at + old.length] || "";
      if (/[\d.]/.test(old[0]) && /[\d.]/.test(a)) continue;
      if (/\d$/.test(old) && /[\d.%]/.test(z)) continue;
      if (/\d$/.test(old) && /^\s?[秒倍下]/.test(text.slice(at + old.length)) && kind !== "x") continue; /* 「40 秒」不是血 40 */
      if (!out.some((o) => o.at === at)) out.push({ at, old, now: B[i] || B[0] });
    }
  });
  return out;
}
