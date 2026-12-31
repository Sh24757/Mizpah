/* 不死长夜的怪（2026-12-26 新增 16 种）：数值、会做什么、长什么样。老的八种（行尸、奔尸、重尸、夜鸦、萤火灵、跳蛛、岩卫、唤潮者）还在 game.js 和 night-road.js。
   只在玩家玩的老街区出现；剧情关卡、站长的其他地图不用。什么时候出、出多少在 night.js。
   一种怪：name 名字，w/h 大小，hp/sp/dmg 血、速度、伤害，range 多近开始出招，wind/atk/rec 前摇、出手、收招几秒，armor 霸体，fly 会飞，
     gem 打死给几个源晶，pt 给几点天赋进度，from 从第几夜开始出，wt 多常见，max 场上同时最多几只，tip 第一次见到时屏幕上那句话。
   AI 里 f.st：walk 走、wind 前摇（头上有「!」）、atk 出手、rec 收招（破绽）、hurt 挨打僵住（game.js 管）。
   几个开关：f.under 在地底下，打不到；f.tough 受到的伤害乘多少；f.face 朝哪边。 */
import { tune } from "./tune.js?v=1798736618";
import { sfx } from "./sfx.js?v=1798736618";

const M = (o) => ({ atk: 0.25, rec: 0.8, armor: 0, gem: 1, pt: 1, wt: 1, max: 9, mob: true, ...o });
export const SPECIES = {
  hound: M({ name: "尸犬", w: 46, h: 36, hp: 20, sp: 190, dmg: 7, range: 170, wind: 0.38, atk: 0.5, rec: 0.75, col: "#8a5f5c", from: 1.3, wt: 1.1, pack: 3, tip: "成群扑过来。等它跳起来再闪，落地那一下它会愣住" }),
  bloat: M({ name: "胀尸", w: 58, h: 68, hp: 50, sp: 54, dmg: 20, range: 60, wind: 0.85, atk: 0.1, rec: 9, col: "#8c9c52", from: 1.6, wt: 0.55, max: 3, tip: "靠近会炸，打死也会炸。引它炸别的怪，比炸你更痛" }),
  archer: M({ name: "骨弩手", w: 34, h: 74, hp: 28, sp: 74, dmg: 10, range: 470, wind: 0.95, atk: 0.12, rec: 1.7, col: "#cfc7b0", from: 1.8, wt: 0.6, max: 3, roof: true, tip: "红线瞄着你就快闪。箭能砍掉" }),
  thief: M({ name: "偷晶鬼", w: 34, h: 42, hp: 60, sp: 215, dmg: 0, range: 0, wind: 0, atk: 0, rec: 0, col: "#6a5b8f", gem: 12, pt: 6, from: 99, wt: 0, max: 1, tip: "背着一袋源晶到处跑。十几秒后就溜了，快追" }),
  shield: M({ name: "盾尸", w: 46, h: 80, hp: 62, sp: 48, dmg: 11, range: 66, wind: 0.62, atk: 0.24, rec: 0.95, col: "#5b6f8c", gem: 2, pt: 2, from: 2.3, wt: 0.6, max: 3, tip: "正面打不动。绕到身后打，或者用重击把盾砸开" }),
  torcher: M({ name: "掷火尸", w: 36, h: 74, hp: 34, sp: 66, dmg: 9, range: 340, wind: 0.65, atk: 0.2, rec: 1.9, col: "#a65a3c", from: 2.6, wt: 0.55, max: 2, tip: "扔火瓶，地上会烧一阵。火也烧得到别的怪" }),
  slime: M({ name: "缝合肉团", w: 54, h: 46, hp: 56, sp: 150, dmg: 9, range: 0, wind: 0.3, atk: 0, rec: 0.55, col: "#c98d86", pt: 1, from: 3, wt: 0.6, max: 4, tip: "打死会裂成两个小的" }),
  burrower: M({ name: "钻地尸", w: 44, h: 58, hp: 44, sp: 205, dmg: 14, range: 24, wind: 0.62, atk: 0.3, rec: 2, col: "#8a6a4a", gem: 2, pt: 2, from: 3.3, wt: 0.5, max: 2, tip: "在地底下打不到。脚下冒土就躲开，钻出来那两秒是破绽" }),
  wheel: M({ name: "骨轮", w: 54, h: 54, hp: 42, sp: 455, dmg: 13, range: 520, wind: 0.6, atk: 1.5, rec: 0.9, col: "#d5cbb2", gem: 2, pt: 2, from: 3.9, wt: 0.45, max: 2, tip: "原地转几圈就滚过来，跳过去。撞上断墙会晕" }),
  gargoyle: M({ name: "檐兽", w: 56, h: 52, hp: 58, sp: 150, dmg: 14, range: 300, wind: 0.65, atk: 0.9, rec: 1.5, col: "#6f7c93", armor: 24, fly: true, gem: 2, pt: 2, from: 4.2, wt: 0.45, max: 2, roof: true, tip: "在天上是石头，很硬。等它扑下来砸在地上再打" }),
  ringer: M({ name: "摇铃人", w: 40, h: 88, hp: 58, sp: 58, dmg: 0, range: 0, wind: 1.05, atk: 0.3, rec: 4.6, col: "#5a4a78", gem: 3, pt: 3, from: 4.5, wt: 0.3, max: 1, tip: "摇一次铃，叫起来两只。先杀它" }),
  shade: M({ name: "影客", w: 32, h: 72, hp: 32, sp: 118, dmg: 15, range: 0, wind: 0.5, atk: 0.2, rec: 1.6, col: "#4a4170", gem: 2, pt: 2, from: 5.6, wt: 0.4, max: 2, tip: "会闪到你背后捅一刀。它一消失就闪避" }),
  mender: M({ name: "缝补匠", w: 38, h: 70, hp: 46, sp: 82, dmg: 0, range: 0, wind: 0, atk: 0, rec: 0, col: "#7c4a52", gem: 3, pt: 3, from: 5.9, wt: 0.3, max: 1, tip: "拿线给别的怪缝伤口，它们会一直回血。先杀它" }),
  frostling: M({ name: "霜灵", w: 36, h: 46, hp: 30, sp: 104, dmg: 10, range: 420, wind: 0.75, atk: 0.3, rec: 2, col: "#7fc4e8", fly: true, gem: 2, pt: 2, from: 6.3, wt: 0.4, max: 2, tip: "头顶会掉冰锥，看地上的影子躲。砸中会变慢" }),
  lantern: M({ name: "提灯鬼", w: 40, h: 62, hp: 40, sp: 96, dmg: 0, range: 0, wind: 0, atk: 0, rec: 0, col: "#b9c1d8", fly: true, gem: 3, pt: 3, from: 6.8, wt: 0.28, max: 1, tip: "灯光里的怪更硬、更快。先把灯打灭" }),
  jailer: M({ name: "锁链狱卒", w: 72, h: 114, hp: 150, sp: 42, dmg: 19, range: 350, wind: 0.85, atk: 0.5, rec: 1.5, col: "#5d5468", armor: 36, gem: 4, pt: 4, from: 7.2, wt: 0.32, max: 1, tip: "甩出铁链把你拉过去再砸。看见红线就跳" })
};
/* 老怪也写上名字、分数、从第几夜开始，出怪时一起挑 */
export const OLD = {
  walker: { name: "行尸", gem: 1, pt: 1, from: 0, wt: 1.5 }, runner: { name: "奔尸", gem: 1, pt: 1, from: 0, wt: 1.1 },
  spider: { name: "跳蛛", gem: 1, pt: 1, from: 1.1, wt: 0.8, tip: "会跳起来咬人，等它落地再打" }, crow: { name: "夜鸦", gem: 1, pt: 1, from: 2, wt: 0.7 }, wisp: { name: "萤火灵", gem: 1, pt: 1, from: 2.1, wt: 0.6, max: 4 },
  brute: { name: "重尸", gem: 3, pt: 3, from: 1.9, wt: 0.4, max: 3, tip: "很硬，打几下才会破防。它砸地之前躲开" }, sentinel: { name: "岩卫", gem: 3, pt: 3, from: 3.6, wt: 0.35, max: 2, tip: "两只拳头一起砸，左右都打得到。跳起来躲" }, tidecaller: { name: "唤潮者", gem: 3, pt: 3, from: 4.4, wt: 0.3, max: 2, tip: "一次放三颗弹，能砍掉" },
  boss: { name: "长夜之影", gem: 40, pt: 0 }, feast: { name: "宴肉", gem: 1, pt: 0 }
};
for (const k in SPECIES) tune("foe." + k, SPECIES[k], { skip: ["name", "gem", "col"] }); /* 血、伤害、速度站长能在网页上改 */
const FOE_GEM = {}; for (const [k, o] of Object.entries({ ...OLD, ...SPECIES })) Object.defineProperty(FOE_GEM, k, { enumerable: true, get: () => o.gem, set: (v) => { o.gem = v; } });
tune("gem.foe", FOE_GEM);
export const infoOf = (type) => SPECIES[type] || OLD[type] || null;

/* 精英：血厚、个头大，带一两个词缀 */
export const AFFIX = {
  swift: { ch: "疾", col: "#9fe7ff" }, iron: { ch: "铁", col: "#c9ced8" }, blaze: { ch: "燃", col: "#ff9a5c" },
  ward: { ch: "盾", col: "#e9f2ff" }, regen: { ch: "愈", col: "#9ff0b0" }, burst: { ch: "爆", col: "#ff7a9a" }
};

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

