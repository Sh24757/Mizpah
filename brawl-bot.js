/* 长夜乱斗的人机（2026-12-26，四种玩法）：每个人照自己角色的打法来（brawl-kits.js 的 reach / range / kite / wantSup / wantDash）。
   每一帧两件事：先想「该去哪」（躲雾、血少就撤、带球往门里冲、捡源晶、守灯），再想「该打谁」。
   3 对 3 每队三个人有分工（role）：0 冲在前面，1 跟着打，2 留在后面守。
   难度只改：多久想一次、瞄得准不准、会不会躲、会不会算提前量（BRAWL_LEVELS）。 */
import { TILE } from "./brawl-map.js?v=1798647458";

const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;

export const makeBot = (i = 0) => ({ role: i % 3, t: rand(0, 0.4), target: null, loot: null, prop: null, job: null, leash: 1e9, rush: false, rest: false, side: Math.random() < 0.5 ? 1 : -1, sideT: rand(0.6, 2), fireT: rand(0.2, 0.7), supT: rand(0, 0.6), dashT: rand(0.6, 2.4), kickT: 0.3, way: null, wayT: 0, seen: new WeakSet(), stepT: 0, sx: 0, sy: 0, fx: 0, fy: 0, goal: null, goalT: 0, stuck: 0, nerve: rand(0.8, 1.25) });

