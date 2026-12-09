// 竞技场页面：训练场 / 人机对战 / 好友对战
import { createArena } from "./arena.js";
import { BOT_LEVELS } from "./fighter.js";
import { CHARACTERS, CURRENCY } from "./characters.js";
import { h, toast } from "./util.js";

const touch = () => "ontouchstart" in window || navigator.maxTouchPoints > 0;

function controls(getArena) {
  const btn = (label, action, cls = "") => {
    const b = h("button", { class: "pb " + cls }, label);
    const down = (e) => { e.preventDefault(); b.classList.add("on"); getArena() && getArena().press(action, true); };
    const up = (e) => { e.preventDefault(); b.classList.remove("on"); getArena() && getArena().press(action, false); };
    b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    return b;
  };
  return h("div", { class: "pad2" },
    h("div", { class: "dpad" }, btn("◀", "left", "dir"), btn("▼", "down", "dn"), btn("▶", "right", "dir")),
    h("div", { class: "acts" }, btn("技", "skill", "sk"), btn("重", "heavy"), btn("闪", "dodge"), btn("跳", "jump"), btn("攻", "attack", "big")));
}
const keysHelp = () => h("div", { class: "keys card" },
  h("div", {}, h("kbd", {}, "A"), h("kbd", {}, "D"), " 移动　", h("kbd", {}, "W"), " 跳　", h("kbd", {}, "S"), " 下平台　", h("kbd", {}, "J"), " 攻击　", h("kbd", {}, "L"), " 重击　", h("kbd", {}, "I"), " 闪避　", h("kbd", {}, "U"), " 技能"),
  h("div", { class: "muted", text: "三局两胜。对手出招的瞬间闪避会触发完美闪避。" }));

