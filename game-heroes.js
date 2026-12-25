/* 闯关（不死长夜，game.js）里六个后来加的角色的机制：岩心、潮琳、藤希、尘洛、凯里、高尔德。
   竞技场（fighter.js）那套是打人的，这里是打怪的版本：数值尽量照竞技场，打怪用不上的地方做了简化。
   game.js 在固定的几个地方问这里（heroKit 返回的对象，没有的方法就跳过）：
   mv / start / next 招式；attack / heavy / heavyUp / skill / release / dodge 按键；tick / state 每帧；
   hurt / armored / fatal 挨打；melee / dealt 打中；dmg / spd 倍率；rig / rigSt 画人；drawUnder / drawOver / hud 画别的。
   注意：新代码里的说明一律用这种块注释，不要在一行中间写双斜杠注释（以前出过把代码写进注释的坑）。 */
import { guardMv, drawWall } from "./gaoerde.js?v=1798174717";
import { drawMinions, KING_DEF } from "./kairi.js?v=1798174717";
import { dashPose } from "./moves.js?v=1798174717";
import { KEEP } from "./cloud.js?v=1798174717";
import { sfx } from "./sfx.js?v=1798174717";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

export function heroKit(char, A) {
  if (char.stone) return stoneKit(char, A);
  if (char.tide) return tideKit(char, A);
  if (char.wind) return windKit(char, A);
  if (char.analyze) return analyzeKit(char, A);
  if (char.king) return kingKit(char, A);
  if (char.guard) return guardKit(char, A);
  return null;
}

/* 共用：打一下怪，能量自己算（en = 这一下给多少大招能量，0 = 不给）。返回有没有真的掉血 */
function hitter(A) {
  return (f, dmg, o = {}) => {
    const P = A.P(), S = A.S();
    if (!f || f.st === "dead") return false;
    const e = P.enDone, hp = f.hp; P.enDone = true;
    A.hitFoe(f, o.fixed !== false ? Math.max(1, Math.round(dmg)) : dmg, o.kb || 0, o.up || 0, o.dir || P.face, !!o.heavy, o.cc === false, !!o.noRec, o.fixed !== false);
    P.enDone = e;
    const ok = f.hp < hp;
    if (ok && o.en) A.gainEn(o.en * S.mods.energy);
    return ok;
  };
}
const alive = (S) => S.foes.filter((f) => f.st !== "dead");
const box = (f) => ({ x0: f.x - f.w / 2, x1: f.x + f.w / 2, y0: f.y - f.h, y1: f.y });
const stunFoe = (f, t) => { if (f.type === "boss" || f.kind === "weiyuan" || f.type === "feast" || f.st === "dead") return; f.st = "hurt"; f.stun = Math.max(f.stun || 0, t); f.plan = null; };
const freeSt = (P) => P.st === "idle" || P.st === "run" || P.st === "jump";
function bar(ctx, x, y, w, k, col, label) {
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(k, 0, 1), 5);
  if (label) { ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = col; ctx.fillText(label, x + w + 6, y + 6); }
}
/* 脚下站得住的高度：x 处、y 以下最近的平台顶，没有就是地面 */
function surfaceAt(A, x, y) {
  const S = A.S(), G = A.GROUND(); let top = G;
  for (const pl of S.plats || []) { const t = G - pl.h; if (x >= pl.x && x <= pl.x + pl.w && t >= y - 24 && t < top) top = t; }
  return top;
}

/* ---------------- 岩心：重击 = 强化下一下普攻；大招 恒定；被动 不动如岩 ---------------- */
function stoneKit(char, A) {
  const K = char.stone; let b = 0, idle = 0, empT = 0, empCd = 0, constT = 0, tip = 0, empOn = false, empHit = false;
  const add = (v) => { b = Math.min(100, b + v); idle = 3; };
  return {
    pow: () => empOn, rig: () => ({ pow: empOn }), /* 这一刀是强化过的：石头崩得更大（strikes.js） */
    heavy(down) {
      const P = A.P();
      if (!down || constT > 0) return true;
      if (empCd > 0 || empT > 0) return true;
      if (!(freeSt(P) || P.st === "attack")) return true;
      empCd = K.empCd; empT = K.emp; A.text(P.x, P.y - 120, "强化", char.colors.glow); A.burst(P.x, P.y - 45, char.colors.glow, 10, 160);
      return true;
    },
    start(name, M) {
      if (name === "heavy") return M;
      empOn = empT > 0; empHit = false;
      if (empOn) { empT = 0; return { ...M, dmg: M.dmg * K.empDmg, cc: false, t: M.a1 + K.empRec }; }
      return M; /* 普攻后摇和竞技场一样，看 moves.js 的 TANK_REC */
    },
    melee() {
      const P = A.P();
      if (empOn && !empHit && !(constT > 0)) { empHit = true; P.en = Math.max(P.en, 100); A.text(P.x, P.y - 140, "大招刷新", "#e8d8a8", true); }
    },
    dealt(f, dmg) { if (dmg > 0) add(K.deal); },
    noEn: () => constT > 0,
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || constT > 0 || ["hurt", "skill", "aim", "dodge"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; constT = K.ult; P.vx = 0; S.flash = 0.15; S.shake = 6; sfx.skill(char.id);
      if (P.st === "attack") { P.st = "idle"; P.move = null; }
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true); A.burst(P.x, P.y - 40, char.colors.glow, 24, 240, 0);
      return true;
    },
    locked: () => constT > 0,
    tick(dt) {
      const P = A.P();
      empT = Math.max(0, empT - dt); empCd = Math.max(0, empCd - dt); tip -= dt;
      if (constT > 0) {
        constT -= dt; b = 100; idle = 3; P.vx = 0;
        if (constT <= 0) { constT = 0; const sh = Math.round(P.max * K.shield); A.addLayer(P, sh, 5); A.text(P.x, P.y - 125, "护盾 +" + sh, "#e9f2ff", true); }
      }
      idle -= dt; if (idle <= 0 && b > 0) b = Math.max(0, b - 12 * dt);
      /* 按住重击：自动强化并挥剑，收招后还按着就接下一刀 */
      if (A.input.heavyHeld && P.ground && (P.st === "idle" || P.st === "run") && !(constT > 0)) {
        if (!(empT > 0) && !(empCd > 0)) { empCd = K.empCd; empT = K.emp; A.text(P.x, P.y - 120, "强化", char.colors.glow); }
        if (empT > 0) A.attack();
      }
    },
    hurt(dmg) {
      const P = A.P();
      add(K.take);
      if (constT > 0) { if (tip <= 0) { tip = 0.4; A.text(P.x, P.y - 118, "不可选中", "#d8c79a"); } return null; }
      return Math.max(1, Math.round(dmg * (1 - 0.2 * b / 100)));
    },
    drawOver(ctx, cam) {
      const P = A.P(), x = P.x - cam;
      if (constT > 0) {
        ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(P.anim * 8); ctx.fillStyle = "#d8c79a"; ctx.strokeStyle = "#fff3cf"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, P.y - 46, 36, 58, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 0.8; ctx.stroke(); ctx.restore();
        ctx.fillStyle = "#e8d8a8"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(`恒定 ${constT.toFixed(1)}`, x, P.y - 116);
      }
      if (empT > 0) {
        ctx.save(); ctx.strokeStyle = `rgba(232,216,168,${0.55 + 0.3 * Math.sin(P.anim * 12)})`; ctx.lineWidth = 3; ctx.shadowColor = "#e8d8a8"; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.ellipse(x, P.y + 2, 30, 8, 0, 0, 7); ctx.stroke(); ctx.restore();
      }
    },
    hud(ctx, x, y) { bar(ctx, x, y, 110, b / 100, "#c9a96a", `不动如岩 减伤 ${Math.round(20 * b / 100)}%`); }
  };
}

