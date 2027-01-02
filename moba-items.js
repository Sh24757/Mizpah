/* 长夜争锋的装备（2026-12-27）：名字、价钱、加什么、由什么合成、有什么特效；还有每个角色推荐买什么。规则在 moba.js，商店的样子在 moba-ui.js。
   一件：
     n 名字，c 哪一类（atk 攻击、mag 法术、def 防御、boot 移动、jun 打野、sup 辅助），t 第几级（1 小件、2 中件、3 大件），p 总价，from 由哪几件合成（已经有的小件会抵价），
     st 加的属性，ic 图标 [形状, 颜色, 深色]，say 特效那句话（数字跟下面的写法对着改）
     特效写成几个钩子，E 是 moba.js 的工具箱：
       hit(E, u, v, h)    普攻打中 v 以后
       skill(E, u, v, h)  技能打中 v 以后（一招打中好几个，每个都会来一次）
       hurt(E, u, h, by)  自己挨打前，改 h.dmg
       mul(E, u, v, h)    自己打人前，返回伤害乘多少
       tick(E, u, dt)     每一帧
       down(E, u)         要倒下时，返回 true = 没倒
       use(E, u)          主动：按一下按键，返回 true 才进冷却；cd 几秒
     u.it 是装备自己记东西的地方（冷却、层数）
   属性：atk 攻击、ap 法强、hp 生命、def 护甲、res 魔抗、as 攻速、crit 暴击、critD 暴击伤害、ls 吸血、sv 法术吸血、cdr 冷却、spd 移速、spdP 移速几成、pen / penP 穿甲、mpen / mpenP 穿魔、reg 每 5 秒回血、ten 韧性（被控制的时间短几成） */
import * as F from "./brawl-fx.js?v=1798869375";
const { ink } = F;

/* 特效在冷却就返回 false；好了就开始算冷却 */
const ready = (E, u, k, cd) => { if ((u.it[k] || 0) > E.S.time) return false; u.it[k] = E.S.time + cd; return true; };
const lvl = (u) => u.lv || 1;

