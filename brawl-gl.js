/* 长夜乱斗的 3D 画面（2026-12-26）：自己写的小引擎，不引外部库。只管「怎么画」，不管谁打谁。
   场地坐标：x 往右、y 往下（朝着看的人）、z 往上，一格 60。模型坐标：X 往右、Y 往上、Z 朝前（角色面朝 +Z），两边在 place() 里换算。
   三样东西：
     Mesh      拼模型：ball 圆球（也能当圆角方块）、tube 两点之间一根、lathe 转一圈（裙子、帽子）、slab 一片（剑、盾、叶子）、horn 弯弯的一缕（头发、藤）、sheet 一块布（披风）
     Stage     画：先地面和水，再影子，再地上的光圈，再墙和人（带描边），再草丛，最后光和烟
     Aff       一小块零件怎么摆：移动、转、连到两点之间 */
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ================= 颜色 ================= */
const kept = new Map();
export const rgb = (c) => { if (Array.isArray(c)) return c; let q = kept.get(c); if (!q) { let s = c.replace("#", ""); if (s.length === 3) s = [...s].map((k) => k + k).join(""); q = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); kept.set(c, q); } return q; };
/* 调深浅：k < 1 变深，> 1 变亮 */
export const tone = (c, k) => { const q = rgb(c); return k <= 1 ? q.map((v) => v * k) : q.map((v) => v + (255 - v) * (k - 1)); };
export const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return p.map((v, i) => v + (q[i] - v) * k); };

/* ================= 摆位置：3 行 4 列，一行一行存 ================= */
export const Aff = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]),
  /* 先缩放，再依次绕 Z、X、Y 转，再移动 */
  make(x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s, o = new Float32Array(12)) {
    const a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz);
    o[0] = (c * e + d * b * f) * s; o[1] = (-c * f + d * b * e) * sy; o[2] = d * a * sz; o[3] = x;
    o[4] = a * f * s; o[5] = a * e * sy; o[6] = -b * sz; o[7] = y;
    o[8] = (-d * e + c * b * f) * s; o[9] = (d * f + c * b * e) * sy; o[10] = c * a * sz; o[11] = z; return o;
  },
  mul(a, b, o = new Float32Array(12)) {
    for (let r = 0; r < 3; r++) { const i = r * 4, p = a[i], q = a[i + 1], s = a[i + 2], t = a[i + 3]; const v0 = p * b[0] + q * b[4] + s * b[8], v1 = p * b[1] + q * b[5] + s * b[9], v2 = p * b[2] + q * b[6] + s * b[10], v3 = p * b[3] + q * b[7] + s * b[11] + t; TMP[i] = v0; TMP[i + 1] = v1; TMP[i + 2] = v2; TMP[i + 3] = v3; }
    o.set(TMP); return o;
  },
  at: (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]],
  /* 一根棍子（本来从原点往上长 len）连到 a、b 两点之间，粗细不变，只拉长 */
  limb(a, b, len, o = new Float32Array(12)) {
    let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; const l = Math.hypot(x, y, z) || 0.001, k = l / len; x /= l; y /= l; z /= l;
    let ux = z, uy = 0, uz = -x, q = Math.hypot(ux, uz); if (q < 0.01) { ux = 1; uz = 0; q = 1; } ux /= q; uz /= q; const vx = uy * z - uz * y, vy = uz * x - ux * z, vz = ux * y - uy * x; /* v = u × 方向 */
    o[0] = ux; o[1] = x * k; o[2] = vx; o[3] = a[0]; o[4] = uy; o[5] = y * k; o[6] = vy; o[7] = a[1]; o[8] = uz; o[9] = z * k; o[10] = vz; o[11] = a[2]; return o;
  }
};
const TMP = new Float32Array(12);

/* ================= 拼模型 ================= */
const norm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const pw = (v, e) => (e === 1 ? v : Math.sign(v) * Math.pow(Math.abs(v), e));
const STRIDE = 28;

