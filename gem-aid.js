// 用源晶买开局护盾、额外生命、局内复活。扣费走现有存档接口，连点只扣一次。
import { CURRENCY, gemSay } from "./characters.js?v=1798567344";
import { h, toast } from "./util.js?v=1798567344";
import { tune } from "./tune.js?v=1798567344";
import { sfx } from "./sfx.js?v=1798567344";
import { miniBack } from "./mini-shell.js?v=1798567344";

/* 定价：签到第一天 30、小游戏一天最多几十；不死长夜一局能到几千。开局道具亲民，复活第二次略贵。 */
export const AID = {
  night: { shield: 80, life: 120, revive: [160, 280], maxRevive: 2, shieldPct: 0.4, lifeHp: 0.55, inv: 2.2 },
  mini: { shield: 25, life: 30, revive: [40], maxRevive: 1, inv: 2 }
};

for (const k in AID) tune("gem.aid." + k, AID[k], { skip: ["maxRevive", "shieldPct", "lifeHp", "inv"] }); /* 价格站长能在网页上改 */

const busy = new Set(); /* 同一账号同时只走一笔扣费 */

async function waitAuth(api) {
  if (!api) return;
  try { if (api.ready) await api.ready; } catch (_) {}
  try { if (api.authKnown) await api.authKnown; } catch (_) {}
}

export async function readWallet(api) {
  await waitAuth(api);
  if (!api || !api.user) return { ok: false, guest: true, have: 0, why: "登录后才能用源晶购买" };
  try {
    const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] };
    const have = Number.isInteger(p.crystals) ? p.crystals : Math.max(0, Math.round(p.crystals || 0));
    return { ok: true, have, player: p, demo: api.mode === "demo" };
  } catch (e) {
    return { ok: false, have: 0, why: (api.errText && api.errText(e)) || "源晶暂时读不到，稍后再试" };
  }
}

/* 扣 n 源晶。成功 { ok, left }；失败 { ok:false, why, short }。不会扣成负数，也不会连点扣两遍。
   extra(player) 可带回要一起存上的字段（比如刚买的装扮），和扣费写在同一笔里。 */
export async function spendGems(api, n, extra) {
  n = Math.round(n);
  if (!Number.isSafeInteger(n) || n <= 0) return { ok: false, why: "价格不对" };
  await waitAuth(api);
  if (!api || !api.user) return { ok: false, guest: true, why: "登录后才能用源晶购买" };
  const key = api.user.uid;
  if (busy.has(key)) return { ok: false, why: "正在扣费，请稍等" };
  busy.add(key);
  try {
    const w = await readWallet(api);
    if (!w.ok) return w;
    if (w.have < n) return { ok: false, have: w.have, short: n - w.have, why: `源晶不够，还差 ${n - w.have}` };
    let more = typeof extra === "function" ? extra(w.player) || {} : extra || {};
    const back = Number.isSafeInteger(more.backGems) ? Math.max(0, more.backGems) : 0;
    if (more.backGems != null) { more = { ...more }; delete more.backGems; }
    const leftWanted = w.have - n + back;
    if (!Number.isSafeInteger(leftWanted) || leftWanted < 0) return { ok: false, why: "余额有变化，请刷新再试" };
    const np = { ...w.player, ...more, crystals: leftWanted };
    await api.savePlayer(np);
    const after = await readWallet(api);
    const left = after.ok ? after.have : leftWanted;
    sfx.coin();
    return { ok: true, left, demo: api.mode === "demo" };
  } catch (e) {
    return { ok: false, why: ((api.errText && api.errText(e)) || "现在存不上") + "。源晶没有扣，可以再试一次" };
  } finally {
    busy.delete(key);
  }
}

export function shortText(have, price) {
  const miss = price - have;
  return miss > 0 ? `还差 ${miss} ${CURRENCY.name}` : "";
}

/* 开局商店：两枚可勾选的按钮。charge() 在点开始时扣所选项目的合计。 */
export function aidShop({ api, kind = "mini", rankNote = "" }) {
  const P = AID[kind] || AID.mini;
  const pick = { shield: false, life: false };
  let have = 0, note = "读取源晶…", locking = false; /* note 有字：还在读、没登录、没读到，这时不能买 */
  const box = h("div", { class: "aid-shop" });
  const bal = h("div", { class: "aid-bal muted" });
  const hint = h("div", { class: "aid-hint muted" });
  const row = h("div", { class: "aid-row" });

  const cost = () => (pick.shield ? P.shield : 0) + (pick.life ? P.life : 0);
  function paint() {
    bal.textContent = note || `可用 ${CURRENCY.icon} ${have} ${CURRENCY.name}` + (api && api.mode === "demo" ? " · 演示模式，记在这台设备上" : "");
    const mk = (id, title, price, desc) => {
      const on = pick[id], lack = !note && have < price, btn = h("button", {
        class: "aid-btn" + (on ? " on" : "") + (lack && !on ? " lack" : ""),
        type: "button",
        disabled: !!note || (lack && !on) || locking,
        onclick: () => { if (note || locking) return; if (!on && have < price) return; pick[id] = !on; sfx.tap(); paint(); }
      }, h("b", { text: title }), h("span", { text: on ? "已选 · " + gemSay(price) : gemSay(price) }), h("small", { text: lack && !on ? shortText(have, price) : desc }));
      return btn;
    };
    row.replaceChildren(
      mk("shield", "开局护盾", P.shield, kind === "night" ? "开局一层厚盾，大约四成生命" : "开局挡下一次伤害"),
      mk("life", "+1 额外生命", P.life, kind === "night" ? "倒下时先站起来一次" : "多一条命")
    );
    const sum = cost();
    hint.textContent = note ? "" /* 上面那行已经写了，别说两遍 */
      : sum && have < sum ? `两样一起买要 ${gemSay(sum)}，${shortText(have, sum)}`
      : rankNote || (sum ? `开打时扣除 ${gemSay(sum)}` : "可以不买，直接开打");
  }

  async function refresh() {
    const w = await readWallet(api);
    have = w.have || 0; note = w.ok ? "" : (w.why || "源晶暂时读不到");
    paint();
    return w;
  }

  async function charge() {
    const sum = cost();
    if (!sum) return { ok: true, pick: { ...pick }, paid: 0 };
    if (locking) return { ok: false, why: "正在扣费，请稍等" };
    locking = true; paint();
    const r = await spendGems(api, sum);
    locking = false;
    if (r.ok) { have = r.left; paint(); toast(`已购买开局援助，剩余 ${CURRENCY.icon} ${r.left}`); }
    else { toast(r.why); await refresh(); }
    return { ...r, pick: { ...pick }, paid: r.ok ? sum : 0 };
  }

  box.append(h("div", { class: "aid-title", text: "源晶援助（可选）" }), bal, row, hint);
  paint();
  refresh();
  return { el: box, pick, cost, charge, refresh, prices: P };
}

