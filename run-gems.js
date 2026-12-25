import { CURRENCY } from "./characters.js?v=1798229209";
import { toast } from "./util.js?v=1798229209";
// 不死长夜打到一半走人，这一局拿到的源晶也存进账号（2026-12-25 站长要的）。
// 每一局有个编号，在本机记一笔：一共拿了多少（n）、已经存进账号多少（paid）。打的时候每隔几秒更新一次。
// 打完、中途退出、重新开始、换模式都从 payRun 走，只补「还没存过的那部分」，所以同一局不会发两遍。
// 网页突然关掉、手机把网页收走、存的时候没网：记录还在本机，下次登录着打开网站自动补上（claimRuns）。
const PRE = "msj_run_", KEEP = 864e5; /* 存完的记录再留一天：别的标签页、晚到的结算还会来问 */
const MEM = new Map(); /* 本机存不进去（无痕、存满了）的时候先记在内存里，至少打完、退出时照样拿得到 */
const read = (id) => { try { const s = localStorage.getItem(PRE + id); if (s) return JSON.parse(s); } catch (_) {} return MEM.get(id) || null; };
const write = (id, r) => { MEM.set(id, r); try { localStorage.setItem(PRE + id, JSON.stringify(r)); } catch (_) { try { localStorage.removeItem(PRE + id); } catch (_) {} } };
const drop = (id) => { MEM.delete(id); try { localStorage.removeItem(PRE + id); } catch (_) {} };
const owed = (r, api) => (r && api.user && r.uid === api.user.uid ? Math.max(0, r.n - r.paid) : 0);
let live = null; /* 这个标签页正在打的那一局 */
let line = Promise.resolve(); /* 一笔一笔存，不会两笔同时算同一局 */

export const newRun = () => (live = Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
export const endRun = (id) => { if (live === id) live = null; };

/* 记一笔：这一局到现在一共拿了 n */
export function noteRun(api, id, n) {
  if (!api.user || !id) return;
  const r = read(id); n = Math.max(0, Math.round(n) || 0);
  if (n || r) write(id, { uid: api.user.uid, n, paid: r ? r.paid : 0, t: Date.now() });
}

/* 把这一局还没存过的源晶存进账号。change：顺便一起存的别的东西（通关、出战角色）。返回 { owe 这次存了多少, player 最新的存档 } */
export function payRun(api, id, change) {
  const go = async () => {
    if (!api.user || (!owed(read(id), api) && !change)) return { owe: 0, player: null };
    const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }; /* 重新读：打的时候可能在别处花过源晶、买过东西 */
    let r = read(id);
    if (r && p.run && p.run.id === id && p.run.n > r.paid) write(id, (r = { ...r, paid: p.run.n })); /* 存档里也记着最近一局存到多少：上次存进去了、网页却在收到回信前关掉，这里认得出来 */
    const owe = owed(r, api); if (!owe && !change) return { owe: 0, player: p };
    const player = { ...p, crystals: (p.crystals || 0) + owe, ...(owe ? { run: { id, n: r.paid + owe } } : {}), ...(change || {}) };
    await api.savePlayer(player);
    r = read(id); if (owe && r) write(id, { ...r, paid: r.paid + owe, t: Date.now() });
    return { owe, player };
  };
  return (line = line.then(go, go));
}

/* 登录着打开网站：上次没存进去的补上。返回补了多少 */
export async function claimRuns(api) {
  if (!api.user) return 0;
  let ids = [], sum = 0; try { ids = Object.keys(localStorage).filter((k) => k.startsWith(PRE)).map((k) => k.slice(PRE.length)); } catch (_) {}
  for (const id of ids) {
    if (id === live) continue; /* 正在打的不动，打完、退出时自己会存 */
    const r = read(id); if (!r || !Number.isFinite(r.n) || !Number.isFinite(r.paid)) { drop(id); continue; }
    if (owed(r, api)) { try { sum += (await payRun(api, id)).owe; } catch (_) { break; } } /* 没网：留着，下次再补 */
    else if (r.paid >= r.n && Date.now() - r.t > KEEP) drop(id);
  }
  if (sum) toast(`上次没打完的那局，${CURRENCY.icon} ${sum} ${CURRENCY.name}已经存进账号`, 4000);
  return sum;
}
