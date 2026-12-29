import {drawEnsemble} from "./ensemble.js?v=1798573871";
import { drawSeliansMotion, loadSeliansMotion } from "./selians-motion.js?v=1798573871";
import { illustratedMotion, illustratedMotionFrame, preloadIllustratedMotion } from "./illustrated-motion.js?v=1798573871";
import { drawIllustratedRun } from "./illustrated-run.js?v=1798573871";
import { ILLUSTRATED_SPRITES } from "./illustrated-sprites.js?v=1798573871";

export const ILLUSTRATED_LOOKS = {
  chenluo: "沙金斗篷、金边书和菱晶短杖，拆解时伸手摄取金光",
  tengxi: "叶饰发髻、绿披风和藤杖，满风势时踩云滑行",
  lenie: "蓝底金边短外套、皮革挎包和蓝宝石长剑",
  weijie: "蓝灰风衣、长围巾和细剑，一次出剑闪出三段冷光",
  selians: "全罩铁盔、暗红破披风和双手重剑",
  ximeng: "苔绿猎装、木弓和背箭袋",
  xiancai: "紫灰兜帽里垂下的长发、短披肩、两层裙摆、匕首和随身笔记",
  yanxin: "岩片肩甲、赭色腰布和宽刃石剑"
};

const AIR_ATTACK_LEAN = {
  lenie: .15, weijie: .045, selians: .13, ximeng: .025, xiancai: .07, yanxin: .1
};
const DODGE_TRAIL_SPACING = {
  lenie: 9, weijie: 12, selians: 7, ximeng: 14, xiancai: 17, yanxin: 7
};

const textures = new Map();
const clamp = (n) => Math.max(0, Math.min(1, n));

// One atlas shared by previews, local fighters and replays. Fall back to
// the original poses while the sheet loads or if the request fails.
let seliansCombo;
function preloadCombo() {
  if (seliansCombo || typeof Image === "undefined") return;
  seliansCombo = new Image();
  seliansCombo.src = new URL("./art/illustrated/selians-combo.webp?v=1798523014", import.meta.url).href;
}

function drawSeliansCombo(ctx, s) {
  preloadCombo();
  if (!seliansCombo?.complete || seliansCombo.naturalWidth !== 2560) return false;
  // Anchor each contact to the actual move clock, including slow motion.
  const [first, second, third] = s.M.hits;
  const t = s.t || 0;
  const frame = t < first ? 9 * clamp(t / first)
    : t < second ? 9 + 12 * (t - first) / (second - first)
    : t < third ? 21 + 12 * (t - second) / (third - second)
    : 33 + 19 * clamp((t - third) / (s.M.t - third));
  const i = Math.floor(frame + 1e-6);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  // Source cell represents 390 x 332 art units, feet at (160, 306).
  ctx.drawImage(seliansCombo, i % 8 * 320, Math.floor(i / 8) * 272,
    320, 272, -80, -153, 195, 166);
  ctx.restore();
  return true;
}

export function loadIllustrated(id) {
  if (!ILLUSTRATED_SPRITES[id] || typeof Image === "undefined") return Promise.resolve(null);
  if (!textures.has(id)) {
    const image = new Image();
    const ready = new Promise((resolve) => {
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
    });
    textures.set(id, { image, ready });
    const version = id === "weijie" ? 2 : 1, girl = id === "xiancai"; /* 闲材只要一张头（illustrated-jump.js 的 hoodedHead），身子全是画的，旧的整身图不用了 */
    image.src = new URL(`./art/illustrated/${girl ? "xiancai-head" : id}.webp?v=${version}`, import.meta.url).href;
    if (!girl) preloadIllustratedMotion(id);
    if (id === "selians") { preloadCombo(); loadSeliansMotion(); }
  }
  return textures.get(id).ready;
}

function attackPose(t, start, end, total) {
  if (t < start) return "wind";
  if (t < end + (total - end) * .45) return "strike";
  return "idle";
}

