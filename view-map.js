/* 站长自己摆地图（#mymap，2027-01-01，站长：「地图可以摆这是目前的主要，可以先做一下」）。
   先是一张单子：有哪些图、每张哪一夜用；点「摆」进全屏的编辑页：手指拖房子、平台、东西、灯，点「试玩」直接进去打，打完回来接着摆。
   画面用的就是打的时候那一套（street.js 的 streetKit + lights.js），摆出来什么样，打起来就什么样。
   每动一下都记在这台设备上（KEEP），点「保存」才进账号；定了哪一夜用的，保存了玩家就能玩到。图长什么样、最多放几个在 own-map.js。 */
import { h, toast, modal } from "./util.js?v=";
import { makeStreet, ownStreet, streetKit } from "./street.js?v=";
import { lightKit } from "./lights.js?v=";
import { vista, paving } from "./vistas.js?v=";
import { CHARACTERS } from "./characters.js?v=";
import { touchControls, schemeToggle } from "./controls.js?v=";
import { poolOf } from "./talents.js?v=";
import { keyAction } from "./keybinds.js?v=";
import { sfxToggle } from "./sfx.js?v=";
import { music, musicToggle } from "./night-music.js?v=";
import { LOTS_NAME, PLATS, THINGS, LAMPS, LAMP_COL, NAMES, MAX_MAPS, W_MIN, W_MAX, H_MAX, infoAny, clean, blank, newId, allMaps, takeMaps } from "./own-map.js?v=";

const KEEP = "msj_maps_draft", clamp = (v, a, b) => Math.max(a, Math.min(b, v)), copy = (o) => JSON.parse(JSON.stringify(o)), grid = (v) => Math.round(v / 10) * 10;
const touch = () => "ontouchstart" in window || navigator.maxTouchPoints > 0;
const CSS = `
.om-page{max-width:760px;margin:0 auto;padding-bottom:60px}
.om-page>p.muted{font-size:14px;line-height:1.7;margin:0 0 14px}
.om-new{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 18px}
.om-card{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;margin:0 0 14px}
.om-card canvas{display:block;width:100%;height:112px;background:#12101f;cursor:pointer}
.om-card .om-in{padding:12px 14px 14px}
.om-card b{font-family:var(--serif);color:var(--gold);font-size:18px}
.om-card .om-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.om-card select{background:var(--bg);border:1px solid var(--line);color:var(--text);border-radius:10px;font:inherit;font-size:16px;padding:8px 10px;max-width:100%}
.om-card .om-on{color:#9ff0b0;font-size:13px;margin-left:8px}
.om-ed{position:fixed;inset:0;z-index:60;background:#12101f;display:flex;flex-direction:column;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)}
.om-top{display:flex;gap:6px;align-items:center;padding:7px 8px;background:var(--bg2);border-bottom:1px solid var(--line)}
.om-top .om-name{flex:1;min-width:0;text-align:center;font-family:var(--serif);color:var(--gold);font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:none;border:0;padding:8px 2px;cursor:pointer}
.om-b{background:var(--card);border:1px solid var(--line);color:var(--text);border-radius:10px;font:inherit;font-size:14px;min-height:40px;min-width:40px;padding:0 11px;cursor:pointer;white-space:nowrap}
.om-b:disabled{opacity:.35}.om-b.go{background:var(--gold);color:#1a1630;border-color:var(--gold);font-weight:700}.om-b.on{border-color:var(--gold);color:var(--gold)}.om-b.bad{color:var(--danger)}
.om-view{position:relative;flex:1;min-height:0;overflow:hidden}
.om-view>canvas:first-child{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.om-tip{position:absolute;left:50%;top:8px;transform:translateX(-50%);background:rgba(10,8,22,.78);color:#e9e4ff;border-radius:10px;padding:6px 11px;font-size:13px;line-height:1.45;max-width:92%;pointer-events:none;text-align:center}
.om-zoom{position:absolute;right:8px;bottom:8px;display:flex;gap:6px}
.om-zoom .om-b{background:rgba(24,20,44,.86)}
.om-map{position:absolute;left:8px;bottom:8px;width:min(46%,230px);height:40px;border:1px solid var(--line);border-radius:8px;background:rgba(10,8,22,.7);touch-action:none}
.om-panel{background:var(--bg2);border-top:1px solid var(--line);padding:7px 8px calc(8px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:7px;height:172px;box-sizing:border-box}
.om-tabs{display:flex;gap:6px}
.om-tabs .om-b{flex:1;padding:0 4px;min-height:36px}
.om-pal{display:flex;gap:7px;overflow-x:auto;overflow-y:hidden;flex:1;touch-action:pan-x;-webkit-overflow-scrolling:touch}
.om-it{flex:0 0 auto;width:84px;background:var(--card);border:1px solid var(--line);border-radius:11px;color:var(--text);font:inherit;font-size:13px;padding:4px 2px 5px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;touch-action:pan-x}
.om-it canvas{width:76px;height:62px;pointer-events:none}
.om-it i{font-style:normal;color:var(--muted);font-size:11px}
.om-it:disabled{opacity:.35}
.om-sel{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;overflow:auto;flex:1}
.om-sel .om-t{width:100%;font-size:13px;color:var(--muted);line-height:1.4}.om-sel .om-t b{color:var(--gold);font-size:15px;margin-right:8px}
.om-dot{width:34px;height:34px;min-height:0;min-width:0;border-radius:50%;padding:0;border:2px solid transparent;cursor:pointer}.om-dot.on{border-color:#fff}
.om-ghost{position:fixed;z-index:70;pointer-events:none;width:76px;height:62px;transform:translate(-50%,-70%);opacity:.9}
@media (orientation:landscape) and (max-height:560px){
.om-ed{display:grid;grid-template-columns:minmax(0,1fr) 250px;grid-template-rows:auto minmax(0,1fr)}
.om-top{grid-column:1/3;padding:4px 8px}.om-view{grid-column:1;grid-row:2}
.om-panel{grid-column:2;grid-row:2;height:auto;border-top:0;border-left:1px solid var(--line);min-height:0}
.om-tabs{flex-wrap:wrap;gap:5px}.om-tabs .om-b{flex:1 0 30%;min-height:32px;font-size:13px}
.om-pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));overflow-x:hidden;overflow-y:auto;touch-action:pan-y;align-content:start}.om-it{width:auto;touch-action:pan-y}.om-it canvas{width:68px;height:55px}}
@media (min-width:1000px) and (min-height:561px){.om-pal{flex-wrap:wrap;overflow-y:auto;align-content:flex-start}.om-panel{height:210px}}
`;
const WHEN = [["off", "先不给玩家，只有我能玩"], ["mix", "随机混进去（每夜一半机会）"], ...[1, 2, 3, 4, 6, 7, 8, 9].map((n) => [n, `第 ${n} 夜固定用这张`])]; /* 第 5、10 夜是首领，用首领自己的场地 */

