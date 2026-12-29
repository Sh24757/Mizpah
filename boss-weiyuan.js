// 伪源：不死长夜时代的 Boss（第一纪元）。
// 设定：刘魏按字面重造了源（源＝存在），造出一个“有存在、无灵”的假源。它的身体是月恩的肉——不朽、不坏；
// 五十年来吃过宴席的人，每一个都是它身体的一块，399 年一夜之间同时转化。刘魏自己吃下去当了根，
// 原来的意识消失，只剩一点他的记忆。最后是圣贤用分裂花把不朽从它身上分出去，它才能被打败。
//
// 打法（都从设定来）：
// - 宴肉：场上长着几块“宴肉”，用连接花的细丝连着伪源。连着的时候伪源一直续生（回血），先砍断它们。
// - 不朽：血量掉到一半，伪源变成不朽，砍不动。场上会长出一朵分裂花，拿到花再砍它一刀，
//   就把不朽分出去一阵子（这段时间能打，它还会僵一下）。不朽回来就再去拿下一朵。
// - 招式：肉潮（贴地往两边推的肉浪，跳过去）、续生之臂（齐腰横扫，跳过去或闪避）、
//   宴客（叫两个不死者出来）、吐肉（抛物线砸过来，躲在平台上也会被砸，能砍掉）、
//   长夜（不朽之后才有：天黑下来，连接花在你脚下一朵朵开，平台上也会开）。
//
// 这个文件只管伪源自己；游戏那边（game.js）把要用的东西用 G 传进来。以后做暴食之王可以照这个样子再写一个。

export const WEIYUAN = {
  name: "伪源", title: "有存在、无灵的假源",
  w: 150, h: 190, hp: 2600, sp: 34, dmg: 14, range: 0, wind: 0.9, atk: 0.3, rec: 1.3, col: "#e9dcb8", armor: 999,
  feastHp: 70,          // 一块宴肉的血
  feastMax: 3,          // 场上最多几块
  feastEvery: 11,       // 几秒长回一块
  regen: 0.009,         // 每块宴肉每秒给伪源回 0.9% 最大生命
  mortalFor: 6,         // 分裂花分走不朽后，能打几秒
  split: 0.05           // 分裂那一刀额外扣 5% 最大生命
};

