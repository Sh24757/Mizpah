import { settle } from "./tune.js?v=1798872440";
import { toast } from "./util.js?v=1798872440";
import { NUM, numText, numSize, drawNum, healLabel, owed, clearHp } from "./nums.js?v=1798872440"; /* 伤害数字 */
import { vista, paving } from "./vistas.js?v=1798872440";
import { keyAction } from "./keybinds.js?v=1798872440";
import { shakeMul } from "./settings.js?v=1798872440";
// 竞技场：训练场 / 人机 / 好友对战
import { Fighter, Dummy, Bot } from "./fighter.js?v=1798872440";
import { foesFor } from "./kairi.js?v=1798872440";
import { DuoBrain, duoFoes, nearestFoe } from "./duo.js?v=1798872440";
import { drawFx } from "./fx.js?v=1798872440";
import { drawGhost } from "./moves.js?v=1798872440";
import { CHARACTERS } from "./characters.js?v=1798872440";
import { skinOf, tintOf } from "./skins.js?v=1798872440";
import { spellById, randomSpell } from "./spells.js?v=1798872440";
import { holdAttack } from "./controls.js?v=1798872440";
import { sfx, watchFighter } from "./sfx.js?v=1798872440";
import { tipStar } from "./beike.js?v=1798872440";

const rand = (a, b) => a + Math.random() * (b - a);
const SHADOW = { cloak: "#5a4a7a", cloakDark: "#3a2e55", skin: "#cfc6e0", hair: "#2b2440", blade: "#f0d0ff", glow: "#d49bff" };
const ARENA_HP = 2.5; // 竞技场里血量是普通的 2.5 倍，打得久一点（选角色界面有写提醒；改这里也要改 charselect.js 那句提醒）
const RIVAL = { cloak: "#8c2f3c", cloakDark: "#5e1f29", skin: "#f1d9b8", hair: "#2a2030", blade: "#ffe2e2", glow: "#ff9aa8" };

/* 木桩：只有血和抗性，没有角色的能力。以前整份照抄你选的角色，潮琳的木桩挨打也会冒水潭（看着像多出第三、第四个，还把你推开），
   尘洛的木桩会自己躲，岩心、高尔德的木桩越打越硬（2026-12-25） */
const dummyChar = (c) => ({ id: "dummy", name: "木桩", style: "swift", colors: c.colors, resist: c.resist, stats: { ...c.stats, hp: 500 } });

