/* 站长在网页上改的价格、数值、文字（2026-12-29）。编辑页是 view-tune.js，说明在 开发说明.md「站长编辑」。
   代码里写的永远是默认值；站长改过的只存「哪一项改成了什么」，盖在默认值上面。读不到、读坏了、那一项以后被删了，都照默认的来，网站照常能玩。
   登记一张表：tune("前缀", 对象)。对象里每个数字、每段字就是一项，全名 = 前缀.路径，比如 hero.yangu.stats.hp。直接改对象里的值，所以用的地方要现用现读，别在文件开头抄一份。
   price. 开头的是能选源晶 / 曙光的价格；gem. 开头的必须是整数（存档里的源晶只收整数）。 */
const CACHE = "msj_tune_c", MAX_TEXT = 2000;
const tabs = [], subs = new Set();
const parse = (s) => { try { const m = JSON.parse(s); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; } catch (_) { return {}; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const copy = (v) => (v && typeof v === "object" ? { ...v } : v);
const read = () => { try { return parse(localStorage.getItem(CACHE)); } catch (_) { return {}; } };

let live = read(); /* 正在用的。一打开就先用上次记在本机的，不用等联网，第一屏不会变慢 */
let late = null;   /* 刚收到、还没换上的（正在打、开着弹窗，先不换） */
let lock = null;   /* 联机对战：这一局两边都照房主的数值 */

/* 价格：整数 = 源晶，{ dawn: 几个 } = 曙光，{ dawn: 几个, gem: 多少 } = 两样都收（只有皮肤），{ quest } = 不卖 */
const whole = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const isCost = (v) => !!v && typeof v === "object" && ["dawn", "quest", "dawn,gem"].includes(Object.keys(v).sort().join());
export function okValue(key, v, base) {
  if (base === undefined || v === undefined || v === null) return false;
  if (typeof base === "string") return typeof v === "string" && !!v.trim() && v.length <= MAX_TEXT;
  if (key.startsWith("price.")) return !(base && base.quest) && (whole(v, 99999999) || (isCost(v) && whole(v.dawn, 9999) && v.dawn > 0 && (v.gem === undefined || (key.startsWith("price.skin.") && whole(v.gem, 99999999) && v.gem > 0))));
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 99999999) return false;
  return !key.startsWith("gem.") || Number.isSafeInteger(v);
}

function flat(o, skip, at = "", out = new Map()) {
  for (const k of Object.keys(o)) {
    const v = o[k], p = at + k;
    if (!at && skip.includes(k)) continue;
    if (typeof v === "number" || typeof v === "string" || isCost(v)) out.set(p, copy(v));
    else if (v && typeof v === "object") flat(v, skip, p + ".", out);
  }
  return out;
}
/* 联机时数字照房主的，价格、文字还是自己的 */
const inMatch = (key, base) => typeof base === "number" && !/^(price|gem)\./.test(key);
function lay(t) {
  for (const [p, base] of t.base) {
    const key = t.at + "." + p, src = lock && inMatch(key, base) ? lock : live;
    const v = Object.prototype.hasOwnProperty.call(src, key) && okValue(key, src[key], base) ? src[key] : base;
    const way = p.split("."), last = way.pop(); let o = t.obj; for (const s of way) o = o[s];
    if (!same(o[last], v)) o[last] = copy(v);
  }
  t.after && t.after();
}
const layAll = () => { for (const t of tabs) lay(t); };

/* skip：最外层哪几格不登记；only：只登记路径对得上的；after：每次换上以后叫一声（有跟着算出来的东西时用） */
export function tune(at, obj, { skip = [], only = null, after = null } = {}) {
  const t = { at, obj, base: flat(obj, skip), after };
  if (only) for (const p of [...t.base.keys()]) if (!only.test(p)) t.base.delete(p);
  tabs.push(t); lay(t);
  return obj;
}
export const byId = (list, k = "id") => Object.fromEntries(list.map((x) => [x[k], x]));

/* 代码里的默认值。一项登记在两张表里（岩谷的 wrath 角色表和 WRATH_DEF 都有）时两边一起改，默认值是一样的 */
export function defaultOf(key) {
  for (const t of tabs) if (key.startsWith(t.at + ".")) { const v = t.base.get(key.slice(t.at.length + 1)); if (v !== undefined) return copy(v); }
}
/* 没登记成表的一段字（皮肤介绍）：改过就给改过的，没改过给 undefined */
export const said = (key) => (Object.prototype.hasOwnProperty.call(live, key) && okValue(key, live[key], "") ? live[key] : undefined);
export const saved = () => ({ ...(late || live) }); /* 站长改过的全部：{ 全名: 值 } */

/* 正在打、开着弹窗、在打字：先别换，免得打到一半血变了，或者价格刚看完就变 */
const busy = () => {
  if (typeof document === "undefined" || !document.querySelector) return false;
  if (document.querySelector(".fs-game, .stage, .modal-back, .cs-root, .sk-root, .sk-pop, .chat, .tn-page")) return true;
  const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName);
};
/* 换上刚收到的。开新的一局之前、换页之前都会叫一次；联机锁着的时候不动 */
export function settle() {
  if (!late || lock) return false;
  live = late; late = null; layAll(); return true;
}
let timer = null;
function wait() {
  if (timer || !late) return;
  timer = setInterval(() => { if (!late) { clearInterval(timer); timer = null; } else if (!lock && !busy()) { clearInterval(timer); timer = null; settle(); for (const cb of subs) cb(); } }, 1200);
}
/* 从服务器收到一份。now：站长自己刚存的，马上换上 */
export function take(map, now) {
  map = parse(JSON.stringify(map || {}));
  if (same(map, late || live)) { if (now) settle(); return; }
  try { localStorage.setItem(CACHE, JSON.stringify(map)); } catch (_) {}
  late = map;
  if (now) { settle(); wait(); return; }
  if (!lock && !busy()) { settle(); for (const cb of subs) cb(); } else wait();
}
export const onTune = (cb) => { subs.add(cb); return () => subs.delete(cb); };

/* ---------- 联机 ---------- 房主开房时把自己改过的数字带上，两边都照这一份打，谁的网页旧一点都不要紧 */
export function matchTune() {
  const m = {}, L = late || live;
  for (const t of tabs) for (const [p, base] of t.base) { const key = t.at + "." + p; if (inMatch(key, base) && Object.prototype.hasOwnProperty.call(L, key) && okValue(key, L[key], base)) m[key] = L[key]; }
  return JSON.stringify(m);
}
export function lockMatch(s) { settle(); lock = parse(typeof s === "string" ? s : "{}"); layAll(); }
export function unlockMatch() { if (!lock) return; lock = null; if (!settle()) layAll(); }
