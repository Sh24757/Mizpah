import { keysFor, keyName } from "./keybinds.js?v=1798874450";
import { stickSens, cancelRange } from "./settings.js?v=1798874450";
import { touchSet } from "./sync.js?v=1798874450";
import { canDodgeAtk } from "./characters.js?v=1798874450";
// 手机触屏操作：左边摇杆（左右移动，往上推跳，往下拉从平台跳下），右边 攻 / 闪 / 大招
// 攻：点一下是普通攻击，按住不放就是重击（在游戏里处理）
import { h } from "./util.js?v=1798874450";
import { skinOf, allSkinsFor } from "./skins.js?v=1798874450";

/* 大招按键有自己图案的皮肤（「限定」那一档）。画法在 ult-icons.js，用到才下载 */
const ULT_PICS = new Set(["yuanxiao", "peddler", "shadow", "winter", "deer", "feitie"]);
function skinUlt(b, opts) {
  const c = opts.char; if (!c || !opts.skillPct || !allSkinsFor(c, true).some((k) => ULT_PICS.has(k))) return b;
  const cv = h("canvas", { class: "ult-pic" }), word = h("span", { class: "ult-word", text: b.firstChild.textContent }); b.firstChild.replaceWith(cv, word); let M = null, asked = false, seen = false; const t0 = performance.now();
  const tick = setInterval(() => { /* 暂停菜单里能换皮肤，所以每次都问一下现在穿的是哪款 */
    if (!b.isConnected) { if (seen) clearInterval(tick); return; } seen = true; const k = skinOf(c), on = ULT_PICS.has(k); if (on && !asked) { asked = true; import("./ult-icons.js?v=1798874450").then((m) => { M = m; }).catch(() => { asked = false; }); }
    b.classList.toggle("skinned", !!(on && M && M.ultPic(cv, k, opts.skillPct() / 100, (performance.now() - t0) / 1000)));
  }, 66);
  return b;
}

// ---------- 方向操作：浮动摇杆 / 固定摇杆 / 十字键（存在这台设备上） ----------
// stick：手指按在哪里，摇杆就出现在哪里；fixed：摇杆固定在左下角，按哪里都按它的中心算
export function getScheme() { try { return localStorage.getItem("msj_ctrl") || "stick"; } catch (_) { return "stick"; } }
export function setScheme(s) { try { localStorage.setItem("msj_ctrl", s); } catch (_) {} touchSet("msj_ctrl"); }
// 切换按钮：onChange(新方案) 由页面负责换掉按键
export function schemeToggle(onChange) {
  const seg = h("div", { class: "seg scheme-seg" });
  const draw = () => seg.replaceChildren(...[["stick", "浮动摇杆"], ["fixed", "固定摇杆"], ["dpad", "十字键"]].map(([id, name]) =>
    h("button", { class: getScheme() === id ? "on" : "", onclick: () => { if (getScheme() === id) return; setScheme(id); draw(); onChange && onChange(id); } }, name)));
  draw();
  return h("div", { class: "scheme" }, h("span", { class: "muted", text: "方向操作" }), seg);
}

// 十字键：手指按在哪个方向就是哪个方向，按在两个方向中间就是斜方向（8 个方向）。手指可以滑动换方向。
function dpad(onDir) {
  const arrows = { up: "▲", down: "▼", left: "◀", right: "▶" };
  const cells = {};
  const cross = h("div", { class: "dp-cross" }, ...Object.entries(arrows).map(([k, t]) => (cells[k] = h("span", { class: "dp-" + k, text: t }))), h("span", { class: "dp-mid" }));
  const zone = h("div", { class: "dp-zone" }, cross);
  let id = null, cur = [0, 0];
  const set = (d) => {
    if (d[0] === cur[0] && d[1] === cur[1]) return;
    cur = d; onDir(d);
    cells.left.classList.toggle("on", d[0] < 0); cells.right.classList.toggle("on", d[0] > 0);
    cells.up.classList.toggle("on", d[1] < 0); cells.down.classList.toggle("on", d[1] > 0);
  };
  const at = (e) => {
    const r = cross.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 12) return [0, 0];
    const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    const a = k * Math.PI / 4;
    return [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  };
  zone.addEventListener("pointerdown", (e) => { e.preventDefault(); if (id !== null && id !== e.pointerId) end({ pointerId: id }); /* 上一次松手没收到（iPhone 偶尔会丢）：先当它松手了，不然十字键会卡住 */ id = e.pointerId; try { zone.setPointerCapture(id); } catch (_) {} set(at(e)); });
  zone.addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; e.preventDefault(); set(at(e)); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; set([0, 0]); };
  zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end); zone.addEventListener("lostpointercapture", end);
  return zone;
}

