// 任务（2026-12-27，站长要的）：每天四个，0 点换一批；长期的一直攒，做完一档领一档。
// 存在玩家存档里：p.quest = { day 这批每日任务是哪天的, n 今天的计数, got 今天领过的, all 一直累计的, lv 每个长期任务领到第几档 }，只有 api.editPlayer 能改它。
// 计数从哪来：① 不死长夜一局的：game.js 的 tally() → run-gems.js，跟源晶记在同一笔里，断网、网页突然关掉都不会丢，也不会算两遍；
//   ② 小游戏一局完了报一次（miniDone）；③ 熟练度、上线天数直接看存档（下面的 VAL），不另外记。
// 奖励只给源晶和皮肤。曙光只能打通十夜拿（站长定的），别在这里发。唯一的例外是元旦活动（newyear.js，站长要的）：只有 1 月 1 日那天有。
// 加一个任务：每日的写进 SETS 对应那一格，长期的写进 LONG；要数新东西，就在 DAY / ALL 里加名字，再让 tally() 或者 miniDone 报上来。
import { tune, byId } from "./tune.js?v=1798764573";
import { nyList, nyLogin, nyTally, nyTake, nyHead } from "./newyear.js?v=1798764573";
import { CHARACTERS, CURRENCY, DAWN, wan } from "./characters.js?v=1798764573";
import { SKIN_INFO, gotSkin, setSkin, skinOf } from "./skins.js?v=1798764573";
import { today } from "./progress.js?v=1798764573";
import { h, toast } from "./util.js?v=1798764573";
import { sfx } from "./sfx.js?v=1798764573";

/* ==================== 任务清单 ==================== */
/* 每日：四格，每格从自己那组里轮着出，同一天所有人都一样，隔天一定不同。
   k 数什么，n 要多少，gem 给多少源晶，ch 小方格里的字，s 首页上的短名字，t 写成一句，tip 怎么做，to 去哪做（默认不死长夜） */
const SETS = [
  [{ k: "kill", n: 300, gem: 500, ch: "斩", s: "打怪", t: "打倒 300 只怪" },
    { k: "night", n: 2, gem: 500, ch: "夜", s: "守夜", t: "撑过 2 夜" },
    { k: "talent", n: 8, gem: 500, ch: "赋", s: "拿天赋", t: "拿 8 个天赋" }],
  [{ k: "elite", n: 3, gem: 500, ch: "精", s: "打精英", t: "打倒 3 只精英", tip: "每次怪潮最后都跟着一只" },
    { k: "streak", n: 30, gem: 500, ch: "连", s: "连杀", t: "一口气连杀 30 只", tip: "两只之间别隔超过 3 秒" },
    { k: "combo", n: 40, gem: 500, ch: "击", s: "连击", t: "打出 40 连击", tip: "挨打会断，停手太久也会断" }],
  [{ k: "ult", n: 15, gem: 300, ch: "招", s: "放大招", t: "放 15 次大招" },
    { k: "dodge", n: 5, gem: 300, ch: "闪", s: "完美闪避", t: "完美闪避 5 次", tip: "敌人头上冒「!」的时候闪" },
    { k: "prop", n: 10, gem: 300, ch: "敲", s: "敲敲打打", t: "用 10 次街上的东西", tip: "敲大钟、点火盆、砸箱子都算" }],
  [{ k: "mini", n: 2, gem: 200, ch: "玩", s: "小游戏", t: "玩 2 局小游戏", tip: "哪个都行，要有分数", to: "mini" },
    { k: "glide", n: 600, gem: 200, ch: "翔", s: "星夜滑翔", t: "星夜滑翔一局拿 600 分", to: "mini-glide" },
    { k: "snake", n: 150, gem: 200, ch: "蛇", s: "源质蛇", t: "源质蛇一局拿 150 分", to: "mini-snake" },
    { k: "topdown", n: 300, gem: 200, ch: "月", s: "月下残影", t: "月下残影一局拿 300 分", to: "mini-topdown" },
    { k: "memory", n: 1, gem: 200, ch: "书", s: "星之书", t: "翻完一次星之书", to: "mini-memory" }]
];
const BONUS = { gem: 500 }; /* 四个全做完再给 */

