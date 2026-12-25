// 横版冲刺闪避的 8 个方向：东、东北、北、西北、西、西南、南、东南
// snap8：把任意方向吸附到最近的 8 个方向之一
export function snap8(dx, dy) {
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  return [Math.round(Math.cos(a) * 1000) / 1000, Math.round(Math.sin(a) * 1000) / 1000];
}

/* 两个坦克（塞连斯、岩心）普攻挥完，多久能接下一下：照高尔德的来（gaoerde.js 的 t - a1），普攻之间才连得上（2026-12-25，站长要的；以前塞连斯 0.4 秒、岩心 0.6 秒）。
   没写在这里的招（重击、下砸）还是老样子 */
export const TANK_REC = { l1: 0.14, l2: 0.14, l3: 0.24, l4: 0.22, air: 0.12 };

/* ===== 普攻自动挑对手、往前冲一小步（game.js、fighter.js 共用，2026-12-25 重写）=====
   以前「点一下就贴上去，可是没伤害」有三个原因：
   1. 固定冲 0.14 秒，可一刀只有中间一小段算打中（闲材 0.06～0.13 秒）：对手远一点，人冲到了、刀早挥完了，手机掉帧时更容易空
      → 现在先算多久能够到人，把起手拉长到那一刻，冲到了才挥下去。本来就够得着的，时间一点没变
   2. 中间隔着矮墙、箱子，冲到墙根就被挡住 → 冲过去也够不着的，不冲
   3. 只看左右不看高低，会朝头顶平台上的、天上飞的冲过去 → 先挑这一刀打得到的，都打不到才朝最近的转过去（不冲）
   o：up / down 判定框往上、往下多出来的，ground 地面，skip(f) 不算数的，half(f) 半个身宽，tall(f) 身高，walls 挡路的 [左边, 右边]，hold 起手要不要等人冲到（空中那一刀判定够长，不等） */
export function aimStrike(e, foes, M, o) {
  const at = (f) => f.ground ? f.y : Math.min(o.ground, f.y + (f.vy || 0) * 0.1 + (f.fly ? 0 : 7.5)); /* 0.1 秒以后在多高 */
  const y = at(e), rx = M.rx || 70, top = y - (M.ry || 70) - o.up, low = y + o.down;
  let T = null, gap = 320, ok = false;
  for (const f of foes) {
    const dx = f.x - e.x, d = Math.abs(dx), s = dx < 0 ? -1 : 1; if (d >= 320 || o.skip(f)) continue;
    const can = at(f) > top && at(f) - o.tall(f) < low && !o.walls.some(([l, r]) => { const w = s > 0 ? l : r; return (w - e.x) * s >= 0 && (f.x - w) * s > rx + o.half(f); });
    if (can === ok ? d < gap : can) { T = f; gap = d; ok = can; }
  }
  if (!T) return;
  if (gap > 4) { e.face = T.x < e.x ? -1 : 1; e.faceLock = true; }
  const r = rx + o.half(T); if (!ok || gap <= r * 0.85 || gap >= 230) return;
  const v = Math.min(gap - r * 0.7, 170) / 0.14;
  e.lungeT = 0.14; e.lungeV = e.face * v; e.lg = { f: T, r, need: o.hold ? Math.max(0, gap - r) / v + 1 / 60 : 0 };
}
/* 出招的钟这一帧走多少：没冲到人之前走慢一点；掉帧、对手后退，算早了就举着刀等一下 */
export function lungeClock(e, M, dt) {
  const L = e.lg; if (!L || !L.need || !M || e.st !== "attack" || e.t >= M.a0 || !(e.lungeT > 0) || Math.abs(L.f.x - e.x) <= L.r) return dt;
  return Math.max(0, Math.min(dt * Math.min(1, M.a0 / L.need), M.a0 - 1e-4 - e.t));
}
/* 往前冲：到时间就停（掉帧也不会冲过头）；对手迎面跑过来，贴近了就提前停，不从他身上穿过去 */
export function lungeStep(e, dt) {
  if (!(e.lungeT > 0)) return;
  if (e.st !== "attack" || (e.lg && (e.lg.f.x - e.x) * e.face < e.lg.r * 0.7)) { e.lungeT = 0; return; }
  e.x += e.lungeV * Math.min(dt, e.lungeT); e.lungeT -= dt;
}

