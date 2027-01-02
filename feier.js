/* 费尔（怕了一辈子的人）：辅助。characters.js 里 lean: {...}。数值和画法竞技场、不死长夜共用；这里的机制是竞技场的（含忍斗、2 对 2、三人组、联机、录像），不死长夜的在 game-heroes.js 的 leanKit。
   规矩一句话：谁强就躲到谁后面，时候到了从背后来一下。
   重击「投靠」：提灯照住对手，他的影子站到费尔这边。影子是真的一个人（Shade，继承 Fighter）：对手的角色、对手的普攻和重击，电脑在走位出招，伤害打折，没有大招、没有六生相。
     躲在影子身后，正面打过来的由影子挨。打得越多、挨得越多，「信任」越满。
   再按一次「翻脸」：捅的是影子，疼的是本人，不看远近，闪避也躲不掉。
   对手怎么破：把影子打散（自己也疼一点）；跑出灯光；影子站满时间自己也会走。
   被动「怕」：有人贴身、挨打就攒，越怕跑得越快；攒满了 6 秒不怕（「那几夜」）：打不断，拐杖一扫一圈。
   大招「倒戈」：几秒里影子跟本人一样狠、打不散，对手叫出来的手下全倒过来，时间一到自己翻脸，信任按满的算。
   影子只在费尔自己那台设备上算；联机对面、录像看快照（snap 里的 ln）。对面打到影子时发 { k: "mhit", id }，由费尔这边结算（arena.js）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx, watchFighter } from "./sfx.js?v=1798874049";
import { CHARACTERS } from "./characters.js?v=1798874049";
import { tune } from "./tune.js?v=1798874049";
import { absorb } from "./shield.js?v=1798874049";
import { mendTakeMul } from "./pulis.js?v=1798874049";
import { kindOf } from "./nums.js?v=1798874049";
import { lampSkin, lampBase, drawCord, drawShine, drawPierce, drawAsh, sheepAt } from "./yuanxiao-feier-fx.js?v=1798874049"; /* 皮肤「元宵」：影子是一盏人形大花灯 */
import { palOf as lampPal } from "./yuanxiao-lamps.js?v=1798874049";
export const LEAN_DEF = {
  cd: 6,            /* 影子没了以后，几秒才能再借 */
  lampR: 440,       /* 灯照多远 */
  shadeT: 8,        /* 影子站几秒 */
  shadeHp: 0.13,    /* 影子的血 = 对手最大生命的几成 */
  shadeDmg: 0.26,   /* 影子打出的伤害是本人的几成 */
  back: 0.2,        /* 对手打影子，自己也疼几成 */
  leash: 620,       /* 离费尔多远算跑出灯光 */
  leashT: 0.7,      /* 在灯光外面待多久，影子就散 */
  cover: 140,       /* 躲在影子身后多近，正面来的由影子挨 */
  tHit: 13,         /* 信任：影子打中一下涨多少 */
  tTake: 9,         /* 信任：影子替他挨一下涨多少 */
  tSec: 5,          /* 信任：每秒自己涨多少 */
  stab: [1.3, 4.4], /* 翻脸的倍数：信任 0 时、满的时候（攻击 × 倍数 × 2） */
  cane: 0.76,       /* 对决里拐杖打人乘多少（单机不看） */
  stun: 0.6,        /* 信任满了再翻脸，本人愣多久 */
  turnT: 5,         /* 倒戈几秒 */
  fearNear: 12,     /* 怕：有人贴身，每秒涨多少 */
  nearR: 135,       /* 多近算贴身 */
  fearHit: 10,      /* 怕：挨一下涨多少 */
  fearDown: 6,      /* 怕：没人贴身，每秒掉多少 */
  spd: 0.35,        /* 怕到头，跑得快几成 */
  braveT: 6,        /* 那几夜几秒 */
  braveDmg: 1.2,    /* 那几夜伤害乘多少 */
  braveRx: 118      /* 那几夜一杖扫多宽（左右各这么远） */
};
tune("hero.feier.lean", LEAN_DEF); /* 站长能在网页上改。角色表里的 lean 是空的：数都写在这里，不用两边一起改 */
/* 不死长夜里的：靠山是真的怪 */
export const PAL_DEF = {
  cd: 3,            /* 靠山没了以后，几秒才能再照 */
  lampR: 430,       /* 灯照多远 */
  dmg: 1.15,        /* 靠山打一下的倍数（攻击 × 倍数 × 2 × 这种怪有多凶） */
  cut: 0.35,        /* 靠山挨打只吃几成 */
  least: 0.035,     /* 靠山挨一下至少掉几成血（精英按三成算），后几夜的怪血太厚，不然永远打不死 */
  tHit: 9, tTake: 6, tKill: 12, tSec: 2, /* 信任：打中一下、挨一下、打死一个、每秒 */
  stab: [2.4, 9],   /* 翻脸的倍数 */
  boom: [1, 3.2],   /* 打死了炸开那一圈的倍数 */
  boomR: [110, 190],/* 炸多大 */
  heal: [0.04, 0.15], /* 打死了回几成血 */
  mad: 6, madDmg: 1.3, madSpd: 1.45, madTake: 1.4, /* 没打死：发疯几秒、伤害、快多少、挨他打多疼几成 */
  fearNear: 5, nearMax: 5, nearR: 150, fearHit: 14, fearDown: 6, /* 怕：身边一只怪每秒涨多少、最多算几只、多近、挨一下、没怪时每秒掉 */
  braveT: 6, braveDmg: 1.7, braveRx: 138,
  turnT: 6, turnR: 460, turnMax: 26, turnHit: 0.24, blindT: 5, blindTake: 1.4 /* 倒戈：几秒、照多大、最多几只、互相打一下掉几成血；首领看不见他几秒、这时候挨打多疼几成 */
};
tune("hero.feier.night", PAL_DEF);
export const leanOf = (f) => ({ ...LEAN_DEF, ...((f.char && f.char.lean) || {}) });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k, UP = 118;
export const GOLD = "#ffd98a", INK = "#c79bff"; const inkOf = (f) => (f._yx ? lampPal(f.C).ember[1] : INK); /* 「元宵」：影子是灯，冒出来的是火星 */

