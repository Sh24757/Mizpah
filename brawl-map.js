/* 长夜乱斗的场地（2026-12-26 改成 3D）：地图长什么样、哪里能走、哪里挡子弹、怎么绕路，还有把它搭成 3D 模型。打人、角色、人机都不在这里。
   一格 60。每个字是一格：
     .  地      #  墙      b  木桶     x  石头 / 水晶     l  路灯      （这几样：走不过去，子弹也打不过去；带「拆墙」的大招能打碎，路灯不会碎）
     w  水      f  矮栅栏                                             （走不过去，子弹飞得过去）
     =  石板 / 木桥                                                   （跟地一样，好看而已）
     g  草丛（藏人）   c  木箱（里面有灯火）   s  出生点
     M  矿（抢源晶的正中间）   B  球一开始的地方   G  球门   S  长明灯（守灯）
   只写上半张，下半张自己转 180 度，两边一样公平。大地图写 20 行；3 对 3 写 17 行，最后一行是正中间那一行，自己左右要对称。
   加新场地：照样在 BRAWL_MAPS 里写一段就行（theme 是颜色那一套：town 小镇、ford 河边、ruin 遗迹）。 */
import { Mesh, Aff, tone, mix, rgb } from "./brawl-gl.js?v=1798698324";

export const TILE = 60;
const EDGE = 8; /* 场地外面再画几格 */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sin = Math.sin, cos = Math.cos;

export const BRAWL_MAPS = {
  town: { name: "灯火小镇", mode: "solo", theme: "town", rows: `
...ggg.... .....b.... ....gg.... ..........
..s.gg.... ....s..... ....gg.... ....s.....
.......... ..gg...... .......... .......gg.
....####.. ...###.... ..l....... ..###..gg.
....#..... ...#...... .....bb... ....#.ggg.
....#.c... ...#.c.... .....bc... .c..#.gg..
........l. .......... .......... ....#.....
gg........ .....ggg.. ####...... ..........
ggg....b.. .....ggg.. ...#..##.. gg..b.....
.gg...bb.. .......... ...#...#.. ggbbb...s.
.......... ..##...... .c.....#.. ..........
s......... ..#...ww.. ......gg.. ..gg......
....###... ..#.c.www. .ff..ff... ..ggg..##.
....#..gg. ......www. .......... ...gg...#.
..c.#.ggg. .......ww. ....gg.... .c......#.
....#.ggg. ...l...... ...ggg.... ....b.....
.......gg. ........## ##........ ...bb..c..
.bb....... ..ggg...#. .........l ..........
.b..##.... ..ggg...#. .c........ .##..ggg..
.....#.... .......... ....gg.... ..#..ggg..` },
  ford: { name: "渡口", mode: "solo", theme: "ford", rows: `
.......... .ggg...... ....wwww.. ..........
...s...... .gg....s.. ....wwww.. ....s.....
.......... .......... ....wwww.. .......gg.
..xx...... ..###..... ...wwww... ..x...ggg.
...x..c... ....#...gg ...wwww... ......gg..
.......gg. ....#.c.gg ...====... .##.......
.gg....gg. .......... ...====.c. ..#...c...
.ggg....ff f......... ..wwww.... ..#.....s.
..gg...... .....gg... ..wwww..gg ..........
.......... ....ggg... ..wwww..l. ...ggg....
....l..... ....gg.... .wwww..... ...ggg....
s......##. .......... .wwww....x ..........
........#. ..c....gg. .wwww...xx ...c......
...c....#. ......ggg. wwww...... ........#.
.......... ...##..... ====...... ..gg....#.
..ggg..... ...#...... ====..ff.. ..ggg..##.
..ggg..bb. ...#....c. .......... ...gg.....
.......b.. ........ww w.......l. .......c..
.xx....... ..gg....ww w...gg.... .bb.......
..x..c.... ..gg...... ....gg.... ..b..gg...` },
  ruin: { name: "神殿遗迹", mode: "solo", theme: "ruin", rows: `
.......... ....gg.... .......... ....gg....
..s..gg... ....gg..s. .......x.. ....gg.s..
.....gg... .......... ......xx.. ..........
.......... .##....... ..gg...... .##.......
..##....l. .#...c.... ..###..... ..#...c...
..#....... ......gg.. ....#..... ..#.......
..#.c..... ....gggg.. ....#.c... ......ggg.
.......... ...ggg.... .......... ....ggggg.
.ggg...... ...gg..... .ww....... x...gg....
.ggg..x... ........ww .ww....l.. xx......s.
.gg...xx.. .......www .......gg. ..........
s......... .c.....ww. .......gg. ....###...
.......... .......... ..#..#.... .c..#.....
...###.... ......#### ....#..... ....#...gg
...#...... .....l#... .......gg. ........gg
...#.c.... ......#... ..c....gg. ...bb.....
.......gg. .......... .......... ...b....c.
bb.....gg. ..gg...... ...##..... ..........
b.....gg.. ..gg....c. ....#..... ..##..gg..
.......... .......... ....#..... ...#..gg..` },
  mine1: { name: "旧矿坑", mode: "mine", theme: "ruin", rows: `
.....................
..gg...s..s..s...gg..
..gg.............gg..
.........###.........
.....................
...##....ggg....##...
...#.............#...
.....................
ggg....b.....b....ggg
ggg...bb.....bb...ggg
..g...............g..
.........#.#.........
..##.....#.#.....##..
...#.gg.......gg.#...
.....gg.......gg.....
gg.................gg
gg...#....M....#...gg` },
  mine2: { name: "双水湾", mode: "mine", theme: "ford", rows: `
.....................
......s...s...s......
...#.............#...
..##....ggggg....##..
.........ggg.........
.....................
.....xx.......xx.....
gg...x....#....x...gg
ggg......###......ggg
gg.................gg
....ww.........ww....
....www.......www....
.....ww..g.g..ww.....
........gg.gg........
.#.................#.
.##...x.......x...##.
......x...M...x......` },
  ball1: { name: "草场", mode: "ball", theme: "ford", rows: `
########GGGGG########
########.....########
.....................
......s...s...s......
.....................
..##....##.##....##..
..#...............#..
.....................
gg....g.......g....gg
ggg...gg.....gg...ggg
.gg...............gg.
.........###.........
...##...........##...
...#.............#...
........g...g........
.......gg...gg.......
..........B..........` },
  ball2: { name: "旧街", mode: "ball", theme: "town", rows: `
########GGGGG########
########.....########
.....................
......s...s...s......
.........bbb.........
.....................
.xx...............xx.
..x...ggg...ggg...x..
......ggg...ggg......
.....................
ww.......###.......ww
www......#.#......www
ww.................ww
.....bb.......bb.....
...g..b.......b..g...
..ggg...........ggg..
...g......B......g...` },
  lamp1: { name: "前哨", mode: "lamp", theme: "town", rows: `
.....................
.......s..s..s.......
.gg...............gg.
.gg..##.......##..gg.
.....#.........#.....
..........S..........
.....................
.......##...##.......
gg.....#.....#.....gg
gg.................gg
......ggg...ggg......
..##...gg...gg...##..
..#...............#..
.........#.#.........
gg.......#.#.......gg
ggg...............ggg
.gg...#.......#...gg.` },
  lamp2: { name: "断桥", mode: "lamp", theme: "ruin", rows: `
.....................
.......s..s..s.......
..#...............#..
..##.....ggg.....##..
.....................
..........S..........
......b.......b......
.....bb.......bb.....
.....................
.ggg.............ggg.
.ggg....xx.xx....ggg.
.........x.x.........
.....................
wwww..gg.....gg..wwww
wwwww.gg.....gg.wwwww
.....................
..===...#...#...===..` }
};
const WALK = { "#": 1, b: 1, x: 1, l: 1, w: 1, f: 1, c: 1, S: 1 }, SHOT = { "#": 1, b: 1, x: 1, l: 1, c: 1, S: 1 };

