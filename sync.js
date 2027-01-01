/* 本机的东西跟着账号走（2026-12-30）：设置、彩窗工坊收好的窗、写书没保存的字。换台设备登录还在。
   存在自己才能读写的 private/{uid} 的 sync 字段里（现有规则就允许）：{ 代号: { t 什么时候改的, v 内容写成一串字；空的 = 删掉了 } }。
   代号：s:<localStorage 的名字> 一项设置；g:<编号> 一扇窗；d:<书id>_<章id|new> 一份草稿。
   两边都有的，一样一样比，谁改得晚听谁的，所以两台设备各改各的不会互相盖。本机每样什么时候改的记在 msj_sync_<uid>；没登录时改的不传。
   手机按键的位置（msj_padlayout）不同步：是照这台手机的屏幕调的像素。这个文件别 import 别的，谁都能用它。 */
const SETS = ["msj_ctrl", "msj_sens", "msj_btn", "msj_cancelzone", "msj_shake", "msj_lunge", "msj_pixel", "msj_sfx", "msj_sfx_vol", "msj_mus", "msj_mus_vol"];
const ROOM = { g: 200e3, d: 200e3 }, KEEP = 60 * 864e5, GAP = 15e3; /* 窗、草稿各最多占多少字节（一份文档最多 1 MB），放不下的只留在本机；删掉的记号留 60 天；最快 15 秒存一次 */
const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (_) { return false; } };
const parse = (s, d) => { try { return JSON.parse(s) || d; } catch (_) { return d; } };
const size = (s) => new TextEncoder().encode(s).length;

let api = null, uid = "", meta = {}, timer = 0, last = 0, line = Promise.resolve();
const subs = new Set();
/* 别的设备改的到了：fn(代号们)。返回取消的函数 */
export const onSynced = (fn) => { subs.add(fn); return () => subs.delete(fn); };

/* ---------- 彩窗 ---------- */
const GLASS = "msj_glass_mine", glass = () => { const L = parse(get(GLASS), []); return Array.isArray(L) ? L : []; };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- 每种东西怎么读、怎么写 ---------- */
function readLocal(k) {
  const name = k.slice(2);
  if (k[0] === "s") return get(name) ?? "";
  if (k[0] === "d") return get("msj_book_draft_" + name) ?? "";
  if (k[0] === "g") { const w = glass().find((x) => x && x.i === name); return w ? JSON.stringify({ n: w.n, d: w.d }) : ""; }
  return "";
}
function writeLocal(k, v) {
  const name = k.slice(2);
  if (k[0] === "s") return SETS.includes(name) && put(name, v || null);
  if (k[0] === "d") return /^[A-Za-z0-9_]+$/.test(name) && put("msj_book_draft_" + name, v || null);
  if (k[0] === "g") { const L = glass(), i = L.findIndex((x) => x && x.i === name), o = v && parse(v, null); if (o) { const w = { n: String(o.n), d: o.d, i: name, u: uid }; i < 0 ? L.push(w) : (L[i] = w); } else if (i >= 0) L.splice(i, 1); return put(GLASS, JSON.stringify(L)); }
}
const saveMeta = () => put("msj_sync_" + uid, JSON.stringify(meta));

/* 本机改了一样：记下时间，过一会儿一起存 */
export function touch(k) {
  if (!uid) return; meta[k] = Math.max(Date.now(), (meta[k] || 0) + 1); saveMeta(); plan();
}
export const touchSet = (name) => touch("s:" + name);
export const knows = (k) => !uid || k in meta;
const plan = () => { if (timer) return; timer = setTimeout(() => { timer = 0; syncNow().catch(() => {}); }, Math.max(2500, last + GAP - Date.now())); };

/* 跟账号对一遍：新的传上去，旧的换下来。没网就算了，下次再对 */
export function syncNow() {
  const run = async () => {
    if (!api || !uid || !api.editSync) return; const who = uid; last = Date.now();
    let sent = {};
    const all = await api.editSync((cur) => { /* 可能会被叫好几遍 */
      sent = {}; const out = {}, used = { g: 0, d: 0 }, now = Date.now();
      for (const k in cur) if (cur[k] && !cur[k].v && now - cur[k].t > KEEP) out[k] = null;
      const mine = Object.keys(meta).filter((k) => !cur[k] || meta[k] > cur[k].t);
      for (const k in cur) if (cur[k] && k[0] in used && !mine.includes(k)) used[k[0]] += size(cur[k].v || "");
      for (const k of mine.sort((a, b) => meta[b] - meta[a])) {
        const v = readLocal(k), n = size(v); if (!cur[k] && !v) continue; /* 账号里没有、本机也没有：不用写 */
        if (k[0] in used) { if (used[k[0]] + n > ROOM[k[0]]) continue; used[k[0]] += n; }
        out[k] = { t: meta[k], v }; sent[k] = 1;
      }
      return Object.keys(out).length ? out : null;
    });
    if (who !== uid || !all) return;
    const got = [];
    for (const k in all) { const x = all[k]; if (!x || sent[k] || !(x.t > (meta[k] || 0)) || typeof x.v !== "string") continue; if (readLocal(k) !== x.v) { writeLocal(k, x.v); got.push(k); } meta[k] = x.t; }
    for (const k in meta) if (!all[k] && !readLocal(k)) delete meta[k];
    saveMeta(); if (got.length) subs.forEach((f) => { try { f(got); } catch (e) { console.error(e); } });
  };
  return (line = line.then(run, run));
}

/* 登录了 / 换账号 / 退出 */
export function startSync(a) {
  const id = a && a.user ? a.user.uid : ""; if (id === uid && api === a) return;
  clearTimeout(timer); timer = 0; api = a; uid = id; meta = {}; if (!uid) return;
  const old = get("msj_sync_" + uid); meta = parse(old, {});
  if (old == null) for (const n of SETS) if (get(n) != null) meta["s:" + n] = 1; /* 这个账号第一次在这台设备上：本机调过的设置算最早的，账号里有就听账号的，没有就把这份传上去 */
  const L = glass(); let fix = false; /* 以前收的窗没有编号、不知道是谁的：补上，算现在这个账号的 */
  for (const w of L) if (w && !w.i) { w.i = newId(); w.u = uid; meta["g:" + w.i] = Date.now(); fix = true; } else if (w && !w.u) { w.u = uid; meta["g:" + w.i] = Date.now(); fix = true; }
  if (fix) put(GLASS, JSON.stringify(L));
  saveMeta(); syncNow().catch((e) => console.warn("设置没同步上，下次再试", e));
}
/* 等它对一遍，最多等 ms 毫秒（打开写书页之前用，免得先看到旧的草稿） */
export const syncSoon = (ms = 1500) => (uid ? Promise.race([syncNow().catch(() => {}), new Promise((ok) => setTimeout(ok, ms))]) : Promise.resolve());
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { /* 切走前把没存的存掉；切回来看看别的设备改了没有 */
  if (!uid) return; if (document.hidden) { if (timer) { clearTimeout(timer); timer = 0; syncNow().catch(() => {}); } } else if (Date.now() - last > 6e4) syncNow().catch(() => {});
});
