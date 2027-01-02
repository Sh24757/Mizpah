/* 长夜争锋的电脑队友和对手（2026-12-27）。分两层：
     makeBrain  一队一个，像教练：每条路打到哪了、哪座塔要守、该不该去打唤潮者 / 长夜之影、大家往哪条路推
     think      每个人自己：买装备、加点、对线补刀、打野、抓人、打架、撤退、回城、躲技能
   难度（MOBA_LEVELS）只改：多久想一次、瞄得准不准、躲不躲、算不算提前量、大局想得多不多，还有伤害倍数。
   位置（role）：top 对抗路、jungle 打野、mid 中路、bot 发育路、sup 游走（跟着发育路）。 */
import { ITEMS, nextBuy } from "./moba-items.js?v=1798856697";

const cos = Math.cos, sin = Math.sin, hypot = (x, y) => Math.sqrt(x * x + y * y), rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const LANES = ["top", "mid", "bot"];

/* 一个人现在有多能打：血、等级、经济、大招好没好 */
export const power = (u) => (0.25 + 0.75 * u.hp / u.max) * (1 + 0.075 * u.lv) * (0.6 + u.earned / 6500) * (u.sk[2] && u.cd[2] <= 0 ? 1.12 : 1) * (u.K.ty === "tank" ? 0.95 : 1);

/* ================= 教练 ================= */
export function makeBrain(E, t) {
  const B = { t, wait: 0, lane: {}, goal: null, goalT: 0, late: false, sig: null };
  B.hear = (s) => { B.sig = { ...s, until: E.S.time + s.t }; if (s.k === "push") { B.goal = { k: "push", lane: s.lane }; B.goalT = s.t; } }; /* 有人叫：moba.js 的 signal */
  B.tick = (dt) => { if ((B.wait -= dt) > 0) return; B.wait = 0.5; const S = E.S, M = S.M;
    for (const k of LANES) {
      const len = M.lanes[k].len, stand = (q) => S.still.filter((w) => w.team === q && !w.dead && (w.lane === k || w.kind === "core")).map((w) => ({ w, s: M.laneOf(k, w.x, w.y, t)[0] })).sort((a, b) => (q === t ? b.s - a.s : a.s - b.s))[0], own = stand(t), foe = stand(1 - t); let a = -1, b = 1e9, na = 0, nb = 0;
      for (const m of S.mobs) { if (m.kind !== "minion" || m.dead || m.lane !== k) continue; const s = M.laneOf(k, m.x, m.y, t)[0]; if (m.team === t) { if (s > a) a = s; na++; } else { if (s < b) b = s; nb++; } }
      B.lane[k] = { len, own, foe, a, b, na, nb, front: na ? a : nb ? Math.min(b, own ? own.s + 260 : 700) : (own ? own.s : 500) + 260, lost: 3 - S.still.filter((w) => w.team === t && w.lane === k && !w.dead).length, won: 3 - S.still.filter((w) => w.team !== t && w.lane === k && !w.dead).length };
    }
    const mine = E.heroes(t), them = E.heroes(1 - t), T = S.time; B.late = T > 330 || LANES.some((k) => B.lane[k].won + B.lane[k].lost >= 3); B.up = mine.length - them.length; const wit = Math.max(0.3, S.units.find((u) => u.team === t && !u.me)?.L.wit ?? 0.75);
    /* 守：自己的塔旁边有两个以上的敌人，或者高地、水晶被打 */
    let need = null, ns = 0; for (const w of S.still) { if (w.team !== t || w.dead) continue; const n = them.filter((v) => E.shown(v, t) && E.dist(v, w) < 760).length, m = S.mobs.filter((q) => q.kind === "minion" && q.team !== t && !q.dead && E.dist(q, w) < 620).length, s = n * 1.2 + (m > 2 ? 0.7 : 0) + (w.tier >= 3 && (n || m > 2) ? 1.6 : 0); if (s > ns && s >= (w.tier >= 3 ? 1.6 : 2.2)) { ns = s; need = w; } }
    B.need = need; if ((B.goalT -= 0.5) > 0 && B.goal && live(B.goal)) return; B.goal = null; const camp = (k) => S.camps.find((c) => c.kind === k), up = (c) => c && c.live.some((m) => !m.dead), avg = mine.reduce((s, u) => s + u.lv, 0) / Math.max(1, mine.length);
    if (Math.random() < wit) { const sh = camp("shadow"), ti = camp("tide"); if (up(sh) && avg >= 8 && mine.length >= 4 && (B.up >= 2 || (B.up >= 1 && T > 420) || (T > 480 && Math.random() < 0.2)) && !need) return set("shadow", sh, 34); if (up(ti) && avg >= 5 && mine.length >= 4 && B.up >= 0 && !need && (B.up > 0 || Math.random() < 0.25)) return set("tide", ti, 26); }
    if (B.up >= 2 || (B.late && B.up >= 0) || S.omen[t] > T) { const k = LANES.slice().sort((a, b) => score(b) - score(a))[0]; B.goal = { k: "push", lane: k }; B.goalT = 16; }
  };
  const live = (g) => (g.camp ? g.camp.live.some((m) => !m.dead) : true) && !(B.need && B.need.tier >= 3 && g.k !== "push"), set = (k, camp, T) => { B.goal = { k, camp }; B.goalT = T; };
  const score = (k) => { const q = B.lane[k]; return q.won * 1.1 + q.front / q.len * 2 + (k === "mid" ? 0.35 : 0) + (B.goal && B.goal.lane === k ? 0.5 : 0); };
  /* 边路没人管的兵线：对面推得最深的那条 */
  B.side = (not) => LANES.filter((k) => k !== not).sort((a, b) => B.lane[a].front / B.lane[a].len - B.lane[b].front / B.lane[b].len)[0]; return B;
}

