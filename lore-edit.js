/* 百科里只有站长用的东西（2026-12-31）：编辑设定和记事、导入补充条目、导出备份。点了才下载，玩家不会下到这个文件。
   S 是 view-lore.js 开的那一本：S.ov 是数据库里的改动，改完 S.rebuild() 重建索引、S.draw() 重画。
   没碰到的字段一律原样留着（以前编辑一次会把别的字段丢掉）。 */
import { h, toast, modal } from "./util.js?v=1798850451";
import { pair, printOf } from "./lore-core.js?v=1798850451";

const err = (S, e) => toast(S.api.errText ? S.api.errText(e) : String(e));
/* 数据库不收 undefined */
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && !k.startsWith("_") && k !== "id"));
async function put(S, id, data) { const d = clean(data); await S.api.saveLore(id, d); S.ov[id] = d; }
async function save(S, id, data) { try { await put(S, id, data); toast("已保存"); S.rebuild(); S.draw(); return true; } catch (e) { err(S, e); return false; } }
const rows = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const field = (label, el, tip) => h("label", { class: "field" }, label, el, tip ? h("small", { text: tip }) : null);
const area = (v, tall) => { const t = h("textarea", { style: `min-height:${tall}px` }); t.value = v; return t; };
/* 删除、要点两下 */
const delBtn = (onSure) => h("button", { class: "btn ghost", type: "button", onclick: (ev) => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "再点一次确认删除"; return; } onSure(); } }, "删除");

/* ---------- 编辑一条设定 ---------- */
export function editEntry(S, e, cat) {
  const isNew = !e; e = e || { id: "x" + Date.now().toString(36), kind: "entry", cat, title: "", summary: "", body: [] };
  const title = h("input", { value: e.title || null }), tag = h("input", { value: e.tag || null, placeholder: "例如：洛因的父亲、行商" }), alias = h("input", { value: (e.alias || []).join("、") || null, placeholder: "例如：西怜、欢伯" }), find = h("input", { value: (e.find || []).join("、") || null, placeholder: "例如：三姐妹" }), names = (el) => el.value.split(/[、,，]/).map((x) => x.trim()).filter(Boolean);
  const pick = h("select", {}, S.ix.topics.map((t) => h("option", { value: t.id, selected: t.id === e.cat }, t.name)), h("option", { value: "+" }, "+ 新分类…")), nt = h("input", { placeholder: "新分类的名字", hidden: true }), ppl = h("input", { type: "checkbox" }), pplRow = h("label", { class: "toggle", hidden: true }, ppl, "这一类是人物（显示成头像格子）");
  pick.addEventListener("change", () => { nt.hidden = pplRow.hidden = pick.value !== "+"; });
  const sum = area(e.summary || "", 70), facts = area((e.facts || []).join("\n"), 80), rel = area((e.rel || []).join("\n"), 80), body = area((e.body || []).join("\n\n"), 180), hid = h("input", { type: "checkbox" }); hid.checked = !!e.hidden;
  const close = modal(h("h3", { text: isNew ? "新增设定" : "编辑设定" }), field("标题", title), field("一句话身份（格子里名字下面那行小字）", tag), field("别名（用顿号隔开；会写在「也叫」后面）", alias), field("还认这些词（不显示，只用来搜、在正文里能点）", find), field("分类", pick), nt, pplRow,
    field("简介（没解锁也看得到）", sum), field("资料（一行一条，写成「生卒：约60—134年」）", facts), field("关系（一行一条，写成「迪恩：父亲」）", rel), field("正文（空一行是新段落）", body), h("label", { class: "toggle" }, hid, "先隐藏，只有我看得到"),
    h("div", { class: "row", style: "margin-top:12px" }, h("button", { class: "btn solid", type: "button", onclick: async () => {
      if (!title.value.trim()) return toast("标题不能空"); let c = pick.value;
      if (c === "+") { const name = nt.value.trim(); if (!name) return toast("新分类要有名字"); c = "c" + Date.now().toString(36); try { await put(S, c, { kind: "topic", name, order: 1 + Math.max(0, ...S.ix.topics.map((t) => t._o < 9999 ? t._o : 0)), people: ppl.checked }); } catch (x) { return err(S, x); } }
      const ok = await save(S, e.id, { ...e, kind: "entry", cat: c, title: title.value.trim(), tag: tag.value.trim(), alias: names(alias), find: names(find), summary: sum.value.trim(), facts: rows(facts.value), rel: rows(rel.value), body: body.value.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean), hidden: hid.checked });
      if (ok) close();
    } }, "保存"), !isNew ? delBtn(async () => { try { await S.api.deleteLore(e.id); S.ov[e.id] = { deleted: true, kind: "entry" }; S.rebuild(); close(); location.hash = "#lore"; } catch (x) { err(S, x); } }) : null, h("button", { class: "btn ghost", type: "button", onclick: () => close() }, "取消")));
}

