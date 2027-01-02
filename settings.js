import { keybindPanel } from "./keybinds.js?v=1798857727";
// 玩家设置：手感、画风、声音。存在这台设备上，登录了还跟着账号走（sync.js）
import { h, toast } from "./util.js?v=1798857727";
import { schemeToggle } from "./controls.js?v=1798857727";
import { sfx } from "./sfx.js?v=1798857727";
import { music } from "./night-music.js?v=1798857727";
import { touchSet, onSynced } from "./sync.js?v=1798857727";
import { lightsOn, setLights, reloadLights } from "./lights.js?v=1798857727";
import { pixelOn, setPixel } from "./pixel.js?v=1798857727";

const num = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? v : d; } catch (_) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (_) {} touchSet(k); };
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

/* 小字说明放在对应的那一条下面 */
const tipOf = (t) => (t ? h("small", { class: "set-tip", text: t }) : null);
const slider = (label, key, min, max, step, val, fmt, onChange, tip) => {
  const out = h("b", { class: "set-val", text: fmt(val) });
  const inp = h("input", { type: "range", min, max, step, value: val, "aria-label": label });
  inp.addEventListener("input", () => { const v = parseFloat(inp.value); if (key) put(key, v); out.textContent = fmt(v); onChange && onChange(v); });
  return h("div", { class: "set-row" }, h("span", { class: "set-name", text: label }), inp, out, tipOf(tip));
};
const seg = (label, opts, cur, onPick, tip) => {
  const box = h("div", { class: "seg" });
  const draw = (c) => box.replaceChildren(...opts.map(([id, n]) => h("button", { class: c === id ? "on" : "", onclick: () => { onPick(id); draw(id); } }, n)));
  draw(cur); return h("div", { class: "set-row" }, h("span", { class: "set-name", text: label }), box, tipOf(tip));
};
/* 音效、音乐各一条：拉到最左边就是关。暂停菜单里的「音效：开 / 关」「音乐：开 / 关」是同一个开关，关掉时记得原来多大声 */
const soundVol = () => (sfx.on ? sfx.vol : 0);
const setSound = (v) => { if (v <= 0) { sfx.set(false); return; } sfx.setVol(v); if (!sfx.on) sfx.set(true); sfx.tap(); };
const setMusic = (v) => { if (v <= 0) { music.set(false); return; } music.setVol(v); if (!music.on) music.set(true); };

const ALL_KEYS = ["msj_ctrl", "msj_sens", "msj_btn", "msj_cancelzone", "msj_shake", "msj_lunge", "msj_pixel", "msj_sfx", "msj_sfx_vol", "msj_mus", "msj_mus_vol", "msj_light"];
function resetAll() { for (const k of ALL_KEYS) { try { localStorage.removeItem(k); } catch (_) {} touchSet(k); } sfx.reload(); music.reload(); reloadLights(); applyBtnScale(); }
onSynced((L) => { if (L.some((k) => k[0] === "s")) { sfx.reload(); music.reload(); applyBtnScale(); } }); /* 别的设备改过的到了：马上生效 */

// 设置页
export function settingsCard(api) {
  const body = h("div", { class: "set-body" });
  const fill = () => {
    let sure = false; const reset = h("button", { class: "btn small ghost", onclick: () => { if (!sure) { sure = true; reset.textContent = "上面的全部恢复默认？再点一次"; return; } resetAll(); fill(); toast("都恢复默认了，电脑键位没动"); } }, "恢复默认");
    const keys = h("div", { hidden: true }), kb = h("button", { class: "btn small ghost", onclick: () => { keys.hidden = !keys.hidden; if (!keys.hidden) keys.replaceChildren(keybindPanel()); kb.textContent = keys.hidden ? "改电脑键位 ›" : "收起键位"; } }, "改电脑键位 ›");
    body.replaceChildren(
      h("div", { class: "set-row set-scheme" }, schemeToggle()),
      slider("摇杆灵敏度", "msj_sens", 0.6, 1.6, 0.1, stickSens(), (v) => (v < 0.95 ? "迟钝 " : v > 1.05 ? "灵敏 " : "标准 ") + v.toFixed(1), null, "越灵敏，手指推一点点就走。下一局生效。"),
      slider("按键大小", "msj_btn", 0.8, 1.3, 0.05, btnScale(), (v) => Math.round(v * 100) + "%", () => applyBtnScale(), "手机右下角那几个键。下一局生效。"),
      slider("取消键大小", "msj_cancelzone", 50, 110, 5, cancelRange(), (v) => (v < 65 ? "小 " : v > 80 ? "大 " : "标准 ") + v + "px", null, "按住大招、闪、六生相时，右上角会出现「取消」，拖到它上面松手就不放。下一局生效。"),
      slider("震屏", "msj_shake", 0, 1.5, 0.1, shakeMul(), (v) => (v === 0 ? "关" : Math.round(v * 100) + "%")),
      seg("自动索敌突进", [["1", "开"], ["0", "关"]], lungeOn() ? "1" : "0", (id) => put("msj_lunge", id), "近战点攻击时自己转向最近的敌人冲过去。关掉就朝面对的方向原地打。"),
      seg("怪物画风", [["px", "像素"], ["smooth", "平滑"]], pixelOn() ? "px" : "smooth", (id) => setPixel(id === "px"), "角色的样子在选角色里的「皮肤」换。"),
      seg("灯光", [["1", "开"], ["0", "关"]], lightsOn() ? "1" : "0", (id) => setLights(id === "1"), "不死长夜里，灯会照亮旁边的人和墙，拖出影子。手机发烫、不流畅就关掉。"),
      slider("音效", null, 0, 1, 0.05, soundVol(), (v) => (v === 0 ? "关" : Math.round(v * 100) + "%"), setSound, "打斗和网站按钮的声音，拉到最左边就是关。"),
      slider("音乐", null, 0, 1, 0.05, music.on ? music.vol : 0, (v) => (v === 0 ? "关" : Math.round(v * 100) + "%"), setMusic, "不死长夜里的配乐，怪越多越热闹。拉到最左边就是关，音效不受影响。"),
      h("div", { class: "set-row set-col" }, kb, keys),
      h("div", { class: "set-row set-foot" }, h("small", { class: "muted", text: api && api.user ? "这些设置跟着账号走，换台设备登录也一样。灯光、手机上自己拖过的按键位置只留在这台设备。" : "现在只存在这台设备。登录以后会跟着账号走。" }), reset));
  };
  fill(); let on = false; const off = onSynced((L) => { if (!body.isConnected) { if (on) off(); return; } on = true; if (L.some((k) => k[0] === "s")) fill(); });
  return h("div", { class: "card set-card" }, body);
}
