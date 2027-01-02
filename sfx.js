// 音效：全部用浏览器自己合成（Web Audio），不需要声音文件，也没有版权问题。
// 设置里能开关、调音量（msj_sfx / msj_sfx_vol），暂停菜单里也能开关。
// 手机：第一次碰屏幕以前不出声（浏览器规定），碰一下才建声音通道；切到后台自动停。
// 每个角色有自己的“声线”（VOICE 表）：挥刀的风声高低、刀鸣、元素小尾巴（水、风、火、石、尘……）。
let ctx = null, master = null, nbuf = null, armed = false;
import { touchSet } from "./sync.js?v=1798912574";
const readOn = (() => { try { return localStorage.getItem("msj_sfx") !== "off"; } catch (_) { return true; } });
const readVol = (() => { try { const v = parseFloat(localStorage.getItem("msj_sfx_vol")); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.7; } catch (_) { return 0.7; } });
let on = readOn(), vol = readVol();
let scale = 1;        /* 这一下的音量倍数（对面角色的声音小一点），每次放完复位 */
let hushUntil = 0;    /* 回放拖进度条时静一下，免得一堆声音同时响 */
let voices = 0;       /* 同时在响的声音个数：太多就不再加（手机上省电，也不会糊成一片） */
const MAX_VOICES = 32, last = {};

const wants = new Set(); /* 除了音效还有谁要出声（配乐）：关了音效、开着音乐，通道也得开着 */
const need = () => on || [...wants].some((f) => f());
const ac = () => (on ? open() : null); /* 音效用：关了就没有 */
function open() {
  if (!armed) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; }
    const comp = ctx.createDynamicsCompressor(); /* 压一下峰值：同时很多声音也不会炸耳朵 */
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18;
    master = ctx.createGain(); master.gain.value = vol * 0.9;
    master.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state !== "running" && ctx.state !== "closed" && !document.hidden) ctx.resume().catch(() => {}); /* iPhone 接完电话是 interrupted，也要叫醒 */
  return ctx.state === "closed" ? null : ctx;
}
// 手机要先碰一下屏幕才能出声：碰的那一下里建好声音通道，再放一个听不见的空声音（iPhone 要这样才算解锁）
function arm() {
  armed = true; const a = open(); if (!a) return;
  try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); } catch (_) {}
}
if (typeof addEventListener === "function") {
  for (const ev of ["pointerdown", "touchend", "keydown"]) addEventListener(ev, () => { if (need()) arm(); else armed = true; }, { passive: true, capture: true });
}
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("visibilitychange", () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {}); else if (need()) ctx.resume().catch(() => {});
});

const rnd = (a, b) => a + Math.random() * (b - a);
const V = (v) => Math.max(0.0002, v * scale);
function noiseBuf(a) {
  if (nbuf) return nbuf;
  const n = Math.floor(a.sampleRate * 1.5); nbuf = a.createBuffer(1, n, a.sampleRate);
  const d = nbuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return nbuf;
}
function env(p, t, att, peak, dur) {
  p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(peak, t + Math.max(0.001, att)); p.exponentialRampToValueAtTime(0.0001, t + Math.max(att + 0.01, dur));
}
function track(node, end, a) { /* 记个数；onended 偶尔不来（有的浏览器在后台不发），定时器兜底，免得计数卡满以后一直没声 */
  voices++; let done = false; const fin = () => { if (!done) { done = true; voices--; } };
  node.onended = fin; node.stop(end); setTimeout(fin, (end - a.currentTime) * 1000 + 800);
}
// 噪声：{ at 延后几秒, dur 长度, f 滤波频率, f1 结束频率, q, type 滤波类型, vol 音量, a 起音时间 }
function nz(o) {
  const a = ac(); if (!a || voices >= MAX_VOICES) return;
  const t = a.currentTime + (o.at || 0), dur = o.dur;
  const src = a.createBufferSource(); src.buffer = noiseBuf(a); src.loop = true;
  const f = a.createBiquadFilter(); f.type = o.type || "bandpass"; f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.f, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
  const g = a.createGain(); env(g.gain, t, o.a ?? 0.004, V(o.vol), dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 1.4); track(src, t + dur + 0.05, a);
}
// 音调：{ at, dur, f 起始频率, f1 结束频率, type 波形, vol, a 起音, lp 低通（让锯齿波柔和）, vib [快慢, 深浅] }
function tn(o) {
  const a = ac(); if (!a || voices >= MAX_VOICES) return;
  const t = a.currentTime + (o.at || 0), dur = o.dur;
  const osc = a.createOscillator(); osc.type = o.type || "sine";
  osc.frequency.setValueAtTime(o.f, t); if (o.f1 && o.f1 !== o.f) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + (o.glide || dur));
  const g = a.createGain(); env(g.gain, t, o.a ?? 0.004, V(o.vol), dur);
  let out = osc;
  if (o.lp) { const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; osc.connect(f); out = f; }
  if (o.vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  out.connect(g); g.connect(master);
  osc.start(t); track(osc, t + dur + 0.05, a);
}
// 金属的“铮”：几个不成倍数的泛音一起衰减（刀鸣、钟、盾）
function ring(f, dur, vol, at = 0) {
  tn({ at, dur, f, vol, type: "sine", a: 0.002 });
  tn({ at, dur: dur * 0.6, f: f * 2.76, vol: vol * 0.5, type: "sine", a: 0.002 });
  tn({ at, dur: dur * 0.35, f: f * 5.4, vol: vol * 0.25, type: "sine", a: 0.002 });
}
const notes = (list, o) => list.forEach((f, i) => tn({ ...o, f, at: (o.at || 0) + i * (o.step || 0.08) }));
const throttle = (k, ms) => { const now = performance.now(); if (last[k] && now - last[k] < ms) return true; last[k] = now; return false; };
const hushed = () => performance.now() < hushUntil;

// ---------- 角色声线 ----------
// sw：挥刀风声的中心频率（越低越沉）；q：风声尖不尖；ring：刀鸣（0 = 没有）；tint / pitch / motif：选角色和倒地时那几个音；el：元素
const VOICE = {
  lenie:   { sw: 2600, q: 1.1, ring: 2350, rv: 0.035, tint: "sine",     pitch: 880, el: "seal",  motif: [1, 1.5, 2] },               /* 乐尼：清亮的刀鸣，破魔是钟声 */
  weijie:  { sw: 1900, q: 0.9, ring: 1480, rv: 0.02,  tint: "triangle", pitch: 659, el: "life",  motif: [1, 1.26, 1.5] },            /* 未结：带一点幽幽的回音，大招是心跳 */
  selians: { sw: 650,  q: 0.7, ring: 520,  rv: 0.04,  tint: "sawtooth", pitch: 196, el: "oath",  motif: [1, 1.5, 1], heavy: true },  /* 塞连斯：重剑破风、铠甲声，大招是低沉的誓言钟 */
  ximeng:  { sw: 2200, q: 1.4, ring: 0,               tint: "triangle", pitch: 440, el: "bow",   motif: [1, 1.33, 1.78] },           /* 西蒙：弓弦“嘣”、箭啸 */
  xiancai: { sw: 3200, q: 1.6, ring: 3100, rv: 0.015, tint: "square",   pitch: 988, el: "burn",  motif: [1, 0.94, 1.19] },           /* 闲材：短、快、像翻纸；焚卷是火 */
  yanxin:  { sw: 420,  q: 0.6, ring: 0,               tint: "sawtooth", pitch: 110, el: "stone", motif: [1, 1, 1.5], heavy: true },  /* 岩心：石头摩擦、闷响 */
  chaolin: { sw: 1300, q: 0.8, ring: 0,               tint: "sine",     pitch: 523, el: "tide",  motif: [1, 1.19, 1.5] },            /* 潮琳：水泡、浪 */
  tengxi:  { sw: 1700, q: 0.5, ring: 0,               tint: "sine",     pitch: 587, el: "wind",  motif: [1, 1.12, 1.5] },            /* 藤希：风、像笛子 */
  chenluo: { sw: 2800, q: 1.2, ring: 0,               tint: "square",   pitch: 740, el: "dust",  motif: [1, 1.41, 1.06] },           /* 尘洛：细碎的沙粒声、像在“读取” */
  kairi:   { sw: 2000, q: 1.0, ring: 1760, rv: 0.02,  tint: "triangle", pitch: 587, el: "crown", motif: [1, 1.5, 1.33] },           /* 凯里：轻的刀鸣，像精灵的铃 */
  gaoerde: { sw: 900,  q: 0.8, ring: 1100, rv: 0.03,  tint: "triangle", pitch: 262, el: "",      motif: [1, 1, 1.5] },              /* 高尔德：矛刺破风、盾牌的铁声 */
  pulis:   { sw: 1400, q: 0.6, ring: 0,               tint: "sine",     pitch: 392, el: "",      motif: [1, 1.2, 1.5] },            /* 普利斯：布条抽过去的软声 */
  yangu:   { sw: 1150, q: 0.9, ring: 980,  rv: 0.035, tint: "triangle", pitch: 330, el: "judge", motif: [1, 1, 1.33] },              /* 岩谷：低一点的刀声，大招是一声沉闷的钟 */
  meimo:   { sw: 1250, q: 0.45, ring: 0,              tint: "triangle", pitch: 466, el: "ink",   motif: [1, 1.19, 1.5] },            /* 梅墨：湿笔拖过纸的沙沙声，大招是一阵翻书 */
  huona:   { sw: 2100, q: 1.2, ring: 1320, rv: 0.03,  tint: "triangle", pitch: 349, el: "drum",  motif: [1, 1, 1.5] },              /* 霍纳：铁马刀的铮声，大招是一通鼓 */
  beike:   { sw: 1500, q: 0.85, ring: 1180, rv: 0.03, tint: "triangle", pitch: 294, el: "city", motif: [1, 1.25, 1.5] },             /* 贝克：长杆抡过去的呼呼声，大招是城头的钟，一盏一盏灯亮起来 */
  feier:   { sw: 1180, q: 0.9, ring: 0,               tint: "triangle", pitch: 262, el: "lamp", motif: [1, 1.19, 0.89] },             /* 费尔：木拐杖闷闷一敲，大招是灯一亮、底下一声低的 */
  luoyin:  { sw: 1650, q: 1.1, ring: 0,               tint: "triangle", pitch: 415, el: "school", motif: [1, 1.33, 1.12] },          /* 洛因：铜钱叮当、戒尺啪的一声，大招是上课钟 */
  xiling:  { sw: 1500, q: 0.7, ring: 0,               tint: "sine",     pitch: 698, el: "joy",   motif: [1, 1.26, 1.68] }            /* 喜灵：小铃铛、一串往上跳的笑声 */
};
const DEF = { sw: 1800, q: 0.8, ring: 0, tint: "triangle", pitch: 440, el: "", motif: [1, 1.25, 1.5] };
/* 穿了特别的皮肤，声线也换：乐尼的「极光」是冰的声音。穿没穿由画人的那边每帧告诉（dress） */
VOICE["lenie-aurora"] = { sw: 3100, q: 1.3, ring: 2960, rv: 0.03, tint: "sine", pitch: 988, el: "ice", motif: [1, 1.5, 2] };
VOICE["tengxi-deer"] = { sw: 1500, q: 0.6, ring: 0, tint: "triangle", pitch: 587, el: "bells", motif: [1, 1.25, 1.5] }; /* 藤希的「鹿铃」：一串小铃、木头敲木头 */
VOICE["pulis-lamb"] = { sw: 1050, q: 0.5, ring: 0, tint: "triangle", pitch: 440, el: "wool", motif: [1, 1.25, 1.5] }; /* 普利斯的「暖绒」：软乎乎的羊毛声，带一颗小铃铛 */
VOICE["yangu-harvest"] = { sw: 1650, q: 0.5, ring: 1240, rv: 0.018, tint: "triangle", pitch: 330, el: "grain", motif: [1, 1.25, 1.5] }; /* 岩谷的「丰年」：镰刀割麦子的唰唰声、麦粒撒一地 */
VOICE["gaoerde-ram"] = { sw: 820, q: 0.7, ring: 640, rv: 0.02, tint: "triangle", pitch: 262, el: "gate", motif: [1, 1.5, 2] }; /* 高尔德的「守岁」：门环、门板的声音 */
VOICE["weijie-firework"] = { sw: 2300, q: 0.7, ring: 0, tint: "triangle", pitch: 659, el: "spark", motif: [1, 1.26, 1.5] }; /* 未结的「烟花」：仙女棒噼里啪啦 */
VOICE["weijie-wick"] = { sw: 1250, q: 0.55, ring: 0, tint: "triangle", pitch: 494, el: "wick", motif: [1, 1.2, 1.5] }; /* 未结的「灯芯」：火苗被风带一下的「呼」 */
VOICE["selians-bloom"] = { sw: 560, q: 0.6, ring: 392, rv: 0.026, tint: "triangle", pitch: 196, el: "petal", motif: [1, 1.5, 2], heavy: true }; /* 塞连斯的「花开」：还是沉重的剑，带一阵花叶声 */
VOICE["chenluo-thief"] = { sw: 2700, q: 0.9, ring: 0, tint: "triangle", pitch: 622, el: "cards", motif: [1, 1.19, 1.41] }; /* 尘洛的「怪盗」：一张纸牌弹出去的「唰」 */
VOICE["chaolin-koi"] = { sw: 1150, q: 0.6, ring: 0, tint: "triangle", pitch: 587, el: "koi", motif: [1, 1.12, 1.5] }; /* 潮琳的「锦鲤」：鱼尾巴拍水、一小串拨弦 */
VOICE["ximeng-star"] = { sw: 2500, q: 1.2, ring: 0, tint: "triangle", pitch: 659, el: "star", motif: [1, 1.33, 2] }; /* 西蒙的「追星」：星星划过去的一声细哨、小玻璃珠 */
VOICE["yanxin-lava"] = { sw: 360, q: 0.6, ring: 0, tint: "triangle", pitch: 98, el: "lava", motif: [1, 1, 1.5], heavy: true }; /* 岩心的「熔岩」：石头磨着石头，底下咕噜一声 */
VOICE["xiling-winter"] = { sw: 1700, q: 0.7, ring: 2637, rv: 0.014, tint: "triangle", pitch: 784, el: "candy", motif: [1, 1.26, 1.5] }; /* 喜灵的「糖霜」：硬糖碰硬糖、一串雪橇铃 */
VOICE["meimo-shadow"] = { sw: 1500, q: 0.6, ring: 0, tint: "triangle", pitch: 440, el: "shadow", motif: [1, 1.12, 1.5] }; /* 梅墨的「皮影戏」：薄皮子抖一下、一声小梆子 */
VOICE["huona-voyage"] = { sw: 1250, q: 0.6, ring: 1180, rv: 0.02, tint: "triangle", pitch: 349, el: "sail", motif: [1, 1.5, 2] }; /* 霍纳的「远航」：刀带着水声、一点铁响 */
VOICE["luoyin-peddler"] = { sw: 1500, q: 0.9, ring: 2093, rv: 0.022, tint: "triangle", pitch: 440, el: "stall", motif: [1, 1.26, 1.5] }; /* 洛因的「货郎」：秤杆轻，带一点铜响 */
VOICE["feier-yuanxiao"] = { sw: 980, q: 0.7, ring: 0, tint: "triangle", pitch: 294, el: "fair", motif: [1, 1.12, 1.5] }; /* 费尔的「元宵」：竹竿带着风，火星噼啪两下 */
VOICE["beike-kite"] = { sw: 1050, q: 0.45, ring: 0, tint: "triangle", pitch: 440, el: "kite", motif: [1, 1.12, 1.5] }; /* 贝克的「纸鸢」：竹竿带着风，纸面哗啦一抖 */
VOICE["xiancai-feitie"] = { sw: 2400, q: 1.1, ring: 0, tint: "triangle", pitch: 660, el: "feitie", motif: [1, 1.2, 1.5] }; /* 闲材的「飞帖」：拆信、火漆、纸鹤 */
VOICE["lenie-box"] = { sw: 1150, q: 0.5, ring: 0, tint: "triangle", pitch: 523, el: "crayon", motif: [1, 1.25, 1.5] }; /* 乐尼的「纸箱骑士」：硬纸板扇风，蜡笔在纸上「唰唰」 */
VOICE["kairi-parade"] = { sw: 1500, q: 0.6, ring: 1320, rv: 0.02, tint: "triangle", pitch: 587, el: "festa", motif: [1, 1.19, 1.5] }; /* 凯里的「拜年队」：绸子甩开、小镲 */
/* 有自己一套跳跃的皮肤（「限定」）：按声线的 el 认，air = 第二跳 */
const JUMPS = { fair: (air) => fair(air ? "tug2" : "tug"), stall: (air) => stall(air ? "copter2" : "copter"), shadow: (air) => opera(air ? "toss2" : "toss"), candy: (air) => candy(air ? "blow2" : "blow"), bells: (air) => deer(air ? "fly2" : "fly"), feitie: (air) => letterSnd(air ? "lift2" : "lift") };
const worn = {};
const vo = (id) => VOICE[worn[id]] || VOICE[id] || DEF;

// 元素的小尾巴：挥刀、闪避时叠在风声上面，很轻
function tail(el, k = 1) {
  if (el === "tide") tn({ dur: 0.08, f: 380, f1: 900, vol: 0.04 * k });
  else if (el === "koi") { tn({ dur: 0.07, f: 340, f1: 860, vol: 0.036 * k }); nz({ at: 0.02, dur: 0.06, f: 2200, f1: 1100, q: 0.7, vol: 0.05 * k, a: 0.002 }); }
  else if (el === "star") { nz({ dur: 0.16, f: 5200, type: "highpass", q: 0.4, vol: 0.03 * k, a: 0.04 }); tn({ at: 0.02, dur: 0.16, f: rnd(2050, 2150), vol: 0.012 * k, a: 0.002 }); }
  else if (el === "kite") { for (let i = 0; i < 4; i++) nz({ at: 0.015 + i * 0.026, dur: 0.022, f: rnd(2400, 4200), q: 1, vol: 0.05 * k * (1 - i * 0.16), a: 0.002 }); nz({ dur: 0.14, f: 700, f1: 1900, q: 0.6, vol: 0.06 * k, a: 0.04 }); } /* 纸带哗啦啦 */
  else if (el === "crayon") { for (let i = 0; i < 3; i++) nz({ at: 0.01 + i * 0.042, dur: 0.036, f: 2300 + (i % 2) * 900, f1: 3000 - (i % 2) * 700, q: 0.9, vol: 0.06 * k * (1 - i * 0.2), a: 0.01 }); tn({ dur: 0.07, f: 210, f1: 150, type: "triangle", vol: 0.035 * k, a: 0.002 }); } /* 来回涂三下 */
  else if (el === "lava") { tn({ at: 0.01, dur: 0.1, f: 70, f1: 130, vol: 0.07 * k, a: 0.01 }); nz({ dur: 0.12, f: 700, f1: 300, type: "lowpass", vol: 0.07 * k, a: 0.02 }); }
  else if (el === "shadow") { for (let i = 0; i < 3; i++) nz({ at: i * 0.028, dur: 0.02, f: 2100 + i * 260, q: 1.4, vol: 0.055 * k, a: 0.001 }); tn({ at: 0.02, dur: 0.04, f: 980, f1: 900, type: "triangle", vol: 0.026 * k, a: 0.001 }); }
  else if (el === "sail") { nz({ at: 0.01, dur: 0.16, f: 1500, f1: 480, q: 0.6, vol: 0.085 * k, a: 0.02 }); tn({ at: 0.03, dur: 0.05, f: 420, f1: 820, vol: 0.024 * k, a: 0.002 }); }
  else if (el === "stall") { ring(rnd(1900, 2200), 0.1, 0.02 * k, 0.01); tn({ at: 0.005, dur: 0.05, f: 820, f1: 640, type: "triangle", vol: 0.03 * k, a: 0.001 }); } /* 秤钩、秤砣碰一下 */
  else if (el === "fair") { for (let i = 0; i < 3; i++) nz({ at: 0.02 + i * rnd(0.03, 0.045), dur: 0.016, f: rnd(3000, 4800), q: 1.2, vol: 0.05 * k, a: 0.001 }); tn({ at: 0.01, dur: 0.05, f: 620, f1: 540, type: "triangle", vol: 0.024 * k, a: 0.001 }); }
  else if (el === "wind") nz({ dur: 0.22, f: 3600, type: "highpass", q: 0.4, vol: 0.05 * k, a: 0.04 });
  else if (el === "burn") nz({ dur: 0.035, f: 5200, type: "highpass", vol: 0.06 * k });
  else if (el === "dust") for (let i = 0; i < 3; i++) tn({ at: rnd(0, 0.08), dur: 0.012, f: rnd(2200, 3600), type: "square", vol: 0.012 * k });
  else if (el === "life") tn({ dur: 0.14, f: 660, f1: 990, vol: 0.025 * k, a: 0.02 });
  else if (el === "stone") nz({ dur: 0.09, f: 700, type: "lowpass", vol: 0.12 * k });
  else if (el === "crown") tn({ dur: 0.1, f: 1568, f1: 1760, vol: 0.02 * k, a: 0.01 });
  else if (el === "bells") { nz({ dur: 0.16, f: 3000, type: "highpass", q: 0.4, vol: 0.035 * k, a: 0.03 }); for (let i = 0; i < 2; i++) tn({ at: 0.02 + i * 0.05, dur: 0.12, f: rnd(2300, 2700) + i * 420, vol: 0.012 * k, a: 0.002 }); }
  else if (el === "wool") { nz({ dur: 0.12, f: 700, f1: 380, type: "lowpass", vol: 0.08 * k, a: 0.02 }); tn({ at: 0.03, dur: 0.11, f: rnd(1700, 1860), vol: 0.012 * k, a: 0.002 }); }
  else if (el === "festa") { nz({ dur: 0.12, f: 1500, f1: 700, q: 0.5, vol: 0.07 * k, a: 0.02 }); nz({ at: 0.03, dur: 0.07, f: 6800, type: "highpass", vol: 0.022 * k, a: 0.001 }); }
  else if (el === "spark") for (let i = 0; i < 6; i++) nz({ at: rnd(0, 0.13), dur: 0.012, f: rnd(3600, 6800), q: 2.2, vol: 0.05 * k, a: 0.001 });
  else if (el === "wick") { nz({ dur: 0.14, f: 620, f1: 1500, q: 0.6, vol: 0.075 * k, a: 0.025 }); nz({ at: rnd(0.02, 0.1), dur: 0.01, f: rnd(2600, 4200), q: 2, vol: 0.04 * k, a: 0.001 }); }
  else if (el === "cards") { nz({ dur: 0.05, f: 5200, f1: 3000, q: 0.8, vol: 0.06 * k, a: 0.002 }); nz({ at: 0.035, dur: 0.035, f: 3400, q: 1.6, vol: 0.05 * k, a: 0.001 }); }
  else if (el === "petal") { nz({ dur: 0.2, f: 2600, f1: 4200, q: 0.5, vol: 0.05 * k, a: 0.05 }); nz({ at: 0.05, dur: 0.1, f: 1100, q: 0.8, vol: 0.04 * k, a: 0.02 }); }
  else if (el === "gate") { tn({ at: 0.02, dur: 0.12, f: rnd(980, 1060), f1: 960, vol: 0.014 * k, a: 0.002 }); nz({ dur: 0.1, f: 420, type: "lowpass", vol: 0.09 * k, a: 0.012 }); }
  else if (el === "grain") { nz({ dur: 0.12, f: 4200, f1: 2600, q: 0.6, vol: 0.06 * k, a: 0.012 }); for (let i = 0; i < 4; i++) nz({ at: rnd(0.02, 0.16), dur: 0.012, f: rnd(3000, 5200), q: 2.6, vol: 0.035 * k, a: 0.001 }); }
  else if (el === "ink") nz({ dur: 0.13, f: 5200, f1: 3000, type: "highpass", q: 0.4, vol: 0.035 * k, a: 0.03 });
  else if (el === "joy") tn({ dur: 0.09, f: 1397, f1: 1865, type: "triangle", vol: 0.02 * k, a: 0.01 });
  else if (el === "candy") { tn({ dur: 0.035, f: rnd(1900, 2300), f1: 1700, type: "triangle", vol: 0.034 * k, a: 0.001 }); tn({ at: 0.03, dur: 0.09, f: rnd(2500, 2800), vol: 0.013 * k, a: 0.002 }); nz({ dur: 0.09, f: 5200, type: "highpass", vol: 0.03 * k, a: 0.02 }); }
  else if (el === "ice") { tn({ dur: 0.09, f: rnd(2500, 3300), vol: 0.018 * k }); nz({ dur: 0.05, f: 6200, type: "highpass", vol: 0.045 * k }); }
}
/* 笑声：一串越来越低的「哈」。n 几声，f 第一声多高 */
function haha(n, f, vol, at = 0) { for (let i = 0; i < n; i++) { const t = at + i * 0.095, q = f * (1 - i * 0.05) * rnd(0.98, 1.02); tn({ at: t, dur: 0.075, f: q * 1.25, f1: q, type: "sawtooth", lp: 1700, vol, a: 0.012 }); nz({ at: t, dur: 0.05, f: 1900, q: 1.4, vol: vol * 0.9, a: 0.008 }); } }

