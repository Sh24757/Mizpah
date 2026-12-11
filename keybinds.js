// 电脑键位：玩家可以自己改。存在这台设备（localStorage msj_keys），登录了还会存进账号（players 存档的 keys），
// 换设备登录也是同一套，直到玩家自己再改。竞技场、不死长夜、按键说明都从这里读。
import { h, toast } from "./util.js?v=1796950841";

export const ACTIONS = [
  ["left", "往左走"], ["right", "往右走"], ["jump", "跳 / 忍斗往里走"], ["down", "下 / 下砸 / 忍斗往外走"],
  ["attack", "攻击（按住 = 重击）"], ["heavy", "重击"], ["dodge", "闪避"], ["skill", "大招"], ["spell", "六生相"], ["pause", "暂停"]
];
export const DEFAULT_KEYS = {
  left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], jump: ["KeyW", "ArrowUp", "KeyK", "Space"], down: ["KeyS", "ArrowDown"],
  attack: ["KeyJ"], heavy: ["KeyL"], dodge: ["KeyI", "ShiftLeft", "ShiftRight"], skill: ["KeyU"], spell: ["KeyO"], pause: ["Escape", "KeyP"]
};

const clean = (o) => { const r = {}; for (const [a] of ACTIONS) r[a] = Array.isArray(o && o[a]) && o[a].length ? o[a].filter((c) => typeof c === "string").slice(0, 4) : DEFAULT_KEYS[a].slice(); return r; };
let binds = (() => { try { return clean(JSON.parse(localStorage.getItem("msj_keys") || "null")); } catch (_) { return clean(null); } })();
let map = null;
const rebuild = () => { map = {}; for (const [a] of ACTIONS) for (const c of binds[a]) if (!map[c]) map[c] = a; };
rebuild();

export const getBinds = () => binds;
export const keyAction = (code) => map[code] || null;   // 按下的键是哪个动作
export const keysFor = (a) => binds[a] || [];

// 键的名字（给人看的）
const NAMES = { Space: "空格", ShiftLeft: "左Shift", ShiftRight: "右Shift", ControlLeft: "左Ctrl", ControlRight: "右Ctrl", AltLeft: "左Alt", AltRight: "右Alt",
  ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Escape: "Esc", Enter: "回车", Tab: "Tab", Backspace: "退格", CapsLock: "大写锁",
  Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", Backslash: "\\", BracketLeft: "[", BracketRight: "]", Minus: "-", Equal: "=", Backquote: "`" };
export const keyName = (c) => NAMES[c] || (c.startsWith("Key") ? c.slice(3) : c.startsWith("Digit") ? c.slice(5) : c.startsWith("Numpad") ? "小键盘" + c.slice(6) : c);

let api = null, saveT = null;
function persist(toAccount = true) {
  try { localStorage.setItem("msj_keys", JSON.stringify(binds)); } catch (_) {}
  rebuild();
  if (toAccount && api && api.user) { // 存进账号（合并进玩家存档，不动源晶和角色）
    clearTimeout(saveT);
    saveT = setTimeout(async () => { try { const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }; await api.savePlayer({ ...p, keys: binds, __keys: true }); } catch (_) { toast("键位存进账号失败，这台设备上已经记住了"); } }, 400);
  }
}
// 登录后从账号读回键位（账号里有就用账号的）
export function initKeybinds(backend) {
  api = backend;
  api.onAuth(async (u) => {
    if (!u) return;
    try { const p = await api.getPlayer(); if (p && p.keys) { binds = clean(p.keys); persist(false); } else if (localStorage.getItem("msj_keys")) persist(true); } catch (_) {}
  });
}
export function setKey(action, code) {
  for (const [a] of ACTIONS) if (a !== action) binds[a] = binds[a].filter((c) => c !== code); // 这个键原来属于别的动作：从那边拿掉
  for (const [a] of ACTIONS) if (!binds[a].length) binds[a] = DEFAULT_KEYS[a].filter((c) => !Object.values(binds).flat().includes(c)).slice(0, 1); // 被拿空的动作：补回一个没人用的默认键
  binds[action] = [code];
  persist();
}
export function resetKeys() { binds = clean(null); persist(); }

// 设置里的“键位”面板：点一个动作，再按一个键，就改成那个键
export function keybindPanel() {
  const box = h("div", { class: "kb-panel" });
  let waiting = null;
  const listen = (e) => {
    if (!waiting) return; e.preventDefault(); e.stopPropagation();
    const a = waiting; waiting = null; removeEventListener("keydown", listen, true);
    if (e.code !== "Escape" || a === "pause") setKey(a, e.code);
    draw();
  };
  const draw = () => box.replaceChildren(
    ...ACTIONS.map(([a, name]) => h("div", { class: "kb-row" }, h("span", { class: "kb-name", text: name }),
      h("button", { class: "kb-key" + (waiting === a ? " wait" : ""), onclick: () => { waiting = a; addEventListener("keydown", listen, true); draw(); } },
        waiting === a ? "按一个键…（Esc 取消）" : binds[a].map(keyName).join(" / ")))),
    h("div", { class: "kb-foot" }, h("button", { class: "btn small ghost", onclick: () => { resetKeys(); draw(); } }, "恢复默认"),
      h("span", { class: "muted", text: api && api.user ? "已登录：改了会存进账号，换设备登录也一样" : "没登录：只记在这台设备上，登录后会存进账号" })));
  draw();
  return box;
}