/* ---------------- 潮琳：点攻 = 水弹；重击 = 水潭（最多两个，踩进去传到另一个）；大招 开渠；被动 归潮 ---------------- */
function tideKit(char, A) {
  const T = { basicCd: 0.5, /* 普攻多久能放一发，和竞技场一样 */ heavyCd: 1.5, warpCd: 2, rewind: 3, ultDash: 1.5, line: 20, poolRange: 420, radius: 60, life: 8, reviveHp: 0.2, ultRange: 275 };
  const hit = hitter(A);
  let pools = [], shots = [], cursor = null, castCd = 0, warpCd = 0, readyAt = 0, hurtLog = [], line = null, flow = null, ultPool = null, gate = 0, revived = false, shift = 0, tap = 0, alt = false;
  const en = char.energy;
  const nearest = (list, P) => list.filter((p) => p.life > 0).reduce((best, p) => (!best || Math.hypot(p.x - P.x, p.y - P.y) < Math.hypot(best.x - P.x, best.y - P.y) ? p : best), null);
  function rewind() {
    const P = A.P();
    hurtLog = hurtLog.filter((h) => P.anim - h.at <= T.rewind);
    if (!hurtLog.length || P.hp >= P.max) return;
    const best = hurtLog.reduce((a, b) => (b.dmg > a.dmg ? b : a)); hurtLog.splice(hurtLog.indexOf(best), 1);
    const heal = Math.min(best.dmg, P.max - P.hp); P.hp += heal; A.text(P.x, P.y - 128, "回溯 +" + Math.round(heal), "#9ff0d8", true);
  }
  function moveTo(pool) {
    const P = A.P();
    A.burst(P.x, P.y - 14, char.colors.glow, 12, 140);
    Object.assign(P, { x: pool.x, y: pool.y, vx: 0, vy: 0, ground: true, st: "idle", t: 0, move: null, M: null, jumps: 0, airDash: false, airLeap: false, lungeT: 0, queued: false, buf: null });
    shift = 0.36; gate = 1; cursor = null;
    A.burst(P.x, P.y - 14, char.colors.glow, 18, 195);
  }
  function strike(from, to) {
    const S = A.S(); line = { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, life: 0.32 };
    const dx = to.x - from.x, dy = to.y - from.y, L2 = dx * dx + dy * dy; if (!L2) return;
    for (const f of alive(S)) {
      const cx = f.x - from.x, cy = f.y - f.h / 2 - from.y + 19, along = (cx * dx + cy * dy) / L2;
      if (along < 0 || along > 1) continue;
      const px = from.x + dx * along, py = from.y - 19 + dy * along;
      if (Math.abs(f.x - px) > f.w / 2 + 27 || py < f.y - f.h - 10 || py > f.y + 10) continue;
      hit(f, T.line, { dir: Math.sign(dx) || 1, cc: false, en: en.line });
    }
  }
  function cast(pt) {
    const P = A.P();
    if (castCd > 0) { A.text(P.x, P.y - 118, `水潭冷却 ${castCd.toFixed(1)}`, "#b4f9e6"); return; }
    const x = clamp(clamp(pt.x, P.x - T.poolRange, P.x + T.poolRange), 30, A.WORLD() - 30), y = surfaceAt(A, x, pt.y);
    castCd = T.heavyCd; const dir = Math.sign(x - P.x) || P.face; P.face = dir;
    const dur = clamp(Math.hypot(x - P.x, y - P.y + 42) / 1400, 0.15, 0.57);
    shots.push({ heavy: true, ox: P.x + dir * 15, oy: P.y - 42, x, y, t: 0, dur, dir, dmg: Math.round(A.ATK() * 1.9) });
    sfx.shoot(char.id, "wave");
  }
  function defaultPoint() {
    const P = A.P(), f = A.nearFoe(T.poolRange + 80);
    if (f) return { x: f.x, y: f.fly ? A.GROUND() : f.y };
    return { x: P.x + P.face * 240, y: P.ground ? P.y : A.GROUND() };
  }
  const shotPt = (s, t) => { const k = clamp(t / s.dur, 0, 1); return { x: s.ox + (s.x - s.ox) * k, y: s.oy + (s.y - s.oy) * k - Math.sin(k * Math.PI) * (s.heavy ? 50 : 0) }; };
  const K = {
    attack() {
      const P = A.P(), S = A.S();
      if (P.anim < readyAt) { tap = P.anim + 0.3; return true; } /* 点早了先记着，到点自动放 */
      if (S.over || !A.canAct()) return true;
      if (P.st === "attack") return true;
      const f = A.nearFoe(900), dir = f ? Math.sign(f.x - P.x) || P.face : P.face;
      const x = f ? clamp(f.x, P.x - 520, P.x + 520) : P.x + dir * 240, y = f ? f.y - f.h / 2 : P.y - 42;
      readyAt = P.anim + T.basicCd; tap = 0; alt = !alt; P.face = dir;
      shots.push({ heavy: false, ox: P.x + dir * 15, oy: P.y - 42, x, y, t: 0, dur: clamp(Math.hypot(x - P.x, y - P.y + 42) / 1400, 0.12, 0.5), dir, dmg: Math.round(A.ATK() * A.mv("l1").dmg * 2) });
      P.act = (P.act || 0) + 1; P.st = "attack"; P.move = alt ? "l1" : "l2"; /* 两个抬手的动作换着来 */ P.t = 0; P.queued = false; P.hitSet = new Set(); P.slashed = true; P.lsDone = true; P.enDone = true;
      P.M = { t: 0.26, a0: 9, a1: 9.1, rx: 0, ry: 0, dmg: 0, kb: 0, up: 0, step: 0, cc: false };
      sfx.shoot(char.id, "arrow");
      return true;
    },
    heavy(down) {
      const P = A.P();
      if (!down || A.S().over || !(A.canAct() || P.st === "attack")) return true;
      cast(cursor || defaultPoint()); cursor = null;
      return true;
    },
    aim(d) {
      const P = A.P();
      if (!d) { cursor = null; return; }
      if (!cursor) cursor = defaultPoint();
      cursor.x = clamp(cursor.x + d[0], Math.max(30, P.x - T.poolRange), Math.min(A.WORLD() - 30, P.x + T.poolRange));
      cursor.y = clamp(cursor.y + d[1], 100, A.GROUND());
    },
    newMap() { pools = []; shots = []; cursor = null; line = null; flow = null; ultPool = null; }, /* 进下一夜，地图换了：上一张图上的水潭、水弹清掉 */
    castAim() { if (!cursor) return; const P = A.P(); if (!A.S().over && (A.canAct() || P.st === "attack")) cast(cursor); cursor = null; },
    release(dx) {
      const P = A.P(), S = A.S();
      const dir = Math.sign(dx) || P.face; P.face = dir; P.en -= 100; P.ultAt = P.anim; P.st = "idle"; P.t = 0;
      S.flash = 0.2; S.shake = 6; sfx.skill(char.id); A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true);
      if (flow && !flow.pooled) placeUlt();
      flow = { x: P.x, y: P.y, dir, t: 0, pooled: false };
      for (const f of alive(S)) {
        const along = (f.x - P.x) * dir;
        if (along < -10 || along > T.ultRange + f.w / 2 || f.y < P.y - 85 || f.y - f.h > P.y + 20) continue;
        hit(f, Math.round(A.ATK() * 1.5 * 2), { kb: 410, up: 45, dir, heavy: true, en: 0 });
      }
      S.shots = S.shots.filter((s) => !((s.x - P.x) * dir > -10 && (s.x - P.x) * dir < T.ultRange && Math.abs(s.y - P.y + 40) < 80));
      return true;
    },
    dodge() {
      const P = A.P(), u = ultPool;
      if (!u || P.anim > u.until || !pools.includes(u.pool) || u.pool.life <= 0) { ultPool = null; return false; }
      if (["hurt", "skill", "aim"].includes(P.st) || A.S().over) return false;
      ultPool = null; const from = { x: P.x, y: P.y };
      moveTo(u.pool); warpCd = T.warpCd; rewind(); strike(from, u.pool);
      A.text(P.x, P.y - 112, "穿潮", char.colors.glow, true);
      return true;
    },
    tick(dt) {
      const P = A.P(), S = A.S();
      castCd = Math.max(0, castCd - dt); warpCd = Math.max(0, warpCd - dt); shift = Math.max(0, shift - dt);
      if (tap && (P.anim > tap || cursor || P.st === "hurt" || P.hp <= 0)) tap = 0;
      if (tap && P.anim >= readyAt && P.st !== "attack" && A.canAct()) K.attack();
      if (line && (line.life -= dt) <= 0) line = null;
      pools = pools.filter((p) => (p.life -= dt) > 0);
      if (flow) { flow.t += dt; if (!flow.pooled && flow.t >= 0.24) placeUlt(); if (flow.t >= 0.42) flow = null; }
      /* 踩进水潭：传到另一个，沿连线打一下，回溯回血；传完要先走出水潭才能再传 */
      const stand = P.ground && P.hp > 0 ? nearest(pools.filter((p) => Math.abs(p.x - P.x) <= T.radius && Math.abs(p.y - P.y) <= 16), P) : null;
      if (P.ground && !stand) gate = 0;
      if (stand && !gate && !S.over && !["hurt", "skill", "aim", "dodge"].includes(P.st)) {
        if (warpCd > 0) gate = 1;
        else { const exit = nearest(pools.filter((p) => p !== stand), P); if (exit) { moveTo(exit); warpCd = T.warpCd; rewind(); strike(stand, exit); } }
      }
      shots = shots.filter((s) => {
        const prev = shotPt(s, s.t); s.t += dt; const cur = shotPt(s, s.t);
        if (!s.heavy) {
          if (A.props && A.props(Math.min(prev.x, cur.x) - 8, Math.max(prev.x, cur.x) + 8, Math.min(prev.y, cur.y) - 8, Math.max(prev.y, cur.y) + 8, s.seen || (s.seen = new Set()))) { A.burst(cur.x, cur.y, "#7fe5cf", 6, 110); return false; } /* 水弹打到水晶、箱子、隐藏门 */
          const f = alive(S).find((g) => { const b = box(g); return Math.max(prev.x, cur.x) >= b.x0 - 8 && Math.min(prev.x, cur.x) <= b.x1 + 8 && Math.max(prev.y, cur.y) >= b.y0 - 7 && Math.min(prev.y, cur.y) <= b.y1 + 7; });
          if (f) { hit(f, s.dmg, { dir: s.dir, cc: false, en: en.hit }); A.burst(cur.x, cur.y, "#7fe5cf", 8, 140); return false; }
          if (s.t >= s.dur) { A.burst(cur.x, cur.y, "#7fe5cf", 5, 90); return false; }
          return true;
        }
        if (s.t < s.dur) return true;
        pools.push({ x: s.x, y: s.y, life: T.life }); if (pools.length > 2) pools.shift();
        S.parts.push({ ring: true, x: s.x, y: s.y, vx: 0, vy: 0, g: 0, life: 0.35, col: "#98f7e7" }); A.burst(s.x, s.y - 13, char.colors.glow, 22, 230);
        for (const f of alive(S)) if (Math.abs(f.x - s.x) <= 86 + f.w / 2 && Math.abs(f.y - s.y) <= 96) hit(f, s.dmg, { dir: s.dir, cc: false, heavy: true, en: en.heavy });
        if (A.props) A.props(s.x - 86, s.x + 86, s.y - 96, s.y + 20, null); /* 大水弹落地炸开：附近的道具也算打到 */
        return false;
      });
    },
    hurt(dmg) { const P = A.P(); hurtLog.push({ at: P.anim, dmg }); return dmg; },
    fatal() {
      const P = A.P();
      if (revived) return false;
      const pool = nearest(pools, P); if (!pool) return false;
      revived = true; moveTo(pool); P.hp = Math.max(1, Math.round(P.max * T.reviveHp)); P.inv = 1.2;
      A.S().slow = 0.4; A.text(P.x, P.y - 130, char.passive.name, char.colors.glow, true);
      return true;
    },
    rig() { return { tideShift: shift }; },
    drawUnder(ctx, cam) {
      ctx.save(); ctx.translate(-cam, 0);
      pools.forEach((p, i) => {
        ctx.globalAlpha = Math.min(0.88, p.life) * (cursor && i === 0 && pools.length > 1 ? 0.35 : 1); /* 已经有两个还在瞄准：最早那个变淡，新的落地就换掉它 */ ctx.fillStyle = "#2e9e9d"; ctx.strokeStyle = "#b4f9e6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 1, T.radius, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#defdf6"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(i + 1), p.x, p.y - 5);
      });
      ctx.restore();
    },
    drawOver(ctx, cam) {
      const P = A.P();
      ctx.save(); ctx.translate(-cam, 0);
      for (const s of shots) {
        const { x, y } = shotPt(s, s.t);
        ctx.globalAlpha = 0.85; ctx.fillStyle = "#3cd4c6"; ctx.shadowColor = "#44e5d6"; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.ellipse(x, y, s.heavy ? 18 : 11, s.heavy ? 10 : 6, 0.4 * s.dir, 0, 7); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = "#d6fff4"; ctx.beginPath(); ctx.ellipse(x, y, s.heavy ? 10 : 6, s.heavy ? 5 : 3, 0.4 * s.dir, 0, 7); ctx.fill();
      }
      if (line) {
        ctx.globalAlpha = clamp(line.life / 0.32, 0, 1); ctx.beginPath(); ctx.moveTo(line.from.x, line.from.y - 19); ctx.lineTo(line.to.x, line.to.y - 19);
        ctx.strokeStyle = "#5de9ed"; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = "#e4fffe"; ctx.lineWidth = 3; ctx.stroke();
      }
      if (flow) {
        ctx.save(); ctx.globalAlpha = clamp(1 - flow.t / 0.42, 0, 1); const front = Math.min(T.ultRange, 55 + 900 * flow.t);
        ctx.translate(flow.x, flow.y - 5); ctx.scale(flow.dir, 1);
        ctx.fillStyle = "#67e7d5"; ctx.beginPath(); ctx.moveTo(Math.max(0, front - 126), 0); ctx.bezierCurveTo(front - 69, 0, front - 50, -70, front, -30); ctx.lineTo(front, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#d6fff6"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(front * 0.5, -17, front, 0); ctx.stroke();
        ctx.restore();
      }
      if (cursor) { /* 选水潭落点：从最早的水潭（没有就从自己）连一条虚线到落点 */
        const x = clamp(cursor.x, P.x - T.poolRange, P.x + T.poolRange), y = surfaceAt(A, x, cursor.y), from = pools[0] || { x: P.x, y: P.y };
        ctx.globalAlpha = 0.9; ctx.setLineDash([8, 7]); ctx.strokeStyle = "#b4f9e6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(from.x, from.y - 19); ctx.lineTo(x, y - 19); ctx.stroke();
        ctx.setLineDash([6, 5]); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(x, y - 1, T.radius, 10, 0, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); /* 落点用虚线圈：以前是实线，和真的水潭太像，看着像第三个（2026-12-25） */
      }
      ctx.restore();
    },
    hud(ctx, x, y) {
      const n = Math.floor(A.P().en / 100);
      ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#7fe5cf";
      ctx.fillText(`水潭 ${pools.length}/2${castCd > 0 ? " · 冷却 " + castCd.toFixed(1) : ""} · 开渠 ×${n}${revived ? "" : " · 归潮 ✓"}`, x, y + 6);
    }
  };
  return K;
  function placeUlt() {
    const S = A.S(); flow.pooled = true;
    const x = clamp(flow.x + flow.dir * T.ultRange, 30, A.WORLD() - 30), y = surfaceAt(A, x, flow.y);
    const pool = { x, y, life: T.life }; pools.push(pool); if (pools.length > 2) pools.shift();
    ultPool = { pool, until: A.P().anim + T.ultDash };
    S.parts.push({ ring: true, x, y, vx: 0, vy: 0, g: 0, life: 0.35, col: "#98f7e7" }); A.burst(x, y - 13, char.colors.glow, 18, 200);
  }
}

