/* 梅墨（《第二史记》）：辅助。characters.js 里 scribe: {...}。这里是竞技场（含忍斗、2 对 2）的写法，不死长夜的在 game-heroes.js 的 scribeKit（数值共用 SCRIBE_DEF）。
   被动「第二史记」：普攻打中一次记一页，最多 5 页。
   重击「落笔」：手上有书页，出手的那一刻全用掉：每页让自己和身边的队友多打 5%，5 秒（这一笔自己也算）。没有书页就是普通重击。
   大招「凭记忆重写」：最近 4 秒掉的血，八成写成护盾，留 5 秒，最多是最大生命的四成；2 对 2 里队友也有一份，按队友自己掉的血算。没挨打就放，等于白放。
   弱点：不回血。护盾走的是大家共用的底盾（shield.js），所以真伤直接穿过去；乐尼的破魔会把这层盾清掉（dropRewrite，只清梅墨写的）。
   掉的血由 Fighter.num 记（每次跳伤害数字的时候），被盾挡掉的不算。增伤在 Fighter.hit 里乘。联机对面只看快照（snap 里的 pg）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx } from "./sfx.js?v=1798783040";
import { dropBase } from "./shield.js?v=1798783040";
import { drawTroupe } from "./shadow-meimo-fx.js?v=1798783040"; /* 皮肤「皮影戏」 */

