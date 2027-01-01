/* 长夜争锋里 17 个角色的普攻、被动、三个技能（2026-12-27）。站长要的：每个人都不一样，照手里的武器来。特点跟别的模式一样，画特效的小函数在 brawl-fx.js。
   一个角色：
     ty 主要吃什么（ad 攻击、ap 法强、tank 血厚），base 底子 [1 级, 每级多多少]（hp 血、atk 攻击、def 护甲、res 魔抗、spd 移速、as 每级多几成攻速），
     reach 普攻打多远，int 几秒打一下，far 是不是远程，beat(第几下) 普攻的动作 [多久, 打出去, 收手]：前面那段是抬手，抬够了打出去才有分量，hit 打出去的那一刻
     blow 打在人身上是哪一种（火花、声音都不一样）：cut 砍、stab 刺、bash 砸、magic 法术
     say 普攻和被动写给人看的话；s 三个技能（最后一个是大招）
     tick 每一帧，hurt 挨打前（改 h.dmg，返回 false = 这一下不算），deal 打中以后，mul 打人时乘多少，down 要倒下时（返回 true = 没倒），stat 改属性，aura 武器上的光，bar 头上的小条
   一个技能：
     n 名字，t 说明（{d} 换成这一级的伤害，{x} 是第二个数），cd [1 级几秒, 每级多几秒]，d / x 威力 [底子, 每级多多少, 几成攻击, 几成法强, 几成自己最大生命]，ty 哪种伤害
     aim 瞄准时地上画什么：line 一条（r 多远、w 半宽）、arc 扇形（a 张多开）、ring 身边一圈、spot 落在一个地方（R 落点多大）、self 只对自己
     act 动作 [姿势, 多久, 打出去, 收手]，spd 飞多快（自动瞄准算提前量），go(E, u, a 朝哪, off 落点, lv 几级, W 取威力) 放出来
     ai 电脑什么时候用：k 是 hit 打人、in 冲上去、out 躲开、both 都行、buff 要打起来时、mend 给队友，wave 能不能拿来清兵 */
import * as FX from "./brawl-fx.js?v=1798787500";
import { WRATH_DEF } from "./yangu.js?v=1798787500";
import { SCRIBE_DEF } from "./meimo.js?v=1798787500";
/* 刀光、下劈、刺、鞭子：掉血的那一刻，刀已经挥到人身上了（2026-12-28）。原来是从头挥起，掉了血刀才到，所以打着没感觉。长夜乱斗还是从头挥起 */
const on = (k, lead) => lead + (1 - lead) * k, F = { ...FX,
  cut: (g, x, y, z, r, a, half, dir, k, ...q) => FX.cut(g, x, y, z, r, a, half, dir, on(k, 0.27), ...q), chop: (g, x, y, z, r, a, k, ...q) => FX.chop(g, x, y, z, r, a, on(k, 0.34), ...q),
  poke: (g, x, y, z, a, r0, r1, w, k, ...q) => FX.poke(g, x, y, z, a, r0, r1, w, on(k, 0.22), ...q), whip: (g, x, y, z, a, r, k, dir) => FX.whip(g, x, y, z, a, r, on(k, 0.34), dir) };

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), cos = Math.cos, sin = Math.sin, { ink, out } = F, HAND = 27;
const muzzle = (u, a, d = 24) => ({ x: u.x + cos(a) * d, y: u.y + sin(a) * d });
const swipe = (E, u, a, r, half, dir, thick, c0, c1, t = 0.28, lean = 0.14) => E.fx({ t, draw: (g, k) => F.cut(g, u.x, u.y, HAND + u.z, r, a, half, dir, k, thick, c0, c1, lean) });
/* 普攻打一下：k 几成攻击 */
const strike = (E, u, v, a, k = 1, h = {}) => E.hurt(v, u.st.atk * k, u, { src: "atk", type: "ad", crit: true, ang: a, ...h });
/* 近战顺带扫到旁边的：k 几成 */
const cleave = (E, u, v, a, r, w, k) => { for (const q of E.foes(u)) if (q !== v && E.dist(u, q) < r + q.r && Math.abs(E.diff(E.ang(u, q), a)) < w / 2) E.hurt(q, u.st.atk * k, u, { src: "cleave", type: "ad", ang: a }); };
const quick = (n) => (n === 2 ? [0.56, 0.2, 0.34] : [0.45, 0.14, 0.25]);

export const KITS = {};
const kit = (id, o) => { KITS[id] = { id, ty: "ad", reach: 100, int: 1, sound: "swing", blow: "cut", beat: quick, ...o }; };

/* 乐尼：阔剑 */
kit("lenie", {
  base: { hp: [3480, 265], atk: [172, 13], def: [100, 19], res: [52, 8], spd: 284, as: 0.018 }, reach: 104,
  say: { atk: "阔剑挥砍，旁边的敌人也会扫到一点。", trait: ["破魔斩", "普攻打中两下，下一下普攻多飞出一道新月斩。"] },
  hit(E, u, v, a, n) {
    if (n === 2) { E.fx({ t: 0.3, draw: (g, k) => F.chop(g, u.x, u.y, HAND, 118, a, k, 0.5, "#fffdf0", "#ffb52e") }); E.dust(v.x, v.y, 3); } swipe(E, u, a, 116, 1.05, n === 1 ? -1 : 1, n === 2 ? 0.26 : 0.42, "#fffdf0", "#ffb52e"); if (!strike(E, u, v, a, 1, { heavy: n === 2 })) return; cleave(E, u, v, a, 112, 2, 0.4);
    if (u.k.moon) { u.k.moon = 0; E.snd(u)?.shoot("lenie", "wave"); E.shot({ u, ...muzzle(u, a, 36), ang: a, spd: 820, range: 330, w: 38, dmg: 70 + 14 * u.lv + 0.6 * u.st.atk, src: "cleave", pierce: true, draw: (g, s, e) => F.moon(g, s.x, s.y, s.z, s.ang, 40, "#ffffff", "#ffc23c", e) }); } else if ((u.k.hits = (u.k.hits || 0) + 1) >= 2) { u.k.hits = 0; u.k.moon = 1; }
  },
  aura: (u) => (u.k.moon ? "#ffd24a" : null),
  s: [
    { n: "新月斩", t: "往前劈出一道飞出去的新月，穿过一排人，打中掉 {d}，慢两成，1 秒。", cd: [7.5, -0.45], d: [220, 55, 0.9, 0], aim: { k: "line", r: 440, w: 42 }, spd: 860, act: [2, 0.46, 0.12, 0.26], ai: { k: "hit", wave: 1 },
      go(E, u, a, off, lv, W) { E.later(u, 0.1, () => { swipe(E, u, a, 126, 1.1, 1, 0.4, "#fffdf0", "#ffb52e"); E.shot({ u, ...muzzle(u, a, 34), ang: a, spd: 860, range: 440, w: 42, dmg: W(), src: 1, pierce: true, fall: 0.12, slow: [0.2, 1], draw: (g, s, e) => F.moon(g, s.x, s.y, s.z, s.ang, 46, "#ffffff", "#ffc23c", e) }); }); } },
    { n: "闪攻", t: "往前冲一段，路上的人掉 {d}；3 秒里下一下普攻更痛（多 {x}），还会把人砍慢三成。", cd: [11, -0.8], d: [120, 40, 0.4, 0], x: [90, 35, 0.35, 0], aim: { k: "line", r: 240, w: 30, dash: 1 }, hold: 0, lock: 0, ai: { k: "both", r: 330 },
      go(E, u, a, off, lv, W) { E.run(u, a, 240, 0.22, { dmg: W(), src: 2, kb: 60 }); u.atkT = 0; u.k.flash = W("x"); u.k.flashT = E.S.time + 3; } },
    { n: "破魔", t: "一道巨大的新月斩，穿过所有人，掉 {d}；打中的人护盾没了，1.4 秒放不了技能。", cd: [46, -7], d: [420, 200, 1.25, 0], aim: { k: "line", r: 800, w: 66 }, spd: 900, act: ["sup", 0.62, 0.13, 0.32], hold: 0.16, ai: { k: "hit", wave: 0 },
      go(E, u, a, off, lv, W) { E.later(u, 0.13, () => { E.shake(u, 7); E.shot({ u, ...muzzle(u, a, 46), ang: a, spd: 900, range: 800, w: 66, dmg: W(), src: 3, pierce: true, heavy: true, eat: true, kb: 160, seal: 1.4, hit: (t) => { if (t.kind === "hero") { t.shield = 0; t.guardT = 0; } }, draw: (g, s, e) => F.moon(g, s.x, s.y, s.z, s.ang, 78, "#ffffff", "#ffb52e", e) }); }); } }
  ],
  deal(E, u, v, h) { if (h.src === "atk" && u.k.flashT > E.S.time) { u.k.flashT = 0; E.hurt(v, u.k.flash, u, { type: "ad", src: "item" }); E.slow(v, 0.3, 1.5); } }
});

/* 未结：细剑 */
kit("weijie", {
  blow: "stab", base: { hp: [3460, 262], atk: [174, 13.5], def: [98, 18], res: [54, 8], spd: 290, as: 0.026 }, reach: 128, int: 0.95, beat: () => [0.46, 0.12, 0.3],
  say: { atk: "细剑一次刺三下，加起来算一下的伤害。", trait: ["永不结束", "普攻、技能打中就回一点血；6 秒没挨打，回血快一倍。"] },
  hit(E, u, v, a, n) { const off = [[-0.12, 0.1, 0], [0.12, -0.1, 0], [0.05, -0.05, 0]][n]; for (let i = 0; i < 3; i++) { const q = a + off[i], go = () => { E.fx({ t: 0.18, draw: (g, k) => F.poke(g, u.x, u.y, HAND + 2 - i * 3, q, 18, 142, 10, k, "#ffffff", "#58a8ff") }); if (i) E.tap(v, u, q); }; if (i) E.later(u, i * 0.06, go); else go(); } if (strike(E, u, v, a)) E.heal(u, 24 + 7 * u.lv); },
  tick(E, u, dt) { if (E.S.time - u.hurtAt > 6 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.02 * dt); },
  aura: (u) => (u.buffs.rage ? "#8fd0ff" : null),
  s: [
    { n: "连刺", t: "细剑往前连刺四下，又窄又远，每下掉 {d}，每打中一下回一点血。", cd: [6, -0.35], d: [66, 19, 0.36, 0], aim: { k: "line", r: 280, w: 28 }, act: [0, 0.5, 0.06, 0.36], hold: 0.2, ai: { k: "hit", wave: 1 },
      go(E, u, a, off, lv, W) { for (let i = 0; i < 4; i++) E.later(u, 0.04 + i * 0.08, () => { const q = a + [-0.06, 0.06, -0.03, 0][i]; E.fx({ t: 0.2, draw: (g, k) => F.poke(g, u.x, u.y, HAND + 3 - i * 2, q, 18, 270, 14, k, "#ffffff", "#58a8ff") }); if (E.line(u, q, 280, 26, { dmg: W(), src: 1, type: "ad" }).length) E.heal(u, 14 + 6 * lv + 0.04 * u.st.atk); E.snd(u)?.swing(false, "weijie"); }); } },
    { n: "闪攻", t: "往前冲一段，路上的人掉 {d}；3 秒里攻速快四成，马上能接普攻。", cd: [9.5, -0.7], d: [110, 40, 0.45, 0], aim: { k: "line", r: 230, w: 28, dash: 1 }, hold: 0, lock: 0, ai: { k: "both", r: 330 },
      go(E, u, a, off, lv, W) { E.run(u, a, 230, 0.2, { dmg: W(), src: 2, kb: 0, trail: "#8fd0ff" }); u.atkT = 0; E.buff(u, "swift2", 3, { as: 0.4 }); } },
    { n: "第二条命", t: "6 秒里攻速快三成、伤害多一成半；这时候倒下会站起来，带着 {x}% 的血。", cd: [72, -10], x: [35, 10, 0, 0], aim: { k: "self", r: 60 }, act: ["sup", 0.6, 0.16, 0.4], hold: 0, ai: { k: "buff", r: 260, hp: 0.62 }, cry: () => "第二条命",
      go(E, u, a, off, lv, W) { u.spare = W("x") / 100; E.buff(u, "rage", 6, { as: 0.3, amp: 0.15 }, { end: () => { u.spare = 0; } }); E.fx({ t: 0.8, draw: (g, k) => { F.beam(g, u.x, u.y, 34, k, "#7fc4ff"); g.hoop(u.x, u.y, 17, 4, ink("#ffffff", 1 - k), 84 + 24 * k, g.over); } }); } }
  ]
});

