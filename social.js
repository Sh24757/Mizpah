// 书架与社交玩法：精装封面、信纸火漆、打赏档位、酒馆请客烟花。扣费走 gem-aid.js。
import { tune, byId } from "./tune.js?v=1798579963";
import { CURRENCY, gemSay } from "./characters.js?v=1798579963";
import { h, toast } from "./util.js?v=1798579963";
import { sfx } from "./sfx.js?v=1798579963";
import { spendGems, readWallet } from "./gem-aid.js?v=1798579963";

/* 定价：不死长夜普通十夜大约 7000 源晶，英雄 5000～6000，第 2 批永久外观 2000～10000。本批永久款 2000～8000，消耗款按一次社交花费。 */
export const TIP_AMOUNTS = [100, 500, 1000, 5000];
export const TIP_NOTE = 40;
export const CHEER_CD = 8000;

export const SOCIAL = {
  bind: [
    { id: "plain", name: "素装", price: 0, desc: "原来的布面封面" },
    { id: "gilt", name: "鎏金古卷", price: 3000, desc: "金线压边，像旧王宫里的藏书" },
    { id: "moon", name: "星月羊皮", price: 4000, desc: "羊皮底上浮着细星和月牙" },
    { id: "velvet", name: "绯红丝绒", price: 5000, desc: "厚丝绒封面，压着暖金书名" },
    { id: "mithril", name: "秘银手抄", price: 6500, desc: "冷银包角，手抄本的细纹" },
    { id: "glass", name: "彩窗典藏", price: 8000, desc: "彩窗分色的精装典藏" }
  ],
  paper: [
    { id: "plain", name: "素笺", price: 0, desc: "原来的信纸" },
    { id: "parchment", name: "羊皮古纸", price: 2000, desc: "微黄羊皮，边角有旧痕" },
    { id: "stardust", name: "星尘夜笺", price: 3000, desc: "深夜底上洒着细星" },
    { id: "vine", name: "花藤金边", price: 4500, desc: "金边绕着细藤" },
    { id: "cedar", name: "雪松手札", price: 5500, desc: "冷杉木色的手札纸" }
  ],
  wax: [
    { id: "plain", name: "素印", price: 0, desc: "不另盖火漆" },
    { id: "laurel", name: "月桂金印", price: 2500, desc: "暖金火漆，压着月桂" },
    { id: "star", name: "星辰银印", price: 3000, desc: "冷银火漆，中间一颗星" },
    { id: "rose", name: "绯红玫瑰", price: 4000, desc: "深红火漆，一朵玫瑰" },
    { id: "owl", name: "猫头鹰徽", price: 5000, desc: "夜色火漆，猫头鹰侧脸" }
  ]
};

export const CHEERS = [
  { id: "toast", name: "请喝一杯", price: 500, desc: "给酒馆里的人各倒一杯", say: (n) => `${n} 请大家喝一杯` },
  { id: "firework", name: "星夜烟花", price: 1000, desc: "夜空里炸开一簇星火", say: (n) => `${n} 放了一场星夜烟花` },
  { id: "aurora", name: "极光祝酒", price: 2000, desc: "极光扫过，再举杯一次", say: (n) => `${n} 以极光祝酒` }
];

for (const k in SOCIAL) tune("gem.social." + k, byId(SOCIAL[k].filter((x) => x.price > 0)), { only: /\.price$/ }); /* 价格站长能在网页上改 */
tune("gem.cheer", byId(CHEERS), { only: /\.price$/ });
export const SOCIAL_KIND = { bind: "精装封面", paper: "信纸", wax: "火漆印" };
const DEFAULT_SEL = { paper: "plain", wax: "plain" };
let api = null, signedIn = false, isAdmin = false, owned = new Set(), sel = { ...DEFAULT_SEL }, cacheUid = "";