export class Mesh {
  constructor() { this.P = []; this.I = []; this.n = 0; this.bone = 0; this.base = null; this.b2 = 0; this.wf = null; }
  /* 后面加的零件都挂在第 b 根骨头上；m：在骨头里再挪一下。b2、wf(x, y, z)：有几成跟着第二根骨头走（披风、长头发、裙摆，两根骨头用同一套坐标） */
  on(b, m = null, b2 = 0, wf = null) { this.bone = b; this.base = m; this.b2 = b2; this.wf = wf; return this; }
  vert(x, y, z, nx, ny, nz, c, q, ox = nx, oy = ny, oz = nz) {
    const m = q.m, B = this.base; if (m) { const X = m[0] * x + m[1] * y + m[2] * z + m[3], Y = m[4] * x + m[5] * y + m[6] * z + m[7], Z = m[8] * x + m[9] * y + m[10] * z + m[11]; x = X; y = Y; z = Z; [nx, ny, nz] = norm(m[0] * nx + m[1] * ny + m[2] * nz, m[4] * nx + m[5] * ny + m[6] * nz, m[8] * nx + m[9] * ny + m[10] * nz); [ox, oy, oz] = norm(m[0] * ox + m[1] * oy + m[2] * oz, m[4] * ox + m[5] * oy + m[6] * oz, m[8] * ox + m[9] * oy + m[10] * oz); }
    if (B) { const X = B[0] * x + B[1] * y + B[2] * z + B[3], Y = B[4] * x + B[5] * y + B[6] * z + B[7], Z = B[8] * x + B[9] * y + B[10] * z + B[11]; x = X; y = Y; z = Z; [nx, ny, nz] = norm(B[0] * nx + B[1] * ny + B[2] * nz, B[4] * nx + B[5] * ny + B[6] * nz, B[8] * nx + B[9] * ny + B[10] * nz); [ox, oy, oz] = norm(B[0] * ox + B[1] * oy + B[2] * oz, B[4] * ox + B[5] * oy + B[6] * oz, B[8] * ox + B[9] * oy + B[10] * oz); }
    this.P.push(x, y, z, nx, ny, nz, ox, oy, oz, c[0], c[1], c[2], (q.emit || 0) * 255, this.bone, (q.gloss || 0) * 255, q.line === 0 ? 0 : 255 * (q.line || 1), this.wf ? clamp(this.wf(x, y, z), 0, 1) : 0, this.b2); return this.n++;
  }
  /* 一张网格：nu × nv 个点，fn(u, v) 给位置，nf 给法线（不写就用邻居算），col(u, v) 可以给每个点不同颜色 */
  grid(nu, nv, fn, c, q = {}, nf = null) {
    const col = typeof c === "function" ? c : null, C = col ? null : rgb(c), W = nu + 1, pts = [], s = this.n; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(fn(i / nu, j / nv));
    if (q.facet) { /* 有棱角：一面一个朝向（石头），描边还是按整体鼓出去 */
      let X = 0, Y = 0, Z = 0; for (const p of pts) { X += p[0]; Y += p[1]; Z += p[2]; } X /= pts.length; Y /= pts.length; Z /= pts.length;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = pts[j * W + i], b = pts[j * W + i + 1], d = pts[(j + 1) * W + i], e = pts[(j + 1) * W + i + 1], u = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], w = norm(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]), k = q.flip ? -1 : 1, C2 = col ? rgb(col((i + 0.5) / nu, (j + 0.5) / nv)) : C, at = this.n; for (const p of [a, b, d, e]) { const o = norm(p[0] - X, p[1] - Y, p[2] - Z); this.vert(p[0], p[1], p[2], w[0] * k, w[1] * k, w[2] * k, C2, q, o[0], o[1], o[2]); } if (q.flip) this.I.push(at, at + 2, at + 1, at + 1, at + 2, at + 3); else this.I.push(at, at + 1, at + 2, at + 1, at + 3, at + 2); } return this;
    }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = pts[j * W + i]; let n; if (nf) n = nf(i / nu, j / nv); else { const wrap = q.wrap, a = pts[j * W + (i ? i - 1 : wrap ? nu - 1 : 0)], b = pts[j * W + (i < nu ? i + 1 : wrap ? 1 : nu)], d = pts[Math.max(0, j - 1) * W + i], e = pts[Math.min(nv, j + 1) * W + i], x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = e[0] - d[0], y2 = e[1] - d[1], z2 = e[2] - d[2]; n = norm(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2); if (q.flip) n = n.map((v) => -v); if (Math.hypot(n[0], n[1], n[2]) < 0.5) { const J = j < nv ? j + 1 : j - 1; let X = 0, Y = 0, Z = 0; for (let e = 0; e < nu; e++) { const w = pts[J * W + e]; X += w[0]; Y += w[1]; Z += w[2]; } n = norm(p[0] - X / nu, p[1] - Y / nu, p[2] - Z / nu); } } /* 收成一个尖的地方算不出朝向：背着旁边那一圈 */
      this.vert(p[0], p[1], p[2], n[0], n[1], n[2], col ? rgb(col(i / nu, j / nv)) : C, q);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * W + i, b = a + 1, d = a + W, e = d + 1; if (q.flip) this.I.push(a, d, b, b, d, e); else this.I.push(a, b, d, b, e, d); } return this;
  }
  /* 圆球；e 越小越方（0.3 左右像倒了圆角的方块）。rot 转多少 */
  ball(x, y, z, rx, ry, rz, c, q = {}) {
    const e = q.e || 1, f = q.f || q.e || 1, seg = q.seg || 14, ring = q.ring || 9, m = Aff.make(x, y, z, ...(q.rot || [])), Q = { ...q, m: q.m ? Aff.mul(q.m, m) : m, wrap: true };
    return this.grid(seg, ring, (u, v) => { const t = -u * TAU, p = (v - 0.5) * Math.PI, k = pw(cos(p), e); return [rx * k * pw(cos(t), f), ry * pw(sin(p), e), rz * k * pw(sin(t), f)]; }, c, Q, (u, v) => { const t = -u * TAU, p = (v - 0.5) * Math.PI, k = pw(Math.max(0.0001, cos(p)), 2 - e); return norm(k * pw(cos(t), 2 - f) / rx, pw(sin(p), 2 - e) / ry, k * pw(sin(t), 2 - f) / rz); });
  }
  box(x, y, z, a, b, d, c, q = {}) { return this.ball(x, y, z, a, b, d, c, { e: 0.22, seg: 12, ring: 8, ...q }); }
  /* 两点之间一根，两头圆的；r0、r1 两头多粗；flat 压扁 */
  tube(a, b, r0, r1, c, q = {}) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.01, m = Aff.limb(a, b, l), R = []; const cap = q.cap ?? 1; for (let i = 0; i <= 3; i++) { const t = -Math.PI / 2 * (1 - i / 3); R.push([cos(t) * r0, sin(t) * r0 * cap]); } for (let i = 0; i <= 3; i++) { const t = Math.PI / 2 * i / 3; R.push([cos(t) * r1, l + sin(t) * r1 * cap]); }
    return this.lathe(R, c, { seg: q.seg || 9, ...q, m: q.m ? Aff.mul(q.m, m) : m });
  }
  /* 侧面轮廓 [[半径, 高], …] 从下往上转一圈。sx、sz 压扁；wave(角度, 第几成高) 给半径再加一点；half 只转一部分 [从, 到] */
  lathe(R, c, q = {}) {
    const n = R.length - 1, sx = q.sx || 1, sz = q.sz || 1, seg = q.seg || 16, h = q.half, A = (u) => (h ? h[0] + (h[1] - h[0]) * u : u * TAU), at = (v) => R[Math.round(v * n)];
    return this.grid(seg, n, (u, v) => { const p = at(v), t = A(u), r = p[0] + (q.wave ? q.wave(t, v) : 0); return [sin(t) * r * sx, p[1] + (q.drop ? q.drop(t, v) : 0), cos(t) * r * sz]; }, c, { wrap: !h, ...q, flip: !!q.inside });
  }
  /* 一片：平面上的轮廓（逆时针），厚 t，边上倒角 b */
  slab(pts, t, c, q = {}) {
    const N = pts.length, b = Math.min(q.bevel ?? t * 0.35, t * 0.5), C = rgb(c), C2 = q.edge ? rgb(q.edge) : C, D = []; let area = 0; for (let i = 0; i < N; i++) { const a = pts[i], d = pts[(i + 1) % N]; area += a[0] * d[1] - d[0] * a[1]; } if (area < 0) pts = pts.slice().reverse();
    for (let i = 0; i < N; i++) { const a = pts[(i + N - 1) % N], p = pts[i], d = pts[(i + 1) % N]; let x = (p[1] - a[1]), y = -(p[0] - a[0]), l = Math.hypot(x, y) || 1; x /= l; y /= l; let X = (d[1] - p[1]), Y = -(d[0] - p[0]); l = Math.hypot(X, Y) || 1; X /= l; Y /= l; const n = norm(x + X, y + Y, 0); D.push([n[0], n[1]]); }
    const ring = (inset, z, nz, k, col) => { const s = this.n; for (let i = 0; i < N; i++) { const n = norm(D[i][0] * k, D[i][1] * k, nz), o = norm(D[i][0], D[i][1], Math.sign(z) * 0.55); this.vert(pts[i][0] - D[i][0] * inset, pts[i][1] - D[i][1] * inset, z, n[0], n[1], n[2], col, q, o[0], o[1], o[2]); } return s; };
    const f = ring(b * 1.3, t / 2, 1, 0, C), a0 = ring(b * 1.3, t / 2, 0.8, 0.6, C2), a1 = ring(0, t / 2 - b, 0.35, 1, C2), a2 = ring(0, -t / 2 + b, -0.35, 1, C2), a3 = ring(b * 1.3, -t / 2, -0.8, 0.6, C2), k = ring(b * 1.3, -t / 2, -1, 0, C);
    for (const [i, j, d] of ears(pts)) { this.I.push(f + i, f + j, f + d); this.I.push(k + i, k + d, k + j); } for (const [p, r] of [[a0, a1], [a1, a2], [a2, a3]]) for (let i = 0; i < N; i++) { const j = (i + 1) % N; this.I.push(p + i, r + i, p + j, p + j, r + i, r + j); } return this;
  }
  /* 弯弯的一缕：穿过这些点，每个点多粗；flat 压扁几成（头发片） */
  horn(P, r, c, q = {}) {
    const n = P.length - 1, seg = q.seg || 7, st = q.step || 3, L = n * st, flat = q.flat || 1, C = (t) => { const x = Math.min(n - 1e-6, t * n), i = Math.floor(x), k = x - i, a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(n, i + 2)]; return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * k * k + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * k * k * k)); }, Rr = (t) => { const x = Math.min(n - 1e-6, t * n), i = Math.floor(x), k = x - i; return r[i] + (r[i + 1] - r[i]) * k; };
    let up = q.up || [0, 1, 0.01]; const F = []; for (let i = 0; i <= L; i++) { const t = i / L, a = C(Math.max(0, t - 0.01)), b = C(Math.min(1, t + 0.01)), d = norm(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let s = norm(up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]); const w = norm(d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]); up = w; F.push([C(t), s, w, Math.max(0.05, Rr(t))]); }
    F.unshift([F[0][0], F[0][1], F[0][2], 0.02]); F.push([F[L + 1][0], F[L + 1][1], F[L + 1][2], 0.02]); const M = F.length - 1;
    return this.grid(seg, M, (u, v) => { const [p, s, w, R] = F[Math.round(v * M)], t = u * TAU, a = cos(t) * R, b = sin(t) * R * flat; return [p[0] + s[0] * a + w[0] * b, p[1] + s[1] * a + w[1] * b, p[2] + s[2] * a + w[2] * b]; }, c, { ...q, wrap: true }, (u, v) => { const [, s, w] = F[Math.round(v * M)], t = u * TAU, a = cos(t) * flat, b = sin(t); return norm(s[0] * a + w[0] * b, s[1] * a + w[1] * b, s[2] * a + w[2] * b); });
  }
  /* 一块布：fn(u 左右, v 上下) 给位置，两面都有 */
  sheet(fn, nu, nv, c, q = {}) { const w = q.thick || 1.2, back = q.back || c, g = (k) => (u, v) => { const p = fn(u, v), a = fn(Math.max(0, u - 0.02), v), b = fn(Math.min(1, u + 0.02), v), d = fn(u, Math.max(0, v - 0.02)), e = fn(u, Math.min(1, v + 0.02)), n = norm((b[1] - a[1]) * (e[2] - d[2]) - (b[2] - a[2]) * (e[1] - d[1]), (b[2] - a[2]) * (e[0] - d[0]) - (b[0] - a[0]) * (e[2] - d[2]), (b[0] - a[0]) * (e[1] - d[1]) - (b[1] - a[1]) * (e[0] - d[0])); return [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k]; }; this.grid(nu, nv, g(w / 2), c, q); return this.grid(nu, nv, g(-w / 2), back, { ...q, flip: true }); }
  /* 记住从这里开始的一段（墙一块一块记，打碎时单独抹掉） */
  mark() { return [this.n]; }
  done(m) { m.push(this.n); return m; }
  pack() {
    const n = this.n, buf = new ArrayBuffer(n * STRIDE), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf), P = this.P;
    for (let i = 0; i < n; i++) { const s = i * 18, o = i * STRIDE; f[i * 7] = P[s]; f[i * 7 + 1] = P[s + 1]; f[i * 7 + 2] = P[s + 2]; for (let k = 0; k < 3; k++) { b[o + 12 + k] = Math.round(P[s + 3 + k] * 127); b[o + 16 + k] = Math.round(P[s + 6 + k] * 127); u[o + 20 + k] = clamp(Math.round(P[s + 9 + k]), 0, 255); } u[o + 23] = P[s + 12]; u[o + 24] = P[s + 13]; u[o + 25] = P[s + 14]; u[o + 26] = clamp(P[s + 15], 0, 255); b[o + 15] = Math.round(P[s + 16] * 127); b[o + 19] = P[s + 17]; }
    this.data = buf; this.idx = n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I); this.count = this.I.length; this.P = this.I = null; return this;
  }
  /* 把第 a 到 b 个点压没：这一块就看不见了 */
  wipe(a, b) { const f = new Float32Array(this.data); for (let i = a; i < b; i++) { f[i * 7] = f[i * 7 + 1] = f[i * 7 + 2] = 0; } (this.dirty || (this.dirty = [])).push([a, b]); }
}
/* 把一个多边形切成三角形 */
function ears(p) {
  const I = p.map((_, i) => i), T = [], cr = (a, b, c) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]); let guard = 0;
  while (I.length > 3 && guard++ < 500) { let cut = false; for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (cr(a, b, c) <= 1e-6) continue; if (I.some((k) => k !== a && k !== b && k !== c && cr(a, b, k) >= 0 && cr(b, c, k) >= 0 && cr(c, a, k) >= 0)) continue; T.push([a, b, c]); I.splice(i, 1); cut = true; break; } if (!cut) { I.splice(0, 1); } }
  if (I.length === 3) T.push(I); return T;
}

