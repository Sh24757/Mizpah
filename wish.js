// 星愿扭蛋、收藏图鉴、称号与名片陈列柜。扣费走 gem-aid.js；首页氛围在 mood.js。
import { tune } from "./tune.js?v=1798602374";
import { CURRENCY, gemSay } from "./characters.js?v=1798602374";
import { h, toast, modal } from "./util.js?v=1798602374";
import { sfx } from "./sfx.js?v=1798602374";
import { spendGems, readWallet } from "./gem-aid.js?v=1798602374";
import { MOODS, moodOf, moodOwned, equippedMood, buyMood, equipMood, refreshMood, paintMoodPreview } from "./mood.js?v=1798602374";

export const PULL = tune("gem.wish", { one: 1000, ten: 9000 }); /* 单抽、十连多少源晶，站长能在网页上改 */
export const REFUND = { common: 300, rare: 800, relic: 2000, title: 800 };
tune("gem.refund", REFUND);
export const RATE = [
  { id: "common", name: "普通收藏", pct: 62 },
  { id: "rare", name: "稀有收藏", pct: 20 },
  { id: "relic", name: "典藏收藏", pct: 8 },
  { id: "title", name: "稀有称号", pct: 10 }
];
export const PITY = 10;

export const RELICS = [
  { id: "shard", name: "彩窗碎片", rare: "common", desc: "彩窗工坊落下的一小片，对着灯会换颜色。" },
  { id: "feather", name: "夜莺羽毛", rare: "common", desc: "夜莺掠过城垛时留下的软羽，还带着夜风。" },
  { id: "watch", name: "古铜怀表", rare: "common", desc: "旧城更夫用过的怀表，针脚还在慢慢走。" },
  { id: "vial", name: "星砂瓶", rare: "common", desc: "一小瓶会发光的星砂，摇一摇像下着细雪。" },
  { id: "wick", name: "微灯芯", rare: "common", desc: "雨夜里那盏小灯的灯芯，芯上还留着暖意。" },
  { id: "leaf", name: "月桂书签", rare: "common", desc: "夹在旧诗集里的干月桂，边缘已经发金。" },
  { id: "astrolabe", name: "星象仪", rare: "rare", desc: "铜环叠着铜环，能对上今夜该亮的那几颗星。" },
  { id: "compass", name: "银线罗盘", rare: "rare", desc: "指针不指北，指向心里惦记的方向。" },
  { id: "sachet", name: "雪松香囊", rare: "rare", desc: "雪夜里拆开，满室都是干净的冷香。" },
  { id: "bell", name: "琉璃铃", rare: "rare", desc: "风一过就轻轻响，像有人在远处应了一声。" },
  { id: "shell", name: "潮汐贝", rare: "rare", desc: "绯月涨潮时捡到的贝，贴近耳边能听见潮。" },
  { id: "harp", name: "月神竖琴", rare: "relic", desc: "据说月神曾用它安抚长夜，弦上还留着薄光。" },
  { id: "prism", name: "极光棱镜", rare: "relic", desc: "把一整片极光折成一小束，握在手里也不烫。" },
  { id: "casket", name: "绯月匣", rare: "relic", desc: "匣盖上嵌着一弯绯月，打开时会有潮声。" }
];

export const TITLES = [
  { id: "starwatch", name: "星夜守望者", desc: "在城墙上守过夜的人，认得每一颗晚归的星。" },
  { id: "nightwalk", name: "长夜行者", desc: "走过不死长夜的路，脚步仍旧稳。" },
  { id: "glassmith", name: "琉璃匠师", desc: "能把碎光重新嵌回窗里的人。" },
  { id: "auroradream", name: "极光追梦人", desc: "追着天边那一抹彩，走到雪停为止。" },
  { id: "crimsonbard", name: "绯月歌者", desc: "在潮声里唱歌的人，月亮红了也不停。" }
];

export const RARE_NAME = { common: "普通", rare: "稀有", relic: "典藏", title: "称号" };

