// 名片与视觉装扮：源晶购买、预览、装备。扣费走 gem-aid.js 的同一套余额校验。
import { CURRENCY, gemSay } from "./characters.js?v=1798869375";
import { h, toast } from "./util.js?v=1798869375";
import { tune, byId } from "./tune.js?v=1798869375";
import { sfx } from "./sfx.js?v=1798869375";
import { spendGems, readWallet } from "./gem-aid.js?v=1798869375";

/* 定价：不死长夜普通十夜大约 7000 源晶，另有 1 曙光可换 50000。英雄 5000～6000，皮肤 10000～60000。装扮是高档永久外观，2000～10000。 */
export const LOOKS = {
  frame: [
    { id: "plain", name: "素框", price: 0, desc: "默认的细边框" },
    { id: "silver", name: "星辉银框", price: 4000, desc: "冷银描边，角上缀着细星" },
    { id: "laurel", name: "月桂金纹", price: 6000, desc: "金线绕成月桂，偏暖" },
    { id: "glass", name: "彩窗琉璃", price: 8000, desc: "彩窗一样的分色边" },
    { id: "abyss", name: "深渊星雾", price: 10000, desc: "暗紫雾边，星点慢慢闪" },
    /* cup：不卖，长夜乱斗的奖杯（所有角色加起来）到这个数送。拿到就是自己的，后来掉了奖杯也不收回 */
    { id: "cupsilver", name: "乱斗银杯", price: 0, cup: 100, desc: "银白的边，乱斗打出来的" },
    { id: "cupgold", name: "乱斗金杯", price: 0, cup: 300, desc: "熔金的边，一圈亮光慢慢转" }
  ],
  bg: [
    { id: "night", name: "夜色", price: 0, desc: "默认的深夜底" },
    { id: "mist", name: "夜城薄雾", price: 3500, desc: "城影浮在薄雾里" },
    { id: "lake", name: "月下湖光", price: 5000, desc: "湖面倒着一轮月亮" },
    { id: "ember", name: "彩窗余晖", price: 7000, desc: "暖光从窗格漏下来" },
    { id: "galaxy", name: "深空星河", price: 9000, desc: "一条淡淡的星河斜过" }
  ],
  name: [
    { id: "plain", name: "本色", price: 0, desc: "聊天里原来的名字颜色" },
    { id: "stardust", name: "星尘蓝", price: 3000, desc: "亮蓝，深浅底都清楚" },
    { id: "amber", name: "琥珀金", price: 3500, desc: "暖金，夜里也醒目" },
    { id: "crimson", name: "绯月红", price: 3500, desc: "柔红，不刺眼" },
    { id: "jade", name: "翡翠青", price: 4500, desc: "青绿，和气泡底分得开" },
    { id: "aurora", name: "极光渐变", price: 8000, desc: "青、紫、金慢慢过渡" }
  ],
  trail: [
    { id: "plain", name: "星屑", price: 0, desc: "原来的细碎星点" },
    { id: "stardust", name: "星尘流光", price: 2000, desc: "细碎蓝白光点拖在身后" },
    { id: "aurora", name: "极光缎带", price: 3000, desc: "一条淡彩带子跟着飞" },
    { id: "meteor", name: "绯红流星", price: 4500, desc: "短促的红金尾焰" },
    { id: "leaf", name: "金叶碎光", price: 6000, desc: "金色小叶片旋着落下" }
  ],
  glass: [
    { id: "pearl", name: "珠光琉璃", price: 2000, t: 5, desc: "表面一层柔和珠光" },
    { id: "sand", name: "星砂碎晶", price: 3000, t: 6, desc: "细碎亮点像星砂" },
    { id: "ice", name: "冰裂纹", price: 4000, t: 7, desc: "冰面裂开的细纹" },
    { id: "prism", name: "虹彩棱镜", price: 5000, t: 8, desc: "斜光里泛出虹色" }
  ],
  rim: [
    { id: "lead", name: "铅条", price: 0, desc: "原来的深色铅条窗框" },
    { id: "gold", name: "鎏金镶边", price: 4000, desc: "窗框换成暖金" },
    { id: "silver", name: "银星细边", price: 3000, desc: "细银边，角上有星点" },
    { id: "copper", name: "夜铜镶边", price: 5000, desc: "偏暗的赤铜边" }
  ]
};

