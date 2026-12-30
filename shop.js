// 皮肤商店：把全部可买的皮肤放在一个页面里。点进去可以预览、解锁、装备（复用角色皮肤那套逻辑）。
import { h, toast } from "./util.js?v=1798597040";
import { CHARACTERS } from "./characters.js?v=1798597040";
import { allSkinsFor, skinOwned, skinCost, SKIN_INFO, isGuest, skinLabel, skinTag } from "./skins.js?v=1798597040";
import { openSkin } from "./charselect.js?v=1798597040";
import { CURRENCY, DAWN } from "./characters.js?v=1798597040";

export function shopPage(api, $view) {
  const page = h("div", { class: "shop-page" });
  $view.append(page);

  const wallet = h("div", { class: "looks-wallet muted", text: "读取中…" });
  const grid = h("div", { class: "shop-grid" });
  const hint = h("p", { class: "muted shop-hint", text: "点一款皮肤可以预览、解锁或装备。解锁后永久有效，换设备也在。" });

  let have = { crystals: 0, dawn: 0 }, guest = !api || !api.user;

  async function pull() {
    guest = !api || !api.user;
    if (guest) {
      wallet.textContent = "登录后才能购买和保存皮肤。可以先预览。";
      return;
    }
    try {
      const p = await api.getPlayer();
      have.crystals = (p && p.crystals) || 0;
      have.dawn = (p && p.dawn) || 0;
      wallet.textContent = `可用 ${CURRENCY.icon} ${have.crystals} ${CURRENCY.name}  ·  ${DAWN.icon} ${have.dawn} ${DAWN.name}`;
    } catch (_) {
      wallet.textContent = "源晶暂时读不到";
    }
  }

  function paint() {
    const sections = [];
    for (const c of CHARACTERS) {
      if (c.hidden) continue;
      const skins = allSkinsFor(c).filter((k) => k !== "classic"); // 经典免费，不单独列
      if (!skins.length) continue;
      const row = h("div", { class: "shop-row" },
        h("div", { class: "shop-char" }, h("b", { text: c.name }), h("small", { class: "muted", text: c.title })));
      const items = h("div", { class: "shop-items" });
      for (const k of skins) {
        const info = SKIN_INFO[k];
        if (!info) continue;
        const own = skinOwned(c, k);
        const cost = skinCost(k);
        const item = h("button", {
          class: "shop-item" + (own ? " own" : "") + (cost.key === "quest" ? " quest" : ""),
          type: "button",
          onclick: () => openSkin(c, k, () => { pull().then(paint); })
        },
          h("b", { text: info.name }),
          h("span", { class: "shop-tag", text: own ? "已拥有" : cost.key === "quest" ? "做任务拿" : cost.tag }),
          h("small", { text: skinTag(k) || "" }),
          h("em", { text: own ? "点击装备" : "点击预览 / 购买" }));
        items.append(item);
      }
      row.append(items);
      sections.push(row);
    }
    grid.replaceChildren(...sections);
  }

  page.append(
    h("div", { class: "page-head" },
      h("h2", { text: "皮肤商店" }),
      h("span", { class: "muted", text: "全部角色皮肤，直接买或从角色页进去买" })),
    wallet,
    grid,
    hint,
    h("div", { class: "shop-links" },
      h("a", { class: "btn", href: "#game" }, "去游戏选角色"),
      h("a", { class: "btn", href: "#looks" }, "名片与装扮")));

  paint();
  pull().then(paint).catch(() => {});
}
