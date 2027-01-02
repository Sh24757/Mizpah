import { matchTune, lockMatch, unlockMatch } from "./tune.js?v=1798857727";
import {avatar} from "./profile.js?v=1798857727";
import { keyAction } from "./keybinds.js?v=1798857727";
// 竞技场页面：训练场 / 人机对战 / 好友对战
import { createArena } from "./arena.js?v=1798857727";
import { BOT_LEVELS } from "./fighter.js?v=1798857727";
import { CHARACTERS, CURRENCY } from "./characters.js?v=1798857727";
import { h, toast } from "./util.js?v=1798857727";
import { grantXP } from "./progress.js?v=1798857727"; /* 账号等级、角色熟练度 */
import { touchControls, brawlControls, schemeToggle, startPadEdit } from "./controls.js?v=1798857727";
import { skinToggle, speedToggle, heroOwned, heroOwnedIn, noteHeroes } from "./skins.js?v=1798857727";
import { pixelToggle, animToggle } from "./pixel.js?v=1798857727";
import { lungeToggle } from "./settings.js?v=1798857727";
import { sfxToggle } from "./sfx.js?v=1798857727";
import { charButton } from "./charselect.js?v=1798857727";
import { SPELLS, spellById, getSpell, setSpell, randomSpell } from "./spells.js?v=1798857727";

const touch = () => "ontouchstart" in window || navigator.maxTouchPoints > 0;

/* 换页按钮：要去的网址跟现在一样时，浏览器不会触发换页，这里手动再触发一次（以前「再匹配一次」点了没反应） */
function goBtn(href, label, solid) {
  return h("button", { class: "btn" + (solid ? " solid" : ""), onclick: () => { if (location.hash === href) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = href; } }, label);
}
function controls(getArena, opts) { return touchControls((a, d) => getArena() && getArena().press(a, d), opts); }
import { recordMatch, listRecords, replayIds, getReplay } from "./records.js?v=1798857727"; /* 战绩、回放 */
import { portrait } from "./charselect.js?v=1798857727";
import { fmtTime } from "./util.js?v=1798857727";
const keysHelp = () => h("div", { class: "keys card" },
  h("div", {}, h("kbd", {}, "A"), h("kbd", {}, "D"), " 移动　", h("kbd", {}, "W"), " 跳　", h("kbd", {}, "S"), " 下平台　", h("kbd", {}, "J"), " 攻击（按住重击）　", h("kbd", {}, "I"), " 闪避　", h("kbd", {}, "U"), " 大招　", h("kbd", {}, "O"), " 六生相"),
  h("div", { class: "muted", text: "O 是六生相（召唤师技能）。对手出招的瞬间闪避会触发完美闪避。两种人机对决、匹配都可以选单人或三人组（一决死战 / 三局两胜）。" }));

// 选角色：按钮显示当前角色，点了跳进选择角色界面
const charSeg = (label, cur, onPick) => charButton(label, CHARACTERS.find((c) => c.id === cur) || CHARACTERS[0], onPick);
/* 我自己用的角色：没解锁的英雄要先买（选角色界面里点解锁）；电脑、陪练用 charSeg，随便选 */
const mySeg = (label, cur, onPick) => charButton(label, CHARACTERS.find((c) => c.id === cur) || CHARACTERS[0], onPick, { owned: "mine" });
const ownOr = (id) => { const c = CHARACTERS.find((x) => x.id === id) || CHARACTERS[0]; return heroOwned(c) ? c : CHARACTERS[0]; };
const fixTeam = (t) => { for (const x of t) if (!heroOwned(CHARACTERS.find((c) => c.id === x.id))) x.id = CHARACTERS[0].id; return t; };
// 六生相：选一个带进场（存在这台设备上）。compact = 全屏顶栏里用，不显示说明
const spellPick = (onPick, compact) => {
  const box = h("div", { class: "spell-pick" });
  const draw = () => {
    const cur = getSpell(), S = spellById(cur);
    const seg = h("div", { class: "seg" }, SPELLS.map((x) => h("button", { class: x.id === cur ? "on" : "", title: x.name, onclick: () => { if (x.id === getSpell()) return; setSpell(x.id); draw(); onPick && onPick(x.id); } }, x.ch)));
    if (compact) box.replaceChildren(seg);
    else box.replaceChildren(h("span", { class: "muted", text: "六生相" }), seg, h("p", { class: "muted spell-desc", text: `${S.name}（冷却 ${S.cd} 秒）：${S.desc}` }));
  };
  draw(); return box;
};
// 一个位置的六生相（三人组里每个角色各带一个）：只显示一排单字
const slotSpell = (cur, onPick) => h("div", { class: "seg slot-spell" }, SPELLS.map((x) => h("button", { class: x.id === cur ? "on" : "", title: x.name, onclick: () => onPick(x.id) }, x.ch)));
const loadTeam = (first) => { try { const t = JSON.parse(localStorage.getItem("msj_team") || "null"); if (Array.isArray(t) && t.length === 3) return t; } catch (_) {} return [{ id: first, spell: getSpell() }, { id: "weijie", spell: "xi" }, { id: "selians", spell: "jing" }]; };
const saveTeam = (t) => { try { localStorage.setItem("msj_team", JSON.stringify(t)); } catch (_) {} };
let arenaApi = null;
/* 记住我的角色：本机 + 账号存档（以前只存本机，登录的人下次进来会被账号里旧的角色盖回去） */
const saveMyChar = (id) => {
  try { localStorage.setItem("msj_char", id); } catch (_) {}
  const api = arenaApi; if (api && api.user) api.editPlayer((p) => (p.selected === id ? null : { selected: id })).catch(() => {});
};
/* 站长：三人组人机的电脑阵容（存在这台设备上） */
const loadBotTeam = () => { try { const t = JSON.parse(localStorage.getItem("msj_botteam") || "null"); if (Array.isArray(t) && t.length === 3 && t.every((x) => x && CHARACTERS.some((c) => c.id === x.id))) return t; } catch (_) {} return [{ id: "selians", spell: "jing" }, { id: "ximeng", spell: "xi" }, { id: "lenie", spell: "ai" }]; };
const saveBotTeam = (t) => { try { localStorage.setItem("msj_botteam", JSON.stringify(t)); } catch (_) {} };
/* 忍斗 2 对 2：人机队友和第二个对手用谁（存在这台设备上；第一个对手就是单人模式里的“电脑”） */
const loadDuo = () => { try { const d = JSON.parse(localStorage.getItem("msj_duo") || "null"); if (d && CHARACTERS.some((c) => c.id === d.ally) && CHARACTERS.some((c) => c.id === d.opp2)) return d; } catch (_) {} return { ally: "selians", opp2: "ximeng" }; };
const saveDuo = (d) => { try { localStorage.setItem("msj_duo", JSON.stringify(d)); } catch (_) {} };

async function myChar(api) {
  let id = (() => { try { return localStorage.getItem("msj_char") || "lenie"; } catch (_) { return "lenie"; } })();
  let p = null;
  try { p = api.user ? await Promise.race([api.getPlayer(), new Promise((r) => setTimeout(() => r(null), 2500))]) : null; if (p && p.selected) id = p.selected; } catch (_) {} /* 存档 2.5 秒读不到就先用本机的，别让页面卡住 */
  if (p) noteHeroes(p.owned);
  const c = CHARACTERS.find((x) => x.id === id) || CHARACTERS[0];
  if (api.user && !p) return c; /* 存档没读到：先照用，开打前再查 */
  return heroOwnedIn(p, c, !!(api.user && api.user.isAdmin)) ? c : CHARACTERS[0]; /* 没解锁的英雄（游客、还没买的）：换回乐尼 */
}

