import {friendsPage,chatPage,watchFriends} from "./friends.js?v=1798858842";
import { settingsCard } from "./settings.js?v=1798858842";
import { checkIn, dailyCard, loadMastery, myMastery, rankPage, accountBadge } from "./progress.js?v=1798858842";
import {avatar} from "./profile.js?v=1798858842";
import { homeArt, openHeroCard } from "./hero-card.js?v=1798858842";
import { updateSkinAccess } from "./skins.js?v=1798858842";
import { updateLookAccess, looksPage, nameClass, myNameColor, refreshLooks } from "./looks.js?v=1798858842";
import { shopPage } from "./shop.js?v=1798858842";
import { updateSocialAccess, socialPage, cheerBar, playCheer, refreshSocial } from "./social.js?v=1798858842";
import { updateMoodAccess, mountHomeMood, equippedMood, stopMood } from "./mood.js?v=1798858842";
import { updateWishAccess, wishPage } from "./wish.js?v=1798858842";
import { claimRuns } from "./run-gems.js?v=1798858842";
import { loadQuests, questPage, questCard, newYearCard, onQuests, questsReady } from "./quests.js?v=1798858842";
import { openDawn, editMoney } from "./dawn.js?v=1798858842";
import { initKeybinds } from "./keybinds.js?v=1798858842";
import { startBackend, ROOMS } from "./backend.js?v=1798858842";
import { SITE_NAME } from "./firebase-config.js?v=1798858842";
import { h, toast, fmtTime, modal, hscroll } from "./util.js?v=1798858842";
import { NEWS, newsRow, newsStrip } from "./news.js?v=1798858842";
import { CHARACTERS, CURRENCY, DAWN } from "./characters.js?v=1798858842";
import { createMailbox } from "./lore-mail.js?v=1798858842";
/* 游戏、竞技场、小游戏的代码（加起来七百多 KB）改成用到才下：以前首页、百科、好友也要等它们全下完才画出来，
   而且 Firebase 要等这些下完才开始下。网站打开后会在后台悄悄把它们先下好（见 main 里的 prefetchPages），点进去时一般已经有了。 */
import {} from "./controls.js?v=1798858842"; /* 游戏介绍页要用的小文件（手机按键设置），跟着首屏一起下，点「游戏」时只差 view-game.js 一个文件 */
const PAGES = {
  game: () => import("./view-game.js?v=1798858842"),
  arena: () => import("./view-arena.js?v=1798858842"),
  books: () => import("./view-books.js?v=1798858842"),
  mini: () => import("./view-minis.js?v=1798858842")
};
const pageMods = {};
const loadPage = (k) => (pageMods[k] ||= PAGES[k]().catch((e) => { delete pageMods[k]; throw e; }));
import { take, settle, onTune, unlockMatch } from "./tune.js?v=1798858842";
import { takeMaps } from "./own-map.js?v=1798858842";
import { installUiSounds } from "./sfx.js?v=1798858842";
import { startSync } from "./sync.js?v=1798858842";
import { STORY_OPEN } from "./switches.js?v=1798858842";

const $view = document.getElementById("view");
const adminAccess = () => api.mode === "firebase" && api.user?.isAdmin === true;
const storyAccess = () => STORY_OPEN || adminAccess(); /* 剧情开不开放：switches.js */
let guide, guideVersion = 0, routeVersion = 0;
async function syncAdmin(r) {
  const version = ++guideVersion;
  document.querySelectorAll('.nav [data-r="story"], .nav [data-r="arena"]').forEach((a) => { a.hidden = !(a.dataset.r === "story" ? storyAccess() : adminAccess()); }); /* 竞技场只有站长看得到；剧情看 switches.js */
  document.body.classList.toggle("is-admin", adminAccess()); /* 配合 style.css 的 .admin-only */
  if (!adminAccess()) {
    guide?.destroy();
    guide = null;
    return;
  }
  if (!guide) {
    const { mountYouling } = await import("./youling.js?v=1798858842");
    if (version !== guideVersion || !adminAccess()) return;
    guide = mountYouling(api);
  }
  guide(r, api.user);
}
let api, mailbox;
let cleanup = null; // 离开页面时要做的清理
const ctx = () => ({ api, $view, setCleanup: (fn) => (cleanup = fn) });