/* 一局要用的场地。flip：左右翻过来 */
export function makeMap(id, flip = false) {
  const D = BRAWL_MAPS[id], top = D.rows.trim().split("\n").map((r) => r.replace(/ /g, "")), odd = D.mode !== "solo", rev = (r) => [...r].reverse().join(""); let R = top.concat(top.slice(0, odd ? -1 : top.length).reverse().map(rev)); if (flip) R = R.map(rev);
  const W = R[0].length, H = R.length, n = W * H, T = R.map((r) => [...r]), walk = new Uint8Array(n), shot = new Uint8Array(n), patch = new Int16Array(n), M = { id, name: D.name, mode: D.mode, theme: D.theme, W, H, w: W * TILE, h: H * TILE, T, walk, shot, patch, spawns: [], crates: [], lamps: [], goals: [], safes: [], mine: null, ball: null, broken: [] };
  const mid = (X) => X * TILE + TILE / 2; for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const c = T[Y][X], i = Y * W + X; if (WALK[c]) walk[i] = 1; if (SHOT[c]) shot[i] = 1; const at = { x: mid(X), y: mid(Y), X, Y }; if (c === "s") M.spawns.push(at); else if (c === "c") M.crates.push(at); else if (c === "l") M.lamps.push(at); else if (c === "S") M.safes.push({ ...at, team: Y > H / 2 ? 0 : 1 }); else if (c === "M") M.mine = at; else if (c === "B") M.ball = at; }
  if (D.mode === "ball") M.goals = [[H - 1, 0], [0, 1]].map(([Y, team]) => { const a = T[Y].indexOf("G"), b = T[Y].lastIndexOf("G"); return { team, x0: a * TILE, x1: (b + 1) * TILE, y: Y ? M.h - TILE * 0.72 : TILE * 0.72, Y }; }); /* team 0 的门在下面 */
  /* 连在一起的草丛算同一片：在同一片里才看得见彼此 */
  let k = 0; for (let i = 0; i < n; i++) { if (patch[i] || T[Math.floor(i / W)][i % W] !== "g") continue; k++; const q = [i]; patch[i] = k; while (q.length) { const c = q.pop(), X = c % W, Y = (c - X) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = X + a, y = Y + b, j = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && !patch[j] && T[y][x] === "g") { patch[j] = k; q.push(j); } } } }
  const inside = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H, fl = (v) => Math.floor(v / TILE);
  M.tile = (x, y) => { const X = fl(x), Y = fl(y); return inside(X, Y) ? T[Y][X] : "#"; };
  M.open = (X, Y) => inside(X, Y) && !walk[Y * W + X]; M.bush = (x, y) => { const X = fl(x), Y = fl(y); return inside(X, Y) ? patch[Y * W + X] : 0; }; M.wet = (x, y) => M.tile(x, y) === "w";
  /* 飞的东西到这里会不会撞上：true 墙，{ X, Y } 木箱 */
  M.stop = (x, y) => { const X = fl(x), Y = fl(y); if (!inside(X, Y)) return true; return shot[Y * W + X] ? (T[Y][X] === "c" ? { X, Y } : true) : null; };
  /* 把一个圆推出挡路的格子。o：{ x, y } */
  M.push = (o, r) => {
    let hit = false; for (let pass = 0; pass < 2; pass++) for (let Y = fl(o.y - r); Y <= fl(o.y + r); Y++) for (let X = fl(o.x - r); X <= fl(o.x + r); X++) { if (!inside(X, Y) || !walk[Y * W + X]) continue; const c = T[Y][X], x0 = X * TILE, y0 = Y * TILE; hit = (c === "l" ? circle(o, r, x0 + 30, y0 + 30, 13) : rect(o, r, x0, y0, TILE, TILE)) || hit; }
    const x = clamp(o.x, r, M.w - r), y = clamp(o.y, r, M.h - r); if (x !== o.x || y !== o.y) { o.x = x; o.y = y; hit = true; } return hit;
  };
  /* 木箱碎了、墙被打碎了：这一格变成地 */
  M.clearTile = (X, Y) => { const i = Y * W + X; T[Y][X] = "."; walk[i] = 0; shot[i] = 0; M.broken.push(i); };
  M.smash = (X, Y) => { if (!inside(X, Y) || !"#bxf".includes(T[Y][X])) return false; if (M.mode === "ball" && (Y < 2 || Y >= H - 2)) return false; /* 球门两边的墙不碎 */ M.clearTile(X, Y); return true; };
  /* 两点之间有没有东西挡子弹 */
  M.blocked = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n2 = Math.ceil(d / 16); for (let i = 1; i < n2; i++) { const t = i / n2; if (M.stop(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return true; } return false; };
  /* 一个人能不能直着走过去 */
  M.clear = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), n2 = Math.ceil(d / 20), nx = d ? -(y1 - y0) / d * 21 : 0, ny = d ? (x1 - x0) / d * 21 : 0; for (let i = 1; i <= n2; i++) { const t = i / n2, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (const s of [-1, 0, 1]) if (!M.open(fl(x + nx * s), fl(y + ny * s))) return false; } return true; };
  M.near = (x, y) => { const X = clamp(fl(x), 0, W - 1), Y = clamp(fl(y), 0, H - 1); if (M.open(X, Y)) return [X, Y]; for (let r = 1; r < 9; r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r || !M.open(X + i, Y + j)) continue; const d = Math.hypot(mid(X + i) - x, mid(Y + j) - y); if (d < bd) { bd = d; best = [X + i, Y + j]; } } if (best) return best; } return [X, Y]; };
  /* 从 (x0, y0) 去 (x1, y1)，下一步往哪个点走。能直走就直走，不能就一格一格找路，再挑看得到的最远一格 */
  const from = new Int16Array(n), queue = new Int16Array(n), D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  M.route = (x0, y0, x1, y1) => {
    if (M.clear(x0, y0, x1, y1)) return [x1, y1]; const a = M.near(x0, y0), b = M.near(x1, y1), S = a[1] * W + a[0], G = b[1] * W + b[0]; if (S === G) return [mid(b[0]), mid(b[1])];
    from.fill(-1); let h = 0, t = 0; queue[t++] = G; from[G] = G; while (h < t) { const c = queue[h++]; if (c === S) break; const cx = c % W, cy = (c - cx) / W; for (const [i, j] of D8) { const X = cx + i, Y = cy + j; if (!M.open(X, Y)) continue; const q = Y * W + X; if (from[q] !== -1) continue; if (i && j && !(M.open(cx + i, cy) && M.open(cx, cy + j))) continue; from[q] = c; queue[t++] = q; } }
    if (from[S] === -1) return null; let c = from[S], to = c; for (let e = 0; e < 12 && c !== G; e++) { c = from[c]; if (!M.clear(x0, y0, mid(c % W), mid(Math.floor(c / W)))) break; to = c; } return [mid(to % W), mid(Math.floor(to / W))];
  };
  return M;
}
function circle(o, r, x, y, R) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy); if (d >= r + R) return false; const k = d || 1; o.x = x + (d ? dx / k : 1) * (r + R); o.y = y + (d ? dy / k : 0) * (r + R); return true; }
function rect(o, r, x, y, w, h) {
  const cx = clamp(o.x, x, x + w), cy = clamp(o.y, y, y + h), dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy); if (d >= r) return false;
  if (d > 0.001) { o.x = cx + dx / d * r; o.y = cy + dy / d * r; return true; }
  const L = o.x - x, Q = x + w - o.x, U = o.y - y, B = y + h - o.y, m = Math.min(L, Q, U, B); if (m === L) o.x = x - r; else if (m === Q) o.x = x + w + r; else if (m === U) o.y = y - r; else o.y = y + h + r; return true; /* 整个人在里面：从最近的一边出去 */
}

