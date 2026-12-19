/* 遗落王城：城堡地宫之后的第七关（站长画的「遗落王城·完整关卡地图」只是概念图，这里全部用代码搭、用代码画）
   从上往下七层：地上城镇和城堡外墙 → 地下监牢 → 机关回廊 → 地下水道 → 古墓亡域 → 水晶洞窟 → 最深处（深层水池、隐藏宝库、秘密洞穴、出口传送门）
   主路：每层走到头顺梯子下一层，左右来回拐；近路：城外的升降台直通地下水道，中间的瀑布竖井一路往下掉进深层水池
   这一关的地板大多是“实心”的（solid）：从下面跳不上去、按下也穿不过去，锁着的房间和密室才藏得住；要往下走就找梯子、洞口、竖井
   机关、水位、宝箱、找到的密室都记在 S.lc 里：换屏幕尺寸重新搭地图时照样还原；每一夜重新来 */
import { mk, addCastleLevel } from "./castle-maps.js?v=1797658673";

const GEMC = "#9fe7ff"; /* 源晶：和右上角的 ◆ 一个颜色（黄色是能量、绿色是生命，不会认错） */
let X = null; /* 当前这一帧的 game 工具（画平台时要读机关状态） */

function fresh() {
  return { found: new Set(), opened: new Set(), broken: new Set(), on: new Set(), hp: {}, wl: {}, crate: {}, door: {}, plate: {}, lift: {}, fight: {}, fs: {}, used: new Set(), gems: [], air: 1, airT: 0, cd: 0, seen: new Set(), was: null };
}

