// 小游戏《源质蛇》：源死后碎成源质，世上出现了“蛇”。吞下源质，越长越快，别撞到自己。
import { h } from "./util.js?v=1798242491";
import { sfx } from "./sfx.js?v=1798242491";
import { miniPrep, miniRevive, AID } from "./gem-aid.js?v=1798242491";

export const meta = { id: "snake", name: "源质蛇", desc: "操控源质里诞生的蛇，吞下发光的源质碎片。越长越快，金色碎片分数翻倍。", icon: "∿" };

export function create(root, { onScore, api } = {}) {
  const canvas = h("canvas"), overlay = h("div", { class: "overlay" }), sc = h("div", { class: "sc" });
  const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const btn = (t, d) => { const b = h("button", { class: "pb dir" }, t); b.addEventListener("pointerdown", (e) => { e.preventDefault(); turn(d); }); return b; };
  root.append(h("div", { class: "stage" + (touch ? " touch" : "") }, canvas, h("div", { class: "hud" }, h("span"), sc),
    h("div", { class: "pad-cross" }, h("span"), btn("▲", [0, -1]), h("span"), btn("◀", [-1, 0]), h("span"), btn("▶", [1, 0]), h("span"), btn("▼", [0, 1]), h("span")), overlay));
  const ctx = canvas.getContext("2d");
  let W, H, cell, cols, rows, ox, oy, raf = 0, last = 0, acc = 0, S = null, alive = false;

  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = 22; cell = Math.floor(Math.min(W / cols, (H - (touch ? 150 : 20)) / 16)); rows = Math.floor((H - (touch ? 150 : 20)) / cell);
    cols = Math.floor(W / cell); ox = (W - cols * cell) / 2; oy = touch ? 10 : (H - rows * cell) / 2;
  }
  let aid = { shield: false, life: false }, revived = false;
  function reset(pick) {
    if (pick) { aid = pick; revived = false; }
    const cx = Math.floor(cols / 2), cy = Math.floor(rows / 2);
    S = { body: [[cx, cy], [cx - 1, cy], [cx - 2, cy]], dir: [1, 0], queue: [], food: null, score: 0, speed: 7, t: 0,
      ward: !!aid.shield, spare: !!aid.life, inv: 0 };
    place(); alive = true; hud();
  }
  function hud() {
    if (!S) return;
    const bits = [S.score + " 分"];
    if (S.ward) bits.push("护盾");
    if (S.spare) bits.push("额外生命");
    if (S.inv > 0) bits.push("无敌");
    sc.textContent = bits.join(" · ");
  }
  function crash() {
    if (S.inv > 0) return;
    if (S.ward) { S.ward = false; S.inv = 1.2; sfx.block(); hud(); return; }
    if (S.spare) { S.spare = false; S.inv = AID.mini.inv; sfx.revive(); hud(); return; }
    alive = false;
    if (!revived) {
      miniRevive(overlay, {
        api, title: "蛇缠住了自己", line: `长度 ${S.body.length}，得分 ${S.score}。可以花源晶复活一次。`,
        onRevive: () => { revived = true; alive = true; S.inv = AID.mini.inv; sfx.revive(); },
        onGiveUp: () => { onScore && onScore(S.score); over("蛇缠住了自己", `长度 ${S.body.length}，得分 ${S.score}`, "再来一次"); }
      });
      return;
    }
    onScore && onScore(S.score);
    over("蛇缠住了自己", `长度 ${S.body.length}，得分 ${S.score}`, "再来一次");
  }
  function place() {
    let x, y;
    do { x = Math.floor(Math.random() * cols); y = Math.floor(Math.random() * rows); } while (S.body.some(([a, b]) => a === x && b === y));
    S.food = { x, y, gold: Math.random() < 0.15 };
  }
  function turn(d) {
    if (!alive) return;
    const lastDir = S.queue.length ? S.queue[S.queue.length - 1] : S.dir;
    if (d[0] === -lastDir[0] && d[1] === -lastDir[1]) return;
    if (S.queue.length < 3) S.queue.push(d);
  }
  function step() {
    if (S.queue.length) S.dir = S.queue.shift();
    const [hx, hy] = S.body[0], nx = (hx + S.dir[0] + cols) % cols, ny = (hy + S.dir[1] + rows) % rows;
    if (S.inv <= 0 && S.body.some(([a, b], i) => i < S.body.length - 1 && a === nx && b === ny)) { crash(); return; }
    S.body.unshift([nx, ny]);
    if (nx === S.food.x && ny === S.food.y) { S.score += S.food.gold ? 30 : 10; S.speed = Math.min(16, S.speed + 0.35); hud(); place(); }
    else S.body.pop();
  }
  function draw() {
    ctx.fillStyle = "#0b0a17"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#141230"; ctx.fillRect(ox, oy, cols * cell, rows * cell);
    ctx.strokeStyle = "rgba(155,134,255,0.06)";
    for (let i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + rows * cell); ctx.stroke(); }
    for (let j = 0; j <= rows; j++) { ctx.beginPath(); ctx.moveTo(ox, oy + j * cell); ctx.lineTo(ox + cols * cell, oy + j * cell); ctx.stroke(); }
    if (!S) return;
    const f = S.food, pulse = 0.7 + 0.3 * Math.sin(performance.now() / 150);
    ctx.fillStyle = f.gold ? "#ffd36b" : "#9fe7ff"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14 * pulse;
    ctx.beginPath(); const fx = ox + f.x * cell + cell / 2, fy = oy + f.y * cell + cell / 2;
    ctx.moveTo(fx, fy - cell * 0.4); ctx.lineTo(fx + cell * 0.3, fy); ctx.lineTo(fx, fy + cell * 0.4); ctx.lineTo(fx - cell * 0.3, fy); ctx.fill(); ctx.shadowBlur = 0;
    S.body.forEach(([x, y], i) => {
      const k = 1 - i / (S.body.length + 4);
      ctx.fillStyle = i === 0 ? "#c8b4ff" : `rgba(${110 + 60 * k},${90 + 50 * k},${200 + 40 * k},1)`;
      const pad = i === 0 ? 1 : 2 + (1 - k) * 2;
      ctx.beginPath(); ctx.roundRect(ox + x * cell + pad, oy + y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.3); ctx.fill();
      if (i === 0) { ctx.fillStyle = "#ff5c7a"; const ex = ox + x * cell + cell / 2 + S.dir[0] * cell * 0.2, ey = oy + y * cell + cell / 2 + S.dir[1] * cell * 0.2;
        ctx.beginPath(); ctx.arc(ex - S.dir[1] * cell * 0.18, ey - S.dir[0] * cell * 0.18, 2, 0, 7); ctx.arc(ex + S.dir[1] * cell * 0.18, ey + S.dir[0] * cell * 0.18, 2, 0, 7); ctx.fill(); }
    });
  }
  function loop(t) { raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (S && S.inv > 0) S.inv -= dt;
    if (alive) { acc += dt; while (acc > 1 / S.speed && alive) { acc -= 1 / S.speed; step(); } } draw(); }
  function over(title, text, label) {
    miniPrep(overlay, { title, api, startLabel: label, lines: [text], onStart: (pick) => { resize(); reset(pick); } });
  }
  const map = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  const kd = (e) => { if (map[e.code]) { e.preventDefault(); turn(map[e.code]); } };
  let sx = 0, sy = 0;
  canvas.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; e.preventDefault(); }, { passive: false });
  canvas.addEventListener("touchend", (e) => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]); });
  addEventListener("keydown", kd);
  const ro = new ResizeObserver(() => { resize(); }); ro.observe(canvas);
  resize(); last = performance.now(); raf = requestAnimationFrame(loop);
  over("源质蛇", "方向键 / WASD 转向，手机上滑动屏幕或按方向键。穿墙会从另一边出来。", "开始");
  return { destroy() { cancelAnimationFrame(raf); removeEventListener("keydown", kd); ro.disconnect(); } };
}