const relicIds = new Set(RELICS.map((x) => x.id));
const titleIds = new Set(TITLES.map((x) => x.id));
let api = null, signedIn = false, cacheUid = "";
let bag = new Set(), pity = 0, pulls = 0, titleSel = "", cab = [];

export const relicOf = (id) => RELICS.find((x) => x.id === id) || null;
export const titleOf = (id) => TITLES.find((x) => x.id === id) || null;
export const wishKey = (kind, id) => kind + ":" + id;

const ICO = {
  shard: '<svg viewBox="0 0 48 48"><path d="M10 30 22 8l16 10-8 22z" fill="#7ec8ff"/><path d="M22 8 38 18 28 22z" fill="#f3d27a"/><path d="M10 30 28 22 30 40z" fill="#c46bff"/></svg>',
  feather: '<svg viewBox="0 0 48 48"><path d="M34 8c-10 4-20 16-22 30 8-2 20-10 26-22 2-4 0-8-4-8z" fill="#d9d3ee"/><path d="M16 34c6-8 12-16 18-24" stroke="#8b7bb8" stroke-width="2" fill="none"/></svg>',
  watch: '<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="13" fill="none" stroke="#c9a24c" stroke-width="3"/><path d="M24 26V18M24 26l6 4" stroke="#f3d27a" stroke-width="2"/><path d="M20 10h8v5h-8z" fill="#c9a24c"/></svg>',
  vial: '<svg viewBox="0 0 48 48"><path d="M20 8h8v8l6 20a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8l6-20z" fill="#9fe7ff" opacity=".85"/><circle cx="22" cy="30" r="1.6" fill="#fff"/><circle cx="27" cy="34" r="1.2" fill="#fff"/></svg>',
  wick: '<svg viewBox="0 0 48 48"><path d="M18 28h12v12H18z" fill="#c9a24c"/><path d="M24 10c4 6 6 9 6 13a6 6 0 1 1-12 0c0-4 2-7 6-13z" fill="#f3d27a"/></svg>',
  leaf: '<svg viewBox="0 0 48 48"><path d="M12 34c8-18 22-24 26-24-2 12-10 24-26 24z" fill="#c9a24c"/><path d="M16 32c6-8 12-14 20-20" stroke="#f6e2a4" stroke-width="2" fill="none"/></svg>',
  astrolabe: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#c9a24c" stroke-width="2.5"/><circle cx="24" cy="24" r="7" fill="none" stroke="#f3d27a" stroke-width="2"/><path d="M24 8v32M8 24h32" stroke="#c9a24c" stroke-width="1.6"/></svg>',
  compass: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#c5d0e0" stroke-width="2.5"/><path d="M24 12 28 24 24 36 20 24z" fill="#9fe7ff"/><circle cx="24" cy="24" r="2" fill="#f3d27a"/></svg>',
  sachet: '<svg viewBox="0 0 48 48"><path d="M16 18h16l3 20H13z" fill="#b7c4b4"/><path d="M18 18c0-6 12-6 12 0" fill="none" stroke="#8aa08a" stroke-width="2"/><path d="M20 26h8" stroke="#5a6a58" stroke-width="2"/></svg>',
  bell: '<svg viewBox="0 0 48 48"><path d="M14 30c0-10 4-16 10-16s10 6 10 16H14z" fill="#d7b4ff"/><path d="M12 30h24v3H12z" fill="#f3d27a"/><circle cx="24" cy="36" r="2.4" fill="#f3d27a"/></svg>',
  shell: '<svg viewBox="0 0 48 48"><path d="M8 30c4-14 28-14 32 0-6 8-26 8-32 0z" fill="#ffb0b8"/><path d="M24 18v16M16 22l8 12 8-12" stroke="#fff0f2" stroke-width="1.6" fill="none"/></svg>',
  harp: '<svg viewBox="0 0 48 48"><path d="M16 38c0-16 4-26 16-28v28" fill="none" stroke="#f3d27a" stroke-width="2.5"/><path d="M20 16v20M24 14v22M28 13v23" stroke="#ffe9a8" stroke-width="1.4"/></svg>',
  prism: '<svg viewBox="0 0 48 48"><path d="M24 8 40 38H8z" fill="#7ee7ff" opacity=".8"/><path d="M24 8 32 38H16z" fill="#d7b4ff" opacity=".7"/><path d="M24 8v30" stroke="#fff" stroke-width="1.4"/></svg>',
  casket: '<svg viewBox="0 0 48 48"><rect x="10" y="18" width="28" height="18" rx="3" fill="#7a1830"/><path d="M10 22h28" stroke="#f3d27a" stroke-width="2"/><path d="M28 14a6 6 0 1 0 0 8 5 5 0 1 1 0-8z" fill="#ff9aab"/></svg>',
  starwatch: '<svg viewBox="0 0 48 48"><path d="M24 8 28 20h12l-10 7 4 12-10-7-10 7 4-12-10-7h12z" fill="#f3d27a"/></svg>',
  nightwalk: '<svg viewBox="0 0 48 48"><path d="M18 38c2-10 4-16 10-22 2 8 6 14 8 22" fill="none" stroke="#c5d0e0" stroke-width="3"/><circle cx="30" cy="12" r="4" fill="#f3d27a"/></svg>',
  glassmith: '<svg viewBox="0 0 48 48"><rect x="10" y="10" width="12" height="12" fill="#b80f2b"/><rect x="26" y="10" width="12" height="12" fill="#1c49c4"/><rect x="10" y="26" width="12" height="12" fill="#f6b526"/><rect x="26" y="26" width="12" height="12" fill="#12834a"/></svg>',
  auroradream: '<svg viewBox="0 0 48 48"><path d="M8 28c8-12 24-12 32 0" fill="none" stroke="#7ee7ff" stroke-width="3"/><path d="M10 34c8-8 20-8 28 0" fill="none" stroke="#d7b4ff" stroke-width="3"/></svg>',
  crimsonbard: '<svg viewBox="0 0 48 48"><path d="M30 10a10 10 0 1 0 0 16 8 8 0 1 1 0-16z" fill="#ff9aab"/><path d="M12 34c6-4 10-4 16 0" fill="none" stroke="#f3d27a" stroke-width="2"/></svg>'
};

