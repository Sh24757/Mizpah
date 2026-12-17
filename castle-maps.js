/* 城堡地宫：闯关模式里的六张固定地图（站长画的六张图，每张一关，全部用代码画）
   高度都从最深一层的地面往上量：一共 N 层地宫，每层 d 高，街面在 N*d；城堡、塔的楼层按 64/96 像素一层往上加
   平台和原来一样是单向的（从下面能跳上去）；wall 挡路；rung 是梯子的横档（往下掉得快或按着下就穿过去）
   机关：spikes 尖刺（踩到掉血弹起来）、crumble 会塌的木板（站上去半秒塌，4 秒后长回来）、swing 铁链吊着的木板（左右荡）、
   gate 锁着的铁门（拿到钥匙 key 就开） */

export const CASTLE_LEVELS = [
  { name: "城堡与高塔" },
  { name: "三层地宫" },
  { name: "塔顶与地下水" },
  { name: "废墟与四层深渊" },
  { name: "钟楼与地下长廊" },
  { name: "锁着的墓室" },
];

/* 往下挖的深度：保证最高的平台不碰天花板、镜头能跟上去 */
export function castleDepth(map, baseG) {
  const top = map.top;
  return Math.round(Math.max(map.ST, top + 190 - baseG, top - baseG * 0.25 + 30));
}

export function mk(N, d, W) { /* room-gen.js 的随机地宫、遗落王城（lost-city.js）也用这一套 */
  const out = [], st = [], rooms = [], hz = []; let pid = 0;
  const ST = N * d, R = Math.round;
  const P = (x, w, h, kind, ex) => { const pl = { x: R(x), w: R(w), h: R(h), kind, ...(ex || {}) }; out.push(pl); return pl; };
  const b = {
    N, d, W, ST, P,
    S: (kind, o) => { st.push({ kind, ...o }); },
    room: (x, w, base, h) => { rooms.push({ kind: "room", x: R(x), w: R(w), base: R(base), h: R(h) }); },
    street: (x, w) => P(x, w, ST, "street"),
    /* 地宫的一层地板：自动挖出它上面的房间；ends 里写 l / r 就在那头砌一堵到天花板的墙（另一边是实心的石头） */
    layer: (x, w, h, ends = "", rh = d) => { b.room(x, w, h, rh); if (ends.includes("l")) b.wall(x - 30, h, rh, 30); if (ends.includes("r")) b.wall(x + w, h, rh, 30); return P(x, w, h, "layer"); },
    prize: (pl, k) => { pl.prize = k; pl.pid = "c" + pid++; return pl; },
    pad: (x, h, k) => b.prize(P(x - 23, 46, h + 26, "step", { base: h }), k), /* 地上的小台子，上面放补给 */
    step: (x, w, h, base) => P(x, w, h, "step", { base }),
    stair: (x, w, h, base) => P(x, w, h, "stair", { base }),
    wall: (x, base, hgt, w = 40) => P(x, w, base + hgt, "wall", { base }),
    gate: (x, base, hgt) => P(x, 26, base + hgt, "wall", { base, gate: 1 }),
    ladder: (x, base, top) => { for (let y = base + 32; y < top - 12; y += 32) P(x, 44, y, "rung"); st.push({ kind: "ladder", x: R(x), w: 44, base: R(base), top: R(top) }); },
    spikes: (x, w, base, cyc = 0) => { const z = { kind: "spikes", x: R(x), w: R(w), base: R(base), cyc, ph: (x * 0.0137) % 3 }; st.push(z); hz.push(z); }, /* cyc > 0：会伸缩的尖刺（每 cyc 秒伸出来一半时间，快伸出来时先冒尖） */
    water: (x, w, base, dep = 24) => st.push({ kind: "water", x: R(x), w: R(w), base: R(base), dep }),
    crumble: (x, w, h) => P(x, w, h, "crumble", { crumble: 1 }),
    swing: (cx, w, h, amp, sp, ah) => { const pl = P(cx, w, h, "swing", { swing: { cx: R(cx), amp, sp, ph: (cx % 7) } }); st.push({ kind: "chain", pl, ah: R(ah) }); return pl; },
    tower: (x, w, floors, top, prize) => { /* 塔：左右错开一层层往上，最上面一整层 */
      st.push({ kind: "ctower", x, w, base: ST, h: top + 8 });
      floors.forEach((h, i) => (i % 2 ? P(x + w - 130, 118, ST + h, "floor") : P(x + 12, 128, ST + h, "floor"))); /* 第一层在左边，接城墙走道 */
      const t = P(x + 6, w - 12, ST + top, "floor"); if (prize) b.prize(t, prize); return t;
    },
    done: (props) => {
      out.sort((a, b2) => b2.h - a.h);
      const order = { under: 0, room: 1 };
      out.structs = [{ kind: "under", N, d, w: W }, ...rooms, ...st].sort((a, c) => (order[a.kind] ?? 2) - (order[c.kind] ?? 2));
      out.hazards = hz; out.W = W; out.ST = ST; out.N = N; out.street = ST; out.surf = ST; out.castle = true;
      out.top = Math.max(...out.map((p) => p.h)) + 60;
      Object.assign(out, props);
      return out;
    },
  };
  return b;
}

