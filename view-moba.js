/* 长夜争锋的页面（#arena-moba，2026-12-27）：把大厅、这一局、按键接到一起。view-arena.js 点进来才下载这一批文件。 */
import { h } from "./util.js?v=1798404094";
import { sfxToggle } from "./sfx.js?v=1798404094";
import { keyAction } from "./keybinds.js?v=1798404094";
import { schemeToggle } from "./controls.js?v=1798404094";
import { speedToggle } from "./skins.js?v=1798404094";
import { grantXP } from "./progress.js?v=1798404094";
import { createMoba } from "./moba.js?v=1798404094";
import { mobaView, prepare } from "./moba-view.js?v=1798404094";
import { mobaUI } from "./moba-ui.js?v=1798404094";
import { mobaLobby, mobaPay, LOOK3D } from "./moba-menu.js?v=1798404094";
import { face } from "./brawl-show.js?v=1798404094";
import { warmUp } from "./moba-sfx.js?v=1798404094";
import { openStage, closeStage } from "./brawl-view.js?v=1798404094";

/* o：{ api, char 我的角色, name, touch, onChar(角色) 记住选了谁, exit() 退回竞技场 }。返回离开时要做的事 */
export function mobaPage(o) {
  const { api, touch } = o, canvas = h("canvas"), overlay = h("div", { class: "overlay", hidden: true }), pause = h("button", { class: "pause-btn", "aria-label": "暂停", onclick: () => menu() }, "❚❚"), fs = h("div", { class: "fs-game brawl-fs moba-fs lobby" + (touch ? " touch" : "") }, canvas, pause, overlay); document.body.append(fs); document.body.classList.add("no-scroll");
  setTimeout(warmUp, 400); /* 声音在大厅里就先合成好 */
  let game = null, ui = null, L = null, last = null, speed = 1, faces = new Map(); const admin = !!(api.user && api.user.isAdmin);
  const show = (title, lines, buttons) => { overlay.replaceChildren(h("h2", { text: title }), ...lines.map((t) => h("p", { text: t })), h("div", { class: "ov-btns" }, buttons)); overlay.hidden = false; }, exit = () => h("button", { class: "btn", onclick: o.exit }, "退出");
  const stop = () => { overlay.hidden = true; if (ui) ui.destroy(); if (game) game.destroy(); ui = game = null; }, remake = () => { if (!ui) return; ui.destroy(); ui = mobaUI(() => game, opt()); fs.insertBefore(ui.root, pause); };
  const opt = () => ({ touch, face: (id, skin, bg) => face(id, LOOK3D[id] === skin ? skin : "", bg) });
  function menu() {
    if (!game || !overlay.hidden || fs.classList.contains("lobby")) return; if (ui) ui.close(); game.setPaused(true); const sure = (t, say, fn) => () => show(t, [say], [h("button", { class: "btn solid", onclick: () => menu2() }, "再想想"), h("button", { class: "btn", onclick: fn }, "确定")]), menu2 = () => { overlay.hidden = true; menu(); };
    show("暂停", [], [h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; game && game.setPaused(false); } }, "继续"), touch ? schemeToggle(remake) : null, sfxToggle(h), admin ? speedToggle(h, () => speed, (k) => { speed = k; game && game.setSpeed(k); }) : null, h("button", { class: "btn", onclick: sure("认输？", "这一局算输，掉一颗星。", () => { overlay.hidden = true; game.setPaused(false); game.surrender(); }) }, "认输"), h("button", { class: "btn", onclick: sure("回大厅？", "这一局不算，也没有奖励。", () => { stop(); L.home(); }) }, "回大厅"), exit()]);
  }
  const setting = () => show("设置", [], [touch ? schemeToggle() : null, sfxToggle(h), h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; } }, "好了")]);
  function go(q) {
    last = q; stop(); L.enter(); requestAnimationFrame(() => setTimeout(() => { /* 先让进场画面亮出来，再搭地图（第一次要一两秒） */
      if (!fs.isConnected || L.page !== "enter") return; const me = L.char; let G = null; G = game = createMoba(canvas, { char: me, myName: o.name, ...q, touch, view: mobaView, mini: () => ui && ui.mini.getBoundingClientRect(), face: (u) => { const k = u.char.id + u.team; let i = faces.get(k); if (!i) { const s = face(u.char.id, LOOK3D[u.char.id] === u.skin ? u.skin : "", u.team ? "#ff5a4c" : "#3d8dff", true); if (!s) return null; i = new Image(); i.src = s; faces.set(k, i); } return i.complete && i.naturalWidth ? i : null; },
        hooks: { onKey: (c, down) => ui && ui.key(c, down), onEnd: (r, gone) => { const paid = mobaPay(api, r); paid.then(() => grantXP(api, { chars: [me.id], mode: "moba", won: r.win > 0 })); if (gone || game !== G) return; if (ui) ui.close(); G.setQuiet(true); G.setHidden(true); G.setPaused(true); L.result(r, { paid, again: () => go(last) }); } } });
      faces = new Map(); G.setSpeed(speed); G.start(); prepare(G.S.M); G.setPaused(true); ui = mobaUI(() => game, opt()); fs.insertBefore(ui.root, pause); L.lineup(G.lineup(), () => { if (game === G) G.setPaused(false); });
    }, 40));
  }
  const onEsc = (e) => { if (keyAction(e.code) === "pause" && !/INPUT|TEXTAREA/.test(e.target.tagName) && game) { e.preventDefault(); if (ui && ui.page) ui.close(); else menu(); } }, onHide = () => { if (document.hidden && game) menu(); }; addEventListener("keydown", onEsc); document.addEventListener("visibilitychange", onHide);
  try { openStage(canvas, { fog: true }); L = mobaLobby(fs, canvas, { api, char: o.char, name: o.name, touch, onChar: o.onChar, play: go, setting, leave: stop, quit: o.exit }); L.home(); }
  catch (e) { console.warn("开不了 3D", e); show("这个浏览器开不了 3D", ["长夜争锋是 3D 的。换新一点的 Chrome、Edge 或者 Safari 打开就行。", "本来用的就是它们的话，看看浏览器设置里的「硬件加速」是不是关了。"], [exit()]); }
  return () => { removeEventListener("keydown", onEsc); document.removeEventListener("visibilitychange", onHide); stop(); if (L) L.close(); closeStage(); fs.remove(); document.body.classList.remove("no-scroll"); };
}
