// 角色骨架动画：竞技场和闯关共用。
// 原点在脚底、面朝右（调用前先 translate 到脚底、scale(face,1)）。
// 角度都用“身前方向”：0 = 正前方，+π/2 = 正下方，-π/2 = 正上方，π = 正后方。
// 每个动作分成：起手（往回蓄）→ 出手（快速挥过去，带刀光拖影）→ 收招（慢慢回到站姿）。
import { drawHelmet } from "./moves.js?v=1796929461";
import { artOf } from "./art.js?v=1796929461";

const PI = Math.PI, D = PI / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const easeIn = (k) => k * k;
const easeIO = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const dir = (a, l) => [Math.cos(a) * l, Math.sin(a) * l];

// 身体尺寸
const HIP = -26, SHO = -51, HEAD = -66, THIGH = 13, SHIN = 13, UPPER = 11, FORE = 11;

// 每种招式：起手到哪（A0）、挥到哪（A1）
const SWINGS = {
  l1: [-1.9, 1.25], l2: [1.35, -1.45], l3: [-2.7, 1.45], l4: [-2.9, 1.55],
  heavy: [-3.0, 1.55], air: [-1.6, 1.6], dash: [0.05, 0.05], skill: [-1.9, 0.25]
};

// 站姿
function base() {
  return { y: 0, lean: 0, sx: 1, sy: 1, rot: 0, head: 0,
    fl1: D - 0.12, fl2: D + 0.02, bl1: D + 0.14, bl2: D + 0.12,
    fa1: D - 0.2, fa2: D - 0.75, ba1: D + 0.25, ba2: D + 0.05,
    wpn: 2.35, smear: null, bow: null };
}

