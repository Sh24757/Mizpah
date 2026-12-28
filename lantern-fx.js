/* 未结的皮肤「灯芯」的整套特效。只管画，不改判定。衣服、灯芯剑在 lantern-looks.js。
   接法跟「雪兔」一样：人画之前叫 wickUnder，画完叫 wickOver。跑、闪避、跳、下砸、放大招、第二条命、强化，都是看他的状态自己认出来的，录像、联机也就自动有；
   只有「打中」要在打中的地方叫一声 wickHit。东西记在 o.wick 里，o = game.js 的 P，或者 fighter.js 的 Fighter。x 都是世界坐标，cam 是镜头。
   认「放了大招」看 ultAt 变了超过 0.25 秒才算（录像、联机里 ultAt 是倒推的，每一帧都差一点点）。 */
import { sfx } from "./sfx.js?v=1798424794";

export const WICK = { gold: "#f0c14a", flame: "#ffb347", core: "#fff4c8", paper: "#f3e2b8", ink: "#2a241c", ash: "#3a342c" };
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), out = (k) => 1 - (1 - k) * (1 - k), rnd = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5; return v - Math.floor(v); };
const hex = (c, a) => c + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, "0");
const pics = new Map();
function pic(key, w, h, z, draw) { let c = pics.get(key); if (!c) { c = document.createElement("canvas"); c.width = w * z; c.height = h * z; const g = c.getContext("2d"); g.scale(z, z); g.lineCap = g.lineJoin = "round"; draw(g, w, h); pics.set(key, c); } return c; }
const glowPic = (col) => pic("g" + col, 48, 48, 1, (g) => { const G = g.createRadialGradient(24, 24, 0, 24, 24, 24); G.addColorStop(0, "#ffffff"); G.addColorStop(0.22, col); G.addColorStop(0.5, hex(col, 0.32)); G.addColorStop(1, hex(col, 0)); g.fillStyle = G; g.fillRect(0, 0, 48, 48); });
export function glow(g, col, x, y, r, a = 1) { if (a <= 0 || r <= 0.3) return; const A = g.globalAlpha; g.globalAlpha = A * min(1, a); g.drawImage(glowPic(col), x - r, y - r, r * 2, r * 2); g.globalAlpha = A; }
const dots = (g, c, L) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of L) if (r > 0.25) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); };

/* 一盏纸灯：(x,y) 灯肚子中间，r 多大，tilt 歪多少，lit 亮几成 */
const lampPic = () => pic("lamp", 56, 72, 2, (g) => {
  g.translate(28, 40); const halo = g.createRadialGradient(0, 2, 2, 0, 2, 26); halo.addColorStop(0, "rgba(255,196,90,0.7)"); halo.addColorStop(0.45, "rgba(255,160,60,0.22)"); halo.addColorStop(1, "rgba(255,140,40,0)"); g.fillStyle = halo; g.fillRect(-28, -32, 56, 64);
  g.fillStyle = "#8a5a22"; g.fillRect(-5.2, -16.4, 10.4, 3.2); g.fillRect(-4.4, 13.2, 8.8, 2.6);
  g.fillStyle = WICK.paper; g.beginPath(); g.moveTo(-9.2, -13.4); g.quadraticCurveTo(-11.4, 0, -8.6, 13.2); g.lineTo(8.6, 13.2); g.quadraticCurveTo(11.4, 0, 9.2, -13.4); g.closePath(); g.fill();
  const b = g.createRadialGradient(0, 2, 1, 0, 2, 11); b.addColorStop(0, "#fffbe4"); b.addColorStop(0.45, "#ffd27a"); b.addColorStop(1, "#e89a3a"); g.fillStyle = b; g.beginPath(); g.moveTo(-7.4, -11.6); g.quadraticCurveTo(-9.2, 0, -7, 11.4); g.lineTo(7, 11.4); g.quadraticCurveTo(9.2, 0, 7.4, -11.6); g.closePath(); g.fill();
  g.strokeStyle = "rgba(138,90,34,0.45)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 12); g.moveTo(-8.4, 0); g.quadraticCurveTo(0, 2.2, 8.4, 0); g.stroke();
  g.fillStyle = WICK.flame; g.beginPath(); g.moveTo(0, -4.6); g.quadraticCurveTo(2.4, -0.4, 0, 3.4); g.quadraticCurveTo(-2.4, -0.4, 0, -4.6); g.fill(); g.fillStyle = WICK.core; g.beginPath(); g.moveTo(0, -2.4); g.quadraticCurveTo(1.1, 0.2, 0, 2.2); g.quadraticCurveTo(-1.1, 0.2, 0, -2.4); g.fill();
});
export function drawLantern(g, x, y, r, tilt = 0, lit = 1) {
  if (r < 0.4 || lit <= 0) return; const s = r / 9, A = g.globalAlpha; g.save(); g.globalAlpha = A * min(1, lit); g.translate(x, y); g.rotate(tilt); g.drawImage(lampPic(), -28 * s, -40 * s, 56 * s, 72 * s); g.restore();
}