export function wishIcon(id) {
  const s = h("span", { class: "wish-ico", "data-id": id, "aria-hidden": "true" });
  s.innerHTML = ICO[id] || ICO.shard;
  return s;
}

function cleanBag(list) {
  const out = [];
  if (!Array.isArray(list)) return out;
  for (const x of list) {
    if (typeof x !== "string" || x.length > 40) continue;
    const [k, id] = x.split(":");
    if (k === "item" && relicIds.has(id)) out.push(x);
    if (k === "title" && titleIds.has(id)) out.push(x);
  }
  return [...new Set(out)];
}
function cleanPity(n) { return Number.isSafeInteger(n) ? Math.max(0, Math.min(PITY - 1, n)) : 0; }
function cleanPulls(n) { return Number.isSafeInteger(n) ? Math.max(0, Math.min(1000000, n)) : 0; }
function cleanTitle(id, have) {
  if (typeof id !== "string" || !titleIds.has(id)) return "";
  return have.has(wishKey("title", id)) ? id : "";
}
function cleanCab(list, have) {
  const out = [];
  if (!Array.isArray(list)) return out;
  for (const id of list) {
    if (typeof id !== "string" || !relicIds.has(id) || out.includes(id)) continue;
    if (have.has(wishKey("item", id))) out.push(id);
    if (out.length >= 3) break;
  }
  return out;
}

export function publicWish(p = {}) {
  const bag = cleanBag(p.wish);
  const have = new Set(bag);
  const own = Array.isArray(p.wish);
  const tt = own ? cleanTitle(p.tt || p.titleSel, have) : (typeof (p.tt || p.titleSel) === "string" && titleIds.has(p.tt || p.titleSel) ? (p.tt || p.titleSel) : "");
  const cabList = own ? cleanCab(p.cab, have) : cleanCab(p.cab, new Set((Array.isArray(p.cab) ? p.cab : []).filter((id) => relicIds.has(id)).map((id) => wishKey("item", id))));
  const out = {};
  if (tt) out.tt = tt;
  if (cabList.length) out.cab = cabList;
  return out;
}