/* 「鹿铃」：hit 木头一敲带一声小铃、thump 鹿角顶上去、leap 扶着鹿一跃、ram 低头冲、fly / fly2 雪橇飞上天（第二跳踩碎星星）、bells 跑到前面去的一串铃、clop 蹄子、herd 一群鹿跑过 */
function deer(k) {
  const bell = (f, v, at = 0, d = 0.2) => { tn({ at, dur: d, f: f * rnd(0.99, 1.01), vol: v, a: 0.002 }); tn({ at, dur: d * 0.6, f: f * 2.76, vol: v * 0.35, a: 0.002 }); }, wood = (f, v, at = 0) => { tn({ at, dur: 0.07, f, f1: f * 0.62, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.025, f: f * 5, q: 1.4, vol: v * 0.7, a: 0.001 }); }, hoofs = (n, gap, v, at = 0) => { for (let i = 0; i < n; i++) { wood((i % 2 ? 300 : 240) * rnd(0.94, 1.06), v * rnd(0.75, 1), at + i * gap + rnd(0, 0.008)); } };
  if (k === "hit") { wood(620, 0.12); nz({ dur: 0.07, f: 3600, q: 0.7, vol: 0.075, a: 0.002 }); bell(2349, 0.022, 0.012); }
  else if (k === "thump") { wood(300, 0.2); wood(430, 0.12, 0.018); tn({ dur: 0.14, f: 120, f1: 60, vol: 0.14, a: 0.002 }); bell(1976, 0.026, 0.02, 0.26); bell(2637, 0.018, 0.05, 0.22); }
  else if (k === "leap") { nz({ dur: 0.24, f: 1200, f1: 3400, q: 0.6, vol: 0.075, a: 0.03 }); [0, 0.06, 0.13].forEach((at, i) => bell([2093, 2637, 2349][i], 0.017, at, 0.14)); hoofs(2, 0.05, 0.05, 0.2); }
  else if (k === "ram") { nz({ dur: 0.42, f: 500, f1: 2400, q: 0.5, vol: 0.13, a: 0.03 }); hoofs(6, 0.062, 0.085); for (let i = 0; i < 6; i++) bell(i % 2 ? 2489 : 2093, 0.013, 0.03 + i * 0.062, 0.1); }
  else if (k === "fly" || k === "fly2") { const b = k === "fly2"; nz({ dur: b ? 0.34 : 0.22, f: 700, f1: b ? 3400 : 2200, q: 0.6, vol: b ? 0.12 : 0.085, a: 0.03 }); hoofs(b ? 2 : 3, 0.05, 0.06); for (let i = 0; i < (b ? 7 : 4); i++) bell(b ? [1568, 1976, 2349, 2637, 3136, 3520, 3951][i] : i % 2 ? 2637 : 2217, b ? 0.024 : 0.017, 0.03 + i * (b ? 0.042 : 0.06), 0.2); }
  else if (k === "land") { nz({ dur: 0.12, f: 900, f1: 300, type: "lowpass", vol: 0.11, a: 0.004 }); wood(210, 0.07); bell(2217, 0.01, 0.02, 0.12); }
  else if (k === "slide") { nz({ dur: 0.16, f: 2400, f1: 3600, q: 0.8, vol: 0.028, a: 0.05 }); bell(rnd(2100, 2600), 0.007, 0, 0.1); }
  else if (k === "crunch") { for (let i = 0; i < 3; i++) nz({ at: i * 0.022, dur: 0.024, f: rnd(1500, 2600), q: 2.2, vol: 0.05, a: 0.002 }); }
  else if (k === "stomp") { tn({ dur: 0.11, f: 120, f1: 60, vol: 0.11, a: 0.002 }); nz({ dur: 0.09, f: 600, type: "lowpass", vol: 0.1, a: 0.003 }); }
  else if (k === "bear") { tn({ dur: 0.36, f: 150, f1: 92, type: "sawtooth", lp: 720, vol: 0.085, a: 0.05, vib: [17, 12] }); nz({ dur: 0.3, f: 420, f1: 240, q: 0.8, vol: 0.09, a: 0.05 }); nz({ dur: 0.14, f: 800, f1: 2200, q: 0.6, vol: 0.1, a: 0.03 }); } /* 奶声奶气吼一嗓子 */
  else if (k === "flap") { nz({ dur: 0.14, f: 900, f1: 2400, q: 0.6, vol: 0.09, a: 0.03 }); bell(2217, 0.012, 0.06); }
  else if (k === "snap") { nz({ dur: 0.03, f: 2400, q: 1.6, vol: 0.2, a: 0.001 }); wood(880, 0.11, 0.004); wood(600, 0.06, 0.05); }
  else if (k === "sew") { for (let i = 0; i < 3; i++) { nz({ at: i * 0.085, dur: 0.05, f: 2600, f1: 3800, q: 1.2, vol: 0.05, a: 0.01 }); bell([1568, 1976, 2637][i], 0.022, 0.03 + i * 0.085, 0.2); } }
  else if (k === "rustle") for (let i = 0; i < 5; i++) nz({ at: i * 0.03, dur: 0.04, f: rnd(3200, 5200), q: 0.9, vol: 0.045, a: 0.006 });
  else if (k === "munch") { for (let i = 0; i < 2; i++) { nz({ at: i * 0.09, dur: 0.035, f: 1900 - i * 300, q: 1.3, vol: 0.12, a: 0.002 }); wood(520 - i * 80, 0.05, i * 0.09); } }
  else if (k === "snort") { nz({ dur: 0.12, f: 900, f1: 500, q: 0.9, vol: 0.07, a: 0.01 }); nz({ at: 0.14, dur: 0.14, f: 800, f1: 420, q: 0.9, vol: 0.06, a: 0.01 }); }
  else if (k === "toss") { nz({ dur: 0.16, f: 800, f1: 2400, q: 0.7, vol: 0.06, a: 0.03 }); tn({ dur: 0.18, f: 420, f1: 1050, vol: 0.035, a: 0.01 }); }
  else if (k === "boop") { nz({ dur: 0.06, f: 700, type: "lowpass", vol: 0.13, a: 0.002 }); tn({ dur: 0.1, f: 880, f1: 660, type: "triangle", vol: 0.05, a: 0.002 }); bell(2637, 0.016, 0.03); }
  else if (k === "song") { const P = [[587, 0], [698, 0.34], [880, 0.56], [1047, 0.9], [880, 1.3], [784, 1.52], [698, 1.74], [587, 2.1], [698, 2.6], [784, 2.84], [880, 3.08], [698, 3.5], [587, 3.74], [523, 4], [587, 4.36]]; P.forEach(([f, at], i) => { const d = (P[i + 1] ? P[i + 1][1] : at + 1) - at; tn({ at, dur: d * 1.05, f, vol: 0.038, a: 0.05, vib: [5.4, f * 0.011] }); nz({ at, dur: d * 0.8, f: f * 2.4, q: 3, vol: 0.012, a: 0.06 }); }); bell(2349, 0.008, 1.3, 0.5); bell(1760, 0.008, 3.1, 0.5); } /* 骨笛：自己编的一小段 */
  else if (k === "bells") { for (let i = 0; i < 7; i++) bell(i % 2 ? 2637 : 2217, 0.016 * (1 - i * 0.08), i * 0.075, 0.13); hoofs(5, 0.07, 0.05, 0.02); }
  else if (k === "clop") wood(rnd(230, 290), 0.026);
  else if (k === "clop2") { hoofs(3, 0.052, 0.03); bell(rnd(2100, 2600), 0.005, 0.02, 0.08); }
}
/* 小羊叫一声「咩」。f 多高，v 多响 */
function baa(f, v, at = 0, d = 0.36) { tn({ at, dur: d, f: f * 1.1, f1: f * 0.9, type: "sawtooth", lp: f * 3.6, vol: v, a: 0.035, vib: [21, f * 0.075] }); tn({ at, dur: d * 0.92, f: f * 2.16, f1: f * 1.8, type: "triangle", vol: v * 0.45, a: 0.035, vib: [21, f * 0.14] }); nz({ at, dur: 0.05, f: 700, q: 1.4, vol: v * 0.5, a: 0.01 }); }
/* 「暖绒」：hit 针扎进羊毛、thump 一大团毛炸开、roll 团成球滚、boing 踩着小羊弹起来、mend 一块块织上去、warm 毯子化成暖光、tear 毛线崩开 */
function wool(k) {
  const poof = (v, at = 0, d = 0.12) => { nz({ at, dur: d, f: 1100, f1: 260, type: "lowpass", vol: v, a: 0.006 }); nz({ at, dur: d * 0.6, f: 2600, q: 0.5, vol: v * 0.22, a: 0.004 }); }, tick = (at, v, f = 1500) => { tn({ at, dur: 0.028, f: f * rnd(0.96, 1.04), f1: f * 0.6, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.012, f: 4200, q: 1.6, vol: v * 0.6, a: 0.001 }); }, chime = (f, v, at = 0, d = 0.22) => { tn({ at, dur: d, f, vol: v, a: 0.002 }); tn({ at, dur: d * 0.5, f: f * 2.76, vol: v * 0.3, a: 0.002 }); };
  if (k === "hit") { poof(0.24); tick(0.004, 0.06); }
  else if (k === "thump") { poof(0.36, 0, 0.2); tn({ dur: 0.13, f: 170, f1: 70, vol: 0.13, a: 0.002 }); tick(0.004, 0.07); chime(2093, 0.024, 0.03); baa(rnd(500, 560), 0.03, 0.06, 0.22); }
  else if (k === "roll") { poof(0.16, 0, 0.1); for (let i = 0; i < 4; i++) nz({ at: 0.03 + i * 0.062, dur: 0.06, f: 420 + i * 60, type: "lowpass", vol: 0.13, a: 0.015 }); chime(1865, 0.014, 0.05, 0.12); chime(2217, 0.012, 0.16, 0.12); }
  else if (k === "boing") { tn({ dur: 0.2, f: 240, f1: 620, vol: 0.075, a: 0.006, vib: [16, 26] }); poof(0.14, 0, 0.08); baa(rnd(600, 660), 0.045, 0.05, 0.24); }
  else if (k === "mend" || k === "mend1") { const n = k === "mend" ? 5 : 2; for (let i = 0; i < n * 2; i++) tick(0.03 + i * 0.05, 0.055, i % 2 ? 1700 : 1350); [523, 587, 698, 784, 1047].slice(0, n).forEach((f, i) => { tn({ at: 0.22 + i * 0.075, dur: 0.24, f, type: "triangle", vol: 0.05, a: 0.006 }); poof(0.1, 0.22 + i * 0.075, 0.07); }); }
  else if (k === "warm") { [523, 659, 784].forEach((f, i) => tn({ at: i * 0.05, dur: 0.6, f, type: "triangle", vol: 0.036, a: 0.05 })); poof(0.12, 0, 0.3); baa(520, 0.03, 0.12, 0.3); }
  else if (k === "tear") { for (let i = 0; i < 7; i++) tick(i * 0.028, 0.06, 1900 - i * 130); poof(0.26, 0.02, 0.22); tn({ at: 0.04, dur: 0.3, f: 620, f1: 240, type: "triangle", vol: 0.05 }); }
  else baa(rnd(540, 620), 0.05);
}
/* 「丰年」：hit 割断一把麦秆、麦粒撒开，thump 重的，ink 墨线「嘣」地一弹，birds 麻雀扑棱翅膀叫几声，beam 踩在房梁上，fire 麦芒烧起来；后面是小动作 */
function harvest(k) {
  const patter = (n, at, len, v) => { for (let i = 0; i < n; i++) nz({ at: at + rnd(0, len), dur: 0.013, f: rnd(2600, 5000), q: 2.8, vol: v * rnd(0.5, 1.1), a: 0.001 }); }, cut = (v) => nz({ dur: 0.075, f: 5200, f1: 2100, q: 0.8, vol: v, a: 0.002 });
  if (k === "hit") { cut(0.13); patter(6, 0.02, 0.16, 0.075); }
  else if (k === "thump") { cut(0.17); tn({ dur: 0.12, f: 150, f1: 70, vol: 0.13, a: 0.002 }); patter(10, 0.02, 0.24, 0.085); }
  else if (k === "ink") { tn({ dur: 0.2, f: 392, f1: 370, type: "triangle", vol: 0.1, a: 0.001, vib: [34, 16] }); tn({ dur: 0.08, f: 1175, f1: 1100, vol: 0.03, a: 0.001 }); cut(0.12); nz({ at: 0.01, dur: 0.05, f: 900, q: 1.2, vol: 0.12, a: 0.001 }); }
  else if (k === "birds") { for (let i = 0; i < 7; i++) nz({ at: 0.02 + i * 0.042, dur: 0.028, f: 900, f1: 500, q: 0.9, vol: 0.07 * (1 - i * 0.1), a: 0.006 }); for (const [at, f] of [[0.05, 3500], [0.13, 4100], [0.27, 3700]]) tn({ at, dur: 0.05, f, f1: f * 0.8, vol: 0.017, a: 0.004 }); }
  else if (k === "beam") { tn({ dur: 0.08, f: 330, f1: 190, type: "triangle", vol: 0.13, a: 0.001 }); nz({ dur: 0.03, f: 1500, q: 1.4, vol: 0.09, a: 0.001 }); }
  /* 小动作，都很轻（harvest-yangu-moves.js） */
  else if (k === "whet0" || k === "whet1") { const u = k === "whet1" ? 1.12 : 1; nz({ dur: 0.24, f: 3100 * u, f1: 5200 * u, q: 1.8, vol: 0.055, a: 0.05 }); tn({ dur: 0.2, f: 2350 * u, f1: 2900 * u, type: "triangle", vol: 0.007, a: 0.05 }); } /* 石头擦着刀口，「嚯」一声往上 */
  else if (k === "ting") { tn({ dur: 0.7, f: 3136, vol: 0.022, a: 0.001 }); tn({ dur: 0.4, f: 4730, vol: 0.009, a: 0.001 }); }
  else if (k === "pluck") { nz({ dur: 0.03, f: 2600, q: 1.5, vol: 0.05, a: 0.001 }); tn({ dur: 0.04, f: 520, f1: 760, type: "triangle", vol: 0.025, a: 0.002 }); }
  else if (k === "rub") { nz({ dur: 0.11, f: 1500, f1: 2300, q: 0.8, vol: 0.045, a: 0.03 }); patter(2, 0.02, 0.07, 0.02); }
  else if (k === "blow") nz({ dur: 0.45, f: 1700, f1: 950, q: 0.5, vol: 0.045, a: 0.08 });
  else if (k === "pop") patter(4, 0, 0.08, 0.035);
  else if (k === "munch") { nz({ dur: 0.045, f: 1150, f1: 650, q: 0.9, vol: 0.05, a: 0.004 }); nz({ at: 0.03, dur: 0.02, f: 3000, q: 2, vol: 0.018, a: 0.001 }); }
  else if (k === "gulp") tn({ dur: 0.11, f: 190, f1: 320, vol: 0.05, a: 0.01 });
  else if (k === "flap") for (let i = 0; i < 6; i++) nz({ at: i * 0.05, dur: 0.028, f: 950, f1: 550, q: 0.9, vol: 0.034 * (1 - i * 0.11), a: 0.007 });
  else if (k === "chirp") for (const [at, f] of [[0, 3300], [0.1, 3900]]) tn({ at, dur: 0.055, f, f1: f * 0.78, vol: 0.016, a: 0.004 });
  else if (k === "peck") nz({ dur: 0.016, f: 2400, q: 2.4, vol: 0.04, a: 0.001 });
  else if (k === "swish") nz({ dur: 0.2, f: 1100, f1: 2600, q: 0.7, vol: 0.045, a: 0.07 });
  else if (k === "sigh") { nz({ dur: 0.5, f: 900, f1: 420, q: 0.5, vol: 0.035, a: 0.1 }); tn({ dur: 0.34, f: 175, f1: 120, type: "triangle", vol: 0.016, a: 0.08 }); }
  else if (k === "snore") { nz({ dur: 0.75, f: 260, f1: 420, q: 1.1, vol: 0.05, a: 0.32 }); nz({ at: 0.95, dur: 0.6, f: 1400, f1: 800, q: 0.6, vol: 0.016, a: 0.15 }); }
  else if (k === "bubble") { tn({ dur: 0.04, f: 900, f1: 1700, vol: 0.035, a: 0.001 }); nz({ dur: 0.02, f: 3600, q: 1, vol: 0.03, a: 0.001 }); }
  else if (k === "yawn") { tn({ dur: 0.7, f: 150, f1: 205, type: "triangle", vol: 0.02, a: 0.2, vib: [5, 4] }); nz({ dur: 0.8, f: 700, f1: 420, q: 0.6, vol: 0.03, a: 0.25 }); }
  else if (k === "sheaf") { nz({ dur: 0.13, f: 360, f1: 180, type: "lowpass", vol: 0.13, a: 0.003 }); patter(7, 0, 0.16, 0.035); }
  else if (k === "sit") { tn({ dur: 0.12, f: 110, f1: 60, vol: 0.06, a: 0.002 }); patter(6, 0, 0.14, 0.03); }
  else if (k === "tug") patter(5, 0, 0.16, 0.03);
  else if (k === "plant") { tn({ dur: 0.13, f: 130, f1: 60, vol: 0.08, a: 0.002 }); nz({ dur: 0.03, f: 900, q: 1.4, vol: 0.05, a: 0.001 }); }
  else if (k === "sow") { nz({ dur: 0.12, f: 1500, f1: 2400, q: 0.7, vol: 0.026, a: 0.04 }); patter(5, 0.26, 0.14, 0.022); }
  else if (/^foot/.test(k)) { nz({ dur: 0.05, f: 400, f1: 250, type: "lowpass", vol: 0.05, a: 0.004 }); if (k[4] === "1") patter(2, 0.02, 0.05, 0.012); }
  else if (/^step/.test(k)) { nz({ dur: 0.06, f: 500, f1: 260, type: "lowpass", vol: 0.07, a: 0.003 }); patter(3, 0, 0.09, 0.018); }
  else { nz({ dur: 0.42, f: 420, f1: 1700, type: "lowpass", vol: 0.2, a: 0.09 }); patter(9, 0.08, 0.4, 0.09); }
}
/* 「拜年队」：slap 斗方「啪」贴上去、ding 分灵打中的小镲、drum 号令的大鼓、carpet 红毯铺开、hop 踩小鼓、crown 称王：一通锣鼓，上面一句唢呐 */
function festa(k) {
  const drum = (at, v, f = 120) => { tn({ at, dur: 0.24, f, f1: f * 0.5, vol: v, a: 0.002 }); nz({ at, dur: 0.05, f: 700, type: "lowpass", vol: v * 0.9, a: 0.001 }); }, cym = (at, v, d = 0.16) => nz({ at, dur: d, f: 5600, type: "highpass", vol: v, a: 0.001 }), gong = (at, v) => { for (const [f, w, d] of [[311, 1, 0.9], [466, 0.5, 0.7], [740, 0.35, 0.5]]) tn({ at, dur: d, f, f1: f * 0.96, vol: v * w, a: 0.003 }); };
  if (k === "slap") { nz({ dur: 0.045, f: 1500, q: 0.8, vol: 0.13, a: 0.001 }); tn({ dur: 0.07, f: 300, f1: 170, type: "triangle", vol: 0.07, a: 0.001 }); cym(0.01, 0.022, 0.08); }
  else if (k === "ding") { cym(0, 0.03, 0.07); tn({ dur: 0.12, f: rnd(1150, 1250), vol: 0.018, a: 0.001 }); }
  else if (k === "drum") { drum(0, 0.34, 104); drum(0.13, 0.2, 130); cym(0.13, 0.05); }
  else if (k === "carpet") { nz({ dur: 0.26, f: 500, f1: 1500, q: 0.5, vol: 0.12, a: 0.04 }); tn({ dur: 0.07, f: 180, f1: 110, vol: 0.09, a: 0.002 }); }
  else if (k === "hop") { drum(0, 0.17, 190); cym(0.01, 0.02, 0.06); }
  else { gong(0, 0.1); [0, 0.14, 0.28, 0.35, 0.42, 0.56, 0.7, 0.84].forEach((at, i) => { drum(at, i % 2 ? 0.13 : 0.2, i % 2 ? 150 : 112); cym(at, i % 2 ? 0.03 : 0.05, 0.09); }); [[0.1, 587], [0.24, 698], [0.38, 784], [0.52, 698], [0.62, 784], [0.74, 1047]].forEach(([at, f], i) => tn({ at, dur: i === 5 ? 0.42 : 0.13, f, type: "sawtooth", lp: 2300, vol: 0.03, a: 0.012, vib: [7, 9] })); }
}
/* 「烟花」：pop 普攻一响（n 第几响，一响比一响低）、bang 重的一响、launch 窜出去、spin 地老鼠、save 钟一格一格走、year 零点：钟声 + 满天烟花、show 强化连着放、out 灭了 */
function crackers(k, n = 0) {
  const crack = (at, d, m, v) => { for (let i = 0; i < m; i++) nz({ at: at + d * (i + rnd(0, 0.8)) / m, dur: 0.012, f: rnd(3000, 6800), q: 2, vol: v * (1 - 0.6 * i / m), a: 0.001 }); }, boom = (at, v, f = 95) => { tn({ at, dur: 0.24, f, f1: f * 0.42, vol: v, a: 0.002 }); nz({ at, dur: 0.12, f: 900, f1: 260, type: "lowpass", vol: v * 1.15, a: 0.002 }); }, whee = (at, d, v, a = 620, b = 1900) => tn({ at, dur: d, f: a, f1: b, vol: v, a: 0.02 });
  if (k === "pop") { boom(0, 0.12, [190, 165, 130][n % 3]); crack(0.02, 0.09, 4, 0.05); }
  else if (k === "bang") { boom(0, 0.24, 105); crack(0.04, 0.24, 9, 0.07); }
  else if (k === "launch") { nz({ dur: 0.3, f: 900, f1: 3200, q: 0.6, vol: 0.13, a: 0.02 }); whee(0.01, 0.26, 0.03); crack(0.04, 0.24, 6, 0.04); }
  else if (k === "spin") { tn({ dur: 0.34, f: 520, f1: 980, type: "sawtooth", lp: 1600, vol: 0.03, a: 0.01, vib: [32, 140] }); crack(0, 0.3, 9, 0.05); }
  else if (k === "save") { for (let i = 0; i < 6; i++) tn({ at: 0.1 + i * 0.09, dur: 0.03, f: i % 2 ? 1560 : 1900, type: "square", lp: 3200, vol: 0.028, a: 0.001 }); tn({ at: 0.66, dur: 0.9, f: 523, vol: 0.05, a: 0.003 }); tn({ at: 0.66, dur: 0.6, f: 1310, vol: 0.02, a: 0.003 }); crack(0.7, 0.3, 6, 0.035); }
  else if (k === "year") { for (const [f, v, d] of [[262, 0.1, 1.7], [392, 0.05, 1.3], [660, 0.034, 1], [1047, 0.02, 0.7]]) tn({ dur: d, f, vol: v, a: 0.003 }); boom(0.26, 0.34, 78); crack(0.32, 0.5, 14, 0.07); for (const [at, v] of [[0.5, 0.16], [0.68, 0.18]]) { whee(at - 0.2, 0.18, 0.016); boom(at, v, 100); crack(at + 0.05, 0.32, 8, 0.045); } }
  else if (k === "show") { nz({ dur: 0.5, f: 2600, f1: 5200, type: "highpass", vol: 0.05, a: 0.05 }); for (let i = 0; i < 3; i++) { boom(0.06 + i * 0.3, 0.13, 120 - i * 10); crack(0.1 + i * 0.3, 0.2, 5, 0.04); } }
  else nz({ dur: 0.5, f: 2400, f1: 500, q: 0.5, vol: 0.07, a: 0.01 });
}
/* 「灯芯」：hit 火烫一下、thump 重的一下、dash 一道火掠过去、step 踩在纸灯上、slam 一圈火烧开、life 五盏灯一盏盏点着、dawn 先「噗」地灭了、停一拍、「呼」地又着起来、burn 强化、out 灭了 */
function candle(k) {
  const whoof = (at, v, d = 0.3, a = 260, b = 1100) => { nz({ at, dur: d, f: a, f1: b, type: "lowpass", vol: v, a: d * 0.22 }); nz({ at: at + d * 0.2, dur: d * 0.7, f: b * 1.6, q: 0.6, vol: v * 0.3, a: d * 0.2 }); }, crack = (at, d, m, v) => { for (let i = 0; i < m; i++) nz({ at: at + rnd(0, d), dur: 0.011, f: rnd(2200, 4800), q: 2.2, vol: v * rnd(0.6, 1.1), a: 0.001 }); }, paper = (at, v) => { nz({ at, dur: 0.05, f: 1500, f1: 700, q: 0.9, vol: v, a: 0.002 }); tn({ at, dur: 0.05, f: 260, f1: 170, type: "triangle", vol: v * 0.6, a: 0.001 }); }, lamp = (at, f, v, d = 0.4) => { tn({ at, dur: d, f, type: "triangle", vol: v, a: 0.008 }); tn({ at, dur: d * 0.6, f: f * 2, vol: v * 0.4, a: 0.008 }); };
  if (k === "hit") { nz({ dur: 0.09, f: 2900, f1: 900, q: 0.7, vol: 0.12, a: 0.002 }); crack(0.01, 0.08, 3, 0.055); }
  else if (k === "thump") { whoof(0, 0.26, 0.2, 200, 900); tn({ dur: 0.13, f: 145, f1: 62, vol: 0.14, a: 0.002 }); crack(0.02, 0.18, 7, 0.06); }
  else if (k === "dash") { whoof(0, 0.2, 0.26, 420, 1700); [0.04, 0.1, 0.16].forEach((at, i) => lamp(at, [587, 698, 880][i], 0.012, 0.14)); }
  else if (k === "step") { paper(0, 0.13); lamp(0.02, 784, 0.03, 0.22); }
  else if (k === "slam") { whoof(0, 0.32, 0.36, 160, 1200); tn({ dur: 0.18, f: 110, f1: 46, vol: 0.16, a: 0.002 }); crack(0.06, 0.34, 9, 0.055); }
  else if (k === "life") { nz({ dur: 0.4, f: 500, f1: 1400, q: 0.5, vol: 0.06, a: 0.15 }); [[0.2, 392], [0.29, 494], [0.38, 587]].forEach(([at, f], i) => { paper(at, 0.07); lamp(at, f, 0.042, 0.6); if (i) lamp(at + 0.015, f * 1.5, 0.018, 0.5); }); lamp(0.92, 784, 0.04, 0.7); }
  else if (k === "dawn") { nz({ dur: 0.09, f: 900, f1: 240, type: "lowpass", vol: 0.2, a: 0.002 }); whoof(0.22, 0.42, 0.5, 130, 1500); tn({ at: 0.23, dur: 0.3, f: 80, f1: 44, vol: 0.24, a: 0.004 }); [294, 392, 494, 587, 784].forEach((f, i) => lamp(0.3 + i * 0.11, f, 0.046, 1.1 - i * 0.1)); crack(0.3, 0.7, 8, 0.07); }
  else if (k === "gutter") { nz({ dur: 0.1, f: 1100, f1: 300, type: "lowpass", vol: 0.1, a: 0.003 }); whoof(0.12, 0.09, 0.18, 200, 800); crack(0.14, 0.12, 3, 0.035); } /* 残血挨一下：火矮下去又起来 */
  else if (k === "burn") { whoof(0, 0.34, 0.4, 220, 1700); [494, 587, 740, 988].forEach((f, i) => lamp(0.04 + i * 0.055, f, 0.032, 0.34)); crack(0.05, 0.4, 9, 0.05); }
  else { nz({ dur: 0.12, f: 1000, f1: 260, type: "lowpass", vol: 0.14, a: 0.004 }); nz({ at: 0.08, dur: 0.5, f: 2600, f1: 900, q: 0.4, vol: 0.03, a: 0.05 }); }
}
/* 「花开」：hit 剑打中、花叶一散，thump 重的，dash 一阵风卷着花瓣，step 踩在花上，slam 一圈花从地里冒出来，open 大花打开（一串往上的拨弦，底下是那口誓言钟），strike 劈下去，hold 血锁住了，guard 花环串好，drop 花环散了，out 倒下 */
function petal(k) {
  const rustle = (at, d, v, f = 2400, f1 = 4400) => nz({ at, dur: d, f, f1, q: 0.5, vol: v, a: d * 0.3 }), pluck = (f, v, at = 0, d = 0.5) => { tn({ at, dur: d, f: f * rnd(0.996, 1.004), type: "triangle", vol: v, a: 0.002 }); tn({ at, dur: d * 0.45, f: f * 2.005, vol: v * 0.4, a: 0.002 }); }, bell = (f, v, at = 0, d = 1) => { tn({ at, dur: d, f, vol: v, a: 0.004 }); tn({ at, dur: d * 0.6, f: f * 2.76, vol: v * 0.3, a: 0.003 }); };
  if (k === "hit") { rustle(0, 0.09, 0.1); pluck([784, 880, 1047][(Math.random() * 3) | 0], 0.026, 0.004, 0.2); }
  else if (k === "thump") { tn({ dur: 0.14, f: 130, f1: 58, vol: 0.15, a: 0.002 }); rustle(0.01, 0.2, 0.13, 1700, 3800); pluck(587, 0.034, 0.01, 0.34); pluck(880, 0.022, 0.05, 0.3); }
  else if (k === "dash") { rustle(0, 0.26, 0.12, 1300, 4600); [659, 784, 988].forEach((f, i) => pluck(f, 0.012, 0.03 + i * 0.05, 0.18)); }
  else if (k === "step") { pluck(523, 0.04, 0, 0.26); pluck(784, 0.034, 0.05, 0.3); rustle(0, 0.1, 0.07); }
  else if (k === "slam") { tn({ dur: 0.22, f: 105, f1: 44, vol: 0.18, a: 0.002 }); rustle(0.02, 0.34, 0.14, 900, 3600); [392, 494, 587, 784, 988].forEach((f, i) => pluck(f, 0.032, 0.03 + i * 0.045, 0.45)); }
  else if (k === "open") { bell(196, 0.09, 0, 1.5); bell(294, 0.04, 0.01, 1.2); rustle(0, 0.5, 0.11, 900, 4200); [392, 494, 587, 740, 784, 988, 1175].forEach((f, i) => pluck(f, 0.036, 0.04 + i * 0.05, 0.8 - i * 0.05)); }
  else if (k === "strike") { nz({ dur: 0.26, f: 900, f1: 240, type: "lowpass", vol: 0.24, a: 0.004 }); tn({ dur: 0.26, f: 96, f1: 42, vol: 0.22, a: 0.002 }); rustle(0.03, 0.42, 0.13, 1400, 4400); [587, 740, 880, 1175].forEach((f, i) => pluck(f, 0.03, 0.05 + i * 0.05, 0.4)); }
  else if (k === "hold") { bell(294, 0.08, 0, 1.1); bell(588, 0.036, 0.01, 0.9); rustle(0, 0.24, 0.12, 2600, 5200); pluck(1175, 0.034, 0.03, 0.6); pluck(1480, 0.026, 0.09, 0.6); }
  else if (k === "guard") { [587, 740, 880].forEach((f, i) => pluck(f, 0.034, i * 0.06, 0.4)); rustle(0, 0.2, 0.07); }
  else if (k === "drop") { rustle(0, 0.3, 0.1, 4200, 1500); [880, 659, 494].forEach((f, i) => pluck(f, 0.024, i * 0.05, 0.26)); }
  else { [494, 440, 392, 294].forEach((f, i) => pluck(f, 0.032, 0.1 + i * 0.2, 0.8)); rustle(0.3, 0.9, 0.05, 1500, 2600); }
}
/* 「怪盗」：hit 牌钉上去，thump 手套抓到了，dash 披风一卷，step 踩在牌上，slam 一圈牌甩开，sight 帽子被打飞（木塞「啵」一声加一声口哨），ready 帽子落回头上，steal 宝石到手，read 信丢出去、火漆「啪」地盖上，show 一阵小鼓、「当当」变出来，scare 心跳，out 倒下 */
function heist(k) {
  const flick = (at, v, f = 4600) => { nz({ at, dur: 0.028, f, f1: f * 0.55, q: 1, vol: v, a: 0.001 }); }, ding = (f, v, at = 0, d = 0.4) => { tn({ at, dur: d, f, vol: v, a: 0.002 }); tn({ at, dur: d * 0.5, f: f * 2.76, vol: v * 0.3, a: 0.002 }); }, cloth = (at, d, v) => nz({ at, dur: d, f: 420, f1: 1500, q: 0.5, vol: v, a: d * 0.25 }), pizz = (f, v, at = 0, d = 0.16) => { tn({ at, dur: d, f, type: "triangle", vol: v, a: 0.002 }); tn({ at, dur: d * 0.5, f: f * 2, vol: v * 0.3, a: 0.002 }); };
  if (k === "hit") { flick(0, 0.13); tn({ dur: 0.05, f: 520, f1: 300, type: "triangle", vol: 0.05, a: 0.001 }); }
  else if (k === "thump") { cloth(0, 0.1, 0.16); tn({ dur: 0.12, f: 150, f1: 70, vol: 0.13, a: 0.002 }); pizz(415, 0.05, 0.02); }
  else if (k === "dash") { cloth(0, 0.24, 0.17); flick(0.06, 0.05); pizz(311, 0.022, 0.02); pizz(370, 0.022, 0.09); }
  else if (k === "step") { flick(0, 0.1, 3800); pizz(466, 0.045); pizz(622, 0.04, 0.05); }
  else if (k === "slam") { tn({ dur: 0.2, f: 110, f1: 46, vol: 0.17, a: 0.002 }); cloth(0, 0.22, 0.14); for (let i = 0; i < 9; i++) flick(0.03 + i * 0.022, 0.065, 3000 + i * 260); }
  else if (k === "sight") { tn({ dur: 0.07, f: 260, f1: 820, vol: 0.12, a: 0.002 }); nz({ dur: 0.05, f: 900, q: 1, vol: 0.12, a: 0.001 }); tn({ at: 0.06, dur: 0.4, f: 700, f1: 1500, vol: 0.035, a: 0.03, glide: 0.3, vib: [9, 18] }); }
  else if (k === "ready") { cloth(0, 0.07, 0.07); ding(1245, 0.02, 0.02, 0.2); }
  else if (k === "steal") { [932, 1109, 1397, 1865].forEach((f, i) => ding(f, 0.03, i * 0.045, 0.34)); flick(0, 0.06); }
  else if (k === "read") { nz({ dur: 0.2, f: 1600, f1: 4200, q: 0.7, vol: 0.09, a: 0.05 }); tn({ at: 0.2, dur: 0.09, f: 180, f1: 90, vol: 0.15, a: 0.002 }); nz({ at: 0.2, dur: 0.05, f: 1500, q: 1, vol: 0.12, a: 0.001 }); pizz(311, 0.05, 0.26); pizz(370, 0.05, 0.36); pizz(466, 0.055, 0.46, 0.26); }
  else if (k === "show") { for (let i = 0; i < 6; i++) nz({ at: i * 0.026, dur: 0.03, f: 1900, q: 0.8, vol: 0.05 + i * 0.012, a: 0.001 }); for (const f of [466, 587, 698, 932]) tn({ at: 0.17, dur: 0.5, f, type: "triangle", vol: 0.036, a: 0.004 }); ding(1865, 0.026, 0.17, 0.7); nz({ at: 0.17, dur: 0.35, f: 6200, type: "highpass", vol: 0.04, a: 0.003 }); }
  else if (k === "scare") { for (const at of [0, 0.14, 0.42, 0.56]) tn({ at, dur: 0.1, f: 74, f1: 50, vol: 0.2, a: 0.004 }); pizz(622, 0.03, 0.04); pizz(587, 0.03, 0.12); }
  else { [466, 440, 415, 311].forEach((f, i) => pizz(f, 0.05, 0.05 + i * 0.16, 0.34)); cloth(0.7, 0.3, 0.07); }
}
/* 「锦鲤」：hit 尾巴拍一下水，thump 重的，dash 一道水滑过去，step 踩荷叶（啵），slam 一大片水，splash 池子冒出来，break 池子没了，warp 扎进水里又从那头冒出来，wave 一群鱼跟着浪，dive 鱼群扎进池子，life 归潮（一串往上的拨弦），out 倒下 */
function pond(k) {
  const slap = (at, v, f = 1900, d = 0.09) => { nz({ at, dur: d, f, f1: f * 0.4, q: 0.7, vol: v, a: 0.002 }); }, blip = (f, f1, v, at = 0, d = 0.07) => tn({ at, dur: d, f, f1, vol: v, a: 0.003 }), pluck = (f, v, at = 0, d = 0.5) => { tn({ at, dur: d, f, type: "triangle", vol: v, a: 0.002 }); tn({ at, dur: d * 0.45, f: f * 2.01, vol: v * 0.36, a: 0.002 }); }, wash = (at, d, v, f = 500, f1 = 2400) => nz({ at, dur: d, f, f1, q: 0.5, vol: v, a: d * 0.28 });
  if (k === "hit") { slap(0, 0.14, 2100, 0.07); blip(420, 980, 0.05, 0.012); }
  else if (k === "thump") { tn({ dur: 0.13, f: 140, f1: 62, vol: 0.15, a: 0.002 }); slap(0, 0.2, 1600, 0.14); blip(320, 860, 0.05, 0.03); pluck(880, 0.022, 0.02, 0.24); }
  else if (k === "dash") { wash(0, 0.26, 0.15, 700, 2800); blip(360, 820, 0.03, 0.06); }
  else if (k === "step") { blip(300, 760, 0.09, 0, 0.08); pluck(587, 0.03, 0.02, 0.24); }
  else if (k === "slam") { tn({ dur: 0.22, f: 104, f1: 44, vol: 0.18, a: 0.002 }); wash(0, 0.4, 0.22, 2600, 500); for (let i = 0; i < 6; i++) blip(rnd(260, 420), rnd(800, 1300), 0.032, 0.05 + i * 0.045); }
  else if (k === "splash") { wash(0, 0.32, 0.17, 2000, 600); blip(220, 700, 0.09, 0.01, 0.1); [587, 740, 880].forEach((f, i) => pluck(f, 0.026, 0.05 + i * 0.05, 0.36)); }
  else if (k === "break") { wash(0, 0.3, 0.16, 2400, 380); blip(620, 210, 0.06, 0.01, 0.14); }
  else if (k === "warp") { slap(0, 0.16, 1500, 0.12); blip(760, 230, 0.07, 0, 0.09); wash(0.03, 0.17, 0.12, 900, 3000); blip(240, 900, 0.09, 0.15, 0.09); slap(0.15, 0.15, 2200, 0.12); pluck(880, 0.034, 0.16, 0.34); pluck(1175, 0.026, 0.21, 0.36); }
  else if (k === "wave") { nz({ dur: 0.62, f: 320, f1: 1900, q: 0.5, vol: 0.27, a: 0.14 }); tn({ dur: 0.4, f: 74, f1: 130, vol: 0.16, a: 0.08 }); for (let i = 0; i < 9; i++) { slap(0.05 + i * 0.034, 0.05 + 0.03 * (i % 2), rnd(1500, 2600), 0.05); if (i % 2) blip(rnd(280, 420), rnd(800, 1300), 0.03, 0.05 + i * 0.034); } [440, 587, 740, 880].forEach((f, i) => pluck(f, 0.032, 0.04 + i * 0.05, 0.5)); }
  else if (k === "dive") { for (let i = 0; i < 6; i++) blip(rnd(520, 760), rnd(200, 280), 0.045, i * 0.034, 0.07); wash(0, 0.28, 0.12, 1800, 500); }
  else if (k === "life") { wash(0, 0.8, 0.16, 400, 2600); blip(220, 900, 0.09, 0.02, 0.12); [440, 587, 659, 740, 880, 1175, 1319].forEach((f, i) => pluck(f, 0.044, 0.08 + i * 0.075, 0.9 - i * 0.05)); for (const at of [0.2, 0.35, 0.5]) slap(at + 0.4, 0.09, 1700, 0.1); }
  /* 小动作，都很轻 */
  else if (/^bead/.test(k)) { blip(380 + 60 * k[4], 760 + 90 * k[4], 0.022, 0, 0.06); pluck([587, 659, 740, 880, 988, 1175][k[4]] || 880, 0.012, 0.02, 0.3); }
  else if (k === "pop") { slap(0, 0.06, 2400, 0.07); for (let i = 0; i < 4; i++) blip(rnd(520, 760), rnd(1100, 1500), 0.018, 0.02 + i * 0.04, 0.05); pluck(1175, 0.018, 0.01, 0.4); }
  else if (k === "petal") nz({ dur: 0.07, f: 3200, f1: 4600, q: 0.8, vol: 0.03, a: 0.02 });
  else if (k === "gleam") { pluck(1480, 0.014, 0, 0.3); pluck(1976, 0.01, 0.06, 0.35); }
  else if (k === "wing") tn({ dur: 0.5, f: 168, f1: 196, type: "sawtooth", lp: 900, vol: 0.014, a: 0.12, vib: [34, 26] });
  else if (k === "puff") nz({ dur: 0.26, f: 1500, f1: 900, q: 0.6, vol: 0.06, a: 0.05 });
  else if (k === "sit") { wash(0, 0.24, 0.05, 700, 1800); blip(260, 560, 0.05, 0.05, 0.1); pluck(440, 0.02, 0.1, 0.4); }
  else if (/^tap/.test(k)) { blip(430, 900, 0.03, 0, 0.05); slap(0, 0.03, 2600, 0.04); pluck([587, 659, 740, 880, 988, 1175][k[3]] || 587, 0.022, 0.01, 0.55); }
  else if (k === "foot") { blip(rnd(330, 400), rnd(640, 760), 0.018, 0, 0.05); slap(0, 0.014, 2600, 0.03); }
  else if (k === "glide") wash(0, 0.26, 0.036, 900, 2300);
  else { [587, 494, 440, 294].forEach((f, i) => pluck(f, 0.034, 0.08 + i * 0.2, 0.8)); wash(0.2, 0.9, 0.07, 900, 380); }
}
/* 「远航」：hit 浪拍上去，ram 船头撞上（木头闷响），hoist1–4 升一格帆（绞盘咔嗒，越来越高），full 满帆：布「嘭」地撑开、敲两下船钟，drop 掉一格，plant 桅杆立起来、甲板一块块落好，pull 收起来，sweep 抡一圈水，ship 一声船号加破浪，dark 灯灭了，crack 船舷裂一块，break 船舷碎了，ready 舵轮咔咔转、一声钟，wet 溅水，dash 踩板滑过去，step 踩水，slam 船锚砸地，out 浪退了、远处一声钟 */
function seaway(k) {
  const surf = (at, d, v, f = 700, f1 = 2400) => nz({ at, dur: d, f, f1, q: 0.5, vol: v, a: d * 0.28 }), plop = (at, v, f = 360) => tn({ at, dur: 0.07, f, f1: f * 2.1, vol: v, a: 0.003 }), knock = (at, v, f = 260) => { tn({ at, dur: 0.09, f, f1: f * 0.7, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.03, f: f * 5, q: 1.4, vol: v * 0.8, a: 0.001 }); }, click = (at, v, f = 1500) => { nz({ at, dur: 0.016, f, q: 2, vol: v, a: 0.001 }); tn({ at, dur: 0.02, f: f * 0.6, type: "triangle", vol: v * 0.5, a: 0.001 }); };
  const bell = (at, v, f = 1046, d = 0.9) => { tn({ at, dur: d, f, vol: v, a: 0.002 }); tn({ at, dur: d * 0.6, f: f * 2.4, vol: v * 0.4, a: 0.002 }); tn({ at, dur: d * 0.35, f: f * 3.9, vol: v * 0.2, a: 0.001 }); }, horn = (at, d, f, v) => { tn({ at, dur: d, f, type: "sawtooth", lp: 620, vol: v, a: 0.07, vib: [5, f * 0.008] }); tn({ at, dur: d, f: f * 1.5, type: "sawtooth", lp: 700, vol: v * 0.5, a: 0.09 }); }, flap = (at, v) => { nz({ at, dur: 0.07, f: 520, f1: 1500, q: 0.6, vol: v, a: 0.012 }); };
  if (k === "hit") { nz({ dur: 0.1, f: 1900, f1: 700, q: 0.6, vol: 0.13, a: 0.002 }); plop(0.01, 0.05, rnd(320, 420)); }
  else if (k === "ram") { knock(0, 0.17, 170); nz({ dur: 0.2, f: 1600, f1: 420, q: 0.5, vol: 0.18, a: 0.003 }); plop(0.05, 0.05, 280); }
  else if (/^hoist/.test(k)) { const n = +k[5] || 1; for (let i = 0; i < 3; i++) click(i * 0.034, 0.08, 1300 + n * 160 + i * 90); flap(0.08, 0.07); tn({ at: 0.09, dur: 0.12, f: [392, 440, 523, 587][n - 1] || 587, type: "triangle", vol: 0.05, a: 0.004 }); }
  else if (k === "full") { for (let i = 0; i < 3; i++) click(i * 0.03, 0.08, 1900 + i * 100); nz({ at: 0.09, dur: 0.16, f: 260, f1: 900, type: "lowpass", vol: 0.26, a: 0.008 }); flap(0.12, 0.13); bell(0.12, 0.045); bell(0.32, 0.05); }
  else if (k === "drop") { nz({ dur: 0.13, f: 2300, f1: 800, q: 0.8, vol: 0.11, a: 0.004 }); tn({ at: 0.02, dur: 0.12, f: 440, f1: 262, type: "triangle", vol: 0.05, a: 0.003 }); click(0.1, 0.07, 900); }
  else if (k === "plant") { knock(0, 0.26, 110); surf(0.02, 0.36, 0.17, 500, 1900); for (let i = 0; i < 5; i++) knock(0.07 + i * 0.045, 0.07, 240 + i * 34); flap(0.18, 0.1); }
  else if (k === "pull") { flap(0, 0.13); for (let i = 0; i < 4; i++) knock(0.04 + i * 0.05, 0.05, 330 - i * 34); surf(0.06, 0.24, 0.09, 1700, 500); }
  else if (k === "sweep") { surf(0, 0.4, 0.24, 420, 2100); flap(0.05, 0.12); plop(0.22, 0.05); plop(0.27, 0.04, 460); }
  else if (k === "ship") { horn(0, 0.62, 147, 0.085); nz({ dur: 0.85, f: 260, f1: 1700, q: 0.4, vol: 0.32, a: 0.12 }); tn({ dur: 0.36, f: 92, f1: 46, vol: 0.24, a: 0.01 }); knock(0.12, 0.13, 130); knock(0.24, 0.09, 180); for (let i = 0; i < 5; i++) plop(0.26 + i * 0.07, 0.03, rnd(260, 480)); bell(0.5, 0.04); }
  else if (k === "dark") { tn({ dur: 0.34, f: 523, f1: 196, type: "triangle", vol: 0.06, a: 0.006 }); nz({ dur: 0.12, f: 3600, f1: 900, q: 0.6, vol: 0.06, a: 0.004 }); }
  else if (k === "crack") { knock(0, 0.1, 380); click(0.02, 0.09, 1700); }
  else if (k === "break") { for (const [at, f] of [[0, 300], [0.03, 420], [0.07, 240], [0.11, 360]]) knock(at, 0.11, f); nz({ dur: 0.16, f: 2100, f1: 700, q: 0.7, vol: 0.13, a: 0.002 }); }
  else if (k === "ready") { for (let i = 0; i < 5; i++) click(i * 0.05, 0.05 + i * 0.006, 1100 + i * 90); bell(0.26, 0.05, 1175); }
  else if (k === "wet") { nz({ dur: 0.09, f: 1500, f1: 600, q: 0.6, vol: 0.09, a: 0.002 }); plop(0.02, 0.03, 460); }
  else if (k === "dash") { surf(0, 0.24, 0.17, 600, 2600); knock(0, 0.05, 420); }
  else if (k === "step") { plop(0, 0.08, 300); nz({ dur: 0.12, f: 1300, f1: 2600, q: 0.6, vol: 0.09, a: 0.004 }); }
  else if (k === "slam") { tn({ dur: 0.3, f: 104, f1: 40, vol: 0.28, a: 0.002 }); for (const f of [233, 392, 610]) tn({ at: 0.004, dur: 0.5, f, vol: 0.034, a: 0.002 }); surf(0.02, 0.42, 0.2, 480, 1800); knock(0.05, 0.08, 200); }
  else { surf(0, 1.1, 0.13, 1500, 320); bell(0.35, 0.035, 784, 1.5); bell(1.05, 0.028, 784, 1.5); }
}
/* 「货郎」的货担：hit 小木头磕一下，bang 陀螺砸上去，drum 拨浪鼓，bell 走路时箱角的铃，tap 拿小棍敲一下，peck 八哥啄草帽，squawk 八哥「嘎」一声，gleam 眼镜擦亮了，joy 赢了，school 棚子撑开、摇上课铃，flip 木牌翻一块，ready 该上课了，ouch 挨打、箱子里一阵响，dash 彩带呼一下、一路铃响，copter / copter2 跳、第二跳：大竹蜻蜓转起来，crack 箱子裂了、sew 钉好了，robe 换形态，cart 箱子蹦上独轮车、squeak / wheel 推着走、滑着跑，slam 一箱子东西砸在地上，land 落地箱子一颠，out 货担翻了。
   p- 开头的是货：shoot-0 竹蜻蜓、1 铃铛、2 陀螺弹出去，pick 抽屉推回去，owe 撕一张条子，call 拉绳子，chalk 粉笔头 */
