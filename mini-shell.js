// 会动的小游戏（星夜滑翔、月下残影、源质蛇）共用的外壳：暂停、切出去自动停、回车开始、手机铺满屏幕时的「返回」。
// 手机上铺满屏幕只靠样式（style.css「小游戏外壳」的 .stage.mini），这里不管尺寸。
import { h } from "./util.js?v=1798253213";

/* 只能用手指点的设备：玩法说明里就不提键盘了 */
export const fingerOnly = () => !!window.matchMedia && matchMedia("(hover: none) and (pointer: coarse)").matches;

/* 结算时接在分数后面的那句。头一回就 0 分时什么都不写 */
export const bestNote = (score, best) => score > best ? " · 新纪录" : best ? ` · 最高 ${best}` : "";

/* 手机上小游戏盖住了网站顶栏，开局、暂停、结算页左上角给一个返回。电脑上页面里本来就有返回，样式里不显示这个 */
export const miniBack = () => h("a", { class: "mini-back", href: "#mini" }, "‹ 小游戏");

/* live() 正在打吗；info() 暂停页写哪句话；onHold() 停下和继续时各叫一次，用来松开按键和摇杆；
   onQuit() 点了「结算」；keys：弹着开局 / 暂停 / 结算页时，按哪些键等于点那颗主按钮 */
export function miniPause({ overlay, live, info, onHold, onQuit, keys = ["Enter", "Space"] }) {
  let on = false;
  const btn = h("button", { class: "gl-pause", type: "button", "aria-label": "暂停", title: "暂停（Esc）", onclick: () => pause() }, "❚❚");
  function pause() {
    if (on || !live()) return;
    on = true; onHold();
    overlay.replaceChildren(miniBack(), h("h2", { text: "暂停" }), h("p", { text: info() }),
      h("div", { class: "ov-btns" },
        h("button", { class: "btn solid", type: "button", onclick: () => resume() }, "继续"),
        h("button", { class: "btn ghost", type: "button", onclick: () => { on = false; onQuit(); } }, "结算")));
    overlay.hidden = false;
  }
  function resume() { if (!on) return; on = false; onHold(); overlay.hidden = true; }

  const away = () => { onHold(); pause(); }; /* 切到别的窗口、来电话、锁屏、手机转了方向：先停下，回来自己点继续 */
  const seen = () => { if (document.hidden) away(); };
  const key = (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.code === "Escape" || e.code === "KeyP") { if (e.repeat) return; on ? resume() : pause(); return; }
    if (overlay.hidden || !keys.includes(e.code)) return;
    const main = overlay.querySelector(".ov-btns .btn.solid"), at = e.target.closest && e.target.closest("button, a");
    if (at && at !== main && at !== btn) return; /* 焦点在别的按钮、链接上（网页顶栏的也算）：按它自己的 */
    e.preventDefault(); /* 不然这一下还会再点到有焦点的按钮（刚继续又暂停） */
    if (e.repeat || !main || main.closest(".aid-revive")) return; /* 要花源晶的复活只认点击，免得误按 */
    main.click();
  };
  const turned = window.matchMedia ? matchMedia("(orientation: portrait)") : null;
  addEventListener("blur", away); addEventListener("keydown", key); document.addEventListener("visibilitychange", seen);
  turned && turned.addEventListener && turned.addEventListener("change", away);
  return {
    btn, pause, resume,
    get on() { return on; },
    destroy() {
      removeEventListener("blur", away); removeEventListener("keydown", key); document.removeEventListener("visibilitychange", seen);
      turned && turned.removeEventListener && turned.removeEventListener("change", away);
    }
  };
}