// ---------- 顶栏 ----------
function renderWho() {
  const box = document.getElementById("who");
  box.replaceChildren();
  const u = api.user;
  if (u) {
    box.append(h("a",{id:"lore-post",href:"#mail",title:"站内邮箱"},"✉ 邮箱"));
    mailbox.badge();
    box.append(avatar(api,u.uid,u.name));
    box.append(h("button", { class: "name-btn", onclick: showAccount }, h("span", { class: "name", text: u.name }), u.isAdmin ? h("span", { class: "badge", text: "站长" }) : null));
  } else {
    box.append(h("a", { class: "btn small", href: "#login" }, "登录 / 注册"));
  }
}
function showAccount() {
  const u = api.user; if (!u) return;
  const close = modal(
    h("h3", { text: "我的账号" }),
    h("div", { class: "acct" },
      h("div", {}, h("span", { text: "名字" }), h("b", { text: u.name }), h("button", { class: "linkish", style: "margin-left:8px", onclick: () => { close(); renameDialog(); } }, "改名字")),
      h("div", {}, h("span", { text: "数字账号" }), h("b", { class: "num", text: u.num || "—" })),
      h("div", {}, h("span", { text: "邮箱" }), h("b", { text: u.email || "没填" })),
      u.isAdmin ? h("div", {}, h("span", { text: "身份" }), h("b", { text: "站长" }), h("a", { class: "linkish", style: "margin-left:8px", href: "#tune", onclick: () => close() }, "改价格、数值、简介")) : null,
      ...(u.isAdmin ? [CURRENCY, DAWN].map((cur) => h("div", {}, h("span", { text: cur.name }), h("button", { class: "linkish", onclick: () => { close(); editMoney(api, cur, freshPurse); } }, "改我的" + cur.name))) : [])),
    h("p", { class: "auth-hint", text: "数字账号、名字、邮箱都能用来登录，密码每次都要填。" }),
    h("div", { class: "row" },
      h("a",{class:"btn",href:"#looks",onclick:()=>close()},"名片与装扮"),
      h("a",{class:"btn",href:"#social",onclick:()=>close()},"书架与书信"),
      h("a",{class:"btn",href:"#wish",onclick:()=>close()},"星愿与陈列柜"),
      api.mode==="firebase"||api.mode==="demo"?h("a",{class:"btn",href:"#friends"},"我的好友"):null,
      h("button", { class: "btn ghost", onclick: async () => { await api.signOut(); close(); toast("已退出"); } }, "退出登录"),
      h("button", { class: "btn", onclick: () => close() }, "关闭")));
}

/* 站长改完自己的源晶、曙光：这一页上有钱包就重画一遍，不然还是旧的数 */
const freshPurse = () => { if (document.querySelector(".me-purse, .gi-wallet")) route(); };

function renameDialog() {
  const u = api.user; if (!u) return;
  const inp = h("input", { value: u.name, maxlength: 12, placeholder: "2～12 个字" });
  const err = h("p", { class: "auth-hint", style: "color:#ff8a9a" });
  const ok = h("button", { class: "btn solid" }, "保存");
  const close = modal(h("h3", { text: "改名字" }), inp,
    h("p", { class: "auth-hint", text: "2～12 个字，不能有空格或 @，不能全是数字。改完以后新名字也能用来登录。" }), err,
    h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: () => close() }, "取消"), ok));
  ok.addEventListener("click", async () => {
    ok.disabled = true; err.textContent = "";
    try { await api.rename(inp.value); close(); toast("名字改好了"); renderWho(); }
    catch (e) { err.textContent = api.errText(e); ok.disabled = false; }
  });
  setTimeout(() => { inp.focus(); inp.select(); }, 50);
}

// ---------- 首页 ----------
const ICONS = {
  home: '<svg viewBox="0 0 48 48"><path d="M7 23 24 8l17 15M12 20v20h9V29h6v11h9V20" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  game: '<svg viewBox="0 0 48 48"><path d="M10 38 34 14l4 4-24 24z" fill="currentColor" opacity=".9"/><path d="M33 9l6 6-3 3-6-6z" fill="currentColor"/><path d="M8 40l4-1-3-3z" fill="currentColor"/><circle cx="36" cy="36" r="6" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>',
  arena: '<svg viewBox="0 0 48 48"><path d="M8 8l18 18M40 8 22 26" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M14 30l-6 6 4 4 6-6M34 30l6 6-4 4-6-6" fill="currentColor"/></svg>',
  lore: '<svg viewBox="0 0 48 48"><path d="M6 10c7-2 13-1 18 3 5-4 11-5 18-3v28c-7-2-13-1-18 3-5-4-11-5-18-3z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M24 13v28" stroke="currentColor" stroke-width="2.5"/></svg>',
  books: '<svg viewBox="0 0 48 48"><path d="M8 8h9v32H8zM17 8h9v32h-9z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="m29 11 8-2 6 29-8 2z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  mini: '<svg viewBox="0 0 48 48"><rect x="6" y="14" width="36" height="22" rx="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 21v8M11 25h8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="31" cy="23" r="2.5" fill="currentColor"/><circle cx="36" cy="28" r="2.5" fill="currentColor"/></svg>',
  story: '<svg viewBox="0 0 48 48"><path d="M12 6h22a4 4 0 0 1 4 4v30H16a4 4 0 0 1-4-4z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M12 36a4 4 0 0 1 4-4h22" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M19 13h12M19 19h12M19 25h8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  chat: '<svg viewBox="0 0 48 48"><path d="M8 10h32v22H20l-9 7v-7H8z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="17" cy="21" r="2.4" fill="currentColor"/><circle cx="24" cy="21" r="2.4" fill="currentColor"/><circle cx="31" cy="21" r="2.4" fill="currentColor"/></svg>',
  rank: '<svg viewBox="0 0 48 48"><path d="M14 8h20v10a10 10 0 0 1-20 0z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M14 12H8v3a7 7 0 0 0 7 7M34 12h6v3a7 7 0 0 1-7 7" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 28v6M16 40h16l-2-6H18z" fill="currentColor"/></svg>',
  friends: '<svg viewBox="0 0 48 48"><circle cx="18" cy="17" r="7" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="33" cy="19" r="5.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M5 40c1-8 7-12 13-12s12 4 13 12M30 29c6 0 12 3 13 10" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>',
  settings: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="7" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M24 5v7M24 36v7M5 24h7M36 24h7M10.6 10.6l5 5M32.4 32.4l5 5M10.6 37.4l5-5M32.4 15.6l5-5" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>',
  tune: '<svg viewBox="0 0 48 48"><path d="M10 38l3-10 20-20 7 7-20 20z" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/><path d="M28 13l7 7" stroke="currentColor" stroke-width="3"/></svg>',
  shop: '<svg viewBox="0 0 48 48"><path d="M10 18h28l-3 22H13z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M17 18c0-5 3-9 7-9s7 4 7 9" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
  looks: '<svg viewBox="0 0 48 48"><rect x="10" y="8" width="28" height="32" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 18h16M16 24h12M16 30h8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  social: '<svg viewBox="0 0 48 48"><path d="M8 14h32v20H8z" fill="none" stroke="currentColor" stroke-width="3"/><path d="m8 14 16 12 16-12" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  wish: '<svg viewBox="0 0 48 48"><path d="M24 8 28 20h12l-10 7 4 12-10-7-10 7 4-12-10-7h12z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  quest: '<svg viewBox="0 0 48 48"><path d="M12 9h24v32H12z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="m17 19 3 3 5-6M17 31l3 3 5-6M29 20h3M29 32h3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  more: '<svg viewBox="0 0 48 48"><circle cx="11" cy="24" r="4.5" fill="currentColor"/><circle cx="24" cy="24" r="4.5" fill="currentColor"/><circle cx="37" cy="24" r="4.5" fill="currentColor"/></svg>',
};
function svgIcon(k) { const s = h("span", { class: "tile-ico" }); s.innerHTML = ICONS[k]; return s; }
const cover = (href, art, title, desc) => h("a", { class: "cover", href },
  h("img", { src: homeArt(art), alt: "", loading: "lazy", width: "640", height: "400" }), h("span", { class: "cover-t" }, h("b", { text: title }), h("small", { text: desc })));