// 根据角色状态算出这一帧的姿势
export function poseOf(s, rig) {
  const P = base(), t = s.t || 0, an = s.anim || 0, ch = s.char || {};
  const bow = ch.weapon === "bow", knight = ch.look === "knight";
  const backward = s.vx < -20; // 倒退走（忍斗面朝对手往后退）
  if (s.belt && !bow) P.wpn = -0.15; // 忍斗：剑一直举在身前

  switch (s.st) {
    case "idle": {
      const b = Math.sin(an * 3);
      P.y = b * 1.2; P.fa1 += b * 0.05; P.ba1 -= b * 0.05; P.lean = 0.02 + b * 0.015;
      if (s.belt && !bow) { P.fa1 = 0.5; P.fa2 = -0.1; P.wpn = -0.2 + b * 0.04; } // 举剑对着对手
      break;
    }
    case "run": {
      const sp = 13, ph = an * sp * (backward ? -1 : 1), sn = Math.sin(ph), cs = Math.cos(ph);
      const leg = (p) => { const s2 = Math.sin(p), c2 = Math.cos(p); const th = D - 0.75 * s2; return [th, th + 0.25 + 1.25 * Math.max(0, c2)]; };
      [P.fl1, P.fl2] = leg(ph); [P.bl1, P.bl2] = leg(ph + PI);
      P.fa1 = D + 0.75 * sn; P.fa2 = P.fa1 - 0.9; P.ba1 = D - 0.75 * sn; P.ba2 = P.ba1 - 0.7;
      P.y = -Math.abs(cs) * 3 + 1; P.lean = backward ? -0.12 : 0.2; P.head = backward ? 0 : -0.05;
      P.wpn = s.belt && !bow ? -0.2 : 2.6 + sn * 0.15;
      if (s.belt && !bow) { P.fa1 = 0.5; P.fa2 = -0.1; }
      break;
    }
    case "jump": {
      const up = clamp(-(s.vy || 0) / 600, -1, 1); // 1 = 正在往上，-1 = 正在往下掉
      if (up > 0) { P.fl1 = D - 0.9; P.fl2 = D + 0.5; P.bl1 = D + 0.1; P.bl2 = D + 1.0; P.fa1 = -0.6; P.fa2 = -0.9; P.ba1 = PI + 0.5; P.ba2 = PI + 0.2; P.lean = 0.1; }
      else { P.fl1 = D - 0.35; P.fl2 = D - 0.1; P.bl1 = D + 0.35; P.bl2 = D + 0.6; P.fa1 = 0.4; P.fa2 = 0.1; P.ba1 = PI - 0.4; P.ba2 = PI - 0.1; P.lean = -0.05; }
      P.wpn = 2.8;
      break;
    }
    case "dodge": {
      const d = s.dashPose || {}, upDash = (s.vy || 0) < -150;
      if (upDash) { P.fl1 = D - 1.0; P.fl2 = D + 0.4; P.bl1 = D - 0.6; P.bl2 = D + 0.9; P.fa1 = -1.2; P.fa2 = -1.3; P.ba1 = PI + 0.9; P.lean = 0.15; P.rot = -0.2; }
      else { P.lean = 0.55; P.y = 6; P.fl1 = 0.45; P.fl2 = 0.8; P.bl1 = PI - 0.55; P.bl2 = PI - 0.35; P.fa1 = PI - 0.5; P.fa2 = PI - 0.3; P.ba1 = PI - 0.2; P.ba2 = PI; P.sy = 0.92; }
      P.wpn = 2.95; P.head = 0.1;
      void d; break;
    }
    case "hurt": {
      const k = clamp(t / 0.12, 0, 1);
      P.lean = -0.38 * k; P.head = -0.35 * k; P.y = 2;
      P.fa1 = -0.5; P.fa2 = -0.2; P.ba1 = PI + 0.7; P.ba2 = PI + 1.0;
      P.fl1 = D - 0.4; P.fl2 = D + 0.3; P.bl1 = D + 0.3; P.bl2 = D + 0.5; P.wpn = 2.9;
      break;
    }
    case "stun": {
      const w = Math.sin(an * 6);
      P.lean = w * 0.14; P.head = 0.35 + w * 0.1; P.y = 3; P.fa1 = D + 0.3; P.fa2 = D + 0.4; P.ba1 = D + 0.3; P.ba2 = D + 0.4; P.wpn = D + 0.6;
      break;
    }
    case "ko": case "dead": {
      P.rot = -1.45; P.y = 6; P.fa1 = PI - 0.3; P.ba1 = PI + 0.2; P.fa2 = PI; P.ba2 = PI + 0.3; P.fl1 = D + 0.2; P.bl1 = D - 0.1; P.fl2 = D + 0.2; P.bl2 = D; P.wpn = PI - 0.2; P.head = -0.2;
      break;
    }
    case "land": {
      const k = 1 - clamp(t / 0.25, 0, 1);
      P.y = 10 * k + 2; P.lean = 0.42 * k; P.fl1 = D - 0.95 * k - 0.1; P.fl2 = D + 0.75 * k; P.bl1 = D + 0.5 * k + 0.1; P.bl2 = D + 1.3 * k;
      P.fa1 = 0.5; P.fa2 = 0.9; P.ba1 = PI - 0.6; P.wpn = 1.35; P.sy = 1 - 0.12 * k; P.sx = 1 + 0.08 * k;
      break;
    }
    case "plunge": {
      P.fl1 = D - 1.05; P.fl2 = D + 0.55; P.bl1 = D - 0.5; P.bl2 = D + 0.95; P.fa1 = D - 0.1; P.fa2 = D; P.ba1 = D - 0.2; P.ba2 = D - 0.1; P.wpn = D; P.lean = 0.12; P.y = -6;
      break;
    }
    case "aim": { // 按住大招：剑举过头蓄力（弓另算）
      const k = clamp(t / 0.25, 0, 1);
      P.y = 3 * k; P.lean = -0.1 * k; P.fa1 = -1.6; P.fa2 = -2.0; P.ba1 = -1.4; P.ba2 = -1.8; P.wpn = -1.9 - Math.sin(an * 20) * 0.03;
      P.fl1 = D - 0.4; P.fl2 = D + 0.2; P.bl1 = D + 0.45; P.bl2 = D + 0.4;
      break;
    }
    case "emerge": {
      const k = clamp(t / 0.18, 0, 1);
      P.fa1 = -1.2; P.fa2 = -1.4; P.ba1 = -1.8; P.ba2 = -2.0; P.wpn = -1.35; P.lean = 0.1; P.y = -6 * (1 - k); P.fl1 = D - 0.2; P.bl1 = D + 0.3;
      break;
    }
  }

  // ---------- 出招 ----------
  const M = s.M;
  if ((s.st === "attack" && M) || (s.st === "skill" && !bow)) {
    const T = s.st === "skill" ? 0.5 : M.t, a0 = s.st === "skill" ? 0.08 : M.a0, a1 = s.st === "skill" ? 0.22 : M.a1;
    const mv = s.st === "skill" ? "skill" : s.move;
    let [A0, A1] = SWINGS[mv] || SWINGS.l1;
    if (s.st === "attack" && M.multi && !M.noLunge && M.hits) { // 塞连斯三连重砍：三刀来回
      const i = M.hits.findIndex((h0, j) => t < (M.hits[j + 1] ?? T));
      const st0 = i <= 0 ? 0 : M.hits[i - 1] + M.win, h0 = M.hits[Math.max(0, i)];
      const odd = i % 2 === 1; [A0, A1] = odd ? [1.3, -1.6] : [-2.4, 1.4];
      swing(P, t - st0, h0 - st0, h0 + M.win - st0, (M.hits[i + 1] ?? T) - st0, A0, A1, knight, mv);
    } else if (s.st === "attack" && M.multi && M.noLunge) { // 未结：一刀三段，动作还是一刀
      swing(P, t, a0, a1, T, A0, A1, knight, mv);
    } else if (!M || !M.shoot) {
      swing(P, t, a0, a1, T, A0, A1, knight, mv);
    }
    if (mv === "air" && s.st === "attack" && !(M && M.shoot)) P.rot = clamp((t - a0) / Math.max(0.01, a1 - a0), 0, 1) * PI * 2 * 0.9; // 空中转身斩
    if (mv === "dash") { P.lean = 0.45; P.fa1 = 0.1; P.fa2 = 0.02; P.wpn = 0.02; P.y = 4; P.fl1 = 0.6; P.fl2 = 0.95; P.bl1 = PI - 0.6; P.bl2 = PI - 0.4; }
  }

  // ---------- 弓（西蒙） ----------
  if (bow) {
    let a = s.belt ? 0.05 : (s.st === "run" ? 0.55 : 0.75), pull = 0, draw = false;
    if (s.st === "aim") { a = s.aimA ?? 0; pull = 14 * clamp(t, 0, 1) + 4; draw = true; }
    else if ((s.st === "attack" || s.st === "skill") && s.shotA != null) { a = s.shotA; draw = true; pull = s.st === "attack" && M && t < M.a0 ? 13 * t / M.a0 : (s.st === "attack" && M && t < M.a0 + 0.08 ? 0 : 3); }
    if (draw) {
      P.fa1 = a; P.fa2 = a; P.ba1 = a + 0.9; P.ba2 = a + PI - 0.25; // 后手往回拉弦
      P.lean = Math.abs(a) > D ? -0.22 : -0.04; P.fl1 = D - 0.35; P.fl2 = D - 0.2; P.bl1 = D + 0.4; P.bl2 = D + 0.45;
      if (s.st === "attack" && M && M.backstep) { P.fl1 = D - 0.7; P.fl2 = D + 0.3; P.bl1 = D - 0.2; P.bl2 = D + 0.8; P.lean = -0.25; }
      P.head = Math.abs(a) > D ? 0 : a * 0.3;
    } else { P.fa1 = a; P.fa2 = a + 0.25; }
    P.bow = { a: draw ? a : P.fa2, pull, back: Math.abs(a) > D && draw };
  }

  // ---------- 落地压扁、斗篷、头发（跟着动作慢半拍） ----------
  if (rig) {
    if (s.ground && rig.air && (rig.vyAir || 0) > 300) rig.landT = 0.14;
    rig.air = !s.ground; if (!s.ground) rig.vyAir = s.vy || 0;
    rig.landT = Math.max(0, (rig.landT || 0) - (s.dt || 1 / 60));
    if (rig.landT > 0 && s.st !== "land") { const k = rig.landT / 0.14; P.sy *= 1 - 0.16 * k; P.sx *= 1 + 0.12 * k; P.y += 3 * k; }
    const vx = s.vx || 0, target = D + 0.45 + clamp(Math.abs(vx) / 600, 0, 1) * 0.9 + (s.st === "jump" && (s.vy || 0) < 0 ? -0.5 : 0) + (s.st === "jump" && (s.vy || 0) > 0 ? 0.6 : 0);
    rig.cloak = rig.cloak == null ? target : lerp(rig.cloak, target + Math.sin(an * 9) * 0.06 * (1 + Math.abs(vx) / 200), 0.18);
    rig.hair = rig.hair == null ? target : lerp(rig.hair, target + 0.3 + Math.sin(an * 11) * 0.08, 0.25);
    P.cloak = rig.cloak; P.hairA = rig.hair;
  } else { P.cloak = D + 0.5; P.hairA = D + 0.8; }
  return P;
}

