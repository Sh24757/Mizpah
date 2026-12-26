/* 长夜乱斗的开局页和结算页（2026-12-26）。场上的一切在 brawl.js；这里只管选角色、选场地、选难度、看结果。 */
import { h } from "./util.js?v=1798306433";
import { CLASS_OF, CURRENCY } from "./characters.js?v=1798306433";
import { makePreview, openCharSelect } from "./charselect.js?v=1798306433";
import { BRAWL_LEVELS, BRAWL_MAPS, BRAWL_KITS } from "./brawl.js?v=1798306433";
import { makeMap, miniMap } from "./brawl-map.js?v=1798306433";

const KEY = "msj_brawl", COUNTS = [4, 6, 8];
/* 上次选的：场地（空 = 随机）、几个人、难度。存在这台设备上 */
const load = () => { let q = null; try { q = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_) {} const o = q || {}; return { map: BRAWL_MAPS[o.map] ? o.map : "", total: COUNTS.includes(o.total) ? o.total : 6, level: BRAWL_LEVELS[o.level] ? o.level : "normal", fresh: !q }; };
const save = ({ map, total, level }) => { try { localStorage.setItem(KEY, JSON.stringify({ map, total, level })); } catch (_) {} };

const SAY = [["普攻", "atk"], ["冲刺", "dash"], ["大招", "sup"], ["特点", "trait"]];
const bar = (n, v, max) => h("div", { class: "stat" }, h("span", { text: n }), h("div", { class: "bar" }, h("i", { style: `width:${Math.min(100, Math.round(v / max * 100))}%` })));
const bars = (c) => { const K = BRAWL_KITS[c.id]; return h("div", { class: "stats" }, bar("血量", K.hp, 5200), bar("速度", K.spd - 150, 96), bar("射程", Math.sqrt(K.reach), 25)); };
/* 选角色界面里，把竞技场那套数值和招式换成乱斗的 */
const about = (c) => [bars(c), ...SAY.map(([t, k]) => h("div", { class: "skill" }, h("b", { text: `${t} · ${BRAWL_KITS[c.id].say[k][0]}` }), h("span", { text: BRAWL_KITS[c.id].say[k][1] })))];

let minis = null; /* 三张场地的小图，画一次就留着 */
const pic = (id) => { if (!minis) minis = Object.fromEntries(Object.keys(BRAWL_MAPS).map((k) => [k, miniMap(makeMap(k, false)).toDataURL()])); return h("img", { src: minis[id], alt: "", draggable: "false" }); };

const HELP = [
  "活到最后的赢。开打 22 秒后，雾从外面收进来，待在雾里一直掉血。",
  "砸开木箱拿灯火：每团多 7% 的血和伤害；有时还有药，或者让大招快点好的蓝星。半路会掉下来长明灯，里面有三团灯火。",
  "躲进草丛，别人就看不见你；墙能挡住飞来的东西。",
  "跳起来能翻过矮墙和水，地上的招也打不到你；近战在空中按攻击，会往下砸。",
  "躲开几秒不挨打，血会自己回。打中人就攒大招。"];
const KEYS = {
  touch: "左边摇杆走路。「攻」「大招」点一下自动瞄准，拖着能自己瞄，松手出手；「冲」冲刺，「跳」跳。",
  pc: "WASD 走路，鼠标瞄准，左键攻击（按住连着打），右键大招（按住看范围，松手放），空格冲刺，K 跳。"
};