/* ---------- 编辑一条记事 ---------- */
export function editEvent(S, ev, eraId) {
  const isNew = !ev, list = S.ix.events.filter((x) => x.era === eraId), last = list[list.length - 1]; ev = ev || { id: "v" + Date.now().toString(36), kind: "event", era: eraId, y: last ? (last.y || 0) + 1 : 0, t: "", text: "", ph: last ? last.ph : "" };
  const t = h("input", { value: ev.t || null, placeholder: "例如：约130年、年份未定" }), y = h("input", { type: "number", step: "any", value: String(ev.y ?? 0) }), ph = h("input", { value: ev.ph || null, placeholder: "可以空着" }), text = area(ev.text || "", 140);
  const sp = h("input", { type: "checkbox" }), hid = h("input", { type: "checkbox" }); sp.checked = !!ev.sp; hid.checked = !!ev.hidden;
  const close = modal(h("h3", { text: isNew ? "新增记事" : "编辑记事" }), field("显示的年份", t), field("排序用的数字（越小越靠前；年份不确定就填个大概）", y), field("小标题（同一段的记事写一样的）", ph), field("内容", text), h("label", { class: "toggle" }, sp, "剧透"), h("label", { class: "toggle" }, hid, "先隐藏，只有我看得到"),
    h("div", { class: "row", style: "margin-top:12px" }, h("button", { class: "btn solid", type: "button", onclick: async () => {
      if (!text.value.trim()) return toast("内容不能空");
      if (await save(S, ev.id, { ...ev, kind: "event", era: ev.era, y: Number(y.value) || 0, t: t.value.trim(), ph: ph.value.trim() || null, text: text.value.trim(), sp: sp.checked, hidden: hid.checked })) close();
    } }, "保存"), !isNew ? delBtn(async () => { try { await S.api.deleteLore(ev.id); S.ov[ev.id] = { deleted: true, kind: "event" }; S.rebuild(); S.draw(); close(); } catch (x) { err(S, x); } }) : null, h("button", { class: "btn ghost", type: "button", onclick: () => close() }, "取消")));
}

/* ---------- 导入 ---------- */
/* 文件：{format, items:[{id, kind, …}]}。一条可以是全新的，也可以只写要改的几项。
     was：这一条原来的指纹（lore-core.js 的 printOf）。对得上 = 站长没改过，正文可以放心更新；对不上就当站长改过，默认不动，让站长自己选。
   资料类的（别名、生卒、关系、排序……）不动站长写的字：已经有的留着，只补没有的。 */
