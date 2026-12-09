// 手机触屏操作：左边摇杆（左右移动，往上推跳，往下拉从平台跳下），右边 攻 / 闪 / 大招
// 攻：点一下是普通攻击，按住不放就是重击（在游戏里处理）
import { h } from "./util.js";

export function touchControls(press) {
  // ---------- 摇杆 ----------
  const knob = h("div", { class: "js-knob" });
  const base = h("div", { class: "js-base" }, knob);
  const zone = h("div", { class: "js-zone" }, base);
  const R = 50;
  let id = null, ox = 0, oy = 0, dir = 0, downFired = false, upFired = false;
  const setDir = (d) => {
    if (d === dir) return;
    if (dir) press(dir < 0 ? "left" : "right", false);
    if (d) press(d < 0 ? "left" : "right", true);
    dir = d;
  };
  const place = (x, y) => { base.style.left = x + "px"; base.style.top = y + "px"; };
  const home = () => { base.style.left = ""; base.style.top = ""; knob.style.transform = ""; base.classList.remove("on"); };
  zone.addEventListener("pointerdown", (e) => {
    e.preventDefault(); if (id !== null) return;
    id = e.pointerId; zone.setPointerCapture(id);
    const r = zone.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top;
    place(ox, oy); base.classList.add("on"); downFired = false; upFired = false;
  });
  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return; e.preventDefault();
    const r = zone.getBoundingClientRect();
    let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
    const l = Math.hypot(dx, dy); if (l > R) { dx = dx / l * R; dy = dy / l * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    press("aim", [dx / R, dy / R]); // 闪避朝这个方向冲
    setDir(dx < -R * 0.3 ? -1 : dx > R * 0.3 ? 1 : 0);
    if (dy > R * 0.6 && Math.abs(dx) < R * 0.75 && !downFired) { downFired = true; press("down", true); }
    if (dy < R * 0.3 && downFired) { downFired = false; press("down", false); }
    // 往上推 = 跳（判定放宽：斜上方也算）；推回来再推一次 = 二段跳
    if (dy < -R * 0.35 && !upFired) { upFired = true; press("jump", true); }
    if (dy > -R * 0.15 && upFired) { upFired = false; press("jump", false); }
  });
  const end = (e) => {
    if (e.pointerId !== id) return; id = null; setDir(0); home(); press("aim", [0, 0]);
    if (upFired) { upFired = false; press("jump", false); }
    if (downFired) { downFired = false; press("down", false); }
  };
  zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end);

  // ---------- 按钮 ----------
  const btn = (label, action, cls) => {
    const b = h("button", { class: "pb " + cls, "aria-label": label }, label);
    const down = (e) => { e.preventDefault(); b.classList.add("on"); press(action, true); };
    const up = (e) => { e.preventDefault(); if (!b.classList.contains("on")) return; b.classList.remove("on"); press(action, false); };
    b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    return b;
  };
  return h("div", { class: "pad4" }, zone,
    h("div", { class: "p4-right" },
      btn("大招", "skill", "p4-sk"), btn("闪", "dodge", "p4-dg"), btn("攻", "attack", "p4-at big")),
    h("div", { class: "p4-tip", text: "摇杆往上推 = 跳 · 按住「攻」= 重击" }));
}

// 攻击键：点一下普通攻击，按住超过 0.3 秒变重击。返回 (down) => void
export function holdAttack(light, heavy, ms = 300) {
  let timer = null, fired = false;
  return (down) => {
    if (down) {
      if (timer) return;
      fired = false;
      timer = setTimeout(() => { fired = true; heavy(); }, ms);
    } else {
      if (!timer) return;
      clearTimeout(timer); timer = null;
      if (!fired) light();
    }
  };
}