function stall(k) {
  const wood = (at, v, f = 620) => { tn({ at, dur: 0.05, f, f1: f * 0.8, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.02, f: f * 3.4, q: 1.6, vol: v * 0.8, a: 0.001 }); }, ding = (at, v, f = 2093, d = 0.3) => { tn({ at, dur: d, f, vol: v, a: 0.001 }); tn({ at, dur: d * 0.5, f: f * 2.71, vol: v * 0.32, a: 0.001 }); }, puff = (at, d, v, f = 420, f1 = 1700) => nz({ at, dur: d, f, f1, q: 0.5, vol: v, a: d * 0.25 }), clatter = (at, n, v, d = 0.3) => { for (let i = 0; i < n; i++) wood(at + d * (i + rnd(0, 0.8)) / n, v * rnd(0.5, 1), rnd(420, 980)); };
  const rattle = (at, v) => { for (const [d, f] of [[0, 520], [0.075, 470], [0.15, 520], [0.225, 470]]) { tn({ at: at + d, dur: 0.045, f, f1: f * 0.7, type: "triangle", vol: v, a: 0.001 }); nz({ at: at + d, dur: 0.025, f: 1500, q: 1.1, vol: v * 0.9, a: 0.001 }); } }, caw = (at, v, f = 980, d = 0.16) => { tn({ at, dur: d, f, f1: f * 0.66, type: "sawtooth", lp: 2600, vol: v, a: 0.008, vib: [34, f * 0.12] }); nz({ at, dur: d * 0.8, f: f * 2.2, q: 2.2, vol: v * 0.7, a: 0.006 }); }, chime = (at, v) => { for (let i = 0; i < 3; i++) ding(at + i * rnd(0.05, 0.08), v * (1 - i * 0.2), rnd(1900, 2500), 0.22); };
  if (k === "hit") { wood(0, 0.12, rnd(560, 760)); ding(0.005, 0.02, rnd(2200, 2700), 0.12); }
  else if (k === "bang") { wood(0, 0.16, 320); tn({ dur: 0.14, f: 170, f1: 80, vol: 0.18, a: 0.001 }); ding(0.01, 0.03, 1760, 0.2); clatter(0.02, 3, 0.05, 0.12); }
  else if (k === "drum") rattle(0, 0.1);
  else if (k === "bell") ding(0, 0.012, rnd(2100, 2350), 0.18);
  else if (k === "tap") wood(0, 0.07, 1100);
  else if (k === "peck") { wood(0, 0.04, 1500); nz({ at: 0.01, dur: 0.05, f: 4200, q: 0.9, vol: 0.03, a: 0.002 }); }
  else if (k === "squawk") { caw(0, 0.075, 1040, 0.13); caw(0.15, 0.08, 880, 0.2); }
  else if (k === "gleam") { ding(0, 0.02, 3136, 0.35); ding(0.05, 0.016, 4186, 0.3); }
  else if (k === "joy") { rattle(0, 0.11); rattle(0.42, 0.11); [523, 659, 784, 1047].forEach((f, i) => tn({ at: 0.05 + i * 0.11, dur: 0.24, f, type: "triangle", vol: 0.05, a: 0.004 })); caw(0.62, 0.05, 1100, 0.12); chime(0.7, 0.03); }
  else if (k === "school") { puff(0, 0.3, 0.16, 300, 1500); clatter(0.05, 5, 0.09, 0.26); nz({ at: 0.24, dur: 0.09, f: 900, f1: 500, q: 0.7, vol: 0.16, a: 0.002 }); for (let i = 0; i < 7; i++) ding(0.34 + i * 0.085, 0.045 * (1 - i * 0.07), i % 2 ? 1568 : 1760, 0.3); }
  else if (k === "flip") { wood(0, 0.045, 900); wood(0.05, 0.03, 760); }
  else if (k === "crack") { nz({ dur: 0.05, f: 1900, q: 0.8, vol: 0.2, a: 0.001 }); wood(0.01, 0.14, 300); wood(0.06, 0.09, 240); clatter(0.08, 6, 0.07, 0.3); caw(0.1, 0.04, 1180, 0.1); } /* 箱子裂了 */
  else if (k === "sew") { wood(0, 0.11, 760); wood(0.13, 0.12, 760); wood(0.26, 0.13, 820); ding(0.3, 0.02, 2093, 0.25); } /* 叮叮叮钉块新木板 */
  else if (k === "robe") { puff(0, 0.2, 0.14, 500, 2600); for (let i = 0; i < 6; i++) wood(0.05 + i * 0.032, 0.05, 1500 + (i % 3) * 180); } /* 布一甩，算盘珠子一阵响 */
  else if (k === "cart") { clatter(0, 4, 0.08, 0.16); wood(0.14, 0.12, 300); }
  else if (k === "squeak") { tn({ dur: 0.07, f: rnd(1250, 1400), f1: rnd(1650, 1800), type: "triangle", vol: 0.012, a: 0.012 }); wood(0.02, 0.022, 420); }
  else if (k === "wheel") { wood(0, 0.04, rnd(300, 420)); wood(0.05, 0.03, rnd(360, 480)); ding(0.02, 0.008, 2200, 0.12); }
  else if (k === "copter" || k === "copter2") { const b = k === "copter2", n = b ? 9 : 5; for (let i = 0; i < n; i++) nz({ at: i * (b ? 0.026 : 0.036), dur: 0.03, f: 800 + i * (b ? 300 : 220), q: 0.9, vol: (b ? 0.12 : 0.085) * (1 - i / (n + 4)), a: 0.004 }); if (b) { chime(0.05, 0.022); caw(0.08, 0.03, 1250, 0.1); } } /* 竹蜻蜓：呼呼呼越转越快 */
  else if (k === "ready") { for (let i = 0; i < 5; i++) ding(i * 0.08, 0.03, i % 2 ? 1568 : 1760, 0.26); caw(0.3, 0.03, 1100, 0.1); }
  else if (k === "ouch") { clatter(0, 3, 0.07, 0.1); ding(0.02, 0.016, 2000, 0.14); caw(0.04, 0.03, 1250, 0.08); }
  else if (k === "dash") { puff(0, 0.22, 0.13, 500, 2400); chime(0.02, 0.018); }
  else if (k === "step") { for (let i = 0; i < 5; i++) nz({ at: i * 0.036, dur: 0.034, f: 900 + i * 260, q: 0.9, vol: 0.09 * (1 - i * 0.12), a: 0.004 }); wood(0, 0.06, 700); }
  else if (k === "slam") { tn({ dur: 0.3, f: 110, f1: 48, vol: 0.3, a: 0.002 }); nz({ dur: 0.2, f: 700, f1: 260, type: "lowpass", vol: 0.24, a: 0.002 }); clatter(0.02, 8, 0.1, 0.34); chime(0.08, 0.04); }
  else if (k === "land") { clatter(0, 2, 0.035, 0.07); ding(0.01, 0.012, 2000, 0.14); }
  else if (k === "out") { clatter(0.05, 9, 0.1, 0.6); chime(0.2, 0.035); ding(0.9, 0.02, 1319, 0.9); caw(0.75, 0.035, 760, 0.3); }
  else if (k === "p-0") { for (let i = 0; i < 4; i++) nz({ at: i * 0.026, dur: 0.026, f: 1300 + i * 300, q: 1, vol: 0.08, a: 0.003 }); wood(0, 0.06, 980); }
  else if (k === "p-1") { ding(0, 0.06, rnd(2000, 2150), 0.22); wood(0, 0.045, 860); }
  else if (k === "p-2") { wood(0, 0.11, 480); tn({ at: 0.01, dur: 0.16, f: 240, f1: 420, type: "triangle", vol: 0.07, a: 0.01 }); puff(0, 0.14, 0.07, 700, 1900); }
  else if (k === "p-pick") { wood(0, 0.035, 1250); nz({ at: 0.006, dur: 0.03, f: 900, q: 0.8, vol: 0.035, a: 0.002 }); }
  else if (k === "p-owe") { nz({ dur: 0.05, f: 3400, q: 0.8, vol: 0.1, a: 0.001 }); nz({ at: 0.04, dur: 0.08, f: 4600, f1: 2200, q: 0.9, vol: 0.07, a: 0.003 }); tn({ at: 0.05, dur: 0.14, f: 520, f1: 330, type: "triangle", vol: 0.045 }); }
  else if (k === "p-call") { puff(0, 0.3, 0.13, 700, 2800); clatter(0.04, 7, 0.07, 0.3); chime(0.06, 0.028); tn({ dur: 0.12, f: 230, f1: 420, type: "triangle", vol: 0.09, a: 0.003 }); }
  else if (k === "p-chalk") { nz({ dur: 0.05, f: 2600, q: 1.6, vol: 0.2, a: 0.001 }); tn({ dur: 0.05, f: 1400, f1: 700, type: "square", lp: 2400, vol: 0.05, a: 0.001 }); nz({ at: 0.03, dur: 0.16, f: 5200, type: "highpass", vol: 0.045 }); caw(0.02, 0.035, 1200, 0.07); }
}
/* 「元宵」的花灯会：hit 竹竿敲上去、火星一蹦，bang 大一点带一下小鼓，dragon 舞龙的锣鼓点，baa 羊灯「咩」一声（那几夜），eep 怕得「咩」了一小声，bell 走路时灯底下的小铃，joy 赢了：锣鼓加两声咩，mount 灯山一排排亮起来，snuff 灭一排，ready 孔明灯升起来，ouch 挨打：灯纸一抖，dash 灯呼地拽过去，tug / tug2 跳、第二跳：灯拽着他往上蹿，slam 打铁花，out 散场：灯灭了、远处一声锣。
   l- 开头的是靠山：lamp 照一下，take 一盏大花灯点亮了，full 满了，stab / stab2 捅穿灯纸、火星在那人身上炸开，gone 灯灭了，mad 发疯，brave 鼓点，dead 装死 */