/* 长期：steps 一档一档 [要多少, 给多少源晶, 给哪款皮肤]，say 写成一句（n = 这一档要多少）。big：单独一张大卡片 */
const num = (n) => (n >= 10000 ? n / 10000 + " 万" : n + " ");
const LONG = [
  { id: "aurora", k: "win", ch: "晓", big: true, name: "五次天亮", steps: [[5, 0, "lenie:aurora"]], say: (n) => `打完 ${n} 次十夜` },
  { id: "kill", k: "kill", ch: "斩", steps: [[1000, 1000], [5000, 3000], [20000, 10000], [100000, 30000]], say: (n) => `打倒 ${num(n)}只怪` },
  { id: "night", k: "night", ch: "夜", steps: [[10, 1000], [50, 3000], [200, 10000], [500, 30000]], say: (n) => `撑过 ${n} 夜` },
  { id: "elite", k: "elite", ch: "精", steps: [[30, 1000], [150, 3000], [600, 10000], [2000, 30000]], say: (n) => `打倒 ${n} 只精英` },
  { id: "boss", k: "boss", ch: "首", steps: [[2, 1000], [10, 3000], [40, 10000], [100, 30000]], say: (n) => `打倒首领 ${n} 次`, tip: "十夜里的长夜之影、伪源" },
  { id: "hard", k: "hard", ch: "困", steps: [[1, 10000]], say: () => "打完一次困难的十夜" },
  { id: "abyss", k: "abyss", ch: "弃", steps: [[1, 30000]], say: () => "打完一次归弃的十夜" },
  { id: "streak", k: "streak", ch: "连", steps: [[50, 1000], [100, 3000], [200, 10000]], say: (n) => `一口气连杀 ${n} 只`, tip: "两只之间别隔超过 3 秒" },
  { id: "mas", k: "mas", ch: "练", steps: [[1, 3000], [3, 8000], [6, 20000], [10, 40000]], say: (n) => `${n} 个角色熟练度满级` },
  { id: "daily", k: "daily", ch: "勤", steps: [[10, 1000], [50, 3000], [200, 10000], [600, 30000]], say: (n) => `做完 ${n} 个每日任务`, to: "" },
  { id: "mini", k: "mini", ch: "玩", steps: [[10, 500], [50, 2000], [200, 6000]], say: (n) => `玩 ${n} 局小游戏`, to: "mini" },
  { id: "login", k: "login", ch: "来", steps: [[7, 1000], [30, 3000], [100, 10000], [365, 30000]], say: (n) => `上线 ${n} 天`, tip: "不用连着", to: "" }
];
/* 每周：周一 0 点换新的。进度 = 一直累计的（quest.all）减去这周开头是多少（week.b），所以不用另外计数。daily 是领过的每日任务 */
const WEEK = [
  { k: "daily", n: 16, gem: 3000, ch: "勤", t: "做完 16 个每日任务", tip: "领了才算，一天最多四个", to: "" },
  { k: "night", n: 12, gem: 3000, ch: "夜", t: "这周撑过 12 夜" },
  { k: "kill", n: 1500, gem: 2000, ch: "斩", t: "这周打倒 1500 只怪" },
  { k: "mini", n: 8, gem: 1000, ch: "玩", t: "这周玩 8 局小游戏", tip: "哪个都行，要有分数", to: "mini" }
];
/* 给多少源晶站长能在网页上改（要做到多少不能，跟任务的字、存档里的进度绑在一起） */
tune("gem.quest", byId(SETS.flat(), "k"), { only: /\.gem$/ });
tune("gem.quest.all", BONUS);
tune("gem.week", byId(WEEK, "k"), { only: /\.gem$/ });
tune("gem.goal", byId(LONG), { only: /\.steps\.\d+\.1$/ });
/* 编辑页列清单用：[代号, 写成一句] / [代号, 第几档, 写成一句]，只给源晶的那些 */
export const GEM_DAY = SETS.flat().map((t) => [t.k, t.t]);
export const GEM_WEEK = WEEK.map((t) => [t.k, t.t]);
export const GEM_GOAL = () => LONG.flatMap((q) => q.steps.map((s, i) => [q.id, i, q.say(s[0]), s[2]])).filter((x) => !x[3]);
/* 直接看存档的，不另外记 */
const VAL = { mas: (p) => Object.values(p.mastery || {}).filter((m) => m && m.lv >= 10).length, login: (p) => p.loginDays || 0 };

const DAY = ["kill", "night", "talent", "elite", "streak", "combo", "ult", "dodge", "prop", "mini", "glide", "snake", "topdown", "memory"];
const ALL = ["kill", "night", "elite", "boss", "win", "hard", "abyss", "streak", "mini", "daily"];
const TOP = new Set(["streak", "combo", "glide", "snake", "topdown"]); /* 这几样记的是最多一次多少，不是加起来 */