/* 往一个地方走：有墙就绕 */
function go(E, u, A, x, y, dt) {
  A.wayT -= dt; if (A.wayT <= 0 || !A.way || Math.hypot(A.way[0] - u.x, A.way[1] - u.y) < 16) { A.wayT = rand(0.28, 0.4); A.way = E.S.M.route(u.x, u.y, x, y) || [x, y]; }
  const dx = A.way[0] - u.x, dy = A.way[1] - u.y, l = Math.hypot(dx, dy); return l < 5 ? [0, 0] : [dx / l, dy / l];
}
/* 雾里面还剩的那一块：[左, 上, 右, 下] */
const field = (S) => { const F = S.fog, M = S.M; return F ? [F.L * TILE, F.T * TILE, (M.W - F.R) * TILE, (M.H - F.B) * TILE] : [0, 0, M.w, M.h]; };
/* 往哪跑最安全：十二个方向各看一步，离敌人远、不进雾、走得通；3 对 3 往自己家那边 */
function away(E, u, A) {
  const S = E.S, M = S.M; let best = null, bs = -1e9;
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12, x = u.x + cos(a) * 120, y = u.y + sin(a) * 120; if (!M.clear(u.x, u.y, x, y)) continue; let near = 900; for (const v of S.units) if (v.team !== u.team && !v.dead && !E.hidden(u, v)) near = Math.min(near, Math.hypot(v.x - x, v.y - y) + (v === A.target ? 0 : 90));
    const e = S.fog ? E.gap(x, y) : 999, s = near - (e < 130 ? (130 - e) * 4 : 0) + (cos(a) * A.fx + sin(a) * A.fy) * 40 + rand(0, 14) + (M.bush(x, y) ? 40 : 0) + (S.team ? sin(a) * (u.team ? -34 : 34) : 0); if (s > bs) { bs = s; best = a; }
  }
  if (best == null) best = Math.atan2(M.h / 2 - u.y, M.w / 2 - u.x); A.fx = cos(best); A.fy = sin(best);
}
/* 挑一个目标：近的、血少的、刚打过我的优先。求生里已经被好几个人围着的就算了，3 对 3 反过来，跟队友打同一个 */
function look(E, u, A) {
  const S = E.S, solo = !S.team, R = solo ? (S.time < 30 ? 260 : S.time < 60 ? 420 : u.K.kite ? 620 : 480) : u.K.kite ? 640 : 500, B = S.ball; /* 求生刚开局先各捡各的，挨得近才打 */ let best = null, bs = 1e9;
  for (const v of S.units) {
    if (v.team === u.team || v.dead || v.dive || E.hidden(u, v)) continue; const d = E.dist(u, v), hot = v === u.hurtBy && S.time - u.hurtAt < 2.5; if (d > R && !hot) continue;
    let crowd = 0; for (const w of S.units) if (w !== u && w !== v && !w.dead && w.ai.target === v) crowd++;
    const s = d + 190 * v.hp / v.max + crowd * (solo ? 130 : -36) - (v === A.target ? 70 : 0) - (hot ? 150 : 0) + (v.rockT > 0 || v.guardT > 0 || v.safeT > 0 ? 170 : 0) - (B && B.by === v ? 300 : 0) - v.gems * 24; if (s < bs) { bs = s; best = v; }
  }
  A.target = best; A.loot = null; if (!solo) { plan(E, u, A); return; }
  /* 求生：捡什么。近的先捡；血少先拿药；没人打就去砸木箱 */
  let L = null, ls = 1e9; const lim = best ? 260 : 780; for (const i of S.items) { const d = E.dist(u, i); if (d > lim || E.gap(i.x, i.y) < 30 || (i.kind === "med" && u.hp > u.max * 0.75)) continue; const s = d - (i.kind === "med" && u.hp < u.max * 0.5 ? 260 : 0); if (s < ls) { ls = s; L = i; } }
  if (!L && !best) for (const p of S.props) { const d = E.dist(u, p); if (d > 760 || E.gap(p.x, p.y) < 60) continue; if (d + 60 < ls) { ls = d + 60; L = p; } } A.loot = L;
}
/* 3 对 3：这会儿该去哪。job = { x, y, r 离多近算到了 }；leash 追人最多追到离 job 多远；prop 要打的长明灯；rush 别管人，先去 */
function plan(E, u, A) {
  const S = E.S, M = S.M, up = u.team ? 1 : -1, alive = (t) => S.units.filter((v) => v.team === t && !v.dead), mates = alive(u.team), them = alive(1 - u.team), first = (p) => mates.reduce((a, b) => (E.dist(b, p) < E.dist(a, p) ? b : a), u); /* up：往对面走，y 是加还是减 */
  A.job = null; A.leash = 1e9; A.prop = null; A.rush = false;
  if (S.mode === "mine") {
    const c = M.mine, H = S.hold, ours = H && H.team === u.team; if (u.gems >= 7 || (ours && u.gems > 0)) { A.job = { x: lerp(u.home.x, c.x, 0.4), y: c.y - up * 560, r: 70 }; A.leash = 120; return; } /* 身上有源晶：退回自己这边守住 */
    if (H && !ours) { const q = them.reduce((a, b) => (!a || b.gems > a.gems ? b : a), null); if (q) { A.job = { x: q.x, y: q.y, r: 40 }; return; } } /* 对面在倒数：去打身上源晶最多的 */
    let g = null, gd = 760; for (const i of S.items) { if (i.kind !== "gem") continue; const d = E.dist(u, i); if (d < gd && (d < 150 || first(i) === u)) { gd = d; g = i; } } if (g) { A.job = { x: g.x, y: g.y, r: 4 }; A.leash = 240; A.rush = gd < 130; return; }
    A.job = { x: c.x + (A.role - 1) * 170, y: c.y - up * (A.role === 2 ? 230 : 120), r: 90 }; A.leash = 600;
  } else if (S.mode === "ball") {
    const B = S.ball, own = M.goals[u.team], gx = (own.x0 + own.x1) / 2, keep = A.role === 2 && mates.length > 1, P = B.by || { x: clamp(B.x + B.vx * 0.3, 40, M.w - 40), y: clamp(B.y + B.vy * 0.3, 40, M.h - 40) }, between = (k) => ({ x: lerp(gx, P.x, k), y: lerp(own.y, P.y, k), r: 50 }); if (B.by === u) return;
    if (B.by && B.by.team === u.team) { const s = P.x > M.w / 2 ? -1 : 1; A.job = keep ? between(0.55) : { x: clamp(P.x + s * 230, 90, M.w - 90), y: clamp(P.y + up * 200, 150, M.h - 150), r: 60 }; A.leash = 420; }
    else if (B.by) { const deep = Math.abs(P.y - own.y); A.job = keep && E.dist(u, P) > 230 ? between(deep > 700 ? 0.4 : 0.3) : { x: P.x, y: P.y, r: 60 }; A.leash = 320; }
    else if (first(P) === u || E.dist(u, P) < 140) { A.job = { x: P.x, y: P.y, r: 2 }; A.leash = 60; A.rush = true; } else { A.job = keep ? between(0.4) : { x: clamp(P.x + A.side * 190, 90, M.w - 90), y: P.y - up * 90, r: 70 }; A.leash = 420; }
  } else {
    const lamp = (t) => S.props.find((p) => p.kind === "safe" && p.team === t), own = lamp(u.team), foe = lamp(1 - u.team); if (!own || !foe) return; const all = S.left < 45 && own.hp < foe.hp, near = them.some((v) => E.dist(v, own) < 480);
    if ((A.role === 2 && !all) || (near && first(own) === u)) { A.job = { x: own.x + A.side * 80, y: own.y + up * 150, r: 70 }; A.leash = 540; } else { A.job = { x: foe.x + (A.role ? 1 : -1) * 90, y: foe.y - up * clamp(u.K.range * 0.8, 76, 400), r: 46 }; A.leash = 700; } A.prop = foe;
  }
}
/* 带着球：往对面的门走；够近又没挡住就踢进去；有人贴上来就传给前面的队友，没人可传就往前踢 */
function dribble(E, u, A, T, d, dt) {
  const S = E.S, M = S.M, G = M.goals[1 - u.team], up = u.team ? 1 : -1, y = G.Y ? M.h - 24 : 24, x = clamp(u.x, G.x0 + 46, G.x1 - 46), gd = Math.hypot(x - u.x, y - u.y);
  if ((A.kickT -= dt) <= 0 && u.lock <= 0) {
    A.kickT = u.L.react * rand(0.5, 1.1); const q = rand(G.x0 + 34, G.x1 - 34), a = Math.atan2(y - u.y, q - u.x), body = S.units.some((v) => { if (v.team === u.team || v.dead || v.dive) return false; const X = v.x - u.x, Y = v.y - u.y, p = X * cos(a) + Y * sin(a); return p > 10 && p < gd && Math.abs(-X * sin(a) + Y * cos(a)) < 44; });
    if (gd < 330 && gd > 110 && (!body || Math.random() < 0.12) && !M.blocked(u, { x: q, y: G.Y ? M.h - 80 : 80 })) { E.attack(u, a + rand(-u.L.aim, u.L.aim) * 0.5); return [0, 0]; } if (u.charge >= u.K.need && gd < 640 && !M.blocked(u, { x: q, y: G.Y ? M.h - 80 : 80 })) { E.cast(u, a + rand(-u.L.aim, u.L.aim) * 0.3); return [0, 0]; }
    if (T && d < 190) { let to = null, bs = -1e9; for (const v of S.units) { if (v === u || v.team !== u.team || v.dead || (v.y - u.y) * up < -80) continue; const e = E.dist(u, v); if (e < 140 || e > 640 || M.blocked(u, v)) continue; const s = (v.y - u.y) * up; if (s > bs) { bs = s; to = v; } } if (to && Math.random() < 0.55) E.attack(u, E.ang(u, to)); else if (u.hp < u.max * 0.4) E.attack(u, a); }
  }
  return go(E, u, A, x, y, dt);
}