export const LOOK_KIND = {
  frame: "名片边框", bg: "名片背景", name: "聊天名字", trail: "滑翔拖尾", glass: "特殊玻璃", rim: "金属镶边"
};

const DEFAULT_SEL = { frame: "plain", bg: "night", name: "plain", trail: "plain", rim: "lead" };
let api = null, signedIn = false, isAdmin = false, owned = new Set(), sel = { ...DEFAULT_SEL }, cacheUid = "";

for (const k in LOOKS) tune("gem.look." + k, byId(LOOKS[k].filter((x) => x.price > 0)), { only: /\.price$/ }); /* 价格站长能在网页上改 */
const idsOf = (kind) => new Set((LOOKS[kind] || []).map((x) => x.id));
export const CUP_GIFTS = LOOKS.frame.filter((x) => x.cup);
export const cupSum = (cups) => Object.values(cups || {}).reduce((a, n) => a + (Number.isSafeInteger(n) && n > 0 ? n : 0), 0);
/* 奖杯够了、还没拿的边框。返回要存的 looks，没有新的返回 null。在 editPlayer 里用，奖杯和边框记在同一笔 */
export function cupLooks(p, cups = p && p.cups) {
  const sum = cupSum(cups), have = Array.isArray(p && p.looks) ? p.looks : [], add = CUP_GIFTS.filter((x) => sum >= x.cup && !have.includes("frame:" + x.id));
  return add.length ? { looks: [...have, ...add.map((x) => "frame:" + x.id)], add } : null;
}
export const gotLooks = (list) => { for (const x of list) owned.add("frame:" + x.id); rememberLocal(); }; /* 刚拿到的：马上认得 */
export const lookOf = (kind, id) => (LOOKS[kind] || []).find((x) => x.id === id) || (LOOKS[kind] || [])[0];
export const lookKey = (kind, id) => kind + ":" + id;
export const glassTypeOf = (t) => LOOKS.glass.find((x) => x.t === t) || null;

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
    if (LOOKS[k] && idsOf(k).has(id) && (lookOf(k, id).price > 0 || lookOf(k, id).cup)) out.push(x);
  }
  return [...new Set(out)];
}

export function publicLooks(p = {}) {
  const s = cleanSel(p.lookSel);
  const clip = (v, kind, fallback) => (typeof v === "string" && idsOf(kind).has(v) ? v : fallback);
  return {
    cf: clip(p.cf || s.frame, "frame", "plain"),
    cb: clip(p.cb || s.bg, "bg", "night"),
    nc: clip(p.nc || s.name, "name", "plain")
  };
}

export function lookOwned(kind, id) {
  const item = lookOf(kind, id);
  if (!item) return false;
  if (!item.price && !item.cup) return true;
  if (isAdmin) return true;
  return signedIn && owned.has(lookKey(kind, id));
}

export function equipped(kind) {
  const id = sel[kind] || DEFAULT_SEL[kind];
  return lookOwned(kind, id) ? id : DEFAULT_SEL[kind];
}

export function nameClass(id) {
  const k = typeof id === "string" && idsOf("name").has(id) ? id : "plain";
  return k === "plain" ? "" : "nc-" + k;
}

export function applyCardLook(el, stats) {
  if (!el) return el;
  const L = publicLooks(stats || {});
  el.dataset.frame = L.cf;
  el.dataset.bg = L.cb;
  return el;
}

