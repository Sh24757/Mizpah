/* 霍纳（站出来的人）：剑士。characters.js 里 notch: {...}。这里是竞技场（含忍斗、2 对 2）的写法，不死长夜的在 game-heroes.js 的 notchKit（数值共用 NOTCH_DEF）。
   被动「刻木」：连着打中两下、中间没挨打，就在老师给的木头上刻一道，最多五道；每道打得更疼、出手更快。挨打掉一道（一套连招只掉一道）。
   重击「插旗」：把背上的旗插到地上，周围一圈是他的地盘：站在圈里挨打不掉刻痕，打中一下就刻一道。插下去的时候自己多一层最大生命三成的护盾，跟旗一样久；代价是再按一次把旗拔回来的时候，只把前后的人扫开，不掉血（2026-12-31，站长定的）。
   大招「站出来」：替老师说话的那一下。往前一步，震开身边的人，刻痕直接刻满，几秒内不掉、每道更管用；时间一到全部清空（说完话就被打发走了）。这几秒不攒大招。
   弱点：一道都没有的时候很普通；怕被远远地耗着打。
   刻痕只在自己这台设备上算，联机对面看快照（snap 里的 nt）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx } from "./sfx.js?v=1798851383";
import { plantedFlag, drawPole, drawFlag } from "./huona-flag.js?v=1798851383";
import { tune } from "./tune.js?v=1798851383";
export const NOTCH_DEF = {
  max: 5,          /* 最多刻几道 */
  dmg: 0.06,       /* 每道多打几成 */
  haste: 0.04,     /* 每道出手快几成（只算普攻） */
  hits: 2,         /* 连着打中几下刻一道 */
  ringHits: 1,     /* 站在自己的旗子圈里，打中几下刻一道 */
  gate: 1.2,       /* 掉过一道以后，几秒内不再掉 */
  flagT: 6,        /* 旗插多久 */
  flagR: 150,      /* 地盘多大（半径） */
  shield: 0.3,     /* 插旗：护盾是最大生命的几成，留到旗到时间 */
  flagCd: 5,       /* 旗收回来以后，几秒才能再插 */
  ultT: 6,         /* 站出来：几秒 */
  ultK: 1.5,       /* 站出来的时候，每道顶几道用 */
  ultR: 150,       /* 站出来：震开多远的人 */
  copy: 0.3,       /* 尘洛复刻：没有刻痕，这几秒多打几成（再 ×0.7） */
  mul: { l1: 0.8, l2: 0.8, l3: 0.96, air: 0.8, dash: 0.86, heavy: 1.1, stand: 1.3 } /* 每一下的倍数（攻击 × 倍数 × 2） */
};
tune("hero.huona.notch", NOTCH_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const notchOf = (f) => ({ ...NOTCH_DEF, ...((f.char && f.char.notch) || {}) });
const BASIC = /^(l[1-3]|air|dash)$/, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RED = "#ff8a62", UP = 160; /* 冒的字放在名字上面 */
const fresh = () => ({ n: 0, hits: 0, act: -1, gate: 0, cd: 0, ultT: 0, flag: null, at: -9 });
const N = (f) => f.notch || (f.notch = fresh());

/* 现在每道算几道用：站出来的时候更管用 */
const eff = (f) => { const s = f.notch; return s ? s.n * (s.ultT > 0 ? notchOf(f).ultK : 1) : 0; };
export const notchMul = (f) => 1 + notchOf(f).dmg * eff(f);
const pace = (f) => 1 / (1 + notchOf(f).haste * eff(f));
/* 招式表：第三刀是弓步直刺，够得远、不把人挑飞。pull 拔旗横扫、stand 站出来：身前身后都打得到（both） */
export function notchMv(f, name, R) {
  const D = notchOf(f), m = D.mul || {};
  if (name === "heavy") return { t: 0.54, a0: 0.21, a1: 0.32, rx: 100, ry: 100, dmg: m.heavy, kb: 230, up: 150, step: 20, cc: true, plant: true };
  if (name === "pull") return { t: 0.6, a0: 0.2, a1: 0.36, rx: 132, ry: 100, dmg: 0, kb: 380, up: 240, step: 0, cc: true, both: true, pull: true }; /* 只推人，不掉血 */
  if (name === "stand") return { t: 0.52, a0: 0.14, a1: 0.26, rx: D.ultR, ry: 120, dmg: m.stand, kb: 460, up: 240, step: 90, cc: true, both: true, big: true, stand: true };
  const k = pace(f); if (name === "l3") R = { ...R, t: 0.36, a0: 0.1, a1: 0.18, rx: R.rx * 1.18, kb: 190, up: 0 };
  return { ...R, t: R.t * k, a0: R.a0 * k, a1: R.a1 * k, ...(m[name] ? { dmg: m[name] } : null) };
}
/* 旗在哪：back 背着，hand 拿在手里（正往下插、正在扫），out 插在地上或者正飞回来 */
export function flagAt(f) {
  const s = f.notch, a = f.st === "attack";
  if (a && !(s && s.flag)) { const M = f.M || {}, end = (M.t || 0.54) - 0.09; /* 头尾各留一小截：换手的那一瞬间旗布会盖住脸 */
    if ((f.move === "heavy" && f.t > 0.05 && f.t < (M.a0 || 0.21) + 0.02) || (f.move === "pull" && f.t < end) || (f.move === "stand" && f.t > 0.05 && f.t < end)) return "hand"; }
  return s && s.flag ? "out" : "back";
}
/* 站在自己的旗子圈里 */
export function onGround(f) {
  const s = f.notch, q = s && s.flag; if (!q || q.back) return false; const R = notchOf(f).flagR, dx = (f.x - q.x) / R;
  if (f.belt && q.z != null) { const dz = ((f.z || 0) - q.z) / (R * 0.45); return dx * dx + dz * dz < 1; }
  return Math.abs(dx) < 1 && Math.abs(f.y - q.y) < 190;
}
const safe = (f) => f.notch.ultT > 0 || onGround(f);
function cut(f, k = 1) { /* 刻一道 */
  const D = notchOf(f), s = N(f); if (s.n >= D.max || f.ko) return; s.n = Math.min(D.max, s.n + k); s.at = f.anim; sfx.from(f).notch("cut");
  if (s.n >= D.max) f.fx.text(f.x, f.y - UP, "刻满了", "#ffd98a", true); /* 中间几道不冒字：头顶五个小格、背上的旗都看得到，字多了挡名字 */
}
/* 打中了：连着打中几下刻一道。一次出手只算一次；打凯里的手下不算 */
export function notchLanded(f, dash) {
  if (f.remote || (!dash && !BASIC.test(f.move))) return; const s = N(f); if (s.act === f.act) return; s.act = f.act;
  const D = notchOf(f); if (s.n >= D.max) return; if (++s.hits >= (onGround(f) ? D.ringHits : D.hits)) { s.hits = 0; cut(f); }
}
/* 挨打（receive 里确定这一下打到了才叫；灼烧这种一直掉血的不算） */
export function notchTaken(f, info) {
  const s = f.notch; if (!s || f.remote || !(info.dmg > 0) || safe(f)) return; s.hits = 0;
  if (!(s.n > 0) || s.gate > 0) return; s.gate = notchOf(f).gate; s.n--; s.at = f.anim; f.fx.text(f.x, f.y - UP, "刻痕 -1", "rgba(230,215,205,0.9)");
}
/* 重击键：旗在背上就插，插着就拔；还没好就照常普攻 */
export function notchHeavy(f) {
  const s = N(f); if (f.ko || f.busy() || (f.st === "attack" && ["heavy", "pull", "stand"].includes(f.move))) return;
  if (s.flag && !s.flag.back) { if (f.ground) f.start("pull"); else f.attack(); return; }
  if (s.cd > 0 || !f.ground) { if (s.cd > 0 && !f.bot && !(f._flagTip > f.anim)) { f._flagTip = f.anim + 0.6; f.fx.text(f.x, f.y - UP, `插旗 ${s.cd.toFixed(1)}`, "#d8cdb8"); } f.attack(); return; }
  f.start("heavy");
}
/* 出手：拔旗的话，旗先从地上飞回手里 */
export function notchStart(f, name) { const s = f.notch; if (!s || f.remote) return; if (name === "pull" && s.flag && !s.flag.back) { s.flag.back = { t: 0, x: s.flag.x, y: s.flag.y }; sfx.from(f).notch("pull"); } }
/* 挥出去的那一刻：旗插进地里、扫出去、站出来 */
export function notchSwing(f, M) {
  const s = N(f), D = notchOf(f);
  if (M.plant) {
    s.flag = { x: clamp(f.x + f.face * 40, 24, f.world.width - 24), y: f.y, z: f.belt ? f.z : null, t: 0, T: D.flagT, face: f.face, back: null };
    sfx.from(f).notch("plant"); f.fx.shake = Math.max(f.fx.shake || 0, 5); if (!f._voyage) f.fx.parts.push({ ring: true, x: s.flag.x, y: f.y - 6, life: 0.4, col: f.C.glow, R: D.flagR });
    if (!f.remote) f.gainBarrier(D.shield, D.flagT);
  } else if (M.pull) { home(f); f.fx.shake = Math.max(f.fx.shake || 0, 5); }
  else if (M.stand) {
    s.n = D.max; s.hits = 0; s.ultT = D.ultT; s.at = f.anim; f.fx.shake = Math.max(f.fx.shake || 0, 9);
    f.fx.text(f.x, f.y - UP, "刻满了", "#ffd98a", true); if (!f._voyage) f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.45, col: f.C.glow, R: D.ultR });
  }
}
function home(f) { const s = N(f); if (!s.flag) return; s.flag = null; s.cd = notchOf(f).flagCd; } /* 旗回到背上（手里） */
/* 大招：松手就放 */
export function notchUlt(f) {
  f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.12; f.fx.text(f.x, f.y - UP - 20, f.char.skill.name, f.C.glow, true); f.start("stand");
}
export const standing = (f) => f.move === "stand" && f.st === "attack" && f.t <= ((f.M && f.M.a1) || 0.26); /* 往前那一步打不断 */
export function notchTick(f, dt) {
  const s = f.notch; if (!s) return; const q = s.flag;
  if (q) { q.t += dt; if (q.back) q.back.t += dt; }
  if (f.remote) return;
  s.gate = Math.max(0, s.gate - dt); s.cd = Math.max(0, s.cd - dt);
  if (q && (f.ko || q.t >= q.T || (q.back && q.back.t > 0.24))) { if (!q.back) { q.back = { t: 0, x: q.x, y: q.y }; q.T = 1e9; sfx.from(f).notch("pull"); } else home(f); } /* 到时间了，自己飞回背上 */
  if (s.ultT > 0) { s.ultT = f.ko ? 0 : Math.max(0, s.ultT - dt); if (!(s.ultT > 0)) { s.n = 0; s.hits = 0; s.at = f.anim; if (!f.ko) f.fx.text(f.x, f.y - UP, "话说完了", "rgba(230,215,205,0.9)"); } }
}
export function notchReset(f) { f.notch = f.char.notch ? fresh() : null; }
export const snapNotch = (f) => { const s = f.notch; if (!f.char.notch || !s) return null; const q = s.flag; return [s.n, +s.ultT.toFixed(1), +s.cd.toFixed(1), q ? [Math.round(q.x), Math.round(q.y - f.y), q.z == null ? null : Math.round(q.z), +q.t.toFixed(2), q.face, q.back ? +q.back.t.toFixed(2) : -1] : 0]; };
export function loadNotch(f, v, y) {
  if (!v) { f.notch = null; return; } const s = N(f), [n, u, cd, q] = v; if (n !== s.n) s.at = f.anim; s.n = n; s.ultT = u; s.cd = cd;
  s.flag = q ? { x: q[0], y: y + q[1], z: q[2], t: q[3], T: 1e9, face: q[4], back: q[5] >= 0 ? { t: q[5], x: q[0], y: y + q[1] } : null } : null;
}