const TUNE = [784, 880, 1047, 880, 784, 659, 587, 659, 784, 880, 784, 587, 659, 523, 587, 784]; let tuneN = 0;
function fair(k) {
  const tap = (at, v, f = 700) => { tn({ at, dur: 0.05, f, f1: f * 0.86, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.018, f: f * 3, q: 1.8, vol: v * 0.9, a: 0.001 }); }, spit = (at, n, v, d = 0.3) => { for (let i = 0; i < n; i++) nz({ at: at + d * (i + rnd(0, 0.9)) / n, dur: 0.02, f: rnd(2600, 5200), q: 1.1, vol: v * rnd(0.5, 1), a: 0.001 }); }, puff = (at, d, v, f = 420, f1 = 1700) => nz({ at, dur: d, f, f1, q: 0.5, vol: v, a: d * 0.25 });
  const drum = (at, v, f = 140) => { tn({ at, dur: 0.17, f, f1: f * 0.5, vol: v, a: 0.002 }); nz({ at, dur: 0.05, f: 800, f1: 300, type: "lowpass", vol: v * 0.7, a: 0.001 }); }, gong = (at, v, f = 540, up = 1.1, d = 0.4) => { for (const [m, w] of [[1, 1], [1.49, 0.5], [2.31, 0.32], [3.17, 0.14]]) tn({ at, dur: d * (1.1 - m * 0.12), f: f * m, f1: f * m * up, vol: v * w, a: 0.002 }); nz({ at, dur: 0.04, f: f * 5, q: 0.8, vol: v * 0.8, a: 0.001 }); };
  const cha = (at, v) => nz({ at, dur: 0.1, f: 5600, q: 0.7, vol: v, a: 0.002 }), ding = (at, v, f = 1760, d = 0.35) => { tn({ at, dur: d, f, vol: v, a: 0.001 }); tn({ at, dur: d * 0.5, f: f * 2.76, vol: v * 0.35, a: 0.001 }); }, baa = (at, v, f = 330, d = 0.42) => { tn({ at, dur: d, f, f1: f * 0.9, type: "sawtooth", lp: 1150, vol: v, a: 0.03, vib: [10, f * 0.07] }); tn({ at, dur: d * 0.9, f: f * 2, f1: f * 1.8, type: "triangle", vol: v * 0.35, a: 0.04, vib: [10, f * 0.12] }); }, tear = (at, v) => { nz({ at, dur: 0.05, f: 2600, q: 0.8, vol: v, a: 0.001 }); nz({ at: at + 0.03, dur: 0.14, f: 3200, f1: 1100, q: 0.9, vol: v * 0.7, a: 0.004 }); };
  if (k === "hit") { tap(0, 0.1, rnd(640, 760)); spit(0.005, 3, 0.085, 0.07); }
  else if (k === "bang") { tap(0, 0.12, 520); drum(0, 0.15, 150); spit(0.01, 6, 0.1, 0.14); }
  else if (k === "dragon") { drum(0, 0.16, 130); drum(0.09, 0.12, 165); cha(0.09, 0.06); gong(0.17, 0.045, 620); puff(0, 0.3, 0.13, 500, 1900); }
  else if (k === "baa") { baa(0.02, 0.1, 294, 0.5); puff(0, 0.3, 0.14, 300, 1900); spit(0.05, 7, 0.07, 0.4); }
  else if (k === "eep") baa(0, 0.045, 494, 0.24);
  else if (k === "bell") ding(0, 0.011, rnd(2050, 2250), 0.16);
  else if (k === "tune") ding(0, 0.014, TUNE[tuneN++ % TUNE.length], 0.26); /* 遛羊：小铃一步一个音，连起来是一支小曲 */
  else if (k === "mask" || k === "mask2") { const b = k === "mask2"; puff(0, 0.16, 0.13, 600, 2600); tap(0.07, 0.09, b ? 420 : 760); cha(0.08, 0.05); gong(0.08, b ? 0.06 : 0.032, b ? 392 : 784, b ? 0.84 : 1.16, 0.35); if (b) drum(0.08, 0.14, 120); } /* 换形态：布一甩，面具翻下来 */
  else if (k === "rip") { tear(0, 0.15); puff(0.02, 0.24, 0.1, 700, 2300); spit(0.04, 6, 0.07, 0.25); baa(0.05, 0.03, 440, 0.2); } /* 灯纸破了 */
  else if (k === "paste") { tap(0, 0.07, 900); nz({ at: 0.03, dur: 0.07, f: 3000, q: 0.8, vol: 0.05, a: 0.01 }); ding(0.1, 0.022, 1568, 0.3); } /* 贴上红纸 */
  else if (k === "kong") { puff(0, 0.5, 0.07, 260, 900); ding(0.05, 0.02, [880, 988, 1175, 1319, 1568][Math.floor(rnd(0, 4.99))], 0.7); } /* 放一盏孔明灯 */
  else if (k === "joy") { for (const [at, f] of [[0, 150], [0.14, 150], [0.28, 190], [0.36, 190], [0.44, 150]]) drum(at, 0.12, f); cha(0.14, 0.05); cha(0.44, 0.06); gong(0.44, 0.05, 587); baa(0.62, 0.06, 392, 0.3); baa(1, 0.05, 440, 0.24); }
  else if (k === "mount") { for (let i = 0; i < 5; i++) { const at = i * 0.085; puff(at, 0.12, 0.09, 420 + i * 120, 1500 + i * 200); ding(at + 0.02, 0.03, [587, 659, 784, 880, 1175][i], 0.5); drum(at, 0.08 + i * 0.02, 130 + i * 8); } gong(0.46, 0.085, 440, 0.94, 0.9); cha(0.46, 0.09); spit(0.5, 12, 0.06, 0.6); }
  else if (k === "snuff") { puff(0, 0.14, 0.07, 1500, 420); tn({ dur: 0.16, f: 392, f1: 262, type: "triangle", vol: 0.045, a: 0.004 }); tap(0.01, 0.05, 420); }
  else if (k === "ready") { puff(0, 0.5, 0.06, 300, 900); [880, 1175, 1319].forEach((f, i) => ding(0.05 + i * 0.09, 0.03, f, 0.5)); }
  else if (k === "ouch") { nz({ dur: 0.05, f: 2100, q: 0.9, vol: 0.08, a: 0.001 }); ding(0.01, 0.014, 1900, 0.14); }
  else if (k === "dash") { puff(0, 0.24, 0.15, 480, 2300); spit(0.04, 4, 0.05, 0.16); ding(0.02, 0.012, 2200, 0.14); }
  else if (k === "tug") { puff(0, 0.24, 0.12, 300, 1500); tap(0.03, 0.05, 520); ding(0.03, 0.012, 1480, 0.2); } /* 跳：羊灯鼓起来，绳子一绷 */
  else if (k === "tug2") { puff(0, 0.34, 0.17, 260, 2100); tap(0.02, 0.07, 440); spit(0.05, 7, 0.07, 0.3); baa(0.05, 0.05, 440, 0.24); } /* 第二跳：喷一口火，羊叫一声 */
  else if (k === "slam") { drum(0, 0.28, 104); gong(0.01, 0.06, 392, 0.9, 0.5); spit(0.02, 18, 0.12, 0.42); cha(0.02, 0.08); }
  else if (k === "out") { puff(0, 0.5, 0.1, 1400, 260); tear(0.02, 0.08); tn({ at: 0.05, dur: 0.5, f: 392, f1: 196, type: "triangle", vol: 0.05, a: 0.01 }); gong(0.6, 0.032, 330, 0.95, 1.3); }
  else if (k === "l-lamp") { puff(0, 0.26, 0.13, 500, 2400); ding(0.01, 0.045, 1175, 0.4); ding(0.07, 0.03, 1568, 0.35); baa(0.04, 0.04, 392, 0.2); }
  else if (k === "l-take") { puff(0, 0.34, 0.14, 260, 1300); [392, 494, 587, 784].forEach((f, i) => ding(0.04 + i * 0.06, 0.03, f, 0.5)); drum(0.28, 0.12, 120); }
  else if (k === "l-full") { ding(0, 0.05, 1175, 0.5); ding(0.09, 0.045, 1568, 0.5); cha(0.09, 0.04); }
  else if (k === "l-stab" || k === "l-stab2") { const b = k === "l-stab2"; tear(0, b ? 0.24 : 0.17); tap(0, 0.12, 380); puff(0.03, 0.12, 0.1, 900, 2600); tn({ at: 0.07, dur: b ? 0.36 : 0.2, f: b ? 140 : 180, f1: b ? 42 : 80, vol: b ? 0.34 : 0.2, a: 0.002 }); spit(0.07, b ? 20 : 9, b ? 0.14 : 0.09, b ? 0.5 : 0.25); if (b) { gong(0.08, 0.075, 466, 0.86, 0.6); nz({ at: 0.07, dur: 0.3, f: 600, f1: 180, type: "lowpass", vol: 0.26, a: 0.003 }); } }
  else if (k === "l-gone") { puff(0, 0.34, 0.1, 1500, 300); tn({ dur: 0.3, f: 330, f1: 165, type: "triangle", vol: 0.06, a: 0.01 }); }
  else if (k === "l-mad") { tear(0, 0.1); tn({ dur: 0.5, f: 120, f1: 210, type: "sawtooth", lp: 700, vol: 0.13, a: 0.03 }); nz({ dur: 0.45, f: 500, f1: 1200, q: 1.2, vol: 0.12, a: 0.04 }); }
  else if (k === "l-brave") { for (const at of [0, 0.15, 0.3, 0.375, 0.45]) drum(at, 0.2, at > 0.4 ? 98 : 120); gong(0.45, 0.06, 523, 1.08); cha(0.45, 0.07); }
  else if (k === "l-dead") { nz({ dur: 0.16, f: 320, type: "lowpass", vol: 0.2, a: 0.002 }); baa(0.06, 0.04, 262, 0.3); }
}
/* 「糖霜」：blow / blow2 吹泡泡糖（第二跳先啪地破掉再吹），pop 破了，rip 袋子破，crack 糖裂了，ice 糖霜补上，hide 钻进袋子，hop 套着袋子蹦，bake 变姜饼人（烤箱叮一声），crunch 碎成渣，snowman 变雪人，
   skip 蹦蹦跳的脚步，roll 雪球咯吱咯吱，lick 舔一口，shake 摇盒子，boing 弹簧，giggle 咯咯笑，ah 啊……，achoo 嚏，pat 拍雪，tada 堆好了，jingle 打光了，ready 彩灯亮了 */