// 每个方向的冲刺姿势（相对角色面朝方向）：
// lean 身体前倾，legA 腿，armA 持剑手臂角度，sy 身体拉长
export function dashPose(dx, dy, face) {
  const fwd = Math.abs(dx) < 0.01 ? 0 : 1;       // 有没有水平分量
  const up = dy < -0.5 ? 1 : dy > 0.5 ? -1 : 0;   // 1 往上，-1 往下
  if (up === 1 && !fwd) return { lean: -0.05, legA: 0.05, armA: -3.05, sy: 1.14, name: "北", up: true };   // 正上：拔剑冲天
  if (up === 1) return { lean: 0.12, legA: 0.45, armA: -2.35, sy: 1.06, name: "斜上", up: true };          // 斜上：剑指前上方
  if (up === -1 && !fwd) return { lean: 0.15, legA: -0.5, armA: 3.05, sy: 1.04, name: "南", up: true };    // 正下：收腿、剑朝下
  if (up === -1) return { lean: 0.95, legA: 1.0, armA: 1.65, sy: 1, name: "斜下" };              // 斜下：俯冲
  return { lean: 0.55, legA: 0.8, armA: 0.9, sy: 1, name: "平" };                                   // 水平：贴地前冲
}

// 冲刺残影：简化的人形剪影
export function drawGhost(ctx, x, y, face, pose, col, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(face, pose.sy || 1); ctx.rotate(pose.lean);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-11, -24); ctx.lineTo(-9, -56); ctx.lineTo(10, -56); ctx.lineTo(12, -24); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -67, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-4, -24); ctx.lineTo(-4 + Math.sin(pose.legA) * 14, -2); ctx.moveTo(5, -24); ctx.lineTo(5 - Math.sin(pose.legA) * 14, -2); ctx.stroke();
  ctx.save(); ctx.translate(2, -50); ctx.rotate(pose.armA + Math.PI / 2); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 58); ctx.stroke(); ctx.restore();
  ctx.restore();
}

// 沉默骑士的头盔：圆顶、一条黑色视缝、顶上一撮羽饰
export function drawHelmet(ctx, bob, C) {
  ctx.fillStyle = C.hair; ctx.beginPath(); ctx.moveTo(-6, -78 - bob); ctx.quadraticCurveTo(-18, -96 - bob, -22, -86 - bob); ctx.lineTo(-8, -80 - bob); ctx.fill();
  ctx.fillStyle = "#9aa0ab"; ctx.beginPath(); ctx.arc(2, -68 - bob, 13, Math.PI, 0); ctx.lineTo(15, -58 - bob); ctx.lineTo(-11, -58 - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6c717c"; ctx.fillRect(-11, -62 - bob, 26, 4);
  ctx.fillStyle = "#14121c"; ctx.fillRect(2, -70 - bob, 13, 3);
}

// 未结：普攻（含空中斩、冲刺斩）一刀分 n 段打出，每段伤害 = 原来的 1/n，总伤害不变
export function multiSplit(R, name, n) {
  if (!n || !/^(l1|l2|air|dash)$/.test(name)) return R;
  const span = Math.max(R.a1 - R.a0, 0.18), d = span / n;
  return { ...R, a1: R.a0 + span, t: Math.max(R.t, R.a0 + span + 0.04), hits: Array.from({ length: n }, (_, i) => R.a0 + i * d), win: d * 0.9,
    multi: true, noLunge: true, dmg: R.dmg / n };
}

