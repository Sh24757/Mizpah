// 养成第 1 步：账号等级 + 角色熟练度（修行）
// 存在玩家存档里：p.lv / p.xp（账号），p.mastery = { 角色id: { lv, xp, n } }，p.dayKey / p.dayN（今天打了几局，前 3 局双倍）
// 天赋（talents.js）：通用的人人都有；职业、角色的一开始有 5 个，熟练度每升 1 级多解锁 1 个，10 级全开。只在不死长夜生效
import { tune } from "./tune.js?v=1798648551";
import { h, toast, modal } from "./util.js?v=1798648551";
import { GENERIC, COMBOS, CLASS_OF, classOf, ownOf, poolOf, descOf } from "./talents.js?v=1798648551";
import { CHARACTERS, CURRENCY } from "./characters.js?v=1798648551";

export const ACC_MAX = 50, MAS_MAX = 10, DAILY_DOUBLE = 3;
// 账号：升到下一级要的经验，越往后越多
export const accNeed = (lv) => 100 + 40 * (lv - 1);
// 账号升级奖励：前期多、越往后越少（Lv2 给 500，每级少 30，最少 50）
export const accReward = (lv) => Math.max(50, 500 - 30 * (lv - 2));
// 熟练度：升到下一级要的经验
export const masNeed = (lv) => 120 * lv;
const MAS_TOTAL = (() => { let t = 0; for (let l = 1; l < 10; l++) t += 120 * l; return t; })(); // 满级要的总经验 5400
/* 熟练分：这个角色一共攒了多少熟练度经验（满级 = 5400，之后继续涨）。只有满 10 级的角色上排行榜 */
export const masPts = (m) => { if (!m) return 0; let t = 0; for (let l = 1; l < (m.lv || 1); l++) t += masNeed(l); return t + (m.xp || 0); };
async function submitBoard(api, mastery) {
  if (!api.submitMastery) return;
  const h = {}; let total = 0;
  for (const [id, m] of Object.entries(mastery || {})) if ((m.lv || 1) >= MAS_MAX) { h[id] = masPts(m); total += h[id]; }
  if (total > 0) api.submitMastery(h, total).catch((e) => console.warn("熟练度排行没存上", e));
}
/* 排行榜：熟练度（全部 / 每个角色）+ 不死长夜分数。page=true 是单独一页（#rank），否则是弹窗 */
export function boardView(api, hero) {
  const box = h("div", { class: "pg" }), tabs = h("div", { class: "seg board-tabs" });
  const TABS = [["all", "熟练度 · 全部"], ...CHARACTERS.filter((c) => !c.hidden).map((c) => [c.id, c.name]), ["night", "不死长夜分数"], ["glide", "星夜滑翔 · 本周"]];
  const load = async (id) => {
    tabs.replaceChildren(...TABS.map(([k, n]) => h("button", { class: k === id ? "on" : "", onclick: () => load(k) }, n)));
    box.replaceChildren(h("p", { class: "muted", text: "读取中…" }));
    try {
      let rows, note;
      if (id === "night") { rows = (await api.topScores()).map((r) => ({ uid: r.uid, name: r.name || "旅人", pts: r.score, sub: r.wave ? `第 ${r.wave} 夜` : "" })); note = "不死长夜单局最高分。"; }
      else if (id === "glide") { rows = await api.topGlide(); note = "星夜滑翔这一周的单局最高分，每周一 0 点（美东时间）重新开始。登录后玩才记。"; }
      else { const hero = id === "all" ? null : id; rows = await api.topMastery(hero); note = hero ? `${CHARACTERS.find((c) => c.id === hero).name}：熟练度满 10 级才上榜，按熟练分（总共攒的熟练度经验，满级 ${MAS_TOTAL}）排。` : "每个人所有满 10 级角色的熟练分加起来。"; }
      box.replaceChildren(h("small", { class: "muted", text: note }),
        rows.length ? h("ol", { class: "board rank-list" }, rows.map((r, i) => h("li", { class: (api.user && r.uid === api.user.uid ? "me " : "") + (i < 3 ? "top" + (i + 1) : "") },
          h("span", { class: "rk", text: String(i + 1) }), h("span", { class: "nm", text: r.name }), r.sub ? h("span", { class: "muted", text: r.sub }) : "", h("b", { text: Number(r.pts).toLocaleString() }))))
          : h("p", { class: "muted", text: id === "glide" ? "这周还没有人上榜，去滑一局。" : id === "night" ? "还没有人上榜。" : "还没有人上榜。熟练度练满 10 级就能上。" }));
    } catch (e) { box.replaceChildren(h("p", { class: "muted", text: "排行榜读不出来，稍后再试。" })); }
  };
  load(hero || "all");
  return h("div", {}, tabs, box);
}
export function openBoard(api, hero) {
  const close = modal(h("div", {}, h("h2", { text: "排行榜" }), boardView(api, hero)), h("button", { class: "btn small", onclick: () => close() }, "关闭"));
}
export function rankPage(api, $view) {
  $view.append(h("div", { class: "rank-page" }, h("h1", { text: "排行榜" }),
    h("p", { class: "muted", text: "熟练度满 10 级的角色会上榜（全部榜 + 每个角色一个榜），还有不死长夜的最高分、星夜滑翔的本周最高分。以后会加更多榜。" }), boardView(api)));
}
// 熟练度称号（到这一级解锁）和头像框颜色
export const MAS_TITLES = [[1, "初识", "#8a8fa8"], [3, "熟悉", "#b87333"], [5, "精通", "#c0c8d8"], [8, "大师", "#e8c35a"], [10, "宗师", "#ff9ad5"]];
export const masTitle = (lv) => { let t = MAS_TITLES[0]; for (const x of MAS_TITLES) if (lv >= x[0]) t = x; return { name: t[1], col: t[2] }; };

