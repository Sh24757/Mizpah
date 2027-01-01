/* 百科的页面（2026-12-31 重做）：人物（头像格子）、时代（时间线）、设定（地理、器物、规则……），每一条单独一页。
   数据怎么合并、怎么认名字在 lore-core.js；站长的编辑、导入、导出在 lore-edit.js（点了才下，玩家不下载）；谁能进、什么时候重新读在 lore-mail.js。
   地址：#lore 总页，#era-<时代>，#lore-<条目 id>（也认角色 id：#lore-ximeng）。
   正文、简介、名字都是站长写的，英文版不翻（keep-zh）；界面上的字照样要在 lang-en.js 里加一行。 */
import { tune } from "./tune.js?v=1798786356";
import { h, toast, hscroll } from "./util.js?v=1798786356";
import { CHARACTERS } from "./characters.js?v=1798786356";
import { homeArt, openHeroCard } from "./hero-card.js?v=1798786356";
import { isPeople, mergeBook, indexBook, related, relOf, castOf, heroEntry, search, pair, sealOf, namesOf } from "./lore-core.js?v=1798786356";

/* 看故事要花源晶：每个时代的时间线、每条设定的正文，解锁一次永久能看；站长不用。价格站长能在网页上改，用的时候现读 */
const COST = tune("gem.lore", { one: 1000 });
/* 剧情里画过样子、还没做成角色的几位，图在 art/lore/。没写过长相的不画，用一个字的印章 */
const ART = { 烬伊: "jinyi", 费尔: "feier", 西工: "xigong", 老工头: "laogong", 赛维安: "saiweian", 东星家: "dongxing" };
const MOOD = { 喜: "#f0b84a", 怒: "#d9543f", 忧: "#7f8fb8", 思: "#9b86ff", 哀: "#8fb4d8", 恐: "#8a6bb0", 惊: "#ffe08a" };
/* 只记停在哪（哪一栏、搜了什么、每一页翻到哪、怎么走过来的），不记内容；返回时接着看，点进新的一页从顶上看 */
const mem = {}, fresh = (uid) => Object.assign(mem, { uid, tab: "people", q: "", at: {}, way: [] });
let cur = null; /* 正开着的那一本 */
addEventListener("scroll", () => { if (cur && cur.view && cur.view.isConnected) mem.at[cur.path] = window.scrollY; }, { passive: true });

/* 读好的一本书。book 是基础正文，pre 里是已经在读的改动和存档（lore-mail.js 同时开始读，不排队） */
export async function openBook({ api, pre = {} }, book) {
  const [ov, me0] = await Promise.all([pre.overrides || api.loreOverrides(), pre.me || api.getPlayer().catch(() => null)]);
  if (mem.uid !== api.user.uid) fresh(api.user.uid);
  const S = { api, book, ov, me: api.user ? me0 : null, ix: null, view: null, path: "", spoil: false, shown: new Set() };
  S.rebuild = () => { S.ix = indexBook(mergeBook(book, ov)); };
  /* 走到哪一页。上上步就是这一页（按了返回）、或者回总页：停在原来翻到的地方。网站换页时会先滚到顶，等它滚完再挪 */
  S.show = (view, path) => {
    const w = mem.way, back = path === "" || w[w.length - 2] === path, y = back ? mem.at[path] || 0 : 0; if (path === "") mem.way = [""]; else if (back) w.pop(); else if (w[w.length - 1] !== path) w.push(path);
    cur = S; S.view = view; S.path = path; S.draw(); if (y) requestAnimationFrame(() => { if (view.isConnected && S.path === path) window.scrollTo(0, y); });
  };
  S.draw = () => { const p = S.path; if (/^era-/.test(p)) return drawEra(S, p.slice(4)); if (/^lore-/.test(p)) return drawEntry(S, decodeURIComponent(p.slice(5))); drawHome(S); };
  S.rebuild(); return S;
}

const admin = (S) => !!(S.api.user && S.api.user.isAdmin);
const can = (S, id) => admin(S) || !!(S.me && (S.me.lore || []).includes(id));
const zh = (cls = "") => ("keep-zh " + cls).trim();
const tools = () => import("./lore-edit.js?v=1798786356");
const heroOf = (S, e) => CHARACTERS.find((c) => !c.hidden && heroEntry(S.ix, c.name) === e) || null;