// 电脑上（没有触屏按钮时）右下角的按键说明：每个键干什么，按下时那一行会亮；大招 / 六生相显示好没好
function heavyName(c) {
  if (!c) return "重击";
  if (c.tide) return "重击发射水潭";
  if (c.burrow) return "遁地（再按钻出来）";
  if (c.lean) return "投靠 / 翻脸";
  if (c.purse) return "收账（地上的钱全收回来）";
  if (c.joy) return "留杖 / 和拐杖换位";
  if (c.style === "ranged") return "跳步射击（按住连射）";
  if (c.stone) return "强化下一下普攻（3 秒一次）";
  if (c.wind) return "追云（花掉风势往前冲，顶人撞墙）";
  if (c.style === "heavy") return "三连砍（按住一直砍）";
  if (c.autoWave) return "重击 + 新月斩（空中按住 = 悬停瞄准）";
  if (c.king) return "号令（手下闪回身边）";
  if (c.mend) return "缝补（用补丁回血；没补丁是普通重击）";
  if (c.guard) return "举盾（按住挡正面，松手还一矛）";
  if (c.analyze) return "拆解（往前一抓，抓中偷三成伤害）";
  return "重击";
}
export function keyLegend(opts = {}) {
  const K = (a) => keysFor(a); // 玩家自己设的键位
  const rows = opts.belt ? [
    [[...K("left"), ...K("right")], "左右走"], [[...K("jump"), ...K("down")], "往里 / 往外走"],
  ] : [
    [[...K("left"), ...K("right")], "左右走"], [K("jump"), "跳（空中再按 = 二段跳）"], [K("down"), "下平台 / 空中下砸"],
  ];
  if (opts.unarmed) rows.push([K("dodge"), "冲刺（按着方向就往那边冲）"]); /* 剧情关卡里只有走、跳、冲刺（unarmed） */
  else rows.push(
    [K("attack"), opts.char?.tide ? "轻点发射水弹 · 长按选择水潭落点" : opts.ranged ? `${opts.char?.purse ? "弹铜钱" : opts.char?.joy ? "丢光球" : "射箭"}（自动瞄准最近的人）` : "攻击（自动朝最近的人）"],
    [K("heavy"), heavyName(opts.char) + "（或按住攻击键）"],
    [K("dodge"), opts.char && canDodgeAtk(opts.char) ? "闪避（途中按攻击 = 闪攻）" : "闪避（按着方向就往那边冲）"],
    ...(opts.noUlt ? [] : [[K("skill"), opts.char?.joy ? "大招（按住选落点）" : "大招", "skill"]]), /* 剧情里没有大招 */
  );
  if (opts.spell) rows.push([K("spell"), "六生相 · " + opts.spell.name, "spell"]);
  rows.push([K("pause"), "暂停"]);
  const kbds = [], stat = {};
  const box = h("div", { class: "key-legend" }, ...rows.map(([keys, label, id]) => {
    const shown = keys.filter((c) => !/^Arrow/.test(c) || keys.every((x) => /^Arrow/.test(x))).slice(0, 4); // 方向键太占地方：有别的键时不列出来（照样能用）
    const kk = shown.map((c) => { const el = h("kbd", { text: keyName(c) }); kbds.push([el, [c]]); return el; });
    const lab = h("span", { text: label }); if (id) stat[id] = h("b", { class: "kl-stat" });
    return h("div", { class: "kl-row" }, h("span", { class: "kl-keys" }, ...kk), lab, id ? stat[id] : null);
  }), h("div", { class: "kl-hide", text: "H 隐藏 / 显示说明 · 键位可以在「更多 → 设置」里改" }));
  try { if (localStorage.getItem("msj_legend") === "0") box.classList.add("off"); } catch (_) {}
  const on = (down) => (e) => {
    if (!box.isConnected) return;
    if (down && e.code === "KeyH" && !/INPUT|TEXTAREA/.test(e.target.tagName)) { box.classList.toggle("off"); try { localStorage.setItem("msj_legend", box.classList.contains("off") ? "0" : "1"); } catch (_) {} return; }
    for (const [el, codes] of kbds) if (codes.includes(e.code)) el.classList.toggle("down", down);
  };
  const kd = on(true), ku = on(false); addEventListener("keydown", kd); addEventListener("keyup", ku);
  let seen = false;
  const tick = setInterval(() => {
    if (!box.isConnected) { if (seen) { clearInterval(tick); removeEventListener("keydown", kd); removeEventListener("keyup", ku); } return; } seen = true;
    if (stat.skill && opts.skillPct) { const p = Math.floor(opts.skillPct()); stat.skill.textContent = p >= 100 ? "好了" : p + "%"; stat.skill.classList.toggle("ready", p >= 100); }
    if (stat.spell && opts.spellCd) { const cd = opts.spellCd(); stat.spell.textContent = cd > 0 ? Math.ceil(cd) + " 秒" : "好了"; stat.spell.classList.toggle("ready", !(cd > 0)); }
  }, 150);
  return box;
}
// 攻击键拖动的死区：手指在按钮上挪动不到这么远（像素）都当没拖 = 自动瞄准；按住时手抖一下不会变成手动方向
const ATK_DZ = 30;
// 屏幕上还按着的手指（触摸事件记的）：按钮的按压被系统意外打断（pointercancel 等）时，用它判断手指其实还在不在屏幕上
const TOUCHES = new Map();
if (typeof document !== "undefined" && document.addEventListener) {
  const put = (e) => { for (const t of e.changedTouches) TOUCHES.set(t.identifier, { x: t.clientX, y: t.clientY }); };
  const del = (e) => { for (const t of e.changedTouches) TOUCHES.delete(t.identifier); };
  for (const [k, f] of [["touchstart", put], ["touchmove", put], ["touchend", del], ["touchcancel", del]]) document.addEventListener(k, f, { capture: true, passive: true });
}
const nearTouch = (x, y, r = 70) => { let id = null, bd = r; for (const [k, t] of TOUCHES) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; id = k; } } return id; };
const RESUME_MS = 300; // 西蒙按住连射被打断后，手指还按着的话过这么久自动接上
function tideDragDelta(dx,dy,elapsedMs) {
  // Scale each movement sample, preserving the exact stop when the finger stops.
  const speed=Math.hypot(dx,dy)*1000/Math.max(8,elapsedMs);
  const amount=Math.max(0,Math.min(1,(speed-125)/315));
  const gain=1+4.2*amount*amount*(3-2*amount);
  return [dx*gain,dy*gain];
}