/* ================= 每个人 ================= */
export const makeBot = (u) => ({ t: rand(0, 0.4), T: null, mode: "lane", side: Math.random() < 0.5 ? 1 : -1, sideT: rand(0.6, 2), shopT: rand(0.2, 1), nerve: rand(0.85, 1.2), seen: new WeakSet(), stepT: 0, sx: 0, sy: 0, castT: 0, foes: [], pals: [], r: 1, job: null, campT: 0, camp: null, gank: null, gankT: rand(6, 14), stuck: 0, atkT: 0, home: false, first: u.role });
const reach = (u) => u.K.reach;

/* 加点：大招能点就点；前三级一样一点；之后主一技能 */
function points(E, u) { if (u.pts <= 0) return; const want = u.sk[0] && !u.sk[1] ? [2, 1, 0] : [2, 0, 1]; for (const i of want) if (E.upgrade(u, i)) return; }
function shop(E, u) { for (let k = 0; k < 4; k++) { const q = nextBuy(u.items, u.build, u.gold); if (!q.buy || !E.buy(u, q.buy)) return; } }

/* 看一圈：附近谁在、打不打得过 */
function scan(E, u, A) {
  const S = E.S; A.foes = S.units.filter((v) => v.team !== u.team && E.alivePick(v) && E.shown(v, u.team) && E.dist(u, v) < 900); A.pals = S.units.filter((v) => v !== u && v.team === u.team && !v.dead && E.dist(u, v) < 780); let a = power(u), b = 0; for (const v of A.pals) a += power(v) * (E.dist(u, v) < 520 ? 1 : 0.6); for (const v of A.foes) b += power(v) * (E.dist(u, v) < 600 ? 1 : 0.6);
  const under = (t) => S.still.find((w) => w.team === t && !w.dead && E.dist(w, u) < E.REACH + 40); A.mine = under(u.team); A.their = under(1 - u.team); if (A.mine) a += 0.9; if (A.their) b += 1.1; A.r = b > 0 ? a / b : 9; A.near = A.foes.length ? Math.min(...A.foes.map((v) => E.dist(u, v))) : 1e9;
  /* 挑谁打：近的、血少的、一两下就倒的 */
  let T = null, bs = 1e9; for (const v of A.foes) { const d = E.dist(u, v), hp = v.hp + v.shield, kill = hp < u.st.atk * 2.6 + 200 + 40 * u.lv ? 260 : 0, s = d + 340 * v.hp / v.max + (v.K.ty === "tank" ? 110 : 0) - kill - (v === A.T ? 90 : 0) + (S.still.some((w) => w.team !== u.team && !w.dead && E.dist(w, v) < E.REACH - 30) ? 260 : 0); if (s < bs) { bs = s; T = v; } } A.T = T;
}

