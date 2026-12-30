// 百科：按时代排的时间线 + 不按时间的设定

import { tune } from "./tune.js?v=1798652308";
import { h, toast, modal } from "./util.js?v=1798652308";

// 每次打开单独持有数据，退出或撤权后不向其他账号复用。
export async function openBook(context,book,eraId) {
const {ERAS,EVENTS,TOPICS,LORE}=book;
const state = { tab: "eras", spoilers: false, revealed: new Set(), openEntry: new Set() };
let overrides = null;
/* lore-mail.js 在读正文的同时已经开始读「改动」和存档了（pre），第一次直接用那两个结果，不用再排队读 */
const pre = context.pre || {};


// ---------- 看故事要花源晶：每个时代的时间线、每条设定的正文，1000 源晶解锁一个；站长不用 ----------
const COST = tune("gem.lore", { one: 1000 }); /* 站长能在网页上改 */
let me = null; /* 当前登录玩家的存档 */
async function loadMe(api) { try { me = api.user ? await api.getPlayer() : null; } catch (_) { me = null; } return me; }
const canRead = (api, id) => !!(api.user && api.user.isAdmin) || !!(me && (me.lore || []).includes(id));
function buyBtn(api, id, redraw, label = "解锁") {
  return h("button", { class: "btn small solid", onclick: async (ev) => {
    if (!api.user) { toast("先登录才能解锁"); return; }
    const b = ev.currentTarget, p = (await loadMe(api)) || { crystals: 0, owned: ["lenie"] }, have = p.crystals || 0;
    if (have < COST.one) { toast(`源晶不够，还差 ${COST.one - have}`); return; }
    if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = `再点一次，花 ${COST.one} 源晶（现有 ${have}）`; return; }
    let poor = false; b.disabled = true;
    try {
      const np = await api.editPlayer((q) => { const L = q.lore || [], n = q.crystals || 0; poor = false; if (L.includes(id)) return null; if (n < COST.one) { poor = true; return null; } return { crystals: n - COST.one, lore: [...L, id] }; });
      if (poor) { b.disabled = false; toast("源晶不够了"); return; } me = np; toast("解锁了"); redraw();
    } catch (e) { b.disabled = false; toast(api.errText ? api.errText(e) : String(e)); }
  } }, `◆ ${COST.one} ${label}`);
}

async function loadOverrides(api) {
  if (overrides) return overrides;
  const early = pre.overrides; pre.overrides = null;
  overrides = await (early || api.loreOverrides());
  return overrides;
}
/* 打开页面时：改动和存档一起读（以前读完一个才读下一个） */
async function loadFirst(api) {
  const early = pre.me; pre.me = null;
  await Promise.all([loadOverrides(api), early ? early.then((p) => { me = api.user ? p : null; }) : loadMe(api)]);
}

// 把默认数据和数据库里的改动合在一起
function merged(kind) {
  const base = kind === "event" ? EVENTS : LORE;
  const map = new Map(base.map((e, i) => [e.id, { ...e, _i: i }]));
  for (const [id, o] of Object.entries(overrides || {})) {
    const k = o.kind || (EVENTS.some((e) => e.id === id) ? "event" : LORE.some((e) => e.id === id) ? "entry" : null);
    if (k !== kind) continue;
    if (o.deleted) map.delete(id);
    else map.set(id, { ...(map.get(id) || { _i: 9999 }), ...o, id });
  }
  return [...map.values()];
}

/* 分类：默认三类，加上数据库里 kind 为 topic 的新分类（order 决定排在哪） */
function topics() {
  const list = TOPICS.map((t, i) => ({ ...t, _o: i }));
  for (const [id, o] of Object.entries(overrides || {})) {
    if (o.kind !== "topic") continue;
    const at = list.findIndex((t) => t.id === id);
    if (o.deleted) { if (at >= 0) list.splice(at, 1); continue; }
    const old = at >= 0 ? list[at] : { _o: 9999 };
    const t = { ...old, ...o, id, _o: typeof o.order === "number" ? o.order : old._o };
    if (at >= 0) list[at] = t; else list.push(t);
  }
  return list.sort((a, b) => a._o - b._o);
}

