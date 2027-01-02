import { drawForestChild } from "./forest-child.js?v=1798876846";
import { drawSourceKing } from "./source-king.js?v=1798876846";
import { drawKing } from "./king.js?v=1798876846";
import { drawIllustrated } from "./illustrated.js?v=1798876846";
import { drawTideIllustrated } from "./tide-illustrated.js?v=1798876846";
import { drawCostumeLayer } from "./costumes.js?v=1798876846";
import { rigLook, drawLook } from "./rig-looks.js?v=1798876846";
import "./winter-looks.js?v=1798876846"; /* 冬天的皮肤：登记进 rig-looks.js */
import "./winter-hare.js?v=1798876846";
import "./winter-aurora.js?v=1798876846";
import "./winter-deer.js?v=1798876846";
import "./winter-lamb.js?v=1798876846";
import "./harvest-yangu.js?v=1798876846"; /* 岩谷的「丰年」 */
import "./newyear-gaoerde.js?v=1798876846"; /* 高尔德的「守岁」 */
import "./newyear-weijie.js?v=1798876846"; /* 未结的「烟花」 */
import "./newyear-kairi.js?v=1798876846"; /* 凯里的「拜年队」 */
import "./lantern-looks.js?v=1798876846"; /* 未结的「灯芯」 */
import "./bloom-selians.js?v=1798876846"; /* 塞连斯的「花开」 */
import "./thief-chenluo.js?v=1798876846"; /* 尘洛的「怪盗」 */
import "./koi-chaolin.js?v=1798876846"; /* 潮琳的「锦鲤」 */
import "./star-ximeng.js?v=1798876846"; /* 西蒙的「追星」 */
import "./lava-yanxin.js?v=1798876846"; /* 岩心的「熔岩」 */
import "./kite-beike.js?v=1798876846"; /* 贝克的「纸鸢」 */
import "./feitie-looks.js?v=1798876846"; /* 闲材的「飞帖」 */
import "./box-lenie.js?v=1798876846"; /* 乐尼的「纸箱骑士」 */
import "./voyage-huona.js?v=1798876846"; /* 霍纳的「远航」 */
import "./yuanxiao-feier.js?v=1798876846"; /* 费尔的「元宵」 */
import "./peddler-luoyin.js?v=1798876846"; /* 洛因的「货郎」 */
import "./shadow-meimo.js?v=1798876846"; /* 梅墨的「皮影戏」 */
import { hasStrike, strikeOf, strikeFx, STRIKE_SKINS, borrowed } from "./strikes.js?v=1798876846";
import { hasHold, holdsAim, holdOf, holdFx, leftAt, near } from "./holds.js?v=1798876846";
// 角色骨架动画：竞技场和闯关共用。
// 原点在脚底、面朝右（调用前先 translate 到脚底、scale(face,1)）。
// 角度都用“身前方向”：0 = 正前方，+π/2 = 正下方，-π/2 = 正上方，π = 正后方。
// 每个动作分成：起手（往回蓄）→ 出手（快速挥过去，带刀光拖影）→ 收招（慢慢回到站姿）。
import { drawHelmet } from "./moves.js?v=1798876846";
import { artOf, animOf, preloadAnim } from "./art.js?v=1798876846";
import { skinOf } from "./skins.js?v=1798876846";
import { drawSlash } from "./fx.js?v=1798876846";
import { pixBody } from "./pixel.js?v=1798876846";

const PI = Math.PI, D = PI / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const easeIn = (k) => k * k;
const easeIO = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const dir = (a, l) => [Math.cos(a) * l, Math.sin(a) * l], go2 = (p, a, l) => [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];

// 身体尺寸
const HIP = -26, SHO = -51, HEAD = -66, THIGH = 13, SHIN = 13, UPPER = 11, FORE = 11;

// 每种招式：起手到哪（A0）、挥到哪（A1）
const SWINGS = {
  l1: [-1.9, 1.25], l2: [1.35, -1.45], l3: [-2.7, 1.45], l4: [-2.9, 1.55],
  heavy: [-3.0, 1.55], air: [-1.6, 1.6], dash: [0.05, 0.05], skill: [-1.9, 0.25]
};

// 站姿
function base() {
  return { x: 0, y: 0, lean: 0, sx: 1, sy: 1, rot: 0, head: 0,
    fl1: D - 0.12, fl2: D + 0.02, bl1: D + 0.14, bl2: D + 0.12,
    fa1: D - 0.2, fa2: D - 0.75, ba1: D + 0.25, ba2: D + 0.05,
    wpn: 2.35, smear: null, bow: null };
}

export const OATH_IMPACT_AT = 0.49;

