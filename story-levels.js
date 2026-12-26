/* 剧情模式的横版关卡：用不死长夜的引擎（game.js 的 hooks.level）。
   每个关卡是一个函数，返回关卡对象；mem 是同一关重试时一直留着的东西（比如存档点）。
   关卡对象能有：
     length 地图多长  startX 起点  plats 平台 [{ x, w, h, solid }]（h = 离地多高；solid = 两边是实心的，要跳上去，不能穿过去）
     unarmed 不能攻击  noHp 不显示血条（被发现就算失败的关）  deathText 倒下时的话
     init(env) 开始时  update(dt, env) 每帧  drawBG / drawPlat / drawFront / drawOver / hud 画东西
   env 里有：S P W H GROUND WORLD cam input  hurt(伤害, 从哪个 x 打来)  text burst shake win() fail(原因) */
import { drawRig } from "./rig.js?v=1798263341";
import { CAST } from "./story-data.js?v=1798263341";
import { drawPile } from "./story-scenes.js?v=1798263341";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* 实心的平台：人在平台顶下面就推回到旁边 */
function pushOut(env, plats) {
  const P = env.P, G = env.GROUND;
  for (const pl of plats) {
    if (!pl.solid) continue;
    const top = G - pl.h;
    if (P.y > top + 4 && P.x > pl.x - 10 && P.x < pl.x + pl.w + 10) {
      P.x = P.x < pl.x + pl.w / 2 ? pl.x - 10 : pl.x + pl.w + 10;
      if (P.st === "dodge") P.vx = 0;
    }
  }
}
/* 刘海（safe-area）占掉的边：量一次记一秒，转屏以后自己更新 */
const SAFE = { l: 0, t: 0, at: -1e9, el: null };
export function safe() {
  const now = performance.now(); if (now - SAFE.at < 1000) return SAFE; SAFE.at = now;
  if (!SAFE.el) { SAFE.el = document.createElement("i"); SAFE.el.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) 0 0 env(safe-area-inset-left)"; }
  if (!SAFE.el.isConnected) document.body.append(SAFE.el);
  const c = getComputedStyle(SAFE.el); SAFE.l = parseFloat(c.paddingLeft) || 0; SAFE.t = parseFloat(c.paddingTop) || 0; return SAFE;
}
/* 关卡上方的提示放哪儿：竖屏、电脑在正中间；手机横着拿的时候挪到左上角，不然会压在站得高的人身上 */
function hudPos(env) {
  const s = safe(), short = env.W > env.H && env.H <= 520;
  return short ? { short, al: "left", x: 12 + s.l, y: s.t + (env.noHp ? 24 : 58) } : { short, al: "center", x: env.W / 2, y: 78 + Math.max(0, s.t - 12) };
}
/* sub 可以是一句，也可以是几句的数组（一句一行） */
function banner(ctx, env, text, sub, dy = 0) {
  const q = hudPos(env), y = q.y + dy, rows = (Array.isArray(sub) ? sub : [sub]).filter(Boolean), big = "bold 15px system-ui,sans-serif", small = "12px system-ui,sans-serif";
  ctx.textAlign = q.al;
  /* 字后面垫一块半透明的深底：白天的天空、火光上也看得清 */
  ctx.font = big; let w = ctx.measureText(text).width; ctx.font = small; for (const r of rows) w = Math.max(w, ctx.measureText(r).width);
  const bw = Math.min(env.W, w + 18), bx = q.short ? q.x - 9 : q.x - bw / 2, by = y - 16, bh = 23 + rows.length * 18;
  ctx.fillStyle = "rgba(14,10,22,0.46)"; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 9); else ctx.rect(bx, by, bw, bh); ctx.fill();
  ctx.font = big; ctx.fillStyle = "#f7ecd2"; ctx.fillText(text, q.x, y);
  ctx.font = small; ctx.fillStyle = "rgba(247,238,214,0.88)"; rows.forEach((r, i) => ctx.fillText(r, q.x, y + 19 + i * 18));
}
/* row = 1：再往下一条（快被发现了的那种） */
function progress(ctx, env, k, col, row = 0, dy = 0) {
  const q = hudPos(env), bw = q.short ? 180 : row ? Math.min(160, env.W * 0.4) : Math.min(220, env.W * 0.5), x = q.short ? q.x : q.x - bw / 2, y = q.y + 28 + dy + row * 11;
  ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(x, y, bw, 5);
  ctx.fillStyle = col; ctx.fillRect(x, y, bw * clamp(k, 0, 1), 5);
}

/* ================= 第一幕：逃出神殿 =================
   身后神殿一路塌过来（左边的黑暗追着你），前面会掉石头（地上先出影子），倒下的柱子要跳过去。 */
