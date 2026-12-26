/* 《剧情模式》页面：章节列表 → 一幕一幕地看（开场黑屏写年份 → 对话 → 横版关卡 → 对话）。
   剧本和关卡都是数据：story-data.js（目录、前两幕）、story-act3.js ~ story-act9.js（后面每一幕一个文件，点开才下载；9 是尾声）、story-levels.js（前两幕的关卡）、
   story-scenes.js / story-scenes2.js（背景和小人）、story-looks.js（剧情里的人长什么样）。
   进度：localStorage 的 msj_story = { ximeng: 看完第几幕, at: { ximeng: [第几幕, 第几段, 什么时候] }, who: 账号 }。
   登录了就跟账号走（账号存档里的 story 字段），一幕看完、退出时存一次；没登录只存在这台设备上。
   对玩家开不开放：switches.js 的 STORY_OPEN。看完第几幕，下一幕才打开；站长全部能看。中途退出，下次从退出的那一段接着看。 */
import { keyAction } from "./keybinds.js?v=1798305750";
import { sfx } from "./sfx.js?v=1798305750";
import { createGame } from "./game.js?v=1798305750";
import { h, toast } from "./util.js?v=1798305750";
import { touchControls } from "./controls.js?v=1798305750";
import { CAST, CHAPTERS, ACT_NUM } from "./story-data.js?v=1798305750";
import { drawScene, moveCast } from "./story-scenes.js?v=1798305750";
import "./story-scenes2.js?v=1798305750"; /* 第三幕以后的背景 */
import { LEVELS, storyHero } from "./story-levels.js?v=1798305750";
import { STORY_OPEN } from "./switches.js?v=1798305750";

const touch = () => "ontouchstart" in window || navigator.maxTouchPoints > 0;
const loadProg = () => { try { return JSON.parse(localStorage.getItem("msj_story") || "{}") || {}; } catch (_) { return {}; } };
const saveProg = (p) => { try { localStorage.setItem("msj_story", JSON.stringify(p)); } catch (_) {} };
const playable = (act) => !act.locked && !!(act.load || (act.scenes && act.scenes.length));
const numOf = (act) => act.label || ACT_NUM[act.id] || `第${act.id}幕`;
/* 后面几幕的剧本和关卡放在自己的文件里，点开才下载 */
async function openAct(act) {
  if (act.load && !act.scenes) { const m = await act.load(); Object.assign(LEVELS, m.levels || {}); act.scenes = m.scenes; }
  return act.scenes;
}

/* ---------- 进度跟着账号走 ---------- */
const isNum = (v) => Number.isFinite(v) && v > 0;
/* 两份进度合成一份：看完的幕取多的，接着看的位置取新的 */
function mix(a, b) {
  const out = {}, at = {};
  for (const ch of CHAPTERS) {
    out[ch.id] = Math.max(isNum(a[ch.id]) ? a[ch.id] : 0, isNum(b[ch.id]) ? b[ch.id] : 0);
    const x = a.at && a.at[ch.id], y = b.at && b.at[ch.id], n = !Array.isArray(x) ? y : !Array.isArray(y) ? x : (y[2] || 0) > (x[2] || 0) ? y : x;
    if (Array.isArray(n)) at[ch.id] = n.slice(0, 3).map((v) => Math.max(0, Math.round(+v) || 0));
  }
  return { ...out, at };
}
/* 打开页面时：把账号里的进度拿下来。这台设备上的进度是别人的（换了号），就不合进来 */
async function pullProg(api) {
  const uid = api.user && api.user.uid; if (!uid) return false;
  const p = await api.getPlayer(); if (!api.user || api.user.uid !== uid) return false;
  const loc = loadProg(), mine = !loc.who || loc.who === uid, was = JSON.stringify(loc);
  saveProg({ ...mix(mine ? loc : {}, (p && p.story) || {}), who: uid });
  return JSON.stringify(loadProg()) !== was;
}
async function pushProg(api) {
  const uid = api.user && api.user.uid; if (!uid) return;
  try {
    const p = (await api.getPlayer()) || { crystals: 0, owned: ["lenie"] }, loc = loadProg(); if (!api.user || api.user.uid !== uid || (loc.who && loc.who !== uid)) return;
    const story = mix(loc, p.story || {}); if (JSON.stringify(story) === JSON.stringify(p.story || {})) return;
    await api.savePlayer({ ...p, story });
  } catch (_) { /* 没网：这台设备上有一份，下次再存 */ }
}

