/* 岩谷（止戈）：剑士。characters.js 里 wrath: {...}。这里是竞技场（含忍斗、2 对 2）的写法，不死长夜的在 game-heroes.js 的 wrathKit（数值共用 WRATH_DEF）。
   被动「忍」：怒气条满 100。挨一下 +14；1.5 秒没出手再挨打 +28；自己打中 +5。满了，接下来打中的 3 刀普攻变成真伤，打完清空。
   重击「戏刃」：抬手 0.4 秒，一刀真伤。
   大招「止戈」：向前一刀真伤，底子加上怒气，怒气清空；能砍穿塞连斯的锁血（info.noLock）。
   这三样真伤打重装（塞连斯、岩心、高尔德）再疼五成（tank）。
   真伤 = info.trueDmg：不吃护盾、抗性、减伤（fighter.js 的 receive、gaoerde.js 的 guardReceive 里跳过）；岩心恒定、高尔德的盾墙、闪避、格挡照样拦得住。
   怒气只在自己这台设备上算，联机对面看快照（snap 里的 wr）。
   说明一律用块注释，不在一行中间写双斜杠注释。 */
import { sfx } from "./sfx.js?v=1798485945";
import { CLASS_OF } from "./characters.js?v=1798485945";

export const WRATH_DEF = {
  take: 14,        /* 挨一下加多少怒气 */
  quiet: 1.5,      /* 几秒没出手算「忍着」 */
  quietTake: 28,   /* 忍着的时候挨一下加多少 */
  deal: 5,         /* 自己打中一下加多少 */
  gate: 0.1,       /* 同一下攻击的几段（未结一刀三段）只算挨一下 */
  cuts: 3,         /* 满了以后几刀真伤 */
  heavy: 36,       /* 戏刃的真伤 */
  ult: 40,         /* 止戈的底子 */
  ultMore: 40,     /* 怒气满的时候再加多少 */
  tank: 1.5,       /* 真伤打重装（塞连斯、岩心、高尔德）再乘多少；戏刃、止戈、忍满的三刀都算 */
  reach: 150,      /* 止戈砍多远 */
  copy: 60         /* 尘洛复刻：没有怒气，按这个数算（再 ×0.7） */
};
export const wrathOf = (f) => ({ ...WRATH_DEF, ...((f.char && f.char.wrath) || {}) });
export const judgeDmg = (f) => { const W = wrathOf(f); return Math.round(W.ult + W.ultMore * Math.min(100, f.wrath || 0) / 100); };
const BASIC = /^(l[1-3]|air|dash)$/;

/* 招式表：普攻三刀差不多重；重击抬手 0.4 秒；大招抬手 0.22 秒。fix = 固定伤害 */
export function wrathMv(f, name, R) {
  const W = wrathOf(f), D = W.dmg || {};
  if (name === "judge") return { t: 0.66, a0: 0.22, a1: 0.36, rx: W.reach, ry: 100, dmg: 0, fix: judgeDmg(f), kb: 420, up: 240, step: 50, cc: true, big: true, judge: true };
  if (name === "heavy") return { ...R, t: 0.76, a0: 0.4, a1: 0.5, rx: 108, step: 30, fix: W.heavy, kb: 360, up: 220 };
  if (name === "l3") R = { ...R, t: 0.29, a0: 0.085, a1: 0.165, kb: 170, up: 0 }; /* 第三刀不把人挑飞：三刀都贴着砍 */
  return D[name] ? { ...R, dmg: D[name] } : R;
}

function gain(f, v) {
  if (f.cuts > 0 || f.ko) return; /* 已经满了：先把三刀砍完 */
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
  gain(f, quiet ? W.quietTake : W.take);
  if (quiet && !(f.cuts > 0)) f.fx.text(f.x, f.y - 112, "忍", "#e8c9b0");
}
/* 岩谷的真伤（info.tank）打在重装身上更疼；尘洛复刻的止戈没有 */
export const isTank = (char) => CLASS_OF[char.id] === "重装";
export const tankMul = (char, info) => (info.tank && isTank(char) ? info.tank : 1);
/* 出手的那一刻：这一刀是不是真伤 */
export function wrathInfo(f, info, M) {
  if (M.judge) return { ...info, trueDmg: true, noLock: true, tank: wrathOf(f).tank };
  if (f.move === "heavy" || (f.cuts > 0 && BASIC.test(f.move))) return { ...info, trueDmg: true, tank: wrathOf(f).tank };
  return info;
}
/* 打中了：攒怒气，或者用掉一刀真伤。一次出手只算一次；打凯里的手下不算 */
export function wrathLanded(f, M) {
  if (f.remote || M.judge) return;
  if (f.cuts > 0 && BASIC.test(f.move)) {
    f.cuts--; f.wrath = Math.round(100 * f.cuts / wrathOf(f).cuts);
    f.fx.burst(f.x + f.face * 60, f.y - 50, f.C.glow, 8, 220);
  } else gain(f, wrathOf(f).deal);
}
/* 大招：松手就砍。怒气等刀挥出去那一刻才清空（抬手被打断，怒气还在，大招能量没了） */
export function wrathUlt(f) {
  f.en -= 100; f.ultAt = f.anim; f.fx.flash = 0.12; f.fx.shake = Math.max(f.fx.shake || 0, 6);
  f.fx.text(f.x, f.y - 130, f.char.skill.name, f.C.glow, true);
  f.start("judge");
}
export function judgeSwing(f) { f.wrath = 0; f.cuts = 0; f.fx.shake = Math.max(f.fx.shake || 0, 9); }