/* 标题拆成大字和小字：「岩心·恒定」→ 岩心 / 恒定。小字先用站长写的一句话身份（tag），再用标题后半截，再用游戏里的称号。两个名字的（伊恩／天玄）有小字时两个名字都留着 */
function label(S, e) { const m = /^(.{2,}?)\s*([·／])\s*(.+)$/.exec(e.title || ""), c = heroOf(S, e); return [m && (m[2] === "·" || !e.tag) ? m[1] : e.title || "", e.tag || (m ? m[3] : c ? c.title : "")]; }
/* 平时叫的那个名字：「西·赛维安」→ 赛维安，「喜灵／欢伯」→ 喜灵 */
const short = (e) => (/[·／]/.test(e.title) && namesOf(e)[0]) || e.title;
/* 头像：游戏里的角色用首页那张，剧情里画过的用 art/lore，都没有就盖一个字的印章 */
function face(S, e, cls = "") {
  const c = heroOf(S, e), a = c ? null : Object.keys(ART).find((n) => S.ix.table.find(n) === e.id);
  if (c || a) return h("span", { class: "lx-face " + cls }, h("img", { src: c ? homeArt(c.id) : `art/lore/${ART[a]}.webp?v=1`, alt: "", loading: "lazy" }));
  const s = sealOf(e), t = S.ix.topics.find((x) => x.id === e.cat); return h("span", { class: "lx-face lx-seal " + cls + (isPeople(t) ? "" : " sq"), style: MOOD[s] && e.cat === "spirits" ? "--sc:" + MOOD[s] : null }, h("i", { class: zh(), text: s }));
}

/* ---------- 解锁 ---------- */
function buyBtn(S, id, label) {
  const { api } = S;
  return h("button", { class: "btn solid", onclick: async (ev) => {
    const b = ev.currentTarget; let p = null; try { p = await api.getPlayer(); } catch (_) { p = null; } S.me = p || S.me; const have = (p && p.crystals) || 0;
    if (can(S, id)) return S.draw(); if (have < COST.one) { toast(`源晶不够，还差 ${COST.one - have}`); return; }
    if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = `再点一次，花 ${COST.one} 源晶（现有 ${have}）`; return; }
    let poor = false; b.disabled = true;
    try {
      const np = await api.editPlayer((q) => { const L = q.lore || [], n = q.crystals || 0; poor = false; if (L.includes(id)) return null; if (n < COST.one) { poor = true; return null; } return { crystals: n - COST.one, lore: [...L, id] }; });
      if (poor) { b.disabled = false; toast("源晶不够了"); return; } S.me = np; toast("解锁了"); S.draw();
    } catch (e) { b.disabled = false; toast(api.errText ? api.errText(e) : String(e)); }
  } }, `◆ ${COST.one} ${label}`);
}

/* ---------- 正文里的名字能点 ---------- */
/* self：自己这一条不链；used：这一页已经链过的，不再重复，免得满屏都是 */
function linked(S, text, self, used = new Set()) {
  const out = []; let at = 0;
  for (const [a, b, id, n] of S.ix.table.scan(text)) { const e = S.ix.byId.get(id); if (id === self || used.has(id) || !e || (e.hidden && !admin(S))) continue; used.add(id); if (a > at) out.push(text.slice(at, a)); out.push(h("a", { class: "lx-a", href: "#lore-" + id }, n)); at = b; }
  out.push(text.slice(at)); return out;
}

/* ---------- 总页 ---------- */
const shut = (S, e) => !can(S, e.id) && !!(e.body || []).length;
const lock = () => h("span", { class: "lx-lock", title: "还没解锁", "aria-label": "还没解锁" }, "🔒");
function tile(S, e) { const [a, b] = label(S, e); return h("a", { class: "lx-tile" + (e.hidden ? " off" : ""), href: "#lore-" + e.id }, face(S, e), h("b", { text: a }), h("small", { text: b }), shut(S, e) ? lock() : null); }
function line(S, e, snip) { return h("a", { class: "lx-line" + (e.hidden ? " off" : ""), href: "#lore-" + e.id }, face(S, e, "sm"), h("span", { class: "lx-lt" }, h("b", { class: zh(), text: e.title }), h("small", { class: zh(), text: snip ?? e.summary ?? "" })), shut(S, e) ? lock() : null); }
const topicName = (t) => String(t.name || "").replace(/^人物[·：]/, "");

