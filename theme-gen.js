// 不死长夜·主题地图（第一个主题：新分城）
// 照死亡细胞的六步拼图：
//  1. 定锚点：开局在最左边街上；出口（传送门）和钥匙后面按路线定。
//  2. 做模块：手工设计好的一段段地形（民居、塔楼、屋顶断桥、水井、集市、城墙走道；地下的酒窖、下水道、墓室、竖井、休息间、暗室……），每块带参数随机变化。
//  3. 搭骨架：地上的街是主干，地下的房间连成一棵树再加几条环路；出口放在最远的地方，钥匙放在最绕的岔路。
//  4. 拼与验：拼完按角色能跳多高、能跳多远检查一遍，钥匙或传送门够不着就换一张重拼。
//  5. 填怪和奖励：每块按用途放怪、箱子、补给；岔路尽头放宝箱。
//  6. 控节奏：地下留一间休息间（不放怪、有回血），出口那间放一只精英。
// 主题规则（新分城）：街面和地下的石头地板是实心的（跳不上去、按下也下不去，只能走水井、断桥、地窖口、梯子），
// 房子里的木地板、屋顶走道可以穿（从下面跳上去、按下跳下来）。
import { mk } from "./castle-maps.js?v=1798228571";

const rnd = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const JUMP = 150, GAP = 130; // 检查用：一次（含二段跳）稳稳能跳上去的高度、能跨过去的宽度

export function cityTheme(d, seed, night = 1) {
  let m = null;
  for (let t = 0; t < 14; t++) { m = build(d, (seed + t * 7919) >>> 0, night); if (m.ok) return m; }
  return m; // 实在拼不出合格的（几乎不会）：用最后一张
}