// 下劈时的蓝白刀光从剑尖方向扫下，脚边折成一道向前散开的冲击。
export function drawOathImpact(ctx, age) {
  if (age == null || age < OATH_IMPACT_AT || age >= OATH_IMPACT_AT + 0.26) return;
  const k = (age - OATH_IMPACT_AT) / 0.26;
  ctx.save();
  ctx.globalAlpha *= (1 - k) * 0.9;
  ctx.lineCap = "round";
  for (const [color, width] of [["#86cfff", 11], ["#effaff", 4]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width * (1 - k * 0.6);
    ctx.beginPath(); ctx.moveTo(12, -89); ctx.quadraticCurveTo(98, -64, 57, -5); ctx.stroke();
  }
  ctx.strokeStyle = "#8bcfff"; ctx.lineWidth = 3 * (1 - k);
  ctx.beginPath(); ctx.ellipse(56 + 15 * k, -3, 15 + 43 * k, 2 + 6 * k, 0, 0, 2 * Math.PI); ctx.stroke();
  ctx.fillStyle = "#c3e9ff";
  for (let i = 0; i < 5; i++) {
    const x = 56 + (i - 2) * (6 + 12 * k), y = -5 - (8 + 5 * (i % 3)) * k;
    ctx.fillRect(x, y, 2.5 * (1 - k), 2.5 * (1 - k));
  }
  ctx.restore();
}

// 每行依次是时间、重心下沉、倾角、前臂、后臂、剑尖方向、站距、混合量。
const CAST_POSES = {
  chaolin: [[0,0,0,0.35,0.8,-0.8,0.2,0],[0.18,3,-0.2,-0.8,-0.6,-1.2,0.4,1],[0.33,7,0.37,0.16,0.55,1.06,0.58,1],[0.76,6,0.24,0.25,0.55,1.1,0.52,0.8],[0.98,0,0,0.35,0.8,-0.8,0.2,0]],
  yanxin: [[0,0,0,0.4,0.8,-0.8,0.2,0],[0.16,1,-0.12,-1.1,-1.45,-1.8,0.42,1],[0.34,7,0.18,-0.12,0.08,1.39,0.63,1],[1.72,7,0.18,-0.12,0.08,1.39,0.63,1],[2,0,0,0.4,0.8,-0.8,0.2,0]],
  lenie: [[0,0,0,0.4,0.7,-1.1,0.2,0],[0.13,4,-0.12,-1.08,-1.34,-1.95,0.45,1],[0.27,8,0.46,-0.32,-0.23,1.12,0.72,1],[0.52,4,0.19,0.65,0.8,1.22,0.4,0.65],[0.74,0,0,0.4,0.7,-1.1,0.2,0]],
  weijie: [[0,0,0,0.4,0.8,-0.8,0.2,0],[0.18,5,0.16,0.3,1.0,-1.3,0.36,1],[0.37,2,-0.09,-0.5,0.58,-1.55,0.42,1],[0.7,0,0,0.4,0.8,-0.8,0.2,0]],
  selians: [[0,0,0,0.5,0.75,-1.1,0.23,0],[0.25,1,-0.15,-1.36,-1.56,-1.8,0.48,1],[OATH_IMPACT_AT,6,0.32,0.62,0.85,1.12,0.55,1],[0.83,0,0,0.5,0.75,-1.1,0.23,0]],
  xiancai: [[0,0,0,0.4,0.9,-0.8,0.2,0],[0.16,5,0.19,0.53,0.72,-0.9,0.5,1],[0.34,2,-0.18,-0.85,-0.58,-1.4,0.45,1],[0.69,0,0,0.4,0.9,-0.8,0.2,0]]
};

export function ultimatePose(char, state, age, ground) {
  const frames = CAST_POSES[char.id];
  if (!frames || age == null || age < 0 || !["idle", "run", "jump"].includes(state)) return null;
  const end = frames.findIndex((frame) => frame[0] > age);
  if (end < 1) return null;
  const [a, b] = [frames[end - 1], frames[end]];
  const k = easeIO((age - a[0]) / (b[0] - a[0]));
  const depth = ground ? 1 : 0.3;
  return {
    y: lerp(a[1], b[1], k) * depth, lean: lerp(a[2], b[2], k),
    arm: lerp(a[3], b[3], k), otherArm: lerp(a[4], b[4], k),
    blade: lerp(a[5], b[5], k), spread: lerp(a[6], b[6], k),
    weight: lerp(a[7], b[7], k)
  };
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
    case "ko": case "dead": { /* 倒地：从站着往后倒下去（0.45 秒，落地轻轻弹一下），不再一下子变成躺着；没有倒地帧的角色也有死亡动画 */
      const k = clamp(t / 0.45, 0, 1), e = k < 1 ? k * k * (3 - 2 * k) : 1, bounce = k >= 1 ? 0 : Math.sin(clamp((t - 0.3) / 0.15, 0, 1) * PI) * 0.06;
      const L = { y: 30, fa1: D - 0.2, ba1: D + 0.6, fa2: D + 0.1, ba2: D + 0.4, fl1: D - 0.1, bl1: D + 0.12, fl2: D + 0.2, bl2: D + 0.1, wpn: D - 0.12, head: -0.1 }; /* 躺在地上（以前横在半空），武器贴着腿 */
      for (const q in L) P[q] += (L[q] - P[q]) * e;
      P.rot = -1.45 * e + bounce;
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
  // 平滑、像素、优化版：每个角色照自己的武器出招（strikes.js）；手绘人偶在 illustrated-action.js 里用同一份，剧情里的人不走这里
  const K = hasStrike(ch) && STRIKE_SKINS.has(skinOf(ch)) ? s.st === "attack" && M ? strikeOf(ch, s.move, M, t, { ground: s.ground, mem: rig, anim: an, shotA: s.shotA, bare: s.bare, win: s.win, pow: s.empowered || s.pow, chain: s.chain })
    : s.st === "skill" && ch.autoWave ? strikeOf(ch, "skill", WAVE_M, t, { ground: s.ground, mem: rig, anim: an }) : null : null;
  if (K) strikePose(P, K);
  else if ((s.st === "attack" && M) || (s.st === "skill" && !bow)) {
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
    // 岩心的空斩保留正常挥剑和收势，避免长后摇把身体锁在翻身末尾。
    if (mv === "air" && s.st === "attack" && !ch.stone && !(M && M.shoot)) {
      P.rot = clamp((t - a0) / Math.max(0.01, a1 - a0), 0, 1) * PI * 2 * 0.9;
    }
    if (mv === "dash") { P.lean = 0.45; P.fa1 = 0.1; P.fa2 = 0.02; P.wpn = 0.02; P.y = 4; P.fl1 = 0.6; P.fl2 = 0.95; P.bl1 = PI - 0.6; P.bl2 = PI - 0.4; }
  }

  // ---------- 弓（西蒙） ----------
  if (bow && K) bowPose(P, K);
  else if (bow) {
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

  // ---------- 大动作（参考火影一类 2D 格斗）：只改画面，不改判定 ----------
  if (K) { if (rig) { rig.lastJ = s.jumps || 0; if (rig.flipT > 0 && (rig.flipT += s.dt || 1 / 60) > 0.6) rig.flipT = 0; } }
  else if (!bow) flair(P, s, rig, knight);
  if (ch.guard && !K) guardPose(P, s); // 高尔德：矛平端、盾挡在身前
  // 站着、跑、跳、闪避、挨打、倒下、举盾：每个人照自己的拿法拿武器（holds.js）。不是站着的时候，腿和身子上下还是上面算好的；别的皮肤不动
  const own = !K && hasHold(ch) && STRIKE_SKINS.has(skinOf(ch)), stand = s.st === "idle" || s.st === "burrow" || s.guardBlock || (s.cloud && (s.st === "run" || s.st === "jump")); /* 踩在云上：腿也照 holds.js 的来，不跑步 */
  const hold = own && (stand || HOLDS.has(s.st) || (s.st === "aim" && holdsAim(ch))) ? holdOf(ch, s.guardBlock ? "block" : s.st, { anim: an, vx: s.vx, vy: s.vy, ground: s.ground, guard: s.guardUp, bare: s.bare, cloud: s.cloud, phase: an * (knight ? 11 : 15), bodyY: stand ? null : P.y, dash: { lean: P.lean, up: (s.vy || 0) < -150 }, mem: rig }) : null;
  if (hold) { const head = P.head; holdPose(P, hold, stand); if (s.st !== "run" && s.st !== "jump" && !stand) P.head = head; if (hold.hold === "cloud") P.y -= hold.y * 0.6; /* 骨架的脚跟着身子沉，少沉一点，免得穿到云下面 */ }
  if (ch.tide && s.tideShift > 0 && s.st !== "hurt" && s.st !== "ko") {
    const w = Math.sin(PI * clamp(s.tideShift / 0.38, 0, 1));
    P.lean = lerp(P.lean, -0.3, w);
    P.fa1 = lerp(P.fa1, 0.76, w);
    P.fa2 = lerp(P.fa2, -0.5, w);
    P.wpn = lerp(P.wpn, -1.5, w);
  }
  const cast = skinOf(ch) === "art3d" ? null : ultimatePose(ch, s.st, s.ult, s.ground);
  if (cast) {
    const w = cast.weight;
    P.y = lerp(P.y, cast.y, w);
    P.lean = lerp(P.lean, cast.lean, w);
    P.fa1 = lerp(P.fa1, cast.arm + 0.38, w);
    P.fa2 = lerp(P.fa2, cast.arm, w);
    P.ba1 = lerp(P.ba1, cast.otherArm + 0.32, w);
    P.ba2 = lerp(P.ba2, cast.otherArm, w);
    P.wpn = lerp(P.wpn, cast.blade, w);
    P.fl1 = lerp(P.fl1, D - cast.spread, w);
    P.fl2 = lerp(P.fl2, D + cast.spread * 0.62, w);
    P.bl1 = lerp(P.bl1, D + cast.spread, w);
    P.bl2 = lerp(P.bl2, D + cast.spread * 0.27, w);
  }

  if (own && rig && (!hold || cast || s.tideShift > 0)) { /* 闪避、下砸、大招起手：记下手停在哪，下一个姿势从这接着走 */
    const f = [Math.cos(P.fa1) + Math.cos(P.fa2), Math.sin(P.fa1) + Math.sin(P.fa2)], b = [Math.cos(P.ba1) + Math.cos(P.ba2), Math.sin(P.ba1) + Math.sin(P.ba2)], L = P.lean;
    leftAt(rig, an, Math.atan2(f[1], f[0]) + L, Math.hypot(f[0], f[1]) * UPPER, (P.bow ? P.bow.a : P.wpn) + L, L, P.y, 0.5, Math.atan2(b[1], b[0]) + L, Math.hypot(b[0], b[1]) * UPPER, P.ba2 + 2.6 + L);
  }

  // ---------- 落地压扁、斗篷、头发（跟着动作慢半拍） ----------
  if (rig) {
    if (s.ground && rig.air && (rig.vyAir || 0) > 300) rig.landT = 0.14;
    rig.air = !s.ground; if (!s.ground) rig.vyAir = s.vy || 0;
    rig.landT = Math.max(0, (rig.landT || 0) - (s.dt || 1 / 60));
    if (rig.landT > 0 && s.st !== "land" && !s.cloud) { /* 踩着云：云自己会压扁 */ const k = rig.landT / 0.14; P.sy *= 1 - 0.16 * k; P.sx *= 1 + 0.12 * k; P.y += 3 * k; }
    const vx = s.vx || 0, target = D + 0.45 + clamp(Math.abs(vx) / 600, 0, 1) * 0.9 + (s.st === "jump" && (s.vy || 0) < 0 ? -0.5 : 0) + (s.st === "jump" && (s.vy || 0) > 0 ? 0.6 : 0);
    rig.cloak = rig.cloak == null ? target : lerp(rig.cloak, target + Math.sin(an * 9) * 0.06 * (1 + Math.abs(vx) / 200), 0.18);
    rig.hair = rig.hair == null ? target : lerp(rig.hair, target + 0.3 + Math.sin(an * 11) * 0.08, 0.25);
    P.cloak = rig.cloak; P.hairA = rig.hair;
  } else { P.cloak = D + 0.5; P.hairA = D + 0.8; }
  return P;
}

// 把 strikes.js 算好的姿势摆到骨架上：手的位置换成两节手臂的角度，步子换成腿的角度
export const WAVE_M = { t: 0.24, a0: 0.1, a1: 0.16 }; // 乐尼普攻第三下（破魔斩，skill 状态）没有招式表，时间写在这：0.1 秒剑到身前、剑气出去，0.24 秒收完。game.js、fighter.js 也照这个放剑气
function strikePose(P, q) {
  P.strike = q; stance(P, q);
}
const HOLDS = new Set(["run", "jump", "dodge", "hurt", "emerge", "ko", "dead"]);
// 平时拿武器（holds.js）：站着连腿一起摆；跑、跳只管上半身，腿照骨架自己的
function holdPose(P, q, legs) {
  const old = legs ? null : { x: P.x, y: P.y, rot: P.rot, fl1: P.fl1, fl2: P.fl2, bl1: P.bl1, bl2: P.bl2 }, L = q.lean;
  stance(P, q); P.wpn = near(P.wpn, -1); P.hold = q; /* 角度从前上方数起，大招起手时武器不会从背后绕一大圈 */ P.tail = q.tail; P.behind = q.behind; P.mid = q.mid; P.stow = q.stow; P.over = q.over;
  if (old) { Object.assign(P, old); const k = q.tuck * 0.75; P.fl1 = lerp(P.fl1, D - 1.25, k); P.fl2 = lerp(P.fl2, D + 0.95, k); P.bl1 = lerp(P.bl1, D - 0.35, k); P.bl2 = lerp(P.bl2, D + 1.45, k); }
  if (q.pull == null) return;
  P.bow = { a: q.w - L, pull: q.pull, back: false, cant: 1 }; if (q.free) return; /* 西蒙：后手捏着弦，或者空着 */
  const h = q.arm - L, a = q.w - L, b = ik2([-3, SHO + 1], [2 + Math.cos(h) * q.r - Math.cos(a) * (8 + q.pull), SHO + Math.sin(h) * q.r - Math.sin(a) * (8 + q.pull)], UPPER, FORE); if (b) [P.ba1, P.ba2] = b;
}
function stance(P, q) {
  const L = q.lean, bend = (a, r) => { const u = Math.acos(clamp(r / (UPPER + FORE), 0, 1)); return [a - L + u, a - L - u]; }, l = Math.abs(q.leg), k = q.tuck;
  P.lean = L; P.x = q.x; P.y = q.y + q.drop; P.rot = q.rot; P.head = -L * 0.45; P.wpn = q.w - L; P.ws = q.ws; P.ow = q.ow - L; P.ows = q.ows ?? 1; P.smear = null;
  [P.fa1, P.fa2] = bend(q.arm, q.r);
  if (q.two) { /* 后手也握到剑柄上 */
    const d = q.grip || 6, h = [2 + Math.cos(q.arm - L) * q.r - Math.cos(P.wpn) * d, SHO + Math.sin(q.arm - L) * q.r - Math.sin(P.wpn) * d], b = ik2([-3, SHO + 1], h, UPPER, FORE); if (b) [P.ba1, P.ba2] = b;
  } else if (q.or > 2) [P.ba1, P.ba2] = bend(q.oa, q.or); else { P.ba1 = D + 0.55; P.ba2 = D + 0.2; }
  let f = [D - 0.12 - 0.85 * l, D + 0.05 + 0.2 * l], b = [D + 0.15 + 0.75 * l, D + 0.12 + 0.6 * l]; if (q.leg < 0) [f, b] = [b, f];
  P.fl1 = lerp(f[0], D - 1.25, k); P.fl2 = lerp(f[1], D + 0.95, k); P.bl1 = lerp(b[0], D - 0.35, k); P.bl2 = lerp(b[1], D + 1.45, k);
}
// 西蒙：前手举弓，后手捏着弦往后拉；放完箭往后甩开
function bowPose(P, q) {
  const L = q.lean, a = q.w - L, h = q.arm - L, back = Math.abs(q.w) > D; P.fa1 = P.fa2 = h; P.wpn = a;
  const hand = [2 + Math.cos(h) * 22, SHO + Math.sin(h) * 22], nock = [hand[0] - Math.cos(a) * (8 + q.pull), hand[1] - Math.sin(a) * (8 + q.pull)], b = ik2([-3, SHO + 1], nock, UPPER, FORE) || [D, D];
  const open = [a + PI - 0.5, a + PI + 0.1], turn = (x, y) => y + Math.round((x - y) / (2 * PI)) * 2 * PI;
  P.ba1 = lerp(b[0], turn(b[0], open[0]), q.rel); P.ba2 = lerp(b[1], turn(b[1], open[1]), q.rel);
  P.head = back ? 0 : q.w * 0.3 - L * 0.6; P.bow = { a, pull: q.pull, back, cant: q.cant };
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
  if (s.pose) Object.assign(P, s.pose); /* 剧情里摆固定姿势（比如坐在椅子上） */
  const sk = skinOf(ch);
  if (sk === "forestChild" || sk === "sourceKing") {
    const B = borrowed(sk, s, rig); if (B) strikeFx(ctx, "back", B.q, B.C);
    if ((sk === "forestChild" ? drawForestChild : drawSourceKing)(ctx, s, rig)) { if (B) strikeFx(ctx, "front", B.q, B.C); return; }
  }
  if (sk === "king" && drawKing(ctx,s,rig)) return;
  if (s.st !== "run" && rig) rig.illustratedRun = undefined;
  if (sk === "illustrated" && drawIllustrated(ctx, s, P, C, rig)) return;
  if (sk === "tideIllustrated" && drawTideIllustrated(ctx, s, rig)) return;
  if (sk === "anim" && drawAnim(ctx, s, P, ch, rig, C)) return; // 逐帧动画：有这个动作的帧就画帧
  const art = sk === "art" ? artOf(ch.id) : sk === "art3d" || sk === "anim" ? artOf(ch.id + "3d") || artOf(ch.id) : null; if (art) return drawArt(ctx, s, C, P, art, knight); // 有立绘就用立绘拼
  const dagger = !!ch.burrow, bladeLen = (knight ? 62 : ch.bladeLen || 40) * (P.ws ?? 1), look = rigLook(ch, sk);
  const Q = P.strike, fx = (layer) => { if (!Q) return; ctx.save(); ctx.translate((P.x || 0) - Q.x, P.y - Q.y - Q.drop); strikeFx(ctx, layer, Q, look && look.th ? { ...C, th: look.th, hot: !!s.star && s.star.red > 0, heat: s.lava ? s.lava.heat : 0 } : C); ctx.restore(); }; /* 刀光画在人后面，火花、碎石、线画在人前面 */
  const place = (g) => { /* 整个人的压扁、位移、翻身 */
    if (P.sx !== 1 || P.sy !== 1) g.scale(P.sx, P.sy);
    g.translate(P.x || 0, P.y);
    if (P.rot) { g.translate(0, -40); g.rotate(P.rot); g.translate(0, 40); }
  };
  fx("back");
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (look) { /* 平滑、像素：每个人照人设各画各的（rig-looks.js） */
    const c = Math.cos(P.lean), si = Math.sin(P.lean), dy = SHO - HIP, at = [2 * c - dy * si, HIP + 2 * si + dy * c];
    const smear = P.smear && !P.bow ? (g) => drawSmear(g, at, P.smear, P.lean, UPPER + FORE * 0.6 + bladeLen, C, knight, sk !== "pixel") : null;
    place(ctx);
    if (sk === "pixel") { if (smear) smear(ctx); pixBody(ctx, (g, dots) => drawLook(g, s, P, C, look, null, dots)); } /* 刀光是半透明的，不进切边那一步 */
    else drawLook(ctx, s, P, C, look, smear);
    ctx.restore(); fx("front"); return;
  }
  place(ctx);
  const hip = [0, HIP];
  const limb = (o, a1, a2, l1, l2) => { const [x1, y1] = dir(a1, l1), [x2, y2] = dir(a2, l2); return [[o[0] + x1, o[1] + y1], [o[0] + x1 + x2, o[1] + y1 + y2]]; };
  const line = (pts, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
  // 上半身绕着胯转（前倾 / 后仰）
  const rot = (pt) => { const dx = pt[0] - hip[0], dy = pt[1] - hip[1], c = Math.cos(P.lean), si = Math.sin(P.lean); return [hip[0] + dx * c - dy * si, hip[1] + dx * si + dy * c]; };
  const sho = rot([2, SHO]), shoB = rot([-3, SHO + 1]), neck = rot([2, SHO - 4]);
  const legCol = "#2a2440", legDark = "#1d1930", skinCol = C.skin || "#e9d5b7";
  const optimized = sk === "optimized";
  const costume = (layer) => {
    if (!optimized) return;
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(P.lean); ctx.translate(-hip[0], -hip[1]);
    drawCostumeLayer(ctx, ch.id, layer); ctx.restore();
  };
  costume("back");
  const faA = P.fa1 + P.lean, faB = P.fa2 + P.lean, [fe, fh] = limb(sho, faA, faB, UPPER, FORE), held = P.stow ? rot(P.stow) : fh; /* 前手；武器在手上，或者背在背上 */
  if (P.behind) weapon();
  // 后腿、后手（颜色暗一点，在身体后面）
  const [bk, bf] = limb([hip[0] - 2, hip[1]], P.bl1, P.bl2, THIGH, SHIN); line([[hip[0] - 2, hip[1]], bk, bf], legDark, 6);
  const baA = P.ba1 + P.lean, baB = P.ba2 + P.lean;
  const [be, bh] = limb(shoB, baA, baB, UPPER, FORE); line([shoB, be, bh], C.cloakDark, 5);
  if (s.cloud) { ctx.fillStyle = skinCol; ctx.beginPath(); ctx.arc(bh[0], bh[1], 2.4, 0, 7); ctx.fill(); } // 藤希踩云：指着前头的那只手
  if (dagger) drawBlade(ctx, bh, Q || P.hold ? P.ow + P.lean : baB + 2.6, 22 * (P.ows ?? 1), C, false); // 闲材：后手反握第二把短刀
  const shieldFront = !!ch.guard && (s.guardUp || (s.st === "attack" && s.M && (s.M.bash || s.M.ram)));
  if (ch.guard && !shieldFront) drawGuardShield(ctx, bh, P.lean, C, false); // 高尔德：盾背在后手
  if (ch.analyze) { // 尘洛：后手托着神阶书（金边，书页里有一点光）
    ctx.save(); ctx.translate(bh[0], bh[1]); ctx.rotate(P.lean * 0.5 - 0.15);
    ctx.fillStyle = "#5a3e22"; ctx.fillRect(-7, -9, 14, 11); ctx.fillStyle = "#efe2bd"; ctx.fillRect(-6, -8, 12, 3);
    ctx.strokeStyle = C.blade; ctx.lineWidth = 1.2; ctx.strokeRect(-7, -9, 14, 11); ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 2); ctx.stroke();
    if (s.glow) { ctx.globalAlpha = 0.55; ctx.fillStyle = C.glow; ctx.beginPath(); ctx.arc(0, -10, 5, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  // 斗篷（往后飘）
  const cl = P.cloak + P.lean * 0.5, tail = [shoB[0] + Math.cos(cl) * 34, shoB[1] + Math.sin(cl) * 34], mid = [shoB[0] + Math.cos(cl - 0.35) * 18 - 4, shoB[1] + Math.sin(cl - 0.35) * 18];
  ctx.fillStyle = C.cloakDark; ctx.beginPath(); ctx.moveTo(sho[0] - 1, sho[1]); ctx.quadraticCurveTo(mid[0], mid[1], tail[0], tail[1]); ctx.lineTo(tail[0] + 7, tail[1] - 2); ctx.quadraticCurveTo(mid[0] + 9, mid[1] + 6, rot([3, HIP + 4])[0], rot([3, HIP + 4])[1]); ctx.closePath(); ctx.fill();
  // 前腿
  const [fk, ff] = limb([hip[0] + 3, hip[1]], P.fl1, P.fl2, THIGH, SHIN); line([[hip[0] + 3, hip[1]], fk, ff], legCol, 6);
  ctx.fillStyle = "#18151f"; for (const fpt of [bf, ff]) { ctx.beginPath(); ctx.ellipse(fpt[0] + 2, fpt[1], 4.5, 2.5, 0, 0, 7); ctx.fill(); } // 鞋
  // 身体
  const t1 = rot([-10, HIP + 2]), t2 = rot([-8, SHO]), t3 = rot([10, SHO]), t4 = rot([11, HIP + 2]);
  ctx.fillStyle = C.cloak; ctx.beginPath(); ctx.moveTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]); ctx.lineTo(t3[0], t3[1]); ctx.lineTo(t4[0], t4[1]); ctx.closePath(); ctx.fill();
  const b1 = rot([-10, HIP - 6]), b2 = rot([11, HIP - 6]); line([b1, b2], ch.belt || "#c9a24c", 4); // 腰带
  if (ch.patched) { /* 百衲衣：身上一块块颜色不一样的补丁，针脚是浅色短线 */
    for (const [px, py, pw, ph, col] of ch.patched) {
      const q = [rot([px, py]), rot([px + pw, py]), rot([px + pw, py + ph]), rot([px, py + ph])];
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(240,225,190,0.55)"; ctx.lineWidth = 0.8; ctx.setLineDash([1.5, 2]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  costume("torso");
  if (shieldFront) drawGuardShield(ctx, bh, P.lean, C, true); // 高尔德：盾挡在身前
  // 头（跟着上半身倾斜，再加一点自己的歪头）
  ctx.save(); ctx.translate(neck[0], neck[1]); ctx.rotate(P.lean + P.head); ctx.translate(-2, -(SHO - 4));
  if (knight) drawHelmet(ctx, 0, C);
  else {
    // 头发：后面一撮会飘
    const ha = P.hairA; ctx.fillStyle = C.hair; ctx.beginPath(); ctx.moveTo(-6, HEAD - 8); ctx.quadraticCurveTo(-10 + Math.cos(ha) * 6, HEAD + Math.sin(ha) * 6, -8 + Math.cos(ha) * 14, HEAD - 2 + Math.sin(ha) * 12); ctx.lineTo(-3, HEAD + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = skinCol; ctx.beginPath(); ctx.arc(2, HEAD - 1, 11, 0, 7); ctx.fill();
    ctx.fillStyle = C.hair; ctx.beginPath(); ctx.arc(0, HEAD - 5, 11.5, PI * 0.95, PI * 2.1); ctx.fill();
    { const eo = s.eyes == null ? 1 : clamp(s.eyes, 0, 1), eh = Math.max(0.8, 3 * eo); /* eyes：1 睁开，0 闭上（剧情用） */
      ctx.fillStyle = "#1b1830"; ctx.fillRect(s.lookBack ? -10 : 7, HEAD - 3 + (3 - eh), 3, eh); }
    if (ch.mask) { /* 剧情里的面具工人：一张简单的旧面具，只露两道眼缝 */
      ctx.fillStyle = "#cbbfa6"; ctx.beginPath(); ctx.ellipse(5, HEAD, 8, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(1, HEAD + 4, 10, 2);
      ctx.fillStyle = "#1b1830"; ctx.fillRect(4, HEAD - 3, 4, 2); ctx.fillRect(10, HEAD - 3, 2, 2);
    }
    if (ch.crown && !ch.king) { /* 剧情：戴王冠（登上王位以后的西蒙） */
      ctx.fillStyle = "#e8c45a"; ctx.beginPath(); ctx.moveTo(-7, HEAD - 13); ctx.lineTo(-7, HEAD - 20); ctx.lineTo(-3, HEAD - 16); ctx.lineTo(1, HEAD - 22); ctx.lineTo(5, HEAD - 16); ctx.lineTo(9, HEAD - 20); ctx.lineTo(9, HEAD - 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#3d8a5a"; ctx.fillRect(0, HEAD - 16, 2.5, 2.5);
    }
    if (ch.king) { /* 凯里：尖耳朵 + 小金冠 */
      ctx.fillStyle = skinCol; ctx.beginPath(); ctx.moveTo(-3, HEAD - 2); ctx.lineTo(-15, HEAD - 12); ctx.lineTo(-4, HEAD + 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e8c45a"; ctx.beginPath(); ctx.moveTo(-7, HEAD - 13); ctx.lineTo(-7, HEAD - 20); ctx.lineTo(-3, HEAD - 16); ctx.lineTo(1, HEAD - 22); ctx.lineTo(5, HEAD - 16); ctx.lineTo(9, HEAD - 20); ctx.lineTo(9, HEAD - 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#bfe8c8"; ctx.fillRect(0, HEAD - 16, 2.5, 2.5);
    }
  }
  if (optimized) drawCostumeLayer(ctx, ch.id, "head");
  ctx.restore();
  // 前手 + 武器
  if (P.smear && !P.bow) drawSmear(ctx, sho, P.smear, P.lean, UPPER + FORE * 0.6 + bladeLen, C, knight);
  if (!P.behind) weapon();
  line([sho, fe, fh], C.cloak, 6);
  ctx.fillStyle = skinCol; ctx.beginPath(); ctx.arc(fh[0], fh[1], 2.6, 0, 7); ctx.fill(); // 手
  if (P.hold && (P.hold.thread || P.hold.drag)) holdFx(ctx, P.hold, fh, bh, go2(fh, P.wpn + P.lean, bladeLen), s.anim || 0);
  ctx.restore(); fx("front");
  function weapon() {
  const fh = held;
  if (P.bow) drawBow(ctx, fh, P.bow, P.lean, bh, C, s);
  else if (ch.wind) { // 藤希的藤杖：短木杖缠着藤，杖头一片叶子
    const a = P.wpn + P.lean, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux, L = bladeLen;
    const tip = [fh[0] + ux * L, fh[1] + uy * L];
    const tl = P.tail ?? 10; line([[fh[0] - ux * tl, fh[1] - uy * tl], tip], "#7a5a3a", 4);
    ctx.strokeStyle = "#5fa05a"; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i <= 12; i++) { const k = -10 + (L + 10) * i / 12, w = Math.sin(i * 1.6) * 2.6; const qx = fh[0] + ux * k + px * w, qy = fh[1] + uy * k + py * w; if (i) ctx.lineTo(qx, qy); else ctx.moveTo(qx, qy); }
    ctx.stroke();
    ctx.fillStyle = C.blade; ctx.save(); ctx.translate(tip[0], tip[1]); ctx.rotate(a + 0.5); ctx.beginPath(); ctx.ellipse(5, 0, 7, 3.2, 0, 0, 7); ctx.fill(); ctx.restore();
    if (s.glow) { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = C.glow; ctx.beginPath(); ctx.arc(tip[0], tip[1], 4.5, 0, 7); ctx.fill(); ctx.restore(); }
  }
  else if (ch.analyze) { // 尘洛的短杖：深色木杖，杖头一颗金色菱形
    const a = P.wpn + P.lean, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux, L = bladeLen;
    const tip = [fh[0] + ux * L, fh[1] + uy * L];
    const tl = P.tail ?? 8; line([[fh[0] - ux * tl, fh[1] - uy * tl], tip], "#4a3626", 3.6);
    ctx.fillStyle = C.blade; ctx.shadowColor = C.glow; ctx.shadowBlur = s.glow ? 12 : 4; ctx.beginPath();
    ctx.moveTo(tip[0] + ux * 9, tip[1] + uy * 9); ctx.lineTo(tip[0] + px * 4, tip[1] + py * 4); ctx.lineTo(tip[0] - ux * 3, tip[1] - uy * 3); ctx.lineTo(tip[0] - px * 4, tip[1] - py * 4); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  }
  else if (ch.tide) {
    const a = P.wpn + P.lean, ux = Math.cos(a), uy = Math.sin(a);
    const tip = [fh[0] + ux * 24, fh[1] + uy * 24];
    const tl = P.tail ?? 13; line([[fh[0] - ux * tl, fh[1] - uy * tl], tip], "#886448", 4.4);
    ctx.strokeStyle = C.blade; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tip[0], tip[1], 4.4, a + 0.65, a + 2 * PI - 0.65); ctx.stroke();
  } else if (ch.guard) { // 高尔德的短矛：木杆 + 叶形矛头
    const a = P.wpn + P.lean, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux, L = bladeLen;
    const tip = [fh[0] + ux * L, fh[1] + uy * L];
    const tl = P.tail ?? 18; line([[fh[0] - ux * tl, fh[1] - uy * tl], tip], "#7a5c3a", 3.2);
    ctx.fillStyle = C.blade; ctx.shadowColor = C.glow; ctx.shadowBlur = s.glow ? 10 : 0; ctx.beginPath();
    ctx.moveTo(tip[0] + ux * 13, tip[1] + uy * 13); ctx.lineTo(tip[0] + px * 3.6 + ux * 3, tip[1] + py * 3.6 + uy * 3); ctx.lineTo(tip[0] - ux * 2, tip[1] - uy * 2); ctx.lineTo(tip[0] - px * 3.6 + ux * 3, tip[1] - py * 3.6 + uy * 3); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  } else if (!ch.unarmed) drawBlade(ctx, fh, P.wpn + P.lean, bladeLen, C, knight, s.glow); /* unarmed：剧情里没拿武器的人（小时候的西蒙、工人） */
  }
}

function drawBlade(ctx, hand, a, len, C, thick, glow) {
  const [cx, cy] = [Math.cos(a), Math.sin(a)], px = -cy, py = cx;
  ctx.strokeStyle = "#8a6a2a"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(hand[0] + px * 5, hand[1] + py * 5); ctx.lineTo(hand[0] - px * 5, hand[1] - py * 5); ctx.stroke(); // 护手
  ctx.strokeStyle = C.blade || "#e8eef8"; ctx.lineWidth = thick ? 7 : 3.5; ctx.shadowColor = C.glow; ctx.shadowBlur = glow ? 14 : 4;
  ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(hand[0] + cx * len, hand[1] + cy * len); ctx.stroke(); ctx.shadowBlur = 0;
}

// 刀光拖影：从起手的角度扫到现在的角度
function drawSmear(ctx, sho, sm, lean, R, C, thick, soft = true) {
  let a0 = sm.from + lean, a1 = sm.to + lean; if (Math.abs(a1 - a0) < 0.05) return;
  const ccw = a1 < a0;
  ctx.save(); ctx.globalAlpha *= 0.55 * sm.k; ctx.fillStyle = C.glow; ctx.shadowColor = C.glow; ctx.shadowBlur = soft ? 10 : 0;
  ctx.beginPath(); ctx.arc(sho[0], sho[1], R + (thick ? 6 : 2), a0, a1, ccw); ctx.arc(sho[0], sho[1], R * 0.45, a1, a0, !ccw); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = Math.min(1, sm.k) * 0.9; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sho[0], sho[1], R + (thick ? 6 : 2), a0 + (a1 - a0) * 0.35, a1, ccw); ctx.stroke();
  ctx.restore();
}

function drawBow(ctx, hand, B, lean, backHand, C, s) {
  const a = B.a + lean, n = [-Math.sin(a), Math.cos(a)], fw = [Math.cos(a), Math.sin(a)];
  const R = 26 * (B.cant || 1), top = [hand[0] + n[0] * R - fw[0] * 8, hand[1] + n[1] * R - fw[1] * 8], bot = [hand[0] - n[0] * R - fw[0] * 8, hand[1] - n[1] * R - fw[1] * 8]; /* cant：弓横过来拿，看着短一截 */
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
  const L = { thigh: plen("thigh") * k, shin: plen("shin") * k, upper: plen("upper") * k, fore: plen("fore") * k, torso: plen("torso") * k, head: plen("head") * k, tail: pt.tail ? plen("tail") * k : 0 };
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
  ctx.translate(P.x || 0, P.y);
  if (P.rot) { ctx.translate(0, -40); ctx.rotate(P.rot); ctx.translate(0, 40); }
  // 身体：图片的胯在 hip，往上指向脖子，跟着前倾转
  const tq = pt.torso, ta = -D + P.lean, tia = Math.atan2(tq.p1[1] - tq.p0[1], tq.p1[0] - tq.p0[0]), r = ta - tia, cr = Math.cos(r), sr = Math.sin(r);
  const tpt = (q) => { const dx = (q[0] - tq.p0[0]) * k, dy = (q[1] - tq.p0[1]) * k; return [hip[0] + dx * cr - dy * sr, hip[1] + dx * sr + dy * cr]; };
  const sho = tpt(tq.sho), neck = tpt(tq.p1), tailAt = tpt(tq.tail), shoB = tq.shoB ? tpt(tq.shoB) : [sho[0] - 2, sho[1] + 1];
  const hipF = tq.hipF ? tpt(tq.hipF) : [hip[0] + 2, hip[1]], hipB = tq.hipB ? tpt(tq.hipB) : [hip[0] - 2, hip[1]]; // 斜侧面立绘：两条腿、两个肩膀分开
  // 1 斗篷 / 衣摆（最后面，跟着动作飘）
  if (pt.tail) part("tail", tailAt, P.cloak + P.lean * 0.5 - 0.35, L.tail);
  // 2 后腿、后手（暗一点的图）
  const bk = end(hipB, P.bl1, L.thigh);
  part("thigh2", hipB, P.bl1, L.thigh); part("shin2", bk, P.bl2, L.shin);
  let baA = P.ba1 + P.lean, baB = P.ba2 + P.lean, be = end(shoB, baA, L.upper);
  // 双手握剑（照站长给的图：两只拳头一上一下握在加长的剑柄上）。乐尼跑、闪、跳、冲刺斩时单手，其余双手；塞连斯一直双手
  const sq = pt.sword, twoH = sq.g2 && (knight || !(["run", "dodge", "jump", "plunge"].includes(s.st) || (s.st === "attack" && s.move === "dash")));
  let tfA = null, tfB = null; // 双手时前手的角度（反解出来的）
  if (twoH) {
    // 两只手收近一点、手肘弯着，小臂差不多横着垂直于剑，这样拳头是“握着”剑柄，而不是顺着手臂接出去
    const faA0 = P.fa1 + P.lean, faB0 = P.fa2 + P.lean, fh0 = end(end(sho, faA0, L.upper), faB0, L.fore), w = P.wpn + P.lean;
    const green = !knight && ch.id === "lenie"; // 乐尼的剑术跟塞连斯学的，没学会：双手握得别扭
    const hA = Math.atan2(fh0[1] - sho[1], fh0[0] - sho[0]), hd = Math.min(Math.hypot(fh0[0] - sho[0], fh0[1] - sho[1]), (L.upper + L.fore) * 0.75);
    const rest = s.st === "idle" || (s.st === "run" && (s.vx || 0) < -20) || s.st === "land"; // 不出招的时候：两只拳头一上一下放在肚子前面，手肘自然垂着
    const H = rest ? [sho[0] + 13 + Math.sin(P.lean) * 10, sho[1] + L.upper * 0.9 + 3] : [sho[0] + Math.cos(hA) * hd, sho[1] + Math.sin(hA) * hd];
    const bladeLen0 = knight ? 62 : ch.bladeLen || 40, sb = Math.max(plen("sword") * k, bladeLen0 * 0.85), gd = Math.hypot(sq.p0[0] - sq.g2[0], sq.p0[1] - sq.g2[1]) * sb / plen("sword") * (green ? 1.22 + 0.08 * Math.sin((s.anim || 0) * 1.7) : 1);
    const T = [H[0] - Math.cos(w) * gd, H[1] - Math.sin(w) * gd];
    const best = (S, X) => ik2(S, X, L.upper, L.fore, true); // 手肘朝下（放松）
    const fr = best(sho, H), bk = best(shoB, T);
    if (fr && bk) { tfA = fr[0]; tfB = fr[1]; baA = bk[0]; baB = bk[1]; be = end(shoB, baA, L.upper); }
  }
  part("upper2", shoB, baA, L.upper);
  if (twoH && tfA != null) { const im = A.img.fore; A.img.fore = A.img.foreDk || im; part("fore", be, baB, L.fore); A.img.fore = im; } // 双手握剑：远的那只手在身体和剑后面，只露出一点拳头
  else part("fore2", be, baB, L.fore);
  // 3 头（乐尼的脖子藏在领子后面，所以先画头再画身体；骑士的头盔盖在领子外面）
  const ha = -D + P.lean + P.head;
  if (!knight) part("head", neck, ha, L.head);
  part("torso", hip, ta, L.torso);
  // 4 前腿
  const fk = end(hipF, P.fl1, L.thigh);
  part("thigh", hipF, P.fl1, L.thigh); part("shin", fk, P.fl2, L.shin);
  if (knight) part("head", neck, ha, L.head);
  // 5 前手 + 剑（拳头盖住剑柄）
  const faA = tfA ?? P.fa1 + P.lean, faB = tfB ?? P.fa2 + P.lean, fe = end(sho, faA, L.upper), fh = end(fe, faB, L.fore);
  const bladeLen = knight ? 62 : ch.bladeLen || 40, swordBone = Math.max(plen("sword") * k, bladeLen * 0.85);
  if (P.smear && !drawSlash(ctx, s, P, sho, L.upper + L.fore * 0.6 + swordBone, C)) drawSmear(ctx, sho, P.smear, P.lean, L.upper + L.fore * 0.6 + swordBone, C, knight); // 刀光：贴图特效（没加载好就用代码画的）
  if (s.glow) { ctx.shadowColor = C.glow; ctx.shadowBlur = 14; }
  ctx.shadowBlur = 0;
  if (twoH && tfA != null) { // 远的那只手：手臂藏在身体后面，只把拳头露出来（剑柄压在拳头上面）
    // 只露出拳头和靠近手腕的一小截小臂：沿着小臂从 55% 处裁到拳头外面
    const im = A.img.fore, ux = Math.cos(baB), uy = Math.sin(baB), nx = -uy, ny = ux, a0 = L.fore * 0.55, a1 = L.fore * 1.45, wd = L.fore * 0.42;
    const q = (t, n) => [be[0] + ux * t + nx * n, be[1] + uy * t + ny * n];
    ctx.save(); ctx.beginPath(); { const c = [q(a0, -wd), q(a1, -wd), q(a1, wd), q(a0, wd)]; ctx.moveTo(c[0][0], c[0][1]); for (const v of c.slice(1)) ctx.lineTo(v[0], v[1]); ctx.closePath(); } ctx.clip();
    A.img.fore = A.img.foreDk || im; part("fore", be, baB, L.fore); A.img.fore = im; ctx.restore();
  }
  if (s.glow) { ctx.shadowColor = C.glow; ctx.shadowBlur = 14; }
  part("sword", fh, P.wpn + P.lean, swordBone);
  ctx.shadowBlur = 0;
  part("upper", sho, faA, L.upper); part("fore", fe, faB, L.fore);
  ctx.restore();
}

// 大动作：忍者跑、二段跳空翻、战斗站姿、每一招不一样的身法（冲步、跃起回旋、跳劈、上挑）。
// 只改画面姿势和身体的视觉位移（P.x / P.y / P.rot），出招时间和判定都不动。
// 高尔德（看守）：长盾在后手，短矛在前手。举盾 / 盾墙：盾挡在身前；矛刺往前捅，第三下盾撞，盾墙结束冲撞
function guardPose(P, s) {
  const t = s.t || 0, M = s.M;
  if (s.st === "idle" || s.st === "run") { P.wpn = s.belt ? -0.08 : 0.2; if (s.st === "idle") { P.fa1 = 0.75; P.fa2 = 0.05; } }
  if (s.guardUp && s.st !== "attack") { P.ba1 = 0.2; P.ba2 = -0.5; }
  if (s.guardBlock) { // 举盾：压低身子，矛收在腰边
    P.lean = -0.04; P.y = 3; P.rot = 0; P.fl1 = D - 0.5; P.fl2 = D - 0.05; P.bl1 = D + 0.55; P.bl2 = D + 0.35;
    P.fa1 = D + 0.7; P.fa2 = -0.1; P.wpn = -0.05; P.ba1 = 0.1; P.ba2 = -0.55; P.smear = null;
  }
  if (s.st !== "attack" || !M) return;
  const T = M.t, k = clamp((t - M.a0) / Math.max(0.01, M.a1 - M.a0), 0, 1);
  const ext = t < M.a0 ? 0 : t < M.a1 ? easeOut(k) : 1 - 0.7 * clamp((t - M.a1) / Math.max(0.01, T - M.a1), 0, 1);
  P.rot = 0; P.smear = null; P.y = 2; P.x = 0;
  if (M.bash) { // 盾撞：后手把盾往前推，矛收在后面
    P.ba1 = lerp(D, 0.05, ext); P.ba2 = lerp(D - 0.4, -0.45, ext); P.fa1 = D + 0.4; P.fa2 = D - 0.2; P.wpn = 0.1;
    P.x = 12 * ext; P.lean = 0.25 * ext; P.fl1 = D - 0.9 * ext - 0.1; P.fl2 = D + 0.25 * ext; P.bl1 = D + 0.8 * ext; P.bl2 = D + 0.7 * ext;
    return;
  }
  // 矛刺 / 还一矛 / 冲撞：往后收，再往前捅
  P.fa1 = lerp(D + 0.7, -0.02, ext); P.fa2 = lerp(-0.15, -0.02, ext); P.wpn = M.ram ? 0.05 : -0.04;
  P.x = (M.ram ? 6 : 9) * ext; P.lean = (M.ram ? 0.32 : 0.18) * ext;
  P.fl1 = D - 0.8 * ext - 0.1; P.fl2 = D + 0.2 * ext; P.bl1 = D + 0.75 * ext; P.bl2 = D + 0.65 * ext;
  if (M.ram) { P.ba1 = 0.15; P.ba2 = -0.5; }
}
function drawGuardShield(ctx, hand, lean, C, front) { // 长盾：竖着的一块，铁边，中间一颗金扣
  ctx.save(); ctx.translate(hand[0] + (front ? 4 : 0), hand[1] + 6); ctx.rotate(lean * 0.6);
  const w = front ? 11 : 9, h = 48;
  ctx.fillStyle = "#6f6a62"; ctx.strokeStyle = C.blade || "#d9dde4"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 4); ctx.quadraticCurveTo(0, -h / 2 - 3, w / 2, -h / 2 + 4); ctx.lineTo(w / 2, h / 2 - 8); ctx.quadraticCurveTo(0, h / 2 + 4, -w / 2, h / 2 - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.glow || "#ffe3a0"; ctx.beginPath(); ctx.arc(0, -2, 2.8, 0, 7); ctx.fill();
  ctx.restore();
}
function flair(P, s, rig, knight) {
  const t = s.t || 0, an = s.anim || 0, M = s.M;
  const ph3 = (a0, a1, T) => t < a0 ? [0, easeOut(clamp(t / Math.max(0.01, a0), 0, 1))] : t < a1 ? [1, easeIn(clamp((t - a0) / Math.max(0.01, a1 - a0), 0, 1))] : [2, easeIO(clamp((t - a1) / Math.max(0.01, T - a1), 0, 1))];
  // 忍斗：站着照旧举剑对着对手；往前冲 = 忍者跑，往后退 = 低架势滑步
  if (s.belt && s.st === "idle") return;
  if ((s.char || {}).unarmed && s.st === "idle") return; /* 剧情里没拿武器的人：站着就是普通站姿，不摆架势 */
  const fwd = (s.vx || 0) > 20, back = (s.vx || 0) < -20;
  if (s.st === "run" && back) { // 后退：不转身，压低架势一步一步滑
    const ph = an * 10, sn = Math.sin(ph);
    P.fl1 = D - 0.5 + 0.22 * sn; P.fl2 = D + 0.15 + 0.2 * Math.max(0, -sn); P.bl1 = D + 0.5 + 0.22 * sn; P.bl2 = D + 0.45 + 0.25 * Math.max(0, sn);
    P.y = 5 + Math.abs(sn) * 1.5; P.lean = -0.06; P.head = 0.05;
    if (knight) { P.fa1 = 0.75; P.fa2 = 0.2; P.wpn = -1.3; } else { P.fa1 = 0.55; P.fa2 = -0.35; P.ba1 = D + 0.55; P.ba2 = D + 0.2; P.wpn = -1.2; }
    return;
  }
  // 战斗站姿：腿分开、微蹲，剑举在身前
  if (s.st === "idle") {
    const b = Math.sin(an * 3);
    P.fl1 = D - 0.42; P.fl2 = D + 0.12; P.bl1 = D + 0.45; P.bl2 = D + 0.38; P.y += 3 + b * 0.8;
    if (knight) { P.fa1 = 0.75; P.fa2 = 0.2; P.ba1 = 0.95; P.ba2 = 0.3; P.wpn = -1.3 + b * 0.02; P.lean = 0.04; } // 剑竖在身前，双手放松握着
    else { P.fa1 = 0.55; P.fa2 = -0.35; P.ba1 = D + 0.55; P.ba2 = D + 0.2; P.wpn = -0.75 + b * 0.04; P.lean = 0.1; }
    if (!knight && (s.char || {}).id === "lenie") { // 也是放松地竖着握，只是握不稳：剑尖一直小幅晃
      P.wpn = -1.2 + Math.sin(an * 2.7) * 0.07 + Math.sin(an * 6.1) * 0.03; P.lean = 0.05;
    }
  }
  // 忍者跑：身子前倾，手和剑往后拖（骑士照旧大步跑）
  if (s.st === "run" && !knight && fwd) {
    const ph = an * 15, sn = Math.sin(ph), cs = Math.cos(ph);
    const leg = (p) => { const s2 = Math.sin(p), c2 = Math.cos(p); const th = D - 0.95 * s2 - 0.15; return [th, th + 0.35 + 1.45 * Math.max(0, c2)]; };
    [P.fl1, P.fl2] = leg(ph); [P.bl1, P.bl2] = leg(ph + PI);
    P.lean = 0.62; P.head = -0.5; P.y = -Math.abs(cs) * 4 + 4;
    P.fa1 = PI - 0.55 + sn * 0.08; P.fa2 = PI - 0.25; P.ba1 = PI - 0.4 - sn * 0.08; P.ba2 = PI - 0.15; P.wpn = PI - 0.18;
  }
  if (s.st === "run" && knight && fwd) { // 重甲冲锋：大步、身子压前，双手握剑斜指前下方
    const ph = an * 11, sn = Math.sin(ph), cs = Math.cos(ph);
    const leg = (q) => { const s2 = Math.sin(q), c2 = Math.cos(q); const th = D - 0.85 * s2 - 0.1; return [th, th + 0.3 + 1.2 * Math.max(0, c2)]; };
    [P.fl1, P.fl2] = leg(ph); [P.bl1, P.bl2] = leg(ph + PI);
    P.lean = 0.34; P.head = -0.25; P.y = -Math.abs(cs) * 5 + 5 + Math.max(0, -sn) * 1.5;
    P.fa1 = 1.0 + sn * 0.06; P.fa2 = 0.45; P.wpn = 0.5 + sn * 0.05;
  }
  // 二段跳：空翻一圈
  if (rig) {
    const j = s.jumps || 0;
    if (j >= 2 && (rig.lastJ || 0) < 2 && s.st === "jump") rig.flipT = 0.0001;
    rig.lastJ = j; if (s.ground) rig.flipT = 0;
    if (rig.flipT > 0) {
      rig.flipT += s.dt || 1 / 60;
      const k = clamp(rig.flipT / (knight ? 0.55 : 0.42), 0, 1);
      if (s.st === "jump" && k < 1) {
        P.rot = (knight ? -1 : 1) * PI * 2 * easeOut(k); // 骑士往后翻
        P.fl1 = D - 1.35; P.fl2 = D + 1.25; P.bl1 = D - 1.1; P.bl2 = D + 1.35; P.fa1 = 0.2; P.fa2 = 1.2; P.ba1 = 0.5; P.ba2 = 1.4; P.wpn = 1.1; P.lean = 0.3;
      } else rig.flipT = 0;
    }
  }
  // 冲刺闪避：贴地拉成一条线
  if (s.st === "dodge" && (s.vy || 0) > -150) { P.lean = 0.85; P.y = 12; P.fl1 = 0.15; P.fl2 = 0.5; P.bl1 = PI - 0.3; P.bl2 = PI - 0.15; P.fa1 = PI - 0.35; P.fa2 = PI - 0.2; P.wpn = PI - 0.1; P.head = -0.55; }
  // 落地：深蹲缓冲
  if (s.st === "land") { const k = 1 - clamp(t / 0.25, 0, 1); P.y += 6 * k; P.fl1 = D - 1.2 * k - 0.1; P.fl2 = D + 1.0 * k; P.bl1 = D + 0.9 * k + 0.1; P.bl2 = D + 1.5 * k; P.fa1 = -0.3 * k + 0.5; P.ba1 = PI + 0.4 * k - 0.4; }
  // ---------- 出招 ----------
  if (s.st === "skill" && !knight) { // 大招：蹲下蓄力 → 跳起来往上挑
    const [p, k] = ph3(0.08, 0.22, 0.5);
    if (p === 0) { P.y += 10 * k; P.lean = 0.45 * k; P.fl1 = D - 1.0; P.fl2 = D + 0.9; P.bl1 = D + 0.9; P.bl2 = D + 1.3; }
    else if (p === 1) { P.y += 10 - 34 * k; P.lean = 0.45 - 0.7 * k; P.fl1 = D - 0.4; P.fl2 = D + 0.6; P.bl1 = D + 0.6; P.bl2 = D + 1.1; }
    else { P.y += -24 * (1 - k); P.lean = -0.25 * (1 - k); }
  }
  if (s.st !== "attack" || !M) return;
  const mv = s.move, T = M.t, a0 = M.a0, a1 = M.a1, [p, k] = ph3(a0, a1, T);
  if (!knight && (s.char || {}).id === "lenie" && p === 2 && mv !== "dash") P.wpn += Math.sin(k * PI * 3) * 0.28 * (1 - k); // 收不住：砍完剑晃两下才稳住
  const lunge = (dist, depth) => { // 往前冲一大步：前腿弓、后腿蹬直
    const w = p === 0 ? -0.25 * k : p === 1 ? -0.25 + 1.25 * k : 1 - k;
    P.x += dist * w; P.y += depth * Math.max(0, w);
    if (w > 0) { P.fl1 = D - 1.05 * w; P.fl2 = D + 0.25 * w; P.bl1 = D + 0.95 * w; P.bl2 = D + 0.85 * w; P.lean += 0.25 * w; }
  };
  if (knight) { // 塞连斯：沉重的踏步劈砍
    if (mv === "heavy" && M.multi) lunge(10, 5);
    else if (mv === "heavy" || mv === "l3") { // 双手举过头 → 跳起来往下砸
      if (p === 0) { P.y -= 8 * k; P.lean = -0.25 * k; }
      else if (p === 1) { P.y += -8 + 16 * k; P.lean = -0.25 + 0.85 * k; P.x += 10 * k; P.fl1 = D - 1.1; P.fl2 = D + 0.3; P.bl1 = D + 1.0; P.bl2 = D + 0.9; }
      else { P.y += 8 * (1 - k); P.lean = 0.6 * (1 - k) + P.lean * k; P.x += 10 * (1 - k); }
    } else lunge(8, 4);
    return;
  }
  switch (mv) {
    case "l1": lunge(14, 6); break; // 冲步横斩
    case "l2": { // 反手上撩：身子往后仰，后腿踢起
      if (p === 0) { P.y += 6 * k; P.lean = 0.3 * k; }
      else if (p === 1) { P.y += 6 - 14 * k; P.lean = 0.3 - 0.6 * k; P.x += 8 * k; P.bl1 = D + 1.3 * k; P.bl2 = D + 1.6 * k; P.fl1 = D - 0.2; }
      else { P.y += -8 * (1 - k); P.lean = -0.3 * (1 - k); P.x += 8 * (1 - k); }
      break;
    }
    case "l3": case "l4": { // 跃起回旋斩：跳起来整个人转一圈
      if (p === 0) { P.y += 6 * k; P.lean = 0.35 * k; P.fl1 = D - 0.9; P.fl2 = D + 0.8; }
      else { const kk = p === 1 ? k * 0.7 : 0.7 + 0.3 * k, h = Math.sin(kk * PI);
        P.y -= 26 * h; P.rot = PI * 2 * easeOut(kk); P.x += 10 * h;
        P.fl1 = D - 1.2 * h; P.fl2 = D + 1.1 * h; P.bl1 = D - 0.6 * h; P.bl2 = D + 1.3 * h; }
      break;
    }
    case "heavy": { // 跳劈：蹲 → 高高跃起举剑 → 一刀劈到地上，深蹲收招
      if (p === 0) { P.y += 10 * k - 0; P.lean = 0.4 * k; P.fl1 = D - 1.1 * k; P.fl2 = D + 1.0 * k; P.bl1 = D + 1.0 * k; P.bl2 = D + 1.4 * k; if (k > 0.6) { const u = (k - 0.6) / 0.4; P.y -= 40 * u; P.lean = 0.4 - 0.7 * u; P.fl1 = D - 1.3; P.fl2 = D + 1.2; P.bl1 = D - 0.5; P.bl2 = D + 1.2; } }
      else if (p === 1) { P.y += -30 + 42 * k; P.lean = -0.3 + 1.0 * k; P.x += 16 * k; P.fl1 = D - 1.15; P.fl2 = D + 0.25; P.bl1 = D + 1.0; P.bl2 = D + 0.9; }
      else { P.y += 12 * (1 - k); P.lean = 0.7 * (1 - k) + P.lean * k; P.x += 16 * (1 - k); P.fl1 = lerp(D - 1.15, P.fl1, k); P.bl1 = lerp(D + 1.0, P.bl1, k); }
      break;
    }
    case "dash": { // 冲刺斩：拔刀式，剑从身后一下甩到身前
      const kk = clamp(t / Math.max(0.05, T * 0.6), 0, 1);
      P.lean = 0.8; P.y += 10; P.wpn = lerp(PI - 0.3, -0.2, easeIn(kk)); P.fa1 = P.wpn - 0.2; P.fa2 = P.wpn - 0.05; P.head = -0.5;
      P.fl1 = 0.2; P.fl2 = 0.55; P.bl1 = PI - 0.35; P.bl2 = PI - 0.2;
      P.smear = kk > 0.1 ? { from: PI - 0.3, to: P.wpn, k: 1 - Math.max(0, kk - 0.8) * 5 } : null;
      break;
    }
  }
}

// 两节手臂反解：从肩膀 S 伸到目标 T，返回 [大臂角, 小臂角]；手肘朝下弯
function ik2(S, T, l1, l2, strict) {
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
  if (d < 1e-3 || (strict && d > (l1 + l2) * 1.08)) return null;
  const dd = Math.min(d, l1 + l2 - 0.01), a = Math.atan2(dy, dx);
  const c = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1), al = Math.acos(c);
  const pick = (sg) => { const u = a + sg * al, e = [S[0] + Math.cos(u) * l1, S[1] + Math.sin(u) * l1]; return [u, Math.atan2(T[1] - e[1], T[0] - e[0]), e[1]]; };
  const A = pick(1), B = pick(-1);
  const r = A[2] >= B[2] ? A : B; return [r[0], r[1]];
}

// 两节手臂反解，两个解都给（手肘在两边）；够不着返回 null
function ik2all(S, T, l1, l2) {
  const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
  if (d < 1e-3 || d > (l1 + l2) * 1.02) return null;
  const dd = Math.min(d, l1 + l2 - 0.01), a = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
  return [1, -1].map((sg) => { const u = a + sg * al, e = [S[0] + Math.cos(u) * l1, S[1] + Math.sin(u) * l1]; return [u, Math.atan2(T[1] - e[1], T[0] - e[0])]; });
}

// ---------- 逐帧动画 ----------
// 站姿 / 跑 / 后退 / 跳 / 二段跳空翻 / 闪避 / 普攻一二三 / 重击 / 冲刺斩 / 空中攻击 / 空中蓄力 / 空中放剑气 / 下砸落地 / 地上蓄力 / 破魔斩 / 大招破魔 / 受伤 / 被击飞 / 眩晕 / 倒地 有手绘帧；
// 下砸 / 下砸落地 / 眩晕 / 倒地 / 被击飞 也都有了；没有帧的状态返回 false，退回代码画的小人
/* 塞连斯（2026-12-11）：站姿 跑 跳 空翻 落地 闪避 三连斩 回旋重击 空中攻击 下砸 下砸落地 大招 受伤 眩晕 倒地；没有后退 / 蓄力 / 被击飞表，后退用跑步倒放，被击飞用受伤 */
// 出招按原来的时间换帧：起手 0→i0，出手 i0→i1，收招 i1→最后一帧，所以判定时间不变
const KEY = { l1: [2, 3], l2: [2, 4], l3: [1, 6], l4: [1, 6], heavy: [4, 5], dash: [1, 3], skill: [1, 5], air: [2, 4] };
const BAKED = new Set(["l1", "l2", "l3", "dash", "heavy", "skill", "wave", "hurt", "charge", "air", "airwave", "slam", "launch", "stun", "plunge"]); // 这些图里已经画了特效，不再叠代码特效
function phaseFrame(t, a0, a1, T, n, i0, i1) {
  let f;
  if (t < a0) f = (t / Math.max(0.01, a0)) * i0;
  else if (t < a1) f = i0 + ((t - a0) / Math.max(0.01, a1 - a0)) * (i1 - i0);
  else f = i1 + ((t - a1) / Math.max(0.01, T - a1)) * (n - 1 - i1);
  return Math.max(0, Math.min(n - 1, Math.floor(f)));
}
function drawAnim(ctx, s, P, ch, rig, C) {
  const t = s.t || 0, an = s.anim || 0, M = s.M;
  let act = null, i = 0, n = 0;
  const pick = (a) => { const A = animOf(ch.id, a); if (A) { act = a; n = A.m.n; } return A; };
  let A = null;
  preloadAnim(ch.id);
  const R = rig || {};
  const dt = R.lastAn != null ? clamp(an - R.lastAn, 0, 0.1) : 1 / 60; R.lastAn = an; /* 用 anim 走过的时间算：训练场慢放时也跟着慢 */
  if (s.st === "hurt" && (R.pst !== "hurt" || t < (R.hT || 0))) R.launch = (s.vy || 0) < -220; /* 刚挨打：往上飞得快 = 被击飞 */
  if (s.st === "hurt") R.hT = t;
  if (R.pst === "aim" && R.pAir && s.st === "jump") R.awT = 1e-4; /* 空中蓄力松手：放剑气 */
  if (s.st !== "jump") R.awT = 0; else if (R.awT > 0) R.awT += dt;
  if (s.st === "land" && R.pst !== "land") R.slamT = 1e-4; /* 下砸落地：跪地 → 站起来，落地后摇结束了也接着播完 */
  if (s.st !== "land" && s.st !== "idle") R.slamT = 0; else if (R.slamT > 0) R.slamT += dt;
  R.pst = s.st; R.pAir = !s.ground;
  if (rig) { if ((rig.landT || 0) > 0.12 && !rig.dustOn) { rig.dustT = 0.36; rig.dustOn = true; } if (!(rig.landT > 0)) rig.dustOn = false; rig.dustT = Math.max(0, (rig.dustT || 0) - (s.dt || 1 / 60)); }
  const LG = ((animOf(ch.id, "launch") || {}).m || {}).lg; /* 被击飞表没有空翻帧（塞连斯）：落地后按落地时间播 摔地 → 躺 → 爬起，爬起后不再播落地尘土 */
  if (s.st === "hurt" && R.launch && s.ground) R.lgT = (R.lgT || 0) + dt; else if (s.st === "idle" && R.lgT > 0) R.lgT += dt; /* 挨打结束了也把躺、爬起播完 */ else R.lgT = 0;
  if (LG && rig && R.lgT > 0) rig.dustT = 0;
  const UT = ((animOf(ch.id, "skill") || {}).m || {}).ut || 0.6; /* 大招画面播多久：塞连斯的举剑劈下慢一点 */
  if ((s.st === "land" || s.st === "idle") && R.slamT > 0 && R.slamT < 0.45 && (A = pick("slam"))) { const f0 = A.m.f0 ?? 1; i = Math.min(n - 1, f0 + Math.floor(R.slamT / 0.45 * (n - f0))); } // 下砸落地：剑插地上、跪下、站起
  else if (LG && s.st === "idle" && R.lgT > 0 && R.lgT < 0.5 && (A = pick("launch"))) i = R.lgT < 0.1 ? 3 : R.lgT < 0.28 ? 4 : 5; // 被击飞落地：摔地 → 躺 → 爬起
  else if ((s.st === "idle" || s.st === "skill" || (ch.id === "selians" && (s.st === "run" || s.st === "jump"))) && s.ult != null && s.ult >= 0 && s.ult < UT && (A = pick("skill"))) i = phaseFrame(s.ult, ch.id === "selians" ? 0.25 : 0.05 * UT / 0.6, ch.id === "selians" ? OATH_IMPACT_AT : 0.25 * UT / 0.6, UT, n, ...(A.m.k || KEY.skill)); // 大招破魔：跪地插剑，光环冲击波（放出去那一刻起播，动了就停）
  else if (s.st === "idle" && s.pend && s.ground && (A = pick("charge"))) i = Math.floor(an * 10) % n; // 按住大招还没松手：蹲下蓄力，光圈循环
  else if (s.st === "idle" && rig && rig.dustT > 0 && (A = pick("land"))) i = Math.min(n - 1, 1 + Math.floor((0.36 - rig.dustT) / 0.36 * (n - 1))); // 落地：脚下喷尘土
  else if (s.st === "idle" && (A = pick("idle"))) i = Math.floor(an * 6) % n;
  else if (s.st === "run" && (s.vx || 0) < -20 && (A = pick("back"))) i = Math.floor(an * 9) % n; // 往后退（忍斗面朝对手倒退）：举剑小步后撤
  else if (s.st === "run" && (A = pick("run"))) { i = Math.floor(an * 14) % n; if ((s.vx || 0) < -20 && act === "run" && !animOf(ch.id, "back")) i = n - 1 - i; }
  else if (s.st === "dodge" && (A = pick("dodge"))) i = Math.min(n - 1, Math.floor(t / 0.3 * n));
  else if (s.st === "jump" && R.awT > 0 && R.awT < 0.36 && (A = pick("airwave"))) i = Math.min(n - 1, 1 + Math.floor(R.awT / 0.36 * (n - 1))); // 空中放剑气：挥剑 → 收剑
  else if (s.st === "jump" && rig && rig.flipT > 0 && (A = pick("flip"))) i = Math.min(n - 1, Math.floor(rig.flipT / 0.42 * n));
  else if (s.st === "jump" && (A = pick("jump"))) { const vy = s.vy || 0; i = vy < -450 ? 1 : vy < -120 ? 2 : vy < 120 ? 3 : 4; }
  else if (s.st === "plunge" && (A = pick("plunge"))) { const pw = A.m.pw || 0.2; /* 起手几帧播多久：塞连斯一下就把剑转朝下 */ i = t < pw ? Math.floor(t / pw * 4) : 4 + (Math.floor(an * 12) % 2); } // 下砸：剑朝下往下冲，越冲越快（后两帧循环）
  else if (s.st === "plunge" && (A = pick("heavy"))) i = 4;
  else if (s.st === "land" && (A = pick("heavy"))) i = Math.min(7, 5 + Math.floor(t / 0.12));
  else if (s.st === "aim" && s.ground && (A = pick("charge"))) i = Math.floor(an * 10) % n; // 地上按住大招：蹲下蓄力，光圈循环
  else if (s.st === "aim" && (A = pick("hover"))) i = Math.floor(an * 8) % n; // 空中蓄力：举剑悬停，剑上聚光
  else if (s.st === "aim" && (A = pick("heavy"))) i = 3;
  else if (s.st === "stun" && (A = pick("stun"))) i = Math.floor(an * 6) % n; // 眩晕：头上转星星，站不稳
  else if (s.st === "stun" && (A = pick("hurt"))) i = 3 + (Math.floor(an * 3) % 2);
  else if ((s.st === "ko" || s.st === "dead") && (A = pick("down"))) i = Math.min(n - 1, Math.floor(t / 0.7 * n)); // 倒地：跪下、剑掉地上、趴下
  else if ((s.st === "ko" || s.st === "dead") && (A = pick("hurt"))) i = 1;
  else if (s.st === "hurt" && R.launch && LG && (A = pick("launch"))) i = s.ground && R.lgT > 0 ? (R.lgT < 0.1 ? 3 : R.lgT < 0.28 ? 4 : 5) : Math.min(2, Math.floor(t / 0.12));
  else if (s.st === "hurt" && R.launch && (A = pick("launch"))) i = s.ground && t > 0.1 ? 4 + (t > 0.3 ? 1 : 0) : Math.min(3, Math.floor(t / 0.11)); // 被击飞：仰面飞出去、翻一圈、摔地上
  else if (s.st === "hurt" && (A = pick("hurt"))) i = Math.min(n - 1, Math.floor(t / 0.36 * n));
  else if (s.st === "skill" && s.quick && (A = pick("wave"))) i = Math.min(n - 1, Math.floor(t / 0.24 * n)); // 破魔斩：往前刺出新月剑气
  else if (s.st === "skill" && (A = pick("skill"))) i = phaseFrame(t, 0.05, 0.22, 0.5, n, ...(A.m.k || KEY.skill));
  else if (s.st === "attack" && M) {
    const mv = s.move;
    if (mv === "air" && (A = pick("air"))) i = phaseFrame(t, M.a0, M.a1, M.t, n, ...(A.m.k || KEY.air)); // 空中攻击：举剑 → 横扫一圈
    else {
      const name = mv === "air" ? "flip2" : mv === "l4" ? "l3" : mv; /* 塞连斯式三连重砍（M.multi）用他自己的回旋斩表；没有表的角色 pick 不到，照旧退回代码小人 */
      if (name && (A = pick(name))) i = name === "flip2" ? Math.min(n - 1, Math.floor(t / M.t * n)) : phaseFrame(t, M.a0, M.a1, M.t, n, ...(A.m.k || KEY[mv] || [1, n - 2]));
    }
  }
  if (!A && (A = pick("idle"))) i = Math.floor(an * 6) % n; /* 这个动作的图还没下完（或没画）：先用站姿帧顶着，不闪代码小人 */
  if (!A) return false;
  const m = A.m, u = m.u;
  /* 逐帧皮肤不再叠代码刀光：代码刀光按骨架角度画，对不上手绘帧里的剑（空中攻击借的是空翻帧，刀光会飘在旁边）。等 GPT 画好带特效的 #14 空中攻击再换上 */
  ctx.save(); ctx.imageSmoothingEnabled = true;
  if ((s.st === "ko" || s.st === "dead") && act === "hurt") { const k = s.st === "dead" ? 1 : clamp(t / 0.4, 0, 1); ctx.translate(0, -20); ctx.rotate(-1.45 * k * (2 - k)); ctx.translate(0, 20); } // 没有倒地帧时：整张受伤帧慢慢放倒（0.4 秒）
  else if (s.st === "aim" && act !== "charge") ctx.translate(0, Math.sin(an * 8) * 1.5); // 悬停时轻轻上下浮
  ctx.drawImage(A.img, i * m.fw, 0, m.fw, m.fh, -m.ax * u, -m.by * u + 1, m.fw * u, m.fh * u);
  ctx.restore(); void act;
  return true;
}