function rememberLocal() {
  if (!cacheUid) return;
  try { localStorage.setItem("msj_looks_" + cacheUid, JSON.stringify({ owned: [...owned], sel })); } catch (_) {}
}
function readLocal(uid) {
  try { return JSON.parse(localStorage.getItem("msj_looks_" + uid) || "null"); } catch (_) { return null; }
}

export function loadLookSave(p) {
  owned = new Set(cleanOwned(p && p.looks));
  sel = cleanSel(p && p.lookSel);
  rememberLocal();
}

export function updateLookAccess(user, a) {
  if (a) api = a;
  signedIn = !!user;
  isAdmin = user?.isAdmin === true;
  cacheUid = user ? user.uid : "";
  if (!user) { owned = new Set(); sel = { ...DEFAULT_SEL }; return; }
  const loc = readLocal(user.uid);
  if (loc) { owned = new Set(cleanOwned(loc.owned)); sel = cleanSel(loc.sel); }
  if (api) api.getPlayer().then((p) => { if (api.user && api.user.uid === user.uid) loadLookSave(p); }).catch(() => {});
}

export async function refreshLooks(a = api) {
  if (!a || !a.user) return null;
  try {
    const p = await a.getPlayer();
    if (a.user) loadLookSave(p);
    return p;
  } catch (_) { return null; }
}

async function saveSel(next) {
  sel = cleanSel(next);
  rememberLocal();
  if (!api || !api.user) return;
  const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] };
  const lookSel = { ...cleanSel(p.lookSel), ...sel };
  const pub = publicLooks({ lookSel });
  await api.savePlayer({ ...p, lookSel, ...pub });
  api.syncProfile && api.syncProfile().catch(() => {});
}

export async function equipLook(kind, id) {
  if (!LOOKS[kind] || !idsOf(kind).has(id)) return "没有这款装扮";
  if (!lookOwned(kind, id)) return "还没解锁这款";
  if (kind === "glass") return null; /* 玻璃在工坊里按块选用，不占装备栏 */
  await saveSel({ ...sel, [kind]: id });
  sfx.tap();
  return null;
}

const buying = new Set();
export async function buyLook(kind, id) {
  const item = lookOf(kind, id);
  if (!item || !item.price) return "这款不用买";
  if (!api || !api.user) return "登录后才能用源晶购买";
  if (lookOwned(kind, id)) return null;
  const key = api.user.uid + ":" + kind + ":" + id;
  if (buying.has(key)) return "正在购买，请稍等";
  buying.add(key);
  try {
    const w = await readWallet(api);
    if (!w.ok) return w.why;
    if (lookOwned(kind, id) || (Array.isArray(w.player.looks) && w.player.looks.includes(lookKey(kind, id)))) {
      loadLookSave(w.player); return null;
    }
    const r = await spendGems(api, item.price, (p) => {
      if (Array.isArray(p.looks) && p.looks.includes(lookKey(kind, id))) return null;
      const looks = cleanOwned([...(p.looks || []), lookKey(kind, id)]);
      const lookSel = cleanSel(p.lookSel);
      if (kind !== "glass") lookSel[kind] = id;
      return { looks, lookSel, ...publicLooks({ lookSel }) };
    });
    if (!r.ok) return r.why;
    await refreshLooks(api);
    api.syncProfile && api.syncProfile().catch(() => {});
    return null;
  } catch (e) {
    return ((api.errText && api.errText(e)) || "现在存不上") + "。如果源晶已扣，刷新后会补上这款装扮";
  } finally { buying.delete(key); }
}

/* 扣费成功但装扮没写上时，刷新后再买一次不会重复扣：已拥有直接返回 */
export async function ensureLookPaid(kind, id) {
  if (lookOwned(kind, id)) return null;
  return buyLook(kind, id);
}

export function myNameColor() { return equipped("name"); }
export function myTrail() { return equipped("trail"); }
export function myRim() { return equipped("rim"); }