/* ---------------- 藤希：风势；第三下穿到背后；重击 追云；大招 乘风 ---------------- */
function windKit(char, A) {
  const W = char.wind, hit = hitter(A);
  let wind = 0, hold = 0, cd = 0, ride = 0, trail = [], trailT = 0, ch = null, lastX = 0;
  return {
    dmg: () => 1 + W.dmg * wind / 100,
    spd: () => 1 + W.spd * wind / 100,
    start(name, M) { A.P().passed = false; return M; },
    melee(f) {
      const P = A.P(); hold = W.hold;
      if (P.move === "l3" && wind >= W.pass && !P.passed && f.type !== "boss" && f.kind !== "weiyuan") { /* 风势过半：第三下穿到对面背后 */
        P.passed = true; const to = clamp(f.x + P.face * (f.w / 2 + 34), 30, A.WORLD() - 30);
        A.burst(P.x, P.y - 40, char.colors.glow, 10, 180); P.x = to; P.face = -P.face; A.burst(P.x, P.y - 40, char.colors.glow, 12, 200);
      }
    },
    dealt(f, dmg) { if (dmg > 0) hold = W.hold; },
    heavy(down) {
      const P = A.P(), S = A.S();
      if (!down || S.over || P.st === "chase") return true;
      if (!(freeSt(P) || (P.st === "attack" && P.M && P.t >= P.M.a1)) || !P.ground) return true;
      if (cd > 0) { A.text(P.x, P.y - 120, `追云 ${cd.toFixed(1)}`, "#d8f0c8"); return true; }
      const k = (ride > 0 ? 100 : wind) / 100, dist = W.chaseMin + (W.chaseMax - W.chaseMin) * k;
      let dx = (A.input.right ? 1 : 0) - (A.input.left ? 1 : 0);
      if (!dx) { const T = A.nearFoe(600); dx = T && Math.abs(T.x - P.x) > 4 ? Math.sign(T.x - P.x) : P.face; }
      P.face = dx; cd = ride > 0 ? W.rideCd : W.chaseCd; if (!(ride > 0)) wind = 0;
      ch = { v: dx * W.chaseSpd, T: dist / W.chaseSpd, hit: new Set(), carry: null };
      P.act = (P.act || 0) + 1; P.st = "chase"; P.t = 0; P.move = null; P.queued = false; P.lungeT = 0; P.dashPose = dashPose(dx, 0, P.face); lastX = P.x;
      A.burst(P.x, P.y - 20, char.colors.glow, 10 + Math.round(12 * k), 240); S.shake = Math.max(S.shake, 2 + 3 * k); sfx.dodge(char.id);
      return true;
    },
    busy: () => A.P().st === "chase",
    state(dt) {
      const P = A.P(), S = A.S();
      if (P.st !== "chase" || !ch) return false;
      if (P.t < ch.T) {
        const dir = Math.sign(ch.v) || P.face; P.vx = ch.v;
        const stuck = ch.carry && P.t > 0.05 && Math.abs(P.x - lastX) < 1;
        if (ch.carry && (stuck || (dir > 0 && P.x > A.WORLD() - 62) || (dir < 0 && P.x < 62))) { /* 顶着怪撞到场边 / 墙：再打一下并眩晕 */
          const f = ch.carry; hit(f, Math.round(char.stats.atk * W.wallDmg * 2), { dir, heavy: true, cc: false, en: 0 }); stunFoe(f, W.wallStun);
          S.shake = Math.max(S.shake, 10); A.burst(f.x + dir * 14, f.y - 45, "#d8f0c8", 18, 260); A.text(f.x, f.y - f.h - 30, "撞墙", "#d8f0c8", true);
          ch.carry = null; P.t = ch.T; P.vx = 0;
        }
        if (!ch.carry && P.t < ch.T) for (const f of alive(S)) {
          if (ch.hit.has(f)) continue;
          const front = (f.x - P.x) * dir;
          if (front > -18 && front < 40 + f.w / 2 && f.y > P.y - 100 && f.y - f.h < P.y + 10) {
            ch.hit.add(f); hold = W.hold;
            hit(f, W.chaseDamage, { dir, heavy: true, up: 40, cc: false, en: char.energy.heavy });
            if (f.st !== "dead" && f.type !== "boss" && f.kind !== "weiyuan" && f.type !== "feast") ch.carry = f;
            A.slash(P.x, P.y - 50, P.face, char.colors.glow); S.shake = Math.max(S.shake, 6);
            break;
          }
        }
        if (ch.carry) { const f = ch.carry; if (f.st === "dead") ch.carry = null; else { f.x = clamp(P.x + dir * (f.w / 2 + 22), 20, A.WORLD() - 20); f.vx = 0; stunFoe(f, 0.3); } }
        P.ghostT = (P.ghostT || 0) - dt;
        if (P.ghostT <= 0) { P.ghostT = 0.035; S.parts.push({ ghost: true, x: P.x, y: P.y, vx: 0, vy: 0, g: 0, face: P.face, pose: P.dashPose, life: 0.2, col: char.colors.glow }); }
      } else {
        P.vx *= Math.pow(0.002, dt);
        if (ch.carry) ch.carry = null;
        if (P.t > ch.T + 0.2) { P.st = P.ground ? "idle" : "jump"; ch = null; }
      }
      lastX = P.x;
      return true;
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || ["hurt", "skill", "aim", "chase"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; ride = W.ride; wind = 100; S.flash = 0.15; sfx.skill(char.id);
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true); A.burst(P.x, P.y - 40, char.colors.glow, 24, 240, 0);
      return true;
    },
    tick(dt, moving) {
      const P = A.P(), S = A.S();
      cd = Math.max(0, cd - dt); hold = Math.max(0, hold - dt);
      const go = P.st === "dodge" || (moving && ["idle", "run", "jump", "attack"].includes(P.st));
      if (ride > 0) {
        ride = Math.max(0, ride - dt); wind = 100; trailT -= dt;
        if (P.ground && (go || P.st === "chase") && trailT <= 0) { trailT = 0.05; trail.push({ x: P.x, y: P.y, life: W.trailLife }); }
        if (ride <= 0) A.text(P.x, P.y - 120, "乘风结束", "#d8f0c8");
      } else if (go) wind = Math.min(100, wind + W.gain * dt);
      else if (P.st === "hurt") wind = Math.max(0, wind - W.hurtDecay * dt);
      else if (P.st !== "chase" && !(hold > 0)) wind = Math.max(0, wind - W.decay * dt);
      for (const t of trail) t.life -= dt;
      trail = trail.filter((t) => t.life > 0);
      if (trail.length) for (const f of alive(S)) if (!f.fly && trail.some((t) => Math.abs(t.x - f.x) < 26 && Math.abs(t.y - f.y) < 30)) f.slowT = 0.12; /* 风痕：怪踩上去慢 30% */
    },
    hurt(dmg) { wind = Math.max(0, wind - W.hitLoss); return dmg; },
    rigSt(st) { return st === "chase" ? (ch && A.P().t < ch.T ? "dodge" : "idle") : st; },
    cloud() { const P = A.P(); return { on: P.hp > 0 && (wind >= (P.rig && P.rig.ride ? KEEP : 99.5) || ride > 0) && !["hurt", "dodge", "chase", "dead"].includes(P.st), top: char.stats.speed * (1 + W.spd * wind / 100), big: ride > 0 }; }, /* 风势满：脚下踩着云（cloud.js），和竞技场同一份；挨打、闪避、追云时不画 */
    drawUnder(ctx, cam) {
      if (!trail.length) return;
      ctx.save(); ctx.translate(-cam, 0);
      for (const t of trail) { ctx.globalAlpha = 0.35 * t.life / W.trailLife; ctx.fillStyle = "#bff0a8"; ctx.beginPath(); ctx.ellipse(t.x, t.y - 2, 16, 4, 0, 0, 7); ctx.fill(); }
      ctx.restore();
    },
    hud(ctx, x, y) { bar(ctx, x, y, 110, wind / 100, "#bff0a8", `风势 ${Math.round(wind)}${ride > 0 ? " · 乘风 " + ride.toFixed(1) : ""}${cd > 0 ? " · 追云 " + cd.toFixed(1) : ""}`); }
  };
}

