/* 喜灵：射手，第一个只能用曙光换的角色（2026-12-26 站长定的玩法）。characters.js 里 joy: {...}。
   普攻「光球」：打中一个人，再弹到旁边的另一个身上。
   重击「留杖」：闪开一段，拐杖留在原地自己接着丢光球；拐杖还在的时候再按一次，和拐杖换位置，下一下普攻一次丢两颗光球。
   大招「哄堂大笑」：选一个地方瞬移过去，周围的敌人全都笑得停下来；出发的地方也留下拐杖，按重击就能换回去。
   被动「百衲衣」：6 秒一次，挨打的那一下自动把喜灵裹起来，往按着的方向瞬移一段，这一下不掉血。
   这个文件管两样：数值和画法（不死长夜、竞技场共用）；竞技场里的机制。不死长夜的机制在 game-heroes.js 的 joyKit。
   情灵没有性别：说明、注释里都只写名字，不用「他」「她」。说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx } from "./sfx.js?v=1798872440";
import { popFx, blinkFx, burstFx, hatFx, aimFx, moundFx, sackFx, sackAway, sackHop, sackStep, SACK_T } from "./winter-fx.js?v=1798872440";

import { tune } from "./tune.js?v=1798872440";
export const JOY_DEF = {
  hop: 1,          /* 光球打中以后再弹几个人 */
  hopK: 0.6,       /* 每弹一次，伤害乘多少 */
  hopR: 280,       /* 弹到多远以内的人 */
  blink: 230,      /* 留杖：闪多远 */
  caneT: 6,        /* 拐杖留几秒 */
  caneCd: 7,       /* 留杖的冷却（从放下拐杖那一刻算） */
  caneGap: 0.9,    /* 拐杖多久丢一颗 */
  caneDmg: 0.5,    /* 拐杖丢的光球：普攻的几成伤害 */
  caneR: 620,      /* 拐杖能看见多远的敌人 */
  swaps: 1,        /* 一根拐杖能换几次位置 */
  twoT: 4,         /* 换完位置以后，几秒内的下一下普攻是两颗光球 */
  range: 420,      /* 哄堂大笑：最远到哪 */
  laughR: 190,     /* 落地时多大一圈人会笑 */
  ult: 2.4,        /* 哄堂大笑落地那一下：攻击的几倍（不死长夜） */
  laugh: 1.8,      /* 笑多久（不死长夜） */
  laughPvp: 1.2,   /* 笑多久（竞技场） */
  ultPvp: 1.6,     /* 哄堂大笑落地那一下（竞技场） */
  pvpAtk: 1.3,     /* 竞技场里攻击乘多少。角色表里的攻击是照不死长夜定的：那边几次瞬移太保命，攻击高了归弃都能随便过 */
  robeCd: 6,       /* 百衲衣：几秒一次 */
  robeD: 200       /* 百衲衣：瞬移多远 */
};
tune("hero.xiling.joy", JOY_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const HOLD_T = 0.3; /* 瞬移、换位以后，重击键还按着多久才开始连着丢球：点一下的人不会把换位后的两颗白丢了 */
export const joyOf = (c) => ({ ...JOY_DEF, ...((c && c.joy) || {}) });
export const bareHand = (o) => !!(o.joy && o.joy.cane); /* 拐杖插在别处：手是空的（两边的画法都用） */
/* 按着的方向，收成八个方向；没按 = null。low：脚踩着地，不能往下钻（两边的留杖、百衲衣都用） */
export function dir8(I, low) {
  let x = I.ax || 0, y = I.ay || 0; if (Math.hypot(x, y) < 0.3) { x = (I.right ? 1 : 0) - (I.left ? 1 : 0); y = (I.down ? 1 : 0) - (I.up ? 1 : 0); }
  if (!x && !y) return null; const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4, r = (v) => Math.round(v * 1e3) / 1e3; x = r(Math.cos(a)); y = r(Math.sin(a));
  if (y > 0 && low) { if (Math.abs(x) < 0.1) return null; y = 0; x = Math.sign(x); }
  return [x, y];
}

/* ---------------- 画法 ---------------- */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) * (1 - k);
export const RAGS = ["#8a6b4a", "#a34d3f", "#4f7480", "#c39a52", "#6d7a4c", "#7b5a7d", "#d3c3a0", "#5d6b8a"]; /* 百衲衣的布：和普利斯身上那件是同一件 */
const sheet = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g); return c; };
const lazy = (make) => { let v; return () => v || (v = make()); };
const dotAt = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