const homeSec = (title, more, href, ...kids) => h("section", { class: "h-sec" },
  h("div", { class: "h-head" }, h("h2", { text: title }), more ? h("a", { href }, more + " ›") : null), ...kids);
/* 点首页的角色：卡片在 hero-card.js（跟着首屏下好了），点下去马上就开 */
const showHero = (c) => { const m = myMastery(); openHeroCard(c, api.user && m && m[c.id] ? m[c.id].lv : 0, true); };
function homeRank() {
  const ol = h("ol", { class: "h-rank" }, h("li", { class: "muted", text: "读取中…" }));
  const say = (t) => ol.replaceChildren(h("li", { class: "muted", text: t }));
  api.topScores().then((rows) => rows.length ? ol.replaceChildren(...rows.slice(0, 5).map((x, i) => h("li", {},
    h("i", { text: String(i + 1) }), h("span", { text: x.name || "旅人" }), h("small", { class: "muted", text: x.wave ? `第 ${x.wave} 夜` : "" }), h("b", { text: Number(x.score).toLocaleString() })))) : say("还没有人上榜，去拿第一。")).catch(() => say("排行榜读不出来，稍后再试。"));
  return ol;
}
/* 首页的书：最近更新的十本，一排小封面横着滑。一本都没有、或者读不到时整栏不显示（「书架」在下面和「更多」里都有入口） */
function homeBooks() {
  const row = h("div", { class: "bk-strip" }), sec = homeSec("书架", "全部", "#books", hscroll(row, "书架"));
  sec.hidden = true;
  Promise.all([api.listBooks(10), loadPage("books").then((m) => m.loadFavs(api).then(() => m))]).then(([list, m]) => { if (list.length) { row.replaceChildren(...list.map((b) => m.bookCard(b))); sec.hidden = false; } }).catch(() => {});
  return sec;
}
function viewHome() {
  let strip = null, purseNow = null; /* purseNow(存档)：刷新那一条里的源晶、曙光 */
  if (api.user) {
    strip = h("div", { class: "home-me" }, h("button", { class: "me-btn", onclick: showAccount }, h("b", { text: api.user.name }), api.user.isAdmin ? h("span", { class: "badge", text: "站长" }) : null));
    const cr = h(api.user.isAdmin ? "button" : "span", { class: "me-cr", text: "◆ …", title: api.user.isAdmin ? "站长：点一下改源晶" : null }), purse = h("div", { class: "me-purse" }, cr); strip.append(purse);
    if (api.user.isAdmin) cr.onclick = () => editMoney(api, CURRENCY, (n) => { cr.textContent = `◆ ${n} 源晶 ✎`; });
    const lvSlot = h("span"); strip.insertBefore(lvSlot, purse);
    const gem = (p) => { cr.textContent = `◆ ${(p && p.crystals) || 0} 源晶` + (api.user && api.user.isAdmin ? " ✎" : ""); dw.textContent = `${DAWN.icon} ${(p && p.dawn) || 0} ${DAWN.name} ›`; };
    purseNow = gem; const dw = h("button", { class: "me-cr dawn", text: DAWN.icon + " …", title: `${DAWN.name}：怎么拿、有什么用`, onclick: () => openDawn(api, () => api.getPlayer().then(gem).catch(() => {})) }); purse.append(dw);
    strip.append(h("a", { class: "btn small", href: "#looks" }, "装扮"), h("a", { class: "btn small", href: "#social" }, "书信"), h("a", { class: "btn small", href: "#wish" }, "星愿"), h("a", { class: "btn small", href: "#shop" }, "商店"));
    api.getPlayer().then((p) => { lvSlot.replaceWith(accountBadge(p)); }).catch(() => lvSlot.remove()); /* 账号等级挂在首页 */
    api.getPlayer().then(gem).catch(() => purse.remove());
  }
  const link = (k, t) => h("a", { class: "h-link", href: "#" + k }, svgIcon(k), t);
  $view.append(h("div", { class: "home" },
    h("section", { class: "h-hero" },
      h("div", { class: "h-pitch" },
        h("h1", { text: "不死长夜" }),
        h("p", { text: "横版动作肉鸽。连斩、闪避，撑过十夜。" }),
        h("div", { class: "h-btns" }, h("a", { class: "btn solid", href: "#game" }, "开始游戏"), adminAccess() ? h("a", { class: "btn", href: "#arena" }, "去竞技场") : null))),
    newsStrip(api, () => mailbox.badge()),
    strip,
    api.user ? newYearCard(api, purseNow) : "",
    api.user ? dailyCard(api, (n) => { const c = strip.querySelector(".me-cr"); if (c) c.textContent = `◆ ${n} 源晶` + (api.user && api.user.isAdmin ? " ✎" : ""); }) : "",
    api.user ? questCard(api, purseNow) : "", /* 今天的任务 */
    storyAccess() ? h("div", { class: "h-links" }, link("story", "剧情"), adminAccess() ? h("a", { class: "h-link", href: "#arena-brawl" }, svgIcon("arena"), "长夜乱斗") : null, adminAccess() ? h("a", { class: "h-link", href: "#arena-moba" }, svgIcon("arena"), "长夜争锋") : null) : "", /* 乱斗、争锋只有站长看得到 */
    !adminAccess() ? "" : homeSec("竞技场", "全部", "#arena", h("div", { class: "covers c3" },
      cover("#arena-2d", "c-2d", "2D 对战", "能跳、能下砸"), cover("#arena-25d", "c-25d", "2.5D 对战", "平面走位，比身法"), cover("#arena-pvp", "c-pvp", "好友对战", "开房间，和朋友打"))),
    homeSec("小游戏", "全部", "#mini", h("div", { class: "covers c4" },
      cover("#mini-glide", "c-glide", "星夜滑翔", "夜空里拾星躲弹"), cover("#mini-glass", "c-glass", "彩窗工坊", "画一扇会发光的窗"), cover("#mini-topdown", "c-topdown", "月下残影", "四面八方都是敌人"), cover("#mini-snake", "c-snake", "源质蛇", "越长越快"), cover("#mini-memory", "c-memory", "星之书", "翻牌配对"))),
    homeBooks(),
    homeSec("角色", null, null, hscroll(h("div", { class: "h-heroes" }, CHARACTERS.filter((c) => !c.hidden).map((c) =>
      h("button", { class: "h-char", onclick: () => showHero(c) }, h("img", { src: homeArt(c.id), alt: "", loading: "lazy" }), h("b", { text: c.name }), h("small", { text: c.title })))), "角色")),
    h("div", { class: "h-two" },
      homeSec("公告", api.user ? "全部" : null, "#mail", h("div", { class: "news-rows" }, NEWS.slice(0, 3).map((n) => newsRow(api, n, () => mailbox.badge())))),
      homeSec("不死长夜排行", "全部", "#rank", homeRank())),
    h("div", { class: "h-links" }, link("books", "书架"), link("chat", "聊天"), link("friends", "好友"), link("lore", "百科"), link("shop", "商店")),
    h("footer", { class: "foot", text: `${SITE_NAME} · 弥斯迦世界观 · 原创设定，转载请注明` })));
  cleanup = mountHomeMood(equippedMood());
}