/* ================= 颜色 ================= */
export const THEMES = {
  town: { ground: "#e8c084", ground2: "#e0b476", slab: "#f2d29c", dirt: "#d9a868", wall: "#c56a45", wall2: "#a9543a", top: "#f0a066", top2: "#e6935a", bush: "#7fcb4f", bush2: "#4c9c3c", rock: "#b5b9cc", wood: "#b9783f", wood2: "#8f5a30", band: "#ffcf5a", bank: "#a8713f", out: "#8fbf62", out2: "#86b659", tree: "#5fae4a", tree2: "#46903e", trunk: "#8a5a36", deep: [0.12, 0.42, 0.72], light: [0.42, 0.8, 0.95], sky: [0.42, 0.6, 0.32], sun: [1.02, 0.98, 0.9], shade: [0.66, 0.6, 0.74], mini: ["#eecb92", "#b75f40", "#6fbe48", "#4aa3dc"] },
  ford: { ground: "#97cc62", ground2: "#8dc358", slab: "#acda78", dirt: "#d8c184", wall: "#8f9cbc", wall2: "#7684a6", top: "#cfd9ee", top2: "#c2cde6", bush: "#4fb85a", bush2: "#2f8a4c", rock: "#c3cbdd", wood: "#c0834a", wood2: "#94602f", band: "#ffd76a", bank: "#b98d56", out: "#7fc060", out2: "#77b758", tree: "#3f9e5a", tree2: "#2f824c", trunk: "#8a5f3c", deep: [0.1, 0.45, 0.76], light: [0.4, 0.82, 0.96], sky: [0.38, 0.62, 0.33], sun: [1.0, 1.0, 0.94], shade: [0.6, 0.64, 0.78], mini: ["#a4d86b", "#8896b8", "#45a852", "#4aa3dc"] },
  ruin: { ground: "#b3a0d8", ground2: "#a996d0", slab: "#c6b6e6", dirt: "#a18cc8", wall: "#7560b4", wall2: "#5f4c9c", top: "#b3a0ec", top2: "#a692e2", bush: "#3fcdb0", bush2: "#23958c", rock: "#7fdcf2", wood: "#a07ab8", wood2: "#7a5894", band: "#ffd76a", bank: "#6a5598", out: "#8f7cc4", out2: "#8673bb", tree: "#d873c4", tree2: "#b354a6", trunk: "#5f4680", deep: [0.2, 0.22, 0.66], light: [0.5, 0.66, 0.98], sky: [0.42, 0.36, 0.62], sun: [1.02, 0.98, 0.98], shade: [0.62, 0.58, 0.84], mini: ["#bba9e0", "#6b56aa", "#35bda2", "#5b7be0"] }
};
/* 固定的「随机」：同一格每次都一样 */
const rnd = (x, y, k = 0) => { const s = sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

/* ================= 搭模型 ================= */
/* 一块四四方方、上边倒角的砖。side 从下往上两种颜色 */
function brick(m, x0, z0, x1, z1, y0, y1, b, top, side, q = {}) {
  const C = rgb(top), A = rgb(side), D = tone(A, 0.82), s = m.n, X = [x0, x1, x1, x0], Z = [z1, z1, z0, z0], N = [[0, 1], [1, 0], [0, -1], [-1, 0]], S = Math.SQRT1_2, o = [[-S, S], [S, S], [S, -S], [-S, -S]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = N[i]; for (const [k, y, c] of [[i, y0, D], [j, y0, D], [i, y1 - b, A], [j, y1 - b, A]]) m.vert(X[k], y, Z[k], n[0], 0, n[1], c, q, o[k][0], 0, o[k][1]); }
  for (let i = 0; i < 4; i++) m.vert(X[i] + (i === 0 || i === 3 ? b : -b), y1, Z[i] + (i < 2 ? -b : b), 0, 1, 0, C, q, o[i][0] * 0.8, 0.6, o[i][1] * 0.8);
  for (let i = 0; i < 4; i++) { const a = s + i * 4, t = s + 16 + i, u = s + 16 + (i + 1) % 4; m.I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a + 2, a + 3, t, a + 3, u, t); } const t = s + 16; m.I.push(t, t + 1, t + 2, t, t + 2, t + 3);
}
/* 平放的一块颜色 */
const quad = (m, x0, z0, x1, z1, y, c, q = FLAT) => { const s = m.n, C = rgb(c); for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) m.vert(x, y, z, 0, 1, 0, C, q); m.I.push(s, s + 1, s + 2, s, s + 2, s + 3); };
const FLAT = { line: 0 };
/* 立着的一块（岸边） */
const bank = (m, x0, z0, x1, z1, c, y = -11) => { const s = m.n, l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l * -1, nz = (x1 - x0) / l, C = rgb(c), D = tone(C, 0.7); for (const [x, z, h, k] of [[x0, z0, y, D], [x1, z1, y, D], [x0, z0, 0, C], [x1, z1, 0, C]]) m.vert(x, h, z, nx, 0, nz, k, FLAT); m.I.push(s, s + 1, s + 2, s + 1, s + 3, s + 2); };
/* 草丛：两团尖尖的叶子叠起来 */
function bushAt(m, C, x, z, X, Y, k = 1) {
  const a = rnd(X, Y) * TAU, L = [[0, 0, 34, 38], [cos(a) * 13, sin(a) * 13, 22, 48]]; L.forEach(([dx, dz, r, h], i) => { const v = 0.94 + 0.12 * rnd(X, Y, i + 3), t0 = rnd(X, Y, i) * TAU, n = i ? 5 : 7; r *= k; h *= k * v;
    m.lathe([[r * 0.96, 0], [r, h * 0.3], [r * 0.74, h * 0.72], [r * 0.3, h * 0.94], [0, h]], (u, w) => mix(C.bush2, tone(C.bush, v), Math.min(1, 0.12 + w * 1.05)), { m: Aff.make(x + dx * k, 0, z + dz * k, 0, t0, 0), seg: n * 2, wave: (t, w) => cos(t * n) * r * 0.17 * (1 - w * 0.5), drop: (t, w) => cos(t * n) * h * 0.1 * (w < 1 ? 1 : 0) }); });
}
function barrel(m, C, x, z, s, seed) { const h = 38 * s, r = 15 * s; m.lathe([[r * 0.84, 0], [r * 1.02, h * 0.3], [r * 1.02, h * 0.7], [r * 0.84, h - 1.4], [r * 0.7, h], [0, h]], (u, v) => (v > 0.82 ? tone(C.wood, 1.16) : Math.floor(u * 10 + 0.01) % 2 ? C.wood : tone(C.wood, 0.9)), { m: Aff.make(x, 0, z, 0, seed), seg: 10 }); for (const y of [0.2, 0.74]) m.lathe([[r * 0.98, h * y - 2], [r * 1.1, h * y - 1.6], [r * 1.1, h * y + 1.6], [r * 0.98, h * y + 2]], C.band, { m: Aff.make(x, 0, z), seg: 10, line: 0.4, gloss: 0.5 }); }
function stone(m, C, x, z, r, h, seed, o = {}) { m.ball(x, h * 0.36, z, r, h * 0.66, r * 0.92, (u, v) => tone(C, 0.86 + 0.2 * v + 0.06 * sin(u * 30 + seed)), { seg: 7, ring: 5, facet: true, e: 0.8, rot: [0.1 * sin(seed), seed, 0.1 * cos(seed)], ...o }); }
function crystal(m, c, x, z, r, h, tx, tz, seed) { const M = Aff.mul(Aff.make(x, 0, z, tx, 0, tz), Aff.make(0, 0, 0, 0, seed)); m.lathe([[r * 0.7, -2], [r, h * 0.2], [r * 0.86, h * 0.7], [0, h]], (u, v) => tone(c, 0.8 + 0.5 * v), { m: M, seg: 6, facet: true, gloss: 0.7, emit: 0.22 }); }
function tree(m, C, x, z, s, seed, y = 0) { m.tube([x, y - 2, z], [x + 3 * sin(seed), y + 44 * s, z], 7 * s, 5 * s, C.trunk, { seg: 7 }); for (const [dx, dy, dz, r] of [[0, 72, 0, 34], [-20, 58, 8, 22], [21, 60, 4, 23], [4, 54, 18, 21], [-3, 94, -2, 23]]) m.ball(x + dx * s, y + dy * s, z + dz * s, r * s, r * 0.9 * s, r * s, (u, v) => mix(C.tree2, C.tree, clamp(v * 1.3 - 0.1, 0, 1)), { seg: 8, ring: 5, rot: [0, seed, 0] }); }
function pine(m, C, x, z, s, seed, y = 0) { m.tube([x, y - 2, z], [x, y + 26 * s, z], 6 * s, 5 * s, C.trunk, { seg: 6 }); for (const [h, r, l] of [[18, 33, 44], [46, 26, 40], [74, 18, 38]]) m.lathe([[r * s * 0.7, y + h * s - 3], [r * s, y + h * s], [0, y + (h + l) * s]], (u, v) => mix(C.tree2, C.tree, 0.2 + v * 0.8), { m: Aff.make(x, 0, z, 0, seed + h), seg: 9, wave: (t, v) => cos(t * 9) * 3 * s * (1 - v) }); }
/* 小镇外面的房子：墙、斜屋顶、亮着的窗 */
function house(m, C, x, z, w, d, h, y, roof) {
  brick(m, x - w, z - d, x + w, z + d, y - 4, y + h, 1, "#fff0d2", "#f4dcb0"); const s = m.n, R = rgb(roof), e = 9, ry = y + h + d * 0.72, v = (a, b, c, n, k) => m.vert(a, b, c, n[0], n[1], n[2], tone(R, k), {}, n[0] * 0.4, 0.8, n[2] * 0.8); const f = [0, 0.8, 0.6], g = [0, 0.8, -0.6];
  v(x - w - e, y + h - 6, z + d + e, f, 0.92); v(x + w + e, y + h - 6, z + d + e, f, 0.92); v(x - w - e, ry, z, f, 1.08); v(x + w + e, ry, z, f, 1.08); v(x - w - e, y + h - 6, z - d - e, g, 0.92); v(x + w + e, y + h - 6, z - d - e, g, 0.92); v(x - w - e, ry, z, g, 1.08); v(x + w + e, ry, z, g, 1.08); m.I.push(s, s + 1, s + 2, s + 1, s + 3, s + 2, s + 5, s + 4, s + 7, s + 4, s + 6, s + 7);
  for (const k of [-1, 1]) { const a = m.n; for (const [Z, Y] of [[z + d, y + h - 1], [z - d, y + h - 1], [z, ry - 4]]) m.vert(x + w * k, Y, Z, k, 0, 0, rgb("#f4dcb0"), {}); if (k > 0) m.I.push(a, a + 1, a + 2); else m.I.push(a + 1, a, a + 2); }
  for (let i = 0; i < 2; i++) { const X = x + (i ? 1 : -1) * w * 0.5; m.box(X, y + h * 0.5, z + d, 9, 10, 1.6, "#8a5a36", { seg: 4, ring: 4, e: 0.1, line: 0.5 }); m.box(X, y + h * 0.5, z + d + 1, 6.4, 7.6, 1.8, "#ffe28a", { seg: 4, ring: 4, e: 0.1, line: 0, emit: 0.9 }); } m.box(x + w * 0.62, ry + 2, z - d * 0.3, 6, 16, 6, "#b5654a", { seg: 4, ring: 4, e: 0.1 });
}
function column(m, C, x, z, y, h) { m.lathe([[17, y], [17, y + 7], [12.4, y + 9], [11.4, y + h - 10], [16.4, y + h - 7], [17, y + h], [0, y + h]], (u, v) => (v > 0.7 ? C.top : mix(C.wall, C.top, 0.45)), { m: Aff.make(x, 0, z), seg: 12 }); }
/* 路灯：杆子和灯笼 */
function lampPost(m, C, x, z, y = 0) { m.lathe([[11, y], [11, y + 5], [5, y + 8], [3, y + 12], [2.6, y + 60]], C.wood2, { m: Aff.make(x, 0, z), seg: 8 }); m.horn([[x, y + 56, z], [x, y + 72, z], [x + 9, y + 75, z], [x + 13, y + 69, z]], [2.6, 2.4, 2, 1.4], C.wood2, { seg: 6, up: [0, 0, 1] }); m.lathe([[3, y + 47], [7.6, y + 49], [8.6, y + 57], [7, y + 65], [2, y + 67], [0, y + 68]], (u, v) => (v < 0.14 || v > 0.78 ? C.band : "#ffe59a"), { m: Aff.make(x + 13, 0, z), seg: 10, emit: 0.85 }); }

