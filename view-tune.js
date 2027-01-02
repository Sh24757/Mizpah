/* 站长编辑（#tune，2026-12-29，站长：「给我站长权限我可以自己修改价格。反正只要是数字我就能修改，当然还有简介，角色简介之类的」）。
   改好点保存，存进数据库（backend.js 的 saveTune），玩家那边读到就换上（tune.js）。每一项叫什么、能填多少在 tune-map.js。
   没保存的改动放在 draft 里，在几页之间来回看不会丢；这台设备上也记一份（KEEP），刷新、关掉网页再回来还在。
   没存就离开：站内换到别的页会弹窗问，关网页时浏览器自己会问。 */
import { h, toast, modal } from "./util.js?v=1798874049";
import { CHARACTERS, CLASS_OF, CURRENCY, DAWN, costOf } from "./characters.js?v=1798874049";
import { defaultOf, saved, take, okValue } from "./tune.js?v=1798874049";
import { SKIN_INFO, SKIN_PRICE, allSkinsFor, skinTexts, shelved, tierPrices } from "./skins.js?v=1798874049";
import { SPELLS } from "./spells.js?v=1798874049";
import { LOOKS, LOOK_KIND } from "./looks.js?v=1798874049";
import { MOODS } from "./mood.js?v=1798874049";
import { SOCIAL, CHEERS } from "./social.js?v=1798874049";
import { SPECIES, OLD } from "./foes.js?v=1798874049";
import { STATS, ENERGY, OWN, HERO_TEXT, FOE, DIFFS, DIFF_ROWS, UNIT, show, back, wrong, findOld } from "./tune-map.js?v=1798874049";
import { GEM_DAY, GEM_WEEK, GEM_GOAL } from "./quests.js?v=1798874049";
/* 这几个只为了让它们把自己的表登记上 */
import {} from "./gaoerde.js?v=1798874049";
import {} from "./kairi.js?v=1798874049";
import {} from "./pulis.js?v=1798874049";
import {} from "./meimo.js?v=1798874049";
import {} from "./yangu.js?v=1798874049";
import {} from "./duel-tank.js?v=1798874049";
import {} from "./huona.js?v=1798874049";
import {} from "./beike.js?v=1798874049";
import {} from "./luoyin.js?v=1798874049";
import {} from "./xiling.js?v=1798874049";
import {} from "./night.js?v=1798874049";
import {} from "./gem-aid.js?v=1798874049";
import {} from "./wish.js?v=1798874049";
import {} from "./view-lore.js?v=1798874049";
import {} from "./progress.js?v=1798874049";

