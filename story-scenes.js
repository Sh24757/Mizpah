/* 剧情模式的画面：对话场景的背景（全用代码画）、人物小人、石料堆。
   背景的名字（bg）在 story-data.js 里用：camp-dusk 工棚区傍晚 / temple 神殿内 / temple-gate 神殿门外 / temple-crowd 神殿门外站满人 / home-night 家里夜里 /
   site-day 工地白天 / site-dusk 工地傍晚 / shed-night 工棚夜里 / site-night 工地夜里 / site-dawn 工地天亮。
   加新背景：在 BGS 里加一个同名函数就行；要画在人前面的东西，写成函数的 front。第三幕以后的背景在 story-scenes2.js。 */

import { drawRig } from "./rig.js?v=1798306433";
import { patches } from "./rig-looks.js?v=1798306433";
import "./story-looks.js?v=1798306433"; /* 剧情里的人的样子 */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 固定的伪随机：同一个种子每帧画出来一样，不会闪 */
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* 对话场景里人物画多大：按屏幕高、宽取小的那个 */
export function sceneScale(W, H) { return clamp(Math.min(H / 300, W / 230), 1.15, 2.6); }

/* 固定的姿势：站位里写 pose: "sit" 就用。角度都是 rig.js 的骨架角度（0 朝前，D 朝下，PI 朝后） */
const D = Math.PI / 2;
export const POSES = {
  sit: { y: 17, lean: 0.1, head: 0.05, fl1: -0.5, fl2: D + 0.25, bl1: -0.3, bl2: D + 0.42, fa1: 0.75, fa2: 0.05, ba1: 0.95, ba2: 0.2 },                       /* 坐在地上，抱着膝盖 */
  seat: { y: 12, lean: 0.06, head: 0.05, fl1: 0.05, fl2: D, bl1: 0.18, bl2: D + 0.05, fa1: D - 0.2, fa2: 0.45, ba1: D - 0.1, ba2: 0.55 },                    /* 坐在椅子、台阶上 */
  kneel: { y: 11.5, lean: 0.16, head: 0.2, fl1: 0.1, fl2: D, bl1: D + 0.25, bl2: Math.PI - 0.08, fa1: 0.85, fa2: 0.5, ba1: D + 0.3, ba2: D + 0.1 },         /* 单膝跪下 */
  crouch: { y: 9, lean: 0.34, head: -0.1, fl1: 0.28, fl2: D + 0.62, bl1: D - 0.5, bl2: PI(0.82), fa1: 0.9, fa2: 0.3, ba1: 1.2, ba2: 0.5 },                   /* 蹲着、猫着腰 */
  lie: { y: 31, rot: -D, lean: 0, head: 0.1, fl1: D - 0.05, fl2: D + 0.05, bl1: D + 0.12, bl2: D + 0.2, fa1: D + 0.1, fa2: D - 0.1, ba1: D + 0.3, ba2: D + 0.3, cloak: D + 0.1, hairA: D + 0.2 }, /* 躺着 */
  read: { fa1: 0.62, fa2: -0.3, ba1: 0.86, ba2: -0.12, head: 0.16 },                                                                                         /* 捧着书看 */
  give: { fa1: 0.35, fa2: -0.1, ba1: D + 0.15, ba2: D - 0.2, head: 0.06 },                                                                                  /* 把东西递过去 */
  point: { fa1: -0.05, fa2: -0.12, ba1: D + 0.25, ba2: D },
  face: { fa1: 0.35, fa2: -2.2, ba1: 0.6, ba2: -2.0, head: 0.3, lean: 0.16 },                                                                               /* 捂着脸 */
  down: { head: 0.34, lean: 0.12, fa1: D + 0.05, fa2: D - 0.1, ba1: D + 0.12, ba2: D },                                                                     /* 低着头 */
  sew: { y: 12, lean: 0.24, head: 0.22, fl1: 0.05, fl2: D, bl1: 0.18, bl2: D + 0.05, fa1: 0.85, fa2: -0.5, ba1: 0.95, ba2: -0.15 },                          /* 坐着缝衣服 */
  bow: { bow: { a: 1.05, pull: 0, cant: 1 }, fa1: 0.9, fa2: 1.15 },                                                                                         /* 弓拿在手里，没拉开 */
  aim: { bow: { a: 0, pull: 13, cant: 1 }, fa1: 0, fa2: 0, ba1: 0.9, ba2: PI(1) - 0.25, lean: -0.04, fl1: D - 0.35, fl2: D - 0.2, bl1: D + 0.4, bl2: D + 0.45 }, /* 拉满了弓 */
  shield: { st: "idle", guardUp: true, guardBlock: true },                                                                                                  /* 举盾（要有 guard 的人） */
};
function PI(k) { return Math.PI * k; }

