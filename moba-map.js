/* 长夜争锋的地图（2026-12-27）：5 对 5，三条路、一条河、四片野区。这里管：哪里能走、哪里有草丛、怎么找路、塔和野怪站在哪，还有把它搭成 3D。打人的事不在这里。
   坐标：一格 60；x 往右、y 往下（朝镜头）。我们的家在左下角，对面的家在右上角，河从左上角斜着流到右下角。
   只写「我们这边、河和中路夹着的左边那一片」：右边那片沿着中路翻过去，对面的一半沿着河翻过去（x、y 对调），所以两边一模一样公平。
   地形不是一格一格的：能走的地方是一条条「粗线」（路）和「圆」（空地）拼起来的，算出每个点离墙多远（D），走路撞墙、找路、看得见看不见、搭悬崖都用它。
   想改地图：改 LANE、PATHS、CAMPS、BUSH 里的数字（单位是格），别的自己会跟着变。 */
import { Mesh, Aff, tone, mix, rgb } from "./brawl-gl.js?v=1798662492";

export const TILE = 60, N = 104;
const SIZE = N * TILE, OUT = 9, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sin = Math.sin, cos = Math.cos, abs = Math.abs, hypot = (x, y) => Math.sqrt(x * x + y * y);
const swap = ([x, y]) => [y, x], anti = ([x, y]) => [N - y, N - x], unit = ([x, y]) => [x * TILE, y * TILE];

/* ================= 形状（单位：格） ================= */
/* 2026-12-28 站长：「地图可以再宽些」。84 格加到 104 格；路 7 格宽 → 10 格，河、野区的小路都宽了一半，野区多两条岔路 */
const WIDE = { lane: 5.1, mid: 5.2, river: 4.7, corner: 6.9, pit: 7.4, base: 13.4, well: 4.7 }; /* 半宽、半径（格） */
const TOP = [[12, 92], [9.4, 82], [8.3, 72], [8.3, 25], [9.4, 18.6], [13.2, 13.2]], MID = [[12.4, 91.6], [52, 52]];
const LANE = { top: TOP, mid: MID, bot: TOP.map(anti) };
/* 野区的小路：左边那一片。r 是半宽 */
const PATHS = [
  [[[8.3, 57.4], [17, 57.6], [24.6, 59.4]], 2.6], [[[24.6, 59.4], [28.8, 56], [32.8, 51]], 2.6], [[[32.8, 51], [37.8, 48.6], [43, 46.6]], 2.6], [[[24.6, 59.4], [21.6, 63.8], [18.7, 67.8]], 2.6], [[[18.7, 67.8], [17.7, 74], [16.4, 82]], 2.2],
  [[[24.6, 59.4], [23.8, 51], [21.4, 41.8]], 2.7], [[[21.4, 41.8], [24.4, 35.2], [28.6, 30.6]], 2.6], [[[21.4, 41.8], [15.4, 39.6], [8.3, 39.4]], 2.5], [[[24.6, 59.4], [29.4, 65.4], [34, 70]], 2.6],
  [[[21.4, 41.8], [26.8, 44.8], [32.8, 51]], 2.2], [[[8.6, 68], [18.7, 67.8]], 2.2]
];
/* 野怪的窝：左边那一片。big 带增益的大怪 */
const CAMPS = [{ k: "buff", at: [21.4, 41.8], r: 5.2 }, { k: "pack", at: [18.9, 67.8], r: 4.3 }, { k: "guard", at: [32.8, 51], r: 4.5 }];
const PIT = [[32, 32], [72, 72]], CRAB = [[42.8, 42.8], [61.2, 61.2]], BASE = [12.4, 91.6], WELL = [6.8, 97.2], CORE = [15.7, 88.3];
const TOWER = { top: [[8.3, 31.4], [8.3, 52.6], [9.2, 77.4]], mid: [[40.6, 63.4], [31.2, 72.8], [22.4, 81.6]] };
/* 草丛：[x0, y0, x1, y1, 半宽]，左边那一片；中间线上的单独写 */
const BUSH = [[4.6, 20.6, 4.6, 25.4, 1.25], [12, 23.4, 12, 27.4, 1.2], [4.6, 43, 4.6, 46.6, 1.2], [12, 45.2, 12, 48.4, 1.15], [19.6, 24.4, 22, 26.8, 1.25], [44.4, 49.2, 46.8, 51.6, 1.25], [25, 37.2, 26.8, 34.4, 1.1],
  [22, 51.8, 22.4, 55, 1.05], [28.8, 58, 30.8, 55.6, 1.05], [15.4, 72.6, 15.8, 75.6, 1.05], [12.6, 55, 14.4, 55.6, 1.1], [30.4, 64.4, 32.4, 66.6, 1.05], [27.4, 43.4, 29.4, 45.2, 0.95]];
const BUSH_C = [[9.2, 9.2, 10.4, 10.4, 1.45]];

/* 固定的「随机」：同一个地方每次都一样 */
const rnd = (x, y, k = 0) => { const s = sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, y, k) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(rnd(X, Y, k), rnd(X + 1, Y, k), u), lerp(rnd(X, Y + 1, k), rnd(X + 1, Y + 1, k), u), v) * 2 - 1; };
const even = (x, y, f, k) => smooth(x * f + 40, y * f + 40, k) + smooth(y * f + 40, x * f + 40, k); /* 沿着河两边一样 */
/* 点到一条折线多远 */
const far = (x, y, P) => { if (P.length === 1) return hypot(x - P[0][0], y - P[0][1]); let b = 1e9; for (let i = 0; i + 1 < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = hypot(x - x0 - dx * t, y - y0 - dy * t); if (d < b) b = d; } return b; };
const four = (P) => [P, P.map(anti), P.map(swap), P.map(anti).map(swap)]; /* 一片翻成四片 */

/* ================= 场：每半格一个点 ================= */
const Q = 2, G = (N + OUT * 2) * Q + 1; /* D 离墙多远（格，负的是在墙里）、R 路面、W 河、C 基地的石板地、B 草丛 */
/* 场里取一个点的值：x、y 是场地单位 */
const at = (F, x, y) => { const u = clamp((x / TILE + OUT) * Q, 0, G - 1.001), v = clamp((y / TILE + OUT) * Q, 0, G - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * G + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + G] * (1 - a) + F[k + G + 1] * a) * b; };