/* ================= 着色 ================= */
const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
const SKIN = `attribute vec3 p; attribute vec4 n; attribute vec4 o; attribute vec4 c; attribute vec3 b; uniform mat4 VP; uniform vec4 B[BONES]; vec3 W, N, O;
void rig(){ int i=int(b.x*255.+.5)*3,j=int(o.w*127.+.5)*3; vec4 q=vec4(p,1.); vec4 r=mix(B[i],B[j],n.w),s=mix(B[i+1],B[j+1],n.w),t=mix(B[i+2],B[j+2],n.w); W=vec3(dot(r,q),dot(s,q),dot(t,q)); N=vec3(dot(r.xyz,n.xyz),dot(s.xyz,n.xyz),dot(t.xyz,n.xyz)); O=vec3(dot(r.xyz,o.xyz),dot(s.xyz,o.xyz),dot(t.xyz,o.xyz)); }`;
const SRC = {
  lit: [SKIN + `varying vec3 vN,vW; varying vec4 vC; varying float vG; void main(){ rig(); vN=N; vW=W; vC=c; vG=b.y; gl_Position=VP*vec4(W,1.); }`,
    HEAD + `varying vec3 vN,vW; varying vec4 vC; varying float vG; /*F0*/ uniform vec3 L,E,shade,sun; uniform vec4 T; uniform float A; uniform vec4 hole; void main(){ vec3 N=normalize(vN),V=normalize(E-vW); float d=dot(N,L),s=smoothstep(-.5,.42,d); vec3 q=vC.rgb; vec3 k=q*mix(shade,sun,s); k+=q*.1*max(N.y,0.); float f=max(dot(N,V),0.); k+=q*.07*f; k+=(q*.55+.12)*pow(1.-f,3.)*(.35+.65*s)*.55; float sp=pow(max(dot(N,normalize(L+V)),0.),26.)*vG; k+=smoothstep(.25,.55,sp)*.5*vG+.18*vG*max(N.y,0.); k=mix(k,q*1.12+.04,vC.a); k=mix(k,T.rgb,T.a); /*F1*/ float a=A; if(hole.w>0.){ float r=distance(vW.xz,hole.xy); a=mix(hole.w,1.,smoothstep(hole.z*.72,hole.z,r)); } gl_FragColor=vec4(k*a,a); }`],
  line: [SKIN + `uniform float w; varying vec4 vC; void main(){ rig(); vC=c; vec4 g=VP*vec4(W,1.); vec4 h=VP*vec4(normalize(O),0.); vec2 d=h.xy; float l=length(d); gl_Position=g; if(l>.0001){ vec4 e=VP*vec4(W+normalize(O)*w*b.z*g.w,1.); gl_Position=e; } }`,
    HEAD + `varying vec4 vC; uniform float A; uniform vec3 ink; void main(){ vec3 q=vC.rgb*.26*(1.-vC.a*.3)+ink; gl_FragColor=vec4(q*A,A); }`],
  shad: [SKIN + `uniform vec3 L; void main(){ rig(); float y=max(W.y,0.); W.xz-=L.xz/L.y*y; W.y=.7; gl_Position=VP*vec4(W,1.); }`, HEAD + `uniform vec4 K; void main(){ gl_FragColor=K; }`],
  sea: [SKIN + `varying vec3 vW; varying vec4 vC; void main(){ rig(); vW=W; vC=c; gl_Position=VP*vec4(W,1.); }`,
    HEAD + `varying vec3 vW; varying vec4 vC; /*F0*/ uniform float t; uniform vec3 deep,light; void main(){ vec2 q=vW.xz*.017; float a=sin(q.x*2.1+t*.9+sin(q.y*1.7+t*.5)*1.3)+sin(q.y*2.6-t*.7+sin(q.x*1.9-t*.4)*1.2); float r=smoothstep(1.42,1.62,a); vec3 k=mix(deep,light,.22+.1*sin(q.x+q.y+t*.4)); k=mix(k,light+.12,r*.55); float f=vC.a+.10*sin(q.x*9.+t*2.)+.08*sin(q.y*11.-t*1.6); k=mix(k,vec3(.93,.98,1.),smoothstep(.66,.74,f)*.8); /*F1*/ gl_FragColor=vec4(k,1.); }`],
  /* 光圈、扇形、烟、光、刀光都在这一个里：h.x 是哪一种 */
  fx: [`attribute vec3 p; attribute vec2 u; attribute vec4 h; attribute vec4 c; uniform mat4 VP; varying vec2 vU; varying vec4 vH,vC; void main(){ vU=u; vH=h; vC=c; gl_Position=VP*vec4(p,1.); }`,
    HEAD + `varying vec2 vU; varying vec4 vH,vC; uniform float t; void main(){ float k=floor(vH.x+.5),a=1.,r=length(vU);
if(k==1.) a=1.-smoothstep(vH.y,1.,r);
else if(k==2.){ float e=max(.012,vH.z); a=smoothstep(vH.y-e,vH.y,r)*(1.-smoothstep(1.-e,1.,r)); }
else if(k==3.){ float g=abs(atan(vU.y,vU.x)),e=vH.z; float in_=(1.-smoothstep(1.-.02,1.,r))*(1.-smoothstep(vH.y-.025/max(r,.05),vH.y,g)); float ed=max(smoothstep(1.-e,1.-e*.5,r),smoothstep(vH.y-e/max(r,.05),vH.y-e*.5/max(r,.05),g)); a=in_*(.42+.58*ed)*(.55+.45*smoothstep(0.,.35,r)); }
else if(k==4.){ vec2 q=abs(vU)*vec2(vH.y,1.); float x=max(q.x-vH.y+.9,0.); float m=max(q.y,length(vec2(x,q.y*step(.0001,x)))); m=max(q.y,x/.9*1.); a=(1.-smoothstep(.94,1.,m))*(.42+.58*smoothstep(.72,.86,m)); }
else if(k==5.){ float e=vH.z; a=smoothstep(vH.y-e,vH.y,r)*(1.-smoothstep(1.-e,1.,r)); float g=atan(vU.y,vU.x)/6.28318*vH.w+t*.6; a*=smoothstep(.0,.08,abs(fract(g)-.5)-.17); }
else if(k==6.){ float g=atan(vU.y,vU.x); float q=r*vH.y+9.*sin(g*17.+t*1.1)+6.*sin(g*31.-t*1.7); a=smoothstep(vH.y-6.,vH.y+30.,q); a*=.82+.18*sin(vU.x*vH.y*.021+t*.8)*sin(vU.y*vH.y*.024-t*.6); }
else if(k==7.){ a=(1.-smoothstep(vH.y,1.,abs(vU.y)))*(1.-smoothstep(vH.z,1.,abs(vU.x))); }
else if(k==8.){ float e=1.-r; a=smoothstep(0.,.05,e)*(.25+.75*smoothstep(.55,1.,r)); }
a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(vC.rgb*a,a); }`]
};