// 每种模式一局给多少经验 [赢, 输]
const XP = { bot: [40, 20], ninja: [40, 20], match: [60, 30], room: [50, 25], story: [50, 25], boss: [80, 30], brawl: [45, 20], moba: [75, 40] };
const MODE_NAME = { bot: "人机对战", ninja: "忍斗", match: "匹配", room: "好友对战", story: "闯关", boss: "伪源 Boss", brawl: "长夜乱斗", moba: "长夜争锋" };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/* 一局打完调用：给账号和这个角色加经验，存档，弹提示。chars = 这局用的角色 id（可以是数组，2v2/三人组都算），mode 见上面 XP */
// 自己的熟练度缓存：选角色界面同步读（登录后 app.js 调 loadMastery，打完一局 grantXP 会更新）
let MY_MAS = null;
export const myMastery = () => MY_MAS;
let API = null; /* 记住 api：选角色界面的熟练度条点进去看天赋用 */
export async function loadMastery(api) { API = api; try { MY_MAS = api.user ? ((await api.getPlayer()) || {}).mastery || {} : null; } catch (_) { MY_MAS = null; } return MY_MAS; }
/* 角色界面里的熟练度那一条：lvOrM = 等级数字（看别人只知道等级）或 {lv,xp,n}（自己）；api 给了就能点进天赋 */
export function masteryRow(c, lvOrM, api = typeof lvOrM === "number" ? null : API) {
  const m = typeof lvOrM === "number" ? { lv: lvOrM } : { lv: 1, xp: 0, n: 0, ...(lvOrM || {}) }, t = masTitle(m.lv), full = typeof lvOrM !== "number";
  const w = m.lv >= MAS_MAX ? 100 : full ? Math.min(100, (m.xp / masNeed(m.lv)) * 100) : (m.lv / MAS_MAX) * 100; /* 看别人：条 = 离满级多远 */
  return h(api ? "button" : "div", { class: "mas-row", style: `--fc:${t.col}`, onclick: api ? () => openTalents(api, c) : null },
    h("div", { class: "pg-row" }, h("b", { text: `熟练度 Lv ${m.lv} · ${t.name}` }), h("span", { class: "muted", text: full ? `${m.n || 0} 局${api ? " · 天赋 ›" : ""}` : "" })),
    h("div", { class: "pg-bar" }, h("i", { style: `width:${w}%;background:${t.col}` })));
}
export async function grantXP(api, { chars, mode, won, mul = 1, xp: baseXp }) { /* xp：直接给定这局的基础经验（不死长夜按撑了几夜算） */
  if (!api.user || !XP[mode]) return null;
  try {
    let gain, dbl, accUp, masUp, mastery;
    await api.editPlayer((p) => { /* 照最新的存档加，跟买东西、领奖励不会互相盖掉；可能会被叫好几遍，所以全在里面从头算 */
    const day = today(); let dayN = p.dayKey === day ? p.dayN || 0 : 0;
    dbl = dayN < DAILY_DOUBLE; dayN++;
    gain = Math.round((baseXp != null ? baseXp : XP[mode][won ? 0 : 1]) * mul * (dbl ? 2 : 1));
    // 账号
    let lv = p.lv || 1, xp = (p.xp || 0) + gain, reward = 0; accUp = [];
    while (lv < ACC_MAX && xp >= accNeed(lv)) { xp -= accNeed(lv); lv++; const r = accReward(lv); reward += r; accUp.push([lv, r]); }
    if (lv >= ACC_MAX) xp = 0;
    // 角色熟练度
    mastery = { ...(p.mastery || {}) }; masUp = [];
    for (const id of [...new Set([].concat(chars || []).filter(Boolean))]) {
      if (!CHARACTERS.some((c) => c.id === id)) continue;
      const m = { lv: 1, xp: 0, n: 0, ...(mastery[id] || {}) }; m.xp += gain; m.n++;
      while (m.lv < MAS_MAX && m.xp >= masNeed(m.lv)) { m.xp -= masNeed(m.lv); m.lv++; masUp.push([id, m.lv]); }
      /* 满 10 级以后经验继续攒，算「熟练分」上排行榜 */
      mastery[id] = m;
    }
    return { lv, xp, mastery, dayKey: day, dayN, crystals: (p.crystals || 0) + reward };
    });
    MY_MAS = mastery;
    submitBoard(api, mastery);
    const msg = [`${MODE_NAME[mode]} · 经验 +${gain}${dbl ? "（今日前 3 局双倍）" : ""}`];
    for (const [l, r] of accUp) msg.push(`账号升到 Lv ${l}！${CURRENCY.icon} +${r}`);
    for (const [id, l] of masUp) { const c = CHARACTERS.find((x) => x.id === id); const t = masTitle(l); msg.push(`${c.name} 熟练度 Lv ${l}${MAS_TITLES.some((x) => x[0] === l) ? `，解锁称号「${c.name} · ${t.name}」` : ""}`); }
    toast(msg.join("\n"), msg.length > 1 ? 5000 : 2600);
    return { gain, dbl, accUp, masUp };
  } catch (e) { console.warn("经验没存上", e); return null; }
}