/* ---------------- 地图 ---------------- */
function L7(d) {
  const W = 4000, b = mk(6, d, W), { ST, P } = b, R = Math.round;
  const A = 5 * d, B = 4 * d, C = 3 * d, D = 2 * d, E = d, F = 0;
  const objs = [], waters = [], hidden = [], falls = [], deco = [];
  const O = (o) => { objs.push(o); return o; };
  const solid = (x0, x1, h, ex) => { const pl = P(x0, x1 - x0, h, "layer", ex); pl.solid = 1; return pl; };
  const nos = (pl) => { pl.nos = 1; return pl; }; /* 不在这里刷怪（密室、锁着的房间） */
  const door = (x, base, id, mode, ex) => P(x, 26, base + d, "wall", { base, door: id, dmode: mode, h0: R(base + d), draw: drawDoor, ...(ex || {}) });
  const bwall = (x, base, id, hp, crystal) => P(x, 30, base + d, "wall", { base, bwall: id, hp, crystal: crystal ? 1 : 0, h0: R(base + d), draw: drawBWall });
  const brk = (x0, x1, h, id) => { const pl = solid(x0, x1, h, { brk: id, h0: R(h), draw: drawBrk }); return pl; };
  const chest = (x, h, id, gem, big) => O({ t: "chest", id, x, h: R(h), gem, big });
  const lever = (x, h, id, what) => O({ t: "lever", id, x, h: R(h), what });
  const crystal = (x, h, id, gem) => O({ t: "crystal", id, x, h: R(h), gem, hp: 3 });

  /* ===== 地上城镇：小屋、集市摊子、水井（井下就是监牢）===== */
  [b.street(0, 1180), b.street(1260, 2220), b.street(3580, 420)].forEach((pl) => (pl.solid = 1)); /* 街面也是实心的：只能从水井、城外的升降台下去 */
  b.S("house", { x: 150, w: 300, base: ST, h: 200 }); P(160, 280, ST + 96, "floor"); b.pad(260, ST + 96, "heal"); b.ladder(400, ST, ST + 96);
  b.S("stall", { x: 560, w: 150, base: ST }); b.prize(b.step(560, 150, ST + 44, ST), "energy");
  b.S("house", { x: 800, w: 300, base: ST, h: 240 }); P(810, 280, ST + 110, "floor"); b.ladder(1040, ST, ST + 110); chest(900, ST + 110, "c_town", 6);
  deco.push({ k: "well", x: 1180, w: 80, base: ST });
  b.ladder(1198, A, ST);
  /* ===== 城堡外墙：城堡三层、城墙走道、瞭望塔 ===== */
  b.S("castle", { x: 1500, w: 600, base: ST, h: 300 });
  b.step(1600, 56, ST + 48, ST); P(1510, 580, ST + 96, "floor"); b.pad(1900, ST + 96, "heal");
  b.ladder(2040, ST + 96, ST + 192); P(1510, 580, ST + 192, "floor"); chest(1700, ST + 192, "c_castle", 10);
  P(2100, 880, ST + 128, "walk"); b.S("rampart", { x: 2100, w: 880, base: ST, h: 128 }); b.pad(2600, ST + 128, "energy");
  b.stair(2980, 60, ST + 64, ST);
  const tt = b.tower(3080, 240, [64, 128, 192, 256], 320, "heal"); chest(3150, tt.h, "c_tower", 8);
  b.S("house", { x: 3700, w: 220, base: ST, h: 170 }); b.S("torch", { x: 3640, base: ST });
  /* 城外的升降台：自动上下，街面 ↔ 地下水道（近路） */
  b.room(3480, 100, C, 3 * d);
  const lift1 = P(3486, 88, ST, "lift", { draw: drawLift, nos: 1, cab: ST + 150 });
  O({ t: "lift", id: "lift1", pl: lift1, h0: C, h1: ST, u0: 1, auto: 1, sp: 130 });

  /* ===== 地下监牢（第一层）：牢房里的钥匙、压力板和箱子、旋转刀阵、会碎的地板 ===== */
  b.room(140, 3300, A, d); b.wall(110, A, d, 30); b.wall(3440, A, d, 30);
  solid(140, 1500, A); brk(1500, 1620, A, "a_floor"); solid(1620, 2600, A);
  b.crumble(2600, 120, A); /* 竖井口上的木板：一踩就塌 */
  solid(2720, 2800, A); b.ladder(2814, B, A); solid(2872, 3440, A);
  deco.push({ k: "cells", x: 150, w: 400, base: A });
  b.pad(330, A, "key"); lever(470, A, "lv_cell", "牢门");
  door(560, A, "d_cell", "plate");
  O({ t: "plate", id: "p_cell", x: 740, w: 64, h: A, door: "d_cell", delay: 0.6 });
  P(990, 44, A + 44, "wall", { base: A, crate: { min: 600, max: 1140 }, cid: "crate1", draw: drawCrate });
  b.pad(1380, A, "heal"); deco.push({ k: "shackles", x: 1300, w: 160, base: A });
  lever(1680, A, "lv_blade", "刀阵");
  [1900, 2150, 2400].forEach((x, i) => O({ t: "blade", id: "bl" + i, x, h: A + 78, top: A + d, r: 60, ph: i * 1.3, a: i * 1.3 }));
  O({ t: "plate", id: "p_store", x: 2920, w: 64, h: A, door: "d_store", delay: 3.2 });
  door(3170, A, "d_store", "plate");
  O({ t: "plate", id: "p_store2", x: 3205, w: 50, h: A, door: "d_store", delay: 2 });
  b.pad(3280, A, "energy"); chest(3370, A, "c_store", 12);
  b.S("torch", { x: 1100, base: A }); b.S("torch", { x: 2700, base: A }); b.S("torch", { x: 3300, base: A });

  /* ===== 机关回廊（第二层）：会掉的天花板尖刺、铁链吊板荡过尖刺坑、定时升降的铁闸；左边藏着密室和机关室 ===== */
  b.room(1440, 2000, B, d); b.wall(3440, B, d, 30);
  nos(solid(1440, 1700, B)); b.ladder(1540, B, A); chest(1640, B, "c_h1", 16); crystal(1480, B, "cr_h1", 3);
  hidden.push({ id: "h1", name: "监牢下的密室", x: 1440, w: 260, base: B, h: d });
  bwall(1700, B, "w_h1", 3);
  solid(1700, 1836, B); /* 一直铺到裂墙底下 */ b.ladder(1850, C, B); solid(1908, 2600, B);
  [1960, 2060, 2160].forEach((x, i) => O({ t: "fspike", id: "fs" + i, x, w: 46, base: B, top: B + d }));
  b.spikes(2260, 280, B); b.swing(2290, 70, B + d * 0.42, 34, 1.6, B + d - 6); b.swing(2440, 70, B + d * 0.42, 34, 1.9, B + d - 6);
  P(2600, 120, B, "walk");
  solid(2720, 3440, B);
  door(3220, B, "d_portc", "cycle");
  chest(3370, B, "c_portc", 12);
  b.S("torch", { x: 2900, base: B }); b.S("torch", { x: 1800, base: B });
  /* 机关室：在地下水道拉拉杆，升降台才会动 */
  b.room(200, 500, B, d); b.wall(170, B, d, 30); b.wall(700, B, d, 30);
  nos(solid(300, 700, B)); b.pad(450, B, "energy"); chest(600, B, "c_mech", 12);
  const lift2 = P(216, 80, C, "lift", { draw: drawLift, nos: 1, cab: A - 8 });
  O({ t: "lift", id: "lift2", pl: lift2, h0: C, h1: B, u0: 0, lever: "lv_lift", sp: 70 });
  /* 蓄水池的上半截 */
  b.room(800, 550, B, d);

  /* ===== 地下水道（第三层）：顺流的浅水、水闸转轮、战斗房间（关门打完怪，祭坛三选一）===== */
  b.room(120, 3520, C, d); b.wall(90, C, d, 30); b.wall(3640, C, d, 30);
  solid(120, 2600, C); P(2600, 120, C, "walk"); solid(2720, 3286, C); b.ladder(3300, D, C); solid(3358, 3640, C);
  lever(380, C, "lv_lift", "升降台");
  b.wall(786, C, 40, 14); b.wall(1350, C, 40, 14); /* 蓄水池的池沿 */
  waters.push({ id: "w_cis", x: 800, w: 550, bot: C, lo: 18, hi: R(d * 1.72), lever: "lv_flood", up: 1, start: 0 });
  P(812, 110, C + R(d * 1.55), "walk"); chest(867, C + R(d * 1.55), "c_cis", 14);
  lever(1460, C, "lv_flood", "水闸");
  waters.push({ id: "w_river", x: 1910, w: 650, bot: C, lo: 30, hi: 30, cur: 75, start: 0 });
  door(2760, C, "d_f1", "fight"); door(3240, C, "d_f2", "fight");
  O({ t: "fight", id: "fight", x0: 2790, x1: 3236, base: C, doors: ["d_f1", "d_f2"], foes: ["walker", "runner", "brute"] });
  O({ t: "altar", id: "altar", x: 3010, h: C, fight: "fight" });
  b.S("torch", { x: 600, base: C }); b.S("torch", { x: 1700, base: C }); b.S("torch", { x: 3450, base: C });
  b.S("pillars", { xs: [2850, 3180], base: C, h: d });

  /* ===== 古墓亡域（第四层）：石棺、泡在水里的墓道（拉杆放水）、钥匙门后面的宝库 ===== */
  b.room(140, 3300, D, d); b.wall(110, D, d, 30); b.wall(3440, D, d, 30);
  nos(solid(140, 686, D)); b.ladder(700, E, D); solid(758, 2600, D); P(2600, 120, D, "walk"); solid(2720, 3440, D);
  b.gate(620, D, d); b.pad(250, D, "heal"); chest(420, D, "c_vault", 30, 1);
  waters.push({ id: "w_tomb", x: 1100, w: 500, bot: D, lo: 0, hi: R(d - 4), lever: "lv_drain", up: 0, start: 1 });
  deco.push({ k: "grate", x: 1100, base: D }, { k: "grate", x: 1600, base: D });
  lever(1700, D, "lv_drain", "排水口");
  [3050, 2380, 1900].forEach((x, i) => { P(x, 112, D + 40, "coffin", { base: D }); O({ t: "coffin", id: "cf" + i, x: x + 56, h: D + 40, base: D }); });
  b.S("torch", { x: 2200, base: D }); b.S("torch", { x: 900, base: D }); b.S("pillars", { xs: [1300, 2500, 3250], base: D, h: d });

  /* ===== 水晶洞窟（第五层）：可破坏水晶、加速装置冲过地面尖刺、会碎的地板、移动平台、瀑布后面的暗门 ===== */
  b.room(140, 3820, E, d); b.wall(110, E, d, 30); b.wall(3960, E, d, 30);
  nos(solid(140, 300, E)); nos(brk(300, 420, E, "e_grotto")); nos(solid(420, 670, E)); /* 一直铺到水晶墙底下 */
  hidden.push({ id: "h2", name: "水晶秘窟", x: 140, w: 500, base: E, h: d });
  crystal(220, E, "cr_g1", 4); crystal(540, E, "cr_g2", 4);
  bwall(640, E, "w_grotto", 4, 1);
  solid(670, 2100, E); brk(2100, 2220, E, "e_cave"); solid(2220, 2600, E); P(2600, 120, E, "walk"); solid(2720, 2760, E);
  const mv = P(2770, 90, E, "mover", { draw: drawLift, nos: 1 }); O({ t: "mover", pl: mv, x0: 2770, x1: 3110, sp: 0.8 });
  solid(3200, 3586, E); b.ladder(3600, F, E); solid(3658, 3760, E); nos(solid(3760, 3960, E));
  crystal(900, E, "cr_e1", 3); crystal(1150, E, "cr_e2", 3); crystal(1350, E, "cr_e3", 3);
  O({ t: "speed", x: 1480, w: 70, h: E });
  [[1620, 0], [1780, 0.8], [1940, 1.6]].forEach(([x, ph]) => O({ t: "pspike", x, w: 120, base: E, per: 2.4, ph }));
  falls.push({ x: 3700, w: 50, top: E + d, bot: E, curtain: 1 });
  hidden.push({ id: "h5", name: "瀑布后的暗门", x: 3755, w: 205, base: E, h: d });
  chest(3880, E, "c_fall", 16); crystal(3800, E, "cr_f", 3);
  b.room(2760, 440, F, 2 * d); /* 深层水池上面这一段挖通两层（岸边头顶也空着，能跳上岸） */
  b.S("crystals", { x: 1000, base: E }); b.S("crystals", { x: 3300, base: E }); b.S("torch", { x: 2400, base: E });

  /* ===== 最深处：隐藏宝库、秘密洞穴、深层水池、出口 ===== */
  b.room(140, 640, F, d); nos(solid(140, 780, F)); b.wall(110, F, d, 30); b.wall(780, F, d, 30);
  b.ladder(340, F, E); chest(620, F, "c_hoard", 40, 1); crystal(220, F, "cr_v", 5);
  hidden.push({ id: "h3", name: "隐藏宝库", x: 140, w: 640, base: F, h: d });
  b.room(1700, 590, F, d); b.wall(1670, F, d, 30); nos(solid(1700, 2290, F)); b.ladder(2140, F, E);
  b.pad(1800, F, "heal"); crystal(1960, F, "cr_c1", 3); crystal(2060, F, "cr_c2", 3);
  deco.push({ k: "shrooms", x: 1720, w: 520, base: F });
  hidden.push({ id: "h4", name: "秘密洞穴", x: 1700, w: 560, base: F, h: d });
  bwall(2260, F, "w_cave", 3);
  b.room(2290, 870, F, d); solid(2290, 3160, F);
  waters.push({ id: "w_pool", x: 2290, w: 870, bot: F, lo: R(d * 0.78), hi: R(d * 0.78), start: 0, deep: 1 });
  chest(2980, F, "c_pool", 18);
  P(3160, 30, F + R(d * 0.8), "wall", { base: F }); /* 水池的岸：游到水面跳上去 */
  b.room(3190, 770, F, d); solid(3190, 3960, F); b.wall(3960, F, d, 30);
  b.pad(3400, F, "heal"); b.pad(3480, F, "energy");
  b.S("crystals", { x: 3600, base: F }); b.S("pillars", { xs: [3300, 3700], base: F, h: d });
  /* 中间的竖井：瀑布从监牢顶上一路落进深层水池 */
  falls.push({ x: 2615, w: 90, top: ST - 6, bot: R(d * 0.78) });
  for (const h of hidden) for (const o of objs) if (o.h != null && o.x >= h.x && o.x <= h.x + h.w && o.h >= h.base && o.h < h.base + h.h) o.hid = h.id;

  return b.done({ startX: 90, portals: [{ x: 3850, h: 0 }], lost: true, lc: { objs, waters, hidden, falls, deco, d } });
}
addCastleLevel("遗落王城", L7);

