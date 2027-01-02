/* 会碎会滚（2027-01-01，站长看了 Godot 的物理以后要的；没用 Godot，自己写的）。说明在 开发说明.md「碎片」。
   以前箱子、酒桶一打就没了，只冒点木屑。现在碎成一块一块的：木板、铁箍、桶盖、石头，会弹、会滚、会躺平，过一会儿慢慢没掉。
   人跑过去会踢开，挥刀、爆炸会把它们再掀起来。骨头架子倒下会散架，盾尸倒下盾牌掉在地上转两圈。
   只管画面：碎片打不到人，不算血；有自己的随机数（rnd），不动 Math.random，掉什么东西跟以前一样。最多 MAX 块，满了先收掉躺得最久的。 */
import { sfx } from "./sfx.js?v=1798874049";

const MAX = 84, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WOOD = ["#7d6248", "#6e5640", "#8a6e52"], CASK = ["#86643f", "#7a5a3a", "#6b4e31"], RED = ["#9a4336", "#8a3a30", "#6e2c26"], STONE = ["#66728c", "#5a6680", "#48536c"], BONE = ["#ddd3b8", "#cfc7b0", "#b9ae92"], IRON = "#6d6880";

export function debrisKit(A, floor) {
  let L = [], sd = 20270101, tock = 0; const rnd = (a = 0, b = 1) => { sd = Math.imul(sd, 1664525) + 1013904223 >>> 0; return a + (b - a) * sd / 4294967296; }, pick = (a) => a[Math.floor(rnd() * a.length)];
  function put(o) {
    if (L.length >= MAX) { let k = 0; for (let i = 1; i < L.length; i++) if (L[i].rest > L[k].rest) k = i; L.splice(k, 1); }
    const q = { a: 0, va: rnd(-11, 11), rest: 0, t: 0, life: rnd(7, 10), w: 20, h: 6, dz: rnd(0, 26), cd: 0, ...o }; q.half = q.round ? q.r : 0; L.push(q); return q;
  }
  /* 一块往外飞：dir 往哪边，pow 多猛 */
  const fly = (dir, pow, up = 1) => ({ vx: dir * rnd(60, 300) * pow + rnd(-110, 110), vy: -rnd(150, 400) * (0.6 + pow * 0.4) * up });
  const puff = (x, y, c, n = 3) => { for (let i = 0; i < n; i++) L.push({ puff: true, x: x + rnd(-14, 14), y: y + rnd(-10, 6), vx: rnd(-46, 46), vy: -rnd(10, 46), r: rnd(9, 16), c, t: 0, life: rnd(0.4, 0.7) }); };

  function crate(x, y, dir = 1, pow = 1) { for (let i = 0; i < 4; i++) put({ k: "plank", x: x + rnd(-6, 6), y: y - 5 - i * 7.5, w: rnd(24, 33), h: 8, c: pick(WOOD), nail: 1, ...fly(dir, pow) }); for (const s of [-1, 1]) put({ k: "plank", x: x + s * 13, y: y - 16, a: 1.5, w: 30, h: 5, c: "#4a3826", ...fly(dir, pow) }); for (let i = 0; i < 4; i++) put({ k: "chip", x: x + rnd(-12, 12), y: y - rnd(6, 28), w: rnd(7, 13), h: 3.4, c: pick(WOOD), life: rnd(3, 5), ...fly(dir, pow * 1.2) }); puff(x, y - 14, "#8a7358"); }
  function cask(x, y, dir = 1, pow = 1, C = CASK, hot = false) { for (let i = 0; i < 5; i++) put({ k: "stave", x: x - 12 + i * 6, y: y - 19, a: 1.57 + rnd(-0.2, 0.2), w: 35, h: 8, c: pick(C), char: hot, ...fly(dir, pow) }); for (const h of [10, 27]) put({ k: "hoop", round: true, r: 14, x, y: y - h, c: IRON, va: 0, ...fly(dir, pow * 1.15, 0.6) }); put({ k: "lid", round: true, r: 11.5, x: x + dir * 4, y: y - 34, c: C[1], ...fly(dir, pow * 1.1) }); puff(x, y - 18, hot ? "#5a4a4e" : "#8a7358", hot ? 6 : 3); }
  function grave(x, y, dir = 1, pow = 1) { for (let i = 0; i < 7; i++) put({ k: "rock", x: x + rnd(-11, 11), y: y - rnd(6, 38), r: rnd(5, 11), n: 5 + Math.floor(rnd(0, 3)), s: rnd(0, 9), c: pick(STONE), ...fly(dir, pow * 0.75) }); puff(x, y - 16, "#8d97ad", 5); }
  function boards(x, y, w) { for (let a = 10; a < w - 4; a += 19) put({ k: "plank", x: x + a, y: y + 4, w: 20, h: 7, c: pick(["#6b5238", "#7a5f42"]), vx: rnd(-50, 50), vy: rnd(-90, 30) }); } /* 踩塌的木板 */
  const KIND = { crate, cask, grave, keg: (x, y, dir, pow) => { cask(x, y, dir, pow * 1.25, RED, true); for (let i = 0; i < 5; i++) put({ k: "chip", x: x + rnd(-8, 8), y: y - rnd(8, 34), w: rnd(8, 14), h: 4, c: pick(RED), char: true, life: rnd(4, 6), ...fly(i % 2 ? 1 : -1, pow) }); } };
  function smash(kind, x, y, dir, pow = 1) { const f = KIND[kind]; if (f) f(x, y, dir || 1, pow); }

  /* 怪倒下：骨头架子散开，盾、锤子、灯掉地上，石头的碎成石头。返回 true = 整个人都散了，不用再画倒下的样子 */
  function fall(f) {
    const d = f.flinchDir || -(f.face || 1), x = f.x, y = f.y, busy = L.length > MAX * 0.6, bones = (n, c = BONE) => { for (let i = 0; i < (busy ? Math.ceil(n / 2) : n); i++) put({ k: "bone", x: x + rnd(-10, 10), y: y - rnd(10, f.h * 0.75), w: rnd(13, 21), h: 4, c: pick(c), life: rnd(4, 6), ...fly(d, 0.8) }); };
    if (f.type === "archer") { bones(6); put({ k: "skull", round: true, r: 8, x, y: y - f.h * 0.88, c: "#ddd3b8", life: 6.5, ...fly(d, 1) }); return true; }
    if (f.type === "wheel") { bones(7); put({ k: "hoop", round: true, r: 20, x, y: y - 27, c: "#b9ae92", life: 6, ...fly(d, 1.3, 0.5) }); return true; }
    if (f.type === "shield") put({ k: "shield", x: x + (f.face || 1) * 18, y: y - 40, w: 42, h: 9, c: "#7288a8", life: 7, ...fly(d, 0.7) });
    else if (f.type === "brute") put({ k: "block", x: x + (f.face || 1) * 20, y: y - 40, w: 28, h: 24, c: "#5b5773", life: 7, ...fly(d, 0.5) });
    else if (f.type === "sentinel" || f.type === "gargoyle") { for (let i = 0; i < (busy ? 4 : 7); i++) put({ k: "rock", x: x + rnd(-16, 16), y: y - rnd(8, f.h * 0.8), r: rnd(6, 12), n: 6, s: rnd(0, 9), c: pick(STONE), life: rnd(4, 7), ...fly(d, 0.7) }); puff(x, y - 30, "#8d97ad", 4); return true; }
    else if (f.type === "jailer") for (let i = 0; i < 5; i++) put({ k: "hoop", round: true, r: 6, x: x + rnd(-20, 20), y: y - rnd(30, 80), c: "#8f8a9c", life: 5, ...fly(d, 0.8) });
    return false;
  }

  /* 挥刀扫到、爆炸：地上的碎片再飞起来 */
  function push(x0, x1, y0, y1, dir, pow = 0.6) { for (const q of L) if (!q.puff && q.cd <= 0 && q.x > x0 - 8 && q.x < x1 + 8 && q.y > y0 - 8 && q.y < y1 + 10) { q.cd = 0.25; q.rest = 0; q.vx += dir * rnd(90, 260) * pow; q.vy = -rnd(90, 260) * pow; q.va = rnd(-12, 12); } }
  function blast(x, y, r) { for (const q of L) { if (q.puff) continue; const dx = q.x - x, d = Math.hypot(dx, q.y - y); if (d < r * 1.25) { const k = 1 - d / (r * 1.25); q.rest = 0; q.vx += (Math.sign(dx) || 1) * (120 + 420 * k); q.vy = -(140 + 380 * k); q.va = rnd(-16, 16); } } }

  function tick(dt) {
    if (!L.length) return; tock -= dt; const S = A.S(), P = S.p, run = P.ground && Math.abs(P.vx) > 130, walls = S.plats.filter((w) => w.kind === "wall"), G = A.GROUND();
    for (const q of L) {
      q.t += dt; if (q.puff) { q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 26; continue; } if (q.cd > 0) q.cd -= dt;
      if (run && Math.abs(q.x - P.x) < 17 && Math.abs(q.y - P.y) < 22 && q.cd <= 0) { q.cd = 0.3; q.rest = 0; q.vx += P.vx * rnd(0.3, 0.75); q.vy -= rnd(60, 170); q.va = rnd(-9, 9); } /* 跑过去踢到 */
      if (q.rest > 0.3) { q.rest += dt; if ((q.chk = (q.chk || 0) + 1) % 12 || floor(q.x, q.y) - q.y < q.lie + 4) continue; q.rest = 0; } /* 躺平了就不算了，隔一会儿看看脚下的板还在不在 */
      const y0 = q.y; q.vy = Math.min(900, q.vy + 1500 * dt); q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt;
      for (const w of walls) if (q.x > w.x && q.x < w.x + w.w && q.y > G - w.h + 4) { const left = q.x - q.vx * dt <= w.x; q.x = left ? w.x - 1 : w.x + w.w + 1; q.vx *= -0.45; }
      if (q.x < 12 || q.x > A.WORLD() - 12) { q.x = clamp(q.x, 12, A.WORLD() - 12); q.vx *= -0.5; }
      const up = q.round ? q.r : q.k === "rock" ? q.r * 0.8 : Math.abs(Math.sin(q.a)) * q.w * 0.5 + Math.abs(Math.cos(q.a)) * q.h * 0.5, fl = floor(q.x, y0 - 2);
      if (q.y + up < fl || q.vy < 0) { q.rest = 0; continue; }
      q.y = fl - up; q.lie = up;
      if (q.vy > 120) { if (tock <= 0 && q.vy > 240) { tock = 0.07; sfx.tock(q.k === "rock" || q.k === "block" ? "stone" : q.k === "hoop" || q.k === "shield" ? "iron" : "wood", clamp(q.vy / 900, 0.2, 0.8)); } q.vy *= -(q.round ? 0.46 : 0.33); q.vx *= 0.8; q.va = q.round ? q.vx / q.r : q.va * -0.45 + q.vx * 0.02; }
      else { /* 贴着地：圆的滚，扁的躺平 */
        q.vy = 0; q.vx *= Math.exp(-dt * (q.round ? 0.75 : 7)); if (q.round) q.va = q.vx / q.r; else { const flat = Math.round(q.a / Math.PI) * Math.PI; q.va = 0; if (q.k !== "rock") q.a += (flat - q.a) * Math.min(1, dt * 16); }
        if (Math.abs(q.vx) < (q.round ? 9 : 5) && (q.round || q.k === "rock" || Math.abs(Math.sin(q.a)) < 0.03)) { q.vx = 0; q.rest += dt; } else q.rest = 0;
      }
    }
    L = L.filter((q) => q.t < q.life);
  }

  function one(g, q) {
    const c = q.c, hi = "rgba(255,255,255,0.16)", lo = "rgba(0,0,0,0.28)";
    if (q.k === "plank" || q.k === "chip" || q.k === "stave") { const w = q.w / 2, h = q.h / 2; g.fillStyle = c; g.beginPath(); if (q.k === "stave") { g.moveTo(-w, -h * 0.5); g.quadraticCurveTo(0, -h * 1.5, w, -h * 0.5); g.lineTo(w, h * 0.7); g.quadraticCurveTo(0, -h * 0.2, -w, h * 0.7); } else { g.moveTo(-w, -h); g.lineTo(w - 3, -h); g.lineTo(w, -h * 0.2); g.lineTo(w - 4, h); g.lineTo(-w + 3, h); g.lineTo(-w - 1, h * 0.1); } g.closePath(); g.fill(); g.fillStyle = hi; g.fillRect(-w + 2, -h, q.w - 7, 1.6); if (q.nail) { g.fillStyle = "#2e2218"; g.fillRect(-w + 4, -1, 2, 2); g.fillRect(w - 8, -1, 2, 2); } if (q.char) { g.fillStyle = "#2a1a1a"; g.fillRect(w - 7, -h * 0.8, 6, h * 1.5); } }
    else if (q.k === "hoop") { g.strokeStyle = c; g.lineWidth = Math.max(2.4, q.r * 0.2); g.beginPath(); g.arc(0, 0, q.r - 1.4, 0, TAU); g.stroke(); g.strokeStyle = hi; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, q.r - 1, 3.6, 5.2); g.stroke(); }
    else if (q.k === "lid") { g.fillStyle = c; g.beginPath(); g.arc(0, 0, q.r, 0, TAU); g.fill(); g.strokeStyle = "#3e2e20"; g.lineWidth = 2; g.stroke(); g.fillStyle = lo; g.fillRect(-q.r * 0.9, -3.6, q.r * 1.8, 1.4); g.fillRect(-q.r * 0.9, 3, q.r * 1.8, 1.4); g.fillStyle = "#3e2e20"; g.fillRect(3, -1.4, 3.4, 3.4); }
    else if (q.k === "rock") { g.fillStyle = c; g.beginPath(); for (let i = 0; i < q.n; i++) { const a = i / q.n * TAU, r = q.r * (0.8 + 0.24 * Math.sin(q.s + i * 2.4)); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(r, 0); } g.closePath(); g.fill(); g.fillStyle = hi; g.beginPath(); g.moveTo(-q.r * 0.5, -q.r * 0.4); g.lineTo(q.r * 0.4, -q.r * 0.6); g.lineTo(0, 0); g.closePath(); g.fill(); }
    else if (q.k === "bone") { const w = q.w / 2; g.fillStyle = c; g.fillRect(-w, -1.5, q.w, 3.2); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * w, -1.8, 2.4, 0, TAU); g.arc(s * w, 1.9, 2.4, 0, TAU); g.fill(); } }
    else if (q.k === "skull") { g.fillStyle = c; g.beginPath(); g.arc(0, -1, q.r, 0, TAU); g.fill(); g.fillRect(-4.5, 4, 9, 5); g.fillStyle = "#2a2230"; g.beginPath(); g.arc(-3, -1, 2.3, 0, TAU); g.arc(3.2, -1, 2.3, 0, TAU); g.fill(); g.fillRect(-0.8, 2.4, 1.6, 2.2); }
    else if (q.k === "shield") { const w = q.w / 2; g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, w, q.h / 2, 0, 0, TAU); g.fill(); g.fillStyle = "#e0b04a"; g.beginPath(); g.ellipse(0, -q.h * 0.3, w * 0.3, q.h * 0.3, 0, 0, TAU); g.fill(); g.strokeStyle = "#3d4c66"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, w, q.h / 2, 0, 0, TAU); g.stroke(); }
    else if (q.k === "block") { g.fillStyle = c; g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); g.fillStyle = hi; g.fillRect(-q.w / 2, -q.h / 2, q.w, 3); g.fillStyle = lo; g.fillRect(-q.w / 2, q.h / 2 - 4, q.w, 4); g.fillStyle = "#4a3826"; g.fillRect(-3, -q.h / 2 - 16, 6, 16); }
  }
  /* 画在人和怪后面。街面上的往石板里错开一点，不会排成一条直线 */
  function draw(g, cam, W) {
    if (!L.length) return; const G = A.GROUND(); g.save();
    for (const q of L) { const x = q.x - cam; if (x < -50 || x > W + 50) continue; if (q.puff) { g.globalAlpha = 0.34 * (1 - q.t / q.life); g.fillStyle = q.c; g.beginPath(); g.arc(x, q.y, q.r, 0, TAU); g.fill(); continue; } const k = clamp((q.life - q.t) / 0.7, 0, 1), y = q.y + (q.y > G - 40 ? q.dz * clamp(1 - (G - q.y) / 60, 0, 1) : 0); g.globalAlpha = k; g.save(); g.translate(x, y); g.rotate(q.a); one(g, q); g.restore(); }
    g.restore();
  }
  return { smash, boards, fall, push, blast, tick, draw, reset() { L = []; }, get n() { return L.length; } };
}
