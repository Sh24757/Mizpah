/* 洛因（办学堂的人）：射手。characters.js 里 purse: {...}。数值和画法竞技场、不死长夜共用；这里的机制是竞技场的（含忍斗、2 对 2），不死长夜的在 game-heroes.js 的 purseKit。
   钱一共就那么多：在袋子里、飞着、掉在地上、欠在别人身上，加起来永远是 max 枚，不会多也不会少。
   普攻「掏钱」：打一下弹一枚铜钱，打完掉在地上，走过去捡回来。袋子空了就拿戒尺敲人，又短又轻。
   被动「这是大家的钱」：地上的钱谁都能捡。队友捡了回血，钱归还给他；敌人捡了也回一点血，但是头上挂着「欠账」。
   重击「收账」：地上的钱全飞回来，路上碰到谁打谁；欠账的人，钱从身上硬扯出来，欠几枚挨几下，还被往他这边拽。
   大招「开课」：原地立起一间学堂。上课不许动手：对面的人在里面每出一招，就挨一记粉笔头，手上的招被打断。
   欠账只在洛因自己这台设备上算；联机对面、录像看快照（snap 里的 lu）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx } from "./sfx.js?v=1798851383";
import { tune } from "./tune.js?v=1798851383";
import { laid, homing, thrown, tab, chalks, drawers, warePal, kindOf } from "./peddler-luoyin-fx.js?v=1798851383"; /* 皮肤「货郎」：铜钱换成竹蜻蜓、铃铛、陀螺，欠账是一张条子，学堂是货箱撑开的 */
export const PURSE_DEF = {
  max: 12,         /* 一共几枚 */
  range: 520,      /* 铜钱飞多远 */
  pvpAtk: 1.2,     /* 对决里铜钱、收账、粉笔头乘多少（单机不看） */
  pick: 34,        /* 离多近算捡到 */
  owe: 3,          /* 一个人最多欠几枚 */
  heal: 0.012,     /* 敌人捡一枚，回最大生命的几成 */
  mate: 0.03,      /* 队友捡一枚，回几成 */
  callCd: 4,       /* 收账冷却 */
  callDmg: 0.5,    /* 收账：路上碰到人，一枚的倍数（攻击 × 倍数 × 2） */
  oweDmg: 0.7,     /* 收账：从欠账的人身上扯出来，一枚的倍数 */
  jolt: 0.26,      /* 收账：第一枚打得人愣多久 */
  fade: 0.82,      /* 同一个人连着挨，后一枚是前一枚的几成 */
  drag: 230,       /* 欠账的人被拽多狠 */
  ruler: 0.5,      /* 戒尺敲一下的倍数 */
  classT: 5,       /* 开课几秒 */
  classR: 200,     /* 学堂多大（半径） */
  chalk: 0.62,     /* 粉笔头一记的倍数 */
  chalkGap: 0.45   /* 同一个人几秒内只挨一记 */
};
tune("hero.luoyin.purse", PURSE_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const purseOf = (f) => ({ ...PURSE_DEF, ...((f.char && f.char.purse) || {}) });
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = 146, COIN = "#f0b260";
const fresh = (n) => ({ n, land: [], back: [], owe: new Map(), cd: 0, at: -9, shows: null });
const S = (f) => f.pouch || (f.pouch = fresh(purseOf(f).max));
export function purseReset(f) { f.pouch = f.char.purse ? fresh(purseOf(f).max) : null; f.klass = null; }
export const emptyPurse = (f) => !!f.char.purse && S(f).n <= 0;
const BASIC = /^(l[1-3]|air|dash)$/;
/* 招式表。R：射手的那一份。袋子空了换成戒尺；收账是把手一伸 */
export function purseMv(D, name, R, empty) {
  if (name === "heavy") return { t: 0.46, a0: 0.15, a1: 0.24, rx: 1, ry: 1, dmg: 0, kb: 0, up: 0, step: 0, cc: false, call: true };
  if (empty && BASIC.test(name)) return { t: 0.38, a0: 0.1, a1: 0.18, rx: 74, ry: 88, dmg: D.ruler, kb: 170, up: 0, step: 0, cc: true, flinch: 0.2, ruler: true };
  return R;
}
/* 弹一枚铜钱 */
export function purseShoot(f, M, dx, dy) {
  const D = purseOf(f), s = S(f); if (s.n <= 0) return; s.n--; s.at = f.anim;
  f.waves.push({ arrow: true, coin: true, x: f.x + dx * 26, y: f.y - 52 + dy * 26, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), z: f.belt ? f.z + dy * 24 : null, spd: 900, range: D.range, r: 38,
    dmg: Math.round(f.atkV * D.pvpAtk * M.dmg * 2), kb: M.kb, up: 0, cc: M.kb > 0, heavy: f.move === "l3", kind: kindOf(f.move), g: 0, gy: f.world.ground, home: f.autoTarget || null });
}
/* 每帧在清掉飞完的东西之前叫一次：飞完的铜钱掉到地上（打中人的，落在那人身后不远） */
export function purseLand(f) {
  if (!f.pouch) return; const s = f.pouch, W = f.world.width;
  for (const w of f.waves) if (w.coin && !w.down && w.dist >= w.range) { w.down = true; const hit = w.hit.size > 0;
    s.land.push({ x: clamp(w.x + (hit ? w.dir * (30 + Math.random() * 50) : 0), 30, W - 30), y: Math.min(w.y, f.world.ground - 4), z: f.belt ? clamp(w.z ?? f.z, 0, f.belt.D) : null, vx: hit ? w.dir * 40 : w.dir * 90, vy: -150, t: 0, on: false, kind: w.kind }); }
}
const floorAt = (f, c) => { let y = f.belt ? f.belt.base.ground + c.z - f.belt.D / 2 : f.world.ground; if (!f.belt) for (const p of f.world.plats || []) { const py = p.y ?? f.world.ground - p.h; if (c.x > p.x && c.x < p.x + p.w && c.y0 <= py + 2 && py < y) y = py; } return y; };
const near = (f, c, r) => Math.abs(f.x - c.x) < r && (c.z != null && f.z != null ? Math.abs(f.z - c.z) < 30 : f.y > c.y - 14 && f.y - 84 < c.y);
const total = (s) => { let n = 0; for (const v of s.owe.values()) n += v; return n; };
/* 重击键：有账可收就收，不然照常普攻 */
export function purseHeavy(f) {
  const s = S(f); if (f.ko || f.busy() || (f.st === "attack" && f.move === "heavy")) return;
  if (s.cd > 0 || !(s.land.length + total(s))) { if (s.cd > 0 && !f.bot && !(f._payTip > f.anim)) { f._payTip = f.anim + 0.6; f.fx.text(f.x, f.y - UP, `收账 ${s.cd.toFixed(1)}`, "#e8cfa0"); } f.attack(); return; }
  f.start("heavy");
}
/* 袋子空了、有账能收、戒尺又够不着人 */
export const purseDry = (f) => { const s = S(f); return s.n <= 0 && s.cd <= 0 && s.land.length + total(s) > 0 && !(f._targets || []).some((T) => !T.ko && Math.abs(T.x - f.x) < 95 && Math.abs(T.y - f.y) < 90); };
/* 手伸出去的那一刻：地上的、欠着的，全往回飞 */
export function purseSwing(f, M) {
  if (!M.call) return; const s = S(f), D = purseOf(f), hurt = new Map(); s.cd = D.callCd; sfx.from(f).purse("call"); f.fx.shake = Math.max(f.fx.shake || 0, 3);
  for (const c of s.land) s.back.push({ x: c.x, y: c.y - 6, z: c.z, kind: c.kind, v: 260 + Math.random() * 120, t: 0, hit: new Set(), hurt });
  s.land = [];
  for (const [T, n] of s.owe) { const b = T.hurtbox(), x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2;
    for (let i = 0; i < n; i++) { const q = { x, y: y + (i - (n - 1) / 2) * 12, z: T.z ?? null, v: 240, t: -i * 0.07, hit: new Set([T]), hurt, rip: T }; s.back.push(q); } }
  s.owe.clear();
}
function sting(f, T, c, k, dir) { /* 一枚打在一个人身上：同一次收账里越往后越轻 */
  const D = purseOf(f), n = c.hurt.get(T) || 0; c.hurt.set(T, n + 1);
  f.hit(T, { dmg: Math.max(1, Math.round(f.atkV * D.pvpAtk * k * 2 * Math.pow(D.fade, n))), kb: c.rip === T ? D.drag : 0, up: 0, dir, heavy: false, hv: 1, cc: !n, flinch: n ? 0 : D.jolt, seg: true }); /* 第一枚把人打得一愣，手上的招断掉 */
}
/* 大招：立起学堂。尘洛复刻也走这里（p 威力） */
export function openClass(f, p = 1) {
  const D = purseOf(f); f.klass = { x: f.x, y: f.belt ? f.y : f.world.ground, z: f.belt ? f.z : null, t: 0, T: D.classT * p, R: D.classR, p, acts: new Map(), chalk: [] };
  sfx.from(f).purse("bell"); f.fx.shake = Math.max(f.fx.shake || 0, 6); f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.45, col: "#f6e7c4", R: D.classR });
}
export function purseUlt(f) { f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.12; f.fx.text(f.x, f.y - UP, f.char.skill.name, f.C.glow, true); openClass(f); }
export const inClass = (q, f) => !!q && Math.abs(f.x - q.x) < q.R && (q.z != null && f.z != null ? Math.abs(f.z - q.z) < q.R * 0.45 : Math.abs(f.y - q.y) < 230);
const handsOn = (T) => T.st === "attack" || T.st === "skill" || T.st === "chase" || T.st === "hover" || T.st === "emerge";
function klassTick(f, dt, targets) {
  const q = f.klass; if (!q) return; q.t += dt; for (const c of q.chalk) c.t += dt; q.chalk = q.chalk.filter((c) => c.t < 0.3); if (q.t >= q.T + 0.35 || (f.ko && q.t < q.T)) { f.klass = null; return; } if (f.remote || q.t >= q.T || q.t < 0.2) return;
  const D = purseOf(f);
  for (const T of targets) { if (T.ko) continue; const a = q.acts.get(T) || { act: T.act || 0, en: T.en, cd: 0 }; q.acts.set(T, a); a.cd -= dt;
    const moved = (handsOn(T) && (T.act || 0) !== a.act) || a.en - T.en > 60; a.en = T.en; if (!moved) continue; if (a.cd > 0 || !inClass(q, T)) { a.act = T.act || 0; continue; }
    a.act = T.act || 0; a.cd = D.chalkGap; const y = T.y - 78; q.chalk.push({ x: T.x, y, t: 0 }); sfx.from(f).purse("chalk");
    f.hit(T, { dmg: Math.round(f.atkV * D.pvpAtk * D.chalk * 2 * q.p), kb: 60, up: 0, dir: Math.sign(T.x - q.x) || 1, heavy: false, cc: true, spell: true }); f.fx.text(T.x, T.y - 118, "上课不许动手", "#f6efe0"); }
}
export function purseTick(f, dt, targets) {
  klassTick(f, dt, targets); const s = f.pouch; if (!s) return;
  if (f.remote) { for (const c of s.back) { c.t += dt; } return; }
  const D = purseOf(f); s.cd = Math.max(0, s.cd - dt);
  for (const [T, n] of s.owe) if (T.ko) { s.owe.delete(T); for (let i = 0; i < n; i++) s.land.push({ x: T.x + (i - 1) * 16, y: T.y - 40, z: T.z ?? null, vx: (i - 1) * 60, vy: -190, t: 0, on: false }); } /* 倒下了：钱掉出来 */
  if (f.ko) return; const mates = (f._mates || []).filter((m) => m !== f && !m.ko);
  s.land = s.land.filter((c) => {
    c.t += dt; if (!c.on) { c.y0 = c.y; c.vy += 1500 * dt; c.x = clamp(c.x + c.vx * dt, 24, f.world.width - 24); c.y += c.vy * dt; const g = floorAt(f, c); if (c.vy > 0 && c.y >= g - 3) { c.y = g - 3; if (c.vy > 260 && !c.hop) { c.hop = true; c.vy = -c.vy * 0.32; c.vx *= 0.5; } else c.on = true; } return true; }
    if (c.t < 0.35) return true;
    if (near(f, c, D.pick)) { s.n = Math.min(D.max, s.n + 1); s.at = f.anim; sfx.from(f).purse("pick"); return false; }
    for (const m of mates) if (near(m, c, D.pick)) { s.n = Math.min(D.max, s.n + 1); s.at = f.anim; f.hit(m, { dmg: 0, gift: Math.round(m.max * D.mate) }); sfx.from(f).purse("pick"); return false; }
    for (const T of targets) { if (T.ko || T.minion || T.st === "burrow" || (s.owe.get(T) || 0) >= D.owe || !near(T, c, D.pick - 6)) continue;
      s.owe.set(T, (s.owe.get(T) || 0) + 1); f.hit(T, { dmg: 0, gift: Math.max(1, Math.round(T.max * D.heal)) }); sfx.from(f).purse("owe"); return false; }
    return true;
  });
  s.back = s.back.filter((c) => {
    c.t += dt; if (c.t < 0) { if (c.rip && !c.rip.ko) { c.x = c.rip.x; } return true; }
    if (c.rip && !c.done) { c.done = true; if (!c.rip.ko) sting(f, c.rip, c, D.oweDmg, Math.sign(f.x - c.rip.x) || 1); }
    c.v = Math.min(1500, c.v + 3600 * dt); const tx = f.x - c.x, ty = f.y - 48 - c.y, l = Math.hypot(tx, ty) || 1, st = c.v * dt;
    if (l <= Math.max(20, st) || c.t > 3) { s.n = Math.min(D.max, s.n + 1); s.at = f.anim; sfx.from(f).purse("pick"); return false; }
    c.x += tx / l * st; c.y += ty / l * st; c.dx = tx / l; c.dy = ty / l; if (c.z != null) c.z += clamp(f.z - c.z, -st, st);
    for (const T of targets) { if (T.ko || c.hit.has(T)) continue; const b = T.hurtbox(); if (c.x > b.x0 - 18 && c.x < b.x1 + 18 && c.y > b.y0 - 16 && c.y < b.y1 + 16 && (c.z == null || T.z == null || Math.abs(T.z - c.z) < 50)) { c.hit.add(T); sting(f, T, c, D.callDmg, Math.sign(c.dx) || 1); } }
    return true;
  });
}
/* 捡到钱的那一头（receive 里最先问）：回一点血，别的什么都不算 */
export function takeGift(f, info) { const v = Math.min(info.gift, f.max - f.hp); if (f.ko) return; if (v > 0) { f.hp += v; f.fx.text(f.x, f.y - 108, `+${Math.round(v)}`, "#7dff8a"); } }
/* 录像、联机对面：高低记成和自己差多少。欠账按 targets 的顺序 */
export function snapPurse(f) {
  const s = f.pouch, q = f.klass, r = Math.round; if (!s && !q) return null; const o = s ? (f._targets || []).map((T) => s.owe.get(T) || 0) : [];
  return [s ? [s.n, +s.cd.toFixed(1), s.land.map((c, i) => [r(c.x), r(c.y - f.y), c.kind ?? i % 3]), s.back.filter((c) => c.t >= 0).map((c) => [r(c.x), r(c.y - f.y), +(c.dx || 0).toFixed(2), +(c.dy || 0).toFixed(2), c.kind ?? 0]), o] : 0, q ? [r(q.x), r(q.y - f.y), q.z == null ? null : r(q.z), +q.t.toFixed(2), +q.T.toFixed(1), q.R, q.chalk.map((c) => [r(c.x), r(c.y - f.y), +c.t.toFixed(2)])] : 0];
}
export function loadPurse(f, v, y) {
  if (!v) { f.pouch = null; f.klass = null; return; } const [a, q] = v;
  if (a) { const s = S(f); if (a[0] !== s.n) s.at = f.anim; s.n = a[0]; s.cd = a[1]; s.land = a[2].map(([x, dy, kind]) => ({ x, y: y + dy, t: 1, on: true, kind })); s.back = a[3].map(([x, dy, dx, d2, kind]) => ({ x, y: y + dy, dx, dy: d2, t: 0, kind })); s.shows = a[4]; } else f.pouch = null;
  f.klass = q ? { x: q[0], y: y + q[1], z: q[2], t: q[3], T: q[4], R: q[5], chalk: q[6].map(([x, dy, t]) => ({ x, y: y + dy, t })), acts: new Map(), p: 1 } : null;
}

