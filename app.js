import { createBackend, ROOMS } from "./backend.js";
import { SITE_NAME } from "./firebase-config.js";
import { h, toast, fmtTime } from "./util.js";
import { viewLore, viewEra } from "./view-lore.js";
import { viewGame } from "./view-game.js";
import { viewArena } from "./view-arena.js";
import { viewMinis } from "./view-minis.js";

const $view = document.getElementById("view");
let api;
let cleanup = null; // 离开页面时要做的清理
const ctx = () => ({ api, $view, setCleanup: (fn) => (cleanup = fn) });

// ---------- 顶栏 ----------
function renderWho() {
  const box = document.getElementById("who");
  box.replaceChildren();
  const u = api.user;
  if (u) {
    box.append(
      h("span", { class: "name", text: u.name + (u.isAdmin ? " · 站长" : "") }),
      h("button", { class: "btn small ghost", onclick: async () => { await api.signOut(); toast("已退出"); } }, "退出")
    );
  } else {
    box.append(h("a", { class: "btn small", href: "#login" }, "登录 / 注册"));
  }
}

// ---------- 首页 ----------
function viewHome() {
  $view.append(
    h("section", { class: "hero" },
      h("div", { class: "hero-cn", text: "弥斯迦" }),
      h("h1", { text: SITE_NAME }),
      h("p", { text: "造物主在孤独中起舞，时间与空间随之诞生。这里记录着古精灵的两个纪元、七位情灵、诸神与凡人交织的历史。" })
    ),
    h("div", { class: "cards" },
      h("a", { class: "card", href: "#lore" }, h("h3", { text: "百科" }), h("p", { text: "从宇宙之前到第二纪元，按时代一个个点进去，记事按年份排好。" })),
      h("a", { class: "card", href: "#game" }, h("h3", { text: "不死长夜" }), h("p", { text: "横版动作肉鸽：连斩、闪避、破魔斩，每夜三选一赐福，死了从头再来。打怪攒源晶。" })),
      h("a", { class: "card", href: "#arena" }, h("h3", { text: "竞技场" }), h("p", { text: "训练场练连招，和人机三局两胜，或者开房间邀请朋友实时对打。" })),
      h("a", { class: "card", href: "#mini" }, h("h3", { text: "小游戏" }), h("p", { text: "月下残影、源质蛇、星之书……随手玩一局。" })),
      h("a", { class: "card", href: "#chat" }, h("h3", { text: "聊天" }), h("p", { text: "酒馆闲聊、世界观讨论、游戏讨论，登录后就能说话。" }))
    ),
    h("footer", { class: "foot", text: `${SITE_NAME} · 弥斯迦世界观 · 原创设定，转载请注明` })
  );
}

// ---------- 登录 ----------
function viewLogin() {
  if (api.user) { location.hash = "#home"; return; }
  let mode = "in";
  const box = h("div", { class: "auth" });
  $view.append(box);
  function draw() {
    const email = h("input", { type: "email", autocomplete: "email", placeholder: "you@example.com" });
    const pw = h("input", { type: "password", autocomplete: mode === "in" ? "current-password" : "new-password", placeholder: "至少 6 位" });
    const name = h("input", { maxlength: "20", placeholder: "别人看到的名字" });
    const err = h("div", { class: "err" });
    const go = h("button", { class: "btn solid", type: "submit" }, mode === "in" ? "登录" : "注册");
    const form = h("form", { onsubmit: async (ev) => {
      ev.preventDefault(); err.textContent = ""; go.disabled = true;
      try {
        if (mode === "up") {
          if (!name.value.trim()) throw new Error("起个名字吧");
          await api.signUp(email.value.trim(), pw.value, name.value.trim());
          toast("注册成功，欢迎来到弥斯迦");
        } else {
          await api.signIn(email.value.trim(), pw.value);
          toast("欢迎回来");
        }
        location.hash = sessionStorage.getItem("afterLogin") || "#home";
        sessionStorage.removeItem("afterLogin");
      } catch (e) { err.textContent = api.errText(e); }
      go.disabled = false;
    } },
      mode === "up" ? h("label", { class: "field" }, "名字", name) : null,
      h("label", { class: "field" }, "邮箱", email),
      h("label", { class: "field" }, "密码", pw),
      err, go,
      mode === "in" ? h("button", { class: "link", type: "button", onclick: async () => {
        if (!email.value.trim()) { err.textContent = "先在上面填邮箱"; return; }
        try { await api.resetPassword(email.value.trim()); toast("重置密码的邮件已发出"); }
        catch (e) { err.textContent = api.errText(e); }
      } }, "忘记密码？") : null
    );
    box.replaceChildren(
      h("h2", { text: "进入弥斯迦" }),
      h("div", { class: "tabs" },
        h("button", { class: mode === "in" ? "on" : "", onclick: () => { mode = "in"; draw(); } }, "登录"),
        h("button", { class: mode === "up" ? "on" : "", onclick: () => { mode = "up"; draw(); } }, "注册")
      ),
      form
    );
  }
  draw();
}