/* ==================== 算账（全是不碰存档的小函数） ==================== */
const dayNo = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; /* 第几天，跟时区无关 */
const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const pickDay = (day) => { const d = dayNo(day); return [SETS[0][d % 3], SETS[1][(d + Math.floor(d / 3)) % 3], SETS[2][(2 * d + 2 * Math.floor(d / 9)) % 3], SETS[3][d % SETS[3].length]]; };
const int = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0), blank = (keys, o = {}) => Object.fromEntries(keys.map((k) => [k, int(o && o[k])]));

/* 存档里的任务，缺的补上 0。任务系统出来以前就通关过的，先算一次天亮 */
function norm(p) {
  const q = (p && p.quest) || {}, all = blank(ALL, q.all); if (!q.all && p && p.cleared) all.win = 1;
  return { day: typeof q.day === "string" ? q.day : "", n: blank(DAY, q.n), got: Array.isArray(q.got) ? q.got : [], all, lv: { ...(q.lv || {}) } };
}
/* 今天是哪天。存档比这台设备早一天翻篇（别的设备有时差）：照存档的来，免得两边来回换 */
const nowDay = (d) => { const t = today(); return d && dayNo(d) - dayNo(t) === 1 ? d : t; };
/* 过了 0 点换一批。昨天做完没领的，折成源晶直接给（owe） */
function roll(q) {
  const day = nowDay(q.day); if (q.day === day) return { q, owe: 0 };
  const left = q.day ? dayList(q).filter((t) => t.ready) : [];
  return { q: { ...q, day, n: blank(DAY), got: [], all: { ...q.all, daily: q.all.daily + left.filter((t) => !t.all).length } }, owe: left.reduce((a, t) => a + t.gem, 0) };
}
/* 每个任务现在怎么样：have / need 进度，done 够了，got 领过了，ready 能领 */
function dayList(q) {
  const L = pickDay(q.day).map((t) => { const have = q.n[t.k], done = have >= t.n, got = q.got.includes(t.k); return { to: "game", ...t, id: "d:" + t.k, key: t.k, day: true, need: t.n, have, done, got, ready: done && !got }; });
  const have = L.filter((t) => t.done).length, got = q.got.includes("all"), done = have >= L.length;
  return [...L, { id: "d:all", key: "all", day: true, all: true, to: "", ch: "齐", t: "今天的四个全做完", gem: BONUS.gem, need: L.length, have, done, got, ready: done && !got }];
}
/* 这周的存档 p.week = { id 周一是哪天, b 这周开头累计到多少, got 领过的 }。换周：照 q.all 重新记开头，上周做完没领的折成源晶（owe） */
const pad = (n) => String(n).padStart(2, "0"), monday = (d = new Date()) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); return `${m.getFullYear()}-${pad(m.getMonth() + 1)}-${pad(m.getDate())}`; };
const WK = WEEK.map((t) => t.k), weekRows = (w, q) => WEEK.map((t) => { const have = Math.max(0, q.all[t.k] - w.b[t.k]), done = have >= t.n, got = w.got.includes(t.k); return { to: "game", ...t, id: "w:" + t.k, key: t.k, week: true, need: t.n, have, done, got, ready: done && !got }; });
function weekOf(p, q) {
  const w = p && p.week, has = !!(w && /^\d{4}-\d\d-\d\d$/.test(w.id)), mine = monday(), old = has ? { id: w.id, b: blank(WK, w.b), got: Array.isArray(w.got) ? w.got : [] } : null;
  if (has && (w.id === mine || dayNo(w.id) - dayNo(mine) === 7)) return { w: old, owe: 0, fresh: false }; /* 早一周：别的设备有时差，已经翻过去了，照存档的来 */
  return { w: { id: mine, b: blank(WK, q.all), got: [] }, owe: old ? weekRows(old, q).filter((t) => t.ready).reduce((a, t) => a + t.gem, 0) : 0, fresh: true };
}
const longList = (p, q) => LONG.map((t) => {
  const have = VAL[t.k] ? VAL[t.k](p) : q.all[t.k], lv = Math.min(int(q.lv[t.id]), t.steps.length), got = lv >= t.steps.length, [need, gem, skin] = t.steps[got ? lv - 1 : lv], done = got || have >= need;
  return { to: "game", ...t, id: "l:" + t.id, key: t.id, lv, need, gem, skin, t: t.say(need), have, done, got, ready: done && !got };
});
const flat = (p) => { const q = roll(norm(p)).q; return [...nyList(p), ...dayList(q), ...weekRows(weekOf(p, q).w, q), ...longList(p, q)]; };