function rememberLocal() {
  if (!cacheUid) return;
  try { localStorage.setItem("msj_wish_" + cacheUid, JSON.stringify({ bag: [...bag], pity, pulls, titleSel, cab })); } catch (_) {}
}
function readLocal(uid) {
  try { return JSON.parse(localStorage.getItem("msj_wish_" + uid) || "null"); } catch (_) { return null; }
}

export function loadWishSave(p) {
  bag = new Set(cleanBag(p && p.wish));
  pity = cleanPity(p && p.wishPity);
  pulls = cleanPulls(p && p.wishN);
  titleSel = cleanTitle(p && (p.titleSel || p.tt), bag);
  cab = cleanCab(p && p.cab, bag);
  rememberLocal();
}

export function updateWishAccess(user, a) {
  if (a) api = a;
  signedIn = !!user;
  cacheUid = user ? user.uid : "";
  if (!user) { bag = new Set(); pity = 0; pulls = 0; titleSel = ""; cab = []; return; }
  const loc = readLocal(user.uid);
  if (loc) {
    bag = new Set(cleanBag(loc.bag));
    pity = cleanPity(loc.pity); pulls = cleanPulls(loc.pulls);
    titleSel = cleanTitle(loc.titleSel, bag); cab = cleanCab(loc.cab, bag);
  }
  if (api) api.getPlayer().then((p) => { if (api.user && api.user.uid === user.uid) loadWishSave(p); }).catch(() => {});
}

export async function refreshWish(a = api) {
  if (!a || !a.user) return null;
  try {
    const p = await a.getPlayer();
    if (a.user) loadWishSave(p);
    return p;
  } catch (_) { return null; }
}

export function ownsRelic(id) { return signedIn && bag.has(wishKey("item", id)); }
export function ownsTitle(id) { return signedIn && bag.has(wishKey("title", id)); }
export function myTitle() { return titleSel; }
export function myCab() { return cab.slice(); }
export function wishPity() { return pity; }
export function wishPulls() { return pulls; }
export function ownedCount() {
  let n = 0;
  for (const x of RELICS) if (ownsRelic(x.id)) n++;
  for (const x of TITLES) if (ownsTitle(x.id)) n++;
  return n;
}

function rand() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}
function pick(list) { return list[Math.floor(rand() * list.length)]; }

function rollRarity(forceHigh) {
  if (forceHigh) {
    const pool = RATE.filter((x) => x.id !== "common");
    const sum = pool.reduce((n, x) => n + x.pct, 0);
    let t = rand() * sum;
    for (const x of pool) { t -= x.pct; if (t <= 0) return x.id; }
    return "rare";
  }
  let t = rand() * 100;
  for (const x of RATE) { t -= x.pct; if (t <= 0) return x.id; }
  return "common";
}

function rollOne(have, pityNow) {
  const force = pityNow >= PITY - 1;
  const rare = rollRarity(force);
  const item = rare === "title" ? pick(TITLES) : pick(RELICS.filter((x) => x.rare === rare));
  const kind = rare === "title" ? "title" : "item";
  const key = wishKey(kind, item.id);
  const dup = have.has(key);
  if (!dup) have.add(key);
  const nextPity = rare === "common" ? pityNow + 1 : 0;
  return { kind, id: item.id, name: item.name, rare, desc: item.desc, dup, refund: dup ? REFUND[rare] : 0, pity: nextPity };
}

export function rollWishes(player, n) {
  const have = new Set(cleanBag(player && player.wish));
  let pityNow = cleanPity(player && player.wishPity);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const row = rollOne(have, pityNow);
    pityNow = row.pity;
    rows.push(row);
  }
  const refund = rows.reduce((s, x) => s + x.refund, 0);
  return { rows, refund, wish: [...have], wishPity: pityNow, wishN: cleanPulls(player && player.wishN) + n };
}