import { tune } from "./tune.js?v=1798783040";
export const SCRIBE_DEF = {
  pageMax: 5,      /* 最多几页 */
  per: 0.05,       /* 落笔：每页多打几成 */
  buffT: 5,        /* 落笔：几秒 */
  buffR: 320,      /* 2 对 2：多近的队友算“身边” */
  back: 4,         /* 重写：往回看几秒 */
  turn: 0.8,       /* 重写：掉的血有几成变成护盾 */
  cap: 0.4,        /* 重写：最多是最大生命的几成 */
  shieldT: 5,      /* 重写：护盾留几秒 */
  dmg: { l1: 0.65, l2: 0.65, l3: 0.75, air: 0.65, heavy: 1.2 } /* 每一笔的倍数（攻击 × 倍数 × 2） */
};
tune("hero.meimo.scribe", SCRIBE_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const scribeOf = (f) => ({ ...SCRIBE_DEF, ...((f.char && f.char.scribe) || {}) });
const BASIC = /^(l[1-3]|air|dash)$/;
const PAPER = "#efe6d2", INK = "#2b3047", PLUM = "#e58aa4";
const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs((a.z || 0) - (b.z || 0)) < 120;

/* 招式表：三笔都贴着写，第三笔最重、不把人挑飞（挑飞了后面接不上） */
export function scribeMv(f, name, R) {
  const D = scribeOf(f).dmg || {};
  if (name === "l3") R = { ...R, t: 0.36, a0: 0.1, a1: 0.19, rx: R.rx * 0.9, kb: 190, up: 0 };
  if (name === "heavy") R = { ...R, t: 0.62, a0: 0.26, a1: 0.38, rx: R.rx * 0.82, kb: 300, up: 180 };
  return D[name] ? { ...R, dmg: D[name] } : R;
}

/* ---------- 记账：最近几秒掉了多少血 ---------- */
export function noteLoss(f, n) { if (n > 0) (f.lossLog ||= []).push([f.anim, n]); }
export function lostIn(f, s) { let v = 0; for (const [t, n] of f.lossLog || []) if (f.anim - t <= s) v += n; return v; }
/* 现在放大招，这个人能写出多厚的盾 */
export const rewriteOf = (t, S = SCRIBE_DEF, k = 1) => Math.min(Math.round(t.max * S.cap), Math.round(lostIn(t, S.back) * S.turn * k));

/* 普攻打中：记一页。一次出手只算一次；打凯里的手下不算 */
export function scribeLanded(f) {
  if (f.remote || !BASIC.test(f.move)) return;
  const S = scribeOf(f); if ((f.pages || 0) >= S.pageMax) return;
  f.pages = (f.pages || 0) + 1; f.pageAt = f.anim;
  if (f.pages === S.pageMax) f.fx.text(f.x, f.y - 118, "写满了", f.C.glow);
}
/* 重击出手：书页全用掉 */
export function scribeHeavy(f) {
  if (f.remote || !(f.pages > 0)) return;
  const S = scribeOf(f), k = S.per * f.pages;
  const team = (f._mates && f._mates.length ? f._mates : [f]).filter((m) => !m.ko && (m === f || near(m, f, S.buffR)));
  for (const t of team) {
    t.penK = t.penT > 0 ? Math.max(t.penK || 0, k) : k; t.penT = S.buffT;
    f.fx.text(t.x, t.y - 118, `落笔 伤害 +${Math.round(k * 100)}%`, f.C.glow, true);
    if (t !== f && !f._shadow) f.fx.parts.push({ ring: true, x: t.x, y: t.y - 45, life: 0.35, col: f.C.glow, R: 60 });
  }
  f.pages = 0;
}
export const penMul = (f) => (f.penT > 0 ? 1 + (f.penK || 0) : 1);

/* 大招：自己和还站着的队友，各按自己掉的血写一层盾 */
export function scribeUlt(f) {
  const S = scribeOf(f);
  f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.1; f.fx.shake = Math.max(f.fx.shake || 0, 5);
  f.fx.text(f.x, f.y - 130, f.char.skill.name, f.C.glow, true);
  const team = [f, ...(f._mates || []).filter((m) => m !== f && !m.ko)]; let any = 0;
  for (const t of team) any += rewrite(t, S, 1);
  if (!any) f.fx.text(f.x, f.y - 108, "没掉过血，写不出盾", "rgba(230,225,240,0.85)");
}
/* 尘洛复刻：按尘洛自己掉的血算，威力 p */
export function copyRewrite(f, p) { if (!rewrite(f, SCRIBE_DEF, p)) f.fx.text(f.x, f.y - 108, "没掉过血，写不出盾", "rgba(230,225,240,0.85)"); }
function rewrite(t, S, p) {
  const v = rewriteOf(t, S, p); t.lossLog = []; if (v < 1) return 0; /* 写过的就翻篇了 */
  t.gainBarrier(v / t.max, S.shieldT * p); t.rewriteT = t.rewriteT0 = S.shieldT * p;
  if (!troupeOf(t)) t.fx.parts.push({ ring: true, x: t.x, y: t.y - 45, life: 0.4, col: PLUM, R: 80 }); /* 「皮影戏」是幕布卷过来 */ sfx.from(t).heal();
  return v;
}
/* 被破魔：梅墨写的这层盾没了（别的盾照旧，塞连斯叠的那几层也还在） */
export function dropRewrite(f) {
  if (!(f.rewriteT > 0)) return; f.rewriteT = 0; if (!(f.barrier > 0)) return;
  dropBase(f); f.fx.text(f.x, f.y - 108, "书页散了", "#c9a6ff", true); f.fx.burst(f.x, f.y - 45, PAPER, 16, 220); sfx.shieldBreak();
}

/* 每帧（所有人都叫：队友、尘洛身上也会有） */
export function scribeTick(f, dt) {
  if (f.penT > 0) f.penT = Math.max(0, f.penT - dt);
  if (f.rewriteT > 0) { f.rewriteT = Math.max(0, f.rewriteT - dt); if (!(f.barrier > 0)) f.rewriteT = 0; }
  if (f.lossLog && f.lossLog.length && f.anim - f.lossLog[0][0] > 8) f.lossLog.shift();
}
export function scribeReset(f) { f.pages = 0; f.pageAt = -9; f.penT = 0; f.penK = 0; f.rewriteT = 0; f.rewriteT0 = 5; f.lossLog = []; }
export const snapScribe = (f) => (f.char.scribe || f.penT > 0 || f.rewriteT > 0 ? [f.pages || 0, +(f.penT || 0).toFixed(1), +(f.penK || 0).toFixed(2), +(f.rewriteT || 0).toFixed(1)] : null);
export function loadScribe(f, s) { const n = f.pages || 0; [f.pages, f.penT, f.penK, f.rewriteT] = s || [0, 0, 0, 0]; if (f.pages > n) f.pageAt = f.anim; }

/* 头顶的小字 */
export function scribeTags(f, tags) {
  if (f.char.scribe && f.pages > 0) tags.push([`书页×${f.pages}`, PAPER]);
  if (f.penT > 0) tags.push([`落笔 +${Math.round((f.penK || 0) * 100)}% ${f.penT.toFixed(1)}`, PLUM]);
  if (f.rewriteT > 0) tags.push([`重写 ${f.rewriteT.toFixed(1)}`, "#c8d2ff"]);
}

/* ---------- 画：身边飘着的书页、落笔以后身上的墨、重写的一圈字（竞技场和不死长夜共用；x、y 是脚底） ---------- */
const CP = [..."凭记忆重写史"];
/* 一张纸：几行字，写满的那张角上有朵小梅花 */
export function drawPage(g, x, y, a, s, sx = 1, seal = false) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s * sx, s);
  g.fillStyle = "#8a7f6a"; g.fillRect(-6.6, -8.6, 14.2, 18.2); g.fillStyle = PAPER; g.fillRect(-7, -9, 14, 18);
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 3; i++) { const X = 4 - i * 4; g.moveTo(X, -6); g.lineTo(X, 1 + ((i * 5) % 6)); } g.stroke();
  if (seal) { g.fillStyle = "#c8476a"; for (let i = 0; i < 5; i++) { const q = i * Math.PI * 2 / 5; g.beginPath(); g.arc(-3.4 + Math.cos(q) * 1.9, 5.4 + Math.sin(q) * 1.9, 1.4, 0, 7); g.fill(); } }
  g.restore();
}
/* s：{x, y, face, anim, pages, max, pageAt, penT, penK, rewriteT, rewriteT0, own}；front = 人前面的那一半 */
export function drawScribe(g, s, front) {
  if (s.troupe) { drawTroupe(g, s, front); return; } /* 穿着「皮影戏」：书页、落笔、重写都是皮影 */
  const { x, y, anim } = s, n = s.pages || 0; g.save();
  for (let i = 0; i < n; i++) { /* 书页绕着人慢慢转，前半圈画在人前面 */
    const a = anim * 0.9 + (i / Math.max(n, 1)) * Math.PI * 2, d = Math.sin(a); if ((d > 0) !== front) continue;
    const fresh = i === n - 1 ? Math.max(0, 1 - (anim - (s.pageAt ?? -9)) / 0.25) : 0;
    g.globalAlpha = front ? 1 : 0.75; drawPage(g, x + Math.cos(a) * 38, y - 50 + d * 13 + Math.sin(anim * 2.3 + i) * 3, Math.cos(a) * 0.25, 0.72 + 0.13 * d + fresh * 0.6, 0.55 + 0.45 * Math.abs(d), n >= (s.max || 5));
  }
  if (s.penT > 0) { /* 落笔：墨从脚边一缕一缕往上走，越多页越密 */
    const k = Math.min(1, s.penT * 2), m = 3 + Math.round((s.penK || 0) * 20); g.lineCap = "round";
    for (let i = 0; i < m; i++) { if ((i % 2 === 0) !== front) continue; const u = (anim * 0.8 + i * 0.37) % 1, X = x + Math.sin(i * 2.4) * 22 + Math.sin(anim * 3 + i) * 3, Y = y - 4 - u * 78;
      for (const [c, w] of [[PLUM, 4.6], [INK, 2.6]]) { g.globalAlpha = k * Math.sin(Math.PI * u) * 0.85; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.sin(anim * 4 + i * 2) * 5, Y - 7, X, Y - 14); g.stroke(); } }
  }
  if (s.rewriteT > 0) { /* 重写：六个字围着转，快到时间就淡 */
    const k = Math.min(1, s.rewriteT / 0.8), born = Math.min(1, ((s.rewriteT0 || 5) - s.rewriteT) / 0.25); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    for (let i = 0; i < 6; i++) { const a = -anim * 1.3 + i * Math.PI / 3, d = Math.sin(a); if ((d > 0) !== front) continue; const X = x + Math.cos(a) * 44 * born, Y = y - 46 + d * 16;
      g.globalAlpha = k * (0.65 + 0.35 * d); g.font = `bold ${Math.round(15 + 3 * d)}px "Noto Serif SC","Songti SC",serif`; g.strokeStyle = "#dfe6ff"; g.lineWidth = 3.4; g.strokeText(CP[i], X, Y); g.fillStyle = INK; g.fillText(CP[i], X, Y); }
    if (front) { g.globalAlpha = 0.5 * k; g.strokeStyle = "#c8d2ff"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 46, 33 * born, 55, 0, 0, 7); g.stroke(); }
  }
  g.restore();
}
/* 这个人身上的落笔、重写是不是穿「皮影戏」的梅墨给的：自己，或者 2 对 2 的队友。返回那个梅墨的配色 */
export const troupeOf = (f) => { if (f.char.scribe) return f._shadow ? f.C : null; const m = (f._side || []).find((q) => q !== f && q.char.scribe); return m && m._shadow ? m.C : null; };
export function scribeDraw(g, f, front) {
  if (f.ko || (!(f.char.scribe && f.pages > 0) && !(f.penT > 0) && !(f.rewriteT > 0))) return;
  const C = troupeOf(f); drawScribe(g, { troupe: !!C, C, own: !!f.char.scribe, face: f.face, per: scribeOf(f).per, buffT: scribeOf(f).buffT, rush: f.shadowfx && f.char.scribe ? f.shadowfx.rush : null, x: f.x, y: f.y, anim: f.anim, pages: f.char.scribe ? f.pages : 0, max: scribeOf(f).pageMax, pageAt: f.pageAt, penT: f.penT, penK: f.penK, rewriteT: f.rewriteT, rewriteT0: f.rewriteT0 }, front);
}