export const ITEMS = {
  /* ---------- 攻击 ---------- */
  dagger: { n: "短刀", c: "atk", t: 1, p: 250, st: { atk: 20 }, ic: ["knife", "#cfd8ea", "#7a88a8"] },
  glove: { n: "皮手套", c: "atk", t: 1, p: 290, st: { as: 0.1 }, ic: ["glove", "#d9a066", "#8a5a34"] },
  whet: { n: "磨刀石", c: "atk", t: 1, p: 320, st: { crit: 0.08 }, ic: ["stone", "#b8c0d4", "#6c7690"] },
  fang: { n: "兽牙", c: "atk", t: 1, p: 410, st: { ls: 0.08 }, ic: ["fang", "#fff0d8", "#c9564a"] },
  blade: { n: "长刃", c: "atk", t: 2, p: 900, from: ["dagger", "dagger"], st: { atk: 60 }, ic: ["sword", "#e6edfa", "#5f7fb8"] },
  claws: { n: "双钩", c: "atk", t: 2, p: 850, from: ["glove", "glove"], st: { as: 0.25 }, ic: ["claw", "#ffd98a", "#a86a34"] },
  lens: { n: "鹰眼镜", c: "atk", t: 2, p: 860, from: ["glove", "whet"], st: { as: 0.1, crit: 0.16 }, ic: ["eye", "#ffd24a", "#8a5a1c"] },
  spike: { n: "破甲锥", c: "atk", t: 2, p: 860, from: ["dagger", "dagger"], st: { atk: 35, pen: 60 }, ic: ["spear", "#ffb06a", "#8a4a2a"] },
  vial: { n: "饮血匕", c: "atk", t: 2, p: 980, from: ["fang", "dagger"], st: { atk: 30, ls: 0.13 }, ic: ["knife", "#ff8a7a", "#9a2a34"] },
  nightfall: { n: "断夜", c: "atk", t: 3, p: 2130, from: ["blade", "whet", "dagger"], st: { atk: 130, crit: 0.2, critD: 0.4 }, ic: ["sword", "#c9a6ff", "#4a2f9a"], say: "暴击的伤害再多四成。" },
  gale: { n: "疾风弩", c: "atk", t: 3, p: 2100, from: ["claws", "lens"], st: { as: 0.35, crit: 0.2 }, ic: ["bow", "#9af0c8", "#2a8a6a"], say: "普攻打中一下，攻速多 6%，最多叠五层，3 秒不打就掉。", hit(E, u) { const n = Math.min(5, ((u.buffs.gale || {}).n || 0) + 1); E.buff(u, "gale", 3, { as: 0.06 * n }, { n }); } },
  maul: { n: "碎门锤", c: "atk", t: 3, p: 2120, from: ["spike", "blade"], st: { atk: 90, cdr: 0.1, penP: 0.4 }, ic: ["hammer", "#ffb06a", "#9a4a2a"], say: "打人的时候，对方的护甲当作少了四成。" },
  moon: { n: "月下饮", c: "atk", t: 3, p: 2050, from: ["vial", "blade"], st: { atk: 100, ls: 0.25 }, ic: ["fang", "#ffd0d8", "#b03a5a"], say: "血少于三成时，马上长出一层护盾，60 秒一次。", tick(E, u) { if (u.hp < u.max * 0.3 && !u.dead && ready(E, u, "moon", 60)) { E.shield(u, 480 + 60 * lvl(u), 6); E.tag(u, "月下饮", "#ffb0c0"); } } },
  hunter: { n: "猎首刀", c: "atk", t: 3, p: 2500, from: ["blade", "blade"], st: { atk: 175 }, ic: ["axe", "#ff9a7a", "#8a2a2a"], say: "对方血不到一半时，伤害多两成五。", mul: (E, u, v) => (v.hp < v.max * 0.5 ? 1.25 : 1) },
  chain: { n: "连珠弦", c: "atk", t: 3, p: 1950, from: ["claws", "glove"], st: { as: 0.4, spdP: 0.06 }, ic: ["bow", "#ffe27a", "#b8842a"], say: "每打中三下普攻，第三下弹出一串光，再打旁边三个敌人。", hit(E, u, v) { u.it.chain = (u.it.chainN = (u.it.chainN || 0) + 1); if (u.it.chainN < 3) return; u.it.chainN = 0; const L = E.around(v.x, v.y, 380, u).filter((q) => q !== v && !q.still).slice(0, 3); for (const q of [v, ...L]) E.hurt(q, 90 + 12 * lvl(u), u, { type: "ap", src: "item" }); const P = [v, ...L].map((q) => [q.x, q.y]); E.fx({ t: 0.3, draw: (g, k) => { for (let i = 0; i + 1 < P.length; i++) g.ribbon([[P[i][0], P[i][1], 34, 5 * (1 - k), 1], [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, 52, 6 * (1 - k), 1], [P[i + 1][0], P[i + 1][1], 34, 4 * (1 - k), 1]], ink("#ffe27a", 1 - k)); } }); } },
  frostaxe: { n: "霜牙斧", c: "atk", t: 3, p: 2060, from: ["blade", "ruby"], st: { atk: 80, hp: 600, cdr: 0.15 }, ic: ["axe", "#9adcff", "#2a5a9a"], say: "普攻、技能打中的人跑慢两成五，1.5 秒。", hit(E, u, v) { E.slow(v, 0.25, 1.5); }, skill(E, u, v) { E.slow(v, 0.25, 1.5); } },
  ember: { n: "残灯", c: "atk", t: 3, p: 1980, from: ["claws", "fang"], st: { atk: 60, as: 0.3, spdP: 0.05 }, ic: ["lamp", "#ff9a5a", "#7a3a2a"], say: "要命的一下打不死你：0.8 秒里不会倒，之后跑快两成。90 秒一次。", down(E, u) { if (!ready(E, u, "ember", 90)) return false; u.hp = Math.max(1, u.hp); u.lockT = Math.max(u.lockT, 0.8); E.buff(u, "emberRun", 2, { spdP: 0.2 }); E.tag(u, "残灯", "#ffb46a", true); E.fx({ t: 0.8, draw: (g, k) => F.beam(g, u.x, u.y, 30, k, "#ff9a5a") }); return true; } },
  edge: { n: "削骨剑", c: "atk", t: 3, p: 1980, from: ["vial", "claws"], st: { atk: 40, as: 0.3, ls: 0.1 }, ic: ["sword", "#fff0d8", "#a8763a"], say: "普攻多打对方现在血量的 7%。", hit(E, u, v) { if (v.still) return; E.hurt(v, Math.min(v.hp * 0.07, v.kind === "hero" ? 9999 : 160), u, { type: "ad", src: "item" }); } },
  /* ---------- 法术 ---------- */
  spark: { n: "萤石", c: "mag", t: 1, p: 300, st: { ap: 40 }, ic: ["gem", "#9adcff", "#3a7ac8"] },
  page: { n: "旧书页", c: "mag", t: 1, p: 320, st: { ap: 20, cdr: 0.05 }, ic: ["page", "#f4e8c8", "#b8945a"] },
  crystal: { n: "亮晶杖", c: "mag", t: 2, p: 820, from: ["spark", "spark"], st: { ap: 115 }, ic: ["staff", "#a8c8ff", "#4a5ac8"] },
  scroll: { n: "咒文书", c: "mag", t: 2, p: 780, from: ["spark", "page"], st: { ap: 80, cdr: 0.1 }, ic: ["book", "#c8a0ff", "#5a34a8"] },
  soul: { n: "噬魂瓶", c: "mag", t: 2, p: 860, from: ["spark"], st: { ap: 80, sv: 0.12 }, ic: ["cup", "#c8a0ff", "#6a2a8a"] },
  needle: { n: "碎魔针", c: "mag", t: 2, p: 900, from: ["spark", "spark"], st: { ap: 85, mpen: 45 }, ic: ["spear", "#ff9ae0", "#8a2a7a"] },
  eternal: { n: "长明杖", c: "mag", t: 3, p: 2300, from: ["crystal", "crystal"], st: { ap: 230 }, ic: ["staff", "#ffe27a", "#c8842a"], say: "法强再多三成。", apMul: 0.3 },
  echo: { n: "回声珠", c: "mag", t: 3, p: 2100, from: ["crystal", "scroll"], st: { ap: 220, spdP: 0.07 }, ic: ["orb", "#8fe8ff", "#2a6ab8"], say: "技能打中人时炸开一圈，5 秒一次。", skill(E, u, v) { if (!ready(E, u, "echo", 5)) return; const { x, y } = v; for (const q of E.around(x, y, 190, u)) if (!q.still) E.hurt(q, 90 + 0.45 * u.st.ap, u, { type: "ap", src: "item" }); E.fx({ t: 0.4, draw: (g, k) => F.shock(g, x, y, 190, k, "#8fe8ff", 9, 24) }); } },
  frostbook: { n: "霜页", c: "mag", t: 3, p: 2050, from: ["crystal", "ruby"], st: { ap: 170, hp: 700 }, ic: ["book", "#9ad8ff", "#2a5aa8"], say: "技能打中的人跑慢两成五，1.5 秒。", skill(E, u, v) { E.slow(v, 0.25, 1.5); } },
  pyre: { n: "焚字卷", c: "mag", t: 3, p: 2000, from: ["scroll", "ruby"], st: { ap: 150, hp: 500, cdr: 0.1 }, ic: ["page", "#ffb06a", "#c8482a"], say: "技能打中的人烧 3 秒，每秒掉最大生命的 1.6%。", skill(E, u, v) { if (!v.still) E.burn(v, u, Math.min(v.max * 0.016, v.kind === "hero" ? 9999 : 90), 3, "ap"); } },
  pierce: { n: "穿心针", c: "mag", t: 3, p: 2110, from: ["needle", "crystal"], st: { ap: 215, mpenP: 0.4 }, ic: ["spear", "#ff7ac8", "#9a2a6a"], say: "打人的时候，对方的魔抗当作少了四成。" },
  chalice: { n: "吸月杯", c: "mag", t: 3, p: 2060, from: ["soul", "crystal"], st: { ap: 170, hp: 300, sv: 0.25, cdr: 0.1 }, ic: ["cup", "#d8b0ff", "#5a2a9a"], say: "技能打出去的伤害，四分之一变成自己的血。" },
  hourglass: { n: "定时沙漏", c: "mag", t: 3, p: 1980, from: ["crystal", "mail"], st: { ap: 150, def: 150, cdr: 0.1 }, ic: ["glass", "#ffe27a", "#a8762a"], cd: 80, say: "按一下：1.5 秒里谁也碰不到你，你也不能动。80 秒一次。", use(E, u) { if (u.dive || u.run) return false; u.goldT = 1.5; u.act = null; u.wind = null; E.tag(u, "定时沙漏", "#ffe27a", true); return true; } },
  sage: { n: "贤者书", c: "mag", t: 3, p: 2600, from: ["crystal", "crystal"], st: { ap: 370 }, ic: ["book", "#ffe27a", "#8a4ac8"], say: "没有别的，就是法强特别高。" },
  wisp: { n: "灵刃", c: "mag", t: 3, p: 1930, from: ["crystal", "claws"], st: { ap: 140, as: 0.3, cdr: 0.1 }, ic: ["sword", "#a8f0ff", "#3a5ac8"], say: "放完技能，下一次普攻多打一份法术伤害，2.5 秒一次。", cast(E, u) { u.it.wispOn = E.S.time + 5; }, hit(E, u, v) { if ((u.it.wispOn || 0) < E.S.time || !ready(E, u, "wisp", 2.5)) return; u.it.wispOn = 0; E.hurt(v, 80 + 0.55 * u.st.ap, u, { type: "ap", src: "item" }); const { x, y } = v; E.fx({ t: 0.3, draw: (g, k) => F.pop(g, x, y, 34, k, "#a8f0ff", 1.2) }); } },
  /* ---------- 防御 ---------- */
  ruby: { n: "红石", c: "def", t: 1, p: 300, st: { hp: 300 }, ic: ["gem", "#ff8a8a", "#b83a4a"] },
  cloth: { n: "布甲", c: "def", t: 1, p: 220, st: { def: 90 }, ic: ["armor", "#d8c49a", "#8a6a44"] },
  charm: { n: "护符", c: "def", t: 1, p: 220, st: { res: 90 }, ic: ["ring", "#9ae0d8", "#2a7a8a"] },
  herb: { n: "回春草", c: "def", t: 1, p: 160, st: { reg: 35 }, ic: ["leaf", "#8fe06a", "#2f8a44"] },
  heart: { n: "大红石", c: "def", t: 2, p: 900, from: ["ruby", "ruby"], st: { hp: 1000 }, ic: ["heart", "#ff7a7a", "#a82a3a"] },
  mail: { n: "链甲", c: "def", t: 2, p: 720, from: ["cloth", "cloth"], st: { def: 210 }, ic: ["armor", "#c8d2e6", "#5a6a8a"] },
  cloak: { n: "符文披风", c: "def", t: 2, p: 740, from: ["charm", "charm"], st: { res: 200, reg: 30 }, ic: ["cloak", "#8ad0e8", "#2a5a8a"] },
  hide: { n: "硬皮", c: "def", t: 2, p: 780, from: ["ruby", "cloth"], st: { hp: 500, def: 110 }, ic: ["armor", "#c89a6a", "#6a4428"] },
  warden: { n: "守夜甲", c: "def", t: 3, p: 2150, from: ["mail", "heart"], st: { hp: 1000, def: 340 }, ic: ["armor", "#8fa8e8", "#2f3f8a"], say: "打你的人，攻速慢三成，2 秒。", hurt(E, u, h, by) { if (by && by.kind === "hero") E.buff(by, "warden", 2, { as: -0.3 }); } },
  thorn: { n: "荆棘铠", c: "def", t: 3, p: 1900, from: ["mail", "dagger"], st: { atk: 40, def: 400 }, ic: ["armor", "#9ad86a", "#3a6a2a"], say: "挨了普攻和物理伤害，两成弹回去。", hurt(E, u, h, by) { if (by && by !== u && h.type === "ad" && h.src !== "thorn" && !by.still) E.hurt(by, h.dmg * 0.2, u, { type: "ap", src: "thorn" }); } },
  ward: { n: "避魔袍", c: "def", t: 3, p: 2080, from: ["cloak", "heart"], st: { hp: 900, res: 340 }, ic: ["cloak", "#b8a0ff", "#4a3a9a"], say: "每 18 秒长出一层护盾，只挡法术伤害。", tick(E, u) { if (u.magicT > 0 || u.dead || !ready(E, u, "ward", 18)) return; u.magic = 320 + 85 * lvl(u); u.magicT = 18; } },
  furnace: { n: "炉心甲", c: "def", t: 3, p: 1900, from: ["heart", "cloth"], st: { hp: 1000, def: 230 }, ic: ["armor", "#ff9a5a", "#a83a1a"], say: "身边的敌人一直被烤，每秒掉血；你的血越厚越痛。", tick(E, u, dt) { if ((u.it.furn = (u.it.furn || 0) - dt) > 0 || u.dead) return; u.it.furn = 0.5; for (const q of E.around(u.x, u.y, 200, u)) if (!q.still) E.hurt(q, (45 + u.max * 0.014) * 0.5 * (q.kind === "hero" ? 1 : 1.6), u, { type: "ap", src: "aura" }); }, glow: "#ff8a3a" },
  undying: { n: "不灭衣", c: "def", t: 3, p: 2100, from: ["mail", "cloak"], st: { def: 150, res: 150 }, ic: ["cloak", "#ffe9a0", "#b8842a"], say: "倒下后原地再站起来，带着三成血。160 秒一次。", down(E, u) { if (!ready(E, u, "undying", 160)) return false; u.hp = 1; u.goldT = 1.8; u.act = null; u.wind = null; u.run = null; u.it.rise = E.S.time + 1.75; E.tag(u, "不灭衣", "#ffe27a", true); return true; }, tick(E, u) { if (u.it.rise && E.S.time >= u.it.rise) { u.it.rise = 0; u.hp = Math.max(u.hp, u.max * 0.3); E.fx({ t: 0.8, draw: (g, k) => F.beam(g, u.x, u.y, 34, k, "#ffe27a") }); E.snd(u)?.revive(); } } },
  bloodstone: { n: "血石", c: "def", t: 3, p: 2050, from: ["heart", "heart"], st: { hp: 2000 }, ic: ["heart", "#ff5a6a", "#7a1a2a"], say: "4 秒没挨打，每秒回最大生命的 3%。", tick(E, u, dt) { if (!u.dead && E.S.time - u.hurtAt > 4 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.03 * dt); } },
  froststone: { n: "寒霜盾", c: "def", t: 3, p: 2060, from: ["hide", "scroll"], st: { hp: 800, def: 260, cdr: 0.2 }, ic: ["shield", "#a8e4ff", "#2a6aa8"], say: "放完技能，下一次普攻炸开一圈霜，圈里的人跑慢三成。", cast(E, u) { u.it.frostOn = E.S.time + 5; }, hit(E, u, v) { if ((u.it.frostOn || 0) < E.S.time || !ready(E, u, "frost", 2.5)) return; u.it.frostOn = 0; const { x, y } = v; for (const q of E.around(x, y, 170, u)) if (!q.still) { E.hurt(q, 80 + 0.02 * u.max, u, { type: "ad", src: "item" }); E.slow(q, 0.3, 2); } E.fx({ t: 0.45, draw: (g, k) => F.shock(g, x, y, 170, k, "#a8e4ff", 10, 20) }); } },
  watch: { n: "守望灯", c: "def", t: 3, p: 1950, from: ["hide", "charm"], st: { hp: 900, def: 100, res: 120, cdr: 0.1 }, ic: ["lamp", "#8fe8ff", "#2a5a9a"], cd: 55, say: "按一下：身边的队友都得到一层护盾，4 秒。55 秒一次。", use(E, u) { for (const q of [u, ...E.allies(u, 620)]) E.shield(q, 420 + 75 * lvl(u), 4); E.tag(u, "守望灯", "#8fe8ff", true); E.fx({ t: 0.7, draw: (g, k) => F.shock(g, u.x, u.y, 620, k, "#8fe8ff", 14, 30) }); return true; } },
  /* ---------- 移动 ---------- */
  boots: { n: "布靴", c: "boot", t: 1, p: 250, st: { spd: 26 }, ic: ["boot", "#d8b07a", "#7a5230"] },
  bIron: { n: "铁底靴", c: "boot", t: 3, p: 710, from: ["boots", "cloth"], st: { spd: 52, def: 110 }, ic: ["boot", "#b8c4dc", "#4a5a7a"], say: "挨到普攻，少掉一成二。", hurt(E, u, h) { if (h.src === "atk") h.dmg *= 0.88; } },
  bCalm: { n: "静心靴", c: "boot", t: 3, p: 710, from: ["boots", "charm"], st: { spd: 52, res: 110, ten: 0.35 }, ic: ["boot", "#9ae0d8", "#2a6a7a"], say: "被晕、被减速的时间短三成五。" },
  bCool: { n: "冷灯靴", c: "boot", t: 3, p: 710, from: ["boots", "page"], st: { spd: 52, cdr: 0.15 }, ic: ["boot", "#c8a0ff", "#4a2a8a"], say: "技能好得更快。" },
  bCurse: { n: "碎咒靴", c: "boot", t: 3, p: 710, from: ["boots", "spark"], st: { spd: 52, mpen: 75 }, ic: ["boot", "#ff9ae0", "#7a2a6a"], say: "法术更能打穿魔抗。" },
  bQuick: { n: "疾步靴", c: "boot", t: 3, p: 710, from: ["boots", "glove"], st: { spd: 52, as: 0.3 }, ic: ["boot", "#ffd24a", "#a8701a"], say: "出手更快。" },
  bWind: { n: "追风靴", c: "boot", t: 3, p: 640, from: ["boots"], st: { spd: 52 }, ic: ["boot", "#9af0a0", "#2a8a4a"], say: "4 秒没打人也没挨打，再多跑快 50。", tick(E, u) { if (E.S.time - Math.max(u.hurtAt, u.hitAt) > 4) E.buff(u, "wind", 0.5, { spd: 50 }); } },
  /* ---------- 打野 ---------- */
  knife: { n: "猎刀", c: "jun", t: 1, p: 250, st: {}, ic: ["knife", "#b8e08a", "#4a7a2a"], hunt: 0.45, say: "打野怪的伤害多四成五，拿的金币、经验多两成。" },
  jBlade: { n: "猎王刃", c: "jun", t: 3, p: 2050, from: ["knife", "blade"], st: { atk: 105, as: 0.12 }, ic: ["sword", "#b8f07a", "#3a7a2a"], hunt: 0.45, say: "跟猎刀一样好打野；每清掉一只大野怪，攻击再多 3，最多 45。", camp(E, u) { u.it.trophy = Math.min(15, (u.it.trophy || 0) + 1); E.buff(u, "trophy", 1e9, { atk: 3 * u.it.trophy }, { n: u.it.trophy }); } },
  jStaff: { n: "猎魂杖", c: "jun", t: 3, p: 2000, from: ["knife", "crystal"], st: { ap: 180, cdr: 0.1 }, ic: ["staff", "#b8f07a", "#3a7a5a"], hunt: 0.45, say: "跟猎刀一样好打野；每清掉一只大野怪，法强再多 6，最多 90。", camp(E, u) { u.it.trophy = Math.min(15, (u.it.trophy || 0) + 1); E.buff(u, "trophy", 1e9, { ap: 6 * u.it.trophy }, { n: u.it.trophy }); } },
  jHide: { n: "猎山甲", c: "jun", t: 3, p: 1950, from: ["knife", "heart"], st: { hp: 900, def: 110, res: 60 }, ic: ["armor", "#b8f07a", "#4a6a2a"], hunt: 0.45, say: "跟猎刀一样好打野；身边的敌人每秒掉一点血。", tick(E, u, dt) { if ((u.it.jh = (u.it.jh || 0) - dt) > 0 || u.dead) return; u.it.jh = 0.5; for (const q of E.around(u.x, u.y, 190, u)) if (!q.still) E.hurt(q, (30 + u.max * 0.01) * 0.5 * (q.kind === "hero" ? 1 : 1.8), u, { type: "ap", src: "aura" }); } },
  /* ---------- 辅助 ---------- */
  lantern: { n: "提灯", c: "sup", t: 1, p: 300, st: { hp: 150, reg: 20 }, ic: ["lamp", "#ffe27a", "#a8762a"], share: 1, say: "队友在身边打死小兵、野怪，你也拿到一份金币，不会分走他们的。" },
  guide: { n: "引路灯", c: "sup", t: 3, p: 1750, from: ["lantern", "hide"], st: { hp: 750, def: 100, cdr: 0.1 }, ic: ["lamp", "#fff0a0", "#c8842a"], share: 1, say: "跟提灯一样；身边的队友护甲、魔抗多 50，跑快 5%。", tick(E, u, dt) { if ((u.it.gd = (u.it.gd || 0) - dt) > 0 || u.dead) return; u.it.gd = 0.5; for (const q of E.allies(u, 700)) E.buff(q, "guide", 1, { def: 50, res: 50, spdP: 0.05 }); }, glow: "#ffe27a" }
};
for (const k in ITEMS) { const I = ITEMS[k]; I.id = k; I.from = I.from || []; I.up = []; } for (const k in ITEMS) for (const q of new Set(ITEMS[k].from)) ITEMS[q].up.push(k);