function needLogin(where) {
  sessionStorage.setItem("afterLogin", where);
  return h("div", { class: "auth", style: "text-align:center" },
    h("h2", { text: "要先登录" }),
    h("p", { style: "color:var(--muted)", text: "登录之后才能聊天。" }),
    h("a", { class: "btn solid", href: "#login", style: "display:inline-block;margin-top:8px" }, "去登录 / 注册"));
}

// ---------- 聊天 ----------
let currentRoom = "tavern";
function viewChat() {
  if (!api.user) { $view.append(needLogin("#chat")); return; }
  let unsub = null;
  const msgs = h("div", { class: "msgs" });
  const input = h("input", { maxlength: "500", placeholder: "说点什么…", enterkeyhint: "send" });
  const sendBtn = h("button", { class: "btn solid" }, "发送");
  const rooms = h("div", { class: "rooms" });

  const send = async () => {
    const text = input.value.trim();
    if (!text) return;
    sendBtn.disabled = true;
    try { await api.send(currentRoom, text); input.value = ""; }
    catch (e) { toast(api.errText(e)); }
    sendBtn.disabled = false; input.focus();
  };
  sendBtn.addEventListener("click", send);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); } });

  function drawRooms() {
    rooms.replaceChildren(...ROOMS.map((r) =>
      h("button", { class: r.id === currentRoom ? "on" : "", onclick: () => { currentRoom = r.id; drawRooms(); join(); } }, "# " + r.name)));
  }
  function join() {
    unsub && unsub();
    msgs.replaceChildren(h("p", { class: "empty", text: "加载中…" }));
    unsub = api.subscribeRoom(currentRoom, (list) => {
      const atBottom = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;
      const me = api.user && api.user.uid;
      const admin = api.user && api.user.isAdmin;
      msgs.replaceChildren(...(list.length ? list.map((m) =>
        h("div", { class: "msg" + (m.uid === me ? " me" : "") },
          h("div", { class: "meta" },
            h("span", { text: m.name || "旅人" }), h("span", { text: fmtTime(m.time) }),
            admin ? h("button", { class: "del", onclick: async () => {
              try { await api.deleteMessage(currentRoom, m.id); } catch (e) { toast(api.errText(e)); }
            } }, "删除") : null),
          h("div", { class: "bubble", text: m.text }))
      ) : [h("p", { class: "empty", text: "还没有人说话，来当第一个吧" })]));
      if (atBottom || list.length < 3) msgs.scrollTop = msgs.scrollHeight;
    }, (err) => msgs.replaceChildren(h("p", { class: "empty", text: "读不到消息：" + err })));
    requestAnimationFrame(() => (msgs.scrollTop = msgs.scrollHeight));
  }

  $view.append(h("div", { class: "chat" }, rooms,
    h("div", { class: "chatbox" }, msgs, h("div", { class: "composer" }, input, sendBtn))));
  drawRooms(); join();
  cleanup = () => unsub && unsub();
}

// ---------- 路由 ----------
const routes = { "": viewHome, home: viewHome, lore: () => viewLore(ctx()), game: () => viewGame(ctx()), chat: viewChat, login: viewLogin };
function route() {
  cleanup && cleanup(); cleanup = null;
  document.querySelectorAll(".modal-back").forEach((m) => m.remove());
  const r = location.hash.replace(/^#\/?/, "");
  const top = r.startsWith("era-") ? "lore" : r.split("-")[0];
  document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.r === top));
  $view.replaceChildren();
  if (r.startsWith("era-")) viewEra(ctx(), r.slice(4));
  else if (r === "arena" || r.startsWith("arena-")) viewArena(ctx(), r.slice(6));
  else if (r === "mini" || r.startsWith("mini-")) viewMinis(ctx(), r.slice(5));
  else (routes[r] || viewHome)();
  window.scrollTo(0, 0);
}

(async function main() {
  document.getElementById("site-name").textContent = SITE_NAME;
  document.title = `${SITE_NAME} · 弥斯迦`;
  api = await createBackend();
  document.getElementById("demo-bar").hidden = api.mode !== "demo";
  let lastUid;
  api.onAuth((u) => {
    renderWho();
    const uid = u ? u.uid : null;
    if (uid !== lastUid) { lastUid = uid; const r = location.hash.replace(/^#\/?/, ""); if (r.startsWith("chat") || r.startsWith("login")) route(); }
  });
  window.addEventListener("hashchange", route);
  route();
})();