export function touchControls(press, opts = {}) {
  // ---------- 摇杆 ----------
  const knob = h("div", { class: "js-knob" });
  const base = h("div", { class: "js-base" }, knob);
  const FIXED = getScheme() === "fixed";
  const zone = h("div", { class: "js-zone" + (FIXED ? " fixed" : "") }, base);
  const R = 50 / stickSens(); // 灵敏度越高，摇杆推一点点就算推满
  let id = null, ox = 0, oy = 0, dir = 0, downFired = false, upFired = false, rearm = false, peakY = 0, lowY = 0;
  const setDir = (d) => {
    if (d === dir) return;
    if (dir) press(dir < 0 ? "left" : "right", false);
    if (d) press(d < 0 ? "left" : "right", true);
    dir = d;
  };
  const place = (x, y) => { base.style.left = x + "px"; base.style.top = y + "px"; };
  const home = () => { base.style.left = ""; base.style.top = ""; knob.style.transform = ""; base.classList.remove("on"); };
  zone.addEventListener("pointerdown", (e) => {
    e.preventDefault(); if (id !== null && id !== e.pointerId) end({ pointerId: id }); // 上一次松手丢了：先收尾
    id = e.pointerId; try { zone.setPointerCapture(id); } catch (_) {}
    const r = zone.getBoundingClientRect();
    if (FIXED) { const b = base.getBoundingClientRect(); ox = b.left + b.width / 2 - r.left; oy = b.top + b.height / 2 - r.top; } // 固定：以摇杆中心为准
    else { ox = e.clientX - r.left; oy = e.clientY - r.top; place(ox, oy); }
    base.classList.add("on"); downFired = false; upFired = false; rearm = false;
    if (FIXED) onMove(e); // 固定摇杆：一按下就按位置算方向，点一下也会往那边走一小步
  });
  zone.addEventListener("pointermove", (e) => { if (e.pointerId === id) onMove(e); });
  function onMove(e) {
    e.preventDefault();
    const r = zone.getBoundingClientRect();
    let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
    const l = Math.hypot(dx, dy); if (l > R) { dx = dx / l * R; dy = dy / l * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    press("aim", [dx / R, dy / R]); // 闪避朝这个方向冲
    // 左右：轻轻一推就走（慢走），推得越远走得越快，推到一半就是全速
    const ax = Math.abs(dx), DZ = R * 0.12;
    const still = ax < DZ || (Math.abs(dy) > R * 0.5 && ax < R * 0.25); // 基本是竖着推（跳、下砸）就不走
    setDir(still ? 0 : Math.sign(dx));
    press("walk", still || ax >= R * 0.5 ? 1 : 0.35 + 0.65 * (ax - DZ) / (R * 0.5 - DZ));
    if (dy > R * 0.6 && Math.abs(dx) < R * 0.75 && !downFired) { downFired = true; press("down", true); }
    if (dy < R * 0.3 && downFired) { downFired = false; press("down", false); }
    // 往上推 = 跳（判定放宽：斜上方也算）
    // 二段跳：手指不用回到中间，在上方稍微往下一点、再往上一点就能再跳（幅度约摇杆半径的 15%）
    const STEP = R * 0.15;
    if (upFired) {
      peakY = Math.min(peakY, dy);
      if (dy > -R * 0.15 || dy > peakY + STEP) { upFired = false; press("jump", false); rearm = true; lowY = dy; }
    } else {
      if (rearm) lowY = Math.max(lowY, dy);
      const relUp = rearm && dy < -R * 0.1 && lowY - dy > STEP;
      if (dy < -R * 0.35 && (!rearm || lowY > -R * 0.35 || relUp) || relUp) { upFired = true; peakY = dy; press("jump", true); }
    }
    if (dy > -R * 0.1) rearm = false; // 回到中间附近：恢复成普通的“往上推一次跳一次”
  }
  const end = (e) => {
    if (e.pointerId !== id) return; id = null; setDir(0); press("walk", 1); home(); press("aim", [0, 0]);
    if (upFired) { upFired = false; press("jump", false); }
    if (downFired) { downFired = false; press("down", false); }
  };
  zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end); zone.addEventListener("lostpointercapture", end);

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
  // 屏幕右上角的「取消」键：按住大招 / 闪 / 六生相时才出现
  let czEl = null;
  const showCancel = (d) => { if (!czEl) { czEl = h("div", { class: "cancel-zone", text: "取消" }); document.body.append(czEl); } czEl.style.width = czEl.style.height = d + "px"; czEl.classList.add("show"); czEl.classList.remove("hot"); };
  const hideCancel = () => { if (czEl) czEl.classList.remove("show", "hot"); };
  const overCancel = (x, y) => { if (!czEl) return false; const r = czEl.getBoundingClientRect(), R = r.width / 2 + 8; const hot = Math.hypot(x - (r.left + R - 8), y - (r.top + R - 8)) < R; czEl.classList.toggle("hot", hot); return hot; };
  const aimBtn = (label, cls, mode) => {
    const dot = h("i", { class: "aim-dot" }), tip = h("i", { class: "cancel-tip", text: "松手取消" });
    const b = h("button", { class: "pb aimable " + cls, "aria-label": label }, label, dot, tip);
    let pid = null, cx = 0, cy = 0, vec = null, cancel = false;
    const CZ = cancelRange(); // 「取消」键直径：只有手指拖到它上面才算取消（设置里能调），别处怎么拖都只是选方向
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault(); if (pid !== null && pid !== e.pointerId) up({ pointerId: pid, preventDefault() {}, type: "stale" }); // 上一次松手没收到（iPhone 偶尔会丢）：先当它松手了，不然按钮会卡死
      pid = e.pointerId; try { b.setPointerCapture(pid); } catch (_) {} b.classList.add("on");
      const r = b.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; vec = null; cancel = false; b.classList.remove("cancel");
      if (mode === "skill") press("skill", true);
      if (mode === "spell") press("spellhold", [0, 0]);
      showCancel(CZ);
    });
    b.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid) return; e.preventDefault();
      let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy);
      const c = overCancel(e.clientX, e.clientY);
      if (c !== cancel) { cancel = c; b.classList.toggle("cancel", c); if (mode === "skill") press("aimhold", c); if (mode === "spell") press("spellhold", c ? false : (vec || [0, 0])); }
      if (c) return; // 在取消区：方向不再跟着变
      if (l < 14) { vec = null; dot.style.transform = ""; if (mode === "skill") press("skillaim", null); if (mode === "spell") press("spellhold", [0, 0]); return; }
      vec = [dx / l, dy / l];
      dot.style.transform = `translate(${vec[0] * 26}px, ${vec[1] * 26}px)`;
      if (mode === "skill") press("skillaim", [...vec, Math.min(1, l / 95)]); /* 第三个数：拖了多远（喜灵的大招要选落点，拖得近就落得近；别人只看方向） */
      if (mode === "spell") press("spellhold", vec);
    });
    const up = (e) => {
      if (e.pointerId !== pid) return; e.preventDefault(); pid = null; b.classList.remove("on"); dot.style.transform = ""; hideCancel();
      if (mode === "spell") press("spellhold", false);
      if (cancel || e.type === "stale") { // 拖到取消区松手：不放（iPhone 长按松手有时只发 pointercancel，那种照常放）；丢掉的旧按压也不放
        cancel = false; b.classList.remove("cancel");
        if (mode === "skill") { press("aimhold", false); press("skillcancel", true); }
        return;
      }
      if (mode === "skill") press("skill", false);
      else if (mode === "spell") { press("spellaim", vec); press("spell", true); press("spell", false); } // 六生相：松手放，拖了就朝拖的方向
      else { if (vec) press("dodgedir", vec); press("dodge", true); press("dodge", false); }
    };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("lostpointercapture", up);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    return b;
  };
  // 近战的攻击键：点 = 普攻（松手出刀，没拖就自动朝最近的对手，拖了就朝拖的方向）；按住 0.35 秒 = 重击；乐尼空中蓄力时拖动选新月斩方向
  const meleeAtk = () => {
    const dot = h("i", { class: "aim-dot" });
    const b = h("button", { class: "pb p4-at big", "aria-label": "攻" }, "攻", dot);
    let pid = null, cx = 0, cy = 0, vec = null, timer = null, heavyDone = false, tideTouch = null, tideHeld = false, tideTravel = null;
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault(); if (pid !== null && pid !== e.pointerId) up({ pointerId: pid, preventDefault() {}, type: "stale" }); pid = e.pointerId; try { b.setPointerCapture(pid); } catch (_) {}
      const r = b.getBoundingClientRect(); cx = opts.char?.tide ? e.clientX : r.left + r.width / 2; cy = opts.char?.tide ? e.clientY : r.top + r.height / 2; b.classList.add("on"); press("hoveraim", null); vec = null; heavyDone = false; tideTouch = [e.clientX,e.clientY,e.timeStamp]; tideTravel = [0,0]; tideHeld = false;
      if (opts.char?.tide) {
        timer=setTimeout(()=>{timer=null;tideHeld=true;b.classList.add("aiming");press("tideaim",tideTravel);},280);
        return;
      }
      timer = setTimeout(() => { timer = null; heavyDone = true; if (vec) press("atkdir", vec); press("heavy", true); }, 350); // 按住 = 重击（拖了就朝拖的方向）
    });
    b.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid) return; e.preventDefault();
      if (opts.char?.tide) {
        const dx=e.clientX-tideTouch[0], dy=e.clientY-tideTouch[1];
        const delta=tideDragDelta(dx,dy,e.timeStamp-tideTouch[2]);
        tideTouch=[e.clientX,e.clientY,e.timeStamp];
        if (!tideHeld) {
          tideTravel[0]+=delta[0]; tideTravel[1]+=delta[1];
          if (Math.hypot(e.clientX-cx,e.clientY-cy)>=8) {
            clearTimeout(timer);timer=null;tideHeld=true;b.classList.add("aiming");
            press("tideaim",tideTravel);
          }
        } else if (dx || dy) {
          const fromX=e.clientX-cx, fromY=e.clientY-cy;
          const scale=Math.min(1,24/(Math.hypot(fromX,fromY)||1));
          dot.style.transform=`translate(${fromX*scale}px, ${fromY*scale}px)`;
          press("tideaim",delta);
        }
        return;
      }
      const dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy);
      if (l < ATK_DZ) { vec = null; dot.style.transform = ""; b.classList.remove("aiming"); press("hoveraim", null); return; }
      const v = [dx / l, dy / l]; vec = v; dot.style.transform = `translate(${v[0] * 26}px, ${v[1] * 26}px)`; b.classList.add("aiming");
      press("hoveraim",v);
    });
    const up = (e) => {
      if (e.pointerId !== pid) return; e.preventDefault(); pid = null; b.classList.remove("on", "aiming"); dot.style.transform = "";
      if (timer) { clearTimeout(timer); timer = null; }
      if (opts.char?.tide) {
        if (e.type !== "pointerup") press("tideaim",null);
        else if (tideHeld) {
          const dx=e.clientX-tideTouch[0], dy=e.clientY-tideTouch[1];
          if (dx || dy) press("tideaim",tideDragDelta(dx,dy,e.timeStamp-tideTouch[2]));
          press("tidecast",true);
        }
        else { press("attack",true); press("attack",false); }
        return;
      }
      if (heavyDone) { press("heavy", false); press("hoveraim", null); return; } // 重击松手（塞连斯停止连砍、乐尼空中放新月斩）
      press("hoveraim", null); if (e.type === "stale") return;
      press("atkdir", vec); press("attack", true); press("attack", false); // 点一下：松手出刀。拖了 = 朝拖的方向；没拖 = 自动朝最近的对手
    };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("lostpointercapture", up);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    return b;
  };
  // 西蒙（远程）的攻击键：点一下自动瞄准射箭；快速拖一下松手 = 朝拖的方向射；按住 0.35 秒 = 跳步射击，按着不放一直射（拖着就朝拖的方向射、人往反方向跳）
  const rangedAtk = () => {
    const dot = h("i", { class: "aim-dot" });
    const b = h("button", { class: "pb aimable p4-at big", "aria-label": "攻" }, "攻", dot);
    let pid = null, cx = 0, cy = 0, vec = null, timer = null, heavyDone = false, downT = 0, lx = 0, ly = 0;
    let tid = null, lostT = 0, resume = null, follow = null; // tid：这次按压对应的触摸手指；lostT：连射被意外打断的时间；follow：自动接上后跟着的手指
    const aimAt = (x, y) => { // 按手指位置算瞄的方向（和拖动一样，有 ATK_DZ 死区）
      const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy);
      if (l < ATK_DZ) { vec = null; dot.style.transform = ""; return null; }
      vec = [dx / l, dy / l]; dot.style.transform = `translate(${vec[0] * 30}px, ${vec[1] * 30}px)`; return vec;
    };
    const stopFollow = (fire) => { // 自动接上的连射结束：手指真的抬起来了（或者又按了一次攻）
      if (resume) { clearTimeout(resume); resume = null; }
      if (follow == null) return; follow = null; b.classList.remove("on"); dot.style.transform = "";
      if (fire) { press("atkhold", false); press("heavy", false); }
    };
    const watch = () => { // 连射断了：过一会儿手指还在屏幕上，就自动接着射
      if (tid == null || resume) return; const id = tid;
      resume = setTimeout(() => {
        resume = null; const t = TOUCHES.get(id); if (!t || pid !== null) return; // 手指已经抬起来了 / 已经重新按了
        follow = id; b.classList.add("on"); const r = b.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
        press("atkhold", aimAt(t.x, t.y) || false); press("heavy", true);
      }, RESUME_MS);
    };
    const onTouch = (e) => { // 自动接上以后：跟着那根手指瞄，抬起来就停
      if (!b.isConnected && pid === null && follow == null) { for (const k of ["touchmove", "touchend", "touchcancel"]) document.removeEventListener(k, onTouch); return; } // 按钮已经不在页面上（退出了这一局）
      if (follow == null) return;
      for (const t of e.changedTouches) if (t.identifier === follow) {
        if (e.type === "touchmove") press("atkhold", aimAt(t.clientX, t.clientY) || false);
        else stopFollow(true);
      }
    };
    for (const k of ["touchmove", "touchend", "touchcancel"]) document.addEventListener(k, onTouch, { passive: true });
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault(); stopFollow(true); if (pid !== null && pid !== e.pointerId) up({ pointerId: pid, preventDefault() {}, type: "stale" }); pid = e.pointerId; try { b.setPointerCapture(pid); } catch (_) {} b.classList.add("on"); downT = performance.now();
      const r = b.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; vec = null; heavyDone = false; lx = e.clientX; ly = e.clientY; tid = null; press("atkhold", [0, 0]); // 按下就显示辅助线
      const quick = performance.now() - lostT < 1500; lostT = 0; // 连射刚被打断就又按住：不用再等 0.35 秒
      timer = setTimeout(() => { timer = null; heavyDone = true; tid = nearTouch(lx, ly); if (!vec) press("atkhold", false); press("heavy", true); }, quick ? 120 : 350); // 按住 0.35 秒 = 跳步射击，按着不放一直射；拖着的话箭一直朝拖的方向，人往反方向跳
    });
    b.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid) return; e.preventDefault(); lx = e.clientX; ly = e.clientY;
      if (heavyDone && tid == null) tid = nearTouch(lx, ly);
      press("atkhold", aimAt(e.clientX, e.clientY) || [0, 0]);
    });
    const up = (e) => {
      if (e.pointerId !== pid) return; e.preventDefault(); pid = null; b.classList.remove("on"); dot.style.transform = "";
      if (timer) { clearTimeout(timer); timer = null; }
      press("atkhold", false);
      if (heavyDone) { press("heavy", false); if (e.type !== "pointerup") lostT = performance.now(); watch(); return; } // 按住的跳步射击松手：停止连射。如果是被打断（手滑、系统手势）而手指还按着，过一会儿自动接上
      if (e.type === "stale") return;
      if (vec) press("atkaim", vec);
      if (vec && performance.now() - downT >= 350) { press("heavy", true); press("heavy", false); return; } // 拖着瞄、按住超过 0.35 秒：松手 = 跳步射击，箭朝拖的方向（射空了也照样跳）
      press("attack", true); press("attack", false);
    };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("lostpointercapture", up);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    return b;
  };
  let left = zone;
  if (getScheme() === "dpad") {
    let prev = [0, 0];
    left = dpad((d) => {
      const [x, y] = d;
      press("left", x < 0); press("right", x > 0);
      if (y < 0 && prev[1] >= 0) press("jump", true);   // 按上 = 跳（再按一次二段跳）
      if (y >= 0 && prev[1] < 0) press("jump", false);
      if (y > 0 && prev[1] <= 0) press("down", true);   // 按下 = 下平台 / 空中下砸
      if (y <= 0 && prev[1] > 0) press("down", false);
      const l = Math.hypot(x, y) || 1; press("aim", [x / l, y / l]);
      prev = d;
    });
  }
  // 六生相按钮：显示带的那一相，冷却中显示秒数
  let spellBtn = null;
  if (opts.spell) {
    spellBtn = aimBtn(opts.spell.ch, "p4-sp", "spell"); spellBtn.style.color = opts.spell.col;
    const label = spellBtn.firstChild; let seen = false;
    const tick = setInterval(() => {
      if (!spellBtn.isConnected) { if (seen) clearInterval(tick); return; } seen = true;
      const cd = opts.spellCd ? opts.spellCd() : 0;
      spellBtn.classList.toggle("cd", cd > 0); label.textContent = cd > 0 ? Math.ceil(cd) : opts.spell.ch;
    }, 120);
  }
  // 闪：冷却中按钮变暗（2026-12-19 闪避冷却改成 1 秒）
  const dodgeBtn = aimBtn("闪", "p4-dg", "dodge");
  if (opts.dodgeCd) { let seen = false; const tick = setInterval(() => { if (!dodgeBtn.isConnected) { if (seen) clearInterval(tick); return; } seen = true; dodgeBtn.classList.toggle("cd", opts.dodgeCd() > 0); }, 60); }
  return applyPadLayout(h("div", { class: "ctrl-wrap" }, keyLegend(opts), h("div", { class: "pad4" }, left,
    h("div", { class: "p4-right" + (opts.unarmed ? " unarmed" : "") },
      ...(opts.unarmed ? [btn("跳", "jump", "p4-at"), aimBtn("冲", "p4-dg", "dodge")] : [opts.noUlt ? btn("跳", "jump", "p4-sk p4-jbig") : skinUlt(aimBtn("大招", "p4-sk", "skill"), opts), dodgeBtn, opts.ranged ? rangedAtk() : meleeAtk(), spellBtn, opts.belt || opts.noUlt ? null : btn("跳", "jump", "p4-jmini")])), /* 攻右下角的小跳键（2026-12-16）；忍斗没有跳；剧情里没有大招，跳键放到大招的位置、大一点 */
    h("div", { class: "p4-tip", text: opts.tip ? opts.tip : opts.char?.tide ? "点攻发射水弹 · 长按并滑动移动落点 · 松手发射" : opts.belt ? "上下 = 往里 / 往外走 · 前后对齐才打得到 · 按住攻 = 重击 · 闪可往八个方向冲"
      : "摇杆上推 = 跳 · 空中下拉 = 下砸 · 按住攻 = 重击 · 大招/闪可拖动选方向" }))));
}