/* 光球：一团暖光，仔细看是一张笑脸。先画好一张图，飞的时候只贴图（不死长夜里一屏能有好几颗） */
const orbPic = lazy(() => sheet(96, 96, (g) => {
  g.translate(48, 48);
  const gl = g.createRadialGradient(0, 0, 8, 0, 0, 46); gl.addColorStop(0, "rgba(255,214,102,0.75)"); gl.addColorStop(0.45, "rgba(255,200,80,0.28)"); gl.addColorStop(1, "rgba(255,190,70,0)"); g.fillStyle = gl; g.fillRect(-48, -48, 96, 96);
  const b = g.createRadialGradient(-6, -7, 2, 0, 0, 21); b.addColorStop(0, "#fffdf0"); b.addColorStop(0.55, "#ffe58c"); b.addColorStop(1, "#f7b63c"); dotAt(g, b, 0, 0, 20);
  g.strokeStyle = "#a8651a"; g.lineCap = "round"; g.lineWidth = 3; g.beginPath(); g.arc(-7, -3, 3.6, Math.PI * 1.1, Math.PI * 1.9); g.moveTo(10.6, -4.4); g.arc(7, -3, 3.6, Math.PI * 1.9, Math.PI * 1.1, true); g.stroke();
  g.beginPath(); g.arc(0, 2, 8.6, 0.25, Math.PI - 0.25); g.stroke();
}));
/* 冬天皮肤的铃铛（th = "winter"）：大小、光晕跟光球一样，还是一张笑脸，铃铛口就是嘴 */
const bellPic = lazy(() => sheet(96, 96, (g) => {
  g.translate(48, 48); const gl = g.createRadialGradient(0, 0, 8, 0, 0, 46); gl.addColorStop(0, "rgba(255,226,150,0.7)"); gl.addColorStop(0.45, "rgba(190,226,255,0.32)"); gl.addColorStop(1, "rgba(190,226,255,0)"); g.fillStyle = gl; g.fillRect(-48, -48, 96, 96);
  g.strokeStyle = "#8a5a14"; g.lineWidth = 3; g.beginPath(); g.arc(0, -22, 4.4, 0, TAU); g.stroke(); const b = g.createRadialGradient(-7, -8, 2, 0, 0, 21); b.addColorStop(0, "#fff6c8"); b.addColorStop(0.5, "#ffcb45"); b.addColorStop(1, "#d98a1c"); dotAt(g, b, 0, 0, 19); g.strokeStyle = "#8a5a14"; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.stroke();
  g.lineCap = "round"; g.lineWidth = 3; g.beginPath(); g.arc(-7, -4, 3.6, Math.PI * 1.1, Math.PI * 1.9); g.moveTo(10.6, -5.4); g.arc(7, -4, 3.6, Math.PI * 1.9, Math.PI * 1.1, true); g.stroke(); g.lineWidth = 3.4; g.beginPath(); g.moveTo(-11, 5); g.quadraticCurveTo(0, 14, 11, 5); g.stroke(); dotAt(g, "#8a5a14", -11, 5, 2.6); dotAt(g, "#8a5a14", 11, 5, 2.6);
  g.fillStyle = "#c23f3f"; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(0, -19); g.quadraticCurveTo(m * 6, -29, m * 14, -25); g.quadraticCurveTo(m * 15, -16, 0, -19); g.fill(); } dotAt(g, "#e8685c", 0, -19.4, 3.2);
}));
export function drawOrb(g, x, y, r, tilt = 0, th) { const s = r / 20; g.save(); g.translate(x, y); g.rotate(tilt); g.drawImage((th === "winter" ? bellPic : orbPic)(), -48 * s, -48 * s, 96 * s, 96 * s); g.restore(); }
/* 飞着的光球：后面拖一道光 */
export function drawBall(g, x, y, dx, dy, r, an, ice, th) {
  const L = r * 4.6; g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx));
  const t = g.createLinearGradient(-L, 0, 0, 0); t.addColorStop(0, "rgba(255,200,90,0)"); t.addColorStop(1, "rgba(255,226,140,0.85)"); g.fillStyle = t; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(-r * 1.6, -r * 0.95, 0, -r * 0.8); g.lineTo(0, r * 0.8); g.quadraticCurveTo(-r * 1.6, r * 0.95, -L, 0); g.fill(); g.restore();
  drawOrb(g, x, y, r, Math.sin(an * 9) * (th === "winter" ? 0.45 : 0.25) * Math.sign(dx || 1), th);
  if (th === "winter") { const l = Math.hypot(dx, dy) || 1; for (let i = 0; i < 5; i++) { const q = ((an * 2.4 + i * 0.37) % 1), w = Math.sin(i * 2.6 + an * 5) * r * 0.7; dotAt(g, `rgba(240,250,255,${(0.95 * (1 - q)).toFixed(2)})`, x - dx / l * r * (1 + 4 * q) - dy / l * w, y - dy / l * r * (1 + 4 * q) + dx / l * w, 1.2 + 1.3 * (1 - q)); } } /* 后面洒一路雪 */
  if (ice) { g.save(); g.translate(x, y); g.rotate(an * 3); g.strokeStyle = "#cfeeff"; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05); g.lineTo(Math.cos(a) * r * 1.65, Math.sin(a) * r * 1.65); } g.stroke(); g.restore(); } /* 天赋·冰光：外面一圈冰棱 */
}