/* ---------- 出剑（strikes.js 叫）：一下一道灯芯细光，尖上一盏小灯 ---------- */
export function wickNeedle(g, h, a, l, k, i = 0) {
  if (k <= 0) return; const A = g.globalAlpha; g.save(); g.globalAlpha = A * k; g.lineCap = "round";
  g.strokeStyle = hex(WICK.gold, 0.55); g.lineWidth = 7.2 * k; g.beginPath(); g.moveTo(h[0] + cos(a) * 4, h[1] + sin(a) * 4); g.lineTo(h[0] + cos(a) * l, h[1] + sin(a) * l); g.stroke();
  g.strokeStyle = WICK.core; g.lineWidth = 2.2 * k; g.beginPath(); g.moveTo(h[0] + cos(a) * 10, h[1] + sin(a) * 10); g.lineTo(h[0] + cos(a) * (l - 4), h[1] + sin(a) * (l - 4)); g.stroke();
  const p = [h[0] + cos(a) * (l + 2), h[1] + sin(a) * (l + 2)]; glow(g, WICK.flame, p[0], p[1], 16 * k + 4, k); drawLantern(g, p[0], p[1], 5.2 * k + 1.4, a + PI / 2, k);
  for (let n = 0; n < 3; n++) { const d = (n - 1) * 7, q = 0.35 + 0.2 * n; glow(g, n === 1 ? WICK.core : WICK.gold, h[0] + cos(a) * l * q + cos(a + PI / 2) * d, h[1] + sin(a) * l * q + sin(a + PI / 2) * d, 3.2 * k, k * 0.7); }
  void i; g.restore();
}
export function wickBeam(g, h, a, l, k) {
  if (k <= 0) return; const A = g.globalAlpha; g.save(); g.globalAlpha = A * k;
  glow(g, WICK.flame, h[0] + cos(a) * l * 0.55, h[1] + sin(a) * l * 0.55, 22, k * 0.55);
  g.strokeStyle = hex(WICK.gold, 0.7); g.lineWidth = 11 * k; g.lineCap = "round"; g.beginPath(); g.moveTo(h[0] + cos(a) * 2, h[1] + sin(a) * 2); g.lineTo(h[0] + cos(a) * l, h[1] + sin(a) * l); g.stroke();
  g.strokeStyle = "#ffffff"; g.lineWidth = 3.2 * k; g.beginPath(); g.moveTo(h[0] + cos(a) * 8, h[1] + sin(a) * 8); g.lineTo(h[0] + cos(a) * (l - 6), h[1] + sin(a) * (l - 6)); g.stroke();
  drawLantern(g, h[0] + cos(a) * (l + 4), h[1] + sin(a) * (l + 4), 7.4 * k + 1.6, a + PI / 2, k); g.restore();
}