// ---------- 登录 ----------
let loginTab = "in";
function viewLogin() {
  loginTab = "in";
  if (api.user) { location.hash = "#home"; return; }
  const box = h("div", { class: "auth" });
  $view.append(box);
  const after = () => { location.hash = sessionStorage.getItem("afterLogin") || "#home"; sessionStorage.removeItem("afterLogin"); };
  function draw() {
    const err = h("div", { class: "err" });
    const tabs = h("div", { class: "tabs" },
      h("button", { class: loginTab === "in" ? "on" : "", onclick: () => { loginTab = "in"; draw(); } }, "登录"),
      h("button", { class: loginTab === "up" ? "on" : "", onclick: () => { loginTab = "up"; draw(); } }, "注册"));
    let form;
    if (loginTab === "in") {
      const acc = h("input", { autocomplete: "username", placeholder: "数字账号 / 名字 / 邮箱", autocapitalize: "off" });
      const pw = h("input", { type: "password", autocomplete: "current-password", placeholder: "密码" });
      const go = h("button", { class: "btn solid", type: "submit" }, "登录");
      form = h("form", { onsubmit: async (ev) => {
        ev.preventDefault(); err.textContent = ""; go.disabled = true;
        try { await api.login(acc.value, pw.value); toast("欢迎回来"); after(); }
        catch (e) { err.textContent = api.errText(e); }
        go.disabled = false;
      } }, h("label", { class: "field" }, "账号", acc), h("label", { class: "field" }, "密码", pw), err, go,
        h("p", { class: "auth-hint", text: "账号填 8 位数字账号、名字或注册时的邮箱都可以。忘了密码找站长。" }));
    } else {
      const name = h("input", { maxlength: "12", autocomplete: "nickname", placeholder: "2 到 12 个字，别人看到的就是它", autocapitalize: "off" });
      const email = h("input", { type: "email", autocomplete: "email", placeholder: "选填" });
      const pw = h("input", { type: "password", autocomplete: "new-password", placeholder: "至少 6 位" });
      const go = h("button", { class: "btn solid", type: "submit" }, "注册");
      form = h("form", { onsubmit: async (ev) => {
        ev.preventDefault(); err.textContent = ""; go.disabled = true;
        try {
          const num = await api.register(name.value.trim(), email.value.trim(), pw.value);
          box.replaceChildren(
            h("h2", { text: "注册好了" }),
            h("p", { class: "auth-hint", text: "这是你的数字账号，记下来：" }),
            h("div", { class: "big-num", text: num }),
            h("p", { class: "auth-hint", text: `以后用 ${num}、「${name.value.trim()}」${email.value.trim() ? "或邮箱" : ""}加上密码都能登录。点右上角你的名字随时能再看到它。` }),
            h("button", { class: "btn solid", onclick: after }, "进入 Mizpah"));
          return;
        } catch (e) { err.textContent = api.errText(e); }
        go.disabled = false;
      } }, h("label", { class: "field" }, "名字", name), h("label", { class: "field" }, "邮箱", email), h("label", { class: "field" }, "密码", pw), err, go,
        h("p", { class: "auth-hint", text: "注册后会随机分给你一个 8 位数字账号。名字以后可以在“我的账号”里改。" }));
    }
    box.replaceChildren(...[h("h2", { text: "进入 Mizpah" }), tabs, form,
      api.mode === "demo" ? h("p", { class: "auth-hint", text: "现在账号只保存在这台设备上，换手机或电脑要重新注册。" }) : null].filter(Boolean));
  }
  draw();
}

