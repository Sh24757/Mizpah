import {avatar} from "./profile.js?v=1798869375";
import { keyAction } from "./keybinds.js?v=1798869375";
// 《不死长夜》页面：介绍 → 选模式 → 全屏战斗（可暂停、退出）
import { CHARACTERS, CURRENCY, DAWN } from "./characters.js?v=1798869375";
import { h, toast } from "./util.js?v=1798869375";
import { touchControls, schemeToggle } from "./controls.js?v=1798869375";
import { poolOf, allOf } from "./talents.js?v=1798869375";
import { grantXP, talRow, talIcon, KIND_CLASS } from "./progress.js?v=1798869375";
import { newRun, endRun, noteRun, payRun, peekRun, claimRuns, lootText } from "./run-gems.js?v=1798869375";
import { questWatch, questOver, questPause, questsReady, onQuests, doneText } from "./quests.js?v=1798869375";
import { skinToggle, speedToggle } from "./skins.js?v=1798869375";
import { openDawn } from "./dawn.js?v=1798869375";
import { pixelToggle, animToggle } from "./pixel.js?v=1798869375";
import { lungeToggle } from "./settings.js?v=1798869375";
import { sfxToggle } from "./sfx.js?v=1798869375";
import { music, musicToggle } from "./night-music.js?v=1798869375";
import { AID, aidShop, reviveBar, rankHint } from "./gem-aid.js?v=1798869375";
import { mapFor } from "./own-map.js?v=1798869375";
/* 打怪引擎 game.js 和选角色界面 charselect.js（连带竞技场的 fighter.js）很大，介绍页用不到：
   进页面先把介绍画出来，同时在后台下它们；点「开始」「角色」时一般已经下好了 */
let heavy = null;
const loadHeavy = () => (heavy ||= Promise.all([import("./game.js?v=1798869375"), import("./charselect.js?v=1798869375")])
  .then(([g, cs]) => ({ createGame: g.createGame, charButton: cs.charButton, openCharSelect: cs.openCharSelect }))
  .catch((e) => { heavy = null; throw e; }));

