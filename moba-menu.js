/* 长夜争锋的大厅（2026-12-27）：大厅、选英雄、准备（位置、六生相、对手）、进场、结算，还有段位。
   后面那张 3D（角色站在台子上）跟长夜乱斗共用 brawl-show.js，样式也大多共用 style.css 的 .bl-。
   选过什么记在这台设备上（localStorage 的 msj_moba）；段位登录了就跟着账号走（存档里的 moba：{ star 几颗星, w 赢几局, l 输几局 }）。 */
import { h } from "./util.js?v=1798851446";
import { CHARACTERS, CLASS_OF, CURRENCY } from "./characters.js?v=1798851446";
import { openCharSelect } from "./charselect.js?v=1798851446";
import { heroOwned, skinsFor, skinOf, setSkin, SKIN_INFO } from "./skins.js?v=1798851446";
import { SPELLS, getSpell, setSpell } from "./spells.js?v=1798851446";
import { MOBA_LEVELS, ROLES, SPELL_SAY, SPELL_CD, fitRole, shortName } from "./moba.js?v=1798851446";
import { KITS, skillSay } from "./moba-kits.js?v=1798851446";
import { ITEMS } from "./moba-items.js?v=1798851446";
import { SKILL_IC, SPELL_IC } from "./moba-icons.js?v=1798851446";
import { pic } from "./moba-ui.js?v=1798851446";
import { makeShow, face } from "./brawl-show.js?v=1798851446";

/* ================= 段位 ================= */
export const RANKS = [["萤火", 3, "#b8f07a"], ["烛光", 4, "#ffd98a"], ["灯笼", 5, "#ff9a5a"], ["篝火", 5, "#ff6a4a"], ["灯塔", 6, "#8fd0ff"], ["星河", 6, "#c8a0ff"], ["长明", 1e9, "#ffe27a"]]; /* 名字、几颗星满、颜色 */
export const CAP = { easy: 12, normal: 23, hard: 1e9 }; /* 打简单、普通，星星最多涨到这里 */
export const rankOf = (star) => { let s = Math.max(0, star || 0); for (const [n, k, c] of RANKS) { if (s < k) return { n, s, k, c }; s -= k; } return { n: "长明", s, k: 1e9, c: "#ffe27a" }; };

const CLASS_C = { 剑士: ["#ffc04a", "#dc6414"], 重装: ["#ff8a70", "#b42f34"], 射手: ["#86de66", "#1b8550"], 法师: ["#6cbaff", "#2c50cc"], 刺客: ["#d68cff", "#7029c2"], 辅助: ["#5fe2cf", "#137d90"] }, tintOf = (c) => CLASS_C[CLASS_OF[c.id]] || CLASS_C.剑士, NIGHT = ["#7f8cff", "#2a2478"];
export const LOOK3D = { ximeng: "king", yanxin: "sourceKing", chaolin: "tideIllustrated", tengxi: "forestChild" }; /* 这几款皮肤有自己的 3D 样子 */
const LIST = CHARACTERS.filter((c) => KITS[c.id]), charOf = (id) => LIST.find((c) => c.id === id) || LIST[0], look = (c) => { const k = skinOf(c); return LOOK3D[c.id] === k ? k : ""; }, skin3 = (id, k) => (LOOK3D[id] === k ? k : "");
const IC = { back: ["back", "#ffffff", "#ffffff"], out: ["out", "#ffffff", "#ffffff"], menu: ["menu", "#ffffff", "#ffffff"], lock: ["lock", "#ffffff", "#ffffff"], star: ["star", "#ffd24a", "#c8841c"], dim: ["star", "#6a5fa8", "#4a3f88"], gem: ["gem", "#c98cff", "#7a2ae0"], men: ["men", "#8fc8ff", "#ff9a5a"], book: ["book", "#c8a0ff", "#5a34a8"], sword: ["sword", "#e6edfa", "#c8841c"], life: ["heart", "#6fe07a", "#2a8a44"], spd: ["dash", "#8fd0ff", "#2456a8"], eye: ["eye", "#ffcf5a", "#8a5a1c"] }, ic = (k, cls = "") => pic(IC[k], "bl-i " + cls, false);