function needLogin(where, what = "聊天") {
  /* 刚打开网站时账号服务还在连（Firebase 在下载、在读手机里的登录记录），这时还不知道登没登录，
     先别说「要先登录」（以前会先闪一下这个，过几秒才变成正常页面，看着像卡住了） */
  if (!api.authSettled) return h("div", { class: "boot-wait" }, h("span", { class: "boot-dot" }), "正在连接账号…");
  sessionStorage.setItem("afterLogin", where);
  return h("div", { class: "auth", style: "text-align:center" },
    h("h2", { text: "要先登录" }),
    h("p", { style: "color:var(--muted)", text: `登录之后才能${what}。游戏和小游戏不用登录也能玩。` }),
    h("a", { class: "btn solid", href: "#login", style: "display:inline-block;margin-top:8px" }, "去登录 / 注册"));
}

// ---------- 聊天 ----------
let currentRoom = "tavern";
function viewChat() {
  if (!api.user) { $view.append(needLogin("#chat")); return; }
  let unsub = null, seen = new Set(), primed = false, cheers = null;
  const msgs = h("div", { class: "msgs" });
  const input = h("input", { maxlength: "500", placeholder: "说点什么…", enterkeyhint: "send" });
  const sendBtn = h("button", { class: "btn solid" }, "发送");
  const rooms = h("div", { class: "rooms" });
  const cheerHost = h("div", { class: "cheer-host" });

  const send = async () => {
    const text = input.value.trim();
    if (!text) return;
    sendBtn.disabled = true;
    try { await refreshLooks(api); await refreshSocial(api); await api.send(currentRoom, text, { nc: myNameColor() }); input.value = ""; }
    catch (e) { toast(api.errText(e)); }
    sendBtn.disabled = false; input.focus();
  };
  sendBtn.addEventListener("click", send);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); } });

  function drawRooms() {
    rooms.replaceChildren(...ROOMS.map((r) =>
      h("button", { class: r.id === currentRoom ? "on" : "", onclick: () => { currentRoom = r.id; drawRooms(); join(); } }, "# " + r.name)));
  }
  function join() {
    unsub && unsub();
    cheers && cheers.stop && cheers.stop();
    seen = new Set(); primed = false;
    msgs.replaceChildren(h("p", { class: "empty", text: "加载中…" }));
    cheers = currentRoom === "tavern" ? cheerBar({ api, room: currentRoom }) : null;
    cheerHost.replaceChildren(cheers ? cheers.el : h("p", { class: "muted cheer-note", text: "请客和烟花只在酒馆闲聊里用。" }),
      h("a", { href: "#social" }, "书架与书信 ›"));
    unsub = api.subscribeRoom(currentRoom, (list) => {
      const atBottom = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;
      const me = api.user && api.user.uid;
      const admin = api.user && api.user.isAdmin;
      if (primed) for (const m of list) if (m.fx && !seen.has(m.id)) playCheer(m.fx);
      for (const m of list) seen.add(m.id);
      primed = true;
      msgs.replaceChildren(...(list.length ? list.map((m) =>
        h("div", { class: "msg" + (m.uid === me ? " me" : "") + (m.fx ? " cheer" : "") },
          h("div", { class: "meta" },
            avatar(api,m.uid,m.name),
            h("span", { class: nameClass(m.nc) || null, text: m.name || "旅人" }), h("span", { text: fmtTime(m.time) }),
            admin ? h("button", { class: "del", onclick: async () => {
              try { await api.deleteMessage(currentRoom, m.id); } catch (e) { toast(api.errText(e)); }
            } }, "删除") : null),
          h("div", { class: "bubble" + (m.fx ? " cheer-" + m.fx : ""), text: m.text }))
      ) : [h("p", { class: "empty", text: "还没有人说话，来当第一个吧" })]));
      if (atBottom || list.length < 3) msgs.scrollTop = msgs.scrollHeight;
    }, (err) => msgs.replaceChildren(h("p", { class: "empty", text: "读不到消息：" + err })));
    requestAnimationFrame(() => (msgs.scrollTop = msgs.scrollHeight));
  }

  $view.append(h("div", { class: "chat" }, rooms,
    h("div", { class: "chatbox" },
      h("div", { class: "chat-look" }, h("a", { href: "#looks" }, "名字颜色与装扮 ›"), cheerHost),
      msgs, h("div", { class: "composer" }, input, sendBtn))));
  drawRooms(); join();
  cleanup = () => { unsub && unsub(); cheers && cheers.stop && cheers.stop(); };
}

