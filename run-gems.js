import { CURRENCY, DAWN } from "./characters.js?v=1798597040";
import { addTally, tallyLeft, setQuests, lateSay } from "./quests.js?v=1798597040";
import { nyTally } from "./newyear.js?v=1798597040";
import { toast } from "./util.js?v=1798597040";
// 不死长夜打到一半走人，这一局拿到的源晶也存进账号（2026-12-25 站长要的）。
// 每一局有个编号，在本机记一笔：一共拿了多少（n）、已经存进账号多少（paid）；打完十夜给的曙光（d、dpaid）、任务要数的东西（q、qp：打倒几只、撑过几夜……）也一样。打的时候每隔几秒更新一次。
// 打完、中途退出、重新开始、换模式都从 payRun 走，只补「还没存过的那部分」，所以同一局不会发两遍。
// 网页突然关掉、手机把网页收走、存的时候没网：记录还在本机，下次登录着打开网站自动补上（claimRuns）。
const PRE = "msj_run_", KEEP = 864e5; /* 存完的记录再留一天：别的标签页、晚到的结算还会来问 */
const MEM = new Map(); /* 本机存不进去（无痕、存满了）的时候先记在内存里，至少打完、退出时照样拿得到 */
const read = (id) => { try { const s = localStorage.getItem(PRE + id); if (s) return JSON.parse(s); } catch (_) {} return MEM.get(id) || null; };
const write = (id, r) => { MEM.set(id, r); try { localStorage.setItem(PRE + id, JSON.stringify(r)); } catch (_) { try { localStorage.removeItem(PRE + id); } catch (_) {} } };
const drop = (id) => { MEM.delete(id); try { localStorage.removeItem(PRE + id); } catch (_) {} };
const my = (r, api) => !!(r && api.user && r.uid === api.user.uid);
const owed = (r, api) => (my(r, api) ? Math.max(0, r.n - r.paid) : 0);
const owedDawn = (r, api) => (my(r, api) ? Math.max(0, (r.d || 0) - (r.dpaid || 0)) : 0);
const owedTally = (r, api) => (my(r, api) ? tallyLeft(r.q, r.qp) : null);
export const peekRun = (api, id) => owedTally(read(id), api); /* 这一局还没存进账号的计数：打的时候看任务做到哪了 */
/* 拿到的东西写成一句：◆ 5000 源晶、✦ 10 曙光 */
export const lootText = (gem, light) => [gem || !light ? `${CURRENCY.icon} ${gem} ${CURRENCY.name}` : "", light ? `${DAWN.icon} ${light} ${DAWN.name}` : ""].filter(Boolean).join("、");
let live = null; /* 这个标签页正在打的那一局 */
let line = Promise.resolve(); /* 一笔一笔存，不会两笔同时算同一局 */

export const newRun = () => (live = Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
export const endRun = (id) => { if (live === id) live = null; };

/* 记一笔：这一局到现在一共拿了 n 源晶、d 个曙光，q 任务要数的（game.js 的 tally） */
export function noteRun(api, id, n, d = 0, q = null) {
  if (!api.user || !id) return;
  const r = read(id); n = Math.max(0, Math.round(n) || 0);
  if (n || d || r || tallyLeft(q)) write(id, { uid: api.user.uid, n, paid: r ? r.paid : 0, d: Math.max(d, (r && r.d) || 0), dpaid: (r && r.dpaid) || 0, q: q || (r && r.q) || {}, qp: (r && r.qp) || {}, t: Date.now() });
}

/* 把这一局还没存过的源晶、曙光、任务计数存进账号，全在一笔里（editPlayer）。change：顺便一起存的别的东西（通关、出战角色）。
   返回 { owe 这次存了多少源晶, light 几个曙光, player 最新的存档, was 存之前的 } */
export function payRun(api, id, change) {
  const go = async () => {
    const none = { owe: 0, light: 0, player: null, was: null }, r0 = read(id);
    if (!api.user || (!owed(r0, api) && !owedDawn(r0, api) && !owedTally(r0, api) && !change)) return none;
    let owe = 0, light = 0, late = 0, was = null, saw = null;
    const player = await api.editPlayer((p) => { /* 每次都拿最新的存档算：打的时候可能在别处花过源晶、买过东西 */
      let r = read(id);
      if (r && p.run && p.run.id === id) r = { ...r, paid: Math.max(r.paid, p.run.n || 0), dpaid: Math.max(r.dpaid || 0, p.run.d || 0), qp: p.run.q || r.qp }; /* 存档里也记着最近一局存到多少：上次存进去了、网页却在收到回信前关掉，这里认得出来 */
      saw = r; was = p; owe = owed(r, api); light = owedDawn(r, api); late = 0;
      const q = owedTally(r, api), some = owe || light || q; if (!some && !change) return null;
      const got = q ? addTally(p, q, r.t) : null; if (got) late = got.owe;
      return { crystals: (p.crystals || 0) + owe + late, dawn: (p.dawn || 0) + light, ...(some ? { run: { id, n: r.paid + owe, d: (r.dpaid || 0) + light, q: r.q || {} } } : {}), ...(got ? { quest: got.quest, week: got.week, ...nyTally(p, q, r.t) } : {}), ...(change || {}) };
    });
    const r = read(id); if (saw && r) write(id, { ...r, paid: saw.paid + owe, dpaid: (saw.dpaid || 0) + light, qp: saw.q || {}, t: Date.now() });
    if (player) setQuests(player); lateSay(late);
    return { owe, light, player, was };
  };
  return (line = line.then(go, go));
}

/* 登录着打开网站：上次没存进去的补上。返回补了多少 */
export async function claimRuns(api) {
  if (!api.user) return 0;
  let ids = [], sum = 0, dawn = 0; try { ids = Object.keys(localStorage).filter((k) => k.startsWith(PRE)).map((k) => k.slice(PRE.length)); } catch (_) {}
  for (const id of ids) {
    if (id === live) continue; /* 正在打的不动，打完、退出时自己会存 */
    const r = read(id); if (!r || !Number.isFinite(r.n) || !Number.isFinite(r.paid)) { drop(id); continue; }
    if (owed(r, api) || owedDawn(r, api) || owedTally(r, api)) { try { const got = await payRun(api, id); sum += got.owe; dawn += got.light; } catch (_) { break; } } /* 没网：留着，下次再补 */
    else if (r.paid >= r.n && (r.dpaid || 0) >= (r.d || 0) && Date.now() - r.t > KEEP) drop(id);
  }
  if (sum || dawn) toast(`上次那一局的 ${lootText(sum, dawn)}已经存进账号`, 4000);
  return sum + dawn;
}