/* ---------- 招式表（竞技场、不死长夜共用） ---------- */
const BASIC = /^(l[1-3]|air|dash)$/;
/* name：l1 敲、l2 戳、l3 钩、heavy 提灯、stab 翻脸、turn 举灯。brave：那几夜，三下全是扫 */
export function leanMv(D, name, brave) {
  if (name === "heavy") return { t: 0.5, a0: 0.16, a1: 0.24, rx: 0, ry: 0, dmg: 0, kb: 0, up: 0, step: 0, cc: false, call: true, lamp: true };
  if (name === "stab") return { t: 0.52, a0: 0.15, a1: 0.24, rx: 0, ry: 0, dmg: 0, kb: 0, up: 0, step: 0, cc: false, call: true, stab: true };
  if (name === "turn") return { t: 0.62, a0: 0.2, a1: 0.28, rx: 0, ry: 0, dmg: 0, kb: 0, up: 0, step: 0, cc: false, call: true, turn: true }; /* call：不砍人（fighter.js、game.js 看它） */
  if (!BASIC.test(name)) return null; const c = D.cane ?? 1;
  if (brave) { const e = name === "l3"; return { t: e ? 0.46 : 0.36, a0: e ? 0.12 : 0.09, a1: e ? 0.24 : 0.19, rx: D.braveRx * (e ? 1.1 : 1), ry: 92, dmg: (e ? 0.95 : 0.72) * c, kb: e ? 260 : 120, up: e ? 160 : 40, step: 0, cc: true, flinch: 0.2, both: true, brave: true }; }
  const q = { l1: { t: 0.36, a0: 0.1, a1: 0.17, rx: 78, ry: 86, dmg: 0.52, kb: 60, up: 0, step: 0, cc: true, flinch: 0.2 },
    l2: { t: 0.36, a0: 0.1, a1: 0.17, rx: 88, ry: 78, dmg: 0.52, kb: 60, up: 0, step: 0, cc: true, flinch: 0.2 },
    l3: { t: 0.48, a0: 0.13, a1: 0.22, rx: 84, ry: 90, dmg: 0.86, kb: 190, up: 90, step: 0, cc: true, flinch: 0.2 },
    air: { t: 0.38, a0: 0.09, a1: 0.18, rx: 76, ry: 92, dmg: 0.6, kb: 60, up: 0, step: 0, cc: true, flinch: 0.2 } }[name === "dash" ? "l1" : name]; q.dmg *= c; return q;
}