export function viewStory({ api, $view, setCleanup }) {
  const isAdmin = () => !!(api.user && api.user.isAdmin);
  if (!STORY_OPEN && !isAdmin()) return;
  let run = null; /* 正在看的那一幕 */
  const wrap = h("div", { class: "story-page" }); $view.append(wrap);

  /* ---------- 外层：章节、幕 ---------- */
  /* 每一幕的小图：就是剧情里的画面，画一张定格的 */
  function picture(act, W = 260, H = 146) {
    const cv = h("canvas", { class: "sa-pic", "aria-hidden": "true" }), dpr = Math.min(window.devicePixelRatio || 1, 2), P = act.pic; if (!P) return cv;
    cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    try { drawScene(c, W, H, P.t || 3, { bg: P.bg, cast: moveCast([], P.cast || [], CAST, true), who: null, dt: 0, still: true, fx: { crackT: -1, collapseT: -1, ...(P.fx || {}) } }, CAST); } catch (_) {}
    return cv;
  }
  function drawList() {
    const prog = loadProg();
    wrap.replaceChildren(
      h("section", { class: "story-hero" },
        h("div", { class: "gi-kicker", text: "剧情模式" }),
        h("h1", { text: "剧情" }),
        h("p", { text: "每一章跟着一个人走。一幕一段年代：先交代是哪一年、在哪里，再看他们之间发生的事，中间有一段要你自己跑、自己躲。" })),
      ...CHAPTERS.map((ch) => {
        const done = prog[ch.id] || 0, at = prog.at && prog.at[ch.id], can = ch.acts.filter(playable);
        const openTo = (act) => playable(act) && (isAdmin() || act.id <= done + 1);
        const half = at && at[1] > 0 && ch.acts.find((a) => a.id === at[0] && openTo(a)); /* 上次看到一半的那一幕 */
        const nextAct = half || can.find((a) => a.id > done && openTo(a));
        return h("section", { class: "story-ch card" },
          h("div", { class: "sc-head" },
            h("div", {}, h("div", { class: "sc-era", text: ch.era }), h("h2", { text: `${ch.name} · ${ch.title}` })),
            h("span", { class: "sc-count", text: `${can.filter((a) => a.id <= done).length} / ${ch.acts.length} 幕` })),
          h("p", { class: "sc-desc", text: ch.desc }),
          nextAct ? h("button", { class: "btn solid sc-go", onclick: () => pickAct(ch, nextAct, !!half) }, `${half ? "接着看" : done ? "下一幕" : "从头开始"} · ${numOf(nextAct)}「${nextAct.name}」`) : null,
          h("ol", { class: "sc-acts" }, ch.acts.map((act) => {
            const ready = playable(act), open = openTo(act), seen = act.id <= done, mid = half === act;
            const go = open ? () => pickAct(ch, act) : null;
            return h("li", { class: "sc-act" + (open ? " open" : "") + (seen ? " seen" : "") + (mid ? " mid" : ""), onclick: go, onkeydown: open ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } } : null, role: open ? "button" : null, tabindex: open ? "0" : null },
              picture(act),
              h("div", { class: "sa-txt" },
                h("span", { class: "sa-num", text: numOf(act) }),
                h("span", { class: "sa-name", text: act.name }),
                h("span", { class: "sa-year", text: act.year })),
              h("span", { class: "sa-state", text: !ready ? "未完待续" : mid ? "看到一半" : seen ? "重看" : open ? "开始 ›" : "先看完上一幕" }));
          })));
      }));
  }
  /* 点开一幕：上次看到一半的，问一下接着看还是从头看 */
  function pickAct(ch, act, straight) {
    const at = (loadProg().at || {})[ch.id], idx = at && at[0] === act.id ? at[1] : 0;
    if (!idx) return startAct(ch, act, 0);
    if (straight) return startAct(ch, act, idx);
    const box = h("div", { class: "story-ask", onclick: (e) => { if (e.target === box) box.remove(); } },
      h("div", { class: "story-ask-in card" },
        h("h3", { text: `${numOf(act)} · ${act.name}` }), h("p", { class: "muted", text: "上次看到一半。" }),
        h("div", { class: "ov-btns" },
          h("button", { class: "btn solid", onclick: () => { box.remove(); startAct(ch, act, idx); } }, "接着看"),
          h("button", { class: "btn", onclick: () => { box.remove(); startAct(ch, act, 0); } }, "从头看"),
          h("button", { class: "btn ghost", onclick: () => box.remove() }, "取消"))));
    wrap.append(box);
  }

  /* ---------- 里层：全屏看一幕 ---------- */
  let opening = false;
  async function startAct(ch, act, from = 0) {
    if (opening) return; opening = true;
    let scenes = null;
    try { scenes = await openAct(act); } catch (_) { toast("这一幕没加载出来，再点一次试试"); }
    opening = false;
    if (!scenes || !wrap.isConnected) return;
    closeRun(); playAct(ch, act, clampIdx(from, scenes.length));
  }
  const clampIdx = (i, n) => (Number.isInteger(i) && i > 0 && i < n ? i : 0);
  function playAct(ch, act, from) {
    const fs = h("div", { class: "fs-game story-fs" + (touch() ? " touch" : "") });
    const canvas = h("canvas", { class: "story-cv" });
    const card = h("div", { class: "story-card", hidden: true });
    const nameEl = h("div", { class: "sd-name" }), textEl = h("div", { class: "sd-text" }), moreEl = h("span", { class: "sd-more", text: "▼" });
    const box = h("div", { class: "story-dlg", hidden: true }, nameEl, textEl, moreEl);
    const autoBtn = h("button", { class: "st-btn", onclick: (e) => { e.stopPropagation(); R.auto = !R.auto; autoBtn.classList.toggle("on", R.auto); kick(); } }, "自动");
    const tools = h("div", { class: "story-tools" },
      h("button", { class: "st-btn", onclick: (e) => { e.stopPropagation(); showLog(); } }, "记录"),
      autoBtn,
      h("button", { class: "st-btn", onclick: (e) => { e.stopPropagation(); skipScene(); } }, "跳过"));
    const pauseBtn = h("button", { class: "pause-btn", "aria-label": "暂停", onclick: (e) => { e.stopPropagation(); pause(); } }, "❚❚");
    const overlay = h("div", { class: "overlay", hidden: true });
    const holdEl = h("div", { class: "story-hold", hidden: true });
    const tapZone = h("div", { class: "story-tap", onclick: () => tap() });
    fs.append(canvas, tapZone, card, holdEl, box, tools, pauseBtn, overlay);
    document.body.append(fs); document.body.classList.add("no-scroll");

    const R = run = { fs, ch, act, idx: from - 1, auto: false, log: [], raf: 0, game: null, pad: null, timer: 0, mem: {}, dead: false };
    const c2d = canvas.getContext("2d");
    let W = 0, H = 0;
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2); if (!r.width) return;
      W = Math.max(320, r.width); H = Math.max(300, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const ro = new ResizeObserver(fit); ro.observe(canvas); fit();

    /* 对话场景的画面状态 */
    const V = { bg: "temple", list: [], cast: [], who: null, typing: false, fx: {}, t: 0, dt: 0, on: false, dim: 0 };
    let last = performance.now();
    function loop(now) {
      R.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (R.paused || !V.on) return;
      V.t += dt; V.dt = dt;
      const fx = V.fx;
      if (fx.shakeT > 0) fx.shakeT -= dt;
      if (fx.flashT > 0) fx.flashT -= dt * 1.5;
      if (fx.crackT >= 0) fx.crackT += dt;
      if (fx.collapseT >= 0) fx.collapseT += dt;
      if (V.dim > 0) V.dim = Math.max(0, V.dim - dt * 2.4);
      if (hold) holdTick(dt);
      V.typing = typing;
      drawScene(c2d, W, H, V.t, V, CAST);
      if (V.dim > 0) { c2d.fillStyle = `rgba(5,4,9,${V.dim})`; c2d.fillRect(0, 0, W, H); } /* 换场：从黑里亮起来 */
      typeTick(dt);
    }
    R.raf = requestAnimationFrame(loop);

    /* ---------- 一句一句 ---------- */
    let full = "", shown = 0, typing = false, lines = [], li = -1, scene = null, hold = null;
    function setText(s) { full = s; shown = 0; typing = true; textEl.textContent = ""; moreEl.hidden = true; }
    function typeTick(dt) {
      if (!typing) return;
      const was = Math.floor(shown);
      shown = Math.min(full.length, shown + dt * 34);
      textEl.textContent = full.slice(0, Math.floor(shown));
      if (Math.floor(shown) > was && /[^\s，。、！？…—“”「」：；,.!?]/.test(full[Math.floor(shown) - 1] || "")) sfx.type(); /* 打字的轻声 */
      if (shown >= full.length) { typing = false; moreEl.hidden = false; kick(); }
    }
    function finishType() { typing = false; shown = full.length; textEl.textContent = full; moreEl.hidden = false; }
    /* 自动播放：打完字停一会儿就下一句 */
    function kick() {
      clearTimeout(R.timer);
      if (!R.auto || R.paused || typing) return;
      if (scene && (scene.type === "talk" || scene.type === "card")) R.timer = setTimeout(() => { if (!R.paused && !typing) tap(); }, scene.type === "card" ? 2200 : 1100 + full.length * 60);
    }
    function applyFx(name) {
      if (!name) return;
      const fx = V.fx;
      for (const f of String(name).split(/\s+/)) {
        if (f[0] === "+") fx[f.slice(1)] = V.t; /* 背景自己用的开关：记下是什么时候打开的（门开了、火着了……） */
        else if (f[0] === "-") delete fx[f.slice(1)];
        else if (f === "shake") { fx.shakeT = 0.5; sfx.rumble(0.5); }
        else if (f === "quake") { fx.quake = true; sfx.rumble(1.6); }
        else if (f === "calm") fx.quake = false;
        else if (f === "crack") { fx.crackT = 0; fx.shakeT = 0.6; sfx.crack(); }
        else if (f === "collapse") { fx.collapseT = 0; fx.quake = true; setTimeout(() => { V.fx.quake = false; }, 2600); sfx.crack(); sfx.rumble(2.6); }
        else if (f === "flash") { fx.flashT = 1; sfx.flash(); }
        else if (f === "laugh") { fx.laugh = V.t; sfx.joy("laugh"); } /* 喜灵大笑：一圈一圈金色的光 */
        else if (f === "dark") V.dim = 1; /* 暗一下再亮起来（过了一阵子） */
        else if (f.startsWith("sfx:")) { const [, k, a, b] = f.split(":"); if (sfx[k]) sfx[k](a, b); }
      }
    }
    /* 换站位。cast：整组换；set：只改写到的人（null = 走了，"vanish" = 一下子不见了，{ as: "xxx" } = 换一身打扮） */
    const kin = (id) => (CAST[id] && CAST[id].same) || id;
    function place(ln, cut) {
      if (ln.cast) V.list = ln.cast.map((c) => ({ ...c }));
      if (ln.set) for (const [id, v] of Object.entries(ln.set)) {
        const i = V.list.findIndex((c) => c.id === id || kin(c.id) === kin(id));
        if (v == null || v === "vanish") { if (i >= 0) { if (v) for (const c of V.cast) if (kin(c.id) === kin(id)) c.vanish = true; V.list.splice(i, 1); } continue; }
        const { as, ...rest } = v;
        if (i >= 0) Object.assign(V.list[i], rest, as ? { id: as } : {}); /* 写 ximeng 就是说西蒙这个人，穿着什么不变；换衣服要写 as */ else V.list.push({ id: as || id, x: 0.5, face: 1, ...rest });
      }
      if (ln.cast || ln.set || cut) V.cast = moveCast(cut ? [] : V.cast, V.list, CAST, cut);
    }
    function showLine(ln, first) {
      if (ln.bg && ln.bg !== V.bg) { V.bg = ln.bg; V.fx = { crackT: -1, collapseT: -1 }; V.dim = 1; place(ln, true); } else place(ln, !!first);
      applyFx(ln.fx);
      if (ln.note) {
        V.who = null; box.classList.add("note"); nameEl.textContent = ""; nameEl.hidden = true;
        setText(ln.note); R.log.push({ note: ln.note });
      } else {
        const def = CAST[ln.who] || { name: ln.who };
        V.who = ln.who; box.classList.remove("note"); nameEl.hidden = false;
        nameEl.replaceChildren(...[h("b", { text: ln.name || def.name }), ln.mood ? h("i", { text: `（${ln.mood}）` }) : null].filter(Boolean)); /* replaceChildren 会把 null 当成文字 "null" 显示，先去掉 */
        setText(ln.text); R.log.push({ who: ln.name || def.name, mood: ln.mood, text: ln.text });
      }
    }

    /* ---------- 场景 ---------- */
    /* 记住看到第几段：下次从这里接着看 */
    function mark(idx) {
      const p = loadProg(); p.at = { ...(p.at || {}) };
      if (idx > 0) p.at[ch.id] = [act.id, idx, Date.now()]; else if (p.at[ch.id] && p.at[ch.id][0] === act.id) p.at[ch.id] = [act.id, 0, Date.now()];
      if (api.user) p.who = api.user.uid; saveProg(p);
    }
    function next() {
      clearTimeout(R.timer);
      R.idx++;
      scene = act.scenes[R.idx]; hold = null; V.draw = null;
      if (!scene) return actEnd();
      mark(R.idx);
      card.hidden = true; box.hidden = true; holdEl.hidden = true; V.on = false; tools.hidden = false; tapZone.hidden = false; canvas.hidden = false;
      if (scene.type === "card") return playCard(scene);
      if (scene.type === "talk") return playTalk(scene);
      if (scene.type === "level") return playLevel(scene);
      if (scene.type === "hold") return playHold(scene);
      next(); /* 还没做的场景类型先跳过 */
    }
    function playCard(sc) {
      canvas.hidden = true;
      card.classList.toggle("fire", !!sc.fire);
      lines = sc.lines || []; li = 0;
      card.replaceChildren(...[sc.title ? h("div", { class: "sc-title", text: sc.title }) : null].filter(Boolean), ...lines.map((t, i) => h("p", { text: t, style: `animation-delay:${(sc.title ? 0.7 : 0.2) + i * 1.1}s` })));
      card.hidden = false; card.classList.remove("all"); void card.offsetWidth;
      if (sc.title) R.log.push({ note: sc.title });
      for (const t of lines) R.log.push({ note: t });
      full = ""; typing = false;
      R.cardT = performance.now(); R.cardDur = ((sc.title ? 0.7 : 0.2) + lines.length * 1.1) * 1000;
      kick();
    }
    function stage(sc) { V.bg = sc.bg || "temple"; V.fx = { crackT: -1, collapseT: -1 }; V.t = 0; V.who = null; V.dim = 1; V.on = true; V.draw = sc.draw ? (...a) => sc.draw(...a, V, hold) : null; applyFx(sc.fx); fit(); }
    function playTalk(sc) {
      stage(sc); box.hidden = false;
      V.list = (sc.cast || []).map((c) => ({ ...c })); lines = sc.lines || []; li = 0;
      if (!lines.length) { place({}, true); return next(); }
      showLine(lines[0], true);
    }
    function tap() {
      if (R.paused || !scene) return;
      if (scene.type === "card") {
        if (performance.now() - R.cardT < R.cardDur && !card.classList.contains("all")) { card.classList.add("all"); R.cardT = 0; kick(); return; }
        return next();
      }
      if (scene.type !== "talk") return;
      if (typing) { finishType(); kick(); return; }
      li++;
      if (li >= lines.length) return next();
      showLine(lines[li]);
    }
    function skipScene() {
      if (!scene || scene.type === "level") return;
      if (scene.type === "talk") for (let i = li + 1; i < lines.length; i++) { const ln = lines[i]; R.log.push(ln.note ? { note: ln.note } : { who: ln.name || (CAST[ln.who] || {}).name, mood: ln.mood, text: ln.text }); }
      next();
    }

    /* ---------- 按住不放的一段（拉弓）：按住时一句一句想起来，全想完了才松得了手 ---------- */
    function playHold(sc) {
      stage(sc); V.list = (sc.cast || []).map((c) => ({ ...c })); place({}, true);
      hold = { k: 0, n: 0, down: false, done: false, fired: 0, tip: sc.tip || "按住" };
      const beats = h("div", { class: "sh-beats" }), tip = h("div", { class: "sh-tip", text: hold.tip }), bar = h("i");
      holdEl.replaceChildren(beats, h("div", { class: "sh-foot" }, tip, h("div", { class: "sh-bar" }, bar))); holdEl.hidden = false;
      hold.beats = beats; hold.tipEl = tip; hold.bar = bar;
    }
    function holdSet(on) {
      if (!hold || R.paused || hold.fired) return;
      if (on === hold.down) return; hold.down = on;
      if (on) { if (scene.beat) applyFx(scene.beat); else sfx.aim(); return; }
      if (hold.done) { hold.fired = 0.0001; hold.tipEl.textContent = ""; if (scene.done) applyFx(scene.done); else sfx.shoot("ximeng", "arrow"); return; }
      hold.tipEl.textContent = scene.early || "手在抖。再来一次。"; R.log.push({ note: hold.tipEl.textContent });
    }
    function holdTick(dt) {
      const sc = scene, ls = sc.lines || [], each = sc.each || 1.7;
      if (hold.fired) { hold.fired += dt; if (hold.fired > (sc.after || 1.6)) { hold = null; next(); } return; }
      if (hold.down && !hold.done) {
        hold.k = Math.min(1, hold.k + dt / (each * (ls.length + 0.6)));
        hold.tipEl.textContent = sc.keep || "别松手";
        const n = Math.min(ls.length, Math.floor(hold.k * (ls.length + 0.6) + 0.35));
        while (hold.n < n) { const t = ls[hold.n++]; hold.beats.append(h("p", { text: t })); R.log.push({ note: t }); if (sc.beat) applyFx(sc.beat); while (hold.beats.children.length > 4) hold.beats.firstChild.remove(); }
        if (hold.k >= 1) { hold.done = true; hold.tipEl.textContent = sc.release || "松手"; hold.tipEl.classList.add("on"); sfx.count(); }
      } else if (!hold.down && !hold.done) hold.k = Math.max(0, hold.k - dt * 0.12);
      hold.bar.style.width = hold.k * 100 + "%";
    }
    tapZone.addEventListener("pointerdown", (e) => { if (hold) { e.preventDefault(); try { tapZone.setPointerCapture(e.pointerId); } catch (_) {} holdSet(true); } });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) tapZone.addEventListener(n, () => holdSet(false));
    tapZone.addEventListener("contextmenu", (e) => e.preventDefault());
    R.holdKey = (on) => { if (hold) { holdSet(on); return true; } return false; };

    /* ---------- 关卡 ---------- */
    function playLevel(sc) {
      const make = LEVELS[sc.id]; if (!make) return next();
      V.on = false; tools.hidden = true; tapZone.hidden = true; canvas.hidden = true;
      const lvCanvas = h("canvas", { class: "story-lv" });
      const hero = storyHero(CAST[sc.hero || "ximengRobe"], sc.hp || 60, sc.speed, sc);
      R.mem = {};
      const level = make(R.mem); let fails = 0;
      level.hero = hero; /* 关卡里可以改主角的样子（尾声：西蒙一路长大） */
      level.onCine = (on) => fs.classList.toggle("cine", !!on); /* 关卡里放一段画面的时候，把按键收起来（尾声坐上椅子以后） */
      R.level = level;
      const pad = touchControls((a, d) => R.game && R.game.press(a, d), { unarmed: !sc.armed, ranged: !!sc.armed, noUlt: true, char: hero, tip: sc.tip || (sc.armed ? "点「攻」射箭，自动瞄准；拖着「攻」自己瞄 · 按住 = 往后跳着射" : "摇杆左右走 · 上推或按「跳」跳，空中再跳一次 · 「冲」冲刺") });
      fs.insertBefore(lvCanvas, overlay); fs.insertBefore(pad, overlay);
      R.lvCanvas = lvCanvas; R.pad = pad;
      R.game = createGame(lvCanvas, hero, {
        level, bottomSpace: touch() ? 170 : 0,
        onLevelEnd: ({ won, why }) => {
          if (R.dead) return;
          if (won) { endLevel(); next(); return; }
          fails++;
          show(why || "失败了", [R.mem.cp ? "从上次记下的位置重来。" : "从头再来。"], [
            h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; R.game.start(); } }, "再试一次"),
            fails >= 3 ? h("button", { class: "btn", onclick: () => { overlay.hidden = true; endLevel(); next(); } }, "跳过这一关") : null, /* 卡关三次：可以先看后面的 */
            h("button", { class: "btn ghost", onclick: () => exitRun() }, "退出")]);
        }
      });
      requestAnimationFrame(() => { if (!R.dead && R.game) show(sc.name || act.name, [sc.intro || "", sc.how || ""], [
        h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; R.game.start(); } }, "开始")]); });
    }
    function endLevel() {
      fs.classList.remove("cine");
      if (R.game) { R.game.destroy(); R.game = null; }
      if (R.pad) { R.pad.remove(); R.pad = null; }
      if (R.lvCanvas) { R.lvCanvas.remove(); R.lvCanvas = null; }
    }

    /* ---------- 结束、暂停、记录 ---------- */
    function actEnd() {
      const prog = loadProg(), nxt = ch.acts.find((a) => a.id === act.id + 1);
      if ((prog[ch.id] || 0) < act.id) prog[ch.id] = act.id;
      prog.at = { ...(prog.at || {}) }; if (prog.at[ch.id] && prog.at[ch.id][0] === act.id) prog.at[ch.id] = [act.id, 0, Date.now()]; /* 看完了：不用再接着看 */
      saveProg(prog); pushProg(api);
      card.hidden = true; box.hidden = true; holdEl.hidden = true; V.on = false; tools.hidden = true; tapZone.hidden = true;
      show(`${numOf(act)} · ${act.name}`, [nxt ? "这一幕结束了。" : `${ch.name}的这一章结束了。`], [
        nxt && playable(nxt) ? h("button", { class: "btn solid", onclick: () => startAct(ch, nxt) }, `${nxt.label ? "" : "下一幕："}${nxt.label ? nxt.label + "：" : ""}${nxt.name}`) : null,
        nxt && !playable(nxt) ? h("p", { class: "muted", text: `下一幕「${nxt.name}」未完待续。` }) : null,
        h("button", { class: nxt && playable(nxt) ? "btn" : "btn solid", onclick: () => exitRun() }, "返回目录")]);
      if (nxt && playable(nxt) && nxt.pic) overlay.insertBefore(picture(nxt), overlay.querySelector(".ov-btns"));
    }
    function show(title, ls, buttons) {
      overlay.replaceChildren(h("h2", { text: title }), ...ls.filter(Boolean).map((t) => h("p", { text: t })), h("div", { class: "ov-btns" }, buttons));
      overlay.hidden = false;
    }
    const resume = () => { overlay.hidden = true; R.paused = false; R.game && R.game.setPaused(false); last = performance.now(); kick(); };
    function pause() {
      if (!overlay.hidden) return;
      if (hold) hold.down = false;
      R.paused = true; clearTimeout(R.timer); R.game && R.game.setPaused(true);
      show("暂停", [`${ch.name} · ${numOf(act)} · ${act.name}`, scene && scene.type === "level" ? scene.how || scene.intro || "" : ""], [
        h("button", { class: "btn solid", onclick: resume }, "继续"),
        scene && scene.type === "level" ? h("button", { class: "btn", onclick: () => { overlay.hidden = true; R.paused = false; const i = R.idx; endLevel(); R.idx = i - 1; next(); } }, "重来这一关") : null,
        h("button", { class: "btn", onclick: () => startAct(ch, act, 0) }, "从这一幕开头看"),
        isAdmin() ? h("button", { class: "btn", onclick: () => showJump() }, "跳转（站长）") : null,
        h("button", { class: "btn ghost", onclick: () => exitRun() }, "退出")]);
    }
    /* 站长跳转：跳到这一幕的任何一段；在关卡里还能跳到关卡里的任何位置 */
    function showJump() {
      const cut = (t, n = 18) => (t || "").length > n ? t.slice(0, n) + "…" : (t || "");
      const sceneName = (sc) => sc.type === "card" ? "黑屏：" + cut(sc.title || (sc.lines || [])[0]) : sc.type === "talk" ? "对话：" + cut(((sc.lines || []).find((l) => l.text) || {}).text) : sc.type === "level" ? "关卡：" + cut(sc.intro || sc.id) : sc.type === "hold" ? "按住：" + cut((sc.lines || [])[0]) : sc.type;
      const items = [];
      const L = scene && scene.type === "level" && R.game ? R.level : null;
      if (L) {
        items.push(h("p", { class: "lg-note", text: "这一关里跳到：" }));
        const pts = L.points || [0, 0.25, 0.5, 0.75, 0.92].map((k) => ({ name: Math.round(k * 100) + "%", x: (L.startX || 100) + k * ((L.length || 3000) - (L.startX || 100)) }));
        for (const pt of pts) items.push(h("button", { class: "btn sj-btn", onclick: () => {
          if (L.jump) L.jump(pt); else if (L._env) { L._env.P.x = pt.x; L._env.P.vx = 0; }
          resume();
        } }, cut(pt.name, 24)));
        items.push(h("p", { class: "lg-note", text: "跳到这一幕的别的段落：" }));
      }
      act.scenes.forEach((sc, i) => items.push(h("button", { class: "btn sj-btn" + (i === R.idx ? " on" : ""), onclick: () => {
        overlay.hidden = true; R.paused = false; clearTimeout(R.timer); endLevel(); R.idx = i - 1; next();
      } }, `${i + 1}. ${sceneName(sc)}`)));
      const list = h("div", { class: "story-log story-jump" }, items);
      overlay.replaceChildren(h("h2", { text: "跳到哪里" }), list, h("div", { class: "ov-btns" }, h("button", { class: "btn solid", onclick: resume }, "回去")));
      overlay.hidden = false;
    }
    function showLog() {
      if (!overlay.hidden) return;
      if (hold) hold.down = false;
      R.paused = true; clearTimeout(R.timer);
      const list = h("div", { class: "story-log" }, R.log.map((l) => l.note ? h("p", { class: "lg-note", text: l.note }) : h("p", {}, h("b", { text: l.who }), l.mood ? h("i", { text: `（${l.mood}）` }) : null, h("span", { text: l.text }))));
      overlay.replaceChildren(h("h2", { text: "记录" }), list, h("div", { class: "ov-btns" }, h("button", { class: "btn solid", onclick: resume }, "回去")));
      overlay.hidden = false;
      requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
    }
    R.pause = pause;
    R.close = () => { R.dead = true; clearTimeout(R.timer); cancelAnimationFrame(R.raf); ro.disconnect(); endLevel(); fs.remove(); };
    next();
  }
  function closeRun() {
    if (run) { run.close(); run = null; }
    document.body.classList.remove("no-scroll");
  }
  function exitRun() { closeRun(); pushProg(api); drawList(); window.scrollTo(0, 0); }

  /* 切到别的应用 / 按 Esc、P 自动暂停；对话时空格、回车 = 下一句（拉弓那一段是按住） */
  const onVis = () => { if (document.hidden && run && run.pause) run.pause(); };
  const onKey = (e) => {
    if (!run) return;
    if (keyAction(e.code) === "pause") { e.preventDefault(); run.pause(); return; }
    if ((e.code === "Space" || e.code === "Enter") && !run.game && run.fs.querySelector(".overlay").hidden) { e.preventDefault(); if (run.holdKey(true)) return; if (!e.repeat) run.fs.querySelector(".story-tap").click(); }
  };
  const onKeyUp = (e) => { if (run && (e.code === "Space" || e.code === "Enter")) run.holdKey(false); };
  document.addEventListener("visibilitychange", onVis); addEventListener("keydown", onKey); addEventListener("keyup", onKeyUp);
  setCleanup(() => { const was = !!run; closeRun(); if (was) pushProg(api); document.removeEventListener("visibilitychange", onVis); removeEventListener("keydown", onKey); removeEventListener("keyup", onKeyUp); });
  drawList();
  pullProg(api).then((changed) => { if (changed && !run && wrap.isConnected) drawList(); }).catch(() => {});
}