/* 修行面板：账号等级 + 每个角色的熟练度 */
export async function openProgress(api) {
  const p = api.user ? (await api.getPlayer().catch(() => null)) || {} : {};
  const lv = p.lv || 1, xp = p.xp || 0, M = p.mastery || {};
  const bar = (v, max, col) => h("div", { class: "pg-bar" }, h("i", { style: `width:${max ? Math.min(100, (v / max) * 100) : 100}%;background:${col || ""}` }));
  const left = p.dayKey === today() ? Math.max(0, DAILY_DOUBLE - (p.dayN || 0)) : DAILY_DOUBLE;
  const body = h("div", { class: "pg" },
    !api.user ? h("p", { class: "muted", text: "登录后才会记经验和熟练度。" }) : "",
    h("div", { class: "pg-acc" },
      h("div", { class: "pg-row" }, h("b", { text: `账号 Lv ${lv}` }), h("span", { class: "muted", text: lv >= ACC_MAX ? "满级" : `${xp} / ${accNeed(lv)}` })),
      bar(xp, lv >= ACC_MAX ? 0 : accNeed(lv)),
      h("small", { class: "muted", text: lv >= ACC_MAX ? "已满级。" : `下一级奖励 ${CURRENCY.icon} ${accReward(lv + 1)}（越往后越少）。今天还有 ${left} 局双倍经验。` })),
    h("div", { class: "pg-acc pg-days" },
      h("div", { class: "pg-row" }, h("b", { text: `连续登录 ${p.lastLogin === today() || p.lastLogin ? (p.loginStreak || 0) : 0} 天` }), h("span", { class: "muted", text: `累计上线 ${p.loginDays || 0} 天` })),
      h("small", { class: "muted", text: `最长连续 ${p.bestStreak || 0} 天。每天在首页签到卡里领源晶：7 天一轮 ${LOGIN_REWARD.join("、")}；断一天从第 1 天重新开始。` })),
    h("div", { class: "pg-row" }, h("h3", { text: "角色熟练度" }), h("button", { class: "btn small", onclick: () => openBoard(api) }, "排行榜 ›")),
    h("small", { class: "muted", text: "用哪个角色打就涨哪个，不死长夜和 Boss 都算。称号：Lv1 初识、Lv3 熟悉、Lv5 精通、Lv8 大师、Lv10 宗师。点角色看天赋：一开始就有 5 个，熟练度每升一级多解锁一个，10 级全开，在不死长夜里随机出现。" }),
    h("div", { class: "pg-list" }, CHARACTERS.filter((c) => !c.hidden).map((c) => {
      const m = M[c.id] || { lv: 1, xp: 0, n: 0 }, t = masTitle(m.lv);
      const all = classOf(c.id).length + ownOf(c.id).length, open = poolOf(c.id, { [c.id]: m }).length;
      return h("button", { class: "pg-hero", style: `--fc:${t.col}`, onclick: () => openTalents(api, c) },
        h("div", { class: "pg-row" }, h("b", { text: c.name }), h("span", { class: "pg-title", text: `Lv ${m.lv} · ${t.name}` })),
        bar(m.xp, m.lv >= MAS_MAX ? 0 : masNeed(m.lv), t.col),
        h("small", { class: "muted", text: `${m.n || 0} 局 · ${m.lv >= MAS_MAX ? `满级 · 熟练分 ${masPts(m)}` : `${m.xp} / ${masNeed(m.lv)}`} ${c.arenaOnly ? "" : ` · 天赋 ${open}/${all} ›`}` }));
    })));
  const close = modal(h("div", {}, h("h2", { text: "修行" }), body), h("button", { class: "btn small", onclick: () => close() }, "关闭"));
  return close;
}

