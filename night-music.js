/* 不死长夜的配乐：什么时候放哪一首、多热闹、多大声。曲子在 music.js，乐器在 music-kit.js。
   声音通道跟音效共用（sfx.js 的 audioOpen），手机解锁、切到后台自动停都跟着那边；开关和音量自己一套（msj_mus / msj_mus_vol），关了音效也能只听音乐。
   view-game.js 开打的时候 music.start(看一眼)，退出的时候 music.stop()。「看一眼」= game.mood()：身边多少怪、首领还剩几成血、暂停没有、倒下没有……
   这里每 0.12 秒看一次，自己决定换哪一首，不用别的地方通知它。 */
import { makeMusic, heatOf } from "./music.js?v=1798851383";
import { INST, hall, note } from "./music-kit.js?v=1798851383";
import { audioOpen, audioWanted, audioCheck } from "./sfx.js?v=1798851383";
import { touchSet } from "./sync.js?v=1798851383";

const load = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, save = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} touchSet(k); };
const readOn = () => load("msj_mus") !== "off", readVol = () => { const v = parseFloat(load("msj_mus_vol")); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.6; };
let on = readOn(), vol = readVol();
audioWanted(() => on && !!look); /* 正在放音乐的时候，关了音效通道也得开着 */

/* ---------- 乐器 ---------- */
/* 先算安静时候要的，再算打起来要的，首领的放最后。后台线程算；实在开不了的，隔一会儿算一个音 */
const ORDER = [["harp", "box", "pad", "bell", "hum", "hall"], ["bass", "hand", "flute"], ["spic", "taiko", "shake", "lead"], ["tom", "snare", "choir", "horn", "swell"], ["organ", "boom"]], bank = {};
let worker = null, asked = false, hallBuf = null, left = 0;
function put(ctx, { name, m, sr, ch }) { const b = ctx.createBuffer(ch.length, ch[0].length, sr); ch.forEach((x, i) => b.copyToChannel(x, i)); if (name === "hall") { hallBuf = b; if (M) M.hall(b); } else (bank[name] ||= {})[m] = b; left--; }
function build(ctx) {
  if (asked) return; asked = true; const L = ORDER.flat(); left = L.reduce((n, k) => n + (k === "hall" ? 1 : INST[k].at.length), 0);
  const slow = () => { const jobs = L.flatMap((k) => (k === "hall" ? [() => ({ name: k, sr: ctx.sampleRate, ch: hall(ctx.sampleRate) })] : INST[k].at.map((m) => () => note(k, m)))).slice(-left); const one = () => { const j = jobs.shift(); if (!j) return; try { put(ctx, j()); } catch (_) { left--; } setTimeout(one, 60); }; one(); };
  /* 把 music-kit.js 原样读进来，去掉 export，当普通的后台线程开：旧一点的 iPhone 不认「模块」那种 */
  const home = new URL("./music-kit.js" + new URL(import.meta.url).search, import.meta.url), off = () => { if (worker) worker.terminate(); worker = null; };
  (async () => {
    const url = URL.createObjectURL(new Blob([(await (await fetch(home)).text()).replace(/^export /gm, "")], { type: "text/javascript" })); worker = new Worker(url); URL.revokeObjectURL(url);
    worker.onmessage = (e) => { put(ctx, e.data); if (left <= 0) off(); }; worker.onerror = () => { off(); slow(); }; for (const k of L) worker.postMessage({ name: k, sr: ctx.sampleRate });
  })().catch(() => { off(); slow(); });
}
const ready = (i) => ORDER[i].every((k) => (k === "hall" ? 1 : bank[k] && Object.keys(bank[k]).length === INST[k].at.length));

