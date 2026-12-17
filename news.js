/* 公告：登录的玩家才看得到（游客看不到）。新的写在最上面，id 不能重复。
   放在站内邮箱里，看过了也一直留着；有没看过的，顶栏邮箱亮红点。看过哪些存在这台设备（localStorage msj_news_<账号>）。
   公告写在代码里，所以玩家看到新公告 = 这次推送已经上线了。 */
import { h } from "./util.js?v=1797546714";

export const NEWS = [
  { id: "2026-12-17-news", t: "12 月 17 日", title: "公告放进站内邮箱", body: ["以后每次更新都会在站内邮箱里发一条公告，看过了也会一直留着。有新公告时，顶栏邮箱会亮红点。"] },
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
/* 信箱红点用：有几条没看过 */
export const newsUnread = (api) => { if (!api.user) return 0; const s = seen(api); return NEWS.filter((n) => !s.has(n.id)).length; };
export const markNewsRead = (api) => { try { localStorage.setItem(key(api), JSON.stringify(NEWS.map((n) => n.id))); } catch (_) {} };
/* 信箱里的公告：全部都放着，看过了也不删 */
export function newsLetters(api) {
  if (!api.user) return [];
  const s = seen(api);
  return NEWS.map((n) => h("section", { class: "card lore-letter news-letter" },
    h("h3", {}, "站长公告 · " + n.title + (s.has(n.id) ? "" : "　·新")),
    h("small", { class: "muted" }, n.t),
    h("ul", {}, ...n.body.map((l) => h("li", { text: l })))));
}