/* 把一局的计数加进存档。at：什么时候打的（昨天打的今天才补上，就记在昨天那批里）。返回 { quest 新的任务存档, week 这周的, owe 昨天、上周没领的 } */
export function addTally(p, t, at = Date.now()) {
  let q = norm(p); const on = dayOf(at), when = on === today() ? nowDay(q.day) : on;
  const add = (o, keys) => { const r = { ...o }; for (const k of keys) if (t[k] > 0) r[k] = TOP.has(k) ? Math.max(r[k], t[k]) : r[k] + t[k]; return r; };
  const early = q.day === when; if (early) q = { ...q, n: add(q.n, DAY) };
  const r = roll(q); q = r.q; if (!early && q.day === when) q = { ...q, n: add(q.n, DAY) };
  const W = weekOf(p, q); /* 先换周再加这一局的，不然这一局会算进「这周开头」里 */
  return { quest: { ...q, all: add(q.all, ALL) }, week: W.w, owe: r.owe + W.owe };
}
/* 一局打到现在的计数，减掉已经存过的那部分。没有新的返回 null */
export function tallyLeft(q, paid) {
  const out = {}; for (const k in q || {}) { const old = int((paid || {})[k]), v = int(q[k]); if (v > old) out[k] = TOP.has(k) ? v : v - old; }
  return Object.keys(out).length ? out : null;
}

/* ==================== 存档 ==================== */
let P = null, API = null; /* P 最近一次读到的存档：红点、选角里的进度直接看它 */
const subs = new Set();
export const setQuests = (p) => { P = p || null; subs.forEach((f) => f()); };
export const onQuests = (f) => { subs.add(f); return () => subs.delete(f); };
export const questsReady = () => (P ? flat(P).filter((t) => t.ready).length : 0); /* 有几个能领：红点 */
const rows = () => flat(P || {});
export const lateSay = (n) => { if (n > 0) setTimeout(() => toast(`之前做完没领的任务，◆ ${n} ${CURRENCY.name}已经存进账号`, 4000), 2800); };

/* 登录、进任务页时读一遍 */
export async function loadQuests(api) {
  API = api; if (!api.user) { setQuests(null); return null; }
  const uid = api.user.uid;
  try {
    await flush(api).catch(() => {}); let p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }, owe = 0;
    const due = (c) => { const r = roll(norm(c)), W = weekOf(c, r.q); return { r, W, owe: r.owe + W.owe, ny: nyLogin(c) }; }, d0 = due(p);
    if (d0.owe || d0.ny || d0.W.fresh) { p = await api.editPlayer((c) => { const d = due(c); owe = d.owe; return owe || d.ny || d.W.fresh ? { ...(owe ? { crystals: (c.crystals || 0) + owe } : {}), ...(owe || d.W.fresh ? { quest: d.r.q, week: d.W.w } : {}), ...d.ny } : null; }); lateSay(owe); }
    if (api.user && api.user.uid === uid) setQuests(p);
  } catch (e) { console.warn("任务没读到", e); }
  return P;
}

/* 领奖励。id：领哪一个；不写就把能领的全领了。奖励和「领过了」记在同一笔里，连点两下、两台设备同时点都只给一次。
   返回 { gem, dawn, skins, n }，一个都没领到返回 null */
export async function claim(api, id) {
  if (!api.user) throw Error("登录后才能领");
  let got = null, owe = 0;
  const p = await api.editPlayer((c) => {
    const r = roll(norm(c)); let q = r.q; const W = weekOf(c, q); let w = W.w; owe = r.owe + W.owe; let ny = {}; got = { gem: 0, dawn: 0, skins: [], n: 0 };
    const next = () => [...nyList({ ...c, ...ny }), ...dayList(q), ...weekRows(w, q), ...longList(c, q)].find((t) => t.ready && (!id || t.id === id));
    for (let t = next(); t; t = id ? null : next()) {
      got.n++; got.gem += t.gem || 0; got.dawn += t.dawn || 0; if (t.skin) got.skins.push(t.skin);
      if (t.ev) { ny = nyTake({ ...c, ...ny }, t.key); continue; }
      if (t.week) { w = { ...w, got: [...w.got, t.key] }; continue; }
      q = t.day ? { ...q, got: [...q.got, t.key], all: { ...q.all, daily: q.all.daily + (t.all ? 0 : 1) } } : { ...q, lv: { ...q.lv, [t.key]: t.lv + 1 } };
    }
    if (!got.n && !owe) return null;
    return { crystals: (c.crystals || 0) + got.gem + owe, quest: q, week: w, ...(got.dawn ? { ...ny, dawn: (c.dawn || 0) + got.dawn } : {}), ...(got.skins.length ? { skins: [...new Set([...(Array.isArray(c.skins) ? c.skins : []), ...got.skins])] } : {}) };
  });
  got.skins.forEach(gotSkin); setQuests(p); lateSay(owe);
  return got.n ? got : null;
}
export const claimNow = (id) => claim(API, id); /* 选角界面手里没有 api */
const skinName = (k) => { const [id, s] = k.split(":"), c = CHARACTERS.find((x) => x.id === id); return `皮肤「${SKIN_INFO[s].name} · ${c.name}」`; };
export const gotText = (g) => (g.gem || g.dawn ? "领到 " : "领到") + [g.dawn ? `${DAWN.icon} ${g.dawn} ${DAWN.name}` : "", g.gem ? `${CURRENCY.icon} ${g.gem} ${CURRENCY.name}` : "", ...g.skins.map(skinName)].filter(Boolean).join("、");
/* 点了领取：领、响一声、说领到了什么。done(领到的东西)：外面刷新钱包用 */
async function take(api, id, btn, done) {
  if (btn.disabled) return; btn.disabled = true;
  try { const g = await claim(api, id); if (g) { sfx.bless(); toast(gotText(g), 3200); done && done(g, P); } }
  catch (e) { btn.disabled = false; toast("没领上：" + (api.errText ? api.errText(e) : e)); }
}