const FORMATS = ["mizpah-lore-additions", "mizpah-lore-additions-2"], TEXT = { entry: ["title", "summary", "body"], event: ["t", "text", "ph", "y", "sp", "era"], topic: [] };
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null), empty = (v) => v == null || v === "" || (Array.isArray(v) && !v.length);
/* 列表类的合起来：同名的（冒号前面一样）留站长的 */
const join = (mine, more) => { const key = (x) => pair(x)[0], has = new Set((mine || []).map(key)); return [...(mine || []), ...more.filter((x) => !has.has(key(x)))]; };
/* 看一遍要做什么，不写库。返回 [{id, what, title, patch, was}]：new 新条目、ev 新记事、topic 分类、more 补资料、text 更新正文、mine 你改过、gone 你删过 */
export function planImport(S, items) {
  const { ix, ov } = S, evs = new Map(ix.events.map((e) => [e.id, e])), tops = new Map(ix.topics.map((t) => [t.id, t])), titles = new Map(ix.entries.map((e) => [(e.title || "").trim(), e])), out = [];
  for (const it of items) {
    const { id: id0, was, ...all } = it || {}, kind = all.kind; if (typeof id0 !== "string" || !/^[A-Za-z0-9_-]{1,60}$/.test(id0) || !TEXT[kind]) continue;
    let cur = kind === "entry" ? ix.byId.get(id0) : kind === "event" ? evs.get(id0) : tops.get(id0); const title = all.title || all.name || (cur && (cur.title || cur.name)) || `${all.t || ""} ${(all.text || (cur && cur.text) || "").slice(0, 18)}…`;
    if (!cur && ov[id0] && ov[id0].deleted) { if (all.title || all.text || all.name) out.push({ id: id0, what: "gone", title, patch: all }); continue; }
    if (!cur && kind === "entry" && all.title) cur = titles.get(all.title.trim()) || null; /* 站长自己写过同名的：补到那一条上 */
    if (!cur) { if (all.title || all.text || all.name) out.push({ id: id0, what: kind === "entry" ? "new" : kind === "event" ? "ev" : "topic", title, patch: all }); continue; }
    const id = cur.id, text = {}, more = {};
    for (const [k, v] of Object.entries(all)) {
      if (k === "kind" || same(cur[k], v) || (k === "cat" && id !== id0)) continue; /* 同名条目放在哪一类听站长的 */ if (TEXT[kind].includes(k)) { text[k] = v; continue; }
      if (["alias", "find", "facts", "rel"].includes(k)) { const n = join(cur[k], v); if (!same(n, cur[k])) more[k] = n; } else if (["ord", "cat", "order", "name", "people"].includes(k) || empty(cur[k])) more[k] = v;
    }
    if (Object.keys(more).length) out.push({ id, what: kind === "topic" ? "topic" : "more", title, patch: { kind, ...more }, cur });
    if (Object.keys(text).length) out.push({ id, what: was && was === printOf({ ...cur, kind }) ? "text" : "mine", title, patch: { kind, ...text }, cur });
  }
  return out;
}
const GROUPS = [["new", "新条目", true], ["ev", "新记事", true], ["more", "补资料（别名、生卒、关系、排序；你写的字不动）", true], ["text", "更新正文（你没改过的）", true], ["topic", "分类", true], ["mine", "你自己改过、写过的（默认不动）", false], ["gone", "你删掉过的（默认不加回来）", false]];