const idsOf = (kind) => new Set((SOCIAL[kind] || []).map((x) => x.id));
export const socialOf = (kind, id) => (SOCIAL[kind] || []).find((x) => x.id === id) || (SOCIAL[kind] || [])[0];
export const socialKey = (kind, id) => kind + ":" + id;
export const cheerOf = (id) => CHEERS.find((x) => x.id === id) || null;
export const clipBind = (id) => (typeof id === "string" && idsOf("bind").has(id) ? id : "plain");
export const clipPaper = (id) => (typeof id === "string" && idsOf("paper").has(id) ? id : "plain");
export const clipWax = (id) => (typeof id === "string" && idsOf("wax").has(id) ? id : "plain");
export const clipTipNote = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, TIP_NOTE);

function cleanSel(s) {
  const o = { ...DEFAULT_SEL };
  if (!s || typeof s !== "object") return o;
  for (const k of Object.keys(DEFAULT_SEL)) if (typeof s[k] === "string" && idsOf(k).has(s[k])) o[k] = s[k];
  return o;
}
function cleanOwned(list) {
  const out = [];
  if (!Array.isArray(list)) return out;
  for (const x of list) {
    if (typeof x !== "string" || x.length > 40) continue;
    const [k, id] = x.split(":");
    if (SOCIAL[k] && idsOf(k).has(id) && socialOf(k, id).price > 0) out.push(x);
  }
  return [...new Set(out)];
}

export function socialOwned(kind, id) {
  const item = socialOf(kind, id);
  if (!item) return false;
  if (!item.price) return true;
  if (isAdmin) return true;
  return signedIn && owned.has(socialKey(kind, id));
}

export function mailSel() {
  return {
    paper: socialOwned("paper", sel.paper) ? sel.paper : "plain",
    wax: socialOwned("wax", sel.wax) ? sel.wax : "plain"
  };
}

function rememberLocal() {
  if (!cacheUid) return;
  try { localStorage.setItem("msj_social_" + cacheUid, JSON.stringify({ owned: [...owned], sel })); } catch (_) {}
}
function readLocal(uid) {
  try { return JSON.parse(localStorage.getItem("msj_social_" + uid) || "null"); } catch (_) { return null; }
}

export function loadSocialSave(p) {
  owned = new Set(cleanOwned(p && p.social));
  sel = cleanSel(p && p.mailSel);
  rememberLocal();
}

export function updateSocialAccess(user, a) {
  if (a) api = a;
  signedIn = !!user;
  isAdmin = user?.isAdmin === true;
  cacheUid = user ? user.uid : "";
  if (!user) { owned = new Set(); sel = { ...DEFAULT_SEL }; return; }
  const loc = readLocal(user.uid);
  if (loc) { owned = new Set(cleanOwned(loc.owned)); sel = cleanSel(loc.sel); }
  if (api) api.getPlayer().then((p) => { if (api.user && api.user.uid === user.uid) loadSocialSave(p); }).catch(() => {});
}

export async function refreshSocial(a = api) {
  if (!a || !a.user) return null;
  try {
    const p = await a.getPlayer();
    if (a.user) loadSocialSave(p);
    return p;
  } catch (_) { return null; }
}

async function saveSel(next) {
  sel = cleanSel(next);
  rememberLocal();
  if (!api || !api.user) return;
  const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] };
  await api.savePlayer({ ...p, mailSel: { ...cleanSel(p.mailSel), ...sel } });
}

export async function equipMail(kind, id) {
  if (kind !== "paper" && kind !== "wax") return "没有这款";
  if (!idsOf(kind).has(id)) return "没有这款";
  if (!socialOwned(kind, id)) return "还没解锁这款";
  await saveSel({ ...sel, [kind]: id });
  sfx.tap();
  return null;
}