export async function viewArena({ api, $view, setCleanup }, sub) {
  arenaApi = api;
  const [mode, arg] = (sub || "").split("-");
  let arena = null, conn = null;
  let fs = null, bye = null; /* bye：长夜乱斗离开时要收的东西 */
  const onPageHide = () => { try { conn && conn.close(); } catch (_) {} }; /* 关页面 / 切走：马上告诉对面我走了，不用等服务器发现断线 */
  addEventListener("pagehide", onPageHide);
  setCleanup(() => { removeEventListener("pagehide", onPageHide); arena && arena.destroy(); conn && conn.close(); bye && bye(); if (fs) { fs.remove(); document.body.classList.remove("no-scroll"); } });
  const head = (title, desc) => [h("a", { class: "back", href: "#arena" }, "← 竞技场"),
    h("div", { class: "page-head" }, h("h2", { text: title }), desc ? h("span", { class: "muted", text: desc }) : null)];
  const myName = (api.user && api.user.name) || "旅人";

  // ---------- 选模式：大卡片带图，2D、2.5D 各合成一个入口，点进去选角色、再选训练场或人机 ----------
  const ICO = {
    d2: '<svg viewBox="0 0 64 64"><rect x="4" y="50" width="56" height="4" rx="2" fill="currentColor" opacity=".5"/><circle cx="18" cy="22" r="5" fill="currentColor"/><path d="M18 28v14M18 42l-5 8M18 42l5 8M18 32l9-6" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M27 26l12-12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="22" r="5" fill="currentColor" opacity=".7"/><path d="M46 28v14M46 42l-5 8M46 42l5 8M46 32l-8 4" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".7"/></svg>',
    d25: '<svg viewBox="0 0 64 64"><path d="M4 54 20 30h24l16 24z" fill="none" stroke="currentColor" stroke-width="2.5" opacity=".6"/><path d="M12 42h40M8 48h48M26 30l-8 24M38 30l8 24" stroke="currentColor" stroke-width="1.5" opacity=".4"/><circle cx="24" cy="24" r="4" fill="currentColor"/><path d="M24 29v10M24 39l-4 6M24 39l4 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="42" cy="32" r="3.5" fill="currentColor" opacity=".7"/><path d="M42 36v9M42 45l-3 5M42 45l3 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".7"/></svg>',
    pvp: '<svg viewBox="0 0 64 64"><circle cx="20" cy="22" r="8" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="44" cy="22" r="8" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M6 52c1-10 7-15 14-15s13 5 14 15M30 52c1-10 7-15 14-15s13 5 14 15" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M28 10l8 0M32 6v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    rec: '<svg viewBox="0 0 64 64"><rect x="12" y="8" width="40" height="48" rx="5" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M20 20h24M20 30h24M20 40h14" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M40 42l8 5-8 5z" fill="currentColor"/></svg>',
    brawl: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 5"/><circle cx="32" cy="32" r="5" fill="currentColor"/><circle cx="16" cy="22" r="3.5" fill="currentColor" opacity=".7"/><circle cx="46" cy="18" r="3.5" fill="currentColor" opacity=".7"/><circle cx="44" cy="46" r="3.5" fill="currentColor" opacity=".7"/><circle cx="18" cy="44" r="3.5" fill="currentColor" opacity=".7"/></svg>',
    moba: '<svg viewBox="0 0 64 64"><path d="M20 58V26h24v32z" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M14 26 32 8l18 18z" fill="currentColor" opacity=".8"/><path d="M28 58V44h8v14" stroke="currentColor" stroke-width="3" fill="none"/><path d="M6 58h52" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="35" r="4" fill="currentColor"/></svg>',
    train: '<svg viewBox="0 0 64 64"><rect x="28" y="10" width="8" height="40" rx="3" fill="currentColor" opacity=".8"/><path d="M18 24h28" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="10" r="6" fill="currentColor"/><path d="M20 56h24" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
    match: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M32 14v6M32 44v6M14 32h6M44 32h6" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="32" r="5" fill="currentColor"/></svg>',
    bot: '<svg viewBox="0 0 64 64"><rect x="14" y="18" width="36" height="28" rx="8" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="26" cy="32" r="4" fill="currentColor"/><circle cx="38" cy="32" r="4" fill="currentColor"/><path d="M32 10v8M24 52h16" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>'
  };
  const icoEl = (k) => { const s = h("span", { class: "am-ico" }); s.innerHTML = ICO[k]; return s; };
  const mcard = (href, k, t, d) => h("a", { class: "am-card", href }, icoEl(k), h("span", { class: "am-main" }, h("b", { text: t }), h("span", { class: "muted", text: d })), h("i", { text: "›" }));
  const charBox = () => { const box = h("div", { class: "card", style: "margin-bottom:14px" });
    const draw = (id) => box.replaceChildren(mySeg("我的角色", id, (c) => { saveMyChar(c.id); draw(c.id); }),
      h("p", { class: "muted", style: "margin:8px 0 0;font-size:13px", text: (CHARACTERS.find((c) => c.id === id) || CHARACTERS[0]).styleDesc || "" }),
      h("div", { style: "margin-top:12px" }, spellPick()));
    draw((() => { try { return localStorage.getItem("msj_char") || "lenie"; } catch (_) { return "lenie"; } })()); /* 先用本机存的角色马上画出来，不等存档 */
    myChar(api).then((c) => draw(c.id)).catch(() => {}); return box; };
  if (!mode) {
    $view.append(
      h("div", { class: "page-head" }, h("h2", { text: "竞技场" })),
      h("div", { class: "am-list" },
        mcard("#arena-2d", "d2", "2D 对战", "横版：能跳、能二段跳、下砸。里面有训练场和人机对决。"),
        mcard("#arena-25d", "d25", "2.5D 对战（忍斗）", "平面走位：没有跳跃，上下是往里往外走，前后对不齐就打不到。里面有训练场和人机对决。"),
        mcard("#arena-pvp", "pvp", "好友对战", "开一个房间把房间号发给朋友，或者输入朋友的房间号加入。2D、2.5D 都可以。"),
        mcard("#arena-records", "rec", "战绩", "最近 10 场，可以看回放。"),
        api.user && api.user.isAdmin && mcard("#arena-brawl", "brawl", "长夜乱斗 · 站长", "3D 乱斗：17 个角色，四种玩法（十人求生，三对三抢源晶、足球、守灯）。暂时只有站长能玩。"),
        api.user && api.user.isAdmin && mcard("#arena-moba", "moba", "长夜争锋 · 站长", "5 对 5 推塔：三条路、野区、小兵、灯塔，打小兵赚金币买装备，打碎对面的水晶就赢。暂时只有站长能玩。")));
    return;
  }
  if (mode === "2d" || mode === "25d") { /* 2D / 2.5D 合在一起：先选角色，再选训练场或人机对决 */
    const D2 = mode === "2d";
    $view.append(
      h("div", { class: "page-head" }, h("a", { class: "linkish", href: "#arena" }, "← 竞技场"), h("h2", { text: D2 ? "2D 对战" : "2.5D 对战（忍斗）" })),
      charBox(),
      h("div", { class: "am-list" },
        mcard(D2 ? "#arena-train" : "#arena-ninjatrain", "train", "训练场", D2 ? "对着木桩练连招，看伤害和每秒输出；也可以换成会还手的影子陪练。" : "练前后走位和对线，可以选木桩或影子陪练，看伤害统计。"),
        mcard(D2 ? "#arena-pvp-m2d" : "#arena-pvp-m25d", "match", "匹配", D2 ? "随机配一个也在 2D 匹配的真人。" : "随机配一个也在 2.5D 匹配的真人。"),
        mcard(D2 ? "#arena-bot" : "#arena-ninja", "bot", "人机对决", D2 ? "和电脑打：单人三局两胜，或者三人组。分简单、普通、困难、归弃，赢了有源晶。" : "和电脑打，镜头跟着两人拉近拉远，放大招有特写。也有 2 对 2。")));
    return;
  }

  // ---------- 战绩（最近 10 场） ----------
  const replayHelp="登录后战绩会随账号同步，录像只保存在对战时的浏览器里，最多保留最近 10 场。退出无痕浏览、清除网站数据或浏览器清理存储可能让录像消失。换设备、浏览器或网址也可能读不到原录像。";
  if (mode === "records") {
    const MODE_N = { bot: "2D人机对决", ninja: "2.5D人机对决", match: "匹配", room: "好友对战" }, TM_N = { single: "单人", kof: "一决死战", bo3: "三局两胜", duo: "2 对 2" };
    const HOW_N = { surrender: "你投降", exit: "你退出", "opp-surrender": "对手投降", "opp-exit": "对手退出", "opp-left": "对手掉线", offline: "你掉线" };
    const chars = (ids) => (ids || []).map((id) => CHARACTERS.find((c) => c.id === id)).filter(Boolean);
    const faces = (ids) => h("span", { class: "rec-faces" }, chars(ids).map((c) => h("span", { class: "rec-hero" }, portrait(c, "rec-face"), h("small", { text: c.name }))));
    const recCard = (r, can) => {
      const modeT = [MODE_N[r.mode] || r.mode, r.level, TM_N[r.tm], r.field === "nj" && (r.mode === "match" || r.mode === "room") ? "2.5D场地" : null, r.inf ? "无限技能" : null].filter(Boolean).join(" · ");
      const sub = [(r.score || [0, 0]).join(" : "), r.oppName ? `对手 ${r.oppName}` : null, HOW_N[r.how], fmtTime(r.t)].filter(Boolean).join(" · ");
      return h("div", { class: "rec-card " + (r.win ? "win" : "lose") },
        h("span", { class: "rec-res", text: r.win ? "胜" : "败" }),
        h("span", { class: "rec-main" }, h("b", { text: modeT }),r.oppUid?h("div",{class:"row"},avatar(api,r.oppUid,r.oppName),h("small",{},"对手 · "+r.oppName+"　点头像查看")):null, h("span", { class: "rec-vs" }, faces(r.me), h("i", { text: "对" }), faces(r.opp)), h("span", { class: "muted rec-sub", text: sub })),
        can?h("a",{class:"btn small",href:"#arena-replay-"+r.id},"回放 ›"):h("span",{class:"rec-go"},"本机暂无回放"));
    };
    const box = h("div", { class: "rec-list" }, h("p", { class: "muted", text: "读取中…" }));
    $view.append(...head("战绩", "最近 10 场，新的在上面。训练场和长夜乱斗不记。"),h("details",{class:"card replay-help"},h("summary",{},"为什么战绩还在，回放却消失了？"),h("p",{},replayHelp)), box);
    const [list, have] = await Promise.all([listRecords(api), replayIds(api)]);
    box.replaceChildren(...(list.length ? list.map((r) => recCard(r, have.has(r.id)))
      : [h("p", { class: "muted", text: "还没有战绩。打一场人机对决、匹配或好友对战，打完（投降、退出也算）就会记在这里。" })]));
    if (list.length && !api.user) box.append(h("p", { class: "muted", style: "font-size:12px", text: "没登录：战绩只存在这台设备上。登录后会存进存档，换设备也看得到（回放只在打那场的设备上）。" }));
    return;
  }

  // ---------- 回放 ----------
  if (mode === "replay") {
    const data = await getReplay(api, arg);
    if (!data || !data.frames || !data.frames.length) {
      $view.append(...head("回放"), h("p", { class: "muted", text: "本机暂无回放。"+replayHelp }), h("a", { class: "btn", href: "#arena-records" }, "← 战绩"));
      return;
    }
    const H0 = data.head, find = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0], ci = H0.keys.indexOf("c"), F0 = data.frames[0];
    const team = H0.team ? { mode: H0.team.mode, mine: H0.team.mine.map((id) => ({ char: find(id) })), theirs: H0.team.theirs ? H0.team.theirs.map((id) => ({ char: find(id) })) : null } : null;
    const dur = data.frames[data.frames.length - 1][0], mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    const cv = h("canvas"), btnPlay = h("button", { class: "btn small rp-play" }), segS = h("div", { class: "seg rp-speed" }), clock = h("span", { class: "rp-clock" });
    const bar = h("input", { type: "range", class: "rp-bar", min: "0", max: String(dur), step: "0.05", value: "0" });
    let playing = true, spd = 1, dragging = false;
    const drawUI = () => {
      btnPlay.textContent = playing ? "❚❚ 暂停" : "▶ 播放";
      segS.replaceChildren(...[[1, "1×"], [0.5, "½"], [0.25, "¼"], [0.1, "⅒"]].map(([k, t]) => h("button", { class: spd === k ? "on" : "", onclick: () => { spd = k; arena && arena.setSpeed(k); drawUI(); } }, t)));
    };
    fs = h("div", { class: "fs-game rp-game" }, cv, h("div", { class: "rp-ui" }, btnPlay, segS, bar, clock, h("a", { class: "btn small ghost", href: "#arena-records" }, "退出")));
    document.body.append(fs); document.body.classList.add("no-scroll");
    arena = createArena(cv, { mode: "replay", replay: data, char: find(F0[1][ci]), oppChar: find(F0[2][ci]), team, wide: H0.wide, cine: H0.cine, belt: H0.belt,
      myName: H0.me.name, oppName: H0.opp.name, bottomSpace: 70, onReplayEnd: () => { playing = false; arena.setPaused(true); drawUI(); } });
    btnPlay.onclick = () => { if (!playing && arena.replay.done()) arena.replay.seek(0); playing = !playing; arena.setPaused(!playing); drawUI(); };
    bar.addEventListener("pointerdown", () => { dragging = true; });
    bar.addEventListener("input", () => { arena.replay.seek(+bar.value); if (!arena.replay.done() && playing) arena.setPaused(false); });
    bar.addEventListener("change", () => { dragging = false; });
    const tick = setInterval(() => { if (!fs || !fs.isConnected) return clearInterval(tick); const t = arena.replay.time(); if (!dragging) bar.value = String(t); clock.textContent = `${mmss(t)} / ${mmss(dur)}`; }, 100);
    drawUI();
    return;
  }

  let char = await myChar(api);
  if (mode === "moba") { /* 长夜争锋（5 对 5 推塔）：自己一套页面，在 view-moba.js；暂时只给站长 */
    const no = (t, s) => $view.append(h("div", { class: "card" }, h("h2", { text: t }), h("p", { class: "muted", text: s }), h("a", { class: "btn", href: "#arena" }, "返回竞技场"))); if (!(api.user && api.user.isAdmin)) { no("长夜争锋", "这个模式还在做，暂时只有站长能玩。"); return; }
    let M = null; $view.append(...head("长夜争锋", "正在下载…")); try { M = await import("./view-moba.js?v=1798857727"); } catch (e) { console.warn("争锋没下载完", e); no("没下载下来", "网断了一下，退出去再进来试试。"); return; } if (location.hash !== "#arena-moba") return;
    bye = M.mobaPage({ api, char: ownOr(char.id), name: myName, touch: touch(), onChar: (c) => { char = c; saveMyChar(c.id); }, exit: () => { location.hash = "#arena"; } }); return;
  }
  const canvas = h("canvas"), overlay = h("div", { class: "overlay" });
  // 全屏：左上角暂停 / 退出
  const topbar = h("div", { class: "fs-top" });
  const pauseBtn = h("button", { class: "pause-btn", "aria-label": "暂停", onclick: () => pauseMenu() }, "❚❚");
  let padChar = char, padSpell = null, padBelt = false; // 手机按键跟着“现在上场的角色”走（三人组换人时会变）
  const makePad = () => mode === "brawl" ? brawlControls(() => arena) : controls(() => arena, { ranged: padChar.style === "ranged", belt: mode === "ninja" || mode === "ninjatrain" || padBelt, spell: spellById(padSpell || getSpell()), spellCd: () => (arena && arena.spellCd ? arena.spellCd() : 0), dodgeCd: () => (arena && arena.dodgeCd ? arena.dodgeCd() : 0), char: padChar, skillPct: () => (arena && arena.skillPct ? arena.skillPct() : 0) }); // 忍斗：提示换成平面走位的
  let pad = makePad();
  const swapPad = () => { const np = makePad(); fs.replaceChild(np, pad); pad = np; };
  // 局间准备（倒数 3 秒）时出来的两个按钮：投降 = 判负看结果；退出 = 判负直接回竞技场。联机时对面收到胜利
  let exiting = false;
  const prepBar = h("div", { class: "prep-bar", hidden: true },
    h("button", { class: "btn", onclick: () => { prepBar.hidden = true; arena && arena.surrender && arena.surrender("surrender"); } }, "投降"),
    h("button", { class: "btn ghost", onclick: async () => { prepBar.hidden = true; exiting = true; if (arena && arena.surrender) await arena.surrender("exit"); location.hash = "#arena"; } }, "退出"));
  const onPrep = (v) => { prepBar.hidden = !v; };
  // 一场打完记战绩（带回放）；info：模式、对手名字这些
  const saveRec = (res, info) => saveRec0(res, info).then(() => !info.inf && grantXP(api, { chars: res.heroes ? res.heroes.me : [], mode: info.mode, won: !!res.win }));
  const saveRec0 = (res, info) => recordMatch(api, { win: !!res.win, score: [res.mine, res.theirs], how: res.how || "", me: res.heroes ? res.heroes.me : [], opp: res.heroes ? res.heroes.opp : [], ...info }, res.replay).catch((e) => console.warn("战绩没存上", e));
  fs = h("div", { class: "fs-game" + (mode === "brawl" ? " brawl-fs" : "") + (touch() ? " touch" : "") }, canvas, topbar, pad, pauseBtn, prepBar, overlay);
  document.body.append(fs); document.body.classList.add("no-scroll");
  const stage = fs;
  const onEsc = (e) => { if (!fs.isConnected) { removeEventListener("keydown", onEsc); return; } if (keyAction(e.code) === "pause" && !/INPUT|TEXTAREA/.test(e.target.tagName) && arena) { e.preventDefault(); pauseMenu(); } }; // 电脑：Esc / P 暂停
  addEventListener("keydown", onEsc);
  const onHide = () => { if (!fs.isConnected) { document.removeEventListener("visibilitychange", onHide); return; } if (document.hidden && arena) pauseMenu(); }; // 手机切到别的应用 / 电脑切走标签页：自动暂停（好友对战只打开菜单，不暂停）
  document.addEventListener("visibilitychange", onHide);
  let arenaSpeed = 1; /* 站长慢放 */
  let moreMenu = null; /* 暂停菜单里多出来的按钮（长夜乱斗：重开、换设置） */
  function pauseMenu() {
    if (overlay.hidden === false || fs.classList.contains("lobby")) return; /* 长夜乱斗的大厅、结算开着：没东西要暂停 */
    if (arena && arena.deathCam && arena.deathCam()) return; /* 死亡特写还在放：放完才能暂停 / 退出（切到后台时画面本来就停着，回来接着放） */
    const canPause = mode !== "pvp" && mode !== "join";
    if (canPause && arena && arena.setPaused) arena.setPaused(true);
    show(canPause ? "暂停" : "菜单", canPause ? [] : ["好友对战不能暂停，对手还在动。"], [
      touch() ? schemeToggle(swapPad) : null,
      touch() && canPause && mode !== "brawl" ? h("button", { class: "btn", onclick: () => { overlay.hidden = true; startPadEdit(pad, () => pauseMenu()); } }, "调整按键位置") : null,
        sfxToggle(h),
        mode === "brawl" ? null : skinToggle(h, () => padChar), /* 乱斗的样子在它自己的选角色页里换 */
        padChar && padChar.style !== "ranged" && !padChar.tide && !["ninja", "ninjatrain", "brawl"].includes(mode) && !padBelt ? lungeToggle() : null, /* 忍斗、乱斗没有这个动作 */
        canPause && !["train", "ninjatrain", "brawl"].includes(mode) && api.user && api.user.isAdmin ? adminTools() : null, /* 乱斗没有单挑计时 */
        canPause && mode !== "train" && mode !== "ninjatrain" && api.user && api.user.isAdmin ? speedToggle(h, () => arenaSpeed, (k) => { arenaSpeed = k; arena && arena.setSpeed && arena.setSpeed(k); }) : null,
      h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; if (canPause && arena && arena.setPaused) arena.setPaused(false); } }, "继续"),
      ...(moreMenu ? moreMenu() : []),
      h("a", { class: "btn ghost", href: "#arena" }, "退出")]);
  }
  /* 站长：人机对决里控制单挑计时、让人机站着不动（看收墙、伤害倍数用） */
  function adminTools() {
    const fmt = () => { const t = arena && arena.soloTime ? arena.soloTime() : null; return t == null ? "—" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`; };
    const clock = h("span", { class: "muted", text: `计时 ${fmt()}` });
    const jump = (sec) => h("button", { class: "btn", onclick: () => { if (arena && arena.addSoloTime) arena.addSoloTime(sec); clock.textContent = `计时 ${fmt()}`; } }, sec > 0 ? `+${sec / 60} 分钟` : `${sec / 60} 分钟`);
    const idleBtn = h("button", { class: "btn", onclick: () => { if (!arena || !arena.setOppIdle) return; const v = !(arena.oppIdle && arena.oppIdle()); arena.setOppIdle(v); idleBtn.textContent = v ? "人机：不动（点一下恢复）" : "人机：正常（点一下让它不动）"; } },
      arena && arena.oppIdle && arena.oppIdle() ? "人机：不动（点一下恢复）" : "人机：正常（点一下让它不动）");
    return h("div", { class: "card" }, h("b", { text: "站长工具" }), " ", clock,
      h("div", {}, jump(-60), " ", jump(60), " ", h("button", { class: "btn", onclick: () => { if (arena && arena.addSoloTime) arena.addSoloTime(600); clock.textContent = `计时 ${fmt()}`; } }, "跳到最后")),
      h("div", {}, idleBtn));
  }
  const show = (title, lines, buttons) => {
    overlay.replaceChildren(h("h2", { text: title }), ...lines.map((t) => h("p", { text: t })), h("div", { class: "ov-btns" }, buttons));
    overlay.hidden = false;
  };
  const onDeathCam = (v) => { fs.classList.toggle("death-cam", !!v); }; /* 死亡特写：暂停键、手机按键先藏起来 */
  const base = { myName, bottomSpace: touch() ? 170 : 0, onDeathCam };
  let oppChar = char;

  // ---------- 长夜乱斗（俯视） ----------
  if (mode === "brawl" && !(api.user && api.user.isAdmin)) { $view.append(h("div", { class: "card" }, h("h2", { text: "长夜乱斗" }), h("p", { class: "muted", text: "这个模式还在完善，暂时只有站长能玩。" }), h("a", { class: "btn", href: "#arena" }, "返回竞技场"))); return; } /* 长夜乱斗还没完善，先只给站长 */
  if (mode === "brawl") {
    $view.append(...head("长夜乱斗")); fs.classList.add("lobby"); const exit = () => h("a", { class: "btn solid", href: "#arena" }, "返回"); let B = null; overlay.hidden = true; /* 3D 那几个文件大，进来了才下载 */
    try { B = await Promise.all([import("./brawl.js?v=1798857727"), import("./brawl-menu.js?v=1798857727"), import("./brawl-view.js?v=1798857727")]); } catch (e) { console.warn("乱斗没下载完", e); show("没下载下来", ["网断了一下，退出去再进来试试。"], [exit()]); return; }
    if (!fs.isConnected) return; const [{ createBrawl }, { brawlLobby, brawlPay }, { closeStage }] = B; let L = null, last = null;
    const stop = () => { fs.classList.remove("watching"); overlay.hidden = true; if (arena) arena.destroy(); arena = null; };
    const setting = () => show("设置", [], [touch() ? schemeToggle(swapPad) : null, sfxToggle(h), h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; } }, "好了")]);
    const go = (q) => {
      last = q; stop(); L.enter(q); /* 先让进场画面亮出来，再搭场地（要半秒左右） */
      requestAnimationFrame(() => setTimeout(() => {
        if (!fs.isConnected || L.page !== "enter") return; const me = L.char; let page = null;
        const G = arena = createBrawl(canvas, { char: me, myName, ...q, touch: touch(), hooks: {
          onEnd: (r, gone) => { /* gone：结算还没出来人就走了，源晶和奖杯照存 */
            const paid = brawlPay(api, r, me.id); if (r.quit) { paid.then((t) => { if (api.user) toast(t || (r.cups ? `中途退出，奖杯 ${r.cups > 0 ? "+" : ""}${r.cups}` : "中途退出，奖杯不变")); if (L.page === "home") L.home(); }); return; } /* 打到一半走人：按当时名次算奖杯，没有源晶和经验 */ paid.then(() => grantXP(api, { chars: [me.id], mode: "brawl", won: r.mode === "solo" ? r.rank <= 3 : r.win > 0 })); if (gone) return;
            const open = () => { fs.classList.remove("watching"); G.setQuiet(true); G.setHidden(true); page = L.result(r, { paid, again: () => go(last), watch: () => { fs.classList.add("watching"); G.setHidden(false); G.setQuiet(false); } }); }; open();
            G.onOver((name) => { if (arena !== G) return; page.done(name); if (fs.classList.contains("watching")) open(); }); /* 看完了：结算页再出来，写上谁赢了 */
          } } });
        G.setSpeed(arenaSpeed); G.start(); G.setPaused(true); L.lineup(G.lineup(), G.info(), () => { if (arena === G) G.setPaused(false); });
      }, 30));
    };
    try { L = brawlLobby(fs, canvas, { api, char: ownOr(char.id), name: myName, touch: touch(), onChar: (c) => { char = padChar = c; saveMyChar(c.id); }, play: go, setting, leave: stop, quit: () => { location.hash = "#arena"; } }); }
    catch (e) { console.warn("开不了 3D", e); show("这个浏览器开不了 3D", ["长夜乱斗是 3D 的。换新一点的 Chrome、Edge 或者 Safari 打开就行。", "本来用的就是它们的话，看看浏览器设置里的「硬件加速」是不是关了。"], [exit()]); return; }
    bye = () => { L.close(); closeStage(); }; moreMenu = () => [(() => { const q = arena && arena.leaving && arena.leaving(); return q ? h("p", { class: "muted", style: "flex-basis:100%;margin:0;font-size:14px", text: `现在重开或退出：${q.rank ? `算第 ${q.rank} 名，` : ""}奖杯 ${q.cups >= 0 ? "+" : ""}${q.cups}，没有源晶` }) : null; })(), h("button", { class: "btn", onclick: () => go(last) }, "重开"), h("button", { class: "btn", onclick: () => { stop(); L.home(); } }, "回大厅")];
    L.home(); return;
  }

  // ---------- 训练场 ----------
  if (mode === "train" || mode === "ninjatrain") {
    const NJT = mode === "ninjatrain"; // 2.5D训练场：同一个训练场，换成平面走位 + 忍斗镜头
    const statBox = h("div", { class: "train-stats" });
    const drawStats = (s) => statBox.replaceChildren(
      h("div", {}, h("span", { text: "这一段连击" }), h("b", { text: String(s.combo) })),
      h("div", {}, h("span", { text: "最高一段" }), h("b", { text: String(s.best) })),
      h("div", {}, h("span", { text: "每秒伤害" }), h("b", { text: String(s.dps) })),
      h("div", {}, h("span", { text: "总伤害" }), h("b", { text: String(s.total) })));
    let opp = "dummy", still = false, inf = false, drawSeg3Ref = null, spd = 1;
    const segSpd = h("div", { class: "seg seg-speed" }); // 动作速度：慢放看清楚每个动作
    const drawSpd = () => segSpd.replaceChildren(h("span", { class: "seg-label", text: "动作速度" }),
      ...[[1, "1×"], [0.5, "½"], [0.25, "¼"], [0.1, "⅒"]].map(([k, t]) => h("button", { class: spd === k ? "on" : "", onclick: () => { spd = k; arena && arena.setSpeed && arena.setSpeed(k); drawSpd(); } }, t)));
    drawSpd();
    const seg = h("div", { class: "seg" }), seg2 = h("div", { class: "seg" });
    const start = () => {
      arena && arena.destroy(); overlay.hidden = true;
      if (!heroOwned(char)) { char = padChar = CHARACTERS[0]; swapPad(); }
      arena = createArena(canvas, { ...base, char, oppChar, mode: "train", cine: NJT, belt: NJT, trainOpp: opp, oppIdle: still, infSkill: inf, spell: getSpell(), onStats: drawStats, speed: spd });
      drawStats({ combo: 0, best: 0, dps: 0, total: 0 });
      seg.replaceChildren(
        h("button", { class: opp === "dummy" ? "on" : "", onclick: () => { opp = "dummy"; start(); } }, "木桩"),
        h("button", { class: opp === "shadow" ? "on" : "", onclick: () => { opp = "shadow"; start(); } }, "影子陪练（会还手）"),
        opp === "shadow" ? h("button", { class: still ? "on" : "", onclick: () => { still = !still; start(); } }, still ? "陪练：不动" : "陪练：会动") : "");
      if (typeof drawSeg3Ref === "function") drawSeg3Ref();
      seg2.replaceChildren(
        h("button", { class: !inf ? "on" : "", onclick: () => { inf = false; start(); } }, "正常攒大招"),
        h("button", { class: inf ? "on" : "", onclick: () => { inf = true; start(); } }, "无限技能"));
    };
    const seg3 = h("div", { class: "fs-segs" });
    const drawSeg3 = () => seg3.replaceChildren(
      mySeg("我", char.id, (c) => { char = c; padChar = c; saveMyChar(c.id); swapPad(); drawSeg3(); start(); }),
      ...(opp === "shadow" ? [charSeg("陪练", oppChar.id, (c) => { oppChar = c; drawSeg3(); start(); })] : []));
    const start0 = start;
    topbar.append(h("div", { class: "fs-segs" }, seg, seg2), ...(api.user && api.user.isAdmin ? [h("div", { class: "fs-segs" }, segSpd)] : []), seg3, h("div", { class: "fs-segs" }, spellPick(() => { swapPad(); start(); }, true)), statBox);
    drawSeg3(); drawSeg3Ref = drawSeg3; void start0;
    $view.append(...head(NJT ? "2.5D训练场" : "2D训练场", NJT ? "平面走位：W / S（摇杆上下）是往里、往外走，没有跳跃。在这里不会死。" : "在这里不会死，随便练。"), keysHelp());
    requestAnimationFrame(start);
    return;
  }

  // ---------- 人机 ----------
  if (mode === "bot" || mode === "ninja") {
    const NJ = mode === "ninja";
    let inf = false;
    let tmode = (() => { try { return localStorage.getItem("msj_tmode") || "single"; } catch (_) { return "single"; } })(); // single / kof（一决死战）/ bo3（三局两胜）
    const team = fixTeam(loadTeam(char.id));
    const ADM = !!(api.user && api.user.isAdmin); /* 站长：电脑用什么英雄、带什么六生相自己选 */
    const botTeam = loadBotTeam();
    let botSpell = (() => { try { return localStorage.getItem("msj_botspell") || ""; } catch (_) { return ""; } })(); /* 空 = 随机 */
    const botSpellSeg = () => h("div", { class: "seg slot-spell" },
      h("button", { class: !botSpell ? "on" : "", title: "随机", onclick: () => { botSpell = ""; try { localStorage.removeItem("msj_botspell"); } catch (_) {} pick(); } }, "随"),
      SPELLS.map((x) => h("button", { class: x.id === botSpell ? "on" : "", title: x.name, onclick: () => { botSpell = x.id; try { localStorage.setItem("msj_botspell", x.id); } catch (_) {} pick(); } }, x.ch)));
    if (tmode === "duo" && !NJ) tmode = "single"; /* 2 对 2 只在 2.5D 里有 */
    const duo = loadDuo(), byId = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
    const TM = NJ ? { single: "单人", duo: "2 对 2", kof: "一决死战", bo3: "三局两胜" } : { single: "单人", kof: "一决死战", bo3: "三局两胜" };
    const TD = { duo: "你和一个人机队友，对两个人机。一边两个人都倒下才算输这回合，三局两胜。队友会自己挑人打、残血时来帮你。",
      single: "一个角色，三局两胜。", kof: "各选三个角色，每个带自己的六生相。输的换下一个，大招充能接着用；赢的人不换人、血也不回，一直打到一方三个都倒下。",
      bo3: "各选三个角色，每个带自己的六生相。每回合血量回满，大招充能接着用；赢的不换人，输的换下一个（到第三个就一直用第三个）。先赢两回合的胜。" };
    const pick = () => show(NJ ? "2.5D人机对决" : "2D人机对决", [NJ ? "没有跳跃：上下是往里、往外走，要和对手前后对齐才打得到。闪避能往八个方向冲。" : "选模式、角色和难度。", TD[tmode], inf ? "无限大招是练习模式，赢了不给源晶。" : ""], [
      h("div", { class: "seg" }, Object.entries(TM).map(([k, n]) => h("button", { class: tmode === k ? "on" : "", onclick: () => { tmode = k; try { localStorage.setItem("msj_tmode", k); } catch (_) {} pick(); } }, n))),
      ...(tmode === "duo" ? [
        mySeg("我", char.id, (c) => { char = c; padChar = c; padSpell = null; saveMyChar(c.id); swapPad(); pick(); }),
        charSeg("队友", duo.ally, (c) => { duo.ally = c.id; saveDuo(duo); pick(); }),
        charSeg("对面 1", oppChar.id, (c) => { oppChar = c; pick(); }),
        charSeg("对面 2", duo.opp2, (c) => { duo.opp2 = c.id; saveDuo(duo); pick(); }),
        ADM ? h("div", { class: "team-row" }, h("span", { class: "muted", style: "font-size:13px", text: "对面的六生相（站长）" }), botSpellSeg()) : null,
        spellPick(() => { padSpell = null; swapPad(); })]
      : tmode === "single" ? [
        mySeg("我", char.id, (c) => { char = c; padChar = c; padSpell = null; saveMyChar(c.id); swapPad(); pick(); }),
        charSeg("电脑", oppChar.id, (c) => { oppChar = c; pick(); }),
        ADM ? h("div", { class: "team-row" }, h("span", { class: "muted", style: "font-size:13px", text: "电脑的六生相（站长）" }), botSpellSeg()) : null,
        spellPick(() => { padSpell = null; swapPad(); })]
      : [h("div", { class: "team-pick" }, team.map((t, i) => h("div", { class: "team-row" },
          mySeg(`第 ${i + 1} 位`, t.id, (c) => { team[i].id = c.id; saveTeam(team); pick(); }),
          slotSpell(t.spell, (sp) => { team[i].spell = sp; saveTeam(team); pick(); })))),
        ADM ? h("p", { class: "muted", style: "margin:0;font-size:13px", text: "电脑的阵容（站长自己选）：" }) : h("p", { class: "muted", style: "margin:0;font-size:13px", text: "电脑会随机选三个角色和六生相。" }),
        ADM ? h("div", { class: "team-pick" }, botTeam.map((t, i) => h("div", { class: "team-row" },
          charSeg(`电脑 ${i + 1}`, t.id, (c) => { botTeam[i].id = c.id; saveBotTeam(botTeam); pick(); }),
          slotSpell(t.spell, (sp) => { botTeam[i].spell = sp; saveBotTeam(botTeam); pick(); })))) : null]),
      h("div", { class: "seg" },
        h("button", { class: !inf ? "on" : "", onclick: () => { inf = false; pick(); } }, "正常攒大招"),
        h("button", { class: inf ? "on" : "", onclick: () => { inf = true; pick(); } }, "无限技能")),
      ...Object.entries(BOT_LEVELS).map(([id, L]) =>
        h("button", { class: "btn " + (id === "normal" ? "solid" : ""), onclick: () => go(id) }, inf ? L.name : `${L.name}（赢了 ${CURRENCY.icon}${L.reward}）`)),
      h("details", { class: "muted", style: "text-align:left;font-size:13px" },
        h("summary", {}, "人机加强了什么"),
        h("ul", { style: "margin:8px 0;padding-left:20px;line-height:1.5" },
          Object.values(BOT_LEVELS).map((L) => h("li", {}, h("strong", {}, L.name + "　"), L.description))),
        h("p", { style: "margin:6px 0" }, "四档都更主动，也会先检查闪避能不能用。血量、伤害和源晶奖励照旧。")),
      NJ ? h("a", { class: "btn ghost", href: "#arena-ninjatrain" }, "去2.5D训练场") : null,
      h("a", { class: "btn ghost", href: "#arena" }, "退出")]); // 点错进来了：直接退回竞技场
    const go = (level) => {
      arena && arena.destroy(); overlay.hidden = true;
      char = ownOr(char.id); /* 没解锁的英雄上不了场 */
      let teamOpt = null, duoOpt = null;
      if (tmode === "duo") {
        duoOpt = { ally: { char: byId(duo.ally), spell: randomSpell() }, opp2: { char: byId(duo.opp2), spell: ADM && botSpell ? botSpell : randomSpell() } };
        padChar = char; padSpell = null; swapPad();
      } else if (tmode !== "single") {
        const ids = CHARACTERS.map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, 3);
        teamOpt = { mode: tmode, mine: team.map((t) => ({ char: ownOr(t.id), spell: t.spell })),
          theirs: ADM ? botTeam.map((t) => ({ char: CHARACTERS.find((c) => c.id === t.id) || CHARACTERS[0], spell: t.spell || randomSpell() }))
            : ids.map((id) => ({ char: CHARACTERS.find((c) => c.id === id), spell: randomSpell() })) };
        padChar = teamOpt.mine[0].char; padSpell = teamOpt.mine[0].spell; swapPad();
      } else { padChar = char; padSpell = null; swapPad(); }
      arena = createArena(canvas, { ...base, char, oppChar, oppSpell: ADM && botSpell ? botSpell : null, mode: "bot", speed: arenaSpeed, onPrep, cine: NJ, belt: NJ, wide: !NJ, level, infSkill: inf, spell: getSpell(), team: teamOpt, duo: duoOpt,
        onSwap: (c, sp) => { padChar = c; padSpell = sp; swapPad(); }, oppName: tmode !== "single" ? `人机·${BOT_LEVELS[level].name}` : `人机·${oppChar.name}·${BOT_LEVELS[level].name}`,
        onMatchEnd: async (res) => {
          const { win, mine, theirs } = res;
          const lines = [`${mine} : ${theirs}`];
          if (res.how === "surrender") lines.push("你投降了，这场算输。");
          if (win && !inf) {
            const reward = BOT_LEVELS[level].reward;
            if (api.user) {
              try { const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }; await api.savePlayer({ ...p, crystals: (p.crystals || 0) + reward }); lines.push(`获得 ${CURRENCY.icon} ${reward} ${CURRENCY.name}`); }
              catch (e) { lines.push("源晶没存上：" + api.errText(e)); }
            } else lines.push("登录后赢了能拿源晶");
          }
          saveRec(res, { mode: NJ ? "ninja" : "bot", tm: tmode, level: BOT_LEVELS[level].name, inf: inf ? 1 : 0 }); /* 源晶存完再存战绩：两个都要改存档 */
          if (exiting) return;
          show(win ? "胜利" : res.how === "surrender" ? "投降" : "落败", lines, [h("button", { class: "btn solid", onclick: () => go(level) }, "再来一局"), h("button", { class: "btn", onclick: pick }, "换难度"), h("a", { class: "btn ghost", href: "#arena" }, "退出")]);
        } });
    };
    $view.append(...head(NJ ? "2.5D人机对决" : "2D人机对决", NJ ? "平面走位：W / S（摇杆上下）是往里、往外走，没有跳跃。" : ""), keysHelp());
    requestAnimationFrame(pick);
    return;
  }

  // ---------- 好友对战 ----------
  if (mode === "pvp" || mode === "join") {
    const MATCH = mode === "pvp" && /^m(2d|25d)$/.test(arg || ""); /* #arena-pvp-m2d / -m25d：2D、2.5D 页里的「匹配」；#arena-pvp：只剩好友对战（开房间） */
    $view.append(...head(MATCH ? (arg === "m25d" ? "2.5D 匹配" : "2D 匹配") : "好友对战", api.mode === "demo" ? "演示模式：在同一台电脑再开一个标签页加入，就能自己和自己打。" : ""), keysHelp());
    // 对战设置：场地（普通 / 忍斗）+ 模式（单人 / 一决死战 / 三局两胜）。匹配时只和同样设置的人配；开房间时房主说了算
    const pv = (() => { try { return JSON.parse(localStorage.getItem("msj_pvp") || "null") || {}; } catch (_) { return {}; } })();
    let field = MATCH ? (arg === "m25d" ? "nj" : "pt") : pv.field || "pt", ptm = pv.tm || "single";
    const savePv = () => { try { localStorage.setItem("msj_pvp", JSON.stringify({ field: MATCH ? pv.field || "pt" : field, tm: ptm })); } catch (_) {} }; /* 匹配页的场地是固定的，不改好友对战记的场地 */
    const pteam = fixTeam(loadTeam(char.id));
    const cfgNow = () => ({ field, tm: ptm, tune: matchTune() }); /* tune：房主这时候用的数值，两边都照它打 */
    const keyOf = (c) => `${c.field}_${c.tm}`;
    let viaMatch = false, lastRes = null, lastPeer = null; // 匹配来的还是开房间来的；上一场的结果（对面走了以后还要显示）
    const HOWL = { surrender: "你投降了，这场算输。", "opp-surrender": "对手投降了。", "opp-exit": "对手退出了。", "opp-left": "对手掉线或者关掉了页面，这场算你赢。", offline: "你这边断线超过 10 秒，这场算输。" };
    /* 对手走了以后：匹配页直接重新开始匹配；好友对战回到开房页面 */
    const againBtn = () => MATCH ? h("button", { class: "btn solid", onclick: () => { const c = conn; conn = null; try { c && c.close(); } catch (_) {} arena && arena.destroy(); arena = null; match(); } }, "再匹配一次") : goBtn("#arena-pvp", "重新开房", true);
    const showEnd = (res, peer, left) => show(res.win ? "胜利" : res.how === "surrender" ? "投降" : "落败", [`${res.mine} : ${res.theirs}`, `对手：${peer.name}`, HOWL[res.how] || "", left && !/^(opp-|offline)/.test(res.how || "") ? "对手已经离开。" : ""].filter(Boolean),
      [avatar(api,peer.uid,peer.name), ... (left ? [againBtn(), h("a", { class: "btn", href: "#arena" }, "离开")]
        : [h("button", { class: "btn solid", onclick: () => { conn.sendEvent({ k: "rematch" }); arena.rematch(); overlay.hidden = true; } }, "再来一局"), h("a", { class: "btn", href: "#arena" }, "离开")])]);
    const startMatch = (peer) => {
      arena && arena.destroy(); overlay.hidden = true; lastRes = null; lastPeer = peer;
      lockMatch(conn.cfg && conn.cfg.tune); /* 房主是旧网页、没带：照代码里的默认值，跟他一样 */
      char = ownOr(char.id);
      const cfg = conn.cfg || cfgNow(), NJ = cfg.field === "nj", TMm = cfg.tm || "single";
      const teamOpt = TMm !== "single" ? { mode: TMm, mine: pteam.map((t) => ({ char: ownOr(t.id), spell: t.spell })), theirs: null } : null;
      padBelt = NJ; padChar = teamOpt ? teamOpt.mine[0].char : char; padSpell = teamOpt ? teamOpt.mine[0].spell : null; swapPad();
      arena = createArena(canvas, { ...base, char, spell: getSpell(), myName: conn.me.name, mode: "pvp", wide: !NJ, cine: NJ, belt: NJ, team: teamOpt, conn, host: conn.host, oppName: peer.name,
        onSwap: (c, sp) => { padChar = c; padSpell = sp; swapPad(); },
        onPrep,
        onMatchEnd: (res) => {
          lastRes = res;
          saveRec(res, { mode: viaMatch ? "match" : "room", tm: TMm, field: cfg.field || "pt", oppName: peer.name, oppUid:peer.uid });
          if (!exiting) showEnd(res, peer, false);
        },
        onRematch: () => { arena.rematch(); overlay.hidden = true; } });
    };
    let netDog = null; /* 掉线检测：对面 10 秒没动静（关了页面、手机锁屏、断网）就当离开，不用一直对着不动的人 */
    const stopDog = () => { clearInterval(netDog); netDog = null; };
    const startDog = () => { stopDog(); netDog = setInterval(() => {
      if (!fs.isConnected) { stopDog(); return; }
      const ms = arena && arena.ping ? arena.ping() : null; netBox.hidden = ms == null; if (ms != null) { netBox.textContent = `延迟 ${Math.round(ms)} 毫秒`; netBox.className = "net-ms " + (ms < 120 ? "good" : ms < 250 ? "mid" : "bad"); }
      if (asking || !arena || !arena.netQuiet || arena.netQuiet() <= 10 || arena.isOver()) return;
      /* 对面没动静，先问一下服务器：我自己的网通，才算对面掉线；我断了就是我输，不会两边都算赢 */
      const c = conn, a = arena; asking = true;
      (c && c.alive ? c.alive() : Promise.resolve(navigator.onLine !== false)).catch(() => false).then((up) => {
        asking = false; if (conn !== c || arena !== a || a.isOver() || (up && a.netQuiet() <= 10)) return;
        stopDog(); conn = null; try { c && c.close(); } catch (_) {} onLeft(!up);
      });
    }, 1000); };
    let asking = false; const netBox = h("div", { class: "net-ms", hidden: true, title: "一来一回要多久。120 毫秒以下很顺，250 以上会觉得慢半拍" });
    topbar.append(netBox);
    const away = () => !!(arena && arena.asleep && arena.asleep() > 8); /* 我自己锁屏、切到别的应用，画面停了 8 秒以上：对面那边已经算我掉线了，我这边也照输算 */
    const listen = () => conn.onPeer((peer, left) => {
      if (peer) { toast(`${peer.name} 进来了`); startMatch(peer); startDog(); }
      else if (left) { stopDog(); onLeft(); }
    });
    function onLeft(mine = away()) { /* mine：走的是我自己 */
      {
        netBox.hidden = true;
        if (arena && lastRes && arena.isOver()) { showEnd(lastRes, lastPeer, true); return; }
        if (arena && (mine ? arena.meLeft() : arena.oppLeft()) && lastRes) { showEnd(lastRes, lastPeer, true); return; } // 打到一半有人掉线：留下的人赢，战绩照记
        if (arena && arena.isOver && arena.isOver() && lastRes) { showEnd(lastRes, lastPeer, true); return; } // 已经打完：结果留着，只是不能再来一局
        arena && arena.destroy(); arena = null; show(mine ? "你掉线了" : "对手离开了", [mine ? "这一场还没开打，不算输赢。" : "还没开打对手就走了，不算输赢。"], [againBtn(), h("a", { class: "btn", href: "#arena" }, "退出")]);
      }
    }
    const create = async () => {
      try {
        conn = await api.arenaOpen(null, null, cfgNow()); viaMatch = false; listen();
        const link = location.href.split("#")[0] + "#arena-join-" + conn.code;
        show("等对手进来…", [`房间号：${conn.code}`, "把房间号或链接发给朋友。"], [
          h("button", { class: "btn solid", onclick: () => { navigator.clipboard && navigator.clipboard.writeText(link).then(() => toast("链接已复制"), () => toast(link)); } }, "复制邀请链接"),
          h("button", { class: "btn", onclick: () => { const c = conn; conn = null; try { c && c.close(); } catch (_) {} lobby(); } }, "取消")]); /* 以前是链到 #arena-pvp，可本来就在这个页面，网址没变就什么都不发生 */
      } catch (e) { show("开不了房间", [api.errText(e)], [h("a", { class: "btn", href: "#arena" }, "返回")]); }
    };
    const join = async (code) => {
      try { conn = await api.arenaOpen(code); viaMatch = false; listen(); }
      catch (e) { show("进不去", [api.errText(e)], [h("a", { class: "btn solid", href: "#arena-pvp" }, "返回")]); }
    };
    if (mode === "join" && arg) { show("正在进入房间…", [`房间号 ${arg}`], []); join(arg); return; }
    // 匹配：排队等另一个也在匹配的人
    let matchTick = null;
    const stopTick = () => { clearInterval(matchTick); matchTick = null; };
    const match = () => {
      unlockMatch();
      const m = api.arenaMatch(keyOf(cfgNow()), cfgNow()), t0 = Date.now(), LIMIT = 180; // 最多等 3 分钟
      show("正在匹配…", ["在找同样在匹配的玩家。现在玩的人很少，可能要等很久。"], [h("button", { class: "btn", onclick: () => { stopTick(); m.cancel(); conn = null; lobby(); } }, "取消")]);
      const clock = h("p", { class: "match-clock", text: "已经等了 0:00（最多等 3:00）" }); overlay.insertBefore(clock, overlay.querySelector(".ov-btns"));
      const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      stopTick();
      matchTick = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        if (arena) return stopTick(); // 已经开打了
        clock.textContent = `已经等了 ${mmss(s)}（最多等 3:00）`;
        if (s >= LIMIT) { stopTick(); m.cancel(); conn = null; show("没找到人", ["等了 3 分钟，没有别的玩家在匹配。", "可以再找一次，或者开房间把房间号发给朋友。"], [h("button", { class: "btn solid", onclick: match }, "再找一次"), h("button", { class: "btn", onclick: lobby }, "返回")]); }
      }, 1000);
      m.promise.then((c) => { conn = c; viaMatch = true; listen(); }).catch((e) => { stopTick(); if (e && e.message === "已取消") return; show("匹配不了", [api.errText ? api.errText(e) : String(e.message || e)], [h("button", { class: "btn solid", onclick: lobby }, "返回")]); });
    };
    const input = h("input", { class: "code-input", inputmode: "numeric", maxlength: "6", placeholder: "输入 6 位房间号" });
    const TMN = { single: "单人", kof: "一决死战", bo3: "三局两胜" };
    const lobby = () => (unlockMatch(), show)(MATCH ? (field === "nj" ? "2.5D 匹配" : "2D 匹配") : "好友对战", [MATCH ? `你会以「${myName}」的名字进场，随机配一个同样选了${field === "nj" ? " 2.5D " : " 2D "}、同样模式的真人。` : `你会以「${myName}」的名字进场。开一个房间把房间号发给朋友，或者输入朋友的房间号加入；朋友进来照房主的设置打。`], [
      MATCH ? "" : h("div", { class: "seg" }, [["pt", "2D场地"], ["nj", "2.5D场地"]].map(([k, n]) => h("button", { class: field === k ? "on" : "", onclick: () => { field = k; savePv(); padBelt = k === "nj"; swapPad(); lobby(); } }, n))),
      h("div", { class: "seg" }, Object.entries(TMN).map(([k, n]) => h("button", { class: ptm === k ? "on" : "", onclick: () => { ptm = k; savePv(); lobby(); } }, n))),
      ...(ptm === "single" ? [
        mySeg("我的角色", char.id, (c) => { char = c; padChar = c; saveMyChar(c.id); swapPad(); lobby(); }),
        spellPick(() => swapPad())]
      : [h("div", { class: "team-pick" }, pteam.map((t, i) => h("div", { class: "team-row" },
          mySeg(`第 ${i + 1} 位`, t.id, (c) => { pteam[i].id = c.id; saveTeam(pteam); lobby(); }),
          slotSpell(t.spell, (sp) => { pteam[i].spell = sp; saveTeam(pteam); lobby(); }))))]),
      MATCH ? h("button", { class: "btn solid", onclick: match }, "开始匹配（随机对手）") : "",
      MATCH ? "" : h("button", { class: "btn solid", onclick: create }, "开一个房间"),
      MATCH ? "" : h("div", { class: "join-row" }, input, h("button", { class: "btn", onclick: () => { const c = input.value.trim(); if (!/^\d{6}$/.test(c)) return toast("房间号是 6 位数字"); join(c); } }, "加入")),
      h("a", { class: "btn ghost", href: MATCH ? (field === "nj" ? "#arena-25d" : "#arena-2d") : "#arena" }, "退出")]);
    lobby();
  }
}
