// 小游戏《源质蛇》：源死后碎成源质，世上出现了“蛇”。吞下源质，越长越快，别撞到自己。
import { h } from "./util.js?v=1798305750";
import { sfx } from "./sfx.js?v=1798305750";
import { miniPrep, miniRevive, AID } from "./gem-aid.js?v=1798305750";
import { miniPause, bestNote, fingerOnly } from "./mini-shell.js?v=1798305750";

export const meta = { id: "snake", name: "源质蛇", desc: "操控源质里诞生的蛇，吞下发光的源质碎片。越长越快，金色碎片分数翻倍。", icon: "∿" };

export function create(root, { onScore, api, getBest = () => 0 } = {}) {
  const canvas = h("canvas"), overlay = h("div", { class: "overlay" }), sc = h("div", { class: "sc" });
  const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const btn = (t, d) => { const b = h("button", { class: "pb dir" }, t); b.addEventListener("pointerdown", (e) => { e.preventDefault(); turn(d); }); return b; };
  const hold = miniPause({ overlay, live: () => alive, info: () => `长度 ${S.body.length}，${S.score} 分`, onHold: () => { if (S) S.queue.length = 0; }, onQuit: () => end("先到这里") });
  const bar = h("div", { class: "hud" }, h("span"), h("div", { class: "gl-right" }, sc, hold.btn));
  const pad = h("div", { class: "pad-cross" }, h("span"), btn("▲", [0, -1]), h("span"), btn("◀", [-1, 0]), h("span"), btn("▶", [1, 0]), h("span"), btn("▼", [0, 1]), h("span"));
  const stage = h("div", { class: "stage mini snake" + (touch ? " touch" : "") }, canvas, bar, pad, overlay);
  root.append(stage);
  const ctx = canvas.getContext("2d");
  let W, H, cell, cols, rows, ox, oy, raf = 0, last = 0, acc = 0, S = null, alive = false, asking = null; /* asking：正在问要不要复活 */

  /* 上面留一条给分数和暂停；画面竖长时方向键在下面，横长时在右边（样式看 .pad-right）。
     空出来的地方直接量分数条和方向键的位置：它们已经躲开了刘海和底部横条，格子跟着躲开就行 */
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const side = touch && W > H; stage.classList.toggle("pad-right", side); /* 别叫 side：网站里已经有这个类，会把画面排歪 */
    const left = Math.max(6, bar.offsetLeft - 6), top = bar.offsetTop + 36, right = side ? pad.offsetLeft - 20 : Math.min(W - 6, bar.offsetLeft + bar.offsetWidth + 6);
    const bw = right - left, bh = (touch && !side ? pad.offsetTop - 18 : H - 10) - top;
    cell = Math.max(8, Math.floor(Math.min(bw / 22, bh / 16)));
    const c = Math.max(8, Math.floor(bw / cell)), n = Math.max(8, Math.floor(bh / cell)), moved = S && (c !== cols || n !== rows);
    cols = c; rows = n; ox = left + (bw - cols * cell) / 2; oy = top + (touch && !side ? 0 : (bh - rows * cell) / 2);
    if (moved) refit();
  }
  /* 格子数变了（手机转方向、拖窗口）：蛇和碎片都收回格子里，不然碎片落在外面永远吃不到 */
  function refit() {
    S.body = S.body.map(([x, y]) => [x % cols, y % rows]);
    if (S.food && (S.food.x >= cols || S.food.y >= rows || S.body.some(([a, b]) => a === S.food.x && b === S.food.y))) place(S.food.gold);
    if (alive) { S.inv = Math.max(S.inv, 1); hud(); } /* 身子可能叠在一起，给一秒缓冲 */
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
    if (S.ward) { S.ward = false; S.inv = 1.2; sfx.shieldBreak(); hud(); return; }
    if (S.spare) { S.spare = false; S.inv = AID.mini.inv; sfx.revive(); hud(); return; }
    alive = false;
    if (!revived) {
      asking = miniRevive(overlay, {
        api, title: "蛇缠住了自己", line: `长度 ${S.body.length}，得分 ${S.score}。可以花源晶复活一次。`,
        onRevive: () => { asking = null; revived = true; alive = true; S.queue.length = 0; S.inv = AID.mini.inv; hud(); },
        onGiveUp: () => end("蛇缠住了自己")
      });
      return;
    }
    end("蛇缠住了自己");
  }
  function settle() { S.done = true; onScore && onScore(S.score); }
  function end(title) {
    alive = false; asking = null; sfx.lose();
    const note = bestNote(S.score, getBest());
    settle(); over(title, `长度 ${S.body.length}，得分 ${S.score}${note}`, "再来一次");
  }
  function place(gold = Math.random() < 0.15) {
    const taken = new Set(S.body.map(([a, b]) => b * cols + a)), free = [];
    for (let i = 0; i < cols * rows; i++) if (!taken.has(i)) free.push(i);
    if (!free.length) { end("源质被吞光了"); return; } /* 蛇占满了整片格子 */
    const i = free[Math.floor(Math.random() * free.length)];
    S.food = { x: i % cols, y: Math.floor(i / cols), gold };
  }
  function turn(d) {
    if (!alive || hold.on) return;
    const l = S.queue.length ? S.queue[S.queue.length - 1] : S.dir;
    if (d[0] === l[0] || d[1] === l[1]) return; /* 同一条线上的不算：掉头不行，同方向再按没用。按住方向键会一直重复发，以前全排进队里，后面真要转弯就慢几步 */
    if (S.queue.length < 3) S.queue.push(d);
  }
  function step() {
    if (S.queue.length) S.dir = S.queue.shift();
    const [hx, hy] = S.body[0], nx = (hx + S.dir[0] + cols) % cols, ny = (hy + S.dir[1] + rows) % rows;
    if (S.inv <= 0 && S.body.some(([a, b], i) => i < S.body.length - 1 && a === nx && b === ny)) { crash(); return; }
    S.body.unshift([nx, ny]);
    if (nx === S.food.x && ny === S.food.y) { S.food.gold ? sfx.bless() : sfx.coin(); S.score += S.food.gold ? 30 : 10; S.speed = Math.min(16, S.speed + 0.35); hud(); place(); }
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
    ctx.globalAlpha = S.inv > 0 && Math.sin(S.inv * 22) > 0 ? 0.45 : 1; /* 无敌时一闪一闪 */
    S.body.forEach(([x, y], i) => {
      const k = 1 - i / (S.body.length + 4);
      ctx.fillStyle = i === 0 ? "#c8b4ff" : `rgba(${110 + 60 * k},${90 + 50 * k},${200 + 40 * k},1)`;
      const pad = i === 0 ? 1 : 2 + (1 - k) * 2;
      ctx.beginPath(); ctx.roundRect(ox + x * cell + pad, oy + y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.3); ctx.fill();
      if (i === 0) { ctx.fillStyle = "#ff5c7a"; const ex = ox + x * cell + cell / 2 + S.dir[0] * cell * 0.2, ey = oy + y * cell + cell / 2 + S.dir[1] * cell * 0.2;
        ctx.beginPath(); ctx.arc(ex - S.dir[1] * cell * 0.18, ey - S.dir[0] * cell * 0.18, 2, 0, 7); ctx.arc(ex + S.dir[1] * cell * 0.18, ey + S.dir[0] * cell * 0.18, 2, 0, 7); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
  }
  function loop(t) { raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (alive && !hold.on && S.inv > 0) { S.inv -= dt; if (S.inv <= 0) hud(); } /* 过了就把「无敌」两个字去掉 */
    if (alive && !hold.on) { acc += dt; while (acc > 1 / S.speed && alive) { acc -= 1 / S.speed; step(); } } draw(); }
  function over(title, text, label) {
    miniPrep(overlay, { title, api, startLabel: label, lines: [text], onStart: (aids) => { S = null; resize(); reset(aids); acc = 0; sfx.go(); } });
  }
  const map = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  const kd = (e) => { if (!map[e.code] || /INPUT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); if (!e.repeat) turn(map[e.code]); };
  /* 滑动转向：手指还没抬就转，不抬手也能接着往别的方向滑。以前要等手指离开屏幕才转 */
  let sx = 0, sy = 0, sid = null;
  canvas.addEventListener("touchstart", (e) => { const t = e.changedTouches[0]; sid = t.identifier; sx = t.clientX; sy = t.clientY; e.preventDefault(); }, { passive: false });
  canvas.addEventListener("touchmove", (e) => { e.preventDefault();
    for (const t of e.changedTouches) { if (t.identifier !== sid) continue; const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) continue;
      turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]); sx = t.clientX; sy = t.clientY; } }, { passive: false });
  addEventListener("keydown", kd);
  const ro = new ResizeObserver(() => { resize(); }); ro.observe(canvas);
  resize(); last = performance.now(); raf = requestAnimationFrame(loop);
  over("源质蛇", (fingerOnly() ? "在屏幕上滑动转向，不用抬手；也可以按方向键。" : "方向键 / WASD 转向，Esc 暂停。") + "\n穿墙会从另一边出来，别撞到自己。", "开始");
  return { destroy() { cancelAnimationFrame(raf); hold.destroy(); asking && asking.stop(); if (S && !S.done && S.score > 0) settle(); /* 玩到一半就离开：分数照样记 */ removeEventListener("keydown", kd); ro.disconnect(); } };
}

