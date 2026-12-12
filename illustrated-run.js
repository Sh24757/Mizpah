import { ILLUSTRATED_RUN_FRAMES } from "./illustrated-run-frames.js?v=20261212-run-cycle";

const textures = new Map();
const MAX_FRAME_GAP = .12;
const STRIDE_DISTANCE = 123;

function texture(id) {
  if (typeof Image === "undefined") return null;
  if (!textures.has(id)) {
    const image = new Image();
    image.src = new URL(`./art/illustrated/${id}-run.webp?v=1`, import.meta.url).href;
    textures.set(id, image);
  }
  const image = textures.get(id);
  return image.complete && image.naturalWidth ? image : null;
}

export function drawIllustratedRun(ctx, s, rig) {
  if (!rig) return false;
  const { id } = s.char;
  const frames = ILLUSTRATED_RUN_FRAMES[id];
  if (!frames) return false;
  const image = texture(id);
  if (!image) return false;
  const time = s.anim || 0;
  const previous = rig.illustratedRun;
  const dt = previous?.id === id ? time - previous.time : 0;
  const speed = Math.hypot(s.vx || 0, s.vz || 0);
  const cyclesPerSecond = Math.min(2.25, Math.max(.7, speed / STRIDE_DISTANCE));
  const steps = dt * frames.length * cyclesPerSecond * (s.vx < -20 ? -1 : 1);
  const phase = dt >= 0 && dt <= MAX_FRAME_GAP ? (previous?.phase || 0) + steps : 0;
  const index = (phase % frames.length + frames.length) % frames.length;
  rig.illustratedRun = { id, time, phase: index };
  const [x, y, width, height, anchor, lift] = frames[Math.floor(index)];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, x, y, width, height, -anchor / 2, -height / 2 - lift, width / 2, height / 2);
  ctx.restore();
  return true;
}
