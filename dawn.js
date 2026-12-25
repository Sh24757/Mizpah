/* 曙光的窗口：有几个、怎么拿、用源晶换（2026-12-25）。数字都在 characters.js 的 DAWN */
import { CURRENCY, DAWN, wan, gemSay } from "./characters.js?v=1798231252";
import { h, toast, modal } from "./util.js?v=1798231252";

/* 用源晶换 n 个。返回 null = 换好了，否则返回一句为什么没换成 */
export async function buyDawn(api, n) {
  if (!api.user) return "登录后才能换";
  if (!Number.isSafeInteger(n) || n < 1) return "至少换 1 个";
  const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }, have = Number.isInteger(p.crystals) ? p.crystals : 0, need = n * DAWN.rate;
  if (have < need) return `${CURRENCY.name}不够，还差 ${need - have}`;
  await api.savePlayer({ ...p, crystals: have - need, dawn: (p.dawn || 0) + n });
  return null;
}

/* onDone：换好了叫一声，外面刷新钱包用 */
export function openDawn(api, onDone) {
  let p = null, n = 1, sure = 0, busy = false;
  const box = (v, t) => h("div", { class: v[0] === DAWN.icon ? "dawn" : null }, h("b", { text: v }), h("span", { text: t }));
  const gem = () => (p && p.crystals) || 0, most = () => Math.max(1, Math.floor(gem() / DAWN.rate));
  const mine = h("div", { class: "run-stats" }), num = h("b"), ok = h("button", { class: "btn solid" });
  const set = (v) => { n = Math.max(1, Math.min(most(), v)); sure = 0; draw(); };
  const less = h("button", { class: "btn small", "aria-label": "少换一个", onclick: () => set(n - 1) }, "−");
  const more = h("button", { class: "btn small", "aria-label": "多换一个", onclick: () => set(n + 1) }, "＋");
  const all = h("button", { class: "btn small", onclick: () => set(most()) }, "最多");
  function draw() {
    const cost = `${CURRENCY.icon}${wan(n * DAWN.rate)}`, lack = DAWN.rate - gem();
    mine.replaceChildren(box(`${DAWN.icon} ${p ? p.dawn || 0 : "—"}`, DAWN.name), box(`${CURRENCY.icon} ${p ? gem() : "—"}`, CURRENCY.name));
    num.textContent = n;
    less.disabled = busy || n <= 1; more.disabled = all.disabled = busy || n >= most();
    ok.disabled = busy || !p || lack > 0;
    ok.textContent = !api.user ? "登录后才能换" : busy ? "正在换…" : !p ? "读取中…" : lack > 0 ? `${CURRENCY.name}不够，还差 ${lack}` : sure ? `确定花 ${cost}？再点一次` : `用 ${cost} 换 ${DAWN.icon}${n}`;
  }
  ok.onclick = async () => {
    if (busy) return;
    if (!sure) { sure = performance.now(); draw(); return; }
    if (performance.now() - sure < 350) return; /* 手快连点两下不算 */
    busy = true; draw();
    let why = null; try { why = await buyDawn(api, n); } catch (e) { why = "没换成：" + api.errText(e); }
    toast(why || `换到 ${DAWN.icon} ${n} 个${DAWN.name}`);
    if (!why && onDone) onDone();
    await load(); busy = false; set(1);
  };
  const load = async () => { try { p = api.user ? (await api.getPlayer()) || { crystals: 0 } : null; } catch (_) { p = null; } draw(); };
  const close = modal(h("div", { class: "dawn-box" },
    h("h3", { text: `${DAWN.icon} ${DAWN.name}` }), mine,
    h("h4", { text: "怎么拿" }), h("p", { class: "muted", text: "打完《不死长夜》整整十夜，每次都给：" }),
    h("div", { class: "run-stats" }, box(`${DAWN.icon} ${DAWN.win.normal}`, "普通"), box(`${DAWN.icon} ${DAWN.win.hard}`, "困难"), box(`${DAWN.icon} ${DAWN.win.abyss}`, "归弃")),
    h("h4", { text: "用源晶换" }), h("p", { class: "muted", text: `${gemSay(DAWN.rate)}换 1 个，换了不能退。` }),
    h("div", { class: "dawn-buy" }, h("div", { class: "dawn-n" }, less, num, more, all), ok),
    h("p", { class: "muted", text: `以后会有只收${DAWN.name}的皮肤和角色，源晶买不到。` }),
    h("button", { class: "btn ghost", onclick: () => close() }, "关闭")));
  draw(); load();
}