function candy(k) {
  const bell = (at, f, v, d = 0.22) => { tn({ at, dur: d, f, vol: v, a: 0.001 }); tn({ at, dur: d * 0.5, f: f * 2.76, vol: v * 0.3, a: 0.001 }); }, crisp = (at, v, f = 2600) => nz({ at, dur: 0.028, f: f * rnd(0.8, 1.25), q: 1.5, vol: v, a: 0.001 }), cloth = (at, d, v) => nz({ at, dur: d, f: 700, f1: 1900, q: 0.6, vol: v, a: d * 0.3 }), soft = (at, d, v) => nz({ at, dur: d, f: 620, f1: 260, type: "lowpass", vol: v, a: 0.004 }), pop = (at, v) => { nz({ at, dur: 0.03, f: 1900, q: 0.8, vol: v, a: 0.001 }); tn({ at, dur: 0.06, f: 920, f1: 240, type: "triangle", vol: v * 0.7, a: 0.001 }); }, blow = (at, d, f, f1, v) => { tn({ at, dur: d, f, f1, vol: v, a: d * 0.3, vib: [26, f * 0.03] }); nz({ at, dur: d, f: 900, f1: 2200, q: 0.7, vol: v * 1.1, a: d * 0.3 }); };
  if (k === "blow") blow(0, 0.2, 250, 620, 0.07);
  else if (k === "blow2") { pop(0, 0.14); blow(0.05, 0.26, 230, 900, 0.085); bell(0.1, 2093, 0.018); }
  else if (k === "pop") pop(0, 0.15);
  else if (k === "rip") { nz({ dur: 0.14, f: 1500, f1: 3800, q: 0.8, vol: 0.17, a: 0.01 }); for (let i = 0; i < 3; i++) tn({ at: 0.09 + i * 0.05, dur: 0.05, f: 1500 - i * 240, type: "triangle", vol: 0.04, a: 0.001 }); }
  else if (k === "crack") { crisp(0, 0.2, 2200); crisp(0.02, 0.16, 3200); tn({ dur: 0.05, f: 1400, f1: 700, type: "triangle", vol: 0.09, a: 0.001 }); crisp(0.09, 0.08, 4200); }
  else if (k === "ice") { soft(0, 0.12, 0.08); [1568, 1976, 2637].forEach((f, i) => bell(0.05 + i * 0.07, f, 0.026)); }
  else if (k === "hide") { cloth(0, 0.16, 0.17); cloth(0.12, 0.12, 0.12); bell(0.16, 1760, 0.02); }
  else if (k === "hop") { soft(0, 0.09, 0.13); cloth(0.01, 0.08, 0.05); bell(0.02, rnd(1700, 1950), 0.012, 0.12); }
  else if (k === "bake") { for (let i = 0; i < 5; i++) crisp(i * 0.03, 0.09, 1800 + i * 200); bell(0.14, 2637, 0.042, 0.5); }
  else if (k === "crunch") { for (let i = 0; i < 7; i++) crisp(i * 0.022 + rnd(0, 0.01), 0.1 - i * 0.01, 1700 + i * 260); soft(0, 0.1, 0.1); }
  else if (k === "snowman") { soft(0, 0.3, 0.24); nz({ dur: 0.34, f: 3800, type: "highpass", vol: 0.05, a: 0.04 }); [1319, 1568, 2093].forEach((f, i) => bell(0.06 + i * 0.06, f, 0.026)); }
  else if (k === "skip") { soft(0, 0.06, 0.06); tn({ at: 0.01, dur: 0.04, f: rnd(1900, 2200), f1: 1700, type: "triangle", vol: 0.016, a: 0.001 }); }
  else if (k === "roll") { nz({ dur: 0.13, f: 900, f1: 1500, q: 1.1, vol: 0.055, a: 0.03 }); crisp(0.05, 0.03, 1500); }
  else if (k === "lick") { tn({ dur: 0.13, f: 520, f1: 1180, vol: 0.035, a: 0.03 }); nz({ dur: 0.1, f: 2200, f1: 3200, q: 1.4, vol: 0.03, a: 0.03 }); bell(0.14, 2349, 0.014); }
  else if (k === "shake") for (let i = 0; i < 6; i++) { tn({ at: i * 0.085, dur: 0.035, f: i % 2 ? 420 : 500, f1: 330, type: "triangle", vol: 0.05, a: 0.001 }); bell(i * 0.085, rnd(1500, 1800), 0.007, 0.06); }
  else if (k === "boing") { pop(0, 0.1); for (let i = 0; i < 6; i++) tn({ at: 0.03 + i * 0.05, dur: 0.055, f: i % 2 ? 320 + i * 16 : 560 - i * 26, f1: i % 2 ? 540 - i * 20 : 330, type: "triangle", vol: 0.06 - i * 0.008 }); }
  else if (k === "giggle") haha(3, 660, 0.03);
  else if (k === "ah") { tn({ dur: 0.24, f: 420, f1: 620, type: "sawtooth", lp: 1300, vol: 0.022, a: 0.08 }); nz({ dur: 0.26, f: 1200, f1: 2400, q: 0.9, vol: 0.045, a: 0.12 }); }
  else if (k === "achoo") { nz({ dur: 0.16, f: 3400, f1: 1200, q: 0.5, vol: 0.2, a: 0.004 }); tn({ dur: 0.14, f: 760, f1: 280, type: "sawtooth", lp: 1700, vol: 0.05, a: 0.008 }); [2093, 2637, 1760].forEach((f, i) => bell(0.1 + i * 0.05, f, 0.012)); }
  else if (k === "pat") { soft(0, 0.08, 0.12); crisp(0.01, 0.04, 1400); }
  else if (k === "tada") [1047, 1319, 1568].forEach((f, i) => bell(i * 0.08, f, 0.028, 0.3));
  else if (k === "jingle") { [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659].forEach((f, i) => { if (f) { bell(i * 0.15, f * 2, 0.036, 0.3); tn({ at: i * 0.15, dur: 0.12, f, type: "triangle", vol: 0.03, a: 0.002 }); } nz({ at: i * 0.15, dur: 0.03, f: 6800, type: "highpass", vol: i % 2 ? 0.014 : 0.026, a: 0.001 }); }); haha(4, 560, 0.026, 2); } /* 铃儿响叮当（1857 年的老曲子） */
  else if (k === "ready") [1568, 1976, 2349, 3136].forEach((f, i) => bell(i * 0.055, f, 0.02, 0.3));
}
/* 「皮影戏」的锣鼓家伙：hit 小梆子（小兵），hoof 马蹄（战马），gong 小锣带鼓（大将），boom 落笔打中，page1–5 每记一页一下木鱼（越来越高），full 凑齐了，press 一串急梆子，curtain 拉幕：锣鼓点加一声往回倒的胡琴，bow 空台：一下小锣，ready 灯亮了，tear 幕布撕了，rip 崩掉皮子，dash 一叠纸片，toss / toss2 跳、第二跳：竹签一挑、半空亮相，war 大将上场，flick 一抖竹签，thin 侧成一条线，stitch 金线缝上，horse / trot 骑马，clap 走路的梆子，slam 大锣，out 散场 */
function opera(k) {
  const bang = (at, v, f = 1080) => { tn({ at, dur: 0.055, f, f1: f * 0.94, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.018, f: f * 2.1, q: 2, vol: v * 0.8, a: 0.001 }); }, drum = (at, v, f = 150) => { tn({ at, dur: 0.15, f, f1: f * 0.5, vol: v, a: 0.002 }); nz({ at, dur: 0.05, f: 900, f1: 300, type: "lowpass", vol: v * 0.7, a: 0.001 }); };
  const luo = (at, v, f = 620, up = 1.12, d = 0.34) => { for (const [m, w] of [[1, 1], [1.49, 0.5], [2.31, 0.34], [3.17, 0.16]]) tn({ at, dur: d * (1.1 - m * 0.12), f: f * m, f1: f * m * up, vol: v * w, a: 0.002 }); nz({ at, dur: 0.05, f: f * 5, q: 0.8, vol: v * 0.9, a: 0.001 }); }, qin = (at, d, f, f1, v) => { tn({ at, dur: d, f, f1, type: "sawtooth", lp: 1500, vol: v, a: d * 0.2, vib: [6, f * 0.012] }); }, flap = (at, v, f = 2300) => nz({ at, dur: 0.03, f: f * rnd(0.85, 1.15), q: 1.2, vol: v, a: 0.001 });
  if (k === "hit") { bang(0, 0.1); flap(0.01, 0.1); }
  else if (k === "hoof") { bang(0, 0.085, 620); bang(0.05, 0.075, 540); drum(0, 0.08, 170); }
  else if (k === "gong") { drum(0, 0.18, 140); luo(0.004, 0.05, 700); flap(0.02, 0.08); }
  else if (k === "boom") { drum(0, 0.24, 110); luo(0.004, 0.07, 480, 0.9, 0.5); bang(0, 0.09); }
  else if (/^page/.test(k)) { const f = [587, 659, 784, 880, 988][+k[4] - 1] || 988; tn({ dur: 0.12, f, f1: f * 0.97, type: "triangle", vol: 0.06, a: 0.002 }); bang(0, 0.03, f * 1.5); }
  else if (k === "full") { [784, 880, 988, 1175].forEach((f, i) => tn({ at: i * 0.05, dur: 0.16, f, type: "triangle", vol: 0.05, a: 0.002 })); luo(0.18, 0.04, 880); }
  else if (k === "press") { for (let i = 0; i < 6; i++) bang(i * 0.042, 0.05 + 0.012 * i, 980 + i * 24); for (let i = 0; i < 5; i++) flap(0.02 + i * 0.05, 0.05); }
  else if (k === "curtain") { nz({ dur: 0.16, f: 900, f1: 3000, q: 0.6, vol: 0.14, a: 0.05 }); drum(0, 0.2, 130); luo(0.02, 0.06, 560); for (let i = 0; i < 5; i++) bang(0.12 + i * 0.075, 0.055, 1080 - i * 40); qin(0.1, 0.44, 880, 392, 0.036); luo(0.55, 0.07, 480, 0.88, 0.6); drum(0.55, 0.18, 110); flap(0.6, 0.08); flap(0.65, 0.06); }
  else if (k === "bow") { nz({ dur: 0.16, f: 900, f1: 3000, q: 0.6, vol: 0.12, a: 0.05 }); luo(0.12, 0.045, 760); qin(0.2, 0.4, 440, 330, 0.03); }
  else if (k === "ready") { luo(0, 0.04, 880, 1.16, 0.3); [659, 988].forEach((f, i) => tn({ at: 0.05 + i * 0.07, dur: 0.3, f, vol: 0.034, a: 0.01 })); }
  else if (k === "tear") { nz({ dur: 0.2, f: 1500, f1: 4600, q: 0.8, vol: 0.2, a: 0.01 }); nz({ at: 0.08, dur: 0.14, f: 3800, f1: 1400, q: 0.8, vol: 0.12, a: 0.005 }); drum(0, 0.12, 180); }
  else if (k === "rip") { flap(0, 0.12, 1700); flap(0.03, 0.09, 2400); }
  else if (k === "dash") { nz({ dur: 0.18, f: 1300, f1: 3200, q: 0.7, vol: 0.12, a: 0.05 }); for (let i = 0; i < 5; i++) flap(i * 0.03, 0.06, 1900 + i * 200); }
  else if (k === "drum") for (const at of [0, 0.07, 0.14]) drum(at, 0.1, 150 + at * 300);
  else if (k === "clap") bang(0, 0.03, rnd(900, 1080));
  else if (k === "trot") { bang(0, 0.05, 640); bang(0.06, 0.04, 560); }
  else if (k === "horse") { for (let i = 0; i < 4; i++) bang(i * 0.06, 0.06, 620 - i * 30); qin(0.02, 0.26, 880, 1320, 0.022); }
  else if (k === "flick") { flap(0, 0.1, 2000); flap(0.04, 0.08, 2600); bang(0.05, 0.05, 1300); }
  else if (k === "thin") { nz({ dur: 0.12, f: 2600, f1: 900, q: 0.9, vol: 0.09, a: 0.01 }); qin(0.02, 0.18, 660, 330, 0.024); }
  else if (k === "stitch") { for (let i = 0; i < 3; i++) { flap(i * 0.09, 0.05, 3000); tn({ at: i * 0.09 + 0.02, dur: 0.07, f: 880 + i * 130, type: "triangle", vol: 0.03, a: 0.002 }); } }
  else if (k === "war") { drum(0, 0.18, 130); drum(0.08, 0.16, 140); luo(0.1, 0.05, 560); flap(0.02, 0.09); flap(0.07, 0.07, 1700); } /* 大将上场 */
  else if (k === "toss" || k === "toss2") { const b = k === "toss2"; flap(0, 0.1, 1800); nz({ dur: b ? 0.22 : 0.15, f: 600, f1: b ? 2800 : 1700, q: 0.6, vol: b ? 0.13 : 0.09, a: 0.03 }); bang(0.02, 0.05, 860); if (b) { drum(0.1, 0.14, 150); luo(0.11, 0.055, 760, 1.14, 0.34); } } /* 竹签一挑；第二跳半空亮相，敲一下小锣 */
  else if (k === "slam") { drum(0, 0.28, 100); luo(0, 0.1, 360, 0.86, 0.8); flap(0.03, 0.1, 1500); }
  else { luo(0.05, 0.05, 520, 0.8, 0.9); [392, 330, 294, 247].forEach((f, i) => qin(0.2 + i * 0.26, 0.3, f, f * 0.97, 0.03 - i * 0.004)); for (let i = 0; i < 4; i++) bang(0.3 + i * 0.3, 0.03, 700 - i * 60); }
}
/* 「熔岩」：hit 湿乎乎一声闷响，thump 第三下，boom 强化那一刀打中，melt 剑烧起来，erupt 地里炸开，full 条满了，shell 石壳合上，burst 碎开，drop 护盾没了，dash 蜕一层壳，step 踩碎石板，slam 下砸，out 冷下来 */
function magma(k) {
  const low = (at, d, f, f1, v) => tn({ at, dur: d, f, f1, vol: v, a: 0.003 }), rub = (at, d, f, f1, v) => nz({ at, dur: d, f, f1, type: "lowpass", vol: v, a: d * 0.15 }), hiss = (at, d, v) => nz({ at, dur: d, f: 3400, f1: 1500, q: 0.5, vol: v, a: d * 0.2 }), bub = (at, v, f = 110) => tn({ at, dur: 0.08, f, f1: f * 2.1, vol: v, a: 0.004 }), clack = (at, v, f = 1300) => nz({ at, dur: 0.035, f: f * rnd(0.85, 1.15), q: 2.2, vol: v, a: 0.001 });
  if (k === "hit") { rub(0, 0.09, 900, 260, 0.2); bub(0.02, 0.07, 120 * rnd(0.9, 1.1)); }
  else if (k === "thump") { low(0, 0.15, 120, 48, 0.17); rub(0, 0.12, 800, 220, 0.22); clack(0.02, 0.08); }
  else if (k === "boom") { low(0, 0.28, 96, 36, 0.24); rub(0, 0.26, 1100, 180, 0.28); hiss(0.06, 0.4, 0.07); bub(0.1, 0.07, 90); }
  else if (k === "melt") { rub(0, 0.34, 240, 1100, 0.14); low(0, 0.34, 70, 150, 0.12); hiss(0.05, 0.3, 0.06); }
  else if (k === "erupt") { low(0, 0.42, 88, 32, 0.26); rub(0, 0.44, 1500, 200, 0.3); for (let i = 0; i < 5; i++) bub(0.04 + i * 0.05, 0.075, 90 + i * 22); for (let i = 0; i < 4; i++) clack(0.05 + i * 0.05, 0.07); hiss(0.34, 0.9, 0.05); }
  else if (k === "full") { low(0, 0.5, 62, 124, 0.15); rub(0, 0.4, 300, 900, 0.12); }
  else if (k === "shell") { for (let i = 0; i < 7; i++) clack(i * 0.022, 0.13, 900 + i * 120); low(0.14, 0.4, 82, 40, 0.24); rub(0.12, 0.3, 700, 140, 0.24); hiss(0.18, 0.7, 0.06); }
  else if (k === "burst") { for (let i = 0; i < 9; i++) clack(i * 0.02 + rnd(0, 0.02), 0.14, 1700 - i * 110); low(0, 0.24, 140, 52, 0.2); rub(0, 0.3, 1600, 300, 0.24); }
  else if (k === "drop") { for (let i = 0; i < 5; i++) clack(i * 0.045, 0.1, 1200 - i * 120); low(0.02, 0.12, 110, 60, 0.08); }
  else if (k === "dash") { rub(0, 0.24, 300, 1000, 0.18); for (let i = 0; i < 4; i++) clack(0.05 + i * 0.05, 0.07, 1000); }
  else if (k === "step") { clack(0, 0.13, 900); low(0, 0.11, 150, 70, 0.12); bub(0.04, 0.05); }
  else if (k === "slam") { low(0, 0.36, 100, 34, 0.26); rub(0, 0.36, 1200, 160, 0.28); for (let i = 0; i < 6; i++) clack(0.05 + i * 0.03, 0.08); hiss(0.2, 0.5, 0.05); }
  /* 小动作，都很轻（lava-yanxin-moves.js） */
  else if (k === "yawn") { tn({ dur: 0.95, f: 118, f1: 82, type: "sawtooth", lp: 420, vol: 0.05, a: 0.3, vib: [4, 3] }); nz({ dur: 0.9, f: 500, f1: 900, type: "lowpass", vol: 0.035, a: 0.45 }); }
  else if (k === "breath") { nz({ dur: 0.7, f: 1500, f1: 420, type: "lowpass", vol: 0.06, a: 0.1 }); tn({ dur: 0.4, f: 96, f1: 70, vol: 0.03, a: 0.06 }); }
  else if (k === "plant") { low(0, 0.16, 120, 52, 0.1); clack(0, 0.07, 800); rub(0.02, 0.12, 600, 200, 0.07); }
  else if (k === "pat") { rub(0, 0.06, 900, 300, 0.1); for (let i = 0; i < 3; i++) clack(0.12 + i * 0.07, 0.03, 1900 - i * 200); }
  else if (k === "scratch") { nz({ dur: 0.07, f: 1500, f1: 1000, q: 1.2, vol: 0.035, a: 0.02 }); nz({ at: 0.1, dur: 0.06, f: 1100, f1: 1500, q: 1.2, vol: 0.03, a: 0.02 }); }
  else if (k === "ember") { nz({ dur: 0.04, f: 3800, q: 1.6, vol: 0.03, a: 0.001 }); hiss(0.5, 0.18, 0.018); }
  else if (k === "stomp") { low(0, 0.22, 110, 42, 0.16); rub(0, 0.16, 800, 200, 0.12); for (let i = 0; i < 4; i++) clack(0.05 + i * 0.04, 0.045, 1000); hiss(0.14, 0.3, 0.025); }
  else if (k === "sit") { low(0, 0.13, 96, 50, 0.08); rub(0, 0.14, 500, 200, 0.07); }
  else if (k === "fire") { for (let i = 0; i < 3; i++) nz({ at: rnd(0, 0.6), dur: 0.02, f: rnd(2200, 4200), q: 2, vol: 0.018, a: 0.001 }); rub(0, 0.5, 260, 360, 0.018); }
  else if (k === "snap") { nz({ dur: 0.05, f: 1700, f1: 700, q: 1, vol: 0.07, a: 0.001 }); hiss(0.03, 0.35, 0.03); }
  else if (/^toss/.test(k)) { tn({ dur: 0.05, f: k[4] === "1" ? 210 : 250, f1: 150, type: "triangle", vol: 0.035, a: 0.002 }); nz({ dur: 0.03, f: 900, q: 0.8, vol: 0.025, a: 0.002 }); }
  else if (k === "blow") nz({ dur: 0.3, f: 1900, f1: 1100, q: 0.5, vol: 0.04, a: 0.06 });
  else if (k === "bite") { nz({ dur: 0.07, f: 800, f1: 400, type: "lowpass", vol: 0.09, a: 0.004 }); tn({ dur: 0.06, f: 160, f1: 110, vol: 0.04, a: 0.003 }); }
  else if (k === "chew") nz({ dur: 0.05, f: 480, f1: 700, type: "lowpass", vol: 0.045, a: 0.012 });
  else if (/^foot/.test(k)) { low(0, 0.13, k[4] === "1" ? 92 : 84, 44, 0.09); rub(0, 0.08, 500, 200, 0.05); hiss(0.05, 0.2, 0.01); }
  else if (k === "drag") { nz({ dur: 0.2, f: rnd(1700, 2300), f1: 1300, q: 1.8, vol: 0.04, a: 0.03 }); low(0, 0.09, 100, 50, 0.07); clack(0.07, 0.03, 1500); }
  else { low(0.05, 0.8, 90, 40, 0.14); hiss(0.2, 1.4, 0.08); for (let i = 0; i < 6; i++) clack(0.45 + i * 0.11, 0.05, 1100 - i * 60); }
}
/* 「纸鸢」：hit 纸面「啪」地一绷、thump 重的、snap 线一收燕子落到竿头、dash 风从身边过、lift 往上一托、slam 下砸、rise 城头升起风筝（鹞琴嗡嗡响）、cut 断一根线、out 线断了飘远；后面是小动作 */
function paper(k) {
  const clap = (at, v, f = 1900) => nz({ at, dur: 0.045, f: f * rnd(0.92, 1.08), f1: f * 0.45, q: 0.7, vol: v, a: 0.001 }), rustle = (at, d, v, n = 5) => { for (let i = 0; i < n; i++) nz({ at: at + d * i / n + rnd(0, 0.012), dur: 0.022, f: rnd(2300, 4300), q: 1.1, vol: v * rnd(0.6, 1.1), a: 0.002 }); }, wind = (at, d, f, f1, v) => nz({ at, dur: d, f, f1, q: 0.55, vol: v, a: d * 0.35 }), reed = (at, d, f, v) => { tn({ at, dur: d, f, type: "triangle", vol: v, a: d * 0.25, vib: [6, f * 0.012] }); tn({ at, dur: d, f: f * 2.01, vol: v * 0.3, a: d * 0.3, vib: [6, f * 0.02] }); }, bam = (at, v, f = 620) => { tn({ at, dur: 0.07, f, f1: f * 0.8, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.02, f: f * 2.6, q: 2, vol: v * 0.7, a: 0.001 }); };
  if (k === "hit") { clap(0, 0.2); rustle(0.01, 0.07, 0.06, 3); bam(0, 0.05, 700 * rnd(0.95, 1.05)); }
  else if (k === "thump") { clap(0, 0.26, 1500); clap(0.03, 0.14, 2300); tn({ dur: 0.14, f: 170, f1: 70, vol: 0.15, a: 0.002 }); rustle(0.03, 0.14, 0.07, 6); bam(0.005, 0.08, 480); }
  else if (k === "snap") { wind(0, 0.09, 900, 2600, 0.07); clap(0.05, 0.07, 2500); }
  else if (k === "dash") { wind(0, 0.26, 500, 2300, 0.18); rustle(0.03, 0.18, 0.07, 7); }
  else if (k === "lift") { wind(0, 0.24, 420, 2600, 0.16); clap(0.02, 0.1, 1700); reed(0.03, 0.22, 587, 0.03); }
  else if (k === "slam") { tn({ dur: 0.26, f: 120, f1: 46, vol: 0.2, a: 0.002 }); clap(0, 0.28, 1300); wind(0.02, 0.34, 1900, 400, 0.17); rustle(0.05, 0.3, 0.08, 10); }
  else if (k === "rise") { wind(0, 0.95, 300, 2400, 0.17); for (let i = 0; i < 5; i++) { clap(0.1 + i * 0.07, 0.09, 1500 + i * 180); reed(0.14 + i * 0.07, 1.15 - i * 0.09, [294, 440, 587, 740, 880][i], 0.034 - i * 0.003); } tn({ dur: 0.34, f: 110, f1: 70, vol: 0.16, a: 0.004 }); bam(0.02, 0.08, 392); }
  else if (k === "cut") { tn({ dur: 0.16, f: 1320, f1: 760, type: "triangle", vol: 0.05, a: 0.001, vib: [40, 24] }); wind(0.03, 0.3, 1500, 700, 0.05); }
  /* 小动作，都很轻（kite-beike-moves.js） */
  else if (k === "crank") bam(0, 0.026, rnd(820, 900));
  else if (k === "whirr") { bam(0, 0.016, rnd(1150, 1300)); nz({ dur: 0.05, f: 2600, q: 1.4, vol: 0.02, a: 0.01 }); }
  else if (k === "loose") { wind(0, 0.5, 500, 1900, 0.06); rustle(0.05, 0.25, 0.035, 5); }
  else if (k === "tug") { tn({ dur: 0.1, f: 330, f1: 392, type: "triangle", vol: 0.035, a: 0.002, vib: [30, 10] }); clap(0.04, 0.04, 2200); }
  else if (k === "catch") { clap(0, 0.07, 1700); rustle(0.02, 0.12, 0.04, 4); }
  else if (k === "plant") { tn({ dur: 0.13, f: 130, f1: 60, vol: 0.08, a: 0.002 }); bam(0, 0.05, 420); }
  else if (k === "dab") { nz({ dur: 0.08, f: 1900, f1: 2600, q: 0.8, vol: 0.03, a: 0.03 }); tn({ dur: 0.04, f: 240, f1: 180, vol: 0.03, a: 0.002 }); }
  else if (k === "blow") nz({ dur: 0.5, f: 1700, f1: 1000, q: 0.5, vol: 0.045, a: 0.09 });
  else if (k === "wing") for (let i = 0; i < 6; i++) nz({ at: i * 0.055, dur: 0.03, f: 1000, f1: 600, q: 0.9, vol: 0.035 * (1 - i * 0.11), a: 0.008 });
  else if (k === "chirp") for (const [at, f] of [[0, 3700], [0.07, 4300], [0.14, 3900], [0.2, 4700]]) tn({ at, dur: 0.05, f, f1: f * 1.16, vol: 0.016, a: 0.006 });
  else if (k === "hop") { bam(0, 0.012, 1500); bam(0.1, 0.012, 1400); }
  else if (k === "sit") { tn({ dur: 0.12, f: 110, f1: 60, vol: 0.06, a: 0.002 }); rustle(0, 0.1, 0.03, 3); }
  else if (k === "wave") wind(0, 0.22, 900, 1500, 0.022);
  else if (/^far/.test(k)) tn({ dur: 0.7, f: [784, 988, 1175][+k[3]], vol: 0.016, a: 0.02 });
  else if (/^foot/.test(k)) { nz({ dur: 0.05, f: 420, f1: 260, type: "lowpass", vol: 0.05, a: 0.004 }); if (k[4] === "1") rustle(0.03, 0.05, 0.012, 2); }
  else if (/^step/.test(k)) { nz({ dur: 0.06, f: 520, f1: 260, type: "lowpass", vol: 0.07, a: 0.003 }); wind(0, 0.16, 900, 1500, 0.02); }
  else { tn({ dur: 0.3, f: 1175, f1: 520, type: "triangle", vol: 0.06, a: 0.001, vib: [34, 30] }); wind(0.12, 1.5, 1300, 380, 0.07); [587, 494, 440, 330].forEach((f, i) => reed(0.25 + i * 0.3, 0.55, f, 0.022)); }
}
/* 「飞帖」：lift / lift2 纸鹤托起来，tear 信撕了，seal 火漆，fold 折信，open 展开，burn 烧帖，step 脚步，slide 信纸滑，hide 藏信，flock 放纸鹤，ready 火漆亮了 */
function letterSnd(k) {
  const rustle = (at, v) => nz({ at, dur: 0.05, f: 2200 * rnd(0.85, 1.2), q: 1.2, vol: v, a: 0.001 });
  if (k === "lift") { rustle(0, 0.08); tn({ dur: 0.12, f: 520, f1: 780, type: "triangle", vol: 0.04, a: 0.01 }); }
  else if (k === "lift2") { rustle(0, 0.1); rustle(0.05, 0.08); tn({ dur: 0.14, f: 480, f1: 860, type: "triangle", vol: 0.045, a: 0.01 }); }
  else if (k === "tear") { rustle(0, 0.16); rustle(0.04, 0.1); }
  else if (k === "seal") { tn({ dur: 0.06, f: 180, f1: 90, vol: 0.07, a: 0.001 }); rustle(0.03, 0.05); }
  else if (k === "fold" || k === "open") { rustle(0, 0.09); rustle(0.05, 0.06); }
  else if (k === "burn") { nz({ dur: 0.28, f: 800, f1: 1800, q: 0.7, vol: 0.1, a: 0.04 }); [523, 659, 784].forEach((f, i) => tn({ at: 0.06 + i * 0.05, dur: 0.12, f, type: "triangle", vol: 0.03, a: 0.002 })); }
  else if (k === "step") rustle(0, 0.035);
  else if (k === "slide") nz({ dur: 0.1, f: 900, f1: 1500, q: 0.8, vol: 0.045, a: 0.02 });
  else if (k === "hide") rustle(0, 0.1);
  else if (k === "flock") { for (let i = 0; i < 5; i++) { rustle(i * 0.07, 0.05); tn({ at: i * 0.07, dur: 0.08, f: 660 + i * 40, type: "triangle", vol: 0.02, a: 0.002 }); } }
  else if (k === "ready") { tn({ dur: 0.1, f: 784, type: "triangle", vol: 0.03, a: 0.002 }); tn({ at: 0.08, dur: 0.12, f: 988, type: "triangle", vol: 0.028, a: 0.002 }); }
}
/* 「纸箱骑士」：hit 硬纸板「嘭」一下、thump 重的、torn 盔甲崩掉几片、dash 蜡笔唰地一道、cloud 踩上云、spring 弹簧、wave 画一弯月亮、cross 两笔大红叉、slam 下砸、out 倒下一堆纸箱散了；后面是小动作 */
function craft(k) {
  const card = (at, v, f = 300) => { tn({ at, dur: 0.09, f: f * rnd(0.95, 1.05), f1: f * 0.55, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.06, f: f * 3.4, f1: f * 1.6, q: 0.8, vol: v * 1.3, a: 0.001 }); }, scrib = (at, d, v, n = 3) => { for (let i = 0; i < n; i++) nz({ at: at + d * i / n, dur: d / n * 0.9, f: i % 2 ? 3300 : 2300, f1: i % 2 ? 2300 : 3200, q: 0.9, vol: v * rnd(0.8, 1.1), a: d / n * 0.3 }); }, bell = (at, f, v, d = 0.25) => { tn({ at, dur: d, f, type: "triangle", vol: v, a: 0.002 }); tn({ at, dur: d * 0.5, f: f * 3, vol: v * 0.25, a: 0.001 }); }, tape = (at, d, v) => { for (let i = 0; i < 9; i++) nz({ at: at + d * i / 9, dur: 0.014, f: rnd(3000, 5200), q: 1.4, vol: v * rnd(0.6, 1.1), a: 0.001 }); nz({ at, dur: d, f: 2400, f1: 4200, q: 0.8, vol: v * 0.6, a: 0.02 }); }, boing = (at, f, v, d = 0.26) => tn({ at, dur: d, f, f1: f * 1.9, type: "triangle", vol: v, a: 0.002, vib: [22, f * 0.14] });
  if (k === "hit") { card(0, 0.13, 330 * rnd(0.92, 1.08)); scrib(0.01, 0.06, 0.05, 2); }
  else if (k === "thump") { card(0, 0.2, 210); card(0.03, 0.09, 420); tn({ dur: 0.14, f: 150, f1: 62, vol: 0.15, a: 0.002 }); scrib(0.02, 0.1, 0.06, 3); bell(0.03, 1047, 0.025, 0.2); }
  else if (k === "torn") { card(0, 0.12, 260); tape(0.02, 0.1, 0.05); }
  else if (k === "dash") { scrib(0, 0.24, 0.1, 4); nz({ dur: 0.2, f: 600, f1: 1900, q: 0.6, vol: 0.1, a: 0.05 }); }
  else if (k === "cloud") { boing(0, 330, 0.05, 0.16); [659, 784, 988].forEach((f, i) => bell(0.05 + i * 0.05, f, 0.03, 0.2)); scrib(0, 0.16, 0.05, 3); }
  else if (k === "spring") { boing(0, 290, 0.085, 0.3); scrib(0, 0.08, 0.05, 2); }
  else if (k === "wave") { scrib(0, 0.2, 0.09, 4); bell(0.02, 784, 0.03, 0.3); bell(0.08, 1175, 0.025, 0.3); }
  else if (k === "cross") { scrib(0, 0.13, 0.2, 2); scrib(0.15, 0.13, 0.22, 2); card(0.13, 0.16, 190); card(0.28, 0.24, 160); tn({ at: 0.28, dur: 0.3, f: 120, f1: 50, vol: 0.2, a: 0.002 }); [523, 659, 784, 1047].forEach((f, i) => bell(0.34 + i * 0.06, f, 0.045, 0.45)); scrib(0.4, 0.5, 0.05, 7); }
  else if (k === "slam") { card(0, 0.26, 170); card(0.04, 0.14, 300); tn({ dur: 0.28, f: 118, f1: 44, vol: 0.2, a: 0.002 }); scrib(0.04, 0.26, 0.1, 5); }
  /* 小动作，都很轻（box-lenie-moves.js） */
  else if (k === "flap") { boing(0, 260, 0.045, 0.14); card(0, 0.05, 420); }
  else if (k === "rip") tape(0, 0.16, 0.045);
  else if (k === "snip") { nz({ dur: 0.03, f: 4200, q: 1.2, vol: 0.06, a: 0.001 }); tape(0, 0.05, 0.05); }
  else if (k === "pat") card(0, 0.045, 260);
  else if (k === "rub") scrib(0, 0.15, 0.026, 2);
  else if (k === "ting") { bell(0, 1319, 0.03, 0.4); bell(0.08, 1760, 0.024, 0.4); }
  else if (k === "hup") { tn({ dur: 0.16, f: 470, f1: 620, type: "sawtooth", lp: 1500, vol: 0.03, a: 0.02 }); nz({ dur: 0.12, f: 1700, q: 1.2, vol: 0.02, a: 0.02 }); nz({ dur: 0.18, f: 700, f1: 1700, q: 0.6, vol: 0.05, a: 0.05 }); }
  else if (k === "flop") { tn({ dur: 0.34, f: 420, f1: 190, type: "triangle", vol: 0.045, a: 0.003, vib: [14, 40] }); card(0.06, 0.03, 300); }
  else if (k === "bendy") { tn({ dur: 0.1, f: 260, f1: 340, type: "triangle", vol: 0.028, a: 0.01, vib: [26, 30] }); nz({ dur: 0.07, f: 1200, q: 0.9, vol: 0.03, a: 0.01 }); }
  else if (k === "plant") { card(0, 0.07, 190); nz({ dur: 0.08, f: 500, f1: 240, type: "lowpass", vol: 0.06, a: 0.002 }); }
  else if (k === "clunk") card(0, 0.07, 360);
  else if (k === "push") { nz({ dur: 0.1, f: 900, f1: 1700, q: 0.7, vol: 0.05, a: 0.03 }); card(0.07, 0.03, 420); }
  else if (k === "snore") { tn({ dur: 0.6, f: 132, f1: 104, type: "sawtooth", lp: 520, vol: 0.022, a: 0.22, vib: [17, 9] }); tn({ at: 0.62, dur: 0.28, f: 620, f1: 480, vol: 0.011, a: 0.08 }); }
  else if (k === "gasp") { nz({ dur: 0.16, f: 1200, f1: 2600, q: 0.9, vol: 0.05, a: 0.06 }); tn({ dur: 0.12, f: 520, f1: 760, type: "sawtooth", lp: 1600, vol: 0.022, a: 0.03 }); card(0.1, 0.05, 340); }
  else if (/^foot/.test(k)) { card(0, 0.035, k[4] === "1" ? 230 : 205); }
  else if (/^step/.test(k)) { card(0, 0.045, k[4] === "1" ? 280 : 250); nz({ dur: 0.07, f: 2600, f1: 3300, q: 0.9, vol: 0.014, a: 0.02 }); }
  else { for (let i = 0; i < 7; i++) card(i * 0.085 + rnd(0, 0.03), 0.13 * (1 - i * 0.1), 330 - i * 26); tn({ at: 0.1, dur: 0.5, f: 392, f1: 196, type: "triangle", vol: 0.05, a: 0.01, vib: [7, 12] }); tape(0.3, 0.2, 0.04); }
}
/* 「追星」：hit 星星敲一下、thump 第三箭、one / two 点亮第一、第二颗、sign 星座连上、step1–3 踩星星（越踩越高）、dash 闪避、slam 落地、lit1–6 蓄力的星星一颗颗亮、full 蓄满、howl 松手狼嚎、bite 狼咬中、hot 记仇变红、out 倒下 */
function starry(k) {
  const bell = (f, v, at = 0, d = 0.5) => { tn({ at, dur: d, f, vol: v, a: 0.002 }); tn({ at, dur: d * 0.5, f: f * 2.76, vol: v * 0.3, a: 0.001 }); tn({ at, dur: d * 0.3, f: f * 5.4, vol: v * 0.12, a: 0.001 }); }, air = (at, d, v, f = 3000, f1 = 6500) => nz({ at, dur: d, f, f1, q: 0.8, vol: v, a: d * 0.3 }), S = [659, 784, 988, 1175, 1319, 1568, 1976];
  if (k === "hit") { nz({ dur: 0.05, f: 2600, f1: 900, q: 0.8, vol: 0.13, a: 0.001 }); bell(1319 * rnd(0.98, 1.02), 0.036, 0.004, 0.24); }
  else if (k === "one" || k === "two") { nz({ dur: 0.05, f: 2600, f1: 900, q: 0.8, vol: 0.13, a: 0.001 }); bell(k === "one" ? S[0] : S[2], 0.048, 0.004, 0.42); }
  else if (k === "thump") { tn({ dur: 0.13, f: 150, f1: 66, vol: 0.16, a: 0.002 }); nz({ dur: 0.09, f: 1900, f1: 500, q: 0.7, vol: 0.18, a: 0.001 }); bell(988, 0.044, 0.01, 0.34); }
  else if (k === "sign") { tn({ dur: 0.16, f: 140, f1: 58, vol: 0.18, a: 0.002 }); nz({ dur: 0.1, f: 2100, f1: 500, q: 0.7, vol: 0.18, a: 0.001 }); [S[0], S[2], S[4], S[6]].forEach((f, i) => bell(f, 0.044, i * 0.045, 0.62)); air(0.06, 0.4, 0.05); }
  else if (/^step/.test(k)) { const i = +k[4]; bell(S[i] , 0.05, 0, 0.36); bell(S[i + 2], 0.026, 0.05, 0.3); air(0, 0.16, 0.05, 1800, 4800); }
  else if (k === "dash") { air(0, 0.24, 0.12, 1500, 5200); bell(1568, 0.022, 0.05, 0.3); }
  else if (k === "slam") { tn({ dur: 0.22, f: 112, f1: 46, vol: 0.19, a: 0.002 }); nz({ dur: 0.22, f: 1600, f1: 300, type: "lowpass", vol: 0.2, a: 0.002 }); for (let i = 0; i < 6; i++) bell(S[(i * 3) % 7], 0.024, 0.03 + i * 0.03, 0.3); }
  else if (/^lit/.test(k)) bell(S[Math.min(6, +k[3])], 0.034, 0, 0.5);
  else if (k === "full") { [S[2], S[4], S[6]].forEach((f, i) => bell(f, 0.036, i * 0.03, 0.7)); air(0, 0.3, 0.05); }
  else if (k === "howl") { /* 狼嚎：从低滑上去、稳住、落下来，两只一高一低；底下一声弓弦和风 */
    tn({ dur: 0.2, f: 120, f1: 60, vol: 0.2, a: 0.002 }); air(0, 0.7, 0.16, 600, 2600);
    for (const [at, m, v] of [[0, 1, 0.062], [0.09, 1.5, 0.026]]) { tn({ at, dur: 0.22, f: 260 * m, f1: 520 * m, type: "triangle", vol: v, a: 0.05 }); tn({ at: at + 0.16, dur: 0.46, f: 520 * m, f1: 500 * m, type: "triangle", vol: v * 1.1, a: 0.05, vib: [6, 9] }); tn({ at: at + 0.52, dur: 0.34, f: 500 * m, f1: 300 * m, type: "triangle", vol: v * 0.7, a: 0.05 }); }
    [S[2], S[4], S[6]].forEach((f, i) => bell(f, 0.026, 0.05 + i * 0.05, 0.6)); }
  else if (k === "bite") { tn({ dur: 0.24, f: 132, f1: 44, vol: 0.28, a: 0.002 }); nz({ dur: 0.07, f: 2400, f1: 700, q: 0.8, vol: 0.26, a: 0.001 }); nz({ at: 0.07, dur: 0.12, f: 1300, f1: 260, type: "lowpass", vol: 0.26, a: 0.001 }); for (let i = 0; i < 7; i++) bell(S[(i * 2) % 7] * 2, 0.02, 0.09 + i * 0.034, 0.34); }
  else if (k === "hot") { tn({ dur: 0.34, f: 196, f1: 294, type: "sawtooth", lp: 900, vol: 0.075, a: 0.03 }); [494, 587].forEach((f, i) => bell(f, 0.04, 0.05 + i * 0.07, 0.42)); nz({ dur: 0.2, f: 700, f1: 2400, q: 0.6, vol: 0.09, a: 0.05 }); }
  /* 小动作，都很轻（star-ximeng-moves.js） */
  else if (/^num/.test(k)) bell([784, 880, 988, 1175, 1319][+k[3]], 0.026, 0, 0.34);
  else if (k === "slip") { tn({ dur: 0.2, f: 1568, f1: 1976, type: "triangle", vol: 0.014, a: 0.01, vib: [18, 60] }); [740, 622].forEach((f, i) => bell(f, 0.02, 0.24 + i * 0.13, 0.3)); }
  else if (k === "scratch") for (let i = 0; i < 3; i++) nz({ at: i * 0.1, dur: 0.06, f: 2400, f1: 1700, q: 1.1, vol: 0.032, a: 0.015 });
  else if (/^pluck/.test(k)) { const f = [392, 494, 587][+k[5]]; nz({ dur: 0.012, f: 2600, q: 0.8, vol: 0.05, a: 0.001 }); tn({ dur: 0.9, f, type: "triangle", vol: 0.05, a: 0.002 }); tn({ dur: 0.4, f: f * 2, type: "triangle", vol: 0.02, a: 0.002 }); tn({ dur: 0.2, f: f * 3.01, vol: 0.01, a: 0.001 }); bell(f * 4, 0.009, 0.16, 0.3); if (k[5] === "2") bell(1175, 0.014, 0.3, 0.5); }
  else if (k === "fall1") { tn({ dur: 0.7, f: 2093, f1: 1319, vol: 0.008, a: 0.1 }); air(0, 0.7, 0.014, 6000, 3200); }
  else if (k === "catch") { bell(988, 0.03, 0, 0.5); bell(1319, 0.014, 0.1, 0.4); }
  else if (k === "toss") { air(0, 0.3, 0.03, 1800, 5200); tn({ at: 0.03, dur: 0.5, f: 988, f1: 1976, vol: 0.012, a: 0.04 }); }
  else if (k === "gleam") { bell(1976, 0.02, 0, 0.5); bell(2637, 0.01, 0.06, 0.5); }
  else if (k === "sit") { nz({ dur: 0.22, f: 900, f1: 380, type: "lowpass", vol: 0.07, a: 0.05 }); tn({ at: 0.14, dur: 0.1, f: 120, f1: 76, vol: 0.05, a: 0.003 }); }
  else if (k === "quiver") { tn({ dur: 0.08, f: 190, f1: 120, type: "triangle", vol: 0.05, a: 0.002 }); for (let i = 0; i < 3; i++) nz({ at: 0.02 + i * 0.035, dur: 0.02, f: 2300 + 300 * i, q: 1.4, vol: 0.03, a: 0.001 }); }
  else if (/^meteor/.test(k)) { const b = k[6] === "2"; air(0, b ? 1 : 0.7, b ? 0.03 : 0.02, 7000, 2600); tn({ dur: b ? 0.9 : 0.6, f: 2637, f1: 1319, vol: b ? 0.012 : 0.007, a: 0.06 }); if (b) [1319, 1568, 1976].forEach((f, i) => bell(f, 0.014, 0.2 + i * 0.09, 0.8)); }
  else if (/^tread/.test(k)) { nz({ dur: 0.03, f: 1400, q: 0.7, vol: 0.022, a: 0.002 }); bell([784, 988, 1175, 1319, 1568, 1976][+k[5]], 0.011, 0, 0.3); }
  else if (k === "flow") { air(0, 0.24, 0.026, 2200, 5200); bell(rnd(1900, 2100), 0.006, 0.04, 0.3); }
  else [S[4], S[2], S[1], S[0]].forEach((f, i) => bell(f * 0.5, 0.036, 0.06 + i * 0.18, 0.8));
}
/* 「守岁」：hit 门环「当」一下、thump 羊角顶上去、clank 举着门挡一下、bong 城门挡一下、plant 门往地上一杵、shut 关门、open 开门、rock 蹄子踩石头、full 门钉全亮、charge 城门打开大公羊冲出去 */
function gateway(k) {
  const brass = (f, v, at = 0, d = 0.3) => { tn({ at, dur: d, f, vol: v, a: 0.002 }); tn({ at, dur: d * 0.7, f: f * 1.51, vol: v * 0.5, a: 0.002 }); tn({ at, dur: d * 0.4, f: f * 2.76, vol: v * 0.34, a: 0.001 }); }, wood = (v, at = 0, f = 130, d = 0.16) => { tn({ at, dur: d, f, f1: f * 0.55, vol: v, a: 0.002 }); nz({ at, dur: d * 0.5, f: f * 5, type: "lowpass", vol: v * 0.8, a: 0.002 }); }, hoof = (v, at) => { tn({ at, dur: 0.05, f: rnd(190, 230), f1: 110, type: "triangle", vol: v, a: 0.001 }); nz({ at, dur: 0.03, f: 1200, q: 1.1, vol: v * 0.8, a: 0.001 }); };
  if (k === "hit") { wood(0.12, 0, 170, 0.09); brass(rnd(720, 780), 0.034, 0.004, 0.2); }
  else if (k === "thump") { wood(0.26, 0, 120, 0.2); brass(rnd(500, 540), 0.05, 0.006, 0.36); nz({ dur: 0.07, f: 1800, q: 0.8, vol: 0.1, a: 0.001 }); }
  else if (k === "clank") { wood(0.18, 0, 150, 0.12); brass(rnd(840, 900), 0.034, 0.02, 0.22); brass(rnd(840, 900), 0.018, 0.13, 0.16); }
  else if (k === "bong") { wood(0.3, 0, 92, 0.3); brass(rnd(330, 350), 0.05, 0.004, 0.55); brass(784, 0.02, 0.12, 0.2); }
  else if (k === "plant") { wood(0.2, 0, 105, 0.16); brass(820, 0.02, 0.05, 0.16); }
  else if (k === "shut") { nz({ dur: 0.09, f: 700, f1: 380, q: 2.4, vol: 0.09, a: 0.02 }); wood(0.24, 0.12, 118, 0.16); brass(760, 0.022, 0.14, 0.18); }
  else if (k === "open") { tn({ dur: 0.13, f: 210, f1: 330, type: "sawtooth", lp: 900, vol: 0.03, a: 0.03 }); wood(0.13, 0.05, 150, 0.1); }
  else if (k === "rock") { hoof(0.15, 0); hoof(0.11, 0.05); for (let i = 0; i < 6; i++) nz({ at: 0.1 + i * 0.045 + rnd(0, 0.02), dur: 0.03, f: rnd(700, 1500), q: 1.6, vol: 0.06 * (1 - i * 0.12), a: 0.001 }); }
  else if (k === "full") { [523, 659, 784].forEach((f, i) => brass(f, 0.022, i * 0.05, 0.26)); }
  else { nz({ dur: 0.5, f: 260, f1: 1100, type: "lowpass", vol: 0.24, a: 0.03 }); wood(0.32, 0, 82, 0.32); brass(392, 0.05, 0.02, 0.6); tn({ at: 0.05, dur: 0.42, f: 212, f1: 176, type: "sawtooth", lp: 760, vol: 0.075, a: 0.04, vib: [19, 15] }); tn({ at: 0.05, dur: 0.38, f: 424, f1: 352, type: "triangle", vol: 0.03, a: 0.04, vib: [19, 30] }); for (let i = 0; i < 9; i++) hoof(0.17 * (1 - i * 0.06), 0.03 + i * 0.052); } /* 最后这一声低低的「咩」是大公羊 */
}
/* 「极光」：hit 冰面裂一道、crack 整块碎、floe 踩到浮冰、slam 一圈冰刺冒出来、wave 剑气带着一串玻璃音 */
function ice(k) {
  const chips = (n, at, len, v) => { for (let i = 0; i < n; i++) nz({ at: at + rnd(0, len), dur: 0.016, f: rnd(4200, 7600), q: 2.2, vol: v * rnd(0.6, 1.1), a: 0.001 }); }, glass = (L, v, step = 0.045, dur = 0.26) => L.forEach((f, i) => tn({ at: i * step, dur, f: f * rnd(0.985, 1.015), vol: v * (1 - i * 0.12), a: 0.002 }));
  if (k === "hit") { nz({ dur: 0.05, f: 3400, f1: 1500, q: 0.9, vol: 0.14, a: 0.001 }); chips(3, 0.02, 0.09, 0.09); glass([2637], 0.022); }
  else if (k === "crack") { nz({ dur: 0.1, f: 2600, f1: 700, q: 0.7, vol: 0.2, a: 0.001 }); chips(6, 0.02, 0.16, 0.1); glass([2349, 3136, 1976], 0.022); }
  else if (k === "floe") { glass([1760, 2349], 0.03, 0.04, 0.2); nz({ dur: 0.07, f: 2400, q: 1, vol: 0.09, a: 0.002 }); }
  else if (k === "fan") { nz({ at: 0.1, dur: 0.36, f: 900, f1: 5200, q: 0.6, vol: 0.12, a: 0.03 }); chips(9, 0.16, 0.36, 0.08); glass([1976, 2637, 3136, 3951], 0.02, 0.04, 0.32); } /* 空中的破魔：一圈冰棱呼地射出去 */
  else if (k === "slam") { nz({ dur: 0.34, f: 1000, f1: 200, type: "lowpass", vol: 0.24, a: 0.002 }); chips(9, 0.02, 0.3, 0.1); glass([1568, 2093, 2637, 3136], 0.026, 0.05, 0.4); }
  else { tn({ dur: 0.3, f: 620, f1: 1660, vol: 0.026, a: 0.03 }); glass([1319, 1976, 2637], 0.016, 0.05, 0.34); }
}
/* 「雪兔」：踩雪的咯吱声是一小粒一小粒的高音；dive 扎进雪里、pop 冲出来、hit / thump 雪团打中、boom 烟花（两声哨子窜上去，炸开，噼里啪啦） */
function crunch(n, at, len, vol) { for (let i = 0; i < n; i++) nz({ at: at + len * i / n + rnd(0, 0.02), dur: 0.022, f: rnd(2300, 3900), q: 3.2, vol: vol * rnd(0.6, 1.1), a: 0.002 }); }
function snow(k) {
  if (k === "dive") { nz({ dur: 0.3, f: 1100, f1: 260, type: "lowpass", vol: 0.24, a: 0.01 }); crunch(6, 0.02, 0.24, 0.11); }
  else if (k === "pop") { nz({ dur: 0.3, f: 420, f1: 2600, q: 0.6, vol: 0.26, a: 0.008 }); tn({ dur: 0.16, f: 230, f1: 560, vol: 0.07 }); tn({ dur: 0.2, f: 130, f1: 55, vol: 0.18 }); crunch(5, 0.08, 0.26, 0.09); }
  else if (k === "hit" || k === "thump") { const h = k === "thump" ? 1.35 : 1; nz({ dur: 0.09 * h, f: 1500, f1: 420, type: "lowpass", vol: 0.28 * h, a: 0.002 }); crunch(2, 0.01, 0.05, 0.11 * h); tn({ at: 0.012, dur: 0.12, f: 1175 * rnd(0.97, 1.03), type: "triangle", vol: 0.026 * h }); }
  else { nz({ dur: 0.6, f: 320, f1: 1500, type: "lowpass", vol: 0.26, a: 0.08 }); for (const [at, f] of [[0.02, 620], [0.1, 760]]) tn({ at, dur: 0.26, f, f1: f * 2.9, vol: 0.03, a: 0.02, vib: [28, 26] });
    for (const [at, v] of [[0.3, 1], [0.44, 0.7], [0.6, 0.55]]) { nz({ at, dur: 0.34, f: 1500, f1: 130, type: "lowpass", vol: 0.17 * v, a: 0.002 }); tn({ at, dur: 0.24, f: 105, f1: 40, vol: 0.1 * v }); } for (let i = 0; i < 12; i++) nz({ at: 0.42 + i * 0.065 + rnd(0, 0.04), dur: 0.018, f: rnd(3800, 7000), q: 1.4, vol: 0.075 * (1 - i / 16), a: 0.001 }); }
}