/* 决定现在干什么 */
function decide(E, u, A) {
  const S = E.S, B = S.brains[u.team], hp = u.hp / u.max, T = A.T, d = T ? E.dist(u, T) : 1e9, L = u.L; scan(E, u, A); const inWell = hypot(u.x - S.M.well[u.team][0], u.y - S.M.well[u.team][1]) < 390; if (inWell && hp < 0.93) { A.mode = "heal"; return; }
  const low = 0.3 * A.nerve, tough = u.lockT > 0 || u.shield > u.max * 0.15 || u.spare; if (A.foes.length && !tough && ((hp < low && A.near < 760 && !(T && T.hp < T.max * 0.12 && d < reach(u) + 60)) || (A.r < 0.62 * A.nerve && A.near < 640))) { A.mode = "flee"; return; } if (A.mode === "flee" && A.foes.length && A.near < 700 && hp < low + 0.15) return;
  if (hp < 0.34 || (hp < 0.5 && A.mode === "home")) { A.mode = "home"; return; }
  if (T && !(A.their && A.r < 1.5)) { const pushy = A.r > 1.02 || (T.hp / T.max < 0.45 && hp > 0.42 && A.r > 0.8) || (u.role === "jungle" && A.gank && A.r > 0.9), bonus = B.goal || B.late ? 80 : 0; if (pushy && d < 560 + bonus) { A.mode = "fight"; return; } if (d < reach(u) + T.r + 60 && hp > 0.45 && A.r > 0.75) { A.mode = "poke"; return; } }
  const sig = B.sig && B.sig.until > S.time && B.sig.who !== u ? B.sig : null; if (sig && sig.k === "come" && !sig.who.dead && E.dist(u, sig.who) < 3600) { if (E.dist(u, sig.who) > 420) { A.mode = "go"; A.job = { x: sig.who.x, y: sig.who.y, r: 260 }; return; } } else if (sig && sig.k === "back" && hypot(u.x - sig.x, u.y - sig.y) < 1500) { A.mode = "flee"; return; }
  if (B.need && !(B.goal && B.goal.k === "push" && B.up >= 1)) { const w = B.need, q = E.dist(u, w), few = S.units.filter((v) => v.team === u.team && !v.dead && E.dist(v, w) < q).length; if (q < 420 || (few < (w.tier >= 3 ? 5 : 3) && q < (w.tier >= 3 ? 5000 : 2400))) { A.mode = "go"; A.job = { x: w.x, y: w.y, r: 190, w }; return; } }
  const G = B.goal; if (G && G.camp && (E.dist(u, G.camp) < 2600 || G.k === "shadow") && !(u.me)) { if (u.role !== "top" || G.k === "shadow" || E.dist(u, G.camp) < 1400) { A.mode = "beast"; A.camp = G.camp; return; } }
  if (u.role === "jungle" && !(G && G.k === "push" && (B.late || B.up >= 2))) { jungle(E, u, A, B, L); return; }
  let k = u.lane || "mid"; if (G && G.k === "push" && (B.late || B.up >= 2 || sig)) { k = G.lane; if (u.role === "top" && B.up < 2) k = B.side(G.lane); } else if (B.late) k = u.role === "top" ? B.side("mid") : u.role === "bot" || u.role === "sup" ? (B.lane.bot.won > 0 || B.lane.bot.lost > 0 ? "mid" : "bot") : "mid"; else if (u.role === "sup" && S.units.some((v) => v.team === u.team && v.role === "bot" && v.dead && v.wait - v.deadT > 6)) k = "mid"; A.mode = "lane"; A.lane = k;
}
/* 打野：先去最近的窝；有人冲得太前就去抓 */
function jungle(E, u, A, B, L) {
  const S = E.S; if (A.gank) { const g = A.gank; if (g.v.dead || (A.gankT -= L.react) < -7 || u.hp < u.max * 0.45 || !E.shown(g.v, u.team)) { A.gank = null; A.gankT = rand(9, 18) / L.wit; } else { A.mode = "go"; A.job = { x: g.v.x, y: g.v.y, r: 120 }; return; } }
  if (u.lv >= 4 && (A.gankT -= L.react) < 0 && u.hp > u.max * 0.6) { let b = null, bs = 1e9; for (const v of S.units) { if (v.team === u.team || v.dead || !E.shown(v, u.team)) continue; const k = v.lane || "mid", [s, off] = S.M.laneOf(k, v.x, v.y, u.team), q = B.lane[k]; if (off > 420 || !q || s > q.len * 0.56) continue; const d = E.dist(u, v); if (d > 2300) continue; const c = d + 900 * v.hp / v.max - (S.units.some((w) => w !== u && w.team === u.team && !w.dead && E.dist(w, v) < 700) ? 500 : 0); if (c < bs) { bs = c; b = v; } } if (b && bs < 2300) { A.gank = { v: b }; A.gankT = 0; } else A.gankT = 3; }
  if (!A.camp || !A.camp.live.some((m) => !m.dead) || A.campT < S.time) { let b = null, bs = 1e9; for (const c of S.camps) { if (c.kind === "tide" || c.kind === "shadow") continue; const up = c.live.some((m) => !m.dead), soon = c.next - S.time; if (!up && soon > 7) continue; if (c.team === 1 - u.team && (A.r < 1.4 || u.lv < 7)) continue; const s = S.M.walk(u.x, u.y, c.x, c.y) + (up ? 0 : soon * 260) - (c.kind === "buff" ? 380 : 0) + (c.team === 1 - u.team ? 900 : 0) + (c.kind === "crab" ? 200 : 0); if (s < bs) { bs = s; b = c; } } A.camp = b; A.campT = S.time + 14; }
  if (A.camp) A.mode = "beast"; else { A.mode = "lane"; A.lane = B.side(null); }
}