/* ---------------- 小工具 ---------------- */
const lcOf = () => { const S = X.S; return S.lc || (S.lc = fresh()); };
const onTop = (e, pl) => e.ground && Math.abs(X.GROUND - pl.h - e.y) < 2 && e.x > pl.x - 6 && e.x < pl.x + pl.w + 6;
const lerp = (a, b, t) => a + (b - a) * t;
const wlv = (w, L) => Math.round(lerp(w.lo, w.hi, L.wl[w.id] ?? w.start)); /* 水面离这一层地板多高 */
function waterAt(map, L, x, y) {
  for (const w of map.lc.waters) { if (x < w.x || x > w.x + w.w) continue; const sy = X.GROUND - w.bot - wlv(w, L); if (y > sy && y <= X.GROUND - w.bot + 4) return { w, sy, sub: y - sy }; /* 只算这一层的水（下面几层不算） */ }
  return null;
}
function gems(x, y, n, L) { /* 打出一把源晶：飞出来、落地、靠近了吸过来 */
  const total = X.gem(n); if (total <= 0) return;
  const k = Math.min(total, 8);
  for (let i = 0; i < k; i++) L.gems.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -200 - Math.random() * 220, v: Math.floor(total / k) + (i < total % k ? 1 : 0), t: 0, fy: y + 6 });
}
function say(x, y, t, col, big) { X.text(x, y, t, col, big); }

/* ---------------- 每帧 ---------------- */
function restore(map, S) {
  const L = S.lc || (S.lc = fresh());
  for (const pl of map) {
    const id = pl.brk || pl.bwall;
    if (id && L.broken.has(id)) pl.h = -9999;
    if (pl.crate && L.crate[pl.cid] != null) pl.x = L.crate[pl.cid];
    if (pl.door) { if (L.door[pl.door] == null) L.door[pl.door] = pl.dmode === "fight" ? 1 : 0; if (L.door[pl.door] >= 0.5) pl.h = -9999; }
  }
  for (const w of map.lc.waters) if (L.wl[w.id] == null) L.wl[w.id] = w.start;
  for (const o of map.lc.objs) if (o.t === "lift") { if (!L.lift[o.id]) L.lift[o.id] = { u: o.u0, dir: o.u0 ? -1 : 1, wait: 1 }; o.pl.h = Math.round(lerp(o.h0, o.h1, L.lift[o.id].u)); }
}