/* 画一个人：原点在脚底。def = story-data.js 里 CAST 的一项。空着手的人不套用角色拿武器的姿势 */
const charCache = new Map();
export function charOf(def) {
  let c = charCache.get(def);
  if (!c) { c = { ...def, id: (!def.unarmed && def.id) || "story", _skin: "smooth", ...(def.unarmed ? { weapon: null } : {}) }; /* 空着手：弓只在 bow / aim 姿势里出现 */ charCache.set(def, c); }
  return c;
}
/* 隔几秒眨一下眼 */
const blink = (t, n) => { const k = (t + n * 1.37) % (3.1 + (n % 3) * 0.7); return k < 0.13 ? 0 : 1; };
/* 弓拉开了多少：k 0 = 垂在手里，1 = 拉满（按住拉弓那一段用） */
export function bowPose(k) {
  const m = (a, b) => a + (b - a) * k, A = POSES.aim; return { bow: { a: m(1.05, 0), pull: 13 * k, cant: 1 }, fa1: m(0.9, A.fa1), fa2: m(1.15, A.fa2), ba1: m(1.75, A.ba1), ba2: m(1.6, A.ba2), lean: m(0, A.lean), fl1: m(1.5, A.fl1), fl2: m(1.55, A.fl2), bl1: m(1.66, A.bl1), bl2: m(1.6, A.bl2) };
}
export function drawFigure(ctx, def, x, gy, k, face, anim, rig, opt = {}) {
  const sc = k * (def.scale || 1), base = opt.pose ? (typeof opt.pose === "string" ? POSES[opt.pose] : opt.pose) || null : null, lying = opt.pose === "lie";
  let pose = base; if (opt.talk && !base) pose = { fa1: D - 0.55 + 0.12 * Math.sin(anim * 5.3), fa2: D - 1.35 + 0.2 * Math.sin(anim * 7.1), head: 0.03 * Math.sin(anim * 6) }; /* 说话的时候手跟着动一动 */
  ctx.save();
  ctx.translate(x, gy);
  if (!opt.air) { ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(0, 2, (lying ? 34 : 18) * sc, 4 * sc, 0, 0, 7); ctx.fill(); }
  ctx.scale(face * sc, sc);
  drawRig(ctx, { face, st: (base && base.st) || opt.st || "idle", t: opt.t || 0, anim, vx: opt.vx || 0, vy: opt.vy || 0, ground: !opt.air, char: charOf(def), belt: false, glow: false, pose, eyes: opt.eyes ?? blink(anim, Math.round(x)), guardUp: base && base.guardUp, guardBlock: base && base.guardBlock }, def.colors, rig || {});
  if (opt.pose === "sew") lapRobe(ctx, anim);
  ctx.restore();
}
/* 缝衣服的时候，搭在膝盖上的那件百衲衣，和手里一上一下的针 */
const LAP = typeof Path2D === "function" ? new Path2D("M2 -19Q10 -23 16 -32L23 -32Q21 -23 26 -15Q30 -7 28 0L21 -3L15 0L9 -4L3 -7Z") : null;
export function lapRobe(g, t, needle = true) {
  if (!LAP) return; g.save(); g.clip(LAP); patches(g, 0, -34, 32, 36, 7.4, false); g.fillStyle = "rgba(20,12,30,0.16)"; g.fillRect(0, -34, 9, 36); g.restore(); g.strokeStyle = "#f3e7c9"; g.lineWidth = 1.1; g.stroke(LAP); if (!needle) return;
  const u = (t % 2.4) / 2.4, up = u < 0.5 ? u * 2 : 2 - u * 2, y = -33 - 9 * up; g.strokeStyle = "#c0392b"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(20, -31); g.quadraticCurveTo(26, y - 1, 23, y); g.stroke(); g.strokeStyle = "#eef2f8"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(23, y); g.lineTo(25.4, y + 4.6); g.stroke();
}
/* 没在说话的人暗下去：先画在一张小画布上，盖一层夜色，再贴回来（不用半透明，不然后面的背景会透过来） */
/* a = 整个人有多淡（尾声里人慢慢出来、慢慢不见），tint = 盖上去的颜色 */
let off = null;
export function dimmed(ctx, x, gy, k, dark, draw, a = 1, tint = "14,10,22") {
  if (a <= 0.01) return; if (dark < 0.02 && a > 0.99) { draw(ctx); return; }
  const r = ctx.getTransform().a || 1, w = Math.ceil(210 * k * r), h = Math.ceil(190 * k * r), foot = 36 * k * r;
  off = off || document.createElement("canvas"); if (off.width < w || off.height < h) { off.width = Math.max(off.width, w); off.height = Math.max(off.height, h); }
  const g = off.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  g.setTransform(r, 0, 0, r, w / 2 - x * r, h - foot - gy * r); draw(g);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(${tint},${dark})`; g.fillRect(0, 0, w, h);
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * a; ctx.drawImage(off, 0, 0, w, h, x - w / 2 / r, gy - (h - foot) / r, w / r, h / r); ctx.globalAlpha = ga;
}

/* 换站位：同一个人从原来的地方走过去，新来的人从屏幕边上走进来，走了的人走出去。
   list = 新的站位；now = 台上现在的人；cut = 直接换（刚开场、换了背景） */
export function moveCast(now, list, CAST, cut) {
  const key = (c) => (CAST[c.id] && CAST[c.id].same) || c.id, left = cut ? [] : now.filter((c) => !c.out), next = [];
  for (const c of list) {
    let best = null; for (const o of left) if (key(o) === key(c) && (!best || Math.abs(o.x - c.x) < Math.abs(best.x - c.x))) best = o;
    if (best) left.splice(left.indexOf(best), 1);
    next.push({ ...c, cx: best ? best.cx : cut || c.pop ? c.x : (c.from ? c.from < 0 : c.x < 0.5) ? -0.14 : 1.14, uy: best ? best.uy : c.up || 0, uv: best ? best.uv : 0, air: best ? best.air : false, rig: best ? best.rig : {}, dim: best ? best.dim : 0, seed: best ? best.seed : Math.random() * 5, popT: c.pop && !best ? 0.6 : 0 });
  }
  if (!cut) for (const o of now.filter((c) => c.out).concat(left)) if (!o.gone) next.push(o.vanish ? { ...o, out: true, goneT: 0.35 } : { ...o, pose: null, out: true, x: o.cx < 0.5 ? -0.16 : 1.16 });
  return next;
}

/* 石料堆：西蒙躲在后面 */
export function drawPile(ctx, cx, gy, w, hgt, seed = 1, dark = 0) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const r = hash(seed * 7 + i), bw = w * (0.32 + r * 0.22), bh = hgt * (0.32 + hash(seed * 3 + i) * 0.2);
    const row = i < 3 ? 0 : 1, x = cx - w / 2 + (row ? w * 0.18 : 0) + (i % 3) * (w * (row ? 0.34 : 0.33)) + (r - 0.5) * 6, y = gy - bh - row * hgt * 0.42;
    ctx.fillStyle = i % 2 ? "#6f6656" : "#7d7362";
    ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = "rgba(255,240,210,0.12)"; ctx.fillRect(x, y, bw, 2);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x, y + bh - 3, bw, 3);
  }
  if (dark) { ctx.fillStyle = `rgba(8,6,14,${dark})`; ctx.fillRect(cx - w / 2 - 2, gy - hgt - 4, w + 8, hgt + 6); }
}

/* ---------------- 背景 ---------------- */
function sky(ctx, W, H, top, mid, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function ground(ctx, W, H, gy, col, line) {
  ctx.fillStyle = col; ctx.fillRect(0, gy, W, H - gy);
  ctx.fillStyle = line; ctx.fillRect(0, gy, W, 2);
}
function column(ctx, x, top, gy, w, body, shade, crack) {
  ctx.fillStyle = body; ctx.fillRect(x - w / 2, top, w, gy - top);
  ctx.fillStyle = shade; ctx.fillRect(x + w * 0.18, top, w * 0.32, gy - top);
  ctx.fillStyle = "rgba(255,230,190,0.08)"; ctx.fillRect(x - w / 2, top, 3, gy - top);
  ctx.fillStyle = body; ctx.fillRect(x - w * 0.7, top, w * 1.4, 12); ctx.fillRect(x - w * 0.7, gy - 14, w * 1.4, 14);
  if (crack > 0) {
    ctx.strokeStyle = "rgba(10,6,4,0.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); let cx = x - w * 0.1, cy = top + 20; ctx.moveTo(cx, cy);
    const L = (gy - top - 40) * clamp(crack, 0, 1);
    for (let d = 0; d < L; d += 18) { cx += (hash(d + x) - 0.5) * w * 0.5; cy += 18; ctx.lineTo(clamp(cx, x - w / 2 + 2, x + w / 2 - 2), cy); }
    ctx.stroke();
  }
}
/* 一团烟、灰：中间浓，边上散开 */
function puff(ctx, x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.5, `rgba(${rgb},${a * 0.62})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function dust(ctx, W, H, t, n, col, speed) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = hash(i) * W, y = ((hash(i + 50) * H + t * speed * (0.6 + hash(i + 9))) % H);
    ctx.fillRect(x + Math.sin(t + i) * 4, y, 2, 2);
  }
}
function torch(ctx, x, y, t, s = 1) {
  const f = 0.85 + 0.15 * Math.sin(t * 13 + x) + 0.08 * Math.sin(t * 29 + x * 0.3);
  const g = ctx.createRadialGradient(x, y, 2, x, y, 120 * s * f);
  g.addColorStop(0, "rgba(255,190,110,0.35)"); g.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = g; ctx.fillRect(x - 130 * s, y - 130 * s, 260 * s, 260 * s);
  ctx.fillStyle = "#3a2a1c"; ctx.fillRect(x - 2 * s, y, 4 * s, 26 * s);
  ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.ellipse(x, y - 4 * s, 5 * s, 10 * s * f, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff0b8"; ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 2.2 * s, 5 * s * f, 0, 0, 7); ctx.fill();
}
/* 没建完的大神殿：一层层台基 + 脚手架 */
function siteBack(ctx, W, gy, col, scaf) {
  const bw = Math.min(W * 0.7, 560), bx = W * 0.62 - bw / 2;
  ctx.fillStyle = col;
  ctx.fillRect(bx, gy - 70, bw, 70); ctx.fillRect(bx + bw * 0.12, gy - 120, bw * 0.76, 50); ctx.fillRect(bx + bw * 0.26, gy - 158, bw * 0.48, 38);
  ctx.strokeStyle = scaf; ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) { const x = bx + bw * 0.2 + i * bw * 0.1; ctx.beginPath(); ctx.moveTo(x, gy - 70); ctx.lineTo(x, gy - 210); ctx.stroke(); }
  for (let j = 0; j < 4; j++) { const y = gy - 100 - j * 34; ctx.beginPath(); ctx.moveTo(bx + bw * 0.18, y); ctx.lineTo(bx + bw * 0.82, y); ctx.stroke(); }
}
function blocks(ctx, W, gy, list, a, b) {
  for (const [fx, w, hgt] of list) { const x = fx * W; ctx.fillStyle = a; ctx.fillRect(x, gy - hgt, w, hgt); ctx.fillStyle = b; ctx.fillRect(x, gy - hgt, w, 3); }
}