/* 三角形重新排一遍：先按第几条（竖着切，6 格一条），再按第几行。cut 只留镜头里看得见的那几条、那几行 —— 手机竖着拿的时候，左右两边有一大半看不见，白画。横着跨过两格的大块放在最后一条，一直画 */
const STRIP = 6;
function slice(m, W) {
  const R = m.rows, P = m.P, I = m.I, rows = R.length - 1, n = Math.ceil((W + EDGE * 2) / STRIP), key = new Uint16Array(I.length / 3), at = new Uint32Array((n + 1) * rows + 1), J = new Array(I.length);
  for (let r = 0; r < rows; r++) for (let t = R[r] / 3; t < R[r + 1] / 3; t++) { const a = P[I[t * 3] * 18], b = P[I[t * 3 + 1] * 18], c = P[I[t * 3 + 2] * 18]; key[t] = (Math.max(a, b, c) - Math.min(a, b, c) > TILE * 2 ? n : clamp(Math.floor(((a + b + c) / 3 / TILE + EDGE) / STRIP), 0, n - 1)) * rows + r; at[key[t] + 1]++; }
  for (let i = 1; i < at.length; i++) at[i] += at[i - 1]; const to = at.slice(); for (let t = 0; t < key.length; t++) { const k = to[key[t]]++ * 3; J[k] = I[t * 3]; J[k + 1] = I[t * 3 + 1]; J[k + 2] = I[t * 3 + 2]; } m.I = J; m.pack();
  m.cut = (x0, y0, x1, y1) => {
    const row = (y) => clamp(Math.floor(y / TILE) + EDGE, 0, rows), strip = (x) => clamp(Math.floor((x / TILE + EDGE) / STRIP), 0, n - 1), a = row(y0), b = row(y1 + TILE), s1 = strip(x1); m.parts = [];
    for (let s = strip(x0); s <= n; s++) { if (s > s1 && s < n) continue; const i = at[s * rows + a], j = at[s * rows + b]; if (j > i) m.parts.push([i * 3, (j - i) * 3]); }
  }; return m;
}