export const CATS = [["atk", "攻击"], ["mag", "法术"], ["def", "防御"], ["boot", "移动"], ["jun", "打野"], ["sup", "辅助"]];
export const STAT = { atk: "攻击", ap: "法强", hp: "生命", def: "护甲", res: "魔抗", as: "攻速", crit: "暴击", critD: "暴击伤害", ls: "吸血", sv: "法术吸血", cdr: "冷却缩短", spd: "移速", spdP: "移速", pen: "穿甲", penP: "穿甲", mpen: "穿魔", mpenP: "穿魔", reg: "每 5 秒回血", ten: "韧性" };
const PCT = new Set(["as", "crit", "critD", "ls", "sv", "cdr", "spdP", "penP", "mpenP", "ten"]);
export const statSay = (st) => Object.entries(st).map(([k, v]) => `+${PCT.has(k) ? Math.round(v * 100) + "%" : v} ${STAT[k]}`);

/* 现在有 have 这些（id 的列表），买 id 还要多少钱、会用掉哪几件 */
export function quote(have, id) {
  const left = have.slice(), used = []; const need = (k, top) => { if (!top) { const i = left.indexOf(k); if (i >= 0) { left.splice(i, 1); used.push(k); return 0; } } const I = ITEMS[k], parts = I.from.reduce((s, q) => s + need(q), 0), base = I.p - I.from.reduce((s, q) => s + ITEMS[q].p, 0); return base + parts; }; const cost = need(id, true); return { cost, used, left };
}
/* 照着想要的一整套，下一件先买什么：钱够大件就买大件，不够就先买里面买得起的小件 */
export function nextBuy(have, goal, gold) {
  const left = have.slice(); for (const id of goal) { const i = left.indexOf(id); if (i >= 0) { left.splice(i, 1); continue; } const pick = (k) => { const q = quote(left, k); if (q.cost <= gold && have.length - q.used.length < 6) return k; for (const p of ITEMS[k].from) { const j = left.indexOf(p); if (j >= 0) { left.splice(j, 1); continue; } const r = pick(p); if (r) return r; } return null; }; return { want: id, buy: pick(id) }; } return { want: null, buy: null };
}