const MODES = [ /* 顺序：普通 → 困难 → 归弃 → 无尽（通关后开）→ 伪源 Boss（通关后开，可以反复挑战）。数值在 night.js 的 DIFF */
  { id: "normal", name: "普通", tag: "十夜 · 推荐", desc: "一夜 20 分钟，怪一只接一只慢慢出，不等你打完。全部出来以后，打光了自己去下一夜，也可以直接跳过。第 5 夜是长夜之影，第 10 夜是伪源。通关以后，天赋可以留着接着打。" },
  { id: "hard", name: "困难", tag: "源晶 ×3", desc: "怪出得更快，血更厚，下手更重，新怪来得更早，天赋和回血球给得少一些。每只怪掉的源晶是普通的三倍。" },
  { id: "abyss", name: "归弃", tag: "源晶 ×10", desc: "给高手打的。怪出得最快，血和伤害一夜比一夜狠，第 5 夜起是普通的五倍，天赋和回血球给得最少。每只怪掉的源晶是普通的十倍。" },
  { id: "endless", name: "无尽长夜", tag: "", need: "clear", desc: "没有第十夜的尽头，一夜比一夜难，看你能撑到第几夜。适合冲排行榜。" },
  { id: "boss", name: "Boss", tag: "挑战", need: "clear", desc: "看已经打过的 Boss，点进去直接挑战。以后会有更多 Boss。" }
];
const NEXT = { normal: ["hard", "endless"], hard: ["abyss", "endless"], abyss: ["endless"] }; /* 通关以后带着天赋接着打，能选哪几个 */
const modeOf = (id) => MODES.find((m) => m.id === id);
const dawnOf = (id) => DAWN.win[id] || 0; /* 打完整整十夜给几个曙光（无尽、单挑 Boss 没有） */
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

  const wallet = h("div", { class: "wallet" }), light = h("button", { class: "wallet dawn", title: `${DAWN.name}：怎么拿、有什么用`, onclick: () => openDawn(api, loadPlayer) });
  const purse = (gem, dawn) => { /* 钱包：源晶、曙光（点曙光看怎么拿、换成源晶） */
    wallet.replaceChildren(h("span", { class: "gem", text: CURRENCY.icon }), h("b", { text: gem }), h("span", { text: " " + CURRENCY.name }));
    light.replaceChildren(h("span", { class: "gem", text: DAWN.icon }), h("b", { text: dawn }), h("span", { text: " " + DAWN.name }), h("i", { text: "›" }));
  };
  const task = h("a", { class: "wallet quest", href: "#quest" }), paintTask = () => { const n = questsReady(); task.classList.toggle("on", n > 0); task.replaceChildren(n ? h("b", { text: `${n} 个任务能领` }) : "任务", h("i", { text: "›" })); }; /* 钱包旁边：任务 */
  paintTask(); const offTask = onQuests(paintTask);
  async function loadPlayer() {
    try { player = api.user ? await api.getPlayer() : null; } catch (_) { player = null; }
    if (player && player.selected) state.selected = player.selected;
    player ? purse(player.crystals, player.dawn || 0) : purse("—", "—");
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
          h("div", { class: "gi-wallet" }, wallet, light, api.user ? task : null, !api.user ? h("a", { href: "#login", class: "muted" }, "登录后源晶、曙光和成绩才会保存") : null))),
      h("section", { class: "gi-feats" },
        feat("一局一条命", "死了就从第一夜重来。开局可以花源晶买护盾或额外生命，倒下后最多复活两次。拿到的源晶不会丢，打到一半退出也照样存进账号。"),
        feat("一夜二十分钟", "怪按固定的节奏慢慢出，隔几分钟来一次怪潮，嫌慢可以开 ×2。全部出来以后能跳过，没打完的会追到下一夜，一开场就全部出来。"),
        feat("打怪攒天赋", "攒满一格当场三选一：法术、道具、职业招式、角色专属。连杀、精英、宝箱攒得更快，有些凑成一对还会合成。"),
        feat("会动的街区", "钟楼、古树、客栈、风车，每夜重新拼一条街。敲钟能震晕所有怪，石像会醒过来帮你打，火盆全点亮有奖。"),
        feat("看准再闪", "闪避是朝方向冲刺，空中也能冲一次：跳、二段跳、冲刺能连成三段。敌人冒“!”时闪开会触发完美闪避，能量 +30。"),
        feat("长夜之影 · 伪源", "第 5 夜是长夜之影：放弹、瞬移、召地刺。第 10 夜是伪源：有存在、无灵的假源，要砍断宴肉、拿分裂花才打得死。"),
        feat("熬到天亮", `打完整整十夜，天亮时能拿到${DAWN.name}：普通 ${dawnOf("normal")} 个，困难 ${dawnOf("hard")} 个，归弃 ${dawnOf("abyss")} 个。${CURRENCY.name}买不到它，有些角色和皮肤只收它。`)),
      h("section", { class: "card gi-keys" },
        h("h3", { text: "操作" }),
        h("div", { class: "keys" },
          h("div", {}, h("kbd", {}, "A"), h("kbd", {}, "D"), " 移动　", h("kbd", {}, "W"), " 跳（可二段跳）　", h("kbd", {}, "S"), " 从平台跳下"),
          h("div", {}, h("kbd", {}, "J"), " 攻击（连按出连招，按住是重击）　", h("kbd", {}, "I"), " 冲刺闪避（空中也行）　", h("kbd", {}, "U"), ` 大招·${c.skill.name}`),
          h("div", { class: "muted", text: `现在出战：${c.name}（${c.title}）。每个角色的连招、重击、被动都不一样，点「角色」看详细介绍。` }),
          h("div", {}, h("kbd", {}, "F"), " 怪出得快一倍　", h("kbd", {}, "G"), " 跳过这一夜（怪全部出来以后）　", h("kbd", {}, "1"), h("kbd", {}, "2"), h("kbd", {}, "3"), " 挑天赋　", h("kbd", {}, "Esc"), " / ", h("kbd", {}, "P"), " 暂停"),
          touch() ? schemeToggle() : null,
          h("div", { class: "muted", text: "手机：左边摇杆——左右移动，往上推跳（推两次二段跳），往下拉从平台跳下；右边 攻 / 闪 / 大招，按住「攻」是重击。闪避朝摇杆方向冲刺，空中也能冲一次。上方 ❚❚ 暂停，右上角是加速和跳过。" }),
          h("div", { class: "muted", text: "近战角色点攻击会自己转向最近的敌人冲过去。不喜欢就在暂停菜单或设置里关掉「自动索敌突进」。" }))));
  }
  const feat = (t, d) => h("div", { class: "feat" }, h("b", { text: t }), h("span", { text: d }));

  // ---------- 中层：选模式 ----------
  function modes() {
    const c = char();
    const charRow = h("div", { style: "margin-bottom:14px" }, K.charButton("出战角色", c, async (nc) => {
        state.selected = nc.id; try { localStorage.setItem("msj_char", nc.id); } catch (_) {}
        if (player) { player = { ...player, selected: nc.id }; try { player = await api.editPlayer(() => ({ selected: nc.id })); } catch (_) {} } /* 只改这一格，别把在选角色 / 皮肤界面刚买的东西盖掉 */
        draw();
      }, { owned: ownedList(), title: "选择出战角色", blocked: storyBlocked, note: STORY_NOTE, onBought: loadPlayer }));
    const talBtn = isAdmin() ? h("button", { class: "btn small", style: "margin:-6px 0 14px", onclick: () => pickTalents(c) }, `站长 · 开局带天赋（${adminTal(c).length} 个）›`) : "";
    const curReg = (() => { try { return localStorage.getItem("msj_admin_region") || "old"; } catch (_) { return "old"; } })();
    const mapSeg = isAdmin() ? h("div", { style: "margin:0 0 14px" }, h("div", { class: "muted", style: "font-size:12px;margin-bottom:4px", text: "站长 · 选地图（玩家只有「原来的街区」）" }, h("a", { class: "linkish", style: "margin-left:10px", href: "#mymap" }, "自己摆地图 ›")),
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
          h("span", { class: "mode-top" }, h("b", { text: (locked ? "🔒 " : "") + m.name }), tag ? h("span", { class: "badge", text: tag }) : null,
            dawnOf(m.id) ? h("span", { class: "badge dawn", text: `打完十夜 ${DAWN.icon}${dawnOf(m.id)}` }) : null),
          h("span", { class: "muted", text: locked ? "先通关一次（打赢第 10 夜的伪源）才能玩。" : m.desc }));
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
      if (player) { player = { ...player, selected: nc.id }; try { player = await api.editPlayer(() => ({ selected: nc.id })); } catch (_) {} } /* 只改这一格，别把在选角色 / 皮肤界面刚买的东西盖掉 */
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
    /* 加速、跳过：按下就算（一只手还按着摇杆的时候，手机不会给第二根手指发 click） */
    const tapBtn = (fn, ...kids) => h("button", { class: "nb", type: "button", tabindex: "-1", onpointerdown: (e) => { e.preventDefault(); fn(); }, onclick: (e) => { if (!e.detail) fn(); } }, ...kids);
    const key = (k) => (touch() ? null : h("kbd", {}, k));
    const fastBtn = tapBtn(() => game && game.fast(), "加速 ×2", key("F")), skipBtn = tapBtn(() => game && game.skip(), "跳过", key("G"));
    const nightBtns = h("div", { class: "night-btns", hidden: true }, fastBtn, skipBtn);
    fs = h("div", { class: "fs-game night-fs" + (touch() ? " touch" : "") }, canvas, pauseBtn, nightBtns, pad, overlay);
    document.body.append(fs); document.body.classList.add("no-scroll"); hold();

    let live = false, keep = false, now = mode.id, paid = { night: 0, kills: 0 }, runId = null; /* live 正在打；keep 通关了，天赋还能带着接着打；now 现在的难度；paid 这一局已经算过经验的夜数、怪数；runId 这一局的编号（run-gems.js） */
    const show = (title, lines, buttons, more, mid) => {
      overlay.replaceChildren(h("h2", { text: title }), ...lines.map((t) => h("p", { text: t })), ...(mid ? [mid] : []), h("div", { class: "ov-btns" }, buttons), ...(more ? [more] : []));
      overlay.hidden = false; overlay.scrollTop = 0;
    };
    /* 这一局拿到的天赋：暂停时一条一条写说明，打完了只列名字 */
    const owned = () => (game && game.picks ? game.picks() : []), talN = () => owned().reduce((a, t) => a + t.n, 0);
    const talList = () => { const L = owned(); return L.length ? h("div", { class: "tal-mine" }, h("h3", { text: `这一局的天赋（${talN()}）` }), h("div", { class: "tal-rows" }, L.map((t) => talRow(t, { note: t.n > 1 ? "×" + t.n : "", desc: t.desc })))) : null; };
    const talChips = () => { const L = owned(); return L.length ? h("div", { class: "tal-chips" }, L.map((t) => h("span", { class: KIND_CLASS[t.kind] }, talIcon(t), t.name + (t.n > 1 ? "×" + t.n : "")))) : null; };
    const stats = (list) => h("div", { class: "run-stats" }, list.map(([v, t, cls]) => h("div", { class: cls || "" }, h("b", { text: String(v) }), h("span", { text: t }))));
    /* 打到一半走人，这一局拿到的源晶也存进账号。打的时候每 3 秒在本机记一笔，网页突然没了下次进来也能补上。打完十夜给的曙光一起记 */
    const note = () => { if (live && game) noteRun(api, runId, game.total(), game.dawn(), game.tally()); };
    /* 任务刚做完：在屏幕中间说一声（正在说别的就等一会儿） */
    let watch = null; const tells = [];
    const look = () => { if (!live || !game || !watch) return; for (const t of watch(peekRun(api, runId))) tells.push(["任务做完了", `${t.big ? t.name : t.t}。打完或者退出来就能领`]); if (tells.length && game.tell(...tells[0])) tells.shift(); };
    const beat = setInterval(() => (canvas.isConnected ? (note(), look()) : clearInterval(beat)), 3000);
    function cash() { /* 人先走，存好了说一声。没有要存的什么都不做，多调几次也不会多发 */
      note(); endRun(runId);
      payRun(api, runId).then(({ owe, light: got, player: now, was }) => { const did = now && was ? doneText(was, now) : ""; if (owe || got || did) { toast([owe || got ? `${lootText(owe, got)}已经存进账号` : "", did].filter(Boolean).join("\n"), did ? 4200 : 2600); loadPlayer(); } })
        .catch((e) => toast(`没存上：${api.errText(e)}。拿到的先记在这台设备上，下次打开网站自动补`, 5000));
    }
    let shopping = false; /* 正在开打前的商店里：上一局晚到的结算别盖上来（网慢的时候） */
    const begin = () => { shopping = false; runId = newRun(); overlay.hidden = true; live = true; keep = false; now = mode.id; paid = { night: 0, kills: 0 }; watch = questWatch(); watch(null); tells.length = 0; game.setPaused(false); game.start(); music.start(() => (game ? game.mood() : null)); };
    let reviveHold = null; /* 倒下后正在问要不要复活：暂停 / 返回不能把死人局接着打 */
    const prep = () => { /* 开打前：可选花源晶买护盾 / 额外生命 */
      reviveHold = null; hooks.startShield = false; hooks.extraLife = false; shopping = true; music.warm(); /* 看商店的工夫先把乐器算好 */
      const shop = aidShop({ api, kind: "night", rankNote: rankHint("night", mode.id === "endless") });
      const startBtn = h("button", { class: "btn solid", onclick: async () => {
        startBtn.disabled = true;
        const r = await shop.charge();
        if (!r.ok) { startBtn.disabled = false; return; }
        hooks.startShield = !!r.pick.shield; hooks.extraLife = !!r.pick.life;
        begin();
      } }, "开打");
      show(mode.name, [mode.desc, ...(dawnOf(mode.id) ? [`打完整整十夜，拿 ${DAWN.icon} ${dawnOf(mode.id)} 个${DAWN.name}。`] : []), ...(api.user ? [] : [`你还没登录：这一局的源晶${dawnOf(mode.id) ? "、" + DAWN.name : ""}和成绩不会保存。登录后才能买源晶援助。`])], [
        startBtn,
        h("button", { class: "btn ghost", onclick: () => exit("modes") }, "返回")], null, shop.el);
    };
    const exit = (to) => { closeFs(); go(to); };
    /* 重新开始、换模式、退出：正在打，或者通关了天赋还没用掉，先警告，点了「确定」才走 */
    function leave(word, act, back) {
      if (!live && !keep) return act();
      const I = game && game.info(), at = performance.now(), n = talN(), run = !keep && I && I.night, gem = !keep && game ? game.gems() : 0, bank = gem > 0 && !!api.user; /* bank：源晶能存进账号 */
      const list = [run ? [`第 ${I.night} 夜`, `一共打倒 ${I.kills} 只`] : null, n || keep ? [n, "个天赋"] : null, gem > 0 ? [`${CURRENCY.icon} ${gem}`, bank ? CURRENCY.name + "，存进账号" : CURRENCY.name, bank ? "kept" : ""] : null].filter(Boolean), end = list.length ? "：" : "。";
      show(`${word}，进度就会消失`, [keep ? (api.user ? "通关拿到的东西已经存好了，但是这些天赋会没有。" : "你还没登录，这一局的源晶和天赋都留不下来。")
        : bank ? "打到现在的进度找不回来，源晶会存进你的账号。" : api.user ? "这一局打到现在的，全都找不回来" + end : "你还没登录，这一局打到现在的都留不下来" + end], [
        h("button", { class: "btn solid", onclick: back }, keep ? "返回" : "算了，接着打"),
        h("button", { class: "btn bad", onclick: () => { if (performance.now() - at > 400) act(); } }, `确定${word}`)], null, /* 刚弹出来的 0.4 秒不认：手快连点两下不会直接没了 */
        list.length ? stats(list) : null);
      overlay.classList.add("warn");
    }
    const unwarn = () => overlay.classList.remove("warn");
    const resume = () => { unwarn(); if (reviveHold) { reviveHold(); return; } overlay.hidden = true; game && game.setPaused(false); };
    const bye = (back) => [
      h("button", { class: "btn", onclick: () => leave("重新开始", () => { cash(); unwarn(); prep(); }, back) }, live ? "重新开始" : "再来一局"),
      h("button", { class: "btn", onclick: () => leave("换模式", () => exit("modes"), back) }, "换模式"),
      h("button", { class: "btn ghost", onclick: () => leave("退出", () => exit("intro"), back) }, "退出")];
    /* 暂停菜单下面：今天的任务打到哪了、这一局的天赋 */
    const pauseMore = () => { note(); const L = [game.tally() && api.user ? questPause(peekRun(api, runId)) : null, talList()].filter(Boolean); return L.length ? h("div", { class: "ov-more" }, L) : null; };
    function pause() {
      if (!game || overlay.hidden === false) return;
      game.setPaused(true);
      const I = game.info();
      show("暂停", [`${(I && I.name) || mode.name} · ${c.name}`], [
        schemeToggle(swapPad),
        sfxToggle(h), musicToggle(h),
        skinToggle(h, () => c),
        c.style !== "ranged" && !c.tide ? lungeToggle() : null, /* 近战才有 */
        isAdmin() ? speedToggle(h, () => gameSpeed, (k) => { gameSpeed = k; game && game.setSpeed && game.setSpeed(k); }) : null,
        h("button", { class: "btn solid", onclick: resume }, "继续"), ...bye(resume)], pauseMore(),
        I && I.night ? stats([[`第 ${I.night} 夜`, `还剩 ${I.left}`], [`${I.dead}/${I.total}`, "打倒的怪"], [`${CURRENCY.icon} ${I.gems}`, "这一局的" + CURRENCY.name], [`${I.pts}/${I.need}`, "下一个天赋"]]) : null);
    }
    fs._pause = pause; fs._note = note; fs._cash = cash;
    fs._live = () => live || keep;
    /* 手机返回键、浏览器后退：正在打就先弹警告（返回 true = 留下来），没在打就回到选模式 */
    fs._back = () => {
      if (!live && !keep) return false;
      if (overlay.classList.contains("warn") || (overlay.hidden === false && overlay._pick)) { if (overlay._pick) toast("先挑一个天赋"); return true; } /* 已经在警告、正在挑天赋 */
      if (live) { game.setPaused(true); leave("退出", () => exit("modes"), resume); } else leave("退出", () => exit("modes"), overlay._again);
      return true;
    };

    const hooks = {
      region: (() => { try { return isAdmin() ? new URLSearchParams(location.search).get("region") || localStorage.getItem("msj_admin_region") || "old" : "old"; } catch (_) { return "old"; } })(), /* 玩家只有原来的街区（左右有边界、清完怪过夜）；别的地图只有站长能在选模式页选，或者网址加 ?region=city / crypt / castle */
      extraBless: poolOf(c.id, isAdmin() ? { [c.id]: { lv: 10 } } : player && player.mastery, c.name), /* 天赋：熟练度解锁了的职业、角色天赋，和通用的一起随机出；站长全都有 */
      talents: isAdmin() ? adminTal(c) : undefined, /* 站长开局直接带的天赋 */
      mode: mode.id, mapFor, /* 站长摆的地图：轮到哪一夜就用哪张 */
      bottomSpace: touch() ? 170 : 0,
      startShield: false, extraLife: false,
      onNight: ({ on, fast, skip, boss }) => { /* 右上角两个按钮：什么时候出来、亮不亮 */
        nightBtns.hidden = !on; fastBtn.classList.toggle("on", !!fast); skipBtn.classList.toggle("ready", !!skip); skipBtn.hidden = !!boss; /* 首领夜不能跳过 */
      },
      onChoice: (opts, pick, meta) => {
        const at = performance.now(), mid = !!(meta && meta.mid), wait = mid ? 600 : 350, kind = (o) => (o.kind === "角色" ? `${o.tag}自己的 · ${o.sub}` : `${o.kind} · ${o.kind === "职业" ? o.tag : o.sub}`);
        const pickIt = (o) => { if (performance.now() - at < wait || !overlay._pick) return; overlay._pick = null; overlay.hidden = true; pick(o.id); }; /* 刚弹出来的一小会儿不认：打怪时连点着攻击键，容易点错 */
        overlay.replaceChildren(h("h2", { text: (meta && meta.title) || "挑一个天赋" }), /* 遗落王城的祭坛也用这个 */ h("p", { text: mid ? "这一局里一直有效。挑完有一秒多打不到你。" : "这一局里一直有效。" }),
          h("div", { class: "bless" + (mid ? " mid" : "") }, opts.map((o, i) => h("button", { class: `bless-card ${KIND_CLASS[o.kind]}`, onclick: () => pickIt(o) },
            talIcon(o), h("span", { class: "bl-head" }, h("b", { text: o.name }), h("em", { text: kind(o) + (o.n ? ` · 已有 ${o.n}` : "") }), touch() ? null : h("kbd", { class: "bl-key", text: String(i + 1) })),
            h("span", { class: "bl-desc", text: o.desc }), o.hint ? h("span", { class: "bl-hint" + (o.ready ? " ready" : ""), text: o.hint }) : null))));
        overlay._pick = (i) => { if (opts[i]) pickIt(opts[i]); };
        overlay.hidden = false; overlay.scrollTop = 0;
      },
      onWin: () => note(),
      onOfferRevive: ({ left, endless, revive, giveUp }) => {
        game.setPaused(true);
        const price = AID.night.revive[AID.night.maxRevive - left] || AID.night.revive[AID.night.revive.length - 1];
        const paint = () => {
          const bar = reviveBar({
            api, price, leftN: left, seconds: 8, rankNote: rankHint("night", endless || mode.id === "endless"),
            onRevive: () => { reviveHold = null; if (revive()) { overlay.hidden = true; game.setPaused(false); loadPlayer(); } else giveUp(); },
            onGiveUp: () => { reviveHold = null; bar._stop && bar._stop(); giveUp(); }
          });
          overlay.replaceChildren(h("h2", { text: "你倒下了" }), h("p", { text: "花源晶可以站起来接着打。复活后有两秒无敌，身边的怪会被震开。" }), bar);
          overlay.hidden = false; overlay.scrollTop = 0;
        };
        reviveHold = paint; paint();
      },
      onGameOver: async ({ score, night, crystals, total, dawn = 0, dawnAll = 0, best, won, big, kills = 0, streak = 0, mode: at, paidHelp = false }) => {
        const id = runId; noteRun(api, id, total, dawnAll, game && game.tally()); live = false; let quests = null; keep = !!(won && big); reviveHold = null; if (at) now = at;
        const helped = paidHelp || (game && game.paidHelp && game.paidHelp());
        const lines = [won ? `熬过了全部 ${night} 夜！${score} 分` : `撑到第 ${night} 夜，${score} 分` + (big ? "" : `，最高 ${best} 连击`), ...(big ? [`打倒 ${kills} 只，最高 ${best} 连击、${streak} 连杀`] : []), `获得 ${lootText(crystals, dawn)}`];
        if (helped) lines.push("这一局用过源晶援助或复活，成绩不计入排行榜。");
        if (api.user) {
          let stored = false;
          try {
            const got = await payRun(api, id, { selected: state.selected, ...(won ? { cleared: true } : {}) }); player = got.player; stored = true; loadPlayer(); quests = questOver(api, got.was, loadPlayer);
            if (!helped && score > 0 && await api.submitScore(score, night)) lines.push("新纪录！已记入排行榜");
          } catch (e) { lines.push(stored ? "成绩没传上去：" + api.errText(e) : `存档失败：${api.errText(e)}。拿到的先记在这台设备上，下次打开网站自动补`); }
          const done = won ? night : night - 1; /* 老街区一夜要打十来分钟：熬过一夜 +25，打倒一只 +0.06，通关再 +100；带着天赋继续的，前面算过的不再算。站长的其他地图照旧：每夜 +8，通关 +40 */
          const xp = big ? Math.round(20 + 25 * Math.max(0, done - paid.night) + 0.06 * Math.max(0, kills - paid.kills) + (won ? 100 : 0)) : 20 + 8 * (night || 0) + (won ? 40 : 0);
          paid = { night: done, kills };
          grantXP(api, { chars: [c.id], mode: mode.id === "weiyuan" ? "boss" : "story", won: !!won, xp: mode.id === "weiyuan" ? undefined : xp }); /* 账号经验、角色熟练度 */
        } else lines.push(`登录后源晶${dawn ? "、" + DAWN.name : ""}和成绩才会保存`);
        if (!game || runId !== id || shopping) return; /* 存档的时候已经退出去了，或者又开了一局 */
        const over = overlay._again = () => { unwarn(); show(won ? "长夜已尽" : "长夜吞没了你", lines, bye(over), talChips(), quests || keep ? h("div", { class: "ov-mid" }, quests, keep ? goOnBox() : null) : null); };
        over();
      }
    };
    game = K.createGame(canvas, c, hooks);
    /* 通关以后：留着天赋接着打 */
    function goOnBox() {
      const on = (id) => () => { if (!game.goOn(id)) return; keep = false; live = true; now = id; overlay.hidden = true; };
      return h("div", { class: "go-on" }, h("b", { text: `留着现在的 ${talN()} 个天赋，接着打` }), h("span", { class: "muted", text: "血会回满，夜数接着数，" + ((NEXT[now] || []).includes("abyss") ? "归弃的怪直接是普通的五倍，无尽从现在的强度往上涨。" : "怪从现在的强度往上涨。") }),
        h("div", { class: "ov-btns" }, (NEXT[now] || []).map((id, i) => h("button", { class: "btn" + (i ? "" : " solid"), onclick: on(id) }, id === "endless" ? "无尽 · 一直打下去" : `${modeOf(id).name} · 再打十夜 · ${modeOf(id).tag} · ${DAWN.icon}${dawnOf(id)}`))));
    }
    requestAnimationFrame(() => prep());
  }
  function closeFs() {
    if (fs && fs._cash) fs._cash(); /* 不管从哪条路出去，没存的源晶都先存 */
    music.stop(); game && game.destroy(); game = null;
    if (fs) { fs.remove(); fs = null; free(); }
    document.body.classList.remove("no-scroll");
  }
  /* 全屏战斗的时候多压一条历史：手机返回键、浏览器后退先到这里（弹警告或者回到选模式），不会直接离开页面 */
  let held = false, skipPop = 0;
  const hold = () => { if (!held) { held = true; history.pushState({ fs: 1 }, "", location.href); } };
  const free = () => { if (held) { held = false; if (location.hash === heldAt) { skipPop++; history.back(); } } };
  const onPop = () => {
    if (skipPop) { skipPop--; return; }
    if (!held || !fs) return;
    held = false; if (fs._back && fs._back()) hold(); else { closeFs(); go("modes"); }
  };
  const heldAt = location.hash;
  const onLeave = (e) => { if (fs && fs._live && fs._live()) { fs._note(); e.preventDefault(); e.returnValue = ""; } }; /* 关掉、刷新网页：浏览器自己会问一句 */
  // 切到别的应用 / 按 Esc、P 时自动暂停
  const onVis = () => { if (document.hidden && fs && fs._pause) { fs._note(); fs._pause(); } };
  const onKey = (e) => {
    if (!fs) return; const o = fs.querySelector(".overlay"), i = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
    if (i >= 0 && o && !o.hidden && o._pick) { e.preventDefault(); o._pick(i); return; } /* 1、2、3：挑天赋 */
    if (keyAction(e.code) === "pause" && fs._pause) { e.preventDefault(); fs._pause(); }
  };
  document.addEventListener("visibilitychange", onVis); addEventListener("keydown", onKey); addEventListener("popstate", onPop); addEventListener("beforeunload", onLeave);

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
  { const t = api.user ? "…" : "—"; purse(t, t); }
  draw();
  loadHeavy().then((k) => { K = k; }).catch(() => {});
  if (openRoster) pickChar();
  let seq = 0; /* 只认最后一次读的结果，旧的晚回来不要盖掉新的 */
  const reload = async () => { const n = ++seq; await claimRuns(api); await loadPlayer(); if (n === seq && !fs && wrap.isConnected) draw(); };
  const off = api.onAuth(() => { reload(); });
  setCleanup(() => { off(); offTask(); closeFs(); document.removeEventListener("visibilitychange", onVis); removeEventListener("keydown", onKey); removeEventListener("popstate", onPop); removeEventListener("beforeunload", onLeave); });
}