// 挥一刀：起手 → 出手（带拖影）→ 收招
function swing(P, t, a0, a1, T, A0, A1, heavy, mv) {
  const rest = P.wpn;
  if (t < a0) { // 起手：往回蓄，身子往后坐一点
    const k = easeOut(clamp(t / Math.max(0.01, a0), 0, 1));
    P.wpn = lerp(rest, A0, k); P.lean = lerp(P.lean, -0.1, k); P.y += 2 * k;
    if (mv === "l3" || mv === "heavy" || mv === "l4") P.y -= 6 * k; // 大招式：跳起来一点
  } else if (t < a1) { // 出手：很快挥过去
    const k = easeIn(clamp((t - a0) / Math.max(0.01, a1 - a0), 0, 1));
    P.wpn = lerp(A0, A1 + (A1 > A0 ? 0.15 : -0.15), k); P.lean = lerp(-0.1, 0.3, k);
    P.fl1 = D - 0.65; P.fl2 = D + 0.15; P.bl1 = D + 0.55; P.bl2 = D + 0.65; P.sx = 1 + 0.06 * k;
    P.smear = { from: A0, to: P.wpn, k: 1 };
  } else { // 收招：慢慢回去
    const k = easeIO(clamp((t - a1) / Math.max(0.01, T - a1), 0, 1));
    const end = A1 + (A1 > A0 ? 0.15 : -0.15);
    P.wpn = lerp(end, A1, Math.min(1, k * 2)); if (k > 0.5) P.wpn = lerp(A1, rest, (k - 0.5) * 2);
    P.lean = lerp(0.3, P.lean, k); P.fl1 = lerp(D - 0.65, P.fl1, k); P.bl1 = lerp(D + 0.55, P.bl1, k); P.fl2 = lerp(D + 0.15, P.fl2, k); P.bl2 = lerp(D + 0.65, P.bl2, k);
    if (k < 0.35) P.smear = { from: A0, to: end, k: 1 - k / 0.35 }; // 刀光慢慢散掉
  }
  // 手跟着剑走：大臂略在剑后面，小臂顺着剑
  P.fa1 = P.wpn - (P.wpn > A0 ? 0.35 : -0.35) * 0.6; P.fa2 = P.wpn - 0.1;
  P.ba1 = D + 0.7; P.ba2 = D + 0.3;
  if (heavy) { P.ba1 = P.fa1 + 0.2; P.ba2 = P.fa2 + 0.1; } // 塞连斯双手握剑
}