/* 塞连斯：双手重剑 */
kit("selians", {
  ty: "tank", heavy: true, sound: "heavy", base: { hp: [3950, 330], atk: [160, 10], def: [122, 24], res: [54, 9], spd: 272, as: 0.01 }, reach: 128, int: 1.2, beat: () => [0.7, 0.27, 0.44],
  say: { atk: "重剑抡开一大片，慢，但是能扫到一圈人。", trait: ["无言的护卫", "抡剑、放技能的时候推不动、打不断，还少掉两成半的血。"] },
  hit(E, u, v, a, n) { u.k.hold = E.S.time + 0.45; u.armorT = Math.max(u.armorT, 0.4); swipe(E, u, a, 146, 1.7, n === 1 ? -1 : 1, 0.5, "#ffffff", "#ff9a4a", 0.34, 0.06); strike(E, u, v, a, 1.12, { heavy: true }); cleave(E, u, v, a, 140, 3.2, 0.6); if (u.me) E.shake(u, 3); },
  hurt(E, u, h) { if (E.S.time < (u.k.hold || 0)) h.dmg *= 0.75; },
  s: [
    { n: "重斩", t: "抡开一整圈，掉 {d}，圈里的人慢三成半，1.5 秒。", cd: [8.5, -0.45], d: [180, 50, 0.7, 0, 0.03], aim: { k: "ring", r: 180 }, act: [0, 0.62, 0.24, 0.42], hold: 0.26, ai: { k: "hit", wave: 1 },
      go(E, u, a, off, lv, W) { u.k.hold = E.S.time + 0.7; u.armorT = Math.max(u.armorT, 0.6); E.later(u, 0.24, () => { swipe(E, u, a, 184, 3.1, 1, 0.5, "#ffffff", "#ff9a4a", 0.4, 0.05); E.fx({ t: 0.5, draw: (g, k) => g.hoop(u.x, u.y, 176, 8 * (1 - k), ink("#fff0d0", 0.7 * (1 - k))) }); E.ring(u.x, u.y, 180, { u, dmg: W(), src: 1, type: "ad", slow: [0.35, 1.5], heavy: true }); E.shake(u, 5); for (let i = 0; i < 6; i++) E.dust(u.x + cos(i) * 140, u.y + sin(i) * 140, 1); }, true); } },
    { n: "顶肩", t: "用肩膀撞过去，撞到的第一个人晕 0.7 秒，路上的人都掉 {d}。", cd: [12.5, -0.7], d: [130, 40, 0.4, 0, 0.02], aim: { k: "line", r: 260, w: 36, dash: 1 }, hold: 0, lock: 0, ai: { k: "in", r: 330 },
      go(E, u, a, off, lv, W) { u.k.hold = E.S.time + 0.5; E.run(u, a, 260, 0.28, { armor: true, dmg: W(), src: 2, kb: 300, stun: 0.7, heavy: true, trail: "#ffb46a", w: 40 }); } },
    { n: "静默之誓", t: "2.5 秒推不动、打不死，举剑往前劈下去，近处的人掉 {d}，被震到天上。", cd: [54, -6], d: [320, 160, 0.9, 0, 0.05], aim: { k: "spot", r: 105, R: 200, fix: true }, act: ["sup", 0.95, 0.5, 0.66], hold: 0.5, lock: 0.45, ai: { k: "hit", r: 210, hp: 0.35 },
      go(E, u, a, off, lv, W) { u.lockT = 2.5; u.armorT = Math.max(u.armorT, 2.5); E.fx({ t: 0.5, draw: (g, k) => { g.hoop(u.x, u.y, 70 * (1 - k) + 14, 6, ink("#ffd9a0", 0.9 * k)); F.ring(g, u.x, u.y, 34, 0, 90 * k, ink("#ffd24a", 0.5 * k), ink("#ffd24a", 0)); } }); E.later(u, 0.5, () => { const x = u.x + cos(a) * 105, y = u.y + sin(a) * 105; E.shake(u, 11, 480); E.snd(u)?.land(true); E.ring(x, y, 200, { u, dmg: W(), src: 3, type: "ad", lift: 0.85, heavy: true }); E.fx({ t: 0.62, draw: (g, k) => { F.shock(g, x, y, 206, k, "#ffd08a", 16, 46); F.shock(g, x, y, 140, Math.min(1, k * 1.3), "#ffffff", 8, 0); F.cracks(g, x, y, 190, k, 11, "#5a4636", "#ffb52e"); } }); E.fx({ t: 0.3, draw: (g, k) => F.chop(g, u.x, u.y, HAND, 150, a, k, 0.5, "#ffffff", "#ffb52e") }); for (let i = 0; i < 8; i++) E.dust(x + cos(i) * 90, y + sin(i) * 90, 2); }, true); } }
  ]
});

/* 西蒙：弓 */
const arrow = (big) => (g, s) => { F.put(g, "arrow", s.x, s.y, s.z, s.ang, big ? 1.35 : 1.05); F.trail(g, s.T, big ? 9 : 5, big ? "#ffe27a" : "#d8ff9a", big ? 0.95 : 0.7); };
kit("ximeng", {
  blow: "stab", far: true, sound: "arrow", base: { hp: [3010, 204], atk: [175, 15.8], def: [84, 15], res: [48, 7], spd: 278, as: 0.026 }, reach: 440, int: 1, beat: (n) => (n === 2 ? [0.55, 0.2, 0.3] : [0.46, 0.15, 0.23]),
  say: { atk: "放箭，打得最远的几个人之一；每第三箭多两成五。", trait: ["记仇", "挨了英雄的打以后 4 秒，伤害多一成五。"] },
  hit(E, u, v, a, n) { const big = n === 2, m = muzzle(u, a, 26); E.bolt(u, v, { ...m, spd: 1420, r: 8, tail: 9, draw: arrow(big), hit: (t, s) => strike(E, u, t, s.ang, big ? 1.25 : 1, { heavy: big }) }); E.fx({ t: 0.14, draw: (g, k) => F.pop(g, u.x + cos(a) * 34, u.y + sin(a) * 34, HAND, k, "#d8ff9a", 0.45) }); },
  mul: (E, u) => (u.hurtBy && E.S.time - u.heroAt < 4 && E.S.time - u.hurtAt < 4 ? 1.15 : 1), aura: (u, t) => (u.hurtBy && t - u.hurtAt < 4 ? "#ff6a5a" : null),
  s: [
    { n: "穿林箭", t: "一支穿过所有人的箭，掉 {d}，能暴击。", cd: [8, -0.5], d: [150, 48, 0.95, 0], aim: { k: "line", r: 660, w: 16 }, spd: 1200, act: [2, 0.52, 0.14, 0.26], hold: 0.16, ai: { k: "hit", wave: 1 },
      go(E, u, a, off, lv, W) { E.later(u, 0.14, () => { E.snd(u)?.shoot("ximeng", "arrow"); E.shot({ u, ...muzzle(u, a, 30), ang: a, spd: 1200, range: 660, r: 14, dmg: W(), src: 1, crit: true, pierce: true, fall: 0.14, kb: 40, tail: 14, draw: arrow(true) }); }); } },
    { n: "跳步射击", t: "往你推的方向跳开，顺手射最近的人一箭（{d}），2 秒里跑快两成，马上能接普攻。", cd: [12, -1], d: [70, 28, 0.6, 0], aim: { k: "line", r: 200, w: 24, dash: 1 }, hold: 0, lock: 0, flee: 1, ai: { k: "out", r: 260 },
      go(E, u, a, off, lv, W) { E.run(u, a, 200, 0.26, { hop: 42 }); u.atkT = 0; E.buff(u, "hop", 2, { spdP: 0.2 }); const t = E.near(u, 520, u) || E.near(u, 520, u, () => true); if (t) E.later(u, 0.12, () => { const q = E.ang(u, t); E.act(u, 0, [0.32, 0.03, 0.12], q); E.snd(u)?.shoot(null, "arrow"); E.bolt(u, t, { ...muzzle(u, q, 26), spd: 1420, tail: 9, draw: arrow(false), hit: (v, s) => E.hurt(v, W(), u, { src: 2, type: "ad", ang: s.ang }) }); }); } },
    { n: "放不下的一箭", t: "蓄一下力，射出一支会拐弯的重箭，飞得非常远，掉 {d}，把人推开还晕 0.9 秒。", cd: [52, -7], d: [360, 180, 1.4, 0], aim: { k: "line", r: 1500, w: 26 }, spd: 1100, act: ["sup", 0.74, 0.34, 0.46], hold: 0.36, lock: 0.34, ai: { k: "hit", r: 900 },
      go(E, u, a, off, lv, W) { E.fx({ t: 0.34, draw: (g, k) => { g.lane(u.x, u.y, a, 30, 60 + 560 * k, 9 + 10 * k, ink("#d8ff9a", 0.55)); g.puff(u.x + cos(a) * 30, u.y + sin(a) * 30, HAND, 14 + 26 * k, ink("#e8ffb0", 0.8), 0, g.glow); } }); E.later(u, 0.34, () => { E.snd(u)?.shoot(null, "big"); E.shake(u, 8); E.shot({ u, ...muzzle(u, a, 40), ang: a, spd: 1100, range: 1500, r: 26, dmg: W(), src: 3, home: 1.5, kb: 620, stun: 0.9, heavy: true, tail: 18, draw: (g, s) => { F.put(g, "bolt", s.x, s.y, s.z, s.ang, 1.1); F.trail(g, s.T, 26, "#b8ff6a", 0.9); F.trail(g, s.T, 9, "#ffffff", 1); g.puff(s.x, s.y, s.z, 40, ink("#d8ff9a", 0.6), 0, g.glow); } }); }, true); } }
  ]
});

/* 闲材：两把短刀 */
kit("xiancai", {
  base: { hp: [3090, 221], atk: [177, 13.5], def: [94, 17], res: [52, 8], spd: 298, as: 0.022 }, reach: 96, int: 0.92, beat: () => [0.37, 0.1, 0.22],
  say: { atk: "左右两刀，出手快。", trait: ["记录", "打中一下就在对方身上点一根蜡烛，最多五根，8 秒灭；每根让她对这个人多打 4%。"] },
  hit(E, u, v, a) { swipe(E, u, a + 0.25, 104, 0.95, 1, 0.34, "#fff4e2", "#ff7a2e", 0.22, 0.26); E.later(u, 0.08, () => { swipe(E, u, a - 0.25, 98, 0.95, -1, 0.34, "#fff4e2", "#ffb03a", 0.22, 0.26); E.tap(v, u, a - 0.6); }); strike(E, u, v, a, 1, { mark: 1 }); },
  mul: (E, u, v) => 1 + 0.04 * (v.marks || 0),
  s: [
    { n: "双刃", t: "转一圈，身边的人掉 {d}，每人点两根蜡烛；自己 1.5 秒跑快两成五。", cd: [6, -0.45], d: [165, 48, 0.8, 0], aim: { k: "ring", r: 170 }, act: [1, 0.4, 0.06, 0.24], hold: 0, ai: { k: "hit", r: 150, wave: 1 },
      go(E, u, a, off, lv, W) { swipe(E, u, a, 164, 3, 1, 0.36, "#fff4e2", "#ff7a2e", 0.32, 0.1); E.later(u, 0.08, () => swipe(E, u, a + 3, 150, 3, 1, 0.3, "#fff4e2", "#ffb03a", 0.32, 0.1)); E.ring(u.x, u.y, 170, { u, dmg: W(), src: 1, type: "ad", mark: 2 }); E.buff(u, "dash2", 1.5, { spdP: 0.25 }); } },
    { n: "遁地", t: "钻进地里跑 0.9 秒，谁也打不到；钻出来把身边的人掀到天上，掉 {d}。", cd: [13.5, -1], d: [120, 42, 0.62, 0], aim: { k: "self", r: 130 }, hold: 0, lock: 0, ai: { k: "both", r: 380 },
      go(E, u, a, off, lv, W) { E.dive(u, a, 0.9, () => { E.fx({ t: 0.4, draw: (g, k) => { F.shock(g, u.x, u.y, 135, k, "#ff9a3c", 11, 34); F.cracks(g, u.x, u.y, 90, k, 8); } }); swipe(E, u, a, 120, 3, 1, 0.3, "#fff4e2", "#ff7a2e", 0.3, 0.1); for (let i = 0; i < 6; i++) E.dust(u.x + cos(i) * 24, u.y + sin(i) * 14, 2, "#9a7048"); E.ring(u.x, u.y, 135, { u, dmg: W(), src: 2, type: "ad", lift: 0.6, mark: 1 }); u.atkT = 0; }); } },
    { n: "焚卷", t: "把附近的人身上的蜡烛一次烧光：先掉 {d}，每根蜡烛再多 {x}；自己长出护盾，遁地马上又能用。", cd: [40, -6], d: [130, 55, 0.38, 0], x: [64, 28, 0.25, 0], aim: { k: "ring", r: 330 }, act: ["sup", 0.56, 0.12, 0.3], hold: 0, ai: { k: "hit", r: 310, marks: 3 },
      go(E, u, a, off, lv, W) { let n = 0; E.shake(u, 7); E.fx({ t: 0.6, draw: (g, k) => { F.shock(g, u.x, u.y, 330, k, "#ff7a2e", 18, 44); F.shock(g, u.x, u.y, 215, Math.min(1, k * 1.2), "#ffd24a", 9, 20); } }); for (const t of E.around(u.x, u.y, 330, u)) { const m = t.kind === "hero" ? t.marks || (u.K !== KITS.xiancai ? 3 : 0) : 0; n = Math.max(n, m); t.marks = 0; E.fx({ t: 0.75, draw: (g, k) => { for (let i = 0; i < 2 + m; i++) { const q = i * 2.4; F.flame(g, t.x + cos(q) * 20, t.y + sin(q) * 14, 4, (24 + 7 * m) * (1 - k * 0.6), E.S.time + i, 1 - k); } } }); E.hurt(t, W() + W("x") * m, u, { src: 3, type: "ad", ang: E.ang(u, t), heavy: true, slow: m >= 5 ? [0.5, 1.2] : null }); } if (n) E.shield(u, u.max * 0.045 * n, 5); if (u.K === KITS.xiancai) u.cd[1] = 0; } }
  ]
});