export function think(E, u, dt) {
  const S = E.S, A = u.ai, L = u.L; /* 一秒想二十来次就够了，中间那几帧照着上一次的方向走 */ if ((A.acc = (A.acc || 0) + dt) < 0.045 && !u.dead) { if (A.mv && !(u.recall > 0)) { u.mx = A.mv[0]; u.my = A.mv[1]; } return; } dt = A.acc; A.acc = 0; A.mv = null; if ((A.shopT -= dt) <= 0) { A.shopT = rand(0.8, 1.4); if (!u.me || E.isAuto()) shop(E, u); } points(E, u); if (u.dead) return; for (const k of ["t", "sideT", "stepT", "castT"]) A[k] -= dt; if (u.stunT > 0 || u.goldT > 0 || u.rockT > 0) { u.mx = u.my = 0; if (u.stunT > 0.3 && u.spell === "ai" && u.spellCd <= 0 && Math.random() < L.dodge * dt * 5) E.spell(u, 0); else if (u.stunT > 0.3 && u.K.s[2].free && u.sk[2] && !(u.cd[2] > 0) && u.hp < u.max * 0.7 && Math.random() < dt * 5) E.cast(u, 2, u.ang); return; } /* 岩谷：晕着也放得出止戈 */
  if (A.t <= 0) { A.t = L.react * rand(0.75, 1.25); decide(E, u, A); } if (A.sideT <= 0) { A.sideT = rand(0.8, 2.2); if (Math.random() < 0.55) A.side *= -1; } if (A.T && (A.T.dead || !E.alivePick(A.T) || !E.shown(A.T, u.team))) A.T = null;
  let m = [0, 0]; if (u.recall > 0) { if (A.mode !== "home" || A.near < 620) u.recall = 0; else { u.mx = u.my = 0; return; } }
  if (A.mode === "heal") { const [x, y] = S.M.well[u.team]; m = hypot(u.x - x, u.y - y) > 120 ? E.goTo(u, x, y, dt) : [0, 0]; }
  else if (A.mode === "home") m = goHome(E, u, A, dt); else if (A.mode === "flee") m = flee(E, u, A, dt); else if (A.mode === "fight" && A.T) m = fight(E, u, A, dt, true); else if (A.mode === "poke" && A.T) m = fight(E, u, A, dt, false); else if (A.mode === "beast" && A.camp) m = hunt(E, u, A, dt); else if (A.mode === "go" && A.job) m = goJob(E, u, A, dt); else m = laning(E, u, A, dt);
  help(E, u, A); m = dodge(E, u, A, m, L);
  /* 卡住了：横着让一步 */
  let l = hypot(m[0], m[1]); if (l > 1) { m[0] /= l; m[1] /= l; l = 1; } if (l > 0.4 && !u.act && !u.run && !u.wind && u.moved < u.st.spd * dt * 0.2 && !(u.rootT > 0) && !(u.slowT > 0)) { if ((A.stuck += dt) > 0.5) { A.stuck = 0; A.side *= -1; u.nav = null; const q = Math.atan2(m[1], m[0]) + A.side * rand(1, 2); A.sx = cos(q); A.sy = sin(q); A.stepT = 0.3; } } else A.stuck = 0; u.mx = m[0]; u.my = m[1]; A.mv = m;
}