/* 手上的图：没保存的改动在 draft，保存过的在账号里 */
let draft = (() => { try { const j = JSON.parse(localStorage.getItem(KEEP) || "null"); return Array.isArray(j) ? j.map(clean).filter(Boolean) : null; } catch (_) { return null; } })();
const mine = () => draft || (draft = copy(allMaps()));
const dirty = () => !!draft && JSON.stringify(draft) !== JSON.stringify(allMaps());
const keep = () => { try { dirty() ? localStorage.setItem(KEEP, JSON.stringify(draft)) : localStorage.removeItem(KEEP); } catch (_) {} };

/* 一张图画出来要的那一套：假的一局，只有街、没有怪 */
function stage() {
  const st = { street: null, big: true, district: 0, time: 0, p: { x: -9999, y: 0, hp: 0, face: 1, vx: 0, ground: true }, foes: [], parts: [], waves: [], arrows: [], shots: [], plats: [] }; let G = 300, W = 800;
  const A = { S: () => st, GROUND: () => G, W: () => W, WORLD: () => (st.street ? st.street.W : 4000), clock: () => 0.3, GEM: (n) => n, foes: () => null }, SK = streetKit(A);
  let cam = 0; const LT = lightKit(A, { col: () => "#ffffff", floor: () => G, items: (add, t, wob) => SK.lights(add, t, wob), lamps: (g) => SK.lamps(g, cam, W), walls: (g) => SK.walls(g, cam, W) });
  return { st, SK, LT, draw(g, w, ht, ground, c, time, far = true) { W = w; G = ground; cam = c; st.time = time; const k = 2 + st.street.district; if (far) SK.drawBack(g, c, w); g.save(); g.translate(-c, 0); paving(g, Math.floor((c - 80) / 92) * 92, c + w + 80, G, Math.max(30, ht - G + 60), k, time); g.restore(); SK.draw(g, c, w, time); if (LT.gather(w, ht, c, 0, G)) LT.paint(g); } };
}
const sky = (g, w, ht, k, cam) => vista(g, w, ht, Math.round(ht * 0.86), k, 0, cam);