const CSS = `
.tn-page{max-width:760px;margin:0 auto;padding-bottom:120px}
body:has(.tn-page) .yl{display:none}
.tn-page .page-head{margin-bottom:10px}
.tn-page>p.muted{font-size:14px;line-height:1.7;margin:0 0 14px}
.tn-nav{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin:0 0 20px}
.tn-nav a{position:relative;display:block;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:11px 8px;text-align:center;color:var(--text);text-decoration:none;line-height:1.35}
.tn-nav a small{display:block;color:var(--muted);font-size:12px}
.tn-nav a.has::after{content:"";position:absolute;top:7px;right:7px;width:8px;height:8px;border-radius:50%;background:var(--gold)}
.tn-page h3{font-family:var(--serif);color:var(--gold);font-size:19px;margin:0 0 10px}
.tn-box{background:var(--card);border:1px solid var(--line);border-radius:14px;margin:0 0 12px;padding:0 14px}
.tn-box>summary{font-family:var(--serif);color:var(--gold);font-size:18px;padding:13px 0;cursor:pointer}
.tn-row{border-top:1px solid var(--line);padding:11px 0}
.tn-line{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.tn-line>label{flex:1 1 150px;min-width:0;line-height:1.4}
.tn-line>label small{display:block;color:var(--muted);font-size:12px}
.tn-in{display:flex;align-items:center;gap:6px}
.tn-page input,.tn-page select,.tn-page textarea{background:var(--bg);border:1px solid var(--line);color:var(--text);border-radius:10px;font:inherit;font-size:16px;padding:9px 10px}
.tn-in input{width:92px;text-align:right}
.tn-in input.wide{width:112px}
.tn-in span{color:var(--muted);font-size:14px;min-width:1.2em}
.tn-row.on input,.tn-row.on textarea,.tn-row.on select{border-color:var(--gold)}
.tn-row.bad input,.tn-row.bad textarea{border-color:var(--danger)}
.tn-row textarea,.tn-row input.txt{width:100%;margin-top:7px;line-height:1.65;resize:vertical}
.tn-note{font-size:13px;color:var(--muted);margin-top:6px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.tn-note button{padding:6px 0;font-size:13px}
.tn-err{color:var(--danger);font-size:13px;margin-top:6px}
.tn-old{background:#3a2d12;border-radius:10px;padding:9px 11px;margin-top:8px;font-size:13px;line-height:1.6}
.tn-old b{color:var(--gold)}
.tn-old .btn{margin-top:7px;display:block}
.tn-find{position:sticky;top:0;z-index:5;background:var(--bg);padding:6px 0 10px;margin:0 0 8px}
.tn-find input{width:100%}
.tn-hit{margin:0 0 14px}
.tn-hit>a{display:inline-block;padding:4px 0;font-size:14px}
.tn-hit .tn-box{margin:4px 0 0}
.tn-hit .tn-row:first-child{border-top:0}
.tn-bar{position:fixed;z-index:38;left:0;right:0;bottom:0;background:var(--bg2);border-top:1px solid var(--line);padding:10px 14px calc(10px + env(safe-area-inset-bottom));display:flex;gap:10px;align-items:center;justify-content:center}
.tn-bar span{flex:0 1 300px;font-size:14px;line-height:1.4}
.tn-bar .btn{white-space:nowrap;min-height:42px}
`;

