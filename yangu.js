/* 岩谷（止戈）：剑士。characters.js 里 wrath: {...}。这里是竞技场（含忍斗、2 对 2）的写法，不死长夜的在 game-heroes.js 的 wrathKit（数值共用 WRATH_DEF）。
   被动「忍」：怒气条满 100。挨一下 +14；1.5 秒没出手再挨打 +28；自己打中 +5。满了，接下来打中的 3 刀普攻变成真伤，打完清空。
   重击「戏刃」：抬手 0.4 秒，一刀真伤；打中人就给自己一层护盾（不叠，隔几秒才有一次）。
   大招「止戈」：回血，往前一刀真伤把人砍退（底子加上放之前的怒气），然后怒气回满 5 秒：这 5 秒普攻全是真伤，不数刀，到时间清空。被控制着也放得出来，放了就解控；这一刀砍出去之前不会被打断。这一刀和这 5 秒的真伤能砍穿塞连斯的锁血（info.noLock）。
   闪过去碰到人自动砍一刀，不用按攻击，也算普攻（wrathDash）。
   这些真伤打重装（塞连斯、岩心、高尔德）翻倍（tank），挨他们打怒气也攒得更快（tankTake）。
   真伤 = info.trueDmg：不吃护盾、抗性、减伤（fighter.js 的 receive、gaoerde.js 的 guardReceive 里跳过）；岩心恒定、高尔德的盾墙、闪避、格挡照样拦得住。
   怒气只在自己这台设备上算，联机对面看快照（snap 里的 wr）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { duelOf } from "./duel-tank.js?v=1798695105";
import { sfx } from "./sfx.js?v=1798695105";
import { CLASS_OF } from "./characters.js?v=1798695105";

import { tune } from "./tune.js?v=1798695105";
export const WRATH_DEF = {
  take: 14,        /* 挨一下加多少怒气 */
  quiet: 1.5,      /* 几秒没出手算「忍着」 */
  quietTake: 28,   /* 忍着的时候挨一下加多少 */
  tankTake: 28,    /* 挨重装一下加多少：他们出手慢、一下很重，照 +14 算，怒气攒满人也倒了 */
  deal: 5,         /* 自己打中一下加多少 */
  gate: 0.1,       /* 同一下攻击的几段（未结一刀三段）只算挨一下 */
  cuts: 3,         /* 满了以后几刀真伤 */
  heavy: 36,       /* 戏刃的真伤 */
  shield: 0.3,     /* 戏刃打中：护盾 = 自己最大生命的几成；不叠，刷新 */
  shieldT: 5,      /* 护盾留几秒 */
  shieldCd: 5,     /* 隔几秒才能再拿一次，不然一直劈就一直有盾 */
  ult: 40,         /* 止戈的底子 */
  ultMore: 40,     /* 怒气满的时候再加多少 */
  tank: 2,         /* 真伤打重装（塞连斯、岩心、高尔德）再乘多少；戏刃、止戈、真伤的普攻都算 */
  heal: 0.3,       /* 止戈回最大生命的几成 */
  burst: 5,        /* 止戈砍完，怒气满着几秒（普攻全是真伤） */
  burstEn: 0,      /* 这几秒里打中人攒大招的倍数：0 = 不攒，不然大招接着大招 */
  reach: 150,      /* 止戈砍多远 */
  copy: 60         /* 尘洛复刻：没有怒气，按这个数算（再 ×0.7）；回血、真伤的几秒也 ×0.7 */
};
tune("hero.yangu.wrath", WRATH_DEF); /* 站长能在网页上改；角色表里也有的两边一起改 */
export const wrathOf = (f) => ({ ...WRATH_DEF, ...((f.char && f.char.wrath) || {}), ...((f.hpMul && duelOf(f.char).wrath) || {}) }); /* hpMul 只有对决里的人有：对决另外一套数（duel-tank.js） */
export const judgeDmg = (f) => { const W = wrathOf(f); return Math.round(W.ult + W.ultMore * Math.min(100, f.wrath || 0) / 100); };
const BASIC = /^(l[1-3]|air|dash)$/;
/* 现在普攻是不是真伤：忍满了的那几刀，或者止戈之后的 5 秒 */
export const isHot = (f) => f.cuts > 0 || f.wrathT > 0;
/* 止戈：被控制着（挨打、晕、笑停、被顶着跑）也能放 */
export const wrathFree = (f) => !!f.char.wrath && (f.st === "hurt" || f.st === "stun");