/* 远处整座第一代大神殿的影子（工棚区那一幕看得见） */
function templeFar(ctx, W, gy, col, edge) {
  const tw = Math.min(W * 0.66, 540), tx = W * 0.64, base = gy - 26;
  ctx.fillStyle = col;
  ctx.fillRect(tx - tw / 2, base - 110, tw, 110);
  ctx.beginPath(); ctx.moveTo(tx - tw * 0.56, base - 110); ctx.lineTo(tx, base - 190); ctx.lineTo(tx + tw * 0.56, base - 110); ctx.fill();
  ctx.fillStyle = edge;
  for (let i = 0; i < 7; i++) ctx.fillRect(tx - tw / 2 + 16 + i * (tw - 32) / 6 - 6, base - 100, 12, 100);
  ctx.strokeStyle = edge; ctx.lineWidth = 1.5; /* 屋顶上还搭着脚手架 */
  for (let i = 0; i < 5; i++) { const x = tx - tw * 0.2 + i * tw * 0.1; ctx.beginPath(); ctx.moveTo(x, base - 150 - Math.abs(i - 2) * -10); ctx.lineTo(x, base - 230); ctx.stroke(); }
  for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(tx - tw * 0.22, base - 175 - j * 22); ctx.lineTo(tx + tw * 0.22, base - 175 - j * 22); ctx.stroke(); }
}
/* 工人住的棚屋 */
function shack(ctx, x, gy, w, hgt, wall, roof) {
  ctx.fillStyle = wall; ctx.fillRect(x, gy - hgt, w, hgt);
  ctx.fillStyle = "rgba(0,0,0,0.18)"; for (let i = 8; i < w; i += 12) ctx.fillRect(x + i, gy - hgt, 2, hgt);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 8, gy - hgt); ctx.lineTo(x + w / 2, gy - hgt - hgt * 0.45); ctx.lineTo(x + w + 8, gy - hgt); ctx.fill();
  ctx.fillStyle = "#1a120c"; ctx.fillRect(x + w * 0.36, gy - hgt * 0.62, w * 0.24, hgt * 0.62);
}
/* 人群的剪影 + 火把（神殿门外那一幕） */
function crowd(ctx, W, gy, t) {
  for (let i = 0; i < 22; i++) {
    const x = W * (0.52 + hash(i + 40) * 0.5), hh = 34 + hash(i + 60) * 14, y = gy - 34 - hash(i + 2) * 6;
    ctx.fillStyle = i % 3 ? "#0e0d15" : "#14121c";
    ctx.beginPath(); ctx.arc(x, y - hh, 7, 0, 7); ctx.fill(); ctx.fillRect(x - 8, y - hh + 5, 16, hh);
  }
  for (const [fx, k] of [[0.56, 0], [0.74, 1], [0.97, 2]]) torch(ctx, W * fx, gy - 120, t + k, 0.9);
}