const KEEP = "msj_tune_draft";
let draft = (() => { try { const m = JSON.parse(localStorage.getItem(KEEP) || "{}"); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; } catch (_) { return {}; } })(); /* { 全名: 新值，null = 恢复默认 } */
const keepDraft = () => { try { Object.keys(draft).length ? localStorage.setItem(KEEP, JSON.stringify(draft)) : localStorage.removeItem(KEEP); } catch (_) {} };
const unsaved = () => Object.keys(draft).length + bad.size;
/* 关网页、刷新：还有没存的，让浏览器问一句（手机上有的浏览器不问，所以上面还记了一份） */
addEventListener("beforeunload", (e) => { if (unsaved()) { e.preventDefault(); e.returnValue = ""; } });
/* 换到站内别的页：弹窗问一句。编辑页自己的几页之间不问 */
function askLeave(back) {
  if (!unsaved() || /^#\/?tune/.test(location.hash)) return;
  const close = modal(h("h3", { text: `还有 ${unsaved()} 处改了没存` }), h("p", { class: "muted", text: "现在玩家看到的还是旧的。先放着的话，这台设备上会记着，下次打开站长编辑还在。" }),
    h("div", { class: "row" }, twice("btn ghost", "不要了", "再点一次，不要了", () => { draft = {}; bad.clear(); keepDraft(); close(); }), h("button", { class: "btn", onclick: () => close() }, "先放着"), h("button", { class: "btn solid", onclick: () => { close(); location.hash = back; } }, "回去保存")));
}
const bad = new Map(); /* 填错了还没改好的：全名 → { why, text }，有就不让存 */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = () => saved(); /* 已经存好的 */
const lived = (key) => { const m = base(), d = defaultOf(key); return okValue(key, m[key], d) ? m[key] : d; };
const val = (key) => (key in draft ? (draft[key] === null ? defaultOf(key) : draft[key]) : lived(key));
function put(key, v) {
  bad.delete(key);
  if (same(v, lived(key))) delete draft[key]; else draft[key] = same(v, defaultOf(key)) ? null : v;
}
const heroName = (c) => c.name.replace("最初的", "");
/* 点两次才算的按钮，跟网站别处买东西一样 */
function twice(cls, t, sure, go, off) { const b = h("button", { class: cls, type: "button", disabled: !!off, onclick: () => { if (b.dataset.sure) return go(); b.dataset.sure = "1"; b.textContent = sure; } }, t); return b; }
const priceSay = (v) => costOf(v).say;

let find = ""; /* 搜的字：点进结果那一页再回来还在 */
export async function viewTune({ api, $view, setCleanup }, r) {
  skinTexts();
  for (const k in draft) { const d = defaultOf(k), v = draft[k] === null ? d : draft[k]; if (d === undefined || !okValue(k, v, d) || same(v, lived(k))) delete draft[k]; } /* 上次记下的：那一项后来被删了、或者已经是这个数了，就不留 */
  const where = r.replace(/^tune-?/, "");
  const c = CHARACTERS.find((x) => "h-" + x.id === where);
  const page = h("div", { class: "tn-page" }), bar = h("div", { class: "tn-bar", hidden: true });
  $view.append(h("style", { text: CSS }), page, bar);
  { const back = "#" + r; setCleanup(() => setTimeout(() => askLeave(back), 0)); } /* 换页时会先收掉旧弹窗，等它收完再弹 */
  const rows = []; /* 这一页上每一行：重看一遍自己的提醒 */

  /* ---------- 底下的保存条 ---------- */
  let saving = false;
  function paintBar() {
    const n = Object.keys(draft).length; bar.hidden = !n && !bad.size;
    const go = h("button", { class: "btn solid", disabled: saving || !!bad.size || !n, onclick: save }, saving ? "正在存…" : "保存，让玩家看到");
    bar.replaceChildren(h("span", { text: bad.size ? `有 ${bad.size} 处填得不对，改好才能存` : `改了 ${n} 处，还没存` }),
      twice("btn ghost", "不要了", "再点一次，不要了", () => { draft = {}; bad.clear(); keepDraft(); draw(); }, saving), go);
  }
  async function save() {
    if (saving || bad.size) return;
    const send = { ...draft }; saving = true; paintBar();
    try {
      const map = await api.saveTune(send);
      for (const k in send) if (same(draft[k], send[k])) delete draft[k];
      take(map, true); saving = false; draw();
      toast(api.mode === "demo" ? "存在这台设备上了（没连上服务器，玩家看不到）" : "存好了。玩家没在打的马上换上，正在打的下一局换");
    } catch (e) { saving = false; paintBar(); toast("没存上：" + (api.errText ? api.errText(e) : e.message)); }
  }
  const touched = () => { keepDraft(); paintBar(); for (const f of rows) f(); };

  /* ---------- 一行 ---------- */
  function shell(key, label, tip, input, was, extra) {
    const err = h("div", { class: "tn-err", hidden: true }), note = h("div", { class: "tn-note" });
    const row = h("div", { class: "tn-row" }, input.classList && input.classList.contains("long")
      ? [h("label", {}, label), input] : h("div", { class: "tn-line" }, h("label", {}, label, tip ? h("small", { text: tip }) : null), input), err, note, extra || null);
    const paint = () => {
      const w = bad.get(key), moved = !same(val(key), defaultOf(key));
      row.classList.toggle("bad", !!w); row.classList.toggle("on", !w && (moved || key in draft)); err.hidden = !w; err.textContent = w ? w.why : "";
      note.hidden = !moved && !w;
      if (!note.hidden) note.replaceChildren(h("span", { text: was() }), h("button", { class: "linkish", type: "button", onclick: () => { put(key, defaultOf(key)); row._fill(); touched(); } }, "恢复默认"));
    };
    rows.push(paint); row._paint = paint; return row;
  }
  /* 数字。about：说明里要是还写着旧的数，在下面提醒：[[全名, 叫什么], …] */
  function numRow(key, label, kind, min, max, tip, about) {
    const d = defaultOf(key); if (typeof d !== "number") return null;
    if (listing) return { key, label, make: () => numRow(key, label, kind, min, max, tip, about) };
    const inp = h("input", { inputmode: "decimal", autocomplete: "off", "aria-label": label, class: max >= 10000 ? "wide" : null }), old = h("div", {});
    const row = shell(key, label, [tip, kind === "hits" || kind === "full" ? "" : `${min}～${max}`].filter(Boolean).join("，"), h("div", { class: "tn-in" }, inp, h("span", { text: UNIT[kind] || "" })), () => `默认 ${show(kind, d)}${UNIT[kind] ? " " + UNIT[kind] : ""}`, old);
    row._fill = () => { const b = bad.get(key); inp.value = b ? b.text : show(kind, val(key)); };
    inp.addEventListener("input", () => {
      const why = wrong(kind, min, max, inp.value);
      if (why) bad.set(key, { why, text: inp.value }); else if (Number(inp.value) === show(kind, d)) put(key, d); else put(key, back(kind, Number(inp.value)));
      touched();
    });
    if (about) rows.push(() => {
      const now = val(key), hits = [];
      if (!bad.has(key)) for (const was of [d, lived(key)]) if (!same(was, now)) for (const [tk, tn] of about) { if (bad.has(tk)) continue; for (const f of findOld(val(tk), kind, was, now)) if (!hits.some((x) => x.tk === tk && x.at === f.at)) hits.push({ ...f, tk, tn }); }
      old.replaceChildren(...hits.slice(0, 4).map((f) => {
        const t = val(f.tk);
        return h("div", { class: "tn-old" }, `${f.tn}里还写着：…${t.slice(Math.max(0, f.at - 10), f.at)}`, h("b", { text: f.old }), t.slice(f.at + f.old.length, f.at + f.old.length + 10) + "…",
          h("button", { class: "btn small", type: "button", onclick: () => { put(f.tk, t.slice(0, f.at) + f.now + t.slice(f.at + f.old.length)); refill(f.tk); touched(); } }, `说的就是这个，改成「${f.now}」`));
      }));
    });
    row._fill(); fills.set(key, row._fill); return row;
  }
  const fills = new Map(), refill = (key) => { const f = fills.get(key); f && f(); };
  /* 源晶：整数 */
  const gemRow = (key, label, min = 0, tip = "") => numRow(key, label, "i", min, 9999999, tip);
  /* 能选源晶、曙光的价格 */
  function costRow(key, label, tip) {
    const d = defaultOf(key); if (d === undefined) return null;
    if (listing) return d && d.quest ? null : { key, label, make: () => costRow(key, label, tip) };
    if (d && d.quest) return h("div", { class: "tn-row" }, h("div", { class: "tn-line" }, h("label", {}, label), h("span", { class: "muted", text: "做任务拿，不卖" })));
    const inp = h("input", { inputmode: "numeric", autocomplete: "off", "aria-label": label + "的价格", class: "wide" });
    const sel = h("select", { "aria-label": label + "收什么" }, h("option", { value: "gem" }, CURRENCY.name), h("option", { value: "dawn" }, DAWN.name), key.startsWith("price.skin.") ? h("option", { value: "both" }, `${DAWN.name}或${CURRENCY.name}`) : null);
    const alt = h("input", { inputmode: "numeric", autocomplete: "off", "aria-label": label + `收几个${CURRENCY.name}`, class: "wide", hidden: true }); /* 两样都收：前一格是几个曙光，这一格是多少源晶 */
    const row = shell(key, label, tip, h("div", { class: "tn-in" }, inp, alt, sel), () => "默认 " + priceSay(d));
    row._fill = () => { const b = bad.get(key), v = val(key), cost = costOf(v); sel.value = b ? b.cur : cost.ways ? "both" : cost.key === "dawn" ? "dawn" : "gem"; inp.value = b ? b.text : cost.n; alt.hidden = sel.value !== "both"; alt.value = b ? b.alt || "" : cost.ways ? cost.ways[1].n : alt.value || DAWN.rate; };
    const read = () => {
      const both = sel.value === "both", dawn = both || sel.value === "dawn", why = wrong("i", dawn ? 1 : 0, dawn ? 9999 : 9999999, inp.value) || (both && wrong("i", 1, 9999999, alt.value)); alt.hidden = !both;
      if (why) bad.set(key, { why, text: inp.value, alt: alt.value, cur: sel.value }); else put(key, both ? { dawn: Number(inp.value), gem: Number(alt.value) } : dawn ? { dawn: Number(inp.value) } : Number(inp.value));
      touched();
    };
    inp.addEventListener("input", read); alt.addEventListener("input", read); sel.addEventListener("change", read);
    row._fill(); fills.set(key, row._fill); return row;
  }
  /* 字 */
  function textRow(key, label) {
    const d = defaultOf(key); if (typeof d !== "string") return null;
    if (listing) return { key, label, text: true, make: () => textRow(key, label) };
    const long = d.length > 14, inp = long ? h("textarea", { class: "long", rows: String(Math.min(12, Math.max(3, Math.ceil(val(key).length / 19)))), "aria-label": label }) : h("input", { class: "long txt", "aria-label": label });
    const row = shell(key, label, "", inp, () => (long ? "跟默认的不一样" : "默认「" + d + "」"));
    row._fill = () => { const b = bad.get(key); inp.value = b ? b.text : val(key); };
    inp.addEventListener("input", () => {
      const t = inp.value.trim(), why = !t ? "不能空着" : t.length > (long ? 1200 : 20) ? `太长了，最多 ${long ? 1200 : 20} 个字` : null;
      if (why) bad.set(key, { why, text: inp.value }); else put(key, t);
      touched();
    });
    row._fill(); fills.set(key, row._fill); return row;
  }
  let listing = false; /* 搜索用：真的时候，下面各页不画，只交出「有哪些项」 */
  const box = (title, open, ...kids) => { const k = kids.flat(9).filter(Boolean); if (listing) return k.filter((x) => x.make).map((x) => ({ ...x, box: title })); return k.length ? h("details", { class: "tn-box", open }, h("summary", { text: title }), k) : null; };
  const has = (at) => [...new Set([...Object.keys(base()), ...Object.keys(draft)])].some((k) => at.some((a) => k.startsWith(a)) && !same(val(k), defaultOf(k)));

  /* ---------- 各页 ---------- */
  const away = (k) => (shelved(k) ? "收起来了，玩家现在看不到、买不了" : undefined); /* 别叫 put：上面记改动的那个就叫 put，重名以后改什么都存不进去（2026-12-30 修） */
  const onlyOne = (k) => CHARACTERS.filter((x) => allSkinsFor(x, true).includes(k)).length === 1; /* 一个角色专属的皮肤 */
  function heroPage(c) {
    const at = `hero.${c.id}.`, about = HERO_TEXT.filter(([p]) => /desc$/i.test(p)).map(([p, n]) => [at + p, n]);
    const nums = (list) => (list || []).map(([p, n, k, a, z, tip]) => numRow(at + p, n, k, a, z, tip, about));
    const free = !costOf(defaultOf("price.hero." + c.id)).n;
    const skins = allSkinsFor(c, true).filter((k) => k !== "anim" && defaultOf(`skinText.${c.id}:${k}`));
    return [
      box("价格", true, c === CHARACTERS[0] ? h("div", { class: "tn-row muted", text: "乐尼一直免费：没登录的人、没买角色的人都要用乐尼。" }) : costRow("price.hero." + c.id, "解锁这个角色", free ? "现在人人能用。改成收费以后，没买的人就不能用了" : "填 0 就是人人免费。买过的人不受影响")),
      box("简介和说明", true, HERO_TEXT.map(([p, n]) => textRow(at + p, n))),
      box("基础数值", false, nums(STATS)), box("攒大招", false, nums(ENERGY)), box("自己的招式", false, nums(OWN[c.id])),
      box("皮肤", false, skins.map((k) => [
        onlyOne(k) ? [costRow("price.skin." + k, `「${SKIN_INFO[k].name}」的价格`, away(k)), textRow(`skin.${k}.name`, "皮肤的名字")] : null,
        textRow(`skinText.${c.id}:${k}`, `「${SKIN_INFO[k].name}」的介绍`)]))
    ];
  }
  const PAGES = {
    skins: ["皮肤价格", ["price.skin."], () => [h("p", { class: "muted", text: "默认价跟着品质走：" + tierPrices() + "。这里改了的那一款就照你改的来。一款皮肤几个角色都有的，价格是一起的。买过的人不受影响。" }),
      box("只有一个角色有", true, Object.keys(SKIN_PRICE).filter(onlyOne).map((k) => costRow("price.skin." + k, `${heroName(CHARACTERS.find((x) => allSkinsFor(x, true).includes(k)))} · ${SKIN_INFO[k].name}`, away(k)))),
      box("好几个角色都有", true, Object.keys(SKIN_PRICE).filter((k) => k !== "classic" && !onlyOne(k)).map((k) => costRow("price.skin." + k, SKIN_INFO[k].name, away(k))))]],
    prices: ["别的价格", ["gem.look.", "gem.mood.", "gem.social.", "gem.cheer.", "gem.aid.", "gem.wish.", "gem.refund.", "gem.lore."], () => [h("p", { class: "muted", text: "这些只收源晶，最少 1。" }),
      box("不死长夜开局和复活", true, gemRow("gem.aid.night.shield", "开局护盾", 1), gemRow("gem.aid.night.life", "额外生命", 1), gemRow("gem.aid.night.revive.0", "第一次复活", 1), gemRow("gem.aid.night.revive.1", "第二次复活", 1)),
      box("小游戏开局和复活", false, gemRow("gem.aid.mini.shield", "开局护盾", 1), gemRow("gem.aid.mini.life", "额外生命", 1), gemRow("gem.aid.mini.revive.0", "复活", 1)),
      box("星愿", false, gemRow("gem.wish.one", "单抽", 1), gemRow("gem.wish.ten", "十连", 1), [["common", "普通"], ["rare", "稀有"], ["relic", "典藏"], ["title", "称号"]].map(([k, n]) => gemRow("gem.refund." + k, `抽到重复的${n}，退多少`))),
      box("百科", false, gemRow("gem.lore.one", "解锁一条", 1)),
      box("首页氛围", false, MOODS.map((x) => gemRow(`gem.mood.${x.id}.price`, x.name, 1))),
      Object.entries(LOOK_KIND).map(([k, n]) => box(n, false, LOOKS[k].map((x) => gemRow(`gem.look.${k}.${x.id}.price`, x.name, 1)))),
      [["bind", "精装封面"], ["paper", "信纸"], ["wax", "火漆印"]].map(([k, n]) => box(n, false, SOCIAL[k].map((x) => gemRow(`gem.social.${k}.${x.id}.price`, x.name, 1)))),
      box("酒馆请客", false, CHEERS.map((x) => gemRow(`gem.cheer.${x.id}.price`, x.name, 1)))]],
    gems: ["源晶怎么来", ["gem.login.", "gem.quest.", "gem.week.", "gem.goal.", "gem.newyear.", "gem.dawn.", "gem.night.", "gem.foe."], () => [
      box("每天签到", true, [0, 1, 2, 3, 4, 5, 6].map((i) => gemRow("gem.login." + i, `第 ${i + 1} 天`))),
      box("每日任务", false, GEM_DAY.map(([k, t]) => gemRow(`gem.quest.${k}.gem`, t)), gemRow("gem.quest.all.gem", "四个全做完")),
      box("每周任务", false, GEM_WEEK.map(([k, t]) => gemRow(`gem.week.${k}.gem`, t))),
      box("长期任务", false, GEM_GOAL().map(([k, i, t]) => gemRow(`gem.goal.${k}.steps.${i}.1`, t))),
      box("曙光", false, numRow("gem.dawn.win.normal", "普通打完十夜给几个", "i", 0, 9999), numRow("gem.dawn.win.hard", "困难打完十夜给几个", "i", 0, 9999), numRow("gem.dawn.win.abyss", "归弃打完十夜给几个", "i", 0, 9999), gemRow("gem.dawn.rate", "1 个曙光换多少源晶", 1), numRow("gem.newyear.login", "元旦那天登录送几个", "i", 0, 99), numRow("gem.newyear.play", "元旦那天打一局送几个", "i", 0, 99)),
      box("打不死长夜", false, gemRow("gem.night.perNight", "每清完一夜（再乘第几夜）"), Object.entries({ ...OLD, ...SPECIES }).map(([k, o]) => gemRow("gem.foe." + k, "打倒" + o.name)))]],
    foes: ["不死长夜的怪", ["foe.", "diff."], () => [h("p", { class: "muted", text: "行尸、奔尸、夜鸦这些老怪和首领的血写在打斗代码里，这里改不了单只的，可以改下面的难度，一起变硬变软。" }),
      DIFFS.map(([k, n]) => box("难度：" + n, k === "normal", DIFF_ROWS.map(([p, t, kd, a, z]) => numRow(`diff.${k}.${p}`, t, kd, a, z)))),
      Object.keys(SPECIES).map((k) => box(SPECIES[k].name, false, FOE.map(([p, t, kd, a, z]) => (defaultOf(`foe.${k}.${p}`) ? numRow(`foe.${k}.${p}`, t, kd, a, z) : null)), textRow(`foe.${k}.tip`, "第一次见到时的提示")))]],
    spells: ["六生相", ["spell."], () => SPELLS.map((s) => box(s.name, s === SPELLS[0], numRow(`spell.${s.id}.cd`, "冷却", "s", 0.5, 120, "", [[`spell.${s.id}.desc`, "说明"]]), textRow(`spell.${s.id}.desc`, "说明")))]
  };

  /* 改过的全部，一眼看完，能一条条恢复 */
  function changedList() {
    const keys = [...new Set([...Object.keys(base()), ...Object.keys(draft)])].filter((k) => defaultOf(k) !== undefined && !same(val(k), defaultOf(k)));
    if (!keys.length) return h("p", { class: "muted", text: "现在全都是默认的，还没改过。" });
    const of = {}; for (const k of keys) { const [n, href] = whereIs(k); (of[href] ||= [n, 0])[1]++; }
    return [h("h3", { text: `改过的（${keys.length} 处）` }), h("div", { class: "tn-nav" }, Object.entries(of).map(([href, [n, x]]) => h("a", { href, class: "has" }, n, h("small", { text: `${x} 处` })))),
      twice("btn ghost small", "全部恢复默认", `再点一次，${keys.length} 处都恢复`, () => { bad.clear(); for (const k of keys) put(k, defaultOf(k)); draw(); })];
  }
  const whereIs = (key) => {
    const s = key.split("."), id = key.startsWith("skinText.") ? s[1].split(":")[0] : key.startsWith("skin.") ? (CHARACTERS.find((x) => allSkinsFor(x, true).includes(s[1])) || {}).id : s[0] === "hero" || key.startsWith("price.hero.") ? s[s[0] === "hero" ? 1 : 2] : null;
    const who = CHARACTERS.find((x) => x.id === id); if (who) return [heroName(who), "#tune-h-" + id];
    for (const k in PAGES) if (PAGES[k][1].some((a) => key.startsWith(a))) return [PAGES[k][0], "#tune-" + k];
    return ["别的", "#tune"];
  };

  /* ---------- 搜索 ---------- 角色、皮肤、数值的名字都能搜，几个词用空格隔开；也搜得到说明里的字 */
  let index = null;
  const allRows = () => {
    if (index) return index; listing = true;
    try {
      index = [...CHARACTERS.map((x) => ["#tune-h-" + x.id, heroName(x), () => heroPage(x)]), ...Object.entries(PAGES).map(([k, [n, , make]]) => ["#tune-" + k, n, make])]
        .flatMap(([href, page, make]) => [make()].flat(9).filter((x) => x && x.make).map((x) => ({ ...x, href, page, name: `${page} ${x.box || ""} ${x.label}`.toLowerCase() })));
    } finally { listing = false; }
    return index;
  };
  function hits(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), all = allRows(), by = all.filter((x) => words.every((w) => x.name.includes(w)));
    const more = all.filter((x) => x.text && !by.includes(x) && words.every((w) => x.name.includes(w) || String(val(x.key)).toLowerCase().includes(w)));
    const L = [...by, ...more], seen = new Set(), one = L.filter((x) => !seen.has(x.key) && seen.add(x.key)); /* 同一项在两页都有的只列一次 */
    if (!one.length) return [h("p", { class: "muted", text: "没搜到。换个词试试，比如角色名、皮肤名、「冷却」「价格」。" })];
    const of = new Map(); for (const x of one.slice(0, 40)) { const k = x.href + "|" + (x.box || ""); (of.get(k) || of.set(k, []).get(k)).push(x); }
    return [...[...of.values()].map((g) => h("div", { class: "tn-hit" }, h("a", { href: g[0].href }, `${g[0].page}${g[0].box ? " · " + g[0].box : ""} ›`), h("div", { class: "tn-box" }, g.map((x) => x.make())))),
      one.length > 40 ? h("p", { class: "muted", text: `一共 ${one.length} 项，这里只列前 40 项。再加一个词会更准。` }) : null].filter(Boolean);
  }
  function findBox(rest) {
    const out = h("div", {}), inp = h("input", { type: "search", placeholder: "搜：角色、皮肤、价格、冷却…", "aria-label": "搜索要改的项", value: find, autocomplete: "off" });
    const go = () => { find = inp.value.trim(); rest.hidden = !!find; rows.length = 0; fills.clear(); out.replaceChildren(...(find ? hits(find) : [])); touched(); };
    let t = null; inp.addEventListener("input", (e) => { clearTimeout(t); if (!e.isComposing) t = setTimeout(go, 160); }); inp.addEventListener("compositionend", () => { clearTimeout(t); t = setTimeout(go, 60); });
    if (find) go(); return [h("div", { class: "tn-find" }, inp), out];
  }

  function draw() {
    rows.length = 0; fills.clear();
    const openNow = new Set([...page.querySelectorAll("details[open]")].map((d) => d.firstChild.textContent)), first = !page.firstChild;
    const P = PAGES[where], kids = c ? heroPage(c) : P ? P[2]() : home([
      h("p", { class: "muted", text: "改好点保存，玩家那边就换上新的，不用改代码。只有站长账号能存。" }),
      changedList(), h("h3", { text: "角色", style: "margin-top:22px" }),
      h("div", { class: "tn-nav" }, CHARACTERS.map((x) => h("a", { href: "#tune-h-" + x.id, class: has([`hero.${x.id}.`, `price.hero.${x.id}`, `skinText.${x.id}:`]) ? "has" : null }, heroName(x), h("small", { text: CLASS_OF[x.id] || "" })))),
      h("h3", { text: "别的" }), h("div", { class: "tn-nav" }, Object.entries(PAGES).map(([k, [n, at]]) => h("a", { href: "#tune-" + k, class: has(at) ? "has" : null }, n))),
      h("p", { class: "muted", text: "在这里改不了：角色的名字和职业、招式动作的快慢、长夜乱斗和长夜争锋里的数值、剧情。这些跟画面和规则连在一起，要改代码。" })]);
    page.replaceChildren(...[c || P ? h("a", { class: "linkish", href: "#tune", style: "display:inline-block;padding:6px 0 10px" }, "← 站长编辑") : null,
      h("div", { class: "page-head" }, h("h2", { text: c ? heroName(c) : P ? P[0] : "站长编辑" })),
      api.mode === "demo" ? h("p", { class: "tn-err", text: "现在没连上服务器，改的只存在这台设备上。" }) : null, ...kids].flat(9).filter(Boolean));
    if (!first) for (const d of page.querySelectorAll("details")) d.open = openNow.has(d.firstChild.textContent);
    touched();
  }
  function home(kids) { const rest = h("div", {}, kids.flat(9).filter(Boolean)); return [...findBox(rest), rest]; }
  draw();
}
