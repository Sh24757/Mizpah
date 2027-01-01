/* 站长自己摆的地图（2027-01-01，站长：「地图可以摆这是目前的主要」）：一张图长什么样、能放什么、最多放几个、哪一夜用。
   编辑页是 view-map.js，拼成一条能打的街是 street.js 的 ownStreet。说明在 开发说明.md「自己摆地图」。
   一张图：{ id, name, d 街区 0–2, W 多长, home 出生点, at 哪一夜用, L 房子 [{ k, x, s 种子, bare }], P 平台 [{ k, x, h, w, … }], I 东西 [{ k, x, h, … }] }，高度都从地面往上算。
   存在站长自己那条 scores/{uid} 里（跟 tune 一样，不用改数据库规则），玩家那边读到就用。读到什么都先过一遍 clean：不认识的、越界的、太多的都不要。 */
const CACHE = "msj_maps_c";
export const MAX_MAPS = 12, W_MIN = 2400, W_MAX = 8000, H_MAX = 620;
export const LOTS_NAME = { cottage: "民居", tavern: "酒馆", market: "夜市", smithy: "铁匠铺", tree: "古树", windmill: "风车", belltower: "钟楼", gate: "城门楼", turret: "弩台", bridge: "吊桥", lift: "升降塔", ruin: "残垣", shrine: "月祠", graves: "墓园", plaza: "月泉" };
/* 平台：name 名字；w、h 刚放下来多宽多高；w0、w1 能拉多窄多宽 */
export const PLATS = {
  deck: { name: "木板", w: 130, h: 100, w0: 50, w1: 420, tip: "从下面能跳上去" }, awn: { name: "雨棚", w: 130, h: 74, w0: 70, w1: 300, tip: "跳上去会弹起来" }, wall: { name: "断墙", w: 48, h: 58, w0: 36, w1: 120, tip: "从旁边挡人，能翻过去" },
  crumb: { name: "会塌的板", w: 90, h: 120, w0: 50, w1: 220, tip: "踩久了会掉，过一会儿再长回来" }, lift: { name: "升降台", w: 96, h: 240, w0: 70, w1: 180, tip: "自己上上下下，站上去带你走" }
};
/* 东西：name 名字；cap 一条街最多几个；tip 有什么用 */
export const THINGS = {
  crate: { name: "木箱", cap: 30, tip: "打碎掉点东西" }, cask: { name: "酒桶", cap: 24, tip: "打碎掉点东西" }, keg: { name: "火药桶", cap: 16, tip: "打一下就炸，离远点" }, grave: { name: "墓碑", cap: 20, tip: "打碎有好东西，也可能惊动什么" }, chest: { name: "宝箱", cap: 5, tip: "走过去就开" },
  bell: { name: "大钟", cap: 2, tip: "敲响，全街的怪晕住" }, gun: { name: "弩炮", cap: 4, tip: "打一下射一支大箭" }, idol: { name: "守夜石像", cap: 3, tip: "站住唤醒，帮你打 26 秒" }, shrine: { name: "月坛", cap: 3, tip: "站住求一个祝福" }, well: { name: "许愿井", cap: 2, tip: "站住投源晶" }, spring: { name: "月泉", cap: 2, tip: "站在里面回血" }, mirror: { name: "月镜", cap: 2, tip: "两面一对，站住传过去" }, vent: { name: "蒸汽口", cap: 8, tip: "喷的时候把人弹上天" }, zip: { name: "滑索", cap: 5, tip: "走到头就滑过去" }
};
export const LAMPS = { fire: { name: "火盆", cap: 10, tip: "打一下点亮，全点亮有奖" }, lamp: { name: "路灯", cap: 24, tip: "一直亮着" }, lantern: { name: "灯笼", cap: 30, tip: "一直亮着，矮的" } };
export const LAMP_COL = ["#ffc178", "#ff8a6a", "#88ebed", "#b7f0a0", "#d2a8ff", "#fff0c4"];
export const NAMES = ["雾钟街", "烬红堡", "青苔塔"];
export const infoAny = (k) => THINGS[k] || LAMPS[k];
const CAP_L = 26, CAP_P = 90;