function cardPreview(frame, bg, name, colorId) {
  const box = h("div", { class: "look-card", "data-frame": frame, "data-bg": bg },
    h("div", { class: "look-card-in" },
      h("span", { class: "seal", style: "--h:210" }, Array.from(name || "旅")[0]),
      h("div", {}, h("strong", { class: nameClass(colorId) || null, text: name || "旅人" }), h("div", { class: "muted", text: "名片预览" }))));
  return box;
}

export function looksPage(api0, $view) {
  api = api0 || api;
  const page = h("div", { class: "looks-page" });
  $view.append(page);
  let tab = "frame", preview = { ...sel, glass: "pearl" }, have = 0, guest = !api || !api.user, note = "读取中…", busy = false, sure = "";

  const wallet = h("div", { class: "looks-wallet muted" });
  const tabs = h("div", { class: "seg looks-tabs" });
  const previewBox = h("div", { class: "looks-preview" });
  const grid = h("div", { class: "looks-grid" });
  const hint = h("p", { class: "muted looks-hint" });

  const kinds = ["frame", "bg", "name", "trail", "glass", "rim"];

  function paintPreview() {
    const name = (api && api.user && api.user.name) || "旅人";
    if (tab === "trail") {
      previewBox.replaceChildren(h("div", { class: "look-trail-demo", "data-trail": preview.trail },
        h("i"), h("b", { text: lookOf("trail", preview.trail).name }), h("small", { class: "muted", text: "开局前也能在星夜滑翔里换" })));
    } else if (tab === "glass" || tab === "rim") {
      previewBox.replaceChildren(h("div", { class: "look-glass-demo", "data-rim": preview.rim, "data-glass": preview.glass || "pearl" },
        h("div", { class: "lgd-row" }, h("span", { class: "lgd-pane p1" }), h("span", { class: "lgd-pane p2" }), h("span", { class: "lgd-pane p3" })),
        h("b", { text: tab === "rim" ? lookOf("rim", preview.rim).name : lookOf("glass", preview.glass || "pearl").name })));
    } else {
      previewBox.replaceChildren(cardPreview(preview.frame, preview.bg, name, preview.name));
    }
  }

  function paint() {
    wallet.textContent = guest ? (api && api.user ? note : "登录后才能购买和保存装扮。可以先预览。")
      : `可用 ${CURRENCY.icon} ${have} ${CURRENCY.name}` + (api && api.mode === "demo" ? " · 演示模式，记在这台设备上" : "");
    tabs.replaceChildren(...kinds.map((k) => h("button", { class: k === tab ? "on" : "", type: "button", onclick: () => { tab = k; sure = ""; paint(); } }, LOOK_KIND[k])));
    paintPreview();
    grid.replaceChildren(...LOOKS[tab].map((item) => {
      const own = lookOwned(tab, item.id), on = tab !== "glass" && equipped(tab) === item.id;
      const lack = !own && (item.cup || (!guest && have < item.price));
      const btn = h("button", {
        class: "look-item" + (on ? " on" : "") + (own ? " own" : "") + (lack ? " lack" : ""),
        type: "button",
        onclick: () => onPick(item)
      },
        h("b", { text: item.name }),
        h("span", { text: item.cup ? (own ? "已拥有" : `乱斗奖杯满 ${item.cup} 送`) : item.price ? (own ? "已拥有" : gemSay(item.price)) : "免费" }),
        h("small", { text: item.desc }),
        h("em", { text: on ? "装备中" : own ? (tab === "glass" ? "去工坊选用" : "点击装备") : item.cup ? "不卖，点击预览" : lack ? `还差 ${item.price - have}` : "点击预览" }));
      btn.addEventListener("mouseenter", () => { preview[tab] = item.id; paintPreview(); });
      btn.addEventListener("focus", () => { preview[tab] = item.id; paintPreview(); });
      return btn;
    }));
    hint.textContent = guest ? "预览不会扣源晶。登录后购买，刷新也还在。"
      : "点一下预览，已拥有的再点一次装备。没买过的要点两次确认，防止误触。站长可直接装备全部装扮。";
  }

  async function onPick(item) {
    if (busy) return;
    if (tab !== "glass") { preview[tab] = item.id; paintPreview(); }
    const own = lookOwned(tab, item.id);
    if (own) {
      if (tab === "glass") { toast("已解锁，去彩窗工坊的玻璃纹理里选用"); return; }
      busy = true;
      const err = await equipLook(tab, item.id);
      busy = false;
      if (err) toast(err); else { toast("已装备「" + item.name + "」"); preview = { ...sel }; paint(); }
      return;
    }
    if (item.cup) { toast(`长夜乱斗的奖杯加起来满 ${item.cup} 个就送`); return; }
    if (guest) { toast("登录后才能用源晶购买"); return; }
    if (have < item.price) { toast(`源晶不够，还差 ${item.price - have}`); return; }
    const mark = tab + ":" + item.id;
    if (sure !== mark) { sure = mark; toast(`再点一次，花 ${gemSay(item.price)} 解锁「${item.name}」`); return; }
    sure = ""; busy = true; paint();
    const err = await buyLook(tab, item.id);
    busy = false;
    await pull();
    if (err) toast(err);
    else { toast(`已解锁「${item.name}」`); preview = { ...sel }; }
    paint();
  }

  async function pull() {
    const w = await readWallet(api);
    guest = !api || !api.user;
    have = w.have || 0;
    note = w.ok ? "" : (w.why || "");
    if (api && api.user) await refreshLooks(api);
    preview = { ...DEFAULT_SEL, ...sel, frame: equipped("frame"), bg: equipped("bg"), name: equipped("name"), trail: equipped("trail"), rim: equipped("rim"), glass: preview.glass || "pearl" };
  }

  page.append(
    h("div", { class: "page-head" }, h("h2", { text: "名片与装扮" }), h("span", { class: "muted", text: "用源晶解锁外观，不影响对战数值" })),
    wallet, tabs, previewBox, grid, hint,
    h("div", { class: "looks-links" },
      h("a", { class: "btn", href: "#chat" }, "去聊天看看名字"),
      h("a", { class: "btn", href: "#mini-glide" }, "去星夜滑翔"),
      h("a", { class: "btn", href: "#mini-glass" }, "去彩窗工坊")));
  paint();
  pull().then(paint).catch(() => { note = "源晶暂时读不到"; paint(); });
}

