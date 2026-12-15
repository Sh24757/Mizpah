// 竞技场战绩（最近 10 场）和回放
// 战绩：localStorage msj_records_<玩家uid 或 guest>，新的在前；登录了也合并存进玩家存档 player.records（换设备登录也看得到）
// 回放：只存在打这场的设备上（IndexedDB 库 mizpah / 表 replays，key = 玩家:战绩id），有 CompressionStream 就 gzip 压缩；战绩删到 10 条时一起删
export const MAX_REC = 10;
const owner = (api) => (api && api.user && api.user.uid) || "guest";
const lsKey = (api) => "msj_records_" + owner(api);
const clean = (x) => JSON.parse(JSON.stringify(x)); /* Firestore 不收 undefined */

export function loadRecords(api) {
  try { const a = JSON.parse(localStorage.getItem(lsKey(api)) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; }
}
function saveLocal(api, list) { try { localStorage.setItem(lsKey(api), JSON.stringify(list)); } catch (_) {} }
// 两份战绩合并：按 id 去重，按时间新到旧，只留 10 条
export function mergeRecords(a, b) {
  const seen = new Set(), out = [];
  for (const r of [...(a || []), ...(b || [])]) { if (!r || !r.id || seen.has(r.id)) continue; seen.add(r.id); out.push(r); }
  return out.sort((x, y) => (y.t || 0) - (x.t || 0)).slice(0, MAX_REC);
}

// ---------- 回放（IndexedDB） ----------
let dbP = null;
function db() {
  if (!dbP) dbP = new Promise((res, rej) => {
    if (typeof indexedDB === "undefined") return rej(new Error("没有 IndexedDB"));
    const r = indexedDB.open("mizpah", 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("replays")) r.result.createObjectStore("replays"); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbP;
}
async function store(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction("replays", mode), q = fn(t.objectStore("replays"));
    t.oncomplete = () => res(q ? q.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
async function pack(obj) {
  const s = JSON.stringify(obj);
  if (typeof CompressionStream === "undefined") return s;
  try { return await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer(); } catch (_) { return s; }
}
async function unpack(v) {
  if (typeof v === "string") return JSON.parse(v);
  return JSON.parse(await new Response(new Blob([v]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
}
async function keysOf(api) { const pre = owner(api) + ":"; return ((await store("readonly", (s) => s.getAllKeys())) || []).filter((k) => String(k).startsWith(pre)); }
// 这台设备上有回放的战绩 id
export async function replayIds(api) { try { const pre = owner(api) + ":"; return new Set((await keysOf(api)).map((k) => String(k).slice(pre.length))); } catch (_) { return new Set(); } }
export async function getReplay(api, id) { try { const v = await store("readonly", (s) => s.get(owner(api) + ":" + id)); return v == null ? null : await unpack(v); } catch (_) { return null; } }
async function prune(api, list) { // 不在最近 10 场里的回放删掉
  const keep = new Set(list.map((r) => owner(api) + ":" + r.id));
  const old = (await keysOf(api)).filter((k) => !keep.has(k));
  if (old.length) await store("readwrite", (s) => { for (const k of old) s.delete(k); });
}

// 记一场：rec = { win, mode, tm, field, level, inf, oppName, score:[我,对面], how, me:[角色id…], opp:[角色id…] }，replay = arena 给的录像
export async function recordMatch(api, rec, replay) {
  const initial=owner(api);
  rec = clean({ ...rec, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now() });
  let list = mergeRecords([rec], loadRecords(api)); saveLocal(api, list);
  if (replay) { try { const v = await pack(replay); await store("readwrite", (s) => s.put(v, owner(api) + ":" + rec.id)); } catch (e) { console.warn("回放没存上", e); } }
  if(initial!==owner(api))return rec;
  try { await prune(api, list); } catch (_) {}
  if (api && api.user) { // 登录了：和存档里的战绩合并后存回去
    try {
      if(initial!==owner(api))return rec;
      if(api.saveResult){
        const saved=await api.saveResult(rec,list,mergeRecords);
        if(initial===owner(api))saveLocal(api,saved);
        return rec;
      }
      const p = (await api.getPlayer()) || {};
      list = mergeRecords(list, p.records);
      await api.savePlayer({ crystals: Number.isInteger(p.crystals) ? p.crystals : 0, streak:rec.win?(p.streak||0)+1:0, records: list });
      saveLocal(api, list);
    } catch (e) { console.warn("战绩没存进存档", e); }
  }
  return rec;
}
// 战绩页：本机的 + 存档里的（登录了）
export async function listRecords(api) {
  let list = loadRecords(api);
  if (api && api.user) { try { const p = await api.getPlayer(); if (p && Array.isArray(p.records)) { list = mergeRecords(list, p.records); saveLocal(api, list); } } catch (_) {} }
  return list;
}

