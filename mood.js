// 首页氛围主题：永久解锁、切换、轻量粒子。扣费走 gem-aid.js，站长免买。
import { tune, byId } from "./tune.js?v=1798848859";
import { h } from "./util.js?v=1798848859";
import { sfx } from "./sfx.js?v=1798848859";
import { spendGems, readWallet } from "./gem-aid.js?v=1798848859";

/* 定价：不死长夜普通十夜大约 7000 源晶，英雄 5000～6000，第 2、3 批永久外观 2000～10000。本批首页氛围 4000～8000。 */
export const MOODS = [
  { id: "night", name: "夜色星灯", price: 0, desc: "原来的深夜底，远处几点淡星" },
  { id: "rain", name: "雨夜微灯", price: 4000, desc: "细雨斜落，窗边一圈暖黄灯光" },
  { id: "snow", name: "初雪星城", price: 5000, desc: "慢雪飘过城影，冷白里带一点金" },
  { id: "aurora", name: "极光穹顶", price: 6000, desc: "天顶淡彩慢慢扫过，不抢字" },
  { id: "crimson", name: "绯月潮汐", price: 8000, desc: "绯月低垂，潮雾贴着地面走" }
];

const DEFAULT = "night";
tune("gem.mood", byId(MOODS.filter((x) => x.price > 0)), { only: /\.price$/ }); /* 价格站长能在网页上改 */
const ids = new Set(MOODS.map((x) => x.id));
let api = null, signedIn = false, isAdmin = false, owned = new Set(), sel = DEFAULT, cacheUid = "";
let fx = null;

export const moodOf = (id) => MOODS.find((x) => x.id === id) || MOODS[0];
export const moodKey = (id) => "mood:" + id;

function cleanOwned(list) {
  const out = [];
  if (!Array.isArray(list)) return out;
  for (const x of list) {
    if (typeof x !== "string" || x.length > 40) continue;
    const id = x.startsWith("mood:") ? x.slice(5) : x;
    if (ids.has(id) && moodOf(id).price > 0) out.push(moodKey(id));
  }
  return [...new Set(out)];
}
function cleanSel(id) { return typeof id === "string" && ids.has(id) ? id : DEFAULT; }

export function moodOwned(id) {
  const item = moodOf(id);
  if (!item) return false;
  if (!item.price) return true;
  if (isAdmin) return true;
  return signedIn && owned.has(moodKey(id));
}

export function equippedMood() {
  return moodOwned(sel) ? sel : DEFAULT;
}

function rememberLocal() {
  if (!cacheUid) return;
  try { localStorage.setItem("msj_mood_" + cacheUid, JSON.stringify({ owned: [...owned], sel })); } catch (_) {}
}
function readLocal(uid) {
  try { return JSON.parse(localStorage.getItem("msj_mood_" + uid) || "null"); } catch (_) { return null; }
}

export function loadMoodSave(p) {
  owned = new Set(cleanOwned(p && p.moods));
  sel = cleanSel(p && p.moodSel);
  rememberLocal();
}

export function updateMoodAccess(user, a) {
  if (a) api = a;
  signedIn = !!user;
  isAdmin = user?.isAdmin === true;
  cacheUid = user ? user.uid : "";
  if (!user) { owned = new Set(); sel = DEFAULT; applyMood(DEFAULT); return; }
  const loc = readLocal(user.uid);
  if (loc) { owned = new Set(cleanOwned(loc.owned)); sel = cleanSel(loc.sel); }
  applyMood(equippedMood());
  if (api) api.getPlayer().then((p) => { if (api.user && api.user.uid === user.uid) { loadMoodSave(p); applyMood(equippedMood()); } }).catch(() => {});
}

export async function refreshMood(a = api) {
  if (!a || !a.user) return null;
  try {
    const p = await a.getPlayer();
    if (a.user) loadMoodSave(p);
    applyMood(equippedMood());
    return p;
  } catch (_) { return null; }
}

async function saveSel(id) {
  sel = cleanSel(id);
  rememberLocal();
  applyMood(equippedMood());
  if (!api || !api.user) return;
  const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] };
  await api.savePlayer({ ...p, moodSel: sel });
}