/* 小游戏一局完了：先记在本机，存进账号了才擦掉。没网就等下次 */
const WAIT = "msj_quest_wait"; let mem = [], line = Promise.resolve();
const waiting = () => { try { const L = JSON.parse(localStorage.getItem(WAIT) || "[]"); if (Array.isArray(L)) return L; } catch (_) {} return mem; };
const keep = (L) => { mem = L; try { L.length ? localStorage.setItem(WAIT, JSON.stringify(L)) : localStorage.removeItem(WAIT); } catch (_) {} };
export function miniDone(api, id, score) {
  if (!api || !api.user || !(score > 0)) return;
  keep([...waiting(), { id: Math.random().toString(36).slice(2), u: api.user.uid, t: Date.now(), q: { mini: 1, [id]: id === "memory" ? 1 : Math.round(score) } }].slice(-40));
  flush(api).catch((e) => console.warn("小游戏的任务没存上，下次再补", e));
}
function flush(api) {
  const go = async () => {
    const L = waiting().filter((x) => api.user && x.u === api.user.uid); if (!L.length) return;
    let was = null, owe = 0;
    const p = await api.editPlayer((c) => { was = c; owe = 0; let q = c; for (const x of L) { const r = addTally(q, x.q || {}, x.t); q = { ...q, quest: r.quest, week: r.week }; owe += r.owe; } return { crystals: (c.crystals || 0) + owe, quest: q.quest, week: q.week }; });
    keep(waiting().filter((x) => !L.some((y) => y.id === x.id))); setQuests(p); lateSay(owe);
    const say = doneText(was, p); if (say) toast(say, 3600);
  };
  const run = line.then(go, go); line = run.catch(() => {}); return run;
}
/* 这一下多做完了哪几个，写成一句；没有返回空 */
export function doneText(was, now) {
  const old = new Set(flat(was).filter((t) => t.ready).map((t) => t.id)), L = flat(now).filter((t) => t.ready && !old.has(t.id));
  return L.length ? `任务做完了：${L.slice(0, 3).map((t) => t.t).join("、")}${L.length > 3 ? ` 等 ${L.length} 个` : ""}。去「任务」领` : "";
}

const withRun = (live) => { if (!live) return P; const { quest, week } = addTally(P, live); return { ...P, quest, week }; }; /* 算上这一局还没存的 */
/* 打的时候看着：这一局加上去，哪几个刚做完。live：这一局还没存的计数（run-gems.js 的 peekRun） */
export function questWatch() {
  let seen = null;
  return (live) => {
    if (!P) return [];
    const L = flat(withRun(live)).filter((t) => t.ready), out = seen ? L.filter((t) => !seen.has(t.id)) : [];
    seen ||= new Set(); L.forEach((t) => seen.add(t.id)); return out;
  };
}

/* ==================== 画 ==================== */
const prize = (t) => h("span", { class: "q-gem" + (t.skin ? " skin" : t.dawn ? " dawn" : ""), text: t.dawn ? `${DAWN.icon} ${t.dawn}` : t.skin ? "皮肤「" + SKIN_INFO[t.skin.split(":")[1]].name + "」" : `${CURRENCY.icon} ${wan(t.gem)}` });
const barOf = (t) => h("span", { class: "q-bar" }, h("i", { style: `width:${Math.min(100, (t.have / t.need) * 100)}%` }));
const score = (t) => `${wan(Math.min(t.have, t.need))} / ${wan(t.need)}`;
const link = (t) => (t.to ? h("a", { class: "btn small ghost", href: "#" + t.to }, "去做") : null);

