/* 长夜乱斗里每个角色怎么打（2026-12-26 改成 3D）。站长要的：每个人的攻击都不一样，照手里的武器来。
   名字和特点跟别的模式一样（characters.js 的大招、被动），只是换成从上往下看的打法。三个键：攻击（三格弹药）、大招（打中人攒满）、妙具（冷却好了就能用）。
   一个角色一段：
     hp 血、spd 跑多快、ammo 几格弹药、reload 几秒回一格、dash 妙具冷却、need 打中几下攒满大招
     reach 打得到多远、range 想站多远打、kite 离敌人至少多远（远程才写）—— 人机照这几个走位
     真伤：打人时带上 pure（不管减伤、不管护盾），再带 noLock 就连塞连斯锁着的血也砍得穿（岩谷）
     aim 瞄准时地上画什么：arc 扇形、line 一条、fan 散开、ring 自己身边一圈、spot 落在一个地方、self 只对自己用；r 多远，a 张多开，w 半宽，R 落点多大
     time(u, n) 第 n 下普攻：t 一共多久，a0 几秒打出去，a1 收手，lock 多久后能接下一下
     fire 打出去的那一刻；go 妙具；again 妙具冷却里再按一次；sup 大招（pw 威力倍数：尘洛复刻别人的是 0.8）；supT 大招的动作 [多久, 打出去, 收手]
     tick 每一帧；hurt 挨打前（改 h.dmg，返回 false = 这一下不算）；deal 打中以后；mul 伤害倍数；down 要倒下时（返回 true = 没倒）
     wantSup 人机什么时候放大招（返回 [角度, 落点偏移]），wantDash 人机什么时候用妙具（in 冲上去 / out 躲开），wantAgain 人机什么时候按第二下，againSay 第二下叫什么
   E 是 brawl.js 给的工具箱（打扇形、打一条线、丢东西、地上留一片、击退、眩晕、减速、灼烧、护盾、特效……），画特效的小函数在 brawl-fx.js。 */
import * as F from "./brawl-fx.js?v=1798839838";
import { WRATH_DEF } from "./yangu.js?v=1798839838";
import { SCRIBE_DEF } from "./meimo.js?v=1798839838";

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, cos = Math.cos, sin = Math.sin, { ink, out } = F;
const HAND = 27; /* 出手的地方离地多高 */

/* 出手的时候手在哪 */
const muzzle = (u, a, d = 24) => ({ x: u.x + cos(a) * d, y: u.y + sin(a) * d });
const swipe = (E, u, a, r, half, dir, thick, c0, c1, t = 0.28, lean = 0.14) => E.fx({ t, draw: (g, k) => F.cut(g, u.x, u.y, HAND + u.z, r, a, half, dir, k, thick, c0, c1, lean) });
/* 潮琳的水潭：敌人踩着走不快、一直掉血，自己人踩着回血 */
const addPool = (E, u, x, y, t = 5) => { const mine = E.S.zones.filter((z) => z.u === u && z.kind === "pool"); if (mine.length >= 3) mine[0].t = Math.min(mine[0].t, 0.3); E.zone({ u, x, y, r: 66, t, kind: "pool", slow: 0.35, dps: 170, heal: 220, draw: (g, z) => F.pool(g, z.x, z.y, z.r, z.age, Math.min(1, (z.T - z.t) * 5, z.t * 2)) }); E.snd(u)?.shoot(null, "pool"); };
const pools = (E, u) => E.S.zones.filter((z) => z.u === u && z.kind === "pool" && z.t > 0.25);

/* ================= 十七个人 ================= */
export const KITS = {};
const kit = (id, o) => { KITS[id] = { id, ammo: 3, reload: 1.3, dash: 6, need: 5, slow: 0.92, reach: 130, range: 95, kite: 0, sound: "swing", supT: [0.6, 0.12, 0.34], go(E, u, a) { E.run(u, a, 175, 0.22); }, ...o }; }; /* go 不写就是往前冲一段 */
const quick = (u, n) => (n === 2 ? { t: 0.4, a0: 0.12, a1: 0.22, lock: 0.32 } : { t: 0.3, a0: 0.07, a1: 0.16, lock: 0.22 });
/* 人机：看得见的目标在 R 以内就放 */
const within = (R) => (E, u, t, d) => (d < R ? [E.ang(u, t)] : null);

/* 乐尼：阔剑。打中两下，下一剑带出一道新月斩 */
kit("lenie", {
  hp: 3800, spd: 240, reload: 1.2, need: 5, dash: 5, reach: 138, range: 98, supT: [0.62, 0.13, 0.32],
  aim: { atk: { k: "arc", r: 138, a: 2 }, sup: { k: "line", r: 760, w: 66 } },
  say: { atk: ["斩", "阔剑挥一大片，第三下从头顶劈下来，最重"], dash: ["闪攻", "往前冲一段；冲的时候能出剑，砍得更远更痛"], sup: ["破魔", "一道巨大的新月斩，墙都挡不住；打中的人 6 秒放不了大招，护盾也没了"], trait: ["破魔斩", "打中两下，下一剑多带一道飞出去的新月斩"] },
  time: quick,
  fire(E, u, a, n, flash) {
    const r = flash ? 156 : 138, hot = u.k.moon > 0; if (n === 2) { E.fx({ t: 0.3, draw: (g, k) => F.chop(g, u.x, u.y, HAND, r * 1.04, a, k, 0.5, "#fffdf0", "#ffb52e") }); E.fx({ t: 0.5, draw: (g, k) => F.cracks(g, u.x + cos(a) * r * 0.8, u.y + sin(a) * r * 0.8, 46, k, 7) }); E.dust(u.x + cos(a) * r * 0.8, u.y + sin(a) * r * 0.8, 4); } swipe(E, u, a, r, 1.08, n === 1 ? -1 : 1, n === 2 ? 0.26 : 0.44, "#fffdf0", "#ffb52e");
    const H = E.arc(u, a, r, 2.05, { dmg: (n === 2 ? 640 : 510) * (flash ? 1.3 : 1), kb: n === 2 ? 330 : 120, heavy: n === 2 });
    if (hot) { u.k.moon = 0; E.snd(u)?.shoot(u.char.id, "wave"); E.shot({ u, ...muzzle(u, a, 40), ang: a, spd: 800, range: 390, w: 42, dmg: 540, pierce: true, kb: 200, draw: (g, s, e) => F.moon(g, s.x, s.y, s.z, s.ang, 44, "#ffffff", "#ffc23c", e) }); }
    else if (H.length) { u.k.hits = (u.k.hits || 0) + 1; if (u.k.hits >= 2) { u.k.hits = 0; u.k.moon = 5; } }
  },
  tick(E, u, dt) { if (u.k.moon > 0) u.k.moon -= dt; },
  aura: (u) => (u.k.moon > 0 ? "#ffd24a" : null),
  sup(E, u, a, v, pw) { E.later(u, 0.13, () => { E.shake(u, 7); E.shot({ u, ...muzzle(u, a, 46), ang: a, spd: 880, range: 760, w: 66, dmg: 1200 * pw, pierce: true, thru: true, smash: 44, kb: 420, heavy: true, eat: true, charge: 0, hit: (t) => { t.sealT = 6; t.shield = 0; t.guardT = 0; E.tag(t, "破魔", "#e2c8ff"); }, draw: (g, s, e) => F.moon(g, s.x, s.y, s.z, s.ang, 78, "#ffffff", "#ffb52e", e) }); }); },
  wantSup: within(520), wantDash: "in"
});