let made = null; /* 地图是固定的，算一次就够 */
function fields() {
  if (made) return made; const DEEP = -5, fresh = () => new Float32Array(G * G).fill(DEEP);
  /* 把一条粗线盖到场上：只算它附近的点（一个点一个点对着所有形状算，手机上要两秒） */
  const stamp = (F, P, r) => { for (let k = 0; k < Math.max(1, P.length - 1); k++) { const [x0, y0] = P[k], [x1, y1] = P[k + 1] || P[k], dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, m = r - DEEP, i0 = Math.max(0, Math.floor((Math.min(x0, x1) - m + OUT) * Q)), i1 = Math.min(G - 1, Math.ceil((Math.max(x0, x1) + m + OUT) * Q)), j0 = Math.max(0, Math.floor((Math.min(y0, y1) - m + OUT) * Q)), j1 = Math.min(G - 1, Math.ceil((Math.max(y0, y1) + m + OUT) * Q)); for (let j = j0; j <= j1; j++) { const y = j / Q - OUT; for (let i = i0; i <= i1; i++) { const x = i / Q - OUT, t = clamp(((x - x0) * dx + (y - y0) * dy) / l, 0, 1), a = x - x0 - dx * t, b = y - y0 - dy * t, v = r - Math.sqrt(a * a + b * b), q = j * G + i; if (v > F[q]) F[q] = v; } } } };
  const lanes = [TOP, TOP.map(anti), TOP.map(swap), TOP.map(anti).map(swap)], mids = [MID, MID.map(swap)], river = [[13, 13], [N - 13, N - 13]], D = fresh(), R = fresh(), W = fresh(), C = fresh();
  for (const P of lanes) { stamp(D, P, WIDE.lane); stamp(R, P, WIDE.lane * 0.68); } for (const P of mids) { stamp(D, P, WIDE.mid); stamp(R, P, WIDE.mid * 0.68); } for (const p of [[12.8, 12.8], [N - 12.8, N - 12.8]]) { stamp(D, [p], WIDE.corner); stamp(R, [p], WIDE.corner * 0.66); } stamp(D, river, WIDE.river); stamp(W, river, WIDE.river + 0.5); for (const p of PIT) { stamp(D, [p], WIDE.pit); stamp(W, [p], WIDE.pit + 0.5); }
  for (const [P, r] of PATHS) for (const q of four(P)) { stamp(D, q, r); stamp(R, q, r * 0.6); } for (const c of CAMPS) for (const q of four([c.at])) { stamp(D, q, c.r); stamp(R, q, c.r * 0.62); } for (const p of [BASE, swap(BASE)]) { stamp(D, [p], WIDE.base); stamp(C, [p], WIDE.base - 0.6); } for (const p of [WELL, swap(WELL)]) stamp(D, [p], WIDE.well);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const k = j * G + i, x = i / Q - OUT, y = j / Q - OUT, a = 0.1 * even(x, y, 1.1, 2); D[k] = Math.min(D[k] + 0.24 * even(x, y, 0.42, 1) + a, x - 1, y - 1, N - 1 - x, N - 1 - y); if (R[k] > -3) R[k] += 1.6 * a; if (W[k] > -3) W[k] += 2 * a; }
  /* 草丛：第几丛（0 是没有） */
  const B = new Uint8Array(G * G), L = []; for (const [a, b, c, d, r] of BUSH) for (const P of four([[a, b], [c, d]])) L.push([P, r]); for (const [a, b, c, d, r] of BUSH_C) for (const P of [[[a, b], [c, d]], [[N - a, N - b], [N - c, N - d]]]) L.push([P, r]);
  L.forEach(([P, r], k) => { const X = P.map((p) => p[0]), Y = P.map((p) => p[1]); for (let j = Math.floor((Math.min(...Y) - 2 + OUT) * Q); j <= (Math.max(...Y) + 2 + OUT) * Q; j++) for (let i = Math.floor((Math.min(...X) - 2 + OUT) * Q); i <= (Math.max(...X) + 2 + OUT) * Q; i++) if (D[j * G + i] > 0.1 && far(i / Q - OUT, j / Q - OUT, P) < r) B[j * G + i] = k + 1; });
  return (made = { D, R, W, C, B, bushes: L });
}

