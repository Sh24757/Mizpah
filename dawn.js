/* 曙光的窗口：有几个、怎么拿、换成源晶（2026-12-25）。数字都在 characters.js 的 DAWN。
   只有曙光换源晶这一个方向：站长要它稀有，曙光只能打通十夜拿，别加源晶买曙光 */
import { CURRENCY, DAWN, wan, gemSay } from "./characters.js?v=1798233680";
import { dawnShop } from "./skins.js?v=1798233680";
import { h, toast, modal } from "./util.js?v=1798233680";

/* 拿 n 个曙光换源晶。返回 null = 换好了，否则返回一句为什么没换成 */
export async function sellDawn(api, n) {
  if (!api.user) return "登录后才能换";
  if (!Number.isSafeInteger(n) || n < 1) return "至少换 1 个";
  const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }, have = p.dawn || 0;
  if (have < n) return `${DAWN.name}不够，现在只有 ${have} 个`;
  await api.savePlayer({ ...p, crystals: (p.crystals || 0) + n * DAWN.rate, dawn: have - n });
  return null;
}

/* onDone：换好了叫一声，外面刷新钱包用 */
export function openDawn(api, onDone) {
  let p = null, n = 1, sure = 0, busy = false;
  const box = (v, t) => h("div", { class: v[0] === DAWN.icon ? "dawn" : null }, h("b", { text: v }), h("span", { text: t }));
  const have = () => (p && p.dawn) || 0, most = () => Math.max(1, have());
  const mine = h("div", { class: "run-stats" }), num = h("b"), ok = h("button", { class: "btn solid" });
  const set = (v) => { n = Math.max(1, Math.min(most(), v)); sure = 0; draw(); };
  const less = h("button", { class: "btn small", "aria-label": "少换一个", onclick: () => set(n - 1) }, "−");
  const more = h("button", { class: "btn small", "aria-label": "多换一个", onclick: () => set(n + 1) }, "＋");
  const all = h("button", { class: "btn small", onclick: () => set(most()) }, "全部");
  function draw() {
    mine.replaceChildren(box(`${DAWN.icon} ${p ? have() : "—"}`, DAWN.name), box(`${CURRENCY.icon} ${p ? p.crystals || 0 : "—"}`, CURRENCY.name));
    num.textContent = n;
    less.disabled = busy || n <= 1; more.disabled = all.disabled = busy || n >= most();
    ok.disabled = busy || !have();
    ok.textContent = !api.user ? "登录后才能换" : busy ? "正在换…" : !p ? "读取中…" : !have() ? `还没有${DAWN.name}` : sure ? `确定换掉 ${DAWN.icon}${n}？再点一次` : `用 ${DAWN.icon}${n} 换 ${CURRENCY.icon}${wan(n * DAWN.rate)}`;
  }
  ok.onclick = async () => {
    if (busy) return;
    if (!sure) { sure = performance.now(); draw(); return; }
    if (performance.now() - sure < 350) return; /* 手快连点两下不算 */
    busy = true; draw();
    let why = null; try { why = await sellDawn(api, n); } catch (e) { why = "没换成：" + api.errText(e); }
    toast(why || `换到 ${CURRENCY.icon} ${n * DAWN.rate} ${CURRENCY.name}`);
    if (!why && onDone) onDone();
    await load(); busy = false; set(1);
  };
  const load = async () => { try { p = api.user ? (await api.getPlayer()) || { crystals: 0 } : null; } catch (_) { p = null; } draw(); };
  const close = modal(h("div", { class: "dawn-box" },
    h("h3", { text: `${DAWN.icon} ${DAWN.name}` }), mine,
    h("h4", { text: "怎么拿" }), h("p", { class: "muted", text: "只能打完《不死长夜》整整十夜拿，每次都给：" }),
    h("div", { class: "run-stats" }, box(`${DAWN.icon} ${DAWN.win.normal}`, "普通"), box(`${DAWN.icon} ${DAWN.win.hard}`, "困难"), box(`${DAWN.icon} ${DAWN.win.abyss}`, "归弃")),
    h("h4", { text: "买什么" }), h("p", { class: "muted", text: dawnShop() + "。在选角界面的「皮肤」里解锁。" }),
    h("h4", { text: "换成" + CURRENCY.name }), h("p", { class: "muted", text: `1 个换 ${gemSay(DAWN.rate)}。${CURRENCY.name}换不回${DAWN.name}。` }),
    h("div", { class: "dawn-buy" }, h("div", { class: "dawn-n" }, less, num, more, all), ok),
    h("button", { class: "btn ghost", onclick: () => close() }, "关闭")));
  draw(); load();
}
