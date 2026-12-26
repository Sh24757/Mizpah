// 不死长夜·随机地宫：每一夜按房间随机拼一张图（不是固定的六关）
// 做法：先把地底分成 3 行 × 若干列的格子，随机放大小不一的房间（小间 1×1、长厅 2×1 / 3×1、竖井 1×2、大厅 2×2 / 3×2），
// 再把相邻的房间随机连成一棵树（保证每间都走得到），多连几条形成环路；横着相邻开门，上下相邻在地板上开洞、下面放梯子。
// 然后定房间的用途：离入口最远的放传送门，绕得最远的岔路放钥匙，一间只连一扇门的小间做成暗室（易碎墙 + 宝箱），
// 其他房间按大小随机放木箱、水晶、尖刺、台阶、补给、火把、祭坛。画和机关都用 castle-maps.js 那一套。
import { mk } from "./castle-maps.js?v=1798245987";

const rnd = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

export function randomCastle(d, seed, night = 1) {
  const r = rnd((seed >>> 0) || 7);
  const N = 3; // 地底 3 行
  const xs = [0];
  while (xs[xs.length - 1] < 5400) xs.push(xs[xs.length - 1] + Math.round(330 + r() * 210));
  const C = xs.length - 1, Wt = xs[C];
  const b = mk(N, d, Wt), { ST, P } = b;
  const fl = (row) => (N - 1 - row) * d; // 第 row 行（0 = 最上面那行）的地板高度
  const R = Math.round;

  // ---- 1. 放房间 ----
  const grid = Array.from({ length: N }, () => Array(C).fill(-1));
  const rooms = [];
  const SHAPES = [[1, 1, 30], [2, 1, 22], [3, 1, 8], [1, 2, 14], [2, 2, 14], [3, 2, 5], [1, 3, 3]];
  const free = (c, row, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (c + i >= C || row + j >= N || grid[row + j][c + i] >= 0) return false; return true; };
  for (let c = 0; c < C; c++) for (let row = 0; row < N; row++) {
    if (grid[row][c] >= 0) continue;
    const ok = SHAPES.filter(([w, h]) => free(c, row, w, h));
    let t = r() * ok.reduce((a, s) => a + s[2], 0), sh = ok[0];
    for (const s of ok) { t -= s[2]; if (t <= 0) { sh = s; break; } }
    const [w, h] = sh, id = rooms.length;
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) grid[row + j][c + i] = id;
    rooms.push({ id, c0: c, c1: c + w - 1, r0: row, r1: row + h - 1, x0: xs[c], x1: xs[c + w], base: fl(row + h - 1), hh: h * d, cw: w, rh: h, deg: 0 });
  }
  const SURF = rooms.length;

  // ---- 2. 连起来 ----
  const cand = new Map();
  const add = (a, b2, type, o) => { if (a === b2) return; const k = Math.min(a, b2) + "-" + Math.max(a, b2); if (!cand.has(k)) cand.set(k, { a: Math.min(a, b2), b: Math.max(a, b2), type, opts: [] }); cand.get(k).opts.push(o); };
  for (let row = 0; row < N; row++) for (let c = 0; c < C - 1; c++) add(grid[row][c], grid[row][c + 1], "h", { row, c: c + 1 });
  for (let row = 0; row < N - 1; row++) for (let c = 0; c < C; c++) add(grid[row][c], grid[row + 1][c], "v", { up: grid[row][c], low: grid[row + 1][c], c });
  const all = [...cand.values()];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const par = Array.from({ length: SURF + 1 }, (_, i) => i);
  const find = (x) => (par[x] === x ? x : (par[x] = find(par[x])));
  const edges = [];
  const use = (e) => { edges.push(e); rooms[e.a] && rooms[e.a].deg++; rooms[e.b] && rooms[e.b].deg++; };
  for (const e of all) { const A = find(e.a), B = find(e.b); if (A !== B) { par[A] = B; use(e); } }
  for (const e of all) if (!edges.includes(e) && r() < 0.18) use(e); // 多连几条，形成环路
  // 从街面下去的口：开局附近一定有一个，再随机加一两个
  const tops = [...new Set(grid[0])];
  const entry = grid[0][0];
  const surfE = [{ a: entry, b: SURF, type: "s", opts: [{ c: rooms[entry].c0 }] }];
  for (const id of tops) if (id !== entry && rooms[id].x0 > 1600 && r() < 0.22 && surfE.length < 3) surfE.push({ a: id, b: SURF, type: "s", opts: [{ c: rooms[id].c0 + Math.floor(r() * rooms[id].cw) }] });
  surfE.forEach((e) => { rooms[e.a].deg++; edges.push(e); });

  // ---- 3. 房间的用途 ----
  const adj = (id, skip) => edges.filter((e) => e !== skip && (e.a === id || e.b === id)).map((e) => (e.a === id ? e.b : e.a));
  // 暗室：只连一扇横门的小间（不是入口那间）
  const secret = new Set();
  for (const e of edges) {
    if (e.type !== "h" || secret.size >= 2) continue;
    const leaf = [e.a, e.b].find((id) => rooms[id].deg === 1 && rooms[id].cw === 1 && rooms[id].rh === 1 && id !== entry);
    if (leaf != null && r() < 0.8) { e.secret = true; secret.add(leaf); }
  }
  const bfs = (start) => { const dist = Array(SURF + 1).fill(1e9); dist[start] = 0; const q = [start];
    while (q.length) { const x = q.shift(); for (const y of adj(x)) if (dist[y] > dist[x] + 1) { dist[y] = dist[x] + 1; q.push(y); } } return dist; };
  const dS = bfs(SURF);
  const pickMax = (score, skip) => rooms.filter((q) => !skip.has(q.id)).sort((a, b2) => score(b2) - score(a) || r() - 0.5)[0];
  const exit = pickMax((q) => dS[q.id] * 10 + q.x0 / 1000, new Set([...secret, entry]));
  const dE = bfs(exit.id);
  const key = pickMax((q) => dS[q.id] + dE[q.id] * 1.2, new Set([...secret, exit.id, entry]));
  const altars = rooms.filter((q) => !secret.has(q.id) && q !== exit && q !== key && q.cw >= 2).sort(() => r() - 0.5).slice(0, 1 + (r() < 0.35 ? 1 : 0));

  // ---- 4. 搭出来 ----
  const holes = new Map(); // 房间 id -> 地板上开的洞 [x0,x1]
  const keep = new Map(); // 房间 id -> 不能放东西的 x 段（门口、梯子）
  const busy = (id, a, z) => { if (!keep.has(id)) keep.set(id, []); keep.get(id).push([a, z]); };
  const props = [];
  // 街面
  const sHoles = [];
  for (const e of surfE) { const q = rooms[e.a], c = e.opts[0].c, hx = R((xs[c] + xs[c + 1]) / 2); sHoles.push([hx - 46, hx + 46]); b.ladder(hx - 22, q.base, ST); busy(q.id, hx - 60, hx + 60); }
  sHoles.sort((a, z) => a[0] - z[0]);
  { let x = 0; for (const [a, z] of sHoles) { if (a > x) b.street(x, a - x); x = z; } if (x < Wt) b.street(x, Wt - x); }
  // 房间、地板
  for (const q of rooms) b.room(q.x0, q.x1 - q.x0, q.base, q.hh);
  for (const e of edges) {
    if (e.type === "v") { const o = e.opts[Math.floor(r() * e.opts.length)], up = rooms[o.up], low = rooms[o.low], hx = R((xs[o.c] + xs[o.c + 1]) / 2);
      if (!holes.has(up.id)) holes.set(up.id, []); holes.get(up.id).push([hx - 46, hx + 46]);
      b.ladder(hx - 22, low.base, up.base); busy(low.id, hx - 60, hx + 60); busy(up.id, hx - 70, hx + 70); }
  }
  for (const q of rooms) if (q.base > 0) {
    const hs = (holes.get(q.id) || []).sort((a, z) => a[0] - z[0]); let x = q.x0;
    for (const [a, z] of hs) { if (a > x) P(x, a - x, q.base, "layer"); x = z; }
    if (x < q.x1) P(x, q.x1 - x, q.base, "layer");
  }
  // 竖着的墙：相邻两间之间，除了开门的那一格都砌墙
  const doors = new Map();
  for (const e of edges) if (e.type === "h") { const o = e.opts.reduce((m, o2) => (o2.row > m.row ? o2 : m)); doors.set(o.row + ":" + o.c, e); }
  for (let row = 0; row < N; row++) for (let c = 1; c < C; c++) {
    const A = grid[row][c - 1], B = grid[row][c]; if (A === B) continue;
    const x = xs[c], e = doors.get(row + ":" + c);
    if (e && !e.secret) { /* 门：门在高的那间的上半截时，里面搭一块平台加梯子下去 */
      for (const [id, side] of [[A, -1], [B, 1]]) { const q = rooms[id]; busy(id, x - 70, x + 70);
        if (q.base < fl(row)) { const lx = side > 0 ? x : x - 130; P(lx, 130, fl(row), "floor"); b.ladder(side > 0 ? x + 132 : x - 176, q.base, fl(row)); busy(id, Math.min(lx, lx + side * 180) - 20, Math.max(lx + 130, lx + 130 + side * 180) + 20); } }
      continue;
    }
    const wall = P(x - 14, 28, fl(row) + d, "wall", { base: fl(row) });
    if (e && e.secret) { wall.brk = 3; props.push({ kind: "bwall", x, h: fl(row), wall, hp: 3, max: 3 }); }
  }

  // ---- 5. 往房间里放东西 ----
  const spot = (q, pad = 50) => { for (let i = 0; i < 12; i++) { const x = q.x0 + pad + r() * Math.max(1, q.x1 - q.x0 - pad * 2);
    if (!(keep.get(q.id) || []).some(([a, z]) => x > a && x < z) && !props.some((p) => p.h === q.base && Math.abs(p.x - x) < 60)) return R(x); } return null; };
  const depth = (q) => (N - 1 - q.r1); // 0 = 最底下
  for (const q of rooms) {
    const w = q.x1 - q.x0;
    if (secret.has(q.id)) { props.push({ kind: "chest", x: R((q.x0 + q.x1) / 2), h: q.base }); b.S("torch", { x: R(q.x0 + 40), base: q.base }); continue; }
    if (q === exit) { b.S("pillars", { xs: [q.x0 + 30, q.x1 - 58], base: q.base, h: Math.min(q.hh, d) }); continue; }
    if (q === key) { const x = spot(q) ?? R((q.x0 + q.x1) / 2); props.push({ kind: "key", x, h: q.base }); }
    if (altars.includes(q)) { const x = spot(q, 90); if (x != null) props.push({ kind: "altar", x, h: q.base }); }
    // 高的房间：一级级的台阶往上
    if (q.rh >= 2) { const n = q.rh === 3 ? 4 : 2; let x = q.x0 + 60 + r() * (w - 260), dir = 1;
      for (let i = 1; i <= n; i++) { const h = q.base + R(d * 0.42 * i); if (h >= q.base + q.hh - 40) break; b.stair(R(x), 96, h, q.base); x += dir * (110 + r() * 60); if (x > q.x1 - 160 || x < q.x0 + 40) { dir = -dir; x += dir * 260; } } }
    // 木箱
    for (let i = 0, n = Math.floor(r() * (1 + w / 260)); i < n; i++) { const x = spot(q); if (x != null) props.push({ kind: "crate", x, h: q.base, hp: 2, max: 2 }); }
    // 水晶：越深越多
    if (r() < 0.2 + 0.18 * (2 - depth(q))) { const x = spot(q); if (x != null) props.push({ kind: "crystal", x, h: q.base, hp: 3, max: 3 }); }
    // 尖刺：宽一点的房间中间
    if (w > 500 && r() < 0.45) { const x = spot(q, 160); if (x != null) { b.spikes(x - 48, 96, q.base, r() < 0.5 ? 2.6 : 0); busy(q.id, x - 70, x + 70); } }
    if (r() < 0.1) { const x = spot(q); if (x != null) props.push({ kind: "chest", x, h: q.base, small: true }); }
    // 补给台
    if (r() < 0.22) { const x = spot(q); if (x != null) b.pad(x, q.base, r() < 0.5 ? "heal" : "energy"); }
    // 装饰
    if (r() < 0.6) b.S("torch", { x: R(q.x0 + 30 + r() * (w - 60)), base: q.base });
    if (depth(q) === 0 && r() < 0.25) b.water(q.x0 + 20, w - 40, 0, 14);
    if (q.cw >= 2 && r() < 0.4) b.S("pillars", { xs: [q.x0 + 40, q.x1 - 68], base: q.base, h: Math.min(q.hh, d) });
  }
  // 街面上也放几个箱子
  for (let i = 0; i < 6; i++) { const x = R(300 + r() * (Wt - 600)); if (!sHoles.some(([a, z]) => x > a - 30 && x < z + 30)) props.push({ kind: "crate", x, h: ST, hp: 2, max: 2 }); }

  const portal = { x: R((exit.x0 + exit.x1) / 2), h: exit.base };
  const roomList = rooms.map((q) => ({ x0: q.x0, x1: q.x1, base: q.base, hh: q.hh, secret: secret.has(q.id), entry: q.id === entry, exit: q === exit }));
  return b.done({ startX: 60, portals: [portal], portal, props, needKey: true, random: true, roomCount: rooms.length, rooms: roomList });
}