/* ---------- 回城、撤退 ---------- */
/* 往家那边最近的一座自己的塔 */
function haven(E, u) { const S = E.S, W = S.M.well[u.team]; let b = null, bs = 1e9; const h = hypot(u.x - W[0], u.y - W[1]); for (const w of S.still) { if (w.team !== u.team || w.dead) continue; const q = hypot(w.x - W[0], w.y - W[1]); if (q > h - 60) continue; const d = E.dist(u, w); if (d < bs) { bs = d; b = w; } } return b && bs > 150 ? [lerp(b.x, W[0], 0.05), lerp(b.y, W[1], 0.05)] : W; }
function goHome(E, u, A, dt) { const S = E.S; if (A.near > 900 && S.time - u.hurtAt > 2.5 && !A.their && !S.mobs.some((q) => q.team !== u.team && !q.dead && q.kind === "minion" && E.dist(q, u) < 420)) { if (E.recall(u)) return [0, 0]; } const p = haven(E, u); return E.goTo(u, p[0], p[1], dt); }
function flee(E, u, A, dt) {
  const p = haven(E, u), m = E.goTo(u, p[0], p[1], dt), a = Math.atan2(m[1], m[0]), n = A.near; if (A.castT <= 0) { for (const i of [1, 0, 2]) { const s = u.K.s[i]; if (!u.sk[i] || u.cd[i] > 0) continue; const k = s.ai.k; if ((k === "out" || k === "both") && n < 420) { if (E.cast(u, i, a, [cos(a) * 200, sin(a) * 200])) { A.castT = 0.4; break; } } else if (k === "mend" && u.hp < u.max * 0.8) { if (E.cast(u, i, a)) { A.castT = 0.3; break; } } else if (i === 2 && s.ai.hp && n < s.ai.r && u.hp < u.max * s.ai.hp) { if (E.cast(u, i, A.T ? E.ang(u, A.T) : a)) { A.castT = 0.4; break; } } else if (k === "hit" && s.cc !== 0 && n < 240 && A.T && Math.random() < 0.3) { const q = aimAt(E, u, A.T, s); if (q && E.cast(u, i, q[0], q[1])) { A.castT = 0.4; break; } } } }
  if (u.spellCd <= 0 && n < 330 && u.hp < u.max * 0.32 && Math.random() < dt * 4) { if (u.spell === "xi") E.spell(u, a); else if (u.spell === "kong" || u.spell === "jing") E.spell(u, a); else if (u.spell === "nu" && n < 120 && A.T) E.spell(u, E.ang(u, A.T)); } if (u.hp < u.max * 0.22 && n < 260 && Math.random() < dt * 3) E.use(u); return m;
}
function goJob(E, u, A, dt) { const J = A.job, d = hypot(J.x - u.x, J.y - u.y); clear(E, u, A, 0); return d > J.r ? E.goTo(u, J.x, J.y, dt) : [cos(E.S.time + u.id) * 0.3, sin(E.S.time * 1.3 + u.id) * 0.3]; }