/* 五个小太阳：天亮过几次 */
const SUN = '<svg viewBox="0 0 40 40" aria-hidden="true"><g class="s"><circle cx="20" cy="24" r="8"/><path d="M20 8v5M8.7 12.7l3.6 3.6M31.3 12.7l-3.6 3.6M4 24h5M31 24h5"/></g><path class="m" d="M25 9a10 10 0 1 0 4 15A9 9 0 0 1 25 9z"/><path class="g" d="M5 32h30"/></svg>';
function suns(t) {
  return h("span", { class: "q-suns", role: "img", "aria-label": `${Math.min(t.have, t.need)} / ${t.need}` }, Array.from({ length: t.need }, (_, i) => { const s = h("i", { class: i < t.have ? "on" : "" }); s.innerHTML = SUN; return s; }));
}

function row(api, t, done) {
  const steps = t.steps && t.steps.length > 1 ? h("span", { class: "q-steps", title: `第 ${Math.min(t.lv + 1, t.steps.length)} 档，一共 ${t.steps.length} 档` }, t.steps.map((_, i) => h("i", { class: i < t.lv ? "on" : "" }))) : null;
  const btn = t.ready ? h("button", { class: "btn small solid", onclick: () => take(api, t.id, btn, done) }, "领取") : t.got ? h("span", { class: "q-ok", text: "✓ 已领" }) : api.user ? link(t) : null;
  return h("div", { class: "q-row" + (t.ready ? " ready" : t.got ? " got" : "") + (t.all ? " all" : "") },
    h("i", { class: "tal-ch", text: t.ch }),
    h("div", { class: "q-tx" }, h("b", {}, t.t, steps), t.tip && !t.got ? h("small", { text: t.tip }) : null, h("span", { class: "q-pg" }, barOf(t), h("em", { text: score(t) }))),
    h("div", { class: "q-end" }, prize(t), btn));
}

/* 大卡片：做任务拿皮肤。图只建一次，重画的时候不闪 */
const ART = {};
function bigCard(api, t, done) {
  const [id, k] = t.skin.split(":"), c = CHARACTERS.find((x) => x.id === id), on = t.got && skinOf(c) === k;
  ART[k] ||= h("img", { class: "q-art", src: `art/home/q-${k}.webp?v=1`, alt: `${c.name}「${SKIN_INFO[k].name}」`, width: "440", height: "553" });
  const see = h("button", { class: "btn small ghost", onclick: async () => { try { (await import("./charselect.js?v=1798764573")).openSkin(c, k, done); } catch (e) { console.error(e); toast("没打开，检查一下网络再点一次"); } } }, "看看这款皮肤");
  const act = t.ready ? h("button", { class: "btn solid", onclick: () => take(api, t.id, act, done) }, "领取皮肤")
    : t.got ? h("button", { class: "btn solid", disabled: on, onclick: () => { setSkin(c, k); toast(`${c.name}换上了「${SKIN_INFO[k].name}」`); done && done(); } }, on ? "正穿着" : "穿上")
      : api.user ? h("a", { class: "btn solid", href: "#game" }, "去打") : null;
  return h("section", { class: "q-big" + (t.ready ? " ready" : "") },
    ART[k],
    h("div", { class: "q-big-tx" }, h("small", { text: "只能做任务拿" }), h("h2", { text: t.name }),
      h("p", { text: `打完《不死长夜》整整十夜，天就亮一次。${t.need} 次天亮，换${skinName(t.skin)}。` }),
      h("p", { class: "muted", text: "不用一口气打完，一次一次攒。普通、困难、归弃都算。" }),
      suns(t), h("div", { class: "q-big-b" }, act, see)));
}

const weekText = () => { const n = 7 - ((new Date().getDay() + 6) % 7); return n > 1 ? `还剩 ${n} 天，周一换新的` : "最后一天，明天换新的"; };
const leftText = () => { const d = new Date(), m = 1440 - d.getHours() * 60 - d.getMinutes(); return `${m >= 60 ? Math.floor(m / 60) + " 小时 " : ""}${m % 60} 分后换新的`; };