export function trailPicker(api0, onChange) {
  api = api0 || api;
  const box = h("div", { class: "trail-pick" });
  const row = h("div", { class: "trail-pick-row" });
  let sure = "", sureAt = 0;
  const paint = () => {
    row.replaceChildren(...LOOKS.trail.map((item) => {
      const own = lookOwned("trail", item.id), on = equipped("trail") === item.id;
      return h("button", {
        class: "trail-chip" + (on ? " on" : "") + (!own ? " lock" : ""),
        type: "button",
        onclick: async () => {
          if (!own) {
            if (!api || !api.user) return toast("登录后才能解锁拖尾");
            if (sure !== item.id || Date.now() - sureAt > 6000) { sure = item.id; sureAt = Date.now(); return toast(`再点一次，花 ${item.price} 源晶解锁「${item.name}」`, 6000); } /* 6 秒内再点才算确认 */
            sure = "";
            const err = await buyLook("trail", item.id);
            if (err) return toast(err);
            toast("已解锁「" + item.name + "」");
          } else {
            const err = await equipLook("trail", item.id);
            if (err) return toast(err);
          }
          paint(); onChange && onChange(equipped("trail"));
        }
      }, item.name + (own ? "" : " · " + item.price));
    }));
  };
  box.append(h("div", { class: "aid-title", text: "滑翔拖尾" }), row);
  paint();
  refreshLooks(api).then(paint).catch(() => {});
  return { el: box, paint, id: () => equipped("trail") };
}