// ---------- 登录天数：累计上线天数 + 连续登录天数；每天的签到奖励要自己点「领取」 ----------
// 7 天一轮：连续第 1～7 天，第 7 天最多；连续满 7 天后从第 1 天重新开始一轮（连续天数照样往上数）
export const LOGIN_REWARD = tune("gem.login", [30, 40, 50, 60, 80, 100, 300]);
const dayNum = (s) => { const [y, m, d] = s.split("-").map(Number); return Math.round(new Date(y, m - 1, d).getTime() / 864e5); };
let checking = null;
/* 每天第一次打开网站：只记天数，不发奖励（奖励在首页的签到卡里自己领） */
export function checkIn(api) {
  if (!api.user) return Promise.resolve(null);
  return checking || (checking = (async () => {
    try {
      const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }, day = today();
      if (p.lastLogin === day) return p;
      const gap = p.lastLogin ? dayNum(day) - dayNum(p.lastLogin) : 99;
      const streak = gap === 1 ? (p.loginStreak || 0) + 1 : 1, total = (p.loginDays || 0) + 1;
      const np = { ...p, lastLogin: day, loginStreak: streak, loginDays: total, bestStreak: Math.max(p.bestStreak || 0, streak) };
      await api.savePlayer(np); api.syncProfile && api.syncProfile().catch(() => {});
      return np;
    } catch (e) { console.warn("签到没存上", e); return null; } finally { setTimeout(() => (checking = null), 1000); }
  })());
}
const slot = (streak) => ((Math.max(1, streak) - 1) % 7); // 今天是这一轮的第几天（0～6）

/* 首页签到卡：7 天一排，已领的打勾，今天的亮着、点「领取」才给源晶。onClaim(新源晶数) 用来刷新首页上的源晶显示 */
export function dailyCard(api, onClaim) {
  const box = h("section", { class: "daily" }, h("div", { class: "muted", text: "签到读取中…" }));
  const draw = (p) => {
    const day = today(), st = p.loginStreak || 1, cur = slot(st), got = p.claimDay === day;
    const cells = LOGIN_REWARD.map((r, i) => {
      const done = i < cur || (i === cur && got), now = i === cur && !got;
      return h("div", { class: "daily-cell" + (done ? " done" : "") + (now ? " now" : "") + (i === 6 ? " big" : "") },
        h("small", { text: `第 ${i + 1} 天` }), h("b", { text: `${CURRENCY.icon}${r}` }), h("small", { class: "daily-tag", text: done ? "已领" : now ? "今天" : i === cur + 1 ? "明天" : "" }));
    });
    const btn = h("button", { class: "btn solid daily-btn", disabled: got, onclick: async () => {
      btn.disabled = true;
      try {
        let r = 0; const nq = await api.editPlayer((q) => { r = 0; if (q.claimDay === today()) return null; r = LOGIN_REWARD[slot(q.loginStreak || 1)]; return { claimDay: today(), crystals: (q.crystals || 0) + r }; }); /* 两台设备同时点也只给一次 */
        if (!r) { draw(nq); return; } toast(`签到成功 ${CURRENCY.icon} +${r} ${CURRENCY.name}`); onClaim && onClaim(nq.crystals); draw(nq);
      } catch (e) { btn.disabled = false; toast("没领上：" + (api.errText ? api.errText(e) : e)); }
    } }, got ? "今天已领，明天再来" : `领取今天的 ${CURRENCY.icon}${LOGIN_REWARD[cur]}`);
    box.replaceChildren(
      h("div", { class: "daily-head" }, h("b", { text: "每日签到" }), h("span", { class: "muted", text: `连续登录 ${st} 天 · 累计上线 ${p.loginDays || 1} 天` })),
      h("div", { class: "daily-row" }, cells), btn,
      h("small", { class: "muted", text: `7 天一轮，第 7 天 ${CURRENCY.icon}${LOGIN_REWARD[6]}。断一天就从第 1 天重新开始。最长连续 ${p.bestStreak || st} 天。` }));
  };
  checkIn(api).then((p) => (p ? draw(p) : box.remove())).catch(() => box.remove());
  return box;
}