/* 岩心：石头剑当锤子砸 */
kit("yanxin", {
  blow: "bash", ty: "tank", heavy: true, sound: "heavy", base: { hp: [4080, 345], atk: [156, 9], def: [126, 25], res: [56, 9], spd: 266, as: 0.008 }, reach: 130, int: 1.25, beat: () => [0.72, 0.29, 0.46],
  say: { atk: "石剑当锤子砸，砸到的地方震一小圈。", trait: ["不动如岩", "打人、挨打都会变硬，最多少掉两成的血；3 秒没交手慢慢变软。"] },
  hit(E, u, v, a) { u.armorT = Math.max(u.armorT, 0.25); E.fx({ t: 0.5, draw: (g, k) => { F.cracks(g, v.x, v.y, 66, k, 8); F.shock(g, v.x, v.y, 74, k, "#e8cf9a", 8, 14); } }); E.dust(v.x, v.y, 4, "#c8b08a"); strike(E, u, v, a, 1.1, { heavy: true }); for (const q of E.around(v.x, v.y, 74, u)) if (q !== v) E.hurt(q, u.st.atk * 0.5, u, { src: "cleave", type: "ad" }); if (u.me) E.shake(u, 3); },
  tick(E, u, dt) { u.k.idle = (u.k.idle || 0) + dt; if (u.k.idle > 3) u.k.stone = Math.max(0, (u.k.stone || 0) - 22 * dt); }, bar: (u) => [(u.k.stone || 0) / 100, "#d8b06a"],
  hurt(E, u, h) { h.dmg *= 1 - 0.2 * (u.k.stone || 0) / 100; u.k.stone = Math.min(100, (u.k.stone || 0) + 9); u.k.idle = 0; }, deal(E, u) { u.k.stone = Math.min(100, (u.k.stone || 0) + 12); u.k.idle = 0; },
  s: [
    { n: "砸地", t: "一路冒出石头，冲到前面，掉 {d}，把人顶到天上。", cd: [9, -0.4], d: [170, 46, 0.4, 0, 0.03], aim: { k: "line", r: 330, w: 44 }, act: [0, 0.66, 0.24, 0.42], hold: 0.26, lock: 0.24, ai: { k: "hit", r: 280, wave: 1 },
      go(E, u, a, off, lv, W) { u.armorT = Math.max(u.armorT, 0.4); E.later(u, 0.24, () => { const once = new Set(), sx = u.x, sy = u.y; E.shake(u, 5); E.snd(u)?.land(true); [62, 118, 174, 230, 286].forEach((d, i) => E.later(null, i * 0.055, () => { const x = sx + cos(a) * d, y = sy + sin(a) * d; E.fx({ t: 0.8, draw: (g, k) => F.spike(g, x, y, 0.86 + i * 0.06, k, i + Math.round(x)) }); E.dust(x, y, 3, "#c8b08a"); E.ring(x, y, 48, { u, dmg: W(), src: 1, type: "ad", ang: a, once, heavy: true, lift: 0.6 }); })); }, true); } },
    { n: "沉步", t: "往前重重踏一步，能踏过薄墙；落脚震开一圈，掉 {d}，慢四成，1.8 秒。", cd: [12, -0.6], d: [130, 40, 0.3, 0, 0.025], aim: { k: "spot", r: 200, R: 145, fix: true, dash: 1 }, hold: 0, lock: 0, ai: { k: "in", r: 300 },
      go(E, u, a, off, lv, W) { E.run(u, a, 200, 0.32, { armor: true, hop: 34, trail: "#c8b08a", end: () => { E.shake(u, 6); E.fx({ t: 0.5, draw: (g, k) => { F.shock(g, u.x, u.y, 148, k, "#e8cf9a", 12, 24); F.cracks(g, u.x, u.y, 110, k, 9); } }); E.ring(u.x, u.y, 145, { u, dmg: W(), src: 2, type: "ad", slow: [0.4, 1.8] }); E.snd(u)?.land(true); E.dust(u.x, u.y, 8, "#c8b08a"); } }); } },
    { n: "恒定", t: "1.8 秒里谁也碰不到他，自己也不能动；结束时石头炸开，掉 {d}，晕 0.8 秒，自己长出护盾。", cd: [58, -6], d: [300, 150, 0.6, 0, 0.06], aim: { k: "ring", r: 235 }, act: ["sup", 0.6, 0.14, 0.3], hold: 0, ai: { k: "hit", r: 200, hp: 0.45 },
      go(E, u, a, off, lv, W) { u.rockT = 1.8; const L5 = u.lives; E.later(null, 1.8, () => { if (u.dead || u.lives !== L5) return; E.shake(u, 10, 420); E.shield(u, u.max * 0.1, 5); E.snd(u)?.land(true); E.ring(u.x, u.y, 235, { u, dmg: W(), src: 3, type: "ad", kb: 200, stun: 0.8, heavy: true }); E.fx({ t: 0.6, draw: (g, k) => { F.shock(g, u.x, u.y, 240, k, "#ffd98a", 18, 44); F.cracks(g, u.x, u.y, 205, k, 12); } }); for (let i = 0; i < 9; i++) { const q = i * TAU / 9, x = u.x + cos(q) * 140, y = u.y + sin(q) * 140; E.fx({ t: 0.75, draw: (g, k) => F.spike(g, x, y, 0.8, k, i) }); } E.burst(u.x, u.y, "#a98d66", 20, 320, 34); }); } }
  ]
});

/* 潮琳：玉头杖，引水 */
const addPool = (E, u, x, y, W, t = 5) => { const mine = E.S.zones.filter((z) => z.u === u && z.kind === "pool"); if (mine.length >= 3) mine[0].t = Math.min(mine[0].t, 0.3); E.zone({ u, x, y, r: 105, t, kind: "pool", slow: 0.3, dps: 36 + 0.08 * u.st.ap, heal: 28 + 6 * u.lv + 0.07 * u.st.ap, src: "aura", draw: (g, z) => F.pool(g, z.x, z.y, z.r, z.age, Math.min(1, (z.T - z.t) * 5, z.t * 2)) }); };
const pools = (E, u) => E.S.zones.filter((z) => z.u === u && z.kind === "pool" && z.t > 0.25);
kit("chaolin", {
  blow: "magic", ty: "ap", far: true, sound: "water", base: { hp: [2980, 200], atk: [160, 8], def: [84, 15], res: [52, 8], spd: 276, as: 0.012 }, reach: 390, int: 1.1, beat: () => [0.45, 0.15, 0.26],
  say: { atk: "丢水弹。", trait: ["归潮", "要倒下时，场上有自己的水潭，就从水潭里站起来，带着两成半的血。110 秒一次。"] },
  hit(E, u, v, a) { E.bolt(u, v, { ...muzzle(u, a, 28), spd: 1060, r: 9, tail: 7, draw: (g, s) => { F.put(g, "drop", s.x, s.y, s.z, s.ang, 0.9); F.trail(g, s.T, 8, "#8fe8ff", 0.8, g.over); }, hit: (t, s) => { strike(E, u, t, s.ang, 1); if (u.st.ap) E.hurt(t, 0.2 * u.st.ap, u, { src: "item", type: "ap" }); } }); },
  down(E, u) { if ((u.it.tide || 0) > E.S.time) return false; const z = pools(E, u).sort((p, q) => E.dist(u, q) - E.dist(u, p))[0]; if (!z) return false; u.it.tide = E.S.time + 110; E.blink(u, z.x, z.y, "water"); u.hp = Math.round(u.max * 0.25); u.inv = 0.8; u.burns = []; E.tag(u, "归潮", "#7fe5cf", true); E.fx({ t: 0.7, draw: (g, k) => F.beam(g, u.x, u.y, 34, k, "#7fe4ff") }); return true; },
  s: [
    { n: "引水", ty: "ap", t: "水从选的地方涌上来，掉 {d}，留下一个水潭 5 秒：敌人踩着走不快还掉血，队友踩着回血。", cd: [7, -0.4], d: [180, 50, 0, 0.5], aim: { k: "spot", r: 480, R: 108 }, act: [2, 0.46, 0.14, 0.3], hold: 0.14, ai: { k: "hit", wave: 1 },
      go(E, u, a, off, lv, W) { const x = u.x + off[0], y = u.y + off[1]; E.fx({ t: 0.45, draw: (g, k) => { g.dash(x, y, 108, 5, 12, ink("#7fe4ff", 0.9)); g.disc(x, y, 108 * k, ink("#2fa0e0", 0.4), 0.8); } }); E.later(null, 0.45, () => { E.snd({ x, y })?.shoot(null, "pool"); E.ring(x, y, 108, { u, dmg: W(), src: 1, type: "ap", slow: [0.3, 1] }); E.fx({ t: 0.5, draw: (g, k) => { F.shock(g, x, y, 112, k, "#7fe4ff", 12, 40); if (k < 0.5) g.bubble(x, y, 30, 60 * out(k * 2), ink("#c8f6ff", 1 - k * 2)); } }); E.burst(x, y, "#a8f0ff", 12, 230, 20); addPool(E, u, x, y, W); }); } },
    { n: "借流", ty: "ap", t: "往前滑一段；那个方向有自己的水潭，就直接穿过去，回 8% 的血。", cd: [13, -1], d: [0, 0, 0, 0], aim: { k: "line", r: 220, w: 26, dash: 1 }, hold: 0, lock: 0, flee: 1, ai: { k: "out", r: 280 },
      go(E, u, a) { let best = null, bs = 0.3; for (const z of pools(E, u)) { const d = E.dist(u, z); if (d < 80 || d > 620) continue; const s = cos(E.ang(u, z) - a); if (s > bs) { bs = s; best = z; } } if (best) { E.blink(u, best.x, best.y, "water"); E.heal(u, u.max * 0.08); } else E.run(u, a, 220, 0.24, { trail: "#7fe4ff" }); E.buff(u, "flow", 2, { spdP: 0.2 }); } },
    { n: "开渠", ty: "ap", t: "推出一道大浪，把人一路冲走，掉 {d}；路过的队友回血，尽头留下水潭。", cd: [48, -6], d: [360, 165, 0, 0.85], aim: { k: "line", r: 700, w: 95 }, spd: 680, act: ["sup", 0.66, 0.18, 0.4], hold: 0.2, ai: { k: "hit", r: 560 },
      go(E, u, a, off, lv, W) { E.later(u, 0.16, () => { E.shake(u, 6); const wet = new Set([u]); E.shot({ u, ...muzzle(u, a, 40), z: 0, ang: a, spd: 680, range: 700, w: 92, dmg: W(), src: 3, type: "ap", pierce: true, carry: 0.85, end: (x, y) => { addPool(E, u, x, y, W, 5); E.burst(x, y, "#c8f6ff", 24, 260, 26); }, step: (s) => { for (const m of E.allies(u, 1e9)) if (!wet.has(m) && E.dist(m, s) < 115) { wet.add(m); E.heal(m, W() * 0.3, u); } }, draw(g, s, e) { F.put(g, "wave", s.x, s.y, 0, s.ang, 1, {}, 0.3 + 0.7 * Math.min(e, Math.min(1, s.d / 90))); g.disc(s.x, s.y, 104, ink("#5fd0f4", 0.35 * e), 0.3); for (let i = 0; i < 7; i++) { const q = (i - 3) * 27, X = s.x - cos(s.ang) * (46 + 12 * sin(i * 3)) - sin(s.ang) * q, Y = s.y - sin(s.ang) * (46 + 12 * sin(i * 3)) + cos(s.ang) * q; F.strip(g, X, Y, 40, 6, s.ang, ink("#e8fbff", 0.6 * e)); } } }); }); } }
  ]
});

