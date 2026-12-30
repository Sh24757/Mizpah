// 书架：看书、写书。地址：#books 书架，#books-fav 我收藏的，#books-mine 我写的，#book-<书id> 封面和目录，#book-<书id>-<章id> 看正文，#write-<书id> 改书，#write-<书id>-<章id|new> 写一章
import { h, toast, modal } from "./util.js?v=1798602139";
import { LIMIT, countText } from "./books-api.js?v=1798602139";
import { touch, knows, onSynced, syncSoon } from "./sync.js?v=1798602139";
import { bindPicker, clipBind, socialOwned, refreshSocial, tipBox, tipList } from "./social.js?v=1798602139";

const get = (k, d) => { try { const v = localStorage.getItem("msj_book_" + k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
const set = (k, v) => { try { v == null ? localStorage.removeItem("msj_book_" + k) : localStorage.setItem("msj_book_" + k, JSON.stringify(v)); return true; } catch (_) { return false; } };
/* 草稿跟着账号走（sync.js）：存、删都从这里过 */
const setDraft = (k, v) => { const had = localStorage.getItem("msj_book_draft_" + k) != null, ok = set("draft_" + k, v); if (v || had) touch("d:" + k); return ok; };

/* ---------- 收藏：存档 p.bookFav = { 书id: 上次看到它更新到哪（pub 的时间） }。书加了新章 pub 会变大，比记着的新就亮红点 ---------- */
const FAV_MAX = 100; let favs = {}, favUid = "";
export async function loadFavs(api) {
  const uid = api.user ? api.user.uid : ""; if (!uid) { favs = {}; favUid = ""; return favs; }
  if (uid !== favUid) { favs = {}; favUid = uid; }
  try { const p = await api.getPlayer(); if (api.user && api.user.uid === uid) favs = { ...((p && p.bookFav) || {}) }; } catch (_) {} return favs;
}
const isFav = (b) => Object.hasOwn(favs, b.id), isNew = (b) => isFav(b) && b.pub > favs[b.id];
async function setFav(api, id, at) { /* at：看到哪了；null = 不收藏了 */
  let full = false;
  const p = await api.editPlayer((c) => { const f = { ...(c.bookFav || {}) }; full = false; if (at == null) { if (!(id in f)) return null; delete f[id]; } else { if (!(id in f) && Object.keys(f).length >= FAV_MAX) { full = true; return null; } if (f[id] >= at) return null; f[id] = at; } return { bookFav: f }; });
  favs = { ...((p && p.bookFav) || {}) }; if (full) throw new Error(`最多收藏 ${FAV_MAX} 本`);
}
const seenFav = (api, b) => { if (isNew(b)) setFav(api, b.id, b.pub).catch(() => {}); };

const num = (n) => (n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, "") + " 万字" : n + " 字");
const total = (b) => b.toc.reduce((s, c) => s + c.n, 0);
const day = (ms) => { const d = new Date(ms); return ms ? `${d.getFullYear() === new Date().getFullYear() ? "" : d.getFullYear() + " 年 "}${d.getMonth() + 1} 月 ${d.getDate()} 日` : ""; };
/* 规则还没发布时 Firestore 会回 permission-denied，跟普通读者说人话 */
const errText = (api, e) => ((e && e.code) === "permission-denied" ? (api.user && api.user.isAdmin ? "没有权限：书架要先在 Firebase 控制台发布新的 Firestore 规则" : "现在打不开。书可能被作者收回了，或者书架还没开通") : api.errText(e));

const jacket = (b, cls = "") => h("span", { class: `bk-jacket bk-c${b.color}${b.bind && b.bind !== "plain" ? " bk-bind-" + b.bind : ""} ${cls}` }, h("b", { text: b.title }), h("small", { text: b.name }));
export const bookCard = (b, href = "#book-" + b.id) => h("a", { class: "bk-card", href }, jacket(b), isNew(b) ? h("i", { class: "bk-newdot", text: "新章" }) : null,
  h("span", { class: "bk-meta" }, h("b", { text: b.title }), h("small", { text: `${b.name} · ${b.toc.length} 章` })));

function ask(title, text, yes, run) {
  const ok = h("button", { class: "btn bk-danger" }, yes);
  const close = modal(h("h3", { text: title }), h("p", { class: "muted", text }), h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: () => close() }, "取消"), ok));
  ok.onclick = async () => { ok.disabled = true; if (await run()) close(); else ok.disabled = false; };
}

