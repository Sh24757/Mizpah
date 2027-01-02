/* 长夜乱斗（2026-12-26 第三版：3D，四种玩法）。斜着往下看的乱斗场：左手走，右手瞄准，三格弹药，打中人攒大招，再加一个妙具。
   这个文件管规则：场上的一切怎么动、怎么算打中、四种玩法怎么算赢、按键。别的文件：
     brawl-view.js 怎么画（镜头、小人、特效、血条和分数），brawl-kits.js 每个角色的招式，brawl-map.js 场地，brawl-bot.js 人机，
     brawl-men.js 3D 小人，brawl-fx.js 特效，brawl-gl.js 画 3D 的底子，brawl-menu.js 大厅和结算
   电脑：WASD 走，鼠标瞄准；左键 / J 攻击（按住连着打），右键 / U 大招（按住看范围，松手放），空格 / Shift / E 妙具
   手机：左摇杆走；「攻」「大招」点一下自动瞄，拖着自己瞄、松手出手；「妙」用妙具 */
import { NUM, BIG_HIT, kindOf, owed, paid, watchHp, clearHp } from "./nums.js?v=1798848859"; /* 伤害数字的颜色 */
import { sfx } from "./sfx.js?v=1798848859";
import { CHARACTERS, canDodgeAtk } from "./characters.js?v=1798848859";
import { skinOf } from "./skins.js?v=1798848859";
import { TILE, BRAWL_MAPS, makeMap } from "./brawl-map.js?v=1798848859";
import { KITS } from "./brawl-kits.js?v=1798848859";
import { tankMul } from "./yangu.js?v=1798848859";
import { makeBot, think } from "./brawl-bot.js?v=1798848859";
import { makeView } from "./brawl-view.js?v=1798848859";
import * as F from "./brawl-fx.js?v=1798848859";

export { BRAWL_MAPS, KITS as BRAWL_KITS };
/* 四种玩法。time 一局最多几秒（0 不限） */
export const BRAWL_MODES = {
  solo: { name: "长夜求生", tag: "10 人", goal: "活到最后", say: "砸木箱拿灯火变强，雾会一圈一圈收进来，活到最后的赢。", time: 0 },
  mine: { name: "抢源晶", tag: "3 对 3", goal: "拿到 10 颗，守住 15 秒", say: "中间的矿一直冒源晶。一队拿到 10 颗开始倒数，守住 15 秒就赢；倒下的人会把身上的全掉出来。", time: 210 },
  ball: { name: "足球赛", tag: "3 对 3", goal: "先进 3 个球", say: "碰到球就带着走，按攻击把球踢出去，按大招踢得更远。先进 3 个球的赢；踢平就加时，墙全没了。", time: 180 },
  lamp: { name: "守灯", tag: "3 对 3", goal: "打碎对面的长明灯", say: "两边各有一盏长明灯。先打碎对面那盏的赢；时间到了，谁的灯剩得多谁赢。", time: 150 }
};
/* 对手的水平。react 多久想一次，aim 瞄歪多少，dodge 躲开的机会，lead 会不会算提前量，pow 人机的伤害倍数（自己是 1）；pay、cup 源晶和奖杯乘几倍 */
export const BRAWL_LEVELS = {
  easy: { name: "简单", react: 0.5, aim: 0.3, dodge: 0.1, lead: 0.2, pow: 0.5, pay: 0.6, cup: 0.5 },
  normal: { name: "普通", react: 0.3, aim: 0.16, dodge: 0.32, lead: 0.65, pow: 0.65, pay: 1, cup: 1 },
  hard: { name: "困难", react: 0.16, aim: 0.07, dodge: 0.6, lead: 1, pow: 0.82, pay: 1.8, cup: 1.5 }
};
/* 源晶和奖杯：求生按名次，3 对 3 按赢、平、输（普通难度的数） */
const PAY = { solo: [50, 30, 20, 12, 6, 0, 0, 0, 0, 0], team: [35, 15, 8] }, CUPS = { solo: [10, 8, 6, 4, 2, 0, 0, -2, -3, -4], team: [8, 0, -4] };
export const shortName = (c) => c.name.replace("最初的", "").split("／").pop();