// ---------- 画 ----------
export function drawRig(ctx, s, C, rig) {
  const P = poseOf(s, rig), ch = s.char || {}, knight = ch.look === "knight";
  const art = artOf(ch.id); if (art) return drawArt(ctx, s, C, P, art, knight); // 有立绘就用立绘拼
  const dagger = !!ch.burrow, bladeLen = knight ? 62 : ch.bladeLen || 40;
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (P.sx !== 1 || P.sy !== 1) ctx.scale(P.sx, P.sy);
  ctx.translate(0, P.y);
  if (P.rot) { ctx.translate(0, -40); ctx.rotate(P.rot); ctx.translate(0, 40); }
  const hip = [0, HIP];
  const limb = (o, a1, a2, l1, l2) => { const [x1, y1] = dir(a1, l1), [x2, y2] = dir(a2, l2); return [[o[0] + x1, o[1] + y1], [o[0] + x1 + x2, o[1] + y1 + y2]]; };
  const line = (pts, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
  // 上半身绕着胯转（前倾 / 后仰）
  const rot = (pt) => { const dx = pt[0] - hip[0], dy = pt[1] - hip[1], c = Math.cos(P.lean), si = Math.sin(P.lean); return [hip[0] + dx * c - dy * si, hip[1] + dx * si + dy * c]; };
  const sho = rot([2, SHO]), shoB = rot([-3, SHO + 1]), neck = rot([2, SHO - 4]);
  const legCol = "#2a2440", legDark = "#1d1930", skinCol = C.skin || "#e9d5b7";
  // 后腿、后手（颜色暗一点，在身体后面）
  const [bk, bf] = limb([hip[0] - 2, hip[1]], P.bl1, P.bl2, THIGH, SHIN); line([[hip[0] - 2, hip[1]], bk, bf], legDark, 6);
  const baA = P.ba1 + P.lean, baB = P.ba2 + P.lean;
  const [be, bh] = limb(shoB, baA, baB, UPPER, FORE); line([shoB, be, bh], C.cloakDark, 5);
  if (dagger) drawBlade(ctx, bh, baB + 2.6, 22, C, false); // 闲材：后手反握第二把短刀
  // 斗篷（往后飘）
  const cl = P.cloak + P.lean * 0.5, tail = [shoB[0] + Math.cos(cl) * 34, shoB[1] + Math.sin(cl) * 34], mid = [shoB[0] + Math.cos(cl - 0.35) * 18 - 4, shoB[1] + Math.sin(cl - 0.35) * 18];
  ctx.fillStyle = C.cloakDark; ctx.beginPath(); ctx.moveTo(sho[0] - 1, sho[1]); ctx.quadraticCurveTo(mid[0], mid[1], tail[0], tail[1]); ctx.lineTo(tail[0] + 7, tail[1] - 2); ctx.quadraticCurveTo(mid[0] + 9, mid[1] + 6, rot([3, HIP + 4])[0], rot([3, HIP + 4])[1]); ctx.closePath(); ctx.fill();
  // 前腿
  const [fk, ff] = limb([hip[0] + 3, hip[1]], P.fl1, P.fl2, THIGH, SHIN); line([[hip[0] + 3, hip[1]], fk, ff], legCol, 6);
  ctx.fillStyle = "#18151f"; for (const fpt of [bf, ff]) { ctx.beginPath(); ctx.ellipse(fpt[0] + 2, fpt[1], 4.5, 2.5, 0, 0, 7); ctx.fill(); } // 鞋
  // 身体
  const t1 = rot([-10, HIP + 2]), t2 = rot([-8, SHO]), t3 = rot([10, SHO]), t4 = rot([11, HIP + 2]);
  ctx.fillStyle = C.cloak; ctx.beginPath(); ctx.moveTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]); ctx.lineTo(t3[0], t3[1]); ctx.lineTo(t4[0], t4[1]); ctx.closePath(); ctx.fill();
  const b1 = rot([-10, HIP - 6]), b2 = rot([11, HIP - 6]); line([b1, b2], "#c9a24c", 4); // 腰带
  // 头（跟着上半身倾斜，再加一点自己的歪头）
  ctx.save(); ctx.translate(neck[0], neck[1]); ctx.rotate(P.lean + P.head); ctx.translate(-2, -(SHO - 4));
  if (knight) drawHelmet(ctx, 0, C);
  else {
    // 头发：后面一撮会飘
    const ha = P.hairA; ctx.fillStyle = C.hair; ctx.beginPath(); ctx.moveTo(-6, HEAD - 8); ctx.quadraticCurveTo(-10 + Math.cos(ha) * 6, HEAD + Math.sin(ha) * 6, -8 + Math.cos(ha) * 14, HEAD - 2 + Math.sin(ha) * 12); ctx.lineTo(-3, HEAD + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = skinCol; ctx.beginPath(); ctx.arc(2, HEAD - 1, 11, 0, 7); ctx.fill();
    ctx.fillStyle = C.hair; ctx.beginPath(); ctx.arc(0, HEAD - 5, 11.5, PI * 0.95, PI * 2.1); ctx.fill();
    ctx.fillStyle = "#1b1830"; ctx.fillRect(s.lookBack ? -10 : 7, HEAD - 3, 3, 3);
  }
  ctx.restore();
  // 前手 + 武器
  const faA = P.fa1 + P.lean, faB = P.fa2 + P.lean;
  const [fe, fh] = limb(sho, faA, faB, UPPER, FORE);
  if (P.smear && !P.bow) drawSmear(ctx, sho, P.smear, P.lean, UPPER + FORE * 0.6 + bladeLen, C, knight);
  if (P.bow) drawBow(ctx, fh, P.bow, P.lean, bh, C, s);
  else drawBlade(ctx, fh, P.wpn + P.lean, bladeLen, C, knight, s.glow);
  line([sho, fe, fh], C.cloak, 6);
  ctx.fillStyle = skinCol; ctx.beginPath(); ctx.arc(fh[0], fh[1], 2.6, 0, 7); ctx.fill(); // 手
  ctx.restore();
}

