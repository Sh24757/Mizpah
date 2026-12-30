/* 百科的数据这一层（2026-12-31）：把「书里的基础正文」和「站长在网页上的改动」合在一起，认名字、搜索、算大事记和关系。
   全是纯函数，不碰网页、不联网。画页面在 view-lore.js，站长编辑、导入在 lore-edit.js。正文都在数据库里，这里一个字的设定都没有。
   一条设定（entry）的字段：cat 分类、title 标题、summary 简介、body 正文（一段一项）、hidden 隐藏；2026-12-31 加了
     tag 一句话身份、alias 别名 ["西怜"]（条目页会写「也叫」）、find 还认哪些词 ["三姐妹"]（不显示，只用来搜和在正文里认）、
     facts 资料 ["生卒：约60—134年"]、rel 关系 ["迪恩：父亲"]、ord 排在分类里第几（小的在前）。
   facts、rel 用「甲：乙」一行一条，不用两层数组：数据库（Firestore）不收数组里再套数组。 */

/* 这几类排在「人物」那一栏，别的分类排在「设定」；以后加的分类带 people: true 也算人物 */
const PEOPLE = new Set(["spirits", "six", "people2", "people3", "people9", "gods"]);
export const isPeople = (t) => !!t && (t.people === true || (t.people !== false && PEOPLE.has(t.id)));

/* 标题里拆出来、但平时说话也常用的词：不拿来认人，不然「万物回归」会跳到潮琳那一条去 */
const PLAIN = new Set(["恒定", "回归", "解析", "延续", "开启", "映照", "称号", "封锁", "寿命", "长枪"]);
/* 只有一个字的名字：前一个字、后一个字是这些时说的不是祂（源晶、起源、风波、容易……） */
const ONE = { 源: ["伪想起资来根水电同", "质王湖晶头城泉自于"], 忿: ["", "之"], 波: ["风奔光水一", "及折动浪澜涛克"], 易: ["容贸交轻简不平", "经于容"] };

/* 「某某与某某之神」是一个名字，不从「与」拆开。（不用正则的往回看：旧 iPhone 不认，整个文件会打不开） */
const parts = (s) => String(s || "").split(/[·／/、]/).flatMap((x) => (/(之神|真神)$/.test(x.trim()) ? [x] : x.split("与"))).map((x) => x.trim().replace(/^《(.+)》$/, "$1")).filter(Boolean);
const okName = (n) => (n.length > 1 ? !PLAIN.has(n) : !!ONE[n]);
/* 一条设定有哪些叫法：标题拆开（「喜灵／欢伯」「源湖与雾盆山」），再加站长写的别名。第一个是平时叫的那个 */
export function namesOf(e) {
  const t = String(e.title || "").trim(), out = [], add = (n) => { if (okName(n) && !out.includes(n)) out.push(n); };
  parts(t).forEach(add); if (/·/.test(t) && !/[／、]/.test(t)) add(t); [...(e.alias || []), ...(e.find || [])].forEach((a) => parts(a).length > 1 ? add(String(a).trim()) : parts(a).forEach(add));
  return out;
}
/* 「迪恩：父亲」拆成 [迪恩, 父亲] */
export const pair = (s) => { const m = /^\s*([^：:]+?)\s*[：:]\s*([\s\S]*?)\s*$/.exec(String(s || "")); return m ? [m[1], m[2]] : [String(s || "").trim(), ""]; };
/* 印章上的那个字：标题的第一个字（没有图的条目用） */
export const sealOf = (e) => [...String(e.title || "").replace(/[《「“]/g, "")][0] || "？";