// ---------- 路由 ----------
const isLore = (r) => r === "lore" || r.startsWith("lore-") || r.startsWith("era-"); /* 百科：总页、一条设定、一个时代 */
const routes = { "": viewHome, home: viewHome, chat: viewChat, login: viewLogin, looks: () => looksPage(api, $view), social: () => socialPage(api, $view), wish: () => wishPage(api, $view), settings: () => $view.append(h("div", { class: "page-settings" }, h("h1", { text: "设置" }), settingsCard(api))), rank: () => rankPage(api, $view), quest: () => { cleanup = questPage(api, $view); } };
async function route() {
  const version = ++routeVersion;
  cleanup && cleanup(); cleanup = null;
  stopMood(); unlockMatch(); settle(); /* 站长改的价格、数值：换页时换上新的；联机打完，不再照房主的 */
  document.querySelectorAll(".modal-back, .cs-root, .sk-root, .sk-pop").forEach((m) => m.remove()); /* 弹窗、选角、皮肤页：按了手机的返回键，换页时一起收走，不然会盖在新页面上 */
  const r = location.hash.replace(/^#\/?/, "");
  syncAdmin(r).catch(console.error);
  const top = !r ? "home" : r.startsWith("dm-") ? "friends" : isLore(r) ? "lore" : /^(books?|write)(-|$)/.test(r) ? "books" : r.split("-")[0];
  document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.r === top));
  { const mb = document.querySelector(".nav-more-btn"); if (mb) mb.classList.toggle("on", !!document.querySelector(`.nav-menu [data-r="${top}"]`)); document.querySelector(".nav-menu")?.setAttribute("hidden", ""); } /* 「更多」里的页面：亮「更多」按钮，换页收起菜单 */
  $view.replaceChildren();
  try {
  if (top === "arena" && !adminAccess()) { /* 竞技场只有站长能进（2026-12-23）。刚打开时还不知道是不是站长，等账号状态出来再决定 */
    $view.append(h("div", { class: "boot-wait" }, h("span", { class: "boot-dot" }), "加载中…"));
    await Promise.race([api.authKnown, new Promise((ok) => setTimeout(ok, 15000))]);
    if (version !== routeVersion) return;
    if (!adminAccess()) { toast("竞技场暂时关闭，先来玩单机吧"); location.replace("#home"); return; }
    $view.replaceChildren();
  }
  if (top === "tune" || top === "mymap") { /* 站长编辑（view-tune.js）、自己摆地图（view-map.js）：只有站长能进；数据库也只收站长写的 */
    $view.append(h("div", { class: "boot-wait" }, h("span", { class: "boot-dot" }), "加载中…"));
    await Promise.race([api.authKnown, new Promise((ok) => setTimeout(ok, 15000))]);
    if (version !== routeVersion) return;
    if (!api.user?.isAdmin) { toast("这一页只有站长能看"); location.replace("#home"); return; }
    const go = top === "mymap" ? (await import("./view-map.js?v=1798858842")).viewMap : (await import("./view-tune.js?v=1798858842")).viewTune;
    if (version !== routeVersion) return;
    $view.replaceChildren();
    await go(ctx(), r);
  }
  else if (isLore(r) && !api.user) $view.append(needLogin("#" + r, "看百科")); // 百科要登录才能看
  else if (top === "story") {
    if (!storyAccess()) viewHome();
    else {
      const { viewStory } = await import("./view-story.js?v=1798858842");
      if (version !== routeVersion || !storyAccess()) return;
      viewStory(ctx());
    }
  }
  else if (top === "books") {
    if (r.startsWith("write") && !api.user) $view.append(needLogin("#" + r, "写书"));
    else {
      if (!pageMods.books) $view.append(h("div", { class: "boot-wait" }, h("span", { class: "boot-dot" }), "加载中…"));
      const mod = await loadPage("books");
      if (version !== routeVersion) return;
      $view.replaceChildren();
      await mod.viewBooks(ctx(), r);
    }
  }
  else if(r==="friends"||r.startsWith("dm-")){
    if(!api.user)$view.append(needLogin("#friends","使用好友功能"));
    else if(api.mode!=="firebase"&&api.mode!=="demo")$view.append("好友功能需要连接正式账号。");
    else cleanup=r==="friends"?friendsPage(api,$view):chatPage(api,$view,r.slice(3));
  }
  else if (r==="mail") $view.append(api.user ? mailbox.inbox() : needLogin("#mail","查看站内邮箱"));
  else if (isLore(r)) {
    const host=h("div");
    $view.append(host);
    await mailbox.open(host,r==="lore"?"":r);
  }
  else if (r === "game" || r === "arena" || r.startsWith("arena-") || r === "mini" || r.startsWith("mini-")) {
    const k = r === "game" ? "game" : top;
    if (!pageMods[k] || !pageMods[k].done) $view.append(h("div", { class: "boot-wait" }, h("span", { class: "boot-dot" }), "加载中…"));
    const mod = await loadPage(k);
    pageMods[k].done = true;
    if (version !== routeVersion) return;
    $view.replaceChildren();
    if (k === "game") await mod.viewGame(ctx());
    else if (k === "arena") mod.viewArena(ctx(), r.slice(6));
    else mod.viewMinis(ctx(), r.slice(5));
  }
  else if (top === "shop") shopPage(api, $view, r.slice(5)); /* #shop 全部，#shop-winter 只看一个系列 */
  else (routes[r] || viewHome)();
  } catch (e) { /* 哪个页面画的时候出错，也别留一片空白 */
    console.error(e);
    $view.replaceChildren(h("div", { class: "auth", style: "text-align:center" },
      h("h2", { text: "这一页出错了" }),
      h("p", { style: "color:var(--muted)", text: String((e && e.message) || e) }),
      h("button", { class: "btn solid", onclick: () => location.reload() }, "重新加载")));
  }
  window.scrollTo(0, 0);
}