const buying = new Set();
export async function buySocial(kind, id) {
  const item = socialOf(kind, id);
  if (!item || !item.price) return "这款不用买";
  if (!api || !api.user) return "登录后才能用源晶购买";
  if (socialOwned(kind, id)) return null;
  const key = api.user.uid + ":" + kind + ":" + id;
  if (buying.has(key)) return "正在购买，请稍等";
  buying.add(key);
  try {
    const w = await readWallet(api);
    if (!w.ok) return w.why;
    if (socialOwned(kind, id) || (Array.isArray(w.player.social) && w.player.social.includes(socialKey(kind, id)))) {
      loadSocialSave(w.player); return null;
    }
    const r = await spendGems(api, item.price, (p) => {
      if (Array.isArray(p.social) && p.social.includes(socialKey(kind, id))) return null;
      const social = cleanOwned([...(p.social || []), socialKey(kind, id)]);
      const mailSel = cleanSel(p.mailSel);
      if (kind === "paper" || kind === "wax") mailSel[kind] = id;
      return { social, mailSel };
    });
    if (!r.ok) return r.why;
    await refreshSocial(api);
    return null;
  } catch (e) {
    return ((api.errText && api.errText(e)) || "现在存不上") + "。如果源晶已扣，刷新后会补上这款";
  } finally { buying.delete(key); }
}

export function letterSkin(d = {}) {
  const paper = clipPaper(d.paper), wax = clipWax(d.wax);
  return { paper, wax };
}

export function letterCard(d, ...body) {
  const { paper, wax } = letterSkin(d);
  const card = h("section", { class: "card lore-letter mail-sheet", "data-paper": paper }, ...body);
  if (wax !== "plain") card.append(h("i", { class: "mail-wax", "data-wax": wax, title: socialOf("wax", wax).name, "aria-label": socialOf("wax", wax).name }));
  return card;
}

export function mailPicker(api0) {
  api = api0 || api;
  const box = h("div", { class: "mail-pick" });
  const paperRow = h("div", { class: "mail-pick-row" });
  const waxRow = h("div", { class: "mail-pick-row" });
  const preview = h("div", { class: "mail-preview" });
  let sure = "", have = 0, guest = !api || !api.user, busy = false;

  const paintPreview = () => {
    const m = mailSel();
    preview.replaceChildren(letterCard({ paper: m.paper, wax: m.wax },
      h("h3", { text: "信纸预览" }),
      h("p", { class: "muted", text: socialOf("paper", m.paper).name + " · " + socialOf("wax", m.wax).name })));
  };

  const chip = (kind, item) => {
    const own = socialOwned(kind, item.id), on = mailSel()[kind] === item.id;
    const lack = !guest && !own && have < item.price;
    return h("button", {
      class: "mail-chip" + (on ? " on" : "") + (!own ? " lock" : "") + (lack ? " lack" : ""),
      type: "button",
      onclick: async () => {
        if (busy) return;
        if (own) {
          const err = await equipMail(kind, item.id);
          if (err) return toast(err);
          paint(); return;
        }
        if (guest) return toast("登录后才能用源晶购买");
        if (have < item.price) return toast(`源晶不够，还差 ${item.price - have}`);
        const mark = kind + ":" + item.id;
        if (sure !== mark) { sure = mark; return toast(`再点一次，花 ${gemSay(item.price)} 解锁「${item.name}」`); }
        sure = ""; busy = true;
        const err = await buySocial(kind, item.id);
        busy = false;
        await pull();
        toast(err || ("已解锁「" + item.name + "」"));
        paint();
      }
    }, item.name + (own ? "" : " · " + item.price));
  };

  function paint() {
    paperRow.replaceChildren(...SOCIAL.paper.map((item) => chip("paper", item)));
    waxRow.replaceChildren(...SOCIAL.wax.map((item) => chip("wax", item)));
    paintPreview();
  }

  async function pull() {
    const w = await readWallet(api);
    guest = !api || !api.user;
    have = w.have || 0;
    if (api && api.user) await refreshSocial(api);
  }

  box.append(
    h("div", { class: "aid-title", text: "信纸" }), paperRow,
    h("div", { class: "aid-title", text: "火漆印" }), waxRow,
    preview,
    h("p", { class: "muted mail-pick-hint", text: "没买过的要点两次确认。站长可直接选用全部信纸和火漆。" }));
  paint();
  pull().then(paint).catch(() => {});
  return { el: box, paint, sel: () => mailSel() };
}