/* 把基础正文和改动合在一起。ov：{id: 改动}（站长改过、加过的，deleted 就是删了的） */
export function mergeBook({ ERAS, EVENTS, TOPICS, LORE }, ov) {
  const isEv = new Set(EVENTS.map((e) => e.id)), isEn = new Set(LORE.map((e) => e.id)), all = Object.entries(ov || {});
  const lay = (base, want) => {
    const map = new Map(base.map((e, i) => [e.id, { ...e, _i: i }]));
    for (const [id, o] of all) { const k = o.kind || (isEv.has(id) ? "event" : isEn.has(id) ? "entry" : null); if (k !== want) continue; if (o.deleted) map.delete(id); else map.set(id, { ...(map.get(id) || { _i: 9999 }), ...o, id }); }
    return [...map.values()];
  };
  const eraNo = new Map(ERAS.map((e, i) => [e.id, i]));
  const entries = lay(LORE, "entry").sort((a, b) => (a.ord ?? 1e6 + a._i) - (b.ord ?? 1e6 + b._i));
  const events = lay(EVENTS, "event").filter((e) => eraNo.has(e.era)).sort((a, b) => eraNo.get(a.era) - eraNo.get(b.era) || (a.y ?? 0) - (b.y ?? 0) || a._i - b._i);
  const topics = TOPICS.map((t, i) => ({ ...t, _o: i }));
  for (const [id, o] of all) { if (o.kind !== "topic") continue; const at = topics.findIndex((t) => t.id === id); if (o.deleted) { if (at >= 0) topics.splice(at, 1); continue; } const old = at >= 0 ? topics[at] : { _o: 9999 }, t = { ...old, ...o, id, _o: typeof o.order === "number" ? o.order : old._o }; if (at >= 0) topics[at] = t; else topics.push(t); }
  topics.sort((a, b) => a._o - b._o);
  return { eras: ERAS, entries, events, topics };
}

/* 认名字：一段字里出现了哪些条目。长的名字先认（「海洋神殿」不会被认成「海洋」） */
export function nameTable(entries) {
  const of = new Map(); for (const e of entries) for (const n of namesOf(e)) if (!of.has(n)) of.set(n, e.id);
  const list = [...of.keys()].sort((a, b) => b.length - a.length), re = list.length ? new RegExp(list.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g") : null;
  /* 找出每一处：[从哪、到哪、条目 id、名字] */
  const scan = (s) => { const out = []; if (!re || !s) return out; re.lastIndex = 0; for (let m = re.exec(s); m; m = re.exec(s)) { const n = m[0], at = m.index, one = ONE[n]; if (one && (one[0].includes(s[at - 1] || "\n") || one[1].includes(s[at + 1] || "\n"))) continue; out.push([at, at + n.length, of.get(n), n]); } return out; };
  return { find: (n) => of.get(String(n || "").trim()) || null, scan, ids: (s) => new Set(scan(s).map((x) => x[2])) };
}

/* 全书的索引：谁在哪些记事里出现过、谁的正文提到了谁 */
export function indexBook(book) {
  const table = nameTable(book.entries), byId = new Map(book.entries.map((e) => [e.id, e])), inEvents = new Map(), eventWho = new Map(), refs = new Map();
  for (const ev of book.events) { const ids = table.ids(ev.text); eventWho.set(ev.id, ids); for (const id of ids) { if (!inEvents.has(id)) inEvents.set(id, []); inEvents.get(id).push(ev); } }
  for (const e of book.entries) { const c = new Map(); for (const s of [e.summary, ...(e.body || []), ...(e.rel || []).map((r) => pair(r)[0])]) for (const [, , id] of table.scan(s)) if (id !== e.id) c.set(id, (c.get(id) || 0) + 1); refs.set(e.id, c); }
  return { ...book, table, byId, eventsOf: (id) => inEvents.get(id) || [], whoIn: (evId) => eventWho.get(evId) || new Set(), refs };
}

/* 还跟谁有关：正文里提到的、和提到这一条的，次数多的在前。skip：已经写在「关系」里的不重复。see：看得到正文的才算（没解锁的不漏出来） */
export function related(ix, id, { see = () => true, skip = new Set(), max = 12 } = {}) {
  const n = new Map(), add = (k, v) => { if (k !== id && !skip.has(k) && ix.byId.has(k)) n.set(k, (n.get(k) || 0) + v); };
  if (see(id)) for (const [k, v] of ix.refs.get(id) || []) add(k, v * 2);
  for (const [from, c] of ix.refs) if (from !== id && see(from) && c.has(id)) add(from, c.get(id));
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, max).map(([k]) => ix.byId.get(k));
}

