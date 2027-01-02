/* 长夜争锋（2026-12-27，站长：「可以买装备那种」）：5 对 5 推塔。三条路出小兵，打小兵、打野怪、打人赚金币和经验，买装备、升技能，推掉塔，打碎对面的水晶就赢。
   这个文件管规则：场上的一切怎么动、怎么算伤害、金币经验、视野、胜负、按键。别的文件：
     moba-map.js 地图，moba-kits.js 17 个角色的技能，moba-items.js 装备，moba-bot.js 电脑队友和对手，
     moba-units.js 小兵、塔、野怪的 3D 模型，moba-view.js 怎么画，moba-ui.js 按键、商店、战绩板，moba-menu.js 大厅和结算，view-moba.js 把它们接起来
   人和特效跟长夜乱斗共用：brawl-men.js、brawl-fx.js、brawl-gl.js。
   电脑：WASD 走，鼠标瞄；左键 / 空格 普攻（按住一直打），1 2 3（或 Q E R）放技能（按住看范围，松手放），F 六生相，C 主动装备，B 回城，G 商店，Tab 战绩 */
import { NUM, BIG_MOBA, kindOf, owed, paid, watchHp, clearHp } from "./nums.js?v=1798912574"; /* 伤害数字的颜色 */
import { ear } from "./moba-sfx.js?v=1798912574";
import { CHARACTERS, CLASS_OF } from "./characters.js?v=1798912574";
import { skinOf } from "./skins.js?v=1798912574";
import { TILE, makeMap } from "./moba-map.js?v=1798912574";
import { KITS } from "./moba-kits.js?v=1798912574";
import { tankMul } from "./yangu.js?v=1798912574";
import { ITEMS, buildFor, nextBuy, quote } from "./moba-items.js?v=1798912574";
import { makeBrain, makeBot, think } from "./moba-bot.js?v=1798912574";
import * as F from "./brawl-fx.js?v=1798912574";
import * as Z from "./moba-fx.js?v=1798912574";

/* ================= 数字都在这里，想调快慢就改这些 ================= */
/* 对手的水平：react 多久想一次，aim 瞄歪多少，dodge 躲开的机会，lead 算不算提前量，pow 伤害倍数（自己是 1），wit 大局想得多不多；pay 源晶乘几倍，star 赢了加几颗星 */
export const MOBA_LEVELS = {
  easy: { name: "简单", react: 0.5, aim: 0.26, dodge: 0.05, lead: 0.3, pow: 0.7, wit: 0.45, pay: 0.6, star: 1 },
  normal: { name: "普通", react: 0.32, aim: 0.14, dodge: 0.25, lead: 0.7, pow: 0.86, wit: 0.75, pay: 1, star: 1 },
  hard: { name: "困难", react: 0.18, aim: 0.06, dodge: 0.5, lead: 1, pow: 1, wit: 1, pay: 1.8, star: 2 }
};
/* 队友的水平：平常跟「普通」一样；打困难的时候队友也强一点，不然一个人带不动 */
const MATES = { hard: { ...MOBA_LEVELS.normal, react: 0.23, aim: 0.09, dodge: 0.4, lead: 0.9, pow: 0.95, wit: 0.95 } };
export const ROLES = { top: "对抗路", jungle: "打野", mid: "中路", bot: "发育路", sup: "游走" };
/* 六生相：进场前带一个。cd 是这个模式里的冷却 */
export const SPELL_CD = { xi: 75, si: 45, ai: 60, nu: 50, kong: 60, jing: 70 };
export const SPELL_SAY = {
  xi: "往你按着的方向闪一段，能穿过薄墙。", si: "在身前立一面墙，挡路、挡飞过来的东西，3 秒。", ai: "马上解开晕、减速、沉默，2 秒里不吃这些。",
  nu: "一拳砸地：身前的人晕 0.8 秒，血快没的直接打倒；砸野怪、小兵特别痛。", kong: "长出一层护盾，跑快三成，3 秒。", jing: "自己和身边的队友回血，4 秒里少掉两成血。"
};
const WAVE = { first: 8, gap: 26, siege: 3 }, MOB = { /* 小兵：血、每分钟多多少、攻击、每分钟多多少、打多远、几秒一下、多快、金币、经验 */
  melee: { hp: 980, hpM: 125, atk: 48, atkM: 6.6, r: 62, cd: 1.05, spd: 218, gold: 54, xp: 50, size: 15 }, ranged: { hp: 660, hpM: 80, atk: 74, atkM: 9, r: 340, cd: 1.35, spd: 218, gold: 43, xp: 38, size: 14 },
  siege: { hp: 2100, hpM: 280, atk: 130, atkM: 16, r: 420, cd: 1.7, spd: 212, gold: 104, xp: 92, size: 22 }, super: { hp: 3600, hpM: 420, atk: 230, atkM: 26, r: 76, cd: 1, spd: 226, gold: 110, xp: 120, size: 24 }
};
const BEAST = { /* 野怪 */
  frost: { name: "霜灵", hp: 3000, hpM: 260, atk: 130, atkM: 11, r: 90, cd: 1.3, gold: 104, xp: 170, size: 30, back: 75 }, stone: { name: "岩卫", hp: 3300, hpM: 280, atk: 145, atkM: 12, r: 90, cd: 1.4, gold: 104, xp: 170, size: 32, back: 75 },
  hound: { name: "尸犬", hp: 1250, hpM: 120, atk: 70, atkM: 6, r: 70, cd: 1.1, gold: 38, xp: 56, size: 17, back: 55 }, crow: { name: "夜鸦", hp: 1000, hpM: 100, atk: 78, atkM: 7, r: 260, cd: 1.35, gold: 38, xp: 56, size: 15, back: 55 },
  brute: { name: "重尸", hp: 3000, hpM: 260, atk: 135, atkM: 11, r: 84, cd: 1.5, gold: 100, xp: 150, size: 28, back: 60 }, spider: { name: "跳蛛", hp: 2500, hpM: 230, atk: 120, atkM: 10, r: 80, cd: 1.1, gold: 100, xp: 150, size: 24, back: 60 },
  wisp: { name: "萤火灵", hp: 1300, hpM: 120, atk: 0, atkM: 0, r: 0, cd: 9, gold: 74, xp: 80, size: 18, back: 70 },
  tide: { name: "唤潮者", hp: 9500, hpM: 900, atk: 260, atkM: 22, r: 150, cd: 1.6, gold: 0, xp: 260, size: 52, back: 150 }, shadow: { name: "长夜之影", hp: 16000, hpM: 1500, atk: 360, atkM: 26, r: 170, cd: 1.6, gold: 0, xp: 360, size: 62, back: 180 }
};
export const BEASTS = BEAST;
const STREAK = ["", "", "", "越烧越旺", "照亮长夜", "挡不住了", "长夜独行", "长明不灭"]; /* 连着击倒几个人叫什么 */
const FIRST = { camp: 22, crab: 40, tide: 110, shadow: 270 }; /* 野怪第几秒第一次出来 */
const TOWERS = [{ hp: 4600, atk: 420 }, { hp: 5600, atk: 480 }, { hp: 6600, atk: 540 }], CORE = { hp: 8200, atk: 560 }, REACH = 560, PACE = 1.08; /* REACH 塔打多远；PACE 英雄走路整体快几成（地图加宽以后路变长了） */
export const LVMAX = 15, need = (l) => 120 + 52 * (l - 1); /* 升级要多少经验 */
const GOLD = { start: 300, tick: 2.8, kill: 230, assist: 110, tower: 170, near: 130 };
export const ULT_AT = [4, 8, 12];
const PAY = [80, 35]; /* 赢、输各给多少源晶（普通难度） */
export const shortName = (c) => c.name.replace("最初的", "").split("／").pop();

const TAU = Math.PI * 2, HAND = 27, cos = Math.cos, sin = Math.sin, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const hyp = (x, y) => Math.sqrt(x * x + y * y), dist = (a, b) => hyp(a.x - b.x, a.y - b.y), ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), diff = (a, b) => Math.atan2(sin(a - b), cos(a - b));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* 把数组里不要的去掉，不另外造一个新数组 */
const sweep = (L, keep) => { let n = 0; for (let i = 0; i < L.length; i++) if (keep(L[i])) L[n++] = L[i]; L.length = n; };

/* 每个位置谁合适：前面的更合适 */
const FIT = { top: ["selians", "yanxin", "lenie", "weijie", "yangu", "gaoerde", "huona", "beike", "kairi"], jungle: ["tengxi", "xiancai", "huona", "beike", "weijie", "lenie", "yangu"], mid: ["chaolin", "chenluo", "kairi", "xiancai"], bot: ["ximeng", "xiling", "kairi", "chenluo"], sup: ["pulis", "meimo", "gaoerde", "yanxin", "selians", "chaolin"] };
export const fitRole = (id) => Object.keys(FIT).sort((a, b) => (FIT[a].indexOf(id) + 1 || 99) - (FIT[b].indexOf(id) + 1 || 99))[0];
/* 十个人怎么排：我定了角色和位置，剩下的按位置挑合适的，不重复 */
function draft(mine, role) {
  const order = ["bot", "jungle", "mid", "sup", "top"]; let best = null, bs = -1e9; for (let k = 0; k < 40; k++) { const used = new Set([mine]), T = [{}, {}]; T[0][role] = mine; let s = 0; for (const r of order) for (const t of Math.random() < 0.5 ? [0, 1] : [1, 0]) { if (T[t][r]) continue; const L = FIT[r].filter((id) => !used.has(id)), pool = L.length ? L : Object.keys(KITS).filter((id) => !used.has(id)), i = Math.min(pool.length - 1, Math.floor(Math.random() ** 1.6 * Math.min(3, pool.length))), id = pool[i]; used.add(id); T[t][r] = id; const q = FIT[r].indexOf(id); s -= q < 0 ? 9 : q; } s += Math.random() * 3; if (s > bs) { bs = s; best = T; } } return best;
}

