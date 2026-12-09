// 游戏页：战斗 / 角色 / 排行榜
import { createGame } from "./game.js";
import { CHARACTERS, CURRENCY } from "./characters.js";
import { h, toast } from "./util.js";

const state = { tab: "fight", selected: "lenie" };

export async function viewGame({ api, $view, setCleanup }) {
  let player = null;  // { crystals, owned, selected }
  let game = null;
  const wrap = h("div"); $view.append(wrap);
  const wallet = h("div", { class: "wallet" });

  async function loadPlayer() {
    try { player = api.user ? await api.getPlayer() : null; } catch (e) { player = null; }
    if (player) state.selected = player.selected || state.selected;
    drawWallet();
  }
  function drawWallet() {
    wallet.replaceChildren(
      h("span", { class: "gem", text: CURRENCY.icon }),
      h("b", { text: player ? String(player.crystals) : "—" }),
      h("span", { text: " " + CURRENCY.name }),
      ...(!api.user ? [h("a", { class: "btn small", href: "#login", style: "margin-left:10px" }, "登录后保存")] : []));
  }

  function tabs() {
    const t = (id, name) => h("button", { class: state.tab === id ? "on" : "", onclick: () => { state.tab = id; draw(); } }, name);
    return h("div", { class: "seg" }, t("fight", "战斗"), t("roster", "角色"), t("board", "排行榜"));
  }

  function draw() {
    game && game.destroy(); game = null;
    const content = state.tab === "fight" ? fight() : state.tab === "roster" ? roster() : board();
    wrap.replaceChildren(h("div", { class: "page-head" }, h("h2", { text: "不死长夜" }), tabs(), wallet), content);
    if (state.tab === "fight") requestAnimationFrame(() => content._init && content._init());
  }

  // ---------- 战斗 ----------
  function fight() {
    const char = CHARACTERS.find((c) => c.id === state.selected) || CHARACTERS[0];
    const canvas = h("canvas");
    const overlay = h("div", { class: "overlay" });
    const btn = (label, action, cls = "") => {
      const b = h("button", { class: "pb " + cls }, label);
      const down = (e) => { e.preventDefault(); b.classList.add("on"); game && game.press(action, true); };
      const up = (e) => { e.preventDefault(); b.classList.remove("on"); game && game.press(action, false); };
      b.addEventListener("pointerdown", down);
      b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
      return b;
    };
    const pad = h("div", { class: "pad2" },
      h("div", { class: "dpad" }, btn("◀", "left", "dir"), btn("▼", "down", "dn"), btn("▶", "right", "dir")),
      h("div", { class: "acts" },
        btn("技", "skill", "sk"), btn("重", "heavy"), btn("闪", "dodge"),
        btn("跳", "jump"), btn("攻", "attack", "big")));
    const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    const stage = h("div", { class: "stage" + (touch ? " touch" : "") }, canvas, overlay, pad);

    function show(title, lines, label) {
      overlay.replaceChildren(
        h("h2", { text: title }),
        ...lines.map((t) => h("p", { text: t })),
        h("button", { class: "btn solid", style: "margin-top:10px", onclick: () => { overlay.hidden = true; game.start(); } }, label));
      overlay.hidden = false;
    }

    const el = h("div", {}, stage,
      h("div", { class: "keys card" },
        h("div", {}, h("kbd", {}, "A"), h("kbd", {}, "D"), " 移动　", h("kbd", {}, "W"), "/", h("kbd", {}, "K"), " 跳（可二段跳）　", h("kbd", {}, "S"), " 从平台跳下"),
        h("div", {}, h("kbd", {}, "J"), " 攻击（连按三连斩）　", h("kbd", {}, "L"), " 重击（破防）　", h("kbd", {}, "I"), "/", h("kbd", {}, "Shift"), " 闪避"),
        h("div", {}, h("kbd", {}, "U"), ` ${char.skill.name}：破魔值满了才能用`),
        h("div", { class: "muted", text: "像死亡细胞一样：一局死了就从头来。每清完一夜，从三份赐福里挑一份，越往后越强。" }),
        h("div", { class: "muted", text: "看到敌人头上的“!”就闪避——在它打中你的瞬间闪开会触发完美闪避，时间变慢并回破魔值。手机横过来玩更顺手。" })));

    el._init = () => {
      game = createGame(canvas, char, {
        bottomSpace: touch ? 150 : 0,
        onChoice: (opts, pick) => {
          overlay.replaceChildren(
            h("h2", { text: "选择一份赐福" }),
            h("p", { text: "这一局里会一直有效，可以叠加。" }),
            h("div", { class: "bless" }, opts.map((o) => h("button", { class: "bless-card", onclick: () => { overlay.hidden = true; pick(o.id); } },
              h("b", { text: o.name }), h("span", { text: o.desc })))));
          overlay.hidden = false;
        },
        onGameOver: async ({ score, night, crystals, best }) => {
          const lines = [`撑到第 ${night} 夜，${score} 分，最高 ${best} 连击`, `获得 ${CURRENCY.icon} ${crystals} ${CURRENCY.name}`];
          if (api.user) {
            try {
              player = player || { crystals: 0, owned: ["lenie"] };
              player = { ...player, crystals: (player.crystals || 0) + crystals, selected: state.selected };
              await api.savePlayer(player); drawWallet();
              if (score > 0 && await api.submitScore(score, night)) lines.push("新纪录！已记入排行榜");
            } catch (e) { lines.push("存档失败：" + api.errText(e)); }
          } else lines.push("登录后源晶和成绩才会保存");
          show("长夜吞没了你", lines, "再战一夜");
        }
      });
      show("不死长夜", [`你是${char.title}${char.name}。神月之下，不死者从两侧涌来。`, "撑过一夜又一夜，每五夜会有长夜之影降临。"], "开始");
    };
    return el;
  }

  // ---------- 角色 ----------
  function roster() {
    const owned = new Set((player && player.owned) || ["lenie"]);
    const cards = CHARACTERS.map((c) => {
      const has = owned.has(c.id) || c.price === 0;
      const sel = state.selected === c.id;
      return h("article", { class: "char" + (sel ? " sel" : "") },
        h("div", { class: "char-art", style: `--c1:${c.colors.cloak};--c2:${c.colors.glow}` },
          h("span", { class: "char-initial", text: c.name.slice(0, 1) })),
        h("div", { class: "char-info" },
          h("div", { class: "char-title", text: c.title }),
          h("h3", { text: c.name }),
          h("p", { class: "muted", text: c.desc }),
          h("div", { class: "stats" },
            stat("生命", c.stats.hp, 200), stat("攻击", c.stats.atk, 20), stat("速度", c.stats.speed, 350)),
          h("div", { class: "skill" }, h("b", { text: "技能 · " + c.skill.name }), h("span", { text: c.skill.desc })),
          h("div", { class: "skill" }, h("b", { text: "被动 · " + c.passive.name }), h("span", { text: c.passive.desc })),
          h("div", { class: "row" },
            has
              ? h("button", { class: "btn " + (sel ? "ghost" : "solid"), disabled: sel, onclick: async () => {
                  state.selected = c.id;
                  if (player) { player = { ...player, selected: c.id }; try { await api.savePlayer(player); } catch (_) {} }
                  toast(`${c.name} 出战`); draw();
                } }, sel ? "出战中" : "设为出战")
              : h("button", { class: "btn", onclick: () => unlock(c) }, `${CURRENCY.icon} ${c.price} 解锁`))));
    });
    cards.push(h("article", { class: "char locked" },
      h("div", { class: "char-art" }, h("span", { class: "char-initial", text: "?" })),
      h("div", { class: "char-info" }, h("h3", { text: "更多角色" }),
        h("p", { class: "muted", text: `获取角色的系统还在设计中。现在打怪攒下的${CURRENCY.name}会一直留在账号里，以后可以用来解锁新角色。` }))));
    return h("div", { class: "roster" }, cards);
  }
  function stat(name, v, max) {
    return h("div", { class: "stat" }, h("span", { text: name }), h("div", { class: "bar" }, h("i", { style: `width:${Math.min(100, v / max * 100)}%` })), h("b", { text: String(v) }));
  }
  async function unlock(c) {
    if (!api.user || !player) return toast("先登录");
    if (player.crystals < c.price) return toast(`${CURRENCY.name}不够，还差 ${c.price - player.crystals}`);
    player = { ...player, crystals: player.crystals - c.price, owned: [...new Set([...(player.owned || []), c.id])] };
    try { await api.savePlayer(player); toast(`解锁了 ${c.name}`); drawWallet(); draw(); } catch (e) { toast(api.errText(e)); }
  }

  // ---------- 排行榜 ----------
  function board() {
    const ol = h("ol", { class: "board card" }, h("li", { text: "加载中…" }));
    api.topScores().then((top) => {
      ol.replaceChildren(...(top.length ? top.map((s, i) =>
        h("li", {}, h("span", { class: "n", text: String(i + 1) }), h("span", { class: "nm", text: s.name || "旅人" }),
          h("span", { class: "wv", text: s.wave ? `第 ${s.wave} 夜` : "" }), h("span", { class: "s", text: String(s.score) })))
        : [h("li", { text: "还没有人上榜" })]));
    }).catch(() => ol.replaceChildren(h("li", { text: "排行榜读取失败" })));
    return ol;
  }

  draw();
  await loadPlayer();
  const off = api.onAuth(async () => { await loadPlayer(); if (state.tab !== "fight") draw(); });
  setCleanup(() => { off(); game && game.destroy(); });
}