/* 关系：["迪恩：父亲"] → [{name, how, id}]；名字对得上条目就能点 */
export const relOf = (ix, e) => (e.rel || []).map(pair).filter(([n]) => n).map(([name, how]) => ({ name, how, id: ix.table.find(name) }));

/* 一个时代里出现得最多的人物 */
export function castOf(ix, eraId, max = 8) {
  const who = new Set(ix.topics.filter(isPeople).map((t) => t.id)), n = new Map();
  for (const ev of ix.events) if (ev.era === eraId && !ev.hidden) for (const id of ix.whoIn(ev.id)) { const e = ix.byId.get(id); if (e && who.has(e.cat) && !e.hidden) n.set(id, (n.get(id) || 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, max).map(([id]) => ix.byId.get(id));
}

/* 游戏里的角色对应哪一条（「最初的乐尼」对「乐尼」，「西怜／喜灵」对「喜灵」） */
export function heroEntry(ix, heroName) {
  for (const n of parts(heroName)) { const id = ix.table.find(n); if (id) return ix.byId.get(id); }
  for (const n of parts(heroName)) { const hit = ix.table.scan(n)[0]; if (hit) return ix.byId.get(hit[2]); }
  return null;
}

/* 搜索。see(id)：正文看得到吗；seeEra(eraId)：这个时代的记事看得到吗。空格隔开的几个词都要有。
   返回 {hits:[{e, snip}], evs:[{ev, snip}], shut: 还有几条藏在没解锁的正文、记事里} */
export function search(ix, q, { see = () => true, seeEra = () => true, admin = false, max = 40 } = {}) {
  const words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return { hits: [], evs: [], shut: 0 };
  const has = (s, w) => String(s || "").toLowerCase().includes(w), cut = (s) => { const low = s.toLowerCase(), at = Math.min(...words.map((w) => low.indexOf(w)).filter((i) => i >= 0)), a = Math.max(0, at - 14); return (a ? "…" : "") + s.slice(a, a + 54) + (a + 54 < s.length ? "…" : ""); };
  let shut = 0; const hits = [];
  for (const e of ix.entries) {
    if (e.hidden && !admin) continue; const names = [...new Set([...namesOf(e), e.title || ""])], extra = [...(e.alias || []), ...(e.find || [])], open = [e.title, ...names, ...extra, e.summary].join("\n"), body = [...(e.body || []), ...(e.facts || []), ...(e.rel || [])];
    let score = 0, all = true, inBody = false;
    for (const w of words) { const s = names.some((n) => n.toLowerCase() === w) ? 100 : names.some((n) => n.toLowerCase().startsWith(w)) ? 80 : has(e.title, w) || extra.some((n) => has(n, w)) ? 60 : has(e.summary, w) ? 30 : body.some((p) => has(p, w)) ? 10 : 0; if (!s) { all = false; break; } if (s === 10 && !has(open, w)) inBody = true; score += s; }
    if (!all) continue; if (inBody && !see(e.id)) { shut++; continue; }
    const from = score >= 60 * words.length ? null : [e.summary, ...(see(e.id) ? body : [])].find((p) => words.some((w) => has(p, w))); hits.push({ e, score, snip: from ? cut(from) : e.summary || "" }); /* 名字就对上了：直接给简介 */
  }
  const evs = [];
  for (const ev of ix.events) { if (ev.hidden && !admin) continue; const s = `${ev.t || ""} ${ev.ph || ""} ${ev.text || ""}`; if (!words.every((w) => has(s, w))) continue; if (!seeEra(ev.era)) { shut++; continue; } evs.push({ ev, snip: (ev.text || "").length > 90 && words.some((w) => has(ev.text, w)) ? cut(ev.text) : ev.text }); /* 短的整条给 */ }
  hits.sort((a, b) => b.score - a.score); return { hits: hits.slice(0, max), evs: evs.slice(0, max), shut };
}

/* 一条设定的正文指纹：导入更新时用来看「站长后来改过没有」 */
export function printOf(o) { const s = JSON.stringify(o.kind === "event" ? [o.t || "", o.text || ""] : [o.title || "", o.summary || "", o.body || []]); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = ((a << 5) + a) ^ c; b = ((b << 5) + b) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
