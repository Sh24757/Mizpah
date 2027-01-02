/* 闯关（不死长夜，game.js）里后来加的角色的机制：岩心、潮琳、藤希、尘洛、凯里、高尔德、普利斯、喜灵、岩谷、梅墨、霍纳、洛因。
   费尔（靠山是真的怪）在最后面的 leanKit。
   竞技场（fighter.js）那套是打人的，这里是打怪的版本：数值尽量照竞技场，打怪用不上的地方做了简化。
   game.js 在固定的几个地方问这里（heroKit 返回的对象，没有的方法就跳过）：
   mv / start / next 招式；attack / heavy / heavyUp / skill / release / dodge 按键；tick / state 每帧；
   hurt / armored / fatal 挨打；melee / dealt 打中；swing 挥出去的那一刻；kill 打倒一个；dmg / spd 倍率；rig / rigSt 画人；drawUnder / drawOver / hud 画别的。
   天赋（talents.js）：A.m() 是拿了哪些，A.B() 是 boons.js 那一套（zap 法术伤害、boom 炸一圈、stun 打晕、shoot 飞出去的东西……），A.cd(秒) 是算上「疾咏」的冷却；
   一个都没拿时 A.m() 里的开关全是空的、A.cd 原样返回，和没有天赋一模一样。ready：收割把冷却清掉。
   注意：新代码里的说明一律用这种块注释，不要在一行中间写双斜杠注释（以前出过把代码写进注释的坑）。 */
import { ramKnock } from "./newyear-gaoerde-fx.js?v=1798912574"; /* 高尔德的「守岁」 */
import { guardMv, drawWall } from "./gaoerde.js?v=1798912574";
import { drawMinions, KING_DEF } from "./kairi.js?v=1798912574";
import { mendOf } from "./pulis.js?v=1798912574";
import { wrathOf, wrathMv, wrathAura } from "./yangu.js?v=1798912574";
import { skinOf } from "./skins.js?v=1798912574";
import { sackAway, sackHop, sackStep } from "./winter-fx.js?v=1798912574";
import { candyPose } from "./winter-candy-fx.js?v=1798912574"; /* 喜灵的「糖霜」 */
import { lambPose, lambMend } from "./winter-lamb-fx.js?v=1798912574"; /* 普利斯的「暖绒」 */
import { deerPose, deerTrail } from "./winter-deer-fx.js?v=1798912574"; /* 藤希的「鹿铃」 */
import { joyOf, dir8, HOLD_T, RAGS, WRAP_KEEP, WRAP_IN, drawCane, caneHead, drawWrap, drawBlink, drawBurst, drawLaugh, drawAimSpot, drawPops, popTick } from "./xiling.js?v=1798912574";
import { scribeOf, scribeMv, drawScribe } from "./meimo.js?v=1798912574"; /* 梅墨 */
import { notchOf, notchMv, drawGround, drawPlanted, drawStand, drawCuts, flagAt } from "./huona.js?v=1798912574"; /* 霍纳 */
import { lanceOf, lanceTable, atTip, growK, drawCity, drawReach } from "./beike.js?v=1798912574"; /* 贝克 */
import { purseOf, purseMv, drawFlying, drawLying, drawOwe, drawClass, drawChalk, drawPurse } from "./luoyin.js?v=1798912574"; /* 洛因 */
import { laid, homing, tab, chalks, drawers, warePal, kindOf } from "./peddler-luoyin-fx.js?v=1798912574"; /* 他的皮肤「货郎」 */
import { leanMv, PAL_DEF, LEAN_DEF, GOLD, INK, drawBeam, drawTrust, drawStab, drawBrave, lampAt } from "./feier.js?v=1798912574"; /* 费尔 */
import { palLamp, drawCord, drawShine, drawPierce, drawRush, sheepAt, emberPal } from "./yuanxiao-feier-fx.js?v=1798912574"; /* 他的皮肤「元宵」 */
import { infoOf } from "./foes.js?v=1798912574";
import { dashPose, segOf } from "./moves.js?v=1798912574";
import { KEEP } from "./cloud.js?v=1798912574";
import { sfx } from "./sfx.js?v=1798912574";
import { koiAim } from "./koi-chaolin-fx.js?v=1798912574"; /* 潮琳的「锦鲤」：瞄准的那条线 */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

export function heroKit(char, A) {
  if (char.stone) return stoneKit(char, A);
  if (char.tide) return tideKit(char, A);
  if (char.wind) return windKit(char, A);
  if (char.analyze) return analyzeKit(char, A);
  if (char.king) return kingKit(char, A);
  if (char.guard) return guardKit(char, A);
  if (char.mend) return mendKit(char, A);
  if (char.lean) return leanKit(char, A);
  if (char.purse) return purseKit(char, A);
  if (char.joy) return joyKit(char, A);
  if (char.wrath) return wrathKit(char, A);
  if (char.scribe) return scribeKit(char, A);
  if (char.notch) return notchKit(char, A);
  if (char.lance) return lanceKit(char, A);
  return null;
}

/* 共用：打一下怪，能量自己算（en = 这一下给多少大招能量，0 = 不给）。返回有没有真的掉血 */
function hitter(A) {
  return (f, dmg, o = {}) => {
    const P = A.P(), S = A.S();
    if (!f || f.st === "dead" || f.under) return false;
    const e = P.enDone, hp = f.hp; P.enDone = true;
    A.hitFoe(f, o.fixed !== false ? Math.max(1, Math.round(dmg)) : dmg, o.kb || 0, o.up || 0, o.dir || P.face, o.heavy === 2 ? 2 : !!o.heavy, o.cc === false, !!o.noRec, o.fixed !== false, true); /* 最后一个 true：天赋照样算（不然潮琳、凯里的手下、追云吃不到） */
    P.enDone = e;
    const ok = f.hp < hp;
    if (ok && o.en) A.gainEn(o.en * S.mods.energy);
    return ok;
  };
}
const atkUp = (A) => A.S().mods.atk * A.B().atk(); /* 写死的伤害（追云、水线）也要跟着天赋涨 */
const alive = (S) => S.foes.filter((f) => f.st !== "dead" && !f.under);
const box = (f) => ({ x0: f.x - f.w / 2, x1: f.x + f.w / 2, y0: f.y - f.h, y1: f.y });
const stunFoe = (f, t) => { if (f.type === "boss" || f.kind === "weiyuan" || f.type === "feast" || f.st === "dead") return; f.st = "hurt"; f.stun = Math.max(f.stun || 0, t); f.plan = null; };
const freeSt = (P) => P.st === "idle" || P.st === "run" || P.st === "jump";
function bar(ctx, x, y, w, k, col, label) {
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(k, 0, 1), 5);
  if (label) { ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = col; ctx.fillText(label, x + w + 6, y + 6); }
}
/* 脚下站得住的高度：x 处、y 以下最近的平台顶，没有就是地面 */
function surfaceAt(A, x, y) {
  const S = A.S(), G = A.GROUND(); let top = G;
  for (const pl of S.plats || []) { const t = G - pl.h; if (x >= pl.x && x <= pl.x + pl.w && t >= y - 24 && t < top) top = t; }
  return top;
}

/* ---------------- 岩心：重击 = 强化下一下普攻；大招 恒定；被动 不动如岩 ---------------- */
function stoneKit(char, A) {
  const K = char.stone; let b = 0, idle = 0, empT = 0, empCd = 0, constT = 0, tip = 0, empOn = false, empHit = false;
  const add = (v) => { b = Math.min(100, b + v); idle = 3; };
  const hit = hitter(A), cut = () => (A.m().y_mount ? 0.4 : 0.2); /* 天赋·如山：最多减四成 */
  function quake() { /* 天赋·山崩：恒定结束，地上的敌人全被震倒 */
    const P = A.P(), S = A.S(), B = A.B(); S.shake = Math.max(S.shake, 16); sfx.rumble(0.6); sfx.crack(); B.wave(P.x, P.y, 640);
    for (const f of alive(S)) if (!f.fly && Math.abs(f.x - P.x) < 760) { A.burst(f.x, f.y, "#d8c79a", 10, 220); hit(f, A.ATK() * 3, { kb: 40, up: 230, dir: Math.sign(f.x - P.x) || 1, heavy: true }); B.stun(f, 1); }
  }
  return {
    ready() { empCd = 0; },
    pow: () => empOn, rig: () => ({ pow: empOn }), lava: () => ({ bar: b / 100, emp: empT, on: empOn && A.P().st === "attack", con: constT }), /* lava：皮肤「熔岩」要看的 */ /* 这一刀是强化过的：石头崩得更大（strikes.js） */
    heavy(down) {
      const P = A.P();
      if (!down || constT > 0) return true;
      if (empCd > 0) { if (tip <= 0) { tip = 0.6; A.text(P.x, P.y - 118, `强化 ${empCd.toFixed(1)}`, "#d8c79a"); } return true; }
      if (empT > 0) return true;
      if (!(freeSt(P) || P.st === "attack")) return true;
      empCd = A.cd(K.empCd); empT = K.emp; A.text(P.x, P.y - 120, "强化", char.colors.glow); if (!P._lava) A.burst(P.x, P.y - 45, char.colors.glow, 10, 160);
      return true;
    },
    start(name, M) {
      if (name === "heavy") return M;
      empOn = empT > 0; empHit = false;
      if (empOn) { empT = 0; return { ...M, dmg: M.dmg * K.empDmg, cc: false, t: M.a1 + A.cd(A.m().y_fast ? 0.4 : K.empRec) }; } /* 天赋·收放自如；「疾咏」对他是冷却、后摇都缩短 */
      return M; /* 普攻后摇和竞技场一样，看 moves.js 的 TANK_REC */
    },
    melee() {
      const P = A.P();
      if (empOn && !empHit && !(constT > 0)) { empHit = true; P.en = Math.max(P.en, 100); A.text(P.x, P.y - 140, "大招刷新", "#e8d8a8", true); }
    },
    dealt(f, dmg) { if (dmg > 0) add(K.deal); },
    noEn: () => constT > 0,
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || constT > 0 || ["hurt", "skill", "aim", "dodge"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; constT = K.ult; P.vx = 0; S.flash = 0.15; S.shake = 6; sfx.skill(char.id); A.B().ult();
      if (P.st === "attack") { P.st = "idle"; P.move = null; }
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true); if (!P._lava) A.burst(P.x, P.y - 40, char.colors.glow, 24, 240, 0);
      return true;
    },
    locked: () => constT > 0,
    tick(dt) {
      const P = A.P();
      empT = Math.max(0, empT - dt); empCd = Math.max(0, empCd - dt); tip -= dt;
      if (constT > 0) {
        constT -= dt; b = 100; idle = 3; P.vx = 0; if (A.m().y_heart && P.hp > 0) P.hp = Math.min(P.max, P.hp + P.max * 0.1 * dt); /* 天赋·恒定之心 */
        if (constT <= 0) { constT = 0; const sh = Math.round(P.max * K.shield); A.addLayer(P, sh, 5); A.text(P.x, P.y - 125, "护盾 +" + sh, "#e9f2ff", true); if (A.m().y_quake) quake(); }
      }
      idle -= dt; if (idle <= 0 && b > 0) b = Math.max(0, b - 12 * dt);
    },
    hurt(dmg, fromX, src) {
      const P = A.P();
      add(K.take);
      if (constT > 0) {
        if (tip <= 0) { tip = 0.4; A.text(P.x, P.y - 118, A.m().y_heart ? "弹回去" : "不可选中", "#d8c79a"); }
        if (A.m().y_heart) { const f = A.B().who(fromX, src); if (f && !(P.anim - f.backAt < 0.4)) { f.backAt = P.anim; A.B().zap(f, Math.max(dmg, A.ATK()), { col: "#e8d8a8", kb: 150, dir: Math.sign(f.x - P.x) || 1 }); } } /* 天赋·恒定之心：打来的弹回去，同一个敌人 0.4 秒算一次 */
        return null;
      }
      return Math.max(1, Math.round(dmg * (1 - cut() * b / 100)));
    },
    drawOver(ctx, cam) {
      const P = A.P(), x = P.x - cam;
      if (constT > 0) {
        if (!P._lava) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(P.anim * 8); ctx.fillStyle = "#d8c79a"; ctx.strokeStyle = "#fff3cf"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, P.y - 46, 36, 58, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 0.8; ctx.stroke(); ctx.restore(); } /* 「熔岩」有自己的石壳 */
        ctx.fillStyle = "#e8d8a8"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(`恒定 ${constT.toFixed(1)}`, x, P.y - 116);
      }
      if (empT > 0 && !P._lava) {
        ctx.save(); ctx.strokeStyle = `rgba(232,216,168,${0.55 + 0.3 * Math.sin(P.anim * 12)})`; ctx.lineWidth = 3; ctx.shadowColor = "#e8d8a8"; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.ellipse(x, P.y + 2, 30, 8, 0, 0, 7); ctx.stroke(); ctx.restore();
      }
    },
    hud(ctx, x, y) { bar(ctx, x, y, 110, b / 100, "#c9a96a", `不动如岩 减伤 ${Math.round(cut() * b)}%${empT > 0 ? " · 强化 " + empT.toFixed(1) : empCd > 0 ? " · 强化冷却 " + empCd.toFixed(1) : ""}`); }
  };
}