/* ================= 走路、找路 ================= */
export function makeMap() {
  const F = fields(), { D, B } = F, n = N * N, base = new Uint8Array(n), M = { N, w: SIZE, h: SIZE, F, rocks: [] }; for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) { const v = at(D, X * TILE + 30, Y * TILE + 30); base[Y * N + X] = v > 0.46 ? (v < 0.95 ? 2 : 1) : 0; }
  /* rocks：塔和水晶，走不过去的圆 { x, y, r }。加了、没了都要 recut */
  let grid = base.slice(); const flows = new Map(); M.recut = () => { grid = base.slice(); flows.clear(); for (const q of M.rocks) { const R = q.r + 16; for (let Y = Math.floor((q.y - R) / TILE); Y <= (q.y + R) / TILE; Y++) for (let X = Math.floor((q.x - R) / TILE); X <= (q.x + R) / TILE; X++) if (X >= 0 && Y >= 0 && X < N && Y < N && hypot(X * TILE + 30 - q.x, Y * TILE + 30 - q.y) < R) grid[Y * N + X] = 0; } };
  M.dist = (x, y) => at(D, x, y) * TILE; M.road = (x, y) => at(F.R, x, y); M.wet = (x, y) => at(F.W, x, y) > 0;
  M.bush = (x, y) => { const i = Math.round((x / TILE + OUT) * Q), j = Math.round((y / TILE + OUT) * Q); return i < 0 || j < 0 || i >= G || j >= G ? 0 : B[j * G + i]; };
  /* 把一个圆推出墙、推出塔。o：{ x, y } */
  M.push = (o, r, thin) => {
    let hit = false; for (let k = 0; k < 3; k++) { const d = at(D, o.x, o.y) * TILE; if (d >= r) break; const e = 14, gx = at(D, o.x + e, o.y) - at(D, o.x - e, o.y), gy = at(D, o.x, o.y + e) - at(D, o.x, o.y - e), l = hypot(gx, gy); if (l < 1e-5) { o.x += (SIZE / 2 - o.x) * 0.02; o.y += (SIZE / 2 - o.y) * 0.02; } else { const s = r - d + 0.2; o.x += gx / l * s; o.y += gy / l * s; } hit = true; }
    if (!thin) for (const q of M.rocks) { const x = o.x - q.x, R = q.r + r; if (x > R || x < -R) continue; const y = o.y - q.y, d = hypot(x, y); if (d >= R) continue; const k = d || 1; o.x = q.x + (d ? x / k : 1) * R; o.y = q.y + (d ? y / k : 0) * R; hit = true; }
    return hit;
  };
  /* 一个人能不能直着走过去：离墙多远就一次跨多远 */
  M.clear = (x0, y0, x1, y1, r = 22) => { const dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy); if (l < 1) return true; const c = dx / l, s = dy / l; for (const q of M.rocks) { const x = q.x - x0, y = q.y - y0, p = clamp(x * c + y * s, 0, l); if (hypot(x - c * p, y - s * p) < q.r + r - 4) return false; } for (let t = 0; t < l; ) { const d = at(D, x0 + c * t, y0 + s * t) * TILE; if (d < r - 5 && t > 18) return false; t += Math.max(12, d - r); } return true; };
  /* a 看不看得到 b：墙挡视线 */
  M.sees = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = hypot(dx, dy); if (l < 40) return true; const c = dx / l, s = dy / l; for (let t = 20; t < l - 16; ) { const d = at(D, a.x + c * t, a.y + s * t) * TILE; if (d < -12) return false; t += Math.max(16, abs(d) * 0.8); } return true; };
  const inside = (X, Y) => X >= 0 && Y >= 0 && X < N && Y < N, D8 = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
  const cell = (x, y) => { const X = clamp(Math.floor(x / TILE), 0, N - 1), Y = clamp(Math.floor(y / TILE), 0, N - 1); if (grid[Y * N + X]) return Y * N + X; for (let r = 1; r < 9; r++) { let b = -1, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(abs(i), abs(j)) !== r || !inside(X + i, Y + j) || !grid[(Y + j) * N + X + i]) continue; const d = hypot((X + i) * TILE + 30 - x, (Y + j) * TILE + 30 - y); if (d < bd) { bd = d; b = (Y + j) * N + X + i; } } if (b >= 0) return b; } return Y * N + X; };
  /* 去 g 这一格，每一格下一步往哪走：算一次存着，好多人去同一个地方时不用重算 */
  function flow(g) {
    let q = flows.get(g); if (q) { flows.delete(g); flows.set(g, q); return q; } const next = new Int16Array(n).fill(-1), cost = new Int32Array(n).fill(1e9), bk = Array.from({ length: 32 }, () => []); cost[g] = 0; next[g] = g; bk[0].push(g); let left = 1;
    for (let c = 0; left > 0; c++) { const L = bk[c & 31]; for (let i = 0; i < L.length; i++) { const k = L[i]; left--; if (cost[k] !== c) continue; const X = k % N, Y = (k - X) / N; for (const [a, b, w] of D8) { const x = X + a, y = Y + b; if (!inside(x, y)) continue; const m = y * N + x; if (!grid[m] || (a && b && !(grid[Y * N + x] && grid[y * N + X]))) continue; const v = c + w + (grid[m] === 2 ? 5 : 0); if (v < cost[m]) { cost[m] = v; next[m] = k; bk[v & 31].push(m); left++; } } } L.length = 0; }
    q = { next, cost }; flows.set(g, q); if (flows.size > 140) flows.delete(flows.keys().next().value); return q;
  }
  /* 从 (x0, y0) 去 (x1, y1)，下一步往哪个点走 */
  M.route = (x0, y0, x1, y1) => { if (M.clear(x0, y0, x1, y1)) return [x1, y1]; let g = cell(x1, y1); { const X = (g % N) | 1, Y = Math.floor(g / N) | 1, k = Y * N + X; if (k !== g && X < N && Y < N && grid[k] && M.clear(X * TILE + 30, Y * TILE + 30, x1, y1)) g = k; } /* 目标归到两格一档：追着人跑的时候少算几遍 */ const s = cell(x0, y0), q = flow(g).next; if (q[s] < 0) return [x1, y1]; let c = s, to = q[s]; for (let e = 0; e < 22 && c !== g; e++) { c = q[c]; if (c < 0) break; const X = c % N; if (e && !M.clear(x0, y0, X * TILE + 30, (c - X) / N * TILE + 30)) break; to = c; } const X = to % N; return to === g ? [X * TILE + 30, (to - X) / N * TILE + 30] : [X * TILE + 30, (to - X) / N * TILE + 30]; };
  /* 走过去大概多远 */
  M.walk = (x0, y0, x1, y1) => { const c = flow(cell(x1, y1)).cost[cell(x0, y0)]; return c > 1e8 ? 1e9 : c * TILE / 10; };

  /* ---------- 三条路：从我们家走到对面家的折线 ---------- */
  const line = (P) => { const L = P.map(unit), S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { P: L, S, len: S[S.length - 1] }; };
  const whole = (P) => line(P.concat(P.map(swap).reverse().slice(1))); M.lanes = { top: whole(TOP), mid: whole(MID), bot: whole(TOP.map(anti)) };
  /* 走了 s 远的那个点；team 1 从对面家开始数 */
  M.laneAt = (k, s, team = 0) => { const L = M.lanes[k], q = clamp(team ? L.len - s : s, 0, L.len); let i = 1; while (i < L.S.length - 1 && L.S[i] < q) i++; const t = (q - L.S[i - 1]) / (L.S[i] - L.S[i - 1] || 1), a = L.P[i - 1], b = L.P[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
  /* 一个点在这条路的多远处、偏了多少 */
  M.laneOf = (k, x, y, team = 0) => { const L = M.lanes[k]; let bd = 1e9, bs = 0; for (let i = 1; i < L.P.length; i++) { const [x0, y0] = L.P[i - 1], [x1, y1] = L.P[i], dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = hypot(x - x0 - dx * t, y - y0 - dy * t); if (d < bd) { bd = d; bs = L.S[i - 1] + t * (L.S[i] - L.S[i - 1]); } } return [team ? L.len - bs : bs, bd]; };

  /* ---------- 东西站在哪 ---------- */
  const side = (p, t) => unit(t ? swap(p) : p); M.base = [side(BASE, 0), side(BASE, 1)]; M.well = [side(WELL, 0), side(WELL, 1)]; M.core = [side(CORE, 0), side(CORE, 1)]; M.towers = [];
  for (const t of [0, 1]) for (const [k, L] of [["top", TOWER.top], ["mid", TOWER.mid], ["bot", TOWER.top.map(anti)]]) L.forEach((p, i) => { const [x, y] = side(p, t); M.towers.push({ team: t, lane: k, tier: i + 1, x, y }); });
  M.camps = []; for (const t of [0, 1]) for (const c of CAMPS) [c.at, anti(c.at)].forEach((p, i) => { const [x, y] = side(p, t); M.camps.push({ kind: c.k, wing: i, team: t, x, y, r: c.r * TILE }); });
  PIT.forEach((p, i) => { const [x, y] = unit(p); M.camps.push({ kind: i ? "tide" : "shadow", wing: i, team: -1, x, y, r: 420 }); }); CRAB.forEach((p, i) => { const [x, y] = unit(p); M.camps.push({ kind: "crab", wing: i, team: -1, x, y, r: 200 }); });
  M.bushes = F.bushes.map(([P]) => unit([(P[0][0] + P[P.length - 1][0]) / 2, (P[0][1] + P[P.length - 1][1]) / 2])); M.recut(); return M;
}

/* ================= 颜色 =================
   我们这半边是绿草地、灰蓝的石头，对面那半边是黄草地、红叶子；中间在河那里换过去 */
const PAL = [
  { grass: "#8fcf66", grass2: "#7dc05b", high: "#55a855", high2: "#469a4e", rock: "#8b9ac0", rock2: "#6b7aa6", rim: "#c9d6f2", leaf: "#4fb35c", leaf2: "#2f8a4e", pine: "#3f9e68", pine2: "#2b7a56", bush: "#5fca55", bush2: "#2f9048", trunk: "#8a5f3c", stone: "#c2cbe0", flower: ["#ffffff", "#8fc4ff", "#ffe27a"] },
  { grass: "#e2c566", grass2: "#d6b658", high: "#cf9440", high2: "#bd8238", rock: "#b98468", rock2: "#965f4e", rim: "#f0c9a0", leaf: "#ee8a3c", leaf2: "#c85a2e", pine: "#d9603c", pine2: "#a8402e", bush: "#c9c04a", bush2: "#8c8a30", trunk: "#7a4a34", stone: "#dcc3ae", flower: ["#ffffff", "#ff9a7a", "#ffe27a"] }
];
export const LOOK = { deep: [0.2, 0.6, 0.78], light: [0.56, 0.9, 0.96], sky: [0.09, 0.1, 0.2], sun: [1.03, 1.0, 0.94], shade: [0.6, 0.62, 0.8] };
const halfOf = (x, y) => clamp(0.5 + (x - y) / 7 + 0.12 * even(x, y, 0.6, 8), 0, 1); /* 0 我们这边，1 对面 */
const col = (k, h) => (h <= 0 ? rgb(PAL[0][k]) : h >= 1 ? rgb(PAL[1][k]) : mix(PAL[0][k], PAL[1][k], h));

/* ================= 搭模型 ================= */
const FLAT = { line: 0 };
/* 场 f 大于 0 的那一片，铺在高 y 的地方：整格的直接铺，边上的格子照着边切开，所以边是圆滑的。c(x, y, 值) 给颜色 */
function region(m, f, y, c, big = true, q = FLAT) {
  const V = (i, j) => f[j * G + i], X = (i) => (i / Q - OUT) * TILE, put = (x, z, v) => { const k = c(x / TILE, z / TILE, v); return m.vert(x, y, z, 0, 1, 0, k, k.e == null ? q : { ...q, emit: k.e }); };
  for (let j = 0; j + 1 < G; j++) for (let i = 0; i + 1 < G; i++) {
    const a = V(i, j), b = V(i + 1, j), d = V(i + 1, j + 1), e = V(i, j + 1); if (a <= 0 && b <= 0 && d <= 0 && e <= 0) continue;
    if (a > 0 && b > 0 && d > 0 && e > 0) { if (big && !(i & 1) && !(j & 1) && i + 2 < G && j + 2 < G && V(i + 2, j) > 0 && V(i + 2, j + 1) > 0 && V(i, j + 2) > 0 && V(i + 1, j + 2) > 0 && V(i + 2, j + 2) > 0) { const s = put(X(i), X(j + 2), V(i, j + 2)); put(X(i + 2), X(j + 2), V(i + 2, j + 2)); put(X(i + 2), X(j), V(i + 2, j)); put(X(i), X(j), a); m.I.push(s, s + 1, s + 2, s, s + 2, s + 3); continue; }
      if (big && [[i & ~1, j & ~1]].some(([I, J]) => I + 2 < G && J + 2 < G && (I !== i || J !== j) && [0, 1, 2].every((p) => [0, 1, 2].every((r) => V(I + p, J + r) > 0)))) continue; /* 已经跟旁边三格一起铺了 */
      const s = put(X(i), X(j + 1), e); put(X(i + 1), X(j + 1), d); put(X(i + 1), X(j), b); put(X(i), X(j), a); m.I.push(s, s + 1, s + 2, s, s + 2, s + 3); continue; }
    const P = [[i, j + 1, e], [i + 1, j + 1, d], [i + 1, j, b], [i, j, a]], L = []; for (let k = 0; k < 4; k++) { const p = P[k], r = P[(k + 1) % 4]; if (p[2] > 0) L.push([X(p[0]), X(p[1]), p[2]]); if (p[2] > 0 !== r[2] > 0) { const t = p[2] / (p[2] - r[2]); L.push([lerp(X(p[0]), X(r[0]), t), lerp(X(p[1]), X(r[1]), t), 0]); } }
    const s = m.n; for (const [x, z, v] of L) put(x, z, v); for (let k = 1; k + 1 < L.length; k++) m.I.push(s, s + k, s + k + 1);
  }
}
/* 场 f = 0 的那条边：一小段一小段给 [x0, z0, x1, z1]，f > 0 的那边在左手 */
function edges(f, fn) {
  const V = (i, j) => f[j * G + i], X = (i) => (i / Q - OUT) * TILE;
  for (let j = 0; j + 1 < G; j++) for (let i = 0; i + 1 < G; i++) {
    const P = [[i, j + 1, V(i, j + 1)], [i + 1, j + 1, V(i + 1, j + 1)], [i + 1, j, V(i + 1, j)], [i, j, V(i, j)]], n = P.filter((p) => p[2] > 0).length; if (!n || n === 4) continue; let out = null, inn = null; const L = [];
    for (let k = 0; k < 4; k++) { const p = P[k], r = P[(k + 1) % 4]; if (p[2] > 0 === r[2] > 0) continue; const t = p[2] / (p[2] - r[2]), q = [lerp(X(p[0]), X(r[0]), t), lerp(X(p[1]), X(r[1]), t)]; if (p[2] > 0) out = q; else inn = q; if (out && inn) { L.push([out, inn]); out = inn = null; } }
    for (const [a, b] of L) if (hypot(a[0] - b[0], a[1] - b[1]) > 0.5) fn(a[0], a[1], b[0], b[1]);
  }
}
/* 悬崖：沿着边拉出一个侧面。prof 是 [往外多少, 多高, 颜色名, 深浅] */
const CLIFF = 48, PROF = [[0, -2, "rock2", 0.72], [0, 30, "rock", 1], [4, 33, "rim", 0.86], [4.6, 43, "rim", 1], [-7, CLIFF + 0.6, "rim", 1.04]];
function cliffs(m, D) {
  const g = (x, z) => { const e = 16, a = at(D, x + e, z) - at(D, x - e, z), b = at(D, x, z + e) - at(D, x, z - e), l = hypot(a, b) || 1; return [a / l, b / l]; };
  edges(D, (x0, z0, x1, z1) => {
    const X = x0 / TILE, Y = z0 / TILE; if (X < -OUT + 1 || Y < -OUT + 1 || X > N + OUT - 1 || Y > N + OUT - 1) return; const h = halfOf(X, Y), n0 = g(x0, z0), n1 = g(x1, z1), v = 0.94 + 0.12 * rnd(Math.round(x0 / 40), Math.round(z0 / 40), 3);
    for (let k = 0; k + 1 < PROF.length; k++) { const [a, ya, ca, ta] = PROF[k], [b, yb, cb, tb] = PROF[k + 1], dy = yb - ya, dr = b - a, l = hypot(dy, dr) || 1, ny = -dr / l, nr = dy / l, s = m.n, A = tone(col(ca, h), ta * v), B = tone(col(cb, h), tb * v); for (const [x, z, n, o, y, c] of [[x0, z0, n0, a, ya, A], [x1, z1, n1, a, ya, A], [x0, z0, n0, b, yb, B], [x1, z1, n1, b, yb, B]]) m.vert(x + n[0] * o, y, z + n[1] * o, n[0] * nr, ny, n[1] * nr, c, k < 2 ? { line: 0.5 } : { line: 0.9 }, n[0], 0.3, n[1]); m.I.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); }
  });
}
/* 省三角形的树、石头、草丛 */
const blob = (m, x, y, z, r, h, c0, c1, seed, seg = 7) => m.lathe([[r * 0.55, -h * 0.42], [r, -h * 0.06], [r * 0.78, h * 0.3], [r * 0.3, h * 0.5], [0, h * 0.55]], (u, v) => mix(c0, c1, clamp(v * 1.25, 0, 1)), { m: Aff.make(x, y, z, 0.06 * sin(seed), seed, 0.06 * cos(seed)), seg, line: 0.9 });
const trunk = (m, x, y, z, h, r, c) => m.lathe([[r * 1.3, 0], [r, h * 0.5], [r * 0.9, h]], c, { m: Aff.make(x, y, z), seg: 5, line: 0.7 });
function treeAt(m, x, z, y, s, h, seed, kind) {
  if (kind < 0.42) { trunk(m, x, y - 2, z, 24 * s, 5 * s, col("trunk", h)); const a = col("pine2", h), b = col("pine", h); for (const [q, r, l] of [[18, 30, 46], [44, 23, 42], [70, 15, 38]]) m.lathe([[r * s * 0.5, y + q * s - 4], [r * s, y + q * s], [0, y + (q + l) * s]], (u, v) => mix(a, b, 0.15 + v * 0.85), { m: Aff.make(x, 0, z, 0, seed + q), seg: 7, line: 0.9 }); return; }
  trunk(m, x, y - 2, z, 40 * s, 5.4 * s, col("trunk", h)); const a = col("leaf2", h), b = col("leaf", h); blob(m, x, y + 66 * s, z, 33 * s, 62 * s, a, b, seed, 8); const q = seed * 2.3; blob(m, x + cos(q) * 20 * s, y + 52 * s, z + sin(q) * 16 * s, 20 * s, 38 * s, a, b, seed + 1, 6); if (kind > 0.75) blob(m, x - cos(q) * 18 * s, y + 80 * s, z - sin(q) * 12 * s, 18 * s, 34 * s, a, b, seed + 2, 6);
}
function rockAt(m, x, z, y, r, c, seed) { m.ball(x, y + r * 0.42, z, r, r * 0.8, r * 0.9, (u, v) => tone(c, 0.84 + 0.24 * v + 0.05 * sin(u * 30 + seed)), { seg: 6, ring: 4, facet: true, e: 0.8, rot: [0.1 * sin(seed), seed, 0.1], line: 0.8 }); }
/* 会发光的小蘑菇和花：点缀一下 */
function tuftAt(m, x, z, c, seed) { for (let i = 0; i < 3; i++) m.lathe([[1.9, 0], [0.3, 11 + i * 2]], c, { m: Aff.make(x + (i - 1) * 6, 0, z + (i % 2) * 5, 0.3 * (i - 1), seed, 0.32 * (i - 1)), seg: 3, line: 0.3 }); }
function flowerAt(m, x, z, c, seed) { for (let i = 0; i < 2 + (seed * 10 | 0) % 2; i++) { const a = seed * 9 + i * 2.2, X = x + cos(a) * 9 * i, Z = z + sin(a) * 8 * i; m.lathe([[0.8, 0], [0.7, 8]], "#5a9a4a", { m: Aff.make(X, 0, Z), seg: 3, line: 0 }); m.lathe([[1, 7.4], [4.4, 8.6], [3.6, 10], [0, 10.4]], c, { m: Aff.make(X, 0, Z, 0.2, a), seg: 5, line: 0.3, emit: 0.12 }); } }
/* 高草：一圈尖叶子 */
function grassAt(m, x, z, k, h, seed) {
  const a = col("bush2", h), b = col("bush", h); for (const [dx, dz, r, H, n] of [[0, 0, 33, 40, 6], [cos(seed) * 13, sin(seed) * 11, 21, 52, 5]]) { const R = r * k; m.lathe([[R * 0.95, 0], [R, H * 0.3], [R * 0.72, H * 0.72], [0, H]], (u, w) => mix(a, b, Math.min(1, 0.1 + w * 1.1)), { m: Aff.make(x + dx * k, 0, z + dz * k, 0, seed + r, 0), seg: n * 2, wave: (t, w) => cos(t * n) * R * 0.2 * (1 - w * 0.5), drop: (t, w) => cos(t * n) * H * 0.12 * (w < 1 ? 1 : 0), line: 0.9 }); }
}
/* 路边的石灯：晚上照着路 */
function lampAt(m, x, z, h) { const c = col("stone", h), d = tone(c, 0.78), M = { m: Aff.make(x, 0, z), line: 0.8 }; m.lathe([[12, 0], [12, 5], [6, 8], [5, 24], [10, 28], [10, 30]], (u, v) => (v < 0.4 ? d : c), { ...M, seg: 6 }); m.lathe([[8.6, 30], [10.6, 34], [10.6, 48], [8.4, 51]], "#ffe48e", { ...M, seg: 6, emit: 1, line: 0.6 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; m.lathe([[1.6, 29], [1.6, 51]], d, { m: Aff.make(x + sin(a) * 10.6, 0, z + cos(a) * 10.6), seg: 3, line: 0.4 }); } m.lathe([[7, 50], [14, 51.6], [7, 60], [0, 65]], c, { ...M, seg: 6 }); }
/* 基地边上的柱子：顶着一块发光的水晶 */
function pillarAt(m, x, z, c, glow) { const M = { m: Aff.make(x, 0, z), seg: 8, line: 0.9 }; m.lathe([[24, 0], [24, 8], [16, 12], [14, 74], [21, 80], [21, 88], [0, 88.5]], (u, v) => tone(c, v < 0.3 ? 0.84 : 1), M); m.lathe([[0, 92], [9, 104], [6, 118], [0, 130]], glow, { ...M, seg: 5, facet: true, emit: 0.7, gloss: 0.6 }); }

/* 三角形按「第几条、第几行」排好，画的时候只留镜头里的 */
const STRIP = 5;
function chunk(m) {
  if (!m.n) return null; const P = m.P, I = m.I, rows = N + OUT * 2, n = Math.ceil(rows / STRIP), T = I.length / 3, key = new Uint16Array(T), cnt = new Uint32Array(n * rows + 1), J = new Array(I.length);
  for (let t = 0; t < T; t++) { const a = I[t * 3] * 18, b = I[t * 3 + 1] * 18, c = I[t * 3 + 2] * 18, X = (P[a] + P[b] + P[c]) / 3, Z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; key[t] = clamp(Math.floor((X / TILE + OUT) / STRIP), 0, n - 1) * rows + clamp(Math.floor(Z / TILE + OUT), 0, rows - 1); cnt[key[t] + 1]++; }
  for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i - 1]; const to = cnt.slice(); for (let t = 0; t < T; t++) { const k = to[key[t]]++ * 3; J[k] = I[t * 3]; J[k + 1] = I[t * 3 + 1]; J[k + 2] = I[t * 3 + 2]; } m.I = J; m.pack();
  m.cut = (x0, y0, x1, y1) => { const row = (y) => clamp(Math.floor(y / TILE + OUT), 0, rows), a = row(y0), b = row(y1 + TILE), s0 = clamp(Math.floor((x0 / TILE + OUT) / STRIP), 0, n - 1), s1 = clamp(Math.floor((x1 / TILE + OUT) / STRIP), 0, n - 1); m.parts = []; for (let s = s0; s <= s1; s++) { const i = cnt[s * rows + a], j = cnt[s * rows + b]; if (j > i) m.parts.push([i * 3, (j - i) * 3]); } }; return m;
}