/* 站长导入补充条目：读一个 JSON 文件，逐条存进数据库。已经在线改过的条目跳过，不覆盖。 */
async function importAdditions(api, file, redraw) {
  let data = null;
  try { data = JSON.parse(await file.text()); } catch (_) { data = null; }
  const list = data && data.format === "mizpah-lore-additions" && Array.isArray(data.items) ? data.items : null;
  if (!list) { toast("这不是百科补充文件"); return; }
  let added = 0; const skipped = [], same = (it) => it.kind === "entry" && merged("entry").some((e) => (e.title || "").trim() === String(it.title || "").trim()); /* 自己已经写过同名的也跳过 */
  for (const it of list) {
    const { id, ...rest } = it || {};
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,60}$/.test(id) || !["entry", "event", "topic"].includes(rest.kind)) continue;
    if (overrides[id] || same(rest)) { skipped.push(rest.title || rest.name || rest.t || id); continue; }
    try { await api.saveLore(id, rest); overrides[id] = rest; added++; }
    catch (e) { toast(api.errText ? api.errText(e) : String(e)); break; }
  }
  redraw();
  const close = modal(
    h("h3", { text: "导入完成" }),
    h("p", { text: `新加了 ${added} 条。` }),
    skipped.length ? h("p", { class: "muted", text: `这 ${skipped.length} 条已经有了（你在线写过、改过或导入过），没动：${skipped.slice(0, 20).join("、")}${skipped.length > 20 ? " 等" : ""}` }) : null,
    h("div", { class: "row" }, h("button", { class: "btn solid", onclick: () => close() }, "好")));
}

function eventsOf(eraId, admin) {
  return merged("event")
    .filter((e) => e.era === eraId && (admin || !e.hidden))
    .sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || a._i - b._i);
}

async function save(api, id, data, redraw) {
  try {
    await api.saveLore(id, data);
    overrides[id] = data; toast("已保存"); redraw();
  } catch (e) { toast(api.errText(e)); }
}

function spoilerToggle(redraw) {
  const cb = h("input", { type: "checkbox" }); cb.checked = state.spoilers;
  cb.addEventListener("change", () => { state.spoilers = cb.checked; redraw(); });
  return h("label", { class: "toggle" }, cb, "显示全部剧透");
}