/* 招式表：普攻三刀差不多重；重击抬手 0.4 秒；大招抬手 0.22 秒。fix = 固定伤害 */
export function wrathMv(f, name, R) {
  const W = wrathOf(f), D = W.dmg || {};
  if (name === "judge") return { t: 0.66, a0: 0.22, a1: 0.36, rx: W.reach, ry: 100, dmg: 0, fix: judgeDmg(f), kb: 420, up: 240, step: 50, cc: true, big: true, judge: true };
  if (name === "heavy") return { ...R, t: 0.76, a0: 0.4, a1: 0.5, rx: 108, step: 30, fix: W.heavy, kb: 360, up: 220 };
  if (name === "l3") R = { ...R, t: 0.29, a0: 0.085, a1: 0.165, kb: 170, up: 0 }; /* 第三刀不把人挑飞：三刀都贴着砍 */
  return D[name] ? { ...R, dmg: D[name] } : R;
}

function gain(f, v) {
  if (isHot(f) || f.ko) return; /* 已经满了：先把真伤用完 */
  f.wrath = Math.min(100, (f.wrath || 0) + v);
  if (f.wrath < 100) return;
  f.cuts = wrathOf(f).cuts;
  f.fx.text(f.x, f.y - 130, "忍无可忍", f.C.glow, true);
  f.fx.parts.push({ ring: true, x: f.x, y: f.y - 45, life: 0.35, col: f.C.glow, R: 80 });
}
/* 挨打（receive 里确定这一下打到了才叫；灼烧这种一直掉血的不算） */
export function wrathTaken(f, info) {
  if (!f.char.wrath || f.remote || !(info.dmg > 0) || f.anim - (f.wrathAt ?? -9) < wrathOf(f).gate) return;
  f.wrathAt = f.anim;
  const W = wrathOf(f), quiet = (f.quietT || 0) >= W.quiet;
  gain(f, Math.max(quiet ? W.quietTake : W.take, info.byTank ? W.tankTake : 0));
  if (quiet && !isHot(f)) f.fx.text(f.x, f.y - 112, "忍", "#e8c9b0");
}
/* 岩谷的真伤（info.tank）打在重装身上更疼；尘洛复刻的止戈没有 */
export const isTank = (char) => CLASS_OF[char.id] === "重装";
export const tankMul = (char, info) => (info.tank && isTank(char) ? info.tank : 1);
/* 出手的那一刻：这一刀是不是真伤 */
export function wrathInfo(f, info, M) {
  if (M.judge) return { ...info, trueDmg: true, noLock: true, tank: wrathOf(f).tank };
  if (f.move === "heavy") return { ...info, trueDmg: true, tank: wrathOf(f).tank };
  return BASIC.test(f.move) ? hotInfo(f, info) : info;
}
const hotInfo = (f, info) => (isHot(f) ? { ...info, trueDmg: true, noLock: f.wrathT > 0, tank: wrathOf(f).tank } : info);
/* 闪过去碰到人：自动砍一刀，跟闪攻一样疼，也算一刀普攻（真伤、攒怒气都照算） */
export const wrathDash = (f, info) => hotInfo(f, { ...info, dmg: Math.round(f.atkV * f.mv("dash").dmg * 2) });
/* 打中了：攒怒气，或者用掉一刀真伤。一次出手只算一次；打凯里的手下不算 */
export function wrathLanded(f, M, dash) {
  if (f.remote || M.judge) return;
  const W = wrathOf(f), basic = dash || BASIC.test(f.move);
  if (f.move === "heavy" && !dash && !(f.shieldCd > 0)) { f.shieldCd = W.shieldCd; f.gainBarrier(W.shield, W.shieldT); } /* 戏刃打中：一层护盾 */
  if (f.wrathT > 0 && basic) { f.fx.burst(f.x + f.face * 60, f.y - 50, f.C.glow, 8, 220); return; }
  if (f.cuts > 0 && basic) {
    f.cuts--; f.wrath = Math.round(100 * f.cuts / W.cuts);
    f.fx.burst(f.x + f.face * 60, f.y - 50, f.C.glow, 8, 220);
  } else gain(f, W.deal);
}
/* 大招：松手就放。先解控、回血，再砍；这一刀按放之前的怒气算，刀挥出去那一刻怒气回满 */
export function wrathUlt(f) {
  f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.12; f.fx.shake = Math.max(f.fx.shake || 0, 6);
  f.fx.text(f.x, f.y - 130, f.char.skill.name, f.C.glow, true);
  if (wrathFree(f)) { f.st = f.ground ? "idle" : "jump"; f.vx = 0; f.vy = Math.min(f.vy || 0, 0); f.fx.text(f.x, f.y - 152, "解控", "#e8f6ff"); }
  f.stunT = 0; f.laughT = 0; f.carryT = 0; f.tidePushZ = 0; f.windSlow = 0;
  const v = Math.min(f.max - f.hp, Math.round(f.max * wrathOf(f).heal));
  if (v > 0) { f.hp += v; f.fx.text(f.x, f.y - 108, `+${v}`, "#7dff8a", true); f.fx.burst(f.x, f.y - 45, "#7dff8a", 16, 200); }
  f.start("judge");
}
export function judgeSwing(f) { const W = wrathOf(f); f.wrath = 100; f.cuts = 0; f.wrathT = W.burst; f.fx.text(f.x, f.y - 118, "怒气回满", "#ffd98a", true); f.fx.shake = Math.max(f.fx.shake || 0, 9); }