function pre(x, dt) {
  X = x; const S = x.S, P = x.P, G = x.GROUND, map = S.plats, L = lcOf(), lc = map.lc, d = lc.d, t = S.time;
  const actors = [P, ...S.foes.filter((f) => f.st !== "dead" && !f.fly)];
  L.cd = Math.max(0, L.cd - dt);
  /* 压力板：人站上去、或者箱子压着，门开；离开以后过一会儿关 */
  const crates = map.filter((pl) => pl.crate);
  for (const o of lc.objs) if (o.t === "plate") {
    const on = (P.ground && Math.abs(P.y - (G - o.h)) < 3 && P.x > o.x - 4 && P.x < o.x + o.w + 4) || crates.some((c) => c.x + c.w > o.x + 8 && c.x < o.x + o.w - 8 && c.base === o.h);
    o.down = on; if (on) L.plate[o.id] = o.delay; else L.plate[o.id] = Math.max(0, (L.plate[o.id] || 0) - dt);
  }
  /* 门：压力板门、战斗房间的门、定时升降的铁闸 */
  for (const pl of map) if (pl.door) {
    let want = 0;
    if (pl.dmode === "plate") want = lc.objs.some((o) => o.t === "plate" && o.door === pl.door && L.plate[o.id] > 0) || (pl.door === "d_cell" && L.on.has("lv_cell")) ? 1 : 0;
    else if (pl.dmode === "fight") want = L.fight.fight && L.fight.fight.st === "on" ? 0 : 1;
    else if (pl.dmode === "cycle") want = (t % 4.4) < 2.4 ? 1 : 0;
    const o = L.door[pl.door] ?? 0, n = want > o ? Math.min(1, o + dt * 2.6) : Math.max(0, o - dt * 3.2);
    L.door[pl.door] = n; pl.h = n >= 0.55 ? -9999 : pl.h0;
  }
  /* 升降台、移动平台：站在上面的人跟着走 */
  for (const o of lc.objs) if (o.t === "lift") {
    const s = L.lift[o.id] || (L.lift[o.id] = { u: o.u0, dir: -1, wait: 1 }), pl = o.pl, span = Math.abs(o.h1 - o.h0) || 1;
    const run = o.auto || L.on.has(o.lever);
    if (run) { if (s.wait > 0) s.wait -= dt; else { s.u += s.dir * o.sp * dt / span; if (s.u >= 1 || s.u <= 0) { s.u = Math.max(0, Math.min(1, s.u)); s.dir = -s.dir; s.wait = 1.3; } } }
    const nh = Math.round(lerp(o.h0, o.h1, s.u)), dh = nh - pl.h;
    if (dh) { for (const e of actors) if (onTop(e, pl)) e.y -= dh; pl.h = nh; }
  } else if (o.t === "mover") {
    const pl = o.pl, nx = Math.round(lerp(o.x0, o.x1, 0.5 - 0.5 * Math.cos(t * o.sp))), dx = nx - pl.x;
    if (dx) { for (const e of actors) if (onTop(e, pl)) e.x += dx; pl.x = nx; }
  }
  /* 陷阱 */
  P.spikeCd = (P.spikeCd || 0);
  for (const o of lc.objs) {
    if (o.t === "blade") { /* 旋转双刃：拉杆拉下就停住、横着，人能从底下走过去 */
      const stop = L.on.has("lv_blade"); o.a = stop ? 0 : (o.a || 0) + dt * 3.4;
      o.cdT = Math.max(0, (o.cdT || 0) - dt);
      if (stop || P.inv > 0 || S.over || o.cdT > 0) continue;
      const cx = o.x, cy = G - o.h;
      let hit = null;
      for (const s of [-1, 1]) for (let k = 0.25; k <= 1.001 && !hit; k += 0.25) {
        const px = cx + Math.cos(o.a) * o.r * k * s, py = cy + Math.sin(o.a) * o.r * k * s;
        if (Math.abs(px - P.x) < 16 && py > P.y - 66 && py < P.y + 2) hit = [px, py];
      }
      if (hit) { o.cdT = 1.2; x.hurt(9, P.x - P.face * 10); x.burst(hit[0], hit[1], "#e6ecff", 8, 200); } /* 往前推，不往回弹：走得慢的人也能一口气冲过刀阵 */
    } else if (o.t === "fspike") { /* 天花板上的尖刺：人走到底下，抖一下就砸下来 */
      const f = L.fs[o.id] || (L.fs[o.id] = { st: "up", t: 0, y: 0 });
      f.t += dt;
      const under = P.x > o.x - 26 && P.x < o.x + o.w + 26 && P.y <= G - o.base + 2 && P.y > G - o.top;
      if (f.st === "up" && under) { f.st = "warn"; f.t = 0; }
      else if (f.st === "warn" && f.t > 0.5) { f.st = "fall"; f.t = 0; f.vy = 0; }
      else if (f.st === "fall") {
        f.vy += 2600 * dt; f.y += f.vy * dt;
        const bot = G - o.top + 28 + f.y;
        if (P.inv <= 0 && P.x > o.x - 10 && P.x < o.x + o.w + 10 && bot > P.y - 66 && bot - 30 < P.y) { x.hurt(12, o.x + o.w / 2); }
        if (bot >= G - o.base) { f.st = "down"; f.t = 0; x.burst(o.x + o.w / 2, G - o.base, "#b9b4c8", 12, 180); x.shake(3); }
      } else if (f.st === "down" && f.t > 2.2) { f.st = "up"; f.t = 0; f.y = 0; }
    } else if (o.t === "pspike") { /* 地面尖刺：一会儿伸出来、一会儿缩回去 */
      const ph = ((t + o.ph) % o.per); o.up = ph < 1.0; o.warn = ph > o.per - 0.35;
      if (o.up && P.spikeCd <= 0 && P.vy >= 0 && P.x > o.x - 2 && P.x < o.x + o.w + 2 && Math.abs(P.y - (G - o.base)) < 3) {
        P.spikeCd = 0.8; x.hurt(10, P.x - P.face * 10); if (!S.over) { P.vy = -560; P.ground = false; P.dropT = 0; } x.burst(P.x, P.y, "#d8dcea", 8, 160);
      }
    } else if (o.t === "speed") { /* 加速装置 */
      if (P.ground && Math.abs(P.y - (G - o.h)) < 3 && P.x > o.x && P.x < o.x + o.w) { if (!(P.boostT > 0.5)) { say(P.x, P.y - 110, "加速！", "#9ff4ff"); x.burst(P.x, P.y - 10, "#9ff4ff", 10, 200); } P.boostT = 2.6; }
    }
  }
  P.boostT = Math.max(0, (P.boostT || 0) - dt);
  const free = (P.st === "run" || P.st === "jump" || P.st === "idle") && (x.input.left || x.input.right); /* 只在按着方向时改速度（不然松手滑行时会越乘越快） */
  if (P.boostT > 0 && free && Math.abs(P.vx) > 20) { P.vx *= 1.65; if (Math.random() < 0.5) S.parts.push({ x: P.x - P.face * 14, y: P.y - Math.random() * 60, vx: -P.vx * 0.2, vy: 0, g: 0, life: 0.2, col: "#9ff4ff", r: 2 }); }
  /* 水位：拉杆拉下，水慢慢涨 / 退 */
  for (const w of lc.waters) if (w.lever) { const target = L.on.has(w.lever) ? (w.up ? 1 : 0) : w.start; const c = L.wl[w.id] ?? w.start; L.wl[w.id] = target > c ? Math.min(target, c + dt * 0.22) : Math.max(target, c - dt * 0.3); }
  /* 水：浅水走得慢，水流推人；深水游泳，憋气 */
  const wa = waterAt(map, L, P.x, P.y), was = P.swim;
  P.swim = false;
  if (wa) {
    const deep = wa.sub > (was ? 30 : 54); /* 已经在游：浮在水面上也算在游 */
    if (!L.was && wa.sub > 6 && P.vy > 120) { x.burst(P.x, wa.sy, "#9fd8ff", 14, 220); }
    if (P.st === "plunge" && deep) { P.st = "jump"; P.vy = Math.min(P.vy, 260); }
    if (free) P.vx *= deep ? 0.66 : 0.8;
    if (wa.w.cur && P.ground) P.x = Math.max(wa.w.x, Math.min(wa.w.x + wa.w.w, P.x + wa.w.cur * dt));
    P.wjT = Math.max(0, (P.wjT || 0) - dt);
    if (deep && !P.ground && P.st !== "dodge" && P.wjT <= 0) {
      P.swim = true;
      if (P.st === "hurt" && P.t > 0.35) P.st = "jump"; /* 在水里挨打：踩不到地也要能缓过来，不然一直僵着 */
      const inp = x.input, dive = inp.down || inp.ay > 0.5, up = inp.up || inp.ay < -0.5;
      let acc = wa.sub > 46 ? (dive ? 560 : -260) : 760; if (up) acc -= 640;
      P.vy += acc * dt; P.vy *= Math.pow(0.12, dt); P.vy = Math.max(-300, Math.min(260, P.vy));
      if (P.jumps < 1) P.jumps = 1;
    }
    if (wa.sub > 68) { L.air = Math.max(0, L.air - dt / 8); if (Math.random() < dt * 3) S.parts.push({ x: P.x + P.face * 6, y: P.y - 60, vx: 0, vy: -60, g: -40, life: 0.8, col: "#cfeeff", r: 2 }); }
    else L.air = Math.min(1, L.air + dt * 0.7);
    if (L.air <= 0 && !S.over) { L.airT -= dt; if (L.airT <= 0) { L.airT = 1; x.hurt(5, P.x); say(P.x, P.y - 110, "喘不上气", "#9fd8ff"); } }
  } else L.air = Math.min(1, L.air + dt * 0.7);
  L.was = !!wa;
  /* 瀑布：从下面经过往下压一下 */
  for (const f of lc.falls) if (!P.ground && P.x > f.x && P.x < f.x + f.w && P.y < G - f.bot && P.y > G - f.top) P.vy += 520 * dt;
}

function post(x, dt) {
  X = x; const S = x.S, P = x.P, G = x.GROUND, map = S.plats, L = lcOf(), lc = map.lc, inp = x.input;
  /* 推箱子：顶着箱子走就推着走 */
  const mvDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0) || (Math.abs(inp.ax) > 0.3 ? Math.sign(inp.ax) : 0);
  for (const pl of map) if (pl.crate && mvDir && P.ground && Math.abs(P.y - (G - pl.base)) < 3) {
    const sp = 120 * dt;
    if (mvDir > 0 && Math.abs(P.x - (pl.x - 6)) < 3) { pl.x = Math.min(pl.crate.max, pl.x + sp); P.x = pl.x - 6; }
    else if (mvDir < 0 && Math.abs(P.x - (pl.x + pl.w + 6)) < 3) { pl.x = Math.max(pl.crate.min, pl.x - sp); P.x = pl.x + pl.w + 6; }
    L.crate[pl.cid] = pl.x;
  }
  /* 找到密室 */
  for (const h of lc.hidden) if (!L.found.has(h.id) && P.x > h.x + 8 && P.x < h.x + h.w - 8 && P.y <= G - h.base + 2 && P.y > G - h.base - h.h) {
    L.found.add(h.id); say(P.x, P.y - 130, "发现隐藏区域 · " + h.name, "#ffe08a", true); x.burst(P.x, P.y - 50, "#ffe08a", 18, 240);
  }
  /* 第一次站到会碎的地板上：提示一句 */
  for (const pl of map) if (pl.brk && pl.h > 0 && onTop(P, pl) && !L.seen.has(pl.brk)) { L.seen.add(pl.brk); say(P.x, P.y - 110, "地板有裂缝 · 跳起来往下砸能砸开", "#e8dcc0"); }
  /* 战斗房间：进去门就关，打完开门、祭坛亮起来 */
  for (const o of lc.objs) if (o.t === "fight") {
    const f = L.fight[o.id] || (L.fight[o.id] = { st: "idle", t: 0 });
    if (f.st === "idle" && P.x > o.x0 + 30 && P.x < o.x1 - 30 && Math.abs(P.y - (G - o.base)) < 60) {
      f.st = "on"; f.t = 0; f.list = []; say(P.x, P.y - 130, "门关上了 · 打倒守卫", "#ff9aa6", true); x.shake(5);
    }
    if (f.st === "on") {
      f.t += dt;
      if (!f.spawned && f.t > 0.8) { f.spawned = true; o.foes.forEach((ty, i) => { const e = x.spawn(ty, o.x0 + 80 + i * 150); if (e) { e.y = G - o.base; e.ground = true; e.vy = 0; f.list.push(e); x.burst(e.x, e.y - 40, "#ff9aa6", 14, 200); } }); }
      const alive = (f.list || []).filter((e) => e.st !== "dead" && S.foes.includes(e) && e.x > o.x0 - 40 && e.x < o.x1 + 40 && Math.abs(e.y - (G - o.base)) < lc.d * 1.2);
      if (f.spawned && (!alive.length || f.t > 45)) { f.st = "done"; say(P.x, P.y - 130, "门开了 · 祭坛亮起来了", "#c8b4ff", true); x.burst((o.x0 + o.x1) / 2, G - o.base - 60, "#c8b4ff", 24, 260); }
    }
  }
  /* 源晶 */
  L.gems = L.gems.filter((g) => {
    g.t += dt;
    const dx = P.x - g.x, dy = P.y - 40 - g.y, dist = Math.hypot(dx, dy);
    if (g.t > 0.35 && dist < 150) { const k = Math.min(1, dt * 9); g.x += dx * k; g.y += dy * k; }
    else { g.vy += 900 * dt; g.x += g.vx * dt; g.y = Math.min(g.fy, g.y + g.vy * dt); if (g.y >= g.fy) { g.vx *= 0.8; g.vy = 0; } }
    if (g.t > 0.35 && dist < 30) { S.crystals += g.v; S.score += 2; say(g.x, g.y - 20, "+" + g.v + "◆", GEMC); return false; }
    return g.t < 40;
  });
}