/* ---------- 打中：纸灯啪地张开，火星溅开 ---------- */
function hitFx(g, q, k) {
  const e = 1 - k, b = q.big, u = out(min(1, k * 3.2)); g.translate(q.x, q.y); glow(g, WICK.flame, 0, 0, (20 + 8 * u) * b, e * 0.85);
  drawLantern(g, 0, -2, (6 + 5.5 * u) * b, (rnd(q.s, 3) - 0.5) * 0.5, e);
  if (!q.few) { const L = [[], []]; for (let i = 0; i < 8; i++) { const a = q.s + i * TAU / 8, r = (8 + 28 * out(k)) * b; L[i % 2].push([cos(a) * r + q.dir * 10 * k, sin(a) * r * 0.7 + 18 * k * k, (2.6 * e + 0.4) * b]); } dots(g, WICK.gold, L[0]); dots(g, WICK.core, L[1]); }
  g.strokeStyle = hex(WICK.paper, e); g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, (10 + 22 * u) * b, 0, TAU); g.stroke();
}
export function wickHit(o, x, y, big = 1, dir = 0) { const a = o.wick; if (!a || !o._wick) return; let c = 0; for (const q of a.fx) if (q.k === "hit") c++; a.fx.push({ k: "hit", x: x + (rnd(a.n, 1) - 0.5) * 12, y: y + (rnd(a.n, 2) - 0.5) * 14, t: 0, T: 0.4, big, dir, s: a.n++ % 7, few: c > 4 }); if (c > 11) a.fx.splice(a.fx.findIndex((q) => q.k === "hit"), 1); sfx.wick(big > 1 ? "thump" : "hit"); }

/* ---------- 各种动作 ---------- */
function hopFx(g, q, k) { const e = 1 - k, u = out(k); g.translate(q.x, q.y); glow(g, WICK.gold, 0, -4, 18 * (0.6 + 0.5 * u), e * 0.7); const L = []; for (let i = 0; i < 7; i++) { const m = i % 2 ? 1 : -1; L.push([m * (4 + (8 + 18 * rnd(i, q.s)) * u), -2 - 12 * rnd(i, q.s + 1) * sin(PI * min(1, k + 0.12)), (3.2 * e + 0.5)]); } dots(g, WICK.core, L); }
function airFx(g, q, k) { const e = 1 - k, u = out(min(1, k * 2.4)); g.translate(q.x, q.y + 4); glow(g, WICK.flame, 0, 0, 28 * (0.6 + 0.5 * u), e * 0.85); drawLantern(g, 0, 2, 8.4, 0, e); g.strokeStyle = hex(WICK.gold, e); g.lineWidth = 2; g.beginPath(); g.ellipse(0, 2, 10 + 22 * u, (10 + 22 * u) * 0.28, 0, 0, TAU); g.stroke(); }
function slamFx(g, q, k) {
  const t = q.t, R = q.R, e = t < 0.45 ? 1 : max(0, 1 - (t - 0.45) / 0.27); g.translate(q.x, q.y); glow(g, WICK.flame, 0, -6, 36, e * 0.7);
  const r = R * out(min(1, t / 0.22)); g.strokeStyle = hex(WICK.gold, e); g.lineWidth = 3.2 * e + 0.6; g.beginPath(); g.ellipse(0, 2, r, 8, 0, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, x = cos(a) * r * 0.92, y = 2 + sin(a) * 7; drawLantern(g, x, y - 8 * e, 5.4 * e + 1.2, sin(t * 8 + i) * 0.2, e); }
}
function lifeFx(g, q, k) { /* 存下第二条命：几盏灯升起来，一盏停在头顶 */
  const e = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; g.translate(q.x, q.y); for (let i = 0; i < 5; i++) { const u = clamp((k - i * 0.06) / 0.5, 0, 1); if (!u) continue; const x = (i - 2) * 16, y = -30 - 70 * out(u); drawLantern(g, x, y, 6.2, sin(q.s + i + k * 6) * 0.15, e * u); }
  drawLantern(g, 0, -98 - 6 * sin(k * 8), 8.4, 0, e);
}
function buffFx(g, q, k) { /* 强化：一圈灯从身上炸开，再绕着转 */
  const e = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25; g.translate(q.x, q.y); glow(g, WICK.flame, 0, -42, 50, e * 0.45);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + k * 5, r = 22 + 18 * out(min(1, k * 2)); drawLantern(g, cos(a) * r, -44 + sin(a) * r * 0.42, 6.4, a, e); }
}
function reviveFx(g, q, k) { /* 第二条命站起来：纸屑散开，灯重新点着；天赋「再来一次」圈画到 210 */
  const e = 1 - k, u = out(min(1, k * 1.6)); g.translate(q.x, q.y); glow(g, WICK.core, 0, -40, 40, e);
  drawLantern(g, 0, -52, 11 + 4 * u, 0, min(1, k * 3) * (0.4 + 0.6 * e));
  const L = []; for (let i = 0; i < 10; i++) { const a = q.s + i * 0.7, r = 12 + 40 * u; L.push([cos(a) * r, -40 + sin(a) * r * 0.6 - 20 * k, 3.2 * e + 0.5]); } dots(g, WICK.paper, L);
  if (q.R) { const r = q.R * out(min(1, k / 0.35)); g.strokeStyle = hex(WICK.gold, e); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 2, r, 10, 0, 0, TAU); g.stroke(); }
}
function lampFx(g, q, k) { const e = 1 - k; g.translate(q.x, q.y); drawLantern(g, 0, -8 - 18 * k, 6.2, sin(q.s + k * 7) * 0.25, e); glow(g, WICK.gold, 0, -8 - 18 * k, 14, e * 0.6); }

