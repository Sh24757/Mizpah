// 小游戏《月下残影》：最早的俯视版。乐尼在神月下击退不死者。
import { h } from "./util.js?v=1798262786";
import { sfx } from "./sfx.js?v=1798262786";
import { miniPrep, miniRevive, AID } from "./gem-aid.js?v=1798262786";
import { miniPause, bestNote, fingerOnly } from "./mini-shell.js?v=1798262786";

export const meta = { id: "topdown", name: "月下残影", desc: "俯视视角，四面八方涌来的不死者。挥砍、冲刺，撑过一夜又一夜。", icon: "☾" };

export function create(root, { onScore, api, getBest = () => 0 } = {}) {
  const canvas = h("canvas");
  const hearts = h("div", { class: "hearts" }), sc = h("div", { class: "sc" });
  const overlay = h("div", { class: "overlay" });
  const atk = h("button", { class: "pb big" }, "斩"), dsh = h("button", { class: "pb" }, "冲");
  const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const hold = miniPause({ overlay, live: () => !dead, info: () => `第 ${S.wave} 夜，${S.score} 分`, onHold: () => releaseAll(), onQuit: () => end("先到这里"), keys: ["Enter"] /* 空格是挥砍，倒下那一下还在按，不能算开始 */ });
  root.append(h("div", { class: "stage mini" + (touch ? " touch" : "") }, canvas,
    h("div", { class: "hud" }, hearts, h("div", { class: "gl-right" }, sc, hold.btn)),
    h("div", { class: "pad1", "data-sfx": "none" }, dsh, atk), overlay));

  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, raf = 0, last = 0, dead = true, S, asking = null, slash = false; /* asking：正在问要不要复活；slash：「斩」按着没松 */
  const keys = {}, stick = { on: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(300, r.width); H = Math.max(300, r.height);
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function hud() {
    const cap = S.p.maxHp || 5;
    hearts.textContent = "♥".repeat(Math.max(0, S.p.hp)) + "♡".repeat(Math.max(0, cap - S.p.hp));
    sc.textContent = `第 ${S.wave} 夜 · ${S.score} 分`;
  }
  let aid = { shield: false, life: false }, revived = false;
  function reset(pick) {
    if (pick) { aid = pick; revived = false; }
    const hp = 5 + (aid.life ? 1 : 0);
    S = { p: { x: W / 2, y: H / 2, r: 14, hp, maxHp: hp, fx: 1, fy: 0, inv: aid.shield ? 2.4 : 0, atkCd: 0, atkT: 0, dashCd: 0, dashT: 0, regen: 0, ward: !!aid.shield },
      foes: [], shots: [], parts: [], orbs: [], texts: [], wave: 0, toSpawn: 0, spawnT: 0, score: 0, combo: 0, comboT: 0, shake: 0, banner: 0, time: 0 };
    dead = false; nextWave(); hud();
  }
  function nextWave() {
    S.wave++; if (S.wave > 1) sfx.night(); S.toSpawn = S.wave % 5 === 0 ? 3 + S.wave : 4 + S.wave * 2; S.spawnT = 1.2; S.banner = 2;
    if (S.wave % 5 === 0) spawn("boss");
  }
  function spawn(type) {
    const side = Math.floor(Math.random() * 4);
    const x = side === 0 ? -20 : side === 1 ? W + 20 : rand(0, W), y = side === 2 ? -20 : side === 3 ? H + 20 : rand(0, H), w = S.wave;
    const T = { walker: { r: 13, hp: 2, sp: 48 + w * 2, col: "#6f8f7a", pts: 10 }, runner: { r: 10, hp: 1, sp: 105 + w * 3, col: "#9db09f", pts: 15 },
      brute: { r: 22, hp: 6 + Math.floor(w / 2), sp: 34 + w, col: "#4f6b5c", pts: 40 }, boss: { r: 34, hp: 25 + w * 5, sp: 40, col: "#2b2340", pts: 300 } }[type];
    S.foes.push({ type, x, y, vx: 0, vy: 0, hit: 0, shootT: 2, wob: rand(0, 6), ...T, maxHp: T.hp });
  }
  const pick = () => { const r = Math.random(); return S.wave >= 3 && r < 0.15 ? "brute" : S.wave >= 2 && r < 0.45 ? "runner" : "walker"; };
  function burst(x, y, col, n = 10, sp = 160) { for (let i = 0; i < n; i++) { const a = rand(0, 7), v = rand(sp * 0.3, sp); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.7), col, r: rand(1.5, 3.5) }); } }
  function attack() {
    const p = S.p; if (p.atkCd > 0 || dead || hold.on) return;
    p.atkCd = 0.32; p.atkT = 0.14; sfx.swing(false, "lenie");
    const fa = Math.atan2(p.fy, p.fx); let any = false;
    for (const e of S.foes) {
      const d = dist(p, e); if (d > 62 + e.r) continue;
      let da = Math.atan2(e.y - p.y, e.x - p.x) - fa; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > 1.95 && d > e.r + p.r) continue;
      e.hp--; e.hit = 0.12; any = true;
      const k = e.type === "boss" ? 60 : e.type === "brute" ? 140 : 320; e.vx += Math.cos(fa) * k; e.vy += Math.sin(fa) * k; burst(e.x, e.y, "#cfe8ff", 5, 120);
    }
    S.shots = S.shots.filter((s) => { if (Math.hypot(s.x - p.x, s.y - p.y) < 62) { burst(s.x, s.y, "#b59cff", 6); S.score += 5; return false; } return true; });
    if (any) { S.shake = Math.max(S.shake, 3); sfx.hit(false); }
  }
  function dash() { const p = S.p; if (p.dashCd > 0 || dead || hold.on) return; sfx.dash("lenie"); p.dashCd = 0.9; p.dashT = 0.16; p.inv = Math.max(p.inv, 0.25); burst(p.x, p.y, "#e9e2c9", 8, 90); }
  function hurt(n) {
    const p = S.p; if (p.inv > 0 || dead) return;
    if (p.ward) { p.ward = false; p.inv = 0.8; burst(p.x, p.y, "#f3d27a", 16, 180); sfx.shieldBreak(); hud(); return; }
    p.hp -= n; p.inv = 1; S.combo = 0; S.shake = 8; burst(p.x, p.y, "#ff6b6b", 14, 200); sfx.hurt();
    if (p.hp <= 0) {
      p.hp = 0; dead = true; releaseAll();
      if (!revived) {
        asking = miniRevive(overlay, {
          api, title: "长夜吞没了你", line: `撑到了第 ${S.wave} 夜，得分 ${S.score}。可以花源晶复活一次。`,
          onRevive: () => { asking = null; revived = true; dead = false; p.hp = Math.max(2, Math.ceil((p.maxHp || 5) * 0.6)); p.inv = AID.mini.inv; S.foes = S.foes.filter((e) => dist(e, p) > 90); hud(); sfx.revive(); },
          onGiveUp: () => end("长夜吞没了你")
        });
      } else end("长夜吞没了你");
    }
    hud();
  }
  function settle() { S.done = true; onScore && onScore(S.score); }
  function end(title) {
    dead = true; asking = null; sfx.lose();
    const note = bestNote(S.score, getBest());
    settle(); over(title, `撑到了第 ${S.wave} 夜，得分 ${S.score}${note}`, "再来一次");
  }
  /* 松开方向键、摇杆和「斩」：暂停、切到别的窗口时用，不然收不到松开的消息，会一直往那边走 */
  function releaseAll() { for (const k in keys) keys[k] = false; stick.on = false; stick.dx = stick.dy = 0; slash = false; atk.classList.remove("on"); }
  function update(dt) {
    const p = S.p; S.time += dt;
    let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    let my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (stick.on) { mx = stick.dx; my = stick.dy; }
    const ml = Math.hypot(mx, my);
    if (ml > 0.15) { const n = Math.max(1, ml); mx /= n; my /= n; const f = Math.hypot(mx, my); p.fx = mx / f; p.fy = my / f; } else mx = my = 0;
    const sp = p.dashT > 0 ? 560 : 190; if (p.dashT > 0) { mx = mx || p.fx; my = my || p.fy; }
    p.x = clamp(p.x + mx * sp * dt, p.r, W - p.r); p.y = clamp(p.y + my * sp * dt, p.r, H - p.r);
    if (slash || keys.KeyJ || keys.Space) attack(); /* 按住就一直挥，不用连点 */
    p.atkCd -= dt; p.atkT -= dt; p.dashCd -= dt; p.dashT -= dt; p.inv -= dt;
    if (p.hp < (p.maxHp || 5)) { p.regen += dt; if (p.regen > 14) { p.regen = 0; p.hp++; hud(); } }
    if (S.toSpawn > 0) { S.spawnT -= dt; if (S.spawnT <= 0) { spawn(pick()); S.toSpawn--; S.spawnT = Math.max(0.25, 1.1 - S.wave * 0.06); } }
    else if (!S.foes.length) { nextWave(); hud(); }
    for (const e of S.foes) {
      const a = Math.atan2(p.y - e.y, p.x - e.x); e.wob += dt * 3;
      const sw = e.type === "walker" ? Math.sin(e.wob) * 0.5 : 0;
      e.x += (Math.cos(a + sw) * e.sp + e.vx) * dt; e.y += (Math.sin(a + sw) * e.sp + e.vy) * dt;
      e.vx *= Math.pow(0.02, dt); e.vy *= Math.pow(0.02, dt); e.hit -= dt;
      if (e.type === "boss") { e.shootT -= dt; if (e.shootT <= 0) { e.shootT = Math.max(1.1, 2.4 - S.wave * 0.05);
        for (let i = 0; i < 8; i++) { const b = i / 8 * Math.PI * 2 + S.time; S.shots.push({ x: e.x, y: e.y, vx: Math.cos(b) * 120, vy: Math.sin(b) * 120, life: 5 }); } } }
      if (dist(e, p) < e.r + p.r - 2) hurt(e.type === "boss" ? 2 : 1);
    }
    for (let i = 0; i < S.foes.length; i++) for (let j = i + 1; j < S.foes.length; j++) {
      const a = S.foes[i], b = S.foes[j], d = dist(a, b), m = a.r + b.r;
      if (d > 0 && d < m) { const k = (m - d) / 2, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d; a.x -= ux * k; a.y -= uy * k; b.x += ux * k; b.y += uy * k; }
    }
    S.foes = S.foes.filter((e) => {
      if (e.hp > 0) return true;
      S.combo++; S.comboT = 2.2; const pts = Math.round(e.pts * (1 + Math.floor(S.combo / 5) * 0.5)); S.score += pts;
      S.texts.push({ x: e.x, y: e.y, t: "+" + pts, life: 0.9 }); burst(e.x, e.y, e.type === "boss" ? "#b59cff" : "#a9c9b0", e.type === "boss" ? 40 : 14, 220); sfx.foeDie(e.type === "boss");
      if (e.type === "boss" || Math.random() < 0.06) S.orbs.push({ x: e.x, y: e.y, life: 10 }); hud(); return false;
    });
    S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
    for (const b of S.shots) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (Math.hypot(b.x - p.x, b.y - p.y) < p.r + 5) { b.life = 0; hurt(1); } }
    S.shots = S.shots.filter((b) => b.life > 0);
    S.orbs = S.orbs.filter((o) => { o.life -= dt; if (Math.hypot(o.x - p.x, o.y - p.y) < p.r + 10) { p.hp = Math.min(p.maxHp || 5, p.hp + 1); sfx.heal(); hud(); return false; } return o.life > 0; });
    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.9; q.vy *= 0.9; q.life -= dt; }
    S.parts = S.parts.filter((q) => q.life > 0);
    for (const t of S.texts) { t.y -= 30 * dt; t.life -= dt; } S.texts = S.texts.filter((t) => t.life > 0);
    S.shake = Math.max(0, S.shake - dt * 30); S.banner -= dt;
  }
  function draw() {
    const p = S.p; ctx.save();
    if (S.shake > 0 && !dead && !hold.on) ctx.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake));
    const g = ctx.createRadialGradient(W * 0.75, H * 0.15, 10, W * 0.5, H * 0.5, Math.max(W, H));
    g.addColorStop(0, "#2a2550"); g.addColorStop(0.5, "#141228"); g.addColorStop(1, "#08070f"); ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = "rgba(240,230,200,0.85)"; ctx.beginPath(); const my = Math.max(84, H * 0.14); /* 屏幕矮时往下挪，不跟右上角的分数叠在一起 */ ctx.arc(W * 0.82, my, 26, 0, 7); ctx.fill();
    ctx.fillStyle = "#151329"; ctx.beginPath(); ctx.arc(W * 0.82 + 10, my - 6, 22, 0, 7); ctx.fill();
    for (const o of S.orbs) { ctx.fillStyle = "#9ff0b0"; ctx.beginPath(); ctx.arc(o.x, o.y + Math.sin(S.time * 4) * 3, 6, 0, 7); ctx.fill(); }
    for (const e of S.foes) {
      ctx.fillStyle = e.hit > 0 ? "#fff" : e.col; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fill();
      ctx.fillStyle = e.type === "boss" ? "#c9b3ff" : "#ff5c5c"; const a = Math.atan2(p.y - e.y, p.x - e.x);
      ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * 0.4, e.y + Math.sin(a) * e.r * 0.4, Math.max(2, e.r * 0.15), 0, 7); ctx.fill();
      if (e.maxHp > 2) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r * 2, 4); ctx.fillStyle = "#e66"; ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r * 2 * e.hp / e.maxHp, 4); }
    }
    ctx.fillStyle = "#b59cff"; for (const b of S.shots) { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, 7); ctx.fill(); }
    if (p.inv > 0 && Math.sin(S.time * 40) > 0) ctx.globalAlpha = 0.45;
    const fa = Math.atan2(p.fy, p.fx);
    if (p.atkT > 0) { ctx.strokeStyle = `rgba(220,240,255,${p.atkT / 0.14})`; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(p.x, p.y, 48, fa - 1.1, fa + 1.1); ctx.stroke(); }
    if (p.ward) { ctx.strokeStyle = "rgba(243,210,122,0.85)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 7, 0, 7); ctx.stroke(); }
    ctx.fillStyle = "#3a5a8c"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.fillStyle = "#e9d9b4"; ctx.beginPath(); ctx.arc(p.x + p.fx * 4, p.y + p.fy * 4 - 2, 7, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    for (const q of S.parts) { ctx.globalAlpha = Math.max(0, q.life * 1.6); ctx.fillStyle = q.col; ctx.fillRect(q.x, q.y, q.r, q.r); }
    ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.font = "bold 14px system-ui"; ctx.fillStyle = "#f3d27a";
    for (const t of S.texts) ctx.fillText(t.t, t.x, t.y);
    if (S.banner > 0 && !dead && !hold.on) { ctx.globalAlpha = Math.min(1, S.banner); ctx.font = "bold 28px 'Songti SC',serif"; ctx.fillText(`第 ${S.wave} 夜`, W / 2, H * 0.3); ctx.globalAlpha = 1; }
    ctx.restore();
    if (stick.on) { ctx.globalAlpha = 0.35; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 44, 0, 7); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(stick.ox + stick.dx * 44, stick.oy + stick.dy * 44, 18, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
  function loop(t) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (!dead && !hold.on) update(dt); if (S) draw(); }
  function over(title, text, btn) {
    miniPrep(overlay, { title, api, startLabel: btn, lines: [text], onStart: (aids) => { resize(); reset(aids); sfx.go(); } });
  }
  const kd = (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (!overlay.hidden) { if (e.code.startsWith("Arrow") || (e.code === "Space" && !overlay.contains(e.target))) e.preventDefault(); return; } /* 倒下时还按着：别让网页跟着往下滚 */
    keys[e.code] = true;
    if (e.code === "KeyJ" || e.code === "Space") { attack(); e.preventDefault(); }
    if (e.code === "KeyK" || e.code.startsWith("Shift")) { dash(); e.preventDefault(); }
    if (e.code.startsWith("Arrow")) e.preventDefault(); };
  const ku = (e) => { keys[e.code] = false; };
  const pos = (t) => { const r = canvas.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; };
  canvas.addEventListener("touchstart", (e) => { for (const t of e.changedTouches) { const q = pos(t); if (!stick.on && q.x < W * 0.6) Object.assign(stick, { on: true, id: t.identifier, ox: q.x, oy: q.y, dx: 0, dy: 0 }); } e.preventDefault(); }, { passive: false });
  canvas.addEventListener("touchmove", (e) => { for (const t of e.changedTouches) if (t.identifier === stick.id) { const q = pos(t); let dx = (q.x - stick.ox) / 44, dy = (q.y - stick.oy) / 44; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } stick.dx = dx; stick.dy = dy; } e.preventDefault(); }, { passive: false });
  const te = (e) => { for (const t of e.changedTouches) if (t.identifier === stick.id) stick.on = false; };
  canvas.addEventListener("touchend", te); canvas.addEventListener("touchcancel", te);
  const slashOff = () => { slash = false; atk.classList.remove("on"); };
  atk.addEventListener("pointerdown", (e) => { e.preventDefault(); try { atk.setPointerCapture(e.pointerId); } catch (_) {} slash = true; atk.classList.add("on"); attack(); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) atk.addEventListener(ev, slashOff);
  dsh.addEventListener("pointerdown", (e) => { e.preventDefault(); dash(); });
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize(); reset(); dead = true; draw();
  last = performance.now(); raf = requestAnimationFrame(loop);
  over("月下残影", fingerOnly() ? "左边屏幕拖动走位，右下角「斩」挥砍、「冲」冲刺。\n「斩」按住会一直挥。" : "WASD / 方向键走位，J 挥砍（按住会一直挥）。\nK 冲刺，Esc 暂停。", "开始");
  return { destroy() { cancelAnimationFrame(raf); hold.destroy(); asking && asking.stop(); if (S && !S.done && S.score > 0) settle(); /* 打到一半就离开：分数照样记 */ removeEventListener("keydown", kd); removeEventListener("keyup", ku); ro.disconnect(); } };
}

