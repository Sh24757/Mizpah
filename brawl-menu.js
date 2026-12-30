/* 长夜乱斗的大厅（2026-12-26）：大厅、选角色、选玩法、进场对阵、结算，还有每个角色的奖杯。
   场上的一切在 brawl.js；这里后面那张 3D（角色站在台子上）在 brawl-show.js。样式在 style.css 的「长夜乱斗：大厅」。
   选过什么记在这台设备上（localStorage 的 msj_brawl）；奖杯登录了就跟着账号走（存档里的 cups：{ 角色 id: 几个 }）。 */
import { h, toast } from "./util.js?v=1798662492";
import { CHARACTERS, CLASS_OF, CURRENCY } from "./characters.js?v=1798662492";
import { openCharSelect } from "./charselect.js?v=1798662492";
import { CUP_GIFTS, cupSum, cupLooks, gotLooks, lookOwned } from "./looks.js?v=1798662492";
import { heroOwned, skinsFor, skinOf, setSkin, SKIN_INFO } from "./skins.js?v=1798662492";
import { BRAWL_LEVELS, BRAWL_MAPS, BRAWL_MODES, BRAWL_KITS, shortName } from "./brawl.js?v=1798662492";
import { makeMap, miniMap } from "./brawl-map.js?v=1798662492";
import { makeShow, face } from "./brawl-show.js?v=1798662492";

/* 颜色：[亮, 深]。每种玩法一套，每个职业一套 */
const MODE_C = { solo: ["#79dd63", "#138a5c"], mine: ["#c78cff", "#5a2fc4"], ball: ["#62c0ff", "#2352cf"], lamp: ["#ffb950", "#dc4f24"] };
const CLASS_C = { 剑士: ["#ffc04a", "#dc6414"], 重装: ["#ff8a70", "#b42f34"], 射手: ["#86de66", "#1b8550"], 法师: ["#6cbaff", "#2c50cc"], 刺客: ["#d68cff", "#7029c2"], 辅助: ["#5fe2cf", "#137d90"] };
const tintOf = (c) => CLASS_C[CLASS_OF[c.id]] || CLASS_C.剑士, BLUE_BG = "#3d8dff", RED_BG = "#ff5a4c";
const LOOK3D = { ximeng: "king", yanxin: "sourceKing", chaolin: "tideIllustrated", tengxi: "forestChild" }; /* 这几款皮肤在乱斗里有自己的 3D 样子，别的皮肤都是原版 */
const LIST = CHARACTERS.filter((c) => BRAWL_KITS[c.id]), charOf = (id) => LIST.find((c) => c.id === id) || LIST[0];

