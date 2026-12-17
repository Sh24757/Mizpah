/* 公告：登录的玩家才看得到（游客看不到）。新的写在最上面，id 不能重复。
   有没看过的公告，登录后弹一次；首页也有「公告」卡片可以翻全部。看过哪些存在这台设备（localStorage msj_news_<账号>）。
   公告写在代码里，所以玩家看到新公告 = 这次推送已经上线了。 */
import { h, modal } from "./util.js?v=1797546648";

export const NEWS = [
  { id: "2026-12-17-news", t: "12 月 17 日", title: "加了公告", body: ["以后每次更新都会在这里写一句，登录就能看到。"] },
  { id: "2026-12-17-night", t: "12 月 17 日", title: "不死长夜：新地图", body: [
    "新加第 7 关「遗落王城」。",
    "城堡地宫每夜随机拼房间，加了梯子、尖刺、宝箱、隐藏门、钥匙、小地图。",
    "射手、法师的自动瞄准会瞄水晶和箱子。"] },
  { id: "2026-12-16-arena", t: "12 月 16 日", title: "竞技场更新", body: [
    "新角色：普利斯（太子·辅助），靠补丁、缝补和百衲衣活下去。",
    "单挑每回合最多 10 分钟：每过 1 分钟伤害 +50%、闪避冷却 +0.1 秒，1 分钟后两边的墙慢慢往里收。",
    "时间到，血少的人会倒下。",
    "手机：攻右下角加了小跳键；暂停菜单里可以自己调按键位置和大小。"] }
];

const key = (api) => "msj_news_" + ((api.user && api.user.uid) || "");
const seen = (api) => { try { return new Set(JSON.parse(localStorage.getItem(key(api)) || "[]")); } catch (_) { return new Set(); } };
const markAll = (api) => { try { localStorage.setItem(key(api), JSON.stringify(NEWS.map((n) => n.id))); } catch (_) {} };
const item = (n) => h("div", { class: "news-item" }, h("div", { class: "news-head" }, h("b", { text: n.title }), h("span", { class: "muted", text: n.t })),
  h("ul", {}, ...n.body.map((l) => h("li", { text: l }))));

/* 登录后调：有没看过的就弹出来（正在打游戏就等打完再说） */
export function showNewNews(api) {
  if (!api.user) return;
  const s = seen(api), fresh = NEWS.filter((n) => !s.has(n.id));
  if (!fresh.length) return;
  if (document.querySelector(".fs-game, .modal-back")) { setTimeout(() => showNewNews(api), 20000); return; }
  let close = null;
  close = modal(h("h3", { text: "公告" }), h("div", { class: "news-list" }, ...fresh.slice(0, 4).map(item)),
    h("button", { class: "btn solid", onclick: () => { markAll(api); close && close(); } }, "知道了"));
}

/* 首页卡片：最新一条的标题，点开看全部 */
export function newsCard(api) {
  if (!api.user) return "";
  const n = NEWS[0], unread = !seen(api).has(n.id);
  return h("div", { class: "card news-card", onclick: () => { markAll(api); let close = null; close = modal(h("h3", { text: "公告" }), h("div", { class: "news-list" }, ...NEWS.map(item)), h("button", { class: "btn", onclick: () => close && close() }, "关闭")); } },
    h("b", { text: "公告" + (unread ? " ·新" : "") }), " ", h("span", { text: `${n.t}　${n.title}` }));
}
