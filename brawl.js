// 《长夜乱斗》：俯视视角的大乱斗（类似荒野乱斗的“荒野决斗”）。
// 你和几名人机在一张有墙和草丛的地图上互打，长夜之雾会慢慢收缩，活到最后的赢。
// 电脑：WASD 移动，鼠标瞄准，左键/J 攻击，右键/U 大招，空格/Shift 冲刺，K/E 跳
// 跳：跳在空中时地面的挥砍和大招都打不到你，还能越过墙；空中按攻击 = 落地重砸
// 手机：左摇杆移动；右边“攻”“大招”点一下自动瞄准最近的敌人，拖动可以自己瞄，松手出手；“冲”冲刺

import { sfx } from "./sfx.js?v=1797297096";

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const MAP = 1800;          // 地图边长
const R = 22;              // 角色半径
const KIT = {
  hp: 4200, speed: 230,
  ammo: 3, reload: 1.15,   // 三格弹药，一格 1.15 秒
  atk: { dmg: 780, range: 150, arc: 1.2 },        // 扇形挥砍
  sup: { dmg: 1700, range: 620, speed: 900, charge: 4 }, // 打中 4 次充满大招
  dash: { cd: 2.2, speed: 820, time: 0.18 },
  jump: { v: 600, cd: 1.1, air: 25 },            // 离地超过 25 就算在空中
  slam: { dmg: 1100, r: 130 }
};
const COLORS = [
  { body: "#2f5d9c", glow: "#9fd1ff", name: null },
  { body: "#8c2f3c", glow: "#ff9aa8", name: "赤影" },
  { body: "#4a7a3a", glow: "#b6f08a", name: "林行者" },
  { body: "#7a5a2a", glow: "#ffd36b", name: "金炼" },
  { body: "#5a3a7a", glow: "#d49bff", name: "夜鸦" },
  { body: "#2a6a6a", glow: "#8ff0e8", name: "潮生" },
  { body: "#6a6a6a", glow: "#e0e0e0", name: "灰烬" }
];
export const BRAWL_LEVELS = {
  easy: { name: "简单", react: 0.5, aim: 0.35, dodge: 0.1, reward: [30, 15, 8, 3] },
  normal: { name: "普通", react: 0.3, aim: 0.18, dodge: 0.3, reward: [50, 25, 12, 5] },
  hard: { name: "困难", react: 0.16, aim: 0.08, dodge: 0.55, reward: [90, 45, 20, 8] }
};

