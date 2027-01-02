// 高尔德（看守）：长盾 + 短矛。竞技场专用（characters.js 里 guard: {...}）。
// 举盾（重击）、硬化（被动）、盾墙（大招）都在挨打的那台设备上算（receive 在受击方那边跑），联机对面只看快照（snap 里的 gu）。
// “正面”：打过来的人 / 箭在他面朝的那一边。举盾看面朝方向；盾墙放下时定好方向，之后转身也不跟着转，绕到背后就能打。
import { duelOf } from "./duel-tank.js?v=1798848859";
import { ramKnock } from "./newyear-gaoerde-fx.js?v=1798848859"; /* 「守岁」：挡下一下，门环晃一晃 */
import { sfx } from "./sfx.js?v=1798848859";


/* 默认数值：characters.js 的 guard 里写了的会盖掉这些 */
import { tune } from "./tune.js?v=1798848859";
export const GUARD_DEF = {
  blockCut: 0.8,   /* 举盾：正面伤害 -80% */
  storeMax: 40,    /* 挡下的伤害存起来，松手一矛还回去，最多还 40 */
  blockMove: 0.35, /* 举盾时还能慢慢挪（跑速 × 0.35） */
  blockMax: 0,     /* 0 = 没有上限：一直按着就一直举着（2026-12-15 老哥要的），松手才还一矛 */
  blockEn: 4,      /* 正面挡下一下给的大招能量 */
  heavyCd: 1.2,    /* 还完一矛后多久能再举盾 */
  counter: 0.7,    /* 还一矛的基础伤害 = 攻击 × 这个 × 2，再加存下的伤害 */
  hardPer: 0.04,   /* 硬化：每层减伤 4% */
  hardMax: 5,      /* 最多 5 层 */
  hardT: 3,        /* 3 秒没挨打就全掉 */
  wallT: 6,        /* 盾墙：6 秒 */
  wallMove: 0.8,   /* 盾墙期间跑速 × 0.8 */
  ramV: 820,       /* 盾墙结束往前冲的速度 */
  ramDmg: 1.4      /* 冲撞伤害 = 攻击 × 这个 × 2 */
};
tune("hero.gaoerde.guard", GUARD_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const guardOf = (f) => ({ ...GUARD_DEF, ...((f.char && f.char.guard) || {}), ...((f.hpMul && duelOf(f.char).guard) || {}) }); /* hpMul 只有对决里的人有：对决另外一套数 */

// 招式：普攻三下（矛、矛、盾撞），还一矛（counter），盾墙结束的冲撞（ram，尘洛复刻也用）
export function guardMv(f, name) {
  const G = guardOf(f), m = f.MM || {}, k = (m.t || 1) * (f.decisiveT > 0 ? 0.7 : 1);
  if (name === "ram") return { t: 0.46, a0: 0.03, a1: 0.36, rx: 74, ry: 92, dmg: G.ramDmg * (f.ramPow || 1), kb: 560, up: 200, step: 0, cc: true, ram: true };
  if (!f.char.guard) return null;
  if (name === "counter") {
    const fix = Math.round(f.atkV * G.counter * 2 + Math.min(G.storeMax, f.stored || 0));
    return { t: 0.42, a0: 0.07, a1: 0.18, rx: 118, ry: 72, dmg: G.counter, fix, kb: 380, up: 120, step: 0, cc: true, thrust: true };
  }
  if (name === "l1" || name === "l2") return { t: 0.3 * k, a0: 0.08 * k, a1: 0.16 * k, rx: 90, ry: 64, dmg: 0.8, kb: 90, up: 0, step: 0, cc: false, thrust: true }; /* 矛刺：比剑长一点 */
  if (name === "l3") return { t: 0.48 * k, a0: 0.13 * k, a1: 0.24 * k, rx: 70, ry: 86, dmg: 1.4, kb: 380, up: 60, step: 0, cc: true, bash: true }; /* 盾撞：把人推开 */
  if (name === "air") return { t: 0.32 * k, a0: 0.06 * k, a1: 0.2 * k, rx: 84, ry: 90, dmg: 0.8, kb: 140, up: 100, step: 0, cc: false, thrust: true };
  if (name === "dash") return { t: 0.3, a0: 0.02, a1: 0.22, rx: 90, ry: 84, dmg: 0.9, kb: 0, up: 0, step: 0, cc: false, thrust: true };
  return null;
}

// 打过来的东西在哪一边：-1 左、1 右
function sideOf(f, info) {
  if (info.sx != null && Math.abs(info.sx - f.x) > 8) return Math.sign(info.sx - f.x);
  if (info.dir) return -Math.sign(info.dir);
  return info.sx != null ? Math.sign(info.sx - f.x) || f.face : f.face;
}

// 按下重击：举盾；松手：一矛还回去
export function guardHeavy(f, down) {
  if (f.remote || f.ko) return;
  const G = guardOf(f);
  if (down) {
    if (f.st === "block") return;
    if (f.guardCd > 0) { if (!f.bot && !(f._gTip > f.anim)) { f._gTip = f.anim + 0.6; f.fx.text(f.x, f.y - 118, `举盾 ${f.guardCd.toFixed(1)}`, "#d8dce6"); } return; }
    if (f.busy() || (f.st === "attack" && f.move === "counter") || (f.st === "attack" && f.move === "ram")) return;
    if (!f.ground && !f.belt) return;
    f.act = (f.act || 0) + 1; f.st = "block"; f.t = 0; f.move = null; f.vx = 0; f.stored = 0; f.blockHits = 0; f.queued = false;
    return;
  }
  if (f.st === "block") release(f, G);
}
function release(f, G) {
  if (f.belt) { const T = (f._targets || []).find((o) => !o.ko && !o.minion); if (T && Math.abs(T.x - f.x) > 4) f.face = Math.sign(T.x - f.x); }
  f.st = "idle"; f.start("counter"); f.guardCd = G.heavyCd;
  if (f.stored > 0 && !f.remote) f.fx.text(f.x, f.y - 120, `还 ${Math.min(G.storeMax, Math.round(f.stored))}`, "#ffe3a0", true);
  f.stored = 0; f.blockHits = 0;
}

// 举盾时每帧：慢慢挪，不转身；举太久自动还一矛
export function guardBlockStep(f, dt, moving, spd) {
  const G = guardOf(f);
  f.vx = moving ? moving * spd * G.blockMove : f.vx * Math.pow(0.001, dt);
  if (G.blockMax > 0 && f.t >= G.blockMax) release(f, G);
}

// 挨打之前先过一遍：盾墙正面全挡；举盾正面 -80% 并存起来；硬化减伤。返回字符串 = 结果（不往下算），返回对象 = 改过的伤害信息
export function guardReceive(f, info) {
  if (f.inv > 0 || f.ko) return info; // 无敌中：照原来的算（闪开）
  const G = guardOf(f), side = sideOf(f, info);
  if (f.wallT > 0 && side === f.wallDir) { // 盾墙：正面什么都进不来（破魔、箭、大招都算）
    if (!(f._wTip > f.anim)) { f._wTip = f.anim + 0.35; f.fx.text(f.x + f.wallDir * 30, f.y - 112, "盾墙", "#ffe3a0"); }
    if (f._ram) ramKnock(f, f.wallDir, true); else f.fx.burst(f.x + f.wallDir * 34, f.y - 50, "#ffe3a0", 8, 180); sfx.block();
    return "blocked";
  }
  if (!(info.dmg > 0) && !info.cc) return info;
  let out = info;
  if (f.char.guard && f.st === "block" && side === f.face) { // 举盾：正面挡下八成，存起来
    const keep = info.dmg > 0 ? (info.trueDmg ? info.dmg : Math.max(1, Math.round(info.dmg * (1 - G.blockCut)))) : 0; /* 真伤（岩谷）：掉血一点不少，也就存不下；击退、控制还是挡住 */
    f.stored = Math.min(G.storeMax * 1.5, (f.stored || 0) + (info.dmg || 0) - keep); f.blockHits = (f.blockHits || 0) + 1;
    f.gainEn(G.blockEn); sfx.block();
    if (f._ram) ramKnock(f, f.face, false); else f.fx.burst(f.x + f.face * 26, f.y - 50, "#e8ecf4", 10, 200); f.fx.text(f.x + f.face * 20, f.y - 104, "格挡", "#e8ecf4");
    out = { ...info, dmg: keep, cc: false, kb: 0, up: 0, burn: null, stun: 0, grab: 0, pushz: 0, carry: null, seal: info.sealOnly ? info.seal : 0 };
    if (info.sealOnly) return out;
  }
  if (f.char.guard && out.dmg > 0) { // 硬化：每层 -4%，最多 5 层
    const n = f.hard || 0;
    if (n > 0 && !info.trueDmg) out = { ...out, dmg: Math.max(1, Math.round(out.dmg * (1 - G.hardPer * n))) };
    f.hard = Math.min(G.hardMax, n + 1); f.hardT = G.hardT;
  }
  return out;
}

// 经典皮肤的长盾（经典小人没有骨架，单独画）：front = 挡在身前（举盾、盾墙朝前、盾撞、冲撞），不然背在身后
export function classicShield(ctx, f, bob, front, at) { /* at：盾在哪（出招时跟着后手走） */
  const C = f.C || {}, x = at ? at[0] : front ? 15 : -15, y = at ? at[1] : -42 - bob, w = front || at ? 14 : 11, h = 52;
  ctx.save(); ctx.translate(x, y); if (!front && !at) ctx.rotate(-0.12);
  ctx.fillStyle = "#6f6a62"; ctx.strokeStyle = C.blade || "#d9dde4"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 5); ctx.quadraticCurveTo(0, -h / 2 - 4, w / 2, -h / 2 + 5); ctx.lineTo(w / 2, h / 2 - 9); ctx.quadraticCurveTo(0, h / 2 + 5, -w / 2, h / 2 - 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.glow || "#ffe3a0"; ctx.beginPath(); ctx.arc(0, -2, 3.2, 0, 7); ctx.fill();
  ctx.restore();
}
export function classicShieldFront(f) {
  return f.st === "block" || (f.wallT > 0 && f.wallDir === f.face) || (f.st === "attack" && (f.move === "l3" || f.move === "ram"));
}

// 2 对 2：队友开着盾墙、我站在盾墙后面（同一条前后线附近），从盾墙正面打过来的招也挡下（f._mates 由 arena 每帧给）
export function wallCover(f, info) {
  if (f.ko || !f._mates) return null;
  for (const m of f._mates) {
    if (m === f || m.ko || !(m.wallT > 0)) continue;
    const d = m.wallDir || m.face, wx = m.x + d * 34;
    if (Math.abs((f.z || 0) - (m.z || 0)) > 60) continue;                 /* 不在盾墙那条线上：护不到 */
    const back = (wx - f.x) * d;                                           /* 我在盾墙后面多远 */
    if (back <= 0 || back > 260) continue;
    const sx = info.sx != null ? info.sx : f.x - Math.sign(info.dir || 0) * 100;
    if ((sx - wx) * d <= 0) continue;                                      /* 招是从盾墙后面来的：不挡 */
    if (!(m._wTip > m.anim)) { m._wTip = m.anim + 0.35; m.fx.text(f.x, f.y - 112, "盾墙护住", "#ffe3a0"); }
    if (m._ram) ramKnock(m, d, true); else m.fx.burst(wx, f.y - 50, "#ffe3a0", 8, 180); sfx.block();
    return m;
  }
  return null;
}

// 每帧（本地）：冷却、硬化计时、盾墙计时；盾墙结束往前冲一下
export function guardTick(f, dt) {
  f.guardCd = Math.max(0, (f.guardCd || 0) - dt);
  if (f.hardT > 0) { f.hardT -= dt; if (f.hardT <= 0) { f.hardT = 0; f.hard = 0; } }
  if (f.wallT > 0) {
    f.wallT -= dt;
    if (f.wallT <= 0) { f.wallT = 0; f.ramPending = 0.6; }
  }
  if (f.ramPending > 0) {
    f.ramPending -= dt;
    const free = ["idle", "run", "jump", "block", "land"].includes(f.st) || (f.st === "attack" && f.move !== "ram" && f.M && f.t > f.M.a1);
    if (free && !f.ko) { f.ramPending = 0; ram(f); }
  }
}
function ram(f) {
  const G = guardOf(f);
  let d = f.wallDir || f.face, T = null, bd = 450; /* 往前冲：附近有对手就冲向他（盾墙期间他绕到背后也一样），没有就照盾墙的方向 */
  for (const o of f._targets || []) { if (o.ko || o.minion) continue; const dd = Math.abs(o.x - f.x); if (dd < bd && f.zOk(o, 90)) { bd = dd; T = o; } }
  if (T && Math.abs(T.x - f.x) > 4) d = Math.sign(T.x - f.x);
  if (f.st === "block") { f.st = "idle"; f.stored = 0; }
  f.st = "idle"; f.start("ram"); f.face = d; f.vx = d * G.ramV; f.inv = Math.max(f.inv, 0.15);
  if (!f.remote) { f.fx.text(f.x, f.y - 124, "冲！", "#ffe3a0", true); f.fx.shake = Math.max(f.fx.shake || 0, 5); f.fx.burst(f.x, f.y - 10, "#d9c9a0", 14, 240); }
  f.ramPow = 1;
}

// 大招：护到最后
export function guardUlt(f) {
  const G = guardOf(f);
  f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.15; f.fx.shake = 6;
  const A = f._wallAim && !f._wallAim.ko ? f._wallAim : null; f._wallAim = null; /* 2 对 2 人机：挡在队友前面，盾墙朝着追队友的人 */
  if (A) { if (Math.abs(A.x - f.x) > 4) f.face = Math.sign(A.x - f.x); }
  else if (f.belt) { const T = (f._targets || []).find((o) => !o.ko && !o.minion); if (T && Math.abs(T.x - f.x) > 4) f.face = Math.sign(T.x - f.x); }
  f.wallT = G.wallT; f.wallDir = f.face; f.ramPow = 1;
  f.fx.text(f.x, f.y - 130, f.char.skill.name, f.C.glow, true);
  f.fx.parts.push({ ring: true, x: f.x + f.face * 34, y: f.y - 50, life: 0.4, col: "#ffe3a0", R: 90 });
}
// 尘洛复刻：盾墙 6 秒 × 0.7，冲撞伤害 × 0.7
export function copyWall(f, p, dir) {
  f.wallT = GUARD_DEF.wallT * p; f.wallDir = dir || f.face; f.ramPow = p;
  f.fx.parts.push({ ring: true, x: f.x + f.wallDir * 34, y: f.y - 50, life: 0.4, col: "#ffe3a0", R: 90 });
}

// 盾墙：身前一面发光的高墙（画在人后面也行，这里画在人前面）
export function drawWall(ctx, f) {
  if (!(f.wallT > 0) || f.ko) return;
  const d = f.wallDir || f.face, x = f.x + d * 34, y = f.y, a = 0.55 + 0.2 * Math.sin(f.anim * 9), fade = Math.min(1, f.wallT / 0.4);
  ctx.save(); ctx.globalAlpha = a * fade;
  const g = ctx.createLinearGradient(x, y - 120, x, y);
  g.addColorStop(0, "rgba(255,227,160,0.15)"); g.addColorStop(0.5, "rgba(255,227,160,0.55)"); g.addColorStop(1, "rgba(255,227,160,0.25)");
  ctx.fillStyle = g; ctx.shadowColor = "#ffe3a0"; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(x - 5, y + 2); ctx.lineTo(x - 5, y - 112); ctx.quadraticCurveTo(x + d * 6, y - 124, x + 5, y - 112); ctx.lineTo(x + 5, y + 2); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,240,200,0.9)"; ctx.lineWidth = 1.5;
  for (let i = 1; i < 5; i++) { const yy = y - i * 24; ctx.beginPath(); ctx.moveTo(x - 5, yy); ctx.lineTo(x + 5, yy); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#ffe3a0"; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 3;
  const tx = f.wallT.toFixed(1); ctx.strokeText(tx, x, y - 128); ctx.fillText(tx, x, y - 128); ctx.restore();
}

// 联机快照
export const snapGuard = (f) => (f.char.guard || f.wallT > 0 ? [f.hard || 0, +(f.wallT || 0).toFixed(1), f.wallDir || 0, Math.round(f.stored || 0)] : null);
export function loadGuard(f, g) { const [h = 0, w = 0, d = 0, s = 0] = g || []; f.hard = h; f.wallT = w; f.wallDir = d; f.stored = s; }