/* ================= 小图标 ================= */
const PIC = {
  cup: '<path d="M6 3h12v2h3.4v3.2a4.2 4.2 0 0 1-4.2 4.2h-.4A5.2 5.2 0 0 1 13.4 15v2.6h2.8V21H7.8v-3.4h2.8V15a5.2 5.2 0 0 1-3.4-2.6h-.4a4.2 4.2 0 0 1-4.2-4.2V5H6z" fill="#ffd24a"/><path d="M8.4 5h2.2v6.4C9.2 10.6 8.4 9 8.4 7z" fill="#fff3b8"/>',
  gem: '<path d="M12 2l8 5.4v8.2L12 22l-8-6.4V7.4z" fill="#b45cff"/><path d="M12 2l8 5.4-8 3.4-8-3.4z" fill="#ecc8ff"/>',
  solo: '<path d="M12 1.6c.8 4.4 6.8 6.4 6.8 13A6.8 6.8 0 0 1 12 21.6a6.8 6.8 0 0 1-6.8-7c0-3.4 2.2-4.8 2.4-7.8 2 1 3 2.4 3.2 4.2 1.4-2.2 2-5.6 1.2-9.4z" fill="#ff8a2a"/><path d="M12 11c.6 2 3 2.8 3 5.6a3 3 0 0 1-6 0c0-2 1.6-2.6 3-5.6z" fill="#ffe28a"/>',
  mine: '<path d="M12 2l8 5.4v8.2L12 22l-8-6.4V7.4z" fill="#b45cff"/><path d="M12 2l8 5.4-8 3.4-8-3.4z" fill="#ecc8ff"/>',
  ball: '<circle cx="12" cy="12" r="9.6" fill="#fff6dc"/><g fill="#ff9a3c"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="8" r="2"/><circle cx="19" cy="8" r="2"/><circle cx="7.4" cy="18.4" r="2"/><circle cx="16.6" cy="18.4" r="2"/></g>',
  lamp: '<path d="M12 1.6l8.4 6.6h-2.6L16.4 21H7.6L6.2 8.2H3.6z" fill="#ff7a4a"/><path d="M8.8 10.4h6.4l-.9 8H9.7z" fill="#fff3c4"/>',
  hp: '<path d="M12 21C5 15.6 2.6 12 2.6 8.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.4 1.8C21.4 12 19 15.6 12 21z" fill="#5fe06a"/>', spd: '<path d="M14 1.6L4 13.4h6L8.6 22.4 20 9.6h-6.6z" fill="#6cc4ff"/>', rng: '<path fill-rule="evenodd" d="M12 1.6a10.4 10.4 0 1 1 0 20.8 10.4 10.4 0 1 1 0-20.8zm0 3.6a6.8 6.8 0 1 0 0 13.6 6.8 6.8 0 1 0 0-13.6z" fill="#ffcf5a"/><circle cx="12" cy="12" r="3.2" fill="#ffcf5a"/>',
  atk: '<g><path d="M20.6 2.4l1 1-1.4 5.4L11 18l-5-5 9.2-9.2z" fill="#f4f0ff"/><path d="M4.4 12.6l7 7-1.8 1.8-2.4-2.4-3 3-2.2-2.2 3-3-2.4-2.4z" fill="#ff6a52"/></g>', star: '<path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z" fill="#ffd24a"/>',
  dash: '<path d="M3 5.4h8.4l-2.2 4H3zM1.6 11h7.6l-2.2 4H1.6zM12.6 3.4L22.4 12l-9.8 8.6 3-8.6z" fill="#5fe06a"/>', sup: '<path d="M12 1.6l2.6 5.2L20.4 5l-1.6 5.6L23 14l-5.4 1.8L16.4 22 12 18.4 7.6 22l-1.2-6.2L1 14l4.2-3.4L3.6 5l5.8 1.8z" fill="#ffd24a"/>', trait: '<circle cx="12" cy="12" r="9.6" fill="#c78cff"/><path d="M12 6l1.8 4 4.2.4-3.2 2.8 1 4.2L12 15.2l-3.8 2.2 1-4.2L6 10.4l4.2-.4z" fill="#fff"/>',
  menu: '<path d="M3 5h18v3.4H3zM3 10.3h18v3.4H3zM3 15.6h18V19H3z" fill="#fff"/>', back: '<path d="M15.4 2.6L18.8 6 12.6 12l6.2 6-3.4 3.4L6 12z" fill="#fff"/>', out: '<path d="M5.4 2.8L12 9.4l6.6-6.6 2.6 2.6L14.6 12l6.6 6.6-2.6 2.6L12 14.6l-6.6 6.6-2.6-2.6L9.4 12 2.8 5.4z" fill="#fff"/>', ok: '<path d="M3 12.6L6 9.4l4 4L18.2 5l3 3.2L10 19.6z" fill="#fff"/>', lock: '<path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm3 0h4V7a2 2 0 0 0-4 0z" fill="#fff"/>',
  men: '<g><circle cx="17.4" cy="8.6" r="3.4" fill="#ffe0b0"/><path d="M18 13.2c3.2.2 5 2.6 5 6.6h-5z" fill="#ff8a4a"/><circle cx="9" cy="7.4" r="4.6" fill="#ffe0b0"/><path d="M1 21c0-5 3.4-7.8 8-7.8s8 2.8 8 7.8z" fill="#5aa8ff"/></g>'
};
const ic = (k, cls = "") => { const i = h("i", { class: "bl-i " + cls }); i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PIC[k]}</svg>`; return i; };

/* ================= 选过什么 ================= */
const KEY = "msj_brawl", read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (_) { return {}; } }, write = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...o })); } catch (_) {} };
const pickOf = () => { const o = read(), mode = BRAWL_MODES[o.mode] ? o.mode : "solo", m = (o.maps || {})[mode]; return { mode, map: BRAWL_MAPS[m] && BRAWL_MAPS[m].mode === mode ? m : "", level: BRAWL_LEVELS[o.level] ? o.level : "normal" }; };
const mapsOf = (mode) => Object.entries(BRAWL_MAPS).filter(([, M]) => M.mode === mode), minis = {}, mini = (id) => (minis[id] = minis[id] || miniMap(makeMap(id, false), 4).toDataURL());

const HELP = ["三格弹药，打一下少一格，会自己装回来。", "打中人就攒大招。攒满了，脚下那一圈会亮。", "几秒没挨打，血会自己回，打不过先躲一躲。", "躲进草丛，对面要走得很近才看得见；你一出手就露出来了。", "墙能挡住飞过来的东西，有的大招能把墙砸碎。"];
const KEYS = { touch: "左边摇杆走路。红色的攻击键点一下自动瞄，拖着能自己瞄，松手出手；黄色的大招键一样用；绿色的妙具键点一下就用。", pc: "WASD 走路，鼠标瞄准，左键攻击（按住一直打），右键大招（按住看范围，松手放），空格用妙具。" };

/* fs：全屏那一层；canvas：游戏画布。o：{ api, char, name, touch, onChar(角色), play({ mode, map, level }), setting() 打开设置, leave() 这一局不要了, quit() 退出 }。浏览器开不了 3D 会抛错 no-webgl */
export function brawlLobby(fs, canvas, o) {
  const box = h("div", { class: "bl", hidden: true }), show = makeShow(canvas), signed = !!o.api.user; let char = o.char, q = pickOf(), cups = (signed ? null : read().cups) || {}, coin = null, page = "", timer = 0; fs.append(box);
  const fmt = (v) => v.toLocaleString("en-US"), cupOf = (id) => cups[id] || 0, total = () => cupSum(cups), look = (c) => { const k = skinOf(c); return LOOK3D[c.id] === k ? k : ""; }, skin3 = (id, k) => (LOOK3D[id] === k ? k : "");
  const sync = async () => { if (!signed) return; try { const p = await o.api.getPlayer(); if (!p) return; coin = p.crystals || 0; cups = { ...(p.cups || {}) }; if (cupLooks(p)) cupClaim(o.api).then((t) => t && toast(t, 4000)).catch(() => {}); /* 出奖励以前奖杯就够了的，进大厅补上 */ if (page === "home") home(); else for (const e of box.querySelectorAll(".coin b")) e.textContent = fmt(coin); } catch (_) {} };

  /* 换一页。cls 决定样子；gl 后面要不要 3D */
  function open(name, cls, kids, gl = true) { clearTimeout(timer); box.onclick = null; page = name; box.className = "bl bl-" + cls; box.replaceChildren(...kids.flat().filter(Boolean)); box.hidden = false; fs.classList.add("lobby"); if (gl) show.start(); else show.stop(); }
  const hide = () => { clearTimeout(timer); box.onclick = null; page = ""; box.hidden = true; box.replaceChildren(); fs.classList.remove("lobby"); show.stop(); };
  const tone = (el, c) => { el.style.setProperty("--c0", c[0]); el.style.setProperty("--c1", c[1]); return el; };
  const btn = (cls, kids, fn) => h("button", { class: "bl-btn " + cls, onclick: fn }, kids), cup = (n, cls = "") => h("span", { class: "bl-cup " + cls }, ic("cup"), h("b", { text: String(n) })), gems = () => (coin == null ? null : h("span", { class: "bl-cup pill coin" }, ic("gem"), h("b", { text: fmt(coin) })));
  const klass = (c) => tone(h("span", { class: "bl-class", text: CLASS_OF[c.id] || "" }), tintOf(c)), title = (c) => [h("h1", { text: shortName(c) }), h("div", {}, klass(c), cup(cupOf(c.id)))];
  const top = (t, back) => h("div", { class: "bl-top" }, btn("sq", [ic("back")], back), h("h2", { text: t }), h("span", { class: "bl-gap" }), cup(total(), "pill"), gems());
  const pic = (id, skin, bg, cls = "bl-face") => { const old = face(id, skin, bg, true), i = h("img", { class: cls, alt: "", draggable: "false", src: old || null }); if (!old) show.later(i, () => { i.src = face(id, skin, bg); }); return i; };
  /* 角色站的那个框：点一下出招，按着左右拖能转 */
  function spot(list, tint, mode = "") {
    const el = h("div", { class: "bl-spot" }); let x = null, far = 0; el.addEventListener("pointerdown", (e) => { x = e.clientX; far = 0; try { el.setPointerCapture(e.pointerId); } catch (_) {} }); el.addEventListener("pointermove", (e) => { if (x == null) return; const d = e.clientX - x; x = e.clientX; far += Math.abs(d); show.spin(d * 0.013); });
    for (const k of ["pointerup", "pointercancel"]) el.addEventListener(k, () => { if (x != null && far < 6 && k === "pointerup") show.flourish(); x = null; }); show.set({ spot: el, list, tint, mode }); return el;
  }

  /* ================= 大厅 ================= */
  function home() {
    q = pickOf(); const M = BRAWL_MODES[q.mode], c = char;
    open("home", "home", [
      spot([{ id: c.id, skin: look(c) }], MODE_C[q.mode], q.mode),
      h("div", { class: "bl-top" }, h("div", { class: "bl-me", role: "button", tabindex: "0", title: "奖杯奖励", onclick: gifts }, pic(c.id, look(c), tintOf(c)[0]), h("div", {}, h("b", { text: o.name }), cup(total()), nextGift())), h("span", { class: "bl-gap" }), gems(), btn("sq", [ic("menu")], o.setting), btn("sq", [ic("out")], o.quit)),
      h("div", { class: "bl-side" }, btn("tall", [ic("men"), "角色"], chars), btn("tall", [h("i", { class: "bl-i q" }, "?"), "怎么玩"], help)),
      h("div", { class: "bl-name" }, title(c)),
      h("div", { class: "bl-foot" }, tone(btn("mode", [ic(q.mode, "big"), h("span", {}, h("b", { text: M.name }), h("small", { text: `${M.tag} · ${q.map ? BRAWL_MAPS[q.map].name : "随机场地"} · ${BRAWL_LEVELS[q.level].name}` })), h("em", { text: "换" })], modes), MODE_C[q.mode]), btn("go", ["对战"], play))]);
  }
  const play = () => { if (!heroOwned(char)) { char = LIST[0]; o.onChar(char); } o.play({ mode: q.mode, map: q.map, level: q.level }); };

  /* 奖杯奖励：所有角色的奖杯加起来，到数送名片边框。点左上角自己的名字能看 */
  const nextGift = () => { const g = CUP_GIFTS.find((x) => !lookOwned("frame", x.id)); return g ? h("small", { class: "bl-next", text: `再 ${Math.max(1, g.cup - total())} 个送边框 ›` }) : null; };
  function gifts() {
    const sum = total(), el = h("div", { class: "bl-pop", onclick: (e) => { if (e.target === el) el.remove(); } }, h("div", { class: "bl-card" }, h("h3", { text: "奖杯奖励" }), h("p", { text: `所有角色的奖杯加起来，现在有 ${sum} 个。到数就送，后来掉了也不收回。` }),
      CUP_GIFTS.map((x) => { const got = signed && lookOwned("frame", x.id); return h("div", { class: "bl-giftrow" }, h("div", { class: "look-card", "data-frame": x.id, "data-bg": "night" }, h("div", { class: "look-card-in" }, h("b", { text: o.name }))), h("div", {}, h("b", { text: `名片边框「${x.name}」` }), h("small", { text: got ? "✓ 已经是你的了，去「名片与装扮」里换上" : signed ? `${Math.min(sum, x.cup)} / ${x.cup}` : `满 ${x.cup} 个送，登录以后才算` }), h("i", { class: "bl-giftbar" }, h("i", { style: `width:${got ? 100 : Math.min(100, 100 * sum / x.cup)}%` })))); }), btn("ok", ["知道了"], () => el.remove()))); box.append(el);
  }
  function help() {
    const el = h("div", { class: "bl-pop", onclick: (e) => { if (e.target === el) el.remove(); } }, h("div", { class: "bl-card" }, h("h3", { text: "怎么玩" }), h("p", {}, h("b", { text: o.touch ? "手机" : "电脑" }), KEYS[o.touch ? "touch" : "pc"]), h("ul", {}, HELP.map((t) => h("li", { text: t }))), ...Object.entries(BRAWL_MODES).map(([k, M]) => h("p", {}, ic(k), h("b", { text: M.name }), M.say)), btn("ok", ["知道了"], () => el.remove()))); box.append(el);
  }

  /* ================= 选角色 ================= */
  function chars() {
    let c = char; const info = h("div", { class: "bl-info" }), name = h("div", { class: "bl-name" }), foot = h("div", { class: "bl-foot" }), have = LIST.filter(heroOwned).length;
    const cards = LIST.slice().sort((a, b) => heroOwned(b) - heroOwned(a)).map((k) => tone(h("button", { class: "bl-hero" + (heroOwned(k) ? "" : " no"), "data-id": k.id, onclick: () => pick(k) }, pic(k.id, look(k), tintOf(k)[0]), h("b", { text: shortName(k) }), heroOwned(k) ? cup(cupOf(k.id)) : ic("lock", "lk")), tintOf(k)));
    const bar = (i, n, v, max, t) => h("div", { class: "bl-stat" }, ic(i), h("span", { text: n }), h("div", {}, h("i", { style: `width:${Math.max(6, Math.min(100, Math.round(100 * v / max)))}%` })), h("b", { text: t }));
    function draw() {
      const K = BRAWL_KITS[c.id], own = heroOwned(c), L3 = LOOK3D[c.id], alt = own && L3 && skinsFor(c).includes(L3); name.replaceChildren(...title(c));
      info.replaceChildren(bar("hp", "血量", K.hp, 5200, String(K.hp)), bar("spd", "速度", K.spd - 170, 84, K.spd >= 238 ? "快" : K.spd >= 222 ? "中" : "慢"), bar("rng", "射程", Math.sqrt(K.reach), 25, K.reach > 400 ? "远" : K.reach > 240 ? "中" : "近"),
        ...[["atk", "攻击"], ["dash", "妙具"], ["sup", "大招"], ["trait", "特点"]].map(([k, t]) => h("div", { class: "bl-say" }, ic(k), h("p", {}, h("b", { text: K.say[k][0] }), h("small", { text: t }), h("br"), K.say[k][1]))));
      if (alt) info.prepend(h("div", { class: "bl-skin" }, h("span", { text: "样子" }), [["classic", "原版"], [L3, SKIN_INFO[L3].name]].map(([k, t]) => h("button", { class: (look(c) || "classic") === k ? "on" : "", onclick: () => { setSkin(c, k); show.set({ list: [{ id: c.id, skin: look(c) }] }); show.flourish(0, "sup"); draw(); } }, t))));
      foot.replaceChildren(own ? btn("ok", ["用" + (shortName(c).length > 3 ? "这个" : shortName(c))], () => { char = c; o.onChar(c); home(); }) : btn("go", [ic("lock"), "去解锁"], () => openCharSelect({ title: "解锁角色", current: c.id, owned: "mine", onPick: (k) => { char = k; o.onChar(k); sync(); chars(); }, onCancel: () => { sync(); chars(); } }))); for (const e of cards) e.classList.toggle("on", e.dataset.id === c.id); info.scrollTop = 0;
    }
    const pick = (k) => { if (k === c) { show.flourish(); return; } c = k; show.set({ list: [{ id: c.id, skin: look(c) }], tint: tintOf(c) }); show.flourish(0, 0); draw(); };
    open("chars", "chars", [spot([{ id: c.id, skin: look(c) }], tintOf(c)), top(`角色 ${have}/${LIST.length}`, home), name, info, h("div", { class: "bl-grid" }, cards), foot]); draw(); const on = box.querySelector(".bl-hero.on"); if (on) on.scrollIntoView({ block: "nearest", inline: "center" });
  }

  /* ================= 选玩法、场地、对手 ================= */
  function modes() {
    const body = h("div", { class: "bl-body" }), put = (k, v) => () => { write(k === "map" ? { mode: q.mode, maps: { ...(read().maps || {}), [q.mode]: v } } : { [k]: v }); q = pickOf(); draw(); };
    function draw() {
      body.replaceChildren(h("div", { class: "bl-cards" }, Object.entries(BRAWL_MODES).map(([k, M]) => tone(h("button", { class: "bl-modecard" + (q.mode === k ? " on" : ""), onclick: put("mode", k) }, h("em", { text: M.tag }), ic(k, "huge"), h("b", { text: M.name }), h("small", { text: M.goal }), q.mode === k ? ic("ok", "tick") : null), MODE_C[k]))),
        h("p", { class: "bl-note", text: BRAWL_MODES[q.mode].say }),
        h("div", { class: "bl-two" }, h("div", {}, h("h4", { text: "场地" }), h("div", { class: "bl-maps" }, h("button", { class: q.map ? "" : "on", onclick: put("map", "") }, h("span", { class: "bl-any", text: "?" }), h("b", { text: "随机" })), mapsOf(q.mode).map(([id, m]) => h("button", { class: q.map === id ? "on" : "", onclick: put("map", id) }, h("img", { src: mini(id), alt: "", draggable: "false" }), h("b", { text: m.name }))))),
          h("div", {}, h("h4", { text: "对手" }), h("div", { class: "bl-levels" }, Object.entries(BRAWL_LEVELS).map(([k, L]) => h("button", { class: k + (q.level === k ? " on" : ""), onclick: put("level", k) }, h("b", { text: L.name }), h("small", { text: `${CURRENCY.name} ×${L.pay}` })))))));
    }
    open("modes", "modes", [top("选玩法", home), body, h("div", { class: "bl-foot" }, btn("ok", ["选好了"], home))], false); draw();
  }

  /* ================= 进场：谁对谁 ================= */
  /* 先把字亮出来，场地在后面搭；搭好了再把人填上 */
  const goal = (mode, t) => { const M = BRAWL_MODES[mode]; return h("div", { class: "bl-goal" }, ic(mode, "huge"), h("h1", { text: M.name }), h("b", { text: M.goal }), h("small", { text: t })); };
  function enter(p) { open("enter", "enter " + (p.mode === "solo" ? "solo" : "team"), [tone(h("div", { class: "bl-vs" }, goal(p.mode, "正在进场…")), MODE_C[p.mode])], false); }
  function lineup(L, info, done) {
    if (page !== "enter") return; const card = (u, bg) => tone(h("div", { class: "bl-who" + (u.me ? " me" : "") }, pic(u.id, skin3(u.id, u.skin), bg || tintOf(charOf(u.id))[0]), h("b", { text: u.name })), tintOf(charOf(u.id))), first = !read().played, line = (t, cls, bg) => h("div", { class: "bl-line " + cls }, L.filter((u) => u.team === t).map((u) => card(u, bg))); write({ played: 1 });
    box.firstChild.replaceChildren(...(info.mode === "solo" ? [goal(info.mode, info.map), h("div", { class: "bl-ten" }, L.map((u) => card(u)))] : [line(1, "red", RED_BG), goal(info.mode, info.map), line(0, "blue", BLUE_BG)]), h("p", { class: "bl-tip", text: first ? KEYS[o.touch ? "touch" : "pc"] : HELP[Math.floor(Math.random() * HELP.length)] }));
    const jobs = () => { if (page === "enter") { show.work(); requestAnimationFrame(jobs); } }; jobs(); /* 这时 3D 归场地用，头像一帧拍一个 */
    const end = () => { if (page === "enter") { hide(); done(); } }; timer = setTimeout(end, first ? 4600 : 2300); setTimeout(() => { if (page === "enter") box.onclick = end; }, 350); /* 点一下就跳过 */
  }

  /* ================= 结算 ================= */
  /* r：brawl.js 给的结果；a：{ paid 存源晶和奖杯的结果（一句话）, again, watch }。返回 { done(名字) }：后面的人打完了，写上谁赢了 */
  function result(r, a) {
    const solo = r.mode === "solo", me = r.units.find((u) => u.me), M = BRAWL_MODES[r.mode], tie = !solo && r.win === 0, good = solo ? r.rank <= 4 : r.win > 0, word = solo ? (r.rank === 1 ? "活到最后" : `第 ${r.rank} 名`) : tie ? "平局" : good ? "胜利" : "失败", tint = good ? (solo && r.rank > 1 ? ["#7cc4ff", "#2f5ccc"] : ["#ffd35a", "#e2821c"]) : tie ? ["#a9b6d8", "#4a5a8c"] : ["#a08cc8", "#3c2c66"];
    const mates = solo ? [me] : [me, ...r.units.filter((u) => u.team === me.team && !u.me)], star = r.units.find((u) => u.id === r.star), before = r.before ?? cupOf(me.char), after = Math.max(0, before + r.cups), d = after - before; cups = { ...cups, [me.char]: after }; if (!signed) write({ cups }); if (coin != null && r.before == null) coin += r.reward; r.before = before; /* 看完别人打完会再开一次：别算两遍 */
    const say = solo ? (r.rank === 1 ? `${r.total} 个人里，最后站着的是你` : r.by ? `被 ${r.by} 击倒` : "被长夜之雾吞没") : r.mode === "lamp" ? `长明灯 ${r.score[me.team]}% 比 ${r.score[1 - me.team]}%` : `${r.score[me.team]} 比 ${r.score[1 - me.team]}`, last = h("small", { text: r.winner && r.rank > 1 ? `最后站着的是 ${r.winner}` : "" }), line = h("p", { class: "bl-paid" }), num = h("b", { text: String(before) }), n = fmt;
    const tiles = (solo ? [[r.kills, "击倒"], [n(r.dealt), "伤害"], [r.lights, "灯火"], [`${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, "0")}`, "活了多久"]] : [[r.kills, "击倒"], [r.deaths, "倒下"], [n(r.dealt), "伤害"], r.mode === "ball" ? [r.goals, "进球"] : [n(r.healed), "治疗"]]).map(([v, t]) => h("div", {}, h("b", { text: String(v) }), h("small", { text: t })));
    const see = solo && !r.winner && r.rank > 1 && a.watch ? btn("blue", ["看他们打完"], () => { hide(); a.watch(); }) : null; a.paid.then((t) => { line.textContent = t || ""; });
    open("result", "result " + (solo ? "solo" : "team"), [spot(mates.map((u) => ({ id: u.char, skin: skin3(u.char, u.skin), win: solo ? r.rank === 1 : r.win > 0, sad: !good && !tie })), tint),
      h("div", { class: "bl-title" }, h("h1", { class: good ? "win" : tie ? "" : "lose", text: word }), h("b", { text: say }), last),
      solo ? null : h("div", { class: "bl-names" }, [mates[1], mates[0], mates[2]].map((u) => h("div", { class: u.me ? "me" : "" }, star && star.id === u.id ? h("em", {}, ic("star"), "明星玩家") : null, h("b", { text: u.name }), h("small", {}, h("span", { text: `击倒 ${u.kills}` }), h("span", { text: `伤害 ${n(u.dealt)}` }))))),
      h("div", { class: "bl-sum" }, h("div", { class: "bl-gains" }, h("div", { class: "bl-gain" }, ic("cup", "big"), num, h("em", { class: d > 0 ? "up" : d < 0 ? "down" : "", text: d >= 0 ? `+${d}` : String(d) })), h("div", { class: "bl-gain" }, ic("gem", "big"), h("b", { text: `+${r.reward}` }), h("em", { text: CURRENCY.name }))), h("div", { class: "bl-tiles" }, tiles), !solo && star && star.team !== me.team ? h("p", { class: "bl-paid" }, ic("star"), `明星玩家在对面：${star.name}`) : null, line),
      h("div", { class: "bl-foot" }, see, btn("blue", ["回大厅"], () => { o.leave(); home(); }), btn("go", ["再来一局"], a.again))]);
    if (d) { let k = 0; const step = () => { if (page !== "result") return; k = Math.min(1, k + 0.05); num.textContent = String(Math.round(before + d * k)); if (k < 1) requestAnimationFrame(step); }; setTimeout(step, 500); }
    return { done(name) { r.winner = name; last.textContent = `最后站着的是 ${name}`; if (see) see.remove(); } };
  }

  return { home() { home(); sync(); }, enter, lineup, result, hide, get page() { return page; }, get char() { return char; }, get pick() { return q; }, close() { hide(); box.remove(); }, show, _: { chars, modes, help } };
}

/* 一局打完：源晶和奖杯一起存进账号。没存上才返回一句话 */
export async function brawlPay(api, r, id) {
  if (!api.user) return r.reward ? `登录后能拿 ${CURRENCY.icon} ${r.reward}` : ""; if (!r.reward && !r.cups) return "";
  let add = [];
  try {
    await api.editPlayer((p) => { /* 奖杯、源晶、到数送的边框记在同一笔；可能会被叫好几遍，别往外攒 */
      const cups = { ...(p.cups || {}) }; cups[id] = Math.max(0, (cups[id] || 0) + r.cups); const g = cupLooks(p, cups); add = g ? g.add : [];
      return { crystals: (p.crystals || 0) + r.reward, cups, ...(g ? { looks: g.looks } : {}) };
    });
    gotLooks(add); return giftSay(add);
  } catch (e) { return "没存上：" + api.errText(e); }
}
const giftSay = (add) => (add.length ? `奖杯满 ${add.at(-1).cup} 了，送你名片边框${add.map((x) => `「${x.name}」`).join("")}` : "");
async function cupClaim(api) { let add = []; await api.editPlayer((p) => { const g = cupLooks(p); add = g ? g.add : []; return g ? { looks: g.looks } : null; }); gotLooks(add); return giftSay(add); }
