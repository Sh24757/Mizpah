/* 剧情模式的横版关卡：用不死长夜的引擎（game.js 的 hooks.level）。
   每个关卡是一个函数，返回关卡对象；mem 是同一关重试时一直留着的东西（比如存档点）。
   关卡对象能有：
     length 地图多长  startX 起点  plats 平台 [{ x, w, h, solid }]（h = 离地多高；solid = 两边是实心的，要跳上去，不能穿过去）
     unarmed 不能攻击  noHp 不显示血条（被发现就算失败的关）  deathText 倒下时的话
     init(env) 开始时  update(dt, env) 每帧  drawBG / drawPlat / drawFront / drawOver / hud 画东西
   env 里有：S P W H GROUND WORLD cam input  hurt(伤害, 从哪个 x 打来)  text burst shake win() fail(原因) */
import { drawRig } from "./rig.js?v=1798258711";
import { CAST } from "./story-data.js?v=1798258711";
import { drawPile } from "./story-scenes.js?v=1798258711";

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
function banner(ctx, env, text, sub, dy = 0) {
  const q = hudPos(env), y = q.y + dy;
  ctx.textAlign = q.al;
  ctx.font = "bold 15px system-ui,sans-serif"; ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillText(text, q.x + 1, y + 1);
  ctx.fillStyle = "#f3e6c8"; ctx.fillText(text, q.x, y);
  if (sub) { ctx.font = "12px system-ui,sans-serif"; ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillText(sub, q.x + 1, y + 20); ctx.fillStyle = "rgba(243,230,200,0.8)"; ctx.fillText(sub, q.x, y + 19); }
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
    { x: 1460, w: 120, h: 90 }, { x: 1600, w: 560, h: 170 },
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
    { x: 1000, w: 110, h: 80 },                 /* 木板：从下面能跳穿，站上去再跳 */
    { x: 1150, w: 140, h: 150, solid: true },   /* 高墙：要先上木板 */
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
      return;
    }
    ctx.fillStyle = "#6a5a4a"; ctx.fillRect(x, y, pl.w, G - y);
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(x, y, pl.w, 4);
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1;
    for (let yy = y + 22; yy < G; yy += 22) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + pl.w, yy); ctx.stroke(); }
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
    else if (x < 1310) { a = "墙太高：先跳上木板，再从木板上跳"; b = "木板从下面能穿上去"; }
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
    drawPile(ctx, x + pl.w / 2, env.GROUND, pl.w, pl.h, pl.x, 0);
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
    banner(ctx, env, water > 0 ? `手里有 ${water} 份水：送给头上有水滴的工人` : "去井边打水（一次两份）", touchy ? "监工面前别停：从他头上跳过去" : "监工面前别停：W 跳过他头上");
    ctx.textAlign = "center"; ctx.font = "13px system-ui,sans-serif"; ctx.fillStyle = "#3a2a1c";
    ctx.fillText(`还有 ${left} 个人没喝上水　${sec} 秒后天黑`, env.W / 2, 116);
  };
  return L;
}

/* ================= 尾声：西蒙的一生 =================
   整章最后一段。不会死、没有障碍，按着往右走。身后的场景一段段换（工地 → 牢房 → 新分城 → 城门 → 战场 → 宫殿 → 枯荣谷 → 宫变那夜 → 最后的黄昏），
   西蒙从工地上的孩子长成拿弓的大人，再慢慢变老；走到某个地方，上面浮出一句当时的事，不写年份。 */