/* 第一关（第一张图）：城堡三层 → 城墙走道 → 塔顶传送门；街面两个洞，下面是一条通道 */
function L1(d) {
  const b = mk(1, d, 2900), { ST, P } = b;
  b.street(0, 1090); b.street(1352, 1118); b.street(2600, 300);
  b.S("castle", { x: 172, w: 888, base: ST, h: 300 });
  b.step(330, 56, ST + 48, ST);
  P(182, 868, ST + 96, "floor"); b.pad(667, ST + 96, "heal");
  P(182, 868, ST + 192, "floor");
  b.ladder(250, ST + 96, ST + 192);
  P(1060, 930, ST + 192, "walk"); b.S("bridge", { x: 1060, w: 930, base: ST, h: 192 });
  b.tower(1990, 240, [64, 128, 192, 256, 320], 384);
  b.prize(P(2700, 160, ST + 64, "walk"), "energy"); b.S("rampart", { x: 2700, w: 160, base: ST, h: 64 });
  /* 街面下的通道 E */
  b.layer(0, 2900, 0);
  b.step(1130, 80, d * 0.36, 0); b.stair(1270, 62, d * 0.68, 0);
  b.wall(1425, 0, 52);
  b.pad(1672, 0, "heal");
  b.stair(2490, 60, d * 0.34, 0); b.stair(2550, 50, d * 0.67, 0);
  b.S("torch", { x: 600, base: 0 }); b.S("torch", { x: 2000, base: 0 }); b.S("pillars", { xs: [300, 900, 1900, 2300], base: 0, h: d });
  return b.done({ startX: 435, portals: [{ x: 2110, h: ST + 384 }] });
}

/* 第二关（第二张图）：街面 → 洞 1 → 地宫上层 → 梯子竖井 2 → 墓穴 → 竖井口 3 → 最深处（蛇的遗骸、传送门） */
function L2(d) {
  const b = mk(3, d, 2800), { ST, P } = b, B = 2 * d, C = d;
  b.street(0, 1162); b.street(1452, 1348);
  b.S("castle", { x: 217, w: 725, base: ST, h: 220 });
  b.step(330, 56, ST + 48, ST); P(227, 705, ST + 96, "floor"); b.pad(580, ST + 96, "energy");
  b.tower(1817, 240, [64, 128, 192], 256, "heal");
  b.room(1162, 290, B, d);
  b.layer(0, 2180, B); b.layer(2442, 358, B);
  b.wall(437, B, 52);
  b.step(1230, 80, B + d * 0.36, B); b.stair(1330, 64, B + d * 0.68, B);
  b.pad(1702, B, "heal");
  b.room(2180, 262, C, d);
  b.ladder(2150, C, B);
  b.layer(0, 2300, C); b.layer(2400, 400, C); b.room(2300, 100, 0, d);
  P(202, 112, C + 40, "coffin", { base: C }); P(522, 112, C + 40, "coffin", { base: C }); P(905, 112, C + 40, "coffin", { base: C });
  b.wall(720, C, 52);
  b.S("poles", { x: 1372, base: C });
  b.pad(1777, C, "heal"); b.pad(1877, C, "energy");
  b.layer(0, 2800, 0);
  b.step(2290, 110, d * 0.55, 0);
  b.S("pillars", { xs: [260, 1900, 2100, 2560], base: 0, h: d });
  b.S("serpent", { x: 485, w: 1290 });
  b.S("torch", { x: 1100, base: B }); b.S("torch", { x: 1500, base: C });
  return b.done({ startX: 300, portals: [{ x: 150, h: 0 }] });
}