const pulling = new Set();
export async function pullWish(n) {
  n = n === 10 ? 10 : 1;
  const cost = n === 10 ? PULL.ten : PULL.one;
  if (!api || !api.user) return { ok: false, why: "登录后才能祈愿" };
  const key = api.user.uid;
  if (pulling.has(key)) return { ok: false, why: "正在祈愿，请稍等" };
  pulling.add(key);
  try {
    const w = await readWallet(api);
    if (!w.ok) return { ok: false, why: w.why };
    if (w.have < cost) return { ok: false, why: `源晶不够，还差 ${cost - w.have}`, short: cost - w.have };
    let packed = null;
    const r = await spendGems(api, cost, (p) => {
      packed = rollWishes(p, n);
      const next = { wish: packed.wish, wishPity: packed.wishPity, wishN: packed.wishN };
      const pub = publicWish({ ...p, ...next, titleSel: p.titleSel, cab: p.cab });
      return { ...next, titleSel: cleanTitle(p.titleSel, new Set(packed.wish)), cab: cleanCab(p.cab, new Set(packed.wish)), ...pub, backGems: packed.refund };
    });
    if (!r.ok) return r;
    await refreshWish(api);
    api.syncProfile && api.syncProfile().catch(() => {});
    return { ok: true, left: r.left, rows: packed.rows, refund: packed.refund, cost };
  } catch (e) {
    return { ok: false, why: ((api.errText && api.errText(e)) || "现在存不上") + "。如果源晶已扣，刷新后会补上这次祈愿" };
  } finally { pulling.delete(key); }
}

async function saveShow(nextTitle, nextCab) {
  titleSel = cleanTitle(nextTitle, bag);
  cab = cleanCab(nextCab, bag);
  rememberLocal();
  if (!api || !api.user) return;
  const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] };
  const pub = publicWish({ wish: [...bag], titleSel, cab });
  await api.savePlayer({ ...p, titleSel, cab, tt: pub.tt || "" });
  api.syncProfile && api.syncProfile().catch(() => {});
}

export async function equipTitle(id) {
  if (id && !ownsTitle(id)) return "还没获得这个称号";
  await saveShow(id || "", cab);
  sfx.tap();
  return null;
}
export async function setCabinet(list) {
  await saveShow(titleSel, list);
  sfx.tap();
  return null;
}

function skipOn() {
  try { return localStorage.getItem("msj_wish_skip") === "1"; } catch (_) { return false; }
}
function setSkip(v) {
  try { localStorage.setItem("msj_wish_skip", v ? "1" : "0"); } catch (_) {}
}

function showResults(rows, refund, left) {
  const grid = h("div", { class: "wish-result" }, rows.map((r) =>
    h("div", { class: "wish-card rare-" + r.rare + (r.dup ? " dup" : " neu") },
      wishIcon(r.id),
      h("b", { text: r.name }),
      h("small", { text: RARE_NAME[r.rare] }),
      h("em", { text: r.dup ? `重复返还 +${r.refund} 源晶` : "新获得" }),
      h("p", { text: r.desc }))));
  const close = modal(
    h("h3", { text: rows.length > 1 ? "十连星愿" : "星愿结果" }),
    grid,
    h("p", { class: "muted", text: (refund ? `重复共返还 ${refund} 源晶。` : "这次没有重复。") + ` 剩余 ${CURRENCY.icon} ${left}` }),
    h("button", { class: "btn solid", onclick: () => close() }, "收下"));
}

function playPullFx(rows, done) {
  if (skipOn() || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) { done(); return; }
  const back = h("div", { class: "wish-fx" });
  const skip = h("button", { class: "btn small", type: "button" }, "跳过动画");
  const star = h("div", { class: "wish-fx-star", text: "✦" });
  back.append(star, h("p", { text: rows.length > 1 ? "十颗星愿正在落下…" : "一颗星愿正在落下…" }), skip);
  document.body.append(back);
  let finished = false;
  const end = () => { if (finished) return; finished = true; back.remove(); done(); };
  skip.onclick = end;
  setTimeout(end, rows.length > 1 ? 1600 : 1100);
}