function drawBlade(ctx, hand, a, len, C, thick, glow) {
  const [cx, cy] = [Math.cos(a), Math.sin(a)], px = -cy, py = cx;
  ctx.strokeStyle = "#8a6a2a"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(hand[0] + px * 5, hand[1] + py * 5); ctx.lineTo(hand[0] - px * 5, hand[1] - py * 5); ctx.stroke(); // 护手
  ctx.strokeStyle = C.blade || "#e8eef8"; ctx.lineWidth = thick ? 7 : 3.5; ctx.shadowColor = C.glow; ctx.shadowBlur = glow ? 14 : 4;
  ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(hand[0] + cx * len, hand[1] + cy * len); ctx.stroke(); ctx.shadowBlur = 0;
}

// 刀光拖影：从起手的角度扫到现在的角度
function drawSmear(ctx, sho, sm, lean, R, C, thick) {
  let a0 = sm.from + lean, a1 = sm.to + lean; if (Math.abs(a1 - a0) < 0.05) return;
  const ccw = a1 < a0;
  ctx.save(); ctx.globalAlpha *= 0.55 * sm.k; ctx.fillStyle = C.glow; ctx.shadowColor = C.glow; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(sho[0], sho[1], R + (thick ? 6 : 2), a0, a1, ccw); ctx.arc(sho[0], sho[1], R * 0.45, a1, a0, !ccw); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = Math.min(1, sm.k) * 0.9; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sho[0], sho[1], R + (thick ? 6 : 2), a0 + (a1 - a0) * 0.35, a1, ccw); ctx.stroke();
  ctx.restore();
}

