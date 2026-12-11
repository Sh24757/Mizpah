// 刀光特效贴图（站长用 GPT 生成，绿幕抠好）：art/fx_*.webp
// slash1 横斩（从左上扫到右下）、slash2 上撩（从左下挑到右上）、ring 回旋一圈（斜着看的椭圆）、dash 拔刀一线、
// smash 跳劈落地、spark 命中爆光、wave 新月斩剑气（弧口朝左）。原图是金色，别的角色按自己的光色重新上色。
const NAMES = ["slash1", "slash2", "ring", "dash", "smash", "spark", "wave"];
const IMG = {}, TINT = {};
let started = false;
function load() {
  if (started || typeof Image === "undefined") return; started = true;
  for (const k of NAMES) { const im = new Image(); im.decoding = "async"; im.src = `./art/fx_${k}.webp?v=1`; IMG[k] = im; }
}
const ready = (im) => im && im.complete && im.naturalWidth > 0;
// 金色系就用原图，别的颜色先上色再缓存
function goldish(col) { const m = /^#?([0-9a-f]{6})$/i.exec(col || ""); if (!m) return true; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r > 200 && g > 150 && b < 190 && r >= g; }
export function fxImg(k, col) {
  load(); const im = IMG[k]; if (!ready(im)) return null;
  if (goldish(col) || typeof document === "undefined") return im;
  const key = k + col; if (TINT[key]) return TINT[key];
  const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d");
  x.drawImage(im, 0, 0); x.globalCompositeOperation = "color"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0);
  return (TINT[key] = c);
}
// 画一张特效：(x, y) 是锚点（ax, ay 是图上 0~1 的位置），w = 画多宽（高按比例），rot 转角，sy 纵向压扁
export function drawFx(ctx, k, x, y, w, rot, alpha, col, ax = 0.5, ay = 0.5, sy = 1, flipY = false) {
  const im = fxImg(k, col); if (!im || alpha <= 0.01) return !!im;
  const iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, sc = w / iw;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc * sy * (flipY ? -1 : 1));
  ctx.globalAlpha *= Math.min(1, alpha); ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(im, -iw * ax, -ih * ay); ctx.restore();
  return true;
}
// 出招刀光：sho = 肩膀，P = 姿势（rig.js），R = 刀光半径。画成功返回 true，图还没加载好返回 false（照旧画代码刀光）
export function drawSlash(ctx, s, P, sho, R, C) {
  const sm = P.smear; if (!sm) return true;
  const mv = s.st === "skill" ? "skill" : s.move, M = s.M || {}, col = C.glow, a0 = sm.from + P.lean, a1 = sm.to + P.lean, mid = (a0 + a1) / 2;
  const al = Math.min(1, sm.k) * 0.95, grow = 0.85 + 0.2 * (1 - Math.min(1, sm.k));
  if (!fxImg("slash1", col)) return false;
  if (mv === "dash") return drawFx(ctx, "dash", sho[0] + R * 1.1, sho[1] + 4, R * 3.4 * grow, 0, al, col, 1, 0.5);
  if (mv === "l3" || mv === "l4") { // 回旋斩：一圈斜着的环，不跟着身体转
    ctx.save(); ctx.translate(0, -40); ctx.rotate(-(P.rot || 0)); ctx.translate(0, 40);
    drawFx(ctx, "ring", 0, -40 - P.y * 0, R * 2.9 * grow, 0, al, col, 0.5, 0.55, 0.8 + 0.2 * Math.sin((s.anim || 0) * 30)); ctx.restore(); return true;
  }
  if (mv === "heavy" && !M.multi) return drawFx(ctx, "smash", R * 0.55, -(P.y || 0) + 2, R * 2.4 * grow, 0, al, col, 0.5, 0.95);
  const up = a1 < a0; // 往上挑
  if (up) return drawFx(ctx, "slash2", sho[0] + Math.cos(mid) * R * 0.55, sho[1] + Math.sin(mid) * R * 0.55, R * (mv === "skill" ? 2.6 : 2.1) * grow, mid + 0.15, al, col, 0.5, 0.5);
  return drawFx(ctx, "slash1", sho[0] + Math.cos(mid) * R * 0.55, sho[1] + Math.sin(mid) * R * 0.55, R * 2.1 * grow, mid + 0.3, al, col, 0.5, 0.5);
}

