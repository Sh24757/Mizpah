/* 不死长夜的天赋：真正干活的部分（名单、说明在 talents.js；六个后加角色自己的机制在 game-heroes.js）。2026-12-25。
   game.js 和 game-heroes.js 在固定的几个时刻叫它：
     tick 每帧；swing 普攻挥出去；heavy 重击放出去；ult 放完大招；dodge / perfect 闪避、完美闪避；
     boost / crit / hit 打中敌人（加多少伤害、多少暴击、打中之后做什么）；kill 敌人死；hurt / lost 挨打；night 新的一夜；
     atk / spd / haste 攻击、移速、出手快慢；pace 敌人这一帧走多快（冻住 = 0）；mark / drawUnder / drawOver 画。
   两种伤害：「打中」= 普攻、重击、大招、手下，走 game.js 的 hitFoe，能暴击、能触发天赋；
            「法术」= 这里的 zap，不暴击、不攒能量、不算连击，也不会再触发别的天赋（不会没完没了）。
   一个天赋都没拿时，每个方法都直接回去，也不用随机数：和没有这套东西时一模一样。剧情关卡也不会用到。 */
import { drawCoin } from "./luoyin.js?v=1798852592";
import { drawWare, palOf as warePal } from "./peddler-wares.js?v=1798852592"; /* 洛因的「货郎」：天赋里弹出来的也是货 */
import { numSize } from "./nums.js?v=1798852592";
import { sfx } from "./sfx.js?v=1798852592";
import { addLayer, setBase } from "./shield.js?v=1798852592";
import { drawGhost } from "./moves.js?v=1798852592";
import { skinOf } from "./skins.js?v=1798852592";
import { drawOrb } from "./xiling.js?v=1798852592";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const STAND = { lean: 0.08, legA: 0.35, armA: 0.9, sy: 1 };
/* 首领：冻不住、推不动，只会变慢 */
export const isBig = (f) => f.type === "boss" || f.kind === "weiyuan";