function ximengLife() {
  const L = { length: 7700, startX: 120, unarmed: true, noHp: true };
  const CHAIR = 7300; /* 最后那把椅子：走到这里，镜头推近，西蒙坐上去 */
  const END = CHAIR - 6;
  L.plats = [];
  /* 背景分段 [起点, 终点, 名字] */
  const ZONES = [[0, 1100, "site"], [1100, 1800, "cell"], [1800, 2450, "city"], [2450, 2850, "gate"], [2850, 3550, "camp"],
    [3550, 4050, "palace"], [4050, 4950, "throne"], [4950, 5800, "valley"], [5800, 6550, "coup"], [6550, L.length + 400, "dusk"]];
  /* 浮出来的事：x 走到这里就出现。改字只改这里 */
  const EVENTS = [
    { x: 200, text: "西工的儿子，在大神殿的工地上长大。" },
    { x: 620, text: "神殿塌下来那天，太子普利斯用百衲衣裹住了他。" },
    { x: 950, text: "父亲带着工人起义，死在了火光里。" },
    { x: 1250, text: "他被押进王城新分城，看守是戴面具的高尔德。" },
    { x: 1950, text: "他认识了闲材，还有一个怎么也看不透的喜灵。" },
    { x: 2550, text: "出逃那夜，高尔德装作没看见。" },
    { x: 3000, text: "火焰神殿送来物资，救归收治他这边的伤者。" },
    { x: 3330, text: "闲材烧掉名册，替他走进了伏击。" },
    { x: 3750, text: "在新分城的宫殿里，他一箭射死了凯里。" },
    { x: 4250, text: "西帝国建立。老工头和费尔成了开国大臣。" },
    { x: 4620, text: "他登上了王位。" },
    { x: 4880, text: "那件百衲衣，他收着，不再穿。" },
    { x: 5200, text: "远征沙漠金国，在枯荣谷吃了败仗。" },
    { x: 5550, text: "他求喜灵复活闲材。喜灵做不到，两人吵翻了。" },
    { x: 5970, text: "他用潮琳的死引烬伊出来，埋伏失败了。" },
    { x: 6300, text: "那一夜，高尔德护着他死了。" },
    { x: 6750, text: "喜灵回到他身边，两人用星之书封印了烬伊。" },
  ];
  /* 坐上椅子以后一句一句出来：每出一句，四周暗一圈，西蒙的眼睛闭上一点。改字只改这里 */
  const LAST = [
    "走到这里，他累了，在椅子上坐了下来。",
    "最后那五年，身边的旧人都不在了。",
    "闲材走了，高尔德走了，一个一个都走在了他前面。",
    "争了一辈子，到最后，他学会了放手。",
    "喜灵来看他。",
    "他把那件百衲衣交给了她。",
    "「还没缝完……你接着缝吧。」",
    "他闭上了眼睛。",
  ];
  const CROWN_LINE = 3; /* 第几句（从 0 数）西蒙把王冠摘下来放在腿上 */
  const XILING_LINE = 4; /* 喜灵走进来 */
  const ROBE_LINE = 5; /* 喜灵接过衣服 */
  const CROWN_X = 4620; /* 走到王位这里戴上王冠 */
  const ENDING = ["西蒙 · 完", "那件衣服到了喜灵手里，还在一直缝下去。"];
  const GAP = 3.8, FIRST = 2.6; /* 每句隔几秒；坐下以后第一句什么时候出来 */
  /* 路边站着的人：until = 西蒙走过这里就不画了 */
  const PEOPLE = [
    { id: "xigong", x: 320, until: 1100 },
    { id: "pulis", x: 760, until: 1100 },
    { id: "gaoerde", x: 1420, until: 1800 },
    { id: "xiancai", x: 2080 },
    { id: "xiling", x: 2180 },
    { id: "gaoerde", x: 2700, away: true }, /* 城门口背过身去 */
    { id: "laogong", x: 4330 },
    { id: "xiling", x: 5450 },
    { id: "gaoerde", x: 6150 },
  ];
  /* 长大、变老：x 到哪里换成哪个样子 */
  const KID = CAST.ximengRobe, ADULT = CAST.ximengAdult;
  let t, shown, people, moved, seq, speed0;
  L.init = (env) => {
    t = 0; shown = []; moved = false; seq = null; speed0 = L.hero && L.hero.stats ? L.hero.stats.speed : null;
    for (const e of EVENTS) e.on = false;
    people = PEOPLE.map((p) => ({ ...p, def: CAST[p.id], rig: {}, anim: Math.random() * 3 }));
    grow(env.P.x);
  };
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);
  const mixHex = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k)).toString(16).padStart(2, "0")).join("");
  function grow(x) {
    const H = L.hero; if (!H) return;
    const k1 = clamp((x - 1500) / 800, 0, 1);   /* 小孩 → 少年 */
    const k2 = clamp((x - 2500) / 250, 0, 1);   /* 少年 → 大人（出逃以后脱下百衲衣、拿起弓） */
    const k3 = clamp((x - 5750) / 1450, 0, 1);  /* 变老：头发变白，人缩一点 */
    H.scale = lerp(lerp(lerp(KID.scale, 0.92, k1), 1, k2), 0.95, k3);
    const adult = k2 >= 0.5;
    H.patched = adult || x < 650 ? undefined : KID.patched; /* 神殿塌下来那天才裹上 */
    H.weapon = adult ? "bow" : undefined;
    H.crown = x >= CROWN_X; /* 登上王位以后一直戴着王冠 */
    const C = adult ? ADULT.colors : x < 650 ? CAST.ximeng.colors : KID.colors;
    Object.assign(H.colors, C);
    if (k3 > 0) H.colors.hair = mixHex(C.hair, "#e2ded6", k3);
  }
  /* 最后一段的时间线：坐下 → 一句一句 → 黑屏结束语 → 过关 */
  const lineAt = (i) => FIRST + i * GAP;
  const blackAt = () => lineAt(LAST.length - 1) + GAP + 0.6;
  const doneAt = () => blackAt() + 2 + 6;
  L.update = (dt, env) => {
    const P = env.P;
    t += dt;
    if (env.S.lvDone) return;
    if (P.x > L.startX + 30) moved = true;
    for (const p of people) p.anim += dt;
    if (seq) {
      seq.t += dt;
      if (L.hero && L.hero.stats) L.hero.stats.speed = 0; /* 坐下了，不再往前走 */
      if (seq.t >= doneAt()) { if (L.hero && L.hero.stats && speed0 != null) L.hero.stats.speed = speed0; env.win(); }
      return;
    }
    grow(P.x);
    for (const e of EVENTS) if (!e.on && P.x >= e.x) { e.on = true; shown.push({ text: e.text, t: 0 }); }
    for (const s of shown) s.t += dt;
    if (shown.length > 3) shown.shift();
    if (P.x >= END) seq = { t: 0, sx: CHAIR - env.cam };
  };
  /* 一把旧摇椅（原点 = 椅子正下方的地面，面朝右）：底下两根弯的摇杆，高靠背往后斜 */
  function drawChair(ctx) {
    ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-24, -6); ctx.quadraticCurveTo(0, 4, 22, -4); ctx.stroke();   /* 摇杆 */
    ctx.strokeStyle = "#5a3e28"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-12, -16); ctx.moveTo(11, -2); ctx.lineTo(11, -16); ctx.stroke(); /* 腿 */
    ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(14, -16); ctx.stroke();                 /* 坐板 */
    ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(-20, -60); ctx.stroke();                 /* 靠背往后斜 */
    ctx.lineWidth = 2; ctx.strokeStyle = "#6a4a30";
    for (let i = 1; i <= 3; i++) { const k = i / 4; ctx.beginPath(); ctx.moveTo(-13 - 7 * k + 1, -16 - 44 * k); ctx.lineTo(-13 - 7 * k + 5, -16 - 44 * k + 3); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-15, -32); ctx.quadraticCurveTo(0, -34, 12, -28); ctx.lineTo(12, -16); ctx.stroke(); /* 扶手 */
    ctx.lineCap = "butt";
  }
  function drawCrown(ctx, x, y, s) { /* 王冠（原点 = 王冠底边中间） */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "#e8c45a"; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, -3); ctx.lineTo(0, -9); ctx.lineTo(4, -3); ctx.lineTo(8, -7); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3d8a5a"; ctx.fillRect(-1.2, -4, 2.5, 2.5);
    ctx.restore();
  }
  /* 坐着的姿势：大腿往前平放，小腿垂下，手搭在膝盖上；k = 0 站着，1 坐好 */
  const sitPose = (k, eyes, up) => { /* up：0 手搭在膝盖上，1 举到头顶（摘王冠） */
    const D = Math.PI / 2, P = sitPose0(k, eyes, D);
    if (up > 0) { P.fa1 = lerp(P.fa1, -1.15, up); P.fa2 = lerp(P.fa2, -1.75, up); P.ba1 = lerp(P.ba1, -1.3, up); P.ba2 = lerp(P.ba2, -1.9, up); }
    return P;
  };
  const sitPose0 = (k, eyes, D) => {
    return { y: 12 * k, lean: lerp(0, 0.1, k), head: lerp(0, 0.08, k) + (1 - eyes) * 0.22,
      fl1: lerp(D - 0.12, 0.05, k), fl2: lerp(D + 0.02, D, k), bl1: lerp(D + 0.14, 0.18, k), bl2: lerp(D + 0.12, D + 0.05, k),
      fa1: lerp(D - 0.2, D - 0.2, k), fa2: lerp(D - 0.75, 0.45, k), ba1: lerp(D + 0.25, D - 0.1, k), ba2: lerp(D + 0.05, 0.55, k) };
  };
  /* 站长跳转：路上每一句、坐上椅子、椅子上的每一句 */
  L.points = [{ name: "开头", x: L.startX }, ...EVENTS.map((e) => ({ name: e.text, x: e.x })), { name: "走到椅子，坐下", seat: -1 }, ...LAST.map((s, i) => ({ name: "椅子上：" + s, seat: i }))];
  L.jump = (pt) => {
    const env = L._env; if (!env) return;
    const P = env.P; moved = true; P.vx = 0;
    if (pt.seat == null) {
      seq = null; if (L.hero && L.hero.stats && speed0 != null) L.hero.stats.speed = speed0;
      P.x = Math.max(L.startX, pt.x - 12);
      for (const e of EVENTS) e.on = e.x < P.x;
      shown = EVENTS.filter((e) => e.on).slice(-2).map((e) => ({ text: e.text, t: 5 }));
      grow(P.x);
    } else {
      P.x = END; grow(END);
      for (const e of EVENTS) e.on = true;
      shown = [];
      seq = { t: pt.seat < 0 ? 0 : Math.max(0, lineAt(pt.seat) - 0.2), sx: env.W / 2 };
    }
  };
  L.debug = () => ({ EVENTS, LAST, END, shown, hero: L.hero, seq, doneAt: doneAt() }); /* 测试用 */

  /* ---------- 各段背景（都按地图坐标画，跟着镜头走） ---------- */
  function drawZone(ctx, env, name, x0, x1) {
    const { W, H, GROUND: G, cam } = env, T = env.S.time;
    const sx0 = x0 - cam, sx1 = x1 - cam;
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, 0, sx1 - sx0, H); ctx.clip();
    const sky = (a, b, c) => { const g = ctx.createLinearGradient(0, 0, 0, G); g.addColorStop(0, a); g.addColorStop(0.7, b); g.addColorStop(1, c); ctx.fillStyle = g; ctx.fillRect(sx0, 0, sx1 - sx0, G); };
    if (name === "cell") { /* 牢房：石墙、高处带栏杆的小窗、火把 */
      sky("#141016", "#1e1a1e", "#2a2420");
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      for (let y = 20; y < G; y += 34) for (let x = x0 - (y / 34 % 2) * 40; x < x1; x += 80) { const px = x - cam; if (px > -90 && px < W + 10) ctx.fillRect(px + 2, y + 2, 76, 30); }
      for (let x = x0 + 300; x < x1 - 100; x += 520) {
        const px = x - cam; if (px < -120 || px > W + 120) continue;
        const mg = ctx.createLinearGradient(px, 60, px + 60, G); mg.addColorStop(0, "rgba(170,190,230,0.22)"); mg.addColorStop(1, "rgba(170,190,230,0)");
        ctx.fillStyle = mg; ctx.beginPath(); ctx.moveTo(px, 70); ctx.lineTo(px + 50, 70); ctx.lineTo(px + 140, G); ctx.lineTo(px + 40, G); ctx.fill();
        ctx.fillStyle = "#3a4458"; ctx.fillRect(px, 60, 50, 36); ctx.fillStyle = "#1a1418";
        for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 12, 60, 4, 36);
      }
      for (let x = x0 + 560; x < x1; x += 520) { /* 火把 */
        const px = x - cam; if (px < -80 || px > W + 80) continue; const f = 0.85 + 0.15 * Math.sin(T * 11 + x);
        const fg = ctx.createRadialGradient(px, G - 120, 4, px, G - 120, 90); fg.addColorStop(0, "rgba(255,170,80,0.3)"); fg.addColorStop(1, "rgba(255,120,40,0)");
        ctx.fillStyle = fg; ctx.fillRect(px - 90, G - 210, 180, 180);
        ctx.fillStyle = "#3a2a1c"; ctx.fillRect(px - 2, G - 118, 4, 24); ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.ellipse(px, G - 124, 5, 10 * f, 0, 0, 7); ctx.fill();
      }
      /* 牢门的栏杆 */
      for (let x = x0 + 120; x < x1; x += 700) { const px = x - cam; if (px < -200 || px > W + 40) continue; ctx.fillStyle = "#2a2a30"; ctx.fillRect(px, G - 150, 160, 8); for (let i = 0; i < 8; i++) ctx.fillRect(px + i * 22, G - 150, 5, 150); }
      ctx.fillStyle = "#231d1a"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
    } else if (name === "city") { /* 新分城：白天，远处宫殿的屋顶、城墙、旗子 */
      sky("#8fb0cf", "#d9c9a6", "#b89a72");
      const bx = -cam * 0.3;
      ctx.fillStyle = "rgba(110,90,80,0.55)";
      for (let i = 0; i < 30; i++) { const x = bx + i * 160; if (x < sx0 - 200 || x > sx1 + 40) continue; const hh = 70 + (i * 37 % 60); ctx.fillRect(x, G - 60 - hh, 120, hh + 60); ctx.beginPath(); ctx.moveTo(x - 14, G - 60 - hh); ctx.lineTo(x + 60, G - 90 - hh); ctx.lineTo(x + 134, G - 60 - hh); ctx.fill(); }
      const px = (x0 + 900) - cam * 1; /* 宫殿 */
      ctx.fillStyle = "#6a4c48"; ctx.fillRect(px - 160, G - 170, 320, 170); ctx.fillStyle = "#7a2f34"; ctx.beginPath(); ctx.moveTo(px - 190, G - 170); ctx.lineTo(px, G - 240); ctx.lineTo(px + 190, G - 170); ctx.fill();
      ctx.fillStyle = "#c9a24c"; ctx.fillRect(px - 4, G - 270, 3, 34); ctx.fillStyle = "#7a2f34"; ctx.fillRect(px - 1, G - 270, 22 + Math.sin(T * 3) * 2, 12);
      ctx.fillStyle = "#4a3428"; ctx.fillRect(px - 30, G - 70, 60, 70);
      ctx.fillStyle = "#9a7c58"; ctx.fillRect(sx0, G, sx1 - sx0, H - G); ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(sx0, G, sx1 - sx0, 2);
    } else if (name === "gate") { /* 城门，夜里 */
      sky("#0a0e1e", "#1a2038", "#28283a");
      ctx.fillStyle = "rgba(230,236,255,0.9)"; ctx.beginPath(); ctx.arc(sx0 + 140 + (-cam * 0.05), 70, 18, 0, 7); ctx.fill();
      const gx = 3330 - cam;
      ctx.fillStyle = "#2a2a38"; ctx.fillRect(sx0, G - 210, Math.max(0, gx - 70 - sx0), 210); ctx.fillRect(gx + 70, G - 210, Math.max(0, sx1 - gx - 70), 210);
      ctx.fillStyle = "#33334a"; ctx.fillRect(gx - 90, G - 250, 180, 50);
      ctx.fillStyle = "#0e0e18"; ctx.beginPath(); ctx.moveTo(gx - 70, G); ctx.lineTo(gx - 70, G - 150); ctx.quadraticCurveTo(gx, G - 200, gx + 70, G - 150); ctx.lineTo(gx + 70, G); ctx.fill();
      ctx.fillStyle = "rgba(255,170,80,0.5)"; ctx.beginPath(); ctx.arc(gx - 82, G - 150, 5, 0, 7); ctx.fill();
      ctx.fillStyle = "#1e1c26"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
    } else if (name === "wild") { /* 城外的荒野，天亮；远处是新修好的第二代大神殿 */
      sky("#3c4a6e", "#e2a27a", "#7a6a52");
      const tx = 4420 - cam * 0.85;
      ctx.fillStyle = "rgba(80,64,70,0.6)"; ctx.fillRect(tx - 120, G - 190, 240, 190); ctx.beginPath(); ctx.moveTo(tx - 150, G - 190); ctx.lineTo(tx, G - 250); ctx.lineTo(tx + 150, G - 190); ctx.fill();
      for (let i = -3; i <= 3; i++) { ctx.fillStyle = "rgba(60,48,54,0.6)"; ctx.fillRect(tx + i * 34 - 6, G - 186, 12, 186); }
      ctx.fillStyle = "rgba(70,80,60,0.8)";
      for (let i = 0; i < 40; i++) { const x = x0 + i * 60 - cam * 0.6; if (x < sx0 - 80 || x > sx1 + 20) continue; ctx.beginPath(); ctx.ellipse(x, G, 70, 26 + (i * 13 % 20), 0, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = "#6a5a40"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
      ctx.fillStyle = "#8a7a52"; for (let x = x0; x < x1; x += 36) { const px = x - cam; if (px > -10 && px < W + 10) ctx.fillRect(px, G - 6 - (x % 5), 2, 6 + (x % 5)); }
    } else if (name === "site") { /* 大神殿工地，黄昏：脚手架和半截神殿 */
      sky("#3b2a4a", "#c9764a", "#5a3826");
      const fx = 700 - cam * 0.5;
      ctx.fillStyle = "rgba(50,30,34,0.75)"; ctx.fillRect(fx - 170, G - 220, 340, 220);
      ctx.beginPath(); ctx.moveTo(fx - 200, G - 220); ctx.lineTo(fx, G - 290); ctx.lineTo(fx + 200, G - 220); ctx.fill();
      ctx.strokeStyle = "rgba(70,46,32,0.8)"; ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) { const x = fx - 250 + i * 20; ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, G - 210); ctx.stroke(); }
      for (let y = G - 40; y > G - 210; y -= 40) { ctx.beginPath(); ctx.moveTo(fx - 252, y); ctx.lineTo(fx - 108, y); ctx.stroke(); }
      for (let x = x0 + 80; x < x1; x += 240) { const px = x - cam * 0.8; if (px < sx0 - 90 || px > sx1 + 20) continue; ctx.fillStyle = "#4a3326"; ctx.fillRect(px, G - 46, 70, 46); ctx.fillStyle = "#5a3e2c"; ctx.fillRect(px + 8, G - 70, 54, 24); }
      ctx.fillStyle = "#3a2a20"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
    } else if (name === "palace") { /* 宫殿：先是凯里的大殿，后来挂上西帝国的绿旗 */
      sky("#2a2a3a", "#6a5a6a", "#4a3a38");
      ctx.fillStyle = "#3a2e34"; ctx.fillRect(sx0, 40, sx1 - sx0, G - 40);
      for (let x = x0 + 100; x < x1; x += 220) {
        const px = x - cam; if (px < -60 || px > W + 60) continue;
        ctx.fillStyle = "#5a4a4a"; ctx.fillRect(px - 16, 40, 32, G - 40); ctx.fillStyle = "#6a5858"; ctx.fillRect(px - 22, G - 14, 44, 14); ctx.fillRect(px - 22, 40, 44, 12);
        ctx.fillStyle = "#7a2f34"; ctx.fillRect(px + 40, 70, 40, 110); ctx.fillStyle = "#c9a24c"; ctx.fillRect(px + 52, 110, 16, 16);
      }
      const tx = 3800 - cam; /* 王座 */
      if (tx > -120 && tx < W + 120) { ctx.fillStyle = "#c9a24c"; ctx.fillRect(tx - 30, G - 90, 60, 90); ctx.fillStyle = "#7a2f34"; ctx.fillRect(tx - 22, G - 60, 44, 40); ctx.fillStyle = "#4a3434"; ctx.fillRect(tx - 60, G - 10, 120, 10); }
      ctx.fillStyle = "#2e2428"; ctx.fillRect(sx0, G, sx1 - sx0, H - G); ctx.fillStyle = "rgba(201,162,76,0.25)"; ctx.fillRect(sx0, G, sx1 - sx0, 3);
    } else if (name === "throne") { /* 登基：西帝国的大殿，绿旗、长地毯、两边跪着的人，尽头是王位 */
      sky("#1e2a22", "#3a4a34", "#2a2a22");
      ctx.fillStyle = "#26302a"; ctx.fillRect(sx0, 30, sx1 - sx0, G - 30);
      for (let x = x0 + 60; x < x1; x += 180) {
        const px = x - cam; if (px < -60 || px > W + 60) continue;
        ctx.fillStyle = "#4a5a48"; ctx.fillRect(px - 14, 30, 28, G - 30); ctx.fillStyle = "#5a6a56"; ctx.fillRect(px - 20, G - 12, 40, 12);
        ctx.fillStyle = "#3d5a3a"; ctx.fillRect(px + 34, 50, 44, 130); ctx.fillStyle = "#c9a24c"; ctx.fillRect(px + 34, 50, 44, 6);
        ctx.beginPath(); ctx.moveTo(px + 34, 180); ctx.lineTo(px + 56, 196); ctx.lineTo(px + 78, 180); ctx.fillStyle = "#3d5a3a"; ctx.fill();
        ctx.fillStyle = "#c9a24c"; ctx.beginPath(); ctx.arc(px + 56, 110, 9, 0, 7); ctx.fill();
      }
      for (let x = x0 + 40; x < x1 - 120; x += 70) { /* 远处跪着的人影 */
        const px = x - cam * 0.92 - (x0 - cam) * 0.0; if (px < -30 || px > W + 30) continue;
        ctx.fillStyle = "rgba(20,26,22,0.85)"; ctx.beginPath(); ctx.ellipse(px, G - 12, 10, 12, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(px + 8, G - 26, 6, 0, 7); ctx.fill();
      }
      const tx = 4650 - cam; /* 王位：台阶上的金椅子，后面有光 */
      if (tx > -200 && tx < W + 200) {
        const lg = ctx.createRadialGradient(tx, G - 80, 10, tx, G - 80, 200); lg.addColorStop(0, "rgba(255,230,160,0.35)"); lg.addColorStop(1, "rgba(255,230,160,0)");
        ctx.fillStyle = lg; ctx.fillRect(tx - 200, G - 280, 400, 280);
        ctx.fillStyle = "#4a4a3a"; ctx.fillRect(tx - 70, G - 12, 140, 12); ctx.fillRect(tx - 50, G - 24, 100, 12);
        ctx.fillStyle = "#c9a24c"; ctx.fillRect(tx - 26, G - 110, 52, 86); ctx.fillStyle = "#3d5a3a"; ctx.fillRect(tx - 18, G - 96, 36, 50);
        ctx.fillStyle = "#e8c45a"; ctx.beginPath(); ctx.moveTo(tx - 26, G - 110); ctx.lineTo(tx - 20, G - 126); ctx.lineTo(tx - 8, G - 114); ctx.lineTo(tx, G - 130); ctx.lineTo(tx + 8, G - 114); ctx.lineTo(tx + 20, G - 126); ctx.lineTo(tx + 26, G - 110); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#1e2420"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
      ctx.fillStyle = "#3d5a3a"; ctx.fillRect(sx0, G, sx1 - sx0, 5); ctx.fillStyle = "rgba(201,162,76,0.5)"; ctx.fillRect(sx0, G + 5, sx1 - sx0, 2); /* 地毯 */
    } else if (name === "valley") { /* 枯荣谷：两边是干裂的山崖 */
      sky("#c9a46a", "#e2b47a", "#a8784a");
      const bx = -cam * 0.4;
      ctx.fillStyle = "rgba(130,84,52,0.8)";
      for (let i = 0; i < 26; i++) { const x = bx + i * 120; if (x < sx0 - 160 || x > sx1 + 40) continue; const hh = 120 + (i * 53 % 90); ctx.beginPath(); ctx.moveTo(x - 20, G); ctx.lineTo(x + 30, G - hh); ctx.lineTo(x + 90, G - hh + 20); ctx.lineTo(x + 140, G); ctx.fill(); }
      ctx.strokeStyle = "rgba(60,36,20,0.5)"; ctx.lineWidth = 1;
      for (let x = x0; x < x1; x += 90) { const px = x - cam; if (px < -20 || px > W + 20) continue; ctx.beginPath(); ctx.moveTo(px, G + 8); ctx.lineTo(px + 14, G + 18); ctx.lineTo(px + 6, G + 30); ctx.stroke(); }
      ctx.fillStyle = "#8a6038"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
      for (let x = x0 + 60; x < x1; x += 300) { const px = x - cam; if (px < -30 || px > W + 30) continue; ctx.fillStyle = "#5a4030"; ctx.fillRect(px - 1, G - 36, 3, 36); ctx.fillRect(px - 10, G - 30, 20, 2); } /* 插在地上的断箭 */
    } else if (name === "coup") { /* 宫变那夜：宫里起了火 */
      sky("#08060e", "#2a1218", "#3a1a1a");
      ctx.fillStyle = "#18121a"; ctx.fillRect(sx0, 60, sx1 - sx0, G - 60);
      for (let x = x0 + 80; x < x1; x += 200) {
        const px = x - cam; if (px < -80 || px > W + 80) continue; const f = 0.7 + 0.3 * Math.sin(T * 8 + x);
        const fg = ctx.createRadialGradient(px, G - 80, 4, px, G - 80, 120); fg.addColorStop(0, "rgba(255,120,50,0.35)"); fg.addColorStop(1, "rgba(255,80,30,0)");
        ctx.fillStyle = fg; ctx.fillRect(px - 120, G - 200, 240, 200);
        ctx.fillStyle = "#ff7a2e"; ctx.beginPath(); ctx.ellipse(px, G - 70, 12, 26 * f, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#2a1e22"; ctx.fillRect(px + 60, 60, 26, G - 60);
      }
      ctx.fillStyle = "rgba(255,200,140,0.5)";
      for (let i = 0; i < 24; i++) { const px = sx0 + ((i * 97 + T * 30) % Math.max(1, sx1 - sx0)), py = G - ((i * 53 + T * 60) % G); ctx.fillRect(px, py, 2, 2); }
      ctx.fillStyle = "#1a1012"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
    } else if (name === "dusk") { /* 最后的黄昏：开阔的草地，天慢慢暗下来，出星星 */
      const k = clamp((env.P.x - 6550) / 700, 0, 1);
      sky(k > 0.5 ? "#1a1a34" : "#4a4a7a", "#e0a070", "#7a6a50");
      ctx.fillStyle = `rgba(10,10,30,${k * 0.45})`; ctx.fillRect(sx0, 0, sx1 - sx0, G);
      ctx.fillStyle = `rgba(255,250,230,${k})`;
      for (let i = 0; i < 40; i++) { const px = sx0 + (i * 137 % Math.max(1, sx1 - sx0)), py = 20 + (i * 71 % 140); ctx.fillRect(px, py, 2, 2); }
      ctx.fillStyle = "rgba(255,210,150,0.8)"; ctx.beginPath(); ctx.arc(sx0 + 300 - (cam - x0) * 0.05, G - 40 + k * 60, 30, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(80,90,60,0.85)";
      for (let i = 0; i < 40; i++) { const x = x0 + i * 70 - cam * 0.6; if (x < sx0 - 80 || x > sx1 + 20) continue; ctx.beginPath(); ctx.ellipse(x, G, 80, 22 + (i * 17 % 18), 0, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = "#5a5a3a"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
      ctx.fillStyle = "#7a7a4a"; for (let x = x0; x < x1; x += 28) { const px = x - cam; if (px > -10 && px < W + 10) ctx.fillRect(px, G - 7 - (x % 6), 2, 7 + (x % 6)); }
    } else { /* 营地：帐篷、篝火、旗子 */
      sky("#2a2238", "#a8584a", "#4a3428");
      for (let x = x0 + 120; x < x1; x += 260) {
        const px = x - cam * 0.9; if (px < sx0 - 120 || px > sx1 + 120) continue;
        ctx.fillStyle = "#5a4a3a"; ctx.beginPath(); ctx.moveTo(px - 60, G); ctx.lineTo(px, G - 80); ctx.lineTo(px + 60, G); ctx.fill();
        ctx.fillStyle = "#2a2018"; ctx.beginPath(); ctx.moveTo(px - 12, G); ctx.lineTo(px, G - 40); ctx.lineTo(px + 12, G); ctx.fill();
      }
      for (let x = x0 + 250; x < x1; x += 520) {
        const px = x - cam; if (px < -100 || px > W + 100) continue; const f = 0.8 + 0.2 * Math.sin(T * 9 + x);
        const fg = ctx.createRadialGradient(px, G - 20, 4, px, G - 20, 110); fg.addColorStop(0, "rgba(255,150,60,0.35)"); fg.addColorStop(1, "rgba(255,100,40,0)");
        ctx.fillStyle = fg; ctx.fillRect(px - 110, G - 130, 220, 140);
        ctx.fillStyle = "#ff8a3a"; ctx.beginPath(); ctx.ellipse(px, G - 14, 10, 16 * f, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#ffd07a"; ctx.beginPath(); ctx.ellipse(px, G - 10, 5, 8 * f, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#3a2a1c"; ctx.fillRect(px - 16, G - 4, 32, 4);
      }
      for (let x = x0 + 400; x < x1; x += 600) { const px = x - cam; if (px < -40 || px > W + 40) continue; ctx.fillStyle = "#3a2a1c"; ctx.fillRect(px, G - 140, 3, 140); ctx.fillStyle = "#3d5a3a"; ctx.fillRect(px + 3, G - 140, 34 + Math.sin(T * 3 + x) * 3, 20); }
      ctx.fillStyle = "#3a2c22"; ctx.fillRect(sx0, G, sx1 - sx0, H - G);
    }
    ctx.restore();
  }
  L.drawBG = (ctx, env) => {
    const { W, H, cam } = env;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    for (const [a, b, n] of ZONES) if (b - cam > -10 && a - cam < W + 10) drawZone(ctx, env, n, a, b);
    /* 两段之间的接缝：一道柔和的暗带 */
    for (const [a] of ZONES) {
      if (!a) continue; const px = a - cam; if (px < -160 || px > W + 160) continue;
      const g = ctx.createLinearGradient(px - 140, 0, px + 140, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, "rgba(0,0,0,0.85)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(px - 140, 0, 280, H);
    }
  };
  L.drawFront = (ctx, env) => {
    const { GROUND: G, cam, W, P } = env;
    if (CHAIR - cam > -60 && CHAIR - cam < W + 60) { ctx.save(); ctx.translate(CHAIR - cam, G); drawChair(ctx); ctx.restore(); }
    for (const p of people) {
      if (p.until && P.x > p.until) continue;
      const x = p.x - cam; if (x < -80 || x > W + 80) continue;
      /* 平常转头看着西蒙；away = 背过身去（城门那夜装作没看见） */
      const face = (P.x < p.x ? -1 : 1) * (p.away ? -1 : 1);
      ctx.save(); ctx.translate(x, G);
      ctx.scale(face * (p.def.scale || 1), p.def.scale || 1);
      const ch = { ...p.def, id: "story-" + p.id, _skin: "smooth" };
      drawRig(ctx, { face, st: "idle", t: 0, anim: p.anim, vx: 0, vy: 0, ground: true, char: ch, belt: false, glow: false }, p.def.colors, p.rig);
      ctx.restore();
    }
  };
  L.drawOver = (ctx, env) => { /* 边上暗一点，像回忆 */
    const { W, H, GROUND: G } = env, g = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.5)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (seq) drawCloseUp(ctx, env);
  };
  /* 镜头推近椅子：自己画一张近景（黄昏、椅子、坐着的西蒙、旁边的喜灵），盖在关卡上面 */
  function drawCloseUp(ctx, env) {
    const { W, H, GROUND: G } = env, T = seq.t;
    const n = LAST.reduce((c, _, i) => c + (T >= lineAt(i) ? 1 : 0), 0);   /* 已经出了几句 */
    const dk = clamp((T - lineAt(Math.max(0, n - 1))) / 1.2, 0, 1), dark = n ? (n - 1 + dk) / LAST.length : 0; /* 四周暗到哪一步 */
    const zk = ease(clamp(T / 2, 0, 1)), Z = lerp(1, clamp(H * 0.5 / 80, 1.8, 3.6), zk);
    const cx = lerp(seq.sx, W / 2, zk), cy = lerp(G, H * 0.84, zk);
    ctx.save(); ctx.globalAlpha = clamp(T / 0.4, 0, 1);
    /* 天：黄昏，越往后越暗 */
    const sk = ctx.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, mixHex("#2a2a50", "#0a0a18", dark)); sk.addColorStop(0.62, mixHex("#e0a070", "#3a2a30", dark)); sk.addColorStop(1, "#2a2a1e");
    ctx.fillStyle = sk; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(255,250,230,${0.3 + dark * 0.7})`; for (let i = 0; i < 50; i++) ctx.fillRect((i * 137) % W, 10 + (i * 71) % Math.max(1, H * 0.5), 2, 2);
    ctx.translate(cx, cy); ctx.scale(Z, Z);
    ctx.fillStyle = mixHex("#5a5a3a", "#2a2a1e", dark); ctx.beginPath(); ctx.ellipse(0, 40, 260, 44, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-400, 0, 800, 200);
    ctx.fillStyle = "#7a7a4a"; for (let x = -200; x < 200; x += 9) ctx.fillRect(x, -4 - ((x * 7) & 3), 1.2, 4 + ((x * 7) & 3));
    /* 摇椅轻轻摇，越到后面摇得越慢 */
    const rock = Math.sin(T * 1.3) * 0.045 * (1 - dark * 0.8);
    ctx.save(); ctx.translate(0, 0); ctx.rotate(rock);
    drawChair(ctx);
    /* 西蒙：先站着，再坐下；第 4 句慢慢把王冠摘下来放在腿上；一句一句眼睛闭上 */
    const H0 = L.hero || CAST.ximengAdult, sitK = ease(clamp((T - 0.6) / 1.2, 0, 1));
    const eyes = n >= LAST.length ? clamp(1 - (T - lineAt(LAST.length - 1)) / 1.5, 0, 1) : lerp(1, 0.25, dark);
    const cT = T - lineAt(CROWN_LINE) - 0.4, ca = clamp(cT / 1.2, 0, 1), cb = clamp((cT - 1.2) / 1.8, 0, 1); /* 举手 → 放下 */
    const up = cb > 0 ? 1 - ease(cb) : ease(ca), crownOn = H0.crown && cb <= 0;
    const sc = H0.scale || 1;
    ctx.save(); ctx.translate(-2, 0); ctx.scale(sc, sc);
    drawRig(ctx, { face: 1, st: "idle", t: 0, anim: t * 0.4, vx: 0, vy: 0, ground: true, char: { ...H0, id: "story-ximeng-old", _skin: "smooth", weapon: undefined, unarmed: true, patched: undefined, crown: crownOn }, belt: false, glow: false, pose: sitPose(sitK, eyes, up), eyes }, H0.colors, closeRig.xm);
    if (H0.crown && cb > 0) { const k = ease(cb); drawCrown(ctx, lerp(10, 10, k), lerp(-77, -18, k), 1); } /* 王冠从头上落到腿上 */
    ctx.restore();
    ctx.restore();
    /* 喜灵：第 5 句从右边走进来，站在椅子旁边；接过衣服以后身上多了百衲衣；比西蒙先暗下去 */
    const xIn = clamp((T - lineAt(XILING_LINE) + 0.4) / 1.6, 0, 1), xOut = clamp((T - lineAt(ROBE_LINE + 1) - 1) / (GAP * 1.2), 0, 1);
    if (xIn > 0 && xOut < 1) {
      const xl = CAST.xiling, robe = n > ROBE_LINE, xx = lerp(130, 54, ease(xIn));
      ctx.save(); ctx.globalAlpha *= xIn < 1 ? clamp(xIn * 2, 0, 1) : 1 - xOut;
      ctx.translate(xx, 0); ctx.scale(-(xl.scale || 1), xl.scale || 1);
      drawRig(ctx, { face: -1, st: xIn < 1 ? "run" : "idle", t: 0, anim: t, vx: xIn < 1 ? -60 : 0, vy: 0, ground: true, char: { ...xl, id: "story-xiling", _skin: "smooth", patched: robe ? CAST.ximengRobe.patched : undefined }, belt: false, glow: false }, xl.colors, closeRig.xl);
      ctx.restore();
    }
    ctx.restore();
    /* 四周变黑：一圈一圈往椅子收 */
    const r1 = Math.max(W, H) * lerp(0.9, 0.12, dark), vg = ctx.createRadialGradient(cx, cy - 30 * Z, r1 * 0.35, cx, cy - 30 * Z, r1);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${0.35 + dark * 0.6})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (dark > 0.5) { ctx.fillStyle = `rgba(0,0,0,${(dark - 0.5) * 0.7})`; ctx.fillRect(0, 0, W, H); }
    const bk = clamp((T - blackAt()) / 2, 0, 1); /* 最后全黑 */
    if (bk > 0) { ctx.fillStyle = `rgba(0,0,0,${bk})`; ctx.fillRect(0, 0, W, H); }
  }
  const closeRig = { xl: {}, xm: {} };
  L.hud = (ctx, env) => {
    const { W, H } = env;
    ctx.textAlign = "center";
    const fs = clamp(W / 26, 15, 22);
    const line = (text, y, a, bold, size) => {
      ctx.font = `${bold ? "bold " : ""}${size || fs}px system-ui,sans-serif`;
      ctx.fillStyle = `rgba(0,0,0,${a * 0.6})`; ctx.fillText(text, W / 2 + 1, y + 1);
      ctx.fillStyle = `rgba(246,236,214,${a})`; ctx.fillText(text, W / 2, y);
    };
    if (seq) { /* 椅子那段：字在上面，最新的最亮；全黑以后出结束语 */
      const T = seq.t, bT = T - blackAt();
      if (bT < 0.8) {
        const on = LAST.map((s, i) => ({ s, i })).filter((o) => T >= lineAt(o.i)), n = on.length, k = bT > 0 ? 1 - bT / 0.8 : 1;
        on.slice(-3).forEach((o, j, arr) => {
          const age = arr.length - 1 - j, a = clamp((T - lineAt(o.i)) / 1, 0, 1) * (age === 0 ? 1 : age === 1 ? 0.4 : 0.15) * k;
          line(o.s, H * 0.2 + 26 + (j - (arr.length - 1)) * (fs + 12), a, age === 0); /* 放在上面，不挡摇杆 */
        });
        if (!n) return;
      } else {
        const a1 = clamp((bT - 2) / 1.2, 0, 1), a2 = clamp((bT - 3.2) / 1.2, 0, 1);
        line(ENDING[0], H * 0.46, a1, true, Math.round(fs * 1.5));
        line(ENDING[1], H * 0.46 + fs * 2.2, a2, false);
      }
      return;
    }
    if (!moved) { ctx.font = "13px system-ui,sans-serif"; ctx.fillStyle = `rgba(243,230,200,${0.55 + 0.3 * Math.sin(t * 3)})`; ctx.fillText("ontouchstart" in window ? "摇杆往右推，往前走" : "按住 D 往前走", W / 2, H * 0.22); }
    /* 最新的一句在下面、最亮；前面的往上淡出 */
    const n = shown.length;
    shown.forEach((s, i) => {
      const age = n - 1 - i, a = clamp(s.t / 0.8, 0, 1) * (age === 0 ? 1 : age === 1 ? 0.4 : 0.15);
      line(s.text, H * 0.2 + 26 + (i - (n - 1)) * (fs + 12), a, age === 0);
    });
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
  "ximeng-life": testable(ximengLife),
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
/* 后面几幕的关卡（story-act3.js ~ story-act8.js）也用这些小工具 */
export { clamp, hash, pushOut, banner, progress, testable, hudPos };
