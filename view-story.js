/* 《剧情模式》页面：章节列表 → 一幕一幕地看（开场黑屏写年份 → 对话 → 横版关卡 → 对话）。
   剧本和关卡都是数据：story-data.js（剧本）、story-levels.js（关卡）、story-scenes.js（背景和小人）。
   进度存在这台设备上（localStorage 的 msj_story）：看完第几幕，下一幕才打开；站长全部能看。 */
import { keyAction } from "./keybinds.js?v=1797456212";
import { sfx } from "./sfx.js?v=1797456212";
import { createGame } from "./game.js?v=1797456212";
import { h } from "./util.js?v=1797456212";
import { touchControls } from "./controls.js?v=1797456212";
import { CAST, CHAPTERS, ACT_NUM } from "./story-data.js?v=1797456212";
import { drawScene } from "./story-scenes.js?v=1797456212";
import { LEVELS, storyHero } from "./story-levels.js?v=1797456212";

const touch = () => "ontouchstart" in window || navigator.maxTouchPoints > 0;
const loadProg = () => { try { return JSON.parse(localStorage.getItem("msj_story") || "{}") || {}; } catch (_) { return {}; } };
const saveProg = (p) => { try { localStorage.setItem("msj_story", JSON.stringify(p)); } catch (_) {} };
const playable = (act) => !!(act.scenes && act.scenes.length && !act.locked);