/* ---------- 画（竞技场和不死长夜共用） ---------- */
const lazy = (make) => { let v; return () => v || (v = make()); };
const coinPic = lazy(() => { /* 一枚铜钱：外圆内方，边上一圈亮 */
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.translate(32, 32);
  const G = g.createRadialGradient(-7, -8, 2, 0, 0, 25); G.addColorStop(0, "#ffe6ac"); G.addColorStop(0.5, "#e8a552"); G.addColorStop(1, "#a8622a");
  g.fillStyle = "#4a2614"; g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fill(); g.fillStyle = G; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill();
  g.strokeStyle = "#ffdd9a"; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke(); g.strokeStyle = "rgba(110,58,24,0.75)"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.stroke();
  g.fillStyle = "#4a2614"; g.fillRect(-7.5, -7.5, 15, 15); g.strokeStyle = "#ffdd9a"; g.lineWidth = 2; g.strokeRect(-9, -9, 18, 18); g.strokeStyle = "rgba(110,58,24,0.85)"; g.lineWidth = 2.2; for (const a of [0, 1, 2, 3]) { g.save(); g.rotate(a * Math.PI / 2); g.beginPath(); g.moveTo(-3, -14.4); g.lineTo(3, -14.4); g.moveTo(0, -16.4); g.lineTo(0, -12); g.stroke(); g.restore(); } return c;
});
/* 一枚铜钱。r 多大，turn 翻到哪（0 正面，1 侧着），rot 转了多少 */
export function drawCoin(g, x, y, r, rot = 0, turn = 0, flat = false) { g.save(); g.translate(x, y); if (flat) g.scale(1, 0.42); g.rotate(rot); g.scale(Math.max(0.16, Math.abs(Math.cos(turn))), 1); g.drawImage(coinPic(), -r * 1.18, -r * 1.18, r * 2.36, r * 2.36); g.restore(); }
/* 飞着的铜钱：后面拖一道亮线 */
export function drawFlying(g, x, y, dx, dy, r, an, back = false) {
  const L = back ? 46 : 34, G = g.createLinearGradient(x - dx * L, y - dy * L, x, y); G.addColorStop(0, "rgba(255,190,100,0)"); G.addColorStop(1, back ? "rgba(255,206,120,0.85)" : "rgba(255,214,150,0.7)");
  g.save(); g.strokeStyle = G; g.lineWidth = r * 1.1; g.lineCap = "round"; g.beginPath(); g.moveTo(x - dx * L, y - dy * L); g.lineTo(x, y); g.stroke(); g.restore(); drawCoin(g, x, y, r, 0, an * (back ? 26 : 20) + x * 0.02);
}
/* 掉在地上的：平躺着，隔一会儿闪一下 */
export function drawLying(g, c, an, i, rich) {
  if (!c.on) { drawCoin(g, c.x, c.y - 4, 8, 0, an * 18 + i); return; } g.fillStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.ellipse(c.x, c.y + 2.5, 10, 3.2, 0, 0, TAU); g.fill();
  if (rich) { g.fillStyle = "rgba(255,200,90,0.3)"; g.beginPath(); g.ellipse(c.x, c.y, 17, 7, 0, 0, TAU); g.fill(); } drawCoin(g, c.x, c.y, 9, i * 1.7, 0, true);
  const k = (an * 0.7 + i * 0.37) % 1; if (k < 0.16) { const s = 6 * Math.sin(k / 0.16 * Math.PI); g.strokeStyle = "#fff3cf"; g.lineWidth = 1.5; g.lineCap = "round"; g.beginPath(); g.moveTo(c.x + 3 - s, c.y - 4); g.lineTo(c.x + 3 + s, c.y - 4); g.moveTo(c.x + 3, c.y - 4 - s); g.lineTo(c.x + 3, c.y - 4 + s); g.stroke(); }
}
/* 头上的「欠账」：几枚小铜钱串成一串，晃着 */
export function drawOwe(g, x, y, n, an) {
  if (!(n > 0)) return; g.save(); g.translate(x, y); g.rotate(Math.sin(an * 3.4 + x * 0.01) * 0.13); g.strokeStyle = "#c2432f"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-n * 6.5 - 5, -2); g.quadraticCurveTo(0, 5, n * 6.5 + 5, -2); g.stroke();
  for (let i = 0; i < n; i++) drawCoin(g, (i - (n - 1) / 2) * 13, 1.5, 6.6, 0, 0.25 * Math.sin(an * 3 + i)); g.font = "bold 11px system-ui,sans-serif"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,0.75)"; g.fillStyle = "#ffcf8a"; g.strokeText("欠账", 0, -9); g.fillText("欠账", 0, -9); g.restore();
}
/* 学堂。先画后面（地、柱子、屋顶、黑板、书桌），人站在里面。k 0~1 立起来，out 0~1 散掉；foe 对面的 */
export function drawClass(g, q, an, foe, belt) {
  const k = clamp(q.t / 0.32, 0, 1), e = 1 - Math.pow(1 - k, 3), o = clamp((q.t - q.T) / 0.35, 0, 1), R = q.R, left = 1 - clamp(q.t / q.T, 0, 1); if (o >= 1) return;
  g.save(); g.translate(q.x, q.y); g.globalAlpha *= 1 - o; const c = foe ? "255,120,110" : "255,220,160";
  g.save(); g.scale(1, belt ? 0.45 : 0.12); const G = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R); G.addColorStop(0, `rgba(${c},0.1)`); G.addColorStop(0.85, `rgba(${c},0.2)`); G.addColorStop(1, `rgba(${c},0.04)`); g.fillStyle = G; g.beginPath(); g.arc(0, 0, R * e, 0, TAU); g.fill(); g.lineWidth = 5; g.strokeStyle = `rgba(${c},0.25)`; g.beginPath(); g.arc(0, 0, R * 0.97 * e, 0, TAU); g.stroke(); g.strokeStyle = `rgba(${c},0.95)`; g.beginPath(); g.arc(0, 0, R * 0.97 * e, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.stroke(); g.restore();
  const H = 158 * e, X = R * 0.86, rise = (1 - e) * 30; g.lineCap = "round"; g.lineJoin = "round";
  g.globalAlpha *= 0.92; g.fillStyle = "rgba(60,38,28,0.32)"; g.fillRect(-X, -H, X * 2, H); /* 里头暗一点 */
  const post = (x) => { g.fillStyle = "#4a2f20"; g.fillRect(x - 6, -H, 12, H); g.fillStyle = "#8a5c38"; g.fillRect(x - 4, -H, 8, H); g.fillStyle = "#b98350"; g.fillRect(x - 4, -H, 2.6, H); g.fillStyle = "#5c5148"; g.fillRect(x - 9, -7, 18, 8); }; post(-X); post(X);
  /* 黑板 */
  g.save(); g.translate(0, -78 * e + rise); g.fillStyle = "#6b452a"; g.fillRect(-62, -36, 124, 64); g.fillStyle = "#2f4a40"; g.fillRect(-57, -31, 114, 54); g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(-57, -31, 114, 14);
  if (e > 0.6) { g.fillStyle = "rgba(246,239,224,0.92)"; g.font = "bold 20px 'Kaiti SC','KaiTi','STKaiti','Songti SC','Noto Serif SC',serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("不许动手", 0, -7); g.strokeStyle = "rgba(246,239,224,0.7)"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-42, 8); g.quadraticCurveTo(0, 13, 42, 7); g.stroke(); } g.fillStyle = "#8a5c38"; g.fillRect(-46, 23, 92, 4); g.fillStyle = "#fff"; g.fillRect(-20, 20.4, 9, 2.8); g.fillStyle = "#f2c06a"; g.fillRect(-6, 20.4, 7, 2.8); g.restore();
  /* 两边矮桌，上面摊着书 */
  for (const s of [-1, 1]) for (const i of [0, 1]) { const x = s * (R * 0.46 + i * R * 0.24), y = -2; g.fillStyle = "#4a2f20"; g.fillRect(x - 17, y - 21 * e, 34, 5); g.fillStyle = "#a06c40"; g.fillRect(x - 17, y - 22.5 * e, 34, 4); g.fillStyle = "#6b452a"; g.fillRect(x - 14, y - 17 * e, 3.4, 17 * e); g.fillRect(x + 10.6, y - 17 * e, 3.4, 17 * e); g.fillStyle = i ? "#efe3c4" : "#c2583f"; g.fillRect(x - 8, y - 25.6 * e, 15, 3); }
  /* 屋顶：一层一层的茅草，屋脊压一根木头 */
  g.translate(0, -H - rise); g.fillStyle = "#5e4426"; g.beginPath(); g.moveTo(-X - 34, 8); g.lineTo(-X * 0.62, -52); g.lineTo(X * 0.62, -52); g.lineTo(X + 34, 8); g.closePath(); g.fill();
  for (let r = 0; r < 4; r++) { const y0 = -50 + r * 14, w = X * 0.62 + (X * 0.38 + 32) * (r + 1) / 4; g.fillStyle = ["#e0b45e", "#d3a24e", "#c49244", "#b5833a"][r]; g.beginPath(); g.moveTo(-w + 12, y0); g.lineTo(w - 12, y0); g.lineTo(w, y0 + 13); const n = Math.round(w / 9); for (let i = 0; i <= n; i++) g.lineTo(w - i * w * 2 / n, y0 + 13 + (i % 2 ? 5 : 0)); g.closePath(); g.fill(); }
  g.strokeStyle = "#6b452a"; g.lineWidth = 7; g.beginPath(); g.moveTo(-X * 0.64, -53); g.lineTo(X * 0.64, -53); g.stroke();
  /* 檐下一口钟，刚开课时晃 */
  const w = Math.sin(q.t * 16) * 0.5 * Math.exp(-q.t * 1.6) + Math.sin(an * 2) * 0.04; g.translate(X - 26, 12); g.rotate(w); g.strokeStyle = "#5c5148"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 10); g.stroke(); g.fillStyle = "#7a4a1e"; g.beginPath(); g.moveTo(-8.6, 27); g.quadraticCurveTo(-7, 9, 0, 9); g.quadraticCurveTo(7, 9, 8.6, 27); g.fill(); g.fillStyle = "#e3a94e"; g.beginPath(); g.moveTo(-6.8, 25.4); g.quadraticCurveTo(-5.6, 11, 0, 11); g.quadraticCurveTo(5.6, 11, 6.8, 25.4); g.fill(); g.fillStyle = "#4a2614"; g.beginPath(); g.arc(0, 28, 2.4, 0, TAU); g.fill(); g.restore();
}
/* 粉笔头：从黑板那儿一道白线砸到人头上，碎成粉 */
export function drawChalk(g, q, cam = 0) {
  for (const c of q.chalk) { const k = c.t / 0.3, x0 = q.x - cam, y0 = q.y - 84, x = c.x - cam; g.save(); g.lineCap = "round"; g.globalAlpha = 1 - k; if (k < 0.5) { g.strokeStyle = "#fffdf4"; g.lineWidth = 5 * (1 - k); const s = k * 1.7; g.beginPath(); g.moveTo(x0 + (x - x0) * Math.min(1, s), y0 + (c.y - y0) * Math.min(1, s)); g.lineTo(x, c.y); g.stroke(); }
    g.fillStyle = "rgba(255,252,240,0.9)"; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + c.x, r = 8 + 30 * Math.sqrt(k); g.beginPath(); g.arc(x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.8 + 16 * k * k, 3.6 * (1 - k), 0, TAU); g.fill(); } g.restore(); }
}
/* 钱袋还剩几枚（头顶、左上角都用它）：一排小铜钱，花掉的只剩个圈 */
export function drawPurse(g, x, y, n, max, at = 9, gap = 6.4, r = 3.5) {
  g.save(); const w = gap * (max - 1), hot = Math.max(0, 1 - at / 0.25); g.fillStyle = "rgba(0,0,0,0.6)"; g.beginPath(); g.roundRect(x - w / 2 - r - 3, y - r - 2.5, w + r * 2 + 6, r * 2 + 5, r + 2.5); g.fill();
  for (let i = 0; i < max; i++) { const X = x - w / 2 + i * gap; g.beginPath(); g.arc(X, y, r + (i === n - 1 ? hot * 1.6 : 0), 0, TAU); if (i < n) { g.fillStyle = i === n - 1 && hot > 0 ? "#fff0c8" : n <= 2 ? "#ff8f5e" : COIN; g.fill(); } else { g.strokeStyle = "rgba(240,190,120,0.35)"; g.lineWidth = 1; g.stroke(); } } g.restore();
}
export function purseUnder(g, f) {
  if (f._pd) { if (f.pouch) laid(g, warePal(f.C), f.pouch.land, f.anim); return; } /* 「货郎」的学堂在所有人后面，先画好了（pdBack） */
  if (f.klass) drawClass(g, f.klass, f.anim, !(f.isMe || f.isAlly) && !!f.overhead, !!f.belt); const s = f.pouch; if (s) s.land.forEach((c, i) => drawLying(g, c, f.anim, i));
}
export function purseOver(g, f) {
  if (f._pd) { const s = f.pouch; if (f.klass) chalks(g, f, f.klass); if (!s) return; homing(g, warePal(f.C), s.back, f.anim); (f._targets || []).forEach((T, i) => { const n = f.remote ? (s.shows && s.shows[i]) || 0 : s.owe.get(T) || 0; if (!T.ko) tab(g, f, T, T.x, T.y - 186, n); }); return; }
  if (f.klass) drawChalk(g, f.klass); const s = f.pouch; if (!s) return; for (const c of s.back) if (c.t >= 0) drawFlying(g, c.x, c.y, c.dx || 0, c.dy || 0, 9, f.anim, true);
  (f._targets || []).forEach((T, i) => { const n = f.remote ? (s.shows && s.shows[i]) || 0 : s.owe.get(T) || 0; if (n && !T.ko) drawOwe(g, T.x, T.y - 186, n, f.anim); });
}
export const coinWave = (g, f, w) => f._pd ? thrown(g, warePal(f.C), w, f.anim) : drawFlying(g, w.x, w.y, w.dx, w.dy || 0, w.heavy ? 11.5 : 9, f.anim);
export function purseBar(g, f, x, y) { const s = f.pouch; if (s) { const m = purseOf(f).max; (f._pd ? drawers.bind(null, g, f) : drawPurse.bind(null, g))(x, y, s.n, m, f.anim - s.at, Math.min(6.4, 76 / m)); } }
export function purseTags(f, tags) {
  if (f.klass && f.klass.t < f.klass.T) tags.push([`开课 ${(f.klass.T - f.klass.t).toFixed(1)}`, "#f6e7c4"]); const s = f.pouch; if (!s) return;
  if (s.cd > 0) tags.push([`收账 ${s.cd.toFixed(1)}`, "rgba(235,215,185,0.7)"]); else if (s.land.length || total(s)) tags.push([`收账 ${s.land.length + total(s)} 枚`, COIN]);
}

