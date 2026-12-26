/* 长夜乱斗（2026-12-26 重做）：从上往下看的大乱斗。4 / 6 / 8 个人在夜里的场地上互打，长夜之雾慢慢收进来，活到最后的赢。
   这个文件管：场上的一切怎么动、怎么算打中、怎么画、镜头、局内界面。
   每个角色的招式在 brawl-kits.js，三张场地在 brawl-map.js，人机在 brawl-bot.js。
   电脑：WASD 走，鼠标瞄准；左键 / J 攻击（按住连着打），右键 / U 大招（按住看范围，松手放），空格 / Shift 冲刺，K / E 跳
   手机：左摇杆走；「攻」「大招」点一下自动瞄，拖着自己瞄、松手出手；「冲」冲刺，「跳」跳
   跳起来：地上的招打不到，能翻过矮墙、水、箱子；空中再按攻击 = 往下砸（远程角色是在空中放，能打过矮墙） */
import { sfx } from "./sfx.js?v=1798306433";
import { Fighter } from "./fighter.js?v=1798306433";
import { CHARACTERS, canDodgeAtk } from "./characters.js?v=1798306433";
import { dashPose } from "./moves.js?v=1798306433";
import { drawMinions } from "./kairi.js?v=1798306433";
import { drawCane, drawBlink, drawWrap, drawBurst, WRAP_T } from "./xiling.js?v=1798306433";
import { TILE, SIZE, EDGE, MAPS, makeMap, paintMap, paste } from "./brawl-map.js?v=1798306433";
import { KITS, hoop } from "./brawl-kits.js?v=1798306433";
import { makeBot, think } from "./brawl-bot.js?v=1798306433";

export { MAPS as BRAWL_MAPS, KITS as BRAWL_KITS };
/* react 多久想一次，aim 瞄歪多少，dodge 躲开的机会，lead 会不会算提前量，pow 人机的伤害倍数（自己打人是 1：几下就能打倒一个，人机互相打得慢一点，一局才不会太快结束）；reward 第 1～4 名的源晶 */
export const BRAWL_LEVELS = {
  easy: { name: "简单", react: 0.5, aim: 0.3, dodge: 0.1, lead: 0.2, pow: 0.48, reward: [30, 15, 8, 3] },
  normal: { name: "普通", react: 0.3, aim: 0.16, dodge: 0.32, lead: 0.65, pow: 0.62, reward: [50, 25, 12, 5] },
  hard: { name: "困难", react: 0.16, aim: 0.07, dodge: 0.6, lead: 1, pow: 0.76, reward: [90, 45, 20, 8] }
};
export const shortName = (c) => c.name.replace("最初的", "").split("／").pop();

const TAU = Math.PI * 2, RAD = 20, FIG = 0.76, HAND = 27, AIR = 25;
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const JUMP = { v: 600, g: 1600, cd: 1.1 }, LIFE = 1.25; /* 血量一起乘多少：管一局打多久 */
const FOG = { wait: 22, close: 78, small: 270, hold: 10, last: 26, end: 70 }; /* 几秒后开始收、收多久、收到多小、停多久、再收多久、最后多小 */
const SNAP = { w: 170, h: 150, x: 85, y: 118 }; /* 残影那张小图多大、脚在哪 */
const SERIF = "'Songti SC','Noto Serif SC',serif", SANS = "system-ui,sans-serif";