function templeEscape() {
  const L = { length: 4600, startX: 300, unarmed: true, deathText: "被埋在了神殿里" };
  const GOAL = L.length - 240;
  const HALL = [2350, 2950]; /* 塌了一半的走廊：石头掉得又快又密，要冲过去 */
  L.plats = [
    { x: 700, w: 80, h: 44, solid: true },
    { x: 1080, w: 110, h: 44, solid: true },
    { x: 1420, w: 90, h: 78, solid: true },
    { x: 1700, w: 160, h: 44, solid: true },
    { x: 2150, w: 80, h: 78, solid: true },
    { x: 3150, w: 120, h: 44, solid: true },
    { x: 3500, w: 90, h: 78, solid: true },
    { x: 3820, w: 100, h: 44, solid: true },
    /* 大门前的石堆：先上矮的，再上高的，从半关的门缝里钻出去 */
    { x: 4120, w: 70, h: 44, solid: true },
    { x: 4190, w: 110, h: 96, solid: true },
  ];
  let front, t, stones, nextStone, rubble;
  L.init = (env) => { front = L.startX - 520; t = 0; stones = []; nextStone = 2.2; rubble = []; };
  L.update = (dt, env) => {
    const P = env.P;
    t += dt;
    pushOut(env, L.plats);
    if (env.S.lvDone) return;
    /* 塌方：1.6 秒后开始追，人跑太远就追得快一点，不会把人甩开太多 */
    if (t > 1.6) {
      const gap = P.x - front, v = 150 + Math.min(40, t * 1.2) + Math.max(0, gap - 650) * 0.6;
      front = Math.min(front + v * dt, GOAL - 60);
    }
    if (P.x < front + 24 && P.hp > 0) { env.hurt(15, front - 80); front -= 150; env.shake(10); }
    if (Math.random() < dt * 3) env.shake(2);
    /* 掉石头：落在人前面一点，先出影子 0.8 秒 */
    nextStone -= dt;
    const inHall = P.x > HALL[0] - 60 && P.x < HALL[1];
    if (nextStone <= 0 && P.x < GOAL - 320) {
      if (inHall) { /* 走廊里：头顶到处在掉，站着不动就会被砸到 */
        nextStone = 0.32 + Math.random() * 0.18;
        const x = P.x + (Math.random() - 0.25) * 320;
        stones.push({ x: clamp(x, HALL[0], HALL[1]), t: 0, r: 14 + Math.random() * 8, dur: 0.65 });
      } else {
        nextStone = 0.9 + Math.random() * 0.6;
        const x = P.x + (Math.abs(P.vx) > 40 ? Math.sign(P.vx) * (110 + Math.random() * 260) : (Math.random() - 0.3) * 260);
        stones.push({ x: clamp(x, front + 120, GOAL - 400), t: 0, r: 16 + Math.random() * 10, dur: 0.8 });
      }
    }
    for (const s of stones) {
      s.t += dt;
      if (s.t >= s.dur && !s.hit) {
        s.hit = true; env.shake(5); env.burst(s.x, env.GROUND, "#8c7a64", 10, 180);
        if (Math.abs(P.x - s.x) < s.r + 14 && P.y > env.GROUND - 70) env.hurt(8, s.x);
        rubble.push({ x: s.x, r: s.r, life: 6 });
      }
    }
    stones = stones.filter((s) => s.t < s.dur + 0.05);
    for (const r of rubble) r.life -= dt;
    rubble = rubble.filter((r) => r.life > 0);
    if (P.x >= GOAL) { env.text(P.x, P.y - 110, "逃出来了", "#ffe08a", true); env.win(); }
  };
  L.debug = () => ({ front, stones, GOAL, HALL }); /* 测试用 */
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, T = env.S.time;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b0806"); g.addColorStop(0.7, "#22170f"); g.addColorStop(1, "#2a1d14");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* 远处的柱子（慢一点移动） */
    for (let i = -1; i < W / 140 + 2; i++) {
      const wx = i * 140 - ((cam * 0.4) % 140), cx = wx + 70;
      ctx.fillStyle = "#1f1710"; ctx.fillRect(cx - 12, 40, 24, G - 60);
      ctx.fillStyle = "#18110b"; ctx.fillRect(cx - 18, 40, 36, 10);
    }
    ctx.fillStyle = "#140d08"; ctx.fillRect(0, 26, W, 16);
    /* 近处的柱子和火盆（和地面一起动） */
    for (let x0 = Math.floor(cam / 420) * 420; x0 < cam + W + 420; x0 += 420) {
      const x = x0 - cam + 210;
      ctx.fillStyle = "#3b2d22"; ctx.fillRect(x - 20, 30, 40, G - 30); ctx.fillStyle = "#2f241b"; ctx.fillRect(x + 4, 30, 12, G - 30);
      ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6, 60 + hash(x0) * 80); ctx.lineTo(x + 4, 140 + hash(x0 + 1) * 80); ctx.lineTo(x - 4, 220); ctx.stroke();
      if (hash(x0 + 9) > 0.45) {
        const fy = G - 70, f = 0.85 + 0.15 * Math.sin(T * 13 + x0);
        const gl = ctx.createRadialGradient(x + 60, fy, 2, x + 60, fy, 110 * f); gl.addColorStop(0, "rgba(255,170,90,0.3)"); gl.addColorStop(1, "rgba(255,140,60,0)");
        ctx.fillStyle = gl; ctx.fillRect(x - 60, fy - 120, 240, 240);
        ctx.fillStyle = "#3a2a1c"; ctx.fillRect(x + 52, fy, 16, 70); ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.ellipse(x + 60, fy - 6, 8, 13 * f, 0, 0, 7); ctx.fill();
      }
    }
    ctx.fillStyle = "#2c2119"; ctx.fillRect(0, G, W, H - G); ctx.fillStyle = "#5a4634"; ctx.fillRect(0, G, W, 2);
    ctx.fillStyle = "#3a2c21"; for (let i = -1; i < W / 70 + 2; i++) ctx.fillRect(i * 70 - (cam % 70), G + 16, 40, 2);
    /* 门口：月光 */
    const dx = GOAL - cam;
    if (dx < W + 200) {
      const lg = ctx.createRadialGradient(dx + 70, G - 90, 10, dx + 70, G - 90, 260); lg.addColorStop(0, "rgba(190,210,255,0.45)"); lg.addColorStop(1, "rgba(150,170,230,0)");
      ctx.fillStyle = lg; ctx.fillRect(dx - 200, G - 360, 540, 400);
      ctx.fillStyle = "#4a3a2c"; ctx.fillRect(dx - 20, G - 190, 180, 22); ctx.fillRect(dx - 20, G - 190, 22, 190); ctx.fillRect(dx + 138, G - 190, 22, 190);
      ctx.fillStyle = "rgba(200,215,255,0.55)"; ctx.fillRect(dx + 2, G - 168, 136, 168);
      /* 两扇大门已经关了一大半，只剩中间一道缝 */
      ctx.fillStyle = "#2e231a"; ctx.fillRect(dx + 2, G - 168, 52, 168); ctx.fillRect(dx + 86, G - 168, 52, 168);
      ctx.fillStyle = "#3e3024"; for (const ox of [dx + 10, dx + 94]) { ctx.fillRect(ox, G - 150, 36, 4); ctx.fillRect(ox, G - 80, 36, 4); }
    }
    /* 塌了一半的走廊：顶上断开的梁，一直往下掉灰 */
    const h0 = HALL[0] - cam, h1 = HALL[1] - cam;
    if (h1 > -40 && h0 < W + 40) {
      ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(h0, 0, h1 - h0, G);
      for (let x = HALL[0]; x < HALL[1]; x += 120) { const sx = x - cam; ctx.save(); ctx.translate(sx + 40, 30 + hash(x) * 30); ctx.rotate((hash(x + 3) - 0.5) * 0.7); ctx.fillStyle = "#2a2018"; ctx.fillRect(-60, -7, 120, 14); ctx.restore(); }
      ctx.fillStyle = "rgba(190,170,140,0.35)";
      for (let i = 0; i < 30; i++) { const x = h0 + hash(i + 70) * (h1 - h0), y = (hash(i + 90) * G + T * 160) % G; ctx.fillRect(x, y, 2, 4); }
    }
    /* 碎石 */
    for (const r of rubble) { const x = r.x - cam; ctx.globalAlpha = Math.min(1, r.life); ctx.fillStyle = "#5e4e3e"; ctx.beginPath(); ctx.ellipse(x, G - 4, r.r, 7, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  };
  L.drawPlat = (ctx, pl, x, y, env) => { /* 倒下的柱子 / 断石块 */
    const G = env.GROUND;
    ctx.fillStyle = "#5a4636"; ctx.fillRect(x, y, pl.w, G - y);
    ctx.fillStyle = "#6e5844"; ctx.fillRect(x, y, pl.w, 4);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x + pl.w - 10, y, 10, G - y);
    ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + pl.w * 0.3, y + 4); ctx.lineTo(x + pl.w * 0.42, y + (G - y) * 0.6); ctx.stroke();
    return true;
  };
  L.drawFront = (ctx, env) => {
    const { H, GROUND: G, cam } = env;
    /* 石头：先是地上的影子，最后 0.25 秒从上面砸下来 */
    for (const s of stones) {
      const x = s.x - cam, k = s.t / s.dur;
      ctx.fillStyle = `rgba(0,0,0,${0.15 + 0.4 * k})`; ctx.beginPath(); ctx.ellipse(x, G - 2, s.r * (0.6 + 0.6 * k), 5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(255,120,80,${0.5 * k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, G - 2, s.r + 10, 7, 0, 0, 7); ctx.stroke();
      if (k > 0.68) { const fk = (k - 0.68) / 0.32, y = -40 + (G - s.r + 40) * fk * fk; ctx.fillStyle = "#6e5a46"; ctx.beginPath(); ctx.arc(x, y, s.r, 0, 7); ctx.fill(); ctx.fillStyle = "#86705a"; ctx.fillRect(x - s.r * 0.6, y - s.r * 0.6, s.r * 0.6, 3); }
    }
    /* 身后的塌方：一片黑，边上翻着灰和落石 */
    const fx = front - cam, T = env.S.time;
    if (fx > -200) {
      const g = ctx.createLinearGradient(fx - 260, 0, fx + 40, 0); g.addColorStop(0, "rgba(4,3,2,1)"); g.addColorStop(0.75, "rgba(8,6,4,0.92)"); g.addColorStop(1, "rgba(8,6,4,0)");
      ctx.fillStyle = g; ctx.fillRect(-20, 0, fx + 60, H);
      for (let i = 0; i < 14; i++) {
        const yy = ((i * 53 + T * 420) % (G + 40)) - 20, xx = fx - 30 - hash(i) * 120 + Math.sin(T * 3 + i) * 8;
        ctx.fillStyle = "#4a3c2e"; ctx.fillRect(xx, yy, 8 + hash(i + 4) * 14, 6 + hash(i + 8) * 10);
      }
      for (let i = 0; i < 6; i++) { ctx.fillStyle = "rgba(110,95,80,0.25)"; ctx.beginPath(); ctx.arc(fx - 10 + Math.sin(T * 2 + i) * 14, G - 20 - i * 40, 40 + i * 6, 0, 7); ctx.fill(); }
    }
  };
  L.hud = (ctx, env) => {
    const P = env.P;
    const touchy = env.input && "ontouchstart" in window;
    if (P.x > HALL[0] - 200 && P.x < HALL[1]) banner(ctx, env, "走廊在塌：冲过去！", touchy ? "按「冲」冲刺，别停下" : "按 I 冲刺，别停下");
    else if (P.x > GOAL - 420) banner(ctx, env, "大门快关上了", "跳上石堆，从门缝里钻出去");
    else banner(ctx, env, "往门口跑，别回头", touchy ? "摇杆往上推跳，可以二段跳；「冲」能冲过去" : "A / D 跑　W 跳（两下二段跳）　I 冲刺");
    progress(ctx, env, (P.x - L.startX) / (GOAL - L.startX), "#bcd0ff");
    const near = clamp(1 - (P.x - front) / 420, 0, 1);
    if (near > 0) { const g = ctx.createLinearGradient(0, 0, 90, 0); g.addColorStop(0, `rgba(255,60,40,${0.35 * near})`); g.addColorStop(1, "rgba(255,60,40,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 90, env.H); }
  };
  return L;
}

/* ================= 第二幕：躲开火把 =================
   夜里的工地。士兵拿着火把来回走，火把照到的扇形里待太久就会被发现。
   躲进石料堆就看不见你；脚手架高处火把照不到。走过一个石料堆会记下位置，失败从那里重来。 */
function siteHide(mem) {
  const L = { length: 4700, startX: 140, unarmed: true, noHp: true };
  const GOAL = 4480;
  const FIRE = 3480; /* 从这里往后是烧起来的仓库：火光亮，士兵看得更远 */
  L.plats = [
    { x: 1460, w: 120, h: 62 }, { x: 1600, w: 560, h: 122 }, /* 别超过 125，见 templeWalk */
  ];
  const PILES = [{ x: 520, w: 84 }, { x: 905, w: 84 }, { x: 1300, w: 84 }, { x: 2330, w: 84 }, { x: 2660, w: 84 }, { x: 3040, w: 84 }, { x: 3330, w: 84 }, { x: 3720, w: 84 }, { x: 4060, w: 84 }, { x: 4330, w: 84 }];
  const SOLDIERS = () => [
    { x: 720, a: 700, b: 1150, face: 1, sp: 58, wait: 0, mode: "walk" },
    { x: 1880, a: 1880, b: 1880, face: -1, sp: 0, turnT: 2.6, mode: "post" },
    { x: 2460, a: 2440, b: 2840, face: 1, sp: 62, wait: 0.5, mode: "walk" },
    { x: 3220, a: 2960, b: 3260, face: -1, sp: 50, wait: 0, mode: "walk" },
    { x: 3600, a: 3560, b: 3820, face: 1, sp: 56, wait: 0, mode: "walk", range: 300 },
    { x: 4200, a: 3960, b: 4240, face: -1, sp: 52, wait: 0, mode: "walk", range: 300 },
  ];
  const RANGE = 240, HALF = 0.42, NEAR = 46;
  let sol, alert, seenBy, hidden, cpNote;
  L.init = (env) => {
    sol = SOLDIERS(); alert = 0; seenBy = null; hidden = false; cpNote = 0;
    if (mem.cp) { env.P.x = mem.cp; env.S.cam = clamp(mem.cp - env.W / 2, 0, L.length - env.W); }
  };
  const pileAt = (x) => PILES.find((p) => Math.abs(x - p.x) < p.w / 2 - 6);
  const coneO = (s, G) => [s.x + s.face * 16, G - 72];
  function sees(s, env) {
    const P = env.P, G = env.GROUND, [ox, oy] = coneO(s, G), px = P.x, py = P.y - 36;
    const dx = px - ox, dy = py - oy, d = Math.hypot(dx, dy);
    if (P.ground && P.y < G - 100) return false; /* 站在脚手架高处：木板挡着，下面照不到 */
    if (d < NEAR) return true;
    if (d > (s.range || RANGE) || dx * s.face <= 0) return false;
    return Math.abs(Math.atan2(dy, Math.abs(dx))) < HALF;
  }
  L.update = (dt, env) => {
    const P = env.P, G = env.GROUND;
    if (env.S.lvDone) return;
    for (const s of sol) {
      s.anim = (s.anim || 0) + dt;
      if (s.mode === "post") { s.turnT -= dt; if (s.turnT <= 0) { s.face *= -1; s.turnT = 2.6; } continue; }
      if (s.wait > 0) { s.wait -= dt; s.st = "idle"; if (s.wait <= 0) s.face *= -1; continue; }
      s.st = "run"; s.x += s.face * s.sp * dt;
      if (s.x >= s.b && s.face > 0) { s.x = s.b; s.wait = 1.4; }
      else if (s.x <= s.a && s.face < 0) { s.x = s.a; s.wait = 1.4; }
    }
    const pile = P.ground && P.y >= G - 1 ? pileAt(P.x) : null;
    hidden = !!pile;
    if (pile && pile.x >= 900 && (!mem.cp || pile.x > mem.cp)) { mem.cp = pile.x; cpNote = 2; env.text(P.x, P.y - 100, "记下位置", "#bcd0ff"); }
    cpNote -= dt;
    seenBy = hidden ? null : sol.find((s) => sees(s, env)) || null;
    if (seenBy) alert += dt / 0.5; else alert = Math.max(0, alert - dt * 0.7);
    if (alert >= 1) { alert = 1; env.shake(6); env.fail("被士兵发现了"); return; }
    if (P.x >= GOAL) env.win();
  };
  L.debug = () => ({ sol, alert, hidden, sees, PILES, GOAL, FIRE }); /* 测试用 */
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, T = env.S.time;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#05060d"); g.addColorStop(0.6, "#171220"); g.addColorStop(1, "#33191a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#e6e4d4"; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(W * 0.8 - cam * 0.02, 70, 14, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    /* 远处起火的方向（越往右越亮） */
    const k = clamp(cam / (L.length - W), 0, 1), fl = 0.5 + 0.15 * Math.sin(T * 2.3);
    const fg = ctx.createRadialGradient(W * 1.1, G, 10, W * 1.1, G, H * (0.6 + 0.5 * k)); fg.addColorStop(0, `rgba(255,110,50,${(0.25 + 0.3 * k) * fl})`); fg.addColorStop(1, "rgba(255,80,30,0)");
    ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
    /* 远处没建完的神殿台基（慢慢移动） */
    ctx.fillStyle = "#120f17";
    for (let i = -1; i < 4; i++) { const x = i * 900 - ((cam * 0.3) % 900); ctx.fillRect(x + 100, G - 140, 560, 140); ctx.fillRect(x + 180, G - 200, 400, 60); ctx.fillRect(x + 260, G - 240, 240, 40); }
    ctx.strokeStyle = "#1e1822"; ctx.lineWidth = 2;
    for (let i = -1; i < 4; i++) { const x = i * 900 - ((cam * 0.3) % 900); for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.moveTo(x + 200 + j * 70, G - 140); ctx.lineTo(x + 200 + j * 70, G - 300); ctx.stroke(); } }
    ctx.fillStyle = "#17131a"; ctx.fillRect(0, G, W, H - G); ctx.fillStyle = "#3a2a26"; ctx.fillRect(0, G, W, 2);
    /* 火星往上飘 */
    ctx.fillStyle = "rgba(255,160,90,0.6)";
    for (let i = 0; i < 24; i++) { const x = (hash(i) * W * 1.4 - cam * 0.5) % W, y = G - ((hash(i + 30) * G + T * (20 + hash(i + 7) * 30)) % G); ctx.fillRect((x + W) % W, y, 2, 2); }
    /* 烧起来的仓库 */
    const wx = FIRE + 140 - cam;
    if (wx > -900 && wx < W + 200) {
      ctx.fillStyle = "#1a1014"; ctx.fillRect(wx, G - 150, 720, 150);
      ctx.beginPath(); ctx.moveTo(wx - 20, G - 150); ctx.lineTo(wx + 360, G - 220); ctx.lineTo(wx + 740, G - 150); ctx.fill();
      for (let i = 0; i < 9; i++) {
        const fx0 = wx + 40 + i * 80, f = 0.7 + 0.3 * Math.sin(T * (7 + i) + i), hh = (50 + hash(i + 11) * 70) * f;
        const fg2 = ctx.createRadialGradient(fx0, G - 160, 4, fx0, G - 160, 140); fg2.addColorStop(0, "rgba(255,140,60,0.35)"); fg2.addColorStop(1, "rgba(255,90,30,0)");
        ctx.fillStyle = fg2; ctx.fillRect(fx0 - 140, G - 300, 280, 300);
        ctx.fillStyle = "#ff7a2e"; ctx.beginPath(); ctx.ellipse(fx0, G - 160 - hh * 0.4, 18, hh * 0.6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#ffc25a"; ctx.beginPath(); ctx.ellipse(fx0, G - 160 - hh * 0.3, 8, hh * 0.35, 0, 0, 7); ctx.fill();
      }
    }
    /* 终点：工地中央的空地，火光 */
    const dx = GOAL + 80 - cam;
    if (dx < W + 300) { const cg = ctx.createRadialGradient(dx, G - 40, 10, dx, G - 40, 220); cg.addColorStop(0, "rgba(255,150,70,0.4)"); cg.addColorStop(1, "rgba(255,120,50,0)"); ctx.fillStyle = cg; ctx.fillRect(dx - 240, G - 280, 480, 300); }
  };
  L.drawPlat = (ctx, pl, x, y, env) => { /* 脚手架：木板 + 木杆 */
    const G = env.GROUND;
    ctx.strokeStyle = "#4a3624"; ctx.lineWidth = 4;
    for (const px of [x + 8, x + pl.w - 8]) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, G); ctx.stroke(); }
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8, y + 10); ctx.lineTo(x + pl.w - 8, G - 6); ctx.stroke();
    ctx.fillStyle = "#6a4c30"; ctx.fillRect(x - 4, y, pl.w + 8, 8); ctx.fillStyle = "#8a6640"; ctx.fillRect(x - 4, y, pl.w + 8, 2);
    return true;
  };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam } = env, T = env.S.time;
    /* 石料堆在人前面（躲进去只露出头） */
    for (const p of PILES) { const x = p.x - cam; if (x < -100 || x > env.W + 100) continue; drawPile(ctx, x, G + 2, p.w, 58, p.x, 0.2); }
    /* 士兵 + 火把 + 火把照到的扇形 */
    const soldier = CAST.soldier;
    for (const s of sol) {
      const x = s.x - cam; if (x < -320 || x > env.W + 320) continue;
      const [ox, oy] = coneO(s, G), cx = ox - cam;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const R = s.range || RANGE, cg = ctx.createRadialGradient(cx, oy, 6, cx, oy, R);
      const hot = seenBy === s ? 0.32 : 0.18; cg.addColorStop(0, `rgba(255,190,110,${hot})`); cg.addColorStop(1, "rgba(255,150,60,0)");
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(cx, oy);
      const a0 = s.face > 0 ? -HALF : Math.PI + HALF, a1 = s.face > 0 ? HALF : Math.PI - HALF;
      ctx.arc(cx, oy, R, Math.min(a0, a1), Math.max(a0, a1)); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(x, G); ctx.scale(s.face, 1);
      drawRig(ctx, { face: s.face, st: s.st || "idle", t: 0, anim: s.anim || 0, vx: s.st === "run" ? 60 : 0, vy: 0, ground: true, char: soldierChar, belt: false, glow: false }, soldier.colors, s.rig || (s.rig = {}));
      ctx.restore();
      const f = 0.85 + 0.15 * Math.sin(T * 13 + s.a);
      ctx.fillStyle = "#3a2a1c"; ctx.save(); ctx.translate(cx, oy + 18); ctx.rotate(s.face * 0.25); ctx.fillRect(-2, -18, 4, 24); ctx.restore();
      ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.ellipse(cx, oy - 4, 5, 10 * f, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff0b8"; ctx.beginPath(); ctx.ellipse(cx, oy - 2, 2.2, 5 * f, 0, 0, 7); ctx.fill();
      if (seenBy === s) { ctx.font = "bold 22px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = alert > 0.6 ? "#ff6b5a" : "#ffd27a"; ctx.fillText(alert > 0.6 ? "!" : "?", x, G - 100); }
    }
  };
  L.drawOver = (ctx, env) => { /* 夜色：边上暗一点 */
    const { W, H } = env, g = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.55)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (alert > 0) { ctx.fillStyle = `rgba(255,80,50,${0.18 * alert})`; ctx.fillRect(0, 0, W, H); }
  };
  L.hud = (ctx, env) => {
    const fire = env.P.x > FIRE - 150;
    banner(ctx, env, fire ? "仓库烧起来了：火光照得更远" : "找父亲：别被火把照到", hidden ? "藏好了。等士兵走开再出来" : fire ? "这里士兵看得更远，在石料堆之间等好时机" : "躲进石料堆后面，或者从脚手架上面过去");
    progress(ctx, env, (env.P.x - 140) / (GOAL - 140), "#ffb36b");
    if (alert > 0) progress(ctx, env, alert, "#ff6b5a", 1);
  };
  return L;
}
const soldierChar = { ...CAST.soldier, id: "story-soldier", _skin: "smooth" };