/* ---------- 放技能 ---------- */
/* 瞄一个人：算提前量，再瞄歪一点。返回 [朝哪, 落点]，够不着返回空 */
function aimAt(E, u, t, s, err = 1) { const L = u.L, d = E.dist(u, t), T = ((s.spd ? d / s.spd : 0) + (s.aim.k === "spot" && !s.aim.fix ? 0.45 : s.act ? s.act[2] : 0)) * L.lead, x = t.x + (t.vx || 0) * T - u.x, y = t.y + (t.vy || 0) * T - u.y, l = hypot(x, y) || 1, R = s.aim.r || 200, a = Math.atan2(y, x) + rand(-L.aim, L.aim) * 0.6 * err, m = Math.min(l, R); return [a, [cos(a) * m, sin(a) * m]]; }
/* 一条线、一圈里能打到几个 */
function count(E, u, s, a, off) { const q = s.aim, c = q.k === "spot" ? { x: u.x + (q.fix ? cos(a) * q.r : off[0]), y: u.y + (q.fix ? sin(a) * q.r : off[1]) } : u; let n = 0; for (const v of E.foes(u)) { if (v.dead) continue; const x = v.x - u.x, y = v.y - u.y; let hit = false; if (q.k === "line") { const p = x * cos(a) + y * sin(a); hit = p > 0 && p < q.r && Math.abs(-x * sin(a) + y * cos(a)) < q.w + v.r; } else if (q.k === "arc") hit = hypot(x, y) < q.r && Math.abs(E.diff(Math.atan2(y, x), a)) < q.a / 2; else hit = hypot(v.x - c.x, v.y - c.y) < (q.k === "spot" ? q.R : q.r); if (hit) n += v.kind === "hero" ? 3 : 1; } return n; }
/* 打架时放技能。all：全力打 */
function skills(E, u, A, T, d, all) {
  if (A.castT > 0 || u.lock > 0 || u.run) return; const L = u.L, hp = u.hp / u.max, th = T.hp / T.max; for (const i of [2, 1, 0]) { const s = u.K.s[i], q = s.ai; if (!u.sk[i] || u.cd[i] > 0) continue; const R = q.r || s.aim.r; let go = null;
    if (q.k === "hit") { if (d > R + T.r) continue; if (q.marks && (T.marks || 0) < q.marks && !(th < 0.25)) continue; if (i === 2 && !(all && (th < 0.72 || A.foes.length > 1 || (q.hp && hp < q.hp)))) continue; go = aimAt(E, u, T, s); if (s.aim.k !== "ring" && s.aim.k !== "arc" && !s.aim.fix && i < 2 && count(E, u, s, go[0], go[1]) < 1) go = null; }
    else if (q.k === "in" || q.k === "both") { if (!all || d > R + 30 || d < reach(u) * 0.8 + T.r) continue; if (A.their && th > 0.3) continue; go = [E.ang(u, T) + rand(-L.aim, L.aim) * 0.3, null]; }
    else if (q.k === "out") { if (d > 210 || u.K.far !== true || T.K.far) continue; const a = E.ang(T, u) + A.side * 0.5; go = [a, [cos(a) * 200, sin(a) * 200]]; }
    else if (q.k === "buff") { if (q.when ? !q.when(E, u) : !all || d > R || (q.hp && hp > q.hp && th > 0.5)) continue; if (q.mates && !A.pals.length && hp > 0.6) continue; go = [E.ang(u, T), null]; } else continue;
    if (go && E.cast(u, i, go[0], go[1])) { A.castT = L.react * rand(0.5, 1.4); return; } }
}
/* 给队友：缝补、守望灯、惊·醒 */
function help(E, u, A) {
  if (A.castT > 0) return; for (let i = 0; i < 3; i++) { const s = u.K.s[i]; if (s.ai.k !== "mend" || !u.sk[i] || u.cd[i] > 0) continue; const w = [u, ...E.allies(u, s.ai.r)].some((v) => v.hp < v.max * 0.72 && (E.S.time - v.hurtAt < 6 || v.hp < v.max * 0.5)); if (w && E.cast(u, i, u.ang)) { A.castT = 0.3; return; } }
  if (u.spell === "jing" && u.spellCd <= 0 && A.foes.length && [u, ...E.allies(u, 500)].some((v) => v.hp < v.max * 0.42)) E.spell(u, 0); if (u.spell === "kong" && u.spellCd <= 0 && A.mode === "fight" && u.hp < u.max * 0.5 && A.near < 300) E.spell(u, 0); const k = u.items.find((id) => ITEMS[id].use); if (k === "watch" && A.foes.length > 1 && A.pals.length && u.hp < u.max * 0.75) E.use(u); if (k === "hourglass" && u.hp < u.max * 0.25 && A.near < 420 && Math.random() < 0.1) E.use(u);
}
/* 打一个人 */
function fight(E, u, A, dt, all) {
  const T = A.T, d = E.dist(u, T), a = E.ang(u, T), R = reach(u) + T.r, c = cos(a), s = sin(a), px = -s * A.side, py = c * A.side; skills(E, u, A, T, d, all); if (u.spellCd <= 0 && all) { if (u.spell === "nu" && d < 105 && Math.random() < dt * 5) E.spell(u, a); else if (u.spell === "xi" && T.hp < T.max * 0.16 && d > R + 40 && d < R + 270 && Math.random() < dt * 3 * u.L.wit) E.spell(u, a); }
  if (d <= R) E.attack(u, T); if (u.wind) return [0, 0];
  if (u.K.far) { const soft = !T.K.far && d < R * 0.55 && u.atkT > 0.1; if (soft) { const p = haven(E, u), q = E.goTo(u, p[0], p[1], dt); return [q[0] * 0.8 - c * 0.5 + px * 0.2, q[1] * 0.8 - s * 0.5 + py * 0.2]; } if (d > R - 14) return all ? E.goTo(u, T.x, T.y, dt) : [c * 0.6, s * 0.6]; return u.atkT > 0.18 ? [px * 0.7 - c * (d < R * 0.8 ? 0.4 : 0), py * 0.7 - s * (d < R * 0.8 ? 0.4 : 0)] : [0, 0]; }
  if (d > R - 12) return all ? E.goTo(u, T.x, T.y, dt) : [c * 0.5, s * 0.5]; return u.atkT > 0.25 ? [px * 0.35 + c * 0.2, py * 0.35 + s * 0.2] : [0, 0];
}