export async function viewMap({ api, $view, setCleanup }) {
  const page = h("div", { class: "om-page" }); let ed = null; $view.append(h("style", { text: CSS }), page);
  const over = (cv, m) => { /* 单子上的小图：整条街缩成一条 */
    const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(200, r.width), ht = 112; cv.width = w * d; cv.height = ht * d; const g = cv.getContext("2d"), z = Math.max(ht / 560, w / m.W), S = stage(); S.st.street = ownStreet(m); S.st.district = m.d;
    g.setTransform(d, 0, 0, d, 0, 0); sky(g, w, ht, 2 + m.d, 0); g.setTransform(d * z, 0, 0, d * z, 0, 0); S.draw(g, w / z, ht / z, ht / z - 46, Math.max(0, m.home - w / z / 2), 0, false); S.SK.drop(S.st.street); };
  function list() {
    const L = mine(), card = (m, i) => {
      const cv = h("canvas", { onclick: () => edit(i) }), pick = h("select", { "aria-label": "哪一夜用", onchange: () => { const v = pick.value; m.at = /^\d$/.test(v) ? +v : v; keep(); save(m.at === "off" ? "存好了，玩家玩不到这张了" : "存好了，玩家下一局就能玩到"); } }, WHEN.map(([v, t]) => h("option", { value: v, selected: String(m.at) === String(v) }, t)));
      const del = h("button", { class: "btn small ghost", onclick: () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = "再点一次，真的删"; return; } L.splice(i, 1); keep(); save("删掉了"); } }, "删除");
      requestAnimationFrame(() => cv.isConnected && over(cv, m));
      return h("div", { class: "om-card" }, cv, h("div", { class: "om-in" }, h("b", { text: m.name }), m.at !== "off" ? h("span", { class: "om-on", text: "玩家能玩到" }) : null, h("div", { class: "muted", style: "font-size:13px;margin-top:3px", text: `${NAMES[m.d]}的样子 · 长 ${m.W} · 房子 ${m.L.length}、平台 ${m.P.length}、东西 ${m.I.length}` }),
        h("div", { class: "om-row" }, h("button", { class: "btn small solid", onclick: () => edit(i) }, "摆"), h("button", { class: "btn small", onclick: () => play(m, list) }, "试玩"), h("button", { class: "btn small ghost", disabled: L.length >= MAX_MAPS, onclick: () => { L.splice(i + 1, 0, { ...copy(m), id: newId(), name: (m.name + "二").slice(0, 16), at: "off" }); keep(); save("复制了一张"); } }, "复制"), del), h("div", { class: "om-row" }, pick)));
    };
    const add = (m) => { if (L.length >= MAX_MAPS) return toast(`最多 ${MAX_MAPS} 张，先删一张`); L.push(m); keep(); edit(L.length - 1); };
    page.replaceChildren(...[h("div", { class: "page-head" }, h("h1", { text: "自己摆地图" })), h("p", { class: "muted", text: "用手指拖房子、平台、箱子、灯，摆完点「试玩」直接进去打。定了哪一夜用，玩家在不死长夜里就能玩到。" }),
      h("div", { class: "om-new" }, h("button", { class: "btn solid", onclick: () => add({ ...blank(Math.floor(Math.random() * 3)), name: `第 ${L.length + 1} 条街` }) }, "新的一条街"), h("button", { class: "btn", onclick: () => add({ ...randomMap(Math.floor(Math.random() * 3)), name: `第 ${L.length + 1} 条街` }) }, "随机来一条，再改")),
      dirty() ? h("div", { class: "om-row", style: "display:flex;gap:10px;align-items:center;margin:0 0 14px" }, h("span", { class: "muted", text: "有改动还没存进账号" }), h("button", { class: "btn small solid", onclick: () => save("存好了") }, "保存")) : null, ...(L.length ? L.map(card) : [h("p", { class: "muted", text: "还没有图。点上面摆第一条街。" })])].filter(Boolean));
  }
  async function save(say) { try { takeMaps(await api.saveMaps(mine())); draft = null; keep(); toast(say); } catch (e) { toast(`没存上：${api.errText ? api.errText(e) : e.message}。先记在这台设备上了`, 4200); } if (!ed) list(); }

  /* ==================== 编辑页 ==================== */
  function edit(i) {
    const L = mine(); let m = L[i], tab = "lot", sel = null, cam = 0, z = 1, lift = 0, W = 0, H = 0, dpr = 1, raf = 0, last = 0, t0 = performance.now(), street = null, tipT = 0; const S = stage(), cache = new Map(), undo = [], redo = [], start = JSON.stringify(m);
    const cv = h("canvas"), mini = h("canvas", { class: "om-map" }), tip = h("div", { class: "om-tip", hidden: true }), panel = h("div", { class: "om-panel" }), view = h("div", { class: "om-view" }, cv, tip, mini, h("div", { class: "om-zoom" }, h("button", { class: "om-b", "aria-label": "缩小", onclick: () => zoom(1 / 1.3) }, "−"), h("button", { class: "om-b", "aria-label": "放大", onclick: () => zoom(1.3) }, "＋")));
    const name = h("button", { class: "om-name", onclick: rename }), un = h("button", { class: "om-b", "aria-label": "撤销", onclick: () => back(undo, redo) }, "↶"), re = h("button", { class: "om-b", "aria-label": "重做", onclick: () => back(redo, undo) }, "↷");
    ed = h("div", { class: "om-ed" }, h("div", { class: "om-top" }, h("button", { class: "om-b", onclick: leave }, "‹ 返回"), name, un, re, h("button", { class: "om-b", onclick: () => { stop(); play(m, resume); } }, "试玩"), h("button", { class: "om-b go", onclick: async () => { await save(m.at === "off" ? "存好了" : "存好了，玩家下一局就能玩到"); L2(); } }, "保存")), view, panel); document.body.append(ed); document.body.classList.add("no-scroll");
    const g = cv.getContext("2d"), ground = () => H * 0.82 + lift, gy = () => ground() / z, sx = (x) => (x - cam) * z, sy = (ht) => ground() - ht * z, wx = (px) => px / z + cam, wh = (py) => (ground() - py) / z;
    const L2 = () => { const k = mine().findIndex((q) => q.id === m.id); if (k >= 0) m = mine()[k]; sel = null; build(); paint(); }; /* 存完以后手上的图换成存好的那份 */
    const say = (t, ms = 2600) => { tip.textContent = t; tip.hidden = false; clearTimeout(tipT); tipT = setTimeout(() => { tip.hidden = true; }, ms); };
    function build() { for (const b of street ? street.lots : []) if (b.cv && !cache.has(b.key)) cache.set(b.key, { cv: b.cv, top: b.top, lamps: b.lamps, lit: b.lit }); street = S.st.street = ownStreet(m, cache); S.st.district = m.d; S.st.plats = street.plats; }
    /* 改一下：先记下改之前的，改完重拼、记在本机 */
    let held = null; const before = () => { held = JSON.stringify(m); }, after = () => { const now = JSON.stringify(m); if (held && held !== now) { undo.push(held); if (undo.length > 80) undo.shift(); redo.length = 0; } held = null; build(); keep(); paint(); }, change = (f) => { before(); f(); after(); };
    function back(a, b) { if (!a.length) return; b.push(JSON.stringify(m)); const o = JSON.parse(a.pop()); for (const k of Object.keys(m)) delete m[k]; Object.assign(m, o); sel = null; build(); keep(); paint(); }
    const obj = () => (sel && sel.g !== "home" ? m[sel.g][sel.i] : null), drop1 = () => { const q = obj(); if (!q) return; change(() => { m[sel.g] = q.k === "mirror" ? m.I.filter((o) => o.k !== "mirror") : m[sel.g].filter((o) => o !== q); sel = null; }); };

    /* ---------- 点到了什么 ---------- 小东西优先，再是平台，最后是房子 */
    const TALL = { bell: [44, 60], gun: [48, 66], fire: [24, 72], keg: [20, 46], crate: [20, 36], cask: [19, 42], grave: [20, 48], chest: [22, 38], idol: [36, 130], shrine: [26, 90], well: [38, 112], spring: [62, 92], mirror: [32, 104], vent: [24, 20], zip: [20, 110], lamp: [16, 126], lantern: [15, 68] };
    const boxOf = (s) => { if (s.g === "home") return [m.home - 22, 92, 44, 92]; const q = m[s.g][s.i]; if (!q) return null; if (s.g === "L") { const b = street.lots.find((o) => o.own === q); return b ? [b.x, b.top || 200, b.w, b.top || 200] : null; } if (s.g === "P") return q.k === "wall" ? [q.x, q.h, q.w, q.h] : q.k === "lift" ? [q.x, q.h + 14, q.w, q.h + 14] : [q.x, q.h + 12, q.w, 34]; const it = street.items.find((o) => o.own === q), [a, b] = TALL[q.k] || [20, 50]; return it ? [it.x - a, it.h + b, a * 2, b] : null; };
    function hit(x, ht, pad) { const on = (s, p) => { const b = boxOf(s); return b && x > b[0] - p && x < b[0] + b[2] + p && ht < b[1] + p && ht > b[1] - b[3] - p; }; for (let i = m.I.length - 1; i >= 0; i--) if (on({ g: "I", i }, pad)) return { g: "I", i }; if (on({ g: "home" }, 0)) return { g: "home" }; for (let i = m.P.length - 1; i >= 0; i--) if (on({ g: "P", i }, pad)) return { g: "P", i }; for (let i = m.L.length - 1; i >= 0; i--) if (on({ g: "L", i }, 0)) return { g: "L", i }; return null; }
    /* 选中以后能拉的点：平台两头拉宽窄，滑索拉另一头，升降台拉最高到哪 */
    const grips = () => { const q = obj(); if (!q) return []; if (sel.g === "P") { const mid = q.k === "wall" ? q.h / 2 : q.h; return [["l", q.x, mid], ["r", q.x + q.w, mid], ...(q.k === "lift" || q.k === "wall" ? [["t", q.x + q.w / 2, q.h]] : [])]; } return q.k === "zip" ? [["z", q.x1, q.h1 + 92]] : []; };

    /* ---------- 手指 ---------- 没选中的：拖 = 挪画面，点一下 = 选中；选中了的：拖 = 搬走；两根手指 = 放大缩小 */
    const pts = new Map(); let act = null, pinch = 0;
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, bound = () => { const w = W / z; cam = w >= m.W + 200 ? (m.W - w) / 2 : clamp(cam, -100, m.W + 100 - w); lift = clamp(lift, 0, Math.max(0, 660 * z - H * 0.8)); };
    function move(q, x, ht) { const g0 = sel.g; if (g0 === "home") { m.home = clamp(grid(x), 60, m.W - 60); return; } if (g0 === "L") { q.x = clamp(grid(x), 0, m.W - 60); return; } if (g0 === "P") { q.x = clamp(grid(x), 0, m.W - q.w); if (q.k !== "wall" && q.k !== "lift") q.h = clamp(grid(ht), 30, H_MAX); return; } const ox = q.x; q.x = clamp(grid(x), 20, m.W - 20); q.h = clamp(Math.round(ht), 0, H_MAX); if (q.k === "zip") q.x1 = clamp(q.x1 + q.x - ox, 30, m.W - 30); }
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); const [x, y] = at(e); pts.set(e.pointerId, [x, y]); if (pts.size === 2) { if (act && act.k !== "pan") after(); act = null; const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; } if (pts.size > 2) return;
      const gr = grips().map((q) => [q, Math.hypot(sx(q[1]) - x, sy(q[2]) - y)]).filter((q) => q[1] < 26).sort((a, b) => a[1] - b[1])[0]; if (gr) { before(); act = { k: "grip", id: gr[0][0] }; return; }
      const u = wx(x), v = wh(y), f = hit(u, v, 8 / z), b = sel && boxOf(sel); if (b && u > b[0] - 10 / z && u < b[0] + b[2] + 10 / z && v < b[1] + 10 / z && v > b[1] - b[3] - 10 / z && !(f && f.g === "I" && !(sel.g === "I" && sel.i === f.i))) { const q = obj(); before(); act = { k: "move", x, y, dx: u - (sel.g === "home" ? m.home : q.x), dh: v - (sel.g === "P" ? q.h : sel.g === "I" ? (street.items.find((o) => o.own === q) || q).h : 0), far: 0 }; return; }
      act = { k: "pan", x, y, cam, lift, far: 0, f }; });
    cv.addEventListener("pointermove", (e) => { if (!pts.has(e.pointerId)) return; const [x, y] = at(e); pts.set(e.pointerId, [x, y]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 20) zoom(d / pinch, (a[0] + b[0]) / 2); pinch = d; return; } if (!act) return; if (act.x != null) act.far = Math.max(act.far, Math.hypot(x - act.x, y - act.y));
      if (act.k === "pan") { if (act.far > 7) { cam = act.cam - (x - act.x) / z; lift = act.lift + (y - act.y); bound(); } return; } const u = wx(x), v = wh(y), q = obj();
      if (act.k === "grip" && q) { if (act.id === "z") { q.x1 = clamp(grid(u), 30, m.W - 30); q.h1 = clamp(grid(v - 92), 0, H_MAX); } else { const o = PLATS[q.k]; if (act.id === "r") q.w = clamp(grid(u) - q.x, o.w0, Math.min(o.w1, m.W - q.x)); else if (act.id === "l") { const r = q.x + q.w, w = clamp(r - grid(u), o.w0, Math.min(o.w1, r)); q.x = r - w; q.w = w; } else q.h = clamp(grid(v), q.k === "wall" ? 30 : 80, q.k === "wall" ? 200 : 520); } build(); }
      else if (act.k === "move" && act.far > 4) { act.px = x; act.py = y; move(q, u - act.dx, v - act.dh); build(); } });
    const up = (e) => { if (!pts.delete(e.pointerId)) return; if (pts.size) { if (pts.size === 1 && !act) { const [x, y] = [...pts.values()][0]; act = { k: "pan", x, y, cam, lift, far: 99 }; } return; } const a = act; act = null; if (!a) return; if (a.k === "pan") { if (a.far <= 7 && e.type === "pointerup") { sel = a.f; paint(); if (sel) say(sel.g === "home" ? "一开局站在这里。拖着挪" : `选中了${nameOf()}，再拖就是搬它`); } return; } after(); };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("wheel", (e) => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX)) zoom(Math.exp(-e.deltaY * 0.0016), at(e)[0]); else { cam += e.deltaX / z; bound(); } }, { passive: false });
    function zoom(k, px = W / 2) { const u = wx(px), z0 = z; z = clamp(z * k, 0.22, 1.5); lift *= z / z0; cam = u - px / z; bound(); }
    mini.addEventListener("pointerdown", (e) => { const go = (q) => { const r = mini.getBoundingClientRect(); cam = clamp((q.clientX - r.left) / r.width, 0, 1) * m.W - W / z / 2; bound(); }; mini.setPointerCapture(e.pointerId); go(e); mini.onpointermove = go; mini.onpointerup = mini.onpointercancel = () => { mini.onpointermove = null; }; });

    /* ---------- 放新的 ---------- */
    const nameOf = () => { const q = obj(); return !q ? "" : sel.g === "L" ? LOTS_NAME[q.k] : sel.g === "P" ? PLATS[q.k].name : infoAny(q.k).name; };
    const room = (kind, k) => (kind === "L" ? m.L.length < 26 : kind === "P" ? m.P.length < 90 : m.I.filter((q) => q.k === k).length + (k === "mirror" ? 1 : 0) < infoAny(k).cap);
    function put(kind, k, x = wx(W / 2), ht = null) {
      if (!room(kind, k)) return say(kind === "I" ? `${infoAny(k).name}最多 ${infoAny(k).cap} 个` : "放满了，先删掉几个");
      change(() => { x = grid(x);
        if (kind === "L") { const s = Math.floor(Math.random() * 1e9), w = ownStreet({ ...m, L: [{ k, x: 0, s }], P: [], I: [] }).lots[0].w; m.L.push({ k, x: clamp(grid(x - w / 2), 0, m.W - 60), s }); }
        else if (kind === "P") { const o = PLATS[k]; m.P.push({ k, x: clamp(grid(x - o.w / 2), 0, m.W - o.w), w: o.w, h: k === "wall" || k === "lift" || ht == null ? o.h : clamp(grid(ht), 30, H_MAX) }); }
        else { const u = clamp(x, 20, m.W - 20), q = { k, x: u, h: ht == null ? 0 : clamp(Math.round(ht), 0, H_MAX) }; if (k === "zip") { const far = u + 460 < m.W - 40 ? u + 460 : u - 460; if (ht == null) q.h = 220; q.x1 = far; q.h1 = 40; } if (k === "lamp" || k === "lantern") q.c = LAMP_COL[0]; m.I.push(q); if (k === "mirror") m.I.push({ k, x: clamp(u < m.W / 2 ? m.W - 120 : 120, 20, m.W - 20), h: 0 }); }
        sel = { g: kind, i: m[kind].length - (k === "mirror" ? 2 : 1) }; });
      say(k === "mirror" ? "放了一对：另一面在街的另一头，都能拖" : k === "zip" ? "拖亮着的那个点，改滑到哪" : `放好了。拖着搬，${kind === "P" ? "拉两头的点改宽窄" : "下面能改"}`); }

    /* ---------- 下面的格子 ---------- */
    const thumbs = new Map();
    function thumb(kind, k) { /* 小图：直接用真的画法画一个 */
      const id = kind + k + m.d; if (thumbs.has(id)) return thumbs.get(id); const c = h("canvas"), d = 2, w = 76, ht = 62; c.width = w * d; c.height = ht * d; const q = c.getContext("2d"), one = { ...blank(m.d), W: 2400, L: [], P: [], I: [] }; let bw = 120, bh = 90, x0 = 600;
      if (kind === "L") one.L = [{ k, x: 600, s: 5 }]; else if (kind === "P") { const o = PLATS[k]; one.P = [{ k, x: 600, w: o.w, h: k === "lift" ? 120 : k === "wall" ? 58 : 60 }]; bw = o.w + 20; bh = k === "lift" ? 226 : 96; } else { one.I = [{ k, x: 660, h: 0, x1: 860, h1: 0, ...(k === "fire" ? { on: 1 } : {}) }]; const [a, b] = TALL[k]; bw = a * 2 + 22; bh = b + 12; x0 = 660 - bw / 2; }
      const s = stage(); s.st.street = ownStreet(one); s.st.district = m.d; if (kind === "L") { const b = s.SK.sprite(s.st.street.lots[0]); bw = b.w + 16; bh = b.top + 8; x0 = 592; } else if (kind === "P") x0 = 590;
      const zz = Math.min(w / bw, (ht - 5) / bh); q.setTransform(d * zz, 0, 0, d * zz, 0, 0); q.translate((w / zz - bw) / 2 - x0, (ht - 4) / zz - 300); s.SK.draw(q, 0, 2400, 0.4); thumbs.set(id, c); return c; } /* 300：stage 里一开始的地面 */
    const copyOf = (c) => { const o = h("canvas"); o.width = c.width; o.height = c.height; o.getContext("2d").drawImage(c, 0, 0); return o; };
    function item(kind, k, t) { const b = h("button", { class: "om-it", type: "button", disabled: !room(kind, k) }, copyOf(thumb(kind, k)), t), below = () => panel.getBoundingClientRect().top >= view.getBoundingClientRect().bottom - 4; let st = null;
      /* 点一下：放在屏幕中间。往街上拖：拖到哪放到哪（格子在下面就往上拖，在右边就往左拖；顺着格子滑是翻格子，不算拖） */
      b.addEventListener("pointerdown", (e) => { st = { x: e.clientX, y: e.clientY, id: e.pointerId, g: null }; });
      b.addEventListener("pointermove", (e) => { if (!st || st.id !== e.pointerId) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (!st.g && (e.pointerType === "mouse" ? Math.hypot(dx, dy) > 9 : below() ? -dy > 14 && -dy > Math.abs(dx) * 0.6 : -dx > 14 && -dx > Math.abs(dy) * 0.6)) { b.setPointerCapture(e.pointerId); st.g = copyOf(thumb(kind, k)); st.g.className = "om-ghost"; document.body.append(st.g); } if (st.g) { st.g.style.left = e.clientX + "px"; st.g.style.top = e.clientY + "px"; } });
      const end = (e) => { if (!st) return; const q = st; st = null; if (q.g) { q.g.remove(); b.dataset.drag = 1; setTimeout(() => { delete b.dataset.drag; }, 60); const r = cv.getBoundingClientRect(); if (e.type === "pointerup" && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) put(kind, k, wx(e.clientX - r.left), Math.max(0, wh(e.clientY - r.top))); } };
      b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end); b.addEventListener("click", () => { if (!b.dataset.drag) put(kind, k); }); return b; }
    let pal = h("div", { class: "om-pal" });
    const btn = (t, f, cls = "", off = false) => h("button", { class: "om-b " + cls, type: "button", disabled: off, onclick: f }, t);
    function paint() {
      name.textContent = m.name + " ✎"; un.disabled = !undo.length; re.disabled = !redo.length; const q = obj();
      if (sel && sel.g === "home") { panel.replaceChildren(h("div", { class: "om-sel" }, h("div", { class: "om-t" }, h("b", { text: "出生点" }), "一开局站在这里"), btn("◀", () => change(() => { m.home = clamp(m.home - 10, 60, m.W - 60); })), btn("▶", () => change(() => { m.home = clamp(m.home + 10, 60, m.W - 60); })), btn("好了", () => { sel = null; paint(); }, "go"))); return; }
      if (q) { const g0 = sel.g, side = (d) => change(() => move(q, q.x + d, g0 === "P" ? q.h : q.h)), info = g0 === "L" ? "房子站在地上，左右拖" : g0 === "P" ? PLATS[q.k].tip : infoAny(q.k).tip;
        panel.replaceChildren(h("div", { class: "om-sel" }, h("div", { class: "om-t" }, h("b", { text: nameOf() }), info), btn("◀", () => side(-10)), btn("▶", () => side(10)),
          g0 === "P" ? btn("▲", () => change(() => { q.h = clamp(q.h + 10, 30, H_MAX); })) : null, g0 === "P" ? btn("▼", () => change(() => { q.h = clamp(q.h - 10, 30, H_MAX); })) : null, g0 === "P" ? btn("窄", () => change(() => { q.w = Math.max(PLATS[q.k].w0, q.w - 20); })) : null, g0 === "P" ? btn("宽", () => change(() => { q.w = Math.min(PLATS[q.k].w1, q.w + 20, m.W - q.x); })) : null,
          g0 === "P" && q.k === "deck" ? btn(q.bare ? "架子：没有" : "架子：有", () => change(() => { q.bare ? delete q.bare : (q.bare = 1); })) : null, g0 === "P" && q.k !== "wall" ? btn("道具：" + (q.prize === "heal" ? "回血" : q.prize === "energy" ? "能量" : "没有"), () => change(() => { q.prize = q.prize === "heal" ? "energy" : q.prize === "energy" ? undefined : "heal"; if (!q.prize) delete q.prize; })) : null,
          g0 === "L" ? btn("换个样子", () => change(() => { q.s = Math.floor(Math.random() * 1e9); })) : null, g0 === "L" ? btn(q.bare ? "自带箱子：不要" : "自带箱子：要", () => change(() => { q.bare ? delete q.bare : (q.bare = 1); })) : null,
          q.k === "fire" ? btn(q.on ? "一开始：亮着" : "一开始：没点", () => change(() => { q.on ? delete q.on : (q.on = 1); })) : null, q.k === "grave" ? btn("换个样子", () => change(() => { q.s ? delete q.s : (q.s = 1); })) : null,
          ...(q.k === "lamp" || q.k === "lantern" ? LAMP_COL.map((c) => h("button", { class: "om-dot" + ((q.c || LAMP_COL[0]) === c ? " on" : ""), style: `background:${c}`, "aria-label": "灯的颜色", onclick: () => change(() => { q.c = c; }) })) : []),
          q.k !== "mirror" ? btn("复制", () => { if (!room(g0, q.k)) return say("放满了"); change(() => { const o = copy(q), b = boxOf(sel); o.x = clamp(o.x + (g0 === "L" ? grid(b[2]) + 30 : g0 === "P" ? q.w + 30 : 50), 0, m.W - 60); if (o.k === "zip") o.x1 = clamp(o.x1 + 50, 30, m.W - 30); m[g0].push(o); sel = { g: g0, i: m[g0].length - 1 }; }); }) : null, btn("删掉", drop1, "bad"), btn("好了", () => { sel = null; paint(); }, "go"))); return; }
      const tabs = [["lot", "房子"], ["plat", "平台"], ["item", "东西"], ["lamp", "灯"], ["all", "整条街"]], x = pal.scrollLeft, y = pal.scrollTop, was = pal.dataset.tab; pal = h("div", { class: tab === "all" ? "om-sel" : "om-pal", "data-tab": tab });
      if (tab === "lot") pal.append(...Object.keys(LOTS_NAME).map((k) => item("L", k, LOTS_NAME[k]))); else if (tab === "plat") pal.append(...Object.keys(PLATS).map((k) => item("P", k, PLATS[k].name))); else if (tab === "item") pal.append(...Object.keys(THINGS).map((k) => item("I", k, THINGS[k].name))); else if (tab === "lamp") pal.append(...Object.keys(LAMPS).map((k) => item("I", k, LAMPS[k].name)));
      else pal.append(...NAMES.map((t, d) => btn(t, () => change(() => { m.d = d; }), m.d === d ? "on" : "")), btn("短一点", () => change(() => { m.W = Math.max(W_MIN, m.W - 400); fit(); }), "", m.W <= W_MIN), btn("长一点", () => change(() => { m.W = Math.min(W_MAX, m.W + 400); }), "", m.W >= W_MAX), h("span", { class: "muted", style: "align-self:center;font-size:13px", text: `长 ${m.W}` }), btn("看出生点", () => { sel = { g: "home" }; cam = m.home - W / z / 2; bound(); paint(); }), btn("随机来一条", () => change(() => { const o = randomMap(m.d); Object.assign(m, { W: o.W, home: o.home, L: o.L, P: o.P, I: o.I }); })), btn("清空", () => change(() => { m.L = []; m.P = []; m.I = []; }), "bad"));
      panel.replaceChildren(h("div", { class: "om-tabs" }, tabs.map(([k, t]) => btn(t, () => { tab = k; paint(); }, tab === k ? "on" : ""))), pal); if (was === tab) { pal.scrollLeft = x; pal.scrollTop = y; }
    }
    const fit = () => { m.home = clamp(m.home, 60, m.W - 60); for (const q of m.L) q.x = clamp(q.x, 0, m.W - 260); for (const q of m.P) q.x = clamp(q.x, 0, m.W - q.w); for (const q of m.I) { q.x = clamp(q.x, 20, m.W - 20); if (q.k === "zip") q.x1 = clamp(q.x1, 30, m.W - 30); } };

    /* ---------- 画 ---------- */
    function frame(t) {
      raf = requestAnimationFrame(frame); if (t - last < (act || pts.size ? 15 : 45)) return; last = t; const r = view.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (r.width !== W || r.height !== H || d !== dpr) { const first = !W; W = r.width; H = r.height; dpr = d; cv.width = W * d; cv.height = H * d; if (first) { z = clamp(H / 560, 0.4, 0.9); cam = m.home - W / z / 2; } bound(); mini.width = mini.clientWidth * 2; mini.height = mini.clientHeight * 2; }
      if (act && act.k === "move" && act.px != null && (act.px < 34 || act.px > W - 34)) { cam += (act.px < 34 ? -1 : 1) * 9 / z; bound(); move(obj(), wx(act.px) - act.dx, wh(act.py) - act.dh); build(); } /* 拖到边上：画面跟着走 */
      const time = (t - t0) / 1000, w = W / z, ht = H / z; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; sky(g, W, H, 2 + m.d, cam); g.setTransform(dpr * z, 0, 0, dpr * z, 0, 0); S.draw(g, w, ht, gy(), cam, time);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "rgba(6,4,14,.62)"; if (sx(0) > 0) g.fillRect(0, 0, sx(0), H); if (sx(m.W) < W) g.fillRect(sx(m.W), 0, W - sx(m.W), H);
      /* 出生点：一面小旗 */ { const x = sx(m.home), y = sy(0), k = Math.max(0.6, z); g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 86 * k); g.stroke(); g.fillStyle = "#ffe08a"; g.beginPath(); g.moveTo(x, y - 86 * k); g.lineTo(x + 34 * k, y - 75 * k); g.lineTo(x, y - 62 * k); g.fill(); g.font = `bold ${Math.round(12 * Math.max(0.9, k))}px system-ui`; g.textAlign = "center"; g.fillText("出生点", x, y - 94 * k); }
      const b = sel && boxOf(sel); if (b) { const p = 5; g.strokeStyle = "#ffe08a"; g.lineWidth = 2; g.setLineDash([7, 5]); g.strokeRect(sx(b[0]) - p, sy(b[1]) - p, b[2] * z + p * 2, b[3] * z + p * 2); g.setLineDash([]); for (const [, x, hh] of grips()) { g.fillStyle = "#1a1630"; g.beginPath(); g.arc(sx(x), sy(hh), 12, 0, 7); g.fill(); g.fillStyle = "#ffe08a"; g.beginPath(); g.arc(sx(x), sy(hh), 8, 0, 7); g.fill(); } }
      const q = mini.getContext("2d"), k = mini.width / m.W, mh = mini.height; q.clearRect(0, 0, mini.width, mh); q.fillStyle = "#5a5490"; for (const o of street.lots) q.fillRect(o.x * k, mh - 6 - Math.min(mh - 14, (o.top || 200) * 0.1), Math.max(2, o.w * k), Math.min(mh - 14, (o.top || 200) * 0.1)); q.fillStyle = "#a0e4e5"; for (const o of m.P) q.fillRect(o.x * k, mh - 8 - o.h * 0.1, Math.max(2, o.w * k), 3); q.fillStyle = "#ffc178"; for (const o of street.items) if (o.own) q.fillRect(o.x * k - 1.5, mh - 9 - o.h * 0.1, 3, 4); q.fillStyle = "#ffe08a"; q.fillRect(m.home * k - 1, 4, 3, mh - 8); q.strokeStyle = "#fff"; q.lineWidth = 2; q.strokeRect(clamp(cam * k, 1, mini.width - 4), 1, Math.min(w * k, mini.width - 2), mh - 2);
    }
    function rename() { const inp = h("input", { class: "txt", maxlength: "16", value: m.name, style: "width:100%;font-size:16px;padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--line);color:var(--text)" }), ok = () => { const v = inp.value.trim(); if (v) change(() => { m.name = v.slice(0, 16); }); close(); }, close = modal(h("h3", { text: "这条街叫什么" }), inp, h("p", { class: "muted", text: "开打的时候，屏幕中间会写出来。" }), h("div", { class: "row" }, h("button", { class: "btn", onclick: () => close() }, "算了"), h("button", { class: "btn solid", onclick: ok }, "好了"))); inp.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") ok(); }); inp.focus(); }
    const keys = (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "") || document.querySelector(".om-play")) return; const c = e.ctrlKey || e.metaKey; if (c && e.code === "KeyZ") { e.preventDefault(); e.shiftKey ? back(redo, undo) : back(undo, redo); } else if (c && e.code === "KeyY") { e.preventDefault(); back(redo, undo); } else if (e.code === "Delete" || e.code === "Backspace") drop1(); else if (e.code === "Escape") { sel = null; paint(); } else if (/^Arrow/.test(e.code)) { e.preventDefault(); const q = obj(), d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.code]; if (q) change(() => move(q, q.x + d[0], q.h + d[1])); else { cam += d[0] * 8 / z; bound(); } } };
    function stop() { cancelAnimationFrame(raf); removeEventListener("keydown", keys); ed.hidden = true; ed.style.display = "none"; } function resume() { ed.hidden = false; ed.style.display = ""; document.body.classList.add("no-scroll"); addEventListener("keydown", keys); last = 0; raf = requestAnimationFrame(frame); }
    function gone() { stop(); S.SK.drop(street); for (const q of cache.values()) { if (q.cv) q.cv.width = 0; if (q.lit) q.lit.width = 0; } ed.remove(); ed = null; document.body.classList.remove("no-scroll"); } edit.close = gone;
    function leave() { if (!dirty()) { gone(); list(); return; } const close = modal(h("h3", { text: "存不存？" }), h("p", { class: "muted", text: m.at === "off" ? "先放着的话，改动记在这台设备上，下次还在。" : "这张玩家能玩到。存了，他们下一局就是新的样子。" }), h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: () => { close(); const o = JSON.parse(start); for (const k of Object.keys(m)) delete m[k]; Object.assign(m, o); keep(); gone(); list(); } }, "不要这次改的"), h("button", { class: "btn", onclick: () => { close(); gone(); list(); } }, "先放着"), h("button", { class: "btn solid", onclick: async () => { close(); gone(); await save("存好了"); } }, "保存"))); }
    build(); paint(); resume(); say("点一下选中，再拖就是搬走；两根手指放大缩小", 4200);
  }

  /* ==================== 试玩 ==================== 不给源晶、不算成绩、不算任务，想怎么试都行 */
  async function play(m, done) {
    const { createGame } = await import("./game.js?v="), id = (() => { try { return localStorage.getItem("msj_char"); } catch (_) { return ""; } })(), c = CHARACTERS.find((q) => q.id === id) || CHARACTERS[0]; let game = null, calm = true;
    const canvas = h("canvas"), overlay = h("div", { class: "overlay", hidden: true }), makePad = () => touchControls((a, d) => game && game.press(a, d), { ranged: c.style === "ranged", char: c, skillPct: () => (game && game.skillPct ? game.skillPct() : 0) }); let pad = makePad();
    const nb = h("div", { class: "night-btns", hidden: true }), fs = h("div", { class: "fs-game night-fs om-play" + (touch() ? " touch" : "") }, canvas, h("button", { class: "pause-btn", "aria-label": "暂停", onclick: () => pause() }, "❚❚"), nb, pad, overlay); document.body.append(fs); document.body.classList.add("no-scroll");
    const show = (t, p, ...b) => { overlay.replaceChildren(h("h2", { text: t }), h("p", { text: p }), h("div", { class: "ov-btns" }, b)); overlay._pick = null; overlay.hidden = false; }, go = () => { overlay.hidden = true; game.setPaused(false); };
    const out = () => { removeEventListener("keydown", key); document.removeEventListener("visibilitychange", vis); music.stop(); game && game.destroy(); game = null; fs.remove(); document.body.classList.remove("no-scroll"); done && done(); }, again = () => { overlay.hidden = true; game.setPaused(false); game.start(); };
    const foes = () => h("button", { class: "btn" + (calm ? "" : " solid"), onclick: () => { calm = !calm; if (calm) { const S = window.__mizpahStory && window.__mizpahStory(); if (S) S.foes = []; } pause(true); } }, calm ? "怪：先不出" : "怪：正常出");
    function pause(force) { if (!game || (!force && !overlay.hidden)) return; game.setPaused(true); show(`试玩 · ${m.name}`, "试玩不给源晶，不算成绩。", schemeToggle(() => { const n = makePad(); fs.replaceChild(n, pad); pad = n; }), foes(), sfxToggle(h), musicToggle(h), h("button", { class: "btn solid", onclick: go }, "继续"), h("button", { class: "btn", onclick: again }, "重新来"), h("button", { class: "btn ghost", onclick: out }, "回去接着摆")); }
    const key = (e) => { const i = ["Digit1", "Digit2", "Digit3"].indexOf(e.code); if (i >= 0 && overlay._pick) { overlay._pick(i); return; } if (keyAction(e.code) === "pause") { e.preventDefault(); overlay.hidden ? pause() : overlay._pick || go(); } }, vis = () => document.hidden && pause();
    addEventListener("keydown", key); document.addEventListener("visibilitychange", vis);
    game = createGame(canvas, c, { region: "old", mode: "normal", map: copy(m), calm: () => calm, bottomSpace: touch() ? 170 : 0, extraBless: poolOf(c.id, { [c.id]: { lv: 10 } }, c.name), onNight: () => {}, onWin: () => {}, onChoice: (L, pick) => { overlay.replaceChildren(h("h2", { text: "挑一个天赋" }), h("div", { class: "ov-btns" }, L.map((o) => h("button", { class: "btn", onclick: () => { overlay._pick = null; overlay.hidden = true; pick(o.id); } }, `${o.name}：${o.desc}`)))); overlay._pick = (i) => { if (L[i]) { overlay._pick = null; overlay.hidden = true; pick(L[i].id); } }; overlay.hidden = false; }, onGameOver: () => show("倒下了", "试玩不算成绩。", h("button", { class: "btn solid", onclick: again }, "再来"), h("button", { class: "btn", onclick: out }, "回去接着摆")) });
    requestAnimationFrame(() => { if (!game) return; game.start(); music.start(() => (game ? game.mood() : null)); toast("先不出怪，随便走走。想打，点暂停把怪打开", 4200); }); play.close = out;
  }
  list(); setCleanup(() => { if (play.close && document.querySelector(".om-play")) play.close(); if (ed && edit.close) edit.close(); });
}

/* 随机拼的一条街拆成能改的：房子照抄（样子也一样），路边的火盆、箱子、断墙也搬过来 */
export function randomMap(d) {
  const s = makeStreet(Math.floor(Math.random() * 1e9), d), free = s.items.filter((q) => ["fire", "keg", "well", "idol"].includes(q.k) && q.h === 0 && !s.lots.some((b) => q.x > b.x && q.x < b.x + b.w));
  return clean({ name: "我的街", d, W: s.W, home: s.home, L: s.lots.map((b) => ({ k: b.id, x: Math.round(b.x / 10) * 10, s: b.seed })), P: s.plats.filter((p) => p.kind === "wall").map((p) => ({ k: "wall", x: p.x, w: p.w, h: p.h })), I: [...free.map((q) => ({ k: q.k, x: q.x, h: 0 })), { k: "mirror", x: 84, h: 0 }, { k: "mirror", x: s.W - 84, h: 0 }] });
}