function drawHome(S) {
  const { ix, view } = S, adm = admin(S), body = h("div", { class: "lx-main" });
  const input = h("input", { class: "lx-q", type: "search", placeholder: "搜人物、地方、事件", value: mem.q || null, enterkeyhint: "search", autocomplete: "off", "aria-label": "搜百科" });
  const clear = h("button", { class: "lx-x", type: "button", "aria-label": "清掉", onclick: () => { input.value = ""; mem.q = ""; fill(); input.focus(); } }, "✕");
  let wait = 0; input.addEventListener("input", (ev) => { if (ev.isComposing) return; clearTimeout(wait); wait = setTimeout(() => { mem.q = input.value; fill(); }, 120); }); input.addEventListener("compositionend", () => { mem.q = input.value; fill(); });
  const seg = h("div", { class: "seg lx-seg" }, [["people", "人物"], ["eras", "时代"], ["topics", "设定"]].map(([k, t]) => h("button", { type: "button", "data-k": k, onclick: () => { mem.tab = k; mem.q = input.value = ""; fill(); } }, t)));
  const open = (e) => adm || !e.hidden, group = (t) => ix.entries.filter((e) => e.cat === t.id && open(e));
  const jump = (list) => list.length < 3 ? null : hscroll(h("div", { class: "chips lx-chips" }, list.map(([t, el]) => h("button", { class: "chip", type: "button", onclick: () => { const top = el.getBoundingClientRect().top + scrollY - 128; window.scrollTo({ top, behavior: "smooth" }); } }, h("span", { class: zh(), text: topicName(t) })))), "分类");
  /* 人物那一栏最上面：游戏里能玩的角色，一排头像横着滑 */
  function heroes() {
    const list = [...new Set(CHARACTERS.filter((c) => !c.hidden).map((c) => heroEntry(ix, c.name)))].filter((e) => e && open(e)); if (list.length < 4) return null;
    return h("section", { class: "lx-sec" }, h("div", { class: "lx-h" }, h("h3", { text: "游戏里的角色" })), hscroll(h("div", { class: "lx-who" }, list.map((e) => h("a", { href: "#lore-" + e.id }, face(S, e), h("b", { text: short(e) })))), "角色"));
  }
  /* 一栏：每个分类一段 */
  function groups(people) {
    const list = ix.topics.filter((t) => isPeople(t) === people).map((t) => [t, group(t)]).filter(([, g]) => g.length || adm).map(([t, g]) => [t, h("section", { class: "lx-sec" }, h("div", { class: "lx-h" }, h("h3", { class: zh(), text: topicName(t) }), h("small", { text: `${g.length} 条` }), adm ? h("button", { class: "btn small ghost", type: "button", onclick: async () => (await tools()).editEntry(S, null, t.id) }, "+ 新增") : null), h("div", { class: people ? "lx-grid" : "lx-list" }, g.map((e) => (people ? tile(S, e) : line(S, e)))))]);
    return [jump(list), people ? heroes() : null, ...list.map(([, el]) => el)];
  }
  function eras() {
    const ages = [...new Set(ix.eras.map((e) => e.age))];
    return ages.map((age) => h("section", { class: "age" }, h("h3", { class: zh("age-name"), text: age }), h("ol", { class: "era-list" }, ix.eras.filter((e) => e.age === age).map((era) => {
      const n = ix.events.filter((x) => x.era === era.id && open(x)).length;
      return h("li", {}, h("a", { class: "era-card", href: "#era-" + era.id }, h("span", { class: "era-no", text: String(ix.eras.indexOf(era) + 1) }),
        h("span", { class: "era-main" }, h("span", { class: "era-title" }, h("b", { class: zh(), text: era.name }), h("span", { class: zh("era-range"), text: era.range })), h("span", { class: zh("era-sum"), text: era.sum }),
          h("span", { class: "lx-cast" }, castOf(ix, era.id, 6).map((e) => face(S, e, "xs"))),
          h("span", { class: "era-count", text: can(S, "era-" + era.id) ? `${n} 条记事 →` : `🔒 ${n} 条记事 · ◆ ${COST.one} 源晶解锁 →` }))));
    }))));
  }
  function results() {
    const en = window.MZ_EN && window.MZ_EN.names, back = en ? Object.entries(en).sort((a, b) => b[1].length - a[1].length) : []; let q = mem.q.trim(); for (const [cn, e] of back) q = q.replace(new RegExp("\\b" + e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i"), cn); /* 英文版里搜 Simon 也找得到西蒙 */
    const r = search(ix, q, { see: (id) => can(S, id), seeEra: (id) => can(S, "era-" + id), admin: adm });
    return [r.hits.length ? h("section", { class: "lx-sec" }, h("div", { class: "lx-h" }, h("h3", { text: "条目" }), h("small", { text: `${r.hits.length} 条` })), h("div", { class: "lx-list" }, r.hits.map(({ e, snip }) => line(S, e, snip)))) : null,
      r.evs.length ? h("section", { class: "lx-sec" }, h("div", { class: "lx-h" }, h("h3", { text: "记事" }), h("small", { text: `${r.evs.length} 条` })), h("ol", { class: "lx-evs" }, r.evs.map(({ ev, snip }) => evLine(S, ev, { text: snip })))) : null,
      !r.hits.length && !r.evs.length ? h("p", { class: "empty lx-none", text: r.shut ? "看得到的里面没有。" : "没找到。换个名字，或者少打几个字试试。" }) : null,
      r.shut ? h("p", { class: "muted lx-shut", text: `🔒 还有 ${r.shut} 条在没解锁的内容里。` }) : null];
  }
  function fill() {
    const q = mem.q.trim(); clear.hidden = !q; seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", !q && b.dataset.k === mem.tab));
    body.replaceChildren(...(q ? results() : mem.tab === "eras" ? eras() : groups(mem.tab !== "topics")).filter(Boolean));
  }
  view.replaceChildren(h("div", { class: "page-head lx-top" }, h("h2", { text: "百科" }), h("label", { class: "lx-find" }, input, clear), seg), ...(adm ? [adminRow(S)] : []), body); fill();
}
/* 站长：导入、备份 */
function adminRow(S) {
  const file = h("input", { type: "file", accept: ".json,application/json", hidden: true }); file.addEventListener("change", async () => { const f = file.files && file.files[0]; file.value = ""; if (f) (await tools()).importFile(S, f); });
  return h("div", { class: "row lx-adm" }, file, h("button", { class: "btn small ghost", type: "button", onclick: () => file.click() }, "导入补充条目"), h("button", { class: "btn small ghost", type: "button", onclick: async () => (await tools()).exportBook(S) }, "导出备份"));
}

/* ---------- 一条记事（搜索结果、条目页的大事记） ---------- */
function evLine(S, ev, { text = null, self = "" } = {}) {
  const hide = ev.sp && !admin(S) && !S.spoil && !S.shown.has(ev.id);
  return h("li", { class: ev.hidden ? "off" : "" }, h("a", { class: "lx-y", href: "#era-" + ev.era }, h("span", { class: zh(), text: ev.t || "" })), h("div", { class: zh() }, hide ? h("button", { class: "tl-spoiler", type: "button", onclick: () => { S.shown.add(ev.id); S.draw(); } }, "剧透 · 点一下显示") : text != null ? text : linked(S, ev.text || "", self)));
}

/* ---------- 一条设定 ---------- */
function drawEntry(S, key) {
  const { ix, view } = S, adm = admin(S), hero0 = CHARACTERS.find((c) => c.id === key);
  const e = ix.byId.get(key) || (hero0 && heroEntry(ix, hero0.name));
  if (!e || (e.hidden && !adm)) { view.replaceChildren(h("a", { class: "back", href: "#lore" }, "← 百科"), h("p", { class: "empty lx-none", text: "百科里还没有这一条。" })); return; }
  const t = ix.topics.find((x) => x.id === e.cat), ok = can(S, e.id), hero = heroOf(S, e), used = new Set(), [, tag] = label(S, e), body = e.body || [], rel = relOf(ix, e), also = (e.alias || []).filter((a) => !e.title.includes(a));
  const evs = ix.eventsOf(e.id).filter((x) => adm || !x.hidden), openEv = evs.filter((x) => can(S, "era-" + x.era)), shutEras = [...new Set(evs.filter((x) => !can(S, "era-" + x.era)).map((x) => x.era))];
  const more = related(ix, e.id, { see: (id) => can(S, id), skip: new Set(ok ? rel.map((r) => r.id).filter(Boolean) : []), max: 10 }).filter((x) => adm || !x.hidden);
  const same = ix.entries.filter((x) => x.cat === e.cat && (adm || !x.hidden)), i = same.indexOf(e), prev = same[i - 1], next = same[i + 1];
  const sec = (title, ...kids) => h("section", { class: "lx-sec" }, h("div", { class: "lx-h" }, h("h3", { text: title })), ...kids);
  view.replaceChildren(h("div", { class: "lx-entry" },
    h("a", { class: "back", href: "#lore" }, "← 百科"),
    h("header", { class: "lx-head" }, face(S, e, "big"), h("div", { class: "lx-ht" }, t ? h("div", { class: zh("era-age"), text: topicName(t) }) : null, h("h2", { class: zh(), text: e.title }), tag && !e.title.includes(tag) ? h("div", { class: "lx-tag", text: tag }) : null, also.length ? h("div", { class: "lx-also" }, h("span", { text: "也叫" }), h("span", { class: zh(), text: also.join("、") })) : null, e.hidden ? h("span", { class: "tag", text: "已隐藏" }) : null, h("p", { class: zh("era-sum") }, linked(S, e.summary || "", e.id, used)))),
    adm || hero ? h("div", { class: "row lx-act" }, hero ? h("button", { class: "btn small", type: "button", onclick: () => openHeroCard(hero, 0, true, true) }, "游戏里的招式") : null, adm ? h("button", { class: "btn small ghost", type: "button", onclick: async () => (await tools()).editEntry(S, e) }, "编辑") : null) : null,
    ok && (e.facts || []).length ? h("dl", { class: "lx-facts " + zh() }, e.facts.map(pair).map(([k, v]) => h("div", {}, h("dt", { text: k }), h("dd", {}, linked(S, v, e.id))))) : null,
    ok ? (body.length ? h("div", { class: zh("lx-body") }, body.map((p) => h("p", {}, linked(S, p, e.id, used)))) : adm ? h("p", { class: "muted", text: "这一条还没有正文，点「编辑」就能写。" }) : null)
      : body.length ? h("div", { class: "card lx-gate" }, h("p", { text: "🔒 正文要用源晶解锁，解锁一次永久能看。" }), buyBtn(S, e.id, "解锁正文")) : null,
    ok && rel.length ? sec("关系", h("div", { class: "lx-rel" }, rel.map((r) => { const x = r.id && ix.byId.get(r.id), to = x && (adm || !x.hidden) && x !== e; return h(to ? "a" : "div", { class: "lx-r", href: to ? "#lore-" + x.id : null }, to ? face(S, x, "xs") : h("span", { class: "lx-face lx-seal xs" }, h("i", { class: zh(), text: r.name[0] })), h("span", {}, h("b", { text: r.name }), h("small", { class: zh(), text: r.how }))); }))) : null,
    openEv.length || shutEras.length ? sec("大事记", openEv.length ? h("ol", { class: "lx-evs" }, openEv.map((ev) => evLine(S, ev, { self: e.id }))) : null, ...shutEras.map((id) => { const era = ix.eras.find((x) => x.id === id), n = evs.filter((x) => x.era === id).length; return h("a", { class: "lx-more", href: "#era-" + id }, h("span", { text: "🔒" }), h("b", { class: zh(), text: era.name }), h("span", { text: `还有 ${n} 条，解锁这个时代就能看` })); })) : null,
    more.length ? sec("相关条目", h("div", { class: "lx-tags" }, more.map((x) => h("a", { class: "chip", href: "#lore-" + x.id }, h("span", { class: zh(), text: x.title }))))) : null,
    h("nav", { class: "era-nav" }, prev ? h("a", { class: "btn ghost", href: "#lore-" + prev.id }, "← ", h("span", { class: zh(), text: prev.title })) : h("span"), next ? h("a", { class: "btn ghost", href: "#lore-" + next.id }, h("span", { class: zh(), text: next.title }), " →") : h("span"))));
}

/* ---------- 一个时代 ---------- */
function drawEra(S, eraId) {
  const { ix, view } = S, adm = admin(S), i = ix.eras.findIndex((e) => e.id === eraId), era = ix.eras[i];
  if (!era) { location.replace("#lore"); return; }
  const prev = ix.eras[i - 1], next = ix.eras[i + 1], list = ix.events.filter((e) => e.era === eraId && (adm || !e.hidden)), ok = can(S, "era-" + eraId), rows = [], heads = []; let last = null;
  for (const ev of list) {
    if (ev.ph && ev.ph !== last) { const el = h("li", { class: zh("tl-ph"), text: ev.ph }); rows.push(el); heads.push([ev.ph, el]); } last = ev.ph || last;
    const hide = ev.sp && !adm && !S.spoil && !S.shown.has(ev.id); /* 站长看什么都不遮 */
    rows.push(h("li", { class: "tl-item" + (ev.hidden ? " hidden-entry" : "") }, h("div", { class: zh("tl-year"), text: ev.t || "" }), h("div", { class: "tl-dot" }),
      h("div", { class: "tl-body" }, hide ? h("button", { class: "tl-spoiler", type: "button", onclick: () => { S.shown.add(ev.id); S.draw(); } }, "剧透 · 点一下显示")
        : h("p", {}, adm ? h("button", { class: "lx-ed", type: "button", title: "编辑这条记事", "aria-label": "编辑这条记事", onclick: async () => (await tools()).editEvent(S, ev, eraId) }, "✎") : null, linked(S, ev.text || "", ""), ev.sp ? h("span", { class: "tag", text: "剧透" }) : null, ev.hidden ? h("span", { class: "tag", text: "已隐藏" }) : null))));
  }
  const cast = castOf(ix, eraId), spoil = h("input", { type: "checkbox" }); spoil.checked = S.spoil; spoil.addEventListener("change", () => { S.spoil = spoil.checked; S.draw(); });
  view.replaceChildren(h("a", { class: "back", href: "#lore" }, "← 百科"),
    h("header", { class: "era-head" }, h("div", { class: "era-age" }, h("span", { class: zh(), text: era.age }), " · ", h("span", { text: `第 ${i + 1} 个时代` })), h("h2", { class: zh(), text: era.name }), h("div", { class: zh("era-range big"), text: era.range }), h("p", { class: zh("era-sum"), text: era.sum }),
      h("div", { class: "row" }, adm || !ok || !list.some((e) => e.sp) ? null : h("label", { class: "toggle" }, spoil, "显示全部剧透"), adm ? h("button", { class: "btn small", type: "button", onclick: async () => (await tools()).editEvent(S, null, eraId) }, "+ 新增记事") : null)),
    ...(cast.length > 1 ? [h("div", { class: "lx-who" }, cast.map((e) => h("a", { href: "#lore-" + e.id }, face(S, e), h("b", { text: short(e) }))))] : []),
    ...(ok && heads.length > 1 ? [hscroll(h("div", { class: "chips lx-chips" }, heads.map(([t, el]) => h("button", { class: "chip", type: "button", onclick: () => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 128, behavior: "smooth" }) }, h("span", { class: zh(), text: t })))), "小标题")] : []),
    ok ? h("ol", { class: "timeline" }, rows.length ? rows : [h("li", { class: "empty", text: "这个时代还没有记事" })])
      : h("div", { class: "card lx-gate" }, h("p", { text: `🔒 这个时代的 ${list.length} 条记事要用源晶解锁。` }), h("p", { class: "muted", text: "解锁一次永久能看。" }), buyBtn(S, "era-" + eraId, "解锁这个时代")),
    h("nav", { class: "era-nav" }, prev ? h("a", { class: "btn ghost", href: "#era-" + prev.id }, "← ", h("span", { class: zh(), text: prev.name })) : h("span"), next ? h("a", { class: "btn ghost", href: "#era-" + next.id }, h("span", { class: zh(), text: next.name }), " →") : h("span")));
}
