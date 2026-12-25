import {avatar} from "./profile.js?v=1798181138";
import { keyAction } from "./keybinds.js?v=1798181138";
// 《不死长夜》页面：介绍 → 选模式 → 全屏战斗（可暂停、退出）
import { CHARACTERS, CURRENCY } from "./characters.js?v=1798181138";
import { h, toast } from "./util.js?v=1798181138";
import { touchControls, schemeToggle } from "./controls.js?v=1798181138";
import { poolOf, allOf } from "./talents.js?v=1798181138";
import { grantXP, talRow, talIcon, KIND_CLASS } from "./progress.js?v=1798181138";
import { skinToggle, speedToggle } from "./skins.js?v=1798181138";
import { pixelToggle, animToggle } from "./pixel.js?v=1798181138";
import { sfxToggle } from "./sfx.js?v=1798181138";
/* 打怪引擎 game.js 和选角色界面 charselect.js（连带竞技场的 fighter.js）很大，介绍页用不到：
   进页面先把介绍画出来，同时在后台下它们；点「开始」「角色」时一般已经下好了 */
let heavy = null;
const loadHeavy = () => (heavy ||= Promise.all([import("./game.js?v=1798181138"), import("./charselect.js?v=1798181138")])
  .then(([g, cs]) => ({ createGame: g.createGame, charButton: cs.charButton, openCharSelect: cs.openCharSelect }))
  .catch((e) => { heavy = null; throw e; }));

const MODES = [ /* 顺序：普通 → 困难 → 无尽（通关普通后开）→ 伪源 Boss（通关后开，可以反复挑战） */
  { id: "normal", name: "普通", tag: "十夜 · 推荐", desc: "跳过断墙，沿浮阶登上屋顶，拾取生命或能量。每夜改换路线，清完一夜挑一个天赋。第 5 夜迎战长夜之影，第 10 夜清除守卫后挑战伪源。通关多给 50 源晶。" },
  { id: "hard", name: "困难", tag: "源晶 ×2", desc: "十夜通关，但敌人更硬、下手更重。拿到的源晶翻倍。" },
  { id: "endless", name: "无尽长夜", tag: "", need: "clear", desc: "没有尽头，一夜比一夜难，看你能撑到第几夜。适合冲排行榜。" },
  { id: "boss", name: "Boss", tag: "挑战", need: "clear", desc: "看已经打过的 Boss，点进去直接挑战。以后会有更多 Boss。" }
];
/* Boss 一览：打过（通关普通）就能反复挑战；以后新 Boss 往这里加 */
const BOSSES = [
  { id: "weiyuan", name: "伪源", tag: "Boss", need: "clear", desc: "直接挑战长夜的源头。先砍断连着它的宴肉，它才停止续生；打掉一半血它会变成不朽，去拿分裂花，拿着花砍它，才能把不朽分出去。" },
  { id: "baoshi", name: "暴食之王", tag: "敬请期待", soon: true, desc: "还在做，敬请期待。" }
];
const savedChar = () => { try { return localStorage.getItem("msj_char") || "lenie"; } catch (_) { return "lenie"; } };
const state = { screen: "intro", selected: savedChar() };
const touch = () => "ontouchstart" in window || navigator.maxTouchPoints > 0;