/* 开局页。box 浮层；o：{ char, touch, onChar(c), go({ map, total, level }) } */
export function brawlMenu(box, o) {
  const q = load(), cv = h("canvas", { class: "bm-pic" }), hero = h("div", { class: "bm-hero" }), set = h("div", { class: "bm-set" }), low = matchMedia("(max-height: 500px)").matches; let char = o.char, pv = null;
  const help = h("details", { class: "bm-help", ...(q.fresh ? { open: "" } : {}) }, h("summary", { text: "怎么玩" }), h("ul", {}, [KEYS[o.touch ? "touch" : "pc"], ...HELP].map((t) => h("li", { text: t }))));
  const change = () => openCharSelect({ title: "选择我的角色", current: char.id, owned: "mine", about, onPick: (c) => { char = c; o.onChar(c); drawHero(); } });
  function drawHero() {
    hero.replaceChildren(h("div", { class: "bm-top" }, cv, h("div", { class: "bm-who" }, h("h3", { text: char.name }), h("span", { class: "bm-class", text: CLASS_OF[char.id] || "" }), bars(char), h("button", { class: "btn small", onclick: change }, "换角色"))),
      ...SAY.map(([t, k]) => { const [n, d] = BRAWL_KITS[char.id].say[k]; return h("div", { class: "bm-say" }, h("i", { text: t }), h("p", {}, h("b", { text: n }), d)); }));
    if (!pv) pv = makePreview(cv, low ? { w: 132, h: 120, k: 0.95 } : { w: 168, h: 156, k: 1.16 }); pv.set(char);
  }
  function drawSet() {
    const pick = (k, v) => () => { q[k] = v; save(q); drawSet(); }, on = (k, v) => (q[k] === v ? "on" : "");
    set.replaceChildren(
      h("h4", { text: "场地" }), h("div", { class: "bm-maps" }, h("button", { class: on("map", ""), onclick: pick("map", "") }, h("span", { class: "bm-any", text: "?" }), h("b", { text: "随机" })), ...Object.entries(BRAWL_MAPS).map(([id, M]) => h("button", { class: on("map", id), onclick: pick("map", id) }, pic(id), h("b", { text: M.name })))),
      h("p", { class: "bm-note", text: q.map ? BRAWL_MAPS[q.map].say : "三张场地里抽一张，有时候还会左右翻过来。" }),
      h("h4", { text: "几个人" }), h("div", { class: "seg" }, COUNTS.map((n) => h("button", { class: on("total", n), onclick: pick("total", n) }, `${n} 人`))),
      h("h4", { text: "对手" }), h("div", { class: "bm-levels" }, Object.entries(BRAWL_LEVELS).map(([id, L]) => h("button", { class: on("level", id), onclick: pick("level", id) }, h("b", { text: L.name }), h("span", { text: `第一名 ${CURRENCY.icon}${L.reward[0]}` })))),
      help);
  }
  drawSet();
  box.replaceChildren(h("h2", { text: "长夜乱斗" }), h("div", { class: "bm" }, hero, set), h("div", { class: "ov-btns" }, h("button", { class: "btn solid big", onclick: () => { save(q); pv && pv.stop(); o.go({ map: q.map, total: q.total, level: q.level }); } }, "开打"), h("a", { class: "btn ghost", href: "#arena" }, "返回")));
  drawHero(); box.hidden = false; box.scrollTop = 0;
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/* 结算页。r：brawl.js 给的结果；o：{ again, menu, watch, paid }，paid 是存源晶的结果（一句话，存好了才有） */
export function brawlResult(box, r, o) {
  const win = r.rank === 1, line = h("p", { class: "bm-paid", text: r.reward ? "源晶存入中…" : r.rank === r.total ? "最后一名没有源晶" : "前四名才有源晶" }), last = h("p", { class: "bm-last", text: r.winner ? `最后站着的是 ${r.winner}` : "" });
  const see = !win && !r.winner && o.watch ? h("button", { class: "btn", onclick: o.watch }, "看他们打完") : null;
  if (r.reward) o.paid.then((t) => { line.textContent = t; });
  box.replaceChildren(h("h2", { text: win ? "活到最后" : `第 ${r.rank} 名` }),
    h("p", { text: win ? `${r.total} 个人里，最后站着的是你。` : `${r.total} 个人里排第 ${r.rank}，${r.by ? `被 ${r.by} 击倒` : "被长夜之雾吞没"}。` }), last,
    h("div", { class: "run-stats" }, [[r.kills, "击倒"], [r.dealt.toLocaleString("en-US"), "打出伤害"], [r.lights, "灯火"], [clock(r.time), "活了多久"]].map(([v, t]) => h("div", {}, h("b", { text: String(v) }), h("span", { text: t })))),
    line, h("div", { class: "ov-btns" }, h("button", { class: "btn solid", onclick: o.again }, "再来一局"), see, h("button", { class: "btn", onclick: o.menu }, "换设置"), h("a", { class: "btn ghost", href: "#arena" }, "退出")));
  box.hidden = false; box.scrollTop = 0;
  return { done(name) { r.winner = name; last.textContent = `最后站着的是 ${name}`; if (see) see.remove(); } }; /* 后面的人打完了 */
}