/* 藤希：藤杖当鞭子 */
kit("tengxi", {
  base: { hp: [3160, 226], atk: [174, 13], def: [88, 15], res: [50, 8], spd: 292, as: 0.018 }, reach: 160, int: 0.96, beat: (n) => (n === 2 ? [0.52, 0.17, 0.33] : [0.43, 0.15, 0.25]),
  say: { atk: "藤鞭，近战里抽得最远。", trait: ["延续", "跑起来就攒风势，越满跑得越快、打得越痛（最多各多一成二）；站着不动、挨打会掉。"] },
  hit(E, u, v, a, n) { if (n === 2) E.fx({ t: 0.42, draw: (g, k) => { F.leaves(g, u.x, u.y, 120, k, 12); F.cut(g, u.x, u.y, 22, 150, a + k * 5, 2.6, 1, k * 0.9, 0.26, "#f4ffe2", "#7fd84a", 0); } }); else E.fx({ t: 0.32, draw: (g, k) => F.whip(g, u.x, u.y, HAND + 6 + u.z, a, 190, k, n ? -1 : 1) }); strike(E, u, v, a, n === 2 ? 1.2 : 1); if (n === 2) cleave(E, u, v, a, 150, 6.3, 0.45); },
  tick(E, u, dt) { const run = Math.hypot(u.vx, u.vy) > 120 || !!u.run; u.k.wind = u.rideT > 0 ? 100 : clamp((u.k.wind || 0) + (run ? 28 : -24) * dt, 0, 100); if (u.rideT > 0 && run && (u.k.tr = (u.k.tr || 0) - dt) <= 0) { u.k.tr = 0.14; E.zone({ u, x: u.x, y: u.y, r: 36, t: 1.4, kind: "wind", slow: 0.25, dps: 0, draw(g, z) { const e = Math.min(1, z.t); F.leaf(g, [z.x + 10 * sin(z.age * 5), z.y, 8 + 12 * z.age], z.age * 6 + z.x, 13, "#a8f07a", e); g.hoop(z.x, z.y, 14 + 12 * z.age, 3.5, ink("#c8ff9a", 0.4 * e)); } }); } const w = Math.round((u.k.wind || 0) / 25); if (w !== u.k.w4) { u.k.w4 = w; u.stale = true; } },
  hurt(E, u) { if (!(u.rideT > 0)) u.k.wind = Math.max(0, (u.k.wind || 0) - 12); }, stat(u, s) { const w = (u.k.w4 || 0) / 4; s.spdP += 0.12 * w; s.amp += 0.12 * w; }, bar: (u) => [(u.k.wind || 0) / 100, "#9af06a"],
  s: [
    { n: "藤鞭", t: "远远抽一鞭，掉 {d}；抽在鞭梢上更痛，慢三成，1.5 秒。", cd: [6.4, -0.4], d: [146, 44, 0.73, 0], aim: { k: "arc", r: 270, a: 0.9 }, act: [0, 0.4, 0.1, 0.2], hold: 0.06, ai: { k: "hit", r: 255, wave: 1 },
      go(E, u, a, off, lv, W) { E.later(u, 0.06, () => E.fx({ t: 0.36, draw: (g, k) => F.whip(g, u.x, u.y, HAND + 6 + u.z, a, 280, k, 1) })); E.later(u, 0.1, () => E.arc(u, a, 270, 0.9, { dmg: W(), src: 1, type: "ad", tip: 165, tipK: 1.35, slow: [0.3, 1.5] })); } },
    { n: "追云", t: "踩着风冲出去，把撞到的人一路顶走，掉 {d}；撞上墙晕 0.9 秒。", cd: [12, -0.9], d: [140, 46, 0.68, 0], aim: { k: "line", r: 340, w: 32, dash: 1 }, hold: 0, lock: 0, ai: { k: "both", r: 400 },
      go(E, u, a, off, lv, W) { E.run(u, a, 340, 0.34, { dmg: W(), src: 2, carry: true, wall: 0.9, trail: "#9af06a" }); u.atkT = 0; if (u.rideT > 0) u.cd[1] = u.cdMax[1] = 2; } },
    { n: "乘风", t: "5 秒里风势一直是满的，攻速快三成、跑快两成；追云马上能用，两秒就好。", cd: [44, -6], x: [0, 0, 0, 0], aim: { k: "self", r: 70 }, act: ["sup", 0.6, 0.18, 0.4], hold: 0, ai: { k: "buff", r: 420 },
      go(E, u, a, off, lv) { u.rideT = 5; u.cd[1] = 0; E.buff(u, "ride", 5, { as: 0.3, spdP: 0.2, amp: 0.03 * lv }); E.fx({ t: 0.7, draw: (g, k) => { F.leaves(g, u.x, u.y, 112, k, 22, 11); F.shock(g, u.x, u.y, 112, k, "#a8f07a", 10, 40); } }); } }
  ]
});

/* 尘洛：短杖当笔，画图放出去 */
const shard = (n, i) => (g, s) => { F.spin(g, "shard" + n, s.x, s.y, s.z, s.d * 0.05 + i, 0.9 + 0.4 * sin(s.d * 0.02), 0.86); F.trail(g, s.T, 6, "#ffd24a", 0.7); };
kit("chenluo", {
  blow: "magic", ty: "ap", far: true, sound: "dust", base: { hp: [3240, 224], atk: [162, 9], def: [90, 16], res: [54, 8], spd: 282, as: 0.014 }, reach: 350, int: 1.05, beat: () => [0.43, 0.14, 0.23],
  say: { atk: "画一笔，丢出一片光。", trait: ["看透", "每 11 秒自动躲开英雄打来的一下；血少于三成时怕死，跑快一成半。"] },
  hit(E, u, v, a, n) { E.snd(u)?.shoot("chenluo", "blade"); E.bolt(u, v, { ...muzzle(u, a, 28), spd: 1120, r: 9, tail: 7, draw: shard(n === 2 ? 4 : 3, n), hit: (t, s) => { strike(E, u, t, s.ang, 1); if (u.st.ap) E.hurt(t, 0.2 * u.st.ap, u, { src: "item", type: "ap" }); } }); },
  tick(E, u, dt) { if (u.k.sight > 0) u.k.sight -= dt; if (u.hp < u.max * 0.3) E.buff(u, "fear", 0.4, { spdP: 0.15 }); },
  hurt(E, u, h, by) { if (!by || by.kind !== "hero" || h.src === "burn" || h.src === "aura" || h.src === "item" || u.k.sight > 0 || h.dmg < u.max * 0.04) return; u.k.sight = 11; E.tag(u, "看透", "#ffe07a"); E.fx({ t: 0.45, draw: (g, k) => F.sign(g, u.x, u.y, 34, 38, 8, k * 0.8, k, u.ang) }); return false; },
  aura: (u) => (u.buffs.steal ? "#ffd24a" : null),
  s: [
    { n: "画图", ty: "ap", t: "一次比一次多：三角飞出三片，菱形飞出四片，八角星往四面八方飞八片。每片掉 {d}。", cd: [5.2, -0.32], d: [118, 34, 0, 0.33], aim: { k: "line", r: 480, w: 34 }, spd: 900, act: [1, 0.4, 0.1, 0.22], hold: 0.08, ai: { k: "hit", r: 400, wave: 1 },
      go(E, u, a, off, lv, W) { const n = (u.k.pic = ((u.k.pic ?? -1) + 1) % 3), c = [3, 4, 8][n]; E.fx({ t: 0.46, draw: (g, k) => (n === 2 ? F.sign(g, u.x, u.y, 8, 60, 8, k, a + k) : F.sign(g, u.x + cos(a) * 40, u.y + sin(a) * 40, HAND + 6, 24, c, k, Math.PI / 2 + k * 0.6, a)) }); E.snd(u)?.shoot("chenluo", "blade"); const S = n === 0 ? [[-0.1, 0], [0, 0], [0.1, 0]] : n === 1 ? [[0, -18], [0, 0], [0, 18], [0, 36]] : Array.from({ length: 8 }, (_, i) => [i * TAU / 8, 0]);
        E.later(u, 0.08, () => S.forEach(([da, o], i) => { const q = a + da, m = muzzle(u, q, n === 2 ? 30 : 36); if (n === 1) { const w = i < 3 ? o : 0, f = i === 3 ? 34 : i === 1 ? 16 : 0; m.x += -sin(a) * w + cos(a) * f; m.y += cos(a) * w + sin(a) * f; } E.shot({ u, ...m, ang: q, spd: 900, range: n === 2 ? 330 : 480, r: 13, dmg: W() * (n === 2 ? 1.35 : 1), src: 1, type: "ap", pierce: true, fall: 0.2, tail: 7, draw: shard(n === 2 ? 4 : c, i) }); })); } },
    { n: "拆解", ty: "ap", t: "从人身边闪过去，掉 {d}；4 秒里偷走他一成半的伤害，自己多一成半。", cd: [11, -0.8], d: [150, 50, 0, 0.5], aim: { k: "line", r: 240, w: 30, dash: 1 }, hold: 0, lock: 0, ai: { k: "both", r: 320 },
      go(E, u, a, off, lv, W) { E.run(u, a, 240, 0.22, { dmg: W(), src: 2, type: "ap", kb: 0, trail: "#ffd24a", pass: (t) => { E.buff(t, "stolen", 4, { amp: -0.15 }); E.buff(u, "steal", 4, { amp: 0.15 }); E.tag(t, "被拆解", "#ffd98a"); } }); } },
    { n: "复刻", ty: "ap", t: "学最近那个敌人的大招，马上放出来，伤害按自己的法强算。旁边没人就学乐尼的。", cd: [50, -6], aim: { k: "line", r: 460, w: 60 }, act: ["sup", 0.62, 0.2, 0.42], hold: 0.1, ai: { k: "hit", r: 380 },
      model: (E, u) => E.near(u, 900, u, (q) => q.kind === "hero" && q.char.id !== "chenluo"), cry: (E, u) => `复刻 · ${(KITS.chenluo.s[2].model(E, u) || { name0: "乐尼" }).name0}`,
      go(E, u, a, off, lv) { const t = this.model(E, u), id = t ? t.char.id : "lenie", s = KITS[id].s[2]; E.fx({ t: 0.6, draw: (g, k) => { F.sign(g, u.x, u.y, 6, 62, 8, k, k * 2); F.sign(g, u.x, u.y, 60, 30, 8, k, -k * 3); } }); if (t) E.snd(u)?.copy(null); s.go(E, u, a, off, lv, (k = "d") => { const d = s[k] || [0, 0, 0, 0]; return d[0] + d[1] * (lv - 1) + (d[2] * 0.55 + d[3]) * u.st.ap + (d[4] || 0) * u.max; }); } }
  ]
});

