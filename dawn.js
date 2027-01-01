/* 曙光的窗口：有几个、怎么拿、换成源晶（2026-12-25）。数字都在 characters.js 的 DAWN。
   只有曙光换源晶这一个方向：站长要它稀有，曙光只能打通十夜拿，别加源晶买曙光。站长能直接改自己的（editMoney），能送别人（giveDawn）；玩家之间不能送，免得拿小号来刷 */
import { CURRENCY, DAWN, wan, gemSay } from "./characters.js?v=1798786134";
import { dawnShop } from "./skins.js?v=1798786134";
import { nyDawn } from "./newyear.js?v=1798786134";
import { h, toast, modal } from "./util.js?v=1798786134";

/* 拿 n 个曙光换源晶。返回 null = 换好了，否则返回一句为什么没换成 */
export async function sellDawn(api, n) {
  if (!api.user) return "登录后才能换";
  if (!Number.isSafeInteger(n) || n < 1) return "至少换 1 个";
  let why = null;
  await api.editPlayer((p) => { const have = p.dawn || 0; why = have < n ? `${DAWN.name}不够，现在只有 ${have} 个` : null; return why ? null : { crystals: (p.crystals || 0) + n * DAWN.rate, dawn: have - n }; });
  return why;
}

/* 站长专用：直接改自己的源晶、曙光。cur：CURRENCY 或 DAWN；onDone(新的数) */
export async function editMoney(api, cur, onDone) {
  const boss = () => !!(api.user && api.user.isAdmin), key = cur === DAWN ? "dawn" : "crystals"; if (!boss()) return;
  let p = null; try { p = await api.getPlayer(); } catch (_) {}
  const now = (p && Number.isInteger(p[key])) ? p[key] : 0;
  const inp = h("input", { type: "number", inputmode: "numeric", min: "0", max: "99999999", step: "1", value: String(now) });
  const err = h("p", { class: "auth-hint", style: "color:#ff8a9a" });
  const ok = h("button", { class: "btn solid" }, "保存");
  const close = modal(h("h3", { text: "改我的" + cur.name }), h("p", { class: "auth-hint", text: `现在有 ${cur.icon} ${now}。填一个新的数（0～99999999），只改你自己的。` }), h("div", { class: "field" }, inp), err,
    h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: () => close() }, "取消"), ok));
  ok.addEventListener("click", async () => {
    const n = Number(inp.value);
    if (!inp.value || !Number.isInteger(n) || n < 0 || n > 99999999) { err.textContent = "要填 0～99999999 的整数"; return; } /* 空着、填了怪东西，浏览器给的都是空字，不能当成 0 */
    if (!boss()) return close(); /* 开着窗口换了账号 */
    ok.disabled = true; err.textContent = "";
    try { const q = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }; await api.savePlayer({ ...q, [key]: n }); close(); toast(`${cur.name}改成 ${n} 了`); onDone && onDone(n); }
    catch (e) { err.textContent = api.errText(e); ok.disabled = false; }
  });
  setTimeout(() => { inp.focus(); inp.select(); }, 50);
}

/* 站长专用：送别人曙光（退皮肤、补偿用）。不扣站长自己的，对方信箱收到一封信。
   真正只认站长的是数据库规则（firestore.rules「站长送曙光」），这里不给别人看见按钮只是省得误会 */
const GIFT_MAX = 9999; /* 一次最多几个，规则里也是这个数 */
export function giveDawn(api, uid, name) {
  const boss = () => !!(api.user && api.user.isAdmin && api.user.uid !== uid); if (!boss()) return;
  const inp = h("input", { type: "number", inputmode: "numeric", min: "1", max: String(GIFT_MAX), step: "1", placeholder: "送几个", "aria-label": `送几个${DAWN.name}` });
  const note = h("input", { maxlength: 100, placeholder: "附一句话（可以不写）", "aria-label": "附一句话" });
  const err = h("p", { class: "auth-hint", style: "color:#ff8a9a" }), ok = h("button", { class: "btn solid" }, "送出"); let sure = 0;
  const calm = () => { sure = 0; ok.textContent = "送出"; };
  inp.addEventListener("input", () => { calm(); err.textContent = ""; }); /* 改了数就要重新确认 */
  const close = modal(h("h3", { text: `送${DAWN.name}给 ${name}` }), h("p", { class: "auth-hint", text: "不扣你自己的。到账就收不回来，对方信箱会收到一封信。" }),
    h("div", { class: "field" }, inp), h("div", { class: "field" }, note), err,
    h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: () => close() }, "取消"), ok));
  ok.addEventListener("click", async () => {
    const n = Number(inp.value);
    if (!inp.value || !Number.isInteger(n) || n < 1 || n > GIFT_MAX) { calm(); err.textContent = `要填 1～${GIFT_MAX} 的整数`; return; }
    if (!boss()) return close(); /* 开着窗口换了账号 */
    if (!sure) { sure = performance.now(); ok.textContent = `确定送 ${DAWN.icon}${n}？再点一次`; return; }
    if (performance.now() - sure < 350) return; /* 手快连点两下不算 */
    const lock = (v) => { ok.disabled = inp.disabled = note.disabled = v; }; lock(true); err.textContent = ""; ok.textContent = "正在送…";
    try { await api.sendDawn(uid, n, note.value.trim()); close(); toast(`送了 ${DAWN.icon} ${n} 个${DAWN.name}给 ${name}`); }
    catch (e) { lock(false); calm(); err.textContent = e && e.code === "permission-denied" ? "没送成：数据库用的还是旧规则。先去 Firebase 控制台发布新的规则，再回来送。" : "没送成：" + api.errText(e); }
  });
  setTimeout(() => inp.focus(), 50);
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
    api.user && api.user.isAdmin ? h("button", { class: "btn small", onclick: () => { close(); editMoney(api, DAWN, onDone); } }, `✎ 改我的${DAWN.name}`) : null,
    h("h4", { text: "怎么拿" }), h("p", { class: "muted", text: "只能打完《不死长夜》整整十夜拿，每次都给：" }),
    h("div", { class: "run-stats" }, box(`${DAWN.icon} ${DAWN.win.normal}`, "普通"), box(`${DAWN.icon} ${DAWN.win.hard}`, "困难"), box(`${DAWN.icon} ${DAWN.win.abyss}`, "归弃")),
    nyDawn() ? h("p", { class: "ny-say", text: nyDawn() }) : null,
    h("h4", { text: "买什么" }), h("p", { class: "muted", text: dawnShop() + "。角色在选角界面直接解锁，皮肤要点进「皮肤」。" }),
    h("h4", { text: "换成" + CURRENCY.name }), h("p", { class: "muted", text: `1 个换 ${gemSay(DAWN.rate)}。${CURRENCY.name}换不回${DAWN.name}。` }),
    h("div", { class: "dawn-buy" }, h("div", { class: "dawn-n" }, less, num, more, all), ok),
    h("button", { class: "btn ghost", onclick: () => close() }, "关闭")));
  draw(); load();
}