export function viewStory({ api, $view, setCleanup }) {
  const isAdmin = () => !!(api.user && api.user.isAdmin);
  if (!isAdmin()) return;
  let run = null; /* 正在看的那一幕 */
  const wrap = h("div", { class: "story-page" }); $view.append(wrap);

  /* ---------- 外层：章节、幕 ---------- */
  function drawList() {
    const prog = loadProg();
    wrap.replaceChildren(
      h("section", { class: "story-hero" },
        h("div", { class: "gi-kicker", text: "剧情模式" }),
        h("h1", { text: "剧情" }),
        h("p", { text: "每一章跟着一个人走。一幕一段年代：先交代是哪一年、在哪里，再看他们之间发生的事，中间有一段要你自己跑、自己躲。" })),
      ...CHAPTERS.map((ch) => {
        const done = prog[ch.id] || 0;
        return h("section", { class: "story-ch card" },
          h("div", { class: "sc-head" },
            h("div", {}, h("div", { class: "sc-era", text: ch.era }), h("h2", { text: `${ch.name} · ${ch.title}` })),
            h("span", { class: "sc-count", text: `${Math.min(done, ch.acts.filter(playable).length)} / ${ch.acts.length} 幕` })),
          h("p", { class: "sc-desc", text: ch.desc }),
          h("ol", { class: "sc-acts" }, ch.acts.map((act) => {
            const ready = playable(act), open = ready && (isAdmin() || act.id <= done + 1), seen = act.id <= done;
            return h("li", { class: "sc-act" + (open ? " open" : "") + (seen ? " seen" : ""), onclick: open ? () => startAct(ch, act) : null, role: open ? "button" : null, tabindex: open ? "0" : null },
              h("span", { class: "sa-num", text: act.label || ACT_NUM[act.id] || `第${act.id}幕` }),
              h("span", { class: "sa-name", text: act.name }),
              h("span", { class: "sa-year", text: act.year }),
              h("span", { class: "sa-state", text: !ready ? "未完待续" : seen ? "重看" : open ? "开始 ›" : "先看完上一幕" }));
          })));
      }));
  }

  /* ---------- 里层：全屏看一幕 ---------- */
  function startAct(ch, act) {
    closeRun();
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
    const tapZone = h("div", { class: "story-tap", onclick: () => tap() });
    fs.append(canvas, tapZone, card, box, tools, pauseBtn, overlay);
    document.body.append(fs); document.body.classList.add("no-scroll");

    const R = run = { fs, ch, act, idx: -1, auto: false, log: [], raf: 0, game: null, pad: null, timer: 0, mem: {}, dead: false };
    const c2d = canvas.getContext("2d");
    let W = 0, H = 0;
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(320, r.width); H = Math.max(300, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const ro = new ResizeObserver(fit); ro.observe(canvas); fit();

    /* 对话场景的画面状态 */
    const V = { bg: "temple", cast: [], who: null, fx: {}, rigs: [], t: 0, on: false };
    let last = performance.now();
    function loop(now) {
      R.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (R.paused || !V.on) return;
      V.t += dt;
      const fx = V.fx;
      if (fx.shakeT > 0) fx.shakeT -= dt;
      if (fx.flashT > 0) fx.flashT -= dt * 1.5;
      if (fx.crackT >= 0) fx.crackT += dt;
      if (fx.collapseT >= 0) fx.collapseT += dt;
      drawScene(c2d, W, H, V.t, V, CAST);
      typeTick(dt);
    }
    R.raf = requestAnimationFrame(loop);

    /* ---------- 一句一句 ---------- */
    let full = "", shown = 0, typing = false, lines = [], li = -1, scene = null;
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
        if (f === "shake") { fx.shakeT = 0.5; sfx.rumble(0.5); }
        else if (f === "quake") { fx.quake = true; sfx.rumble(1.6); }
        else if (f === "calm") fx.quake = false;
        else if (f === "crack") { fx.crackT = 0; fx.shakeT = 0.6; sfx.crack(); }
        else if (f === "collapse") { fx.collapseT = 0; fx.quake = true; setTimeout(() => { V.fx.quake = false; }, 2600); sfx.crack(); sfx.rumble(2.6); }
        else if (f === "flash") { fx.flashT = 1; sfx.flash(); }
      }
    }
    function setCast(cast) { V.cast = cast.map((c) => ({ ...c })); V.rigs = cast.map(() => ({})); }
    function showLine(ln) {
      if (ln.bg) V.bg = ln.bg;
      if (ln.cast) setCast(ln.cast);
      applyFx(ln.fx);
      if (ln.note) {
        V.who = null; box.classList.add("note"); nameEl.textContent = ""; nameEl.hidden = true;
        setText(ln.note); R.log.push({ note: ln.note });
      } else {
        const def = CAST[ln.who] || { name: ln.who };
        V.who = ln.who; box.classList.remove("note"); nameEl.hidden = false;
        nameEl.replaceChildren(...[h("b", { text: def.name }), ln.mood ? h("i", { text: `（${ln.mood}）` }) : null].filter(Boolean)); /* replaceChildren 会把 null 当成文字 "null" 显示，先去掉 */
        setText(ln.text); R.log.push({ who: def.name, mood: ln.mood, text: ln.text });
      }
    }

    /* ---------- 场景 ---------- */
    function next() {
      clearTimeout(R.timer);
      R.idx++;
      scene = act.scenes[R.idx];
      if (!scene) return actEnd();
      card.hidden = true; box.hidden = true; V.on = false; tools.hidden = false; tapZone.hidden = false; canvas.hidden = false;
      if (scene.type === "card") return playCard(scene);
      if (scene.type === "talk") return playTalk(scene);
      if (scene.type === "level") return playLevel(scene);
      next(); /* 还没做的场景类型（fight）先跳过 */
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
    function playTalk(sc) {
      V.bg = sc.bg || "temple"; V.fx = { crackT: -1, collapseT: -1 }; applyFx(sc.fx); setCast(sc.cast || []); V.who = null; V.t = 0;
      V.on = true; box.hidden = false;
      lines = sc.lines || []; li = 0;
      if (lines.length) showLine(lines[0]); else next();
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
      if (scene.type === "talk") for (let i = li + 1; i < lines.length; i++) { const ln = lines[i]; R.log.push(ln.note ? { note: ln.note } : { who: (CAST[ln.who] || {}).name, mood: ln.mood, text: ln.text }); }
      next();
    }

    /* ---------- 关卡 ---------- */
    function playLevel(sc) {
      const make = LEVELS[sc.id]; if (!make) return next();
      V.on = false; tools.hidden = true; tapZone.hidden = true; canvas.hidden = true;
      const lvCanvas = h("canvas", { class: "story-lv" });
      const hero = storyHero(CAST[sc.hero || "ximengRobe"], sc.hp || 60, sc.speed);
      R.mem = {};
      const level = make(R.mem);
      level.hero = hero; /* 关卡里可以改主角的样子（尾声：西蒙一路长大） */
      R.level = level;
      const pad = touchControls((a, d) => R.game && R.game.press(a, d), { unarmed: true, char: hero, tip: "摇杆左右走 · 上推或按「跳」跳，空中再跳一次 · 「冲」冲刺" });
      fs.insertBefore(lvCanvas, overlay); fs.insertBefore(pad, overlay);
      R.lvCanvas = lvCanvas; R.pad = pad;
      R.game = createGame(lvCanvas, hero, {
        level, bottomSpace: touch() ? 170 : 0,
        onLevelEnd: ({ won, why }) => {
          if (R.dead) return;
          if (won) { endLevel(); next(); return; }
          show(why || "失败了", [R.mem.cp ? "从上次记下的位置重来。" : "从头再来。"], [
            h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; R.game.start(); } }, "再试一次"),
            h("button", { class: "btn ghost", onclick: () => exitRun() }, "退出")]);
        }
      });
      requestAnimationFrame(() => show(act.name, [sc.intro || ""], [
        h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; R.game.start(); } }, "开始")]));
    }
    function endLevel() {
      if (R.game) { R.game.destroy(); R.game = null; }
      if (R.pad) { R.pad.remove(); R.pad = null; }
      if (R.lvCanvas) { R.lvCanvas.remove(); R.lvCanvas = null; }
    }

    /* ---------- 结束、暂停、记录 ---------- */
    function actEnd() {
      const prog = loadProg();
      if ((prog[ch.id] || 0) < act.id) { prog[ch.id] = act.id; saveProg(prog); }
      const nxt = ch.acts.find((a) => a.id === act.id + 1);
      card.hidden = true; box.hidden = true; V.on = false; tools.hidden = true;
      show(`${act.label || ACT_NUM[act.id]} · ${act.name}`, [nxt ? "这一幕结束了。" : `${ch.name}的这一章结束了。`], [
        nxt && playable(nxt) ? h("button", { class: "btn solid", onclick: () => startAct(ch, nxt) }, `下一幕：${nxt.name}`) : null,
        nxt && !playable(nxt) ? h("p", { class: "muted", text: `下一幕「${nxt.name}」未完待续。` }) : null,
        h("button", { class: nxt && playable(nxt) ? "btn" : "btn solid", onclick: () => exitRun() }, "返回目录")]);
    }
    function show(title, ls, buttons) {
      overlay.replaceChildren(h("h2", { text: title }), ...ls.filter(Boolean).map((t) => h("p", { text: t })), h("div", { class: "ov-btns" }, buttons));
      overlay.hidden = false;
    }
    function pause() {
      if (!overlay.hidden) return;
      R.paused = true; clearTimeout(R.timer); R.game && R.game.setPaused(true);
      const resume = () => { overlay.hidden = true; R.paused = false; R.game && R.game.setPaused(false); last = performance.now(); kick(); };
      show("暂停", [`${ch.name} · ${act.label || ACT_NUM[act.id]} · ${act.name}`], [
        h("button", { class: "btn solid", onclick: resume }, "继续"),
        h("button", { class: "btn", onclick: () => startAct(ch, act) }, "重来这一幕"),
        isAdmin() ? h("button", { class: "btn", onclick: () => showJump() }, "跳转（站长）") : null,
        h("button", { class: "btn ghost", onclick: () => exitRun() }, "退出")]);
    }
    /* 站长跳转：跳到这一幕的任何一段；在关卡里还能跳到关卡里的任何位置 */
    function showJump() {
      const cut = (t, n = 18) => (t || "").length > n ? t.slice(0, n) + "…" : (t || "");
      const sceneName = (sc) => sc.type === "card" ? "黑屏：" + cut(sc.title || (sc.lines || [])[0]) : sc.type === "talk" ? "对话：" + cut(((sc.lines || []).find((l) => l.text) || {}).text) : sc.type === "level" ? "关卡：" + cut(sc.intro || sc.id) : sc.type;
      const resume = () => { overlay.hidden = true; R.paused = false; R.game && R.game.setPaused(false); last = performance.now(); kick(); };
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
      R.paused = true; clearTimeout(R.timer);
      const list = h("div", { class: "story-log" }, R.log.map((l) => l.note ? h("p", { class: "lg-note", text: l.note }) : h("p", {}, h("b", { text: l.who }), l.mood ? h("i", { text: `（${l.mood}）` }) : null, h("span", { text: l.text }))));
      overlay.replaceChildren(h("h2", { text: "记录" }), list, h("div", { class: "ov-btns" }, h("button", { class: "btn solid", onclick: () => { overlay.hidden = true; R.paused = false; last = performance.now(); kick(); } }, "回去")));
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
  function exitRun() { closeRun(); drawList(); window.scrollTo(0, 0); }

  /* 切到别的应用 / 按 Esc、P 自动暂停；对话时空格、回车 = 下一句 */
  const onVis = () => { if (document.hidden && run && run.pause) run.pause(); };
  const onKey = (e) => {
    if (!run) return;
    if (keyAction(e.code) === "pause") { e.preventDefault(); run.pause(); return; }
    if ((e.code === "Space" || e.code === "Enter") && !run.game && run.fs.querySelector(".overlay").hidden) { e.preventDefault(); run.fs.querySelector(".story-tap").click(); }
  };
  document.addEventListener("visibilitychange", onVis); addEventListener("keydown", onKey);
  setCleanup(() => { closeRun(); document.removeEventListener("visibilitychange", onVis); removeEventListener("keydown", onKey); });
  drawList();
}