/* 天赋的小方格图标、一行说明：三选一、暂停菜单、这里的天赋页、站长选天赋都用它。哪一组是什么颜色写在 style.css 的 .k-gen / .k-cls / .k-own / .k-mix */
export const KIND_CLASS = { 通用: "k-gen", 职业: "k-cls", 角色: "k-own", 组合: "k-mix" };
export const talIcon = (t) => h("i", { class: "tal-ch", text: t.ch });
export function talRow(t, { char, cls = "", note = "", onclick, desc } = {}) {
  return h(onclick ? "button" : "div", { class: `tal-row ${KIND_CLASS[t.kind] || "k-gen"} ${cls}`, onclick },
    talIcon(t), h("span", { class: "tal-tx" }, h("b", {}, t.name, note ? h("em", { text: note }) : null), h("small", { text: desc || descOf(t, char) })));
}
/* 天赋：看这个角色解锁了哪些（不用选，在不死长夜里打怪攒满进度、或者过完一夜，随机出三个） */
export async function openTalents(api, c) {
  const p = api.user ? (await api.getPlayer().catch(() => null)) || {} : {};
  const m = { lv: 1, ...((p.mastery || {})[c.id] || {}) }, own = ownOf(c.id, c.name);
  const part = (title, tip, list) => (list.length ? h("div", { class: "tal-tier" }, h("div", { class: "tal-head" }, h("b", { text: title }), h("span", { class: "muted", text: tip })), h("div", { class: "tal-rows" }, list)) : null);
  const mine = (L) => L.map((t) => talRow(t, { char: c, cls: m.lv >= t.lv ? "" : "off", note: m.lv >= t.lv ? t.part || "" : `Lv ${t.lv} 解锁` }));
  const fold = (title, tip, list) => h("details", { class: "tal-tier" }, h("summary", { class: "tal-head" }, h("b", { text: title }), h("span", { class: "muted", text: tip })), h("div", { class: "tal-rows" }, list));
  const box = h("div", { class: "tal" },
    h("p", { class: "muted", text: c.arenaOnly ? `${c.name}还不能进不死长夜，天赋先看看。` : `在不死长夜里打怪攒满进度、或者过完一夜，就从下面这些里随机出三个，挑一个，这一局一直有效。${c.name}的熟练度现在是 Lv ${m.lv}。` }),
    part(`${c.name}自己的`, "只有这个角色有", mine(own)),
    part(`职业 · ${CLASS_OF[c.id] || "剑士"}`, "同职业的都有", mine(classOf(c.id))),
    fold(`通用 · ${GENERIC.length} 个`, "谁都能拿，点开看", GENERIC.map((t) => talRow(t, { char: c, note: t.max > 1 ? `最多 ${t.max} 次` : "" }))),
    fold(`组合 · ${COMBOS.length} 个`, "凑齐两样自动合成，点开看", COMBOS.map((t) => talRow(t, { char: c, note: t.need.map((id) => GENERIC.find((g) => g.id === id).name).join(" + ") }))));
  const close = modal(h("div", { class: "tal-page" }, h("h2", { text: `${c.name} · 天赋` }), box), h("button", { class: "btn small", style: "margin-top:10px", onclick: () => close() }, "关闭"));
}

/* 首页上的账号等级：Lv + 经验条 */
export function accountBadge(p) {
  const lv = (p && p.lv) || 1, xp = (p && p.xp) || 0, max = lv >= ACC_MAX;
  return h("span", { class: "acc-badge", title: max ? "满级" : `经验 ${xp} / ${accNeed(lv)}，下一级奖励 ${CURRENCY.icon}${accReward(lv + 1)}` },
    h("b", { text: `Lv ${lv}` }), h("span", { class: "acc-bar" }, h("i", { style: `width:${max ? 100 : Math.min(100, (xp / accNeed(lv)) * 100)}%` })),
    h("small", { text: max ? "满级" : `${xp}/${accNeed(lv)}` }));
}