/* 第三关（概念图 3）：城堡 → 吊桥 → 塔顶传送阵；或者从街面的洞下去：左边小房间、藏着的补给，右边高大的地下水厅，爬梯子翻过墙到出口 */
function L3(d) {
  const b = mk(2, d, 2800), { ST, P } = b;
  b.street(0, 700); b.street(800, 600); b.street(1550, 1250);
  b.S("castle", { x: 100, w: 520, base: ST, h: 300 });
  b.step(180, 56, ST + 48, ST); P(110, 510, ST + 96, "floor"); b.pad(400, ST + 96, "heal");
  P(110, 510, ST + 192, "floor"); b.ladder(560, ST + 96, ST + 192);
  P(620, 430, ST + 96, "walk"); b.S("bridge", { x: 620, w: 430, base: ST, h: 96, chains: 1 });
  b.tower(1050, 240, [96, 160, 224, 288], 352);
  b.room(700, 100, d, d); b.room(1400, 150, 0, 2 * d);
  b.layer(0, 450, d); b.layer(525, 465, d);
  b.room(450, 75, 0, d);
  b.layer(0, 540, 0); b.wall(540, 0, d);
  b.pad(250, 0, "heal"); b.stair(330, 60, d * 0.35, 0); b.stair(395, 50, d * 0.68, 0);
  b.layer(580, 1400, 0, "", 2 * d);
  P(1150, 110, d * 0.45, "walk"); P(1290, 110, d * 0.9, "walk");
  b.prize(P(1700, 100, d * 0.55, "walk"), "heal"); b.prize(P(1820, 90, d * 1.1, "walk"), "energy");
  b.water(1170, 220, 0, 26); b.spikes(1560, 110, 0);
  b.wall(1980, 0, d);
  b.ladder(1900, 0, d); P(1880, 420, d, "walk");
  b.layer(2020, 780, 0, "", 2 * d);
  b.S("door", { x: 2240, base: d }); b.S("torch", { x: 2400, base: 0 }); b.S("torch", { x: 800, base: 0 });
  b.S("vines", { x: 1250, top: 2 * d, n: 5 });
  return b.done({ startX: 300, portals: [{ x: 2650, h: 0 }, { x: 1170, h: ST + 352 }] });
}

/* 第四关（概念图 4）：废墟、断桥、地上的裂口 → 四层地宫一层层往下拐，最底下水晶大厅里是传送门 */
function L4(d) {
  const b = mk(4, d, 3000), { ST, P } = b, L1y = 3 * d, L2y = 2 * d, L3y = d;
  b.street(0, 1395); b.street(1560, 1440);
  b.S("ruins", { x: 150, w: 500, base: ST });
  b.stair(260, 60, ST + 70, ST); b.prize(P(360, 140, ST + 130, "walk"), "energy");
  b.step(700, 50, ST + 48, ST);
  P(760, 300, ST + 96, "walk"); P(1140, 220, ST + 96, "walk"); b.S("bridge", { x: 760, w: 600, base: ST, h: 96, broken: 380 });
  b.tower(2300, 200, [64, 128, 192], 256, "heal");
  b.room(1395, 165, L1y, d);
  /* 第一层 */
  b.layer(400, 1660, L1y, "l"); b.layer(2160, 440, L1y, "r"); b.room(2060, 100, L2y, d);
  b.ladder(1000, L1y, ST);
  b.prize(b.step(700, 90, L1y + d * 0.45, L1y), "heal");
  b.spikes(1750, 110, L1y);
  b.S("torch", { x: 1250, base: L1y }); b.S("torch", { x: 2400, base: L1y });
  /* 第二层：藤蔓里的补给、地下水、两块铁链吊着的板子荡过尖刺 */
  b.layer(300, 2200, L2y, "l"); b.layer(2600, 100, L2y, "r"); b.room(2500, 100, L3y, d);
  b.pad(500, L2y, "heal"); b.S("vines", { x: 460, top: L1y, n: 4 });
  b.water(900, 220, L2y);
  b.spikes(2195, 250, L2y);
  b.swing(2215, 70, L2y + d * 0.42, 34, 1.6, L1y - 6); b.swing(2345, 70, L2y + d * 0.42, 34, 1.9, L1y - 6);
  b.pad(1700, L2y, "energy");
  /* 第三层：树根、尖刺，左边藏着能量；中间一根长梯子直通第一层 */
  b.layer(200, 920, L3y, "l"); b.layer(1200, 1600, L3y, "r"); b.room(1120, 80, 0, d);
  b.spikes(1600, 100, L3y);
  b.S("roots", { x: 1350, top: L2y, n: 6 });
  b.pad(400, L3y, "energy");
  b.ladder(2010, L3y, L1y);
  b.ladder(1060, 0, L3y);
  /* 最底下：水晶大厅 */
  b.layer(0, 3000, 0);
  b.pad(600, 0, "heal");
  b.S("crystals", { x: 1500, base: 0 }); b.S("crystals", { x: 2100, base: 0 }); b.S("crystals", { x: 2600, base: 0 });
  b.S("pillars", { xs: [900, 1300, 1800, 2400], base: 0, h: d });
  return b.done({ startX: 300, portals: [{ x: 2820, h: 0 }] });
}

