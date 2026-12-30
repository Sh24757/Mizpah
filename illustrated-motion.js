import { ILLUSTRATED_MOTION_FRAMES } from "./illustrated-motion-frames.js?v=1798648159";

const sheets = new Map();
const CAST = {
  lenie: [0, .28, .52], weijie: [.14, .38, .58], selians: [.49, .66, .83],
  xiancai: [0, .32, .54], yanxin: [.2, 1.74, 2]
};
const MOBILE_STATES = ["idle", "run", "jump"];
const DODGE_POSES = {
  lenie: [.08, .23], weijie: [.055, .25], selians: [.10, .28],
  ximeng: [.06, .24], xiancai: [.035, .23], yanxin: [.09, .28]
};

function airPose(s) {
  const { jumps = 0, vy = 0 } = s;
  if (jumps >= 2 && vy < -(s.char.stats?.jump || 520) * .52) return "jumpExtra";
  return vy < -190 ? "jumpUp" : vy > 165 ? "jumpDown" : "jumpPeak";
}

export function illustratedMotion(s, basePose, rig) {
  const { char, st, t = 0, M, ult, vy = 0, ground, move } = s;
  if (!ILLUSTRATED_MOTION_FRAMES[char.id]) return null;

  if (st === "attack" && M) {
    if (move === "air") {
      if (t < M.a0) return "airWind";
      if (t <= M.a1) return "airStrike";
      return ground ? null : "airRecover";
    }
    if (move === "heavy" || s.empowered || (M.multi && !M.noLunge && !M.twin && M.hits?.length)) {
      if (t > M.a1) return "heavyRecover";
      if (basePose !== "strike") return "heavyWind";
      const hit = M.hits?.findLastIndex(at => t >= at);
      return M.multi && !M.noLunge && hit % 2 === 1 ? "altStrike" : "heavyStrike";
    }
    if (move === "l2") {
      if (t < M.a0) return "attackReady";
      if (t <= M.a1) return "altStrike";
      return ILLUSTRATED_MOTION_FRAMES[char.id].attackRecover ? "attackRecover" : null;
    }
    if (t > M.a1 && ILLUSTRATED_MOTION_FRAMES[char.id].attackRecover) return "attackRecover";
    return null;
  }

  if (st === "ko" || st === "dead") {
    if (ground === false) return "launch";
    return t < .13 ? "hurt" : t < .24 ? "launch" : "down";
  }
  if (st === "stun") return "hurt";
  if (st === "hurt") {
    if (ground === false && Math.abs(vy) > 110) return "launch";
    return ground && t > .18 ? "rise" : "hurt";
  }
  if (st === "dodge") {
    const [start, settle] = DODGE_POSES[char.id] || [.065, .25];
    if (t < start) return "dashSet";
    if (t >= settle) return "rise";
    const vertical = s.dodgeVertical ?? (Math.abs(vy) > 130 ? Math.sign(vy) : 0);
    if (vertical < 0) return "dodgeUp";
    if (vertical > 0) return "dodgeDown";
    return (s.dodgeBack || s.vx < -20) && ILLUSTRATED_MOTION_FRAMES[char.id].dashBack ? "dashBack" : "dashGo";
  }
  if (st === "plunge") return "plunge";
  if (st === "land") return t < .14 ? "land" : "rise";
  if (st === "burrow") return "heavyWind";
  if (st === "emerge") return t < .06 ? "rise" : t < .20 ? "heavyStrike" : "heavyRecover";
  if (st === "aim") return ground ? "castSet" : "jumpPeak";
  if (st === "skill") {
    if (s.quick) return t < .1 ? null : t < .23 ? "altStrike" : null; // 和剑气同一刻出手（rig.js 的 WAVE_M）
    return t < .10 ? "castSet" : t < .29 ? "castFire" : "castRecover";
  }

  if (MOBILE_STATES.includes(st)) {
    const cast = CAST[char.id];
    if (cast && ult != null && ult >= 0 && ult < cast[2]) {
      return ult < cast[0] ? "castSet" : ult < cast[1] ? "castFire" : "castRecover";
    }
    if (s.pend && st === "idle" && ground) return "castSet";
    if (s.empowering && st === "idle" && ground) return "heavyWind";
    if (st === "jump" || ground === false) return airPose(s);
    if (st === "idle" && rig?.landT > .02) return rig.landT > .075 ? "land" : "rise";
  }
  return null;
}

export function preloadIllustratedMotion(id) {
  if (!ILLUSTRATED_MOTION_FRAMES[id] || typeof Image === "undefined") return;
  if (!sheets.has(id)) {
    const image = new Image();
    image.src = new URL(`./art/illustrated/${id}-motion.webp?v=3`, import.meta.url).href;
    sheets.set(id, image);
  }
}

export function illustratedMotionFrame(id, key) {
  const frame = ILLUSTRATED_MOTION_FRAMES[id]?.[key];
  if (!frame) return null;
  preloadIllustratedMotion(id);
  const image = sheets.get(id);
  return image?.complete && image.naturalWidth ? { image, frame } : null;
}