/* 按攻击：附近的宝箱、拉杆、水晶、裂开的墙、石棺、祭坛（远程角色也能用，不用真的砍中） */
function press(x) {
  X = x; const S = x.S, P = x.P, G = x.GROUND, map = S.plats, L = lcOf(), lc = map.lc;
  if (L.cd > 0) return;
  const near = (ox, oh, w) => Math.abs(P.x - ox) < w / 2 + 62 && P.y <= G - oh + 40 && P.y > G - oh - 170;
  let best = null, bd = 1e9;
  const cand = (o, ox, oh, w, fn) => { if (!near(ox, oh, w)) return; const dd = Math.abs(P.x - ox); if (dd < bd) { bd = dd; best = fn; } };
  for (const o of lc.objs) {
    if (o.t === "chest" && !L.opened.has(o.id)) cand(o, o.x, o.h, o.big ? 70 : 52, () => {
      L.opened.add(o.id); x.shake(3); x.burst(o.x, G - o.h - 20, "#ffe08a", 16, 220);
      gems(o.x, G - o.h - 30, o.gem, L); say(o.x, G - o.h - 70, o.big ? "大宝箱！" : "宝箱", "#ffe08a", !!o.big);
      if (o.big) { P.hp = Math.min(P.max, P.hp + 40); x.gainEn(40); say(P.x, P.y - 120, "生命 +40 · 能量 +40", "#90ffc1"); }
    });
    else if (o.t === "lever") cand(o, o.x, o.h, 30, () => {
      if ((L.lvT || 0) > X.S.time) return; L.lvT = X.S.time + 0.6; /* 按住攻击连发时不会来回乱拉 */
      const on = !L.on.has(o.id); if (on) L.on.add(o.id); else L.on.delete(o.id);
      x.shake(2); x.burst(o.x, G - o.h - 30, "#d8c08a", 8, 140);
      const msg = { lv_cell: on ? "牢门打开了" : "牢门关上了", lv_blade: on ? "刀阵停了" : "刀阵又转起来了", lv_lift: on ? "升降台动起来了" : "升降台停了", lv_flood: on ? "水闸打开 · 蓄水池在涨水" : "水闸关上 · 水在退", lv_drain: on ? "排水口打开 · 墓道里的水在退" : "排水口关上 · 水又涨回来" }[o.id];
      say(o.x, G - o.h - 90, msg || "拉杆", "#e8dcc0");
    });
    else if (o.t === "crystal" && !L.broken.has(o.id)) cand(o, o.x, o.h, 36, () => {
      const hp = (L.hp[o.id] ?? o.hp) - 1; L.hp[o.id] = hp; x.burst(o.x, G - o.h - 24, GEMC, 8, 180);
      if (hp <= 0) { L.broken.add(o.id); gems(o.x, G - o.h - 30, o.gem, L); x.shake(2); }
    });
    else if (o.t === "coffin" && !L.opened.has(o.id)) cand(o, o.x, o.h, 100, () => {
      L.opened.add(o.id); x.burst(o.x, G - o.h - 10, "#b8b2a0", 14, 160);
      const r = (o.id.charCodeAt(2) + S.night) % 4;
      if (r === 0) { const e = x.spawn("walker", o.x + 40); if (e) { e.y = G - o.base; e.ground = true; } say(o.x, G - o.h - 50, "棺材里爬出来一个！", "#ff9aa6"); }
      else if (r === 1) { P.hp = Math.min(P.max, P.hp + 15); say(o.x, G - o.h - 50, "生命 +15", "#90ffc1"); }
      else gems(o.x, G - o.h - 20, 4, L);
    });
    else if (o.t === "altar" && !L.used.has(o.id)) cand(o, o.x, o.h, 80, () => {
      const f = L.fight[o.fight]; if (!f || f.st !== "done") { say(o.x, G - o.h - 80, "祭坛还没亮", "#b8b2c8"); return; }
      L.used.add(o.id); x.burst(o.x, G - o.h - 40, "#c8b4ff", 24, 240); x.bless();
    });
  }
  for (const pl of map) if (pl.bwall && pl.h > 0) cand(pl, pl.x + pl.w / 2, pl.base, pl.w, () => {
    const hp = (L.hp[pl.bwall] ?? pl.hp) - 1; L.hp[pl.bwall] = hp; x.burst(pl.x + pl.w / 2, G - pl.base - 50, pl.crystal ? GEMC : "#9a93a8", 10, 200); x.shake(2);
    if (hp <= 0) { L.broken.add(pl.bwall); pl.h = -9999; say(pl.x, G - pl.base - 100, pl.crystal ? "水晶碎了 · 后面有路" : "墙塌了 · 后面有路", "#ffe08a"); x.burst(pl.x + pl.w / 2, G - pl.base - 50, pl.crystal ? GEMC : "#9a93a8", 26, 280); if (pl.crystal) gems(pl.x, G - pl.base - 40, 3, L); }
  });
  if (best) { L.cd = 0.16; best(); }
}

/* 在水里按跳：靠近水面就跳出水，不然往上划一下 */
function jump(x) {
  X = x; const S = x.S, P = x.P, L = lcOf();
  if (P.st === "hurt" || P.st === "dodge" || P.st === "skill" || P.st === "aim" || S.over) return false;
  const wa = waterAt(S.plats, L, P.x, P.y); if (!wa || P.ground || !P.swim) return false;
  if (P.st === "attack") { P.move = null; P.M = null; }
  if (wa.sub < 74) { P.vy = -x.jumpV * 0.95; P.wjT = 0.3; x.burst(P.x, wa.sy, "#9fd8ff", 10, 200); }
  else { P.vy = Math.max(-320, Math.min(P.vy, 0) - 290); S.parts.push({ x: P.x, y: P.y - 40, vx: 0, vy: -80, g: -30, life: 0.6, col: "#cfeeff", r: 3 }); }
  P.ground = false; P.st = "jump"; P.jumps = 1;
  return true;
}

/* 下砸落地：砸开脚下有裂缝的地板 */
function plunge(x) {
  X = x; const S = x.S, P = x.P, G = x.GROUND, L = lcOf();
  for (const pl of S.plats) if (pl.brk && pl.h > 0 && Math.abs(G - pl.h - P.y) < 3 && P.x > pl.x - 6 && P.x < pl.x + pl.w + 6) {
    L.broken.add(pl.brk); pl.h = -9999; P.ground = false; P.st = "jump"; P.vy = 120; x.shake(8);
    x.burst(P.x, P.y, "#8a7a62", 30, 300); say(P.x, P.y - 100, "地板砸穿了", "#e8dcc0");
  }
}