export async function viewGame({ api, $view, setCleanup }, sub) {
  let player = null, game = null, fs = null;
  const wrap = h("div"); $view.append(wrap);
  if (sub === "modes" || sub === "board") state.screen = sub; else state.screen = "intro";
  const openRoster = sub === "roster"; // 旧的“角色”页改成直接打开选角色界面

  const wallet = h("div", { class: "wallet" });
  async function loadPlayer() {
    try { player = api.user ? await api.getPlayer() : null; } catch (_) { player = null; }
    if (player && player.selected) state.selected = player.selected;
    wallet.replaceChildren(h("span", { class: "gem", text: CURRENCY.icon }), h("b", { text: player ? String(player.crystals) : "—" }), h("span", { text: " " + CURRENCY.name }));
  }
  const isAdmin = () => !!(api.user && api.user.isAdmin); /* 站长：角色全解锁、Boss 直接打、能慢放 */
  const ownedList = () => (isAdmin() ? null : (player && player.owned) || ["lenie"]);
  const cleared = () => isAdmin() || !!(player && player.cleared); /* 玩家要先通关十夜，才看得到伪源 Boss */
  let gameSpeed = 1;
  const STORY = CHARACTERS.filter((c) => !c.arenaOnly); // arenaOnly：闯关里还没做好的角色（现在全部都能玩）
  const char = () => STORY.find((c) => c.id === state.selected) || STORY[0];
  const go = (screen) => { state.screen = screen; draw(); window.scrollTo(0, 0); };

  let K = null; /* 下好的 game.js / charselect.js */
  const withHeavy = (fn, failed) => { if (K) return fn(); loadHeavy().then((k) => { K = k; if (wrap.isConnected) fn(); }).catch(() => { toast("没加载成功，可能是网络不好，再点一次试试"); failed && wrap.isConnected && failed(); }); };
  function draw() {
    if (state.screen === "modes" && !K) { wrap.replaceChildren(h("div", { class: "boot-wait" }, h("span", { class: "boot-dot" }), "加载中…")); withHeavy(draw, () => go("intro")); return; }
    if (state.screen === "intro") wrap.replaceChildren(intro());
    else if (state.screen === "modes") wrap.replaceChildren(back("intro", "← 返回介绍"), h("h2", { class: "sec-title", text: "选择模式" }), modes());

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
            h("button", { class: "btn", onclick: () => pickChar() }, "角色"),
            h("button", { class: "btn", onclick: () => go("board") }, "排行榜")),
          h("div", { class: "gi-wallet" }, wallet, !api.user ? h("a", { href: "#login", class: "muted" }, "登录后源晶和成绩才会保存") : null))),
      h("section", { class: "gi-feats" },
        feat("一局一条命", "死了就从第一夜重来，像死亡细胞一样。"),
        feat("每夜挑一个天赋", "清完一夜三选一：法术、道具、职业招式、角色专属。有些凑成一对，还会自动合成更厉害的。"),
        feat("看准再闪", "闪避是朝方向冲刺，空中也能冲一次：跳、二段跳、冲刺能连成三段。敌人冒“!”时闪开会触发完美闪避。"),
        feat("长夜之影 · 伪源", "第 5 夜是长夜之影：放弹、瞬移、召地刺。第 10 夜是伪源：有存在、无灵的假源，要砍断宴肉、拿分裂花才打得死。")),
      h("section", { class: "card gi-keys" },
        h("h3", { text: "操作" }),
        h("div", { class: "keys" },
          h("div", {}, h("kbd", {}, "A"), h("kbd", {}, "D"), " 移动　", h("kbd", {}, "W"), " 跳（可二段跳）　", h("kbd", {}, "S"), " 从平台跳下"),
          h("div", {}, h("kbd", {}, "J"), " 攻击（连按出连招，按住是重击）　", h("kbd", {}, "I"), " 冲刺闪避（空中也行）　", h("kbd", {}, "U"), ` 大招·${c.skill.name}`),
          h("div", { class: "muted", text: `现在出战：${c.name}（${c.title}）。每个角色的连招、重击、被动都不一样，点「角色」看详细介绍。` }),
          h("div", {}, h("kbd", {}, "Esc"), " / ", h("kbd", {}, "P"), " 暂停"),
          touch() ? schemeToggle() : null,
          h("div", { class: "muted", text: "手机：左边摇杆——左右移动，往上推跳（推两次二段跳），往下拉从平台跳下；右边 攻 / 闪 / 大招，按住「攻」是重击。闪避朝摇杆方向冲刺，空中也能冲一次。上方 ❚❚ 暂停。" }))));
  }
  const feat = (t, d) => h("div", { class: "feat" }, h("b", { text: t }), h("span", { text: d }));

  // ---------- 中层：选模式 ----------
  function modes() {
    const c = char();
    const charRow = h("div", { style: "margin-bottom:14px" }, K.charButton("出战角色", c, async (nc) => {
        state.selected = nc.id; try { localStorage.setItem("msj_char", nc.id); } catch (_) {}
        if (player) { try { const q = (await api.getPlayer()) || player; player = { ...q, selected: nc.id }; await api.savePlayer(player); } catch (_) {} } /* 先重新读存档：别把在选角色 / 皮肤界面刚买的东西盖掉 */
        draw();
      }, { owned: ownedList(), title: "选择出战角色", blocked: storyBlocked, note: STORY_NOTE, onBought: loadPlayer }));
    const talBtn = isAdmin() ? h("button", { class: "btn small", style: "margin:-6px 0 14px", onclick: () => pickTalents(c) }, `站长 · 开局带天赋（${adminTal(c).length} 个）›`) : "";
    const curReg = (() => { try { return localStorage.getItem("msj_admin_region") || "old"; } catch (_) { return "old"; } })();
    const mapSeg = isAdmin() ? h("div", { style: "margin:0 0 14px" }, h("div", { class: "muted", style: "font-size:12px;margin-bottom:4px", text: "站长 · 选地图（玩家只有「原来的街区」）" }),
      h("div", { class: "seg" }, [["old", "原来的街区"], ["random", "随机"], ["city", "新分城"], ["crypt", "大神殿地宫"], ["castle", "城堡地宫"]].map(([k, n]) =>
        h("button", { class: curReg === k || (k === "castle" && curReg.startsWith("castle")) ? "on" : "", onclick: () => { try { k ? localStorage.setItem("msj_admin_region", k) : localStorage.removeItem("msj_admin_region"); } catch (_) {} draw(); } }, n))),
      curReg.startsWith("castle") ? h("div", { class: "seg", style: "margin-top:6px" }, [["castle", "随机房间"], ["castleT", "主题·新分城"], ["castleC", "主题·地宫"], ...[1, 2, 3, 4, 5, 6].map((i) => ["castle" + i, "第" + i + "关"]), ["castle7", "第7关 遗落王城"]].map(([k, n]) => /* 城堡地宫的六关：指定只玩哪一关 */
        h("button", { class: curReg === k ? "on" : "", onclick: () => { try { localStorage.setItem("msj_admin_region", k); } catch (_) {} draw(); } }, n))) : "") : "";
    return h("div", {}, charRow, talBtn, mapSeg, /* 角色放在最上面，一眼看见用谁打 */
      h("div", { class: "mode-list" }, MODES.map((m) => {
        if (m.id === "boss" && cleared()) return h("button", { class: "mode-card mode-art art-boss", onclick: (e) => bossList(e.currentTarget.parentNode) },
          h("span", { class: "mode-top" }, h("b", { text: m.name }), h("span", { class: "badge", text: `已击败 ${BOSSES.filter((b) => !b.soon).length} 个` })), h("span", { class: "muted", text: m.desc }));
        const locked = m.need === "clear" && !cleared();
        const tag = m.id === "weiyuan" && cleared() ? "已打过 · 再挑战" : m.tag;
        return h("button", { class: "mode-card mode-art art-" + m.id + (locked ? " locked" : ""), disabled: locked, onclick: () => play(m) },
          h("span", { class: "mode-top" }, h("b", { text: (locked ? "🔒 " : "") + m.name }), tag ? h("span", { class: "badge", text: tag }) : null),
          h("span", { class: "muted", text: locked ? "先通关一次「普通」（打赢第 10 夜的伪源）才能玩。" : m.desc }));
      })));
  }
  // 站长：开局直接带哪些天赋（通用、职业、角色随便选，可以一个都不带），记在本机。能叠的多点几下，点满了再点就清掉
  function adminTal(c) {
    const all = allOf(c.id, c.name); let ids = [];
    try { ids = JSON.parse(localStorage.getItem("msj_admin_tal_" + c.id) || "[]"); } catch (_) {}
    return ids.map((id) => all.find((t) => t.id === id)).filter(Boolean); /* 改过名、删掉的旧天赋跳过 */
  }
  function pickTalents(c) {
    const all = allOf(c.id, c.name); let sel = adminTal(c).map((t) => t.id);
    const back = h("div", { class: "modal-back" }), box = h("div", { class: "modal tal-pick" }), num = (id) => sel.filter((x) => x === id).length;
    const save = () => { try { localStorage.setItem("msj_admin_tal_" + c.id, JSON.stringify(sel)); } catch (_) {} };
    const tap = (t) => { sel = num(t.id) >= (t.max || 1) ? sel.filter((x) => x !== t.id) : [...sel, t.id]; save(); draw2(); };
    const part = (title, list) => [h("h3", { text: title }), h("div", { class: "tal-rows" }, list.map((t) => { const k = num(t.id); return talRow(t, { char: c, cls: k ? "on" : "", note: k > 1 ? "×" + k : t.max > 1 ? `最多 ${t.max} 次` : t.part || "", onclick: () => tap(t) }); }))];
    const gen = (sub) => all.filter((t) => t.kind === "通用" && t.sub === sub), list = h("div", { class: "tal" });
    const head = h("p", { class: "muted" });
    const draw2 = () => {
      const top = list.scrollTop; head.textContent = `站长专用。选中的开局直接生效（现在 ${sel.length} 个），没选的照样会随机出现。能叠的多点几下。`;
      list.replaceChildren(...part(`${c.name}自己的`, all.filter((t) => t.kind === "角色")), ...part("职业", all.filter((t) => t.kind === "职业")), ...["强化", "护身", "法术", "道具"].flatMap((s) => part("通用 · " + s, gen(s))));
      list.scrollTop = top;
    };
    box.append(h("h2", { text: `${c.name} · 开局带的天赋` }), head,
      h("div", { class: "seg" }, h("button", { onclick: () => { sel = all.filter((t) => t.kind !== "通用").map((t) => t.id); save(); draw2(); } }, "职业和角色全带"), h("button", { onclick: () => { sel = []; save(); draw2(); } }, "全不带")),
      list, h("button", { class: "btn solid", onclick: () => { back.remove(); draw(); } }, "好了"));
    draw2(); back.append(box); back.addEventListener("click", (e) => { if (e.target === back) { back.remove(); draw(); } }); document.body.append(back);
  }
  function bossList(list) { /* 在原地换成 Boss 列表 */
    list.replaceChildren(
      h("button", { class: "linkish", style: "text-align:left", onclick: () => draw() }, "← 返回模式"),
      ...BOSSES.map((b) => h("button", { class: "mode-card mode-art art-" + b.id + (b.soon ? " locked" : ""), disabled: !!b.soon, onclick: () => play(b) },
        h("span", { class: "mode-top" }, h("b", { text: b.name }), h("span", { class: "badge", text: b.soon ? b.tag : "已击败 · 再挑战" })),
        h("span", { class: "muted", text: b.desc }))));
  }
  // 闯关还没做好的角色（西蒙的弓箭、闲材的遁地）：能看介绍，但不能选
  const storyBlocked = (c) => (c.arenaOnly ? "闯关还没开放" : null);
  const STORY_NOTE = null;
  function pickChar() {
    if (!K) return withHeavy(pickChar);
    K.openCharSelect({ title: "选择出战角色", current: char().id, owned: ownedList(), blocked: storyBlocked, note: STORY_NOTE, onBought: loadPlayer, onPick: async (nc) => {
      state.selected = nc.id; try { localStorage.setItem("msj_char", nc.id); } catch (_) {}
      if (player) { try { const q = (await api.getPlayer()) || player; player = { ...q, selected: nc.id }; await api.savePlayer(player); } catch (_) {} } /* 先重新读存档：别把在选角色 / 皮肤界面刚买的东西盖掉 */
      toast(`${nc.name} 出战`); draw();
    } });
  }

  // ---------- 里层：全屏战斗 ----------
  function play(mode) {
    const c = char(); gameSpeed = 1;
    const canvas = h("canvas"), overlay = h("div", { class: "overlay" });
    const makePad = () => touchControls((a, d) => game && game.press(a, d), { ranged: c.style === "ranged", char: c, skillPct: () => (game && game.skillPct ? game.skillPct() : 0) }); // 西蒙：攻击键能拖动瞄准
    let pad = makePad();
    const swapPad = () => { const np = makePad(); fs.replaceChild(np, pad); pad = np; };
    const pauseBtn = h("button", { class: "pause-btn", "aria-label": "暂停", onclick: () => pause() }, "❚❚");
    fs = h("div", { class: "fs-game" + (touch() ? " touch" : "") }, canvas, pauseBtn, pad, overlay);
    document.body.append(fs); document.body.classList.add("no-scroll");

    const show = (title, lines, buttons, more) => {
      overlay.replaceChildren(h("h2", { text: title }), ...lines.map((t) => h("p", { text: t })), h("div", { class: "ov-btns" }, buttons), ...(more ? [more] : []));
      overlay.hidden = false;
    };
    /* 这一局拿到的天赋：暂停时一条一条写说明，打完了只列名字 */
    const owned = () => (game && game.picks ? game.picks() : []);
    const talList = () => { const L = owned(); return L.length ? h("div", { class: "tal-mine" }, h("h3", { text: `这一局的天赋（${L.length}）` }), h("div", { class: "tal-rows" }, L.map((t) => talRow(t, { note: t.n > 1 ? "×" + t.n : "", desc: t.desc })))) : null; };
    const talChips = () => { const L = owned(); return L.length ? h("div", { class: "tal-chips" }, L.map((t) => h("span", { class: KIND_CLASS[t.kind] }, talIcon(t), t.name + (t.n > 1 ? "×" + t.n : "")))) : null; };
    const exit = (to) => { closeFs(); go(to); };
    function pause() {
      if (!game || overlay.hidden === false) return;
      game.setPaused(true);
      show("暂停", [`${mode.name} · ${c.name}`], [
        schemeToggle(swapPad),
        sfxToggle(h),
        skinToggle(h, () => c),
        isAdmin() ? speedToggle(h, () => gameSpeed, (k) => { gameSpeed = k; game && game.setSpeed && game.setSpeed(k); }) : null,
        h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; game.setPaused(false); } }, "继续"),
        h("button", { class: "btn", onclick: () => { overlay.hidden = true; game.setPaused(false); game.start(); } }, "重新开始"),
        h("button", { class: "btn", onclick: () => exit("modes") }, "换模式"),
        h("button", { class: "btn ghost", onclick: () => exit("intro") }, "退出")], talList());
    }
    fs._pause = pause;

    game = K.createGame(canvas, c, {
      region: (() => { try { return isAdmin() ? new URLSearchParams(location.search).get("region") || localStorage.getItem("msj_admin_region") || "old" : "old"; } catch (_) { return "old"; } })(), /* 玩家只有原来的街区（左右有边界、清完怪过夜）；别的地图只有站长能在选模式页选，或者网址加 ?region=city / crypt / castle */
      extraBless: poolOf(c.id, isAdmin() ? { [c.id]: { lv: 10 } } : player && player.mastery, c.name), /* 天赋：熟练度解锁了的职业、角色天赋，和通用的一起随机出；站长全都有 */
      talents: isAdmin() ? adminTal(c) : undefined, /* 站长开局直接带的天赋 */
      mode: mode.id,
      bottomSpace: touch() ? 170 : 0,
      onChoice: (opts, pick, meta) => {
        const at = performance.now(), kind = (o) => (o.kind === "角色" ? `${o.tag}自己的 · ${o.sub}` : `${o.kind} · ${o.kind === "职业" ? o.tag : o.sub}`);
        const pickIt = (o) => { if (performance.now() - at < 350) return; overlay.hidden = true; pick(o.id); }; /* 刚弹出来的 0.35 秒不认：打怪时连点着攻击键，容易点错 */
        overlay.replaceChildren(h("h2", { text: (meta && meta.title) || "挑一个天赋" }), /* 遗落王城的祭坛也用这个 */ h("p", { text: "这一局里一直有效。" }),
          h("div", { class: "bless" }, opts.map((o) => h("button", { class: `bless-card ${KIND_CLASS[o.kind]}`, onclick: () => pickIt(o) },
            talIcon(o), h("span", { class: "bl-head" }, h("b", { text: o.name }), h("em", { text: kind(o) + (o.n ? ` · 已有 ${o.n}` : "") })),
            h("span", { class: "bl-desc", text: o.desc }), o.hint ? h("span", { class: "bl-hint" + (o.ready ? " ready" : ""), text: o.hint }) : null))));
        overlay.hidden = false; overlay.scrollTop = 0;
      },
      onGameOver: async ({ score, night, crystals, best, won }) => {
        const lines = [won ? `熬过了全部 ${night} 夜！${score} 分` : `撑到第 ${night} 夜，${score} 分，最高 ${best} 连击`, `获得 ${CURRENCY.icon} ${crystals} ${CURRENCY.name}`];
        if (api.user) {
          try {
            player = (await api.getPlayer()) || player || { crystals: 0, owned: ["lenie"] }; /* 重新读：打的时候可能在别处花过源晶、买过东西 */
            player = { ...player, crystals: (player.crystals || 0) + crystals, selected: state.selected, ...(won ? { cleared: true } : {}) };
            await api.savePlayer(player); loadPlayer();
            if (score > 0 && await api.submitScore(score, night)) lines.push("新纪录！已记入排行榜");
          } catch (e) { lines.push("存档失败：" + api.errText(e)); }
          grantXP(api, { chars: [c.id], mode: mode.id === "weiyuan" ? "boss" : "story", won: !!won, xp: mode.id === "weiyuan" ? undefined : 20 + 8 * (night || 0) + (won ? 40 : 0) }); /* 不死长夜：每撑一夜 +8，通关再 +40 */ /* 账号经验、角色熟练度 */
        } else lines.push("登录后源晶和成绩才会保存");
        show(won ? "长夜已尽" : "长夜吞没了你", lines, [
          h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; game.start(); } }, "再来一局"),
          h("button", { class: "btn", onclick: () => exit("modes") }, "换模式"),
          h("button", { class: "btn ghost", onclick: () => exit("intro") }, "退出")], talChips());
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
  const onKey = (e) => { if (keyAction(e.code) === "pause" && fs && fs._pause) { e.preventDefault(); fs._pause(); } };
  document.addEventListener("visibilitychange", onVis); addEventListener("keydown", onKey);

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
      h("li", {}, h("span", { class: "n", text: String(i + 1) }), avatar(api,s.uid,s.name), h("span", { class: "nm", text: s.name || "旅人" }),
        h("span", { class: "wv", text: s.wave ? `第 ${s.wave} 夜` : "" }), h("span", { class: "s", text: String(s.score) })))
      : [h("li", { text: "还没有人上榜" })]))).catch(() => ol.replaceChildren(h("li", { text: "排行榜读取失败" })));
    return ol;
  }

  /* 以前要先等读完存档（第一次连数据库，手机上要一两秒）才画页面，这段时间整页是空的。
     现在先画（钱包先显示「…」），存档读回来再重画一次 */
  wallet.replaceChildren(h("span", { class: "gem", text: CURRENCY.icon }), h("b", { text: api.user ? "…" : "—" }), h("span", { text: " " + CURRENCY.name }));
  draw();
  loadHeavy().then((k) => { K = k; }).catch(() => {});
  if (openRoster) pickChar();
  let seq = 0; /* 只认最后一次读的结果，旧的晚回来不要盖掉新的 */
  const reload = async () => { const n = ++seq; await loadPlayer(); if (n === seq && !fs && wrap.isConnected) draw(); };
  const off = api.onAuth(() => { reload(); });
  setCleanup(() => { off(); closeFs(); document.removeEventListener("visibilitychange", onVis); removeEventListener("keydown", onKey); });
}