// ---------- 时代列表 ----------
async function viewLore({ api, $view, setCleanup }) {
  const wrap = h("div"); $view.append(wrap);
  wrap.append(h("p", { class: "empty", text: "加载中…" }));
  await loadFirst(api);

  function draw() {
    const admin = !!(api.user && api.user.isAdmin);
    const tabs = h("div", { class: "seg" },
      h("button", { class: state.tab === "eras" ? "on" : "", onclick: () => { state.tab = "eras"; draw(); } }, "按时代"),
      h("button", { class: state.tab === "topics" ? "on" : "", onclick: () => { state.tab = "topics"; draw(); } }, "设定"));
    let body;
    if (state.tab === "eras") {
      const ages = [...new Set(ERAS.map((e) => e.age))];
      body = ages.map((age) => h("section", { class: "age" },
        h("h3", { class: "age-name", text: age }),
        h("ol", { class: "era-list" }, ERAS.filter((e) => e.age === age).map((era) => {
          const n = eventsOf(era.id, admin).length;
          const idx = ERAS.indexOf(era) + 1;
          return h("li", {}, h("a", { class: "era-card", href: "#era-" + era.id },
            h("span", { class: "era-no", text: String(idx) }),
            h("span", { class: "era-main" },
              h("span", { class: "era-title" }, h("b", { text: era.name }), h("span", { class: "era-range", text: era.range })),
              h("span", { class: "era-sum", text: era.sum }),
              h("span", { class: "era-count", text: canRead(api, "era-" + era.id) ? `${n} 条记事 →` : `🔒 ${n} 条记事 · ◆ ${COST.one} 源晶解锁 →` }))));
        }))));
    } else {
      body = topics().map((t) => {
        const items = merged("entry").filter((e) => e.cat === t.id && (admin || !e.hidden)).sort((a, b) => a._i - b._i);
        return h("section", { class: "age" },
          h("div", { class: "age-row" }, h("h3", { class: "age-name", text: t.name }),
            admin ? h("button", { class: "btn small", onclick: () => editEntry(null, t.id) }, "+ 新增") : null),
          h("div", { class: "entries" }, items.map(entryCard)));
      });
    }
    const file = h("input", { type: "file", accept: ".json,application/json", style: "display:none" });
    file.addEventListener("change", () => { const f = file.files && file.files[0]; if (f) importAdditions(api, f, draw); file.value = ""; });
    wrap.replaceChildren(
      h("div", { class: "page-head" }, h("h2", { text: "百科" }), tabs),
      ...(admin ? [h("div", { class: "row" }, file, h("button", { class: "btn small ghost", onclick: () => file.click() }, "导入补充条目"))] : []),
      ...body
    );
  }

  function entryCard(e) {
    const admin = !!(api.user && api.user.isAdmin);
    const open = state.openEntry.has(e.id);
    return h("article", { class: "entry" + (e.hidden ? " hidden-entry" : "") },
      h("h4", {}, e.title, e.hidden ? h("span", { class: "tag", text: "已隐藏" }) : null),
      h("p", { class: "sum", text: e.summary || "" }),
      open && canRead(api, e.id) && (e.body || []).length ? h("div", { class: "body" }, e.body.map((p) => h("p", { text: p }))) : null,
      h("div", { class: "row" },
        (e.body || []).length ? (canRead(api, e.id)
          ? h("button", { class: "btn small ghost", onclick: () => { open ? state.openEntry.delete(e.id) : state.openEntry.add(e.id); draw(); } }, open ? "收起" : "展开")
          : buyBtn(api, e.id, () => { state.openEntry.add(e.id); draw(); }, "解锁正文")) : null,
        admin ? h("button", { class: "btn small ghost", onclick: () => editEntry(e) }, "编辑") : null,
        admin ? h("button", { class: "btn small ghost", onclick: () => { const { id, _i, ...rest } = e; save(api, id, { ...rest, kind: "entry", hidden: !e.hidden }, draw); } }, e.hidden ? "公开" : "隐藏") : null));
  }

  function editEntry(e, cat) {
    const isNew = !e;
    e = e || { id: "x" + Date.now().toString(36), cat, title: "", summary: "", body: [] };
    const title = h("input", { value: e.title }), sum = h("textarea", { style: "min-height:70px" }), body = h("textarea");
    sum.value = e.summary || ""; body.value = (e.body || []).join("\n\n");
    const close = modal(
      h("h3", { text: isNew ? "新增设定" : "编辑设定" }),
      h("label", { class: "field" }, "标题", title),
      h("label", { class: "field" }, "简介", sum),
      h("label", { class: "field" }, "正文（空一行是新段落）", body),
      h("div", { class: "row" },
        h("button", { class: "btn solid", onclick: () => {
          if (!title.value.trim()) return toast("标题不能空");
          save(api, e.id, { kind: "entry", cat: e.cat, title: title.value.trim(), summary: sum.value.trim(),
            body: body.value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean), hidden: !!e.hidden }, draw);
          close();
        } }, "保存"),
        !isNew ? delBtn(() => { api.deleteLore(e.id).then(() => { overrides[e.id] = { deleted: true, kind: "entry" }; draw(); close(); }); }) : null,
        h("button", { class: "btn ghost", onclick: () => close() }, "取消")));
  }

  draw();

}

function delBtn(onSure) {
  return h("button", { class: "btn ghost", onclick: (ev) => {
    const b = ev.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "再点一次确认删除"; return; }
    onSure();
  } }, "删除");
}