/* ---------------- 潮琳：点攻 = 水弹；重击 = 水潭（最多两个，踩进去传到另一个）；大招 开渠；被动 归潮 ---------------- */
function tideKit(char, A) {
  const T = { basicCd: 0.5, /* 普攻多久能放一发，和竞技场一样 */ heavyCd: 1.5, warpCd: 2, rewind: 3, ultDash: 1.5, line: 20, poolRange: 420, radius: 60, life: 8, reviveHp: 0.2, ultRange: 275 };
  const hit = hitter(A);
  let pools = [], shots = [], cursor = null, castCd = 0, warpCd = 0, readyAt = 0, hurtLog = [], line = null, flow = null, ultPool = null, gate = 0, used = 0, shift = 0, tap = 0, alt = false, deepT = 0, drag = [];
  const en = char.energy;
  const lives = () => (A.m().t_life ? 2 : 1) - used; /* 归潮还能用几次（天赋·归潮：两次） */
  const blast = () => (A.m().t_tide ? 1.3 : 1); /* 天赋·急潮：炸开的范围大三成 */
  const splash = (...a) => { if (!A.P()._koi) A.burst(...a); }, wave = (q) => { if (!A.P()._koi) A.S().parts.push(q); }; /* 穿「锦鲤」时水花自己画（koi-chaolin-fx.js） */
  const nearest = (list, P) => list.filter((p) => p.life > 0).reduce((best, p) => (!best || Math.hypot(p.x - P.x, p.y - P.y) < Math.hypot(best.x - P.x, best.y - P.y) ? p : best), null);
  function rewind() {
    const P = A.P();
    hurtLog = hurtLog.filter((h) => P.anim - h.at <= T.rewind);
    if (!hurtLog.length || P.hp >= P.max) return;
    const best = hurtLog.reduce((a, b) => (b.dmg > a.dmg ? b : a)); hurtLog.splice(hurtLog.indexOf(best), 1);
    const heal = Math.min(best.dmg, P.max - P.hp); P.hp += heal; A.text(P.x, P.y - 128, "回溯 +" + Math.round(heal), "#9ff0d8", true);
  }
  function moveTo(pool) {
    const P = A.P();
    splash(P.x, P.y - 14, char.colors.glow, 12, 140);
    Object.assign(P, { x: pool.x, y: pool.y, vx: 0, vy: 0, ground: true, st: "idle", t: 0, move: null, M: null, jumps: 0, airDash: false, airLeap: false, lungeT: 0, queued: false, buf: null });
    shift = 0.36; gate = 1; cursor = null;
    splash(P.x, P.y - 14, char.colors.glow, 18, 195);
  }
  function strike(from, to) {
    const S = A.S(); line = { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, life: 0.32 };
    const dx = to.x - from.x, dy = to.y - from.y, L2 = dx * dx + dy * dy; if (!L2) return;
    for (const f of alive(S)) {
      const cx = f.x - from.x, cy = f.y - f.h / 2 - from.y + 19, along = (cx * dx + cy * dy) / L2;
      if (along < 0 || along > 1) continue;
      const px = from.x + dx * along, py = from.y - 19 + dy * along;
      if (Math.abs(f.x - px) > f.w / 2 + 27 || py < f.y - f.h - 10 || py > f.y + 10) continue;
      hit(f, T.line * (A.m().t_line ? 3 : 1) * atkUp(A), { dir: Math.sign(dx) || 1, cc: false, en: en.line }); /* 天赋·引潮：3 倍 */
    }
  }
  function cast(pt) {
    const P = A.P();
    if (castCd > 0) { A.text(P.x, P.y - 118, `水潭冷却 ${castCd.toFixed(1)}`, "#b4f9e6"); return; }
    const x = clamp(clamp(pt.x, P.x - T.poolRange, P.x + T.poolRange), 30, A.WORLD() - 30), y = surfaceAt(A, x, pt.y);
    castCd = A.cd(T.heavyCd * (A.m().t_tide ? 0.5 : 1)); if (A.m().refund && Math.random() < 0.3) { castCd = 0; A.text(P.x, P.y - 118, "余波", "#b4f9e6"); } const dir = Math.sign(x - P.x) || P.face; P.face = dir;
    const dur = clamp(Math.hypot(x - P.x, y - P.y + 42) / 1400, 0.15, 0.57);
    shots.push({ heavy: true, ox: P.x + dir * 15, oy: P.y - 42, x, y, t: 0, dur, dir, dmg: Math.round(A.ATK() * 1.9) });
    sfx.shoot(char.id, "wave");
  }
  function defaultPoint() {
    const P = A.P(), f = A.nearFoe(T.poolRange + 80);
    if (f) return { x: f.x, y: f.fly ? A.GROUND() : f.y };
    return { x: P.x + P.face * 240, y: P.ground ? P.y : A.GROUND() };
  }
  const shotPt = (s, t) => { const k = clamp(t / s.dur, 0, 1); return { x: s.ox + (s.x - s.ox) * k, y: s.oy + (s.y - s.oy) * k - Math.sin(k * Math.PI) * (s.heavy ? 50 : 0) }; };
  const K = {
    ready() { castCd = 0; },
    attack() {
      const P = A.P(), S = A.S();
      if (P.anim < readyAt) { tap = P.anim + 0.3; return true; } /* 点早了先记着，到点自动放 */
      if (S.over || !A.canAct()) return true;
      if (P.st === "attack") return true;
      const f = A.nearFoe(900), dir = f ? Math.sign(f.x - P.x) || P.face : P.face;
      const x = f ? clamp(f.x, P.x - 520, P.x + 520) : P.x + dir * 240, y = f ? f.y - f.h / 2 : P.y - 42;
      const gap = (A.m().t_fast ? 0.35 : T.basicCd) * A.B().haste("l1"); /* 天赋·疾流、潮汐之力：放得更快 */
      readyAt = P.anim + gap; tap = 0; alt = !alt; P.face = dir;
      const X = A.B().cast() || {}, dmg = Math.round(A.ATK() * A.mv("l1").dmg * 2); /* X：天赋给这一发加的（更重、炸开、穿过去） */
      const one = (x, y, k, o) => { const d = Math.hypot(x - P.x, y - P.y + 42) || 1, far = o.pierce ? 1 + 320 / d : 1; shots.push({ heavy: false, ox: P.x + dir * 15, oy: P.y - 42, x: P.x + (x - P.x) * far, y: P.y - 42 + (y - P.y + 42) * far, t: 0, dur: clamp(d / 1400, 0.12, 0.5) * far, dir: Math.sign(x - P.x) || dir, dmg: Math.round(dmg * k), ...o }); };
      one(x, y, X.k || 1, { pierce: X.pierce || 0, boom: X.boom || 0, big: (X.k || 1) > 1 });
      if (A.m().twin) { const g = A.B().near(P.x, P.y - 42, 700, new Set([f])); one(g ? g.x : x, g ? g.y - g.h / 2 : y - 34, 0.5, {}); } /* 天赋·双生弹 */
      P.act = (P.act || 0) + 1; P.st = "attack"; P.move = alt ? "l1" : "l2"; /* 两个抬手的动作换着来 */ P.t = 0; P.queued = false; P.hitSet = new Set(); P.slashed = true; P.lsDone = true; P.enDone = true;
      P.M = { t: 0.26 * gap / T.basicCd, a0: 9, a1: 9.1, rx: 0, ry: 0, dmg: 0, kb: 0, up: 0, step: 0, cc: false };
      sfx.shoot(char.id, "arrow"); A.B().swing();
      return true;
    },
    heavy(down) {
      const P = A.P();
      if (!down || A.S().over || !(A.canAct() || P.st === "attack")) return true;
      cast(cursor || defaultPoint()); cursor = null;
      return true;
    },
    aim(d) {
      const P = A.P();
      if (!d) { cursor = null; return; }
      if (!cursor) cursor = defaultPoint();
      cursor.x = clamp(cursor.x + d[0], Math.max(30, P.x - T.poolRange), Math.min(A.WORLD() - 30, P.x + T.poolRange));
      cursor.y = clamp(cursor.y + d[1], 100, A.GROUND());
    },
    newMap() { pools = []; shots = []; cursor = null; line = null; flow = null; ultPool = null; }, /* 进下一夜，地图换了：上一张图上的水潭、水弹清掉 */
    castAim() { if (!cursor) return; const P = A.P(); if (!A.S().over && (A.canAct() || P.st === "attack")) cast(cursor); cursor = null; },
    release(dx) {
      const P = A.P(), S = A.S();
      const dir = Math.sign(dx) || P.face; P.face = dir; P.en -= 100; P.ultAt = P.anim; P.st = "idle"; P.t = 0;
      S.flash = 0.2; S.shake = 6; sfx.skill(char.id); A.B().ult(); A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true);
      if (flow && !flow.pooled) placeUlt();
      flow = { x: P.x, y: P.y, dir, t: 0, pooled: false };
      for (const f of alive(S)) {
        const along = (f.x - P.x) * dir;
        if (along < -10 || along > T.ultRange + f.w / 2 || f.y < P.y - 85 || f.y - f.h > P.y + 20) continue;
        const pull = A.m().t_drag && f.type !== "boss" && f.kind !== "weiyuan" && f.type !== "feast"; /* 天赋·卷入：不是推开，是卷到终点 */
        hit(f, Math.round(A.ATK() * 1.5 * 2), { kb: pull ? 0 : 410, up: 45, dir, heavy: true, en: 0 });
        if (A.m().t_drag) { A.B().stun(f, 1); if (pull) drag.push({ f, to: clamp(P.x + dir * (T.ultRange + rand(-26, 26)), 30, A.WORLD() - 30), t: 0.5 }); }
      }
      S.shots = S.shots.filter((s) => !((s.x - P.x) * dir > -10 && (s.x - P.x) * dir < T.ultRange && Math.abs(s.y - P.y + 40) < 80));
      return true;
    },
    dodge() {
      const P = A.P(), u = ultPool;
      if (!u || P.anim > u.until || !pools.includes(u.pool) || u.pool.life <= 0) { ultPool = null; return false; }
      if (["hurt", "skill", "aim"].includes(P.st) || A.S().over) return false;
      ultPool = null; const from = { x: P.x, y: P.y };
      moveTo(u.pool); warpCd = T.warpCd; rewind(); strike(from, u.pool);
      A.text(P.x, P.y - 112, "穿潮", char.colors.glow, true);
      return true;
    },
    tick(dt) {
      const P = A.P(), S = A.S();
      castCd = Math.max(0, castCd - dt); warpCd = Math.max(0, warpCd - dt); shift = Math.max(0, shift - dt);
      if (tap && (P.anim > tap || cursor || P.st === "hurt" || P.hp <= 0)) tap = 0;
      if (tap && P.anim >= readyAt && P.st !== "attack" && A.canAct()) K.attack();
      if (line && (line.life -= dt) <= 0) line = null;
      if (drag.length) drag = drag.filter((q) => { const d = q.to - q.f.x; if (q.f.st === "dead" || Math.abs(d) < 6 || (q.t -= dt) <= 0) return false; q.f.vx = 0; q.f.x += Math.sign(d) * Math.min(Math.abs(d), 1000 * dt); return true; });
      if (A.m().t_deep && pools.length) { /* 天赋·深潭：踩在水潭里的变慢、掉血 */
        deepT += dt; const beat = deepT >= 0.5; if (beat) deepT -= 0.5;
        for (const f of alive(S)) if (!f.fly && !f.sleep && pools.some((q) => Math.abs(f.x - q.x) < T.radius + f.w / 2 && Math.abs(f.y - q.y) < 40)) { A.B().chill(f, 0.2); if (beat) A.B().zap(f, A.ATK() * 0.45, { dot: true, col: "#7fe5cf" }); }
      }
      pools = pools.filter((p) => (p.life -= dt) > 0);
      if (flow) { flow.t += dt; if (!flow.pooled && flow.t >= 0.24) placeUlt(); if (flow.t >= 0.42) flow = null; }
      /* 踩进水潭：传到另一个，沿连线打一下，回溯回血；传完要先走出水潭才能再传 */
      const stand = P.ground && P.hp > 0 ? nearest(pools.filter((p) => Math.abs(p.x - P.x) <= T.radius && Math.abs(p.y - P.y) <= 16), P) : null;
      if (P.ground && !stand) gate = 0;
      if (stand && !gate && !S.over && !["hurt", "skill", "aim", "dodge"].includes(P.st)) {
        if (warpCd > 0) gate = 1;
        else { const exit = nearest(pools.filter((p) => p !== stand), P); if (exit) { moveTo(exit); warpCd = T.warpCd; rewind(); strike(stand, exit); } }
      }
      shots = shots.filter((s) => {
        const prev = shotPt(s, s.t); s.t += dt; const cur = shotPt(s, s.t);
        if (!s.heavy) {
          if (A.props && A.props(Math.min(prev.x, cur.x) - 8, Math.max(prev.x, cur.x) + 8, Math.min(prev.y, cur.y) - 8, Math.max(prev.y, cur.y) + 8, s.seen || (s.seen = new Set()))) { A.burst(cur.x, cur.y, "#7fe5cf", 6, 110); return false; } /* 水弹打到水晶、箱子、隐藏门 */
          const f = alive(S).find((g) => { if (s.done && s.done.has(g)) return false; const b = box(g); return Math.max(prev.x, cur.x) >= b.x0 - 8 && Math.min(prev.x, cur.x) <= b.x1 + 8 && Math.max(prev.y, cur.y) >= b.y0 - 7 && Math.min(prev.y, cur.y) <= b.y1 + 7; });
          if (f) {
            hit(f, s.dmg, { dir: s.dir, cc: false, en: en.hit }); A.burst(cur.x, cur.y, "#7fe5cf", 8, 140);
            if (s.boom) A.B().boom(cur.x, cur.y, s.boom, s.dmg * 0.5, { col: "#7fe5cf", kb: 120, skip: f }); /* 天赋·巨浪弹 */
            if (!(s.pierce > 0)) return false; s.pierce--; (s.done || (s.done = new Set())).add(f); /* 天赋·第四斩：穿过去 */
          }
          if (s.t >= s.dur) { A.burst(cur.x, cur.y, "#7fe5cf", 5, 90); return false; }
          return true;
        }
        if (s.t < s.dur) return true;
        pools.push({ x: s.x, y: s.y, life: T.life }); if (pools.length > 2) pools.shift();
        wave({ ring: true, x: s.x, y: s.y, vx: 0, vy: 0, g: 0, life: 0.35, col: "#98f7e7" }); splash(s.x, s.y - 13, char.colors.glow, 22, 230);
        for (const f of alive(S)) if (Math.abs(f.x - s.x) <= 86 * blast() + f.w / 2 && Math.abs(f.y - s.y) <= 96 * blast()) hit(f, s.dmg, { dir: s.dir, cc: false, heavy: 2, en: en.heavy }); /* heavy 写 2：重击键打出来的，数字是黄的 */
        A.B().heavy({ x: s.x, y: s.y, dir: s.dir, force: true });
        if (A.props) A.props(s.x - 86, s.x + 86, s.y - 96, s.y + 20, null); /* 大水弹落地炸开：附近的道具也算打到 */
        return false;
      });
    },
    hurt(dmg) { const P = A.P(); hurtLog.push({ at: P.anim, dmg }); return dmg; },
    fatal() {
      const P = A.P();
      if (lives() <= 0) return false;
      const pool = nearest(pools, P); if (!pool) return false;
      used++; moveTo(pool); P.hp = Math.max(1, Math.round(P.max * (A.m().t_life ? 0.5 : T.reviveHp))); P.inv = 1.2;
      A.S().slow = 0.4; A.text(P.x, P.y - 130, char.passive.name, char.colors.glow, true);
      return true;
    },
    rig() { return { tideShift: shift }; },
    koi: () => ({ pools, shots: shots.map((s) => { const p = shotPt(s, s.t), n = shotPt(s, s.t + 0.012); return { x: p.x, y: p.y, a: n.x === p.x && n.y === p.y ? (s.dir > 0 ? 0 : Math.PI) : Math.atan2(n.y - p.y, n.x - p.x), heavy: s.heavy, big: s.big ? 1.75 : 1, t: s.t, tx: s.x }; }), flow, shift, line, cd: warpCd, lives: lives(), dim: !!cursor, aim: !!cursor, near: alive(A.S()).reduce((m, f) => Math.min(m, Math.abs(f.x - A.P().x)), 9999), deep: !!A.m().t_deep }), /* 皮肤「锦鲤」要知道的 */
    drawUnder(ctx, cam) {
      if (A.P()._koi) return; /* 「锦鲤」是荷花池，在怪后面画（game.js 叫 koiPools） */
      ctx.save(); ctx.translate(-cam, 0);
      pools.forEach((p, i) => {
        ctx.globalAlpha = Math.min(0.88, p.life) * (cursor && i === 0 && pools.length > 1 ? 0.35 : 1); /* 已经有两个还在瞄准：最早那个变淡，新的落地就换掉它 */ ctx.fillStyle = "#2e9e9d"; ctx.strokeStyle = "#b4f9e6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 1, T.radius, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
        if (A.m().t_deep) { const k = (A.P().anim * 0.7 + i * 0.4) % 1; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(p.x, p.y - 1, T.radius * (1 - k), 10 * (1 - k), 0, 0, 7); ctx.stroke(); } /* 深潭：水往里卷 */
        ctx.fillStyle = "#defdf6"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(i + 1), p.x, p.y - 5);
      });
      ctx.restore();
    },
    drawOver(ctx, cam) {
      const P = A.P();
      ctx.save(); ctx.translate(-cam, 0);
      if (P._koi) { if (cursor) { const x = clamp(cursor.x, P.x - T.poolRange, P.x + T.poolRange), y = surfaceAt(A, x, cursor.y), from = pools[0] || { x: P.x, y: P.y }; koiAim(ctx, char.colors, { x: from.x, y: from.y - 19 }, { x, y: y - 1 }, T.radius, 10, P.anim); } ctx.restore(); return; }
      for (const s of shots) {
        const { x, y } = shotPt(s, s.t);
        ctx.globalAlpha = 0.85; ctx.fillStyle = "#3cd4c6"; ctx.shadowColor = "#44e5d6"; ctx.shadowBlur = 14;
        const z = s.big ? 1.75 : 1; ctx.beginPath(); ctx.ellipse(x, y, (s.heavy ? 18 : 11) * z, (s.heavy ? 10 : 6) * z, 0.4 * s.dir, 0, 7); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = "#d6fff4"; ctx.beginPath(); ctx.ellipse(x, y, (s.heavy ? 10 : 6) * z, (s.heavy ? 5 : 3) * z, 0.4 * s.dir, 0, 7); ctx.fill();
      }
      if (line) {
        ctx.globalAlpha = clamp(line.life / 0.32, 0, 1); ctx.beginPath(); ctx.moveTo(line.from.x, line.from.y - 19); ctx.lineTo(line.to.x, line.to.y - 19);
        ctx.strokeStyle = "#5de9ed"; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = "#e4fffe"; ctx.lineWidth = 3; ctx.stroke();
      }
      if (flow) {
        ctx.save(); ctx.globalAlpha = clamp(1 - flow.t / 0.42, 0, 1); const front = Math.min(T.ultRange, 55 + 900 * flow.t);
        ctx.translate(flow.x, flow.y - 5); ctx.scale(flow.dir, 1);
        ctx.fillStyle = "#67e7d5"; ctx.beginPath(); ctx.moveTo(Math.max(0, front - 126), 0); ctx.bezierCurveTo(front - 69, 0, front - 50, -70, front, -30); ctx.lineTo(front, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#d6fff6"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(front * 0.5, -17, front, 0); ctx.stroke();
        ctx.restore();
      }
      if (cursor) { /* 选水潭落点：从最早的水潭（没有就从自己）连一条虚线到落点 */
        const x = clamp(cursor.x, P.x - T.poolRange, P.x + T.poolRange), y = surfaceAt(A, x, cursor.y), from = pools[0] || { x: P.x, y: P.y };
        ctx.globalAlpha = 0.9; ctx.setLineDash([8, 7]); ctx.strokeStyle = "#b4f9e6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(from.x, from.y - 19); ctx.lineTo(x, y - 19); ctx.stroke();
        ctx.setLineDash([6, 5]); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(x, y - 1, T.radius, 10, 0, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); /* 落点用虚线圈：以前是实线，和真的水潭太像，看着像第三个（2026-12-25） */
      }
      ctx.restore();
    },
    hud(ctx, x, y) {
      const n = Math.floor(A.P().en / 100);
      ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#7fe5cf";
      ctx.fillText(`水潭 ${pools.length}/2${castCd > 0 ? " · 冷却 " + castCd.toFixed(1) : ""} · 开渠 ×${n}${lives() > 0 ? " · 归潮 " + (lives() > 1 ? "×" + lives() : "✓") : ""}`, x, y + 6);
    }
  };
  return K;
  function placeUlt() {
    flow.pooled = true;
    const x = clamp(flow.x + flow.dir * T.ultRange, 30, A.WORLD() - 30), y = surfaceAt(A, x, flow.y);
    const pool = { x, y, life: T.life }; pools.push(pool); if (pools.length > 2) pools.shift();
    ultPool = { pool, until: A.P().anim + T.ultDash };
    wave({ ring: true, x, y, vx: 0, vy: 0, g: 0, life: 0.35, col: "#98f7e7" }); splash(x, y - 13, char.colors.glow, 18, 200);
  }
}

/* ---------------- 藤希：风势；第三下穿到背后；重击 追云；大招 乘风 ---------------- */
function windKit(char, A) {
  const W = char.wind, hit = hitter(A);
  let wind = 0, hold = 0, cd = 0, ride = 0, trail = [], trailT = 0, cutT = 0, ch = null, lastX = 0;
  return {
    ready() { cd = 0; },
    dmg: () => 1 + W.dmg * wind / 100,
    spd: () => 1 + W.spd * wind / 100,
    start(name, M) {
      const P = A.P(), dir = P.face; P.passed = false;
      if (name === "l3" && wind >= W.pass && A.m().v_blade) A.B().after(M.a0, () => { if (P.move !== "l3") return; A.B().shoot({ k: "blade", x: P.x + dir * 34, y: P.y - 48, dx: dir, dy: 0, v: 720, dmg: A.ATK() * 1.25, r: 34, life: 0.75, pierce: 99, kb: 70, col: char.colors.glow, s: 1.15 }); sfx.shoot(char.id, "wave"); }); /* 天赋·风刃 */
      return M;
    },
    melee(f) {
      const P = A.P(); hold = W.hold;
      if (P.move === "l3" && wind >= W.pass && !P.passed && f.type !== "boss" && f.kind !== "weiyuan") { /* 风势过半：第三下穿到对面背后 */
        P.passed = true; const to = clamp(f.x + P.face * (f.w / 2 + 34), 30, A.WORLD() - 30);
        A.burst(P.x, P.y - 40, char.colors.glow, 10, 180); P.x = to; P.face = -P.face; A.burst(P.x, P.y - 40, char.colors.glow, 12, 200);
      }
    },
    dealt(f, dmg) { if (dmg > 0) hold = W.hold; },
    heavy(down) {
      const P = A.P(), S = A.S();
      if (!down || S.over || P.st === "chase") return true;
      if (!(freeSt(P) || (P.st === "attack" && P.M && P.t >= P.M.a1)) || !P.ground) return true;
      if (cd > 0) { A.text(P.x, P.y - 120, `追云 ${cd.toFixed(1)}`, "#d8f0c8"); return true; }
      const k = (ride > 0 ? 100 : wind) / 100, dist = W.chaseMin + (W.chaseMax - W.chaseMin) * k;
      let dx = (A.input.right ? 1 : 0) - (A.input.left ? 1 : 0);
      if (!dx) { const T = A.nearFoe(600); dx = T && Math.abs(T.x - P.x) > 4 ? Math.sign(T.x - P.x) : P.face; }
      P.face = dx; cd = ride > 0 ? W.rideCd : A.cd(A.m().v_chase ? 1.5 : W.chaseCd); if (!(ride > 0)) wind = A.m().v_chase ? wind / 2 : 0; /* 天赋·追云：冷却减半、只花一半风势 */
      ch = { v: dx * W.chaseSpd, T: dist / W.chaseSpd, hit: new Set(), car: [], cap: A.m().v_train ? 6 : 1, pw: (A.m().v_train ? 1.5 : 1) * atkUp(A) }; /* car 顶着的怪；天赋·卷云：一串都顶走 */
      P.act = (P.act || 0) + 1; P.st = "chase"; P.t = 0; P.move = null; P.queued = false; P.lungeT = 0; P.dashPose = dashPose(dx, 0, P.face); lastX = P.x;
      A.burst(P.x, P.y - 20, P._deer ? "#fff0cf" : char.colors.glow, 10 + Math.round(12 * k), 240); S.shake = Math.max(S.shake, 2 + 3 * k); sfx.dodge(char.id); A.B().heavy({ force: true });
      return true;
    },
    busy: () => A.P().st === "chase",
    ram: () => (A.P().st === "chase" && ch && A.P().t < ch.T ? Math.sign(ch.v) || A.P().face : 0), /* 正往哪边冲（0 = 没在冲）。「鹿铃」画鹿用 */
    big: () => ride,
    deer: () => ({ near: A.near(), boss: A.lord(), won: A.cleared() }), /* 皮肤「鹿铃」要看的 */
    rig: () => { const P = A.P(); return P._deer ? { lead: P.deer, pose: deerPose(P) } : null; },
    state(dt) {
      const P = A.P(), S = A.S();
      if (P.st !== "chase" || !ch) return false;
      if (P.t < ch.T) {
        const dir = Math.sign(ch.v) || P.face; P.vx = ch.v;
        const stuck = ch.car.length && P.t > 0.05 && Math.abs(P.x - lastX) < 1;
        if (ch.car.length && (stuck || (dir > 0 && P.x > A.WORLD() - 62) || (dir < 0 && P.x < 62))) { /* 顶着怪撞到场边 / 墙：再打一下并眩晕 */
          for (const f of ch.car) {
            hit(f, Math.round(char.stats.atk * W.wallDmg * 2 * ch.pw), { dir, heavy: true, cc: false, en: 0 }); stunFoe(f, W.wallStun);
            S.shake = Math.max(S.shake, 10); A.burst(f.x + dir * 14, f.y - 45, "#d8f0c8", 18, 260); A.text(f.x, f.y - f.h - 30, "撞墙", "#d8f0c8", true);
          }
          ch.car = []; P.t = ch.T; P.vx = 0;
        }
        if (ch.car.length < ch.cap && P.t < ch.T) for (const f of alive(S)) {
          if (ch.hit.has(f)) continue;
          const front = (f.x - P.x) * dir;
          if (front > -18 && front < 40 + f.w / 2 && f.y > P.y - 100 && f.y - f.h < P.y + 10) {
            ch.hit.add(f); hold = W.hold;
            hit(f, W.chaseDamage * ch.pw, { dir, heavy: 2, up: 40, cc: false, en: char.energy.heavy });
            if (f.st !== "dead" && f.type !== "boss" && f.kind !== "weiyuan" && f.type !== "feast") ch.car.push(f);
            if (!P._deer) A.slash(P.x, P.y - 50, P.face, char.colors.glow); S.shake = Math.max(S.shake, 6);
            break;
          }
        }
        ch.car = ch.car.filter((f) => f.st !== "dead"); ch.car.forEach((f, i) => { f.x = clamp(P.x + dir * (f.w / 2 + 22 + i * 15), 20, A.WORLD() - 20); f.vx = 0; stunFoe(f, 0.3); });
        P.ghostT = (P.ghostT || 0) - dt;
        if (P.ghostT <= 0) { P.ghostT = 0.035; if (!P._deer) S.parts.push({ ghost: true, x: P.x, y: P.y, vx: 0, vy: 0, g: 0, face: P.face, pose: P.dashPose, life: 0.2, col: char.colors.glow }); }
      } else {
        P.vx *= Math.pow(0.002, dt);
        ch.car = [];
        if (P.t > ch.T + 0.2) { P.st = P.ground ? "idle" : "jump"; ch = null; }
      }
      lastX = P.x;
      return true;
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || ["hurt", "skill", "aim", "chase"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; ride = A.m().v_trail ? 8 : W.ride; wind = 100; S.flash = 0.15; sfx.skill(char.id); A.B().ult();
      if (A.m().v_twist) A.B().storm(clamp(P.x + P.face * 130, 40, A.WORLD() - 40), P.y, P.face); /* 天赋·龙卷 */
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true); A.burst(P.x, P.y - 40, P._deer ? "#fff0cf" : char.colors.glow, 24, 240, 0);
      return true;
    },
    tick(dt, moving) {
      const P = A.P(), S = A.S();
      cd = Math.max(0, cd - dt); hold = Math.max(0, hold - dt);
      const go = P.st === "dodge" || (moving && ["idle", "run", "jump", "attack"].includes(P.st));
      if (ride > 0) {
        ride = Math.max(0, ride - dt); wind = 100; trailT -= dt;
        if (P.ground && (go || P.st === "chase") && trailT <= 0) { trailT = 0.05; trail.push({ x: P.x, y: P.y, life: W.trailLife }); }
        if (ride <= 0) A.text(P.x, P.y - 120, "乘风结束", "#d8f0c8");
      } else if (go) wind = Math.min(100, wind + W.gain * dt);
      else if (P.st === "hurt") wind = Math.max(0, wind - (A.m().v_keep ? 0 : W.hurtDecay) * dt); /* 天赋·延续：挨打不掉，停下来掉得慢一半 */
      else if (P.st !== "chase" && !(hold > 0)) wind = Math.max(0, wind - W.decay * (A.m().v_keep ? 0.5 : 1) * dt);
      for (const t of trail) t.life -= dt;
      trail = trail.filter((t) => t.life > 0);
      if (trail.length) for (const f of alive(S)) if (!f.fly && trail.some((t) => Math.abs(t.x - f.x) < 26 && Math.abs(t.y - f.y) < 30)) f.slowT = 0.12; /* 风痕：怪踩上去慢 30% */
      if (A.m().v_trail && trail.length && (cutT -= dt) <= 0) { cutT = 0.4; for (const f of alive(S)) if (f.slowT > 0) A.B().zap(f, A.ATK() * 0.3, { dot: true, col: "#bff0a8" }); } /* 天赋·割风：踩上去还会被割伤 */
    },
    hurt(dmg) { if (!A.m().v_keep) wind = Math.max(0, wind - W.hitLoss); return dmg; },
    rigSt(st) { return st === "chase" ? (ch && A.P().t < ch.T ? "dodge" : "idle") : st; },
    cloud() { const P = A.P(); return { on: P.hp > 0 && (wind >= (P.rig && P.rig.ride ? KEEP : 99.5) || ride > 0) && !["hurt", "dodge", "chase", "dead"].includes(P.st), top: char.stats.speed * (1 + W.spd * wind / 100), big: ride > 0 }; }, /* 风势满：脚下踩着云（cloud.js），和竞技场同一份；挨打、闪避、追云时不画 */
    drawUnder(ctx, cam) {
      if (!trail.length) return; if (A.P()._deer) { deerTrail(ctx, trail, cam, W.trailLife); return; } /* 「鹿铃」：一条雪路 */
      ctx.save(); ctx.translate(-cam, 0);
      for (const t of trail) { ctx.globalAlpha = 0.35 * t.life / W.trailLife; ctx.fillStyle = "#bff0a8"; ctx.beginPath(); ctx.ellipse(t.x, t.y - 2, 16, 4, 0, 0, 7); ctx.fill(); }
      ctx.restore();
    },
    hud(ctx, x, y) { bar(ctx, x, y, 110, wind / 100, "#bff0a8", `风势 ${Math.round(wind)}${ride > 0 ? " · 乘风 " + ride.toFixed(1) : ""}${cd > 0 ? " · 追云 " + cd.toFixed(1) : ""}`); }
  };
}

