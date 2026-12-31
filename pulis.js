/* 普利斯（太子）：辅助。characters.js 里 mend: {...}。这里是竞技场的写法，不死长夜的在 game-heroes.js 的 mendKit（数值共用 MEND_DEF）。
   被动「替人说话」：普攻打中攒补丁（每 2 下一块，最多 5 块），每块减伤 4%；2 对 2 里身边的队友挨打，两成转到普利斯身上，他只吃一半。
   重击「缝补」：有补丁时，用掉全部补丁回血（2 对 2 回给身边血最少的人，可以是自己）；没有补丁就是普通重击。
   大招「百衲衣」：单挑穿在自己身上，2 对 2 甩给血最少的队友：5 秒护盾，撑满 5 秒剩下的盾一半变成血。
   弱点「留在里面」：衣服给了别人，5 秒内自己受到的伤害 +25%。
   挨打的那台设备算减伤（receive 在受击方跑），联机对面只看快照（snap 里的 pa / rb / ex）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx } from "./sfx.js?v=1798736618";
import { lambMend } from "./winter-lamb-fx.js?v=1798736618"; /* 「暖绒」：缝补的画面 */

import { tune } from "./tune.js?v=1798736618";
export const MEND_DEF = {
  patchHit: 2,     /* 普攻打中几下缝一块补丁 */
  patchMax: 5,     /* 最多几块 */
  patchDr: 0.04,   /* 每块减伤 4% */
  healPer: 0.045,  /* 缝补：每块补丁回最大生命的 4.5%（5 块 = 22.5%） */
  mendCd: 5,       /* 缝补之后几秒才能再缝 */
  mendR: 320,      /* 2 对 2：缝补回给多远以内的队友 */
  robe: 0.3,       /* 百衲衣：护盾 = 穿的人最大生命的 30% */
  robeT: 5,        /* 持续 5 秒 */
  robeHeal: 0.5,   /* 撑满 5 秒：剩下的盾按这个比例变成血 */
  exposed: 0.25,   /* 衣服给了别人：自己受到的伤害 +25% */
  share: 0.2,      /* 2 对 2：身边队友挨的打，两成转给普利斯 */
  shareCut: 0.5,   /* 转过来的那部分普利斯只吃一半 */
  shareR: 240      /* 多近算“身边” */
};
tune("hero.pulis.mend", MEND_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const mendOf = (f) => ({ ...MEND_DEF, ...((f.char && f.char.mend) || {}) });
const ratio = (f) => Math.max(0, f.hp) / f.max;
const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs((a.z || 0) - (b.z || 0)) < 120;

/* 普攻打中：攒补丁（Fighter.hit 打中之后调） */
export function mendDealt(f, info, result) {
  if (!f.char.mend || f.remote || !(info.dmg > 0) || info.spell || result !== "hit") return;
  const M = mendOf(f);
  if ((f.patches || 0) >= M.patchMax) return;
  f.patchHits = (f.patchHits || 0) + 1;
  if (f.patchHits >= M.patchHit) {
    f.patchHits = 0; f.patches = (f.patches || 0) + 1;
    f.fx.text(f.x, f.y - 118, `补丁 ×${f.patches}`, "#e8d9b0");
  }
}

/* 挨打时的倍率：补丁减伤、衣服给出去以后的弱点 */
export function mendTakeMul(f) {
  let k = 1;
  if (f.char.mend) k *= 1 - (f.patches || 0) * mendOf(f).patchDr;
  if (f.exposedT > 0) k *= 1 + mendOf(f).exposed;
  return k;
}

/* 2 对 2：我挨打，身边有队友普利斯就转两成给他（他只吃一半，不打断他） */
export function mendShare(f, info) {
  if (!f._mates || !(info.dmg > 1) || info.trueDmg || f.char.mend) return info;
  const p = f._mates.find((m) => m !== f && m.char.mend && !m.ko && near(m, f, mendOf(m).shareR));
  if (!p) return info;
  const M = mendOf(p), moved = Math.round(info.dmg * M.share);
  if (moved < 1) return info;
  p.takeShared(Math.max(1, Math.round(moved * M.shareCut * mendTakeMul(p))));
  return { ...info, dmg: Math.max(1, info.dmg - moved) };
}

/* 重击键按下：有补丁就缝补，返回 true；没有补丁返回 false（照常重击） */
export function mendHeavy(f) {
  const M = mendOf(f);
  if (!(f.patches > 0) || f.mendCd > 0 || f.busy() || f.ko) return false;
  const pool = (f._mates && f._mates.length ? f._mates : [f]).filter((m) => !m.ko && (m === f || near(m, f, M.mendR)));
  const t = pool.sort((a, b) => ratio(a) - ratio(b))[0] || f;
  const v = Math.round(t.max * M.healPer * f.patches);
  t.hp = Math.min(t.max, t.hp + v);
  f.fx.text(t.x, t.y - 112, `缝补 +${v}`, "#9ff0b0", true);
  f.fx.burst(t.x, t.y - 45, "#e8d9b0", 14, 180);
  if (t !== f) f.fx.parts.push({ ring: true, x: t.x, y: t.y - 45, life: 0.35, col: "#e8d9b0", R: 60 });
  lambMend(f, f.patches, t); f.patches = 0; f.patchHits = 0; f.mendCd = M.mendCd;
  sfx.from(f).heal();
  return true;
}

/* 大招：百衲衣。单挑给自己；2 对 2 给血最少的队友（不算自己），队友都倒了才给自己 */
export function mendUlt(f) {
  const M = mendOf(f);
  f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.12; f.fx.shake = Math.max(f.fx.shake, 5);
  f.fx.text(f.x, f.y - 130, f.char.skill.name, f.C.glow, true);
  const others = (f._mates || []).filter((m) => m !== f && !m.ko).sort((a, b) => ratio(a) - ratio(b));
  const t = others[0] || f;
  robeOn(t, M.robe, M.robeT, M.robeHeal);
  if (t !== f) { f.exposedT = M.robeT; f.fx.text(f.x, f.y - 112, "留在里面", "#ffb3b3"); }
}
/* 尘洛复刻：穿在自己身上，威力 p */
export function copyRobe(f, p) { const M = MEND_DEF; robeOn(f, M.robe * p, M.robeT * p, M.robeHeal); }
function robeOn(t, frac, dur, heal) {
  t.gainBarrier(frac, dur);
  t.robeT = dur; t.robeV = Math.round(t.max * frac); t.robeHeal = heal;
  t.fx.parts.push({ ring: true, x: t.x, y: t.y - 45, life: 0.4, col: "#e8d9b0", R: 80 });
}

/* 每帧：冷却、弱点、百衲衣到时间把剩下的盾变成血 */
export function mendTick(f, dt) {
  if (f.mendCd > 0) f.mendCd = Math.max(0, f.mendCd - dt);
  if (f.exposedT > 0) f.exposedT = Math.max(0, f.exposedT - dt);
  if (f.robeT > 0) {
    f.robeT -= dt;
    if (f.robeT <= 0) {
      f.robeT = 0;
      const left = Math.min(f.barrier || 0, f.robeV || 0), v = Math.round(left * (f.robeHeal || 0));
      if (v > 0 && !f.ko && !f.remote) { f.hp = Math.min(f.max, f.hp + v); f.fx.text(f.x, f.y - 112, `百衲衣 +${v}`, "#9ff0b0", true); }
    }
  }
}

export function mendReset(f) { f.patches = 0; f.patchHits = 0; f.mendCd = 0; f.exposedT = 0; f.robeT = 0; f.robeV = 0; }
export const snapMend = (f) => (f.char.mend || f.robeT > 0 || f.exposedT > 0) ? [f.patches || 0, +(f.robeT || 0).toFixed(1), +(f.exposedT || 0).toFixed(1)] : null;
export function loadMend(f, s) { if (!s) { f.robeT = 0; f.exposedT = 0; return; } [f.patches, f.robeT, f.exposedT] = s; }

/* 头顶的小字 */
export function mendTags(f, tags) {
  if (f.char.mend && f.patches > 0) tags.push([`补丁×${f.patches}`, "#e8d9b0"]);
  if (f.char.mend && f.mendCd > 0) tags.push([`缝补 ${f.mendCd.toFixed(1)}`, "rgba(232,217,176,0.7)"]);
  if (f.robeT > 0) tags.push([`百衲衣 ${f.robeT.toFixed(1)}`, "#e8d9b0"]);
  if (f.exposedT > 0) tags.push([`留在里面 ${f.exposedT.toFixed(1)}`, "#ffb3b3"]);
}

/* 人机：什么时候缝补 */
export function botMend(me) {
  if (!(me.patches > 0) || me.mendCd > 0 || me.busy()) return false;
  const M = mendOf(me), pool = (me._mates && me._mates.length ? me._mates : [me]).filter((m) => !m.ko && (m === me || near(m, me, M.mendR)));
  const low = Math.min(...pool.map(ratio));
  return low < 0.45 || (low < 0.7 && me.patches >= 3) || (low < 0.9 && me.patches >= M.patchMax);
}
/* 人机：什么时候放百衲衣 */
export function botRobe(me, opp, ad, low) {
  const others = (me._mates || []).filter((m) => m !== me && !m.ko);
  if (others.length) return Math.min(...others.map(ratio)) < 0.55 || (others.some((m) => near(m, opp, 200)) && opp.threatening(220, others[0]));
  return low < 0.6 || (ad < 220 && (opp.en >= 100 || opp.st === "skill" || opp.threatening(200, me)));
}