/* ---------------- 画 ---------------- */
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function gemShape(g, x, y, s, a = 1) {
  g.save(); g.globalAlpha = a; g.translate(x, y); g.shadowColor = GEMC; g.shadowBlur = 8;
  g.fillStyle = GEMC; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.7, 0); g.lineTo(0, s); g.lineTo(-s * 0.7, 0); g.closePath(); g.fill();
  g.shadowBlur = 0; g.fillStyle = "#e9fbff"; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.25, -s * 0.2); g.lineTo(-s * 0.3, 0); g.closePath(); g.fill(); g.restore();
}
function drawDoor(g, pl, x, y, G) {
  const L = lcOf(), o = L.door[pl.door] || 0, top = G - pl.h0, h = pl.h0 - pl.base, lift = h * 0.9 * o;
  box(g, "#20222f", x - 4, top - 6, pl.w + 8, 8);
  g.save(); g.beginPath(); g.rect(x - 6, top, pl.w + 12, h); g.clip();
  const yy = top - lift;
  box(g, "rgba(10,10,20,0.5)", x, yy, pl.w, h);
  g.fillStyle = pl.dmode === "fight" ? "#8a6f78" : "#7c8196"; for (let i = 2; i < pl.w; i += 8) g.fillRect(x + i, yy, 3, h);
  g.fillRect(x - 3, yy, pl.w + 6, 5); g.fillRect(x - 3, yy + h * 0.5, pl.w + 6, 4);
  g.fillStyle = "#5b5f74"; for (let i = 2; i < pl.w; i += 8) { g.beginPath(); g.moveTo(x + i - 1, yy + h); g.lineTo(x + i + 1.5, yy + h + 7); g.lineTo(x + i + 4, yy + h); g.fill(); }
  g.restore();
  if (pl.dmode === "plate") { /* 压力板门：关门前的倒计时 */
    const plates = X.S.plats.lc.objs.filter((p2) => p2.t === "plate" && p2.door === pl.door), left = Math.max(0, ...plates.map((p2) => (p2.down ? 0 : L.plate[p2.id] || 0)));
    if (left > 0) { const m = Math.max(...plates.map((p2) => p2.delay)); box(g, "rgba(0,0,0,0.5)", x - 10, top - 18, pl.w + 20, 5); box(g, "#ffd27a", x - 10, top - 18, (pl.w + 20) * left / m, 5); }
  }
}
function drawBWall(g, pl, x, y, G) {
  if (pl.h < -1000) { g.fillStyle = pl.crystal ? "rgba(159,231,255,0.5)" : "#3a3646"; for (let i = 0; i < 5; i++) g.fillRect(x - 6 + i * 9, G - pl.base - 6 - (i % 2) * 4, 8, 6); return; }
  const h = pl.h - pl.base, L = lcOf(), dmg = pl.hp - (L.hp[pl.bwall] ?? pl.hp);
  if (pl.crystal) {
    g.fillStyle = "rgba(90,180,220,0.55)"; g.beginPath(); g.moveTo(x - 6, y + h); g.lineTo(x + 4, y + 6); g.lineTo(x + pl.w / 2, y - 4); g.lineTo(x + pl.w - 2, y + 12); g.lineTo(x + pl.w + 6, y + h); g.fill();
    g.fillStyle = "rgba(200,245,255,0.6)"; g.fillRect(x + 6, y + 14, 4, h - 30); g.fillRect(x + 18, y + 30, 3, h - 50);
  } else {
    box(g, "#2c2a38", x, y, pl.w, h); box(g, "#3a3748", x, y, pl.w, 4);
    g.fillStyle = "#24222e"; for (let yy = y + 18; yy < y + h; yy += 22) g.fillRect(x, yy, pl.w, 2);
  }
  g.strokeStyle = pl.crystal ? "rgba(255,255,255,0.75)" : "rgba(10,8,14,0.9)"; g.lineWidth = 2; g.beginPath(); /* 裂缝：打一下多一道 */
  g.moveTo(x + pl.w * 0.3, y + h * 0.3); g.lineTo(x + pl.w * 0.6, y + h * 0.45); g.lineTo(x + pl.w * 0.4, y + h * 0.62);
  if (dmg >= 1) { g.moveTo(x + pl.w * 0.6, y + h * 0.45); g.lineTo(x + pl.w * 0.85, y + h * 0.3); }
  if (dmg >= 2) { g.moveTo(x + pl.w * 0.4, y + h * 0.62); g.lineTo(x + pl.w * 0.2, y + h * 0.85); g.moveTo(x + pl.w * 0.3, y + h * 0.3); g.lineTo(x + pl.w * 0.1, y + h * 0.12); }
  if (dmg >= 3) { g.moveTo(x + pl.w * 0.5, y + 8); g.lineTo(x + pl.w * 0.7, y + h * 0.2); }
  g.stroke();
}
function drawBrk(g, pl, x, y) {
  if (pl.h < -1000) return;
  box(g, "#3c3a48", x, y - 2, pl.w, 20); box(g, "#4a4858", x, y - 2, pl.w, 3); box(g, "rgba(0,0,0,0.5)", x, y + 18, pl.w, 5);
  g.strokeStyle = "rgba(8,6,12,0.85)"; g.lineWidth = 2; g.beginPath();
  for (let i = 12; i < pl.w; i += 28) { g.moveTo(x + i, y - 1); g.lineTo(x + i + 8, y + 7); g.lineTo(x + i + 2, y + 17); }
  g.moveTo(x + 6, y + 8); g.lineTo(x + pl.w - 6, y + 9); g.stroke();
}
function drawCrate(g, pl, x, y) {
  const h = pl.h - pl.base;
  box(g, "#6b4f30", x, y, pl.w, h); box(g, "#8a6a40", x + 3, y + 3, pl.w - 6, h - 6);
  g.strokeStyle = "#5a3f24"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + pl.w - 4, y + h - 4); g.moveTo(x + pl.w - 4, y + 4); g.lineTo(x + 4, y + h - 4); g.stroke();
  box(g, "#4a3520", x, y, pl.w, 3);
}
function drawLift(g, pl, x, y, ground) {
  box(g, "#5d6177", x - 2, y - 3, pl.w + 4, 6); box(g, "#7a5a38", x, y + 2, pl.w, 10); box(g, "#9a7448", x, y + 2, pl.w, 2);
  if (pl.kind === "lift") { g.strokeStyle = "#7c8196"; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); const top = ground - (pl.cab || pl.h + 300); g.moveTo(x + 8, y - 3); g.lineTo(x + 8, top); g.moveTo(x + pl.w - 8, y - 3); g.lineTo(x + pl.w - 8, top); g.stroke(); g.setLineDash([]); box(g, "#4a4f66", x - 6, top - 8, pl.w + 12, 8); box(g, "#7c8196", x + 2, top - 12, 12, 12); box(g, "#7c8196", x + pl.w - 14, top - 12, 12, 12); } /* 吊索只拉到顶上的滑轮，不再一路画到天上 */
  else { g.fillStyle = "#9ff4ff"; g.globalAlpha = 0.5; g.fillRect(x + 6, y + 12, pl.w - 12, 2); g.globalAlpha = 1; }
}