/* 推荐出装：六件，按顺序买 */
export const BUILDS = {
  lenie: ["frostaxe", "bCool", "maul", "moon", "hunter", "undying"], weijie: ["edge", "bQuick", "frostaxe", "moon", "maul", "undying"], selians: ["furnace", "bIron", "frostaxe", "warden", "bloodstone", "ward"],
  ximeng: ["nightfall", "bQuick", "gale", "maul", "moon", "ember"], xiancai: ["maul", "bCool", "hunter", "moon", "nightfall", "ember"], yanxin: ["furnace", "bCalm", "warden", "ward", "bloodstone", "froststone"],
  chaolin: ["echo", "bCurse", "frostbook", "eternal", "pierce", "hourglass"], tengxi: ["frostaxe", "bCool", "maul", "hunter", "moon", "ember"], chenluo: ["echo", "bCurse", "pyre", "eternal", "pierce", "hourglass"],
  kairi: ["wisp", "bQuick", "chalice", "eternal", "pierce", "hourglass"], gaoerde: ["froststone", "bIron", "warden", "ward", "thorn", "undying"], pulis: ["guide", "bCool", "watch", "ward", "warden", "bloodstone"], xiling: ["chain", "bQuick", "nightfall", "gale", "maul", "ember"], meimo: ["guide", "bCool", "watch", "echo", "ward", "warden"], yangu: ["frostaxe", "bCool", "bloodstone", "maul", "hunter", "undying"], huona: ["frostaxe", "bQuick", "edge", "bloodstone", "maul", "undying"],
  beike: ["frostaxe", "bCool", "maul", "moon", "hunter", "undying"]
};
/* 去打野的：先买猎刀那一系；去辅助的：先买提灯 */
export function buildFor(id, role, kind) { const B = BUILDS[id].slice(), jun = kind === "ap" ? "jStaff" : kind === "tank" ? "jHide" : "jBlade"; if (role === "jungle" && !B.includes(jun)) { B.splice(kind === "tank" ? 4 : 5, 1); B.unshift(jun); } if (role === "sup" && !B.includes("guide")) { B.splice(5, 1); B.unshift("guide"); } return B; }
