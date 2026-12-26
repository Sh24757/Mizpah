/* 长夜乱斗的场地（2026-12-26 重做）：三张夜里的地图，一格 60 像素，32 × 32 格。
   这个文件管：地图长什么样、哪里能走、哪里挡子弹、怎么绕路，还有把它画出来。打人、角色、人机都不在这里。
   只写上半张（16 行），下半张自己转 180 度，两边一样公平。每个字是一格：
     .  草地     =  石板路    ,  广场    #  矮石墙（跳得过去）    H  房子（连成一片算一栋）   T  树
     w  水（走不过去，子弹飞得过去，跳得过去）   b  桥   g  高草（藏人）   c  木箱   l  路灯   x  石头 / 墓碑   F  正中间的喷泉或祭坛（2 × 2）   s  出生点
   加新地图：在 HALF 里照样写一张，MAPS 里登记名字和颜色就行。 */

export const TILE = 60, N = 32, SIZE = TILE * N, EDGE = 180;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const HALF = {
  town: [
    "TT..gggg....T.......l....T....TT",
    "T...gggg........s.......ww.....T",
    "....gg..##............wwwww.....",
    "...s.....#..HHHH......wwwww.....",
    ".........#..HHHH..c....wwww.s...",
    "..T..c......HHHH........ww......",
    "......l.....====....##......gg..",
    ".##.........=..=...l.#......gggg",
    "..#..HHH....=..======c......gggg",
    "..c..HHH====,,,,,,......##...gg.",
    ".....HHH=..,,,,,,,,..gg..#......",
    ".T...====.,,,,##,,,,.gg..#....T.",
    "....g..#..,,,,,,,,,,......HHHH..",
    "...gg..#.,,,l,,,,,,l,,====HHHH..",
    "...gg....,,#,,,,,,,,#,=...HHHH..",
    "l.......c,,#,,,FF,,,#,=..c....s."
  ],
  ford: [
    "T.....T..ggg.........wwwwT...T.T",
    "..........gg....s....wwww.......",
    "..x...T.............wwwww..gg...",
    "...s......##....T..wwwww...gg...",
    ".......T...#.......wwww.....s...",
    ".gg........c......wwww....#.....",
    ".ggg..T..........wwww..T..#..x..",
    "..gg......gg....wwww......c.....",
    "......l...gg===bbbb===l.........",
    "..HHH=========.bbbb.======HHH...",
    "..HHH=.......wwwww......=.HHH.T.",
    "..HHH..c.....wwww..##...........",
    ".....T......wwww....#..gg....T..",
    ".x.......#..www..c.....ggg......",
    "....T....#..www...T.....ggc.....",
    "...gg.......wwwFFwww........T.s."
  ],
  ruin: [
    "T..T....gg.........T....gg....TT",
    "........gg......s.......gg.....T",
    "..x.x........T.......x..........",
    "...s..x..##......##...x..T......",
    ".........#...x....#.........s...",
    "..T....c.............c..gg......",
    "...........gg..l........ggg..x..",
    ".gg...x....gg....####.....T.....",
    ".ggg.......####.....##........T.",
    "..gg......##...,,,,..#..c..x....",
    "....T..l..#..,,,,,,,..........gg",
    "..........#.,,,,,,,,,.#..##..ggg",
    ".x...c.....,,,x,,x,,,.#...#...gg",
    "...##......,,,,,,,,,,..l........",
    "...#...T..,,,x,,,,x,,,.....x....",
    "T.......gg,,,,,FF,,,,,gg......s."
  ]
};

/* 名字和颜色。grass 草地，patch 草地上的深浅，road 石板缝、stone 石板，wall 矮墙，leaf 树叶（深 / 中 / 亮），bush 高草，water 水，dead 有多少树是枯的 */
export const MAPS = {
  town: { name: "旧镇", say: "房子多、路灯多，广场在正中间",
    grass: "#22323c", patch: ["#1c2a35", "#294043", "#1f3138", "#2d4648"], road: "#2b2a3b", stone: ["#4b4a60", "#54536a", "#434257", "#5d5b72"],
    wall: ["#6f6b86", "#4a465f", "#343047"], leaf: ["#173430", "#235046", "#37705c"], bush: ["#1f4a40", "#31705a", "#58a67c"], water: ["#173a55", "#1f4f6d", "#5fa7c4"], dead: 0.15, flower: ["#8f86c8", "#c8a86a", "#7fb0c8"] },
  ford: { name: "渡口", say: "一条河从中间穿过去，过河走桥或者跳",
    grass: "#1f3335", patch: ["#1a2b2e", "#274540", "#1d3033", "#2f5147"], road: "#33303a", stone: ["#57505a", "#605862", "#4c4550", "#6a616a"],
    wall: ["#6c7480", "#474f5c", "#313743"], leaf: ["#15352b", "#20543f", "#3a7a56"], bush: ["#1f4f3c", "#337a55", "#62b27a"], water: ["#143852", "#1c4d6c", "#69b2cc"], dead: 0, flower: ["#9fc8d8", "#d8c27a", "#c89ab8"] },
  ruin: { name: "废祭坛", say: "断墙和墓碑，祭坛周围没地方躲",
    grass: "#2a2a3a", patch: ["#232333", "#333044", "#28283a", "#3a3549"], road: "#2c2838", stone: ["#55506a", "#5e5874", "#494460", "#67607c"],
    wall: ["#7a7390", "#514a68", "#393350"], leaf: ["#241f33", "#3a3050", "#5a4a74"], bush: ["#33304c", "#544a74", "#8a78ac"], water: ["#173a55", "#1f4f6d", "#5fa7c4"], dead: 0.7, flower: ["#a88ad0", "#d07a8a", "#8a9ad0"] }
};

/* 种子一样，草和花就长在一样的地方 */
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const turn = (rows) => rows.concat(rows.slice().reverse().map((r) => [...r].reverse().join("")));

