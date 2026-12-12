import { drawIllustratedRun } from "./illustrated-run.js?v=20261212-run-cycle";
import { ILLUSTRATED_SPRITES } from "./illustrated-sprites.js?v=20261212-run-cycle";

export const ILLUSTRATED_LOOKS = {
  lenie: "蓝底金边短外套、皮革挎包和蓝宝石长剑",
  weijie: "蓝灰风衣、长围巾和细剑，一次出剑闪出三段冷光",
  selians: "全罩铁盔、暗红破披风和双手重剑",
  ximeng: "苔绿猎装、木弓和背箭袋",
  xiancai: "紫灰兜帽、面罩、匕首和随身笔记",
  yanxin: "岩片肩甲、赭色腰布和宽刃石剑"
};

const textures = new Map();
const clamp = (n) => Math.max(0, Math.min(1, n));

export function loadIllustrated(id) {
  if (!ILLUSTRATED_SPRITES[id] || typeof Image === "undefined") return Promise.resolve(null);
  if (!textures.has(id)) {
    const image = new Image();
    const ready = new Promise((resolve) => {
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
    });
    textures.set(id, { image, ready });
    const version = id === "weijie" ? 2 : 1;
    image.src = new URL(`./art/illustrated/${id}.webp?v=${version}`, import.meta.url).href;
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
  const key = spriteAt(s);
  if ((key === "runNear" || key === "runFar") && s.st === "run" && drawIllustratedRun(ctx, s, rig)) return true;
  loadIllustrated(id);
  const img = textures.get(id)?.image;
  if (!img?.complete || !img.naturalWidth) return false;
  const [sx, sy, w, h, ax, tipY] = ILLUSTRATED_SPRITES[id][key];
  const x = -ax / 2, y = -h / 2;
  const t = s.t || 0;
  const st = s.st;
  const bow = s.char.weapon === "bow";
  const draw = () => ctx.drawImage(img, sx, sy, w, h, x, y, w / 2, h / 2);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (st === "dodge") {
    const back = s.vx < -20 ? 1 : -1;
    ctx.save();
    for (let i = 2; i > 0; i--) {
      ctx.save(); ctx.globalAlpha *= .13 / i;
      ctx.translate(Math.abs(s.vy) > 150 ? 0 : i * back * 13, Math.abs(s.vy) > 150 ? i * Math.sign(-s.vy) * 12 : 0);
      draw(); ctx.restore();
    }
    ctx.restore();
  }
  if (bow && s.lookBack) ctx.scale(-1, 1);
  const tilt = st === "run" && s.vx < -20 ? -.13
    : st === "hurt" || st === "stun" ? p.lean
    : p.rot || (st === "plunge" ? .24 : 0);
  if (st === "ko" || st === "dead") {
    const k = clamp(t / .25);
    ctx.translate(0, -10 * k); ctx.rotate(-1.45 * k); ctx.translate(0, 5 * k);
  } else if (tilt) {
    ctx.translate(0, -35); ctx.rotate(tilt); ctx.translate(0, 35);
  }
  const bob = st === "idle" && key === "idle" ? (Math.sin(s.anim * 4) + 1) * .009
    : st === "run" ? -Math.abs(Math.cos(s.anim * 15)) * .024 : 0;
  ctx.scale(1, (st === "land" ? 1 - .13 * (1 - clamp(t / .22)) : 1) + bob);
  draw();
  if (st === "attack" && s.M && key === "strike" && !bow) {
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
      if (id === "yanxin" && s.ground && s.move === "heavy" && life > 0) {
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