async function myChar(api) {
  let id = "lenie";
  try { const p = api.user ? await api.getPlayer() : null; if (p && p.selected) id = p.selected; } catch (_) {}
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export async function viewArena({ api, $view, setCleanup }, sub) {
  const [mode, arg] = (sub || "").split("-");
  let arena = null, conn = null;
  setCleanup(() => { arena && arena.destroy(); conn && conn.close(); });
  const head = (title, desc) => [h("a", { class: "back", href: "#arena" }, "← 竞技场"),
    h("div", { class: "page-head" }, h("h2", { text: title }), desc ? h("span", { class: "muted", text: desc }) : null)];
  const myName = (api.user && api.user.name) || "旅人";

  // ---------- 选模式 ----------
  if (!mode) {
    const card = (href, t, d) => h("a", { class: "mini-card", href }, h("span", { class: "mini-main" }, h("b", { text: t }), h("span", { class: "muted", text: d })));
    $view.append(
      h("div", { class: "page-head" }, h("h2", { text: "竞技场" })),
      h("div", { class: "mini-list" },
        card("#arena-train", "训练场", "对着木桩练连招，看伤害和每秒输出；也可以换成会还手、打不死的影子陪练。"),
        card("#arena-bot", "人机对战", "和电脑操控的对手三局两胜。分简单、普通、困难，赢了有源晶。"),
        card("#arena-pvp", "好友对战", "开一个房间，把房间号或链接发给朋友，一起进来实时对打。")));
    return;
  }

  const char = await myChar(api);
  const canvas = h("canvas"), overlay = h("div", { class: "overlay" });
  const stage = h("div", { class: "stage arena-stage" + (touch() ? " touch" : "") }, canvas, controls(() => arena), overlay);
  const show = (title, lines, buttons) => {
    overlay.replaceChildren(h("h2", { text: title }), ...lines.map((t) => h("p", { text: t })), h("div", { class: "row", style: "justify-content:center" }, buttons));
    overlay.hidden = false;
  };
  const base = { char, myName, bottomSpace: touch() ? 150 : 0 };

  // ---------- 训练场 ----------
  if (mode === "train") {
    const statBox = h("div", { class: "train-stats" });
    const drawStats = (s) => statBox.replaceChildren(
      h("div", {}, h("span", { text: "这一段连击" }), h("b", { text: String(s.combo) })),
      h("div", {}, h("span", { text: "最高一段" }), h("b", { text: String(s.best) })),
      h("div", {}, h("span", { text: "每秒伤害" }), h("b", { text: String(s.dps) })),
      h("div", {}, h("span", { text: "总伤害" }), h("b", { text: String(s.total) })));
    let opp = "dummy";
    const seg = h("div", { class: "seg" });
    const start = () => {
      arena && arena.destroy(); overlay.hidden = true;
      arena = createArena(canvas, { ...base, mode: "train", trainOpp: opp, onStats: drawStats });
      drawStats({ combo: 0, best: 0, dps: 0, total: 0 });
      seg.replaceChildren(
        h("button", { class: opp === "dummy" ? "on" : "", onclick: () => { opp = "dummy"; start(); } }, "木桩"),
        h("button", { class: opp === "shadow" ? "on" : "", onclick: () => { opp = "shadow"; start(); } }, "影子陪练（会还手）"));
    };
    $view.append(...head("训练场", "在这里不会死，随便练。"), h("div", { class: "row", style: "margin:0 0 12px" }, seg), stage, statBox, keysHelp());
    requestAnimationFrame(start);
    return;
  }

  // ---------- 人机 ----------
  if (mode === "bot") {
    const pick = () => show("人机对战", ["选一个难度。三局两胜。"], Object.entries(BOT_LEVELS).map(([id, L]) =>
      h("button", { class: "btn " + (id === "normal" ? "solid" : ""), onclick: () => go(id) }, `${L.name}（赢了 ${CURRENCY.icon}${L.reward}）`)));
    const go = (level) => {
      arena && arena.destroy(); overlay.hidden = true;
      arena = createArena(canvas, { ...base, mode: "bot", level, oppName: "人机·" + BOT_LEVELS[level].name,
        onMatchEnd: async ({ win, mine, theirs }) => {
          const lines = [`${mine} : ${theirs}`];
          if (win) {
            const reward = BOT_LEVELS[level].reward;
            if (api.user) {
              try { const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }; await api.savePlayer({ ...p, crystals: (p.crystals || 0) + reward }); lines.push(`获得 ${CURRENCY.icon} ${reward} ${CURRENCY.name}`); }
              catch (e) { lines.push("源晶没存上：" + api.errText(e)); }
            } else lines.push("登录后赢了能拿源晶");
          }
          show(win ? "胜利" : "落败", lines, [h("button", { class: "btn solid", onclick: () => go(level) }, "再来一局"), h("button", { class: "btn", onclick: pick }, "换难度")]);
        } });
    };
    $view.append(...head("人机对战"), stage, keysHelp());
    requestAnimationFrame(pick);
    return;
  }

  // ---------- 好友对战 ----------
  if (mode === "pvp" || mode === "join") {
    $view.append(...head("好友对战", api.mode === "demo" ? "演示模式：在同一台电脑再开一个标签页加入，就能自己和自己打。" : ""), stage, keysHelp());
    const startMatch = (peer) => {
      arena && arena.destroy(); overlay.hidden = true;
      arena = createArena(canvas, { ...base, myName: conn.me.name, mode: "pvp", conn, host: conn.host, oppName: peer.name,
        onMatchEnd: ({ win, mine, theirs }) => show(win ? "胜利" : "落败", [`${mine} : ${theirs}`, `对手：${peer.name}`], [
          h("button", { class: "btn solid", onclick: () => { conn.sendEvent({ k: "rematch" }); arena.rematch(); overlay.hidden = true; } }, "再来一局"),
          h("a", { class: "btn", href: "#arena" }, "离开")]),
        onRematch: () => { arena.rematch(); overlay.hidden = true; } });
    };
    const listen = () => conn.onPeer((peer, left) => {
      if (peer) { toast(`${peer.name} 进来了`); startMatch(peer); }
      else if (left) { arena && arena.destroy(); arena = null; show("对手离开了", [], [h("a", { class: "btn solid", href: "#arena-pvp" }, "重新开房")]); }
    });
    const create = async () => {
      try {
        conn = await api.arenaOpen(null); listen();
        const link = location.href.split("#")[0] + "#arena-join-" + conn.code;
        show("等对手进来…", [`房间号：${conn.code}`, "把房间号或链接发给朋友。"], [
          h("button", { class: "btn solid", onclick: () => { navigator.clipboard && navigator.clipboard.writeText(link).then(() => toast("链接已复制"), () => toast(link)); } }, "复制邀请链接"),
          h("a", { class: "btn", href: "#arena-pvp" }, "取消")]);
      } catch (e) { show("开不了房间", [api.errText(e)], [h("a", { class: "btn", href: "#arena" }, "返回")]); }
    };
    const join = async (code) => {
      try { conn = await api.arenaOpen(code); listen(); }
      catch (e) { show("进不去", [api.errText(e)], [h("a", { class: "btn solid", href: "#arena-pvp" }, "返回")]); }
    };
    if (mode === "join" && arg) { show("正在进入房间…", [`房间号 ${arg}`], []); join(arg); return; }
    const input = h("input", { class: "code-input", inputmode: "numeric", maxlength: "6", placeholder: "输入 6 位房间号" });
    show("好友对战", [`你会以「${myName}」的名字进场。`], [
      h("button", { class: "btn solid", onclick: create }, "开一个房间"),
      h("div", { class: "join-row" }, input, h("button", { class: "btn", onclick: () => { const c = input.value.trim(); if (!/^\d{6}$/.test(c)) return toast("房间号是 6 位数字"); join(c); } }, "加入"))]);
  }
}