/* 第五关（概念图 5）：小屋、集市摊子、城堡、绳桥到钟楼；中间竖井往下，四层长廊左右来回拐 */
function L5(d) {
  const b = mk(4, d, 2900), { ST, P } = b, L1y = 3 * d, L2y = 2 * d, L3y = d;
  b.street(0, 1410); b.street(1590, 1310);
  b.S("house", { x: 150, w: 300, base: ST, h: 200 });
  P(160, 280, ST + 96, "floor"); b.pad(300, ST + 96, "heal"); b.ladder(380, ST, ST + 96);
  b.S("stall", { x: 540, w: 150, base: ST }); b.prize(b.step(540, 150, ST + 44, ST), "energy");
  b.S("castle", { x: 800, w: 500, base: ST, h: 300, gate: 1 });
  P(810, 480, ST + 96, "floor"); b.ladder(1150, ST + 96, ST + 192);
  b.prize(P(1120, 180, ST + 192, "floor"), "energy");
  P(1300, 600, ST + 192, "rope");
  b.tower(1900, 240, [64, 128, 192, 256, 320], 384, "heal"); b.S("bell", { x: 2020, h: ST + 384 });
  /* 竖井 */
  b.room(1410, 180, L2y, 2 * d);
  P(1440, 50, ST - d * 0.5, "walk");
  /* 第一层 */
  b.layer(200, 1260, L1y, "l"); b.layer(1540, 1000, L1y); b.layer(2620, 80, L1y, "r"); b.room(2540, 80, L2y, d);
  b.prize(b.step(600, 90, L1y + d * 0.4, L1y), "heal");
  b.spikes(900, 80, L1y);
  b.step(1150, 50, L1y + 44, L1y); b.step(1205, 50, L1y + 44, L1y);
  b.pad(2000, L1y, "energy");
  b.ladder(2500, L2y, L1y);
  /* 第二层 */
  b.layer(200, 200, L2y, "l"); b.layer(480, 2220, L2y, "r"); b.room(400, 80, L3y, d);
  b.spikes(1440, 120, L2y); b.swing(1470, 60, L2y + d * 0.38, 40, 1.7, L1y - 6);
  b.ladder(240, L2y, L1y);
  b.S("torch", { x: 900, base: L2y }); b.S("torch", { x: 2200, base: L2y });
  /* 第三层 */
  b.layer(200, 2100, L3y, "l"); b.layer(2380, 320, L3y, "r"); b.room(2300, 80, 0, d);
  b.spikes(1000, 80, L3y);
  b.pad(1500, L3y, "energy"); b.S("altar", { x: 1700, base: L3y });
  b.ladder(240, L3y, L2y);
  /* 最底下的大厅 */
  b.layer(0, 2900, 0);
  b.pad(800, 0, "heal"); b.pad(1200, 0, "energy");
  b.S("pillars", { xs: [500, 1000, 1600, 2200], base: 0, h: d });
  return b.done({ startX: 300, portals: [{ x: 2650, h: 0 }] });
}

/* 第六关（概念图 6）：城堡 → 长桥 → 塔顶（另一个出口）；中间竖井顶上是会塌的铁栅，左边墓室里拿钥匙，开右下锁着的门出去 */
function L6(d) {
  const b = mk(4, d, 2900), { ST, P } = b, L1y = 3 * d, L2y = 2 * d, L3y = d;
  b.street(0, 1200); b.crumble(1200, 390, ST); b.street(1590, 1310);
  b.S("castle", { x: 100, w: 600, base: ST, h: 300, gate: 1 });
  b.step(200, 56, ST + 48, ST); P(110, 580, ST + 96, "floor"); b.ladder(640, ST + 96, ST + 192);
  b.prize(P(110, 580, ST + 192, "floor"), "energy");
  b.stair(1040, 60, ST + 64, ST);
  P(1100, 1100, ST + 128, "walk"); b.S("bridge", { x: 1100, w: 1100, base: ST, h: 128, chains: 1 });
  b.tower(2200, 240, [128, 192, 256], 320);
  /* 竖井：两边错开的石台，挂着笼子，底下是水 */
  b.room(1200, 390, 0, ST);
  [[1215, 3.5], [1505, 3], [1215, 2.5], [1505, 2], [1215, 1.5], [1505, 1], [1215, 0.5]].forEach(([x, k]) => P(x, 70, d * k, "walk"));
  b.S("cage", { x: 1330, top: ST, len: d * 0.8 }); b.S("cage", { x: 1430, top: ST, len: d * 1.6 });
  b.water(1200, 390, 0, 30);
  /* 左边：补给 + 会塌的地板；祭坛；墓室（钥匙在石棺上）；泡水的拱廊 */
  b.layer(200, 600, L1y, "l"); b.crumble(800, 120, L1y); b.layer(920, 280, L1y); b.room(800, 120, L1y, d);
  b.pad(500, L1y, "heal");
  b.layer(200, 1000, L2y, "l"); b.S("altar", { x: 640, base: L2y }); b.pad(900, L2y, "energy");
  b.layer(200, 1000, L3y, "l");
  b.prize(P(560, 120, L3y + 40, "coffin", { base: L3y }), "key");
  b.pad(900, L3y, "heal"); b.crumble(1020, 90, L3y + d * 0.45);
  b.layer(0, 1200, 0); b.S("arches", { x: 100, w: 1000, base: 0, h: d }); b.water(200, 600, 0, 22);
  b.ladder(1140, 0, L3y);
  /* 右边：锁着的门后面藏着补给；铁链、会塌的木板、梯子；地下墓穴；最右下是出口，门锁着 */
  b.layer(1590, 1310, L1y); b.gate(2000, L1y, d); b.pad(2300, L1y, "heal"); b.pad(2500, L1y, "energy");
  b.layer(1590, 1310, L2y); b.pad(2200, L2y, "energy"); b.prize(b.crumble(2400, 120, L2y + d * 0.5), "heal"); b.ladder(1700, L2y, L1y);
  b.layer(1590, 1310, L3y); ["1800", "2100", "2400"].forEach((x) => P(+x, 112, L3y + 40, "coffin", { base: L3y })); b.ladder(1650, L3y, L2y);
  b.layer(1590, 1310, 0); b.gate(2300, 0, d); b.ladder(1620, 0, L3y);
  b.S("torch", { x: 2600, base: 0 }); b.S("torch", { x: 400, base: L3y });
  return b.done({ startX: 300, portals: [{ x: 2650, h: 0 }, { x: 2320, h: ST + 320 }] });
}