// 攻击键：按下立刻普通攻击（不用等松手）；一直按住超过 0.35 秒，接一下重击。返回 (down) => void
export function holdAttack(light, heavy, ms = 350) {
  let timer = null, fired = false;
  return (down) => {
    if (down) {
      if (timer) return;
      light();
      timer = setTimeout(() => { timer = null; fired = true; heavy(true); }, ms);
    } else if (timer) { clearTimeout(timer); timer = null; }
    else if (fired) { fired = false; heavy(false); } // 按住重击后松手：告诉游戏“不按了”（塞连斯按住会一直砍）
  };
}

// 长夜乱斗用：左边 360° 摇杆走路；右边红的「攻」、黄的「大招」是瞄准摇杆（点一下自动瞄，拖着自己瞄，松手出手，拖出去又推回中间 = 不打了），绿的是妙具
export function brawlControls(game) {
  const R = 50 / stickSens(); // 灵敏度越高，摇杆推一点点就算推满
  const stick = (cls, onMove, onEnd, label, fixed) => {
    const knob = h("div", { class: "js-knob" }, label || null);
    const base = h("div", { class: "js-base" }, knob);
    const zone = h("div", { class: cls }, base);
    let id = null, ox = 0, oy = 0, vec = null, out = false;
    zone.addEventListener("pointerdown", (e) => {
      e.preventDefault(); if (id !== null && id !== e.pointerId) end({ pointerId: id }, true); /* 上一次松手没收到（iPhone 偶尔会丢）：先收尾（不出招），不然这个摇杆就卡死了 */ id = e.pointerId;
      try { zone.setPointerCapture(id); } catch (_) {}
      const r = zone.getBoundingClientRect();
      if (fixed) { const b = base.getBoundingClientRect(); ox = b.left + b.width / 2 - r.left; oy = b.top + b.height / 2 - r.top; }
      else { ox = e.clientX - r.left; oy = e.clientY - r.top; base.style.left = ox + "px"; base.style.top = oy + "px"; }
      base.classList.add("on"); vec = null; out = false; onMove(null, true);
      if (fixed) mv(e); // 固定摇杆：一按下就按位置算方向
    });
    zone.addEventListener("pointermove", (e) => { if (e.pointerId === id) mv(e); });
    const mv = (e) => {
      e.preventDefault();
      const r = zone.getBoundingClientRect();
      let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy; const l = Math.hypot(dx, dy);
      if (l > R) { dx = dx / l * R; dy = dy / l * R; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      vec = l < 12 ? null : [dx / R, dy / R]; if (l > 20) out = true; onMove(vec, false, out && !vec);
    };
    const end = (e, stale) => { if (e.pointerId !== id) return; id = null; base.style.left = ""; base.style.top = ""; knob.style.transform = ""; base.classList.remove("on"); if (stale) onMove(null, false, true); else onEnd(vec, out && !vec); };
    zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end); zone.addEventListener("lostpointercapture", end);
    return zone;
  };
  const go = (fn) => { const g = game(); if (g) fn(g); }; /* 场地还没搭好的时候按了：不管 */
  const move = getScheme() === "dpad"
    ? dpad(([x, y]) => { const l = Math.hypot(x, y) || 1; go((g) => g.move([x / l, y / l])); })
    : stick("js-zone" + (getScheme() === "fixed" ? " fixed" : ""), (v) => go((g) => g.move(v || [0, 0])), () => go((g) => g.move([0, 0])), null, getScheme() === "fixed");
  const aim = (k, fire) => [(v, _, no) => go((g) => g.preview(no ? null : k, v)), (v, no) => go((g) => (no ? g.preview(null) : fire(g, v)))]; /* no：推回中间了，不打 */
  const atkT = h("span", { class: "stick-label", text: "攻" }), supT = h("span", { class: "stick-label", text: "大招" });
  const atk = stick("aim-zone az-atk", ...aim("atk", (g, v) => g.attack(v)), atkT), sup = stick("aim-zone az-sup", ...aim("sup", (g, v) => g.super(v)), supT);
  const dashT = h("span", { text: "妙" }), dashCd = h("small"), dashBtn = h("button", { class: "pb bz-dash" }, dashT, dashCd);
  dashBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); go((g) => g.dash(null)); });
  /* 好没好一眼看得出来：键外面一圈是还差几成，没好的时候变暗，大招好了发光。喜灵的拐杖还在地上时「妙」变成「换」，霍纳的旗还插着时变成「拔」；带着球时「攻」变成「踢」 */
  const keys = [[atk, "atk"], [sup, "sup"], [dashBtn, "dash"]]; for (const [el] of keys) el.append(h("i", { class: "cdr" })); const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  let seen = false; const tick = setInterval(() => {
    if (!atk.isConnected) { if (seen) clearInterval(tick); return; } seen = true; const g = game(), s = g && g.status && g.status(); if (!s) return; pad.classList.toggle("off", s.over); /* 打完了（或者求生里倒下了）：键收起来 */
    for (const [el, k] of keys) { const v = (k === "atk" && s.ball ? 1 : s[k]).toFixed(2); if (el._k === v) continue; el._k = v; el.style.setProperty("--k", v); el.classList.toggle("cool", v < 1); }
    put(dashT, s.again || "妙"); put(atkT, s.ball ? "踢" : "攻"); put(dashCd, s.cd > 0.05 ? s.cd.toFixed(s.cd < 1 ? 1 : 0) : "");
  }, 80);
  const pad = h("div", { class: "pad4 brawl-pad" }, move, h("div", { class: "bz-right" }, sup, atk, dashBtn)); return pad;
}