/* ---------- 打野怪 ---------- */
function hunt(E, u, A, dt) {
  const S = E.S, C = A.camp, L5 = C.live.filter((m) => !m.dead); if (!L5.length) { if (C.next - S.time < 12) { const d = E.dist(u, C); return d > 130 ? E.goTo(u, C.x, C.y, dt) : [0, 0]; } A.camp = null; return [0, 0]; } let t = null, bs = 1e9; for (const m of L5) { const s = E.dist(u, m) + m.hp / m.max * 90; if (s < bs) { bs = s; t = m; } } const d = E.dist(u, t), R = reach(u) + t.r;
  if (t.big && (d > 700 || !(t.foeAt > S.time - 6))) { const n = S.units.filter((v) => v.team === u.team && !v.dead && E.dist(v, t) < 720).length; if (n < 3) { const q = E.ang(t, u); return E.dist(u, t) > 460 ? E.goTo(u, t.x, t.y, dt) : [cos(q) * 0.2, sin(q) * 0.2]; } } /* 大的等人齐了再打 */
  if (A.castT <= 0) for (const i of [0, 1, 2]) { const s = u.K.s[i]; if (!u.sk[i] || u.cd[i] > 0 || (i === 2 && !t.big) || s.ai.k === "mend" || s.ai.k === "out" || (s.ai.k !== "hit" && i === 1 && d < 160 && !t.big)) continue; const r = s.ai.r || s.aim.r; if (d > r + t.r) continue; if (s.ai.k === "hit" || t.big) { const q = aimAt(E, u, t, s, 0.3); if (E.cast(u, i, q[0], q[1])) { A.castT = 0.35; break; } } }
  if (u.spell === "nu" && u.spellCd <= 0 && d < 110 && t.hp < 720 + 95 * u.lv && (t.big || t.max > 2400)) E.spell(u, E.ang(u, t)); if (d <= R) E.attack(u, t); if (u.wind) return [0, 0]; if (d > R - 8) return E.goTo(u, t.x, t.y, dt); return [0, 0];
}