/* 一圈光：晚上的灯照出来的亮处，先画好再贴 */
let glowPic = null;
const glow = () => { if (glowPic) return glowPic; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.35, "rgba(255,255,255,.72)"); q.addColorStop(0.7, "rgba(255,255,255,.24)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return (glowPic = c); };
/* 一团雾 */
let puffPic = null;
const puff = () => { if (puffPic) return puffPic; const c = document.createElement("canvas"); c.width = c.height = 160; const g = c.getContext("2d"); for (const [x, y, r] of [[80, 86, 62], [50, 74, 42], [108, 70, 46], [78, 56, 40]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(122,92,176,.5)"); q.addColorStop(0.6, "rgba(96,68,150,.26)"); q.addColorStop(1, "rgba(80,54,130,0)"); g.fillStyle = q; g.fillRect(0, 0, 160, 160); } return (puffPic = c); };

let kept = null; /* 上一局的场地：再来一局抽到同一张就不用重画 */
const paint = (M, fine) => { const key = M.id + M.flip + fine; if (!kept || kept.key !== key) kept = { key, A: paintMap(M, fine) }; for (const t of kept.A.tall) t.fade = 1; return kept.A; };

export function createBrawl(canvas, o) {
  /* o: { char 我用谁, myName, total 几个人, level, map 哪张场地（不写就随机）, touch, hooks: { onEnd(结果) }, auto 自己也交给人机（测试用） } */
  const ctx = canvas.getContext("2d"), dark = document.createElement("canvas"), D = dark.getContext("2d"), L = BRAWL_LEVELS[o.level] || BRAWL_LEVELS.normal;
  let W = 0, H = 0, raf = 0, last = 0, alive = true, paused = true, speed = 1, S = null, zoom = 1, quiet = false, overFn = null;
  const tone = (k = 1) => (quiet ? null : sfx.gain(k)); /* 出声音。quiet：结算页开着的时候后面的人接着打，但不出声 */
  const input = { mx: 0, my: 0, keys: {}, mouse: null, fire: false, sup: false };

  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(320, r.width); H = Math.max(240, r.height); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    zoom = clamp(Math.min(W, H) / 640, 0.68, 1.2); /* 小屏幕看得更远 */
    dark.width = Math.ceil(W / 7); dark.height = Math.ceil(H / 7);
  }

  /* ================= 开局 ================= */
  function figure(char, mine) {
    const f = new Fighter({ char: { ...char, noAutoHeavy: true, ...(mine ? {} : { _skin: "classic" }) }, name: " ", x: 0, face: 1, world: { ground: 0, width: 9e9, plats: [] }, fx: { parts: [], texts: [], stop: 0, shake: 0, burst() {}, text() {}, slash() {} } });
    f.name = ""; f.inv = 0; f.anim = rand(0, 6); return f;
  }
  const life = (K) => Math.round(K.hp * LIFE / 10) * 10;
  function unit(i, char, at, mine) {
    const K = KITS[char.id];
    return { id: i, me: mine, char, K, name0: shortName(char), name: mine ? o.myName || shortName(char) : shortName(char), fig: figure(char, mine), k: {},
      x: at.x, y: at.y, z: 0, vz: 0, vx: 0, vy: 0, kx: 0, ky: 0, mx: 0, my: 0, ang: ang(at, { x: SIZE / 2, y: SIZE / 2 }), face: at.x > SIZE / 2 ? -1 : 1,
      hp: life(K), max: life(K), lag: life(K), lights: 0, ammo: K.ammo, reloadT: 0, charge: 0, dashCd: 0, dashMax: K.dash, jumpCd: 0, lock: 0, n: -1, nAt: -9, act: null, run: null, ranAt: -9, dive: null, queue: null, slam: false,
      inv: 0, stunT: 0, stunOk: 0, laughT: 0, rootT: 0, slowT: 0, slowK: 0, burnT: 0, burnD: 0, burnN: 0, armorT: 0, lockT: 0, rockT: 0, guardT: 0, guardA: 0, rideT: 0, kingT: 0, quickT: 0, rageT: 0, rageK: 1, weakT: 0, stealT: 0, sealT: 0,
      marks: 0, markT: 0, shield: 0, shieldT: 0, shieldEnd: null, shieldKind: "", spare: 0, hurtAt: -9, hitAt: -9, hurtBy: null, flashT: 0, seenT: 0, hideT: 0, grass: false, cane: null, dead: false, deadT: 0, place: 0, kills: 0, dealt: 0, ai: makeBot(), show: 1 };
  }
  function reset() {
    const ids = Object.keys(MAPS), M = makeMap(MAPS[o.map] ? o.map : ids[Math.floor(Math.random() * ids.length)], Math.random() < 0.5), n = clamp(o.total || 6, 2, 8);
    const pairs = shuffle([[0, 7], [1, 6], [2, 5], [3, 4]]).slice(0, Math.ceil(n / 2)).flat(), at = shuffle(pairs.map((i) => M.spawns[i])); /* 出生点一对一对地用：总有人在对面 */
    const mine = KITS[(o.char || {}).id] ? o.char : CHARACTERS[0], foes = shuffle(CHARACTERS.filter((c) => KITS[c.id] && c.id !== mine.id));
    if (o.foes) foes.splice(0, foes.length, ...o.foes.map((id) => CHARACTERS.find((c) => c.id === id)));
    S = { M, A: paint(M, o.touch ? 1 : 1.25), units: [], minions: [], shots: [], zones: [], fx: [], parts: [], texts: [], jobs: [], items: [], props: [], feed: [], drops: [36, 72], time: 0, wait: 2.4, beat: 4, shake: 0, over: null, aim: null, banner: null, cam: null, mote: [],
      fog: { x: SIZE / 2, y: SIZE / 2, r: 1420, on: false, tx: SIZE / 2 + rand(-200, 200), ty: SIZE / 2 + rand(-200, 200) } };
    for (let i = 0; i < n; i++) S.units.push(unit(i, i ? foes[(i - 1) % foes.length] : mine, at[i], i === 0));
    for (const c of M.crates) { c.gone = false; S.props.push({ kind: "crate", x: c.x, y: c.y, r: 27, hp: 1250, max: 1250, crate: c, shakeT: 0 }); }
    const u = S.units[0]; S.cam = { x: u.x, y: u.y, z: 0.86 }; say(M.name, M.pal.say, 2.6);
  }
  const me = () => S.units[0];

  /* ================= 工具箱（给招式和人机用） ================= */
  const E = {
    get S() { return S; }, RAD, dist, ang, diff,
    wall: (x, y) => S.M.stop(x, y),
    /* 声音：自己的原音量，别人的越远越小，听不见就给 null */
    snd(u) { if (quiet) return null; if (!u || u.me || u === S.eye) return sfx.gain(1); const m = S.eye || me(), k = clamp(1 - dist(u, m) / 900, 0, 1) * 0.65; return k < 0.06 || (u.grass && E.hidden(m, u)) ? null : sfx.gain(k); },
    shake(u, n, R = 0) { const m = S.eye || me(); if (u === m) S.shake = Math.max(S.shake, n); else { const d = dist(u, m); if (d < (R || 260)) S.shake = Math.max(S.shake, n * (1 - d / (R || 260)) * 0.8); } },
    text(x, y, t, c = "#fff", big = false) { const q = { x, y, t, c, big, life: big ? 1.1 : 0.8, T: big ? 1.1 : 0.8 }; S.texts.push(q); return q; },
    fx(q) { q.age = 0; S.fx.push(q); return q; },
    burst(x, y, c, n = 8, v = 180, z = 24) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), p = rand(v * 0.3, v); S.parts.push({ x, y, z: z + rand(-6, 8), vx: Math.cos(a) * p, vy: Math.sin(a) * p * 0.8, vz: rand(20, 150), life: rand(0.25, 0.55), c, r: rand(1.6, 3.6) }); } },
    dust(x, y, n = 3, c = "#8d86a0") { for (let i = 0; i < n; i++) S.parts.push({ x: x + rand(-8, 8), y: y + rand(-4, 4), z: 2, vx: rand(-40, 40), vy: rand(-20, 20), vz: rand(20, 70), life: rand(0.25, 0.5), c, r: rand(2.5, 5), puff: true }); },
    later(u, t, fn, keep) { S.jobs.push({ u, t, fn, keep }); }, /* 过 t 秒做一件事；人倒了就不做，被晕住也不做（keep 的照做） */
    /* 草里的人：离得远、又没出手，就看不见 */
    hidden: (w, u) => u !== w && u.grass && u.seenT <= 0 && dist(w, u) > 125,
    near(from, R, see, ok) { let b = null, bd = R; for (const v of S.units) { if (v === from || v.dead || v.dive || (ok && !ok(v))) continue; const d = dist(from, v); if (d < bd && !(see && (E.hidden(from, v) || S.M.blocked(from, v)))) { bd = d; b = v; } } return b; },
    /* 挥一片：半径 r、张开 w。tip：离得够远（鞭梢）更痛 */
    arc(u, a, r, w, h) { const G = []; for (const v of foes(u)) { const d = dist(u, v), s = d > RAD ? Math.asin(Math.min(1, RAD / d)) : 3; if (d > r + RAD * 0.8 || (Math.abs(diff(ang(u, v), a)) > w / 2 + s && d > RAD * 1.6) || S.M.blocked(u, v)) continue; const tip = h.tip && d > h.tip; if (hit(v, h.dmg * (tip ? 1.35 : 1), u, { ...h, ang: ang(u, v), tipped: tip })) G.push(v); } props(u, h.dmg, (p) => { const d = dist(u, p); return d < r + p.r && (Math.abs(diff(ang(u, p), a)) < w / 2 + Math.asin(Math.min(1, p.r / Math.max(d, 1)))); }); return G; },
    /* 刺一条：长 l、半宽 w */
    line(u, a, l, w, h) { const G = [], c = Math.cos(a), s = Math.sin(a), in_ = (v, r) => { const x = v.x - u.x, y = v.y - u.y, p = x * c + y * s; return p > -8 && p < l + r * 0.7 && Math.abs(-x * s + y * c) < w + r * 0.8; }; for (const v of foes(u)) if (in_(v, RAD) && !S.M.blocked(u, v) && hit(v, h.dmg, u, { ...h, ang: a })) G.push(v); props(u, h.dmg, (p) => in_(p, p.r)); return G; },
    /* 一圈。once：同一招里打过的人不再打；ang 写了就统一往那边推，不写就往外推 */
    ring(x, y, r, { u, once, ...h }) { const G = [], c = { x, y }; for (const v of foes(u)) { if (dist(c, v) > r + RAD * 0.8 || (once && once.has(v))) continue; if (hit(v, h.dmg, u, { ...h, ang: h.ang ?? ang(c, v) })) G.push(v); if (once) once.add(v); } props(u, h.dmg, (p) => dist(c, p) < r + p.r && !(once && once.has(p)) && (once && once.add(p), true)); return G; },
    shot(s) { S.shots.push({ z: HAND + (s.u ? s.u.z : 0), d: 0, r: 8, kb: 60, over: !!(s.u && s.u.z > AIR), hits: new Set(), ...s }); },
    zone(z) { z.T = z.t; z.age = 0; z.gap = 0; S.zones.push(z); },
    heal(u, n) { if (u.dead || !(n > 0)) return; const q = Math.min(n, u.max - u.hp); if (q < 1) return; u.hp += q; if (q > 40 && (u.me || shown(u))) E.text(u.x + rand(-8, 8), u.y - 74, "+" + Math.round(q), "#8ff0a4"); E.snd(u)?.heal(); },
    shield(u, n, t, end = null, kind = "") { u.shield = Math.min(u.max * 0.6, u.shield + n); u.shieldT = t; u.shieldEnd = end; u.shieldKind = kind; },
    push(u, a, v, own) { u.kx += Math.cos(a) * v; u.ky += Math.sin(a) * v; if (!own && v >= 480) u.flyT = 0.5; },
    act(u, st, mv, M, a) { u.act = { st, mv, M, t: 0, ang: a, done: true }; u.ang = a; if (Math.abs(Math.cos(a)) > 0.05) u.face = Math.cos(a) < 0 ? -1 : 1; },
    /* 冲一段 */
    run(u, a, d, T, q = {}) {
      u.act = null; u.run = { a, v: d / T, t: 0, T, o: q, hits: new Set(), carry: [], gap: 0 }; u.vx = u.vy = 0; if (q.inv !== false) u.inv = Math.max(u.inv, T + 0.03); if (q.armor) u.armorT = Math.max(u.armorT, T + 0.05);
      if (q.move) { E.act(u, "attack", q.move, { t: T + 0.14, a0: Math.min(0.06, T * 0.3), a1: T, ...(q.flags || {}) }, a); } u.face = Math.abs(Math.cos(a)) > 0.05 ? (Math.cos(a) < 0 ? -1 : 1) : u.face; u.fig.dashPose = dashPose(Math.cos(a), Math.sin(a), u.face); E.dust(u.x, u.y, 5);
    },
    dive(u, a, T, end) { u.act = null; u.run = null; u.dive = { t: 0, T, end, a }; u.inv = Math.max(u.inv, T); E.dust(u.x, u.y, 8, "#7a5c40"); E.snd(u)?.burrow(); },
    /* 闪到一个地方。落点站不了人就往回收一点 */
    blink(u, x, y, kind) {
      const x0 = u.x, y0 = u.y, p = { x, y }; for (let i = 0; i <= 10; i++) { p.x = clamp(lerp(x, x0, i / 10), RAD, SIZE - RAD); p.y = clamp(lerp(y, y0, i / 10), RAD, SIZE - RAD); if (S.M.open(Math.floor(p.x / TILE), Math.floor(p.y / TILE))) break; } S.M.push(p, RAD, 0);
      u.x = p.x; u.y = p.y; u.kx = u.ky = u.vx = u.vy = 0; u.z = u.vz = 0; u.act = u.run = null; if (Math.abs(p.x - x0) > 6) u.face = p.x < x0 ? -1 : 1; const scaled = (f) => (g) => { g.save(); g.scale(FIG, FIG); f(g); g.restore(); }, q = { x0: x0 / FIG, y0: y0 / FIG, x1: p.x / FIG, y1: p.y / FIG };
      if (kind === "robe") { u.hideT = 0.2; const F = E.fx({ t: WRAP_T, draw: scaled((g) => drawWrap(g, { ...q, t: F.age })) }); E.snd(u)?.joy("robe"); E.text(x0, y0 - 84, "百衲衣", "#e8c37a"); }
      else if (kind === "water") { u.hideT = 0.08; for (const [X, Y] of [[x0, y0], [p.x, p.y]]) { E.fx({ t: 0.45, under: true, draw: (g, k) => hoop(g, X, Y, 60, k, "#8ee6ee", 7) }); E.burst(X, Y, "#a8f0f4", 12, 190, 16); } E.fx({ t: 0.3, draw: (g, k) => { g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = "rgba(127,229,207,.8)"; g.lineWidth = 16 * (1 - k); g.lineCap = "round"; g.beginPath(); g.moveTo(x0, y0 - 14); g.lineTo(p.x, p.y - 14); g.stroke(); g.restore(); } }); E.snd(u)?.shoot(null, "pool"); }
      else { const F = E.fx({ t: 0.32, draw: scaled((g) => drawBlink(g, { ...q, t: F.age, T: 0.32 })) }); E.snd(u)?.joy(kind === "swap" ? "swap" : "blink"); }
    },
    /* 凯里叫来一个分灵手下 */
    summon(u) {
      const mine = S.minions.filter((m) => m.owner === u && !m.ko && !m.traitor); if (mine.length >= 3 || u.dead) return; const a = rand(0, TAU), m = { minion: true, owner: u, x: u.x + Math.cos(a) * 42, y: u.y + Math.sin(a) * 42, z: 0, vx: 0, vy: 0, face: u.face, bob: rand(0, 6), spawn: 0.35, hits: 0, inv: 0, ko: false, dieT: 0, swing: -1, swung: false, cd: 0.3, flashT: 0, traitor: false, turnT: 0, life: 18, rush: 0, safe() { return !this.traitor && this.owner.kingT > 0; }, world: { ground: 0 } };
      S.M.push(m, 12, 0); S.minions.push(m); E.burst(m.x, m.y, "#bfe8c8", 9, 140, 20); E.snd(u)?.summon();
    },
    hit: (v, d, u, h) => hit(v, d, u, h), attack: (u, a) => attack(u, a), dash: (u, a) => dash(u, a), jump: (u) => jump(u), cast: (u, a, off) => cast(u, a, off)
  };
  /* 这个人能打到的：别人、别人的手下（倒戈的那个，主人也能打） */
  const foes = (u) => { const G = []; for (const v of S.units) if (v !== u && !v.dead && !v.dive) G.push(v); for (const m of S.minions) if (!m.ko && m.spawn < 0.2 && (m.owner !== u || m.traitor)) G.push(m); return G; };
  const shown = (u) => !u.dead && !E.hidden(S.eye || me(), u);
  function say(t, sub = "", T = 2.4) { S.banner = { t, sub, life: T, T }; }

  /* 箱子和落下来的长明灯 */
  function props(u, dmg, inside) { for (const p of S.props) if (p.hp > 0 && !(p.fall > 0) && inside(p)) breakProp(p, dmg, u); }
  function breakProp(p, dmg, u) {
    p.hp -= dmg * (u ? 1 + 0.07 * u.lights : 1); p.shakeT = 0.14; E.burst(p.x, p.y, p.kind === "crate" ? "#a87449" : "#ffd98a", 5, 150, 22); E.snd(u)?.hit(false, "yanxin"); if (p.hp > 0) return;
    S.props.splice(S.props.indexOf(p), 1); if (p.crate) p.crate.gone = true; E.burst(p.x, p.y, "#7a4e34", 14, 240, 24); E.burst(p.x, p.y, "#ffcf7a", 8, 170, 30);
    if (p.kind === "crate") { drop(p.x, p.y, "lamp"); const r = Math.random(); if (r < 0.24) drop(p.x, p.y, "med"); else if (r < 0.42) drop(p.x, p.y, "star"); }
    else { for (let i = 0; i < 3; i++) drop(p.x, p.y, "lamp"); drop(p.x, p.y, "med"); drop(p.x, p.y, "star"); }
  }
  function drop(x, y, kind) { const a = rand(0, TAU), v = rand(60, 130); S.items.push({ kind, x, y, z: 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(120, 200), age: 0, ph: rand(0, 6) }); }
  function pick(u, i) {
    if (i.kind === "lamp") { u.lights++; const m = Math.round(life(u.K) * 0.07); u.max += m; u.hp = Math.min(u.max, u.hp + m); if (shown(u)) E.text(u.x, u.y - 84, "灯火 +1", "#ffd98a"); }
    else if (i.kind === "med") E.heal(u, u.max * 0.35);
    else { u.charge = Math.min(u.K.need, u.charge + u.K.need * 0.45); if (shown(u)) E.text(u.x, u.y - 84, "大招 +", "#9fd1ff"); }
    E.snd(u)?.coin(); E.burst(u.x, u.y, i.kind === "med" ? "#8ff0a4" : i.kind === "star" ? "#9fd1ff" : "#ffd98a", 8, 130, 30);
  }

  /* ================= 打中 ================= */
  function stun(v, t, laugh) { if (S.time < v.stunOk) t *= 0.35; if (t < 0.12) return; v.stunT = Math.max(v.stunT, t); v.stunOk = S.time + t + 1.3; v.laughT = laugh ? t : 0; v.act = null; v.queue = null; if (v.run) v.run = null; }
  const slow = (v, k, t) => { if (k >= v.slowK || v.slowT <= 0) v.slowK = k; v.slowT = Math.max(v.slowT, t); };
  /* h：ang 从哪个方向打来、kb 推多远、stun 晕多久、slow [慢多少, 几秒]、burn [每秒, 几秒]、mark 点几根蜡烛、charge 给出手的人攒几下大招、heavy 重、dot 持续伤害。返回有没有打中 */
  function hit(v, dmg, u, h = {}) {
    if (v.minion) return hitMinion(v, u, h);
    if (v.dead || S.wait > 0) return false;
    if (v.z > AIR && !h.dot) { if (!(v.tipT > S.time)) { v.tipT = S.time + 0.5; E.text(v.x, v.y - v.z - 60, "跳开了", "#9fe7ff"); } return false; }
    if (v.inv > 0 || v.dive || v.rockT > 0) { if (!h.dot && v.rockT > 0 && !(v.tipT > S.time)) { v.tipT = S.time + 0.3; E.text(v.x, v.y - 70, "碰不到", "#e8d8a8"); E.burst(v.x, v.y, "#e8d8a8", 4, 120, 30); } return false; }
    const a = h.ang ?? (u ? ang(u, v) : 0), wall = v.guardT > 0 ? v.guardA : v.run && v.run.o.guard ? v.run.a : null;
    if (wall != null && !h.dot && Math.abs(diff(a + Math.PI, wall)) < 1.25) { if (!(v.tipT > S.time)) { v.tipT = S.time + 0.25; E.text(v.x, v.y - 74, "挡住", "#ffe3a0"); } E.burst(v.x + Math.cos(wall) * 34, v.y + Math.sin(wall) * 34, "#ffe9b8", 6, 160, 26); E.snd(v)?.block(); return false; }
    if (u && !h.raw) dmg *= (1 + 0.07 * u.lights) * (u.K.mul ? u.K.mul(E, u) : 1) * (u.rageT > 0 ? u.rageK : 1) * (u.weakT > 0 ? 0.7 : 1) * (u.me && !o.auto ? 1 : L.pow) * rand(0.96, 1.04);
    h.dmg = dmg * (v.run && v.run.o.soft ? v.run.o.soft : 1); h.ang = a; if (v.K.hurt && v.K.hurt(E, v, h) === false) return false;
    let n = Math.max(1, Math.round(h.dmg)); const all = n;
    if (v.shield > 0) { const q = Math.min(v.shield, n); v.shield -= q; n -= q; if (v.shield <= 0) { v.shield = 0; v.shieldEnd = null; E.snd(v)?.shieldBreak(); E.burst(v.x, v.y, "#f2f6ff", 10, 200, 30); } }
    v.hp -= n; if (v.lockT > 0 && v.hp < 1) v.hp = 1; v.hurtAt = S.time; const solid = v.armorT > 0 || v.lockT > 0;
    if (!h.dot) {
      v.hurtBy = u; v.hitAt = S.time; v.flashT = 0.08; v.seenT = Math.max(v.seenT, 1); v.jolt = 0.1; v.joltA = a;
      if (h.kb && !solid) E.push(v, a, h.kb); if (h.stun && !solid) stun(v, h.stun, h.laugh); if (h.slow) slow(v, h.slow[0], h.slow[1]);
      if (h.burn) { v.burnD = h.burn[0]; v.burnT = Math.max(v.burnT, h.burn[1]); v.burnBy = u; } if (h.mark) { v.marks = Math.min(5, v.marks + h.mark); v.markT = 9; }
      E.burst(v.x, v.y, h.clang ? "#ffe9b8" : "#ff9aa8", h.heavy ? 9 : 5, h.heavy ? 230 : 160, 30); E.snd(v)?.hit(!!h.heavy, v.char.id); if (v.me) { S.shake = Math.max(S.shake, h.heavy ? 7 : 4); S.red = Math.min(1, (S.red || 0) + 0.35); tone()?.hurt(); }
    }
    if (u) { u.dealt += all; if (!h.dot) { if (u.charge < u.K.need) { u.charge = Math.min(u.K.need, u.charge + (h.charge ?? 1)); if (u.me && u.charge >= u.K.need) { E.text(u.x, u.y - 126, "大招好了", "#ffe08a"); tone()?.empower(); } } if (u.K.deal) u.K.deal(E, u, v, h); } }
    if ((u && u.me) || v.me) number(v, u, all, v.me); if (v.hp <= 0) die(v, u, h.by || u); return true;
  }
  /* 伤害数字：同一个人很快又挨一下，就加在一起跳 */
  function number(v, u, n, mine) { const q = v.num; if (q && q.by === u && S.time - q.at < 0.24 && q.txt.life > 0) { q.n += n; q.at = S.time; q.txt.t = String(q.n); q.txt.life = q.txt.T; q.txt.pop = 0.12; q.txt.y = v.y - v.z - 66; return; } const txt = E.text(v.x + rand(-10, 10), v.y - v.z - 66, String(n), mine ? "#ff8a9a" : "#ffffff"); txt.num = true; txt.pop = 0.12; v.num = { by: u, at: S.time, n, txt }; }
  function hitMinion(m, u, h) {
    if (m.ko || m.inv > 0 || m.spawn > 0.2) return false; m.flashT = 0.12; m.inv = 0.4; m.x += Math.cos(h.ang || 0) * 12; m.y += Math.sin(h.ang || 0) * 12; E.burst(m.x, m.y, m.traitor ? "#ff7a7a" : "#cfe9ff", 6, 150, 24); E.snd(u)?.hit(false, "kairi");
    if (m.safe()) { E.text(m.x, m.y - 60, "不倒", "#ffe08a"); return true; } m.hits += h.heavy ? 2 : 1; if (u && u !== m.owner && u.charge < u.K.need) u.charge = Math.min(u.K.need, u.charge + 0.4 * (h.charge ?? 1)); if (m.hits >= 2) { m.ko = true; m.dieT = 0; } return true;
  }
  function die(v, u, by = u) { /* by：写在击倒记录里的名字（倒戈的手下不算谁打的） */
    if (v.dead) return; if (v.K.down && v.K.down(E, v)) return;
    if (v.spare) { v.hp = Math.round(v.max * v.spare); v.spare = 0; v.inv = 1.2; v.stunT = 0; v.burnT = 0; E.text(v.x, v.y - 126, "站起来了", "#9fd1ff", true); E.fx({ t: 0.7, draw: (g, k) => { hoop(g, v.x, v.y, 120, k, "#9fd1ff", 9); hoop(g, v.x, v.y, 70, k, "#ffffff", 5); } }); E.snd(v)?.revive(); return; }
    v.dead = true; v.hp = 0; v.deadT = 0; v.act = v.run = v.dive = null; v.cane = null; v.place = S.units.filter((q) => !q.dead).length + 1; for (const m of S.minions) if (m.owner === v) { m.ko = true; m.dieT = 0; }
    if (u && u !== v) { u.kills++; if (u.me) { say(`击倒 ${v.name}`, `第 ${u.kills} 个`, 1.5); } } S.feed.push({ a: by && by !== v ? by : null, b: v, t: 6 });
    for (let i = 0; i < 1 + Math.ceil(v.lights / 2); i++) drop(v.x, v.y, "lamp"); if (Math.random() < 0.4) drop(v.x, v.y, "med");
    E.burst(v.x, v.y, v.char.colors.glow, 26, 260, 30); E.fx({ t: 0.6, under: true, draw: (g, k) => hoop(g, v.x, v.y, 90, k, v.char.colors.glow, 8) }); E.snd(v)?.ko(v.char.id);
    const left = S.units.filter((q) => !q.dead); if (v.me) { S.eye = u && !u.dead ? u : left[0] || v; finish(v.place, by); } else { if (left.length === 1) finish(left[0].me ? 1 : 0); if (S.eye === v) S.eye = u && !u.dead ? u : left[0]; }
  }
  function finish(place, by) {
    if (S.over || !place) return; const u = me(), n = S.units.length, left = S.units.filter((q) => !q.dead); S.over = { place, t: 0, sent: false, data: { winner: place > 1 && left.length === 1 ? left[0].name : "", rank: place, total: n, kills: u.kills, dealt: Math.round(u.dealt), lights: u.lights, time: Math.round(S.time), by: by ? by.name : "", fog: place > 1 && !by, reward: place <= 4 && place < n ? L.reward[place - 1] || 0 : place === 1 ? L.reward[0] : 0 } };
    if (place === 1) { say("活到最后", "这一夜是你的", 3); u.inv = 9; tone()?.win(); } else { say(`第 ${place} 名`, by ? `被 ${by.name} 击倒` : "被长夜之雾吞没", 2.4); tone()?.lose(); }
  }

  /* ================= 出手 ================= */
  const helpless = (u) => u.dead || S.wait > 0 || u.stunT > 0 || !!u.dive || u.rockT > 0;
  const SHOTS = { arrow: "arrow", water: "water", orb: "orb" };
  /* 普攻。返回 true 打出去了，"wait" 等一下就能打 */
  function attack(u, a) {
    if (helpless(u)) return u.dive || u.stunT > 0 ? false : "wait"; const K = u.K, flash = canDodgeAtk(u.char) && ((u.run && !u.run.cut) || S.time - u.ranAt < 0.14); if ((u.run && !flash) || (u.lock > 0 && !flash)) return "wait"; if (u.ammo < 1) return false;
    if (u.z > AIR && !K.kite) { if (u.slam) return false; u.ammo--; u.slam = true; u.vz = Math.min(u.vz, -420); u.seenT = 1; E.snd(u)?.swing(true, u.char.id); return true; } /* 空中：往下砸 */
    u.ammo--; u.n = S.time - u.nAt < 1.5 ? (u.n + 1) % 3 : 0; let M = K.time(u, u.n); if (flash) { M = { ...M, a0: Math.min(M.a0, 0.03) }; if (u.run) u.run.cut = true; u.ranAt = -9; E.text(u.x, u.y - 84, "闪攻", u.char.colors.glow); }
    u.nAt = S.time + M.t; u.act = { st: "attack", mv: flash ? "dash" : K.moves[u.n], M, t: 0, ang: a, n: u.n, flash, done: false }; u.lock = M.lock; u.ang = a; if (Math.abs(Math.cos(a)) > 0.05) u.face = Math.cos(a) < 0 ? -1 : 1; u.seenT = 1.2; u.queue = null; if (K.begin) K.begin(E, u); return true;
  }
  function release(u) { const A = u.act, K = u.K; A.done = true; const q = E.snd(u); if (q) { if (SHOTS[K.sound]) q.shoot(u.char.id, SHOTS[K.sound]); else if (K.sound !== "dust") q.swing(!!K.heavy || A.n === 2, u.char.id); } K.fire(E, u, A.ang, A.n, A.flash); }
  function dash(u, a) {
    if (helpless(u) || u.run) return false; const K = u.K; if (K.again && u.cane) { if (K.again(E, u, a)) return true; } if (u.dashCd > 0) return false;
    u.dashCd = u.dashMax = K.dash * (u.rideT > 0 ? 0.2 : 1); u.act = null; u.queue = null; u.lock = 0; E.snd(u)?.dash(u.char.id); if (K.go) K.go(E, u, a); else E.run(u, a, 172, 0.19); u.ang = a; return true;
  }
  function jump(u) { if (helpless(u) || u.z > 0 || u.jumpCd > 0 || u.run || u.rootT > 0) return false; u.vz = JUMP.v; u.z = 0.1; u.jumpCd = JUMP.cd; E.snd(u)?.jump(u.char.id, false); E.dust(u.x, u.y, 6); return true; }
  /* 大招。off：想放到离自己多远的地方（选落点的大招才用） */
  function cast(u, a, off) {
    if (helpless(u) || u.charge < u.K.need || u.sealT > 0 || u.run) return false; const K = u.K; u.charge = 0; u.act = null; u.queue = null; u.lock = 0.3; u.seenT = 1.6; u.ang = a; if (Math.abs(Math.cos(a)) > 0.05) u.face = Math.cos(a) < 0 ? -1 : 1;
    E.snd(u)?.skill(u.char.id); if (shown(u)) E.text(u.x, u.y - (u.me ? 134 : 118), K.cry ? K.cry(E, u) : K.say.sup[0], u.char.colors.glow, true); u.fig.ultAt = u.fig.anim; const c = u.char.colors.glow; E.fx({ t: 0.4, under: true, draw: (g, k) => hoop(g, u.x, u.y, 74, k, c, 6) });
    if (!["ximeng", "xiling", "gaoerde", "lenie", "weijie", "selians", "yanxin", "chaolin", "xiancai"].includes(u.char.id)) E.act(u, "attack", "heavy", { t: 0.46, a0: 0.12, a1: 0.26, cmd: u.char.id === "kairi" }, a); /* 没有专门大招姿势的：用重击那一下的样子 */
    K.sup(E, u, a, off || [Math.cos(a) * 240, Math.sin(a) * 240], 1); return true;
  }
  function land(u) {
    u.z = 0; u.vz = 0; S.M.push(u, RAD, 0); if (!u.slam) { E.dust(u.x, u.y, 4); E.snd(u)?.land(false); return; }
    u.slam = false; u.lock = 0.22; const big = !!u.K.heavy, r = big ? 142 : 118, c = u.char.colors.glow; E.act(u, "land", null, { t: 0.2, a0: 0, a1: 0.1 }, u.ang); E.shake(u, 8, 340); E.snd(u)?.land(true); E.dust(u.x, u.y, 10); E.fx({ t: 0.38, under: true, draw: (g, k) => { hoop(g, u.x, u.y, r, k, c, 10); hoop(g, u.x, u.y, r * 0.6, k, "#ffffff", 5); } });
    E.ring(u.x, u.y, r, { u, dmg: big ? 900 : 700, kb: 330, heavy: true, stun: 0.25 });
  }

  /* ================= 每一帧 ================= */
  function control(u, dt) { /* 我自己：摇杆或键盘 */
    let x = input.mx, y = input.my; const K = input.keys; if (!x && !y) { x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); y = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } u.mx = x; u.my = y;
    if (input.fire && !u.queue && u.lock < 0.12 && !u.act) u.queue = { a: aimFrom(input.fire === "key" ? null : mouseVec(), "atk").a, t: 0.12 }; /* 按着不放：一直打 */
    if (u.queue) { u.queue.t -= dt; const r = attack(u, u.queue.a); if (r !== "wait" || u.queue.t <= 0) u.queue = null; }
  }
  const DOWN = ["inv", "stunT", "laughT", "rootT", "slowT", "armorT", "lockT", "rockT", "guardT", "rideT", "kingT", "quickT", "rageT", "weakT", "sealT", "flashT", "seenT", "hideT", "lock", "jumpCd", "dashCd", "jolt", "flyT"];
  function tickUnit(u, dt) {
    for (const k of DOWN) if (u[k] > 0) u[k] = Math.max(0, u[k] - dt); const K = u.K, wait = S.wait > 0;
    u.lag += (u.hp - u.lag) * Math.min(1, dt * 5); if (u.dead) { u.deadT += dt; return; }
    if (u.markT > 0 && (u.markT -= dt) <= 0) u.marks = 0; if (u.slowT <= 0) u.slowK = 0;
    if (u.shieldT > 0 && (u.shieldT -= dt) <= 0) { const n = u.shield, f = u.shieldEnd; u.shield = 0; u.shieldEnd = null; u.shieldKind = ""; if (f && n > 0) f(n); }
    if (u.burnT > 0) { u.burnT -= dt; if ((u.burnN += dt) >= 0.5) { u.burnN = 0; hit(u, u.burnD * 0.5, u.burnBy, { dot: true }); if (u.dead) return; } if (Math.random() < dt * 14) S.parts.push({ x: u.x + rand(-9, 9), y: u.y, z: rand(8, 50), vx: 0, vy: 0, vz: 50, life: 0.35, c: "#ff9a5c", r: 2.6 }); }
    if (u.ammo < K.ammo) { u.reloadT += dt * (u.act && !u.act.done ? 0.4 : 1); if (u.reloadT >= K.reload) { u.reloadT = 0; u.ammo++; } } else u.reloadT = 0;
    if (K.tick) K.tick(E, u, dt); if (u.dead) return;
    if (u.me && !o.auto) control(u, dt); else if (!wait) { think(E, u, dt, L); if (u.queue) { u.queue.t -= dt; const r = attack(u, u.queue.a); if (r !== "wait" || u.queue.t <= 0) u.queue = null; } }
    if (wait) { u.mx = u.my = 0; } if (u.dead) return;
    /* 出招 */
    if (u.act) { const A = u.act; A.t += dt; if (!A.done && A.t >= A.M.a0) release(u); if (u.act === A && A.t >= A.M.t) u.act = null; }
    /* 走 */
    const x0 = u.x, y0 = u.y; let still = u.stunT > 0 || u.rootT > 0 || u.rockT > 0;
    if (u.run) {
      const R = u.run, q = R.o, k0 = R.t / R.T; R.t += dt; const step = R.v * dt * (1.25 - 0.5 * k0), dx = Math.cos(R.a) * step, dy = Math.sin(R.a) * step; u.x += dx; u.y += dy; if (q.hop) u.z = Math.max(0, 4 * q.hop * k0 * (1 - k0)); const wall = S.M.push(u, RAD, u.z);
      if (R.t > 0.03 && (R.gap -= dt) <= 0) { R.gap = 0.036; if (!R.pic) R.pic = shape(u, q.trail || u.char.colors.glow); const pic = R.pic, gx = u.x, gy = u.y - u.z; E.fx({ t: 0.22, y: u.y - 2, draw: (g, k) => { g.globalAlpha *= 0.42 * (1 - k); g.drawImage(pic, gx - SNAP.x, gy - SNAP.y, SNAP.w, SNAP.h); } }); }
      if (q.dmg || q.pass) for (const v of foes(u)) { if (R.hits.has(v) || dist(u, v) > 46 || v.z > AIR) continue; R.hits.add(v); if (q.dmg && hit(v, q.dmg, u, { ang: R.a, kb: q.carry ? 0 : q.kb || 200, stun: q.stun, heavy: q.heavy, charge: q.heavy ? 0 : 0.6 })) { if (q.carry && !v.minion && !(v.armorT > 0)) R.carry.push(v); E.shake(u, 4); } if (q.pass && !v.minion) q.pass(v); }
      if (q.dmg) props(u, q.dmg * dt * 7, (p) => dist(u, p) < 50);
      for (const v of R.carry) { if (v.dead || v.inv > 0) continue; const tx = u.x + Math.cos(R.a) * 38, ty = u.y + Math.sin(R.a) * 38; v.x = lerp(v.x, tx, 0.5); v.y = lerp(v.y, ty, 0.5); v.vx = v.vy = 0; if (S.M.push(v, RAD, 0) && q.wall && dist(v, { x: tx, y: ty }) > 9 && !R.wall) { R.wall = true; for (const w of R.carry) { stun(w, q.wall); E.text(w.x, w.y - 80, "撞墙", "#ffd9a0"); } E.shake(u, 9, 420); E.snd(u)?.crack(); E.dust(v.x, v.y, 10); R.t = R.T; } }
      if (wall && q.dmg && Math.abs(diff(Math.atan2(u.y - y0, u.x - x0), R.a)) > 1.2) R.t = R.T;
      if (R.t >= R.T) { u.run = null; u.ranAt = S.time; if (q.hop) { u.z = 0; } for (const v of R.carry) E.push(v, R.a, 260); u.vx = Math.cos(R.a) * K.spd * 0.6; u.vy = Math.sin(R.a) * K.spd * 0.6; if (q.end) q.end(); }
    } else {
      let sp = K.spd * (K.fast ? K.fast(u) : 1) * (1 - u.slowK) * (u.rageT > 0 ? 1.25 : 1) * (u.guardT > 0 ? 0.6 : 1) * (u.quickT > 0 ? 1.15 : 1) * (u.rideT > 0 && !u.char.wind ? 1.32 : 1); if (u.act && u.act.st === "attack") sp *= K.slow; if (u.dive) sp *= 1.45; if (u.z > 0) sp *= 1.12; if (u.slam) sp *= 0.3; const f = Math.min(1, dt * (u.z > 0 ? 6 : 14));
      u.vx += ((still ? 0 : u.mx * sp) - u.vx) * f; u.vy += ((still ? 0 : u.my * sp) - u.vy) * f; u.x += (u.vx + u.kx) * dt; u.y += (u.vy + u.ky) * dt; const e = Math.exp(-6 * dt), kv = Math.hypot(u.kx, u.ky); u.kx *= e; u.ky *= e;
      if (S.M.push(u, RAD, u.z) && u.flyT > 0 && kv > 330 && Math.hypot(u.x - x0, u.y - y0) < kv * dt * 0.6) { u.flyT = 0; u.kx = u.ky = 0; stun(u, 0.4); E.text(u.x, u.y - 80, "撞墙", "#ffd9a0"); E.dust(u.x, u.y, 8); E.shake(u, 6, 300); E.snd(u)?.crack(); }
      if (u.dive) { const V = u.dive; V.t += dt; if (Math.random() < dt * 30) E.dust(u.x, u.y, 1, "#7a5c40"); if (V.t >= V.T) { u.dive = null; u.emergeT = 0.2; u.inv = 0.15; E.snd(u)?.emerge(); if (V.end) V.end(); } }
      if (!u.act && !u.dive && Math.hypot(u.mx, u.my) > 0.2 && !still) { u.ang = Math.atan2(u.my, u.mx); if (Math.abs(u.mx) > 0.2) u.face = u.mx < 0 ? -1 : 1; }
      if (u.z > 0 || u.vz > 0) { u.vz -= (u.slam ? 3400 : JUMP.g) * dt; u.z += u.vz * dt; if (u.z <= 0) land(u); }
    }
    if (u.emergeT > 0) u.emergeT -= dt; u.moved = Math.hypot(u.x - x0, u.y - y0); u.grass = u.z < AIR && S.M.inGrass(u.x, u.y);
    if (S.time - u.hurtAt > 3.5 && S.time - u.nAt > 2 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.11 * (K.regen || 1) * dt); /* 躲一会儿就回血 */
    /* 长夜之雾 */
    const F = S.fog, far = Math.hypot(u.x - F.x, u.y - F.y) - F.r; u.inFog = far > 0;
    if (far > 0 && !(S.over && u.me)) { const n = (90 + u.max * lerp(0.05, 0.2, clamp((S.time - 60) / 60, 0, 1))) * dt; u.hurtAt = S.time; if (u.rockT <= 0) { if (u.shield > 0) u.shield = Math.max(0, u.shield - n); else u.hp -= n; } if ((u.fogT = (u.fogT || 0) - dt) <= 0) { u.fogT = 0.5; if (u.me || shown(u)) E.text(u.x, u.y - 74, "雾", "#c8b4ff"); if (u.me) { S.red = Math.max(S.red || 0, 0.5); tone(0.6)?.hurt(); } } if (u.hp <= 0) { if (u.lockT > 0) u.hp = 1; else die(u, S.time - u.hitAt < 5 ? u.hurtBy : null); } }
  }
  /* 冲刺残影：把这个人现在的样子拍成一张单色剪影，冲一次拍一张 */
  function shape(u, c) {
    const P = u.pic || (u.pic = Object.assign(document.createElement("canvas"), { width: SNAP.w * 1.5, height: SNAP.h * 1.5 })), q = P.getContext("2d"), f = u.fig, y = f.y;
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; q.clearRect(0, 0, P.width, P.height); q.save(); q.setTransform(1.5 * FIG, 0, 0, 1.5 * FIG, SNAP.x * 1.5, SNAP.y * 1.5); f.y = 0; f.draw(q); f.y = y; q.restore();
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.72; q.fillStyle = c; q.fillRect(0, 0, P.width, P.height); return P;
  }
  function tickMinion(m, dt) {
    m.spawn -= dt; m.flashT -= dt; m.inv -= dt; m.cd -= dt; m.life -= dt; if (m.ko) { m.dieT += dt; return; } if (m.life <= 0 || m.owner.dead) { m.ko = true; m.dieT = 0; return; } if (m.traitor && (m.turnT += dt) > 6) { m.ko = true; m.dieT = 0; return; } if (m.spawn > 0) return;
    let T = null, bd = 460; for (const v of S.units) { if (v.dead || v.dive || (m.traitor ? v !== m.owner : v === m.owner || E.hidden(m.owner, v))) continue; const d = dist(m, v); if (d < bd) { bd = d; T = v; } }
    if (m.swing >= 0) { m.swing += dt; if (!m.swung && m.swing >= 0.24) { m.swung = true; if (T && bd < 74) hit(T, (m.owner.kingT > 0 && !m.traitor ? 330 : 165) * (m.rush ? 1.5 : 1), m.traitor ? null : m.owner, { ang: ang(m, T), kb: 70, charge: 0.4, by: m.traitor ? { name: "倒戈的手下" } : null }); m.rush = 0; E.snd(m)?.swing(false, "kairi"); } if (m.swing > 0.45) { m.swing = -1; m.cd = rand(0.7, 1.1); } m.vx = m.vy = 0; return; }
    let g = T, near = 48; if (!T || (dist(m, m.owner) > 520 && !m.traitor)) { const i = S.minions.filter((q) => q.owner === m.owner).indexOf(m), a = m.owner.ang + Math.PI + (i - 1) * 0.9; g = { x: m.owner.x + Math.cos(a) * 52, y: m.owner.y + Math.sin(a) * 52 }; near = 14; }
    const d = dist(m, g); if (T && g === T && d < 62 && m.cd <= 0) { m.swing = 0; m.swung = false; m.face = T.x < m.x ? -1 : 1; return; }
    if (d > near) { let to = [g.x, g.y]; if (d > 90) { if ((m.wayT = (m.wayT || 0) - dt) <= 0 || !m.way) { m.wayT = 0.35; m.way = S.M.route(m.x, m.y, g.x, g.y); } if (m.way) to = m.way; } const a = Math.atan2(to[1] - m.y, to[0] - m.x), v = 255; m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; m.x += m.vx * dt; m.y += m.vy * dt; if (Math.abs(m.vx) > 30) m.face = m.vx < 0 ? -1 : 1; S.M.push(m, 12, 0); } else m.vx = m.vy = 0;
    for (const q of S.minions) if (q !== m && !q.ko) { const e = dist(m, q); if (e < 26 && e > 0) { m.x += (m.x - q.x) / e * 40 * dt; m.y += (m.y - q.y) / e * 40 * dt; } }
  }
  function endShot(s) { s.gone = true; if (s.end) s.end(s.x, s.y); if (s.splash) { E.ring(s.x, s.y, s.splash[0], { u: s.u, dmg: s.dmg * s.splash[1], kb: 60, once: s.hits, charge: 0.4 }); } else if (!s.back) E.burst(s.x, s.y, s.u ? s.u.char.colors.glow : "#fff", 5, 130, s.z); }
  function tickShot(s, dt) {
    const u = s.u; if (s.home2) { if (!u || u.dead || dist(s, u) < 30) { s.gone = true; return; } s.ang = ang(s, u); }
    else if (s.home) { let b = null, bs = 0; for (const v of foes(u)) { if (v.minion || s.hits.has(v)) continue; const d = dist(s, v), q = Math.abs(diff(ang(s, v), s.ang)); if (d > 520 || q > 1) continue; const c = 1.2 - q - d / 900; if (c > bs) { bs = c; b = v; } } if (b) s.ang += clamp(diff(ang(s, b), s.ang), -s.home * dt, s.home * dt); }
    const len = s.spd * dt * (s.home2 ? 1.25 : 1), n = Math.max(1, Math.ceil(len / 13));
    for (let i = 0; i < n && !s.gone; i++) {
      const cx = Math.cos(s.ang), cy = Math.sin(s.ang), ox = s.x, oy = s.y; s.x += cx * len / n; s.y += cy * len / n; s.d += len / n;
      /* 打到人 */
      for (const v of foes(u)) {
        if (s.hits.has(v)) continue; const x = v.x - s.x, y = v.y - s.y; if (s.w ? !(Math.abs(x * cx + y * cy) < 30 && Math.abs(-x * cy + y * cx) < s.w + RAD * 0.5) : Math.hypot(x, y) > s.r + RAD) continue; if (v.z > AIR && !s.over) { s.hits.add(v); hit(v, 0, u, {}); continue; }
        s.hits.add(v); const z = v.z; v.z = 0; const ok = hit(v, s.dmg * (1 + (s.far || 0) * Math.min(1, s.d / s.range)), u, { ang: s.ang, kb: s.carry ? 0 : s.kb, heavy: s.heavy, slow: s.slow, charge: s.charge }); v.z = z; if (ok && s.hit && !v.minion && !v.dead) s.hit(v); if (s.pierce) { if (s.carry && ok && !v.minion && !(v.armorT > 0)) (s.load = s.load || []).push(v); continue; }
        if (s.hop) { const t = E.near(s, 300, false, (q) => q !== u && !s.hits.has(q) && !S.M.blocked(s, q)); if (t) { s.dmg *= s.hop; s.hop = 0; s.ang = ang(s, t); s.range = s.d + 330; s.bounce = 0; break; } } endShot(s); break;
      }
      if (s.gone) return; if (s.d >= s.range && !s.home2) { if (s.back) { turnBack(s); continue; } endShot(s); return; }
      /* 碰到东西 */
      const p = S.props.find((q) => q.kind !== "crate" && !(q.fall > 0) && !s.hits.has(q) && dist(s, q) < q.r + (s.w ? s.w * 0.6 : s.r)); if (p) { s.hits.add(p); breakProp(p, s.dmg, u); if (!s.pierce) { endShot(s); return; } }
      if (s.home2) continue; const w = S.M.stop(s.x, s.y, 0); if (!w) continue;
      if (w.crate) { if (s.over || s.hits.has(w.crate)) continue; s.hits.add(w.crate); const c = S.props.find((q) => q.crate === w.crate); if (c) breakProp(c, s.dmg, u); if (s.pierce) continue; endShot(s); return; }
      if (s.thru || (s.over && S.M.tile(Math.floor(s.x / TILE), Math.floor(s.y / TILE)) === "#")) continue; if (s.back) { turnBack(s); continue; }
      if (s.bounce > 0) { s.bounce--; const fx = !S.M.stop(ox - cx * 2 + 0, s.y) , fy = !S.M.stop(s.x, oy - cy * 2); s.x = ox; s.y = oy; let vx = cx, vy = cy; if (fx && !fy) vx = -vx; else if (fy && !fx) vy = -vy; else { vx = -vx; vy = -vy; } s.ang = Math.atan2(vy, vx); s.hits.clear(); E.burst(s.x, s.y, "#ffe08a", 4, 110, s.z); E.snd(u)?.shoot(null, "orb2"); continue; }
      endShot(s); return;
    }
    if (s.eat) for (const q of S.shots) if (q !== s && q.u !== u && !q.eat && !q.gone && dist(q, s) < s.w + 14) { q.gone = true; E.burst(q.x, q.y, "#ffffff", 6, 150, q.z); }
    if (s.load) for (const v of s.load) { if (v.dead) continue; const p = (v.x - s.x) * Math.cos(s.ang) + (v.y - s.y) * Math.sin(s.ang); if (p < -46) continue; v.x += Math.cos(s.ang) * len * s.carry; v.y += Math.sin(s.ang) * len * s.carry; v.vx = v.vy = 0; S.M.push(v, RAD, 0); }
    if (u && Math.random() < dt * 26) S.parts.push({ x: s.x, y: s.y, z: s.z + rand(-4, 4), vx: rand(-14, 14), vy: rand(-14, 14), vz: rand(-10, 20), life: 0.3, c: u.char.colors.glow, r: 1.8 });
  }
  const turnBack = (s) => { s.home2 = true; s.hits.clear(); s.dmg *= s.back; s.thru = true; };

  function update(dt) {
    if (S.wait > 0) { S.wait -= dt; const b = Math.ceil(S.wait / 0.8); if (b !== S.beat && b > 0) { S.beat = b; tone()?.count(); } if (S.wait <= 0) tone()?.go(); } else S.time += dt;
    /* 雾 */
    const F = S.fog, t = S.time - FOG.wait; if (t > 0) { if (!F.on) { F.on = true; say("长夜之雾", "雾从外面收进来，往圈里走", 2.4); tone()?.night(); } const a = clamp(t / FOG.close, 0, 1), b = clamp((t - FOG.close - FOG.hold) / FOG.last, 0, 1); F.r = lerp(lerp(1400, FOG.small, a), FOG.end, b); F.x = lerp(SIZE / 2, F.tx, a); F.y = lerp(SIZE / 2, F.ty, a); }
    /* 长明灯落下来 */
    if (S.drops.length && S.time > S.drops[0]) { S.drops.shift(); for (let i = 0; i < 40; i++) { const a = rand(0, TAU), r = rand(60, Math.max(80, F.r * 0.62)), x = F.x + Math.cos(a) * r, y = F.y + Math.sin(a) * r; if (x < 90 || y < 90 || x > SIZE - 90 || y > SIZE - 90 || !S.M.open(Math.floor(x / TILE), Math.floor(y / TILE))) continue; S.props.push({ kind: "chest", x, y, r: 28, hp: 2600, max: 2600, fall: 4, shakeT: 0 }); say("长明灯要落下来了", "打开它，能拿到三团灯火", 2.6); tone()?.flash(); break; } }
    for (const p of S.props) { if (p.shakeT > 0) p.shakeT -= dt; if (p.fall > 0 && (p.fall -= dt) <= 0) { p.fall = 0; E.dust(p.x, p.y, 14); E.burst(p.x, p.y, "#ffd98a", 18, 260, 10); E.fx({ t: 0.5, under: true, draw: (g, k) => hoop(g, p.x, p.y, 110, k, "#ffd98a", 9) }); E.shake(p, 7, 700); E.snd(p)?.land(true); } }
    for (const j of S.jobs) { j.t -= dt; if (j.t <= 0) { j.gone = true; if (!j.u || (!j.u.dead && (j.keep || j.u.stunT <= 0))) j.fn(); } } S.jobs = S.jobs.filter((j) => !j.gone);
    for (const u of S.units) tickUnit(u, dt);
    for (let i = 0; i < S.units.length; i++) for (let j = i + 1; j < S.units.length; j++) { /* 两个人不叠在一起 */
      const a = S.units[i], b = S.units[j]; if (a.dead || b.dead || a.dive || b.dive || a.run || b.run || Math.abs(a.z - b.z) > 30) continue; const d = dist(a, b); if (d >= 32) continue;
      const q = d > 0.01 ? ang(b, a) : rand(0, TAU), p = (32 - d) / 2; a.x += Math.cos(q) * p; a.y += Math.sin(q) * p; b.x -= Math.cos(q) * p; b.y -= Math.sin(q) * p; S.M.push(a, RAD, a.z); S.M.push(b, RAD, b.z);
    }
    for (const m of S.minions) tickMinion(m, dt); S.minions = S.minions.filter((m) => !(m.ko && m.dieT > 0.5));
    for (const s of S.shots) if (!s.gone) tickShot(s, dt); S.shots = S.shots.filter((s) => !s.gone);
    for (const z of S.zones) { z.t -= dt; z.age += dt; if (z.t <= 0) continue; z.gap -= dt; const beat = z.gap <= 0; if (beat) z.gap = 0.5; for (const v of foes(z.u)) { if (v.minion || v.z > AIR || dist(v, z) > z.r + 6) continue; if (z.slow) slow(v, z.slow, 0.25); if (z.dps && beat) hit(v, z.dps * 0.5, z.u, { dot: true }); } } S.zones = S.zones.filter((z) => z.t > 0);
    for (const i of S.items) { i.age += dt; if (i.z > 0 || i.vz > 0) { i.vz -= 700 * dt; i.z += i.vz * dt; i.x += i.vx * dt; i.y += i.vy * dt; S.M.push(i, 12, 0); if (i.z <= 0) { i.z = 0; i.vz = 0; } } if (i.age < 0.35) continue; let b = null, bd = 74; for (const u of S.units) if (!u.dead && !u.dive) { const d = dist(u, i); if (d < bd && !(i.kind === "med" && u.hp >= u.max * 0.98)) { bd = d; b = u; } } if (b) { const a = ang(i, b); i.x += Math.cos(a) * 330 * dt; i.y += Math.sin(a) * 330 * dt; if (bd < 26) { i.gone = true; pick(b, i); } } } S.items = S.items.filter((i) => !i.gone);
    fade(dt); if (S.over) { S.over.t += dt; if (!S.over.sent && S.over.t > (S.over.place === 1 ? 2 : 1.7)) { S.over.sent = true; o.hooks && o.hooks.onEnd && o.hooks.onEnd(S.over.data); }
      if (S.over.sent && S.over.place > 1 && !S.over.done) { const q = S.units.filter((u) => !u.dead); if (q.length <= 1 && (S.over.tail = (S.over.tail || 0) + dt) > 1.6) { S.over.done = true; overFn && overFn(q[0] ? q[0].name : "雾"); } } } /* 我倒了以后，剩下的人也打完了 */
  }
  /* 光看不打的东西：特效、碎屑、字、镜头 */
  function fade(dt) {
    for (const q of S.fx) q.age += dt; S.fx = S.fx.filter((q) => q.age < q.t);
    for (const p of S.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.94; p.vy *= 0.94; p.vz -= (p.puff ? 60 : 520) * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.3; } } S.parts = S.parts.filter((p) => p.life > 0); if (S.parts.length > 420) S.parts.splice(0, S.parts.length - 420);
    for (const t of S.texts) { t.y -= (t.num ? 34 : 26) * dt; t.life -= dt; if (t.pop > 0) t.pop -= dt; } S.texts = S.texts.filter((t) => t.life > 0);
    for (const f of S.feed) f.t -= dt; S.feed = S.feed.filter((f) => f.t > 0).slice(-4); if (S.banner && (S.banner.life -= dt) <= 0) S.banner = null;
    S.shake = Math.max(0, S.shake - dt * 26); S.red = Math.max(0, (S.red || 0) - dt * 1.6);
    const e = S.eye || me(), c = S.cam; let x = e.x, y = e.y; if (input.mouse && !S.eye && !o.auto) { const v = mouseVec(); if (v) { x += clamp(v[0] * 0.14, -90, 90); y += clamp(v[1] * 0.14, -70, 70); } }
    c.z += ((S.wait > 0.9 ? 0.88 : 1) - c.z) * Math.min(1, dt * 3); const k = 1 - Math.exp(-(S.eye ? 4 : 9) * dt); c.x += (x - c.x) * k; c.y += (y - c.y) * k;
  }

  /* ================= 画 ================= */
  const view = () => { /* 镜头中心：不照到场地外面太多。手机竖着拿时人画高一点，下面留给按键；横着拿时场地右边、下边多照一点黑，走到边上人也不会被按键挡住 */
    const z = zoom * S.cam.z, hw = W / 2 / z, hh = H / 2 / z, tall = o.touch && H > W, wide = o.touch && !tall, up = tall ? 70 / z : 0, pad = EDGE - 24, fit = (v, h, a, b) => (2 * h > b - a ? (a + b) / 2 : clamp(v, a + h, b - h));
    return { z, hw, hh, x: fit(S.cam.x, hw, -pad - (wide ? 40 / z : 0), SIZE + pad + (wide ? 190 / z : 0)), y: fit(S.cam.y + up, hh, -pad, SIZE + pad + up * 1.6 + (wide ? 50 / z : 0)) };
  };
  function draw() {
    const V = view(), M = S.M, A = S.A, T = S.time + (2.4 - S.wait), x0 = V.x - V.hw - 20, y0 = V.y - V.hh - 20, x1 = V.x + V.hw + 20, y1 = V.y + V.hh + 20, eye = S.eye || me(), g = ctx;
    const seen = (x, y, r = 80) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r;
    g.save(); g.fillStyle = "#05070f"; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(V.z, V.z); if (S.shake > 0.2) g.translate(rand(-S.shake, S.shake) * 0.7, rand(-S.shake, S.shake) * 0.7); g.translate(-V.x, -V.y);
    /* 地面：只贴看得见的那一块 */
    { const s = A.scale, sx = Math.max(0, x0 + EDGE), sy = Math.max(0, y0 + EDGE), ex = Math.min(A.ground.width / s, x1 + EDGE), ey = Math.min(A.ground.height / s, y1 + EDGE); if (ex > sx && ey > sy) g.drawImage(A.ground, sx * s, sy * s, (ex - sx) * s, (ey - sy) * s, sx - EDGE, sy - EDGE, ex - sx, ey - sy); }
    g.strokeStyle = "rgba(190,235,250,.4)"; g.lineWidth = 1.6; g.lineCap = "round"; for (const w of M.water) { if (!seen(w.x, w.y)) continue; const p = (T * 0.25 + w.k * 5) % 1, x = w.x + 12 + ((w.k * 97) % 1) * 30, y = w.y + 10 + ((w.k * 53) % 1) * 38; g.globalAlpha = Math.sin(p * Math.PI) * 0.7; g.beginPath(); g.moveTo(x + p * 10, y); g.quadraticCurveTo(x + 8 + p * 10, y - 3, x + 17 + p * 10, y); g.stroke(); } g.globalAlpha = 1;
    for (const z of S.zones) if (seen(z.x, z.y, z.r)) z.draw(g, z);
    aimHint(g); for (const p of S.props) if (p.fall > 0) mark(g, p, T);
    for (const q of S.fx) if (q.under && q.draw) { g.save(); q.draw(g, q.age / q.t); g.restore(); }
    for (const i of S.items) { g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.ellipse(i.x, i.y + 3, 10, 4, 0, 0, TAU); g.fill(); }
    /* 立着的东西和人一起按前后排队 */
    const Q = []; const add = (y, f) => Q.push({ y, f });
    for (const u of S.units) if (seen(u.x, u.y) && (!u.dead || u.deadT < 1.6)) add(u.y, () => person(g, u, eye));
    for (const m of S.minions) if (!E.hidden(eye, m.owner) || dist(m, eye) < 200) add(m.y, () => { m.world.ground = m.y; g.save(); g.translate(m.x, m.y); g.scale(0.8, 0.8); g.translate(-m.x, -m.y); drawMinions(g, { minions: [m], C: m.owner.char.colors, char: m.owner.char, kingT: m.owner.kingT, anim: T }); g.restore(); });
    for (const p of S.props) if (seen(p.x, p.y) && !(p.fall > 0.35)) add(p.y + 22, () => box(g, p, T));
    for (const i of S.items) if (seen(i.x, i.y)) add(i.y, () => item(g, i, T));
    for (const u of S.units) if (u.cane && !u.dead) add(u.cane.y, () => { const c = u.cane; g.save(); g.translate(c.x, c.y); g.scale(FIG, FIG); drawCane(g, 0, 0, T, { face: c.face, left: c.t / c.T, ball: 1 - clamp(c.gap / 1.1, 0, 1), born: c.age, swap: !c.used, gone: clamp((0.3 - c.t) / 0.3, 0, 1) }); g.restore(); });
    for (const q of S.fx) if (q.y != null && q.draw) add(q.y, () => { g.save(); q.draw(g, q.age / q.t); g.restore(); });
    Q.sort((a, b) => a.y - b.y); let n = 0; const flush = (y) => { while (n < Q.length && Q[n].y <= y) Q[n++].f(); };
    for (const t of A.tall) {
      if (t.y < y0 - 150) continue; if (t.y > y1 + 190) break; const w = t.s.w * (t.k || 1), X = t.at[0] - t.s.ox * (t.k || 1); if (X > x1 || X + w < x0) continue; flush(t.y);
      let a = 1; if (t.box) { const b = t.box, inside = eye.x > b[0] - 6 && eye.x < b[0] + b[2] + 6 && eye.y > b[1] + 20 && eye.y < t.y && eye.y - 60 < b[1] + b[3]; t.fade += ((inside ? 0.4 : 1) - t.fade) * 0.16; a = t.fade; }
      if (a < 0.99) g.globalAlpha = a; if (t.kind === "grass") { const e = eye.grass && Math.abs(eye.x - t.x - 30) < 74 && Math.abs(eye.y - t.y + 6) < 60; if (e) g.globalAlpha = 0.5; const sw = Math.sin(T * 1.5 + t.ph) * 0.05; g.save(); g.transform(1, 0, -sw, 1, t.at[0], t.at[1]); paste(g, t.s, 0, 0, t.k); g.restore(); } else paste(g, t.s, t.at[0], t.at[1], t.k || 1);
      g.globalAlpha = 1; if (t.b && t.b.smoke) smoke(g, t.b, T);
    } flush(1e9);
    for (const s of S.shots) { if (!seen(s.x, s.y, 160)) continue; g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(s.x, s.y + 2, s.w ? 22 : 9, s.w ? 9 : 4, 0, 0, TAU); g.fill(); g.save(); g.translate(s.x, s.y - s.z); s.draw(g, s); g.restore(); }
    for (const q of S.fx) if (!q.under && q.y == null) { g.save(); if (q.laugh) drawBurst(g, q.laugh[0], q.laugh[1] - 16, q.laugh[2], q.age / q.t); else q.draw(g, q.age / q.t); g.restore(); }
    for (const p of S.parts) { g.globalAlpha = clamp(p.life * 3, 0, 1) * (p.puff ? 0.5 : 1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y - p.z, p.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
    night(V, T, eye); fogDraw(g, V, T, seen);
    for (const u of S.units) if (!u.dead && seen(u.x, u.y) && !E.hidden(eye, u) && !u.dive) bars(g, u);
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; for (const t of S.texts) { const k = t.life / t.T, s = (t.big ? 19 : t.num ? 17 : 13) * (1 + (t.pop > 0 ? t.pop * 3.4 : 0)); g.globalAlpha = Math.min(1, k * 2.4); g.font = `bold ${s / Math.max(0.8, V.z)}px ${t.big ? SERIF : SANS}`; g.lineWidth = 3.6 / Math.max(0.8, V.z); g.strokeStyle = "rgba(6,4,16,.8)"; g.strokeText(t.t, t.x, t.y); g.fillStyle = t.c; g.fillText(t.t, t.x, t.y); } g.globalAlpha = 1;
    g.restore(); hud(g, V, T);
  }

  /* 一个人：用真正的角色模型，缩小一点 */
  function person(g, u, eye) {
    const f = u.fig, hid = E.hidden(eye, u); u.show += ((hid ? 0 : 1) - u.show) * 0.2; let a = u.show * (u.dead ? clamp((1.6 - u.deadT) * 1.6, 0, 1) : 1) * (u.grass && !hid ? (u === eye ? 0.72 : 0.8) : 1); if (a < 0.03 || u.hideT > 0) return;
    g.save(); g.translate(u.x, u.y); g.globalAlpha = a;
    if (!u.dead) { /* 脚下的圈：自己金色，别人红色；带着特别状态的时候再亮一圈 */
      g.lineWidth = u.me ? 2.6 : 1.8; g.strokeStyle = u.me ? "rgba(243,210,122,.95)" : "rgba(255,120,130,.6)"; g.beginPath(); g.ellipse(0, 1, 22, 9.5, 0, 0, TAU); g.stroke(); const c = u.K.aura && u.K.aura(u, S.time); if (c) { g.globalAlpha = a * (0.5 + 0.3 * Math.sin(S.time * 9)); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 1, 27, 12, 0, 0, TAU); g.stroke(); g.globalAlpha = a; }
      if (u.armorT > 0 || u.lockT > 0) { g.globalAlpha = a * (0.5 + 0.25 * Math.sin(S.time * 12)); g.strokeStyle = u.lockT > 0 ? "#c3e9ff" : "#ffd9a0"; g.lineWidth = 3.4; g.beginPath(); g.ellipse(0, -34, 27, 43, 0, 0, TAU); g.stroke(); g.globalAlpha = a; }
    }
    if (u.jolt > 0) g.translate(Math.cos(u.joltA) * 5, Math.sin(u.joltA) * 3); g.scale(FIG, FIG); f.draw(g); if (u.flashT > 0) { g.beginPath(); g.rect(-120, f.y - 195, 240, 240); g.clip(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a * 0.75; f.draw(g); } g.restore(); /* 挨打闪白：叠着再画一遍。先圈住人的这一小块：不圈的话浏览器每一笔都动整张画布，一个人就要十几二十毫秒；也不用 filter，更慢 */
    if (u.guardT > 0 && !u.dead) wallOf(g, u); if (u.rockT > 0) shell(g, u); if (u.shieldKind === "robe" && u.shield > 0) robe(g, u);
  }
  function posture(u, dt) { /* 把这一刻的状态交给人物模型 */
    const f = u.fig, v = Math.hypot(u.vx, u.vy); f.anim += dt; let st = "idle", mv = null;
    if (u.dead) st = "ko"; else if (u.dive) st = "burrow"; else if (u.emergeT > 0) st = "emerge"; else if (u.stunT > 0) st = "stun"; else if (u.act && u.act.st === "attack") { st = "attack"; mv = u.act.mv; } else if (u.run) st = "dodge"; else if (u.slam) st = "plunge"; else if (u.act) st = u.act.st; else if (u.z > 3) st = "jump"; else if (v > 45 && u.rockT <= 0) st = "run";
    if (f.st !== st || f.move !== mv || (u.act && f._act !== u.act)) { f.st = st; f.move = mv; f.t = 0; f._act = u.act; } else f.t += dt; if (u.act && u.act.st === "attack") f.t = u.act.t; if (u.dead) f.t = u.deadT;
    f.M = st === "attack" ? u.act.M : null; f.shotA = u.act ? Math.atan2(Math.sin(u.act.ang), Math.abs(Math.cos(u.act.ang))) : 0; f.face = u.face; f.x = 0; f.y = -u.z / FIG; f.ground = u.z <= 3 && st !== "jump"; f.vy = -u.vz; f.vx = u.face * (st === "run" ? Math.max(120, v) * (Math.abs(u.vx) > 30 && Math.sign(u.vx) !== u.face ? -1 : 1) : 0); f.hp = u.dead ? 0 : 1; f.max = 1;
    f.en = u.charge >= u.K.need && !(u.sealT > 0) ? 100 : 0; f.records = u.marks; f.barrier = u.shield > 0 && u.shieldKind !== "robe" ? 1 : 0; f.buffT = u.rageT; f.decisiveT = u.quickT; f.spareLife = !!u.spare; f.constT = u.rockT; f.sealT = u.sealT; f.rideT = u.rideT; if (u.char.wind) f.wind = u.k.wind || 0; f.laughT = u.laughT; f.stoneB = u.k.stone || 0; f.hard = u.k.hard || 0; if (u.char.joy) { f.joy = f.joy || { moves: [] }; f.joy.moves = []; f.joy.cane = u.cane ? { x: -9e6, y: 0, face: 1, t: 1, T: 2, gap: 1, swaps: 0 } : null; }
  }
  /* 高尔德立起来的盾墙 */
  function wallOf(g, u) { const a = u.guardA, k = Math.min(1, u.guardT * 4), P = []; for (let i = -4; i <= 4; i++) { const q = a + i * 0.27; P.push([u.x + Math.cos(q) * 50, u.y + Math.sin(q) * 40]); } g.save(); g.globalAlpha *= k * 0.92; for (let i = 0; i < 8; i++) { const [x, y] = P[i], [X, Y] = P[i + 1], h = 46, c = g.createLinearGradient(0, y - h, 0, y); c.addColorStop(0, "#fff0c4"); c.addColorStop(0.25, i % 2 ? "#e2b862" : "#d6a94f"); c.addColorStop(1, "#7a5a2c"); g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.lineTo(X, Y - h); g.lineTo(x, y - h); g.closePath(); g.fill(); g.strokeStyle = "rgba(60,40,14,.7)"; g.lineWidth = 1.6; g.stroke(); } g.strokeStyle = "rgba(255,240,200,.9)"; g.lineWidth = 2.4; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y - 46) : g.moveTo(x, y - 46))); g.stroke(); g.restore(); }
  /* 岩心恒定：石头合起来 */
  function shell(g, u) { const k = u.rockT / 2; g.save(); g.translate(u.x, u.y - 34); g.globalAlpha *= 0.85; g.strokeStyle = "#e8d8a8"; g.lineWidth = 2.4; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + S.time * 1.6, r = 38 + 3 * Math.sin(S.time * 8 + i); g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r * 1.1); g.rotate(a); g.fillStyle = i % 2 ? "#8a7552" : "#a89067"; g.beginPath(); g.moveTo(0, -9); g.lineTo(8, 0); g.lineTo(0, 9); g.lineTo(-7, 1); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 48, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.restore(); }
  /* 普利斯的百衲衣：身上一圈拼布 */
  function robe(g, u) { const c = ["#a34d3f", "#4f7480", "#c39a52", "#6d7a4c", "#7b5a7d", "#d3c3a0"], n = 10; g.save(); g.translate(u.x, u.y - 32); g.globalAlpha *= 0.4 + 0.45 * clamp(u.shield / (u.max * 0.34), 0, 1); for (let i = 0; i < n; i++) { const a = i * TAU / n + S.time * 0.5; g.save(); g.translate(Math.cos(a) * 31, Math.sin(a) * 42); g.rotate(a + 0.3); g.fillStyle = c[i % 6]; g.fillRect(-8, -8, 16, 16); g.strokeStyle = "#f3e7c9"; g.lineWidth = 1.4; g.setLineDash([3, 3]); g.strokeRect(-6, -6, 12, 12); g.restore(); } g.restore(); }

  function smoke(g, b, T) { const x = b.x + b.w * 0.74, y = b.y + b.h * 0.4 - 100; g.fillStyle = "#b9b4d0"; for (let i = 0; i < 4; i++) { const p = (T * 0.16 + i / 4) % 1; g.globalAlpha = 0.16 * Math.sin(p * Math.PI); g.beginPath(); g.arc(x + Math.sin(T * 0.5 + i) * 5 + p * 22, y - p * 58, 5 + p * 12, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  function box(g, p, T) {
    const j = p.shakeT > 0 ? Math.sin(p.shakeT * 90) * 3 : 0; if (p.kind === "crate") { const k = p.hp / p.max; paste(g, S.A.crate[k > 0.7 ? 0 : k > 0.35 ? 1 : 2], p.x + j, p.y, 1); return; }
    const z = p.fall > 0 ? p.fall * 900 : 0; g.save(); g.translate(p.x + j, p.y - z); g.fillStyle = "rgba(255,214,130,.22)"; g.beginPath(); g.ellipse(0, 6, 46 + 4 * Math.sin(T * 4), 18, 0, 0, TAU); g.fill();
    g.fillStyle = "#4a3420"; g.beginPath(); g.ellipse(0, 6, 22, 9, 0, 0, TAU); g.fill(); g.fillStyle = "#c9983c"; g.beginPath(); g.moveTo(-20, 4); g.lineTo(-14, -8); g.lineTo(14, -8); g.lineTo(20, 4); g.closePath(); g.fill(); const q = g.createLinearGradient(0, -52, 0, -8); q.addColorStop(0, "#fff4cf"); q.addColorStop(1, "#ffb84a"); g.fillStyle = q; g.shadowColor = "#ffcf6e"; g.shadowBlur = 18; g.beginPath(); g.moveTo(-14, -8); g.lineTo(-18, -46); g.lineTo(18, -46); g.lineTo(14, -8); g.closePath(); g.fill(); g.shadowBlur = 0; g.strokeStyle = "#7a5420"; g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(-5, -8); g.lineTo(-6, -46); g.moveTo(5, -8); g.lineTo(6, -46); g.stroke(); g.fillStyle = "#c9983c"; g.beginPath(); g.moveTo(-23, -45); g.lineTo(0, -66); g.lineTo(23, -45); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -69, 5, 0, TAU); g.stroke(); g.restore();
    if (p.hp < p.max) { g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(p.x - 24, p.y - 86, 48, 6); g.fillStyle = "#ffd98a"; g.fillRect(p.x - 23, p.y - 85, 46 * p.hp / p.max, 4); }
  }
  function mark(g, p, T) { const k = 1 - p.fall / 4; g.save(); g.translate(p.x, p.y); const q = g.createLinearGradient(0, -520, 0, 0); q.addColorStop(0, "rgba(255,220,140,0)"); q.addColorStop(1, `rgba(255,220,140,${0.12 + 0.2 * k})`); g.fillStyle = q; g.fillRect(-26, -520, 52, 520); g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.setLineDash([10, 8]); g.lineDashOffset = -T * 40; g.beginPath(); g.ellipse(0, 0, 58, 26, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 0.35; g.fillStyle = "#ffe08a"; g.beginPath(); g.ellipse(0, 0, 58 * k, 26 * k, 0, 0, TAU); g.fill(); g.restore(); }
  function item(g, i, T) {
    const y = i.y - i.z - 12 - Math.sin(T * 3 + i.ph) * 3; g.save(); g.translate(i.x, y); const c = i.kind === "lamp" ? "255,206,110" : i.kind === "med" ? "120,235,150" : "140,200,255", q = g.createRadialGradient(0, 0, 1, 0, 0, 26); q.addColorStop(0, `rgba(${c},.75)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-26, -26, 52, 52);
    if (i.kind === "lamp") { const s = 1 + 0.08 * Math.sin(T * 13 + i.ph); g.scale(1, s); for (const [k, col] of [[1, "#ff9a3c"], [0.72, "#ffc55a"], [0.4, "#fff6d2"]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, -15 * k + 2); g.quadraticCurveTo(10 * k, -2, 6 * k, 6 * k + 2); g.quadraticCurveTo(0, 12 * k, -6 * k, 6 * k + 2); g.quadraticCurveTo(-10 * k, -2, 0, -15 * k + 2); g.fill(); } }
    else if (i.kind === "med") { g.fillStyle = "#e9fff0"; g.beginPath(); g.roundRect(-9, -8, 18, 18, 5); g.fill(); g.fillStyle = "#b98a5a"; g.fillRect(-4, -13, 8, 6); g.fillStyle = "#39b46a"; g.fillRect(-2, -4, 4, 11); g.fillRect(-5.5, -0.5, 11, 4); }
    else { g.rotate(T * 0.8); g.fillStyle = "#e9f5ff"; g.strokeStyle = "#5a9ad8"; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - Math.PI / 2, r = k % 2 ? 5 : 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); } g.restore();
  }
  /* 夜色：先盖一层暗，再把有灯的地方擦亮。小图放大贴，边上自然是软的 */
  function night(V, T, eye) {
    const k = dark.width / W, w = dark.width, h = dark.height, q = glow(), X = (x) => ((x - V.x) * V.z + W / 2) * k, Y = (y) => ((y - V.y) * V.z + H / 2) * k, hole = (x, y, r, a) => { const R = r * V.z * k, cx = X(x), cy = Y(y); if (cx < -R || cy < -R || cx > w + R || cy > h + R) return; D.globalAlpha = a; D.drawImage(q, cx - R, cy - R, R * 2, R * 2); };
    D.globalCompositeOperation = "source-over"; D.globalAlpha = 1; D.clearRect(0, 0, w, h); D.fillStyle = "rgba(7,8,30,.56)"; D.fillRect(0, 0, w, h); D.globalCompositeOperation = "destination-out";
    for (const l of S.M.lamps) hole(l.x, l.y - 24, 230 + 6 * Math.sin(T * 5 + l.x), 0.95); for (const b of S.M.houses) hole(b.x + b.w / 2, b.y + b.h, b.w * 0.75, 0.55); if (S.M.heart) hole(S.M.heart.x, S.M.heart.y, 200, 0.6);
    for (const u of S.units) if (!u.dead && !E.hidden(eye, u)) hole(u.x, u.y - 20, (u === eye ? 330 : 150) + Math.min(6, u.lights) * 14, u === eye ? 0.95 : 0.7); for (const s of S.shots) hole(s.x, s.y - s.z, s.w ? 170 : 90, 0.7); for (const i of S.items) hole(i.x, i.y, 80, 0.7); for (const p of S.props) hole(p.x, p.y, p.kind === "crate" ? 60 : 210, p.kind === "crate" ? 0.45 : 0.9); for (const f of S.fx) if (f.lit) hole(f.lit[0], f.lit[1], 200, 0.8);
    D.globalAlpha = 1; ctx.save(); ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(dark, 0, 0, W, H); ctx.restore();
  }
  function fogDraw(g, V, T, seen) {
    const F = S.fog; if (!F.on && S.time < FOG.wait - 6) return; const a = F.on ? 1 : clamp((S.time - FOG.wait + 6) / 6, 0, 1); g.save(); g.globalAlpha = a; const x0 = V.x - V.hw - 30, y0 = V.y - V.hh - 30; g.beginPath(); g.rect(x0, y0, V.hw * 2 + 60, V.hh * 2 + 60); g.arc(F.x, F.y, F.r, 0, TAU, true); g.fillStyle = "rgba(52,30,92,.5)"; g.fill("evenodd");
    const q = puff(), n = Math.max(14, Math.round(F.r * TAU / 74)); for (const [off, sz, sp] of [[70, 230, 0.02], [18, 170, -0.03]]) for (let i = 0; i < n; i++) { const b = i * TAU / n + T * sp * 260 / Math.max(260, F.r), r = F.r + off + Math.sin(i * 2.4 + T * 0.7) * 16, x = F.x + Math.cos(b) * r, y = F.y + Math.sin(b) * r; if (!seen(x, y, 120)) continue; const s = sz * (0.8 + 0.3 * Math.sin(i * 1.7)); g.drawImage(q, x - s / 2, y - s / 2, s, s); }
    g.strokeStyle = "rgba(206,180,255,.55)"; g.lineWidth = 3; g.setLineDash([16, 12]); g.lineDashOffset = T * 18; g.beginPath(); g.arc(F.x, F.y, F.r, 0, TAU); g.stroke(); g.restore();
  }
  function bars(g, u) {
    const w = u.me ? 62 : 54, x = u.x - w / 2, y = u.y - u.z - (u.char.wind && (u.k.wind || 0) >= 99 ? 100 : 92), k = clamp(u.hp / u.max, 0, 1), m = 1 / Math.max(0.8, zoom); g.save(); g.textBaseline = "alphabetic";
    g.fillStyle = "rgba(6,5,16,.78)"; g.beginPath(); g.roundRect(x - 2, y - 2, w + 4, 10, 4); g.fill(); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(x, y, w * clamp(u.lag / u.max, 0, 1), 6); g.fillStyle = u.me ? (k < 0.3 ? "#ffb347" : "#6fe08a") : "#ff6474"; g.fillRect(x, y, w * k, 6); g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(x, y, w * k, 2); g.fillStyle = "rgba(6,5,16,.55)"; for (let i = 1; i * 1000 < u.max; i++) g.fillRect(x + w * i * 1000 / u.max, y, 1, 6);
    if (u.shield > 0) { const s = clamp(u.shield / u.max, 0, 1); g.fillStyle = "#eef4ff"; g.fillRect(x + w * Math.min(k, 1 - s), y, w * s, 6); }
    if (u.me) { const n = u.K.ammo, b = w / n; for (let i = 0; i < n; i++) { g.fillStyle = "rgba(6,5,16,.78)"; g.fillRect(x + i * b, y + 9, b - 2, 5); const f = i < u.ammo ? 1 : i === u.ammo ? u.reloadT / u.K.reload : 0; g.fillStyle = f >= 1 ? "#ffb347" : "#a86f2c"; g.fillRect(x + i * b, y + 9, (b - 2) * f, 5); } }
    const B = u.K.bar && u.K.bar(u); if (B && B[0] > 0.01) { const Y = y + (u.me ? 16 : 9); g.fillStyle = "rgba(6,5,16,.7)"; g.fillRect(x, Y, w, 3); g.fillStyle = B[1]; g.fillRect(x, Y, w * clamp(B[0], 0, 1), 3); }
    g.font = `${u.me ? "bold " : ""}${12 * m}px ${SANS}`; g.textAlign = "center"; g.lineWidth = 3 * m; g.lineJoin = "round"; g.strokeStyle = "rgba(6,4,16,.8)"; g.strokeText(u.name, u.x, y - 6); g.fillStyle = u.me ? "#f3d27a" : "#f3ecff"; g.fillText(u.name, u.x, y - 6);
    if (u.lights) { const X = x - 10; g.fillStyle = "#ffb347"; g.beginPath(); g.moveTo(X, y - 5); g.quadraticCurveTo(X + 6, y + 3, X, y + 9); g.quadraticCurveTo(X - 6, y + 3, X, y - 5); g.fill(); g.textAlign = "right"; g.font = `bold ${11 * m}px ${SANS}`; g.strokeText(u.lights, X - 7, y + 7); g.fillStyle = "#ffd98a"; g.fillText(u.lights, X - 7, y + 7); }
    if (u.me) { const Y = y - 22 * m + Math.sin(S.time * 5) * 2; g.fillStyle = "#f3d27a"; g.beginPath(); g.moveTo(u.x - 7, Y - 9); g.lineTo(u.x + 7, Y - 9); g.lineTo(u.x, Y); g.closePath(); g.stroke(); g.fill(); } g.restore();
  }

  /* 瞄准的时候地上画出打得到的范围 */
  function aimHint(g) {
    const u = me(); if (u.dead || S.over || S.wait > 0 || o.auto) return; const A = S.aim, kind = A ? A.kind : input.mouse && !o.touch ? "atk" : null; if (!kind) return; const { a, off } = aimFrom(A ? A.vec : mouseVec(), kind), q = u.K.aim[kind], strong = !!A, c = kind === "sup" ? "159,209,255" : "255,236,190", ok = kind === "sup" ? u.charge >= u.K.need : u.ammo >= 1;
    g.save(); g.translate(u.x, u.y); g.globalAlpha = (strong ? 1 : 0.42) * (ok ? 1 : 0.5); g.fillStyle = `rgba(${c},.17)`; g.strokeStyle = `rgba(${c},.7)`; g.lineWidth = 2; g.beginPath();
    if (q.k === "arc") { g.moveTo(0, 0); g.arc(0, 0, q.r, a - q.a / 2, a + q.a / 2); g.closePath(); } else if (q.k === "fan") { g.moveTo(0, 0); g.arc(0, 0, q.r, a - q.a / 2, a + q.a / 2); g.closePath(); }
    else if (q.k === "line") { g.rotate(a); g.rect(16, -q.w, q.r - 16, q.w * 2); } else if (q.k === "spot") { const d = q.fix ? q.r : Math.min(q.r, Math.hypot(off[0], off[1])), x = Math.cos(a) * d, y = Math.sin(a) * d; if (!q.fix) { g.save(); g.setLineDash([6, 10]); g.globalAlpha *= 0.6; g.arc(0, 0, q.r, 0, TAU); g.stroke(); g.restore(); g.beginPath(); } g.arc(x, y, q.R, 0, TAU); } else g.arc(0, 0, q.r, 0, TAU);
    g.fill(); if (strong) g.stroke(); g.restore();
  }

  /* ================= 局内界面 ================= */
  const plate = (g, x, y, w, h, r = 10, c = "rgba(10,8,24,.66)") => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const word = (g, t, x, y, size, c, align = "left", font = SANS, bold = true) => { g.font = `${bold ? "bold " : ""}${size}px ${font}`; g.textAlign = align; g.lineWidth = 3; g.lineJoin = "round"; g.strokeStyle = "rgba(6,4,16,.75)"; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  function hud(g, V, T) {
    const u = me(), left = S.units.filter((q) => !q.dead).length, F = S.fog; g.save(); g.textBaseline = "alphabetic";
    if (S.red > 0.01 || u.inFog) { const q = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.hypot(W, H) * 0.56), a = Math.min(0.6, (S.red || 0) * 0.5 + (u.inFog && !u.dead ? 0.25 : 0)); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, u.inFog ? `rgba(110,60,190,${a + 0.15})` : `rgba(200,30,60,${a})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    /* 左上：剩几个人、击倒、灯火 */
    const cells = [["剩", `${left}`, "#f3ecff"], ["击倒", `${u.kills}`, "#ff9aa8"], ["灯火", `${u.lights}`, "#ffd98a"]]; let x = 12, y = 12; const slim = W < 520; for (const [a, b, c] of cells) { /* 竖着的手机：三格竖着排，不撞上面中间的暂停键 */ g.font = `12px ${SANS}`; const w = 22 + g.measureText(a).width + 12 * b.length; plate(g, x, y, w, 28, 9); g.fillStyle = "rgba(214,206,238,.85)"; g.textAlign = "left"; g.fillText(a, x + 8, y + 19); g.font = `bold 17px ${SANS}`; g.fillStyle = c; g.textAlign = "right"; g.fillText(b, x + w - 8, y + 20); if (slim) y += 33; else x += w + 6; }
    /* 上面中间：雾什么时候收（暂停键在它上面） */
    { const t = S.time - FOG.wait, s = t < 0 ? `雾还有 ${Math.ceil(-t)} 秒` : t < FOG.close ? "雾在收" : t < FOG.close + FOG.hold ? "雾停了一下" : "最后一圈"; if (S.wait <= 0 && !S.over) word(g, s, W / 2, 74, 13, "#d9c6ff", "center"); }
    /* 右上：小地图 */
    const m = clamp(Math.min(W, H) * 0.24, 86, 132), mx = W - 12 - m, my = 12, sc = m / SIZE; plate(g, mx - 4, my - 4, m + 8, m + 8, 10); g.save(); g.beginPath(); g.roundRect(mx, my, m, m, 7); g.clip(); g.globalAlpha = 0.9; g.imageSmoothingEnabled = false; g.drawImage(S.A.mini, mx, my, m, m); g.imageSmoothingEnabled = true; g.globalAlpha = 1; for (const p of S.props) { if (p.kind === "crate") { g.fillStyle = "#c98d52"; g.fillRect(mx + p.x * sc - 1.5, my + p.y * sc - 1.5, 3, 3); } else { g.fillStyle = "#ffe08a"; g.beginPath(); g.arc(mx + p.x * sc, my + p.y * sc, 3.4 + Math.sin(T * 6), 0, TAU); g.fill(); } }
    if (F.on || S.time > FOG.wait - 6) { g.fillStyle = "rgba(70,40,120,.62)"; g.beginPath(); g.rect(mx, my, m, m); g.arc(mx + F.x * sc, my + F.y * sc, F.r * sc, 0, TAU, true); g.fill("evenodd"); g.strokeStyle = "#d9c6ff"; g.lineWidth = 1.2; g.beginPath(); g.arc(mx + F.x * sc, my + F.y * sc, F.r * sc, 0, TAU); g.stroke(); }
    const eye = S.eye || u; for (const v of S.units) { if (v.dead || (v !== eye && (E.hidden(eye, v) || (dist(v, eye) > 700 && !(v.seenT > 0))))) continue; g.fillStyle = v.me ? "#ffe08a" : "#ff6474"; g.beginPath(); g.arc(mx + v.x * sc, my + v.y * sc, v.me ? 3.6 : 2.8, 0, TAU); g.fill(); g.strokeStyle = "rgba(0,0,0,.7)"; g.lineWidth = 1; g.stroke(); } g.restore();
    /* 谁击倒了谁 */
    S.feed.forEach((f, i) => { g.globalAlpha = Math.min(1, f.t); const y = my + m + 24 + i * 19, b = f.b.name, a = f.a ? f.a.name : "雾"; g.font = `bold 12px ${SANS}`; const w = g.measureText(b).width; word(g, b, W - 12, y, 12, f.b.me ? "#ffe08a" : "#ff9aa8", "right"); word(g, "击倒", W - 18 - w, y, 11, "rgba(214,206,238,.8)", "right", SANS, false); g.font = `11px ${SANS}`; const w2 = g.measureText("击倒").width; word(g, a, W - 24 - w - w2, y, 12, f.a && f.a.me ? "#ffe08a" : f.a ? "#f3ecff" : "#d9c6ff", "right"); }); g.globalAlpha = 1;
    /* 在雾里：箭头指回圈里 */
    if (u.inFog && !u.dead) { const a = Math.atan2(F.y - u.y, F.x - u.x), sx = (u.x - V.x) * V.z + W / 2, sy = (u.y - V.y) * V.z + H / 2 - 24, X = sx + Math.cos(a) * 92, Y = sy + Math.sin(a) * 92; g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = "#e6d8ff"; g.strokeStyle = "rgba(6,4,16,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(15 + 4 * Math.sin(T * 8), 0); g.lineTo(-8, -11); g.lineTo(-3, 0); g.lineTo(-8, 11); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    if (!o.touch && !u.dead && !S.over) skills(g, u, T);
    if (S.eye) word(g, `正在看 ${S.eye.name}`, W / 2, H - 24, 14, "#d9c6ff", "center");
    if (S.wait > 0) { const n = Math.ceil(S.wait / 0.8), k = 1 - (S.wait / 0.8 - n + 1); word(g, String(n), W / 2, H * 0.44, 74 - 22 * k, "#ffe9b8", "center", SERIF); } else if (S.time < 0.7) { g.globalAlpha = 1 - S.time / 0.7; word(g, "开始", W / 2, H * 0.44, 52 + 20 * S.time, "#ffe9b8", "center", SERIF); g.globalAlpha = 1; }
    if (S.banner) { const b = S.banner, k = Math.min(1, b.life * 2, (b.T - b.life) * 5), y = H * (H > W ? 0.2 : 0.23), z = Math.min(1, W / 520); g.globalAlpha = k; const q = g.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0); q.addColorStop(0, "rgba(10,8,24,0)"); q.addColorStop(0.5, "rgba(10,8,24,.72)"); q.addColorStop(1, "rgba(10,8,24,0)"); g.fillStyle = q; g.fillRect(W / 2 - 260, y - 34, 520, b.sub ? 68 : 48); word(g, b.t, W / 2, y, 27 * (0.8 + 0.2 * z), "#ffe9b8", "center", SERIF); if (b.sub) word(g, b.sub, W / 2, y + 23, 13, "#d8d0ee", "center", SANS, false); g.globalAlpha = 1; }
    g.restore();
  }
  /* 电脑：下面一排四个招 */
  function skills(g, u, T) {
    const K = u.K, s = clamp(H * 0.085, 48, 62), gap = 9, L4 = [["左键", K.say.atk[0]], ["空格", u.cane && !u.cane.used && K.again ? "换位" : K.say.dash[0]], ["K", "跳"], ["右键", K.say.sup[0]]], x0 = W / 2 - (s * 4 + gap * 3) / 2, y = H - s - 26;
    L4.forEach(([key, name], i) => {
      const x = x0 + i * (s + gap), again = i === 1 && u.cane && !u.cane.used && K.again, k = i === 0 ? (u.ammo >= 1 ? 1 : u.reloadT / K.reload) : i === 1 ? (again ? 1 : 1 - u.dashCd / u.dashMax) : i === 2 ? 1 - u.jumpCd / JUMP.cd : u.charge / K.need, ready = k >= 1 && !(i === 3 && u.sealT > 0); plate(g, x, y, s, s, 12, "rgba(10,8,24,.74)");
      g.save(); g.beginPath(); g.roundRect(x, y, s, s, 12); g.clip(); g.fillStyle = i === 3 ? (ready ? "rgba(255,214,120,.42)" : "rgba(110,170,240,.36)") : "rgba(214,206,238,.2)"; const h = s * clamp(k, 0, 1); g.fillRect(x, y + s - h, s, h); g.restore();
      g.strokeStyle = ready ? (i === 3 ? `rgba(255,224,138,${0.75 + 0.25 * Math.sin(T * 7)})` : "rgba(226,218,250,.6)") : "rgba(226,218,250,.22)"; g.lineWidth = i === 3 && ready ? 3 : 1.6; g.beginPath(); g.roundRect(x, y, s, s, 12); g.stroke();
      const n = name.length, f = n > 4 ? s * 0.19 : n > 3 ? s * 0.215 : n > 2 ? s * 0.25 : s * 0.3, c = ready ? (i === 3 ? "#fff0c0" : "#f6f1ff") : "rgba(200,192,226,.65)"; if (n > 4) { word(g, name.slice(0, 3), x + s / 2, y + s * 0.47, f, c, "center", SERIF); word(g, name.slice(3), x + s / 2, y + s * 0.7, f, c, "center", SERIF); } else word(g, name, x + s / 2, y + s * 0.6, f, c, "center", SERIF);
      word(g, key, x + s / 2, y + s + 15, 11, "rgba(214,206,238,.85)", "center", SANS, false); if (i === 0) for (let j = 0; j < K.ammo; j++) { g.fillStyle = j < u.ammo ? "#ffb347" : "rgba(255,255,255,.18)"; g.beginPath(); g.arc(x + s / 2 + (j - (K.ammo - 1) / 2) * 9, y + s - 8, 2.8, 0, TAU); g.fill(); } if (i === 1 && u.dashCd > 0.05 && !again) word(g, u.dashCd.toFixed(1), x + s / 2, y + s - 6, 11, "#e6defa", "center");
    });
  }

  /* ================= 输入 ================= */
  /* 屏幕上鼠标的位置，换成离我多远（场地里的像素） */
  function mouseVec() { const m = input.mouse; if (!m || !S) return null; const V = view(), u = me(); return [(m[0] - W / 2) / V.z + V.x - u.x, (m[1] - H / 2) / V.z + V.y - u.y + HAND * 0.6]; }
  /* 往哪打：vec 是场地里的方向；没给就自动瞄最近看得见的人，附近没人就瞄箱子，再没有就朝着走的方向 */
  function aimFrom(vec, kind) {
    const u = me(), K = u.K, q = K.aim[kind]; if (vec && Math.hypot(vec[0], vec[1]) > 8) return { a: Math.atan2(vec[1], vec[0]), off: vec, vec };
    const R = kind === "sup" ? Math.max(420, q.r * 1.1) : K.reach * 1.25 + 60, t = E.near(u, R, true) || E.near(u, R, false, (v) => !E.hidden(u, v)); if (t) { const d = dist(u, t), s = K.spd2 && kind === "atk" ? d / K.spd2 * 0.8 : 0, x = t.x + t.vx * s - u.x, y = t.y + t.vy * s - u.y; return { a: Math.atan2(y, x), off: [x, y], vec: null }; }
    if (kind === "atk") { let b = null, bd = K.reach + 20; for (const p of S.props) { if (p.fall > 0) continue; const d = dist(u, p); if (d < bd) { bd = d; b = p; } } if (b) return { a: ang(u, b), off: [b.x - u.x, b.y - u.y], vec: null }; }
    return { a: u.ang, off: [Math.cos(u.ang) * 220, Math.sin(u.ang) * 220], vec: null };
  }
  const live = () => S && !paused && !S.over && S.wait <= 0 && !me().dead;
  const atkTo = (vec) => { if (!live()) return; const { a } = aimFrom(vec, "atk"), u = me(), r = attack(u, a); if (r === "wait") u.queue = { a, t: 0.3 }; };
  const supTo = (vec) => { if (!live()) return; const { a, off } = aimFrom(vec, "sup"); cast(me(), a, off); };
  const dashTo = (vec) => { if (!live()) return; const u = me(); dash(u, vec && Math.hypot(vec[0], vec[1]) > 0.2 ? Math.atan2(vec[1], vec[0]) : Math.hypot(u.mx, u.my) > 0.2 ? Math.atan2(u.my, u.mx) : u.ang); };
  const kd = (e) => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const c = e.code; input.keys[c] = true; if (paused || !S || S.over) return; if (c === "Space" || c.startsWith("Arrow")) e.preventDefault(); if (e.repeat) return;
    if (c === "KeyJ") { input.fire = "key"; atkTo(null); } else if (c === "KeyU") supTo(input.mouse && !o.touch ? mouseVec() : null); else if (c === "Space" || c.startsWith("Shift")) dashTo(null); else if (c === "KeyK" || c === "KeyE") { if (live()) jump(me()); }
  };
  const ku = (e) => { input.keys[e.code] = false; if (e.code === "KeyJ" && input.fire === "key") input.fire = false; };
  const spot = (e) => { const r = canvas.getBoundingClientRect(); input.mouse = [e.clientX - r.left, e.clientY - r.top]; };
  const md = (e) => { if (e.pointerType !== "mouse" || paused || !S || S.over) return; spot(e); if (e.button === 2) { S.aim = { kind: "sup", vec: mouseVec() }; input.sup = true; } else if (e.button === 0) { input.fire = "mouse"; atkTo(mouseVec()); } };
  const mm = (e) => { if (e.pointerType !== "mouse") return; spot(e); if (S && input.sup) S.aim = { kind: "sup", vec: mouseVec() }; };
  const mu = (e) => { if (e.pointerType !== "mouse") return; if (e.button === 0 && input.fire === "mouse") input.fire = false; if (e.button === 2 && input.sup) { input.sup = false; if (S) S.aim = null; supTo(mouseVec()); } };
  const cm = (e) => e.preventDefault(), letGo = () => { for (const k in input.keys) input.keys[k] = false; input.fire = false; input.sup = false; if (S) S.aim = null; }, onVis = () => { if (document.hidden) letGo(); }; /* 切到别的窗口：按着的都当松开 */
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", letGo); document.addEventListener("visibilitychange", onVis); canvas.addEventListener("pointerdown", md); addEventListener("pointermove", mm); addEventListener("pointerup", mu); canvas.addEventListener("contextmenu", cm); const ro = new ResizeObserver(resize); ro.observe(canvas);

  function frame(dt) { if (!paused) { let n = dt * speed; while (n > 0) { const s = Math.min(n, 1 / 40); update(s); n -= s; } for (const u of S.units) posture(u, dt * speed); } draw(); }
  function loop(t) { if (!alive) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (S) frame(dt); }

  const api = {
    start() { resize(); reset(); paused = false; for (const u of S.units) posture(u, 0); },
    move(v) { input.mx = v[0]; input.my = v[1]; },
    attack(vec) { if (S) S.aim = null; atkTo(vec && Math.hypot(vec[0], vec[1]) > 0.2 ? [vec[0] * 400, vec[1] * 400] : null); },
    super(vec) { if (S) S.aim = null; const q = S && me().K.aim.sup, r = q ? q.r : 300; supTo(vec && Math.hypot(vec[0], vec[1]) > 0.2 ? [vec[0] * r, vec[1] * r] : null); }, /* 摇杆推多远 = 落点多远 */
    dash: dashTo, jump() { if (live()) jump(me()); },
    preview(kind, vec) { if (!S) return; const q = kind && me().K.aim[kind === "sup" ? "sup" : "atk"]; S.aim = kind && !S.over ? { kind, vec: vec && Math.hypot(vec[0], vec[1]) > 0.2 ? [vec[0] * q.r, vec[1] * q.r] : null } : null; },
    setPaused(v) { paused = v; letGo(); input.mx = input.my = 0; }, setSpeed(k) { speed = k; }, setQuiet(v) { quiet = v; }, onOver(fn) { overFn = fn; }, /* onOver：我倒下以后，剩下的人打完了，告诉页面谁站到最后 */
    get supReady() { return !!S && me().charge >= me().K.need; },
    /* 手机按键用：每个招好了几成 */
    status() { if (!S) return null; const u = me(), again = !!(u.cane && !u.cane.used && u.K.again); return { atk: u.ammo >= 1 ? 1 : u.reloadT / u.K.reload, ammo: u.ammo, dash: again ? 1 : clamp(1 - u.dashCd / u.dashMax, 0, 1), again, jump: clamp(1 - u.jumpCd / JUMP.cd, 0, 1), sup: u.sealT > 0 ? 0 : clamp(u.charge / u.K.need, 0, 1) }; },
    destroy() { if (!alive) return; alive = false; if (S && S.over && !S.over.sent) { S.over.sent = true; o.hooks && o.hooks.onEnd && o.hooks.onEnd(S.over.data, true); } /* 结算还没出来就走了：奖励照发 */ cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", letGo); document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("pointerdown", md); removeEventListener("pointermove", mm); removeEventListener("pointerup", mu); canvas.removeEventListener("contextmenu", cm); ro.disconnect(); },
    _: { E, tick: (dt) => update(dt), draw: () => { for (const u of S.units) posture(u, 1 / 60); draw(); }, view } /* 测试用 */
  };
  resize(); last = performance.now(); raf = requestAnimationFrame(loop); return api;
}