const TAU = Math.PI * 2, RAD = 20, HAND = 27, HURTS = { solo: 1.45, mine: 1.7, ball: 1.6, lamp: 1.7 }, LAMP = 16000, GEMS = 10, HOLD = 15, GOALS = 3, BACK = 4; /* HURTS 每种玩法所有伤害一起乘多少（想打得更快、更慢就改它）；长明灯多少血、几颗源晶、守几秒、几个球、几秒后复活 */
const FOG = { wait: 24, step: 4.2, rings: 18, hold: 14, last: 3 }; /* 几秒后开始收、几秒收一圈、收几圈、停多久、最后每圈几秒 */
const cos = Math.cos, sin = Math.sin, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), diff = (a, b) => Math.atan2(sin(a - b), cos(a - b));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function createBrawl(canvas, o) {
  /* o: { char 我用谁, myName, mode 玩法, map 哪张场地（不写就随机）, level, touch, hooks: { onEnd(结果, 人已经走了) }, auto 自己也交给人机、sim 不画（测试用）、foes 别人用谁（测试用） } */
  const mode = BRAWL_MODES[o.mode] ? o.mode : "solo", RULE = BRAWL_MODES[mode], team = mode !== "solo", L = BRAWL_LEVELS[o.level] || BRAWL_LEVELS.normal, HURT = HURTS[mode];
  let raf = 0, last = 0, alive = true, paused = true, speed = 1, S = null, quiet = false, hidden = false, overFn = null, V = null;
  const tone = (k = 1) => (quiet || o.sim ? null : sfx.gain(k)); /* 出声音。quiet：结算页开着的时候后面的人接着打，但不出声 */
  const input = { mx: 0, my: 0, keys: {}, mouse: null, fire: false, sup: false };

  /* ================= 开局 ================= */
  const life = (K) => K.hp;
  function unit(i, char, at, side, mine, lv) {
    const K = KITS[char.id];
    return { id: i, me: mine, team: side, char, K, L: lv, skin: mine ? skinOf(char) : "", name0: shortName(char), name: mine ? o.myName || shortName(char) : shortName(char), k: {}, home: at, lives: 0,
      x: at.x, y: at.y, z: 0, vx: 0, vy: 0, kx: 0, ky: 0, mx: 0, my: 0, ang: team ? (side ? Math.PI / 2 : -Math.PI / 2) : ang(at, { x: S.M.w / 2, y: S.M.h / 2 }),
      hp: life(K), max: life(K), lag: life(K), lights: 0, gems: 0, ammo: K.ammo, reloadT: 0, charge: 0, dashCd: 0, dashMax: K.dash, lock: 0, n: -1, nAt: -9, act: null, run: null, ranAt: -9, dive: null, queue: null,
      inv: 0, safeT: 0, stunT: 0, stunOk: 0, laughT: 0, rootT: 0, slowT: 0, slowK: 0, burnT: 0, burnD: 0, burnN: 0, armorT: 0, lockT: 0, rockT: 0, guardT: 0, guardA: 0, rideT: 0, kingT: 0, quickT: 0, rageT: 0, rageK: 1, weakT: 0, stealT: 0, sealT: 0, emergeT: 0, flyT: 0,
      marks: 0, markT: 0, shield: 0, shieldT: 0, shieldEnd: null, shieldKind: "", spare: 0, hurtAt: -9, hitAt: -9, hurtBy: null, flashT: 0, seenT: 0, bush: 0, cane: null, dead: false, deadT: 0, place: 0, kills: 0, deaths: 0, dealt: 0, healed: 0, goals: 0, ai: makeBot(i), moved: 0 };
  }
  function reset() {
    const ids = Object.keys(BRAWL_MAPS).filter((k) => BRAWL_MAPS[k].mode === mode), M = makeMap(ids.includes(o.map) ? o.map : ids[Math.floor(Math.random() * ids.length)], Math.random() < 0.5);
    S = { mode, team, rule: RULE, M, units: [], minions: [], shots: [], zones: [], fx: [], parts: [], texts: [], jobs: [], items: [], props: [], feed: [], broke: [], time: 0, left: RULE.time, wait: 3, beat: 9, halt: 0, shake: 0, red: 0, over: null, aim: null, banner: null, eye: null, score: [0, 0], hold: null, mineT: 1, ball: null, extra: false, fog: null };
    const mine = KITS[(o.char || {}).id] ? o.char : CHARACTERS[0], others = o.foes ? o.foes.map((id) => CHARACTERS.find((c) => c.id === id)) : shuffle(CHARACTERS.filter((c) => KITS[c.id] && c.id !== mine.id));
    if (team) { const up = M.spawns.slice(0, 3), low = shuffle(M.spawns.slice(3)); low.forEach((at, i) => S.units.push(unit(i, i ? others[i - 1] : mine, at, 0, i === 0, i ? L : BRAWL_LEVELS.normal))); up.forEach((at, i) => S.units.push(unit(3 + i, others[(2 + i) % others.length], at, 1, false, L))); }
    else shuffle(M.spawns).forEach((at, i) => S.units.push(unit(i, i ? others[(i - 1) % others.length] : mine, at, i, i === 0, L)));
    if (!o.sim) for (const u of S.units) watchHp(u, 40);
    for (const c of M.crates) S.props.push({ kind: "crate", team: -1, x: c.x, y: c.y, X: c.X, Y: c.Y, r: 27, hp: 3000, max: 3000, shakeT: 0 }); for (const s of M.safes) S.props.push({ kind: "safe", team: s.team, x: s.x, y: s.y, X: s.X, Y: s.Y, r: 34, hp: LAMP, max: LAMP, lag: LAMP, shakeT: 0, warn: -9 });
    if (M.ball) S.ball = { x: M.ball.x, y: M.ball.y, z: 15, vx: 0, vy: 0, vz: 0, by: null, last: null, cool: 0, turn: 0, roll: 0 };
    if (!team) { const cx = Math.round(rand(-5, 5)), cy = Math.round(rand(-5, 5)), h = M.W / 2 - 3; S.fog = { on: false, n: 0, next: FOG.wait, L: 0, T: 0, R: 0, B: 0, to: [h + cx, h + cy, h - cx, h - cy], cx: (M.W / 2 + cx) * TILE, cy: (M.H / 2 + cy) * TILE, grow: 1 }; }
    say(RULE.name, RULE.goal, 2.8); if (V) V.enter(S);
  }
  const me = () => S.units[0], still = () => S.wait > 0 || S.halt > 0 || (team && !!S.over); /* 开打前、进球后、分出胜负后：都不能动手 */

  /* ================= 工具箱（给招式和人机用） ================= */
  const E = {
    get S() { return S; }, RAD, dist, ang, diff,
    wall: (x, y) => S.M.stop(x, y), foes: (u) => foes(u), still,
    allies: (u, R) => S.units.filter((v) => v !== u && v.team === u.team && !v.dead && !v.dive && dist(u, v) < R),
    /* 声音：自己的原音量，别人的越远越小，听不见就给 null */
    snd(u) { if (quiet || o.sim) return null; if (!u || u.me || u === S.eye) return sfx.gain(1); const m = S.eye || me(), k = clamp(1 - dist(u, m) / 900, 0, 1) * 0.6; return k < 0.06 || (u.bush && E.hidden(m, u)) ? null : sfx.gain(k); },
    shake(u, n, R = 260) { const m = S.eye || me(); if (u === m) S.shake = Math.max(S.shake, n); else { const d = dist(u, m); if (d < R) S.shake = Math.max(S.shake, n * (1 - d / R) * 0.8); } },
    /* 飘起来的字：离地 z 高 */
    text(x, y, z, t, c = "#fff", big = false, num = false) { const q = { x, y, z, z0: z, t, c, big, num, push: 0, life: big ? 1.1 : 0.8, T: big ? 1.1 : 0.8 }; if (!o.sim) spread(q); S.texts.push(q); return q; },
    /* 挂在一个人身上的字：从名字上面出来，不压着血条 */
    tag(u, t, c, big) { return E.text(u.x, u.y, over(u), t, c, big); },
    fx(q) { q.age = 0; S.fx.push(q); return q; },
    burst(x, y, c, n = 8, v = 180, z = 24) { if (o.sim) return; for (let i = 0; i < n; i++) { const a = rand(0, TAU), p = rand(v * 0.3, v); S.parts.push({ x, y, z: z + rand(-6, 8), vx: cos(a) * p, vy: sin(a) * p, vz: rand(40, 200), life: rand(0.3, 0.6), T: 0.6, c, r: rand(2.4, 5.4) }); } },
    dust(x, y, n = 3, c = "#e8dcc4") { if (o.sim) return; for (let i = 0; i < n; i++) { const t = rand(0.35, 0.65); S.parts.push({ x: x + rand(-9, 9), y: y + rand(-7, 7), z: 5, vx: rand(-46, 46), vy: rand(-36, 36), vz: rand(20, 70), life: t, T: t, c, r: rand(6, 11), puff: true }); } },
    /* 过 t 秒做一件事；人倒了就不做，被晕住也不做（keep 的照做） */
    later(u, t, fn, keep) { S.jobs.push({ u, t, fn, keep, lives: u ? u.lives : 0 }); },
    /* 草里的人：离得远、又没出手，就看不见；队友看见了也算看见 */
    hidden: (w, u) => u.team !== w.team && !!u.bush && u.seenT <= 0 && !S.units.some((v) => v.team === w.team && !v.dead && dist(v, u) < 125),
    /* 离 from 最近的敌人；u 是替谁找（拐杖替喜灵找） */
    near(from, R, see, ok, u = from) { let b = null, bd = R; for (const v of S.units) { if (v.team === u.team || v.dead || v.dive || (ok && !ok(v))) continue; const d = dist(from, v); if (d < bd && !(see && (E.hidden(u, v) || S.M.blocked(from, v)))) { bd = d; b = v; } } return b; },
    /* 离雾还有多远：负的就是在雾里 */
    gap(x, y) { const G = S.fog, M = S.M; return G ? Math.min(x - G.L * TILE, y - G.T * TILE, (M.W - G.R) * TILE - x, (M.H - G.B) * TILE - y) : 1e4; },
    /* 挥一片：半径 r、张开 w。tip：离得够远（鞭梢）更痛 */
    arc(u, a, r, w, h) { const G = []; for (const v of foes(u)) { const d = dist(u, v), s = d > RAD ? Math.asin(Math.min(1, RAD / d)) : 3; if (d > r + RAD * 0.8 || (Math.abs(diff(ang(u, v), a)) > w / 2 + s && d > RAD * 1.6) || S.M.blocked(u, v)) continue; const tip = h.tip && d > h.tip; if (hit(v, h.dmg * (tip ? h.tipK || 1.35 : 1), u, { ...h, ang: ang(u, v), tipped: tip })) G.push(v); } props(u, h.dmg, (p) => { const d = dist(u, p); return d < r + p.r && Math.abs(diff(ang(u, p), a)) < w / 2 + Math.asin(Math.min(1, p.r / Math.max(d, 1))); }); return G; },
    /* 刺一条：长 l、半宽 w */
    line(u, a, l, w, h) { const G = [], c = cos(a), s = sin(a), in_ = (v, r) => { const x = v.x - u.x, y = v.y - u.y, p = x * c + y * s; return p > -(h.back || 8) - (h.back ? r * 0.7 : 0) && p < l + r * 0.7 && Math.abs(-x * s + y * c) < w + r * 0.8; }; for (const v of foes(u)) if (in_(v, RAD) && !S.M.blocked(u, v)) { const tip = !!h.tip && dist(u, v) > h.tip; if (hit(v, h.dmg * (tip ? h.tipK || 1.35 : 1), u, { ...h, ang: h.back ? ang(u, v) : a, tipped: tip })) G.push(v); } props(u, h.dmg, (p) => in_(p, p.r)); return G; }, /* back：身后也打得到多远 */
    /* 一圈。once：同一招里打过的人不再打；ang 写了就统一往那边推，不写就往外推 */
    ring(x, y, r, { u, once, ...h }) { const G = [], c = { x, y }; for (const v of foes(u)) { if (dist(c, v) > r + RAD * 0.8 || (once && once.has(v))) continue; if (hit(v, h.dmg, u, { ...h, ang: h.ang ?? ang(c, v) })) G.push(v); if (once) once.add(v); } props(u, h.dmg, (p) => dist(c, p) < r + p.r && !(once && once.has(p)) && (once && once.add(p), true)); return G; },
    shot(s) { const q = { z: HAND + (s.u ? s.u.z : 0), d: 0, r: 8, kb: 60, hits: new Set(), T: [], ...s }; S.shots.push(q); return q; },
    zone(z) { z.T = z.t; z.age = 0; z.gap = 0; S.zones.push(z); },
    heal(u, n, by = u) { if (u.dead || !(n > 0)) return; const q = Math.min(n, u.max - u.hp); if (q < 1) return; u.hp += q; by.healed += q; if (q > 40 && (u.me || shown(u))) { u.gainNow = true; if (q > 200) E.fx({ t: 0.7, draw: (g, k) => F.heals(g, u.x, u.y, k) }); } E.snd(u)?.heal(); },
    shield(u, n, t, end = null, kind = "") { u.shield = Math.min(u.max * 0.6, u.shield + n); u.shieldT = t; u.shieldEnd = end; u.shieldKind = kind; },
    push(u, a, v, own) { u.kx += cos(a) * v; u.ky += sin(a) * v; if (!own && v >= 480) u.flyT = 0.5; },
    /* 只摆动作：T = [多久, 打出去的时候, 收手的时候] */
    act(u, n, T, a) { u.act = { n, T: T[0], A: T[1] / T[0], B: T[2] / T[0], t: 0, k: 0, ang: a, done: true }; u.ang = a; },
    /* 冲一段 */
    run(u, a, d, T, q = {}) { u.act = null; u.run = { a, v: d / T, t: 0, T, o: q, hits: new Set(), carry: [], tr: [] }; u.vx = u.vy = 0; if (q.inv !== false) u.inv = Math.max(u.inv, T + 0.03); if (q.armor) u.armorT = Math.max(u.armorT, T + 0.05); u.ang = a; E.dust(u.x, u.y, 5); },
    dive(u, a, T, end) { u.act = null; u.run = null; u.dive = { t: 0, T, end, a }; u.inv = Math.max(u.inv, T); E.dust(u.x, u.y, 8, "#a8764a"); E.burst(u.x, u.y, "#a8764a", 10, 160, 8); E.snd(u)?.burrow(); },
    /* 闪到一个地方。落点站不了人就往回收一点 */
    blink(u, x, y, kind) {
      const x0 = u.x, y0 = u.y, p = { x, y }; for (let i = 0; i <= 10; i++) { p.x = clamp(lerp(x, x0, i / 10), RAD, S.M.w - RAD); p.y = clamp(lerp(y, y0, i / 10), RAD, S.M.h - RAD); if (S.M.open(Math.floor(p.x / TILE), Math.floor(p.y / TILE))) break; } S.M.push(p, RAD);
      u.x = p.x; u.y = p.y; u.kx = u.ky = u.vx = u.vy = 0; u.act = u.run = null; u.jumped = true; const c = kind === "water" ? "#7fe4ff" : kind === "robe" ? "#f0c85a" : "#ffd24a", X = p.x, Y = p.y;
      if (kind === "robe") { E.fx({ t: 0.4, draw: (g, k) => { F.robe(g, x0, y0, k); F.robe(g, X, Y, 1 - k * 0.9, k < 0.7 ? 1 : 0); } }); E.snd(u)?.joy("robe"); E.text(x0, y0, over(u), "百衲衣", "#ffd98a"); }
      else E.fx({ t: 0.45, draw: (g, k) => { F.shock(g, x0, y0, 60, k, c, 9, 34); F.shock(g, X, Y, 64, k, c, 9, 34); } });
      E.fx({ t: 0.32, draw: (g, k) => F.streak(g, x0, y0, X, Y, 24, 22, k, c) }); E.burst(x0, y0, c, 9, 170, 24); E.burst(X, Y, c, 9, 170, 24); if (kind === "water") E.snd(u)?.shoot(null, "pool"); else if (kind !== "robe") E.snd(u)?.joy(kind === "swap" ? "swap" : "blink");
    },
    /* 凯里叫来一个分灵手下 */
    summon(u) {
      if (u.dead || S.minions.filter((m) => m.owner === u && !m.ko && !m.traitor).length >= 3) return; const a = rand(0, TAU), m = { minion: true, owner: u, team: u.team, x: u.x + cos(a) * 42, y: u.y + sin(a) * 42, z: 0, vx: 0, vy: 0, ang: u.ang, bob: rand(0, 6), spawn: 0.35, hits: 0, inv: 0, ko: false, dieT: 0, swing: -1, swung: false, cd: 0.3, flashT: 0, traitor: false, turnT: 0, life: 18, rush: 0 };
      S.M.push(m, 12); S.minions.push(m); E.burst(m.x, m.y, "#bff0c8", 9, 140, 20); E.snd(u)?.summon();
    },
    /* 砸碎 (x, y) 半径 r 里的墙 */
    smash(x, y, r) { let n = 0; for (let Y = Math.floor((y - r) / TILE); Y <= Math.floor((y + r) / TILE); Y++) for (let X = Math.floor((x - r) / TILE); X <= Math.floor((x + r) / TILE); X++) { const dx = Math.max(0, Math.abs(X * TILE + 30 - x) - 26), dy = Math.max(0, Math.abs(Y * TILE + 30 - y) - 26); if (Math.hypot(dx, dy) > r) continue; const c = S.M.tile(X * TILE + 30, Y * TILE + 30); if (!S.M.smash(X, Y)) continue; n++; S.broke.push([X, Y]); const col = c === "b" || c === "f" ? "#b9783f" : S.M.theme === "town" ? "#d8794e" : S.M.theme === "ford" ? "#b4c0da" : "#8f78d0"; E.burst(X * TILE + 30, Y * TILE + 30, col, 9, 260, 24); E.dust(X * TILE + 30, Y * TILE + 30, 3); } if (n) E.snd({ x, y })?.crack(); return n; },
    hit: (v, d, u, h) => hit(v, d, u, h), attack: (u, a) => attack(u, a), dash: (u, a) => dash(u, a), cast: (u, a, off) => cast(u, a, off), kick: (u, a, v) => kick(u, a, v)
  };
  /* 这个人能打到的：对面的人、对面的手下（倒戈的那个，主人也能打） */
  const foes = (u) => { const G = []; for (const v of S.units) if (v.team !== u.team && !v.dead && !v.dive) G.push(v); for (const m of S.minions) if (!m.ko && m.spawn < 0.2 && (m.team !== u.team || m.traitor)) G.push(m); return G; };
  const shown = (u) => !u.dead && !E.hidden(S.eye || me(), u);
  function say(t, sub = "", T = 2.4) { S.banner = { t, sub, life: T, T }; }

  /* 木箱和长明灯 */
  function props(u, dmg, inside) { for (const p of S.props.slice()) if (p.hp > 0 && p.team !== u.team && inside(p)) breakProp(p, dmg, u); }
  function breakProp(p, dmg, u) {
    const safe = p.kind === "safe", n = Math.min(p.hp, dmg * HURT * (u ? (1 + 0.07 * u.lights) * (u.me && !o.auto ? 1 : u.L.pow) : 1)); p.hp -= n; p.shakeT = 0.14; E.burst(p.x, p.y, safe ? "#ffe59a" : "#c98645", 5, 170, 26); E.snd(u)?.hit(safe, "yanxin"); if (u) { u.seenT = Math.max(u.seenT, 1); if (safe) { u.dealt += n; if (u.charge < u.K.need) u.charge = Math.min(u.K.need, u.charge + 0.3); } if (u.me && n >= 1) number(p, u, Math.round(n), {}); }
    if (safe && p.hp > 0) { if (p.team === me().team && S.time - p.warn > 6) { p.warn = S.time; say("长明灯在挨打", "", 1.4); tone()?.flash(); } return; } if (p.hp > 0) return;
    S.props.splice(S.props.indexOf(p), 1); S.M.clearTile(p.X, p.Y); E.burst(p.x, p.y, safe ? "#ffe59a" : "#8f5a34", 18, 260, 24); E.burst(p.x, p.y, "#ffcf5a", 10, 190, 30); E.dust(p.x, p.y, 6);
    if (safe) { E.shake(p, 12, 2000); E.fx({ t: 0.8, draw: (g, k) => { F.shock(g, p.x, p.y, 260, k, "#ffd24a", 20, 60); F.beam(g, p.x, p.y, 50, k, "#ffe59a"); } }); E.snd(null)?.crack(); if (!S.over) endTeam(1 - p.team, "长明灯碎了"); return; }
    drop(p.x, p.y, "light"); const r = Math.random(); if (r < 0.2) drop(p.x, p.y, "med"); else if (r < 0.36) drop(p.x, p.y, "star");
  }
  function drop(x, y, kind, v0 = 0) { const a = rand(0, TAU), v = rand(60, 130) + v0; S.items.push({ kind, x, y, z: 26, vx: cos(a) * v, vy: sin(a) * v, vz: rand(130, 210), age: 0, ph: rand(0, 6) }); }
  function pick(u, i) {
    if (i.kind === "light") { u.lights++; const m = Math.round(life(u.K) * 0.07); u.max += m; const g = u.gain; u.hp = Math.min(u.max, u.hp + m); u.gain = g; u.gainNow = false; if (u.me) E.tag(u, "灯火 +1", "#ffd24a"); }
    else if (i.kind === "med") E.heal(u, u.max * 0.35); else if (i.kind === "gem") { u.gems++; if (u.me) E.tag(u, "源晶 +1", "#e0a0ff"); }
    else { u.charge = Math.min(u.K.need, u.charge + u.K.need * 0.45); if (u.me) E.tag(u, "大招 +", "#7fc4ff"); }
    E.snd(u)?.coin(); E.burst(u.x, u.y, i.kind === "med" ? "#7dff8a" : i.kind === "star" ? "#7fc4ff" : i.kind === "gem" ? "#d088ff" : "#ffd24a", 8, 130, 30);
  }

  /* ================= 打中 ================= */
  function stun(v, t, laugh) { if (S.time < v.stunOk) t *= 0.35; if (t < 0.12) return; v.stunT = Math.max(v.stunT, t); v.stunOk = S.time + t + 1.3; v.laughT = laugh ? t : 0; v.act = null; v.queue = null; v.run = null; }
  const slow = (v, k, t) => { if (k >= v.slowK || v.slowT <= 0) v.slowK = k; v.slowT = Math.max(v.slowT, t); };
  /* h：ang 从哪个方向打来、kb 推多远、stun 晕多久、slow [慢多少, 几秒]、burn [每秒, 几秒]、mark 点几根蜡烛、charge 给出手的人攒几下大招、heavy 重、dot 持续伤害。返回有没有打中 */
  function hit(v, dmg, u, h = {}) {
    if (v.minion) return hitMinion(v, u, h); if (v.dead || S.wait > 0 || S.halt > 0 || (team && S.over)) return false;
    if (v.inv > 0 || v.safeT > 0 || v.dive || v.rockT > 0) { if (!h.dot && (v.rockT > 0 || v.safeT > 0) && !(v.tipT > S.time)) { v.tipT = S.time + 0.3; E.tag(v, "碰不到", "#fff0c0"); E.burst(v.x, v.y, "#e8d8a8", 4, 120, 30); } return false; }
    const a = h.ang ?? (u ? ang(u, v) : 0), wall = v.guardT > 0 ? v.guardA : v.run && v.run.o.guard ? v.run.a : null;
    if (wall != null && !h.dot && Math.abs(diff(a + Math.PI, wall)) < 1.25) { if (!(v.tipT > S.time)) { v.tipT = S.time + 0.25; E.tag(v, "挡住", "#ffe3a0"); } E.burst(v.x + cos(wall) * 40, v.y + sin(wall) * 40, "#ffe9b8", 6, 160, 26); E.snd(v)?.block(); return false; }
    if (u && !h.raw) dmg *= (1 + 0.07 * u.lights) * (u.K.mul ? u.K.mul(E, u) : 1) * (u.rageT > 0 ? u.rageK : 1) * (u.weakT > 0 ? 0.7 : 1) * (u.me && !o.auto ? 1 : u.L.pow) * rand(0.97, 1.03); dmg *= HURT;
    h.dmg = dmg * (v.run && v.run.o.soft ? v.run.o.soft : 1); h.ang = a; const raw = h.dmg; if (v.K.hurt && v.K.hurt(E, v, h) === false) return false; if (h.pure) h.dmg = Math.max(dmg, raw, h.dmg) * tankMul(v.char, h); /* 真伤（岩谷）：少掉血的都不算，护盾也不挡；带 tank 的打重装再乘 */
    let n = Math.max(1, Math.round(h.dmg)); const all = n;
    if (v.shield > 0 && !h.pure) { const q = Math.min(v.shield, n); v.shield -= q; n -= q; if (v.shield <= 0) { v.shield = 0; v.shieldEnd = null; E.snd(v)?.shieldBreak(); E.burst(v.x, v.y, "#ffffff", 10, 200, 30); } }
    v.hp -= n; if (v.lockT > 0 && v.hp < 1 && !h.noLock) v.hp = 1; v.hurtAt = S.time; const solid = v.armorT > 0 || v.lockT > 0;
    if (!h.dot) {
      v.hurtBy = u; v.hitAt = S.time; v.flashT = 0.1; v.seenT = Math.max(v.seenT, 1); if (h.kb && !solid) E.push(v, a, h.kb); if (h.stun && !solid) stun(v, h.stun, h.laugh); if (h.slow) slow(v, h.slow[0], h.slow[1]);
      if (h.burn) { v.burnD = h.burn[0]; v.burnT = Math.max(v.burnT, h.burn[1]); v.burnBy = u; } if (h.mark) { v.marks = Math.min(5, v.marks + h.mark); v.markT = 9; }
      const X = v.x - cos(a) * 14, Y = v.y - sin(a) * 14 + 6, c = u ? u.char.colors.glow : "#ffffff"; E.fx({ t: h.heavy ? 0.32 : 0.24, draw: (g, k) => F.pop(g, X, Y, 32, k, h.clang ? "#ffe9b8" : c, h.heavy ? 1.15 : 0.8) }); E.burst(v.x, v.y, h.clang ? "#ffe9b8" : c, h.heavy ? 8 : 4, h.heavy ? 240 : 170, 30); E.snd(v)?.hit(!!h.heavy, v.char.id); if (v.me) { S.shake = Math.max(S.shake, h.heavy ? 6 : 3); S.red = Math.min(1, S.red + 0.35); tone()?.hurt(); }
    }
    if (u) { u.dealt += all; if (!h.dot) { if (u.charge < u.K.need) { u.charge = Math.min(u.K.need, u.charge + (h.charge ?? 1)); if (u.me && u.charge >= u.K.need) { E.tag(u, "大招好了", "#ffd24a"); tone()?.empower(); } } if (u.K.deal) u.K.deal(E, u, v, h); } }
    number(v, u, all, h, n); if (v.hp <= 0) die(v, u, h.by || u); return true;
  }
  /* 伤害数字：同一个人很快又挨一下，就加在一起跳 */
  /* 飘着的字不叠在一起：新数字出来，挨着它的旧字往上让一行（ROW），慢慢挪；喊招的字自己找最上面的空。离人太高的早点淡掉。镜头斜着看，高 1 看着只有 0.55，往里 1 看着有 0.83 */
  const over = (u) => 178 + (u.z || 0) + (u.me ? 18 : 0) + (u.kingT > 0 ? 18 : 0) + (u.gems ? 50 : 0) + (u.marks ? 36 : 0);
  const ROW = 28, wide = (t) => t.t.length * (t.num ? 8 : t.big ? 15 : 10), high = (t) => (t.z + t.push) * 0.55 - t.y * 0.83;
  function spread(q) {
    let top = high(q), moved = false; for (const t of S.texts.filter((t) => Math.abs(t.x - q.x) < wide(t) + wide(q)).sort((a, b) => high(a) - high(b))) {
      const d = high(t) - top; if (d <= -ROW) continue; if (d >= ROW) break; if (!q.num || (d < 0 && !moved)) { q.z += (ROW + d) / 0.55; top = high(q); } else { t.push += (ROW - d) / 0.55; top = high(t); moved = true; }
    }
  }
  /* 伤害的数字：谁打谁都跳（看得见的才跳）。自己打的单独一个，别人打的合成一个；挨得很近、同一种颜色的几下加在一起。
     颜色（nums.js）：真伤白、重的那一下黄、别的红、全被护盾挡掉淡蓝。一下打掉一成半的血才放大。hurt：扣完护盾真的掉了多少 */
  const inSight = (v) => { const e = S.eye || me(); return v.me || v === e || (dist(v, e) < 760 && (v.team == null || v.kind || shown(v) || v.hp <= 0)); };
  function number(v, u, n, h = {}, hurt = n) {
    if (o.sim) return; paid(v, hurt); if (!inSight(v)) return; const near = (u && u.me) || v.me, kind = hurt > 0 ? kindOf(h.pure, h.heavy) : "shield", big = !v.kind && n > v.max * BIG_HIT, s = big ? 27 : h.dot ? 14 : near ? 18 : 15;
    const key = (u && u.me ? "my" : "others") + kind, P = v.num || (v.num = {}), q = P[key]; if (q && S.time - q.at < 0.34 && S.time - q.t0 < 0.9 && q.txt.life > 0) { q.n += n; q.at = S.time; q.txt.t = String(q.n); q.txt.life = q.txt.T; q.txt.pop = 0.12; q.txt.s = Math.max(q.txt.s, s); if (Math.abs(v.x - q.txt.x) + Math.abs(v.y - q.txt.y) > 60) { q.txt.x = v.x; q.txt.y = v.y; } return; }
    const txt = E.text(v.x + rand(-8, 8), v.y, v.kind === "crate" ? 78 : over(v), String(n), NUM[kind], false, true); txt.s = s; txt.pop = 0.12; P[key] = { t0: S.time, at: S.time, n, txt };
  }
  /* 回血（绿）、雾里掉血这些没跳过数字的，记着账，这里补 */
  function settle(dt) { if (o.sim) return; for (const u of S.units) owed(u, dt, (n, kind) => { n = Math.round(n); if (n < 1 || (u.dead && kind === "heal") || !inSight(u)) return; const t = E.text(u.x + rand(-8, 8), u.y, over(u), (kind === "heal" ? "+" : "") + n, NUM[kind], false, true); t.s = u.me ? 17 : 14; t.pop = 0.1; }); }
  function hitMinion(m, u, h) {
    if (m.ko || m.inv > 0 || m.spawn > 0.2) return false; m.flashT = 0.12; m.inv = 0.4; m.x += cos(h.ang || 0) * 12; m.y += sin(h.ang || 0) * 12; E.burst(m.x, m.y, m.traitor ? "#ff7a7a" : "#cfffe0", 6, 150, 24); E.snd(u)?.hit(false, "kairi");
    if (!m.traitor && m.owner.kingT > 0) { E.text(m.x, m.y, 50, "不倒", "#ffd24a"); return true; } m.hits += h.heavy ? 2 : 1; if (u && u !== m.owner && u.charge < u.K.need) u.charge = Math.min(u.K.need, u.charge + 0.4 * (h.charge ?? 1)); if (m.hits >= 2) { m.ko = true; m.dieT = 0; } return true;
  }
  function die(v, u, by = u) { /* by：写在击倒记录里的名字（倒戈的手下不算谁打的） */
    if (v.dead) return; if (v.K.down && v.K.down(E, v)) return;
    if (v.spare) { v.hp = Math.round(v.max * v.spare); v.spare = 0; v.inv = 1.2; v.stunT = 0; v.burnT = 0; E.tag(v, "站起来了", "#7fc4ff", true); E.fx({ t: 0.8, draw: (g, k) => { F.beam(g, v.x, v.y, 36, k, "#7fc4ff"); F.shock(g, v.x, v.y, 120, k, "#ffffff", 12, 30); } }); E.snd(v)?.revive(); return; }
    if (S.ball && S.ball.by === v) loose(v, 160); v.dead = true; v.hp = 0; v.deadT = 0; v.deaths++; v.lives++; v.act = v.run = v.dive = null; v.cane = null; v.k.needle = null; for (const m of S.minions) if (m.owner === v) { m.ko = true; m.dieT = 0; }
    if (u && u !== v) { u.kills++; if (u.me) say(`击倒 ${v.name}`, team ? "" : `第 ${u.kills} 个`, 1.4); } S.feed.push({ a: by && by !== v ? by : null, b: v, t: 6 });
    for (let i = 0; i < v.gems; i++) drop(v.x, v.y, "gem", i * 8); v.gems = 0; const c = v.char.colors.glow; E.burst(v.x, v.y, c, 24, 280, 30); E.dust(v.x, v.y, 7); E.fx({ t: 0.6, draw: (g, k) => F.shock(g, v.x, v.y, 92, k, c, 12, 50) }); E.snd(v)?.ko(v.char.id);
    if (team) return; v.place = S.units.filter((q) => !q.dead).length + 1; for (let i = 0; i < 1 + Math.ceil(v.lights / 2); i++) drop(v.x, v.y, "light"); if (Math.random() < 0.4) drop(v.x, v.y, "med");
    const left = S.units.filter((q) => !q.dead); if (v.me) { S.eye = u && !u.dead ? u : left[0] || v; endSolo(v.place, by); } else { if (left.length === 1) endSolo(left[0].me ? 1 : 0); if (S.eye === v) S.eye = u && !u.dead ? u : left[0]; }
  }
  /* 3 对 3：倒下几秒后从自己那边再出来；刚出来有一小会儿打不到，一出手就没了 */
  function back(u, quick) { Object.assign(u, { dead: false, deadT: 0, x: u.home.x, y: u.home.y, z: 0, vx: 0, vy: 0, kx: 0, ky: 0, hp: u.max, lag: u.max, ammo: u.K.ammo, reloadT: 0, dashCd: 0, act: null, run: null, dive: null, queue: null, stunT: 0, rootT: 0, slowT: 0, burnT: 0, weakT: 0, stealT: 0, sealT: 0, rockT: 0, guardT: 0, lockT: 0, armorT: 0, kingT: 0, rideT: 0, rageT: 0, quickT: 0, marks: 0, shield: 0, shieldEnd: null, spare: 0, hurtAt: -9, safeT: quick ? 0 : 2.4, ang: u.team ? Math.PI / 2 : -Math.PI / 2, jumped: true, k: {} }); clearHp(u); if (quick) return; E.fx({ t: 0.7, draw: (g, k) => F.beam(g, u.x, u.y, 32, k, u.team === me().team ? "#6ab8ff" : "#ff7a6a") }); if (u.me) tone()?.revive(); }

  /* ================= 分出胜负 ================= */
  const worth = (u) => u.dealt / 700 + u.kills * 2.5 + u.healed / 900 + u.goals * 6 + u.gems * 0.6;
  /* 两边的长明灯各还剩几成 */
  const lampLeft = () => [0, 1].map((t) => { const p = S.props.find((s) => s.kind === "safe" && s.team === t); return p ? Math.max(0, p.hp / p.max) : 0; });
  function result(win, place) { /* win：1 赢、0 平、-1 输；place：求生的名次 */
    const u = me(), i = team ? 1 - win : place - 1, pay = Math.round((team ? PAY.team : PAY.solo)[i] * L.pay), cup = (team ? CUPS.team : CUPS.solo)[i], side = S.units.filter((q) => !team || q.team === (win < 0 ? 1 - u.team : u.team)), star = side.slice().sort((p, q) => worth(q) - worth(p))[0];
    return { mode, map: S.M.name, win, rank: place, total: S.units.length, reward: pay, cups: cup > 0 ? Math.max(1, Math.round(cup * L.cup)) : cup, kills: u.kills, deaths: u.deaths, dealt: Math.round(u.dealt), healed: Math.round(u.healed), lights: u.lights, goals: u.goals, time: Math.round(S.time), score: mode === "lamp" ? lampLeft().map((v) => (v > 0 ? Math.max(1, Math.round(100 * v)) : 0)) : S.score.slice(), star: team ? star.id : -1, winner: "", by: "", fog: false,
      units: S.units.map((q) => ({ id: q.id, char: q.char.id, skin: q.skin, name: q.name, me: q.me, team: q.team, kills: q.kills, deaths: q.deaths, dealt: Math.round(q.dealt), healed: Math.round(q.healed), goals: q.goals })) };
  }
  /* 打到一半走人（退出、重开、回大厅）：奖杯照走的那一刻算，不然快输了退出就不扣。求生：现在还剩几个人，就算第几名；3 对 3：领先算平，不然算输。源晶不给。
     开打不到 5 秒、测试用的不算 */
  function leftNow() {
    if (!S || S.over || o.sim || S.wait > 0 || S.time < 5) return null; const u = me(); let r;
    if (!team) { const place = S.units.filter((q) => !q.dead).length; r = result(place === 1 ? 1 : place <= 4 ? 0 : -1, place); r.by = ""; r.winner = ""; }
    else { const [a, b] = mode === "lamp" ? lampLeft() : S.score; r = result((u.team ? b - a : a - b) > 0 ? 0 : -1, 0); }
    return { ...r, reward: 0, quit: true };
  }
  function endSolo(place, by) {
    if (S.over || !place) return; const u = me(), left = S.units.filter((q) => !q.dead), d = result(place === 1 ? 1 : place <= 4 ? 0 : -1, place); d.by = by && by !== u ? by.name : ""; d.fog = place > 1 && !by; d.winner = place > 1 && left.length === 1 ? left[0].name : ""; S.over = { win: place === 1 ? 1 : -1, t: 0, sent: false, data: d };
    if (place === 1) { say("活到最后", "这一夜是你的", 3); u.inv = 9; u.act = null; tone()?.win(); } else { say(`第 ${place} 名`, by ? `被 ${by.name} 击倒` : "被长夜之雾吞没", 2.4); tone()?.lose(); }
  }
  function endTeam(winner, why) { /* winner：0 我们、1 对面、-1 平 */
    if (S.over) return; const w = winner < 0 ? 0 : winner === me().team ? 1 : -1; S.over = { win: w, side: winner, t: 0, sent: false, data: result(w, 0) }; say(w > 0 ? "胜利" : w ? "失败" : "平局", why, 3); if (w > 0) tone()?.win(); else tone()?.lose(); for (const u of S.units) { u.act = u.run = null; u.queue = null; u.mx = u.my = 0; }
  }

  /* ================= 足球 ================= */
  /* 球从身上掉下来 */
  function loose(u, v = 120) { const B = S.ball, a = rand(0, TAU); B.by = null; B.last = u; B.cool = 0.5; B.vx = cos(a) * v; B.vy = sin(a) * v; B.vz = 160; B.hot = 0; }
  function kick(u, a, v = 900) { const B = S.ball; if (!B || B.by !== u) return false; B.by = null; B.last = u; B.cool = 0.35; B.x = u.x + cos(a) * 24; B.y = u.y + sin(a) * 24; if (!S.M.open(Math.floor(B.x / TILE), Math.floor(B.y / TILE))) { B.x = u.x; B.y = u.y; } B.z = 16; B.vx = cos(a) * v; B.vy = sin(a) * v; B.vz = 150; B.kick = { team: u.team }; B.hot = v > 1000 ? 0.8 : 0.3; u.lock = 0.3; u.seenT = 1; u.safeT = 0; E.act(u, 0, [0.34, 0.06, 0.16], a); E.snd(u)?.swing(true, u.char.id); E.snd(u)?.land(false); E.fx({ t: 0.25, draw: (g, k) => F.pop(g, u.x + cos(a) * 30, u.y + sin(a) * 30, 18, k, "#ffd24a", 0.8) }); return true; }
  function tickBall(dt) {
    const B = S.ball, M = S.M; if (B.cool > 0) B.cool -= dt; if (B.hot > 0) B.hot -= dt; const free = (x, y) => M.open(Math.floor(x / TILE), Math.floor(y / TILE));
    if (B.by) { const u = B.by; if (u.dead || u.stunT > 0 || u.dive || u.run || u.jumped) { if (u.run) { B.by = null; B.last = u; B.cool = 0.28; B.vx = cos(u.run.a) * 420; B.vy = sin(u.run.a) * 420; B.vz = 90; } else loose(u); } else { const x = u.x + cos(u.ang) * 27, y = u.y + sin(u.ang) * 27; B.x = lerp(B.x, free(x, y) ? x : u.x, Math.min(1, dt * 22)); B.y = lerp(B.y, free(x, y) ? y : u.y, Math.min(1, dt * 22)); B.z = 14; B.vx = u.vx; B.vy = u.vy; } }
    else {
      const n = Math.max(1, Math.ceil(Math.hypot(B.vx, B.vy) * dt / 14)); for (let i = 0; i < n; i++) { const x = B.x + B.vx * dt / n, y = B.y + B.vy * dt / n, r = 13, sx = Math.sign(B.vx) * r, sy = Math.sign(B.vy) * r; if (free(x + sx, B.y)) B.x = x; else { if (Math.abs(B.vx) > 200) E.snd(B)?.land(false); B.vx *= -0.72; } if (free(B.x, y + sy)) B.y = y; else { if (Math.abs(B.vy) > 200) E.snd(B)?.land(false); B.vy *= -0.72; } if (scored()) return; }
      B.vz -= 700 * dt; B.z += B.vz * dt; if (B.z < 14) { B.z = 14; B.vz = Math.abs(B.vz) > 60 ? -B.vz * 0.5 : 0; } const e = Math.exp(-(B.z > 20 ? 1.3 : 2.1) * dt); B.vx *= e; B.vy *= e;
      let b = null, bd = 36; for (const u of S.units) { if (u.dead || u.dive || u.stunT > 0 || u.run || (u === B.last && B.cool > 0)) continue; const d = dist(u, B); if (d < bd) { bd = d; b = u; } } if (b) { B.by = b; b.act = null; b.queue = null; B.hot = 0; E.snd(b)?.click?.(); if (b.me) tone(0.7)?.coin(); }
    }
    B.roll += Math.hypot(B.vx, B.vy) * dt / 15; if (Math.hypot(B.vx, B.vy) > 20) B.turn = Math.atan2(B.vy, B.vx); scored();
  }
  function scored() { const B = S.ball; if (S.halt > 0 || S.over) return false; for (const G of S.M.goals) if (B.x > G.x0 + 6 && B.x < G.x1 - 6 && (G.Y ? B.y > S.M.h - TILE * 1.2 : B.y < TILE * 1.2)) { goal(1 - G.team); return true; } return false; }
  function goal(t) {
    const B = S.ball, u = B.by || B.last, own = u && u.team !== t; if (u && !own) u.goals++; S.score[t]++; S.halt = 2.6; const mine = t === me().team; say(own ? "乌龙球" : "进球", u ? `${u.name} 踢进了一个` : "", 2.4); if (mine) tone()?.roundWin(); else tone()?.roundLose(); E.shake(B, 9, 3000); const x = B.x, y = B.y; E.burst(x, y, "#ffd24a", 40, 420, 30); E.burst(x, y, mine ? "#6ab8ff" : "#ff7a6a", 30, 360, 30); E.fx({ t: 0.9, draw: (g, k) => { F.shock(g, x, y, 220, k, "#ffd24a", 20, 60); } }); B.by = null; B.vx *= 0.2; B.vy = 0;
  }
  function kickoff() { S.halt = 0; S.shots = []; S.zones = []; S.jobs = []; S.minions = []; for (const u of S.units) { u.lives++; back(u, true); u.ai = makeBot(u.id); } Object.assign(S.ball, { x: S.M.ball.x, y: S.M.ball.y, z: 15, vx: 0, vy: 0, vz: 0, by: null, last: null, cool: 0, hot: 0 }); S.wait = 1.6; S.beat = 9; if (V) V.jump(); }

  /* ================= 出手 ================= */
  const helpless = (u) => u.dead || still() || u.stunT > 0 || !!u.dive || u.rockT > 0;
  const SHOTS = { arrow: "arrow", water: "water", orb: "orb" };
  /* 普攻。返回 true 打出去了，"wait" 等一下就能打 */
  function attack(u, a) {
    if (helpless(u)) return u.dive || u.stunT > 0 || u.dead ? false : "wait"; if (S.ball && S.ball.by === u) { if (u.lock > 0) return "wait"; return kick(u, a); }
    const K = u.K, flash = canDodgeAtk(u.char) && ((u.run && !u.run.cut) || S.time - u.ranAt < 0.14); if ((u.run && !flash) || (u.lock > 0 && !flash)) return "wait"; if (u.ammo < 1) return false;
    u.ammo--; u.n = S.time - u.nAt < 1.6 ? (u.n + 1) % 3 : 0; const m = K.time(u, u.n), a0 = flash ? Math.min(m.a0, 0.03) : m.a0; if (flash) { if (u.run) u.run.cut = true; u.ranAt = -9; E.tag(u, "闪攻", "#ffd24a"); }
    u.nAt = S.time + m.t; u.act = { n: u.n, T: m.t, A: a0 / m.t, B: m.a1 / m.t, a0, t: 0, k: 0, ang: a, flash, done: false }; u.lock = m.lock; u.ang = a; u.seenT = 1.2; u.safeT = 0; u.queue = null; if (K.begin) K.begin(E, u); return true;
  }
  function release(u) { const A = u.act, K = u.K; A.done = true; const q = E.snd(u); if (q) { if (SHOTS[K.sound]) q.shoot(u.char.id, SHOTS[K.sound]); else if (K.sound !== "dust") q.swing(!!K.heavy || A.n === 2, u.char.id); } K.fire(E, u, A.ang, A.n, A.flash); }
  function dash(u, a) { /* 妙具 */
    if (helpless(u) || u.run) return false; const K = u.K; if (K.again && (u.cane || u.k.flag)) { if (K.again(E, u, a)) return true; } if (u.dashCd > 0) return false;
    u.dashCd = u.dashMax = u.rideT > 0 ? 1 : K.dash; u.act = null; u.queue = null; u.lock = 0; u.ang = a; E.snd(u)?.dash(u.char.id); K.go(E, u, a); return true;
  }
  /* 大招。off：想放到离自己多远的地方（选落点的大招才用） */
  function cast(u, a, off) {
    if ((helpless(u) && !(u.K.free && u.stunT > 0 && !u.dead && !still() && !u.dive && !(u.rockT > 0))) || u.charge < u.K.need || u.sealT > 0 || u.run) return false; const K = u.K; /* free：岩谷晕着也能放止戈 */ if (S.ball && S.ball.by === u) { u.charge = 0; E.tag(u, "大力一脚", "#ffd24a", true); return kick(u, a, 1500); }
    u.charge = 0; u.queue = null; u.lock = 0.3; u.seenT = 1.6; u.safeT = 0; E.act(u, "sup", K.supT, a); E.snd(u)?.skill(u.char.id); if (shown(u)) E.tag(u, K.cry ? K.cry(E, u) : K.say.sup[0], "#ffd24a", true); const c = u.char.colors.glow; E.fx({ t: 0.45, draw: (g, k) => F.shock(g, u.x, u.y, 78, k, c, 9, 36) }); K.sup(E, u, a, off || [cos(a) * 240, sin(a) * 240], 1); return true;
  }

  /* ================= 每一帧 ================= */
  function control(u, dt) { /* 我自己：摇杆或键盘 */
    let x = input.mx, y = input.my; const K = input.keys; if (!x && !y) { x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); y = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } u.mx = x; u.my = y;
    if (input.fire && !u.queue && u.lock < 0.12 && !u.act && !(S.ball && S.ball.by === u)) u.queue = { a: aimFrom(input.fire === "key" ? null : mouseVec(), "atk").a, t: 0.12 }; /* 按着不放：一直打 */
  }
  const DOWN = ["inv", "safeT", "stunT", "laughT", "rootT", "slowT", "armorT", "lockT", "rockT", "guardT", "rideT", "kingT", "quickT", "rageT", "weakT", "sealT", "flashT", "seenT", "lock", "dashCd", "flyT", "emergeT"];
  function tickUnit(u, dt) {
    for (const k of DOWN) if (u[k] > 0) u[k] = Math.max(0, u[k] - dt); const K = u.K, halt = still(); u.jumped = false;
    u.lag += (u.hp - u.lag) * Math.min(1, dt * 5); if (u.dead) { u.deadT += dt; if (team && !S.over && u.deadT > BACK) back(u); return; }
    if (u.markT > 0 && (u.markT -= dt) <= 0) u.marks = 0; if (u.slowT <= 0) u.slowK = 0;
    if (u.shieldT > 0 && (u.shieldT -= dt) <= 0) { const n = u.shield, f = u.shieldEnd; u.shield = 0; u.shieldEnd = null; u.shieldKind = ""; if (f && n > 0) f(n); }
    if (u.burnT > 0) { u.burnT -= dt; if ((u.burnN += dt) >= 0.5) { u.burnN = 0; hit(u, u.burnD * 0.5, u.burnBy, { dot: true }); if (u.dead) return; } if (!o.sim && Math.random() < dt * 16) S.parts.push({ x: u.x + rand(-10, 10), y: u.y + 4, z: rand(10, 52), vx: 0, vy: 0, vz: 70, life: 0.4, T: 0.4, c: "#ff8a2e", r: 5, puff: true }); }
    if (u.ammo < K.ammo) { u.reloadT += dt * (u.act && !u.act.done ? 0.4 : 1); if (u.reloadT >= K.reload) { u.reloadT = 0; u.ammo++; } } else u.reloadT = 0;
    if (K.tick) K.tick(E, u, dt); if (u.dead) return;
    if (halt) { u.mx = u.my = 0; } else if (u.me && !o.auto) control(u, dt); else think(E, u, dt); if (u.queue) { u.queue.t -= dt; const r = attack(u, u.queue.a); if (r !== "wait" || u.queue.t <= 0) u.queue = null; } if (u.dead) return;
    /* 出招 */
    if (u.act) { const A = u.act; A.t += dt; A.k = Math.min(1, A.t / A.T); if (!A.done && A.t >= A.a0) release(u); if (u.act === A && A.t >= A.T) u.act = null; }
    /* 走 */
    const x0 = u.x, y0 = u.y, stay = u.stunT > 0 || u.rootT > 0 || u.rockT > 0;
    if (u.run) {
      const R = u.run, q = R.o, k0 = R.t / R.T; R.t += dt; const step = R.v * dt * (1.25 - 0.5 * k0), dx = cos(R.a) * step, dy = sin(R.a) * step; u.vx = cos(R.a) * R.v; u.vy = sin(R.a) * R.v; u.x += dx; u.y += dy; if (q.hop) u.z = Math.max(0, 4 * q.hop * k0 * (1 - k0)); if (q.smash) E.smash(u.x + cos(R.a) * 30, u.y + sin(R.a) * 30, q.smash); const wall = S.M.push(u, RAD);
      if (!o.sim) { R.tr.push([u.x, u.y, 24 + u.z]); if (R.t < dt * 1.5) { const T = R.tr, c = q.trail || u.char.colors.glow; E.fx({ t: R.T + 0.24, draw: (g, k) => { const e = clamp((1 - k) * 2.4, 0, 1); F.trail(g, T, 22, c, 0.55 * e); F.trail(g, T, 9, "#ffffff", 0.7 * e); } }); } }
      if (q.dmg || q.pass) for (const v of foes(u)) { if (R.hits.has(v) || dist(u, v) > 46) continue; R.hits.add(v); if (q.dmg && hit(v, q.dmg, u, { ang: R.a, kb: q.carry ? 0 : q.kb || 200, stun: q.stun, heavy: q.heavy, charge: q.heavy ? 0 : 0.6 })) { if (q.carry && !v.minion && !(v.armorT > 0)) R.carry.push(v); E.shake(u, 4); } if (q.pass && !v.minion) q.pass(v); }
      if (q.dmg) props(u, q.dmg * dt * 7, (p) => dist(u, p) < 54);
      for (const v of R.carry) { if (v.dead || v.inv > 0) continue; const tx = u.x + cos(R.a) * 38, ty = u.y + sin(R.a) * 38; v.x = lerp(v.x, tx, 0.5); v.y = lerp(v.y, ty, 0.5); v.vx = v.vy = 0; if (S.M.push(v, RAD) && q.wall && dist(v, { x: tx, y: ty }) > 9 && !R.wall) { R.wall = true; for (const w of R.carry) { stun(w, q.wall); E.tag(w, "撞墙", "#ffd9a0"); } E.shake(u, 9, 420); E.snd(u)?.crack(); E.dust(v.x, v.y, 10); R.t = R.T; } }
      if (wall && q.dmg && !q.smash && Math.abs(diff(Math.atan2(u.y - y0, u.x - x0), R.a)) > 1.2) R.t = R.T;
      if (R.t >= R.T) { if (u.run === R) u.run = null; u.ranAt = S.time; u.z = 0; for (const v of R.carry) E.push(v, R.a, 260); u.vx = cos(R.a) * K.spd * 0.6; u.vy = sin(R.a) * K.spd * 0.6; if (q.end) q.end(); }
    } else {
      let sp = K.spd * (K.fast ? K.fast(u) : 1) * (1 - u.slowK) * (u.rageT > 0 && !(u.rageK < 1.3) ? 1.25 : 1) /* 梅墨的落笔只加伤害，不加速 */ * (u.guardT > 0 ? 0.6 : 1) * (u.quickT > 0 ? 1.15 : 1) * (u.rideT > 0 && u.char.id !== "tengxi" ? 1.3 : 1); if (u.act) sp *= K.slow; if (u.dive) sp *= 1.45; if (S.ball && S.ball.by === u) sp *= 0.8; const f = Math.min(1, dt * 16);
      u.vx += ((stay ? 0 : u.mx * sp) - u.vx) * f; u.vy += ((stay ? 0 : u.my * sp) - u.vy) * f; u.x += (u.vx + u.kx) * dt; u.y += (u.vy + u.ky) * dt; const e = Math.exp(-6 * dt), kv = Math.hypot(u.kx, u.ky); u.kx *= e; u.ky *= e;
      if (S.M.push(u, RAD) && u.flyT > 0 && kv > 330 && Math.hypot(u.x - x0, u.y - y0) < kv * dt * 0.6) { u.flyT = 0; u.kx = u.ky = 0; stun(u, 0.4); E.tag(u, "撞墙", "#ffd9a0"); E.dust(u.x, u.y, 8); E.shake(u, 6, 300); E.snd(u)?.crack(); }
      if (u.dive) { const Q = u.dive; Q.t += dt; if (Math.random() < dt * 30) E.dust(u.x, u.y, 1, "#b98a5c"); if (Q.t >= Q.T) { u.dive = null; u.emergeT = 0.2; u.inv = 0.15; E.snd(u)?.emerge(); E.burst(u.x, u.y, "#a8764a", 12, 200, 8); if (Q.end) Q.end(); } }
      if (!u.act && !u.dive && Math.hypot(u.mx, u.my) > 0.2 && !stay) u.ang = Math.atan2(u.my, u.mx); if (u.guardT > 0) u.ang = u.guardA;
    }
    u.moved = Math.hypot(u.x - x0, u.y - y0); u.bush = S.M.bush(u.x, u.y);
    if (S.time - u.hurtAt > 3 && S.time - u.nAt > 1.6 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.13 * (K.regen || 1) * dt); /* 躲一会儿就回血 */
    /* 长夜之雾 */
    u.inFog = !!S.fog && S.fog.on && E.gap(u.x, u.y) < 0; if (u.inFog && !(S.over && u.me)) { const n = (110 + u.max * lerp(0.06, 0.2, clamp((S.time - 50) / 70, 0, 1))) * dt; u.hurtAt = S.time; if (u.rockT <= 0) { if (u.shield > 0) u.shield = Math.max(0, u.shield - n); else u.hp -= n; } if ((u.fogT = (u.fogT || 0) - dt) <= 0) { u.fogT = 0.5; if (u.me) { S.red = Math.max(S.red, 0.5); tone(0.6)?.hurt(); } } if (u.hp <= 0) { if (u.lockT > 0) u.hp = 1; else die(u, S.time - u.hitAt < 5 ? u.hurtBy : null); } }
  }
  function tickMinion(m, dt) {
    m.spawn -= dt; m.flashT -= dt; m.inv -= dt; m.cd -= dt; m.life -= dt; if (m.ko) { m.dieT += dt; return; } if (m.life <= 0 || m.owner.dead) { m.ko = true; m.dieT = 0; return; } if (m.traitor && (m.turnT += dt) > 6) { m.ko = true; m.dieT = 0; return; } if (m.spawn > 0 || still()) return;
    let T = null, bd = 460; for (const v of S.units) { if (v.dead || v.dive || (m.traitor ? v !== m.owner : v.team === m.team || E.hidden(m.owner, v))) continue; const d = dist(m, v); if (d < bd) { bd = d; T = v; } }
    if (m.swing >= 0) { m.swing += dt; if (!m.swung && m.swing >= 0.24) { m.swung = true; if (T && bd < 74) hit(T, (m.owner.kingT > 0 && !m.traitor ? 340 : 170) * (m.rush ? 1.5 : 1), m.traitor ? null : m.owner, { ang: ang(m, T), kb: 70, charge: 0.4, by: m.traitor ? { name: "倒戈的手下", team: -1 } : null }); m.rush = 0; E.snd(m)?.swing(false, "kairi"); } if (m.swing > 0.45) { m.swing = -1; m.cd = rand(0.7, 1.1); } m.vx = m.vy = 0; return; }
    let g = T, near = 48; if (!T || (dist(m, m.owner) > 520 && !m.traitor)) { const i = S.minions.filter((q) => q.owner === m.owner).indexOf(m), a = m.owner.ang + Math.PI + (i - 1) * 0.9; g = { x: m.owner.x + cos(a) * 52, y: m.owner.y + sin(a) * 52 }; near = 14; }
    const d = dist(m, g); if (T && g === T && d < 62 && m.cd <= 0) { m.swing = 0; m.swung = false; m.ang = ang(m, T); return; }
    if (d > near) { let to = [g.x, g.y]; if (d > 90) { if ((m.wayT = (m.wayT || 0) - dt) <= 0 || !m.way) { m.wayT = 0.35; m.way = S.M.route(m.x, m.y, g.x, g.y); } if (m.way) to = m.way; } const a = Math.atan2(to[1] - m.y, to[0] - m.x), v = 260; m.vx = cos(a) * v; m.vy = sin(a) * v; m.x += m.vx * dt; m.y += m.vy * dt; m.ang = a; S.M.push(m, 12); } else m.vx = m.vy = 0;
    for (const q of S.minions) if (q !== m && !q.ko) { const e = dist(m, q); if (e < 26 && e > 0) { m.x += (m.x - q.x) / e * 40 * dt; m.y += (m.y - q.y) / e * 40 * dt; } }
  }
  function endShot(s) { s.gone = true; if (s.end) s.end(s.x, s.y); if (s.splash) E.ring(s.x, s.y, s.splash[0], { u: s.u, dmg: s.dmg * s.splash[1], kb: 60, once: s.hits, charge: 0.4 }); else if (!s.back && !s.end) { const c = s.u ? s.u.char.colors.glow : "#fff", { x, y, z } = s; E.burst(x, y, c, 4, 130, z); E.fx({ t: 0.18, draw: (g, k) => F.pop(g, x, y, z, k, c, 0.5) }); } }
  const turnBack = (s) => { s.home2 = true; s.hits.clear(); s.dmg *= s.back; s.thru = true; };
  function tickShot(s, dt) {
    const u = s.u, M = S.M; if (s.home2) { if (!u || u.dead || dist(s, u) < 30) { s.gone = true; return; } s.ang = ang(s, u); }
    else if (s.home) { let b = null, bs = 0; for (const v of foes(u)) { if (v.minion || s.hits.has(v)) continue; const d = dist(s, v), q = Math.abs(diff(ang(s, v), s.ang)); if (d > 520 || q > 1) continue; const c = 1.2 - q - d / 900; if (c > bs) { bs = c; b = v; } } if (b) s.ang += clamp(diff(ang(s, b), s.ang), -s.home * dt, s.home * dt); }
    if (s.tail && !o.sim) { s.T.push([s.x, s.y, s.z]); if (s.T.length > s.tail) s.T.shift(); } const len = s.spd * dt * (s.home2 ? 1.25 : 1), n = Math.max(1, Math.ceil(len / 13));
    for (let i = 0; i < n && !s.gone; i++) {
      const cx = cos(s.ang), cy = sin(s.ang), ox = s.x, oy = s.y; s.x += cx * len / n; s.y += cy * len / n; s.d += len / n;
      /* 打到人 */
      for (const v of foes(u)) {
        if (s.hits.has(v)) continue; const x = v.x - s.x, y = v.y - s.y; if (s.w ? !(Math.abs(x * cx + y * cy) < 30 && Math.abs(-x * cy + y * cx) < s.w + RAD * 0.5) : Math.hypot(x, y) > s.r + RAD) continue;
        s.hits.add(v); const ok = hit(v, s.dmg * (1 + (s.far || 0) * Math.min(1, s.d / s.range)), u, { ang: s.ang, kb: s.carry ? 0 : s.kb, heavy: s.heavy, slow: s.slow, charge: s.charge }); if (ok && s.hit && !v.minion && !v.dead) s.hit(v); if (s.pierce) { if (s.carry && ok && !v.minion && !(v.armorT > 0)) (s.load = s.load || []).push(v); continue; }
        if (s.hop) { const t = E.near(s, 300, false, (q) => !s.hits.has(q) && !M.blocked(s, q), u); if (t) { s.dmg *= s.hop; s.hop = 0; s.ang = ang(s, t); s.range = s.d + 330; s.bounce = 0; break; } } endShot(s); break;
      }
      if (s.gone) return; if (s.d >= s.range && !s.home2) { if (s.back) { turnBack(s); continue; } endShot(s); return; }
      /* 碰到东西：长明灯、木箱、墙 */
      const p = S.props.find((q) => q.team !== u.team && !s.hits.has(q) && dist(s, q) < q.r + (s.w ? s.w * 0.6 : s.r)); if (p) { s.hits.add(p); breakProp(p, s.dmg, u); if (!s.pierce) { endShot(s); return; } }
      if (s.home2) continue; if (s.smash) E.smash(s.x, s.y, s.smash); const w = M.stop(s.x, s.y); if (!w || s.thru || (w.X != null && s.pierce)) continue; if (s.back) { turnBack(s); continue; }
      if (s.bounce > 0) { s.bounce--; const fx = !M.stop(ox - cx * 2, s.y), fy = !M.stop(s.x, oy - cy * 2); s.x = ox; s.y = oy; let vx = cx, vy = cy; if (fx && !fy) vx = -vx; else if (fy && !fx) vy = -vy; else { vx = -vx; vy = -vy; } s.ang = Math.atan2(vy, vx); s.hits.clear(); E.burst(s.x, s.y, "#ffd24a", 4, 110, s.z); E.snd(u)?.shoot(null, "orb2"); continue; }
      endShot(s); return;
    }
    if (s.eat) for (const q of S.shots) if (q !== s && q.u.team !== u.team && !q.eat && !q.gone && dist(q, s) < s.w + 14) { q.gone = true; E.burst(q.x, q.y, "#ffffff", 6, 150, q.z); }
    if (s.load) for (const v of s.load) { if (v.dead) continue; const q = (v.x - s.x) * cos(s.ang) + (v.y - s.y) * sin(s.ang); if (q < -46) continue; v.x += cos(s.ang) * len * s.carry; v.y += sin(s.ang) * len * s.carry; v.vx = v.vy = 0; M.push(v, RAD); } if (s.step) s.step(s);
  }
  /* 雾一圈一圈收进来 */
  function tickFog(dt) {
    const G = S.fog; G.grow = Math.min(1, G.grow + dt * 1.6); G.next -= dt; if (G.next > 0) return; if (!G.on) { G.on = true; say("长夜之雾", "雾从外面收进来，往中间走", 2.4); tone()?.night(); } G.n++; const k = Math.min(1, G.n / FOG.rings), e = Math.max(0, G.n - FOG.rings); G.L = Math.round(G.to[0] * k) + e; G.T = Math.round(G.to[1] * k) + e; G.R = Math.round(G.to[2] * k) + e; G.B = Math.round(G.to[3] * k) + e; G.grow = 0; G.next = G.n < FOG.rings ? FOG.step : G.n === FOG.rings ? FOG.hold : e >= 4 ? 1e9 : FOG.last;
  }
  /* 源晶矿：一直冒；哪队先到 10 颗、又比对面多，就开始倒数 */
  function tickMine(dt) {
    if ((S.mineT -= dt) <= 0 && S.items.length < 14) { S.mineT = 6.5; const m = S.M.mine; drop(m.x, m.y, "gem", 40); E.burst(m.x, m.y, "#d088ff", 10, 170, 14); E.fx({ t: 0.5, draw: (g, k) => F.shock(g, m.x, m.y, 60, k, "#c070ff", 9, 40) }); E.snd(m)?.coin(); }
    const n = [0, 0]; for (const u of S.units) n[u.team] += u.gems; S.score = n; const t = n[0] >= GEMS && n[0] > n[1] ? 0 : n[1] >= GEMS && n[1] > n[0] ? 1 : -1; if (t < 0) { S.hold = null; return; } if (!S.hold || S.hold.team !== t) { S.hold = { team: t, t: HOLD, beat: HOLD }; say(t === me().team ? "守住 15 秒" : "快去抢回来", t === me().team ? "你们有 10 颗了，别倒下" : "对面有 10 颗了", 2.2); tone()?.flash(); }
    const H = S.hold; H.t -= dt; if (Math.ceil(H.t) < H.beat) { H.beat = Math.ceil(H.t); if (H.beat <= 5) tone()?.count(); } if (H.t <= 0) endTeam(t, `${n[0]} 比 ${n[1]}`);
  }
  function timeUp() {
    if (mode === "mine") { const [a, b] = S.score; endTeam(a > b ? 0 : b > a ? 1 : -1, "时间到"); return; }
    if (mode === "lamp") { const q = lampLeft(), d = q[0] - q[1]; endTeam(Math.abs(d) < 0.005 ? -1 : d > 0 ? 0 : 1, "时间到"); return; }
    const [a, b] = S.score; if (a !== b || S.extra) { endTeam(a > b ? 0 : b > a ? 1 : -1, "时间到"); return; } S.extra = true; S.left = 45; say("加时", "墙全没了，谁先进球谁赢", 2.6); tone()?.flash(); E.shake(me(), 10); E.smash(S.M.w / 2, S.M.h / 2, 3000);
  }
  function update(dt) {
    if (S.wait > 0) { S.wait -= dt; const b = Math.ceil(S.wait / 0.8); if (b !== S.beat && b > 0 && b <= 3) { S.beat = b; tone()?.count(); } if (S.wait <= 0) tone()?.go(); }
    else if (S.halt > 0) { if ((S.halt -= dt) <= 0) { const t = S.score[0] >= GOALS || (S.extra && S.score[0] > S.score[1]) ? 0 : S.score[1] >= GOALS || (S.extra && S.score[1] > S.score[0]) ? 1 : -1; if (t >= 0) { S.halt = 0; endTeam(t, `${S.score[0]} 比 ${S.score[1]}`); } else kickoff(); } }
    else if (!S.over || !team) { S.time += dt; if (S.fog) tickFog(dt); if (mode === "mine") tickMine(dt); if (RULE.time && !S.over && (S.left -= dt) <= 0) timeUp(); }
    for (const p of S.props) { if (p.shakeT > 0) p.shakeT -= dt; if (p.lag) p.lag += (p.hp - p.lag) * Math.min(1, dt * 4); }
    for (const j of S.jobs) { j.t -= dt; if (j.t <= 0) { j.gone = true; if (!j.u || (!j.u.dead && j.u.lives === j.lives && (j.keep || j.u.stunT <= 0) && !(team && S.over))) j.fn(); } } S.jobs = S.jobs.filter((j) => !j.gone);
    S.odd = !S.odd; for (let i = 0, n = S.units.length; i < n; i++) tickUnit(S.units[S.odd ? i : n - 1 - i], dt); /* 一帧正着算、一帧倒着算：谁都不占先手的便宜 */
    for (let i = 0; i < S.units.length; i++) for (let j = i + 1; j < S.units.length; j++) { /* 两个人不叠在一起 */
      const a = S.units[i], b = S.units[j]; if (a.dead || b.dead || a.dive || b.dive || a.run || b.run) continue; const d = dist(a, b); if (d >= 34) continue;
      const q = d > 0.01 ? ang(b, a) : rand(0, TAU), p = (34 - d) / 2; a.x += cos(q) * p; a.y += sin(q) * p; b.x -= cos(q) * p; b.y -= sin(q) * p; S.M.push(a, RAD); S.M.push(b, RAD);
    }
    for (const m of S.minions) tickMinion(m, dt); S.minions = S.minions.filter((m) => !(m.ko && m.dieT > 0.5));
    for (const s of S.shots) if (!s.gone) tickShot(s, dt); S.shots = S.shots.filter((s) => !s.gone); if (S.ball) tickBall(dt);
    for (const z of S.zones) { z.t -= dt; z.age += dt; if (z.t <= 0) continue; z.gap -= dt; const beat = z.gap <= 0; if (beat) z.gap = 0.5; for (const v of foes(z.u)) { if (v.minion || dist(v, z) > z.r + 6) continue; if (z.slow) slow(v, z.slow, 0.25); if (z.dps && beat) hit(v, z.dps * 0.5, z.u, { dot: true }); } if (z.heal && beat) for (const v of S.units) if (v.team === z.u.team && !v.dead && v.hp < v.max && dist(v, z) < z.r + 6) { const q = Math.min(v.max - v.hp, z.heal * 0.5); v.hp += q; z.u.healed += q; } } S.zones = S.zones.filter((z) => z.t > 0);
    for (const i of S.items) {
      i.age += dt; if (i.z > 0 || i.vz > 0) { i.vz -= 700 * dt; i.z += i.vz * dt; i.x += i.vx * dt; i.y += i.vy * dt; S.M.push(i, 12); if (i.z <= 0) { i.z = 0; i.vz = 0; } } if (i.age < 0.45 || still()) continue;
      let b = null, bd = i.kind === "gem" ? 60 : 74; for (const u of S.units) if (!u.dead && !u.dive) { const d = dist(u, i); if (d < bd && !(i.kind === "med" && u.hp >= u.max * 0.98)) { bd = d; b = u; } } if (b) { const a = ang(i, b); i.x += cos(a) * 330 * dt; i.y += sin(a) * 330 * dt; if (bd < 26) { i.gone = true; pick(b, i); } }
    } S.items = S.items.filter((i) => !i.gone);
    settle(dt); fade(dt); if (S.over) { S.over.t += dt; if (!S.over.sent && S.over.t > (S.over.win > 0 ? 2.2 : 1.9)) { S.over.sent = true; o.hooks && o.hooks.onEnd && o.hooks.onEnd(S.over.data); }
      if (S.over.sent && !team && S.over.win < 0 && !S.over.done) { const q = S.units.filter((u) => !u.dead); if (q.length <= 1 && (S.over.tail = (S.over.tail || 0) + dt) > 1.6) { S.over.done = true; overFn && overFn(q[0] ? q[0].name : "雾"); } } } /* 我倒了以后，剩下的人也打完了 */
  }
  /* 光看不打的东西：特效、碎屑、字 */
  function fade(dt) {
    for (const q of S.fx) q.age += dt; S.fx = S.fx.filter((q) => q.age < q.t);
    for (const p of S.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.94; p.vy *= 0.94; p.vz -= (p.puff ? 60 : 620) * dt; if (p.z < 2) { p.z = 2; p.vz *= -0.35; } } S.parts = S.parts.filter((p) => p.life > 0); if (S.parts.length > 320) S.parts.splice(0, S.parts.length - 320);
    for (const t of S.texts) { const k = t.push * Math.min(1, dt * 14); t.push -= k; t.z += (t.num ? 46 : 34) * dt + k; t.life -= dt * (t.z > t.z0 + 170 ? 3.5 : 1); if (t.pop > 0) t.pop -= dt; } S.texts = S.texts.filter((t) => t.life > 0);
    for (const f of S.feed) f.t -= dt; S.feed = S.feed.filter((f) => f.t > 0).slice(-4); if (S.banner && (S.banner.life -= dt) <= 0) S.banner = null; S.shake = Math.max(0, S.shake - dt * 26); S.red = Math.max(0, S.red - dt * 1.6);
  }

  /* ================= 输入 ================= */
  /* 鼠标指着地上哪里，离我多远 */
  function mouseVec() { const m = input.mouse; if (!m || !S || !V) return null; const p = V.toField(m[0], m[1]), u = me(); return [p[0] - u.x, p[1] - u.y]; }
  /* 往哪打：vec 是场地里的方向；没给就自动瞄最近看得见的人，附近没人就瞄箱子和长明灯，再没有就朝着走的方向 */
  function aimFrom(vec, kind) {
    const u = me(), K = u.K, q = K.aim[kind]; if (vec && Math.hypot(vec[0], vec[1]) > 8) return { a: Math.atan2(vec[1], vec[0]), off: vec, vec };
    if (S.ball && S.ball.by === u) { const G = S.M.goals[1 - u.team], x = (G.x0 + G.x1) / 2, a = Math.atan2(G.y - u.y, x - u.x); return { a: Math.hypot(G.y - u.y, x - u.x) < 760 ? a : u.ang, off: [cos(a) * 300, sin(a) * 300], vec: null }; } /* 带着球：离门近就往门里踢 */
    const R = kind === "sup" ? Math.max(420, q.r * 1.1) : K.reach * 1.2 + 60, t = E.near(u, R, true) || E.near(u, R, false, (v) => !E.hidden(u, v)); if (t) { const d = dist(u, t), s = K.spd2 && kind === "atk" ? d / K.spd2 * 0.8 : 0, x = t.x + t.vx * s - u.x, y = t.y + t.vy * s - u.y; return { a: Math.atan2(y, x), off: [x, y], vec: null }; }
    if (kind === "atk") { let b = null, bd = K.reach + 40; for (const p of S.props) { if (p.team === u.team) continue; const d = dist(u, p); if (d < bd) { bd = d; b = p; } } if (b) return { a: ang(u, b), off: [b.x - u.x, b.y - u.y], vec: null }; }
    return { a: u.ang, off: [cos(u.ang) * 220, sin(u.ang) * 220], vec: null };
  }
  const live = () => S && !paused && !S.over && !still() && !me().dead;
  const atkTo = (vec) => { if (!live()) return; const { a } = aimFrom(vec, "atk"), u = me(), r = attack(u, a); if (r === "wait") u.queue = { a, t: 0.3 }; };
  const supTo = (vec) => { if (!live()) return; const { a, off } = aimFrom(vec, "sup"); cast(me(), a, off); };
  const dashTo = (vec) => { if (!live()) return; const u = me(); dash(u, vec && Math.hypot(vec[0], vec[1]) > 0.2 ? Math.atan2(vec[1], vec[0]) : Math.hypot(u.mx, u.my) > 0.2 ? Math.atan2(u.my, u.mx) : u.ang); };
  const kd = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const c = e.code; input.keys[c] = true; if (paused || !S || S.over) return; if (c === "Space" || c.startsWith("Arrow")) e.preventDefault(); if (e.repeat) return;
    if (c === "KeyJ") { input.fire = "key"; atkTo(null); } else if (c === "KeyU") supTo(input.mouse && !o.touch ? mouseVec() : null); else if (c === "Space" || c.startsWith("Shift") || c === "KeyE" || c === "KeyK") dashTo(null);
  };
  const ku = (e) => { input.keys[e.code] = false; if (e.code === "KeyJ" && input.fire === "key") input.fire = false; };
  const spot = (e) => { const r = canvas.getBoundingClientRect(); input.mouse = [e.clientX - r.left, e.clientY - r.top]; };
  const md = (e) => { if (e.pointerType !== "mouse" || paused || !S || S.over) return; spot(e); if (e.button === 2) { S.aim = { kind: "sup", vec: mouseVec() }; input.sup = true; } else if (e.button === 0) { input.fire = "mouse"; atkTo(mouseVec()); } };
  const mm = (e) => { if (e.pointerType !== "mouse") return; spot(e); if (S && input.sup) S.aim = { kind: "sup", vec: mouseVec() }; };
  const mu = (e) => { if (e.pointerType !== "mouse") return; if (e.button === 0 && input.fire === "mouse") input.fire = false; if (e.button === 2 && input.sup) { input.sup = false; if (S) S.aim = null; supTo(mouseVec()); } };
  const cm = (e) => e.preventDefault(), letGo = () => { for (const k in input.keys) input.keys[k] = false; input.fire = false; input.sup = false; if (S) S.aim = null; }, onVis = () => { if (document.hidden) letGo(); }; /* 切到别的窗口：按着的都当松开 */
  if (!o.sim) { addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", letGo); document.addEventListener("visibilitychange", onVis); canvas.addEventListener("pointerdown", md); addEventListener("pointermove", mm); addEventListener("pointerup", mu); canvas.addEventListener("contextmenu", cm); V = makeView(canvas, { E, me, shown, aimFrom, input, touch: o.touch, auto: o.auto }); }

  function frame(dt) { if (!paused) { let n = dt * speed; while (n > 0) { const s = Math.min(n, 1 / 40); update(s); n -= s; } } if (!hidden) V.draw(S, paused ? 0 : dt * speed, dt); }
  function loop(t) { if (!alive) return; raf = requestAnimationFrame(loop); const dt = Math.max(0, Math.min(0.05, (t - last) / 1000 || 0)); last = t; if (S) frame(dt); }

  const api = {
    start() { reset(); paused = false; },
    move(v) { input.mx = v[0]; input.my = v[1]; },
    attack(vec) { if (S) S.aim = null; atkTo(vec && Math.hypot(vec[0], vec[1]) > 0.2 ? [vec[0] * 400, vec[1] * 400] : null); },
    super(vec) { if (S) S.aim = null; const q = S && me().K.aim.sup, r = q ? q.r : 300; supTo(vec && Math.hypot(vec[0], vec[1]) > 0.2 ? [vec[0] * r, vec[1] * r] : null); }, /* 摇杆推多远 = 落点多远 */
    dash: dashTo,
    preview(kind, vec) { if (!S) return; const q = kind && me().K.aim[kind === "sup" ? "sup" : "atk"]; S.aim = kind && !S.over ? { kind, vec: vec && Math.hypot(vec[0], vec[1]) > 0.2 ? [vec[0] * q.r, vec[1] * q.r] : null } : null; },
    setPaused(v) { paused = v; letGo(); input.mx = input.my = 0; }, setSpeed(k) { speed = k; }, setQuiet(v) { quiet = v; }, onOver(fn) { overFn = fn; }, /* onOver：我倒下以后，剩下的人打完了，告诉页面谁站到最后 */
    leaving() { const r = leftNow(); return r && { cups: r.cups, rank: r.rank }; }, /* 现在退出，奖杯会怎么算（暂停菜单写给人看）；还不算的返回 null */
    lineup: () => (S ? S.units.map((u) => ({ id: u.char.id, skin: u.skin, name: u.name, team: u.team, me: u.me })) : []), info: () => (S ? { mode, map: S.M.name } : null), /* 进场画面用：都有谁、哪张场地 */
    setHidden(v) { hidden = v; if (!v && V) V.jump(); }, /* 不画，只算：结算页开着的时候 */
    get supReady() { return !!S && me().charge >= me().K.need; },
    /* 手机按键用：每个招好了几成 */
    status() { if (!S) return null; const u = me(), again = !!(((u.cane && !u.cane.used) || u.k.flag) && u.K.again); return { over: !!S.over, atk: u.ammo >= 1 ? 1 : u.reloadT / u.K.reload, ammo: u.ammo, max: u.K.ammo, dash: again ? 1 : clamp(1 - u.dashCd / u.dashMax, 0, 1), cd: again ? 0 : u.dashCd, again: again && (u.K.againSay || "换位").slice(0, 1), ball: !!(S.ball && S.ball.by === u), sup: u.sealT > 0 ? 0 : clamp(u.charge / u.K.need, 0, 1) }; },
    destroy() { if (!alive) return; alive = false; if (S && S.over && !S.over.sent) { S.over.sent = true; o.hooks && o.hooks.onEnd && o.hooks.onEnd(S.over.data, true); } /* 结算还没出来就走了：奖励照发 */ else { const r = leftNow(); if (r && o.hooks && o.hooks.onEnd) o.hooks.onEnd(r, true); } cancelAnimationFrame(raf); if (o.sim) return; removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", letGo); document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("pointerdown", md); removeEventListener("pointermove", mm); removeEventListener("pointerup", mu); canvas.removeEventListener("contextmenu", cm); V.destroy(); },
    _: { E, tick: (dt) => update(dt), draw: (dt = 1 / 60) => V && V.draw(S, dt, dt), get V() { return V; } } /* 测试用 */
  };
  if (!o.sim) { last = performance.now(); raf = requestAnimationFrame(loop); } return api;
}
