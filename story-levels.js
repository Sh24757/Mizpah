/* 剧情模式的横版关卡：用不死长夜的引擎（game.js 的 hooks.level）。
   每个关卡是一个函数，返回关卡对象；mem 是同一关重试时一直留着的东西（比如存档点）。
   关卡对象能有：
     length 地图多长  startX 起点  plats 平台 [{ x, w, h, solid }]（h = 离地多高；solid = 两边是实心的，要跳上去，不能穿过去）
     unarmed 不能攻击  noHp 不显示血条（被发现就算失败的关）  deathText 倒下时的话
     init(env) 开始时  update(dt, env) 每帧  drawBG / drawPlat / drawFront / drawOver / hud 画东西
   env 里有：S P W H GROUND WORLD cam input  hurt(伤害, 从哪个 x 打来)  text burst shake win() fail(原因) */
import { drawRig } from "./rig.js?v=1797214437";
import { CAST } from "./story-data.js?v=1797214437";
import { drawPile } from "./story-scenes.js?v=1797214437";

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
function banner(ctx, env, text, sub) {
  const W = env.W;
  ctx.textAlign = "center";
  ctx.font = "bold 15px system-ui,sans-serif"; ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillText(text, W / 2 + 1, 79);
  ctx.fillStyle = "#f3e6c8"; ctx.fillText(text, W / 2, 78);
  if (sub) { ctx.font = "12px system-ui,sans-serif"; ctx.fillStyle = "rgba(243,230,200,0.7)"; ctx.fillText(sub, W / 2, 97); }
}
function progress(ctx, env, k, col) {
  const W = env.W, bw = Math.min(220, W * 0.5), x = W / 2 - bw / 2, y = 106;
  ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(x, y, bw, 5);
  ctx.fillStyle = col; ctx.fillRect(x, y, bw * clamp(k, 0, 1), 5);
}

/* ================= 第一幕：逃出神殿 =================
   身后神殿一路塌过来（左边的黑暗追着你），前面会掉石头（地上先出影子），倒下的柱子要跳过去。 */
function templeEscape() {
  const L = { length: 3500, startX: 300, unarmed: true, deathText: "被埋在了神殿里" };
  const GOAL = L.length - 240;
  L.plats = [
    { x: 700, w: 80, h: 44, solid: true },
    { x: 1080, w: 110, h: 44, solid: true },
    { x: 1420, w: 90, h: 78, solid: true },
    { x: 1700, w: 160, h: 44, solid: true },
    { x: 2150, w: 80, h: 78, solid: true },
    { x: 2500, w: 120, h: 44, solid: true },
    { x: 2850, w: 90, h: 78, solid: true },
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
    if (nextStone <= 0 && P.x < GOAL - 200) {
      nextStone = 0.9 + Math.random() * 0.6;
      const x = P.x + (Math.abs(P.vx) > 40 ? Math.sign(P.vx) * (110 + Math.random() * 260) : (Math.random() - 0.3) * 260);
      stones.push({ x: clamp(x, front + 120, GOAL - 80), t: 0, r: 16 + Math.random() * 10 });
    }
    for (const s of stones) {
      s.t += dt;
      if (s.t >= 0.8 && !s.hit) {
        s.hit = true; env.shake(5); env.burst(s.x, env.GROUND, "#8c7a64", 10, 180);
        if (Math.abs(P.x - s.x) < s.r + 14 && P.y > env.GROUND - 70) env.hurt(8, s.x);
        rubble.push({ x: s.x, r: s.r, life: 6 });
      }
    }
    stones = stones.filter((s) => s.t < 0.85);
    for (const r of rubble) r.life -= dt;
    rubble = rubble.filter((r) => r.life > 0);
    if (P.x >= GOAL) { env.text(P.x, P.y - 110, "逃出来了", "#ffe08a", true); env.win(); }
  };
  L.debug = () => ({ front, stones, GOAL }); /* 测试用 */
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
      const x = s.x - cam, k = s.t / 0.8;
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
    banner(ctx, env, "往门口跑，别回头", env.input && "ontouchstart" in window ? "摇杆往上推跳，可以二段跳；「闪」能冲过去" : "A / D 跑　W 跳（两下二段跳）　I 冲刺");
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
  const L = { length: 3700, startX: 140, unarmed: true, noHp: true };
  const GOAL = 3480;
  L.plats = [
    { x: 1460, w: 120, h: 90 }, { x: 1600, w: 560, h: 170 },
  ];
  const PILES = [{ x: 520, w: 84 }, { x: 905, w: 84 }, { x: 1300, w: 84 }, { x: 2330, w: 84 }, { x: 2660, w: 84 }, { x: 3040, w: 84 }, { x: 3330, w: 84 }];
  const SOLDIERS = () => [
    { x: 720, a: 700, b: 1150, face: 1, sp: 58, wait: 0, mode: "walk" },
    { x: 1880, a: 1880, b: 1880, face: -1, sp: 0, turnT: 2.6, mode: "post" },
    { x: 2460, a: 2440, b: 2840, face: 1, sp: 62, wait: 0.5, mode: "walk" },
    { x: 3220, a: 2960, b: 3260, face: -1, sp: 50, wait: 0, mode: "walk" },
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
    if (d > RANGE || dx * s.face <= 0) return false;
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
  L.debug = () => ({ sol, alert, hidden, sees, PILES, GOAL }); /* 测试用 */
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
      const cg = ctx.createRadialGradient(cx, oy, 6, cx, oy, RANGE);
      const hot = seenBy === s ? 0.32 : 0.18; cg.addColorStop(0, `rgba(255,190,110,${hot})`); cg.addColorStop(1, "rgba(255,150,60,0)");
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(cx, oy);
      const a0 = s.face > 0 ? -HALF : Math.PI + HALF, a1 = s.face > 0 ? HALF : Math.PI - HALF;
      ctx.arc(cx, oy, RANGE, Math.min(a0, a1), Math.max(a0, a1)); ctx.closePath(); ctx.fill();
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
    banner(ctx, env, "找父亲：别被火把照到", hidden ? "藏好了。等士兵走开再出来" : "躲进石料堆后面，或者从脚手架上面过去");
    progress(ctx, env, (env.P.x - 140) / (GOAL - 140), "#ffb36b");
    if (alert > 0) { const W = env.W, bw = Math.min(160, W * 0.4); ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(W / 2 - bw / 2, 118, bw, 6); ctx.fillStyle = "#ff6b5a"; ctx.fillRect(W / 2 - bw / 2, 118, bw * alert, 6); }
  };
  return L;
}
const soldierChar = { ...CAST.soldier, id: "story-soldier", _skin: "smooth" };

export const LEVELS = {
  "temple-escape": templeEscape,
  "site-hide": siteHide,
};

/* 关卡里玩家用的角色：十二岁的西蒙，没有弓、不能攻击，只能跑、跳、闪 */
export function storyHero(def, hp) {
  return {
    id: "story-ximeng", name: def.name, title: "", look: def.look, scale: def.scale, unarmed: true, belt: def.belt, patched: def.patched,
    colors: def.colors, _skin: "smooth", style: "swift", noAutoHeavy: true, noRegen: true, grudge: null,
    stats: { hp, atk: 1, speed: 205, jump: 540 },
    skill: { name: "" }, energy: { hit: 0, heavy: 0 },
  };
}