// 游戏区域里：连点不放大、长按不出“复制/粘贴”、双指不缩放
const inGame = (t) => t && t.closest && t.closest(".fs-game, .stage, .mem");
let lastTouchEnd = 0;
document.addEventListener("touchend", (e) => {
  const now = Date.now();
  // 菜单按钮和翻牌小游戏要能快速连点，不拦
  const t = e.target, quick = t && t.closest && t.closest(".overlay, .bl, .mem, .pause-btn, .seg");
  if (inGame(t) && !quick && now - lastTouchEnd < 350) e.preventDefault();
  lastTouchEnd = now;
}, { passive: false });
document.addEventListener("dblclick", (e) => { if (inGame(e.target)) e.preventDefault(); }, { passive: false });
for (const ev of ["gesturestart", "gesturechange"]) document.addEventListener(ev, (e) => { if (inGame(e.target) || document.body.classList.contains("no-scroll")) e.preventDefault(); }, { passive: false });
document.addEventListener("selectstart", (e) => { if (inGame(e.target)) e.preventDefault(); });
document.addEventListener("contextmenu", (e) => { if (inGame(e.target)) e.preventDefault(); });

(async function main() {
  document.getElementById("site-name").textContent = SITE_NAME;
  document.title = `${SITE_NAME} · 弥斯迦`;
  /* 先画页面，后端（Firebase）在后台连：以前是 await 后端连好才画，第一次打开要等 Firebase 下完，手机上会一直空白 */
  api = startBackend();
  api.watchTune(take, takeMaps).catch(() => {}); /* 站长改过的价格、数值、文字：读到就换上，读不到照默认的（或者上次的） */
  onTune(() => { if (/^#?\/?(game|arena|shop(-.*)?|looks|social|wish|quest|lore(-.*)?|era-.*)$/.test(location.hash)) route(); }); /* 正看着价格的页面重画一遍 */
  initKeybinds(api); // 电脑键位：登录后从账号读回来
  api.ready.then((r) => { document.getElementById("demo-bar").hidden = r.mode !== "demo"; });
  const slow = setTimeout(() => toast("账号服务还没连上，登录和聊天要等一下；一直不行就刷新试试"), 15000);
  api.ready.then(() => clearTimeout(slow));
  let lastUid, lastAdmin;
  let booted = false;
  mailbox=createMailbox(api,changed=>{
    const r=location.hash.replace(/^#\/?/, "");
    if(booted && (r==="mail" || (isLore(r) && (changed||!mailbox.allowed()))))route();
  });
  api.onAuth((u) => {
    if(u)api.syncProfile?.().catch(()=>{});
    if(u)loadMastery(api); /* 选角色界面显示熟练度用 */
    if(u)claimRuns(api).then(n=>{loadQuests(api);setTimeout(()=>checkIn(api).then(p=>{if(p)loadQuests(api)}),n?4200:1500)}); /* 先补上次没打完的那局的源晶；再读任务（红点）；再是每天第一次登录：连续登录天数、累计上线天数，加完再读一遍任务（有「上线几天」的） */
    else loadQuests(api);
    watchFriends(api);
    mailbox.listen();
    startSync(api); /* 设置、彩窗、草稿跟着账号走（sync.js） */
    updateSkinAccess(u, api);
    updateLookAccess(u, api);
    updateSocialAccess(u, api);
    updateMoodAccess(u, api);
    updateWishAccess(u, api);
    if (booted) renderWho();
    const uid = u ? u.uid : null;
    if (uid !== lastUid || lastAdmin !== adminAccess()) {
      lastUid = uid; lastAdmin = adminAccess();
      if (!booted) return;
      const r = location.hash.replace(/^#\/?/, "");
      if (!r || r === "home" || r.startsWith("chat") || r === "looks" || /^shop(-|$)/.test(r) || r === "social" || r === "wish" || r === "quest" || r==="friends" || r.startsWith("dm-") || r === "mail" || isLore(r) || r === "story" || r.startsWith("story-") || /^(books?|write)(-|$)/.test(r) || (r.split("-")[0] === "arena" && !adminAccess())) route(); /* 站长在竞技场里退出登录：马上离开 */
      else syncAdmin(r).catch(console.error);
    }
  });
  // 游戏里长按不要选中文字、不要弹出系统菜单（iOS 有时不认 CSS，这里再拦一次）
  const inGameEl = (t) => t && t.closest && t.closest(".fs-game, .stage");
  document.addEventListener("selectstart", (e) => { if (inGameEl(e.target)) e.preventDefault(); });
  document.addEventListener("contextmenu", (e) => { if (inGameEl(e.target)) e.preventDefault(); });
  document.addEventListener("pointerdown", (e) => { if (inGameEl(e.target)) { const sel = window.getSelection && window.getSelection(); if (sel && sel.rangeCount) sel.removeAllRanges(); } }, true);
  window.addEventListener("hashchange", route);
  installUiSounds(); /* 网站按钮、换页面的轻声反馈（sfx.js） */
  booted = true;
  renderWho();
  route();
  window.__mzBooted = true; /* 告诉 index.html 里的首屏保护：启动成功了 */
  /* 账号状态知道了：要登录的页面（百科、好友、聊天、邮箱）如果还停在「正在连接账号…」，重画一次。
     已登录的情况 onAuth 那边已经重画过了；15 秒还没消息也重画（会显示「要先登录」，和以前一样） */
  Promise.race([api.authKnown, new Promise((ok) => setTimeout(ok, 15000))]).then(() => {
    const r = location.hash.replace(/^#\/?/, "");
    if (!api.user && (isLore(r) || r === "friends" || r.startsWith("dm-") || r === "mail" || r === "quest" || r.startsWith("chat") || r.startsWith("write-"))) route();
  });
  /* 后台预下游戏代码：等账号服务（Firebase）先下完，网速慢时不跟它抢；再等页面空闲 */
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500));
  const prefetchPages = () => ["game", ...(adminAccess() ? ["arena"] : []), "mini"].reduce((p, k) => p.then(() => loadPage(k).then(() => { pageMods[k].done = true; }).catch(() => {})), Promise.resolve());
  api.ready.then(() => api.authKnown).then(() => idle(prefetchPages));
  try { sessionStorage.removeItem("mzBootRetry"); } catch (_) {}
})();

/* 有任务能领：顶栏「任务」上一个红点 */
onQuests(() => { const a = document.querySelector('.nav [data-r="quest"]'); if (a) { const n = questsReady(); a.classList.toggle("dot", n > 0); a.title = n ? `有 ${n} 个任务可以领` : ""; } });

// 顶部导航「更多 ▾」：点开/收起，点别处收起
{ const btn = document.querySelector(".nav-more-btn"), menu = document.querySelector(".nav-menu");
  if (btn && menu) {
    btn.addEventListener("click", (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; });
    document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest(".nav-more")) menu.hidden = true; });
  } }

// 顶部导航加小图标，一眼分清是什么
document.querySelectorAll(".nav [data-r], .nav-more-btn").forEach((a) => {
  const k = a.dataset ? (a.dataset.r || "more") : "more"; if (!ICONS[k] || a.querySelector(".nav-ico")) return;
  const i = document.createElement("span"); i.className = "nav-ico"; i.innerHTML = ICONS[k]; a.prepend(i);
});
