// 小游戏《星夜滑翔》：在弥斯迦的夜空里自由滑翔，拾取星光与源晶碎片，躲开暗影弹幕和裂隙。
import { h, toast } from "./util.js?v=1798262786";
import { sfx } from "./sfx.js?v=1798262786";
import { miniPrep, miniRevive, AID } from "./gem-aid.js?v=1798262786";
import { miniPause, miniBack, bestNote, fingerOnly } from "./mini-shell.js?v=1798262786";
import { trailPicker, myTrail, refreshLooks } from "./looks.js?v=1798262786";

export const meta = {
  id: "glide",
  name: "星夜滑翔",
  brief: "夜空里拾星躲弹", /* 大厅卡片用的短介绍，和首页封面那句一样；desc 只在游戏页显示 */
  desc: "在弥斯迦的夜空里自由滑翔，拾取星光与源晶碎片，躲开暗影弹幕和裂隙。连着拾取会叠连击。",
  icon: "✧"
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GEM_STEP = 220, GEM_MAX = 18, GEM_DAY = 36; /* 多少分换 1 源晶、一局最多几个、一天最多几个 */
const RING_WARN = 0.5, RING_FAR = 110; /* 圆环弹散开前先闪多久（秒）、离人至少多远（像素） */
const rand = (a, b) => a + Math.random() * (b - a);
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

export function create(root, { onScore, api, getBest = () => 0 } = {}) {
  const canvas = h("canvas", { "aria-label": "星夜滑翔" });
  const hearts = h("div", { class: "hearts" });
  const sc = h("div", { class: "sc" });
  const overlay = h("div", { class: "overlay" });
  const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const hold = miniPause({ overlay, live: () => started && !dead, info: () => `现在 ${S.score} 分`, onHold: () => releaseAll(), onQuit: () => endRun("滑翔结束") });
  root.append(h("div", { class: "stage mini glide" + (touch ? " touch" : "") }, canvas,
    h("div", { class: "hud" }, hearts, h("div", { class: "gl-right" }, sc, hold.btn)), overlay));

  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, raf = 0, last = 0, dead = true, started = false, S = null, asking = null; /* asking：正在问要不要复活 */
  const keys = {};
  const drag = { on: false, id: null, x: 0, y: 0 };
  const stars = [];

  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(280, r.width); H = Math.max(240, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!stars.length) seedStars();
    if (S) {
      S.p.x = clamp(S.p.x, S.p.r + 8, W - S.p.r - 8);
      S.p.y = clamp(S.p.y, S.p.r + 28, H - S.p.r - 10);
    }
  }
  function seedStars() {
    stars.length = 0;
    const n = Math.round((W * H) / 1800);
    for (let i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, z: rand(0.25, 1), s: rand(0.6, 1.8), tw: rand(0, TAU) });
  }
  function hud() {
    if (!S) return;
    const cap = S.p.maxHp || 3;
    hearts.textContent = "♥".repeat(Math.max(0, S.p.hp)) + "♡".repeat(Math.max(0, cap - S.p.hp));
    const bits = [`${S.score} 分`];
    if (S.combo > 1) bits.push(`${S.combo} 连`);
    if (S.p.shield > 0 || S.p.ward) bits.push("护盾");
    if (S.p.magnet > 0) bits.push("磁铁");
    sc.textContent = bits.join(" · ");
  }
  function burst(x, y, col, n = 10, sp = 160) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(sp * 0.25, sp);
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.28, 0.7), col, r: rand(1.4, 3.4) });
    }
  }
  function floatText(x, y, t, col) { S.texts.push({ x, y, t, col, life: 0.85 }); }

  let aid = { shield: false, life: false }, revived = false, trailId = "plain";
  function reset(pick) {
    if (pick) { aid = pick; revived = false; }
    trailId = myTrail();
    const hp = 3 + (aid.life ? 1 : 0);
    S = {
      p: { x: W * 0.5, y: H * 0.62, vx: 0, vy: 0, r: 7, hp, maxHp: hp, inv: 1.8, shield: 0, ward: !!aid.shield, /* ward：开局买的护盾，挡掉一下才没；shield：路上捡的，几秒就没 */ magnet: 0, face: -Math.PI / 2 },
      bits: [], shots: [], warns: [], rifts: [], picks: [], parts: [], texts: [], trail: [], trailT: 0,
      score: 0, combo: 0, comboT: 0, time: 0, spawn: 1.1, pickT: 9, shake: 0, flash: 0, hurtFlash: 0
    };
    for (let i = 0; i < 4; i++) spawnBit("star");
    spawnBit("gem");
    dead = false; started = true; hud();
  }

  function difficulty() {
    const t = S.time;
    return {
      spawn: Math.max(0.18, 0.95 - t * 0.014),
      speed: 70 + t * 3.1,
      aim: Math.min(0.8, 0.18 + t * 0.012),
      ring: t > 14,
      spiral: t > 30,
      rift: t > 10,
      n: 1 + Math.min(4, Math.floor(t / 16))
    };
  }

  function spawnShot() {
    const d = difficulty(), p = S.p;
    const side = Math.floor(Math.random() * 4);
    let x, y;
    if (side === 0) { x = rand(0, W); y = -12; }
    else if (side === 1) { x = W + 12; y = rand(0, H); }
    else if (side === 2) { x = rand(0, W); y = H + 12; }
    else { x = -12; y = rand(0, H); }
    let a = Math.atan2(p.y - y, p.x - x);
    if (Math.random() > d.aim) a += rand(-0.9, 0.9);
    const sp = d.speed * rand(0.85, 1.2);
    S.shots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rand(5, 7.5), life: 7, kind: "bolt" });
  }
  /* 圆环弹：先在要散开的地方闪半秒（warns），再真的散开。挑点时尽量离人远一点，场地太小找不到就用试过的里面最远的 */
  function warnRing() {
    const p = S.p; let x = 0, y = 0, far = -1;
    for (let i = 0; i < 8 && far < RING_FAR ** 2; i++) {
      const cx = rand(W * 0.2, W * 0.8), cy = rand(H * 0.15, H * 0.45), d = dist2(cx, cy, p.x, p.y);
      if (d > far) { far = d; x = cx; y = cy; }
    }
    S.warns.push({ x, y, t: RING_WARN });
  }
  function spawnRing(ox, oy) {
    const p = S.p, n = 8 + Math.min(8, Math.floor(S.time / 10));
    const base = Math.atan2(p.y - oy, p.x - ox);
    const sp = difficulty().speed * 0.72;
    for (let i = 0; i < n; i++) {
      const a = base + (i / n) * TAU;
      S.shots.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 5.5, life: 6.2, kind: "ring" });
    }
  }
  function spawnSpiral() {
    const ox = rand(40, W - 40), oy = -10, n = 10;
    const sp = difficulty().speed * 0.8, spin = S.time * 1.7;
    for (let i = 0; i < n; i++) {
      const a = spin + (i / n) * TAU;
      S.shots.push({ x: ox, y: oy, vx: Math.cos(a) * sp * 0.35, vy: sp, r: 5, life: 6.5, kind: "spin", spin: 2.4 });
    }
  }
  function spawnRift() {
    const fromLeft = Math.random() < 0.5;
    S.rifts.push({
      x: fromLeft ? -30 : W + 30, y: rand(H * 0.18, H * 0.82),
      vx: (fromLeft ? 1 : -1) * rand(36, 70 + S.time), vy: rand(-18, 18),
      w: rand(34, 58), h: rand(16, 26), rot: rand(-0.5, 0.5), life: 9
    });
  }
  function spawnBit(kind) {
    const pad = 28;
    S.bits.push({
      x: rand(pad, W - pad), y: rand(pad + 18, H - pad),
      kind, r: kind === "gem" ? 8 : 6, bob: rand(0, TAU), life: kind === "gem" ? 9 : 7.5
    });
  }
  function spawnPick() {
    const kind = Math.random() < 0.5 ? "shield" : "magnet";
    S.picks.push({ x: rand(36, W - 36), y: rand(50, H - 36), kind, r: 11, bob: 0, life: 8 });
  }

  function addScore(base, x, y) {
    S.combo++; S.comboT = 1.45;
    const mul = 1 + Math.min(8, Math.floor((S.combo - 1) / 3)) * 0.5;
    const pts = Math.round(base * mul);
    S.score += pts; floatText(x, y - 10, "+" + pts, mul > 1 ? "#ffe7a0" : "#f3d27a");
    hud();
  }

  function collect(b) {
    if (b.kind === "gem") { addScore(28, b.x, b.y); burst(b.x, b.y, "#9fe7ff", 14, 180); sfx.coin(); }
    else { addScore(12, b.x, b.y); burst(b.x, b.y, "#ffe7a0", 10, 150); sfx.coin(); }
  }
  function takePick(q) {
    if (q.kind === "shield") { S.p.shield = 6.2; burst(q.x, q.y, "#f3d27a", 16, 170); floatText(q.x, q.y, "护盾", "#f3d27a"); sfx.block(); }
    else { S.p.magnet = 6.5; burst(q.x, q.y, "#c8b4ff", 16, 170); floatText(q.x, q.y, "磁铁", "#c8b4ff"); sfx.bless(); }
    hud();
  }

  function hurt() {
    const p = S.p; if (p.inv > 0 || dead) return;
    if (p.shield > 0 || p.ward) {
      if (p.shield > 0) p.shield = 0; else p.ward = false; /* 先用捡来的，那个反正几秒就没 */
      p.inv = 0.7; S.shake = 6; S.flash = 0.18;
      burst(p.x, p.y, "#f3d27a", 18, 210); floatText(p.x, p.y - 16, "护盾碎了", "#f3d27a");
      sfx.shieldBreak(); hud(); return;
    }
    p.hp--; p.inv = 1.15; S.combo = 0; S.comboT = 0; S.shake = 10; S.hurtFlash = 0.28;
    burst(p.x, p.y, "#ff7a8a", 18, 220); sfx.hurt(); hud();
    if (p.hp <= 0) offerEnd();
  }
  function offerEnd() {
    dead = true; started = false;
    if (!revived) {
      asking = miniRevive(overlay, {
        api, title: "夜色吞没了滑翔", line: `得分 ${S.score}。可以花源晶复活一次。`,
        onRevive: () => {
          asking = null; revived = true; dead = false; started = true;
          S.p.hp = Math.max(1, S.p.maxHp); S.p.inv = AID.mini.inv; S.p.shield = Math.max(S.p.shield, 1.2);
          S.shots = []; S.warns = []; S.rifts = []; hud();
        },
        onGiveUp: () => endRun()
      });
      return;
    }
    endRun();
  }

  /* 按分数发源晶，返回结算页要写的那句话 */
  async function grantGems(score) {
    if (!api || !api.user) return "登录后能换源晶。";
    const want = Math.min(GEM_MAX, Math.floor(score / GEM_STEP));
    if (want <= 0) return `这局没换到源晶，满 ${GEM_STEP} 分才有。`;
    const day = new Date(); const key = `msj_glide_gem_${api.user.uid}_${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
    let used = 0; try { used = Number(localStorage.getItem(key)) || 0; } catch (_) {}
    const n = Math.max(0, Math.min(want, GEM_DAY - used));
    if (n <= 0) return "今天的源晶已领满。";
    try {
      const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] };
      await api.savePlayer({ ...p, crystals: (p.crystals || 0) + n });
      try { localStorage.setItem(key, String(used + n)); } catch (_) {}
      return `获得 ◆ ${n} 源晶` + (used + n >= GEM_DAY ? "，今天的已领满。" : "。");
    } catch (_) { return "源晶没存上，检查一下网络。"; }
  }

  /* 这一局算账：最高分、源晶、本周排行。一局只算一次。返回结算页要写的源晶那句 */
  function settle() {
    S.done = true; onScore && onScore(S.score);
    if (api && api.user && S.score > 0) api.submitGlide(S.score).catch((e) => console.warn("星夜滑翔排行没存上", e));
    return grantGems(S.score);
  }
  function endRun(title = "夜色吞没了滑翔") {
    dead = true; started = false; asking = null;
    sfx.lose();
    const line = `得分 ${S.score}` + bestNote(S.score, getBest()), msg = h("p", { text: line });
    const again = () => { resize(); overlay.hidden = true; reset({ shield: false, life: false }); sfx.go(); };
    overlay.replaceChildren(miniBack(), h("h2", { text: title }), msg,
      h("div", { class: "ov-btns" },
        h("button", { class: "btn solid", type: "button", onclick: again }, "再滑一次"), /* 直接开打；要买护盾、换拖尾走旁边那个 */
        h("button", { class: "btn ghost", type: "button", onclick: () => { resize(); showStart("再滑一次"); } }, "买援助 · 换拖尾")));
    overlay.hidden = false; overlay.scrollTop = 0;
    settle().then((t) => { msg.textContent = line + "\n" + t; }); /* 只改这一局的那段字，存档慢也不会写到下一局的结算页上 */
  }

  /* 松开所有方向键和拖拽：暂停、切到别的窗口时用，不然收不到松开的消息，角色会一直往那边飘 */
  function releaseAll() {
    for (const k in keys) keys[k] = false;
    drag.on = false; drag.id = null;
  }

  function update(dt) {
    const p = S.p, d = difficulty();
    S.time += dt; S.spawn -= dt; S.pickT -= dt;
    if (S.spawn <= 0) {
      S.spawn = d.spawn;
      for (let i = 0; i < d.n; i++) spawnShot();
      if (d.ring && Math.random() < 0.22) warnRing();
      if (d.spiral && Math.random() < 0.16) spawnSpiral();
      if (d.rift && Math.random() < 0.28) spawnRift();
      if (Math.random() < 0.7) spawnBit(Math.random() < 0.28 ? "gem" : "star");
    }
    if (S.pickT <= 0) { S.pickT = rand(11, 16); spawnPick(); }

    let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    let my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    const ml = Math.hypot(mx, my);
    const maxSp = 340;
    if (drag.on) {
      p.vx = 0; p.vy = 0;
    } else if (ml > 0) {
      mx /= ml; my /= ml;
      p.vx += mx * 980 * dt; p.vy += my * 980 * dt;
    } else {
      p.vx *= Math.pow(0.04, dt); p.vy *= Math.pow(0.04, dt);
    }
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > maxSp) { p.vx *= maxSp / spd; p.vy *= maxSp / spd; }
    if (!drag.on) {
      p.x = clamp(p.x + p.vx * dt, p.r + 6, W - p.r - 6);
      p.y = clamp(p.y + p.vy * dt, p.r + 26, H - p.r - 8);
    } else {
      p.x = clamp(p.x, p.r + 6, W - p.r - 6);
      p.y = clamp(p.y, p.r + 26, H - p.r - 8);
    }
    if (spd > 18) p.face = Math.atan2(p.vy, p.vx);

    p.inv = Math.max(0, p.inv - dt);
    p.shield = Math.max(0, p.shield - dt);
    p.magnet = Math.max(0, p.magnet - dt);
    S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
    S.shake = Math.max(0, S.shake - dt * 28);
    S.flash = Math.max(0, S.flash - dt);
    S.hurtFlash = Math.max(0, S.hurtFlash - dt);

    S.trailT += dt; /* 一秒最多记 60 个点：以前每帧记一个，120 帧的手机上拖尾只有一半长 */
    if (S.trailT > 1 / 70) { S.trailT = 0; S.trail.push({ x: p.x, y: p.y, life: trailId === "plain" ? 0.42 : 0.5, a: p.face }); }
    if (S.trail.length > (trailId === "plain" ? 28 : 22)) S.trail.shift();
    for (const t of S.trail) t.life -= dt;
    S.trail = S.trail.filter((t) => t.life > 0);

    const magR = p.magnet > 0 ? 118 : 0;
    for (const b of S.bits) {
      b.life -= dt; b.bob += dt * 3.2;
      if (magR) {
        const dx = p.x - b.x, dy = p.y - b.y, dd = Math.hypot(dx, dy);
        if (dd < magR && dd > 1) { b.x += dx / dd * 220 * dt; b.y += dy / dd * 220 * dt; }
      }
    }
    S.bits = S.bits.filter((b) => {
      if (b.life <= 0) return false;
      if (dist2(b.x, b.y, p.x, p.y) < (b.r + 16) ** 2) { collect(b); return false; }
      return true;
    });
    for (const q of S.picks) q.life -= dt, q.bob += dt * 2.6;
    S.picks = S.picks.filter((q) => {
      if (q.life <= 0) return false;
      if (dist2(q.x, q.y, p.x, p.y) < (q.r + 16) ** 2) { takePick(q); return false; }
      return true;
    });

    for (const w of S.warns) { w.t -= dt; if (w.t <= 0) spawnRing(w.x, w.y); }
    S.warns = S.warns.filter((w) => w.t > 0);
    for (const s of S.shots) {
      if (s.spin) { const a = Math.atan2(s.vy, s.vx) + s.spin * dt, sp = Math.hypot(s.vx, s.vy); s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (dist2(s.x, s.y, p.x, p.y) < (s.r + p.r) ** 2) { s.life = 0; hurt(); }
    }
    S.shots = S.shots.filter((s) => s.life > 0 && s.x > -40 && s.x < W + 40 && s.y > -40 && s.y < H + 40);

    for (const r of S.rifts) {
      r.x += r.vx * dt; r.y += r.vy * dt; r.life -= dt;
      const dx = p.x - r.x, dy = p.y - r.y;
      const ca = Math.cos(-r.rot), sa = Math.sin(-r.rot);
      const lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
      if ((lx * lx) / ((r.w * 0.5 + p.r) ** 2) + (ly * ly) / ((r.h * 0.5 + p.r) ** 2) < 1) hurt();
    }
    S.rifts = S.rifts.filter((r) => r.life > 0 && r.x > -80 && r.x < W + 80);

    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.9; q.vy *= 0.9; q.life -= dt; }
    S.parts = S.parts.filter((q) => q.life > 0);
    for (const t of S.texts) { t.y -= 28 * dt; t.life -= dt; }
    S.texts = S.texts.filter((t) => t.life > 0);
    if (S.combo > 1 || p.shield > 0 || p.magnet > 0) hud();
  }

  function drawSky() {
    const g = ctx.createRadialGradient(W * 0.78, H * 0.12, 8, W * 0.5, H * 0.55, Math.max(W, H));
    g.addColorStop(0, "#2c2758"); g.addColorStop(0.45, "#141228"); g.addColorStop(1, "#07060f");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const my = Math.max(84, H * 0.13); /* 屏幕矮时往下挪，不跟右上角的分数叠在一起 */
    ctx.fillStyle = "rgba(240,230,200,0.9)"; ctx.beginPath(); ctx.arc(W * 0.84, my, Math.min(28, W * 0.06), 0, TAU); ctx.fill();
    ctx.fillStyle = "#151329"; ctx.beginPath(); ctx.arc(W * 0.84 + 9, my - 5, Math.min(24, W * 0.052), 0, TAU); ctx.fill();
    const t = S ? S.time : 0;
    for (const s of stars) {
      const y = (s.y + t * 12 * s.z) % (H + 8);
      ctx.globalAlpha = 0.25 + 0.55 * s.z * (0.65 + 0.35 * Math.sin(t * 2 + s.tw));
      ctx.fillStyle = s.z > 0.7 ? "#f4e7c4" : "#c8c2ea";
      ctx.fillRect(s.x, y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#0c0b18";
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 28) ctx.lineTo(x, H - 28 - Math.sin(x * 0.02) * 10 - (x % 84 === 0 ? 18 : 0));
    ctx.lineTo(W, H); ctx.fill();
  }

  function drawTrail() {
    const T = S.trail, n = T.length; if (!n) return;
    const id = trailId || "plain";
    if (id === "aurora" && n > 1) {
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let i = 1; i < n; i++) {
        const a = T[i - 1], b = T[i], k = b.life / 0.5;
        ctx.globalAlpha = 0.18 + k * 0.45;
        ctx.strokeStyle = i % 3 === 0 ? "#7ee7ff" : i % 3 === 1 ? "#d4a8ff" : "#ffe08a";
        ctx.lineWidth = 2.2 + k * 5.5;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    } else if (id === "meteor") {
      for (let i = 0; i < n; i++) {
        const t = T[i], k = t.life / 0.5, ang = t.a || 0;
        ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(ang);
        ctx.globalAlpha = k * 0.7; ctx.fillStyle = i % 2 ? "#ff8a6a" : "#ffd27a";
        ctx.beginPath(); ctx.ellipse(0, 0, 3.2 + k * 7, 1.4 + k * 1.6, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
    } else if (id === "leaf") {
      for (let i = 0; i < n; i++) {
        const t = T[i], k = Math.max(0, t.life / 0.5), r = 3 + k * 4.6, out = 1 - k; /* 越旧的叶子越小，左右飘着往下落 */
        ctx.save(); ctx.translate(t.x + Math.sin(t.x * 0.21 + t.y * 0.17) * 12 * out, t.y + 16 * out); ctx.rotate((t.a || 0) + t.x * 0.09 + out * 3);
        ctx.globalAlpha = 0.25 + k * 0.7; ctx.fillStyle = ["#f3d27a", "#ffe9a8", "#e0a94a"][Math.round(t.x + t.y) % 3 | 0] || "#f3d27a";
        ctx.beginPath(); ctx.moveTo(0, -r * 1.35); ctx.quadraticCurveTo(r, 0, 0, r * 1.35); ctx.quadraticCurveTo(-r, 0, 0, -r * 1.35); ctx.fill();
        ctx.restore();
      }
    } else if (id === "stardust") {
      for (let i = 0; i < n; i++) {
        const t = T[i], k = Math.max(0, t.life / 0.5), out = 1 - k, n3 = Math.abs(Math.round(t.x * 3 + t.y * 5)), z = 2.4 + k * 3; /* n3 按位置算，同一颗每帧都一样，不会乱闪 */
        ctx.globalAlpha = 0.25 + k * 0.75; ctx.fillStyle = n3 % 2 ? "#9fe7ff" : "#f2fbff";
        if (n3 % 3) ctx.fillRect(t.x - z / 2, t.y - z / 2, z, z);
        else { const s = 3.5 + k * 5; ctx.fillRect(t.x - s, t.y - 0.8, s * 2, 1.6); ctx.fillRect(t.x - 0.8, t.y - s, 1.6, s * 2); } /* 十字星芒 */
        const a = t.x * 0.7 + t.y * 0.4, d = 3 + out * 12; /* 旁边散开的碎光，越旧散得越开 */
        ctx.fillStyle = "#fff"; ctx.fillRect(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 1.8, 1.8);
        ctx.fillStyle = "#7fd4ff"; ctx.fillRect(t.x - Math.cos(a) * d, t.y - Math.sin(a) * d * 0.8, 1.6, 1.6);
      }
    } else {
      for (let i = 0; i < n; i++) {
        const t = T[i], k = t.life / 0.42;
        ctx.globalAlpha = k * 0.55; ctx.fillStyle = i % 2 ? "#f3d27a" : "#c8b4ff";
        ctx.beginPath(); ctx.arc(t.x, t.y, 2.2 + k * 3.2, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawPlayer() {
    const p = S.p;
    drawTrail();
    if (p.magnet > 0) {
      ctx.strokeStyle = `rgba(200,180,255,${0.25 + 0.2 * Math.sin(S.time * 8)})`;
      ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(p.x, p.y, 118, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    if (p.shield > 0 || p.ward) {
      ctx.strokeStyle = `rgba(243,210,122,${0.45 + 0.25 * Math.sin(S.time * 7)})`;
      ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, TAU); ctx.stroke();
      ctx.fillStyle = "rgba(243,210,122,0.08)"; ctx.fill();
    }
    if (p.inv > 0 && Math.sin(S.time * 36) > 0) ctx.globalAlpha = 0.4;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.face + Math.PI / 2);
    ctx.fillStyle = "rgba(200,180,255,0.28)"; ctx.beginPath(); ctx.ellipse(0, 2, 16, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#4a3f86"; ctx.beginPath(); ctx.ellipse(0, 5, 10, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#e4d7ff"; ctx.beginPath(); ctx.moveTo(-16, 3); ctx.quadraticCurveTo(-6, -10, 0, -3); ctx.quadraticCurveTo(6, -10, 16, 3); ctx.quadraticCurveTo(0, 8, -16, 3); ctx.fill();
    ctx.fillStyle = "#f4e6bc"; ctx.beginPath(); ctx.arc(0, -7, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = "#3a2a18"; ctx.beginPath(); ctx.arc(-2, -8, 1.1, 0, TAU); ctx.arc(2.2, -8, 1.1, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff7d6"; ctx.shadowColor = "#ffe7a0"; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.1, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,247,214,0.85)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke();
  }

  function draw() {
    ctx.save();
    if (S && S.shake > 0 && !dead && !hold.on) ctx.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake));
    drawSky();
    if (S) {
      for (const r of S.rifts) {
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
        ctx.fillStyle = "rgba(18,10,28,0.88)"; ctx.beginPath(); ctx.ellipse(0, 0, r.w * 0.5, r.h * 0.5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = "rgba(155,90,180,0.7)"; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
      }
      for (const b of S.bits) {
        const y = b.y + Math.sin(b.bob) * 3;
        ctx.shadowBlur = 12; ctx.shadowColor = b.kind === "gem" ? "#9fe7ff" : "#ffe7a0";
        ctx.fillStyle = b.kind === "gem" ? "#9fe7ff" : "#ffe7a0";
        ctx.beginPath();
        if (b.kind === "gem") { ctx.moveTo(b.x, y - 8); ctx.lineTo(b.x + 6, y); ctx.lineTo(b.x, y + 8); ctx.lineTo(b.x - 6, y); }
        else { ctx.arc(b.x, y, 4.2, 0, TAU); }
        ctx.fill(); ctx.shadowBlur = 0;
      }
      for (const q of S.picks) {
        const y = q.y + Math.sin(q.bob) * 4;
        ctx.strokeStyle = q.kind === "shield" ? "#f3d27a" : "#c8b4ff";
        ctx.fillStyle = q.kind === "shield" ? "rgba(243,210,122,0.18)" : "rgba(200,180,255,0.18)";
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, y, 12, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center";
        ctx.fillText(q.kind === "shield" ? "盾" : "磁", q.x, y + 4);
      }
      for (const w of S.warns) { /* 圆环弹的预告：一圈往里收，中间一闪一闪 */
        const k = w.t / RING_WARN;
        ctx.strokeStyle = `rgba(232,150,255,${0.95 - k * 0.4})`; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(w.x, w.y, 9 + k * 24, 0, TAU); ctx.stroke();
        ctx.fillStyle = `rgba(232,150,255,${0.35 + 0.35 * Math.sin(w.t * 38)})`;
        ctx.beginPath(); ctx.arc(w.x, w.y, 7, 0, TAU); ctx.fill();
      }
      for (const s of S.shots) {
        ctx.fillStyle = s.kind === "ring" ? "#c084d6" : "#7a4ea3";
        ctx.shadowColor = "#9b5ad0"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = "#2a1638"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.38, 0, TAU); ctx.fill();
      }
      drawPlayer();
      for (const q of S.parts) { ctx.globalAlpha = Math.max(0, q.life * 1.6); ctx.fillStyle = q.col; ctx.fillRect(q.x, q.y, q.r, q.r); }
      ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.font = "bold 14px system-ui";
      for (const t of S.texts) { ctx.fillStyle = t.col; ctx.globalAlpha = Math.max(0, t.life * 1.3); ctx.fillText(t.t, t.x, t.y); }
      ctx.globalAlpha = 1;
      if (S.hurtFlash > 0) { ctx.fillStyle = `rgba(255,80,100,${S.hurtFlash * 0.35})`; ctx.fillRect(0, 0, W, H); }
      if (S.flash > 0) { ctx.fillStyle = `rgba(243,210,122,${S.flash * 0.4})`; ctx.fillRect(0, 0, W, H); }
    }
    ctx.restore();
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (!dead && started && !hold.on) update(dt);
    if (S || W) draw();
  }
  function showStart(label = "开始") {
    const pick = trailPicker(api, (id) => { trailId = id; });
    miniPrep(overlay, {
      title: "星夜滑翔", api, startLabel: label, extra: pick.el,
      lines: [(fingerOnly() ? "拖动屏幕走位，手指不用按在角色上。" : "方向键 / WASD 走位，也可以按住鼠标拖。Esc 暂停。") + "\n拾取星光与源晶碎片，躲开暗影弹和裂隙。\n金色「盾」能挡一下，紫色「磁」会吸附近的碎片。"],
      onStart: (aids) => { resize(); reset(aids); sfx.go(); canvas.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    });
    refreshLooks(api).then(() => { trailId = myTrail(); pick.paint(); }).catch(() => {});
  }

  const pos = (e) => ({ x: e.clientX, y: e.clientY });
  const onDown = (e) => {
    if (dead || overlay.hidden === false) return;
    canvas.setPointerCapture(e.pointerId);
    const q = pos(e); drag.on = true; drag.id = e.pointerId; drag.x = q.x; drag.y = q.y;
    e.preventDefault();
  };
  const onMove = (e) => {
    if (!drag.on || e.pointerId !== drag.id || !S || dead) return;
    const q = pos(e), dx = q.x - drag.x, dy = q.y - drag.y;
    drag.x = q.x; drag.y = q.y;
    const sens = touch ? 1.22 : 1.12;
    S.p.x = clamp(S.p.x + dx * sens, S.p.r + 6, W - S.p.r - 6);
    S.p.y = clamp(S.p.y + dy * sens, S.p.r + 26, H - S.p.r - 8);
    if (Math.hypot(dx, dy) > 0.4) S.p.face = Math.atan2(dy, dx);
    e.preventDefault();
  };
  const onUp = (e) => { if (e.pointerId === drag.id) { drag.on = false; drag.id = null; if (S) { S.p.vx = 0; S.p.vy = 0; } } };
  const kd = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (overlay.hidden) keys[e.code] = true;
    if (e.code.startsWith("Arrow") || (e.code === "Space" && overlay.hidden)) e.preventDefault();
  };
  const ku = (e) => { keys[e.code] = false; };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const ro = new ResizeObserver(() => { stars.length = 0; resize(); }); ro.observe(canvas);
  resize(); last = performance.now(); raf = requestAnimationFrame(loop);
  showStart();
  requestAnimationFrame(() => canvas.scrollIntoView({ block: "nearest", inline: "nearest" }));
  return {
    destroy() {
      cancelAnimationFrame(raf); hold.destroy(); asking && asking.stop();
      /* 打到一半（或正在问要不要复活）就离开：到现在为止的分数和源晶照样算 */
      if (S && !S.done && S.score > 0) { const n = S.score; settle().then((t) => /获得/.test(t) && toast(`星夜滑翔 ${n} 分，${t}`)); }
      removeEventListener("keydown", kd); removeEventListener("keyup", ku);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      ro.disconnect();
    }
  };
}