/* 没在说话的人暗多少：亮的地方少暗一点 */
const DARK = { "site-day": 0.3, "camp-dusk": 0.36, "site-dusk": 0.36, "site-dawn": 0.34 };

const BGS = {
  "camp-dusk"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#3c2f4a", "#c9785a", "#e9a86e");
    ctx.fillStyle = "rgba(255,214,150,0.9)"; ctx.beginPath(); ctx.arc(W * 0.16, gy - 70, 26, 0, 7); ctx.fill();
    templeFar(ctx, W, gy, "#4a3440", "#3a2834");
    /* 棚屋一排，挤在神殿脚下 */
    const list = [[0.0, 90, 64], [0.14, 76, 54], [0.3, 100, 70], [0.5, 84, 58], [0.66, 96, 66], [0.84, 88, 60]];
    for (const [fx, w, hh] of list) shack(ctx, fx * W, gy, w, hh, "#6b4e3a", "#4a3226");
    /* 炊烟 */
    for (let i = 0; i < 4; i++) { for (let j = 0; j < 3; j++) { const e = ((t * 9 + i * 30 + j * 34) % 102) / 102; puff(ctx, W * (0.2 + i * 0.22) + Math.sin(t * 0.8 + i + j * 2) * 7 + e * 16, gy - 92 - e * 110, 13 + e * 26, "226,206,196", 0.3 * Math.sin(e * Math.PI)); } }
    /* 晾衣绳，会晃 */
    const sw = Math.sin(t * 1.6) * 3;
    ctx.strokeStyle = "#3a2a20"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W * 0.6, gy - 92); ctx.quadraticCurveTo(W * 0.75, gy - 80 + sw, W * 0.9, gy - 92); ctx.stroke();
    for (let i = 0; i < 4; i++) { const x = W * (0.64 + i * 0.065); ctx.fillStyle = ["#8a7a62", "#6a7a8a", "#9a6a5a", "#7a8a6a"][i]; ctx.fillRect(x, gy - 88 + sw * 0.7, 14, 20); }
    ground(ctx, W, H, gy, "#6a5240", "#4a3a2c");
    /* 木桩，上面插着两根竹箭 */
    ctx.fillStyle = "#4a3424"; ctx.fillRect(W * 0.07, gy - 54, 12, 54); ctx.fillStyle = "#c9b08a"; ctx.fillRect(W * 0.07 - 2, gy - 44, 16, 3);
    ctx.strokeStyle = "#d8c49a"; ctx.lineWidth = 1.5; for (const dy of [-38, -24]) { ctx.beginPath(); ctx.moveTo(W * 0.07 + 12, gy + dy); ctx.lineTo(W * 0.07 + 30, gy + dy - 3); ctx.stroke(); }
  },
  "temple-crowd"(ctx, W, H, gy, t, fx) {
    BGS["temple-gate"](ctx, W, H, gy, t, fx);
    crowd(ctx, W, gy, t);
  },
  "home-night"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#140e0a", "#1e1610", "#261b12");
    ctx.fillStyle = "#2e2117"; for (let x = 0; x < W; x += 30) ctx.fillRect(x, 0, 27, gy);
    ctx.fillStyle = "#1b130d"; ctx.fillRect(0, H * 0.08, W, 12);
    /* 门：右边，关着 */
    const dx = W * 0.86; ctx.fillStyle = "#3a2a1c"; ctx.fillRect(dx, gy - 150, 70, 150); ctx.fillStyle = "#24190f"; ctx.fillRect(dx + 4, gy - 146, 62, 146);
    ctx.fillStyle = "#5a4430"; ctx.fillRect(dx - 6, gy - 86, 82, 7);
    /* 墙上一扇小窗，透进月光 */
    ctx.fillStyle = "#0c1020"; ctx.fillRect(W * 0.12, gy - 170, 56, 40); ctx.fillStyle = "rgba(170,190,240,0.25)"; ctx.fillRect(W * 0.12 + 4, gy - 166, 22, 32); ctx.fillRect(W * 0.12 + 30, gy - 166, 22, 32);
    ground(ctx, W, H, gy, "#21170f", "#3c2c1e");
    /* 草席、矮桌、油灯 */
    ctx.fillStyle = "#5a4a30"; ctx.fillRect(W * 0.04, gy - 6, W * 0.22, 6);
    const lx = W * 0.5; ctx.fillStyle = "#3e2c1c"; ctx.fillRect(lx - 34, gy - 22, 68, 6); ctx.fillRect(lx - 30, gy - 16, 5, 16); ctx.fillRect(lx + 25, gy - 16, 5, 16);
    const f = 0.85 + 0.15 * Math.sin(t * 9) + 0.06 * Math.sin(t * 21);
    const g = ctx.createRadialGradient(lx, gy - 32, 2, lx, gy - 32, Math.max(W, H) * 0.42 * f); g.addColorStop(0, "rgba(255,190,110,0.4)"); g.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#6a5030"; ctx.fillRect(lx - 6, gy - 28, 12, 6); ctx.fillStyle = "#ffcf7a"; ctx.beginPath(); ctx.ellipse(lx, gy - 33, 2.5, 5 * f, 0, 0, 7); ctx.fill();
  },
  "site-dusk"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#5a4a66", "#d08a62", "#e2a874");
    ctx.fillStyle = "rgba(255,200,140,0.85)"; ctx.beginPath(); ctx.arc(W * 0.86, gy - 60, 26, 0, 7); ctx.fill();
    siteBack(ctx, W, gy, "#8a6a5a", "#4e3a2e");
    ground(ctx, W, H, gy, "#8a6e54", "#5e4a38");
    blocks(ctx, W, gy, [[0.02, 70, 34], [0.9, 60, 30]], "#9e8668", "#c2a684");
    dust(ctx, W, gy, t, 14, "rgba(150,110,80,0.35)", 8);
  },
  temple(ctx, W, H, gy, t, fx) {
    sky(ctx, W, H, "#0c0906", "#1d140e", "#2a1d14");
    /* 远处的柱子 */
    for (let i = 0; i < 7; i++) column(ctx, (i + 0.5) * W / 6.2 - 20, H * 0.08, gy - 20, 24, "#2b2018", "#21180f", 0);
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, 0, W, gy);
    /* 梁 */
    ctx.fillStyle = "#1a120c"; ctx.fillRect(0, H * 0.06, W, 18);
    /* 火盆 */
    torch(ctx, W * 0.12, gy - 90, t, 1.2); torch(ctx, W * 0.9, gy - 90, t + 2, 1.2);
    /* 近处的柱子（会裂开那根） */
    column(ctx, W * 0.5, H * 0.04, gy, 46, "#4a3a2c", "#3a2d22", fx.crackT >= 0 ? fx.crackT * 1.4 : 0);
    column(ctx, W * 0.06, H * 0.04, gy, 40, "#43352a", "#352a20", 0);
    column(ctx, W * 0.95, H * 0.04, gy, 40, "#43352a", "#352a20", 0);
    ground(ctx, W, H, gy, "#2c2119", "#5a4634");
    ctx.fillStyle = "#3a2c21"; for (let i = 0; i < W; i += 70) ctx.fillRect(i, gy + 18, 40, 2);
    /* 黑暗里抬起来的东西：只是一大片影子，不画样子 */
    if (fx.crackT >= 0) {
      const k = clamp(fx.crackT / 1.4, 0, 1), cy = gy - H * 0.15 - k * H * 0.35;
      const g = ctx.createRadialGradient(W * 0.72, cy, 10, W * 0.72, cy, H * 0.55);
      g.addColorStop(0, `rgba(0,0,0,${0.75 * k})`); g.addColorStop(0.6, `rgba(0,0,0,${0.45 * k})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    dust(ctx, W, gy, t, 40, "rgba(200,180,150,0.35)", 30 + (fx.quake ? 50 : 0));
  },
  "temple-gate"(ctx, W, H, gy, t, fx) {
    sky(ctx, W, H, "#070912", "#141a2c", "#232436");
    ctx.fillStyle = "#e9e4cf"; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(W * 0.18, H * 0.16, 18, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    /* 神殿的影子：collapse 之后往下沉，扬起灰 */
    const k = fx.collapseT >= 0 ? clamp(fx.collapseT / 2.6, 0, 1) : 0, sink = k * k * H * 0.4;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, gy - 40); ctx.clip();
    ctx.fillStyle = "#0b0b12";
    const tx = W * 0.62, tw = Math.min(W * 0.62, 520);
    ctx.fillRect(tx - tw / 2, gy - 40 - H * 0.3 + sink, tw, H * 0.3);
    ctx.beginPath(); ctx.moveTo(tx - tw * 0.55, gy - 40 - H * 0.3 + sink); ctx.lineTo(tx, gy - 40 - H * 0.48 + sink); ctx.lineTo(tx + tw * 0.55, gy - 40 - H * 0.3 + sink); ctx.fill();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = "#16151f"; ctx.fillRect(tx - tw / 2 + 20 + i * (tw - 40) / 5 - 8, gy - 40 - H * 0.26 + sink, 16, H * 0.26); }
    ctx.restore();
    if (k > 0) {
      for (let i = 0; i < 26; i++) {
        const a = hash(i), r = (60 + a * 220) * k, x = tx + (hash(i + 3) - 0.5) * tw * 1.2, y = gy - 40 - hash(i + 7) * 80 * k;
        puff(ctx, x, y, r * 0.55, "128,118,108", 0.42 * (1 - k * 0.55));
      }
    }
    /* 台阶 */
    ctx.fillStyle = "#2b2a33"; for (let i = 0; i < 3; i++) ctx.fillRect(W * 0.38 - i * 30, gy - 40 + i * 14, W, 14);
    ground(ctx, W, H, gy, "#1e1d26", "#3c3a48");
  },
  "site-day"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#8fb3cf", "#d8cfb4", "#e7d6ae");
    ctx.fillStyle = "rgba(255,248,220,0.9)"; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.14, 24, 0, 7); ctx.fill();
    siteBack(ctx, W, gy, "#b8a588", "#6e5a40");
    ground(ctx, W, H, gy, "#a8916c", "#7a664a");
    blocks(ctx, W, gy, [[0.02, 70, 34], [0.08, 50, 22], [0.9, 60, 30]], "#c2b090", "#e2d4b4");
    dust(ctx, W, gy, t, 18, "rgba(150,120,80,0.35)", 10);
  },
  "shed-night"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#120c08", "#1c130d", "#21170f");
    /* 木板墙 */
    ctx.fillStyle = "#2a1d13"; for (let x = 0; x < W; x += 34) { ctx.fillRect(x, 0, 30, gy); }
    ctx.fillStyle = "#1a120b"; ctx.fillRect(0, H * 0.1, W, 14);
    ground(ctx, W, H, gy, "#1c140e", "#3a2a1c");
    /* 火堆：在中间，一明一暗 */
    const fxx = W * 0.5, f = 0.8 + 0.2 * Math.sin(t * 11) + 0.1 * Math.sin(t * 23);
    const g = ctx.createRadialGradient(fxx, gy - 10, 4, fxx, gy - 10, Math.max(W, H) * 0.5 * f);
    g.addColorStop(0, "rgba(255,170,90,0.45)"); g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#3a2618"; ctx.fillRect(fxx - 26, gy - 6, 52, 6);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ["#ff8a3a", "#ffb347", "#ffe08a"][i]; ctx.beginPath(); ctx.ellipse(fxx + (i - 1) * 6, gy - 14 - i * 3, 12 - i * 3, (20 - i * 4) * f, 0, 0, 7); ctx.fill(); }
  },
  "site-night"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#06070f", "#1a1420", "#3a1e18");
    const glow = 0.5 + 0.15 * Math.sin(t * 2.3);
    const g = ctx.createRadialGradient(W * 0.85, gy, 10, W * 0.85, gy, H * 0.7);
    g.addColorStop(0, `rgba(255,110,50,${0.35 * glow})`); g.addColorStop(1, "rgba(255,80,30,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    siteBack(ctx, W, gy, "#17131c", "#2a2028");
    ground(ctx, W, H, gy, "#17131a", "#3a2a26");
    torch(ctx, W * 0.42, gy - 120, t); torch(ctx, W * 0.96, gy - 120, t + 1);
    dust(ctx, W, gy, t, 20, "rgba(255,160,90,0.5)", -25);
  },
  "site-dawn"(ctx, W, H, gy, t) {
    sky(ctx, W, H, "#5b6178", "#b9a0a0", "#d8b9a2");
    siteBack(ctx, W, gy, "#6a5f62", "#4a3f40");
    /* 烟 */
    for (let i = 0; i < 5; i++) { for (let j = 0; j < 3; j++) { const e = ((t * 11 + i * 40 + j * 62) % 186) / 186; puff(ctx, W * (0.3 + i * 0.15) + Math.sin(t * 0.7 + i + j * 2) * 9 + e * 26, gy - 96 - e * 190, 24 + e * 46 + i * 3, "66,60,68", 0.4 * Math.sin(e * Math.PI)); } }
    ground(ctx, W, H, gy, "#6e6258", "#4e443c");
    blocks(ctx, W, gy, [[0.05, 80, 38], [0.84, 70, 30]], "#857a6c", "#a3988a");
  },
};

/* 后面几幕的背景写在 story-scenes2.js，用这里的小工具，写好了登记进来。dark = 没在说话的人暗多少 */
export const addScenes = (o, dark) => { Object.assign(BGS, o); Object.assign(DARK, dark || {}); };
export const bgNames = () => Object.keys(BGS); /* 检查剧本用 */
/* 只画背景（尾声边走边换背景用）。fx.u = 画多大，不给就跟对话里一样大（前两幕的背景不看这个） */
export const backdrop = (name, ctx, W, H, gy, t, fx = {}) => BGS[name](ctx, W, H, gy, t, fx);
export { clamp, hash, torch, dust, puff, sky, ground, column, shack };

/* 画一整个对话场景。
   st = { bg, cast: moveCast 给的站位, who（正在说话的 id，没有 = 全亮）, typing 正在打字, dt, fx: { quake, crackT, collapseT, flashT, shakeT }, draw(ctx, W, H, gy, k, t) 额外画的东西 }
   手机横着拿的时候地面往上抬一点，脚别被对话框挡住（still = 目录上的小图，不用抬）
   CAST = story-data.js 里的人物表 */
/* 喜灵大笑：一圈一圈金色的光从身上往外推。e = 笑了几秒，a = 有多亮 */
export function laughRings(ctx, x, y, k, e, R, a = 1, glow = true) {
  if (glow) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(x, y, 0, x, y, 120 * k); g.addColorStop(0, `rgba(255,226,140,${0.34 * a})`); g.addColorStop(1, "rgba(255,226,140,0)"); ctx.fillStyle = g; ctx.fillRect(x - 130 * k, y - 130 * k, 260 * k, 260 * k); ctx.restore(); }
  for (let i = 0; i < 9; i++) { const q = (e - i * 0.34) / 1.9; if (q <= 0 || q >= 1) continue; const r = 14 * k + R * q * (2 - q) * 0.7, w = (1 - q) * a; ctx.strokeStyle = `rgba(255,224,130,${0.62 * w})`; ctx.lineWidth = (3.4 - q * 2) * k; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.strokeStyle = `rgba(255,248,214,${0.5 * w})`; ctx.lineWidth = 1.1 * k; ctx.beginPath(); ctx.arc(x, y, r - 4 * k, 0, 7); ctx.stroke(); }
}
export function drawScene(ctx, W, H, t, st, CAST) {
  const gy = Math.round(W < H ? H * 0.6 : H < 520 && !st.still ? Math.min(H * 0.7, H - 122) : H * 0.7), k = sceneScale(W, H), fx = st.fx || {}, dt = st.dt || 0;
  let ox = 0, oy = 0;
  if (fx.quake) { ox += Math.sin(t * 37) * 1.6; oy += Math.cos(t * 41) * 1.2; }
  if (fx.shakeT > 0) { const s = fx.shakeT * 14; ox += (Math.random() - 0.5) * s; oy += (Math.random() - 0.5) * s; }
  ctx.save(); ctx.translate(ox, oy);
  const bg = BGS[st.bg] || BGS.temple; bg(ctx, W, H, gy, t, fx);
  const cast = st.cast || [], night = DARK[st.bg] ?? 0.42, step = Math.max(0.34, 150 / W) * dt;
  for (const c of cast) {
    const def = CAST[c.id]; if (!def) continue;
    if (!c.out && c.x >= 0 && c.x <= 1) { const m = Math.min(0.12, 29 * k / W), q = clamp(c.x, m, 1 - m); if (q !== c.x) { if (c.cx === c.x) c.cx = q; c.x = q; } } /* 屏幕窄：站在边上的人往里让一点，别切掉半个 */
    const gap = c.x - c.cx, walk = Math.abs(gap) > 0.004;
    if (walk) c.cx += Math.sign(gap) * Math.min(Math.abs(gap), step * (1 + Math.abs(gap) * 1.8)); /* 离得远就走快一点 */
    if (c.out && (!walk || c.goneT != null)) { if (c.goneT != null) { c.goneT -= dt; if (c.goneT <= 0) c.gone = true; } else c.gone = true; }
    if (c.popT > 0) c.popT -= dt;
    const up = c.up || 0; if (c.uy == null) c.uy = up; if (c.uy !== up && !c.air) { if (Math.abs(up - c.uy) < 20) c.uy = up; else { c.air = true; c.uv = Math.sqrt(1520 * (Math.max(0, up - c.uy) + 14)); } } /* 站的高度变了（从墙头跳下来）：跳一下，别一下子就到 */
    if (c.air) { c.uv -= 760 * dt; c.uy += c.uv * dt; if (c.uv < 0 && c.uy <= up) { c.uy = up; c.uv = 0; c.air = false; } }
    const target = !st.who || st.who === c.id || (def.same || c.id) === ((CAST[st.who] || {}).same || st.who) ? 0 : 1; c.dim += (target - c.dim) * Math.min(1, dt * 7);
  }
  if (st.cast) st.cast = cast.filter((c) => !c.gone);
  (st.cast || []).forEach((c, i) => {
    const def = CAST[c.id]; if (!def) return;
    const x = c.cx * W, gap = c.x - c.cx, walk = Math.abs(gap) > 0.004, face = walk && !c.pose ? Math.sign(gap) : c.face || 1, me = st.who === c.id;
    const y = gy - (c.uy || 0) * k;
    if (c.popT > 0 || c.goneT > 0) sparkle(ctx, x, y - 36 * k, k, clamp((c.popT > 0 ? c.popT / 0.6 : c.goneT / 0.35), 0, 1));
    if (c.goneT != null && c.goneT < 0.2) return;
    dimmed(ctx, x, y, k, c.dim * night, (g) => {
      drawFigure(g, def, x, y, k, face, t * (walk ? 0.8 : 1) + c.seed, c.rig, { st: c.air ? "jump" : walk ? "run" : "idle", vx: walk ? face * 95 : 0, vy: c.air ? -c.uv : 0, air: c.air, pose: (walk || c.air) && !c.slide ? null : c.pose, talk: me && st.typing && !c.air, eyes: c.eyes });
      if (c.hide) drawPile(g, x + (c.face || 1) * 6 * k, y + 2, 62 * k, 44 * k, i + 3);
    });
  });
  if (bg.front) bg.front(ctx, W, H, gy, t, fx);
  if (fx.laugh != null && t - fx.laugh < 5) { const c = (st.cast || []).find((q) => (CAST[q.id] || {}).fig && /xiling/.test(CAST[q.id].fig)); if (c) laughRings(ctx, c.cx * W, gy - 44 * k, k, t - fx.laugh, Math.max(W, H) * 0.8, clamp((5 - (t - fx.laugh)) / 1.5, 0, 1)); }
  if (st.draw) st.draw(ctx, W, H, gy, k, t);
  ctx.restore();
  if (fx.flashT > 0) { ctx.fillStyle = `rgba(255,250,235,${clamp(fx.flashT, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
}
/* 喜灵说来就来、说走就走：一圈金色的光点 */
function sparkle(ctx, x, y, k, q) {
  ctx.save(); ctx.globalAlpha *= q; const g = ctx.createRadialGradient(x, y, 2, x, y, 60 * k); g.addColorStop(0, "rgba(255,236,170,0.8)"); g.addColorStop(1, "rgba(255,220,120,0)"); ctx.fillStyle = g; ctx.fillRect(x - 60 * k, y - 60 * k, 120 * k, 120 * k);
  ctx.fillStyle = "#fff3c4"; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.4, r = (1.1 - q) * 58 * k + 8; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.4 * q + 0.6, 0, 7); ctx.fill(); }
  ctx.restore();
}