/* ---------------- 尘洛：被动 看透 / 怕死；重击 拆解；大招 复刻（怪没有大招：按怪的种类复刻成对应的六子大招，威力 70%） ---------------- */
function analyzeKit(char, A) {
  const N = char.analyze, hit = hitter(A);
  let sight = 0, grabCd = 0, steal = 0, copy = null, left = 0, copyT = 0, constT = 0, fastT = 0, tip = 0, cv = null; /* cv：刚按了复刻（「怪盗」看这个画信、画大帽子） */
  const fear = () => { const P = A.P(); return P.hp > 0 && P.hp < P.max * N.fear; };
  const KINDS = {
    seal: { name: "破魔", from: ["wisp", "tidecaller", "crow", "boss"] },
    stone: { name: "恒定", from: ["brute", "sentinel", "feast"] },
    wind: { name: "乘风", from: ["runner", "spider"] },
    oath: { name: "静默之誓", from: [] }
  };
  function rob(f) { /* 拆一个：偷走三成伤害 */
    const T = N.stealT + (A.m().n_quick ? 3 : 0); steal = T;
    if (!(f.weakT > 0)) f.dmg0 = f.dmg;
    f.weakT = T; f.dmg = Math.max(1, Math.round(f.dmg0 * (1 - N.steal)));
    if (A.m().n_all) A.B().stun(f, 1.5);
  }
  const kindOf = (f) => (f.kind === "weiyuan" ? "seal" : Object.keys(KINDS).find((k) => KINDS[k].from.includes(f.type)) || "oath");
  return {
    ready() { grabCd = 0; },
    dmg: () => (steal > 0 ? 1 + N.steal : 1) * (fear() ? N.fearDmg : 1) * (fastT > 0 ? 1.2 : 1),
    spd: () => (fear() ? N.fearSpd : 1) * (fastT > 0 ? 1.35 : 1),
    heavy(down) {
      const P = A.P();
      if (!down) return true;
      if (grabCd > 0) { if (tip <= 0) { tip = 0.6; A.text(P.x, P.y - 118, `拆解 ${grabCd.toFixed(1)}`, "#e8dcb0"); } return true; }
      return false;
    },
    mv(name) { if (name === "heavy") return { t: 0.86, a0: 0.16, a1: 0.3, rx: 86, ry: 80, dmg: 1.2, kb: 90, up: 90, step: 0, cc: true, grab: true }; return null; },
    start(name, M) { if (name === "heavy") { const P = A.P(); grabCd = A.cd(A.m().n_quick ? 1.8 : N.grabCd); if (A.m().refund && Math.random() < 0.3) { grabCd = 0; A.text(P.x, P.y - 118, "余波", "#b4f9e6"); } /* 天赋·余波 */ P.lungeT = 0.2; P.lungeV = P.face * 260; P.lg = null; } return M; },
    melee(f, M) {
      if (!M.grab) return;
      const P = A.P(); rob(f);
      if (A.m().n_all && P.allAct !== P.act) { P.allAct = P.act; A.B().wave(P.x, P.y, 135); for (const o of alive(A.S())) if (o !== f && Math.abs(o.x - P.x) < 135 + o.w / 2 && Math.abs(o.y - P.y) < 100) { hit(o, A.ATK() * 1.2 * 2, { kb: 60, up: 60, dir: Math.sign(o.x - P.x) || 1, heavy: true }); if (o.st !== "dead") rob(o); } } /* 天赋·全拆：周围一圈都拆 */
      A.text(P.x, P.y - 125, "拆解 · 偷走三成", char.colors.glow, true);
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || ["hurt", "skill", "aim", "dodge"].includes(P.st)) return true;
      if (!copy) {
        if (P.en < 100) return true;
        const T = A.nearFoe(1400, true);
        if (!T) { A.text(P.x, P.y - 125, "附近没有能看透的", "#bfb59a"); return true; }
        copy = kindOf(T); copyT = N.copyT; left = A.m().n_twice ? 2 : 1; P.ultAt = P.anim;
        A.text(P.x, P.y - 130, "复刻 · " + KINDS[copy].name, char.colors.glow, true); if (!P._thief) A.burst(T.x, T.y - T.h / 2, char.colors.glow, 14, 160, 0); cv = { at: P.anim, kind: "read", x: T.x, y: T.y - T.h * 0.6 };
        return true;
      }
      const k = copy, p = A.m().n_more ? 1.4 : N.copyPow, first = left === (A.m().n_twice ? 2 : 1); /* 天赋·超越原版：威力 140% */
      if (--left > 0) copyT = Math.max(copyT, 6); else { copy = null; copyT = 0; } /* 天赋·留底：还能再放一次，不用再花能量 */
      if (first || left < 0) P.en = Math.max(0, P.en - 100); P.ultAt = P.anim;
      S.flash = 0.18; S.shake = Math.max(S.shake, 7); sfx.skill(char.id); A.B().ult(); cv = { at: P.anim, kind: k };
      A.text(P.x, P.y - 130, "复刻 · " + KINDS[k].name, char.colors.glow, true);
      S.parts.push({ ring: true, x: P.x, y: P.y - 40, vx: 0, vy: 0, g: 0, life: 0.35, col: char.colors.glow });
      if (k === "seal") {
        S.shots = [];
        for (const f of alive(S)) {
          f.sealT = Math.max(f.sealT || 0, 6 * p);
          if (Math.abs(f.x - P.x) < 260 && Math.abs(f.y - P.y) < 200) { hit(f, A.ATK() * p * 2, { kb: 200, up: 160, dir: Math.sign(f.x - P.x) || P.face }); stunFoe(f, 0.8 * p); }
        }
      } else if (k === "stone") { constT = 2 * p; }
      else if (k === "wind") { fastT = 5 * p; }
      else for (const f of alive(S)) if (Math.abs(f.x - P.x) < 200 && Math.abs(f.y - P.y) < 150) hit(f, A.ATK() * 2.5 * p * 2, { kb: 360, up: 260, dir: Math.sign(f.x - P.x) || P.face, heavy: true });
      return true;
    },
    tick(dt) {
      const P = A.P(), S = A.S();
      sight = Math.max(0, sight - dt); grabCd = Math.max(0, grabCd - dt); steal = Math.max(0, steal - dt); fastT = Math.max(0, fastT - dt); tip -= dt;
      if (copy && (copyT -= dt) <= 0) { copy = null; A.text(P.x, P.y - 120, "复刻作废", "#bfb59a"); }
      if (constT > 0) { constT -= dt; if (constT <= 0) { const sh = Math.round(P.max * 0.035); A.addLayer(P, sh, 5); A.text(P.x, P.y - 125, "护盾 +" + sh, "#e9f2ff"); } }
      for (const f of S.foes) if (f.weakT > 0 && (f.weakT -= dt) <= 0 && f.dmg0) { f.dmg = f.dmg0; f.dmg0 = 0; }
      if (fear() && P.st === "dodge" && P.t <= dt * 1.5) P.dodgeCd = Math.min(P.dodgeCd, N.fearDodge);
    },
    hurt(dmg, fromX, src) {
      const P = A.P(), S = A.S();
      if (constT > 0) return null;
      if (sight <= 0) { /* 看透：白躲一下 */
        if (A.m().n_sight) { const f = A.B().who(fromX, src); if (f) A.B().zap(f, A.ATK() * 1.5, { col: "#f2dc8a", kb: 170, up: 80, dir: Math.sign(f.x - P.x) || 1 }); } A.B().perfect(); /* 天赋·先看一步：躲开的同时反打一下 */
        sight = A.m().n_sight ? 2 : N.sightCd; P.inv = Math.max(P.inv, 0.3); A.gainEn(30); S.slow = 0.5; sfx.perfect();
        A.text(P.x, P.y - 110, "看透 · 完美闪避", "#f2dc8a", true); if (!P._thief) A.burst(P.x, P.y - 40, "#f2dc8a", 14, 180, 0);
        return null;
      }
      return dmg;
    },
    thief: () => ({ sight, steal, copyT: copy ? copyT : 0, kind: copy, fear: fear(), cv }),
    drawOver(ctx, cam) {
      const P = A.P(), x = P.x - cam;
      if (constT > 0) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = "#d8c79a"; ctx.beginPath(); ctx.ellipse(x, P.y - 46, 34, 56, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if (copy) { ctx.fillStyle = char.colors.glow; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(`复刻 · ${KINDS[copy].name}${left > 1 ? " ×" + left : ""} ${copyT.toFixed(1)}`, x, P.y - 112); }
    },
    hud(ctx, x, y) {
      ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#f2dc8a";
      ctx.fillText(`看透 ${sight > 0 ? sight.toFixed(1) : "✓"}${grabCd > 0 ? " · 拆解 " + grabCd.toFixed(1) : ""}${steal > 0 ? " · 偷力 " + steal.toFixed(1) : ""}${fear() ? " · 怕死" : ""}`, x, y + 6);
    }
  };
}