// 大招：每种元素一段（尘洛复刻别人时，用被复刻的那种）
function ult(el, id) {
  const P = vo(id).pitch;
  if (el === "seal") { ring(660, 1.3, 0.1); tn({ dur: 0.6, f: 1320, f1: 330, vol: 0.05 }); nz({ dur: 0.5, f: 1200, f1: 300, q: 0.8, vol: 0.12 }); }
  else if (el === "life") { tn({ dur: 0.14, f: 75, f1: 50, vol: 0.28 }); tn({ at: 0.2, dur: 0.14, f: 75, f1: 50, vol: 0.22 }); notes([523, 659, 784, 1047], { at: 0.3, dur: 0.3, type: "triangle", vol: 0.045, step: 0.06 }); }
  else if (el === "oath") { tn({ dur: 1.0, f: 98, type: "sawtooth", lp: 500, vol: 0.12, a: 0.06 }); tn({ dur: 1.0, f: 147, type: "sawtooth", lp: 500, vol: 0.08, a: 0.06 }); ring(392, 1.1, 0.08, 0.05); nz({ dur: 0.3, f: 400, type: "lowpass", vol: 0.15 }); }
  else if (el === "bow") { tn({ dur: 0.5, f: 90, f1: 150, type: "sawtooth", lp: 700, vol: 0.06, a: 0.1 }); ring(880, 0.4, 0.03); }
  else if (el === "burn") { nz({ dur: 0.9, f: 300, f1: 1600, type: "lowpass", vol: 0.32, a: 0.12 }); tn({ dur: 0.6, f: 110, f1: 55, type: "sawtooth", lp: 600, vol: 0.08 }); for (let i = 0; i < 9; i++) nz({ at: rnd(0.05, 0.75), dur: 0.015, f: 4200, type: "highpass", vol: 0.07 }); }
  else if (el === "stone") { nz({ dur: 1.0, f: 140, type: "lowpass", vol: 0.32, a: 0.05 }); tn({ dur: 1.0, f: 55, vol: 0.2, a: 0.03 }); nz({ dur: 0.08, f: 2000, q: 2, vol: 0.16 }); ring(220, 0.8, 0.04, 0.05); }
  else if (el === "tide") { nz({ dur: 0.8, f: 400, f1: 2200, q: 0.7, vol: 0.26, a: 0.22 }); for (let i = 0; i < 5; i++) tn({ at: rnd(0.1, 0.6), dur: 0.07, f: rnd(250, 400), f1: rnd(900, 1400), vol: 0.035 }); }
  else if (el === "bells") { /* 「鹿铃」乘风：鹿抬起前腿一跺，铃铛响成一片，鹿群从身后跑过去 */
    nz({ dur: 1.1, f: 420, f1: 2600, q: 0.5, vol: 0.17, a: 0.32 }); [587, 880, 1175].forEach((f, i) => tn({ at: 0.02 + i * 0.07, dur: 0.6, f, type: "triangle", vol: 0.034, a: 0.02 })); for (let i = 0; i < 16; i++) { const f = (i % 2 ? 2637 : 2093) * rnd(0.985, 1.015), v = 0.02 * Math.sin(Math.PI * (i + 1) / 17) + 0.004; tn({ at: 0.03 + i * 0.066, dur: 0.12, f, vol: v, a: 0.002 }); tn({ at: 0.03 + i * 0.066, dur: 0.07, f: f * 2.76, vol: v * 0.35, a: 0.002 }); }
    for (let i = 0; i < 22; i++) { const at = 0.16 + i * 0.045 + rnd(0, 0.02), v = 0.085 * Math.sin(Math.PI * (i + 1) / 23); tn({ at, dur: 0.06, f: rnd(170, 270), f1: 110, type: "triangle", vol: v, a: 0.001 }); if (i % 2) nz({ at, dur: 0.03, f: 900, q: 1, vol: v * 0.8, a: 0.001 }); } }
  else if (el === "stall") {} /* 「货郎」：棚子撑起来的声音自己放（stall 的 school） */
  else if (el === "fair") {} /* 「元宵」：灯山亮起来的锣鼓自己放（fair 的 mount） */
  else if (el === "sail") {} /* 「远航」：破浪、船号自己放（voyage 的 ship） */
  else if (el === "shadow") {} /* 「皮影戏」：拉幕的锣鼓自己放（opera 的 curtain / bow） */
  else if (el === "kite") {} /* 「纸鸢」：风筝升起来的声音自己放（paper 的 rise） */
  else if (el === "crayon") {} /* 「纸箱骑士」：画大红叉的声音自己放（craft 的 cross） */
  else if (el === "lava") {} /* 「熔岩」：石壳合上的声音自己放（magma 的 shell） */
  else if (el === "star") {} /* 「追星」：松手那一声狼嚎自己放（starry 的 howl） */
  else if (el === "koi") {} /* 「锦鲤」：开渠的声音自己放（pond 的 wave） */
  else if (el === "festa") {} /* 「拜年队」：称王的锣鼓自己放（festa 的 crown） */
  else if (el === "petal") {} /* 「花开」：大招的声音自己放（petal 的 open） */
  else if (el === "wick") {} /* 「灯芯」：大招的声音自己放（candle 的 life / burn） */
  else if (el === "spark") {} /* 「烟花」：大招的声音自己放（crackers 的 save / show） */
  else if (el === "gate") { /* 「守岁」：地底下轰隆隆升起一座城门，落定「咚」的一声，除夕的钟敲两下 */
    nz({ dur: 0.34, f: 150, f1: 420, type: "lowpass", vol: 0.34, a: 0.06 }); tn({ dur: 0.3, f: 52, f1: 74, vol: 0.2, a: 0.04 }); tn({ at: 0.22, dur: 0.4, f: 96, f1: 48, vol: 0.32, a: 0.002 }); nz({ at: 0.22, dur: 0.12, f: 620, type: "lowpass", vol: 0.3, a: 0.002 });
    for (const [at, v] of [[0.26, 1], [0.82, 0.6]]) [[196, 0.09, 1.5], [294, 0.045, 1.2], [494, 0.03, 0.9], [784, 0.016, 0.6]].forEach(([f, w, d]) => tn({ at, dur: d, f, vol: w * v, a: 0.004 })); }
  else if (el === "wool") { /* 「暖绒」百衲衣：一群小羊咩咩叫着蹦出来，两根针噼里啪啦织到顶，毯子往身上一裹，一声小锣 */
    nz({ dur: 0.2, f: 900, f1: 300, type: "lowpass", vol: 0.22, a: 0.005 }); [[520, 0.02, 0.05], [640, 0.13, 0.042], [470, 0.25, 0.04], [700, 0.36, 0.032]].forEach(([f, at, v]) => baa(f * rnd(0.97, 1.03), v, at, 0.3));
    for (let i = 0; i < 9; i++) tn({ at: 0.08 + i * 0.05, dur: 0.028, f: (i % 2 ? 1750 : 1380) * rnd(0.97, 1.03), f1: 900, type: "triangle", vol: 0.05, a: 0.001 }); [392, 440, 523, 587, 659, 784].forEach((f, i) => tn({ at: 0.1 + i * 0.075, dur: 0.2, f, type: "triangle", vol: 0.04, a: 0.006 }));
    nz({ at: 0.62, dur: 0.3, f: 500, f1: 1300, type: "lowpass", vol: 0.24, a: 0.1 }); [262, 523, 784, 1047].forEach((f, i) => tn({ at: 0.9, dur: 1.0 - i * 0.12, f, type: "triangle", vol: 0.05 - i * 0.008, a: 0.006 })); tn({ at: 0.9, dur: 0.9, f: 196, f1: 180, vol: 0.09, a: 0.004 }); tn({ at: 0.9, dur: 0.5, f: 2093, vol: 0.022, a: 0.002 }); }
  else if (el === "wind") { nz({ dur: 0.9, f: 500, f1: 3000, q: 0.6, vol: 0.22, a: 0.3 }); tn({ at: 0.1, dur: 0.55, f: 784, f1: 1175, vol: 0.045, a: 0.08, vib: [6, 12] }); }
  else if (el === "dust") { for (let i = 0; i < 6; i++) tn({ at: i * 0.05, dur: 0.05, f: [740, 988, 1109, 1480][(Math.random() * 4) | 0], type: "square", lp: 3000, vol: 0.03 }); nz({ dur: 0.4, f: 3000, q: 1.5, vol: 0.07 }); }
  else if (el === "crown") { notes([392, 523, 659, 784], { dur: 0.32, type: "sawtooth", lp: 1400, vol: 0.05, step: 0.09 }); tn({ at: 0.36, dur: 0.8, f: 1047, type: "triangle", vol: 0.06 }); ring(784, 1.0, 0.05, 0.36); }
  else if (el === "joy") { notes([698, 880, 1175, 1397], { dur: 0.28, type: "triangle", vol: 0.05, step: 0.05 }); haha(6, 520, 0.045, 0.14); haha(5, 390, 0.03, 0.22); nz({ dur: 0.4, f: 2600, type: "highpass", vol: 0.06, a: 0.02 }); }
  else if (el === "ink") { for (let i = 0; i < 9; i++) nz({ at: i * 0.045, dur: 0.05, f: rnd(2600, 4600), q: 0.8, vol: 0.09, a: 0.004 }); notes([466, 554, 698, 932], { dur: 0.5, type: "triangle", vol: 0.045, step: 0.09 }); } /* 梅墨·凭记忆重写：哗啦啦翻书，一串慢慢往上的音 */
  else if (el === "lamp") { notes([262, 311, 392, 466], { at: 0.04, dur: 0.5, type: "triangle", vol: 0.05, step: 0.07 }); tn({ dur: 0.6, f: 98, f1: 62, vol: 0.18, a: 0.02 }); nz({ dur: 0.5, f: 420, f1: 1500, q: 0.6, vol: 0.1, a: 0.12 }); } /* 费尔·倒戈 */
  else if (el === "school") { notes([415, 523, 622, 830], { at: 0.05, dur: 0.4, type: "triangle", vol: 0.045, step: 0.08 }); tn({ dur: 0.24, f: 130, f1: 60, vol: 0.2, a: 0.002 }); nz({ dur: 0.18, f: 600, type: "lowpass", vol: 0.2, a: 0.01 }); } /* 洛因·开课：木头架子咚地立起来（钟声在 purse 的 bell） */
  else if (el === "drum") { for (const [at, f, v] of [[0, 150, 0.2], [0.11, 150, 0.2], [0.24, 92, 0.34]]) { tn({ at, dur: 0.26, f, f1: f * 0.45, vol: v, a: 0.002 }); nz({ at, dur: 0.05, f: 900, q: 0.8, vol: v * 0.6, a: 0.002 }); } nz({ at: 0.24, dur: 0.42, f: 700, f1: 260, type: "lowpass", vol: 0.16, a: 0.02 }); notes([349, 349, 523], { at: 0.02, dur: 0.34, type: "sawtooth", lp: 1500, vol: 0.04, step: 0.11 }); } /* 霍纳·站出来：咚、咚、咚，最后一下踩在地上 */
  else if (el === "city") { for (const [at, v] of [[0, 1], [0.34, 0.6]]) { ring(587, 1.1, 0.085 * v, at); ring(880, 0.8, 0.045 * v, at); ring(1478, 0.5, 0.024 * v, at); tn({ at, dur: 0.5, f: 147, f1: 139, vol: 0.2 * v, a: 0.002 }); } nz({ dur: 0.4, f: 300, f1: 1700, q: 0.7, vol: 0.13, a: 0.12 }); notes([587, 740, 880, 1175], { at: 0.1, dur: 0.34, type: "triangle", vol: 0.045, step: 0.08 }); } /* 贝克·城还在：城头敲钟，灯一盏一盏亮 */
  else if (el === "judge") { nz({ dur: 0.24, f: 260, f1: 900, type: "lowpass", vol: 0.1, a: 0.16 }); nz({ at: 0.2, dur: 0.3, f: 2600, f1: 500, q: 0.7, vol: 0.26, a: 0.004 }); tn({ at: 0.21, dur: 0.4, f: 120, f1: 46, vol: 0.24, a: 0.002 }); ring(294, 1.5, 0.07, 0.24); } /* 岩谷·止戈：吸一口气，一刀，然后安静下来 */
  else if (el === "grain") { /* 「丰年」止戈：风吹过麦田沙沙响，一刀割过去，麦粒哗地撒下来，最后一声木头钟 */
    nz({ dur: 0.26, f: 2200, f1: 4200, q: 0.5, vol: 0.09, a: 0.16 }); nz({ at: 0.21, dur: 0.24, f: 5600, f1: 900, q: 0.6, vol: 0.26, a: 0.004 }); tn({ at: 0.22, dur: 0.38, f: 120, f1: 46, vol: 0.22, a: 0.002 }); for (let i = 0; i < 34; i++) nz({ at: 0.3 + rnd(0, 0.75), dur: 0.013, f: rnd(2400, 5200), q: 2.6, vol: 0.085 * rnd(0.4, 1), a: 0.001 }); tn({ at: 0.5, dur: 0.9, f: 294, type: "triangle", vol: 0.05, a: 0.003 }); tn({ at: 0.5, dur: 0.5, f: 588, vol: 0.02, a: 0.003 }); }
  else if (el === "candy") { [1047, 1319, 1568, 2093].forEach((f, i) => ring(f, 0.34, 0.032, i * 0.05)); haha(6, 520, 0.045, 0.14); haha(5, 390, 0.03, 0.22); nz({ dur: 0.34, f: 900, f1: 260, type: "lowpass", vol: 0.16, a: 0.01 }); nz({ at: 0.05, dur: 0.4, f: 4200, type: "highpass", vol: 0.05, a: 0.03 }); }
  else if (el === "hare") snow("boom");
  else if (el === "feitie") letterSnd("burn");
  else if (el === "ice") { nz({ dur: 0.16, f: 2400, f1: 500, q: 0.7, vol: 0.2, a: 0.001 }); tn({ dur: 0.34, f: 170, f1: 48, vol: 0.16 }); [523, 784, 1047, 1568].forEach((f, i) => tn({ at: 0.06 + i * 0.05, dur: 1.4, f, vol: 0.034 - i * 0.004, a: 0.16, vib: [5, 4 + i * 2] })); [3136, 2637, 2093, 1760, 1319].forEach((f, i) => tn({ at: 0.1 + i * 0.075, dur: 0.42, f, vol: 0.02, a: 0.002 })); nz({ dur: 1.1, f: 2600, type: "highpass", vol: 0.045, a: 0.3 }); }
  else if (el === "wave") { nz({ dur: 0.35, f: 1500, f1: 600, vol: 0.18, a: 0.02 }); ring(P * 2, 0.5, 0.04); }
  else { tn({ dur: 0.35, f: 220, f1: 880, type: "sawtooth", lp: 2000, vol: 0.12 }); nz({ dur: 0.3, f: 1500, q: 0.5, vol: 0.18 }); }
}

