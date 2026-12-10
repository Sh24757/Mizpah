// 《不死长夜》页面：介绍 → 选模式 → 全屏战斗（可暂停、退出）
import { createGame } from "./game.js?v=1796864761";
import { CHARACTERS, CURRENCY } from "./characters.js?v=1796864761";
import { h, toast } from "./util.js?v=1796864761";
import { touchControls, schemeToggle } from "./controls.js?v=1796864761";
import { sfxToggle } from "./sfx.js?v=1796864761";
import { charButton } from "./charselect.js?v=1796864761";

const MODES = [
  { id: "normal", name: "十夜", tag: "推荐", desc: "撑过十夜就算通关。第 5 夜和第 10 夜各有一只长夜之影。通关多给 50 源晶。" },
  { id: "endless", name: "无尽长夜", tag: "", desc: "没有尽头，一夜比一夜难，看你能撑到第几夜。适合冲排行榜。" },
  { id: "hard", name: "困难", tag: "源晶 ×2", desc: "十夜通关，但敌人更硬、下手更重。拿到的源晶翻倍。" }
];
const savedChar = () => { try { return localStorage.getItem("msj_char") || "lenie"; } catch (_) { return "lenie"; } };
const state = { screen: "intro", selected: savedChar() };
const touch = () => "ontouchstart" in window || navigator.maxTouchPoints > 0;

