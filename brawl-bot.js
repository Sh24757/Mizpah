/* 长夜乱斗的人机（2026-12-26）：每个人照自己角色的打法来（brawl-kits.js 的 reach / range / kite / wantSup / wantDash）。
   先保命（躲雾、血少就跑），再打人，没人打就去捡东西、砸箱子，最后往圈里走找人。
   难度只改：多久想一次、瞄得准不准、会不会躲、会不会算提前量（BRAWL_LEVELS）。 */
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

export const makeBot = () => ({ t: rand(0, 0.4), target: null, loot: null, side: Math.random() < 0.5 ? 1 : -1, sideT: rand(0.6, 2), fireT: rand(0.2, 0.7), supT: rand(0, 0.6), dashT: rand(0.6, 2.4), way: null, wayT: 0, seen: new WeakSet(), stepT: 0, sx: 0, sy: 0, fx: 0, fy: 0, goal: null, stuck: 0, nerve: rand(0.8, 1.25), last: null });

/* 往一个地方走：有墙就绕 */
function go(E, u, A, x, y, dt) {
  A.wayT -= dt; if (A.wayT <= 0 || !A.way || Math.hypot(A.way[0] - u.x, A.way[1] - u.y) < 16) { A.wayT = rand(0.28, 0.4); A.way = E.S.M.route(u.x, u.y, x, y) || [x, y]; }
  const dx = A.way[0] - u.x, dy = A.way[1] - u.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l];
}
/* 往哪跑最安全：八个方向各看一步，离敌人远、在圈里、走得通 */
function away(E, u, A) {
  const S = E.S, F = S.fog; let best = null, bs = -1e9;
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12, x = u.x + Math.cos(a) * 120, y = u.y + Math.sin(a) * 120; if (!S.M.clear(u.x, u.y, x, y)) continue; let near = 900; for (const v of S.units) if (v !== u && !v.dead && !E.hidden(u, v)) near = Math.min(near, Math.hypot(v.x - x, v.y - y) + (v === A.target ? 0 : 90));
    const edge = Math.hypot(x - F.x, y - F.y) - (F.r - 130), s = near - (edge > 0 ? edge * 4 : 0) + (Math.cos(a) * A.fx + Math.sin(a) * A.fy) * 40 + rand(0, 14) + (S.M.inGrass(x, y) ? 40 : 0); if (s > bs) { bs = s; best = a; }
  }
  if (best == null) best = Math.atan2(F.y - u.y, F.x - u.x); A.fx = Math.cos(best); A.fy = Math.sin(best);
}
/* 挑一个目标：近的、血少的、刚打过我的优先；已经被好几个人围着的就算了 */
function look(E, u, A) {
  const S = E.S, R = S.time < 20 ? 290 : (u.K.kite ? 640 : 480); /* 刚开局先各捡各的，挨得近才打 */ let best = null, bs = 1e9;
  for (const v of S.units) {
    if (v === u || v.dead || v.dive || E.hidden(u, v)) continue; const d = E.dist(u, v); if (d > R && !(v === u.hurtBy && S.time - u.hurtAt < 2)) continue;
    let crowd = 0; for (const w of S.units) if (w !== u && w !== v && !w.dead && w.ai.target === v) crowd++;
    const s = d + 190 * v.hp / v.max + crowd * 130 - (v === A.target ? 70 : 0) - (v === u.hurtBy && S.time - u.hurtAt < 2.5 ? 150 : 0) + (v.rockT > 0 || v.guardT > 0 ? 160 : 0); if (s < bs) { bs = s; best = v; }
  }
  A.target = best;
  /* 捡什么：近的先捡；血少先拿药 */
  let L = null, ls = 1e9; const lim = best ? 260 : 780, F = S.fog; for (const i of S.items) { const d = E.dist(u, i); if (d > lim || Math.hypot(i.x - F.x, i.y - F.y) > F.r - 30 || (i.kind === "med" && u.hp > u.max * 0.75)) continue; const s = d - (i.kind === "med" && u.hp < u.max * 0.5 ? 260 : 0); if (s < ls) { ls = s; L = i; } }
  if (!L && !best) for (const p of S.props) { const d = E.dist(u, p); if (d > 760 || p.fall > 1.5 || Math.hypot(p.x - F.x, p.y - F.y) > F.r - 60) continue; const s = d + 60 - (p.kind === "chest" ? 500 : 0); if (s < ls) { ls = s; L = p; } } A.loot = L;
}