export function makeMap(id, flip) {
  const P = MAPS[id] || MAPS.town, rows = turn(HALF[id] || HALF.town).map((r) => flip ? [...r].reverse().join("") : r), at = (x, y) => (rows[y] && rows[y][x]) || "T";
  const M = { id, name: P.name, pal: P, rows, at, houses: [], trees: [], lamps: [], crates: [], rocks: [], spawns: [], grass: [], walls: [], water: [], heart: null, flip: !!flip };
  const seen = new Set(), rnd = seeded(id.length * 977 + (flip ? 13 : 5));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = at(x, y), cx = x * TILE + 30, cy = y * TILE + 30;
    if (c === "H" && !seen.has(x + "," + y)) {
      let w = 1, h = 1; while (at(x + w, y) === "H" && x + w < N) w++; while (at(x, y + h) === "H" && y + h < N) h++;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) seen.add((x + i) + "," + (y + j));
      M.houses.push({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE, look: Math.floor(rnd() * 4), door: 0.3 + rnd() * 0.4, smoke: rnd() < 0.6 });
    } else if (c === "T") M.trees.push({ x: cx + (rnd() - 0.5) * 8, y: cy + 14, look: Math.floor(rnd() * 3), dead: rnd() < P.dead, s: 0.92 + rnd() * 0.2 });
    else if (c === "l") M.lamps.push({ x: cx, y: cy + 12 });
    else if (c === "c") M.crates.push({ x: cx, y: cy, tx: x, ty: y });
    else if (c === "x") M.rocks.push({ x: cx, y: cy + 14, look: Math.floor(rnd() * 3), stone: id === "ruin" });
    else if (c === "s") M.spawns.push({ x: cx, y: cy });
    else if (c === "g") M.grass.push({ x: x * TILE, y: y * TILE, k: rnd() });
    else if (c === "#") M.walls.push({ x: x * TILE, y: y * TILE, l: at(x - 1, y) === "#", r: at(x + 1, y) === "#", d: at(x, y + 1) === "#", k: Math.floor(rnd() * 3) });
    else if (c === "w") M.water.push({ x: x * TILE, y: y * TILE, k: rnd() });
    if (c === "F" && !M.heart) M.heart = { x: x * TILE + 60, y: y * TILE + 60, r: 56 };
  }
  M.box = new Map(); for (const c of M.crates) M.box.set(c.tx + "," + c.ty, c);
  /* 每一格挡不挡：walk 走不走得过去，shot 子弹飞不飞得过去；low = 跳得过去 */
  const T = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? "T" : at(x, y));
  M.tile = T;
  M.crateAt = (tx, ty) => { const c = M.box.get(tx + "," + ty); return c && !c.gone ? c : null; };
  M.open = (tx, ty) => { const c = T(tx, ty); return !("#HTwxF".includes(c)) && !(c === "c" && M.crateAt(tx, ty)); };
  M.inGrass = (x, y) => T(Math.floor(x / TILE), Math.floor(y / TILE)) === "g";
  M.inWater = (x, y) => T(Math.floor(x / TILE), Math.floor(y / TILE)) === "w";
  M.onRoad = (x, y) => "=,b".includes(T(Math.floor(x / TILE), Math.floor(y / TILE)));

  /* 圆（半径 r）撞到场景：推出来。z 跳起来多高：够高就越过矮墙、水、箱子、石头。返回有没有撞到 */
  M.push = (o, r, z = 0) => {
    let hit = false;
    const x0 = o.x, y0 = o.y; o.x = clamp(o.x, r, SIZE - r); o.y = clamp(o.y, r, SIZE - r); if (o.x !== x0 || o.y !== y0) hit = true;
    const high = z > 24;
    for (let k = 0; k < 2; k++) {
      const tx = Math.floor(o.x / TILE), ty = Math.floor(o.y / TILE);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const X = tx + i, Y = ty + j, c = T(X, Y); if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
        if (c === "T" || c === "l" || c === "x") { if (c === "x" && high) continue; if (circle(o, r, X * TILE + 30, Y * TILE + 34, c === "l" ? 8 : 19)) hit = true; }
        else if (c === "#" || c === "w") { if (!high && rect(o, r, X * TILE, Y * TILE, TILE, TILE)) hit = true; }
        else if (c === "H") { if (rect(o, r, X * TILE, Y * TILE, TILE, TILE)) hit = true; }
        else if (c === "c") { if (!high && M.crateAt(X, Y) && rect(o, r, X * TILE + 8, Y * TILE + 8, 44, 44)) hit = true; }
      }
      const H = M.heart; if (H && circle(o, r, H.x, H.y, H.r)) hit = true;
    }
    return hit;
  };
  /* 子弹在这个点会不会撞上东西：null 没有；{ crate } 撞到箱子；true 撞墙 */
  M.stop = (x, y, r = 0) => {
    if (x < 0 || y < 0 || x > SIZE || y > SIZE) return true;
    const H = M.heart; if (H && Math.hypot(x - H.x, y - H.y) < H.r - 6 + r) return true;
    const X = Math.floor(x / TILE), Y = Math.floor(y / TILE), c = T(X, Y);
    if (c === "#" || c === "H") return true;
    if (c === "T" || c === "x") return Math.hypot(x - X * TILE - 30, y - Y * TILE - 34) < 17 + r ? true : null;
    if (c === "c") { const b = M.crateAt(X, Y); if (b && Math.abs(x - b.x) < 23 + r && Math.abs(y - b.y) < 23 + r) return { crate: b }; }
    return null;
  };
  /* 两点之间有没有墙挡着（箱子也算挡） */
  M.blocked = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 14); for (let i = 1; i < n; i++) { const t = i / n; if (M.stop(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return true; } return false; };
  /* 一个人能不能直着走过去 */
  M.clear = (x0, y0, x1, y1) => {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 18), nx = d ? -(y1 - y0) / d * 17 : 0, ny = d ? (x1 - x0) / d * 17 : 0;
    for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (const s of [-1, 0, 1]) if (!M.open(Math.floor((x + nx * s) / TILE), Math.floor((y + ny * s) / TILE))) return false; }
    return true;
  };
  /* 从 (x0,y0) 去 (x1,y1)，下一步该往哪个点走。先看能不能直走，不能就一格一格找路，再挑看得到的最远一格 */
  const from = new Int16Array(N * N), queue = new Int16Array(N * N), D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  M.near = (x, y) => { /* 离这个点最近的一块能站的地方 */
    const tx = clamp(Math.floor(x / TILE), 0, N - 1), ty = clamp(Math.floor(y / TILE), 0, N - 1); if (M.open(tx, ty)) return [tx, ty];
    for (let r = 1; r < 8; r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const X = tx + i, Y = ty + j; if (X < 0 || Y < 0 || X >= N || Y >= N || !M.open(X, Y)) continue; const d = Math.hypot(X * TILE + 30 - x, Y * TILE + 30 - y); if (d < bd) { bd = d; best = [X, Y]; } } if (best) return best; }
    return [tx, ty];
  };
  M.route = (x0, y0, x1, y1) => {
    if (M.clear(x0, y0, x1, y1)) return [x1, y1];
    const a = M.near(x0, y0), b = M.near(x1, y1), S = a[1] * N + a[0], G = b[1] * N + b[0]; if (S === G) return [b[0] * TILE + 30, b[1] * TILE + 30];
    from.fill(-1); let h = 0, t = 0; queue[t++] = G; from[G] = G; /* 从终点往回找，找到起点就停 */
    while (h < t) {
      const c = queue[h++]; if (c === S) break; const cx = c % N, cy = (c - cx) / N;
      for (const [i, j] of D8) { const X = cx + i, Y = cy + j; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (from[q] !== -1 || !M.open(X, Y)) continue; if (i && j && !(M.open(cx + i, cy) && M.open(cx, cy + j))) continue; from[q] = c; queue[t++] = q; }
    }
    if (from[S] === -1) return null;
    let c = from[S], to = c; for (let k = 0; k < 14 && c !== G; k++) { c = from[c]; if (!M.clear(x0, y0, (c % N) * TILE + 30, Math.floor(c / N) * TILE + 30)) break; to = c; }
    return [(to % N) * TILE + 30, Math.floor(to / N) * TILE + 30];
  };
  return M;
}
function circle(o, r, x, y, R) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy); if (d >= r + R) return false; const k = d || 1; o.x = x + (d ? dx / k : 1) * (r + R); o.y = y + (d ? dy / k : 0) * (r + R); return true; }
function rect(o, r, x, y, w, h) {
  const cx = clamp(o.x, x, x + w), cy = clamp(o.y, y, y + h), dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy);
  if (d >= r) return false;
  if (d > 0.001) { o.x = cx + dx / d * r; o.y = cy + dy / d * r; return true; }
  const L = o.x - x, Rr = x + w - o.x, U = o.y - y, B = y + h - o.y, m = Math.min(L, Rr, U, B); /* 整个人在里面：从最近的一边出去 */
  if (m === L) o.x = x - r; else if (m === Rr) o.x = x + w + r; else if (m === U) o.y = y - r; else o.y = y + h + r;
  return true;
}