/* 把整张场地搭成几块模型。墙一格一段（segs：格子 → 哪几个点），打碎时单独抹掉 */
export function buildMap(M) {
  const C = THEMES[M.theme], { W, H, T } = M, ground = new Mesh(), sea = new Mesh(), wall = new Mesh(), bush = new Mesh(), deco = new Mesh(), segs = new Map(), is = (X, Y, s) => X >= 0 && Y >= 0 && X < W && Y < H && s.includes(T[Y][X]), wet = (X, Y) => is(X, Y, "w"), team = M.mode !== "solo", all = { ground, sea, wall, bush, deco }; for (const k in all) all[k].rows = []; const row = () => { for (const k in all) all[k].rows.push(all[k].I.length); };
  for (let Y = -EDGE; Y < H + EDGE; Y++) { row(); outside(M, C, Y, ground, wall, deco); if (Y < 0 || Y >= H) continue; for (let X = 0; X < W; X++) {
    const c = T[Y][X], x = X * TILE, z = Y * TILE, r = rnd(X, Y);
    if (c === "w") {
      const n = 3, st = TILE / n, foam = (i, j) => { const e = (i === 0 && !wet(X - 1, Y)) || (i === n && !wet(X + 1, Y)) || (j === 0 && !wet(X, Y - 1)) || (j === n && !wet(X, Y + 1)) || (i === 0 && j === 0 && !wet(X - 1, Y - 1)) || (i === n && j === 0 && !wet(X + 1, Y - 1)) || (i === 0 && j === n && !wet(X - 1, Y + 1)) || (i === n && j === n && !wet(X + 1, Y + 1)); return e ? 0.86 : 0.1; };
      const s = sea.n; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) sea.vert(x + i * st, -9, z + j * st, 0, 1, 0, [255, 255, 255], { line: 0, emit: foam(i, j) }); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = s + j * (n + 1) + i; sea.I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      if (!wet(X, Y - 1)) bank(ground, x, z, x + TILE, z, C.bank); if (!wet(X - 1, Y)) bank(ground, x, z + TILE, x, z, C.bank); if (!wet(X + 1, Y)) bank(ground, x + TILE, z, x + TILE, z + TILE, C.bank); continue;
    }
    let g = (X + Y) % 2 ? C.ground : C.ground2; if (rnd(Math.floor(X / 3), Math.floor(Y / 3), 9) > 0.72) g = mix(g, C.dirt, 0.24); if (team && (Y < 3 || Y >= H - 3)) g = mix(g, Y < 3 ? "#ff5a4a" : "#3f8cff", 0.26); quad(ground, x, z, x + TILE, z + TILE, 0, g);
    if (c === "=") { const wood = wet(X - 1, Y) || wet(X + 1, Y) || wet(X, Y - 1) || wet(X, Y + 1) || M.theme === "ford"; for (let i = 0; i < 4; i++) if (wood) brick(deco, x + 1, z + i * 15 + 1, x + 59, z + i * 15 + 14, -2, 2.6, 1, tone(C.wood, 0.96 + 0.1 * rnd(X, Y, i)), C.wood2, { line: 0.4 }); if (!wood) for (let i = 0; i < 4; i++) brick(deco, x + (i % 2) * 30 + 2, z + (i >> 1) * 30 + 2, x + (i % 2) * 30 + 28, z + (i >> 1) * 30 + 28, -2, 2, 1, tone(C.slab, 0.95 + 0.08 * rnd(X, Y, i)), C.dirt, { line: 0 }); }
    else if (".sMB".includes(c)) { if (r > 0.86) { quad(ground, x + 8 + r * 8, z + 12, x + 38 + r * 10, z + 36 + r * 10, 0.35, mix(g, C.slab, 0.75)); quad(ground, x + 30, z + 40, x + 46, z + 52, 0.35, mix(g, C.slab, 0.6)); } else if (r < 0.1) for (let i = 0; i < 3; i++) deco.lathe([[1.8, 0], [0.4, 9 + i * 2]], C.bush, { m: Aff.make(x + 20 + i * 7 + r * 90, 0, z + 30 + (i % 2) * 6, 0.25 * (i - 1), 0, 0.3 * (i - 1)), seg: 4, line: 0.4 }); else if (r < 0.14) deco.ball(x + 34, 2, z + 26, 6, 4, 5, C.rock, { seg: 6, ring: 4, facet: true, line: 0.5 }); }
    if (c === "#" || c === "G") {
      const L = is(X - 1, Y, "#") || X === 0, R = is(X + 1, Y, "#") || X === W - 1, U = is(X, Y - 1, "#") || Y === 0, D = is(X, Y + 1, "#") || Y === H - 1, e = 2.4, k = wall.mark(), v = 0.95 + 0.1 * r; if (c === "G") continue;
      brick(wall, x + (L ? 0 : e), z + (U ? 0 : e), x + TILE - (R ? 0 : e), z + TILE - (D ? 0 : e), 0, 37, 0.5, C.wall, tone(C.wall, v)); brick(wall, x - (L ? 0 : 1), z - (U ? 0 : 1), x + TILE + (R ? 0 : 1), z + TILE + (D ? 0 : 1), 34, 47, 4.5, (X + Y) % 2 ? C.top : C.top2, mix(C.top, C.wall, 0.42));
      if (!D && M.theme === "town") { if (r > 0.55) { wall.box(x + 30, 19, z + TILE - e, 9.5, 10.5, 1.4, C.wood2, { seg: 4, ring: 4, e: 0.1, line: 0.5 }); wall.box(x + 30, 19, z + TILE - e + 0.9, 7, 8, 1.6, "#ffe28a", { seg: 4, ring: 4, e: 0.1, line: 0, emit: 0.9 }); } else for (const [a, b2] of [[14, 26], [40, 12], [30, 24]]) wall.box(x + a, b2, z + TILE - e, 6.5, 3, 0.9, tone(C.wall, 0.84), { seg: 4, ring: 4, e: 0.1, line: 0 }); }
      else if (!D && M.theme === "ruin") { if (r > 0.5) wall.slab([[-7, 0], [0, -11], [7, 0], [0, 11]], 2, C.band, { m: Aff.make(x + 30, 19, z + TILE - e), line: 0.4, gloss: 0.5 }); else for (const a of [16, 44]) wall.box(x + a, 17, z + TILE - e, 3, 15, 1.2, C.wall2, { seg: 4, ring: 4, e: 0.1, line: 0 }); } else if (!D) for (const [a, b2, w2] of [[16, 26, 9], [42, 24, 11], [28, 11, 12]]) wall.box(x + a, b2, z + TILE - e, w2, 5, 1, tone(C.wall, 0.9 + 0.12 * rnd(X, Y, a)), { seg: 4, ring: 4, e: 0.1, line: 0 });
      if (M.theme === "ford" && r > 0.7) for (let i = 0; i < 3; i++) wall.ball(x + 14 + i * 15, 46.5, z + 20 + (i % 2) * 18, 10, 4, 9, C.bush, { seg: 7, ring: 4, line: 0.4 }); segs.set(Y * W + X, wall.done(k));
    } else if (c === "b") { const k = wall.mark(); barrel(wall, C, x + 17, z + 18, 1, r * 6); barrel(wall, C, x + 44, z + 20, 0.94, r * 9 + 1); barrel(wall, C, x + 30, z + 43, 1.04, r * 3 + 2); segs.set(Y * W + X, wall.done(k)); }
    else if (c === "x") { const k = wall.mark(); if (M.theme === "ruin") { crystal(wall, C.rock, x + 30, z + 32, 14, 58, 0.06, -0.05, r * 6); crystal(wall, C.rock, x + 15, z + 26, 10, 38, 0.05, 0.3, r * 4); crystal(wall, C.rock, x + 46, z + 28, 10, 42, -0.1, -0.28, r * 5); crystal(wall, C.rock, x + 28, z + 48, 8, 26, 0.4, 0.05, r); } else { stone(wall, C.rock, x + 28, z + 28, 27, 46, r * 6); stone(wall, C.rock, x + 45, z + 44, 14, 25, r * 9); stone(wall, C.rock, x + 13, z + 46, 12, 20, r * 3); } segs.set(Y * W + X, wall.done(k)); }
    else if (c === "l") lampPost(deco, C, x + 28, z + 30); else if (c === "f") { const k = wall.mark(), l = is(X - 1, Y, "f"), q = is(X + 1, Y, "f"); for (const a of [6, 30, 54]) wall.box(x + a, 14, z + 30, 3.6, 15, 3.6, C.wood2, { seg: 6, ring: 4 }); for (const y of [11, 22]) wall.tube([x + (l ? 0 : 4), y, z + 30], [x + (q ? 60 : 56), y, z + 30], 2.6, 2.6, C.wood, { seg: 6 }); segs.set(Y * W + X, wall.done(k)); }
    else if (c === "g") bushAt(bush, C, x + 30, z + 30, X, Y); else if (c === "M") mineAt(deco, C, x + 30, z + 30);
  } if (M.mode === "ball") pitch(ground, M, Y); }
  row(); const out = { segs, C }; for (const k in all) out[k] = all[k].n ? slice(all[k], W) : null; return out;
}
/* 球场的白线：中线、中圈、两条球门线 */
function pitch(m, M, Y) { const c = "#ffffff", q = { line: 0, emit: 0.3 }, y = M.h / 2; if (Y === 1 || Y === M.H - 2) { const z = Y === 1 ? TILE * 1.2 : M.h - TILE * 1.2; quad(m, TILE * 7, z - 2.5, TILE * 14, z + 2.5, 0.5, c, q); } if (Y !== Math.floor(M.H / 2)) return; quad(m, 0, y - 2.5, M.w, y + 2.5, 0.5, c, q); const N = 40, s = m.n, C = rgb(c); for (let i = 0; i <= N; i++) { const a = i * TAU / N; for (const r of [116, 121]) m.vert(M.w / 2 + cos(a) * r, 0.5, y + sin(a) * r, 0, 1, 0, C, q); } for (let i = 0; i < N; i++) { const a = s + i * 2; m.I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } }
/* 矿：一圈石头，中间一个发亮的坑 */
function mineAt(m, C, x, z) { m.lathe([[34, 0], [36, 5], [30, 8], [24, 5]], C.top, { m: Aff.make(x, 0, z), seg: 22 }); const s = m.n, D = rgb("#7a3cff"), L = rgb("#e6b8ff"); m.vert(x, 1, z, 0, 1, 0, L, { line: 0, emit: 1 }); for (let i = 0; i <= 20; i++) { const a = i * TAU / 20; m.vert(x + cos(a) * 28, 1, z + sin(a) * 28, 0, 1, 0, D, { line: 0, emit: 0.8 }); } for (let i = 1; i <= 20; i++) m.I.push(s, s + i + 1, s + i); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; crystal(m, "#c07bff", x + cos(a) * 35, z + sin(a) * 35, 6 + 2 * (i % 2), 17 + 8 * (i % 3), sin(a) * 0.35, -cos(a) * 0.35, i); } }
/* 场地外面：高出一截的一圈，上面有树、房子、柱子。一行一行搭；朝镜头那边（下面）的东西矮一点，免得挡住人 */
function outside(M, C, Y, ground, wall, deco) {
  const { W, H } = M, K = EDGE, y = 40, S = TILE, inn = Y >= 0 && Y < H, q = { line: 0.8 }, rim = (x0, z0, x1, z1) => brick(wall, x0, z0, x1, z1, y - 8, y + 5, 3, C.top, C.wall, q), edge = tone(C.wall, 0.92), low = tone(C.wall2, 0.8);
  const side = (x0, z0, x1, z1) => { const s = ground.n, l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l; for (const [x, z, h, k] of [[x0, z0, 0, low], [x1, z1, 0, low], [x0, z0, y, edge], [x1, z1, y, edge]]) ground.vert(x, h, z, nx, 0, nz, rgb(k), FLAT); ground.I.push(s, s + 1, s + 2, s + 1, s + 3, s + 2); };
  if (Y === -1) { side(0, 0, M.w, 0); rim(-16, -16, M.w + 16, 0); } if (Y === H) { side(M.w, M.h, 0, M.h); rim(-16, M.h, M.w + 16, M.h + 16); } if (inn) { side(0, Y * S + S, 0, Y * S); side(M.w, Y * S, M.w, Y * S + S); rim(-16, Y * S, 0, Y * S + S); rim(M.w, Y * S, M.w + 16, Y * S + S); }
  for (let X = -K; X < W + K; X++) {
    if (inn && X >= 0 && X < W) { X = W - 1; continue; } quad(ground, X * S, Y * S, (X + 1) * S, (Y + 1) * S, y, (X + Y) % 2 ? C.out : C.out2);
    const dx = X < 0 ? -X : X >= W ? X - W + 1 : 0, dy = Y < 0 ? -Y : Y >= H ? Y - H + 1 : 0, d = Math.max(dx, dy), near = Y >= H; if (Y === -1 && X % 9 === 3) { lampPost(deco, C, X * S, Y * S + 22, y); continue; } if (d < 2 || (X & 1) || (Y & 1)) continue; const r = rnd(X, Y, 11), v = rnd(X, Y, 12), x = X * S + 30 + (v - 0.5) * 40, z = Y * S + 30 + (r - 0.5) * 30; if (r < 0.2 || (near && d < 3)) continue;
    if (M.theme === "town" && r > 0.8 && !near) { house(deco, C, x, z, 46 + v * 16, 34, 58 + v * 22, y, ["#d8574a", "#4a86d8", "#e08a3a", "#7a6ad0"][Math.floor(v * 4)]); continue; }
    if (M.theme === "ruin" && r > 0.62) { if (v > 0.4) column(deco, C, x, z, y, near ? 40 : 60 + v * 60); else for (const [a, b, h, e] of [[0, 0, 64, 0], [16, 8, 40, 1], [-15, 6, 34, 2]]) deco.lathe([[9, -2], [13, h * 0.2], [11, h * 0.7], [0, h]], (u, k) => tone(C.rock, 0.8 + 0.5 * k), { m: Aff.mul(Aff.make(x + a, y, z + b, 0.05 * e, 0, -a * 0.014), Aff.make(0, 0, 0, 0, r * 6 + e)), seg: 6, facet: true, gloss: 0.7, emit: 0.22 }); continue; }
    if (r < 0.36) { deco.on(0, Aff.make(0, y, 0)); bushAt(deco, C, x, z, X, Y, 1.05); deco.on(0); continue; } const k = (near ? 0.72 : 0.92) + v * 0.3; if (M.theme === "ford" && v > 0.4) pine(deco, C, x, z, k, r * 6, y); else tree(deco, C, x, z, k, r * 6, y);
  }
}