/* 看不见的地方变暗：照场地坐标查一张小图（1 亮、0 暗）。只有 new Stage(画布, { fog: true }) 才编进去 */
const DARK = (s) => s.replace("/*F0*/", "uniform sampler2D fog; uniform vec2 fogK;").replace("/*F1*/", "k*=mix(vec3(.4,.44,.62),vec3(1.),texture2D(fog,vW.xz*fogK.x+fogK.y).r);");
const BONES = 22;
export { BONES };
const mulM = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

/* 一堆小片（光圈、烟、刀光）：攒满一帧一次画完 */
class Batch {
  constructor(n) { this.max = n; this.f = new Float32Array(n * 10); this.u = new Uint8Array(this.f.buffer); this.n = 0; }
  v(x, y, z, a, b, k, c, h1 = 0, h2 = 0, h3 = 0) { if (this.n >= this.max) return; const i = this.n++ * 10, f = this.f; f[i] = x; f[i + 1] = y; f[i + 2] = z; f[i + 3] = a; f[i + 4] = b; f[i + 5] = k; f[i + 6] = h1; f[i + 7] = h2; f[i + 8] = h3; const j = (i + 9) * 4, u = this.u; u[j] = c[0]; u[j + 1] = c[1]; u[j + 2] = c[2]; u[j + 3] = clamp(c[3] * 255, 0, 255); }
}

