/* 长夜乱斗怎么画（2026-12-26）：镜头、场地、小人、特效，还有上面一层的血条和分数。规则在 brawl.js，这里只看，不改场上的东西。
   两张画布叠着：下面一张是 3D（brawl-gl.js 的 Stage，整个页面只开一张，大厅和结算也用它），上面一张是 2D（字、血条、分数）。
   手机跟不上的时候自己降画质：先把 3D 画布变小，再少描一点边（grade）。 */
import { Stage, Aff, place } from "./brawl-gl.js?v=1798783040";
import { Figure, flagCuts } from "./brawl-men.js?v=1798783040";
import { TILE, buildMap, props } from "./brawl-map.js?v=1798783040";
import * as F from "./brawl-fx.js?v=1798783040";

const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, rand = (a, b) => a + Math.random() * (b - a), { ink } = F;
const SANS = `"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif`;
const BIG = 1.24; /* 小人画多大（打得到的范围不跟着变） */
export const BLUE = "#3f9bff", RED = "#ff5548", MINE = "#4be06a", GOLD = "#ffd24a";

/* ================= 共用的 3D 画布 ================= */
let stage = null, grade = 0; const GRADES = [1, 0.8, 0.66, 0.52];
/* 放到 before 这个元素前面（也就是它下面一层）。浏览器开不了 3D 就抛错 no-webgl */
export function openStage(before, q) { if (!stage && !before) return null; if (!stage) { const cv = document.createElement("canvas"); cv.className = "brawl-gl"; stage = new Stage(cv, q); } if (before && stage.cv.nextSibling !== before) before.parentNode.insertBefore(stage.cv, before); return stage; }
/* 离开长夜乱斗：显卡里的东西全还回去 */
export function closeStage() { if (!stage) return; const s = stage; stage = null; s.drop(); const x = s.gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); s.cv.remove(); }
export const sizeStage = (W, H) => { stage.scale = GRADES[grade]; stage.resize(W, H, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3.4e6 / Math.max(1, W * H)))); };
/* 每帧量一下快不快，连着慢就降一档。返回 true = 刚降了，画布大小要重算 */
export const pace = () => { let n = 0, sum = 0, warm = 0; return (dt) => { if (dt > 0.18 || dt <= 0) { n = sum = 0; return false; } if (warm < 40) { warm++; return false; } n++; sum += dt; if (n < 50) return false; const slow = sum / n > 1 / 40; n = sum = 0; if (!slow || grade >= GRADES.length - 1) return false; grade++; warm = 10; return true; }; };
export const lite = () => grade >= 2;

/* ================= 上面一层的字 ================= */
/* 描黑边的字：血条、分数、伤害都用它 */
export const word = (g, t, x, y, size, c, align = "center", w = 900, edge = 0.24) => { g.font = `${w} ${size}px ${SANS}`; g.textAlign = align; g.lineJoin = "round"; g.lineWidth = Math.max(2.4, size * edge); g.strokeStyle = "rgba(18,12,34,.92)"; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
const pill = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/* 名字每帧都一样，画一次存起来 */
const labels = new Map(); let labelK = 0;
export function label(g, t, x, y, size, c, k) { if (labelK !== k) { labels.clear(); labelK = k; } const key = t + size + c; let q = labels.get(key); if (!q) { const cv = document.createElement("canvas"), p = cv.getContext("2d"); p.font = `900 ${size}px ${SANS}`; const w = Math.ceil(p.measureText(t).width + 8), h = Math.ceil(size * 1.6); cv.width = w * k; cv.height = h * k; p.scale(k, k); word(p, t, w / 2, size * 1.14, size, c); q = { cv, w, h }; if (labels.size > 120) labels.clear(); labels.set(key, q); } g.drawImage(q.cv, x - q.w / 2, y - size * 1.14, q.w, q.h); }
/* 小图标：源晶、灯、火苗 */
const gemIcon = (g, x, y, s) => { g.lineWidth = s * 0.22; g.strokeStyle = "rgba(18,12,34,.92)"; g.lineJoin = "round"; const p = [[0, -1], [0.8, -0.35], [0.8, 0.3], [0, 1], [-0.8, 0.3], [-0.8, -0.35]]; g.beginPath(); p.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](x + a * s, y + b * s)); g.closePath(); g.stroke(); g.fillStyle = "#b45cff"; g.fill(); g.fillStyle = "#e6b8ff"; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.8, y - s * 0.35); g.lineTo(x, y - s * 0.05); g.lineTo(x - s * 0.8, y - s * 0.35); g.closePath(); g.fill(); };
const fireIcon = (g, x, y, s) => { g.lineWidth = s * 0.3; g.strokeStyle = "rgba(18,12,34,.92)"; g.lineJoin = "round"; for (const [k, c] of [[1, "#ff8a2a"], [0.55, "#ffe28a"]]) { g.beginPath(); g.moveTo(x, y - s * k + (1 - k) * s * 0.5); g.quadraticCurveTo(x + s * 0.95 * k, y + s * 0.1, x + s * 0.5 * k, y + s * 0.72); g.quadraticCurveTo(x, y + s * 1.05, x - s * 0.5 * k, y + s * 0.72); g.quadraticCurveTo(x - s * 0.95 * k, y + s * 0.1, x, y - s * k + (1 - k) * s * 0.5); if (k === 1) g.stroke(); g.fillStyle = c; g.fill(); } };
const lampIcon = (g, x, y, s, c) => { g.lineWidth = s * 0.26; g.strokeStyle = "rgba(18,12,34,.92)"; g.lineJoin = "round"; g.beginPath(); g.moveTo(x - s * 0.8, y - s * 0.35); g.lineTo(x, y - s); g.lineTo(x + s * 0.8, y - s * 0.35); g.lineTo(x + s * 0.55, y + s * 0.8); g.lineTo(x - s * 0.55, y + s * 0.8); g.closePath(); g.stroke(); g.fillStyle = c; g.fill(); g.fillStyle = "#fff3c4"; g.fillRect(x - s * 0.32, y - s * 0.22, s * 0.64, s * 0.76); };