function drawBow(ctx, hand, B, lean, backHand, C, s) {
  const a = B.a + lean, n = [-Math.sin(a), Math.cos(a)], fw = [Math.cos(a), Math.sin(a)];
  const top = [hand[0] + n[0] * 26 - fw[0] * 8, hand[1] + n[1] * 26 - fw[1] * 8], bot = [hand[0] - n[0] * 26 - fw[0] * 8, hand[1] - n[1] * 26 - fw[1] * 8];
  ctx.strokeStyle = "#7a5530"; ctx.lineWidth = 4; ctx.shadowColor = C.glow; ctx.shadowBlur = s.glow ? 12 : 0;
  ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.quadraticCurveTo(hand[0] + fw[0] * 12, hand[1] + fw[1] * 12, bot[0], bot[1]); ctx.stroke(); ctx.shadowBlur = 0;
  const nock = B.pull > 0 ? [hand[0] - fw[0] * (8 + B.pull), hand[1] - fw[1] * (8 + B.pull)] : [hand[0] - fw[0] * 8, hand[1] - fw[1] * 8];
  ctx.strokeStyle = "rgba(240,235,220,0.85)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(nock[0], nock[1]); ctx.lineTo(bot[0], bot[1]); ctx.stroke();
  if (B.pull > 0) { ctx.strokeStyle = "#d9c9a3"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(nock[0], nock[1]); ctx.lineTo(hand[0] + fw[0] * 16, hand[1] + fw[1] * 16); ctx.stroke(); } // 搭着的箭
  void backHand;
}