export function wishPage(api0, $view) {
  api = api0 || api;
  const page = h("div", { class: "looks-page wish-page" });
  $view.append(page);
  let tab = "mood", have = 0, guest = !api || !api.user, note = "读取中…", busy = false, sure = "", previewMood = equippedMood();

  const wallet = h("div", { class: "looks-wallet muted" });
  const tabs = h("div", { class: "seg looks-tabs" });
  const body = h("div", { class: "wish-body" });
  const hint = h("p", { class: "muted looks-hint" });
  const kinds = [["mood", "首页氛围"], ["wish", "星愿扭蛋"], ["book", "图鉴陈列"]];

  function paintWallet() {
    wallet.textContent = guest ? (api && api.user ? note : "登录后才能购买氛围、祈愿和保存陈列。可以先看图鉴和概率。")
      : `可用 ${CURRENCY.icon} ${have} ${CURRENCY.name}` + (api && api.mode === "demo" ? " · 演示模式，记在这台设备上" : "");
  }

  function paintMood() {
    const grid = h("div", { class: "looks-grid" });
    grid.replaceChildren(...MOODS.map((item) => {
      const own = moodOwned(item.id), on = equippedMood() === item.id;
      const lack = !guest && !own && have < item.price;
      return h("button", {
        class: "look-item mood-item" + (on ? " on" : "") + (own ? " own" : "") + (lack ? " lack" : ""),
        type: "button",
        "data-mood": item.id,
        onclick: () => onMood(item)
      },
        h("b", { text: item.name }),
        h("span", { text: item.price ? (own ? "已拥有" : gemSay(item.price)) : "免费" }),
        h("small", { text: item.desc }),
        h("em", { text: on ? "使用中" : own ? "点击切换" : lack ? `还差 ${item.price - have}` : "点击预览" }));
    }));
    const demo = h("div", { class: "mood-preview", "data-mood": previewMood },
      h("canvas", { class: "mood-preview-fx", "aria-hidden": "true" }),
      h("b", { text: moodOf(previewMood).name }),
      h("small", { class: "muted", text: moodOf(previewMood).desc }));
    body.replaceChildren(demo, grid);
    paintMoodPreview(demo.querySelector("canvas"), previewMood);
    hint.textContent = guest ? "预览不会扣源晶。登录后购买，刷新也还在。"
      : "点一下预览，已拥有的再点一次切换。没买过的要点两次确认。站长可直接使用全部氛围。";
  }

  async function onMood(item) {
    if (busy) return;
    previewMood = item.id; paintMood();
    const own = moodOwned(item.id);
    if (own) {
      busy = true;
      const err = await equipMood(item.id);
      busy = false;
      if (err) toast(err); else toast("首页已换成「" + item.name + "」");
      paint(); return;
    }
    if (guest) { toast("登录后才能用源晶购买"); return; }
    if (have < item.price) { toast(`源晶不够，还差 ${item.price - have}`); return; }
    if (sure !== item.id) { sure = item.id; toast(`再点一次，花 ${gemSay(item.price)} 解锁「${item.name}」`); return; }
    sure = ""; busy = true;
    const err = await buyMood(item.id);
    busy = false;
    await pull();
    toast(err || (`已解锁「${item.name}」`));
    paint();
  }

  function paintWish() {
    const rates = h("ul", { class: "wish-rates" }, RATE.map((x) => h("li", {}, h("b", { text: x.name }), h("span", { text: x.pct + "%" }))));
    const skip = h("label", { class: "toggle" },
      h("input", { type: "checkbox", checked: skipOn(), onchange: (e) => setSkip(e.target.checked) }), "跳过动画");
    const oneLack = !guest && have < PULL.one, tenLack = !guest && have < PULL.ten;
    const one = h("button", { class: "btn solid" + (oneLack ? " lack" : ""), type: "button", disabled: busy || guest, onclick: () => goPull(1) },
      guest ? "登录后祈愿" : oneLack ? `单抽 · 还差 ${PULL.one - have}` : `单抽 · ${PULL.one} 源晶`);
    const ten = h("button", { class: "btn" + (tenLack ? " lack" : ""), type: "button", disabled: busy || guest, onclick: askTen },
      guest ? "登录后十连" : tenLack ? `十连 · 还差 ${PULL.ten - have}` : `十连 · ${PULL.ten} 源晶`);
    body.replaceChildren(
      h("div", { class: "wish-altar" },
        h("div", { class: "wish-altar-star", text: "✧" }),
        h("p", { text: `向夜空许一个小愿望。单抽 ${PULL.one} 源晶，十连 ${PULL.ten} 源晶。` }),
        h("div", { class: "wish-btns" }, one, ten),
        skip),
      h("div", { class: "wish-info" },
        h("h3", { text: "概率与保底" }),
        rates,
        h("p", { class: "muted", text: `每 ${PITY} 抽至少必出 1 件稀有或以上。当前已连续 ${pity} 抽未出稀有，再 ${Math.max(1, PITY - pity)} 抽内必出。累计祈愿 ${pulls} 次。` }),
        h("p", { class: "muted", text: "重复抽到已拥有的收藏或称号，会自动返还源晶：普通 300、稀有 / 称号 800、典藏 2000。结果页会标出「新获得」或「重复返还」。" })));
    hint.textContent = "祈愿会先核对余额，不够不会扣成负数。单抽点一下就扣，十连会先问一句。";
  }

  /* 十连一下就是 9000，先问一句（站长要的） */
  function askTen() {
    if (busy) return;
    if (guest) return toast("登录后才能祈愿");
    if (have < PULL.ten) return toast(`源晶不够，还差 ${PULL.ten - have}`);
    const cost = PULL.ten;
    const ok = h("button", { class: "btn solid", type: "button", onclick: () => { ok.disabled = true; close(); if (cost !== PULL.ten) return toast("价格刚改过，再看一眼"); goPull(10); } }, "祈愿十次");
    const close = modal(h("h3", { text: `花 ${CURRENCY.icon} ${cost} 祈愿十次？` }),
      h("p", { class: "muted", text: `现在有 ${CURRENCY.icon} ${have}，祈愿后剩 ${CURRENCY.icon} ${have - cost}。重复的会退回一部分源晶。` }),
      h("div", { class: "row" }, h("button", { class: "btn ghost", type: "button", onclick: () => close() }, "再想想"), ok));
  }

  async function goPull(n) {
    if (busy) return;
    if (guest) return toast("登录后才能祈愿");
    const cost = n === 10 ? PULL.ten : PULL.one;
    if (have < cost) return toast(`源晶不够，还差 ${cost - have}`);
    busy = true; paintWish();
    const r = await pullWish(n);
    busy = false;
    await pull();
    if (!r.ok) { toast(r.why); paint(); return; }
    playPullFx(r.rows, () => { showResults(r.rows, r.refund, r.left); paint(); });
  }

  function detail(item, own, on, [text, run]) {
    const close = modal(h("div", { class: "wish-detail" + (own ? "" : " lock") }, wishIcon(item.id), h("h3", { text: item.name }),
      h("small", { class: "muted", text: (item.rare ? RARE_NAME[item.rare] + " · " : "称号 · ") + (own ? "已经有了" : "还没拿到，祈愿有机会出") }), h("p", { text: item.desc })),
      h("div", { class: "row", style: "justify-content:center" }, h("button", { class: "btn ghost", onclick: () => close() }, "关闭"), own && !guest ? h("button", { class: "btn solid", onclick: () => { close(); run(); } }, text) : null));
  }
  function paintBook() {
    /* 格子里只有图标和名字，没拿到的是剪影；点开看说明，摆上、佩戴的按钮也在里面 */
    const slot = (item, own, on, act) => h("button", { class: "wish-slot mini" + (own ? " own" : " lock") + (on ? " on" : "") + (item.rare ? " rare-" + item.rare : ""), type: "button", "aria-label": item.name + (own ? "" : "，还没拿到"), onclick: () => detail(item, own, on, act) },
      wishIcon(item.id), h("b", { text: item.name }), on ? h("i", { class: "wish-dot", "aria-hidden": "true", text: "✓" }) : null);
    const relics = h("div", { class: "wish-book" }, RELICS.map((item) => { const on = cab.includes(item.id); return slot(item, ownsRelic(item.id), on, [on ? "从陈列柜拿下" : "摆进陈列柜", () => toggleCab(item)]); }));
    const titles = h("div", { class: "wish-titles" }, TITLES.map((item) => { const on = titleSel === item.id; return slot(item, ownsTitle(item.id), on, [on ? "卸下称号" : "佩戴称号", () => pickTitle(item)]); }));
    const show = h("div", { class: "wish-show" },
      h("div", { class: "muted", text: "名片预览" }),
      h("div", { class: "wish-show-title", text: titleSel ? titleOf(titleSel).name : "未佩戴称号" }),
      h("div", { class: "wish-cab" }, cab.length ? cab.map((id) => h("span", { class: "wish-cab-item", title: relicOf(id).name }, wishIcon(id), h("small", { text: relicOf(id).name }))) : h("span", { class: "muted", text: "陈列柜还是空的" })));
    body.replaceChildren(
      h("p", { class: "muted", text: `收集进度 ${ownedCount()} / ${RELICS.length + TITLES.length}` }),
      show,
      h("h3", { class: "wish-h", text: "收藏图鉴" }), relics,
      h("h3", { class: "wish-h", text: "稀有称号" }), titles);
    hint.textContent = guest ? "登录并祈愿后，才能把称号和收藏摆上名片。"
      : "点一个看说明，有了的可以摆进陈列柜（最多 3 件）、佩戴称号。";
  }

  async function toggleCab(item) {
    if (!ownsRelic(item.id)) return toast("还没获得这件收藏");
    if (guest) return toast("登录后才能布置陈列柜");
    const next = cab.includes(item.id) ? cab.filter((x) => x !== item.id) : cab.length >= 3 ? (toast("陈列柜最多摆 3 件"), cab) : [...cab, item.id];
    if (next === cab) return;
    busy = true;
    await setCabinet(next);
    busy = false;
    toast(next.includes(item.id) ? "已摆上「" + item.name + "」" : "已从陈列柜拿下");
    paint();
  }
  async function pickTitle(item) {
    if (!ownsTitle(item.id)) return toast("还没获得这个称号");
    if (guest) return toast("登录后才能佩戴称号");
    busy = true;
    await equipTitle(titleSel === item.id ? "" : item.id);
    busy = false;
    toast(titleSel ? "已佩戴「" + titleOf(titleSel).name + "」" : "已卸下称号");
    paint();
  }

  function paint() {
    paintWallet();
    tabs.replaceChildren(...kinds.map(([k, t]) => h("button", { class: k === tab ? "on" : "", type: "button", onclick: () => { tab = k; sure = ""; paint(); } }, t)));
    if (tab === "mood") paintMood();
    else if (tab === "wish") paintWish();
    else paintBook();
  }

  async function pull() {
    const w = await readWallet(api);
    guest = !api || !api.user;
    have = w.have || 0;
    note = w.ok ? "" : (w.why || "");
    if (api && api.user) { await refreshMood(api); await refreshWish(api); }
    previewMood = equippedMood();
  }

  page.append(
    h("div", { class: "page-head" }, h("h2", { text: "星愿与陈列柜" }), h("span", { class: "muted", text: "首页氛围、星愿扭蛋和名片收藏" })),
    wallet, tabs, body, hint,
    h("div", { class: "looks-links" },
      h("a", { class: "btn", href: "#home" }, "回首页看氛围"),
      h("a", { class: "btn", href: "#looks" }, "名片与装扮")));
  paint();
  pull().then(paint).catch(() => { note = "源晶暂时读不到"; paint(); });
}