export async function equipMood(id) {
  if (!ids.has(id)) return "没有这套氛围";
  if (!moodOwned(id)) return "还没解锁这套";
  await saveSel(id);
  sfx.tap();
  return null;
}

const buying = new Set();
export async function buyMood(id) {
  const item = moodOf(id);
  if (!item || !item.price) return "这套不用买";
  if (!api || !api.user) return "登录后才能用源晶购买";
  if (moodOwned(id)) return null;
  const key = api.user.uid + ":" + id;
  if (buying.has(key)) return "正在购买，请稍等";
  buying.add(key);
  try {
    const w = await readWallet(api);
    if (!w.ok) return w.why;
    if (moodOwned(id) || (Array.isArray(w.player.moods) && w.player.moods.includes(moodKey(id)))) {
      loadMoodSave(w.player); return null;
    }
    const r = await spendGems(api, item.price, (p) => (Array.isArray(p.moods) && p.moods.includes(moodKey(id)) ? null : {
      moods: cleanOwned([...(p.moods || []), moodKey(id)]),
      moodSel: id
    }));
    if (!r.ok) return r.why;
    await refreshMood(api);
    return null;
  } catch (e) {
    return ((api.errText && api.errText(e)) || "现在存不上") + "。如果源晶已扣，刷新后会补上这套氛围";
  } finally { buying.delete(key); }
}

function reduced() {
  return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function mobile() {
  return innerWidth < 760 || (matchMedia && matchMedia("(pointer: coarse)").matches);
}

function spawn(kind, w, h) {
  const n = reduced() ? 0 : mobile() ? (kind === "rain" ? 28 : 18) : (kind === "rain" ? 46 : 28);
  const parts = [];
  for (let i = 0; i < n; i++) {
    if (kind === "rain") parts.push({ x: Math.random() * w, y: Math.random() * h, l: 8 + Math.random() * 10, v: 7 + Math.random() * 5, a: 0.18 + Math.random() * 0.22 });
    else if (kind === "snow") parts.push({ x: Math.random() * w, y: Math.random() * h, r: 1.4 + Math.random() * 2.2, v: 0.35 + Math.random() * 0.55, drift: (Math.random() - 0.5) * 0.4, a: 0.5 + Math.random() * 0.4 });
    else if (kind === "aurora") parts.push({ x: Math.random() * w, y: h * (0.04 + Math.random() * 0.28), w: 70 + Math.random() * 120, hue: 140 + Math.random() * 90, v: 0.18 + Math.random() * 0.28, a: 0.12 + Math.random() * 0.12 });
    else if (kind === "crimson") parts.push({ x: Math.random() * w, y: h * (0.55 + Math.random() * 0.4), r: 18 + Math.random() * 36, v: 0.12 + Math.random() * 0.2, a: 0.06 + Math.random() * 0.08 });
    else parts.push({ x: Math.random() * w, y: Math.random() * h * 0.55, r: 0.6 + Math.random() * 1.1, tw: Math.random() * Math.PI * 2, a: 0.25 + Math.random() * 0.4 });
  }
  return parts;
}

function drawMood(g, kind, parts, w, h, t) {
  g.clearRect(0, 0, w, h);
  if (kind === "rain") {
    g.strokeStyle = "rgba(186,210,230,.55)"; g.lineWidth = 1;
    for (const p of parts) {
      p.y += p.v; p.x -= 1.1;
      if (p.y > h) { p.y = -12; p.x = Math.random() * w; }
      if (p.x < -8) p.x = w + 4;
      g.globalAlpha = p.a; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 3, p.y + p.l); g.stroke();
    }
    const lamp = g.createRadialGradient(w * 0.82, h * 0.18, 8, w * 0.82, h * 0.18, Math.min(w, h) * 0.38);
    lamp.addColorStop(0, "rgba(243,210,122,.16)"); lamp.addColorStop(1, "rgba(243,210,122,0)");
    g.globalAlpha = 1; g.fillStyle = lamp; g.fillRect(0, 0, w, h);
  } else if (kind === "snow") {
    for (const p of parts) {
      p.y += p.v; p.x += Math.sin(t / 900 + p.x) * 0.25 + p.drift;
      if (p.y > h) { p.y = -6; p.x = Math.random() * w; }
      g.globalAlpha = p.a; g.fillStyle = "#eef4ff";
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    }
  } else if (kind === "aurora") {
    for (const p of parts) {
      p.x += p.v; if (p.x > w + 40) p.x = -p.w;
      const grd = g.createLinearGradient(p.x, p.y, p.x + p.w, p.y + 18);
      grd.addColorStop(0, `hsla(${p.hue},70%,68%,0)`);
      grd.addColorStop(0.5, `hsla(${p.hue},70%,68%,${p.a})`);
      grd.addColorStop(1, `hsla(${p.hue + 40},70%,70%,0)`);
      g.globalAlpha = 1; g.fillStyle = grd; g.fillRect(p.x, p.y + Math.sin(t / 1400 + p.x) * 8, p.w, 16);
    }
  } else if (kind === "crimson") {
    const moon = g.createRadialGradient(w * 0.78, h * 0.16, 6, w * 0.78, h * 0.16, 70);
    moon.addColorStop(0, "rgba(255,150,160,.28)"); moon.addColorStop(1, "rgba(255,80,100,0)");
    g.globalAlpha = 1; g.fillStyle = moon; g.beginPath(); g.arc(w * 0.78, h * 0.16, 70, 0, Math.PI * 2); g.fill();
    for (const p of parts) {
      p.x += p.v; if (p.x > w + p.r) p.x = -p.r;
      g.globalAlpha = p.a; g.fillStyle = "rgba(180,70,90,.55)";
      g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 0.38, 0, 0, Math.PI * 2); g.fill();
    }
  } else {
    for (const p of parts) {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t / 700 + p.tw));
      g.globalAlpha = p.a * tw; g.fillStyle = "#f3e9cc";
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalAlpha = 1;
}