/* ---------- 自己调手机按键位置（2026-12-16） ----------
   存在这台设备（localStorage msj_padlayout）：{ 按键的 class: { x, y, s } }，x / y 是相对默认位置挪了多少像素，s 是大小倍数。
   只调右边这几个键；左边摇杆是手指按哪就在哪，不用调。 */
const PAD_KEY = "msj_padlayout";
const EDITABLE = [["p4-at", "攻"], ["p4-dg", "闪"], ["p4-sk", "大招"], ["p4-sp", "六生相"], ["p4-jmini", "跳"]];
const loadPad = () => { try { return JSON.parse(localStorage.getItem(PAD_KEY) || "{}") || {}; } catch (_) { return {}; } };
const savePad = (L) => { try { localStorage.setItem(PAD_KEY, JSON.stringify(L)); } catch (_) {} };
const padBtns = (root) => EDITABLE.map(([c]) => [c, root.querySelector(".p4-right ." + c)]).filter(([, b]) => b);
function placeBtn(b, v) { b.style.translate = v && (v.x || v.y) ? `${v.x || 0}px ${v.y || 0}px` : ""; b.style.scale = v && v.s && v.s !== 1 ? String(v.s) : ""; }
export function applyPadLayout(root) { const L = loadPad(); for (const [c, b] of padBtns(root)) placeBtn(b, L[c]); return root; }

