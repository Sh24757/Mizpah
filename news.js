/* 公告：首页显示最近三条（没登录也能看），全部的在站内邮箱里（要登录）。新的写在最上面，id 不能重复。
   邮箱里一封一行，点开才看全文；看过了也一直留着。有没看过的，顶栏邮箱亮红点。看过哪些存在这台设备（localStorage msj_news_<账号>）。
   公告写在代码里，所以玩家看到新公告 = 这次推送已经上线了。 */
import { h, modal } from "./util.js?v=1798247246";

/* hide: true = 收起来，谁都看不到，也不算未读（联机和竞技场那几条：竞技场关着，重新开放时去掉就行） */
const ALL = [
  { id: "2026-12-25-looks", t: "12 月 25 日", title: "12 个角色的默认造型重画了", body: [
    "每个角色都有了自己的头发、衣服和武器，不再是同一个小人换颜色。",
    "不用解锁，默认就是新造型。换过皮肤的，在选角色界面点「皮肤」，选「经典」就能看到。",
    "只换了样子，出招和伤害都没变。"] },
  { id: "2026-12-23-books", t: "12 月 23 日", title: "新功能：书架，可以自己写书", body: [
    "在「更多 → 书架」里，登录后点「写一本书」就能开始写。",
    "新书先是草稿，别的玩家看不到。点「公开这本书」以后，大家都能看，也可以随时收回。",
    "看书不用登录。",
    "没点保存的字会留在这台设备上，下次可以接着写。"] },
  { id: "2026-12-22-glass", t: "12 月 22 日", title: "新小游戏：彩窗工坊", body: ["画出铅条，挑选玻璃上色，看阳光透过你的彩窗洒在地上。在顶上的「小游戏」里。", "拖动地板可以移动太阳，也可以点「看一天的光」从早看到晚。", "有现成的图样可以改，也可以从空白开始。做好的窗能收藏、能存成图片；收藏只存在这台设备的浏览器里。"] },
  { id: "2026-12-17-pvp3", hide: true, t: "12 月 17 日", title: "联机：对手掉线会马上知道", body: ["对手关掉页面，你这边马上会显示「对手离开了」，不用一直对着不动的人。", "对手断网、锁屏超过 10 秒，也算离开。", "「再匹配一次」现在会直接开始匹配，不用再点一次。"] },
  { id: "2026-12-17-pvp2", hide: true, t: "12 月 17 日", title: "联机：西蒙射得中了、双方伤害都看得到", body: ["联机时西蒙（还有其他会自动瞄准的招）会按对手的速度预判，走动的对手也射得中了。2.5D 里前后走也会预判。", "联机时，你打对手掉的血也会显示数字，不再只看得到自己挨打的。", "对手离开以后，「再匹配一次」「重新开房」点了会有反应，另外加了「退出」。"] },
  { id: "2026-12-17-net", hide: true, t: "12 月 17 日", title: "联机更顺了", body: ["联机对战一秒同步 30 次（以前 15 次）。", "对手走动、跳跃时，会按他的速度先往前预测，不再一顿一顿的。", "网络延迟本身还在：数据要经过服务器转一次。"] },
  { id: "2026-12-17-cancel", hide: true, t: "12 月 17 日", title: "修好：开房间点「取消」没反应", body: ["好友对战开了房间以后，点「取消」现在会关掉房间、回到开房 / 加入的页面。"] },
  { id: "2026-12-17-mail", t: "12 月 17 日", title: "公告改成一封一封的", body: ["站内邮箱里的公告现在一封一行，点开才看全部内容，以前的也都还在下面。"] },
  { id: "2026-12-17-news", t: "12 月 17 日", title: "公告放进站内邮箱", body: ["以后每次更新都会在站内邮箱里发一条公告，看过了也会一直留着。有新公告时，顶栏邮箱会亮红点。"] },
  { id: "2026-12-17-night", t: "12 月 17 日", title: "不死长夜：新地图", body: [
    "新加第 7 关「遗落王城」。",
    "城堡地宫每夜随机拼房间，加了梯子、尖刺、宝箱、隐藏门、钥匙、小地图。",
    "射手、法师的自动瞄准会瞄水晶和箱子。",
    "12 月 23 日补充：新地图暂时关闭，调整中。"] },
  { id: "2026-12-16-arena", hide: true, t: "12 月 16 日", title: "竞技场更新", body: [
    "新角色：普利斯（太子·辅助），靠补丁、缝补和百衲衣活下去。",
    "单挑每回合最多 10 分钟：每过 1 分钟伤害 +50%、闪避冷却 +0.1 秒，1 分钟后两边的墙慢慢往里收。",
    "时间到，血少的人会倒下。",
    "手机：攻右下角加了小跳键；暂停菜单里可以自己调按键位置和大小。"] }
];
export const NEWS = ALL.filter((n) => !n.hide);

const key = (api) => "msj_news_" + ((api.user && api.user.uid) || "");
const seen = (api) => { try { return new Set(JSON.parse(localStorage.getItem(key(api)) || "[]")); } catch (_) { return new Set(); } };
const markRead = (api, id) => { const s = seen(api); s.add(id); try { localStorage.setItem(key(api), JSON.stringify([...s])); } catch (_) {} };
/* 信箱红点用：有几条没看过（点开那一封才算看过） */
export const newsUnread = (api) => { if (!api.user) return 0; const s = seen(api); return NEWS.filter((n) => !s.has(n.id)).length; };

/* 一条公告一行（信封、标题、日期），点开看全文。首页和信箱共用；没登录也能看，只是不记「看过了」。onRead：看完一封，刷新红点 */
export function newsRow(api, n, onRead) {
  const b = h("button", { class: "news-row" + (!api.user || seen(api).has(n.id) ? "" : " unread") },
    h("span", { class: "news-env", text: "✉" }), h("span", { class: "news-title", text: n.title }), h("span", { class: "news-date muted", text: n.t }));
  b.addEventListener("click", () => {
    if (api.user) { markRead(api, n.id); b.classList.remove("unread"); onRead && onRead(); }
    let close = null;
    close = modal(h("h3", { text: n.title }), h("small", { class: "muted" }, "站长公告 · " + n.t),
      h("ul", { class: "news-body" }, ...n.body.map((l) => h("li", { text: l }))),
      h("button", { class: "btn", onclick: () => close && close() }, "关闭"));
  });
  return b;
}

/* 信箱里的公告：全部都留着，看过了也不删 */
export function newsLetters(api, onRead) {
  if (!api.user || !NEWS.length) return null;
  return h("section", { class: "card lore-letter news-box" }, h("h3", {}, "站长公告"), h("div", { class: "news-rows" }, ...NEWS.map((n) => newsRow(api, n, onRead))));
}