/* 出手：不算「忍着」了；记下这一刀是不是真伤（刀光变红） */
export function wrathStart(f) { f.quietT = 0; f.hot = f.cuts > 0; }
export const hotCut = (f) => f.move === "heavy" || f.move === "judge" || (f.remote ? f.cuts > 0 : !!f.hot);
export function wrathTick(f, dt) { f.quietT = f.ko ? 0 : (f.quietT || 0) + dt; }
export function wrathReset(f) { f.wrath = 0; f.cuts = 0; f.quietT = 0; f.wrathAt = -9; }
export const snapWrath = (f) => (f.char.wrath ? [Math.round(f.wrath || 0), f.cuts || 0] : null);
export function loadWrath(f, s) { [f.wrath, f.cuts] = s || [0, 0]; }

/* 头顶：怒气条（满了变亮，用一刀少一截）、还剩几刀真伤 */
export function wrathTags(f, tags) { if (f.cuts > 0) tags.push([`真伤×${f.cuts}`, "#ffd98a"]); }
export function wrathBar(g, f, bx, y, bw) {
  const hot = f.cuts > 0, on = hot && Math.sin(f.anim * 12) > 0;
  g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(bx - 1, y, bw + 2, 5);
  g.fillStyle = hot ? (on ? "#fff3cf" : "#ffc46a") : "#d8604a"; g.fillRect(bx, y + 1, bw * Math.min(100, f.wrath || 0) / 100, 3);
}
/* 忍着（1.5 秒没出手）或者满了：身上有一层气 */
export function wrathAura(g, f) {
  if (!f.char.wrath || f.ko) return;
  const hot = f.cuts > 0, quiet = !f.remote && (f.quietT || 0) >= wrathOf(f).quiet; if (!hot && !quiet) return;
  g.save(); g.strokeStyle = f.C.glow; g.lineWidth = hot ? 2.4 : 1.4; g.lineCap = "round";
  for (let i = 0; i < (hot ? 7 : 4); i++) {
    const k = (f.anim * (hot ? 1.5 : 0.8) + i * 0.37) % 1, x = f.x + Math.sin(i * 2.4) * (hot ? 20 : 15), y = f.y - 8 - k * (hot ? 74 : 46);
    g.globalAlpha = (hot ? 0.75 : 0.4) * Math.sin(Math.PI * k); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(i + f.anim * 6) * 2, y - (hot ? 13 : 8)); g.stroke();
  }
  g.restore();
}

/* ---------- 人机 ---------- */
const soft = (o) => (o.char.resist || 0) + (o.drT > 0 ? 0.2 : 0) + (o.stoneDr ? o.stoneDr() : 0) + (o.patches || 0) * 0.04 + (o.hard || 0) * 0.04; /* 对面现在减多少伤 */
/* 该不该用戏刃：对面有盾、减伤多才划算 */
export const botPlay = (me, opp) => (opp.barrier > 12 || (opp.char.guard && opp.st === "block") ? 0.75 : soft(opp) >= 0.15 ? 0.5 : 0.1);
/* 止戈：能收人头就放；怒气厚、抓到破绽就放；对面锁着血、血又少，正好砍穿 */
export function botJudge(me, opp, ad, dy, open) {
  if (ad > wrathOf(me).reach - 14 || dy > 80 || !me.zOk(opp, 42)) return false;
  const v = judgeDmg(me) * (isTank(opp.char) ? wrathOf(me).tank : 1); if (opp.hp <= v) return true;
  if (opp.hpLocked && opp.hpLocked()) return false; /* 锁着血但还厚：等他血少 */
  if (me.hp < me.max * 0.2) return true;
  return (me.wrath || 0) >= 55 && (open || Math.random() < 0.35);
}