const KEY = "msj_moba", read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (_) { return {}; } }, write = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...o })); } catch (_) {} };
const ROLE_SAY = { top: "一个人守上路，血厚的合适", jungle: "在野区打怪，有机会就去抓人", mid: "中间那条路，离哪儿都近", bot: "下路，跟游走一起，后期最痛", sup: "跟着发育路，保护大家" };
const HELP = ["三条路一直出小兵。小兵先吃塔的伤害，跟着小兵一起推塔；自己走进塔的圈里会很痛。", "小兵、野怪最后一下是你打死的，金币最多。金币买装备，屏幕左边会提醒你现在买得起哪件。", "升级了技能上面会出现「+」，点一下升级。大招 4 级才能学。", "钻进草丛，对面要走得很近才看得见你。", "野区里带光圈的两只大怪，打掉会给你一个好处。河里有两只更大的：唤潮者让全队更痛，长夜之影让三条路都出影兵。", "血少了就按回城，站着别动 6 秒，回家回满。", "右上角的「叫」能喊队友：集合、一起推、撤退。喊完 20 秒才能再喊。", "推掉路上的三座塔，再打碎最里面的水晶就赢。"];
const HOWTO = { touch: "左边摇杆走路。右下角大的是普攻，按住一直打；旁边小的两个，一个专打小兵，一个专打塔。三个技能点一下自动瞄，按着拖能自己瞄，松手放出去，拖回来就不放。左上角小地图按住能看别的地方。", pc: "WASD 走路，鼠标瞄准。左键或者空格普攻，按住一直打；1 2 3 放技能（按住看范围，松手放），F 六生相，C 主动装备，B 回城，G 商店，Tab 战绩。" };