export function weiyuanBoss(G) {
  const { S, p, text, burst, hurtPlayer, rand, clamp, spawnFoe } = G;
  const GR = () => G.ground(), WD = () => G.world();
  const hurt = (d, x, why) => { const P = p(), h0 = P.hp; hurtPlayer(d, x); const lost = h0 - P.hp; if (lost > 0) { const D = (S().dbgHurt ||= {}); D[why] = (D[why] || 0) + lost; } }; // 记一下是哪招打的（调平衡用）

  function spawn(x) {
    const B = WEIYUAN, n = S().night;
    const f = {
      type: "boss", kind: "weiyuan", x, y: GR(), vx: 0, vy: 0, face: -1, st: "walk", t: 0, hitT: 0, stun: 0, poise: 999, ground: true, wob: 0,
      plan: null, phase: 1, immortal: false, mortalT: 0, regenAcc: 0, feastT: 4, flowerT: 0, nightT: 0, haz: [], fired: 0,
      w: B.w, h: B.h, sp: B.sp, range: 0, wind: B.wind, atk: B.atk, rec: B.rec, col: B.col, armor: 999,
      hp: Math.round(B.hp * G.hpScale()), dmg: Math.round(B.dmg * G.dmgScale())
    };
    f.maxHp = f.hp;
    S().foes.push(f);
    text(x, GR() - 230, "伪源 降临", "#f3e2a8", true); S().shake = 14; S().flash = 0.25;
    // 开场三块宴肉，分在两边
    for (const dx of [-420, 380, 760]) addFeast(f, clamp(x + dx, 60, WD() - 60));
    return f;
  }

  function addFeast(boss, x) {
    const n = S().foes.filter((g) => g.kind === "feast" && g.st !== "dead").length;
    if (n >= WEIYUAN.feastMax) return;
    const g = spawnFoe("feast", x);
    g.kind = "feast"; g.boss = boss; g.hp = g.maxHp = Math.round(WEIYUAN.feastHp * (G.feastScale || G.hpScale)()); g.grow = 0;
    burst(x, GR() - 20, "#f0d9a0", 14, 180);
  }
  const feasts = () => S().foes.filter((g) => g.kind === "feast" && g.st !== "dead");

  // 被打之前问一下：不朽的时候砍不动（拿着分裂花的那一刀例外）。返回 true = 这一下被挡掉了
  function blockHit(f) {
    if (f.kind !== "weiyuan" || !f.immortal || f.mortalT > 0) return false;
    const P = p();
    if (P.flower) { // 分裂花：把不朽分出去
      P.flower = false; f.mortalT = WEIYUAN.mortalFor; f.st = "hurt"; f.stun = 1.4; f.plan = null; f.haz = f.haz.filter((h) => h.kind === "wave");
      S().slow = 0.6; S().flash = 0.35; S().shake = 14;
      text(f.x, f.y - f.h - 50, "分裂 · 不朽被分走了", "#ffe9a8", true);
      burst(f.x, f.y - f.h * 0.6, "#fff4c8", 40, 380, 0);
      const cut = Math.round(f.maxHp * WEIYUAN.split); f.hp -= cut; G.num(f.x, f.y - f.h - 24, cut, "hit");
      return false; // 这一刀照常算伤害
    }
    if (f.hitT <= 0) { text(f.x + rand(-20, 20), f.y - f.h - 20, "不朽", "#f3e2a8"); burst(f.x, f.y - f.h * 0.6, "#f3e2a8", 6, 140, 0); }
    f.hitT = 0.12;
    return true;
  }

  function ai(f, dt, dx, adx) {
    const P = p(), st = S();
    // 续生：每块连着的宴肉都给它回血
    const fs = feasts();
    // 第二阶段回得慢一半，而且最多回到一半血（打掉的进度不会被整个回满）
    const cap = f.maxHp * (f.phase === 2 ? 0.5 : 1);
    if (fs.length && f.hp < cap) { f.regenAcc += f.maxHp * WEIYUAN.regen * (G.regenK ? G.regenK() : 1) * fs.length * (f.phase === 2 ? 0.5 : 1) * dt; if (f.regenAcc >= 1) { const r = Math.floor(f.regenAcc); f.regenAcc -= r; f.hp = Math.min(cap, f.hp + r); G.foeHeal(f, r); } }
    // 宴肉慢慢长回来
    f.feastT -= dt;
    if (f.feastT <= 0) { f.feastT = WEIYUAN.feastEvery * (f.phase === 2 ? 0.8 : 1); const side = Math.random() < 0.5 ? -1 : 1; addFeast(f, clamp(f.x + side * rand(300, 700), 60, WD() - 60)); }
    // 一半血：变成不朽
    if (f.phase === 1 && f.hp < f.maxHp * 0.5) {
      f.phase = 2; f.immortal = true; f.flowerT = 1.2; f.plan = null; f.st = "rec"; f.t = 0;
      text(f.x, f.y - f.h - 60, "不朽", "#fff0b8", true); text(P.x, P.y - 160, "找到分裂花，拿着它砍伪源", "#ffe9a8", true);
      st.shake = 16; st.flash = 0.4; burst(f.x, f.y - f.h / 2, "#fff0b8", 50, 400, 0);
    }
    if (f.phase === 2) {
      if (f.mortalT > 0) { f.mortalT -= dt; if (f.mortalT <= 0) { text(f.x, f.y - f.h - 40, "不朽回来了", "#f3e2a8", true); f.flowerT = 1.5; } }
      if (f.mortalT <= 0 && !P.flower && !st.flowerAt) { f.flowerT -= dt; if (f.flowerT <= 0) placeFlower(f); }
    }
    // 分裂花：碰到就拿上
    if (st.flowerAt) {
      const fl = st.flowerAt; fl.t += dt;
      if (Math.abs(P.x - fl.x) < 34 && P.y > fl.y - 80 && P.y < fl.y + 40) { P.flower = true; st.flowerAt = null; text(P.x, P.y - 130, "拿到分裂花", "#fff4c8", true); burst(P.x, P.y - 60, "#fff4c8", 20, 220, 0); }
    }
    if (f.phase === 1) f.mortalT = 0;
    // 长夜（第二阶段）
    if (f.nightT > 0) f.nightT -= dt;

    updateHaz(f, dt);

    f.face = Math.sign(dx) || f.face;
    if (f.sealT > 0) { // 被破魔：只能慢慢挪
      f.plan = null; f.st = "walk"; f.vx = adx > 120 ? f.face * f.sp : 0; touch(f); return;
    }
    const fast = f.phase === 2 ? 1.25 : 1;
    if (f.st === "hurt") { f.vx = 0; f.stun -= dt; if (f.stun <= 0) { f.st = "rec"; f.t = 0; } touch(f); return; }
    if (!f.plan && f.st !== "rec") {
      const pool = ["wave", "arm", "arm", "wave", "guest", "spit"];
      if (P.y < GR() - 40) pool.push("spit", "spit", "spit"); // 站在平台上：多吐肉块（不然躲在平台上就打不到了）
      if (f.phase === 2 && f.nightT <= 0) pool.push("night", "night");
      if (adx > 520) pool.push("wave", "guest");
      f.plan = pool[Math.floor(Math.random() * pool.length)];
      if (f.plan === "guest" && st.foes.filter((g) => g.st !== "dead" && !g.kind).length >= 3) f.plan = "wave";
      f.st = "wind"; f.t = 0; f.fired = 0;
    }
    if (f.st === "walk") { f.vx = adx > 160 ? f.face * f.sp : 0; }
    else if (f.st === "wind") {
      f.vx = 0;
      const wt = { wave: 0.8, arm: 0.75, guest: 0.6, night: 0.7, spit: 0.6 }[f.plan] / fast;
      if (f.plan === "arm" && !f.armDir) f.armDir = f.face;
      if (f.t > wt) { f.st = "atk"; f.t = 0; }
    } else if (f.st === "atk") {
      if (f.plan === "wave" && !f.fired) { // 肉潮：往两边推出贴地的肉浪
        f.fired = 1; st.shake = 10; burst(f.x, GR(), "#e9dcb8", 26, 300);
        if (Math.abs(P.x - f.x) < f.w * 0.7 && P.y > GR() - 60) hurt(Math.round(f.dmg * 0.7), f.x, "砸地"); // 砸地：贴得太近会被拍到
        for (const d of [-1, 1]) f.haz.push({ kind: "wave", x: f.x + d * f.w * 0.45, dir: d, sp: 320 * fast, life: 2.6, hit: false });
        if (f.phase === 2) for (const d of [-1, 1]) f.haz.push({ kind: "wave", x: f.x + d * f.w * 0.45, dir: d, sp: 300, life: 3.2, hit: false, delay: 0.65 }); // 第二阶段：隔一下再来一道
      }
      if (f.plan === "arm" && !f.fired) { // 续生之臂：齐胸横扫一大段
        f.fired = 1; const d = f.armDir || f.face; f.armDir = 0;
        f.haz.push({ kind: "arm", x: f.x, dir: d, len: 0, max: 560, y: GR() - 40, life: 0.4, hit: false }); // 齐腰扫过来：单跳跳得过，闪避也行
        st.shake = 8;
      }
      if (f.plan === "spit" && f.t > f.fired * 0.32 && f.fired < (f.phase === 2 ? 4 : 3)) { // 吐肉：一块块抛物线砸过去，能砍掉
        f.fired++; const ox = f.x + f.face * 30, oy = f.y - f.h * 0.75, T = 0.9 + Math.random() * 0.25, tx = P.x + (P.vx || 0) * 0.3 + rand(-40, 40), ty = P.y - 30;
        st.shots.push({ x: ox, y: oy, vx: (tx - ox) / T, vy: (ty - oy - 0.5 * 900 * T * T) / T, g: 900, life: 3, dmg: Math.round(f.dmg * 0.75), flesh: true });
      }
      if (f.plan === "guest" && !f.fired) { // 宴客：两个吃过宴席的人爬出来
        f.fired = 1; text(f.x, f.y - f.h - 40, "宴客", "#d8c9a0");
        for (const d of [-1, 1]) { const g = spawnFoe(Math.random() < 0.3 ? "runner" : "walker", clamp(f.x + d * rand(120, 220), 40, WD() - 40)); g.y = GR(); g.free = true; /* 叫出来的：老街区里不给源晶、不算进度 */ burst(g.x, GR() - 10, "#9fbfa8", 10, 160); }
      }
      if (f.plan === "night") { // 长夜：天黑，连接花在脚下开
        if (!f.fired) { f.fired = 1; f.nightT = 6; text(f.x, f.y - f.h - 40, "长夜", "#cdbfff", true); }
        if (f.t > 0.4 + (f.fired - 1) * 0.7 && f.fired <= 5) { f.fired++; f.haz.push({ kind: "bloom", x: P.x + P.vx * 0.25, y: P.ground ? P.y : GR(), warn: 0.75, life: 1.1, hit: false }); }
      }
      const dur = { wave: 0.8, arm: 0.6, guest: 0.6, night: 4.2, spit: 1.4 }[f.plan] || 0.6;
      if (f.t > dur) { f.st = "rec"; f.t = 0; }
    } else if (f.st === "rec") {
      f.vx = 0;
      if (f.t > f.rec / fast) { f.st = "walk"; f.t = 0; f.plan = null; }
    }
    touch(f);
  }

  function touch() {} // 平时贴着它不掉血（近战要站在它身边砍），只有砸地那一下近身会被拍到

  function placeFlower(f) {
    const st = S(), P = p();
    // 花开在离伪源远一点的地方；有平台就常开在平台上，得跳上去拿
    const plats = st.plats.filter((pl) => Math.abs(pl.x + pl.w / 2 - f.x) > 260);
    let x, y;
    if (plats.length && Math.random() < 0.6) { const pl = plats[Math.floor(Math.random() * plats.length)]; x = pl.x + pl.w / 2; y = GR() - pl.h; }
    else { const side = P.x < f.x ? -1 : 1; x = clamp(f.x + side * rand(380, 620), 60, WD() - 60); y = GR(); }
    st.flowerAt = { x, y, t: 0 };
    text(x, y - 70, "分裂花", "#fff4c8", true);
  }

  function updateHaz(f, dt) {
    const P = p();
    for (const h of f.haz) {
      h.life -= dt;
      if (h.delay > 0) { h.delay -= dt; h.life += dt; continue; }
      if (h.kind === "wave") {
        h.x += h.dir * h.sp * dt;
        if (!h.hit && Math.abs(P.x - h.x) < 34 && P.y > GR() - 46) { h.hit = true; hurt(Math.round(f.dmg * 0.8), h.x - h.dir * 40, "肉潮"); }
        if (Math.random() < 0.5) burst(h.x, GR() - 4, "#e9dcb8", 1, 90);
      } else if (h.kind === "arm") {
        h.len = Math.min(h.max, h.len + 2600 * dt);
        const x0 = Math.min(h.x, h.x + h.dir * h.len), x1 = Math.max(h.x, h.x + h.dir * h.len);
        if (!h.hit && P.x > x0 && P.x < x1 && P.y > h.y - 22 && P.y - 70 < h.y + 22) { h.hit = true; hurt(f.dmg, h.x, "续生之臂"); }
      } else if (h.kind === "bloom") {
        h.warn -= dt;
        if (h.warn <= 0 && !h.hit) { h.hit = true; S().shake = Math.max(S().shake, 5); burst(h.x, h.y - 20, "#f6e6ff", 16, 240); if (Math.abs(P.x - h.x) < 44 && P.y > h.y - 120 && P.y < h.y + 10) hurt(Math.round(f.dmg * 0.9), h.x, "连接花"); }
      }
    }
    f.haz = f.haz.filter((h) => h.life > 0 && (h.kind !== "wave" || (h.x > 0 && h.x < WD())));
  }

  function onDeath(f) {
    const st = S();
    for (const g of feasts()) { g.hp = 0; G.kill(g); }
    for (const g of st.foes) if (g.st !== "dead" && !g.kind && g.type !== "boss") { g.hp = 0; G.kill(g); } // 根断了，宴客也倒下
    st.flowerAt = null; p().flower = false; f.haz = [];
    text(f.x, f.y - f.h - 60, "不朽已被分走", "#fff0b8", true);
  }

  // ---------- 画 ----------
  // 画在敌人那一层之前：连接花的细丝、宴肉之间的线、危险区、分裂花
  function drawUnder(ctx, cam, time) {
    const st = S(), f = st.foes.find((g) => g.kind === "weiyuan" && g.st !== "dead");
    if (f) {
      for (const g of feasts()) { // 连接花的丝
        const x0 = f.x - cam, y0 = f.y - f.h * 0.55, x1 = g.x - cam, y1 = g.y - 30;
        ctx.save(); ctx.strokeStyle = "rgba(246,230,190,0.45)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -time * 40;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 90, x1, y1); ctx.stroke(); ctx.setLineDash([]);
        for (let i = 1; i < 4; i++) { const t = i / 4, mx = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * (x0 + x1) / 2 + t * t * x1, my = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (Math.min(y0, y1) - 90) + t * t * y1; flower(ctx, mx, my, 4, "#f6e6ff", time + i); }
        ctx.restore();
      }
      for (const h of f.haz) {
        if (h.delay > 0) continue;
        if (h.kind === "wave") {
          const x = h.x - cam; ctx.save(); ctx.fillStyle = "#d9c79c";
          ctx.beginPath(); ctx.moveTo(x - h.dir * 50, GR()); ctx.quadraticCurveTo(x - h.dir * 10, GR() - 52, x + h.dir * 24, GR()); ctx.fill();
          ctx.fillStyle = "#b8a37a"; ctx.beginPath(); ctx.arc(x - h.dir * 8, GR() - 22, 9, 0, 7); ctx.fill(); ctx.restore();
        } else if (h.kind === "arm") {
          const x0 = h.x - cam, x1 = x0 + h.dir * h.len; ctx.save();
          ctx.strokeStyle = "#e9dcb8"; ctx.lineWidth = 20; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, h.y); ctx.lineTo(x1, h.y); ctx.stroke();
          ctx.strokeStyle = "#c4ad80"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, h.y + 4); ctx.lineTo(x1, h.y + 4); ctx.stroke();
          ctx.fillStyle = "#f6ecd0"; ctx.beginPath(); ctx.arc(x1, h.y, 16, 0, 7); ctx.fill(); ctx.restore();
        } else if (h.kind === "bloom") {
          const x = h.x - cam, gy = h.y || GR(); ctx.save();
          if (h.warn > 0) { ctx.strokeStyle = `rgba(246,230,255,${0.4 + Math.sin(time * 20) * 0.3})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, gy, 44, 9, 0, 0, 7); ctx.stroke(); flower(ctx, x, gy - 4, 6, "#f6e6ff", time); }
          else { const k = Math.min(1, (1.1 - h.life) * 6); ctx.fillStyle = "rgba(246,230,255,0.85)"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 16 - 7, gy); ctx.lineTo(x + i * 16, gy - (90 - Math.abs(i) * 22) * k); ctx.lineTo(x + i * 16 + 7, gy); ctx.fill(); } flower(ctx, x, gy - 90 * k, 12, "#ffffff", time); }
          ctx.restore();
        }
      }
      if (p().flower) { const bx = f.x - cam; if (bx < 20 || bx > G.width() - 20) { ctx.save(); ctx.fillStyle = "#fff4c8"; ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; ctx.fillText(bx < 20 ? "← 伪源" : "伪源 →", bx < 20 ? 50 : G.width() - 50, GR() - 120); ctx.restore(); } } // 拿着花：告诉你伪源在哪边
      // 不朽的时候：画一张提示，怎么打
      if (f.phase === 2 && f.mortalT <= 0 && !p().flower && st.flowerAt) {
        const fl = st.flowerAt, x = fl.x - cam;
        ctx.save(); ctx.fillStyle = "rgba(255,244,200,0.9)"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center";
        if (x < 30 || x > G.width() - 30) { const ax = clamp(x, 30, G.width() - 30); ctx.fillText(x < 30 ? "← 分裂花" : "分裂花 →", ax + (x < 30 ? 30 : -30), fl.y - 40); }
        ctx.restore();
      }
    }
    if (st.flowerAt) { const fl = st.flowerAt, x = fl.x - cam, bob = Math.sin(fl.t * 3) * 4;
      ctx.save(); const g = ctx.createRadialGradient(x, fl.y - 30 + bob, 2, x, fl.y - 30 + bob, 46); g.addColorStop(0, "rgba(255,244,200,0.55)"); g.addColorStop(1, "rgba(255,244,200,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, fl.y - 30 + bob, 46, 0, 7); ctx.fill();
      ctx.strokeStyle = "#7fa36a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, fl.y); ctx.quadraticCurveTo(x + 6, fl.y - 16, x, fl.y - 28 + bob); ctx.stroke();
      flower(ctx, x, fl.y - 32 + bob, 12, "#fff4c8", fl.t, true); ctx.restore(); }
  }

  // 花：五瓣，裂开的那种（分裂花瓣分成两半）
  function flower(ctx, x, y, r, col, t, split) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.6); ctx.fillStyle = col;
    for (let i = 0; i < 5; i++) { ctx.rotate(Math.PI * 2 / 5); ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r * 0.38, r * 0.62, 0, 0, 7); ctx.fill();
      if (split) { ctx.strokeStyle = "#e7c36a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -r * 0.15); ctx.lineTo(0, -r * 1.25); ctx.stroke(); } }
    ctx.fillStyle = split ? "#e7c36a" : "#d8b8ff"; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 7); ctx.fill(); ctx.restore();
  }

  // 伪源的身体：一大团苍白发亮的肉（月恩的肉，不坏），上面长出一个空壳一样的上半身（刘魏剩下的那一点）
  function drawBody(ctx, f, time) {
    const hit = f.hitT > 0, warn = f.st === "wind", imm = f.immortal && f.mortalT <= 0;
    const flesh = hit ? "#f6eedb" : warn && Math.sin(time * 30) > 0 ? "#e0a990" : "#d6c194", dark = "#7a6442", shade = "#9c8358";
    const br = Math.sin(time * 1.6) * 4;
    // 不朽的光
    const og = ctx.createRadialGradient(0, -90, 20, 0, -90, 170);
    og.addColorStop(0, imm ? "rgba(255,240,180,0.45)" : "rgba(246,230,190,0.18)"); og.addColorStop(1, "rgba(246,230,190,0)");
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, -90, 170, 0, 7); ctx.fill();
    // 肉团：几块叠起来，慢慢起伏
    const blobs = [[-50, -34, 46], [44, -30, 48], [0, -60, 62], [-30, -96, 40], [34, -92, 38], [-70, -14, 26], [72, -12, 28]];
    ctx.fillStyle = shade; for (const [bx, by, r] of blobs) { ctx.beginPath(); ctx.arc(bx + 3, by + 5 + br * 0.3, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = flesh; for (const [bx, by, r] of blobs) { ctx.beginPath(); ctx.arc(bx, by + br * (by / -100), r * (1 + Math.sin(time * 2 + bx) * 0.03), 0, 7); ctx.fill(); }
    // 肉上的纹路和一张张被吃进去的脸（吃过宴席的人）
    ctx.strokeStyle = dark; ctx.lineWidth = 2;
    for (const [bx, by, r] of blobs.slice(0, 5)) { ctx.beginPath(); ctx.arc(bx, by, r * 0.62, 0.4, 2.2); ctx.stroke(); }
    for (const [fx, fy] of [[-46, -40], [42, -36], [-6, -24], [20, -70], [-34, -78]]) { ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(fx - 4, fy, 2.2, 3, 0, 0, 7); ctx.ellipse(fx + 4, fy, 2.2, 3, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(fx, fy + 7, 3, 2, 0, 0, 7); ctx.fill(); }
    // 上半身：瘦长、没有眼睛（有存在，无灵）
    const sy = -130 + br;
    ctx.fillStyle = flesh; ctx.beginPath(); ctx.moveTo(-26, sy + 30); ctx.quadraticCurveTo(-30, sy - 20, -14, sy - 40); ctx.lineTo(14, sy - 40); ctx.quadraticCurveTo(30, sy - 20, 26, sy + 30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, sy - 34); ctx.lineTo(0, sy + 20); ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-14, sy - 22 + i * 9); ctx.quadraticCurveTo(0, sy - 18 + i * 9, 14, sy - 22 + i * 9); ctx.stroke(); }
    // 长手臂垂进肉里
    ctx.strokeStyle = flesh; ctx.lineWidth = 9; ctx.lineCap = "round";
    const sw = warn ? -0.9 : Math.sin(time * 1.3) * 0.15;
    ctx.beginPath(); ctx.moveTo(-22, sy - 30); ctx.quadraticCurveTo(-60, sy + sw * 40, -64, sy + 50); ctx.moveTo(22, sy - 30); ctx.quadraticCurveTo(60 + sw * 30, sy - 10 + sw * 50, 70, sy + 46 + sw * 30); ctx.stroke();
    // 头：光滑的蛋形，眼窝是空的
    ctx.fillStyle = flesh; ctx.beginPath(); ctx.ellipse(0, sy - 58, 17, 21, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#3a2f24"; ctx.beginPath(); ctx.ellipse(-6, sy - 60, 4, 6, 0, 0, 7); ctx.ellipse(6, sy - 60, 4, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-5, sy - 47); ctx.lineTo(5, sy - 47); ctx.stroke();
    // 头顶一圈像月亮的光环（月恩的肉）
    ctx.strokeStyle = imm ? "#fff0b8" : "rgba(246,230,190,0.7)"; ctx.lineWidth = imm ? 3 : 2; ctx.shadowColor = "#fff0b8"; ctx.shadowBlur = imm ? 16 : 6;
    ctx.beginPath(); ctx.arc(0, sy - 60, 30, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.shadowBlur = 0;
    // 身上开着连接花
    for (const [fx, fy, r] of [[-60, -58, 6], [58, -56, 5], [10, -100, 5], [-20, -16, 4]]) flower(ctx, fx, fy + br * 0.3, r, "#f6e6ff", time + fx);
  }

  function drawFeast(ctx, g, time) { // 宴肉：一块长在地上的肉，上面开着连接花
    const hit = g.hitT > 0, k = Math.min(1, (g.grow = (g.grow || 0) + 0.03));
    ctx.save(); ctx.scale(k, k);
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.ellipse(0, 2, 28, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = hit ? "#fff" : "#a8916a"; ctx.beginPath(); ctx.ellipse(2, -16, 26, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = hit ? "#fff" : "#e9dcb8"; ctx.beginPath(); ctx.ellipse(0, -20, 24, 18 + Math.sin(time * 3 + g.x) * 1.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#ead9b0"; ctx.beginPath(); ctx.arc(-8, -32, 9, 0, 7); ctx.arc(9, -30, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = "#c4ad80"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -18, 12, 0.3, 2.6); ctx.stroke();
    ctx.restore();
    flower(ctx, 0, -46 * k, 7, "#f6e6ff", time, false);
  }

  // 最上面一层：长夜的黑
  function drawOver(ctx, cam, time, W, H) {
    const P = p();
    if (P.flower) flower(ctx, P.x - cam, P.y - 118 + Math.sin(time * 4) * 3, 10, "#fff4c8", time, true); // 拿着分裂花：花在头顶
    const f = S().foes.find((g) => g.kind === "weiyuan" && g.st !== "dead");
    if (!f || f.nightT <= 0) return;
    const a = Math.min(1, f.nightT, (6 - f.nightT) * 2) * 0.86;
    const x = P.x - cam, y = P.y - 50;
    const g = ctx.createRadialGradient(x, y, 70, x, y, 260);
    g.addColorStop(0, "rgba(6,4,14,0)"); g.addColorStop(1, `rgba(6,4,14,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function hud(f) {
    const n = feasts().length;
    const st = f.phase === 2 ? (f.mortalT > 0 ? `不朽已分走 ${Math.ceil(f.mortalT)} 秒` : p().flower ? "拿着分裂花：砍它！" : "不朽 · 去拿分裂花") : "";
    return { name: "伪源", sub: [n ? `续生 ×${n}（砍断宴肉）` : "", st].filter(Boolean).join(" · "), col: f.immortal && f.mortalT <= 0 ? "#f3e2a8" : "#d9c79c" };
  }

  return { spawn, ai, blockHit, onDeath, drawUnder, drawOver, drawBody, drawFeast, hud };
}