/* 阵亡复活条：倒计时结束当作放弃。 */
export function reviveBar({ api, price, leftN, rankNote = "", seconds = 8, onRevive, onGiveUp }) {
  const wrap = h("div", { class: "aid-revive" });
  const clock = h("b", { class: "aid-clock", text: String(seconds) });
  const msg = h("p", { class: "aid-revive-msg muted" });
  const buy = h("button", { class: "btn solid", type: "button" });
  const skip = h("button", { class: "btn ghost", type: "button" }, "直接结算");
  let t = seconds, timer = 0, done = false, have = 0, guest = true, paying = false;

  const finish = (fn) => { if (done) return; done = true; clearInterval(timer); fn && fn(); };
  skip.onclick = () => finish(onGiveUp);

  async function paint() {
    const w = await readWallet(api);
    guest = !!w.guest; have = w.have || 0; /* readWallet 会等登录状态 */
    const lack = !guest && have < price;
    buy.disabled = guest || lack;
    buy.textContent = guest ? "登录后才能复活" : lack ? `源晶不够，还差 ${price - have}` : `花 ${price} 源晶复活`;
    msg.textContent = [
      `还可以复活 ${leftN} 次`,
      guest ? "登录后才能用源晶复活" : `现在有 ${CURRENCY.icon} ${have}`,
      rankNote
    ].filter(Boolean).join(" · ");
  }

  buy.onclick = async () => {
    if (done || buy.disabled) return;
    paying = true; /* 付款时倒计时停住：以前最后一两秒才点，存档还没存完就到 0，源晶扣了却没复活 */
    buy.disabled = true; skip.disabled = true; buy.textContent = "正在复活…";
    const r = await spendGems(api, price);
    if (!r.ok) { toast(r.why); skip.disabled = false; await paint(); paying = false; return; }
    sfx.revive();
    finish(() => onRevive && onRevive(r));
  };

  wrap.append(
    h("div", { class: "aid-revive-head" }, h("span", { text: "要复活吗？" }), clock),
    msg,
    h("div", { class: "ov-btns" }, buy, skip)
  );
  paint();
  timer = setInterval(() => {
    if (paying) return;
    t--; clock.textContent = String(Math.max(0, t));
    if (t <= 0) finish(onGiveUp);
  }, 1000);
  wrap._stop = () => { done = true; clearInterval(timer); };
  return wrap;
}

export function rankHint(kind, endless) {
  if (kind !== "night") return "";
  return endless
    ? "无尽模式用了源晶援助或复活，这一局不上排行榜。"
    : "用了源晶援助或复活的成绩不上排行榜，通关和源晶照常结算。";
}

/* 小游戏的开局页（也当结算页用）。extra：这个小游戏自己多出来的一块（滑翔的拖尾）。
   内容放不下时整页能滑，主按钮一直贴在底下（样式 .stage .overlay） */
export function miniPrep(overlay, { title, lines, api, startLabel = "开始", extra = null, onStart }) {
  const shop = aidShop({ api, kind: "mini" });
  const btn = h("button", { class: "btn solid", type: "button", onclick: async () => {
    btn.disabled = true;
    const r = await shop.charge();
    if (!r.ok) { btn.disabled = false; return; }
    overlay.hidden = true;
    onStart(r.pick || { shield: false, life: false });
  } }, startLabel);
  overlay.replaceChildren(miniBack(),
    h("div", { class: "mp" + (extra ? " wide" : "") },
      h("div", { class: "mp-a" }, h("h2", { text: title }), ...lines.map((t) => h("p", { text: t }))),
      h("div", { class: "mp-b" }, shop.el, extra)),
    h("div", { class: "ov-btns" }, btn));
  overlay.hidden = false; overlay.scrollTop = 0;
}

/* 小游戏倒下时问要不要复活。没登录的人买不了，不多弹这一页，直接结算。
   返回的 stop()：离开这个页面时叫，倒计时不再往下走 */
export function miniRevive(overlay, { api, title, line, onRevive, onGiveUp }) {
  if (!api || !api.user) { onGiveUp(); return null; }
  const bar = reviveBar({
    api, price: AID.mini.revive[0], leftN: 1, seconds: 8,
    onRevive: () => { overlay.hidden = true; onRevive(); },
    onGiveUp: () => { bar._stop && bar._stop(); onGiveUp(); }
  });
  overlay.replaceChildren(h("h2", { text: title }), h("p", { text: line }), h("p", { class: "muted", text: "复活后有两秒无敌。" }), bar);
  overlay.hidden = false; overlay.scrollTop = 0;
  return { stop: () => bar._stop && bar._stop() };
}