/* fs：全屏那一层；canvas：游戏画布。o：{ api, char, name, touch, onChar(角色), play({ role, spell, level }), setting(), leave() 这一局不要了, quit() }。开不了 3D 会抛错 no-webgl */
export function mobaLobby(fs, canvas, o) {
  const box = h("div", { class: "bl", hidden: true }), show = makeShow(canvas), signed = !!o.api.user; let char = o.char, coin = null, rec = signed ? { star: 0, w: 0, l: 0 } : { star: 0, w: 0, l: 0, ...read().rec }, page = "", timer = 0; fs.append(box);
  const pickOf = () => { const s = read(), roles = s.roles || {}; return { role: ROLES[roles[char.id]] ? roles[char.id] : fitRole(char.id), level: MOBA_LEVELS[s.level] ? s.level : "normal", spell: getSpell() }; }; let q = pickOf();
  const sync = async () => { if (!signed) return; try { const p = await o.api.getPlayer(); if (!p) return; coin = p.crystals || 0; rec = { star: 0, w: 0, l: 0, ...(p.moba || {}) }; if (page === "home") home(); } catch (_) {} };
  function open(name, cls, kids, gl = true) { clearTimeout(timer); box.onclick = null; page = name; box.className = "bl mo bl-" + cls; box.replaceChildren(...kids.flat().filter(Boolean)); box.hidden = false; fs.classList.add("lobby"); if (gl) show.start(); else show.stop(); }
  const hide = () => { clearTimeout(timer); box.onclick = null; page = ""; box.hidden = true; box.replaceChildren(); fs.classList.remove("lobby"); show.stop(); };
  const tone = (el, c) => { el.style.setProperty("--c0", c[0]); el.style.setProperty("--c1", c[1]); return el; }, btn = (cls, kids, fn) => h("button", { class: "bl-btn " + cls, onclick: fn }, kids), fmt = (v) => v.toLocaleString("en-US"), gems = () => (coin == null ? null : h("span", { class: "bl-cup pill coin" }, ic("gem"), h("b", { text: fmt(coin) })));
  const badge = (star, big) => { const R = rankOf(star), n = Math.min(R.k, 6); return h("span", { class: "mo-rank" + (big ? " big" : ""), style: `--rc:${R.c}` }, h("b", { text: R.n }), h("span", {}, R.k > 100 ? [ic("star"), h("em", { text: String(R.s) })] : [Array.from({ length: n }, (_, i) => ic(i < R.s ? "star" : "dim")), h("em", { class: "n", text: `${R.s}/${R.k}` })].flat())); };
  const klass = (c) => tone(h("span", { class: "bl-class", text: CLASS_OF[c.id] || "" }), tintOf(c)), title = (c) => [h("h1", { text: shortName(c) }), h("div", {}, klass(c), h("span", { class: "mo-role", text: ROLES[pickOf().role] }))], top = (t, back) => h("div", { class: "bl-top" }, btn("sq", [ic("back")], back), h("h2", { text: t }), h("span", { class: "bl-gap" }), badge(rec.star), gems());
  const img = (id, skin, bg, cls = "bl-face") => { const old = face(id, skin, bg, true), i = h("img", { class: cls, alt: "", draggable: "false", src: old || null }); if (!old) show.later(i, () => { i.src = face(id, skin, bg); }); return i; };
  function spot(list, tint) { const el = h("div", { class: "bl-spot" }); let x = null, far = 0; el.addEventListener("pointerdown", (e) => { x = e.clientX; far = 0; try { el.setPointerCapture(e.pointerId); } catch (_) {} }); el.addEventListener("pointermove", (e) => { if (x == null) return; const d = e.clientX - x; x = e.clientX; far += Math.abs(d); show.spin(d * 0.013); }); for (const k of ["pointerup", "pointercancel"]) el.addEventListener(k, () => { if (x != null && far < 6 && k === "pointerup") show.flourish(); x = null; }); show.set({ spot: el, list, tint, mode: "" }); return el; }

  /* ================= 大厅 ================= */
  function home() {
    q = pickOf(); const c = char, sp = SPELLS.find((s) => s.id === q.spell) || SPELLS[0]; open("home", "home", [spot([{ id: c.id, skin: look(c) }], NIGHT),
      h("div", { class: "bl-top" }, h("div", { class: "bl-me" }, img(c.id, look(c), tintOf(c)[0]), h("div", {}, h("b", { text: o.name }), badge(rec.star))), h("span", { class: "bl-gap" }), gems(), btn("sq", [ic("menu")], o.setting), btn("sq", [ic("out")], o.quit)),
      h("div", { class: "bl-side" }, btn("tall", [ic("men"), "英雄"], chars), btn("tall", [ic("sword"), "装备"], items), btn("tall", [h("i", { class: "bl-i q" }, "?"), "怎么玩"], help)), h("div", { class: "bl-name" }, title(c)),
      h("div", { class: "bl-foot" }, tone(btn("mode", [pic(SPELL_IC[sp.id], "bl-i big mo-sp"), h("span", {}, h("b", { text: ROLES[q.role] }), h("small", { text: `${sp.name} · ${MOBA_LEVELS[q.level].name}对手` })), h("em", { text: "换" })], ready), NIGHT), btn("go", ["对战"], play))]);
  }
  const play = () => { if (!heroOwned(char)) { char = LIST[0]; o.onChar(char); } q = pickOf(); o.play({ ...q }); };
  const pop = (t, kids) => { const el = h("div", { class: "bl-pop", onclick: (e) => { if (e.target === el) el.remove(); } }, h("div", { class: "bl-card" }, h("h3", { text: t }), kids, btn("ok", ["知道了"], () => el.remove()))); box.append(el); };
  const help = () => pop("怎么玩", [h("p", {}, h("b", { text: o.touch ? "手机" : "电脑" }), HOWTO[o.touch ? "touch" : "pc"]), h("ul", {}, HELP.map((t) => h("li", { text: t }))), h("p", {}, h("b", { text: "段位" }), `赢了加星，输了掉一颗；困难赢一局加两颗。${RANKS.map((r) => r[0]).join(" → ")}。简单的对手最多打到「${rankOf(CAP.easy).n}」，普通的最多打到「${rankOf(CAP.normal).n}」。`)]);

  /* ================= 选英雄 ================= */
  function chars() {
    let c = char; const info = h("div", { class: "bl-info" }), name = h("div", { class: "bl-name" }), foot = h("div", { class: "bl-foot" }), have = LIST.filter(heroOwned).length, cards = LIST.slice().sort((a, b) => heroOwned(b) - heroOwned(a)).map((k) => tone(h("button", { class: "bl-hero" + (heroOwned(k) ? "" : " no"), "data-id": k.id, onclick: () => pick(k) }, img(k.id, look(k), tintOf(k)[0]), h("b", { text: shortName(k) }), heroOwned(k) ? h("span", { class: "mo-tag", text: ROLES[fitRole(k.id)] }) : ic("lock", "lk")), tintOf(k)));
    const bar = (i, n, v, max, t) => h("div", { class: "bl-stat" }, ic(i), h("span", { text: n }), h("div", {}, h("i", { style: `width:${Math.max(6, Math.min(100, Math.round(100 * v / max)))}%` })), h("b", { text: t }));
    function draw() {
      const K = KITS[c.id], own = heroOwned(c), L3 = LOOK3D[c.id], alt = own && L3 && skinsFor(c).includes(L3), say = (i, n, small, t) => h("div", { class: "bl-say mo-say" }, i, h("p", {}, h("b", { text: n }), h("small", { text: small }), h("br"), t)); name.replaceChildren(h("h1", { text: shortName(c) }), h("div", {}, klass(c), h("span", { class: "mo-role", text: ROLES[fitRole(c.id)] })));
      info.replaceChildren(...[bar("life", "血量", K.base.hp[0], 4200, String(K.base.hp[0])), bar("spd", "速度", K.base.spd - 220, 84, K.base.spd >= 290 ? "快" : K.base.spd >= 276 ? "中" : "慢"), bar("eye", "射程", Math.sqrt(K.reach), 21, K.reach > 380 ? "远" : K.reach > 200 ? "中" : "近"), say(h("i", { class: "mb-ic txt" }, "被动"), K.say.trait[0], "一直有", K.say.trait[1]), K.s.map((s, i) => say(pic(SKILL_IC[c.id][i]), s.n, i === 2 ? "大招" : `冷却 ${Array.isArray(s.cd) ? s.cd[0] : s.cd} 秒`, skillSay(s, 1, null)))].flat());
      if (alt) info.prepend(h("div", { class: "bl-skin" }, h("span", { text: "样子" }), [["classic", "原版"], [L3, SKIN_INFO[L3].name]].map(([k, t]) => h("button", { class: (look(c) || "classic") === k ? "on" : "", onclick: () => { setSkin(c, k); show.set({ list: [{ id: c.id, skin: look(c) }] }); show.flourish(0, "sup"); draw(); } }, t))));
      foot.replaceChildren(own ? btn("ok", ["用" + (shortName(c).length > 3 ? "这个" : shortName(c))], () => { char = c; o.onChar(c); home(); }) : btn("go", [ic("lock"), "去解锁"], () => openCharSelect({ title: "解锁角色", current: c.id, owned: "mine", onPick: (k) => { char = k; o.onChar(k); sync(); chars(); }, onCancel: () => { sync(); chars(); } }))); for (const e of cards) e.classList.toggle("on", e.dataset.id === c.id); info.scrollTop = 0;
    }
    const pick = (k) => { if (k === c) { show.flourish(); return; } c = k; show.set({ list: [{ id: c.id, skin: look(c) }], tint: tintOf(c) }); show.flourish(0, 0); draw(); }; open("chars", "chars", [spot([{ id: c.id, skin: look(c) }], tintOf(c)), top(`英雄 ${have}/${LIST.length}`, home), name, info, h("div", { class: "bl-grid" }, cards), foot]); draw(); const on = box.querySelector(".bl-hero.on"); if (on) on.scrollIntoView({ block: "nearest", inline: "center" });
  }

  /* ================= 看装备 ================= */
  function items() { const L = Object.values(ITEMS).filter((I) => I.t === 3), G = [["atk", "攻击"], ["mag", "法术"], ["def", "防御"], ["boot", "移动"], ["jun", "打野"], ["sup", "辅助"]]; pop("装备", [h("p", { text: `一共 ${Object.keys(ITEMS).length} 件，下面是大件。局里随时能买，每个英雄都有推荐的六件。` }), G.map(([k, n]) => [h("p", {}, h("b", { text: n })), h("div", { class: "mo-items" }, L.filter((I) => I.c === k).map((I) => h("div", {}, pic(I.ic), h("span", {}, h("b", { text: I.n }), h("small", { text: String(I.p) }), h("br"), I.say || ""))))])]); }

  /* ================= 准备：位置、六生相、对手 ================= */
  function ready() {
    const body = h("div", { class: "bl-body mo-ready" }), draw = () => { q = pickOf(); const best = fitRole(char.id); body.replaceChildren(h("h4", { text: `${shortName(char)}打哪个位置` }), h("div", { class: "mo-roles" }, Object.entries(ROLES).map(([k, n]) => h("button", { class: q.role === k ? "on" : "", onclick: () => { write({ roles: { ...(read().roles || {}), [char.id]: k } }); draw(); } }, h("b", { text: n }), k === best ? h("em", { text: "合适" }) : null, h("small", { text: ROLE_SAY[k] })))),
      h("h4", { text: "带哪个六生相" }), h("div", { class: "mo-spells" }, SPELLS.map((s) => h("button", { class: q.spell === s.id ? "on" : "", onclick: () => { setSpell(s.id); draw(); } }, pic(SPELL_IC[s.id]), h("b", { text: s.name })))), h("p", { class: "bl-note", text: `${SPELL_SAY[q.spell]}${SPELL_CD[q.spell]} 秒用一次。` }),
      h("h4", { text: "对手" }), h("div", { class: "bl-levels" }, Object.entries(MOBA_LEVELS).map(([k, L]) => h("button", { class: k + (q.level === k ? " on" : ""), onclick: () => { write({ level: k }); draw(); } }, h("b", { text: L.name }), h("small", { text: `${CURRENCY.name} ×${L.pay} · 赢了 +${L.star} 星` }))))); };
    open("ready", "modes", [top("准备", home), body, h("div", { class: "bl-foot" }, btn("ok", ["选好了"], home))], false); draw();
  }

  /* ================= 进场 ================= */
  const goal = (t) => h("div", { class: "bl-goal" }, h("h1", { text: "长夜争锋" }), h("b", { text: "推掉灯塔，打碎对面的水晶" }), h("small", { text: t }));
  function enter() { open("enter", "enter team five", [tone(h("div", { class: "bl-vs" }, goal("正在进场…")), NIGHT)], false); }
  function lineup(L, done) {
    if (page !== "enter") return; const card = (u, bg) => tone(h("div", { class: "bl-who" + (u.me ? " me" : "") }, img(u.id, skin3(u.id, u.skin), bg), h("b", { text: u.name }), h("small", { text: ROLES[u.role] })), tintOf(charOf(u.id))), first = !read().played, line = (t, cls, bg) => h("div", { class: "bl-line " + cls }, ["top", "jungle", "mid", "bot", "sup"].map((r) => L.find((u) => u.team === t && u.role === r)).filter(Boolean).map((u) => card(u, bg))); write({ played: 1 });
    box.firstChild.replaceChildren(line(1, "red", "#ff5a4c"), goal(`${MOBA_LEVELS[q.level].name}对手`), line(0, "blue", "#3d8dff"), h("p", { class: "bl-tip", text: first ? HOWTO[o.touch ? "touch" : "pc"] : HELP[Math.floor(Math.random() * HELP.length)] }));
    let want = false; const t0 = performance.now(), end = () => { if (page !== "enter") return; want = true; if (show.busy && performance.now() - t0 < 6000) return; hide(); done(); }, jobs = () => { if (page !== "enter") return; show.work(); if (want) end(); if (page === "enter") requestAnimationFrame(jobs); }; jobs(); /* 一帧拍一个头像，拍完才进场，不然小地图上是空的 */
    timer = setTimeout(end, first ? 5200 : 2800); setTimeout(() => { if (page === "enter") box.onclick = end; }, 500);
  }

  /* ================= 结算 ================= */
  /* r：moba.js 给的结果；a：{ paid 存好了的结果（{ star: [以前, 现在], note }）, again } */
  function result(r, a) {
    const me = r.units.find((u) => u.me), good = r.win > 0, n = fmt, tint = good ? ["#ffd35a", "#e2821c"] : ["#a08cc8", "#3c2c66"], word = me.id === r.mvp ? "全场最佳" : me.id === r.svp ? "虽败犹荣" : "", mk = (t) => { const L = r.units.filter((u) => u.team === t).sort((x, y) => y.mark - x.mark), top5 = Math.max(...L.map((u) => u.dealt), 1); return h("div", { class: "mo-side t" + t }, h("h4", {}, t === me.team ? "我们" : "对面", h("span", { text: `击倒 ${r.kills[t]} · 塔 ${r.towers[t]}` })), L.map((u) => h("div", { class: "mo-line" + (u.me ? " me" : "") }, img(u.char, skin3(u.char, u.skin), t ? "#ff5a4c" : "#3d8dff"), h("b", {}, u.name, h("small", { text: `${ROLES[u.role]} · ${u.lv} 级` })), h("span", { class: "kda", text: `${u.k}/${u.d}/${u.a}` }), h("span", { class: "dm" }, h("i", { style: `width:${Math.round(100 * u.dealt / top5)}%` }), h("small", { text: `${(u.dealt / 1000).toFixed(1)}k` })), h("span", { class: "its" }, [0, 1, 2, 3, 4, 5].map((i) => (u.items[i] ? pic(ITEMS[u.items[i]].ic) : h("i", { class: "mb-ic" })))), h("em", { class: u.id === r.mvp ? "gold" : u.id === r.svp ? "silver" : "", text: u.mark.toFixed(1) })))); };
    const rank = h("div", { class: "bl-gain mo-gain" }, badge(rec.star, true)), line = h("p", { class: "bl-paid" }), t = `${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, "0")}`; if (coin != null) coin += r.reward;
    open("result", "result mo-result", [spot([{ id: me.char, skin: skin3(me.char, me.skin), win: good, sad: !good }], tint), h("div", { class: "bl-title" }, h("h1", { class: good ? "win" : "lose", text: good ? "胜利" : "失败" }), h("b", { text: `${r.kills[me.team]} 比 ${r.kills[1 - me.team]}　${t}` }), word ? h("em", { class: "mo-mvp", text: word }) : null),
      h("div", { class: "mo-table" }, mk(me.team), mk(1 - me.team)), h("div", { class: "bl-sum" }, h("div", { class: "bl-gains" }, rank, h("div", { class: "bl-gain" }, ic("gem", "big"), h("b", { text: `+${r.reward}` }), h("em", { text: CURRENCY.name }))), h("div", { class: "bl-tiles" }, [[`${me.k}/${me.d}/${me.a}`, "击倒 / 倒下 / 助攻"], [n(me.gold), "金币"], [n(me.dealt), "伤害"], [n(me.taken), "扛伤害"]].map(([v, s]) => h("div", {}, h("b", { text: String(v) }), h("small", { text: s })))), line),
      h("div", { class: "bl-foot" }, btn("blue", ["回大厅"], () => { o.leave(); home(); sync(); }), btn("go", ["再来一局"], a.again))]);
    a.paid.then((p) => { if (!p) return; const [x, y] = p.star; rec = { ...rec, star: y }; if (page === "result") { rank.replaceChildren(badge(y, true), h("em", { class: y > x ? "up" : y < x ? "down" : "", text: y === x ? "±0" : y > x ? `+${y - x}` : String(y - x) })); if (rankOf(y).n !== rankOf(x).n && y > x) line.textContent = `升到「${rankOf(y).n}」了`; else line.textContent = p.note || ""; } });
  }
  return { home() { home(); sync(); }, enter, lineup, result, hide, get page() { return page; }, get char() { return char; }, get pick() { return q; }, close() { hide(); box.remove(); }, show, _: { chars, ready, help, items } };
}

/* 一局打完：源晶、星星一起存。返回 { star: [以前, 现在], note 要告诉人的一句话 } */
export async function mobaPay(api, r) {
  const next = (m) => { const s = { star: 0, w: 0, l: 0, ...(m || {}) }, cap = CAP[r.level] ?? 1e9, y = r.win > 0 ? Math.max(s.star, Math.min(cap, s.star + r.star)) : Math.max(0, s.star - 1); return { was: s.star, now: { star: y, w: s.w + (r.win > 0 ? 1 : 0), l: s.l + (r.win > 0 ? 0 : 1) }, note: r.win > 0 && y === s.star ? "这一档对手涨不动星了，换难一点的试试" : "" }; };
  if (!api.user) { const q = next(read().rec); write({ rec: q.now }); return { star: [q.was, q.now.star], note: r.reward ? `登录后能拿 ${CURRENCY.icon} ${r.reward}` : q.note }; }
  try { const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }, q = next(p.moba); await api.savePlayer({ ...p, crystals: (p.crystals || 0) + r.reward, moba: q.now }); return { star: [q.was, q.now.star], note: q.note }; } catch (e) { return { star: [0, 0], note: "没存上：" + api.errText(e) }; }
}