export function stopMood() {
  if (!fx) return;
  cancelAnimationFrame(fx.raf); fx.raf = 0;
  fx.canvas.remove();
  fx = null;
  document.body.classList.remove("mood-home");
  document.body.removeAttribute("data-mood");
}

export function applyMood(id) {
  const kind = ids.has(id) ? id : DEFAULT;
  document.body.dataset.mood = kind;
}

export function mountHomeMood(kind) {
  stopMood();
  const id = ids.has(kind) ? kind : equippedMood();
  applyMood(id);
  document.body.classList.add("mood-home");
  const canvas = h("canvas", { class: "mood-fx", "aria-hidden": "true" });
  document.body.append(canvas);
  const state = { canvas, raf: 0, kind: id, parts: [], w: 0, h: 0 };
  fx = state;
  const fit = () => {
    const dpr = Math.min(mobile() ? 1.25 : 1.5, window.devicePixelRatio || 1);
    state.w = innerWidth; state.h = innerHeight;
    canvas.width = Math.floor(state.w * dpr); canvas.height = Math.floor(state.h * dpr);
    canvas.style.width = state.w + "px"; canvas.style.height = state.h + "px";
    const g = canvas.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    state.parts = spawn(id, state.w, state.h);
    return g;
  };
  let g = fit();
  const onResize = () => { if (fx === state) g = fit(); };
  addEventListener("resize", onResize);
  const tick = (t) => {
    if (fx !== state) { removeEventListener("resize", onResize); return; }
    if (!document.hidden) drawMood(g, id, state.parts, state.w, state.h, t);
    state.raf = requestAnimationFrame(tick);
  };
  if (reduced()) drawMood(g, id, state.parts, state.w, state.h, 0);
  else state.raf = requestAnimationFrame(tick);
  return () => { removeEventListener("resize", onResize); stopMood(); };
}

export function paintMoodPreview(canvas, kind) {
  if (!canvas) return;
  const id = ids.has(kind) ? kind : DEFAULT;
  const box = canvas.parentElement;
  const w = Math.max(160, (box && box.clientWidth) || 320), h = Math.max(88, (box && box.clientHeight) || 108);
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
  const g = canvas.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawMood(g, id, spawn(id, w, h), w, h, 800);
}