/* 任务页（#quest）。返回收尾的函数 */
export function questPage(api, $view) {
  const root = h("div", { class: "quest" }); $view.append(root);
  let more = false; /* 领完的那一栏展开着没有 */
  const draw = () => {
    if (!root.isConnected) return;
    const L = rows(), big = L.find((t) => t.big), day = L.filter((t) => t.day), week = L.filter((t) => t.week), ny = L.filter((t) => t.ev), rest = L.filter((t) => !t.day && !t.big && !t.ev && !t.week), long = rest.filter((t) => !t.got).sort((a, b) => (b.ready ? 1 : 0) - (a.ready ? 1 : 0)), over = rest.filter((t) => t.got), can = L.filter((t) => t.ready);
    const all = can.length > 1 ? h("button", { class: "btn solid small", onclick: () => take(api, null, all, draw) }, `一起领（${can.length}）`) : null;
    root.replaceChildren(
      h("div", { class: "page-head q-head" }, h("h2", { text: "任务" }), all, api.user ? h("span", { class: "q-purse", text: P ? `${CURRENCY.icon} ${P.crystals || 0} ${CURRENCY.name}` : "" }) : null),
      api.user ? "" : h("p", { class: "q-login" }, api.authSettled ? "登录以后才记进度。" : "正在连接账号…", api.authSettled ? h("a", { class: "btn small solid", href: "#login", onclick: () => { try { sessionStorage.setItem("afterLogin", "#quest"); } catch (_) {} } }, "去登录") : null),
      ...(ny.length ? [nyHead(), h("div", { class: "q-list" }, ny.map((t) => row(api, t, draw)))] : []),
      bigCard(api, big, draw),
      h("div", { class: "q-sec" }, h("h3", { text: "每日任务" }), h("span", { class: "muted q-left", text: leftText() })), h("div", { class: "q-list" }, day.map((t) => row(api, t, draw))),
      h("div", { class: "q-sec" }, h("h3", { text: "每周任务" }), h("span", { class: "muted", text: weekText() })), h("div", { class: "q-list" }, week.map((t) => row(api, t, draw))),
      h("div", { class: "q-sec" }, h("h3", { text: "长期任务" }), h("span", { class: "muted", text: "一直攒着，不会清掉" })), h("div", { class: "q-list" }, long.map((t) => row(api, t, draw))),
      over.length ? h("details", { class: "q-over-all", open: more, ontoggle: (e) => { more = e.target.open; } }, h("summary", { text: `全部领完的 ${over.length} 个` }), h("div", { class: "q-list" }, over.map((t) => row(api, t, draw)))) : "");
  };
  draw(); const off = onQuests(draw); loadQuests(api).then(draw);
  let day = today(); const clock = setInterval(() => { if (day !== today()) { day = today(); loadQuests(api); } else { const s = root.querySelector(".q-left"); if (s) s.textContent = leftText(); } }, 20000); /* 开着页面过了 0 点：换新的一批 */
  return () => { off(); clearInterval(clock); };
}

/* 首页：元旦活动那张，排在签到上面。活动没开就空着。onGem(最新的存档) 刷新首页上的钱包 */
export function newYearCard(api, onGem) {
  const box = h("section", { class: "daily ny-home" }); box.hidden = true;
  const draw = () => {
    const L = P ? nyList(P) : []; box.hidden = !L.length || L.every((t) => t.got); if (box.hidden) return;
    box.replaceChildren(nyHead(), h("div", { class: "q-list" }, L.map((t) => row(api, t, (g, p) => { onGem && onGem(p); draw(); }))));
  };
  draw(); let on = false; const off = onQuests(() => { if (box.isConnected) on = true; else if (on) return off(); draw(); }); return box;
}