/* ================= 场上单独的东西 ================= */
let kit = null;
/* 木箱、灯火、药、星、源晶、球、球门、长明灯：都只搭一次 */
export function props() {
  if (kit) return kit; const P = {}, make = (k, f) => { const m = new Mesh(); f(m); P[k] = m.pack(); };
  make("crate", (m) => { brick(m, -23, -23, 23, 23, 0, 44, 2, "#e0a45c", "#c98645"); for (const [x, z] of [[-21, -21], [21, -21], [-21, 21], [21, 21]]) brick(m, x - 4.5, z - 4.5, x + 4.5, z + 4.5, 0, 46.5, 1.6, "#8f5a34", "#7c4c2c"); for (const y of [4, 40]) { brick(m, -24, 20, 24, 25, y - 4, y + 4, 1.4, "#a06a3c", "#8f5a34"); brick(m, -24, -25, 24, -20, y - 4, y + 4, 1.4, "#a06a3c", "#8f5a34"); brick(m, -25, -24, -20, 24, y - 4, y + 4, 1.4, "#a06a3c", "#8f5a34"); brick(m, 20, -24, 25, 24, y - 4, y + 4, 1.4, "#a06a3c", "#8f5a34"); } m.lathe([[0, 44.5], [11, 44.6], [11, 46], [0, 46.4]], "#ffd75a", { seg: 14, emit: 0.4 }); const f = [[-5, -5], [5, -5], [7, 1], [2, 9], [0, 14], [-3, 7], [-7, 2]]; m.slab(f, 2, "#ff9a3c", { m: Aff.make(0, 47, 0, -Math.PI / 2), emit: 0.6, line: 0 }); m.slab(f.map(([x, y]) => [x * 1.4, y * 1.2 - 2]), 2, "#ffcf5a", { m: Aff.make(0, 22, 23.6), emit: 0.6, line: 0.4 }); });
  make("light", (m) => { m.lathe([[3, 0], [9, 1.4], [9, 4], [3, 5]], "#ffcf5a", { seg: 10, gloss: 0.8 }); m.lathe([[7, 5], [8.6, 9], [8.2, 19], [6, 23]], "#fff0b0", { seg: 10, emit: 0.9, line: 0.8 }); m.lathe([[2, 21.6], [9.4, 22.6], [8, 26], [2.4, 29], [0, 29.4]], "#ffcf5a", { seg: 10, gloss: 0.8 }); m.horn([[-4, 28, 0], [-3, 34, 0], [3, 34, 0], [4, 28, 0]], [1, 1.2, 1.2, 1], "#e8a93a", { seg: 5, up: [0, 0, 1] }); m.lathe([[0, 6], [3.6, 9], [2.6, 14], [0, 19]], "#ff8a2a", { seg: 7, emit: 1, line: 0 }); });
  make("med", (m) => { m.ball(0, 11, 0, 9.5, 10, 9.5, "#ff5a6e", { seg: 12, ring: 8, gloss: 0.8, emit: 0.15 }); m.lathe([[4, 19], [4.4, 24], [5.6, 24.6], [5.6, 26.6], [0, 27]], "#f6e6c8", { seg: 9 }); m.box(0, 11, 8.8, 5.4, 1.8, 1.4, "#ffffff", { emit: 0.8, line: 0 }); m.box(0, 11, 8.8, 1.8, 5.4, 1.4, "#ffffff", { emit: 0.8, line: 0 }); });
  make("star", (m) => { const P5 = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 6.4 : 14; return [cos(a) * r, sin(a) * r + 14]; }); m.slab(P5, 7, "#6fc4ff", { bevel: 2.4, emit: 0.35, gloss: 0.8 }); });
  make("gem", (m) => { m.lathe([[0, 2], [11, 14], [12.4, 18], [7.4, 25], [0, 25.4]], (u, v) => (v > 0.7 ? "#f0c8ff" : v > 0.4 ? "#c070ff" : "#9040ee"), { seg: 6, facet: true, gloss: 1, emit: 0.3 }); });
  make("ball", (m) => { m.ball(0, 0, 0, 15, 15, 15, "#fff6dc", { seg: 18, ring: 12, emit: 0.2, gloss: 0.5 }); for (const [x, y, z] of [[0, 1, 0], [0, -1, 0], [0.89, 0.45, 0], [-0.89, 0.45, 0.02], [0.28, 0.45, 0.85], [-0.72, 0.45, 0.53], [-0.72, 0.45, -0.53], [0.28, 0.45, -0.85], [0.72, -0.45, 0.53], [-0.28, -0.45, 0.85], [-0.89, -0.45, 0], [-0.28, -0.45, -0.85], [0.72, -0.45, -0.53]]) m.ball(x * 12.4, y * 12.4, z * 12.4, 5, 5, 5, "#ff9a3c", { seg: 7, ring: 5, line: 0, emit: 0.5 }); });
  for (const [k, c, d] of [["safe0", "#4aa0ff", "#2a62c8"], ["safe1", "#ff6a52", "#c23a34"]]) make(k, (m) => { m.lathe([[34, 0], [34, 8], [27, 12], [25, 18]], d, { seg: 8, facet: true }); m.lathe([[24, 18], [27, 24], [27, 56], [22, 64]], "#fff2c0", { seg: 8, facet: true, emit: 0.6 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8 - TAU / 16; m.tube([sin(a) * 27.4, 17, cos(a) * 27.4], [sin(a) * 26.6, 62, cos(a) * 26.6], 2.6, 2.6, c, { seg: 6 }); } m.lathe([[20, 62], [33, 64], [28, 72], [10, 84], [4, 88], [0, 88]], c, { seg: 8, facet: true, gloss: 0.6 }); m.ball(0, 91, 0, 5, 5, 5, "#ffd75a", { seg: 9, ring: 7, gloss: 1 }); m.lathe([[0, 22], [10, 30], [7, 44], [0, 58]], c, { seg: 9, emit: 1, line: 0 }); });
  for (const [k, c] of [["goal0", "#4aa0ff"], ["goal1", "#ff6a52"]]) make(k, (m) => { const w = TILE * 2.5; for (const s of [-1, 1]) { m.lathe([[8, 0], [8, 6], [5, 8], [5, 58], [8, 61], [0, 66]], c, { m: Aff.make(s * w, 0, 0), seg: 10, gloss: 0.4 }); m.tube([s * w, 54, 0], [s * w, 4, -34], 2.4, 2.4, "#ffffff", { seg: 6 }); } m.tube([-w, 55, 0], [w, 55, 0], 4, 4, "#ffffff", { seg: 8 }); m.tube([-w, 5, -34], [w, 5, -34], 2, 2, "#ffffff", { seg: 6 }); for (let i = 1; i < 10; i++) { const x = -w + i * w / 5; m.tube([x, 55, 0], [x, 5, -34], 0.7, 0.7, "#ffffff", { seg: 4, line: 0 }); } for (let i = 1; i < 6; i++) { const k2 = i / 6; m.tube([-w, 55 - 50 * k2, -34 * k2], [w, 55 - 50 * k2, -34 * k2], 0.7, 0.7, "#ffffff", { seg: 4, line: 0 }); } });
  make("mound", (m) => { m.lathe([[22, 0], [19, 6], [11, 11], [0, 13]], "#a8764a", { seg: 11, wave: (t) => 2.4 * sin(t * 5) }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; stone(m, "#8a5f3c", cos(a) * 19, sin(a) * 19, 5, 9, i); } });
  make("wisp", (m) => { m.ball(0, 17, 0, 9.4, 9, 9, "#bff0c8", { seg: 12, ring: 8, emit: 0.35 }); m.lathe([[0, -3], [5, 1], [8, 7], [8.6, 14]], "#9fe0b0", { seg: 10, emit: 0.3, wave: (t, v) => sin(t * 5) * 1.4 * (1 - v) }); for (const s of [-1, 1]) m.ball(s * 3.4, 18, 8.3, 1.4, 2.2, 0.7, "#244a34", { line: 0, seg: 6, ring: 4 }); crownRing(m, 25, 5.4, "#ffd24a"); m.tube([-10, 12, 3], [-13, 14, 12], 1.4, 1.2, "#9a6a2c", { seg: 5 }); m.slab([[-1.7, 0], [1.7, 0], [2, 17], [0, 22], [-2, 17]], 1.5, "#fff3cc", { m: Aff.make(-13, 14, 12, 1.1, 0, 0), gloss: 0.7 }); });
  for (const [k, c] of [["pad0", "#4aa0ff"], ["pad1", "#ff6a52"]]) make(k, (m) => { m.lathe([[34, 0], [34, 2.4], [30, 3.4], [0, 3.4]], c, { seg: 20, line: 0.6 }); });
  return (kit = P);
}
function crownRing(m, y, r, c) { m.lathe([[r - 0.8, y], [r, y + 0.4], [r, y + 2]], c, { seg: 10, gloss: 0.8 }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; m.slab([[-2.4, 0], [2.4, 0], [0, 5]], 1, c, { m: Aff.make(sin(a) * r, y + 1.4, cos(a) * r, 0, a), gloss: 0.8, line: 0.6 }); } }

/* 小地图：一格 k 个像素 */
export function miniMap(M, k = 4) {
  const c = document.createElement("canvas"); c.width = M.W * k; c.height = M.H * k; const g = c.getContext("2d"), [a, b, d, w] = THEMES[M.theme].mini; g.fillStyle = a; g.fillRect(0, 0, c.width, c.height);
  for (let Y = 0; Y < M.H; Y++) for (let X = 0; X < M.W; X++) { const t = M.T[Y][X], q = t === "#" ? b : "bx".includes(t) ? tone(b, 1.2) : t === "g" ? d : t === "w" ? w : t === "c" ? "#ffcf4a" : t === "G" ? (Y ? "#3f8cff" : "#ff5a4a") : t === "S" ? (Y > M.H / 2 ? "#3f8cff" : "#ff5a4a") : t === "M" ? "#a24aff" : t === "l" ? "#fff0a0" : null; if (!q) continue; g.fillStyle = Array.isArray(q) ? `rgb(${q.map(Math.round)})` : q; g.fillRect(X * k, Y * k, k, k); } return c;
}