// 每个声音放完把音量倍数复位；打斗声音在回放拖进度条后的一小会儿里不放
const ev = (fn) => function (...a) { try { if (!hushed()) fn(...a); } finally { scale = 1; } };
const ui = (fn) => function (...a) { try { fn(...a); } finally { scale = 1; } };

export const sfx = {
  get on() { return on; },
  set(v) { on = v; try { localStorage.setItem("msj_sfx", v ? "on" : "off"); } catch (_) {} touchSet("msj_sfx"); if (v) arm(); else audioCheck(); },
  get vol() { return vol; },
  reload() { on = readOn(); vol = readVol(); if (master) master.gain.value = vol * 0.9; audioCheck(); }, /* 别的设备改了、恢复默认：照存的重读一遍 */
  setVol(v) { vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem("msj_sfx_vol", String(vol)); } catch (_) {} touchSet("msj_sfx_vol"); if (master) master.gain.value = vol * 0.9; },
  from(f) { scale = f && (f.isMe || f.me) ? 1 : 0.7; return sfx; }, /* 谁发出的声音：对面的角色小一点，例：sfx.from(this).swing(...) */
  gain(k) { scale = k; return sfx; },
  hush(sec) { hushUntil = performance.now() + sec * 1000; },

  // ---------- 打斗 ----------
  swing: ev((heavy, id) => {
    if (throttle("sw", 55)) return; const v = vo(id);
    nz({ dur: heavy ? 0.24 : 0.13, f: v.sw * (heavy ? 0.6 : 1) * rnd(0.92, 1.08), f1: v.sw * (heavy ? 0.35 : 0.6), q: v.q, vol: heavy ? 0.26 : 0.17, a: heavy ? 0.03 : 0.012 });
    if (v.ring) ring(v.ring * rnd(0.97, 1.03) * (heavy ? 0.8 : 1), heavy ? 0.3 : 0.18, v.rv * (heavy ? 1.3 : 1), 0.02);
    if (v.heavy) tn({ dur: 0.18, f: heavy ? 110 : 150, f1: 55, vol: heavy ? 0.14 : 0.07 });
    tail(v.el, heavy ? 1.3 : 1);
  }),
  hit: ev((heavy, id) => { /* id = 挨打的人：铠甲、石头身体听起来不一样 */
    if (throttle("hit", 40)) return;
    nz({ dur: 0.08, f: heavy ? 520 : 1100, q: 1.2, type: "lowpass", vol: heavy ? 0.42 : 0.3, a: 0.002 });
    tn({ dur: heavy ? 0.16 : 0.09, f: heavy ? 180 : 320, f1: 60, type: "square", lp: 1800, vol: heavy ? 0.26 : 0.16 });
    if (heavy) tn({ dur: 0.22, f: 85, f1: 40, vol: 0.18 });
    if (id === "selians") ring(900, 0.16, 0.035); else if (id === "yanxin") nz({ dur: 0.05, f: 2500, q: 2, vol: 0.1 });
  }),
  hurt: ev(() => { if (throttle("hurt", 80)) return; tn({ dur: 0.14, f: 220, f1: 90, type: "square", lp: 1500, vol: 0.22 }); nz({ dur: 0.07, f: 900, type: "lowpass", vol: 0.25, a: 0.002 }); }),
  dash: ev((id) => { if (throttle("dash", 80)) return; nz({ dur: 0.18, f: 2400, q: 0.6, type: "highpass", vol: 0.12 }); tail(vo(id).el, 0.8); }),
  dodge: ev((id) => { if (throttle("dodge", 90)) return; nz({ dur: 0.17, f: 900, f1: 3200, q: 0.9, vol: 0.13, a: 0.03 }); tail(vo(id).el, 0.9); }),
  perfect: ev(() => { tn({ dur: 0.3, f: 1319, vol: 0.06 }); tn({ at: 0.05, dur: 0.35, f: 1976, vol: 0.05 }); nz({ dur: 0.3, f: 6000, type: "highpass", vol: 0.04, a: 0.05 }); }),
  jump: ev((id, air) => { if (throttle("jump", 90)) return; const own = JUMPS[vo(id).el]; if (own) { own(air); return; } /* 「限定」的皮肤：跳有自己的一套声音 */ tn({ dur: 0.09, f: air ? 360 : 260, f1: air ? 720 : 520, vol: 0.045 }); nz({ dur: 0.07, f: 1800, type: "highpass", vol: 0.05 }); if (vo(id).el === "wind") tail("wind", 0.6); }),
  land: ev((hard) => {
    if (hard) { tn({ dur: 0.28, f: 120, f1: 42, vol: 0.3 }); nz({ dur: 0.22, f: 800, type: "lowpass", vol: 0.32, a: 0.003 }); }
    else { if (throttle("land", 150)) return; nz({ dur: 0.06, f: 380, type: "lowpass", vol: 0.12, a: 0.003 }); }
  }),
  ko: ev((id) => { /* 倒地：先一声“叹”，0.3 秒后身体落地的闷响 */
    const v = vo(id);
    tn({ dur: 0.55, f: v.pitch, f1: v.pitch / 2, type: v.tint, lp: 1500, vol: 0.05, a: 0.02 });
    nz({ at: 0.3, dur: 0.28, f: 300, type: "lowpass", vol: 0.32, a: 0.004 }); tn({ at: 0.3, dur: 0.32, f: 95, f1: 40, vol: 0.24 });
  }),
  heal: ev(() => { if (throttle("heal", 150)) return; tn({ dur: 0.12, f: 660, f1: 990, vol: 0.05 }); }),
  revive: ev(() => { tn({ dur: 0.14, f: 75, f1: 50, vol: 0.25 }); notes([392, 523, 659, 784, 1047], { at: 0.12, dur: 0.35, type: "triangle", vol: 0.05, step: 0.07 }); }),
  skill: ev((id, kind) => ult(kind || vo(id).el, id)), /* 大招 */
  copy: ev((kind) => { for (let i = 0; i < 4; i++) tn({ at: i * 0.04, dur: 0.04, f: [740, 1480, 988, 1976][i], type: "square", lp: 3000, vol: 0.03 }); ult(kind || "dust", "chenluo"); }), /* 尘洛放复刻来的大招 */
  summon: ev(() => { if (throttle("summon", 120)) return; notes([784, 1175], { dur: 0.16, vol: 0.04, step: 0.06 }); nz({ dur: 0.25, f: 4000, type: "highpass", vol: 0.04, a: 0.05 }); }), /* 凯里叫来一个分灵 */
  command: ev(() => { tn({ dur: 0.22, f: 330, f1: 494, type: "sawtooth", lp: 1500, vol: 0.07 }); nz({ dur: 0.3, f: 1200, f1: 2600, q: 0.7, vol: 0.1, a: 0.02 }); }), /* 凯里号令：手下闪回身边 */
  read: ev(() => { notes([1200, 1600, 2000], { dur: 0.06, vol: 0.04, step: 0.07 }); nz({ dur: 0.25, f: 3200, q: 2, vol: 0.04, a: 0.05 }); }), /* 尘洛记下对手的大招 */
  aim: ev(() => { tn({ dur: 0.5, f: 90, f1: 150, type: "sawtooth", lp: 600, vol: 0.05, a: 0.08 }); nz({ dur: 0.4, f: 1200, q: 3, vol: 0.03, a: 0.2 }); }), /* 西蒙拉满弓 */
  empower: ev(() => { tn({ dur: 0.28, f: 110, f1: 220, type: "sawtooth", lp: 700, vol: 0.09 }); nz({ dur: 0.12, f: 600, type: "lowpass", vol: 0.14 }); }), /* 岩心强化 */
  burrow: ev((hare) => { if (hare === "feitie") return letterSnd("fold"); if (hare) return snow("dive"); nz({ dur: 0.32, f: 600, f1: 180, type: "lowpass", vol: 0.2 }); for (let i = 0; i < 4; i++) nz({ at: rnd(0, 0.25), dur: 0.02, f: 1500, q: 2, vol: 0.06 }); }),
  emerge: ev((hare) => { if (hare === "feitie") return letterSnd("open"); if (hare) return snow("pop"); nz({ dur: 0.22, f: 200, f1: 900, type: "lowpass", vol: 0.3 }); tn({ dur: 0.18, f: 160, f1: 60, vol: 0.2 }); }),
  dress(id, voice) { worn[id] = voice || null; }, /* 这个角色现在穿的皮肤有没有自己的声线 */
  deer: ev((k) => { if (!throttle("deer-" + k, k === "hit" || k === "thump" ? 55 : 90)) deer(k); }), /* 藤希的「鹿铃」 */
  wool: ev((k) => { if (!throttle("wool-" + k, k === "hit" || k === "thump" ? 55 : 120)) wool(k); }), /* 普利斯的「暖绒」 */
  harvest: ev((k) => { if (!throttle("harvest-" + k, k === "hit" || k === "ink" || k === "thump" ? 55 : 90)) harvest(k); }), /* 岩谷的「丰年」 */
  party: ev((k) => { if (!throttle("pt-" + k, k === "ding" ? 90 : k === "slap" ? 60 : 110)) festa(k); }), /* 凯里的「拜年队」 */
  firework: ev((k, n) => { if (!throttle("fw-" + k, k === "pop" ? 34 : 90)) crackers(k, n); }), /* 未结的「烟花」 */
  wick: ev((k) => { if (!throttle("wick-" + k, k === "hit" ? 45 : k === "thump" ? 55 : 90)) candle(k); }), /* 未结的「灯芯」 */
  thief: ev((k) => { if (!throttle("thief-" + k, k === "hit" ? 45 : k === "thump" ? 55 : 90)) heist(k); }), /* 尘洛的「怪盗」 */
  peddle: ev((k) => { if (!throttle("stall-" + k, k === "hit" ? 45 : k === "bang" ? 60 : 90)) stall(k); }), /* 洛因的「货郎」 */
  fair: ev((k) => { if (!throttle("fair-" + k, k === "hit" ? 45 : k === "bang" ? 60 : 90)) fair(k); }), /* 费尔的「元宵」 */
  voyage: ev((k) => { if (!throttle("voyage-" + k, k === "hit" ? 45 : k === "ram" ? 60 : 90)) seaway(k); }), /* 霍纳的「远航」 */
  candy: ev((k) => { if (!throttle("candy-" + k, k === "ha" || k === "roll" ? 110 : 80)) candy(k); }), /* 喜灵的「糖霜」 */
  shadow: ev((k) => { if (!throttle("shadow-" + k, k === "hit" ? 45 : k === "hoof" || k === "gong" || k === "boom" ? 55 : 90)) opera(k); }), /* 梅墨的「皮影戏」 */
  kite: ev((k) => { if (!throttle("kite-" + k, k === "hit" ? 45 : k === "thump" ? 55 : k === "whirr" || k === "crank" ? 40 : 90)) paper(k); }), /* 贝克的「纸鸢」 */
  feitie: ev((k) => { if (!throttle("ft-" + k, k === "step" || k === "slide" ? 90 : 70)) letterSnd(k); }), /* 闲材的「飞帖」 */
  box: ev((k) => { if (!throttle("box-" + k, k === "hit" || k === "rub" || k === "rip" ? 45 : k === "thump" ? 55 : 90)) craft(k); }), /* 乐尼的「纸箱骑士」 */
  lava: ev((k) => { if (!throttle("lava-" + k, k === "hit" ? 45 : k === "thump" || k === "boom" ? 55 : 90)) magma(k); }), /* 岩心的「熔岩」 */
  star: ev((k) => { if (!throttle("star-" + k, k === "hit" ? 45 : k === "thump" ? 55 : 80)) starry(k); }), /* 西蒙的「追星」 */
  koi: ev((k) => { if (!throttle("koi-" + k, k === "hit" ? 45 : k === "thump" ? 55 : 90)) pond(k); }), /* 潮琳的「锦鲤」 */
  bloom: ev((k) => { if (!throttle("bloom-" + k, k === "hit" ? 45 : k === "thump" ? 55 : 90)) petal(k); }), /* 塞连斯的「花开」 */
  gate: ev((k) => { if (!throttle("gate-" + k, k === "hit" || k === "thump" ? 55 : 90)) gateway(k); }), /* 高尔德的「守岁」 */
  ice: ev((k) => { if (!throttle("ice-" + k, k === "hit" ? 55 : 40)) ice(k); }), /* 乐尼的「极光」 */
  paw: ev((heavy) => { if (!throttle("paw", 55)) snow(heavy ? "thump" : "hit"); }), /* 闲材的「雪兔」打中 */
  lean: ev((k) => { /* 费尔：lamp 灯一亮、take 影子（怪）站过来、full 信任满了、stab / stab2 翻脸（信任少 / 多）、gone 影子散了、mad 没捅死它发疯了、brave 那几夜、turn 倒戈、dead 装死躺下 */
    if (throttle("lean-" + k, 70)) return; if (worn.feier === "feier-yuanxiao") { if (k !== "turn") fair("l-" + k); return; } /* 「元宵」有自己的一套；倒戈的锣鼓是灯山那边放的 */
    if (k === "lamp") { ring(rnd(1750, 1900), 0.22, 0.045); nz({ dur: 0.26, f: 700, f1: 2600, q: 0.7, vol: 0.11, a: 0.05 }); tn({ at: 0.02, dur: 0.2, f: 392, f1: 523, type: "triangle", vol: 0.06, a: 0.02 }); }
    else if (k === "take") { tn({ dur: 0.42, f: 82, f1: 147, vol: 0.2, a: 0.09 }); nz({ dur: 0.4, f: 260, f1: 900, q: 0.8, vol: 0.12, a: 0.14 }); tn({ at: 0.12, dur: 0.3, f: 196, f1: 233, type: "triangle", vol: 0.06, a: 0.05 }); }
    else if (k === "full") { ring(1046, 0.3, 0.05); ring(1568, 0.26, 0.035, 0.09); }
    else if (k === "stab" || k === "stab2") { const b = k === "stab2"; nz({ dur: 0.07, f: 1900, q: 0.9, vol: 0.24, a: 0.001 }); tn({ dur: b ? 0.34 : 0.18, f: b ? 150 : 190, f1: b ? 42 : 80, vol: b ? 0.34 : 0.22, a: 0.002 }); nz({ at: 0.03, dur: b ? 0.4 : 0.2, f: b ? 500 : 900, f1: 160, type: "lowpass", vol: b ? 0.28 : 0.14, a: 0.004 }); if (b) { tn({ at: 0.05, dur: 0.4, f: 311, f1: 233, type: "sawtooth", lp: 900, vol: 0.06, a: 0.01 }); ring(2100, 0.14, 0.035, 0.03); } }
    else if (k === "gone") { nz({ dur: 0.4, f: 1600, f1: 380, q: 0.7, vol: 0.1, a: 0.02 }); tn({ dur: 0.3, f: 220, f1: 110, type: "triangle", vol: 0.07, a: 0.01 }); }
    else if (k === "mad") { tn({ dur: 0.5, f: 120, f1: 210, type: "sawtooth", lp: 700, vol: 0.13, a: 0.03 }); nz({ dur: 0.45, f: 500, f1: 1200, q: 1.2, vol: 0.13, a: 0.04 }); }
    else if (k === "brave") { for (const at of [0, 0.16]) tn({ at, dur: 0.26, f: 98, f1: 60, vol: 0.28, a: 0.002 }); notes([262, 392, 523], { at: 0.06, dur: 0.5, type: "triangle", vol: 0.06, step: 0.1 }); }
    else if (k === "dead") { nz({ dur: 0.16, f: 320, type: "lowpass", vol: 0.24, a: 0.002 }); tn({ dur: 0.34, f: 300, f1: 130, type: "triangle", vol: 0.07, a: 0.02 }); }
    else { tn({ dur: 0.5, f: 131, f1: 98, vol: 0.16, a: 0.03 }); ring(1244, 0.4, 0.04, 0.04); nz({ dur: 0.5, f: 600, f1: 2200, q: 0.6, vol: 0.1, a: 0.1 }); }
  }),
  purse: ev((k) => { /* 洛因：pick 捡起一枚、owe 被人捡走、call 收账、bell 上课钟、chalk 粉笔头 */
    if (throttle("purse-" + k, k === "pick" ? 42 : 60)) return; if (worn.luoyin === "luoyin-peddler") { if (k !== "bell") stall("p-" + k); return; } /* 「货郎」有自己的一套；上课铃是棚子撑开那边放的 */
    if (k === "pick") { ring(rnd(2900, 3300), 0.12, 0.026); tn({ dur: 0.03, f: 1500, f1: 1100, type: "triangle", vol: 0.035, a: 0.001 }); }
    else if (k === "owe") { ring(2300, 0.16, 0.03); tn({ at: 0.04, dur: 0.14, f: 520, f1: 330, type: "triangle", vol: 0.05 }); }
    else if (k === "call") { nz({ dur: 0.34, f: 900, f1: 3200, q: 0.7, vol: 0.12, a: 0.08 }); for (let i = 0; i < 8; i++) ring(2300 + i * 190, 0.12, 0.024, i * 0.038); tn({ dur: 0.1, f: 260, f1: 180, type: "triangle", vol: 0.12, a: 0.002 }); }
    else if (k === "bell") for (const at of [0, 0.24, 0.48]) { ring(1244, 0.5, 0.06, at); ring(1865, 0.34, 0.03, at); tn({ at, dur: 0.4, f: 622, type: "triangle", vol: 0.05, a: 0.002 }); }
    else { nz({ dur: 0.05, f: 2600, q: 1.6, vol: 0.2, a: 0.001 }); tn({ dur: 0.05, f: 1400, f1: 700, type: "square", lp: 2400, vol: 0.05, a: 0.001 }); nz({ at: 0.04, dur: 0.14, f: 5200, type: "highpass", vol: 0.04 }); }
  }),
  lance: ev((k) => { /* 贝克：tip 枪尖打中，铁声「叮」的一下，后面带一点钟的尾音 */
    if (throttle("lance-" + k, 60)) return; ring(rnd(2350, 2480), 0.26, 0.06); ring(3560, 0.12, 0.028, 0.004); tn({ dur: 0.06, f: 1240, f1: 900, type: "triangle", vol: 0.1, a: 0.001 }); nz({ dur: 0.04, f: 4200, q: 1.4, vol: 0.09, a: 0.001 });
  }),
  notch: ev((k) => { /* 霍纳：cut 在木头上刻一道、plant 旗插进地里、pull 旗拔出来 */
    if (worn.huona === "huona-voyage" || throttle("notch-" + k, 70)) return; /* 「远航」：升帆、立桅杆的声音自己放（voyage） */
    if (k === "cut") { tn({ dur: 0.05, f: 1180, f1: 820, type: "triangle", vol: 0.13, a: 0.001 }); tn({ dur: 0.09, f: 560, f1: 500, vol: 0.08, a: 0.001 }); nz({ dur: 0.05, f: 3400, q: 1.4, vol: 0.06, a: 0.001 }); }
    else if (k === "plant") { tn({ dur: 0.26, f: 150, f1: 48, vol: 0.32, a: 0.002 }); nz({ dur: 0.12, f: 700, type: "lowpass", vol: 0.32, a: 0.002 }); tn({ dur: 0.1, f: 420, f1: 300, type: "triangle", vol: 0.1, a: 0.001 }); for (let i = 0; i < 3; i++) nz({ at: 0.09 + i * 0.08, dur: 0.07, f: 900 + i * 260, q: 0.6, vol: 0.09, a: 0.02 }); } /* 闷响，然后布抖三下 */
    else { nz({ dur: 0.2, f: 700, f1: 2600, q: 0.7, vol: 0.18, a: 0.05 }); tn({ dur: 0.12, f: 210, f1: 420, type: "triangle", vol: 0.08 }); }
  }),
  joy: ev((k) => { /* 喜灵：blink 闪走、swap 换位、robe 百衲衣裹走（「糖霜」是 sack：礼物袋装走；sled：闪避的雪橇）、laugh 一片大笑、giggle 笑出声 */
    if (throttle("joy-" + k, k === "giggle" ? 160 : 60)) return;
    if (k === "blink") { tn({ dur: 0.16, f: 520, f1: 1560, vol: 0.06 }); nz({ dur: 0.14, f: 2800, type: "highpass", vol: 0.08 }); tn({ at: 0.04, dur: 0.05, f: 210, f1: 120, type: "square", lp: 900, vol: 0.1 }); } /* 最后一声：拐杖戳在地上 */
    else if (k === "swap") { tn({ dur: 0.12, f: 1560, f1: 620, vol: 0.05 }); tn({ at: 0.07, dur: 0.14, f: 620, f1: 1860, vol: 0.055 }); nz({ dur: 0.16, f: 3000, type: "highpass", vol: 0.07 }); }
    else if (k === "robe") { nz({ dur: 0.16, f: 700, f1: 2200, q: 0.6, vol: 0.2, a: 0.02 }); nz({ at: 0.18, dur: 0.2, f: 1800, f1: 600, q: 0.6, vol: 0.16, a: 0.02 }); tn({ at: 0.18, dur: 0.16, f: 880, f1: 1320, type: "triangle", vol: 0.04 }); } /* 布裹起来、再抖开 */
    else if (k === "sack") { /* 跟画面一拍一拍对着：袋子往上一套、绳一勒、一路铃铛、落地、噗地吐出来、弹簧弹出笑脸 */
      nz({ dur: 0.1, f: 520, f1: 2000, q: 0.6, vol: 0.17, a: 0.015 }); nz({ at: 0.08, dur: 0.045, f: 3400, f1: 4600, q: 1.6, vol: 0.1 });
      [2093, 2637, 2349, 3136].forEach((f, i) => ring(f, 0.16, 0.022, 0.1 + i * 0.03)); nz({ at: 0.2, dur: 0.09, f: 420, f1: 150, type: "lowpass", vol: 0.17 });
      tn({ at: 0.25, dur: 0.07, f: 300, f1: 1150, vol: 0.085 }); nz({ at: 0.25, dur: 0.1, f: 2400, f1: 900, q: 0.7, vol: 0.09 }); [1047, 1319, 1568, 2093].forEach((f, i) => ring(f, 0.32, 0.03, 0.28 + i * 0.045));
      for (let i = 0; i < 5; i++) tn({ at: 0.42 + i * 0.042, dur: 0.045, f: i % 2 ? 300 + i * 14 : 520 - i * 26, f1: i % 2 ? 500 - i * 20 : 310, type: "triangle", vol: 0.05 - i * 0.008 });
    }
    else if (k === "sled") { nz({ dur: 0.26, f: 2600, f1: 5600, q: 0.7, vol: 0.075, a: 0.03 }); [0, 0.075, 0.15, 0.225].forEach((at, i) => { ring(i % 2 ? 2489 : 2217, 0.11, 0.019 - i * 0.002, at); ring(3322, 0.08, 0.011 - i * 0.001, at + 0.012); }); } /* 「糖霜」闪避：橇板擦着雪，一串雪橇铃 */
    else if (k === "bell") { ring(1568, 0.34, 0.045); ring(2093, 0.4, 0.035, 0.05); nz({ dur: 0.1, f: 5200, type: "highpass", vol: 0.05 }); } /* 冬天皮肤：铃铛打中 */
    else if (k === "laugh") { haha(7, 440, 0.03, 0.3); haha(6, 600, 0.026, 0.42); }
    else haha(3, 620, 0.045);
  }),
  // 飞出去的东西：arrow 箭、big 西蒙大招的箭、blade 恐·备的飞刃、wave 乐尼的新月斩、water 潮琳的水弹、pool 潮琳的水潭
  shoot: ev((id, kind, sub) => { /* sub：「货郎」弹的是哪样货 */
    if (kind === "arrow") { if (throttle("arrow", 50)) return; tn({ dur: 0.12, f: 330, f1: 170, type: "triangle", vol: 0.09 }); tn({ dur: 0.07, f: 700, f1: 300, vol: 0.03 }); nz({ dur: 0.16, f: 3000, f1: 1500, q: 1, vol: 0.06, a: 0.01 }); if (vo(id).el === "star") tn({ at: 0.01, dur: 0.24, f: 2637, f1: 1760, vol: 0.02, a: 0.002 }); } /* 「追星」多一声流星划过去 */
    else if (kind === "big") { tn({ dur: 0.3, f: 220, f1: 100, type: "triangle", vol: 0.16 }); nz({ dur: 0.45, f: 800, f1: 260, vol: 0.22, a: 0.005 }); tn({ dur: 0.35, f: 90, f1: 42, vol: 0.22 }); nz({ dur: 0.5, f: 4000, f1: 1500, q: 0.8, vol: 0.07, a: 0.03 }); }
    else if (kind === "orb") { if (throttle("orb", 50)) return; tn({ dur: 0.13, f: 620, f1: 1240, type: "triangle", vol: 0.075 }); tn({ at: 0.03, dur: 0.12, f: 1240, f1: 1560, vol: 0.03 }); nz({ dur: 0.09, f: 2600, q: 0.9, vol: 0.05, a: 0.008 }); } /* 喜灵的光球；orb2 是拐杖自己丢的，轻一点 */
    else if (kind === "orb2") { if (throttle("orb2", 90)) return; tn({ dur: 0.1, f: 780, f1: 1320, type: "triangle", vol: 0.032 }); }
    else if (kind === "coin") { if (throttle("fcoin", 45)) return; if (worn[id] === "luoyin-peddler") { stall("p-" + (sub | 0)); return; } ring(rnd(2500, 2800), 0.16, 0.05); ring(3900, 0.08, 0.022, 0.01); nz({ dur: 0.07, f: 3600, f1: 2200, q: 1.2, vol: 0.06, a: 0.004 }); tn({ dur: 0.04, f: 900, f1: 500, type: "triangle", vol: 0.06, a: 0.001 }); } /* 洛因弹铜钱 */
    else if (kind === "blade") { nz({ dur: 0.28, f: 2200, f1: 1400, q: 2, vol: 0.1, a: 0.02 }); ring(1800, 0.15, 0.025); }
    else if (kind === "water") { if (throttle("water", 50)) return; tn({ dur: 0.09, f: 260, f1: 900, vol: 0.09 }); nz({ dur: 0.1, f: 1400, q: 1.2, vol: 0.07 }); }
    else if (kind === "pool") { nz({ dur: 0.35, f: 2000, f1: 380, type: "lowpass", vol: 0.22 }); tn({ dur: 0.14, f: 180, f1: 600, vol: 0.09 }); tn({ at: 0.12, dur: 0.1, f: 300, f1: 1000, vol: 0.05 }); }
    else { if (throttle("wave", 60)) return; nz({ dur: 0.3, f: 1500, f1: 700, q: 1, vol: 0.15, a: 0.02 }); const v = vo(id); if (v.ring) tn({ dur: 0.22, f: v.ring * 0.56, f1: v.ring * 0.37, vol: 0.035 }); if (v.el === "ice") ice("wave"); if (v.el === "crayon") craft("wave"); }
  }),
  spell: ev((sid, sub) => { /* 六生相；sub：恐·备是出盾（shield）还是飞刃 */
    if (sid === "xi") { tn({ dur: 0.12, f: 600, f1: 1800, vol: 0.06 }); nz({ dur: 0.12, f: 3000, type: "highpass", vol: 0.09 }); }
    else if (sid === "si") { nz({ dur: 0.1, f: 400, type: "lowpass", vol: 0.16 }); tn({ dur: 0.3, f: 262, type: "triangle", vol: 0.06 }); ring(523, 0.6, 0.05, 0.02); }
    else if (sid === "ai") notes([1047, 784, 659], { dur: 0.35, vol: 0.045, step: 0.07 });
    else if (sid === "nu") { tn({ dur: 0.35, f: 80, f1: 40, vol: 0.28 }); nz({ dur: 0.35, f: 900, f1: 200, type: "lowpass", vol: 0.32 }); nz({ dur: 0.06, f: 2500, q: 2, vol: 0.14 }); }
    else if (sid === "kong") { if (sub === "shield") { ring(880, 0.45, 0.05); tn({ dur: 0.2, f: 440, vol: 0.05 }); } }
    else if (sid === "jing") { tn({ dur: 0.25, f: 523, f1: 784, vol: 0.05 }); tn({ at: 0.08, dur: 0.3, f: 784, f1: 1047, vol: 0.045 }); nz({ dur: 0.4, f: 6000, type: "highpass", vol: 0.03, a: 0.08 }); }
  }),
  block: ev(() => { ring(1400, 0.25, 0.06); nz({ dur: 0.05, f: 3000, q: 1.5, vol: 0.15 }); }),
  shieldBreak: ev(() => { for (let i = 0; i < 4; i++) ring(rnd(2000, 3800), 0.12, 0.02, i * 0.015); nz({ dur: 0.2, f: 4000, type: "highpass", vol: 0.1 }); }),
  deathCam: ev(() => { /* 死亡特写：一声低沉的“咚”，然后两下心跳 */
    tn({ dur: 1.0, f: 60, f1: 38, vol: 0.22, a: 0.01 }); nz({ dur: 1.1, f: 220, f1: 70, type: "lowpass", vol: 0.2, a: 0.01 }); nz({ dur: 0.7, f: 5000, f1: 2000, type: "highpass", vol: 0.03, a: 0.3 });
    tn({ at: 0.75, dur: 0.12, f: 70, f1: 50, vol: 0.18 }); tn({ at: 0.98, dur: 0.12, f: 70, f1: 50, vol: 0.13 });
  }),

  // ---------- 回合播报 ----------
  vs: ev(() => { if (throttle("ann", 600)) return; tn({ dur: 0.7, f: 110, type: "sawtooth", lp: 700, vol: 0.07, a: 0.02 }); tn({ dur: 0.7, f: 165, type: "sawtooth", lp: 700, vol: 0.05, a: 0.02 }); ring(440, 0.9, 0.04); nz({ dur: 0.5, f: 800, vol: 0.08, a: 0.01 }); }),
  round: ev(() => { if (throttle("ann", 600)) return; ring(196, 1.4, 0.11); tn({ dur: 1.2, f: 98, vol: 0.08 }); }),
  go: ev(() => { if (throttle("ann", 600)) return; tn({ dur: 0.08, f: 523, type: "square", lp: 2500, vol: 0.05 }); tn({ at: 0.07, dur: 0.16, f: 784, type: "square", lp: 2500, vol: 0.06 }); nz({ at: 0.07, dur: 0.18, f: 2500, type: "highpass", vol: 0.06 }); }),
  count: ev(() => tn({ dur: 0.07, f: 880, vol: 0.05 })),
  win: ev(() => { if (throttle("ann", 600)) return; notes([523, 659, 784], { dur: 0.25, type: "triangle", vol: 0.06, step: 0.1 }); tn({ at: 0.32, dur: 0.6, f: 1047, type: "triangle", vol: 0.07 }); tn({ at: 0.32, dur: 0.6, f: 523, type: "triangle", vol: 0.04 }); }),
  lose: ev(() => { if (throttle("ann", 600)) return; notes([392, 330], { dur: 0.35, type: "triangle", vol: 0.05, step: 0.16 }); tn({ at: 0.32, dur: 0.7, f: 262, type: "triangle", vol: 0.055 }); tn({ at: 0.32, dur: 0.7, f: 131, vol: 0.05 }); }),
  roundWin: ev(() => { if (throttle("ann", 600)) return; notes([659, 988], { dur: 0.22, type: "triangle", vol: 0.05, step: 0.09 }); }),
  roundLose: ev(() => { if (throttle("ann", 600)) return; notes([330, 247], { dur: 0.28, type: "triangle", vol: 0.045, step: 0.12 }); }),

  // ---------- 闯关（不死长夜）/ 剧情 ----------
  foeDie: ev((big) => { if (!big && throttle("foe", 60)) return; nz({ dur: big ? 0.8 : 0.25, f: 1200, f1: 250, type: "lowpass", vol: big ? 0.3 : 0.14 }); tn({ dur: big ? 0.7 : 0.2, f: 200, f1: 60, vol: big ? 0.2 : 0.09 }); }),
  coin: ev(() => { if (throttle("coin", 80)) return; tn({ dur: 0.06, f: 1568, vol: 0.03 }); tn({ at: 0.05, dur: 0.12, f: 2093, vol: 0.03 }); }),
  night: ev(() => { ring(147, 1.6, 0.1); nz({ dur: 1.4, f: 300, f1: 900, q: 0.5, vol: 0.06, a: 0.5 }); }),
  rumble: ev((d) => { const dur = Math.min(4, +d || 1); nz({ dur, f: 120, type: "lowpass", vol: 0.28, a: 0.08 }); tn({ dur, f: 48, vol: 0.14, a: 0.1 }); }),
  /* 碎片落地（debris.js）：木头「嗒」、石头「咯」、铁「叮」，v 多重 0～1。不用 rnd：碎片不动 Math.random */
  tock: ev((k, v = 0.5) => { const f = (k === "stone" ? 260 : k === "iron" ? 1480 : 520) * (0.86 + v * 0.3); tn({ dur: k === "iron" ? 0.16 : 0.05, f, f1: k === "iron" ? f : f * 0.72, type: k === "iron" ? "sine" : "triangle", vol: (k === "iron" ? 0.03 : 0.07) * v, a: 0.001 }); nz({ dur: 0.025, f: f * (k === "iron" ? 2 : 3.2), q: 1.4, vol: 0.06 * v, a: 0.001 }); }),
  crack: ev(() => { nz({ dur: 0.07, f: 2200, q: 2, vol: 0.2 }); nz({ at: 0.03, dur: 0.3, f: 500, type: "lowpass", vol: 0.25 }); }),
  flash: ev(() => { nz({ dur: 0.5, f: 2000, f1: 6000, type: "highpass", vol: 0.07, a: 0.05 }); ring(1047, 0.6, 0.03); }),

  // ---------- 网站 ----------
  click: ui(() => { if (throttle("click", 40)) return; tn({ dur: 0.04, f: 1250, f1: 900, vol: 0.035 }); nz({ dur: 0.015, f: 5000, type: "highpass", vol: 0.025 }); }),
  tap: ui(() => { if (throttle("click", 40)) return; tn({ dur: 0.035, f: 700, type: "triangle", vol: 0.04 }); }), /* 开关、分段选项 */
  back: ui(() => { if (throttle("click", 40)) return; tn({ dur: 0.07, f: 900, f1: 560, vol: 0.035 }); }),
  page: ui(() => { if (throttle("page", 120)) return; nz({ dur: 0.18, f: 900, f1: 2400, q: 0.8, vol: 0.05, a: 0.05 }); }),
  confirm: ui(() => { if (throttle("click", 40)) return; tn({ dur: 0.09, f: 660, vol: 0.045 }); tn({ at: 0.06, dur: 0.16, f: 990, vol: 0.045 }); }),
  pick: ui((id) => { /* 选角色：每个角色三个音的小动机，用自己的音色 */
    const v = vo(id), P = v.pitch < 200 ? v.pitch * 2 : v.pitch, buzzy = v.tint === "sawtooth" || v.tint === "square";
    notes(v.motif.map((m) => P * m), { dur: 0.18, type: v.tint, lp: 2200, vol: buzzy ? 0.035 : 0.05, step: 0.07 }); tail(v.el, 0.6);
  }),
  type: ui(() => { if (throttle("type", 55)) return; tn({ dur: 0.015, f: rnd(1300, 1500), type: "square", lp: 2500, vol: 0.012 }); }), /* 剧情对话打字 */
  bless: ui(() => notes([784, 988, 1175, 1568], { dur: 0.3, vol: 0.04, step: 0.06 }))
};

