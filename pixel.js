// 像素风（马赛克）：角色先画到一张很小的画布上，再放大贴回去，放大时不做平滑，就变成一格一格的像素。
// 所有动作都照常用，只是画风变了。以后做 3D / 高质量美术再换掉。
export const PX = 3; // 一个像素 = 3 个游戏单位
export function pixelOn() { try { return localStorage.getItem("msj_pixel") !== "0"; } catch (_) { return true; } }
export function setPixel(v) { try { localStorage.setItem("msj_pixel", v ? "1" : "0"); } catch (_) {} }
const pool = new WeakMap();
// 开始：返回一块小画布（已经设好坐标，照原来的坐标画就行）；像素风关掉时返回 null
export function pixBegin(key, x, y, w = 300, h = 300, below = 70, force = false) {
  if ((!force && !pixelOn()) || typeof document === "undefined") return null;
  let o = pool.get(key);
  const cw = Math.ceil(w / PX), ch = Math.ceil(h / PX);
  if (!o || o.cv.width !== cw || o.cv.height !== ch) { const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; o = { cv, ctx: cv.getContext("2d") }; pool.set(key, o); }
  const c = o.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = "none"; c.clearRect(0, 0, cw, ch);
  c.setTransform(1 / PX, 0, 0, 1 / PX, (w / 2 - x) / PX, (h - below - y) / PX);
  o.x = x; o.y = y; o.w = w; o.h = h; o.below = below;
  return o;
}
// 结束：把小画布放大贴回真正的画面（不平滑 = 像素格子）
export function pixEnd(real, o) {
  real.save(); real.imageSmoothingEnabled = false;
  real.drawImage(o.cv, o.x - o.w / 2, o.y + o.below - o.h, o.w, o.h);
  real.restore();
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