/* 未结：细剑。一次出剑连刺三下，打中就回血 */
kit("weijie", {
  hp: 3400, spd: 238, reload: 1.25, need: 7, dash: 5, reach: 182, range: 142, supT: [0.6, 0.16, 0.4],
  aim: { atk: { k: "line", r: 182, w: 24 }, sup: { k: "self", r: 60 } },
  say: { atk: ["三段刺", "细剑往前连刺三下，又窄又远"], dash: ["闪攻", "往前冲一段；冲的时候能出剑"], sup: ["第二条命", "第一次放：存一条命，倒下时站起来；之后再放：4 秒里打得更痛、跑得更快"], trait: ["永不结束", "刺中就回血，不挨打时回血也更快"] },
  time: () => ({ t: 0.42, a0: 0.07, a1: 0.27, lock: 0.32 }),
  fire(E, u, a, n, flash) {
    const off = [[-0.12, 0.1, 0], [0.12, -0.1, 0], [0.05, -0.05, 0]][n], heal = { n: 0 };
    for (let i = 0; i < 3; i++) E.later(u, i * 0.075, () => { const q = a + off[i], R = flash ? 200 : 182; E.fx({ t: 0.2, draw: (g, k) => F.poke(g, u.x, u.y, HAND + 2 - i * 3, q, 18, R, 12, k, "#ffffff", "#58a8ff") }); const H = E.line(u, q, R, 21, { dmg: 212 * (flash ? 1.25 : 1), kb: i === 2 ? 150 : 40, charge: 0.4 }); if (H.length && !heal.n++) E.heal(u, 230); if (i) E.snd(u)?.swing(false, "weijie"); });
  },
  regen: 1.5, cry: (E, u) => (!u.spare && !u.k.spent ? "第二条命" : "强化"),
  sup(E, u, a, v, pw) {
    if (!u.spare && !u.k.spent) { u.spare = 0.5 * pw; u.k.spent = 1; E.fx({ t: 0.8, draw: (g, k) => { F.beam(g, u.x, u.y, 34, k, "#7fc4ff"); g.hoop(u.x, u.y, 17, 4, ink("#ffffff", 1 - k), 84 + 24 * k, g.over); } }); }
    else { u.rageT = 4; u.rageK = 1.4; E.fx({ t: 0.5, draw: (g, k) => F.shock(g, u.x, u.y, 110, k, "#ffd24a") }); }
  },
  wantSup: (E, u, t, d) => ((!u.spare && !u.k.spent) || d < 240 ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 塞连斯：双手重剑。抡一大圈，抡的时候推不动他 */
kit("selians", {
  hp: 4900, spd: 224, ammo: 2, reload: 1.5, need: 4, slow: 0.8, reach: 164, range: 105, dash: 6, heavy: true, sound: "heavy", supT: [0.95, 0.5, 0.66],
  aim: { atk: { k: "arc", r: 162, a: 3.7 }, sup: { k: "spot", r: 100, R: 185, fix: true } },
  say: { atk: ["抡剑", "重剑抡开一大圈，慢，但是痛"], dash: ["顶肩", "用肩膀撞过去，把人撞开"], sup: ["静默之誓", "2.5 秒推不动、打不死，举剑劈下一道震荡，近处的人眩晕，墙也震碎"], trait: ["无言的护卫", "抡剑的时候推不动、打不断，还少掉三成半的血"] },
  time: () => ({ t: 0.58, a0: 0.19, a1: 0.35, lock: 0.48 }),
  begin(E, u) { u.armorT = Math.max(u.armorT, 0.42); u.k.hold = E.S.time + 0.42; },
  hurt(E, u, h) { if (E.S.time < (u.k.hold || 0)) h.dmg *= 0.65; },
  fire(E, u, a, n) {
    swipe(E, u, a, 164, 1.9, n === 1 ? -1 : 1, 0.54, "#ffffff", "#ff9a4a", 0.36, 0.06); E.fx({ t: 0.5, draw: (g, k) => g.hoop(u.x, u.y, 150, 7 * (1 - k), ink("#fff0d0", 0.6 * (1 - k))) });
    for (let i = -2; i <= 2; i++) E.dust(u.x + cos(a + i * 0.6) * 130, u.y + sin(a + i * 0.6) * 130, 2);
    E.arc(u, a, 162, 3.7, { dmg: 910, kb: 340, heavy: true }); E.shake(u, 4);
  },
  go(E, u, a) { E.run(u, a, 160, 0.24, { inv: false, armor: true, dmg: 340, kb: 460, stun: 0.3, trail: "#ffb46a" }); },
  sup(E, u, a, v, pw) {
    u.lockT = 2.5; u.armorT = Math.max(u.armorT, 2.5); u.rootT = 0.5; E.fx({ t: 0.5, draw: (g, k) => { g.hoop(u.x, u.y, 70 * (1 - k) + 14, 6, ink("#ffd9a0", 0.9 * k)); F.ring(g, u.x, u.y, 34, 0, 90 * k, ink("#ffd24a", 0.5 * k), ink("#ffd24a", 0)); } });
    E.later(u, 0.5, () => { const x = u.x + cos(a) * 100, y = u.y + sin(a) * 100; E.shake(u, 11, 420); E.snd(u)?.land(true); E.smash(x, y, 150); E.ring(x, y, 185, { u, dmg: 1350 * pw, kb: 420, stun: 0.6, heavy: true, charge: 0 }); E.fx({ t: 0.62, draw: (g, k) => { F.shock(g, x, y, 192, k, "#ffd08a", 16, 46); F.shock(g, x, y, 130, Math.min(1, k * 1.3), "#ffffff", 8, 0); F.cracks(g, x, y, 176, k, 11, "#5a4636", "#ffb52e"); } }); E.fx({ t: 0.3, draw: (g, k) => F.chop(g, u.x, u.y, HAND, 150, a, k, 0.5, "#ffffff", "#ffb52e") }); for (let i = 0; i < 10; i++) E.dust(x + cos(i) * 90, y + sin(i) * 90, 2); }, true);
  },
  wantSup: (E, u, t, d) => (d < 210 || u.hp < u.max * 0.25 ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 西蒙：弓。飞得越远越痛，第三箭能穿过去 */
kit("ximeng", {
  hp: 3500, spd: 226, reload: 1.35, need: 5, reach: 620, range: 430, kite: 250, dash: 6, sound: "arrow", spd2: 1080, supT: [0.74, 0.34, 0.46],
  aim: { atk: { k: "line", r: 640, w: 12 }, sup: { k: "line", r: 1100, w: 26, thru: true } },
  say: { atk: ["放箭", "又直又远，飞得越远越痛，第三箭能穿过去"], dash: ["跳步射击", "跳开一段，顺手射最近的人一箭"], sup: ["放不下的一箭", "蓄一下力，射出会拐弯、能打穿墙的重箭，把人远远打飞"], trait: ["记仇", "挨打后 4 秒，箭的伤害多两成"] },
  time: (u, n) => (n === 2 ? { t: 0.52, a0: 0.16, a1: 0.24, lock: 0.44 } : { t: 0.4, a0: 0.1, a1: 0.18, lock: 0.32 }),
  arrow: (big) => (g, s) => { F.put(g, "arrow", s.x, s.y, s.z, s.ang, big ? 1.3 : 1); F.trail(g, s.T, big ? 9 : 5, big ? "#ffe27a" : "#d8ff9a", big ? 0.95 : 0.7); },
  fire(E, u, a, n) { const big = n === 2; E.shot({ u, ...muzzle(u, a, 30), ang: a, spd: 1080, range: 640, r: 8, dmg: big ? 860 : 690, far: 0.6, pierce: big, kb: big ? 220 : 60, tail: 12, draw: this.arrow(big) }); E.fx({ t: 0.16, draw: (g, k) => F.pop(g, u.x + cos(a) * 34, u.y + sin(a) * 34, HAND, k, "#d8ff9a", 0.5) }); },
  mul: (E, u) => (E.S.time - u.hurtAt < 4 ? 1.2 : 1), aura: (u, t) => (t - u.hurtAt < 4 ? "#ff6a5a" : null),
  go(E, u, a) { E.run(u, a, 185, 0.26, { hop: 42 }); const t = E.near(u, 640, true); if (t) E.later(u, 0.1, () => { const q = E.ang(u, t); u.ang = q; E.act(u, 0, [0.32, 0.03, 0.12], q); E.snd(u)?.shoot(null, "arrow"); E.shot({ u, ...muzzle(u, q, 30), ang: q, spd: 1080, range: 640, r: 8, dmg: 450, kb: 120, tail: 12, draw: KITS.ximeng.arrow(false) }); }); },
  sup(E, u, a, v, pw) {
    u.rootT = 0.34; E.fx({ t: 0.34, draw: (g, k) => { g.lane(u.x, u.y, a, 30, 60 + 520 * k, 9 + 10 * k, ink("#d8ff9a", 0.55)); g.puff(u.x + cos(a) * 30, u.y + sin(a) * 30, HAND, 14 + 26 * k, ink("#e8ffb0", 0.8), 0, g.glow); } });
    E.later(u, 0.34, () => { E.snd(u)?.shoot(null, "big"); E.shake(u, 8); E.push(u, a + Math.PI, 560, true); E.shot({ u, ...muzzle(u, a, 40), ang: a, spd: 1000, range: 1100, r: 24, dmg: 1300 * pw, pierce: true, thru: true, smash: 30, home: 1.9, kb: 900, heavy: true, charge: 0, tail: 18, draw: (g, s) => { F.put(g, "bolt", s.x, s.y, s.z, s.ang, 1.1); F.trail(g, s.T, 26, "#b8ff6a", 0.9); F.trail(g, s.T, 9, "#ffffff", 1); g.puff(s.x, s.y, s.z, 40, ink("#d8ff9a", 0.6), 0, g.glow); } }); }, true);
  },
  wantSup: within(760), wantDash: "out"
});

/* 闲材：两把短刀。贴身很快，打中点蜡烛，大招一次烧光 */
kit("xiancai", {
  hp: 3450, spd: 250, ammo: 4, reload: 1.0, need: 8, slow: 1, reach: 118, range: 78, dash: 7, supT: [0.56, 0.12, 0.3],
  aim: { atk: { k: "arc", r: 118, a: 1.8 }, sup: { k: "ring", r: 320 } },
  say: { atk: ["双刀", "左右各一刀，出手最快；打中会点着人"], dash: ["遁地", "钻进地里跑一段，谁也打不到，钻出来再划一刀"], sup: ["焚卷", "把附近的人身上的蜡烛一次烧光，蜡烛越多越痛，自己也多一层护盾；放完马上能再遁地"], trait: ["记录", "每打中一次，在对方身上点一根蜡烛，最多五根"] },
  time: (u) => { const k = u.quickT > 0 ? 0.75 : 1; return { t: 0.32 * k, a0: 0.05 * k, a1: 0.18 * k, lock: 0.2 * k }; },
  fire(E, u, a, n, flash) {
    const m = flash ? 1.25 : 1, hot = { dmg: 235 * m, kb: 60, charge: 0.5, burn: [55, 2.4] }; swipe(E, u, a + 0.25, 118, 0.95, 1, 0.34, "#fff4e2", "#ff7a2e", 0.22, 0.26); const H = E.arc(u, a, 118, 1.8, { ...hot, mark: 1 });
    E.later(u, 0.08, () => { swipe(E, u, a - 0.25, 108, 0.95, -1, 0.34, "#fff4e2", "#ffb03a", 0.22, 0.26); E.arc(u, a, 118, 1.8, { ...hot, mark: H.length ? 0 : 1 }); E.snd(u)?.swing(false, "xiancai"); });
  },
  go(E, u, a) { E.dive(u, a, 0.8, () => { E.fx({ t: 0.4, draw: (g, k) => { F.shock(g, u.x, u.y, 100, k, "#ff9a3c", 11, 34); F.cracks(g, u.x, u.y, 70, k, 8); } }); swipe(E, u, a, 100, 3, 1, 0.3, "#fff4e2", "#ff7a2e", 0.3, 0.1); for (let i = 0; i < 7; i++) E.dust(u.x + cos(i) * 24, u.y + sin(i) * 14, 2, "#9a7048"); E.ring(u.x, u.y, 100, { u, dmg: 380, kb: 200, mark: 1, burn: [70, 2.4] }); }); },
  sup(E, u, a, v, pw) {
    let n = 0; E.shake(u, 7); E.fx({ t: 0.6, draw: (g, k) => { F.shock(g, u.x, u.y, 320, k, "#ff7a2e", 18, 44); F.shock(g, u.x, u.y, 210, Math.min(1, k * 1.2), "#ffd24a", 9, 20); } });
    for (const t of E.foes(u)) { if (t.minion) continue; const m = Math.max(t.marks, u.K === KITS.xiancai ? 0 : 2); /* 尘洛学去的：没点过也当有两根 */ if (!m || E.dist(u, t) > 320) continue; n = Math.max(n, m); t.marks = 0; E.fx({ t: 0.75, draw: (g, k) => { for (let i = 0; i < 2 + m; i++) { const q = i * 2.4; F.flame(g, t.x + cos(q) * 20, t.y + sin(q) * 14, 4, (26 + 7 * m) * (1 - k * 0.6), E.S.time + i, 1 - k); } } }); E.hit(t, (160 + 205 * m) * pw, u, { ang: E.ang(u, t), kb: 160, heavy: true, charge: 0, burn: [90, 3], stun: m >= 5 ? 0.8 : 0 }); }
    if (n) E.shield(u, u.max * 0.05 * n, 5); u.dashCd = 0; u.quickT = 3;
  },
  wantSup: (E, u, t, d) => (d < 290 && t.marks >= 3 ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 岩心：石头剑当锤子砸。地上一路冒出石头 */
kit("yanxin", {
  hp: 5000, spd: 206, ammo: 2, reload: 1.6, need: 4, slow: 0.62, reach: 252, range: 170, dash: 6, heavy: true, sound: "heavy", supT: [0.6, 0.14, 0.3],
  aim: { atk: { k: "line", r: 266, w: 44 }, sup: { k: "ring", r: 210 } },
  say: { atk: ["砸地", "石头从脚下一路冒到前面，慢，但是宽"], dash: ["沉步", "往前重重踏一步，途中只掉一半血，落脚震开身边的人"], sup: ["恒定", "2 秒里谁也碰不到他，自己也不能动；结束时石头炸开，墙也碎"], trait: ["不动如岩", "打人、挨打都会变硬，最多少掉两成五的血"] },
  time: () => ({ t: 0.66, a0: 0.24, a1: 0.42, lock: 0.56 }),
  fire(E, u, a) {
    const once = new Set(), sx = u.x, sy = u.y; E.shake(u, 5); E.snd(u)?.land(true); E.fx({ t: 0.5, draw: (g, k) => F.cracks(g, sx + cos(a) * 44, sy + sin(a) * 44, 52, k, 7) });
    [62, 116, 170, 224].forEach((d, i) => E.later(null, i * 0.065, () => { const x = sx + cos(a) * d, y = sy + sin(a) * d; if (E.wall(x, y) === true) return; E.fx({ t: 0.8, draw: (g, k) => F.spike(g, x, y, 0.86 + i * 0.07, k, i + Math.round(x)) }); E.dust(x, y, 4, "#c8b08a"); E.ring(x, y, 46, { u, dmg: 790, kb: 210, ang: a, once, heavy: true, stun: 0.16 }); }));
  },
  go(E, u, a) { E.run(u, a, 135, 0.28, { inv: false, armor: true, soft: 0.5, hop: 26, trail: "#c8b08a", end: () => { E.shake(u, 5); E.fx({ t: 0.5, draw: (g, k) => { F.shock(g, u.x, u.y, 108, k, "#e8cf9a", 12, 24); F.cracks(g, u.x, u.y, 84, k, 8); } }); E.ring(u.x, u.y, 104, { u, dmg: 300, kb: 380 }); E.snd(u)?.land(false); E.dust(u.x, u.y, 8, "#c8b08a"); } }); },
  tick(E, u, dt) { u.k.idle = (u.k.idle || 0) + dt; if (u.k.idle > 3) u.k.stone = Math.max(0, (u.k.stone || 0) - 22 * dt); },
  hurt(E, u, h) { h.dmg *= 1 - 0.25 * (u.k.stone || 0) / 100; u.k.stone = Math.min(100, (u.k.stone || 0) + 14); u.k.idle = 0; },
  deal(E, u) { u.k.stone = Math.min(100, (u.k.stone || 0) + 22); u.k.idle = 0; }, bar: (u) => [(u.k.stone || 0) / 100, "#d8b06a"],
  sup(E, u, a, v, pw) {
    u.rockT = 2; E.later(u, 2, () => { E.shake(u, 10, 420); E.shield(u, u.max * 0.12, 5); E.snd(u)?.land(true); E.smash(u.x, u.y, 170); E.ring(u.x, u.y, 210, { u, dmg: 860 * pw, kb: 560, heavy: true, charge: 0 }); E.fx({ t: 0.6, draw: (g, k) => { F.shock(g, u.x, u.y, 215, k, "#ffd98a", 18, 44); F.cracks(g, u.x, u.y, 190, k, 12); } }); for (let i = 0; i < 9; i++) { const q = i * TAU / 9, x = u.x + cos(q) * 124, y = u.y + sin(q) * 124; if (E.wall(x, y) !== true) E.fx({ t: 0.75, draw: (g, k) => F.spike(g, x, y, 0.8, k, i) }); } E.burst(u.x, u.y, "#a98d66", 22, 320, 34); }, true);
  },
  wantSup: (E, u, t, d) => (d < 180 || u.hp < u.max * 0.3 ? [0] : null), wantDash: "in"
});

/* 潮琳：玉头杖。水弹打到人会溅开，第三发留下水潭 */
kit("chaolin", {
  hp: 3300, spd: 228, reload: 1.3, need: 5, reach: 455, range: 330, kite: 210, dash: 6, sound: "water", spd2: 700, supT: [0.66, 0.18, 0.4],
  aim: { atk: { k: "line", r: 470, w: 16 }, sup: { k: "line", r: 640, w: 95 } },
  say: { atk: ["水弹", "打到人会溅开；第三发落地留下水潭，敌人踩着走不快，自己人踩着回血"], dash: ["借流", "往前滑一段；附近有自己的水潭，就直接穿过去并回一点血"], sup: ["开渠", "推出一道大浪，把敌人一路冲走，路过的队友回血，尽头留下水潭"], trait: ["归潮", "一条命一次：倒下时场上有自己的水潭，就从水潭里站起来"] },
  time: () => ({ t: 0.36, a0: 0.1, a1: 0.23, lock: 0.3 }),
  fire(E, u, a, n) { const big = n === 2; E.shot({ u, ...muzzle(u, a, 30), ang: a, spd: 700, range: 470, r: big ? 14 : 11, dmg: big ? 680 : 550, kb: 90, splash: [66, 0.5], tail: 8, end: (x, y) => { E.fx({ t: 0.4, draw: (g, k) => { F.shock(g, x, y, 62, k, "#7fe4ff", 9, 22); if (k < 0.5) g.bubble(x, y, 20, 34 * out(k * 2), ink("#c8f6ff", 1 - k * 2)); } }); E.burst(x, y, "#a8f0ff", 9, 190, 20); if (big) addPool(E, u, x, y); }, draw: (g, s) => { F.put(g, big ? "drop2" : "drop", s.x, s.y, s.z, s.ang, 1 + 0.06 * sin(s.d * 0.09)); F.trail(g, s.T, big ? 13 : 9, "#8fe8ff", 0.8, g.over); } }); },
  go(E, u, a) {
    let best = null, bs = 0.15; for (const z of pools(E, u)) { const d = E.dist(u, z); if (d < 70 || d > 560) continue; const s = cos(E.ang(u, z) - a); if (s > bs) { bs = s; best = z; } }
    if (best) { E.blink(u, best.x, best.y, "water"); E.heal(u, u.max * 0.1); best.t = Math.min(best.t, 0.4); } else E.run(u, a, 175, 0.22, { trail: "#7fe4ff" });
  },
  down(E, u) { if (u.k.back) return false; const z = pools(E, u).sort((p, q) => E.dist(u, q) - E.dist(u, p))[0]; if (!z) return false; u.k.back = 1; E.blink(u, z.x, z.y, "water"); u.hp = Math.round(u.max * 0.25); u.inv = 0.9; E.tag(u, "归潮", "#7fe5cf", true); E.fx({ t: 0.7, draw: (g, k) => F.beam(g, u.x, u.y, 34, k, "#7fe4ff") }); return true; },
  sup(E, u, a, v, pw) {
    E.later(u, 0.14, () => { E.shake(u, 6); const wet = new Set([u]); E.shot({ u, ...muzzle(u, a, 40), z: 0, ang: a, spd: 640, range: 640, w: 92, dmg: 980 * pw, pierce: true, carry: 0.92, charge: 0, end: (x, y) => { addPool(E, u, x, y, 5.5); E.burst(x, y, "#c8f6ff", 24, 260, 26); }, step: (s) => { for (const m of E.allies(u, 1e9)) if (!wet.has(m) && E.dist(m, s) < 110) { wet.add(m); E.heal(m, 1100 * pw); } }, draw(g, s, e) { F.put(g, "wave", s.x, s.y, 0, s.ang, 1, {}, 0.3 + 0.7 * Math.min(e, Math.min(1, s.d / 90))); g.disc(s.x, s.y, 104, ink("#5fd0f4", 0.35 * e), 0.3); for (let i = 0; i < 7; i++) { const q = (i - 3) * 27, X = s.x - cos(s.ang) * (46 + 12 * sin(i * 3)) - sin(s.ang) * q, Y = s.y - sin(s.ang) * (46 + 12 * sin(i * 3)) + cos(s.ang) * q; F.strip(g, X, Y, 40, 6, s.ang, ink("#e8fbff", 0.6 * e)); } } }); });
  },
  wantSup: within(460), wantDash: "out"
});

/* 藤希：藤杖当鞭子。鞭梢最痛，跑得越久越快 */
kit("tengxi", {
  hp: 3600, spd: 228, reload: 1.2, need: 6, slow: 1, reach: 215, range: 165, dash: 5, supT: [0.6, 0.18, 0.4],
  aim: { atk: { k: "arc", r: 220, a: 0.8 }, sup: { k: "self", r: 70 } },
  say: { atk: ["藤鞭", "抽得很远，鞭梢最痛；第三下转一圈，前后都打得到"], dash: ["追云", "踩着风往前冲，把撞到的人一路顶走，撞上墙会晕"], sup: ["乘风", "5 秒里风势一直是满的，追云马上能用、一秒就好"], trait: ["延续", "跑起来就攒风势，越满跑得越快、打得越痛；挨打会掉"] },
  time: (u, n) => (n === 2 ? { t: 0.46, a0: 0.1, a1: 0.32, lock: 0.38 } : { t: 0.34, a0: 0.1, a1: 0.18, lock: 0.26 }),
  fire(E, u, a, n) {
    if (n === 2) { E.fx({ t: 0.46, draw: (g, k) => { F.leaves(g, u.x, u.y, 152, k, 18); F.cut(g, u.x, u.y, 22, 152, a + k * 5, 2.6, 1, k * 0.9, 0.26, "#f4ffe2", "#7fd84a", 0); } }); E.ring(u.x, u.y, 152, { u, dmg: 480, kb: 260 }); return; }
    E.fx({ t: 0.34, draw: (g, k) => F.whip(g, u.x, u.y, HAND + 6 + u.z, a, 224, k, n ? -1 : 1) });
    E.later(u, 0.03, () => E.arc(u, a, 220, 0.8, { dmg: 420, kb: 90, tip: 135 }));
  },
  tick(E, u, dt) { const run = Math.hypot(u.vx, u.vy) > 90 || !!u.run; u.k.wind = u.rideT > 0 ? 100 : clamp((u.k.wind || 0) + (run ? 30 : -30) * dt, 0, 100); if (u.rideT > 0 && run && (u.k.tr = (u.k.tr || 0) - dt) <= 0) { u.k.tr = 0.13; E.zone({ u, x: u.x, y: u.y, r: 34, t: 1.6, kind: "wind", slow: 0.3, dps: 0, draw(g, z) { const e = Math.min(1, z.t); F.leaf(g, [z.x + 10 * sin(z.age * 5), z.y, 8 + 12 * z.age], z.age * 6 + z.x, 13, "#a8f07a", e); g.hoop(z.x, z.y, 14 + 12 * z.age, 3.5, ink("#c8ff9a", 0.4 * e)); } }); } },
  hurt(E, u) { if (!(u.rideT > 0)) u.k.wind = Math.max(0, (u.k.wind || 0) - 24); },
  mul: (E, u) => 1 + 0.25 * (u.k.wind || 0) / 100, fast: (u) => 1 + 0.3 * (u.k.wind || 0) / 100, bar: (u) => [(u.k.wind || 0) / 100, "#9af06a"],
  go(E, u, a) { E.run(u, a, 275, 0.29, { dmg: 300, carry: true, wall: 0.7, trail: "#9af06a" }); },
  sup(E, u) { u.rideT = 5; u.dashCd = 0; E.fx({ t: 0.7, draw: (g, k) => { F.leaves(g, u.x, u.y, 112, k, 22, 11); F.shock(g, u.x, u.y, 112, k, "#a8f07a", 10, 40); } }); },
  wantSup: within(420), wantDash: "in"
});

/* 尘洛：短杖当笔，画图放出去。三角、菱形、八角星，一次比一次多 */
kit("chenluo", {
  hp: 3800, spd: 230, reload: 1.3, need: 7, reach: 330, range: 215, kite: 120, dash: 6, sound: "dust", spd2: 860, supT: [0.62, 0.2, 0.42],
  aim: { atk: { k: "fan", r: 345, a: 0.34 }, sup: { k: "self", r: 60 } },
  say: { atk: ["画图", "三角飞出三片，菱形飞出四片，八角星往四面八方飞八片"], dash: ["拆解", "从人身边闪过去，偷走他三成伤害 4 秒"], sup: ["复刻", "学最近那个敌人的大招，马上放出来，八成威力"], trait: ["看透", "每 8 秒自动躲开一下；血少的时候怕死，跑得更快"] },
  time: () => ({ t: 0.38, a0: 0.11, a1: 0.2, lock: 0.32 }),
  fire(E, u, a, n) {
    const c = [3, 4, 8][n]; E.fx({ t: 0.46, draw: (g, k) => (n === 2 ? F.sign(g, u.x, u.y, 8, 56, 8, k, a + k) : F.sign(g, u.x + cos(a) * 40, u.y + sin(a) * 40, HAND + 6, 23, c, k, Math.PI / 2 + k * 0.6, a)) }); E.snd(u)?.shoot("chenluo", "blade");
    const S = n === 0 ? [[-0.13, 0], [0, 0], [0.13, 0]] : n === 1 ? [[0, 0], [0, -16], [0, 16], [0, 30]] : Array.from({ length: 8 }, (_, i) => [i * TAU / 8, 0]);
    S.forEach(([da, off], i) => { const q = a + da, m = muzzle(u, q, n === 2 ? 30 : 36); if (n === 1) { const o = i < 3 ? off : 0, f = i === 3 ? 30 : i ? 0 : 16; m.x += -sin(a) * o + cos(a) * f; m.y += cos(a) * o + sin(a) * f; } E.shot({ u, ...m, ang: q, spd: 860, range: n === 2 ? 245 : 340, r: 10, dmg: n === 2 ? 400 : n ? 232 : 295, kb: 60, charge: n === 2 ? 0.7 : 0.45, tail: 7, draw: (g, s) => { F.spin(g, "shard" + (n === 2 ? 4 : c), s.x, s.y, s.z, s.d * 0.05 + i, 0.9 + 0.4 * sin(s.d * 0.02), 0.86); F.trail(g, s.T, 6, "#ffd24a", 0.7); } }); });
  },
  tick(E, u, dt) { if (u.k.sight > 0) u.k.sight -= dt; if (u.stealT > 0) u.stealT -= dt; },
  hurt(E, u, h) { if (h.dot || u.k.sight > 0 || h.dmg < 120) return; u.k.sight = 8; E.tag(u, "看透", "#ffe07a"); E.fx({ t: 0.45, draw: (g, k) => F.sign(g, u.x, u.y, 34, 38, 8, k * 0.8, k, u.ang) }); return false; },
  mul: (E, u) => (u.stealT > 0 ? 1.3 : 1) * (u.hp < u.max * 0.3 ? 0.9 : 1), fast: (u) => (u.hp < u.max * 0.3 ? 1.2 : 1),
  aura: (u) => (u.stealT > 0 ? "#ffd24a" : null),
  go(E, u, a) { E.run(u, a, 185, 0.21, { dmg: 190, trail: "#ffd24a", pass: (t) => { t.weakT = 4; u.stealT = 4; E.tag(t, "被拆解", "#ffd98a"); } }); },
  model: (E, u) => E.near(u, 900, false, (q) => !q.minion && q.char.id !== "chenluo"), /* 学谁 */
  cry: (E, u) => `复刻 · ${(KITS.chenluo.model(E, u) || { name0: "乐尼" }).name0}`,
  sup(E, u, a, v, pw) {
    const t = this.model(E, u), id = t ? t.char.id : "lenie", K = KITS[id]; E.fx({ t: 0.6, draw: (g, k) => { F.sign(g, u.x, u.y, 6, 62, 8, k, k * 2); F.sign(g, u.x, u.y, 60, 30, 8, k, -k * 3); } });
    const q = v && v.length ? Math.atan2(v[1], v[0]) : a; if (t) E.snd(u)?.copy(null); K.sup(E, u, q, v || [cos(q) * 260, sin(q) * 260], pw * 0.8);
  },
  wantSup: within(330), wantDash: "in"
});

/* 凯里：王剑平着划，打中两下叫来一个分灵手下 */
kit("kairi", {
  hp: 4600, spd: 228, reload: 1.3, need: 7, reach: 144, range: 105, dash: 6, supT: [0.7, 0.18, 0.5],
  aim: { atk: { k: "arc", r: 144, a: 2.3 }, sup: { k: "self", r: 70 } },
  say: { atk: ["王剑", "手腕一翻，平着划出两道长弧"], dash: ["号令", "往前冲，手下全部闪到身边一起砍"], sup: ["称王", "叫满三个手下，6 秒里打不倒，伤害翻倍"], trait: ["聚人", "打中两下，来一个分灵手下帮忙，最多三个。血太少的时候，有一个会倒戈"] },
  time: (u, n) => (n === 2 ? { t: 0.44, a0: 0.12, a1: 0.24, lock: 0.34 } : { t: 0.32, a0: 0.08, a1: 0.18, lock: 0.25 }),
  fire(E, u, a, n) {
    const d = n === 1 ? -1 : 1; swipe(E, u, a, 146, 1.18, d, 0.17, "#ffffff", "#8fe07a", 0.32, 0.02); swipe(E, u, a, 116, 1.05, d, 0.15, "#fff6cf", "#ffc93c", 0.36, 0.02);
    const H = E.arc(u, a, 144, 2.3, { dmg: n === 2 ? 560 : 475, kb: n === 2 ? 240 : 80 }); if (H.length) { u.k.heart = (u.k.heart || 0) + 1; if (u.k.heart >= 2) { u.k.heart = 0; E.summon(u); } }
  },
  hurt(E, u, h) { if (!u.k.turned && u.hp - h.dmg < u.max * 0.25) { u.k.turned = 1; const L = E.S.minions.filter((m) => m.owner === u && !m.ko && !m.traitor); if (L.length && !(u.kingT > 0)) { const m = L.sort((p, q) => E.dist(q, u) - E.dist(p, u))[0]; m.traitor = true; E.text(m.x, m.y, 60, "倒戈", "#ff8a8a"); } } },
  go(E, u, a) { E.run(u, a, 165, 0.2, { trail: "#ffd24a" }); E.act(u, "cmd", [0.36, 0.08, 0.14], a); E.snd(u)?.command(); const t = E.near(u, 420); E.S.minions.forEach((m, i) => { if (m.owner !== u || m.ko || m.traitor) return; const c = t || { x: u.x + cos(a) * 130, y: u.y + sin(a) * 130 }, q = a + (i - 1) * 1.6; m.x = c.x - cos(q) * 46; m.y = c.y - sin(q) * 46; m.swing = -1; m.cd = 0; m.rush = 1; E.burst(m.x, m.y, "#bfe8c8", 7, 130, 24); }); },
  sup(E, u) { u.kingT = 6; for (let i = 0; i < 3; i++) E.later(u, i * 0.12, () => E.summon(u), true); E.fx({ t: 0.9, draw: (g, k) => { F.shock(g, u.x, u.y, 134, k, "#ffc93c", 14, 50); F.put(g, "crown", u.x, u.y, 84 + 26 * out(k), k * 5, 1.25 * (1 - k * k * 0.8)); } }); },
  wantSup: within(320), wantDash: "in"
});

/* 高尔德：长盾短矛。正面挨打少掉血，第三下拿盾撞 */
kit("gaoerde", {
  hp: 4400, spd: 222, reload: 1.35, need: 5, slow: 0.82, reach: 188, range: 135, dash: 6, supT: [0.5, 0.12, 0.3],
  aim: { atk: { k: "line", r: 192, w: 28 }, sup: { k: "arc", r: 120, a: 2.4 } },
  say: { atk: ["短矛", "平着捅两下，第三下往前一步，拿长盾把人撞开"], dash: ["顶盾", "顶着盾往前冲，挡住飞来的东西，把人顶走"], sup: ["护到最后", "立起一面盾墙 3.5 秒，正面什么都打不进来；结束时往前冲撞，墙也撞碎"], trait: ["金宫幸存者", "拿盾的那一面少掉三成血；挨得越多越硬"] },
  time: (u, n) => (n === 2 ? { t: 0.48, a0: 0.12, a1: 0.26, lock: 0.42 } : { t: 0.38, a0: 0.1, a1: 0.2, lock: 0.29 }),
  begin(E, u) { if (u.act.n === 2) E.push(u, u.act.ang, 640, true); },
  fire(E, u, a, n) {
    if (n === 2) { E.fx({ t: 0.34, draw: (g, k) => { const d = 36 * out(k); F.rampart(g, u.x + cos(a) * d, u.y + sin(a) * d, a, 0, 1 - k); } }); E.arc(u, a, 112, 2, { dmg: 450, kb: 560, stun: 0.3, heavy: true }); E.snd(u)?.block(); return; }
    E.fx({ t: 0.24, draw: (g, k) => { F.poke(g, u.x, u.y, HAND - n * 4, a, 26, 194, 14, k, "#ffffff", "#ffb52e"); if (k > 0.25) F.pop(g, u.x + cos(a) * 188, u.y + sin(a) * 188, HAND, (k - 0.25) / 0.75, "#ffd98a", 0.5); } });
    E.line(u, a, 192, 26, { dmg: 510, kb: 150 });
  },
  hurt(E, u, h) { const front = h.ang != null && Math.abs(E.diff(h.ang + Math.PI, u.ang)) < 1.15; if (front && !h.dot && !(u.act && !u.act.idle)) { h.dmg *= 0.7; h.clang = true; } h.dmg *= 1 - 0.04 * (u.k.hard || 0); if (!h.dot) { u.k.hard = Math.min(5, (u.k.hard || 0) + 1); u.k.hardT = 3; } },
  tick(E, u, dt) { if ((u.k.hardT = (u.k.hardT || 0) - dt) <= 0) u.k.hard = 0; }, bar: (u) => [(u.k.hard || 0) / 5, "#ffd98a"],
  go(E, u, a) { E.run(u, a, 200, 0.28, { inv: false, armor: true, guard: true, dmg: 260, carry: true, wall: 0.5, hold: "guard", trail: "#ffd98a" }); },
  sup(E, u, a, v, pw) {
    u.guardT = 3.5; u.guardA = a; E.later(u, 3.5, () => { u.guardT = 0; const q = u.guardA; E.snd(u)?.shoot(null, "big"); E.run(u, q, 420, 0.44, { inv: false, armor: true, guard: true, dmg: 940 * pw, carry: true, wall: 1, heavy: true, smash: 34, hold: "guard", trail: "#ffb52e" }); }, true);
  },
  wantSup: (E, u, t, d) => (d < 340 ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 普利斯：缝衣针带着红线。扎出去再抽回来，一来一回两下 */
kit("pulis", {
  hp: 4000, spd: 234, reload: 1.25, need: 6, slow: 1, reach: 312, range: 205, dash: 6, spd2: 900, supT: [0.7, 0.16, 0.5],
  aim: { atk: { k: "line", r: 324, w: 18 }, sup: { k: "ring", r: 165 } },
  say: { atk: ["飞针", "针带着红线扎出去，再抽回来，一来一回能打两下，被线缠到的人跑不快"], dash: ["缝补", "往前闪一段，把身上的补丁缝上，一块补丁回一点血"], sup: ["百衲衣", "披上打满补丁的衣服：一大层护盾，身边的队友也分到一层，敌人被线缠住；撑过 5 秒，剩下的盾一半变成血"], trait: ["替人说话", "打中两下缝一块补丁，每块少掉 4% 的血，最多五块"] },
  time: () => ({ t: 0.46, a0: 0.09, a1: 0.24, lock: 0.32 }),
  fire(E, u, a) {
    u.k.needle = E.shot({ u, ...muzzle(u, a, 34), ang: a, spd: 920, range: 322, r: 12, dmg: 365, back: 0.95, pierce: true, kb: 40, charge: 0.6, slow: [0.28, 1], hit: (t) => { u.k.sew = (u.k.sew || 0) + 1; if (u.k.sew >= 2) { u.k.sew = 0; u.k.patch = Math.min(5, (u.k.patch || 0) + 1); } E.fx({ t: 0.6, draw: (g, k) => { for (let i = -1; i <= 1; i++) { const x = t.x + i * 11, z = 36 + i * 3; for (const s of [-1, 1]) g.ribbon([[x - 5, t.y + 12, z - 5 * s, 2, 1], [x + 5, t.y + 12, z + 5 * s, 2, 1]], ink("#ff3b2f", 1 - k), g.over); } } }); },
      draw(g, s) { const h = u.hand || [u.x, u.y, HAND]; F.thread(g, s.x, s.y, s.z, h[0], h[1], h[2], s.home2 ? 6 : 24 * (1 - s.d / 420) + 6); F.put(g, "needle", s.x, s.y, s.z, s.home2 ? s.ang + Math.PI : s.ang, 1.15); } });
  },
  hurt(E, u, h) { h.dmg *= 1 - 0.04 * (u.k.patch || 0); }, bar: (u) => [(u.k.patch || 0) / 5, "#ffb0a0"],
  go(E, u, a) { E.run(u, a, 175, 0.2, { trail: "#ff8a7a" }); const n = u.k.patch || 0; if (n && u.hp < u.max * 0.92) { u.k.patch = 0; E.heal(u, u.max * 0.06 * n); E.fx({ t: 0.6, draw: (g, k) => F.robe(g, u.x, u.y, k) }); } },
  sup(E, u, a, v, pw) {
    E.shield(u, u.max * 0.34 * pw, 5, (left) => { if (left > 0) E.heal(u, left * 0.5); }, "robe"); for (const m of E.allies(u, 260)) E.shield(m, u.max * 0.18 * pw, 5, null, "robe"); E.ring(u.x, u.y, 165, { u, dmg: 350 * pw, kb: 60, slow: [0.45, 2], charge: 0 });
    E.fx({ t: 0.7, draw: (g, k) => { F.robe(g, u.x, u.y, k); for (const q of [0.55, 1]) g.dash(u.x, u.y, 165 * q * out(k), 6 * (1 - k * 0.5), 18, ink("#ff3b2f", 1 - k)); F.shock(g, u.x, u.y, 165, k, "#ff8a7a", 6, 18); } });
  },
  wantSup: (E, u, t, d) => (d < 170 || (d < 420 && u.hp < u.max * 0.6) ? [0] : null), wantDash: "out"
});

/* 喜灵：弯头拐杖。光球会弹墙、弹人；拐杖留在原地自己丢球 */
kit("xiling", {
  hp: 3150, spd: 228, reload: 1.35, need: 7, reach: 560, range: 380, kite: 220, dash: 8, sound: "orb", spd2: 660, supT: [0.62, 0.1, 0.36],
  aim: { atk: { k: "line", r: 640, w: 15 }, sup: { k: "spot", r: 460, R: 165 } },
  say: { atk: ["光球", "碰到墙会弹，打中一个人再弹到旁边的人身上"], dash: ["留杖", "闪开一段，拐杖留在原地自己丢光球；再按一次，跟拐杖换位置"], sup: ["哄堂大笑", "闪到选的地方，周围的敌人全都笑得停下来，队友笑一笑回点血"], trait: ["百衲衣", "每 9 秒一次：挨打的那一下不掉血，被衣服裹着闪开"] },
  time: () => ({ t: 0.36, a0: 0.1, a1: 0.18, lock: 0.31 }),
  orb(E, x, y, a, u, q = {}) { E.shot({ u, x, y, ang: a, spd: 660, range: 680, r: 13, dmg: 550, bounce: 3, hop: 0.55, kb: 60, tail: 9, draw: (g, s) => { F.spin(g, q.small ? "orb2" : "orb", s.x, s.y, s.z, 0.5 * sin(s.d * 0.01), s.d * 0.016, 1); F.trail(g, s.T, q.small ? 8 : 12, "#ffd24a", 0.75); g.puff(s.x, s.y, s.z, q.small ? 20 : 28, ink("#ffd24a", 0.45), 0, g.glow); }, ...q }); },
  fire(E, u, a) { const m = muzzle(u, a, 30); this.orb(E, m.x, m.y, a, u); },
  tick(E, u, dt) {
    if (u.k.robe > 0) u.k.robe -= dt; const c = u.cane; if (!c) return; c.t -= dt; c.age += dt; if (c.t <= 0) { u.cane = null; return; }
    if ((c.gap -= dt) <= 0) { const t = E.near(c, 520, true, (q) => q.team !== u.team, u); if (t) { c.gap = 1.1; c.ang = E.ang(c, t); E.snd(u)?.shoot(null, "orb2"); this.orb(E, c.x + cos(c.ang) * 10, c.y + sin(c.ang) * 10, c.ang, u, { dmg: 240, small: true, range: 520, r: 10, charge: 0.4 }); } }
  },
  hurt(E, u, h) { if (h.dot || u.k.robe > 0 || h.dmg < 120) return; u.k.robe = 9; const a = Math.hypot(u.vx, u.vy) > 60 ? Math.atan2(u.vy, u.vx) : h.ang != null ? h.ang : u.ang + Math.PI; E.blink(u, u.x + cos(a) * 170, u.y + sin(a) * 170, "robe"); u.inv = 0.25; return false; },
  aura: (u) => (u.k.robe > 0 ? null : "#ffc93c"),
  leave(E, u) { if (u.K !== KITS.xiling) return; /* 尘洛学去的：没有拐杖 */ u.cane = { x: u.x, y: u.y, t: 5, T: 5, gap: 0.45, ang: u.ang, age: 0 }; },
  go(E, u, a) { this.leave(E, u); E.blink(u, u.x + cos(a) * 200, u.y + sin(a) * 200, "joy"); u.inv = 0.2; },
  again(E, u) { const c = u.cane; if (!c || c.age < 0.3 || c.used) return false; const x = u.x, y = u.y; E.blink(u, c.x, c.y, "swap"); c.x = x; c.y = y; c.used = true; c.gap = 0.5; u.inv = 0.2; return true; },
  sup(E, u, a, v, pw) {
    const l = Math.hypot(v[0], v[1]) || 1, d = Math.min(460, l); KITS.xiling.leave(E, u); E.blink(u, u.x + v[0] / l * d, u.y + v[1] / l * d, "joy"); u.inv = 0.35; const x = u.x, y = u.y; E.snd(u)?.joy("laugh"); E.shake(u, 5);
    E.ring(x, y, 165, { u, dmg: 450 * pw, stun: 1.25, laugh: true, charge: 0 }); for (const m of E.allies(u, 220)) E.heal(m, 900 * pw); E.fx({ t: 0.8, laugh: [x, y, 170], draw: (g, k) => { F.shock(g, x, y, 170, k, "#ffd24a", 15, 40); for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + k * 2, r = 150 * out(k); F.spin(g, "orb2", x + cos(q) * r, y + sin(q) * r, 26 + 30 * sin(k * Math.PI), q, 0, 1 - k * 0.7); } } });
  },
  wantSup: (E, u, t, d) => { if (d > 500) return null; return [E.ang(u, t), [t.x + t.vx * 0.1 - u.x, t.y + t.vy * 0.1 - u.y]]; }, wantDash: "out"
});

/* 霍纳：军刀。打中就在刻木上刻一道，越刻越强；旗插在哪儿，哪儿就是他的地盘 */
const SABER = ["#fff6ea", "#c9d6e6"], CARVE = ["#fff0d8", "#ff6a48"], SPEAK = ["#fffbe8", "#ffc94a"];
const atFlag = (E, u) => !!u.k.flag && u.k.flag.t > 0 && E.dist(u, u.k.flag) < u.k.flag.r; /* 站在自己的旗子圈里 */
const carve = (E, u) => { if (u.K !== KITS.huona || (u.k.n || 0) >= 5) return; u.k.h = (u.k.h || 0) + 1; if (u.k.h >= (atFlag(E, u) ? 1 : 2)) { u.k.h = 0; u.k.n = (u.k.n || 0) + 1; if (u.k.n === 5) E.tag(u, "刻满了", "#ffd98a"); } };
const speaking = (u) => u.k.sayT > 0;
kit("huona", {
  hp: 4400, spd: 236, reload: 1.15, need: 6, dash: 8, reach: 146, range: 102, supT: [0.72, 0.16, 0.44],
  aim: { atk: { k: "arc", r: 142, a: 1.75 }, sup: { k: "ring", r: 185 } },
  say: { atk: ["军刀", "斜劈一刀，平抹一刀，第三下弓步直刺，又远又痛"], dash: ["插旗", "往前一步，把背上的旗插到地上，自己多三成血的护盾，6 秒里周围一圈是他的地盘；再按一次把旗拔回来，把身边的人扫开，不掉血"], sup: ["站出来", "往前一步，把身边的人全震开，刻痕直接刻满，5 秒里挨打也不掉；时间一到全部清空"], trait: ["刻木", "打中两下刻一道，最多五道，每道多打 5%、跑快 2%；挨打掉一道。站在旗子圈里不掉，打中一下就刻一道"] },
  time: quick, againSay: "拔旗",
  fire(E, u, a, n, flash) {
    const c = speaking(u) ? SPEAK : (u.k.n || 0) >= 5 ? CARVE : SABER, r = 142; let H;
    if (n === 2) { E.fx({ t: 0.24, draw: (g, k) => { F.poke(g, u.x, u.y, HAND, a, 24, 196, 13, k, c[0], c[1]); if (k > 0.25) F.pop(g, u.x + cos(a) * 188, u.y + sin(a) * 188, HAND, (k - 0.25) / 0.75, c[1], 0.45); } }); E.push(u, a, 260, true); H = E.line(u, a, 194, 25, { dmg: 650 * (flash ? 1.2 : 1), kb: 230, heavy: true }); }
    else { swipe(E, u, a, r, 0.95, n === 1 ? -1 : 1, 0.26, c[0], c[1], 0.26, n ? 0.02 : 0.3); H = E.arc(u, a, r, 1.8, { dmg: 500 * (flash ? 1.2 : 1), kb: 90 }); }
    if (H.length) carve(E, u);
  },
  hurt(E, u, h) { if (h.dot || h.dmg < 60 || speaking(u) || atFlag(E, u)) return; u.k.h = 0; if ((u.k.n || 0) > 0 && !(u.k.gate > 0)) { u.k.gate = 1; u.k.n--; } },
  tick(E, u, dt) {
    if (u.k.gate > 0) u.k.gate -= dt; const f = u.k.flag; if (f && !(f.t > 0)) u.k.flag = null;
    if (u.k.sayT > 0 && (u.k.sayT -= dt) <= 0) { u.k.sayT = 0; u.k.n = 0; u.k.h = 0; E.tag(u, "话说完了", "#e6d7cd"); }
  },
  mul: (E, u) => 1 + 0.05 * (u.k.n || 0) * (speaking(u) ? 1.5 : 1), fast: (u) => 1 + 0.02 * (u.k.n || 0),
  aura: (u) => (speaking(u) ? "#ffd24a" : (u.k.n || 0) >= 5 ? "#ff6a48" : null), bar: (u) => [(u.k.n || 0) / 5, speaking(u) ? "#ffd98a" : "#ff7a52"],
  go(E, u, a) { /* 插旗 */
    E.run(u, a, 90, 0.16, { trail: "#ff8a62" }); if (u.K !== KITS.huona) return; E.later(u, 0.16, () => {
      E.act(u, "flag", [0.46, 0.14, 0.26], a); E.later(u, 0.14, () => { const x = u.x + cos(a) * 30, y = u.y + sin(a) * 30; E.snd(u)?.notch("plant"); E.shake(u, 5); E.dust(x, y, 6); E.fx({ t: 0.6, draw: (g, k) => F.cracks(g, x, y, 60, k, 9, "#5a4636", "#ff7a3c") }); E.ring(x, y, 92, { u, dmg: 380, kb: 200, heavy: true });
        const z = { u, x, y, r: 158, t: 6, kind: "flag", draw: (g, q) => { const e = Math.min(1, q.age * 6, q.t * 4); F.domain(g, q.x, q.y, 158, E.S.time, e, atFlag(E, u) && !u.dead, q.t / 6); F.ensign(g, q.x, q.y, a, u.k.n || 0, E.S.time, e, speaking(u)); } }; E.zone(z); u.k.flag = z; E.shield(u, Math.max(0, u.max * 0.3 - u.shield), 6); }); });
  },
  again(E, u) { /* 拔旗：转着扫一圈，只把人推开 */
    const f = u.k.flag; if (!f || !(f.t > 0) || f.age < 0.3) return false; const x0 = f.x, y0 = f.y; f.t = 0.01; u.k.flag = null; E.snd(u)?.notch("pull"); E.fx({ t: 0.2, draw: (g, k) => F.streak(g, x0, y0, u.x, u.y, 50, 16, k, "#ff8a62") });
    E.act(u, "pull", [0.56, 0.16, 0.36], u.ang); u.lock = Math.max(u.lock, 0.3); E.later(u, 0.14, () => { E.snd(u)?.swing(true, "huona"); E.shake(u, 5); E.fx({ t: 0.36, draw: (g, k) => { F.cut(g, u.x, u.y, HAND, 176, u.ang, 3.05, 1, k, 0.34, "#efe5cd", "#d8412c", 0.02); F.shock(g, u.x, u.y, 176, k, "#ff8a62", 6, 16); } }); for (const v of E.foes(u)) if (E.dist(u, v) < 192 && !(v.inv > 0 || v.safeT > 0 || v.dive || v.rockT > 0 || v.armorT > 0 || v.lockT > 0)) E.push(v, E.ang(u, v), 520); }); return true;
  },
  sup(E, u, a, v, pw) {
    const own = u.K === KITS.huona; E.run(u, a, 80, 0.15, { inv: false, armor: true, trail: "#ffd24a" }); E.later(u, 0.16, () => {
      E.act(u, "sup", [0.6, 0.04, 0.4], a); E.shake(u, 10); E.snd(u)?.notch("plant"); E.fx({ t: 0.6, draw: (g, k) => { F.shock(g, u.x, u.y, 188, k, "#ff6a48", 16, 44); F.shock(g, u.x, u.y, 150, Math.max(0, k - 0.12), "#ffe0b0", 9, 30); } }); E.dust(u.x, u.y, 8);
      E.ring(u.x, u.y, 188, { u, dmg: 640 * pw, kb: 520, heavy: true, stun: 0.35, charge: 0 }); if (own) { u.k.n = 5; u.k.h = 0; u.k.sayT = 5; } else { u.rageT = 3; u.rageK = 1.2; } });
  },
  wantSup: (E, u, t, d) => (d < 185 ? [E.ang(u, t)] : null), wantDash: "in",
  wantAgain: (E, u, t, d) => { const f = u.k.flag; return d < 150 && f.age > 1.4 && (f.t < 0.8 || !atFlag(E, u) || u.hp < u.max * 0.35); } /* 电脑：快到时间了、血少了、走出圈了，就拔旗把人推开 */
});

/* 岩谷：没有护手的长刀。挨打攒怒气，满了接下来三刀是真伤；止戈回血、砍一刀、怒气满 5 秒（u.k.hotT）；戏刃打中给自己一层盾 */
const burning = (u) => u.k.cuts > 0 || u.k.hotT > 0;
const RED = ["#ffe9d2", "#ff6a3c"], CLAY = ["#fff4dc", "#d8a25a"];
const rage = (E, u, v) => { if (burning(u)) return; u.k.wrath = Math.min(100, (u.k.wrath || 0) + v); if (u.k.wrath < 100) return; u.k.cuts = 3; E.tag(u, "忍无可忍", "#ff9d6e", true); E.snd(u)?.empower(); E.fx({ t: 0.5, draw: (g, k) => F.shock(g, u.x, u.y, 80, k, "#ff6a3c", 8, 30) }); };
kit("yangu", {
  hp: 4500, spd: 234, reload: 1.15, need: 5, dash: 5, reach: 172, range: 122, supT: [0.78, 0.3, 0.46],
  aim: { atk: { k: "arc", r: 172, a: 1.8 }, sup: { k: "line", r: 240, w: 46 } },
  say: { atk: ["三刀", "长刀左右各一刀，第三刀从上往下劈。比塞连斯的重剑还够得远"], dash: ["戏刃", "往前一步，抬手，一刀真伤：少掉血的本事和护盾都不管用。砍到人，自己多三成血的护盾"], sup: ["止戈", "回三成血，向前一刀真伤把人砍退，怒气越多越痛；砍完怒气回满，5 秒里普攻全是真伤。晕着也能放，放了就醒。塞连斯打不死的时候也砍得死"], trait: ["忍", "挨打攒怒气，1.5 秒没出手再挨打攒得更快；攒满以后，接下来打中的 3 刀变成真伤。真伤打重装翻倍"] },
  time: (u, n) => (n === 2 ? { t: 0.44, a0: 0.14, a1: 0.25, lock: 0.36 } : { t: 0.32, a0: 0.08, a1: 0.17, lock: 0.24 }),
  begin(E, u) { u.k.actAt = E.S.time; },
  fire(E, u, a, n) {
    const hot = burning(u), [c0, c1] = hot ? RED : CLAY, r = 172; /* 146 → 172：能拉扯重装（2026-12-30） */
    if (n === 2) { E.fx({ t: 0.32, draw: (g, k) => F.chop(g, u.x, u.y, HAND, r * 1.04, a, k, 0.42, c0, c1) }); E.dust(u.x + cos(a) * r * 0.8, u.y + sin(a) * r * 0.8, 3); if (hot) E.fx({ t: 0.5, draw: (g, k) => F.cracks(g, u.x + cos(a) * r * 0.8, u.y + sin(a) * r * 0.8, 44, k, 7, "#5a4636", "#ff7a3c") }); } else swipe(E, u, a, r, 0.95, n === 1 ? -1 : 1, hot ? 0.42 : 0.3, c0, c1);
    const H = E.arc(u, a, r, n === 2 ? 1.3 : 1.8, { dmg: (n === 2 ? 620 : 540) * (hot ? 1.1 : 1), kb: n === 2 ? 220 : 90, heavy: n === 2 || hot, pure: hot, tank: WRATH_DEF.tank, ...(u.k.hotT > 0 ? { noLock: true, charge: 0 } : null) }); /* 止戈之后那 5 秒不攒大招 */
    if (u.k.hotT > 0) return; if (hot && H.length) { u.k.cuts--; u.k.wrath = u.k.cuts * 100 / 3; } else if (H.length) rage(E, u, 8);
  },
  hurt(E, u, h) { if (!h.dot) rage(E, u, (E.S.time - (u.k.actAt ?? -9) > 1.5 ? 52 : 26) * clamp(h.dmg / 500, 0.25, 1.3)); },
  tick(E, u, dt) { if (u.k.hotT > 0) { u.k.hotT = Math.max(0, u.k.hotT - dt); u.k.wrath = 100 * u.k.hotT / WRATH_DEF.burst; } },
  aura: (u) => (burning(u) ? "#ff6a3c" : null), bar: (u) => [(u.k.wrath || 0) / 100, burning(u) ? "#ffd98a" : "#e0604a"],
  go(E, u, a) {
    u.k.actAt = E.S.time; E.run(u, a, 105, 0.2, { trail: "#d8a25a", inv: false }); E.later(u, 0.2, () => { E.act(u, 2, [0.42, 0.14, 0.25], a); E.later(u, 0.14, () => { u.k.actAt = E.S.time; E.snd(u)?.swing(true, "yangu"); E.fx({ t: 0.34, draw: (g, k) => F.chop(g, u.x, u.y, HAND, 172, a, k, 0.36, ...RED) }); const x = u.x + cos(a) * 128, y = u.y + sin(a) * 128; E.fx({ t: 0.5, draw: (g, k) => F.cracks(g, x, y, 46, k, 7, "#5a4636", "#ff7a3c") }); const H = E.line(u, a, 166, 30, { dmg: 700, kb: 200, heavy: true, pure: true, tank: WRATH_DEF.tank }); if (H && H.length) { E.shield(u, Math.max(0, u.max * WRATH_DEF.shield - u.shield), WRATH_DEF.shieldT); E.tag(u, "护盾", "#e9f2ff"); } }); });
  },
  free: true, /* 晕着也能放 */
  sup(E, u, a, v, pw) {
    const own = u.K === KITS.yangu; u.k.actAt = E.S.time; u.stunT = u.laughT = u.rootT = u.slowT = 0; if (own) u.armorT = Math.max(u.armorT, 0.42); E.heal(u, u.max * WRATH_DEF.heal * pw); E.later(u, 0.3, () => {
      const w = own ? (u.k.wrath || 0) / 100 : 0; if (own) { u.k.wrath = 100; u.k.cuts = 0; u.k.hotT = WRATH_DEF.burst; } E.shake(u, 9); E.fx({ t: 0.42, draw: (g, k) => F.chop(g, u.x, u.y, HAND + 6, 252, a, k, 0.4 + 0.16 * w, ...RED) });
      for (let i = 1; i <= 3; i++) { const x = u.x + cos(a) * 78 * i, y = u.y + sin(a) * 78 * i; E.fx({ t: 0.7, draw: (g, k) => F.cracks(g, x, y, 36 + 12 * i, k, 8, "#5a4636", "#ff7a3c") }); E.dust(x, y, 3); }
      E.line(u, a, 246, 46, { dmg: (980 + 900 * w) * pw, kb: 340, heavy: true, pure: true, tank: own ? WRATH_DEF.tank : 0, noLock: true, smash: 30, charge: 0 });
    });
  },
  wantSup: (E, u, t, d) => (d < 215 && (u.hp < u.max * 0.75 || t.hp < 1000 + 9 * (u.k.wrath || 0)) ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 贝克：长枪。横着转一圈、竖着转一圈、冲过去捅；离得刚刚好，枪尖打中最疼。大招 5 秒更疼、够得更远（u.k.cityT） */
const POLE = ["#fff6e2", "#d9a860"], LIT = ["#fffbe8", "#ff9a3c"], city = (u) => u.k.cityT > 0, far = (u) => (city(u) ? 1.3 : 1), TIPK = 1.3, WIDE = 46;
kit("beike", {
  hp: 4400, spd: 234, reload: 1.15, need: 7, dash: 6.5, reach: 166, range: 134, supT: [0.6, 0.12, 0.42],
  aim: { atk: { k: "arc", r: 178, a: 1.9 }, sup: { k: "self", r: 60 } },
  say: { atk: ["长枪", "第一下横着扫一整圈，第二下竖着转一整圈，第三下冲过去捅一枪，只往出手的方向冲"], dash: ["清路", "往前一步，先横着扫一圈，接着跳起来竖着转一圈，把人打飞"], sup: ["城还在", "5 秒里伤害 1.5 倍，枪长出三成：普攻、清路都够得更远。这几秒不攒大招"], trait: ["守桥", "枪尖打中人，伤害多三成，还把他推开一点；贴着身子打中没有"] },
  time: (u, n) => (n === 2 ? { t: 0.46, a0: 0.08, a1: 0.28, lock: 0.38 } : { t: 0.36, a0: 0.09, a1: 0.2, lock: 0.27 }),
  fire(E, u, a, n, flash) {
    const c = city(u) ? LIT : POLE, f = far(u), q = { tipK: TIPK, ...(city(u) ? { charge: 0 } : null) }, m = flash ? 1.2 : 1;
    if (n === 2) { E.run(u, a, 70, 0.1, { inv: false, trail: c[1] }); E.later(u, 0.09, () => { E.act(u, 2, [0.36, 0.03, 0.2], a); const R = 184 * f; E.fx({ t: 0.26, draw: (g, k) => { F.poke(g, u.x, u.y, HAND, a, 22, R + 6, 14 * f, k, c[0], c[1]); if (k > 0.25) F.pop(g, u.x + cos(a) * R, u.y + sin(a) * R, HAND, (k - 0.25) / 0.75, c[1], 0.45); } }); E.line(u, a, R, 25 * f, { ...q, dmg: 620 * m, kb: 220, heavy: true, tip: 125 }); }); return; }
    if (n) { const R = 184 * f; E.fx({ t: 0.36, draw: (g, k) => F.wheel(g, u.x, u.y, HAND + u.z, R * 0.94, a, k, 0.26, c[0], c[1]) }); E.line(u, a, R, WIDE, { ...q, dmg: 560 * m, kb: 80, tip: 122, back: R * 0.85 }); return; } /* 竖着一圈：身前身后一长条 */
    swipe(E, u, a, 168 * f, 3.05, 1, 0.24, c[0], c[1], 0.32, 0.02); E.arc(u, a, 168 * f, 6.3, { ...q, dmg: 470 * m, kb: 80, tip: 106 });
  },
  deal(E, u, v, h) { if (!h.tipped || h.dot) return; E.push(v, h.ang ?? E.ang(u, v), 110); E.snd(u)?.lance("tip"); const x = v.x, y = v.y; E.fx({ t: 0.3, draw: (g, k) => F.gleam(g, x, y, 40, k) }); },
  tick(E, u, dt) { if (u.k.cityT > 0 && (u.k.cityT -= dt) <= 0) { u.k.cityT = 0; E.tag(u, "灯暗了", "#ebdec8"); } },
  mul: (E, u) => (city(u) ? 1.5 : 1), aura: (u) => (city(u) ? "#ffb454" : null), bar: (u) => (city(u) ? [u.k.cityT / 5, "#ffc46a"] : null),
  go(E, u, a) { /* 清路 */
    const c = city(u) ? LIT : POLE, f = far(u), q = { tipK: TIPK, ...(city(u) ? { charge: 0 } : null) }, dk = u.K === KITS.beike ? 1 : 0.8; E.run(u, a, 95, 0.14, { trail: c[1] }); u.lock = Math.max(u.lock, 0.66); E.later(u, 0.14, () => E.act(u, "clear", [0.72, 0.1, 0.5], a));
    E.later(u, 0.24, () => { E.snd(u)?.swing(true, "beike"); swipe(E, u, a, 158 * f, 3.05, 1, 0.28, c[0], c[1], 0.34, 0.02); E.arc(u, a, 158 * f, 6.3, { ...q, dmg: 420 * dk, kb: 40, tip: 106 }); });
    E.later(u, 0.5, () => { E.snd(u)?.swing(true, "beike"); E.shake(u, 5); E.push(u, a, 220, true); E.fx({ t: 0.42, draw: (g, k) => { F.wheel(g, u.x, u.y, HAND + 14, 192 * f, a, k, 0.34, c[0], c[1]); } }); for (let i = -2; i <= 2; i++) E.dust(u.x + cos(a) * i * 75, u.y + sin(a) * i * 75, 1); E.line(u, a, 200 * f, WIDE * 1.25, { ...q, dmg: 560 * dk, kb: 380, heavy: true, tip: 132, back: 172 * f }); });
  },
  sup(E, u, a, v, pw) {
    if (u.K !== KITS.beike) { u.rageT = 4; u.rageK = 1 + 0.3 * pw; E.fx({ t: 0.6, draw: (g, k) => F.shock(g, u.x, u.y, 120, k, "#ffb454", 10, 30) }); return; } /* 尘洛复刻：没有长枪，只多打一点 */
    u.k.cityT = 5; E.shake(u, 6); E.fx({ t: 0.6, draw: (g, k) => { F.beam(g, u.x, u.y, 40, k, "#ffc46a"); F.shock(g, u.x, u.y, 170, k, "#ffb454", 12, 36); } }); E.fx({ t: 5, draw: (g, k) => { if (!u.dead && city(u)) F.lamps(g, u.x, u.y, 150, E.S.time, Math.min(1, k * 16, (1 - k) * 9)); } });
  },
  wantSup: (E, u, t, d) => (!city(u) && d < 260 ? [E.ang(u, t)] : null), wantDash: "in"
});

/* 梅墨：一支大笔。写出去的墨打中人就记一页；落笔把书页换成多打；大招把刚掉的血写成护盾，自己和身边的队友都有 */
const PLUMP = "#f0a3b8", lossOf = (E, u, q, s) => { let v = 0; for (const [t, n] of (u.k.log && u.k.log.get(q)) || []) if (E.S.time - t <= s) v += n; return v; };
const wrote = (E, u, q) => Math.min(q.max * SCRIBE_DEF.cap, lossOf(E, u, q, SCRIBE_DEF.back) * SCRIBE_DEF.turn);
kit("meimo", {
  hp: 4500, spd: 234, reload: 1.2, need: 6, slow: 0.95, reach: 232, range: 165, dash: 6, supT: [0.7, 0.16, 0.5],
  aim: { atk: { k: "line", r: 240, w: 34 }, sup: { k: "ring", r: 300 } },
  say: { atk: ["写", "大笔一挥，推出去一道宽宽的墨，穿过一排人；第三笔最宽最痛"], dash: ["落笔", "往前一步，用光书页，溅一地墨：每页让自己和身边的队友伤害多 5%，5 秒"], sup: ["凭记忆重写", "最近 4 秒掉的血，八成变成护盾，最多是最大生命的四成；身边的队友按自己掉的血也有一份。真伤和破魔都能破"], trait: ["第二史记", "每打中一次记一页，最多五页"] },
  time: (u, n) => (n === 2 ? { t: 0.46, a0: 0.13, a1: 0.26, lock: 0.36 } : { t: 0.38, a0: 0.09, a1: 0.2, lock: 0.28 }),
  fire(E, u, a, n) {
    const big = n === 2, w = big ? 40 : 32, hot = u.k.penT > 0 ? PLUMP : null; let got = false;
    E.shot({ u, ...muzzle(u, a, 34), ang: a, spd: 760, range: 205, w, dmg: big ? 700 : 550, pierce: true, kb: big ? 190 : 80, charge: big ? 1 : 0.8, heavy: big, hit: (t) => { if (!got) { got = true; u.k.page = Math.min(SCRIBE_DEF.pageMax, (u.k.page || 0) + 1); } E.fx({ t: 0.5, draw: (g, k) => F.blot(g, t.x, t.y, 30, k, hot) }); }, draw: (g, s, e) => F.brush(g, s.x, s.y, s.z, s.ang, w, e, hot) });
  },
  tick(E, u, dt) { /* 记下自己和队友每次掉的血 */
    const L = u.k.log || (u.k.log = new Map()), H = u.k.last || (u.k.last = new Map()); if (u.k.penT > 0) u.k.penT -= dt;
    for (const q of E.S.units) { if (q.team !== u.team) continue; const h = H.get(q); if (!q.dead && h != null && q.hp < h) { if (!L.has(q)) L.set(q, []); L.get(q).push([E.S.time, h - q.hp]); } if (q.dead) L.delete(q); H.set(q, q.dead ? null : q.hp); const T = L.get(q); while (T && T.length && E.S.time - T[0][0] > 6) T.shift(); }
    if (!(u.k.pg > 0) && (u.k.page || 0) > 0) { u.k.pg = 0.25; E.fx({ t: 0.27, draw: (g) => { if (!u.dead) F.pages(g, u.x, u.y, u.k.page || 0, E.S.time); } }); } u.k.pg = (u.k.pg || 0) - dt;
  },
  bar: (u) => [(u.k.page || 0) / SCRIBE_DEF.pageMax, PLUMP], aura: (u) => (u.k.penT > 0 ? PLUMP : null),
  go(E, u, a) {
    E.run(u, a, 120, 0.18, { trail: PLUMP }); const n = u.k.page || 0; u.k.page = 0;
    E.later(u, 0.18, () => { E.act(u, 2, [0.4, 0.08, 0.22], a); const x = u.x + cos(a) * 50, y = u.y + sin(a) * 50, k = SCRIBE_DEF.per * n; if (n) { u.k.penT = SCRIBE_DEF.buffT; for (const q of [u, ...E.allies(u, 320)]) { q.rageK = q.rageT > 0 ? Math.max(q.rageK, 1 + k) : 1 + k; q.rageT = SCRIBE_DEF.buffT; E.tag(q, `伤害 +${Math.round(k * 100)}%`, PLUMP); } }
      E.ring(x, y, 95, { u, dmg: 380 + 60 * n, kb: 150, heavy: true }); E.dust(x, y, 3); E.fx({ t: 0.7, draw: (g, q) => F.blot(g, x, y, 95, q, n ? PLUMP : null) }); });
  },
  sup(E, u, a, v, pw) {
    const own = u.K === KITS.meimo; let any = false;
    for (const q of [u, ...(own ? E.allies(u, 520) : [])]) { const n = (own ? wrote(E, u, q) : Math.min(q.max * SCRIBE_DEF.cap, (q.max - q.hp) * 0.5)) * pw; if (n < 1) continue; any = true; E.shield(q, n, SCRIBE_DEF.shieldT, null, "page"); if (own) u.k.log.delete(q); E.fx({ t: 0.9, draw: (g, k) => { F.pages(g, q.x, q.y, 6, E.S.time * 3, 40 * out(Math.min(1, k * 3)), 1 - k); F.shock(g, q.x, q.y, 70, k, "#c8d2ff", 6, 30); } }); }
    if (!any) E.tag(u, "没掉过血", "#d8dcf0");
  },
  wantSup(E, u) { const T = [u, ...E.allies(u, 520)], sum = T.reduce((s, q) => s + wrote(E, u, q) / q.max, 0); return sum > 0.26 || (u.hp < u.max * 0.45 && sum > 0.1) ? [u.ang] : null; }, wantDash: "in"
});