const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d);
const list = (v) => (Array.isArray(v) ? v : []);
export function clean(m) {
  if (!m || typeof m !== "object") return null; const W = num(m.W, W_MIN, W_MAX, 5200), n = {};
  const L = list(m.L).filter((q) => q && Object.hasOwn(LOTS_NAME, q.k)).slice(0, CAP_L).map((q) => ({ k: q.k, x: num(q.x, 0, W - 60, 0), s: num(q.s, 0, 4294967295, 1), ...(q.bare ? { bare: 1 } : {}) }));
  const P = list(m.P).filter((q) => q && Object.hasOwn(PLATS, q.k)).slice(0, CAP_P).map((q) => { const o = PLATS[q.k], w = num(q.w, o.w0, o.w1, o.w); return { k: q.k, x: num(q.x, 0, W - w, 0), h: num(q.h, 30, H_MAX, o.h), w, ...(q.bare ? { bare: 1 } : {}), ...(q.prize === "heal" || q.prize === "energy" ? { prize: q.prize } : {}) }; });
  let I = list(m.I).filter((q) => q && infoAny(q.k) && (n[q.k] = (n[q.k] || 0) + 1) <= infoAny(q.k).cap).map((q) => ({ k: q.k, x: num(q.x, 20, W - 20, 40), h: num(q.h, 0, H_MAX, 0), ...(q.k === "zip" ? { x1: num(q.x1, 30, W - 30, 400), h1: num(q.h1, 0, H_MAX, 60) } : {}), ...(q.k === "grave" && q.s ? { s: 1 } : {}), ...(q.k === "fire" && q.on ? { on: 1 } : {}), ...((q.k === "lamp" || q.k === "lantern") && LAMP_COL.includes(q.c) ? { c: q.c } : {}) }));
  if (I.filter((q) => q.k === "mirror").length !== 2) I = I.filter((q) => q.k !== "mirror"); /* 月镜要一对 */
  return { id: typeof m.id === "string" && /^[a-z0-9]{3,16}$/.test(m.id) ? m.id : newId(), name: String(m.name || "我的街").slice(0, 16), d: num(m.d, 0, 2, 0), W, home: num(m.home, 60, W - 60, Math.round(W / 2)), at: m.at === "mix" || (Number.isInteger(m.at) && m.at >= 1 && m.at <= 9 && m.at !== 5) ? m.at : "off", L, P, I };
}
export const newId = () => "m" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
export const blank = (d = 0) => clean({ name: "我的街", d, W: 4200, home: 2100, L: [{ k: "plaza", x: 1890, s: 7 }], P: [], I: [] });

/* ---------- 现在有哪些图 ---------- 一打开先用上次记在本机的，联网读到新的再换；正在打的那一局不受影响（开局时已经拿走了） */
let maps = null; const subs = new Set();
const parse = (s) => { try { return list(JSON.parse(s)).map(clean).filter(Boolean).slice(0, MAX_MAPS); } catch (_) { return []; } };
export const allMaps = () => maps || (maps = (() => { try { return parse(localStorage.getItem(CACHE) || "[]"); } catch (_) { return []; } })());
export function takeMaps(j) { const s = typeof j === "string" ? j : "[]", next = parse(s); if (JSON.stringify(next) === JSON.stringify(allMaps())) return; maps = next; try { localStorage.setItem(CACHE, JSON.stringify(next)); } catch (_) {} for (const f of subs) f(next); }
export const onMaps = (f) => { subs.add(f); return () => subs.delete(f); };
/* 第 n 夜用哪张：指定了这一夜的先用；「随机混进去」的，有一半机会轮到。seed 是这一夜的种子，同一局转屏、重进都一样 */
export function mapFor(n, seed) { const all = allMaps(), here = all.filter((m) => m.at === n), mix = all.filter((m) => m.at === "mix"), r = (Math.imul(seed >>> 0, 1664525) + 1013904223 >>> 0) / 4294967296; if (here.length) return here[Math.floor(r * here.length)]; return mix.length && r < 0.5 ? mix[Math.floor(r * 2 * mix.length)] : null; }