/* ---------------- 凯里：普攻攒人心叫手下；重击 号令；大招 称王；弱点 倒戈 ---------------- */
function kingKit(char, A) {
  const K = { ...KING_DEF, ...char.king }, hit = hitter(A);
  let heart = 0, minions = [], cmdCd = 0, kingT = 0, turnArmed = true, lastAct = -1, nid = 0;
  const world = { ground: 0 }, lit = () => (A.P()._par ? "#ffd35a" : char.colors.glow); /* 穿「拜年队」的时候小光、小字是金的 */
  const loyal = () => minions.filter((m) => !m.ko && !m.traitor);
  const max = () => (A.m().k_more ? 5 : K.max), hits = () => K.hits + (A.m().k_loyal ? 2 : 0); /* 天赋·聚众、死忠 */
  const tough = { ...char, king: { ...char.king, hits: K.hits + 2 } };
  class Minion {
    constructor(x, y) { this.id = nid++; this.x = x; this.y = y; this.z = 0; this.belt = null; this.world = world; this.face = A.P().face; this.st = "idle"; this.t = 0; this.hits = 0; this.traitor = false; this.dieT = 0; this.spawn = 0.35; this.atkCd = rand(0.2, 0.6); this.swing = -1; this.swung = false; this.flashT = 0; this.inv = 0; this.bob = rand(0, 6.28); this.temp = 0; }
    get ko() { return this.st === "ko"; }
    safe() { return !this.traitor && kingT > 0; }
    hurt(dir) {
      if (this.ko || this.spawn > 0.2 || this.inv > 0) return;
      this.flashT = 0.12; this.x += clamp((dir || 0) * 14, -14, 14);
      if (this.safe()) { A.burst(this.x, this.y - 30, "#ffe08a", 5, 140); return; }
      this.hits++; this.inv = K.hitInv; A.burst(this.x, this.y - 30, this.traitor ? "#ff7a7a" : "#cfe9ff", 7, 170);
      if (this.hits >= hits()) { this.st = "ko"; this.t = 0; this.swing = -1; A.burst(this.x, this.y - 30, "#d8f0ff", 14, 200); if (A.m().k_boom) { A.B().boom(this.x, this.y - 30, 95, A.ATK() * 1.8, { col: "#bfe8c8", kb: 220, up: 160 }); sfx.gain(0.5).crack(); } } /* 天赋·舍身 */
    }
  }
  function summon(n) {
    const P = A.P();
    for (let i = 0; i < n && loyal().length < max(); i++) {
      const m = new Minion(clamp(P.x - P.face * (40 + 26 * loyal().length), 20, A.WORLD() - 20), P.y); minions.push(m);
      A.burst(m.x, m.y - 30, lit(), 12, 180);
    }
  }
  return {
    ready() { cmdCd = 0; }, count: () => loyal().length, kingOn: () => kingT > 0, party: () => [kingT, cmdCd], armored: () => !!A.m().k_king && kingT > 0, /* 天赋·同心、万王之王（boons.js 用） */
    melee() {
      const P = A.P();
      if (P.act === lastAct || !/^(l[1-3]|air|dash)$/.test(P.move || "")) return;
      lastAct = P.act; heart += K.heart;
      if (heart >= 100) { heart -= 100; if (loyal().length < max()) { summon(1); A.text(P.x, P.y - 120, "聚人", lit()); } }
    },
    heavy(down) {
      const P = A.P(), S = A.S();
      if (!down || S.over) return true;
      if (cmdCd > 0) { A.text(P.x, P.y - 118, `号令 ${cmdCd.toFixed(1)}`, "#d8f0e0"); return true; }
      const L = loyal(); if (!L.length) { A.text(P.x, P.y - 118, "还没有手下", "#d8f0e0"); return true; }
      cmdCd = A.cd(A.m().k_call ? 2 : K.cmdCd); if (A.m().refund && Math.random() < 0.3) { cmdCd = 0; A.text(P.x, P.y - 142, "余波", "#b4f9e6"); } /* 天赋·余波 */ A.text(P.x, P.y - 125, "号令", lit(), true); A.B().heavy({ force: true });
      L.forEach((m, i) => {
        A.burst(m.x, m.y - 30, lit(), 8, 140);
        m.x = clamp(P.x + (i % 2 === 0 ? 1 : -1) * P.face * (40 + 22 * Math.floor(i / 2)), 20, A.WORLD() - 20); m.y = P.y; m.face = i % 2 === 0 ? P.face : -P.face;
        m.atkCd = 0; m.swing = 0; m.swung = false; m.rush = !!A.m().k_call; /* 天赋·急令：这一刀翻倍 */ A.burst(m.x, m.y - 30, lit(), 10, 160);
      });
      return true;
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || ["hurt", "skill", "aim"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; kingT = A.m().k_king ? 12 : K.ultT; summon(max()); S.flash = 0.18; S.shake = 6; sfx.skill(char.id); A.B().ult();
      A.text(P.x, P.y - 130, char.skill.name, lit(), true); A.burst(P.x, P.y - 40, "#ffe08a", 24, 240, 0);
      return true;
    },
    tick(dt) {
      const P = A.P(), S = A.S(); world.ground = A.GROUND();
      cmdCd = Math.max(0, cmdCd - dt); kingT = Math.max(0, kingT - dt);
      if (P.hp <= 0 || S.over) { for (const m of minions) if (!m.ko) { m.st = "ko"; m.t = 0; } }
      if (A.m().k_loyal) { for (const m of minions) if (m.traitor) { m.traitor = false; m.hits = 0; } } /* 天赋·死忠：不倒戈，已经倒戈的也回来 */
      else if (turnArmed && P.hp > 0 && P.hp < P.max * K.turnAt) { /* 倒戈：第一次掉到 25% 血以下，离得最远的手下反过来打他 */
        const L = loyal(); turnArmed = false;
        if (L.length) { const m = L.reduce((a, b) => (Math.abs(b.x - P.x) > Math.abs(a.x - P.x) ? b : a)); m.traitor = true; m.hits = 0; m.swing = -1; m.atkCd = 0.6; A.text(m.x, m.y - 80, "倒戈", "#ff6b6b", true); A.burst(m.x, m.y - 30, "#ff6b6b", 16, 220); }
      }
      const mul = kingT > 0 ? K.ultMul : 1, foes = alive(S);
      for (const m of minions) {
        m.t += dt; m.flashT -= dt; m.spawn -= dt; m.inv -= dt;
        if (m.ko) { m.dieT += dt; continue; }
        m.atkCd -= dt;
        /* 怪打手下：怪出手的那一下碰到手下就算一下；怪的弹打到手下也算 */
        if (!m.traitor) {
          for (const f of foes) {
            if (f.st !== "atk") { f._mh = null; continue; }
            if (!f._mh) f._mh = new Set();
            if (f._mh.has(m)) continue;
            if (Math.abs(f.x - m.x) < (f.w / 2 + 30) && (f.x - m.x) * f.face <= 10 && Math.abs(f.y - m.y) < 90) { f._mh.add(m); m.hurt(f.face); }
          }
          S.shots = S.shots.filter((s) => { if (m.ko || Math.abs(s.x - m.x) > 16 || s.y < m.y - 60 || s.y > m.y + 4) return true; m.hurt(Math.sign(s.vx)); A.burst(s.x, s.y, "#b59cff", 6, 120, 0); return false; });
          if (m.ko) continue;
        }
        let T = null, bd = 1e9;
        if (m.traitor) T = P; else for (const f of foes) { const d = Math.abs(f.x - m.x); if (d < bd && d < 700) { bd = d; T = f; } }
        const far = !m.traitor && Math.abs(P.x - m.x) > K.leash;
        let gx = m.x;
        if (T && !far) {
          const dx = T.x - m.x; m.face = Math.sign(dx) || m.face;
          const reach = K.reach + (T.w || 26) / 2, ty = T === P ? P.y : T.y;
          if (m.swing >= 0) {
            m.swing += dt;
            if (m.swing >= K.wind && !m.swung) {
              m.swung = true;
              if (Math.abs(T.x - m.x) < reach + 14 && Math.abs(ty - m.y) < 100) {
                const dmg = Math.round(A.ATK() * K.dmg * (m.traitor ? 1 : mul) * (m.rush ? 2 : 1)); m.rush = false;
                if (m.traitor) A.hurt(dmg, m.x); else hit(T, dmg, { kb: 40, dir: m.face, cc: false, noRec: true, en: K.en });
              }
            }
            if (m.swing >= K.wind + 0.18) { m.swing = -1; m.atkCd = K.atkCd * rand(0.9, 1.15); }
          } else if (Math.abs(dx) < reach && Math.abs(ty - m.y) < 120) { if (m.atkCd <= 0) { m.swing = 0; m.swung = false; } }
          else gx = T.x - Math.sign(dx || 1) * reach * 0.6;
        } else { const idx = loyal().indexOf(m); gx = P.x - P.face * (46 + idx * 30); }
        if (m.swing < 0) { const dx = gx - m.x; const v = Math.abs(dx) < 4 ? 0 : Math.sign(dx) * Math.min(K.spd, Math.abs(dx) / dt); m.x = clamp(m.x + v * dt, 20, A.WORLD() - 20); if (Math.abs(dx) > 4) m.face = Math.sign(dx); }
        /* 手下是飘着的：高度跟着要打的怪（最多离地 150） */
        const g = surfaceAt(A, m.x, m.y), want = T && !far ? Math.min(g, T === P ? P.y : T.fly ? T.y + 20 : T.y) : Math.min(g, P.y);
        m.y += (Math.max(want, g - 150) - m.y) * Math.min(1, dt * 6); if (m.y > g) m.y = g;
      }
      minions = minions.filter((m) => !m.ko || m.dieT < 0.5);
    },
    drawUnder(ctx, cam) {
      if (!minions.length) return;
      const P = A.P(); ctx.save(); ctx.translate(-cam, 0);
      drawMinions(ctx, { minions, kingT, anim: P.anim, C: char.colors, _par: P._par, char: A.m().k_loyal ? tough : char });
      ctx.restore();
    },
    hud(ctx, x, y) { bar(ctx, x, y, 110, heart / 100, "#bfe8c8", `人心 · 手下 ${loyal().length}/${max()}${cmdCd > 0 ? " · 号令 " + cmdCd.toFixed(1) : ""}${kingT > 0 ? " · 称王 " + kingT.toFixed(1) : ""}`); }
  };
}

/* ---------------- 高尔德：普攻 矛矛盾撞；重击 举盾（松手还一矛）；大招 盾墙 + 冲撞；被动 硬化 ---------------- */
function guardKit(char, A) {
  const G = char.guard, def = { blockMove: 0.35, blockEn: 4, wallMove: 0.8, ramV: 820 };
  let cd = 0, stored = 0, hard = 0, hardT = 0, wallT = 0, wallDir = 1, tip = 0;
  const angry = { ...char, guard: { ...G, storeMax: 100 } }, store = () => (A.m().g_rage ? 100 : G.storeMax), hardMax = () => (A.m().g_hard ? 8 : G.hardMax); /* 天赋·蓄怒、硬骨 */
  const me = () => ({ MM: char.moveMul || {}, decisiveT: 0, char: A.m().g_rage ? angry : char, atkV: A.ATK(), stored, ramPow: A.m().g_wall ? 2 : 1 });
  function back(src) { /* 天赋·回敬：挡下的弹弹回去 */
    const P = A.P(); if (!A.m().g_return || !src || src.maxHp || src.vx == null) return;
    const dir = Math.sign(src.x - P.x) || P.face; A.B().shoot({ k: "ball", x: src.x + dir * 16, y: src.y, dx: dir, dy: -0.1, v: 760, turn: 9, dmg: Math.max(src.dmg * 3, A.ATK() * 1.5), r: 14, life: 1.3, kb: 140, col: "#ffe3a0" });
  }
  const release = () => {
    const P = A.P(); if (P.st !== "block") return;
    cd = A.cd(G.heavyCd); P.st = "idle"; A.startMove("counter");
    if (stored > 0) A.text(P.x, P.y - 125, "还你 +" + Math.round(Math.min(store(), stored)), "#ffe3a0");
  };
  return {
    ready() { cd = 0; },
    spd: () => (wallT > 0 ? def.wallMove : 1),
    mv(name) {
      const m = guardMv(me(), name); if (!m) return null;
      if (A.m().g_long && m.thrust) { m.rx += 45; m.dmg *= 1.15; if (m.fix) m.fix = Math.round(m.fix * 1.15); } /* 天赋·长矛 */
      if (A.m().g_rage && name === "counter") m.rx += 45; /* 天赋·蓄怒：还的那一矛更长 */
      return { ...m, cc: m.cc !== false };
    },
    start(name, M) { if (name === "counter") stored = 0; return M; },
    heavy(down) {
      const P = A.P(), S = A.S();
      if (!down || S.over || P.st === "block") return true;
      if (cd > 0) { if (tip <= 0) { tip = 0.6; A.text(P.x, P.y - 118, `举盾 ${cd.toFixed(1)}`, "#d8dce6"); } return true; }
      if (!(freeSt(P) || (P.st === "attack" && P.move !== "counter" && P.move !== "ram")) || !P.ground) return true;
      P.act = (P.act || 0) + 1; P.st = "block"; P.t = 0; P.move = null; P.M = null; P.vx = 0; P.queued = false; stored = 0;
      return true;
    },
    heavyUp: release,
    busy: () => A.P().st === "block",
    state(dt, moving, spd) {
      const P = A.P();
      if (P.st !== "block") return false;
      P.vx = moving * spd * def.blockMove;
      if (!A.input.heavyHeld) release();
      return true;
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || wallT > 0 || ["hurt", "skill", "aim"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; wallT = G.wallT; wallDir = P.face; S.flash = 0.15; S.shake = 6; sfx.skill(char.id); A.B().ult();
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true);
      return true;
    },
    tick(dt) {
      const P = A.P();
      cd = Math.max(0, cd - dt); tip -= dt;
      if (hardT > 0 && (hardT -= dt) <= 0) hard = 0;
      if (A.m().g_hard && hard >= hardMax() && P.hp > 0) P.hp = Math.min(P.max, P.hp + P.max * 0.02 * dt); /* 天赋·硬骨：满层回血 */
      if (wallT > 0 && (wallT -= dt) <= 0) { /* 盾墙结束：往盾墙那边冲撞一下 */
        wallT = 0;
        if (!A.S().over && P.hp > 0) { if (P.st === "block") { P.st = "idle"; cd = A.cd(G.heavyCd); } P.face = wallDir; A.startMove("ram"); P.lungeT = 0.36; P.lungeV = wallDir * def.ramV; A.text(P.x, P.y - 125, "冲撞", char.colors.glow, true); }
      }
    },
    hurt(dmg, fromX, src) {
      const P = A.P(), side = Math.abs(fromX - P.x) > 8 ? Math.sign(fromX - P.x) : P.face;
      if (wallT > 0 && (side === wallDir || A.m().g_wall)) { if (tip <= 0) { tip = 0.3; A.text(P.x + side * 34, P.y - 120, "挡住", "#ffe3a0"); } if (P._ram) ramKnock(P, side, true); else A.burst(P.x + side * 34, P.y - 50, "#ffe3a0", 8, 160, 0); back(src); return null; } /* 天赋·双面盾墙：背后也挡 */
      if (P.st === "block" && side === P.face) {
        back(src);
        if (A.m().g_parry && P.t < 0.3) { /* 天赋·正好挡住 */
          stored = Math.min(store(), stored + dmg); A.gainEn(def.blockEn * 2); P.inv = Math.max(P.inv, 0.3); sfx.perfect(); A.text(P.x, P.y - 125, "正好挡住", "#ffe3a0", true); A.burst(P.x + P.face * 26, P.y - 50, "#ffe3a0", 16, 240, 0);
          if (src && src.maxHp) A.B().stun(src, 1.5); return null;
        }
        const cut = dmg * G.blockCut; stored = Math.min(store(), stored + cut); A.gainEn(def.blockEn);
        if (P._ram) ramKnock(P, P.face, false); else A.burst(P.x + P.face * 26, P.y - 50, "#ffe3a0", 8, 150, 0); dmg -= cut;
        if (dmg < 1) { P.inv = Math.max(P.inv, 0.15); return null; }
      }
      dmg = dmg * (1 - G.hardPer * hard); hard = Math.min(hardMax(), hard + 1); hardT = G.hardT;
      return Math.max(1, Math.round(dmg));
    },
    armored: () => A.P().st === "block",
    rigSt: (st) => (st === "block" ? "idle" : st),
    rig() { const P = A.P(); return { guardUp: P.st === "block" || (wallT > 0 && wallDir === P.face), guardBlock: P.st === "block", ram: P._ram ? P.ramfx : null }; },
    gate: () => [hard / hardMax(), Math.min(1, stored / store()), wallT, wallDir, !!A.m().g_wall], /* 「守岁」要看的 */
    drawOver(ctx, cam) {
      const P = A.P();
      if (wallT > 0 && !P._ram) { ctx.save(); ctx.translate(-cam, 0); const w = { wallT, ko: false, wallDir, face: P.face, x: P.x, y: P.y, anim: P.anim }; drawWall(ctx, w); if (A.m().g_wall) drawWall(ctx, { ...w, wallDir: -wallDir }); ctx.restore(); }
      if (P.st === "block" && stored > 0) { ctx.fillStyle = "#ffe3a0"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(`存 ${Math.round(stored)}`, P.x - cam, P.y - 112); }
    },
    hud(ctx, x, y) {
      ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#ffe3a0";
      ctx.fillText(`硬化 ${hard}/${hardMax()}${cd > 0 ? " · 举盾 " + cd.toFixed(1) : ""}${wallT > 0 ? " · 盾墙 " + wallT.toFixed(1) : ""}`, x, y + 6);
    }
  };
}

/* ---------------- 普利斯：普攻攒补丁（减伤）；重击 缝补（补丁换血）；大招 百衲衣（护盾，撑满剩下的变成血） ----------------
   闯关里只有自己，所以没有「甩给队友」「留在里面」「替队友分担」。补丁按挥了几次算，一刀打中几只都只算一次。 */
function mendKit(char, A) {
  const K = mendOf({ char }), RED = "#e0705c";
  let n = 0, hits = 0, act = -1, cd = 0, robe = null, robeV = 0, robe0 = 1, robeT = 0, soak = 0, full = 0;
  const max = () => (A.m().p_more ? 8 : K.patchMax), dur = () => (A.m().p_wrap ? 8 : K.robeT);
  function robeEnd(broken) { /* 衣服撑满了或者被打破了 */
    const P = A.P(), left = robeV; robe = null; robeT = 0;
    if (!broken && left > 0 && P.hp > 0) { const v = Math.round(left * K.robeHeal); P.hp = Math.min(P.max, P.hp + v); A.text(P.x, P.y - 112, `百衲衣 +${v}`, "#9ff0b0", true); }
    if (A.m().p_tear && P.hp > 0) { A.B().boom(P.x, P.y - 45, 190, A.ATK() * 4 + soak * 2, { col: "#e8d9b0", kb: 320 }); A.text(P.x, P.y - 132, "裂帛", "#ffe3a0", true); } /* 天赋·裂帛 */
  }
  return {
    ready() { cd = 0; },
    rig: () => { const P = A.P(); return P._lamb ? { lamb: P.lamb, pose: lambPose(P) } : null; }, /* 「暖绒」：闪避团成羊毛球 */
    wool: () => [n, robe ? robeT : 0, robe ? robeV / robe0 : 0], /* 「暖绒」要画的：几块补丁、百衲衣还剩几秒、盾还剩几成 */
    noEn: () => !!robe, /* 穿着百衲衣不攒大招，不然怪一多就能一直穿着 */
    dmg: () => (A.m().p_front ? 1 + n * 0.05 : 1) * (robe && A.m().p_wrap ? 1.25 : 1), /* 天赋·挡在前面、裹紧了 */
    melee(f, M) {
      const P = A.P(); void f; void M;
      if (P.act === act || P.move === "heavy") return;
      act = P.act; if (n >= max()) return;
      if (++hits >= K.patchHit) { hits = 0; n++; A.text(P.x, P.y - 118, `补丁 ×${n}`, char.colors.glow); }
    },
    heavy(down) { /* 有补丁、血没满、不在冷却：缝补；不然就是普通重击 */
      const P = A.P(), S = A.S();
      if (!down || S.over) return true;
      if (P.hp >= P.max && n > 0 && full <= 0) { full = 4; A.text(P.x, P.y - 118, "血是满的，补丁留着", "#d8f0e0"); }
      if (!(n > 0) || cd > 0 || P.hp >= P.max || !(freeSt(P) || P.st === "attack")) return false;
      const v = Math.round(P.max * (A.m().p_quick ? 0.06 : K.healPer) * n), used = n;
      cd = A.cd(A.m().p_quick ? 2.5 : K.mendCd); n = 0; hits = 0; P.act = (P.act || 0) + 1;
      P.hp = Math.min(P.max, P.hp + v); sfx.heal(); lambMend(P, used);
      A.text(P.x, P.y - 112, `缝补 +${v}`, "#9ff0b0", true); A.burst(P.x, P.y - 45, char.colors.glow, 14, 180);
      A.B().heavy({ force: true });
      if (A.m().p_needle) for (let i = 0; i < used; i++) { /* 天赋·穿针引线：一块补丁一根针 */
        const T = alive(S).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[i % Math.max(1, Math.min(used, alive(S).length))], d = T ? Math.sign(T.x - P.x) || P.face : P.face;
        A.B().shoot({ k: "needle", x: P.x + d * 14, y: P.y - 50, dx: d, dy: -0.5 + 0.2 * i, v: 760, turn: 9, T, dmg: A.ATK() * 1.4, r: 12, life: 1.1, col: RED });
      }
      return true;
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || robe || ["hurt", "skill", "aim"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; S.flash = 0.12; S.shake = Math.max(S.shake, 5); sfx.skill(char.id);
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true);
      const v = Math.round(P.max * K.robe); A.addLayer(P, v, dur()); robe = P.layers[P.layers.length - 1]; robeV = robe0 = v; robeT = dur(); soak = 0;
      A.burst(P.x, P.y - 45, char.colors.glow, 18, 200); A.B().ult();
      return true;
    },
    tick(dt) {
      const P = A.P(); cd = Math.max(0, cd - dt); full = Math.max(0, full - dt);
      if (!robe) return;
      const on = (P.layers || []).includes(robe);
      if (on) { soak += Math.max(0, robeV - robe.v); robeV = robe.v; robeT = robe.t; } else robeEnd(robeT > 0.12); /* 盾没了：时间快到了算撑满，不然是被打破 */
    },
    hurt(dmg) { return Math.max(1, Math.round(dmg * (1 - n * K.patchDr))); },
    drawOver(ctx, cam) { /* 身上转着的几块补丁；百衲衣：一圈针脚 */
      const P = A.P(), COL = ["#a8553f", "#5f7a6b", "#c9a24c", "#5b6b94", "#8a6b4a", "#94607a", "#7a8a4c", "#b07a4a"];
      if (P.hp <= 0 || P._lamb) return; /* 「暖绒」自己画（winter-lamb-fx.js） */
      ctx.save(); ctx.translate(P.x - cam, P.y - 46);
      for (let i = 0; i < n; i++) {
        const a = P.anim * 1.1 + (i / n) * Math.PI * 2;
        ctx.save(); ctx.translate(Math.cos(a) * 36, Math.sin(a) * 15); ctx.rotate(Math.sin(a) * 0.4);
        ctx.fillStyle = COL[i % 8]; ctx.fillRect(-5, -5, 10, 10); ctx.strokeStyle = "#efe2c0"; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.strokeRect(-4, -4, 8, 8); ctx.restore();
      }
      if (robe) { ctx.globalAlpha = 0.45 + 0.4 * Math.min(1, robeT / 1.5); ctx.strokeStyle = "#efe2c0"; ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -P.anim * 20; ctx.beginPath(); ctx.ellipse(0, 0, 36, 56, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    },
    hud(ctx, x, y) { bar(ctx, x, y, 110, n / max(), char.colors.glow, `补丁 ${n}/${max()}${cd > 0 ? " · 缝补 " + cd.toFixed(1) : ""}${robe ? " · 百衲衣 " + robeT.toFixed(1) : ""}`); }
  };
}

/* ---------------- 岩谷：被动 忍（挨打、打中攒怒气，满了几刀真伤）；重击 戏刃（真伤）；大招 止戈（回血、砍一刀、怒气回满 5 秒） ----------------
   闯关里的真伤（pure）：不吃怪的护罩、石头身子的减伤，举着盾的正面也砍得进去（但是打不僵他）；钻在地里的、伪源不朽的时候，还是砍不动。
   伤害跟着攻击走（天赋涨攻击一起涨）。怪大多没有减伤，所以真伤的普攻在这里再多五成，不然满了怒气跟没满一样。 */
function wrathKit(char, A) {
  const W = wrathOf({ char }), base = char.stats.atk * 2, HOT = 1.5, BASIC = /^(l[1-4]|air|dash)$/, W1 = { char: { ...char, wrath: { ...W, reach: 230 } } };
  let rage = 0, cuts = 0, burst = 0, shCd = 0, quiet = 0, hot = false, act = -1, judged = true, V = 0;
  const isHot = () => cuts > 0 || burst > 0, burstMax = () => (A.m().r_deep ? W.burst + 2 : W.burst), cutMax = () => (A.m().r_deep ? 5 : W.cuts), quietAt = () => (A.m().r_quiet ? 1 : W.quiet), still = () => quiet >= quietAt();
  function gain(v) {
    const P = A.P(); if (isHot() || P.hp <= 0) return;
    rage = Math.min(100, rage + v); if (rage < 100) return;
    cuts = cutMax(); A.text(P.x, P.y - 130, "忍无可忍", char.colors.glow, true); A.burst(P.x, P.y - 45, char.colors.glow, 16, 220, 0); sfx.empower();
  }
  const power = () => (W.ult + W.ultMore * rage / 100) / base * 2;
  function landed(basic) { /* 普攻打中：真伤用掉一刀（止戈之后的 5 秒不数），没满就攒怒气 */
    if (basic && burst > 0) return;
    if (basic && hot && cuts > 0) { cuts--; rage = Math.round(100 * cuts / cutMax()); } else gain(W.deal);
  }
  return {
    noEn: () => burst > 0, /* 这 5 秒不攒大招，不然大招接着大招 */
    dash(f) { /* 闪过去碰到人：自动砍一刀，算一刀普攻 */
      const P = A.P(); hot = isHot(); const pure = hot; if (pure && A.m().r_reap && P.hp > 0) P.hp = Math.min(P.max, P.hp + 2);
      if (P._dashAct !== P.act) { P._dashAct = P.act; landed(true); } void f; return [A.ATK() * W1.char.wrath.dmg.dash * 2 * (pure ? HOT : 1), pure];
    },
    mv(name) { /* 大招的招式表；别的照 game.js 算好的来改（tune） */
      if (name !== "judge") return null;
      return { ...wrathMv(W1, "judge"), fix: null, dmg: V || power() };
    },
    tune(name, R) {
      const m = A.m(), M = wrathMv(W1, name, R); if (name === "l4") return { ...M, dmg: R.dmg * 0.8 };
      if (name === "heavy") return { ...M, fix: null, dmg: W.heavy / base, ...(m.r_blade ? { t: 0.58, a0: 0.28, a1: 0.38 } : null) };
      return M;
    },
    start(name, M) {
      quiet = 0; hot = isHot(); if (name === "judge") { V = power(); return { ...M, dmg: V }; }
      if (hot && BASIC.test(name)) return { ...M, dmg: M.dmg * HOT, ...(A.m().r_reap ? { rx: M.rx * 1.5, ry: M.ry * 1.2 } : null) };
      return M;
    },
    pure: (M) => !!M.judge || A.P().move === "heavy" || (hot && BASIC.test(A.P().move)),
    hot: () => { const P = A.P(); return P.st === "attack" && (P.move === "heavy" || P.move === "judge" || hot); },
    melee(f, M) {
      const P = A.P(), m = A.m();
      if (M.judge) { if (m.r_stop && f.st !== "dead") A.B().stun(f, 2.5); return; } /* 天赋·放下兵器 */
      if (hot && m.r_reap && BASIC.test(P.move) && P.hp > 0) P.hp = Math.min(P.max, P.hp + 2); /* 天赋·割麦 */
      if (P.act === act) return; act = P.act;
      if (P.move === "heavy" && !(shCd > 0)) { shCd = W.shieldCd; const v = Math.round(P.max * W.shield); A.setBase(P, v, W.shieldT); A.text(P.x, P.y - 125, "护盾 +" + v, "#e9f2ff", true); } /* 戏刃打中：一层护盾，不叠 */
      landed(BASIC.test(P.move));
    },
    hurt(dmg) {
      const s = still(); gain(s ? (A.m().r_quiet ? 50 : W.quietTake) : W.take); const P = A.P(); if (s && !isHot()) A.text(P.x, P.y - 112, "忍", "#e8c9b0");
      if (s && A.m().r_quiet) dmg *= 0.6; if (A.m().r_bear && P.st === "attack" && (P.move === "heavy" || P.move === "judge")) dmg *= 0.6; /* 天赋·不吭声、扛得住 */
      return Math.max(1, Math.round(dmg));
    },
    armored: () => { const P = A.P(); return P.st === "attack" && ((P.move === "judge" && P.t <= P.M.a1) || (!!A.m().r_bear && P.move === "heavy")); }, /* 止戈砍出去之前打不断 */
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || ["skill", "aim", "dodge", "plunge"].includes(P.st) || (P.st === "attack" && P.move === "judge")) return true;
      if (P.st === "hurt") { P.st = P.ground ? "idle" : "jump"; P.t = 0; P.vx = 0; P.vy = Math.min(P.vy, 0); A.text(P.x, P.y - 152, "解控", "#e8f6ff"); } /* 被打飞的时候也放得出来 */
      const v = Math.min(P.max - P.hp, Math.round(P.max * W.heal)); if (v > 0) { P.hp += v; sfx.heal(); A.text(P.x, P.y - 108, `+${v}`, "#7dff8a", true); A.burst(P.x, P.y - 45, "#7dff8a", 16, 200); }
      P.en -= 100; P.ultAt = P.anim; S.flash = 0.15; S.shake = Math.max(S.shake, 6); sfx.skill(char.id); A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true);
      A.startMove("judge"); P.enDone = true; P.inv = Math.max(P.inv, 0.3); judged = false; A.B().ult(); /* 自己这一刀不攒大招；抬手那一下打不断 */
      return true;
    },
    tick(dt) {
      const P = A.P(); quiet += dt; shCd = Math.max(0, shCd - dt);
      if (burst > 0) { burst = Math.max(0, burst - dt); rage = 100 * burst / burstMax(); }
      if (!judged && P.st === "attack" && P.move === "judge" && P.t >= P.M.a0) { judged = true; rage = 100; cuts = 0; burst = burstMax(); A.text(P.x, P.y - 118, "怒气回满", "#ffd98a", true); A.S().shake = Math.max(A.S().shake, 9); }
      if (P.st !== "attack") judged = true;
      if (A.m().r_blade && P.st === "attack" && P.move === "heavy" && P.t >= P.M.a0 && P.wvAct !== P.act) { P.wvAct = P.act; A.B().shoot({ k: "blade", x: P.x + P.face * 60, y: P.y - 46, dx: P.face, dy: 0, v: 820, dmg: A.ATK() * 1.6, r: 34, life: 0.6, pierce: 99, kb: 90, col: "#ff9d6e", s: 1.1 }); } /* 天赋·出鞘 */
    },
    rig: () => ({ pow: A.P().st === "attack" && (A.P().move === "heavy" || A.P().move === "judge" || hot), rage, cuts: burst > 0 ? 3 : cuts }),
    har: { rage: () => rage, cuts: () => (burst > 0 ? 3 : cuts), quiet: still }, /* 「丰年」皮肤看怒气用 */
    drawOver(ctx, cam) { const P = A.P(); if (P.hp > 0 && !P._har) wrathAura(ctx, { char, C: char.colors, x: P.x - cam, y: P.y, anim: P.anim, cuts, wrathT: burst, quietT: still() ? 99 : 0 }); },
    hud(ctx, x, y) { bar(ctx, x, y, 110, rage / 100, isHot() ? "#ffd98a" : "#d8604a", burst > 0 ? `真伤 ${burst.toFixed(1)}` : cuts > 0 ? `真伤 ×${cuts}` : `怒气 ${Math.round(rage)}${still() ? " · 忍着" : ""}`); }
  };
}

/* ---------------- 贝克：被动 守桥（枪尖打中更疼、把怪推开）；重击 清路（先横一圈，再竖一圈）；大招 城还在（5 秒更疼、够得更远） ----------------
   数值、规矩跟竞技场一样（beike.js 的 LANCE_DEF）。枪尖看的是怪的身子边上离他多远，个子大的怪不占便宜；同一个怪 1.2 秒最多被推开一次，不然普通怪一直动不了 */