function drawDeco(g, k, G, time, L0, R0) {
  if (k.x + (k.w || 60) < L0 || k.x - 60 > R0) return;
  const base = G - k.base;
  if (k.k === "well") { /* 水井：井口的石圈 */
    box(g, "#4a4f66", k.x - 18, base - 30, 18, 30); box(g, "#4a4f66", k.x + k.w, base - 30, 18, 30); box(g, "#5e6684", k.x - 20, base - 34, 22, 6); box(g, "#5e6684", k.x + k.w - 2, base - 34, 22, 6);
    box(g, "#3a2c20", k.x - 14, base - 110, 6, 80); box(g, "#3a2c20", k.x + k.w + 8, base - 110, 6, 80); box(g, "#3a2c20", k.x - 16, base - 114, k.w + 32, 6);
  } else if (k.k === "cells") { /* 牢房的铁栏 */
    g.fillStyle = "rgba(124,129,150,0.55)"; for (let x = k.x + 10; x < k.x + k.w; x += 120) { for (let i = 0; i < 6; i++) g.fillRect(x + i * 9, base - 120, 3, 120); g.fillRect(x - 2, base - 122, 52, 4); }
  } else if (k.k === "shackles") { g.strokeStyle = "#5b5f74"; g.lineWidth = 2; for (let x = k.x; x < k.x + k.w; x += 52) { g.beginPath(); g.moveTo(x, base - 120); g.lineTo(x + 6, base - 70); g.lineTo(x + 14, base - 120); g.stroke(); box(g, "#7c8196", x + 2, base - 72, 8, 6); } }
  else if (k.k === "grate") { g.fillStyle = "rgba(124,129,150,0.7)"; for (let i = 0; i < 4; i++) g.fillRect(k.x - 12 + i * 8, base - 999, 3, 999); }
  else if (k.k === "shrooms") { /* 秘密洞穴里发光的蘑菇 */
    for (let x = k.x + 20, i = 0; x < k.x + k.w; x += 46, i++) { const hh = 14 + (i * 7) % 18, glow = 0.5 + 0.3 * Math.sin(time * 2 + i);
      box(g, "#d8d0c0", x - 2, base - hh, 4, hh); g.fillStyle = `rgba(140,255,200,${glow})`; g.beginPath(); g.ellipse(x, base - hh, 11, 6, 0, Math.PI, 0); g.fill(); }
  }
}

function drawObj(g, o, G, time, L) {
  const base = G - o.h;
  if (o.t === "chest") {
    const s = o.big ? 1.35 : 1, w = 44 * s, h = 30 * s, x = o.x - w / 2, open = L.opened.has(o.id);
    box(g, "rgba(0,0,0,0.35)", x + 2, base - 3, w, 4);
    box(g, o.big ? "#4b2f5a" : "#6b4a2a", x, base - h, w, h); box(g, "#c9a24a", x, base - h, w, 3); box(g, "#c9a24a", x + w / 2 - 4, base - h + 6, 8, 9);
    if (open) { box(g, "#1a120a", x + 3, base - h - 2, w - 6, 4); box(g, o.big ? "#5a3a6a" : "#7a5632", x, base - h - 16 * s, w, 8 * s); }
    else { box(g, o.big ? "#5a3a6a" : "#7a5632", x - 2, base - h - 10 * s, w + 4, 11 * s); box(g, "#c9a24a", x - 2, base - h - 10 * s, w + 4, 3); if (o.big || o.hid) { g.globalAlpha = 0.4 + 0.3 * Math.sin(time * 3); box(g, "#ffe08a", x + w / 2 - 2, base - h - 14 * s, 4, 4); g.globalAlpha = 1; } }
  } else if (o.t === "lever") {
    const on = L.on.has(o.id), a = on ? 0.6 : -0.6;
    box(g, "#3a3f5a", o.x - 14, base - 10, 28, 10); box(g, "#4a5070", o.x - 16, base - 12, 32, 4);
    g.strokeStyle = "#8a6a44"; g.lineWidth = 4; g.beginPath(); g.moveTo(o.x, base - 10); g.lineTo(o.x + Math.sin(a) * 30, base - 10 - Math.cos(a) * 30); g.stroke();
    g.fillStyle = on ? "#7fe08a" : "#e06a6a"; g.beginPath(); g.arc(o.x + Math.sin(a) * 30, base - 10 - Math.cos(a) * 30, 5, 0, 7); g.fill();
  } else if (o.t === "plate") {
    const dn = o.down ? 3 : 0;
    box(g, "#2a2d3e", o.x - 3, base - 4, o.w + 6, 4); box(g, o.down ? "#d9b25a" : "#7c8196", o.x, base - 7 + dn, o.w, 5 - dn);
  } else if (o.t === "crystal") {
    if (L.broken.has(o.id)) { g.fillStyle = "rgba(159,231,255,0.35)"; g.fillRect(o.x - 12, base - 4, 24, 4); return; }
    const hp = L.hp[o.id] ?? o.hp, sh = hp < o.hp ? Math.sin(time * 40) * (o.hp - hp) * 0.6 : 0;
    g.save(); g.translate(o.x + sh, base); g.shadowColor = GEMC; g.shadowBlur = 10;
    for (const [dx, hh, ww] of [[-9, 30, 9], [0, 44, 11], [10, 26, 8]]) { g.fillStyle = "rgba(120,210,240,0.85)"; g.beginPath(); g.moveTo(dx - ww, 0); g.lineTo(dx, -hh); g.lineTo(dx + ww, 0); g.fill(); g.fillStyle = "rgba(230,250,255,0.6)"; g.fillRect(dx - 2, -hh + 8, 2, hh - 12); }
    g.restore();
  } else if (o.t === "coffin") {
    if (L.opened.has(o.id)) { box(g, "#1a1a24", o.x - 50, base + 2, 100, 6); box(g, "#5e6684", o.x - 30, base - 8, 100, 9); }
  } else if (o.t === "altar") {
    const f = L.fight[o.fight], lit = f && f.st === "done" && !L.used.has(o.id), used = L.used.has(o.id);
    box(g, "#3a3f5a", o.x - 40, base - 34, 80, 34); box(g, "#4a5070", o.x - 48, base - 40, 96, 8);
    g.fillStyle = lit ? `rgba(200,180,255,${0.6 + 0.3 * Math.sin(time * 4)})` : used ? "rgba(120,110,150,0.4)" : "rgba(90,90,110,0.6)";
    g.save(); if (lit) { g.shadowColor = "#c8b4ff"; g.shadowBlur = 18; } g.beginPath(); g.moveTo(o.x, base - 80); g.lineTo(o.x + 12, base - 58); g.lineTo(o.x, base - 42); g.lineTo(o.x - 12, base - 58); g.fill(); g.restore();
  } else if (o.t === "blade") {
    const cx = o.x, cy = G - o.h, a = o.a || 0, stop = L.on.has("lv_blade");
    box(g, "#2a2d3e", cx - 3, G - o.top, 6, cy - (G - o.top)); /* 从天花板吊下来的杆子 */
    g.save(); g.translate(cx, cy); g.rotate(a);
    for (const s of [-1, 1]) { g.fillStyle = stop ? "#7a7f92" : "#d8dcea"; g.beginPath(); g.moveTo(0, -4 * s); g.lineTo(o.r * s, -10 * s); g.lineTo(o.r * s * 1.02, 0); g.lineTo(0, 5 * s); g.fill(); }
    g.restore(); box(g, "#5b5f74", cx - 7, cy - 7, 14, 14);
    if (!stop) { g.strokeStyle = "rgba(230,236,255,0.18)"; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, o.r - 4, 0, 7); g.stroke(); }
  } else if (o.t === "fspike") {
    const f = L.fs[o.id] || { st: "up", y: 0, t: 0 }, top = G - o.top, sh = f.st === "warn" ? Math.sin(time * 70) * 2 : 0, yy = top + (f.st === "fall" || f.st === "down" ? f.y : 0);
    if (f.st === "down") g.globalAlpha = Math.max(0, 1 - f.t * 1.5);
    box(g, "#4a4f66", o.x + sh, yy, o.w, 16); g.fillStyle = "#c8ccd8";
    for (let i = 0; i < o.w; i += 9) { g.beginPath(); g.moveTo(o.x + sh + i, yy + 16); g.lineTo(o.x + sh + i + 4.5, yy + 30); g.lineTo(o.x + sh + i + 9, yy + 16); g.fill(); }
    g.globalAlpha = 1;
    if (f.st === "warn") { g.fillStyle = "rgba(200,190,170,0.6)"; for (let i = 0; i < 4; i++) g.fillRect(o.x + Math.random() * o.w, top + 20 + Math.random() * 40, 2, 3); }
    if (f.st !== "up" && f.st !== "warn") { box(g, "#2a2d3e", o.x, top, o.w, 6); }
  } else if (o.t === "pspike") {
    const y0 = G - o.base; box(g, "#2a2d3e", o.x, y0 - 4, o.w, 4);
    const ext = o.up ? 18 : o.warn ? 5 : 0;
    if (ext) { g.fillStyle = o.up ? "#d8dcea" : "#8a8fa2"; for (let i = 2; i < o.w; i += 10) { g.beginPath(); g.moveTo(o.x + i, y0 - 4); g.lineTo(o.x + i + 4, y0 - 4 - ext); g.lineTo(o.x + i + 8, y0 - 4); g.fill(); } }
  } else if (o.t === "speed") {
    box(g, "#2a2d3e", o.x, base - 5, o.w, 5);
    for (let i = 0; i < 3; i++) { const a = 0.35 + 0.5 * Math.max(0, Math.sin(time * 6 - i)); g.fillStyle = `rgba(159,244,255,${a})`; g.beginPath(); const xx = o.x + 12 + i * 18; g.moveTo(xx, base - 16); g.lineTo(xx + 10, base - 10); g.lineTo(xx, base - 4); g.lineTo(xx + 4, base - 10); g.fill(); }
  }
}