export function createMoba(canvas, o) {
  /* o: { char 我用谁, role 位置, spell 六生相, myName, level, touch, hooks: { onEnd(结果, 人已经走了), onHud() }, auto 自己也交给电脑、sim 不画（测试用）、teams [[5 个 id], [5 个 id]] 指定谁跟谁（测试用） } */
  const L = MOBA_LEVELS[o.level] || MOBA_LEVELS.normal; let raf = 0, last = 0, alive = true, paused = true, speed = 1, S = null, quiet = false, hidden = false, V = null;
  const tone = (k = 1) => (quiet || o.sim ? null : ear(k)), input = { mx: 0, my: 0, keys: {}, mouse: null, hold: null, aim: null };

  /* ================= 开局 ================= */
  function hero(i, id, team, role, mine, lv) {
    const char = CHARACTERS.find((c) => c.id === id), K = KITS[id], u = { kind: "hero", id: i, me: mine, team, role, lane: { top: "top", mid: "mid", bot: "bot", sup: "bot" }[role] || null, char, K, L: lv, skin: mine ? skinOf(char) : "", name0: shortName(char), name: mine ? o.myName || shortName(char) : shortName(char), r: 20, sight: 800,
      x: 0, y: 0, z: 0, vx: 0, vy: 0, kx: 0, ky: 0, mx: 0, my: 0, ang: team ? 2.4 : -0.8, moved: 0, home: null,
      lv: 1, xp: 0, gold: GOLD.start, earned: GOLD.start, items: [], it: {}, sk: [0, 0, 0], pts: 1, cd: [0, 0, 0], cdMax: [1, 1, 1], ready: [-9, -9, -9], hitFx: null, spell: mine ? o.spell || "xi" : "xi", spellCd: 0, build: buildFor(id, role, K.ty), st: {}, buffs: {}, hp: 1, max: 1, lag: 1,
      atkT: 0, n: -1, nAt: -9, wind: null, act: null, run: null, dive: null, lock: 0, queue: null, tgt: null, jumped: false, vis: [-9, -9], hitBy: new Map(), k: {}, lives: 0,
      dead: false, deadT: 0, wait: 0, recall: 0, kills: 0, deaths: 0, assists: 0, cs: 0, dealt: 0, taken: 0, healed: 0, towers: 0, streak: 0, multi: 0, multiAt: -99, lost: 0, hurtAt: -99, hitAt: -99, hurtBy: null, heroAt: -99, aggro: -99, flashT: 0, seenT: 0, bush: 0, ai: null, cane: null, spare: 0, marks: 0, markT: 0, burns: [] };
    for (const k of DOWN) u[k] = 0; u.slowK = 0; u.shield = 0; u.shieldKind = ""; u.magic = 0; u.guardA = 0; return u;
  }
  function reset() {
    const M = makeMap(), T = o.teams || (() => { const role = ROLES[o.role] ? o.role : fitRole(o.char.id), D = draft(o.char.id, role), order = [role, ...Object.keys(ROLES).filter((r) => r !== role)]; return [order.map((r) => [D[0][r], r]), Object.keys(ROLES).map((r) => [D[1][r], r])]; })();
    S = { M, time: 0, wait: 3, beat: 9, units: [], mobs: [], still: [], shots: [], zones: [], walls: [], fx: [], parts: [], texts: [], jobs: [], feed: [], calls: [], coins: [], camps: [], kx: 0, ky: 0, kills: [0, 0], towers: [0, 0], gold: [0, 0], first: false, over: null, aim: null, shake: 0, red: 0, nextWave: WAVE.first, wave: 0, omen: [0, 0], brains: [null, null], fogT: 0, tick: 0 };
    T.forEach((L5, t) => L5.forEach(([id, role], i) => { const mine = !t && !i, u = hero(S.units.length, id, t, role, mine, t ? L : MATES[o.level] || MOBA_LEVELS.normal), [x, y] = M.well[t], a = i * TAU / 5; u.home = { x: x + cos(a) * 70, y: y + sin(a) * 70 }; u.x = u.home.x; u.y = u.home.y; S.units.push(u); }));
    for (const u of S.units) { u.ai = makeBot(u); if (!u.me || o.auto) u.spell = u.role === "jungle" ? "nu" : { top: "kong", sup: "jing" }[u.role] || (Math.random() < 0.7 ? "xi" : "jing"); recalc(u); u.hp = u.lag = u.max; if (!o.sim) watchHp(u, 40); }
    for (const w of M.towers) { const D = TOWERS[w.tier - 1]; S.still.push({ kind: "tower", still: true, team: w.team, lane: w.lane, tier: w.tier, name: "灯塔", x: w.x, y: w.y, z: 0, r: 46, hp: D.hp, max: D.hp, lag: D.hp, atk: D.atk, def: 190, res: 190, sight: 880, atkT: 0, tgt: null, heat: 0, dead: false, deadT: 0, vis: [1e9, 1e9], shakeT: 0, flashT: 0, warn: -99, hitBy: new Map(), buffs: {} }); }
    for (const t of [0, 1]) { const [x, y] = M.core[t]; S.still.push({ kind: "core", still: true, team: t, lane: "", tier: 4, name: "水晶", x, y, z: 0, r: 70, hp: CORE.hp, max: CORE.hp, lag: CORE.hp, atk: CORE.atk, def: 190, res: 190, sight: 880, atkT: 0, tgt: null, heat: 0, dead: false, deadT: 0, vis: [1e9, 1e9], shakeT: 0, flashT: 0, warn: -99, hitBy: new Map(), buffs: {} }); }
    M.rocks = S.still.map((q) => ({ x: q.x, y: q.y, r: q.r, q })); M.recut(); for (const c of M.camps) S.camps.push({ ...c, live: [], next: c.team >= 0 ? FIRST.camp : FIRST[c.kind === "crab" ? "crab" : c.kind], n: 0 });
    S.brains = [0, 1].map((t) => makeBrain(E, t)); call("长夜争锋", "推掉灯塔，打碎对面的水晶", "#ffe27a", 2.8); if (V) V.enter(S);
  }
  const me = () => S.units[0], alivePick = (v) => !v.dead && !v.dive && !(v.inv > 0) && !(v.rockT > 0) && !(v.goldT > 0);

  /* ================= 属性 ================= */
  const DOWN = ["inv", "safeT", "stunT", "laughT", "rootT", "slowT", "armorT", "lockT", "rockT", "goldT", "guardT", "rideT", "kingT", "quickT", "sealT", "airT", "flashT", "seenT", "lock", "clearT", "shieldT", "magicT", "spellCd", "lit"];
  /* 重新算一遍：底子 + 等级 + 装备 + 增益 */
  function recalc(u) {
    const B = u.K.base, l = u.lv - 1, s = { atk: B.atk[0] + B.atk[1] * l, ap: 0, hp: B.hp[0] + B.hp[1] * l, def: B.def[0] + B.def[1] * l, res: B.res[0] + B.res[1] * l, as: (B.as || 0.016) * l, crit: 0, critD: 0, ls: 0, sv: 0, cdr: 0, spd: B.spd * PACE, spdP: 0, pen: 0, penP: 0, mpen: 0, mpenP: 0, reg: 34 + 5 * l, ten: 0, dr: 0, amp: 0 }; let apMul = 0; const H = { hit: [], skill: [], hurt: [], mul: [], tick: [], down: [], cast: [], camp: [] };
    const seen = new Set(); let boot = 0; for (const id of u.items) { const I = ITEMS[id]; for (const k in I.st) { if (I.c === "boot" && boot && k === "spd") continue; if (k === "penP" || k === "mpenP") s[k] = Math.max(s[k], I.st[k]); else s[k] += I.st[k]; } if (I.c === "boot") boot = 1; if (seen.has(id)) continue; seen.add(id); if (I.apMul) apMul += I.apMul; for (const k in H) if (I[k]) H[k].push(I[k]); }
    for (const k in u.buffs) { const b = u.buffs[k].st; if (b) for (const q in b) s[q] = (s[q] || 0) + b[q]; } if (u.K.stat) u.K.stat(u, s); s.ap *= 1 + apMul; s.cdr = Math.min(0.4, s.cdr); s.as = clamp(s.as, -0.5, 1.6); s.crit = clamp(s.crit, 0, 1); s.spd = (s.spd) * Math.max(0.3, 1 + s.spdP); if (s.spd > 420) s.spd = 420 + (s.spd - 420) * 0.5; s.ten = Math.min(0.5, s.ten);
    u.st = s; u.hook = H; u.hunt = u.items.reduce((a, id) => Math.max(a, ITEMS[id].hunt || 0), 0); u.share = u.items.some((id) => ITEMS[id].share); const m = Math.round(s.hp); if (m !== u.max) { const g = u.gain; u.hp = u.dead ? 0 : clamp(u.hp + Math.max(0, m - u.max), 1, m); u.max = m; u.gain = g; u.gainNow = false; } /* 升级、买装备涨的血不算回血 */
  }
  const mins = () => Math.max(0, S.time) / 60;

  /* ================= 工具箱（给技能、装备、电脑用） ================= */
  const foeList = [null, null];
  const E = {
    get S() { return S; }, get M() { return S.M; }, dist, ang, diff, REACH, HAND, ULT_AT, need, sim: !!o.sim,
    me, still: () => S.wait > 0 || !!S.over, isAuto: () => !!o.auto,
    /* 敌人：能打的（人、小兵、野怪）；塔和水晶只有普攻打得到 */
    foes: (u) => { const old = foeList[u.team]; if (old && old.at === S.tick && old.n === S.mobs.length) return old.G; const G = []; for (const v of S.units) if (v.team !== u.team && !v.dead && !v.dive && !(v.rockT > 0) && !(v.goldT > 0)) G.push(v); for (const v of S.mobs) if (v.team !== u.team && !v.dead) G.push(v); foeList[u.team] = { at: S.tick, n: S.mobs.length, G }; return G; }, /* 一步里只排一次；同一步里刚倒下的还在名单上，用的人自己看 dead */
    around: (x, y, r, u) => E.foes(u).filter((v) => !v.dead && hyp(v.x - x, v.y - y) < r + v.r),
    allies: (u, R) => S.units.filter((v) => v !== u && v.team === u.team && !v.dead && !v.dive && dist(u, v) < R),
    heroes: (t) => S.units.filter((v) => v.team === t && !v.dead),
    shown: (v, t) => v.team === t || v.vis[t] > S.time - 0.45,
    snd(u) { if (quiet || o.sim) return null; const m = me(); if (!u || u === m) return ear(1); const d = dist(u, m), k = clamp(1.12 - d / 900, 0, 1) * 0.8; return k < 0.06 || (u.kind === "hero" && !E.shown(u, me().team)) ? null : ear(k, clamp((u.x - m.x) / 700, -0.8, 0.8)); }, /* 远的轻，左边的在左耳 */
    shake(u, n, R = 260) { const m = me(); if (u === m) S.shake = Math.max(S.shake, n); else { const d = dist(u, m); if (d < R) S.shake = Math.max(S.shake, n * (1 - d / R) * 0.7); } },
    text(x, y, z, t, c = "#fff", big = false, num = false) { const q = { x, y, z, z0: z, t, c, big, num, push: 0, life: big ? 1 : 0.75, T: big ? 1 : 0.75 }; if (o.sim) return q; if (!V || !V.near(x, y)) return q; spread(q); S.texts.push(q); return q; },
    tag(u, t, c, big) { return E.shown(u, me().team) ? E.text(u.x, u.y, over(u), t, c, big) : null; },
    fx(q) { q.age = 0; if (!o.sim) S.fx.push(q); return q; },
    burst(x, y, c, n = 8, v = 180, z = 24) { if (o.sim || !V || !V.near(x, y)) return; for (let i = 0; i < n; i++) { const a = rand(0, TAU), p = rand(v * 0.3, v); S.parts.push({ x, y, z: z + rand(-6, 8), vx: cos(a) * p, vy: sin(a) * p, vz: rand(40, 200), life: rand(0.3, 0.6), T: 0.6, c, r: rand(2.4, 5.2) }); } },
    /* 顺着 a 喷出去的碎屑 */
    chips(x, y, a, c, n = 4, v = 220, z = 30, wide = 1.4) { if (o.sim || !V || !V.near(x, y)) return; for (let i = 0; i < n; i++) { const b = a + rand(-wide / 2, wide / 2), p = rand(v * 0.35, v); S.parts.push({ x, y, z: z + rand(-6, 10), vx: cos(b) * p, vy: sin(b) * p, vz: rand(50, 230), life: rand(0.28, 0.55), T: 0.55, c, r: rand(2, 4.6) }); } },
    /* 镜头往 a 那边顶一下马上弹回来（不是乱抖） */
    kick(a, n) { S.kx = clamp(S.kx + cos(a) * n, -18, 18); S.ky = clamp(S.ky + sin(a) * n, -18, 18); },
    dust(x, y, n = 3, c = "#e8dcc4") { if (o.sim || !V || !V.near(x, y)) return; for (let i = 0; i < n; i++) { const t = rand(0.35, 0.65); S.parts.push({ x: x + rand(-9, 9), y: y + rand(-7, 7), z: 5, vx: rand(-46, 46), vy: rand(-36, 36), vz: rand(20, 70), life: t, T: t, c, r: rand(6, 11), puff: true }); } },
    /* 过 t 秒做一件事；人倒了就不做，被晕住也不做（keep 的照做） */
    later(u, t, fn, keep) { S.jobs.push({ u, t, fn, keep, lives: u ? u.lives || 0 : 0 }); },
    /* 第 i 个技能的威力：d 写成 [底子, 每级多多少, 几成攻击, 几成法强, 几成最大生命] */
    pow(u, i, k = "d") { const d = u.K.s[i][k]; return d ? d[0] + d[1] * (Math.max(1, u.sk[i]) - 1) + d[2] * u.st.atk + d[3] * u.st.ap + (d[4] || 0) * u.max : 0; },
    /* 离 from 最近的敌人。ok 自己挑 */
    near(from, R, u, ok) { let b = null, bd = R; for (const v of E.foes(u)) { if (v.dead || (ok ? !ok(v) : v.kind !== "hero")) continue; if (!E.shown(v, u.team)) continue; const d = dist(from, v); if (d < bd) { bd = d; b = v; } } return b; },
    /* 挥一片：半径 r、张开 w */
    arc(u, a, r, w, h) { const G = []; for (const v of E.foes(u)) { if (v.dead) continue; const d = dist(u, v), s = d > v.r ? Math.asin(Math.min(1, v.r / d)) : 3; if (d > r + v.r * 0.8 || (Math.abs(diff(ang(u, v), a)) > w / 2 + s && d > v.r * 1.6)) continue; const tip = h.tip && d > h.tip; if (hurt(v, h.dmg * (tip ? h.tipK || 1.3 : 1), u, { ...h, ang: ang(u, v), tipped: tip })) G.push(v); } return G; },
    /* 刺一条：长 l、半宽 w */
    line(u, a, l, w, h) { const G = [], c = cos(a), s = sin(a); for (const v of E.foes(u)) { if (v.dead) continue; const x = v.x - u.x, y = v.y - u.y, p = x * c + y * s; if (!(p > (h.back ? -h.back - v.r * 0.7 : -8) && p < l + v.r * 0.7 && Math.abs(-x * s + y * c) < w + v.r * 0.8)) continue; const tip = !!h.tip && Math.hypot(x, y) > h.tip; if (hurt(v, h.dmg * (tip ? h.tipK || 1.3 : 1), u, { ...h, ang: h.back ? ang(u, v) : a, tipped: tip })) G.push(v); } return G; }, /* back：身后也打得到多远 */
    /* 一圈。once：同一招里打过的不再打 */
    ring(x, y, r, { u, once, ...h }) { const G = [], c = { x, y }; for (const v of E.foes(u)) { if (v.dead || dist(c, v) > r + v.r * 0.8 || (once && once.has(v))) continue; if (hurt(v, h.dmg, u, { ...h, ang: h.ang ?? ang(c, v) })) G.push(v); if (once) once.add(v); } return G; },
    /* 直着飞的（能躲开） */
    shot(s) { const q = { z: HAND + (s.u ? s.u.z : 0), d: 0, r: 9, hits: new Set(), T: [], ...s }; S.shots.push(q); return q; },
    /* 追着一个人飞的（普攻、塔） */
    bolt(u, v, s) { const q = { z: HAND + (u.z || 0), x: u.x, y: u.y, spd: 900, d: 0, T: [], ...s, u, at: v, ang: ang(u, v) }; S.shots.push(q); return q; },
    zone(z) { z.T = z.t; z.age = 0; z.gap = 0; S.zones.push(z); return z; },
    heal(u, n, by = u) { if (u.dead || !(n > 0)) return; const q = Math.min(n, u.max - u.hp); if (q < 1) return; u.hp += q; if (by.kind === "hero") by.healed += q; if (q > 40 && u.kind === "hero") { u.gainNow = true; if (q > 220 && (u.me || (by.me && by !== u))) E.fx({ t: 0.7, draw: (g, k) => F.heals(g, u.x, u.y, k) }); } },
    shield(u, n, t, end = null, kind = "") { if (u.dead) return; u.shield = Math.min(u.max * 0.7, u.shield + n); u.shieldT = Math.max(u.shieldT, t); u.shieldEnd = end; u.shieldKind = kind; },
    /* 增益：id 一样的刷新时间；st 是加的属性 */
    buff(u, id, t, st = null, x = {}) { if (u.dead || !u.buffs) return; const b = u.buffs[id], same = b && JSON.stringify(b.st) === JSON.stringify(st); u.buffs[id] = { ...x, id, t, T: t, st }; if (!same && st && u.kind === "hero") u.stale = true; },
    slow(v, k, t) { if (v.still || solid(v)) return; if (k >= v.slowK || v.slowT <= 0) v.slowK = k; v.slowT = Math.max(v.slowT, t * (1 - tenOf(v))); },
    stun(v, t, laugh) { stun(v, t, laugh); }, root(v, t) { if (!v.still && !solid(v)) v.rootT = Math.max(v.rootT || 0, t * (1 - tenOf(v))); }, seal(v, t) { if (v.kind === "hero" && !solid(v)) v.sealT = Math.max(v.sealT, t * (1 - tenOf(v))); },
    /* 挑飞：在天上什么都做不了 */
    lift(v, t) { if (v.still || solid(v) || v.big) return; v.airT = Math.max(v.airT || 0, t); v.airM = t; stun(v, t, false, true); },
    burn(v, u, dps, t, ty = "ap") { if (v.still || v.dead) return; if (!v.burns) v.burns = []; const q = v.burns.find((b) => b.u === u && b.ty === ty); if (q) { q.dps = Math.max(q.dps, dps); q.t = Math.max(q.t, t); } else v.burns.push({ u, dps, t, ty, n: 0 }); },
    push(u, a, v) { if (u.still || solid(u) || u.big) return; u.kx = (u.kx || 0) + cos(a) * v; u.ky = (u.ky || 0) + sin(a) * v; },
    /* 只摆动作：T = [多久, 打出去的时候, 收手的时候] */
    act(u, n, T, a) { u.act = { n, T: T[0], A: T[1] / T[0], B: T[2] / T[0], t: 0, k: 0, ang: a }; u.ang = a; },
    /* 冲一段：前面是薄墙、墙后面有地方站，就翻过去；墙太厚就停在墙这边 */
    run(u, a, d, T, q = {}) { let D = d; const ok = (l) => S.M.dist(u.x + cos(a) * l, u.y + sin(a) * l) > 20; if (!ok(d)) { for (D = d; D > 20 && !ok(D); D -= 12); } u.act = null; u.wind = null; u.run = { a, v: D / T, t: 0, T, o: q, hits: new Set(), carry: [], tr: [], ghost: D > 20 }; u.vx = u.vy = 0; if (q.inv) u.inv = Math.max(u.inv, T); if (q.armor) u.armorT = Math.max(u.armorT, T + 0.05); u.ang = a; E.dust(u.x, u.y, 5); },
    dive(u, a, T, end) { u.act = null; u.run = null; u.wind = null; u.dive = { t: 0, T, end, a }; E.dust(u.x, u.y, 8, "#a8764a"); E.burst(u.x, u.y, "#a8764a", 10, 160, 8); E.snd(u)?.burrow(); },
    /* 闪到一个地方。落点站不了人就往回收一点 */
    blink(u, x, y, kind) {
      const x0 = u.x, y0 = u.y, p = { x, y }; for (let i = 0; i <= 12; i++) { p.x = lerp(x, x0, i / 12); p.y = lerp(y, y0, i / 12); if (S.M.dist(p.x, p.y) > 21) break; } S.M.push(p, u.r); u.x = p.x; u.y = p.y; u.kx = u.ky = u.vx = u.vy = 0; u.act = u.run = u.wind = null; u.jumped = true; const c = kind === "water" ? "#7fe4ff" : kind === "robe" ? "#f0c85a" : "#ffd24a", X = p.x, Y = p.y;
      if (kind === "robe") { E.fx({ t: 0.4, draw: (g, k) => { F.robe(g, x0, y0, k); F.robe(g, X, Y, 1 - k * 0.9, k < 0.7 ? 1 : 0); } }); E.snd(u)?.joy("robe"); } else E.fx({ t: 0.45, draw: (g, k) => { F.shock(g, x0, y0, 60, k, c, 9, 34); F.shock(g, X, Y, 64, k, c, 9, 34); } });
      E.fx({ t: 0.32, draw: (g, k) => F.streak(g, x0, y0, X, Y, 24, 22, k, c) }); E.burst(x0, y0, c, 9, 170, 24); E.burst(X, Y, c, 9, 170, 24); if (kind === "water") E.snd(u)?.shoot(null, "pool"); else if (kind !== "robe") E.snd(u)?.joy(kind === "swap" ? "swap" : "blink");
    },
    /* 凯里叫来一个分灵手下 */
    summon(u, max = 3) { if (u.dead || S.mobs.filter((m) => m.owner === u && !m.dead).length >= max) return; const a = rand(0, TAU), hp = 560 + 85 * u.lv + 0.5 * u.st.ap, m = mob("spirit", u.team, u.x + cos(a) * 44, u.y + sin(a) * 44, { owner: u, hp, max: hp, lag: hp, atk: 0, reach: 66, cdT: 0.95, spd: 330, r: 13, def: u.st.def, res: u.st.res, life: 16, gold: 0, xp: 0, ang: u.ang, name: "分灵" }); S.M.push(m, 12); E.burst(m.x, m.y, "#bff0c8", 9, 140, 20); E.snd(u)?.summon(); return m; },
    hurt: (v, d, u, h) => hurt(v, d, u, h), tap: (v, u, a) => { if (!v.dead) struck(v, u, a, 0, false, { src: "cleave", type: "ad" }); } /* 只有样子，不掉血 */, lastHit: (v) => { const s = me().st, d = Math.max(0, (v.def || 0) * (1 - s.penP) - s.pen); return v.hp <= s.atk * (1 + s.amp) * 0.98 * 600 / (600 + d); } /* 我一下普攻能不能收掉它 */, cast: (u, i, a, off) => cast(u, i, a, off), spell: (u, a) => spell(u, a), attack: (u, v) => attack(u, v), use: (u, k) => useItem(u, k), call, cdOf: (u, i) => cdOf(u, i), upgrade: (u, i) => upgrade(u, i), canUp: (u, i) => canUp(u, i), buy: (u, id) => buy(u, id), sell: (u, i) => sell(u, i), recall: (u) => recall(u), goTo: (u, x, y, dt) => goTo(u, x, y, dt), reachOf: (u) => reachOf(u), alivePick
  };
  const tenOf = (v) => (v.st ? v.st.ten : 0), solid = (v) => v.armorT > 0 || v.lockT > 0 || v.clearT > 0;
  const over = (u) => (u.kind === "hero" ? 186 : 96 + (u.r || 0)) + (u.z || 0) + (u.kingT > 0 ? 18 : 0) + (u.marks ? 30 : 0);
  /* 飘着的字互相让开：新数字出来，挨着它的旧字往上让一行 */
  const ROW = 28, wide = (t) => t.t.length * (t.num ? 8 : t.big ? 15 : 10), high = (t) => (t.z + t.push) * 0.55 - t.y * 0.83;
  function spread(q) { let top = high(q), moved = false; for (const t of S.texts.filter((t) => Math.abs(t.x - q.x) < wide(t) + wide(q)).sort((a, b) => high(a) - high(b))) { const d = high(t) - top; if (d <= -ROW) continue; if (d >= ROW) break; if (!q.num || (d < 0 && !moved)) { q.z += (ROW + d) / 0.55; top = high(q); } else { t.push += (ROW - d) / 0.55; top = high(t); moved = true; } } }
  /* 伤害数字：蹦出来先大后小，顺着打的方向抛一道弧线再落下去。普攻小一点，技能大一点，暴击最大、后面垫一颗星芒 */
  /* 颜色（nums.js）：真伤白、重的那一下黄、别的红、全被护盾挡掉淡蓝。一下打掉 6% 的血就放大。lost：扣完护盾真的掉了多少 */
  function number(v, u, n, crit, mine, ty, a = 0, h = {}, lost = n) {
    if (o.sim) return; paid(v, lost); const H = v.kind === "hero", near = (u && u.me) || mine, kind = lost > 0 ? kindOf(h.pure || ty === "true", h.heavy) : "shield", big = n > (H ? v.max : me().max * 1.5) * BIG_MOBA; /* 打小兵、野怪、塔：线按自己的血算，再高一半 */ if (!near && !E.shown(v, me().team)) return;
    const my = (u && u.me ? "my" : "others") + kind, P = v.num || (v.num = {}), q = P[my]; if (q && !crit && !q.crit && S.time - q.at < 0.16 && S.time - q.t0 < 0.7 && q.txt.life > 0) { q.n += n; q.at = S.time; q.txt.t = String(q.n); q.txt.life = Math.max(q.txt.life, q.txt.T * 0.8); q.txt.pop = 0.1; if (big) q.txt.s = Math.max(q.txt.s, 24); if (Math.abs(v.x - q.txt.x) + Math.abs(v.y - q.txt.y) > 60) { q.txt.x = v.x; q.txt.y = v.y; } return; }
    const skill = h.src === 1 || h.src === 2 || h.src === 3, small = h.src === "burn" || h.src === "aura" || h.src === "item" || h.src === "cleave", txt = E.text(v.x + rand(-7, 7), v.y, over(v) - (mine ? 0 : 26), String(n), NUM[kind], false, true); if (!txt) return;
    txt.s = (big ? 26 : crit ? 22 : small ? 13.5 : near ? 17 : 14) * (v.kind === "minion" ? 0.86 : 1); txt.crit = crit; txt.pop = 0.1; txt.T = txt.life = crit ? 0.95 : 0.75; txt.vx = (mine ? -1 : 1) * cos(a) * rand(40, 80); txt.vz = crit ? 210 : 170; P[my] = { t0: S.time, at: S.time, n, txt, crit };
  }
  function call(t, sub = "", c = "#ffffff", T = 2, key = "") { if (key && S.calls.some((q) => q.key === key)) return; S.calls.push({ t, sub, c, life: T, T, key }); if (S.calls.length > 5) S.calls.splice(1, 1); }

  /* ================= 伤害 ================= */
  function stun(v, t, laugh, hard) { if (v.still || solid(v)) return; if (!hard) t *= 1 - tenOf(v); if (v.kind !== "hero" && v.big) t *= 0.4; if (t < 0.1) return; v.stunT = Math.max(v.stunT || 0, t); v.laughT = laugh ? t : 0; v.act = null; v.wind = null; v.queue = null; if (v.run && !v.run.o.armor) v.run = null; if (v.recall) v.recall = 0; }
  /* h：type 哪种伤害（ad 物理、ap 法术、true 真实）、src 哪来的（atk 普攻、1 2 3 技能、item、aura、burn、tower、mob）、ang 从哪个方向打来、
     kb 推多远、stun 晕多久、slow [慢多少, 几秒]、root、seal、lift 挑飞几秒、burn [每秒, 几秒]、mark 点几根蜡烛、crit 能不能暴击、heavy 重。返回有没有打中 */
  function hurt(v, dmg, u, h = {}) {
    if (v.dead || S.over || !(dmg > 0)) return false; const ty = h.type || "ad", H = v.kind === "hero"; if (H && (v.dive || v.inv > 0 || v.rockT > 0 || v.goldT > 0)) return false; if (v.still && h.src !== "atk" && h.src !== "mob" && !h.siege) return false;
    const a = h.ang ?? (u ? ang(u, v) : 0), skill = h.src === 1 || h.src === 2 || h.src === 3, dot = h.src === "burn" || h.src === "aura";
    if (v.still && h.src === "atk" && u && u.kind === "hero") dmg += 0.32 * u.st.ap; /* 法师点塔也有用 */
    const wall = v.guardT > 0 ? v.guardA : v.run && v.run.o.guard ? v.run.a : null; if (wall != null && !dot && h.src !== "tower" && Math.abs(diff(a + Math.PI, wall)) < 1.25) { if (!(v.tipT > S.time)) { v.tipT = S.time + 0.4; E.tag(v, "挡住", "#ffe3a0"); } E.burst(v.x + cos(wall) * 40, v.y + sin(wall) * 40, "#ffe9b8", 5, 160, 26); E.snd(v)?.block(); return false; }
    let crit = false; if (u && u.kind === "hero") { const s = u.st; if (h.crit && s.crit > 0 && Math.random() < s.crit) { crit = true; dmg *= 1.75 + s.critD; } if (!h.raw) { dmg *= (1 + s.amp) * (u.K.mul ? u.K.mul(E, u, v, h) : 1) * (u.me && !o.auto ? 1 : u.L.pow); for (const f of u.hook.mul) dmg *= f(E, u, v, h); } if (v.kind === "beast") dmg *= 1 + (u.hunt || 0); }
    h.type = ty; h.dmg = dmg; h.ang = a; h.crit2 = crit; const raw = dmg; if (H && v.K.hurt && v.K.hurt(E, v, h, u) === false) return false; if (H && !dot) for (const f of v.hook.hurt) f(E, v, h, u); dmg = h.pure ? Math.max(raw, h.dmg) * (H ? tankMul(v.char, h) : 1) : h.dmg; /* pure：真伤（岩谷），少掉血的、护盾都不算 */
    if (ty !== "true") { const s = u && u.st, base = Math.max(0, (H ? v.st[ty === "ad" ? "def" : "res"] : v[ty === "ad" ? "def" : "res"] || 0)), d = Math.max(0, base * (1 - (s ? s[ty === "ad" ? "penP" : "mpenP"] : 0)) - (s ? s[ty === "ad" ? "pen" : "mpen"] : 0)); dmg *= 600 / (600 + d); } if (H) dmg *= 1 - clamp(v.st.dr || 0, -0.5, h.pure ? 0 : 0.7); if (v.still) dmg *= (v.safe ? 0.12 : v.lone ? 0.42 : 1) * (1 + 0.2 * Math.max(0, mins() - 8)); /* 8 分钟以后塔一分钟比一分钟脆，免得拖太久 */ dmg *= rand(0.98, 1.02);
    let n = Math.max(1, Math.round(dmg)); const all = n; if (H && !h.pure) { if (ty === "ap" && v.magic > 0) { const q = Math.min(v.magic, n); v.magic -= q; n -= q; } if (v.shield > 0 && n > 0) { const q = Math.min(v.shield, n); v.shield -= q; n -= q; if (v.shield <= 0) { v.shield = 0; v.shieldEnd = null; E.snd(v)?.shieldBreak(); E.burst(v.x, v.y, "#ffffff", 8, 200, 30); } } }
    v.hp -= n; if (v.lockT > 0 && v.hp < 1 && !h.noLock) v.hp = 1; if (H) v.taken += all; v.hurtAt = S.time; if (v.shakeT != null) v.shakeT = 0.12; if (v.recall && !dot) v.recall = 0;
    if (u && u.kind === "hero") { v.hitBy.set(u.id, S.time); u.hitAt = S.time; if (H) { u.dealt += all; u.aggro = S.time + 2.2; u.heroAt = S.time; v.heroAt = S.time; v.hurtBy = u; } if (h.src === "atk" && u.st.ls > 0) suck(u, all * u.st.ls * (v.still ? 0 : 1)); else if (skill && (u.st.sv > 0 || (ty === "ad" && u.st.ls > 0))) suck(u, all * (ty === "ap" ? u.st.sv : u.st.ls * 0.4) * (H ? 1 : 0.4)); }
    if (!dot) {
      if (H) v.seenT = Math.max(v.seenT, 1); if (h.kb) E.push(v, a, h.kb); if (h.lift) E.lift(v, h.lift); if (h.stun) stun(v, h.stun, h.laugh); if (h.slow) E.slow(v, h.slow[0], h.slow[1]); if (h.root) E.root(v, h.root); if (h.seal) E.seal(v, h.seal); if (h.burn && u) E.burn(v, u, h.burn[0], h.burn[1], ty); if (h.mark && H) { v.marks = Math.min(5, (v.marks || 0) + h.mark); v.markT = 8; }
      struck(v, u, a, all, crit, h);
      if (u && u.kind === "hero") { if (h.src === "atk") { for (const f of u.hook.hit) f(E, u, v, h); if (u.buffs.fire && !v.still) { E.burn(v, u, 26 + 9 * u.lv, 3, "true"); E.slow(v, u.K.far ? 0.14 : 0.24, 1.6); } } else if (skill) for (const f of u.hook.skill) f(E, u, v, h); if (u.K.deal) u.K.deal(E, u, v, h); }
    }
    if (u && v.kind === "beast") rouse(v, u); if ((u && u.me) || H) number(v, u, all, crit, v.me, ty, a, h, n); if (v.still && v.team === me().team && u && S.time - v.warn > 9) { v.warn = S.time; if (u.kind === "hero") call(v.kind === "core" ? "水晶在挨打" : "灯塔在挨打", "", "#ffb0a0", 1.2, "warn"); }
    if (v.hp <= 0) die(v, u, h); return true;
  }
  /* 打中那一帧该有的全在这里，保证同时发生：闪白、往后一仰、顺着方向的火花、镜头顶一下、声音。只管样子，不改输赢。不顿帧、不慢放（站长要流畅） */
  function struck(v, u, a, n, crit, h) {
    if (o.sim || !V || !V.near(v.x, v.y)) return; const H = v.kind === "hero", mob = h.src === "mob", tower = h.src === "tower", mine = !!u && (u.me || !!(u.owner && u.owner.me)); if (mob && !u.big && !H) { v.flashT = 0.06; if (Math.random() < 0.5) E.chips(v.x, v.y, a, v.still ? "#d8dff0" : "#ffffff", 2, 150); if (u.reach < 200 || v.still) E.snd(v)?.clack(); return; } /* 小兵互相打：轻轻带过 */
    let p = h.src === "atk" ? 0.5 : h.src === 3 ? 1.05 : h.src === 1 || h.src === 2 ? 0.75 : tower ? 1.25 : h.src === "spell" ? 0.95 : mob ? (u && u.big ? 1.1 : u && u.c === "siege" ? 0.8 : 0.3) : 0.36; if (h.heavy) p += 0.25; if (crit) p += 0.35; if (H && n > v.max * 0.1) p += 0.2; p = Math.min(1.4, p);
    if (v.fxAt === S.tick && p <= v.fxP) return; v.fxAt = S.tick; v.fxP = p; v.flashT = 0.06 + 0.05 * p; const q = v.hitFx; if (!q || S.time - q.t > 0.06 || p >= q.p) v.hitFx = { t: S.time, a, p };
    const K = u && u.K, kind = tower || (u && u.big) ? "bash" : mob ? (u.reach > 200 ? "magic" : "cut") : h.src === "atk" || h.type !== "ap" ? (K && K.blow) || "cut" : "magic", c = tower ? (u && u.team === me().team ? "#8fd0ff" : "#ff9a5a") : u && u.char ? u.char.colors.glow : "#ffe0b0", z = v.still ? 66 : v.big ? 62 : HAND + 5 + (v.z || 0), X = v.x - cos(a) * v.r * 0.55, Y = v.y - sin(a) * v.r * 0.55 + 8, sd = S.tick;
    E.fx({ t: 0.17 + 0.13 * p, draw: (g, k) => Z.impact(g, X, Y, z, a, k, c, p, kind, sd) }); E.chips(X, Y, v.still ? a + Math.PI : a, v.still ? "#d8dff0" : c, Math.round(2 + 4 * p), 190 + 110 * p, z); if (p > 0.9) E.dust(v.x + cos(a) * 14, v.y + sin(a) * 14, 2);
    if (mine) E.kick(a, h.src === "atk" && p < 0.75 ? 1.5 : 2 + 5 * (p - 0.4)); if (v.me) { E.kick(a, 2.5 + clamp(26 * n / v.max, 0, 9)); if (p >= 1) S.shake = Math.max(S.shake, 5); S.red = Math.min(1, S.red + clamp(n / v.max * 5, 0.05, 0.55)); }
    if (mine || v.me || H || (u && u.kind === "hero")) E.snd(v)?.hit(kind, p, H ? v.char.id : v.still ? "tower" : v.kind); if (v.me && n > v.max * 0.03) tone(0.8)?.hurt(n / v.max);
  }
  /* 回血（绿）：吸血、泉水、装备……没跳过数字的记着账，这里补。平时自己慢慢长的那点不跳（tickHero 里跳过），不然一直在冒字 */
  function settle(dt) { if (o.sim) return; for (const u of S.units) owed(u, dt, (n, kind) => { n = Math.round(n); if (n < 1 || (u.dead && kind === "heal") || !V || !V.near(u.x, u.y) || !(u.me || E.shown(u, me().team))) return; const t = E.text(u.x + rand(-7, 7), u.y, over(u), (kind === "heal" ? "+" : "") + n, NUM[kind], false, true); t.s = u.me ? 16.5 : 13.5; t.pop = 0.1; }); }
  const suck = (u, n) => { if (n >= 1 && u.hp < u.max && !u.dead) { const q = Math.min(n, u.max - u.hp); u.hp += q; u.healed += q; } };

  /* ================= 金币、经验、升级 ================= */
  /* 给金币。from：从谁身上掉的（那儿蹦出「+金币」，几枚金币飞到我身上）；true：全队都有的，写在我头上；part：没补到刀分到的那点 */
  function pay(u, n, from, part) {
    u.gold += n; u.earned += n; S.gold[u.team] += n; if (!from || !u.me || o.sim || n < 5) return; const at = from === true ? u : from, t = E.text(at.x, at.y, from === true ? 150 : over(at) + 6, `+${Math.round(n)}`, part ? "#d9c78a" : "#ffe14a", false, true); t.coin = true; t.s = part ? 12.5 : n > 100 ? 23 : 18; t.vx = 0; t.vz = 120; t.pop = 0.1; t.T = t.life = part ? 0.7 : 1.15; if (part) return;
    if (from === true) { tone(0.8)?.coin(3); return; } const k = Math.min(9, 2 + Math.round(n / 28)); for (let i = 0; i < k; i++) { const a = rand(0, TAU), v = rand(50, 130); S.coins.push({ x: at.x, y: at.y, z: 26, vx: cos(a) * v, vy: sin(a) * v, vz: rand(230, 330), sp: rand(0, 6), s: 0.85, t: 0, hop: 0.3 + i * 0.045, u, i }); } tone(0.9)?.coin(0);
  }
  function learn(u, n) { if (u.lv >= LVMAX) return; u.xp += n; while (u.lv < LVMAX && u.xp >= need(u.lv)) { u.xp -= need(u.lv); u.lv++; u.pts++; recalc(u); if (u.me) { E.tag(u, `升到 ${u.lv} 级`, "#8fe8ff", true); tone()?.level(); } if (V && V.near(u.x, u.y)) E.fx({ t: u.me ? 0.85 : 0.6, draw: (g, k) => Z.levelUp(g, u.x, u.y, k) }); } }
  const canUp = (u, i) => u.pts > 0 && (i === 2 ? u.sk[2] < 3 && u.lv >= ULT_AT[u.sk[2]] : u.sk[i] < 6 && u.sk[i] < Math.ceil(u.lv / 2) + 1);
  function upgrade(u, i) { if (!canUp(u, i)) return false; u.pts--; u.sk[i]++; if (u.me) tone()?.confirm(); return true; }
  /* 附近的英雄分经验；补刀的人拿全部金币，没人补刀就分四成 */
  function loot(v, u) {
    const near = S.units.filter((q) => !q.dead && q.team !== v.team && dist(q, v) < 950), L5 = u && u.kind === "hero" ? near.filter((q) => q.team === u.team) : near.filter((q) => v.team >= 0), k = [0, 1, 0.66, 0.5, 0.42, 0.36][L5.length] || 0.36; for (const q of L5) learn(q, v.xp * k * (v.kind === "beast" && q.hunt ? 1.2 : 1));
    if (!v.gold) return; if (u && u.kind === "hero") { const g = v.gold * (v.kind === "beast" && u.hunt ? 1.2 : 1); pay(u, g, v); u.cs++; for (const q of L5) if (q !== u && q.share) pay(q, v.gold * 0.5); } else if (v.kind === "minion") for (const q of L5) pay(q, v.gold * (q.share ? 0.5 : 0.4) / Math.max(1, L5.filter((z) => !z.share).length || 1), v, true);
  }

  /* ================= 倒下 ================= */
  const teamName = (t) => (t === me().team ? "我方" : "敌方"), tint = (t) => (t === me().team ? "#8fd0ff" : "#ff9a8c");
  function die(v, u, h) {
    if (v.dead) return; if (v.kind === "hero") { if (v.K.down && v.K.down(E, v)) return; for (const f of v.hook.down) if (f(E, v)) return; if (v.spare) { v.hp = Math.round(v.max * v.spare); v.spare = 0; v.inv = 0.9; v.stunT = 0; v.burns = []; E.tag(v, "站起来了", "#7fc4ff", true); E.fx({ t: 0.8, draw: (g, k) => { F.beam(g, v.x, v.y, 36, k, "#7fc4ff"); F.shock(g, v.x, v.y, 120, k, "#ffffff", 12, 30); } }); E.snd(v)?.revive(); return; } }
    v.dead = true; v.hp = 0; v.deadT = 0; v.burns = [];
    const by = u && u.kind === "hero" ? u : (() => { let b = null, bt = S.time - 9; for (const [id, t] of v.hitBy) if (t > bt) { bt = t; b = S.units[id]; } return v.kind === "hero" || v.kind === "tower" ? b : null; })();
    if (v.kind === "minion") { const H = u && u.kind === "hero"; loot(v, H ? u : null); if (o.sim || !V.near(v.x, v.y)) return; const a = h && h.ang != null ? h.ang : 0, c = v.team === me().team ? "#8fc8ff" : "#ff8a7a"; if (H) { const p = h.heavy || h.crit2 || h.src === 3 ? 1.35 : 1; v.toss = { x: cos(a) * 330 * p, y: sin(a) * 330 * p, z: 270 * p }; v.flashT = 0.07; E.chips(v.x, v.y, a, c, 9, 300, 22, 1.9); E.fx({ t: 0.32, draw: (g, k) => F.shock(g, v.x, v.y, 46, k, u.me ? "#ffe27a" : c, 7, 0) }); E.snd(v)?.slay(u.me, v.c); } else E.burst(v.x, v.y, c, 6, 150, 20); return; }
    if (v.kind === "spirit") { E.burst(v.x, v.y, "#cfffe0", 8, 150, 24); return; }
    if (v.kind === "beast") { fell(v, by || u); return; }
    if (v.kind === "tower") { topple(v, by); return; }
    if (v.kind === "core") { E.shake(v, 18, 9000); E.fx({ t: 1.4, draw: (g, k) => { F.shock(g, v.x, v.y, 420, k, "#ffffff", 26, 90); F.beam(g, v.x, v.y, 80, k, v.team ? "#ff8a6a" : "#7fc8ff"); } }); E.burst(v.x, v.y, "#ffffff", 60, 520, 60); E.snd(null)?.collapse(); finish(1 - v.team, v); return; }
    /* 英雄 */
    const T = S.time, c = v.char.colors.glow; v.deaths++; v.lives++; v.act = v.run = v.dive = v.wind = null; v.cane = null; v.recall = 0; v.marks = 0; v.buffs = Object.fromEntries(Object.entries(v.buffs).filter(([, b]) => b.t > 1e6)); v.stale = true; v.k = {}; v.shield = v.magic = 0; for (const k of DOWN) if (k !== "spellCd") v[k] = 0; v.wait = Math.min(34, 4.5 + v.lv * 1.15 + Math.max(0, mins() - 6) * 1.2); for (const m of S.mobs) if (m.owner === v) { m.dead = true; m.deadT = 0; }
    const A = h && h.ang != null ? h.ang : v.ang + Math.PI; v.kx = cos(A) * 330; v.ky = sin(A) * 330; E.burst(v.x, v.y, c, 18, 280, 30); E.chips(v.x, v.y, A, "#ffffff", 10, 380, 34, 1.6); E.dust(v.x, v.y, 7); E.fx({ t: 0.6, draw: (g, k) => F.shock(g, v.x, v.y, 110, k, c, 14, 56) }); E.snd(v)?.fall(v.char.id); const foe = 1 - v.team; S.kills[foe]++;
    const help = [...v.hitBy].filter(([id, t]) => T - t < 9 && S.units[id].team !== v.team && S.units[id] !== by).map(([id]) => S.units[id]); v.hitBy.clear(); const bounty = 1 + Math.min(1.4, v.streak * 0.18) - Math.min(0.45, Math.max(0, v.lost - 1) * 0.12); v.lost++; const ended = v.streak; v.streak = 0;
    if (by) { by.kills++; by.streak++; by.lost = 0; by.multi = T - by.multiAt < 11 ? by.multi + 1 : 1; by.multiAt = T; pay(by, GOLD.kill * bounty, v); if (by.me) { E.fx({ t: 0.7, draw: (g, k) => Z.triumph(g, v.x, v.y, k) }); E.kick(ang(by, v), 9); } learn(by, (120 + 34 * v.lv) * (help.length ? 0.7 : 1)); if (by.K.kill) by.K.kill(E, by, v); }
    for (const q of help) { q.assists++; pay(q, GOLD.assist * bounty / Math.sqrt(help.length), q.me); learn(q, (120 + 34 * v.lv) * 0.5 / Math.sqrt(help.length)); }
    S.feed.push({ a: by, b: v, t: 6, h: u && u.kind !== "hero" && !by ? (u.kind === "tower" ? "灯塔" : u.kind === "core" ? "水晶" : u.name || "小兵") : "" }); if (by) {
      const n = by.multi, col = tint(by.team), W = ["", "", "双杀", "三杀", "四杀", "五杀"][Math.min(5, n)]; const duel = (t, sub, T, big) => { if (big) for (let i = S.calls.length - 1; i >= 0; i--) if (S.calls[i].a && !S.calls[i].big) S.calls.splice(i, 1); /* 大的来了，还没播完的小横幅让开 */ call(t, sub, col, T); const q = S.calls[S.calls.length - 1]; if (q && q.t === t) Object.assign(q, { a: by, b: v, help: help.slice(0, 3), big }); }, wipe = !S.units.some((q) => q.team === v.team && !q.dead), S5 = STREAK[Math.min(by.streak, 7)];
      if (!S.first) { S.first = true; pay(by, 100); duel("首杀", `${by.name} 击倒 ${v.name}`, 2.4, 1); } else if (W) duel(W, by.name, n > 3 ? 2.8 : 2.3, n); else if (ended >= 3) duel("终结", `${by.name} 终结了 ${v.name} 的 ${ended} 连杀`, 2.2, 1); else if (by.streak >= 3) duel(S5, `${by.name} ${by.streak} 连杀`, 2.1, 1); else if (by.me || v.me || S.calls.filter((q) => q.a).length < 2) duel(by.me ? `击倒 ${v.name}` : v.me ? `被 ${by.name} 击倒` : `${by.name} 击倒 ${v.name}`, "", by.me || v.me ? 1.7 : 1.3, 0);
      tone(by.me || v.me ? 1 : 0.6)?.kill(by.team === me().team, by.me, wipe ? 6 : S.first && S.kills[0] + S.kills[1] === 1 ? 1.5 : n); if (wipe) call("团灭", `${teamName(v.team)}全倒下了`, col, 2.6); } if (v.me) tone()?.die();
  }
  /* 塔倒了 */
  function topple(v, by) {
    const t = 1 - v.team; S.towers[t]++; if (by) by.towers++; for (const q of S.units) if (q.team === t) { pay(q, GOLD.tower + (q === by ? GOLD.near : 0), q.me); learn(q, 60); } S.M.rocks = S.M.rocks.filter((r) => r.q !== v); S.M.recut(); E.shake(v, 9, 1200); E.burst(v.x, v.y, "#ffe59a", 20, 320, 90); E.fx({ t: 1.5, draw: (g, k) => Z.crumble(g, v.x, v.y, k) }); E.later(null, 0.78, () => { E.shake(v, 15, 1200); E.fx({ t: 1.1, draw: (g, k) => { F.shock(g, v.x, v.y, 280, k, "#ffd24a", 20, 56); F.cracks(g, v.x, v.y, 180, k, 12); Z.crumble(g, v.x, v.y, k); } }); }); /* 先晃着往下塌，0.8 秒整座砸到地上 */ E.snd(v)?.collapse(); if (dist(v, me()) > 760) tone(0.4)?.collapse(); const n = { top: "上路", mid: "中路", bot: "下路" }[v.lane]; call(`${teamName(t)}推掉了灯塔`, `${n}${["一", "二", "高地"][v.tier - 1]}塔${by ? " · " + by.name : ""}`, tint(t), 2.2);
    if (v.tier === 3) call(`${n}出影兵了`, `${teamName(t)}这条路的小兵变强`, tint(t), 2);
  }

  /* ================= 小兵和野怪 ================= */
  function mob(kind, team, x, y, q) { const m = { kind, team, x, y, z: 0, ang: 0, vx: 0, vy: 0, kx: 0, ky: 0, r: 15, hp: 1, max: 1, lag: 1, def: 0, res: 0, gold: 0, xp: 0, atk: 10, reach: 60, cdT: 1, atkT: rand(0, 0.5), wind: -1, tgt: null, look: rand(0, 0.3), dead: false, deadT: 0, spawn: 0.35, stunT: 0, slowT: 0, slowK: 0, rootT: 0, airT: 0, flashT: 0, vis: [-9, -9], hitBy: new Map(), burns: [], buffs: {}, sight: 620, life: 1e9, bob: rand(0, 6), hurtAt: -99, ...q }; S.mobs.push(m); return m; }
  function wave() {
    S.wave++; const T = mins(); for (const k of ["top", "mid", "bot"]) for (const t of [0, 1]) {
      const open = !S.still.some((w) => w.kind === "tower" && w.team !== t && w.lane === k && w.tier === 3 && !w.dead), omen = S.omen[t] > S.time, list = [["melee", 0, -52], ["melee", 0, 0], ["melee", 0, 52], ["ranged", 92, -36], ["ranged", 92, 36]]; /* [谁, 落后多远, 偏路中间多少]：三个近战并排走在前面 */ if (S.wave % WAVE.siege === 0) list.push(["siege", 58, 0]); if (open || omen) list.push(["super", -56, 0]);
      list.forEach(([c, lag, off]) => { const D = MOB[c], hp = D.hp + D.hpM * T, s = 430 - lag, [x0, y0] = S.M.laneAt(k, s, t), [x1, y1] = S.M.laneAt(k, s + 40, t), l = hyp(x1 - x0, y1 - y0) || 1, x = x0 - (y1 - y0) / l * off, y = y0 + (x1 - x0) / l * off; mob("minion", t, x, y, { c, lane: k, s, off, hp, max: hp, lag: hp, atk: D.atk + D.atkM * T, reach: D.r, cdT: D.cd, spd: D.spd, gold: D.gold * (1 + 0.03 * T), xp: D.xp * (1 + 0.04 * T), r: D.size, def: 20 + 5 * T, res: 20 + 5 * T, shade: omen || c === "super", name: "小兵", ang: t ? 2.4 : -0.8 }); });
    } if (S.wave === 1) { call("小兵出发", "", "#ffe27a", 1.4); tone()?.go(); }
  }
  const CAMP = { buff: [["frost"], ["stone"]], pack: [["hound", "hound", "hound"], ["crow", "crow", "crow"]], guard: [["brute"], ["spider"]], crab: [["wisp"], ["wisp"]], tide: [["tide"], ["tide"]], shadow: [["shadow"], ["shadow"]] };
  function fill(c) { /* 一窝野怪出来 */
    const L5 = CAMP[c.kind][c.wing], T = mins(); c.n++; c.live = L5.map((k, i) => { const D = BEAST[k], a = i * TAU / L5.length + 0.6, d = L5.length > 1 ? 52 : 0, hp = D.hp + D.hpM * T; return mob("beast", -1, c.x + cos(a) * d, c.y + sin(a) * d, { c: k, camp: c, home: [c.x + cos(a) * d, c.y + sin(a) * d], hp, max: hp, lag: hp, atk: D.atk + D.atkM * T, reach: D.r, cdT: D.cd, spd: 250, gold: D.gold * (1 + 0.03 * T), xp: D.xp * (1 + 0.05 * T), r: D.size, def: 60 + 6 * T, res: 60 + 6 * T, big: D.size > 40, name: D.name, ang: 1.6, spawn: 0.6, sight: 0, foe: null, foeAt: -99, hits: 0 }); });
    if (c.kind === "tide" || c.kind === "shadow") { call(`${BEAST[c.kind].name}出来了`, c.kind === "tide" ? "在河的下半段，打掉全队更强" : "在河的上半段，打掉小兵变强", "#d8b0ff", 2.2); tone(0.7)?.night(); }
  }
  /* 野怪挨打了：一窝一起还手 */
  function rouse(v, u) { const c = v.camp; for (const m of c.live) if (!m.dead) { if (!m.foe || m.foe.dead || dist(m, m.foe) > 500 || Math.random() < 0.08) m.foe = u.kind === "spirit" ? u.owner : u; m.foeAt = S.time; } }
  function fell(v, u) {
    const c = v.camp, t = u ? u.team : -1; E.burst(v.x, v.y, "#d8c0ff", 14, 220, 26); loot(v, u && u.kind === "hero" ? u : null); if (!o.sim && V.near(v.x, v.y)) { const a = v.hitFx ? v.hitFx.a : 0; if (!v.big) v.toss = { x: cos(a) * 230, y: sin(a) * 230, z: 240 }; E.chips(v.x, v.y, a, "#d8c0ff", 10, 300, 26, 1.9); E.fx({ t: v.big ? 0.8 : 0.36, draw: (g, k) => F.shock(g, v.x, v.y, v.big ? 240 : 58, k, "#d8c0ff", v.big ? 18 : 8, v.big ? 40 : 0) }); if (v.big) { E.shake(v, 12, 900); E.snd(v)?.collapse(); } else E.snd(v)?.slay(!!(u && u.me)); } if (c.live.some((m) => !m.dead)) return; c.next = S.time + BEAST[v.c].back; if (t < 0) return; if (u.hook) for (const f of u.hook.camp) if (BEAST[v.c].size > 20) f(E, u);
    if (v.c === "frost") { E.buff(u, "frost", 85, { cdr: 0.15, reg: 60 }); E.tag(u, "霜灯", "#8fe0ff", true); } else if (v.c === "stone") { E.buff(u, "fire", 85, { atk: 12 + 2 * u.lv }); E.tag(u, "烈灯", "#ff9a5a", true); } else if (v.c === "wisp") E.buff(u, "swift", 45, { spdP: 0.1 });
    else if (v.c === "tide") { S.lastTide = t; for (const q of S.units) if (q.team === t) { pay(q, 130, q.me); learn(q, 130); E.buff(q, "tide", 100, { amp: 0.08, reg: 110 }); } call(`${teamName(t)}打掉了唤潮者`, "全队伤害多 8%，回血更快", tint(t), 2.4); tone()?.[t === me().team ? "roundWin" : "roundLose"](); }
    else if (v.c === "shadow") { S.omen[t] = S.time + 95; for (const q of S.units) if (q.team === t) { pay(q, 160, q.me); learn(q, 170); E.buff(q, "shadow", 95, { amp: 0.12, spdP: 0.06 }); } call(`${teamName(t)}打掉了长夜之影`, "三条路都出影兵，全队更强", tint(t), 2.6); tone()?.[t === me().team ? "roundWin" : "roundLose"](); }
  }
  /* 小兵打谁：近处的兵 → 正在打我们英雄的人 → 塔 → 近处的英雄 */
  function aimMob(m) {
    let b = null, bs = 1e9; const R = Math.max(m.reach + 40, 330); for (const v of S.mobs) { if (v.team === m.team || v.dead || v.team < 0 || v.spawn > 0.2) continue; const d = dist(m, v); if (d < R && d < bs) { bs = d; b = v; } } for (const v of S.units) { if (v.team === m.team || !alivePick(v) || !E.shown(v, m.team)) continue; const d = dist(m, v); if (d < R && v.aggro > S.time) { const s = d - 260; if (s < bs) { bs = s; b = v; } } else if (d < 240 && !b) { bs = d + 400; b = v; } }
    if (!b || b.kind === "hero") for (const v of S.still) { if (v.team === m.team || v.dead) continue; const d = dist(m, v) - v.r; if (d < R && !(b && b.aggro > S.time)) { b = v; break; } } return b;
  }
  function tickMob(m, dt) {
    if (m.lag < m.hp || S.time - m.hurtAt > 0.16) m.lag += (m.hp - m.lag) * Math.min(1, dt * 11); if (m.dead) { m.deadT += dt; m.flashT = Math.max(0, m.flashT - dt); if (m.toss) { const q = m.toss; m.x += q.x * dt; m.y += q.y * dt; m.z = Math.max(0, m.z + q.z * dt); q.z -= 900 * dt; q.x *= 1 - 1.6 * dt; q.y *= 1 - 1.6 * dt; } return; } if (m.spawn > 0) m.spawn -= dt; for (const k of ["stunT", "slowT", "rootT", "flashT", "airT", "atkT"]) if (m[k] > 0) m[k] -= dt; burnTick(m, dt); if (m.dead) return; if (m.slowT <= 0) m.slowK = 0; m.z = m.airT > 0 ? Math.max(0, 80 * sin(Math.PI * clamp(1 - m.airT / (m.airM || 1), 0, 1))) : 0;
    if (m.kx || m.ky) { m.x += m.kx * dt; m.y += m.ky * dt; const e = Math.exp(-6 * dt); m.kx *= e; m.ky *= e; if (hyp(m.kx, m.ky) < 8) m.kx = m.ky = 0; S.M.push(m, m.r, true); } if (S.over) { m.vx = m.vy = 0; return; }
    if (m.stunT > 0) { m.wind = -1; m.vx = m.vy = 0; return; } if ((m.life -= dt) <= 0) { m.dead = true; m.deadT = 0; return; }
    if (m.kind === "beast") { beastMind(m, dt); return; } if ((m.look -= dt) <= 0) { m.look = 0.28; m.tgt = m.kind === "spirit" ? spiritAim(m) : aimMob(m); } let t = m.tgt; if (t && (t.dead || t.team === m.team || (t.kind === "hero" && (!alivePick(t) || !E.shown(t, m.team))))) t = m.tgt = null;
    if (m.wind >= 0) { swing(m, t, dt); return; } if (t) { const d = dist(m, t) - t.r; if (d <= m.reach) { m.vx = m.vy = 0; m.ang = ang(m, t); if (m.atkT <= 0) m.wind = 0; return; } step(m, t.x, t.y, dt); return; }
    if (m.kind === "spirit") { const u = m.owner, a = u.ang + Math.PI + (m.slot - 1) * 0.9, x = u.x + cos(a) * 56, y = u.y + sin(a) * 56; if (hyp(x - m.x, y - m.y) > 16) step(m, x, y, dt); else m.vx = m.vy = 0; if (dist(m, u) > 900) { m.x = u.x; m.y = u.y; } return; }
    if (m.go && (m.goT -= dt) > 0) { step(m, m.go[0], m.go[1], dt); return; } m.goT = 0.12;
    const [s, off] = S.M.laneOf(m.lane, m.x, m.y, m.team); m.s = s; const [a, b] = S.M.laneAt(m.lane, s + 90, m.team), [c, d] = S.M.laneAt(m.lane, s + 130, m.team), l = hyp(c - a, d - b) || 1, w = off > 240 ? 0 : m.off; m.go = [a - (d - b) / l * w, b + (c - a) / l * w]; step(m, m.go[0], m.go[1], dt);
  }
  function step(m, x, y, dt) { const a = Math.atan2(y - m.y, x - m.x), v = m.rootT > 0 ? 0 : m.spd * (1 - m.slowK); m.vx = cos(a) * v; m.vy = sin(a) * v; m.x += m.vx * dt; m.y += m.vy * dt; m.ang += clamp(diff(a, m.ang), -9 * dt, 9 * dt); S.M.push(m, m.r); }
  const HITAT = 0.3; /* 小兵、野怪抬手多久打出去 */
  function swing(m, t, dt) {
    const w0 = m.wind; m.wind += dt; m.vx = m.vy = 0; if (t) m.ang += clamp(diff(ang(m, t), m.ang), -8 * dt, 8 * dt); if (w0 < HITAT && m.wind >= HITAT) { m.atkT = m.cdT; if (t && !t.dead && dist(m, t) - t.r < m.reach + 60) { const far = m.reach > 200, k = t.still ? (m.c === "siege" ? 2.6 : 1) : t.kind === "hero" ? 0.75 : 1, h = { src: "mob", type: m.kind === "spirit" ? "ap" : "ad" }; if (m.kind === "spirit") { const u = m.owner; hurt(t, (34 + 7 * u.lv + 0.3 * u.st.ap + 0.12 * u.st.atk) * (u.kingT > 0 ? 1.6 : 1) * (t.still ? 0.4 : 1), u, { type: "ap", src: "item" }); m.atkT = m.cdT * (u.kingT > 0 ? 0.6 : 1); }
      else if (far) E.bolt(m, t, { spd: m.c === "siege" ? 520 : 640, r: m.c === "siege" ? 10 : 6, z: 34, look: m.c === "siege" ? "ball" : "spark", hit: () => hurt(t, m.atk * k, m, h) }); else hurt(t, m.atk * k, m, h); if (!far && V && V.near(m.x, m.y)) E.snd(m)?.swing(false, "kairi"); } } if (m.wind > HITAT + 0.22) m.wind = -1;
  }
  function spiritAim(m) { const u = m.owner; if (u.dead) { m.dead = true; m.deadT = 0; return null; } m.slot = S.mobs.filter((q) => q.owner === u && !q.dead).indexOf(m); if (u.tgt && !u.tgt.dead && dist(u, u.tgt) < 460) return u.tgt; let b = null, bd = 380; for (const v of E.foes(u)) { if (v.dead || (v.kind === "beast" && !(v.foeAt > S.time - 3))) continue; const d = dist(u, v) - (v.kind === "hero" ? 120 : 0); if (d < bd && E.shown(v, u.team)) { bd = d; b = v; } } return b; }
  /* 野怪：平时站着；挨打了还手，追出去太远就回窝 */
  function beastMind(m, dt) {
    const [hx, hy] = m.home, back = hyp(m.x - hx, m.y - hy), t = m.foe; if (m.c === "wisp") { if (m.foeAt > S.time - 4 && t && !t.dead) { const a = ang(t, m) + 0.6 * sin(S.time + m.bob); step(m, m.x + cos(a) * 90, m.y + sin(a) * 90, dt); if (back > 620) m.foeAt = -9; } else if (back > 90) step(m, hx, hy, dt); else m.vx = m.vy = 0; return; }
    const leash = m.big ? 300 : 460; if (t && !t.dead && alivePick(t) && back < leash && dist(m, t) < 620 && S.time - m.foeAt < 7) { const d = dist(m, t) - t.r - m.r * 0.6; if (m.wind >= 0) { const w0 = m.wind; swingBeast(m, t, dt, w0); return; } if (d <= m.reach * 0.86) { m.vx = m.vy = 0; m.ang += clamp(diff(ang(m, t), m.ang), -7 * dt, 7 * dt); if (m.atkT <= 0) m.wind = 0; } else step(m, t.x, t.y, dt); return; }
    m.foe = null; m.wind = -1; if (m.hp < m.max) m.hp = Math.min(m.max, m.hp + m.max * (back > 40 || S.time - m.foeAt > 8 ? 0.16 : 0) * dt); if (back > 14) step(m, hx, hy, dt); else m.vx = m.vy = 0;
  }
  function swingBeast(m, t, dt, w0) {
    m.wind += dt; m.vx = m.vy = 0; const at = m.big ? 0.5 : HITAT; if (w0 < at && m.wind >= at) { m.atkT = m.cdT; m.hits++; if (m.big) { const third = m.hits % 3 === 0, R = third ? 230 : 150, x = m.x + cos(m.ang) * 80, y = m.y + sin(m.ang) * 80, c = m.c === "tide" ? "#6fdcf4" : "#a86aff"; for (const v of S.units) if (!v.dead && hyp(v.x - x, v.y - y) < R + v.r) hurt(v, m.atk * (third ? 1.3 : 0.9), m, { src: "mob", type: third ? "ap" : "ad", slow: third ? [0.35, 1.2] : null }); E.fx({ t: 0.5, draw: (g, k) => { F.shock(g, x, y, R, k, c, 14, 34); F.cracks(g, x, y, R * 0.8, k, 9); } }); E.shake({ x, y }, 5, 420); E.snd(m)?.land(true); } else if (m.reach > 200) E.bolt(m, t, { spd: 560, r: 7, z: 40, look: "feather", hit: () => hurt(t, m.atk, m, { src: "mob" }) }); else hurt(t, m.atk, m, { src: "mob" }); }
    if (m.wind > at + 0.3) m.wind = -1;
  }
  function burnTick(v, dt) { if (!v.burns.length) return; for (const b of v.burns) { b.t -= dt; if ((b.n += dt) >= 0.5) { b.n -= 0.5; hurt(v, b.dps * 0.5, b.u, { src: "burn", type: b.ty, raw: true }); if (v.dead) return; } } v.burns = v.burns.filter((b) => b.t > 0); }

  /* ================= 塔、水晶、泉水 ================= */
  function tickStill(w, dt) {
    w.lag += (w.hp - w.lag) * Math.min(1, dt * 4); if (w.shakeT > 0) w.shakeT -= dt; if (w.flashT > 0) w.flashT -= dt; if (w.dead) { w.deadT += dt; return; } if (w.atkT > 0) w.atkT -= dt; if (S.over) return; if ((w.look = (w.look || 0) - dt) <= 0) { w.look = 0.15; w.pick = true; /* 旁边没有对面的小兵：很难打动 */ w.lone = !S.mobs.some((m) => m.kind === "minion" && m.team !== w.team && !m.dead && dist(m, w) < 620); w.safe = w.kind === "core" ? S.still.some((q) => q.kind === "tower" && q.team === w.team && q.tier === 3 && !q.dead) && !["top", "mid", "bot"].some((k) => S.still.some((q) => q.kind === "tower" && q.team === w.team && q.lane === k && q.tier === 3 && q.dead)) : false; }
    const ok = (v) => v && !v.dead && (v.kind !== "hero" || (alivePick(v) && E.shown(v, w.team))) && dist(w, v) < REACH + v.r; let t = w.tgt; if (!ok(t)) { t = w.tgt = null; w.heat = 0; w.pick = true; } if (!w.pick) { fireStill(w, t); return; } w.pick = false;
    const thief = S.units.find((v) => v.team !== w.team && v.aggro > S.time && ok(v) && S.units.some((q) => q.team === w.team && q.hurtBy === v && S.time - q.heroAt < 1.5 && dist(q, w) < REACH + 60)); if (thief && t !== thief) { t = thief; w.heat = 0; } if (!t || (t.kind === "hero" && t !== thief && S.mobs.some((m) => m.team !== w.team && m.team >= 0 && ok(m)))) { let b = null, bs = 1e9; for (const m of S.mobs) if (m.team !== w.team && m.team >= 0 && ok(m)) { const s = dist(w, m) - (m.c === "siege" || m.c === "super" ? 200 : 0); if (s < bs) { bs = s; b = m; } } if (!b && !(t && t.kind === "hero")) for (const v of S.units) if (v.team !== w.team && ok(v)) { const d = dist(w, v); if (d < bs) { bs = d; b = v; } } if (b && b !== t) { t = b; w.heat = 0; } }
    if (t !== w.tgt && t && t.me) { w.lockAt = S.time; tone()?.warn(); } w.tgt = t; fireStill(w, t);
  }
  function fireStill(w, t) {
    if (!t || w.atkT > 0) return; w.atkT = 1.05; const H = t.kind === "hero", dmg = H ? (w.atk + 30 * mins()) * (1 + 0.4 * Math.min(4, w.heat)) : (t.max || 1000) * (t.c === "siege" || t.c === "super" ? 0.17 : 0.42); if (H) w.heat++; w.shotAt = S.time; E.bolt(w, t, { spd: 780, r: 13, z: w.kind === "core" ? 120 : 148, look: "lamp", col: w.team === me().team ? "#8fd0ff" : "#ff8a70", hit: () => hurt(t, dmg, w, { src: "tower", type: "ad" }) }); E.snd(w)?.towerShot(t.me); if (!o.sim && V.near(w.x, w.y)) { const z = w.kind === "core" ? 120 : 140; E.fx({ t: 0.26, draw: (g, k) => { g.halo(w.x, w.y, z, 20 + 54 * k, 11 * (1 - k), F.ink("#fff2c0", 1 - k)); g.puff(w.x, w.y, z, 46 * (1 - k * 0.4), F.ink("#ffe9a0", 0.9 * (1 - k)), 0, g.glow); } }); }
  }
  function wells(dt) { for (const t of [0, 1]) { const [x, y] = S.M.well[t]; for (const u of S.units) { if (u.dead) continue; const d = hyp(u.x - x, u.y - y); if (u.team === t) { if (d < 400 && u.hp < u.max) { u.hp = Math.min(u.max, u.hp + u.max * 0.22 * dt); u.lit = 0.3; } } else if (d < 500) { u.wellT = (u.wellT || 0) + dt; if (u.wellT > 0.4) { u.wellT = 0; hurt(u, u.max * 0.22, null, { type: "true", src: "tower" }); } } } } }

  /* ================= 英雄出手 ================= */
  const reachOf = (u) => u.K.reach + (u.rangeUp || 0), helpless = (u) => u.dead || S.wait > 0 || !!S.over || u.stunT > 0 || !!u.dive || u.rockT > 0 || u.goldT > 0;
  /* 普攻 v。返回 true 开始打了，"far" 太远，false 现在打不了 */
  function attack(u, v) {
    if (helpless(u) || u.run || u.wind || u.lock > 0 || !v || v.dead || (v.kind === "hero" && !alivePick(v))) return false; if (dist(u, v) > reachOf(u) + v.r) return "far"; if (u.atkT > 0) return false; const K = u.K, iv = K.int / (1 + u.st.as), f = clamp(iv / K.int, 0.42, 1.2); u.n = S.time - u.nAt < 2.4 ? (u.n + 1) % 3 : 0; const [T, a0, a1] = K.beat(u.n); u.nAt = S.time; u.atkT = iv; u.wind = { v, t: 0, a0: a0 * f, n: u.n }; E.act(u, u.n, [Math.min(T * f, iv * 0.98), a0 * f, a1 * f], ang(u, v)); u.act.lunge = K.lunge ?? (K.far ? -8 : K.heavy ? 24 : 17); u.tgt = v; u.seenT = 1.2; if (u.recall) u.recall = 0; if (v.kind === "hero") u.aggro = S.time + 2.2; return true;
  }
  function release(u) { const W = u.wind; u.wind = null; const v = W.v; if (v.dead || (v.kind === "hero" && (v.dive || v.inv > 0)) || dist(u, v) > reachOf(u) + v.r + 130) return; const K = u.K; if (K.far && (!V || V.near(u.x, u.y))) E.snd(u)?.loose(K.sound, u.char.id, W.n === 2); K.hit(E, u, v, ang(u, v), W.n); }
  const cdOf = (u, i) => { const c = u.K.s[i].cd, l = Math.max(1, u.sk[i]); return (Array.isArray(c) ? c[0] + c[1] * (l - 1) : c) * (1 - u.st.cdr); };
  /* 放第 i 个技能。a 朝哪、off 想放到离自己多远的地方。返回 true 放出去了 */
  function cast(u, i, a, off) {
    const s = u.K.s[i]; if (!u.sk[i] || S.wait > 0 || S.over || u.dead || u.sealT > 0) return false; if (s.again && s.again(E, u, a)) return true; if (u.cd[i] > 0 || (helpless(u) && !(s.free && !u.dive && !u.dead && !(u.rockT > 0) && !(u.goldT > 0))) || u.run || u.lock > 0) return false; if (s.can && !s.can(E, u)) return false; off = off || [cos(a) * (s.aim.r || 200), sin(a) * (s.aim.r || 200)]; u.wind = null; u.recall = 0; u.cd[i] = u.cdMax[i] = cdOf(u, i); u.seenT = 1.4; u.lock = s.lock ?? 0.12; if (s.act) E.act(u, s.act[0], s.act.slice(1), a); else u.ang = a; if (s.hold !== 0) u.rootT = Math.max(u.rootT, s.hold ?? 0.1);
    const q = E.snd(u); if (q) { if (i === 2) q.skill(u.char.id); else q.swing(true, u.char.id); } if (i === 2 && !o.sim) { E.tag(u, s.cry ? s.cry(E, u) : s.n, "#ffd24a", true); const c = u.char.colors.glow; E.fx({ t: 0.45, draw: (g, k) => F.shock(g, u.x, u.y, 78, k, c, 9, 36) }); } s.go(E, u, a, off, u.sk[i], (k) => E.pow(u, i, k)); for (const f of u.hook.cast) f(E, u); return true;
  }
  /* 六生相 */
  function spell(u, a) {
    if (u.spellCd > 0 || u.dead || S.wait > 0 || S.over || u.dive) return false; const k = u.spell; if (k !== "ai" && (u.stunT > 0 || u.goldT > 0)) return false; u.spellCd = SPELL_CD[k]; u.recall = 0; E.snd(u)?.spell(k, "shield"); const col = { xi: "#ffe08a", si: "#9fe7ff", ai: "#b7c3ff", nu: "#ff8a6a", kong: "#c9a6ff", jing: "#e8f6ff" }[k];
    if (k === "xi") E.blink(u, u.x + cos(a) * 250, u.y + sin(a) * 250, "joy"); else if (k === "si") S.walls.push({ team: u.team, x: u.x + cos(a) * 95, y: u.y + sin(a) * 95, a, w: 100, t: 3, T: 3 }); else if (k === "ai") { u.stunT = u.slowT = u.rootT = u.sealT = u.laughT = u.airT = 0; u.burns = []; u.clearT = 2; } else if (k === "kong") { E.shield(u, 380 + 95 * u.lv, 3); E.buff(u, "kong", 3, { spdP: 0.3 }); }
    else if (k === "jing") for (const q of [u, ...E.allies(u, 520)]) { E.heal(q, (200 + 60 * u.lv) * (q === u ? 1.3 : 1), u); E.buff(q, "jing", 4, { dr: 0.2 }); E.fx({ t: 0.7, draw: (g, x) => F.heals(g, q.x, q.y, x) }); } else if (k === "nu") { const x = u.x + cos(a) * 85, y = u.y + sin(a) * 85; E.act(u, 2, [0.45, 0.06, 0.2], a); E.shake(u, 7, 420); for (const v of E.around(x, y, 125, u)) { const H = v.kind === "hero"; hurt(v, H ? 120 + 30 * u.lv : 720 + 95 * u.lv, u, { src: "spell", type: "true", raw: true, stun: H ? 0.8 : 0.4, heavy: true }); if (H && !v.dead && v.hp < v.max * 0.1) hurt(v, v.hp + 9, u, { src: "spell", type: "true", raw: true }); } E.fx({ t: 0.5, draw: (g, q) => { F.shock(g, x, y, 135, q, col, 14, 40); F.cracks(g, x, y, 120, q, 9); } }); }
    E.fx({ t: 0.5, draw: (g, q) => F.shock(g, u.x, u.y, 70, q, col, 9, 40) }); return true;
  }
  /* 主动装备 */
  const active = (u) => u.items.find((id) => ITEMS[id].use) || null;
  function useItem(u, id = active(u)) { if (!id || u.dead || S.wait > 0 || S.over || u.stunT > 0 || (u.it["cd_" + id] || 0) > S.time) return false; if (!ITEMS[id].use(E, u)) return false; u.it["cd_" + id] = S.time + ITEMS[id].cd * (1 - u.st.cdr * 0.5); E.snd(u)?.flash(); return true; }
  function recall(u) { if (u.dead || S.over || S.wait > 0 || u.stunT > 0 || u.run || u.dive || u.recall > 0) return false; u.recall = 6; return true; }
  function buy(u, id) { const q = quote(u.items, id); if (q.cost > u.gold || u.items.length - q.used.length >= 6) return false; const I = ITEMS[id]; if (I.t === 3 && u.items.includes(id)) return false; /* 同一件大件不卖第二次：特效不叠加，白花钱 */ if (I.c === "boot" && I.t > 1 && q.left.some((k) => ITEMS[k].c === "boot" && ITEMS[k].t > 1)) return false; u.gold -= q.cost; u.items = q.left.concat(id); recalc(u); if (u.me) tone()?.coin(); return true; }
  function sell(u, i) { const id = u.items[i]; if (!id) return false; u.gold += Math.round(ITEMS[id].p * 0.6); u.items.splice(i, 1); recalc(u); if (u.me) tone()?.back(); return true; }

  /* 叫队友：come 都到我这儿来、back 都往回撤、push 推我这条路。电脑队友听 12 秒，20 秒能叫一次 */
  const SIGNAL = { come: ["集合", "#ffe27a"], back: ["撤退", "#ff9a8c"], push: ["一起推", "#8fd0ff"] };
  function signal(u, k) { if (!SIGNAL[k] || S.over || S.wait > 0 || (u.sigAt || -99) > S.time - 20) return false; u.sigAt = S.time; const lane = ["top", "mid", "bot"].sort((a, b) => S.M.laneOf(a, u.x, u.y)[1] - S.M.laneOf(b, u.x, u.y)[1])[0]; S.brains[u.team].hear({ k, x: u.x, y: u.y, who: u, lane, t: 12 }); call(SIGNAL[k][0], u.name, SIGNAL[k][1], 1.2, "sig"); S.ping = { x: u.x, y: u.y, t: 3, c: SIGNAL[k][1] }; tone()?.command(); return true; }

  /* ================= 英雄每一帧 ================= */
  /* 往一个地方走：有墙就绕 */
  function goTo(u, x, y, dt) { const A = u.nav || (u.nav = { t: 0, p: null, x: 0, y: 0 }); A.t -= dt; if (A.t <= 0 || !A.p || hyp(A.x - x, A.y - y) > 60 || hyp(A.p[0] - u.x, A.p[1] - u.y) < 24) { A.t = rand(0.3, 0.45); A.x = x; A.y = y; A.p = S.M.route(u.x, u.y, x, y); } const dx = A.p[0] - u.x, dy = A.p[1] - u.y, l = hyp(dx, dy); return l < 6 ? [0, 0] : [dx / l, dy / l]; }
  function control(u, dt) { /* 我自己：摇杆或键盘 */
    let x = input.mx, y = input.my; const K = input.keys; if (!x && !y) { x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); y = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); } const l = hyp(x, y); if (l > 1) { x /= l; y /= l; } u.mx = x; u.my = y; if (l > 0.2) u.recall = 0;
    /* 按着普攻：够得着就打，够不着又没推摇杆就自己走过去 */
    if (input.hold || u.once > 0) { if (u.once > 0) u.once -= dt; const v = pickFor(u, input.hold || u.onceK, l > 0.2); if (v) { const r = attack(u, v); if (r === true) u.once = 0; else if (r === "far" && l < 0.2) { const m = goTo(u, v.x, v.y, dt); u.mx = m[0]; u.my = m[1]; u.once = Math.max(u.once, 0.4); } } else if (l < 0.2) u.once = 0; }
    if (u.queue) { const q = u.queue; q.t -= dt; if (cast(u, q.i, q.a, q.off) || q.t <= 0) u.queue = null; }
  }
  /* 普攻打谁：k 是 any 英雄优先、mob 小兵野怪优先、tower 塔优先。moving 推着摇杆的时候只打够得着的 */
  function pickFor(u, k, moving) {
    const R = reachOf(u); let b = null, bs = 1e9; const hot = (v) => S.still.some((w) => w.team !== u.team && !w.dead && w !== v && dist(w, v) < REACH + 10 && dist(w, u) > REACH + 20), see = (v, s) => { const d = dist(u, v) - v.r; if (d > R + (moving ? 0 : v.kind === "hero" ? 200 : 420) || !E.shown(v, u.team) || (d > R && hot(v))) return; s += d > R ? 900 + d * 2 : d * 0.5; if (v === u.tgt) s -= 90; if (s < bs) { bs = s; b = v; } };
    for (const v of S.units) if (v.team !== u.team && alivePick(v)) see(v, k === "any" ? -600 + 260 * v.hp / v.max : 700); for (const v of S.mobs) if (v.team !== u.team && !v.dead && !(v.kind === "beast" && v.c === "wisp" && k === "any" && moving)) see(v, (k === "mob" ? -600 : k === "tower" ? 600 : 200) + 240 * v.hp / v.max - (v.kind === "minion" && v.hp < u.st.atk * 1.1 ? 200 : 0) + (v.kind === "beast" && !(v.foeAt > S.time - 4) ? 120 : 0)); for (const v of S.still) if (v.team !== u.team && !v.dead) see(v, k === "tower" ? -900 : 420); return b;
  }
  function tickHero(u, dt) {
    for (const k of DOWN) if (u[k] > 0) u[k] = Math.max(0, u[k] - dt); u.jumped = false; if (u.lag < u.hp || S.time - u.hurtAt > 0.26) u.lag += (u.hp - u.lag) * Math.min(1, dt * 9); for (let i = 0; i < 3; i++) if (u.cd[i] > 0) { u.cd[i] = Math.max(0, u.cd[i] - dt); if (u.me && !u.cd[i] && !u.dead) { u.ready[i] = S.time; tone(0.6)?.ready(i === 2); } } if (u.me && !u.dead && u.hp < u.max * 0.25 && S.time > (u.beatAt || 0)) { u.beatAt = S.time + 0.85; tone(0.7)?.heart(); } if (u.atkT > 0) u.atkT -= dt; const K = u.K, halt = E.still(); if (S.time > 0 && !S.over) { u.gold += GOLD.tick * dt; u.earned += GOLD.tick * dt; S.gold[u.team] += GOLD.tick * dt; learn(u, 1.4 * dt); }
    for (const k in u.buffs) { const b = u.buffs[k]; b.t -= dt; if (b.t <= 0) { delete u.buffs[k]; if (b.st) u.stale = true; if (b.end) b.end(); } } if (u.stale) { u.stale = false; recalc(u); }
    if (u.dead) { u.deadT += dt; if (u.deadT < 0.5 && (u.kx || u.ky)) { const e = Math.exp(-5 * dt); u.x += u.kx * dt; u.y += u.ky * dt; u.kx *= e; u.ky *= e; S.M.push(u, u.r); } if (!S.over && u.deadT > u.wait) back(u); if (u.me && !o.auto) return; think(E, u, dt); return; } if (u.markT > 0 && (u.markT -= dt) <= 0) u.marks = 0; if (u.slowT <= 0) u.slowK = 0; if (u.shieldT <= 0 && u.shield > 0) { const n = u.shield, f = u.shieldEnd; u.shield = 0; u.shieldEnd = null; u.shieldKind = ""; if (f) f(n); } if (u.magicT <= 0) u.magic = 0;
    burnTick(u, dt); if (u.dead) return; if (u.burns.length && !o.sim && Math.random() < dt * 14 && V.near(u.x, u.y)) S.parts.push({ x: u.x + rand(-10, 10), y: u.y + 4, z: rand(10, 52), vx: 0, vy: 0, vz: 70, life: 0.4, T: 0.4, c: "#ff8a2e", r: 5, puff: true }); u.burnT = u.burns.length ? 0.2 : 0; if (K.tick) K.tick(E, u, dt); for (const f of u.hook.tick) f(E, u, dt); if (u.dead) return; const g0 = u.gain; u.hp = Math.min(u.max, u.hp + (u.st.reg / 5 + (S.time - u.hurtAt > 6 ? u.max * 0.012 : 0)) * dt); u.gain = g0;
    if (halt) { u.mx = u.my = 0; } else if (u.me && !o.auto) control(u, dt); else think(E, u, dt); if (u.dead) return; if (u.act) { const A = u.act; A.t += dt; A.k = Math.min(1, A.t / A.T); if (A.t >= A.T) u.act = null; } if (u.wind) { u.wind.t += dt; if (u.wind.v.dead) u.wind = null; else { const W = u.wind; u.ang = ang(u, W.v); if (!W.pre && !u.K.far && W.t >= W.a0 - 0.07) { W.pre = true; if (!V || V.near(u.x, u.y)) E.snd(u)?.whoosh(!!u.K.heavy || W.n === 2, u.char.id); } if (W.t >= W.a0) release(u); } }
    if (u.recall > 0) { u.recall -= dt; if (hyp(u.mx, u.my) > 0.2 || u.stunT > 0) u.recall = 0; else if (u.recall <= 0) { u.recall = 0; const [x, y] = S.M.well[u.team], x0 = u.x, y0 = u.y; E.fx({ t: 0.6, draw: (g, k) => F.beam(g, x0, y0, 34, k, "#8fd0ff") }); u.x = x + rand(-60, 60); u.y = y + rand(-60, 60); u.jumped = true; E.fx({ t: 0.6, draw: (g, k) => F.beam(g, u.x, u.y, 34, k, "#8fd0ff") }); if (V && u.me) V.jump(); E.snd(u)?.flash(); } }
    const x0 = u.x, y0 = u.y, stay = u.stunT > 0 || u.rootT > 0 || u.rockT > 0 || u.goldT > 0 || !!u.wind; u.z = u.airT > 0 ? Math.max(0, 90 * sin(Math.PI * clamp(1 - u.airT / (u.airM || 1), 0, 1))) : u.run ? u.z : 0;
    if (u.run) dashing(u, dt); else {
      const sp = u.st.spd * (1 - u.slowK) * (u.guardT > 0 ? 0.6 : 1) * (u.rideT > 0 ? 1.15 : 1) * (u.dive ? 1.4 : 1), f = Math.min(1, dt * 16); u.vx += ((stay ? 0 : u.mx * sp) - u.vx) * f; u.vy += ((stay ? 0 : u.my * sp) - u.vy) * f; u.x += (u.vx + u.kx) * dt; u.y += (u.vy + u.ky) * dt; if (u.kx || u.ky) { const e = Math.exp(-6 * dt); u.kx *= e; u.ky *= e; if (hyp(u.kx, u.ky) < 6) u.kx = u.ky = 0; } S.M.push(u, u.r); for (const w of S.walls) if (w.team !== u.team) wallPush(w, u);
      if (u.dive) { const Q = u.dive; Q.t += dt; if (Math.random() < dt * 26) E.dust(u.x, u.y, 1, "#b98a5c"); if (Q.t >= Q.T) { u.dive = null; u.emergeT = 0.2; E.snd(u)?.emerge(); E.burst(u.x, u.y, "#a8764a", 12, 200, 8); if (Q.end) Q.end(); } } if (u.emergeT > 0) u.emergeT -= dt;
      if (!u.act && !u.dive && !u.wind && hyp(u.mx, u.my) > 0.2 && !stay) u.ang = Math.atan2(u.my, u.mx); if (u.guardT > 0) u.ang = u.guardA;
    } u.moved = hyp(u.x - x0, u.y - y0); u.bush = S.M.bush(u.x, u.y);
  }
  const wallPush = (w, u) => { const x = u.x - w.x, y = u.y - w.y, c = cos(w.a), s = sin(w.a), p = x * c + y * s, q = -x * s + y * c, r = u.r + 16; if (Math.abs(p) < r && Math.abs(q) < w.w + u.r) { const d = (p >= 0 ? r : -r) - p; u.x += c * d; u.y += s * d; S.M.push(u, u.r); } };
  function dashing(u, dt) {
    const R = u.run, q = R.o, k0 = R.t / R.T; R.t += dt; const st = R.v * dt * (1.25 - 0.5 * k0); u.vx = cos(R.a) * R.v; u.vy = sin(R.a) * R.v; u.x += cos(R.a) * st; u.y += sin(R.a) * st; if (q.hop) u.z = Math.max(0, 4 * q.hop * k0 * (1 - k0)); const wall = R.ghost && S.M.dist(u.x, u.y) < 20 ? false : S.M.push(u, u.r);
    if (!o.sim) { R.tr.push([u.x, u.y, 24 + u.z]); if (R.t < dt * 1.5) { const T = R.tr, c = q.trail || u.char.colors.glow; E.fx({ t: R.T + 0.24, draw: (g, k) => { const e = clamp((1 - k) * 2.4, 0, 1); F.trail(g, T, 22, c, 0.55 * e); F.trail(g, T, 9, "#ffffff", 0.7 * e); } }); } }
    if (q.dmg || q.pass) for (const v of E.foes(u)) { if (v.dead || R.hits.has(v) || dist(u, v) > (q.w || 34) + v.r) continue; R.hits.add(v); if (q.dmg && hurt(v, q.dmg, u, { type: q.type || "ad", src: q.src || 2, ang: R.a, kb: q.carry ? 0 : q.kb ?? 160, stun: q.stun, slow: q.slow, lift: q.lift, heavy: q.heavy })) { if (q.carry && !solid(v) && !v.big && !v.dead) R.carry.push(v); E.shake(u, 4); } if (q.pass && v.kind === "hero") q.pass(v); if (q.first && !v.still) { R.t = R.T; q.first(v); break; } }
    for (const v of R.carry) { if (v.dead || v.inv > 0) continue; const tx = u.x + cos(R.a) * 38, ty = u.y + sin(R.a) * 38; v.x = lerp(v.x, tx, 0.5); v.y = lerp(v.y, ty, 0.5); v.vx = v.vy = 0; if (S.M.push(v, v.r) && q.wall && hyp(v.x - tx, v.y - ty) > 9 && !R.wall) { R.wall = true; for (const w of R.carry) { stun(w, q.wall); E.tag(w, "撞墙", "#ffd9a0"); } E.shake(u, 9, 420); E.snd(u)?.crack(); E.dust(v.x, v.y, 10); R.t = R.T; } }
    if (wall && q.dmg && k0 > 0.2 && Math.abs(S.M.dist(u.x, u.y) - u.r) < 3) R.t = Math.max(R.t, R.T * 0.9); if (R.t >= R.T) { if (u.run === R) u.run = null; u.z = 0; S.M.push(u, u.r); for (const v of R.carry) E.push(v, R.a, 220); u.vx = cos(R.a) * u.st.spd * 0.6; u.vy = sin(R.a) * u.st.spd * 0.6; if (q.end) q.end(); }
  }
  /* 从泉水里再出来 */
  function back(u) { Object.assign(u, { dead: false, deadT: 0, x: u.home.x, y: u.home.y, z: 0, vx: 0, vy: 0, kx: 0, ky: 0, hp: u.max, lag: u.max, jumped: true, hurtBy: null, tgt: null, ang: u.team ? 2.4 : -0.8, nav: null }); recalc(u); u.hp = u.max; clearHp(u); E.fx({ t: 0.7, draw: (g, k) => F.beam(g, u.x, u.y, 32, k, u.team === me().team ? "#6ab8ff" : "#ff7a6a") }); if (u.me) { tone()?.revive(); if (V) V.jump(); } }

  /* ================= 飞的东西 ================= */
  function tickShot(s, dt) {
    const u = s.u; if (s.tail && !o.sim) { s.T.push([s.x, s.y, s.z]); if (s.T.length > s.tail) s.T.shift(); }
    if (s.at) { const v = s.at; if (v.dead || (v.kind === "hero" && (v.dive || v.goldT > 0 || v.rockT > 0))) { s.gone = true; return; } s.ang = ang(s, v); const d = dist(s, v), l = s.spd * dt; s.d += l; const tz = v.still ? 70 : HAND + (v.z || 0); s.z += (tz - s.z) * Math.min(1, l / Math.max(d, 1)); if (d <= l + v.r * 0.5) { s.gone = true; s.x = v.x - cos(s.ang) * v.r * 0.4; s.y = v.y - sin(s.ang) * v.r * 0.4; if (s.hit) s.hit(v, s); return; } s.x += cos(s.ang) * l; s.y += sin(s.ang) * l; for (const w of S.walls) if (w.team !== u.team && u.kind === "hero" && onWall(w, s)) { s.gone = true; E.burst(s.x, s.y, "#9fe7ff", 6, 140, s.z); } return; }
    if (s.home2) { if (!u || u.dead || dist(s, u) < 30) { s.gone = true; return; } s.ang = ang(s, u); } else if (s.home) { let b = null, bs = 0; for (const v of E.foes(u)) { if (v.dead || v.kind !== "hero" || s.hits.has(v)) continue; const d = dist(s, v), q = Math.abs(diff(ang(s, v), s.ang)); if (d > 560 || q > 0.9) continue; const c = 1.2 - q - d / 900; if (c > bs) { bs = c; b = v; } } if (b) s.ang += clamp(diff(ang(s, b), s.ang), -s.home * dt, s.home * dt); }
    const len = s.spd * dt * (s.home2 ? 1.25 : 1), n = Math.max(1, Math.ceil(len / 16)); for (let i = 0; i < n && !s.gone; i++) {
      const cx = cos(s.ang), cy = sin(s.ang); s.x += cx * len / n; s.y += cy * len / n; s.d += len / n; for (const v of E.foes(u)) {
        if (v.dead || s.hits.has(v)) continue; const x = v.x - s.x, y = v.y - s.y; if (s.w ? !(Math.abs(x * cx + y * cy) < 30 && Math.abs(-x * cy + y * cx) < s.w + v.r * 0.6) : hyp(x, y) > s.r + v.r) continue; s.hits.add(v); const ok = hurt(v, s.dmg * (1 + (s.far || 0) * Math.min(1, s.d / s.range)) * (s.fall ? Math.max(0.5, 1 - s.fall * (s.hits.size - 1)) : 1), u, { type: s.type, src: s.src, ang: s.ang, kb: s.carry ? 0 : s.kb, heavy: s.heavy, slow: s.slow, stun: s.stun, seal: s.seal, lift: s.lift, crit: s.crit }); if (ok && s.hit && !v.dead) s.hit(v, s); if (s.pierce) { if (s.carry && ok && !solid(v) && !v.big && !v.dead) (s.load = s.load || []).push(v); continue; }
        if (s.hop > 0) { const t = E.near(s, 330, u, (q) => !s.hits.has(q)); if (t) { s.hop--; s.dmg *= s.hopK || 0.7; s.ang = ang(s, t); s.range = s.d + 360; break; } } endShot(s); break; }
      if (s.gone) return; if (s.d >= s.range && !s.home2) { if (s.back) { s.home2 = true; s.hits.clear(); s.dmg *= s.back; continue; } endShot(s); return; } for (const w of S.walls) if (w.team !== u.team && !s.w && onWall(w, s)) { endShot(s); return; }
    } if (s.eat) for (const q of S.shots) if (q !== s && q.u && q.u.team !== u.team && !q.eat && !q.gone && !q.at && dist(q, s) < s.w + 14) { q.gone = true; E.burst(q.x, q.y, "#ffffff", 6, 150, q.z); }
    if (s.load) for (const v of s.load) { if (v.dead) continue; const q = (v.x - s.x) * cos(s.ang) + (v.y - s.y) * sin(s.ang); if (q < -46) continue; v.x += cos(s.ang) * len * s.carry; v.y += sin(s.ang) * len * s.carry; v.vx = v.vy = 0; S.M.push(v, v.r); } if (s.step) s.step(s);
  }
  const onWall = (w, s) => { const x = s.x - w.x, y = s.y - w.y; return Math.abs(x * cos(w.a) + y * sin(w.a)) < 16 && Math.abs(-x * sin(w.a) + y * cos(w.a)) < w.w; };
  function endShot(s) { s.gone = true; if (s.end) s.end(s.x, s.y, s); else if (!s.back) { const c = s.u && s.u.char ? s.u.char.colors.glow : "#fff", { x, y, z } = s; E.burst(x, y, c, 4, 130, z); E.fx({ t: 0.18, draw: (g, k) => F.pop(g, x, y, z, k, c, 0.5) }); } }

  /* ================= 视野：队友、小兵、塔看得到的才看得到；草丛里的要走近才看得到 ================= */
  function look() {
    for (const t of [0, 1]) { const eyes = []; for (const u of S.units) if (u.team === t && !u.dead) eyes.push(u); for (const m of S.mobs) if (m.team === t && !m.dead && m.kind === "minion") eyes.push(m); for (const w of S.still) if (w.team === t && !w.dead) eyes.push(w);
      const check = (v) => { const b = S.M.bush(v.x, v.y); for (const e of eyes) { const d = dist(e, v); if (d > e.sight) continue; if (b && !(v.seenT > 0) && d > 150 && S.M.bush(e.x, e.y) !== b) continue; if (d > 130 && !e.still && !S.M.sees(e, v)) continue; return true; } return false; }; for (const v of S.units) if (v.team !== t && !v.dead && check(v)) v.vis[t] = S.time; for (const v of S.mobs) if (v.team !== t && !v.dead && check(v)) v.vis[t] = S.time; }
  }

  /* ================= 胜负 ================= */
  const worth = (u) => { const T = S.units.filter((q) => q.team === u.team), sum = (k) => T.reduce((a, q) => a + q[k], 0) || 1, K5 = Math.max(1, S.kills[u.team]); return clamp(4 + 3.2 * (u.kills + u.assists) / K5 + 6 * u.dealt / sum("dealt") + 3 * u.taken / sum("taken") + 0.5 * u.towers + 1.2 * Math.min(1, u.healed / 9000) - 0.42 * u.deaths + 0.28 * u.kills, 1, 16); };
  function result(win) {
    const u = me(), mark = S.units.map((q) => ({ id: q.id, v: worth(q) + (q.team === (win > 0 ? u.team : 1 - u.team) ? 0.6 : 0) })), top = (t) => mark.filter((m) => S.units[m.id].team === t).sort((a, b) => b.v - a.v)[0].id, side = win > 0 ? u.team : 1 - u.team;
    return { win, time: Math.round(S.time), level: o.level, kills: S.kills.slice(), towers: S.towers.slice(), reward: Math.round(PAY[win > 0 ? 0 : 1] * L.pay * clamp(S.time / 300, 0.3, 1)), star: win > 0 ? L.star : -1, mvp: top(side), svp: top(1 - side), units: S.units.map((q) => ({ id: q.id, char: q.char.id, skin: q.skin, name: q.name, me: q.me, team: q.team, role: q.role, lv: q.lv, k: q.kills, d: q.deaths, a: q.assists, cs: q.cs, gold: Math.round(q.earned), dealt: Math.round(q.dealt), taken: Math.round(q.taken), healed: Math.round(q.healed), towers: q.towers, items: q.items.slice(), mark: +mark[q.id].v.toFixed(1) })) };
  }
  function finish(winner, at) { if (S.over) return; const w = winner === me().team ? 1 : -1; S.over = { win: w, side: winner, t: 0, sent: false, at: at || null, data: result(w) }; S.calls.length = 0; call(w > 0 ? "胜利" : "失败", at ? "" : "认输了", w > 0 ? "#ffd24a" : "#ff9a8c", 4); if (w > 0) tone()?.win(); else tone()?.lose(); for (const u of S.units) { u.act = u.run = u.wind = null; u.mx = u.my = 0; u.recall = 0; } if (!at) S.over.t = 1.6; }

  /* ================= 每一帧 ================= */
  function update(dt) {
    S.tick++; if (S.wait > 0) { S.wait -= dt; const b = Math.ceil(S.wait / 0.9); if (b !== S.beat && b > 0 && b <= 3) { S.beat = b; tone()?.count(); } if (S.wait <= 0) tone()?.go(); } else if (!S.over) { S.time += dt; if (S.time >= S.nextWave) { S.nextWave += WAVE.gap; wave(); } if (S.tick % 8 === 0) for (const c of S.camps) if (S.time >= c.next && !c.live.some((m) => !m.dead)) { c.next = 1e9; fill(c); } }
    for (const j of S.jobs) { j.t -= dt; if (j.t <= 0) { j.gone = true; if (!j.u || (!j.u.dead && (j.u.lives || 0) === j.lives && (j.keep || !(j.u.stunT > 0)) && !S.over)) j.fn(); } } sweep(S.jobs, (j) => !j.gone);
    if (!S.over && S.wait <= 0) for (const b of S.brains) b.tick(dt); S.odd = !S.odd; for (let i = 0, n = S.units.length; i < n; i++) tickHero(S.units[S.odd ? i : n - 1 - i], dt); for (const m of S.mobs) tickMob(m, dt); sweep(S.mobs, (m) => !(m.dead && m.deadT > 0.6)); for (const w of S.still) tickStill(w, dt); wells(dt); apart(dt);
    for (const s of S.shots) if (!s.gone) tickShot(s, dt); sweep(S.shots, (s) => !s.gone); for (const w of S.walls) w.t -= dt; sweep(S.walls, (w) => w.t > 0);
    for (const z of S.zones) { z.t -= dt; z.age += dt; if (z.t <= 0) continue; if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; } z.gap -= dt; const beat = z.gap <= 0; if (beat) z.gap = 0.5; if (z.slow || (z.dps && beat)) for (const v of E.around(z.x, z.y, z.r, z.u)) { if (z.slow) E.slow(v, z.slow, 0.3); if (z.dps && beat) hurt(v, z.dps * 0.5, z.u, { src: z.src || "aura", type: z.type || "ap" }); } if (z.heal && beat) for (const v of S.units) if (v.team === z.u.team && !v.dead && v.hp < v.max && dist(v, z) < z.r + 6) { const q = Math.min(v.max - v.hp, z.heal * 0.5); v.hp += q; z.u.healed += q; } } sweep(S.zones, (z) => z.t > 0);
    if ((S.seeT = (S.seeT || 0) - dt) <= 0) { S.seeT = 0.15; look(); } settle(dt); fade(dt); if (S.over) { S.over.t += dt; if (!S.over.sent && S.over.t > 3.4) { S.over.sent = true; o.hooks && o.hooks.onEnd && o.hooks.onEnd(S.over.data); } }
  }
  /* 站在一起的互相挤开 */
  function apart(dt) {
    const U = S.units.filter((u) => !u.dead && !u.dive && !u.run), P = S.mobs.filter((m) => !m.dead); for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) { const a = U[i], b = U[j], d = dist(a, b); if (d >= 34 || d < 0.01) continue; const p = (34 - d) / 2, x = (a.x - b.x) / d * p, y = (a.y - b.y) / d * p; a.x += x; a.y += y; b.x -= x; b.y -= y; S.M.push(a, a.r); S.M.push(b, b.r); }
    if (S.tick & 1) return; dt *= 2; for (let i = 0; i < P.length; i++) { const a = P[i]; for (let j = i + 1; j < P.length; j++) { const b = P[j], x = a.x - b.x, y = a.y - b.y, r = (a.r + b.r) * 0.95; if (x > r || x < -r || y > r || y < -r) continue; const d = hyp(x, y); if (d >= r || d < 0.01) continue; const p = Math.min((r - d) / 2, 90 * dt), wa = a.big ? 0 : a.wind >= 0 && !(b.wind >= 0) ? 0.3 : 1, wb = b.big ? 0 : b.wind >= 0 && !(a.wind >= 0) ? 0.3 : 1; a.x += x / d * p * wa; a.y += y / d * p * wa; b.x -= x / d * p * wb; b.y -= y / d * p * wb; } if (a.big) for (const u of U) { const d = dist(a, u), r = a.r * 0.8 + u.r; if (d < r && d > 0.01) { u.x += (u.x - a.x) / d * (r - d); u.y += (u.y - a.y) / d * (r - d); } } }
  }
  function fade(dt) {
    for (const q of S.fx) q.age += dt; sweep(S.fx, (q) => q.age < q.t); for (const p of S.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.94; p.vy *= 0.94; p.vz -= (p.puff ? 60 : 620) * dt; if (p.z < 2) { p.z = 2; p.vz *= -0.35; } } sweep(S.parts, (p) => p.life > 0); if (S.parts.length > 260) S.parts.splice(0, S.parts.length - 260);
    S.kx *= Math.exp(-15 * dt); S.ky *= Math.exp(-15 * dt); for (const q of S.coins) { q.t += dt; q.sp += dt * 15; if (q.t < q.hop) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 900 * dt; if (q.z < 8) { q.z = 8; q.vz *= -0.45; } continue; } q.fly = true; const v = q.u, d = hyp(v.x - q.x, v.y - q.y), l = Math.min(d, (620 + (q.t - q.hop) * 2600) * dt); if (d < 26 || v.dead || q.t > 2) { q.got = true; if (!v.dead) tone(0.55)?.coin(1 + q.i); continue; } q.x += (v.x - q.x) / d * l; q.y += (v.y - q.y) / d * l; q.z += (44 - q.z) * Math.min(1, dt * 9); } sweep(S.coins, (q) => !q.got);
    for (const t of S.texts) { const k = t.push * Math.min(1, dt * 14); t.push -= k; if (t.vz != null) { t.x += (t.vx || 0) * dt; t.z += t.vz * dt; t.vz = Math.max(t.coin ? 22 : -70, t.vz - 640 * dt); t.z += k; } else t.z += (t.num ? 46 : 34) * dt + k; t.life -= dt * (t.z > t.z0 + 170 ? 3.5 : 1); if (t.pop > 0) t.pop -= dt; } sweep(S.texts, (t) => t.life > 0); for (const f of S.feed) f.t -= dt; sweep(S.feed, (f) => f.t > 0); while (S.feed.length > 4) S.feed.shift(); if (S.calls[0] && (S.calls[0].life -= dt * (S.calls.length > 1 ? 1.6 : 1)) <= 0) S.calls.shift(); if (S.ping && (S.ping.t -= dt) <= 0) S.ping = null; S.shake = Math.max(0, S.shake - dt * 26); S.red = Math.max(0, S.red - dt * 1.4);
  }

  /* ================= 输入 ================= */
  const live = () => S && !paused && !S.over && !(S.wait > 0) && !me().dead, mouseVec = () => { const m = input.mouse; if (!m || !S || !V) return null; const p = V.toField(m[0], m[1]), u = me(); return [p[0] - u.x, p[1] - u.y]; };
  /* 技能往哪放：vec 是场地里的方向；没给就自动瞄 */
  function aimFrom(i, vec) {
    const u = me(), s = u.K.s[i], q = s.aim; if (vec && hyp(vec[0], vec[1]) > 8) { const l = hyp(vec[0], vec[1]), m = Math.min(l, q.r || l); return { a: Math.atan2(vec[1], vec[0]), off: [vec[0] / l * m, vec[1] / l * m] }; } if (s.mate) { const L5 = E.allies(u, (q.r || 400) + 40).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (L5) return { a: ang(u, L5), off: [L5.x - u.x, L5.y - u.y] }; }
    if (q.dash && hyp(u.mx, u.my) > 0.3) { const a = Math.atan2(u.my, u.mx); return { a, off: [cos(a) * q.r, sin(a) * q.r] }; } /* 位移技能：推着摇杆，就往推的那边冲 */
    const R = (q.r || 300) * 1.12 + 60; let t = E.near(u, R, u) || (u.tgt && !u.tgt.dead && !u.tgt.still && dist(u, u.tgt) < R ? u.tgt : null) || E.near(u, R, u, (v) => v.kind !== "beast" || v.foeAt > S.time - 4 || dist(u, v) < 260); if (s.flee && !t) t = null; if (t && !s.flee) { const d = dist(u, t), T = s.spd ? d / s.spd * 0.75 : 0, x = t.x + (t.vx || 0) * T - u.x, y = t.y + (t.vy || 0) * T - u.y, l = hyp(x, y) || 1, m = Math.min(l, q.r || l); return { a: Math.atan2(y, x), off: [x / l * m, y / l * m] }; }
    const a = hyp(u.mx, u.my) > 0.2 ? Math.atan2(u.my, u.mx) : u.ang; return { a, off: [cos(a) * (q.r || 200) * 0.8, sin(a) * (q.r || 200) * 0.8] };
  }
  const skillTo = (i, vec) => { if (!live()) return false; const u = me(), { a, off } = aimFrom(i, vec); if (cast(u, i, a, off)) return true; if (u.sk[i] && u.cd[i] < 0.3) u.queue = { i, a, off, t: 0.35 }; return false; };
  const spellTo = (vec) => { if (!live()) return; const u = me(); spell(u, vec && hyp(vec[0], vec[1]) > 0.2 ? Math.atan2(vec[1], vec[0]) : hyp(u.mx, u.my) > 0.2 ? Math.atan2(u.my, u.mx) : u.ang); };
  const hold = (k) => { if (!live()) { input.hold = null; return; } input.hold = k; const u = me(); if (k) { u.once = 0.35; u.onceK = k; if (u.recall) u.recall = 0; } };
  const KEYI = { Digit1: 0, Digit2: 1, Digit3: 2, KeyQ: 0, KeyE: 1, KeyR: 2 };
  const kd = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const c = e.code; input.keys[c] = true; if (paused || !S || S.over) return; if (c === "Space" || c.startsWith("Arrow") || c === "Tab") e.preventDefault(); if (e.repeat) return; const u = me();
    if (c in KEYI) { const i = KEYI[c]; if ((e.ctrlKey || e.shiftKey || !u.sk[i]) && canUp(u, i)) upgrade(u, i); else { input.aim = i; S.aim = { i, vec: mouseVec() }; } } else if (c === "Space" || c === "KeyJ") hold("any"); else if (c === "KeyF") spellTo(mouseVec()); else if (c === "KeyC") useItem(u); else if (c === "KeyB") recall(u); else if (o.hooks && o.hooks.onKey) o.hooks.onKey(c, true);
  };
  const ku = (e) => { const c = e.code; input.keys[c] = false; if (!S) return; if (c === "Space" || c === "KeyJ") hold(null); if (c in KEYI && input.aim === KEYI[c]) { input.aim = null; S.aim = null; skillTo(KEYI[c], mouseVec()); } else if (o.hooks && o.hooks.onKey) o.hooks.onKey(c, false); };
  const spot = (e) => { const r = canvas.getBoundingClientRect(); input.mouse = [e.clientX - r.left, e.clientY - r.top]; }, md = (e) => { if (e.pointerType !== "mouse" || paused || !S || S.over) return; spot(e); if (e.button === 0) hold("any"); else if (e.button === 2) { input.aim = null; S.aim = null; } }, mm = (e) => { if (e.pointerType !== "mouse") return; spot(e); if (S && S.aim && input.aim != null) S.aim.vec = mouseVec(); }, mu = (e) => { if (e.pointerType === "mouse" && e.button === 0) hold(null); };
  const cm = (e) => e.preventDefault(), letGo = () => { for (const k in input.keys) input.keys[k] = false; input.hold = null; input.aim = null; if (S) S.aim = null; }, onVis = () => { if (document.hidden) letGo(); };
  if (!o.sim) { addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", letGo); document.addEventListener("visibilitychange", onVis); canvas.addEventListener("pointerdown", md); addEventListener("pointermove", mm); addEventListener("pointerup", mu); canvas.addEventListener("contextmenu", cm); V = o.view(canvas, { E, me, aimFrom, input, touch: o.touch, auto: o.auto, mini: o.mini, face: o.face }); }

  function frame(dt) { if (!paused) { let n = dt * speed; while (n > 1e-6) { const s = Math.min(n, 1 / 30); update(s); n -= s; } } if (!hidden) V.draw(S, paused ? 0 : dt * speed, dt); }
  function loop(t) { if (!alive) return; raf = requestAnimationFrame(loop); const dt = Math.max(0, Math.min(0.06, (t - last) / 1000 || 0)); last = t; if (S) frame(dt); }

  const api = {
    start() { reset(); paused = false; }, move(v) { input.mx = v[0]; input.my = v[1]; }, hold, skill: (i, vec) => { if (S) S.aim = null; return skillTo(i, vec); }, spell: spellTo, use: () => live() && useItem(me()), recall: () => live() && recall(me()), signal: (k) => S && signal(me(), k), up: (i) => S && upgrade(me(), i), canUp: (i) => S && canUp(me(), i),
    buy: (id) => S && !S.over && buy(me(), id), sell: (i) => S && !S.over && sell(me(), i), next: () => { if (!S) return null; const u = me(); return nextBuy(u.items, u.build, u.gold); }, quote: (id) => quote(me().items, id),
    preview(i, vec) { if (!S) return; const r = i == null ? 0 : me().K.s[i].aim.r || 200; S.aim = i != null && !S.over ? { i, vec: vec && hyp(vec[0], vec[1]) > 0.2 ? [vec[0] * r, vec[1] * r] : null } : null; }, peek(p) { if (V && S) V.peek(p ? [clamp(p[0], 0, 1) * S.M.w, clamp(p[1], 0, 1) * S.M.h] : null); }, surrender() { if (S && !S.over) finish(1 - me().team, null); },
    setPaused(v) { paused = v; letGo(); input.mx = input.my = 0; }, setSpeed(k) { speed = k; }, setQuiet(v) { quiet = v; }, setHidden(v) { hidden = v; if (!v && V) V.jump(); }, lineup: () => (S ? S.units.map((u) => ({ id: u.char.id, skin: u.skin, name: u.name, team: u.team, me: u.me, role: u.role })) : []), get S() { return S; }, me: () => me(), active: () => (S ? active(me()) : null), E,
    destroy() { if (!alive) return; alive = false; if (S && S.over && !S.over.sent) { S.over.sent = true; o.hooks && o.hooks.onEnd && o.hooks.onEnd(S.over.data, true); } if (o.sim) return; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", letGo); document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("pointerdown", md); removeEventListener("pointermove", mm); removeEventListener("pointerup", mu); canvas.removeEventListener("contextmenu", cm); V.destroy(); },
    _: { E, tick: (dt) => update(dt), draw: (dt = 1 / 60) => V && V.draw(S, dt, dt), get V() { return V; }, input } /* 测试用 */
  };
  if (!o.sim) { last = performance.now(); raf = requestAnimationFrame(loop); } return api;
}
export { CLASS_OF, TILE };
