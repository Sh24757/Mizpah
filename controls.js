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
    id = e.pointerId; try { zone.setPointerCapture(id); } catch (_) {}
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
  // 可拖动的键：按住后拖动选方向，松手执行。
  // 大招：按下就停住角色开始瞄准（mode "skill"）；闪：松手时朝拖的方向冲（没拖就用摇杆方向）
  const aimBtn = (label, cls, mode) => {
    const dot = h("i", { class: "aim-dot" });
    const b = h("button", { class: "pb aimable " + cls, "aria-label": label }, label, dot);
    let pid = null, cx = 0, cy = 0, vec = null;
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault(); if (pid !== null) return;
      pid = e.pointerId; try { b.setPointerCapture(pid); } catch (_) {} b.classList.add("on");
      const r = b.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; vec = null;
      if (mode === "skill") press("skill", true);
    });
    b.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid) return; e.preventDefault();
      let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy);
      if (l < 14) { vec = null; dot.style.transform = ""; if (mode === "skill") press("skillaim", null); return; }
      vec = [dx / l, dy / l];
      dot.style.transform = `translate(${vec[0] * 26}px, ${vec[1] * 26}px)`;
      if (mode === "skill") press("skillaim", vec);
    });
    const up = (e) => {
      if (e.pointerId !== pid) return; e.preventDefault(); pid = null; b.classList.remove("on"); dot.style.transform = "";
      if (mode === "skill") press("skill", false);
      else { if (vec) press("dodgedir", vec); press("dodge", true); press("dodge", false); }
    };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    return b;
  };
  return h("div", { class: "pad4" }, zone,
    h("div", { class: "p4-right" },
      aimBtn("大招", "p4-sk", "skill"), aimBtn("闪", "p4-dg", "dodge"), btn("攻", "attack", "p4-at big")),
    h("div", { class: "p4-tip", text: "摇杆上推 = 跳 · 空中下拉 = 下砸 · 按住攻 = 重击 · 大招/闪可拖动选方向" }));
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

// 乱斗（俯视）用：左边 360° 摇杆移动；右边 攻 / 大招 是瞄准摇杆（点一下自动瞄准，拖动自己瞄，松手出手），冲 = 冲刺
export function brawlControls(game) {
  const R = 50;
  const stick = (cls, onMove, onEnd, label) => {
    const knob = h("div", { class: "js-knob" });
    const base = h("div", { class: "js-base" }, knob);
    const zone = h("div", { class: cls }, base, label ? h("span", { class: "stick-label", text: label }) : null);
    let id = null, ox = 0, oy = 0, vec = null;
    zone.addEventListener("pointerdown", (e) => {
      e.preventDefault(); if (id !== null) return; id = e.pointerId;
      try { zone.setPointerCapture(id); } catch (_) {}
      const r = zone.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top;
      base.style.left = ox + "px"; base.style.top = oy + "px"; base.classList.add("on"); vec = null; onMove(null, true);
    });
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return; e.preventDefault();
      const r = zone.getBoundingClientRect();
      let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy; const l = Math.hypot(dx, dy);
      if (l > R) { dx = dx / l * R; dy = dy / l * R; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      vec = l < 12 ? null : [dx / R, dy / R]; onMove(vec, false);
    });
    const end = (e) => { if (e.pointerId !== id) return; id = null; base.style.left = ""; base.style.top = ""; knob.style.transform = ""; base.classList.remove("on"); onEnd(vec); };
    zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end);
    return zone;
  };
  const move = stick("js-zone", (v) => game().move(v || [0, 0]), () => game().move([0, 0]));
  const atk = stick("aim-zone az-atk", (v) => game().preview("atk", v), (v) => game().attack(v), "攻");
  const sup = stick("aim-zone az-sup", (v) => game().preview("sup", v), (v) => game().super(v), "大招");
  const dashBtn = h("button", { class: "pb bz-dash" }, "冲");
  dashBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); game().dash(null); });
  return h("div", { class: "pad4 brawl-pad" }, move, h("div", { class: "bz-right" }, sup, atk, dashBtn));
}