/* 凯里：王剑，手下 */
kit("kairi", {
  ty: "ap", base: { hp: [3560, 265], atk: [170, 11], def: [106, 20], res: [58, 9], spd: 284, as: 0.022 }, reach: 120, int: 1, beat: (n) => (n === 2 ? [0.54, 0.19, 0.32] : [0.44, 0.14, 0.25]),
  say: { atk: "王剑平着划，带一点法术伤害。", trait: ["聚人", "普攻打中两下，叫来一个分灵手下帮忙，最多三个，16 秒后散掉；身边每有一个手下，少掉 6% 的血。"] },
  hurt(E, u, h) { let n = 0; for (const m of E.S.mobs) if (m.owner === u && !m.dead) n++; h.dmg *= 1 - 0.06 * Math.min(3, n); },
  hit(E, u, v, a, n) { const d = n === 1 ? -1 : 1; swipe(E, u, a, 126, 1.18, d, 0.17, "#ffffff", "#8fe07a", 0.32, 0.02); swipe(E, u, a, 100, 1.05, d, 0.15, "#fff6cf", "#ffc93c", 0.36, 0.02); if (!strike(E, u, v, a)) return; E.hurt(v, 20 + 4 * u.lv + 0.22 * u.st.ap, u, { src: "item", type: "ap" }); if ((u.k.heart = (u.k.heart || 0) + 1) >= 2) { u.k.heart = 0; E.summon(u); } },
  s: [
    { n: "王剑", ty: "ap", t: "手腕一翻，划出两道长弧，每道掉 {d}，慢两成五。", cd: [6.6, -0.4], d: [150, 44, 0, 0.46], aim: { k: "arc", r: 230, a: 2.1 }, act: [2, 0.46, 0.1, 0.26], hold: 0.08, ai: { k: "hit", r: 190, wave: 1 },
      go(E, u, a, off, lv, W) { const cut = (d) => { swipe(E, u, a, 218, 1.05, d, 0.2, "#ffffff", "#8fe07a", 0.34, 0.03); swipe(E, u, a, 176, 1, d, 0.16, "#fff6cf", "#ffc93c", 0.38, 0.03); E.arc(u, a, 230, 2.1, { dmg: W(), src: 1, type: "ap", slow: [0.25, 1.4] }); }; E.later(u, 0.08, () => cut(1)); E.later(u, 0.26, () => { E.snd(u)?.swing(false, "kairi"); cut(-1); }); } },
    { n: "号令", ty: "ap", t: "往前冲一段，手下全闪到身边一起砍：每个掉 {d}，砍到的人晕 0.6 秒。没有手下就先叫来一个。", cd: [11, -0.7], d: [70, 22, 0, 0.18], aim: { k: "line", r: 200, w: 28, dash: 1 }, hold: 0, lock: 0, ai: { k: "in", r: 300 },
      go(E, u, a, off, lv, W) { E.run(u, a, 200, 0.22, { trail: "#ffd24a" }); E.act(u, "cmd", [0.36, 0.08, 0.14], a); E.snd(u)?.command(); if (!E.S.mobs.some((m) => m.owner === u && !m.dead)) E.summon(u); E.later(u, 0.22, () => { const t = E.near(u, 330, u) || E.near(u, 260, u, () => true); let n = 0; E.S.mobs.filter((m) => m.owner === u && !m.dead).forEach((m, i) => { const c = t || { x: u.x + cos(a) * 90, y: u.y + sin(a) * 90 }, q = a + (i - 1) * 1.7; m.x = c.x - cos(q) * 48; m.y = c.y - sin(q) * 48; m.wind = 0; E.burst(m.x, m.y, "#bfe8c8", 7, 130, 24); if (t) E.later(null, 0.12 + i * 0.05, () => { if (!t.dead) E.hurt(t, W(), u, { src: 2, type: "ap", stun: n++ ? 0 : 0.6 }); }); }); }); } },
    { n: "称王", ty: "ap", t: "震开身边的人（{d}），叫满三个手下；6 秒里手下打得更快更痛，自己长出护盾 {x}，攻速快四成。", cd: [54, -6], d: [220, 110, 0, 0.45], x: [300, 180, 0, 0.35], aim: { k: "ring", r: 200 }, act: ["sup", 0.7, 0.18, 0.5], hold: 0.1, ai: { k: "buff", r: 260 },
      go(E, u, a, off, lv, W) { u.kingT = 6; for (let i = 0; i < 3; i++) E.later(u, i * 0.1, () => E.summon(u), true); E.shield(u, W("x"), 6); E.buff(u, "king", 6, { as: 0.4 }); E.ring(u.x, u.y, 200, { u, dmg: W(), src: 3, type: "ap", kb: 380, heavy: true }); E.fx({ t: 0.9, draw: (g, k) => { F.shock(g, u.x, u.y, 200, k, "#ffc93c", 14, 50); F.put(g, "crown", u.x, u.y, 84 + 26 * out(k), k * 5, 1.25 * (1 - k * k * 0.8)); } }); } }
  ]
});

/* 高尔德：长盾短矛 */
kit("gaoerde", {
  blow: "stab", ty: "tank", base: { hp: [3900, 325], atk: [158, 10], def: [124, 24], res: [56, 9], spd: 272, as: 0.012 }, reach: 142, int: 1.1, beat: (n) => (n === 2 ? [0.58, 0.21, 0.36] : [0.47, 0.15, 0.28]),
  say: { atk: "短矛捅两下，第三下拿盾撞，把人推开一点。", trait: ["金宫幸存者", "拿盾的那一面少掉一成半的血；每挨一下再硬 3%，最多五层，3 秒没挨打就掉光。"] },
  hit(E, u, v, a, n) { if (n === 2) { E.fx({ t: 0.32, draw: (g, k) => { const d = 36 * out(k); F.rampart(g, u.x + cos(a) * d, u.y + sin(a) * d, a, 0, 1 - k); } }); strike(E, u, v, a, 1.15, { kb: 220, heavy: true }); cleave(E, u, v, a, 130, 2, 0.6); E.snd(u)?.block(); return; } E.fx({ t: 0.22, draw: (g, k) => F.poke(g, u.x, u.y, HAND - n * 4, a, 26, 158, 13, k, "#ffffff", "#ffb52e") }); strike(E, u, v, a); },
  hurt(E, u, h) { if (h.ang != null && Math.abs(E.diff(h.ang + Math.PI, u.ang)) < 1.15 && h.src !== "burn" && h.src !== "aura") h.dmg *= 0.85; h.dmg *= 1 - 0.03 * (u.k.hard || 0); if (h.src !== "burn" && h.src !== "aura") { u.k.hard = Math.min(5, (u.k.hard || 0) + 1); u.k.hardT = 3; } },
  tick(E, u, dt) { if ((u.k.hardT = (u.k.hardT || 0) - dt) <= 0) u.k.hard = 0; }, bar: (u) => [(u.k.hard || 0) / 5, "#ffd98a"],
  s: [
    { n: "钩矛", t: "短矛往前一捅，把捅到的人往回带，掉 {d}，慢三成。", cd: [7.6, -0.4], d: [170, 48, 0.55, 0, 0.03], aim: { k: "line", r: 310, w: 30 }, act: [1, 0.42, 0.1, 0.24], hold: 0.12, ai: { k: "hit", r: 275, wave: 1 },
      go(E, u, a, off, lv, W) { E.later(u, 0.1, () => { E.fx({ t: 0.26, draw: (g, k) => { F.poke(g, u.x, u.y, HAND, a, 26, 304, 16, k, "#ffffff", "#ffb52e"); } }); E.line(u, a, 300, 28, { dmg: W(), src: 1, type: "ad", kb: -430, slow: [0.3, 1.4], heavy: true }); }); } },
    { n: "顶盾", t: "顶着盾往前冲，挡住飞来的东西，把人一路顶走，掉 {d}，撞上墙晕 0.9 秒；自己和身边血最少的队友各多一层护盾 {x}，4 秒。", cd: [11, -0.6], d: [140, 42, 0.4, 0, 0.02], x: [200, 62, 0, 0, 0.045], aim: { k: "line", r: 290, w: 34, dash: 1 }, hold: 0, lock: 0, ai: { k: "in", r: 340 },
      go(E, u, a, off, lv, W) { const m = E.allies(u, 620).sort((p, q) => p.hp / p.max - q.hp / q.max)[0]; for (const q of m ? [u, m] : [u]) { E.shield(q, W("x"), 4); E.fx({ t: 0.5, draw: (g, k) => F.shock(g, q.x, q.y, 60, k, "#ffd98a", 8, 40) }); } E.run(u, a, 290, 0.34, { armor: true, guard: true, dmg: W(), src: 2, carry: true, wall: 0.9, hold: "guard", trail: "#ffd98a", w: 40 }); } },
    { n: "护到最后", t: "立起盾墙 3 秒，正面什么都打不进来，身边的队友少掉两成五的血；结束时往前冲撞，掉 {d}。", cd: [48, -6], d: [280, 140, 0.7, 0, 0.05], aim: { k: "arc", r: 140, a: 2.4 }, act: ["sup", 0.5, 0.12, 0.3], hold: 0, ai: { k: "buff", r: 330, hp: 0.75 },
      go(E, u, a, off, lv, W) { u.guardT = 3; u.guardA = a; for (const q of E.allies(u, 480)) E.buff(q, "behind", 3, { dr: 0.25 }); E.later(u, 3, () => { u.guardT = 0; const q = u.guardA; E.snd(u)?.shoot(null, "big"); E.run(u, q, 380, 0.42, { armor: true, guard: true, dmg: W(), src: 3, carry: true, wall: 1.2, heavy: true, hold: "guard", trail: "#ffb52e", w: 44 }); }, true); } }
  ]
});

/* 普利斯：缝衣针带着红线 */
kit("pulis", {
  blow: "stab", ty: "tank", far: true, base: { hp: [3500, 275], atk: [150, 8], def: [104, 20], res: [58, 10], spd: 282, as: 0.012 }, reach: 235, int: 1.05, beat: () => [0.47, 0.14, 0.26],
  say: { atk: "针带着红线扎出去。", trait: ["替人说话", "普攻、技能打中英雄就缝一块补丁，每块少掉 4% 的血，最多五块，8 秒没打中就掉。"] },
  hit(E, u, v, a) { E.bolt(u, v, { ...muzzle(u, a, 30), spd: 1260, r: 8, draw(g, s) { const h = u.hand || [u.x, u.y, HAND]; F.thread(g, s.x, s.y, s.z, h[0], h[1], h[2], 12); F.put(g, "needle", s.x, s.y, s.z, s.ang, 1.05); }, hit: (t, s) => strike(E, u, t, s.ang) }); },
  deal(E, u, v, h) { if (v.kind === "hero" && (h.src === "atk" || h.src === 1 || h.src === 3)) { u.k.patch = Math.min(5, (u.k.patch || 0) + 1); u.k.patchT = 8; } }, tick(E, u, dt) { if ((u.k.patchT = (u.k.patchT || 0) - dt) <= 0) u.k.patch = 0; },
  hurt(E, u, h) { h.dmg *= 1 - 0.04 * (u.k.patch || 0); }, bar: (u) => [(u.k.patch || 0) / 5, "#ffb0a0"],
  s: [
    { n: "飞针", ty: "ap", t: "针扎出去再抽回来，一来一回打两下，每下掉 {d}，被线缠到的人慢三成。", cd: [7.5, -0.45], d: [105, 32, 0, 0.35, 0.012], aim: { k: "line", r: 430, w: 18 }, spd: 980, act: [0, 0.46, 0.09, 0.24], hold: 0.1, ai: { k: "hit", r: 390, wave: 1 },
      go(E, u, a, off, lv, W) { E.later(u, 0.09, () => { u.k.needle = E.shot({ u, ...muzzle(u, a, 34), ang: a, spd: 980, range: 430, r: 15, dmg: W(), src: 1, type: "ap", back: 1, pierce: true, slow: [0.3, 1.3], hit: (t) => { E.fx({ t: 0.6, draw: (g, k) => { for (let i = -1; i <= 1; i++) { const x = t.x + i * 11, z = 36 + i * 3; for (const s of [-1, 1]) g.ribbon([[x - 5, t.y + 12, z - 5 * s, 2, 1], [x + 5, t.y + 12, z + 5 * s, 2, 1]], ink("#ff3b2f", 1 - k), g.over); } } }); }, draw(g, s) { const h = u.hand || [u.x, u.y, HAND]; F.thread(g, s.x, s.y, s.z, h[0], h[1], h[2], s.home2 ? 6 : 24 * (1 - s.d / 560) + 6); F.put(g, "needle", s.x, s.y, s.z, s.home2 ? s.ang + Math.PI : s.ang, 1.2); } }); }); } },
    { n: "缝补", ty: "ap", mate: 1, t: "把自己和附近血最少的队友缝好，各回 {d} 的血，2 秒跑快两成。", cd: [10, -0.7], d: [140, 34, 0, 0.26, 0.02], aim: { k: "ring", r: 500 }, act: ["sup", 0.5, 0.12, 0.3], hold: 0, ai: { k: "mend", r: 500 },
      go(E, u, a, off, lv, W) { const L5 = E.allies(u, 500).sort((p, q) => p.hp / p.max - q.hp / q.max), T = [u, ...L5.slice(0, 1)]; for (const q of T) { E.heal(q, W() * (q === u && L5.length ? 0.7 : 1), u); E.buff(q, "sewn", 2, { spdP: 0.2 }); E.fx({ t: 0.6, draw: (g, k) => F.robe(g, q.x, q.y, k) }); } if (L5[0]) { const m = L5[0]; E.fx({ t: 0.4, draw: (g, k) => F.thread(g, u.x + (m.x - u.x) * out(k), u.y + (m.y - u.y) * out(k), 30, u.x, u.y, 30, 20 * (1 - k)) }); } } },
    { n: "百衲衣", ty: "ap", t: "自己和身边的队友都披上百衲衣：护盾 {x}，5 秒；旁边的敌人掉 {d}，被线缠住 0.9 秒走不动。", cd: [52, -6], d: [160, 80, 0, 0.35], x: [300, 160, 0, 0.4, 0.045], aim: { k: "ring", r: 270 }, act: ["sup", 0.7, 0.16, 0.5], hold: 0, ai: { k: "buff", r: 300, mates: 1 },
      go(E, u, a, off, lv, W) { for (const q of [u, ...E.allies(u, 520)]) E.shield(q, W("x"), 5, (left) => { if (left > 0) E.heal(q, left * 0.35, u); }, "robe"); E.ring(u.x, u.y, 270, { u, dmg: W(), src: 3, type: "ap", root: 0.9 }); E.fx({ t: 0.7, draw: (g, k) => { F.robe(g, u.x, u.y, k); for (const q of [0.55, 1]) g.dash(u.x, u.y, 270 * q * out(k), 6 * (1 - k * 0.5), 20, ink("#ff3b2f", 1 - k)); F.shock(g, u.x, u.y, 270, k, "#ff8a7a", 6, 18); } }); } }
  ]
});

