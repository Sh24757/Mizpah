import { keybindPanel } from "./keybinds.js?v=1798247091";
// 玩家设置（存在这台设备上）：手感、画风、动作
import { h } from "./util.js?v=1798247091";
import { schemeToggle } from "./controls.js?v=1798247091";
import { sfx } from "./sfx.js?v=1798247091";
import { pixelOn, setPixel, animNew } from "./pixel.js?v=1798247091";

const num = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? v : d; } catch (_) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (_) {} };
export const stickSens = () => num("msj_sens", 1);   // 摇杆灵敏度：越大推一点点就走
export const btnScale = () => num("msj_btn", 1);     // 按键大小
export const cancelRange = () => num("msj_cancelzone", 70); // 「取消」键的大小（直径，像素）：按住技能键时右上角出现，手指拖到它上面松手才取消
export const shakeMul = () => num("msj_shake", 1);   // 震屏强度（0 = 不震）
export const lungeOn = () => num("msj_lunge", 1) !== 0; // 自动索敌突进：近战点攻击时自己转向最近的敌人、冲过去。关掉就朝面对的方向原地打（拖着攻击键选方向照旧）
export function lungeToggle() { // 暂停菜单里的开关
  const b = h("button", { class: "btn" }), draw = () => (b.textContent = "自动索敌突进：" + (lungeOn() ? "开" : "关"));
  b.addEventListener("click", () => { put("msj_lunge", lungeOn() ? 0 : 1); draw(); }); draw(); return b;
}
export function applyBtnScale() { try { document.documentElement.style.setProperty("--btn-scale", String(btnScale())); } catch (_) {} }
applyBtnScale();

const slider = (label, key, min, max, step, val, fmt, onChange) => {
  const out = h("b", { class: "set-val", text: fmt(val) });
  const inp = h("input", { type: "range", min, max, step, value: val });
  inp.addEventListener("input", () => { const v = parseFloat(inp.value); put(key, v); out.textContent = fmt(v); onChange && onChange(v); });
  return h("div", { class: "set-row" }, h("span", { class: "set-name", text: label }), inp, out);
};
const seg = (label, opts, cur, onPick) => {
  const box = h("div", { class: "seg" });
  const draw = (c) => box.replaceChildren(...opts.map(([id, n]) => h("button", { class: c === id ? "on" : "", onclick: () => { onPick(id); draw(id); } }, n)));
  draw(cur); return h("div", { class: "set-row" }, h("span", { class: "set-name", text: label }), box);
};

// 竞技场页面上的“设置”卡片
export function settingsCard(open = false) { /* open：设置页里直接展开 */
  const body = h("div", { class: "set-body", hidden: true });
  const fill = () => body.replaceChildren(
    h("div", { class: "set-row set-scheme" }, schemeToggle()),
    slider("摇杆灵敏度", "msj_sens", 0.6, 1.6, 0.1, stickSens(), (v) => (v < 0.95 ? "迟钝 " : v > 1.05 ? "灵敏 " : "标准 ") + v.toFixed(1)),
    slider("按键大小", "msj_btn", 0.8, 1.3, 0.05, btnScale(), (v) => Math.round(v * 100) + "%", () => applyBtnScale()),
    slider("取消键大小", "msj_cancelzone", 50, 110, 5, cancelRange(), (v) => (v < 65 ? "小 " : v > 80 ? "大 " : "标准 ") + v + "px"),
    slider("震屏", "msj_shake", 0, 1.5, 0.1, shakeMul(), (v) => (v === 0 ? "关" : Math.round(v * 100) + "%")),
    seg("自动索敌突进", [["1", "开"], ["0", "关"]], lungeOn() ? "1" : "0", (id) => put("msj_lunge", id)),
    seg("怪物画风", [["px", "像素"], ["smooth", "平滑"]], pixelOn() ? "px" : "smooth", (id) => setPixel(id === "px")), /* 角色的样子在选角色界面「皮肤」里换 */
    seg("音效", [["on", "开"], ["off", "关"]], sfx.on ? "on" : "off", (id) => sfx.set(id === "on")),
    slider("音量", "msj_sfx_vol", 0, 1, 0.05, sfx.vol, (v) => (v === 0 ? "静音" : Math.round(v * 100) + "%"), (v) => { sfx.setVol(v); sfx.tap(); }), /* 音效的大小（网站按钮和打斗一起） */
    (() => { const panel = h("div", { hidden: true }); const b = h("button", { class: "btn small ghost", onclick: () => { panel.hidden = !panel.hidden; if (!panel.hidden) panel.replaceChildren(keybindPanel()); b.textContent = panel.hidden ? "改电脑键位 ›" : "收起键位"; } }, "改电脑键位 ›");
      return h("div", { class: "set-row", style: "flex-direction:column;align-items:stretch" }, b, panel); })(),
    h("p", { class: "muted", style: "margin:4px 0 0;font-size:12px", text: "改完直接生效（摇杆、按键和取消键在下一局开始时用新的）。自动索敌突进：近战点攻击时自己转向最近的敌人冲过去，关掉就朝面对的方向原地打。取消键：按住大招 / 闪 / 六生相时，屏幕右上角会出现一个「取消」，手指拖到它上面再松手才不放；别的地方怎么拖都只是选方向。打的时候点 ❚❚ 暂停也能改画风和动作。" }));
  const head = h("button", { class: "set-head", onclick: () => { body.hidden = !body.hidden; if (!body.hidden) fill(); head.querySelector("i").textContent = body.hidden ? "›" : "⌄"; } }, h("b", { text: "设置" }), h("span", { class: "muted", text: "手感、画风、动作、音效" }), h("i", { text: "›" }));
  if (open) { body.hidden = false; fill(); head.querySelector("i") && (head.querySelector("i").textContent = "⌄"); }
  return h("div", { class: "card set-card" }, head, body);
}