function spriteAt(s) {
  const { st, M, t = 0, anim = 0, vy = 0, vx = 0, ult } = s;
  if (st === "attack" && M) {
    const hits = M.multi && !M.noLunge ? M.hits : null;
    if (hits?.length && t < M.a1) {
      const next = hits.findIndex((at) => at > t);
      const last = next === -1 ? hits.at(-1) : hits[next - 1];
      return last != null && t - last < (M.win ?? .09) ? "strike" : "wind";
    }
    return attackPose(t, M.a0, M.a1, M.t);
  }
  if (s.char.id === "selians" && ult != null && ult >= .12 && ult < .83 &&
      ["idle", "skill", "run", "jump"].includes(st)) {
    return attackPose(ult, .49, .65, .83);
  }
  switch (st) {
    case "aim": return "wind";
    case "skill": return attackPose(t, .10, .26, .50);
    case "run": {
      const phase = Math.sin(anim * (vx < -20 ? -15 : 15));
      return phase < 0 ? "runFar" : "runNear";
    }
    case "jump": return vy < -110 ? "runNear" : "runFar";
    case "dodge": return t < .05 ? "wind" : vx < -20 ? "runFar" : "runNear";
    case "plunge": return "strike";
    case "land": return t < .13 ? "strike" : "wind";
    case "emerge": return t < .05 ? "wind" : "strike";
    default: return "idle";
  }
}

function swingLight(ctx, x, y, k, color, low) {
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 9;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x - 24, y - (low ? 32 : 15));
  ctx.quadraticCurveTo(x + 17, y - 23, x, y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#f8fcff";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 17);
  ctx.quadraticCurveTo(x + 8, y - 8, x, y);
  ctx.stroke();
  ctx.restore();
}