/* 喜灵：弯头拐杖，会笑的光球 */
const orbDraw = (small) => (g, s) => { F.spin(g, small ? "orb2" : "orb", s.x, s.y, s.z, 0.5 * sin(s.d * 0.01), s.d * 0.016, 1); F.trail(g, s.T, small ? 8 : 12, "#ffd24a", 0.75); g.puff(s.x, s.y, s.z, small ? 20 : 28, ink("#ffd24a", 0.45), 0, g.glow); };
kit("xiling", {
  blow: "magic", far: true, sound: "orb", base: { hp: [3000, 201], atk: [171, 15.2], def: [82, 15], res: [50, 8], spd: 280, as: 0.026 }, reach: 420, int: 1.02, beat: () => [0.45, 0.15, 0.23],
  say: { atk: "丢光球，打中一个再弹到旁边的人身上（四成五）。", trait: ["百衲衣", "每 14 秒一次：英雄打来的那一下不掉血，被衣服裹着闪开。"] },
  hit(E, u, v, a) { E.bolt(u, v, { ...muzzle(u, a, 28), spd: 1060, r: 11, tail: 9, draw: orbDraw(false), hit: (t, s) => { strike(E, u, t, s.ang); const q = E.near(t, 250, u, (w) => w !== t); if (q) E.bolt(u, q, { x: t.x, y: t.y, spd: 900, tail: 7, draw: orbDraw(true), hit: (w, z) => E.hurt(w, u.st.atk * 0.45, u, { src: "cleave", type: "ad", ang: z.ang }) }); } }); },
  tick(E, u, dt) { if (u.k.robe > 0) u.k.robe -= dt; const c = u.cane; if (!c) return; c.t -= dt; c.age += dt; if (c.t <= 0) { u.cane = null; return; } if ((c.gap -= dt) <= 0) { const t = E.near(c, 470, u) || E.near(c, 470, u, () => true); if (t) { c.gap = 0.8; c.ang = E.ang(c, t); E.snd(u)?.shoot(null, "orb2"); E.bolt(u, t, { x: c.x + cos(c.ang) * 10, y: c.y + sin(c.ang) * 10, spd: 900, tail: 7, draw: orbDraw(true), hit: (v, s) => E.hurt(v, c.dmg, u, { src: 2, type: "ad", ang: s.ang }) }); } } },
  hurt(E, u, h, by) { if (!by || by.kind !== "hero" || h.src === "burn" || h.src === "aura" || h.src === "item" || u.k.robe > 0 || h.dmg < u.max * 0.04) return; u.k.robe = 14; const a = Math.hypot(u.vx, u.vy) > 60 ? Math.atan2(u.vy, u.vx) : h.ang != null ? h.ang : u.ang + Math.PI; E.blink(u, u.x + cos(a) * 160, u.y + sin(a) * 160, "robe"); u.inv = 0.2; return false; },
  aura: (u) => (u.k.robe > 0 ? null : "#ffc93c"),
  s: [
    { n: "笑球", t: "丢一颗大光球，打中以后在敌人中间弹来弹去，最多五个人，每下掉 {d}。", cd: [7.5, -0.45], d: [122, 39, 0.63, 0], aim: { k: "line", r: 620, w: 18 }, spd: 760, act: [2, 0.44, 0.12, 0.22], hold: 0.12, ai: { k: "hit", r: 560, wave: 1 },
      go(E, u, a, off, lv, W) { E.later(u, 0.12, () => { E.snd(u)?.shoot(null, "orb"); E.shot({ u, ...muzzle(u, a, 32), ang: a, spd: 760, range: 620, r: 18, dmg: W(), src: 1, crit: true, hop: 4, hopK: 0.9, tail: 12, draw: orbDraw(false) }); }); } },
    { n: "留杖", t: "闪开一段，拐杖留在原地自己丢光球（每颗 {d}），5 秒；再按一次，跟拐杖换位置。", cd: [13, -1], d: [40, 13, 0.26, 0], aim: { k: "line", r: 210, w: 24, dash: 1 }, hold: 0, lock: 0, flee: 1, ai: { k: "out", r: 270 },
      again(E, u) { const c = u.cane; if (!c || c.age < 0.35 || c.used || u.stunT > 0) return false; const x = u.x, y = u.y; E.blink(u, c.x, c.y, "swap"); c.x = x; c.y = y; c.used = true; c.gap = 0.4; return true; },
      go(E, u, a, off, lv, W) { u.cane = { x: u.x, y: u.y, t: 5, T: 5, gap: 0.4, ang: u.ang, age: 0, dmg: W() }; E.blink(u, u.x + cos(a) * 210, u.y + sin(a) * 210, "joy"); u.atkT = 0; } },
    { n: "哄堂大笑", t: "闪到选的地方，周围的敌人全都笑得停下来 1.2 秒，掉 {d}；队友笑一笑，回点血。", cd: [54, -7], d: [230, 120, 0.7, 0], aim: { k: "spot", r: 470, R: 185 }, act: ["sup", 0.62, 0.1, 0.36], hold: 0, ai: { k: "hit", r: 460 },
      go(E, u, a, off, lv, W) { E.blink(u, u.x + off[0], u.y + off[1], "joy"); u.inv = 0.3; const x = u.x, y = u.y; E.snd(u)?.joy("laugh"); E.shake(u, 5); E.act(u, "sup", [0.62, 0.1, 0.36], a); E.ring(x, y, 185, { u, dmg: W(), src: 3, type: "ad", stun: 1.2, laugh: true }); for (const m of E.allies(u, 300)) E.heal(m, W() * 0.5, u); E.fx({ t: 0.8, draw: (g, k) => { F.shock(g, x, y, 188, k, "#ffd24a", 15, 40); for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + k * 2, r = 165 * out(k); F.spin(g, "orb2", x + cos(q) * r, y + sin(q) * r, 26 + 30 * sin(k * Math.PI), q, 0, 1 - k * 0.7); } } }); } }
  ]
});

/* 说明里的数字：这一级是多少（u 不给就按 1 级、没装备算） */
export const numOf = (d, lv, u) => Math.round(d[0] + d[1] * (Math.max(1, lv) - 1) + (u ? d[2] * u.st.atk + d[3] * u.st.ap + (d[4] || 0) * u.max : 0));
export const skillSay = (s, lv, u) => s.t.replace(/\{(\w)\}/g, (_, k) => { const d = s[k] || [0, 0, 0, 0], add = [d[2] ? `${Math.round(d[2] * 100)}% 攻击` : "", d[3] ? `${Math.round(d[3] * 100)}% 法强` : "", d[4] ? `${+(d[4] * 100).toFixed(1)}% 生命` : ""].filter(Boolean); return numOf(d, lv, u) + (!u && add.length ? `（+${add.join("、")}）` : ""); });