// ---------- 单个时代的时间线 ----------
async function viewEra({ api, $view, setCleanup }, eraId) {
  const era = ERAS.find((e) => e.id === eraId);
  if (!era) { location.hash = "#lore"; return; }
  const wrap = h("div"); $view.append(wrap);
  await loadFirst(api);
  const i = ERAS.indexOf(era), prev = ERAS[i - 1], next = ERAS[i + 1];

  function draw() {
    const admin = !!(api.user && api.user.isAdmin);
    const list = eventsOf(era.id, admin);
    const rows = [];
    let lastPh = null;
    for (const ev of list) {
      if (ev.ph && ev.ph !== lastPh) { rows.push(h("li", { class: "tl-ph", text: ev.ph })); }
      lastPh = ev.ph || lastPh;
      const hide = ev.sp && !admin && !state.spoilers && !state.revealed.has(ev.id); /* 站长看什么都不遮 */
      rows.push(h("li", { class: "tl-item" + (ev.hidden ? " hidden-entry" : "") },
        h("div", { class: "tl-year", text: ev.t || "" }),
        h("div", { class: "tl-dot" }),
        h("div", { class: "tl-body" },
          hide
            ? h("button", { class: "tl-spoiler", onclick: () => { state.revealed.add(ev.id); draw(); } }, "剧透 · 点一下显示")
            : h("p", {}, ev.text, ev.sp ? h("span", { class: "tag", text: "剧透" }) : null, ev.hidden ? h("span", { class: "tag", text: "已隐藏" }) : null),
          admin ? h("div", { class: "row" },
            h("button", { class: "btn small ghost", onclick: () => editEvent(ev) }, "编辑"),
            h("button", { class: "btn small ghost", onclick: () => { const { id, _i, ...rest } = ev; save(api, id, { ...rest, kind: "event", hidden: !ev.hidden }, draw); } }, ev.hidden ? "公开" : "隐藏")) : null)));
    }
    wrap.replaceChildren(
      h("a", { class: "back", href: "#lore" }, "← 所有时代"),
      h("header", { class: "era-head" },
        h("div", { class: "era-age", text: `${era.age} · 第 ${i + 1} 个时代` }),
        h("h2", { text: era.name }),
        h("div", { class: "era-range big", text: era.range }),
        h("p", { class: "era-sum", text: era.sum }),
        h("div", { class: "row" }, admin ? null : spoilerToggle(draw),
          admin ? h("button", { class: "btn small", onclick: () => editEvent(null) }, "+ 新增记事") : null)),
      canRead(api, "era-" + era.id)
        ? h("ol", { class: "timeline" }, rows.length ? rows : [h("li", { class: "empty", text: "这个时代还没有记事" })])
        : h("div", { class: "card", style: "padding:18px;text-align:center" },
            h("p", { text: `🔒 这个时代的 ${list.length} 条记事要用源晶解锁。` }),
            h("p", { class: "muted", text: api.user ? "解锁一次永久能看。" : "登录后才能解锁。" }),
            api.user ? buyBtn(api, "era-" + era.id, draw, "解锁这个时代") : h("a", { class: "btn solid", href: "#login" }, "去登录")),
      h("nav", { class: "era-nav" },
        prev ? h("a", { class: "btn ghost", href: "#era-" + prev.id }, "← " + prev.name) : h("span"),
        next ? h("a", { class: "btn ghost", href: "#era-" + next.id }, next.name + " →") : h("span"))
    );
  }

  function editEvent(ev) {
    const isNew = !ev;
    const list = eventsOf(era.id, true);
    ev = ev || { id: "v" + Date.now().toString(36), era: era.id, y: list.length ? (list[list.length - 1].y || 0) + 1 : 0, t: "", text: "", ph: list.length ? list[list.length - 1].ph : "" };
    const t = h("input", { value: ev.t || "", placeholder: "例如：约130年、年份未定" });
    const y = h("input", { type: "number", step: "any", value: String(ev.y ?? 0) });
    const ph = h("input", { value: ev.ph || "", placeholder: "可以空着" });
    const text = h("textarea"); text.value = ev.text || "";
    const sp = h("input", { type: "checkbox" }); sp.checked = !!ev.sp;
    const close = modal(
      h("h3", { text: isNew ? "新增记事" : "编辑记事" }),
      h("label", { class: "field" }, "显示的年份", t),
      h("label", { class: "field" }, "排序用的数字（越小越靠前；年份不确定就填个大概）", y),
      h("label", { class: "field" }, "小标题（同一段的记事写一样的）", ph),
      h("label", { class: "field" }, "内容", text),
      h("label", { class: "toggle" }, sp, "剧透"),
      h("div", { class: "row", style: "margin-top:12px" },
        h("button", { class: "btn solid", onclick: () => {
          if (!text.value.trim()) return toast("内容不能空");
          save(api, ev.id, { kind: "event", era: era.id, y: Number(y.value) || 0, t: t.value.trim(), ph: ph.value.trim() || null,
            text: text.value.trim(), sp: sp.checked, hidden: !!ev.hidden }, draw);
          close();
        } }, "保存"),
        !isNew ? delBtn(() => { api.deleteLore(ev.id).then(() => { overrides[ev.id] = { deleted: true, kind: "event" }; draw(); close(); }); }) : null,
        h("button", { class: "btn ghost", onclick: () => close() }, "取消")));
  }

  draw();

}


return eraId ? viewEra(context,eraId) : viewLore(context);
}