// ---------- 根据角色状态变化自动出声 ----------
// 竞技场每帧在 update 之后调：mode = "local"（本机的人 / 人机 / 木桩）| "net"（联机对手，位置来自网络）| "replay"（回放）
// 本机的人挥刀、挨打、六生相在 fighter.js 里当场出声；这里补的是闪避、跳、落地、大招、飞出去的东西、倒地等，
// 以及联机对手 / 回放里原来没有声音的动作。联机里挨打的声音由挨打的那一边放（打人的那边在 arena.js 里放），这里不重复。
const MEM = new WeakMap();
/* 联机对手 / 回放：一招里有好几刀（塞连斯按住重击三连砍），按快照里这招做了多久数到第几刀 */
function multiHits(f) {
  if (f.st !== "attack" || f.netT == null || typeof f.mv !== "function") return 0;
  try { const M = f.mv(f.move); return M && M.multi && !M.noLunge && M.hits ? M.hits.filter((h0) => f.netT >= h0).length : 0; } catch (_) { return 0; }
}
const shotKind = (w) => (w.blade ? "blade" : w.coin ? "coin" : w.orb ? (w.cane ? "orb2" : "orb") : w.arrow ? (w.big ? "big" : "arrow") : "wave");
export function watchFighter(f, mode = "local") {
  const R = mode !== "local", id = f.char && f.char.id;
  const now = {
    id, st: f.st, move: f.move, gd: !!f.ground, jumps: f.jumps | 0, vy: f.vy || 0, hp: f.hp, scd: f.spellCd || 0,
    ult: f.ultAt == null ? null : f.anim - f.ultAt,
    cv: f.copyVisual ? { k: f.copyVisual.kind, age: f.anim - f.copyVisual.at } : null,
    nt: f.netT, hk: R ? multiHits(f) : 0, wl: (f.waves || []).length, ts: (f.tideShots || []).length, emp: f.char.wrath ? f.cuts > 0 : R ? f.illustratedEmpower === 1 : f.empT > 0, perf: !!f.perfected
  };
  const p = MEM.get(f); MEM.set(f, now);
  if (!R) { /* 本机：新飞出去的东西各响一次（做个记号，不会重复） */
    for (const w of f.waves || []) if (!w._s) { w._s = 1; if (p && p.id === id) sfx.from(f).shoot(id, shotKind(w), w.kind); }
    for (const q of f.tideShots || []) if (!q._s) { q._s = 1; if (p && p.id === id) sfx.from(f).shoot(id, q.heavy ? "pool" : "water"); }
  }
  if (!p || p.id !== id || hushed()) return; /* 第一帧、换了角色（三人组）、刚拖过进度条：只记下来不出声 */
  const S = () => sfx.from(f), st = now.st, ps = p.st;
  if (st !== ps) {
    if (st === "dodge") S().dodge(id);
    else if (st === "ko") S().ko(id);
    else if (st === "burrow") S().burrow(f._ft ? "feitie" : f._hare);
    else if (st === "aim") S().aim();
    else if (st === "plunge") S().swing(true, id);
    else if (st === "land" && ps === "plunge") S().land(true);
    else if (R && st === "emerge") S().emerge(f._ft ? "feitie" : f._hare);
    else if (R && st === "chase") S().dash(id);
  }
  if (R && st === "attack" && (ps !== "attack" || now.move !== p.move || (now.nt != null && p.nt != null && now.nt < p.nt - 0.05)) && !(f.char.style === "ranged" || f.char.tide)) S().swing(now.move === "heavy", id); /* 联机对手 / 回放：出招那一下放挥刀声（射箭、水弹看飞出去的东西） */
  if (R && st === "attack" && ps === "attack" && now.move === p.move && now.hk > Math.max(1, p.hk)) { S().swing(now.move === "heavy", id); if (f.char.combo && now.move === "heavy" && now.hk === 3) S().land(true); } /* 连着的第二、第三刀；塞连斯第三下砸地 */
  if (!R) { if (now.jumps > p.jumps && !now.gd) S().jump(id, now.jumps > 1); }
  else if (p.gd && !now.gd && st === "jump") S().jump(id, false);
  if (!R && !p.gd && now.gd && st !== "land" && p.vy > 520) S().land(false);
  if (now.ult != null && now.ult < 0.45 && (p.ult == null || now.ult < p.ult - 0.05)) S().skill(id, f._hare ? "hare" : f._ft ? "feitie" : null);
  if (now.cv && now.cv.age < 0.45 && (!p.cv || now.cv.k !== p.cv.k || now.cv.age < p.cv.age - 0.05)) { if (now.cv.k === "read") S().read(); else S().copy(now.cv.k); }
  if (R && now.scd > p.scd + 0.5 && f.spell) S().spell(f.spell, f.shieldT > 0 ? "shield" : "");
  if (R) {
    if (now.wl > p.wl) { const w = f.waves[f.waves.length - 1]; if (w) S().shoot(id, shotKind(w)); }
    if (now.ts > p.ts) { const q = f.tideShots[f.tideShots.length - 1]; S().shoot(id, q && q.heavy ? "pool" : "water"); }
  }
  if (now.emp && !p.emp) S().empower();
  if (!R && now.perf && !p.perf) sfx.perfect();
  if (mode === "replay" && now.hp < p.hp - Math.max(1, (f.max || 100) * 0.02) && st !== "ko") sfx.hit(p.hp - now.hp > (f.max || 100) * 0.07, id); /* 回放：掉了一截血就当挨了一下 */
}

/* 给别的文件用：现在能出声的话，给出声音通道和总音量那个口子（长夜争锋自己合成好的声音从这里放，开关、音量、手机解锁都跟着这边走） */
/* 配乐用（night-music.js）：通道跟音效是同一个，但是开关、音量各管各的，也不经过音效的总音量。
   audioWanted(f)：f() 说要，通道就开着；audioCheck()：都不要了就停下来，手机省电 */
export const audioOpen = () => open(), audioWanted = (f) => wants.add(f), audioCheck = () => { if (ctx && !need()) ctx.suspend().catch(() => {}); };
export const audioOut = () => { const a = ac(); return a && master ? { ctx: a, out: master } : null; };

// ---------- 网站按钮 ----------
// 点按钮、换页面都有一声很轻的反馈。游戏里的触屏按键（摇杆、攻、闪……）不出这个声音。
// 想让某个按钮出别的声音：加 data-sfx="confirm" / "back" / "tap" / "none"（不出声）。
export function installUiSounds() {
  if (typeof document === "undefined") return;
  document.addEventListener("click", (e) => {
    const t = e.target && e.target.closest && e.target.closest("button, a[href], [role=button], input[type=checkbox], input[type=radio], summary");
    if (!t || t.disabled || t.closest(".ctrl-wrap, .pad4, .js-zone, .dp-zone, [data-sfx=none]")) return;
    const k = t.dataset && t.dataset.sfx;
    if (k && typeof sfx[k] === "function") return sfx[k]();
    if (t.tagName === "A" && (t.getAttribute("href") || "").startsWith("#")) return; /* 换页面的链接：hashchange 那边放翻页声 */
    const txt = (t.textContent || "").trim();
    if (/^←|返回|关闭|取消|^[×✕]$/.test(txt)) return sfx.back();
    if (t.closest(".seg") || t.type === "checkbox" || t.type === "radio") return sfx.tap();
    if (t.classList.contains("solid") || t.classList.contains("primary")) return sfx.confirm();
    sfx.click();
  }, true);
  addEventListener("hashchange", () => sfx.page());
}

// 暂停菜单里的开关
export function sfxToggle(h) {
  const b = h("button", { class: "btn small ghost", "data-sfx": "none" });
  const draw = () => (b.textContent = sfx.on ? "音效：开" : "音效：关");
  b.addEventListener("click", () => { sfx.set(!sfx.on); draw(); if (sfx.on) sfx.tap(); });
  draw();
  return b;
}