/* ---------- 人机 ---------- */
/* 什么时候收账：有人欠着、钱快花光了、对手正好站在钱和自己中间 */
export function botCall(me, opp, iq) {
  const s = me.pouch; if (!s || s.cd > 0 || me.busy()) return false; const o = total(s), n = s.land.length, mid = s.land.filter((c) => (c.x - opp.x) * (opp.x - me.x) > 0).length;
  if (o + n < 1) return false; const near = Math.abs(opp.x - me.x) < 170 && (o || mid) && (opp.threatening(190, me) || opp.st === "attack"); /* 贴上来了：收账把他的招打断 */
  return (near || s.n <= 1 || o >= 2 || mid >= 4 || (o >= 1 && mid >= 2)) && Math.random() < 0.35 + 0.6 * iq;
}
/* 什么时候开课：人在圈里，要挨打了或者自己血少 */
export const botClass = (me, opp, ad, dy, low) => !me.klass && ad < purseOf(me).classR - 30 && dy < 160 && (opp.threatening(200, me) || low < 0.6 || ad < 120);
/* 对手开着学堂：在里面就先别动手，往外走。返回往哪走，0 = 不用管 */
export const botHush = (me, opp) => { const q = opp.klass; return q && q.t < q.T - 0.2 && inClass(q, me) ? Math.sign(me.x - q.x) || 1 : 0; };