export async function viewBooks({ api, $view, setCleanup }, r) {
  const [page, id, cid] = r.split("-");
  const root = h("div", { class: "bk" }), me = api.user;
  $view.append(root);
  const wait = () => root.replaceChildren(h("div", { class: "boot-wait" }, h("span", { class: "boot-dot" }), "加载中…"));
  const note = (text, ...kids) => root.replaceChildren(h("div", { class: "bk-note" }, h("p", { text }), ...kids, h("a", { class: "btn", href: "#books" }, "回书架")));
  /* 做一件会失败的事：失败弹提示，返回成没成功 */
  const tryDo = async (fn, okText) => { try { await fn(); okText && toast(okText); return true; } catch (e) { console.error(e); toast(errText(api, e)); return false; } };
  try {
    if (page === "books") return await shelf(id === "mine" ? "mine" : id === "fav" ? "fav" : "");
    wait();
    const [b] = await Promise.all([api.getBook(id), page === "write" ? syncSoon() : loadFavs(api)]);
    if (!root.isConnected) return;
    if (!b) return note("没有这本书。可能被作者删掉或者收回了。");
    if (page === "write") {
      if (!me || b.uid !== me.uid) return note("只有作者能改这本书。");
      return cid ? await editor(b, cid === "new" ? null : cid) : studio(b);
    }
    return cid ? await reader(b, cid) : cover(b);
  } catch (e) {
    console.error(e);
    if (root.isConnected) note(errText(api, e));
  }

  // ---------- 书架 ----------
  async function shelf(kind) {
    const mine = kind === "mine", fav = kind === "fav", tab = (k, t) => h("button", { class: k === kind ? "on" : "", onclick: () => (location.hash = "#books" + (k && "-" + k)) }, t);
    const grid = h("div", { class: "bk-grid" }, h("p", { class: "muted", text: "读取中…" }));
    root.replaceChildren(
      h("div", { class: "page-head" }, h("h2", { text: "书架" }),
        h("div", { class: "seg" }, tab("", "大家的书"), tab("fav", "收藏"), tab("mine", "我写的")),
        h("button", { class: "btn solid bk-new", onclick: () => (me ? bookForm(null) : login()) }, "写一本书")), grid);
    const say = (t) => grid.replaceChildren(h("p", { class: "muted bk-empty", text: t }));
    if ((mine || fav) && !me) return say(mine ? "登录之后，你写的书会放在这里。" : "登录之后，收藏的书会放在这里。");
    try {
      if (!mine) await loadFavs(api);
      if (fav) {
        const ids = Object.keys(favs); if (!ids.length) return say("还没有收藏。打开一本书，点「收藏」，出了新章这里会亮红点。");
        const got = await Promise.all(ids.map((x) => api.getBook(x).then((b) => ({ x, b })).catch((e) => ({ x, b: null, net: (e && e.code) !== "permission-denied" })))), ok = got.filter((g) => g.b && g.b.pub).map((g) => g.b).sort((a, b) => isNew(b) - isNew(a) || b.pub - a.pub), gone = got.filter((g) => !g.net && !(g.b && g.b.pub)), bad = got.some((g) => g.net);
        grid.replaceChildren(...ok.map((b) => bookCard(b)), gone.length ? h("p", { class: "muted bk-gone" }, `有 ${gone.length} 本被作者收回或者删掉了。`, h("button", { class: "linkish", onclick: async () => { for (const g of gone) if (!await tryDo(() => setFav(api, g.x, null))) return; shelf(kind); } }, "从收藏里拿掉")) : "", bad ? h("p", { class: "muted bk-gone", text: "有几本没读出来，检查一下网络再进来看看。" }) : "");
        return;
      }
      const list = await (mine ? api.myBooks() : api.listBooks());
      if (!list.length) return say(mine ? "你还没写过书。点「写一本书」开始。" : "书架还是空的，来写第一本。");
      grid.replaceChildren(...list.map((b) => { const c = bookCard(b, (mine ? "#write-" : "#book-") + b.id); if (mine) c.append(h("i", { class: "bk-state" + (b.pub ? " on" : ""), text: b.pub ? "已公开" : "草稿" })); return c; }));
    } catch (e) { console.error(e); say(errText(api, e)); }
  }
  function login() { sessionStorage.setItem("afterLogin", "#books-mine"); toast("先登录才能写书"); location.hash = "#login"; }

  /* 书名、简介、封面颜色：新建和修改共用 */
  function bookForm(b) {
    let color = b ? b.color : Math.floor(Math.random() * LIMIT.color);
    const title = h("input", { maxlength: LIMIT.title, value: b ? b.title : "", placeholder: `最多 ${LIMIT.title} 个字` }), intro = h("textarea", { maxlength: LIMIT.intro, placeholder: "这本书讲什么（可以不填）" });
    intro.value = b ? b.intro : "";
    const pick = h("div", { class: "bk-colors" }), err = h("div", { class: "err" }), ok = h("button", { class: "btn solid" }, b ? "保存" : "建好，开始写");
    const draw = () => pick.replaceChildren(...Array.from({ length: LIMIT.color }, (_, i) => h("button", { type: "button", class: `bk-dot bk-c${i}` + (i === color ? " on" : ""), "aria-label": `封面颜色 ${i + 1}`, "aria-pressed": String(i === color), onclick: () => { color = i; draw(); } })));
    draw();
    const binds = bindPicker(api, b ? b.bind : "plain");
    const close = modal(h("h3", { text: b ? "书名和封面" : "写一本书" }), h("label", { class: "field" }, "书名", title), h("label", { class: "field" }, "简介", intro),
      h("div", { class: "field" }, "封面颜色", pick), binds.el, err, h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: () => close() }, "取消"), ok));
    ok.onclick = async () => {
      ok.disabled = true; err.textContent = "";
      try {
        await refreshSocial(api);
        const bind = clipBind(binds.id());
        if (bind !== "plain" && !socialOwned("bind", bind)) throw new Error("还没解锁这款精装封面");
        const k = await api.saveBook(b && b.id, { title: title.value, intro: intro.value, color, bind });
        close();
        if (b) { Object.assign(b, await api.getBook(b.id)); studio(b); toast("保存好了"); } else location.hash = `#write-${k}-new`;
      } catch (e) { console.error(e); err.textContent = errText(api, e); ok.disabled = false; }
    };
    setTimeout(() => title.focus(), 50);
  }

  // ---------- 封面和目录 ----------
  /* 收藏 / 取消收藏 */
  function favBtn(b) {
    const x = h("button", { class: "btn bk-fav" }), draw = () => { x.textContent = isFav(b) ? "★ 已收藏" : "☆ 收藏"; x.classList.toggle("on", isFav(b)); x.setAttribute("aria-pressed", String(isFav(b))); };
    x.onclick = async () => { if (!me) { sessionStorage.setItem("afterLogin", location.hash); toast("登录后才能收藏"); location.hash = "#login"; return; } x.disabled = true; const on = !isFav(b); await tryDo(() => setFav(api, b.id, on ? b.pub : null), on ? "收藏了，出新章会亮红点" : "不收藏了"); x.disabled = false; draw(); };
    draw(); return x;
  }
  function cover(b) {
    const last = get("at_" + b.id, null), at = b.toc.find((c) => c.id === last);
    const own = me && me.uid === b.uid, fresh = isNew(b); seenFav(api, b);
    const tips = h("div", { class: "bk-tip-box" });
    root.replaceChildren(h("a", { class: "back", href: "#books" }, "← 书架"),
      h("div", { class: "bk-cover" }, jacket(b, "big"),
        h("div", { class: "bk-about" }, h("h1", { text: b.title }), h("p", { class: "muted", text: `${b.name} 著 · ${b.toc.length} 章 · ${num(total(b))}` + (b.pub ? ` · ${day(b.pub)}更新` : " · 草稿") }),
          b.intro ? h("p", { class: "bk-intro", text: b.intro }) : null,
          h("div", { class: "bk-row" }, b.toc.length ? h("a", { class: "btn solid", href: `#book-${b.id}-${(at || b.toc[0]).id}` }, at ? "接着看" : "开始看") : null, b.pub && !own ? favBtn(b) : null,
            own ? h("a", { class: "btn", href: "#write-" + b.id }, "去改") : null,
            !own && me && me.isAdmin ? h("button", { class: "btn bk-danger", onclick: () => removeBook(b, "#books") }, "站长 · 删除这本书") : null))),
      b.pub ? tips : null,
      h("h2", { class: "bk-h" }, "目录", fresh ? h("i", { class: "bk-newdot flat", text: "有新章" }) : null),
      b.toc.length ? h("ol", { class: "bk-toc" }, b.toc.map((c, i) => h("li", {}, h("a", { href: `#book-${b.id}-${c.id}`, class: c === at ? "on" : "" }, h("i", { text: String(i + 1) }), h("span", { text: c.t }), h("small", { class: "muted", text: num(c.n) }))))) : h("p", { class: "muted", text: "还没有章节。" }));
    if (b.pub) fillTips(b, tips);
  }
  async function fillTips(b, box) {
    const list = h("div");
    const reload = async () => { try { list.replaceChildren(tipList(await api.listTips(b.id))); } catch (_) { list.replaceChildren(h("p", { class: "muted", text: "打赏记录暂时读不到。" })); } };
    box.replaceChildren(tipBox({ api, book: b, onDone: reload }).el, h("h2", { class: "bk-h", text: "近来打赏" }), list);
    await reload();
  }
  const removeBook = (b, to) => ask(`删除《${b.title}》？`, "整本书和所有章节都会删掉，找不回来。", "删除", async () => {
    if (!await tryDo(() => api.deleteBook(b.id), "删掉了")) return false;
    b.toc.forEach((c) => setDraft(`${b.id}_${c.id}`, null)); setDraft(`${b.id}_new`, null); set("at_" + b.id, null);
    location.hash = to; return true;
  });

  // ---------- 看正文 ----------
  async function reader(b, cid) {
    const i = b.toc.findIndex((c) => c.id === cid);
    if (i < 0) return note("没有这一章。可能被作者删掉了。", h("a", { class: "btn solid", href: "#book-" + b.id }, "看目录"));
    const text = await api.getChapter(b.id, cid);
    if (!root.isConnected) return;
    if (text == null) return note("这一章读不到。", h("a", { class: "btn solid", href: "#book-" + b.id }, "看目录"));
    set("at_" + b.id, cid); seenFav(api, b);
    const SIZES = [15, 17, 19, 22, 26]; let size = Math.max(0, Math.min(SIZES.length - 1, get("size", 2) | 0));
    const body = h("article", { class: "bk-text" }, h("h1", { text: b.toc[i].t }), text.split(/\n+/).filter((p) => p.trim()).map((p) => h("p", { text: p.trim() })));
    const small = h("button", { class: "btn small ghost", "aria-label": "字小一点" }, "字小"), big = h("button", { class: "btn small ghost", "aria-label": "字大一点" }, "字大");
    const fit = (by) => { size = Math.max(0, Math.min(SIZES.length - 1, size + by)); body.style.fontSize = SIZES[size] + "px"; small.disabled = !size; big.disabled = size === SIZES.length - 1; if (by) set("size", size); };
    small.onclick = () => fit(-1); big.onclick = () => fit(1); fit(0);
    const go = (c, t) => (c ? h("a", { class: "btn", href: `#book-${b.id}-${c.id}` }, t) : h("span", { class: "btn ghost off", text: t === "上一章" ? "第一章了" : "看完了" }));
    const tips = h("div", { class: "bk-tip-box" }), line = h("i", { class: "bk-line" }); /* 顶栏底下那条线：这一章读到哪了 */
    const track = () => { const r = body.getBoundingClientRect(), way = r.height - innerHeight * 0.7; line.style.transform = `scaleX(${way > 0 ? Math.max(0, Math.min(1, (90 - r.top) / way)) : 1})`; };
    addEventListener("scroll", track, { passive: true }); addEventListener("resize", track); setCleanup(() => { removeEventListener("scroll", track); removeEventListener("resize", track); }); requestAnimationFrame(track);
    root.replaceChildren(h("div", { class: "bk-bar" }, h("a", { class: "back", href: "#book-" + b.id, "aria-label": `回《${b.title}》的目录` }, "←"), h("span", { class: "bk-where" }, h("b", { text: `第 ${i + 1} 章 / 共 ${b.toc.length} 章` }), h("small", { text: `${b.toc[i].t} · ${b.title}` })), h("span", { class: "bk-row" }, small, big), line), body,
      h("div", { class: "bk-turn" }, go(b.toc[i - 1], "上一章"), h("a", { class: "btn ghost", href: "#book-" + b.id }, "目录"), go(b.toc[i + 1], "下一章")),
      b.pub ? tips : null);
    if (b.pub) fillTips(b, tips);
  }

  // ---------- 作者：管一本书 ----------
  function studio(b) {
    const again = async () => { Object.assign(b, await api.getBook(b.id)); if (root.isConnected) studio(b); };
    const act = (btn, fn, t) => async () => { btn.disabled = true; if (await tryDo(fn, t)) await tryDo(again); btn.disabled = false; };
    const pub = h("button", { class: "btn" + (b.pub ? "" : " solid") }, b.pub ? "收回，改成草稿" : "公开这本书");
    pub.onclick = act(pub, () => api.publishBook(b.id, !b.pub), b.pub ? "收回了，现在只有你能看" : "公开了，大家都能看到");
    pub.disabled = !b.toc.length;
    const unsaved = get(`draft_${b.id}_new`, null);
    root.replaceChildren(h("a", { class: "back", href: "#books-mine" }, "← 我写的"),
      h("div", { class: "bk-cover" }, jacket(b, "big"),
        h("div", { class: "bk-about" }, h("h1", { text: b.title }), h("p", { class: "muted", text: `${b.toc.length} 章 · ${num(total(b))}` }),
          h("p", { class: "bk-pub" }, h("i", { class: "bk-state" + (b.pub ? " on" : ""), text: b.pub ? "已公开" : "草稿" }), b.pub ? "大家都能看，改了会马上更新。" : b.toc.length ? "别的玩家看不到，公开以后才会上书架。" : "写完第一章就能公开。"),
          h("div", { class: "bk-row" }, pub, h("button", { class: "btn", onclick: () => bookForm(b) }, "书名和封面"), b.toc.length ? h("a", { class: "btn ghost", href: "#book-" + b.id }, "看成品") : null))),
      h("div", { class: "h-head" }, h("h2", { class: "bk-h", text: "章节" }), h("a", { class: "btn small solid", href: `#write-${b.id}-new` }, unsaved ? "接着写没存的那章" : "写新的一章")),
      b.toc.length ? h("ol", { class: "bk-toc edit" }, b.toc.map((c, i) => {
        const mv = (by, t, label) => { const x = h("button", { class: "bk-mv", "aria-label": label, title: label }, t); x.onclick = act(x, () => api.moveChapter(b.id, c.id, by)); x.disabled = !b.toc[i + by]; return x; };
        return h("li", {}, h("a", { href: `#write-${b.id}-${c.id}` }, h("i", { text: String(i + 1) }), h("span", { text: c.t }), h("small", { class: "muted", text: get(`draft_${b.id}_${c.id}`, null) ? "有没存的改动" : num(c.n) })), mv(-1, "↑", "往前移"), mv(1, "↓", "往后移"));
      })) : h("p", { class: "muted", text: "还没有章节。" }),
      h("button", { class: "linkish bk-del", onclick: () => removeBook(b, "#books-mine") }, "删除这本书"));
  }

  // ---------- 作者：写一章 ----------
  async function editor(b, cid) {
    const row = cid ? b.toc.find((c) => c.id === cid) : null;
    if (cid && !row) return note("没有这一章。");
    const text = cid ? await api.getChapter(b.id, cid) : "";
    if (!root.isConnected) return;
    if (text == null) return note("这一章读不到。");
    let base = { t: row ? row.t : "", x: text }, key = `${b.id}_${cid || "new"}`;
    const draft = get("draft_" + key, null); /* 没存就离开时留下的字 */
    if (draft && !knows("d:" + key)) touch("d:" + key); /* 以前留在这台设备上的：现在知道是自己的书了，传到账号 */
    const title = h("input", { class: "bk-ct", maxlength: LIMIT.chapter, placeholder: `第 ${b.toc.length + 1} 章叫什么`, "aria-label": "章节名" });
    const area = h("textarea", { class: "bk-area", maxlength: LIMIT.text, placeholder: "从这里开始写。换行就是新的一段。", "aria-label": "正文" });
    title.value = draft ? draft.t : base.t; area.value = draft ? draft.x : base.x;
    const state = h("small", { class: "muted", role: "status" }), save = h("button", { class: "btn solid" }, "保存");
    const dirty = () => title.value !== base.t || area.value !== base.x;
    let kept = true;
    const keep = () => { clearTimeout(timer); kept = setDraft(key, dirty() ? { t: title.value, x: area.value } : null); };
    const show = (t) => { state.textContent = `${num(countText(area.value))}${area.value.length > LIMIT.text * 0.9 ? `（一章最多 ${LIMIT.text}）` : ""} · ` + (t || (!dirty() ? "已保存" : kept ? me ? "没保存，草稿跟着账号走" : "没保存，先记在这台设备上" : "没保存")); };
    const grow = () => { const y = scrollY; area.style.height = "auto"; area.style.height = area.scrollHeight + 4 + "px"; scrollTo(0, y); };
    let timer = 0;
    const typed = () => { grow(); show(); clearTimeout(timer); timer = setTimeout(() => { keep(); show(); }, 500); };
    title.oninput = area.oninput = typed;
    const drop = h("button", { class: "linkish", hidden: !draft, onclick: () => { title.value = base.t; area.value = base.x; keep(); grow(); show(); drop.hidden = true; } }, "不要没保存的改动");
    save.onclick = async () => {
      const t = title.value, x = area.value; save.disabled = true; show("保存中…");
      try {
        const k = await api.saveChapter(b.id, cid, t, x);
        setDraft(key, null); base = { t, x };
        if (!cid) { cid = k; key = `${b.id}_${k}`; history.replaceState(null, "", `#write-${b.id}-${k}`); } /* 新的一章有编号了：再点保存就是改它，不会又多一章 */
        keep(); drop.hidden = true; del.hidden = false; show(); toast(b.pub ? "保存好了，读者现在就能看到" : "保存好了");
      } catch (e) { console.error(e); toast(errText(api, e)); keep(); show(); }
      save.disabled = false;
    };
    const off = onSynced((L) => { if (!L.includes("d:" + key) || dirty()) return; const d = get("draft_" + key, null); if (d) { title.value = d.t; area.value = d.x; drop.hidden = false; grow(); show("接上了你在别的设备上写的"); } }); /* 别的设备刚写的到了，这边还没动过就换上 */
    addEventListener("pagehide", keep); setCleanup(() => { off(); removeEventListener("pagehide", keep); keep(); });
    /* 删这一章放在最底下，免得在目录里点错；新的一章还没存就没有 */
    const del = h("button", { class: "linkish bk-del", hidden: !cid, onclick: () => ask(`删除「${base.t || title.value}」？`, "这一章会删掉，找不回来。" + (b.toc.length === 1 && b.pub ? "这是最后一章，删了以后这本书会变回草稿。" : ""), "删除", async () => { if (!await tryDo(() => api.deleteChapter(b.id, cid), "删掉了")) return false; base = { t: title.value, x: area.value }; setDraft(key, null); location.hash = "#write-" + b.id; return true; }) }, "删除这一章");
    root.replaceChildren(h("a", { class: "back", href: "#write-" + b.id, text: `← ${b.title}` }), title, area,
      h("div", { class: "bk-save" }, h("span", {}, state, drop), save), h("div", { class: "bk-end" }, del));
    grow(); show(draft ? "接着上次没保存的写" : ""); if (!cid) title.focus();
  }
}