/* ================= 第一幕：去神殿送饭 =================
   不会死的教学关：走、跳、上木板、冲刺。外面是黄昏的工地，过了侧门就是神殿里面，越走越暗。 */
function templeWalk() {
  const L = { length: 2900, startX: 120, unarmed: true, noHp: true };
  const GOAL = 2700, DOOR = 1900;
  L.plats = [
    { x: 420, w: 80, h: 44, solid: true },
    { x: 700, w: 90, h: 44, solid: true },
    { x: 1000, w: 110, h: 62 },                 /* 木板：从下面能跳穿，站上去再跳 */
    { x: 1150, w: 140, h: 122, solid: true },   /* 高墙：先上木板，或者空中再跳一次。别超过 125：手机横着拿、带浏览器栏的时候，人最高只能到 134 */
    { x: 1480, w: 90, h: 44, solid: true },
    { x: 2200, w: 100, h: 44, solid: true },
  ];
  let t, nextShake;
  L.init = (env) => { t = 0; nextShake = 5; };
  L.update = (dt, env) => {
    const P = env.P;
    t += dt;
    pushOut(env, L.plats);
    if (env.S.lvDone) return;
    nextShake -= dt;
    if (nextShake <= 0) { nextShake = 4.5 + Math.random() * 2; env.shake(5); env.text(P.x, P.y - 110, "地面在晃……", "#d8c7a4"); }
    if (P.x >= GOAL) { env.text(P.x, P.y - 110, "到大殿了", "#ffe1a0", true); env.win(); }
  };
  L.debug = () => ({ GOAL, DOOR }); /* 测试用 */
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3b2a4a"); g.addColorStop(0.55, "#c9764a"); g.addColorStop(1, "#5a3826");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* 远处的神殿和脚手架 */
    const fx = W * 0.62 - cam * 0.15;
    ctx.fillStyle = "rgba(40,24,30,0.75)"; ctx.fillRect(fx - 160, G - 230, 320, 230);
    ctx.beginPath(); ctx.moveTo(fx - 190, G - 230); ctx.lineTo(fx, G - 300); ctx.lineTo(fx + 190, G - 230); ctx.fill();
    ctx.strokeStyle = "rgba(60,40,30,0.7)"; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const x = fx - 230 + i * 18; ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, G - 200); ctx.stroke(); }
    for (let y = G - 40; y > G - 200; y -= 40) { ctx.beginPath(); ctx.moveTo(fx - 232, y); ctx.lineTo(fx - 140, y); ctx.stroke(); }
    /* 近处：石料和工棚 */
    for (let i = 0; i < 12; i++) {
      const x = i * 260 + 90 - cam * 0.6;
      if (x < -120 || x > W + 120 || i * 260 > DOOR) continue;
      ctx.fillStyle = "#4a3326"; ctx.fillRect(x, G - 46, 70, 46); ctx.fillStyle = "#5a3e2c"; ctx.fillRect(x + 8, G - 70, 54, 24);
    }
    /* 神殿的墙：侧门以后是里面 */
    const dx = DOOR - cam;
    if (dx < W + 40) {
      const ig = ctx.createLinearGradient(dx, 0, dx + 600, 0); ig.addColorStop(0, "#2a2220"); ig.addColorStop(1, "#0f0b0a");
      ctx.fillStyle = ig; ctx.fillRect(Math.max(0, dx), 0, W, G);
      for (let x = DOOR + 120; x < L.length; x += 260) { /* 柱子 */
        const sx = x - cam; if (sx < -60 || sx > W + 60) continue;
        ctx.fillStyle = "#3a302a"; ctx.fillRect(sx - 18, 30, 36, G - 30); ctx.fillStyle = "#4a3e36"; ctx.fillRect(sx - 26, G - 16, 52, 16); ctx.fillRect(sx - 26, 30, 52, 14);
      }
      /* 侧门 */
      ctx.fillStyle = "#3a2d24"; ctx.fillRect(dx - 24, 0, 24, G - 120); ctx.fillStyle = "#4a3a2c"; ctx.fillRect(dx - 30, G - 132, 36, 12);
      ctx.fillStyle = "rgba(255,190,120,0.12)"; ctx.fillRect(dx - 24, G - 120, 24, 120);
    }
    ctx.fillStyle = "#3a2a20"; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = "rgba(255,210,150,0.12)"; ctx.fillRect(0, G, W, 2);
  };
  L.drawPlat = (ctx, pl, x, y, env) => {
    const G = env.GROUND;
    if (!pl.solid) { /* 搭在架子上的木板 */
      ctx.fillStyle = "#6b4a30"; ctx.fillRect(x, y, pl.w, 8); ctx.fillStyle = "#4a3220"; ctx.fillRect(x + 6, y + 8, 5, G - y - 8); ctx.fillRect(x + pl.w - 11, y + 8, 5, G - y - 8);
      return true; /* 自己画了，game.js 就不用再画它的木板 */
    }
    ctx.fillStyle = "#6a5a4a"; ctx.fillRect(x, y, pl.w, G - y);
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(x, y, pl.w, 4);
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1;
    for (let yy = y + 22; yy < G; yy += 22) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + pl.w, yy); ctx.stroke(); }
    return true;
  };
  L.drawOver = (ctx, env) => { /* 进了神殿越走越暗 */
    const k = clamp((env.P.x - DOOR) / 700, 0, 1) * 0.45;
    if (k > 0) { ctx.fillStyle = `rgba(0,0,0,${k})`; ctx.fillRect(0, 0, env.W, env.H); }
  };
  L.hud = (ctx, env) => {
    const x = env.P.x, touchy = "ontouchstart" in window;
    let a, b;
    if (x < 380) { a = "往神殿走"; b = touchy ? "摇杆左右走" : "A / D 走"; }
    else if (x < 900) { a = "石头挡路，跳过去"; b = touchy ? "摇杆往上推跳，可以跳两下" : "W 跳，按两下二段跳"; }
    else if (x < 1310) { a = "墙太高：先跳上木板，再从木板上跳"; b = "也可以在空中再跳一次"; }
    else if (x < DOOR) { a = "快到侧门了"; b = touchy ? "按「冲」能冲一小段" : "I 冲刺"; }
    else { a = "神殿里面"; b = "往里走，到大殿去"; }
    banner(ctx, env, a, b);
    progress(ctx, env, (x - 120) / (GOAL - 120), "#ffcf8a");
  };
  return L;
}