export function think(E, u, dt) {
  const S = E.S, A = u.ai, K = u.K, L = u.L, M = S.M; for (const k of ["t", "sideT", "fireT", "supT", "dashT", "stepT"]) A[k] -= dt;
  if (u.stunT > 0) { u.mx = u.my = 0; if (u.K.free && u.stunT > 0.3 && u.charge >= u.K.need && u.hp < u.max * 0.8 && Math.random() < dt * 4) E.cast(u, u.ang); return; } /* 岩谷：晕着也放得出止戈 */ const ball = S.ball && S.ball.by === u;
  if (A.t <= 0) { A.t = L.react * rand(0.7, 1.3); look(E, u, A); away(E, u, A); }
  if (A.sideT <= 0) { A.sideT = rand(0.7, 2); if (Math.random() < 0.6) A.side *= -1; }
  let T = A.target; if (T && (T.dead || T.dive || E.hidden(u, T))) T = A.target = null; if (A.loot && (A.loot.gone || (A.loot.hp != null && A.loot.hp <= 0))) A.loot = null;
  const F = S.fog, [x0, y0, x1, y1] = field(S), size = Math.min(x1 - x0, y1 - y0), foggy = !!F && F.on && E.gap(u.x, u.y) < Math.min(110, size * 0.3), d = T ? E.dist(u, T) : 1e9, a = T ? E.ang(u, T) : 0, los = T ? !M.blocked(u, T) : false;
  /* 血少就撤，回到六成再上；身上源晶多的更怕死 */
  const hp = u.hp / u.max, tough = u.shield > 0 || u.lockT > 0 || u.kingT > 0; if (hp > 0.62) A.rest = false; else if (hp < 0.3 * A.nerve + (u.gems >= 5 ? 0.15 : 0) && !tough) A.rest = true;
  const scared = A.rest && T && d < 460 && !ball && !(T.hp < u.max * 0.12) && (S.team || S.time < 118); let m;

  /* 走位 */
  if (foggy) { const g = Math.min(190, size * 0.45); m = go(E, u, A, clamp(u.x, x0 + g, x1 - g), clamp(u.y, y0 + g, y1 - g), dt); if (E.gap(u.x, u.y) < -20 && u.dashCd <= 0 && A.dashT <= 0) { A.dashT = 1; E.dash(u, Math.atan2(m[1], m[0])); } }
  else if (ball) m = dribble(E, u, A, T, d, dt);
  else if (A.rush && A.job) m = go(E, u, A, A.job.x, A.job.y, dt);
  else if (scared) { m = [A.fx, A.fy]; if (A.dashT <= 0 && d < 260) { A.dashT = rand(0.8, 2); E.dash(u, Math.atan2(A.fy, A.fx)); } }
  else if (T && (!A.job || d < K.reach * 0.9 || Math.hypot(T.x - A.job.x, T.y - A.job.y) < A.leash)) {
    const grab = A.loot && A.loot.age != null && E.dist(u, A.loot) < 150 ? A.loot : null, c = cos(a), s = sin(a), px = -s * A.side, py = c * A.side;
    if (grab) m = go(E, u, A, grab.x, grab.y, dt); else if (!los || d > K.range + 26) m = go(E, u, A, T.x, T.y, dt); else if (K.kite && d < K.kite) m = [A.fx * 0.8 + px * 0.5, A.fy * 0.8 + py * 0.5]; else { const r = d > K.range ? 0.35 : d < K.range * 0.6 ? -0.5 : 0; m = [px + c * r, py + s * r]; }
    if (u.ammo < 1 && !K.kite && d < 190 && u.reloadT < K.reload * 0.6) m = [A.fx * 0.7 + px * 0.6, A.fy * 0.7 + py * 0.6]; /* 没弹药：先退开一点 */
  } else if (A.rest && S.team && hp < 0.6 && S.time - u.hurtAt < 6) m = [A.fx * 0.7, A.fy * 0.7];
  else if (A.job) { const q = Math.hypot(A.job.x - u.x, A.job.y - u.y); m = q > A.job.r ? go(E, u, A, A.job.x, A.job.y, dt) : [cos(S.time * 1.3 + u.id) * 0.3, sin(S.time * 1.7 + u.id) * 0.3]; }
  else if (A.loot) {
    const p = A.loot, q = E.dist(u, p); if (p.age != null || q > Math.min(K.reach * 0.75, 260) || M.blocked(u, { x: p.x - (p.x - u.x) / q * 34, y: p.y - (p.y - u.y) / q * 34 })) m = go(E, u, A, p.x, p.y, dt); else { m = [0, 0]; if (A.fireT <= 0 && u.ammo >= 1) { E.attack(u, E.ang(u, p)); A.fireT = 0.25; } }
  } else if (hp < 0.6 && S.time - u.hurtAt < 9 && E.gap(u.x, u.y) > 200) m = [A.fx * 0.5, A.fy * 0.5];
  else { /* 求生没事做：往圈里逛；人少了就去找人 */
    const hunt = S.time > 65 || S.units.filter((v) => !v.dead).length <= 3; if (!A.goal || Math.hypot(A.goal[0] - u.x, A.goal[1] - u.y) < 70 || (A.goalT -= dt) <= 0) { A.goalT = rand(2.5, 5); let g = null; if (hunt) { const v = E.near(u, 2600, false); if (v) g = [v.x + rand(-90, 90), v.y + rand(-90, 90)]; } if (!g) { const e = Math.min(170, size * 0.4); g = [rand(x0 + e, x1 - e), rand(y0 + e, y1 - e)]; } A.goal = g; } m = go(E, u, A, A.goal[0], A.goal[1], dt);
  }

  /* 躲飞过来的东西：每一个只想一次 */
  for (const s of S.shots) {
    if (s.u.team === u.team || A.seen.has(s) || s.home2) continue; const x = u.x - s.x, y = u.y - s.y, c = cos(s.ang), q = sin(s.ang), p = x * c + y * q, w = -x * q + y * c; if (p < 0 || p > 330 || Math.abs(w) > (s.w || s.r) + 30) continue; A.seen.add(s); if (Math.random() > L.dodge) continue;
    const side = w >= 0 ? 1 : -1; A.sx = -q * side; A.sy = c * side; A.stepT = 0.34; if ((s.dmg > 640 || s.w) && u.dashCd <= 0 && !ball && Math.random() < 0.7) E.dash(u, Math.atan2(A.sy, A.sx));
  }
  if (T && T.act && !T.act.done && T.K.heavy && d < T.K.reach + 24 && !A.seen.has(T.act)) { A.seen.add(T.act); if (Math.random() < L.dodge) { if (u.dashCd <= 0 && !ball) E.dash(u, a + Math.PI + rand(-0.6, 0.6)); else { A.sx = -cos(a); A.sy = -sin(a); A.stepT = 0.3; } } } /* 对面在抡重的：退开 */
  if (A.stepT > 0) m = [A.sx, A.sy];
  /* 足球：对面把球踢过来，跑到球要经过的地方去接 */
  if (S.ball && !S.ball.by && S.ball.kick && S.ball.kick.team !== u.team && !foggy) {
    const B = S.ball, v = Math.hypot(B.vx, B.vy); if (!A.seen.has(B.kick)) { A.seen.add(B.kick); A.save = Math.random() < L.dodge * 1.1 + 0.25; }
    if (A.save && v > 170) { const c = B.vx / v, q = B.vy / v, x = u.x - B.x, y = u.y - B.y, p = x * c + y * q; if (p > 0 && p < v * 0.7) { const w = -x * q + y * c; if (Math.abs(w) < 240) m = Math.abs(w) < 8 ? [0, 0] : [q * Math.sign(w), -c * Math.sign(w)]; } }
  }

  /* 出手 */
  if (T && !u.run && !ball) {
    if (u.charge >= K.need && A.supT <= 0 && u.sealT <= 0) { A.supT = L.react * rand(0.8, 2.4); const w = los || ["ximeng", "xiling", "xiancai"].includes(u.char.id) ? K.wantSup(E, u, T, d) : null; if (w) E.cast(u, w[0] + rand(-L.aim, L.aim) * 0.6, w[1]); }
    if (K.again && u.cane && !u.cane.used && u.cane.age > 0.5 && d < 170 && E.dist(u.cane, T) > d + 90 && A.dashT <= 0) { A.dashT = 1.2; E.dash(u, a); }
    if (K.wantAgain && u.k.flag && A.dashT <= 0 && !u.act && K.wantAgain(E, u, T, d)) { A.dashT = 0.8; E.dash(u, a); } /* 霍纳：拔旗 */
    if (A.dashT <= 0 && u.dashCd <= 0 && !u.act && !scared && !A.rush) {
      const reach = K.reach; if (K.wantDash === "in" && los && d > reach * 0.85 && d < reach + 200 && u.ammo >= 1 && hp > 0.25) { A.dashT = rand(1, 3) + L.react * 2; if (Math.random() < 0.75) E.dash(u, a + rand(-0.15, 0.15)); }
      else if (K.wantDash === "out" && ((K.kite && d < K.kite * 0.8) || (u.char.id === "pulis" && (u.k.patch || 0) >= 3 && hp < 0.6))) { A.dashT = rand(0.8, 2); E.dash(u, Math.atan2(A.fy, A.fx)); }
    }
    if (d < K.reach * 0.98 + 14 && los && u.ammo >= 1 && A.fireT <= 0 && !(scared && !K.kite && d > K.reach * 0.6) && !(T.rockT > 0) && !(T.safeT > 0.3)) {
      const t = K.spd2 ? d / K.spd2 : K.heavy ? 0.22 : 0.08, x = T.x + T.vx * t * L.lead - u.x, y = T.y + T.vy * t * L.lead - u.y, r = E.attack(u, Math.atan2(y, x) + rand(-L.aim, L.aim) * (K.kite ? 0.55 : 1)); A.fireT = r === true ? L.react * rand(0.15, 0.9) + (u.ammo < 1 ? 0.1 : 0) : 0.04;
    }
  }
  /* 打长明灯：旁边没人缠着就一直打；大招也往上砸 */
  if (A.prop && A.prop.hp > 0 && !u.run && !scared && (!T || d > K.reach * 0.9)) {
    const p = A.prop, q = E.dist(u, p), w = E.ang(u, p); if (q < K.reach + 20 && !M.blocked(u, { x: p.x - cos(w) * 44, y: p.y - sin(w) * 44 })) { if (u.ammo >= 1 && A.fireT <= 0) { E.attack(u, w); A.fireT = L.react * rand(0.3, 0.9); } if (u.charge >= K.need && A.supT <= 0 && ["arc", "line", "spot", "ring"].includes(K.aim.sup.k)) { A.supT = 2; if (Math.random() < 0.5) E.cast(u, w, [p.x - u.x, p.y - u.y]); } }
  }

  /* 卡住了：横着让一步 */
  let l = Math.hypot(m[0], m[1]); if (l > 1) { m[0] /= l; m[1] /= l; l = 1; } if (l > 0.4 && !u.act && !u.run && u.moved < K.spd * dt * 0.25 && !(u.rootT > 0)) { A.stuck += dt; if (A.stuck > 0.45) { A.stuck = 0; A.side *= -1; A.goal = null; A.wayT = 0; const q = Math.atan2(m[1], m[0]) + A.side * rand(1.2, 2.2); A.sx = cos(q); A.sy = sin(q); A.stepT = 0.3; } } else A.stuck = 0;
  u.mx = m[0]; u.my = m[1];
}