/* ---------------- 尘洛：被动 看透 / 怕死；重击 拆解；大招 复刻（怪没有大招：按怪的种类复刻成对应的六子大招，威力 70%） ---------------- */
function analyzeKit(char, A) {
  const N = char.analyze, hit = hitter(A);
  let sight = 0, grabCd = 0, steal = 0, copy = null, copyT = 0, constT = 0, fastT = 0, tip = 0;
  const fear = () => { const P = A.P(); return P.hp > 0 && P.hp < P.max * N.fear; };
  const KINDS = {
    seal: { name: "破魔", from: ["wisp", "tidecaller", "crow", "boss"] },
    stone: { name: "恒定", from: ["brute", "sentinel", "feast"] },
    wind: { name: "乘风", from: ["runner", "spider"] },
    oath: { name: "静默之誓", from: [] }
  };
  const kindOf = (f) => (f.kind === "weiyuan" ? "seal" : Object.keys(KINDS).find((k) => KINDS[k].from.includes(f.type)) || "oath");
  return {
    dmg: () => (steal > 0 ? 1 + N.steal : 1) * (fear() ? N.fearDmg : 1) * (fastT > 0 ? 1.2 : 1),
    spd: () => (fear() ? N.fearSpd : 1) * (fastT > 0 ? 1.35 : 1),
    heavy(down) {
      const P = A.P();
      if (!down) return true;
      if (grabCd > 0) { if (tip <= 0) { tip = 0.6; A.text(P.x, P.y - 118, `拆解 ${grabCd.toFixed(1)}`, "#e8dcb0"); } return true; }
      return false;
    },
    mv(name) { if (name === "heavy") return { t: 0.86, a0: 0.16, a1: 0.3, rx: 86, ry: 80, dmg: 1.2, kb: 90, up: 90, step: 0, cc: true, grab: true }; return null; },
    start(name, M) { if (name === "heavy") { const P = A.P(); grabCd = N.grabCd; P.lungeT = 0.2; P.lungeV = P.face * 260; P.lg = null; } return M; },
    melee(f, M) {
      if (!M.grab) return;
      const P = A.P(); steal = N.stealT;
      if (!(f.weakT > 0)) f.dmg0 = f.dmg;
      f.weakT = N.stealT; f.dmg = Math.max(1, Math.round(f.dmg0 * (1 - N.steal)));
      A.text(P.x, P.y - 125, "拆解 · 偷走三成", char.colors.glow, true);
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || ["hurt", "skill", "aim", "dodge"].includes(P.st)) return true;
      if (!copy) {
        if (P.en < 100) return true;
        const T = A.nearFoe(1400, true);
        if (!T) { A.text(P.x, P.y - 125, "附近没有能看透的", "#bfb59a"); return true; }
        copy = kindOf(T); copyT = N.copyT; P.ultAt = P.anim;
        A.text(P.x, P.y - 130, "复刻 · " + KINDS[copy].name, char.colors.glow, true); A.burst(T.x, T.y - T.h / 2, char.colors.glow, 14, 160, 0);
        return true;
      }
      const k = copy, p = N.copyPow; copy = null; copyT = 0; P.en = Math.max(0, P.en - 100); P.ultAt = P.anim;
      S.flash = 0.18; S.shake = Math.max(S.shake, 7); sfx.skill(char.id);
      A.text(P.x, P.y - 130, "复刻 · " + KINDS[k].name, char.colors.glow, true);
      S.parts.push({ ring: true, x: P.x, y: P.y - 40, vx: 0, vy: 0, g: 0, life: 0.35, col: char.colors.glow });
      if (k === "seal") {
        S.shots = [];
        for (const f of alive(S)) {
          f.sealT = Math.max(f.sealT || 0, 6 * p);
          if (Math.abs(f.x - P.x) < 260 && Math.abs(f.y - P.y) < 200) { hit(f, A.ATK() * p * 2, { kb: 200, up: 160, dir: Math.sign(f.x - P.x) || P.face }); stunFoe(f, 0.8 * p); }
        }
      } else if (k === "stone") { constT = 2 * p; }
      else if (k === "wind") { fastT = 5 * p; }
      else for (const f of alive(S)) if (Math.abs(f.x - P.x) < 200 && Math.abs(f.y - P.y) < 150) hit(f, A.ATK() * 2.5 * p * 2, { kb: 360, up: 260, dir: Math.sign(f.x - P.x) || P.face, heavy: true });
      return true;
    },
    tick(dt) {
      const P = A.P(), S = A.S();
      sight = Math.max(0, sight - dt); grabCd = Math.max(0, grabCd - dt); steal = Math.max(0, steal - dt); fastT = Math.max(0, fastT - dt); tip -= dt;
      if (copy && (copyT -= dt) <= 0) { copy = null; A.text(P.x, P.y - 120, "复刻作废", "#bfb59a"); }
      if (constT > 0) { constT -= dt; if (constT <= 0) { const sh = Math.round(P.max * 0.035); A.addLayer(P, sh, 5); A.text(P.x, P.y - 125, "护盾 +" + sh, "#e9f2ff"); } }
      for (const f of S.foes) if (f.weakT > 0 && (f.weakT -= dt) <= 0 && f.dmg0) { f.dmg = f.dmg0; f.dmg0 = 0; }
      if (fear() && P.st === "dodge" && P.t <= dt * 1.5) P.dodgeCd = Math.min(P.dodgeCd, N.fearDodge);
    },
    hurt(dmg) {
      const P = A.P(), S = A.S();
      if (constT > 0) return null;
      if (sight <= 0) { /* 看透：白躲一下 */
        sight = N.sightCd; P.inv = Math.max(P.inv, 0.3); A.gainEn(30); S.slow = 0.5; sfx.perfect();
        A.text(P.x, P.y - 110, "看透 · 完美闪避", "#f2dc8a", true); A.burst(P.x, P.y - 40, "#f2dc8a", 14, 180, 0);
        return null;
      }
      return dmg;
    },
    drawOver(ctx, cam) {
      const P = A.P(), x = P.x - cam;
      if (constT > 0) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = "#d8c79a"; ctx.beginPath(); ctx.ellipse(x, P.y - 46, 34, 56, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if (copy) { ctx.fillStyle = char.colors.glow; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(`复刻 · ${KINDS[copy].name} ${copyT.toFixed(1)}`, x, P.y - 112); }
    },
    hud(ctx, x, y) {
      ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#f2dc8a";
      ctx.fillText(`看透 ${sight > 0 ? sight.toFixed(1) : "✓"}${grabCd > 0 ? " · 拆解 " + grabCd.toFixed(1) : ""}${steal > 0 ? " · 偷力 " + steal.toFixed(1) : ""}${fear() ? " · 怕死" : ""}`, x, y + 6);
    }
  };
}