const DRAW = { hit: hitFx, hop: hopFx, air: airFx, slam: slamFx, life: lifeFx, buff: buffFx, revive: reviveFx, lamp: lampFx };
const LOW = new Set(["hop", "air", "slam", "lamp"]), HIGH = ["hit", "life", "buff", "revive", "slam"];

function spareOf(o, a) { return o.remote ? a.lifeGuess : !!o.spareLife; }
function buffOf(o, a) { return o.remote ? a.buffGuess : (o.buffT || 0); }

function tick(o, R) {
  let a = o.wick; if (!a || o.anim < a.an - 0.01 || o.anim > a.an + 1) a = o.wick = { fx: [], lamps: [], n: 0, an: o.anim, st: o.st, ult: o.ultAt, ground: o.ground, jumps: o.jumps | 0, x: o.x, y: o.y, hp: o.hp, spare: !!o.spareLife, buff: o.buffT || 0, lifeGuess: !!o.spareLife, buffGuess: o.buffT || 0, lifeUsed: !!o.lifeUsed, walk: 0 }; /* 第一次、录像拖了进度条：从头记 */
  const dt = clamp(o.anim - a.an, 0, 0.1), say = (k) => (o.fx && o.fx.parts ? sfx.from(o) : sfx).wick(k), add = (k, T, q) => a.fx.push({ k, T, t: 0, x: o.x, y: o.y, s: a.n++ % 7, ...q }); a.an = o.anim;
  for (const L of [a.fx, a.lamps]) for (const q of L) q.t += dt; a.fx = a.fx.filter((q) => q.t < q.T); a.lamps = a.lamps.filter((q) => q.t < 0.85);
  if (a.buffGuess > 0) a.buffGuess = max(0, a.buffGuess - dt);
  const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy);
  const dodging = o.st === "dodge" || (o.st === "attack" && o.move === "dash");
  if (dodging && d < 150) { a.slide = (a.slide || 0) + d; if (a.slide >= 30) { a.slide = 0; a.lamps.push({ x: o.x, y: o.y, t: 0, s: a.n++ }); } } else a.slide = 0; /* 闪过去每隔三十像素留一盏，才看得出是一盏一盏的灯 */
  if (a.lamps.length > 10) a.lamps.splice(0, a.lamps.length - 10);
  if (o.st !== a.st) { if (o.st === "dodge") say("dodge"); if (a.st === "plunge" && o.ground) { add("slam", 0.72, { R: R.slam }); say("slam"); } a.st = o.st; }
  if (o.ultAt !== a.ult) { const nu = o.ultAt != null && (a.ult == null || abs(o.ultAt - a.ult) > 0.25) && o.anim - o.ultAt < 0.3; a.ult = o.ultAt; if (nu) { /* 第一次大招存第二条命，之后是强化。lifeUsed 在放出的同一帧已经变成 true，所以用上一帧记下的 */ if (!a.lifeUsed) { a.lifeUsed = true; a.lifeGuess = true; a.fx = a.fx.filter((q) => q.k !== "life"); add("life", 1.15); say("life"); } else { a.buffGuess = R.buff || 3; a.fx = a.fx.filter((q) => q.k !== "buff"); add("buff", 0.9); say("buff"); } } }
  const spare = spareOf(o, a); if (spare && !a.spare) { a.lifeGuess = true; } if (!spare && a.spare && o.hp > 0 && a.hp <= 1) { add("revive", 0.85, { R: R.again || 0 }); say("revive"); a.lifeGuess = false; } a.spare = spare;
  if (o.hp > 1 && a.hp <= 0 && o.st !== "dead") { if (!a.fx.some((q) => q.k === "revive" && q.t < 0.2)) { add("revive", 0.85, { R: R.again || 0 }); say("revive"); } a.lifeGuess = false; }
  if (o.lifeUsed) a.lifeUsed = true; a.hp = o.hp; a.buff = buffOf(o, a);
  const j = o.jumps | 0; if (j > a.jumps && j > 1 && !o.ground) { add("air", 0.48); say("air"); } else if (o.ground !== a.ground && o.st !== "land" && o.st !== "dodge") add("hop", 0.34); a.jumps = j; a.ground = o.ground;
  if (o.ground && d < 40 && (o.st === "run" || o.st === "idle")) { a.walk += abs(dx); if (a.walk > 22) { a.walk = 0; a.lamps.push({ x: o.x - 8 * (o.face || 1), y: o.y, t: 0.35, s: a.n++ }); if (a.lamps.length > 18) a.lamps.shift(); } }
  a.x = o.x; a.y = o.y; return a;
}
const show = (g, q, cam, front) => { g.save(); DRAW[q.k](g, cam ? { ...q, x: q.x - cam } : q, clamp(q.t / q.T, 0, 1), front); g.restore(); };