function build(d, seed, night) {
  const r = rnd(seed || 11), R = Math.round, N = 2, ST = N * d;
  const pickW = (a, z) => R(a + r() * (z - a));
  // ---------- 1+2. 地面上的模块顺序 ----------
  const bag = ["house", "house", "house", "well", "well", "rooftops", "market", "tower", "rampart", "street", "street", "house"];
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  { const ti = bag.indexOf("tower"); const want = Math.floor(bag.length * (0.6 + r() * 0.35)); [bag[ti], bag[want]] = [bag[want], bag[ti]]; } // 塔在后半段
  const WIDTH = { house: [340, 420], well: [260, 300], rooftops: [640, 700], market: [440, 520], tower: [260, 260], rampart: [300, 380], street: [240, 360] };
  const mods = [{ type: "start", x: 0, w: 380 }];
  let x = 380;
  for (const type of bag) { const w = pickW(...WIDTH[type]); mods.push({ type, x, w }); x += w; }
  mods.push({ type: "street", x, w: 300 }); x += 300;
  const Wt = x;
  const b = mk(N, d, Wt), { P } = b;
  const props = [], sHoles = [], entries = []; // 街面上的洞；从地上下去的口（x）
  const zones = []; // 给出怪、小地图用的「房间」
  const crate = (x2, h) => props.push({ kind: "crate", x: R(x2), h, hp: 2, max: 2 });
  const keySpots = []; // 地上能放钥匙的地方（房子顶层）
  let towerTop = null;

  for (const m of mods) {
    const { x: X, w } = m;
    zones.push({ x0: X, x1: X + w, base: ST, hh: 460, entry: m.type === "start", surface: true });
    if (m.type === "start") { b.S("stall", { x: X + 200, w: 130, base: ST }); b.S("torch", { x: X + 120, base: ST }); }
    else if (m.type === "street") { if (r() < 0.6) crate(X + 60 + r() * (w - 120), ST); if (r() < 0.5) b.S("torch", { x: R(X + w / 2), base: ST }); }
    else if (m.type === "market") {
      for (let i = 0, n = 2 + (r() < 0.5 ? 1 : 0); i < n; i++) { const sx = X + 30 + i * ((w - 60) / n); b.S("stall", { x: R(sx), w: 110, base: ST }); if (r() < 0.5) crate(sx + 55, ST); }
      if (r() < 0.6) props.push({ kind: "altar", x: R(X + w / 2), h: ST });
    } else if (m.type === "house") { /* 民居：两三层木地板（能穿），左右墙只挡上面几层，一楼是门；一半有地窖口通到地下 */
      const fl = r() < 0.5 ? 3 : 2, hh = fl * 100;
      b.S("house", { x: X + 20, w: w - 40, base: ST, h: hh });
      b.wall(X + 6, ST + 92, hh - 92, 18); b.wall(X + w - 24, ST + 92, hh - 92, 18);
      for (let i = 1; i < fl; i++) P(X + 24, w - 48, ST + i * 100, "floor");
      for (let i = 0; i < fl - 1; i++) b.ladder(i % 2 ? X + w - 80 : X + 36, ST + i * 100, ST + (i + 1) * 100);
      keySpots.push({ x: R(X + w / 2 + (fl % 2 ? -40 : 40)), h: ST + (fl - 1) * 100 });
      if (r() < 0.5) crate(X + w / 2, ST + (fl - 1) * 100);
      if (r() < 0.5) { const hx = R(X + w / 2 + 50); sHoles.push([hx - 46, hx + 46]); entries.push(hx); } // 地窖口
      else if (r() < 0.5) crate(X + w / 2, ST);
    } else if (m.type === "well") { /* 水井：街上一个洞，梯子通到地下 */
      const hx = R(X + w / 2); sHoles.push([hx - 46, hx + 46]); entries.push(hx);
      b.S("poles", { x: hx - 60, base: ST }); b.S("torch", { x: hx + 80, base: ST });
    } else if (m.type === "rooftops") { /* 两栋楼顶中间一座吊桥；桥下的街面塌了个大坑，坑上几块会塌的木板，掉下去就进地下 */
      const bw = 190, top = 220;
      b.S("castle", { x: X, w: bw, base: ST, h: top }); b.S("castle", { x: X + w - bw, w: bw, base: ST, h: top });
      P(X, bw, ST + top, "walk"); P(X + w - bw, bw, ST + top, "walk");
      b.ladder(X + 20, ST, ST + top); b.ladder(X + w - 64, ST, ST + top);
      P(X + bw, w - bw * 2, ST + top, "walk"); b.S("bridge", { x: X + bw, w: w - bw * 2, base: ST, h: top, chains: 1 });
      const px0 = X + bw + 30, px1 = X + w - bw - 30; sHoles.push([px0, px1]); entries.push(R((px0 + px1) / 2));
      for (let cx = px0; cx < px1 - 10; cx += 70) b.crumble(cx, 64, ST);
      if (r() < 0.6) crate(X + bw / 2, ST + top);
      keySpots.push({ x: R(X + w / 2), h: ST + top });
    } else if (m.type === "tower") { /* 塔：一层层往上，顶上可能是出口 */
      towerTop = { x: R(X + w / 2), h: ST + 420, pl: b.tower(X, w, [70, 140, 210, 280, 350], 420) };
      zones[zones.length - 1].hh = 520;
    } else if (m.type === "rampart") { /* 城墙走道：台阶上去，上面放箱子 */
      P(X + 40, w - 80, ST + 80, "walk"); b.S("rampart", { x: X + 40, w: w - 80, base: ST, h: 80 });
      b.step(X, 46, ST + 40, ST); crate(X + w / 2, ST + 80); if (r() < 0.4) b.pad(R(X + w - 80), ST + 80, "energy");
    }
  }
  // 街面：实心，按洞切开
  sHoles.sort((a, z) => a[0] - z[0]);
  { let sx = 0; for (const [a, z] of sHoles) { if (a > sx) b.street(sx, a - sx).solid = 1; sx = Math.max(sx, z); } if (sx < Wt) b.street(sx, Wt - sx).solid = 1; }

  // ---------- 3. 地下：房间格子 ----------
  const xs = [0]; while (xs[xs.length - 1] < Wt - 200) xs.push(Math.min(Wt, xs[xs.length - 1] + pickW(320, 520)));
  if (xs[xs.length - 1] < Wt) xs[xs.length - 1] = Wt;
  const C = xs.length - 1, grid = [Array(C).fill(-1), Array(C).fill(-1)], rooms = [];
  const SH = [[1, 1, 30], [2, 1, 24], [3, 1, 8], [1, 2, 16], [2, 2, 12]];
  const free = (c, row, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (c + i >= C || row + j >= N || grid[row + j][c + i] >= 0) return false; return true; };
  for (let c = 0; c < C; c++) for (let row = 0; row < N; row++) {
    if (grid[row][c] >= 0) continue;
    const ok = SH.filter(([w, h]) => free(c, row, w, h)); let t = r() * ok.reduce((a, s) => a + s[2], 0), sh = ok[0];
    for (const s of ok) { t -= s[2]; if (t <= 0) { sh = s; break; } }
    const [w, h] = sh, id = rooms.length;
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) grid[row + j][c + i] = id;
    rooms.push({ id, c0: c, r0: row, r1: row + h - 1, cw: w, rh: h, x0: xs[c], x1: xs[c + w], base: (N - 1 - (row + h - 1)) * d, hh: h * d, deg: 0 });
  }
  const colOf = (wx) => { for (let c = 0; c < C; c++) if (wx < xs[c + 1]) return c; return C - 1; };
  const SURF = rooms.length;
  const cand = new Map(), add = (a, z, type, o) => { if (a === z) return; const k = Math.min(a, z) + "-" + Math.max(a, z); if (!cand.has(k)) cand.set(k, { a: Math.min(a, z), b: Math.max(a, z), type, opts: [] }); cand.get(k).opts.push(o); };
  for (let row = 0; row < N; row++) for (let c = 0; c < C - 1; c++) add(grid[row][c], grid[row][c + 1], "h", { row, c: c + 1 });
  for (let c = 0; c < C; c++) add(grid[0][c], grid[1][c], "v", { up: grid[0][c], low: grid[1][c], c });
  const par = Array.from({ length: SURF + 1 }, (_, i) => i), find = (v) => (par[v] === v ? v : (par[v] = find(par[v])));
  const edges = [], use = (e) => { edges.push(e); if (rooms[e.a]) rooms[e.a].deg++; if (rooms[e.b]) rooms[e.b].deg++; };
  for (const ex of entries) { const id = grid[0][colOf(ex)]; const e = { a: id, b: SURF, type: "s", x: ex }; use(e); par[find(id)] = find(SURF); } // 地上下来的口
  const all = [...cand.values()]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  for (const e of all) { const A = find(e.a), B = find(e.b); if (A !== B) { par[A] = B; use(e); } }
  for (const e of all) if (!edges.includes(e) && r() < 0.15) use(e);

  // ---------- 用途：暗室、出口、钥匙、休息间 ----------
  const adj = (id) => edges.filter((e) => e.a === id || e.b === id).map((e) => (e.a === id ? e.b : e.a));
  const secret = new Set();
  for (const e of edges) { if (e.type !== "h" || secret.size >= 2) continue; const leaf = [e.a, e.b].find((id) => rooms[id] && rooms[id].deg === 1 && rooms[id].cw === 1 && rooms[id].rh === 1); if (leaf != null && r() < 0.8) { e.secret = true; secret.add(leaf); } }
  const bfs = (s) => { const dist = Array(SURF + 1).fill(1e9); dist[s] = 0; const q = [s]; while (q.length) { const v = q.shift(); for (const y of adj(v)) if (dist[y] > dist[v] + 1) { dist[y] = dist[v] + 1; q.push(y); } } return dist; };
  const dS = bfs(SURF), under = rooms.filter((q) => !secret.has(q.id));
  const far = under.slice().sort((a, z) => dS[z.id] * 1000 + z.x0 - (dS[a.id] * 1000 + a.x0))[0];
  const exitTower = towerTop && r() < 0.4;
  const exitRoom = exitTower ? null : far;
  const dE = exitRoom ? bfs(exitRoom.id) : dS;
  let keyAt;
  if (keySpots.length && r() < (exitTower ? 0.15 : 0.3)) { // 钥匙在房子顶楼 / 楼顶：选离出口远的
    const ex = exitTower ? towerTop.x : (exitRoom.x0 + exitRoom.x1) / 2; keyAt = keySpots.slice().sort((a, z) => Math.abs(z.x - ex) - Math.abs(a.x - ex))[0];
  } else { const kr = under.filter((q) => q !== exitRoom).sort((a, z) => dS[z.id] + dE[z.id] * 1.2 - (dS[a.id] + dE[a.id] * 1.2) || r() - 0.5)[0]; keyAt = { room: kr }; }
  const rest = under.filter((q) => q !== exitRoom && q !== keyAt.room && q.x0 > Wt * 0.3 && q.x1 < Wt * 0.8).sort(() => r() - 0.5)[0];

  // ---------- 搭地下 ----------
  const keep = new Map(), busy = (id, a, z) => { if (!keep.has(id)) keep.set(id, []); keep.get(id).push([a, z]); };
  for (const q of rooms) b.room(q.x0, q.x1 - q.x0, q.base, q.hh);
  for (const e of edges) if (e.type === "s") { const q = rooms[e.a]; b.ladder(e.x - 22, q.base, ST); busy(q.id, e.x - 70, e.x + 70); }
  const holes = new Map();
  for (const e of edges) if (e.type === "v") {
    const o = e.opts[Math.floor(r() * e.opts.length)], up = rooms[o.up], low = rooms[o.low], hx = R((xs[o.c] + xs[o.c + 1]) / 2);
    if (!holes.has(up.id)) holes.set(up.id, []); holes.get(up.id).push([hx - 46, hx + 46]);
    b.ladder(hx - 22, low.base, up.base); busy(low.id, hx - 60, hx + 60); busy(up.id, hx - 70, hx + 70);
  }
  for (const q of rooms) if (q.base > 0) { // 地下的石头地板：实心
    const hs = (holes.get(q.id) || []).sort((a, z) => a[0] - z[0]); let sx = q.x0;
    for (const [a, z] of hs) { if (a > sx) P(sx, a - sx, q.base, "layer").solid = 1; sx = z; }
    if (sx < q.x1) P(sx, q.x1 - sx, q.base, "layer").solid = 1;
  }
  const doors = new Map();
  for (const e of edges) if (e.type === "h") { const o = e.opts.reduce((m2, o2) => (o2.row > m2.row ? o2 : m2)); doors.set(o.row + ":" + o.c, e); }
  for (let row = 0; row < N; row++) for (let c = 1; c < C; c++) {
    const A = grid[row][c - 1], B = grid[row][c]; if (A === B) continue;
    const wx = xs[c], e = doors.get(row + ":" + c), fh = (N - 1 - row) * d;
    if (e && !e.secret) { for (const [id, side] of [[A, -1], [B, 1]]) { const q = rooms[id]; busy(id, wx - 70, wx + 70);
      if (q.base < fh) { const lx = side > 0 ? wx : wx - 130; P(lx, 130, fh, "floor"); b.ladder(side > 0 ? wx + 132 : wx - 176, q.base, fh); busy(id, Math.min(lx, lx + side * 180) - 20, Math.max(lx + 130, lx + 130 + side * 180) + 20); } }
      continue; }
    const wall = P(wx - 14, 28, fh + d, "wall", { base: fh });
    if (e && e.secret) { wall.brk = 3; props.push({ kind: "bwall", x: wx, h: fh, wall, hp: 3, max: 3 }); }
  }

  // ---------- 5. 地下房间的模块 ----------
  const spot = (q, pad = 50) => { for (let i = 0; i < 12; i++) { const sx = q.x0 + pad + r() * Math.max(1, q.x1 - q.x0 - pad * 2); if (!(keep.get(q.id) || []).some(([a, z]) => sx > a && sx < z) && !props.some((p) => p.h === q.base && Math.abs(p.x - sx) < 60)) return R(sx); } return null; };
  for (const q of rooms) {
    const w = q.x1 - q.x0, z = { x0: q.x0, x1: q.x1, base: q.base, hh: q.hh };
    zones.push(z);
    if (secret.has(q.id)) { z.secret = true; props.push({ kind: "chest", x: R((q.x0 + q.x1) / 2), h: q.base }); b.S("torch", { x: q.x0 + 40, base: q.base }); continue; }
    if (q === rest) { z.rest = true; b.pad(R((q.x0 + q.x1) / 2), q.base, "heal"); b.S("torch", { x: q.x0 + 50, base: q.base }); b.S("torch", { x: q.x1 - 50, base: q.base }); continue; } // 休息间
    if (q === exitRoom) { z.elite = true; b.S("pillars", { xs: [q.x0 + 30, q.x1 - 58], base: q.base, h: Math.min(q.hh, d) }); continue; }
    if (keyAt.room === q) { const kx = spot(q) ?? R((q.x0 + q.x1) / 2); props.push({ kind: "key", x: kx, h: q.base }); }
    const kind = q.rh >= 2 ? "shaft" : q.r1 === N - 1 && r() < 0.45 ? "sewer" : r() < 0.4 ? "crypt" : "cellar";
    if (kind === "shaft") { let sx = q.x0 + 60 + r() * (w - 260), dir = 1; for (let i = 1; i <= 2; i++) { b.stair(R(sx), 96, q.base + R(d * 0.42 * i), q.base); sx += dir * (120 + r() * 50); if (sx > q.x1 - 160) { dir = -1; sx -= 260; } } }
    if (kind === "sewer") { b.water(q.x0 + 10, w - 20, q.base, 16); if (w > 420) { const px = spot(q, 120); if (px != null) b.swing(px, 90, q.base + R(d * 0.45), 60, 1.2, R(d * 0.4)); } }
    if (kind === "crypt") { if (w > 420) { const sx = spot(q, 150); if (sx != null) { b.spikes(sx - 48, 96, q.base); busy(q.id, sx - 70, sx + 70); } } b.S("pillars", { xs: [q.x0 + 30, q.x1 - 58], base: q.base, h: Math.min(q.hh, d) }); }
    if (kind === "cellar") { for (let i = 0, n = 1 + Math.floor(r() * (w / 220)); i < n; i++) { const sx = spot(q); if (sx != null) crate(sx, q.base); } }
    if (r() < 0.25 + 0.15 * (q.r1 === N - 1 ? 1 : 0)) { const sx = spot(q); if (sx != null) props.push({ kind: "crystal", x: sx, h: q.base, hp: 3, max: 3 }); }
    if (r() < 0.18) { const sx = spot(q); if (sx != null) b.pad(sx, q.base, r() < 0.5 ? "heal" : "energy"); }
    if (r() < 0.5) b.S("torch", { x: R(q.x0 + 30 + r() * (w - 60)), base: q.base });
  }
  if (!keyAt.room) props.push({ kind: "key", x: keyAt.x, h: keyAt.h });
  const portal = exitTower ? { x: towerTop.x, h: towerTop.h } : { x: R((exitRoom.x0 + exitRoom.x1) / 2), h: exitRoom.base };
  if (exitTower) { zones.push({ x0: towerTop.x - 130, x1: towerTop.x + 130, base: ST + 350, hh: 140, elite: true }); }
  const key = props.find((q) => q.kind === "key");
  const out = b.done({ startX: 60, portals: [portal], portal, props, needKey: true, random: true, theme: "新分城", solidCeil: true, rooms: zones });
  out.ok = check(out, Wt, ST, [{ x: key.x, h: key.h }, { x: portal.x, h: portal.h }]);
  return out;
}