/* ---------- 影子 ---------- */
let KIT = null, Shade = null, seq = 900; /* KIT：fighter.js 递过来的 { Fighter, Bot, LV }。两个文件互相要用，不能一开头就拿 */
export const leanTools = (o) => { KIT = o; };
function shadeOf() {
  if (Shade) return Shade;
  return Shade = class extends KIT.Fighter {
    get en() { return 0; } set en(v) { } gainEn() { } /* 没有大招 */
    safe() { return !!this.owner && this.owner.turnT > 0; } /* 倒戈：打不散 */
    down() { if (this.st === "ko") return; this.hp = 0; this.st = "ko"; this.t = 0; this.move = null; }
    receive(info) { /* 挨打：只认伤害。角色自己那些保命的（看透、百衲衣、第二条命）影子都没有 */
      const f = this.owner; if (this.ko || !f) return "ko"; if (this.inv > 0 || this.age < 0.25 || (this.st === "burrow" && this.t > 0.12)) return "dodged"; if (!(info.dmg > 0)) return "immune";
      if (this.safe()) { if (!(this._tip > this.anim)) { this._tip = this.anim + 0.6; f.fx.text(this.x, this.y - UP, "打不散", GOLD); } f.fx.burst(this.x, this.y - 45, GOLD, 5, 150); this.inv = 0.12; return "immune"; }
      const D = leanOf(f), v = Math.min(this.hp, Math.max(1, Math.round(info.dmg * (1 - (info.trueDmg ? 0 : this.char.resist || 0))))); this.hp -= v; this.num(v, "hit", { small: true }); this.hitVisual(info, false); this.inv = info.seg ? 0 : 0.12; trust(f, D.tTake * (info.seg ? 0.5 : 1));
      if (info.cc !== false && !(this.st === "burrow" || this.st === "block")) { this.st = "hurt"; this.t = 0; this.move = null; this.hurtDur = 0.2; this.vx = (info.dir || 0) * Math.min(info.kb || 0, 260) * 0.5; if (this.ground) this.vy = 0; }
      const T = this.of, d = Math.round(v * D.back); if (d > 0 && T && !T.ko) real(f, T, { dmg: d, kb: 0, up: 0, dir: 0, heavy: false, cc: false, seg: true }, true); /* 打自己的影子，自己也疼 */
      if (this.hp <= 0) this.down(); return "hit";
    }
  };
}
/* 疼在本人身上：走费尔的 onHit（联机时发给对面）。inner：从里头疼的，盾挡不住、闪不开、看不透；不算费尔打中的（不回血、不点蜡烛）。raw：越拖越疼的倍数已经算过了 */
const real = (f, T, info, raw) => (f.onHit || ((t, i) => t.receive(i)))(T, { sx: T.x, hv: 0, inner: 1, ...info, dmg: Math.max(1, Math.round(info.dmg * (!raw && f.ramp > 1 ? f.ramp : 1))) });
/* 本人那一头（receive 里先问）：抗性、减伤、护盾照算，别的都绕过去 */
export function takeInner(T, info) {
  if (T.ko) return "ko"; if (T.constT > 0) return "immune"; if (T.st === "burrow" && T.t > 0.12) return "dodged";
  T._noLock = false; let v = Math.max(1, Math.round(info.dmg * (1 - (T.char.resist || 0)) * (T.drT > 0 ? 0.8 : 1) * (1 - T.stoneDr()) * mendTakeMul(T))); const hard = info.cc !== false && !T.armored() && !(T.ccImm > 0), hp0 = T.hp; if (hard) T.hitT = 0.6;
  T.hitVisual(info, hard); if (T.barrier > 0) { const a = Math.min(T.barrier, v); absorb(T, a); T.num(a, "shield"); v -= a; } if (v > 0) { T.hp = Math.max(0, T.hp - v); T.lastTaken = v; T.num(v, kindOf(false, info.hv), { small: !hard && !info.hv }); T.noteTideHurt(hp0); }
  if (hard) { T.st = "hurt"; T.t = 0; T.move = null; T.carryT = 0; T.hurtDur = 0.38; T.inv = 0.12; T.vx = (info.dir || 0) * (info.kb || 0) * 0.8; if (info.up) { T.vy = -info.up; T.ground = false; } }
  if (T.hp <= 0) { if (T.infinite) T.hp = T.max; else T.down(); } else if (hard && info.stun) T.spellHit({ stun: info.stun }); return "hit";
}
const trust = (f, v) => { const a = f.trust || 0; f.trust = Math.min(100, a + v); if (a < 100 && f.trust >= 100 && f.shade && !f.remote) { f.fx.text(f.shade.x, f.shade.y - UP - 14, "信任满了", GOLD, true); sfx.from(f).lean("full"); } };
/* 影子用的角色：没有手下、没有灯（自己照自己的影子，不再套一层） */
const plain = (c) => ({ ...c, noAutoHeavy: true, king: null, lean: c.lean ? { ...c.lean, mute: true } : undefined });
const cutBy = (info, k) => ({ ...info, dmg: info.dmg > 0 ? Math.max(1, Math.round(info.dmg * k)) : info.dmg, ...(info.burn ? { burn: [info.burn[0], info.burn[1] * k] } : null), ...(info.carry ? { carry: info.carry.map((v, i) => (i === 2 ? Math.round(v * k) : v)) } : null) }); /* carry：藤希顶着人跑，第三个数是撞墙的伤害 */
function make(f, char, x, T) {
  const S = shadeOf(), belt = f.belt, world = belt ? { ground: f.world.ground, width: f.world.width, plats: [], solids: [] } : f.world;
  const s = new S({ char: plain(char), colors: char.colors, name: "", x, face: f.face, world, fx: Object.create(f.fx, { text: { value() { }, writable: true } }) }); /* 字不跳出来，震屏、顿一下也只记在自己这份上 */
  s.minion = true; s.isShade = true; s.owner = f; s.of = T || null; s.id = ++seq; s.bot = true;
  s.onHit = (t, info) => { /* 影子打中的：力气只有本人的几成（倒戈时十成），算在费尔头上；打一下涨一点信任 */
    const D = leanOf(f), r = (f.onHit || ((q, i) => q.receive(i)))(t, cutBy(info, (f.turnT > 0 ? f.turnP || 1 : D.shadeDmg) * (f.ramp > 1 ? f.ramp : 1))); if (info.dmg > 0 && !t.minion && !["dodged", "immune", "blocked", "perfect", "ko"].includes(r)) trust(f, D.tHit * (info.seg ? 0.5 : 1)); return r;
  }; s.age = 0; s.inv = 0; s.noBlink = true; s.out = 0; s.y = f.y; s.ground = f.ground; if (belt) { s.belt = belt; s.z = f.z; s.vz = 0; } return s;
}
/* 照住了：影子站出来。木桩没有本事，训练场里影子借的是费尔自己的样子 */
function open(f, T, p = 1) {
  const D = leanOf(f), dir = Math.sign(T.x - f.x) || f.face, s = make(f, T.char.id === "dummy" ? f.char : T.char, clamp(f.x + dir * Math.min(64, Math.max(24, Math.abs(T.x - f.x) * 0.5)), 26, f.world.width - 26), T);
  s.max = Math.max(1, Math.round(T.max * D.shadeHp)); s.hp = s.max; s.face = dir; s.left = D.shadeT * p; s.brain = new KIT.Bot("normal"); s.brain.base = s.brain.L = { ...KIT.LV.normal, skill: 0, spell: 0, sub: 0, dodge: 0.12 };
  f.shade = s; f.trust = 0; f.beam = { x: T.x, y: T.y - 44, t: 0 }; f.fx.burst(s.x, s.y - 40, inkOf(f), 18, 220); sfx.from(f).lean("take"); f.fx.text(s.x, s.y - UP, "靠山", GOLD); return s;
}
/* 影子没了。how：gone 站满时间 / 跑出灯光 / 人倒了，broke 被打散 */
function close(f, how) {
  const s = f.shade; if (!s) return; f.shade = null; f.turnT = 0; f.leanCd = Math.max(f.leanCd || 0, leanOf(f).cd); f.ghost = { x: s.x, y: s.y, face: s.face, t: 0, how };
  f.fx.burst(s.x, s.y - 40, inkOf(f), how === "broke" ? 26 : 12, how === "broke" ? 280 : 160); if (how === "broke") f.fx.text(s.x, s.y - UP, "影子散了", INK, true); sfx.from(f).lean("gone"); f.trust = 0;
}
export function leanReset(f) { f.shade = null; f.trust = 0; f.leanCd = 0; f.dread = 0; f.braveT = 0; f.turnT = 0; f.turnP = 1; f.beam = null; f.ghost = null; f.stabFx = null; }
export const brave = (f) => f.braveT > 0;
export const leanSpd = (f) => { const D = leanOf(f); return 1 + D.spd * (f.braveT > 0 ? 0.6 : (f.dread || 0) / 100); };