/* ---------- 放 ---------- */
let look = null, M = null, gain = null, duck = null, timer = 0, H = 0, last = 0, rest = 0, dawned = false, fell = false, night = 0, bossed = false, hot = false, low = false;
const loud = () => vol * vol * 1.39; /* 拉到六成 = 写曲子时试听的那个大小 */
let rs = 7; const random = () => (rs = (rs * 48271) % 2147483647) / 2147483647; /* 自己一套随机数，不动游戏的 */
function open(ctx) { /* 曲子 → 音量 → 暂停时小一点 → 压一下峰值 → 喇叭 */
  rs = (Date.now() % 2147480000) + 1; low = false; gain = ctx.createGain(); duck = ctx.createGain(); const lim = ctx.createDynamicsCompressor(), trim = ctx.createGain(); gain.gain.value = loud(); duck.gain.value = 1;
  lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; trim.gain.value = 0.675; /* 浏览器压完会自己加大 3.4 分贝，减回来 */
  gain.connect(duck); duck.connect(lim); lim.connect(trim); trim.connect(ctx.destination); M = makeMusic(ctx, gain, bank, { random }); M._out = trim; if (hallBuf) M.hall(hallBuf);
}
function shut(sec = 0.6) { /* 慢慢收掉，再拆 */
  if (!M) return; const m = M, o = M._out, d = duck; M = null; try { d.gain.cancelScheduledValues(0); d.gain.setTargetAtTime(0, m.ctx.currentTime, sec / 4); } catch (_) {} setTimeout(() => { m.close(); try { o.disconnect(); } catch (_) {} audioCheck(); }, sec * 1000 + 100);
}
function beat() {
  if (!on || !look) { shut(); return; } const ctx = audioOpen(); if (!ctx || ctx.state !== "running") return; build(ctx); if (!ready(0)) return;
  const s = look(); if (!s) { if (M && M.name) M.end("dawn"); return; } if (!M || M.ctx !== ctx) { open(ctx); H = 0; last = ctx.currentTime; rest = 0; dawned = fell = bossed = hot = false; night = s.night; }
  const t = ctx.currentTime, dt = Math.min(1, t - last); last = t;
  const calm = s.paused || s.choosing; if (calm !== low) { low = calm; duck.gain.setTargetAtTime(calm ? 0.5 : 1, t, 0.2); } /* 暂停、挑天赋：小一点，鼓也慢慢停下来 */
  const h = calm ? 0 : heatOf(s.near, s.weak); H += (h - H) * (1 - Math.exp(-dt / (h > H ? 0.5 : 1.6))); M.heat(H);
  if (s.over) { if (!fell) { fell = true; M.now(s.won ? "dawn" : "fall"); } return; } /* 倒下、通关：收尾，然后安静 */
  if (fell) { fell = false; rest = t; } /* 花源晶站起来了，或者带着天赋接着打 */
  if (s.night !== night) { night = s.night; dawned = false; rest = Math.min(rest, t + 1.2); } /* 下一夜开始了 */
  if (s.boss != null) { bossed = true; if (!hot && s.boss < 0.35 && M.name === "boss") { hot = true; M.sting("phase"); } } else if (bossed) { bossed = hot = false; dawned = false; if (!s.calm) s.calm = true; }
  if (s.calm && !dawned && s.boss == null) { dawned = true; if (M.name) { M.end("dawn"); rest = t + 9; } } /* 这一夜打光了，或者首领倒了：转成亮的 */
  if (t >= rest) { const w = s.boss != null ? "boss" : s.calm ? "" : "night"; if (w) M.scene(w); } M.tick();
}

export const music = {
  get on() { return on; }, get vol() { return vol; },
  set(v) { on = v; save("msj_mus", v ? "on" : "off"); if (!v) shut(); else beat(); audioCheck(); },
  setVol(v) { vol = Math.max(0, Math.min(1, v)); save("msj_mus_vol", String(vol)); if (gain) gain.gain.value = loud(); },
  reload() { on = readOn(); vol = readVol(); if (gain) gain.gain.value = loud(); if (!on) shut(); }, /* 别的设备改了、恢复默认 */
  warm() { const c = on && audioOpen(); if (c) build(c); }, /* 开打前的商店一出来就先算乐器 */
  start(f) { look = f; clearInterval(timer); timer = setInterval(beat, 120); if (M) { shut(0.2); } beat(); },
  stop() { look = null; clearInterval(timer); timer = 0; shut(); },
  get _now() { return M ? { song: M.name, part: M.part, level: M.level, heat: H, left, rest: rest - M.ctx.currentTime, out: M._out, ctx: M.ctx } : { song: null, left, asked }; }, /* 测试用 */
};
/* 暂停菜单里的开关 */
export function musicToggle(h) {
  const b = h("button", { class: "btn small ghost" }), draw = () => (b.textContent = "音乐：" + (on && vol > 0 ? "开" : "关"));
  b.addEventListener("click", () => { const v = !(on && vol > 0); if (v && !vol) music.setVol(0.6); music.set(v); draw(); }); draw(); return b;
}