/* ---------- 对线 ---------- */
/* 打附近的兵：能补刀的先补；能扫到三个就用技能清 */
function clear(E, u, A, eager = 1) {
  const S = E.S, R = reach(u); let b = null, bs = 1e9, w = null; for (const m of S.mobs) { if (m.team === u.team || m.dead || (m.kind === "beast" && !(m.foeAt > S.time - 3)) || !E.shown(m, u.team)) continue; const d = E.dist(u, m) - m.r; if (d > R) continue; const s = m.hp < u.st.atk * 1.05 ? -1000 + m.hp : m.hp + (m.c === "ranged" ? -200 : 0); if (s < bs) { bs = s; b = m; } } for (const v of S.still) if (v.team !== u.team && !v.dead && E.dist(u, v) - v.r <= R) w = v;
  if (eager && A.castT <= 0 && Math.random() < 0.5) for (const i of [0, 1]) { const s = u.K.s[i]; if (!s.ai.wave || !u.sk[i] || u.cd[i] > 0) continue; const near = S.mobs.filter((m) => m.kind === "minion" && m.team !== u.team && !m.dead && E.dist(u, m) < (s.ai.r || s.aim.r)); if (near.length < 3) continue; const t = near[Math.floor(Math.random() * near.length)], q = aimAt(E, u, t, s, 0.3); if (count(E, u, s, q[0], q[1]) >= 3 && E.cast(u, i, q[0], q[1])) { A.castT = 0.5; break; } } if (b && (bs < 0 || !w || S.time % 4 > 1)) return E.attack(u, b), b; if (w) { E.attack(u, w); return w; } return b;
}
function laning(E, u, A, dt) {
  const S = E.S, M = S.M, B = S.brains[u.team], k = A.lane || u.lane || "mid", q = B.lane[k]; if (!q) return [0, 0]; const [s, off] = M.laneOf(k, u.x, u.y, u.team), far = u.K.far; if (off > 700 || Math.abs(s - q.front) > 2600) { const [x, y] = M.laneAt(k, Math.max(300, Math.min(q.front - 160, q.own ? q.own.s + 260 : q.front)), u.team); clear(E, u, A, 0); return E.goTo(u, x, y, dt); }
  const foeT = q.foe ? q.foe.s : q.len, tank = q.foe ? S.mobs.filter((m) => m.kind === "minion" && m.team === u.team && !m.dead && E.dist(m, q.foe.w) < E.REACH).length : 0, w = q.foe && q.foe.w, hot = w && w.tgt === u; let goal = q.nb && q.b < q.front + 420 ? q.b - (far ? reach(u) * 0.72 : 30) : q.front - (far ? 110 : 10); if (u.role === "sup" && !A.goalPush) goal -= far ? 30 : 60;
  if (q.na === 0) goal = Math.min(goal, (q.own ? q.own.s : 400) + 230); const lim = foeT - E.REACH - 70; if (goal > lim) goal = tank >= 2 && u.hp > u.max * 0.5 && !hot && A.r > 0.95 ? Math.min(foeT - w.r - reach(u) * 0.9, goal + (w.lone ? 0 : 400)) : lim; if (hot || (tank < 1 && s > foeT - E.REACH + 10)) { const [x, y] = M.laneAt(k, Math.max(200, lim - 80), u.team); return E.goTo(u, x, y, dt); }
  const n = S.units.filter((v) => v.team === u.team && !v.dead && v !== u && E.dist(v, u) < 300).length, spread = (u.id % 5 - 2) * (n ? 66 : 38), t = clear(E, u, A, 1); if (u.wind) return [0, 0]; const [x, y] = M.laneAt(k, clamp(goal, 150, q.len - 200), u.team), [x2, y2] = M.laneAt(k, clamp(goal + 40, 190, q.len - 160), u.team), l = hypot(x2 - x, y2 - y) || 1, X = x - (y2 - y) / l * spread, Y = y + (x2 - x) / l * spread, d = hypot(X - u.x, Y - u.y);
  if (t && !far && E.dist(u, t) - t.r > reach(u) - 6) return E.goTo(u, t.x, t.y, dt); if (d > 60) return E.goTo(u, X, Y, dt); if (!t && !far && q.nb && q.b < s + 260) { let b = null, bd = 420; for (const m of S.mobs) if (m.kind === "minion" && m.team !== u.team && !m.dead) { const e = E.dist(u, m); if (e < bd) { bd = e; b = m; } } if (b) return E.goTo(u, b.x, b.y, dt); } return [cos(S.time * 1.1 + u.id * 2) * 0.25, sin(S.time * 1.4 + u.id * 3) * 0.25];
}

/* 躲飞过来的技能：每一个只想一次 */
function dodge(E, u, A, m, L) {
  for (const s of E.S.shots) { if (s.at || !s.u || s.u.team === u.team || s.home2 || A.seen.has(s)) continue; const x = u.x - s.x, y = u.y - s.y, c = cos(s.ang), q = sin(s.ang), p = x * c + y * q, w = -x * q + y * c; if (p < 0 || p > 420 || Math.abs(w) > (s.w || s.r) + 34) continue; A.seen.add(s); if (Math.random() > L.dodge) continue; const side = w >= 0 ? 1 : -1; A.sx = -q * side; A.sy = c * side; A.stepT = 0.34; }
  return A.stepT > 0 ? [A.sx, A.sy] : m;
}
