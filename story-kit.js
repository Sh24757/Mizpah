/* 剧情第三幕以后的关卡共用的小工具（2026-12-26）：画人、巡逻的守卫、飘在头上的一句话、四周压暗。
   关卡怎么写看 story-levels.js 开头；背景零件在 story-scenes2.js（关卡里 1 像素 = 那边的 1 个单位）。
   高度别超过 125：手机横着拿、带浏览器栏的时候，人最高只能站到离地 134。 */
import { CAST } from "./story-data.js?v=1798306433";
import { drawFigure } from "./story-scenes.js?v=1798306433";
import { sfx } from "./sfx.js?v=1798306433";
import { clamp, progress } from "./story-levels.js?v=1798306433";
export { CAST, sfx };
export { clamp, hash, pushOut, banner, progress, testable, hudPos, safe } from "./story-levels.js?v=1798306433";
export * from "./story-scenes2.js?v=1798306433";
export { drawFigure, drawPile, bowPose, laughRings, backdrop, dimmed, lapRobe } from "./story-scenes.js?v=1798306433";

/* 画一个剧情人物，原点在脚底，和主角一样大。id = CAST 里的名字 */
export function man(ctx, id, x, y, o = {}) {
  drawFigure(ctx, typeof id === "string" ? CAST[id] : id, x, y, o.k || 1, o.face || 1, o.anim || 0, o.rig, { st: o.st, vx: o.vx, vy: o.vy, air: o.air, t: o.t, pose: o.pose, eyes: o.eyes });
}
/* 头上飘一句话（喜灵喊人、士兵嚷嚷） */
export function say(ctx, x, y, text, a = 1, col = "#fff3c4") {
  if (a <= 0 || !text) return; ctx.save(); ctx.globalAlpha *= clamp(a, 0, 1); ctx.font = "bold 13px system-ui,sans-serif"; ctx.textAlign = "center"; const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = "rgba(12,9,20,0.72)"; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - 16, w, 22, 9); else ctx.rect(x - w / 2, y - 16, w, 22); ctx.fill(); ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore();
}
/* 四周压暗；alert = 快被发现了，泛红 */
export function vignette(ctx, W, H, a = 0.55, alert = 0) {
  const g = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (alert > 0) { ctx.fillStyle = `rgba(255,80,50,${0.18 * alert})`; ctx.fillRect(0, 0, W, H); }
}
/* 被发现的进度条 */
export function alertBar(ctx, env, k, dy = 0) { if (k > 0) progress(ctx, env, k, "#ff6b5a", 1, dy); }

/* 一队巡逻的守卫。list: [{ x, a, b 在 a 和 b 之间来回走（一样 = 站着，每 turn 秒转一次身）, face, sp, h 站在多高的地方, range 灯照多远 }]
   o: { who: CAST 里的 id, range, light: 灯光颜色 "255,190,110" }
   tick(dt, env, hidden) 返回看见主角的那个守卫（没有 = null）；draw(ctx, env, seen, alert) */