/* 糖拐杖：同样的长短和弯钩，红白斜条，钩子下面系一个绿蝴蝶结 */
function candy(g, L, an, hurt) { /* hurt：「糖霜」残血，1 裂了两道，2 弯钩被啃掉一截 */
  const e = L - 9, d = new Path2D(hurt > 1 ? `M0 7L0 ${e}A6 6 0 0 1 -9.4 ${e + 5}` : `M0 7L0 ${e}A6 6 0 0 1 -12 ${e}L-12 ${e - 4}`); g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = "#7d2430"; g.lineWidth = 6.6; g.stroke(d); g.strokeStyle = "#fffaf2"; g.lineWidth = 4.8; g.stroke(d);
  g.strokeStyle = "#d8393c"; g.lineWidth = 2.5; g.lineCap = "butt"; g.beginPath(); for (let y = 9; y < e - 1; y += 5.4) { g.moveTo(-2.3, y); g.lineTo(2.3, y + 2.8); } for (let i = 0; i < (hurt > 1 ? 2 : 4); i++) { const a = 0.25 + i * 0.8, c = Math.cos(a), s = Math.sin(a), b = a + 0.3; g.moveTo(-6 + c * 3.7, e + s * 3.7); g.lineTo(-6 + Math.cos(b) * 8.3, e + Math.sin(b) * 8.3); } g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(1.2, 10); g.lineTo(1.2, e - 2); g.stroke(); const w = Math.sin(an * 3); g.fillStyle = "#2f7a4c"; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(0, e - 10); g.quadraticCurveTo(m * 4, e - 16, m * 8, e - 13 + w * 0.6); g.quadraticCurveTo(m * 8.4, e - 7, 0, e - 10); g.fill(); } g.strokeStyle = "#2f7a4c"; g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); g.moveTo(0, e - 10); g.lineTo(4 + w, e - 18); g.moveTo(0, e - 10); g.lineTo(-3.4 + w, e - 18.6); g.stroke(); dotAt(g, "#58a873", 0, e - 10, 1.9);
  if (hurt) { g.strokeStyle = "#5a1420"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3, 23); g.lineTo(0.4, 25.4); g.lineTo(-0.8, 27.6); g.lineTo(3, 29.6); g.moveTo(-2.8, 13); g.lineTo(0.8, 14.4); g.lineTo(2.8, 12.8); g.stroke(); if (hurt > 1) for (const [x, y, r] of [[-11, e + 3.4, 3], [-8.4, e + 8, 2.6]]) { dotAt(g, "#7d2430", x, y, r); dotAt(g, "#fff3dc", x + 0.7, y - 0.3, r - 0.9); } }
  g.restore();
}
/* 拐杖（经典、平滑、像素和插在地上的那根共用）。照拿在手上的坐标画：杖脚在 (0,7)，杖头的弯钩在 +y 那一头，钩子朝 -x；ball 钩子里那团光有多大（0 没有，1 满） */
export function caneShape(g, L, ball = 1, an = 0, px, th, hurt = 0) {
  if (th === "winter") { candy(g, L, an, hurt); if (ball > 0.02) drawOrb(g, -6, L - 10.5, 5.6 * ball, Math.PI, th); return; }
  const e = L - 9, d = new Path2D(`M0 7L0 ${e}A6 6 0 0 1 -12 ${e}L-12 ${e - 4}`);
  g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#5c381b"; g.lineWidth = 4.8; g.stroke(d); g.strokeStyle = "#a86d3a"; g.lineWidth = 2.8; g.stroke(d);
  if (!px) { g.strokeStyle = "rgba(255,226,170,0.75)"; g.lineWidth = 0.9; g.stroke(new Path2D(`M0.8 13L0.8 ${e - 2}`)); }
  g.strokeStyle = "#d9b45c"; g.lineWidth = 4.6; g.lineCap = "butt"; g.stroke(new Path2D("M0 5.4L0 9.4")); /* 包着铜的杖脚 */
  g.strokeStyle = "#4f7480"; g.lineWidth = 2.6; g.stroke(new Path2D(`M-3 ${e - 9}L3 ${e - 9}`)); /* 系在杖上的一截蓝布（红的会甩到脸上，像嘴边有东西） */
  g.lineCap = "round"; g.lineWidth = 1.9; g.beginPath(); g.moveTo(2.4, e - 9); g.quadraticCurveTo(6, e - 13 + Math.sin(an * 3), 7.5, e - 18 + Math.sin(an * 3 + 1) * 1.6); g.stroke();
  g.restore();
  if (ball > 0.02) drawOrb(g, -6, e - 1.5, 5.2 * ball, Math.PI);
}
/* 插在地上（或者浮在半空）的拐杖：脚底在 (x,y)。o：face 钩子朝哪，left 还剩几成时间，ball 下一颗攒了几成，air 离地，born 刚放下多久，gone 正在消失（0~1） */
export function drawCane(g, x, y, an, o = {}) {
  const pop = o.born < 0.18 ? out(clamp(o.born / 0.18, 0, 1)) : 1, bob = o.air ? Math.sin(an * 3) * 3 - 4 : 0, al = 1 - (o.gone || 0);
  g.save(); g.translate(x, y); g.globalAlpha *= al; if (o.th === "winter" && !o.air) moundFx(g, an);
  g.fillStyle = "rgba(255,224,138,0.22)"; g.beginPath(); g.ellipse(0, 1, 24, 6, 0, 0, TAU); g.fill();
  g.strokeStyle = o.swap ? "#fff3c4" : "rgba(255,224,138,0.55)"; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 1, 24, 6, 0, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(o.left ?? 1, 0, 1)); g.stroke(); /* 脚下一圈 = 还剩多少时间；还能换位置时更亮 */
  g.translate(0, bob); g.scale((o.face || 1) * (0.7 + 0.3 * pop), 0.4 + 0.6 * pop); g.rotate((o.air ? Math.sin(an * 2) * 0.08 : 0.03) + (1 - pop) * 0.5);
  g.scale(1.12, 1.12); g.rotate(Math.PI); g.translate(0, -7); caneShape(g, 54, 0.35 + 0.65 * clamp(o.ball ?? 1, 0, 1), an, false, o.th); g.restore();
}
/* 拐杖头那团光在哪：光球从这里丢出去 */
export const caneHead = (c) => [c.x + (c.face || 1) * 7, c.y - 45];