export function createBrawl(canvas, o) {
  // o: { myName, bots, level, hooks: { onEnd({rank, total, kills, reward}) } }
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, raf = 0, last = 0, alive = true, paused = false, S = null, zoom = 1;
  const L = BRAWL_LEVELS[o.level] || BRAWL_LEVELS.normal;

  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(320, r.width); H = Math.max(280, r.height);
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    zoom = clamp(Math.min(W, H) / 640, 0.6, 1.1); // 小屏幕看得更远
  }

  // ---------- 地图：墙 + 草丛（左右对称，带一点随机） ----------
  function makeMap() {
    const walls = [], bushes = [];
    const add = (arr, x, y, w, h) => { arr.push({ x, y, w, h }); arr.push({ x: MAP - x - w, y, w, h }); };
    for (let i = 0; i < 7; i++) {
      const x = rand(140, MAP / 2 - 160), y = rand(140, MAP - 260);
      Math.random() < 0.5 ? add(walls, x, y, rand(60, 200), 46) : add(walls, x, y, 46, rand(60, 200));
    }
    for (let i = 0; i < 8; i++) add(bushes, rand(100, MAP / 2 - 200), rand(100, MAP - 240), rand(110, 220), rand(90, 180));
    walls.push({ x: MAP / 2 - 70, y: MAP / 2 - 23, w: 140, h: 46 });
    bushes.push({ x: MAP / 2 - 120, y: MAP / 2 + 70, w: 240, h: 110 });
    return { walls, bushes };
  }

  function makeUnit(i, x, y, isMe) {
    const c = COLORS[i % COLORS.length];
    return { id: i, me: isMe, name: isMe ? o.myName : c.name, col: c, x, y, vx: 0, vy: 0, face: 0,
      hp: KIT.hp, max: KIT.hp, ammo: KIT.ammo, reloadT: 0, sup: 0, dashCd: 0, dashT: 0, dashV: [0, 0],
      hurtT: 0, lastHit: 0, regenT: 0, dead: false, kills: 0, swingT: 0, swingA: 0, inBush: false, z: 0, vz: 0, jumpCd: 0, slam: false,
      ai: isMe ? null : { t: 0, goal: null, strafe: Math.random() < 0.5 ? 1 : -1 } };
  }

  function reset() {
    const map = makeMap();
    const n = (o.bots || 5) + 1;
    const units = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2), r = MAP * 0.4;
      let x = MAP / 2 + Math.cos(a) * r, y = MAP / 2 + Math.sin(a) * r;
      units.push(makeUnit(i, x, y, i === 0));
    }
    S = { ...map, units, shots: [], parts: [], texts: [], time: 0, ring: MAP * 0.75, over: false, shake: 0, place: n, aimPreview: null };
    for (const u of units) pushOut(u);
  }

  // ---------- 碰撞 ----------
  function pushOut(u) {
    u.x = clamp(u.x, R, MAP - R); u.y = clamp(u.y, R, MAP - R);
    if (u.z > 30) return; // 跳得够高就能越过墙
    for (const w of S.walls) {
      const cx = clamp(u.x, w.x, w.x + w.w), cy = clamp(u.y, w.y, w.y + w.h);
      const dx = u.x - cx, dy = u.y - cy, d = Math.hypot(dx, dy);
      if (d < R) {
        if (d === 0) { u.y = w.y - R; continue; }
        u.x = cx + dx / d * R; u.y = cy + dy / d * R;
      }
    }
  }
  const inWall = (x, y) => S.walls.some((w) => x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h);
  const inBush = (x, y) => S.bushes.some((b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h);
  function lineBlocked(a, b) {
    const n = Math.ceil(dist(a, b) / 20);
    for (let i = 1; i < n; i++) { const t = i / n; if (inWall(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return true; }
    return false;
  }
  // 草丛里的人：离得近（或者刚出手）才看得见
  const visible = (viewer, u) => !u.inBush || dist(viewer, u) < 150 || u.revealT > 0;

  // ---------- 动作 ----------
  function attack(u, ang) {
    if (u.dead || u.ammo < 1) return false;
    if (u.z > KIT.jump.air) { if (u.slam) return false; u.ammo -= 1; u.slam = true; u.vz = Math.min(u.vz, -300); snd(u)?.swing(true); return true; } // 空中：往下砸
    u.ammo -= 1; u.swingT = 0.18; u.swingA = ang; u.face = ang; u.revealT = 1; snd(u)?.swing(false);
    for (const v of S.units) {
      if (v === u || v.dead) continue;
      if (v.z > KIT.jump.air) { if (dist(u, v) < KIT.atk.range + R) S.texts.push({ x: v.x, y: v.y - v.z - 40, t: "跳开了", life: 0.6, col: "#9fe7ff" }); continue; }
      const d = dist(u, v); if (d > KIT.atk.range + R) continue;
      let da = Math.atan2(v.y - u.y, v.x - u.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > KIT.atk.arc / 2 + 0.25 && d > R * 2) continue;
      if (lineBlocked(u, v)) continue;
      damage(v, KIT.atk.dmg, u, ang, 160);
    }
    return true;
  }
  function superAttack(u, ang) {
    if (u.dead || u.sup < KIT.sup.charge) return false;
    u.sup = 0; u.face = ang; u.revealT = 1.5;
    S.shots.push({ x: u.x, y: u.y, dx: Math.cos(ang), dy: Math.sin(ang), owner: u, d: 0, hit: new Set(), col: u.col.glow });
    S.shake = Math.max(S.shake, 5); snd(u)?.shoot(null, "big");
    return true;
  }
  function jump(u) {
    if (u.dead || u.z > 0 || u.jumpCd > 0) return;
    u.vz = KIT.jump.v; u.jumpCd = KIT.jump.cd; snd(u)?.jump(null, false);
    burst(u.x, u.y, "#cfc6e6", 6, 90);
  }
  function land(u) {
    if (u.slam) {
      u.slam = false; S.shake = Math.max(S.shake, u.me ? 9 : 4); snd(u)?.land(true);
      burst(u.x, u.y, "#ffe08a", 26, 300);
      S.parts.push({ ring: true, x: u.x, y: u.y, vx: 0, vy: 0, life: 0.35, col: "#ffe08a", r: 0 });
      for (const v of S.units) if (v !== u && !v.dead && v.z <= KIT.jump.air && dist(u, v) < KIT.slam.r + R)
        damage(v, KIT.slam.dmg, u, Math.atan2(v.y - u.y, v.x - u.x), 300);
    }
    pushOut(u);
  }
  function dash(u, ang) {
    if (u.dead || u.dashCd > 0) return;
    u.dashCd = KIT.dash.cd; u.dashT = KIT.dash.time; u.dashV = [Math.cos(ang), Math.sin(ang)]; snd(u)?.dash();
    burst(u.x, u.y, u.col.glow, 8, 120);
  }
  function damage(v, dmg, src, ang, kb) {
    if (v.dead || v.dashT > 0) return;
    dmg = Math.round(dmg * rand(0.92, 1.08));
    v.hp -= dmg; v.hurtT = 0.15; v.lastHit = S.time; v.revealT = 1;
    v.vx += Math.cos(ang) * kb; v.vy += Math.sin(ang) * kb;
    if (src) { src.sup = Math.min(KIT.sup.charge, src.sup + 1); }
    S.texts.push({ x: v.x, y: v.y - 40, t: String(dmg), life: 0.9, col: src && src.me ? "#fff" : v.me ? "#ff8a9a" : "#d8d0ee" });
    burst(v.x, v.y, "#ff8a9a", 8, 180);
    if (v.me) { S.shake = Math.max(S.shake, 6); sfx.hurt(); }
    if (src) snd(v)?.hit(dmg > KIT.atk.dmg * 1.2);
    if (v.ai && Math.random() < L.dodge) v.ai.dodgeNow = true;
    if (v.hp <= 0) die(v, src);
  }
  function die(v, src) {
    v.dead = true; v.hp = 0;
    const left = S.units.filter((u) => !u.dead).length;
    v.place = left + 1;
    if (src) src.kills++;
    burst(v.x, v.y, v.col.glow, 30, 260); snd(v)?.ko();
    S.texts.push({ x: v.x, y: v.y - 60, t: src ? `${src.name} 击倒了 ${v.name}` : `${v.name} 被长夜吞没`, life: 1.6, col: "#ffe08a", big: true });
    if (v.me) end(v.place);
    else if (left === 1 && !me().dead) end(1);
  }
  function end(place) {
    if (S.over) return; S.over = true;
    setTimeout(() => alive && (place === 1 ? sfx.win() : sfx.lose()), 500);
    const reward = L.reward[Math.min(place - 1, L.reward.length - 1)] || 0;
    setTimeout(() => alive && o.hooks && o.hooks.onEnd && o.hooks.onEnd({ rank: place, total: S.units.length, kills: me().kills, reward: place <= 4 ? reward : 0 }), 1400);
  }
  const me = () => S.units[0];
  /* 声音：自己的动作原音量，别人的越远越小，太远（或看不见的草丛里）就不出声 */
  function snd(u) {
    if (!u || u.me) return sfx.gain(1);
    const m = me(); if (!m) return null;
    const k = clamp(1 - dist(u, m) / 900, 0, 1) * 0.7;
    return k < 0.06 || (u.inBush && !(u.revealT > 0)) ? null : sfx.gain(k);
  }

  function burst(x, y, col, n = 10, sp = 200) {
    for (let i = 0; i < n; i++) { const a = rand(0, 7), v = rand(sp * 0.3, sp); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.6), col, r: rand(2, 4) }); }
  }

  // ---------- 人机 ----------
  function nearestEnemy(u, needVisible = true) {
    let best = null, bd = 1e9;
    for (const v of S.units) {
      if (v === u || v.dead) continue;
      if (needVisible && !visible(u, v)) continue;
      const d = dist(u, v); if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  function think(u, dt) {
    const A = u.ai; A.t -= dt;
    let target = nearestEnemy(u);
    if (target && dist(u, target) > 560 && u.hp > 0) target = null; // 太远的先不管，到处逛逛（不然开局就全挤在一起）
    const safeR = S.ring * 0.85, fromC = Math.hypot(u.x - MAP / 2, u.y - MAP / 2);
    let mx = 0, my = 0;
    if (fromC > safeR) { mx = MAP / 2 - u.x; my = MAP / 2 - u.y; } // 先躲雾
    else if (target) {
      const d = dist(u, target), ang = Math.atan2(target.y - u.y, target.x - u.x);
      const low = u.hp < u.max * 0.3 && target.hp > u.hp;
      if (low) { mx = -Math.cos(ang); my = -Math.sin(ang); }
      else if (d > KIT.atk.range * 0.8) { mx = Math.cos(ang) + Math.cos(ang + 1.57) * 0.3 * A.strafe; my = Math.sin(ang) + Math.sin(ang + 1.57) * 0.3 * A.strafe; }
      else { mx = Math.cos(ang + 1.57) * A.strafe; my = Math.sin(ang + 1.57) * A.strafe; }
      // 看到大招飞过来、或者对面正在挥刀，有几率跳开
      if (u.z === 0 && u.jumpCd <= 0) {
        const threat = S.shots.some((s) => s.owner !== u && Math.hypot(s.x - u.x, s.y - u.y) < 230 && ((u.x - s.x) * s.dx + (u.y - s.y) * s.dy) > 0)
          || (target.swingT > 0.1 && d < KIT.atk.range + 30);
        if (threat && Math.random() < L.dodge * 0.15) jump(u);
        else if (d < 120 && u.ammo >= 1 && Math.random() < 0.01) { jump(u); A.slamSoon = true; }
      }
      if (A.slamSoon && u.z > 60 && u.vz < 0) { A.slamSoon = false; attack(u, Math.atan2(target.y - u.y, target.x - u.x)); }
      if (A.t <= 0) {
        A.t = L.react * rand(0.7, 1.3);
        if (Math.random() < 0.15) A.strafe *= -1;
        const aim = ang + rand(-L.aim, L.aim);
        if (u.sup >= KIT.sup.charge && d < KIT.sup.range * 0.8 && !lineBlocked(u, target)) superAttack(u, aim);
        else if (d < KIT.atk.range + 10 && u.ammo >= 1 && !lineBlocked(u, target)) attack(u, aim);
        if (A.dodgeNow) { A.dodgeNow = false; dash(u, ang + (Math.random() < 0.5 ? 1.57 : -1.57)); }
      }
    } else {
      if (!A.goal || dist(u, A.goal) < 60 || A.t < -6) { const a = rand(0, 7), r = rand(0, safeR * 0.8); A.goal = { x: MAP / 2 + Math.cos(a) * r, y: MAP / 2 + Math.sin(a) * r }; A.t = 0; }
      mx = A.goal.x - u.x; my = A.goal.y - u.y;
    }
    const l = Math.hypot(mx, my) || 1;
    u.vx += (mx / l * KIT.speed - u.vx) * Math.min(1, dt * 10);
    u.vy += (my / l * KIT.speed - u.vy) * Math.min(1, dt * 10);
    // 卡墙时换个方向绕
    if (u.stuck > 0.6) { A.strafe *= -1; A.goal = null; u.stuck = 0; }
  }

  // ---------- 输入（玩家） ----------
  const input = { mx: 0, my: 0, keys: {}, mouse: null };
  function myAimTo(vec) { // vec 为 null 时自动瞄准最近的可见敌人
    const u = me();
    if (vec && Math.hypot(vec[0], vec[1]) > 0.2) return Math.atan2(vec[1], vec[0]);
    const t = nearestEnemy(u);
    if (t) return Math.atan2(t.y - u.y, t.x - u.x);
    return u.face || 0;
  }

  // ---------- 更新 ----------
  function update(dt) {
    S.time += dt;
    // 雾：开局 20 秒后开始收，约 100 秒收到最小
    const t = Math.max(0, S.time - 20);
    S.ring = Math.max(220, MAP * 0.75 - t * 7.5);
    for (const u of S.units) {
      if (u.dead) continue;
      if (u.me) {
        let mx = input.mx, my = input.my;
        const K = input.keys;
        if (!mx && !my) { mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); my = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); }
        const l = Math.hypot(mx, my);
        if (l > 1) { mx /= l; my /= l; }
        u.vx += (mx * KIT.speed - u.vx) * Math.min(1, dt * 14);
        u.vy += (my * KIT.speed - u.vy) * Math.min(1, dt * 14);
        if (l > 0.2) u.face = Math.atan2(my, mx);
      } else think(u, dt);
      if (u.dashT > 0) { u.dashT -= dt; u.vx = u.dashV[0] * KIT.dash.speed; u.vy = u.dashV[1] * KIT.dash.speed; if (Math.random() < 0.8) S.parts.push({ x: u.x, y: u.y, vx: 0, vy: 0, life: 0.2, col: u.col.glow, r: 4 }); }
      const ox = u.x, oy = u.y;
      u.x += u.vx * dt; u.y += u.vy * dt;
      pushOut(u);
      const moved = Math.hypot(u.x - ox, u.y - oy), want = Math.hypot(u.vx, u.vy) * dt;
      u.stuck = want > 1 && moved < want * 0.3 ? (u.stuck || 0) + dt : 0;
      // 弹药、计时
      if (u.ammo < KIT.ammo) { u.reloadT += dt; if (u.reloadT >= KIT.reload) { u.reloadT = 0; u.ammo++; } } else u.reloadT = 0;
      u.dashCd -= dt; u.hurtT -= dt; u.swingT -= dt; u.revealT = (u.revealT || 0) - dt; u.jumpCd -= dt;
      if (u.z > 0 || u.vz > 0) {
        u.vz -= (u.slam ? 3200 : 1600) * dt; u.z += u.vz * dt;
        if (u.z <= 0) { u.z = 0; u.vz = 0; land(u); }
      }
      u.inBush = inBush(u.x, u.y);
      // 三秒没挨打也没出手就回血
      if (S.time - u.lastHit > 3 && u.ammo === KIT.ammo && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.13 * dt);
      // 雾伤害
      if (Math.hypot(u.x - MAP / 2, u.y - MAP / 2) > S.ring) {
        u.hp -= 900 * dt; u.lastHit = S.time;
        if (Math.random() < dt * 4) S.texts.push({ x: u.x, y: u.y - 40, t: "雾", life: 0.6, col: "#c8b4ff" });
        if (u.hp <= 0) die(u, null);
      }
    }
    // 大招波
    for (const s of S.shots) {
      s.x += s.dx * KIT.sup.speed * dt; s.y += s.dy * KIT.sup.speed * dt; s.d += KIT.sup.speed * dt;
      for (const v of S.units) {
        if (v === s.owner || v.dead || s.hit.has(v)) continue;
        if (v.z > KIT.jump.air) continue; // 跳起来能躲过大招
        if (Math.hypot(v.x - s.x, v.y - s.y) < 46 + R) { s.hit.add(v); damage(v, KIT.sup.dmg, s.owner, Math.atan2(s.dy, s.dx), 360); }
      }
      if (inWall(s.x, s.y)) s.d = 1e9;
      if (Math.random() < 0.7) S.parts.push({ x: s.x + rand(-20, 20), y: s.y + rand(-20, 20), vx: -s.dx * 60, vy: -s.dy * 60, life: 0.3, col: s.col, r: 3 });
    }
    S.shots = S.shots.filter((s) => s.d < KIT.sup.range);
    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; q.life -= dt; }
    S.parts = S.parts.filter((q) => q.life > 0);
    for (const x of S.texts) { x.y -= 30 * dt; x.life -= dt; }
    S.texts = S.texts.filter((x) => x.life > 0);
    S.shake = Math.max(0, S.shake - dt * 30);
  }

  // ---------- 绘制 ----------
  function draw() {
    const u = me();
    const cx = clamp(u.x, W / 2 / zoom, MAP - W / 2 / zoom), cy = clamp(u.y, H / 2 / zoom, MAP - H / 2 / zoom);
    ctx.save();
    ctx.fillStyle = "#0c0a18"; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom);
    if (S.shake) ctx.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake));
    ctx.translate(-cx, -cy);
    // 地面
    ctx.fillStyle = "#1f1a33"; ctx.fillRect(0, 0, MAP, MAP);
    ctx.fillStyle = "#241e3c";
    for (let x = 0; x < MAP; x += 90) for (let y = (x / 90) % 2 ? 0 : 45; y < MAP; y += 90) ctx.fillRect(x, y, 45, 45);
    ctx.strokeStyle = "#3a3160"; ctx.lineWidth = 6; ctx.strokeRect(0, 0, MAP, MAP);
    // 草丛
    for (const b of S.bushes) {
      ctx.fillStyle = "#24442f"; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#2f5a3c";
      for (let x = b.x + 10; x < b.x + b.w; x += 22) for (let y = b.y + 10; y < b.y + b.h; y += 22) { ctx.beginPath(); ctx.arc(x + ((y / 22) % 2) * 8, y, 9, 0, 7); ctx.fill(); }
    }
    // 角色（草丛里的看不见）
    for (const v of S.units) if (!v.dead && (v === u || visible(u, v))) drawUnit(v, v !== u && v.inBush);
    // 草丛盖在上面（自己在草里时半透明）
    // 墙
    for (const w of S.walls) {
      ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);
      ctx.fillStyle = "#4a3f6a"; ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = "#6a5c94"; ctx.fillRect(w.x, w.y, w.w, 8);
    }
    // 大招波
    for (const s of S.shots) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.dy, s.dx));
      ctx.shadowColor = s.col; ctx.shadowBlur = 20; ctx.fillStyle = "rgba(235,240,255,0.9)";
      ctx.beginPath(); ctx.arc(-14, 0, 50, -1.1, 1.1); ctx.arc(-34, 0, 44, 1.0, -1.0, true); ctx.fill(); ctx.restore();
    }
    // 瞄准预览
    if (S.aimPreview && !u.dead) {
      const { ang, kind } = S.aimPreview;
      ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(ang);
      if (kind === "atk") {
        ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, KIT.atk.range, -KIT.atk.arc / 2, KIT.atk.arc / 2); ctx.fill();
      } else { ctx.fillStyle = "rgba(159,209,255,0.18)"; ctx.fillRect(0, -40, KIT.sup.range, 80); }
      ctx.restore();
    }
    for (const q of S.parts) {
      ctx.globalAlpha = Math.max(0, q.life * 2);
      if (q.ring) { ctx.strokeStyle = q.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(q.x, q.y, KIT.slam.r * (1 - q.life / 0.35) + 10, 0, 7); ctx.stroke(); }
      else { ctx.fillStyle = q.col; ctx.fillRect(q.x, q.y, q.r, q.r); }
    }
    ctx.globalAlpha = 1;
    // 雾
    ctx.save();
    ctx.beginPath(); ctx.rect(-50, -50, MAP + 100, MAP + 100); ctx.arc(MAP / 2, MAP / 2, S.ring, 0, Math.PI * 2, true);
    ctx.fillStyle = "rgba(120,80,200,0.32)"; ctx.fill("evenodd");
    ctx.strokeStyle = "rgba(200,180,255,0.6)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(MAP / 2, MAP / 2, S.ring, 0, 7); ctx.stroke();
    ctx.restore();
    // 飘字
    ctx.textAlign = "center";
    for (const x of S.texts) {
      ctx.globalAlpha = Math.min(1, x.life * 2); ctx.fillStyle = x.col;
      ctx.font = x.big ? "bold 18px 'Songti SC',serif" : "bold 16px system-ui";
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 3; ctx.strokeText(x.t, x.x, x.y); ctx.fillText(x.t, x.x, x.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    drawHUD();
  }
  function drawUnit(v, ghost) {
    ctx.save(); ctx.translate(v.x, v.y);
    if (ghost || (v.me && v.inBush)) ctx.globalAlpha = 0.55;
    const sh = 1 - Math.min(0.5, v.z / 300); // 跳得越高影子越小
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(0, R * 0.7, R * sh, R * 0.45 * sh, 0, 0, 7); ctx.fill();
    ctx.translate(0, -v.z); const sc = 1 + v.z / 500; ctx.scale(sc, sc);
    if (v.slam) { ctx.strokeStyle = "rgba(255,224,138,.8)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R + 8, 0, 7); ctx.stroke(); }
    // 挥砍弧
    if (v.swingT > 0) {
      ctx.save(); ctx.rotate(v.swingA); ctx.strokeStyle = `rgba(230,240,255,${v.swingT / 0.18})`; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0, 0, KIT.atk.range * 0.8, -KIT.atk.arc / 2, KIT.atk.arc / 2); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = v.hurtT > 0 ? "#fff" : v.col.body; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = v.col.glow; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#f1d9b8"; ctx.beginPath(); ctx.arc(Math.cos(v.face) * 6, Math.sin(v.face) * 6 - 4, 10, 0, 7); ctx.fill();
    ctx.save(); ctx.rotate(v.face); ctx.strokeStyle = "#e6eefa"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(R - 4, 8); ctx.lineTo(R + 22, 8); ctx.stroke(); ctx.restore();
    ctx.globalAlpha = 1;
    // 名字、血条
    const bw = 58;
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(-bw / 2, -R - 22, bw, 8);
    ctx.fillStyle = v.me ? "#7dff9a" : "#ff6b7a"; ctx.fillRect(-bw / 2, -R - 22, bw * Math.max(0, v.hp / v.max), 8);
    ctx.font = "12px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText(v.name, 0, -R - 28);
    if (v.me) { // 弹药
      for (let i = 0; i < KIT.ammo; i++) {
        ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(-bw / 2 + i * (bw / 3) + 1, R + 8, bw / 3 - 2, 5);
        const k = i < v.ammo ? 1 : i === v.ammo ? v.reloadT / KIT.reload : 0;
        ctx.fillStyle = "#ffb347"; ctx.fillRect(-bw / 2 + i * (bw / 3) + 1, R + 8, (bw / 3 - 2) * k, 5);
      }
    }
    ctx.restore();
  }
  function drawHUD() {
    const u = me(), left = S.units.filter((x) => !x.dead).length;
    ctx.textAlign = "left"; ctx.font = "bold 15px system-ui"; ctx.fillStyle = "#f3d27a";
    ctx.fillText(`剩余 ${left} 人　击倒 ${u.kills}`, 14, 24);
    ctx.font = "13px system-ui"; ctx.fillStyle = "#cfc9e6";
    const fogIn = Math.max(0, 20 - S.time);
    ctx.fillText(fogIn > 0 ? `长夜之雾 ${Math.ceil(fogIn)} 秒后开始收缩` : "长夜之雾正在收缩", 14, 44);
    // 大招充能
    const k = u.sup / KIT.sup.charge, x = W - 14 - 120, y = 16;
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(x, y, 120, 8); ctx.fillStyle = k >= 1 ? "#dff3ff" : "#9fd1ff"; ctx.fillRect(x, y, 120 * k, 8);
    ctx.textAlign = "right"; ctx.fillStyle = "#cfe9ff"; ctx.fillText(k >= 1 ? "大招就绪" : "大招充能", W - 14, 40);
    // 小地图
    const m = Math.min(110, W * 0.22), mx = W - 14 - m, my = 50, sc = m / MAP;
    ctx.fillStyle = "rgba(10,8,22,.7)"; ctx.fillRect(mx, my, m, m);
    ctx.save(); ctx.beginPath(); ctx.rect(mx, my, m, m); ctx.clip();
    ctx.strokeStyle = "rgba(200,180,255,.7)"; ctx.beginPath(); ctx.arc(mx + m / 2, my + m / 2, S.ring * sc, 0, 7); ctx.stroke(); ctx.restore();
    ctx.fillStyle = "#6a5c94"; for (const w of S.walls) ctx.fillRect(mx + w.x * sc, my + w.y * sc, Math.max(1, w.w * sc), Math.max(1, w.h * sc));
    for (const v of S.units) { if (v.dead || (v !== u && !visible(u, v))) continue; ctx.fillStyle = v === u ? "#7dff9a" : "#ff6b7a"; ctx.fillRect(mx + v.x * sc - 2, my + v.y * sc - 2, 4, 4); }
  }

  function loop(t) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (!paused && !S.over) update(dt);
    else if (S.over) { for (const q of S.parts) q.life -= dt; S.parts = S.parts.filter((q) => q.life > 0); }
    draw();
  }

  // ---------- 键盘鼠标 ----------
  const kd = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    input.keys[e.code] = true;
    if (paused || S.over) return;
    if (e.code === "KeyJ") api.attack(null);
    if (e.code === "KeyU") api.super(null);
    if (e.code === "Space" || e.code.startsWith("Shift")) { e.preventDefault(); api.dash(null); }
    if (e.code === "KeyK" || e.code === "KeyE") api.jump();
  };
  const ku = (e) => { input.keys[e.code] = false; };
  const mouseAng = (e) => {
    const r = canvas.getBoundingClientRect(), u = me();
    const cx = clamp(u.x, W / 2 / zoom, MAP - W / 2 / zoom), cy = clamp(u.y, H / 2 / zoom, MAP - H / 2 / zoom);
    const wx = (e.clientX - r.left - W / 2) / zoom + cx, wy = (e.clientY - r.top - H / 2) / zoom + cy;
    return [wx - u.x, wy - u.y];
  };
  const md = (e) => { if (e.pointerType !== "mouse" || paused || S.over) return; const v = mouseAng(e); if (e.button === 2) api.super(v); else api.attack(v); };
  const cm = (e) => e.preventDefault();
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const releaseAll = () => { for (const k in input.keys) input.keys[k] = false; }; // 切到别的窗口 / 应用：按着的键全部当松开
  const onVis = () => { if (document.hidden) releaseAll(); };
  addEventListener("blur", releaseAll); document.addEventListener("visibilitychange", onVis);
  canvas.addEventListener("pointerdown", md); canvas.addEventListener("contextmenu", cm);
  const ro = new ResizeObserver(resize); ro.observe(canvas);

  const api = {
    start() { resize(); reset(); paused = false; },
    move(v) { input.mx = v[0]; input.my = v[1]; },
    attack(vec) { if (!paused && S && !S.over) { attack(me(), myAimTo(vec)); S.aimPreview = null; } },
    super(vec) { if (!paused && S && !S.over) { superAttack(me(), myAimTo(vec)); S.aimPreview = null; } },
    dash(vec) { if (!paused && S && !S.over) { const u = me(); const a = vec && Math.hypot(vec[0], vec[1]) > 0.2 ? Math.atan2(vec[1], vec[0]) : (Math.hypot(input.mx, input.my) > 0.2 ? Math.atan2(input.my, input.mx) : u.face); dash(u, a); } },
    jump() { if (!paused && S && !S.over) jump(me()); },
    preview(kind, vec) { if (!S) return; S.aimPreview = kind ? { kind, ang: myAimTo(vec) } : null; },
    setPaused(v) { paused = v; },
    get supReady() { return S && me().sup >= KIT.sup.charge; },
    destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", releaseAll); document.removeEventListener("visibilitychange", onVis); ro.disconnect(); }
  };
  resize(); reset();
  last = performance.now(); raf = requestAnimationFrame(loop);
  paused = true;
  return api;
}

