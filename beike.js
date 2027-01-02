/* 贝克（守城的人）：剑士，使一杆长枪。characters.js 里 lance: {...}。这里是竞技场（含忍斗、2 对 2）的写法，不死长夜的在 game-heroes.js 的 lanceKit（数值共用 LANCE_DEF）。
   普攻：第一下拧身往四周扫一圈（前后都打得到）；第二下把枪竖起来，上下转一整圈，像风车（身前、头顶、身后都打得到，2027-01-01 站长：「普攻一左右转一圈，普攻二上下转一圈」）；第三下是闪攻：朝出手的方向冲过去捅一枪，只能往前，不能拐弯，枪尖碰到人就停住。
   重击「清路」：第一下和第二下连在一起，先横着转一圈、再竖着转一圈。
   被动「守桥」：用枪尖那一段打中，多疼三成，还把人往外推一点；贴着身子打中的没有这份好处。
   大招「城还在」：5 秒伤害 1.5 倍，普攻和重击都够得更远。这几秒不攒大招。
   弱点：怕被人抱住打，不会回血，没有护盾。
   枪尖算不算，出手的人那边说了算（info.tip），联机对面照着放效果；大招还剩几秒在快照里（snap 的 lan）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx } from "./sfx.js?v=1798872440";
import { tune } from "./tune.js?v=1798872440";
import { tipSwallow } from "./kite-beike-fx.js?v=1798872440"; /* 皮肤「纸鸢」 */
export const LANCE_DEF = {
  tip: 0.3,        /* 枪尖：多疼几成 */
  tipAt: 0.7,      /* 从这一招够得着的几成开始算枪尖（大招够得更远，但是从哪里开始算不变） */
  push: 90,        /* 枪尖：多推多远 */
  rush: 125,       /* 第三下往前冲多远 */
  ultT: 5,         /* 城还在：几秒 */
  ultK: 1.5,       /* 城还在：伤害几倍 */
  ultR: 1.3,       /* 城还在：够得多远（倍数） */
  copy: 0.5,       /* 尘洛复刻：这几秒多打几成（再 ×0.7），够不远 */
  reach: { l1: 100, l2: 108, l3: 104, air: 104, dash: 110, h1: 106, h2: 118 }, /* 每一下够多远 */
  mul: { l1: 0.72, l2: 0.8, l3: 0.9, air: 0.76, dash: 0.84, h1: 0.56, h2: 0.9 } /* 每一下的倍数（攻击 × 倍数 × 2） */
};
tune("hero.beike.lance", LANCE_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const lanceOf = (f) => { const c = (f.char && f.char.lance) || {}; return { ...LANCE_DEF, ...c, reach: { ...LANCE_DEF.reach, ...c.reach }, mul: { ...LANCE_DEF.mul, ...c.mul } }; };
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WARM = "#ffc46a", UP = 142;
const fresh = () => ({ ult: 0, at: -9, say: -9 });
const S = (f) => f.lance || (f.lance = fresh());

export const guarding = (f) => !!(f.lance && f.lance.ult > 0);
export const lanceMul = (f) => (guarding(f) ? lanceOf(f).ultK : 1);
/* 枪现在长了几成：0 平常，1 大招开着（出来 0.2 秒长出去，最后 0.3 秒收回来）。画枪、挥出去的光都看它 */
export const growK = (left, age) => (left > 0 ? Math.min(1, left / 0.3) * (1 - Math.pow(1 - clamp(age / 0.2, 0, 1), 3)) : 0);
export const lanceGrow = (f) => (f.lance ? growK(f.lance.ult, f.anim - f.lance.at) : 0);

/* 招式表（竞技场、不死长夜共用）：R 是底子，D 是数值，k 是够得多远的倍数，T 是动作放慢几成 */
export function lanceTable(name, R, D, k = 1, T = 1) {
  const r = D.reach, m = D.mul, mv = (o) => ({ ...R, ...o, t: o.t * T, a0: o.a0 * T, a1: o.a1 * T, cc: R.cc !== false });
  if (name === "l1") return mv({ t: 0.34, a0: 0.1, a1: 0.2, rx: r.l1 * k, ry: 72, dmg: m.l1, kb: 110, up: 0, step: 0, both: true });
  if (name === "l2") return mv({ t: 0.42, a0: 0.12, a1: 0.27, rx: r.l2 * k, ry: 130 * k, dmg: m.l2, kb: 120, up: 0, step: 0, both: true, bx: r.l2 * k * 0.86 }); /* 竖着一圈：身前、头顶、身后都打得到 */
  if (name === "l3") return mv({ t: 0.48, a0: 0.11, a1: 0.28, rx: r.l3 * k, ry: 70, dmg: m.l3, kb: 240, up: 0, step: 0, rush: D.rush, halt: true });
  if (name === "air") return { ...R, rx: r.air * k, ry: 84, dmg: m.air };
  if (name === "dash") return { ...R, rx: r.dash * k, dmg: m.dash };
  const win = 0.13 * T, h = [0.2 * T, 0.5 * T];
  return { ...R, t: 0.84 * T, a0: h[0], a1: h[1] + win, hits: h, win, multi: true, both: true, rx: r.h2 * k, ry: 142 * k, dmg: m.h2, dmgs: [m.h1, m.h2], step: 0, kb: 420, up: 230, cc: true,
    segs: [{ rx: r.h1 * k, ry: 78, kb: 50, up: 0 }, { rx: r.h2 * k, ry: 142 * k, bx: r.h2 * k * 0.86, kb: 420, up: 230, big: true }] };
}
export const lanceMv = (f, name, R) => { const D = lanceOf(f); return lanceTable(name, R, D, guarding(f) ? D.ultR : 1); };
/* 枪尖：离得够远才算。far 是两个人中间隔多远，rx 是这一下够得着多远，k 是大招放大了几倍 */
export const atTip = (D, far, rx, k = 1) => far >= D.tipAt * rx / k;
export function lanceInfo(f, info, t, M) {
  const D = lanceOf(f); if (!(info.dmg > 0) || !atTip(D, Math.abs(t.x - f.x), M.rx, guarding(f) ? D.ultR : 1)) return info;
  return { ...info, dmg: Math.round(info.dmg * (1 + D.tip)), kb: (info.kb || 0) + D.push, tip: 1 };
}
/* 枪尖打中：一颗金星、一圈光、叮的一声。e 是挨打的人，两边都放（hitVisual） */
export function tipFx(e, d) {
  const fx = e.fx; sfx.from(e).lance("tip"); if (!fx || !fx.parts) return; const x = e.x - d * 14, y = e.y - 54, kite = (e._targets || []).some((t) => t._kite); /* 皮肤「纸鸢」：金星换成金燕子 */
  fx.parts.push({ tip: true, kite, dir: d, ring: true, x, y, vx: 0, vy: 0, life: 0.26, max: 0.26, col: WARM, R: 30 });
  for (let i = 0; i < 5; i++) { const a = (d > 0 ? 0 : PI) + (Math.random() - 0.5) * 1.3, v = 240 + Math.random() * 260; fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.2 + Math.random() * 0.14, col: i % 2 ? "#fff1c8" : WARM, r: 2, streak: true }); }
  if (fx.text && !(e._tipSay > e.anim)) { e._tipSay = e.anim + 1.1; fx.text(e.x + d * 18, e.y - 96, "枪尖", WARM); }
}
/* 那颗金星：四个尖，一边转一边收；外面一圈光往外扩（arena.js、game.js 画零件的时候叫） */
export function tipStar(g, q) {
  if (q.kite) return tipSwallow(g, q);
  const k = clamp(q.life / q.max, 0, 1), e = 1 - k, r = 30 * (0.55 + 0.6 * Math.sin(Math.min(1, e * 1.6) * PI * 0.5)) * (0.35 + 0.65 * k);
  g.save(); g.translate(q.x, q.y); g.globalAlpha = Math.min(1, k * 1.5); g.strokeStyle = q.col; g.lineWidth = 3.4 * k + 0.6; g.beginPath(); g.arc(0, 0, 10 + 26 * e, 0, 7); g.stroke();
  g.rotate(0.35 * e); for (const [c, s] of [["rgba(120,62,10,0.55)", 1.22], [q.col, 1], ["#fffbe8", 0.56]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, R = (i % 2 ? 0.2 : i % 4 ? 0.72 : 1.15) * r * s; g[i ? "lineTo" : "moveTo"](Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.fill(); }
  g.restore();
}
/* 大招：按下就开 */
export function lanceUlt(f) {
  const s = S(f), D = lanceOf(f); f.en -= 100; f.ultAt = f.anim; s.ult = D.ultT; s.at = f.anim; f.vx = 0;
  f.fx.flash = 0.12; f.fx.shake = Math.max(f.fx.shake || 0, 7); f.fx.text(f.x, f.y - UP, f.char.skill.name, f.C.glow, true);
  if (!f._kite) f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.45, col: f.C.glow, R: 150 }); if (f.fx.burst) f.fx.burst(f.x, f.y - 50, WARM, 18, 240);
}
export function lanceTick(f, dt) {
  const s = f.lance; if (!s || !(s.ult > 0)) return; s.ult = f.ko ? 0 : Math.max(0, s.ult - dt);
  if (!(s.ult > 0) && !f.ko && !f.remote) f.fx.text(f.x, f.y - 120, "灯暗了", "rgba(235,222,200,0.9)");
}
export function lanceReset(f) { f.lance = f.char.lance ? fresh() : null; }
export const snapLance = (f) => (f.char.lance && f.lance && f.lance.ult > 0 ? +f.lance.ult.toFixed(2) : 0);
export function loadLance(f, v) { const s = S(f), u = v || 0; if (u > 0 && !(s.ult > 0)) s.at = f.anim - Math.max(0, lanceOf(f).ultT - u); s.ult = u; }