/* A：game.js 递过来的工具（S、P、GROUND、WORLD、W、text、burst、shake、hurt、spawn、kill、boom……） */
export function foeKit(A) {
  const S = () => A.S(), P = () => A.S().p, G = () => A.GROUND();
  let haz = []; /* 地上的东西：fire 火、boom 要炸的圈、ice 冰锥、cloud */
  const reset = () => { haz = []; };

  /* ---------------- 走路：会找能跳上去的平台，也会往下跳 ---------------- */
  function route(f, tx, ty) {
    const g = G(), fh = g - f.y, th = g - ty;
    if (th - fh > 46) {
      let best = null, bs = 1e9;
      for (const pl of S().plats) {
        const up = pl.h - fh; if (up < 22 || up > 138 || pl.h > th + 30 || pl.kind === "wall") continue;
        const x = clamp(f.x, pl.x + 8, pl.x + pl.w - 8), s = Math.abs(x - f.x) + 0.7 * Math.abs(clamp(tx, pl.x, pl.x + pl.w) - tx) + (up < 40 ? 30 : 0);
        if (s < bs) { bs = s; best = { x, jump: Math.sqrt(3000 * (up + 24)) }; }
      }
      if (best && bs < 900) return best;
    } else if (fh - th > 46 && fh > 4) return { x: tx, drop: Math.abs(f.x - tx) < 220 };
    return { x: tx };
  }
  function go(f, dt, tx, ty, sp, stop = 0) {
    if (!f.ground) return;
    f.navT = (f.navT || 0) - dt;
    if (f.navT <= 0 || !f.nav) { f.navT = 0.24 + Math.random() * 0.16; f.nav = route(f, tx, ty); }
    const q = f.nav, d = q.x - f.x, far = Math.abs(f.x - P().x) > A.W() * 0.5 + 30 ? 2.3 : 1; /* 还在屏幕外面：走快点，别让人干等 */
    f.vx = Math.abs(d) > (q.jump ? 8 : Math.max(6, stop)) ? Math.sign(d) * sp * far : 0;
    if (q.jump && Math.abs(d) < 12) { f.vy = -q.jump; f.ground = false; f.vx = clamp(tx - f.x, -1, 1) * sp * 0.5; f.nav = null; }
    else if (q.drop) { const pl = S().plats.find((o) => Math.abs(G() - o.h - f.y) < 2 && f.x > o.x - 6 && f.x < o.x + o.w + 6); if (pl && pl.kind !== "wall") { f.dropT = 0.22; f.ground = false; f.nav = null; } }
  }
  const floorAt = (x, y) => { let top = G(); for (const pl of S().plats) { const h = G() - pl.h; if (x >= pl.x && x <= pl.x + pl.w && h >= y - 24 && h < top) top = h; } return top; };
  const face = (f, dx) => { f.face = Math.sign(dx) || f.face; };
  const inBox = (x0, x1, y0, y1) => { const p = P(); return p.x + 14 > x0 && p.x - 14 < x1 && p.y > y0 && p.y - 70 < y1; };
  function strike(f, x0, x1, y0, y1, dmg = f.dmg) { /* 近身打一下；一招只打中一次 */
    if (f.didHit || !inBox(Math.min(x0, x1), Math.max(x0, x1), y0, y1)) return false;
    if (!(P().inv > 0)) f.didHit = true;
    A.hurt(dmg, f.x, f); return true;
  }
  const next = (f, st) => { f.st = st; f.t = 0; if (st === "walk" || st === "wind") f.didHit = false; };
  const shot = (o) => S().shots.push({ life: 3, ...o });
  const fire = (x, y, r, sec, dmg, pal = !!P().pal) => { haz.push({ k: "fire", x, y, r, life: sec, dmg, next: 0.25, s: rnd(0, 9), pal }); /* pal：费尔的靠山放的，烧不到他 */ if (haz.length > 40) haz.shift(); };
  function blast(x, y, r, dmg, o = {}) { /* 炸一圈：玩家挨 dmg，别的怪挨 foe（按自己最大生命的几成） */
    A.boom(x, y, r, o.col || "#c9e06a"); A.burst(x, y, o.col || "#c9e06a", 26, 340); A.shake(9); sfx.gain(0.6).crack();
    const p = P(); if (Math.abs(p.x - x) < r + 12 && Math.abs(p.y - 40 - y) < r + 30 && dmg > 0) A.hurt(dmg, x);
    if (o.foe) for (const f of S().foes) if (f.st !== "dead" && !f.under && f !== o.by && Math.abs(f.x - x) < r + f.w / 2 && Math.abs(f.y - f.h / 2 - y) < r + 40) A.zap(f, Math.max(20, f.maxHp * o.foe * (f.elite || f.type === "boss" ? 0.25 : 1)), { col: "#ffd27a", kb: 240, up: 160, dir: Math.sign(f.x - x) || 1 });
  }

  /* ---------------- 每种怪怎么打 ---------------- */
  const AI = {
    hound(f, dt, dx, adx) {
      if (f.st === "walk") { face(f, dx); go(f, dt, P().x, P().y, f.sp); if (f.ground && adx < f.range && adx > 50 && Math.abs(P().y - f.y) < 90 && f.t > 0.5) { next(f, "wind"); f.vx = 0; } else if (adx <= 50 && f.ground) f.vx = -f.face * f.sp * 0.8; }
      else if (f.st === "wind") { f.vx = 0; face(f, dx); if (f.t > f.wind) { next(f, "atk"); f.vy = -310; f.vx = f.face * clamp(adx * 2.6, 260, 470); f.ground = false; } }
      else if (f.st === "atk") { strike(f, f.x - 24, f.x + 24, f.y - f.h, f.y + 4); if (f.ground && f.t > 0.12) { next(f, "rec"); f.vx = f.face * 120; } }
      else rec(f, dt);
    },
    bloat(f, dt, dx, adx) {
      if (f.st === "walk") { face(f, dx); go(f, dt, P().x, P().y, f.sp); if (adx < f.range && Math.abs(P().y - f.y) < 84 && f.t > 0.3) { next(f, "wind"); f.vx = 0; } }
      else if (f.st === "wind") { f.vx = 0; if (f.t > f.wind) { f.popped = true; blast(f.x, f.y - 34, 128, f.dmg, { foe: 0.6, by: f }); f.gone = true; f.st = "dead"; f.t = 9; A.lose(f); } }
      else next(f, "walk");
    },
    archer(f, dt, dx, adx) {
      f.hopT = (f.hopT || 0) - dt;
      if (f.st === "walk") {
        face(f, dx);
        if (adx < 150 && f.ground && f.hopT <= 0 && Math.abs(P().y - f.y) < 100) { f.hopT = 2.6; f.vy = -300; f.vx = -f.face * 300; f.ground = false; }
        else if (adx > f.range * 0.8) go(f, dt, P().x, f.y, f.sp); else if (f.ground) f.vx = 0;
        if (f.ground && adx < f.range && f.t > 0.7 + (f.wob % 1)) { next(f, "wind"); f.vx = 0; f.ax = P().x; f.ay = P().y - 44; }
      } else if (f.st === "wind") { f.vx = 0; const p = P(); if (f.t < f.wind - 0.26) { f.ax = p.x + (p.vx || 0) * 0.12; f.ay = p.y - 44; face(f, dx); }
        f.aim = Math.atan2(f.ay - (f.y - 50), Math.abs(f.ax - f.x) || 1);
        if (f.t > f.wind) { next(f, "atk"); const a = Math.atan2(f.ay - (f.y - 50), f.ax - f.x); shot({ look: "bolt", x: f.x + Math.cos(a) * 26, y: f.y - 50 + Math.sin(a) * 26, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, life: 1.3, dmg: f.dmg }); sfx.gain(0.5).shoot("ximeng", "arrow"); f.vx = -f.face * 60; } }
      else rec(f, dt);
    },
    thief(f, dt, dx, adx) { /* 只跑不打 */
      f.lifeT = (f.lifeT ?? 17) - dt; const p = P();
      if (f.lifeT <= 0) { A.burst(f.x, f.y - 24, "#c4b5fd", 24, 240); A.text(f.x, f.y - 70, "溜了", "#c4b5fd"); f.gone = true; f.st = "dead"; f.t = 9; A.lose(f); return; }
      if (f.st !== "walk") next(f, "walk");
      f.runT = (f.runT || 0) - dt; if (f.runT <= 0) { f.runT = rnd(0.5, 1.1); f.run = adx < 420 ? -Math.sign(dx) || 1 : Math.random() < 0.5 ? 1 : -1; if (f.x < 160) f.run = 1; if (f.x > A.WORLD() - 160) f.run = -1; }
      f.face = f.run || 1; f.vx = f.face * f.sp * (adx < 420 ? 1 : 0.35);
      if (f.ground && adx < 200 && Math.random() < dt * 1.8) { f.vy = -rnd(420, 620); f.ground = false; }
      if (Math.random() < 0.3) A.burst(f.x - f.face * 14, f.y - 30, "#9fe7ff", 1, 60);
    },
    shield(f, dt, dx, adx) {
      f.turnT = Math.sign(dx) !== f.face ? (f.turnT || 0) + dt : 0; if (f.turnT > 0.55 && f.st !== "atk") { f.face = Math.sign(dx) || f.face; f.turnT = 0; }
      f.brokeT = (f.brokeT || 0) - dt; f.guard = f.brokeT <= 0 && (f.st === "walk" || f.st === "wind");
      if (f.st === "walk") { go(f, dt, P().x, P().y, f.sp, 34); if (adx < f.range && Math.abs(P().y - f.y) < 90 && f.t > 0.5 && Math.sign(dx) === f.face) { next(f, "wind"); f.vx = 0; } }
      else if (f.st === "wind") { f.vx = 0; if (f.t > f.wind) { next(f, "atk"); f.vx = f.face * 190; } }
      else if (f.st === "atk") { strike(f, f.x, f.x + f.face * 78, f.y - 74, f.y); f.vx *= Math.pow(0.02, dt); if (f.t > f.atk) next(f, "rec"); }
      else rec(f, dt);
    },
    torcher(f, dt, dx, adx) {
      if (f.st === "walk") { face(f, dx); if (adx > f.range * 0.85) go(f, dt, P().x, f.y, f.sp); else if (adx < 150 && f.ground) f.vx = -f.face * f.sp * 1.1; else if (f.ground) f.vx = 0; if (f.ground && adx < f.range && f.t > 0.9) { next(f, "wind"); f.vx = 0; } }
      else if (f.st === "wind") { f.vx = 0; face(f, dx); if (f.t > f.wind) { next(f, "atk"); const p = P(), T = 0.78, x0 = f.x + f.face * 12, y0 = f.y - 74, tx = p.x + (p.vx || 0) * 0.25 + rnd(-24, 24), ty = p.y - 4; shot({ look: "bottle", x: x0, y: y0, vx: (tx - x0) / T, vy: (ty - y0 - 450 * T * T) / T, g: 900, life: 2.2, dmg: f.dmg, land: 1 }); } }
      else if (f.st === "atk") { if (f.t > f.atk) next(f, "rec"); }
      else rec(f, dt);
    },
    slime(f, dt, dx, adx) {
      if (f.st === "walk") { face(f, dx); if (f.ground) f.vx = 0; if (f.ground && f.t > f.wind + (f.small ? 0 : 0.15)) { const up = P().y < f.y - 60; f.vy = -(up ? 600 : f.small ? 330 : 300); f.vx = f.face * Math.min(f.sp, adx * 1.6 + 30) * (Math.abs(dx) > A.W() * 0.55 ? 2.2 : 1); f.ground = false; next(f, "atk"); if (P().y > f.y + 60) f.dropT = 0.3; } }
      else if (f.st === "atk") { strike(f, f.x - f.w * 0.45, f.x + f.w * 0.45, f.y - f.h * 0.8, f.y + 4); if (f.ground && f.t > 0.12) { next(f, "rec"); f.vx = 0; f.squash = 0.2; } }
      else { f.squash = (f.squash || 0) - dt; f.vx = 0; if (f.t > f.rec * (f.small ? 0.6 : 1)) next(f, "walk"); }
    },
    burrower(f, dt, dx, adx) {
      const p = P();
      if (f.st === "walk") { /* 在地底下走 */
        if (!f.under) { f.under = true; f.digT = 0; } f.ground = true; f.vy = 0; f.y = G(); f.vx = Math.sign(dx) * Math.min(f.sp * (adx > A.W() * 0.6 ? 1.8 : 1), adx * 6);
        if (Math.random() < 0.35) S().parts.push({ x: f.x + rnd(-14, 14), y: G() - 2, vx: rnd(-40, 40), vy: -rnd(40, 130), g: 420, life: 0.35, col: "#8a6a4a", r: 3 });
        if ((adx < f.range && f.t > 0.5 && p.ground) || f.t > 6) { next(f, "wind"); f.vx = 0; f.y = floorAt(f.x, p.y - 6); sfx.gain(0.5).burrow(); }
      } else if (f.st === "wind") { f.vx = 0; f.vy = 0; f.ground = true; if (Math.random() < 0.6) A.burst(f.x + rnd(-26, 26), f.y - 3, "#a5825c", 1, 130); if (f.t > f.wind) { next(f, "atk"); f.under = false; A.burst(f.x, f.y - 6, "#8a6a4a", 22, 320); A.shake(5); sfx.gain(0.6).emerge(); } }
      else if (f.st === "atk") { f.vx = 0; strike(f, f.x - 46, f.x + 46, f.y - 118, f.y + 4); if (f.t > f.atk) next(f, "rec"); }
      else { f.vx = 0; face(f, dx); if (f.t > f.rec) { A.burst(f.x, f.y - 6, "#8a6a4a", 12, 200); next(f, "walk"); f.under = true; } }
    },
    wheel(f, dt, dx, adx) {
      f.rot = (f.rot || 0) + (f.st === "wind" ? f.face * 22 : f.vx / 27) * dt;
      if (f.st === "walk") { face(f, dx); go(f, dt, P().x, f.y, 120); if (f.ground && adx < f.range && f.t > 0.6) { next(f, "wind"); f.vx = 0; } }
      else if (f.st === "wind") { f.vx = 0; face(f, dx); if (Math.random() < 0.5) A.burst(f.x - f.face * 20, f.y - 4, "#bdb39a", 1, 160); if (f.t > f.wind) { next(f, "atk"); f.x0 = f.x; } }
      else if (f.st === "atk") { f.vx = f.face * f.sp; strike(f, f.x - 26, f.x + 26, f.y - 50, f.y); if (Math.random() < 0.5) A.burst(f.x - f.face * 22, f.y - 3, "#8c85a8", 1, 120);
        const wall = S().plats.find((w) => w.kind === "wall" && f.y > G() - w.h + 1 && f.x + f.face * 34 > w.x && f.x + f.face * 34 < w.x + w.w);
        if (wall || f.x < 40 || f.x > A.WORLD() - 40) { A.shake(6); A.burst(f.x + f.face * 24, f.y - 26, "#d5cbb2", 16, 240); f.st = "hurt"; f.stun = 1.7; f.vx = -f.face * 160; f.dizT = 1.7; sfx.gain(0.5).crack(); return; }
        if (f.t > f.atk || (f.t > 0.5 && (f.x - P().x) * f.face > 230)) next(f, "rec"); }
      else { f.vx *= Math.pow(0.05, dt); if (f.t > f.rec) next(f, "walk"); }
    },
    gargoyle(f, dt, dx, adx) {
      const p = P(); f.tough = f.st === "walk" || f.st === "wind" ? 0.4 : 1;
      if (f.st === "walk") { face(f, dx); const ty = Math.max(A.CEIL() + 20, p.y - 190) + Math.sin(f.wob * 2) * 12; f.vx = clamp((p.x - f.face * 170 - f.x) * 1.6, -f.sp * (adx > A.W() * 0.6 ? 2 : 1), f.sp * (adx > A.W() * 0.6 ? 2 : 1)); f.vy = (ty - f.y) * 2.2; if (adx < f.range && f.t > 1.6 && Math.abs(ty - f.y) < 60) next(f, "wind"); }
      else if (f.st === "wind") { f.vx *= 0.85; f.vy = -40; face(f, dx); if (f.t > f.wind) { next(f, "atk"); const a = Math.atan2(p.y - 20 - f.y, p.x + (p.vx || 0) * 0.15 - f.x); f.vx = Math.cos(a) * 620; f.vy = Math.max(300, Math.sin(a) * 620); } }
      else if (f.st === "atk") { strike(f, f.x - 32, f.x + 32, f.y - 50, f.y + 12); const fl = floorAt(f.x, f.y - 40); if (f.y > fl - 6 || f.t > f.atk) { f.y = Math.min(f.y, fl); f.vx = 0; f.vy = 0; next(f, "rec"); A.shake(7); A.burst(f.x, fl, "#9aa7bd", 20, 260); sfx.gain(0.5).land(true); } }
      else { f.vx = 0; f.vy = 0; if (f.t > f.rec) next(f, "walk"); }
    },
    ringer(f, dt, dx, adx) {
      if (f.st === "walk") { face(f, dx); if (f.ground) { if (adx < 250) f.vx = -f.face * f.sp * 1.25; else if (adx > 460) go(f, dt, P().x, f.y, f.sp); else f.vx = 0; } if (f.t > 1.4 && adx < 620) { next(f, "wind"); f.vx = 0; } }
      else if (f.st === "wind") { f.vx = 0; if (!f.rang && f.t > 0.4) { f.rang = true; sfx.gain(0.6).block(); } if (f.t > f.wind) { next(f, "atk"); f.rang = false; const n = S().foes.filter((o) => o.st !== "dead" && o.by === f).length;
        for (let i = 0; i < 2 && n + i < 4; i++) { const o = A.spawn(Math.random() < 0.35 ? "runner" : "walker", clamp(f.x + f.face * rnd(50, 170) * (i ? -1 : 1), 40, A.WORLD() - 40)); o.y = floorAt(o.x, f.y - 10); o.by = f; o.hp = o.maxHp = Math.round(o.hp * 0.6); o.free = true; rise(o); } } }
      else rec(f, dt);
    },
    shade(f, dt, dx, adx) {
      const p = P(); f.tough = f.st === "walk" ? 0.55 : f.st === "rec" ? 1.4 : 1;
      if (f.st === "walk") { face(f, dx); if (f.ground) { if (adx > 260) go(f, dt, p.x, f.y, f.sp); else if (adx < 170) f.vx = -f.face * f.sp; else f.vx = 0; } if (f.t > 1.5 + (f.wob % 1) && adx < 520 && !(p.hp <= 0)) { f.st = "wind"; f.t = 0; f.didHit = false; f.gone1 = false; f.vx = 0; A.burst(f.x, f.y - 36, "#6a5cb0", 14, 160, 0); } }
      else if (f.st === "wind") { f.vx = 0; if (!f.gone1 && f.t > 0.16) { f.gone1 = true; f.x = clamp(p.x - p.face * 62, 30, A.WORLD() - 30); f.y = floorAt(f.x, p.y - 8); f.face = Math.sign(p.x - f.x) || 1; A.burst(f.x, f.y - 36, "#b9a6ff", 14, 180, 0); } if (f.t > f.wind + 0.16) { next(f, "atk"); f.vx = f.face * 260; A.slash(f.x + f.face * 24, f.y - 44, f.face, "#cdb8ff"); } }
      else if (f.st === "atk") { strike(f, f.x - f.face * 8, f.x + f.face * 84, f.y - 78, f.y + 4); f.vx *= Math.pow(0.02, dt); if (f.t > f.atk) next(f, "rec"); }
      else rec(f, dt);
    },
    mender(f, dt, dx, adx) {
      if (f.st !== "walk") next(f, "walk"); face(f, dx);
      f.pickT = (f.pickT || 0) - dt; if (f.pickT <= 0 || !f.pal || f.pal.st === "dead") { f.pickT = 0.6; let b = null, bs = 0.999; for (const o of S().foes) if (o !== f && o.st !== "dead" && o.type !== "mender" && o.kind == null && Math.abs(o.x - f.x) < 420 && o.hp / o.maxHp < bs) { bs = o.hp / o.maxHp; b = o; } f.pal = b; }
      if (f.pal) { const o = f.pal, v = o.maxHp * (o.elite || o.type === "boss" ? 0.012 : 0.06) * dt; A.foeHeal(o, Math.min(v, o.maxHp - o.hp)); o.hp = Math.min(o.maxHp, o.hp + v); if (Math.random() < 0.12) A.burst(o.x, o.y - o.h * 0.6, "#ff8a9a", 1, 60); if (o.hp >= o.maxHp) f.pal = null; }
      if (f.ground) { if (adx < 230) f.vx = -f.face * f.sp; else if (adx > 420) go(f, dt, P().x, f.y, f.sp); else f.vx = 0; }
    },
    frostling(f, dt, dx, adx) {
      const p = P();
      if (f.st === "walk") { face(f, dx); const ty = Math.max(A.CEIL() + 20, p.y - 160) + Math.sin(f.wob * 2.4) * 14; f.vx = clamp((p.x - f.face * 210 - f.x) * 1.5, -f.sp * (adx > A.W() * 0.6 ? 2.2 : 1), f.sp * (adx > A.W() * 0.6 ? 2.2 : 1)); f.vy = (ty - f.y) * 2; if (adx < f.range && f.t > 1.3) { next(f, "wind"); for (let i = -1; i <= 1; i++) { const x = clamp(p.x + (p.vx || 0) * 0.3 + i * rnd(64, 92), 20, A.WORLD() - 20); haz.push({ pal: !!P().pal, k: "ice", x, y: floorAt(x, p.y - 8), warn: 0.72 + Math.abs(i) * 0.12, life: 1.2, dmg: f.dmg }); } } }
      else if (f.st === "wind") { f.vx *= 0.9; f.vy = Math.sin(f.wob * 4) * 10; if (f.t > f.wind) next(f, "atk"); }
      else if (f.st === "atk") { if (f.t > f.atk) next(f, "rec"); }
      else { f.vx *= 0.94; f.vy = Math.sin(f.wob * 2) * 16; if (f.t > f.rec) next(f, "walk"); }
    },
    lantern(f, dt, dx, adx) {
      const p = P(); if (f.st !== "walk") next(f, "walk"); face(f, dx);
      f.pickT = (f.pickT || 0) - dt; if (f.pickT <= 0) { f.pickT = 0.4; let n = 0, sx = 0; for (const o of S().foes) if (o !== f && o.st !== "dead" && !o.fly && Math.abs(o.x - p.x) < 460) { n++; sx += o.x; } f.goal = n ? sx / n - f.face * 40 : p.x - f.face * 240; }
      for (const o of S().foes) if (o !== f && o.st !== "dead" && o.kind == null && Math.hypot(o.x - f.x, (o.y - o.h / 2 - f.y) * 0.8) < 190) o.litT = 0.15;
      const ty = Math.max(A.CEIL() + 30, p.y - 128) + Math.sin(f.wob * 1.7) * 10; f.vx = clamp((f.goal - f.x) * 1.4, -f.sp * (adx > A.W() * 0.6 ? 2 : 1), f.sp * (adx > A.W() * 0.6 ? 2 : 1)); f.vy = (ty - f.y) * 1.8;
    },
    jailer(f, dt, dx, adx) {
      const p = P();
      if (f.st === "walk") { face(f, dx); go(f, dt, p.x, p.y, f.sp, 60); if (f.ground && f.t > 0.7) { if (adx < 110 && Math.abs(p.y - f.y) < 110) { next(f, "wind"); f.plan = "slam"; f.vx = 0; } else if (adx < f.range && Math.abs(p.y - f.y) < 130 && f.t > 1.5) { next(f, "wind"); f.plan = "hook"; f.vx = 0; f.hy = p.y - 40; } } }
      else if (f.st === "wind") { f.vx = 0; if (f.plan === "hook" && f.t < f.wind - 0.25) { face(f, dx); f.hy = p.y - 40; } if (f.t > (f.plan === "slam" ? 0.62 : f.wind)) { next(f, "atk"); f.hook = 0; if (f.plan === "slam") { A.shake(9); A.burst(f.x + f.face * 60, f.y, "#8c85a8", 20, 280); } else sfx.gain(0.6).swing(true, "selians"); } }
      else if (f.st === "atk") {
        if (f.plan === "slam") { strike(f, f.x - f.face * 16, f.x + f.face * 136, f.y - 70, f.y); if (f.t > 0.24) next(f, "rec"); return; }
        if (f.pull) { if (!(p.st === "dodge") && p.hp > 0 && f.t < 0.42) { p.x += clamp(f.x + f.face * 70 - p.x, -1, 1) * Math.min(Math.abs(f.x + f.face * 70 - p.x), 1150 * dt); p.vx = 0; f.hook = Math.abs(p.x - f.x); } else { f.pull = false; next(f, "wind"); f.plan = "slam"; f.t = 0.12; } return; }
        f.hook = Math.min(f.range + 20, (f.hook || 0) + 1250 * dt); const tip = f.x + f.face * f.hook;
        if (inBox(Math.min(tip - f.face * 44, tip), Math.max(tip - f.face * 44, tip), f.hy - 26, f.hy + 26) && !(p.inv > 0)) { f.pull = true; f.t = 0; A.text(p.x, p.y - 116, "被勾住了", "#ff9a9a"); A.hurt(Math.round(f.dmg * 0.4), f.x, f); }
        else if (f.hook >= f.range + 20) next(f, "rec");
      } else { f.hook = Math.max(0, (f.hook || 0) - 900 * dt); f.pull = false; rec(f, dt); }
    }
  };
  function rec(f, dt) { f.vx *= Math.pow(0.02, dt); if (f.t > f.rec) next(f, "walk"); }
  /* 从地里爬出来：0.8 秒里不动、打不到 */
  function rise(f) { f.riseT = 0.8; f.under = true; f.vx = 0; f.vy = 0; f.ground = true; A.burst(f.x, f.y - 4, "#8a6a4a", 14, 200); }

  /* game.js 每帧叫：返回 true = 这只怪我管（包括正在爬出来的老怪） */
  function think(f, dt, dx, adx) {
    if (f.riseT > 0) { f.riseT -= dt; f.vx = 0; if (Math.random() < 0.4) A.burst(f.x + rnd(-14, 14), f.y - 2, "#8a6a4a", 1, 110); if (f.riseT <= 0) { f.under = f.type === "burrower"; f.t = 0; } return true; }
    if (f.ax2) affixTick(f, dt);
    if (f.litT > 0) f.litT -= dt;
    if (!f.mob || f.st === "hurt") return false;
    const run = (f.hasteK || 1) * (f.litT > 0 ? 1.25 : 1); const sp = f.sp; f.sp = sp * run; AI[f.type](f, dt, dx, adx); f.sp = sp; return true;
  }
  /* 老的地面怪在大地图上怎么走（会上楼、下楼） */
  const roam = (f, dt, adx) => go(f, dt, P().x, P().y, f.sp * (f.hasteK || 1) * (f.litT > 0 ? 1.25 : 1), f.range * 0.8);

  /* ---------------- 精英 ---------------- */
  function promote(f, list) {
    f.elite = true; f.ax2 = {}; f.axs = list; f.sc = 1.32; f.w *= 1.25; f.h *= 1.32; f.hp = f.maxHp = Math.round(f.hp * 4.2); f.dmg = Math.round(f.dmg * 1.25); f.poise = f.armor = Math.max(f.armor, 26);
    for (const a of list) f.ax2[a] = true;
    if (f.ax2.swift) f.hasteK = 1.45;
    if (f.ax2.iron) { f.poise = f.armor = Math.max(f.armor, 60); }
    if (f.ax2.ward) f.ward = f.wardMax = Math.round(f.maxHp * 0.35);
  }
  function affixTick(f, dt) {
    if (f.st === "dead") return;
    if (f.ax2.regen && f.hp < f.maxHp) { const v = Math.min(f.maxHp - f.hp, f.maxHp * 0.02 * dt); f.hp += v; A.foeHeal(f, v); }
    if (f.ax2.ward && f.ward < f.wardMax) { f.wardT = (f.wardT || 0) - dt; if (f.wardT <= 0) f.ward = Math.min(f.wardMax, f.ward + f.wardMax * 0.4 * dt); }
    if (f.ax2.blaze && f.ground && !f.under) { f.trail = (f.trail || 0) - dt; if (f.trail <= 0 && Math.abs(f.vx) > 10) { f.trail = 0.5; fire(f.x, f.y, 26, 2.2, Math.max(2, Math.round(f.dmg * 0.25))); } }
  }
  const eliteName = (f) => (f.axs || []).map((a) => AFFIX[a].ch).join("") + " · " + ((infoOf(f.type) || {}).name || "");

  /* ---------------- 挨打、死 ---------------- */
  /* 打在身上之前：返回这一下还剩多少伤害（0 = 完全没打到）。dir 是这一下往哪边推 */
  function guard(f, dmg, dir, heavy, spell) {
    if (f.under) return 0;
    let k = (f.tough ?? 1) * (f.litT > 0 ? 0.6 : 1) * (f.ax2 && f.ax2.iron ? 0.6 : 1);
    if (f.guard && !spell && dir === -f.face) {
      f.blocked = true; f.brk = (f.brk ?? 60) - (heavy ? 34 : 11); k *= 0.12; /* blocked：这一下不会把它打僵 */ A.burst(f.x + f.face * 24, f.y - 46, "#ffe9b0", 7, 220); sfx.gain(0.6).block();
      if (f.brk <= 0) { f.brk = 60; f.brokeT = 6; f.guard = false; f.st = "hurt"; f.stun = 1.8; f.dizT = 1.8; f.vx = dir * 120; A.text(f.x, f.y - f.h - 30, "破盾", "#ffd36b", true); k = 1; }
      else if (!(f.tellT > S().time)) { f.tellT = S().time + 0.7; A.text(f.x, f.y - f.h - 18, "挡住", "#cfd8ea"); }
    }
    let v = dmg * k;
    if (f.ward > 0) { const a = Math.min(f.ward, v); f.ward -= a; v -= a; f.wardT = 5; if (f.ward <= 0) { A.burst(f.x, f.y - f.h / 2, "#e9f2ff", 18, 260); sfx.gain(0.5).shieldBreak(); } if (v <= 0) return 0.001; } else if (f.ax2 && f.ax2.ward) f.wardT = 5;
    return v;
  }
  const shrink = (o) => { o.small = true; o.w = 32; o.h = 28; o.sc = 0.6; o.sp *= 1.25; }; /* 肉团裂出来的小肉团 */
  function onDeath(f) {
    if (f.type === "bloat" && !f.popped) haz.push({ k: "boom", x: f.x, y: f.y - 30, r: 112, warn: 0.55, life: 0.6, dmg: Math.round(f.dmg * 0.7), foe: 0.55 });
    if (f.type === "slime" && !f.small) for (const d of f.elite ? [-1, 0, 1] : [-1, 1]) { const o = A.spawn("slime", clamp(f.x + d * 18, 30, A.WORLD() - 30)); shrink(o); o.free = true; o.y = f.y; o.hp = o.maxHp = Math.max(6, Math.round(f.maxHp * (f.elite ? 0.12 : 0.34))); o.dmg = Math.max(1, Math.round(f.dmg * 0.6)); o.vx = d * 220; o.vy = -300; o.ground = false; o.st = "atk"; o.didHit = true; }
    if (f.type === "torcher") fire(f.x, f.y, 34, 2, Math.max(2, Math.round(f.dmg * 0.3)), !f.dmg);
    if (f.ax2 && f.ax2.blaze) { fire(f.x, f.y, 80, 3.5, Math.max(2, Math.round(f.dmg * 0.3)), !f.dmg); A.burst(f.x, f.y - 30, "#ff9a5c", 24, 300); }
    if (f.ax2 && f.ax2.burst) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; shot({ look: "spark", x: f.x, y: f.y - f.h / 2, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, life: 1.5, dmg: Math.max(3, Math.round(f.dmg * 0.6)) }); }
  }

  /* ---------------- 地上的火、冰锥、要炸的圈 ---------------- */
  function tick(dt) {
    const p = P(); p.slowT = Math.max(0, (p.slowT || 0) - dt);
    if (!S().picks.length) for (const f of S().foes) if (f.dizT > 0) f.dizT -= dt; /* 有天赋以后由 boons.js 数 */
    if (!haz.length) return;
    for (const h of haz) {
      if (h.k === "boom") { h.warn -= dt; if (h.warn <= 0 && !h.done) { h.done = true; h.life = 0; blast(h.x, h.y, h.r, h.dmg, { foe: h.foe }); } continue; }
      if (h.k === "ice") { h.warn -= dt; h.life = h.warn > 0 ? 1 : h.life - dt * 3; if (h.warn <= 0 && !h.done) { h.done = true; h.life = 0.8; A.burst(h.x, h.y - 6, "#bfe9ff", 10, 200); if (h.pal) { for (const f of S().foes) if (f.st !== "dead" && !f.under && Math.abs(f.x - h.x) < 34 + f.w / 2 && f.y > h.y - 90 && f.y < h.y + 12) A.zap(f, Math.max(20, f.maxHp * (f.elite || f.type === "boss" ? 0.03 : 0.14)), { col: "#bfe9ff" }); } else if (Math.abs(p.x - h.x) < 34 && p.y > h.y - 90 && p.y < h.y + 12) { if (!(p.inv > 0)) p.slowT = 1.6; A.hurt(h.dmg, h.x); } } continue; }
      h.life -= dt; h.next -= dt;
      if (h.next <= 0) { h.next = 0.5; if (!h.pal && Math.abs(p.x - h.x) < h.r + 6 && Math.abs(p.y - h.y) < 26 && p.st !== "dodge") A.scorch(h.dmg, h.x);
        for (const f of S().foes) if (f.st !== "dead" && !f.fly && !f.under && f.type !== "torcher" && !(f.ax2 && f.ax2.blaze) && Math.abs(f.x - h.x) < h.r + f.w / 2 && Math.abs(f.y - h.y) < 30) A.zap(f, Math.max(4, f.maxHp * (f.elite || f.type === "boss" ? 0.01 : 0.07)), { dot: true, col: "#ffab6b" }); }
    }
    haz = haz.filter((h) => h.life > 0);
  }
  /* 弹落地：火瓶碎开 */
  function landed(s) { if (s.look === "bottle") { const y = Math.min(G(), s.y); fire(s.x, floorAt(s.x, y - 20), 58, 3.2, Math.max(2, Math.round(s.dmg * 0.45)), !!s.pal); A.burst(s.x, y - 4, "#ff9a5c", 16, 240); sfx.gain(0.4).crack(); } }

  /* ==================== 画 ==================== */
  const disk = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const oval = (g, x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill(); };
  const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const legs = (g, f, c, w, x, top, k = 1) => { const a = f.ground && Math.abs(f.vx) > 8 ? Math.sin(f.wob * 9 * k) * 10 : 0; line(g, c, w, -x, top, -x + a, -2); line(g, c, w, x, top, x - a, -2); };
  const LOOK = {
    hound(g, f, c, t) { const run = f.st === "walk" && Math.abs(f.vx) > 20 ? Math.sin(f.wob * 16) * 9 : 0, leap = f.st === "atk", low = f.st === "wind" ? 5 : 0, d = "#51363a";
      for (const [x, s] of [[-15, 1], [-9, -1], [11, -1], [17, 1]]) line(g, x === -15 || x === 17 ? d : c, 5, x, -16 + low, leap ? x + (x > 0 ? 13 : -13) : x + run * s, leap ? -6 : -2);
      line(g, d, 5, -20, -24 + low, -31, -34 + Math.sin(t * 9) * 4 + low); oval(g, -2, -21 + low, 22, 10, c); for (let i = -1; i < 3; i++) line(g, "#e6d6bd", 2.4, -8 + i * 6, -28 + low, -6 + i * 6, -16 + low);
      oval(g, 21, -29 + low, 9.5, 8, c); poly(g, c, 14, -34 + low, 16, -46 + low, 22, -35 + low); poly(g, "#e6d6bd", 27, -32 + low, 39, -27 + low, 27, -22 + low); if (leap || f.st === "wind") poly(g, "#7a1d28", 28, -26 + low, 38, -22 + low, 27, -19 + low); disk(g, 23, -31 + low, 2.6, "#ff4d4d"); },
    bloat(g, f, c, t) { const k = f.st === "wind" ? 1 + 0.32 * Math.min(1, f.t / f.wind) + Math.sin(t * 40) * 0.04 : 1 + Math.sin(t * 3) * 0.02, hot = f.st === "wind"; legs(g, f, "#4c5630", 9, 11, -18, 0.6);
      g.save(); g.translate(0, -34); g.scale(k, k); oval(g, 0, 0, 29, 27, c); oval(g, -8, -9, 10, 7, "#b5c271"); line(g, "#4c5630", 3, 4, -22, 9, -6, 5, 10, 10, 22); for (let i = 0; i < 4; i++) line(g, "#2e3520", 2.4, 1 + (i % 2) * 2, -16 + i * 10, 13 + (i % 2) * 2, -14 + i * 10); if (hot) { g.globalAlpha *= 0.65; oval(g, 0, 2, 20, 18, "#ffcf6b"); g.globalAlpha /= 0.65; } for (const [x, y] of [[-16, 8], [14, 13], [18, -8]]) disk(g, x, y, 4, hot ? "#ffd27a" : "#6d7a3e"); g.restore();
      disk(g, 9, -66 - (k - 1) * 30, 10, "#a9b27c"); disk(g, 13, -67 - (k - 1) * 30, 2.6, "#ff4d4d"); line(g, c, 7, 24, -42, 34, -30 + Math.sin(t * 5) * 3); line(g, c, 7, -22, -42, -33, -32); },
    archer(g, f, c, t) { legs(g, f, "#a79f87", 5, 6, -30); line(g, c, 5, 0, -32, 0, -54); for (let i = 0; i < 3; i++) line(g, c, 3, -8, -38 - i * 6, 9, -39 - i * 6); poly(g, "#4a5568", -14, -46, -11, -76, 4, -80, 14, -70, 6, -54, -4, -30); disk(g, 5, -66, 9, c); disk(g, 8, -67, 3, "#23202e"); disk(g, 9, -67, 1.5, "#ff5c5c"); line(g, "#23202e", 2, 3, -59, 12, -60);
      const a = f.st === "wind" || f.st === "atk" ? clamp(f.aim || 0, -1.2, 1.2) : 0.25; g.save(); g.translate(4, -50); g.rotate(a); line(g, c, 5, 0, 0, 16, 0); line(g, "#6b4a30", 6, 8, 0, 34, 0); line(g, "#8d98ad", 4, 30, -15, 35, 0, 30, 15); if (f.st !== "rec") { line(g, "#e8e2cf", 2, 30, -14, f.st === "wind" ? 14 : 26, 0, 30, 14); line(g, "#ffdca0", 3, 12, 0, 42, 0); } g.restore(); },
    thief(g, f, c, t) { legs(g, f, "#433a63", 6, 6, -12, 1.8); oval(g, 0, -20, 11, 13, c); disk(g, 7, -36, 10, c); poly(g, c, -2, -42, -8, -56, 6, -45); poly(g, c, 9, -45, 15, -58, 16, -42); disk(g, 10, -37, 3, "#ffe08a"); disk(g, 14, -35, 1.6, "#2a2340");
      const b = Math.sin(t * 14) * 2; oval(g, -17, -27 + b, 17, 16, "#7a5a3a"); oval(g, -20, -31 + b, 8, 7, "#97734c"); line(g, "#3e2c1c", 4, -8, -38 + b, 6, -28); for (const [x, y, r] of [[-22, -44, 7], [-12, -46, 8], [-28, -38, 5]]) { poly(g, "#9fe7ff", x, y + b - r, x + r * 0.6, y + b, x, y + b + r, x - r * 0.6, y + b); poly(g, "#e8fbff", x, y + b - r, x + r * 0.2, y + b, x - r * 0.3, y + b); } },
    shield(g, f, c, t) { legs(g, f, "#2f3a4c", 8, 9, -28, 0.8); poly(g, c, -19, -26, -16, -62, 14, -62, 18, -26); line(g, "#8fa3bd", 4, -15, -42, 16, -42); disk(g, 2, -70, 11, "#8fa3bd"); poly(g, "#5b6f8c", -10, -72, 0, -88, 13, -72); line(g, "#1b2230", 3, 2, -69, 14, -69); disk(g, 10, -69, 2, "#ff5c5c");
      const sw = f.st === "wind" ? -0.9 : f.st === "atk" ? 0.5 : 0; g.save(); g.translate(-4, -54); g.rotate(sw); line(g, "#6b4a30", 5, -14, 10, 40, -6); poly(g, "#dfe6ef", 38, -12, 58, -11, 40, 0); g.restore();
      if (f.brokeT > 0) { line(g, "#6c7f99", 9, -26, -4, 22, -3); return; } const up = f.st === "atk" || f.st === "rec" ? 10 : 0, x = 20 - up * 1.4; poly(g, "#3c4a60", x - 5, -74 + up, x + 13, -70 + up, x + 13, -14 + up, x + 2, -4 + up, x - 5, -14 + up); poly(g, "#7d92ae", x - 1, -69 + up, x + 9, -66 + up, x + 9, -17 + up, x + 2, -10 + up, x - 1, -16 + up); poly(g, "#ffd27a", x + 4, -54 + up, x + 9, -43 + up, x + 4, -32 + up, x - 1, -43 + up); },
    torcher(g, f, c, t) { legs(g, f, "#4a2c22", 6, 7, -28); poly(g, c, -14, -24, -12, -58, 11, -58, 15, -24, 5, -20, -4, -27); line(g, "#3a2018", 4, -11, -54, 11, -30); for (let i = 0; i < 3; i++) disk(g, -7 + i * 7, -49 + i * 8, 3, "#9fe0a8"); disk(g, 2, -66, 10, "#c08a6a"); disk(g, 7, -67, 2.6, "#ffe08a");
      const fl = Math.sin(t * 14) * 3; poly(g, "#ff8a3c", -9, -70, -8, -86 - fl, -1, -78, 3, -94 + fl, 7, -79, 13, -84, 11, -68); poly(g, "#ffe08a", -4, -71, -1, -80, 3, -85 + fl, 7, -71);
      const up = f.st === "wind" ? -2.3 : f.st === "atk" ? 0.2 : -0.5; g.save(); g.translate(6, -54); g.rotate(up); line(g, c, 6, 0, 0, 22, 0); if (f.st !== "atk" && f.st !== "rec") { oval(g, 28, 0, 6, 7, "#7fbf8a"); disk(g, 33, -5, 4, "#ffb04d"); } g.restore(); },
    slime(g, f, c, t) { const air = !f.ground, sq = f.squash > 0 ? 0.72 : air ? 1.16 : f.st === "walk" ? 1 - 0.14 * Math.min(1, f.t / 0.3) : 1; g.save(); g.scale(2 - sq, sq); g.fillStyle = c; g.beginPath(); g.moveTo(-28, 0); g.bezierCurveTo(-34, -34, -14, -48, 2, -46); g.bezierCurveTo(24, -45, 33, -22, 28, 0); g.closePath(); g.fill(); oval(g, -9, -33, 9, 6, "#e3b1a6"); line(g, "#7a3f45", 3, -20, -14, -4, -20, 12, -12, 24, -17); for (let i = 0; i < 5; i++) line(g, "#5a2c34", 2.4, -16 + i * 9, -21 + (i % 2) * 4, -14 + i * 9, -10 + (i % 2) * 4); for (const [x, y, r] of [[12, -31, 6.5], [-2, -28, 4.5], [21, -24, 4]]) { disk(g, x, y, r, "#fff2dc"); disk(g, x + 2, y, r * 0.45, "#7a1d28"); } g.restore(); },
    burrower(g, f, c, t) { const up = f.st === "atk" ? 1 : 0.72; g.save(); g.beginPath(); g.rect(-70, -170, 140, 171); g.clip(); oval(g, 0, 0, 33, 13, "#5a4430"); g.translate(0, (1 - up) * 26); poly(g, c, -17, 0, -15, -44, -6, -56, 8, -56, 16, -42, 18, 0); poly(g, "#b89468", -7, -4, -6, -40, 7, -40, 8, -4); disk(g, 4, -58, 12, c); poly(g, "#d7a98a", 12, -62, 26, -56, 12, -51); for (const y of [-64, -58]) disk(g, 6, y, 2.4, "#ffcf6b");
      const a = f.st === "atk" ? -1.25 : -0.35 + Math.sin(t * 6) * 0.15; for (const s of [-1, 1]) { g.save(); g.translate(s * 13, -40); g.scale(s, 1); g.rotate(a); line(g, c, 10, 0, 0, 24, 0); for (let i = -1; i <= 1; i++) poly(g, "#efe3c4", 22, i * 6 - 3, 42, i * 8, 22, i * 6 + 3); g.restore(); } g.restore(); oval(g, -20, 1, 13, 6, "#6f5439"); oval(g, 21, 1, 12, 6, "#6f5439"); },
    wheel(g, f, c, t) { g.save(); g.translate(0, -27); g.scale(f.face, 1); g.rotate(f.rot || 0); g.strokeStyle = "#8f866e"; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 23, 0, 7); g.stroke(); g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); line(g, c, 4, 8, 0, 22, 0); poly(g, "#efe8d2", 25, -5, 35, 0, 25, 5); g.restore(); } g.restore();
      disk(g, 0, -28, 11, "#efe8d2"); disk(g, 4, -30, 3.4, "#23202e"); disk(g, -4, -30, 3.4, "#23202e"); const e = f.st === "wind" || f.st === "atk" ? "#ff4d4d" : "#ffb347"; disk(g, 4, -30, 1.7, e); disk(g, -4, -30, 1.7, e); line(g, "#23202e", 2, -4, -21, 5, -21); },
    gargoyle(g, f, c, t) { const stone = f.st === "walk" || f.st === "wind", w = f.st === "rec" ? 0.2 : f.st === "atk" ? -0.9 : Math.sin(t * 9) * 0.55; for (const s of [-1, 1]) { g.save(); g.translate(s * 6, -30); g.scale(s, 1); g.rotate(w); poly(g, s < 0 ? "#49546a" : "#5a6780", 0, 0, 20, -24, 46, -18, 38, -5, 40, 6, 27, 0, 26, 12, 14, 4, 4, 12); g.restore(); }
      oval(g, 0, -22, 15, 17, c); oval(g, 3, -19, 8, 11, "#93a1ba"); disk(g, 9, -41, 11, c); poly(g, "#49546a", 2, -48, -2, -62, 9, -51); poly(g, "#49546a", 13, -51, 20, -63, 19, -47); poly(g, c, 16, -42, 26, -37, 16, -34); disk(g, 13, -42, 3, f.st === "wind" || f.st === "atk" ? "#ff4d4d" : "#ffd27a"); line(g, "#49546a", 6, -7, -8, -10, 0); line(g, "#49546a", 6, 7, -8, 11, 0); if (stone) { g.globalAlpha *= 0.3; oval(g, 0, -26, 17, 26, "#dfe6f2"); g.globalAlpha /= 0.3; line(g, "#3c465a", 2, -8, -30, -2, -22, -6, -14); } },
    ringer(g, f, c, t) { const sway = f.st === "wind" ? Math.sin(t * 22) * 0.5 : Math.sin(t * 2.4) * 0.12; poly(g, c, -20, 0, -13, -62, 11, -62, 19, 0, 8, -5, 0, 0, -9, -5); line(g, "#8a6ec0", 3, -15, -14, 15, -14); poly(g, "#3d3159", -14, -60, -4, -98, 13, -66, 10, -54, -11, -54); disk(g, 5, -67, 7, "#120e1f"); disk(g, 7, -68, 2.4, "#ffe08a"); line(g, "#a99a7a", 5, 22, 0, 24, -84); line(g, c, 7, 6, -52, 22, -48); g.save(); g.translate(24, -84); line(g, "#a99a7a", 5, 0, 0, 16, -4); g.translate(16, -4); g.rotate(sway); poly(g, "#e8bd5a", -5, 2, 5, 2, 11, 24, -11, 24); poly(g, "#ffe7a3", -3, 4, 0, 4, -2, 22, -8, 22); line(g, "#a8782e", 4, -13, 24, 13, 24); disk(g, 0, 28, 4, "#a8782e"); g.restore(); if (f.st === "wind") for (let i = 0; i < 2; i++) { const k = (t * 1.8 + i * 0.5) % 1; g.globalAlpha *= 1 - k; g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.beginPath(); g.arc(40, -74, 12 + k * 34, 0, 7); g.stroke(); g.globalAlpha /= 1 - k || 1; } },
    shade(g, f, c, t) { const w = f.st === "wind" && !f.gone1; if (w) g.globalAlpha *= 1 - f.t / 0.16; else if (f.st === "walk") g.globalAlpha *= 0.42; const lean = f.st === "atk" ? 0.4 : 0.1; g.save(); g.rotate(lean); legs(g, f, "#2a2447", 6, 6, -28, 1.2); poly(g, c, -11, -26, -9, -58, 8, -58, 11, -26); poly(g, "#2a2447", -10, -56, -6, -76, 9, -76, 13, -60, 4, -52); line(g, "#ff5c7a", 4, 3, -66, 13, -66); const s = Math.sin(t * 8) * 5; poly(g, "#b04a78", -6, -58, -30, -52 + s, -44, -42 - s, -26, -44 + s, -6, -50); const a = f.st === "wind" ? -1.7 : f.st === "atk" ? 0.1 : 0.6; for (const d of [0, 1]) { g.save(); g.translate(4, -50 + d * 5); g.rotate(a + d * 0.5); line(g, c, 5, 0, 0, 15, 0); poly(g, "#e6ddff", 15, -3, 38, 0, 15, 3); g.restore(); } g.restore(); },
    mender(g, f, c, t) { legs(g, f, "#3d2530", 6, 7, -20); poly(g, c, -17, -16, -20, -46, -4, -62, 12, -56, 14, -16); poly(g, "#c9b9a0", 0, -18, 2, -46, 14, -44, 15, -18); disk(g, 9, -62, 10, "#d8ccb4"); poly(g, "#d8ccb4", 14, -67, 36, -54, 15, -56); disk(g, 12, -64, 3.4, "#7a1d28"); poly(g, "#3d2530", -4, -68, 8, -84, 20, -68); line(g, "#3d2530", 5, -8, -69, 24, -69); g.save(); g.translate(-18, -46); g.rotate(t * (f.pal ? 5 : 0.6)); disk(g, 0, 0, 12, "#e0506a"); line(g, "#ff9ab0", 3, -9, 0, 9, 0); line(g, "#ff9ab0", 3, 0, -9, 0, 9); g.restore(); const a = f.pal ? -0.5 + Math.sin(t * 12) * 0.3 : 0.3; g.save(); g.translate(8, -44); g.rotate(a); line(g, c, 6, 0, 0, 16, 0); line(g, "#f2f6ff", 3, 12, 2, 46, -2); g.restore(); },
    frostling(g, f, c, t) { const b = Math.sin(t * 3) * 3; for (let i = 0; i < 4; i++) { const a = t * 1.7 + i * TAU / 4, x = Math.cos(a) * 25, y = -23 + Math.sin(a) * 10 + b; poly(g, i % 2 ? "#dff6ff" : "#9fdcf7", x, y - 8, x + 4, y, x, y + 8, x - 4, y); } poly(g, c, 0, -50 + b, 15, -28 + b, 8, -4 + b, 0, 6 + b, -8, -4 + b, -15, -28 + b); poly(g, "#dff6ff", 0, -46 + b, 7, -29 + b, 0, -8 + b, -5, -28 + b); disk(g, 5, -28 + b, 3, "#1c4a66"); disk(g, -4, -28 + b, 2.6, "#1c4a66"); poly(g, "#effbff", -13, -36 + b, -10, -56 + b, -3, -42 + b); poly(g, "#effbff", 13, -36 + b, 11, -58 + b, 3, -42 + b); if (f.st === "wind") { g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.beginPath(); g.arc(0, -26 + b, 22 + 10 * (f.t / f.wind), 0, 7); g.stroke(); } },
    lantern(g, f, c, t) { const s = Math.sin(t * 3) * 4; g.globalAlpha *= 0.88; g.fillStyle = c; g.beginPath(); g.moveTo(-15, -36); g.quadraticCurveTo(-14, -62, 1, -62); g.quadraticCurveTo(16, -62, 15, -36); g.quadraticCurveTo(17, -14, 8 + s, 4); g.quadraticCurveTo(4, -8, -2 + s, 8); g.quadraticCurveTo(-7, -8, -14 + s, 4); g.quadraticCurveTo(-17, -14, -15, -36); g.fill(); g.globalAlpha /= 0.88; oval(g, 6, -46, 4, 6, "#2a3048"); oval(g, -4, -46, 4, 6, "#2a3048"); oval(g, 2, -34, 4, 6, "#2a3048"); line(g, c, 6, 10, -34, 27, -38); line(g, "#8a6a3a", 3, 27, -38, 27, -30); poly(g, "#5a4426", 18, -30, 36, -30, 33, -36, 21, -36); disk(g, 27, -17, 12, "#ffd27a"); disk(g, 27, -17, 7, "#fff6d2"); line(g, "#5a4426", 3, 19, -28, 19, -6); line(g, "#5a4426", 3, 35, -28, 35, -6); line(g, "#5a4426", 5, 17, -5, 37, -5); },
    jailer(g, f, c, t) { legs(g, f, "#2e2a36", 13, 14, -36, 0.6); poly(g, c, -32, -30, -34, -82, -20, -94, 20, -94, 34, -80, 30, -30); poly(g, "#7d7389", -20, -36, -22, -78, 20, -78, 18, -36); line(g, "#2e2a36", 7, -30, -40, 30, -40); disk(g, 16, -34, 5, "#e8bd5a"); line(g, "#e8bd5a", 3, 16, -32, 16, -20); line(g, "#e8bd5a", 3, 22, -32, 24, -22); poly(g, "#4a4456", -14, -92, -11, -116, 13, -116, 17, -92); for (let i = 0; i < 4; i++) line(g, "#a9a0b5", 3, -10 + i * 8, -114, -10 + i * 8, -94); disk(g, 6, -104, 4, f.st === "wind" ? "#ff4d4d" : "#ffb347");
      const slam = f.plan === "slam", a = f.st === "wind" ? (slam ? -2 : -2.6) : f.st === "atk" ? (slam ? 0.7 : 0) : 0.5; line(g, c, 15, -26, -78, -36, -46); g.save(); g.translate(24, -78); g.rotate(a); line(g, c, 15, 0, 0, 30, 0); disk(g, 34, 0, 11, "#a9a0b5"); for (let i = 0; i < 3; i++) line(g, "#d0c8da", 4, 8 + i * 9, -8, 12 + i * 9, 8); g.restore(); }
  };
  function look(g, f, c, time) { g.lineCap = "round"; g.lineJoin = "round"; LOOK[f.type](g, f, c, time); }

  /* 画在怪后面：灯光圈、精英脚下的圈、地底下的土包、瞄准线 */
  function under(g, cam, W, time) {
    for (const h of haz) { const x = h.x - cam; if (x < -160 || x > W + 160) continue;
      if (h.k === "fire") { const k = Math.min(1, h.life * 2), n = Math.max(3, Math.round(h.r / 11)); g.globalAlpha = 0.32 * k; oval(g, x, h.y, h.r, 7, "#ff6a2c"); for (let i = 0; i < n; i++) { const fx = x - h.r + (i + 0.5) * 2 * h.r / n, ht = (18 + 9 * Math.sin(h.s + i * 2.1 + time * 9)) * k; g.globalAlpha = 0.85; poly(g, "#ff8a3c", fx - 6, h.y, fx - 1, h.y - ht, fx + 6, h.y); poly(g, "#ffe08a", fx - 3, h.y, fx, h.y - ht * 0.55, fx + 3, h.y); } }
      else if (h.k === "boom") { const k = 1 - clamp(h.warn / 0.55, 0, 1); g.globalAlpha = 0.16 + 0.2 * k; disk(g, x, h.y, h.r, "#c9e06a"); g.globalAlpha = 0.9; g.strokeStyle = Math.sin(time * 40) > 0 ? "#ffef9a" : "#ff7a4a"; g.lineWidth = 3; g.beginPath(); g.arc(x, h.y, h.r * (0.35 + 0.65 * k), 0, 7); g.stroke(); }
      else if (h.k === "ice") { if (h.warn > 0) { const k = 1 - clamp(h.warn / 0.75, 0, 1); g.globalAlpha = 0.35 + 0.35 * k; oval(g, x, h.y, 34 * (0.4 + 0.6 * k), 6, "#9fdcf7"); const y = h.y - 330 * (h.warn < 0.18 ? h.warn / 0.18 : 1); if (h.warn < 0.34) { g.globalAlpha = 0.95; poly(g, "#dff6ff", x - 9, y - 54, x + 9, y - 54, x, y); } } else { g.globalAlpha = Math.min(1, h.life * 2); for (const d of [-18, -4, 12]) poly(g, "#dff6ff", x + d - 7, h.y, x + d + 2, h.y - 38 + Math.abs(d), x + d + 8, h.y); } }
    }
    g.globalAlpha = 1;
    for (const f of S().foes) {
      if (f.st === "dead") continue; const x = f.x - cam; if (x < -230 || x > W + 230) continue;
      if (f.type === "lantern") { const a = g.createRadialGradient(x + f.face * 26, f.y - 18, 10, x, f.y - 24, 190); a.addColorStop(0, "rgba(255,210,122,0.34)"); a.addColorStop(0.75, "rgba(255,190,90,0.12)"); a.addColorStop(1, "rgba(255,190,90,0)"); g.fillStyle = a; g.beginPath(); g.arc(x, f.y - 24, 190, 0, 7); g.fill(); g.globalAlpha = 0.5; g.strokeStyle = "#ffd27a"; g.lineWidth = 1.5; g.setLineDash([7, 9]); g.beginPath(); g.arc(x, f.y - 24, 186, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      if (f.elite && !f.under) { const col = AFFIX[f.axs[0]].col, r = f.w * 0.75 + Math.sin(time * 4) * 2; g.globalAlpha = 0.75; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(x, f.fly ? f.y + 6 : f.y + 1, r, r * 0.2, 0, 0, 7); g.stroke(); g.globalAlpha = 0.14; oval(g, x, f.y - f.h / 2, f.w * 0.85, f.h * 0.72, col); g.globalAlpha = 1; }
      if (f.type === "burrower" && f.under && !(f.riseT > 0)) { const w = f.st === "wind", k = w ? 1 + f.t : 1; oval(g, x, f.y, 24 * k, 9, "#5a4430"); oval(g, x - 7, f.y - 4, 10, 6, "#8a6a4a"); oval(g, x + 9, f.y - 3, 8, 5, "#7a5c40"); if (w) { g.globalAlpha = 0.5 + 0.4 * Math.sin(time * 30); g.strokeStyle = "#ff8a5c"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, f.y + 1, 48, 9, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } }
      if (f.type === "archer" && f.st === "wind") { const on = f.t > f.wind - 0.26, ty = f.y - 50, L = 900, a = Math.atan2(f.ay - ty, f.ax - f.x); g.globalAlpha = on ? 0.9 : 0.4; g.strokeStyle = "#ff5c5c"; g.lineWidth = on ? 3 : 1.5; g.setLineDash(on ? [] : [8, 8]); g.beginPath(); g.moveTo(x + Math.cos(a) * 30, ty + Math.sin(a) * 30); g.lineTo(x + Math.cos(a) * L, ty + Math.sin(a) * L); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      if (f.type === "wheel" && f.st === "wind") { g.globalAlpha = 0.35 + 0.2 * Math.sin(time * 26); g.fillStyle = "#ff6b5a"; g.fillRect(f.face > 0 ? x + 24 : x - 24 - 420, f.y - 4, 420, 5); g.globalAlpha = 1; }
      if (f.type === "jailer") { const hy = f.hy || f.y - 60; if (f.st === "wind" && f.plan === "hook") { g.globalAlpha = 0.45 + 0.25 * Math.sin(time * 26); g.strokeStyle = "#ff6b5a"; g.lineWidth = 3; g.setLineDash([12, 8]); g.beginPath(); g.moveTo(x + f.face * 30, hy); g.lineTo(x + f.face * (f.range + 20), hy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } else if (f.st === "wind") { g.fillStyle = "#ff81484d"; g.fillRect(f.face > 0 ? x - 16 : x - 120, f.y - 5, 136, 5); }
        if (f.hook > 4 && f.plan === "hook") { const x1 = x + f.face * f.hook, y0 = f.y - 78; g.strokeStyle = "#a9a0b5"; g.lineWidth = 5; g.setLineDash([9, 5]); g.beginPath(); g.moveTo(x + f.face * 30, y0); g.lineTo(x1, hy); g.stroke(); g.setLineDash([]); g.strokeStyle = "#e6e0ee"; g.lineWidth = 5; g.beginPath(); g.arc(x1 - f.face * 2, hy, 11, f.face > 0 ? -1.2 : 1.9, f.face > 0 ? 1.9 : 5); g.stroke(); } }
      if (f.type === "mender" && f.pal && f.pal.st !== "dead") { const x1 = f.pal.x - cam, y1 = f.pal.y - f.pal.h * 0.6, y0 = f.y - 46; g.strokeStyle = "#ff7a92"; g.lineWidth = 2.5; g.setLineDash([9, 6]); g.lineDashOffset = -time * 60; g.beginPath(); g.moveTo(x + f.face * 40, y0); g.quadraticCurveTo((x + x1) / 2, Math.min(y0, y1) - 46, x1, y1); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
      if (f.type === "gargoyle" && f.st === "wind") { g.globalAlpha = 0.5; g.strokeStyle = "#ff6b5a"; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(x, f.y - 20); g.lineTo(P().x - cam, P().y - 20); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    }
  }
  /* 画在怪前面：护盾罩、石像碎屑 */
  function over(g, cam, W, time) {
    if (!S().picks.length) for (const f of S().foes) if (f.dizT > 0 && f.st !== "dead") { const x = f.x - cam; if (x > -60 && x < W + 60) for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; disk(g, x + Math.cos(a) * 15, f.y - f.h - 12 + Math.sin(a) * 4, 2.8, "#ffe08a"); } } /* 晕住的星星（有天赋以后 boons.js 画） */
    for (const f of S().foes) if (f.ward > 0 && f.st !== "dead") { const x = f.x - cam; if (x < -90 || x > W + 90) continue; g.globalAlpha = 0.16 + 0.24 * f.ward / f.wardMax; oval(g, x, f.y - f.h / 2, f.w * 0.72 + 6, f.h * 0.62, "#e9f2ff"); g.globalAlpha = 0.8; g.strokeStyle = "#e9f2ff"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, f.y - f.h / 2, f.w * 0.72 + 6, f.h * 0.62, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  }
  /* 弹长什么样；返回 false = 照老样子画紫球 */
  function shotLook(g, s, x, time) {
    if (!s.look) return false; g.save(); g.translate(x, s.y);
    if (s.look === "bolt") { g.rotate(Math.atan2(s.vy, s.vx)); line(g, "#ffb0a0", 6, -30, 0, -8, 0); line(g, "#f2e3c0", 3.4, -24, 0, 6, 0); poly(g, "#ffffff", 14, 0, 2, -5, 2, 5); poly(g, "#d05a5a", -26, -5, -18, 0, -26, 5); }
    else if (s.look === "bottle") { g.rotate(time * 13); oval(g, 0, 2, 7, 9, "#7fbf8a"); line(g, "#d8f0d8", 4, 0, -7, 0, -12); disk(g, 0, -15, 5, "#ff9a3c"); disk(g, 0, -16, 2.6, "#ffe9a0"); }
    else { disk(g, 0, 0, 9, "rgba(255,122,154,0.45)"); disk(g, 0, 0, 5, "#ffd9e2"); }
    g.restore(); return true;
  }
  /* 画出来最多占多大 [左右, 上]（量出来的）：贴图只贴这一块（pixel.js 的 pixEnd）。加了新怪忘了写也没事，那就整张贴 */
  const SIZE = { hound: [45, 50], bloat: [48, 90], archer: [54, 90], thief: [39, 62], shield: [63, 108], torcher: [48, 96], slime: [45, 58], burrower: [60, 84], wheel: [42, 64], gargoyle: [60, 80], ringer: [72, 108], shade: [62, 88], mender: [60, 88], frostling: [40, 62], lantern: [44, 64], jailer: [80, 122], walker: [34, 76], runner: [36, 73], brute: [66, 120], crow: [28, 34], wisp: [36, 30], spider: [38, 40], sentinel: [116, 108], tidecaller: [46, 98] };
  function box(f) {
    const q = SIZE[f.type]; if (!q) return null; const k = Math.max(1, f.sc || 1) * 1.1, w = q[0] * k + 12, h = q[1] * k + 12;
    return f.st === "dead" ? [Math.max(w, h) + 8, Math.max(w, h), Math.max(w, floorAt(f.x, f.y) - f.y + 10)] : [w, h, f.fly ? Math.max(28, h * 0.6) : Math.max(16, floorAt(f.x, f.y) - f.y + 10)]; /* 倒下的会转过来；跳起来的，影子还在下面的地上 */
  }
  return { think, box, roam, tick, guard, onDeath, promote, shrink, rise, look, under, over, shotLook, landed, eliteName, floorAt, fire, blast, reset, get haz() { return haz; } };
}
