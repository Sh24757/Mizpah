// 书架的读写：Firebase 版和演示版，方法一样。页面在 view-books.js，说明见 开发说明.md「书架」
// 一本书 = books/{id}：{ uid, name, title, intro, color, bind, toc:[{id,t,n}], pub, at, up }，pub 空 = 草稿，有时间 = 公开（最近一次公开 / 加新章的时间，书架按它排）
// 正文 = books/{id}/chapters/{章id}：{ text, up }。一章一份，看到哪章才下哪章
// 打赏 = books/{id}/tips/{赏id}：{ from, name, amount, note, at }。只追加，不改书本身
export const LIMIT = { title: 30, intro: 300, chapter: 40, text: 20000, toc: 200, color: 8, note: 40 };
export const BINDS = ["plain", "gilt", "moon", "velvet", "mithril", "glass"];
export const TIPS = [100, 500, 1000, 5000];

const cut = (s, n) => String(s == null ? "" : s).trim().slice(0, n);
export const countText = (s) => String(s || "").replace(/\s/g, "").length; /* 字数：不算空格和换行 */
/* 读回来的书洗一遍：目录是作者自己写进数据库的，格式不对也不能让页面出错 */
function clean(id, d) {
  const ms = (t) => (t == null ? 0 : typeof t === "number" ? t : t.toMillis ? t.toMillis() : 0);
  return {
    id, uid: String(d.uid || ""), name: cut(d.name, 20) || "旅人", title: cut(d.title, LIMIT.title) || "没有名字的书", intro: cut(d.intro, LIMIT.intro),
    color: Number.isInteger(d.color) && d.color >= 0 && d.color < LIMIT.color ? d.color : 0,
    bind: BINDS.includes(d.bind) ? d.bind : "plain",
    toc: (Array.isArray(d.toc) ? d.toc : []).filter((c) => c && /^[A-Za-z0-9]{1,40}$/.test(c.id)).slice(0, LIMIT.toc)
      .map((c) => ({ id: c.id, t: cut(c.t, LIMIT.chapter) || "未命名", n: Number.isSafeInteger(c.n) && c.n > 0 ? c.n : 0 })),
    pub: ms(d.pub), up: ms(d.up)
  };
}
const info = (d) => {
  const title = cut(d.title, LIMIT.title);
  if (!title) throw new Error("先给书起个名字");
  return { title, intro: cut(d.intro, LIMIT.intro), color: d.color | 0, bind: BINDS.includes(d.bind) ? d.bind : "plain" };
};
const cleanTip = (id, d) => {
  const ms = (t) => (t == null ? 0 : typeof t === "number" ? t : t.toMillis ? t.toMillis() : 0);
  return {
    id, from: String(d.from || ""), name: cut(d.name, 20) || "旅人",
    amount: TIPS.includes(d.amount) ? d.amount : 0, note: cut(d.note, LIMIT.note), at: ms(d.at)
  };
};
/* 存一章以后的新目录 */
function nextToc(toc, cid, t, text) {
  const row = { id: cid, t: cut(t, LIMIT.chapter), n: countText(text) }, i = toc.findIndex((c) => c.id === cid);
  if (i < 0 && toc.length >= LIMIT.toc) throw new Error(`一本书最多 ${LIMIT.toc} 章`);
  return i < 0 ? [...toc, row] : toc.map((c, k) => (k === i ? row : c));
}
function checkChapter(t, text) {
  if (!cut(t, LIMIT.chapter)) throw new Error("先给这一章起个名字");
  if (!text.trim()) throw new Error("这一章还没写字");
  if (text.length > LIMIT.text) throw new Error(`一章最多 ${LIMIT.text} 字，分成两章吧`);
}