/* 首页：签到卡下面那张，今天的四个 + 一起领。onGem(最新的存档) 刷新首页上的钱包 */
export function questCard(api, onGem) {
  const box = h("section", { class: "daily q-home" }, h("div", { class: "muted", text: "任务读取中…" }));
  const draw = () => {
    if (!P) return;
    const L = rows(), day = L.filter((t) => t.day && !t.all), can = L.filter((t) => t.ready), gem = can.reduce((a, t) => a + (t.gem || 0), 0), light = can.reduce((a, t) => a + (t.dawn || 0), 0), big = L.find((t) => t.big);
    const btn = can.length ? h("button", { class: "btn solid daily-btn", onclick: () => take(api, null, btn, (g, p) => { onGem && onGem(p); draw(); }) }, "领取 " + [light ? DAWN.icon + " " + light : "", gem ? CURRENCY.icon + " " + gem : "", can.some((t) => t.skin) ? "皮肤" : ""].filter(Boolean).join(" 和 ")) : null;
    box.replaceChildren(
      h("div", { class: "daily-head" }, h("b", { text: "每日任务" }), h("a", { href: "#quest" }, "全部任务 ›")),
      h("div", { class: "q-cells" }, day.map((t) => h("a", { class: "q-cell" + (t.got ? " got" : t.done ? " ready" : ""), href: "#quest", title: t.t }, h("i", { class: "tal-ch", text: t.ch }), h("b", { text: t.s }), t.done ? h("i", { class: "q-tick", "aria-hidden": "true", text: "✓" }) : null, h("em", { text: t.got ? "已领" : t.done ? "做完了" : score(t) }), barOf(t)))),
      btn, big.got ? "" : h("a", { class: "q-line", href: "#quest" }, suns(big), h("span", { text: big.ready ? `${big.name}：${skinName(big.skin)}可以领了` : `${big.name}：打完 ${big.need} 次十夜，换${prize(big).textContent}` }), h("i", { text: "›" })));
  };
  if (P) draw(); const off = onQuests(() => (box.isConnected ? draw() : off()));
  loadQuests(api).then((p) => (p ? draw() : box.remove()));
  return box;
}

/* 打完一局：做完的当场就能领；天亮过几次也在这里亮一下。was：打之前的存档。没什么可说的返回 null */
export function questOver(api, was, onGem) {
  if (!P || !was) return null;
  const old = flat(was).find((t) => t.big), L = flat(P).filter((t) => t.ready || (t.big && !t.got && t.have > old.have)).sort((a, b) => (b.big ? 1 : 0) - (a.big ? 1 : 0)); if (!L.length) return null;
  return h("div", { class: "q-over" }, h("b", { class: "q-over-h", text: "任务" }), h("div", { class: "q-two" }, L.slice(0, 6).map((t) => {
    const btn = t.ready ? h("button", { class: "btn small solid", onclick: () => take(api, t.id, btn, (g, p) => { btn.replaceWith(h("span", { class: "q-ok", text: "✓ 已领" })); onGem && onGem(p); }) }, "领取") : null;
    return h("div", { class: "q-mini" + (t.ready ? " ready" : "") }, h("i", { class: "tal-ch", text: t.ch }), h("span", { class: "q-mini-t" }, t.big ? t.name : t.t, t.big ? suns(t) : null), prize(t), btn);
  })), L.length > 6 ? h("small", { class: "muted", text: `还有 ${L.length - 6} 个，去任务页领。` }) : null);
}
/* 暂停：今天的四个打到哪了（算上这一局的） */
export function questPause(live) {
  if (!P) return null;
  const L = flat(withRun(live)).filter((t) => t.day && !t.all);
  return h("div", { class: "q-over q-pause" }, h("b", { class: "q-over-h", text: "今天的任务" }), h("div", { class: "q-two" }, L.map((t) => h("div", { class: "q-mini" + (t.done ? " ready" : "") }, h("i", { class: "tal-ch", text: t.ch }), h("span", { class: "q-mini-t", text: t.t }), h("em", { text: t.got ? "✓ 已领" : t.done ? "✓ 做完了" : score(t) })))));
}

/* 皮肤页用：这款做任务拿的皮肤做到哪了。{ have, need, ready, say 一句话 } */
export function skinQuest(key) {
  const t = rows().find((x) => x.skin === key); if (!t) return null;
  return { id: t.id, have: Math.min(t.have, t.need), need: t.need, ready: t.ready, say: `做任务拿：打完《不死长夜》整整十夜，一共 ${t.need} 次，可以一次一次攒，普通、困难、归弃都算。` };
}
/* 忧灵用：今天的任务、天亮过几次，写成几句 */
export function questSay() {
  if (!P) return "";
  const L = rows(), day = L.filter((t) => t.day && !t.all), big = L.find((t) => t.big), can = L.filter((t) => t.ready).length;
  return `今天是${day.map((t) => `「${t.t}」${t.got ? "（领了）" : t.done ? "（做完了）" : `（${score(t)}）`}`).join("、")}。${big.got ? "" : `「${big.name}」${Math.min(big.have, big.need)}/${big.need}。`}${can ? `有 ${can} 个可以领了。` : ""}`;
}
/* 数字都从这里拿，别处的说明文字不用另外记 */
export const QUEST_INFO = { perDay: SETS.length, get dayMost() { return SETS.reduce((a, g) => a + Math.max(...g.map((t) => t.gem)), BONUS.gem); }, dawns: LONG[0].steps[0][0] }; /* 一天几个、全做完一共多少源晶（同一格里给的都一样）、「极光」要几次天亮 */