const BUILDERS = [L1, L2, L3, L4, L5, L6];
export function castleLevel(i, d) { const n = BUILDERS.length; return BUILDERS[((i % n) + n) % n](d); }
/* 后面加的大关卡（遗落王城）：在自己的文件里登记进来 */
export function addCastleLevel(name, fn) { CASTLE_LEVELS.push({ name }); BUILDERS.push(fn); }

/* ---------- 画 ---------- */
export const spikeUp = (z, t) => !z.cyc || ((t + z.ph) % z.cyc) < z.cyc * 0.55; /* 伸缩尖刺现在是不是伸着 */
export function drawCastle(g, structs, G, cam, W, stone, time = 0) {
  g.save(); g.imageSmoothingEnabled = false; g.translate(-cam, 0);
  stone = stone || "#3a3f5a";
  const L = cam - 40, R = cam + W + 40;
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  for (const s of structs) {
    if (s.kind === "under") { /* 地底：实心的石头 */
      const top = G - s.N * s.d;
      box("#0a0b13", L, top + 18, R - L, s.N * s.d - 18);
      g.globalAlpha = 0.28; box(stone, L, top + 18, R - L, s.N * s.d - 18); g.globalAlpha = 1;
      box("rgba(0,0,0,0.45)", L, top + 18, R - L, s.N * s.d - 18);
      continue;
    }
    if (s.kind === "room") { /* 挖出来能走的地方 */
      if (s.x + s.w < L || s.x > R || (s.until && s.until.h > -1000)) continue; /* until：隐藏门后面的通道，门打开前不画 */
      const y = G - s.base - s.h, dark = 1 - (s.base / 900);
      box(`rgb(${Math.round(14 + 6 * dark)},${Math.round(15 + 6 * dark)},${Math.round(28 + 8 * dark)})`, s.x, y, s.w, s.h);
      g.globalAlpha = 0.07; box(stone, s.x, y, s.w, s.h); g.globalAlpha = 1;
      box("rgba(0,0,0,0.35)", s.x, y, s.w, 8);
      continue;
    }
    if (s.kind === "serpent") { if (s.x + s.w < L || s.x > R) continue; /* 源质之蛇的遗骸：躺在最深处，不会动 */
      const y0 = G - 18, pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push([s.x + t * s.w, y0 - Math.max(0, Math.sin(t * Math.PI * 2.1 + 0.4)) * 70 * (0.5 + t * 0.5)]); }
      g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#5a2633"; g.lineWidth = 22; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.strokeStyle = "#7d3646"; g.lineWidth = 14; g.stroke();
      g.strokeStyle = "rgba(230,200,190,0.35)"; g.lineWidth = 2; for (let i = 2; i < 58; i += 2) { const [x, y] = pts[i]; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x, y + 9); g.stroke(); }
      const [hx, hy] = pts[60]; g.fillStyle = "#8a3c4c"; g.beginPath(); g.ellipse(hx + 8, hy - 4, 22, 14, -0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#1a0c10"; g.beginPath(); g.arc(hx + 14, hy - 8, 4, 0, Math.PI * 2); g.fill();
      continue; }
    if (s.kind === "pillars") { for (const px of s.xs) { if (px < L - 40 || px > R) continue; const y = G - s.base;
      box("#1e2030", px, y - s.h + 10, 28, s.h - 10); box("#2a2d42", px, y - s.h + 10, 5, s.h - 10); box("#262838", px - 6, y - 14, 40, 14); box("#262838", px - 6, y - s.h + 6, 40, 10); }
      continue; }
    if (s.kind === "chain") { const p = s.pl, y = G - p.h, ax = p.swing.cx + p.w / 2, ay = G - s.ah;
      if (ax < L - 200 || ax > R + 200) continue;
      g.strokeStyle = "#7c8196"; g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(ax - 8, ay); g.lineTo(p.x + 6, y); g.moveTo(ax + 8, ay); g.lineTo(p.x + p.w - 6, y); g.stroke(); g.setLineDash([]);
      box("#4a4f66", ax - 14, ay - 4, 28, 8);
      continue; }
    if (s.kind === "cage") { if (s.x < L - 60 || s.x > R + 60) continue; const y0 = G - s.top, y1 = y0 + s.len; /* 吊着的铁笼 */
      g.strokeStyle = "#5b5f74"; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, y0); g.lineTo(s.x, y1); g.stroke();
      g.strokeStyle = "#7c8196"; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(s.x - 18 + i * 9, y1); g.lineTo(s.x - 18 + i * 9, y1 + 46); g.stroke(); }
      box("#5b5f74", s.x - 21, y1 - 3, 42, 5); box("#5b5f74", s.x - 21, y1 + 44, 42, 5);
      continue; }
    if (s.kind === "vines" || s.kind === "roots") { const y0 = G - s.top; /* 从天花板垂下来的藤蔓 / 树根 */
      g.strokeStyle = s.kind === "vines" ? "#2f5a3a" : "#4a3626"; g.lineWidth = s.kind === "vines" ? 3 : 4;
      for (let i = 0; i < s.n; i++) { const x = s.x + i * 34, len = 40 + ((i * 37) % 60); if (x < L - 40 || x > R + 40) continue;
        g.beginPath(); g.moveTo(x, y0 + 8); g.quadraticCurveTo(x + (i % 2 ? 10 : -10), y0 + len / 2, x + (i % 2 ? -4 : 6), y0 + len); g.stroke();
        if (s.kind === "vines") { box("#3e7a4c", x - 4, y0 + len * 0.5, 8, 5); box("#3e7a4c", x + 2, y0 + len - 4, 7, 5); } }
      continue; }
    if (s.x != null && s.w != null && (s.x + s.w + 60 < L || s.x - 60 > R)) continue;
    if (s.x != null && s.w == null && (s.x + 80 < L || s.x - 80 > R)) continue;
    const base = G - (s.base || 0), top = base - (s.h || 0);
    if (s.kind === "castle") {
      box("#161a33", s.x, top, s.w, s.h);
      g.fillStyle = "rgba(255,190,110,0.07)"; for (let i = 0; i < 3; i++) g.fillRect(s.x + 14, base - i * 96 - 80, s.w - 28, 60);
      box(stone, s.x, top, 14, s.h); box(stone, s.x + s.w - 14, top, 14, s.h);
      box("rgba(0,0,0,0.3)", s.x, top, 14, s.h); box("rgba(0,0,0,0.3)", s.x + s.w - 14, top, 14, s.h);
      box("#07080f", s.x + s.w - 170, base - 84, 60, 84);
      if (s.gate) { g.strokeStyle = "#6a6f86"; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(s.x + s.w - 166 + i * 13, base - 60); g.lineTo(s.x + s.w - 166 + i * 13, base - 84); g.stroke(); } } /* 吊起来的铁闸门 */
      g.fillStyle = "#463a50"; g.beginPath(); g.moveTo(s.x - 26, top); g.lineTo(s.x + s.w / 2, top - 120); g.lineTo(s.x + s.w + 26, top); g.fill();
      box("#2e3150", s.x - 26, top - 4, s.w + 52, 10);
      for (let ax = s.x - 20; ax < s.x + s.w + 20; ax += 40) box("#2e3150", ax, top - 16, 20, 12); /* 城垛 */
    } else if (s.kind === "bridge") {
      if (s.broken) { box(stone, s.x + 16, top, 22, s.h); box(stone, s.x + s.broken - 40, top, 22, s.h); box(stone, s.x + s.w - 40, top, 22, s.h); box("rgba(0,0,0,0.35)", s.x + 16, top, s.w - 30, 0); }
      else { box(stone, s.x + 16, top, 22, s.h); box(stone, s.x + s.w - 40, top, 22, s.h); box("rgba(0,0,0,0.35)", s.x + 16, top, 22, s.h); box("rgba(0,0,0,0.35)", s.x + s.w - 40, top, 22, s.h); }
      if (s.chains) { g.strokeStyle = "#6a6f86"; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, top - 90); g.lineTo(s.x + s.w * 0.35, top); g.moveTo(s.x + s.w, top - 90); g.lineTo(s.x + s.w * 0.65, top); g.stroke(); }
    } else if (s.kind === "ctower") {
      box("#151933", s.x, top, s.w, s.h);
      box(stone, s.x, top, 14, s.h); box(stone, s.x + s.w - 14, top, 14, s.h);
      box("rgba(0,0,0,0.3)", s.x, top, 14, s.h); box("rgba(0,0,0,0.3)", s.x + s.w - 14, top, 14, s.h);
      box("#07080f", s.x, base - 260, 14, 70);
      box("rgba(255,190,110,0.5)", s.x + s.w / 2 - 4, top + s.h * 0.45, 8, 14); box("rgba(255,190,110,0.5)", s.x + s.w / 2 - 4, top + s.h * 0.75, 8, 14);
      g.fillStyle = "#463a50"; g.beginPath(); g.moveTo(s.x - 22, top - 60); g.lineTo(s.x + s.w / 2, top - 160); g.lineTo(s.x + s.w + 22, top - 60); g.fill();
      box(stone, s.x, top - 60, 14, 60); box(stone, s.x + s.w - 14, top - 60, 14, 60);
      box("#151933", s.x + 14, top - 60, s.w - 28, 60);
    } else if (s.kind === "rampart") {
      box(stone, s.x, top, s.w, s.h); box("rgba(0,0,0,0.35)", s.x, top, s.w, s.h);
      g.fillStyle = "rgba(5,5,15,0.85)"; for (let ax = s.x + 40; ax + 50 < s.x + s.w; ax += 100) { g.fillRect(ax, base - 30, 50, 30); g.beginPath(); g.arc(ax + 25, base - 30, 25, Math.PI, 0); g.fill(); }
    } else if (s.kind === "ladder") {
      const y0 = G - s.base, y1 = G - s.top;
      box("#a47a4c", s.x + 2, y1 - 6, 5, y0 - y1 + 6); box("#a47a4c", s.x + s.w - 7, y1 - 6, 5, y0 - y1 + 6);
      g.fillStyle = "#a47a4c"; for (let y = y0 - 16; y > y1; y -= 16) g.fillRect(s.x + 2, y, s.w - 4, 3);
    } else if (s.kind === "poles") {
      g.strokeStyle = "#6a6f86"; g.lineWidth = 5; g.beginPath(); g.moveTo(s.x, base); g.lineTo(s.x - 14, base - 150); g.moveTo(s.x + 24, base); g.lineTo(s.x + 34, base - 150); g.stroke();
    } else if (s.kind === "spikes") { /* 尖刺 */
      let k = 1; if (s.cyc) { const p = ((time + s.ph) % s.cyc) / s.cyc; k = p < 0.55 ? Math.min(1, p / 0.05) : p > 0.88 ? 0.22 : 0; } /* 伸缩尖刺：收着时只剩底座，快伸出来时冒个尖提醒 */
      g.fillStyle = "#c9ccd8"; if (k > 0) for (let x = s.x; x + 10 <= s.x + s.w; x += 12) { g.beginPath(); g.moveTo(x, base); g.lineTo(x + 6, base - 18 * k); g.lineTo(x + 12, base); g.fill(); }
      box(s.cyc ? "#5a5266" : "#6b6f82", s.x, base - 3, s.w, 5); if (s.cyc) { g.fillStyle = "#2a2433"; for (let x = s.x + 4; x < s.x + s.w - 4; x += 12) g.fillRect(x, base - 2, 4, 2); }
    } else if (s.kind === "water") { /* 地下水 */
      const y = base - s.dep; box("rgba(60,110,170,0.38)", s.x, y, s.w, s.dep + 6);
      g.fillStyle = "rgba(160,210,255,0.4)"; for (let x = s.x; x < s.x + s.w; x += 26) g.fillRect(x + ((Math.sin(time * 2 + x) + 1) * 5), y, 12, 2);
    } else if (s.kind === "torch") { const y = base - 70;
      box("#5a4632", s.x - 2, y, 4, 22); g.fillStyle = `rgba(255,170,80,${0.7 + Math.sin(time * 9 + s.x) * 0.2})`; g.beginPath(); g.ellipse(s.x, y - 6, 5, 9, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(255,160,70,0.06)"; g.beginPath(); g.arc(s.x, y, 70, 0, Math.PI * 2); g.fill();
    } else if (s.kind === "door") { box("#2a1f18", s.x, base - 90, 56, 90); box("#3d2c20", s.x + 4, base - 86, 48, 86); box("#c9a46a", s.x + 42, base - 46, 5, 5); g.fillStyle = "#2a1f18"; g.beginPath(); g.arc(s.x + 28, base - 90, 28, Math.PI, 0); g.fill();
    } else if (s.kind === "house") { box("#1a1d33", s.x, top, s.w, s.h); box("#3b2f2a", s.x, top, 12, s.h); box("#3b2f2a", s.x + s.w - 12, top, 12, s.h);
      g.fillStyle = "#5a3a34"; g.beginPath(); g.moveTo(s.x - 20, top); g.lineTo(s.x + s.w / 2, top - 80); g.lineTo(s.x + s.w + 20, top); g.fill();
      box("rgba(255,200,120,0.35)", s.x + 40, base - 70, 34, 30); box("#07080f", s.x + s.w - 90, base - 72, 44, 72);
    } else if (s.kind === "stall") { /* 集市摊子：条纹布篷 */
      for (let i = 0; i < 6; i++) box(i % 2 ? "#c9b48a" : "#8a3c3c", s.x - 10 + i * (s.w + 20) / 6, base - 110, (s.w + 20) / 6, 20);
      box("#4a3626", s.x, base - 92, 6, 92); box("#4a3626", s.x + s.w - 6, base - 92, 6, 92);
    } else if (s.kind === "ruins") { /* 废墟：断了的墙和拱 */
      box(stone, s.x, base - 160, 40, 160); box(stone, s.x + 170, base - 110, 34, 110); box(stone, s.x + s.w - 60, base - 200, 44, 200);
      box("rgba(0,0,0,0.4)", s.x, base - 160, s.w, 0);
      g.strokeStyle = stone; g.lineWidth = 16; g.beginPath(); g.arc(s.x + s.w - 150, base - 120, 70, Math.PI, Math.PI * 1.7); g.stroke();
      box("rgba(0,0,0,0.3)", s.x, base - 160, 40, 160); box("rgba(0,0,0,0.3)", s.x + s.w - 60, base - 200, 44, 200);
    } else if (s.kind === "crystals") { /* 发光的水晶 */
      for (let i = 0; i < 4; i++) { const x = s.x + i * 22 - 30, hh = 30 + ((i * 29) % 40); g.fillStyle = `rgba(150,200,255,${0.55 + Math.sin(time * 2 + i) * 0.15})`;
        g.beginPath(); g.moveTo(x, base); g.lineTo(x + 8, base - hh); g.lineTo(x + 16, base); g.fill(); }
      g.fillStyle = "rgba(140,190,255,0.08)"; g.beginPath(); g.arc(s.x, base - 30, 80, 0, Math.PI * 2); g.fill();
    } else if (s.kind === "altar") { box("#3a3f5a", s.x - 40, base - 34, 80, 34); box("#4a5070", s.x - 48, base - 40, 96, 8); g.fillStyle = `rgba(200,180,255,${0.5 + Math.sin(time * 3) * 0.2})`; g.beginPath(); g.arc(s.x, base - 56, 8, 0, Math.PI * 2); g.fill();
    } else if (s.kind === "arches") { g.fillStyle = "rgba(5,6,14,0.55)"; for (let ax = s.x; ax + 90 < s.x + s.w; ax += 220) { const ah = s.h * 0.6; g.fillRect(ax, base - ah, 90, ah); g.beginPath(); g.arc(ax + 45, base - ah, 45, Math.PI, 0); g.fill(); }
    } else if (s.kind === "bell") { const y = G - s.h - 70; g.fillStyle = "#b08a3c"; g.beginPath(); g.moveTo(s.x - 22, y + 36); g.quadraticCurveTo(s.x - 20, y, s.x, y); g.quadraticCurveTo(s.x + 20, y, s.x + 22, y + 36); g.fill(); box("#7a5f2a", s.x - 3, y - 14, 6, 14); }
  }
  g.restore();
}

/* 平台的机关：每帧更新铁链板子、会塌的地板；返回这一帧踩到的尖刺 */
export function castleTick(plats, dt, time, ground, actors) {
  for (const pl of plats) {
    if (pl.swing) {
      const s = pl.swing, nx = s.cx + Math.sin(time * s.sp + s.ph) * s.amp, dx = nx - pl.x;
      for (const e of actors) if (e.ground && Math.abs(ground - pl.h - e.y) < 2 && e.x > pl.x - 6 && e.x < pl.x + pl.w + 6) e.x += dx; /* 站在上面的人跟着板子走 */
      pl.x = nx;
    }
    if (pl.crumble) {
      if (pl.h < -1000) { pl.back -= dt; if (pl.back <= 0) { pl.h = pl.h0; pl.crT = 0; } continue; }
      const on = actors.length && actors[0].ground && Math.abs(ground - pl.h - actors[0].y) < 2 && actors[0].x > pl.x - 6 && actors[0].x < pl.x + pl.w + 6;
      if (on || pl.crT > 0) { pl.crT = (pl.crT || 0) + dt; if (pl.crT > 0.5) { pl.h0 = pl.h; pl.h = -9999; pl.back = 4; pl.crT = 0; pl.fell = true; } }
    }
  }
}