/* 人画之前。R = { slam 下砸打多远, again 再来一次炸多远（没有就 0）, buff 强化几秒 } */
export function wickUnder(g, o, cam, R) {
  const a = tick(o, R), x = o.x - cam, spare = spareOf(o, a), buff = buffOf(o, a);
  g.save(); for (const q of a.lamps) { const k = q.t / 0.85; drawLantern(g, q.x - cam, q.y - 12 - 18 * k, 6.4 * (1 - k * 0.35), sin(q.s + q.t * 8) * 0.2, 1 - k); } g.restore();
  for (const q of a.fx) if (LOW.has(q.k)) show(g, q, cam);
  if (spare && o.hp > 0) { drawLantern(g, x, o.y - 98 + sin(o.anim * 3) * 2, 7.2, sin(o.anim * 2.2) * 0.08, 0.95); glow(g, WICK.gold, x, o.y - 98, 16, 0.45); }
  if (buff > 0 && o.hp > 0) { g.save(); g.globalCompositeOperation = "lighter"; glow(g, WICK.flame, x, o.y - 42, 46, 0.22 + 0.08 * sin(o.anim * 10)); g.restore(); for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + o.anim * 2.4; drawLantern(g, x + cos(t) * 28, o.y - 46 + sin(t) * 12, 5.6, t, 0.9); } }
  if (o.en >= 100 && o.hp > 0 && o.st !== "attack") glow(g, WICK.gold, x + (o.face || 1) * 22, o.y - 46, 12, 0.35 + 0.15 * sin(o.anim * 8)); /* 大招攒满：剑尖一点灯 */
}
export function wickOver(g, o, cam) { const a = o.wick; if (a) for (const k of HIGH) for (const q of a.fx) if (q.k === k) show(g, q, cam, true); }
export const glowOfWick = (o, col) => (o._wick ? [WICK.core, WICK.gold, WICK.flame, WICK.paper][Math.floor(Math.random() * 4) % 4] : col);