/* ---------------- 凯里：普攻攒人心叫手下；重击 号令；大招 称王；弱点 倒戈 ---------------- */
function kingKit(char, A) {
  const K = { ...KING_DEF, ...char.king }, hit = hitter(A);
  let heart = 0, minions = [], cmdCd = 0, kingT = 0, turnArmed = true, lastAct = -1, nid = 0;
  const world = { ground: 0 };
  const loyal = () => minions.filter((m) => !m.ko && !m.traitor);
  class Minion {
    constructor(x, y) { this.id = nid++; this.x = x; this.y = y; this.z = 0; this.belt = null; this.world = world; this.face = A.P().face; this.st = "idle"; this.t = 0; this.hits = 0; this.traitor = false; this.dieT = 0; this.spawn = 0.35; this.atkCd = rand(0.2, 0.6); this.swing = -1; this.swung = false; this.flashT = 0; this.inv = 0; this.bob = rand(0, 6.28); this.temp = 0; }
    get ko() { return this.st === "ko"; }
    safe() { return !this.traitor && kingT > 0; }
    hurt(dir) {
      if (this.ko || this.spawn > 0.2 || this.inv > 0) return;
      this.flashT = 0.12; this.x += clamp((dir || 0) * 14, -14, 14);
      if (this.safe()) { A.burst(this.x, this.y - 30, "#ffe08a", 5, 140); return; }
      this.hits++; this.inv = K.hitInv; A.burst(this.x, this.y - 30, this.traitor ? "#ff7a7a" : "#cfe9ff", 7, 170);
      if (this.hits >= K.hits) { this.st = "ko"; this.t = 0; this.swing = -1; A.burst(this.x, this.y - 30, "#d8f0ff", 14, 200); }
    }
  }
  function summon(n) {
    const P = A.P();
    for (let i = 0; i < n && loyal().length < K.max; i++) {
      const m = new Minion(clamp(P.x - P.face * (40 + 26 * loyal().length), 20, A.WORLD() - 20), P.y); minions.push(m);
      A.burst(m.x, m.y - 30, char.colors.glow, 12, 180);
    }
  }
  return {
    melee() {
      const P = A.P();
      if (P.act === lastAct || !/^(l[1-3]|air|dash)$/.test(P.move || "")) return;
      lastAct = P.act; heart += K.heart;
      if (heart >= 100) { heart -= 100; if (loyal().length < K.max) { summon(1); A.text(P.x, P.y - 120, "聚人", char.colors.glow); } }
    },
    heavy(down) {
      const P = A.P(), S = A.S();
      if (!down || S.over) return true;
      if (cmdCd > 0) { A.text(P.x, P.y - 118, `号令 ${cmdCd.toFixed(1)}`, "#d8f0e0"); return true; }
      const L = loyal(); if (!L.length) { A.text(P.x, P.y - 118, "还没有手下", "#d8f0e0"); return true; }
      cmdCd = K.cmdCd; A.text(P.x, P.y - 125, "号令", char.colors.glow, true);
      L.forEach((m, i) => {
        A.burst(m.x, m.y - 30, char.colors.glow, 8, 140);
        m.x = clamp(P.x + (i % 2 === 0 ? 1 : -1) * P.face * (40 + 22 * Math.floor(i / 2)), 20, A.WORLD() - 20); m.y = P.y; m.face = i % 2 === 0 ? P.face : -P.face;
        m.atkCd = 0; m.swing = 0; m.swung = false; A.burst(m.x, m.y - 30, char.colors.glow, 10, 160);
      });
      return true;
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || ["hurt", "skill", "aim"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; kingT = K.ultT; summon(K.max); S.flash = 0.18; S.shake = 6; sfx.skill(char.id);
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true); A.burst(P.x, P.y - 40, "#ffe08a", 24, 240, 0);
      return true;
    },
    tick(dt) {
      const P = A.P(), S = A.S(); world.ground = A.GROUND();
      cmdCd = Math.max(0, cmdCd - dt); kingT = Math.max(0, kingT - dt);
      if (P.hp <= 0 || S.over) { for (const m of minions) if (!m.ko) { m.st = "ko"; m.t = 0; } }
      if (turnArmed && P.hp > 0 && P.hp < P.max * K.turnAt) { /* 倒戈：第一次掉到 25% 血以下，离得最远的手下反过来打他 */
        const L = loyal(); turnArmed = false;
        if (L.length) { const m = L.reduce((a, b) => (Math.abs(b.x - P.x) > Math.abs(a.x - P.x) ? b : a)); m.traitor = true; m.hits = 0; m.swing = -1; m.atkCd = 0.6; A.text(m.x, m.y - 80, "倒戈", "#ff6b6b", true); A.burst(m.x, m.y - 30, "#ff6b6b", 16, 220); }
      }
      const mul = kingT > 0 ? K.ultMul : 1, foes = alive(S);
      for (const m of minions) {
        m.t += dt; m.flashT -= dt; m.spawn -= dt; m.inv -= dt;
        if (m.ko) { m.dieT += dt; continue; }
        m.atkCd -= dt;
        /* 怪打手下：怪出手的那一下碰到手下就算一下；怪的弹打到手下也算 */
        if (!m.traitor) {
          for (const f of foes) {
            if (f.st !== "atk") { f._mh = null; continue; }
            if (!f._mh) f._mh = new Set();
            if (f._mh.has(m)) continue;
            if (Math.abs(f.x - m.x) < (f.w / 2 + 30) && (f.x - m.x) * f.face <= 10 && Math.abs(f.y - m.y) < 90) { f._mh.add(m); m.hurt(f.face); }
          }
          S.shots = S.shots.filter((s) => { if (m.ko || Math.abs(s.x - m.x) > 16 || s.y < m.y - 60 || s.y > m.y + 4) return true; m.hurt(Math.sign(s.vx)); A.burst(s.x, s.y, "#b59cff", 6, 120, 0); return false; });
          if (m.ko) continue;
        }
        let T = null, bd = 1e9;
        if (m.traitor) T = P; else for (const f of foes) { const d = Math.abs(f.x - m.x); if (d < bd && d < 700) { bd = d; T = f; } }
        const far = !m.traitor && Math.abs(P.x - m.x) > K.leash;
        let gx = m.x;
        if (T && !far) {
          const dx = T.x - m.x; m.face = Math.sign(dx) || m.face;
          const reach = K.reach + (T.w || 26) / 2, ty = T === P ? P.y : T.y;
          if (m.swing >= 0) {
            m.swing += dt;
            if (m.swing >= K.wind && !m.swung) {
              m.swung = true;
              if (Math.abs(T.x - m.x) < reach + 14 && Math.abs(ty - m.y) < 100) {
                const dmg = Math.round(A.ATK() * K.dmg * (m.traitor ? 1 : mul));
                if (m.traitor) A.hurt(dmg, m.x); else hit(T, dmg, { kb: 40, dir: m.face, cc: false, noRec: true, en: K.en });
              }
            }
            if (m.swing >= K.wind + 0.18) { m.swing = -1; m.atkCd = K.atkCd * rand(0.9, 1.15); }
          } else if (Math.abs(dx) < reach && Math.abs(ty - m.y) < 120) { if (m.atkCd <= 0) { m.swing = 0; m.swung = false; } }
          else gx = T.x - Math.sign(dx || 1) * reach * 0.6;
        } else { const idx = loyal().indexOf(m); gx = P.x - P.face * (46 + idx * 30); }
        if (m.swing < 0) { const dx = gx - m.x; const v = Math.abs(dx) < 4 ? 0 : Math.sign(dx) * Math.min(K.spd, Math.abs(dx) / dt); m.x = clamp(m.x + v * dt, 20, A.WORLD() - 20); if (Math.abs(dx) > 4) m.face = Math.sign(dx); }
        /* 手下是飘着的：高度跟着要打的怪（最多离地 150） */
        const g = surfaceAt(A, m.x, m.y), want = T && !far ? Math.min(g, T === P ? P.y : T.fly ? T.y + 20 : T.y) : Math.min(g, P.y);
        m.y += (Math.max(want, g - 150) - m.y) * Math.min(1, dt * 6); if (m.y > g) m.y = g;
      }
      minions = minions.filter((m) => !m.ko || m.dieT < 0.5);
    },
    drawUnder(ctx, cam) {
      if (!minions.length) return;
      const P = A.P(); ctx.save(); ctx.translate(-cam, 0);
      drawMinions(ctx, { minions, kingT, anim: P.anim, C: char.colors, char });
      ctx.restore();
    },
    hud(ctx, x, y) { bar(ctx, x, y, 110, heart / 100, "#bfe8c8", `人心 · 手下 ${loyal().length}/${K.max}${cmdCd > 0 ? " · 号令 " + cmdCd.toFixed(1) : ""}${kingT > 0 ? " · 称王 " + kingT.toFixed(1) : ""}`); }
  };
}

