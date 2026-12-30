// 像素风（马赛克）：角色先画到一张很小的画布上，再放大贴回去，放大时不做平滑，就变成一格一格的像素。
// 所有动作都照常用，只是画风变了。以后做 3D / 高质量美术再换掉。
import { touchSet } from "./sync.js?v=1798597040";
export const PX = 3; // 一个像素 = 3 个游戏单位（怪物、木桩）
export const PX_HERO = 2; // 像素皮肤的角色细一档：头发、面具、眼镜看得清
export function pixelOn() { try { return localStorage.getItem("msj_pixel") !== "0"; } catch (_) { return true; } }
export function setPixel(v) { try { localStorage.setItem("msj_pixel", v ? "1" : "0"); } catch (_) {} touchSet("msj_pixel"); }
const pool = new WeakMap(), owner = new WeakMap(); // owner：小画布的画笔 → 它属于哪一份
// 开始：返回一块小画布（已经设好坐标，照原来的坐标画就行）；像素风关掉时返回 null
export function pixBegin(key, x, y, w = 300, h = 300, below = 70, force = false, px = PX) {
  if ((!force && !pixelOn()) || typeof document === "undefined") return null;
  let o = pool.get(key);
  const cw = Math.ceil(w / px), ch = Math.ceil(h / px);
  if (!o || o.cv.width !== cw || o.cv.height !== ch) { const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; o = { cv, ctx: cv.getContext("2d") }; pool.set(key, o); owner.set(o.ctx, o); }
  const c = o.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = "none"; c.clearRect(0, 0, cw, ch);
  c.setTransform(1 / px, 0, 0, 1 / px, (w / 2 - x) / px, (h - below - y) / px);
  o.x = x; o.y = y; o.w = w; o.h = h; o.below = below;
  return o;
}
/* 这一帧不重画：上一帧画好的挪个位置再贴一次（怪挤满屏的时候隔帧用）。还没画过、像素风关着：返回 null */
export function pixAgain(key, x, y) { const o = pool.get(key); if (!o || !pixelOn()) return null; o.x = x; o.y = y; return o; }
// 结束：把小画布放大贴回真正的画面（不平滑 = 像素格子）
// box = [左右, 上, 下]：只贴脚下那个点周围这么大一块，空的地方不贴（一屏二三十只怪的时候省一大半时间）
export function pixEnd(real, o, box) {
  real.save(); real.imageSmoothingEnabled = false;
  const X = o.x - o.w / 2, Y = o.y + o.below - o.h;
  if (box) {
    const px = o.w / o.cv.width, cx = o.cv.width / 2, cy = (o.h - o.below) / px;
    const x0 = Math.max(0, Math.floor(cx - box[0] / px)), x1 = Math.min(o.cv.width, Math.ceil(cx + box[0] / px)), y0 = Math.max(0, Math.floor(cy - box[1] / px)), y1 = Math.min(o.cv.height, Math.ceil(cy + box[2] / px));
    real.drawImage(o.cv, x0, y0, x1 - x0, y1 - y0, X + x0 * px, Y + y0 * px, (x1 - x0) * px, (y1 - y0) * px);
  } else real.drawImage(o.cv, X, Y, o.w, o.h);
  real.restore();
}
/* 像素皮肤的人（2026-12-25）：先在同样大小的另一张小画布上画一遍，把半透明的毛边切干净、外面描一圈深色边，再贴回来，不再糊成一团。
   draw(画笔, 点)：往「点」里放 [x, y, 宽, 高, 颜色, 底色]（宽高按像素格算），切完边再点上去——眼睛、闪光这种一两格大的东西，切边会切没。
   写了底色的，那一格还是这个颜色才点（手臂挡住脸时眼睛不会浮在袖子上）。 */
export function pixBody(ctx, draw) {
  const o = owner.get(ctx), dots = [];
  if (!o) { draw(ctx, dots); for (const [x, y, w, h, c] of dots) { ctx.fillStyle = c; ctx.fillRect(x - w, y - h, w * 2, h * 2); } return; }
  const w = Math.min(o.cv.width, 116), h = Math.min(o.cv.height, 108), px = o.w / o.cv.width; /* 只处理人物周围这一块（左右各 116、头上 160、脚下 56 个单位），省时间 */
  const ox = (o.cv.width - w) >> 1, oy = Math.max(0, Math.min(o.cv.height - h, Math.round((o.h - o.below) / px) - 80));
  if (!o.b) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; o.b = cv.getContext("2d", { willReadFrequently: true }); Object.defineProperty(o.b, "shadowBlur", { get: () => 0, set() {} }); /* 这张上面不要光晕，切边会切成一大块 */ o.edge = new Uint8Array(w * h); }
  const b = o.b, m = ctx.getTransform();
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, w, h);
  b.save(); b.setTransform(m.a, m.b, m.c, m.d, m.e - ox, m.f - oy); draw(b, dots); b.restore();
  const im = b.getImageData(0, 0, w, h), p = new Int32Array(im.data.buffer), n = p.length, e = o.edge;
  for (let i = 0; i < n; i++) { if (p[i] < 0) { p[i] |= -16777216; e[i] = 1; } else { p[i] = 0; e[i] = 0; } } /* 小于 0 = 不透明度过半 */
  for (let i = w; i < n - w; i++) if (e[i] === 0) { /* 描边：用旁边那格的颜色压得很暗 */
    const q = e[i - 1] ? p[i - 1] : e[i + 1] ? p[i + 1] : e[i - w] ? p[i - w] : e[i + w] ? p[i + w] : 0;
    if (q !== 0) p[i] = -16777216 | ((((q >> 16 & 255) * 56 >> 8) + 22) << 16) | ((((q >> 8 & 255) * 56 >> 8) + 10) << 8) | (((q & 255) * 56 >> 8) + 14);
  }
  b.putImageData(im, 0, 0);
  b.setTransform(1, 0, 0, 1, 0, 0);
  for (const [x, y, dw, dh, c, under] of dots) {
    if (under) { const q = p[Math.floor(y) * w + Math.floor(x)] || 0, u = parseInt(under.slice(1), 16); if (Math.abs((q & 255) - (u >> 16)) + Math.abs((q >> 8 & 255) - (u >> 8 & 255)) + Math.abs((q >> 16 & 255) - (u & 255)) > 70) continue; }
    b.fillStyle = c; b.fillRect(Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(b.canvas, ox, oy); ctx.restore();
}
// 暂停菜单里的开关
export function pixelToggle(h, onChange) {
  const b = h("button", { class: "btn", onclick: () => { setPixel(!pixelOn()); b.textContent = label(); onChange && onChange(); } }, "");
  const label = () => `画风：${pixelOn() ? "像素" : "平滑"}`;
  b.textContent = label(); return b;
}

// 动作：新版（骨架动画）/ 旧版（原来的简单动作），玩家自己选
export function animNew() { try { return localStorage.getItem("msj_anim") !== "old"; } catch (_) { return true; } }
export function animToggle(h) {
  const label = () => `动作：${animNew() ? "新版" : "旧版"}`;
  const b = h("button", { class: "btn", onclick: () => { try { localStorage.setItem("msj_anim", animNew() ? "old" : "new"); } catch (_) {} b.textContent = label(); } }, label());
  return b;
}