/* ---------- 按键 ---------- */
/* 重击键：没影子就提灯，有影子就翻脸 */
export function leanHeavy(f) {
  if (f.ko || f.busy() || (f.st === "attack" && /^(heavy|stab|turn)$/.test(f.move))) return; if (f.char.lean.mute) { f.attack(); return; }
  if (f.shade && !f.shade.ko) { if (f.turnT > 0) { f.attack(); return; } f.start("stab"); return; }
  if (f.leanCd > 0) { if (!f.bot && !(f._leanTip > f.anim)) { f._leanTip = f.anim + 0.6; f.fx.text(f.x, f.y - UP, `投靠 ${f.leanCd.toFixed(1)}`, "#e6d3a4"); } f.attack(); return; }
  f.start("heavy");
}
const people = (f) => (f._targets || []).filter((T) => !T.ko && !T.minion);
const lit = (f, T, r) => Math.abs(T.x - f.x) < r && Math.abs(T.y - f.y) < 190 && f.zOk(T, 200) && T.st !== "burrow" && !(T.constT > 0);
/* 挥出去的那一刻 */
export function leanSwing(f, M) {
  if (M.lamp) {
    const D = leanOf(f), L = people(f).filter((T) => lit(f, T, D.lampR)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x)), T = L[0]; sfx.from(f).lean("lamp");
    if (T) f.face = Math.sign(T.x - f.x) || f.face; f.beam = { x: T ? T.x : f.x + f.face * D.lampR, y: T ? T.y - 44 : f.y - 44, t: 0, miss: !T };
    if (!T) { if (!f.bot) f.fx.text(f.x, f.y - UP, "没照到人", "#cfc7b0"); f.leanCd = Math.max(f.leanCd || 0, 1); return; } open(f, T); return;
  }
  if (M.stab) betray(f, 1);
}
/* 翻脸：捅影子，疼的是本人 */
function betray(f, p) {
  const s = f.shade; if (!s || s.ko) return; const D = leanOf(f), T = s.of, k = clamp((f.trust || 0) / 100, 0, 1), m = lerp(D.stab[0], D.stab[1], k) * p, dir = T ? Math.sign(T.x - f.x) || f.face : f.face;
  f.stabFx = { x: s.x, y: s.y, x1: T ? T.x : s.x, y1: T ? T.y : s.y, k, t: 0 }; f.fx.shake = Math.max(f.fx.shake || 0, 5 + 7 * k); sfx.from(f).lean(k > 0.6 ? "stab2" : "stab"); f.fx.burst(s.x, s.y - 45, inkOf(f), 20, 260); f.turnT = 0;
  if (T && !T.ko) { real(f, T, { dmg: f.atkV * m * 2, kb: 90 + 260 * k, up: 50 + 170 * k, dir, heavy: k > 0.5, hv: 1, cc: true, stun: k >= 1 ? D.stun : 0 }); f.fx.text(T.x, T.y - UP - 44, `翻脸 ×${(m / D.stab[0]).toFixed(1).replace(/\.0$/, "")}`, "#ffe08a", true); f.gainEn(f.enFor(true)); }
  f.shade = null; f.trust = 0; f.leanCd = Math.max(f.leanCd || 0, D.cd); f.ghost = { x: s.x, y: s.y, face: s.face, t: 0, how: "stab" };
}
/* 大招·倒戈。尘洛复刻也走这里（p 威力） */
export function leanUlt(f) { f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.14; f.fx.text(f.x, f.y - UP - 12, f.char.skill.name, f.C.glow, true); f.start("turn"); openTurn(f, 1); } /* 按下就生效；举灯只是动作，被打断也不白放 */
export function openTurn(f, p = 1) {
  const T = (f.shade && f.shade.of) || people(f).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0]; if (!T) return; const D = leanOf(f); if (!f.shade) open(f, T); const s = f.shade;
  f.turnT = D.turnT * p; f.turnP = p; s.hp = s.max; s.left = Math.max(s.left, f.turnT + 1); f.trust = 100; f.fx.shake = Math.max(f.fx.shake || 0, 7); f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.45, col: GOLD, R: 210 }); sfx.from(f).lean("turn");
  let n = 0; for (const m of f._targets || []) if (m.minion && !m.isShade && !m.ko && !m.traitor) { m.traitor = true; m.hits = 0; n++; f.fx.text(m.x, m.y - 80, "倒戈", GOLD); f.fx.burst(m.x, m.y - 30, GOLD, 10, 180); } /* 凯里的手下：反过去打凯里 */
  if (f.onTurn) f.onTurn(); void n; /* 联机：手下在对面那台算，告诉他 */
}
/* ---------- 每帧 ---------- */
export function leanTick(f, dt, targets) {
  if (f.beam && (f.beam.t += dt) > 0.6) f.beam = null; if (f.ghost && (f.ghost.t += dt) > 0.45) f.ghost = null; if (f.stabFx && (f.stabFx.t += dt) > 0.5) f.stabFx = null;
  const s = f.shade;
  if (f.remote) { if (s) { s.age += dt; s.update(dt, []); watchFighter(s, "net"); } return; }
  const D = leanOf(f); f.leanCd = Math.max(0, (f.leanCd || 0) - dt);
  if (f.char.lean && !f.char.lean.mute && !f.ko) { /* 怕 */
    if (f.braveT > 0) { f.braveT -= dt; if (f.braveT <= 0) { f.braveT = 0; f.dread = 0; f.fx.text(f.x, f.y - UP, "又怕了", "#b9c4e0"); } }
    else { const near = targets.some((T) => !T.ko && T !== s && Math.abs(T.x - f.x) < D.nearR && Math.abs(T.y - f.y) < 110 && f.zOk(T, 90)); f.dread = clamp((f.dread || 0) + (near ? D.fearNear : -D.fearDown) * dt, 0, 100); if (f.dread >= 100) nerve(f); }
  }
  if (!s) return; s.age += dt; const T = s.of;
  if (f.turnT > 0) { f.turnT -= dt; if (f.turnT <= 0 && !f.ko && T && !T.ko) { f.trust = 100; betray(f, f.turnP || 1); return; } }
  s.left -= dt; if (s.ko) { close(f, "broke"); return; } if (f.ko || !T || T.ko || s.left <= 0) { close(f, "gone"); return; }
  s.out = f.turnT > 0 || (Math.abs(T.x - f.x) < D.leash && f.zOk(T, 300)) ? Math.max(0, s.out - dt * 2) : s.out + dt; if (s.out > D.leashT) { f.fx.text(s.x, s.y - UP, "跑出灯光了", INK); close(f, "gone"); return; }
  trust(f, D.tSec * dt); const foes = targets.filter((q) => q !== s);
  if (s.age > 0.3) s.brain.think(dt, s, T); if (s.belt) s.world.width = f.world.width; s.update(dt, foes); watchFighter(s);
}
/* 攒满了：那几夜 */
function nerve(f) { const D = leanOf(f); f.dread = 100; f.braveT = D.braveT; f.fx.text(f.x, f.y - UP - 12, "那几夜", GOLD, true); f.fx.burst(f.x, f.y - 45, GOLD, 22, 240); f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.45, col: GOLD, R: 130 }); sfx.from(f).lean("brave"); }
/* 挨打了 */
export function leanTaken(f, info) { if (f.remote || !(info.dmg > 0) || f.braveT > 0 || f.char.lean.mute) return; f.dread = Math.min(100, (f.dread || 0) + leanOf(f).fearHit * (info.seg ? 0.5 : 1)); }
/* 躲在影子身后：正面打过来的由影子挨。own 是影子的主人（2 对 2 队友也能躲） */
export function leanCover(f, info, own = f) {
  const s = own.shade; if (!s || s.ko || s.age < 0.2 || info.inner || info.gift || info.sealOnly || !(info.dmg > 0 || info.cc)) return false;
  const D = leanOf(own), from = info.sx ?? f.x - (info.dir || 0) * 100, d = s.x - f.x, side = Math.sign(from - f.x); if (!side || Math.sign(d) !== side || Math.abs(d) > D.cover || Math.abs(from - f.x) < Math.abs(d) * 0.6 || Math.abs(s.y - f.y) > 80 || !f.zOk(s, 60) || f.st === "dodge") return false;
  s.receive({ ...info, stun: 0, exec: 0 }); if (!(f._hideTip > f.anim)) { f._hideTip = f.anim + 1.2; f.fx.text(f.x, f.y - UP, "躲在后面", "#b9c4e0"); } return true;
}

