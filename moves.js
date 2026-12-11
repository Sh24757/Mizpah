// 横版冲刺闪避的 8 个方向：东、东北、北、西北、西、西南、南、东南
// snap8：把任意方向吸附到最近的 8 个方向之一
export function snap8(dx, dy) {
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  return [Math.round(Math.cos(a) * 1000) / 1000, Math.round(Math.sin(a) * 1000) / 1000];
}

// 每个方向的冲刺姿势（相对角色面朝方向）：
// lean 身体前倾，legA 腿，armA 持剑手臂角度，sy 身体拉长
export function dashPose(dx, dy, face) {
  const fwd = Math.abs(dx) < 0.01 ? 0 : 1;       // 有没有水平分量
  const up = dy < -0.5 ? 1 : dy > 0.5 ? -1 : 0;   // 1 往上，-1 往下
  if (up === 1 && !fwd) return { lean: -0.05, legA: 0.05, armA: -3.05, sy: 1.14, name: "北" };   // 正上：拔剑冲天
  if (up === 1) return { lean: 0.12, legA: 0.45, armA: -2.35, sy: 1.06, name: "斜上" };          // 斜上：剑指前上方
  if (up === -1 && !fwd) return { lean: 0.15, legA: -0.5, armA: 3.05, sy: 1.04, name: "南" };    // 正下：收腿、剑朝下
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