function lanceKit(char, A) {
  const D = lanceOf({ char }); let ult = 0, at = -9, cleared = -1, said = -9;
  const last = () => (A.m().b_city ? D.ultT + 3 : D.ultT), k = () => (ult > 0 ? D.ultR : 1), grow = () => growK(ult, A.P().anim - at);
  const T = () => { const m = A.m(); return { ...D, tipAt: m.b_long ? 0.58 : D.tipAt, tip: m.b_line ? D.tip * 2 : D.tip, rush: m.b_road ? D.rush + 90 : D.rush, reach: m.b_long ? Object.fromEntries(Object.entries(D.reach).map(([n, v]) => [n, v * 1.15])) : D.reach }; };
  const tip = (f) => { const P = A.P(); if (P.st !== "attack" || !P.M || !P.hitSet || !P.hitSet.has(f)) return false; return atTip(T(), Math.abs(f.x - P.x) - Math.max(0, f.w / 2 - 16), segOf(P.M, P.hitIdx).rx, k()); };
  return {
    tune(name, R) {
      const q = T(); if (name === "l4") return { ...R, rx: q.reach.l2 * k(), ry: 74, dmg: R.dmg * 0.8 };
      const M = lanceTable(name, R, q, k()); return name === "l3" && A.m().b_road ? { ...M, halt: false, through: true, a1: 0.34, t: 0.52 } : M; /* 天赋·路要通 */
    },
    dmg: () => (ult > 0 ? D.ultK : 1),
    noEn: () => ult > 0, /* 城还在的几秒不攒大招 */
    boost: (f) => (tip(f) ? 1 + T().tip : 1),
    melee(f) {
      if (!tip(f)) return; const P = A.P(), d = Math.sign(f.x - P.x) || P.face, x = f.x - d * f.w * 0.3, y = f.y - f.h * 0.55; sfx.lance("tip");
      A.S().parts.push({ tip: true, kite: !!P._kite, dir: d, x, y, vx: 0, vy: 0, g: 0, life: 0.26, max: 0.26, col: "#ffc46a" }); if (P.anim - said > 2.4) { said = P.anim; A.text(f.x, f.y - f.h - 40, "枪尖", "#ffc46a"); }
      if (f.st !== "dead" && !f.solidHit && P.move !== "heavy" && !(f._lanceAt > P.anim)) { f._lanceAt = P.anim + 1.2; A.knock(f, A.m().b_line ? 380 : 210, 0, d, false); }
    },
    kill() { const P = A.P(); if (A.m().b_grain && P.st === "attack" && P.hp > 0 && P.hp < P.max) { P.hp = Math.min(P.max, P.hp + 3); A.text(P.x, P.y - 118, "+3", "#90ffc1"); } }, /* 天赋·粮食够不够 */
    hurt: (dmg) => Math.max(1, Math.round(ult > 0 && A.m().b_city ? dmg * 0.75 : dmg)),
    skill() {
      const P = A.P(), S = A.S(); if (S.over || P.en < 100 || ult > 0 || ["hurt", "skill", "aim"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; ult = last(); at = P.anim; S.flash = 0.12; S.shake = Math.max(S.shake, 7); sfx.skill(char.id); A.text(P.x, P.y - 138, char.skill.name, char.colors.glow, true);
      if (!P._kite) A.burst(P.x, P.y - 45, "#ffc46a", 20, 240); A.B().ult(); return true;
    },
    tick(dt) {
      const P = A.P(); if (ult > 0) { ult = P.hp > 0 ? Math.max(0, ult - dt) : 0; if (!(ult > 0) && P.hp > 0) A.text(P.x, P.y - 118, "灯暗了", "#ebdec8"); }
      if (A.m().b_clear && P.st === "attack" && P.move === "heavy" && P.M && P.M.hits && P.t >= P.M.hits[1] && cleared !== P.act) { cleared = P.act; A.B().shoot({ k: "blade", x: P.x + P.face * 70, y: P.y - 42, dx: P.face, dy: 0, v: 860, dmg: A.ATK() * 1.5, r: 36, life: 0.6, pierce: 99, kb: 120, col: "#ffc46a", s: 1.2 }); } /* 天赋·再清一遍 */
    },
    rig: () => ({ win: grow() }),
    kite: () => { const q = T(); return { ult, max: last(), grow: grow(), r0: q.reach.l1 * q.tipAt, r1: q.reach.l1 * D.ultR, ry: 0.13 }; }, /* 皮肤「纸鸢」要看的 */
    drawUnder(ctx, cam) { const P = A.P(), g = grow(), q = T(); if (!(g > 0) || P.hp <= 0 || P._kite) return; drawCity(ctx, P.x - cam, P.y, P.anim, g); drawReach(ctx, P.x - cam, P.y, q.reach.l1 * q.tipAt, q.reach.l1 * D.ultR, P.anim, g); },
    hud(ctx, x, y) { if (ult > 0) bar(ctx, x, y, 110, ult / last(), "#ffc46a", `城还在 ${ult.toFixed(1)}`); }
  };
}

/* ---------------- 梅墨：普攻打中记一页；重击 落笔（书页换成 5 秒多打）；大招 凭记忆重写（最近几秒掉的血写成护盾） ----------------
   闯关里只有自己。掉的血每帧看一次血量记下来（被盾挡掉的不算）；护盾是叠层盾，怪没有真伤，也没有破魔。 */
/* 霍纳（站出来的人）：数值、规矩都跟竞技场一样（huona.js 的 NOTCH_DEF）：打中两下刻一道，站在旗子圈里一下刻一道，挨打掉一道。打怪这边多一条：打倒一个也算一下，打倒精英、首领直接刻一道 */
function notchKit(char, A) {
  const D = notchOf({ char });
  let n = 0, got = 0, gate = 0, cd = 0, ult = 0, at = -9, flag = null, act = -1, wins = 0, swung = -1;
  const max = () => (A.m().h_more ? D.max + 2 : D.max), life = () => (A.m().h_land ? D.flagT * 2 : D.flagT), wide = () => (A.m().h_land ? D.flagR * 1.5 : D.flagR);
  const eff = () => n * (ult > 0 ? D.ultK : 1), me = () => ({ char, notch: { n, ultT: ult } });
  const inside = () => { const P = A.P(); return !!flag && !flag.back && Math.abs(P.x - flag.x) < wide() && Math.abs(P.y - flag.y) < 210; };
  function cut(k = 1) { /* 刻一道（几道） */
    const P = A.P(); if (n >= max() || P.hp <= 0) return; n = Math.min(max(), n + k); at = P.anim; sfx.notch("cut"); A.text(P.x, P.y - 118, n >= max() ? "刻满了" : `刻痕 ${n}`, n >= max() ? "#ffd98a" : "#ff8a62", n >= max());
  }
  const count = (k) => { if (n >= max()) return; got += k; if (got >= need()) { got = 0; cut(); } };
  const need = () => (inside() ? D.ringHits : D.hits), home = () => { flag = null; cd = A.cd(D.flagCd); };
  return {
    mv: (name) => (name === "heavy" || name === "pull" || name === "stand" ? notchMv(me(), name) : null),
    tune: (name, R) => { const M = notchMv(me(), name === "l4" ? "l1" : name, R); return name === "l4" ? { ...M, t: R.t, a0: R.a0, a1: R.a1, rx: R.rx, dmg: R.dmg * 0.8 } : M; },
    dmg: () => (1 + D.dmg * eff()) * (1 + wins * 0.03),
    noEn: () => ult > 0, /* 站出来的几秒不攒大招 */
    start(name, M) { if (name === "pull" && flag && !flag.back) { flag.back = { t: 0, x: flag.x, y: flag.y }; sfx.notch("pull"); } return M; },
    heavy() { /* 旗在背上就插，插着就拔；还没好就照常普攻 */
      const P = A.P(); if (P.st === "attack" && ["heavy", "pull", "stand"].includes(P.move)) return true; if (!A.canAct() && P.st !== "attack") return true;
      if (flag && !flag.back) { if (P.ground) A.startMove("pull"); else A.attack(); return true; }
      if (cd > 0 || !P.ground) { if (cd > 0) A.text(P.x, P.y - 118, `插旗 ${cd.toFixed(1)}`, "#d8cdb8"); A.attack(); return true; }
      A.startMove("heavy"); return true;
    },
    swing(M) { /* 挥出去的那一刻 */
      const P = A.P(), S = A.S();
      if (M.plant) { flag = { x: clamp(P.x + P.face * 40, 30, A.WORLD() - 30), y: P.y, t: 0, back: null }; sfx.notch("plant"); S.shake = Math.max(S.shake, 6); const v = Math.round(P.max * D.shield); A.setBase(P, v, life()); A.text(P.x, P.y - 138, "护盾 +" + v, "#e9f2ff", true); }
      else if (M.pull) { home(); S.shake = Math.max(S.shake, 6); }
      else if (M.stand) { if (n < max()) { n = max(); at = P.anim; } got = 0; ult = A.m().h_say ? D.ultT + 4 : D.ultT; S.shake = Math.max(S.shake, 10); A.text(P.x, P.y - 118, "刻满了", "#ffd98a", true); }
      else if (A.m().h_iron && n >= max() && swung !== P.act) { swung = P.act; A.B().shoot({ k: "blade", x: P.x + P.face * 60, y: P.y - 46, dx: P.face, dy: 0, v: 820, dmg: A.ATK() * 1.1, r: 32, life: 0.5, pierce: 99, kb: 60, col: "#ff8a62", s: 1 }); } /* 天赋·铁与血 */
    },
    melee(f, M) { const P = A.P(); void f; if (P.act === act || M.plant || M.pull || M.stand) return; act = P.act; count(1); },
    kill(f) { const P = A.P(); if (f.elite || f.type === "boss") { if (!(A.m().h_win && P.hp > 0)) return cut(); P.hp = Math.min(P.max, P.hp + Math.round(P.max * 0.08)); if (wins < 10) { wins++; A.text(P.x, P.y - 138, `好胜 攻击 +${wins * 3}%`, "#ffd98a", true); } cut(max()); } else count(1); }, /* 天赋·好胜：打赢硬的，一次刻满 */
    hurt(dmg) {
      const P = A.P(), own = inside(); if (own && A.m().h_hold) dmg *= 0.7; /* 天赋·一步不退 */
      if (!own && !(ult > 0) && dmg > 0) { got = 0; if (n > 0 && !(gate > 0)) { gate = D.gate; n--; at = P.anim; A.text(P.x, P.y - 118, "刻痕 -1", "#e6d7cd"); } }
      return Math.max(1, Math.round(dmg));
    },
    armored: () => { const P = A.P(); return P.st === "attack" && P.move === "stand" && P.t <= P.M.a1; }, /* 往前那一步打不断 */
    skill() {
      const P = A.P(), S = A.S(); if (S.over || P.en < 100 || ["hurt", "skill", "aim", "dodge", "plunge"].includes(P.st) || (P.st === "attack" && P.move === "stand")) return true;
      P.en -= 100; P.ultAt = P.anim; S.flash = 0.12; sfx.skill(char.id); A.text(P.x, P.y - 138, char.skill.name, char.colors.glow, true); A.startMove("stand"); P.enDone = true; P.inv = Math.max(P.inv, 0.3); A.B().ult(); return true;
    },
    newMap() { flag = null; },
    tick(dt) {
      const P = A.P(); gate = Math.max(0, gate - dt); cd = Math.max(0, cd - dt);
      if (flag) { flag.t += dt; if (flag.back) { flag.back.t += dt; if (flag.back.t > 0.24) home(); } else if (flag.t >= life()) { flag.back = { t: 0, x: flag.x, y: flag.y }; sfx.notch("pull"); } }
      if (A.m().h_hold && P.hp > 0 && inside()) P.hp = Math.min(P.max, P.hp + P.max * 0.01 * dt);
      if (ult > 0) { ult = Math.max(0, ult - dt); if (!(ult > 0)) { n = A.m().h_say ? Math.ceil(n / 2) : 0; got = 0; at = P.anim; A.text(P.x, P.y - 118, A.m().h_say ? "还没说完" : "话说完了", "#e6d7cd"); } } /* 天赋·话还没说完 */
    },
    rig: () => ({ win: Math.min(5, n), flag: flagAt({ st: A.P().st, move: A.P().move, t: A.P().t, M: A.P().M, notch: { flag } }) }),
    voyage: () => ({ n: Math.min(5, n), ultT: ult, flag, left: flag ? clamp(1 - flag.t / life(), 0, 1) : 0, R: wide(), ry: 0.13, on: inside(), foe: false }), /* 皮肤「远航」要看的 */
    drawUnder(ctx, cam) {
      const P = A.P(); if (P._voyage) return; /* 「远航」自己画船和甲板 */ if (flag) { if (!flag.back) drawGround(ctx, flag.x - cam, flag.y, wide(), P.anim, { k: clamp(flag.t / 0.2, 0, 1), left: 1 - flag.t / life(), on: inside() }); drawPlanted(ctx, flag, P.anim, Math.min(5, n), [P.x, P.y - 50], cam); }
      if (ult > 0 && P.hp > 0) drawStand(ctx, P.x - cam, P.y, P.anim, ult, char.colors.glow, false);
    },
    drawOver(ctx, cam) { const P = A.P(); if (ult > 0 && P.hp > 0 && !P._voyage) drawStand(ctx, P.x - cam, P.y, P.anim, ult, char.colors.glow, true); },
    hud(ctx, x, y) { /* 左上角：几道刻痕、旗、站出来 */
      const P = A.P(); ctx.save(); ctx.fillStyle = "rgba(12,10,26,0.72)"; ctx.fillRect(x, y, 11 * max() + 10, 18); drawCuts(ctx, x + 5 + 11 * max() / 2, y + 4.5, n, max(), { h: 9, gap: 11, at: P.anim - at, hot: ult > 0, half: got / need() });
      const t = ult > 0 ? `站出来 ${ult.toFixed(1)}` : flag && !flag.back ? `${inside() ? "守着旗" : "旗"} ${Math.max(0, life() - flag.t).toFixed(1)}` : cd > 0 ? `插旗 ${cd.toFixed(1)}` : "旗在背上"; ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = ult > 0 ? "#ffd98a" : flag ? "#ffb08a" : "#cfc9e6"; ctx.fillText(t + (wins ? ` · 好胜 +${wins * 3}%` : ""), x + 11 * max() + 18, y + 13); ctx.restore();
    }
  };
}
function scribeKit(char, A) {
  const K = scribeOf({ char }), W = { char };
  let n = 0, act = -1, pageAt = -9, penT = 0, penK = 0, log = [], last = null, sh = null, shV = 0, sh0 = 5, soak = 0;
  const max = () => (A.m().s_thick ? 8 : K.pageMax), back = () => (A.m().s_long ? 6 : K.back), cap = () => (A.m().s_long ? 0.6 : K.cap);
  const page = () => { const P = A.P(); if (n >= max() || P.hp <= 0) return; n++; pageAt = P.anim; if (n === max()) A.text(P.x, P.y - 118, "写满了", char.colors.glow); };
  const lost = () => { const P = A.P(); let v = 0; for (const [t, d] of log) if (P.anim - t <= back()) v += d; return v; };
  return {
    tune: (name, R) => (name === "l4" ? { ...scribeMv(W, name, R), dmg: R.dmg * 0.8 } : scribeMv(W, name, R)),
    dmg: () => (penT > 0 ? 1 + penK : 1),
    start(name, M) { /* 落笔：出手那一刻用光书页，这一笔自己也算 */
      const P = A.P(); if (name !== "heavy" || !(n > 0)) return M;
      const k = K.per * n; penK = penT > 0 ? Math.max(penK, k) : k; penT = K.buffT; A.text(P.x, P.y - 118, `落笔 伤害 +${Math.round(k * 100)}%`, char.colors.glow, true);
      if (A.m().s_press) A.B().boom(P.x + P.face * 50, P.y - 30, 150, A.ATK() * (0.8 + 0.7 * n), { col: "#c8d2ff", kb: 260 }); /* 天赋·力透纸背 */
      n = 0; return M;
    },
    melee(f, M) { const P = A.P(); void f; void M; if (P.act === act || P.move === "heavy") return; act = P.act; page(); },
    hurt(dmg) { const k = A.m().s_note ? 1 - 0.03 * n : 1; if (A.m().s_note) page(); return Math.max(1, Math.round(dmg * k)); }, /* 天赋·亲眼所见 */
    skill() {
      const P = A.P(), S = A.S(); if (S.over || P.en < 100 || sh || ["hurt", "skill", "aim"].includes(P.st)) return true;
      const v = Math.min(Math.round(P.max * cap()), Math.round(lost() * K.turn));
      P.en -= 100; P.ultAt = P.anim; S.flash = 0.1; S.shake = Math.max(S.shake, 5); sfx.skill(char.id); A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true);
      if (v < 1) A.text(P.x, P.y - 108, "没掉过血，写不出盾", "#d8dcf0"); else { A.addLayer(P, v, K.shieldT); sh = P.layers[P.layers.length - 1]; shV = v; sh0 = K.shieldT; soak = 0; log = []; A.text(P.x, P.y - 108, `护盾 +${v}`, "#c8d2ff", true); }
      if (!P._shadow) A.burst(P.x, P.y - 45, char.colors.glow, 18, 200); A.B().ult(); return true;
    },
    tick(dt) {
      const P = A.P(); if (last != null && P.hp < last) log.push([P.anim, last - P.hp]); last = P.hp; while (log.length && P.anim - log[0][0] > 8) log.shift();
      if (penT > 0) penT = Math.max(0, penT - dt);
      if (A.m().s_dry && P.st === "attack" && P.move === "l3" && P.t >= P.M.a0 && P.wvAct !== P.act) { P.wvAct = P.act; A.B().shoot({ k: "blade", x: P.x + P.face * 50, y: P.y - 46, dx: P.face, dy: 0, v: 760, dmg: A.ATK() * 1.5, r: 32, life: 0.55, pierce: 99, kb: 70, col: "#9fb0f0", s: 1 }); page(); } /* 天赋·飞白 */
      if (sh) { if ((P.layers || []).includes(sh)) { soak += Math.max(0, shV - sh.v); shV = sh.v; } else { sh = null; if (A.m().s_ash && P.hp > 0) { A.B().boom(P.x, P.y - 45, 190, A.ATK() * 3 + soak * 2, { col: "#ff9a5c", kb: 300 }); A.text(P.x, P.y - 132, "烧不掉的书", "#ffc79a", true); } } } /* 天赋·烧不掉的书 */
    },
    rig: () => ({ pow: A.P().st === "attack" && A.P().move === "heavy" && penT > 0 }), hot: () => A.P().st === "attack" && A.P().move === "heavy" && penT > 0,
    shadow: () => ({ pages: n, max: max(), penT, penK, wrapT: sh ? sh.t : 0, back: back(), near: A.near(), boss: A.lord(), won: A.cleared() }), /* 皮肤「皮影戏」要看的 */
    look: () => { const P = A.P(); return { x: P.x, y: P.y, face: P.face, C: char.colors, troupe: P._shadow, rush: P._shadow && P.shadowfx ? P.shadowfx.rush : null, per: K.per, buffT: K.buffT, anim: P.anim, pages: n, max: max(), pageAt, penT, penK, rewriteT: sh ? sh.t : 0, rewriteT0: sh0 }; },
    drawUnder(ctx, cam) { if (A.P().hp > 0) { const s = this.look(); drawScribe(ctx, { ...s, x: s.x - cam }, false); } },
    drawOver(ctx, cam) { if (A.P().hp > 0) { const s = this.look(); drawScribe(ctx, { ...s, x: s.x - cam }, true); } },
    hud(ctx, x, y) { const v = Math.min(Math.round(A.P().max * cap()), Math.round(lost() * K.turn)); bar(ctx, x, y, 110, n / max(), char.colors.glow, `书页 ${n}/${max()}${penT > 0 ? ` · 落笔 ${penT.toFixed(1)}` : ""}${sh ? ` · 重写 ${sh.t.toFixed(1)}` : v > 0 ? ` · 能写盾 ${v}` : ""}`); }
  };
}

/* ---------------- 喜灵：普攻 光球（飞和弹在 game.js 的 fireArrow / flyOn）；重击 留杖、换位；大招 哄堂大笑；被动 百衲衣 ----------------
   数值和画法在 xiling.js。J 挂在 P.joy 上，画人的地方靠它知道拐杖在不在手里。 */
function joyKit(char, A) {
  const D = joyOf(char), COL = char.colors.glow, hit = hitter(A), EMPTY = new Set();
  const J = { cane: null, cd: 0, robe: 0, two: 0, quick: 0, hold: 0, rush: 0, robeT: 1, wrap: null, trails: [], rings: [], aim: null, nth: 0, saved: -1 };
  const nap = (k, dt) => { J[k] = Math.max(0, J[k] - dt); };
  const free = (P) => freeSt(P) || P.st === "attack" || P.st === "dodge" || P.st === "land" || P.st === "plunge";
  const held = () => dir8(A.input, A.P().y >= A.GROUND() - 1); /* 按着的方向；没按 = null */
  /* 往 d 走 dist；没按方向时那边是墙，就换另一边 */
  function reach(d, dist, own) { const P = A.P(), far = (q) => Math.hypot(q.x - P.x, q.y - P.y); let q = A.hop(d[0], d[1], dist); if (!own && far(q) < dist * 0.4) { const b = A.hop(-d[0], d[1], dist); if (far(b) > far(q)) q = b; } return q; }
  function put(q) { /* 人放到新地方 */
    const P = A.P(); P.act = (P.act || 0) + 1; Object.assign(P, { x: q.x, y: q.y, vx: 0, vy: 0, ground: !!q.ground, st: q.ground ? "idle" : "jump", t: 0, move: null, M: null, queued: false, buf: null, climb: null, lungeT: 0, lg: null, dropT: 0 });
    if (q.ground) { P.jumps = 0; P.airDash = false; P.airLeap = false; } J.rush = 0.4;
  }
  function trail(a, b) { J.trails.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, t: 0, T: 0.32 }); }
  function plant(a, t) { /* 拐杖留在 a */
    const m = A.m(); if (J.cane) A.burst(J.cane.x, J.cane.y - 40, "#c99a5c", 8, 120, 0);
    J.cane = { x: a.x, y: a.y, face: a.face, air: !a.ground, t: 0, T: t, gap: 0.3, swaps: D.swaps + (m.j_quick ? 1 : 0) };
  }
  const here = () => { const P = A.P(); return { x: P.x, y: P.y, ground: P.ground, face: P.face }; };
  const moved = () => { /* 天赋：瞬移、换位以后 */ const m = A.m(), P = A.P(); if (m.j_quick) J.quick = 3; if (m.retreat) P.dblShot = true; };
  const look = () => { const P = A.P(), T = A.nearFoe(700, true); if (T) P.face = Math.sign(T.x - P.x) || P.face; };
  function blink() { /* 留杖：闪走，拐杖留在原地 */
    const P = A.P(); let d = held(); const own = !!d;
    if (!d) { const m = A.aimed(), T = m ? null : A.nearFoe(700, true); d = [m && Math.abs(m[0]) > 0.2 ? -Math.sign(m[0]) : T ? Math.sign(P.x - T.x) || -P.face : -P.face, 0]; } /* 没按方向：拖着瞄就往反方向，不然离最近的怪远一点 */
    A.flush(); const a = here(), q = reach(d, D.blink, own); plant(a, D.caneT); J.cd = A.cd(D.caneCd); J.hold = HOLD_T; put(q); trail(a, q); look();
    P.inv = Math.max(P.inv, 0.2); J.hv = (J.hv || 0) + 1; sfx.joy("blink"); moved(); A.B().heavy({ force: true, x: a.x, y: a.y });
  }
  function swap() { /* 换位：人和拐杖对调，下一下普攻两颗光球 */
    const P = A.P(), c = J.cane; A.flush(); const a = here(), to = { x: c.x, y: c.y, ground: !c.air };
    c.swaps--; Object.assign(c, { x: a.x, y: a.y, face: a.face, air: !a.ground, t: Math.min(c.t, c.T - 2) }); put(to); trail(a, to); look(); /* 换完至少还插两秒 */
    J.two = D.twoT; J.hold = HOLD_T; P.inv = Math.max(P.inv, 0.2); J.hv = (J.hv || 0) + 1; sfx.joy("swap"); A.text(P.x, P.y - 118, A.m().j_two ? "换位 · 下一下三颗" : "换位 · 下一下两颗", COL); moved(); A.B().heavy({ force: true });
  }
  function laugh(f, sec) { /* 笑得停下来；首领笑不停，只会慢一阵 */
    if (f.st === "dead" || f.type === "feast") return; A.B().stun(f, sec); f.dizT = 0; f.laughT = Math.max(f.laughT || 0, sec); f.laughN = f.laughN || Math.random() * 9;
  }
  /* 笑会传染（天赋）：被光球打中憋一次，憋满三次笑出声：炸一下、停一下，旁边的跟着憋一次 */
  function giggle(f, seen = new Set()) {
    if (f.st === "dead" || f.type === "feast" || seen.has(f) || (f.laughT > 0 && f.st === "hurt")) return; f.gig = (f.gig || 0) + 1; if (f.gig < 3) return;
    f.gig = 0; seen.add(f); const big = f.type === "boss" || f.kind === "weiyuan", y = f.y - f.h / 2; sfx.joy("giggle");
    hit(f, A.ATK() * (big ? 3.2 : 2), { heavy: true, cc: false }); laugh(f, 1.2); J.rings.push({ x: f.x, y, R: 78, t: 0, T: 0.35 }); A.text(f.x, f.y - f.h - 30, "笑出声", COL, true);
    if (seen.size < 8) for (const o of alive(A.S())) if (o !== f && Math.abs(o.x - f.x) < 170 && Math.abs(o.y - f.y) < 130) giggle(o, seen);
  }
  /* 大招落在哪：手指拖、摇杆推 = 方向加远近；方向键 = 光标自己走过去；都没碰 = 挑人最多的地方 */
  function crowd() {
    const P = A.P(), L = alive(A.S()).filter((f) => Math.hypot(f.x - P.x, f.y - P.y) < D.range); let best = null, bn = 0;
    for (const f of L) { let n = 0; for (const o of L) if (Math.hypot(o.x - f.x, o.y - f.y) < D.laughR) n += o.type === "boss" ? 2 : 1; n -= Math.abs(f.x - P.x) / 4000; if (n > bn) { bn = n; best = f; } }
    return best ? { x: best.x, y: Math.min(A.GROUND(), best.fly ? best.y + 40 : best.y) } : { x: P.x + P.face * D.range * 0.7, y: P.y };
  }
  function aiming() {
    const P = A.P(), S = A.S(), q = A.input, now = performance.now(), a = J.aim || (J.aim = { ...crowd(), at: now }), dt = Math.min(0.05, (now - a.at) / 1000); a.at = now;
    const v = S.aimVec && Math.hypot(S.aimVec[0], S.aimVec[1]) >= 0.3 ? S.aimVec : null, st = Math.hypot(q.ax || 0, q.ay || 0) >= 0.3 ? [q.ax, q.ay] : null;
    if (v) { const k = D.range * (v[2] ?? 1); a.x = P.x + v[0] * k; a.y = P.y + v[1] * k; }
    else if (st) { const l = Math.max(1, Math.hypot(st[0], st[1])); a.x = P.x + st[0] / l * D.range; a.y = P.y + st[1] / l * D.range; }
    else { const kx = (q.right ? 1 : 0) - (q.left ? 1 : 0), ky = (q.down ? 1 : 0) - (q.up ? 1 : 0); a.x += kx * 760 * dt; a.y += ky * 760 * dt; }
    const dx = a.x - P.x, dy = a.y - P.y, l = Math.hypot(dx, dy), k = l > D.range ? D.range / l : 1; a.x = P.x + dx * k; a.y = Math.min(A.GROUND(), P.y + dy * k);
    const l2 = Math.hypot(a.x - P.x, a.y - P.y) || 1; a.to = A.hop((a.x - P.x) / l2, (a.y - P.y) / l2, l2, true); if (a.to.x !== P.x) P.face = Math.sign(a.to.x - P.x);
    return a;
  }
  const inRing = (q) => alive(A.S()).filter((f) => Math.hypot(Math.max(0, Math.abs(f.x - q.x) - f.w / 2), f.y - f.h / 2 - (q.y - 46)) < D.laughR);
  return {
    ready() { J.cd = 0; },
    haste: () => (J.quick > 0 ? 2 / 3 : 1), /* 天赋·乐此不疲 */
    wrapped: () => !!J.wrap && J.wrap.t < 0.52 && skinOf(char) === "winter", /* 「糖霜」：袋子装人的时候人不闪 */
    rig: () => { const P = A.P(), on = !!P._sled; return { bare: !!J.cane, sack: sackAway(J.wrap), candy: on ? P.candyfx : null, pose: on ? candyPose(P) : null }; }, /* sack：「糖霜」背上的袋子正忙着装人；pose：「糖霜」自己的姿势 */
    candy: () => ({ hv: J.hv || 0, ul: J.ul || 0, cane: !!J.cane, near: A.near(), boss: A.lord(), won: A.cleared() }), /* 皮肤「糖霜」要看的：留杖、换位几次，大招几次 */
    arrow() { /* 普攻丢几颗、光球什么样 */
      const m = A.m(); let n = 1; if (J.two > 0) { n = m.j_two ? 3 : 2; J.two = 0; } else if (m.j_two && ++J.nth % 4 === 0) n = 2;
      return { n, x: { orb: true, flat: true, spd: 880, r: 18, hop: D.hop, hopK: D.hopK, hopR: D.hopR } };
    },
    orbHit(a, f) { if (A.m().j_spread) giggle(f); },
    boost: (f) => (f.laughT > 0 && A.m().j_laugh ? 1.35 : 1), /* 天赋·前仰后合 */
    heavy(down) {
      const P = A.P(); if (!down || A.S().over || !free(P)) return true;
      if (J.cane && J.cane.swaps > 0) swap(); else if (J.cd <= 0) blink(); else A.attack();
      return true;
    },
    release() { /* 哄堂大笑 */
      const P = A.P(), S = A.S(), q = aiming().to, a = here(), m = A.m(), sec = D.laugh * (m.j_laugh ? 1.5 : 1); J.aim = null;
      plant(a, D.caneT); J.cd = Math.max(J.cd, 0.4); put(q); trail(a, q); P.en -= 100; P.ultAt = P.anim; P.inv = Math.max(P.inv, 0.6);
      S.flash = 0.2; S.shake = Math.max(S.shake, 9); sfx.skill(char.id); sfx.joy("laugh"); J.ul = (J.ul || 0) + 1;
      J.rings.push({ x: P.x, y: P.y - 46, R: D.laughR, t: 0, T: 0.6 }); A.burst(P.x, P.y - 46, COL, 30, 320, 0);
      const L = inRing(P); for (const f of L) { hit(f, A.ATK() * D.ult, { heavy: true, cc: false, dir: Math.sign(f.x - P.x) || P.face }); laugh(f, sec); }
      S.shots = S.shots.filter((s) => Math.hypot(s.x - P.x, s.y - (P.y - 46)) > D.laughR); /* 圈里飞着的弹也没了 */
      A.text(P.x, P.y - 130, L.length > 1 ? `${char.skill.name} · ${L.length} 个` : char.skill.name, COL, true); moved(); look(); A.B().ult();
    },
    hurt(dmg, fromX) { /* 百衲衣：挨打的那一下裹走 */
      const P = A.P(), S = A.S(); if (J.robe > 0 || !(dmg > 0) || S.over || P.st === "skill") return dmg;
      const d = held() || [Math.sign(P.x - (fromX ?? P.x - P.face)) || -P.face, 0], a = here(), q = reach(d, D.robeD, !!held()), was = P.st === "aim";
      J.robe = J.robeT = A.cd(A.m().j_sew ? D.robeCd * 0.6 : D.robeCd); put(q); if (was) { P.st = "aim"; J.aim = null; } look(); P.inv = Math.max(P.inv, 0.5);
      J.wrap = { x0: a.x, y0: a.y, x1: q.x, y1: q.y, a0: !a.ground, a1: !q.ground, t: 0 }; sfx.joy(skinOf(char) === "winter" ? "sack" : "robe"); A.text(a.x, a.y - 118, "百衲衣", "#f3e7c9", true);
      if (A.m().j_sew) { A.B().boom(a.x, a.y - 46, 130, A.ATK() * 2.4, { col: "#e8d9b0", kb: 260, up: 160 }); for (let i = 0; i < 10; i++) A.burst(a.x + rand(-20, 20), a.y - rand(10, 80), RAGS[i % 8], 2, 260); } /* 天赋·接着缝 */
      if (A.m().j_quick) J.quick = 3; return null;
    },
    fatal() { /* 天赋·看不透：拐杖插着的时候倒下的是拐杖，一夜一次 */
      const P = A.P(), S = A.S(), c = J.cane; if (!A.m().j_decoy || !c || J.saved === S.night) return false; J.saved = S.night;
      const a = here(); put({ x: c.x, y: c.y, ground: !c.air }); J.cane = null; J.cd = 0; P.hp = Math.max(1, Math.round(P.max * 0.4)); P.inv = 1.2; P.regen = 0; trail(a, P);
      for (let i = 0; i < 12; i++) A.burst(a.x + rand(-10, 10), a.y - rand(0, 70), "#a86d3a", 2, 240); A.text(P.x, P.y - 130, "看不透 · 倒下的是拐杖", COL, true); sfx.joy("swap"); return true;
    },
    lure(f) { /* 天赋·看不透：拐杖附近的怪朝拐杖去（人就在跟前的还是打人）。返回一个站在拐杖那儿的假人 */
      const c = J.cane, P = A.P(); if (!c || !A.m().j_decoy || f.type === "boss" || f.kind === "weiyuan" || Math.hypot(f.x - c.x, f.y - c.y) > 380 || Math.hypot(f.x - P.x, f.y - P.y) < 80) return null;
      const T = c.dummy || (c.dummy = { inv: 0, vx: 0, vy: 0, st: "idle", t: 0, hp: 1, max: 1, en: 0, barrier: 0, shield: 0, stand: () => { if (!(c.hitT > 0)) { c.hitT = 0.3; A.burst(c.x, c.y - 40, "#c99a5c", 6, 140); } } }); return Object.assign(T, { x: c.x, y: c.y, ground: !c.air, face: c.face, me: P });
    },
    tick(dt) {
      const P = A.P(), S = A.S(); P.joy = J; for (const k of ["cd", "robe", "two", "quick", "hold", "rush"]) nap(k, dt);
      popTick(J, dt); for (const t of J.trails) t.t += dt; J.trails = J.trails.filter((t) => t.t < t.T); for (const r of J.rings) r.t += dt; J.rings = J.rings.filter((r) => r.t < r.T); if (J.wrap && (J.wrap.t += dt) > WRAP_KEEP) J.wrap = null; if (J.wrap) sackStep(J.wrap, P.x, P.y);
      for (const f of S.foes) if (f.laughT > 0) { f.laughT -= dt; if (f.st !== "hurt" && f.type !== "boss" && f.kind !== "weiyuan") f.laughT = 0; }
      if (P.st === "aim") aiming(); else J.aim = null;
      const c = J.cane; if (!c) return; c.t += dt; c.gap -= dt; c.hitT = (c.hitT || 0) - dt; if (c.t >= c.T || P.hp <= 0) { J.cane = null; A.burst(c.x, c.y - 40, "#c99a5c", 10, 140, 0); return; }
      if (c.gap > 0) return; const [x, y] = caneHead(c), T = A.B().near(x, y, D.caneR, EMPTY); if (!T) return; /* 拐杖自己丢球 */
      const vx = T.x - x, vy = T.y - T.h / 2 - y, l = Math.hypot(vx, vy) || 1, m = A.m(); c.gap = D.caneGap; c.face = Math.sign(vx) || c.face;
      S.arrows.push({ x, y, dx: vx / l, dy: vy / l, spd: 760, dist: 0, range: 760, r: 18, home: T, dmg: A.ATK() * 1.56 * D.caneDmg, kb: 0, up: 0, cc: false, noEn: true, hit: new Set(), orb: true, flat: true, size: 8.5, hop: D.hop, hopK: D.hopK, hopR: D.hopR, bounce: !!m.bounce, pn: m.pierce || 0 }); sfx.shoot(char.id, "orb2");
    },
    newMap() { J.cane = null; J.wrap = null; J.trails = []; J.rings = []; J.aim = null; },
    cam(W, t) { /* 镜头。瞄大招：往落点那边挪，落点至少离屏幕边一截（手机竖着拿，半个屏幕还没有大招远）；瞬移完：跟得快一点 */
      const q = J.aim && J.aim.to, m = Math.min(180, W * 0.32); return q ? [clamp(t, q.x - W + m, q.x - m), 9] : J.rush > 0 ? [t, 12] : null;
    },
    place() { const w = J.wrap; if (!w) return null; const P = A.P(), up = skinOf(char) === "winter" ? sackHop(w) : 0; return w.t >= WRAP_IN + 0.1 ? (up > 0 ? { x: P.x, y: P.y - up } : null) : w.t < WRAP_IN ? { x: w.x0, y: w.y0 } : { x: w.x1, y: w.y1, hide: true }; },
    drawUnder(ctx, cam) { const c = J.cane, P = A.P(); if (c) drawCane(ctx, c.x - cam, c.y, P.anim, { face: c.face, left: 1 - c.t / c.T, th: skinOf(char), ball: 1 - Math.max(0, c.gap) / D.caneGap, air: c.air, born: c.t, swap: c.swaps > 0, gone: clamp((c.t - c.T + 0.3) / 0.3, 0, 1) }); },
    drawOver(ctx, cam) {
      const S = A.S(), at = (q) => ({ ...q, x0: q.x0 - cam, x1: q.x1 - cam, xp: q.xp == null ? null : q.xp - cam }); for (const r of J.rings) drawBurst(ctx, r.x - cam, r.y, r.R, r.t / r.T, skinOf(char)); for (const t of J.trails) drawBlink(ctx, at(t), skinOf(char)); if (J.wrap) drawWrap(ctx, at(J.wrap), skinOf(char), { x: A.P().x - cam, y: A.P().y, face: A.P().face }); drawPops(ctx, J, cam);
      for (const f of S.foes) { if (f.st === "dead" || f.under) continue; if (f.laughT > 0) drawLaugh(ctx, f.x - cam, f.y - f.h - 6, S.time + (f.laughN || 0), Math.min(1, f.laughT * 3), f.h > 100 ? 1.35 : 1, skinOf(char));
        else if (f.gig > 0) { ctx.save(); ctx.textAlign = "center"; ctx.font = "bold 11px 'Songti SC','Noto Serif SC',serif"; ctx.fillStyle = "#ffe38a"; ctx.globalAlpha = 0.85; ctx.fillText("噗".repeat(f.gig), f.x - cam, f.y - f.h - 14); ctx.restore(); } }
    },
    drawAim(ctx, cam) { const P = A.P(), a = J.aim || aiming(), q = a.to; ctx.fillStyle = "rgba(8,6,20,0.45)"; ctx.fillRect(-20, -3000, 9000, 6000); drawAimSpot(ctx, P.x - cam, P.y, q.x - cam, q.y, D.laughR, D.range, performance.now() / 1000, inRing(q).length, skinOf(char)); },
    hud(ctx, x, y) {
      const c = J.cane, two = J.two > 0 ? (A.m().j_two ? " · 三颗" : " · 两颗") : ""; /* 分两行写：手机竖着拿，一行太长会钻到「加速」按钮底下 */
      if (c) bar(ctx, x, y, 110, 1 - c.t / c.T, COL, `拐杖 ${(c.T - c.t).toFixed(1)}${two || (c.swaps > 0 ? " · 可换位" : "")}`);
      else bar(ctx, x, y, 110, 1 - J.cd / Math.max(0.1, A.cd(D.caneCd)), COL, (J.cd > 0 ? "留杖 " + J.cd.toFixed(1) : "留杖好了") + two);
      bar(ctx, x, y + 15, 110, 1 - J.robe / Math.max(0.1, J.robeT), "#f3e7c9", J.robe > 0 ? "百衲衣 " + J.robe.toFixed(1) : "百衲衣好了");
    }
  };
}