/* 霍纳：军刀。打中就刻一道，越刻越强；旗插在哪儿，哪儿就是他的地盘 */
const SABER = ["#fff6ea", "#c9d6e6"], CARVE = ["#fff0d8", "#ff6a48"], SPEAK = ["#fffbe8", "#ffc94a"];
const atFlag = (E, u) => !!u.k.flag && u.k.flag.t > 0 && E.dist(u, u.k.flag) < u.k.flag.r, speaking = (u) => u.k.sayT > 0;
const carve = (E, u, v, k = 1) => { if (u.K !== KITS.huona || (u.k.n || 0) >= 5) return; u.k.h = (u.k.h || 0) + (v && v.kind === "hero" ? k : k * 0.5); if (u.k.h >= (atFlag(E, u) ? 1 : 2)) { u.k.h = 0; u.k.n = (u.k.n || 0) + 1; u.stale = true; if (u.k.n === 5) E.tag(u, "刻满了", "#ffd98a"); } };
kit("huona", {
  base: { hp: [3760, 296], atk: [182, 14], def: [108, 21], res: [55, 9], spd: 290, as: 0.022 }, reach: 114,
  say: { atk: "军刀斜劈、平抹，第三下弓步直刺，扎得远一点；旁边的敌人也会扫到一点。", trait: ["刻木", "打中英雄两下刻一道（小兵、野怪四下），最多五道：每道伤害多 5%、攻速快 5%。挨英雄打掉一道；站在自己的旗子圈里不掉，刻得也快一倍。旗上红几道，就是刻了几道。"] },
  hit(E, u, v, a, n) {
    const c = speaking(u) ? SPEAK : (u.k.n || 0) >= 5 ? CARVE : SABER;
    if (n === 2) { E.fx({ t: 0.24, draw: (g, k) => F.poke(g, u.x, u.y, HAND, a, 22, 158, 12, k, c[0], c[1]) }); if (strike(E, u, v, a, 1, { heavy: true, blow: "stab" })) carve(E, u, v); return; }
    swipe(E, u, a, 122, 0.95, n === 1 ? -1 : 1, 0.28, c[0], c[1], 0.26, n ? 0.02 : 0.26); if (!strike(E, u, v, a)) return; cleave(E, u, v, a, 118, 1.8, 0.4); carve(E, u, v);
  },
  hurt(E, u, h, by) { const own = atFlag(E, u); if (own) h.dmg *= 0.8; if (h.src === "burn" || h.src === "aura" || !by || by.kind !== "hero" || speaking(u) || own) return; u.k.h = 0; if ((u.k.n || 0) > 0 && !(u.k.gate > 0)) { u.k.gate = 1.6; u.k.n--; u.stale = true; } },
  tick(E, u, dt) {
    if (u.k.gate > 0) u.k.gate -= dt; const f = u.k.flag; if (f && !(f.t > 0)) u.k.flag = null;
    if (u.k.sayT > 0 && (u.k.sayT -= dt) <= 0) { u.k.sayT = 0; u.k.n = 0; u.k.h = 0; u.stale = true; E.tag(u, "话说完了", "#e6d7cd"); }
    if (f && f.t > 0 && f.age > 1.6 && (!u.me || E.isAuto())) { const N = E.around(u.x, u.y, 170, u).filter((v) => v.kind === "hero"); if (N.length && (f.t < 0.8 || !atFlag(E, u) || u.hp < u.max * 0.35)) KITS.huona.s[1].again(E, u); } /* 电脑：快到时间了、血少了、走出圈了，就拔旗把人推开 */
  },
  stat(u, s) { const n = (u.k.n || 0) * (speaking(u) ? 1.5 : 1); s.amp += 0.05 * n; s.as += 0.05 * n; },
  aura: (u) => (speaking(u) ? "#ffd24a" : (u.k.n || 0) >= 5 ? "#ff6a48" : null), bar: (u) => [(u.k.n || 0) / 5, speaking(u) ? "#ffd98a" : "#ff7a52"],
  s: [
    { n: "弓步直刺", t: "往前跨一大步，一刀直刺，路上的人掉 {d}，慢三成，1.2 秒；扎中英雄刻一道。", cd: [7, -0.45], d: [165, 52, 0.9, 0], aim: { k: "line", r: 255, w: 27, dash: 1 }, act: [2, 0.5, 0.14, 0.28], hold: 0, lock: 0.1, ai: { k: "hit", r: 235, wave: 1 },
      go(E, u, a, off, lv, W) { E.run(u, a, 95, 0.13, { trail: "#c9d6e6", inv: false }); E.later(u, 0.13, () => { const c = speaking(u) ? SPEAK : CARVE; E.act(u, 2, [0.4, 0.03, 0.2], a); E.fx({ t: 0.26, draw: (g, k) => { F.poke(g, u.x, u.y, HAND, a, 22, 190, 15, k, c[0], c[1]); if (k > 0.25) F.pop(g, u.x + cos(a) * 180, u.y + sin(a) * 180, HAND, (k - 0.25) / 0.75, c[1], 0.5); } }); const H = E.line(u, a, 188, 27, { dmg: W(), src: 1, heavy: true, blow: "stab", slow: [0.3, 1.2] }), q = H && H.find((v) => v.kind === "hero"); if (q) carve(E, u, q, 2); }); } },
    { n: "插旗", t: "把旗插到前面的地上，身边的敌人掉 {d}；6 秒里那一圈是他的地盘：敌人在里面慢两成，自己在里面挨打不掉刻痕、少掉两成的血；插下去的时候自己多三成血的护盾。再按一次把旗拔回来，把身边的人扫开，不掉血。", cd: [12, -0.8], d: [80, 28, 0.4, 0], aim: { k: "spot", r: 210, R: 190 }, act: ["flag", 0.5, 0.16, 0.3], hold: 0.16, ai: { k: "hit", r: 190, wave: 0 }, againSay: "拔",
      again(E, u) { const f = u.k.flag; if (!f || !(f.t > 0) || f.age < 0.35 || u.stunT > 0 || u.dead || u.dive || u.airT > 0) return false; const x0 = f.x, y0 = f.y; f.t = 0.01; u.k.flag = null; E.snd(u)?.notch("pull"); E.fx({ t: 0.2, draw: (g, k) => F.streak(g, x0, y0, u.x, u.y, 50, 16, k, "#ff8a62") }); E.act(u, "pull", [0.56, 0.16, 0.36], u.ang); u.atkT = 0;
        E.later(u, 0.14, () => { E.snd(u)?.swing(true, "huona"); E.shake(u, 5); E.fx({ t: 0.36, draw: (g, k) => { F.cut(g, u.x, u.y, HAND, 190, u.ang, 3.05, 1, k, 0.34, "#efe5cd", "#d8412c", 0.02); F.shock(g, u.x, u.y, 190, k, "#ff8a62", 6, 16); } }); for (const v of E.around(u.x, u.y, 190, u)) if (!v.still && !v.dive && !(v.inv > 0) && !(v.rockT > 0) && !(v.goldT > 0)) E.push(v, E.ang(u, v), 420); }); return true; },
      go(E, u, a, off, lv, W) { const own = u.K === KITS.huona, x = u.x + off[0], y = u.y + off[1]; E.later(u, 0.16, () => { E.snd(u)?.notch("plant"); E.shake(u, 5); E.dust(x, y, 6); E.fx({ t: 0.6, draw: (g, k) => F.cracks(g, x, y, 60, k, 9, "#5a4636", "#ff7a3c") }); E.ring(x, y, 190, { u, dmg: W(), src: 2 });
        const z = E.zone({ u, x, y, r: 190, t: 6, kind: "flag", slow: 0.2, draw: (g, q) => { const e = Math.min(1, q.age * 6, q.t * 4); F.domain(g, q.x, q.y, 190, E.S.time, e, atFlag(E, u) && !u.dead, q.t / 6); F.ensign(g, q.x, q.y, a, u.k.n || 0, E.S.time, e, speaking(u)); } }); if (own) { u.k.flag = z; E.shield(u, Math.max(0, u.max * 0.3 - u.shield), 6); } }); } },
    { n: "站出来", t: "往前一步站到最前面，把身边的人全震开，掉 {d}，晕 0.4 秒；刻痕直接刻满，6 秒里挨打不掉，每道比平时多管用一半。时间一到全部清空。", cd: [48, -7], d: [280, 130, 1, 0], aim: { k: "ring", r: 205 }, act: ["sup", 0.66, 0.16, 0.44], hold: 0, ai: { k: "hit", r: 185, wave: 0 },
      go(E, u, a, off, lv, W) { const own = u.K === KITS.huona; u.armorT = Math.max(u.armorT, 0.4); E.run(u, a, 85, 0.15, { inv: false, trail: "#ffd24a" }); E.later(u, 0.16, () => { E.act(u, "sup", [0.6, 0.04, 0.4], a); E.shake(u, 10); E.snd(u)?.notch("plant"); E.fx({ t: 0.6, draw: (g, k) => { F.shock(g, u.x, u.y, 205, k, "#ff6a48", 16, 44); F.shock(g, u.x, u.y, 165, Math.max(0, k - 0.12), "#ffe0b0", 9, 30); } }); E.dust(u.x, u.y, 8); E.ring(u.x, u.y, 205, { u, dmg: W(), src: 3, kb: 260, stun: 0.4, heavy: true }); if (own) { u.k.n = 5; u.k.h = 0; u.k.sayT = 6; u.stale = true; } else E.buff(u, "say", 4, { amp: 0.15 }); }); } }
  ]
});

/* 贝克：长枪。离得刚刚好，枪尖打中最疼；大招 5 秒更疼、够得更远（buffs.city） */
const POLE = ["#fff6e2", "#d9a860"], LIT = ["#fffbe8", "#ff9a3c"], city = (u) => !!(u.buffs && u.buffs.city), TIPK = 1.3, farU = (u) => (city(u) ? 1.3 : 1);
const gleam = (E, u, v) => { E.snd(u)?.lance("tip"); const x = v.x, y = v.y; E.fx({ t: 0.3, draw: (g, k) => F.gleam(g, x, y, 40, k) }); };
kit("beike", {
  base: { hp: [3740, 294], atk: [181, 14.1], def: [105, 21], res: [54, 9], spd: 286, as: 0.02 }, reach: 140,
  say: { atk: "长枪第一下横着扫一整圈，第二下竖着转一整圈，第三下往前捅，旁边的敌人也会扫到一点。", trait: ["守桥", "站得远一点，用枪尖打中，伤害多三成，英雄还会被推开一点；贴着身子打中没有。"] },
  hit(E, u, v, a, n) {
    const c = city(u) ? LIT : POLE, f = farU(u), tip = E.dist(u, v) > 96 + (v.r || 20) * 0.3, k = tip ? TIPK : 1;
    if (n === 2) { E.fx({ t: 0.24, draw: (g, q) => F.poke(g, u.x, u.y, HAND, a, 22, 172 * f, 13, q, c[0], c[1]) }); if (strike(E, u, v, a, 1.05 * k, { heavy: true, blow: "stab", tipped: tip })) cleave(E, u, v, a, 150 * f, 0.5, 0.4); return; }
    if (n) E.fx({ t: 0.34, draw: (g, q) => F.wheel(g, u.x, u.y, HAND + u.z, 150 * f, a, q, 0.26, c[0], c[1]) }); else swipe(E, u, a, 142 * f, 3.05, 1, 0.25, c[0], c[1], 0.3, 0.03);
    if (!strike(E, u, v, a, k, { tipped: tip })) return; if (n) { cleave(E, u, v, a, 150 * f, 1.5, 0.45); cleave(E, u, v, a + Math.PI, 130 * f, 1.5, 0.45); } else cleave(E, u, v, a, 136 * f, 6.3, 0.3); /* 第二下竖着转：身前身后 */
  },
  deal(E, u, v, h) { if (!h.tipped) return; gleam(E, u, v); if (v.kind === "hero" && !(v._lanceAt > E.S.time)) { v._lanceAt = E.S.time + 1.2; E.push(v, E.ang(u, v), 120); } },
  tick(E, u) { u.rangeUp = city(u) ? 42 : 0; },
  aura: (u) => (city(u) ? "#ffb454" : null),
  s: [
    { n: "清路", t: "先横着扫一圈，再竖着转一圈，每下掉 {d}，第二下把人打开，慢三成，1.2 秒。用枪尖打中多疼三成。", cd: [7.5, -0.45], d: [88, 30, 0.5, 0], aim: { k: "line", r: 215, w: 82 }, act: ["clear", 0.78, 0.14, 0.56], hold: 0.3, ai: { k: "hit", r: 195, wave: 1 },
      go(E, u, a, off, lv, W) { const c = city(u) ? LIT : POLE, f = farU(u); E.later(u, 0.14, () => { E.snd(u)?.swing(true, "beike"); swipe(E, u, a, 172 * f, 3.05, 1, 0.3, c[0], c[1], 0.34, 0.02); E.arc(u, a, 170 * f, 6.3, { dmg: W(), src: 1, type: "ad", tip: 110, tipK: TIPK }); });
        E.later(u, 0.42, () => { E.snd(u)?.swing(true, "beike"); E.shake(u, 4); E.fx({ t: 0.42, draw: (g, k) => F.wheel(g, u.x, u.y, HAND + 14, 206 * f, a, k, 0.34, c[0], c[1]) }); E.line(u, a, 215 * f, 82, { dmg: W(), src: 1, type: "ad", heavy: true, kb: 130, slow: [0.3, 1.2], tip: 138, tipK: TIPK, back: 180 * f }); }); } },
    { n: "冲枪", t: "端平了枪往前冲一段，捅穿前面一排人，掉 {d}；枪尖打中多疼三成。只往前，不能拐弯。", cd: [10, -0.7], d: [125, 44, 0.65, 0], aim: { k: "line", r: 300, w: 28, dash: 1 }, hold: 0, lock: 0.1, ai: { k: "both", r: 290 },
      go(E, u, a, off, lv, W) { E.run(u, a, 140, 0.17, { trail: "#ffb454", inv: false }); E.later(u, 0.16, () => { const c = city(u) ? LIT : POLE, f = farU(u); E.act(u, 2, [0.4, 0.03, 0.22], a); E.snd(u)?.swing(true, "beike"); E.fx({ t: 0.26, draw: (g, k) => { F.poke(g, u.x, u.y, HAND, a, 22, 190 * f, 16, k, c[0], c[1]); if (k > 0.25) F.pop(g, u.x + cos(a) * 180 * f, u.y + sin(a) * 180 * f, HAND, (k - 0.25) / 0.75, c[1], 0.5); } }); E.line(u, a, 188 * f, 28, { dmg: W(), src: 2, type: "ad", heavy: true, blow: "stab", kb: 90, tip: 120, tipK: TIPK }); }); } },
    { n: "城还在", t: "灯全亮了：5 秒里伤害 1.5 倍，枪长出一截，普攻、技能都够得更远。", cd: [72, -9], aim: { k: "self", r: 60 }, act: ["sup", 0.6, 0.12, 0.42], hold: 0, ai: { k: "buff", r: 300, hp: 0.9 }, cry: () => "城还在",
      go(E, u) { const own = u.K === KITS.beike; E.buff(u, own ? "city" : "cityCopy", own ? 5 : 4, { amp: own ? 0.5 : 0.2 }); E.shake(u, 6); E.fx({ t: 0.6, draw: (g, k) => { F.beam(g, u.x, u.y, 40, k, "#ffc46a"); F.shock(g, u.x, u.y, 180, k, "#ffb454", 12, 36); } }); if (own) E.fx({ t: 5, draw: (g, k) => { if (!u.dead && city(u)) F.lamps(g, u.x, u.y, 150, E.S.time, Math.min(1, k * 16, (1 - k) * 9)); } }); } }
  ]
});