/* ---------- 录像、联机 ---------- */
const DROP = new Set(["tm", "ti", "sp", "scd", "sc", "sh", "ly", "ua", "en", "db", "ln", "mn", "nu", "sl", "ar"]);
/* 高低记成和费尔差多少；影子那份只留有东西的 */
export function snapLean(f) {
  if (!f.char.lean && !f.shade) return null; const s = f.shade, r = Math.round; let q = 0;
  if (s) { const a = s.snap(), o = {}; for (const k in a) if (a[k] != null && !DROP.has(k)) o[k] = a[k]; o.y = r(s.y - f.y); o.w = (a.w || []).map(([x, y, ...z]) => [x, r(y - f.y), ...z]); q = [s.id, +s.left.toFixed(1), +s.age.toFixed(2), o]; }
  return [r(f.dread || 0), +(f.braveT || 0).toFixed(1), +(f.leanCd || 0).toFixed(1), +(f.turnT || 0).toFixed(1), r(f.trust || 0), q, f.beam ? [r(f.beam.x), r(f.beam.y - f.y), +f.beam.t.toFixed(2), f.beam.miss ? 1 : 0] : 0, f.stabFx ? [r(f.stabFx.x), r(f.stabFx.y - f.y), r(f.stabFx.x1), r(f.stabFx.y1 - f.y), +f.stabFx.k.toFixed(2), +f.stabFx.t.toFixed(2)] : 0];
}
export function loadLean(f, v, y) {
  if (!v) { leanReset(f); return; } const [fear, bt, cd, tt, tr, q, b, st] = v; Object.assign(f, { dread: fear, braveT: bt, leanCd: cd, turnT: tt, trust: tr });
  f.beam = b ? { x: b[0], y: y + b[1], t: b[2], miss: !!b[3] } : null; f.stabFx = st ? { x: st[0], y: y + st[1], x1: st[2], y1: y + st[3], k: st[4], t: st[5] } : null;
  if (!q) { if (f.shade) { f.ghost = { x: f.shade.x, y: f.shade.y, face: f.shade.face, t: 0, how: st ? "stab" : "gone" }; f.shade = null; } return; }
  const [id, left, age, o] = q; let s = f.shade, T = (f._targets || []).find((t) => !t.minion && t.char.id === o.c);
  if (!s || s.id !== id) { const c = (T && T.char) || CHARACTERS.find((h) => h.id === o.c); if (!c) return; s = f.shade = make(f, c, o.x, T); s.id = id; s.remote = true; s.x = o.x; s.y = y + o.y; s.tx = o.x; s.ty = y + o.y; }
  s.left = left; s.age = age; s.load({ ...o, y: y + o.y, w: (o.w || []).map(([x, dy, ...z]) => [x, y + dy, ...z]) });
}