/* 出手：不算「忍着」了；记下这一刀是不是真伤（刀光变红） */
export function wrathStart(f) { f.quietT = 0; f.hot = isHot(f); }
export const hotCut = (f) => f.move === "heavy" || f.move === "judge" || (f.remote ? isHot(f) : !!f.hot);
export function wrathTick(f, dt) {
  f.quietT = f.ko ? 0 : (f.quietT || 0) + dt; f.shieldCd = Math.max(0, (f.shieldCd || 0) - dt);
  if (!(f.wrathT > 0)) return;
  f.wrathT = f.ko ? 0 : Math.max(0, f.wrathT - dt); f.wrath = Math.round(100 * f.wrathT / wrathOf(f).burst); /* 怒气条跟着时间往下走，到 0 清空 */
}
export function wrathReset(f) { f.wrath = 0; f.cuts = 0; f.wrathT = 0; f.shieldCd = 0; f.quietT = 0; f.wrathAt = -9; }
export const snapWrath = (f) => (f.char.wrath ? [Math.round(f.wrath || 0), f.cuts || 0, +(f.wrathT || 0).toFixed(1)] : null);
export function loadWrath(f, s) { [f.wrath = 0, f.cuts = 0, f.wrathT = 0] = s || []; }

/* 头顶：怒气条（满了变亮，用一刀少一截；止戈之后跟着时间少）、还剩几刀 / 几秒真伤 */
export function wrathTags(f, tags) { if (f.wrathT > 0) tags.push([`真伤 ${f.wrathT.toFixed(1)}`, "#ffd98a"]); else if (f.cuts > 0) tags.push([`真伤×${f.cuts}`, "#ffd98a"]); }
export function wrathBar(g, f, bx, y, bw) {
  const hot = isHot(f), on = hot && Math.sin(f.anim * 12) > 0;
  g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(bx - 1, y, bw + 2, 5);
  g.fillStyle = hot ? (on ? "#fff3cf" : "#ffc46a") : "#d8604a"; g.fillRect(bx, y + 1, bw * Math.min(100, f.wrath || 0) / 100, 3);
}
/* 忍着（1.5 秒没出手）或者满了：身上有一层气 */
export function wrathAura(g, f) {
  if (!f.char.wrath || f.ko) return;
  const hot = isHot(f), quiet = !f.remote && (f.quietT || 0) >= wrathOf(f).quiet; if (!hot && !quiet) return;
  g.save(); g.strokeStyle = f.C.glow; g.lineWidth = hot ? 2.4 : 1.4; g.lineCap = "round";
  for (let i = 0; i < (hot ? 7 : 4); i++) {
    const k = (f.anim * (hot ? 1.5 : 0.8) + i * 0.37) % 1, x = f.x + Math.sin(i * 2.4) * (hot ? 20 : 15), y = f.y - 8 - k * (hot ? 74 : 46);
    g.globalAlpha = (hot ? 0.75 : 0.4) * Math.sin(Math.PI * k); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(i + f.anim * 6) * 2, y - (hot ? 13 : 8)); g.stroke();
  }
  g.restore();
}

/* ---------- 人机 ---------- */
const soft = (o) => (o.char.resist || 0) + (o.drT > 0 ? 0.2 : 0) + (o.stoneDr ? o.stoneDr() : 0) + (o.patches || 0) * 0.04 + (o.hard || 0) * 0.04; /* 对面现在减多少伤 */
/* 该不该用戏刃：护盾好了、身上没盾，或者对面有盾、减伤多 */
export const botPlay = (me, opp) => (isHot(me) ? 0 : Math.max(!(me.shieldCd > 0) && !(me.barrier > 20) ? 0.6 : 0, opp.barrier > 12 || (opp.char.guard && opp.st === "block") ? 0.75 : soft(opp) >= 0.15 ? 0.5 : 0.1));
/* 止戈：能收人头就放；血掉得够回满一口、人又砍得到就放；快死了不管砍不砍得到都放 */
export function botJudge(me, opp, ad, dy, open) {
  const W = wrathOf(me), low = me.hp / me.max;
  if (low < 0.3 && ad < 340) return true;
  if (ad > W.reach - 14 || dy > 80 || !me.zOk(opp, 42)) return false;
  if (opp.hp <= judgeDmg(me) * (isTank(opp.char) ? wrathOf(me).tank : 1)) return true;
  if (low > 1 - W.heal * 0.8) return false;
  return low < 0.5 || open || Math.random() < 0.35;
}
/* 被控制着要不要用止戈挣出来：晕了就放；挨打的时候血少才放，不浪费在一下轻的上 */
export const botBreak = (me) => wrathFree(me) && me.en >= 100 && !(me.sealT > 0) && (me.st === "stun" || me.hp < me.max * 0.5);