/* ---------- 人机 ---------- */
/* 该不该落笔：写满了，或者有三页以上又正好有破绽；增伤还在就先攒着 */
export function botPen(me, opp, fits) {
  const S = scribeOf(me), n = me.pages || 0;
  if (!(n > 0) || me.penT > 1.2) return false;
  return n >= S.pageMax || (n >= 3 && fits) || opp.hp <= me.atkV * 2.8 * (1 + S.per * n);
}
/* 重写：写出来的盾够厚才放（看自己和队友一共写多少）；快倒了，有一点也写 */
export function botRewrite(me, low) {
  const S = scribeOf(me), team = [me, ...(me._mates || []).filter((m) => m !== me && !m.ko)];
  const sum = team.reduce((v, m) => v + rewriteOf(m, S) / m.max, 0), weak = Math.min(low, ...team.map((m) => m.hp / m.max));
  return sum >= S.cap * 0.75 || (weak < 0.55 && sum >= S.cap * 0.45) || (weak < 0.25 && sum >= 0.06);
}
/* 尘洛复刻来的重写什么时候放 */
export const botCopyRewrite = (me) => rewriteOf(me, SCRIBE_DEF, 0.7) >= me.max * 0.15 || (me.hp < me.max * 0.3 && rewriteOf(me, SCRIBE_DEF, 0.7) >= me.max * 0.05);