/* ================= 画 ================= */
/* 画一次、以后直接贴的小图。原点在 (ox, oy) */
function stamp(w, h, ox, oy, draw, k = 2) {
  const c = document.createElement("canvas"); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  const g = c.getContext("2d"); g.scale(k, k); g.translate(ox, oy); draw(g); return { c, w, h, ox, oy };
}
export const paste = (g, s, x, y, k = 1) => g.drawImage(s.c, x - s.ox * k, y - s.oy * k, s.w * k, s.h * k);
const blob = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };

function treeArt(L, look) {
  const B = [[[0, -62, 33], [-25, -48, 23], [25, -47, 24], [-12, -84, 23], [15, -80, 22]], [[-4, -66, 31], [24, -56, 25], [-27, -54, 21], [6, -90, 24], [-18, -80, 18]], [[2, -58, 34], [-22, -66, 25], [23, -68, 24], [0, -92, 20], [28, -44, 17]]][look];
  return stamp(130, 140, 65, 128, (g) => {
    g.fillStyle = "#241b28"; g.beginPath(); g.moveTo(-8, 4); g.quadraticCurveTo(-4, -20, -5, -44); g.lineTo(6, -44); g.quadraticCurveTo(4, -18, 10, 4); g.closePath(); g.fill();
    g.fillStyle = "#3b2d3c"; g.fillRect(-4, -42, 3, 42);
    g.fillStyle = "#0e1c1f"; for (const [x, y, r] of B) blob(g, x + 1, y + 5, r + 2.5);
    g.fillStyle = L[0]; for (const [x, y, r] of B) blob(g, x, y, r);
    g.fillStyle = L[1]; for (const [x, y, r] of B) blob(g, x - 3, y - 4, r * 0.8);
    g.save(); g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.clip();
    g.fillStyle = L[2]; for (const [x, y, r] of B) { g.globalAlpha = 0.85; blob(g, x - r * 0.32, y - r * 0.42, r * 0.4); }
    g.globalAlpha = 1; const rnd = seeded(look * 31 + 7); /* 一片一片的叶子 */
    for (let i = 0; i < 70; i++) { const [x, y, r] = B[Math.floor(rnd() * B.length)], a = rnd() * TAU, d = r * Math.sqrt(rnd()), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; g.fillStyle = py < y - r * 0.2 ? L[2] : py > y + r * 0.3 ? L[0] : L[1]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(px, py, 4, 2, rnd() * 3, 0, TAU); g.fill(); }
    g.restore();
  });
}
function deadArt(look) {
  return stamp(120, 140, 60, 128, (g) => {
    const limb = (x, y, a, l, w, n) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; for (const [c, k, o] of [["#17121f", w + 2.4, 1], ["#43374c", w, 0], ["#6a5b72", w * 0.35, -w * 0.25]]) { g.strokeStyle = c; g.lineWidth = Math.max(0.8, k); g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo((x + X) / 2 + Math.sin(a * 3 + look) * 4, (y + Y) / 2, X, Y); g.stroke(); } if (n > 0) { limb(X, Y, a - 0.5 - 0.12 * look, l * 0.68, w * 0.62, n - 1); limb(X, Y, a + 0.42 + 0.1 * look, l * 0.6, w * 0.6, n - 1); } };
    g.lineCap = "round"; limb(0, 2, -Math.PI / 2 + (look - 1) * 0.08, 40, 11, 3);
    g.strokeStyle = "#241b2e"; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(s * 8, 2, s * 15, 4); g.stroke(); }
  });
}
function wallArt(P, w, k) { /* 一格矮石墙：上面一层顶，前面一排砖 */
  const rnd = seeded(k * 71 + (w.l ? 3 : 0) + (w.r ? 5 : 0) + 11), H = 32;
  return stamp(68, 104, 4, 40, (g) => {
    const x0 = w.l ? 0 : 3, x1 = w.r ? 60 : 57;
    if (!w.d) { /* 前面 */
      g.fillStyle = P.wall[2]; g.fillRect(x0, 60 - H, x1 - x0, H);
      for (let r = 0; r < 2; r++) for (let x = x0 - (r ? 11 : 0); x < x1; x += 22) { const a = Math.max(x0, x + 1), b = Math.min(x1, x + 21); if (b - a < 3) continue; g.fillStyle = P.wall[1]; g.globalAlpha = 0.75 + rnd() * 0.25; g.beginPath(); g.roundRect(a, 60 - H + 3 + r * 14, b - a, 12.5, 3); g.fill(); g.globalAlpha = 0.25; g.fillStyle = "#ffffff"; g.fillRect(a + 2, 60 - H + 4 + r * 14, b - a - 4, 1.4); g.globalAlpha = 1; }
      g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x0, 56, x1 - x0, 4);
    }
    const y0 = -H, y1 = w.d ? 60 - H + 4 : 60 - H; /* 顶 */
    g.fillStyle = P.wall[1]; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let y = y0; y < y1 - 2; y += 20) for (let x = x0 - ((y - y0) / 20 % 2 ? 15 : 0); x < x1; x += 30) { const a = Math.max(x0, x + 1), b = Math.min(x1, x + 29), h = Math.min(18, y1 - y - 1); if (b - a < 4 || h < 4) continue; g.fillStyle = P.wall[0]; g.globalAlpha = 0.72 + rnd() * 0.28; g.beginPath(); g.roundRect(a, y + 1, b - a, h, 4); g.fill(); g.globalAlpha = 0.22; g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(a + 2, y + 2, b - a - 5, 2, 1); g.fill(); g.globalAlpha = 1; }
    if (rnd() < 0.5) { g.fillStyle = P.bush[1]; g.globalAlpha = 0.8; for (let i = 0; i < 6; i++) oval(g, x0 + 6 + rnd() * 44, y1 - 2 + rnd() * 5, 5, 2.6); g.globalAlpha = 1; } /* 墙头长的青苔 */
  });
}
const ROOFS = [["#3d4a78", "#2f3a62", "#5a69a0"], ["#6a3f56", "#533045", "#8d5a74"], ["#3b5f5c", "#2d4b49", "#578581"], ["#5c4a7a", "#483a62", "#7c68a0"]];
const HU = 54; /* 房子前面的墙多高 */
function houseArt(b) {
  const [R0, R1, R2] = ROOFS[b.look], W = b.w, H = b.h, top = 70;
  return stamp(W + 40, H + HU + top, 20, HU + top - 10, (g) => {
    const wy = H - HU, ridge = H * 0.4 - HU - 16, back = -HU + 2, eave = wy + 9;
    /* 前墙 */
    const wl = g.createLinearGradient(0, wy, 0, H); wl.addColorStop(0, "#5d5570"); wl.addColorStop(1, "#7c7288"); g.fillStyle = wl; g.fillRect(4, wy, W - 8, HU);
    g.fillStyle = "#3a3048"; for (let x = 4; x <= W - 8; x += (W - 14) / Math.round(W / 60)) g.fillRect(x, wy, 5, HU); g.fillRect(4, H - 6, W - 8, 6);
    const dx = Math.round(W * b.door);
    for (let x = 34; x < W - 24; x += 52) { if (Math.abs(x - dx) < 32) continue; /* 亮着灯的窗 */
      g.fillStyle = "#2b2236"; g.fillRect(x - 11, H - 40, 22, 22); const wg = g.createLinearGradient(0, H - 40, 0, H - 18); wg.addColorStop(0, "#ffe6a8"); wg.addColorStop(1, "#ffb45e"); g.fillStyle = wg; g.shadowColor = "#ffbe6a"; g.shadowBlur = 14; g.fillRect(x - 9, H - 38, 18, 18); g.shadowBlur = 0; g.fillStyle = "#4a3448"; g.fillRect(x - 1, H - 38, 2, 18); g.fillRect(x - 9, H - 30, 18, 2); }
    g.fillStyle = "#231a2b"; g.beginPath(); g.roundRect(dx - 13, H - 40, 26, 40, [12, 12, 0, 0]); g.fill(); g.fillStyle = "#6d4a3a"; g.beginPath(); g.roundRect(dx - 10, H - 37, 20, 37, [9, 9, 0, 0]); g.fill(); g.fillStyle = "#50342b"; g.fillRect(dx - 1, H - 36, 2, 36); g.fillStyle = "#e8c06a"; blob(g, dx + 5, H - 17, 1.8);
    /* 后坡、前坡 */
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(2, eave - 2, W - 4, 9);
    const slope = (y0, y1, c, d, step) => { g.fillStyle = c; g.beginPath(); g.roundRect(-9, y0, W + 18, y1 - y0, 4); g.fill(); g.save(); g.beginPath(); g.rect(-9, y0, W + 18, y1 - y0); g.clip(); let r = 0; for (let y = y1; y > y0 - step; y -= step, r++) for (let x = -9 - (r % 2 ? 9 : 0); x < W + 18; x += 18) { g.fillStyle = d; g.beginPath(); g.arc(x + 9, y - step + 1, 9.5, 0, Math.PI); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x + 9, y - step - 1.6, 9, 0, Math.PI); g.fill(); } g.restore(); };
    slope(back, ridge + 2, R1, "#00000030", 11); slope(ridge, eave, R0, R1, 14);
    const sh = g.createLinearGradient(0, ridge, 0, eave); sh.addColorStop(0, "rgba(190,205,255,.24)"); sh.addColorStop(0.5, "rgba(190,205,255,.04)"); sh.addColorStop(1, "rgba(0,0,0,.24)"); g.fillStyle = sh; g.fillRect(-9, ridge, W + 18, eave - ridge);
    g.fillStyle = R2; g.beginPath(); g.roundRect(-11, ridge - 4, W + 22, 8, 4); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(-9, ridge - 3, W + 18, 1.6);
    g.fillStyle = "#2a2036"; g.fillRect(-10, back, 4, eave - back); g.fillRect(W + 6, back, 4, eave - back);
    /* 烟囱 */
    const cx = W * 0.74; g.fillStyle = "#4a4056"; g.fillRect(cx - 9, ridge - 26, 18, 30); g.fillStyle = "#64596f"; g.fillRect(cx - 11, ridge - 30, 22, 7); g.fillStyle = "#1a1422"; g.fillRect(cx - 6, ridge - 29, 12, 3);
  });
}
const crateArt = (hurt) => stamp(64, 84, 32, 58, (g) => { /* 原点：箱子底的正中 */
  g.fillStyle = "#4a2f22"; g.fillRect(-23, -10, 46, 32); g.fillStyle = "#7a4e34"; for (let i = 0; i < 3; i++) g.fillRect(-22 + i * 15, -9, 14, 30); /* 前面 */
  g.fillStyle = "#5d3a28"; g.fillRect(-23, -10, 46, 5); g.fillRect(-23, 17, 46, 5);
  g.fillStyle = "#8f5f3f"; g.fillRect(-23, -46, 46, 37); g.fillStyle = "#a87449"; for (let i = 0; i < 4; i++) g.fillRect(-21, -44 + i * 9, 42, 7.6); g.strokeStyle = "#5d3a28"; g.lineWidth = 3; g.strokeRect(-21.5, -44.5, 43, 34); /* 顶 */
  g.fillStyle = "#c9a35c"; for (const [x, y] of [[-23, -46], [15, -46], [-23, -17], [15, -17]]) g.fillRect(x, y, 8, 8);
  g.shadowColor = "#ffcf7a"; g.shadowBlur = 14; g.fillStyle = "#ffe2a0"; g.beginPath(); g.moveTo(0, -38); g.quadraticCurveTo(8, -27, 0, -19); g.quadraticCurveTo(-8, -27, 0, -38); g.fill(); g.shadowBlur = 0; /* 一团火苗的记号：里面有灯火 */
  g.fillStyle = "#ffe2a0"; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(6, 5, 0, 12); g.quadraticCurveTo(-6, 5, 0, -4); g.fill(); g.globalAlpha = 1;
  if (hurt) { g.strokeStyle = "#2a1912"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-18, -40); g.lineTo(-8, -28); g.lineTo(-13, -16); g.moveTo(16, -8); g.lineTo(7, 4); g.lineTo(13, 14); if (hurt > 1) { g.moveTo(18, -42); g.lineTo(10, -30); g.lineTo(17, -20); g.moveTo(-20, 0); g.lineTo(-9, 8); g.lineTo(-15, 18); } g.stroke(); }
});
const lampArt = () => stamp(90, 140, 45, 124, (g) => {
  const gl = g.createRadialGradient(0, -78, 2, 0, -78, 42); gl.addColorStop(0, "rgba(255,214,140,.85)"); gl.addColorStop(0.3, "rgba(255,190,100,.32)"); gl.addColorStop(1, "rgba(255,180,90,0)"); g.fillStyle = gl; g.fillRect(-45, -122, 90, 88);
  g.fillStyle = "#1c1826"; g.beginPath(); g.ellipse(0, 1, 9, 4, 0, 0, TAU); g.fill(); g.fillStyle = "#2b2636"; g.fillRect(-2.6, -68, 5.2, 69); g.fillStyle = "#4a4358"; g.fillRect(-2.6, -68, 1.7, 69); g.fillStyle = "#2b2636"; g.fillRect(-7, -9, 14, 5); g.fillRect(-5, -68, 10, 3);
  g.fillStyle = "#ffe9b4"; g.beginPath(); g.moveTo(-7, -88); g.lineTo(7, -88); g.lineTo(5, -68); g.lineTo(-5, -68); g.closePath(); g.fill(); g.strokeStyle = "#2b2636"; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(0, -88); g.lineTo(0, -68); g.stroke(); g.fillStyle = "#2b2636"; g.beginPath(); g.moveTo(-10, -87); g.lineTo(0, -98); g.lineTo(10, -87); g.closePath(); g.fill();
});
const rockArt = (look, grave) => stamp(80, 84, 40, 66, (g) => {
  if (!grave) { g.fillStyle = "#2f3541"; g.beginPath(); g.moveTo(-25, 8); g.lineTo(-22, -16); g.lineTo(-6, -32 - look * 3); g.lineTo(14, -27); g.lineTo(25, -8); g.lineTo(23, 9); g.closePath(); g.fill(); g.fillStyle = "#5d6675"; g.beginPath(); g.moveTo(-21, -15); g.lineTo(-6, -31 - look * 3); g.lineTo(13, -26); g.lineTo(4, -11); g.closePath(); g.fill(); g.fillStyle = "#454d5b"; g.beginPath(); g.moveTo(4, -11); g.lineTo(13, -26); g.lineTo(24, -8); g.lineTo(21, 7); g.lineTo(6, 8); g.closePath(); g.fill(); g.fillStyle = "rgba(90,150,110,.45)"; oval(g, -14, 5, 11, 4); return; }
  g.fillStyle = "#1f1a2a"; oval(g, 0, 6, 25, 8); const t = (look - 1) * 0.09; g.save(); g.rotate(t); /* 墓碑 */
  g.fillStyle = "#3a344a"; g.beginPath(); g.roundRect(-18, -46, 36, 52, look === 2 ? [4, 4, 2, 2] : [18, 18, 2, 2]); g.fill(); g.fillStyle = "#6b6380"; g.beginPath(); g.roundRect(-18, -48, 32, 50, look === 2 ? [4, 4, 2, 2] : [16, 16, 2, 2]); g.fill(); g.fillStyle = "#837a99"; g.beginPath(); g.roundRect(-15, -45, 26, 8, 6); g.fill();
  g.strokeStyle = "#4a435c"; g.lineWidth = 2; g.beginPath(); if (look === 1) { g.arc(-2, -26, 8, 0.9, 5.4); g.moveTo(3, -32.2); g.arc(1.6, -26, 6, 4.9, 1.4, true); } else for (let i = 0; i < 3; i++) { g.moveTo(-10, -32 + i * 7); g.lineTo(6 - i * 4, -32 + i * 7); } g.stroke(); g.restore();
});
function heartArt(id) { /* 正中间：旧镇和渡口是喷泉，废祭坛是石坛 */
  return stamp(170, 200, 85, 140, (g) => {
    const ruin = id === "ruin"; g.fillStyle = "#1c1a2b"; oval(g, 2, 10, 62, 50); g.fillStyle = ruin ? "#4a4460" : "#565b70"; oval(g, 0, 4, 60, 48); g.fillStyle = ruin ? "#6e6688" : "#7c8299"; oval(g, 0, -4, 60, 47); g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -4, 57, 44, 0, 3.5, 5.6); g.stroke();
    if (ruin) {
      g.fillStyle = "#3f3956"; oval(g, 0, -10, 42, 32); g.fillStyle = "#5e5678"; oval(g, 0, -16, 40, 30); g.strokeStyle = "#c9a6ff"; g.shadowColor = "#b48cff"; g.shadowBlur = 12; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -16, 31, 22, 0, 0, TAU); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.moveTo(Math.cos(a) * 31, -16 + Math.sin(a) * 22); const b = a + TAU / 3; g.lineTo(Math.cos(b) * 31, -16 + Math.sin(b) * 22); } g.stroke(); g.shadowBlur = 0;
      g.fillStyle = "#2c2740"; g.beginPath(); g.moveTo(-9, -18); g.lineTo(-6, -84); g.lineTo(2, -96); g.lineTo(9, -80); g.lineTo(10, -18); g.closePath(); g.fill(); g.fillStyle = "#857b9f"; g.beginPath(); g.moveTo(-9, -18); g.lineTo(-6, -84); g.lineTo(2, -96); g.lineTo(1, -18); g.closePath(); g.fill();
    } else {
      g.fillStyle = "#143650"; oval(g, 0, -6, 49, 37); g.fillStyle = "#1e5272"; oval(g, 0, -4, 46, 34); g.strokeStyle = "rgba(170,225,245,.5)"; g.lineWidth = 1.6; for (const k of [0.55, 0.85]) { g.beginPath(); g.ellipse(0, -5, 46 * k, 34 * k, 0, 0, TAU); g.stroke(); }
      g.fillStyle = "#4b5064"; g.fillRect(-9, -52, 18, 48); g.fillStyle = "#7c8299"; g.fillRect(-9, -52, 7, 48); g.fillStyle = "#565b70"; oval(g, 0, -52, 25, 11); g.fillStyle = "#8a90a8"; oval(g, 0, -55, 25, 11); g.fillStyle = "#1e5272"; oval(g, 0, -56, 19, 7.5); g.fillStyle = "#565b70"; g.fillRect(-4, -76, 8, 20); g.fillStyle = "#cfe4f2"; g.shadowColor = "#a8dcff"; g.shadowBlur = 16; g.beginPath(); g.arc(0, -86, 11, 0.6, 5.2); g.arc(5, -88, 9, 4.6, 1.1, true); g.closePath(); g.fill(); g.shadowBlur = 0; /* 顶上一弯月亮 */
    }
  });
}
function bladeArt(P, seed) { /* 一排高草 */
  return stamp(92, 62, 16, 52, (g) => {
    const rnd = seeded(seed * 53 + 9);
    for (let i = 0; i < 17; i++) { const x = i * 3.7 + rnd() * 3, h = 26 + rnd() * 20, b = (rnd() - 0.5) * 16, w = 3 + rnd() * 2; const c = g.createLinearGradient(0, 2, 0, -h); c.addColorStop(0, P.bush[0]); c.addColorStop(0.55, P.bush[1]); c.addColorStop(1, P.bush[2]); g.fillStyle = c; g.beginPath(); g.moveTo(x - w, 4); g.quadraticCurveTo(x + b * 0.2 - w * 0.5, -h * 0.5, x + b, -h); g.quadraticCurveTo(x + b * 0.3 + w * 0.6, -h * 0.45, x + w, 4); g.closePath(); g.fill(); }
  });
}