/* 进入调整：拖按键换位置，点一下选中再调大小。这期间按键不会触发动作。done() 在点「完成」后调 */
export function startPadEdit(root, done) {
  const L = loadPad(), right = root.querySelector(".p4-right");
  if (!right) { done && done(); return; }
  let sel = null, drag = null;
  const name = (c) => (EDITABLE.find((e) => e[0] === c) || [, ""])[1];
  const tip = h("span", { text: "拖动按键换位置 · 点一下选中再调大小" });
  const pick = (c) => { sel = c; for (const [k, b] of padBtns(root)) b.classList.toggle("sel", k === c); tip.textContent = c ? `选中：${name(c)}（${Math.round(((L[c] && L[c].s) || 1) * 100)}%）` : "拖动按键换位置 · 点一下选中再调大小"; };
  const size = (d) => { if (!sel) { tip.textContent = "先点一个按键"; return; } const v = (L[sel] ||= {}); v.s = Math.max(0.6, Math.min(1.8, Math.round(((v.s || 1) + d) * 100) / 100)); placeBtn(root.querySelector(".p4-right ." + sel), v); savePad(L); pick(sel); };
  const bar = h("div", { class: "pad-edit-bar" }, tip,
    h("div", {}, h("button", { class: "btn", onclick: () => size(-0.1) }, "小一点"), h("button", { class: "btn", onclick: () => size(0.1) }, "大一点"),
      h("button", { class: "btn", onclick: () => { for (const k in L) delete L[k]; savePad(L); for (const [, b] of padBtns(root)) placeBtn(b, null); pick(null); } }, "恢复默认"),
      h("button", { class: "btn solid", onclick: () => finish() }, "完成")));
  const inBar = (e) => bar.contains(e.target);
  const k = () => { const r = right.getBoundingClientRect(); return right.offsetWidth ? r.width / right.offsetWidth : 1; }; /* 按键大小设置会把整块缩放 */
  const down = (e) => {
    if (inBar(e)) return; e.preventDefault(); e.stopPropagation();
    const hit = padBtns(root).find(([, b]) => b.contains(e.target));
    if (!hit) { pick(null); return; }
    const [c] = hit, v = (L[c] ||= {});
    pick(c); drag = { c, id: e.pointerId, sx: e.clientX, sy: e.clientY, x0: v.x || 0, y0: v.y || 0, k: k() };
  };
  const move = (e) => {
    if (inBar(e)) return; e.preventDefault(); e.stopPropagation();
    if (!drag || e.pointerId !== drag.id) return;
    const v = L[drag.c]; v.x = Math.round(drag.x0 + (e.clientX - drag.sx) / drag.k); v.y = Math.round(drag.y0 + (e.clientY - drag.sy) / drag.k);
    placeBtn(root.querySelector(".p4-right ." + drag.c), v);
  };
  const up = (e) => { if (inBar(e)) return; e.preventDefault(); e.stopPropagation(); if (drag && e.pointerId === drag.id) { drag = null; savePad(L); } };
  const evs = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["touchstart", (e) => { if (!inBar(e)) e.stopPropagation(); }], ["contextmenu", (e) => e.preventDefault()]];
  for (const [t, f] of evs) root.addEventListener(t, f, { capture: true });
  root.classList.add("pad-edit"); root.append(bar);
  function finish() { for (const [t, f] of evs) root.removeEventListener(t, f, { capture: true }); root.classList.remove("pad-edit"); pick(null); bar.remove(); savePad(L); done && done(); }
}