/* 4. 拼与验：从开局那块街面出发，按「能跳多高、能跨多远、梯子、能掉下去」走一遍，看钥匙和传送门够不够得着 */
function check(plats, Wt, ST, targets) {
  const nodes = plats.filter((p) => p.kind !== "wall" && p.kind !== "rung" && p.h > -1000).map((p) => ({ x: p.x, w: p.w, h: p.h, solid: !!p.solid }));
  nodes.push({ x: 0, w: Wt, h: 0, solid: true });
  const on = (n, x) => x >= n.x - 6 && x <= n.x + n.w + 6;
  const ladders = plats.structs.filter((s) => s.kind === "ladder");
  const link = (A, B) => {
    if (A === B) return false;
    const gap = Math.max(0, Math.max(A.x, B.x) - Math.min(A.x + A.w, B.x + B.w));
    if (B.h > A.h) { // 往上跳
      if (B.h - A.h > JUMP || gap > GAP) return false;
      if (!B.solid) return true;
      return A.x < B.x - 20 || A.x + A.w > B.x + B.w + 20 || gap > 0; // 实心的只能从旁边跳上去
    }
    if (B.h < A.h) { // 往下
      if (!A.solid && gap === 0) return true;
      const L = A.x - 30, Rr = A.x + A.w + 30; return (on(B, L) || on(B, Rr) || (gap > 0 && gap < GAP + 60));
    }
    return gap < GAP;
  };
  const start = nodes.find((n) => n.h === ST && on(n, 60)) || nodes[nodes.length - 1];
  const seen = new Set([start]), q = [start];
  while (q.length) {
    const A = q.shift();
    const nx = nodes.filter((B) => !seen.has(B) && link(A, B));
    for (const L of ladders) { const lx = L.x + 22; // 梯子：底下那层和顶上那层连通
      const bot = nodes.filter((n) => Math.abs(n.h - L.base) < 2 && on(n, lx)), top = nodes.filter((n) => Math.abs(n.h - L.top) < 2 && n.x - 70 <= lx && n.x + n.w + 70 >= lx);
      if (bot.includes(A)) nx.push(...top.filter((n) => !seen.has(n))); if (top.includes(A)) nx.push(...bot.filter((n) => !seen.has(n))); }
    for (const B of nx) if (!seen.has(B)) { seen.add(B); q.push(B); }
  }
  return targets.every((t) => [...seen].some((n) => Math.abs(n.h - t.h) < 2 && on(n, t.x)));
}