export function guardSet(list, o = {}) {
  const S = list().map((s, i) => ({ face: 1, sp: 56, wait: 0, h: 0, turnT: s.turn || 2.6, rig: {}, anim: i * 0.7, ...s })), HALF = 0.42, NEAR = 42, R0 = o.range || 220;
  const eyeY = (s, G) => G - s.h - 64;
  const sees = (s, env) => {
    const P = env.P, ox = s.x + s.face * 16, oy = eyeY(s, env.GROUND), dx = P.x - ox, dy = P.y - 36 - oy, d = Math.hypot(dx, dy);
    if (d < NEAR) return true; if (d > (s.range || R0) || dx * s.face <= 0) return false; return Math.abs(Math.atan2(dy, Math.abs(dx))) < HALF;
  };
  return {
    list: S,
    tick(dt, env, hidden) {
      for (const s of S) {
        s.anim += dt; s.st = "idle";
        if (s.off) continue;
        if (s.a === s.b || s.a == null) { s.turnT -= dt; if (s.turnT <= 0) { s.face *= -1; s.turnT = s.turn || 2.6; } continue; }
        if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) s.face *= -1; continue; }
        s.st = "run"; s.x += s.face * s.sp * dt; if (s.x >= s.b && s.face > 0) { s.x = s.b; s.wait = s.rest || 1.3; } else if (s.x <= s.a && s.face < 0) { s.x = s.a; s.wait = s.rest || 1.3; }
      }
      return hidden ? null : S.find((s) => !s.off && sees(s, env)) || null;
    },
    draw(ctx, env, seen, alert) {
      const { GROUND: G, cam, W } = env, T = env.S.time, rgb = o.light || "255,190,110";
      for (const s of S) {
        const x = s.x - cam; if (x < -340 || x > W + 340) continue; const oy = eyeY(s, G), cx = x + s.face * 16, R = s.range || R0;
        ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(cx, oy, 6, cx, oy, R); g.addColorStop(0, `rgba(${rgb},${seen === s ? 0.36 : 0.22})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx, oy);
        const a0 = s.face > 0 ? -HALF : Math.PI + HALF, a1 = s.face > 0 ? HALF : Math.PI - HALF; ctx.arc(cx, oy, R, Math.min(a0, a1), Math.max(a0, a1)); ctx.closePath(); ctx.fill(); ctx.restore();
        man(ctx, CAST[o.who || "soldier"], x, G - s.h, { face: s.face, st: s.st, vx: s.st === "run" ? 60 : 0, anim: s.anim, rig: s.rig });
        const f = 0.85 + 0.15 * Math.sin(T * 13 + (s.a || 0)); ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = 1.6; ctx.strokeRect(cx - 4.5, oy + 2, 9, 11); ctx.fillStyle = "#ffcf7a"; ctx.fillRect(cx - 3, oy + 4, 6, 7 * f); /* 提灯 */
        if (seen === s) { ctx.font = "bold 22px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = alert > 0.6 ? "#ff6b5a" : "#ffd27a"; ctx.fillText(alert > 0.6 ? "!" : "?", x, G - s.h - 100); }
      }
    }
  };
}
/* 过关前记位置：mem.cp 是重来时站的地方（{ x, h }） */
export function checkpoint(mem, env, x, h = 0) { if (mem.cp && mem.cp.x >= x) return; mem.cp = { x, h }; env.text(env.P.x, env.P.y - 100, "记下位置", "#bcd0ff"); }
export function restore(mem, env, L) { if (!mem.cp) return; env.P.x = mem.cp.x; env.P.y = env.GROUND - (mem.cp.h || 0); env.P.ground = true; env.S.cam = clamp(mem.cp.x - env.W / 2, 0, Math.max(0, L.length - env.W)); }

/* ---------- 一队敌兵：spear 长枪、bow 弓手、shield 盾兵 ----------
   const T = troop(env, { who: CAST 里的 id, dmg, goal(f) 要去打的东西在哪（x；返回 null = 打主角）, hitGoal(f) 打到那东西 })
   T.add(kind, x, { h 站在多高的地方, stay 站着不动, hp })；T.tick(dt) 每帧管箭；T.draw(ctx) 画飞着的箭；T.left() 还剩几个
   出手前都有半秒多的架势：长枪往后收、弓手有一条红线。盾兵正面射不动，等他出手露出空当，或者跳到背后射 */
const KIND = { spear: { hp: 30, sp: 96, reach: 58 }, bow: { hp: 22, sp: 80, reach: 0 }, shield: { hp: 44, sp: 66, reach: 48 } };
export function troop(env, o = {}) {
  const shots = [], list = [], base = CAST[o.who || "soldier"], bare = { ...base, prop: "none" }, DMG = o.dmg || 10;
  const target = (f) => { const g = o.goal ? o.goal(f) : null; return g == null ? env.P.x : g; };
  function strike(f) {
    const K = KIND[f.kd]; f.mode = "rest"; f.hitA = 0.22; f.cd = 0.7 + Math.random() * 0.7;
    if (f.kd === "bow") { f.mt = 0.45; const g = o.goal ? o.goal(f) : null, tx = g == null ? env.P.x : g, ty = g == null ? env.P.y - 38 : env.GROUND - 34, y = f.y - 46, d = Math.abs(tx - f.x) || 1, v = 420; shots.push({ x: f.x + f.face * 22, y, vx: f.face * v, vy: clamp((ty - y) / d, -0.5, 0.5) * v, t: 2.4, goal: g != null, from: f.x }); sfx.shoot("ximeng", "arrow"); return; }
    f.mt = f.kd === "shield" ? 1.1 : 0.55; sfx.swing(false, "gaoerde"); const P = env.P, g = o.goal ? o.goal(f) : null;
    if (g != null && Math.abs(g - f.x) < K.reach + 26 && o.hitGoal) { o.hitGoal(f); f.cd += 0.9; }
    const d = (P.x - f.x) * f.face; if (d > -16 && d < K.reach + 12 && Math.abs(P.y - f.y) < 62) env.hurt(DMG, f.x);
  }
  function act(f, dt) {
    f.cd -= dt; f.anim += dt; if (f.hitA > 0) f.hitA -= dt; const K = KIND[f.kd], dx = target(f) - f.x, ad = Math.abs(dx), dir = Math.sign(dx) || 1;
    if (f.mode === "wind") { f.vx = 0; f.mt -= dt; if (f.kd === "bow") f.face = dir; if (f.mt <= 0) strike(f); return; }
    if (f.mode === "rest") { f.vx = 0; f.mt -= dt; if (f.mt <= 0) f.mode = null; return; }
    f.face = dir; const seen = Math.abs(f.x - env.cam - env.W / 2) < env.W / 2 - 20;
    if (f.kd === "bow") {
      if (!f.stay && (ad > Math.min(340, env.W * 0.42) || !seen)) f.vx = dir * K.sp; else if (!f.stay && ad < 130) f.vx = -dir * K.sp * 0.8; else { f.vx = 0; if (f.cd <= 0 && (seen || ad < 420)) { f.mode = "wind"; f.mt = f.wt = 0.95; } } return;
    }
    if (ad > K.reach - 12) f.vx = dir * K.sp * (f.fast || 1); else { f.vx = 0; if (f.cd <= 0) { f.mode = "wind"; f.mt = f.wt = f.kd === "shield" ? 0.6 : 0.5; } }
  }
  function paint(ctx, x, y, f) {
    const dead = f.st === "dead", hurt = f.st === "hurt", wind = f.mode === "wind" && !dead && !hurt, bow = f.kd === "bow", run = Math.abs(f.vx) > 20 && !hurt && !dead; let pose = null;
    if (dead) pose = "lie"; else if (hurt) pose = { lean: -0.3, head: -0.2, fa1: 0.4, fa2: 0.9, ba1: 0.9, ba2: 1.2 }; else if (bow) pose = run ? null : wind ? "aim" : "bow"; else if (wind) pose = { fa1: 2.3, fa2: 1.1, lean: -0.14, head: 0.1 }; else if (f.hitA > 0) pose = { fa1: 0.1, fa2: -0.05, lean: 0.26, fl1: 0.85, fl2: 1.5, bl1: 2.1, bl2: 2.35 };
    if (wind && bow) { const g = o.goal ? o.goal(f) : null, tx = (g == null ? env.P.x : g) - env.cam, ty = g == null ? env.P.y - 38 : env.GROUND - 34, k = 1 - f.mt / f.wt; ctx.save(); ctx.strokeStyle = `rgba(255,90,70,${0.18 + 0.5 * k})`; ctx.lineWidth = 1 + k; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.moveTo(x + f.face * 20, y - 46); ctx.lineTo(tx, ty); ctx.stroke(); ctx.restore(); }
    man(ctx, bow ? bare : base, x + (f.hitT > 0 ? (Math.random() - 0.5) * 4 : 0), y, { face: f.face, st: run ? "run" : "idle", vx: f.vx, anim: f.anim, rig: f.rig, pose });
    if (f.kd === "shield" && !dead) { const up = !wind && !(f.mode === "rest"), sx = x + f.face * (up ? 17 : 4), sy = y - (up ? 40 : 34); ctx.save(); ctx.translate(sx, sy); ctx.rotate(f.face * (up ? 0 : -0.5)); ctx.scale(f.face, 1); ctx.fillStyle = "#6d7484"; ctx.beginPath(); ctx.moveTo(-6, -27); ctx.quadraticCurveTo(9, -29, 8, 0); ctx.quadraticCurveTo(9, 22, -4, 31); ctx.quadraticCurveTo(-9, 10, -6, -27); ctx.fill(); ctx.fillStyle = "#c9a24c"; ctx.fillRect(-4, -4, 10, 5); ctx.strokeStyle = f.hitT > 0 ? "#fff" : "#a9b2c4"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -27); ctx.quadraticCurveTo(9, -29, 8, 0); ctx.quadraticCurveTo(9, 22, -4, 31); ctx.stroke(); ctx.restore(); }
    if (wind && !bow) { const k = 1 - f.mt / f.wt; ctx.fillStyle = `rgba(255,214,120,${0.4 + 0.6 * k})`; ctx.beginPath(); ctx.arc(x + f.face * 6, y - 96, 2 + 3 * k, 0, 7); ctx.fill(); }
  }
  return {
    list, shots,
    add(kd, x, q = {}) {
      const K = KIND[kd]; let said = -9; const f = env.foe({ x, y: env.GROUND - (q.h || 0), w: 34, h: 72, hp: q.hp || K.hp, kd, face: x > env.P.x ? -1 : 1, anim: Math.random() * 5, cd: 0.3 + Math.random() * 0.6, mode: null, act, paint, blood: "#d8c49a", ...(q.stay ? { stay: true } : {}), fast: q.fast,
        block: kd !== "shield" ? null : (s, dir) => { if (s.mode || s.st === "hurt" || dir === s.face) return false; const n = performance.now() / 1000; if (n - said > 0.5) { said = n; env.text(s.x + s.face * 16, s.y - 96, "挡", "#cfd6e6"); sfx.block(); } return true; } });
      list.push(f); return f;
    },
    left: () => list.filter((f) => f.st !== "dead").length,
    tick(dt) {
      for (const s of shots) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > env.GROUND - 2) s.t = 0; const P = env.P;
        if (s.t > 0 && Math.abs(s.x - P.x) < 16 && Math.abs(s.y - (P.y - 38)) < 36) { env.hurt(DMG, s.x - Math.sign(s.vx) * 30); s.t = 0; }
        else if (s.t > 0 && s.goal && o.goal) { const g = o.goal({ x: s.from }); if (g != null && Math.abs(s.x - g) < 34 && s.y > env.GROUND - 62) { o.hitGoal && o.hitGoal(null); s.t = 0; } } }
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i].t <= 0) shots.splice(i, 1);
    },
    draw(ctx) { for (const s of shots) arrow(ctx, s.x - env.cam, s.y, Math.atan2(s.vy, s.vx)); }
  };
}
/* 一支飞着的箭 */
export function arrow(ctx, x, y, a, col = "#e8dcc0", len = 24) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-len * 2.2, 0); ctx.lineTo(-len, 0); ctx.stroke(); ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, 0); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-3, -3.6); ctx.lineTo(-3, 3.6); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-len - 5, -4); ctx.moveTo(-len, 0); ctx.lineTo(-len - 5, 4); ctx.stroke(); ctx.restore();
}