// ---------- 立绘纸片人（art.js）：骨架角度和上面一样，只是每一节换成图片 ----------
function drawArt(ctx, s, C, P, A, knight) {
  const pt = A.m.parts, k = A.m.height / A.m.px, ch = s.char || {};
  const plen = (n) => Math.hypot(pt[n].p1[0] - pt[n].p0[0], pt[n].p1[1] - pt[n].p0[1]);
  const L = { thigh: plen("thigh") * k, shin: plen("shin") * k, upper: plen("upper") * k, fore: plen("fore") * k, torso: plen("torso") * k, head: plen("head") * k, tail: plen("tail") * k };
  const sole = (pt.shin.h - pt.shin.p1[1]) * k * 0.8;
  const hip = [0, -(sole + L.shin + L.thigh) + 3];
  const end = (j, a, l) => [j[0] + Math.cos(a) * l, j[1] + Math.sin(a) * l];
  const part = (n, j, a, bone) => {
    const q = pt[n], img = A.img[n]; if (!img) return;
    const ia = Math.atan2(q.p1[1] - q.p0[1], q.p1[0] - q.p0[0]), sc = bone / Math.hypot(q.p1[0] - q.p0[0], q.p1[1] - q.p0[1]);
    ctx.save(); ctx.translate(j[0], j[1]); ctx.rotate(a - ia); ctx.scale(sc, sc); ctx.drawImage(img, -q.p0[0], -q.p0[1]); ctx.restore();
  };
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (P.sx !== 1 || P.sy !== 1) ctx.scale(P.sx, P.sy);
  ctx.translate(0, P.y);
  if (P.rot) { ctx.translate(0, -40); ctx.rotate(P.rot); ctx.translate(0, 40); }
  // 身体：图片的胯在 hip，往上指向脖子，跟着前倾转
  const tq = pt.torso, ta = -D + P.lean, tia = Math.atan2(tq.p1[1] - tq.p0[1], tq.p1[0] - tq.p0[0]), r = ta - tia, cr = Math.cos(r), sr = Math.sin(r);
  const tpt = (q) => { const dx = (q[0] - tq.p0[0]) * k, dy = (q[1] - tq.p0[1]) * k; return [hip[0] + dx * cr - dy * sr, hip[1] + dx * sr + dy * cr]; };
  const sho = tpt(tq.sho), neck = tpt(tq.p1), tailAt = tpt(tq.tail), shoB = [sho[0] - 2, sho[1] + 1];
  // 1 斗篷 / 衣摆（最后面，跟着动作飘）
  part("tail", tailAt, P.cloak + P.lean * 0.5 - 0.35, L.tail);
  // 2 后腿、后手（暗一点的图）
  const bk = end([hip[0] - 2, hip[1]], P.bl1, L.thigh);
  part("thigh2", [hip[0] - 2, hip[1]], P.bl1, L.thigh); part("shin2", bk, P.bl2, L.shin);
  const baA = P.ba1 + P.lean, baB = P.ba2 + P.lean, be = end(shoB, baA, L.upper);
  part("upper2", shoB, baA, L.upper); part("fore2", be, baB, L.fore);
  // 3 头（乐尼的脖子藏在领子后面，所以先画头再画身体；骑士的头盔盖在领子外面）
  const ha = -D + P.lean + P.head;
  if (!knight) part("head", neck, ha, L.head);
  part("torso", hip, ta, L.torso);
  // 4 前腿
  const fk = end([hip[0] + 2, hip[1]], P.fl1, L.thigh);
  part("thigh", [hip[0] + 2, hip[1]], P.fl1, L.thigh); part("shin", fk, P.fl2, L.shin);
  if (knight) part("head", neck, ha, L.head);
  // 5 前手 + 剑（拳头盖住剑柄）
  const faA = P.fa1 + P.lean, faB = P.fa2 + P.lean, fe = end(sho, faA, L.upper), fh = end(fe, faB, L.fore);
  const bladeLen = knight ? 62 : ch.bladeLen || 40, swordBone = Math.max(plen("sword") * k, bladeLen * 0.85);
  if (P.smear) drawSmear(ctx, sho, P.smear, P.lean, L.upper + L.fore * 0.6 + swordBone, C, knight);
  if (s.glow) { ctx.shadowColor = C.glow; ctx.shadowBlur = 14; }
  part("sword", fh, P.wpn + P.lean, swordBone);
  ctx.shadowBlur = 0;
  part("upper", sho, faA, L.upper); part("fore", fe, faB, L.fore);
  ctx.restore();
}
