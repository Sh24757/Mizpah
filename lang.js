/* 英文版（2026-12-31，站长：「搞个英文版，可以在中文和英文中切换」）。
   中文代码一个字不用改：切到英文时，这里把网页上、游戏画面里的中文对着 lang-en.js 换成英文；中文版不会加载这两个文件。
   怎么找英文（t）：一整句一样的 → 只有数字不一样的 → 带空位的（「第 {0} 夜」）→ 拆成几段分别找；找不到就留着中文。
   玩家自己写的东西（聊天、书、信、名字）和百科正文不翻，见 KEEP。
   以后加了新的中文：在 lang-en.js 里照样加一行；没加也不会坏，只是那一句还是中文。站长在控制台输 mzMissing() 能看到这一趟碰到了哪些没翻的。
   这是普通脚本，不是模块：要赶在网站别的代码之前跑（index.html 开头那一小段叫它）。 */
(function () {
  "use strict";
  const D = window.MZ_EN; if (!D) return;
  const CJK = /[\u3400-\u9fff]/, CJKS = /[\u3400-\u9fff]/g, count = (s) => (s.match(CJKS) || []).length;
  const NAMES = Object.keys(D.names).sort((a, b) => b.length - a.length), nameRe = new RegExp("@(" + NAMES.join("|") + ")", "g");
  const fillNames = (e) => (e.indexOf("@") < 0 ? e : e.replace(nameRe, (_, n) => D.names[n]));

  /* ---------- 建表 ---------- */
  const exact = new Map(), byNum = new Map(), temps = [], phrases = new Map(), NUM = /\d+(?:\.\d+)?/g;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function add(zh, en0) {
    const en = fillNames(en0);
    if (/\{\d\}/.test(zh)) {
      const parts = zh.split(/(\{\d\})/), lits = parts.filter((p) => p && !/^\{\d\}$/.test(p)), key = lits.reduce((a, b) => (count(b) > count(a) ? b : a), "");
      if (!count(key)) return; const order = parts.filter((p) => /^\{\d\}$/.test(p)).map((p) => +p[1]);
      temps.push({ key, n: count(lits.join("")), en, order, src: "^" + parts.map((p) => (/^\{\d\}$/.test(p) ? "([\\s\\S]*?)" : esc(p))).join("") + "$", re: null });
      return;
    }
    exact.set(zh, en); const trimmed = zh.trim(); if (trimmed !== zh && !exact.has(trimmed)) exact.set(trimmed, en.trim());
    if (/\d/.test(zh)) { const k = zh.replace(NUM, "#"); if (!byNum.has(k)) byNum.set(k, [zh, en]); }
    if (zh.length > 1 || zh === "「" || zh === "」") { const c = zh[0], L = phrases.get(c) || []; L.push([zh, en]); phrases.set(c, L); }
  }
  for (const zh in D.text) add(zh, D.text[zh]); for (const n of NAMES) if (!exact.has(n)) add(n, D.names[n]);
  temps.sort((a, b) => b.n - a.n); for (const L of phrases.values()) L.sort((a, b) => b[0].length - a[0].length);

  /* ---------- 翻一句 ---------- */
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], PUN = { "，": ", ", "。": ". ", "、": ", ", "：": ": ", "；": "; ", "！": "!", "？": "?", "（": " (", "）": ")", "「": "\"", "」": "\"", "《": "\"", "》": "\"", "～": "–", "　": " " };
  const rules = (s) => s.replace(/(\d+(?:\.\d+)?)\s*万/g, (_, n) => Math.round(n * 1e4).toLocaleString("en-US")).replace(/(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*日/g, (_, y, m, d) => (MON[m - 1] ? `${MON[m - 1]} ${d}${y ? ", " + y : ""}` : _)).replace(/(\d{4})\s*年/g, "$1");
  const tidy = (s) => s.replace(/ +('s\b|[,.;:!?)])/g, "$1").replace(/('s ") +/g, "$1").replace(/ {2,}/g, " ");
  function swapNums(zh, en, s) { /* 数字不一样（站长在网页上改过数值）：英文里对应的数字跟着换；对不上就算了 */
    const a = zh.match(NUM) || [], b = s.match(NUM) || []; if (a.length !== b.length) return null; const m = new Map(); for (let i = 0; i < a.length; i++) { if (m.has(a[i]) && m.get(a[i]) !== b[i]) return null; m.set(a[i], b[i]); }
    for (const [x, y] of m) if (x !== y && !(en.match(NUM) || []).includes(x)) return null; return en.replace(NUM, (x) => (m.has(x) ? m.get(x) : x));
  }
  const missing = new Set(), cache = new Map();
  function look(s, deep) { /* 返回英文；没找到返回 null */
    if (!CJK.test(s)) return s; let r = exact.get(s); if (r != null) return r;
    const core = s.trim(); if (core !== s) { r = look(core, deep); return r == null ? null : s.slice(0, s.indexOf(core)) + r + s.slice(s.indexOf(core) + core.length); }
    if (/\d/.test(s)) { const k = byNum.get(s.replace(NUM, "#")); if (k && (r = swapNums(k[0], k[1], s)) != null) return r; }
    if (deep < 4) for (const q of temps) { if (s.indexOf(q.key) < 0) continue; const m = (q.re || (q.re = new RegExp(q.src))).exec(s); if (!m) continue;
      const v = []; let ok = true; for (let i = 1; i < m.length; i++) { const e = look(m[i], deep + 1); if (e == null && q.n < 2) { ok = false; break; } v[q.order[i - 1]] = e == null ? m[i] : e; } if (ok) return q.en.replace(/\{(\d)\}/g, (_, i) => v[i] ?? ""); }
    if (s.indexOf("\n") >= 0) { const L = s.split("\n").map((x) => look(x, deep + 1)); if (L.every((x) => x != null)) return L.join("\n"); }
    const w = rules(s); if (w !== s) { if (!CJK.test(w)) return w; r = look(w, deep + 1); if (r != null) return r; }
    return pieces(s);
  }
  function pieces(s) { /* 拆开找：每次挑最长的一段。大半都找不到就放弃 */
    let out = "", lost = 0; const all = count(s); for (let i = 0; i < s.length;) { const c = s[i], L = phrases.get(c); let hit = null; if (L) for (const p of L) if (s.startsWith(p[0], i)) { hit = p; break; }
      if (hit) { if (out && /[\w%"').!?]$/.test(out) && /^[\w(]/.test(hit[1])) out += " "; out += hit[1]; i += hit[0].length; if (/\w$/.test(out) && /[\w\u3400-\u9fff]/.test(s[i] || "")) out += " "; continue; }
      if (PUN[c]) out += PUN[c]; else { if (CJK.test(c)) lost++; out += c; } i++; }
    return lost * 5 > all * 2 ? null : tidy(rules(out));
  }
  function t(s) {
    if (typeof s !== "string" || !CJK.test(s)) return s; let r = cache.get(s); if (r !== undefined) return r;
    r = look(s, 0); if (r == null) { if (s.length > 1 && missing.size < 800) missing.add(s); r = s; } if (cache.size > 6000) cache.clear(); cache.set(s, r); return r;
  }

  /* ---------- 网页 ---------- */
  const KEEP = ".bubble,.bk-text,.tl-body,.entry .body,.yl-log,.yl-choices,.yl-name,.yl-sub,.tal-ch,.keep-zh,textarea,script,style,[contenteditable]", ATTR = ["placeholder", "title", "aria-label", "alt", "label"];
  const kept = (el) => !!(el && el.closest && el.closest(KEEP));
  function node(n) { if (n.nodeType === 3) { if (CJK.test(n.data) && !kept(n.parentElement)) { const r = t(n.data); if (r !== n.data) n.data = r; } } else if (n.nodeType === 1) tree(n); }
  function attrs(el) { for (const a of ATTR) { const v = el.getAttribute(a); if (v && CJK.test(v)) { const r = t(v); if (r !== v) el.setAttribute(a, r); } } }
  function tree(el) {
    if (!kept(el)) attrs(el); else if (el.matches("textarea")) { attrs(el); return; }
    const W = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), L = []; for (let n = W.nextNode(); n; n = W.nextNode()) if (n.nodeType === 3 ? CJK.test(n.data) : ATTR.some((a) => n.hasAttribute(a))) L.push(n);
    for (const n of L) if (n.nodeType === 3) node(n); else if (!n.parentElement || !kept(n.parentElement)) attrs(n);
  }
  new MutationObserver((M) => { for (const m of M) { if (m.type === "characterData") node(m.target); else if (m.type === "attributes") { if (!kept(m.target.parentElement)) attrs(m.target); } else for (const n of m.addedNodes) node(n); } })
    .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });

  /* ---------- 游戏画面 ---------- */
  /* 一个字的多半是图标（天赋的字、店招牌），留着 */
  const C = CanvasRenderingContext2D.prototype; for (const k of ["fillText", "strokeText", "measureText"]) { const f = C[k]; C[k] = function (s, ...a) { return f.call(this, typeof s === "string" && CJK.test(s) && (s.length > 1 || s === "磁" || s === "盾" || s === "怕") ? t(s) : s, ...a); }; }
  for (const k of ["alert", "confirm", "prompt"]) { const f = window[k]; window[k] = function (s, ...a) { return f.call(window, t(s), ...a); }; }
  window.mzT = t; window.mzMissing = () => [...missing];
})();