function tripleImpact(ctx, x, y, s) {
  const at = s.M.hits.findLast((hit) => hit <= s.t);
  if (at == null) return;
  const age = (s.t - at) / Math.min(s.M.win ?? .055, .08);
  if (age >= 1) return;
  const beat = s.M.hits.indexOf(at);
  const radius = (7 + beat * 2) * (.7 + age * .6);
  x += 4 + beat * 3;
  ctx.save();
  ctx.globalAlpha *= 1 - age;
  ctx.fillStyle = "#f4fbff";
  ctx.shadowColor = "#86ccff";
  ctx.shadowBlur = 11;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const r = radius * (i % 2 ? .19 : 1);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawIllustrated(ctx, s, p, colors, rig) {
  const id = s.char.id;
  if (id === "selians" && s.st === "attack" && s.move === "heavy" &&
      s.M?.multi && s.M.hits?.length === 3 && drawSeliansCombo(ctx, s)) return true;
  if (id === "selians" && drawSeliansMotion(ctx, s, rig)) return true;
  if (id !== "selians") {
    loadIllustrated(id);
    if (drawEnsemble(ctx,s,textures.get(id)?.image,rig)) return true;
    if (id === "xiancai") return drawEnsemble(ctx, { ...s, st: "idle" }, textures.get(id)?.image, rig);
  }
  const airAttack = s.st === "attack" && s.move === "air";
  const pose = spriteAt(s);
  const key = airAttack && !s.ground && pose === "idle"
    ? (s.vy < -110 ? "runNear" : "runFar") : pose;
  const motion = illustratedMotion(s, key, rig);
  const detail = illustratedMotionFrame(id, motion);
  if (!detail && (key === "runNear" || key === "runFar") && s.st === "run" && drawIllustratedRun(ctx, s, rig)) return true;
  loadIllustrated(id);
  const img = detail?.image || textures.get(id)?.image;
  if (!img?.complete || !img.naturalWidth) return false;
  const [sx, sy, w, h, ax, tipY, drop = 0] = detail?.frame || ILLUSTRATED_SPRITES[id][key];
  const x = -ax / 2, y = -h / 2 + drop;
  const t = s.t || 0;
  const st = s.st;
  const bow = s.char.weapon === "bow";
  const dodgeVertical = s.dodgeVertical ?? (Math.abs(s.vy) > 130 ? Math.sign(s.vy) : 0);
  const draw = () => {
    ctx.save();
    if (detail && motion === "dashBack" && s.dodgeBack && !s.belt) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, w, h, x, y, w / 2, h / 2);
    ctx.restore();
  };
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (st === "dodge" && (!detail || ["dashGo", "dashBack", "dodgeUp", "dodgeDown"].includes(motion))) {
    const back = s.vx < -20 ? 1 : -1;
    const spacing = DODGE_TRAIL_SPACING[id] || 13;
    ctx.save();
    for (let i = 2; i > 0; i--) {
      ctx.save(); ctx.globalAlpha *= .13 / i;
      ctx.translate(dodgeVertical ? 0 : i * back * spacing, -i * dodgeVertical * 12);
      draw(); ctx.restore();
    }
    ctx.restore();
  }
  if (bow && s.lookBack) ctx.scale(-1, 1);
  // The hand-painted strike already includes a full-body pose. Keep it upright
  // instead of applying the procedural air-attack spin to the entire image.
  const airLean = airAttack && s.M && !s.ground
    ? (AIR_ATTACK_LEAN[id] ?? .16) * Math.sin(Math.PI * clamp(t / Math.max(.01, s.M.t))) : 0;
  const dashAngle = st === "dodge" ? dodgeVertical * .56 : 0;
  const tilt = detail ? airLean
    : airAttack ? airLean : dashAngle || (st === "run" && s.vx < -20 ? -.13
    : st === "hurt" || st === "stun" ? p.lean
    : p.rot || (st === "plunge" ? .24 : 0));
  if (!detail && (st === "ko" || st === "dead")) {
    const k = clamp(t / .25);
    ctx.translate(0, -10 * k); ctx.rotate(-1.45 * k); ctx.translate(0, 5 * k);
  } else if (tilt) {
    ctx.translate(0, -35); ctx.rotate(tilt); ctx.translate(0, 35);
  }
  const bob = !detail && st === "idle" && key === "idle" ? (Math.sin(s.anim * 4) + 1) * .009
    : !detail && st === "run" ? -Math.abs(Math.cos(s.anim * 15)) * .024 : 0;
  ctx.scale(1, (!detail && st === "land" ? 1 - .13 * (1 - clamp(t / .22)) : 1) + bob);
  draw();
  const striking = detail ? ["altStrike", "airStrike", "heavyStrike"].includes(motion) : key === "strike";
  if (st === "attack" && s.M && striking && !bow) {
    const tx = x + w / 2 - 2, ty = y + tipY / 2;
    if (s.M.multi && s.M.noLunge && s.M.hits) tripleImpact(ctx, tx, ty, s);
    else {
      const last = s.M.hits?.findLast((hit) => hit <= t) ?? s.M.a0;
      const life = 1 - clamp((t - last) / .15);
      const color = id === "selians" ? "#b5eaff" : colors.glow;
      if (id === "xiancai") {
        ctx.save();
        ctx.globalAlpha *= life;
        ctx.strokeStyle = color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(tx - 12, ty + 1); ctx.lineTo(tx + 17, ty - 1); ctx.stroke();
        ctx.restore();
      } else swingLight(ctx, tx, ty, life, color, ty > -18);
      if (id === "yanxin" && s.ground && (s.move === "heavy" || s.empowered) && life > 0) {
        const radius = 8 + 27 * (1 - life);
        ctx.save();
        ctx.globalAlpha *= life;
        ctx.strokeStyle = color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(tx, -2, radius, 2 + radius * .11, 0, 0, 2 * Math.PI); ctx.stroke();
        ctx.restore();
      }
    }
  }
  ctx.restore();
  return true;
}