/* ================= 一局的画面 ================= */
export function makeView(canvas, o) {
  /* o：{ E 工具箱, me() 我, shown(u) 这个人看不看得见, aimFrom 往哪瞄, input 鼠标在哪, touch, auto } */
  const { E, me, shown } = o, ctx = canvas.getContext("2d"), P = props(), G = openStage(canvas), beat = pace(); let W = 1, H = 1, K = 1, B = null, S = null, figs = [], looks = [], broke = 0, time = 0, snap = true, tile = 40, vis = [0, 0, 0, 0], roll = [], keep = false; const cam = { x: 0, y: 0, z: 1 };
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W = w; H = h; K = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(W * K); canvas.height = Math.round(H * K); sizeStage(W, H); };
  const free = () => { if (B) for (const k of ["ground", "sea", "wall", "bush", "deco"]) if (B[k]) G.free(B[k]); B = null; };
  function enter(s) { free(); S = s; B = buildMap(S.M); const C = B.C; G.deep = C.deep; G.light = C.light; G.sky = C.sky; G.sun = C.sun; G.shade = C.shade; figs = S.units.map((u) => new Figure(u.char.id, u.skin)); looks = S.units.map(() => ({ a: 1, num: 0 })); broke = 0; roll = []; snap = true; resize(); }

  /* 镜头跟着我：不照到场地外面太多；场地比屏幕窄就放正中间 */
  function camera(dt) {
    const u = S.eye || me(), tall = H > W; tile = tall ? clamp(W / 11.5, 30, 62) : clamp(W / 25, 33, 62); let x = u.x, y = u.y; const A = S.aim;
    if (A && A.vec) { x += clamp(A.vec[0] * 0.16, -80, 80); y += clamp(A.vec[1] * 0.16, -80, 80); } else if (o.input.mouse && !o.touch && !S.eye && !o.auto && !u.dead) { x += clamp((o.input.mouse[0] - W / 2) * 0.16, -80, 80); y += clamp((o.input.mouse[1] - H / 2) * 0.2, -70, 70); }
    if (S.ball && S.halt > 0) { x = S.ball.x; y = S.ball.y; } cam.z += ((S.wait > 1.2 ? 0.86 : S.halt > 0 ? 1.12 : 1) - cam.z) * Math.min(1, dt * 3.4); if (snap) { cam.x = x; cam.y = y; cam.z = S.wait > 1.2 ? 0.86 : 1; snap = false; } const k = 1 - Math.exp(-(S.eye || S.halt > 0 ? 4 : 10) * dt); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
    const t = tile * cam.z, up = tall && o.touch ? H * 0.06 / t * TILE : 0, opt = { pitch: tall ? 1.02 : 0.95, fov: 0.46, z: 0 }; G.look(0, 0, t, opt); const T = G.ground(W / 2, 0)[1], L = G.ground(W / 2, H)[1], hw = W / 2 / t * TILE, M = S.M, m = TILE * 1.6, fit = (v, a, b) => (a > b ? (a + b) / 2 : clamp(v, a, b)), sh = S.shake > 0.3 ? S.shake * 0.9 : 0;
    const X = fit(cam.x, hw - m, M.w - hw + m), Y = fit(cam.y + up, -T - m * 1.3, M.h - L + (o.touch ? TILE * (tall ? 5.2 : 3.2) : m * 1.2)); G.look(X + rand(-sh, sh), Y + rand(-sh, sh), t, opt); vis = [G.ground(0, 0)[0] - 60, Y + T - 60, G.ground(W, 0)[0] + 60, Y + L + 110];
  }
  const seen = (x, y, r = 60) => x > vis[0] - r && x < vis[2] + r && y > vis[1] - r && y < vis[3] + r;
  const ringOf = (u) => (u.me ? MINE : u.team === me().team ? BLUE : RED);

  /* ---------- 3D 这一层 ---------- */
  function person(u, i, dt) {
    const f = figs[i], q = looks[i], hid = !u.dead && !shown(u); q.a += ((hid ? 0 : 1) - q.a) * Math.min(1, dt * 12); if (u.dead && u.deadT > 0.9) { q.a = 0; return; }
    const out = u.emergeT > 0 ? u.emergeT / 0.2 : 0, king = u.kingT > 0; f.empty = !!u.cane || !!(u.k.needle && !u.k.needle.gone); f.away = !!u.k.flag; const on = q.a > 0.04 && !u.dive && (seen(u.x, u.y, 90) || u.me);
    f.step(dt, { x: u.x, y: u.y, z: u.z - 58 * out, ang: u.ang, vx: u.vx, vy: u.vy, act: u.act, hold: S.over && S.over.win > 0 && (u.me || u.team === me().team) && !u.dead && S.over.t > 0.3 ? "win" : u.guardT > 0 || (u.run && u.run.o.hold === "guard") ? "guard" : u.run ? "dash" : null, hurt: clamp(u.flashT * 9, 0, 1), stun: u.stunT > 0, ko: u.dead ? clamp(u.deadT / 0.9, 0, 1) : 0, scale: BIG * (king ? 1.14 : 1), look: 0.2 });
    u.hand = [f.grip[0], f.grip[2], f.grip[1]]; if (!on) return; const t = time, x = u.x, y = u.y;
    if (!u.dead) {
      const c = ringOf(u), r = u.me ? 28 : 26; G.disc(x, y, r, ink(c, 0.22 * q.a)); G.hoop(x, y, r, u.me ? 4 : 3.4, ink(c, 0.95 * q.a)); if (u.me && u.charge >= u.K.need && !(u.sealT > 0)) { G.dash(x, y, 35, 5, 9, ink(GOLD, 0.75 + 0.25 * sin(t * 8))); G.disc(x, y, 40, ink(GOLD, 0.2), 0); }
      const c2 = u.K.aura && u.K.aura(u, S.time); if (c2) { G.puff(f.tip[0], f.tip[2], f.tip[1], 17 + 3 * sin(t * 11), ink(c2, 0.6 * q.a), 0, G.glow); G.hoop(x, y, 33, 3, ink(c2, (0.45 + 0.3 * sin(t * 9)) * q.a)); }
      if (u.armorT > 0 || u.lockT > 0) F.ring(G, x, y, 28, 0, 62, ink(u.lockT > 0 ? "#c3e9ff" : "#ffd9a0", 0.4), ink("#ffffff", 0)); if (u.safeT > 0.05) { G.bubble(x, y, 42, 54, ink("#9fe0ff", Math.min(0.75, u.safeT))); }
      if (u.shield > 0) { if (u.shieldKind === "robe") patches(u, t); else G.bubble(x, y, 40, 52, ink("#ffe9a0", 0.35 + 0.4 * clamp(u.shield / (u.max * 0.3), 0, 1))); } if (u.guardT > 0) F.rampart(G, x, y, u.guardA, t, Math.min(1, u.guardT * 4)); else if (u.run && u.run.o.guard) F.rampart(G, x, y, u.run.a, t, 0.8);
      if (king) F.put(G, "crown", x, y, 104 + 2 * sin(t * 4), t * 1.4, 1.05); if (u.rockT > 0) F.put(G, "shell", x, y, 0, 1.2, 1.2 * Math.min(1, (2.05 - u.rockT) * 9)); if (u.burnT > 0) F.flame(G, x - 6, y + 8, 6, 26, t + i, 0.8); if (u.rideT > 0) F.leaves(G, x, y, 40, 0.32 + 0.2 * sin(t), 7, t * 9);
      if (u.stunT > 0) for (let j = 0; j < 3; j++) { const a = t * 6 + j * TAU / 3; G.puff(x + cos(a) * 21, y + sin(a) * 16, 92, 6, ink(u.laughT > 0 ? "#fff0a0" : GOLD, 1), 0.6); } if (u.slowT > 0.05) G.hoop(x, y, 22, 5, ink("#8ab8ff", 0.6)); if (u.sealT > 0) G.dash(x, y, 31, 3, 6, ink("#d9a8ff", 0.9)); if (u.spare) for (const s of [0, Math.PI]) G.puff(x + cos(t * 2 + s) * 24, y + sin(t * 2 + s) * 24, 40, 6, ink("#8fd0ff", 0.9), 0.2, G.glow);
    }
    const fl = u.flashT > 0 ? [1, 1, 1, 0.7] : u.burnT > 0 ? [1, 0.45, 0.1, 0.18] : u.rageT > 0 ? [1, 0.75, 0.2, 0.2] : u.slowT > 0.05 ? [0.45, 0.6, 1, 0.22] : null; if (!(u.rockT > 0 && u.rockT < 1.92)) G.add(f.mesh, f.B, { flash: fl, alpha: q.a > 0.97 ? 1 : q.a, shadow: q.a > 0.6 }); if (f.cloth && !u.dead) flagCuts(f, G, u.k.n, q.a, u.k.sayT > 0);
  }
  /* 普利斯的百衲衣：一圈拼布绕着身体 */
  function patches(u, t) { const C = ["#f0c85a", "#7fb0e8", "#e08a9a", "#8fd08a", "#c8a0e0"], k = 0.45 + 0.5 * clamp(u.shield / (u.max * 0.3), 0, 1); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 0.9, z = 20 + 26 * ((i * 2) % 3) / 2 + 3 * sin(t * 3 + i), X = u.x + cos(a) * 36, Y = u.y + sin(a) * 36, tx = -sin(a) * 9, ty = cos(a) * 9, c = ink(C[i % 5], k); G.tri([X - tx, Y - ty, z - 9], [X + tx, Y + ty, z - 9], [X + tx, Y + ty, z + 9], c); G.tri([X - tx, Y - ty, z - 9], [X + tx, Y + ty, z + 9], [X - tx, Y - ty, z + 9], c); } }
  function things(dt) {
    const t = time, M = S.M, wob = (p) => (p.shakeT > 0 ? sin(p.shakeT * 95) * 3.4 : 0);
    if (S.team) for (const s of M.spawns) if (seen(s.x, s.y)) G.add(P["pad" + (s.Y > M.H / 2 ? 0 : 1)], place(s.x, s.y, 0, 0), { shadow: false });
    for (const g of M.goals) G.add(P["goal" + g.team], place((g.x0 + g.x1) / 2, g.y, 0, g.team ? Math.PI / 2 : -Math.PI / 2));
    for (const p of S.props) { if (!seen(p.x, p.y, 90)) continue; const fl = p.shakeT > 0.05 ? [1, 1, 1, 0.55] : null; if (p.kind === "crate") G.add(P.crate, place(p.x + wob(p), p.y, 0, Math.PI / 2), { flash: fl }); else { G.add(P["safe" + p.team], place(p.x + wob(p), p.y, 0, Math.PI / 2), { flash: fl }); const c = p.team === me().team ? BLUE : RED; G.disc(p.x, p.y, 96, ink(c, 0.2 + 0.05 * sin(t * 3)), 0); G.puff(p.x, p.y, 42, 52 + 4 * sin(t * 5), ink("#ffdc8a", 0.3), 0, G.glow); if (p.hp < p.max * 0.35) F.flame(G, p.x + 16, p.y + 12, 58, 30, t); } }
    for (const i of S.items) { if (!seen(i.x, i.y)) continue; const c = i.kind === "med" ? "#ff7a8a" : i.kind === "star" ? "#7fc4ff" : i.kind === "gem" ? "#c070ff" : GOLD, z = i.z + 4 + 3 * sin(t * 3 + i.ph); G.disc(i.x, i.y, 24, ink(c, 0.42), 0); G.hoop(i.x, i.y, 17 + 2 * sin(t * 4 + i.ph), 2.6, ink(c, 0.8)); G.add(P[i.kind], place(i.x, i.y, z, t * 1.6 + i.ph, 1.12)); }
    if (S.ball) { const b = S.ball, v = Math.hypot(b.vx, b.vy); if (dt > 0) { roll.push([b.x, b.y, b.z]); if (roll.length > 11) roll.shift(); } if (!b.by) { G.hoop(b.x, b.y, 24 + 3 * sin(t * 6), 3.4, ink("#ffffff", 0.85)); if (v > 330) { F.trail(G, roll, 15, GOLD, 0.8); F.trail(G, roll, 6, "#ffffff", 0.8); } } if (b.hot > 0 && v > 700) F.flame(G, b.x, b.y, b.z - 6, 24, t); G.add(P.ball, Aff.make(b.x, b.z, b.y, b.roll, Math.PI / 2 - b.turn, 0)); }
    for (const m of S.minions) { if (!seen(m.x, m.y) || (m.owner.bush && !shown(m.owner))) continue; const k = m.ko ? Math.max(0.01, 1 - m.dieT / 0.4) : clamp(1 - m.spawn / 0.35, 0.05, 1), sw = m.swing >= 0 ? sin(clamp(m.swing / 0.4, 0, 1) * Math.PI) : 0, c = m.traitor ? "#c04aff" : ringOf(m.owner); G.hoop(m.x, m.y, 15, 2.8, ink(c, 0.85)); G.add(P.wisp, place(m.x + cos(m.ang) * 12 * sw, m.y + sin(m.ang) * 12 * sw, 4 + 3 * Math.abs(sin(t * 8 + m.bob)), m.ang, k * (m.owner.kingT > 0 ? 1.25 : 1.05), 0.5 * sw), { flash: m.flashT > 0 ? [1, 1, 1, 0.8] : m.traitor ? [0.8, 0.2, 1, 0.4] : m.owner.kingT > 0 ? [1, 0.8, 0.2, 0.3] : null }); }
    for (const u of S.units) { if (u.cane && !u.dead) { const c = u.cane, k = Math.min(1, c.age * 6, c.t * 3); G.disc(c.x, c.y, 34, ink(GOLD, 0.3 * k), 0); if (!c.used && u.me) G.dash(c.x, c.y, 30, 3, 8, ink(GOLD, 0.8 * k)); F.put(G, "cane", c.x, c.y, 2 * Math.abs(sin(t * 3)), c.ang, 1.12 * k); } if (u.dive && (u.me || shown(u) || u.team === me().team || E.dist(u, me()) < 420)) { G.add(P.mound, place(u.x, u.y, 0, t * 5, 0.95 + 0.07 * sin(t * 30))); G.hoop(u.x, u.y, 28, 3, ink(ringOf(u), 0.6)); } }
  }
  function effects() {
    for (const z of S.zones) if (seen(z.x, z.y, z.r)) z.draw(G, z);
    for (const q of S.fx) q.draw(G, clamp(q.age / q.t, 0, 1));
    for (const s of S.shots) { if (!seen(s.x, s.y, 140) || !s.draw) continue; G.disc(s.x, s.y, s.w ? s.w * 0.9 : 11, [14, 8, 34, s.w ? 0.12 : 0.26], 0.3); s.draw(G, s, s.home2 ? 1 : clamp(Math.min(s.d / 26 + 0.3, (s.range - s.d) / 60), 0, 1)); }
    for (const p of S.parts) { const k = p.life / p.T; if (p.puff) G.puff(p.x, p.y, p.z, p.r * (1.7 - 0.7 * k), ink(p.c, 0.62 * k), 0.3); else G.puff(p.x, p.y, p.z, p.r * Math.min(1, k * 1.8), ink(p.c, 1), 0.72); }
  }
  /* 长夜之雾：一格一团，慢慢翻滚；下一圈要被吞掉的地方先发暗 */
  function mist() {
    const Q = S.fog, M = S.M; if (!Q) return; const t = time, soon = Q.on ? clamp((1.6 - Q.next) / 1.6, 0, 1) : clamp((5 - Q.next) / 5, 0, 1), x0 = Math.floor(vis[0] / TILE), x1 = Math.ceil(vis[2] / TILE), y0 = Math.floor(vis[1] / TILE), y1 = Math.ceil(vis[3] / TILE), n = Q.on ? Q.grow : 0;
    const inn = (X, Y, d) => X >= Q.L + d && Y >= Q.T + d && X < M.W - Q.R - d && Y < M.H - Q.B - d, big = lite() ? 1 : 0;
    for (let Y = Math.max(-3, y0); Y < Math.min(M.H + 3, y1); Y++) for (let X = Math.max(-3, x0); X < Math.min(M.W + 3, x1); X++) {
      const cx = X * TILE + 30, cy = Y * TILE + 30; if (inn(X, Y, 0)) { if (soon > 0 && !inn(X, Y, 1) && Q.next < 90) G.flat(G.under, cx, cy, 1.5, 31, 31, 0, 7, [150, 70, 230, 0.34 * soon * (0.75 + 0.25 * sin(t * 9))], 0.98, 0.98); continue; } if (!Q.on) continue;
      const edge = inn(X, Y, -1), k = edge ? n : 1, h = (X * 37 + Y * 91) % 17, w = sin(t * 0.8 + h) * 9, v = cos(t * 0.7 + h * 1.7) * 7; G.flat(G.under, cx, cy, 1.6, 31, 31, 0, 7, [74, 30, 130, 0.62 * k], 0.98, 0.98); if (big && (X + Y) & 1) continue; G.puff(cx + w, cy + v, 24 + v, (50 + (h % 5) * 3) * (0.5 + 0.5 * k), [126 + (h % 4) * 12, 74, 208, 0.42 * k], 0.12); if (edge) G.puff(cx - w, cy + 14, 14, 34 * k, [186, 130, 255, 0.4 * k], 0.1);
    }
  }
  /* 瞄准的时候地上画出打得到的范围；碰到墙就断在墙那里 */
  function aim() {
    const u = me(), A = S.aim; if (u.dead || S.over || E.still() || o.auto) return; const ball = S.ball && S.ball.by === u; if (!A) { if (o.input.mouse && !o.touch) { const { a } = o.aimFrom(mouse(), "atk"); G.lane(u.x, u.y, a, 40, 62, 7, [255, 255, 255, 0.75]); } else if (ball) { const { a } = o.aimFrom(null, "atk"); F.dashline(G, u.x + cos(a) * 44, u.y + sin(a) * 44, u.x + cos(a) * 250, u.y + sin(a) * 250, 5, [255, 255, 255, 0.4]); } return; }
    const sup = A.kind === "sup", q = ball ? { k: "line", r: sup ? 760 : 430, w: 12 } : u.K.aim[A.kind], ok = sup ? u.charge >= u.K.need && !(u.sealT > 0) : ball || u.ammo >= 1, c = !ok ? [190, 180, 205] : sup ? [255, 214, 84] : [255, 255, 255], f = (a) => [c[0], c[1], c[2], a], { a, off } = o.aimFrom(A.vec, A.kind), C = cos(a), Z = sin(a), k = ok ? 1 : 0.6;
    if (q.k === "arc" || q.k === "fan") { G.fan(u.x, u.y, q.r, a, q.a / 2 + (q.k === "fan" ? 0.05 : 0), f(0.4 * k)); G.hoop(u.x, u.y, q.r, 3, f(0.22 * k)); }
    else if (q.k === "line") { let d = q.r; if (!q.thru && !(sup && q.w > 60)) for (let i = 30; i < q.r; i += 10) if (S.M.stop(u.x + C * i, u.y + Z * i)) { d = i + 8; break; } G.lane(u.x, u.y, a, 24, d, q.w + 7, f(0.42 * k)); G.lane(u.x, u.y, a, 24, d, Math.max(3, q.w * 0.3), f(0.35 * k)); }
    else if (q.k === "spot") { const d = q.fix ? q.r : Math.min(q.r, Math.hypot(off[0], off[1])), x = u.x + C * d, y = u.y + Z * d; if (!q.fix) { G.hoop(u.x, u.y, q.r, 3, f(0.4 * k)); F.dashline(G, u.x + C * 36, u.y + Z * 36, x, y, 4, f(0.6 * k)); } G.disc(x, y, q.R, f(0.3 * k), 0.95); G.hoop(x, y, q.R, 5, f(0.85 * k)); }
    else { G.disc(u.x, u.y, q.r, f(0.26 * k), 0.95); G.hoop(u.x, u.y, q.r, 5, f(0.8 * k)); }
  }
  const toField = (x, y) => G.ground(x, y, 27), mouse = () => { const m = o.input.mouse, p = toField(m[0], m[1]), u = me(); return [p[0] - u.x, p[1] - u.y]; };

  function draw(s, dt, real = dt) {
    if (s !== S) enter(s); if (!keep && beat(real)) resize(); if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize(); time += dt; G.time = time;
    while (broke < S.broke.length) { const [X, Y] = S.broke[broke++], q = B.segs.get(Y * S.M.W + X); if (q && B.wall) B.wall.wipe(q[0], q[1]); }
    camera(real); for (const k of ["ground", "sea", "wall", "bush", "deco"]) if (B[k]) B[k].cut(vis[0] - 90, vis[1] - 60, vis[2] + 90, vis[3] + 60);
    things(dt); S.units.forEach((u, i) => person(u, i, dt)); effects(); mist(); aim(); const e = S.eye || me(), hole = e.bush && !e.dead ? [e.x, e.y, 118, 0.34] : null;
    G.render({ ground: B.ground, sea: B.sea, wall: B.wall, bush: B.bush, deco: B.deco, hole, lite: lite() }); hud(real);
  }

  /* ---------- 上面一层：血条、字、分数 ---------- */
  const at = (x, y, z) => G.screen(x, y, z);
  function bars(u, i) {
    if (u.dead || u.dive || !shown(u) || !seen(u.x, u.y, 40)) return; const g = ctx, me_ = u.me, [X, Y0] = at(u.x, u.y, 100 + u.z + (u.kingT > 0 ? 18 : 0)), ui = clamp(tile / 40, 0.86, 1.3), w = (me_ ? 62 : 56) * ui, h = 11 * ui, x = X - w / 2, y = Y0 - h - (me_ ? 7 * ui : 0), k = clamp(u.hp / u.max, 0, 1), c = me_ ? (k < 0.3 ? "#ff9a3c" : MINE) : u.team === me().team ? BLUE : RED, q = looks[i]; q.num += (u.hp - q.num) * 0.4; if (Math.abs(q.num - u.hp) < 12) q.num = u.hp; g.globalAlpha = q.a;
    pill(g, x - 2.2, y - 2.2, w + 4.4, h + 4.4, 5, "rgba(18,12,34,.92)"); g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(x, y, w * clamp(u.lag / u.max, 0, 1), h); g.fillStyle = c; g.fillRect(x, y, w * k, h); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x, y, w * k, h * 0.34); if (u.shield > 0) { const s = clamp(u.shield / u.max, 0, 1); g.fillStyle = "#fff0b8"; g.fillRect(x + w * Math.min(k, 1 - s), y, w * s, h); }
    word(g, String(Math.max(1, Math.round(q.num + (u.shield > 0 ? u.shield : 0)))), X, y + h * 0.86, 10 * ui, "#ffffff"); label(g, u.name, X, y - 5 * ui, 11.5 * ui, me_ ? "#ffffff" : u.team === me().team ? "#bfe0ff" : "#ffd0ca", K); let top = y - 20 * ui;
    if (me_) { const n = u.K.ammo, b = w / n; for (let j = 0; j < n; j++) { const f = j < u.ammo ? 1 : j === u.ammo ? u.reloadT / u.K.reload : 0, a = x + j * b; pill(g, a - 1.4, y + h + 2, b + (j < n - 1 ? 0 : 2.8), 6.6 * ui, 2.6, "rgba(18,12,34,.92)"); g.fillStyle = f >= 1 ? "#ff9d2e" : "#a8672c"; g.fillRect(a + 0.6, y + h + 3.4, (b - 2) * f, 3.8 * ui); } }
    const C = u.K.bar && u.K.bar(u); if (C && C[0] > 0.02) { g.fillStyle = "rgba(18,12,34,.92)"; g.fillRect(x - 1, y + h + (me_ ? 9.4 * ui : 2.4), w + 2, 4.4); g.fillStyle = C[1]; g.fillRect(x, y + h + (me_ ? 9.4 * ui : 2.4) + 1, w * clamp(C[0], 0, 1), 2.4); }
    if (u.lights) { fireIcon(g, x - 9 * ui, y + h * 0.35, 8 * ui); word(g, String(u.lights), x - 9 * ui, y + h * 1.12, 10 * ui, "#ffffff"); } if (u.gems) { gemIcon(g, X - (u.gems > 9 ? 13 : 9) * ui, top - 4 * ui, 8 * ui); word(g, String(u.gems), X + 8 * ui, top + 1, 14 * ui, "#f0ccff"); top -= 20 * ui; }
    for (let j = 0; j < u.marks; j++) { const a = X + (j - (u.marks - 1) / 2) * 9 * ui; fireIcon(g, a, top + 1, 5 * ui); } if (u.marks) top -= 14 * ui; if (u.laughT > 0) word(g, "哈哈哈", X + 3 * sin(time * 24), top, 14 * ui, "#ffe07a"); if (u.sealT > 0) word(g, "封", x + w + 11 * ui, y + h * 0.9, 12 * ui, "#e2c8ff"); g.globalAlpha = 1;
  }
  const clock = (t) => { const s = Math.max(0, Math.ceil(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  /* 屏幕外的东西：在边上画个箭头指过去 */
  function arrow(x, y, c, icon) { const [X, Y] = at(x, y, 20), m = 34; if (X > m && X < W - m && Y > m + 30 && Y < H - m) return; const a = Math.atan2(Y - H / 2, X - W / 2), px = clamp(X, m, W - m), py = clamp(Y, m + 34, H - m - (o.touch ? 20 : 0)), g = ctx; g.save(); g.translate(px, py); pill(g, -14, -14, 28, 28, 14, "rgba(18,12,34,.72)"); if (icon) icon(g, 0, 0, 8); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(24, 0); g.lineTo(15, -7); g.lineTo(15, 7); g.closePath(); g.fill(); g.restore(); }
  const ballIcon = (g, x, y, s) => { g.fillStyle = "#fff6dc"; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.fillStyle = "#ff9a3c"; for (const [a, b] of [[0, 0], [0.6, -0.5], [-0.6, -0.5], [0.5, 0.6], [-0.5, 0.6]]) { g.beginPath(); g.arc(x + a * s, y + b * s, s * 0.26, 0, TAU); g.fill(); } };
  function score() {
    const g = ctx, t = me().team, s = clamp(Math.min(W, H) / 400, 0.86, 1.3), cx = W / 2, y = 8 * s; if (!S.team) { const n = S.units.filter((q) => !q.dead).length; pill(g, cx - 54 * s, y, 108 * s, 30 * s, 15 * s, "rgba(18,12,34,.62)"); word(g, `剩 ${n} 人`, cx, y + 21.5 * s, 17 * s, n <= 3 ? "#ff9a8a" : "#ffffff"); const Q = S.fog; if (!S.over && S.wait <= 0 && !Q.on) word(g, `雾 ${Math.ceil(Q.next)} 秒后收进来`, cx, y + 47 * s, 12 * s, "#dcc6ff"); return; }
    const w = 52 * s, h = 32 * s, mid = 58 * s, side = (k, X, v, icon) => { pill(g, X, y, w, h, 9 * s, k ? "rgba(226,62,50,.94)" : "rgba(40,120,235,.94)"); if (icon) { icon(g, X + (k ? w - 13 * s : 13 * s), y + h / 2, 8 * s); word(g, v, X + (k ? w / 2 - 8 * s : w / 2 + 8 * s), y + h * 0.72, (v.length > 3 ? 13 : 17) * s, "#ffffff"); } else word(g, v, X + w / 2, y + h * (v.length > 2 ? 0.7 : 0.76), (v.length > 3 ? 14 : v.length > 2 ? 16 : 21) * s, "#ffffff"); };
    const val = (k) => (S.mode === "lamp" ? (() => { const p = S.props.find((q) => q.kind === "safe" && q.team === k); return `${p ? Math.max(1, Math.round(100 * p.hp / p.max)) : 0}%`; })() : String(S.score[k])), icon = S.mode === "mine" ? gemIcon : null; side(0, cx - mid / 2 - w, val(t), icon); side(1, cx + mid / 2, val(1 - t), icon);
    pill(g, cx - mid / 2 + 2, y + 2 * s, mid - 4, h - 4 * s, 8 * s, "rgba(18,12,34,.7)"); word(g, clock(S.left), cx, y + h * 0.7, 16 * s, S.left < 15.5 && S.wait <= 0 ? "#ff8a7a" : "#ffffff"); if (S.extra) word(g, "加时", cx, y + h + 15 * s, 12 * s, GOLD);
    if (S.hold && !S.over) { const n = Math.max(0, Math.ceil(S.hold.t)), k = S.hold.t % 1; word(g, String(n), cx, y + h + 44 * s, (n <= 5 ? 42 + 12 * k : 34) * s, S.hold.team === t ? "#8fc8ff" : "#ff9a8c"); }
  }
  function hud(dt) {
    const g = ctx, u = me(), T = time; g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); g.textBaseline = "alphabetic";
    if (S.red > 0.01 || (u.inFog && !u.dead)) { const a = Math.min(0.6, S.red * 0.5 + (u.inFog ? 0.3 : 0)), q = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.hypot(W, H) * 0.56); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, u.inFog ? `rgba(120,40,210,${a + 0.1})` : `rgba(230,30,50,${a})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    for (const p of S.props) { if (p.hp >= p.max && p.kind === "crate") continue; if (!seen(p.x, p.y)) continue; const safe = p.kind === "safe", [X, Y] = at(p.x, p.y, safe ? 112 : 58), w = safe ? 74 : 44, h = safe ? 12 : 7, k = clamp(p.hp / p.max, 0, 1); pill(g, X - w / 2 - 2, Y - h - 2, w + 4, h + 4, 5, "rgba(18,12,34,.92)"); if (safe) { g.fillStyle = "#fff"; g.fillRect(X - w / 2, Y - h, w * clamp(p.lag / p.max, 0, 1), h); } g.fillStyle = safe ? (p.team === u.team ? BLUE : RED) : "#ffb648"; g.fillRect(X - w / 2, Y - h, w * k, h); if (safe) word(g, String(Math.round(p.hp)), X, Y - 1.6, 11, "#fff"); }
    const order = S.units.map((q, i) => [q, i]).sort((a, b) => (a[0].me ? 1 : b[0].me ? -1 : a[0].y - b[0].y)); for (const [q, i] of order) bars(q, i);
    for (const t of S.texts) { const [X, Y] = at(t.x, t.y, t.z), k = t.life / t.T, z = (t.s || (t.big ? 21 : t.num ? 18 : 14)) * clamp(tile / 42, 0.86, 1.25) * (1 + (t.pop > 0 ? t.pop * 3.6 : 0)); g.globalAlpha = Math.min(1, k * 2.6); word(g, t.t, X, Y, z, t.c); } g.globalAlpha = 1;
    score(); if (S.ball && !S.over && S.wait <= 0) arrow(S.ball.x, S.ball.y, "#ffffff", ballIcon); if (S.hold && !S.over) for (const v of S.units) if (v.team === S.hold.team && v.gems > 0 && !v.dead && v !== u) arrow(v.x, v.y, v.team === u.team ? BLUE : RED, gemIcon);
    if (u.inFog && !u.dead) { const Q = S.fog, [X, Y] = at(u.x, u.y, 30), x = clamp(u.x, Q.L * TILE + 90, (S.M.W - Q.R) * TILE - 90), y = clamp(u.y, Q.T * TILE + 90, (S.M.H - Q.B) * TILE - 90), a = Math.atan2(y - u.y, x - u.x); g.save(); g.translate(X + cos(a) * 84, Y + sin(a) * 72); g.rotate(a); g.fillStyle = "#ecdcff"; g.strokeStyle = "rgba(18,12,34,.92)"; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); g.moveTo(18 + 5 * sin(T * 8), 0); g.lineTo(-9, -14); g.lineTo(-3, 0); g.lineTo(-9, 14); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    feed(g); if (!o.touch && !u.dead && !S.over) keys(g, u, T); if (S.eye) word(g, `正在看 ${S.eye.name}`, W / 2, H - 22, 15, "#e6d8ff");
    if (S.team && u.dead && !S.over) { g.fillStyle = "rgba(16,10,34,.38)"; g.fillRect(0, 0, W, H); word(g, "倒下了", W / 2, H * 0.4, 26, "#ffb0a6"); word(g, `${Math.max(1, Math.ceil(4 - u.deadT))}`, W / 2, H * 0.4 + 56, 50, "#ffffff"); }
    if (S.wait > 0 && !S.over) { const n = Math.ceil(S.wait / 0.8); if (n <= 3) { const k = 1 - (S.wait / 0.8 - n + 1); const z = Math.min(1, H / 520); word(g, String(n), W / 2, H * (z < 1 ? 0.6 : 0.5), (96 - 30 * k) * z, "#ffffff"); } } else if (S.time < 0.7 && !S.score[0] && !S.score[1]) { g.globalAlpha = 1 - S.time / 0.7; word(g, "开打", W / 2, H * 0.5, 66 + 26 * S.time, GOLD); g.globalAlpha = 1; }
    if (S.banner) { const b = S.banner, k = Math.min(1, b.life * 3, (b.T - b.life) * 7), z = Math.min(1, W / 560) * (1 + 0.24 * (1 - Math.min(1, (b.T - b.life) * 6))), y = H * (H > W ? 0.22 : 0.29), big = S.over ? 58 : 34; g.globalAlpha = k; word(g, b.t, W / 2, y, big * z, S.over ? (S.over.win > 0 ? GOLD : S.over.win < 0 ? "#ff9a8c" : "#ffffff") : "#ffffff"); if (b.sub) word(g, b.sub, W / 2, y + big * z * 0.5 + 14, 15, "#f0e8ff"); g.globalAlpha = 1; }
  }
  /* 谁击倒了谁 */
  function feed(g) { S.feed.forEach((f, i) => { const y = (W < 560 ? 66 : 24) + i * 21, z = 12.5, t = me().team, col = (q) => (!q ? "#dcc6ff" : q.me ? "#9dffb0" : q.team === t ? "#a8d4ff" : "#ffb3aa"); g.globalAlpha = Math.min(1, f.t); word(g, f.b.name, W - 12, y, z, col(f.b), "right"); const w = g.measureText(f.b.name).width; word(g, "击倒", W - 18 - w, y, 10.5, "#ffffff", "right"); word(g, f.a ? f.a.name : "长夜之雾", W - 45 - w, y, z, col(f.a), "right"); }); g.globalAlpha = 1; }
  /* 电脑：下面一排三个键 */
  function keys(g, u, T) {
    const Q = u.K, s = clamp(H * 0.09, 50, 66), gap = 12, again = !!(((u.cane && !u.cane.used) || u.k.flag) && Q.again), ball = S.ball && S.ball.by === u, L = [["左键", ball ? "踢球" : Q.say.atk[0], u.ammo >= 1 || ball ? 1 : u.reloadT / Q.reload, "#ff5f4a"], ["空格", again ? Q.againSay || "换位" : Q.say.dash[0], again ? 1 : 1 - u.dashCd / u.dashMax, "#43c85a"], ["右键", ball ? "大力一脚" : Q.say.sup[0], u.sealT > 0 ? 0 : u.charge / Q.need, GOLD]], x0 = W - (s + gap) * 3 - 12, y = H - s - 30;
    L.forEach(([key, name, k, c], i) => { const x = x0 + i * (s + gap), on = k >= 0.999, cx = x + s / 2, cy = y + s / 2; k = clamp(k, 0, 1); g.fillStyle = "rgba(18,12,34,.66)"; g.beginPath(); g.arc(cx, cy, s / 2, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(cx, cy, s / 2 - 3, 0, TAU); g.clip(); g.globalAlpha = on ? 0.95 : 0.4; g.fillStyle = c; g.fillRect(x, y + s * (1 - k), s, s * k); g.restore(); g.lineWidth = 3; g.strokeStyle = on ? (i === 2 ? `rgba(255,255,255,${0.7 + 0.3 * sin(T * 8)})` : "rgba(255,255,255,.9)") : "rgba(255,255,255,.3)"; g.beginPath(); g.arc(cx, cy, s / 2 - 1.5, 0, TAU); g.stroke(); const f = Math.min(s * 0.3, s * 0.86 / name.length); word(g, name, cx, cy + f * 0.36, f, on ? "#ffffff" : "#d8d0ea"); word(g, key, cx, y + s + 17, 12, "#e6def8"); if (i === 1 && !on && u.dashCd > 0.05) word(g, u.dashCd.toFixed(1), cx, y - 5, 12, "#ffffff"); });
  }

  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
  return { enter, draw, toField, jump() { snap = true; }, destroy() { ro.disconnect(); free(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }, get stage() { return G; }, get map() { return B; }, set keep(v) { keep = v; }, get grade() { return grade; } };
}