/* ---------- 画（竞技场和不死长夜共用） ---------- */
/* 染成影子：先把人画到一张小画布上，整张染成深紫，再垫一圈亮边。不用滤镜（手机上一笔一笔过滤镜会很卡） */
let cv = null, pen = null, cv2 = null, pen2 = null;
export function shadowed(ctx, box, paint, { a = 1, deep = "#1a0f38", top = "#3d2874", rim = INK, k = 1, deco = null, see = false } = {}) { /* box：[左, 上, 右, 下]，和 ctx 现在的坐标一样。k 染多浓；deco 染完再往上画点什么（只画在人身上）；see 透出一点人原来的颜色 */
  const m = ctx.getTransform(), C = ctx.canvas; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]]) { const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); const w = Math.min(C.width, Math.ceil(x1)) - x0, h = Math.min(C.height, Math.ceil(y1)) - y0; if (w < 2 || h < 2) return;
  if (!cv) { cv = document.createElement("canvas"); cv.width = cv.height = 1; pen = cv.getContext("2d"); } if (cv.width < w) cv.width = w; if (cv.height < h) cv.height = h;
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.globalCompositeOperation = "source-over"; pen.shadowBlur = 0; pen.filter = "none"; pen.setLineDash([]); pen.clearRect(0, 0, w + 1, h + 1); pen.save(); pen.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0); pen.flashAt = [x0, y0]; paint(pen); pen.restore(); pen.flashAt = null;
  const tint = (c, v) => { pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = v; pen.globalCompositeOperation = "source-atop"; pen.shadowBlur = 0; pen.fillStyle = c; pen.fillRect(0, 0, w, h); pen.globalAlpha = 1; pen.globalCompositeOperation = "source-over"; }, s = Math.hypot(m.a, m.b) * 1.5;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.shadowBlur = 0; ctx.filter = "none"; let edge = cv; if (see) { if (!cv2) { cv2 = document.createElement("canvas"); cv2.width = cv2.height = 1; pen2 = cv2.getContext("2d"); } if (cv2.width < w) cv2.width = w; if (cv2.height < h) cv2.height = h; pen2.setTransform(1, 0, 0, 1, 0, 0); pen2.globalCompositeOperation = "source-over"; pen2.clearRect(0, 0, w + 1, h + 1); pen2.drawImage(cv, 0, 0, w, h, 0, 0, w, h); pen2.globalCompositeOperation = "source-in"; pen2.fillStyle = rim; pen2.fillRect(0, 0, w, h); edge = cv2; } else tint(rim, 1);
  ctx.globalAlpha = 0.5 * a; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(edge, 0, 0, w, h, x0 + dx * s, y0 + dy * s, w, h);
  const g = pen.createLinearGradient(0, h * 0.25, 0, h); g.addColorStop(0, top); g.addColorStop(1, deep); tint(g, k); if (deco) { pen.save(); pen.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0); deco(pen); pen.restore(); } ctx.globalAlpha = a; ctx.drawImage(cv, 0, 0, w, h, x0, y0, w, h); ctx.restore();
}
/* 地上连着的一道黑：从本人脚下拖到影子脚下。k 0~1 深浅，快跑出灯光时变细 */
export function drawTie(g, x0, y0, x1, y1, k, thin = 0) {
  if (Math.abs(x1 - x0) < 8) return; const w = 7 * (1 - thin * 0.75), G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, `rgba(22,12,48,${0.75 * k})`); G.addColorStop(1, `rgba(96,60,164,${0.75 * k})`); g.save(); g.fillStyle = G; g.beginPath(); g.moveTo(x0, y0 - 1); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - w * 0.4 + 3, x1, y1 - 2); g.lineTo(x1, y1 + 4); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + w * 0.6 + 3, x0, y0 + 3); g.closePath(); g.fill(); g.restore();
}
/* 灯光：从灯口打出去的一片。t 过了几秒 */
export function drawBeam(g, x, y, tx, ty, t, wide = 46) {
  const k = clamp(1 - (t - 0.22) / 0.34, 0, 1) * clamp(t / 0.05, 0, 1); if (k <= 0) return; const a = Math.atan2(ty - y, tx - x), l = Math.hypot(tx - x, ty - y) + 40, e = clamp(t / 0.1, 0, 1) * l; g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.rotate(a);
  const G = g.createLinearGradient(0, 0, e, 0); G.addColorStop(0, `rgba(255,214,120,${0.62 * k})`); G.addColorStop(0.7, `rgba(255,206,110,${0.24 * k})`); G.addColorStop(1, "rgba(255,206,110,0)"); g.fillStyle = G; g.beginPath(); g.moveTo(0, -4); g.lineTo(e, -wide * e / l); g.quadraticCurveTo(e + 16, 0, e, wide * e / l); g.lineTo(0, 4); g.closePath(); g.fill();
  const R = g.createRadialGradient(0, 0, 1, 0, 0, 30); R.addColorStop(0, `rgba(255,240,196,${0.95 * k})`); R.addColorStop(1, "rgba(255,206,110,0)"); g.fillStyle = R; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); g.restore();
}
/* 头上的「信任」：一条金色的，满了会闪；label 写什么 */
export function drawTrust(g, x, y, v, an, label = "靠山", left = 1) {
  const full = v >= 100, w = 46; g.save(); g.textAlign = "center"; g.font = "bold 11px 'Songti SC','Noto Serif SC',serif"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,0.75)"; g.fillStyle = full ? "#fff3c4" : GOLD; const s = full ? "可以翻脸了" : label; g.strokeText(s, x, y - 5); g.fillText(s, x, y - 5);
  g.fillStyle = "rgba(0,0,0,0.65)"; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); g.fillStyle = full ? (Math.sin(an * 14) > 0 ? "#fff3c4" : "#ffc24a") : "#e9b44c"; g.fillRect(x - w / 2, y, w * clamp(v / 100, 0, 1), 4); if (left < 1) { g.fillStyle = "rgba(200,170,255,0.8)"; g.fillRect(x - w / 2, y + 5.5, w * clamp(left, 0, 1), 1.6); } g.restore();
}
/* 翻脸那一下：影子上一朵紫的，本人身上一朵金的，中间一道虚线连着 */
export function drawStab(g, q, cam = 0) {
  const t = q.t, life = 0.34 + 0.12 * q.k, k = 1 - t / life; if (k <= 0) return; const x0 = q.x - cam, x1 = q.x1 - cam, y0 = q.y - 48, y1 = q.y1 - 48, big = 1 + 0.9 * q.k, e = 1 - (1 - t / life) ** 3; g.save();
  const star = (x, y, r, n, c, rot) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, R = i % 2 ? r * 0.42 : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); g.fill(); };
  const far = Math.abs(x1 - x0) > 40; if (far) { g.globalAlpha = k; g.strokeStyle = INK; g.lineWidth = 3 * k; g.setLineDash([9, 8]); g.lineDashOffset = -t * 260; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 26, x1, y1); g.stroke(); g.setLineDash([]); }
  g.globalAlpha = Math.min(1, k * 1.6); const R = 18 + 34 * e * big; star(x0, y0, R, 7, "#6f44c4", 0.3 + t); star(x0, y0, R * 0.62, 7, "#d9b8ff", 0.5 - t); star(x0, y0, R * 0.28, 5, "#ffffff", t * 2);
  if (far || q.k > 0.5) { const b = clamp((t - 0.04) / (life - 0.04), 0, 1); if (b > 0) { const r = (14 + 36 * (1 - (1 - b) ** 3)) * big; g.globalAlpha = Math.min(1, (1 - b) * 1.7); star(x1, y1, r, 7, "#ff8a3c", 0.2 - t); star(x1, y1, r * 0.62, 7, "#ffe08a", 0.4 + t); star(x1, y1, r * 0.28, 5, "#ffffff", 0); } } g.restore();
}
/* 影子散掉：碎成一片片往上飘 */
export function drawGone(g, q, cam = 0) { const k = q.t / 0.45; if (k >= 1) return; g.save(); g.fillStyle = "#4a3186"; for (let i = 0; i < 12; i++) { const a = i * 2.4, x = q.x - cam + Math.cos(a) * (10 + 26 * k), y = q.y - 8 - (i * 7) % 72 - 34 * k; g.globalAlpha = 0.85 * (1 - k); g.beginPath(); g.ellipse(x, y, 5 * (1 - k * 0.6), 9 * (1 - k * 0.5), a, 0, TAU); g.fill(); } g.restore(); }
/* 那几夜：脚下一圈灯光，身上一层暖的 */
export function drawBrave(g, x, y, an, left) { const k = Math.min(1, left * 2), p = 0.5 + 0.5 * Math.sin(an * 7); g.save(); g.globalCompositeOperation = "lighter"; const G = g.createRadialGradient(x, y - 40, 8, x, y - 40, 74); G.addColorStop(0, `rgba(255,206,110,${(0.3 + 0.1 * p) * k})`); G.addColorStop(1, "rgba(255,190,90,0)"); g.fillStyle = G; g.beginPath(); g.arc(x, y - 40, 74, 0, TAU); g.fill(); g.globalCompositeOperation = "source-over"; g.strokeStyle = `rgba(255,217,138,${(0.45 + 0.3 * p) * k})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y + 1, 34 + 4 * p, 8 + p, 0, 0, TAU); g.stroke(); g.restore(); }
/* 灯这会儿在哪（照人的时候灯举在身前，倒戈举过头顶） */
export const lampAt = (f) => (f.move === "turn" ? [f.x + f.face * 10, f.y - 88] : [f.x + f.face * 27, f.y - 40]);

export function leanUnder(g, f) { /* 画在人后面：地上那道黑、影子本人 */
  const s = f.shade, Y = f._yx ? lampPal(f.C) : null; if (f.ghost) { if (Y) drawAsh(g, Y, f.ghost); else drawGone(g, f.ghost); } if (!s) return; const T = s.of || (f._targets || []).find((t) => !t.minion), D = leanOf(f), thin = T ? clamp((Math.abs(T.x - f.x) - D.leash * 0.6) / (D.leash * 0.4), 0, 1) : 0, born = clamp(s.age / 0.25, 0, 1);
  if (T && !T.ko) { const gy = (q) => (q.world ? q.world.ground : q.y) + 3; if (Y) drawCord(g, Y, T.x, gy(T), s.x, gy(s), born, thin, f.anim); else drawTie(g, T.x, gy(T), s.x, gy(s), born, thin); }
  let x0 = s.x - 130, x1 = s.x + 130, y0 = s.y - 150, y1 = s.y + 40; const more = (q, r = 70) => { x0 = Math.min(x0, q.x - r); x1 = Math.max(x1, q.x + r); y0 = Math.min(y0, q.y - r); y1 = Math.max(y1, q.y + r); }; /* 飞出去的箭、地上的水潭、插着的旗也要在画布里 */
  for (const w of s.waves) more(w); for (const p of s.tidePools || []) more(p, 60); for (const p of s.tideShots || []) more(p, 60); if (s.pouch) for (const c of [...s.pouch.land, ...s.pouch.back]) more(c, 40); if (s.joy && s.joy.cane) more(s.joy.cane, 110); if (s.notch && s.notch.flag) more(s.notch.flag, 170);
  const turn = f.turnT > 0, end = !turn && s.left < 1.2 ? 0.55 + 0.45 * Math.abs(Math.sin(s.left * 9)) : 1; const v = clamp((f.trust || 0) / 100, 0, 1), L = Y ? lampSkin(Y, s.x, s.y, s.anim, v, turn) : null, A = born * end * (s.noShow ? 0 : 0.96); if (Y) lampBase(g, Y, s, v, turn, false, A); else if (turn) drawBrave(g, s.x, s.y, s.anim, f.turnT);
  shadowed(g, [x0, y0, x1, y1], (c) => { const nm = s.name; if (Y) s.name = ""; /* 花灯上不写名字 */ c.save(); if (s.char.tide) s.drawTide(c); s.drawBack(c); s.late = true; s.draw(c); s.drawLate(c); c.restore(); s.name = nm; }, Y ? { a: A, ...L } : { a: A, rim: turn ? GOLD : INK, k: turn ? 0.8 : 0.93 }); if (Y) lampBase(g, Y, s, v, turn, true, A);
}
export function leanOver(g, f) { /* 画在人前面：灯光、信任条、翻脸 */
  const s = f.shade, Y = f._yx ? lampPal(f.C) : null; if (f.beam) { const [x, y] = Y ? sheepAt(f) : lampAt(f); if (Y) drawShine(g, Y, x, y, f.beam.x, f.beam.y, f.beam.t, f.beam.miss ? 60 : 46); else drawBeam(g, x, y, f.beam.x, f.beam.y, f.beam.t, f.beam.miss ? 60 : 46); } if (f.stabFx) { if (Y) drawPierce(g, Y, f.stabFx); else drawStab(g, f.stabFx); }
  if (s && !s.ko && s.age > 0.15) drawTrust(g, s.x, s.y - 100, f.trust || 0, f.anim, f.turnT > 0 ? `倒戈 ${f.turnT.toFixed(1)}` : "影子", f.turnT > 0 ? 1 : s.left / leanOf(f).shadeT);
}
export function leanBar(g, f, bx, y, bw) { const v = f.braveT > 0 ? f.braveT / leanOf(f).braveT * 100 : f.dread || 0; g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(bx - 1, y, bw + 2, 5); g.fillStyle = f.braveT > 0 ? GOLD : v > 70 ? "#cfe0ff" : "#8fa6d8"; g.fillRect(bx, y + 1, bw * v / 100, 3); } /* 怕：蓝的；那几夜：金的，往回走 */
export function leanTags(f, tags) {
  if (f.braveT > 0) tags.push([`那几夜 ${f.braveT.toFixed(1)}`, GOLD]); else if (f.char.lean && f.dread >= 55) tags.push(["怕", "#a9bdea"]);
  if (f.turnT > 0) tags.push([`倒戈 ${f.turnT.toFixed(1)}`, "#ffe08a"]); else if (f.shade) tags.push([f.trust >= 100 ? "翻脸" : `影子 ${Math.max(0, f.shade.left).toFixed(0)}`, f.trust >= 100 ? "#ffe08a" : INK]); else if (f.char.lean) tags.push(f.leanCd > 0 ? [`投靠 ${f.leanCd.toFixed(1)}`, "rgba(230,215,180,0.7)"] : ["投靠", GOLD]);
}

/* ---------- 人机 ---------- */
/* 费尔自己怎么打：返回 true = 这一步我管了 */
export function botLean(me, opp, ad, dir, iq, H) { /* H：{ stop, go } */
  if (me.busy() || me.st === "attack") return false; const s = me.shade, D = leanOf(me), k = (me.trust || 0) / 100, sharp = 0.35 + 0.6 * iq;
  if (s && !s.ko) {
    if (me.turnT > 0) return false; const m = lerp(D.stab[0], D.stab[1], k), kill = opp.hp + (opp.barrier || 0) <= me.atkV * m * 2 * 0.95, dying = s.hp < s.max * 0.3 || s.left < 0.9 || s.out > 0.2;
    if ((kill || k >= 1 || (dying && k > 0.25)) && !(opp.constT > 0) && Math.random() < sharp) { H.stop(); me.face = dir; me.press("heavy", true); return true; }
    if (me.braveT > 0) return false; const want = s.x - dir * 58, dx = want - me.x, room = dir > 0 ? me.x - 30 : me.world.width - 30 - me.x; /* 躲到影子后面 */
    if (Math.abs(dx) > 26 && Math.abs(dx) < 420 && (dx * dir < 0 ? room > 20 : true) && Math.random() < sharp) { H.go(Math.sign(dx)); return true; } return false;
  }
  if (!(me.leanCd > 0) && ad < D.lampR * 0.9 && Math.abs(opp.y - me.y) < 130 && !opp.threatening(150, me) && Math.random() < sharp) { H.stop(); me.face = dir; me.press("heavy", true); return true; }
  return false;
}
/* 什么时候倒戈：手里有影子、对手没在闪；或者自己快不行了 */
export const botTurn = (me, opp, ad, low) => !(me.turnT > 0) && ad < 520 && ((me.shade && me.trust < 80) || low < 0.45 || (opp.minions || []).length > 1 || !(me.leanCd < 2));