export async function importFile(S, file) {
  let data = null; try { data = JSON.parse(await file.text()); } catch (_) { data = null; }
  if (!data || !FORMATS.includes(data.format) || !Array.isArray(data.items)) { toast("这不是百科补充文件"); return; }
  const plan = planImport(S, data.items); if (!plan.length) { toast("里面的都已经有了，不用再导"); return; }
  plan.forEach((p) => { p.on = GROUPS.find((g) => g[0] === p.what)[2]; });
  const n = () => new Set(plan.filter((p) => p.on).map((p) => p.id)).size, goB = h("button", { class: "btn solid", type: "button" }), say = () => { goB.textContent = `导入选中的 ${n()} 条`; goB.disabled = !n(); };
  /* 点开看具体内容：新的字；有旧的就一起给 */
  const show = (p) => { const t = (o) => [o.t, o.title, o.summary, ...(o.body || []), o.text, ...(o.alias ? ["别名：" + o.alias.join("、")] : []), ...(o.facts || []), ...(o.rel || [])].filter(Boolean).join("\n"); return h("div", { class: "keep-zh lx-diff" }, (p.what === "text" || p.what === "mine") && p.cur ? h("div", { class: "old" }, h("small", { text: "现在的" }), h("p", { text: t(Object.fromEntries(Object.keys(p.patch).map((k) => [k, p.cur[k]]))) })) : null, h("div", {}, h("small", { text: "文件里的" }), h("p", { text: t(p.patch) || JSON.stringify(p.patch) }))); };
  const box = (g) => {
    const list = plan.filter((p) => p.what === g[0]); if (!list.length) return null; const all = h("input", { type: "checkbox" }), cbs = [], sync = () => { all.checked = list.every((p) => p.on); all.indeterminate = !all.checked && list.some((p) => p.on); say(); };
    const body = h("div", { class: "lx-imp" }, list.map((p) => { const cb = h("input", { type: "checkbox" }); cb.checked = p.on; cbs.push(cb); cb.addEventListener("change", () => { p.on = cb.checked; sync(); }); const d = h("details", {}, h("summary", { class: "keep-zh", text: p.title })); d.addEventListener("toggle", () => { if (d.open && d.children.length < 2) d.append(show(p)); }); return h("div", {}, cb, d); }));
    all.addEventListener("change", () => { list.forEach((p, i) => { p.on = cbs[i].checked = all.checked; }); sync(); }); all.checked = list.every((p) => p.on);
    return h("div", { class: "lx-ig" }, all, h("details", {}, h("summary", {}, h("span", { text: g[1] }), h("b", { text: ` ${list.length} 条` })), body));
  };
  const close = modal(h("h3", { text: "看一眼再导入" }), h("p", { class: "muted", text: "点开每一行能看到具体内容，不想要的把勾去掉。" }), GROUPS.map(box), h("div", { class: "row", style: "margin-top:12px" }, goB, h("button", { class: "btn ghost", type: "button", onclick: () => close() }, "取消")));
  say();
  goB.onclick = async () => {
    const todo = new Map(); for (const p of plan) if (p.on) todo.set(p.id, { ...(todo.get(p.id) || {}), ...p.patch });
    const was = new Map([...todo.keys()].map((id) => [id, S.ov[id] || null])), ids = [...todo.keys()]; let done = 0, bad = null; goB.disabled = true;
    const one = async () => { while (ids.length && !bad) { const id = ids.shift(), old = S.ov[id] && !S.ov[id].deleted ? S.ov[id] : {}; try { await put(S, id, { ...old, ...todo.get(id) }); done++; goB.textContent = `正在写 ${done} / ${todo.size}…`; } catch (e) { bad = e; } } };
    await Promise.all([one(), one(), one(), one(), one(), one()]); close(); S.rebuild(); S.draw();
    const end = modal(h("h3", { text: bad ? "没写完" : "导入好了" }), h("p", { text: `写进去 ${done} 条。` }), bad ? h("p", { class: "muted", text: "中途断了：" + (S.api.errText ? S.api.errText(bad) : String(bad)) + "。再导一次同一个文件就行，写过的会自动跳过。" }) : null,
      h("div", { class: "row" }, h("button", { class: "btn solid", type: "button", onclick: () => end() }, "好"), h("button", { class: "btn ghost", type: "button", onclick: async (ev) => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "再点一次，全部改回去"; return; } b.disabled = true; b.textContent = "正在改回去…"; try { for (const [id, o] of was) { if (o) await put(S, id, o); else if (S.ov[id]) { await S.api.deleteLore(id); S.ov[id] = { deleted: true }; } } toast("改回去了"); } catch (e) { err(S, e); } S.rebuild(); S.draw(); end(); } }, "撤销这次导入")));
  };
}

/* ---------- 导出备份：基础正文和所有改动存成一个文件 ---------- */
export function exportBook(S) {
  const now = new Date(), day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`, url = URL.createObjectURL(new Blob([JSON.stringify({ format: "mizpah-lore-backup", day, book: S.book, changes: S.ov }, null, 1)], { type: "application/json" }));
  const a = h("a", { href: url, download: `mizpah-lore-${day}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); toast("备份存好了，在下载里");
}