export function think(E, u, dt, L) {
  const S = E.S, A = u.ai, K = u.K, F = S.fog; for (const k of ["t", "sideT", "fireT", "supT", "dashT", "stepT"]) A[k] -= dt;
  if (u.stunT > 0) { u.mx = u.my = 0; return; }
  if (A.t <= 0) { A.t = L.react * rand(0.7, 1.3); look(E, u, A); away(E, u, A); }
  if (A.sideT <= 0) { A.sideT = rand(0.7, 2); if (Math.random() < 0.6) A.side *= -1; }
  let T = A.target; if (T && (T.dead || T.dive || E.hidden(u, T))) T = A.target = null;
  const gap = F.r - Math.hypot(u.x - F.x, u.y - F.y), foggy = F.on && gap < Math.min(110, F.r * 0.35), d = T ? E.dist(u, T) : 1e9, a = T ? E.ang(u, T) : 0, los = T ? !S.M.blocked(u, T) : false;
  const low = u.hp < u.max * 0.3 * A.nerve && u.shield < 1 && !(u.lockT > 0), scared = T && low && d < 430 && T.hp > u.hp * 0.7 && S.time < 118; let m;

  /* 走位 */
  if (foggy) { m = go(E, u, A, F.x + (u.x - F.x) * 0.3, F.y + (u.y - F.y) * 0.3, dt); if (gap < -20 && u.dashCd <= 0 && A.dashT <= 0) { A.dashT = 1; E.dash(u, Math.atan2(m[1], m[0])); } }
  else if (scared) { m = [A.fx, A.fy]; if (A.dashT <= 0 && d < 260) { A.dashT = rand(0.8, 2); E.dash(u, Math.atan2(A.fy, A.fx)); } }
  else if (T) {
    const grab = A.loot && A.loot.age != null && E.dist(u, A.loot) < 150 ? A.loot : null, c = Math.cos(a), s = Math.sin(a), px = -s * A.side, py = c * A.side;
    if (grab) m = go(E, u, A, grab.x, grab.y, dt); else if (!los || d > K.range + 26) m = go(E, u, A, T.x, T.y, dt); else if (K.kite && d < K.kite) m = [A.fx * 0.8 + px * 0.5, A.fy * 0.8 + py * 0.5]; else { const r = d > K.range ? 0.35 : d < K.range * 0.6 ? -0.5 : 0; m = [px + c * r, py + s * r]; }
    if (u.ammo < 1 && !K.kite && d < 190 && u.reloadT < K.reload * 0.6) m = [A.fx * 0.7 + px * 0.6, A.fy * 0.7 + py * 0.6]; /* 没弹药：先退开一点 */
  } else if (A.loot) {
    const p = A.loot, q = E.dist(u, p); if (p.age != null || q > Math.min(K.reach * 0.75, 260) || S.M.blocked(u, { x: p.x - (p.x - u.x) / q * 34, y: p.y - (p.y - u.y) / q * 34 })) m = go(E, u, A, p.x, p.y, dt); else { m = [0, 0]; if (A.fireT <= 0 && u.ammo >= 1 && !(p.fall > 0)) { E.attack(u, E.ang(u, p)); A.fireT = 0.25; } }
    if (p.gone || (p.hp != null && p.hp <= 0)) A.loot = null;
  } else { /* 没事做：往圈里逛；人少了就去找人 */
    if (u.hp < u.max * 0.6 && S.time - u.hurtAt < 9 && gap > 200) m = [A.fx * 0.5, A.fy * 0.5];
    else { const hunt = S.time > 45 || S.units.filter((v) => !v.dead).length <= 3; if (!A.goal || Math.hypot(A.goal[0] - u.x, A.goal[1] - u.y) < 70 || (A.goalT -= dt) <= 0) { A.goalT = rand(2.5, 5); let g = null; if (hunt) { const v = E.near(u, 2600, false); if (v) g = [v.x + rand(-90, 90), v.y + rand(-90, 90)]; } if (!g) { const q = rand(0, TAU), r = rand(0, F.r * 0.6); g = [clamp(F.x + Math.cos(q) * r, 90, 1830), clamp(F.y + Math.sin(q) * r, 90, 1830)]; } A.goal = g; } m = go(E, u, A, A.goal[0], A.goal[1], dt); }
  }

  /* 躲飞过来的东西：每一个只想一次 */
  for (const s of S.shots) {
    if (s.u === u || A.seen.has(s) || s.home2) continue; const x = u.x - s.x, y = u.y - s.y, c = Math.cos(s.ang), q = Math.sin(s.ang), p = x * c + y * q, w = -x * q + y * c; if (p < 0 || p > 330 || Math.abs(w) > (s.w || s.r) + 30) continue; A.seen.add(s); if (Math.random() > L.dodge) continue;
    const side = w >= 0 ? 1 : -1; A.sx = -q * side; A.sy = c * side; A.stepT = 0.34; if (s.dmg > 640 || s.w) { if (u.dashCd <= 0 && Math.random() < 0.7) E.dash(u, Math.atan2(A.sy, A.sx)); else E.jump(u); }
  }
  if (T && T.act && !T.act.done && T.K.heavy && d < T.K.reach + 24 && !A.seen.has(T.act)) { A.seen.add(T.act); if (Math.random() < L.dodge) { if (u.z <= 0 && Math.random() < 0.6) E.jump(u); else if (u.dashCd <= 0) E.dash(u, a + Math.PI + rand(-0.6, 0.6)); } } /* 对面在抡重的：跳起来 */
  if (A.stepT > 0) m = [A.sx, A.sy];

  /* 出手 */
  if (T && !u.run) {
    if (u.charge >= K.need && A.supT <= 0 && u.sealT <= 0) { A.supT = L.react * rand(0.8, 2.4); const w = los || ["ximeng", "xiling", "xiancai"].includes(u.char.id) ? K.wantSup(E, u, T, d) : null; if (w) E.cast(u, w[0] + rand(-L.aim, L.aim) * 0.6, w[1]); }
    if (K.again && u.cane && !u.cane.used && u.cane.age > 0.5 && d < 170 && E.dist(u.cane, T) > d + 90 && A.dashT <= 0) { A.dashT = 1.2; E.dash(u, a); }
    if (A.dashT <= 0 && u.dashCd <= 0 && !u.act && !scared) {
      const reach = K.reach; if (K.wantDash === "in" && los && d > reach * 0.85 && d < reach + 200 && u.ammo >= 1 && u.hp > u.max * 0.25) { A.dashT = rand(1, 3) + L.react * 2; if (Math.random() < 0.75) E.dash(u, a + rand(-0.15, 0.15)); }
      else if (K.wantDash === "out" && ((K.kite && d < K.kite * 0.8) || (u.char.id === "pulis" && (u.k.patch || 0) >= 3 && u.hp < u.max * 0.6))) { A.dashT = rand(0.8, 2); E.dash(u, Math.atan2(A.fy, A.fx)); }
    }
    const thru = d < K.reach * 0.98 + 14 && los; if (thru && u.ammo >= 1 && A.fireT <= 0 && !(scared && !K.kite && d > K.reach * 0.6) && !(T.rockT > 0)) {
      const t = K.spd2 ? d / K.spd2 : K.heavy ? 0.22 : 0.08, x = T.x + T.vx * t * L.lead - u.x, y = T.y + T.vy * t * L.lead - u.y, r = E.attack(u, Math.atan2(y, x) + rand(-L.aim, L.aim) * (K.kite ? 0.55 : 1)); if (r === true) A.fireT = L.react * rand(0.15, 0.9) + (u.ammo < 1 ? 0.1 : 0); else A.fireT = 0.04;
      if (u.z > 25 && !K.kite && !u.slam) A.fireT = 0;
    }
    if (u.z <= 0 && !K.kite && d < 130 && u.ammo >= 1 && u.jumpCd <= 0 && Math.random() < dt * (0.12 + L.dodge * 0.25)) E.jump(u); /* 偶尔跳起来往下砸 */
  }

  /* 卡住了：横着让一步 */
  let l = Math.hypot(m[0], m[1]); if (l > 1) { m[0] /= l; m[1] /= l; l = 1; } if (l > 0.4 && !u.act && !u.run && u.moved < K.spd * dt * 0.25 && !(u.rootT > 0)) { A.stuck += dt; if (A.stuck > 0.45) { A.stuck = 0; A.side *= -1; A.goal = null; A.wayT = 0; const q = Math.atan2(m[1], m[0]) + A.side * rand(1.2, 2.2); A.sx = Math.cos(q); A.sy = Math.sin(q); A.stepT = 0.3; } } else A.stuck = 0;
  u.mx = m[0]; u.my = m[1];
}