/* 平台后面、人前面之间：机关、宝箱、源晶 */
function drawMid(g, x) {
  X = x; const S = x.S, G = x.GROUND, lc = S.plats.lc, L = lcOf(), cam = S.cam, Wd = x.W, t = S.time;
  g.save(); g.translate(-cam, 0);
  const L0 = cam - 100, R0 = cam + Wd + 100;
  for (const k of lc.deco) drawDeco(g, k, G, t, L0, R0);
  for (const o of lc.objs) if (o.x != null && o.x > L0 - 100 && o.x < R0 + 100) drawObj(g, o, G, t, L);
  for (const gm of L.gems) gemShape(g, gm.x, gm.y, 6, 1);
  g.restore();
}

/* 人前面：水、瀑布、没找到的密室（盖一层石头）、提示 */
function drawFront(g, x) {
  X = x; const S = x.S, P = x.P, G = x.GROUND, lc = S.plats.lc, L = lcOf(), cam = S.cam, Wd = x.W, t = S.time;
  g.save(); g.translate(-cam, 0);
  const L0 = cam - 60, R0 = cam + Wd + 60;
  for (const w of lc.waters) {
    if (w.x + w.w < L0 || w.x > R0) continue;
    const lv = wlv(w, L); if (lv < 2) continue;
    const top = G - w.bot - lv, x0 = Math.max(w.x, L0), x1 = Math.min(w.x + w.w, R0);
    const gr = g.createLinearGradient(0, top, 0, G - w.bot); gr.addColorStop(0, "rgba(70,150,210,0.42)"); gr.addColorStop(1, "rgba(20,50,110,0.62)");
    g.fillStyle = gr; g.fillRect(x0, top, x1 - x0, lv);
    g.fillStyle = "rgba(190,235,255,0.55)"; for (let xx = Math.floor(x0 / 16) * 16; xx < x1; xx += 16) g.fillRect(xx, top + Math.sin(t * 2.4 + xx * 0.05) * 1.5, 10, 2);
    if (w.cur) { g.fillStyle = "rgba(210,240,255,0.35)"; for (let i = 0; i < 9; i++) { const xx = w.x + ((t * w.cur + i * 83) % w.w); if (xx > x0 && xx < x1) g.fillRect(xx, top + 6 + (i % 3) * 7, 18, 2); } }
    if (w.lever) { box(g, "#4a4f66", w.x - 6, top - 4, 6, lv + 4); box(g, "#4a4f66", w.x + w.w, top - 4, 6, lv + 4); }
  }
  for (const f of lc.falls) {
    if (f.x + f.w < L0 || f.x > R0) continue;
    const y0 = G - f.top, y1 = G - f.bot;
    g.fillStyle = "rgba(120,190,240,0.28)"; g.fillRect(f.x, y0, f.w, y1 - y0);
    g.fillStyle = "rgba(220,245,255,0.35)";
    for (let i = 0; i < f.w; i += 9) { const off = (t * 420 + i * 37) % 60; for (let yy = y0 - 60 + off; yy < y1; yy += 60) g.fillRect(f.x + i, Math.max(y0, yy), 3, 26); }
    g.fillStyle = "rgba(230,248,255,0.5)"; for (let i = 0; i < 5; i++) g.fillRect(f.x - 6 + Math.random() * (f.w + 12), y1 - 4 - Math.random() * 10, 4, 3);
    for (const pl of S.plats) if ((pl.kind === "walk" || pl.kind === "crumble") && pl.h > -1000 && pl.x < f.x + f.w && pl.x + pl.w > f.x && pl.h < f.top && pl.h > f.bot) { /* 瀑布后面的木板：在水帘上描一道边，看得出能踩 */
      const py = G - pl.h, a = Math.max(pl.x, f.x), b2 = Math.min(pl.x + pl.w, f.x + f.w); g.fillStyle = "rgba(154,116,72,0.85)"; g.fillRect(a, py, b2 - a, 4); g.fillStyle = "rgba(255,240,210,0.5)"; g.fillRect(a, py, b2 - a, 1);
    }
  }
  for (const h of lc.hidden) { /* 没找到的密室：和周围的石头一样黑；找到以后慢慢淡掉 */
    if (h.x + h.w < L0 || h.x > R0) continue;
    const fd = L.found.has(h.id) ? (L.fade = L.fade || {}, L.fade[h.id] = Math.min(1, (L.fade[h.id] || 0) + 0.04), L.fade[h.id]) : 0;
    if (fd >= 1) continue;
    g.globalAlpha = 1 - fd; box(g, "#0d0e15", h.x, G - h.base - h.h + 22, h.w, h.h - 4); /* 上面那层地板照样露出来 */
    g.fillStyle = "rgba(58,63,90,0.18)"; for (let i = 0; i < h.w; i += 37) g.fillRect(h.x + i, G - h.base - h.h + ((i * 13) % (h.h - 10)), 14, 3);
    g.globalAlpha = 1;
  }
  /* 提示：靠近能互动的东西 */
  if (!S.over) {
    const near = (ox, oh, w) => Math.abs(P.x - ox) < w / 2 + 62 && P.y <= G - oh + 40 && P.y > G - oh - 110;
    let tip = null;
    for (const o of lc.objs) {
      if (o.t === "chest" && !L.opened.has(o.id) && near(o.x, o.h, 52)) tip = [o.x, o.h + 60, "攻击 · 打开宝箱"];
      else if (o.t === "lever" && near(o.x, o.h, 30)) tip = [o.x, o.h + 60, "攻击 · 拉动" + (o.what ? "（" + o.what + "）" : "")];
      else if (o.t === "altar" && !L.used.has(o.id) && near(o.x, o.h, 80) && L.fight[o.fight] && L.fight[o.fight].st === "done") tip = [o.x, o.h + 100, "攻击 · 祭坛三选一"];
      else if (o.t === "coffin" && !L.opened.has(o.id) && near(o.x, o.h, 100)) tip = [o.x, o.h + 30, "攻击 · 推开棺盖"];
    }
    if (tip) { g.font = "12px system-ui,sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(0,0,0,0.55)"; const tw = g.measureText(tip[2]).width + 14; g.fillRect(tip[0] - tw / 2, G - tip[1] - 14, tw, 19); g.fillStyle = "#f3e9cc"; g.fillText(tip[2], tip[0], G - tip[1]); }
  }
  /* 憋气：头埋在水里时头顶一排气泡 */
  if (L.air < 0.999) { const n = Math.ceil(L.air * 6); for (let i = 0; i < 6; i++) { g.strokeStyle = i < n ? "#cfeeff" : "rgba(207,238,255,0.25)"; g.lineWidth = 2; g.beginPath(); g.arc(P.x - 25 + i * 10, P.y - 92, 3.5, 0, 7); g.stroke(); } }
  g.restore();
}

export const LOST = { name: "遗落王城", restore, pre, post, press, jump, plunge, drawMid, drawFront };