/* ================= 第二幕：给工人送水 =================
   在井边打水（最多两份），跑去给口渴的工人。监工来回走，被他在面前抓到就挨一鞭，水洒一份。从他头上跳过去就没事。 */
function siteWater() {
  const L = { length: 2500, startX: 120, unarmed: true, noHp: true };
  const WELL = 170, CAP = 2, TIME = 100;
  const SPOTS = [520, 860, 1180, 1500, 1820, 2150];
  L.plats = [{ x: 1320, w: 70, h: 44, solid: true }, { x: 1640, w: 70, h: 44, solid: true }];
  let t, water, workers, boss, whipCd, wellNote;
  L.init = (env) => {
    t = 0; water = 0; whipCd = 0; wellNote = 0;
    workers = SPOTS.map((x, i) => ({ x, done: false, def: i % 2 ? CAST.workerB : CAST.workerA, rig: {}, anim: i, face: i % 2 ? 1 : -1 }));
    boss = { x: 1300, a: 640, b: 1960, face: 1, sp: 70, wait: 0, st: "run", anim: 0, rig: {}, whipT: 0 };
  };
  L.update = (dt, env) => {
    const P = env.P, G = env.GROUND;
    pushOut(env, L.plats);
    if (env.S.lvDone) return;
    t += dt; whipCd -= dt; wellNote -= dt;
    /* 打水 */
    if (Math.abs(P.x - WELL) < 50 && P.y > G - 30 && water < CAP) { water = CAP; env.text(P.x, P.y - 110, "打满了水", "#9fd8ff"); }
    /* 送水 */
    for (const w of workers) {
      w.anim += dt;
      if (w.done || Math.abs(P.x - w.x) > 36 || P.y < G - 60) continue;
      if (water > 0) { water--; w.done = true; env.text(w.x, G - 110, "谢谢……", "#bff0c8"); env.burst(w.x, G - 60, "#9fd8ff", 10, 120, 0); }
      else if (wellNote <= 0) { wellNote = 2; env.text(P.x, P.y - 110, "没水了，回井边打", "#ffd27a"); }
    }
    /* 监工 */
    boss.anim += dt; boss.whipT -= dt;
    if (boss.wait > 0) { boss.wait -= dt; boss.st = "idle"; if (boss.wait <= 0) boss.face *= -1; }
    else {
      boss.st = "run"; boss.x += boss.face * boss.sp * dt;
      if (boss.x >= boss.b && boss.face > 0) { boss.x = boss.b; boss.wait = 1.2; }
      if (boss.x <= boss.a && boss.face < 0) { boss.x = boss.a; boss.wait = 1.2; }
    }
    const dx = P.x - boss.x;
    if (whipCd <= 0 && dx * boss.face > -10 && Math.abs(dx) < 70 && P.y > G - 60 && P.st !== "hurt") {
      whipCd = 1.4; boss.whipT = 0.3;
      if (water > 0) { water--; env.text(P.x, P.y - 110, "水洒了", "#ff9a7a"); }
      else env.text(P.x, P.y - 110, "啪！", "#ff9a7a");
      P.st = "hurt"; P.t = 0; P.move = null; P.inv = 0.6;
      P.vx = (Math.sign(dx) || boss.face) * 260; P.vy = -220; P.ground = false;
      env.shake(7); env.burst(P.x, P.y - 40, "#ff9a7a", 10, 200, 0);
    }
    if (workers.every((w) => w.done)) { env.text(P.x, P.y - 110, "都送到了", "#bff0c8", true); env.win(); return; }
    if (t >= TIME) env.fail("天黑了，水没送完");
  };
  L.debug = () => ({ workers, boss, get water() { return water; }, get t() { return t; }, WELL, CAP }); /* 测试用 */
  L.drawBG = (ctx, env) => {
    const { W, H, GROUND: G, cam } = env, T = env.S.time;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#8fb6d6"); g.addColorStop(0.6, "#e3c99a"); g.addColorStop(1, "#a8845a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,240,200,0.8)"; ctx.beginPath(); ctx.arc(W * 0.8, 70, 26, 0, 7); ctx.fill();
    /* 远处的城墙和脚手架 */
    const bx = -cam * 0.2;
    ctx.fillStyle = "rgba(120,96,72,0.6)";
    for (let i = 0; i < 8; i++) { const x = bx + i * 220; ctx.fillRect(x, G - 140 - (i % 3) * 20, 180, 140 + (i % 3) * 20); }
    ctx.strokeStyle = "rgba(90,66,44,0.7)"; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = bx + i * 44; ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, G - 170); ctx.stroke(); }
    ctx.fillStyle = "#8a6a46"; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(0, G, W, 2);
    /* 井 */
    const wx = WELL - cam;
    ctx.fillStyle = "#6a5a4a"; ctx.fillRect(wx - 34, G - 40, 68, 40); ctx.fillStyle = "#2a3a48"; ctx.fillRect(wx - 26, G - 40, 52, 6);
    ctx.fillStyle = "#4a3424"; ctx.fillRect(wx - 34, G - 100, 6, 60); ctx.fillRect(wx + 28, G - 100, 6, 60); ctx.fillRect(wx - 38, G - 104, 76, 8);
    ctx.strokeStyle = "#3a2a1c"; ctx.beginPath(); ctx.moveTo(wx, G - 96); ctx.lineTo(wx, G - 64 + Math.sin(T * 2) * 4); ctx.stroke();
    ctx.fillStyle = "#7a5a3a"; ctx.fillRect(wx - 7, G - 66 + Math.sin(T * 2) * 4, 14, 12);
    ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(30,20,10,0.7)"; ctx.fillText("井", wx, G - 110);
  };
  L.drawPlat = (ctx, pl, x, y, env) => { /* 堆着的石料 */
    drawPile(ctx, x + pl.w / 2, env.GROUND, pl.w, pl.h, pl.x, 0); return true;
  };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W } = env, T = env.S.time;
    for (const w of workers) {
      const x = w.x - cam; if (x < -60 || x > W + 60) continue;
      ctx.save(); ctx.translate(x, G); ctx.scale(w.face, 1);
      drawRig(ctx, { face: w.face, st: "idle", t: 0, anim: w.anim, vx: 0, vy: 0, ground: true, char: { ...w.def, id: "story-worker", _skin: "smooth" }, belt: false, glow: false }, w.def.colors, w.rig);
      ctx.restore();
      if (w.done) { ctx.fillStyle = "#8fe39c"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "center"; ctx.fillText("✓", x, G - 96); }
      else { /* 水滴：在等水 */
        const b = Math.sin(T * 4 + w.x) * 3;
        ctx.fillStyle = "#7cc6ff"; ctx.beginPath(); ctx.moveTo(x, G - 112 + b); ctx.quadraticCurveTo(x + 7, G - 98 + b, x, G - 94 + b); ctx.quadraticCurveTo(x - 7, G - 98 + b, x, G - 112 + b); ctx.fill();
      }
    }
    const bx = boss.x - cam;
    ctx.save(); ctx.translate(bx, G); ctx.scale(boss.face, 1);
    drawRig(ctx, { face: boss.face, st: boss.st, t: 0, anim: boss.anim, vx: boss.st === "run" ? 60 : 0, vy: 0, ground: true, char: soldierChar, belt: false, glow: false }, CAST.soldier.colors, boss.rig);
    ctx.restore();
    /* 鞭子：甩的时候画一道弧 */
    ctx.strokeStyle = "#3a2414"; ctx.lineWidth = 2; ctx.beginPath();
    if (boss.whipT > 0) { ctx.moveTo(bx + boss.face * 14, G - 60); ctx.quadraticCurveTo(bx + boss.face * 50, G - 100, bx + boss.face * 76, G - 40); }
    else { ctx.moveTo(bx + boss.face * 14, G - 60); ctx.quadraticCurveTo(bx + boss.face * 20, G - 30, bx + boss.face * 8, G - 18); }
    ctx.stroke();
  };
  L.hud = (ctx, env) => {
    const left = workers.filter((w) => !w.done).length, sec = Math.max(0, Math.ceil(TIME - t));
    const touchy = "ontouchstart" in window;
    banner(ctx, env, water > 0 ? `手里有 ${water} 份水：送给头上有水滴的工人` : "去井边打水（一次两份）", [`还有 ${left} 个人没喝上水 · ${sec} 秒后天黑`, touchy ? "监工面前别停：从他头上跳过去" : "监工面前别停：W 跳过他头上"]);
  };
  return L;
}