/* 百衲衣裹起来的样子：一块布拼出来的茧。open 0 裹紧，1 完全张开（两片布从头顶往两边翻开） */
const ragPic = lazy(() => sheet(132, 208, (g) => {
  const cs = [0, 3, 1, 6, 2, 5, 4, 7, 3, 1, 6, 0, 5, 2, 7, 4, 1, 3]; let n = 0;
  for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = RAGS[cs[(n++ * 5 + y) % cs.length]]; g.fillRect(x * 31 + (y % 2) * 14, y * 27, 32, 28); }
  g.fillStyle = "rgba(20,12,30,0.24)"; g.fillRect(0, 0, 26, 208); g.fillStyle = "rgba(255,240,210,0.16)"; g.fillRect(78, 0, 18, 208);
  g.strokeStyle = "#f3e7c9"; g.lineWidth = 2; g.setLineDash([6, 5]); for (let y = 1; y < 8; y++) { g.beginPath(); g.moveTo(0, y * 27); g.lineTo(132, y * 27); g.stroke(); } for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { g.beginPath(); g.moveTo(x * 31 + (y % 2) * 14, y * 27); g.lineTo(x * 31 + (y % 2) * 14, y * 27 + 27); g.stroke(); }
}));
export function drawBundle(g, x, y, k = 1, open = 0, turn = 0, alpha = 1) {
  const W = 27 * k, H = 98 * k, half = (s) => { /* 一边的布：裹紧时是半个茧，张开时绕着头顶往外翻 */
    g.save(); g.translate(0, -H); g.rotate(-s * open * 1.25); g.translate(0, H); g.beginPath(); g.moveTo(0, -H); g.bezierCurveTo(s * W * 0.9, -H * 0.98, s * W * 1.35, -H * 0.5, s * W * 0.95, -H * 0.06); g.quadraticCurveTo(s * W * 0.4, H * 0.03, 0, 0); g.closePath(); g.clip(); g.drawImage(ragPic(), -W * 1.4, -H * 1.02, W * 2.8, H * 1.08); g.restore(); };
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.translate(0, -H / 2); g.rotate(turn); g.translate(0, H / 2); half(-1); half(1);
  if (open < 0.35) { g.strokeStyle = "#5a3a28"; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(0, -H); g.bezierCurveTo(6 * k, -H * 0.7, -5 * k, -H * 0.4, 2 * k, 0); g.stroke(); g.strokeStyle = "#d8604a"; g.lineWidth = 1.8 * k; for (let i = 1; i < 7; i++) { const yy = -H + (H * i) / 7; g.beginPath(); g.moveTo(-4 * k, yy - 2 * k); g.lineTo(4 * k, yy + 2 * k); g.stroke(); } }
  g.restore();
}
export const WRAP_T = 0.42, WRAP_IN = 0.1, WRAP_KEEP = Math.max(WRAP_T, SACK_T); /* 裹起来到放开一共多久；前 0.1 秒人还画在原来的地方；KEEP 记多久才忘掉（「糖霜」撒一地的礼物要多画一会儿） */
/* w：{ x0, y0 原来在哪, x1, y1 现在在哪, a0, a1 那时候在不在半空, t 过了多久 }，坐标是画面上的。me：人现在在哪、朝哪 */
export function drawWrap(g, w, th, me) {
  if (th === "winter") { sackFx(g, w, me, drawOrb); return; } if (w.t > WRAP_T) return;
  const t = w.t, a = clamp(t / WRAP_IN, 0, 1), fly = clamp((t - WRAP_IN) / 0.1, 0, 1), op = clamp((t - WRAP_IN - 0.1) / (WRAP_T - WRAP_IN - 0.1), 0, 1);
  const x = w.x1 - w.x0, y = w.y1 - w.y0;
  if (t > WRAP_IN * 0.6) { /* 一路上缝过去的线 */
    const k = clamp((t - WRAP_IN * 0.6) / 0.12, 0, 1); g.save(); g.globalAlpha *= 0.9 * (1 - op * op); g.strokeStyle = "#d8604a"; g.lineWidth = 2.6; g.lineCap = "round"; g.setLineDash([9, 8]); g.beginPath(); g.moveTo(w.x0, w.y0 - 48); g.lineTo(w.x0 + x * k, w.y0 - 48 + y * k); g.stroke(); g.restore();
  }
  if (t < WRAP_IN) drawBundle(g, w.x0, w.y0 + 2, 1, 1 - smooth(a), 0, 0.35 + 0.65 * a);
  else if (fly < 1) { const k = smooth(fly); drawBundle(g, w.x0 + x * k, w.y0 + 2 + y * k - 22 * Math.sin(Math.PI * k), 1 - 0.55 * Math.sin(Math.PI * k), 0, Math.sign(x || 1) * Math.PI * 2 * k, 1); }
  else drawBundle(g, w.x1, w.y1 + 2, 1, smooth(op), 0, 1 - op * op);
}
/* 闪走的那道光：从旧地方拖到新地方，两头各一圈。b：{ x0, y0, x1, y1, t, T } */
export function drawBlink(g, b, th) {
  if (th === "winter") { blinkFx(g, b); return; }
  const k = clamp(b.t / b.T, 0, 1), e = 1 - k, dx = b.x1 - b.x0, dy = b.y1 - b.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, y = -46;
  g.save(); const gr = g.createLinearGradient(b.x0, b.y0 + y, b.x1, b.y1 + y); gr.addColorStop(0, "rgba(255,206,92,0)"); gr.addColorStop(clamp(k * 1.2, 0.02, 0.98), "rgba(255,226,140,0.5)"); gr.addColorStop(1, "rgba(255,246,214,0.95)"); g.fillStyle = gr; g.globalAlpha *= e;
  const w = 24 * e; g.beginPath(); g.moveTo(b.x0, b.y0 + y); g.quadraticCurveTo((b.x0 + b.x1) / 2 + nx * w, (b.y0 + b.y1) / 2 + y + ny * w, b.x1, b.y1 + y); g.quadraticCurveTo((b.x0 + b.x1) / 2 - nx * w, (b.y0 + b.y1) / 2 + y - ny * w, b.x0, b.y0 + y); g.fill();
  g.strokeStyle = "#ffe9a8"; g.lineWidth = 3 * e + 0.4; for (const [x, yy, r] of [[b.x0, b.y0, 26], [b.x1, b.y1, 40]]) { g.beginPath(); g.ellipse(x, yy + y, r * (0.35 + 0.65 * out(k)), r * 1.25 * (0.35 + 0.65 * out(k)), 0, 0, TAU); g.stroke(); }
  g.restore();
}
/* 大招落地：一圈光推开，边上跟着一圈「哈」。坐标是画面上的，k 过了几成 */
export function drawBurst(g, x, y, R, k, th) {
  if (th === "winter") { burstFx(g, x, y, R, clamp(k, 0, 1)); return; }
  const e = 1 - k, r = R * (0.25 + 0.75 * out(k)); g.save(); g.globalAlpha *= e; const gr = g.createRadialGradient(x, y, r * 0.35, x, y, r); gr.addColorStop(0, "rgba(255,224,138,0)"); gr.addColorStop(0.82, "rgba(255,214,110,0.32)"); gr.addColorStop(1, "rgba(255,246,214,0.85)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 22px 'Songti SC','Noto Serif SC',serif"; g.lineWidth = 4; g.strokeStyle = "rgba(60,34,10,0.7)"; g.fillStyle = "#fff0b8"; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + k * 0.6; g.strokeText("哈", x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86); g.fillText("哈", x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86); }
  g.restore();
}
/* 笑：头顶冒出来的「哈」。x、y 是头顶，an 时间，k 还剩多浓 */
export function drawLaugh(g, x, y, an, k = 1, big = 1, th) {
  if (th === "winter") hatFx(g, x, y, an, k, big);
  g.save(); g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "rgba(60,34,10,0.75)"; g.fillStyle = "#ffe38a";
  for (let i = 0; i < 3; i++) { const p = (an * 1.5 + i / 3) % 1, s = Math.round((11 + 5 * p) * big); g.globalAlpha = k * Math.sin(Math.PI * p); g.font = `bold ${s}px 'Songti SC','Noto Serif SC',serif`; const X = x + (i - 1) * 15 * big + Math.sin(an * 7 + i * 2) * 3, Y = y - 4 - 24 * p; g.strokeText("哈", X, Y); g.fillText("哈", X, Y); }
  g.restore();
}
/* 哄堂大笑：能到多远（虚线圈）、落在哪（一圈光、里面的人会笑）。坐标是画面上的；ax、ay 出发的地方，n 圈里几个人 */
export function drawAimSpot(g, ax, ay, x, y, r, R, an, n, th) {
  if (th === "winter") { aimFx(g, ax, ay, x, y, r, R, an); g.save(); } else {
  g.save(); g.lineCap = "round"; g.strokeStyle = "rgba(255,224,138,0.35)"; g.lineWidth = 2; g.setLineDash([4, 12]); g.beginPath(); g.arc(ax, ay - 46, R, 0, TAU); g.stroke();
  g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.setLineDash([10, 9]); g.lineDashOffset = -an * 60; g.beginPath(); g.moveTo(ax, ay - 46); g.lineTo(x, y - 46); g.stroke(); g.setLineDash([]);
  g.fillStyle = "rgba(255,224,138,0.13)"; g.strokeStyle = "#fff0bd"; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y - 46, r * (0.97 + 0.03 * Math.sin(an * 8)), 0, TAU); g.fill(); g.stroke(); }
  drawOrb(g, x, y - 46, 15, Math.sin(an * 5) * 0.2, th); g.strokeStyle = "rgba(255,240,189,0.8)"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 1, 22, 5.5, 0, 0, TAU); g.stroke();
  if (n > 0) { g.textAlign = "center"; g.font = "bold 14px system-ui,sans-serif"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,0.6)"; g.fillStyle = "#ffe9ae"; g.strokeText(`${n} 个会笑`, x, y - 46 - r - 8); g.fillText(`${n} 个会笑`, x, y - 46 - r - 8); }
  g.restore();
}