export class Stage {
  constructor(canvas, q = {}) {
    this.cv = canvas; this.foggy = !!q.fog; this.fog = null; const o = { antialias: true, alpha: false, stencil: true, depth: true, powerPreference: "high-performance" }; this.gl = canvas.getContext("webgl2", o) || canvas.getContext("webgl", o); if (!this.gl) throw new Error("no-webgl");
    this.gen = 1; this.cam = { x: 0, y: 0, tile: 40, pitch: 1.0, fov: 0.46 }; this.time = 0; this.L = norm(-0.42, 1, 0.5); this.sky = [0.12, 0.11, 0.2]; this.sun = [1.0, 0.98, 0.94]; this.shade = [0.62, 0.6, 0.76]; this.ink = [0.02, 0.015, 0.05]; this.deep = [0.13, 0.42, 0.62]; this.light = [0.42, 0.78, 0.88]; this.shadowA = 0.3; this.scale = 1;
    this.solid = []; this.statics = []; this.under = new Batch(6000); this.over = new Batch(15000); this.glow = new Batch(9000); this.oneBone = Aff.id();
    this.onLost = (e) => { e.preventDefault(); this.dead = true; }; this.onBack = () => { this.gen++; this.dead = false; this.setup(); }; canvas.addEventListener("webglcontextlost", this.onLost); canvas.addEventListener("webglcontextrestored", this.onBack); this.setup();
  }
  setup() {
    const g = this.gl; this.P = {}; if (g.getExtension && !(typeof WebGL2RenderingContext !== "undefined" && g instanceof WebGL2RenderingContext)) g.getExtension("OES_element_index_uint");
    for (const k in SRC) { const p = g.createProgram(); SRC[k].forEach((s, i) => { const q = g.createShader(i ? g.FRAGMENT_SHADER : g.VERTEX_SHADER); g.shaderSource(q, (this.foggy ? DARK(s) : s).replace("BONES", BONES * 3)); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(k + (i ? " 片元 " : " 顶点 ") + g.getShaderInfoLog(q)); g.attachShader(p, q); }); ["p", "n", "o", "c", "b"].forEach((a, i) => k !== "fx" && g.bindAttribLocation(p, i, a)); if (k === "fx") ["p", "u", "h", "c"].forEach((a, i) => g.bindAttribLocation(p, i, a)); g.linkProgram(p); const U = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name.replace("[0]", ""); U[a] = g.getUniformLocation(p, a); } this.P[k] = { p, U }; }
    this.fxBuf = g.createBuffer(); this.kind = ""; if (this.foggy) { this.fogTex = g.createTexture(); this.shroud(this.fog); }
  }
  /* 换一张明暗图。f：{ data 每格 0～255, n 一边几格, size 一格多大, pad 往外多几格 }，空的就是全亮 */
  shroud(f) { const g = this.gl; this.fog = f; g.bindTexture(g.TEXTURE_2D, this.fogTex); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, f ? f.n : 1, f ? f.n : 1, 0, g.LUMINANCE, g.UNSIGNED_BYTE, f ? f.data : new Uint8Array([255])); for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b); this.fogK = f ? [1 / (f.n * f.size), f.pad / f.n] : [0, 0]; }
  drop() { this.cv.removeEventListener("webglcontextlost", this.onLost); this.cv.removeEventListener("webglcontextrestored", this.onBack); for (const m of this.used || []) if (m.vb && m.gen === this.gen) { this.gl.deleteBuffer(m.vb); this.gl.deleteBuffer(m.ib); m.vb = null; } this.used = null; this.solid = []; this.statics = []; }
  resize(w, h, dpr) { this.W = w; this.H = h; const k = dpr * this.scale, a = Math.max(2, Math.round(w * k)), b = Math.max(2, Math.round(h * k)); if (this.cv.width !== a || this.cv.height !== b) { this.cv.width = a; this.cv.height = b; } this.px = k; }

  /* 镜头：看着场地上 (x, y)，那里一格有 tile 个像素宽；pitch 往下看的角度 */
  look(x, y, tile, o = {}) {
    const c = this.cam; Object.assign(c, { x, y, tile }, o); const f = c.fov, H = this.H, W = this.W, D = 60 / tile * H / 2 / Math.tan(f / 2), py = c.pitch, ex = x, ey = (c.z || 0) + sin(py) * D, ez = y + cos(py) * D; this.eye = [ex, ey, ez]; this.D = D;
    const n = Math.max(20, D * 0.25), F = D * 3.2, q = 1 / Math.tan(f / 2), P = new Float32Array([q * H / W, 0, 0, 0, 0, q, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]);
    const s = sin(py), k = cos(py); /* 右 = (1,0,0)，上 = (0,k,-s)，后 = (0,s,k) */ this.up = [0, k, -s]; this.back = [0, s, k];
    const V = new Float32Array([1, 0, 0, 0, 0, k, s, 0, 0, -s, k, 0, -ex, -(k * ey - s * ez), -(s * ey + k * ez), 1]); this.VP = mulM(P, V); this.q = q;
  }
  /* 场地上的点在屏幕哪里：[x, y, 那里 1 单位多少像素] */
  screen(x, y, z = 0) { const e = this.eye, dx = x - e[0], dy = z - e[1], dz = y - e[2], u = this.up, b = this.back, w = -(dx * b[0] + dy * b[1] + dz * b[2]), k = this.q * this.H / 2 / Math.max(1, w); return [this.W / 2 + dx * k, this.H / 2 - (dy * u[1] + dz * u[2]) * k, k]; }
  /* 屏幕上的点落在地面（高 z）哪里 */
  ground(sx, sy, z = 0) { const k = this.q * this.H / 2, a = (sx - this.W / 2) / k, b = (this.H / 2 - sy) / k, u = this.up, q = this.back, d = [a, b * u[1] - q[1], b * u[2] - q[2]], t = (z - this.eye[1]) / Math.min(-0.02, d[1]); return [this.eye[0] + d[0] * t, this.eye[2] + d[2] * t]; }

  use(k) { if (this.kind === k) return this.P[k].U; const g = this.gl, P = this.P[k]; this.kind = k; g.useProgram(P.p); const U = P.U; g.uniformMatrix4fv(U.VP, false, this.VP); if (U.L) g.uniform3fv(U.L, this.L); if (U.E) g.uniform3fv(U.E, this.eye); if (U.shade) g.uniform3fv(U.shade, this.shade); if (U.sun) g.uniform3fv(U.sun, this.sun); if (U.t) g.uniform1f(U.t, this.time); if (U.ink) g.uniform3fv(U.ink, this.ink); if (U.hole) g.uniform4f(U.hole, 0, 0, 0, 0); if (U.fog) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.fogTex); g.uniform1i(U.fog, 0); g.uniform2fv(U.fogK, this.fogK); } if (U.deep) { g.uniform3fv(U.deep, this.deep); g.uniform3fv(U.light, this.light); } return U; }
  bind(m) {
    const g = this.gl; if (!m.vb || m.gen !== this.gen || m.owner !== this) { m.vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, m.vb); g.bufferData(g.ARRAY_BUFFER, m.data, g.STATIC_DRAW); m.ib = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.idx, g.STATIC_DRAW); m.gen = this.gen; m.owner = this; m.dirty = null; (this.used || (this.used = new Set())).add(m); this.last = null; }
    if (this.last === m && !m.dirty) return; g.bindBuffer(g.ARRAY_BUFFER, m.vb); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.ib); if (m.dirty) { for (const [a, b] of m.dirty) g.bufferSubData(g.ARRAY_BUFFER, a * STRIDE, new Uint8Array(m.data, a * STRIDE, (b - a) * STRIDE)); m.dirty = null; }
    for (let i = 0; i < 5; i++) g.enableVertexAttribArray(i); g.vertexAttribPointer(0, 3, g.FLOAT, false, STRIDE, 0); g.vertexAttribPointer(1, 4, g.BYTE, true, STRIDE, 12); g.vertexAttribPointer(2, 4, g.BYTE, true, STRIDE, 16); g.vertexAttribPointer(3, 4, g.UNSIGNED_BYTE, true, STRIDE, 20); g.vertexAttribPointer(4, 3, g.UNSIGNED_BYTE, true, STRIDE, 24); this.last = m;
  }
  /* 不要的模型（上一局的场地）：把显卡里那份删掉 */
  free(m) { if (!m || !m.vb || m.owner !== this) return; if (m.gen === this.gen) { this.gl.deleteBuffer(m.vb); this.gl.deleteBuffer(m.ib); } m.vb = null; this.used.delete(m); if (this.last === m) this.last = null; }
  go(m) { const g = this.gl, w = m.idx instanceof Uint32Array, T = w ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, b = w ? 4 : 2; if (m.parts) for (const [a, n] of m.parts) g.drawElements(g.TRIANGLES, n, T, a * b); else if (m.count) g.drawElements(g.TRIANGLES, m.count, T, 0); } /* parts：只画这几段（场地） */

  /* 排队画一个会动的东西。bones：骨头（没有就写一个 Aff）；o：flash [r,g,b,a] 盖一层颜色、alpha、line 描边多粗（0 不描）、shadow 有没有影子 */
  add(m, bones, o = {}) { this.solid.push({ m, B: bones, flash: o.flash || null, alpha: o.alpha ?? 1, line: o.line ?? 1, shadow: o.shadow !== false }); }

  /* 画一帧。S：{ ground, sea, wall, bush, deco } 不动的几块，hole：草丛哪里变透明 [x, y, 半径, 透明度] */
  render(S) {
    if (this.dead) return; const g = this.gl; this.kind = ""; this.last = null; g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(this.sky[0], this.sky[1], this.sky[2], 1); g.clearStencil(0); g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.depthMask(true); g.colorMask(true, true, true, true); g.disable(g.BLEND); g.disable(g.STENCIL_TEST); g.depthFunc(g.LEQUAL); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT);
    const one = this.oneBone, still = (k, m) => { const U = this.use(k); g.uniform4fv(U.B, one); if (U.T) g.uniform4f(U.T, 0, 0, 0, 0); if (U.A) g.uniform1f(U.A, 1); if (U.w) g.uniform1f(U.w, this.lineW(1)); this.bind(m); this.go(m); }, bones = (U, B) => { g.uniform4fv(U.B, B); };
    if (S.ground) still("lit", S.ground); if (S.sea) still("sea", S.sea);
    /* 影子：压扁在地上，用模板保证叠在一起也不会更黑 */
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.enable(g.STENCIL_TEST); g.stencilFunc(g.EQUAL, 0, 255); g.stencilOp(g.KEEP, g.KEEP, g.INCR); g.disable(g.CULL_FACE);
    { const U = this.use("shad"), a = this.shadowA; g.uniform4f(U.K, 0.03 * a, 0.02 * a, 0.1 * a, a); for (const m of S.lite ? [S.wall] : [S.wall, S.deco, S.bush]) if (m) { g.uniform4fv(U.B, one); this.bind(m); this.go(m); } for (const s of this.solid) if (s.shadow && s.alpha > 0.5) { bones(U, s.B); this.bind(s.m); this.go(s.m); } }
    g.disable(g.STENCIL_TEST); this.flush(this.under); g.enable(g.CULL_FACE); g.depthMask(true); g.disable(g.BLEND);
    for (const m of [S.wall, S.deco]) if (m) still("lit", m);
    g.cullFace(g.FRONT); for (const m of S.lite ? [S.wall] : [S.wall, S.deco]) if (m) still("line", m); g.cullFace(g.BACK);
    /* 人和东西 */
    const L = this.solid.filter((s) => s.alpha >= 0.99), T = this.solid.filter((s) => s.alpha < 0.99); { const U = this.use("lit"); g.uniform1f(U.A, 1); for (const s of L) { bones(U, s.B); const f = s.flash; g.uniform4f(U.T, f ? f[0] : 0, f ? f[1] : 0, f ? f[2] : 0, f ? f[3] : 0); this.bind(s.m); this.go(s.m); } }
    { const U = this.use("line"); g.cullFace(g.FRONT); g.uniform1f(U.A, 1); for (const s of L) if (s.line > 0) { bones(U, s.B); g.uniform1f(U.w, this.lineW(s.line)); this.bind(s.m); this.go(s.m); } g.cullFace(g.BACK); }
    if (S.bush) this.veil(S.bush, one, 1, S.hole, true); for (const s of T) this.veil(s.m, s.B, s.alpha, null, s.line > 0, s.flash);
    g.enable(g.BLEND); g.depthMask(false); g.disable(g.CULL_FACE); this.flush(this.over); g.blendFunc(g.ONE, g.ONE); this.flush(this.glow); g.depthMask(true); g.disable(g.BLEND); this.solid.length = 0;
  }
  lineW(k) { return k * 0.0021 / this.q * (this.H < 500 ? 1.25 : 1); }
  /* 半透明的整个模型：先只写深度，再上色，里面的东西就不会透出来 */
  veil(m, B, a, hole, line, flash) {
    const g = this.gl, U = this.use("lit"); g.uniform4fv(U.B, B); g.uniform4f(U.T, flash ? flash[0] : 0, flash ? flash[1] : 0, flash ? flash[2] : 0, flash ? flash[3] : 0); g.uniform1f(U.A, a); this.bind(m);
    if (hole || a < 0.99) { g.colorMask(false, false, false, false); this.go(m); g.colorMask(true, true, true, true); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); if (hole) g.uniform4f(U.hole, hole[0], hole[1], hole[2], hole[3]); this.go(m); if (hole) g.uniform4f(U.hole, 0, 0, 0, 0); g.disable(g.BLEND); } else { this.go(m); }
    if (line && a >= 0.99 && !hole) { const V = this.use("line"); g.uniform4fv(V.B, B); g.uniform1f(V.A, 1); g.uniform1f(V.w, this.lineW(1)); g.cullFace(g.FRONT); this.bind(m); this.go(m); g.cullFace(g.BACK); }
  }
  flush(b) {
    const g = this.gl; if (!b.n) return; this.use("fx"); this.last = null; g.bindBuffer(g.ARRAY_BUFFER, this.fxBuf); g.bufferData(g.ARRAY_BUFFER, b.f.subarray(0, b.n * 10), g.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i); g.disableVertexAttribArray(4); g.vertexAttribPointer(0, 3, g.FLOAT, false, 40, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 40, 12); g.vertexAttribPointer(2, 4, g.FLOAT, false, 40, 20); g.vertexAttribPointer(3, 4, g.UNSIGNED_BYTE, true, 40, 36); g.drawArrays(g.TRIANGLES, 0, b.n); b.n = 0;
  }

  /* ================= 小片：光圈、扇形、烟、光 =================
     c 是 [r, g, b, 透明度]（0～255 和 0～1）。under 画在脚下，over 画在人上面，glow 是发亮的（叠加） */
  /* 平放在地上的一块：中心 (x, y)、高 z、半长 a、半宽 b、转 r */
  flat(B, x, y, z, a, b, r, k, c, h1, h2, h3) { const p = cos(r), q = sin(r), X = (u, v) => x + p * a * u - q * b * v, Y = (u, v) => y + q * a * u + p * b * v; for (const [u, v] of QUAD) B.v(X(u, v), z, Y(u, v), u, v, k, c, h1, h2, h3); }
  disc(x, y, r, c, soft = 0.92, z = 1.2, B = this.under) { this.flat(B, x, y, z, r, r, 0, 1, c, soft); }
  hoop(x, y, r, w, c, z = 1.4, B = this.under, soft = 0.03) { if (r > 1) this.flat(B, x, y, z, r, r, 0, 2, c, Math.max(0, 1 - w / r), soft); }
  dash(x, y, r, w, n, c, z = 1.6, B = this.under) { this.flat(B, x, y, z, r, r, 0, 5, c, 1 - w / r, 0.03, n); }
  fan(x, y, r, a, half, c, z = 1.3, B = this.under) { this.flat(B, x, y, z, r, r, a, 3, c, half, 0.045); }
  lane(x, y, a, d0, d1, w, c, z = 1.3, B = this.under) { const l = (d1 - d0) / 2, m = (d0 + d1) / 2; this.flat(B, x + cos(a) * m, y + sin(a) * m, z, l, w, a, 4, c, l / w); }
  /* 总是正对着镜头的一团：高 z；k 软到哪里 */
  puff(x, y, z, r, c, soft = 0.1, B = this.over, sq = 1) { const u = this.up; for (const [a, b] of QUAD) B.v(x + a * r, z + b * r * sq * u[1], y + b * r * sq * u[2], a, b, 1, c, soft); }
  halo(x, y, z, r, w, c, B = this.over) { const u = this.up; for (const [a, b] of QUAD) B.v(x + a * r, z + b * r * u[1], y + b * r * u[2], a, b, 2, c, 1 - w / r, 0.05); }
  bubble(x, y, z, r, c, B = this.over) { const u = this.up; for (const [a, b] of QUAD) B.v(x + a * r, z + b * r * u[1], y + b * r * u[2], a, b, 8, c); }
  /* 一条带子：点 [x, y, z, 半宽, 透明度]，正对镜头 */
  ribbon(P, c, B = this.glow, soft = 0) { const u = this.up; for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1], X = q[0] - p[0], Yu = (q[2] - p[2]) * u[1] + (q[1] - p[1]) * u[2], l = Math.hypot(X, Yu) || 1, nx = -Yu / l, nu = X / l, at = (s, e) => [s[0] + nx * s[3] * e, s[2] + nu * u[1] * s[3] * e, s[1] + nu * u[2] * s[3] * e], a = at(p, 1), b = at(p, -1), d = at(q, 1), e = at(q, -1), c0 = [c[0], c[1], c[2], c[3] * p[4]], c1 = [c[0], c[1], c[2], c[3] * q[4]], k = soft ? 7 : 0; B.v(...a, 0, 1, k, c0, soft, 2); B.v(...b, 0, -1, k, c0, soft, 2); B.v(...d, 0, 1, k, c1, soft, 2); B.v(...d, 0, 1, k, c1, soft, 2); B.v(...b, 0, -1, k, c0, soft, 2); B.v(...e, 0, -1, k, c1, soft, 2); } }
  tri(a, b, d, c, B = this.over, c1 = c, c2 = c) { B.v(a[0], a[2], a[1], 0, 0, 0, c); B.v(b[0], b[2], b[1], 0, 0, 0, c1); B.v(d[0], d[2], d[1], 0, 0, 0, c2); }
}
const QUAD = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
/* 模型摆到场地上：站在 (x, y)、离地 z、面朝角度 a（场地里的角度）、放大 s */
export const place = (x, y, z, a, s = 1, tilt = 0, roll = 0, o) => Aff.make(x, z, y, tilt, Math.PI / 2 - a, roll, s, s, s, o);