/* 测试用：关卡开始时把关卡对象挂到 window 上；设 L.skip = true 就直接过关 */
function testable(make) {
  return (mem) => {
    const L = make(mem), init = L.init, upd = L.update;
    L.safe = safe; L.plats = L.plats || [];
    L.init = (env) => { globalThis.__mizpahLevel = L; L._env = env; env.noHp = !!L.noHp; if (init) init(env); };
    L.update = (dt, env) => { if (L.skip && !env.S.lvDone) { L.skip = false; env.win(); return; } if (upd) upd(dt, env); };
    return L;
  };
}
export const LEVELS = {
  "temple-walk": testable(templeWalk),
  "temple-escape": testable(templeEscape),
  "site-water": testable(siteWater),
  "site-hide": testable(siteHide),
};

/* 关卡里玩家用的角色。平时没有弓、不能攻击，只能跑、跳、闪；opt.armed = 拿着弓的西蒙（atk 每箭多疼）。没有大招，打中也不攒能量 */
export function storyHero(def, hp, speed, opt = {}) {
  const base = {
    name: def.name, title: "", fig: def.fig, look: def.look, scale: def.scale, belt: def.belt, crown: def.crown, prop: def.prop,
    colors: { ...def.colors }, _skin: "smooth", noAutoHeavy: true, noRegen: true, grudge: null,
    stats: { hp, atk: opt.atk || 1, speed: speed || 205, jump: 540 }, skill: { name: "" }, energy: { hit: 0, heavy: 0 },
  };
  return opt.armed ? { ...base, id: "ximeng", weapon: "bow", style: "ranged" } : { ...base, id: "story-ximeng", unarmed: true, style: "swift" };
}
/* 后面几幕的关卡（story-act3.js ~ story-act9.js）也用这些小工具 */
export { clamp, hash, pushOut, banner, progress, testable, hudPos };