/* ---------- 画（竞技场和不死长夜共用；x、y 是脚底） ---------- */
/* 城还在：身后立起来一截城墙，窗里的灯都亮着；快到时间就淡下去。k 0～1 */
export function drawCity(g, x, y, an, k, { foe = false, s = 1 } = {}) {
  if (!(k > 0)) return; g.save(); g.translate(x, y + 3); g.scale(s, s * (0.55 + 0.45 * k)); g.globalAlpha = k;
  const W = 104, H = 112, glow = g.createRadialGradient(0, -52, 10, 0, -52, 130);
  glow.addColorStop(0, foe ? "rgba(255,150,120,0.34)" : "rgba(255,196,106,0.36)"); glow.addColorStop(1, "rgba(255,196,106,0)"); g.fillStyle = glow; g.fillRect(-130, -182, 260, 185);
  const wall = g.createLinearGradient(0, -H, 0, 0); wall.addColorStop(0, "rgba(58,70,84,0.7)"); wall.addColorStop(0.7, "rgba(40,50,64,0.5)"); wall.addColorStop(1, "rgba(30,38,52,0)");
  g.fillStyle = wall; g.beginPath(); g.moveTo(-W, 0); g.lineTo(-W, -62);
  for (let i = 0; i < 4; i++) { const X = -W + i * 17; g.lineTo(X, -70); g.lineTo(X + 9, -70); g.lineTo(X + 9, -62); g.lineTo(X + 17, -62); }
  g.lineTo(-38, -62); g.lineTo(-38, -H); for (let i = 0; i < 5; i++) { const X = -38 + i * 17; g.lineTo(X, -H - 8); g.lineTo(X + 8.5, -H - 8); g.lineTo(X + 8.5, -H); g.lineTo(Math.min(38, X + 17), -H); }
  g.lineTo(38, -62); for (let i = 0; i < 4; i++) { const X = 38 + i * 17; g.lineTo(X, -62); g.lineTo(X + 8, -62); g.lineTo(X + 8, -70); g.lineTo(X + 17, -70); g.lineTo(X + 17, -62); }
  g.lineTo(W, -62); g.lineTo(W, 0); g.fill();
  const rim = g.createLinearGradient(0, -H, 0, -8); rim.addColorStop(0, "rgba(255,214,150,0.55)"); rim.addColorStop(1, "rgba(255,214,150,0)"); g.strokeStyle = rim; g.lineWidth = 1.6; g.stroke();
  const win = (X, Y, i) => { const b = 0.72 + 0.28 * Math.sin(an * (2.2 + i * 0.37) + i * 2.1), on = clamp(k * 1.5 - i * 0.05, 0, 1); g.globalAlpha = on * b; g.fillStyle = foe ? "#ffb08a" : "#ffd88a"; g.beginPath(); g.moveTo(X - 3.4, Y); g.lineTo(X - 3.4, Y - 7); g.arc(X, Y - 7, 3.4, PI, 0); g.lineTo(X + 3.4, Y); g.closePath(); g.fill(); };
  [[-20, -86], [0, -92], [20, -86], [-88, -36], [-66, -42], [66, -42], [88, -36], [-22, -62], [22, -62]].forEach(([X, Y], i) => win(X, Y, i));
  g.restore();
}
/* 脚下一圈：里面淡、外面亮的那一段就是枪尖够得着的地方 */
export function drawReach(g, x, y, r0, r1, an, k, ry = 0.13) {
  if (!(k > 0)) return; g.save(); g.translate(x, y + 2); g.scale(1, ry); g.globalAlpha = k;
  g.strokeStyle = "rgba(255,196,106,0.2)"; g.lineWidth = r1 - r0; g.beginPath(); g.arc(0, 0, (r0 + r1) / 2, 0, 7); g.stroke();
  g.strokeStyle = "rgba(255,222,160,0.9)"; g.lineWidth = 6; g.setLineDash([26, 14]); g.lineDashOffset = -an * 40; g.beginPath(); g.arc(0, 0, r1, 0, 7); g.stroke(); g.restore();
}
export function lanceUnder(g, f) {
  const k = lanceGrow(f); if (!(k > 0) || f.ko || f._kite) return; /* 「纸鸢」自己画城头和脚下那一圈 */ const D = lanceOf(f), foe = !(f.isMe || f.isAlly) && !!f.overhead;
  drawCity(g, f.x, f.y, f.anim, k, { foe }); drawReach(g, f.x, f.y, D.reach.l1 * D.tipAt, D.reach.l1 * D.ultR, f.anim, k, f.belt ? 0.4 : 0.13);
}
/* 皮肤「纸鸢」要知道的：城还在还剩几秒、一共几秒、竿子长了几成、脚下那一圈（枪尖从哪到哪） */
export const lanceLook = (f) => { const D = lanceOf(f); return { ult: f.lance ? f.lance.ult : 0, max: D.ultT, grow: f.ko ? 0 : lanceGrow(f), r0: D.reach.l1 * D.tipAt, r1: D.reach.l1 * D.ultR, ry: f.belt ? 0.4 : 0.13 }; };
export function lanceTags(f, tags) { if (guarding(f)) tags.push([`城还在 ${f.lance.ult.toFixed(1)}`, WARM]); }

/* ---------- 人机 ---------- */
/* 城还在：人够得着才开，别对着空气开 */
export function botGuardCity(me, opp, ad, dy, open) { return !guarding(me) && dy < 90 && ad < 190 && (open || !opp.threatening(150, me) || me.hp < me.max * 0.4); }
/* 被贴住了：枪尖够不着，聪明的会往后撤一步再打 */
export function botSpace(me, opp, ad, iq) {
  const D = lanceOf(me), near = D.reach.l1 * D.tipAt - 8, room = (Math.sign(opp.x - me.x) || me.face) > 0 ? me.x - 30 : me.world.width - 30 - me.x;
  return ad < near && room > 70 && me.ground && !(opp.st === "hurt" || opp.st === "stun") && Math.random() < 0.3 * iq;
}
