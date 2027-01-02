// 皮肤商店：把全部可买的皮肤放在一个页面里。点进去可以预览、解锁、装备（复用角色皮肤那套逻辑）。
import { h, toast } from "./util.js?v=1798872440";
import { CHARACTERS, CURRENCY, DAWN, heroCost } from "./characters.js?v=1798872440";
import { allSkinsFor, skinOwned, skinCost, SKIN_INFO, skinOf, heroOwned, skinTag, tierChip, SERIES, seriesSkins } from "./skins.js?v=1798872440";

/* 小图和预览都在 charselect.js（连着整个打斗核心，1 MB 多）：进了商店才下，别改回开头的 import，不然首屏又要带上它 */
let heavy = null;
const load = () => (heavy ||= import("./charselect.js?v=1798872440").catch((e) => { heavy = null; throw e; }));
/* 顶上的筛选：[代号, 名字, 留不留] */
const FILTERS = [["all", "全部", () => true], ["mine", "我有的角色", (c) => heroOwned(c)], ["lack", "还没有的", (c, k) => !skinOwned(c, k)], ["dawn", `收${DAWN.name}的`, (c, k) => skinCost(k).key === "dawn"], ["own", "已拥有", (c, k) => skinOwned(c, k)]];

/* at：只看哪个系列（网址 #shop-系列代号，手机按返回就回到全部）；空的、认不得的就是全部 */
export function shopPage(api, $view, at = "") {
  const now = SERIES.find((s) => s.id === at);
  const page = h("div", { class: "shop-page" });
  $view.append(page);

  const wallet = h("div", { class: "looks-wallet muted", text: "读取中…" });
  const grid = h("div", { class: "shop-grid" });
  const hint = h("p", { class: "muted shop-hint", text: "点一款皮肤可以预览、解锁或装备。解锁后永久有效，换设备也在。" });

  let have = { crystals: 0, dawn: 0 }, guest = !api || !api.user;

  async function pull() {
    guest = !api || !api.user;
    if (guest) {
      wallet.textContent = "登录后才能购买和保存皮肤。可以先预览。";
      return;
    }
    try {
      const p = await api.getPlayer();
      have.crystals = (p && p.crystals) || 0;
      have.dawn = (p && p.dawn) || 0;
      wallet.textContent = `可用 ${CURRENCY.icon} ${have.crystals} ${CURRENCY.name}  ·  ${DAWN.icon} ${have.dawn} ${DAWN.name}`;
    } catch (_) {
      wallet.textContent = "源晶暂时读不到";
    }
  }

  let pick = "all", who = "";
  const pics = new Map(); /* 画过的小图留着，筛选、买完重画时不用再画一遍 */
  const eye = new IntersectionObserver((L) => { for (const x of L) if (x.isIntersecting) { eye.unobserve(x.target); draw(x.target); } }, { rootMargin: "300px" });
  let line = Promise.resolve(); /* 小图一张一张画，中间让一让，手机刚进来不会顿一下 */
  const draw = (box) => load().then((M) => { line = line.then(() => { if (page.isConnected && !box.firstChild) box.append(M.skinPic(box.c, box.k)); }).catch(() => {}).then(() => new Promise((r) => setTimeout(r))); }).catch(() => {}); /* 图没下来也能照常买 */
  const picOf = (c, k, pre = "") => { const id = pre + c.id + ":" + k; let b = pics.get(id); if (!b) { b = h("span", { class: "shop-pic-box" }); b.c = c; b.k = k; pics.set(id, b); eye.observe(b); } return b; };
  const open = async (c, k) => { try { (await load()).openSkin(c, k, () => { if (page.isConnected) pull().then(paint); }); } catch (e) { console.error(e); toast("没打开，检查一下网络再点一次"); } };

  const chips = h("div", { class: "shop-chips", role: "group", "aria-label": "筛选" }), sel = h("select", { class: "shop-who", "aria-label": "只看哪个角色", onchange: () => { who = sel.value; paint(); } }, h("option", { value: "", text: "所有角色" }), ...CHARACTERS.filter((c) => !c.hidden).map((c) => h("option", { value: c.id, text: c.name })));

  /* 一款皮肤一张卡；系列页里各个角色混在一起，所以写上是谁的 */
  const item = (c, k, who) => {
    const info = SKIN_INFO[k], mine = heroOwned(c), own = skinOwned(c, k), cost = skinCost(k), using = own && skinOf(c) === k;
    return h("button", { class: "shop-item" + (using ? " using" : own ? " own" : "") + (cost.key === "quest" ? " todo" : ""), type: "button", onclick: () => open(c, k) },
      picOf(c, k), mine ? null : h("i", { class: "shop-flag", text: "没有角色" }), using ? h("i", { class: "shop-flag on", text: "使用中" }) : null,
      h("b", { text: info.name }), who ? h("span", { class: "shop-of", text: c.name }) : null, h("small", {}, tierChip(h, k), who ? "" : skinTag(k) || ""),
      h("span", { class: "shop-tag", text: own ? "✓ 已拥有" : cost.key === "quest" ? "做任务拿" : cost.tag }));
  };
  /* 系列：全部那页顶上是一排入口，系列页里是一排切换 */
  const series = h("div", { class: now ? "shop-chips" : "shop-series", role: "group", "aria-label": "系列皮肤" });
  const tally = (L) => (guest ? `${L.length} 款` : `已有 ${L.filter(([c, k]) => skinOwned(c, k)).length}/${L.length}`);
  function paintSeries() {
    series.replaceChildren(...SERIES.map((s) => {
      const L = seriesSkins(s), on = s === now, href = "#shop-" + s.id;
      if (now) return h("a", { class: "chip" + (on ? " on" : ""), href, "aria-current": on ? "true" : null, onclick: (e) => { e.preventDefault(); if (!on) location.replace(href); } }, s.name); /* 换系列不记进返回：按一次返回就回到全部 */
      return h("a", { class: "shop-set", href, style: `--s:${s.col}` }, h("span", { class: "shop-duo" }, L.slice(0, 2).map(([c, k]) => picOf(c, k, "set:"))), h("b", { text: s.name }), h("small", { text: tally(L) }));
    }));
  }

  function paint() {
    paintSeries();
    if (now) {
      const L = seriesSkins(now); count.textContent = tally(L);
      grid.replaceChildren(h("div", { class: "shop-row" }, h("div", { class: "shop-items" }, L.map(([c, k]) => item(c, k, true)))));
      return;
    }
    if (guest && !["all", "dawn"].includes(pick)) pick = "all";
    chips.replaceChildren(sel, ...FILTERS.filter(([id]) => !guest || id === "all" || id === "dawn").map(([id, name]) => h("button", { class: "chip" + (id === pick ? " on" : ""), type: "button", "aria-pressed": String(id === pick), onclick: () => { pick = id; paint(); } }, name)));
    const keep = FILTERS.find((f) => f[0] === pick)[2], sections = [];
    for (const c of CHARACTERS) {
      if (c.hidden || (who && c.id !== who)) continue;
      const skins = allSkinsFor(c).filter((k) => k !== "classic" && SKIN_INFO[k] && keep(c, k)); // 经典免费，不单独列
      if (!skins.length) continue;
      const mine = heroOwned(c);
      sections.push(h("div", { class: "shop-row" + (mine ? "" : " nohero") },
        h("div", { class: "shop-char" }, h("b", { text: c.name }), h("small", { class: "muted", text: c.title }), mine ? null : h("span", { class: "shop-nohero", text: `还没有这个角色（${heroCost(c).tag}）` })),
        h("div", { class: "shop-items" }, skins.map((k) => item(c, k)))));
    }
    grid.replaceChildren(...(sections.length ? sections : [h("p", { class: "muted shop-none", text: pick === "own" ? "还没有买过皮肤。" : "没有符合的皮肤，换个筛选看看。" })]));
  }

  const count = h("b", { class: "shop-count" });
  if (now) page.append(
    h("a", { class: "shop-back", href: "#shop" }, "← 全部皮肤"),
    h("div", { class: "page-head", style: `--s:${now.col}` }, h("h2", { text: now.name + "系列" }), count, h("p", { class: "muted shop-say", text: now.say })),
    wallet, series, grid, hint);
  else page.append(
    h("div", { class: "page-head" },
      h("h2", { text: "皮肤商店" }),
      h("span", { class: "muted", text: "全部角色皮肤，直接买或从角色页进去买" })),
    wallet,
    h("h3", { class: "shop-h" }, "系列皮肤", h("small", { class: "muted", text: "点一个系列，看里面全部的皮肤" })),
    series,
    h("h3", { class: "shop-h" }, "全部皮肤"),
    chips,
    grid,
    hint,
    h("div", { class: "shop-links" },
      h("a", { class: "btn", href: "#game" }, "去游戏选角色"),
      h("a", { class: "btn", href: "#looks" }, "名片与装扮")));

  paint();
  pull().then(paint).catch(() => {});
}