export async function viewGame({ api, $view, setCleanup }, sub) {
  let player = null, game = null, fs = null;
  const wrap = h("div"); $view.append(wrap);
  if (sub === "modes" || sub === "roster" || sub === "board") state.screen = sub; else state.screen = "intro";

  const wallet = h("div", { class: "wallet" });
  async function loadPlayer() {
    try { player = api.user ? await api.getPlayer() : null; } catch (_) { player = null; }
    if (player && player.selected) state.selected = player.selected;
    wallet.replaceChildren(h("span", { class: "gem", text: CURRENCY.icon }), h("b", { text: player ? String(player.crystals) : "—" }), h("span", { text: " " + CURRENCY.name }));
  }
  const STORY = CHARACTERS.filter((c) => !c.arenaOnly); // 闯关还没做弓箭：西蒙先只在竞技场
  const char = () => STORY.find((c) => c.id === state.selected) || STORY[0];
  const go = (screen) => { state.screen = screen; draw(); window.scrollTo(0, 0); };

  function draw() {
    if (state.screen === "intro") wrap.replaceChildren(intro());
    else if (state.screen === "modes") wrap.replaceChildren(back("intro", "← 返回介绍"), h("h2", { class: "sec-title", text: "选择模式" }), modes());
    else if (state.screen === "roster") wrap.replaceChildren(back("intro", "← 返回介绍"), h("div", { class: "page-head" }, h("h2", { text: "角色" }), wallet), roster());
    else if (state.screen === "board") wrap.replaceChildren(back("intro", "← 返回介绍"), h("h2", { class: "sec-title", text: "排行榜" }), board());
  }
  const back = (to, label) => h("button", { class: "back linkish", onclick: () => go(to) }, label);

  // ---------- 外层：介绍 ----------
  function intro() {
    const c = char();
    return h("div", { class: "game-intro" },
      h("section", { class: "gi-hero" },
        h("div", { class: "gi-moon" }),
        h("div", { class: "gi-text" },
          h("div", { class: "gi-kicker", text: "第一纪元 · 不死长夜时代" }),
          h("h1", { text: "不死长夜" }),
          h("p", { text: "399 年，吃过宴肉的人一夜之间变成了不死者，长夜笼罩大陆。破魔者乐尼在长夜中醒来——手里的剑能斩断被强行维持的东西。" }),
          h("div", { class: "gi-btns" },
            h("button", { class: "btn solid big", onclick: () => go("modes") }, "开始"),
            h("button", { class: "btn", onclick: () => go("roster") }, "角色"),
            h("button", { class: "btn", onclick: () => go("board") }, "排行榜")),
          h("div", { class: "gi-wallet" }, wallet, !api.user ? h("a", { href: "#login", class: "muted" }, "登录后源晶和成绩才会保存") : null))),
      h("section", { class: "gi-feats" },
        feat("一局一条命", "死了就从第一夜重来，像死亡细胞一样。"),
        feat("每夜三选一", "清完一夜挑一份赐福：吸血、第四斩、月之盾……越叠越强。"),
        feat("看准再闪", "闪避是朝方向冲刺，空中也能冲一次：跳、二段跳、冲刺能连成三段。敌人冒“!”时闪开会触发完美闪避。"),
        feat("长夜之影", "每五夜出现一次的 Boss，会放弹、瞬移、召地刺。")),
      h("section", { class: "card gi-keys" },
        h("h3", { text: "操作" }),
        h("div", { class: "keys" },
          h("div", {}, h("kbd", {}, "A"), h("kbd", {}, "D"), " 移动　", h("kbd", {}, "W"), " 跳（可二段跳）　", h("kbd", {}, "S"), " 从平台跳下"),
          h("div", {}, h("kbd", {}, "J"), " 攻击（连按三连斩，按住是重击）　", h("kbd", {}, "I"), " 冲刺闪避（空中也行）　", h("kbd", {}, "U"), ` 大招·${c.skill.name}`),
          h("div", {}, h("kbd", {}, "Esc"), " / ", h("kbd", {}, "P"), " 暂停"),
          touch() ? schemeToggle() : null,
          h("div", { class: "muted", text: "手机：左边摇杆——左右移动，往上推跳（推两次二段跳），往下拉从平台跳下；右边 攻 / 闪 / 大招，按住「攻」是重击。闪避朝摇杆方向冲刺，空中也能冲一次。上方 ❚❚ 暂停。" }))));
  }
  const feat = (t, d) => h("div", { class: "feat" }, h("b", { text: t }), h("span", { text: d }));

  // ---------- 中层：选模式 ----------
  function modes() {
    const c = char();
    return h("div", {},
      h("div", { class: "mode-list" }, MODES.map((m) =>
        h("button", { class: "mode-card", onclick: () => play(m) },
          h("span", { class: "mode-top" }, h("b", { text: m.name }), m.tag ? h("span", { class: "badge", text: m.tag }) : null),
          h("span", { class: "muted", text: m.desc })))),
      h("div", { style: "margin-top:14px" }, charButton("出战角色", c, async (nc) => {
        state.selected = nc.id; try { localStorage.setItem("msj_char", nc.id); } catch (_) {}
        if (player) { player = { ...player, selected: nc.id }; try { await api.savePlayer(player); } catch (_) {} }
        draw();
      }, { owned: player && player.owned, title: "选择出战角色" })));
  }

  // ---------- 里层：全屏战斗 ----------
  function play(mode) {
    const c = char();
    const canvas = h("canvas"), overlay = h("div", { class: "overlay" });
    const makePad = () => touchControls((a, d) => game && game.press(a, d));
    let pad = makePad();
    const swapPad = () => { const np = makePad(); fs.replaceChild(np, pad); pad = np; };
    const pauseBtn = h("button", { class: "pause-btn", "aria-label": "暂停", onclick: () => pause() }, "❚❚");
    fs = h("div", { class: "fs-game" + (touch() ? " touch" : "") }, canvas, pauseBtn, pad, overlay);
    document.body.append(fs); document.body.classList.add("no-scroll");

    const show = (title, lines, buttons) => {
      overlay.replaceChildren(h("h2", { text: title }), ...lines.map((t) => h("p", { text: t })), h("div", { class: "ov-btns" }, buttons));
      overlay.hidden = false;
    };
    const exit = (to) => { closeFs(); go(to); };
    function pause() {
      if (!game || overlay.hidden === false) return;
      game.setPaused(true);
      show("暂停", [`${mode.name} · ${c.name}`], [
        schemeToggle(swapPad),
        sfxToggle(h),
        h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; game.setPaused(false); } }, "继续"),
        h("button", { class: "btn", onclick: () => { overlay.hidden = true; game.setPaused(false); game.start(); } }, "重新开始"),
        h("button", { class: "btn", onclick: () => exit("modes") }, "换模式"),
        h("button", { class: "btn ghost", onclick: () => exit("intro") }, "退出")]);
    }
    fs._pause = pause;

    game = createGame(canvas, c, {
      mode: mode.id,
      bottomSpace: touch() ? 170 : 0,
      onChoice: (opts, pick) => {
        overlay.replaceChildren(h("h2", { text: "选择一份赐福" }), h("p", { text: "这一局里一直有效，可以叠加。" }),
          h("div", { class: "bless" }, opts.map((o) => h("button", { class: "bless-card", onclick: () => { overlay.hidden = true; pick(o.id); } },
            h("b", { text: o.name }), h("span", { text: o.desc })))));
        overlay.hidden = false;
      },
      onGameOver: async ({ score, night, crystals, best, won }) => {
        const lines = [won ? `熬过了全部 ${night} 夜！${score} 分` : `撑到第 ${night} 夜，${score} 分，最高 ${best} 连击`, `获得 ${CURRENCY.icon} ${crystals} ${CURRENCY.name}`];
        if (api.user) {
          try {
            player = player || { crystals: 0, owned: ["lenie"] };
            player = { ...player, crystals: (player.crystals || 0) + crystals, selected: state.selected };
            await api.savePlayer(player); loadPlayer();
            if (score > 0 && await api.submitScore(score, night)) lines.push("新纪录！已记入排行榜");
          } catch (e) { lines.push("存档失败：" + api.errText(e)); }
        } else lines.push("登录后源晶和成绩才会保存");
        show(won ? "长夜已尽" : "长夜吞没了你", lines, [
          h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; game.start(); } }, "再来一局"),
          h("button", { class: "btn", onclick: () => exit("modes") }, "换模式"),
          h("button", { class: "btn ghost", onclick: () => exit("intro") }, "退出")]);
      }
    });
    requestAnimationFrame(() => {
      show(mode.name, [mode.desc], [
        h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; game.start(); } }, "开打"),
        h("button", { class: "btn ghost", onclick: () => exit("modes") }, "返回")]);
    });
  }
  function closeFs() {
    game && game.destroy(); game = null;
    if (fs) { fs.remove(); fs = null; }
    document.body.classList.remove("no-scroll");
  }
  // 切到别的应用 / 按 Esc、P 时自动暂停
  const onVis = () => { if (document.hidden && fs && fs._pause) fs._pause(); };
  const onKey = (e) => { if ((e.code === "Escape" || e.code === "KeyP") && fs && fs._pause) { e.preventDefault(); fs._pause(); } };
  document.addEventListener("visibilitychange", onVis); addEventListener("keydown", onKey);

  // ---------- 角色 ----------
  function roster() {
    const owned = new Set((player && player.owned) || ["lenie"]);
    const cards = STORY.map((c) => {
      const has = owned.has(c.id) || c.price === 0, sel = state.selected === c.id;
      return h("article", { class: "char" + (sel ? " sel" : "") },
        h("div", { class: "char-art", style: `--c1:${c.colors.cloak};--c2:${c.colors.glow}` }, h("span", { class: "char-initial", text: c.initial || c.name.slice(0, 1) })),
        h("div", { class: "char-info" },
          h("div", { class: "char-title", text: (c.era ? c.era + " · " : "") + c.title }), h("h3", { text: c.name }), h("div", { class: "skill" }, h("b", { text: "简介" }), h("span", { text: c.desc })),
          h("div", { class: "stats" }, stat("生命", c.stats.hp, 200), stat("攻击", Math.round(c.stats.atk * ((c.moveMul && c.moveMul.dmg) || 1) * (c.style === "heavy" ? 1 : 0.9)), 20), stat("出手", c.style === "heavy" ? "慢" : "快", 0)),
          h("div", { class: "skill" }, h("b", { text: "大招 · " + c.skill.name }), h("span", { text: c.skill.desc })),
          c.passive ? h("div", { class: "skill" }, h("b", { text: "被动 · " + c.passive.name }), h("span", { text: c.passive.desc })) : null,
          c.styleDesc ? h("div", { class: "skill" }, h("b", { text: "玩法" }), h("span", { text: c.styleDesc })) : null,
          h("div", { class: "row" }, has
            ? h("button", { class: "btn " + (sel ? "ghost" : "solid"), disabled: sel, onclick: async () => {
                state.selected = c.id; try { localStorage.setItem("msj_char", c.id); } catch (_) {}
                if (player) { player = { ...player, selected: c.id }; try { await api.savePlayer(player); } catch (_) {} }
                toast(`${c.name} 出战`); draw(); } }, sel ? "出战中" : "设为出战")
            : h("button", { class: "btn", onclick: () => unlock(c) }, `${CURRENCY.icon} ${c.price} 解锁`))));
    });
    cards.push(h("article", { class: "char locked" }, h("div", { class: "char-art" }, h("span", { class: "char-initial", text: "?" })),
      h("div", { class: "char-info" }, h("h3", { text: "更多角色" }), h("p", { class: "muted", text: `获取角色的系统还在设计中。攒下的${CURRENCY.name}会一直留在账号里，以后可以用来解锁新角色。` }))));
    return h("div", { class: "roster" }, cards);
  }
  const stat = (n, v, max) => h("div", { class: "stat" }, h("span", { text: n }), h("div", { class: "bar" }, h("i", { style: `width:${max ? Math.min(100, v / max * 100) : (v === "快" ? 90 : 45)}%` })), h("b", { text: String(v) }));
  async function unlock(c) {
    if (!api.user || !player) return toast("先登录");
    if (player.crystals < c.price) return toast(`${CURRENCY.name}不够，还差 ${c.price - player.crystals}`);
    player = { ...player, crystals: player.crystals - c.price, owned: [...new Set([...(player.owned || []), c.id])] };
    try { await api.savePlayer(player); toast(`解锁了 ${c.name}`); loadPlayer(); draw(); } catch (e) { toast(api.errText(e)); }
  }

  // ---------- 排行榜 ----------
  function board() {
    const ol = h("ol", { class: "board card" }, h("li", { text: "加载中…" }));
    api.topScores().then((top) => ol.replaceChildren(...(top.length ? top.map((s, i) =>
      h("li", {}, h("span", { class: "n", text: String(i + 1) }), h("span", { class: "nm", text: s.name || "旅人" }),
        h("span", { class: "wv", text: s.wave ? `第 ${s.wave} 夜` : "" }), h("span", { class: "s", text: String(s.score) })))
      : [h("li", { text: "还没有人上榜" })]))).catch(() => ol.replaceChildren(h("li", { text: "排行榜读取失败" })));
    return ol;
  }

  await loadPlayer();
  draw();
  const off = api.onAuth(async () => { await loadPlayer(); if (!fs) draw(); });
  setCleanup(() => { off(); closeFs(); document.removeEventListener("visibilitychange", onVis); removeEventListener("keydown", onKey); });
}