/* 一格一格连成一片的东西：只有外面的角是圆的 */
function patchPath(g, M, chars, x, y, R, grow = 0) {
  const s = (i, j) => chars.includes(M.tile(x + i, y + j)), U = s(0, -1), D = s(0, 1), L = s(-1, 0), Q = s(1, 0), a = grow, X = x * TILE - (L ? 0 : a), Y = y * TILE - (U ? 0 : a), W = TILE + (L ? 0 : a) + (Q ? 0 : a), H = TILE + (U ? 0 : a) + (D ? 0 : a);
  g.roundRect(X - 0.4, Y - 0.4, W + 0.8, H + 0.8, [U || L ? 0 : R, U || Q ? 0 : R, D || Q ? 0 : R, D || L ? 0 : R]);
}
function paintGround(M, scale) {
  const P = M.pal, c = document.createElement("canvas"), full = SIZE + EDGE * 2; c.width = c.height = Math.round(full * scale);
  const g = c.getContext("2d"), rnd = seeded(M.id.length * 131 + 17); g.scale(scale, scale); g.translate(EDGE, EDGE);
  const each = (chars, f) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (chars.includes(M.at(x, y))) f(x, y); };
  g.fillStyle = P.grass; g.fillRect(-EDGE, -EDGE, full, full);
  for (let i = 0; i < 1500; i++) { g.fillStyle = P.patch[Math.floor(rnd() * 4)]; g.globalAlpha = 0.1 + rnd() * 0.17; const q = rnd(); g.beginPath(); g.ellipse(rnd() * full - EDGE, rnd() * full - EDGE, 10 + q * 80, 7 + q * 40, rnd() * 3, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  /* 石板路、广场：先铺一层深色的缝，再一块一块放石头 */
  for (const [grow, col] of [[9, P.patch[0]], [4, P.road]]) { g.fillStyle = col; g.beginPath(); each("=,lFb", (x, y) => { const near = "=,F".includes(M.at(x, y)) || (M.at(x, y) === "l" && ["=", ","].includes(M.tile(x, y + 1))); if (near) patchPath(g, M, "=,Fb", x, y, 20, grow); }); g.fill(); }
  const plaza = (x, y) => ",F".includes(M.tile(x, y));
  each("=,F", (x, y) => { const s = plaza(x, y) ? 30 : 20, n = TILE / s; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const ox = !plaza(x, y) && j % 2 ? 7 : 0, q = 1 + rnd() * 1.6; g.fillStyle = P.stone[Math.floor(rnd() * 4)]; g.globalAlpha = 0.62 + rnd() * 0.38; const X = x * TILE + i * s + ox + q, Y = y * TILE + j * s + q; g.beginPath(); g.roundRect(X, Y, s - q * 2 - (ox && i === n - 1 ? 6 : 0), s - q * 2, 5 + rnd() * 3); g.fill(); g.globalAlpha = 0.12; g.fillStyle = "#dfe6ff"; g.beginPath(); g.roundRect(X + 2, Y + 1.5, s - q * 2 - 8, 2, 1); g.fill(); } });
  g.globalAlpha = 1;
  if (M.heart) { const H = M.heart; g.strokeStyle = P.stone[3]; g.globalAlpha = 0.5; g.lineWidth = 5; for (const r of M.tile(Math.floor(H.x / TILE) - 3, Math.floor(H.y / TILE)) === "," ? [96, 168] : []) { g.beginPath(); g.arc(H.x, H.y, r, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
  /* 水：岸、水面、亮边 */
  if (M.water.length) {
    const W = "wb"; g.fillStyle = "#0d1822"; g.beginPath(); each(W, (x, y) => patchPath(g, M, W, x, y, 30, 13)); g.fill();
    g.fillStyle = P.stone[2]; g.beginPath(); each(W, (x, y) => patchPath(g, M, W, x, y, 28, 9)); g.fill();
    g.fillStyle = P.water[0]; g.beginPath(); each(W, (x, y) => patchPath(g, M, W, x, y, 24, 2)); g.fill();
    g.save(); g.beginPath(); each(W, (x, y) => patchPath(g, M, W, x, y, 24, 2)); g.clip();
    for (let i = 0; i < M.water.length * 3; i++) { const w = M.water[Math.floor(rnd() * M.water.length)], q = rnd(); g.fillStyle = q < 0.62 ? P.water[1] : "#0c2436"; g.globalAlpha = 0.1 + rnd() * 0.2; g.beginPath(); g.ellipse(w.x + rnd() * TILE, w.y + rnd() * TILE, 16 + rnd() * 52, 8 + rnd() * 22, (rnd() - 0.5) * 0.9, 0, TAU); g.fill(); } /* 深深浅浅的水，不能一格一个样 */
    g.globalAlpha = 0.55; g.fillStyle = "#06121c"; for (const w of M.water) if (!"wb".includes(M.tile(w.x / TILE, w.y / TILE - 1))) g.fillRect(w.x, w.y - 2, TILE, 11); /* 北边的岸投下来的影子 */
    g.globalAlpha = 1; g.restore();
    for (const w of M.water) if (w.k > 0.86) { const x = w.x + 18 + w.k * 14, y = w.y + 30; for (const [i, j, r] of [[0, 0, 11], [16, 9, 8]]) { g.fillStyle = "#1d4b3a"; g.beginPath(); g.moveTo(x + i, y + j); g.arc(x + i, y + j, r, 0.5, TAU - 0.2); g.fill(); g.fillStyle = "#2f7355"; g.beginPath(); g.moveTo(x + i, y + j); g.arc(x + i - 1, y + j - 1, r * 0.8, 0.6, TAU - 0.4); g.fill(); } } /* 莲叶 */
  }
  /* 桥：一条一条的木板 */
  each("b", (x, y) => { const X = x * TILE, Y = y * TILE, e = (i, j) => M.tile(x + i, y + j) === "b"; g.fillStyle = "rgba(0,0,0,.4)"; if (!e(0, 1)) g.fillRect(X, Y + TILE, TILE, 9); g.fillStyle = "#3a2a28"; g.fillRect(X, Y, TILE, TILE); for (let i = 0; i < 4; i++) { g.fillStyle = ["#6d5040", "#775846", "#64483a", "#7f5f4b"][Math.floor(rnd() * 4)]; g.fillRect(X + i * 15 + 1, Y + (e(0, -1) ? 0 : 2), 13, TILE - (e(0, 1) ? 0 : 4)); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(X + i * 15 + 4 + rnd() * 6, Y + 8 + rnd() * 34, 1.4, 12); } });
  /* 高草底下的泥 */
  g.fillStyle = P.bush[0]; g.globalAlpha = 0.75; g.beginPath(); each("g", (x, y) => patchPath(g, M, "g", x, y, 24, 6)); g.fill(); g.globalAlpha = 1;
  /* 草茬和小花 */
  for (let i = 0; i < 900; i++) { const x = rnd() * SIZE, y = rnd() * SIZE, t = M.tile(Math.floor(x / TILE), Math.floor(y / TILE)); if (!".sTlx#c".includes(t)) continue; g.strokeStyle = rnd() < 0.5 ? P.bush[1] : P.bush[0]; g.globalAlpha = 0.55; g.lineWidth = 1.5; g.beginPath(); for (let k = -1; k <= 1; k++) { g.moveTo(x + k * 2.5, y); g.lineTo(x + k * 4.5, y - 5 - rnd() * 4); } g.stroke(); if (rnd() < 0.13) { g.globalAlpha = 0.9; g.fillStyle = P.flower[Math.floor(rnd() * 3)]; for (let k = 0; k < 4; k++) blob(g, x + 6 + Math.cos(k * 1.57) * 2.2, y - 4 + Math.sin(k * 1.57) * 2.2, 1.7); g.fillStyle = "#f4ecc8"; blob(g, x + 6, y - 4, 1.2); } }
  g.globalAlpha = 1;
  /* 影子：月光从左上照下来 */
  g.fillStyle = "rgba(4,6,18,.42)";
  for (const b of M.houses) { g.beginPath(); g.moveTo(b.x + b.w, b.y - 10); g.lineTo(b.x + b.w + 34, b.y + 30); g.lineTo(b.x + b.w + 34, b.y + b.h + 24); g.lineTo(b.x + 26, b.y + b.h + 24); g.lineTo(b.x, b.y + b.h); g.lineTo(b.x + b.w, b.y + b.h); g.closePath(); g.fill(); }
  for (const w of M.walls) g.fillRect(w.x + (w.l ? 0 : 6), w.y + 40, TILE + (w.r ? 0 : 8), 34);
  for (const t of M.trees) { g.beginPath(); g.ellipse(t.x + 20, t.y + 8, t.dead ? 26 : 44, t.dead ? 9 : 19, 0.12, 0, TAU); g.fill(); }
  for (const r of M.rocks) { g.beginPath(); g.ellipse(r.x + 9, r.y + 4, 27, 10, 0, 0, TAU); g.fill(); }
  if (M.heart) { g.beginPath(); g.ellipse(M.heart.x + 14, M.heart.y + 18, 66, 48, 0, 0, TAU); g.fill(); }
  /* 灯光：路灯底下、窗户前面 */
  g.globalCompositeOperation = "lighter";
  const glow = (x, y, r, a, c = "255,178,92") => { const q = g.createRadialGradient(x, y, 4, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.45, `rgba(${c},${a * 0.42})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const l of M.lamps) glow(l.x, l.y, 210, 0.3);
  for (const b of M.houses) for (let x = 34; x < b.w - 24; x += 52) glow(b.x + x, b.y + b.h + 16, 70, 0.17);
  if (M.heart) glow(M.heart.x, M.heart.y, 190, 0.16, M.id === "ruin" ? "160,120,255" : "110,190,255");
  g.globalCompositeOperation = "source-over";
  /* 外面一圈：越往外越黑 */
  for (const [x, y, w, h, x0, y0, x1, y1] of [[-EDGE, -EDGE, full, EDGE + 20, 0, -EDGE, 0, 20], [-EDGE, SIZE - 20, full, EDGE + 20, 0, SIZE + EDGE, 0, SIZE - 20], [-EDGE, -EDGE, EDGE + 20, full, -EDGE, 0, 20, 0], [SIZE - 20, -EDGE, EDGE + 20, full, SIZE + EDGE, 0, SIZE - 20, 0]]) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, "rgba(6,5,14,1)"); q.addColorStop(0.55, "rgba(6,5,14,.72)"); q.addColorStop(1, "rgba(6,5,14,0)"); g.fillStyle = q; g.fillRect(x, y, w, h); }
  return c;
}

/* 小地图：一格五个点 */
export function miniMap(M) {
  const c = document.createElement("canvas"); c.width = c.height = N * 5; const g = c.getContext("2d");
  const col = { ".": "#26343f", s: "#26343f", "=": "#5a586e", ",": "#5a586e", b: "#7a5c48", "#": "#8f8aa8", H: "#8a6a92", T: "#1d5344", w: "#2b6a8c", g: "#3f8a68", l: "#ffcf7a", x: "#6a6a80", F: "#9fc8e8" };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { g.fillStyle = col[M.at(x, y)] || col["."]; g.fillRect(x * 5, y * 5, 5, 5); }
  return c;
}
/* 整张图要用到的画：地面一大张 + 立着的东西。scale：地面画多细（手机小一点，省内存） */
export function paintMap(M, scale = 1.25) {
  const P = M.pal, A = { ground: null, scale, tall: [], mini: null };
  A.ground = paintGround(M, scale);
  const leaf = [0, 1, 2].map((i) => treeArt(P.leaf, i)), dead = [0, 1, 2].map(deadArt), blade = [0, 1, 2, 3].map((i) => bladeArt(P, i)), lamp = lampArt(), walls = new Map();
  A.crate = [0, 1, 2].map(crateArt);
  /* 立着的东西：y = 脚在哪（按它排前后），box = 会挡住人的那一块（自己走到后面时变透明） */
  for (const b of M.houses) A.tall.push({ kind: "house", x: b.x, y: b.y + b.h, at: [b.x, b.y], s: houseArt(b), box: [b.x - 8, b.y - HU - 8, b.w + 16, b.h], b });
  for (const t of M.trees) A.tall.push({ kind: "tree", x: t.x, y: t.y, at: [t.x, t.y], s: (t.dead ? dead : leaf)[t.look], k: t.s, box: t.dead ? null : [t.x - 48, t.y - 118, 96, 104], sway: !t.dead });
  for (const w of M.walls) { const key = [w.l, w.r, w.d, w.k].join(); if (!walls.has(key)) walls.set(key, wallArt(P, w, w.k)); A.tall.push({ kind: "wall", x: w.x, y: w.y + TILE, at: [w.x, w.y], s: walls.get(key) }); }
  for (const l of M.lamps) A.tall.push({ kind: "lamp", x: l.x, y: l.y, at: [l.x, l.y], s: lamp });
  for (const r of M.rocks) A.tall.push({ kind: "rock", x: r.x, y: r.y, at: [r.x, r.y], s: rockArt(r.look, r.stone) });
  if (M.heart) A.tall.push({ kind: "heart", x: M.heart.x, y: M.heart.y + 40, at: [M.heart.x, M.heart.y], s: heartArt(M.id) });
  M.grass.forEach((q, i) => { A.tall.push({ kind: "grass", x: q.x, y: q.y + 26, at: [q.x, q.y + 26], s: blade[i % 4], k: 1, ph: q.k * 6 }, { kind: "grass", x: q.x, y: q.y + 57, at: [q.x, q.y + 57], s: blade[(i + 2) % 4], k: 1, ph: q.k * 6 + 1 }); });
  const rnd = seeded(77); /* 场地外面一圈密林。南边的树要挡在人前面，所以一起排队 */
  for (let i = -2; i < N + 2; i++) for (const [x, y] of [[i * TILE + 30, -34], [i * TILE, -92], [i * TILE + 30, SIZE + 74], [i * TILE, SIZE + 132], [-46, i * TILE + 40], [-104, i * TILE + 10], [SIZE + 46, i * TILE + 40], [SIZE + 104, i * TILE + 10]]) A.tall.push({ kind: "edge", x: x + (rnd() - 0.5) * 24, y: y + (rnd() - 0.5) * 16, s: (rnd() < P.dead * 0.6 ? dead : leaf)[Math.floor(rnd() * 3)], k: 1.05 + rnd() * 0.3 });
  for (const t of A.tall) if (t.kind === "edge") t.at = [t.x, t.y];
  A.tall.sort((a, b) => a.y - b.y);
  A.mini = miniMap(M); return A;
}