export function boonKit(char, A) {
  const RANGED = char.style === "ranged", TIDE = !!char.tide, CHAIN = char.style === "heavy" || !!char.chain3;
  const NO_CD = ["lenie", "weijie", "selians", "yangu", "beike"].includes(char.id), GLOW = char.colors.glow;
  const HV = { ximeng: 5, xiancai: 3, yanxin: 3, chaolin: 1.5, tengxi: 3, chenluo: 3, kairi: 4, xiling: 5, huona: 6, luoyin: 4.5, feier: 4, beike: 1.4 }[char.id] || 1.2; /* 重击大约几秒一次：震荡按这个算伤害，谁拿都不亏 */
  const S = () => A.S(), P = () => A.S().p, M = () => A.S().mods, ATK = () => A.ATK();
  const on = () => { const s = A.S(); return !!s && s.picks.length > 0; };

  let t = 0, nightAt = 0, nights = 0, kills = 0, potions = 0, potAt = 0, shAt = 0, orbA = 0; /* potAt、shAt：药瓶、月之盾什么时候补上 */
  let swingN = 0, sweepN = 0, arrowN = 0, castN = 0, sixN = 0, wardN = 0, insN = 0, hvAct = -1;
  let debt = 0, lostBase = 0, lostPool = 0, still = 0, inArr = false, walkU = 0;
  const last = { dagger: -9, backw: -9, quake: -9, phantom: -9, mbolt: -9, mbig: -9, mine: -9, thorn: -9 }; /* 上一次放是什么时候 */
  const next = { bolt: 1.5, meteor: 2.5, moon: 0.6, oil: 2, rain: 2, swords: 4, bell: 0, parry: 0, smoke: 0, split: 0 }; /* 什么时候能再放 */
  const until = { rip: 0, perf: 0, plan: 0, spree: 0, reap: 0, halt: 0, flood: 0, chase: 0, strike: 0, lost: 0, smoke: 0 }; /* 到什么时候为止 */
  const one = {}; /* 「只管一下」的加成用在哪个动作上：未结一刀分三段，三段都要算 */
  let shots = [], fx = [], mines = [], patches = [], falls = [], later = [], arr = null, twist = null;

  /* ---------------- 找敌人 ---------------- */
  const open = (f) => f.st !== "dead" && !f.under && !(f.immortal && !(f.mortalT > 0)); /* 伪源不朽的时候法术也打不动 */
  const awake = () => S().foes.filter((f) => open(f) && !f.sleep);
  const touch = (f, x, y, r) => Math.abs(f.x - x) < f.w / 2 + r && y > f.y - f.h - r && y < f.y + r;
  const mid = (f) => f.y - f.h / 2;
  function near(x, y, r, skip) { /* 最近的一个 */
    let b = null, bd = r;
    for (const f of S().foes) { if (!open(f) || f.sleep || (skip && skip.has(f))) continue; const d = Math.hypot(f.x - x, (mid(f) - y) * 0.8); if (d < bd) { bd = d; b = f; } }
    return b;
  }
  const around = (f, r) => awake().filter((o) => o !== f && Math.abs(o.x - f.x) < r + o.w / 2 && Math.abs(mid(o) - mid(f)) < r + 30).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x));
  function floorAt(x, y) { /* x 处、y 以下最近的地板 */
    const G = A.GROUND(); let top = G;
    for (const pl of S().plats || []) { const h = G - pl.h; if (x >= pl.x && x <= pl.x + pl.w && h >= y - 24 && h < top) top = h; }
    return top;
  }
  const heal = (v) => { const p = P(); if (S().over || p.hp <= 0 || !(v > 0)) return; p.hp = Math.min(p.max, p.hp + v); };
  const after = (sec, fn) => later.push({ at: t + sec, fn });

  /* ---------------- 敌人身上的状态 ---------------- */
  function freeze(f, sec, look) { /* 冻住；look = "pin"：不是冰，是被大箭钉住。同一个敌人冻完 3 秒内不会再冻 */
    if (f.st === "dead" || f.type === "feast") return false;
    if (isBig(f)) { f.chillT = Math.max(f.chillT || 0, sec * 2); return false; }
    if (!look && t < (f.iceAt || 0)) return false;
    f.frozT = Math.max(f.frozT || 0, sec); f.iceK = look || "ice"; if (!look) f.iceAt = t + sec + 3;
    return true;
  }
  const chill = (f, sec) => { f.chillT = Math.max(f.chillT || 0, sec); };
  const ignite = (f, sec, k) => { f.fireT = Math.max(f.fireT || 0, sec); f.fireK = Math.max(f.fireK || 0, k); };
  const venom = (f, n) => { f.poisN = Math.min(6, (f.poisT > 0 ? f.poisN || 0 : 0) + n); f.poisT = 4; };
  function weak(f) { /* 敌人的破绽：什么伤害都吃 */
    const m = M(); let k = 1;
    if (m.mark && f.marked) k += 0.3;
    if (m.expose && f.exposeT > 0) k += 0.15;
    if (m.n_crack && f.crackT > 0 && f.crackN >= 4) k += 0.3;
    if (m.l_seal && f.sealT > 0) k += 0.5;
    if (m.c_candle) k += 0.06 * (f.records || 0);
    if (m.exec && f.hp < f.maxHp * 0.35) k += 0.4;
    if (m.giant && (f.armor || isBig(f))) k += 0.3;
    if (m.z_sky && f.fireT > 0) k += 0.1;
    return k;
  }

  /* ---------------- 法术伤害 ---------------- */
  function tell(f, v) { /* 小字，短时间里的加在一起，不刷屏。跟别的伤害一样是红的，一下超过 40 才放大（nums.js） */
    const q = f._mt;
    if (q && q.life > 0.3) { q.v += v; q.t = String(q.v); q.life = Math.max(q.life, 0.55); q.num = Math.max(q.num, numSize(v, true)); return; }
    A.num(f.x + rnd(-14, 14), f.y - f.h * 0.72, v, "hit", { small: true }); const L = S().texts, n = f._mt = L[L.length - 1]; n.v = v;
  }
  function zap(f, dmg, o = {}) {
    if (!f || !open(f)) return 0;
    let v = dmg * weak(f); if (A.soft) { v = A.soft(f, v); if (v < 0.01) { f.hitT = Math.max(f.hitT || 0, 0.07); return 1; } } /* 新怪的护罩把这一下吃掉了 */
    v = Math.max(1, Math.round(v)); f.sleep = false; f.hp -= v; A.pts(v); if (!o.dot) f.hitT = Math.max(f.hitT || 0, 0.07);
    tell(f, v);
    if ((o.kb || o.up) && !f.armor && !isBig(f) && f.type !== "feast" && f.hp > 0) {
      f.st = "hurt"; f.stun = Math.max(f.stun || 0, o.stun || 0.28); f.plan = null; f.vx = (o.dir || 1) * (o.kb || 0);
      if (o.up && !f.fly) { f.vy = -o.up; f.ground = false; }
    }
    if (o.stun && !o.kb && !o.up) stun(f, o.stun);
    if (f.hp <= 0) A.kill(f);
    return v;
  }
  function stun(f, sec) { /* 打晕（首领只会变慢） */
    if (f.st === "dead" || f.type === "feast") return;
    if (isBig(f)) { chill(f, sec * 2); return; }
    f.st = "hurt"; f.stun = Math.max(f.stun || 0, sec); f.dizT = Math.max(f.dizT || 0, sec); f.plan = null;
  }
  function boom(x, y, r, dmg, o = {}) { /* 炸一圈 */
    let n = 0;
    for (const f of S().foes) {
      if (!open(f) || f === o.skip || !touch(f, x, y, r)) continue;
      const v = dmg > 0 ? zap(f, dmg, { ...o, dir: Math.sign(f.x - x) || 1 }) : 0; if (v) n++;
      if (o.on && f.st !== "dead") o.on(f);
    }
    if (!o.quiet) fx.push({ k: "boom", x, y, r, t: 0, T: 0.34, col: o.col || "#ffd27a" });
    return n;
  }
  function sweep(x, y, r, dmg, col) { /* 一圈横扫：左右都打 */
    for (const f of S().foes) if (open(f) && Math.abs(f.x - x) < r + f.w / 2 && f.y > y - 112 && f.y - f.h < y + 10) zap(f, dmg, { col, kb: 90, dir: Math.sign(f.x - x) || 1 });
    fx.push({ k: "sweep", x, y: y - 46, r, t: 0, T: 0.24, col });
  }
  function cut(x, y, face, dmg, col, r = 112) { /* 身前一刀 */
    for (const f of S().foes) { if (!open(f)) continue; const d = (f.x - x) * face; if (d > -14 - f.w / 2 && d < r + f.w / 2 && f.y > y - 112 && f.y - f.h < y + 10) zap(f, dmg, { col, dir: face }); }
    fx.push({ k: "cut", x, y: y - 48, face, r: r * 0.62, t: 0, T: 0.2, col });
  }
  function shoot(o) { /* 飞出去的东西：dagger 飞刀、moon 月光弹、blade 风刃剑气、quake 震荡波、arrow 小箭、chip 碎石、fire 火浪、ball 弹回去的弹 */
    shots.push({ v: 620, r: 12, life: 1, pierce: 0, turn: 0, age: 0, wait: 0, seen: new Set(), ...o }); if (shots.length > 80) shots.shift();
  }
  function bolt(f, dmg, jumps) { /* 从天上劈下来，再跳到旁边 */
    const zig = (x0, y0, x1, y1, n) => { const L = [[x0, y0]]; for (let i = 1; i < n; i++) L.push([x0 + (x1 - x0) * i / n + rnd(-13, 13), y0 + (y1 - y0) * i / n + rnd(-8, 8)]); L.push([x1, y1]); return L; };
    const list = jumps ? around(f, 230).slice(0, jumps) : []; let from = f;
    fx.push({ k: "bolt", pts: zig(f.x + rnd(-40, 40), f.y - f.h - 330, f.x, mid(f), 9), t: 0, T: 0.26, w: 5 });
    if (M().z_sky) burn(f.x, floorAt(f.x, f.y - 10), 52, 3, 0.7);
    zap(f, dmg, { col: "#bfe3ff" });
    for (const o of list) { fx.push({ k: "bolt", pts: zig(from.x, mid(from), o.x, mid(o), 5), t: 0, T: 0.26, w: 3 }); if (M().z_sky) burn(o.x, floorAt(o.x, o.y - 10), 40, 2.5, 0.5); zap(o, dmg * 0.5, { col: "#bfe3ff" }); from = o; }
  }
  const wave = (x, y, r, col = "#e8d8a8") => fx.push({ k: "shock", x, y, r, t: 0, T: 0.4, col }); /* 贴着地推开的一圈（只是画面） */
  const burn = (x, y, r, sec, dps) => { patches.push({ x, y, r, until: t + sec, dps, next: t + 0.3, s: rnd(0, 9) }); if (patches.length > 8) patches.shift(); }; /* 地上一片火 */

  /* ---------------- 数值 ---------------- */
  function atk() {
    if (!on()) return 1;
    const s = S(), m = s.mods, p = s.p, K = A.kit(); let k = 1;
    if (m.soul) k += Math.min(0.5, Math.floor(kills / 10) * 0.01);
    if (m.whet) k += 0.05 * nights;
    if (m.rage) k += 0.5 * (1 - clamp(p.hp / p.max, 0, 1));
    if (m.combo) k += Math.min(0.3, Math.floor(s.combo / 10) * 0.05);
    if (t < until.perf) k += 0.5;
    if (t < until.plan) k += 0.3;
    if (t < until.spree) k += 0.25;
    if (m.ready && (t - nightAt) % 60 < 20) k += 0.35;
    if (inArr) k += 0.25;
    if (m.z_walk && t < walkU) k += 0.25;
    if (m.k_heart && K && K.count) k += 0.1 * K.count();
    if (m.k_king && K && K.kingOn && K.kingOn()) k += 0.3;
    return k;
  }
  function spd() { if (!on()) return 1; return 1 + (t < until.reap ? 0.3 : 0) + (t < until.spree ? 0.2 : 0); }
  function haste(name) { /* 这一招的时间乘多少（小于 1 = 更快） */
    if (!on()) return 1;
    const m = M(), p = P(); let v = 0;
    if (name === "heavy") { if (m.cool && NO_CD) v += 0.15 * m.cool; if (m.l_quick) v += 0.3; if (m.s_flow) v += 0.18; }
    else if (/^(l[1-4]|air|dash)$/.test(name)) {
      if (m.aspd) v += RANGED ? 0.18 : 0.15;
      if (m.w_long && p.buffT > 0) v += 0.2;
      if (t < until.chase) v += 0.3;
      if (t < until.flood) v += 1;
    }
    return v ? 1 / (1 + v) : 1;
  }
  function crit(f) { if (!on()) return 0; const m = M(), p = P(); return (m.spire && p.ground && f.y - p.y > 40 ? 0.35 : 0) + (m.weakspot && f.hp < f.maxHp * 0.5 ? 0.25 : 0); }

  /* ---------------- 打中 ---------------- */
  const heavyNow = () => { const p = P(), K = A.kit(); return p.st === "emerge" || (p.st === "attack" && (p.move === "heavy" || p.move === "counter" || !!(K && K.pow && K.pow()))); };
  function boost(f) { /* 这一下乘多少 */
    if (!on()) return 1;
    const m = M(), p = P(), act = p.act, multi = p.st === "attack" && p.M && p.M.multi && !p.M.twin; let k = weak(f), x = 1;
    const once = (key, ok) => { if (ok) { one[key] = act; return true; } return !!multi && one[key] === act; };
    if (m.first) { if (f.firstAct == null) { f.firstAct = act; x *= 2; } else if (multi && f.firstAct === act) x *= 2; }
    if (m.riposte && once("rip", t < until.rip && p.st !== "dodge")) { if (until.rip) A.text(p.x, p.y - 116, "回身", "#ffe9b0"); until.rip = 0; x *= 1.8; }
    if (m.z_strike && once("strike", t < until.strike && p.st !== "dodge")) { if (until.strike) A.text(f.x, f.y - f.h - 34, "后发制人", "#ffd27a", true); until.strike = 0; x *= 4; }
    if (m.sixth && sixN >= 5) { sixN = -1; x *= 2.5; A.text(f.x, f.y - f.h - 26, "叠刃", "#ff9ad5"); }
    if (m.insight && ++insN % 5 === 0) { x *= 2; f.poise = 0; A.text(f.x, f.y - f.h - 26, "看破", "#9fe7ff", true); }
    if (m.far) k += 0.45 * clamp((Math.abs(f.x - p.x) - 140) / 330, 0, 1);
    if (m.backstab && f.face && Math.sign(f.x - p.x) === f.face) k += 0.5;
    if (m.chain && f.chainT > 0) k += 0.06 * f.chainN;
    return k * x;
  }
  function hit(f, dmg, c) { /* 打中之后（c：crit 暴击、dir 方向） */
    if (!on()) return;
    const s = S(), m = s.mods, p = s.p, a = ATK(), hv = heavyNow();
    const fresh = t - (f.procAt ?? -9) >= 0.16; if (fresh) f.procAt = t; /* 同一瞬间打中好几段，只触发一次 */
    if (m.mark && !f.marked) { f.marked = true; A.text(f.x, f.y - f.h - 26, "标记", "#ff9ad5"); }
    if (m.expose) f.exposeT = 4;
    if (fresh) {
      if (m.sixth) sixN++;
      if (m.chain) { f.chainN = f.chainT > 0 ? Math.min(7, f.chainN + 1) : 1; f.chainT = 2.5; }
      if (m.n_crack) { f.crackN = f.crackT > 0 ? f.crackN + 1 : 1; f.crackT = 6; if (f.crackN === 4) A.text(f.x, f.y - f.h - 26, "破绽", "#f2dc8a", true); }
      if (m.fire) ignite(f, 3, 0.45 * m.fire);
      if (m.poison) venom(f, 1);
      if (m.slow && !hv) chill(f, 2);
      if (m.ward && ++wardN >= 8) { wardN = 0; addLayer(p, Math.round(p.max * 0.1), 5); A.text(p.x, p.y - 116, "护体", "#e9f2ff"); }
      if (m.y_chip) for (const o of around(f, 300).slice(0, 3)) shoot({ k: "chip", x: f.x, y: mid(f), dx: Math.sign(o.x - f.x) || 1, dy: -0.8, v: 520, turn: 8, T: o, dmg: a * 0.36, life: 0.9, r: 10, seen: new Set([f]), col: "#d8c79a" });
    }
    if (m.z_ice && f.frozT > 0 && f.iceK === "ice") { f.frozT = 0; boom(f.x, mid(f), 110, a * 2, { col: "#bfeaff", kb: 120 }); shard(f); sfx.gain(0.5).shieldBreak(); }
    else if (m.frost && fresh && f.hp > 0 && Math.random() < 0.15 && freeze(f, 1)) sfx.gain(0.4).block();
    if (m.link) for (const o of around(f, 130)) { zap(o, dmg * 0.3, { col: "#d9c7ff" }); if (fresh) fx.push({ k: "line", x: f.x, y: mid(f), x1: o.x, y1: mid(o), t: 0, T: 0.16, col: "#d9c7ff" }); }
    if (m.thru) { const d = c.dir || Math.sign(f.x - p.x) || 1, L = around(f, 170).filter((o) => (o.x - f.x) * d > 0).slice(0, 2); for (const o of L) zap(o, dmg * 0.33, { col: "#ffe2ad" }); if (L.length && fresh) fx.push({ k: "line", x: f.x, y: mid(f), x1: L.at(-1).x, y1: mid(L.at(-1)), t: 0, T: 0.18, col: "#ffe2ad" }); }
    if (m.split && t >= next.split) { const L = around(f, 240).slice(0, 2); if (L.length) next.split = t + 0.35; for (const o of L) { A.burst(o.x, mid(o), "#7fd8ff", 6, 150); zap(o, dmg * 0.35, { col: "#7fd8ff" }); fx.push({ k: "line", x: f.x, y: mid(f), x1: o.x, y1: mid(o), t: 0, T: 0.18, col: "#7fd8ff" }); } }
    if (c.crit) { if (m.edge) heal(2); if (m.bleed) f.bleedT = 3; }
    if (hv) {
      if (m.hvheal && f.hvAct !== p.act) { f.hvAct = p.act; const v = Math.round(p.max * 0.03); heal(v); }
      if (m.w_chase) until.chase = t + 3;
    }
    if (m.rally && t < until.lost && lostPool > 0) { const v = Math.min(lostPool, Math.max(1, lostBase * 0.2)); lostPool -= v; heal(v); }
  }
  const shard = (f) => { A.burst(f.x, mid(f), "#dff6ff", 14, 260); };
  function kill(f) { /* 敌人死了 */
    if (!on()) return;
    const m = M(), p = P(), a = ATK();
    if (m.soul) kills++;
    if (m.eat) heal(3 * m.eat);
    if (m.spree) until.spree = t + 3;
    if (m.reap) { p.burrowCd = 0; p.dodgeCd = 0; const K = A.kit(); if (K && K.ready) K.ready(); until.reap = t + 2; }
    if (m.l_seal && f.sealT > 0) { heal(6); A.text(p.x, p.y - 108, "+6", "#9ff0b0"); }
    if (m.z_plague && f.poisT > 0 && f.poisN > 0) { const n = f.poisN; boom(f.x, mid(f), 125, a * (0.4 + 0.25 * n), { col: "#a6e06a", on: (o) => venom(o, Math.ceil(n / 2)) }); }
    if (m.c_spread && (f.records > 0 || f.burnT > 0)) for (const o of around(f, 210).slice(0, 3)) { o.records = Math.min(5, (o.records || 0) + Math.max(1, Math.ceil((f.records || 0) / 2))); o.burnT = Math.max(o.burnT || 0, 3); o.burnDps = Math.max(o.burnDps || 0, a * 0.5); o.burnTick = o.burnTick || 0.5; fx.push({ k: "line", x: f.x, y: mid(f), x1: o.x, y1: mid(o), t: 0, T: 0.24, col: "#ff9a5c" }); }
  }

  /* ---------------- 出手 ---------------- */
  function swing() { /* 普攻挥出去的那一下（没打中也算） */
    if (!on()) return;
    const m = M(), p = P(), a = ATK(), face = p.face;
    if (m.dagger && t - last.dagger >= 0.24) { const k = clamp(t - last.dagger, 0.3, 0.8); last.dagger = t; for (let i = 0; i < m.dagger; i++) shoot({ k: "dagger", x: p.x - face * 4, y: p.y - 66, dx: face, dy: -0.55 + i * 1.0, v: 640, turn: 8, dmg: a * 0.85 * k, r: 12, life: 1.1, col: "#ffe9b0" }); }
    if (m.backw && t - last.backw >= 0.24) { const k = clamp(t - last.backw, 0.3, 0.8); last.backw = t; shoot({ k: "blade", x: p.x - face * 26, y: p.y - 46, dx: -face, dy: 0, v: 640, dmg: a * 1.15 * k, r: 26, life: 0.4, pierce: 99, kb: 60, col: "#cfe6ff", s: 0.75 }); }
    if (m.combo3 && ++swingN % 3 === 0) { shoot({ k: "blade", x: p.x + face * 34, y: p.y - 48, dx: face, dy: 0, v: 760, dmg: a * 1.05, r: 32, life: 0.62, pierce: 99, kb: 80, col: GLOW, s: 1 }); sfx.gain(0.5).shoot(char.id, "wave"); }
    if (m.twin && !TIDE && t - last.mbolt >= 0.24) { const k = clamp(t - last.mbolt, 0.3, 0.8) / 0.4; last.mbolt = t; shoot({ k: "moon", x: p.x + face * 20, y: p.y - 58, dx: face, dy: -0.35, v: 620, turn: 8, dmg: a * 0.5 * k, r: 12, life: 1.1, col: GLOW }); } /* 双生弹：法剑版 */
    if (m.bigshot && !TIDE && t - last.mbig >= 0.12) { last.mbig = t; if (++castN % 4 === 0) boom(p.x + face * 74, p.y - 44, 95, a * 1.6, { col: GLOW, kb: 90 }); } /* 巨弹：法剑版 */
    if (m.fourth && !CHAIN && !RANGED && !TIDE && ++sweepN % 3 === 0) sweep(p.x, p.y, 118, a * 0.95, "#ffe08a");
    if (m.stomp && p.st === "attack" && p.move === "l3") { boom(p.x, p.y - 20, 135, a, { col: "#e8d8a8", kb: 150, up: 90, quiet: true }); wave(p.x, p.y, 140); A.shake(6); }
    if (m.g_long && p.M && p.M.thrust) fx.push({ k: "line", x: p.x + face * 92, y: p.y - 50, x1: p.x + face * 146, y1: p.y - 50, t: 0, T: 0.14, col: "#fff3cf" }); /* 长矛：多刺出去的那一截 */
    if (m.c_flame && p.decisiveT > 0) shoot({ k: "fire", x: p.x + face * 26, y: p.y - 40, dx: face, dy: 0, v: 560, dmg: a, r: 28, life: 0.45, pierce: 99, col: "#ff9a5c" });
    if (m.z_clone) { const x = p.x - face * 44, y = p.y, d = a * 0.62; if (RANGED || TIDE) after(0.16, () => shoot({ k: "arrow", x, y: y - 50, dx: face, dy: -0.1, v: 760, turn: 7, dmg: d, r: 12, life: 1, col: "#b9a6ff" })); else after(0.16, () => cut(x, y, face, d, "#b9a6ff", 130)); }
  }
  function heavy(o = {}) { /* 重击放出去的那一下 */
    if (!on()) return;
    const m = M(), p = P(); if (!o.force && hvAct === p.act) return; hvAct = p.act;
    const a = ATK(), dir = o.dir || p.face, x = o.x ?? p.x, y = o.y ?? p.y;
    if (m.plan) until.plan = t + 4;
    if (m.quake && t - last.quake >= 1.05) { last.quake = t; shoot({ k: "quake", x: x + dir * 24, y: y - 18, dx: dir, dy: 0, v: 560, r: 30, life: 0.62, pierce: 99, dmg: a * 1.15 * HV, kb: 210, up: 170, col: "#e2cf9c", big: HV > 2 }); sfx.gain(0.5).crack(); A.shake(5); }
    if (m.phantom && t - last.phantom >= 1.05) { last.phantom = t; for (let i = 0; i < 2; i++) after(0.14 + i * 0.14, () => { const q = P(); cut(q.x + q.face * 6, q.y, q.face, ATK() * 0.8, i ? "#ffffff" : GLOW, 128); }); }
    if (m.y_spike && char.id === "yanxin") for (let i = 0; i < 4; i++) after(0.05 + i * 0.07, () => { const q = p.face, sx = p.x + q * (74 + i * 52), sy = floorAt(sx, p.y - 10); boom(sx, sy - 34, 36, ATK() * 1.5, { col: "#e8d8a8", up: 220, kb: 60, quiet: true }); fx.push({ k: "spike", x: sx, y: sy, h: 74 - i * 6, t: 0, T: 0.42, col: "#d8c79a" }); });
    if (m.repay && debt > 0) { const f = near(x, y - 40, 320); if (f) { const v = Math.min(debt * 2, a * 6); debt = 0; fx.push({ k: "line", x: p.x, y: p.y - 50, x1: f.x, y1: mid(f), t: 0, T: 0.3, col: "#ffd27a" }); A.text(f.x, f.y - f.h - 30, "借力", "#ffd27a", true); zap(f, v, { col: "#ffd27a", kb: 200, up: 120, dir }); } }
  }
  function ult() { /* 放完大招 */
    if (!on()) return;
    const m = M(), p = P();
    if (m.surge) p.en = Math.min(A.enMax, p.en + 25);
    if (m.flood) until.flood = t + 5;
    if (m.glass) { until.halt = t + 2; fx.push({ k: "halt", x: p.x, y: p.y - 60, t: 0, T: 0.7 }); }
  }
  function arrow(back) { /* 西蒙射出去的这一箭带什么（加到箭身上） */
    if (!on()) return null;
    const m = M(), p = P(), o = {}; arrowN++;
    if (m.pierce) o.pn = m.pierce;
    if (m.icearrow && arrowN % 4 === 0) o.ice = true;
    if (m.fourth && !back && ++sweepN % 4 === 0) { o.pn = (o.pn || 0) + 3; o.strong = true; }
    if (m.x_boom && p.move === "l3") o.boom = true;
    if (m.bounce) o.bounce = true;
    return o;
  }
  function cast() { /* 潮琳的水弹带什么 */
    if (!on()) return null;
    const m = M(), o = {}; castN++;
    if (m.bigshot && castN % 4 === 0) { o.k = 2; o.boom = 95; }
    if (m.fourth && ++sweepN % 4 === 0) { o.k = (o.k || 1) * 1.8; o.pierce = 4; }
    return o;
  }
  function dodge() { /* 闪避开始 */
    if (!on()) return;
    const m = M(), p = P();
    if (m.riposte) until.rip = t + 2.2;
    if (m.mine && t - last.mine >= 0.7) { last.mine = t; mines.push({ x: p.x, y: floorAt(p.x, p.y - 4), until: t + 14, arm: t + 0.25 }); if (mines.length > 3) mines.shift(); }
  }
  function perfect() { if (on() && M().perfect) { until.perf = t + 3; A.text(P().x, P().y - 134, "看准", "#ffe9b0"); } }

  /* ---------------- 挨打 ---------------- */
  /* 谁打的：近身的怪会把自己传过来；弹没有主人，找落点附近最近的 */
  const who = (x, src) => (src && src.maxHp && src.st !== "dead" ? src : S().foes.filter((f) => f.st !== "dead" && Math.abs(f.x - x) < 260).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]);
  function hurt(dmg, fromX, src) { /* 返回真正挨多少；null = 这一下没打到 */
    if (!on() || !(dmg > 0)) return dmg;
    const m = M(), p = P(), a = ATK(), f = who(fromX, src);
    const miss = (txt, col) => { p.inv = Math.max(p.inv, 0.35); A.text(p.x, p.y - 112, txt, col); return null; };
    if (m.evade && Math.random() < (m.evade > 1 ? 0.28 : 0.15)) { fx.push({ k: "ghost", x: p.x, y: p.y, face: p.face, t: 0, T: 0.35 }); return miss("残影", "#cdb8ff"); }
    if (m.parry && t >= next.parry && p.st === "attack" && p.M && p.t < p.M.a1 + 0.12) { next.parry = t + 4; sfx.block(); A.burst(p.x + p.face * 30, p.y - 52, "#ffe9b0", 14, 260); if (f) zap(f, a * 2.5, { col: "#ffe9b0", kb: 240, up: 110, dir: Math.sign(f.x - p.x) || 1 }); return miss("拼刀", "#ffe9b0"); }
    if (m.s_calm && p.armorT > 0 && char.id === "selians") { const v = Math.round(p.max * 0.03); heal(v); return miss("静默 +" + v, "#ffd9a0"); }
    if (m.bell && t >= next.bell) { next.bell = t + 12; sfx.block(); fx.push({ k: "bell", x: p.x, y: p.y, t: 0, T: 0.5 }); boom(p.x, p.y - 40, 140, a * 0.6, { col: "#f3e9cc", kb: 420, up: 180 }); if (m.z_strike) until.strike = t + 5; return miss("月钟", "#f3e9cc"); }
    if (m.smoke && t >= next.smoke) { next.smoke = t + 8; until.smoke = t + 1.2; dmg *= 0.5; fx.push({ k: "smoke", x: p.x, y: p.y, t: 0, T: 1.2 }); A.text(p.x, p.y - 126, "烟幕", "#d8d2e6"); }
    if (m.expose && src && src.exposeT > 0) dmg *= 0.85;
    if (m.s_armor && p.st === "attack" && p.move === "heavy") dmg *= 0.7;
    if (m.brace && p.hp < p.max * 0.35) dmg *= 0.6;
    if (m.brave) dmg *= 1 - Math.min(0.3, 0.06 * S().foes.filter((o) => o.st !== "dead" && Math.abs(o.x - p.x) < 220 && Math.abs(o.y - p.y) < 160).length);
    if (m.mana && p.en > 0) { const v = Math.min(dmg * 0.5, p.en / 2); p.en -= v * 2; dmg -= v; }
    dmg = Math.max(1, Math.round(dmg));
    if (m.thorn && t - last.thorn >= 0.4) { last.thorn = t; const r = m.z_iron ? 185 : 130; boom(p.x, p.y - 40, r, a * 1.5 + (m.z_iron ? p.max * 0.2 : 0), { col: "#b7e08a", kb: 90, quiet: true }); fx.push({ k: "thorn", x: p.x, y: p.y - 42, r, t: 0, T: 0.3 }); }
    if (m.reflect && f) zap(f, Math.max(a, dmg * 0.5), { col: "#ffcf9a" });
    if (m.repay) debt = Math.min(200, debt + dmg);
    return dmg;
  }
  function lost(dmg) { if (on() && M().rally && dmg > 0) { lostBase = dmg; lostPool = dmg; until.lost = t + 5; } } /* 真的掉了血：愈战记下来 */
  function night(n) { /* 新的一夜 */
    mines = []; patches = []; falls = []; shots = []; arr = null; twist = null; inArr = false; nightAt = t;
    if (!on()) return;
    const m = M(), p = P(); potions = m.potion || 0; if (n > 1) { if (m.whet) nights++; if (m.thick) { p.max += 8; p.hp += 8; } }
  }
  function picked(id) { if (id === "potion") potions++; }

  /* ---------------- 每帧 ---------------- */
  function tick(dt, moving) {
    if (!on()) return;
    t += dt;
    const s = S(), m = s.mods, p = s.p, a = ATK(), up = p.hp > 0 && !s.over, G = A.GROUND(), cd = m.cd || 1, foes = awake();
    if (moving || Math.abs(p.vx) > 100) walkU = t + 0.3;
    if (later.length) { const L = later; later = []; for (const q of L) if (t >= q.at) { if (up) q.fn(); } else later.push(q); }

    /* 敌人身上的状态：每 0.5 秒结一次 */
    const lampR = m.lamp && up ? (m.z_light ? 185 : 125) : 0;
    for (const f of s.foes) {
      if (f.st === "dead") continue;
      if (f.frozT > 0) f.frozT -= dt; if (f.chillT > 0) f.chillT -= dt; if (f.fireT > 0) f.fireT -= dt; else f.fireK = 0; if (f.poisT > 0) f.poisT -= dt; if (f.bleedT > 0) f.bleedT -= dt;
      if (f.exposeT > 0) f.exposeT -= dt; if (f.crackT > 0) f.crackT -= dt; if (f.chainT > 0) f.chainT -= dt; if (f.dizT > 0) f.dizT -= dt;
      const lit = lampR && !f.sleep && Math.hypot(f.x - p.x, mid(f) - (p.y - 46)) < lampR + f.w / 2;
      if (lit) { chill(f, 0.12); if (m.z_light) ignite(f, 1, 0.45); }
      f.dotAt = (f.dotAt || 0) + dt; if (f.dotAt < 0.5) continue; f.dotAt -= 0.5;
      const fi = f.fireT > 0 ? f.fireK : 0, po = f.poisT > 0 ? 0.09 * f.poisN * (m.poison || 1) : 0, bl = f.bleedT > 0 ? 0.5 : 0, la = lit ? 0.4 : 0, sum = fi + po + bl + la;
      if (sum > 0) zap(f, sum * 0.5 * a, { dot: true, col: po > fi ? "#a6e06a" : fi ? "#ffab6b" : bl ? "#ff8a9a" : "#ffe9b0" });
    }

    /* 护身 */
    if (up) {
      if (m.regen) heal(p.max * 0.005 * m.regen * dt);
      if (m.potion && potions > 0 && p.hp < p.max * 0.3) { potions--; heal(p.max * 0.4); sfx.heal(); A.text(p.x, p.y - 126, "药瓶 +" + Math.round(p.max * 0.4), "#9ff0b0", true); A.burst(p.x, p.y - 46, "#9ff0b0", 18, 180); }
      if (m.potion && potions < m.potion) { if (!potAt) potAt = t + 240; else if (t >= potAt) { potAt = 0; potions++; A.text(p.x, p.y - 126, "药瓶补上了", "#9ff0b0"); } } else potAt = 0;
      if (m.shield && (p.shield || 0) < m.shield) { if (!shAt) shAt = t + 45; else if (t >= shAt) { shAt = 0; p.shield = (p.shield || 0) + 1; A.text(p.x, p.y - 126, "月之盾", "#f3e9cc"); } } else shAt = 0;
      if (t < until.smoke) p.inv = Math.max(p.inv, 0.06);
    }
    if (m.array) { /* 布阵：站住 1 秒 */
      still = up && !moving && p.ground && (p.st === "idle" || p.st === "attack" || p.st === "block") ? still + dt : 0;
      if (still >= 1 && (!arr || Math.abs(arr.x - p.x) > 70 || Math.abs(arr.y - p.y) > 20)) { arr = { x: p.x, y: p.y, at: t, until: t + 8 }; sfx.gain(0.5).empower(); }
      inArr = !!arr && up && Math.abs(p.x - arr.x) < 112 && Math.abs(p.y - arr.y) < 70;
      if (inArr) { arr.until = Math.max(arr.until, t + 2.5); heal(p.max * 0.01 * dt); }
      if (arr && t > arr.until) arr = null;
    }

    /* 法术 */
    if (m.orbit && up) {
      orbA += dt * 3.6; const n = m.orbit + 1;
      for (let i = 0; i < n; i++) { const g = orbA + i * TAU / n, x = p.x + Math.cos(g) * 84, y = p.y - 48 + Math.sin(g) * 15; for (const f of foes) if (open(f) && t - (f.orbAt ?? -9) >= 0.45 && touch(f, x, y, 15)) { f.orbAt = t; zap(f, a * 0.42, { col: "#dfe9ff" }); } }
    }
    if (up && foes.length) {
      const some = (r) => { const L = foes.filter((f) => open(f) && Math.abs(f.x - p.x) < r); return L.length ? L[(Math.random() * L.length) | 0] : null; };
      if (m.bolt && t >= next.bolt) { const f = some(620); if (f) { next.bolt = t + 4 * cd; sfx.gain(0.45).crack(); const used = new Set(); for (let i = 0; i < m.bolt; i++) { const g = i ? near(f.x, mid(f), 700, used) || f : f; used.add(g); if (open(g)) bolt(g, a * 2.2, 2); } } else next.bolt = t + 0.3; }
      if (m.meteor && t >= next.meteor) { const f = some(560); if (f) { next.meteor = t + 6 * cd; const n = m.meteor + (m.z_shower && s.combo >= 15 ? 3 : 0); for (let i = 0; i < n; i++) { const g = i ? some(620) || f : f, x = g.x + (i ? rnd(-90, 90) : 0); falls.push({ k: "meteor", x, y: floorAt(x, g.fly ? g.y : g.y - 10), t: -i * 0.16, dur: 0.62, r: 96, dmg: a * 3.4 }); } } else next.meteor = t + 0.3; }
      if (m.moon && t >= next.moon) { const f = near(p.x, p.y - 60, 560); if (f) { next.moon = t + (m.z_moons ? 0.5 : 1) * cd; for (let i = 0; i < m.moon; i++) { const q = moonAt(p, i); shoot({ k: "moon", x: q.x, y: q.y, dx: Math.sign(f.x - q.x) || 1, dy: 0, v: 520, turn: 9, dmg: a * 0.85, r: 12, life: 1.4, pierce: m.z_moons ? 1 : 0, col: "#cfe0ff" }); } } }
      if (m.oil && t >= next.oil) { const f = near(p.x, p.y - 40, 500); if (f) { next.oil = t + 5 * cd; falls.push({ k: "oil", x0: p.x, y0: p.y - 60, x: f.x + f.vx * 0.3, y: floorAt(f.x, f.y - 10), t: 0, dur: 0.45, r: m.z_light ? 105 : 78 }); } }
      if (m.rain && t >= next.rain) { const f = near(p.x, p.y - 40, 640); if (f) { next.rain = t + 8 * cd; for (let i = 0; i < 5; i++) falls.push({ k: "rain", x: f.x, y: floorAt(f.x, f.y - 10), f, t: -i * 0.17, dur: 0.24, r: 82, dmg: a * 0.75, s: rnd(0, 99) }); } }
      if (m.z_swords && t >= next.swords) { next.swords = t + 10 * cd; sfx.gain(0.6).shoot(char.id, "wave"); for (let i = 0; i < 9; i++) falls.push({ k: "sword", f: some(700), x: 0, y: 0, t: -0.1 * i, dur: 0.3, r: 34, dmg: a * 0.95 }); }
    }
    if (m.mine || mines.length) {
      const L = []; for (const q of mines) {
        if (t > q.until) continue;
        const f = t < q.arm ? null : foes.find((o) => open(o) && Math.abs(o.x - q.x) < o.w / 2 + 26 && Math.abs(o.y - q.y) < 74);
        if (f) { const n = boom(q.x, q.y - 26, 88, a * 2, { col: "#ffd27a", kb: 170, up: 210 }); if (m.z_mine) heal(3 * n); sfx.gain(0.5).crack(); A.shake(5); continue; }
        if (m.z_mine && t > q.arm) { const g = near(q.x, q.y - 30, 420); if (g && Math.abs(g.x - q.x) > 8) { q.x += Math.sign(g.x - q.x) * 150 * dt; q.y = floorAt(q.x, q.y - 30); } }
        L.push(q);
      } mines = L;
    }
    if (patches.length) { patches = patches.filter((q) => t < q.until); for (const q of patches) if (t >= q.next) { q.next += 0.5; for (const f of foes) if (open(f) && !f.fly && Math.abs(f.x - q.x) < q.r + f.w / 2 && Math.abs(f.y - q.y) < 46) { zap(f, a * q.dps * 0.5, { dot: true, col: "#ffab6b" }); if (m.z_sky) ignite(f, 1, 0.3); } } }
    if (falls.length) {
      const L = falls; falls = []; for (const q of L) {
        q.t += dt; if (q.f && open(q.f)) { q.x = q.f.x; q.y = q.k === "sword" ? mid(q.f) : floorAt(q.f.x, q.f.y - 10); } else if (q.k === "sword" && q.t < q.dur * 0.4) q.f = near(p.x, p.y - 40, 700) || q.f;
        if (q.t < q.dur) { falls.push(q); continue; }
        if (q.k === "meteor") { boom(q.x, q.y - 30, q.r, q.dmg, { col: "#ffb06a", kb: 230, up: 230 }); A.burst(q.x, q.y - 8, "#ffb06a", 18, 300); A.shake(6); sfx.gain(0.45).rumble(0.3); }
        else if (q.k === "oil") { burn(q.x, q.y, q.r, 3, 0.75); if (m.z_light) boom(q.x, q.y - 20, q.r, 0, { quiet: true, on: (f) => ignite(f, 2, 0.45) }); A.burst(q.x, q.y - 6, "#ff9a5c", 12, 200); }
        else if (q.k === "rain") boom(q.x, q.y - 40, q.r, q.dmg, { col: "#d9f2b4", quiet: true });
        else if (q.k === "sword" && q.f) { zap(q.f, q.dmg, { col: "#dfe9ff" }); A.burst(q.x, q.y, "#dfe9ff", 6, 180); }
      }
    }
    if (twist) { /* 藤希的龙卷风 */
      if (t > twist.until) twist = null; else {
        twist.x = clamp(twist.x + twist.dir * 60 * dt, 40, A.WORLD() - 40); twist.y = floorAt(twist.x, twist.y - 30);
        for (const f of foes) if (!isBig(f) && f.type !== "feast" && f.st !== "dead" && Math.abs(f.x - twist.x) < 190 && Math.abs(f.y - twist.y) < 190) { f.x += clamp(twist.x - f.x, -1, 1) * Math.min(Math.abs(twist.x - f.x), 210 * dt); }
        if (t >= twist.next) { twist.next = t + 0.4; boom(twist.x, twist.y - 70, 92, a * 0.75, { col: "#cdf2b6", up: 170, kb: 20, quiet: true }); }
      }
    }
    if (shots.length) {
      const L = shots; shots = []; const W = A.WORLD();
      for (const q of L) {
        if (q.wait > 0) { q.wait -= dt; shots.push(q); continue; }
        q.age += dt; q.life -= dt; if (q.life <= 0) continue;
        if (q.turn) { if (!q.T || !open(q.T) || q.seen.has(q.T)) q.T = near(q.x, q.y, 520, q.seen); if (q.T) { const tx = q.T.x - q.x, ty = mid(q.T) - q.y, l = Math.hypot(tx, ty) || 1, k = Math.min(1, dt * q.turn); q.dx += (tx / l - q.dx) * k; q.dy += (ty / l - q.dy) * k; const n = Math.hypot(q.dx, q.dy) || 1; q.dx /= n; q.dy /= n; } }
        q.x += q.dx * q.v * dt; q.y += q.dy * q.v * dt; if (q.k === "quake") q.y = floorAt(q.x, q.y - 6) - 18;
        let gone = q.x < 0 || q.x > W || q.y > G + 40;
        for (const f of foes) { if (gone) break; if (q.seen.has(f) || !open(f) || !touch(f, q.x, q.y, q.r)) continue; q.seen.add(f); zap(f, q.dmg, { col: q.col, kb: q.kb, up: q.up, dir: Math.sign(q.dx) || 1 }); if (q.on) q.on(f); if (q.pierce-- <= 0) gone = true; }
        if (!gone) shots.push(q);
      }
    }
    if (fx.length) { for (const q of fx) q.t += dt; fx = fx.filter((q) => q.t < q.T); }
  }
  const moonAt = (p, i) => ({ x: p.x - p.face * (i ? -30 : 38), y: p.y - (i ? 122 : 104) + Math.sin(t * 2.4 + i * 2) * 5 });
  function pace(f) { /* 敌人这一帧走多快 */
    if (f.st === "dead") return 1;
    if (f.frozT > 0) return 0;
    let k = t < until.halt ? (isBig(f) ? 0.4 : 0) : 1;
    if (f.chillT > 0) k *= isBig(f) ? 0.75 : 0.6;
    return k;
  }

  /* ---------------- 画 ---------------- */
  const moonShape = (c, r) => { c.beginPath(); c.arc(0, 0, r, -1.25, 1.25); c.arc(-r * 0.5, 0, r * 0.86, 1.05, -1.05, true); c.closePath(); };
  const flame = (c, x, y, h, w, k) => { const s = Math.sin(t * 13 + k) * 2.4; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 1.1, y - h * 0.5, x + s, y - h); c.quadraticCurveTo(x + w * 1.1, y - h * 0.5, x + w, y); c.closePath(); c.fill(); };
  function orbits(c, p, front) {
    const n = M().orbit + 1;
    for (let i = 0; i < n; i++) { const g = orbA + i * TAU / n, s = Math.sin(g); if (s > 0 !== front) continue; c.save(); c.translate(p.x + Math.cos(g) * 84, p.y - 48 + s * 15); c.rotate(t * 9 + i); c.scale(0.86 + s * 0.14, 0.86 + s * 0.14); c.globalAlpha = 0.92; c.fillStyle = "#dfe9ff"; moonShape(c, 15); c.fill(); c.strokeStyle = "#8fa8e6"; c.lineWidth = 1.4; c.stroke(); c.restore(); }
  }
  function drawUnder(c, cam) {
    if (!on()) return;
    const m = M(), p = P(); c.save(); c.translate(-cam, 0);
    if (arr) { const k = Math.min(1, (t - arr.at) * 3), a = (inArr ? 0.95 : 0.5) * Math.min(1, arr.until - t); c.globalAlpha = a; c.strokeStyle = "#ffe08a"; c.lineWidth = 2; for (const [r, d] of [[112, 1], [82, -1]]) { c.beginPath(); c.setLineDash([14, 9]); c.lineDashOffset = t * 26 * d; c.ellipse(arr.x, arr.y + 1, r * k, r * 0.15 * k, 0, 0, TAU); c.stroke(); } c.setLineDash([]); c.globalAlpha = a * 0.16; c.fillStyle = "#ffe08a"; c.beginPath(); c.ellipse(arr.x, arr.y + 1, 112 * k, 17 * k, 0, 0, TAU); c.fill(); }
    if (m.lamp && p.hp > 0) { const r = m.z_light ? 185 : 125, x = p.x, y = p.y - 46, g = c.createRadialGradient(x, y, 12, x, y, r); g.addColorStop(0, "rgba(255,226,160,0.30)"); g.addColorStop(0.7, "rgba(255,206,120,0.13)"); g.addColorStop(1, "rgba(255,206,120,0)"); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    for (const q of patches) { const k = Math.min(1, (q.until - t) * 2.5); c.globalAlpha = 0.3 * k; c.fillStyle = "#ff7a3c"; c.beginPath(); c.ellipse(q.x, q.y, q.r, 7, 0, 0, TAU); c.fill(); const n = Math.round(q.r / 13); for (let i = 0; i < n; i++) { const x = q.x - q.r + (i + 0.5) * 2 * q.r / n, h = (16 + 9 * Math.sin(q.s + i * 1.9)) * k; c.globalAlpha = 0.72; c.fillStyle = "#ff8f4a"; flame(c, x, q.y, h, 6, i + q.s); c.fillStyle = "#ffdf9a"; flame(c, x, q.y, h * 0.5, 3, i + q.s); } }
    for (const q of mines) { const k = Math.sin(t * 7 + q.x) * 0.5 + 0.5; c.globalAlpha = 1; c.fillStyle = "#3a3358"; c.beginPath(); c.ellipse(q.x, q.y - 1, 15, 5, 0, 0, TAU); c.fill(); c.strokeStyle = "#c8b4ff"; c.lineWidth = 1.6; c.stroke(); c.globalAlpha = 0.45 + 0.55 * k; c.fillStyle = "#ffd27a"; c.beginPath(); c.arc(q.x, q.y - 4, 3.4, 0, TAU); c.fill(); }
    for (const q of falls) if (q.k === "meteor" && q.t > 0) { const k = q.t / q.dur; c.globalAlpha = 0.25 + 0.4 * k; c.strokeStyle = "#ffb06a"; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, q.r * (1.25 - 0.25 * k), 9, 0, 0, TAU); c.stroke(); }
    if (m.z_clone && p.hp > 0 && p.st !== "burrow") { c.globalAlpha = 1; drawGhost(c, p.x - p.face * 44, p.y, p.face, p.st === "dodge" && p.dashPose ? p.dashPose : STAND, "#7d68d6", 0.34); }
    if (m.orbit && p.hp > 0) orbits(c, p, false);
    c.restore();
  }
  function mark(c, f, x) { /* 画在敌人身上：冰、火、毒、标记（x 是屏幕上的位置） */
    if (f.st === "dead" || !on()) return;
    const w = f.w / 2 + 7, top = f.y - f.h - 8, bot = f.fly ? f.y + 8 : f.y + 2;
    if (f.fireT > 0) { c.globalAlpha = 0.8; for (let i = 0; i < 3; i++) { c.fillStyle = i === 1 ? "#ffdf9a" : "#ff8f4a"; flame(c, x + (i - 1) * f.w * 0.3, f.y - f.h * (0.25 + 0.2 * (i % 2)), 15 + i * 2, 5, i * 2 + f.x); } }
    if (f.poisT > 0) { c.fillStyle = "#a6e06a"; for (let i = 0; i < f.poisN; i++) { c.globalAlpha = 0.9; c.beginPath(); c.arc(x - (f.poisN - 1) * 3.5 + i * 7, f.y - f.h - 21, 2.4, 0, TAU); c.fill(); } c.globalAlpha = 0.5; const b = (t * 0.9 + f.x * 0.01) % 1; c.beginPath(); c.arc(x + Math.sin(t * 5) * f.w * 0.3, f.y - f.h * b, 2.6 * (1 - b), 0, TAU); c.fill(); }
    if (f.marked && M().mark) { c.globalAlpha = 0.85; c.strokeStyle = "#ff9ad5"; c.lineWidth = 1.6; const y = f.y - f.h * 0.5; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.moveTo(x - 12, y); c.lineTo(x - 5, y); c.moveTo(x + 5, y); c.lineTo(x + 12, y); c.stroke(); }
    if (f.crackT > 0 && f.crackN >= 4 && M().n_crack) { c.globalAlpha = 0.9; c.strokeStyle = "#f2dc8a"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, f.y - f.h * 0.75); c.lineTo(x + 2, f.y - f.h * 0.58); c.lineTo(x - 4, f.y - f.h * 0.44); c.lineTo(x + 7, f.y - f.h * 0.24); c.stroke(); }
    if (f.frozT > 0 && f.iceK === "ice") {
      c.beginPath(); c.moveTo(x - w * 0.7, top); c.lineTo(x + w * 0.45, top - 5); c.lineTo(x + w, top + f.h * 0.3); c.lineTo(x + w * 0.92, bot); c.lineTo(x - w * 0.95, bot); c.lineTo(x - w, top + f.h * 0.38); c.closePath();
      c.globalAlpha = 0.5; c.fillStyle = "#a9dcf7"; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = "#effbff"; c.lineWidth = 1.6; c.stroke();
      c.beginPath(); c.moveTo(x - w * 0.45, top + 8); c.lineTo(x - w * 0.62, top + f.h * 0.45); c.moveTo(x + w * 0.2, top + 6); c.lineTo(x + w * 0.5, top + f.h * 0.35); c.stroke();
    } else if (f.frozT > 0 && f.iceK === "pin") { c.globalAlpha = 1; c.strokeStyle = "#f4ffe6"; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 30, mid(f) - 24); c.lineTo(x + 16, mid(f) + 12); c.stroke(); c.strokeStyle = GLOW; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 30, mid(f) - 24); c.lineTo(x - 41, mid(f) - 25); c.moveTo(x - 30, mid(f) - 24); c.lineTo(x - 33, mid(f) - 35); c.stroke(); }
    else if (f.dizT > 0) { c.globalAlpha = 0.95; c.fillStyle = "#ffe08a"; for (let i = 0; i < 3; i++) { const g = t * 5 + i * TAU / 3; c.beginPath(); c.arc(x + Math.cos(g) * 15, top - 4 + Math.sin(g) * 4, 2.8, 0, TAU); c.fill(); } }
    else if (f.chillT > 0) { c.globalAlpha = 0.4; c.fillStyle = "#a9dcf7"; c.beginPath(); c.ellipse(x, bot, w, 5, 0, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  function shotLook(c, q) {
    const g = Math.atan2(q.dy, q.dx); c.save(); c.translate(q.x, q.y); c.globalAlpha = Math.min(1, q.life * 6);
    if (q.k === "dagger") { c.rotate(g); c.fillStyle = "#fff6dc"; c.beginPath(); c.moveTo(15, 0); c.lineTo(-3, -3.6); c.lineTo(-3, 3.6); c.closePath(); c.fill(); c.fillStyle = "#c9a35a"; c.fillRect(-5, -5, 3, 10); c.fillStyle = "#7a5a34"; c.fillRect(-12, -1.7, 8, 3.4); }
    else if (q.k === "arrow" && char.purse) skinOf(char) === "peddler" ? drawWare(c, warePal(char.colors), Math.abs(Math.round(q.s || 0)) % 3, 0, 0, { s: 0.72, rot: q.age * 9 || 0, an: q.age || 0, spin: 20 }) : drawCoin(c, 0, 0, 8, 0, q.age * 16 || 0);
    else if (q.k === "arrow" && char.joy) drawOrb(c, 0, 0, 8, 0, skinOf(char));
    else if (q.k === "arrow") { c.rotate(g); c.strokeStyle = q.col; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-22, 0); c.lineTo(2, 0); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(8, 0); c.lineTo(-3, -4.4); c.lineTo(-3, 4.4); c.closePath(); c.fill(); }
    else if (q.k === "ball") { c.fillStyle = "rgba(255,227,160,0.4)"; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); c.fillStyle = "#b59cff"; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.strokeStyle = "#fff3cf"; c.lineWidth = 2; c.stroke(); }
    else if (q.k === "moon") { c.fillStyle = "rgba(190,212,255,0.35)"; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.rotate(q.age * 8); c.fillStyle = "#f2f6ff"; moonShape(c, 7.5); c.fill(); }
    else if (q.k === "needle") { c.rotate(g); c.strokeStyle = "#e0705c"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-20, 5 * Math.sin(q.age * 22), -32, 0); c.stroke(); c.strokeStyle = "#f4ead0"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-10, 0); c.lineTo(11, 0); c.stroke(); } /* 普利斯：拖着红线的针 */
    else if (q.k === "chip") { c.rotate(q.age * 14); c.fillStyle = "#c9b48a"; c.beginPath(); c.moveTo(-6, -4); c.lineTo(5, -6); c.lineTo(7, 3); c.lineTo(-3, 6); c.closePath(); c.fill(); c.strokeStyle = "#6b5a44"; c.lineWidth = 1.2; c.stroke(); }
    else if (q.k === "blade") { const s = q.s || 1; c.rotate(g); c.globalAlpha *= 0.85; c.fillStyle = q.col; moonShape(c, 34 * s); c.fill(); c.globalAlpha *= 0.9; c.translate(-3 * s, 0); c.fillStyle = "#ffffff"; moonShape(c, 26 * s); c.fill(); }
    else if (q.k === "fire") { c.scale(Math.sign(q.dx) || 1, 1); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#ffdf9a" : "#ff8f4a"; flame(c, 14 - i * 11, 34, 58 - i * 9, 9, i * 2 + q.age * 9); } }
    else if (q.k === "quake") { c.scale(Math.sign(q.dx) || 1, 1); const h = q.big ? 1.35 : 1; c.fillStyle = q.col; for (let i = 0; i < 4; i++) { const x = 16 - i * 17, y = (40 - i * 8) * h * (0.86 + 0.14 * Math.sin(q.age * 40 + i)); c.globalAlpha = 0.92 - i * 0.2; c.beginPath(); c.moveTo(x - 9, 18); c.lineTo(x + 2, 18 - y); c.lineTo(x + 10, 18); c.closePath(); c.fill(); } }
    c.restore();
  }
  function fxLook(c, q) {
    const k = q.t / q.T, e = 1 - k;
    if (q.k === "boom") { const r = q.r * (0.35 + 0.65 * Math.sqrt(k)); c.globalAlpha = 0.34 * e; c.fillStyle = q.col; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.fill(); c.globalAlpha = e; c.strokeStyle = q.col; c.lineWidth = 5 * e + 1; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); }
    else if (q.k === "bolt") { c.globalAlpha = e; c.lineJoin = "round"; for (const [col, w] of [["#7fb6ff", q.w * 2], ["#f3fbff", q.w * 0.7]]) { c.strokeStyle = col; c.lineWidth = w * (0.5 + 0.5 * e); c.beginPath(); q.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } }
    else if (q.k === "line") { c.globalAlpha = e; c.strokeStyle = q.col; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x1, q.y1); c.stroke(); }
    else if (q.k === "sweep") { c.save(); c.translate(q.x, q.y); c.scale(1, 0.34); c.globalAlpha = e; c.strokeStyle = q.col; c.lineWidth = 16 * e + 2; c.beginPath(); c.arc(0, 0, q.r * (0.7 + 0.3 * k), -2.6 + k * 5, 1.2 + k * 5); c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 5 * e + 1; c.stroke(); c.restore(); }
    else if (q.k === "cut") { c.save(); c.translate(q.x + q.face * 12, q.y); c.scale(q.face, 1); c.globalAlpha = 0.85 * e; c.strokeStyle = q.col; c.lineWidth = 9 * e + 1; c.beginPath(); c.arc(0, 0, q.r, -1.3 + k * 0.5, 0.9 + k * 0.4); c.stroke(); c.restore(); }
    else if (q.k === "shock") { c.globalAlpha = e; c.strokeStyle = q.col; c.lineWidth = 5 * e + 1; c.beginPath(); c.ellipse(q.x, q.y, q.r * Math.sqrt(k), 16 * Math.sqrt(k), 0, 0, TAU); c.stroke(); }
    else if (q.k === "spike") { const h = q.h * Math.min(1, k * 5) * Math.min(1, e * 3); c.globalAlpha = 1; c.fillStyle = q.col; c.beginPath(); c.moveTo(q.x - 20, q.y); c.lineTo(q.x - 7, q.y - h * 0.62); c.lineTo(q.x - 2, q.y - h * 0.4); c.lineTo(q.x + 5, q.y - h); c.lineTo(q.x + 20, q.y); c.closePath(); c.fill(); c.strokeStyle = "#6b5a44"; c.lineWidth = 1.6; c.stroke(); }
    else if (q.k === "thorn") { c.save(); c.translate(q.x, q.y); c.globalAlpha = e; c.strokeStyle = "#b7e08a"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 14; i++) { const g = i * TAU / 14, r0 = q.r * 0.3, r1 = q.r * (0.45 + 0.55 * k); c.moveTo(Math.cos(g) * r0, Math.sin(g) * r0 * 0.8); c.lineTo(Math.cos(g) * r1, Math.sin(g) * r1 * 0.8); } c.stroke(); c.restore(); }
    else if (q.k === "bell") { c.globalAlpha = 0.8 * e; bellShape(c, q.x, q.y, 1 + 0.35 * k); c.fillStyle = "rgba(243,233,204,0.35)"; c.fill(); c.strokeStyle = "#fff6d8"; c.lineWidth = 3; c.stroke(); }
    else if (q.k === "smoke") { for (let i = 0; i < 9; i++) { const g = i * 2.4; c.globalAlpha = 0.34 * Math.min(1, e * 2); c.fillStyle = i % 2 ? "#8d86a6" : "#6d6688"; c.beginPath(); c.arc(q.x + Math.cos(g) * (18 + 40 * k), q.y - 40 + Math.sin(g) * (22 + 20 * k), 22 + 12 * Math.sin(i + k * 3), 0, TAU); c.fill(); } }
    else if (q.k === "ghost") { drawGhost(c, q.x - q.face * 26 * k, q.y, q.face, STAND, "#cdb8ff", 0.5 * e); }
    else if (q.k === "halt") { const r = 40 + 520 * k; c.globalAlpha = 0.5 * e; c.strokeStyle = "#ffe9b0"; c.lineWidth = 6; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.globalAlpha = Math.min(1, e * 2); c.save(); c.translate(q.x, q.y - 84); c.rotate(k * Math.PI); c.fillStyle = "#ffe9b0"; c.beginPath(); c.moveTo(-10, -14); c.lineTo(10, -14); c.lineTo(-10, 14); c.lineTo(10, 14); c.closePath(); c.fill(); c.restore(); }
  }
  const bellShape = (c, x, y, k) => { c.beginPath(); c.moveTo(x - 38 * k, y + 2); c.quadraticCurveTo(x - 32 * k, y - 30 * k, x - 27 * k, y - 66 * k); c.quadraticCurveTo(x, y - 116 * k, x + 27 * k, y - 66 * k); c.quadraticCurveTo(x + 32 * k, y - 30 * k, x + 38 * k, y + 2); c.closePath(); };
  function drawOver(c, cam) {
    if (!on()) return;
    const m = M(), p = P(), up = p.hp > 0; c.save(); c.translate(-cam, 0); c.lineCap = "round";
    if (up && m.bell && t >= next.bell) { c.globalAlpha = 0.34 + 0.1 * Math.sin(t * 3); bellShape(c, p.x, p.y, 1); c.strokeStyle = "#f3e9cc"; c.lineWidth = 1.8; c.stroke(); }
    if (up && m.orbit) orbits(c, p, true);
    if (up && m.moon) for (let i = 0; i < m.moon; i++) { const q = moonAt(p, i); c.save(); c.translate(q.x, q.y); c.globalAlpha = 0.3; c.fillStyle = "#bcd2ff"; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); c.globalAlpha = 1; c.rotate(-0.5); c.fillStyle = "#f4f7ff"; moonShape(c, 9); c.fill(); c.restore(); }
    if (up && m.lamp) { const x = p.x - p.face * 20, y = p.y - 34 + Math.sin(t * 3) * 1.5; c.globalAlpha = 1; c.strokeStyle = "#7a5a34"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x, y - 6); c.stroke(); c.fillStyle = "#ffdf9a"; c.fillRect(x - 5, y - 6, 10, 12); c.strokeStyle = "#8a6a3c"; c.strokeRect(x - 5, y - 6, 10, 12); }
    for (const q of falls) {
      if (q.t < 0) continue; const k = q.t / q.dur;
      if (q.k === "meteor") { const x = q.x - (1 - k) * 190, y = q.y - (1 - k) * 430; for (const [col, al, w, L] of [["#ff8a3c", 0.35, 13, 170], ["#ffb06a", 0.6, 10, 112], ["#ffe9b8", 0.85, 6, 62]]) { c.globalAlpha = al; c.fillStyle = col; c.beginPath(); c.moveTo(x - 0.404 * L, y - 0.915 * L); c.lineTo(x + 0.915 * w, y - 0.404 * w); c.lineTo(x - 0.915 * w, y + 0.404 * w); c.closePath(); c.fill(); } /* 尾焰：三层火舌，越往后越细 */ c.globalAlpha = 1; c.fillStyle = "#ffd9a0"; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.fill(); c.fillStyle = "#a8683a"; c.beginPath(); c.arc(x + 2, y + 2, 8.5, 0, TAU); c.fill(); }
      else if (q.k === "oil") { const x = q.x0 + (q.x - q.x0) * k, y = q.y0 + (q.y - q.y0) * k - Math.sin(k * Math.PI) * 70; c.save(); c.translate(x, y); c.rotate(k * 9); c.globalAlpha = 1; c.fillStyle = "#c9793a"; c.beginPath(); c.ellipse(0, 2, 6, 7, 0, 0, TAU); c.fill(); c.fillStyle = "#f3e2b0"; c.fillRect(-2, -10, 4, 6); c.fillStyle = "#ffb347"; c.beginPath(); c.arc(0, -12, 3.4, 0, TAU); c.fill(); c.restore(); }
      else if (q.k === "rain" && char.purse) { c.globalAlpha = 0.95; for (let i = 0; i < 6; i++) { const X = q.x - q.r + ((i * 37 + q.s) % (q.r * 2)), Y = q.y - 6 - (1 - k) * 260 - (i % 3) * 22; if (skinOf(char) === "peddler") drawWare(c, warePal(char.colors), i % 3, X, Y, { s: 0.62, rot: k * 8 + i, an: k, spin: 20 }); else drawCoin(c, X, Y, 7, 0, k * 14 + i); } } /* 洛因：落下来的是铜钱 */
      else if (q.k === "rain" && char.joy) { c.globalAlpha = 0.95; for (let i = 0; i < 6; i++) drawOrb(c, q.x - q.r + ((i * 37 + q.s) % (q.r * 2)), q.y - 6 - (1 - k) * 260 - (i % 3) * 22, 6.5, i, skinOf(char)); } /* 喜灵：落下来的是光球 */
      else if (q.k === "rain") { c.globalAlpha = 0.95; c.strokeStyle = "#e6f7c8"; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < 7; i++) { const x = q.x - q.r + ((i * 37 + q.s) % (q.r * 2)), y = q.y - (1 - k) * 260 - (i % 3) * 22; c.moveTo(x - 6, y - 34); c.lineTo(x, y); } c.stroke(); }
      else if (q.k === "sword") { const y = q.y - (1 - k) * 260; c.save(); c.translate(q.x, y); c.globalAlpha = Math.min(1, k * 3); c.fillStyle = "#f4f8ff"; c.beginPath(); c.moveTo(0, 16); c.lineTo(-5, -26); c.lineTo(0, -34); c.lineTo(5, -26); c.closePath(); c.fill(); c.strokeStyle = "#8fa8e6"; c.lineWidth = 1.2; c.stroke(); c.fillStyle = "#c9a35a"; c.fillRect(-9, -37, 18, 3.4); c.fillRect(-1.6, -48, 3.2, 12); c.restore(); }
    }
    for (const q of shots) if (!(q.wait > 0)) shotLook(c, q);
    if (twist) { const k = Math.min(1, (twist.until - t) * 2); for (let i = 0; i < 9; i++) { const h = i * 19, w = 14 + i * 8; c.globalAlpha = (0.62 - i * 0.03) * k; c.strokeStyle = i % 2 ? "#e6ffd8" : "#a8d98a"; c.lineWidth = 6 - i * 0.3; c.beginPath(); c.ellipse(twist.x + Math.sin(t * 7 + i * 0.7) * (4 + i), twist.y - 6 - h, w, 6 + i * 0.8, 0, t * 11 + i, t * 11 + i + 4.3); c.stroke(); } }
    for (const q of fx) fxLook(c, q);
    c.restore(); c.globalAlpha = 1;
  }
  /* 图标上的冷却：返回还剩几成（0 = 好了）；用完的一直是 1 */
  function cool(id) {
    if (id === "bell") return clamp((next.bell - t) / 12, 0, 1);
    if (id === "parry") return clamp((next.parry - t) / 4, 0, 1);
    if (id === "smoke") return clamp((next.smoke - t) / 8, 0, 1);
    if (id === "guard") return clamp((P().guardCd || 0) / 5, 0, 1);
    if (id === "potion") return potions > 0 ? 0 : potAt ? clamp((potAt - t) / 240, 0, 1) : 1;
    if (id === "shield") return (P().shield || 0) > 0 || !shAt ? 0 : clamp((shAt - t) / 45, 0, 1);
    if (id === "ready") { const k = (t - nightAt) % 60; return k < 20 ? 0 : (60 - k) / 40; }
    if (id === "life") return P().lifeSpent ? 1 : 0;
    return 0;
  }

  return {
    tick, atk, spd, haste, boost, crit, hit, kill, swing, heavy, ult, arrow, cast, dodge, perfect, hurt, lost, night, picked, pace, mark, drawUnder, drawOver, cool,
    /* 给 game.js / game-heroes.js 用的 */
    zap, boom, wave, shoot, freeze, chill, stun, near, after, burn, floorAt, who,
    halted: () => on() && t < until.halt,
    storm: (x, y, dir) => { twist = { x, y, dir, until: t + 5, next: t }; }
  };
}