/* 岩谷：没有护手的长刀。挨打攒怒气，满了接下来三下普攻是真伤；止戈回血、砍一刀、怒气满 5 秒（u.k.hotT）；戏刃打中英雄给自己一层盾 */
const burning = (u) => u.k.cuts > 0 || u.k.hotT > 0;
const HOT = ["#ffe9d2", "#ff6a3c"], CLAY = ["#fff4dc", "#d8a25a"], TRUE = { type: "true", pure: true, tank: 1.5 }; /* tank：打重装再乘多少；争锋一局长、人人有护甲，比竞技场的 2 倍低 */
const rage = (E, u, v) => { if (burning(u) || u.dead) return; u.k.wrath = Math.min(100, (u.k.wrath || 0) + v); if (u.k.wrath < 100) return; u.k.cuts = 3; E.tag(u, "忍无可忍", "#ff9d6e", true); E.fx({ t: 0.5, draw: (g, k) => F.shock(g, u.x, u.y, 80, k, "#ff6a3c", 8, 30) }); };
kit("yangu", {
  base: { hp: [3720, 290], atk: [180, 13.5], def: [108, 21], res: [55, 9], spd: 288, as: 0.022 }, reach: 120,
  say: { atk: "长刀左右各一刀，第三刀劈下来，旁边的敌人也会扫到一点。", trait: ["忍", "挨打攒怒气，1.5 秒没出手再挨打攒得更快。攒满以后，接下来 3 下普攻变成真伤：护甲、护盾都不管用。真伤打重装再疼五成。"] },
  hit(E, u, v, a, n) {
    const hot = burning(u) && v.kind !== "minion" && !v.still, [c0, c1] = hot ? HOT : CLAY; u.k.actAt = E.S.time; /* 真伤留给人和野怪，不浪费在小兵和塔上 */
    if (n === 2) { E.fx({ t: 0.3, draw: (g, k) => F.chop(g, u.x, u.y, HAND, 122, a, k, 0.42, c0, c1) }); E.dust(v.x, v.y, 3); } else swipe(E, u, a, 122, 1, n === 1 ? -1 : 1, hot ? 0.42 : 0.3, c0, c1);
    if (!strike(E, u, v, a, 1, { heavy: n === 2 || hot, ...(hot ? { ...TRUE, noLock: u.k.hotT > 0 } : null) })) return; cleave(E, u, v, a, 120, 1.9, 0.45); if (u.k.hotT > 0) return; if (hot) { u.k.cuts--; u.k.wrath = u.k.cuts * 100 / 3; } else if (v.kind === "hero") rage(E, u, 6); else rage(E, u, 2);
  },
  hurt(E, u, h, by) { if (h.src === "burn" || h.src === "aura") return; rage(E, u, (E.S.time - (u.k.actAt ?? -9) > 1.5 ? 2 : 1) * (by && by.kind === "hero" ? 18 : 6)); },
  tick(E, u, dt) { if (u.k.hotT > 0) { u.k.hotT = Math.max(0, u.k.hotT - dt); u.k.wrath = 100 * u.k.hotT / WRATH_DEF.burst; } },
  aura: (u) => (burning(u) ? "#ff6a3c" : null), bar: (u) => [(u.k.wrath || 0) / 100, burning(u) ? "#ffd98a" : "#e0604a"],
  s: [
    { n: "戏刃", t: "抬手，往前劈一刀，掉 {d} 真伤：护甲、护盾、少掉血的本事都不管用。砍到英雄，自己多两成血的护盾。", cd: [7.4, -0.5], ty: "true", d: [160, 48, 0.8, 0], aim: { k: "line", r: 215, w: 30 }, act: [2, 0.6, 0.26, 0.4], hold: 0.28, ai: { k: "hit", r: 195, wave: 1 },
      go(E, u, a, off, lv, W) { u.k.actAt = E.S.time; E.later(u, 0.26, () => { E.fx({ t: 0.32, draw: (g, k) => F.chop(g, u.x, u.y, HAND, 214, a, k, 0.36, ...HOT) }); const x = u.x + cos(a) * 160, y = u.y + sin(a) * 160; E.fx({ t: 0.5, draw: (g, k) => F.cracks(g, x, y, 44, k, 7, "#5a4636", "#ff7a3c") }); const H = E.line(u, a, 212, 30, { dmg: W(), src: 1, ...TRUE, heavy: true }); if (u.K === KITS.yangu && H && H.some((v) => v.kind === "hero")) { E.shield(u, Math.max(0, u.max * 0.2 - u.shield), WRATH_DEF.shieldT); E.tag(u, "护盾", "#e9f2ff"); } }); } },
    { n: "下地", t: "往前赶一段路，路上的人掉 {d}；怒气 +25，3 秒里跑得快一成五。", cd: [11, -0.8], d: [130, 42, 0.5, 0], aim: { k: "line", r: 230, w: 30, dash: 1 }, hold: 0, lock: 0, ai: { k: "both", r: 330 },
      go(E, u, a, off, lv, W) { E.run(u, a, 230, 0.24, { dmg: W(), src: 2, kb: 40, trail: "#d8a25a" }); u.atkT = 0; rage(E, u, 25); E.buff(u, "field", 3, { spdP: 0.15 }); } },
    { n: "止戈", t: "回两成血，向前一刀把人砍退，掉 {d} 真伤，怒气越多越痛（满怒气多九成）；砍完怒气回满，5 秒里普攻全是真伤。被控制着也能放，放了就解控。塞连斯打不死的时候也砍得死。", cd: [44, -7], ty: "true", d: [320, 150, 1, 0], aim: { k: "line", r: 285, w: 48 }, act: ["sup", 0.78, 0.3, 0.46], hold: 0.34, free: true, ai: { k: "hit", r: 250, wave: 0 },
      go(E, u, a, off, lv, W) { const own = u.K === KITS.yangu; u.k.actAt = E.S.time; u.stunT = u.laughT = u.slowT = u.airT = 0; if (own) u.armorT = Math.max(u.armorT, 0.42); E.heal(u, u.max * 0.2 * (own ? 1 : 0.8)); E.later(u, 0.3, () => { const w = own ? (u.k.wrath || 0) / 100 : 0; if (own) { u.k.wrath = 100; u.k.cuts = 0; u.k.hotT = WRATH_DEF.burst; } E.shake(u, 9); E.fx({ t: 0.42, draw: (g, k) => F.chop(g, u.x, u.y, HAND + 6, 288, a, k, 0.4 + 0.16 * w, ...HOT) }); for (let i = 1; i <= 3; i++) { const x = u.x + cos(a) * 88 * i, y = u.y + sin(a) * 88 * i; E.fx({ t: 0.7, draw: (g, k) => F.cracks(g, x, y, 38 + 12 * i, k, 8, "#5a4636", "#ff7a3c") }); E.dust(x, y, 3); } E.line(u, a, 284, 48, { dmg: W() * (1 + 0.9 * w), src: 3, ...TRUE, tank: own ? TRUE.tank : 0, noLock: true, heavy: true, kb: 160 }); }); } }
  ]
});

/* 梅墨：一支大笔。打中英雄记一页；落笔把书页换成多打；大招把刚掉的血写成护盾，附近的队友都有 */
const PLUMP = "#f0a3b8", wrote = (E, u, q) => { let v = 0; for (const [t, n] of (u.k.log && u.k.log.get(q)) || []) if (E.S.time - t <= SCRIBE_DEF.back) v += n; return Math.min(q.max * SCRIBE_DEF.cap, v * SCRIBE_DEF.turn); };
/* 电脑什么时候放大招：自己和队友加起来写得出一层厚盾；谁快倒了就早点放 */
const wants = (E, u) => { const T = [u, ...E.allies(u, 520)], sum = T.reduce((s, q) => s + wrote(E, u, q) / q.max, 0); return sum > 0.3 || (sum > 0.14 && T.some((q) => q.hp < q.max * 0.35)); };
const addPage = (E, u) => { u.k.page = Math.min(SCRIBE_DEF.pageMax, (u.k.page || 0) + 1); u.k.pageT = 12; };
kit("meimo", {
  blow: "magic", ty: "ap", far: true, base: { hp: [3720, 285], atk: [165, 11], def: [104, 20], res: [56, 9], spd: 282, as: 0.014 }, reach: 235, int: 1.05, beat: (n) => (n === 2 ? [0.54, 0.18, 0.32] : [0.47, 0.14, 0.26]),
  say: { atk: "大笔甩出去一道墨，旁边的敌人也会沾到一点。", trait: ["第二史记", "普攻、技能打中英雄就记一页，最多五页，12 秒没打中就散了。书页留给「落笔」用。"] },
  hit(E, u, v, a, n) { const w = n === 2 ? 30 : 24, hot = u.buffs.pen ? PLUMP : null; E.bolt(u, v, { ...muzzle(u, a, 32), spd: 980, r: 12, draw: (g, s) => F.brush(g, s.x, s.y, s.z, s.ang, w, 1, hot), hit: (t, s) => { E.fx({ t: 0.4, draw: (g, k) => F.blot(g, t.x, t.y, 26, k, hot) }); if (strike(E, u, t, s.ang, 1, { heavy: n === 2 })) for (const q of E.around(t.x, t.y, 90, u)) if (q !== t) E.hurt(q, u.st.atk * 0.3, u, { src: "cleave", type: "ad", ang: s.ang }); } }); },
  deal(E, u, v, h) { if (v.kind === "hero" && (h.src === "atk" || h.src === 1)) addPage(E, u); },
  tick(E, u, dt) {
    if ((u.k.pageT = (u.k.pageT || 0) - dt) <= 0) u.k.page = 0; const L = u.k.log || (u.k.log = new Map()), H = u.k.last || (u.k.last = new Map());
    for (const q of E.S.units) { if (q.team !== u.team) continue; const h = H.get(q); if (!q.dead && h != null && q.hp < h) { if (!L.has(q)) L.set(q, []); L.get(q).push([E.S.time, h - q.hp]); } if (q.dead) L.delete(q); H.set(q, q.dead ? null : q.hp); const T = L.get(q); while (T && T.length && E.S.time - T[0][0] > 6) T.shift(); }
    if (!(u.k.pg > 0) && (u.k.page || 0) > 0) { u.k.pg = 0.25; E.fx({ t: 0.27, draw: (g) => { if (!u.dead && E.shown(u, (E.S.units.find((q) => q.me) || u).team)) F.pages(g, u.x, u.y, u.k.page || 0, E.S.time); } }); } u.k.pg = (u.k.pg || 0) - dt;
  },
  bar: (u) => [(u.k.page || 0) / SCRIBE_DEF.pageMax, PLUMP], aura: (u) => (u.buffs.pen ? PLUMP : null),
  s: [
    { n: "泼墨", ty: "ap", t: "往前推出一大道墨，穿过一排人，掉 {d}，慢两成五，1.2 秒；打中英雄记一页。", cd: [7.5, -0.45], d: [155, 52, 0, 0.5], aim: { k: "line", r: 430, w: 38 }, spd: 820, act: [2, 0.48, 0.12, 0.28], hold: 0.12, ai: { k: "hit", r: 390, wave: 1 },
      go(E, u, a, off, lv, W) { E.later(u, 0.12, () => E.shot({ u, ...muzzle(u, a, 36), ang: a, spd: 820, range: 430, w: 38, dmg: W(), src: 1, type: "ap", pierce: true, fall: 0.1, slow: [0.25, 1.2], draw: (g, s, e) => F.brush(g, s.x, s.y, s.z, s.ang, 40, e) })); } },
    { n: "落笔", ty: "ap", t: "笔往地上一按，身边的敌人掉 {d}；用光书页，每页让自己和附近的队友伤害多 5%，5 秒。", cd: [10, -0.7], d: [90, 30, 0, 0.35], aim: { k: "ring", r: 170 }, act: [2, 0.5, 0.14, 0.3], hold: 0.12, ai: { k: "buff", r: 260 },
      go(E, u, a, off, lv, W) { const n = u.k.page || 0; u.k.page = 0; E.later(u, 0.14, () => { if (n) for (const q of [u, ...E.allies(u, 480)]) { E.buff(q, "pen", SCRIBE_DEF.buffT, { amp: SCRIBE_DEF.per * n }); E.tag(q, `伤害 +${Math.round(SCRIBE_DEF.per * n * 100)}%`, PLUMP); } E.ring(u.x, u.y, 170, { u, dmg: W(), src: 2, type: "ap" }); const x = u.x, y = u.y; E.fx({ t: 0.7, draw: (g, k) => F.blot(g, x, y, 170, k, n ? PLUMP : null) }); }); } },
    { n: "凭记忆重写", ty: "ap", t: "自己和附近的队友，把最近 4 秒掉的血的八成写成护盾（最多最大生命的四成），5 秒。没掉过血就写不出来，真伤、破魔都能破。", cd: [46, -7], d: [0, 0, 0, 0], aim: { k: "ring", r: 520 }, act: ["sup", 0.7, 0.16, 0.5], hold: 0, ai: { k: "buff", r: 420, when: (E, u) => wants(E, u) },
      go(E, u) { const own = u.K === KITS.meimo; let any = false; for (const q of [u, ...E.allies(u, 520)]) { const n = own ? wrote(E, u, q) : Math.min(q.max * SCRIBE_DEF.cap, (q.max - q.hp) * 0.5); if (n < 1) continue; any = true; E.shield(q, n, SCRIBE_DEF.shieldT, null, "page"); if (own && u.k.log) u.k.log.delete(q); E.fx({ t: 0.9, draw: (g, k) => { F.pages(g, q.x, q.y, 6, E.S.time * 3, 40 * out(Math.min(1, k * 3)), 1 - k); F.shock(g, q.x, q.y, 74, k, "#c8d2ff", 6, 30); } }); } if (!any) E.tag(u, "没掉过血", "#d8dcf0"); } }
  ]
});