/* 整张地图搭成几块。M 是 makeMap() 给的 */
export function buildMap(M) {
  const { D, R, W, C, bushes } = M.F, ground = new Mesh(), sea = new Mesh(), wall = new Mesh(), bush = new Mesh(), deco = new Mesh(), neg = D.map((v) => -v), T = (x, y, k) => rnd(Math.floor(x / k), Math.floor(y / k), 9);
  /* 草地：一块一块深浅不一样。最底下垫一大块，免得拼缝里漏出黑点 */
  { const s = ground.n, a = -OUT * TILE, b = SIZE + OUT * TILE, k = col("grass2", 0.5); for (const [x, z] of [[a, b], [b, b], [b, a], [a, a]]) ground.vert(x, -1.5, z, 0, 1, 0, k, FLAT); ground.I.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  region(ground, D.map((v) => v + 0.4), 0, (x, y, v) => { const h = halfOf(x, y), b = 0.5 + 0.5 * smooth(x * 0.5 + 9, y * 0.5 + 5, 6); return tone(mix(col("grass2", h), col("grass", h), b), v < 0.75 ? 0.86 : 1); });
  /* 路：先铺一圈深色的边，再铺石子路 */
  const dirt = (x, y) => mix("#c8b48e", "#c9a583", halfOf(x, y)), land = (v, k) => W[k] > 0.35 ? Math.min(v, 0.35 - W[k]) : v; region(ground, R.map((v, k) => Math.min(land(v, k) + 0.16, D[k] + 0.2)), 0.25, (x, y) => tone(dirt(x, y), 0.88)); region(ground, R.map((v, k) => Math.min(land(v, k), D[k] + 0.05)), 0.4, (x, y) => tone(dirt(x, y), 1.02 + 0.1 * smooth(x * 0.9, y * 0.9, 12)));
  /* 三条路中间铺旧石板：一块一块不规则，缺几块，越靠边越少 */
  for (const k of ["top", "mid", "bot"]) for (let s = 560, i = 0; s < M.lanes[k].len - 560; s += 57, i++) { const [x0, y0] = M.laneAt(k, s), [x1, y1] = M.laneAt(k, s + 30), l = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l; for (let j = -3; j <= 3; j++) { const q = rnd(i, j + 9, k.length * 7 + (k === "bot" ? 3 : 1)); if (q < 0.24 + 0.17 * abs(j)) continue; const o = (j + (i & 1) * 0.5) * 60 + (rnd(i, j, 52) - 0.5) * 24, X = x0 + nx * o + (rnd(i, j, 53) - 0.5) * 22, Y = y0 + ny * o + (rnd(i, j, 54) - 0.5) * 22, r = 17 + 13 * rnd(i, j, 55); if (at(D, X, Y) < 0.9 || at(W, X, Y) > -0.7 || at(C, X, Y) > -0.7 || at(R, X, Y) < 0.5) continue; const c = dirt(X / TILE, Y / TILE); flag(ground, X, Y, r, 0.52, tone(c, 1.02 + 0.12 * rnd(i, j, 57)), i * 17 + j + k.charCodeAt(0) * 991); } }
  /* 河 */
  region(ground, W.map((v, k) => Math.min(v + 0.34, D[k] + 0.3)), 0.5, (x, y) => mix("#d8c79c", "#dcbd98", halfOf(x, y))); region(sea, W.map((v, k) => Math.min(v, D[k] + 0.35)), 0.8, (x, y, v) => { const c = [255, 255, 255]; c.e = clamp(0.9 - v * 1.5, 0.08, 0.9); return c; }, false);
  /* 基地：石板地，一圈一圈的 */
  region(ground, C.map((v, k) => Math.min(v, D[k] + 0.3)), 0.6, (x, y) => rgb(x > y ? "#c99f8e" : "#94a2cc")); for (const t of [0, 1]) { const [x, y] = M.base[t], c = t ? ["#d8b4a2", "#a8604e", "#e6c8b4"] : ["#aab8dc", "#5f78c0", "#c2cdea"]; for (const [r0, r1, k] of [[0, 185, 2], [197, 216, 1], [306, 520, 0], [532, 552, 1]]) ringAt(ground, x, y, r0, r1, 0.9, c[k]); const [wx, wy] = M.well[t]; ringAt(ground, wx, wy, 0, 215, 1.1, t ? "#b8584a" : "#3f6fd0"); ringAt(ground, wx, wy, 186, 215, 1.3, t ? "#ffd0b8" : "#d6e6ff");
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + 0.13; plank(ground, x, y, a, 224, 300, i % 2 ? 5 : 9, 0.95, c[1]); plank(ground, x, y, a, 558, WIDE.base * TILE - 50, 4, 0.95, c[1]); } for (let i = 0; i < 34; i++) { const a = i * TAU / 34, X = x + cos(a) * (WIDE.base * TILE - 40), Y = y + sin(a) * (WIDE.base * TILE - 40), e = at(D, X, Y); if (e > 0.25 && e < 1.5) { pillarAt(deco, X, Y, t ? "#e6c4b0" : "#c6d2ee", t ? "#ff8a6a" : "#7fc8ff"); } } }
  /* 路过河的地方：水里露出来的踏脚石 */
  const laid = [], stones = (P, w) => { for (let k = 0; k < 260; k++) { const t = rnd(k, 1, 41), [a, b] = P[0], [c, d] = P[1], l = hypot(c - a, d - b), o = (rnd(k, 2, 42) - 0.5) * w * 2, x = lerp(a, c, t) - (d - b) / l * o, z = lerp(b, d, t) + (c - a) / l * o; if (at(W, x, z) < 0.1 || at(D, x, z) < 0.6) continue; const r = 15 + 17 * rnd(k, 3, 43); if (laid.some((p) => hypot(p[0] - x, p[1] - z) < p[2] + r + 3)) continue; laid.push([x, z, r]); const q = tone(mix("#9fabc4", "#c2a48e", halfOf(x / TILE, z / TILE)), 0.88 + 0.16 * rnd(k, 4, 44)); deco.lathe([[r, -1], [r, 1.2], [r - 3, 2.2], [0, 2.3]], q, { m: Aff.make(x, 0, z, 0, k), seg: 7, line: 0.5 }); } };
  for (const [L, w] of [[[[N / 2 - 4.6, N / 2 + 4.6], [N / 2 + 4.6, N / 2 - 4.6]], 200], [[[9.4, 18.6], [18.6, 9.4]], 200], [[[N - 18.6, N - 9.4], [N - 9.4, N - 18.6]], 200]]) stones(L.map(unit), w);
  /* 墙：上面的草、侧面的石头 */
  region(wall, neg, CLIFF, (x, y, v) => { const h = halfOf(x, y); return tone(mix(col("high2", h), col("high", h), 0.5 + 0.5 * smooth(x * 0.6 + 3, y * 0.6 + 8, 7)), v < 0.5 ? 1.1 : v > 4 ? 0.8 : 1); }); cliffs(wall, D);
  /* 墙上面种树、放石头：往北一格半里有路的，只放矮的，免得挡住人。地图外面远一点的地方稀一些 */
  const ST = 1.42, shrub = (x, z, h, seed, k) => blob(deco, x, CLIFF + 10 * k, z, 24 * k, 34 * k, col("leaf2", h), col("leaf", h), seed, 6);
  for (let j = 0; j < (N + OUT * 2) / ST; j++) for (let i = 0; i < (N + OUT * 2) / ST; i++) {
    const X = i * ST - OUT + 0.3 + rnd(i, j, 21) * 0.9, Y = j * ST - OUT + 0.3 + rnd(i, j, 22) * 0.9, x = X * TILE, z = Y * TILE, d = -at(D, x, z); if (d < 0.5) continue; const h = halfOf(X, Y), r = rnd(i, j, 23), q = rnd(i, j, 26), seed = r * 40; if (d > 4.4 && q < 0.6) continue;
    const low = Math.max(at(D, x, z - 60), at(D, x, z - 100), at(D, x - 40, z - 70), at(D, x + 40, z - 70)) > -0.15;
    if (low || d < 0.85) { if (r < 0.3) rockAt(wall, x, z, CLIFF - 3, 12 + q * 13, col("stone", h), seed); else if (r < 0.72) shrub(x, z, h, seed, 0.7 + q * 0.35); else if (r < 0.86) { deco.on(0, Aff.make(0, CLIFF, 0)); flowerAt(deco, x, z, PAL[h > 0.5 ? 1 : 0].flower[Math.floor(q * 3)], q); deco.on(0); } continue; }
    if (r < 0.07) rockAt(wall, x, z, CLIFF - 4, 28 + q * 14, col("stone", h), seed); else if (r < 0.2) shrub(x, z, h, seed, 0.9 + q * 0.4); else treeAt(deco, x, z, CLIFF, 0.8 + 0.42 * rnd(i, j, 24), h, seed, rnd(i, j, 25));
  }
  /* 草丛 */
  bushes.forEach(([P, r], k) => { const a = P[0], b = P[P.length - 1], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round((l + r) / 0.86)), m = r > 0.8 ? 2 : 1, nx = l ? -(b[1] - a[1]) / l : 0.7, ny = l ? (b[0] - a[0]) / l : -0.7; for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const t = i / n * (1 + 1.1 / (l || 1)) - 0.55 / (l || 1), o = (j - (m - 1) / 2) * 0.86, x = (lerp(a[0], b[0], t) + nx * o + 0.14 * sin(i * 7 + j * 3 + k)) * TILE, z = (lerp(a[1], b[1], t) + ny * o + 0.14 * cos(i * 5 + j * 4 + k)) * TILE; if (at(D, x, z) > -0.1) grassAt(bush, x, z, 0.84, halfOf(x / TILE, z / TILE), i * 2.1 + j + k); } });
  /* 地上的小东西：草、花、石子；路边的灯 */
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = rnd(i, j, 31), x = (i + rnd(i, j, 32)) * TILE, z = (j + rnd(i, j, 33)) * TILE, d = at(D, x, z); if (d < 0.2 || at(W, x, z) > -0.3 || at(C, x, z) > -0.3) continue; const road = at(R, x, z), h = halfOf(i, j); if (road > 0.1) { if (r < 0.2) { const s = 9 + r * 60, q = tone(dirt(i, j), 1.1); ringAt(deco, x, z, 0, s, 0.7, q, 6, r * 9); } continue; } if (r < 0.16) tuftAt(deco, x, z, col("leaf", h), r * 30); else if (r < 0.24) flowerAt(deco, x, z, PAL[h > 0.5 ? 1 : 0].flower[Math.floor(rnd(i, j, 34) * 3)], r * 4); else if (r < 0.28) rockAt(deco, x, z, -1, 7 + r * 12, col("stone", h), r * 50); }
  M.lamps = []; for (const k of ["top", "mid", "bot"]) for (const t of [0, 1]) for (let s = 1050; s < M.lanes[k].len / 2 - 260; s += 610) { const [x, y] = M.laneAt(k, s, t), [a, b] = M.laneAt(k, s + 40, t), l = hypot(a - x, b - y) || 1; for (const e of [-1, 1]) { let o = 60; const nx = -(b - y) / l * e, ny = (a - x) / l * e; while (o < 260 && at(D, x + nx * (o + 10), y + ny * (o + 10)) > 0.5) o += 10; const X = x + nx * o, Y = y + ny * o; if (o < 130 || o > 250 || M.bush(X, Y) || M.towers.some((q) => hypot(q.x - X, q.y - Y) < 150)) continue; lampAt(deco, X, Y, halfOf(X / TILE, Y / TILE)); M.lamps.push([X, Y]); } }
  const out = { ground, sea, wall, bush, deco }; for (const k in out) out[k] = chunk(out[k]); return out;
}
/* 从圆心往外的一条 */
function plank(m, x, z, a, r0, r1, w, y, c) { const s = m.n, K = rgb(c), C = cos(a), S = sin(a); for (const [r, o] of [[r0, 1], [r0, -1], [r1, -1], [r1, 1]]) m.vert(x + C * r - S * w * o, y, z + S * r + C * w * o, 0, 1, 0, K, FLAT); m.I.push(s, s + 2, s + 1, s, s + 3, s + 2); }
/* 平放的一圈（或者一整块圆） */
/* 一块旧石板：四到六个角，长短不一，底下一圈深色的缝 */
function flag(m, x, z, r, y, c, seed) { const n = 4 + Math.floor(rnd(seed, 1, 61) * 3), a0 = rnd(seed, 2, 62) * TAU, wide = 1 + 0.35 * rnd(seed, 3, 65), P = Array.from({ length: n }, (_, i) => { const a = a0 + (i + 0.5 * (rnd(seed, i, 63) - 0.5)) * TAU / n, q = r * (0.82 + 0.3 * rnd(seed, i, 64)), u = cos(a - a0) * q * wide, v = sin(a - a0) * q / wide; return [u * cos(a0) - v * sin(a0), u * sin(a0) + v * cos(a0)]; }); for (const [g, h, k] of [[3.2, y - 0.06, 0.9], [0, y, 1]]) { const s = m.n, K = tone(c, k); m.vert(x, h, z, 0, 1, 0, K, FLAT); for (const [u, v] of P) { const l = hypot(u, v) || 1; m.vert(x + u + u / l * g, h, z + v + v / l * g, 0, 1, 0, K, FLAT); } for (let i = 0; i < n; i++) m.I.push(s, s + 1 + (i + 1) % n, s + 1 + i); } }
function ringAt(m, x, z, r0, r1, y, c, n = 40, a0 = 0) { const s = m.n, K = rgb(c); if (r0 <= 0) { m.vert(x, y, z, 0, 1, 0, K, FLAT); for (let i = 0; i <= n; i++) { const a = a0 + i * TAU / n; m.vert(x + cos(a) * r1, y, z + sin(a) * r1, 0, 1, 0, K, FLAT); } for (let i = 1; i <= n; i++) m.I.push(s, s + i + 1, s + i); return; } for (let i = 0; i <= n; i++) { const a = a0 + i * TAU / n; for (const r of [r0, r1]) m.vert(x + cos(a) * r, y, z + sin(a) * r, 0, 1, 0, K, FLAT); } for (let i = 0; i < n; i++) { const a = s + i * 2; m.I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } }

/* 小地图的底图：每格 k 个像素 */
export function miniMap(M, k = 3) {
  const { D, R, W, C, B } = M.F, n = N * k, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), im = g.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / k * TILE, y = (j + 0.5) / k * TILE, d = at(D, x, y), h = halfOf(x / TILE, y / TILE); let q = d < 0 ? tone(col("high2", h), d > -0.5 ? 0.62 : 0.46) : at(C, x, y) > 0 ? mix("#9db2ea", "#e8a48e", x > y ? 1 : 0) : at(W, x, y) > 0 ? [92, 176, 224] : at(R, x, y) > 0 ? rgb("#d9c69c") : tone(col("grass2", h), 0.9); if (d > 0 && M.bush(x, y)) q = tone(col("bush2", h), 0.86); const o = (j * n + i) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