export function bindPicker(api0, current, onPick) {
  api = api0 || api;
  let bind = clipBind(current), sure = "", have = 0, guest = !api || !api.user, busy = false;
  const box = h("div", { class: "bind-pick" });
  const row = h("div", { class: "bind-pick-row" });
  const hint = h("p", { class: "muted bind-pick-hint" });

  function paint() {
    row.replaceChildren(...SOCIAL.bind.map((item) => {
      const own = socialOwned("bind", item.id), on = bind === item.id;
      const lack = !guest && !own && have < item.price;
      return h("button", {
        type: "button",
        class: "bind-chip bk-jacket bk-c0" + (item.id !== "plain" ? " bk-bind-" + item.id : "") + (on ? " on" : "") + (!own ? " lock" : "") + (lack ? " lack" : ""),
        onclick: () => choose(item)
      }, h("b", { text: item.name }), h("small", { text: own ? (on ? "选用中" : "点击选用") : gemSay(item.price) }));
    }));
    hint.textContent = guest ? "登录后才能购买精装封面。可以先看样子。"
      : "点一下选用。没买过的要点两次确认。站长可直接选用全部精装封面。";
  }

  async function choose(item) {
    if (busy) return;
    if (socialOwned("bind", item.id)) {
      bind = item.id; sfx.tap(); paint(); onPick && onPick(bind); return;
    }
    if (guest) return toast("登录后才能用源晶购买");
    if (have < item.price) return toast(`源晶不够，还差 ${item.price - have}`);
    if (sure !== item.id) { sure = item.id; return toast(`再点一次，花 ${gemSay(item.price)} 解锁「${item.name}」`); }
    sure = ""; busy = true;
    const err = await buySocial("bind", item.id);
    busy = false;
    await pull();
    if (err) { toast(err); paint(); return; }
    bind = item.id; toast("已解锁「" + item.name + "」"); paint(); onPick && onPick(bind);
  }

  async function pull() {
    const w = await readWallet(api);
    guest = !api || !api.user;
    have = w.have || 0;
    if (api && api.user) await refreshSocial(api);
  }

  box.append(h("div", { class: "field" }, "精装封面", row, hint));
  paint();
  pull().then(paint).catch(() => {});
  return { el: box, id: () => bind, paint };
}