export function firebaseBooks(F, db, me) {
  const ref = (id) => F.doc(db, "books", id), chap = (id, cid) => F.doc(db, "books", id, "chapters", cid);
  const now = () => F.serverTimestamp();
  const need = () => { const u = me(); if (!u) throw new Error("先登录"); return u; };
  const byNew = (a, b) => b.up - a.up;
  /* 作者名用数据库里登记的那个：规则会核对，冒充不了别人 */
  const myName = async (u) => { const s = await F.getDoc(F.doc(db, "users", u.uid)); return (s.exists() && s.data().name) || u.name; };
  return {
    async listBooks(n = 60) {
      const s = await F.getDocs(F.query(F.collection(db, "books"), F.where("pub", ">", F.Timestamp.fromMillis(0)), F.orderBy("pub", "desc"), F.limit(n)));
      return s.docs.map((d) => clean(d.id, d.data()));
    },
    async myBooks() {
      const s = await F.getDocs(F.query(F.collection(db, "books"), F.where("uid", "==", need().uid)));
      return s.docs.map((d) => clean(d.id, d.data())).sort(byNew);
    },
    async getBook(id) {
      const s = await F.getDoc(ref(id)); return s.exists() ? clean(id, s.data()) : null;
    },
    async getChapter(id, cid) {
      const s = await F.getDoc(chap(id, cid)); return s.exists() ? String(s.data().text || "") : null;
    },
    async listTips(id, n = 20) {
      const s = await F.getDocs(F.query(F.collection(db, "books", id, "tips"), F.orderBy("at", "desc"), F.limit(n)));
      return s.docs.map((d) => cleanTip(d.id, d.data())).filter((t) => t.amount);
    },
    async saveBook(id, data) {
      const u = need(), d = { ...info(data), name: await myName(u), up: now() };
      if (id) { await F.updateDoc(ref(id), d); return id; }
      const r = F.doc(F.collection(db, "books"));
      await F.setDoc(r, { ...d, uid: u.uid, toc: [], pub: null, at: now() });
      return r.id;
    },
    async publishBook(id, on) {
      await F.updateDoc(ref(id), { pub: on ? now() : null, name: await myName(need()), up: now() });
    },
    /* 正文和目录一起存；用事务，两台设备同时写也不会把对方的新章从目录里挤掉 */
    async saveChapter(id, cid, t, text) {
      checkChapter(t, text);
      const name = await myName(need()), fresh = !cid; cid = cid || F.doc(F.collection(db, "books")).id;
      await F.runTransaction(db, async (tx) => {
        const s = await tx.get(ref(id)); if (!s.exists()) throw new Error("这本书已经不在了");
        const d = s.data();
        tx.update(ref(id), { toc: nextToc(d.toc || [], cid, t, text), name, up: now(), ...(fresh && d.pub ? { pub: now() } : {}) });
        tx.set(chap(id, cid), { text, up: now() });
      });
      return cid;
    },
    async moveChapter(id, cid, by) {
      const name = await myName(need());
      await F.runTransaction(db, async (tx) => {
        const toc = [...((await tx.get(ref(id))).data().toc || [])];
        tx.update(ref(id), { toc: move(toc, cid, by), name, up: now() });
      });
    },
    async deleteChapter(id, cid) {
      const name = await myName(need());
      await F.runTransaction(db, async (tx) => {
        const d = (await tx.get(ref(id))).data(), toc = (d.toc || []).filter((c) => c.id !== cid);
        tx.update(ref(id), { toc, name, up: now(), ...(toc.length ? {} : { pub: null }) }); /* 删光了就收回草稿 */
        tx.delete(chap(id, cid));
      });
    },
    /* 作者删自己的，站长能删任何公开的 */
    async deleteBook(id) {
      const s = await F.getDoc(ref(id)); if (!s.exists()) return;
      const b = F.writeBatch(db);
      for (const c of clean(id, s.data()).toc) b.delete(chap(id, c.id));
      const tips = await F.getDocs(F.collection(db, "books", id, "tips"));
      tips.docs.forEach((d) => b.delete(d.ref));
      b.delete(ref(id)); await b.commit();
    }
  };
}
function move(toc, cid, by) {
  const i = toc.findIndex((c) => c.id === cid), j = i + by;
  if (i >= 0 && j >= 0 && j < toc.length) [toc[i], toc[j]] = [toc[j], toc[i]];
  return toc;
}

/* 演示版：存在本机 */
export function demoBooks(store, me) {
  const all = () => store.get("books", {}), put = (b) => store.set("books", b);
  const newId = () => Math.random().toString(36).slice(2, 12);
  const edit = (id, fn) => { const u = me(); if (!u) throw new Error("先登录"); const b = all(); if (!b[id]) throw new Error("这本书已经不在了"); if (b[id].uid !== u.uid) throw new Error("只能改自己的书"); fn(b[id]); b[id].name = u.name; b[id].up = Date.now(); put(b); };
  const rows = (f) => Object.entries(all()).filter(([, d]) => f(d)).map(([id, d]) => clean(id, d));
  return {
    async listBooks(n = 60) { return rows((d) => d.pub).sort((a, b) => b.pub - a.pub).slice(0, n); },
    async myBooks() { return rows((d) => me() && d.uid === me().uid).sort((a, b) => b.up - a.up); },
    async getBook(id) { const d = all()[id]; return d && (d.pub || (me() && me().uid === d.uid)) ? clean(id, d) : null; },
    async getChapter(id, cid) { const d = all()[id]; return d && d.text && cid in d.text ? d.text[cid] : null; },
    async listTips(id, n = 20) {
      const d = all()[id]; if (!d || !(d.pub || (me() && me().uid === d.uid))) return [];
      return (Array.isArray(d.tips) ? d.tips : []).map((t, i) => cleanTip(t.id || String(i), t)).filter((t) => t.amount).sort((a, b) => b.at - a.at).slice(0, n);
    },
    async saveBook(id, data) {
      const d = info(data);
      if (id) { edit(id, (b) => Object.assign(b, d)); return id; }
      if (!me()) throw new Error("先登录");
      const b = all(), k = newId(); b[k] = { ...d, uid: me().uid, name: me().name, toc: [], text: {}, tips: [], pub: null, up: Date.now() }; put(b); return k;
    },
    async publishBook(id, on) { edit(id, (b) => { b.pub = on ? Date.now() : null; }); },
    async saveChapter(id, cid, t, text) {
      checkChapter(t, text); const fresh = !cid; cid = cid || newId();
      edit(id, (b) => { b.toc = nextToc(b.toc, cid, t, text); b.text[cid] = text; if (fresh && b.pub) b.pub = Date.now(); }); return cid;
    },
    async moveChapter(id, cid, by) { edit(id, (b) => move(b.toc, cid, by)); },
    async deleteChapter(id, cid) { edit(id, (b) => { b.toc = b.toc.filter((c) => c.id !== cid); delete b.text[cid]; if (!b.toc.length) b.pub = null; }); },
    async deleteBook(id) { const b = all(), u = me(); if (b[id] && u && (u.isAdmin || b[id].uid === u.uid)) { delete b[id]; put(b); } }
  };
}