/* ---------------- 高尔德：普攻 矛矛盾撞；重击 举盾（松手还一矛）；大招 盾墙 + 冲撞；被动 硬化 ---------------- */
function guardKit(char, A) {
  const G = char.guard, def = { blockMove: 0.35, blockEn: 4, wallMove: 0.8, ramV: 820 };
  let cd = 0, stored = 0, hard = 0, hardT = 0, wallT = 0, wallDir = 1, tip = 0;
  const me = () => ({ MM: char.moveMul || {}, decisiveT: 0, char, atkV: A.ATK(), stored, ramPow: 1 });
  const release = () => {
    const P = A.P(); if (P.st !== "block") return;
    cd = G.heavyCd; P.st = "idle"; A.startMove("counter");
    if (stored > 0) A.text(P.x, P.y - 125, "还你 +" + Math.round(Math.min(G.storeMax, stored)), "#ffe3a0");
  };
  return {
    spd: () => (wallT > 0 ? def.wallMove : 1),
    mv(name) { const m = guardMv(me(), name); return m ? { ...m, cc: m.cc !== false } : null; },
    start(name, M) { if (name === "counter") stored = 0; return M; },
    heavy(down) {
      const P = A.P(), S = A.S();
      if (!down || S.over || P.st === "block") return true;
      if (cd > 0) { if (tip <= 0) { tip = 0.6; A.text(P.x, P.y - 118, `举盾 ${cd.toFixed(1)}`, "#d8dce6"); } return true; }
      if (!(freeSt(P) || (P.st === "attack" && P.move !== "counter" && P.move !== "ram")) || !P.ground) return true;
      P.act = (P.act || 0) + 1; P.st = "block"; P.t = 0; P.move = null; P.M = null; P.vx = 0; P.queued = false; stored = 0;
      return true;
    },
    heavyUp: release,
    busy: () => A.P().st === "block",
    state(dt, moving, spd) {
      const P = A.P();
      if (P.st !== "block") return false;
      P.vx = moving * spd * def.blockMove;
      if (!A.input.heavyHeld) release();
      return true;
    },
    skill() {
      const P = A.P(), S = A.S();
      if (S.over || P.en < 100 || wallT > 0 || ["hurt", "skill", "aim"].includes(P.st)) return true;
      P.en -= 100; P.ultAt = P.anim; wallT = G.wallT; wallDir = P.face; S.flash = 0.15; S.shake = 6; sfx.skill(char.id);
      A.text(P.x, P.y - 130, char.skill.name, char.colors.glow, true);
      return true;
    },
    tick(dt) {
      const P = A.P();
      cd = Math.max(0, cd - dt); tip -= dt;
      if (hardT > 0 && (hardT -= dt) <= 0) hard = 0;
      if (wallT > 0 && (wallT -= dt) <= 0) { /* 盾墙结束：往盾墙那边冲撞一下 */
        wallT = 0;
        if (!A.S().over && P.hp > 0) { if (P.st === "block") { P.st = "idle"; cd = G.heavyCd; } P.face = wallDir; A.startMove("ram"); P.lungeT = 0.36; P.lungeV = wallDir * def.ramV; A.text(P.x, P.y - 125, "冲撞", char.colors.glow, true); }
      }
    },
    hurt(dmg, fromX) {
      const P = A.P(), side = Math.abs(fromX - P.x) > 8 ? Math.sign(fromX - P.x) : P.face;
      if (wallT > 0 && side === wallDir) { if (tip <= 0) { tip = 0.3; A.text(P.x + wallDir * 34, P.y - 120, "挡住", "#ffe3a0"); } A.burst(P.x + wallDir * 34, P.y - 50, "#ffe3a0", 8, 160, 0); return null; }
      if (P.st === "block" && side === P.face) {
        const cut = dmg * G.blockCut; stored = Math.min(G.storeMax, stored + cut); A.gainEn(def.blockEn);
        A.burst(P.x + P.face * 26, P.y - 50, "#ffe3a0", 8, 150, 0); dmg -= cut;
        if (dmg < 1) { P.inv = Math.max(P.inv, 0.15); return null; }
      }
      dmg = dmg * (1 - G.hardPer * hard); hard = Math.min(G.hardMax, hard + 1); hardT = G.hardT;
      return Math.max(1, Math.round(dmg));
    },
    armored: () => A.P().st === "block",
    rigSt: (st) => (st === "block" ? "idle" : st),
    rig() { const P = A.P(); return { guardUp: P.st === "block" || (wallT > 0 && wallDir === P.face), guardBlock: P.st === "block" }; },
    drawOver(ctx, cam) {
      const P = A.P();
      if (wallT > 0) { ctx.save(); ctx.translate(-cam, 0); drawWall(ctx, { wallT, ko: false, wallDir, face: P.face, x: P.x, y: P.y, anim: P.anim }); ctx.restore(); }
      if (P.st === "block" && stored > 0) { ctx.fillStyle = "#ffe3a0"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(`存 ${Math.round(stored)}`, P.x - cam, P.y - 112); }
    },
    hud(ctx, x, y) {
      ctx.font = "11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#ffe3a0";
      ctx.fillText(`硬化 ${hard}/${G.hardMax}${cd > 0 ? " · 举盾 " + cd.toFixed(1) : ""}${wallT > 0 ? " · 盾墙 " + wallT.toFixed(1) : ""}`, x, y + 6);
    }
  };
}
