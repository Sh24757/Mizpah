/* 元旦活动（2026-12-30，站长要的）：1 月 1 日登录、打一局《不死长夜》，各送几个曙光。整个活动都在这一个文件里，明年再办改 DAY、KEY 就行。
   存在玩家存档的 ny27 = { l 那天登录过, k 那天打倒几只, gl gp 领过了 }，只有 api.editPlayer 能改（跟任务一样），所以连点、两台设备同时领都只给一次。
   只会从没有变成有、不会变回去：别的标签页拿着旧存档保存，也盖不掉「领过了」。
   几点算 1 月 1 日：跟每日任务一样，看玩家自己的时间。那天做到了、忘了领的，1 月 3 日以前都还能领。
   这里做成跟任务一样的几行，quests.js 把它们排在任务里：红点、一起领、打完一局当场领都是现成的。 */
import { tune } from "./tune.js?v=1798606078";
import { DAWN } from "./characters.js?v=1798606078";
import { h } from "./util.js?v=1798606078";

export const NY_KEY = "ny27", NY_KILL = 50; /* 打倒几只算打了一局 */
const DAY = "2027-1-1", SHOW = Date.UTC(2026, 11, 30), END = Date.UTC(2027, 0, 3); /* 12 月 30 日开始预告，1 月 3 日是最后一天 */
export const NY_GIFT = tune("gem.newyear", { login: 2, play: 3 }); /* 各送几个，站长能在网页上改 */

const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const numOf = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
export const nyToday = (at = Date.now()) => dayOf(at) === DAY;
const open = () => { const n = numOf(Date.now()); return n >= SHOW && n <= END; }, soon = () => numOf(Date.now()) < Date.UTC(2027, 0, 1);
const pack = (v) => ({ [NY_KEY]: Object.fromEntries(Object.entries(v).filter((x) => x[1])) }); /* 只存有的：没领过就不写 0，免得旧网页拿着旧存档一合并，把「领过了」盖回 0 */
const clean = (p) => { const v = (p && p[NY_KEY]) || {}; return { l: v.l ? 1 : 0, k: Number.isSafeInteger(v.k) && v.k > 0 ? v.k : 0, gl: v.gl ? 1 : 0, gp: v.gp ? 1 : 0 }; };

/* 那天登录过没有：没记就记上。返回要存的那一格，不用存就返回 null */
export const nyLogin = (p) => { const v = clean(p); return nyToday() && !v.l ? pack({ ...v, l: 1 }) : null; };
/* 一局的计数：那天打的才算。t 是 quests.js 的计数（只要打倒几只），at 什么时候打的 */
export const nyTally = (p, t, at) => { const v = clean(p); return nyToday(at) && t && t.kill > 0 && !v.gp ? pack({ ...v, l: 1, k: Math.min(9999, v.k + t.kill) }) : {}; };
/* 领了哪一个（id 是下面那两行的 key） */
export const nyTake = (p, key) => pack({ ...clean(p), [key]: 1 });

/* 活动的两行，样子跟任务一样。活动没开、过了 1 月 3 日就没有 */
export function nyList(p) {
  if (!open()) return [];
  const v = clean(p), row = (key, ch, t, tip, have, need, dawn) => { const done = have >= need, got = !!v[key]; return { id: "e:" + key, key, ev: true, ch, t, tip, have: Math.min(have, need), need, dawn, gem: 0, done, got, ready: done && !got && !soon(), to: key === "gp" && !soon() ? "game" : "" }; };
  return [row("gl", "元", "1 月 1 日登录", "", v.l, 1, NY_GIFT.login), row("gp", "旦", "1 月 1 日打一局《不死长夜》", `打倒 ${NY_KILL} 只怪就算`, v.k, NY_KILL, NY_GIFT.play)].filter((t) => t.dawn > 0);
}
/* 标题下面那句 */
export const nySay = () => (soon() ? "1 月 1 日开始，只有这一天。" : nyToday() ? "只有今天，过了 0 点就没了。" : "活动过了。那天做到、还没领的，到 1 月 3 日都能领。");
/* 曙光窗口里多说一句；活动没开就没有 */
export const nyDawn = () => (open() && !(numOf(Date.now()) > Date.UTC(2027, 0, 1)) ? `元旦活动：1 月 1 日登录送 ${DAWN.icon}${NY_GIFT.login}，打一局《不死长夜》再送 ${DAWN.icon}${NY_GIFT.play}。` : "");
export const nyHead = () => h("div", { class: "q-sec ny-head" }, h("h3", { text: "元旦快乐" }), h("span", { class: "muted", text: nySay() }));