/* 洛因（办学堂的人）：规矩跟竞技场一样（luoyin.js 的 PURSE_DEF），钱一共就那么多：袋子里、飞着、地上、欠在怪身上。怪踩到钱就捡走，挂上「欠账」；打倒了，钱从身上掉出来。
   学堂里怪一抬手就挨一记粉笔头，手上的招被打断；首领打不断，只掉血。 */
function purseKit(char, A) {
  const D = purseOf({ char }), COL = char.colors.glow, hit = hitter(A), RICH = 3;
  let n = D.max, out = 0, land = [], back = [], cd = 0, at = -9, klass = null, tip = -9;
  const max = () => D.max + (A.m().l_rich ? 8 : 0); let cap = D.max;
  const owed = () => { let k = 0; for (const f of A.S().foes) if (f.st !== "dead" && f.owe > 0) k += f.owe; return k; };
  const get = () => { const P = A.P(); n = Math.min(max(), n + 1); at = P.anim; sfx.purse("pick"); if (A.m().l_save && P.hp > 0) P.hp = Math.min(P.max, P.hp + P.max * 0.004); }; /* 天赋·一枚也不能少 */
  const drop = (x, y, vx = 0, vy = -170, kind = undefined) => land.push({ x: clamp(x, 26, A.WORLD() - 26), y: Math.min(y, A.GROUND() - 4), vx, vy, t: 0, on: false, kind });
  const toll = (f, k, c, dir) => { /* 一枚打在怪身上：同一次收账里越往后越轻 */
    const i = c.hurt.get(f) || 0; c.hurt.set(f, i + 1); return hit(f, A.ATK() * k * 2 * Math.pow(D.fade, i) * (c.rich ? 2 : 1), { kb: c.rip === f && !i ? 180 : 0, up: 0, dir, cc: c.rip === f && !i, heavy: 2 }); };
  function call() {
    const S = A.S(), hurt = new Map(); cd = A.cd(D.callCd); sfx.purse("call"); S.shake = Math.max(S.shake, 4);
    for (const c of land) back.push({ x: c.x, y: c.y - 6, kind: c.kind, v: 280 + rand(0, 120), t: 0, hit: new Set(), hurt, rich: A.m().l_long && c.t > RICH }); land = [];
    for (const f of S.foes) if (f.owe > 0 && f.st !== "dead") { for (let i = 0; i < f.owe; i++) back.push({ x: f.x, y: f.y - f.h * 0.5 + (i - (f.owe - 1) / 2) * 11, v: 240, t: -i * 0.06, hit: new Set([f]), hurt, rip: f }); f.owe = 0; }
    if (A.m().retreat) A.P().dblShot = true; A.B().heavy({ force: true });
  }
  function teach(dt) {
    const S = A.S(), P = A.P(), q = klass; if (!q) return; q.t += dt; for (const c of q.chalk) c.t += dt; q.chalk = q.chalk.filter((c) => c.t < 0.3); if (q.t >= q.T + 0.35) { klass = null; return; } if (q.t < 0.15 || q.t >= q.T) return;
    for (const f of alive(S)) {
      const hot = f.st === "wind" || f.st === "atk" || f.st === "cast"; if (!hot) { f.hush = 0; continue; } if (f.hush || Math.abs(f.x - q.x) > q.R + f.w / 2 || Math.abs(f.y - q.y) > 260 || f.type === "feast") continue;
      f.hush = 1; const y = f.y - f.h * 0.8, dust = A.m().l_dust; q.chalk.push({ x: f.x, y, t: 0 }); sfx.purse("chalk"); A.text(f.x, f.y - f.h - 34, "不许动手", "#f6efe0");
      hit(f, A.ATK() * D.chalk * 2.6, { dir: Math.sign(f.x - q.x) || 1, cc: false }); A.B().stun(f, dust ? 1.1 : 0.6); if (dust) A.B().boom(f.x, y, 105, A.ATK() * 1.1, { col: "#fff8e6", kb: 60, up: 60 }); /* 天赋·粉笔灰 */
    }
  }
  return {
    ready() { cd = 0; },
    dry: () => n <= 0 && cd <= 0 && land.length + owed() > 0 && !alive(A.S()).some((f) => Math.abs(f.x - A.P().x) < f.w / 2 + 70 && Math.abs(f.y - A.P().y) < 90), /* 袋子空了、戒尺又够不着谁：点普攻就是收账 */
    low: () => n <= 1 && cd <= 0 && land.length + owed() > 0,
    mv: (name) => (name === "heavy" ? purseMv(D, name) : n <= 0 && /^(l[1-3]|air|dash)$/.test(name) ? purseMv(D, name, null, true) : null),
    arrow() { n--; out++; at = A.P().anim; return { n: 1, x: { coin: true, kind: kindOf(A.P().move), flat: true, spd: 920, r: 18, range: 640 } }; },
    land(a) { if (out <= 0 || a.dropped) return; a.dropped = true; out--; const h = a.hit.size > 0; drop(a.x + (h ? Math.sign(a.dx) * rand(10, 60) : 0), a.y, Math.sign(a.dx) * (h ? 50 : 90), -170, a.kind); }, /* 双箭多出来的那一枚不算数，落地就没了 */
    boost: (f) => (f.owe > 0 && A.m().l_debt ? 1.3 : 1), /* 天赋·连本带利 */
    heavy(down) {
      const P = A.P(), S = A.S(); if (!down || S.over) return true; if (P.st === "attack" && P.move === "heavy") return true; if (!A.canAct() && P.st !== "attack") return true;
      if (cd > 0 || !(land.length + owed())) { if (cd > 0 && P.anim > tip) { tip = P.anim + 0.6; A.text(P.x, P.y - 118, `收账 ${cd.toFixed(1)}`, "#e8cfa0"); } A.attack(); return true; }
      A.flush(); A.startMove("heavy"); return true;
    },
    swing(M) { if (M.call) call(); },
    kill(f) { if (f.owe > 0) { for (let i = 0; i < f.owe; i++) drop(f.x + (i - 1) * 14, f.y - f.h * 0.5, (i - 1) * 70 + rand(-30, 30), -210); f.owe = 0; } },
    skill() {
      const P = A.P(), S = A.S(); if (S.over || P.en < 100 || ["hurt", "skill", "aim", "dodge", "plunge"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; S.flash = 0.12; S.shake = Math.max(S.shake, 7); sfx.skill(char.id); sfx.purse("bell"); A.text(P.x, P.y - 138, char.skill.name, COL, true); P.inv = Math.max(P.inv, 0.3);
      klass = { x: P.x, y: surfaceAt(A, P.x, P.y), t: 0, T: A.m().l_late ? D.classT + 4 : D.classT, R: D.classR * (A.m().l_late ? 1.4 : 1), chalk: [] }; for (const f of S.foes) f.hush = 0; A.B().ult(); return true; /* 天赋·拖堂 */
    },
    newMap() { land = []; back = []; out = 0; n = max(); klass = null; for (const f of A.S().foes) f.owe = 0; },
    tick(dt) {
      const P = A.P(), S = A.S(); cd = Math.max(0, cd - dt); if (cap !== max()) { n += max() - cap; cap = max(); } teach(dt);
      const L = alive(S).filter((f) => !f.fly && f.type !== "feast" && !(f.owe >= D.owe));
      land = land.filter((c) => {
        c.t += dt; if (!c.on) { c.vy += 1500 * dt; const y0 = c.y; c.x = clamp(c.x + c.vx * dt, 26, A.WORLD() - 26); c.y += c.vy * dt; const g = surfaceAt(A, c.x, y0); if (c.vy > 0 && c.y >= g - 3) { c.y = g - 3; if (c.vy > 260 && !c.hop) { c.hop = true; c.vy *= -0.32; c.vx *= 0.5; } else c.on = true; } return true; }
        if (c.t < 0.35) return true; if (P.hp > 0 && Math.abs(P.x - c.x) < D.pick + 6 && P.y > c.y - 16 && P.y - 84 < c.y) { get(); return false; }
        for (const f of L) if (!(f.owe >= D.owe) && Math.abs(f.x - c.x) < f.w / 2 + 6 && Math.abs(f.y - c.y) < 26) { f.owe = (f.owe || 0) + 1; f.hp = Math.min(f.maxHp || f.hp, f.hp + (f.maxHp || 0) * 0.01); sfx.purse("owe"); return false; }
        return true;
      });
      back = back.filter((c) => {
        c.t += dt; if (c.t < 0) { if (c.rip.st !== "dead") c.x = c.rip.x; return true; }
        if (c.rip && !c.done) { c.done = true; if (c.rip.st !== "dead") { toll(c.rip, D.oweDmg, c, Math.sign(P.x - c.rip.x) || 1); if (A.m().l_debt) A.B().boom(c.x, c.y, 80, A.ATK() * 0.7, { col: COL, kb: 0, up: 0 }); } }
        c.v = Math.min(1600, c.v + 3800 * dt); const dx = P.x - c.x, dy = P.y - 48 - c.y, l = Math.hypot(dx, dy) || 1, st = c.v * dt; if (l <= Math.max(22, st) || c.t > 3) { get(); return false; }
        c.x += dx / l * st; c.y += dy / l * st; c.dx = dx / l; c.dy = dy / l;
        for (const f of S.foes) if (f.st !== "dead" && !f.under && !c.hit.has(f) && Math.abs(f.x - c.x) < f.w / 2 + 16 && c.y > f.y - f.h - 14 && c.y < f.y + 14) { c.hit.add(f); toll(f, D.callDmg, c, Math.sign(c.dx) || 1); }
        return true;
      });
    },
    pd: () => { const P = A.P(), L = alive(A.S()); return { n: Math.max(0, n), max: max(), klass, owe: L.filter((f) => f.owe > 0).map((f) => ({ x: f.x, y: f.y, top: f.y - f.h - 22, n: f.owe })), near: L.reduce((m, f) => Math.min(m, Math.abs(f.x - P.x)), 9999), won: A.cleared(), boss: A.lord() }; }, /* 皮肤「货郎」要看的 */
    drawUnder(ctx, cam) { const an = A.P().anim; if (A.P()._pd) { laid(ctx, warePal(char.colors), land.map((c) => ({ ...c, x: c.x - cam })), an, (c) => A.m().l_long && c.t > RICH); return; } if (klass) drawClass(ctx, { ...klass, x: klass.x - cam }, an); land.forEach((c, i) => drawLying(ctx, { ...c, x: c.x - cam }, an, i, A.m().l_long && c.t > RICH)); },
    drawOver(ctx, cam) { const S = A.S(), an = A.P().anim; if (A.P()._pd) { const P = A.P(); if (klass) chalks(ctx, P, klass, cam); homing(ctx, warePal(char.colors), back, an, cam); for (const f of S.foes) if (f.st !== "dead" && !f.under) tab(ctx, P, f, f.x - cam, f.y - f.h - 22, f.owe || 0); return; } if (klass) drawChalk(ctx, klass, cam); for (const c of back) if (c.t >= 0) drawFlying(ctx, c.x - cam, c.y, c.dx || 0, c.dy || 0, c.rich ? 11.5 : 9, an, true); for (const f of S.foes) if (f.owe > 0 && f.st !== "dead" && !f.under) drawOwe(ctx, f.x - cam, f.y - f.h - 22, f.owe, an + f.x * 0.01); },
    hud(ctx, x, y) { /* 左上角：钱袋、收账、开课 */
      const P = A.P(), m = max(), gap = m > 12 ? 5.6 : 7.4, w = gap * (m - 1) + 14; (P._pd ? drawers.bind(null, ctx, P) : drawPurse.bind(null, ctx))(x + w / 2, y + 7, Math.max(0, n), m, P.anim - at, gap, m > 12 ? 2.9 : 3.8); const k = land.length + owed();
      ctx.save(); ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = klass ? "#f6e7c4" : cd > 0 ? "#cfc9e6" : k ? "#ffcf8a" : "#cfc9e6"; ctx.fillText(klass && klass.t < klass.T ? `开课 ${(klass.T - klass.t).toFixed(1)}` : cd > 0 ? `收账 ${cd.toFixed(1)}` : k ? `能收 ${k} 枚` : "钱都在袋子里", x + w + 8, y + 11); ctx.restore();
    }
  };
}

/* ---------------- 费尔：谁强就躲到谁后面 ----------------
   重击「投靠」：灯照住一只怪，它就成了靠山。靠山是真的那只怪：从 S.foes 里拿出来放在这里（pals），所以别的地方都当它不存在（打不到它、不算在剩下的怪里）；
     它还用自己原来的打法（foes.js / game.js 的 updateFoe），只是走那一步的时候 S.p 换成一个站在目标那儿的假人（stand），打到假人就等于打到那只怪。
   再按「翻脸」：窜到它背后捅一下，信任越满越疼；死了炸一圈、回血，没死就放回 S.foes 里发疯。
   被动「怕」、那几夜跟竞技场一样；大招「倒戈」：灯光里的怪分两边，互相拿对方当目标（lure）。
   crew：摇铃人靠山叫来的，也归他，一阵子就散，不占靠山的位置。数值看 feier.js 的 PAL_DEF。 */
function leanKit(char, A) {
  const D = PAL_DEF, SPD = () => char.lean.spd ?? LEAN_DEF.spd, hit0 = hitter(A), hit = (o, v, op) => (A.P().hp > 0 ? hit0(o, v, op) : false), /* 他倒下了，怪就不再替他打（不然打死了怪，天赋还会给他回血） */ mid = (a, b, k) => a + (b - a) * k, UPY = 118;
  let pals = [], crew = [], cd = 0, fear = 0, braveT = 0, tip = 0, beam = null, stab = null, trails = [], split = null, aim = null, stock = 0, feign = 0, feignCd = 0, sly = 0, again = false, lampy = 0;
  const SPECIAL = { mender: 1, lantern: 1, thief: 1 }, WT = { runner: 0.9, crow: 0.7, wisp: 0.8, spider: 0.9, brute: 1.7, sentinel: 1.5, hound: 0.8, bloat: 3, archer: 1.1, torcher: 0.8, slime: 0.8, burrower: 1.3, wheel: 1.1, gargoyle: 1.4, shade: 1.5, jailer: 1.9 };
  const all = () => [...pals, ...crew], most = () => (A.m().f_two ? 2 : 1), nameOf = (q) => (infoOf(q.type) || {}).name || "靠山", can = (f) => !(f.type === "boss" || f.kind || f.type === "feast" || f.story || f.immortal);
  const trust = (q, v) => { const L = q.lean; if (!L || L.crew) return; const a = L.v; L.v = Math.min(100, a + v); if (a < 100 && L.v >= 100) { A.text(q.x, q.y - q.h - 40, "信任满了", GOLD, true); sfx.lean("full"); } };
  /* 站在 t 那儿的假人。S.p 换成它，怪就朝它走、朝它打；打中了叫 stand */
  const dummy = (own, key, t, stand) => { const d = own[key] || (own[key] = { inv: 0, st: "idle", t: 0, hp: 1, max: 1, en: 0, barrier: 0, shield: 0 }); d.x = t.x; d.y = t.y; d.vx = t.vx || 0; d.vy = t.vy || 0; d.face = t.face || 1; d.ground = t.ground !== false; d.stand = stand; d.me = A.P(); d.slowT = 0; d.pal = false; return d; };
  const real = (fn) => { const S = A.S(), d = S.p; S.p = d.me || d; try { return fn(); } finally { S.p = d; } }; /* 假人站着的时候要算伤害、发奖励，先把费尔换回来 */
  const nothing = () => {};

  /* ---------- 靠山 ---------- */
  function take(f, v0 = 0, isCrew = false) { /* 这只怪过来了 */
    const S = A.S(); S.foes = S.foes.filter((o) => o !== f); Object.assign(f, { sleep: false, st: "walk", t: 0, stun: 0, plan: null, didHit: false, under: false, burnT: 0, nav: null, riseT: 0, pull: false, hook: 0, sealT: 0, mad: 0 });
    f.lean = { v: v0, inv: 0, age: 0, haste0: f.hasteK || 1, crew: isCrew ? 12 : 0, purse: f.type === "thief" ? 12 : 0, tick: 0 }; if (!isCrew) f.hp = Math.max(f.hp, Math.round(f.maxHp * 0.7)); (isCrew ? crew : pals).push(f);
    if (!isCrew) { A.burst(f.x, f.y - f.h * 0.5, GOLD, 20, 220); A.text(f.x, f.y - f.h - 48, `${nameOf(f)} · 靠山`, GOLD, true); sfx.lean("take"); }
  }
  const leave = (q) => { pals = pals.filter((o) => o !== q); crew = crew.filter((o) => o !== q); q.hasteK = q.lean ? q.lean.haste0 : 1; q.lean = null; };
  function fall(q) { /* 靠山被打死了：信任白攒 */
    const S = A.S(), was = q.lean && q.lean.crew; leave(q); q.under = false; q.dmg = 0; q.popped = q.type === "bloat" ? false : q.popped; q.hp = 0; S.foes.push(q); A.slay(q); if (was) return; cd = Math.max(cd, A.cd(D.cd)); if (!(braveT > 0)) fear = Math.min(100, fear + 25); A.text(q.x, q.y - q.h - 50, "靠山倒了", "#b9c4e0", true); sfx.lean("gone");
  }
  function harm(q, dmg, src) { /* 别的怪打到靠山 */
    const L = q.lean; if (!L || L.inv > 0) return; L.inv = 0.35; const tough = (A.m().f_tree ? 0.65 : 1) * (lampy > 0 ? 0.7 : 1), v = Math.max(dmg * D.cut, q.maxHp * D.least * (q.elite ? 0.3 : 1)) * tough; q.hp -= v; q.hitT = 0.1; q.flinch = 0.12; q.flinchDir = src ? Math.sign(q.x - src.x) || 1 : 1;
    A.num(q.x + rand(-10, 10), q.y - q.h - 8, Math.round(v), "hit", { small: true, pre: "-" }); A.burst(q.x, q.y - q.h * 0.5, "#ffb0a0", 4, 140); trust(q, D.tTake); if (q.hp <= 0) fall(q);
  }
  function blow(q, T, k = 1) { /* 靠山打中了 T：旁边的一起挨。算费尔打的，天赋照样算 */
    const S = A.S(), L = q.lean, wt = (WT[q.type] || 1) * (q.elite ? 1.6 : 1) * (L && L.crew ? 0.5 : 1), v = A.ATK() * D.dmg * 2 * wt * k * (1 + 0.35 * (L ? L.v : 0) / 100) * (A.m().f_tree ? 1.4 : 1) * (lampy > 0 ? 1.25 : 1), cx = T.x, cy = T.y - T.h / 2; let n = 0;
    for (const o of alive(S)) if (o === T || (Math.abs(o.x - cx) < 60 + o.w / 2 && Math.abs(o.y - o.h / 2 - cy) < 70)) { if (hit(o, v * (o === T ? 1 : 0.6), { kb: 110, up: 50, dir: Math.sign(o.x - q.x) || q.face, en: 1 })) n++; if (o.st === "dead") trust(q, D.tKill); }
    if (n && L) { trust(q, D.tHit); if (A.m().f_tree) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.02); } return n;
  }
  function prey(q) { /* 靠山打谁：离它近的，别离费尔太远；不会飞的够不着天上的 */
    const P = A.P(); let best = null, bd = 1e9; for (const o of alive(A.S())) { if (o.type === "feast" && q.type === "bloat") continue; const d = Math.hypot(o.x - q.x, (o.y - q.y) * 1.3); if (Math.abs(o.x - P.x) > 620 || d > 760 || (o.fly && !q.fly && o.y < q.y - 120)) continue; const v = d + (o === q.lean.at ? -60 : 0); if (v < bd) { bd = v; best = o; } } q.lean.at = best; return best;
  }
  function special(q, dt) { /* 不打架的那几种：缝补匠缝他，提灯鬼给他照着，偷晶鬼把偷来的孝敬给他 */
    const P = A.P(), L = q.lean, gx = P.x - P.face * (q.type === "lantern" ? 10 : 56), dx = gx - q.x; q.st = "walk"; q.t = 0; q.wob += dt; q.hitT -= dt; q.flinch = (q.flinch || 0) - dt; q.face = Math.sign(P.x - q.x) || q.face; L.tick += dt;
    const fast = clamp(Math.abs(dx) * 3, 0, 420); q.x += Math.abs(dx) > 10 ? Math.sign(dx) * Math.min(Math.abs(dx), fast * dt) : 0; q.vx = Math.sign(dx) * (Math.abs(dx) > 14 ? fast : 0);
    if (q.fly) q.y += (P.y - 118 + Math.sin(q.wob * 1.7) * 8 - q.y) * Math.min(1, dt * 5); else { const fl = surfaceAt(A, q.x, Math.min(q.y, P.y)); q.y += (fl - q.y) * Math.min(1, dt * 14); q.ground = true; }
    if (q.type === "mender") { L.sew = P.hp > 0 && P.hp < P.max; if (L.sew) { P.hp = Math.min(P.max, P.hp + P.max * 0.022 * dt); trust(q, 4 * dt); if (Math.random() < 0.15) A.burst(P.x, P.y - 40, "#ff8a9a", 1, 60); } else for (const o of pals) if (o !== q) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.05 * dt); }
    else if (q.type === "lantern") { lampy = 0.2; trust(q, 3 * dt); }
    else if (L.tick > 1.5 && L.purse > 0) { L.tick = 0; L.purse--; A.gem(1); A.text(q.x, q.y - 60, "+1◆", "#9fe7ff"); trust(q, 9); if (!L.purse) q.free = true; } /* 一共就偷了那么多，给完了死的时候就不再掉 */
  }
  function drive(q, dt) { /* 靠山走一步 */
    const P = A.P(), S = A.S(), L = q.lean; L.inv -= dt; L.age += dt; trust(q, D.tSec * dt); if (L.crew && (L.crew -= dt) <= 0) { leave(q); A.burst(q.x, q.y - 30, "#6a5cb0", 10, 160); return; }
    if (Math.abs(q.x - P.x) > 860 || Math.abs(q.y - P.y) > 560) { A.burst(q.x, q.y - 30, GOLD, 8, 140); q.x = clamp(P.x - P.face * 50, 30, A.WORLD() - 30); q.y = q.fly ? P.y - 110 : surfaceAt(A, q.x, P.y); q.vx = q.vy = 0; q.nav = null; q.st = "walk"; q.t = 0; A.burst(q.x, q.y - 30, GOLD, 8, 140); }
    if (SPECIAL[q.type]) { special(q, dt); return; }
    const T = prey(q), far = Math.abs(P.x - q.x);
    if (T) { q.hasteK = L.haste0 * 1.35; const d = dummy(L, "d", T, () => real(() => blow(q, T))), x0 = d.x; d.pal = true; if (T.fly) d.y += 24; q.t += dt * 0.35; A.step(q, dt, d); if (d.x !== x0 && T.type !== "boss" && !T.kind) T.x = clamp(d.x, 20, A.WORLD() - 20); } /* 狱卒的钩子：把那只怪真的拽过来 */
    else { q.hasteK = L.haste0 * clamp(far / 90, 1, 3.6); const d = dummy(L, "d", { x: P.x + P.face * 40, y: P.y, vx: P.vx, vy: 0, face: P.face, ground: true }, nothing); d.pal = true; if (q.type !== "slime" && q.type !== "burrower") q.t = Math.min(q.t, 0.05); if (far > 70 || q.fly || q.type === "slime" || q.type === "burrower" || q.st !== "walk") A.step(q, dt, d); else { q.vx = 0; q.st = "walk"; q.wob += dt; q.face = P.face; if (!q.ground) A.step(q, dt, d); } }
    if (q.type === "ringer") { const mine = S.foes.filter((o) => o.by === q && !o.lean); if (mine.length) { S.foes = S.foes.filter((o) => !mine.includes(o)); for (const o of mine) if (crew.length < 4) { o.riseT = 0; take(o, 0, true); } } } /* 摇铃叫来的也归他 */
    if (q.st === "dead") { leave(q); if (!L.crew) { cd = Math.max(cd, A.cd(1.2)); A.text(q.x, q.y - 80, "它自己炸了", "#c9e06a"); } } else if (q.x < 22 || q.x > A.WORLD() - 22) q.x = clamp(q.x, 24, A.WORLD() - 24);
  }
  /* 灯会照住谁：先看面朝的那边，挑最壮的（谁强就躲到谁后面）；拖着攻击键就往拖的那边找 */
  function choose() {
    const P = A.P(), m = A.aimed(), dir = m && Math.abs(m[0]) > 0.2 ? Math.sign(m[0]) : P.face, L = alive(A.S()).filter((f) => can(f) && !f.sleep && Math.abs(f.x - P.x) < D.lampR && Math.abs(f.y - f.h / 2 - (P.y - 40)) < 175); let best = null, bs = -1;
    for (const f of L) { const d = Math.abs(f.x - P.x), v = (Math.sign(f.x - P.x) === dir || d < 30 ? 2.4 : 1) * Math.pow(f.maxHp * (SPECIAL[f.type] ? 2 : 1), 0.7) * (1.25 - d / D.lampR * 0.7); if (v > bs) { bs = v; best = f; } } return best;
  }
  function slip(x, y, ground) { const P = A.P(), a = { x: P.x, y: P.y }; trails.push({ x0: a.x, y0: a.y, x1: x, y1: y, t: 0 }); Object.assign(P, { x, y, vx: 0, vy: 0, ground, dropT: 0, climb: null }); if (ground) { P.jumps = 0; P.airDash = false; } P.inv = Math.max(P.inv, 0.3); } /* 一溜小跑窜过去 */
  function behind(q) { /* 窜到它背后 */
    const P = A.P(), side = Math.sign(P.x - q.x) || -P.face, gx = q.x + side * 46, dx = gx - P.x, dy = q.y - P.y, l = Math.hypot(dx, dy); if (l > 26 && !SPECIAL[q.type] && !q.fly) { const t = A.hop(dx / l, dy / l, l, true); slip(t.x, t.y, t.ground); } if (Math.abs(q.x - P.x) > 92 || Math.abs(q.y - P.y) > 80 || q.fly) { q.x = clamp(P.x - side * 46, 26, A.WORLD() - 26); q.y = P.y; q.vx = q.vy = 0; } P.face = -side;
  }
  function betray(q) { /* 翻脸 */
    const P = A.P(), S = A.S(), L = q.lean; if (!L) return; const k = clamp(L.v / 100, 0, 1), m = mid(D.stab[0], D.stab[1], k), dir = Math.sign(q.x - P.x) || P.face, panic = A.m().f_panic, R = mid(D.boomR[0], D.boomR[1], k) * (panic ? 1.4 : 1); leave(q); Object.assign(q, { under: false, guard: false, face: dir, inv: 0, ward: 0, st: "walk" }); S.foes.push(q); /* 从背后捅：盾挡不着 */
    stab = { x: q.x, y: q.y, x1: q.x, y1: q.y, k: Math.max(k, 0.55), t: 0 }; S.shake = Math.max(S.shake, 6 + 8 * k); sfx.lean(k > 0.6 ? "stab2" : "stab"); q.dmg0 = q.dmg; q.dmg = Math.min(q.dmg, 1); hit(q, A.ATK() * m * 2, { heavy: 2, kb: 150, up: 110, dir, en: 10 }); sly = 0; const dead = q.st === "dead"; if (!dead) q.dmg = q.dmg0; q.dmg0 = 0;
    A.text(q.x, Math.min(q.y - q.h - 74, P.y - 192), /* 比「几连杀」那行再高一截，别叠在一起 */ `翻脸 ×${(m / D.stab[0]).toFixed(1).replace(/\.0$/, "")}`, "#ffe08a", true); cd = A.cd(D.cd); A.B().heavy({ force: true });
    if (dead || panic) { const y = q.y - q.h * 0.4; S.parts.push({ blast: true, x: q.x, y, r: R, vx: 0, vy: 0, g: 0, life: 0.34, col: "#ffb35c" }); for (const o of alive(S)) if (o !== q && Math.abs(o.x - q.x) < R + o.w / 2 && Math.abs(o.y - o.h / 2 - y) < R) { hit(o, A.ATK() * 2 * mid(D.boom[0], D.boom[1], k), { heavy: true, kb: 240, up: 170, dir: Math.sign(o.x - q.x) || dir }); if (panic) A.B().stun(o, 1.2); } }
    if (dead) { const v = Math.round(P.max * mid(D.heal[0], D.heal[1], k)); if (P.hp > 0 && P.hp < P.max) { P.hp = Math.min(P.max, P.hp + v); A.text(P.x, P.y - 132, `+${v}`, "#9ff0b0"); } if (A.m().f_quick) { cd = Math.min(cd, 0.15); again = true; } } /* 天赋·翻脸不认人 */
    else { q.mad = D.mad; q.hasteK = (q.hasteK || 1) * D.madSpd; q.dmg = Math.round(q.dmg * D.madDmg); q.st = "hurt"; q.stun = 0.35; q.t = 0; A.text(q.x, q.y - q.h - 66, "发疯了", "#ff7a6a", true); sfx.lean("mad"); }
  }
  /* ---------- 倒戈：灯光里的怪分两边 ---------- */
  function turn() {
    const P = A.P(), S = A.S(), L = alive(S).filter((f) => !f.sleep && Math.abs(f.x - P.x) < D.turnR && Math.abs(f.y - P.y) < 300), side = new Map(); let n = 0;
    for (const f of L) if (f.type === "boss" || f.kind === "weiyuan") { f.blindT = D.blindT; f.seen = { x: P.x, y: P.y }; A.text(f.x, f.y - f.h - 40, "看不见他了", "#b9c4e0", true); }
    L.filter(can).sort((a, b) => b.maxHp - a.maxHp).slice(0, D.turnMax).forEach((f, i) => { side.set(f, i % 4 === 0 || i % 4 === 3 ? 0 : 1); n++; f.st = "walk"; f.t = 0.5; f.plan = null; f.haste1 = f.hasteK || 1; f.hasteK = f.haste1 * 2; });
    if (n) split = { t: D.turnT, side, n }; S.shots = S.shots.filter((s) => s.pal || Math.hypot(s.x - P.x, s.y - P.y) > D.turnR); /* 飞着的弹也没人管了 */ return n;
  }
  const bite = (f, o) => hit(o, Math.max(A.ATK() * 1.2, o.maxHp * D.turnHit * (o.elite ? 0.35 : 1)), { cc: false, kb: 70, dir: Math.sign(o.x - f.x) || 1 }); /* 倒戈：f 打 o 一下 */
  const foeOf = (f, s) => { let b = null, bd = 1e9; for (const [o, t] of split.side) if (t !== s && o.st !== "dead" && !o.under && !o.lean) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; b = o; } } return b; };
  function settle() { /* 打完了：赢的那边里最壮的，算他的人 */
    const L = [...split.side.keys()].filter((f) => { f.hasteK = f.haste1 || 1; return f.st !== "dead" && !f.lean && !f.under; }), S = A.S(); const n = [0, 0]; for (const f of L) n[split.side.get(f)]++; const w = n[0] >= n[1] ? 0 : 1, won = L.filter((f) => split.side.get(f) === w).sort((a, b) => b.maxHp - a.maxHp); split = null;
    for (const f of L) A.B().stun(f, 1); if (won.length && pals.length < most() && S.foes.includes(won[0])) { const f = won[0]; take(f, 45); A.text(f.x, f.y - f.h - 48, "赢的这边，算他的", GOLD, true); cd = 0; }
  }
  /* ---------- 装死 ---------- */
  function wake(hot) { const P = A.P(); if (!(feign > 0)) return; feign = 0; feignCd = 5; sly = 2.5; if (P.st === "feign") { P.st = "idle"; P.t = 0; } if (hot) A.text(P.x, P.y - UPY, "没死", GOLD); }
  function nerve() { braveT = D.braveT + (A.m().f_night ? 4 : 0); fear = 100; const P = A.P(); A.text(P.x, P.y - UPY - 12, "那几夜", GOLD, true); A.burst(P.x, P.y - 45, GOLD, 24, 260); sfx.lean("brave"); A.S().shake = Math.max(A.S().shake, 5); }
  const near = () => { const P = A.P(); let n = 0; for (const f of alive(A.S())) if (Math.abs(f.x - P.x) < D.nearR && Math.abs(f.y - P.y) < 130) n += f.type === "boss" ? 3 : 1; return Math.min(D.nearMax, n); };

  return {
    ready() { cd = 0; },
    mv: (name) => leanMv({ braveRx: D.braveRx }, name, braveT > 0),
    dmg: () => (braveT > 0 ? D.braveDmg : 1) * (sly > 0 && A.P().st === "attack" ? 2.5 : 1) * (lampy > 0 ? 1.25 : 1), /* sly：装死爬起来的第一下 */
    spd: () => 1 + SPD() * (braveT > 0 ? 0.6 : fear / 100),
    armored: () => braveT > 0,
    boost: (f) => (f.mad > 0 ? D.madTake : 1) * (f.blindT > 0 ? D.blindTake : 1),
    melee(f) { if (sly > 0) sly = Math.min(sly, 0.05); if (braveT > 0 && A.m().f_night) { const P = A.P(); if (P.hp > 0) P.hp = Math.min(P.max, P.hp + P.max * 0.01); } void f; },
    heavy(down) {
      const P = A.P(), S = A.S(); if (!down || S.over) return true; if (P.st === "attack" && /^(heavy|stab|turn)$/.test(P.move)) return true; if (!A.canAct() && P.st !== "attack" && P.st !== "feign") return true; wake();
      if (pals.length) { const L = pals.slice().sort((a, b) => b.lean.v - a.lean.v), q = L.find((o) => (o.x - P.x) * P.face > 0 && Math.abs(o.x - P.x) < 130) || L[0]; if (pals.length < most() && !(cd > 0) && q.lean.v < 100 && choose()) { P.act = (P.act || 0) + 1; aim = null; A.startMove("heavy"); return true; } aim = q; q.lean.inv = 0.5; behind(q); A.startMove("stab"); return true; } /* 天赋·两头下注：还能再找一个，就先找；满了的先捅 */
      if (cd > 0) { if (tip <= 0) { tip = 0.6; A.text(P.x, P.y - UPY, `投靠 ${cd.toFixed(1)}`, "#e6d3a4"); } A.attack(); return true; }
      A.startMove("heavy"); return true;
    },
    swing(M) {
      const P = A.P(); if (M.lamp) { const f = choose(); sfx.lean("lamp"); if (f) P.face = Math.sign(f.x - P.x) || P.face; beam = { x: f ? f.x : P.x + P.face * D.lampR, y: f ? f.y - f.h * 0.5 : P.y - 44, t: 0, miss: !f }; if (!f) { A.text(P.x, P.y - UPY, "没照到谁", "#cfc7b0"); cd = Math.max(cd, 0.5); return; } take(f, again ? 50 : 0); again = false; }
      else if (M.stab) { const q = aim; aim = null; if (q && q.lean) betray(q); }
    },
    skill() {
      const P = A.P(), S = A.S(); if (S.over || P.en < 100 || ["hurt", "skill", "aim", "dodge"].includes(P.st)) return true; wake(); P.en -= 100; P.ultAt = P.anim; S.flash = 0.16; S.shake = Math.max(S.shake, 7); sfx.skill(char.id); sfx.lean("turn"); if (P.st === "attack") { P.st = "idle"; P.move = null; } A.startMove("turn"); const n = turn(); A.text(P.x, P.y - UPY - 14, n ? `${char.skill.name} · ${n} 只` : char.skill.name, GOLD, true); beam = { x: P.x + P.face * 300, y: P.y - 40, t: 0, all: true }; A.B().ult(); return true;
    },
    dodge() { /* 天赋·装死：站着不推方向按闪避，躺下 */
      const P = A.P(), q = A.input; if (feign > 0) { wake(true); return false; } if (!A.m().f_dead || feignCd > 0 || !P.ground || !A.canAct() || braveT > 0) return false; if (q.left || q.right || Math.hypot(q.ax || 0, q.ay || 0) >= 0.3 || (q.dodgeDir && performance.now() - q.dodgeT < 150) || (q.lt && performance.now() - q.lt < 260 && Math.abs(q.lx) > 0.3)) return false;
      feign = 2.8; P.act = (P.act || 0) + 1; Object.assign(P, { st: "feign", t: 0, vx: 0, move: null, M: null, queued: false }); A.text(P.x, P.y - 60, "装死", "#cfc7b0", true); sfx.lean("dead"); return true;
    },
    state(dt, moving) { const P = A.P(); if (P.st !== "feign") return false; P.vx = 0; P.inv = Math.max(P.inv, 0.12); feign -= dt; if (P.t > 0.35 && moving) { wake(true); return false; } if (feign <= 0) { feign = 0.01; wake(true); } if (!P.ground) { feign = 0.01; wake(); } return P.st === "feign"; },
    wrapped: () => feign > 0, /* 躺着的时候人不闪 */
    rigSt: (st) => (st === "feign" ? "ko" : st === "hover" ? "aim" : st),
    hurt(dmg, fromX, src) {
      const P = A.P(); if (!(dmg > 0)) return dmg; for (const q of pals) { const d = q.x - P.x, s = Math.sign((fromX ?? P.x) - P.x); if (!q.under && Math.sign(d) === s && Math.abs(d) < 155 && Math.abs(q.y - P.y) < 90) { harm(q, dmg, src); return null; } } /* 躲在靠山身后：它替你挨 */
      if (!(braveT > 0)) { fear = Math.min(100, fear + D.fearHit); if (fear >= 100) nerve(); } return lampy > 0 ? Math.max(1, Math.round(dmg * 0.7)) : dmg;
    },
    /* 怪这一步朝谁去。返回一个假人，不用管就返回 null */
    lure(f) {
      const P = A.P(); if (split && split.side.has(f)) { const o = foeOf(f, split.side.get(f)), d = dummy(f, "d1", o || { x: f.x + f.face * 300, y: f.y, face: 1 }, o ? () => real(() => bite(f, o)) : nothing); d.pal = true; return d; }
      if (f.blindT > 0) return dummy(f, "d1", { ...f.seen, face: P.face }, nothing); let b = null, bd = Math.hypot(f.x - P.x, (f.y - P.y) * 0.8) + 30; if (feign > 0) bd = 1e9; for (const q of all()) if (!q.under && q.type !== "lantern") { const d = Math.hypot(f.x - q.x, (f.y - q.y) * 0.8); if (d < bd) { bd = d; b = q; } }
      if (b) return dummy(f, "d1", b, (dmg) => real(() => harm(b, dmg, f))); if (feign > 0) return dummy(f, "d1", { x: f.x + (f.x < P.x ? -260 : 260), y: f.y, face: 1 }, nothing); return null; /* 装死：没人理他 */
    },
    palShot(s, o) { if (s.pal.lean) blow(s.pal, o, 0.9); else bite(s.pal, o); },
    palSkip: (s, o) => !s.pal.lean && !(split && split.side.has(o) && split.side.get(o) !== split.side.get(s.pal)), /* 倒戈时射出来的：只打另一边的 */
    tick(dt) {
      const P = A.P(), S = A.S(); for (const [k, v] of [["cd", cd], ["tip", tip], ["sly", sly], ["feignCd", feignCd], ["lampy", lampy]]) if (v > 0) { const n = Math.max(0, v - dt); if (k === "cd") cd = n; else if (k === "tip") tip = n; else if (k === "sly") sly = n; else if (k === "feignCd") feignCd = n; else lampy = n; }
      if (beam && (beam.t += dt) > 0.6) beam = null; if (stab && (stab.t += dt) > 0.5) stab = null; for (const t of trails) t.t += dt; trails = trails.filter((t) => t.t < 0.28); if (feign > 0 && P.st !== "feign") { feign = 0; feignCd = 5; sly = 2.5; }
      if (braveT > 0) { braveT -= dt; if (braveT <= 0) { braveT = 0; fear = 0; A.text(P.x, P.y - UPY, "又怕了", "#b9c4e0"); } } else if (P.hp > 0 && !(feign > 0)) { const n = near(); fear = clamp(fear + (n ? n * D.fearNear : -D.fearDown) * dt, 0, 100); if (fear >= 100) nerve(); }
      if (stock) { stock = 0; for (const q of all()) { q.x = clamp(P.x - P.face * rand(30, 80), 30, A.WORLD() - 30); q.y = q.fly ? P.y - 110 : surfaceAt(A, q.x, P.y); q.vx = q.vy = 0; q.nav = null; q.st = "walk"; q.t = 0; q.under = false; } }
      if (S.over) return; for (const q of all()) drive(q, dt);
      if (all().length) S.shots = S.shots.filter((s) => { if (s.pal || s.flesh) return true; for (const q of all()) if (!q.under && Math.abs(s.x - q.x) < q.w / 2 + 6 && s.y > q.y - q.h - 4 && s.y < q.y + 6) { harm(q, s.dmg, { x: s.x - Math.sign(s.vx) * 9 }); A.burst(s.x, s.y, "#ffb0a0", 6, 130, 0); return false; } return true; }); /* 箭、弹打在靠山身上 */
      if (split) { split.t -= dt; for (const f of split.side.keys()) if (f.st === "walk" || f.st === "wind" || f.st === "rec") f.t += dt * 1.4; const n = [0, 0]; for (const [f, s] of split.side) if (f.st !== "dead" && !f.lean) n[s]++; if (split.t <= 0 || !n[0] || !n[1]) settle(); }
      for (const f of S.foes) { if (f.blindT > 0) f.blindT -= dt; if (f.mad > 0 && (f.mad -= dt) <= 0) { f.mad = 0; f.hasteK = (f.hasteK || 1) / D.madSpd; f.dmg = Math.round(f.dmg / D.madDmg); } }
    },
    newMap() { stock = 1; split = null; beam = null; stab = null; trails = []; aim = null; for (const q of all()) { q.lean.at = null; q.lean.d = null; } },
    cam: () => null,
    pals: () => pals, /* 测试用 */
    yx: () => ({ dread: fear, brave: braveT, brave0: D.braveT + (A.m().f_night ? 4 : 0), turn: split ? split.t : 0, turn0: D.turnT, mid: null, won: A.cleared(), boss: A.lord(), near: alive(A.S()).reduce((v, f) => Math.min(v, Math.abs(f.x - A.P().x)), 9999) }), /* 皮肤「元宵」要看的 */
    drawUnder(ctx, cam) {
      const P = A.P(), S = A.S(), an = S.time, Y = P._yx ? emberPal(char.colors) : null; for (const t of trails) { const k = 1 - t.t / 0.28; if (Y) { drawRush(ctx, Y, t, k, cam); continue; } ctx.save(); ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = "#5a6fa8"; ctx.lineCap = "round"; for (const [y, w] of [[-20, 10], [-44, 14], [-66, 8]]) { ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(t.x0 - cam, t.y0 + y); ctx.lineTo(t.x1 - cam, t.y1 + y); ctx.stroke(); } ctx.restore(); }
      for (const q of all()) { const x = q.x - cam; if (Y) { if (!q.lean.crew && !q.under) drawCord(ctx, Y, P.x - cam, P.y + 3, x, (q.fly ? P.y : q.y) + 3, clamp(q.lean.age / 0.25, 0, 1), clamp((Math.abs(q.x - P.x) - 420) / 300, 0, 1), an); if (!q.under) palLamp(ctx, Y, q, x, an, false); } ctx.save(); if (!q.fly && !Y) { ctx.strokeStyle = GOLD; ctx.globalAlpha = q.lean.crew ? 0.4 : 0.85; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, q.y + 1, q.w * 0.72, 7, 0, 0, 7); ctx.stroke(); } if (q.type === "lantern") { const g = ctx.createRadialGradient(x, q.y - 20, 8, x, q.y - 20, 170); g.addColorStop(0, "rgba(255,217,138,0.4)"); g.addColorStop(1, "rgba(255,200,110,0)"); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, q.y - 20, 170, 0, 7); ctx.fill(); }
        if (q.type === "mender" && q.lean.sew) { ctx.globalAlpha = 0.9; ctx.strokeStyle = "#ff7a92"; ctx.lineWidth = 2.5; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -an * 60; ctx.beginPath(); ctx.moveTo(x + q.face * 30, q.y - 46); ctx.quadraticCurveTo((x + P.x - cam) / 2, P.y - 96, P.x - cam, P.y - 44); ctx.stroke(); } if (q.under) { ctx.globalAlpha = 1; ctx.fillStyle = "#5a4430"; ctx.beginPath(); ctx.ellipse(x, q.y, 24, 9, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#8a6a4a"; ctx.beginPath(); ctx.ellipse(x - 6, q.y - 4, 11, 6, 0, 0, 7); ctx.fill(); } ctx.restore(); A.paintFoe(q); if (Y && !q.under) palLamp(ctx, Y, q, x, an, true); }
      if (!(cd > 0) && pals.length < most() && P.hp > 0 && !S.over) { const f = choose(); if (f) { const x = f.x - cam, y = f.y - f.h - 22 + Math.sin(an * 5) * 2.5; ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = GOLD; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 5, y - 8); ctx.lineTo(x + 5, y - 8); ctx.lineTo(x + 6, y + 2); ctx.lineTo(x, y + 7); ctx.lineTo(x - 6, y + 2); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.ellipse(x, y - 2, 2, 3.6, 0, 0, 7); ctx.fill(); ctx.restore(); } } /* 灯会照住谁，头上一盏小灯 */
    },
    drawOver(ctx, cam) {
      const P = A.P(), S = A.S(), an = S.time; for (const q of all()) if (!q.lean.crew && !q.under) { drawTrust(ctx, q.x - cam, q.y - q.h - 22, q.lean.v, an, nameOf(q), 1); ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(q.x - cam - 24, q.y - q.h - 15, 48, 4); ctx.fillStyle = "#7ee08a"; ctx.fillRect(q.x - cam - 23, q.y - q.h - 14, 46 * clamp(q.hp / q.maxHp, 0, 1), 2); ctx.restore(); }
      if (split) for (const [f, s] of split.side) if (f.st !== "dead" && !f.lean) { const x = f.x - cam, y = f.y - f.h - 14; if (x < -40 || x > 3000) continue; ctx.save(); ctx.globalAlpha = 0.95; ctx.fillStyle = s ? INK : GOLD; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); if (s) { ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y - 6); ctx.lineTo(x, y + 4); } else ctx.ellipse(x, y - 1, 5, 5, 0, 0, 7); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
      for (const f of S.foes) if (f.st !== "dead" && !f.under && (f.mad > 0 || f.blindT > 0)) { ctx.save(); ctx.textAlign = "center"; ctx.font = "bold 13px 'Songti SC','Noto Serif SC',serif"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.fillStyle = f.mad > 0 ? "#ff7a6a" : "#b9c4e0"; const s = f.mad > 0 ? "疯了" : "看不见", y = f.y - f.h - 14 + (f.mad > 0 ? Math.sin(an * 22) * 1.6 : 0); ctx.strokeText(s, f.x - cam, y); ctx.fillText(s, f.x - cam, y); ctx.restore(); }
      const Y = P._yx ? emberPal(char.colors) : null; if (beam) { const [x, y] = Y ? sheepAt(P) : lampAt(P); if (beam.all) { const k = clamp(1 - beam.t / 0.6, 0, 1); ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(x - cam, y, 10, x - cam, y, D.turnR); g.addColorStop(0, `rgba(255,220,140,${0.6 * k})`); g.addColorStop(1, "rgba(255,206,110,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x - cam, y, D.turnR, 0, 7); ctx.fill(); ctx.restore(); } else if (Y) drawShine(ctx, Y, x - cam, y, beam.x - cam, beam.y, beam.t, beam.miss ? 60 : 46); else drawBeam(ctx, x - cam, y, beam.x - cam, beam.y, beam.t, beam.miss ? 60 : 46); }
      if (stab) { if (Y) drawPierce(ctx, Y, stab, cam); else drawStab(ctx, stab, cam); } if (braveT > 0 && P.hp > 0 && !Y) drawBrave(ctx, P.x - cam, P.y, P.anim, braveT);
    },
    hud(ctx, x, y) {
      const q = pals.slice().sort((a, b) => b.lean.v - a.lean.v)[0]; if (split) bar(ctx, x, y, 110, split.t / D.turnT, GOLD, `倒戈 ${split.t.toFixed(1)}`); else if (q) bar(ctx, x, y, 110, q.lean.v / 100, q.lean.v >= 100 ? "#fff3c4" : GOLD, q.lean.v >= 100 ? "可以翻脸了" : `${nameOf(q)} · 信任 ${Math.floor(q.lean.v)}`); else bar(ctx, x, y, 110, 1 - cd / Math.max(0.1, A.cd(D.cd)), GOLD, cd > 0 ? `投靠 ${cd.toFixed(1)}` : "找个靠山");
      if (braveT > 0) bar(ctx, x, y + 15, 110, braveT / (D.braveT + (A.m().f_night ? 4 : 0)), "#ffe9b0", `那几夜 ${braveT.toFixed(1)}`); else bar(ctx, x, y + 15, 110, fear / 100, fear > 70 ? "#cfe0ff" : "#8fa6d8", "怕");
    }
  };
}