export function socialPage(api0, $view) {
  api = api0 || api;
  const page = h("div", { class: "looks-page social-page" });
  $view.append(page);
  let tab = "bind", have = 0, guest = !api || !api.user, note = "读取中…", busy = false, sure = "";
  const wallet = h("div", { class: "looks-wallet muted" });
  const tabs = h("div", { class: "seg looks-tabs" });
  const grid = h("div", { class: "looks-grid" });
  const hint = h("p", { class: "muted looks-hint" });
  const kinds = ["bind", "paper", "wax"];

  function paint() {
    wallet.textContent = guest ? (api && api.user ? note : "登录后才能购买书架与书信装扮。可以先预览。")
      : `可用 ${CURRENCY.icon} ${have} ${CURRENCY.name}` + (api && api.mode === "demo" ? " · 演示模式，记在这台设备上" : "");
    tabs.replaceChildren(...kinds.map((k) => h("button", { class: k === tab ? "on" : "", type: "button", onclick: () => { tab = k; sure = ""; paint(); } }, SOCIAL_KIND[k])));
    grid.replaceChildren(...SOCIAL[tab].map((item) => {
      const own = socialOwned(tab, item.id), on = (tab === "paper" || tab === "wax") && mailSel()[tab] === item.id;
      const lack = !guest && !own && have < item.price;
      return h("button", {
        class: "look-item" + (on ? " on" : "") + (own ? " own" : "") + (lack ? " lack" : ""),
        type: "button",
        onclick: () => onPick(item)
      },
        h("b", { text: item.name }),
        h("span", { text: item.price ? (own ? "已拥有" : gemSay(item.price)) : "免费" }),
        h("small", { text: item.desc }),
        h("em", { text: on ? "寄信时使用" : own ? (tab === "bind" ? "写书时选用" : "点击选用") : lack ? `还差 ${item.price - have}` : "点击预览" }));
    }));
    hint.textContent = guest ? "预览不会扣源晶。登录后购买，刷新也还在。"
      : "没买过的要点两次确认，防止误触。站长可直接使用全部永久装扮。打赏和酒馆请客仍按次扣源晶。";
  }

  async function onPick(item) {
    if (busy) return;
    const own = socialOwned(tab, item.id);
    if (own) {
      if (tab === "bind") { toast("已解锁，写书或改封面时选用"); return; }
      busy = true;
      const err = await equipMail(tab, item.id);
      busy = false;
      if (err) toast(err); else { toast("寄信时会用「" + item.name + "」"); paint(); }
      return;
    }
    if (guest) { toast("登录后才能用源晶购买"); return; }
    if (have < item.price) { toast(`源晶不够，还差 ${item.price - have}`); return; }
    const mark = tab + ":" + item.id;
    if (sure !== mark) { sure = mark; toast(`再点一次，花 ${gemSay(item.price)} 解锁「${item.name}」`); return; }
    sure = ""; busy = true; paint();
    const err = await buySocial(tab, item.id);
    busy = false;
    await pull();
    toast(err || (`已解锁「${item.name}」`));
    paint();
  }

  async function pull() {
    const w = await readWallet(api);
    guest = !api || !api.user;
    have = w.have || 0;
    note = w.ok ? "" : (w.why || "");
    if (api && api.user) await refreshSocial(api);
  }

  page.append(
    h("div", { class: "page-head" }, h("h2", { text: "书架与书信" }), h("span", { class: "muted", text: "精装封面、信纸和火漆，永久解锁" })),
    wallet, tabs, grid, hint,
    h("div", { class: "looks-links" },
      h("a", { class: "btn", href: "#books" }, "去书架"),
      h("a", { class: "btn", href: "#friends" }, "去写信"),
      h("a", { class: "btn", href: "#chat" }, "去酒馆"),
      h("a", { class: "btn", href: "#looks" }, "名片与装扮")));
  paint();
  pull().then(paint).catch(() => { note = "源晶暂时读不到"; paint(); });
}

export function tipBox({ api: a, book, onDone }) {
  api = a || api;
  const box = h("div", { class: "bk-tip" });
  const note = h("input", { maxlength: TIP_NOTE, placeholder: "附一句短留言（可以不写）", "aria-label": "打赏留言" });
  const row = h("div", { class: "bk-tip-row" });
  const hint = h("p", { class: "muted bk-tip-hint" });
  let have = 0, guest = !api || !api.user, busy = false, sure = 0, own = false;

  function paint() {
    const me = api && api.user;
    own = !!(me && book && me.uid === book.uid);
    row.replaceChildren(...TIP_AMOUNTS.map((n) => {
      const lack = !guest && !own && have < n;
      return h("button", {
        class: "btn small" + (lack ? " lack" : ""),
        type: "button",
        disabled: busy || guest || own || lack,
        onclick: () => tip(n)
      }, gemSay(n) + (lack ? " · 不够" : ""));
    }));
    hint.textContent = !book || !book.pub ? "公开以后才能接受打赏。"
      : own ? "不能给自己的书打赏。"
      : guest ? "登录后才能用源晶打赏作者。"
      : `可用 ${CURRENCY.icon} ${have} ${CURRENCY.name}。点两次确认，防止误触。`;
  }

  async function tip(n) {
    if (busy) return;
    if (!api || !api.user) return toast("登录后才能用源晶打赏");
    if (book.uid === api.user.uid) return toast("不能给自己打赏");
    if (have < n) return toast(`源晶不够，还差 ${n - have}`);
    if (sure !== n) { sure = n; return toast(`再点一次，打赏 ${gemSay(n)}`); }
    sure = 0; busy = true; paint();
    try {
      const r = await api.tipBook(book.id, n, clipTipNote(note.value));
      have = r.left;
      note.value = "";
      toast(`已打赏 ${gemSay(n)}，剩余 ${CURRENCY.icon} ${have}`);
      onDone && onDone(r);
    } catch (e) {
      toast((api.errText && api.errText(e)) || e.message || "打赏没有送出");
      await pull();
    }
    busy = false; paint();
  }

  async function pull() {
    const w = await readWallet(api);
    guest = !api || !api.user;
    have = w.have || 0;
  }

  box.append(h("div", { class: "aid-title", text: "打赏作者" }), row, note, hint);
  paint();
  pull().then(paint).catch(() => {});
  return { el: box, refresh: () => pull().then(paint) };
}