// =====================================================================
// 主题地图·大神殿地宫：层数不固定、不知道哪里能上下；岩石有厚有薄，厚的挡视线，人也穿不过去
// 做法：整块地底先填满岩石（40 像素一格），随机「挖」出大小、高低都不一样的石室，再用横着的隧道和竖井把它们连起来（最短连通 + 几条环路）。
// 石室之间留的岩石有薄有厚（1~5 格）；看不见的地方是黑的，只有和你连着、离得近的空地才看得见（game.js 里按格子算）。
// 竖井往上走要梯子；以后可以加能挖开岩石的道具（岩石都是 rock，现在谁也穿不过去）。
export function cryptTheme(d, seed, night = 1) {
  let m = null;
  for (let t = 0; t < 20; t++) { m = buildCrypt(d, (seed + t * 104729) >>> 0, night); if (m.ok) return m; }
  return m;
}

function buildCrypt(d, seed, night) {
  const r = rnd(seed || 5), R = Math.round, T = 40, N = 10; /* 往下很深：大约十层石室的高度，层数不固定 */
  const cols = 104, Wt = cols * T;
  const b = mk(N, d, Wt), { P } = b, ST = b.ST, rows = Math.floor(ST / T);
  const S = new Uint8Array(cols * rows).fill(1); // 1 = 岩石
  const id = (c, rr) => rr * cols + c, solid = (c, rr) => c < 0 || c >= cols || rr < 0 || rr >= rows || S[id(c, rr)] === 1;
  const dig = (c0, r0, c1, r1) => { for (let rr = Math.max(1, r0); rr <= Math.min(rows - 2, r1); rr++) for (let c = Math.max(1, c0); c <= Math.min(cols - 2, c1); c++) S[id(c, rr)] = 0; };
  const hTop = (rr) => (rows - rr) * T; // 第 rr 行格子的上沿高度（= 站在 rr 行上的人脚下的高度）
  // ---- 挖石室 ----
  const rooms = [];
  const fits = (c, rr, w, hh, m) => rooms.every((q) => c + w + m <= q.c || c >= q.c + q.w + m || rr + hh + m <= q.r || rr >= q.r + q.h + m);
  rooms.push({ c: 2, r: 2 + Math.floor(r() * 3), w: 9, h: 5 }); // 开局那间：左上
  for (let i = 0; i < 1200 && rooms.length < 30; i++) {
    const w = 5 + Math.floor(r() * 13), hh = 4 + Math.floor(r() * (r() < 0.25 ? 7 : 4)), m = 1 + Math.floor(r() * 4); // 留的岩石 1~4 格厚
    const c = 1 + Math.floor(r() * (cols - w - 2)), rr = 1 + Math.floor(r() * (rows - hh - 2));
    if (fits(c, rr, w, hh, m)) rooms.push({ c, r: rr, w, h: hh });
  }
  rooms.forEach((q, i) => { q.id = i; q.fr = q.r + q.h; q.cx = q.c + q.w / 2; dig(q.c, q.r, q.c + q.w - 1, q.r + q.h - 1); });
  // ---- 连起来：最短连通（按距离）+ 几条环路 ----
  const dist = (a, z) => Math.abs(a.cx - z.cx) + Math.abs(a.fr - z.fr) * 3;
  const inT = new Set([0]), links = [];
  while (inT.size < rooms.length) { let best = null; for (const a of inT) for (const z of rooms) if (!inT.has(z.id)) { const dd = dist(rooms[a], z); if (!best || dd < best[0]) best = [dd, a, z.id]; } inT.add(best[2]); links.push([best[1], best[2]]); }
  for (const a of rooms) for (const z of rooms) if (a.id < z.id && dist(a, z) < 30 && r() < 0.12 && !links.some(([p, q]) => (p === a.id && q === z.id) || (p === z.id && q === a.id))) links.push([a.id, z.id]);
  const lad = [], ladTiles = new Set(), deg = rooms.map(() => 0);
  const carve = ([ai, zi], li) => {
    let A = rooms[ai], Z = rooms[zi]; if (A.cx > Z.cx) [A, Z] = [Z, A];
    const ax = Math.floor(A.cx), zx = Math.max(Z.c, Math.min(Z.c + Z.w - 2, Math.floor(Z.c + r() * (Z.w - 1)))), fr = A.fr;
    dig(ax, fr - 3, zx + 1, fr - 1); // 横着的隧道：三格高，地面和 A 一样高
    const top = Math.min(fr, Z.fr), bot = Math.max(fr, Z.fr);
    if (Z.fr < fr) dig(zx, Z.fr, zx + 1, fr - 1); else dig(zx, fr - 3, zx + 1, Z.fr - 1); // 竖井
    if (bot - top >= 3) { const lx = zx * T + (2 * T - 44) / 2; lad.push({ x: R(lx), base: hTop(bot), top: hTop(top) }); for (let rr = top; rr < bot; rr++) { ladTiles.add(id(zx, rr)); ladTiles.add(id(zx + 1, rr)); } }
    deg[ai]++; deg[zi]++;
    return { A, Z, ax, zx, fr };
  };
  const cuts = links.map(carve);
  // ---- 用途 ----
  const adj = (i) => links.filter(([p, q]) => p === i || q === i).map(([p, q]) => (p === i ? q : p));
  const bfs = (s0) => { const dd = rooms.map(() => 1e9); dd[s0] = 0; const q = [s0]; while (q.length) { const v = q.shift(); for (const y of adj(v)) if (dd[y] > dd[v] + 1) { dd[y] = dd[v] + 1; q.push(y); } } return dd; };
  const dS = bfs(0);
  const leaves = rooms.filter((q) => q.id && deg[q.id] === 1 && q.w <= 9);
  const secret = new Set(), brk = [];
  for (const q of leaves.sort(() => r() - 0.5).slice(0, 2)) { // 暗室：通往它的隧道里堵一面易碎墙
    const k = links.findIndex(([p, z]) => p === q.id || z === q.id), cut = cuts[k];
    const wc = Math.floor((cut.ax + cut.zx) / 2); if (Math.abs(cut.zx - cut.ax) < 4) continue;
    secret.add(q.id); brk.push({ c: wc, r0: cut.fr - 3, r1: cut.fr - 1, h: hTop(cut.fr) });
  }
  const open = rooms.filter((q) => !secret.has(q.id) && q.id !== 0);
  const exit = open.slice().sort((a, z) => dS[z.id] * 100 + z.cx - (dS[a.id] * 100 + a.cx))[0];
  const dE = bfs(exit.id);
  const keyR = open.filter((q) => q !== exit).sort((a, z) => dS[z.id] + dE[z.id] * 1.3 - (dS[a.id] + dE[a.id] * 1.3) || r() - 0.5)[0];
  const rest = open.filter((q) => q !== exit && q !== keyR && dS[q.id] >= 2).sort(() => r() - 0.5)[0];

  // ---- 变成平台：岩石合成大块（kind wall + rock + solid），空地画成石室 ----
  const used = new Uint8Array(cols * rows);
  for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
    if (!solid(c, rr) || used[id(c, rr)]) continue;
    let c1 = c; while (c1 + 1 < cols && solid(c1 + 1, rr) && !used[id(c1 + 1, rr)]) c1++;
    let r1 = rr; while (r1 + 1 < rows) { let ok = true; for (let x = c; x <= c1; x++) if (!solid(x, r1 + 1) || used[id(x, r1 + 1)]) { ok = false; break; } if (!ok) break; r1++; }
    for (let y = rr; y <= r1; y++) for (let x = c; x <= c1; x++) used[id(x, y)] = 1;
    P(c * T, (c1 - c + 1) * T, hTop(rr), "wall", { base: hTop(r1 + 1), rock: 1, solid: 1 });
  }
  const usedE = new Uint8Array(cols * rows);
  for (const k of brk) for (let rr = k.r0; rr <= k.r1; rr++) usedE[id(k.c, rr)] = 1; /* 隐藏门那一格先不画成通道：看着跟岩石一样 */
  for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
    if (solid(c, rr) || usedE[id(c, rr)]) continue;
    let c1 = c; while (c1 + 1 < cols && !solid(c1 + 1, rr) && !usedE[id(c1 + 1, rr)]) c1++;
    let r1 = rr; while (r1 + 1 < rows) { let ok = true; for (let x = c; x <= c1; x++) if (solid(x, r1 + 1) || usedE[id(x, r1 + 1)]) { ok = false; break; } if (!ok) break; r1++; }
    for (let y = rr; y <= r1; y++) for (let x = c; x <= c1; x++) usedE[id(x, y)] = 1;
    b.room(c * T, (c1 - c + 1) * T, hTop(r1 + 1), (r1 - rr + 1) * T);
  }
  for (const L of lad) b.ladder(L.x, L.base, L.top);
  const props = [], brkTiles = [];
  for (const k of brk) { const wall = P(k.c * T, T, k.h + 3 * T, "wall", { base: k.h, brk: 3, hide: 1 }); b.S("room", { x: k.c * T, w: T, base: k.h, h: 3 * T, until: wall }); /* 打开以后才露出通道 */ props.push({ kind: "bwall", x: k.c * T + T / 2, h: k.h, wall, hp: 3, max: 3 }); brkTiles.push({ c: k.c, r0: k.r0, r1: k.r1, wall }); }

  // ---- 往石室里放东西 ----
  const platTiles = new Set();
  const zones = [];
  const taken = [];
  const spot = (q, pad = 1) => { for (let i = 0; i < 14; i++) { const c = q.c + pad + Math.floor(r() * Math.max(1, q.w - pad * 2)); if (ladTiles.has(id(c, q.fr - 1)) || solid(c, q.fr - 1) || !solid(c, q.fr) || taken.some(([tc, tr]) => tr === q.fr && Math.abs(tc - c) < 2)) continue; taken.push([c, q.fr]); return c * T + T / 2; } return null; };
  for (const q of rooms) {
    const base = hTop(q.fr), x0 = q.c * T, x1 = (q.c + q.w) * T;
    const z = { x0, x1, base, hh: q.h * T, entry: q.id === 0 };
    zones.push(z);
    if (secret.has(q.id)) { z.secret = true; props.push({ kind: "chest", x: R((x0 + x1) / 2), h: base }); b.S("torch", { x: x0 + 30, base }); continue; }
    if (q === rest) { z.rest = true; const c = spot(q, 2); if (c != null) b.pad(c, base, "heal"); b.S("torch", { x: x0 + 40, base }); continue; }
    if (q === exit) { z.elite = true; continue; }
    if (q.id === 0) { b.S("torch", { x: x0 + 60, base }); continue; }
    if (q === keyR) { const c = spot(q) ?? R((x0 + x1) / 2); props.push({ kind: "key", x: c, h: base }); }
    if (q.h >= 7 && q.w >= 6) { const fh = q.fr - 3, c0 = q.c + 1 + Math.floor(r() * Math.max(1, q.w - 5)); P(c0 * T, 3 * T, hTop(fh), "floor"); for (let c = c0; c < c0 + 3; c++) platTiles.add(id(c, fh)); } // 高石室里的木板（能穿）
    for (let i = 0, n = Math.floor(r() * (1 + q.w / 6)); i < n; i++) { const c = spot(q); if (c != null) props.push({ kind: "crate", x: c, h: base, hp: 2, max: 2 }); }
    if (r() < 0.45) { const c = spot(q); if (c != null) props.push({ kind: "crystal", x: c, h: base, hp: 3, max: 3 }); }
    if (q.w >= 8 && r() < 0.5) { const c = spot(q, 3); if (c != null) b.spikes(c - 48, 96, base, r() < 0.5 ? 2.6 : 0); } // 一半是会伸缩的
    if (r() < 0.1) { const c = spot(q); if (c != null) props.push({ kind: "chest", x: c, h: base, small: true }); } // 路上偶尔有小宝箱
    if (r() < 0.15) { const c = spot(q); if (c != null) b.pad(c, base, r() < 0.5 ? "heal" : "energy"); }
    if (r() < 0.5) b.S("torch", { x: R(x0 + 20 + r() * (x1 - x0 - 40)), base });
  }
  const portal = { x: R((exit.c + exit.w / 2) * T), h: hTop(exit.fr) };
  const start = rooms[0];
  const out = b.done({ startX: R((start.c + 2) * T), startH: hTop(start.fr), portals: [portal], portal, props, needKey: true, random: true, theme: "大神殿地宫", solidCeil: true, rooms: zones,
    tiles: { T, cols, rows, S, brk: brkTiles } });
  out.top = ST; // 地宫没有地面以上的部分
  // ---- 拼与验：按格子走一遍（走、掉、最多往上跳三格、跳过三格宽的坑、爬梯子；易碎墙当能打开） ----
  const key = props.find((q) => q.kind === "key");
  const pass = (c, rr) => !solid(c, rr);
  const support = (c, rr) => solid(c, rr + 1) || ladTiles.has(id(c, rr)) || platTiles.has(id(c, rr + 1));
  const fall = (c, rr) => { while (rr < rows - 1 && pass(c, rr) && !support(c, rr)) rr++; return pass(c, rr) ? rr : -1; };
  const s0 = [start.c + 2, fall(start.c + 2, start.fr - 1)], seen = new Set([id(...s0)]), q = [s0];
  while (q.length) {
    const [c, rr] = q.shift(), nb = [];
    if (ladTiles.has(id(c, rr - 1)) && pass(c, rr - 1) && pass(c, rr - 2)) nb.push([c, rr - 1]);
    if (platTiles.has(id(c, rr + 1))) nb.push([c, fall(c, rr + 1)]);
    if ((ladTiles.has(id(c, rr)) || ladTiles.has(id(c, rr + 1))) && pass(c, rr + 1)) nb.push([c, rr + 1]); // 顺着梯子往下爬
    for (let dc = -3; dc <= 3; dc++) for (let k = 0; k <= 3; k++) {
      if (!dc && !k) continue; let ok = true;
      for (let j = rr - k - 1; j < rr; j++) if (!pass(c, j)) ok = false; // 头顶跳得上去
      const step = Math.sign(dc); for (let x = c + step; dc && x !== c + dc + step; x += step) if (!pass(x, rr - k) || !pass(x, rr - k - 1)) ok = false; // 一路过得去
      if (!ok || (Math.abs(dc) > 1 && k > 2)) continue;
      const tc = c + dc, tr = fall(tc, rr - k); if (tr >= 0) nb.push([tc, tr]);
    }
    for (const [nc, nr] of nb) if (nr >= 0 && !seen.has(id(nc, nr))) { seen.add(id(nc, nr)); q.push([nc, nr]); }
  }
  const at = (wx, h) => seen.has(id(Math.floor(wx / T), rows - Math.round(h / T) - 1));
  out.ok = at(key.x, key.h) && at(portal.x, portal.h);
  return out;
}