export function createArena(canvas, o) {
  settle(); /* 站长刚改的数值：新的一局才换上（联机照房主的，锁着不动） */
  // o.oppChar：对手 / 陪练用的角色（不给就和自己一样）
  // o: { mode: "train"|"bot"|"pvp"|"replay", char, oppChar, myName, oppName, level, conn, host, bottomSpace, trainOpp, onRound, onMatchEnd, onStats, onPrep, replay, onReplayEnd }
  // mode "replay"：放录像（o.replay = 比赛结束时 onMatchEnd 给的 replay），两个角色都像联机对手一样按快照摆，画面、镜头、血条照常画
  const RP = o.mode === "replay" ? o.replay : null;
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, raf = 0, last = 0, alive = true, sendT = 0, paused = false, speed = o.speed || 1, oppIdle = !!o.oppIdle; // speed：训练场动作速度（慢放）
  const world = { ground: 0, width: 0, plats: [], solids: [] };
  const TRAIN = o.mode === "train";
  let cam = 0; // 训练场比屏幕宽，镜头跟着自己走
  // 忍斗：像火影手游的镜头——场地比屏幕宽，镜头盯着两人中间，离得近就拉近，放大招时给特写
  const CINE = !!o.cine;
  // 大场地（人机 / 好友对战）：场地比屏幕宽，镜头跟着两人中间；离远了拉远看到两个人，站一起就拉回来，但不会比原来放得更大
  const WIDE = (!!o.wide || TRAIN) && !CINE, CAM = CINE || WIDE; // 训练场也一样：离木桩远了镜头拉远，两个都看得到
  const BELT = !!o.belt, BD = 250; // 前后深度加大，走位空间更多 // 平面模式：上下是前后，没有跳跃；BD = 场地前后的深度
  /* 忍斗 2 对 2（人机版）：o.duo = { ally: {char, spell}, opp2: {char, spell} }；我 + 人机队友 对 两个人机。回放从录像头里的 duo 认出来 */
  const DUO_LIMIT = 120; /* 2 对 2 每回合最多 120 秒 */
  const SOLO_LIMIT = 600; /* 单挑（含三人组、忍斗 1 对 1、联机）每回合最多 10 分钟，到时间按剩余血量比例判；不想等可以投降 */
  /* 越拖越危险（2026-12-16）：每过 1 分钟，打出的伤害多 50%、闪避冷却多 0.1 秒；第 1 分钟以后两边的墙慢慢往里收，第 8 分钟收到最窄，没地方跑 */
  const RAMP = { dmg: 0.5, dodge: 0.1, shrinkFrom: 60, shrinkTo: 480, minW: 460 };
  const soloMin = () => Math.floor((R.soloT || 0) / 60);
  function soloBounds() { /* 现在能站的范围 [左, 右] */
    const full = world.width, floor = Math.min(full, RAMP.minW);
    const k = Math.max(0, Math.min(1, ((R.soloT || 0) - RAMP.shrinkFrom) / (RAMP.shrinkTo - RAMP.shrinkFrom)));
    const m = ((full - floor) / 2) * k;
    return [20 + m, full - 20 - m];
  }
  const DUO = BELT && (RP ? !!(RP.head && RP.head.duo) : o.mode === "bot" && !!(o.duo && o.duo.ally && o.duo.opp2));
  let cineX = 0, cineZ = 1, cineT = 0, cineF = null, camReady = false, shiftY = 0;
  /* 死亡特写（2026-12-13）：有人被打倒 → 镜头快速拉近到倒下的人，旁边站着的人和背景压暗，只亮着倒下的人，上下黑边；
     倒地动画放完（倒地阶段 2.2 秒）才出局间准备 / 结果，这段时间暂停键和手机按键藏起来，不能退出。
     dc.f = 倒下的人，dc.on = 还在特写，dc.k = 拉近的程度 0～1（按真实时间走：慢动作里也照样“迅速”拉近） */
  const dc = { f: null, on: false, k: 0, t: 0 };
  const DC_IN = 0.35, DC_OUT = 0.5, DC_DARK = 0.72, DC_RP = 2.8; // 拉近用时、拉回用时、压暗程度、回放里特写多久（录像里慢动作已经算在时间里）
  function deathCam(f) { if (TRAIN || !f) return; dc.f = f; dc.on = true; dc.t = 0; o.onDeathCam && o.onDeathCam(true); sfx.deathCam(); }
  function deathCamEnd() { if (!dc.on) return; dc.on = false; o.onDeathCam && o.onDeathCam(false); }
  function deathCamStep(rdt) { dc.k = dc.on ? Math.min(1, dc.k + rdt / DC_IN) : Math.max(0, dc.k - rdt / DC_OUT); if (!dc.on && dc.k <= 0) dc.f = null; }
  const BIG_CD = 10; // 大字播报的冷却（秒）
  /* 联机：我掉了多少、回了多少、哪一种，跟着状态一起发给对面（nu："序号,种类,多少,小字;…"，只留最近 1 秒的），对面照着跳，颜色和我这边一样 */
  const NKEY = { hit: "h", heavy: "y", true: "t", heal: "g", shield: "s" }, NKIND = { h: "hit", y: "heavy", t: "true", g: "heal", s: "shield" };
  let netNums = [], netN = 0, netSeen = -1;
  const packNums = () => { const now = performance.now(); netNums = netNums.filter((q) => now - q[4] < 1000); return netN + "|" + netNums.map((q) => q.slice(0, 4).join(",")).join(";"); };
  function readNums(str) {
    const [top, list] = String(str).split("|"), N = +top || 0; if (netSeen < 0 || N < netSeen) { netSeen = N; return; }
    for (const q of (list || "").split(";")) { const [i, k, n, sm] = q.split(","); if (+i > netSeen && NKIND[k] && +n > 0) fx.num(opp, Math.min(99999, +n), NKIND[k], { small: sm === "1" }); }
    netSeen = N;
  }
  const fx = {
    parts: [], texts: [], shake: 0, stop: 0, slow: 0, flash: 0,
    burst(x, y, col, n = 10, sp = 200) { for (let i = 0; i < n; i++) { const a = rand(0, 7), v = rand(sp * 0.3, sp); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rand(0.3, 0.7), col, r: rand(2, 4) }); } },
    bigT: {}, // 大字播报（技能名、完美闪避、护盾…）：同一种 10 秒内只播一次，不然满屏都是字
    /* 伤害、回血、护盾挡掉的数字：不走下面的大字冷却，每一下都跳（以前重击和真伤算大字，去掉数字以后都是同一种，10 秒只出一次） */
    num(f, n, kind, q = {}) {
      n = Math.round(n); if (!(n > 0)) return;
      const e = foeSide(f)[0], s = e && Math.abs(e.x - f.x) > 4 ? Math.sign(f.x - e.x) : -(f.face || 1); /* 从背对对手的那一侧冒出来，不盖住头上的名字和血条 */
      numText(this.texts, Math.max(26, Math.min(world.width - 26, f.x + s * (n > 20 ? 56 : 46) + rand(-7, 7))), f.y - 70 - rand(0, 8), n, kind, q);
      if (f === me && o.mode === "pvp") { netNums.push([++netN, NKEY[kind] || "h", n, q.small ? 1 : 0, performance.now()]); if (netNums.length > 24) netNums.shift(); }
    },
    text(x, y, t, col = "#fff", big) {
      if (healLabel(t, col)) { const f = ALL.concat().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (f && f.gain > 0) { const v = Math.round(f.gain); f.gain = 0; f.gainNow = false; if (f === me && o.mode === "pvp" && v) netNums.push([++netN, "g", v, 0, performance.now()]); } this.texts.push({ x, y, t, col: NUM.heal, kind: "heal", num: numSize(+(/\d+/.exec(t) || [0])[0]), life: 1, T: 1 }); return; } /* 「缝补 +12」这种：名字和数字在一起，每次都出 */
      if (big && TRAIN && [me, opp].some((f) => f && f.char && f.char.skill && f.char.skill.name === t)) return; /* 训练场：放大招不播大招名，免得挡住看技能打到哪（对战照旧） */
      if (big) { const k = String(t).replace(/[\d.+\-\s]/g, ""), now = performance.now(); if (this.bigT[k] && now - this.bigT[k] < BIG_CD * 1000) return; this.bigT[k] = now; }
      this.texts.push({ x, y, t, col, big, life: 1 });
    },
    slash(x, y, face, col) { this.parts.push({ slash: true, x, y, face, col, life: 0.16 }); },
    kd: 1, km: 0, kt: 0, /* 打中时画面往挨打的方向推一下再弹回（2026-12-19）：方向、力度、过了多久 */
    kickTo(d, m) { if (m >= this.km * Math.exp(-this.kt * 14)) { this.kd = d || 1; this.km = m; this.kt = 0; } }
  };

  function layout() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(320, r.width); H = Math.max(280, r.height);
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    world.ground = H - Math.max(60, H * 0.16, o.bottomSpace || 0); world.width = W;
    if (TRAIN && !CINE) { trainLayout(); return; } // 忍斗的训练场用忍斗的平地
    if (CAM) {
      const L = RP ? RP.head.width : WIDE ? 1800 : BELT ? Math.round(Math.max(W, DUO ? 1000 : 820)) : Math.round(Math.max(W * 2.2, 1600)), C = L / 2, pw = 180; // 忍斗：场地只比屏幕长一些 // 大场地固定 1800 宽：联机两边手机屏幕不一样大，场地要一样
      world.width = L; world.home = C;
      world.plats = BELT ? [] : [{ x: C - 520, w: pw, h: 95 }, { x: C + 520 - pw, w: pw, h: 95 }, { x: C - 120, w: 240, h: 175 }, { x: C - 900, w: pw, h: 130 }, { x: C + 900 - pw, w: pw, h: 130 }];
      if (BELT) { const bs = Math.max(24, Math.min(o.bottomSpace || 0, H - BD - 200)); world.ground = H - bs - BD / 2; } // 平面场地：横屏放不下就往下铺到按键底下（按键是半透明的），竖屏就放在按键上面
      if (!cineX) cineX = C;
      return;
    }
    const pw = Math.max(110, W * 0.18);
    world.plats = [{ x: W * 0.12, w: pw, h: 95 }, { x: W * 0.88 - pw, w: pw, h: 95 }];
    if (W > 560) world.plats.push({ x: W / 2 - pw * 0.6, w: pw * 1.2, h: 175 });
  }
  // 训练场：更长的场地，两头各有台阶通到高台，中间有箱子和矮栅栏
  function trainLayout() {
    const L = Math.round(Math.max(W * 2.4, 1800)), C = L / 2;
    world.width = L;
    world.solids = [
      // 左边台阶：一级 30 高，走上去通到左高台
      { x: C - 820, w: 60, h: 30, kind: "step" }, { x: C - 760, w: 60, h: 60, kind: "step" }, { x: C - 700, w: 60, h: 90, kind: "step" },
      { x: C - 400, w: 14, h: 60, kind: "fence" },   // 矮栅栏：挡路，要跳过去
      { x: C + 260, w: 70, h: 64, kind: "box" },     // 木箱：能站上去
      { x: C + 330, w: 50, h: 34, kind: "box" },
      { x: C + 520, w: 14, h: 60, kind: "fence" },
      // 右边台阶
      { x: C + 760, w: 60, h: 90, kind: "step" }, { x: C + 820, w: 60, h: 60, kind: "step" }, { x: C + 880, w: 60, h: 30, kind: "step" }
    ];
    world.plats = [
      { x: C - 640, w: 200, h: 90 },   // 左高台（接着台阶）
      { x: C - 560, w: 150, h: 175 },  // 左高台上面再一层
      { x: C - 130, w: 260, h: 150 },  // 中间的空中平台
      { x: C + 560, w: 200, h: 90 },   // 右高台（接着台阶）
      { x: C + 610, w: 150, h: 175 }
    ];
    world.home = C; // 木桩的“中间”
    if (!cineX) cineX = C;
  }
  layout();

  // ---------- 角色 ----------
  const leftX = () => TRAIN || CAM ? world.home - (CAM ? 200 : 160) : W * 0.25, rightX = () => TRAIN || CAM ? world.home + (CAM ? 200 : 160) : W * 0.75;
  const meLeft = RP ? RP.head.meLeft : o.mode !== "pvp" || o.host;
  // 三人组模式：o.team = { mode: "kof"（一决死战）| "bo3"（三局两胜）, mine: [{char, spell}×3], theirs: [...] }
  const TEAM = !DUO && o.team && o.team.mine && o.team.mine.length ? o.team : null, KOF = TEAM && TEAM.mode === "kof";
  let ti = 0, oi = 0, lastWin = null; // 双方现在是第几个角色；上一回合谁赢
  const me = new Fighter({ hpMul: ARENA_HP, char: TEAM ? TEAM.mine[0].char : o.char, name: o.myName, x: meLeft ? leftX() : rightX(), face: meLeft ? 1 : -1, world, fx });
  let opp, bot = null;
  const oppCol = (c) => (RP ? RP.head.oppCol : o.mode) === "pvp" ? { ...c.colors, cloak: RIVAL.cloak, cloakDark: RIVAL.cloakDark } : { ...RIVAL }; /* 对手的配色：联机是自己的颜色换红披风，人机整套红 */
  if (o.mode === "train") {
    if (o.trainOpp === "shadow") { opp = new Fighter({ char: o.oppChar || o.char, colors: SHADOW, name: "影子陪练", x: rightX(), face: -1, world, fx }); opp.infinite = true; opp.bot = true; bot = new Bot("easy", { training: true }); }
    else { opp = new Dummy({ char: dummyChar(o.char), name: "木桩", x: world.home, face: -1, world, fx }); }
    me.infinite = true;
  } else if (RP) { /* 回放：对手按录像摆 */
    opp = new Fighter({ hpMul: ARENA_HP, char: o.oppChar || o.char, colors: oppCol(o.oppChar || o.char), name: o.oppName || "对手", x: meLeft ? rightX() : leftX(), face: meLeft ? -1 : 1, world, fx }); opp.remote = true; me.remote = true;
  } else if (o.mode === "bot") {
    opp = new Fighter({ hpMul: ARENA_HP, char: TEAM && TEAM.theirs ? TEAM.theirs[0].char : o.oppChar || o.char, colors: RIVAL, name: o.oppName || "人机", x: rightX(), face: -1, world, fx }); opp.bot = true; bot = new Bot(o.level);
  } else {
    opp = new Fighter({ hpMul: ARENA_HP, char: o.char, colors: RIVAL, name: o.oppName || "对手", x: meLeft ? rightX() : leftX(), face: meLeft ? -1 : 1, world, fx }); opp.remote = true;
  }

  /* 2 对 2：队友（人机，自己的配色、蓝圈）和第二个对手 */
  let ally = null, opp2 = null;
  const brains = [];
  if (DUO) {
    const D2 = RP ? RP.head.duo : o.duo, byId = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
    const aC = RP ? byId(D2.ally.char) : D2.ally.char, bC = RP ? byId(D2.opp2.char) : D2.opp2.char;
    ally = new Fighter({ hpMul: ARENA_HP, char: aC, name: RP ? D2.ally.name : `队友·${aC.name}`, x: leftX() - 70, face: 1, world, fx });
    opp2 = new Fighter({ hpMul: ARENA_HP, char: bC, colors: RP ? oppCol(bC) : { ...RIVAL }, name: RP ? D2.opp2.name : `人机·${bC.name}`, x: rightX() + 70, face: -1, world, fx });
    ally.isAlly = true; opp2.isFoe = true; ally.overhead = true; opp2.overhead = true;
    if (RP) { ally.remote = true; opp2.remote = true; }
    else {
      opp.name = `人机·${opp.char.name}`; ally.bot = true; opp2.bot = true;
      ally.spell = D2.ally.spell || randomSpell(); opp2.spell = D2.opp2.spell || randomSpell();
      brains.push(new DuoBrain(opp, bot), new DuoBrain(opp2, new Bot(o.level)), new DuoBrain(ally, new Bot(o.level)));
      if (o.autoMe) { me.bot = true; brains.push(new DuoBrain(me, new Bot(o.autoMe))); } /* 只给模拟测试用：自己也交给人机 */
    }
  }
  const ALL = DUO ? [me, ally, opp, opp2] : [me, opp]; /* 场上所有人（画、镜头、声音、录像都按这个） */
  const SIDE_A = DUO ? [me, ally] : [me], SIDE_B = DUO ? [opp, opp2] : [opp]; /* 两边：A = 我这边 */
  const sideOf = (f) => (SIDE_A.includes(f) ? SIDE_A : SIDE_B), foeSide = (f) => (SIDE_A.includes(f) ? SIDE_B : SIDE_A);
  const targetsOf = (f) => (DUO ? duoFoes(f, foeSide(f), f._duoT) : foesFor(f, f === me ? opp : me));
  let lastKo = null; /* 2 对 2：最后倒下的人（回合结束的死亡特写给他） */

  if (TEAM) { me.teamIds = TEAM.mine.map((m) => m.char.id + ":" + (m.spell || "")); me.teamIdx = 0; } // 联机时告诉对面我的阵容
  me.overhead = true; opp.overhead = true; // 头顶血条 + 大招百分比（所有竞技场模式）
  me.isMe = true; if (!(o.mode === "train" && o.trainOpp !== "shadow")) opp.isFoe = true; // 自己脚下金圈 + 头顶箭头，对手红圈
  me.spell = TEAM ? TEAM.mine[0].spell : o.spell || null; // 六生相：一局带一个（三人组：每个角色带自己的）
  if (!opp.remote && !(o.mode === "train" && o.trainOpp !== "shadow")) opp.spell = TEAM && TEAM.theirs ? TEAM.theirs[0].spell : o.oppSpell || randomSpell();
  const oppNameBase = o.oppName || "人机";
  const nameOpp = () => { if (TEAM && TEAM.theirs && !opp.remote) opp.name = `${oppNameBase}·${opp.char.name}`; };
  nameOpp();
  if (o.subst) for (const f of ALL) f.subst = true; // 忍斗模式：双方都有替身术
  if (BELT) for (const f of ALL) { // 每个人有自己的“地面”，跟着前后位置变
    f.belt = { base: world, D: BD }; f.z = BD / 2; f.vz = 0;
    f.world = { ground: world.ground, width: world.width, plats: [], solids: [] }; f.y = world.ground;
  }
  /* 2 对 2 站位：两边各一前一后（前后错开，不挤在一条线上），队友站在自己身后一点 */
  function duoPlace() {
    for (const [f, x, face, zk] of [[me, leftX(), 1, 0.3], [ally, leftX() - 70, 1, 0.72], [opp, rightX(), -1, 0.3], [opp2, rightX() + 70, -1, 0.72]]) {
      f.reset(x, face); f.z = BD * zk; f.vz = 0; if (f.remote) f.tz0 = f.z; f.world.ground = world.ground + f.z - BD / 2; f.y = f.world.ground; f.ty = f.y; f._duoT = null; f._wasKo = false;
    }
    lastKo = null;
  }
  if (DUO && !RP) duoPlace();

  // ---------- 回合 ----------
  const R = { round: 1, mine: 0, theirs: 0, phase: "intro", timer: 1.6, msg: "第 1 回合", sub: "", over: false }; // sub：大字下面的一行（局间倒计时的秒数）
  const PREP = 3; /* 局间准备：倒地动画放完后倒数 3 秒再开下一回合，这时可以投降 / 退出；输的人这 3 秒一直躺在地上 */
  const VS_T = 3.5; /* 开场「匹配成功」界面：显示双方角色、出场顺序、六生相，停几秒再报第 1 回合 */
  const VS_ON = !RP && o.mode !== "train";
  let gotOpp = o.mode !== "pvp";
  let netMs = null, pingAt = 0, loopAt = performance.now();
  let lastNetAt = performance.now(); /* 联机：收到对面第一份状态以前不知道对面带了谁 */
  const startVs = () => { if (VS_ON) { R.phase = "vs"; R.timer = VS_T; R.sub = ""; } };
  startVs();
  if (TEAM) R.msg = `${me.char.name} 对 ${opp.char.name}`;
  const stats = { total: 0, combo: 0, comboT: 0, best: 0, log: [] };
  let dummyIdle = 0;

  // 训练场统计；联机时把打中对手的信息发过去
  me.onHit = (t, info) => {
    if (t.minion && t.owner === me) return t.receive(info); /* 凯里：自己倒戈的手下，在自己这边算 */
    if (t.minion && o.mode === "pvp") { /* 联机：打到对面凯里的手下，告诉对面是哪一个，由对面算 */
      o.conn.sendEvent({ k: "mhit", id: t.id, info, r: R.round });
      fx.burst(t.x, t.y - 30, "#ff8a9a", 5, 160); sfx.hit(false, "kairi"); return "hit";
    }
    if (o.mode === "pvp") {
      if (info.gift) { o.conn.sendEvent({ k: "hit", info }); return "gift"; } /* 捡到洛因的钱：对面自己回血，这边不放挨打的画面 */
      o.conn.sendEvent({ k:"hit",info,...(info.tideCharge ? {tideCharge:info.tideCharge,r:R.round} : {}) });
      if (!(t.inv > 0) && t.st !== "dodge" && !(t.constT > 0)) t.hitVisual(info, info.cc !== false && !(t.armorT > 0)); /* 联机：对面挨打在对面那边算；这边看着打中了就先放完整的打中效果（停顿、火花、震屏、闪白、声音），不等网络（2026-12-19） */
      else { fx.burst(t.x, t.y - 45, "#ff8a9a", 6, 180); fx.stop = 0.04; sfx.hit(info.heavy, t.char.id); } /* 这边看着对面在闪 / 无敌：只放一点点（多半没打中） */ return;
    }
    const r = t.receive(info);
    if (r === "hit" && o.mode === "train") {
      dummyIdle = 0;
      const d = t.lastTaken ?? info.dmg; /* 按木桩实际扣的血算（扣过减伤），和头上跳的数字一样（2026-12-19） */
      stats.total += d; stats.combo += d; stats.comboT = 1.2; stats.best = Math.max(stats.best, stats.combo);
      stats.log.push([performance.now(), d]); o.onStats && o.onStats(statView());
    }
    return r;
  };
  if (o.mode === "pvp") me.onTurn = () => o.conn.sendEvent({ k: "turn", r: R.round }); /* 费尔·倒戈 */
  if (o.mode==="pvp") me.onTidePlunge = (x,y,z) => {
    o.conn.sendEvent({k:"tidePlunge",r:R.round,x,height:world.ground-y,z});
  };
  function statView() {
    const now = performance.now(); stats.log = stats.log.filter(([t]) => now - t < 5000);
    const dps = Math.round(stats.log.reduce((a, [, d]) => a + d, 0) / 5);
    return { total: stats.total, combo: stats.combo, best: stats.best, dps };
  }

  // 三人组换人：换角色、换六生相；大招充能继承上一位；一决死战里赢的人血量保持
  function teamSwap(f, list, idx, won, colors) {
    const keep = { hp: f.hp, en: f.en }, next = list[Math.min(idx, list.length - 1)];
    if (next.char.id !== f.char.id) f.setChar(next.char, colors);
    f.spell = next.spell;
    f.reset(f === me ? (meLeft ? leftX() : rightX()) : (meLeft ? rightX() : leftX()), f === me ? (meLeft ? 1 : -1) : (meLeft ? -1 : 1));
    f.en = Math.min(f.enMax, keep.en);
    if (KOF && won) f.hp = Math.max(1, Math.min(f.max, keep.hp));
  }
  function resetRound(fresh) {
    if (DUO) { for (const b of brains) b.reset(); duoPlace(); R.duoT = 0; R.phase = "intro"; R.timer = 1.4; R.msg = `第 ${R.round} 回合`; return; }
    bot?.reset(); R.soloT = 0; R.timeSent = false; for (const f of [me, opp]) { f.ramp = 1; f.dodgeAdd = 0; }
    if (TEAM && !fresh) {
      const prevMe = me.char.id;
      teamSwap(me, TEAM.mine, ti, lastWin === "me");
      if (!opp.remote && TEAM.theirs) { teamSwap(opp, TEAM.theirs, oi, lastWin === "opp", { ...RIVAL }); nameOpp(); }
      else if (opp.remote) { opp.st = "idle"; }
      if (me.char.id !== prevMe) o.onSwap && o.onSwap(me.char, me.spell);
    } else if (TEAM && fresh) {
      ti = 0; oi = 0; lastWin = null; me.teamIdx = 0;
      if (me.char.id !== TEAM.mine[0].char.id) me.setChar(TEAM.mine[0].char); me.spell = TEAM.mine[0].spell;
      if (!opp.remote && TEAM.theirs) { if (opp.char.id !== TEAM.theirs[0].char.id) opp.setChar(TEAM.theirs[0].char, { ...RIVAL }); opp.spell = TEAM.theirs[0].spell; nameOpp(); }
      me.reset(meLeft ? leftX() : rightX(), meLeft ? 1 : -1);
      if (!opp.remote) opp.reset(meLeft ? rightX() : leftX(), meLeft ? -1 : 1); else { opp.hp = opp.max; opp.st = "idle"; }
      o.onSwap && o.onSwap(me.char, me.spell);
    } else {
    me.reset(meLeft ? leftX() : rightX(), meLeft ? 1 : -1);
    if (!opp.remote) opp.reset(meLeft ? rightX() : leftX(), meLeft ? -1 : 1);
    else { opp.hp = opp.max; opp.st = "idle"; }
    }
    if (BELT) for (const f of [me, opp]) { f.z = BD / 2; f.vz = 0; f.world.ground = world.ground; f.y = world.ground; }
    for (const f of [me, opp]) clearHp(f); /* 换人、回满血不算回血 */
    R.phase = "intro"; R.timer = 1.4; R.msg = TEAM ? `${me.char.name} 对 ${opp.char.name}` : `第 ${R.round} 回合`;
  }
  /* 单挑时间到：比剩余血量比例，一样多算我赢（和 2 对 2 一样）。联机只由房主判，把结果发给对面，免得两边算出来不一样 */
  const hpRate = (f) => Math.max(0, f.hp) / f.max;
  /* 时间到：输的人直接倒下，放倒地动画和死亡特写（不走第二条命、归潮、锁血） */
  function timeKo(f) { if (!f || f.ko || f.remote) return; f.hp = 0; clearHp(f); f.st = "ko"; f.t = 0; f.vx = 0; fx.slow = 1; fx.shake = Math.max(fx.shake || 0, 12); }
  function timeText() { fx.text((me.x + opp.x) / 2, world.ground - 170, "时间到", "#f2ecff", true); }
  function soloTimeUp() {
    if (o.mode === "pvp") {
      if (!o.host) return; /* 客人等房主的 "time" 事件 */
      R.timeSent = true; timeText();
      const w = hpRate(me) >= hpRate(opp);
      if (w) o.conn.sendEvent({ k: "time", r: R.round, w: true }); /* 我赢：等对面回 "ko"（带上它三人组还有没有人） */
      else { o.conn.sendEvent({ k: "time", r: R.round, w: false, out: KOF ? ti + 1 >= TEAM.mine.length : false }); timeKo(me); endRound(false); }
      return;
    }
    R.timeSent = true; timeText();
    const win = hpRate(me) >= hpRate(opp); timeKo(win ? opp : me);
    endRound(win);
  }
  const NEED = KOF ? 3 : 2; // 一决死战：把对面三个都打倒；三局两胜：赢两回合
  function endRound(iWon, oppOut) {
    if (R.phase !== "fight") return;
    R.phase = "ko"; R.timer = 2.2;
    if (iWon) R.mine++; else R.theirs++;
    lastWin = iWon ? "me" : "opp";
    if (TEAM) { if (iWon) oi++; else ti++; me.teamIdx = ti; } // 输的一方换下一位（三局两胜里最后一位就一直打）
    let over;
    if (KOF) over = iWon ? (opp.remote ? !!oppOut : oi >= (TEAM.theirs ? TEAM.theirs.length : 3)) : ti >= TEAM.mine.length;
    else over = R.mine >= 2 || R.theirs >= 2;
    R.msg = over ? (iWon ? "胜！" : "败") : TEAM ? (iWon ? "击倒！" : "倒下了") : (iWon ? "胜！" : "败");
    o.onRound && o.onRound({ ...R });
    if (over) { R.over = true; R.win = iWon; } /* 结果等倒地特写放完（倒地阶段结束）再出，见 update 的 "ko" */
    deathCam(DUO && lastKo ? lastKo : iWon ? opp : me);
  }
  // 比赛结束（打完 / 投降 / 退出）：停止录像，告诉页面结果、双方用的角色和录像
  const idsOf = (L) => L.map((m) => m.char.id);
  function heroes() {
    if (DUO) return { me: [me.char.id, ally.char.id], opp: [opp.char.id, opp2.char.id] };
    if (!TEAM) return { me: [me.char.id], opp: [opp.char.id] };
    const th = TEAM.theirs ? idsOf(TEAM.theirs) : (opp.teamIds || []).map((s) => String(s).split(":")[0]).filter(Boolean);
    return { me: idsOf(TEAM.mine), opp: th.length ? th : [opp.char.id] };
  }
  let matchDone = false;
  function endMatch(res) {
    if (matchDone) return; matchDone = true;
    if (rec) rec.stop = true;
    o.onMatchEnd && o.onMatchEnd({ ...res, mine: R.mine, theirs: R.theirs, heroes: heroes(), replay: replayData() });
  }
  // 投降 / 退出：直接判负；联机把结果发给对面，对面判胜。iWon = 对面投降 / 退出了
  function quit(how, iWon) {
    if (R.over || RP || o.mode === "train") return null;
    R.over = true; R.phase = "ko"; R.timer = 99; R.sub = ""; deathCamEnd();
    R.msg = iWon ? (how === "left" ? "对手掉线" : how === "exit" ? "对手退出" : "对手投降") : how === "offline" ? "掉线" : how === "exit" ? "退出" : "投降";
    announce();
    o.onPrep && o.onPrep(false);
    let sent = null;
    if (!iWon && o.mode === "pvp") { try { sent = o.conn.sendEvent({ k: "surrender", how, r: R.round }); } catch (_) {} }
    endMatch({ win: iWon, how: iWon ? "opp-" + how : how });
    return sent;
  }

  function gone(how, iWon) {
    if (RP || matchDone) return matchDone;
    if (R.over) { deathCamEnd(); endMatch({ win: !!R.win }); return true; }
    if (R.phase === "vs" || !gotOpp) return false;
    quit(how, iWon); return true;
  }

  // ---------- 录像（回放用）：每秒 15 张双方快照 + 回合信息 + 新出来的特效 ----------
  // 一帧 = [时间, 我的快照, 对面快照, [我赢几回合, 对面赢几回合, 大字, 小字, 我第几个角色, 对面第几个角色, 对面名字], [震屏, 闪白], 新粒子, 新飘字]
  // 快照用 Fighter.snap()（和联机发的一样），只存值，键名放在 head.keys 里
  const REC_ON = o.mode === "bot" || o.mode === "pvp", REC_FPS = 15, REC_MAX = 900; // 最多录 15 分钟
  let rec = null;
  const recStart = () => { rec = REC_ON ? { t: 0, next: 0, frames: [], keys: null, np: [], nt: [], stop: false } : null; };
  const r1 = (v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v);
  const packPart = (q) => { const c = {}; for (const k in q) if (k !== "_r") c[k] = r1(q[k]); return c; };
  function recTick(rdt) {
    if (!rec || rec.stop) return;
    rec.t += rdt;
    for (const q of fx.parts) if (!q._r) { q._r = 1; rec.np.push(packPart(q)); } // 特效每帧都收（等到下一张快照就没了）
    for (const q of fx.texts) if (!q._r) { q._r = 1; rec.nt.push(q.num ? [Math.round(q.x), Math.round(q.y), q.t, q.col, 0, q.num] : [Math.round(q.x), Math.round(q.y), q.t, q.col, q.big ? 1 : 0]); }
    if (rec.t < rec.next) return;
    if (rec.t > REC_MAX) { rec.stop = true; return; }
    rec.next = rec.t + 1 / REC_FPS;
    const sa = me.snap(), sb = opp.snap();
    if (!rec.keys) rec.keys = Object.keys(sa);
    const F = [+rec.t.toFixed(3), rec.keys.map((k) => sa[k]), rec.keys.map((k) => sb[k]), [R.mine, R.theirs, R.msg, R.sub || "", ti, oi, opp.name], [r1(fx.shake), r1(fx.flash)], rec.np, rec.nt];
    if (DUO) { const sc = ally.snap(), sd = opp2.snap(); F.push([rec.keys.map((k) => sc[k]), rec.keys.map((k) => sd[k])]); } /* 2 对 2：第 8 项是队友和第二个对手 */
    rec.frames.push(F);
    rec.np = []; rec.nt = [];
  }
  function replayData() {
    if (!rec || !rec.frames.length) return null;
    return { v: 1, head: { ground: Math.round(world.ground), width: world.width, meLeft, wide: !!o.wide, cine: CINE, belt: BELT, oppCol: o.mode, need: NEED, keys: rec.keys,
      team: TEAM ? { mode: TEAM.mode, mine: idsOf(TEAM.mine), theirs: TEAM.theirs ? idsOf(TEAM.theirs) : null } : null,
      me: { name: me.name, char: me.char.id }, opp: { name: opp.name, char: opp.char.id },
      duo: DUO ? { ally: { name: ally.name, char: ally.char.id }, opp2: { name: opp2.name, char: opp2.char.id } } : null }, frames: rec.frames };
  }
  recStart();

  // ---------- 放录像 ----------
  const RF = RP ? RP.frames : null, RK = RP ? RP.head.keys : null, rpEnd = RF && RF.length ? RF[RF.length - 1][0] : 0;
  let rpT = 0, rpI = -1, rpDone = false;
  function rpSnap(f, arr, isOpp, jump) {
    const s = {}, dy = world.ground - RP.head.ground; RK.forEach((k, i) => { s[k] = arr[i]; });
    s.y += dy; if (s.w) s.w = s.w.map(([x,y,...rest]) => [x,y+dy,...rest]); if (s.afx) s.afx = s.afx.map(([x,y,...rest]) => [x,y+dy,...rest]); if (s.wl) s.wl = s.wl.map((w) => [w[0], w[1] + dy, w[2], w[3]]); /* 录的时候屏幕高度不一样：地面对齐 */
    if (s.c && s.c !== f.char.id) { const c = CHARACTERS.find((x) => x.id === s.c); if (c) f.setChar(c, isOpp ? oppCol(c) : undefined); }
    if (jump) f.st = null; /* 拖进度条：动作从录下来的时间接着放，位置直接跳过去 */
    f.load(s);
    if (jump) { f.x = f.tx; f.y = f.ty; }
  }
  function rpFx(F) {
    const dy = world.ground - RP.head.ground;
    for (const q of F[5] || []) fx.parts.push({ ...q, y: q.y + dy });
    for (const [x, y, t, col, big, num] of F[6] || []) fx.texts.push({ x, y: y + dy, t, col, big: !!big, num: num || 0, life: 1, T: 1 });
  }
  function rpApply(i, jump) {
    const F = RF[i]; if (!F) return;
    rpSnap(me, F[1], false, jump); rpSnap(opp, F[2], true, jump);
    if (DUO && F[7]) { rpSnap(ally, F[7][0], false, jump); rpSnap(opp2, F[7][1], true, jump); }
    const r = F[3]; R.mine = r[0]; R.theirs = r[1]; R.msg = r[2]; R.sub = r[3]; ti = r[4]; oi = r[5]; if (r[6]) opp.name = r[6];
    fx.shake = F[4][0] || 0; fx.flash = F[4][1] || 0;
  }
  function rpStep(dt) {
    rpT += dt; let i = rpI;
    while (i + 1 < RF.length && RF[i + 1][0] <= rpT) { i++; rpFx(RF[i]); }
    if (i !== rpI) { rpApply(i, false); rpI = i; }
    if (rpT >= rpEnd && !rpDone) { rpDone = true; o.onReplayEnd && o.onReplayEnd(); }
  }
  function rpSeek(t) {
    rpT = Math.max(0, Math.min(rpEnd, t)); rpDone = rpT >= rpEnd;
    let i = 0; while (i + 1 < RF.length && RF[i + 1][0] <= rpT) i++;
    fx.parts = []; fx.texts = []; rpI = i; rpApply(i, true);
    deathCamEnd(); dc.k = 0; dc.f = null; for (const f of ALL) f._dcWas = f.ko; /* 拖进度条：特写取消，拖到躺着的地方不重新放 */
    sfx.hush(0.3); /* 拖进度条：一下跳过去的动作不出声 */
  }

  // ---------- 联机 ----------
  if (o.mode === "pvp") {
    let toldOld = false;
    o.conn.onState((s) => {
      if (!s.tv && !toldOld) { toldOld = true; toast("对面的网页还是旧版，两边的数值可能不一样，让对方刷新一下"); } /* 旧网页不认识站长改的数值 */
      if (s.c && s.c !== opp.char.id) { const c = CHARACTERS.find((x) => x.id === s.c); if (c) opp.setChar(c, { ...c.colors, cloak: RIVAL.cloak, cloakDark: RIVAL.cloakDark }); }
      { const sk = typeof s.sk === "string" ? s.sk : "classic"; const tn = typeof s.tn === "string" ? s.tn : null; if (opp.char._skin !== sk || (opp.char._tint || null) !== tn) opp.char = { ...opp.char, _skin: sk, _tint: tn }; } /* 对面用的皮肤照对面发来的画（对面解锁了什么就是什么），不用我自己选的 */
      lastNetAt = performance.now(); /* 掉线检测：最后一次收到对面状态 */
      const hp0 = opp.hp;
      opp.load(s); clearHp(opp);
      if (typeof s.nu === "string") readNums(s.nu); /* 联机：对面掉血、回血、护盾被打，我这边也跳一样的数字（伤害是对面那边算的） */
      else if (gotOpp && R.phase === "fight" && hp0 - opp.hp >= 1) fx.num(opp, hp0 - opp.hp, "hit"); /* 对面还开着旧版网页，没发 nu：只知道掉了多少 */
      gotOpp = true;
    });
    o.conn.onEvent((e) => {
      if (e.k === "ping") { o.conn.sendEvent({ k: "pong", t: e.t }); return; } /* 量延迟：对面发来的时间原样还回去 */
      if (e.k === "pong") { const ms = performance.now() - e.t; if (ms >= 0 && ms < 20000) netMs = netMs == null ? ms : netMs * 0.6 + ms * 0.4; return; }
      if (e.k === "hit" && R.phase === "fight") {
        const hit = me.receive(e.info);
        if (e.tideCharge && e.r === R.round && hit === "hit") o.conn.sendEvent({k:"tideHit",r:R.round,charge:e.tideCharge});
        if (e.info && e.info.grab && me.weakNew) { me.weakNew = false; o.conn.sendEvent({ k: "grabHit", r: R.round }); } /* 被尘洛拆解抓中：告诉对面，他那边加偷伤 */
      } else if (e.k === "tideHit" && me.char.tide && !me.ko && e.r === R.round && R.phase === "fight") {
        if (e.charge === "line") me.gainEn(me.char.energy.line);
        if (e.charge === "basic") me.gainEn(me.enFor(false));
      }
      else if (e.k==="tidePlunge" && R.phase==="fight" && e.r===R.round && me.char.tide &&
          [e.x,e.height,e.z].every(Number.isFinite)) {
        me.clearTidePools(e.x,world.ground-e.height,e.z);
      }
      else if (e.k === "mhit" && e.r === R.round && R.phase === "fight") { const m = (me.minions || []).concat(me.shade || []).find((q) => q.id === e.id && !q.ko); if (m && e.info) m.receive(e.info); } /* 对面打到了我的分灵手下、我借来的影子 */
      else if (e.k === "turn" && e.r === R.round && R.phase === "fight") { for (const m of me.minions || []) if (!m.ko && !m.traitor) { m.traitor = true; m.hits = 0; fx.text(m.x, m.y - 80, "倒戈", "#ff6b6b", true); } } /* 对面的费尔放了倒戈：我的手下反过来打我 */
      else if (e.k === "grabHit" && e.r === R.round && R.phase === "fight" && me.char.analyze && !me.ko) me.gainSteal();
      else if (e.k === "ko") { if (e.r === R.round) endRound(true, e.out); }
      else if (e.k === "time" && e.r === R.round && R.phase === "fight") { /* 单挑时间到（房主判的） */
        timeText();
        if (e.w) { R.timeSent = true; o.conn.sendEvent({ k: "ko", r: R.round, out: KOF ? ti + 1 >= TEAM.mine.length : false }); timeKo(me); endRound(false); } /* 房主血多：我算输，走和被打倒一样的路 */
        else endRound(true, e.out); /* 房主血少：我赢 */
      }
      else if (e.k === "rematch") { o.onRematch && o.onRematch(); }
      else if (e.k === "surrender") { quit(e.how || "surrender", true); } /* 对面投降 / 退出：我赢 */
    });
  }

  // ---------- 循环 ----------
  function update(dt) {
    if (RP) {
      rpStep(dt); for (const f of ALL) { f.update(dt, targetsOf(f)); watchFighter(f, "replay"); }
      for (const f of ALL) { if (f.ko && !f._dcWas && sideOf(f).every((x) => x.ko)) deathCam(f); f._dcWas = f.ko; } /* 回放：看到有人倒下也放特写（2 对 2 要一边两个都倒下） */
      if (dc.on && (dc.t += dt) >= DC_RP) deathCamEnd();
      camUpdate(dt); fxUpdate(dt); announce(); return;
    }
    if (R.phase === "vs") { /* 匹配成功界面停完：报第 1 回合（三人组报谁对谁） */
      R.timer -= dt; if (R.timer <= 0) { R.phase = "intro"; R.timer = 1.6; R.msg = TEAM ? `${me.char.name} 对 ${opp.char.name}` : `第 ${R.round} 回合`; }
    }
    if (R.phase === "intro") {
      R.timer -= dt; if (R.timer <= 0.5 && R.msg !== "开始！") R.msg = "开始！";
      if (R.timer <= 0) { R.phase = "fight"; R.msg = ""; }
    }
    const fighting = R.phase === "fight" || o.mode === "train";
    if (!fighting) { me.input.left = me.input.right = false; }
    if (o.infSkill && me.st !== "aim" && me.st !== "skill") me.en = me.enMax; // 训练场：无限技能
    if (o.infSkill) { me.spellCd = 0; me.burrowCd = 0; } // 无限大招保留西蒙跳步位移和击退各自的 5 秒冷却
    if (DUO) duoStep(dt, fighting);
    else {
    if (bot && fighting && !oppIdle) bot.think(dt, opp, me); /* 训练场：陪练可以设成不动，站着给你看 */
    me.update(dt, foesFor(me, opp)); /* 目标：对手 + 对手的分灵手下 + 自己倒戈的手下（凯里） */
    opp.update(dt, foesFor(opp, me));
    watchFighter(me); watchFighter(opp, opp.remote ? "net" : "local"); /* 声音：闪避、跳、大招、倒地…（联机对手按快照的变化放） */
    }
    if (TRAIN && o.trainOpp !== "shadow") { // 木桩 3 秒没挨打、又不在中间，就传回中间
      dummyIdle += dt;
      if (dummyIdle > 3 && (Math.abs(opp.x - world.home) > 30 || !opp.ground)) {
        fx.burst(opp.x, opp.y - 45, "#c7a27a", 14, 180);
        Object.assign(opp, { x: world.home, y: world.ground, vx: 0, vy: 0, ground: true, st: "idle", t: 0 });
        if (BELT) { opp.z = BD / 2; opp.vz = 0; opp.world.ground = world.ground; }
        fx.burst(opp.x, opp.y - 45, "#f3d27a", 18, 200); dummyIdle = 0;
      }
    }
    for (const f of ALL) if (!f.remote) owed(f, dt, (n, k, q) => fx.num(f, n, k, q)); /* 掉了血、回了血但没跳过数字的（吸血、斩杀、复活、遁地回血……），这里补上 */
    camUpdate(dt);
    if (o.mode === "train") { stats.comboT -= dt; if (stats.comboT <= 0 && stats.combo) { stats.combo = 0; o.onStats && o.onStats(statView()); } }
    else if (R.phase === "fight" && DUO) { /* 2 对 2：一边两个人都倒下才算这回合输 */
      R.duoT = (R.duoT || 0) + dt;
      if (SIDE_A.every((f) => f.ko)) endRound(false);
      else if (SIDE_B.every((f) => f.ko)) endRound(true);
      else if (R.duoT >= DUO_LIMIT) { /* 时间到：按两边剩下的血量比例判（免得两个人机岩心互相恒定，一直打不完） */
        const hpOf = (S) => S.reduce((a, f) => a + Math.max(0, f.hp), 0) / S.reduce((a, f) => a + f.max, 0);
        const a = hpOf(SIDE_A), b = hpOf(SIDE_B);
        fx.text(ALL.reduce((q, f) => q + f.x, 0) / ALL.length, world.ground - 170, "时间到", "#f2ecff", true);
        for (const f of (a >= b ? SIDE_B : SIDE_A)) if (!f.ko) { timeKo(f); lastKo = f; } /* 输的那边还站着的人倒下 */
        endRound(a >= b);
      }
    }
    else if (R.phase === "fight") {
      const m0 = soloMin(); R.soloT = (R.soloT || 0) + dt; const mn = soloMin();
      for (const f of [me, opp]) { f.ramp = 1 + RAMP.dmg * mn; f.dodgeAdd = RAMP.dodge * mn; }
      if (mn > m0) fx.text((me.x + opp.x) / 2, world.ground - 190, `第 ${mn + 1} 分钟 · 伤害 ×${(1 + RAMP.dmg * mn).toFixed(1)}`, "#ffb38a", true);
      if (R.soloT > RAMP.shrinkFrom) { const [lo, hi] = soloBounds(); for (const f of [me, opp]) if (!f.remote && !f.ko) f.x = Math.max(lo, Math.min(hi, f.x)); } /* 墙往里收：把人推进来 */
      if (!me.ko && !opp.ko && R.soloT >= SOLO_LIMIT && !R.timeSent) soloTimeUp();
      if (me.ko) { if (o.mode === "pvp") o.conn.sendEvent({ k: "ko", r: R.round, out: KOF ? ti + 1 >= TEAM.mine.length : false }); endRound(false); }
      else if (opp.ko && o.mode === "bot") endRound(true);
    } else if (R.phase === "ko") {
      R.timer -= dt;
      if (R.timer <= 0) deathCamEnd();
      if (R.timer <= 0 && R.over) endMatch({ win: !!R.win });
      if (R.timer <= 0 && !R.over) { R.phase = "prep"; R.timer = PREP; R.sub = String(PREP); o.onPrep && o.onPrep(true); } /* 倒地放完：倒数 3 秒；这 3 秒里输的人一直躺在原地（停在倒地最后一帧），赢的人站着，先不换人 */
    } else if (R.phase === "prep") {
      R.timer -= dt; R.sub = String(Math.max(1, Math.ceil(R.timer)));
      if (R.timer <= 0) { R.round++; resetRound(); R.timer = 1; R.sub = ""; o.onPrep && o.onPrep(false); } /* 3 秒到：这时才收起尸体、换下一个角色、两人回到起点，报一下谁对谁再开始 */
    }
    loopAt = performance.now();
    if (o.mode === "pvp" && performance.now() - pingAt > 2000) { pingAt = performance.now(); try { o.conn.sendEvent({ k: "ping", t: +pingAt.toFixed(1) }); } catch (_) {} } /* 两秒量一次延迟 */
    if (o.mode === "pvp") { sendT -= dt; if (sendT <= 0) { sendT = 1 / 30; o.conn.sendState({ ...me.snap(), sk: skinOf(me.char), tn: tintOf(me.char), nu: packNums(), tv: 1 }); } }
    fxUpdate(dt); announce();
  }
  /* 2 对 2 每帧：三个人机先想（挑目标、配合），再按“自己盯着的人排第一”的目标列表更新四个人 */
  function duoStep(dt, fighting) {
    if (!o.autoMe) me._duoT = nearestFoe(me, SIDE_B);
    if (fighting) for (const b of brains) b.think(dt, sideOf(b.f), foeSide(b.f));
    else for (const b of brains) { const f = b.f; f.press("left", false); f.press("right", false); f.input.up = f.input.down = false; }
    for (const f of ALL) { f._mates = sideOf(f); f.update(dt, targetsOf(f)); } /* _mates：高尔德盾墙护队友要用 */
    for (const f of ALL) {
      watchFighter(f);
      if (f.ko && !f._wasKo) { /* 有人先倒下：这回合还没完，飘个字、慢一下，不放死亡特写（特写留给最后一个） */
        lastKo = f;
        if (R.phase === "fight" && !sideOf(f).every((x) => x.ko)) { fx.text(f.x, f.y - 120, f === me ? "你倒下了" : `${f.char.name} 倒下`, SIDE_A.includes(f) ? "#ff9aa8" : "#f3d27a"); fx.slow = Math.max(fx.slow, 0.35); }
      }
      f._wasKo = f.ko;
    }
  }
  // 回合播报的声音：看大字 / 倒计时的变化（回放里大字也是录下来的，一样能响）
  const ann = { msg: "", sub: "", phase: "" };
  function announce() { /* 播报的声音：跟着屏幕上的大字走（回放里没有阶段，只看字） */
    if (R.phase !== ann.phase) { if (R.phase === "vs") sfx.vs(); else if (R.phase === "intro") sfx.round(); }
    if (R.msg !== ann.msg && R.msg && R.phase !== "vs") {
      const m = R.msg, end = RP ? rpT > rpEnd - 6 : R.over; /* 回放：最后几秒的胜负才算整场的 */
      if (m === "开始！") sfx.go();
      else if (RP && (/^第 \d+ 回合$/.test(m) || / 对 /.test(m))) sfx.round();
      else if (m === "胜！") end ? sfx.win() : sfx.roundWin();
      else if (m === "败") end ? sfx.lose() : sfx.roundLose();
      else if (m === "击倒！") sfx.roundWin();
      else if (m === "倒下了") sfx.roundLose();
      else if (/^对手(投降|退出|掉线)$/.test(m)) sfx.win();
      else if (m === "投降" || m === "退出" || m === "掉线") sfx.lose();
    }
    if (R.sub !== ann.sub && /^\d$/.test(R.sub || "")) sfx.count();
    ann.msg = R.msg; ann.sub = R.sub; ann.phase = R.phase;
  }
  function camUpdate(dt) {
    const spot = me.char.joy && me.joy && me.joy.aim && me.joy.aim.to; /* 喜灵瞄大招：落点也要在画面里 */
    if (TRAIN && !CINE) { let want = me.x - W / 2; if (spot) { const m = Math.min(180, W * 0.32); want = Math.max(spot.x - W + m, Math.min(spot.x - m, want)); } want = Math.max(0, Math.min(world.width - W, want)); cam += (want - cam) * Math.min(1, dt * 8); }
    if (CAM) {
      if (CINE && !TRAIN && !dc.on) for (const f of ALL) { if (f._en != null && f._en - f.en >= 99) { cineT = 0.75; cineF = f; fx.slow = Math.max(fx.slow, 0.3); } f._en = f.en; } // 有人放大招：特写（忍斗训练场不拉近、不慢放，看得清技能打到哪）
      cineT -= dt;
      let tx, tz;
      if (cineT > 0 && cineF) { tx = cineF.x; tz = 1.75; }
      else {
        const cs = DUO ? (ALL.some((f) => !f.ko) ? ALL.filter((f) => !f.ko) : ALL) : [me, opp], xs = cs.map((f) => f.x); if (spot) xs.push(spot.x); /* 2 对 2：镜头看还站着的人 */
        const dist = Math.max(...xs) - Math.min(...xs), up = world.ground - Math.min(...cs.map((f) => f.y));
        tx = (Math.max(...xs) + Math.min(...xs)) / 2;
        tz = WIDE ? Math.max(0.42, Math.min(1, W * 0.8 / (dist + 220), (world.ground - 20) / (up + 150))) // 大场地：最多拉回原来的大小（1 倍）
                  : BELT ? Math.max(0.6, Math.min(1.45, W * 0.72 / (dist + 260), (world.ground - 60) / (BD / 2 + 110))) // 忍斗：拉近时最里面那排也要在屏幕里
                  : Math.max(0.8, Math.min(1.45, W * 0.72 / (dist + 260), (world.ground - 20) / (up + 150)));
      }
      if (!camReady) { cineZ = tz; } // 第一帧直接对好，不要一进来镜头晃一下
      cineZ += (tz - cineZ) * Math.min(1, dt * (cineT > 0 ? 9 : 4));
      const half = W / (2 * cineZ), clampX = (v) => half * 2 >= world.width ? world.width / 2 : Math.max(half, Math.min(world.width - half, v)); // 场地比屏幕还窄时就对准中间
      tx = clampX(tx);
      if (!camReady) { cineX = tx; camReady = true; }
      cineX += (tx - cineX) * Math.min(1, dt * 6);
      cineX = clampX(cineX);
    }
  }
  function fxUpdate(dt) {
    for (const q of fx.parts) { if (!q.slash && !q.ghost && !q.spark && !q.ring && !q.log && !q.crack) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt; } q.life -= dt; }
    fx.parts = fx.parts.filter((q) => q.life > 0);
    for (const t of fx.texts) { t.y -= 40 * dt; t.life -= dt; }
    fx.texts = fx.texts.filter((t) => t.life > 0);
  }

  function drawBG() {
    const sceneTime=performance.now()/1000;
    const backLine=world.ground-(BELT?BD/2+4:0);
    vista(ctx,W,H,backLine,BELT?1:0,sceneTime,CAM?cineX:cam);
    ctx.save();
    if (dc.f && dc.k > 0) { /* 死亡特写：在原来的镜头外面再套一层，把倒下的人（身子中间）放大移到屏幕中间偏下；拉近的倍数按对数走，看着是匀速推进 */
      const f = dc.f, e = 1 - Math.pow(1 - dc.k, 3), bz = CAM ? cineZ : 1, wx = f.x, wy = f.y - 28;
      const px = CAM ? W / 2 + (wx - cineX) * bz : wx - cam, py = CAM ? world.ground + (wy - world.ground) * bz : wy;
      const DZ = Math.max(bz, 1.35, Math.min(2.3, W * 0.55 / 130, H * 0.45 / 90)), m = Math.pow(DZ / bz, e); // 最后的放大倍数：竖屏约 1.6，横屏约 1.8
      ctx.translate(px + (W / 2 - px) * e, py + (H * 0.6 - py) * e); ctx.scale(m, m); ctx.translate(-px, -py);
    }
    if (CAM) { ctx.translate(W / 2, world.ground); ctx.scale(cineZ, cineZ); ctx.translate(-cineX, -world.ground); } // 以下按场地坐标画
    else ctx.translate(-cam, 0);
    const WW = world.width;
    paving(ctx,-W,WW+W,backLine,BELT?BD+8:H*2,BELT?1:0,sceneTime);
    if(BELT){
      ctx.fillStyle="#e8a193";ctx.fillRect(-W,backLine+BD+6,WW+2*W,2);
      ctx.strokeStyle="#d6c6a52b";ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(WW/2,world.ground,104,58,0,0,Math.PI*2);ctx.stroke();
    }
    if (!DUO && !RP && !TRAIN && (R.soloT || 0) > RAMP.shrinkFrom) { /* 单挑：往里收的墙，墙外压暗 */
      const [lo, hi] = soloBounds(), top = -H * 2, hh = H * 4;
      ctx.fillStyle = "rgba(20,8,16,0.55)"; ctx.fillRect(-W, top, lo + W, hh); ctx.fillRect(hi, top, WW + W - hi, hh);
      ctx.fillStyle = "rgba(255,150,120,0.75)"; ctx.fillRect(lo - 3, top, 3, hh); ctx.fillRect(hi, top, 3, hh);
    }
    if (TRAIN) { ctx.fillStyle = "rgba(243,210,122,0.35)"; ctx.fillRect(world.home - 1, world.ground + 3, 2, 14); } // 中线记号
    // 实心障碍物
    for (const s of world.solids) {
      const y = world.ground - s.h;
      if (s.kind === "fence") { // 矮栅栏
        ctx.fillStyle = "#5a4253"; ctx.fillRect(s.x, y, s.w, s.h);
        ctx.fillStyle = "#8a6d82"; ctx.fillRect(s.x - 3, y, s.w + 6, 5); ctx.fillRect(s.x - 3, y + s.h * 0.45, s.w + 6, 4);
      } else if (s.kind === "box") { // 木箱
        ctx.fillStyle = "#6b4a2e"; ctx.fillRect(s.x, y, s.w, s.h);
        ctx.strokeStyle = "#4a321f"; ctx.lineWidth = 3; ctx.strokeRect(s.x + 1.5, y + 1.5, s.w - 3, s.h - 3);
        ctx.beginPath(); ctx.moveTo(s.x + 3, y + 3); ctx.lineTo(s.x + s.w - 3, y + s.h - 3); ctx.stroke();
        ctx.fillStyle = "#a07a4f"; ctx.fillRect(s.x, y, s.w, 3);
      } else { // 石台阶
        ctx.fillStyle = "#4a3650"; ctx.fillRect(s.x, y, s.w, s.h);
        ctx.fillStyle = "#7a5f78"; ctx.fillRect(s.x, y, s.w, 3);
        ctx.fillStyle = "#3a2a40"; ctx.fillRect(s.x + s.w - 2, y, 2, s.h);
      }
    }
    // 平台
    for (const pl of world.plats) {
      const y = world.ground - pl.h;
      ctx.fillStyle = "#4a3650"; ctx.fillRect(pl.x, y, pl.w, 12); ctx.fillStyle = "#7a5f78"; ctx.fillRect(pl.x, y, pl.w, 3);
      ctx.strokeStyle = "#2a1e2e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pl.x + 12, y + 12); ctx.lineTo(pl.x + 8, world.ground); ctx.moveTo(pl.x + pl.w - 12, y + 12); ctx.lineTo(pl.x + pl.w - 8, world.ground); ctx.stroke();
    }
  }
  function bar(x, y, w, hp, max, en, name, right, wins, enMax = 100) {
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(x, y, w, 12);
    const k = Math.max(0, hp / max);
    ctx.fillStyle = k < 0.3 ? "#ff5c6c" : "#ff8a9a";
    ctx.fillRect(right ? x + w * (1 - k) : x, y, w * k, 12);
    const Fb = right ? (meLeft ? opp : me) : (meLeft ? me : opp);
    if (Fb.barrier > 0) { // 护盾：接在血后面的白色一段；满血时就盖在血条最后面
      const sk = Math.max(0.02, Math.min(1, Fb.barrier / max)), s0 = Math.min(k, 1 - sk); ctx.fillStyle = "#f2f6ff"; ctx.fillRect(right ? x + w * (1 - s0 - sk) : x + w * s0, y, w * sk, 12);
      const ln = Fb.remote ? (Fb.lyN || 0) : (Fb.layers || []).length;
      const tx = right ? x + 4 : x + w - 4, tt = "盾 " + Math.round(Fb.barrier) + (ln > 1 ? " ×" + ln : ""); ctx.font = "bold 10px system-ui"; ctx.textAlign = right ? "left" : "right"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(20,24,40,0.9)"; ctx.strokeText(tt, tx, y + 10); ctx.fillStyle = "#f2f6ff"; ctx.fillText(tt, tx, y + 10); } // 盾的数值和层数写在血条里面
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(x, y + 15, w, 5);
    const ek = Math.min(1, en / enMax);
    ctx.fillStyle = en >= 100 ? "#c8ecff" : "#9fd1ff"; ctx.fillRect(right ? x + w * (1 - ek) : x, y + 15, w * ek, 5);
    if (enMax > 100) { ctx.fillStyle = "rgba(0,0,0,0.8)"; for (let i = 1; i < enMax / 100; i++) ctx.fillRect(x + w * i * 100 / enMax - 1, y + 14, 2, 7); } // 能存两个：中间一道分隔线
    ctx.font = "13px system-ui,sans-serif"; ctx.fillStyle = "#e9e4f6"; ctx.textAlign = right ? "right" : "left";
    ctx.fillText(name, right ? x + w : x, y + 36);
    const F = right ? (meLeft ? opp : me) : (meLeft ? me : opp);
    let ly = y + 52;
    if (F.spell) { const S = spellById(F.spell); ctx.font = "12px system-ui,sans-serif"; ctx.fillStyle = F.spellCd > 0 ? "rgba(233,228,214,0.5)" : S.col; ctx.fillText(F.spellCd > 0 ? `${S.name} ${F.spellCd.toFixed(1)}` : `${S.name} ✓`, right ? x + w : x, ly); ly += 16; } // 六生相冷却
    if (F.subst) { ctx.font = "12px system-ui,sans-serif"; ctx.fillStyle = F.subCd > 0 ? "rgba(233,228,214,0.5)" : "#f3e9cc"; ctx.fillText(F.subCd > 0 ? `替身 ${F.subCd.toFixed(1)}` : "替身 ✓", right ? x + w : x, ly); }
    const T = TEAM && (F === me ? TEAM.mine : TEAM.theirs || (opp.teamIds ? opp.teamIds.map((s) => ({ char: CHARACTERS.find((c) => c.id === s.split(":")[0]) || CHARACTERS[0] })) : null));
    if (T) { // 三人组：下面一排三个角色名，打倒的变暗，现在上场的高亮
      const idx = F === me ? ti : (opp.remote && opp.teamIdx != null ? opp.teamIdx : oi); let tx = right ? x + w : x; ctx.font = "11px system-ui,sans-serif";
      const parts = T.map((m, i) => ({ t: m.char.name, c: (KOF ? i < idx : i < Math.min(idx, T.length - 1)) ? "rgba(233,228,214,0.3)" : i === Math.min(idx, T.length - 1) ? "#f3d27a" : "rgba(233,228,214,0.75)" }));
      if (right) parts.reverse();
      for (const pt of parts) { const tw = ctx.measureText(pt.t).width; ctx.fillStyle = pt.c; ctx.fillText(pt.t, tx, ly); tx += right ? -(tw + 8) : tw + 8; }
      ly += 16;
    }
    if (o.mode !== "train") for (let i = 0; i < NEED; i++) {
      ctx.fillStyle = i < wins ? "#f3d27a" : "rgba(255,255,255,0.15)";
      ctx.beginPath(); ctx.arc(right ? x + w - 8 - i * 16 - ctx.measureText(name).width - 10 : x + ctx.measureText(name).width + 14 + i * 16, y + 32, 5, 0, 7); ctx.fill();
    }
  }
  /* 2 对 2：主血条下面一条小的（队友 / 第二个对手） */
  function mini(x, y, w, f, right) {
    const k = Math.max(0, Math.min(1, f.hp / f.max)), mate = SIDE_A.includes(f);
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(x, y, w, 8);
    ctx.fillStyle = f.ko ? "rgba(150,150,160,0.5)" : k < 0.3 ? "#ff5c6c" : mate ? "#7cc8ff" : "#ff8a9a"; ctx.fillRect(right ? x + w * (1 - k) : x, y, w * k, 8);
    if (f.barrier > 0) { const sk = Math.max(0.03, Math.min(1, f.barrier / f.max)), s0 = Math.min(k, 1 - sk); ctx.fillStyle = "#f2f6ff"; ctx.fillRect(right ? x + w * (1 - s0 - sk) : x + w * s0, y, w * sk, 8); }
    const ek = Math.min(1, f.en / (f.enMax || 100)); ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(x, y + 10, w, 3); ctx.fillStyle = f.en >= 100 ? "#c8ecff" : "#9fd1ff"; ctx.fillRect(right ? x + w * (1 - ek) : x, y + 10, w * ek, 3);
    ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = right ? "right" : "left"; ctx.fillStyle = f.ko ? "rgba(233,228,214,0.45)" : "#e9e4f6";
    ctx.fillText(f.ko ? `${f.name}（倒下）` : f.name, right ? x + w : x, y + 27);
  }
  function draw() {
    ctx.save();
    if (fx.shake > 0) { const sk = fx.shake * shakeMul(); ctx.translate(rand(-sk, sk), rand(-sk, sk)); } // 震屏强度可以在设置里调
    if (fx.km > 0) { const kx = fx.kd * fx.km * Math.exp(-fx.kt * 14) * Math.cos(fx.kt * 40) * shakeMul(); ctx.translate(kx, Math.abs(kx) * 0.25); } /* 打中：往挨打的方向推一下再弹回 */
    if (Math.abs(shiftY) > 0.5) ctx.translate(0, shiftY); else shiftY = 0;
    drawBG(); // 里面已经 translate(-cam)，下面的角色、特效都按场地坐标画
    for (const f of ALL) if (f.char.tide) f.drawTide(ctx);
    if (DUO) for (const f of ALL) f._side = sideOf(f); /* 画的时候要知道谁跟谁一边（录像里没有 _mates）：「皮影戏」落笔、大招，队友身上也是皮影 */
    for (const f of ALL) f.drawBack(ctx);
    const D0 = dc.f && dc.k > 0.001 ? dc.f : null, dr = (f) => { if (f !== D0) { f.late = true; f.draw(ctx); } }; // 死亡特写：倒下的人最后单独画在压暗层上面
    if (DUO) ALL.slice().sort((a, b) => a.z - b.z).forEach(dr); /* 2 对 2：按前后排，靠后的先画 */
    else if (BELT && opp.z < me.z) { dr(opp); dr(me); } else if (BELT) { dr(me); dr(opp); } // 靠后的先画
    else if (me._lava && me.constT > 0 && !(opp.constT > 0)) { dr(me); dr(opp); } /* 「熔岩」的石壳很大：先画它，别把对面挡住 */
    else { dr(opp); dr(me); }
    for (const f of ALL) if (f !== D0) f.drawLate(ctx);
    for (const q of fx.parts) {
      if (q.ghost) { drawGhost(ctx, q.x, q.y, q.face, q.pose, q.col, Math.max(0, q.life / 0.2) * 0.4); }
      else if (q.spark && drawFx(ctx, "spark", q.x, q.y, 80 * (q.sz || 1) * (1.25 - 0.45 * (q.life / 0.12)), (q.rot ??= Math.random() * 6.28), q.life / 0.12, q.col && q.col !== "#fff" ? q.col : "#ffd27a")) { /* 命中爆光贴图 */ }
      else if (q.spark) { // 命中火花
        const k = q.life / 0.12, r = 26 * (1.3 - k);
        ctx.globalAlpha = k; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
        ctx.beginPath(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 4 + 0.3; ctx.moveTo(q.x - Math.cos(an) * r, q.y - Math.sin(an) * r); ctx.lineTo(q.x + Math.cos(an) * r, q.y + Math.sin(an) * r); } ctx.stroke();
      }
      else if (q.log) { // 替身术留下的木头
        ctx.globalAlpha = Math.min(1, q.life * 2); ctx.save(); ctx.translate(q.x, q.y - 22); ctx.rotate(0.25);
        ctx.fillStyle = "#8a6440"; ctx.fillRect(-11, -26, 22, 52); ctx.fillStyle = "#c79b6a"; ctx.beginPath(); ctx.ellipse(0, -26, 11, 4, 0, 0, 7); ctx.fill(); ctx.restore();
      }
      else if (q.crack) { // 怒·崩：往前裂开的地缝
        const k = q.life / 0.5; ctx.globalAlpha = Math.min(1, k * 1.6); ctx.strokeStyle = q.col; ctx.lineWidth = 4; ctx.shadowColor = q.col; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(q.x, q.y); for (let i = 1; i <= 7; i++) ctx.lineTo(q.x + q.face * i * 30, q.y - (i % 2 ? 9 : -3) - (i === 7 ? 0 : 2)); ctx.stroke(); ctx.shadowBlur = 0;
      }
      else if (q.tip) tipStar(ctx, q); /* 贝克：枪尖打中的金星 */
      else if (q.ring) { // 破魔：往外扩的紫圈
        const k = Math.max(0, 1 - q.life / 0.45); ctx.globalAlpha = Math.min(1, Math.max(0, q.life / 0.45)); ctx.strokeStyle = q.col; ctx.lineWidth = 4;
        const radius = Math.max(1, 20 + (q.R - 20) * k);
        ctx.beginPath();
        if (q.tide) {
          ctx.save();
          if (q.clipLeft != null && q.clipRight != null) {
            ctx.rect(q.clipLeft,q.y-36,q.clipRight-q.clipLeft,72); ctx.clip();ctx.beginPath();
          }
          ctx.ellipse(q.x,q.y,radius,Math.max(1,radius * .18),0,0,2*Math.PI);ctx.stroke();
          ctx.restore();
          continue;
        }
        else ctx.arc(q.x,q.y,radius,0,7);
        ctx.stroke(); // 半径不能是负的，不然整个画面会出错
      }
      else if (q.streak) { /* 打中：顺着打过来的方向喷出去的火星（一道短线） */
        ctx.globalAlpha = Math.min(1, q.life * 6); ctx.strokeStyle = q.col; ctx.lineWidth = 2.5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.035, q.y - q.vy * 0.035); ctx.stroke();
      }
      else if (q.slash) {
        ctx.globalAlpha = q.life / 0.16; ctx.strokeStyle = q.col; ctx.lineWidth = 6; ctx.lineCap = "round";
        const a = q.face > 0 ? 0 : Math.PI; ctx.beginPath(); ctx.arc(q.x, q.y, 58, a - 1.2, a + 1.2); ctx.stroke();
      } else { ctx.globalAlpha = Math.max(0, q.life * 1.8); ctx.fillStyle = q.col; ctx.fillRect(q.x, q.y, q.r, q.r); }
    }
    ctx.globalAlpha = 1; ctx.textAlign = "center";
    const nz = CAM ? Math.max(0.85, Math.min(1.7, 1 / cineZ)) : 1; /* 镜头拉远时数字补大一点，手机上也看得清 */
    for (const t of fx.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2); if (t.num) { drawNum(ctx, t, t.x, t.y, nz); continue; } ctx.fillStyle = t.col;
      ctx.font = t.big ? "bold 22px 'Songti SC',serif" : "bold 15px system-ui"; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 3;
      ctx.strokeText(t.t, t.x, t.y); ctx.fillText(t.t, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    if (me.char.tide) me.drawTidePreview(ctx);
    if (D0) { /* 死亡特写：整个画面（背景、站着的人、特效）盖一层暗色，倒下的人脚下一圈暖光，再把倒下的人画在最上面 */
      const e = dc.k * dc.k * (3 - 2 * dc.k), dpr = canvas.width / W || 1;
      ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = `rgba(6,4,14,${(DC_DARK * e).toFixed(3)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
      const g = ctx.createRadialGradient(D0.x, D0.y - 18, 4, D0.x, D0.y - 18, 130);
      g.addColorStop(0, `rgba(255,214,170,${(0.2 * e).toFixed(3)})`); g.addColorStop(1, "rgba(255,214,170,0)");
      ctx.fillStyle = g; ctx.fillRect(D0.x - 140, D0.y - 150, 280, 200);
      ctx.globalAlpha = 1; D0.draw(ctx); ctx.globalAlpha = 1;
    }
    ctx.restore(); ctx.restore();
    if (fx.flash > 0) { ctx.fillStyle = `rgba(220,240,255,${fx.flash})`; ctx.fillRect(0, 0, W, H); }
    const bw = Math.min(260, W * 0.4);
    const L = meLeft ? me : opp, Rt = meLeft ? opp : me;
    const lb = dc.f ? dc.k * dc.k * (3 - 2 * dc.k) : 0; // 死亡特写：上下黑边，血条淡出
    if (lb > 0) { const bh = Math.round(H * 0.085 * lb); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh); }
    ctx.globalAlpha = 1 - lb;
    if (lb < 0.99) {
    bar(12, 12, bw, L.hp, L.max, L.en, L.name, false, meLeft ? R.mine : R.theirs, L.enMax);
    if (o.mode !== "train" || o.trainOpp === "shadow") bar(W - 12 - bw, 12, bw, Rt.hp, Rt.max, Rt.en, Rt.name, true, meLeft ? R.theirs : R.mine, Rt.enMax);
    if (DUO) { const mw = Math.round(bw * 0.72); mini(12, 96, mw, meLeft ? ally : opp2, false); mini(W - 12 - mw, 96, mw, meLeft ? opp2 : ally, true); }
    }
    ctx.globalAlpha = 1;
    if (R.phase === "vs" && !RP) { drawVs(); return; }
    if (R.msg && o.mode !== "train") {
      ctx.textAlign = "center"; ctx.font = "bold 40px 'Songti SC','Noto Serif SC',serif";
      ctx.fillStyle = R.msg === "败" ? "#ff8a9a" : "#f3d27a"; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 4;
      ctx.strokeText(R.msg, W / 2, H * 0.35); ctx.fillText(R.msg, W / 2, H * 0.35);
    }
    if (R.sub && o.mode !== "train") { // 局间倒计时
      ctx.textAlign = "center"; ctx.font = "bold 56px 'Songti SC','Noto Serif SC',serif"; ctx.fillStyle = "#f2ecff"; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 5;
      ctx.strokeText(R.sub, W / 2, H * 0.35 + 64); ctx.fillText(R.sub, W / 2, H * 0.35 + 64);
    }
    if (DUO && !RP && R.phase === "fight" && DUO_LIMIT - (R.duoT || 0) <= 20) { /* 2 对 2：最后 20 秒显示倒计时 */
      const left = Math.max(0, Math.ceil(DUO_LIMIT - (R.duoT || 0)));
      ctx.textAlign = "center"; ctx.font = "bold 18px system-ui"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.fillStyle = left <= 5 ? "#ff9aa8" : "#f2ecff";
      ctx.strokeText(`剩 ${left} 秒`, W / 2, H * 0.2 - 24); ctx.fillText(`剩 ${left} 秒`, W / 2, H * 0.2 - 24);
    }
    if (!DUO && !RP && o.mode !== "train" && R.phase === "fight" && SOLO_LIMIT - (R.soloT || 0) <= 20) { /* 单挑：最后 20 秒显示倒计时 */
      const left = Math.max(0, Math.ceil(SOLO_LIMIT - (R.soloT || 0)));
      ctx.textAlign = "center"; ctx.font = "bold 18px system-ui"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.fillStyle = left <= 5 ? "#ff9aa8" : "#f2ecff";
      ctx.strokeText(`剩 ${left} 秒`, W / 2, H * 0.2 - 24); ctx.fillText(`剩 ${left} 秒`, W / 2, H * 0.2 - 24);
    }
    if (!DUO && !RP && o.mode !== "train" && R.phase === "fight" && soloMin() > 0) { /* 单挑：现在的伤害倍数 */
      ctx.textAlign = "center"; ctx.font = "bold 14px system-ui"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.fillStyle = "#ffb38a";
      const tx = `伤害 ×${(1 + RAMP.dmg * soloMin()).toFixed(1)}`; ctx.strokeText(tx, W / 2, H * 0.2 - 46); ctx.fillText(tx, W / 2, H * 0.2 - 46);
    }
    if (DUO && !RP && R.phase === "fight" && me.ko && !ally.ko) { /* 2 对 2：我倒下了，队友还在打 */
      ctx.textAlign = "center"; ctx.font = "bold 16px system-ui"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.fillStyle = "#c8ecff";
      ctx.strokeText("你倒下了 · 队友还在打", W / 2, H * 0.2); ctx.fillText("你倒下了 · 队友还在打", W / 2, H * 0.2);
    }
  }
  /* 开场「匹配成功」界面：左右两边各一列，按出场顺序写角色和带的六生相 */
  function lineup(f) {
    if (DUO) return f === me ? [{ c: me.char, sp: me.spell }, { c: ally.char, sp: ally.spell, mate: 1 }] : [{ c: opp.char, sp: opp.spell }, { c: opp2.char, sp: opp2.spell }];
    if (f === me) return TEAM ? TEAM.mine.map((m) => ({ c: m.char, sp: m.spell })) : [{ c: me.char, sp: me.spell }];
    if (!gotOpp) return null;
    if (TEAM && TEAM.theirs) return TEAM.theirs.map((m) => ({ c: m.char, sp: m.spell }));
    if (TEAM) { if (!opp.teamIds) return null; return opp.teamIds.map((x) => { const [id, sp] = String(x).split(":"); return { c: CHARACTERS.find((c) => c.id === id) || { name: id }, sp: sp || null }; }); }
    return [{ c: opp.char, sp: opp.spell }];
  }
  function drawVs() {
    ctx.save(); ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "rgba(8,6,18,0.82)"; ctx.fillRect(0, 0, W, H);
    const top = Math.max(16, H * 0.06), narrow = W < 560;
    ctx.textAlign = "center"; ctx.font = `bold ${narrow ? 30 : 38}px 'Songti SC','Noto Serif SC',serif`; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.fillStyle = "#f3d27a";
    const ty = top + (narrow ? 30 : 38); ctx.strokeText("匹配成功", W / 2, ty); ctx.fillText("匹配成功", W / 2, ty);
    const MN = KOF ? "一决死战" : TEAM ? "三局两胜（三人组）" : DUO ? "2 对 2 · 三局两胜" : "单人 · 三局两胜";
    ctx.font = "14px system-ui"; ctx.fillStyle = "#c9c0e0"; ctx.fillText(MN, W / 2, ty + 24);
    const colW = Math.min(300, (W - 76) / 2), y0 = ty + 58; /* 两列中间留 56 宽写 VS */
    const sides = meLeft ? [me, opp] : [opp, me];
    sides.forEach((f, k) => {
      const x = k === 0 ? W / 2 - 28 - colW : W / 2 + 28, mine = f === me, cx = x + colW / 2;
      ctx.fillStyle = mine ? "rgba(243,210,122,0.10)" : "rgba(255,138,154,0.10)"; ctx.strokeStyle = mine ? "rgba(243,210,122,0.55)" : "rgba(255,138,154,0.55)"; ctx.lineWidth = 1.5;
      const L = lineup(f), rows = L ? L.length : 1, ph = 40 + rows * 50;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y0, colW, ph, 10); else ctx.rect(x, y0, colW, ph); ctx.fill(); ctx.stroke();
      ctx.textAlign = "center"; ctx.font = "bold 15px system-ui"; ctx.fillStyle = mine ? "#f3d27a" : "#ff9aa8";
      const nm = mine ? (o.myName ? o.myName + "（你）" : "你") : ((TEAM && TEAM.theirs || DUO) && !opp.remote ? oppNameBase : opp.name || "对手");
      ctx.fillText(nm.length > 14 ? nm.slice(0, 13) + "…" : nm, cx, y0 + 25);
      if (!L) { ctx.font = "14px system-ui"; ctx.fillStyle = "#c9c0e0"; ctx.fillText("等待对手的阵容…", cx, y0 + 64); return; }
      L.forEach((r, i) => {
        const ry = y0 + 40 + i * 50, sp = r.sp ? spellById(r.sp) : null;
        if (rows > 1) { ctx.textAlign = "left"; ctx.font = "bold 13px system-ui"; ctx.fillStyle = "#8f86aa"; ctx.fillText(DUO ? (mine ? (i ? "队友" : "你") : narrow ? `${i + 1}` : `人机${i + 1}`) : narrow ? `${i + 1}` : `第 ${i + 1} 位`, x + 10, ry + 20); } /* 出场顺序（2 对 2：你 / 队友） */
        ctx.textAlign = rows > 1 ? "left" : "center"; const tx = rows > 1 ? x + (narrow ? (DUO ? 40 : 26) : 62) : cx;
        ctx.font = `bold ${narrow ? 15 : 17}px 'Songti SC','Noto Serif SC',serif`; ctx.fillStyle = "#f2ecff"; ctx.fillText(r.c.name || "?", tx, ry + 20);
        ctx.font = "13px system-ui"; ctx.fillStyle = sp ? sp.col : "#8f86aa"; ctx.fillText(sp ? "六生相：" + sp.name : "六生相：—", tx, ry + 39);
      });
    });
    ctx.textAlign = "center"; ctx.font = `bold ${narrow ? 26 : 32}px 'Songti SC','Noto Serif SC',serif`; ctx.fillStyle = "#f2ecff"; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 4;
    ctx.strokeText("VS", W / 2, y0 + 60); ctx.fillText("VS", W / 2, y0 + 60);
    ctx.font = "14px system-ui"; ctx.fillStyle = "#c9c0e0"; ctx.fillText(`${Math.max(1, Math.ceil(R.timer))} 秒后开始`, W / 2, y0 + 40 + (TEAM ? 3 : DUO ? 2 : 1) * 50 + 40);
    ctx.restore();
  }
  function loop(t) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    let dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    const rdt = dt; // 真实过去的时间（顿帧、慢动作之前）
    dt *= speed; // 训练场「动作速度」：慢放看动作（判定、冷却都跟着慢，等于整个世界变慢）
    if (!RP && fx.stop > 0) { fx.stop -= dt; dt = 0; } /* 回放：顿帧、慢动作已经录在时间里了 */
    if (!RP && fx.slow > 0) { fx.slow -= dt; dt *= 0.35; }
    if (!paused) recTick(rdt);
    fx.flash = Math.max(0, fx.flash - 1.8 * rdt); fx.shake = Math.max(0, fx.shake - 36 * rdt); if (fx.km > 0) { fx.kt += rdt; if (fx.kt > 0.45) fx.km = 0; } shiftY *= Math.pow(0.85, rdt * 60); /* 按时间减，不按帧减：120Hz 的手机上震屏、闪白不会短一半（60 帧时和原来一样） */
    if (dt > 0 && !paused) update(dt);
    if (!paused) deathCamStep(rdt);
    // 画面出错也不能卡死：每帧先把画布状态复位，出错就跳过这一帧
    const dpr = canvas.width / W || 1; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.filter = "none"; ctx.setLineDash([]); ctx.shadowBlur = 0;
    try { draw(); } catch (e) { if (ctx.reset) ctx.reset(); if (!loop.warned) { loop.warned = true; console.error("arena draw", e); } }
  }

  // 键位：玩家可以在设置里改（keybinds.js）
  const atkHold = holdAttack(() => me.press("attack", true), (d) => me.press("heavy", d));
  const press = (a, down) => {
    if (RP) return;
    if (!(R.phase === "fight" || o.mode === "train" || a === "left" || a === "right" || a === "aim" || a === "walk") && (down !== false || a === "skill")) return; // 不在打的时候只收“松手”（大招除外，免得回合之间放出去）：不然回合之间松开的键会被吞掉，下一回合就像一直按着（西蒙自己连射、塞连斯自己连砍）
    if (me.char.tide && ((a === "tideaim" && Array.isArray(down)) || ((a === "tidecast" || a === "heavy") && down))) {
      const zoom=CAM ? cineZ : 1;
      const view={
        left:CAM ? cineX+(22-W/2)/zoom : cam+22,
        right:CAM ? cineX+(W/2-22)/zoom : cam+W-22,
        top:CAM ? world.ground+(34-shiftY-world.ground)/zoom : 34-shiftY,
        bottom:CAM ? world.ground+(H-16-shiftY-world.ground)/zoom : H-16-shiftY,
      };
      if (a!=="tideaim") return me.press(a,{view});
      const rect=canvas.getBoundingClientRect();
      return me.press(a,{delta:[down[0]*W/(rect.width*zoom),down[1]*H/(rect.height*zoom)],view});
    }
    if (a === "attack" && me.char.tide) return me.press(a,down);
    if (a === "attack") return atkHold(down); // 点一下普攻，按住重击
    me.press(a, down);
  };
  const onKey = (down) => (e) => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const a = keyAction(e.code); if (!a || a === "pause") return; e.preventDefault(); // 暂停键由外面的页面处理
    if (down && e.repeat && a !== "left" && a !== "right") return;
    press(a, down);
  };
  const kd = onKey(true), ku = onKey(false);
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  // 切到别的窗口 / 应用：按着的键收不到“松开”，全部当松开（不然回来人还在一直走）
  const releaseAll = () => {
    for (const a of ["left", "right", "jump", "down", "heavy"]) me.press(a, false);
    me.press("tideaim",null);
    atkHold(false); me.press("walk", 1); me.press("aim", [0, 0]); me.press("atkhold", false); me.press("spellhold", false); me.press("aimhold", false); me.press("skillcancel", true);
  };
  const onVis = () => { if (document.hidden) releaseAll(); };
  addEventListener("blur", releaseAll); document.addEventListener("visibilitychange", onVis);
  // 尺寸真的变了才重新排版（重设画布会清空一帧，变黑闪一下）；排完马上画一帧
  const ro = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1 && canvas.width) return;
    const g0 = world.ground; layout(); const dy = world.ground - g0; shiftY -= dy; // 屏幕高度变了（比如手机地址栏收起）：画面慢慢滑过去，不要一下跳
    for (const f of ALL) {
      f.y += dy; f.ty += dy; f.x = Math.min(f.x, world.width - 20);
      if (f.belt) { f.world.ground = world.ground + f.z - BD / 2; f.world.width = world.width; }
    }
    try { draw(); } catch (_) {}
  });
  ro.observe(canvas);
  if (o.mode === "train") { R.phase = "fight"; R.msg = ""; }
  if (RP && RF.length) rpSeek(0); /* 回放：先摆好第一帧 */
  try { update(0.0001); draw(); } catch (_) {} // 一建好就先画一帧，别留一帧黑屏
  last = performance.now(); raf = requestAnimationFrame(loop);

  return {
    press,
    setPaused(v) { paused = v; me.input.left = me.input.right = false; },
    setSpeed(k) { speed = k; },
    /* 站长：单挑计时往前跳 sec 秒（看伤害倍数、收墙用）；返回现在第几秒。2 对 2、训练场不管 */
    addSoloTime(sec) { if (DUO || TRAIN || R.phase !== "fight") return null; R.soloT = Math.max(0, Math.min(SOLO_LIMIT - 1, (R.soloT || 0) + sec)); return R.soloT; },
    soloTime: () => (DUO || TRAIN ? null : R.soloT || 0),
    oppIdle: () => oppIdle,
    setOppIdle(v) { oppIdle = v; if (v && opp && opp.input) for (const k in opp.input) if (typeof opp.input[k] === "boolean") opp.input[k] = false; },
    rematch() { R.round = 1; R.mine = 0; R.theirs = 0; R.over = false; R.sub = ""; matchDone = false; deathCamEnd(); dc.k = 0; dc.f = null; recStart(); resetRound(true); startVs(); },
    deathCam: () => dc.on, // 死亡特写还在放：页面这时不开暂停菜单（不能退出）
    surrender(how = "surrender") { // 投降 / 退出：返回一个 Promise，联机时等结果发出去（最多 1.5 秒）再离开
      const p = quit(how, false);
      return Promise.race([Promise.resolve(p).catch(() => {}), new Promise((r) => setTimeout(r, p ? 1500 : 0))]);
    },
    /* 联机：有人掉线。留下的人赢，走的人输；还在「谁对谁」那个画面、没开打的不算。已经分出胜负、特写还没放完的，照打出来的结果。
       返回 true = 有结果了（onMatchEnd 已经叫过） */
    oppLeft() { return gone("left", true); }, meLeft() { return gone("offline", false); },
    asleep: () => (performance.now() - loopAt) / 1000, /* 我这边的画面停了几秒（锁屏、切到后台时浏览器不画） */
    ping: () => netMs, /* 联机延迟（毫秒，一来一回）；还不知道 = null */
    isOver: () => R.over,
    netQuiet: () => (performance.now() - lastNetAt) / 1000, /* 联机：多少秒没收到对面的状态了 */
    fighters: () => ALL, /* 测试用：场上的人 */
    replay: RP ? { dur: rpEnd, time: () => rpT, seek: rpSeek, done: () => rpDone } : null,
    setTrainOpp() {},
    spellCd: () => me.spellCd || 0,
    dodgeCd: () => (me && me.dodgeCd > 0 ? me.dodgeCd : 0), /* 闪避冷却：手机上的「闪」变暗 */
    skillPct: () => (me ? (me.en / (me.char.tide ? Math.max(100,me.en) : me.enMax || 100)) * 100 : 0), // 电脑按键说明里显示大招好没好
    destroy() { alive = false; cancelAnimationFrame(raf); deathCamEnd(); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", releaseAll); document.removeEventListener("visibilitychange", onVis); ro.disconnect(); }
  };
}