/* ---------- 画（竞技场和不死长夜共用；x、y 是脚底） ---------- */
/* 地盘：地上一圈。k 0~1 刚插下去时往外长，left 0~1 还剩多久，foe 对面的（红一点） */
export function drawGround(g, x, y, R, an, { k = 1, left = 1, foe = false, ry = 0.13, on = false } = {}) {
  g.save(); g.translate(x, y + 2); g.scale(1, ry); const r = R * k, c = foe ? "255,96,104" : "255,150,98", G = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  G.addColorStop(0, `rgba(${c},0.05)`); G.addColorStop(0.8, `rgba(${c},${on ? 0.26 : 0.17})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.lineCap = "butt"; g.lineWidth = 5; g.strokeStyle = `rgba(${c},0.3)`; g.beginPath(); g.arc(0, 0, r * 0.93, 0, 7); g.stroke();
  g.strokeStyle = `rgba(${foe ? "255,150,150" : "255,206,160"},0.95)`; g.setLineDash([r * 0.12, r * 0.06]); g.lineDashOffset = -an * 14; g.beginPath(); g.arc(0, 0, r * 0.93, -PI / 2, -PI / 2 + PI * 2 * clamp(left, 0, 1)); g.stroke(); g.restore(); /* 亮的那一段越走越短 */
}
/* 插着的旗；飞回来的时候转着往人手里去。q：{x, y, t, T, face, back}，to：人手的位置 */
export function drawPlanted(g, q, an, n, to, cam = 0, opt = {}) {
  if (!q.back) { const e = clamp(q.t / 0.14, 0, 1); plantedFlag(g, q.x - cam, q.y, { an, n, grow: 1 - (1 - e) * (1 - e), face: 1, ...opt }); return; }
  const k = clamp(q.back.t / 0.2, 0, 1), e = k * k * (3 - 2 * k), x = q.back.x + (to[0] - q.back.x) * e, y = q.back.y - 40 + (to[1] - q.back.y + 40) * e - Math.sin(PI * k) * 26;
  g.save(); g.translate(x - cam, y); g.rotate(e * PI * 2 * (to[0] < q.back.x ? -1 : 1)); drawFlag(g, { p: [-1, -38], q: [-1, -14], ang: PI, len: 34, an: an * 2, run: 1, n }); drawPole(g, [0, 44], [0, -42]); g.restore();
}
/* 站出来的几秒：五道红痕绕着人转，快到时间就淡。front = 人前面那一半 */
export function drawStand(g, x, y, an, left, col, front) {
  const k = Math.min(1, left / 0.8); g.save(); g.lineCap = "round";
  for (let i = 0; i < 5; i++) { const a = an * 1.7 + i * PI * 0.4, d = Math.sin(a); if ((d > 0) !== front) continue; const X = x + Math.cos(a) * 36, Y = y - 46 + d * 12 + Math.sin(an * 3 + i) * 2;
    for (const [c, w] of [["rgba(60,18,14,0.7)", 6], [i % 2 ? "#ffb08a" : col, 3.4]]) { g.globalAlpha = k * (0.6 + 0.4 * d); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X - 2.4, Y - 10); g.lineTo(X + 2.4, Y + 10); g.stroke(); } }
  g.restore();
}
/* 五道刻痕（头顶、左上角都用它）：亮的是刻过的，刚刻的那道闪一下；half：下一道攒了几成 */
export function drawCuts(g, x, y, n, max, { h = 8, gap = 9, at = 9, hot = false, half = 0 } = {}) {
  g.save(); g.lineCap = "round"; const x0 = x - gap * (max - 1) / 2;
  for (let i = 0; i < max; i++) { const X = x0 + i * gap, on = i < n, f = on && i === n - 1 ? Math.max(0, 1 - at / 0.3) : 0; g.strokeStyle = "rgba(0,0,0,0.65)"; g.lineWidth = 5; g.beginPath(); g.moveTo(X + 1.5, y); g.lineTo(X - 1.5, y + h); g.stroke();
    g.strokeStyle = on ? (f > 0 ? "#fff3dc" : hot ? "#ffd98a" : "#ff7a52") : "rgba(255,240,225,0.26)"; g.lineWidth = 2.8 + f * 2; g.beginPath(); g.moveTo(X + 1.5, y); g.lineTo(X - 1.5, y + h); g.stroke();
    if (!on && i === n && half > 0) { g.strokeStyle = "rgba(255,160,120,0.85)"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X + 1.5 - 3 * (1 - half), y + h * (1 - half)); g.lineTo(X - 1.5, y + h); g.stroke(); } }
  g.restore();
}
export function notchUnder(g, f) {
  const s = f.notch; if (!s || f._voyage) return; /* 皮肤「远航」自己画甲板、桅杆和灯 */ const q = s.flag, D = notchOf(f), foe = !(f.isMe || f.isAlly) && !!f.overhead;
  if (q) { if (!q.back) drawGround(g, q.x, q.y, D.flagR, f.anim, { k: clamp(q.t / 0.2, 0, 1), left: 1 - q.t / D.flagT, foe, ry: f.belt ? 0.45 : 0.13, on: onGround(f) }); drawPlanted(g, q, f.anim, s.n, [f.x, f.y - 50]); }
  if (s.ultT > 0 && !f.ko) drawStand(g, f.x, f.y, f.anim, s.ultT, f.C.glow, false);
}
export function notchOver(g, f) { const s = f.notch; if (s && !f._voyage && s.ultT > 0 && !f.ko) drawStand(g, f.x, f.y, f.anim, s.ultT, f.C.glow, true); }
/* 头顶：五道刻痕、旗还插多久 / 还要等多久、站出来还剩几秒 */
export function notchTags(f, tags) {
  const s = f.notch; if (!s) return; if (s.ultT > 0) tags.push([`站出来 ${s.ultT.toFixed(1)}`, "#ffd98a"]);
  if (s.flag && !s.flag.back) tags.push([onGround(f) ? `守着旗 ${Math.max(0, notchOf(f).flagT - s.flag.t).toFixed(1)}` : `旗 ${Math.max(0, notchOf(f).flagT - s.flag.t).toFixed(1)}`, RED]); else if (s.cd > 0) tags.push([`插旗 ${s.cd.toFixed(1)}`, "rgba(225,210,195,0.7)"]);
}
export function notchBar(g, f, x, y) { const s = f.notch; if (s) drawCuts(g, x, y, s.n, notchOf(f).max, { h: 7, gap: 10, at: f.anim - s.at, hot: s.ultT > 0, half: f.remote ? 0 : s.hits / notchOf(f).hits }); }

/* ---------- 人机 ---------- */
/* 该不该按重击：插旗要贴脸、手里有刻痕要护着；拔旗不掉血：血少了把人推开，或者旗快到时间、人已经离开了圈 */
export function botFlag(me, opp, ad, open) {
  const s = me.notch, D = notchOf(me); if (!s || !me.ground) return false;
  if (s.flag) { if (s.flag.back || ad > 122 || Math.abs(opp.y - me.y) > 90) return false; const left = D.flagT - s.flag.t; return left < 0.9 || (me.hp < me.max * 0.35 && opp.threatening(130, me)) || !onGround(me); }
  if (s.cd > 0 || ad > 112) return false; return open || Math.random() < 0.6;
}
/* 站出来：人在身边才放。刻痕少的时候最划算；快倒了、对面要出招也放 */
export function botStand(me, opp, ad, dy, low, open) {
  const s = me.notch, D = notchOf(me); if (!s || s.ultT > 0 || ad > D.ultR - 12 || dy > 100 || !me.zOk(opp, 60)) return false;
  return s.n <= 2 || open || low < 0.4 || opp.threatening(150, me);
}