/* 打中了：记一下在哪（o.joy.pops），冬天皮肤画冰花；别的皮肤不记 */
export function joyPop(o, x, y, big = 1) { const j = o && o.joy; if (!j) return; (j.pops ||= []).push({ x, y, t: 0, big, s: (x * 7 + y) % 6 }); if (j.pops.length > 14) j.pops.shift(); sfx.joy("bell"); }
export const popTick = (j, dt) => { if (j && j.pops && j.pops.length) { for (const p of j.pops) p.t += dt; j.pops = j.pops.filter((p) => p.t < 0.36); } };
export function drawPops(g, j, cam = 0) { if (j && j.pops) for (const p of j.pops) popFx(g, p.x - cam, p.y, p.t / 0.36, p.big, p.s); }

/* ---------------- 竞技场（训练场、人机、忍斗、录像）里的机制。fighter.js 在固定的几个地方叫它们，f = 那个 Fighter ----------------
   状态都在 f.joy：cane 插着的拐杖（没有 = null）、cd 留杖冷却、robe 百衲衣冷却、two 两颗光球还等几秒、aim 大招的光标、
   moves 最近几次瞬移（画那道光、画百衲衣用；录像和联机对面靠它知道刚刚瞬移过）。尘洛复刻「哄堂大笑」时也会有 f.joy，只用到 moves。 */