export function tipList(rows) {
  if (!rows || !rows.length) return h("p", { class: "muted", text: "还没有人打赏。" });
  return h("ul", { class: "bk-tips" }, rows.map((t) => h("li", {},
    h("b", { text: t.name || "旅人" }),
    h("span", { text: " 打赏 " + gemSay(t.amount) }),
    t.note ? h("small", { class: "muted", text: "「" + t.note + "」" }) : null)));
}

/* 酒馆庆祝：盖在页面上但不接手势，播完自己拿掉 */
let fxCanvas = null, fxRaf = 0, fxUntil = 0, fxParts = [], fxKind = "";
function ensureFx() {
  if (fxCanvas && fxCanvas.isConnected) return fxCanvas;
  fxCanvas = h("canvas", { class: "cheer-fx", "aria-hidden": "true" });
  document.body.append(fxCanvas);
  return fxCanvas;
}
function fitFx(c) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.floor(innerWidth * dpr); c.height = Math.floor(innerHeight * dpr);
  c.style.width = innerWidth + "px"; c.style.height = innerHeight + "px";
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return g;
}
function spawn(kind) {
  const w = innerWidth, h = innerHeight, n = kind === "aurora" ? 46 : kind === "firework" ? 70 : 28;
  const parts = [];
  for (let i = 0; i < n; i++) {
    if (kind === "toast") parts.push({ x: w * (0.2 + Math.random() * 0.6), y: h * 0.72, vx: (Math.random() - 0.5) * 1.4, vy: -1.2 - Math.random() * 1.6, r: 3 + Math.random() * 4, life: 1, hue: 42 + Math.random() * 18, kind: "drop" });
    else if (kind === "firework") {
      const cx = w * (0.25 + Math.random() * 0.5), cy = h * (0.18 + Math.random() * 0.28), a = Math.random() * Math.PI * 2, sp = 1.4 + Math.random() * 3.2;
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 1.6 + Math.random() * 2, life: 1, hue: Math.random() * 50 + 20, kind: "spark" });
    } else parts.push({ x: Math.random() * w, y: h * (0.08 + Math.random() * 0.28), vx: 0.4 + Math.random(), vy: 0.15, r: 8 + Math.random() * 16, life: 1, hue: 150 + Math.random() * 80, kind: "band" });
  }
  return parts;
}
function tickFx() {
  const c = fxCanvas; if (!c) return;
  const g = fitFx(c), now = performance.now();
  g.clearRect(0, 0, innerWidth, innerHeight);
  fxParts = fxParts.filter((p) => p.life > 0.02);
  for (const p of fxParts) {
    p.x += p.vx; p.y += p.vy; p.life -= p.kind === "band" ? 0.012 : 0.018;
    if (p.kind === "spark") p.vy += 0.03;
    g.globalAlpha = Math.max(0, p.life) * (p.kind === "band" ? 0.28 : 0.85);
    if (p.kind === "band") {
      const grd = g.createLinearGradient(p.x, p.y, p.x + 80, p.y + 18);
      grd.addColorStop(0, `hsla(${p.hue},80%,70%,0)`); grd.addColorStop(0.5, `hsla(${p.hue},80%,70%,.9)`); grd.addColorStop(1, `hsla(${p.hue + 40},80%,70%,0)`);
      g.fillStyle = grd; g.fillRect(p.x, p.y, 90, 10);
    } else {
      g.fillStyle = `hsl(${p.hue},80%,68%)`;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalAlpha = 1;
  if (fxParts.length && now < fxUntil) fxRaf = requestAnimationFrame(tickFx);
  else { cancelAnimationFrame(fxRaf); fxRaf = 0; fxParts = []; if (c) c.remove(); fxCanvas = null; }
}

export function playCheer(kind) {
  if (!cheerOf(kind)) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  fxKind = kind;
  fxParts = spawn(kind);
  fxUntil = performance.now() + (kind === "aurora" ? 2600 : 2200);
  ensureFx();
  if (!fxRaf) fxRaf = requestAnimationFrame(tickFx);
}

const cheerAt = new Map();
export function cheerWait(uid) {
  let t = cheerAt.get(uid) || 0;
  try { t = Math.max(t, Number(sessionStorage.getItem("msj_cheer_" + uid) || 0)); } catch (_) {}
  const left = CHEER_CD - (Date.now() - t);
  return left > 0 ? left : 0;
}
export function markCheer(uid) {
  const n = Date.now();
  cheerAt.set(uid, n);
  try { sessionStorage.setItem("msj_cheer_" + uid, String(n)); } catch (_) {}
}

export function cheerBar({ api: a, room, onSent }) {
  api = a || api;
  const box = h("div", { class: "cheer-bar" });
  let have = 0, guest = !api || !api.user, busy = false, sure = "";

  function paint() {
    const wait = api && api.user ? cheerWait(api.user.uid) : 0;
    box.replaceChildren(
      h("div", { class: "cheer-row" }, ...CHEERS.map((item) => {
        const lack = !guest && have < item.price;
        return h("button", {
          class: "btn small" + (lack ? " lack" : ""),
          type: "button",
          disabled: busy || guest || room !== "tavern" || lack || wait > 0,
          onclick: () => go(item)
        }, item.name + " · " + item.price);
      })),
      h("small", { class: "muted", text: room !== "tavern" ? "请客和烟花只在酒馆闲聊里用。"
        : guest ? "登录后才能请客或放烟花。"
        : wait > 0 ? `刚庆祝过，${Math.ceil(wait / 1000)} 秒后再来。`
        : `可用 ${CURRENCY.icon} ${have}。点两次确认，防止误触。` }));
  }

  async function go(item) {
    if (busy || !api || !api.user) return toast("登录后才能请客或放烟花");
    if (room !== "tavern") return toast("请客和烟花只在酒馆闲聊里用");
    const wait = cheerWait(api.user.uid);
    if (wait > 0) return toast(`刚庆祝过，${Math.ceil(wait / 1000)} 秒后再来`);
    if (have < item.price) return toast(`源晶不够，还差 ${item.price - have}`);
    if (sure !== item.id) { sure = item.id; return toast(`再点一次，花 ${gemSay(item.price)} ${item.name}`); }
    sure = ""; busy = true; paint();
    const r = await spendGems(api, item.price);
    if (!r.ok) { busy = false; toast(r.why); await pull(); paint(); return; }
    try {
      await api.send("tavern", item.say(api.user.name), { fx: item.id });
      markCheer(api.user.uid);
      have = r.left;
      onSent && onSent(r);
    } catch (e) {
      toast(((api.errText && api.errText(e)) || "播报没有发出") + "。源晶已扣，请稍后再试一次播报");
    }
    busy = false; paint();
  }

  async function pull() {
    const w = await readWallet(api);
    guest = !api || !api.user;
    have = w.have || 0;
  }

  paint();
  pull().then(paint).catch(() => {});
  const timer = setInterval(() => { if (!box.isConnected) return clearInterval(timer); paint(); }, 500);
  return { el: box, refresh: () => pull().then(paint), stop: () => clearInterval(timer) };
}