const fresh = () => ({ cane: null, cd: 0, robe: 0, two: 0, hold: 0, moves: [], n: 0, aim: null });
const J = (f) => f.joy || (f.joy = fresh());
const lifeOf = (m) => (m.k === "robe" ? WRAP_KEEP : 0.32);
export const sackOff = (f) => { const j = f.joy, m = j && j.moves[j.moves.length - 1]; return !!m && m.k === "robe" && sackAway(m); }; /* 「糖霜」背上的袋子正忙着装人 */
const mine = (f) => f.char.joy && !f.remote;
const here = (f) => ({ x: f.x, y: f.y, z: f.z, face: f.face, ground: f.ground });
export function joyReset(f) { f.joy = f.char.joy ? fresh() : null; f.laughT = 0; }
/* 从现在的位置挪 (dx, dy) 会站在哪。忍斗里 dy 是前后。和六生相的「喜·游」一样能穿过箱子；落点在箱子里，就站到箱子上面 */
function spot(f, dx, dy) {
  const W = f.world, q = { x: clamp(f.x + dx, 20, W.width - 20), y: f.y, z: f.z, ground: f.ground };
  if (f.belt) { q.z = clamp(f.z + dy, 0, f.belt.D); q.y = f.y + q.z - f.z; return q; }
  q.y = clamp(f.y + dy, 104, W.ground);
  for (const b of W.solids || []) { const top = W.ground - b.h; if (q.y > top && q.x > b.x - 14 && q.x < b.x + b.w + 14) q.y = top; }
  q.ground = q.y >= W.ground - 1;
  if (!q.ground) for (const b of W.plats.concat(W.solids || [])) { const top = W.ground - b.h; if (q.x > b.x - 6 && q.x < b.x + b.w + 6 && Math.abs(top - q.y) <= 10) { q.y = top; q.ground = true; break; } }
  return q;
}
/* 把人放到 q，记下这一次瞬移 */
function go(f, q, k) {
  const j = J(f), a = here(f);
  if (f.belt) { f.z = clamp(q.z ?? f.z, 0, f.belt.D); f.vz = 0; f.world.ground = f.belt.base.ground + f.z - f.belt.D / 2; }
  f.act = (f.act || 0) + 1;
  Object.assign(f, { x: q.x, y: q.y, vx: 0, vy: 0, ground: !!q.ground, st: q.ground ? "idle" : "jump", t: 0, move: null, M: null, queued: false, buf: null, lungeT: 0, lg: null, dropT: 0, passing: null, carryT: 0 });
  if (q.ground) { f.jumps = 0; f.airDash = false; f.airLeap = false; }
  j.moves.push({ k, n: ++j.n, x0: a.x, y0: a.y, x1: q.x, y1: q.y, a0: !a.ground, a1: !q.ground, t: 0 }); if (j.moves.length > 3) j.moves.shift();
}
const look = (f) => { const T = f.nearFoe(900); if (T && Math.abs(T.x - f.x) > 4) f.face = Math.sign(T.x - f.x); };
const flush = (f) => { if (f.st === "attack" && f.M && f.M.shoot && !f.shot) { f.shot = true; f.fireArrow(f.M); } }; /* 手里那一颗还没丢出去就要瞬移：先丢了再走 */
function plant(f, a, D) {
  const j = J(f); if (j.cane) f.fx.burst(j.cane.x, j.cane.y - 40, "#c99a5c", 8, 130);
  j.cane = { x: a.x, y: a.y, z: a.z, face: a.face, air: !a.ground, t: 0, T: D.caneT, gap: 0.3, swaps: D.swaps };
}
/* 重击键按下。dir 只有人机会给；返回 false = 现在留不了杖也换不了位，照常普攻 */
export function joyHeavy(f, dir) {
  const D = joyOf(f.char), j = J(f), c = j.cane; if (f.ko || f.busy()) return false;
  if (c && c.swaps > 0) { /* 换位 */
    flush(f); const a = here(f); c.swaps--; const to = { x: c.x, y: c.y, z: c.z, ground: !c.air };
    Object.assign(c, { x: a.x, y: a.y, z: a.z, face: a.face, air: !a.ground, t: Math.min(c.t, c.T - 2) }); go(f, to, "swap"); look(f);
    j.two = D.twoT; j.hold = HOLD_T; f.inv = Math.max(f.inv, 0.15); f.noBlink = true; f.fx.text(f.x, f.y - 146, "换位 · 下一下两颗", f.C.glow); sfx.from(f).joy("swap"); return true;
  }
  if (j.cd > 0) { if (!f.bot && !(f._joyTip > f.anim)) { f._joyTip = f.anim + 0.6; f.fx.text(f.x, f.y - 146, `留杖 ${j.cd.toFixed(1)}`, "#e8d8a8"); } return false; }
  let d = dir || dir8(f.input, !f.belt && f.y >= f.world.ground - 1); const own = !!d; /* 留杖 */
  if (!d) { const m = f.manualAim(), T = m ? null : f.nearFoe(700); d = [m && Math.abs(m[0]) > 0.2 ? -Math.sign(m[0]) : T ? Math.sign(f.x - T.x) || -f.face : -f.face, 0]; }
  flush(f); const a = here(f), kz = f.belt ? 0.58 : 1; let q = spot(f, d[0] * D.blink, d[1] * D.blink * kz);
  if (!own && Math.abs(q.x - f.x) < D.blink * 0.4) q = spot(f, -d[0] * D.blink, 0); /* 那边是墙：换一边 */
  plant(f, a, D); j.cd = D.caneCd; j.hold = HOLD_T; go(f, q, "blink"); look(f); f.inv = Math.max(f.inv, 0.15); f.noBlink = true; sfx.from(f).joy("blink"); return true;
}
/* 普攻：一颗光球；换完位置以后的那一下两颗，并排飞出去（第一颗带 seg：打中了不给对手无敌，第二颗才不会被躲掉） */
export function joyShoot(f, M, dx, dy) {
  const D = joyOf(f.char), j = J(f), n = j.two > 0 ? 2 : 1; j.two = 0;
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? (i ? 15 : -15) : 0, d = 28 - i * 12;
    f.waves.push({ arrow: true, orb: true, x: f.x + dx * d - dy * s, y: f.y - 52 + dy * d + dx * s, dx, dy, dir: dx >= 0 ? 1 : -1, dist: 0, hit: new Set(), z: f.belt ? f.z + dy * 24 : null, spd: 860, range: 570, r: 40, seg: n > 1 && !i,
      dmg: Math.round(f.atkV * D.pvpAtk * M.dmg * 2), kb: 0, up: 0, cc: false, heavy: f.move === "l3", g: 0, gy: f.world.ground, home: f.autoTarget || null, hop: D.hop });
  }
}
/* 光球打中一个人以后：弹到旁边的下一个。返回 true = 接着飞 */
export function joyHop(f, w, from, targets) {
  if (!(w.hop > 0)) return false; w.hop--; let T = null, bd = JOY_DEF.hopR;
  for (const o of targets) { if (o.ko || w.hit.has(o) || o.st === "burrow") continue; const d = Math.hypot(o.x - from.x, o.y - from.y); if (d < bd) { bd = d; T = o; } }
  if (!T) return false; const b = T.hurtbox(), x = (b.x0 + b.x1) / 2 - w.x, y = w.z != null && T.z != null ? T.z - w.z : (b.y0 + b.y1) / 2 - w.y, l = Math.hypot(x, y) || 1;
  w.dx = x / l; w.dy = y / l; w.dir = w.dx >= 0 ? 1 : -1; w.home = T; w.dmg = Math.max(1, Math.round(w.dmg * JOY_DEF.hopK)); w.heavy = false; w.seg = false; w.noEn = true; w.dist = 0; w.range = 420; return true; /* 弹出去的那一下不再攒大招 */
}
/* 自动瞄：光球直着飞，不用像箭那样抬高 */
export function joyLead(f, T) {
  const vx = T.remote ? T.nvx || 0 : T.vx || 0, y0 = f.y - 52, t = Math.abs(T.x - f.x) / 860, x = clamp(T.x + vx * t, 20, f.world.width - 20) - f.x, y = T.y - 42 - y0, l = Math.hypot(x, y) || 1; return [x / l, y / l];
}
const beside = (f, T) => ({ x: T.x - f.x - (Math.sign(T.x - f.x) || f.face) * 64, y: f.belt ? (T.z || 0) - (f.z || 0) : T.y - f.y }); /* 对手身边，不和对手叠在一起 */
/* 大招的光标：手指拖、摇杆推 = 方向加远近，方向键 = 光标自己走，都没碰 = 最近的对手身边 */
function aimTo(f, dt = 0) {
  const D = joyOf(f.char), j = J(f), I = f.input, R = D.range; let a = j.aim;
  if (!a) { const T = f.nearFoe(1e4); a = j.aim = T ? beside(f, T) : { x: f.face * R * 0.7, y: 0 }; }
  const v = f.aimVec && Math.hypot(f.aimVec[0], f.aimVec[1]) >= 0.3 ? f.aimVec : null, sk = Math.hypot(I.ax || 0, I.ay || 0);
  if (v) { const k = R * (v[2] ?? 1); a.x = v[0] * k; a.y = v[1] * k; } else if (sk >= 0.3) { const k = R / Math.max(1, sk); a.x = I.ax * k; a.y = I.ay * k; }
  else { a.x += ((I.right ? 1 : 0) - (I.left ? 1 : 0)) * 760 * dt; a.y += ((I.down ? 1 : 0) - (I.up ? 1 : 0)) * 760 * dt; }
  const l = Math.hypot(a.x, a.y); if (l > R) { a.x *= R / l; a.y *= R / l; }
  return (a.to = spot(f, a.x, a.y));
}
const laughs = (f, q, R) => (f._targets || []).filter((T) => !T.ko && Math.abs(T.x - q.x) < R && Math.abs(T.y - (f.belt && T.belt ? (T.z || 0) - (q.z || 0) : 0) - q.y) < 150 && (!f.belt || !T.belt || Math.abs((T.z || 0) - (q.z || 0)) <= R));
function burstOut(f, D, p) { /* 落地那一下 */
  f.fx.flash = 0.18; f.fx.shake = Math.max(f.fx.shake || 0, 8); if (p >= 1) f.fx.text(f.x, f.y - 150, f.char.skill.name, f.C.glow, true); /* 复刻的那一行字 analyzeUlt 已经写了 */ f.fx.burst(f.x, f.y - 46, "#ffe08a", 24, 280);
  for (const T of laughs(f, f, D.laughR)) f.hit(T, { dmg: Math.round(f.atkV * D.pvpAtk * D.ultPvp * p), kb: 0, up: 0, dir: Math.sign(T.x - f.x) || f.face, heavy: true, cc: true, stun: +(D.laughPvp * p).toFixed(2), laugh: 1, spell: true });
}
/* 大招松手。auto = 人机：直接落在对手身上 */
export function joyUlt(f, auto) {
  const D = joyOf(f.char), j = J(f); if (auto) { j.aim = null; f.aimVec = null; } const q = aimTo(f), a = here(f);
  f.en -= 100; f.ultAt = f.anim; plant(f, a, D); j.cd = Math.max(j.cd, 0.4); go(f, q, "ult"); j.aim = null; look(f); f.inv = Math.max(f.inv, 0.35); f.noBlink = true; burstOut(f, D, 1);
}
/* 尘洛复刻：瞬移到最近的对手身边，威力 p；没有拐杖，换不回来 */
export function copyLaugh(f, p, T) {
  const D = JOY_DEF, { x, y } = T ? beside(f, T) : { x: f.face * 200, y: 0 }, l = Math.hypot(x, y) || 1, k = Math.min(1, D.range / l);
  go(f, spot(f, x * k, y * k), "ult"); look(f); f.inv = Math.max(f.inv, 0.3); burstOut(f, D, p);
}
/* 被动百衲衣：挨打之前问一声。返回 true = 裹走了，这一下没打着（破魔、必中的箭躲不掉） */
export function joyRobe(f, info, th) {
  if (!mine(f) || f.ko || info.sure || info.seal || !(info.dmg > 0) || f.inv > 0 || f.st === "skill") return false; const j = J(f), D = joyOf(f.char); if (j.robe > 0) return false;
  const h = dir8(f.input, !f.belt && f.y >= f.world.ground - 1), d = h || [info.dir || -f.face, 0], aim = f.st === "aim"; let q = spot(f, d[0] * D.robeD, d[1] * D.robeD * (f.belt ? 0.58 : 1));
  if (!h && Math.abs(q.x - f.x) < D.robeD * 0.4) q = spot(f, -d[0] * D.robeD, 0);
  f.fx.text(f.x, f.y - 118, "百衲衣", "#f3e7c9", true); j.robe = D.robeCd; go(f, q, "robe"); if (aim) { f.st = "aim"; j.aim = null; } look(f); f.stunT = 0; f.laughT = 0; f.inv = Math.max(f.inv, 0.45); f.noBlink = true; sfx.from(f).joy(th === "winter" ? "sack" : "robe"); return true;
}
/* 每帧：冷却、拐杖自己丢球、大招的光标（联机对面、录像里只走时间） */
export function joyTick(f, dt, targets) {
  if (f.laughT > 0) f.laughT -= dt; const j = f.joy; if (!j) return;
  popTick(j, dt);
  if (j.moves.length) { for (const m of j.moves) { m.t += dt; if (m.k === "robe") sackStep(m, f.x, f.y); } j.moves = j.moves.filter((m) => m.t < (m.k === "ult" ? 0.6 : lifeOf(m))); }
  const c = j.cane; if (f.remote) { if (c) c.t += dt; return; }
  const D = joyOf(f.char); for (const k of ["cd", "robe", "two", "hold"]) j[k] = Math.max(0, j[k] - dt); if (f.st === "aim" && f.char.joy) aimTo(f, dt); else j.aim = null;
  if (!c) return; c.t += dt; c.gap -= dt; if (c.t >= c.T || f.ko) { j.cane = null; f.fx.burst(c.x, c.y - 40, "#c99a5c", 10, 150); return; }
  if (c.gap > 0) return; const [x, y] = caneHead(c); let T = null, bd = D.caneR;
  for (const o of targets) { if (o.ko || o.st === "burrow") continue; const d = Math.abs(o.x - c.x); if (d < bd) { bd = d; T = o; } }
  if (!T) return; const b = T.hurtbox(), lane = f.belt && c.z != null, vx = (b.x0 + b.x1) / 2 - x, vy = lane ? (T.z ?? c.z) - c.z : (b.y0 + b.y1) / 2 - y, l = Math.hypot(vx, vy) || 1; c.gap = D.caneGap; c.face = Math.sign(vx) || c.face;
  f.waves.push({ arrow: true, orb: true, cane: true, x, y, dx: vx / l, dy: vy / l, dir: c.face, dist: 0, hit: new Set(), z: lane ? c.z : null, spd: 760, range: 700, r: 36, dmg: Math.max(1, Math.round(f.atkV * D.pvpAtk * 1.16 * D.caneDmg)), kb: 0, up: 0, cc: false, heavy: false, seg: true, noEn: true, g: 0, home: T, hop: D.hop });
}
/* 录像、联机对面：只传画得出来的东西。高低都记成和自己差多少（两边屏幕高矮不一样） */
export function snapJoy(f) {
  const j = f.joy; if (!j && !(f.laughT > 0)) return null; const r = Math.round, c = j && j.cane, m = j && j.moves[j.moves.length - 1];
  return [c ? [r(c.x), r(c.y - f.y), r(c.z || 0), c.face, +(1 - c.t / c.T).toFixed(2), c.swaps, c.air ? 1 : 0, +Math.max(0, c.gap).toFixed(1)] : 0, j ? +j.cd.toFixed(1) : 0, j ? +j.robe.toFixed(1) : 0, j && j.two > 0 ? 1 : 0, m ? [m.n, m.k, r(m.x0), r(m.y0 - f.y), r(m.x1), r(m.y1 - f.y), +m.t.toFixed(2)] : 0, f.laughT > 0 ? +f.laughT.toFixed(1) : 0];
}
export function loadJoy(f, s, y, th) { /* th()：这个人穿的皮肤 */
  if (!s) { f.laughT = 0; f.joy = null; return; } const [c, cd, robe, two, m, laugh] = s, j = J(f); f.laughT = laugh || 0; j.cd = cd; j.robe = robe; j.two = two;
  j.cane = c ? { x: c[0], y: y + c[1], z: c[2], face: c[3], T: JOY_DEF.caneT, t: JOY_DEF.caneT * (1 - c[4]), swaps: c[5], air: !!c[6], gap: c[7] } : null;
  if (!m) { j.moves = []; return; } if (m[0] === j.n) return;
  j.n = m[0]; j.moves = [{ n: m[0], k: m[1], x0: m[2], y0: y + m[3], x1: m[4], y1: y + m[5], t: m[6] }]; f.x = m[4]; f.y = y + m[5]; if (m[6] < 0.3 && m[1] !== "ult") sfx.from(f).joy(m[1] === "robe" && th && th() === "winter" ? "sack" : m[1]); /* 新的一次瞬移：人直接过去，不要滑过去 */
}
/* 血条左边的小字 */
export function joyTags(f, tags) {
  const j = f.joy; if (!f.char.joy || !j) return; const c = j.cane;
  tags.push(c ? [`拐杖 ${Math.max(0, c.T - c.t).toFixed(1)}${c.swaps > 0 ? " 可换位" : ""}`, "#ffe08a"] : j.cd > 0 ? [`留杖 ${j.cd.toFixed(1)}`, "rgba(240,220,170,0.7)"] : ["留杖", "#ffe08a"]);
  tags.push(j.robe > 0 ? [`百衲衣 ${j.robe.toFixed(1)}`, "rgba(230,215,190,0.7)"] : ["百衲衣", "#f3e7c9"]); if (j.two > 0) tags.push(["两颗", "#fff3c4"]);
}
/* 画：拐杖（人的后面）；瞬移的光、百衲衣、笑、大招光标（人的前面）。place：百衲衣裹走的那一下，人该画在哪 */
export function joyUnder(g, f, th) { const c = f.joy && f.joy.cane; if (c) drawCane(g, c.x, c.y, f.anim, { face: c.face, left: 1 - c.t / c.T, th, ball: 1 - Math.max(0, c.gap) / JOY_DEF.caneGap, air: c.air, born: c.t, swap: c.swaps > 0, gone: clamp((c.t - c.T + 0.3) / 0.3, 0, 1) }); }
export const joyBall = (g, f, w, th) => drawBall(g, w.x, w.y, w.dx, w.dy || 0, w.cane ? 8 : w.heavy ? 14 : 11, f.anim, false, th);
export const orbKind = (w) => (w.cane ? 5 : w.heavy ? 6 : 4); /* 录像里光球的种类：4 普通，5 拐杖丢的，6 第三下那颗大的 */
export function joyPlace(f, th) { const j = f.joy, m = j && j.moves[j.moves.length - 1]; if (!m || m.k !== "robe") return null; const up = th === "winter" ? sackHop(m) : 0; return m.t >= WRAP_IN + 0.1 ? (up > 0 ? { x: f.x, y: f.y - up } : null) : m.t < WRAP_IN ? { x: m.x0, y: m.y0 } : { x: m.x1, y: m.y1, hide: true }; }
export function joyOver(g, f, th) {
  if (f.laughT > 0 && f.st === "stun") drawLaugh(g, f.x, f.y - 92, f.anim, Math.min(1, f.laughT * 3), 1.15, f._hat); const j = f.joy; if (!j) return;
  for (const m of j.moves) { if (m.k === "robe") { if (!(f.late && th === "winter")) drawWrap(g, m, th, f); } else if (m.t < 0.32) drawBlink(g, { ...m, T: 0.32 }, th); if (m.k === "ult") drawBurst(g, m.x1, m.y1 - 46, JOY_DEF.laughR, m.t / 0.6, th); }
  drawPops(g, j);
  if (f.st === "aim" && mine(f) && j.aim && j.aim.to) { const q = j.aim.to; drawAimSpot(g, f.x, f.y, q.x, q.y, JOY_DEF.laughR, JOY_DEF.range, f.anim, laughs(f, q, JOY_DEF.laughR).length, th); }
  if (mine(f) && !f.bot && Array.isArray(f.atkHold) && Math.hypot(f.atkHold[0], f.atkHold[1]) > 0.3 && !f.belt) { const [x, y] = f.atkHold, l = Math.hypot(x, y); g.save(); g.strokeStyle = "rgba(255,224,138,0.75)"; g.lineWidth = 2; g.setLineDash([12, 8]); g.beginPath(); g.moveTo(f.x + x / l * 24, f.y - 52 + y / l * 24); g.lineTo(f.x + x / l * 560, f.y - 52 + y / l * 560); g.stroke(); g.restore(); } /* 自己瞄的时候：光球会往哪飞 */
}
/* 「糖霜」的百衲衣要等所有人都画完再画：礼物盒就在对手脚边，不然会被对手挡住（fighter.js 的 drawLate） */
export function joyLate(g, f, th) { if (th === "winter" && f.joy) for (const m of f.joy.moves) if (m.k === "robe") drawWrap(g, m, th, f); }
/* 人机：什么时候留杖、换位。返回 true = 这一下按了重击 */
export function botJoy(me, opp, ad, dir, iq) {
  const j = me.joy; if (!j || me.busy()) return false; const c = j.cane, close = ad < 175 || opp.threatening(190, me), back = dir > 0 ? me.x - 20 : me.world.width - 20 - me.x;
  if (c && c.swaps > 0) { const far = Math.abs(c.x - opp.x); return ((close && far > ad + 90) || (opp.laughT > 0 && far > 150) || (c.T - c.t < 0.8 && far > 160 && far < 470)) && Math.random() < 0.45 + 0.5 * iq && joyHeavy(me); }
  if (c || j.cd > 0) return false;
  if (close) return joyHeavy(me, back > 150 ? [-dir, 0] : [dir, 0]); /* 后面没地方了：穿到对手背后去 */
  return ad < 470 && Math.random() < 0.2 + 0.35 * iq && joyHeavy(me, ad < 230 && back > 200 ? [-dir, 0] : [0, me.belt && me.z < me.belt.D / 2 ? 1 : -1]);
}
/* 人机：什么时候放哄堂大笑 */
export const botLaugh = (me, opp, ad, dy, low, open) => ad < 440 && dy < 240 && (open || low < 0.5 || opp.threatening(200, me) || Math.random() < 0.35);
